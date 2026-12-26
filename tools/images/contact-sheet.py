"""Put several pages side by side, to find a year quickly. For finding only: always enlarge a record before reading it.

python3 -I tools/images/contact-sheet.py <out.jpg> <columns> <width of each page> <images…>
"""
import sys
from PIL import Image, ImageDraw

if len(sys.argv) < 5: sys.exit(__doc__)
out, columns, width, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
pages = []
for name in files:
    page = Image.open(name).convert('L')
    page = page.resize((width, page.size[1] * width // page.size[0]))
    ImageDraw.Draw(page).text((10, 10), name, fill=0)
    pages.append(page)
height = max(p.size[1] for p in pages)
sheet = Image.new('L', (columns * width, -(-len(pages) // columns) * height), 255)
for i, page in enumerate(pages): sheet.paste(page, (i % columns * width, i // columns * height))
sheet.save(out, quality=85)
