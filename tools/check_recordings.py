"""Check that the committed recordings still match the player code.

Usage: python3 tools/check_recordings.py   (from the repository root; exits 1 on problems)

For each piece in tools/web-test/recordings.json, this renders the raw audio
with the prototype's own code (Node, no FFmpeg) and compares its SHA-256 with
the recorded one, and compares the committed MP3's SHA-256 too. So a change to
the sound fails here until the recordings are rendered again and both hashes
updated, and FFmpeg's version never matters: it runs only after this point.
"""
import hashlib
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROTOTYPE = os.path.join(ROOT, "prototype", "web")
RECORD = os.path.join(ROOT, "tools", "web-test", "recordings.json")


def sha256_of_file(path):
    with open(path, "rb") as handle:
        return hashlib.sha256(handle.read()).hexdigest()


def check(record=RECORD, prototype=PROTOTYPE, node="node"):
    with open(record, encoding="utf-8") as handle:
        pieces = json.load(handle)["pieces"]
    problems = []
    for piece in pieces:
        raw = subprocess.run([node, *piece["render"]], cwd=prototype, check=True,
                             capture_output=True).stdout
        name = os.path.basename(piece["mp3"])
        if len(raw) != piece["raw_bytes"] or hashlib.sha256(raw).hexdigest() != piece["raw_sha256"]:
            problems.append(f"{name}: the code now renders different audio ({len(raw)} bytes); "
                            "render the recordings again and update both hashes")
        if sha256_of_file(os.path.join(prototype, piece["mp3"])) != piece["mp3_sha256"]:
            problems.append(f"{name}: the committed MP3 is not the recorded one")
        if not any(p.startswith(name) for p in problems):
            print(f"{name}: raw audio and MP3 as recorded")
    return problems


def main():
    problems = check()
    for problem in problems:
        print(problem)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
