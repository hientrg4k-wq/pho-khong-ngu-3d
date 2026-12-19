#!/usr/bin/env python3
"""make-vnhouse.py <download folder>: writes src/3p-vnhouse.js (VNH) from Sketchfab glb files.
"Low Poly Vietnamese Urban/Tube House [Game Ready]" by rimichama (CC BY 4.0; credited in THÔNG TIN).
Each model: <folder>/<uid>/m.glb. Materials are flat colours (no textures): kept by name.
Output like KIT (3m-kit.js): box mn/mx, p (Uint16 x3 in the box), m (Uint8 material), i (Uint16).
Turned so the front (door side) faces -Z, +Y up, metres."""
import sys, os, json, struct, base64, glob
import numpy as np

def lin2s(c):
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

def load(fn):
    b = open(fn, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + l]); off = 20 + l; bl = struct.unpack('<I', b[off:off + 4])[0]; bin_ = b[off + 8:off + 8 + bl]
    return j, bin_

def acc(j, bin_, k):
    a = j['accessors'][k]; bv = j['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    st = bv.get('byteStride', 0); o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    isz = np.dtype(dt).itemsize * n
    if st and st != isz:
        raw = np.frombuffer(bin_, np.uint8, a['count'] * st, o).reshape(-1, st)[:, :isz].copy()
        return raw.view(dt).reshape(-1, n)
    return np.frombuffer(bin_, dt, a['count'] * n, o).reshape(-1, n).astype(np.float64 if dt == np.float32 else np.int64)

def mat4(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    M = np.eye(4)
    if 'scale' in n: M = np.diag(list(n['scale']) + [1]) @ M
    if 'rotation' in n:
        x, y, z, w = n['rotation']
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        R4 = np.eye(4); R4[:3, :3] = R; M = R4 @ M
    if 'translation' in n: T = np.eye(4); T[:3, 3] = n['translation']; M = T @ M
    return M

# sRGB guesses by name (for materials with no colour), first match wins
GUESS = [('gold', (0.86, 0.72, 0.45)), ('blue', (0.45, 0.53, 0.62)), ('rattan', (0.62, 0.47, 0.3)), ('wood', (0.56, 0.38, 0.23)),
         ('black', (0.16, 0.16, 0.17)), ('dark', (0.3, 0.31, 0.33)), ('beige', (0.86, 0.79, 0.66)), ('cobble', (0.56, 0.54, 0.5)),
         ('white', (0.92, 0.92, 0.9)), ('grey', (0.62, 0.63, 0.64)), ('gray', (0.62, 0.63, 0.64)), ('slate', (0.42, 0.44, 0.47)),
         ('marble', (0.84, 0.82, 0.78)), ('terrazzo', (0.7, 0.68, 0.64)), ('stone', (0.75, 0.73, 0.68)), ('tile', (0.6, 0.58, 0.55))]
def s2lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def guess(nm):
    for k, c in GUESS:
        if k in nm: return [s2lin(c[0]), s2lin(c[1]), s2lin(c[2]), 1]
    return [0.6, 0.6, 0.6, 1]

FRONT = ('door', 'entrance', 'shutter', 'gate', 'step', 'apron', 'garage')
def model(fn, MATS):
    j, bin_ = load(fn); P, MI, I, frontPts = [], [], [], []
    mats = j.get('materials', [])
    def matIndex(mi):
        m = mats[mi] if mi is not None and mi < len(mats) else {}
        nm = (m.get('name') or 'mat').replace('Mat_', '').lower()
        pb = m.get('pbrMetallicRoughness', {}); c = pb.get('baseColorFactor')
        if not c: c = guess(nm)   # some materials have no colour (textures dropped): from the name
        em = m.get('emissiveFactor') or [0, 0, 0]
        if max(em) > 0.3: c = [max(c[0], em[0]), max(c[1], em[1]), max(c[2], em[2]), 1]; nm = 'light'
        if c[3] < 0.6 or 'glass' in nm: nm = 'glass'
        col = [round(lin2s(c[k]), 3) for k in range(3)]
        key = ('vn_' + nm, *col)
        if key not in MATS: MATS.append(key)
        return MATS.index(key), nm
    def walk(ni, M):
        n = j['nodes'][ni]; W = M @ mat4(n)
        if 'mesh' in n:
            for pr in j['meshes'][n['mesh']]['primitives']:
                if pr.get('mode', 4) != 4: continue
                pos = acc(j, bin_, pr['attributes']['POSITION'])[:, :3]
                pos = (np.hstack([pos, np.ones((len(pos), 1))]) @ W.T)[:, :3]
                idx = acc(j, bin_, pr['indices']).ravel() if 'indices' in pr else np.arange(len(pos))
                mi, nm = matIndex(pr.get('material'))
                b = sum(len(p) for p in P); P.append(pos); MI.append(np.full(len(pos), mi)); I.append(idx + b)
                if any(f in (n.get('name') or '').lower() or f in nm for f in FRONT): frontPts.append(pos)
        for c in n.get('children', []): walk(c, W)
    sc = j['scenes'][j.get('scene', 0)]
    for r in sc['nodes']: walk(r, np.eye(4))
    P = np.vstack(P); MI = np.concatenate(MI); I = np.concatenate(I)
    # ground at y 0, middle at x/z 0
    mn, mx = P.min(0), P.max(0); P = P - [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]
    # front toward -Z: the door/step side
    if frontPts:
        F = np.vstack(frontPts) - [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]
        cx, cz = F[:, 0].mean() / (mx[0] - mn[0]), F[:, 2].mean() / (mx[2] - mn[2])
    else: cx, cz = 0, 0.5
    if abs(cx) > abs(cz): ang = 'x+' if cx > 0 else 'x-'
    else: ang = 'z+' if cz > 0 else 'z-'
    x, z = P[:, 0].copy(), P[:, 2].copy()
    if ang == 'z+': P[:, 0], P[:, 2] = -x, -z
    elif ang == 'x+': P[:, 0], P[:, 2] = z, -x
    elif ang == 'x-': P[:, 0], P[:, 2] = -z, x
    if ang in ('z+', 'x-') and False: pass
    # mirrored turns flip the winding: none here (rotations only)
    # one vertex per (position, material): dedupe
    key = np.hstack([np.round(P, 4), MI[:, None]])
    u, inv = np.unique(key, axis=0, return_inverse=True)
    P2, M2, I2 = u[:, :3], u[:, 3].astype(int), inv.ravel()[I]
    tri = I2.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    mn, mx = P2.min(0), P2.max(0); q = np.round((P2 - mn) / np.maximum(mx - mn, 1e-6) * 65535).astype('<u2')
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {'mn': [round(float(v), 4) for v in mn], 'mx': [round(float(v), 4) for v in mx], 'p': b64(q), 'm': b64(M2.astype(np.uint8)), 'i': b64(tri.astype('<u2'))}, ang, len(P2), len(tri)

def main():
    src = sys.argv[1]; MATS = []; models = {}
    for k, fn in enumerate(sorted(glob.glob(os.path.join(src, '*', 'm.glb')))):
        m, ang, nv, nt = model(fn, MATS); models['vn_%d' % k] = m
        print('vn_%d' % k, os.path.basename(os.path.dirname(fn)), 'front', ang, 'size', [round(float(m['mx'][i] - m['mn'][i]), 1) for i in range(3)], nv, 'v', nt, 't')
    out = {'mats': [list(x) for x in MATS], 'models': models}
    hdr = ("'use strict';\n/* =====================================================================\n"
           "   3p-vnhouse.js: GENERATED by tools/make-vnhouse.py. Do not edit.\n"
           "   \"Low Poly Vietnamese Urban/Tube House [Game Ready]\" by rimichama (Sketchfab, CC BY 4.0).\n"
           "   VNH.mats [name, r, g, b] sRGB; VNH.models like KIT.models (front -Z, metres, ground y 0).\n"
           "   ===================================================================== */\n")
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', '3p-vnhouse.js')
    open(dst, 'w').write(hdr + 'const VNH = ' + json.dumps(out, separators=(',', ':')) + ';\n')
    print('mats', len(MATS), 'bytes', os.path.getsize(dst))
main()
