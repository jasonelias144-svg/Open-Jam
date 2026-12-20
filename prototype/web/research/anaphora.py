"""An assisted long voice. Each take listens to a previously published upper line.
The repeated conjunctions are supplied by the arranger. This is a design trial,
not a third identical leaderboard. Retain each raw completion and every refusal.
"""
import sys, time, re, json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from audition import CASES, ask, digest, open_model, fields
def auditions(server,model,where,tag,earlier):
    result=dict(model=tag,weights=digest(model),runner=digest(server),samples=[])
    with open_model(server,model,where) as sock:
        for i,(key,scene,mus) in enumerate(CASES):
            partner=earlier['samples'][2*i]
            assert partner['role']=='upper' and partner['key']==key and partner['passed']
            high=partner['answer'].splitlines()
            out=[]
            for j in range(2):
                guide=(f'Include the exact word {key} once.' if j==0 else
                     f'Answer this new image with a different physical action. Omit the word {key}.')
                earlier_line=('\nYour first line was: And '+out[0]['text']) if j else ''
                prompt=(f'A guitarist has set this scene. {scene}\nThe other poet just sang: {high[j]}'+earlier_line+
                    '\nContinue the scene with one vivid physical detail in a single English sentence of 8 to 13 words. '
                    'Begin with a noun or pronoun. '+guide+' No commentary, forced rhyme, quotes or heading. Only the sentence.')
                req=dict(messages=[dict(role='user',content=prompt)],temperature=.69,top_p=.92,
                  top_k=40,max_tokens=54,seed=144+i*2+j,stream=False,stop=['\n'],cache_prompt=False)
                start=time.monotonic();r=ask(sock,'/v1/chat/completions',req)
                raw=r['choices'][0]['message']['content']
                # A single conjunction is the structural part, supplied by the score.
                body=re.sub('^(?:and +)+','',raw.strip(),flags=re.I)
                if body and not body.startswith(('I ', 'I’',"I'")):body=body[:1].lower()+body[1:]
                out.append(dict(raw=raw,text=body,request=req,stop=r['choices'][0].get('finish_reason'),seconds=round(time.monotonic()-start,3)))
            # Contour derives from the second line length relative to the first.
            pair=['And '+a['text'] for a in out]
            size=[len(a.split()) for a in pair]
            cue='turn' if size[0]==size[1] else 'rise' if size[1]>size[0] else 'hold' if abs(size[0]-size[1])<3 else 'fall'
            answer='\n'.join(pair+[cue])
            row=dict(key=key,role='lower',partner=high,origin='Upper / Qwen2.5-3B, structured',
                     phrases=out,answer=answer,**fields(answer,key,'lower'))
            result['samples'].append(row)
            print(tag,key,row['passed'],flush=True)
    return result
if __name__=='__main__':
    server,upper,dest,*models=sys.argv[1:];where=Path(dest);where.mkdir(exist_ok=True);earlier=json.loads(Path(upper).read_text())
    for pair in models:
        tag,model=pair.split('=',1)
        if not re.fullmatch('[A-Za-z0-9._-]{1,32}',tag):raise ValueError('Use a short model label')
        with open(where/(tag+'.json'),'x')as f:json.dump(auditions(server,model,where,tag,earlier),f,ensure_ascii=False,indent=1)
