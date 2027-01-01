"""Compare the local Academy release and its host-packaged form to Git blobs."""
import base64
import hashlib
import json
import sys
from pathlib import Path


def blob_id(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def packaged_tree(built, index, mark):
    favicon = b'href="/bazi/favicon.svg"'
    if index.count(favicon) != 1:
        raise SystemExit("Expected exactly one unversioned Academy favicon link")
    version = hashlib.sha256(mark).hexdigest()[:16].encode("ascii")
    packaged_index = index.replace(favicon, b'href="/bazi/favicon.svg?identity=' + version + b'"')
    return {**built, "favicon.svg": blob_id(mark), "index.html": blob_id(packaged_index)}


def main():
    dist, receipt_path = map(Path, sys.argv[1:])
    built = {file.relative_to(dist).as_posix(): blob_id(file.read_bytes())
             for file in dist.rglob("*") if file.is_file()}
    if not {"index.html", "current-signals.js", "favicon.svg"} <= built.keys():
        raise SystemExit("Incomplete Academy release")

    receipt = json.loads(receipt_path.read_text())
    trees = receipt["trees"]
    if not trees or "bazi/" not in trees:
        raise SystemExit("Host supplied no canonical Academy tree")
    mark = base64.b64decode(receipt["host_mark"], validate=True)
    if not mark:
        raise SystemExit("Host supplied an empty identity mark")
    published = packaged_tree(built, (dist / "index.html").read_bytes(), mark)

    for directory, expected in trees.items():
        actual = built if directory == "bazi/" else published
        differences = sorted(name for name in actual.keys() | expected.keys()
                             if actual.get(name) != expected.get(name))
        if differences:
            raise SystemExit(f"{directory} differs from the pinned build: {', '.join(differences)}")
        suffix = "" if directory == "bazi/" else " (2 approved packaging changes)"
        print(f"Verified {len(actual)} files in {directory}{suffix}")


if __name__ == "__main__":
    main()
