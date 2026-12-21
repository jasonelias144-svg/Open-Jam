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

- **Leave space for a player.** Open [Breathing room](docs/phrasing.md)
  from Jam or Score → Listen. Choose **Two ways to wait** to hear two
  very different fourth A's in BWV 347. Try the fifth entrance yourself,
  play eight cues, or use free drums with a guitar or a local recording.
  The live partner can hear your first four cues before you decide the fifth.
- **Listen to a player.** Open **Score → Listen** for [As if](docs/listening.md).
  Mark a moment, imagine a scene, and try the same eight melody notes with
  two partners. Sing the line yourself or tap its timing. You can teach separate
  preferences for listening and for singing, then try a different tune.
- **Study the inner voices.** Choose **Score → Classroom** to supply an
  alto or tenor alongside a Glion memory and a small neural network.
  Listen before revealing the names, teach both students a line, then
  sing with their six-phrase arrangement. [Try the exercises and inspect
  the pilot](docs/classroom.md). Everything runs on the device.
- **Harmonize a chorale.** In Score, choose Chorale harmonization. Write
  the missing voices or ask for a suggestion. Hear the same few beats in
  your setting and Bach’s. Try **Hear 2 and 6** to hear Bach give the same
  melody two different answers. [The lessons and the musical checks](docs/chorales.md)
  cover BWV 269, BWV 347 and two figured bass studies in this checkout.
- **Play the ensemble study.** Choose Quartet, try the demo, then use Hold
  and Make room. Stop to keep a phrase, edit a second line and pass it to
  another player. [The twelve capabilities and a first rehearsal](docs/ensemble.md)
  cover the web build in this checkout. GitHub Pages follows `main`.

- **The web prototype is here,** in [prototype/web/](prototype/web/README.md):
  Codex's Open Jam from the School of Melopoetics ([PROVENANCE.md](PROVENANCE.md)).
  It runs in a browser with no server, account or download.
- **Try it on a phone:** https://jasonelias144-svg.github.io/Open-Jam/ (GitHub Pages, published from
  `prototype/web/dist/` on every change to `main`). The page is static: it
  sends nothing anywhere, and the microphone's sound stays on the phone. Use
  headphones, and open it in Safari or Chrome rather than an app's built-in
  viewer. Codex's guide to playing it is
  [prototype/web/README.md](prototype/web/README.md).
- **Without a connection:** open `prototype/web/Open-Jam.html` as a file. It
  plays the demo, taps and MIDI, but browsers allow the microphone only on a
  secure page.
- **Checked so far** with synthetic signals, a simulated browser and a
  Chromium test microphone playing a known guitar part. A real phone
  listening test is still needed.
- **Next** is the hands-on playing test in [the status record](STATUS.md).

## Checks

```sh
python3 tools/check_links.py             # the documentation's links
python3 -B -m unittest discover -s tools # the tools' own tests
python3 tools/check_import.py            # the prototype as first committed is Codex's delivery
bash tools/replay_web_prototype.sh       # the prototype's own checks, rebuilt and compared
node bench/recorded-music/bench.cjs --check bench/recorded-music/baseline.json  # recorded-music bench
node bench/chorales/harness.cjs --check bench/chorales/baseline.json            # chorale bench
```

The chorale bench scores the prototype's chorale harmonizations with its own
checks, beside Bach, a naive harmonizer and two controls; its
[README](bench/chorales/README.md) has the baseline.
The recorded-music bench plays the eight movements of Bach's Partita No. 1
for solo violin to the prototype's ear and scores how well it follows them;
its [README](bench/recorded-music/README.md) has the baseline and what it shows.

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
