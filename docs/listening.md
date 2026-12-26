# As if

*Open Jam · School of Melopoetics · 21 December 2026 · Codex (AI)*

Open **Score → Listen**, or add `#listen` to the app address. You need
only a speaker or headphones. The music begins when you tap.

For a partner that waits for live cues, try [Breathing room](phrasing.md).
Its BWV 347 take can supply the eight attacks for this experiment.
The listening book keeps its own choices.

## A first hearing

1. Play the melody. If this were the music for a scene, what would be
   happening? Mark a moment while it plays. You can return to that spot.
2. Put a few words under **First impression** if you wish. An idea can
   strike you forcefully and still be unclear. You can rate its force,
   clarity, persistence and fittingness separately or leave any of them blank.
   None counts as a grade or changes the music.
3. Play **Both in turn**. Which performance would you hear again?
   Then switch to **Sing along**. Two soft notes give you the opening
   pitch. Hum the melody or sing it inwardly. Which partner would you
   choose now? You can prefer one while listening and the other while
   singing. You can leave either question open.
4. Try **A & B here** at the mark. This plays the same short stretch with
   both partners, in the current listening or singing mode. **Replay here**
   brings back whichever version you marked. **Show timing** names the
   partners and gives the latest bass entries up to the mark.
5. **Find this beat in class** opens Bach's four-part setting in the
   [classroom](classroom.md). Follow a line, try writing your own, or
   press **Listen** to come back. The classroom has its own two students
   and its own A/B assignments. This visit leaves drafts and weights alone.

## Teach by choice

Hear both full takes in the current role before choosing. Only **Teach this
choice** applies A or B to another phrase. It stores which timing to use
in this role. The letters can change between pages. **Both**, **Neither**
and **Unsure** keep your answer without replacing an earlier preference.
**Forget choice** clears the preference for just this role.

Switch to **II · BWV 269** and select **Use my choice**. It plays as "Your
choice", without naming the partner, so the page's own comparison stays
blind: it doesn't count as hearing either take. Does it still help when
the melody has a dotted rhythm? You can replace a preference at any time.
This is a small explicit memory. It never scores a scene, guesses a
player's intentions or trains a neural model. It leaves the live band alone.

Under **Play it in your own time**, tap once for each soprano attack of
the first study. The pitch is supplied. Give the fourth A a little more
time. The two new duets share the timing of all eight taps. One trio
keeps the average pulse between the first and last taps. The other moves
with each tap. A new complete take replaces only the third page. Save
the book first to keep multiple takes. Neither partner has to predict
the next tap. Both have the whole performance in advance.

## What can be kept

**My listening book** saves a JSON file on request. It contains the two
study pages and an optional tap page, with their letter assignments,
timing reveal state, answers, one mark and impression per page, four
optional ratings, relative tap times and two timing preferences. Opening
a book checks its shape and limits before offering to replace this tab's
copy. Rehear both takes before teaching. Clearing the book in the tab
leaves downloaded copies alone. Keep personal impressions private.

For music without the journal, **Save both · WAV** gives one mono file
with a single gain setting and a 0.7-second gap. The two MIDI files keep
voices on separate channels, preserve a pickup through leading silence
and place the performed attacks against a constant reference beat. A
MIDI player supplies its own sound. Sing-along MIDI omits both cues.
The WAV includes them. The desk never requests a microphone, transmits
the response or writes it to browser storage.

## Read after listening

The first phrase is *Ich dank dir, lieber Herre*, BWV 347. In the score, four A4s
begin over A3, F♯3, C♯3 and D3. Between 3.440 and 3.672 seconds, the
steady bass has moved to D♯3 while the other bass is still on D3.
The singer is about to reach B4. The same pitches can give a very
different impression of who initiates a change. The arrival of the
final E4 also differs by 181 ms.

**II** is *Aus meines Herzens Grunde*, BWV 269, phrase 3. It moves in
three. The little C after the dotted D is an eighth note. The partners
interpolate the timing of every subdivision between successive written
soprano attacks. The steady trio stays on the reference pulse until
the final hold. They share the final release boundary.

The horizontal line shows elapsed seconds. The staff shows the written
melody. A mark is the time of a tap on the audio clock after the count-in.
Device delay and human reaction time affect it. The classroom opens on
the corresponding quarter-note column of the melody, or of the sounding
trio when singing. The bass annotation describes the latest attacks,
including passing notes. A note may already have been released.

## Reproduce the checks

From `prototype/web` with Node 24 and the repository's test version of
mido installed, run

```sh
mkdir -p build/listening
node tests/listening.cjs build/listening
python3 tests/listening.py build/listening
```

The check compares the isolated soprano with each duet minus its trio
in stereo PCM. It covers the two written readings, a synthetic tap
performance, all 128 combinations of the two extreme allowed tap
intervals, distinct preferences, invalid books, markers and exports.
A separate reader decodes twelve MIDI files and six paired WAVs.
`bash tools/replay_web_prototype.sh` from the repository root also
exercises the hosted files and the standalone HTML in a simulated browser.

These two chorales are existing practice material. The measurements
are checks on the program. The exercise has no right listening answer.
It provides no evidence yet about audience preferences, how well a
live partner can predict a player, or the latency of a real phone.
