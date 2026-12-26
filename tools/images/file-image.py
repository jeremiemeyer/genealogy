"""File a downloaded archive image: rename it, move it to captures/<place>/, record its source in database/images.json.

python3 -I tools/images/file-image.py <file> <place>/<new-name-without-extension> "<archive reference>" [page link]

The page link is read from the download itself (macOS keeps it, other systems don't) when it is not given. No link, no filing.
The image must be at least 1,500 pixels on its longest side: below that it is nearly always a reduced copy; add --small to keep a smaller one until it is replaced,
or --largest when the archive offers nothing bigger.
"""
import json, os, re, shutil, sys
from datetime import date
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import TREE as root, folder, origin
small, largest = '--small' in sys.argv, '--largest' in sys.argv
args = [a for a in sys.argv[1:] if a not in ('--small', '--largest')]
if len(args) < 3: sys.exit(__doc__)
src, name, ref, *rest = args
url = rest[0] if rest else None
if not url:
    url = next((u.split('?')[0] for u in origin(src) if '/ark:/' in u.split('?')[0]), None)
if not url: sys.exit('No page link in the file: give it as the last argument.')
if not re.fullmatch(r'[a-z0-9-]+/[a-z0-9]+(-[a-z0-9]+)*', name): sys.exit('Name: <place>/<words joined by hyphens>, lower case, no accents or spaces, such as nantes/births-1898-valbrune-view012.')
width, height = Image.open(src).size
if max(width, height) < 1500 and not (small or largest): sys.exit(f'{width} x {height}: too small. Get the full resolution, or add --small or --largest.')
if small: name = folder('small', 'small') + '/' + name.replace('/', '-')
file = f'captures/{name}{os.path.splitext(src)[1].lower()}'
if os.path.exists(os.path.join(root, file)): sys.exit(f'{file} already exists.')
path = os.path.join(root, 'database/images.json')
images = json.load(open(path, encoding='utf-8'))
view = re.findall(r'(?:view|vue|image|page) (\d+)', ref)
if not view: sys.exit('The reference must name the page: "… · view 12" or "… · image 12".')
images.append({'file': file, 'status': 'small' if small else 'full', 'width': width, 'height': height, 'ref': ref, 'url': url, 'view': int(view[-1]), 'consulted': str(date.today()), **({'largest': True} if largest and max(width, height) < 1500 or largest and min(width, height) < 1200 else {})})
images.sort(key=lambda i: i['file'])
os.makedirs(os.path.dirname(os.path.join(root, file)), exist_ok=True)
shutil.move(src, os.path.join(root, file))
open(path, 'w', encoding='utf-8').write(json.dumps(images, ensure_ascii=False, indent=2) + '\n')
print(file, width, height, url)
