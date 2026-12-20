"""Supplementary TwIL run. Same capped tasks, with the publisher's short mode.
Never mix this condition with the primary comparison. Save only final text.
"""
import json, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import audition,separate,anaphora
normal=audition.ask
def short_socket(sock,route,data=None):
    if data is not None:
        data.update(chat_template_kwargs={'enable_thinking':False})
    return normal(sock,route,data)
if __name__=='__main__':
    server,model,upper,dest=sys.argv[1:]
    p=Path(dest);p.mkdir(exist_ok=True)
    m='TwIL-8B-direct'
    for mod,stage in ((separate,'structured'),(anaphora,'assisted'),(audition,'plain')):
        if (p/(stage+'.json')).exists():
            prior=json.loads((p/(stage+'.json')).read_text())
            assert prior["model"]==m and prior["weights"]==audition.digest(model) and len(prior["samples"])==(4 if mod is anaphora else 8)
            continue
        mod.ask=short_socket
        args=[server,model,p,m]
        if mod is anaphora:args.append(json.loads(Path(upper).read_text()))
        with open(p/(stage+'.json'),'x') as f:json.dump((mod.auditions if mod is anaphora else mod.audition)(*args),f,ensure_ascii=False,indent=1)
