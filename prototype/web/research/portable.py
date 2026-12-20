"""Make the standalone edition. It includes the same processor and local readings."""
from pathlib import Path
import re,sys
base=Path(__file__).resolve().parents[1]/'dist'
def inline_script(m):
    s=(base/m[1]).read_text()
    assert '</script' not in s.lower()
    return '<script>\n'+s+'\n</script>'
html=(base/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+(base/'style.css').read_text()+'</style>')
html=html.replace('</head>','<script id="embeddedTap" type="text/plain">\n'+(base/'capture.js').read_text()+'\n</script>\n</head>')
html=re.sub(r'<script src="([a-z]+\.js)"></script>',inline_script,html)
assert not re.search('<script src|href="style.css"',html)
Path(sys.argv[1]).write_text(html,encoding='utf-8')
