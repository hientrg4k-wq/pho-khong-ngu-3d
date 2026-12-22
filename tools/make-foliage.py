# Leaf pictures for the trees and the grass (src/3x-leafdata.js), put together from CC0 photo scans by Poly Haven
# (polyhaven.com): island_tree_01, shrub_03, jacaranda_tree, fir_tree_01, grass_medium_02, fern_02.
# One 2048x1024 picture with 8 squares (LEAF_T in src/3x-plants.js): broad leaves, heart leaves, feathery leaves,
# the same with red flowers (phượng), fir twigs, a grass tuft, a palm frond, a wild bush. The average colour is moved
# to mid grey, so the game's own colours set the tint.
#
#   python3 tools/make-foliage.py <folder with <asset>__<map>.jpg/png, 1k>
import base64, io, math, os, random, sys
from PIL import Image, ImageFilter, ImageDraw, ImageChops, ImageEnhance
src = sys.argv[1]; T = 512; R = random.Random(7)

def load(n, d, a, box=None, dk=None):
    im = Image.open(os.path.join(src, f'{n}__{d}.jpg')).convert('RGB'); al = Image.open(os.path.join(src, f'{n}__{a}.png')).convert('L').resize(im.size)
    im.putalpha(al)
    if box: w, h = im.size; im = im.crop([int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)])
    b = im.getchannel('A').point(lambda v: 255 if v > 100 else 0).getbbox(); return im.crop(b)
def shade(im, k):
    r, g, b, a = im.split(); f = lambda v: min(255, int(v * k)); return Image.merge('RGBA', (r.point(f), g.point(f), b.point(f), a))
def tint(im, c):
    a = im.getchannel('A'); g = im.convert('L').point(lambda v: min(255, int(v * 2.1))); o = Image.merge('RGB', [g.point(lambda v, k=k: min(255, int(v * k))) for k in c]); o.putalpha(a); return o
# put a leaf (stem at the bottom of its picture) with its stem at (x, y), growing toward angle ang (0 = up), len px long
def put(o, im, x, y, ang, ln, k=1.0, squash=1.0):
    s = ln / im.height; w = max(2, int(im.width * s * squash)); im = im.resize((w, max(2, int(ln))), Image.LANCZOS)
    side = int(2 * math.hypot(w, ln)) + 4; c = Image.new('RGBA', (side, side)); c.paste(im, (side // 2 - w // 2, side // 2 - im.height)); c = c.rotate(-ang, Image.BICUBIC)
    o.alpha_composite(shade(c, k).crop((max(0, side // 2 - int(x)), max(0, side // 2 - int(y)), side, side)), (max(0, int(x) - side // 2), max(0, int(y) - side // 2)))
def tile(): return Image.new('RGBA', (T, T))
def twig(o, x0, y0, x1, y1, w=5, c=(92, 74, 52, 255)): ImageDraw.Draw(o).line([x0, y0, x1, y1], fill=c, width=w)

I = 'island_tree_01', 'leaves_diff', 'leaves_alpha'
broad = [load(*I, b) for b in [(.16, 0, .36, .46), (.36, 0, .49, .46), (.52, 0, .67, .44), (.69, 0, .84, .46), (.0, .6, .19, 1), (.2, .57, .39, 1), (.41, .57, .58, 1)]]
broad = [b.transpose(Image.FLIP_TOP_BOTTOM) if i < 4 else b for i, b in enumerate(broad)]
Hh = 'shrub_03', 'Diffuse', 'Alpha'
heart = [load(*Hh, b) for b in [(.02, .3, .33, .62), (.31, .1, .53, .37), (.03, .02, .31, .3), (.52, .59, .77, .92)]]
J = 'jacaranda_tree', 'leaves_diff', 'leaves_alpha'
fe = [load(*J, (.16, 0, 1, .48)).rotate(-90, expand=True).transpose(Image.FLIP_TOP_BOTTOM), load(*J, (.26, .57, 1, 1)).rotate(90, expand=True), load(*J, (.0, .3, .44, .72)).rotate(-90, expand=True).transpose(Image.FLIP_TOP_BOTTOM)]
Fr = 'fir_tree_01', 'twig_diff', 'twig_alpha'
fir = [load(*Fr, b) for b in [(.3, .4, .63, .78), (.63, .44, .92, .84), (.64, .02, .92, .36), (.18, .03, .41, .33)]]
G2 = 'grass_medium_02', 'Diffuse', 'Alpha'
blade = [load(*G2, b) for b in [(.02, 0, .09, .98), (.33, .2, .43, .72), (.63, .16, .73, .85), (.86, .02, .98, .72)]]
fern = [load('fern_02', 'Diffuse', 'Alpha', b) for b in [(.08, .06, .27, .97), (.33, .02, .48, .78), (.7, .07, .87, .96)]]

def spray(leaves, twigs, per, ln, spread, seed, sq=1.0, core=0):
    global R; R = random.Random(seed); o = tile(); c = T / 2
    J = []
    for i in range(twigs):
        a = i / twigs * math.tau + R.uniform(-.25, .25); r = T * R.uniform(.24, .35); J.append((a, r))
    for i in range(core): put(o, R.choice(leaves), c + R.uniform(-60, 60), c + R.uniform(-60, 60), R.uniform(0, 360), ln * R.uniform(.8, 1.1), .5, sq)
    for a, r in J: twig(o, c, c, c + math.cos(a) * r, c + math.sin(a) * r, 5)
    L = []
    for a, r in J:
        for k in range(per):
            f = (k + .6) / per; L.append((f + R.uniform(-.1, .1), a, r, k))
    for f, a, r, k in sorted(L):
        deg = math.degrees(a) + 90 + (R.choice([-1, 1]) if k < per - 1 else 0) * R.uniform(30, spread); l = ln * R.uniform(.75, 1.1)
        put(o, R.choice(leaves), c + math.cos(a) * r * f, c + math.sin(a) * r * f, deg, l, .55 + .5 * min(1, max(0, f)) + R.uniform(-.08, .08), sq)
    return o
tiles = [spray(broad, 12, 8, 122, 75, 3, 1, 26), spray(heart, 11, 7, 100, 70, 4, 1, 24)]
o = tile(); R = random.Random(5)
for i in range(11): put(o, R.choice(fe), T / 2 + R.uniform(-20, 20), T / 2 + R.uniform(-20, 20), i * 360 / 11 + R.uniform(-10, 10), R.uniform(205, 245), R.uniform(.7, 1.1))
tiles.append(o); red = o.copy()
petal = [tint(broad[i], (1.05, .2, .1)) for i in (0, 3, 5)]
for i in range(26):
    a = R.uniform(0, math.tau); r = T * .4 * math.sqrt(R.random()); x, y = T / 2 + math.cos(a) * r, T / 2 + math.sin(a) * r; k = R.uniform(.8, 1.25)
    for p in range(5): put(red, R.choice(petal), x, y, p * 72 + a * 50, R.uniform(26, 36), k, 1.5)
tiles.append(red)
# fir: a drooping bough, stem at the bottom middle, tip at the top
o = tile(); R = random.Random(8); twig(o, 256, 505, 256, 120, 7, (84, 64, 46, 255))
for k in range(11):
    f = k / 10; y = 490 - f * 380
    for s in (-1, 1): put(o, R.choice(fir), 256, y, s * (62 - f * 22) + R.uniform(-7, 7), (235 - f * 105) * R.uniform(.9, 1.08), .62 + .4 * f)
put(o, fir[0], 256, 150, 0, 140, 1.05); tiles.append(o)
# grass tuft: roots along the bottom
o = tile(); R = random.Random(9)
gb = [blade[1], blade[2], blade[3]]
for k in range(130):
    x = 256 + R.gauss(0, 92); x = min(492, max(20, x)); back = k / 130
    put(o, R.choice(gb), x, 512, (x - 256) * .13 + R.uniform(-22, 22), R.uniform(150, 330) * (1.35 - .6 * back) * (1.15 - abs(x - 256) / 520), R.uniform(.8, 1.15) * (1.12 - .2 * back), R.uniform(.7, 1.05))
tiles.append(o)
# palm frond: the rib up the middle, long leaflets swept toward the tip
o = tile(); R = random.Random(10); pb = [blade[1], blade[2]]
for k in range(46):
    f = k / 45; y = 500 - f * 470; ln = 262 * math.sin((.14 + .8 * f) * math.pi) ** .7 * R.uniform(.92, 1.05)
    for s in (-1, 1): put(o, R.choice(pb), 256, y, s * (66 - f * 34 + R.uniform(-4, 4)), max(40, ln), R.uniform(.75, 1.1), 1.35)
twig(o, 256, 511, 256, 40, 8, (150, 150, 84, 255)); tiles.append(o)
# wild bush: ferns with small flowers
o = tile(); R = random.Random(12)
for k in range(15): put(o, R.choice(fern), 256 + R.uniform(-30, 30), 508, -72 + k * 144 / 14 + R.uniform(-6, 6), R.uniform(300, 470), R.uniform(.6, 1.1), 1.15)
for k in range(12): put(o, R.choice(heart), 256 + R.uniform(-130, 130), 500 - R.uniform(0, 90), R.uniform(-70, 70), R.uniform(70, 110), R.uniform(.55, .9))
tiles.append(o)

A = Image.new('RGBA', (T * 4, T * 2))
for i, t in enumerate(tiles):
    # an empty border (no bleeding into the next square), the colour spread under the empty parts, the average to mid grey
    m = Image.new('L', (T, T)); m.paste(255, (6, 6, T - 6, T if i in (4, 5, 6, 7) else T - 6)); a = ImageChops.multiply(t.getchannel('A'), m)
    rgb = Image.new('RGB', (T, T)); rgb.paste(t.convert('RGB'), mask=a)
    px = [p for p, q in zip(rgb.getdata(), a.getdata()) if q > 128]; mean = [sum(p[c] for p in px) / len(px) for c in range(3)]
    print(i, [round(v) for v in mean], f'{len(px) / T / T:.0%}')
    gm = leafy if i == 3 else mean   # (the flowers keep their red)
    if i == 2: leafy = mean
    rgb = Image.merge('RGB', [ch.point(lambda v, m=m_: min(255, round(v * 118 / m))) for ch, m_ in zip(rgb.split(), gm)])
    fill = rgb.copy(); fa = a.copy()
    for r in (2, 4, 8, 16, 32, 64):
        bl = Image.composite(fill, Image.new('RGB', (T, T)), fa).filter(ImageFilter.BoxBlur(r)); ba = fa.filter(ImageFilter.BoxBlur(r))
        bp = bl.load(); bq = ba.load(); fp = fill.load(); fq = fa.load()
        for y in range(T):
            for x in range(T):
                if fq[x, y] < 128 and bq[x, y] > 2: k = 255 / bq[x, y]; fp[x, y] = tuple(min(255, int(v * k)) for v in bp[x, y]); fq[x, y] = 255
    fill.putalpha(a); A.paste(fill, ((i % 4) * T, (i // 4) * T))
b = io.BytesIO(); A.save(b, 'WEBP', quality=72, method=6, exact=True, alpha_quality=60)
A.save(os.path.join(src, 'foliage.png'))
with open(os.path.join(os.path.dirname(__file__), '..', 'src', '3x-leafdata.js'), 'w') as f:
    f.write('/* ---------- leaf pictures (CC0, Poly Haven), made by tools/make-foliage.py: do not edit by hand ---------- */\n')
    f.write("const LEAF_DATA = 'data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
print(len(b.getvalue()) // 1024, 'KB')
