"""Check pitches, timing and isolation outside the app's own MIDI writer."""
from pathlib import Path
import json
import sys

import mido


def read(path, beats=55):
    song = mido.MidiFile(path)
    assert song.type == 1 and song.ticks_per_beat == 480
    assert abs(song.length - (beats + .6 * (6 if beats == 55 else 1)) * 60 / 72) < .00005
    voices = {}
    channels = set()
    for track in song.tracks[1:]:
        ticks = 0
        starts = {}
        line = []
        for msg in track:
            ticks += msg.time
            if msg.type == 'program_change':
                assert msg.channel not in channels and msg.program == 19
                channel = msg.channel
                channels.add(channel)
            if msg.type == 'note_on':
                assert not starts and msg.channel == channel and msg.velocity > 0
                assert ticks == (line[-1][2] if line else 3 * 480)
                starts[msg.note] = ticks
            if msg.type == 'note_off':
                assert msg.channel == channel
                line.append((msg.note, starts.pop(msg.note), ticks))
        assert ticks == beats * 480 and not starts and line[-1][2] == ticks
        voices[track.name] = line
    assert len(channels) == len(voices) == len(song.tracks)-1
    return voices


root = Path(sys.argv[1])
for first in ('net', 'glion'):
    settings = read(root / f'Ensemble-{first}-first.mid')
    assert {k: len(v) for k, v in settings.items()} == dict(Soprano=53, Alto=48, Tenor=48, Bass=60)
    for part in ('Alto', 'Tenor'):
        minus = read(root / f'Without-{part[0]}-{first}-first.mid')
        assert minus == {k: v for k, v in settings.items() if k != part}
    # Phrase four ends over B2 after a single three-beat pickup rest.
    assert settings['Tenor'][29] == (62 if first == 'net' else 63, 32*480, 35*480)
for name in ('Glion', 'Network', 'Joined'):
    reading = read(root / f'{name}.mid', beats=11)
    draft = json.loads((root / f'{name}.draft.json').read_text())
    assert [pitch for pitch, _, _ in reading['Alto']] == [p[0] for p in draft['draft']['A']]
print('All nine classroom MIDIs passed. All backing files preserve the three remaining voices, pitches and durations.')
