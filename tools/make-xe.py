#!/usr/bin/env python3
"""Real-looking cars and motorbikes (Sketchfab, CC BY 4.0) -> src/3z-xedata.js

  PYTHONPATH=<numpy scipy pillow xatlas meshoptimizer embreex> python3 tools/make-xe.py <dir with <key>/m.glb> [key ...]

For every model: turn it to the game's axes (x forward, y up, z right; 10 units = 1 m), drop badges and brand
names, sort the triangles into parts (paint, trim, glass, front / rear lamps, wheels, steering wheel), take
triangles away where nobody sees it, give it a new UV layout and bake one picture for the whole vehicle:
colour, soft shadows in the corners (ambient occlusion), a fake sky on chrome. The picture's alpha says where the
paint is, so the garage can still repaint the car. A second, far model has colours only.
Each finished model is kept in <dir>/<key>/out.json; the last step writes them all into src/3z-xedata.js.
"""
import base64, io, json, math, os, re, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import ctypes
from meshoptimizer._loader import lib as MO
import xatlas
from scipy.ndimage import uniform_filter
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = sys.argv[1]
# ---------- glTF ----------
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def l2s(c): c = np.clip(np.asarray(c, float), 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)

class GLB:
    def __init__(self, fn, key=''):
        self.key = key
        b = open(fn, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; self.j = json.loads(b[20:20 + n]); o = 20 + n
        bl = struct.unpack('<I', b[o:o + 4])[0]; self.bin = b[o + 8:o + 8 + bl]; self.im = {}
        nd = self.j['nodes']; self.par = [-1] * len(nd); self.W = {}
        for i, q in enumerate(nd):
            for c in q.get('children', []): self.par[c] = i
    def world(self, i):
        if i in self.W: return self.W[i]
        q = self.j['nodes'][i]
        if 'matrix' in q: L = np.array(q['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = q.get('rotation', [0, 0, 0, 1]); L = np.eye(4)
            L[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(q.get('scale', [1, 1, 1]))
            L[:3, 3] = q.get('translation', [0, 0, 0])
        self.W[i] = L if self.par[i] < 0 else self.world(self.par[i]) @ L
        return self.W[i]
    def acc(self, i):
        a = self.j['accessors'][i]; bv = self.j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); nc = NC[a['type']]; n = a['count']
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0) or nc * dt.itemsize
        if st == nc * dt.itemsize: r = np.frombuffer(self.bin, dt, n * nc, o).reshape(n, nc)
        else:
            raw = np.frombuffer(self.bin, np.uint8, st * (n - 1) + nc * dt.itemsize, o); ix = (np.arange(n)[:, None] * st + np.arange(nc * dt.itemsize)[None]).ravel(); r = np.frombuffer(raw[ix].tobytes(), dt).reshape(n, nc)
        return r.astype(np.float32) / np.iinfo(dt).max if a.get('normalized') else r
    def tex(self, ti):
        """mip chain of a texture, float 0..1 rgba"""
        if ti is None: return None
        if ti in self.im: return self.im[ti]
        T = self.j['textures'][ti]; s = T.get('source'); im = self.j['images'][s]; bv = self.j['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0)
        I = Image.open(io.BytesIO(self.bin[o:o + bv['byteLength']])).convert('RGBA')
        L = [e for e in TEDIT.get(self.key, []) if e[0] == ti]
        if L: I = tedit(I, L)
        if max(I.size) > 4096: I = I.resize((I.width // 2, I.height // 2), Image.LANCZOS)
        ch = [I]
        while min(ch[-1].size) > 4: ch.append(ch[-1].resize((ch[-1].width // 2, ch[-1].height // 2), Image.BOX))
        self.im[ti] = [np.asarray(c, np.float32) / 255 for c in ch]; return self.im[ti]

def sample(chain, uv, lod):
    lod = int(np.clip(round(lod), 0, len(chain) - 1)); T = chain[lod]; h, w = T.shape[:2]
    x = uv[:, 0] * w - 0.5; y = uv[:, 1] * h - 0.5; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    g = lambda a, b: T[b % h, a % w]
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy

# ---------- the models ----------
# fwd: the source axis that points forward. L: length in game units. The regular expressions look at "material|mesh".
# paint: the material that takes the vehicle's colour ('*' = all of it, 'near:r,g,b,d' = only pixels near this colour, 'pale:v' = light grey ones)
UCB = dict(glass='Transperent', drop='badges|Badges', lf='Headlights_UCB_Lights_and_Glass_0', lr='Brakelights|Backlights|Reverse', wheel='Wheels?(Stock|Lifted|Sport)', steer='Steering_Wheel|_SW_', paint='odymat', pm='*', inner='nterior')
def U(**k): d = dict(UCB); d.update(k); return d
CFG = {
  'c01': U(n='sedan_ki', fwd='+x', L=44, tri=11000, base='sedan'),
  'c02': U(n='hatch_ac', fwd='+x', L=38.6, tri=11000, base='hatch'),
  'c12': U(n='hatch_mi', fwd='+x', L=33, tri=12500, base='hatch', white='Roof'),
  'c07': U(n='pickup_lb', fwd='+x', L=49, tri=14000, base='pickup'),
  'c08': U(n='police_su', fwd='+x', L=46, tri=12500, base='police', drop='badges|Badges|Lightbar', pm='none'),
  'c09': U(n='truck_lc', fwd='+x', L=61, tri=11500, base='truck'),
  'c11': U(n='van_amb', fwd='+x', L=54, tri=12500, base='van', pm='none'),
  'c13': U(n='sport_r35', fwd='+x', L=45, tri=11500, base='sport'),
  'c14': U(n='sport_f8', fwd='+x', L=44.8, tri=11500, base='sport', lf='Headlights_Secondary_UCB_Lights_and_Glass_0'),
  'c15': U(n='sport_sv', fwd='+x', L=44.6, tri=11500, base='sport'),
  'c17': U(n='sport_gt', fwd='+x', L=46.5, tri=11000, base='sport', paint=r'^Exterminator00_Body(\||$)'),
  'c18': U(n='sport', fwd='+x', L=44.2, tri=11000, base='sport'),
  'c19': U(n='sedan', fwd='+x', L=43.6, tri=10500, base='sedan'),
  'c20': U(n='sedan_rs', fwd='+x', L=44.4, tri=11500, base='sedan', drop='badges|Badges|TrimStock'),
  'c21': U(n='sedan_lux', fwd='+x', L=48.2, tri=11500, base='sedan'),
  'c22': U(n='suv', fwd='+x', L=43.4, tri=11000, base='suv'),
  'c24': U(n='pickup', fwd='+x', L=48, tri=12000, base='pickup'),
  'c16': dict(n='sport_hy', fwd='-z', L=42.5, tri=14000, base='sport', paint='Cheetah_Body', pm='*', glass=r'^Cheetah_Glass\|', lr='Glass_Red', wheel='Wh_', drop='Shadow', inner='Interior'),
  'c23': dict(n='suv_lx', fwd='+z', L=48.2, tri=9000, base='suv', paint=r'^Body(\||$)', pm='near:0.62,0.0,0.0,0.6,0.55', glass=r'^Glass\|', wheel='Wheel_', drop='Shadow', inner='Interior', lf='', lr=''),
  'c03': dict(n='mpv_gd', fwd='-z', L=42.5, tri=10500, base='sedan', paint=r'Warna', pm='*', glass=r'Kaca|KACA_2', lf='lampu', lr=r'Material\.001|Material\.004', wheel=r'Ban|VLEG', drop='shadow', base_col=(0.5, 0.5, 0.5)),
  'c04': dict(n='taxi_gd', fwd='-z', L=42.5, tri=10500, base='taxi', paint=r'Warna', pm='*', glass=r'Kaca|KACA_2', lf='lampu', lr=r'Material\.001|Material\.004', wheel=r'Ban|VLEG', drop='shadow'),
  'c05': dict(n='sport_az', fwd='+z', L=45.5, tri=15000, base='sport', paint='Azura_Body', pm='*', glass=r'^Azura_Glass\|', lr='Glass_Red', wheel='WH_', drop='Shadow', inner='Interior'),
  'c06': dict(n='sport_v12', fwd='-z', L=47, tri=17000, base='sport', paint='car_body', pm='dark', glass='car_glass', drop='car_shadow|clearcoat', wheel='car_wheel_'),
  'c10': dict(n='bus_ph', fwd='+x', L=92, W=26.5, tri=26000, base='bus', paint=r'^standard21\|', pm='*', glass=r'^glass\|', wheel=r'^material(_4)?\|', lf='', lr='', steer='', drop=''),
  'm01': dict(n='moto_su', fwd='-z', L=19.6, tri=9000, wheel='wheel_', paint='chassis.002', pm='none', drop=''),
  'm02': dict(n='moto_ga', fwd='pca', L=20.3, tri=13000, paint='material_0', pm='none', drop='', roll=(7.6, -1.95, 1.5), stand=(-3.3, -1.1, 1.75, 'tri')),
  'm03': dict(n='moto_co', fwd='+z', L=17.6, tri=15000, paint='Main_Body', pm='near:0.35,0.72,0.78,0.3', wheel='comp', drop='Sticker'),
  'm04': dict(n='moto_ve', fwd='+z', L=18.6, tri=3600, paint='Vespa', pm='near:0.6,0.08,0.08,0.45', wheel='comp', drop='Socle', stand=(0.8, 2.5, 3.4), steer0=dict(rake=22.5, ang=-32.6, at=(5.995, 2.02, -0.6), boxes=[(4.4, 10, -1, 5.6), (0, 5.6, 9.7, 15, -0.65)])),
  'm05': dict(n='moto_di', fwd='+z', L=19.1, tri=16000, paint='Base', pm='pale:0.6', wheel='Wheel', drop=''),
  'm06': dict(n='moto_ct', fwd='+z', pitch=-4.1, L=20.2, tri=16000, paint='material', pm='near:0.2,0.25,0.75,0.4', wheel='comp', drop='ground', stand=(-1.75, -0.2, 2.35, 'tri')),
  'm07': dict(n='moto_cf', fwd='+x', L=21.5, tri=16000, paint='Material', pm='near:0.8,0.66,0.2,0.4', wheel='comp', drop=''),
  'm08': dict(n='moto_ph', fwd='+z', L=21.6, tri=19000, paint='plastic', pm='none', wheel='comp', drop='', glass='GLASS'),
  'm09': dict(n='moto_pk', fwd='-z', L=20.6, tri=19000, paint='negrobrillante', pm='none', wheel='comp', drop=''),
  'm10': dict(n='moto_ma', fwd='-z', L=22.6, tri=20000, paint='LPoly', pm='pale:0.62', wheel='comp', drop='', screen=1),
  'm11': dict(n='moto_yz', fwd='-z', L=20.4, tri=15000, paint=r'plastico_negro\.001', pm='*', wheel='comp', drop='', glass='vidrio', cut=[(r'^aluminio_blanco\|', 3.6, 5.3, 5.7, 6.6, 0.6)], recol={'ALUMINIO_negro': (0.1, 0.1, 0.105)}),
  'm14': dict(n='moto_sb', fwd='-z', L=20.4, tri=16000, paint='Fairing_Material|Fuel_Tank|Front_Mud|Rear_Mud', pm='near:0.85,0.8,0.05,0.5', wheel='comp', drop='', glass='Glass_Material', recol={'Wheel_Mateial|Rim_Material': (0.13, 0.13, 0.14), 'Engine_Material': (0.2, 0.2, 0.21)}),
  'nt1': dict(n='noithat', fwd='+z', L=43.4, tri=46000, tex=2048, keep='interior|dashboard|furniture|steering', drop=r'invisible|zzz', steer='steering', paint='', pm='none', glass=''),
}
# paint over texts and badges in the source pictures: [texture, x0, y0, x1, y1 (in 1024ths), fill colour or None = colour beside it, text, text colour, turn]
# turn: 'v' upside down, 'h' mirrored, 'r' mirrored and turned a quarter
RED, GR, NAVY, BLUE, WH = (204, 0, 0), (212, 212, 212), (16, 42, 110), (20, 40, 150), (255, 255, 255)
TEDIT = {
  'c08': [[1, 'navy'], [1, 400, 328, 531, 396, WH, 'CÔNG AN', NAVY, 'v'], [1, 744, 428, 806, 460, NAVY, '113', WH, 'v'], [1, 402, 926, 531, 992, WH, 'CÔNG AN', NAVY, 'h'], [1, 748, 862, 808, 894, NAVY, '113', WH, 'h']],
  'c11': [[6, 363, 200, 416, 238, GR], [6, 172, 390, 206, 419, GR], [6, 187, 429, 217, 450, RED], [6, 400, 428, 572, 454, RED, 'CẤP CỨU 115', WH, 'v'], [6, 688, 429, 734, 457, RED, '115', WH, 'v'], [6, 682, 390, 735, 419, GR], [6, 632, 465, 726, 483, GR, 'CẤP CỨU', BLUE, 'v'],
    [6, 654, 484, 707, 538, GR, '+', BLUE, 'v'], [6, 654, 790, 707, 845, GR, '+', BLUE, 'h'], [6, 880, 558, 908, 586, RED, '+', WH, 'v'], [6, 632, 846, 726, 864, GR, 'CẤP CỨU', BLUE, 'h'], [6, 688, 874, 734, 901, RED, '115', WH, 'h'], [6, 682, 908, 735, 936, GR], [6, 670, 944, 712, 970, GR], [6, 187, 882, 217, 903, RED], [6, 394, 878, 572, 902, RED, 'CẤP CỨU 115', WH, 'h'], [6, 172, 912, 206, 942, GR],
    [6, 98, 580, 128, 752, RED, 'CẤP CỨU', WH, 'r'], [6, 880, 696, 908, 764, RED], [6, 919, 554, 972, 604, GR], [6, 934, 660, 956, 766, GR], [6, 958, 702, 996, 764, GR]],
  'c06': [[3, 150, 150, 240, 242, (235, 235, 232)], [3, 38, 138, 72, 205, (10, 10, 10)]],
  'c10': [[0, 425, 130, 925, 575, (0, 0, 0), 'XE BUÝT', WH, 'v']],
  'm05': [[7, 460, 290, 525, 326, None]],
  'm09': [[0, 905, 218, 975, 254, None], [0, 845, 278, 880, 345, None], [0, 106, 402, 150, 445, None], [0, 680, 440, 725, 484, None]],
  'm08': [[6, 'red'], [3, 0, 955, 66, 1010, None]],
  'm01': [[1, 690, 18, 845, 72, None], [4, 420, 884, 526, 928, None], [4, 340, 585, 610, 730, (225, 225, 222)], [0, 690, 490, 760, 565, None]],
  'm02': [[0, 464, 738, 524, 862, None]],
}
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def tedit(I, L):
    k = I.width / 1024; kh = I.height / 1024
    for e in L:
        if e[1] == 'navy':   # the black of the patrol car becomes navy blue (not in the corner with the bare metal)
            a = np.asarray(I).copy(); m = a[..., :3].max(2) < 26; m[:int(300 * kh), int(560 * k):] = False; a[m, :3] = NAVY; I = Image.fromarray(a); continue
        if e[1] == 'red':
            a = np.asarray(I).copy(); m = a[..., :3].min(2) > 105; a[m, :3] = (215, 40, 38); I = Image.fromarray(a); continue
        x0, y0, x1, y1 = int(e[1] * k), int(e[2] * kh), int(e[3] * k), int(e[4] * kh); w, h = x1 - x0, y1 - y0; f = e[5]
        if f is None: a = np.asarray(I)[y0:y1, x0:x1, :3]; ed = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); f = tuple(int(v) for v in np.median(ed, axis=0))
        t = Image.new('RGBA', (w, h) if len(e) < 9 or e[8] != 'r' else (h, w), f + (255,))
        if len(e) > 6:
            B = t.resize((t.width * 4, t.height * 4)); d = ImageDraw.Draw(B)
            if e[6] == '+': q = B.width; r = q * 0.13; d.rounded_rectangle([q * .1, B.height * .1, q * .9, B.height * .9], q * .16, fill=e[7]); c = f; d.rectangle([q / 2 - r / 1.6, B.height * .24, q / 2 + r / 1.6, B.height * .76], fill=c); d.rectangle([q * .24, B.height / 2 - r / 1.6, q * .76, B.height / 2 + r / 1.6], fill=c)
            else:
                z = B.height
                while z > 6:
                    F = ImageFont.truetype(FONT, z); b = d.textbbox((0, 0), e[6], font=F)
                    if b[2] - b[0] < B.width * .94 and b[3] - b[1] < B.height * .82: break
                    z -= 2
                d.text(((B.width - b[2] - b[0]) / 2, (B.height - b[3] - b[1]) / 2), e[6], font=F, fill=e[7])
            t = B.resize(t.size, Image.LANCZOS); o = e[8]
            if o == 'v': t = t.transpose(Image.FLIP_TOP_BOTTOM)
            elif o == 'h': t = t.transpose(Image.FLIP_LEFT_RIGHT)
            elif o == 'r': t = t.transpose(Image.ROTATE_270)
        I.paste(t, (x0, y0))
    return I
AX = {'+x': np.eye(3), '+z': np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float), '-z': np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], float), '-x': np.diag([-1., 1, -1])}

def weld(P, tol):
    q = np.round(P / tol).astype(np.int64); _, inv = np.unique(q, axis=0, return_inverse=True); return inv.ravel()

def comps(P, I, tol):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    w = weld(P, tol); F = w[I]; n = w.max() + 1; r = np.concatenate([F[:, 0], F[:, 1]]); c = np.concatenate([F[:, 1], F[:, 2]])
    return connected_components(coo_matrix((np.ones(len(r)), (r, c)), (n, n)), directed=False)[1][F[:, 0]]

class Soup:
    """triangles with their corners: P (n,3,3) N (n,3,3) UV (n,3,2) M (n) material, K (n) mesh name index"""
    def __init__(s, **k): s.__dict__.update(k)
    def pick(s, m): return Soup(P=s.P[m], N=s.N[m], UV=s.UV[m], M=s.M[m], K=s.K[m])
    def __len__(s): return len(s.P)
def cat(L): L = [x for x in L if len(x)]; return Soup(**{k: np.concatenate([getattr(x, k) for x in L]) for k in ('P', 'N', 'UV', 'M', 'K')})

def load(key, c):
    g = GLB(f'{SRC}/{key}/m.glb', key); j = g.j; mats = j['materials']; P, N, T, M, K, names = [], [], [], [], [], []
    for ni, nd in enumerate(j['nodes']):
        if 'mesh' not in nd: continue
        W = g.world(ni); me = j['meshes'][nd['mesh']]; R = np.linalg.inv(W[:3, :3]).T
        for p in me['primitives']:
            if p.get('mode', 4) != 4: continue
            mi = p.get('material', 0); nm = mats[mi].get('name', '') + '|' + (nd.get('name') or '') + '|' + me.get('name', '')
            if c.get('drop') and re.search(c['drop'], nm): continue
            if c.get('keep') and not re.search(c['keep'], nm): continue
            A = p['attributes']; v = g.acc(A['POSITION']).astype(float); idx = g.acc(p['indices']).ravel().astype(int) if 'indices' in p else np.arange(len(v))
            idx = idx[:len(idx) // 3 * 3].reshape(-1, 3)
            pw = v @ W[:3, :3].T + W[:3, 3]; n = g.acc(A['NORMAL']).astype(float) @ R.T if 'NORMAL' in A else None
            if np.linalg.det(W[:3, :3]) < 0: idx = idx[:, ::-1]
            if n is None: f = pw[idx]; fn = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]); n3 = np.repeat(fn[:, None], 3, 1)
            else: n3 = n[idx]
            n3 = n3 / np.maximum(np.linalg.norm(n3, axis=2, keepdims=True), 1e-9)
            uv = g.acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(v), 2))
            P.append(pw[idx]); N.append(n3); T.append(uv[idx]); M.append(np.full(len(idx), mi)); K.append(np.full(len(idx), len(names))); names.append(nm)
    s = Soup(P=np.concatenate(P), N=np.concatenate(N), UV=np.concatenate(T), M=np.concatenate(M), K=np.concatenate(K)); s.names = names
    # axes and size
    f = c['fwd']
    if f == 'pca':
        q = s.P.reshape(-1, 3); a = q[:, [0, 2]] - q[:, [0, 2]].mean(0); w, V = np.linalg.eigh(a.T @ a); d = V[:, 1]; d = d if d[0] < 0 else -d   # this bike looks to -x
        R = np.array([[d[0], 0, d[1]], [0, 1, 0], [-d[1], 0, d[0]]])
    else: R = AX[f]
    if c.get('pitch'): t = math.radians(c['pitch']); R = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]]) @ R
    s.P = s.P @ R.T; s.N = s.N @ R.T; q = s.P.reshape(-1, 3); mn, mx = q.min(0), q.max(0)
    if key == 'nt1': k = np.array([10.0] * 3); o = np.zeros(3)
    else:
        k = np.array([c['L'] / (mx[0] - mn[0])] * 3); o = np.array([(mn[0] + mx[0]) / 2, mn[1], 0 if abs(mn[2] + mx[2]) < 0.3 * (mx[2] - mn[2]) and key[0] == 'c' else (mn[2] + mx[2]) / 2])
        if 'W' in c: k[1] = k[2] = c['W'] / (mx[2] - mn[2])
    s.P = (s.P - o) * k; s.scale = k
    if 'roll' in c or 'stand' in c or 'steer0' in c:   # a parked bike made ready to ride: upright, wheels straight, the stand gone
        if 'roll' in c:   # [roll, pitch in degrees, how far the middle of the bike is off to the side]
            r, p, dz = c['roll']; t = math.radians(r); a = np.array([[1, 0, 0], [0, math.cos(t), -math.sin(t)], [0, math.sin(t), math.cos(t)]]); t = math.radians(p); a = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]]) @ a
            s.P = s.P @ a.T; s.N = s.N @ a.T; s.P[..., 1] -= s.P[..., 1].min(); s.P[..., 2] -= dz
        co = comps(s.P.reshape(-1, 3), np.arange(len(s) * 3).reshape(-1, 3), 0.02); nc = co.max() + 1; lo = np.full((nc, 3), 1e9); hi = -lo
        for a in range(3): np.minimum.at(lo[:, a], np.repeat(co, 3), s.P.reshape(-1, 3)[:, a]); np.maximum.at(hi[:, a], np.repeat(co, 3), s.P.reshape(-1, 3)[:, a])
        if 'steer0' in c:   # {rake, angle, a point of the steering axis, boxes [x0, x1, y0, y1, (then moved sideways)] around the middles of the parts that turn}
            q = c['steer0']; r = math.radians(q['rake']); A = np.array([-math.sin(r), math.cos(r), 0]); t = math.radians(q['ang']); X = np.array([[0, -A[2], A[1]], [A[2], 0, -A[0]], [-A[1], A[0], 0]]); R1 = np.eye(3) + math.sin(t) * X + (1 - math.cos(t)) * X @ X; m = (lo + hi) / 2; f = np.zeros(nc, bool); off = np.zeros(nc)
            for x0, x1, y0, y1, *dz in q['boxes']: b = (m[:, 0] > x0) & (m[:, 0] < x1) & (m[:, 1] > y0) & (m[:, 1] < y1); f |= b; off[b] = dz[0] if dz else 0
            f = f[co]; O = np.array(q['at']); s.P[f] = (s.P[f] - O) @ R1.T + O; s.N[f] = s.N[f] @ R1.T; s.P[..., 2] += (off[co] - O[2])[:, None]; print('   turned', int(f.sum()))
        if 'stand' in c:
            x0, x1, y1 = c['stand'][:3]; whole = len(c['stand']) < 4; q = s.P.mean(1); bad = ((lo[:, 0] > x0) & (hi[:, 0] < x1) & (hi[:, 1] < y1))[co] if whole else (q[:, 0] > x0) & (q[:, 0] < x1) & (q[:, 1] < y1); print('   stand', int(bad.sum())); s2 = s.pick(~bad); s2.names = s.names; s2.scale = k; s = s2
        s.P[..., 1] -= s.P[..., 1].min()
    for r, x0, x1, y0, y1, e in c.get('cut', []):   # a maker's lettering, cut out of the body: small triangles of one material in a box
        q = s.P.mean(1); l = np.linalg.norm(s.P - np.roll(s.P, 1, 1), axis=2).max(1); bad = np.array([bool(re.search(r, names[i])) for i in s.K]) & (q[:, 0] > x0) & (q[:, 0] < x1) & (q[:, 1] > y0) & (q[:, 1] < y1) & (l < e); print('   cut', int(bad.sum()))
        s2 = s.pick(~bad); s2.names = s.names; s2.scale = k; s = s2
    if key == 'nt1':   # no maker's badge on the wheel, no printed needles (the game turns its own)
        c0 = s.P.mean(1); mm = np.array([mats[m].get('name', '') for m in s.M]); bad = (mm == 'main_paint') & (np.abs(c0[:, 1] - 8.47) < 0.3) & (np.abs(c0[:, 2] + 3.59) < 0.42) & (c0[:, 0] < 5.4); sc0 = s.scale
        nb = np.nonzero((np.abs(c0[:, 0] - 8.17) < 0.1) & (np.abs(c0[:, 1] - 8.85) < 0.6) & (c0[:, 2] > -5.2) & (c0[:, 2] < -2))[0]; q = s.pick(nb); co = comps(q.P.reshape(-1, 3), np.arange(len(q) * 3).reshape(-1, 3), 0.01)
        for i in np.unique(co):
            if (mm[nb[co == i]] == 'Material.016').any(): bad[nb[co == i]] = True
        s2 = s.pick(~bad); s2.names = s.names; s2.scale = sc0; s = s2
    return g, s

def rx(r, names, K): return np.array([bool(r and re.search(r, n)) for n in names])[K] if r else np.zeros(len(K), bool)

_sz, _pf, _pu = ctypes.c_size_t, ctypes.POINTER(ctypes.c_float), ctypes.POINTER(ctypes.c_uint)
MO.meshopt_simplifyWithAttributes.argtypes = [_pu, _pu, _sz, _pf, _sz, _sz, _pf, _sz, _pf, _sz, ctypes.c_void_p, _sz, ctypes.c_float, ctypes.c_uint, _pf]
MO.meshopt_simplifyWithAttributes.restype = _sz
def mo_simplify(I, V, A, w, target, err, opt=0):
    D = np.zeros(len(I), np.uint32); w = np.asarray(w, np.float32)
    n = MO.meshopt_simplifyWithAttributes(D.ctypes.data_as(_pu), I.ctypes.data_as(_pu), len(I), V.ctypes.data_as(_pf), len(V), 12, A.ctypes.data_as(_pf), A.shape[1] * 4, w.ctypes.data_as(_pf), len(w), None, target, err, opt, None)
    return D[:n].copy()

MO.meshopt_simplifySloppy.argtypes = [_pu, _pu, _sz, _pf, _sz, _sz, _sz, ctypes.c_float, _pf]
MO.meshopt_simplifySloppy.restype = _sz
def simplify(s, target, err=0.02, sloppy=False):
    if len(s) <= target: return s
    P = s.P.reshape(-1, 3).astype(np.float32); at = np.concatenate([s.N.reshape(-1, 3), s.UV.reshape(-1, 2) * 2], 1).astype(np.float32)
    key = np.concatenate([np.round(P * 200), np.round(s.N.reshape(-1, 3) * 40), np.round(s.UV.reshape(-1, 2) * 4096), np.repeat(s.M, 3)[:, None]], 1).astype(np.int64)
    _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    V = np.ascontiguousarray(P[f]); A = np.ascontiguousarray(at[f]); I = inv.astype(np.uint32)
    ok = (I[0::3] != I[1::3]) & (I[1::3] != I[2::3]) & (I[0::3] != I[2::3]); I = I.reshape(-1, 3)[ok].ravel()
    best = I
    for e in (err * 0.2, err * 0.5, err, err * 2.5, err * 6):
        best = mo_simplify(I, V, A, [0.25, 0.25, 0.25, 0.4, 0.4], target * 3, e)
        if len(best) <= target * 3.15: break
    if sloppy and len(best) > target * 4.5:
        D = np.zeros(len(I), np.uint32); n = MO.meshopt_simplifySloppy(D.ctypes.data_as(_pu), I.ctypes.data_as(_pu), len(I), V.ctypes.data_as(_pf), len(V), 12, target * 3, 1.0, None); best = D[:n].copy()
    m = np.repeat(s.M, 3)[f]; kk = np.repeat(s.K, 3)[f]; F = best.reshape(-1, 3)
    return Soup(P=P[f][F].astype(float), N=s.N.reshape(-1, 3)[f][F], UV=s.UV.reshape(-1, 2)[f][F], M=m[F[:, 0]], K=kk[F[:, 0]])

def ao_scene(P):
    sc = rtcs.EmbreeScene(); TriangleMesh(sc, np.ascontiguousarray(P.reshape(-1, 3).astype(np.float32)), np.arange(len(P) * 3, dtype=np.int32).reshape(-1, 3)); return sc
RNG = np.random.default_rng(5)
def ao(sc, X, N, reach, n=40):
    """how open each point is (0 = closed in, 1 = free), hemisphere rays"""
    u = RNG.random((n, 2)); r = np.sqrt(u[:, 0]); ph = u[:, 1] * 2 * math.pi; H = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - u[:, 0])], 1)
    a = np.where(np.abs(N[:, :1]) > 0.8, np.array([[0., 1, 0]]), np.array([[1., 0, 0]])); T = np.cross(N, a); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); B = np.cross(N, T); hit = np.zeros(len(X))
    for h in H:
        D = T * h[0] + B * h[1] + N * h[2]; t = sc.run((X + N * 0.1).astype(np.float32), D.astype(np.float32), query='DISTANCE'); hit += np.clip(1 - t / reach, 0, 1) ** 0.5 * (t < reach)
    return 1 - hit / n

def matinfo(m):
    p = m.get('pbrMetallicRoughness', {}); sg = m.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness')
    if sg: return dict(f=sg.get('diffuseFactor', [1, 1, 1, 1]), t=sg.get('diffuseTexture', {}), mr={}, met=0.0, r=0.4)
    return dict(f=p.get('baseColorFactor', [1, 1, 1, 1]), t=p.get('baseColorTexture', {}), mr=p.get('metallicRoughnessTexture', {}), met=p.get('metallicFactor', 1.0), r=p.get('roughnessFactor', 1.0))

def shade(g, c, mi, uv, lod, nrm, mask_on):
    """colour (sRGB) and paint mask of points on a material"""
    m = g.j['materials'][mi]; I = matinfo(m); n = len(uv); col = np.ones((n, 3)) * l2s(np.array(I['f'][:3]))
    if 'index' in I['t']:
        x = I['t'].get('extensions', {}).get('KHR_texture_transform', {}); q = uv * np.array(x.get('scale', [1, 1])) + np.array(x.get('offset', [0, 0])); t = sample(g.tex(I['t']['index']), q, lod); col = col * t[:, :3]
        if 'Numberplates' in m.get('name', ''):
            v = q[:, 1] % 1; dark = ((v > 0.25) & (v < 0.5)) | ((v > 0.74) & (q[:, 0] % 1 > 0.5)); bg = np.where(dark[:, None], 0.06, 0.88); a = t[:, 3:4] * (v > 0.25)[:, None]; col = col * a + bg * (1 - a)
    for r, v in c.get('recol', {}).items():   # another colour for a material, its light and dark kept
        if re.search(r, m.get('name', '')): l = col @ np.array([.3, .59, .11]); col = np.array(v)[None] * np.clip(l / max(float(l.mean()), 0.01), 0.6, 1.4)[:, None]
    met = np.full(n, I['met']); rgh = np.full(n, I['r'])
    if 'index' in I['mr']: t = sample(g.tex(I['mr']['index']), uv, lod); met = met * t[:, 2]; rgh = rgh * t[:, 1]
    pm = c.get('pm', 'none'); mask = np.zeros(n); name = m.get('name', '')
    if mask_on and pm != 'none':
        if pm == '*': mask[:] = 1; ref = np.maximum(l2s(np.array(I['f'][:3])), 0.02)
        elif pm.startswith('near'):
            r, gg, b, d, *ge = map(float, pm[5:].split(',')); ref = np.array([r, gg, b]); v = np.maximum(col.max(1, keepdims=True), 0.05); mask = np.clip(1.6 - np.linalg.norm(col / v - ref / ref.max(), axis=1) / d * 1.6, 0, 1) * np.clip((col.max(1) - 0.16) * 8, 0, 1)
        elif pm == 'dark': mask = np.clip((0.045 - col.max(1)) * 60, 0, 1); ref = np.array([1.] * 3); col = np.where(mask[:, None] > 0, col * (1 - mask[:, None]) + mask[:, None] * 0.98, col)
        else:
            v0 = float(pm[5:]); lo = col.min(1); hi = col.max(1); mask = np.clip(1.5 - (hi - lo) / 0.12, 0, 1) * np.clip((lo - v0 * 0.72) / (v0 * 0.18), 0, 1); ref = np.array([v0 * 1.18] * 3)
        L = np.clip((col @ np.array([.3, .59, .11])) / max(float(np.dot(ref, [.3, .59, .11])), 0.02), 0, 1.06)
        if pm == '*' and 'index' not in I['t']: L[:] = 1.0
        if pm.startswith('near') and ge: L = L ** ge[0]   # a flatter paint: less of the light painted into the picture
        col = col * (1 - mask[:, None]) + np.stack([L] * 3, 1) * mask[:, None]
    # bare metal in a flat-lit game: a little sky above, dark ground below
    k = np.clip((met - 0.55) * 3, 0, 1) * np.clip(1.15 - rgh, 0, 1) * (1 - mask); ny = nrm[:, 1]; env = 0.34 + 0.62 * np.clip((ny + 0.25) * 1.3, 0, 1) - 0.2 * np.exp(-(ny / 0.12) ** 2)
    return np.clip(col * (1 - k[:, None] * (1 - env[:, None])), 0, 1), mask

def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def pack(V, N, C4, I):
    mx = float(np.abs(V).max()); k = 32000 / mx; n = len(V); b = np.zeros(n, dtype=[('p', '<i2', 3), ('n', 'i1', 4), ('c', '<u2', 2)] if C4.shape[1] == 2 else [('p', '<i2', 3), ('n', 'i1', 4), ('c', 'u1', 4)])
    # every face turned the way its normals point (the game shades the back of a panel as lining)
    I = np.asarray(I).reshape(-1, 3).copy(); fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); sw = (fn * (N[I[:, 0]] + N[I[:, 1]] + N[I[:, 2]])).sum(1) < 0; I[sw] = I[sw][:, ::-1]
    b['p'] = np.round(V * k); b['n'][:, :3] = np.round(np.clip(N, -1, 1) * 127); b['c'] = np.round(np.clip(C4, 0, 1) * (65535 if C4.shape[1] == 2 else 255)); I = np.asarray(I)
    return dict(k=1 / k, v=b64(b), i=b64(I.astype('<u2' if n < 65536 else '<u4').ravel()), n=n, w=2 if n < 65536 else 4)

def run(key):
    c = CFG[key]; g, s = load(key, c); names = s.names; K = s.K; one = key[0] == 'm'
    sel = {}; used = np.zeros(len(s), bool)
    def take(n, m): nonlocal used; m = m & ~used; sel[n] = m; used |= m
    # wheels
    R = []; C = s.P.mean(1)
    if c.get('wheel') == 'comp' :
        co = comps(s.P.reshape(-1, 3), np.arange(len(s) * 3).reshape(-1, 3), 0.01); ln = s.P.reshape(-1, 3)[:, 0]; wm = np.zeros(len(s), bool); nc = co.max() + 1; lo = np.full((nc, 3), 1e9); hi = -lo
        for a in range(3): np.minimum.at(lo[:, a], np.repeat(co, 3), s.P.reshape(-1, 3)[:, a]); np.maximum.at(hi[:, a], np.repeat(co, 3), s.P.reshape(-1, 3)[:, a])
        d = hi - lo; cand = [i for i in range(nc) if lo[i, 1] < 0.4 and d[i, 0] > 3.6 and d[i, 0] < 9 and abs(d[i, 0] - d[i, 1]) < 0.12 * d[i, 0] and d[i, 2] < 4.5]; seen = []
        for i in sorted(cand, key=lambda i: -d[i, 0]):
            m = (lo[i] + hi[i]) / 2; r = max(d[i, 0], d[i, 1]) / 2
            if any(np.hypot(m[0] - q[0][0], m[2] - q[0][2]) < 2 for q in seen): continue
            seen.append((m, r, d[i, 2] / 2))
        for m, r, hw in seen:
            ins = (np.hypot((lo[:, 0] + hi[:, 0]) / 2 - m[0], (lo[:, 1] + hi[:, 1]) / 2 - m[1]) < 0.35) & (d[:, 0] < 2 * r + 0.1) & (d[:, 1] < 2 * r + 0.1) & (np.abs(d[:, 0] - d[:, 1]) < 0.25 * np.maximum(d[:, 0], 0.4)) & (np.abs((lo[:, 2] + hi[:, 2]) / 2 - m[2]) < max(hw, 1) * 0.9) & (d[:, 2] < 2 * hw + 0.8)
            ins |= (np.hypot(np.maximum(np.abs(lo[:, 0] - m[0]), np.abs(hi[:, 0] - m[0])), 0) < r + .05) & (np.maximum(np.abs(lo[:, 1] - m[1]), np.abs(hi[:, 1] - m[1])) < r + .05) & (np.maximum(np.abs(lo[:, 2] - m[2]), np.abs(hi[:, 2] - m[2])) < hw * 0.75)
            wm |= ins[co]
        take('wheel', wm)
    else: take('wheel', rx(c.get('wheel'), names, K))
    take('steer', rx(c.get('steer'), names, K)); take('glass', rx(c.get('glass'), names, K))
    if c.get('screen'):   # the wind screen of the big scooter is part of its body: the dark sheet above the nose
        dk = np.zeros(len(s), bool)
        for mi in np.unique(s.M): q = s.M == mi; dk[q] = sample(g.tex(matinfo(g.j['materials'][mi])['t']['index']), s.UV[q].mean(1), 2)[:, :3].max(1) < 0.2
        cs = comps(s.P.reshape(-1, 3), np.arange(len(s) * 3).reshape(-1, 3), 0.02); dk &= cs == np.bincount(cs).argmax()   # (only the body itself, not the handle bars behind it)
        x, y, z = C.T; take('glass', dk & (np.abs(z) < (y - 8.2) * 1.25 + 0.15) & (np.abs(z) < 2.2) & (x > 4.3) & (((y > 9.65) & (x + 1.05 * y > 15.9)) | ((y > 8.3) & (x + 1.05 * y > 16.9)))); print('   screen', int(sel['glass'].sum()))
    take('lf', rx(c.get('lf'), names, K)); take('lr', rx(c.get('lr'), names, K))
    if key in ('c10',):   # the painted lamps of the bus: the chrome boxes at its nose keep their place
        pass
    if key[0] == 'c' and key not in ('c05', 'c06', 'c10', 'c03', 'c04'):   # lamp covers are lenses, not windows: they go away, the lamp shines bare
        lens = rx('lights_Glass|light_Glass|Secondary_Glass|Taillights_UCB', names, K); sel['glass'] &= ~lens
    paint = rx(c.get('paint'), names, K); sel['paint'] = paint & ~used; used |= paint
    if c.get('inner'): sel['inner'] = rx(c['inner'], names, K) & ~used; used |= sel['inner']
    else: sel['inner'] = np.zeros(len(s), bool)
    sel['trim'] = ~used
    if key == 'nt1': sel['glass'][:] = False
    wl = []; wheelS = None
    if sel['wheel'].any():
        w = s.pick(sel['wheel']); cx = w.P.mean(1); X = cx[:, 0]; xs = np.sort(np.unique(np.round(X, 1))); mid = (X.min() + X.max()) / 2
        for side in (1, -1):
            for zz in ((1, -1) if key[0] == 'c' else (0,)):
                m = (X > mid if side > 0 else X <= mid) & ((cx[:, 2] * zz > 0) if zz else True)
                if m.sum() < 20: continue
                q = w.pick(m); a = q.P.reshape(-1, 3); r = (a[:, 1].max() - a[:, 1].min()) / 2; ce = np.array([(a[:, 0].max() + a[:, 0].min()) / 2, (a[:, 1].max() + a[:, 1].min()) / 2, (a[:, 2].max() + a[:, 2].min()) / 2]); 
                if key[0] == 'm' and c.get('wheel') == 'comp':
                    for m1, r1, _ in seen:
                        if (m1[0] > mid) == (side > 0): ce, r = m1, r1
                wl.append((ce, r, zz, side, q))
    out = dict(n=c['n'], base=c.get('base', 'moto'), L=c['L'])
    full = s.pick(~sel['wheel'] & ~sel['glass']); sc = ao_scene(full.P if len(full) else s.P)
    # budgets
    def thin(q):
        L = []
        for k in np.unique(q.K):
            p = q.pick(q.K == k); L.append(simplify(p, 1500, 0.02, True) if len(p) > 9000 and key in ('m06', 'c10') else p)
        return cat(L)
    wheels = []
    for ce, r, zz, side, q in wl:
        if key[0] == 'c' and zz == -1: continue   # the left wheels are the right ones turned round
        if key[0] == 'c' and side == -1 and key != 'c10': continue   # and the back ones the front ones
        q = Soup(P=q.P - ce, N=q.N, UV=q.UV, M=q.M, K=q.K); wheels.append(simplify(q, 900, 0.03, True) if key == 'c10' else simplify(q, 1300 if key[0] == 'c' else 3600, 0.012))
    G = {}; tot = c['tri'] - sum(len(w) for w in wheels); lamps = 0
    for n in ('lf', 'lr', 'steer'): G[n] = simplify(s.pick(sel[n]), 5000 if key == 'nt1' else 500, 0.02) if sel[n].any() else None
    G['glass'] = simplify(s.pick(sel['glass']), 700, 0.01) if sel['glass'].any() else None
    body = [('paint', sel['paint']), ('trim', sel['trim']), ('inner', sel['inner'])]; cnt = {n: int(m.sum()) for n, m in body}; T = sum(cnt.values()); left = tot - sum(len(G[n]) for n in ('lf', 'lr', 'steer') if G[n])
    for n, m in body: G[n] = simplify(thin(s.pick(m)), max(200, int(left * cnt[n] / T)) if T > left else cnt[n], 0.012) if m.any() else None
    dd = {}; out['dr'] = []
    for poly, sides in DOORS.get(key, []):
        for di in sides:
            sg = -1 if di == 0 else 1; hw0 = np.abs(full.P[..., 2]).max(); got = []
            for n in ('paint', 'trim', 'glass'):
                if G[n] is None: continue
                a, G[n] = cut_door(G[n], poly, sg, hw0 * (0.5 if n != 'trim' else 0.62))
                if a is not None and len(a):
                    if n == 'glass': dd['g%d' % di] = a
                    else: got.append(a)
            D = cat(got); dd['d%d' % di] = D; hx = max(a[0] for a in poly[:3]); near = D.P.reshape(-1, 3); near = near[np.abs(near[:, 0] - hx) < 1.5]; out['dr'].append([di, sg, round(hx, 2), round(float(np.median(np.abs(near[:, 2]))), 2), round(min(a[0] for a in poly), 2), min(a[1] for a in poly), max(a[1] for a in poly)])
    if key in ('c03', 'c04'):   # empty shells: a dark floor pan with wheel wells
        for bx in ([-19.5, 3.4, -7.6, 19.6, 8.2, 7.6], [-17.5, 2.4, -5.2, 18.4, 9.2, 5.2]):
            x0, y0, z0, x1, y1, z1 = bx; c8 = np.array([[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)])
            fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; T = np.array([c8[[a, b, d]] for a, b, d, e in fs] + [c8[[a, d, e]] for a, b, d, e in fs]); nn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); nn /= np.linalg.norm(nn, axis=1)[:, None]

            dd['pan'] = dd.get('pan', []) + [(T, nn)]
        T = np.concatenate([a for a, b in dd['pan']]); nn = np.concatenate([b for a, b in dd['pan']]); dd.pop('pan'); pan = (T.reshape(-1, 3), np.repeat(nn, 3, 0))
    else: pan = None
    parts = [(n, G[n]) for n in ('paint', 'trim', 'inner', 'lf', 'lr', 'steer') if G[n] is not None and len(G[n])] + [(n, d) for n, d in dd.items() if n[0] == 'd'] + [('wheel%d' % i, w) for i, w in enumerate(wheels)]
    # wheels are baked away from the body (their own shadows only)
    off = 0; allS = []
    for n, p in parts:
        if n.startswith('wheel'): off += 1; p = Soup(P=p.P + np.array([0, 400. * off, 0]), N=p.N, UV=p.UV, M=p.M, K=p.K)
        q = Soup(P=p.P, N=p.N, UV=p.UV, M=p.M, K=p.K); q.pid = np.full(len(q), len(allS)); allS.append(q)
    A = cat(allS); pid = np.concatenate([q.pid for q in allS]); sc2 = ao_scene(np.concatenate([q.P for q in allS] + ([] if key != 'nt1' else [])))
    pm = re.compile(c['paint']) if c.get('paint') else None; mats = g.j['materials']; mask_mat = lambda mi: pm and pm.search(mats[mi].get('name', ''))
    size = c.get('tex', 1024)
    # one vertex per (corner position, normal, part): xatlas then splits at its own seams
    Pc = A.P.reshape(-1, 3); Nc = A.N.reshape(-1, 3); kk = np.concatenate([np.round(Pc * 400), np.round(Nc * 60), np.repeat(pid, 3)[:, None]], 1).astype(np.int64)
    _, f, inv = np.unique(kk, axis=0, return_index=True, return_inverse=True); F = inv.ravel().reshape(-1, 3).astype(np.uint32); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    A = A.pick(ok); pid = pid[ok]; F = F[ok]; Vw = Pc[f]; Nw = Nc[f]
    V, idx, uvs, img, msk = bake2(g, c, A, F, Vw, size, sc2, 5.0 if key[0] == 'm' else 9.0 if key != 'nt1' else 6.0, mask_mat); vm = V; Vv = Vw[vm]; Nv = Nw[vm]
    out['p'] = {}
    for i, (n, _) in enumerate(parts):
        if key == 'c10' and n.startswith('wheel'): continue   # the bus runs on the lorry's wheels
        t = idx[pid == i]
        if not len(t): continue
        u, r = np.unique(t, return_inverse=True); vv = Vv[u].copy()
        if n.startswith('wheel'): vv[:, 1] -= 400. * (int(n[5:]) + 1)
        out['p'][n] = pack(vv, Nv[u], uvs[u], r.reshape(-1, 3))
    if pan: out['p']['pan'] = pack(pan[0], pan[1], np.full((len(pan[0]), 2), 0.5), np.arange(len(pan[0])))
    if key == 'nt1':   # a light copy for the cabins of other cars, seen from outside: without door linings
        t = idx[pid == [n for n, _ in parts].index('trim')]; cz = np.abs(Vv[t][..., 2]).mean(1); t = t[cz < 6.5]; u, r = np.unique(t, return_inverse=True)
        I2 = mo_simplify(r.ravel().astype(np.uint32), np.ascontiguousarray(Vv[u].astype(np.float32)), np.ascontiguousarray(np.concatenate([Nv[u], uvs[u] * 4], 1).astype(np.float32)), [.2, .2, .2, .5, .5], 6500 * 3, 0.2); u3, r3 = np.unique(I2, return_inverse=True); print('mid', len(I2) // 3)
        out['p']['mid'] = pack(Vv[u][u3], Nv[u][u3], uvs[u][u3], r3.reshape(-1, 3))
    GL = [('glass', G['glass'])] + [(n, d) for n, d in dd.items() if n[0] == 'g']
    for gn, q in GL:
        if q is None or not len(q): continue
        P0 = q.P.reshape(-1, 3); N0 = q.N.reshape(-1, 3); kk = np.concatenate([np.round(P0 * 200), np.round(N0 * 40)], 1).astype(np.int64); _, f2, r = np.unique(kk, axis=0, return_index=True, return_inverse=True); out['p'][gn] = pack(P0[f2], N0[f2], np.zeros((len(f2), 2)), r.ravel().reshape(-1, 3))
    out['wl'] = [[round(float(x), 2) for x in ce] + [round(float(r), 2), 1 if zz == -1 else 0, (0 if len(wheels) == 1 else (0 if side > 0 else 1))] for ce, r, zz, side, q in wl]
    # the far model: the same picture on fewer triangles, all in one mesh, wheels standing still
    if key != 'nt1':
        FV, FN, FU, FI = [], [], [], []; off = 0
        def lite(nm, target, err, wp=None, op=40):
            nonlocal off
            i = [n for n, _ in parts].index(nm); t = idx[pid == i]; u, r = np.unique(t, return_inverse=True); v = Vv[u].copy(); n = Nv[u]
            if nm.startswith('wheel'): v[:, 1] -= 400. * (int(nm[5:]) + 1)
            q, w = np.unique(np.concatenate([np.round(v * 100), np.round(uvs[u] * 4096)], 1).astype(np.int64), axis=0, return_index=True, return_inverse=True)[1:]
            v, n, uu = v[q], n[q], uvs[u][q]; T = w.ravel()[r.ravel()].astype(np.uint32); T3 = T.reshape(-1, 3); T = T3[(T3[:, 0] != T3[:, 1]) & (T3[:, 1] != T3[:, 2]) & (T3[:, 0] != T3[:, 2])].ravel(); best = T
            if len(T) > target * 3:
                for e in (err * .3, err, err * 3, err * 8):
                    best = mo_simplify(T, np.ascontiguousarray(v.astype(np.float32)), np.ascontiguousarray(np.concatenate([n, uu * 3], 1).astype(np.float32)), [.12, .12, .12, .3, .3], target * 3, e, op)
                    if len(best) <= target * 3.1: break
            for ce, fl in (wp or [((0, 0, 0), 0)]):
                k = np.array([-1, 1, -1]) if fl else 1; FV.append(v * k + np.array(ce)); FN.append(n * k); FU.append(uu); FI.append(best.reshape(-1, 3).astype(np.int64) + off); off += len(v)
        big = {n: int((pid == i).sum()) for i, (n, _) in enumerate(parts) if not n.startswith('wheel')}; bt = sum(big.values()); tgt = 7000 if key == 'c10' else 3400 if key[0] == 'c' else 2600
        for n in big: lite(n, max(24, int(tgt * big[n] / bt)), 0.02)
        for w in out['wl']:
            if key != 'c10': lite('wheel%d' % w[5], 150 if key[0] == 'c' else 400, 0.05, [(w[:3], w[4])], 40 if key[0] == 'c' else 8)
        X, Nn, U2, T = np.concatenate(FV), np.concatenate(FN), np.concatenate(FU), np.concatenate(FI); u, r = np.unique(T, return_inverse=True); out['p']['far'] = pack(X[u], Nn[u], U2[u], r.reshape(-1, 3))
    q = full.P.reshape(-1, 3); out['bb'] = [round(float(x), 2) for x in (*q.min(0), *q.max(0))]
    if G['steer'] is not None: q = s.pick(sel['steer']).P.reshape(-1, 3); out['st'] = [round(float(x), 2) for x in (*((q.min(0) + q.max(0)) / 2), *(q.max(0) - q.min(0)))]
    for n in ('glass', 'inner'):
        if sel[n].any(): q = s.pick(sel[n]).P.reshape(-1, 3); out['b_' + n] = [round(float(x), 2) for x in (*q.min(0), *q.max(0))]
    if key == 'c01' or True: out['mats'] = sorted({mats[m].get('name', '') for m in np.unique(A.M)})
    rgba = np.concatenate([np.clip(img, 0, 1), (0.2 + 0.8 * msk)[..., None] if c['pm'] != 'none' else np.ones((size, size, 1))], 2); im = Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), 'RGBA')
    im.save(f'{SRC}/{key}/atlas.png'); out['mask'] = 0 if c['pm'] == 'none' else 1
    json.dump(out, open(f'{SRC}/{key}/out.json', 'w')); print(key, c['n'], 'tri', {n: len(base64.b64decode(p['i'])) // p['w'] // 3 for n, p in out['p'].items()}, 'wl', out['wl'], 'bb', out['bb'], 'st', out.get('st'), 'glass', out.get('b_glass'), flush=True)

def bake2(g, c, A, F, Vw, size, sc, reach, mask_mat):
    at = xatlas.Atlas(); at.add_mesh(np.ascontiguousarray(Vw.astype(np.float32)), np.ascontiguousarray(F))
    co = xatlas.ChartOptions(); co.max_iterations = 2; co.max_cost = 4.0; po = xatlas.PackOptions(); po.resolution = size; po.padding = 2; po.bilinear = True
    # look for the texel density that fills one page
    lo_, hi_ = None, None; tp = 0.0
    at.generate(co, po); vm, idx, uvs = at[0]; idx = np.asarray(idx).reshape(-1, 3).astype(int); uvs = np.asarray(uvs, float); W = float(max(at.width, at.height, 1)); uvs = uvs * np.array([at.width, at.height]) / W
    img = np.zeros((size, size, 3)); msk = np.zeros((size, size)); done = np.zeros((size, size), bool); PN = np.zeros((size, size, 6)); T = uvs[idx] * size; jobs = {}
    for t in range(len(idx)):
        a, b, d = T[t]; q0 = np.minimum(np.minimum(a, b), d) - 0.6; q1 = np.maximum(np.maximum(a, b), d) + 0.6; x0 = max(int(math.floor(q0[0])), 0); y0 = max(int(math.floor(q0[1])), 0); x1 = min(int(math.ceil(q1[0])), size); y1 = min(int(math.ceil(q1[1])), size)
        den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1])
        if x1 <= x0 or y1 <= y0 or abs(den) < 1e-9: continue
        X = np.tile(np.arange(x0, x1) + 0.5, y1 - y0); Y = np.repeat(np.arange(y0, y1) + 0.5, x1 - x0)
        u = ((b[1] - d[1]) * (X - d[0]) + (d[0] - b[0]) * (Y - d[1])) / den; v = ((d[1] - a[1]) * (X - d[0]) + (a[0] - d[0]) * (Y - d[1])) / den; w = 1 - u - v; e = 0.9 / max(math.sqrt(abs(den)), 0.8)
        k = (u > -e) & (v > -e) & (w > -e); iy = Y[k].astype(int); ix = X[k].astype(int); ins = (u[k] >= -0.001) & (v[k] >= -0.001) & (w[k] >= -0.001); nw = ins | ~done[iy, ix]
        if not nw.any(): continue
        B = np.clip(np.stack([u[k], v[k], w[k]], 1)[nw], 0, 1); B /= B.sum(1, keepdims=True); iy = iy[nw]; ix = ix[nw]; done[iy, ix] = True
        ts = A.UV[t]; tx = MI(g, A.M[t])['t'].get('index'); lod = 0
        if tx is not None:
            h, wd = g.tex(tx)[0].shape[:2]; q = ts * np.array([wd, h]); ar = abs((q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])); lod = max(0, 0.5 * math.log2(max(ar / abs(den), 1e-6)))
        jobs.setdefault((int(A.M[t]), int(round(lod))), []).append((iy, ix, B @ ts, B @ A.N[t], B @ A.P[t]))
    for (mi, lod), L in jobs.items():
        iy, ix, uv, nn, pp = [np.concatenate([q[k] for q in L]) for k in range(5)]; nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
        col, m = shade(g, c, mi, uv, lod, nn, bool(mask_mat(mi))); img[iy, ix] = col; msk[iy, ix] = m; PN[iy, ix, :3] = pp; PN[iy, ix, 3:] = nn
    st = max(1, size // 512); ys, xs = np.nonzero(done[::st, ::st]); X = PN[::st, ::st][ys, xs]; a = ao(sc, X[:, :3], X[:, 3:], reach); G = np.zeros((size // st, size // st)); Wt = np.zeros_like(G); G[ys, xs] = a; Wt[ys, xs] = 1
    bl = lambda q: uniform_filter(q.astype(np.float32), 3); G = bl(G) / np.maximum(bl(Wt), 0.02); G = np.where(bl(Wt) > 0.02, G, 1); G = np.asarray(Image.fromarray(G.astype(np.float32)).resize((size, size), Image.BILINEAR))
    if c.get('pm') == 'dark':
        k = np.clip((G - 0.22) / 0.2, 0, 1) * (PN[..., 1] < 300); img = img * (1 - msk[..., None]) + msk[..., None] * (0.98 * k[..., None] + 0.05 * (1 - k[..., None])); msk = msk * k
    img *= (0.42 + 0.58 * np.clip(G * 1.15, 0, 1))[..., None]
    for _ in range(8):   # colours run on past the edges of the islands
        n = np.zeros((size, size)); aa = np.zeros((size, size, 3)); bb = np.zeros((size, size)); D = done.astype(float); iD = img * D[..., None]; mD = msk * D
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): n += np.roll(np.roll(D, dx, 1), dy, 0); aa += np.roll(np.roll(iD, dx, 1), dy, 0); bb += np.roll(np.roll(mD, dx, 1), dy, 0)
        k = (~done) & (n > 0); img[k] = aa[k] / n[k][:, None]; msk[k] = bb[k] / n[k]; done |= k
    print('   atlas', at.width, at.height, 'charts', at.chart_count, 'util', round(float(at.utilization if not hasattr(at.utilization, '__len__') else at.utilization[0]), 2), flush=True)
    return np.asarray(vm).astype(int), idx, uvs, img, msk
_MI = {}
def MI(g, m):
    k = (id(g), int(m))
    if k not in _MI: _MI[k] = matinfo(g.j['materials'][int(m)])
    return _MI[k]

# doors: outline seen from the side (x, y), counter-clockwise; door number (0 driver's, 1 front right, 2 right side behind), sides
DOORS = {
  'c01': [([(-1.9, 2.4), (9.6, 2.2), (10.2, 4.5), (10.9, 9.4), (4.5, 13.5), (1, 14.2), (-2.0, 14.3)], (0, 1))],
  'c02': [([(-3.1, 2.2), (7.3, 2.1), (8.2, 9.0), (2, 13), (-0.5, 13.6), (-3.6, 13.7)], (0, 1))],
  'c03': [([(-0.4, 3.0), (10.6, 3.0), (10.9, 10.7), (5.5, 15.2), (2, 16.2), (-0.5, 16.5)], (0, 1))],
  'c04': [([(-0.4, 3.0), (10.6, 3.0), (10.9, 10.7), (5.5, 15.2), (2, 16.2), (-0.5, 16.5)], (0,)), ([(-8.5, 3.2), (-0.4, 3.0), (-0.5, 16.5), (-8.9, 16.7), (-10.9, 12.2), (-10.5, 9)], (1,))],
  'c05': [([(-5.5, 2.6), (6.8, 2.4), (7.6, 6), (7.0, 9.2), (2, 12.7), (-2, 13.1), (-6.8, 12.5), (-6.4, 6)], (0, 1))],
  'c06': [([(-3.5, 3.2), (6.8, 1.2), (8.8, 6.5), (5, 10), (2, 11), (-5.1, 11), (-4.6, 6)], (0, 1))],
  'c07': [([(0.2, 5.1), (9.7, 5.1), (9.9, 12), (6.2, 16), (5.5, 16.3), (0.2, 16.3)], (0, 1))],
  'c08': [([(-1.6, 4.0), (8.3, 4.0), (9.3, 7.5), (8.9, 11.5), (4, 14.6), (1, 15.3), (-2.2, 15.5)], (0, 1))],
  'c09': [([(14.5, 10.5), (17, 8), (26.5, 8), (27.6, 13.2), (25.6, 21.4), (14.5, 21.8)], (0, 1))],
  'c10': [([(31.2, 3.2), (35.4, 3.2), (35.4, 21.4), (31.2, 21.4)], (3,)), ([(35.4, 3.2), (39.6, 3.2), (39.6, 21.4), (35.4, 21.4)], (4,))],
  'c11': [([(8.4, 5.3), (14.5, 5.3), (18.2, 9), (18.2, 14.2), (14.6, 19.5), (8.4, 19.6)], (0, 1)), ([(-6.1, 5.3), (8.1, 5.3), (8.1, 19.6), (-6.1, 19.6)], (2,))],
  'c12': [([(-2.8, 2.9), (6.3, 2.9), (6.6, 8.3), (5.3, 10.8), (4.0, 12.3), (-2.6, 12.4)], (0, 1))],
  'c13': [([(-4.2, 2.85), (5.9, 2.85), (7.1, 3.8), (7.35, 6.2), (6.9, 8.7), (1.4, 12.1), (0, 12.45), (-4.5, 12.5), (-5.9, 7.2), (-5.3, 4.4)], (0, 1))],
  'c14': [([(-3.9, 2.6), (7.1, 2.5), (7.1, 5.3), (6.5, 7.4), (6, 7.9), (2, 10.4), (0, 11), (-3.9, 11.2), (-4.3, 7)], (0, 1))],
  'c15': [([(-2.5, 2.9), (7, 1.95), (7.8, 2.4), (8.4, 4.2), (8.6, 8.9), (3.3, 11.6), (1, 12.2), (-3.2, 12.6), (-4.25, 8.6), (-3.6, 5.5)], (0, 1))],
  'c16': [([(-0.3, 3.65), (7, 3.65), (8.9, 6.4), (9.3, 7.3), (3, 9.7), (-2.8, 9.75), (-2.9, 7)], (0, 1))],
  'c17': [([(-6.9, 2.9), (7, 2.9), (7, 7), (6.5, 8.6), (3.2, 10.7), (1, 11.9), (-1, 12.35), (-6.9, 12.4)], (0, 1))],
  'c18': [([(-2.6, 2.3), (8.3, 2.3), (8.8, 4.5), (8.75, 6.4), (8, 7.5), (3, 10.75), (2, 11.1), (-4.7, 11.2), (-5.35, 8), (-5.2, 6.2), (-4.5, 4.4), (-3.6, 2.9)], (0, 1))],
  'c19': [([(-1.85, 2.6), (7.9, 2.6), (8.2, 4.8), (8.2, 6.9), (7.5, 8.9), (3, 12.2), (1, 13), (-2.8, 13.15)], (0, 1))],
  'c20': [([(-1.95, 2.6), (8.4, 2.6), (8.8, 3.6), (8.85, 6.8), (8.1, 8.7), (3.6, 12.2), (2, 13), (-2.9, 13.15)], (0, 1))],
  'c21': [([(-1.4, 2.8), (9.3, 2.65), (9.35, 6.3), (9.05, 8.9), (8.4, 10.1), (4.2, 12.8), (2.4, 13.6), (-2.4, 13.75)], (0, 1))],
  'c22': [([(-1.15, 3.6), (8.6, 3.55), (9, 4.6), (9.45, 7), (9, 10.9), (4.2, 13.6), (2, 14.7), (-2, 14.9)], (0, 1))],
  'c23': [([(-2.1, 3.35), (8.3, 3.3), (8.45, 7.5), (8.15, 11.4), (3, 15), (1, 15.8), (-3.5, 15.95)], (0, 1))],
  'c24': [([(-0.85, 4.1), (9.7, 4.1), (9.8, 10.9), (5.6, 15.65), (-0.85, 15.65)], (0, 1))],
}
# cut a door out of the skin: every triangle is split along the outline
def cut_door(q, poly, side, zin):
    X = q.P[..., 0]; Y = q.P[..., 1]; Z = q.P[..., 2] * side; px = [a[0] for a in poly]; py = [a[1] for a in poly]
    cand = (X.max(1) > min(px)) & (X.min(1) < max(px)) & (Y.max(1) > min(py)) & (Y.min(1) < max(py)) & (Z.min(1) > zin)
    A = np.concatenate([q.P, q.N, q.UV], 2); IN = []; OUT = []
    ed = [(poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly))]
    for t in np.nonzero(cand)[0]:
        cur = [A[t][i] for i in range(3)]; outs = []
        for (x0, y0), (x1, y1) in ed:
            f = lambda v: (x1 - x0) * (v[1] - y0) - (y1 - y0) * (v[0] - x0)
            a, b = [], []
            for i in range(len(cur)):
                u, v = cur[i], cur[(i + 1) % len(cur)]; fu, fv = f(u), f(v)
                (a if fu >= 0 else b).append(u)
                if (fu >= 0) != (fv >= 0): w = u + (v - u) * (fu / (fu - fv)); a.append(w); b.append(w)
            if len(b) > 2: outs.append(b)
            cur = a
            if len(cur) < 3: break
        if len(cur) < 3: outs = [[A[t][0], A[t][1], A[t][2]]]
        else: IN += [(t, cur[0], cur[i], cur[i + 1]) for i in range(1, len(cur) - 1)]
        for b in outs: OUT += [(t, b[0], b[i], b[i + 1]) for i in range(1, len(b) - 1)]
    def mk(L):
        if not L: return None
        T = np.array([l[0] for l in L]); V = np.array([[l[1], l[2], l[3]] for l in L]); ar = np.linalg.norm(np.cross(V[:, 1, :3] - V[:, 0, :3], V[:, 2, :3] - V[:, 0, :3]), axis=1); ok = ar > 1e-4
        return Soup(P=V[ok][..., :3], N=V[ok][..., 3:6], UV=V[ok][..., 6:8], M=q.M[T[ok]], K=q.K[T[ok]])
    o = mk(OUT); r = q.pick(~cand); return mk(IN), cat([r, o]) if o is not None else r

def packall():
    cr = json.load(open(os.path.join(ROOT, 'tools', 'xe-credits.json'))); out = {}
    for k in CFG:
        j = json.load(open(f'{SRC}/{k}/out.json')); im = Image.open(f'{SRC}/{k}/atlas.png'); b = io.BytesIO(); im.save(b, 'WEBP', quality=84, method=6, alpha_quality=70, exact=True); j['tex'] = base64.b64encode(b.getvalue()).decode(); j.pop('mats', None); n = j.pop('n'); j['by'] = cr[k]; out[n] = j
    f = os.path.join(ROOT, 'src', '3z-xedata.js'); open(f, 'w').write('/* Real-looking vehicles, made by tools/make-xe.py from Sketchfab models (CC BY 4.0, authors in each "by"). Do not edit by hand. */\nconst XED = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'); print(f, os.path.getsize(f) // 1024, 'KB')

if __name__ == '__main__':
    if sys.argv[2:] == ['pack']: packall()
    else:
        for k in (sys.argv[2:] or list(CFG)): run(k)
