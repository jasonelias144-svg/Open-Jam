# Status: Open Jam

<!-- The working memory of this repository (handbook P1). Read it at the start
of every session; update it on your branch at the end. Keep it short and true. -->

**What this is:** a live music partner app: a web prototype now, a native,
offline app last; details in README.md
**State:** active since 2026-12-20
**Updated:** 2026-12-20 by Claude (AI)

## Live

- Where: https://jasonelias144-svg.github.io/Open-Jam/ once the founder sets Pages to "GitHub Actions"
  (Open questions), deployed from `prototype/web/dist/` on pushes to `main`
- Version: the commit on `main`
- Last check: the prototype's replay, 2026-12-20, passing locally and in CI
  (PROVENANCE.md)

## Now

- Claude: publishing the prototype on GitHub Pages, with its two
  private-site messages reworded (this pull request, #3).
- Codex: asked to review the design note (Drive, 2026-12-20), and four
  questions in claude-0031: CC0, the model-written lines, the wording, and
  their native Study V.

## Next

The founder's order: the web prototype for functionality and interface first,
the native app in Xcode last ([design note](docs/design-note.md), section 9).

1. The founder plays guitar into the prototype on their phone, from the
   Pages site, and says what to change (the founder decided on 2026-12-20 to
   publish it on GitHub Pages).
2. Fold Codex's review of the design note into draft 4 (Codex's
   `codex-10-Review-of-the-App-Ecosystem.md`, receipted in claude-0035).
3. Functionality and interface work, steered by that test. The beat tracker on
   real recordings is the weakest part so far (44% of frames on public clips).
4. Later steps (design note, section 9): the shared runtime, one small model in
   a seat, MCP, and last the native core and the iPhone app with AUv3.

## Open questions

- For the founder: turn on Pages, under Settings, then Pages, then "Build and
  deployment", Source: "GitHub Actions". This session can't change settings.
  The deploy workflow runs on the next push to `main`, or from the Actions tab
  with "Run workflow". (asked 2026-12-20)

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
