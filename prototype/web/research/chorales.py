"""Rebuild the two public-domain studies from *data* in vetted Mutopia files.
No LilyPond/Guile execution. This tiny reader only handles these four digests.
Run from prototype/web. See docs/chorales.md for the download and test steps.
"""
import csv
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

import mido

SOURCES = {
    269: ('0ea1f87843ff2da5b4bc31e0ba711a015256268ef722996dc0f08e05ab215028',
          '783a5a944f28030876a84c753a47abeeff93c56adb6a3dd7c396d06e07184d10'),
    347: ('6d6f6fd1b18c1ca3425345168b2e244fe5403c6d14ed7e65ce3b0ee256c336a5',
          '0063beea94fbe0db31ce9dbee1a3a07c7e361322724b4190d80ff63ea817bb11'),
}
STEP = dict(do=0, re=2, mi=4, fa=5, sol=7, la=9, si=11)
TOKEN = re.compile(r"(do|re|mi|fa|sol|la|si)(d?)([',]*)(?:!)?(?:(16|8|4|2)(\.?))?(~?)(-\\fermata)?")


def line(text):
    # The source uses absolute pitches. One time unit = a sixteenth note.
    events, fermatas = [], []
    pos, length, tied = 0, 4, False
    for raw in text.splitlines():
        row = raw.split('%')[0].strip()
        if not row or row[0] in r'\{}':
            continue
        notes = re.sub(r'[|\[\]]', '', row)
        while notes:
            token = TOKEN.match(notes)
            assert token is not None, notes
            base, sharp, octaves, value, dot, tie, hold = token.groups()
            pitch = 48 + STEP[base] + bool(sharp) + 12*(octaves.count("'")-octaves.count(','))
            if value:
                length = 16 // int(value)
                if dot:
                    length += length // 2
            if hold:
                fermatas.append([pos, pos+length])
            if tied:
                assert events[-1][0] == pitch
                events[-1][1] += length
            else:
                events.append([pitch, length])
            tied = bool(tie)
            pos += length
            notes = notes[token.end():].strip()
    assert not tied
    return events, fermatas


def check_staff(track, ppq, parts):
    # Mutopia's MIDI combines the two voices on each staff. At a unison
    # one key may have two written durations. Check every sounding pitch on
    # every sixteenth, plus each distinct attack. Keep the score's own ties.
    expected, attacks = set(), set()
    for part in parts:
        t = 0
        for pitch, length in part:
            attacks.add((t, pitch))
            expected.update((i, pitch) for i in range(t, t+length))
            t += length
    actual, played, down = set(), set(), {}
    ticks = 0
    for event in track:
        ticks += event.time
        if event.type in ('note_on', 'note_off'):
            assert (ticks*4) % ppq == 0
            t = ticks*4//ppq
            if event.type == 'note_on' and event.velocity > 0:
                played.add((t, event.note))
                down[event.note] = t
            else:
                actual.update((i, event.note) for i in range(down.pop(event.note), t))
    assert not down
    assert attacks == played, (attacks-played, played-attacks)
    assert expected == actual, (expected-actual, actual-expected)


def read(directory, number):
    ly, mid = (directory / f'{number}.{ext}' for ext in ('ly','mid'))
    if tuple(sha256(f.read_bytes()).hexdigest() for f in (ly, mid)) != SOURCES[number]:
        raise ValueError(f'Check the Mutopia sources of BWV {number}.')
    raw = ly.read_text(encoding='utf-8')
    parts = []
    for name in ['Soprane', 'Alto', 'Tenor', 'Basse']:
        body = raw.split('= "'+name+'" {')[1].split(r'\bar "|."')[0]
        voice, holds = line(body)
        parts.append(voice)
        if name == 'Soprane':
            fermatas = holds
    assert len(fermatas) == 6
    assert all(sum(d for _, d in voice) == fermatas[-1][1] for voice in parts)
    midi = mido.MidiFile(mid)
    assert len(midi.tracks) == 3
    for i in (0, 1):
        check_staff(midi.tracks[1+i], midi.ticks_per_beat, parts[i*2:i*2+2])
    return dict(fermatas=fermatas, parts=parts)


def compare(directory):
    """Compare sounding pitches, without assuming identical ties or attacks."""
    # DCMLab/bach_chorales, b8169ca06d9e183c59f317cce3b3b1e369f70d78
    for number, source, digest in [
        (269, '001notes.tsv', 'a4dc6fba15800f5cf1013f8075368483bf34fc80fd4b0b7c474d55e5e01f9281'),
        (347, '002notes.tsv', '8922c8196d046f3db17f941068ebc25fe62025f4ae47a49a7a918b203ace287d'),
    ]:
        raw = (directory / source).read_bytes()
        if sha256(raw).hexdigest() != digest:
            raise ValueError(f'Check the revision of {source}.')
        data = read(directory, number)
        ours, other = {}, {}
        for part, line in zip('SATB', data['parts'], strict=True):
            t = 0
            for pitch, length in line:
                for _ in range(length):
                    ours[part, t] = pitch
                    t += 1
        for note in csv.DictReader(raw.decode('utf8').splitlines(), delimiter='\t'):
            staff, voice = int(note['staff']), int(note['voice'])
            assert staff in (1, 2) and voice in (1, 2)
            part = 'SATB'[2*(staff-1)+voice-1]
            onset, dur = (4*Fraction(note[key]) for key in ('quarterbeats', 'duration_qb'))
            assert onset.denominator == dur.denominator == 1
            for i in range(int(onset), int(onset+dur)):
                assert (part, i) not in other
                other[part, i] = int(note['midi'])
        assert ours.keys() == other.keys()
        delta = {k: (ours[k], other[k]) for k in ours if ours[k] != other[k]}
        expected = {('T', i): (57, 59) for i in range(128, 132)} if number == 269 else {}
        assert delta == expected, delta
        print(f'BWV {number} · {len(ours)-len(delta)} of {len(ours)} voice-sixteenths agree')
        if delta:
            print('Tenor, quarter offset 32 · Mutopia A3, DCML B3')


def main(directory):
    print('// Mutopia 378 and 379 · J. S. Bach, engraving by Laurent Ducos, public domain.')
    print('// Generated by research/chorales.py. Each [MIDI pitch, duration] uses sixteenths.')
    print('globalThis.OpenJam.chorales={')
    for number in SOURCES:
        obj = read(directory, number)
        value = json.dumps(obj, separators=(',', ':')).replace(']],[[', ']],\n[[')
        print(f'{number}:{value},')
    print('};')


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('The source checks require assertions.')
    if len(sys.argv) == 3 and sys.argv[2] == '--compare':
        compare(Path(sys.argv[1]))
    elif len(sys.argv) == 2:
        main(Path(sys.argv[1]))
    else:
        raise SystemExit('Usage: python3 research/chorales.py DIRECTORY [--compare]')
