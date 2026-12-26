# The inner voices

*Equal in song and ready to answer.*

Open **Score → Classroom** in Open Jam. You, a small Glion memory, and a
neural network each have the same opportunity to supply a missing voice.
The two students study *Aus meines Herzens Grunde* (BWV 269) and try
*Ich dank dir, lieber Herre* (BWV 347). You can change what they study,
listen for what transfers, and sing a part yourself. The entire lesson
runs in the browser with the microphone off.

## First rehearsal

1. Start at `#classroom`. Listen to **A** and **B** with the names
   hidden. Try **Solo alto**, then **Next difference** and **Hear this
   spot**. There are eight places to fill, including the pickup.
2. **Reveal names**. At the six-phrase setting the two answers each match
   seven pitches in the edition. Can you make all eight? Tap the Glion
   take, **Copy** it to your draft, choose the third note and borrow the
   network’s note. Or begin with the network and borrow Glion’s seventh.
   The A/B assignment varies. Borrowed notes are starred in the editor.
3. Hear **Mine** against **Bach**. Even a perfect pitch match on the beats
   can miss a passing note, a tie or a gesture in the source. Try a third
   solution you would rather sing. **Edit my draft** opens the same work
   at the chorale desk, with undo, checking and a separate draft file.
4. With the names visible, open **One chord or the whole line?**.
   At the third note, both local rankings put E4 first. Fitting a whole
   phrase leads Glion to sustain the pitch level of F♯4. The network dips
   to E4. Hear the single choice change while its neighbours stay put.
   At the seventh note, listen to D♮4 against D♯4.
5. **Train my ear** (`#ear-lesson`) uses twelve three-position extracts.
   Hear the four parts, then choose between two isolated inner lines.
   Each alternative changes just one note to a pitch actually proposed by
   a student in the original class. Listen through the texture before
   voting. The exercise records the first attempt in this session only.
   Use the answer to begin a draft of your own.

A different exercise is to hide both middle parts (`#together`). The
existing harmonizer supplies a provisional pair from the soprano and bass.
The students rewrite alto, then tenor, twice. They trade assignments in
the second take. This alternating search happens before playback. The
two simultaneous lines are heard in a single performance.

## Play the missing part

**Sing with the class** (`#sing`) joins all six BWV 347 phrases in written
order, once through. Each student switches between alto and tenor at a
fermata. The soprano and bass keep their original durations. Choose a
part and a first alto. Listen to **All four**, then **My line**. A piano
sounds the first note, followed by two taps. Enter on beat four.
**Leave space** drops your part after the cue. Sing it, play it or
improvise. The screen shows the current pitch, the next move and the
phrase, with brackets around the current position. The tempo is fixed
apart from the written breaths. There is no automatic grading of your
performance.

At the default training setting, the network starting on alto gives
a tenor D4 at the fourth cadence. Switch the first alto to Glion and
the tenor gives D♯4 instead. The bass is B2 and the alto F♯4 in both.
The study asks for B minor here. Try the two thirds yourself and decide
which of these two arrivals you want.

**Backing WAV** includes the count-in. **Full MIDI** keeps the pickup
after three beats of rest, with separate tracks and channels for all four
parts, even if all play the same organ. The phrase exports under **Save
the class or the performance** use the currently selected reading with
all its sounding voices. Sound and tempo are in **Practice & listening
notes**.

## Follow one note

At `#one-note`, listen to bar 2, beat 3 of BWV 269. Keep the bass E and
replace B3 in the alto with C4. **Teach this change** uses the original
six practice phrases with this single edit. It asks before replacing a
different class. **Hear the change** compares the students’ old and new
answers in BWV 347, with the same number and order of examples. **Next
change** visits all the affected positions. The edition stays intact.

| Student | Changes in BWV 347, counting the pickup as position 1 |
| --- | --- |
| Glion | Alto, phrase 5, positions 2–3. C♯4 E4 becomes D4 D4. |
| Network | Tenor, phrase 1, positions 3–4. C♯4 C♯4 becomes A3 D4. |
| Network | Tenor, phrase 2, positions 3–4. D4 C♯4 becomes E4 E4. |
| Network | Tenor, phrase 6, position 3. C♯4 becomes D4. |

Two pitches moved toward the edition, three moved away, and two
alternatives changed to other alternatives. Glion retained 64 matches
and the network went from 62 to 61. Glion keeps separate memories for
alto and tenor. The network shares one set of parameters between the
voices. A change of alto example can therefore affect the network's
tenor.
These counts describe this one intervention.

At `#teach` choose a BWV 269 phrase and write a complete alto or tenor.
**Teach my line** replaces the corresponding example and extends the
practice range if needed. It can include borrowed notes. The paired
task for the other voice still uses the original three given lines. You
can inspect the teaching example, restore Bach’s version or reduce the
number of phrases studied. The trace compares all enabled edits with
the original lines at that same practice length. A saved example beyond
the slider will re-enter training when you reach it.

**Save class** writes the practice range, explicitly taught lines,
840 parameters and all currently active Glion memories into a local
`open-jam-class-1` JSON file. **Open class** verifies it by replaying
the lesson, with a 96 KiB limit, exact memory comparison and a weight
tolerance of 10⁻⁸. It asks before replacing the session. Other drafts,
votes, microphone audio and identities stay out of that file. Closing or
reloading the page starts a new class. Keep the JSON to return.
## What the students learn

The masked task holds key, cadence, meter and the supplied pitches. The
solver receives that task and an explicit part. The application keeps
the original available for teaching and later comparison. A regression
test forbids reads of the transfer score during training and attempts
inference with a reference getter that throws. This separation is a
software contract. The two tunes have been visible during development.

Both students consider 20 pitches per position, G3–D5 for alto or
C3–G4 for tenor. The same fixed guidance favours chord tones, spacing,
a middle register and a suitable arrival. A dynamic program fits the
entire line, charging for leaps and parallel perfect consonances.
Supplied notes remain fixed. At zero practice both learned contributions
are zero, so both students start from exactly the same line.

- **Glion memory.** Each training position stores the gaps to the bass and
  soprano and seven cues. Three describe the supplied intervals. The
  others describe bass scale degree, bass direction in and out, and beat
  strength. Adjacent positions within the same phrase are linked. Each
  query starts fresh with salience 0.9, link weight 0.35, three incubation
  ticks and up to five retrievals. Direct and composite memories vote
  for familiar spacings. The same record votes at most once. Open Jam
  supplies the musical encoding and voting. The browser uses a focused
  port of the project's [Glion memory](https://github.com/jasonelias144-svg/Glion/tree/69c4485b172f3b15303f7a9810ae439659231e27/inner_theater).
  The Python replay agreed on the source IDs and ticks of 1,831 direct
  and 1,016 composite results over 672 queries; 576 of them have memories
  to recall, and the 96 before practice return none in both. That test
  covers these queries only. This is one subsystem of Glion.
- **Neural learner.** A shared candidate scorer has 58 inputs, 14 tanh
  units and one scalar output. Each unit has 58 input weights, one bias
  and one outgoing weight. The total is 840. Features include four
  pitch-class comparisons, register, part, spacing and chord cues.
  A softmax scores each candidate against the target. Eight shuffled
  passes of stochastic gradient descent start from seed 144 in the app.
  Each new practice range starts again from the same initial parameters.
  This fixed network learns values, with no growth in parameter count.
  It runs locally in JavaScript and uses no external model or service.

### The pilot

| Single open voice in BWV 347 | Exact pitches / 96 | Rule passes / 12 | Mean local loss in bits |
| --- | ---: | ---: | ---: |
| Shared starting point | 56 | 12 | 2.504 |
| Glion after six phrases | 64 | 11 | 2.086 |
| Network after six phrases | 62 | 12 | 1.938 |
| Original rule harmonizer | 62 | 12 | — |

The network's 62 equals the original rule harmonizer's 62.

The [complete table](study-results.csv) includes all seven stages and
controls. The study hides each inner voice separately, giving the other
three each time. Each part has 57 practice positions and 48 transfer
positions. A held fermata counts once. Every proposed pitch counts toward
the total, including one G♯4 outside the tenor range. The local loss is
the average negative base-two logarithm of the probability assigned to
the edition’s note **before** the phrase search, over the 95 reachable
targets. Lower is better for that task. The [chorale desk](chorales.md)
explains the separate classroom rules. A pass can still have warnings.

Repeating with seeds 144, 7, 19, 36, 42 and 99 gave the network 60–63
matches. Permuting training pitches separately inside each part while
preserving the examples’ contexts gave the network 29–32 matches and Glion
46–55. The seeds in the Glion control govern only the shuffle. The
memory column in the CSV counts entries used by that seat. Training order,
the fixed scaffolding and the particular two tunes matter. The readings
are correlated within each phrase. These data support a change in behaviour
on this lesson. They cannot rank artistic quality, generalize to other
repertoire or establish how well a person will learn. The duet and ear
drills are separate exercises. There has been no listener study.

The broader idea of supplying missing voices has substantial precedent.
Compare [DeepBach](https://proceedings.mlr.press/v70/hadjeres17a.html)
and [Coconet](https://magenta.tensorflow.org/coconet). This classroom
uses its own small implementations. Reserve additional, unseen chorales
for an independent evaluation before choosing future settings.

## Reproduction and listening guide

From `prototype/web` with Node, Python and the repository’s test tools,
run the following commands. The full replay from the repository root is
`bash tools/replay_web_prototype.sh`.

```sh
mkdir -p build
node research/classroom.cjs build
cmp build/study-results.csv ../../docs/study-results.csv
node tests/seminar.cjs build
python3 -IB tests/lake.py build/class-probes.json
node research/answers.cjs check
node research/answers.cjs files build/classroom
python3 tests/recital.py build/classroom
```

The pilot writes machine-readable reports, generated lines, query
receipts and the CSV. The listening studies use the instrument's own
synthesis. For a stereo copy choose one of the four names below.

```sh
node research/answers.cjs recital | ffmpeg -v error -f f32le -ar 24000 -ac 2 -i - -ar 48000 -c:a libmp3lame -b:a 160k build/recital.mp3
```

| Study | Cues in seconds |
| --- | --- |
| `recital` · The Inner Voices | Six phrases with the network first on alto. Entries at 0, 7.17, 14.33, 21.50, 28.67 and 35.83. |
| `seven` · Seven and Seven | Given parts at 0. Glion alone at 8, network alone at 16. Each in context at 24 and 32. At 40 an editorial combination chosen with the edition in view. |
| `one` · One Note Travels | The practice edit at 0, the new Glion alto at 20, the new neural tenor at 40. Each group has four five-second excerpts, first the two solos, then the same pair in context. Original lesson first in both pairs. |
| `minus` · Leave Space | First pitch and two taps. Enter at 2.50 on E4 in place of the alto. |

All four use music after J. S. Bach from Laurent Ducos’s public-domain
Mutopia editions. The two students supply only the specified open parts.
The joins, role order, examples and comparison sequence are editorial.
