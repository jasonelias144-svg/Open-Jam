"""Read the shipped scores with an independent MIDI library."""
import mido,sys
from pathlib import Path
files=sorted(Path(sys.argv[1]).glob('*.mid'))
assert len(files)==4
for file in files:
    m=mido.MidiFile(str(file))
    assert m.type==1 and m.ticks_per_beat==480 and m.length>20
    active=set();n=0
    for msg in m:
        if msg.type not in ('note_on','note_off'):continue
        k=msg.channel,msg.note
        if msg.type=='note_on' and msg.velocity:
            assert k not in active,(file.name,k)
            active.add(k);n+=1
        else:
            assert k in active,(file.name,k)
            active.remove(k)
    assert not active and n>50
    print(file.name,'duration',round(m.length,2),'tracks',len(m.tracks),'note pairs',n)
