"""Copy web-ready source and the owner's matching assets into a private Site checkout."""
import hashlib
import json
from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parents[1]
checkout, previews = (Path(p).resolve() for p in sys.argv[1:3])
manifest = json.loads((checkout / '.openai/hosting.json').read_text())
if manifest.get('static', {}).get('directory') != 'dist' or checkout.is_relative_to(root):
    raise ValueError('Expected a separate static site checkout')
dest = checkout / 'dist'
data = root / 'assets'
js = list((root / 'src').glob('*.js')) + [root / 'src/app.css']
files = [data / (n + '.json') for n in ('views', 'catalog', 'story', 'audit')]
for group in json.loads((data / 'catalog.json').read_text()).values():
    parts = [data / f for f in group['files']]
    if hashlib.sha256(b''.join(f.read_bytes() for f in parts)).hexdigest() != group['sha256']:
        raise ValueError('Model part does not match catalog')
    files.extend(parts)
views = [v[0] for v in json.loads((data / 'views.json').read_text())]
views.extend(k + '-open' for k in ['officeEntry', 'rosterDoor', 'researchEntry'])
if json.loads((data / 'audit.json').read_text())['errors']:
    raise ValueError('Resolve geometry errors before publishing')
if not all((previews / (name + '.webp')).is_file() for name in views):
    raise FileNotFoundError('Missing camera previews')
for f in js + files:
    target = dest / f.relative_to(root)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(f, target)
(dest / 'stills').mkdir(exist_ok=True)
for name in views:
    filename = name + '.webp'
    shutil.copyfile(previews / filename, dest / 'stills' / filename)
html = (root / 'index.html').read_text().replace('<script src="src/core.js">','<script>globalThis.HOSTED_STILLS=true</script>\n<script src="src/core.js">')
(dest / 'index.html').write_text(html)
print(len(files), 'data files,', len(views), 'views,', len(js), 'source files')
