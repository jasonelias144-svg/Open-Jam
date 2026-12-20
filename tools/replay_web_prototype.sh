#!/usr/bin/env bash
# Rerun the web prototype's own checks (prototype/web/research/README.md, "Replay
# with no weights") and compare what they rebuild with the committed files.
#
# Usage: bash tools/replay_web_prototype.sh   (from the repository root)
#
# Needs Node 22 or later, Python 3.11 or later, FFmpeg with libmp3lame, and two
# test-only packages: jsdom 27.4.0 (give its folder in JSDOM_PATH, or have it on
# Node's path) and mido 1.3.3 (on Python's path). Writes only to
# prototype/web/build/, which git ignores. No network, model or microphone.
set -euo pipefail
cd "$(dirname "$0")/../prototype/web"
rm -rf build
mkdir build

step() { printf '\n== %s\n' "$*"; }

step "Saved model answers audited (no model is run)"
python3 -IB research/audit.py > build/audit.json
cmp build/audit.json research/audit.json

step "Listening-room selection rebuilt from the saved answers"
python3 -IB research/readings.py > build/selection.js
cmp build/selection.js dist/readings.js

step "Portable one-file edition rebuilt from dist/"
python3 -IB research/portable.py build/Open-Jam.html
cmp build/Open-Jam.html Open-Jam.html

step "Engine and score regressions"
node tests/score.cjs

step "Maestro lesson round trips"
node tests/lesson.mjs build/demo-lesson.json
cmp build/demo-lesson.json Recordings/Open-Jam-Maestro.json

step "Interface, site and portable editions (simulated browser)"
node tests/ui.cjs build/Open-Jam.html

step "Recordings re-rendered from the player code"
bash research/render.sh build/recordings
python3 tests/midi.py build/recordings
for name in Across-the-glass.mid Eight-Invitations.mid Empty-Chair.mid The-loose-screw.mid Eight-Invitations.json; do
  cmp "build/recordings/$name" "Recordings/$name"
done
# MP3 bytes depend on the encoder's version, so compare their length instead.
for name in Empty-Chair Two-Voices Eight-Invitations; do
  built=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "build/recordings/$name.mp3")
  kept=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "Recordings/$name.mp3")
  [ "$built" = "$kept" ] || { echo "$name.mp3: $built s rebuilt, $kept s committed"; exit 1; }
  echo "$name.mp3 $built s, as committed"
done

printf '\nAll web prototype checks passed.\n'
