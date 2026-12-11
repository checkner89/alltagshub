"""Verify every documented screenshot exists after the fresh browser capture."""
import re
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[1]
docs=['README.md','README.de.md','docs/USER-GUIDE.de.md','docs/USER-GUIDE.en.md']
pattern=re.compile(r'documentation-assets/assets/screenshots/([a-z0-9-]+\.png)')
sets=[]
for doc in docs:
    names=set(pattern.findall((root/doc).read_text(encoding='utf-8')))
    if not names:
        raise SystemExit(f'No screenshot references in {doc}')
    sets.append(names)
for name in sorted(set.union(*sets)):
    path=root/'assets'/'screenshots'/name
    with Image.open(path) as im:
        if im.format!='PNG' or im.width<300 or im.height<300:
            raise SystemExit(f'Invalid screenshot: {name}')
        if name.endswith('-mobile.png') and im.size != (430, 1000):
            raise SystemExit(f'Mobile screenshot is not the documented viewport: {name} {im.size}')
        im.verify()
de={n[3:] for n in sets[2] if n.startswith('de-')}
en={n[3:] for n in sets[3] if n.startswith('en-')}
if de!=en or len(de)<15:
    raise SystemExit('Guide screenshot sets must match in both languages')
for doc in ('README.md','README.de.md'):
    for name in re.findall(r'main/assets/readme/([a-z0-9-]+\.(?:png|jpg))',(root/doc).read_text(encoding='utf-8')):
        if not (root/'assets'/'readme'/name).is_file(): raise SystemExit(f'Missing README image: {name}')
print(f'Validated {len(de)*2} guide screenshots and all README references')
