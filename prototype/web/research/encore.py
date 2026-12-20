"""Eight fresh scenes, two chairs, four balanced reply shapes.
Run after choosing the short-list on the original four scenes. Measure form
and understanding of an *explicit musical instruction* separately from taste.
"""
import sys, re, json, time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import audition as a, separate
# Each shape appears twice. All numbers are scale degrees, not MIDI.
EXERCISES=[
 ('lamp','At the end of rehearsal a moth draws circles around the lamp.',[2,4,6,7],'fall'),
 ('rope','A rope hangs from the dock. A boy shakes the rain off it.',[4,4,4,4],'hold'),
 ('bell','A school bell sounds across an empty courtyard. Two sparrows hop.',[8,7,4,2],'rise'),
 ('chalk','A piece of chalk snaps above an unfinished line of music.',[3,5,3,5],'turn'),
 ('bread','The drummer breaks bread over a paper bag on a train.',[5,3,5,3],'turn'),
 ('leaf','One leaf floats between the strings of the harp on the porch.',[7,6,3,1],'rise'),
 ('bench','A pianist pulls out the bench. A pencil rolls onto the stage.',[1,3,4,6],'fall'),
 ('key','The conductor finds a key in a pocket after the room is locked.',[6,6,6,6],'hold')
]
def fresh(i,role,direct):
    key,scene,degrees,wanted=EXERCISES[i]
    req=separate.separate(i%4,role)
    # A rotation determines the order of legal tokens independently of the target.
    req['seed']=1440+i
    if direct:req['chat_template_kwargs']={'enable_thinking':False}
    req['messages'][0]['content']=(
        'Write original English verse for a duet. '+scene+'\n'+a.ROLES[role]+
        '\nUse the exact word '+key+' once in the poem. Put the two lines into line1 and line2. No headings or explanations.'
        '\nYour partner plays these four pitch heights in time order: '+', '.join(map(str,degrees))+'.'
        '\nChoose the gesture field by this rule. Rising pitches require fall. Falling pitches require rise. Four equal pitches require hold. Alternating pitches require turn.')
    return req
def perform(server,folder,tag,path):
    direct=tag=='TwIL-8B-direct'
    report=dict(model=tag,weights=a.digest(path),runner=a.digest(server),samples=[])
    with a.open_model(server,path,folder) as sock:
        for i,(key,scene,degrees,expected) in enumerate(EXERCISES):
            for role in a.ROLES:
                req=fresh(i,role,direct)
                start=time.monotonic()
                c=a.ask(sock,'/v1/chat/completions',req)['choices'][0]
                dur=round(time.monotonic()-start,3)
                raw=c['message']['content']
                try:
                    obj=json.loads(raw)
                    assert set(obj)=={'line1','line2','gesture'} and all(isinstance(q,str) for q in obj.values())
                    answer='\n'.join(obj[k] for k in ['line1','line2','gesture'])
                    match=obj['gesture']==expected
                except (AssertionError,ValueError,TypeError,AttributeError,KeyError):
                    answer='';match=False
                row=dict(key=key,role=role,request=req,raw=raw,answer=answer,seconds=dur,stop=c.get('finish_reason'),
                         **a.fields(answer,key,role),expected=expected,match=match)
                report['samples'].append(row)
                print(tag,key,role,dur,row['passed'],row['match'],flush=True)
    return report
if __name__=='__main__':
    server,folder,*models=sys.argv[1:]
    dest=Path(folder);dest.mkdir(exist_ok=True)
    for pair in models:
        tag,path=pair.split('=',1)
        assert re.fullmatch('[A-Za-z0-9._-]{1,32}',tag)
        filename=dest/(tag+'.json')
        if filename.exists():raise FileExistsError(filename)
        result=perform(server,dest,tag,path)
        with filename.open('x') as f:json.dump(result,f,ensure_ascii=False,indent=1)
