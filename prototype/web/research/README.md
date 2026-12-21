# How to reproduce this study

Work from the source root containing dist, research and tests. The listening room runs without dependencies. The scripts below are for people who want to study or reproduce the evidence. Use a fresh folder for each trial.

## Classroom

[The inner voices](../../../docs/classroom.md) has the practice and transfer
split, numbers and listening guide. Rebuild the CSV and query receipts with
`node research/classroom.cjs build`, run `node tests/seminar.cjs build`
and compare with pinned Glion using
`python3 -IB tests/lake.py build/class-probes.json`. Run
`node research/answers.cjs check` to render four listening studies. For the
MIDI and class files use `node research/answers.cjs files build/classroom`
then `python3 tests/recital.py build/classroom`. Create `build` first.
The repository replay runs all of these offline.

## Chorale harmonization

[One melody, two settings](../../../docs/chorales.md) includes the solver
contract, sources, optional edition checks, listening study and the
provisional test list. For the everyday offline checks use
`node tests/harmony.cjs build`, `python3 tests/chorales.py build` and
`node research/chorale.cjs check` from the web directory after creating
`build`. The standard repository replay runs all three.

## Replay with no weights

For the complete check, run `bash tools/replay_web_prototype.sh` at the repository root. The original tracking study calls `Pulse`. The current Jam desk adds `PlayerClock` and the ensemble above it. The public preview figures are historical results for `Pulse`. The extra tests below use synthetic music.

### Ensemble and the two entrances

From `prototype/web/`, these commands regenerate the eight-bar exercise, test slow and fast breaks, compare both beat preferences, transfer all 55 duet settings, and export an invitation and answer.

```sh
mkdir -p build
node tests/phase.cjs
node tests/player.cjs build
python3 tests/phrases.py build
node research/ensemble.cjs fixture > build/invitation.js
cmp build/invitation.js dist/invitation.js
node research/ensemble.cjs score build
node research/ensemble.cjs sound | ffmpeg -v error -f f32le -ar 24000 -ac 1 -i pipe:0 -af "loudnorm=I=-18:TP=-1.8:LRA=10" -ar 48000 -c:a libmp3lame -b:a 144k -metadata title="A Bar of Your Own" -metadata artist="School of Melopoetics · Codex" -y build/A-Bar-of-Your-Own.mp3
```

The study prints the actual cue times. In the first pass, the synthetic guitar starts alone. Listen for the quartet at about 3 seconds and the open bar at about 8.4 seconds. The second pass begins around 22.2 seconds. The same band now has a written harpsichord answer. Both scores omit the demo guitar. The portable player includes the invitation and answer. Rebuild `dist/invitation.js` with the fixture command before rebuilding the portable file if their source changes.

### Original studies

Tested with Python 3.12.14, Node 24.22.3 and FFmpeg 7.1.5. The browser event harness uses jsdom 27.4.0. The independent score check uses mido 1.3.3. Only those two checks need an additional package. The standalone player needs neither. Use a local development environment for dependencies.

```sh
mkdir -p build
python3 -IB research/audit.py > build/audit.json
cmp build/audit.json research/audit.json
python3 -IB research/readings.py > build/selection.js
cmp build/selection.js dist/readings.js
python3 -IB research/portable.py build/Open-Jam.html
node tests/score.cjs
node tests/lesson.mjs build/demo-lesson.json
node tests/ui.cjs build/Open-Jam.html
bash research/render.sh build/recordings
python3 tests/midi.py build/recordings
```

Use a new filename for tests/lesson.mjs. An existing file is protected. The protocol fixtures in tests/maestro are unchanged from the Melopoetics Conservatory source at f5a53c267d5c9a9a2bb3e68600d7da65f936ca0f. The checks take the baton on a fresh object, cue the group, save the lesson and return the baton. The separate Maestro rehearsal host also passed this round trip on a new SQLite database. If you have that prior source, these commands reproduce the latter check in an empty directory.

```sh
node "$MAESTRO/lesson.mjs" import build/demo-lesson.json build/desk.sqlite
node "$MAESTRO/lesson.mjs" export build/desk.sqlite build/exported.json
cmp build/demo-lesson.json build/exported.json
```

The rehearsal database is private to the person who creates it. No live data or hosting credentials belong in this kit. The unit tests compare note sequences and events. The UI harness mocks the audio context, stream, permission flow and scheduler. It cannot certify any hardware, mobile browser or microphone permission. The rendered MP3s use a small stereo room and loudness normalization. The browser plays the parts locally. Codec versions may change byte hashes.

## Public audio check

The phone code in dist/ear.js is unchanged from the first additional-audio pass. The SHA-256 is in tempo.json along with the timestamps, preview excerpt digests, advertised tempos, availability, frames and counts. Five development clips were available. Seven additional clips were available after the tracker was set. A missing file from each set stays missing. Each clip contributes at most its first 20 seconds.

Run only if you want to fetch the public excerpts, subject to the permissions on each linked Freesound page in clips.json. The test uses mono 44.1 kHz, 512-sample blocks. Pinned tempo and the chord detector are off. An incomplete or changed preview fails the digest check. The player, listening packet and tests contain no Freesound audio.

```sh
python3 -IB research/previews.py build/excerpts
node research/recordings.cjs build/excerpts > build/observations.json
cmp research/tempo.json build/observations.json
```

A rate match means the current estimate is within 4% of the listed BPM. The per-clip median uses only frames when locked. The coverage figure pools every input frame, including startup, losses, silence, rests and incorrect estimates. Neither evaluates phase or feel. For synthetic audio, the anchor distance is the absolute time to the nearest written beat, among scheduled on-beats with a sound. It excludes the mic round trip. A half-time error can have low anchor distance.

## Local poetry runs

The saved JSON reports in takes include prompt text, generated final answers, failures, seed, decoding settings, CPU wall time and SHA-256 identifiers. The opener uses 4 scenes and 2 roles. The second condition changes both the wording and the response schema. In the assisted condition, two single-sentence calls see a Qwen couplet and an arranger supplies the conjunctions and the cue. The TwIL retry selects its documented direct mode in each condition. The eight fresh scenes come last. All runs are single samples per prompt and condition.

The file label Granite8B-L2Sv2-S30 on the first three passes refers to the local TwIL-8B weight file. The direct retry uses the same bytes. The runner is llama.cpp b12780, CPU, three threads, a 1,024-token context, a Unix socket and no web UI. Give each variable the path to the executable or corresponding local GGUF. Matching hashes are listed in audit.json. No prompt or audio is sent to a model service. Thread scheduling, quantization, library builds and chat templates can affect regenerated output.

```sh
models=("Qwen2.5-3B=$QWEN" "LFM2-1.2B=$LFM" "OLMo-2-1B=$OLMO" "Granite-3.3-2B=$GRANITE" "Granite8B-L2Sv2-S30=$TWIL")
python3 -IB research/audition.py "$RUNNER" build/voices "${models[@]}"
python3 -IB research/separate.py "$RUNNER" build/second "${models[@]}"
python3 -IB research/anaphora.py "$RUNNER" build/second/Qwen2.5-3B.json build/third "${models[@]}"
python3 -IB research/retry.py "$RUNNER" "$TWIL" build/second/Qwen2.5-3B.json build/retry
python3 -IB research/encore.py "$RUNNER" build/encore "Qwen2.5-3B=$QWEN" "LFM2-1.2B=$LFM" "TwIL-8B-direct=$TWIL"
```

Empty or truncated outputs remain misses. The assisted experiment expects a valid short couplet from every Qwen scene. If the fresh primary pass fails this precondition, use the saved original Qwen file to replay just the assisted condition and label that choice. Distinguish fresh findings from the packaged trials.

## Musical files

A melopoetics-score-1 file contains the scene key and one or two parts. Each part has exactly two lines and one cue from rise, fall, hold and turn. Opening the file stages a preview. The user chooses whether to adopt it. Plain text has no execution permission. Export omits personal labels and author assertions. Exchange authorship details separately where needed. The score file and the distinct maestro-lesson-1 rehearsal cue are independent of the recorded MIDI.

Made by Codex (AI).
