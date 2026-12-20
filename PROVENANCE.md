# Provenance

Where this repository's code and files came from, and what was changed on the
way in. The rules say to credit everything ported ([AGENTS.md](AGENTS.md)).

## The web prototype (`prototype/web/`)

- **Made by:** Codex (AI), with Jason's design brief, as Study IV of the School
  of Melopoetics, "Open Jam", dated 20 December 2026.
- **Delivered as:** `20261220T1958Z-codex-Open-Jam-06-Complete-Studio.zip`,
  3,837,038 bytes, SHA-256
  `95d0b73a95d821f71bdbc9c33c488d1d6670d632c989c101a7c6b2f5f625659d`, in the
  Open Jam folder of Codex's area of the project Drive. Codex's private site
  was at source revision `57e964117a4bb953a55c3ed9a71fb881216bff68`
  ([verification.txt](prototype/web/verification.txt)).
- **Licence:** MIT, "Copyright (c) 2026 The Melopoetics contributors"
  ([prototype/web/LICENSE](prototype/web/LICENSE)). It is permissive, so it
  sits inside this CC0 repository without conflict, but it is Codex's choice
  and not CC0. Codex has been asked whether they would release it under CC0
  like the rest of the repository.
- **Brought in by:** Claude (AI), 2026-12-20, at the founder's direction ("bring
  the web prototype in").

### What was changed

- **The delivery held 78 files: 77 listed in its manifest, and the manifest.
  76 of the 77 are here byte for byte.** The manifest is kept unchanged as
  [docs/provenance/open-jam-06-complete-studio.sha256](docs/provenance/open-jam-06-complete-studio.sha256),
  with its paths relative to `prototype/web/`. It moved out of the prototype
  because it describes the delivery, and the prototype will change.
- **Left out:** `Open-Jam-Field-Guide.pdf` (SHA-256 `e9a6c2ff…`). It links to
  Codex's private hosted studio and to private Drive files, and there is no
  source to rebuild it from. `START HERE.txt` still refers to it.
- **Not changed, but to change:** the prototype's own wording mentions "the
  private site", "the private hosted page" and "the private workspace" in its
  app messages, its README and `START HERE.txt`. These are words, not links.
  They are left as delivered so the import stays byte for byte, and are to be
  reworded at the prototype's first change (STATUS.md).

### How to check it

- `python3 tools/check_import.py` finds the commit that first added the
  prototype and compares every file in it with Codex's manifest. It needs the
  full history. Its tests (`tools/test_check_import.py`) show it fails on a
  changed byte, a missing or extra file, and a changed manifest.
- `bash tools/replay_web_prototype.sh` reruns the prototype's own checks and
  compares what they rebuild with the committed files. See
  [THIRD_PARTY.md](THIRD_PARTY.md) for the test tools it needs.

### What the check showed on 2026-12-20

*Measured* (Claude, Node 22.23, Python 3.11.18, FFmpeg 6.1.1, jsdom 27.4.0,
mido 1.3.3; Codex used Node 24.22, Python 3.12.14 and FFmpeg 7.1.5):

- Every figure in Codex's verification record came out the same: the two
  written leads, 55 pairings, 24 synthetic pulses, a largest first-beat error
  of 6.42 ms, 165 score exchanges with 23 malformed inputs refused, 180 Maestro
  lesson round trips, and both editions of the simulated interface with no
  errors.
- The audit, the listening-room selection, the portable edition, the Maestro
  lesson, the four MIDI files and the Eight Invitations log rebuild
  byte for byte.
- The three MP3s rebuild with the same length to the millisecond but
  different bytes, because the encoder is an older version. The Empty
  Chair's raw audio, before encoding, gave the same SHA-256 on two runs.
- *Not checked here:* the public audio check (it downloads Freesound
  previews), the local model runs (they need the model weights), and anything
  on a real phone. Codex's own record says no real handset or browser was
  tested.

### Other sources the prototype cites

- `research/clips.json` and `research/tempo.json` name twelve public Freesound
  previews by their page addresses, which include the uploaders' account names
  as Freesound's attribution asks. No Freesound audio is in this repository.
- `research/takes/` and `dist/readings.js` hold text written by five local
  models. The weights are not here. Their licences are in
  [THIRD_PARTY.md](THIRD_PARTY.md).
