"""List the archive pages held only as a small image or a screenshot, and write the prompts for a browser agent to fetch them.

python3 -I tools/images/missing.py            the list, one line per page
python3 -I tools/images/missing.py --prompts  also write requests/images-<site>.md in the tree
python3 -I tools/images/missing.py --receive <folder>  file the images an agent brought back, known by
    the name given in the prompt or by the page link kept inside a direct download
A page is done as soon as one full-resolution image of it is filed (same register, same view).
"""
import os, re, subprocess, sys, unicodedata
from collections import defaultdict
from urllib.parse import urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ENGINE, TREE as root, folder, origin, read, settings

SKILL = os.path.join(ENGINE, '.claude/skills/archive-agent-prompt')
SMALL = folder('small', 'small')
register = lambda url: (re.search(r'ark:/\d+/(\w+)', url) or [url, url])[1]
page = lambda i: (register(i['url']), i.get('view'))
images = read('images')
proof = {os.path.relpath(p['image'], '..') for s in read('sources') for p in s.get('pages', [s]) if p.get('image')}
have = {page(i) for i in images if i['status'] == 'full'}
todo = defaultdict(list)
for i in images:
    if i['status'] == 'small' and page(i) not in have: todo[page(i)].append(i)

def slug(ref, view):
    text = unicodedata.normalize('NFD', ref.split('·', 1)[1].rsplit('·', 1)[0]).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:70] + f'-image{view:03d}'

def filed_as(name, url):
    """nantes-births-1898-image012 -> nantes/births-1898-view012. A city archive often names no place: tree.json, places, {site: folder}."""
    places = sorted((d for d in os.listdir(os.path.join(root, 'captures')) if d != SMALL), key=len, reverse=True)
    place = next((p for p in places if name.startswith(p + '-')), None)
    rest = name[len(place) + 1:] if place else name
    if not place:
        usual = settings.get('places', {}).get(urlparse(url).netloc)
        place, rest = (usual, name) if usual else name.split('-', 1)
    return place + '/' + re.sub(r'(?:-image-\d+)?-image(\d+)$', r'-view\1', rest)

rows = defaultdict(list)
for key, files in todo.items():
    best = min(files, key=lambda i: 'detail' in i['file'])
    rows[urlparse(best['url']).netloc].append((not any(i['file'] in proof for i in files), best['ref'], best['url'], slug(best['ref'], key[1] or 0)))
if '--receive' in sys.argv:
    received = sys.argv[sys.argv.index('--receive') + 1]
    came = {os.path.splitext(f)[0]: os.path.join(d, f) for d, _, fs in os.walk(received) for f in fs if f.lower().endswith(('.jpg', '.jpeg', '.png'))}
    # A file under the site's own name: macOS keeps the address of the page it came from.
    names = {(register(u), int((re.search(r'/0/(\d+)', u) or [0, -1])[1])): n for pages in rows.values() for _, _, u, n in pages}
    for old, path in list(came.items()):
        if old in names.values(): continue
        link = next(filter(None, (re.match(r'https://[^?]+/ark:/[^?]+/0/(\d+)', u) for u in origin(path))), None)
        name = link and names.get((register(link[0]), int(link[1])))
        del came[old]
        if name: came[name] = path
        elif link: print('NOT ON THE LIST', os.path.basename(path), link[0])
    for _, ref, url, name in sorted(p for pages in rows.values() for p in pages):
        if name in came:
            done = subprocess.run([sys.executable, '-I', os.path.join(ENGINE, 'tools/images/file-image.py'), came.pop(name), filed_as(name, url), ref, url], capture_output=True, text=True)
            print('filed ' if not done.returncode else 'REFUSED', name, done.stderr.strip())
    sys.exit()
for site, pages in sorted(rows.items()):
    pages.sort()
    print(f"{site}: {len(pages)} pages, {sum(not p[0] for p in pages)} of them prove something in the tree")
    if '--prompts' not in sys.argv: [print('  ', '*' if not p[0] else ' ', p[1], p[2]) for p in pages]; continue
    block = open(os.path.join(SKILL, 'images-rule.md'), encoding='utf-8').read().strip()
    site_card = os.path.join(SKILL, 'sites', site + '.md')
    how = re.search(r'## To copy into the prompt\n(.*?)(?:\n\n## |\Z)', open(site_card, encoding='utf-8').read(), re.S) if os.path.exists(site_card) else None
    how = how[1].strip() + '\n\n' if how else ''
    table = lambda some: '| No. | Link | File name | Page |\n|---|---|---|---|\n' + ''.join(f'| {n} | {u} | `{s}` | {r.split("·", 1)[1].strip()} |\n' for n, (_, r, u, s) in some)
    numbered = list(enumerate(pages, 1))
    first, rest = [p for p in numbered if not p[1][0]], [p for p in numbered if p[1][0]]
    requests = folder('requests', 'requests')
    name = requests + '/images-' + site.replace('.', '-') + '.md'
    text = f"""I am doing my family history from public registers. I have already read these pages, but I only hold screenshots or small images of them. **I want the original images, at full resolution.** There is nothing to read or search, only to download.

Site: https://{site}. Go slowly, one image at a time, with a pause in between. If the site refuses, shows a captcha or asks for an account: stop and tell me, with the number you stopped at.

{how}{block}

On each page, check that the number shown is the one in the link: the viewer sometimes opens another image. Keep the extension the site gives (jpg or png). Work in batches of 5. Leave the files in Downloads, not zipped, and give me the report at the end of each batch. At the very end, tell me what you learned about how this site works.

""" + (f"## First: the pages that prove something in the tree\n{table(first)}\n" if first else '') + (f"## Then: the pages already read, to keep a trace\n{table(rest)}" if rest else '')
    os.makedirs(os.path.join(root, requests), exist_ok=True)
    open(os.path.join(root, name), 'w', encoding='utf-8').write(text)
    print('  ->', name)
