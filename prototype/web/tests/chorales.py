"""Read Open Jam's MIDI and WAV files without using its clock or writer."""
import json
from pathlib import Path
import sys
import wave

import mido


def read_midi(path, lengths, meter, counts, seconds, tempo):
    song = mido.MidiFile(path)
    q = song.ticks_per_beat
    assert q == 480 and len(song.tracks) == 5 and song.type == 1
    assert abs(song.length - seconds) < 0.00005
    offset = meter - 1
    end = q * (offset + sum(lengths))
    pulse = []
    for i, size in enumerate(lengths):
        # There is a one-quarter pickup. Each fermata stretches the final
        # quarter of the phrase before the next upbeat returns to tempo.
        pulse += [(q * (offset + sum(lengths[:i])) if i else 0, round(60000000 / tempo)),
                  (q * (offset + sum(lengths[:i]) + size - 1), round(96000000 / tempo))]
    seen, signatures, tick = [], [], 0
    for msg in song.tracks[0]:
        tick += msg.time
        if msg.type == 'set_tempo':
            seen.append((tick, msg.tempo))
        elif msg.type == 'time_signature':
            signatures.append((tick, msg.numerator, msg.denominator))
    assert seen == pulse and signatures == [(0, meter, 4)] and tick == end
    by_name = {t.name: t for t in song.tracks[1:]}
    parts = []
    for k, name in enumerate(['Soprano', 'Alto', 'Tenor', 'Bass']):
        tick = 0
        active, voice = {}, []
        for msg in by_name[name]:
            tick += msg.time
            if msg.type not in ('note_on', 'note_off'):
                continue
            assert msg.channel == [3, 4, 2, 7][k]
            if msg.type == 'note_on':
                assert not active and msg.velocity > 0
                active[msg.note] = tick
            else:
                start = active.pop(msg.note)
                assert start == (voice[-1][2] if voice else q * offset)
                assert tick > start
                voice.append((msg.note, start, tick))
        assert tick == end and not active and voice[-1][2] == end
        assert len(voice) == counts[k]
        parts.append(voice)
    return parts


root = Path(sys.argv[1])
# Each byte of the scores is separately reproducible from the credited
# editions. Use their compact note data directly for an independent tick map.
scores = Path(__file__).resolve().parents[1] / 'dist' / 'chorales.js'
text = scores.read_text(encoding='utf8')
for number, meter, lengths, counts, seconds in [
    (269, 3, [12, 9, 9, 12, 12, 9], [46, 58, 59, 60], 68.6),
    (347, 4, [8, 8, 8, 8, 8, 12], [53, 54, 62, 60], 58.6),
]:
    data, _ = json.JSONDecoder().raw_decode(text.split(f'\n{number}:', 1)[1])
    played = read_midi(root / f'BWV-{number}.mid', lengths, meter, counts, seconds, 60)
    for track, line in zip(played, data['parts'], strict=True):
        cursor = (meter - 1) * 480
        for event, (pitch, n) in zip(track, line, strict=True):
            assert event == (pitch, cursor, cursor + n * 120)
            cursor += n * 120
read_midi(root / 'chorale-269.mid', [12], 3, [10, 11, 11, 12], 14.6 * 60 / 72, 72)
with wave.open(str(root / 'chorale-269.wav'), 'rb') as audio:
    assert (audio.getnchannels(), audio.getframerate(), audio.getsampwidth()) == (1, 24000, 2)
    assert audio.getnframes() == 252000
    assert any(audio.readframes(8000))
    audio.setpos(244000)
    assert any(audio.readframes(8000))
print('Chorale MIDI readback passed for all 452 source notes, pickups, 12 fermatas and four separate voices. Draft MIDI and WAV passed.')
