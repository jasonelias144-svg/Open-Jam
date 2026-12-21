"""Check that the committed recordings still match the player code.

Usage: python3 tools/check_recordings.py   (from the repository root; exits 1 on problems)

For each piece in tools/web-test/recordings.json, this renders the raw audio
with the prototype's own code (Node, no FFmpeg) and compares its SHA-256 with
the recorded one, and compares the committed MP3's SHA-256 too. So a change to
the sound fails here until the recordings are rendered again and both hashes
updated, and FFmpeg's version never matters: it runs only after this point.

Node's version does matter: another version can render a few samples
differently in their last bit. The hashes were recorded with the version named
in recordings.json, which CI pins. Each render command must also be the one
research/render.sh pipes into FFmpeg for that piece's file (on a line that
isn't a comment), so the two can't drift apart.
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
        data = json.load(handle)
    version = subprocess.run([node, "--version"], check=True, capture_output=True, text=True).stdout.strip()
    with open(os.path.join(prototype, "research", "render.sh"), encoding="utf-8") as handle:
        render_sh = handle.read()
    problems = []
    for piece in data["pieces"]:
        name = os.path.basename(piece["mp3"])
        command = "node " + " ".join(piece["render"]) + " |"
        output = "'" + os.path.splitext(name)[0] + "'"
        lines = [line.strip() for line in render_sh.splitlines()]
        if not any(line.startswith(command) and output in line for line in lines if not line.startswith("#")):
            problems.append(f"{name}: research/render.sh no longer runs '{command[:-2]}' into {output}; "
                            "update the render command in recordings.json")
            continue
        raw = subprocess.run([node, *piece["render"]], cwd=prototype, check=True,
                             capture_output=True).stdout
        if len(raw) != piece["raw_bytes"] or hashlib.sha256(raw).hexdigest() != piece["raw_sha256"]:
            hint = "" if version == data.get("node", version) else \
                f" (this is Node {version}; the hashes were recorded with {data['node']})"
            problems.append(f"{name}: the code renders different audio ({len(raw)} bytes){hint}; "
                            "if the sound changed on purpose, render the recordings again and update both hashes")
        if sha256_of_file(os.path.join(prototype, piece["mp3"])) != piece["mp3_sha256"]:
            problems.append(f"{name}: the committed MP3 is not the recorded one")
        if not any(p.startswith(name) for p in problems):
            print(f"{name}: raw audio and MP3 as recorded (Node {version})")
    return problems


def main():
    problems = check()
    for problem in problems:
        print(problem)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
