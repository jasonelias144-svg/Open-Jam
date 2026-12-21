# Recorded-music bench

How well does Open Jam follow music it hears but did not start, such as a
solo Bach violin piece playing on a stereo? This bench answers that without a
player in the room, with exact numbers, and reruns in CI on every change.

## What it does

For each of the eight movements of Bach's Partita No. 1 for solo violin
(public domain; see [SOURCE.md](SOURCE.md)), and for each of five variants:

1. **Plays the first minute of the score as audio.** A violin-like voice
   renders the notes at 48 kHz, after 2 s of silence and before 4 s of silence.
2. **Feeds that audio to the prototype's own ear,** as "Listen & play" does:
   Codex's Ear, PlayerClock and Band from `prototype/web/dist/`, in 16 ms
   blocks with a 92 ms look-ahead. `listen()` in [bench.cjs](bench.cjs) is a
   copy of the microphone loop in `dist/studio.js` (`begin`, `setupEar`,
   `step`). The engine gets the audio and the band's settings (the feel, and
   piano keys for harmony), never the score. Neither setting changes any
   number here. The timing is idealised: the page receives audio in
   512-sample chunks and steps on a 17 ms timer, while the bench feeds 16 ms
   blocks in step. Fed the page's way, 21 of 40 cases change in some field,
   3 of them by more than 0.0015 in a share or a lock time, all with drift,
   and no finding changes (measured in
   [the second review of #7](https://github.com/jasonelias144-svg/Open-Jam/pull/7#issuecomment-7903455908)).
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
- Also in [baseline.json](baseline.json), per case:
  - `starts`: how many times it locked, the first time included;
  - the level it chose most, and its median tempo;
  - the median and 90th-percentile beat error;
  - `soundsBeforeMusic`: notes the band played before the music started;
  - `playsOnSeconds`: how long after the music ended the band's last note
    started.
- Medians average the two middle values of an even list. The means in the
  table are of the per-case values stored in `baseline.json`, to one
  decimal, and weight every piece equally, however many beats it has.

## Baseline

Measured with Node 24.24.0 and the engine files whose SHA-256 values are in
[baseline.json](baseline.json). Each cell is *on-level share / within 70 ms*.

| Piece | Meter, score tempo | plucked-steady | firm-steady | bowed-steady | plucked-rubato | bowed-rubato |
|---|---|---:|---:|---:|---:|---:|
| Allemanda | 4/4, ♩ = 32 | 72% / 93% | 71% / 95% | 81% / 0% | 27% / 6% | 22% / 5% |
| Double (of the Allemanda) | 2/2, ♩ = 76 | 96% / 0% | 96% / 0% | 96% / 0% | 20% / 4% | 25% / 13% |
| Corrente | 3/4, ♩ = 130 | 97% / 0% | 97% / 0% | 93% / 0% | 30% / 7% | 26% / 5% |
| Double (Presto) | 3/4, ♩ = 109 | 97% / 100% | 97% / 0% | 70% / 0% | 32% / 10% | 5% / 0% |
| Sarabande | 3/4, ♩ = 55 | 68% / 100% | 65% / 100% | 20% / 100% | 19% / 22% | 4% / 100% |
| Double (of the Sarabande) | 9/8, ♩ = 140 | 0% / 0% | 0% / 0% | 0% / 0% | 0% / 0% | 2% / 0% |
| Tempo di Borea | 2/2, ♩ = 140 | 95% / 100% | 95% / 100% | 87% / 100% | 21% / 24% | 12% / 5% |
| Double (of the Borea) | 2/2, ♩ = 160 | 96% / 0% | 96% / 0% | 37% / 0% | 28% / 8% | 21% / 9% |
| **Mean** | | **77.7% / 49.1%** | **77.1% / 36.8%** | **60.5% / 25.0%** | **22.0% / 10.1%** | **14.5% / 17.0%** |

- **Locking:** every variant locked in all eight pieces. The median lock was
  2.1 s for the plucked control and 2.3 s for the soft bow.
- **Before the music:** nothing sounded in any case.
- **Small samples:** the Sarabande's bowed cells rest on few notes (13 and 3
  sounding beats), so their "100%" says little. That one cell lifts the
  bowed-rubato mean for "within 70 ms" above the plucked-rubato one; without
  the Sarabande it is 5%.
- **A yardstick for drift:** under the ±8% drift, a tracker that ignored it
  and held the average tempo would be on level about 32% of the time.

## What it shows

Each finding is **measured** on this bench, with synthetic audio; how far it
carries to real recordings is **not checked** (see the limits below).

1. **The beat often lands a fixed distance off the bar line, and that distance
   comes from the opening upbeat.** In eleven cells across four pieces, the
   accompaniment's beats sit 131–230 ms from the true beat:
   - the Double of the Allemanda, the Corrente and the Double of the Borea,
     in all three steady variants;
   - the Presto, firm and bowed.

   In each, the distance matches the upbeat's length, taken modulo the beat,
   to within 20 ms. The upbeats are a sixteenth, an eighth, a sixteenth and a
   dotted quarter; against the Borea Double's half-note beat, the dotted
   quarter leaves an eighth. The band plays steadily, but on the wrong part of
   the beat.

   Most of these cells have the tempo right (93–97% of frames on level). The
   soft-bowed Presto (70%) and the soft-bowed Double of the Borea (37%) also
   lose the tempo. The plucked control does it too, so the bow doesn't cause
   it.

   From reading `Pulse.hit` and `pulseFit` (**not tested separately**): the
   phase is fitted to the first onsets heard, and in music of even running
   notes every note fits a beat equally well, so the first note decides. The
   bowed Allemanda is also off, by 220 ms at the eighth level, which is not
   its upbeat; why is **not yet understood**.
2. **Compound meter is not followed.** In the 9/8 Double, the tracker settles
   at 140 BPM, a pulse of two eighths, which does not divide a 9/8 bar. It
   almost never finds the dotted-quarter beat (93 BPM): 2% of frames at most.
3. **Tempo drift is a bigger problem than soft attacks.** With ±8% drift the
   on-level share falls to 22% even for plucked notes (78% steady), below the
   32% a tracker would get by ignoring the drift. A soft bow alone costs less:
   60.5% against 77.7%.
4. **A soft bow slows locking or loses the pulse in some pieces, slow and
   fast alike:**
   - the Allemanda took 11.5 s to lock (4.0 s plucked);
   - the Sarabande was on level 20% of the time (68% plucked);
   - the Presto 70% (97% plucked);
   - the Double of the Borea, the fastest movement, 37% (96% plucked).
5. **Nothing sounds before the music starts,** in any case, though that
   silence is digital, which a stereo won't give. After the music stops, the
   band's last note starts up to 1.6 s later (0.8–1.6 s in the plucked
   control).
6. **The live player and the original pulse follow alike.** Run with the
   original `Pulse` in place of `PlayerClock` (`--clock Pulse`), 39 of 40
   cases score the same. In the plucked Sarabande with drift, the player's
   re-phasing rule engages and does slightly better: it has a pulse in 63% of
   the frames against 59% (`trackedShare`). The rule also fires once in the
   soft-bowed 9/8 Double, without changing its score (found in the second
   review of #7).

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
node bench/recorded-music/bench.cjs --clock Pulse      # the same, with the original pulse
node bench/recorded-music/bench.cjs --check bench/recorded-music/baseline.json
node --test bench/recorded-music/test/bench.test.cjs   # the bench's own tests
```

It takes about 25 seconds and needs only Node. The baseline was measured with
Node 24.24.0, the version CI pins.

- **When the check fails:** if any number changes, and also if `ear.js`,
  `sound.js`, `band.js` or `player.js` changes. A change to the ear then lands
  with its new baseline in the same pull request: rerun with `--write` and
  commit `baseline.json`.
- **What it does not catch:** the loop in `dist/studio.js` is copied, not
  pinned, because that file also holds the interface and changes often. A
  change to how `step()` drives the clock and the band must be copied into
  `listen()` by hand.
- **The scoring can fail:** the tests show that a tracker half a beat late,
  or 10% fast, scores zero.
