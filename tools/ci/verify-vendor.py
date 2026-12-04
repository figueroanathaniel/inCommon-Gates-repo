"""Compare every file of a local release to the host Git blob IDs."""
import hashlib
import json
import sys
from pathlib import Path

dist, receipt = map(Path, sys.argv[1:])
built = {}
for file in dist.rglob("*"):
    if file.is_file():
        data = file.read_bytes()
        built[file.relative_to(dist).as_posix()] = hashlib.sha1(
            b"blob " + str(len(data)).encode() + b"\0" + data
        ).hexdigest()
if not {"index.html", "current-signals.js"} <= built.keys():
    raise SystemExit("Incomplete Academy release")
trees = json.loads(receipt.read_text())
if not trees:
    raise SystemExit("Host supplied no vendored file trees")
for directory, expected in trees.items():
    differences = sorted(name for name in built.keys() | expected.keys() if built.get(name) != expected.get(name))
    if differences:
        raise SystemExit(f"{directory} differs from the pinned build: {', '.join(differences)}")
    print(f"Verified {len(built)} files in {directory}")
