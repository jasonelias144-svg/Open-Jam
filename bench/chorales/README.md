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
  empty environment ([harness.cjs](harness.cjs)). A test checks that the
  tasks carry only the seven task fields.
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
  - an augmented or large leap;
  - non-tertian sonorities: columns that are no triad or seventh chord.
- **Resemblance to Bach,** on the open cells only. It shows how close an
  answer is to one good setting; it is not a grade.
  - same note;
  - same chord: root and quality, where both columns are chords;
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
| non-tertian | 8.6 (45) | 13.7 (72) | 1.7 (9) | 28.4 (149) | 65 (341) |
| parallel fifths | 0 (0) | 0 (0) | 0 (0) | 0.8 (12) | 0 (0) |
| parallel octaves | 0.2 (3) | 0.1 (2) | 0 (0) | 9.3 (135) | 0 (0) |
| range | 0.4 (3) | 0.4 (3) | 0 (0) | 0 (0) | 0 (0) |
| spacing | 0.5 (4) | 0.8 (6) | 0.1 (1) | 6.7 (49) | 0.5 (4) |
| **Same note as Bach, %** | 100 | 92.9 | 43.5 | 16.4 | 12.1 |
| **Same chord as Bach, %** | 91.4 | 80.6 | 65.3 | 39.6 | 17.1 |
| **Same bass pitch class as Bach, %** | 100 | 92.9 | 54.3 | 42.4 | 11.4 |

All 60 answers were valid for every answer set, with no given note
changed. Bach matches his own chords in only 91.4% of open columns because
8.6% of them are passing sonorities on the quarter grid, and those are not
counted as chords.

| Assignment | open-jam: note / chord | naive: note / chord |
|---|---:|---:|
| Alto | 70.5% / 75.2% | 20% / 40% |
| Tenor | 69.5% / 74.3% | 10.5% / 43.8% |
| Alto and tenor | 38.1% / 58.1% | 13.3% / 30.5% |
| Bass | 48.6% / 73.3% | 30.5% / 60% |
| Alto, tenor and bass | 27.6% / 45.7% | 14.6% / 23.8% |

## What it shows

Each finding is **measured** on these two chorales only.

1. **The checks can tell good part-writing from bad.**
   - The held-note control is 65% non-tertian.
   - The naive harmonizer writes parallel octaves at 9.3 per 100 chances,
     doubled leading tones at 6.5 and wide spacing at 6.7.
   - Bach and Open Jam are near zero on all three.
2. **Open Jam's answers are clean by these checks,** apart from one rule
   its own checker doesn't have. All six fifths and octaves kept by
   contrary motion come in the bass assignment. Codex's rubric doesn't
   count them, and many chorale textbooks forbid them. Otherwise, in 60
   tasks, it has 9 non-tertian columns (1.7 per 100), one doubled leading
   tone, one large leap and one wide spacing.
3. **Open Jam writes chords close to Bach's, but not his notes, and less so
   as more voices are open.**
   - With the alto or the tenor alone open, it matches about 70% of Bach's
     notes and 75% of his chords. With the bass alone, 49% and 73%.
   - With three open, 28% and 46%.
   - The naive harmonizer matches 10–31% of notes and 24–60% of chords.
4. **Bach breaks a few classroom rules here,** as expected:
   - 3 parallel octaves, 4 crossings, 3 notes outside these ranges and 4
     wide spacings;
   - some of them may come from sampling his rhythm on quarter beats.

   That is why the checks are counts, not a pass mark.
5. **A one-semitone change to Bach raises the event count in 28 of 60
   tasks.** The other 32 changes leave a sonority these checks accept. The
   checks are a floor on quality, not a judge of it.

## What it does not show

- **Blind results.** BWV 269 and 347 are the prototype's development
  pieces: its harmonizer was built while looking at them. A held-out set,
  split by tune, comes next. The DCML collection (CC0) is the candidate;
  each chorale needs checking against a public-domain print first, since
  DCML's own README warns of wrong accidentals.
- **Musical quality.** The checks are classroom rules. A setting can pass
  them all and still sound dull, or break one and sound right. An
  anonymized listening comparison is planned.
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
and commit `baseline.json`. The tests show the checks can fail. They catch
parallel fifths, crossing, spacing, range, a changed given note and a
doubled leading tone in hand-built examples, and they confirm that the
solver sees only masked tasks.
