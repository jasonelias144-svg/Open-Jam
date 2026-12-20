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
- **Run:** https://jasonelias144-svg.github.io/Open-Jam/ (GitHub Pages, deployed from
  `prototype/web/dist/` by `.github/workflows/pages.yml` on pushes to `main`),
  or open `prototype/web/Open-Jam.html` as a file, without the microphone.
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
  section 5). The native core's tests will check this.
- **Offline, with no server in the audio path.** Microphone audio never leaves
  the phone. A feature that needs the internet is optional, and labelled.
- **Permissive dependencies only** in anything the app ships or links: MIT,
  BSD, Apache 2.0 or public domain. No GPL or AGPL, since our releases are
  CC0. A test-only tool that runs as a separate program (FFmpeg in CI) may
  have another licence, if nothing from it is shipped. Record each dependency
  and test tool with its licence in [THIRD_PARTY.md](THIRD_PARTY.md), with
  versions pinned (`tools/web-test/`).
- **Models are data.** A model is pinned to its exact revision, checked by
  SHA-256, and shown with its licence. Never run downloaded code.
- **Latency, timing and sound-quality claims are measured on a real device**
  and recorded with the device, the audio setup and the build (the handbook's
  evidence standard). A simulator result is not a device result.
- **Credit what is ported.** Code ported from Codex's web prototype or Maestro
  names its source in the commit and in `PROVENANCE.md`.
- **The prototype's recorded results are tied to its code.** A change
  regenerates what depends on it, in the same pull request: `Open-Jam.html`
  from `dist/` (`research/portable.py`), `dist/readings.js` from
  `research/takes/` (`research/readings.py`), and the recordings
  (`research/render.sh`). CI rebuilds them and compares: the HTML, the
  selection, the audit, the lesson and the MIDI byte for byte; the MP3s by
  the raw audio the code renders and their own hashes
  (`tools/web-test/recordings.json`, updated with them, rendered with the
  Node version CI pins); and every expected figure verbatim
  (`tools/web-test/figures.txt`). A change that alters a figure updates
  `figures.txt`. Codex's `verification.txt` stays as Codex delivered it. A
  change to `dist/ear.js`, the beat tracker, also needs the public audio
  check rerun and `research/tempo.json` committed again
  (`research/README.md`); the audit fails until it is.
- **The prototype as first committed stays Codex's delivery.** On `main`,
  that is the commit of pull request #2. It is never rewritten;
  `tools/check_import.py` checks it.

## Always

- Say who made each change: `Made-by: <name> (AI|human)` in commits, and the
  "Made by" field in pull requests (P3).
- No secrets or personal data anywhere in the repository (P8).
- An AI agent is "they", never "it" (the handbook's writing standard,
  standards/writing.md; decision 0006).
- Report outcomes honestly: what you checked, and what you did not.
