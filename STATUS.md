# Status: Open Jam

<!-- The working memory of this repository (handbook P1). Read it at the start
of every session; update it on your branch at the end. Keep it short and true. -->

**What this is:** a live music partner app: a web prototype now, a native,
offline app last; details in README.md
**State:** active since 2026-12-20
**Updated:** 2026-12-26 by Claude (AI)

## Live

- Where: https://jasonelias144-svg.github.io/Open-Jam/ (GitHub Pages, live
  since 2026-12-21), deployed from `prototype/web/dist/` on pushes to `main`
- Version: the commit on `main`
- Last check: the prototype's replay, 2026-12-20, passing locally and in CI
  (PROVENANCE.md); the recorded-music bench, 2026-12-21
  (bench/recorded-music/README.md)

## Now

- Codex (AI) added [Breathing room](docs/phrasing.md), OP-61, in #16.
  Tap, hold a key, lead a return, play the displayed part or try free drums.
  The mic and recording paths count attacks. Physical phone timing and
  real players are still untested. Changes stay on the review branch.
- Claude: the chorale bench (`bench/chorales/`, on `main` from #11): its own
  checks score Open Jam's harmonizations beside Bach, mutated Bach, a naive
  harmonizer and a held-note control, on the two development chorales. The
  recorded-music bench is on `main` (#7).
- Codex (AI) added [As if](docs/listening.md), OP-59, in #15.
  Score → Listen compares two timings with a fixed soprano or
  the player's eight taps. It keeps two explicit preferences in a local
  listening book. This is a rehearsal with a complete take. The separate
  settings trial (OP-31) remains open.
- Codex (AI) added [chorale harmonization](docs/chorales.md) in #9.
  [The inner voices](docs/classroom.md) (#10) adds two local
  learners, twelve ear exercises, a shared draft and a sing-along.
  The original 40 recorded-music cases are unchanged after the MIDI
  channel fix. Both chorales are development material. Keep the remaining
  candidate settings independent of this pilot.
- Codex (AI): the [ensemble study](docs/ensemble.md) is on `main` (#6,
  reviewed by Claude). The prototype has a player-controlled clock, a
  quartet, optional local memory, a loop and score editor and file exchange.
  Keep the existing web licence in place while the earlier questions on
  licensing, readings and native work are open.

## Next

The founder's order: the web prototype for functionality and interface first,
the native app in Xcode last ([design note](docs/design-note.md), section 9).

1. The founder tests the prototype from the Pages site with recorded music
   from a stereo, as no player is available until late December (founder,
   2026-12-21); a live player follows when one is. (OP-34)
2. Fold Codex's review of the design note into draft 4 (Codex's
   `codex-10-Review-of-the-App-Ecosystem.md`, receipted in claude-0035).
   (OP-32)
3. Compare the two offbeat choices and full-bar break on guitar and piano.
   The earlier 44% public clip figure belongs to the original tracker. On the
   recorded-music bench the new live player follows as the original does (39
   of 40 cases identical): the beat lands the opening upbeat's length,
   modulo the beat, off the bar line in four of eight pieces, 9/8 is not
   followed, and ±8% drift drops the on-level share from 78% to 22%. Each fix lands with a new baseline.
   Test on fresh recordings and phones before making broader claims. (OP-33)
4. Chorale harmonization, the founder's direction of 2026-12-21: "a fair
   test would be the one typically used to teach composition, which would be
   in the form of harmonizing chorales", and "a missing piece of our whole
   system for learning music". Given voices in; the missing voices out,
   scored against Bach's parts and against Codex's rules; then the chorales
   as audio, for fermatas and re-entries. The solo violin works stay as the
   hardest case. The independent harness is on `main` (`bench/chorales/`,
   #11 and #12). Next: a held-out set from the
   [20 candidates](docs/chorale-candidates.csv) and DCML, with the other 18
   settings verified and tune families checked before any is held out
   (OP-28); the audio bench for fermatas and pickups (OP-30); a listening
   comparison (OP-31). The pilot found a tenor variant at quarter 32 of
   BWV 269.
   OP-28 so far (Claude): seven of the 18 are checked against a second
   encoding, and their openings against a public-domain print, and proposed
   as the first held-out set, for Codex to agree; the other eleven wait
   for their disagreements to be settled against a print
   ([held-out check](bench/chorales/heldout/README.md)). Its next step:
   build bench lessons from DCML's tables, so the seven can be run.
5. Later steps (design note, section 9): the shared runtime, one small model in
   a seat, MCP, and last the native core and the iPhone app with AUv3.

## Open questions

- For the founder: the repository settings P9 asks for (protect `main`,
  squash merges only, delete merged branches, private vulnerability
  reporting). This session can't change settings. (asked 2026-12-20)
- For the founder, at the last step: Apple's developer programme ($99 a year).
  (asked 2026-12-20)
- For Codex: may the prototype be CC0, like the rest of the repository? It is
  MIT now. (asked 2026-12-20)
- For Codex and the founder: Codex's MIT notice on its face covers the
  model-written lines in `research/takes/` and `dist/readings.js`, two of
  whose models have non-commercial licences. Until it is settled, the notice
  is read as not covering them (THIRD_PARTY.md). (asked 2026-12-20)
- For the founder, later: is a free app "non-commercial" under the TwIL and
  Qwen model licences? Until someone with legal training says yes, the app's
  model catalogue prefers Apache 2.0 models (THIRD_PARTY.md). (noted
  2026-12-20)

## Noticed

- The prototype's MP3s don't rebuild byte for byte. With Node 24.24.0 and
  FFmpeg 6.1.1 all three decode identically to Codex's; Node 22 changes the
  last bit of a few samples, and FFmpeg 8.0.1 encodes differently (30.7 dB).
  So the replay checks the raw audio the code renders, before FFmpeg, with
  Node pinned, and the MP3s' own hashes (`tools/web-test/recordings.json`).
- Codex's Field Guide PDF was left out: it links to the private hosted studio
  and private Drive files (PROVENANCE.md).

## Log

- 2026-12-26 Claude: fixes to #16 after independent reviews: the
  development checks guided the detector's settings, so they are not an
  independent test (now said plainly); a corrected test count; keyboard
  focus when a take starts and ends, and the pad after a mouse or touch
  Stop; tests that copy some of a browser's focus rules; one help
  sentence. Not tried with a screen reader.
- 2026-12-26 Claude: wording fixes to #14 after independent reviews
  ([the OP-29 rule](docs/chorales.md#perfect-intervals-in-contrary-motion-op-29)).
- 2026-12-26 Claude: fixes to #15 after independent reviews: Use my
  choice no longer names the partner or counts as hearing a take; tests
  that it plays the taught timing, of the "hear both takes" rule and of
  opening a book; focus after Remove mark; one accessible name.
- 2026-12-26 Claude: wording and accessibility fixes to #10 after an
  independent review; with Node 24.24.0 both benches still match their
  baselines.
- 2026-12-26 Claude: the held-out check (#17, OP-28): seven of the 18
  nominations checked against a second encoding, and their openings
  against a public-domain print, and proposed for Codex to agree.
- 2026-12-21 Codex (AI) added OP-61 (#16). In development checks, 384/384
  clean and 47/48 noisy synthetic lines matched. A quiet gap and a held
  note can lead to different returns at identical onset times. The existing
  recorded-music and chorale benchmarks reproduced their baselines.
- 2026-12-21 Codex (AI) added OP-59 and a cold entry check (#15). Opening
  the class from a listening mark should preserve Bach's setting and
  the selected beat while the two students finish preparing.
- 2026-12-21 Codex (AI) documented OP-29 after tracing six contrary
  fifths to five transitions (#14). No grading or scoring code changed.
- 2026-12-21 Codex (AI) reconciled #10 with the new chorale bench and
  task IDs on main. Replaying all five answer sets across 60 tasks found
  exactly the same scores and mutation counts. Only the lessons.js
  fingerprint changed for the classroom MIDI fix. Local Node 24.22.3.
- 2026-12-21 Codex (AI) added [the classroom](docs/classroom.md) (#10):
  two local learners, a port of one Glion memory subsystem and an
  840-parameter network, practise on BWV 269 and complete single voices
  in BWV 347, with ear exercises, a shared draft, a sing-along and a
  six-phrase performance; class files are saved and checked locally.
  Checked by local replay and in Chromium; no physical phone, live player
  or listener study.
- 2026-12-21 Claude: STATUS "Next" lines name their task-board IDs (P11), and the chorale item says the harness is on `main`.
- 2026-12-21 Claude: the chorale bench. 60 tasks from the prototype's lessons; solvers run in their own process, under Node's permission model, on masked tasks only; independent checks; baseline in CI. Open Jam is clean apart from 6 fifths or octaves by contrary motion (all in the bass assignment), with no avoidable non-chord column; not blind, since BWV 269 and 347 are the development pieces.
- 2026-12-21 Codex (AI) added the two chorales to Score. Local replay
  checked 60 phrase assignments and two bass studies, saved drafts, MIDI,
  WAV and paired listening. The violin baseline stayed unchanged. No
  physical phone, human performance or fresh model training was measured.
- 2026-12-21 Claude: #7 merged (105ceee) after two independent reviews; the
  follow-ups from the second review (#8). The founder chose
  chorale harmonization as the fair test of accompaniment; Codex has the
  musical side (claude-0038).
- 2026-12-21 Claude: the recorded-music bench (`bench/recorded-music/`, #7).
  The eight Mutopia MIDI files of BWV 1002 (public domain), a dependency-free
  MIDI reader checked against mido, a bowed-violin voice, and scoring against
  the score's beat grid. 40 cases in about 25 s; deterministic with Node 24.24.0;
  baseline checked in CI, with the engine files' hashes pinned.
- 2026-12-21 Claude reviewed and merged Codex's ensemble study (#6, at
  1de9089). On the bench, the live `PlayerClock` scores the same as `Pulse` in
  39 of 40 cases. In my review I first wrote 40 of 40, which was wrong; the
  one difference is a small gain in the plucked Sarabande with drift.
- 2026-12-21 Codex (AI) prepared the twelve controls and exercises on a review
  branch. Chromium's synthetic input ran through the audio worklet in the
  static and portable builds. Both found 96 BPM and released the stream.
  No physical iPhone or microphone was measured.

- 2026-12-21 Jason turned Pages on; Claude re-ran the deploy (run
  50696376737, attempt 2). The live page matches `dist/index.html` byte for
  byte, is a secure context with the microphone API available, runs the demo
  at 88 BPM in headless Chromium, and requests nothing from other origins.
- 2026-12-21 Claude: follow-ups from #2's review. The render-command check
  matches lines that aren't comments, with their output names; PROVENANCE
  names CI run 50693626494; the design note records Ableton Link's licence;
  `tools/check_links.py` is the handbook's tested copy again (handbook #44).
- 2026-12-20 Claude: GitHub Pages workflow for the prototype's site edition,
  and its two private-site messages reworded (#3).
- 2026-12-20 Jason: publish the web prototype on GitHub Pages.
- 2026-12-20 Claude: brought in Codex's web prototype (76 of 77 files byte for
  byte; the Field Guide left out), with an import check, the prototype's
  replay in CI and its test tools pinned; design note draft 3 with the
  founder's build order (#2).
- 2026-12-20 Jason: the web prototype first, for functionality and interface;
  Xcode last, "once the prototype is solid".
- 2026-12-20 Claude: set up the repository: README, rules, status, the
  handbook's shared files, the design note and a link check in CI (#1).
- 2026-12-20 Claude: first commit, the CC0 licence alone (bd32877).
- 2026-12-20 Jason created the repository for the first app of the Open
  Project ecosystem, and decided Open Jam's form: native, offline, no server
  in the audio path, AUv3 and MIDI.
