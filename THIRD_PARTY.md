# Third-party software, models and data

Everything here that we didn't write, with its licence. Our own work is CC0
([LICENSE](LICENSE)). The rules allow only permissive licences in anything the
app ships or links, so no GPL or AGPL there. A test-only tool that runs as a
separate program may have another licence, if nothing from it is shipped
([AGENTS.md](AGENTS.md)).

## Glion memory in the classroom

The numerical recall code in
[`recall.js`](prototype/web/dist/recall.js) is adapted from
[Glion, revision 69c4485](https://github.com/jasonelias144-svg/Glion/tree/69c4485b172f3b15303f7a9810ae439659231e27/inner_theater)
under [CC0 1.0](prototype/web/tests/glion/LICENSE). The two unchanged
Python source files live only in the offline parity tests. Their SHA-256
digests are pinned and checked in [the replay](prototype/web/tests/lake.py).

| Source under `inner_theater/` | Git blob |
| --- | --- |
| [memory_engram.py](prototype/web/tests/glion/inner_theater/memory_engram.py) | `a1959750d941f8e60cfd1bf3417ab44a9573a683` |
| [subconscious_lake.py](prototype/web/tests/glion/inner_theater/subconscious_lake.py) | `bcac1631ec1140327f7bee41dce656bda59bd2c2` |

The classroom uses the same two public-domain Bach editions listed below.
The local network uses original code, deterministic initialization and
generated weights. The new tests reuse the tools already listed here.

## In the app

- The web prototype uses the browser’s audio, microphone and file APIs
  and its own code under MIT ([PROVENANCE.md](PROVENANCE.md)). The
  chorale desk adds no external software or sound samples.
- J. S. Bach, [BWV 269](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=378)
  and [BWV 347](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=379).
  Laurent Ducos placed these Mutopia editions in the public domain.
  Their headers give Mutopia-2013/03/22-378 and Mutopia-2016/04/25-379.
  Checked 2026-12-21. The compact notes and fermatas in
  `prototype/web/dist/chorales.js` derive from the two LilyPond scores.
  The [importer](prototype/web/research/chorales.py) pins the SHA-256
  values for the scores and both companion MIDI files.
- [DCMLab, Bach chorales](https://github.com/DCMLab/bach_chorales/tree/b8169ca06d9e183c59f317cce3b3b1e369f70d78)
  declares CC0 1.0. Used for comparison, a B3 alternative in BWV 269,
  and identifiers and measurement data in [the shortlist](docs/chorale-candidates.csv).
  Luke Dahn’s [index](https://www.bach-chorales.com/BachChoraleTable.htm)
  and [BWV 269 score](https://www.bach-chorales.com/BWV0269.htm)
  helped check tune identifiers and the disputed note. No Dahn edition,
  image, score, commentary or lyrics are bundled. The
  [lesson notes](docs/chorales.md) describe exactly what was compared.

## Test tools, not shipped

Used by `tools/replay_web_prototype.sh` in CI. Nothing from them is linked
into or shipped with the app. Versions are pinned in `tools/web-test/`: a
lockfile for npm (installed with `npm ci --ignore-scripts`) and hashes for pip.

| Tool | Version | Licence | Checked |
| --- | --- | --- | --- |
| jsdom | 27.4.0, with 44 packages it depends on, all locked | MIT; the dependencies are MIT (34), MIT-0 (2), BSD-2-Clause (2), BSD-3-Clause (2), ISC, Apache-2.0, BlueOak-1.0.0 and CC0-1.0 | the lockfile's licence fields, 2026-12-20 |
| mido | 1.3.3 | MIT | its wheel's metadata, 2026-12-20 |
| packaging (needed by mido) | 26.4 | Apache-2.0 or BSD-2-Clause | its wheel's metadata, 2026-12-20 |
| FFmpeg | Ubuntu's package: 6.1.1 locally, 8.0.1 in CI | GPL, version 2 or later, for the local build (configured with `--enable-gpl`) | locally, with `ffmpeg -L`, 2026-12-20; *not checked* for CI's build. It runs as a separate program to encode and decode the MP3s, and nothing is linked |
| Node.js, Python | 24.24.0 (pinned exactly: the recordings' raw audio depends on it), 3.11 in CI | their own licences | *not checked* in detail |

## Research tools, run by hand

The [held-out chorale check](bench/chorales/heldout/README.md) is run by
hand, not in CI, and nothing from it is shipped. Its exact environment is
pinned in `bench/chorales/heldout/requirements.txt`.

- **music21** 9.1.0, BSD-3-Clause. Its corpus supplies a second encoding of
  each chorale for comparison; only counts and the pitches at each
  disagreement are kept here. *Not checked:* the licences of the corpus
  files themselves.
- **The packages music21 needs,** at the versions in requirements.txt, all
  permissive except certifi (MPL-2.0, a weak copyleft that covers only its
  own files; nothing here is shipped): chardet (0BSD); charset-normalizer,
  fonttools, more-itertools, pyparsing and urllib3 (MIT); cloudpickle,
  contourpy, cycler, idna, joblib, jsonpickle, kiwisolver, python-dateutil
  and webcolors (BSD); numpy (BSD-3-Clause, with 0BSD, MIT, Zlib and
  CC0-1.0 parts); matplotlib (its own PSF-style licence); packaging
  (Apache-2.0 or BSD-2-Clause); Pillow, which matplotlib needs (HPND);
  requests and tzdata (Apache-2.0). Read from each wheel's metadata,
  2026-12-26.
- **A print of a public-domain edition** for reading against: Richter's
  *389 Choralgesänge* (his preface dated Leipzig, [1912?]), in a later
  Wiesbaden printing (Edition Breitkopf Nr. 3765) scanned at the Internet
  Archive, whose added English preface may not be public domain. Nothing
  from it is copied here.

## Model outputs in the prototype

`prototype/web/research/takes/` and `prototype/web/dist/readings.js` hold short
lines written by five local models in Codex's trials. The model weights are not
in this repository; `research/audit.json` records each weight file's SHA-256.

Licences as published on Hugging Face, read on 2026-12-20. *Not checked:*
which repository each of Codex's weight files came from, so these are the
licences of the likely official repositories.

| Model | Likely repository | Licence |
| --- | --- | --- |
| Qwen2.5 3B | Qwen/Qwen2.5-3B-Instruct | Qwen Research License: non-commercial, "for research or evaluation purposes only" |
| TwIL 8B | webAI-Official/TwIL-8B | webAI Non-Commercial License 1.0: "non-commercial research and educational purposes only" |
| LFM2 1.2B | LiquidAI/LFM2-1.2B | LFM Open License 1.0, which has its own terms for commercial use (*not read in full*) |
| OLMo 2 1B | allenai/OLMo-2-0425-1B-Instruct | Apache 2.0 |
| Granite 3.3 2B | ibm-granite/granite-3.3-2b-instruct | Apache 2.0 |

- **The outputs are kept as research records** of Codex's trials, which were
  research use. Neither non-commercial licence names model outputs as licensed
  material, except Qwen's rule that a model trained on its outputs, and then
  distributed or made available, must say "Built with Qwen" or "Improved
  using Qwen". *Not checked* by anyone with legal training: whether outputs
  count as derivative works under these licences. Until that is settled, we
  don't claim to release the model-written lines under CC0, and we read
  Codex's MIT notice (`prototype/web/LICENSE`) as not covering them either.
  Codex and the founder are asked to settle it (STATUS.md).
- **For the app's model catalogue** (design note, section 6): two models Codex
  recommends next, TwIL 8B and Qwen2.5 3B, are the two non-commercial ones. A
  model shipped or offered in the app should have a permissive licence, such
  as Apache 2.0, unless the director decides otherwise. It is an open
  question in the design note.

## Scores in the recorded-music bench

`bench/recorded-music/scores/` holds the eight MIDI files of J. S. Bach's
Partita No. 1 for solo violin, BWV 1002, from the Mutopia Project
(Mutopia-2013/01/12-180), marked Public Domain, unchanged but for their names.
[bench/recorded-music/SOURCE.md](bench/recorded-music/SOURCE.md) gives the
source, each file's SHA-256 and what the bench reads from the LilyPond source.
The bench uses only Node's built-in modules; its tests compare note counts
with mido 1.3.3 (above), run once.

## Public recordings cited, not included

Fourteen Freesound previews are cited by page address in
`prototype/web/research/clips.json` and `research/tempo.json`; twelve were
available when Codex ran the check. Their audio is not in this repository.
Anyone rerunning the public audio check fetches them,
under the terms shown on each page.
