from pathlib import Path
import json, re
root = Path(__file__).resolve().parent
core = (root / 'src/core.js').read_text(encoding='utf-8')
app = (root / 'src/app.js').read_text(encoding='utf-8')
core = re.sub(r'^export ', '', core, flags=re.M)
app = re.sub(r"^import .*? from './core.js';\n", '', app, count=1)
old = "const forms=await fetch('./assets/forms.json').then(r=>r.json());"
assert old in app
forms = json.dumps(json.loads((root / 'assets/forms.json').read_text(encoding='utf-8')), ensure_ascii=False).replace('<', r'\u003c')
app = app.replace(old, 'const forms='+forms+';', 1)
html = (root / 'src/index.template.html').read_text(encoding='utf-8')
css = (root / 'src/style.css').read_text(encoding='utf-8')
script = (core+'\n'+app).replace('</script', r'<\/script')
html = html.replace('<link rel="stylesheet" href="src/style.css">', '<style>'+css+'</style>')
html = html.replace('<script type="module" src="src/app.js"></script>', '<script>\n(()=>{\n"use strict";\n'+script+'\n})();\n</script>')
(root / 'index.html').write_text(html, encoding='utf-8')
