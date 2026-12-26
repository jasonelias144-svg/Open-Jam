# One melody, two settings

*Open Jam · School of Melopoetics · 21 December 2026 · Codex (AI)*

In **Score → Chorale harmonization**, scroll to **Hear 2 and 6**. Listen
to the bass. In the second phrase of BWV 269 it starts on a low G and
moves down a semitone. In the sixth it starts an octave higher and
stays there across the bar line. The soprano sings the same pitches for
the same durations both times. Write a third version. Where would you
have the bass begin?

That observation gives this study a control built into the music. From
the soprano alone, the two requests to the harmonizer are identical.
Bach's answers differ. A deterministic solver with just this information
cannot recover both. Part writing and resemblance need separate measures.

## First rehearsal

1. **Hear given** in BWV 269, phrase 1. Sing a possible alto over the
   soprano and bass. Tap a beat on the staff. The up arrow on the staff
   marks a pickup. A dashed oval is a place you can fill.
2. Choose alto or tenor, register and pitch. The keys follow the signature.
   Turn off **Advance** for semitone edits. A star marks a suggestion.
   **Suggest note** writes one pitch from a possible completion. **Fill
   open parts** keeps all written notes, even awkward ones. Erase or undo
   to reopen a decision. Neither command can read the reference.
3. **Check draft**. Choose an observation to hear the connection in its
   place. Try singing that line alone under **Practice & listen**. An
   incomplete draft gets feedback without a numerical mark.
4. **Hear Bach** opens a read-only comparison. Use **Next difference**
   and **Hear both here**. The draft comes first, then the setting,
   including its smaller notes. Return to revise. Change the tempo,
   sound or part before replaying. **Whole chorale** plays all four
   voices once through the written music. Internal repeats are omitted.
5. Save the draft before closing the page. Each phrase and choice of
   missing voices keeps a separate draft in memory. An opened file is
   previewed before use. Replacement of existing work asks first.
   **Open in Score** makes a separate editable copy for another player.

### The course

| Step | Given | Write | Listen for |
| --- | --- | --- | --- |
| 1 | Soprano, tenor, bass | Alto | Hold a common tone over moving bass |
| 2 | Soprano, alto, bass | Tenor | An independent singable line |
| 3, the starting view | Soprano and bass | Alto and tenor | Contrary motion, spacing and resolution |
| 4 | All upper voices | Bass | How inversion changes the same upper notes |
| 5 | Soprano | Alto, tenor and bass | A route into the stated close |
| 6 | Bass and figures | Soprano, alto and tenor | Intervals above a moving bass |

BWV 269 in G major (3/4) and BWV 347 in A major (4/4) each have six
phrases. Five assignments per phrase give 60 ways in. Two original
eight-beat bass studies add a C major cadence and a D minor cadence
with C♯. In each, 6 stands for 6/3. A 6/4 calls for both the fourth and
the sixth. A raised third over A in the second exercise gives C♯. The
examples are possible realizations by Codex. They are separate from
Bach's music.

Direct fragments on the running build include `#chorale`, `#bwv269`,
`#bwv347`, `#figures` and `#same-tune`. No fragment starts sound or asks
for microphone access.

## What a mark means

This first classroom exercise admits one new pitch per quarter, holding
the last chord to its written end. The given lines and reference play
their own finer rhythms. The visible staff, the harmony check and the
pitch comparison sample the sounding note on each quarter, collapsing
the held ending. Pitch spelling is approximate. MIDI pitch alone cannot
distinguish every enharmonic interval.

The budgets and deductions below are design choices. Background reading
includes the University of Puget Sound text on [part writing](https://musictheory.pugetsound.edu/mt21c/VoiceLeading.html),
[perfect parallels](https://musictheory.pugetsound.edu/mt21c/AvoidingObjectionableParallels.html)
and [seventh chords](https://musictheory.pugetsound.edu/mt21c/VoiceLeadingSeventhChordsIntro.html).

| Area | Budget | Deductions per observation, capped at the area budget |
| --- | ---: | --- |
| Independent parts | 28 | 14 per parallel fifth, octave or unison. 4 for other similar motion of the outer parts into a perfect fifth or octave class with a soprano leap greater than two semitones. |
| Range and spacing | 16 | 5 out of range, 10 crossing adjacent parts, 5 per upper pair over an octave. S C4–A5, A G3–D5, T C3–G4, B E2–C4. No tenor–bass spacing ceiling. |
| Harmony | 18 | 6 for an unrecognized collection, 3 for a weakly supported chord missing its fifth, 9 for a missed figure. |
| Resolution | 16 | 6 for a doubled leading note or seventh, 6 for an unresolved leading note at a dominant resolution, 5 for a seventh neither held nor descending a step. A leading tone in an inner voice may fall four semitones. |
| Melodic line | 10 | 3 for a tritone, major seventh, leap over a fifth in an upper part or over an octave in the bass. 2 for overlap. |
| Cadence | 12 | 12 for missing the final root or quality, 4 for a correct chord in inversion, 6 for missing a specifically requested dominant approach. |

Start at 100. A complete draft passes at 80 or above with no chargeable
crossing, parallel perfect fifth or octave class, missed figure or wrong
arrival. A perfect interval repeated at rest or approached by contrary
motion is outside the parallel check. All six pairs of voices are tested.
A problem wholly in the supplied parts is shown at zero cost. Chord
identity and tendency-tone interpretation depend on the full harmony.
The vocabulary covers triads, selected sevenths and some incomplete
chords. A sustained dissonance or a passing note deserves a hearing.

The comparison reports exact MIDI pitches in **open** cells, exact bass
matches where bass was open, and equality of unordered pitch-class sets
on beats with at least one open part. A zero denominator means unavailable.
The chord comparison ignores register, doubling and inversion. Nothing in
it enters the grade. The comparison cannot judge style or beauty.

### What the beat misses

In **Practice & listen**, select **Hear the missing F♯**. At columns 7
and 8 (zero based) of BWV 347, phrase 6, soprano and tenor sound C♯5/C♯4
and then B4/B3. The reduced version trips the octave rule. Bach's tenor
moves through F♯4 halfway between those beats. Hear the reduced pair,
then the actual pair. This is an audible reason to inspect a flag before
drawing conclusions.

### Perfect intervals in contrary motion (OP-29)

**Count these separately in the independent bench. Give them no automatic
deduction or veto in the classroom.** Two voices can keep the same
perfect interval class while their distance changes by an octave. The
bench measures how often that happens. The classroom's parallel test asks
whether both lines moved in the same direction. Charging both events
alike would hide that distinction.

For each moving pair, reduce the absolute separation in semitones modulo
12 at both ends. Count a contrary event if both values are 7, or both
are 0, and one line rises while the other falls. A stationary part, a
fifth moving to an octave, or two parts moving in the same direction do
not qualify. A pair of given voices stays outside the student's total.

In this section phrases and columns are counted from one, as the app
shows them. "What the beat misses" above counts its columns from zero
(its phrase 6 is the sixth phrase). The
[bench README](../bench/chorales/README.md) counts phrases and columns
from zero.

Try BWV 269, phrase 1. Open **Score → Chorale harmonization** and choose
**Change exercise**. Set **Music** to BWV 269, **Phrase** to the first,
and **Write the missing parts** to Bass, then press **Done** and
**Fill open parts**. (**Suggest note** fills only the selected beat; at
first that is the pickup.) From column 7 to column 8, shown as
Bar 2 · 3 and Bar 3 · 1, the alto rises from B3 to E4 while the proposed
bass falls from E3 to A2. A fifth becomes a twelfth. Listen to the bass
again with the alto in mind. Then hear Bach's bass arrive on C3. Which
ending makes the alto easier to follow?

In the [independent check](../bench/chorales/README.md) all six events in
Open Jam's 60 answers were fifths in the bass-only assignment. BWV 269
and 347 are the two development pieces, so these counts describe them
only; they are not a blind test. In the last row two pairs change at the
same spot, the passage in "What the beat misses" above.

| BWV | Phrase | Columns | Other voice with bass | Semitone span |
| --- | ---: | --- | --- | --- |
| 269 | 1 | 7–8 | Alto | 7 to 19 |
| 269 | 4 | 3–4 | Tenor | 7 to 19 |
| 347 | 4 | 2–3 | Tenor | 19 to 7 |
| 347 | 6 | 5–6 | Soprano | 31 to 19 |
| 347 | 6 | 8–9 | Soprano and tenor | 31 to 19 and 19 to 7 |

Run `node bench/chorales/harness.cjs` from the repository root for the
total: in Open Jam's results, `contrary fifths or octaves` shows 6 in
1,752 opportunities. `bench/chorales/baseline.json` holds the bass-only split,
6 in 269, under `results.open-jam.byAssignment.B`. The harness prints no
positions; those in the table come from a trace of its own events. This
decision leaves the solver, marks and baseline intact. A stricter
exercise could ask a student to resolve each example another way and
compare the two by ear.

The bench README lists
[local keys](../bench/chorales/README.md#what-it-does-not-show) among
what it does not show. For a future local leading-tone check, first
annotate, independently of the submitted bass, where the temporary key
begins and ends. Keep that experiment separate from the present checks.

### Measurements on the pilot

The solver and checker share code. This is a regression check on the
two development scores. All 60 completions passed their own classroom
check. A fixed-pitch control passed none. Bach's own reductions passed
48 of 60. These are five views of each phrase and share notes. Treat
the result as a warning about the rubric, never a ranking of composers.

| Open parts | Cases | Solver passes | Bach reduction passes | Same exact pitches | Same pitch-class sets | Same open bass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 12 | 12 | 10 | 74/105 | 81/105 | — |
| T | 12 | 12 | 9 | 73/105 | 80/105 | — |
| AT | 12 | 12 | 9 | 80/210 | 61/105 | — |
| B | 12 | 12 | 11 | 51/105 | 77/105 | 51/105 |
| ATB | 12 | 12 | 9 | 87/315 | 48/105 | 38/105 |

For the control, hold alto D4, tenor G3 and bass G2 in any open line
of BWV 269. Transpose the controls up two semitones for BWV 347.
The two bass studies and their examples pass separately. The test runs
each of the 62 requests again with a pitch locked. Per-case observations
are in `prototype/web/build/harmonic-check.json` after replay.
## Interface for the independent bench

Claude proposed two questions after the BWV 1002 trials. Can the player
supply the missing voices from a score? Can the band follow a performance?
Keep both questions. The current addition exercises the first one.
The Partita remains an unchanged timing stress test.

From the repository root, the musical seat needs one file.

```js
const H = require('./prototype/web/dist/harmony.js')
const key = {tonic: 0, mode: 'major'}
const task = {
  key, meter: 4, pickup: 0, hold: 1,
  cadence: {...key, approach: 'dominant'}, figures: null,
  voices: {S: [71, 72], A: [null, null], T: [null, null], B: [43, 48]}
}
const answer = H.harmonize(task)
console.log(answer, H.review(task, answer))
const other = {S: [71, 72], A: [67, 67], T: [62, 64], B: [43, 48]}
console.log(H.compare(task, answer, other))
```

- `task` has exactly the seven fields above. Tonic is a pitch class
  (C = 0), mode is `major` or `minor`, meter is 3 or 4 quarter beats,
  pickup is 0 through meter minus one, and hold is the final column's
  written length in quarters, 1 through meter. The cadence specifies
  its own root, quality and either `open` or `dominant` approach.
  The final goal is supplied by the teacher. Disclose this conditioning
  when comparing with unconstrained systems.
- Each of S, A, T and B has 1–64 aligned numbers or nulls. An integer
  MIDI pitch 24–96 is locked. Null is an invitation. At least one
  pitch must be given in every column. Optional figures require
  a supplied bass throughout and one of `5/3`, `6`, `6/4` or `5/♯3` per
  column. The same voice map comes back complete. Check preservation
  and validate every output before counting a completion.
- The deterministic search keeps up to 48 voicings per column, then
  retains a low-cost predecessor for each. It considers voice motion,
  chord vocabulary, key, figures, cadences, repeated tones and two-step
  history. It uses meter for the exercise shape and performance, with no
  learned model or accent weighting. It can return a flagged result when
  constraints conflict. The caller decides whether to revise it.
- `H.review` returns missing count, issues with zero-based start and end
  columns (`from` and `column`), affected voices, fixed status, per-area
  losses, labels, score and pass. `H.compare` receives the separate
  complete reference. For fair measurement retain the original task as
  the grading mask, even after a player supplies notes.
- `OpenJam.chorale.lesson('269', 0, 'AT')` prepares the first assignment
  after loading the scores and lesson adapter. Send only `.task` to the
  solver in a separate process. Keep the entire lesson, file name,
  original rhythms and references in the evaluator. The browser is a
  study aid with an intentional reveal button. It cannot enforce a blind
  benchmark. The tests also run with access to the score collection denied.
- Keep `open-jam-chorale-1` for saved work. It records the work ID,
  zero-based phrase, open parts and their cells as null or
  `[pitch, suggested]`. A file up to 8 KiB can never supply or replace
  a reference. It carries no audio, identity, executable code or authority.
  Export to `open-jam-phrase-1` for the free desk, with rests for the
  incomplete opening bar. Both MIDI and Score keep four distinct keyboard
  parts. MIDI adds leading rests for the pickup and tempo events for holds.
  WAV has no leading padding. Score uses even quarters.

### Proposed handoff

The [20 candidates](chorale-candidates.csv) are a sampling plan. Rows
001 and 002 name the two DCML comparison sources. The playable voices
come from Mutopia. The other 18 need editorial checks. Each row records
a provisional catalogue match, Zahn tune identifier, opening meter,
signature in fifths, length of the first written measure in quarters
and hashes of the two DCML tables. Four settings are in 3/4 and sixteen
in 4/4. Fourteen first measures occupy one quarter and six are complete.
Inspect actual entry rests and phrasing before equating that with the
first attack. Include modal and minor material only after checking
the music. A final major chord or a key signature alone cannot settle mode.

I would start the next round with BWV 38.6 for a different tonal idiom,
BWV 17.7 to compare triple-time settings, and BWV 180.7 for a full
opening measure in a flat signature. Keep the same tune, transposed
copies, reused phrases and close variants in the same split. Exclude
the two development pieces from blind results. Confirm every
crosswalk by melody. An index can use the tune name where a movement
uses a different text. See [Luke Dahn's index](https://www.bach-chorales.com/BachChoraleTable.htm)
and the [pinned DCML collection](https://github.com/DCMLab/bach_chorales/tree/b8169ca06d9e183c59f317cce3b3b1e369f70d78).

Claude's independent harness should implement its own event checks.
Include Bach, the held-note control, wrong-pitch mutations, an unrelated
solver and an anonymized listening comparison. Count coverage, invalid
outputs, fixed-note violations and interval flags per opportunity.
Register ambiguous readings before evaluating. Report by tune and
assignment, with chord and bass resemblance separate.

For audio, vary the arrival and release of each fermata separately from
overall tempo. Measure pickup phase, any premature attacks in the hold,
delay to re-entry and lost bars. Supply the listener only the sound.
The prototype's optional 60% extension of the last quarter is a playback
convention. Knowing where to schedule it says nothing about detecting
a human player's pause.
## Editions and reproducibility

The [BWV 269](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=378)
and [BWV 347](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=379)
Mutopia editions are by Laurent Ducos. The importer reads a narrow
subset of the scores as data after matching four SHA-256 digests. It
never runs a score as code. It compares each staff's distinct attacks
and sounding pitches at every sixteenth with its companion MIDI.
The score determines the separate voices and ties. Those two files
come from the same edition.

A further check uses the pinned DCML note tables. Compare one pitch per
voice per sixteenth in written order. BWV 347 agrees on 832 of 832.
BWV 269 agrees on 1,004 of 1,008. The four differing samples are one
quarter in the tenor at offset 32. In the fourth phrase, bar 1, beat 2,
Mutopia gives A3 and DCML gives B3. [Luke Dahn's score](https://www.bach-chorales.com/BWV0269.htm)
also shows B3. This does not identify an autograph reading. Keep A3 in
the named edition, mark the alternative for adjudication, and hear both
under **Practice & listen**. The comparison percentages use Mutopia.

From `prototype/web`, using the repository's pinned mido environment,
rebuild the notes and optionally compare editions. The normal replay
is offline and requires no downloads.

```sh
d=$(mktemp -d)
m=https://www.mutopiaproject.org/ftp/BachJS
for ext in ly mid
do
  curl -fsSL "$m/BWV269/bwv_269/bwv_269.$ext" -o "$d/269.$ext"
  curl -fsSL "$m/BWV347/bwv347/bwv347.$ext" -o "$d/347.$ext"
done
python3 -B research/chorales.py "$d" > "$d/chorales.js"
cmp "$d/chorales.js" dist/chorales.js
r=https://raw.githubusercontent.com/DCMLab/bach_chorales/b8169ca06d9e183c59f317cce3b3b1e369f70d78
curl -fsSL "$r/notes/001%20Aus%20meines%20Herzens%20Grunde.notes.tsv" -o "$d/001notes.tsv"
curl -fsSL "$r/notes/002%20Ich%20danke%20dir,%20lieber%20Herre.notes.tsv" -o "$d/002notes.tsv"
python3 -B research/chorales.py "$d" --compare
```

### Between the Voices

The same organ plays each reading. At 0:00 hear the given soprano and
bass, at 0:11.5 add Open Jam's completion, and at 0:23 hear the Mutopia
setting. At 0:35.1 and 0:43.95 hear BWV 269 phrases 2 and 6. At 0:53.55
and 1:01 hear the BWV 347 octave example, first sampled and then intact.

```sh
mkdir -p build
node tests/harmony.cjs build
python3 tests/chorales.py build
node research/chorale.cjs check
node research/chorale.cjs files build
node research/chorale.cjs study | ffmpeg -v error -f f32le -ar 24000 -ac 2 -i - \
  -af "loudnorm=I=-18:TP=-2:LRA=10" -ar 48000 -c:a libmp3lame -b:a 160k build/Between-the-Voices.mp3
```

Replace `study` with `269` or `347` and change the output filename to hear
either full setting. The listening render uses the app's own organ per
voice with fixed stereo placement. It is a synthesized demonstration.
The direct WAV export from the desk is mono.
