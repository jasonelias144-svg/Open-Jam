# Open Jam

A live music partner for your phone. Play guitar or piano, and Open Jam listens
and plays along: drums and accompaniment that follow your tempo, with nothing
sent to a server.

Open Jam is the first app of the Open Project app ecosystem. It follows the
project's [policy handbook](https://github.com/jasonelias144-svg/policy-handbook).

## What it will be

The founder decided Open Jam's form on 2026-12-20
([design note](docs/design-note.md), section 5). The finished app is:

- **A native app**, immediately responsive, iPhone first and Android after.
- **Fully offline** for everything that runs on the phone, with **no server in
  the audio path**. Microphone audio never leaves the phone.
- **The standard of a high-end synthesizer app:** clean sound, exact timing,
  and low battery use.
- **Part of the music app world:** an Audio Unit (AUv3) plug-in inside other
  music apps, and MIDI in and out.

## How it gets there

Also the founder's decision: "We will do as much as we can do with the web app
toward the functionality and interface design, and then move to official
mobile app development with XCode as the last step, once the prototype is
solid." The steps are in the design note, section 9.

## State

- **The web prototype is here,** in [prototype/web/](prototype/web/README.md):
  Codex's Open Jam from the School of Melopoetics, brought in unchanged except
  for one file ([PROVENANCE.md](PROVENANCE.md)). It runs in a browser with no
  server, account or download: open `prototype/web/Open-Jam.html`, or serve
  `prototype/web/dist/` from a secure (HTTPS) page for the microphone.
- **Tested so far** with synthetic signals and a simulated browser. Not yet on
  a real phone.
- **Next:** functionality and interface work on the prototype (STATUS.md).

## Checks

```sh
python3 tools/check_links.py             # the documentation's links
python3 -B -m unittest discover -s tools # the tools' own tests
python3 tools/check_import.py            # the prototype as first committed is Codex's delivery
bash tools/replay_web_prototype.sh       # the prototype's own checks, rebuilt and compared
```

The last one needs Node 24.24.0 exactly (the recordings' raw-audio hashes
depend on it) and FFmpeg, and the test-only tools pinned in
`tools/web-test/` ([THIRD_PARTY.md](THIRD_PARTY.md)):

```sh
npm ci --prefix tools/web-test --ignore-scripts
python3 -m pip install --require-hashes -r tools/web-test/requirements.txt
```

CI runs all four checks.

## Licence

CC0 1.0 ([LICENSE](LICENSE)), except:

- **The web prototype** is Codex's, under MIT
  ([prototype/web/LICENSE](prototype/web/LICENSE)), a permissive licence.
- **Anything from outside** (libraries, models, samples) keeps its own
  licence, listed in [THIRD_PARTY.md](THIRD_PARTY.md). What the app ships must
  be compatible with a CC0 release: no GPL or AGPL. The model-written lines in
  the prototype's research records are not released under CC0 by us
  (THIRD_PARTY.md says why).
