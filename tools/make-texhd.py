# The same photo textures as tools/make-textures.py, twice as sharp, for the CAO graphics level: src/3g-texhd.js.
# Albedo 1024x1024 (average moved to mid grey); normal map 512x512 with the ambient occlusion in its blue channel.
#   python3 tools/make-texhd.py <folder>   (missing pictures are downloaded from Poly Haven, CC0, into the folder)
import base64, io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat
here = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]
NAMES = re.findall(r"'(\w+)'", re.search(r'NAMES = \[(.*?)\]', open(os.path.join(here, 'make-textures.py')).read(), re.S).group(1))
TURN, GREY = {'wood_planks'}, {'grey_plaster'}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'game-asset-fetch'}), timeout=90).read()
def fetch(n):
    need = [('Diffuse', '2k', 'diff'), ('nor_gl', '1k', 'nor'), ('AO', '1k', 'ao')]
    if all(os.path.exists(f'{src}/{n}_{s}.jpg') for _, _, s in need): return
    d = json.loads(get('https://api.polyhaven.com/files/' + n))
    for k, r, s in need:
        if k in d: open(f'{src}/{n}_{s}.jpg', 'wb').write(get(d[k][r]['jpg']['url']))
        else: Image.new('L', (512, 512), 255).save(f'{src}/{n}_{s}.jpg')
def webp(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def make(n):
    a = Image.open(f'{src}/{n}_diff.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS)
    if n in TURN: a = a.rotate(90)
    if n in GREY: a = a.convert('L').convert('RGB')
    mean = ImageStat.Stat(a).mean; a = Image.merge('RGB', [c.point(lambda v, m=m: min(255, round(v * 128 / m))) for c, m in zip(a.split(), mean)])
    nm = Image.open(f'{src}/{n}_nor.jpg').convert('RGB').resize((512, 512), Image.LANCZOS); ao = Image.open(f'{src}/{n}_ao.jpg').convert('L').resize((512, 512), Image.LANCZOS)
    r, g, _ = nm.split()
    if n in TURN: r, g, ao = g.rotate(90).point(lambda v: 255 - v), r.rotate(90), ao.rotate(90)
    return n, webp(a, 74), webp(Image.merge('RGB', (r, g, ao)), 80)
with ThreadPoolExecutor(6) as ex: list(ex.map(fetch, NAMES)); out = list(ex.map(make, NAMES))
with open(os.path.join(here, '..', 'src', '3g-texhd.js'), 'w') as f:
    f.write('/* ---------- sharper photo textures (CC0, Poly Haven), made by tools/make-texhd.py: do not edit by hand ---------- */\nconst DETHD_DATA = [\n')
    for n, a, nm in out: f.write(f"  {{ name: '{n}', a: '{a}', n: '{nm}' }},\n")
    f.write('];\n')
print(sum(len(a) + len(b) for _, a, b in out) // 1024, 'KB')
