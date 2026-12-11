#!/usr/bin/env python3
"""Real terrain of Gia Lâm (Hà Nội) for the mainland west of the city -> src/1a-gialam.js

Data: Terrain Tiles (Mapzen/Tilezen terrarium PNG, open data on AWS: s3.amazonaws.com/elevation-tiles-prod),
mostly SRTM for Việt Nam. Zoom 13 (about 18 m a pixel). Gia Lâm is flat (5–11 m); what shows is the
Đuống river winding through it, its banks and the dykes along both sides.

The crop (lat 21.083..20.950, lon 105.92..106.0) is mirrored east-west, because in the game Gia Lâm lies
WEST of the city: the strait between them plays the Red River (Sông Hồng), and the Đuống leaves it towards
the west as it really leaves the Red River towards the east. The crop is squeezed into the game's plain
(x -3580..-660, y -700..6380; 1 unit = 10 cm), so distances are not to scale.

Output: one signed byte a grid point (the mainland's 40-unit terrain grid, LG in 1b-land.js), in game
units: negative = river bed / bank (water shows below -7), positive = dyke.

Usage: python3 tools/make-gialam.py [tile folder]   (needs numpy, Pillow; downloads the tiles with curl)
"""
import base64, math, os, subprocess, sys
import numpy as np
from PIL import Image

Z, TX0, TY0, NT = 13, 6504, 3604, 5
ROW0, ROW1, COL0, COL1 = 260, 1100, 560, 1046     # crop in the 5x5 tile mosaic
GX0, GX1, GY0, GY1, S = -3580, -660, -700, 6380, 40
LAND_X0, LAND_Y0 = -6300, -1500
FINE = 10

folder = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gialam-tiles'
os.makedirs(folder, exist_ok=True)
W = np.zeros((256 * NT, 256 * NT))
for i in range(NT):
    for j in range(NT):
        f = os.path.join(folder, f't_{TX0 + i}_{TY0 + j}.png')
        if not os.path.exists(f):
            subprocess.run(['curl', '-s', '-o', f, f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{TX0 + i}/{TY0 + j}.png'], check=True)
        a = np.asarray(Image.open(f).convert('RGB')).astype(float)
        W[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a[:, :, 0] * 256 + a[:, :, 1] + a[:, :, 2] / 256 - 32768
C = W[ROW0:ROW1, COL0:COL1][:, ::-1]               # mirrored east-west
CH, CW = C.shape

def blur(a, r):
    n = int(math.ceil(3 * r)); k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2); k /= k.sum()
    p = np.pad(a, n, mode="edge")
    p = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 0, p)
    return np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 1, p)

Cs = blur(C, 2)
# the ground falls gently towards the south, so the river is found as ground well below its
# surroundings (the smoothed height minus a wide average), not below one fixed height
Dt = blur(C, 3) - blur(C, 30)
# fine game grid (cell centres)
nx, ny = (GX1 - GX0) // FINE, (GY1 - GY0) // FINE
gx = GX0 + FINE * (np.arange(nx) + 0.5); gy = GY0 + FINE * (np.arange(ny) + 0.5)
cc = (gx - GX0) / (GX1 - GX0) * (CW - 1); rr = (gy - GY0) / (GY1 - GY0) * (CH - 1)
def bil(A, r, c):
    r0 = np.clip(np.floor(r).astype(int), 0, A.shape[0] - 2); c0 = np.clip(np.floor(c).astype(int), 0, A.shape[1] - 2)
    fr = (r - r0)[:, None]; fc = (c - c0)[None, :]
    a = A[np.ix_(r0, c0)]; b = A[np.ix_(r0, c0 + 1)]; c_ = A[np.ix_(r0 + 1, c0)]; d = A[np.ix_(r0 + 1, c0 + 1)]
    return (a * (1 - fc) + b * fc) * (1 - fr) + (c_ * (1 - fc) + d * fc) * fr
F = bil(Cs, rr, cc); DT = bil(Dt, rr, cc)

# water: low ground, the big connected pieces only (the river), not the speckle of low pixels
wet = blur((DT < -1.7).astype(float), 1.5) > 0.3        # close small pinches along the river
wet[int(2900 / FINE):, :] = False                       # the Đuống crosses the north third; south of it the low spots are noise
lab = np.zeros(wet.shape, int); sizes = [0]
for y0 in range(ny):
    for x0 in range(nx):
        if wet[y0, x0] and not lab[y0, x0]:
            n = len(sizes); stack = [(y0, x0)]; lab[y0, x0] = n; cnt = 0
            while stack:
                y, x = stack.pop(); cnt += 1
                for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= yy < ny and 0 <= xx < nx and wet[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n; stack.append((yy, xx))
            sizes.append(cnt)
keep = [k for k, n in enumerate(sizes) if n > 900]
water = np.isin(lab, keep)
Image.fromarray((water * 255).astype(np.uint8)).save(os.path.join(folder, 'water.png'))
# open the river a little (fills pinches) then smooth its edge
water = blur(water.astype(float), 2) > 0.3

def chamfer(mask):
    """distance (in fine cells) from every cell to the nearest cell where mask is True"""
    INF = 1e9; d = np.where(mask, 0.0, INF)
    a, b = 1.0, 1.4142
    for y in range(ny):
        row = d[y]
        if y > 0:
            up = d[y - 1]
            row[:] = np.minimum(row, up + a)
            row[1:] = np.minimum(row[1:], up[:-1] + b); row[:-1] = np.minimum(row[:-1], up[1:] + b)
        for x in range(1, nx): row[x] = min(row[x], row[x - 1] + a)
    for y in range(ny - 1, -1, -1):
        row = d[y]
        if y < ny - 1:
            dn = d[y + 1]
            row[:] = np.minimum(row, dn + a)
            row[1:] = np.minimum(row[1:], dn[:-1] + b); row[:-1] = np.minimum(row[:-1], dn[1:] + b)
        for x in range(nx - 2, -1, -1): row[x] = min(row[x], row[x + 1] + a)
    return d

dOut = chamfer(water) * FINE          # land: distance to the water
dIn = chamfer(~water) * FINE          # water: distance to the bank
d = np.where(water, -dIn, dOut)

# the cross-section: bed, muddy bank, a strip of flood meadow, the dyke, then flat fields
h = np.zeros_like(d)
h = np.where(d < 0, np.maximum(-19, -8.5 + d * 0.16), h)
bank = (d >= 0) & (d < 26); h = np.where(bank, -5.5 + 5.5 * (d / 26), h)
u = (d - 78) / 30; dyke = np.abs(u) < 1; h = np.where(dyke, 13 * (1 - u * u), h)
# a gentle swell of the real ground on the fields (old channels, raised villages), under a metre
far = d > 120
h = np.where(far, np.clip(DT * 0.5, -1.5, 2.5) * np.clip((d - 120) / 80, 0, 1), h)

# sample at the mainland terrain grid points
i0 = (GX0 - LAND_X0) // S; j0 = (GY0 - LAND_Y0) // S
NX = (GX1 - GX0) // S + 1; NY = (GY1 - GY0) // S + 1
out = np.zeros((NY, NX))
for j in range(NY):
    for i in range(NX):
        x = GX0 + i * S; y = GY0 + j * S
        fx = min(nx - 1, max(0, int((x - GX0) / FINE))); fy = min(ny - 1, max(0, int((y - GY0) / FINE)))
        out[j, i] = h[fy, fx]
q = np.clip(np.round(out), -127, 127).astype(np.int8)
b64 = base64.b64encode(q.tobytes()).decode()
js = f"""/* Gia Lâm (Hà Nội): real ground heights for the mainland plain, made by tools/make-gialam.py from
   Terrain Tiles (Mapzen/Tilezen terrarium, open data on AWS; mostly SRTM). Mirrored east-west and
   squeezed into the plain (see the tool). One signed byte a point of the 40-unit terrain grid LG,
   rows north to south: negative = the Đuống river bed and banks, positive = its dykes. */
const GLAM = {{ x0: {GX0}, y0: {GY0}, x1: {GX1}, y1: {GY1}, s: {S}, nx: {NX}, ny: {NY}, b64: '{b64}' }};
"""
open(os.path.join(os.path.dirname(__file__), '..', 'src', '1a-gialam.js'), 'w').write(js)
prev = np.clip((q.astype(float) + 20) / 40, 0, 1)
Image.fromarray((prev * 255).astype(np.uint8)).resize((NX * 4, NY * 4), Image.NEAREST).save(os.path.join(folder, 'preview.png'))
print('grid', NX, 'x', NY, 'water cells', int((q < -7).sum()), 'dyke', int((q > 4).sum()), 'bytes', len(b64))
