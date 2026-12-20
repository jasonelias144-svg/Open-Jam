"""Open Jam | a small paired audition. Python standard library and local llama-server.
Run with a new output directory and existing GGUF files. No contact with live desks.
"""
import contextlib, hashlib, http.client, json, os, pathlib, re, socket, subprocess, sys, tempfile, time
from pathlib import Path

CASES = [
 ("chair","One chair is empty by the door. A guitarist plays to it. The last string keeps sounding.",
  "Three short repeated notes, then a longer lower one. Leave space for a visitor."),
 ("stone","Someone has balanced a flat stone above running water. Snow lies in the gap below it.",
  "Four pitches climb. The fourth surprises us by skipping a step. Carry the stream onward."),
 ("glass","Two people put a fingertip to opposite sides of the glass as the rain starts.",
  "A falling pair overlaps a rising pair. At the crossing one note belongs to both."),
 ("pick","A guitar pick falls into the sound hole. As the instrument tilts it slides inside.",
  "The pulse breaks off in midair and returns much quieter, from another direction.")
]
ROLES = {
 "upper":"Make two very short lines, 2 to 5 words in each. Leave a concrete detail hanging in the air. Let the reader supply what happened.",
 "lower":"Make two long lines, 9 to 14 words in each. Start each line with And. Let the breath carry a list of physical actions out into the world."
}
def request(i, voice):
    key, scene, phrase = CASES[i]
    prompt=("Write new English verse for a duet. "+scene+
      "\nYou hear this musical cue. "+phrase+"\n"+ROLES[voice]+
      "\nUse the exact word "+key+" once in the poem. Avoid abstractions and explanations."
      "\nOn a third line choose the next gesture for your partner. Write just one of these words on that line: rise, fall, hold, turn."
      "\nOnly three lines in total. No headings, quotes, tags or commentary.")
    return dict(messages=[dict(role='user',content=prompt)],temperature=.69,top_p=.92,
                top_k=40,max_tokens=112,seed=144+i,stream=False,cache_prompt=False)
def digest(path):
    with open(path,'rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def fields(answer,key,voice):
    lines=[q.strip()for q in answer.strip().splitlines() if q.strip()]
    part=(lines+['',''])[:2]
    words=[re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)?",line.lower())for line in part]
    lo,hi=(2,5) if voice=='upper' else (9,14)
    tests=dict(lines=len(lines)==3,length=all(lo<=len(x)<=hi for x in words),
      hinge=(words[0]+words[1]).count(key)==1,
      entrance=voice=='upper' or all(x and x[0]=='and' for x in words),
      gesture=len(lines)==3 and lines[2].lower() in ['rise','fall','turn','hold'])
    return dict(words=list(map(len,words)),checks=tests,passed=all(tests.values()))
class Local(http.client.HTTPConnection):
    def __init__(self,path):super().__init__('localhost',timeout=180);self.path=path
    def connect(self):
        self.sock=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
        self.sock.settimeout(180);self.sock.connect(self.path)
def ask(path,route,data=None):
    c=Local(path)
    try:
        c.request('GET' if data is None else 'POST',route,None if data is None else json.dumps(data),{'Content-Type':'application/json'})
        r=c.getresponse()
        if r.status==503:return {}
        if r.status!=200:raise RuntimeError('Unexpected inference status '+str(r.status))
        return json.loads(r.read())
    finally:c.close()
@contextlib.contextmanager
def open_model(server,model,dir):
    with tempfile.TemporaryDirectory(dir=dir) as data:
        sock=str(Path(data).resolve()/'local.sock')
        if len(sock)>102:raise ValueError('Select a shorter output directory.')
        launch=[server,'-m',model,'-ngl','0','-t','3','-c','1024','--no-warmup','-np','1','--no-ui','--host',sock]
        with subprocess.Popen(launch,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)as p:
            try:
                for _ in range(360):
                    if p.poll()is not None:raise RuntimeError('Local model failed to load')
                    try:
                        if Path(sock).is_socket() and ask(sock,'/health').get('status')=='ok':break
                    except OSError:pass
                    time.sleep(.25)
                else:raise TimeoutError('Load stalled')
                yield sock
            finally:
                p.terminate()
                try:p.wait(timeout=10)
                except subprocess.TimeoutExpired:p.kill();p.wait()
def audition(server,model,where,tag):
    result=dict(model=tag,weights=digest(model),runner=digest(server),samples=[])
    with open_model(server,model,where) as sock:
        for i,(key,_,_) in enumerate(CASES):
            for role in ROLES:
                req=request(i,role)
                start=time.monotonic()
                out=ask(sock,'/v1/chat/completions',req)
                duration=time.monotonic()-start
                text=out['choices'][0]['message']['content']
                row=dict(key=key,role=role,request=req,answer=text,stop=out['choices'][0].get("finish_reason"),
                         seconds=round(duration,3),**fields(text,key,role))
                result['samples'].append(row)
                print(tag,key,role,round(duration,1),row['passed'],flush=True)
    return result
if __name__=='__main__':
    server,dest,*models=sys.argv[1:];where=Path(dest);where.mkdir(exist_ok=True)
    for pair in models:
        tag,model=pair.split('=',1)
        if not re.fullmatch('[A-Za-z0-9._-]{1,32}',tag):raise ValueError('Use a short model label')
        with open(where/(tag+'.json'),'x')as f:json.dump(audition(server,model,where,tag),f,ensure_ascii=False,indent=1)
