"""Reproduce the listening room selection from saved final answers. No model is run here."""
from pathlib import Path
import json, sys
here=Path(__file__).resolve().parent
name={'Qwen2.5-3B':'Qwen2.5 3B','Granite-3.3-2B':'Granite 3.3 2B','LFM2-1.2B':'LFM2 1.2B','OLMo-2-1B':'OLMo 2 1B'}
def export(root):
    out=[]
    for n in name:
        for folder in ['second','third']:
            trial=json.loads((root/folder/(n+'.json')).read_text())
            for row in trial['samples']:
                side=row['role']
                if folder=='second' and side=='lower':continue
                valid=row['passed']
                if side=='upper' and not valid: continue
                if side=='lower' and n!='LFM2-1.2B' and (not valid or n.startswith('Granite')): continue
                lines=[s.strip() for s in row['answer'].splitlines()]
                assert len(lines)==3 and lines[-1] in ['rise','fall','hold','turn']
                note=('Recorded model output. The model chose the cue.' if side=='upper' else
                  'The model read an earlier Qwen couplet. The arranger supplied “And” and the gesture follows line length.')
                if not valid:note+=' A near miss on the word test, kept for comparison.'
                out.append([row['key'],side,dict(lines=lines[:2],gesture=lines[2],by=name[n],note=note)])
    trial=json.loads((root/'retry'/'structured.json').read_text())
    for row in trial['samples']:
        if row['passed']:
            lines=row['answer'].splitlines()
            assert len(lines)==3 and lines[-1] in ['rise','fall','hold','turn']
            out.append([row['key'],row['role'],dict(lines=lines[:2],gesture=lines[2],by='TwIL 8B',
                note='Direct-mode retry. The model wrote the lines and selected the cue.')])
    return out
if __name__=='__main__':
    data=export(Path(sys.argv[1]) if len(sys.argv)>1 else here/'takes')
    print('/* Selected studio readings. All trials, with failures, are in the research packet. */')
    print('(function(J){')
    print('  const records='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+';')
    print('  for(const [scene,role,take] of records)J.scenes.find(x=>x.key===scene)[role].push(take);')
    print('})(globalThis.OpenJam);')
