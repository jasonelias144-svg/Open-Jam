# Open Jam

A live music partner for your phone. Play guitar or piano, and Open Jam listens
and plays along: drums and accompaniment that follow your tempo, with nothing
sent to a server.

Open Jam is the first app of the Open Project app ecosystem. It follows the
project's [policy handbook](https://github.com/jasonelias144-svg/policy-handbook).

## What it will be

The founder decided Open Jam's form on 2026-12-20
([design note](docs/design-note.md), section 5):

- **A native app**, immediately responsive, iPhone first and Android after.
- **Fully offline** for everything that runs on the phone, with **no server in
  the audio path**. Microphone audio never leaves the phone.
- **The standard of a high-end synthesizer app:** clean sound, exact timing,
  and low battery use.
- **Part of the music app world:** an Audio Unit (AUv3) plug-in inside other
  music apps, and MIDI in and out.

## State

Just started. There is no app code yet. The design note says what will be built
and in what order. The first step is a native iPhone app with the real-time
audio core and the current algorithmic engine.

The design builds on Codex's web prototype of Open Jam and on Maestro. Both come
from the School of Melopoetics, and their code has not been brought into this
repository yet.

## Checks

Until code arrives, CI checks the documentation's links:

```sh
python3 tools/check_links.py
python3 -B -m unittest discover -s tools
```

## Licence

CC0 1.0 ([LICENSE](LICENSE)). Anything from outside (libraries, models,
samples) keeps its own licence. Each one is listed with that licence when it
arrives, and must be compatible with a CC0 release: no GPL or AGPL.
