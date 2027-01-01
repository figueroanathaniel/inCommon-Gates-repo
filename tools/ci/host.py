"""Read the private host at immutable revisions. Download only the fixtures needed by CI."""
import base64
import json
import os
import re
import subprocess
import sys
import tomllib
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote

REPO = "repos/figueroanathaniel/inCommon-repo/"
BASELINE = Path(".github/upstream-workflows.json")


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", (REPO + path).rstrip("/")]))


def commit(ref):
    return api("commits/" + quote(ref, safe=""))["sha"]


def tree(sha):
    result = api(f"git/trees/{sha}?recursive=1")
    if result["truncated"]:
        raise ValueError("Incomplete host tree")
    return {entry["path"]: entry["sha"] for entry in result["tree"] if entry["type"] == "blob"}


def contents(files, path):
    return base64.b64decode(api("git/blobs/" + files[path])["content"])


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script" and "src" in attrs:
            self.paths.append(attrs["src"])
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.paths.append(attrs["href"])


def check_mount(files, root):
    page = Assets()
    page.feed(contents(files, root + "bazi/index.html").decode())
    if not page.paths or any(not path.startswith("/bazi/assets/") or
                             root + path.lstrip("/") not in files for path in page.paths):
        raise ValueError("Vendored entry point references missing or misplaced files")
    rules = [line.split() for line in contents(files, root + "_redirects").decode().splitlines()
             if line.strip() and not line.lstrip().startswith("#")]
    spa = next(i for i, rule in enumerate(rules) if rule[0] == "/bazi/*")
    catch = next((i for i, rule in enumerate(rules) if rule[0] == "/*"), len(rules))
    if spa >= catch or not rules[spa][1].endswith("/bazi/index.html") or rules[spa][2] != "200":
        raise ValueError("Academy deep links would miss their entry point")


def main():
    output = Path(sys.argv[1])
    output.mkdir(parents=True, exist_ok=True)
    reference = json.loads(BASELINE.read_text())
    host = commit(os.environ.get("HOST_REF") or api("")["default_branch"])
    files = tree(host)
    print(f"Host revision: {host}", flush=True)
    publish = tomllib.loads(contents(files, "netlify.toml").decode())["build"]["publish"].strip("/")
    vendor_trees = {}
    for root in dict.fromkeys(["", publish + "/" if publish and publish != "." else ""]):
        check_mount(files, root)
        prefix = root + "bazi/"
        vendor_trees[prefix] = {name[len(prefix):]: blob for name, blob in files.items() if name.startswith(prefix)}
    host_mark = contents(files, "heliosphere/assets/mark.svg")
    vendor_receipt = {
        "trees": vendor_trees,
        "host_mark": base64.b64encode(host_mark).decode("ascii"),
    }
    (output / "vendor-trees.json").write_text(json.dumps(vendor_receipt))
    receipt_path = "server/migrations/academy-sources.json"
    receipts = json.loads(contents(files, receipt_path)) if receipt_path in files else {}
    missing = []
    for source in sorted(Path("migrations").glob("*.sql")):
        if source.name in receipts:
            receipt = receipts[source.name]
            source_blob = subprocess.check_output(["git", "hash-object", str(source)], text=True).strip()
            if (receipt["sourceBlob"] != source_blob or not receipt["files"] or
                any(files.get("server/migrations/" + name) != blob for name, blob in receipt["files"].items())):
                raise ValueError("Host migration mapping changed: " + source.name)
        elif "server/migrations/" + source.name not in files:
            missing.append(source.name)
    print("Migrations awaiting vendoring:", ", ".join(missing) or "none")
    current_ref = os.environ.get("CURRENT_REF")
    current_sha = commit(current_ref) if current_ref else host
    current = files if current_sha == host else tree(current_sha)
    for directory in ("app/current", "app/current-member"):
        modules = ["arena-grid", "consensus-ledger"]
        if all(f"{directory}/{name}.js" in current for name in modules):
            for name in modules:
                (output / (name + ".js")).write_bytes(contents(current, f"{directory}/{name}.js"))
            print(f"Current consumer revision: {current_sha}")
            break
    else:
        if current_ref:
            raise ValueError("Requested Current revision is missing its grid or ledger")
        print("This host revision does not ship Current. Supply current_ref for a paired check.")
    observed = {k: v for k, v in files.items()
                if re.fullmatch(r"\.github/workflows/[^/]+\.ya?ml|\.github/dependabot\.yml", k)}
    # This caller belongs to the consumer. Its pinned revision is reviewed on the host PR.
    observed.pop(".github/workflows/academy-compatibility.yml", None)
    changed = sorted(k for k in observed.keys() | reference["files"].keys()
                     if observed.get(k) != reference["files"].get(k))
    if changed:
        raise ValueError("Review changed upstream automation and update its reference: " + ", ".join(changed))


if __name__ == "__main__":
    main()
