"""Check every saved answer, including the misses. No network or models needed."""
import hashlib,json,sys,statistics
from collections import Counter
from pathlib import Path
p=Path(__file__).resolve().parent
sys.path.insert(0,str(p))
import audition as a,encore,readings
t=p/'takes'
def read(file):return json.loads(file.read_text())
def respond(s):
    # The exercise asks for an answer in contrary motion or imitation.
    if all(v==s[0] for v in s):return 'hold'
    if all(l<r for l,r in zip(s,s[1:])):return 'fall'
    if all(l>r for l,r in zip(s,s[1:])):return 'rise'
    if len(s)==4 and s[:2]==s[2:]:return 'turn'
    return None
def main():
    out={'firstFourScenes':{},'eightNewScenes':{}}
    ids={};runner=None;total=calls=0
    partner=read(t/'second/Qwen2.5-3B.json')['samples'][::2]
    for f in sorted(t.glob('*/*.json')):
        stage=f.parent.name;report=read(f);name=report['model']
        if name=='Granite8B-L2Sv2-S30':name='TwIL-8B-default'
        model=name.split('-direct')[0].split('-default')[0]
        assert ids.setdefault(model,report['weights'])==report['weights']
        runner=runner or report['runner']
        assert runner==report['runner']
        table=out['firstFourScenes']
        if stage=='retry':mode='retry-'+f.stem
        elif stage=='encore':mode='encore';table=out['eightNewScenes']
        else:mode=dict(voices='plain',second='structured',third='assisted')[stage]
        rows=report['samples'];total+=len(rows)
        assist=mode.endswith('assisted')
        expected=encore.EXERCISES if stage=='encore' else a.CASES
        assert [(row['key'],row['role']) for row in rows]==[(e[0],r) for e in expected for r in (['lower'] if assist else list(a.ROLES))]
        tally=table.setdefault(mode,{}).setdefault(name,{})
        for i,row in enumerate(rows):
            key,role=row['key'],row['role']
            if 'raw' in row:
                try:
                    packet=json.loads(row['raw'])
                    assert set(packet)=={'line1','line2','gesture'}
                    assert '\n'.join(packet[k] for k in ['line1','line2','gesture'])==row['answer']
                except (TypeError,KeyError,ValueError):
                    assert row['answer']==''
            vals=a.fields(row['answer'],key,role)
            assert all(row[k]==v for k,v in vals.items()),(f,i)
            if assist:
                assert row['partner']==partner[i]['answer'].splitlines()
                lines=['And '+e['text'] for e in row['phrases']]
                n,m=map(lambda l:len(l.split()),lines)
                cue='turn' if n==m else 'rise' if m>n else 'hold' if n-m<3 else 'fall'
                assert row['answer']=='\n'.join(lines+[cue])
                calls+=2
            else:calls+=1
            if name.endswith('-direct'):
                reqs=[q['request'] for q in row['phrases']] if assist else [row['request']]
                assert all(q['chat_template_kwargs']=={'enable_thinking':False} for q in reqs)
            if stage=='encore':
                pattern=expected[i//2][2]
                assert row['request']==encore.fresh(i//2,role,name.endswith('-direct'))
                assert row['expected']==expected[i//2][-1]==respond(pattern)
                assert row['match']==(row['answer'].split('\n')[-1]==respond(pattern))
            d=tally.setdefault(role,Counter())
            d.update({'trials':1,'form':int(row['passed']),'missingFinal':int(not row['answer'])})
            if stage=='encore':
                d.update({'cue':int(row['match']),'both':int(row['passed'] and row['match']),
                          'ruleAppliedToValidLines':int(row['passed'] and respond(pattern)==row['expected'])})
    assert total==168 and calls==192 and len(ids)==5,(total,calls,len(ids))
    out.update(answers=total,completions=calls,modelWeightsSHA256=ids,runnerSHA256=runner)
    bpm=read(p/'tempo.json');file=p.parent/'dist/ear.js'
    assert hashlib.sha256(file.read_bytes()).hexdigest()==bpm['ear']
    out['tempo']={}
    for group in ['development','additional']:
        available=[s for s in bpm[group] if s['available']]
        matches=[s for s in available if s['medianWhileTracked'] and abs(s['medianWhileTracked']/s['target']-1)<=.04]
        counts={k:sum(s[k] for s in available) for k in ['frames','samples','match']}
        out['tempo'][group]=dict(files=len(available),medianNear=len(matches),
            observedSeconds=round(sum(s['duration'] for s in available),3),
            coveragePercent=round(100*counts['match']/counts['frames'],2),
            fractionWithEstimate=round(counts['samples']/counts['frames'],3),**counts)
    # Every assisted invitation used the exact Qwen couplet indexed here.
    out['studioReadings']=len(readings.export(t))
    print(json.dumps(out,ensure_ascii=False,indent=2,sort_keys=True))
if __name__=='__main__':main()
