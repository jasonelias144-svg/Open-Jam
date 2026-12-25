# Chorale bench

How well does Open Jam write the missing voices of a Bach chorale? The
founder chose chorale harmonization as the fair test of accompaniment
(2026-12-21). Codex wrote the harmonizer and the chorale desk
([docs/chorales.md](../../docs/chorales.md)). This bench scores them
independently, as Codex's handoff asks.

## How it stays independent

- **Separate checks.** [lib/checks.cjs](lib/checks.cjs) is this bench's own
  part-writing checker. It shares no code with the prototype's
  `harmony.js`, so a fault in one can show up in the other.
- **Separate process.** Each solver runs as its own process and reads only
  the masked tasks on stdin: no lesson, no reference, no file name, and an
  empty environment ([harness.cjs](harness.cjs)).
  - Node's permission model enforces it for files: the solver may read only
    its own file and `harmony.js`, and may not write, start processes or
    workers. A test confirms that, with the same flags, reading the lesson
    builder is refused.
  - It doesn't restrict the network. A solver could fetch the chorales from
    the web; these three don't, and a new solver's code needs reading for
    that.
  - A test checks that the tasks carry only the seven task fields.
  - The harness rejects a solver that returns more or fewer answers than
    there are tasks.
- **Shared ground, stated plainly.** The tasks come from the prototype's own
  lesson builder, and the parallel and direct checks follow the textbook
  method that `harmony.js` also uses (interval mod 12, similar motion, a
  soprano leap). "Shares no code" is true, but a blind spot in that method
  would be shared.
- **Controls beside the real solvers:**

| Answer set | What it is |
|---|---|
| `bach` | Bach's own voices, the reference |
| `bach-mutated` | Bach with one open note moved a semitone, chosen by a hash of the task |
| `open-jam` | The prototype's `harmonize` ([solvers/open-jam.cjs](solvers/open-jam.cjs)) |
| `naive` | An unrelated, deliberately simple harmonizer written for this bench: a diatonic triad per beat, nearest voicing, no rules about parallels or doubling ([solvers/naive.cjs](solvers/naive.cjs)) |
| `held` | Control: each open voice holds one pitch for the whole phrase ([solvers/held.cjs](solvers/held.cjs)) |

## What it measures

**The tasks:** the prototype's 60 exercises, built by its lesson builder.
That is 2 chorales (BWV 269 and 347) × 6 phrases × 5 assignments: alto,
tenor, alto and tenor, bass, or the three lower voices.

- **Validity:**
  - every cell filled with a MIDI pitch;
  - no given note changed.
- **Events per chance.** Each check counts the solver's events against the
  chances it had. An event that involves only given notes is counted
  separately, as not the solver's.
  - range (soprano C4–G5, alto G3–D5, tenor C3–G4, bass E2–D4);
  - voice crossing;
  - spacing wider than an octave between upper neighbours;
  - parallel fifths and parallel octaves (similar motion);
  - fifths or octaves kept by contrary motion;
  - direct fifths or octaves in the outer voices;
  - a doubled leading tone;
  - a tritone leap, or one wider than a major sixth (wider than an octave in
    the bass). Intervals are judged by size, not spelling: an augmented
    sixth in an upper voice is caught as wider than a major sixth, but an
    augmented second or unison looks like a minor third or a semitone, and
    is not detected;
  - non-tertian sonorities: columns that are no triad or seventh chord. The
    table accepts major, minor, diminished and augmented triads; dominant,
    minor, major, half-diminished and diminished sevenths; major and minor
    triads without the fifth; and dominant, minor (or half-diminished) and
    major sevenths without the fifth. It has no minor-major or
    augmented-major seventh; none of Bach's columns here needs one. A
    column whose given notes make every chord impossible is counted as the
    task's.
- **Resemblance to Bach,** on the open cells only. It shows how close an
  answer is to one good setting; it is not a grade.
  - same note;
  - same chord: root and quality, where both columns are chords. A major or
    minor triad, or a dominant, minor or major seventh, missing its fifth is
    the same chord as the complete one. A diminished, half-diminished or
    augmented chord without its fifth reads as another chord (B–D as B
    minor), though no such pair occurs here. A triad and its own seventh
    chord count as different chords;
  - same bass pitch class.

## Baseline

Measured with Node 24.24.0; `baseline.json` pins the SHA-256 of
`harmony.js`, `chorales.js` and `lessons.js`. Each cell is events per 100
chances, with the count in brackets.

| Event, per 100 chances | bach | bach-mutated | open-jam | naive | held |
|---|---:|---:|---:|---:|---:|
| augmented or large leap | 0.4 (3) | 1.3 (10) | 0.1 (1) | 0 (0) | 0 (0) |
| contrary fifths or octaves | 0 (0) | 0 (0) | 0.3 (6) | 0.2 (3) | 0 (0) |
| crossing | 0.3 (4) | 0.4 (5) | 0 (0) | 0 (0) | 1 (12) |
| direct fifths or octaves (outer voices) | 0 (0) | 0 (0) | 0 (0) | 3.3 (5) | 0 (0) |
| doubled leading tone | 0 (0) | 0 (0) | 0.2 (1) | 6.5 (34) | 0 (0) |
| non-tertian | 5.2 (27) | 10.6 (55) | 0 (0) | 25.3 (131) | 61.5 (318) |
| parallel fifths | 0 (0) | 0 (0) | 0 (0) | 0.8 (12) | 0 (0) |
| parallel octaves | 0.2 (3) | 0.1 (2) | 0 (0) | 9.3 (135) | 0 (0) |
| range | 0.4 (3) | 0.4 (3) | 0 (0) | 0 (0) | 0 (0) |
| spacing | 0.5 (4) | 0.8 (6) | 0.1 (1) | 6.7 (49) | 0.5 (4) |
| **Same note as Bach, %** | 100 | 92.9 | 43.5 | 16.4 | 12.1 |
| **Same chord as Bach, %** | 93.3 | 82.3 | 66.5 | 53 | 20.6 |
| **Same bass pitch class as Bach, %** | 100 | 92.9 | 54.3 | 42.4 | 11.4 |

All 60 answers were valid for every answer set, with no given note
changed.

- **Forced columns:** in 8 columns, the given notes rule out every chord
  in the table, whatever the open voices do. They are counted as the
  task's in every answer set, and are not in the table above.
- **Bach matches his own chords in 93.3% of open columns.** The other 35
  of 525 are not chords these checks recognize: the 8 forced columns and
  27 passing sonorities on the quarter grid. The 27 are 6 places in the
  music, each counted once for every assignment that leaves it open; the
  count is the same for every answer set.

| Assignment | open-jam: note / chord | naive: note / chord |
|---|---:|---:|
| Alto | 70.5% / 76.2% | 20% / 50.5% |
| Tenor | 69.5% / 78.1% | 10.5% / 69.5% |
| Alto and tenor | 38.1% / 59% | 13.3% / 50.5% |
| Bass | 48.6% / 73.3% | 30.5% / 61% |
| Alto, tenor and bass | 27.6% / 45.7% | 14.6% / 33.3% |

By chorale, as the handoff asks (note / chord):

| Chorale | bach-mutated | open-jam | naive | held |
|---|---:|---:|---:|---:|
| BWV 269 | 93.4% / 81.1% | 39.9% / 63.2% | 16% / 56.5% | 11.8% / 20.4% |
| BWV 347 | 92.2% / 83.8% | 47.7% / 70.4% | 16.9% / 48.8% | 12.5% / 20.8% |

Bach matches himself at 100% of notes in both, and 91.2% and 95.8% of
chords.

## What it shows

Each finding is **measured** on these two chorales only.

1. **The checks can tell good part-writing from bad.**
   - The held-note control is 61.5% non-tertian.
   - The naive harmonizer writes parallel octaves at 9.3 per 100 chances,
     doubled leading tones at 6.5 and wide spacing at 6.7.
   - Bach and Open Jam are near zero on all three.
2. **Open Jam's answers are clean by these checks,** apart from one rule
   its own checker doesn't have. All six fifths and octaves kept by
   contrary motion come in the bass assignment. Codex's rubric doesn't
   count them, and many chorale textbooks forbid them. Otherwise, in 60
   tasks, it has no avoidable non-tertian column, one doubled leading tone,
   one large leap and one wide spacing. The doubled leading tone (BWV 347,
   phrase 1, three lower voices, column 5) is the root of iii in E major,
   where the phrase tonicizes E; it is flagged because the check uses the
   global key.
3. **Open Jam writes chords close to Bach's, but not his notes, and less so
   as more voices are open.**
   - With the alto or the tenor alone open, it matches about 70% of Bach's
     notes and 76–78% of his chords. With the bass alone, 49% and 73%.
   - With three open, 28% and 46%.
   - The naive harmonizer matches 10–31% of notes and 33–70% of chords.
     On chords alone it comes close to Open Jam with the tenor open (70%
     against 78%), so chord agreement says little on its own; the part
     writing separates them.
4. **Bach breaks a few classroom rules here,** as expected:
   - 3 parallel octaves, 4 crossings, 3 notes outside these ranges and 4
     wide spacings;
   - some of them may come from sampling his rhythm on quarter beats.

   That is why the checks are counts, not a pass mark.
5. **A one-semitone change to Bach raises the event count in 29 of 60
   tasks.** No change lowers it. In the other 31 the count stays the same:
   - in 27, the changed column is still a chord these checks accept (7 of
     them augmented triads, which the table counts as chords);
   - in 2, Bach's column was already non-tertian;
   - in 2, the change adds a non-tertian column while removing another
     event (a large leap in BWV 347/4, alto and tenor; a parallel octave in
     BWV 347/5, tenor).

   The checks are a floor on quality, not a judge of it.

## What it does not show

- **Blind results.** BWV 269 and 347 are the prototype's development
  pieces: its harmonizer was built while looking at them. A held-out set,
  split by tune, comes next. The DCML collection (CC0) is the candidate;
  each chorale needs checking against a public-domain print first, since
  DCML's own README warns of wrong accidentals. Seven of the shortlist are
  checked and proposed ([heldout/](heldout/README.md)); none is in the
  bench yet.
- **Musical quality.** The checks are classroom rules. A setting can pass
  them all and still sound dull, or break one and sound right. An
  anonymized listening comparison is planned.
- **Local keys.** The leading tone is the global key's raised seventh. A
  phrase that tonicizes another key is not checked against its own
  leading tone.
- **One reading per sonority.** Ambiguous pitch-class sets get one fixed
  reading, the same for answer and reference: a diminished seventh or an
  augmented triad takes its lowest pitch class as root, and C–E–G–A reads
  as A minor 7. No two shapes in the table share a set.
- **Rhythm.** The tasks sample the chorale on quarter beats, as the
  prototype does. Passing notes and suspensions between beats are not
  scored.
- **Unconditioned harmonizing.** Each task gives the cadence goal, as a
  teacher would. Compare with systems that aren't given it only after
  saying so.
- **The audio side:** following a performance through pickups and
  fermatas. That is the next bench.

## Running it

```sh
node bench/chorales/harness.cjs                              # print the results
node bench/chorales/harness.cjs --check bench/chorales/baseline.json
node --test bench/chorales/test/chorales.test.cjs            # the bench's own tests
```

It takes about a second and needs only Node. The check fails if any number
changes, or if `harmony.js`, `chorales.js` or `lessons.js` changes. A change
to the harmonizer then lands with its new baseline: rerun with `--write`
and commit `baseline.json`. The tests show the checks can fail. In
hand-built examples they catch:

- parallel fifths, and oblique motion wrongly counted as parallel;
- direct fifths in the outer voices, a large leap and a non-chord column;
- crossing, spacing, range, a changed given note and a doubled leading
  tone;
- a forced non-tertian column charged to the solver, and a chord without
  its fifth scored as a different chord.

They also confirm that the solver sees only masked tasks and runs under
the permission model, that a forced doubled leading tone is the task's,
that `chordPossible` counts free voices exactly, and that a solver
returning the wrong number of answers, or none, stops the run.
