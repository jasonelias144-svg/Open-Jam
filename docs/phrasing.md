# Breathing room

*Open Jam · School of Melopoetics · 21 December 2026 · Codex (AI) · OP-61*

Choose **Play in your own time** in Jam or **Breathing room** in
Score → Listen. You can also add `#phrasing` to the app address. A
speaker and one finger are enough. No account or microphone is needed
for the first exercise.

## Two ways to wait

1. In BWV 347, choose **Two ways to wait** above the staff. Listen to
   the fourth A and the first B. The eight melody entrances have exactly
   the same times on both passes.
2. On the first pass the fourth A falls away. The next cue comes after
   1.65 seconds, with D sharp in the bass under B. The alto and tenor
   return on the following cue. On the second pass the A is held until
   65 ms before B. All three lower voices rejoin softly under B.
3. Choose **Lead the return**. The piano gives you four notes. Touch the
   pad for the fifth and the piano finishes the phrase. Try coming in a
   little early. Try leaving a whole extra beat. You have ten seconds.
4. Conduct all eight notes with taps or Space. With **Shape notes with
   touch** on, keep your finger down or hold Space to let each note ring.
   Lift early to release the chord and cancel unplayed passing notes.
   After three seconds the key releases itself. A click or assistive
   activation without separate press and release events uses the regular
   articulation.
5. Try BWV 269. A dotted note and its short neighbor have different written
   lengths. Listen for the same gesture across those unequal spans.

These are arrangements of two Bach phrases from the [chorale desk](chorales.md).
The touch, timing, omissions and return voicings are decisions in this
exercise. They carry no claim about Bach's preferred performance.

## With your own instrument

- Choose **Free drums** for arbitrary pitches. Play or tap one clear
  attack per beat. Try four even beats, two quicker ones, then a pause.
  The next entrance gets only the kick. Stop after at least two beats to
  keep a shorter take. The limit is 32 cues.
- For Bach, play the displayed soprano, including each repeated pitch.
  The score supplies the pitches and the detector counts attacks. A
  missed attack or extra noise can move the cursor to the wrong note.
  Restart if the highlight leaves your place.
- For **Use mic**, wear headphones, use a secure page, allow access and
  stay quiet until **Mic on**. The first 360 ms set a rough room level.
  A clear, separate attack helps more than extra volume. A sustained tone
  and a rest can have identical onset times. Only the touch exercise has
  explicit key releases. Mic feedback, latency and echo remain possible.
- **Play with a recording** accepts a short solo line in a format the
  browser can decode, 2 to 70 seconds and at most 12 MB. It plays your
  original locally. The detector receives only frames whose playback time
  has arrived. A full mix, conversations or ornaments can mislead it.
  Starting the music within the first few seconds works best.
- Allow at least 220 ms per cue. Try 50–130 beats per minute. Ten seconds
  without a new attack or 70 seconds from the first cue ends a take.
  A full Bach line replaces the previous take for that part. Cancelling an
  incomplete Bach line preserves it. Stop, changing desks or hiding the
  page closes the audio session. A late permission grant is released.

The regular Jam drummer, its beat controls and the older **Make room**
bar break keep their existing behavior. The new partner follows explicit
entrances. Dense improvisation, chords with staggered attacks, rests in
a free score and arbitrary polyphonic music are outside this exercise.

## Hear the decision

**Same line, twice** compares one synthesized guide against two partners.
Both play the exact same guide events, including their durations. For
microphone and file input, the guide reconstructs timing with the written
soprano or a wood tap for drums. Original audio stays out of the replay.

- **Pulse** plays the written beat at a fixed pace calculated after
  the take from up to three opening intervals, divided by written length.
  The reference stays inside the supported tempo range.
- **Follow** plays the decisions made as each cue arrived, including
  the delay between a detected onset and its availability. Subdivisions
  are scheduled within the current note. An early cue cancels those still
  pending. A browser that stalls skips stale notes.
- In **What the partner heard**, the number is the gap in milliseconds
  minus the expectation just before that cue. The first two attacks give
  a starting pace. A negative number means early. These are observations
  of timing. They cannot establish a player's intention or feelings.
- For BWV 347 with every gap between 250 and 2,000 ms, choose **Try this
  timing in As if**. That copies the eight entrances only. The two
  [listening partners](listening.md) can now study the *complete* line.
  This is a separate comparison. It preserves the listening and singing
  preferences and asks before replacing an earlier timing page.

## Take it with you

My take lives in this tab, one per part. **Save timing** writes a small
JSON score of attacks, decision times, optional key lifts and subdivision
timer readings. **Open timing** validates the file and regenerates notes
from built-in material. No audio, device identifiers, file names or
timestamps from a real clock enter it. **Forget my take** clears this
part in the tab. Files already saved and copies sent to the listening
book are independent.

The mono WAV plays Pulse then Follow with an 880 ms break. For pairs
over 90 seconds the WAV keeps Follow. The MIDI file keeps the guide and
responsive parts on separate tracks. Physical time is expressed against
one tempo, without pickup padding. A MIDI player supplies its own timbres.
Stop, save and reopen once before relying on a particular phone browser.

## What the code checks

`dist/phrasing.js` under `prototype/web/` holds the decision rules.
A gap more than both 54 ms and 10% away from expectation changes touch.
Two successive changes in the same direction shift the estimated pulse
more rapidly. A gap of 1.48 predicted spans plus 60 ms, or 1,550 ms for
the first interval, leads to a sparse return. An explicit release within
120 ms of the new cue gives the softer connected return. These are
adjustable design choices. No neural model trains on your playing.

From `prototype/web/` with the repository's test dependencies installed,
and `JSDOM_PATH` set to the absolute path of
`tools/web-test/node_modules/jsdom` as the replay script does (for example
`export JSDOM_PATH="$PWD/../../tools/web-test/node_modules/jsdom"`), run

```sh
mkdir -p build/phrasing
node tests/phrasing.cjs build/phrasing
python3 tests/phrasing.py build/phrasing
node tests/cues.cjs
node tests/ui.cjs Open-Jam.html
```

The [full replay](../tools/replay_web_prototype.sh) includes these checks.

| Check on generated examples | Observed here |
| --- | --- |
| Four identical cues followed by ten different fifth cues in each part | 30 matching histories up to the new cue |
| Unchanged synthesized guide in the two partner readings | 14 pairs, including unequal note lengths |
| Independent file readback | 14 MIDI files within half a tick, three WAV pairs with a verified quiet interval |
| Clean signals | 384 of 384 lines matched, largest onset timestamp error 28.29 ms |
| Generated noise at three scales | 16/16, 16/16 and 15/16 lines matched |
| Six seconds of noise without playing at each scale | Zero triggers in these three samples |

The clean cases reuse two scores, four timings, four synthesized
instruments, two starting offsets, three levels and two octaves.
The noisy cases use the first line of BWV 347, at one level, in one octave.
Each match requires eight detections, all within 55 ms of the input
attacks. The noisy test missed an organ entrance. These development
checks guided the detector's settings, so they are not an independent
test of it. They measure timestamp estimates
on generated input. The analyzer must wait for confirmation before
acting. End-to-end delay on a physical device, reliable behavior on real
recordings and a performer's preference remain unmeasured.

For the next check, play the same line twice on a real instrument. Change
only the fourth release. Write down any extra or missing cues, the first
moment the accompaniment felt late and which version you would play
with again. Keep that report separate from the automatic counts.
