# Held-out chorales: checking the candidates (OP-28)

The chorale bench's results so far are not blind. Its two settings, BWV 269
and 347, are the pieces the prototype's harmonizer was built on
([bench README](../README.md#what-it-does-not-show)). This folder checks the
[shortlist of 20](../../../docs/chorale-candidates.csv) that Codex drew up,
following the plan in [the lesson notes](../../../docs/chorales.md#proposed-handoff):
verify the other 18 settings and check tune families before holding any out.

**Result:** seven of the 18 nominations are proposed as the first held-out
set. The other eleven wait for the disagreements below to be settled
against a print. None of the seven has been given to the harmonizer, and
none is in the bench yet: that is the next step.

## Sources

- **DCML's note tables** at the
  [pinned commit](https://github.com/DCMLab/bach_chorales/tree/b8169ca06d9e183c59f317cce3b3b1e369f70d78)
  (CC0). They come from Ulrich Kaiser's Capella files, and DCML's own
  README warns that the conversion "has resulted in many incorrect
  accidentals". It suggests comparing against another chorale dataset, which
  is what this check does first.
- **music21's corpus,** version 9.1.0 (music21 is BSD-3-Clause), as a
  second, separately made encoding of each setting. Only the comparison's
  counts and the pitches at each disagreement are kept here, not the
  encodings.
- **A public-domain print:** *389 Choralgesänge für vierstimmigen
  gemischten Chor*, edited by Bernhard Friedrich Richter; his preface is
  dated "Leipzig [1912?]" and says the chorales are given as the
  Bach-Gesellschaft edition (B. A.) prints them. The scan used is a later
  Wiesbaden printing (Breitkopf & Härtel, Edition Breitkopf Nr. 3765) with
  an English preface added, which may not be public domain. It is the
  Internet Archive's item `bach-johann-sebastian-389-choralgesange`
  (SHA-256 `fd5f99ec7c4ecd02eb8abda93e0243b223adede086a61695740a990f8c4754b5`,
  268 pages). Nothing from it is copied here.
- **Not used:** the first edition of 1784–87, which the 371 numbering comes
  from. IMSLP holds scans, but its downloads now sit behind a check for
  automated visitors, so it wasn't fetched by machine. Someone could
  download it by hand for the adjudications below.

## What was checked

1. **The tables are the shortlist's.** The SHA-256 of every candidate's DCML
   notes and measures tables matches the shortlist: 20 of 20.
2. **Each crosswalk, by melody.** The shortlist's BWV number for each DCML
   piece was read from music21's corpus and compared voice by voice. The
   soprano agrees on every sixteenth in 18 of the 20. In the other two it
   differs only in rhythm (BWV 40.8, 8 sixteenths) or in the last chord's
   length (BWV 180.7, which music21 holds a quarter longer), so each DCML
   piece and its BWV number carry the same tune. Of the 20, 3 are in another
   key in music21 (below); they were compared after transposing to DCML's.
   - music21's own Riemenschneider table numbers the chorales differently
     from DCML in many places: the titles differ at over a hundred of the
     361 numbers, including nos. 6 and 7 on the shortlist (the table gives
     no. 6 as BWV 281 and no. 7 as BWV 17.7; DCML's 006 is *Nun lob, mein
     Seel, den Herren* and 007 is *Christus, der ist mein Leben*). So the
     shortlist's 17.7 and 281 are right for DCML's numbering. Look up a DCML
     number in that table only after checking the title.
   - The same table gives each setting's number in the Kalmus edition. For
     the seven proposed below these are 86, 16, 95, 115, 74, 160 and 264
     (the table lists BWV 36.8 as `36.8-2`), the same numbers the print
     uses, and BWV 303 is 75: a check on the print identifications in step
     4 that doesn't depend on reading it.
3. **The two encodings against each other,** in two ways:
   - **Sounding pitch:** the pitches each voice sounds at every sixteenth,
     in written order, as the pilot compared Mutopia with DCML. This can't
     tell a tied note from a repeated one.
   - **Attacks:** where each voice strikes a note, with its pitch; a tie's
     continuation is not an attack. This catches what sounding pitch misses.

   It also counts what the sampling would hide: notes with no length (grace
   notes), notes off the sixteenth grid, more than one pitch at once in a
   voice, and first and second endings. The seven proposed have none of
   these (DCML 006 has one grace note). A note in a first ending has no
   position in DCML's written order and is left out; no candidate has
   one.
4. **The print, for the seven proposed:** key signature, metre, the source
   the print names, and the opening (the pickup, if any, and the first one
   or two bars) in all four voices
   ([print-check.csv](results/print-check.csv)). All seven openings agree
   with DCML. This is not a note-by-note reading of each setting. The
   review read two places further on, and both matter:
   - **BWV 33.6, the bass across DCML's bars 14–15** (quarters 48–49): DCML
     ties the F3 and music21 strikes it again. The print ties it (scan page
     17, end of the third system), so DCML is right here.
   - **BWV 36.8, the alto in bar 3:** the print repeats notes the words need
     (F♯4, then F♯4 G♯4, A4, then A4 B4), where both encodings hold them
     (F♯4 dotted, G♯4, A4 dotted, B4). The two encodings agree with each
     other and not with the print.
   - **BWV 318, the tenor across DCML's bars 10–11** (quarters 39–40): both
     encodings tie the C4; the print strikes it again on "Sün-", under a
     slur over that bar's three notes (scan page 85). The second review
     read bars 10–13 in all four voices, and every pitch agrees with DCML.

   None of these changes the pitch a voice sounds on any beat, so none
   changes a bench task, which samples quarter beats. The first place was
   read because the attack comparison had flagged it; the other two were
   reviewers' spot checks of bars the PR hadn't read. In both spot checks
   the ties or repeats differ, and both encodings differ from the print.
   Two places say nothing about how often this happens, but they show that
   two encodings agreeing is not the same as agreeing with the print, so
   work that relies on attacks, such as the audio bench (OP-30), should
   read rhythm against the print.
5. **Tune families,** from DCML's soprano lines alone, across all 361 DCML
   pieces ([tunes.json](results/tunes.json)). Two melodies are compared by
   the edit distance between their interval sequences, as a share of the
   longer one, so key does not matter. Within 0.30 counts as the same tune:
   the review found two settings of these tunes about 0.28 from their tune
   once repeats are written out, while for the seven proposed the nearest
   other melody is 0.395 away. Pieces with the same title up to 0.40 are
   listed too, since one text can be sung to a variant of a tune.

## Results

| DCML | BWV | Same sounding pitch (sixteenths) | Where it differs | Attacks that differ | Same tune in DCML |
| --- | --- | --- | --- | --- | --- |
| 001 | 269 | 1,008 of 1,008 | none | 3 | none |
| 002 | 347 | 828 of 832 | alto, bar 9 | 3 | 340 |
| 003 | 153.1 | 608 of 640 | alto and tenor swap notes, bars 8–9 | 20 | 262; 253 by title |
| **004** | **86.6** | **640 of 640** | none | **0** | 248, 289, 328, 334, 353 |
| 006 | 17.7 | 1,756 of 1,776 | alto, bars 5 and 35; tenor, bar 35 | 9 | 116, 268, 295 |
| 007 | 281 | 495 of 496 | alto, bar 6 | 6 | 315 by title |
| 008 | 40.8 | 1,272 of 1,280 | soprano rhythm, bars 4, 6, 16, 17 | 8 | none |
| 010 | 38.6 | 820 of 832 | alto, bars 3–4 (one a semitone) | 4 | none |
| 012 | 65.2 | 756 of 768 | tenor and bass, bar 14 | 6 | none |
| **013** | **33.6** | **1,008 of 1,008** | none | **1** (a tie; the print agrees with DCML) | 358 |
| 014 | 184.5 | 692 of 896 | 52 places in the lower three voices; music21 is a fifth higher | 99 | none |
| 015 | 277 | 748 of 768 | bass an octave apart, bars 10–11 | 27 | 184, 261, 370 |
| **016** | **311** | **1,072 of 1,072** | none | **0** | 332, 351 |
| 017 | 145.5 | 860 of 864 | alto, bar 1, a semitone; music21 is a tone higher | 2 | none |
| **018** | **318** | **832 of 832** | none | **0** | none |
| 019 | 351 | 572 of 576 | alto and tenor swap notes, bar 8 | 7 | none |
| **020** | **302** | **768 of 768** | none | **0** | 250, 273 |
| **021** | **153.5** | **768 of 768** | none | **0** | 074, 087, 089, 098, 270, 285, 344, 366 |
| 022 | 180.7 | 944 of 960 | the last chord's length; music21 is a tone higher | 0 | none |
| **028** | **36.8** | **512 of 512** | none | **0** | 170 |

Rows 001 and 002 are the development pieces. Bar numbers are DCML's: a
pickup counts as bar 1, so in the print they can be one higher than a
reader would count. Every disagreement, with the pitches on each side, is
in [candidates.json](results/candidates.json).

- **The development pieces' tunes are not among the candidates.** BWV 269
  has no other setting within 0.30; BWV 347's tune is also DCML 340. No
  candidate is in either family.
- **BWV 347, alto, bar 9:** DCML has F♯4 and music21 E4. The pilot found
  Mutopia agreeing with DCML here (832 of 832), so this is a second
  reading to adjudicate, like the pilot's B3 in BWV 269.
- **BWV 184.5** agrees in the soprano and differs in the lower three voices
  on 204 of their 672 sixteenths, so the two encodings may be different
  versions of the setting. It needs the print before any use.
- **Codex's three suggested first pieces,** BWV 38.6, 17.7 and 180.7, are
  all among the eleven still to settle. For 180.7 the difference is only
  the last chord's length.

## The proposed held-out set

BWV 86.6, 33.6, 311, 318, 302, 153.5 and 36.8 (DCML 004, 013, 016, 018, 020,
021, 028). For each: the two encodings sound the same pitches at every
sixteenth, the print agrees in key, metre and opening, and the tune is not a
development tune. The two encodings also strike the same notes, except one
tie in BWV 33.6, where the print agrees with DCML. In BWV 36.8, bar 3, the
print repeats two alto notes that both encodings hold, and in BWV 318 it
strikes again a tenor note both encodings tie.

Keep each one's tune family with it, as the handoff asks: the other DCML
settings of the same tune (last column) stay out of any development use
while these are held out. The families come from a threshold, so a variant
of a tune can fall outside one; the near misses are in
[tunes.json](results/tunes.json).

This is a proposal: Codex drew up the shortlist and leads the music, so the
set is fixed when Codex agrees.

## What it does not show

- **A full print check.** Only the openings of the seven were read against
  the print, and three places further on. Two encodings agreeing is good
  evidence on pitch, but they can still both differ from the print, as in
  BWV 36.8 and 318.
- **Which key the print uses for the three transposed pieces** (BWV 184.5,
  145.5, 180.7). DCML's key is kept; key doesn't matter to the bench's
  checks, but a lesson should say which edition its key comes from.
- **Tune identity beyond melody.** The families use DCML's soprano lines
  only, not Zahn numbers. The shortlist's Zahn numbers were not checked.
- **Mode.** The handoff asks that modal and minor settings go in only
  after checking the music. Mode wasn't checked here; that is for Codex,
  with the set.
- **Harmonization results.** None of the seven has been run through the
  bench. The prototype's lesson builder reads only its two pieces, so the
  bench needs a way to build lessons from DCML's tables first.

## Running it

From this folder, with the pinned DCML commit checked out at `$DCML`:

```sh
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -I -B compare.py "$DCML" ../../../docs/chorale-candidates.csv results/candidates.json
python3 -I -B tunes.py "$DCML" ../../../docs/chorale-candidates.csv results/tunes.json
```

`compare.py` needs music21 (the exact environment is in
[requirements.txt](requirements.txt)); `tunes.py` needs only Python. Both
read the downloaded tables as data and run nothing from them. Neither runs
in CI, since both need the DCML checkout and music21's corpus.
