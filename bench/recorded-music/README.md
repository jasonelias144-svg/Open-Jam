# Recorded-music bench

How well does Open Jam follow music it hears but did not start, such as a
solo Bach violin piece playing on a stereo? This bench answers that without a
player in the room, with exact numbers, and reruns in CI on every change.

## What it does

For each of the eight movements of Bach's Partita No. 1 for solo violin
(public domain; see [SOURCE.md](SOURCE.md)), and for each of five variants:

1. **Plays the first minute of the score as audio.** A violin-like voice
   renders the notes at 48 kHz, after 2 s of silence and before 4 s of silence.
2. **Feeds that audio to the prototype's own ear,** exactly as "Listen & play"
   does: Codex's Ear, Pulse and Band from `prototype/web/dist/`, in 16 ms blocks
   with a 92 ms look-ahead (see `listen()` in [bench.cjs](bench.cjs), which
   mirrors `run()` in `prototype/web/research/studio.cjs`). The engine gets
   only the audio.
3. **Scores the result against the score's own beat grid.** Because the audio
   comes from the notes, every beat's true position is known to the sample.

| Variant | Attack | Tempo | Why |
|---|---|---|---|
| `plucked-steady` | 2 ms, decaying | steady | Control: the sharp onsets the tracker was built for |
| `firm-steady` | 12 ms bow | steady | A firmly bowed violin |
| `bowed-steady` | 60 ms bow | steady | A softly bowed violin |
| `plucked-rubato` | 2 ms, decaying | ±8% over 10 s | Control for tempo drift |
| `bowed-rubato` | 60 ms bow | ±8% over 10 s | Soft bow and tempo drift together |

## What the numbers mean

- **On-level share:** the share of 16 ms frames, from the first note to the
  last, in which the tracker's tempo is within 4% of a *metrical level*: a
  pulse a listener could tap, which divides the bar evenly and starts at the
  bar line (`levels` in [cases.json](cases.json)). Half or double tempo counts
  when it is such a level. Frames before the tracker locks count as misses.
- **Within 70 ms:** of the accompaniment's sounding on-beat notes during the
  music, the share that land within 70 ms of a true beat at the level the
  tracker chose. Notes played at a tempo that matches no level count as misses.
- **Lock:** seconds from the first note until the tracker first finds a pulse.
- Also in [baseline.json](baseline.json), per case: how many times it
  restarted, the level it chose most, its median tempo, the median and 90th
  percentile beat error, sounds before the music started, and how long the
  band played on after the music stopped.

## Baseline

Measured with Node 24.24.0 and the engine files whose SHA-256 values are in
[baseline.json](baseline.json). Each cell is *on-level share / within 70 ms*.

| Piece | Meter, score tempo | plucked-steady | firm-steady | bowed-steady | plucked-rubato | bowed-rubato |
|---|---|---:|---:|---:|---:|---:|
| Allemanda | 4/4, ♩ = 32 | 72% / 93% | 71% / 95% | 81% / 0% | 27% / 6% | 22% / 5% |
| Double (of the Allemanda) | 2/2, ♩ = 76 | 96% / 0% | 96% / 0% | 96% / 0% | 20% / 4% | 25% / 13% |
| Corrente | 3/4, ♩ = 130 | 97% / 0% | 97% / 0% | 93% / 0% | 30% / 7% | 26% / 5% |
| Double (Presto) | 3/4, ♩ = 109 | 97% / 100% | 97% / 0% | 70% / 0% | 32% / 10% | 5% / 0% |
| Sarabande | 3/4, ♩ = 55 | 68% / 100% | 65% / 100% | 20% / 100% | 18% / 22% | 4% / 100% |
| Double (of the Sarabande) | 9/8, ♩ = 140 | 0% / 0% | 0% / 0% | 0% / 0% | 0% / 0% | 2% / 0% |
| Tempo di Borea | 2/2, ♩ = 140 | 95% / 100% | 95% / 100% | 87% / 100% | 21% / 24% | 12% / 5% |
| Double (of the Borea) | 2/2, ♩ = 160 | 96% / 0% | 96% / 0% | 37% / 0% | 28% / 8% | 21% / 9% |
| **Mean** | | **78% / 49%** | **77% / 37%** | **61% / 25%** | **22% / 10%** | **14% / 17%** |

Every variant locked in all eight pieces, with a median lock of 1.9 s for the
plucked control and 2.3 s for the soft bow. Nothing sounded before the music
started in any case. The Sarabande's bowed cells rest on few notes (13 and 3
sounding beats), so their "100%" says little.

## What it shows

Each finding is **measured** on this bench, with synthetic audio; how far it
carries to real recordings is **not checked** (see the limits below).

1. **The beat often lands a fixed distance off the bar line, and that distance
   is the opening upbeat.** In the Double of the Allemanda, the Corrente, the
   Presto (firm and bowed) and the Double of the Borea, the tempo is on a
   metrical level in 70–97% of frames, yet the accompaniment's beats sit
   131–230 ms from the true beat. That matches each piece's upbeat (a sixteenth, an eighth, a
   sixteenth, a dotted quarter) to within 20 ms. The band plays steadily, but
   on the wrong part of the beat. The plucked control does it too, so it is
   not the bow. From reading `Pulse.hit` and `pulseFit` (**not tested
   separately**): the phase is fitted to the first onsets heard, and in music
   of even running notes every note fits a beat equally well, so the first
   note decides. The bowed Allemanda is also off, by 220 ms at the eighth
   level, which is not its upbeat; why is **not yet understood**.
2. **Compound meter is not followed.** In the 9/8 Double, the tracker settles
   at 140 BPM, a pulse of two eighths, which does not divide a 9/8 bar. It
   almost never finds the dotted-quarter beat (93 BPM): 2% of frames at most.
3. **Tempo drift is a bigger problem than soft attacks.** With ±8% drift the
   on-level share falls to 22% even for plucked notes (78% steady). A soft bow
   alone costs less: 61% against 78%.
4. **A soft bow slows locking and loses the pulse in slow, sparse music:**
   11.5 s to lock in the Allemanda (4.0 s plucked); 20% on-level in the
   Sarabande (68% plucked); 37% in the Double of the Borea (96% plucked).
5. **Nothing sounds before the music starts,** in any case. After the music
   stops, the band plays on for up to 1.6 s (0.8–1.6 s in the plucked
   control) before falling quiet (`playsOnSeconds`).

## What it does not show

- **Real recordings.** The voice is a band-limited sawtooth with a bow-shaped
  attack, vibrato and a little noise: no room, no speaker, no microphone, no
  player's phrasing. A violin through a stereo and a phone adds all four.
  Running real public-domain recordings is the next step; it needs recordings
  whose licence allows it, and has no exact answer to score against.
- **Musical rubato.** The drift here is a smooth sine, the same in every
  piece. Players slow at cadences and push through runs.
- **Whether the accompaniment sounds good.** The bench scores timing only.
- **Any other build of the engine.** The numbers belong to the engine files
  pinned in the baseline.

## Running it

```sh
node bench/recorded-music/bench.cjs                    # print the results
node bench/recorded-music/bench.cjs --check bench/recorded-music/baseline.json
node --test bench/recorded-music/test/bench.test.cjs   # the bench's own tests
```

It takes about 25 seconds and needs only Node; the baseline was measured with
Node 24.24.0, the version CI pins. The check fails if any number changes, and
also if any engine file changes, so a change to the ear lands with its new
baseline in the same pull request: rerun with `--write` and commit
`baseline.json`. The tests show the scoring can fail: a tracker half a beat
late, or 10% fast, scores zero.
