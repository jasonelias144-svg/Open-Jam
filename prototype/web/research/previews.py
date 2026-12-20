"""Optional network replay of the fixed public preview subset. Files stay in
the user's chosen local directory. Never part of the player or its package."""
from pathlib import Path
import hashlib,sys,json,urllib.request,re
base=Path(sys.argv[1])
data=json.loads(Path(__file__).with_name('tempo.json').read_text())
bad=[]
for group,where,budget in (('development',base,1000000),('additional',base/'unseen',360000)):
    where.mkdir(parents=True,exist_ok=True)
    for i,row in enumerate(data[group]):
        if not row.get('available'):continue
        file=where/('preview%d.mp3'%i)
        try:
            if file.exists():
                assert hashlib.sha256(file.read_bytes()).hexdigest()==row['sha256']
                continue
            loc=row['uri']
            assert re.fullmatch(r'https://freesound\.org/people/[\w-]+/sounds/\d+/',loc)
            with urllib.request.urlopen(loc,timeout=15) as f:text=f.read().decode('utf-8')
            ref=re.search(r'data-mp3="(https://cdn\.freesound\.org/previews/[\w\-/]+\.mp3)"',text)[1]
            with urllib.request.urlopen(ref,timeout=15) as f:part=f.read(budget)
            assert hashlib.sha256(part).hexdigest()==row['sha256'],'The public preview has changed.'
            with file.open('xb') as f:f.write(part)
        except Exception as e:bad.append((row['uri'],str(e)))
if bad:raise SystemExit('Could not reproduce '+str(bad))
print('Verified the 12 public preview excerpts used in the study.')
