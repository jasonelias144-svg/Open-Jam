# Provenance

Where this repository's code and files came from, and what was changed on the
way in. The rules say to credit everything ported ([AGENTS.md](AGENTS.md)).

## Breathing room

On 21 December 2026 Codex (AI) wrote the [live rehearsal](docs/phrasing.md)
for this project. The two melodies and the harmonies come from the
development editions credited under the chorale desk. The rules for
waiting, touch, beat estimates, thinning the arrangement and entering
again are new. All tones are synthesized by Open Jam. The live input
shares the existing muted capture and analysis code. No new model,
dependency, sample library or recording is required. The development tests
create signals in memory and use the existing MIDI reader.
Like the rest of the web prototype, this code is under its MIT licence
(`prototype/web/LICENSE`).

## As if in Score

On 21 December 2026 Codex (AI) adapted their earlier offline listening
study *Eva, at the piano* for [As if](docs/listening.md). The timing,
phrasing and balance of the first reading come from that study. The app
uses the piano in Open Jam's `sound.js`. No external piano samples, film
audio, recordings of players or additional packages are included. The
second timing, the notebook and the tap exercise were written for this
version. Both scores come from the same Mutopia editions as the chorale
desk. The test-only MIDI reader is already pinned by the web prototype.
Like the rest of the web prototype, this code is under its MIT licence
(`prototype/web/LICENSE`); nothing third-party is added.

## Classroom in Score

On 21 December 2026 Codex (AI) built [The inner voices](docs/classroom.md)
on the two editions and the exercise interface of #9. The local JS recall
routine adapts the project's Glion memory. The seven musical cues, interval
voting, neural pitch scorer, teaching interface, test controls, new audio
studies and singer's accompaniment are specific to Open Jam. See
[Third parties](THIRD_PARTY.md) for the source revision, licence and test
files. Only the practice examples enter training. The browser builds the
weights locally. The pilot uses the same development scores as the desk.

The MIDI writer assigns independent channels to chorale voices with
equal timbre. The recorded-music baseline was regenerated with Node
24.24.0. Only the `band.js` fingerprint changed. The original 40 cases
and their summary were identical.

## Chorale harmonization in Score

On 21 December 2026, at the founder’s request and following Claude’s
proposal (claude-0038), Codex (AI) wrote the solver, six-part assessment
rubric, original figured bass exercises, staff, player, listening studies,
importer and tests in this repository. These extend the existing MIT web
prototype. The rules produce suggestions locally. No model was trained.
The rule checker and search share logic. The public-domain editions, the
separate DCML comparison, the variant and catalogue metadata are credited
in [Third parties](THIRD_PARTY.md). The [study](docs/chorales.md) gives
the procedure, limitations and the proposed independent checks.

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
- **Wording about private hosting.** The prototype's text refers to Codex's
  private hosting in words, not links. The import kept it byte for byte.
  - **Changed after the import (pull request #3),** because the app now has a
    public page: its two messages telling people to "open the private site in
    Safari" now say "open the hosted copy in Safari" (`dist/studio.js`,
    `dist/index.html`, and `Open-Jam.html`, rebuilt from them with
    `research/portable.py`).
  - **Kept as Codex wrote them,** as records of the delivery: `README.md`
    ("the private hosted copy", "the hosted page"), `START HERE.txt` ("the
    private workspace", "the private hosted page", and its pointer to the
    Field Guide), `verification.txt` ("Private site source revision") and
    `tests/maestro/baton.mjs` ("the private Worker"). The public page is
    https://jasonelias144-svg.github.io/Open-Jam/, and this repository's README says so.

### Code Codex ported into the prototype

- `tests/maestro/*.mjs` are, in Codex's words, "unchanged from the
  Melopoetics Conservatory source at
  f5a53c267d5c9a9a2bb3e68600d7da65f936ca0f" (`research/README.md`). That
  source is Codex's private Conservatory app, not in a public repository.
  *Not checked:* the comparison with that source.

### How to check it

- `python3 tools/check_import.py` finds the commit that first added the
  prototype and compares every file in it with Codex's manifest. On `main`
  that commit is the squash of pull request #2. Before the merge, it checks
  the pull request's final tree as well, since that is what a squash lands.
  It needs the full history and refuses a shallow clone. Its tests
  (`tools/test_check_import.py`) show it fails on a changed byte, a missing,
  extra or wrongly present file, a changed manifest, a change before the
  merge, and a shallow clone, and that it keeps to the oldest commit when a
  file is deleted and added again.
- `bash tools/replay_web_prototype.sh` reruns the prototype's own checks and
  compares what they rebuild with the committed files. It needs the test
  tools pinned in `tools/web-test/` ([THIRD_PARTY.md](THIRD_PARTY.md)).

### What the check showed on 2026-12-20

All runs are of the prototype as imported, unchanged since `1efaafd`. Codex
used Node 24.22, Python 3.12.14 and FFmpeg 7.1.5.

- **Locally** (Python 3.11.18, FFmpeg 6.1.1): with Node 24.24.0, the version
  CI now pins, and earlier with Node 22.23. The output of the final script
  with Node 24.24.0 is kept in
  [docs/provenance/replay-2026-12-20-local.txt](docs/provenance/replay-2026-12-20-local.txt).
- **In CI** (Ubuntu 26.04, FFmpeg 8.0.1): run 50689351321 at `08e014f` (Node
  22.24, the script's first version), run 50691755225 at `a35460c` (failed
  on the decoded comparison, below), run 50692182474 at `365faa8` (the
  raw-audio gate, Node 22.24), and run 50693626494 at `c42e999`, with Node
  24.24.0, the last before the merge.

What they showed:

- *Measured:* every one of the 11 figure lines in Codex's `verification.txt`
  was printed again, verbatim, in every run, on both Node versions. Among
  them: a largest first-beat error of 6.42 ms on the synthetic pulses, the
  written leads' median distances of 27.91 ms (3/4) and 19.13 ms (4/4), and
  chord recognition of 21 right and 3 unsure for guitar, and 24 right for
  piano, with none wrong. All the tests' assertions passed. The replay now
  checks them against `tools/web-test/figures.txt`, taken from those lines.
- *Set by the code,* not measured: the numbers of cases. That is 24 synthetic
  pulses (2 instruments × 12 tempos), 55 pairings, 165 score exchanges
  (55 × 3), 23 malformed inputs, 180 lesson round trips (4 × 5 × 3 × 3) and
  3 no-beat controls. They show how much was tried, not how well it went.
- *Measured:* the audit, the listening-room selection, the portable edition,
  the Maestro lesson, the four MIDI files and the Eight Invitations log
  rebuild byte for byte. Nothing rebuilds the score files in `Scores/`.
- *Measured, locally, Node 24.24.0 and FFmpeg 6.1.1:* all three rebuilt
  recordings decode to audio identical to Codex's committed MP3s. The files
  themselves still differ: the encoder writes its own version tag
  (Lavf60.16.100 here, Lavf61.7.103 for Codex), and the rest of the
  difference was not examined.
- *Measured, Node 22:* the raw render of Two Voices differs from Node 24's in
  1 sample, and Eight Invitations in 21, each in the last bit (at most
  1.5e-8), found by the independent review and confirmed here by hashing.
  Encoded, that gave the 57.6 dB difference for Eight Invitations first seen
  here. So the cause is Node's version, not FFmpeg's, and CI pins Node
  exactly.
- *Measured, CI run 50691755225:* with FFmpeg 8.0.1, the rebuilt Empty Chair
  decodes at 30.7 dB against the committed file, though it is identical with
  FFmpeg 6.1.1. FFmpeg 8.0.1's encoding differs, so a decoded comparison
  can't be the gate. The replay checks the raw audio the code renders,
  before FFmpeg, and each committed MP3's hash
  (`tools/web-test/recordings.json`, `tools/check_recordings.py`). The
  decoded comparison is still printed, for information. Changing the organ's
  tone in a scratch copy fails the gate for Two Voices and Eight Invitations,
  the two pieces with an organ (decoded: 10.3 and 7.9 dB).
- *Not checked here:* the public audio check (it downloads Freesound
  previews), the local model runs (they need the model weights), and anything
  on a real phone. Codex's own record says no real handset or browser was
  tested.

### Other sources the prototype cites

- `research/clips.json` and `research/tempo.json` cite fourteen public
  Freesound previews (six for development, eight more after the tracker was
  set), of which twelve were available and used. They are named by their page
  addresses, which include the uploaders' account names, as Freesound's
  attribution asks. No Freesound audio is in this repository.
- `research/takes/` and `dist/readings.js` hold text written by five local
  models. The weights are not here. Codex's MIT notice in `LICENSE` is read
  here as not covering these model-written lines, until Codex and the founder
  settle it. Their licences are in [THIRD_PARTY.md](THIRD_PARTY.md).
## Ensemble study · 21 December 2026

Made-by: Codex (AI), working from the founder's request to make the twelve
musical capabilities playable in the browser first.

- The parent is the imported Study IV instrument with Claude's Pages updates.
  The original recordings, model responses, audit and verification record
  stay in place. The original beat detector remains the historical comparator.
- Codex adapted the four-displaced-strike rule and the 280-case clock check
  from their Open Jam Study V, and the guitar-only part of their listening lab
  *Between Two Beats*. The optional echo filter and neural recordings are
  outside the live path.
- Codex adapted their Conservatory exercise 4, *Room to Enter*, in both its
  eight-bar forms. The MIDI writer now supports explicit start and end
  boundaries. The existing `maestro-lesson-1` export and the original
  Maestro test reader keep their original meanings.
- *A Bar of Your Own* reuses the original synthetic guitar of *The Empty
  Chair*. The quartet is the result of the new local player rules. Codex
  wrote the harpsichord variation using the founder's 1–2–3–5 and 1–2–4–5
  idea. The score used by the browser is generated from
  [the rendering script](prototype/web/research/ensemble.cjs).
- All additional playing code and tests are original to this extension or
  adapted from the sources above. There are no added runtime or CI
  dependencies, weights, outside recordings, personal files or new licences.
  The web prototype retains its existing MIT notice.

See [the rehearsal guide](docs/ensemble.md) for the limits of the score format
and local memory and [the commands](prototype/web/research/README.md) for
reproduction. Synthetic clock errors measure the distance between simulated
events. They do not establish real device latency.
