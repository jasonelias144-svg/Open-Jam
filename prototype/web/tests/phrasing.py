"""Read the live partner's files without the browser or the JS timing code."""
from pathlib import Path
from array import array
import json
import sys
import wave

import mido

root = Path(sys.argv[1])
cases = json.loads((root / 'expected.json').read_text())
assert len(cases) == 14
max_error = 0.0
for name, spec in cases.items():
    f = mido.MidiFile(root / (name+'.mid'))
    assert f.type == 1 and f.ticks_per_beat == 480
    tempo, = [m.tempo for m in f if m.type == 'set_tempo']
    got = []
    channels = set()
    for tr in f.tracks[1:]:
        playing = set()
        ticks = 0
        for m in tr:
            ticks += m.time
            if m.type not in ('note_on', 'note_off'):
                continue
            channels.add(m.channel)
            if m.type == 'note_on' and m.velocity > 0:
                assert m.note not in playing
                got.append((tr.name, m.note, mido.tick2second(ticks, 480, tempo)))
                playing.add(m.note)
            else:
                playing.remove(m.note)
        assert not playing
    assert len(channels) == (1 if name.startswith('drums') else 4)
    assert len(got) == len(spec['events'])
    for a, b in zip(sorted(got), sorted(spec['events'])):
        assert list(a[:2]) == b[:2]
        error = abs(a[2]-b[2])
        max_error = max(max_error, error)
        assert error <= tempo / 1e6 / 960 + .00002, (name, a, b)
    if not name.endswith('breath'):
        continue
    with wave.open(str(root/(name+'.wav'))) as wav:
        rate = wav.getframerate()
        assert (rate, wav.getnchannels(), wav.getsampwidth()) == (24000, 1, 2)
        assert abs(wav.getnframes() - rate*spec['length']) < 1
        a = array('h', wav.readframes(wav.getnframes()))
    if sys.byteorder != 'little':
        a.byteswap()
    middle = round(rate * spec['split'])
    assert max(a[:middle]) > 2000 and max(a[middle:]) > 2000
    assert not any(a[middle-round(.88*rate):middle])
    # Identical lead attacks. One partner enters the gap, the other waits.
    left = round(3.18 * rate)
    right = round(3.80 * rate)
    assert max(map(abs, a[left:right])) > 100
    assert not any(a[middle+left:middle+right]), name
print(f'Breathing room · 14 MIDI files within half a tick ({max_error*1000:.3f} ms max), 3 WAV pairs with verified rests.')
