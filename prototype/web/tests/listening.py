"""Decode both kinds of listening export independently, including pickups."""
from pathlib import Path
import json
import sys
import wave
from array import array
import mido

where = Path(sys.argv[1])
cases = json.loads((where/'listening-midi.json').read_text())
assert len(cases) == 12
maximum = 0
for name, wanted in cases.items():
    f = mido.MidiFile(where/name)
    assert f.type == 1 and f.ticks_per_beat == 480
    channels = set()
    actual = []
    tempo, = [m.tempo for m in f if m.type == 'set_tempo']
    for track in f.tracks[1:]:
        on, time = {}, 0
        for m in track:
            time += mido.tick2second(m.time, 480, tempo)
            if m.type not in ('note_on', 'note_off'):
                continue
            channels.add(m.channel)
            if m.type == 'note_on' and m.velocity:
                assert m.note not in on
                on[m.note] = time
            else:
                actual.append([track.name, m.note, on.pop(m.note), time])
        assert not on
    assert len(channels) == (3 if name.endswith('sing.mid') else 4)
    assert len(actual) == len(wanted)
    for a, b in zip(sorted(actual), sorted(wanted)):
        assert a[:2] == b[:2], (name, a, b)
        for x, y in zip(a[2:], b[2:]):
            maximum = max(maximum, abs(x-y))
            assert abs(x-y) <= tempo/1e6/960 + .00002, (name, a, b)
print(f'As if · 12 MIDI files, largest time difference {maximum*1000:.3f} ms')

for name, end, step in [('first', 7.62, .86), ('alt', 7.55, .8), ('mine', 3.885 + .555*1.65, .555)]:
    for role in ['hear', 'sing']:
        part = end + (2*step if role == 'sing' else 0)
        with wave.open(str(where/f'{name}-{role}.wav')) as wav:
            assert (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) == (24000, 1, 2)
            assert abs(wav.getnframes() - (2*part+.7)*24000) < 1
            a = array('h', wav.readframes(wav.getnframes()))
            if sys.byteorder != 'little':
                a.byteswap()
            n, m = round(part*24000), round((part+.7)*24000)
            assert not any(a[n+1:m-1])
            assert max(a[:n]) > 1000 and max(a[m:]) > 1000
            assert a[:n] != a[m:m+n]
print('As if · 6 paired WAV exports with two audible takes and a quiet gap')
