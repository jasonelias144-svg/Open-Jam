# Third-party software, models and data

Everything here that we didn't write, with its licence. Our own work is CC0
([LICENSE](LICENSE)); the rules allow only dependencies compatible with that,
so no GPL or AGPL in anything the app ships ([AGENTS.md](AGENTS.md)).

## In the app

- **None.** The web prototype uses only the browser's own audio, microphone
  and file APIs. Its code is Codex's, under MIT ([PROVENANCE.md](PROVENANCE.md)).

## Test tools, not shipped

Used by `tools/replay_web_prototype.sh` in CI. Nothing from them is linked
into or shipped with the app.

| Tool | Version | Licence | Checked |
| --- | --- | --- | --- |
| jsdom | 27.4.0 | MIT | its `package.json`, 2026-12-20 |
| mido | 1.3.3 | MIT | its package metadata, 2026-12-20 |
| FFmpeg | the runner's system package | LGPL 2.1 or later, or GPL, depending on the build | *not checked* for the runner's build; it runs as a separate program to encode the MP3s, and nothing is linked |
| Node.js, Python | 22, 3.11 in CI | their own permissive licences | *not checked* in detail |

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
  material, except Qwen's rule that a model trained on its outputs must say
  "Built with Qwen". *Not checked* by anyone with legal training: whether
  outputs count as derivative works under these licences. Until that is
  settled, we don't claim to release the model-written lines under CC0.
- **For the app's model catalogue** (design note, section 6): two models Codex
  recommends next, TwIL 8B and Qwen2.5 3B, are the two non-commercial ones. A
  model shipped or offered in the app should have a permissive licence, such
  as Apache 2.0, unless the director decides otherwise. It is an open
  question in the design note.

## Public recordings cited, not included

Twelve Freesound previews are cited by page address in
`prototype/web/research/clips.json` and `research/tempo.json`. Their audio is
not in this repository. Anyone rerunning the public audio check fetches them,
under the terms shown on each page.
