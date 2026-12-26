#!/usr/bin/env bash
# Rerun the web prototype's own checks (prototype/web/research/README.md, "Replay
# with no weights") and compare what they rebuild with the committed files.
#
# Usage: bash tools/replay_web_prototype.sh   (from the repository root)
#
# Needs Node 24.24.0 exactly (the recordings' raw-audio hashes depend on it;
# tools/web-test/recordings.json), Python 3.11 or later, FFmpeg with libmp3lame,
# and the test-only tools pinned in tools/web-test/: jsdom (npm ci there, or
# give its folder in JSDOM_PATH) and mido (pip install from requirements.txt).
# The expected figures are in tools/web-test/figures.txt, first taken from
# Codex's verification.txt, which stays as Codex delivered it.
# Writes only to prototype/web/build/, which git ignores. No network, model or
# microphone.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
export JSDOM_PATH="${JSDOM_PATH:-$repo/tools/web-test/node_modules/jsdom}"
cd "$repo/prototype/web"
rm -rf build
mkdir build
log=build/replay.log

step() { printf '\n== %s\n' "$*"; }

step "Tools"
node --version
python3 --version
ffmpeg -version | head -1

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
node tests/score.cjs | tee -a "$log"

step "Playing together, score exchange and rests"
node tests/phase.cjs
node tests/player.cjs build
python3 tests/phrases.py build
node research/ensemble.cjs fixture > build/invitation.js
cmp build/invitation.js dist/invitation.js

step "Chorale exercises, reference controls and independent file readback"
node tests/harmony.cjs build
python3 tests/chorales.py build
node research/chorale.cjs check

step "Joint practice, transfer, Glion parity and accompaniment"
node research/classroom.cjs build
cmp build/study-results.csv "$repo/docs/study-results.csv"
node tests/seminar.cjs build
python3 -IB tests/lake.py build/class-probes.json
node research/answers.cjs check
node research/answers.cjs files build/classroom
python3 tests/recital.py build/classroom

step "Listening study, isolated parts and timing in both MIDI exports"
mkdir -p build/listening
node tests/listening.cjs build/listening
python3 tests/listening.py build/listening

step "Breathing room, causal decisions, generated mic signals and independent exports"
mkdir -p build/phrasing
node tests/phrasing.cjs build/phrasing
python3 tests/phrasing.py build/phrasing
node tests/cues.cjs

step "Maestro lesson round trips"
node tests/lesson.mjs build/demo-lesson.json | tee -a "$log"
cmp build/demo-lesson.json Recordings/Open-Jam-Maestro.json

step "Interface, site and portable editions (simulated browser)"
node tests/ui.cjs build/Open-Jam.html | tee -a "$log"

step "Recordings re-rendered from the player code"
bash research/render.sh build/recordings
python3 tests/midi.py build/recordings | tee -a "$log"
for name in Across-the-glass.mid Eight-Invitations.mid Empty-Chair.mid The-loose-screw.mid Eight-Invitations.json; do
  cmp "build/recordings/$name" "Recordings/$name"
done
# The MP3s depend on FFmpeg's version, so the gate is the raw audio the code
# renders, before FFmpeg, and the committed MP3s' own hashes.
python3 -B "$repo/tools/check_recordings.py"
# For information only: how far this FFmpeg's encoding is from the committed one.
for name in Empty-Chair Two-Voices Eight-Invitations; do
  python3 -B "$repo/tools/compare_audio.py" --report-only "Recordings/$name.mp3" "build/recordings/$name.mp3"
done

step "Every expected figure printed again, verbatim"
expected="$repo/tools/web-test/figures.txt"
missing=$(grep -Fxv -f "$log" "$expected" || true)
if [ -n "$missing" ]; then
  printf 'Not reproduced:\n%s\n' "$missing"
  exit 1
fi
echo "$(wc -l < "$expected") figure lines, all reproduced"

printf '\nAll web prototype checks passed.\n'
