# Working in Open-Jam

This repository follows the handbook at
https://github.com/jasonelias144-svg/policy-handbook. Read its orientation (README.md)
before your first session here. The rules below add to the handbook; they never
loosen it.

## Every session

1. Read `STATUS.md` and the open pull requests (handbook P1).
2. Work on a branch; never push to `main` (P3).
3. End by pushing, updating `STATUS.md` on your branch, and opening or updating
   the pull request (P1).

## Who decides

The founder decides what this project is for and who works on it. The technical
lead (see [current roles](https://github.com/jasonelias144-svg/policy-handbook/blob/main/GOVERNANCE.md#roles)) decides everything about the code, and records an approval on
every pull request before it merges (P4). Intent questions go to the founder (P5).

## This repository

- **What it is:** Open Jam, a live music partner. Now a web prototype, for
  functionality and interface; last, a native, offline app for iPhone first,
  as a standalone app and an AUv3 plug-in, with MIDI (the founder's order).
- **Run:** open `prototype/web/Open-Jam.html` in a browser, or serve
  `prototype/web/dist/` from an HTTPS page for the microphone.
- **Test:** `python3 tools/check_links.py`,
  `python3 -B -m unittest discover -s tools`, `python3 tools/check_import.py`
  and `bash tools/replay_web_prototype.sh` (all must pass before a pull
  request is marked ready). The real-time core's tests join these when it
  arrives.
- **Other checks:** none yet.
- **Merge method:** squash
- **Release:** none yet. TestFlight and the App Store need Apple's developer
  programme, which is the founder's decision.
- **Data:** none on a server. The app keeps its memories on the phone only.

## Rules specific to this repository

- **The real-time audio thread never waits.** No locks, no memory allocation,
  no file or network access and no model calls in the audio callback. Work
  that takes thought happens a bar ahead on another thread and reaches the
  audio thread through a lock-free queue ([design note](docs/design-note.md),
  section 5). Tests check this.
- **Offline, with no server in the audio path.** Microphone audio never leaves
  the phone. A feature that needs the internet is optional, and labelled.
- **Permissive dependencies only:** MIT, BSD, Apache 2.0 or public domain. No
  GPL or AGPL, since our releases are CC0. Record each dependency with its
  licence in [THIRD_PARTY.md](THIRD_PARTY.md).
- **Models are data.** A model is pinned to its exact revision, checked by
  SHA-256, and shown with its licence. Never run downloaded code.
- **Latency, timing and sound-quality claims are measured on a real device**
  and recorded with the device, the audio setup and the build (the handbook's
  evidence standard). A simulator result is not a device result.
- **Credit what is ported.** Code ported from Codex's web prototype or Maestro
  names its source in the commit and in `PROVENANCE.md`.
- **The prototype's recorded results are tied to its code.** A change to
  `prototype/web/dist/` regenerates what depends on it, in the same pull
  request: `Open-Jam.html` (`research/portable.py`), `dist/readings.js`
  (`research/readings.py`) and the recordings (`research/render.sh`). CI
  rebuilds them and compares. A change to `dist/ear.js`, the beat tracker,
  also needs the public audio check rerun and `research/tempo.json`
  committed again (`research/README.md`); the audit fails until it is.
- **The prototype as first committed stays Codex's delivery.** That commit is
  never rewritten; `tools/check_import.py` checks it.

## Always

- Say who made each change: `Made-by: <name> (AI|human)` in commits, and the
  "Made by" field in pull requests (P3).
- No secrets or personal data anywhere in the repository (P8).
- An AI agent is "they", never "it" (the handbook's writing standard,
  standards/writing.md; decision 0006).
- Report outcomes honestly: what you checked, and what you did not.
