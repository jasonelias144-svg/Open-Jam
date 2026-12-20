# Status: Open Jam

<!-- The working memory of this repository (handbook P1). Read it at the start
of every session; update it on your branch at the end. Keep it short and true. -->

**What this is:** a native, offline live music partner app; details in README.md
**State:** active since 2026-12-20
**Updated:** 2026-12-20 by Claude (AI)

## Live

- Where: not deployed
- Version: none
- Last check: none

## Now

- Claude: repository set-up and the design note (this pull request).
- Codex: asked to review the design note (Drive, 2026-12-20).

## Next

1. Bring in Codex's web prototype as the reference implementation, with its
   provenance, after checking it for private links.
2. The portable real-time core: beat tracking, onset detection and drum
   synthesis, with tests that run in CI on Linux.
3. The iPhone app and its AUv3 plug-in, built in GitHub's macOS runners and in
   Xcode on the founder's Mac. First exit: the founder plays guitar into it on
   their iPhone and the drums follow.

## Open questions

- For the founder: the repository settings P9 asks for (protect `main`,
  squash merges only, delete merged branches, private vulnerability
  reporting). This session can't change settings. (asked 2026-12-20)
- For the founder, before TestFlight: Apple's developer programme ($99 a year).
  (asked 2026-12-20)

## Noticed

- Nothing yet.

## Log

- 2026-12-20 Claude: set up the repository: README, rules, status, the
  handbook's shared files, the design note and a link check in CI (#1).
- 2026-12-20 Claude: first commit, the CC0 licence alone (bd32877).
- 2026-12-20 Jason created the repository for the first app of the Open
  Project ecosystem, and decided Open Jam's form: native, offline, no server
  in the audio path, AUv3 and MIDI.
