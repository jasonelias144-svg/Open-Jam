"""Second pass. Keep the poetic rules. Constrain only the packet shape and cue vocabulary."""
import sys,json,re,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from audition import request, fields, CASES, ROLES, ask, digest, open_model
def separate(i, voice):
    o=request(i,voice)
    prompt=o['messages'][0]['content'].split('\nOn a third line')[0]
    o['messages'][0]['content']=prompt+"\nPut one line in each of line1 and line2. Choose one gesture for your partner in a separate field. Only the poem belongs in the two lines. No headings, tags or commentary."
    options=['rise','fall','hold','turn']
    order=options[i:]+options[:i]
    shape={'type':'object','properties':{'line1':{'type':'string'},'line2':{'type':'string'},
       'gesture':{'type':'string','enum':order}},'required':['line1','line2','gesture'],'additionalProperties':False}
    o['response_format']={'type':'json_schema','json_schema':{'name':'duet','strict':True,'schema':shape}}
    return o
def audition(server,model,where,tag):
    result=dict(model=tag,weights=digest(model),runner=digest(server),samples=[])
    with open_model(server,model,where) as sock:
        for i,(key,_,_) in enumerate(CASES):
            for role in ROLES:
                req=separate(i,role)
                start=time.monotonic()
                out=ask(sock,'/v1/chat/completions',req)
                duration=time.monotonic()-start
                text=out['choices'][0]['message']['content']
                try:
                    obj=json.loads(text)
                    assert set(obj)=={'line1','line2','gesture'} and all(isinstance(v,str) for v in obj.values())
                    prompt_out='\n'.join(obj[k] for k in ['line1','line2','gesture'])
                except (TypeError,ValueError,KeyError,AssertionError,AttributeError):
                    prompt_out=''
                row=dict(key=key,role=role,request=req,raw=text,answer=prompt_out,stop=out['choices'][0].get('finish_reason'),
                         seconds=round(duration,3),**fields(prompt_out,key,role))
                result['samples'].append(row)
                print(tag,key,role,round(duration,1),row['passed'],flush=True)
    return result
if __name__=='__main__':
    server,dest,*models=sys.argv[1:];where=Path(dest);where.mkdir(exist_ok=True)
    for pair in models:
        tag,model=pair.split('=',1)
        if not re.fullmatch('[A-Za-z0-9._-]{1,32}',tag):raise ValueError('Use a short model label')
        with open(where/(tag+'.json'),'x')as f:json.dump(audition(server,model,where,tag),f,ensure_ascii=False,indent=1)
