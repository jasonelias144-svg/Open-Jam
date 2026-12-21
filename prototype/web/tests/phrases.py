"""Read the written rests and tempo changes independently of the JavaScript."""
from pathlib import Path
import sys
import mido

root = Path(sys.argv[1])
for name, beats in [('after',32), ('early',32), ('after-line',32), ('early-line',32), ('waltz',12), ('rest',3)]:
    f = mido.MidiFile(root/(name+'.mid'))
    assert f.ticks_per_beat == 480
    meter = 3 if name in ('waltz','rest') else 4
    times = [e for e in f.tracks[0] if e.type == 'time_signature']
    assert len(times)==1 and (times[0].numerator, times[0].denominator)==(meter,4)
    notes, ends, changes = [], [], []
    for track in f.tracks:
        t = 0
        active = set()
        for msg in track:
            t += msg.time
            if msg.type == 'set_tempo':
                changes.append((t, msg.tempo))
            if msg.type == 'note_on':
                key = msg.channel,msg.note
                assert msg.velocity > 0 and key not in active
                active.add(key)
                notes.append(t)
            if msg.type == 'note_off':
                active.remove((msg.channel,msg.note))
                ends.append(t)
        assert not active and t == beats * 480, (name,t)
    if name=='waltz':
        assert changes == [(0,500000),(480,600000),(960,700000),(1440,500000)], changes
        assert abs(f.length-6.3)<1e-6 and notes and all(k<1440 or 2880<=k<4320 for k in notes)
    elif name=='rest':
        assert not notes and abs(f.length-1.5)<1e-6
    else:
        assert min(notes)==(0 if 'line' not in name else 12*480 if 'early' in name else 16*480)
        assert max(ends)==(28 if 'early' in name else 32)*480
        assert len(notes)==(4 if 'line' in name else 8)
print('MIDI readback passed for six scores, including silent starts, middles, endings and a whole silent waltz bar.')
import wave
with wave.open(str(root/'break.wav'),'rb') as w:
    assert (w.getnchannels(),w.getframerate(),w.getsampwidth())==(1,24000,2)
    assert w.getnframes()==192000
    assert any(w.readframes(48000))
    assert not any(w.readframes(48000))
    assert any(w.readframes(48000))
print('WAV readback passed. The entire second bar is silent between two sounding bars.')
