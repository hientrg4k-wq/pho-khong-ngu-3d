#!/usr/bin/env python3
"""Turn rigged Sketchfab people (.glb) into rigid pieces on the game's own skeleton (src/3k-rig.js),
so they walk, run, ride and fight with the moves the game already has.
(Now only the zombie models are kept in the game: the living are tools/make-people.js.)
Writes src/3o-sfpeople.js. Run: python3 -I tools/make-sfpeople.py <dir with the .glb files>

Each vertex goes to the piece of its strongest joint. The pieces are lined up bone by bone:
the source bone (head -> tail) is turned onto the game's bone and stretched to its length, then the
vertex is stored in that bone's own frame, the way tools/make-rig.js stores the mannequin.
Colours come from the material (its colour, or the palette texture at the vertex's UV).

Models (Sketchfab, see CREDITS in the output and the THÔNG TIN screen):
  Low Poly People Free Sample Pack, Polyart Zombies with Animations Free Pack: denysalmaral (Free Standard)
  All Characters: RachelC04 (CC BY 4.0)
"""
import json, struct, sys, re, os, io, base64, math
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC_DIR = sys.argv[1] if len(sys.argv) > 1 else '.'

# ---------- the game's skeleton at rest ----------
rig_txt = open(os.path.join(ROOT, 'src', '3k-rig.js'), encoding='utf8').read()
RIG = json.loads(re.search(r'const RIG = (\{.*?\});\n', rig_txt).group(1))
BONES, PAR = RIG['bones'], RIG['par']
RB = {b: i for i, b in enumerate(BONES)}
SCALE = RIG['scale']

def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def trs(t, q, s=(1, 1, 1)):
    M = np.eye(4); M[:3, :3] = qmat(q) * np.array(s); M[:3, 3] = t; return M

TG = [None] * len(BONES)
for k in RIG['order']:
    L = trs(RIG['restT'][k], RIG['restQ'][k])
    TG[k] = L if PAR[k] < 0 else TG[PAR[k]] @ L
THEAD = {b: TG[RB[b]][:3, 3] for b in BONES}
TINV = [np.linalg.inv(M) for M in TG]

# ---------- the bone tables: game bone <- source joints, source span, game span ('follow': the parent's turn) ----------
def side(tbl):
    out = []
    for row in tbl:
        if '%s' in row[0] or any('%s' in j for j in row[1]):
            for s, S in (('L', 'L'), ('R', 'R')):
                out.append((row[0] % s, [j % S for j in row[1]], tuple(x % S if x else x for x in row[2]), tuple(x % s if x else x for x in row[3]), row[4] if len(row) > 4 else None))
        else: out.append(row if len(row) > 4 else row + (None,))
    return out

BIPED = side([
    ('hips', ['_rootJoint', 'bip', 'bip Pelvis'], ('bip Pelvis', 'bip Spine'), ('hips', 'spine.001')),
    ('spine.002', ['bip Spine'], ('bip Spine', 'bip Spine1'), ('spine.001', 'spine.003')),
    ('spine.003', ['bip Spine1'], ('bip Spine1', 'bip Neck'), ('spine.003', 'neck')),
    ('neck', ['bip Neck'], ('bip Neck', 'bip Head'), ('neck', 'head')),
    ('head', ['bip Head', 'bip HeadNub', 'bip jaw', 'bip jawNub'], ('bip Head', None), ('head', None), 'neck'),
    ('shoulder.%s', ['bip %s Clavicle'], ('bip %s Clavicle', 'bip %s UpperArm'), ('shoulder.%s', 'upper_arm.%s')),
    ('upper_arm.%s', ['bip %s UpperArm'], ('bip %s UpperArm', 'bip %s Forearm'), ('upper_arm.%s', 'forearm.%s')),
    ('forearm.%s', ['bip %s Forearm'], ('bip %s Forearm', 'bip %s Hand'), ('forearm.%s', 'hand.%s')),
    ('hand.%s', ['bip %s Hand', 'bip %s Finger0', 'bip %s Finger01', 'bip %s Finger0Nub', 'bip %s Finger1', 'bip %s Finger11', 'bip %s Finger1Nub'], ('bip %s Hand', None), ('hand.%s', None), 'forearm.%s'),
    ('thigh.%s', ['bip %s Thigh'], ('bip %s Thigh', 'bip %s Calf'), ('thigh.%s', 'shin.%s')),
    ('shin.%s', ['bip %s Calf'], ('bip %s Calf', 'bip %s Foot'), ('shin.%s', 'foot.%s')),
    ('foot.%s', ['bip %s Foot'], ('bip %s Foot', 'bip %s Toe0'), ('foot.%s', 'toe.%s')),
    ('toe.%s', ['bip %s Toe0', 'bip %s Toe0Nub'], ('bip %s Toe0', None), ('toe.%s', None), 'foot.%s'),
])
RIGIFY = side([
    ('hips', ['GLTF_created_0_rootJoint', 'spine', 'pelvis.L', 'pelvis.R'], ('spine', 'spine.001'), ('hips', 'spine.001')),
    ('spine.001', ['spine.001'], ('spine.001', 'spine.002'), ('spine.001', 'spine.002')),
    ('spine.002', ['spine.002'], ('spine.002', 'spine.003'), ('spine.002', 'spine.003')),
    ('spine.003', ['spine.003', 'breast.L', 'breast.R'], ('spine.003', 'spine.004'), ('spine.003', 'neck')),
    ('neck', ['spine.004', 'spine.005'], ('spine.004', 'spine.006'), ('neck', 'head')),
    ('head', ['spine.006'], ('spine.006', None), ('head', None), 'neck'),
    ('shoulder.%s', ['shoulder.%s'], ('shoulder.%s', 'upper_arm.%s'), ('shoulder.%s', 'upper_arm.%s')),
    ('upper_arm.%s', ['upper_arm.%s'], ('upper_arm.%s', 'forearm.%s'), ('upper_arm.%s', 'forearm.%s')),
    ('forearm.%s', ['forearm.%s', 'forearm.%s.001', 'forearm.%s.002'], ('forearm.%s', 'hand.%s'), ('forearm.%s', 'hand.%s')),
    ('hand.%s', ['hand.%s', 'hand.%s.001', 'hand.%s.002'], ('hand.%s', None), ('hand.%s', None), 'forearm.%s'),
    ('thigh.%s', ['thigh.%s'], ('thigh.%s', 'shin.%s'), ('thigh.%s', 'shin.%s')),
    ('shin.%s', ['shin.%s'], ('shin.%s', 'foot.%s'), ('shin.%s', 'foot.%s')),
    ('foot.%s', ['foot.%s', 'heel.02.%s'], ('foot.%s', 'toe.%s'), ('foot.%s', 'toe.%s')),
    ('toe.%s', ['toe.%s'], ('toe.%s', None), ('toe.%s', None), 'foot.%s'),
])

# ---------- glTF reading ----------
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

class GLB:
    def __init__(self, fn):
        b = open(fn, 'rb').read()
        ln = struct.unpack('<I', b[12:16])[0]; self.j = json.loads(b[20:20 + ln])
        off = 20 + ln; bl = struct.unpack('<I', b[off:off + 4])[0]; self.bin = b[off + 8:off + 8 + bl]
        j = self.j; n = len(j['nodes']); self.par = [-1] * n
        for i, nd in enumerate(j['nodes']):
            for c in nd.get('children', []): self.par[c] = i
        self.W = [None] * n
        def world(i):
            if self.W[i] is not None: return self.W[i]
            nd = j['nodes'][i]
            L = np.array(nd['matrix']).reshape(4, 4).T if 'matrix' in nd else trs(nd.get('translation', [0, 0, 0]), nd.get('rotation', [0, 0, 0, 1]), nd.get('scale', [1, 1, 1]))
            self.W[i] = L if self.par[i] < 0 else world(self.par[i]) @ L
            return self.W[i]
        for i in range(n): world(i)
        self.imgs = {}
    def acc(self, i):
        a = self.j['accessors'][i]; bv = self.j['bufferViews'][a['bufferView']]
        dt = CT[a['componentType']]; nc = NC[a['type']]; cnt = a['count']
        st = bv.get('byteStride', 0); o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); isz = np.dtype(dt).itemsize
        if st and st != nc * isz:
            raw = np.frombuffer(self.bin, np.uint8, cnt * st, o).reshape(cnt, st)[:, :nc * isz].copy()
            arr = raw.view(dt).reshape(cnt, nc)
        else: arr = np.frombuffer(self.bin, dt, cnt * nc, o).reshape(cnt, nc).copy()
        if a.get('normalized'): arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr
    def image(self, ti):
        if ti in self.imgs: return self.imgs[ti]
        im = self.j['images'][self.j['textures'][ti]['source']]; bv = self.j['bufferViews'][im['bufferView']]
        o = bv.get('byteOffset', 0); data = self.bin[o:o + bv['byteLength']]
        a = np.asarray(Image.open(io.BytesIO(data)).convert('RGB'), np.float32) / 255
        self.imgs[ti] = a; return a

KNOWN = set(j for t in (BIPED, RIGIFY) for r in t for j in r[1])
def jname(n):
    # Sketchfab adds _<number>; 3ds Max adds 001, 002... to copies of the skeleton
    for _ in range(3):
        if n in KNOWN: return n
        m = re.sub(r'_\d+$', '', n)
        if m in KNOWN: return m
        if re.search(r'\d{3}$', m) and m[:-3] in KNOWN: return m[:-3]
        n = m
    return n

def srgb2lin(c): return c  # colours stay as authored (the game's colours are sRGB-ish too)

# ---------- one character ----------
def convert(g, skin_i, prims, table, name, cat, fem):
    j = g.j; skin = j['skins'][skin_i]
    joints = skin['joints']; IBM = g.acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    JW = [g.W[n] for n in joints]
    names = [jname(j['nodes'][n].get('name', '')) for n in joints]
    # 3ds Max renames copied skeletons unpredictably (Spine1 -> Spine003, Finger0 -> Finger012):
    # the skins share one joint order, so take the names from the first skin by position
    raw = [j['nodes'][n].get('name', '') for n in joints]
    keep = [k for k, r in enumerate(raw) if not re.search(r'_\d+_\d+$', r)]
    base = [jname(j['nodes'][n].get('name', '')) for n in j['skins'][0]['joints']]
    if skin_i and len(keep) == len(base):
        for k, b in zip(keep, base): names[k] = b
    pos_of = {nm: JW[i][:3, 3] for i, nm in enumerate(names)}
    row_of = {}
    for r in table:
        for s in r[1]: row_of[s] = r
    jrow = [row_of.get(nm) for nm in names]
    # a joint with no row (fingers, toe tips, extra neck bones) moves with its nearest mapped parent
    par = {c: i for i, nd in enumerate(j['nodes']) for c in nd.get('children', [])}
    ji = {n: k for k, n in enumerate(joints)}
    for k, n in enumerate(joints):
        p = n
        while jrow[k] is None and p in par:
            p = par[p]
            if p in ji and jrow[ji[p]] is not None and jname(j['nodes'][p].get('name', '')) in row_of:
                jrow[k] = jrow[ji[p]]
    missing = [nm for nm, r in zip(names, jrow) if r is None]
    # global line-up: legs to the game's leg length, turned so left is left, hips over the game's hips
    lt = 'bip L Thigh' if 'bip L Thigh' in pos_of else 'thigh.L'
    rt, lf, rf = lt.replace('L', 'R'), lt.replace('Thigh', 'Foot').replace('thigh', 'foot'), None
    rf = lf.replace('L', 'R')
    s_leg = ((pos_of[lt] + pos_of[rt]) / 2 - (pos_of[lf] + pos_of[rf]) / 2)[1]
    t_leg = ((THEAD['thigh.L'] + THEAD['thigh.R']) / 2 - (THEAD['foot.L'] + THEAD['foot.R']) / 2)[1]
    sc = t_leg / s_leg
    sl = pos_of[lt] - pos_of[rt]; tl = THEAD['thigh.L'] - THEAD['thigh.R']
    yaw = math.atan2(tl[0], tl[2]) - math.atan2(sl[0], sl[2])
    cy, sy = math.cos(yaw), math.sin(yaw); RY = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    s_hip = (pos_of[lt] + pos_of[rt]) / 2; t_hip = (THEAD['thigh.L'] + THEAD['thigh.R']) / 2
    G = lambda p: RY @ (p - s_hip) * sc + t_hip
    # per game bone: the turn and stretch from the source span onto the game span
    xfm = {}
    def rot_between(a, b):
        if np.linalg.norm(a) < 1e-6 or np.linalg.norm(b) < 1e-6: return np.eye(3)
        a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(a @ b)
        if c < -0.9999: return -np.eye(3)
        K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
        return np.eye(3) + K + K @ K / (1 + c)
    for r in table:
        tb, _, (sa, sb), (ta, tb2), fol = r
        if sa not in pos_of: continue
        As, At = G(pos_of[sa]), THEAD[ta]
        if sb and sb in pos_of and tb2:
            Bs, Bt = G(pos_of[sb]), THEAD[tb2]
            R = rot_between(Bs - As, Bt - At); k = float(np.clip(np.linalg.norm(Bt - At) / max(1e-6, np.linalg.norm(Bs - As)), 0.75, 1.35))
            d = (Bt - At) / np.linalg.norm(Bt - At)
            xfm[tb] = (As, At, R, k, d)
    for r in table:
        tb, fol = r[0], r[4]
        if fol and r[2][0] in pos_of and fol in xfm:
            _, _, R, _, d = xfm[fol]; xfm[tb] = (G(pos_of[r[2][0]]), THEAD[r[3][0]], R, 1.0, d)
    segs = {}
    for pr in prims:
        a = pr['attributes']
        P = g.acc(a['POSITION']); N = g.acc(a['NORMAL']); J = g.acc(a['JOINTS_0']).astype(int); Wt = g.acc(a['WEIGHTS_0'])
        I = g.acc(pr['indices']).reshape(-1)
        mat = j['materials'][pr['material']] if 'material' in pr else {}
        pbr = mat.get('pbrMetallicRoughness', {}); fac = np.array(pbr.get('baseColorFactor', [1, 1, 1, 1])[:3])
        tex = pbr.get('baseColorTexture'); UV = g.acc(a['TEXCOORD_0']) if tex and 'TEXCOORD_0' in a else None
        img = g.image(tex['index']) if tex else None
        dom = J[np.arange(len(J)), np.argmax(Wt, 1)]
        vmap = {}
        for t in range(0, len(I), 3):
            vs = I[t:t + 3]; rows = [jrow[dom[v]] for v in vs]
            if any(r is None for r in rows): continue
            tbs = [r[0] for r in rows]
            tb = tbs[0] if tbs[0] in (tbs[1], tbs[2]) else tbs[1] if tbs[1] == tbs[2] else tbs[0]
            if tb not in xfm: continue
            S = segs.setdefault(tb, {'P': [], 'N': [], 'C': [], 'I': [], 'map': {}})
            As, At, R, k, d = xfm[tb]; k_ = RB[tb]; Ti = TINV[k_]
            for v in vs:
                key = (id(pr), int(v))
                if key not in S['map']:
                    jj = dom[v]; M = JW[jj] @ IBM[jj]
                    p = (M @ np.append(P[v], 1))[:3]; n = M[:3, :3] @ N[v]
                    q = G(p) - As; q = R @ q; q = q + d * (q @ d) * (k - 1); q = At + q
                    n = R @ (RY @ n)
                    lp = (Ti @ np.append(q, 1))[:3] * SCALE; ln_ = Ti[:3, :3] @ n; ln_ /= max(1e-9, np.linalg.norm(ln_))
                    if img is not None:
                        u, w = UV[v]; h, wd = img.shape[:2]
                        col = img[int((w % 1) * h) % h, int((u % 1) * wd) % wd] * fac
                    else: col = fac
                    S['map'][key] = len(S['P'])
                    S['P'].append(lp); S['N'].append(ln_); S['C'].append(col)
                S['I'].append(S['map'][key])
    b64 = lambda arr, dt: base64.b64encode(np.asarray(arr).astype(dt).tobytes()).decode()
    out = {}
    nv = 0
    for tb, S in segs.items():
        P_ = np.round(np.array(S['P']) * 1000); N_ = np.round(np.array(S['N']) * 127); C_ = np.round(np.clip(np.array(S['C']), 0, 1) * 255)
        # one vertex per position and colour (the game cuts the triangles apart again for flat facets)
        U, inv = np.unique(np.hstack([P_, C_]), axis=0, return_inverse=True); inv = inv.reshape(-1)
        P_, C_, I_ = U[:, :3], U[:, 3:], inv[np.array(S['I'])]
        out[RB[tb]] = {'v': b64(P_, '<i2'), 'c': b64(C_, 'u1'), 'i': b64(I_, '<u2')}   # normals: worked out in the game
        nv += len(S['P'])
    print(f'{name:22s} {cat:4s} pieces {len(out):2d} verts {nv:5d} ' + ','.join(sorted(segs)) + (f'  (no bone for {missing})' if missing else ''))
    return {'name': name, 'cat': cat, 'fem': fem, 'seg': out}

def chars_by_skin(g):
    j = g.j; by = {}
    for nd in j['nodes']:
        if 'mesh' in nd and 'skin' in nd: by.setdefault(nd['skin'], []).extend(j['meshes'][nd['mesh']]['primitives'])
    return by

MODELS = []
def take(fn, table, pick):
    g = GLB(os.path.join(SRC_DIR, fn)); by = chars_by_skin(g)
    for skin_i, (name, cat, fem) in pick.items():
        if skin_i in by: MODELS.append(convert(g, skin_i, by[skin_i], table, name, cat, fem))

take('f2616c6a06c44841bf1ddf5e9486571e/m.glb', BIPED, {0: ('nu_ao_hoa', 'civ', 1), 1: ('nu_toc_cam', 'civ', 1), 2: ('nam_ao_phong', 'civ', 0), 3: ('nam_kinh', 'civ', 0),
     4: ('bac_si', 'civ', 0), 5: ('ba_cu', 'civ', 1), 6: ('be_trai', 'kid', 0), 7: ('nu_cong_an', 'cop', 1)})
take('cf7b9b312db4400c9d99ed40739b411a/m.glb', RIGIFY, {i: ('dan_%d' % i, 'civ', 0) for i in range(3, 11)})   # 0-2 and 11 came out grey
take('d9bcfdd88f5348549bc947226af7c314/m.glb', BIPED, {i: ('zombie_%d' % i, 'zom', 1 if i < 5 else 0) for i in range(10)})

js = '''/* =====================================================================
   3o-sfpeople.js: people from Sketchfab on the game's skeleton, made by tools/make-sfpeople.py (do not edit by hand)
   "Low Poly People Free Sample Pack", "Polyart Zombies with Animations Free Pack" by denysalmaral (Sketchfab Free Standard);
   "All Characters" by RachelC04 (CC BY 4.0). Credited in the THÔNG TIN screen.
   ===================================================================== */
const SFP = ''' + json.dumps(MODELS, separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, 'src', '3o-sfpeople.js'), 'w', encoding='utf8').write(js)
print('src/3o-sfpeople.js', len(js) // 1024, 'KB')
