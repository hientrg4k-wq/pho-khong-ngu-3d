# Turns the CC0 photo textures from Poly Haven (polyhaven.com) into src/3g-texdata.js.
# Each albedo is shrunk to 512x512 and its average colour moved to mid grey (so the game's own
# colours still decide the tint and the photo only adds detail); each normal map to 256x256.
# Both are stored as WebP inside the JS file, so the game stays one self-contained HTML file.
#
#   python3 tools/make-textures.py <folder with the *_diff_1k.jpg and *_nor_gl_1k.jpg files>
import base64, io, os, sys
from PIL import Image, ImageStat

# same order as DET_MATS in src/3a-gl.js
NAMES = ['asphalt_02', 'concrete_pavers', 'grey_tiles', 'forrest_ground_01', 'dirt',
         'grey_plaster', 'concrete_floor_02', 'mossy_rock', 'clay_roof_tiles_02']
GREY = {'grey_plaster'}
src = sys.argv[1]

def webp(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

out = []
for n in NAMES:
    a = Image.open(os.path.join(src, n + '_diff_1k.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS)
    if n in GREY: a = a.convert('L').convert('RGB')   # the house colours decide the tint, not the photo's mould
    mean = ImageStat.Stat(a).mean
    a = Image.merge('RGB', [ch.point(lambda v, m=m: min(255, round(v * 128 / m))) for ch, m in zip(a.split(), mean)])
    nm = Image.open(os.path.join(src, n + '_nor_gl_1k.jpg')).convert('RGB').resize((256, 256), Image.LANCZOS)
    out.append((n, webp(a, 78), webp(nm, 80)))

with open(os.path.join(os.path.dirname(__file__), '..', 'src', '3g-texdata.js'), 'w') as f:
    f.write('/* ---------- photo textures (CC0, Poly Haven), made by tools/make-textures.py: do not edit by hand ---------- */\n')
    f.write('const DET_DATA = [\n')
    for n, a, nm in out:
        f.write(f"  {{ name: '{n}', a: '{a}', n: '{nm}' }},\n")
    f.write('];\n')
print(sum(len(a) + len(b) for _, a, b in out) // 1024, 'KB')
