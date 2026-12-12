#!/usr/bin/env python3
"""Real streets and buildings of Trâu Quỳ and Bát Tràng (Gia Lâm, Hà Nội) -> src/1a-towns.js

Data: OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0: openstreetmap.org/copyright), downloaded
from the main OSM API (api.openstreetmap.org/api/0.6/map) in 0.01-degree tiles.

Each town is a crop of the real map, mirrored east-west like the Gia Lâm terrain (1a-gialam.js, the
strait between the city and the mainland plays the Red River, so real east is game west) and scaled by
k game units a real metre. Cars and people are 1 unit = 10 cm, so at k ~2 the towns are squeezed about
5 times: buildings keep their real footprint and direction (scaled), streets their real course, but
streets are drawn at a drivable game width and the buildings in the way are cut back or left out.

  roads:  polylines; 'traffic' ones (Đường/Phố and bigger) become a road graph the AI drives on;
          lanes (ngõ, ngách, unnamed) are drawn and drivable but have no AI traffic.
  bld:    oriented boxes: centre, half sizes, angle, height, style.
  conn:   straight axis-aligned roads from a town node out to the mainland roads (1b-land.js).

Usage: python3 tools/make-towns.py [tile folder]   (downloads missing tiles with curl)
"""
import base64, glob, json, math, os, re, subprocess, sys, zlib
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', '1a-towns.js')

# game layout these towns have to fit (1-core.js / 1b-land.js)
CAUSE = [1320, 4840]; RW = 46; LX_NS = -3600
BASE = (-3500, 4110, -2960, 4760); ARENA = (-2190, 2860, -790, 4260)   # 1b-land.js ARENA: the square disputed ground
EXCL = [  # x0, y0, x1, y1: kept clear of town roads and buildings
    (BASE[0] - 60, BASE[1] - 60, BASE[2] + 60, CAUSE[1]),            # army base and its driveway
    (ARENA[0] - 110, ARENA[1] - 110, ARENA[2] + 110, ARENA[3] + 110),   # a clear strip round it (Trẻ Trâu ride round)
    (-1400 - 40, ARENA[3], -1400 + 40, CAUSE[1]), (-950 - 40, CAUSE[0], -950 + 40, ARENA[1]),   # its dirt roads
    (-1e5, CAUSE[0] - RW - 14, 1e5, CAUSE[0] + RW + 14), (-1e5, CAUSE[1] - RW - 14, 1e5, CAUSE[1] + RW + 14),
    (LX_NS - RW - 14, -1e5, LX_NS + RW + 14, 1e5),
]
# crop (lat0, lon0, lat1, lon1), scale k (game units a real metre), game centre; OSM tiles to read
TOWNS = [
    dict(key='tq', name='Trâu Quỳ', label='THỊ TRẤN TRÂU QUỲ', crop=(21.0090, 105.9315, 21.0222, 105.9410), k=1.9, cx=-2532, cy=3396,
         tiles=(21.003, 105.920, 3, 4), conn=['N', 'S', 'W', 'W2']),
    dict(key='bt', name='Bát Tràng', label='LÀNG GỐM BÁT TRÀNG', crop=(20.9745, 105.9085, 20.9830, 105.9206), k=1.7, cx=-1769, cy=5737,
         tiles=(20.970, 105.900, 2, 3), conn=['N', 'Y6200']),
]
W_CLASS = dict(trunk=40, primary=36, secondary=32, tertiary=28, road=24, lane=10, ped=8)
TRAFFIC_W = 24
LANE_PREFIX = ('ngõ', 'ngách', 'hẻm', 'xóm', 'thôn', 'tổ', 'khu', 'lối', 'đi ')

# ---------- download + parse ----------
def tiles_of(t, folder):
    la0, lo0, nla, nlo = t['tiles']; out = []
    for a in range(nla):
        for b in range(nlo):
            la, lo = round(la0 + a * 0.01, 3), round(lo0 + b * 0.01, 3)
            f = os.path.join(folder, f"{t['key']}_{la:.3f}_{lo:.3f}.osm")
            if not (os.path.exists(f) and b'</osm>' in open(f, 'rb').read()[-200:]):
                url = f'https://api.openstreetmap.org/api/0.6/map?bbox={lo},{la},{lo + 0.01:.4f},{la + 0.01:.4f}'
                subprocess.run(['curl', '-sS', '-m', '180', '-A', 'pkn3d-mapbuilder/1.0', '-o', f, url], check=True)
            out.append(f)
    return out

def parse(files):
    nodes, ways, pois = {}, {}, []
    for f in files:
        r = ET.parse(f).getroot()
        for n in r.iter('node'):
            ll = (float(n.get('lat')), float(n.get('lon'))); nodes[n.get('id')] = ll
            t = {x.get('k'): x.get('v') for x in n.iter('tag')}
            if 'name' in t: pois.append((ll, t))
        for w in r.iter('way'):
            ways[w.get('id')] = ([x.get('ref') for x in w.iter('nd')], {x.get('k'): x.get('v') for x in w.iter('tag')})
    return nodes, ways, pois

# ---------- geometry ----------
def dseg(px, py, ax, ay, bx, by):
    sx, sy = bx - ax, by - ay; l2 = sx * sx + sy * sy
    t = 0 if l2 < 1e-9 else max(0, min(1, ((px - ax) * sx + (py - ay) * sy) / l2))
    return math.hypot(px - ax - sx * t, py - ay - sy * t), t

def dpoly(px, py, P):
    best = (1e18, 0, 0)
    for i in range(len(P) - 1):
        d, t = dseg(px, py, *P[i], *P[i + 1])
        if d < best[0]: best = (d, i, t)
    return best

def densify(P, step):
    out = [P[0]]
    for i in range(len(P) - 1):
        (ax, ay), (bx, by) = P[i], P[i + 1]; n = max(1, int(math.hypot(bx - ax, by - ay) / step))
        for k in range(1, n + 1): out.append((ax + (bx - ax) * k / n, ay + (by - ay) * k / n))
    return out

def simplify(P, tol):
    if len(P) < 3: return P
    (ax, ay), (bx, by) = P[0], P[-1]; dm, im = 0, 0
    for i in range(1, len(P) - 1):
        d, _ = dseg(*P[i], ax, ay, bx, by)
        if d > dm: dm, im = d, i
    if dm <= tol: return [P[0], P[-1]]
    return simplify(P[:im + 1], tol)[:-1] + simplify(P[im:], tol)

def hull(pts):
    pts = sorted(set(pts))
    if len(pts) < 3: return pts
    cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def min_rect(pts):
    H = hull(pts); best = None
    if len(H) < 3: return None
    for i in range(len(H)):
        (ax, ay), (bx, by) = H[i], H[(i + 1) % len(H)]
        a = math.atan2(by - ay, bx - ax); c, s = math.cos(a), math.sin(a)
        us = [x * c + y * s for x, y in H]; vs = [-x * s + y * c for x, y in H]
        area = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or area < best[0]:
            mu, mv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
            best = (area, mu * c - mv * s, mu * s + mv * c, (max(us) - min(us)) / 2, (max(vs) - min(vs)) / 2, a)
    _, cx, cy, hx, hy, a = best
    # keep the angle in (-pi/2, pi/2] with hx along it
    while a <= -math.pi / 2: a += math.pi
    while a > math.pi / 2: a -= math.pi
    return [cx, cy, hx, hy, a]

def area_poly(P):
    return abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))) / 2

def rect_seg_dist(b, ax, ay, bx, by):
    """distance from segment a-b to the oriented box b = [cx, cy, hx, hy, ang]"""
    cx, cy, hx, hy, a = b; c, s = math.cos(a), math.sin(a)
    L = lambda x, y: ((x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c)
    (ux, uy), (vx, vy) = L(ax, ay), L(bx, by)
    # segment against the axis-aligned box [-hx,hx]x[-hy,hy]: clip
    t0, t1, dx, dy = 0.0, 1.0, vx - ux, vy - uy; hit = True
    for p, q in ((-dx, ux + hx), (dx, hx - ux), (-dy, uy + hy), (dy, hy - uy)):
        if abs(p) < 1e-12:
            if q < 0: hit = False; break
        else:
            r = q / p
            if p < 0: t0 = max(t0, r)
            else: t1 = min(t1, r)
            if t0 > t1: hit = False; break
    if hit: return 0.0
    d = min(math.hypot(max(abs(x) - hx, 0), max(abs(y) - hy, 0)) for x, y in ((ux, uy), (vx, vy)))
    for x, y in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)): d = min(d, dseg(x, y, ux, uy, vx, vy)[0])
    return d

def corners(b):
    cx, cy, hx, hy, a = b; c, s = math.cos(a), math.sin(a)
    return [(cx + c * u - s * v, cy + s * u + c * v) for u, v in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy))]

# ---------- terrain (river) ----------
def load_glam():
    src = open(os.path.join(ROOT, 'src', '1a-gialam.js'), encoding='utf8').read()
    m = re.search(r"x0: (-?\d+), y0: (-?\d+), x1: (-?\d+), y1: (-?\d+), s: (\d+), nx: (\d+), ny: (\d+), b64: '([^']+)'", src)
    x0, y0, x1, y1, s, nx, ny = map(int, m.groups()[:7]); raw = base64.b64decode(m.group(8))
    h = [v - 256 if v > 127 else v for v in raw]
    def at(x, y):
        i, j = round((x - x0) / s), round((y - y0) / s)
        if i < 0 or j < 0 or i >= nx or j >= ny: return 0
        return h[i + j * nx]
    return at

# ---------- one town ----------
def build(t, nodes, ways, pois, glam):
    la0, lo0, la1, lo1 = t['crop']; lac, loc = (la0 + la1) / 2, (lo0 + lo1) / 2
    k, mla, mlo = t['k'], 111320.0, 111320.0 * math.cos(math.radians(lac))
    G = lambda ll: (t['cx'] - (ll[1] - loc) * mlo * k, t['cy'] - (ll[0] - lac) * mla * k)
    bx0, bx1 = G((lac, lo1))[0], G((lac, lo0))[0]; by0, by1 = G((la1, loc))[1], G((la0, loc))[1]
    box = (bx0, by0, bx1, by1)
    def ok(x, y, m=0):
        if not (bx0 + 8 - m < x < bx1 - 8 + m and by0 + 8 - m < y < by1 - 8 + m): return False
        if any(e[0] - m < x < e[2] + m and e[1] - m < y < e[3] + m for e in EXCL): return False
        return glam(x, y) > -6
    # roads
    raw = []
    for wid, (nd, tg) in ways.items():
        hw = tg.get('highway'); name = tg.get('name', '')
        if not hw or hw.endswith('_link') or tg.get('area') == 'yes': continue
        if hw in ('trunk', 'primary', 'secondary', 'tertiary'): cl = hw
        elif hw in ('residential', 'unclassified'):
            cl = 'road' if name and not name.lower().startswith(LANE_PREFIX) else 'lane'
        elif hw == 'living_street' or (hw == 'service' and name): cl = 'lane'
        elif hw == 'pedestrian': cl = 'ped'
        else: continue
        P = [G(nodes[i]) for i in nd if i in nodes]
        if len(P) >= 2: raw.append(dict(id=int(wid), cl=cl, w=W_CLASS[cl], n=name, P=P, one=tg.get('oneway') == 'yes'))
    # dual carriageways (two one-way roads side by side) become one road down the middle
    big = [r for r in raw if r['cl'] in ('trunk', 'primary', 'secondary')]
    def heading(r): return (r['P'][-1][0] - r['P'][0][0], r['P'][-1][1] - r['P'][0][1])
    side = {}
    for a in big:
        S = densify(a['P'], 20); ha = heading(a)
        opp = [b for b in big if b is not a and b['n'] == a['n'] and ha[0] * heading(b)[0] + ha[1] * heading(b)[1] < 0]
        near = sum(min((dpoly(x, y, b['P'])[0] for b in opp), default=1e9) < 52 for x, y in S)
        if opp and near > 0.5 * len(S): side[a['id']] = ha[0] > 0 or (ha[0] == 0 and ha[1] > 0)     # True: kept
    drop = [r for r in big if side.get(r['id']) is False]
    for a in big:
        if side.get(a['id']) is not True: continue
        mid = []
        for x, y in densify(a['P'], 20):
            bd = None
            for b in drop:
                d, i, tt = dpoly(x, y, b['P'])
                if d < 56 and (bd is None or d < bd[0]): (px, py), (qx, qy) = b['P'][i], b['P'][i + 1]; bd = (d, px + (qx - px) * tt, py + (qy - py) * tt)
            mid.append(((x + bd[1]) / 2, (y + bd[2]) / 2) if bd else (x, y))
        a['P'] = mid; a['w'] += 6
    for r in drop: r['gone'] = True
    raw = [r for r in raw if not r.get('gone')]
    # clip to the crop and out of the kept-clear places, simplify
    roads = []
    for r in raw:
        S = densify(r['P'], 5); run = []
        for p in S + [None]:
            if p is not None and ok(*p):
                run.append(p); continue
            if len(run) >= 2 and math.hypot(run[-1][0] - run[0][0], run[-1][1] - run[0][1]) > 30:
                roads.append(dict(r, P=simplify(run, 3.5)))
            run = []
    # ---------- traffic graph (planar: junctions where roads cross or end on another road) ----------
    T = [r for r in roads if r['w'] >= TRAFFIC_W]
    cuts = [set() for _ in T]   # (segment index, t) cut points per road
    pts = [[] for _ in T]       # list of (seg, t, x, y)
    def segx(p1, p2, p3, p4):
        d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0])
        if abs(d) < 1e-9: return None
        u = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d
        v = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d
        return (u, v) if -1e-6 <= u <= 1 + 1e-6 and -1e-6 <= v <= 1 + 1e-6 else None
    for i, A in enumerate(T):
        for j in range(i + 1, len(T)):
            B = T[j]
            for a in range(len(A['P']) - 1):
                for b in range(len(B['P']) - 1):
                    x = segx(A['P'][a], A['P'][a + 1], B['P'][b], B['P'][b + 1])
                    if x:
                        u, v = x; X = A['P'][a][0] + (A['P'][a + 1][0] - A['P'][a][0]) * u; Y = A['P'][a][1] + (A['P'][a + 1][1] - A['P'][a][1]) * u
                        pts[i].append((a, u, X, Y)); pts[j].append((b, v, X, Y))
    # T-junctions: a road ending near another road joins it
    for i, A in enumerate(T):
        for end in (0, -1):
            ex, ey = A['P'][end]; best = None
            for j, B in enumerate(T):
                if j == i: continue
                d, s, tt = dpoly(ex, ey, B['P'])
                if d < B['w'] + 16 and (best is None or d < best[0]): best = (d, j, s, tt)
            if best and best[0] > 0.5:
                d, j, s, tt = best; (px, py), (qx, qy) = T[j]['P'][s], T[j]['P'][s + 1]
                X, Y = px + (qx - px) * tt, py + (qy - py) * tt
                pts[j].append((s, tt, X, Y))
                if end == 0: A['P'] = [(X, Y)] + A['P']
                else: A['P'] = A['P'] + [(X, Y)]
                # shift this road's own cut indices if a point went in front
                if end == 0: pts[i] = [(q[0] + 1, q[1], q[2], q[3]) for q in pts[i]]
    # 'Y<n>' connectors: the westmost traffic road crossing y = n gets a node there (joined to the highway)
    ycut = {}
    for sd in t['conn']:
        if not sd.startswith('Y'): continue
        yl = int(sd[1:]); best = None
        for i, A in enumerate(T):
            for a in range(len(A['P']) - 1):
                (ax, ay), (bx2, by2) = A['P'][a], A['P'][a + 1]
                if (ay - yl) * (by2 - yl) < 0:
                    u = (yl - ay) / (by2 - ay); X = ax + (bx2 - ax) * u
                    if best is None or (-A['w'], X) < (-best[4], best[0]): best = (X, i, a, u, A['w'])
        if best:
            X, i, a, u, _ = best; pts[i].append((a, u, X, yl)); ycut[sd] = (X, yl)
    # vertices along each road: its own points + cuts, then merge close ones (union-find)
    V = []          # [x, y]
    seq = []        # per road: list of vertex ids
    for i, A in enumerate(T):
        items = [(s, 0.0, x, y, False) for s, (x, y) in enumerate(A['P'])] + [(s, u, x, y, True) for s, u, x, y in pts[i]]
        items.sort(key=lambda q: (q[0], q[1]))
        ids = []
        for s, u, x, y, j in items: V.append([x, y, j]); ids.append(len(V) - 1)
        seq.append(ids)
    par = list(range(len(V)))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    # junction points merge within 26, everything within 2
    for a in range(len(V)):
        for b in range(a + 1, len(V)):
            lim = 26 if V[a][2] and V[b][2] else 2
            if abs(V[a][0] - V[b][0]) < lim and abs(V[a][1] - V[b][1]) < lim and math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]) < lim: par[f(a)] = f(b)
    groups = {}
    for a in range(len(V)): groups.setdefault(f(a), []).append(a)
    gid, NV = {}, []
    for r, mem in groups.items():
        gid[r] = len(NV); NV.append([sum(V[m][0] for m in mem) / len(mem), sum(V[m][1] for m in mem) / len(mem)])
    E = {}
    for i, ids in enumerate(seq):
        chain = []
        for v in ids:
            g = gid[f(v)]
            if not chain or chain[-1] != g: chain.append(g)
        for a, b in zip(chain, chain[1:]):
            key = (min(a, b), max(a, b)); E[key] = max(E.get(key, 0), T[i]['w'])
    # drop very short degree-2 vertices (straight bits) to keep edges at least ~22 long
    def adj():
        A = {}
        for (a, b) in E: A.setdefault(a, set()).add(b); A.setdefault(b, set()).add(a)
        return A
    changed = True
    while changed:
        changed = False; A = adj()
        for v, nb in A.items():
            if len(nb) != 2: continue
            a, b = sorted(nb)
            if min(math.hypot(NV[v][0] - NV[a][0], NV[v][1] - NV[a][1]), math.hypot(NV[v][0] - NV[b][0], NV[v][1] - NV[b][1])) < 22 and (min(a, b), max(a, b)) not in E:
                w = max(E.pop((min(a, v), max(a, v))), E.pop((min(b, v), max(b, v)))); E[(min(a, b), max(a, b))] = w; changed = True; break
    # connectors to the mainland roads: the best node near each side, joined by a straight road
    A = adj(); conns = []
    rank = lambda v: max(E[(min(v, u), max(v, u))] for u in A[v])
    def pick(side):
        cand = [v for v in A]
        if side == 'N': cand = [v for v in cand if NV[v][1] < by0 + 260]; key = lambda v: NV[v][1] - rank(v) * 6
        elif side == 'S': cand = [v for v in cand if NV[v][1] > by1 - 260 and NV[v][0] > BASE[2] + 120]; key = lambda v: -NV[v][1] - rank(v) * 6
        else: cand = [v for v in cand if NV[v][0] < bx0 + 260 and not (BASE[1] - 120 < NV[v][1] < CAUSE[1] + 100) and all(abs(NV[v][1] - c['y0']) > 300 for c in conns if c['side'] == 'W')]; key = lambda v: NV[v][0] - rank(v) * 6
        return min(cand, key=key) if cand else None
    for sd in t['conn']:
        side = sd
        if sd.startswith('Y'):
            if sd not in ycut: continue
            X, Y = ycut[sd]; v = min(A, key=lambda q: math.hypot(NV[q][0] - X, NV[q][1] - Y)); NV[v] = [round(X), Y]
            conns.append(dict(n=v, x0=LX_NS, y0=Y, x1=round(X), y1=Y, side='W')); continue
        if side == 'W2': side = 'W'
        v = pick(side)
        if v is None: continue
        x, y = NV[v]
        if side == 'N': row = max(c for c in CAUSE if c < y); conns.append(dict(n=v, x0=round(x), y0=row, x1=round(x), y1=round(y), side=side)); NV[v][0] = round(x)
        elif side == 'S': row = min(c for c in CAUSE if c > y); conns.append(dict(n=v, x0=round(x), y0=round(y), x1=round(x), y1=row, side=side)); NV[v][0] = round(x)
        else: conns.append(dict(n=v, x0=LX_NS, y0=round(y), x1=round(x), y1=round(y), side=side)); NV[v][1] = round(y)
    # dead ends lead nowhere for traffic: pruned (connector nodes stay)
    keep = {c['n'] for c in conns}
    while True:
        A = adj(); dead = [v for v, nb in A.items() if len(nb) == 1 and v not in keep]
        if not dead: break
        for v in dead:
            for u in A[v]: E.pop((min(u, v), max(u, v)), None)
    # only the part joined to the mainland
    A = adj(); seen, st = set(), [c['n'] for c in conns]
    while st:
        v = st.pop()
        if v in seen: continue
        seen.add(v); st.extend(A.get(v, ()))
    E = {e: w for e, w in E.items() if e[0] in seen}
    used = sorted({v for e in E for v in e}); remap = {v: i for i, v in enumerate(used)}
    gnodes = [[round(NV[v][0], 1), round(NV[v][1], 1)] for v in used]
    gedges = [[remap[a], remap[b], w] for (a, b), w in sorted(E.items())]
    conns = [c for c in conns if c['n'] in remap]
    for c in conns: c['n'] = remap[c['n']]
    # connector roads also count when clearing buildings
    allroads = roads + [dict(cl='road', w=TRAFFIC_W + 4, n='', P=[(c['x0'], c['y0']), (c['x1'], c['y1'])]) for c in conns]
    # ---------- buildings ----------
    segs = []   # (ax, ay, bx, by, clearance)
    for r in allroads:
        for i in range(len(r['P']) - 1): segs.append((*r['P'][i], *r['P'][i + 1], r['w'] + (6 if r['w'] >= TRAFFIC_W else 1)))
        # bends of the main streets: cars cut the inside corner, so the houses stand further back there
        if r['w'] >= TRAFFIC_W:
            for i in range(1, len(r['P']) - 1):
                (x0, y0), (x1, y1), (x2, y2) = r['P'][i - 1], r['P'][i], r['P'][i + 1]
                a0, a1 = math.atan2(y1 - y0, x1 - x0), math.atan2(y2 - y1, x2 - x1)
                turn = abs((a1 - a0 + math.pi) % (2 * math.pi) - math.pi)
                if turn > 0.35: segs.append((x1, y1, x1, y1, r['w'] + 8 + min(30, turn * 18)))
    # junctions of the traffic graph: a clear corner for turning cars
    deg = {}; mw = {}
    for a, b2, w in gedges:
        for v in (a, b2): deg[v] = deg.get(v, 0) + 1; mw[v] = max(mw.get(v, 0), w)
    for v, (x, y) in enumerate(gnodes):
        if deg.get(v, 0) != 2: segs.append((x, y, x, y, mw.get(v, TRAFFIC_W) + 16))
    grid = {}
    for si, (ax, ay, bx2, by2, cl) in enumerate(segs):
        for gx in range(int(min(ax, bx2) - cl) // 100, int(max(ax, bx2) + cl) // 100 + 1):
            for gy in range(int(min(ay, by2) - cl) // 100, int(max(ay, by2) + cl) // 100 + 1): grid.setdefault((gx, gy), []).append(si)
    def near_segs(b):
        r = math.hypot(b[2], b[3]) + 50; out = set()
        for gx in range(int(b[0] - r) // 100, int(b[0] + r) // 100 + 1):
            for gy in range(int(b[1] - r) // 100, int(b[1] + r) // 100 + 1): out.update(grid.get((gx, gy), ()))
        return [segs[i] for i in out]
    def clash(b, S): return [s for s in S if rect_seg_dist(b, *s[:4]) < s[4]]
    bld = []; stats = dict(cut=0, drop=0)
    for wid, (nd, tg) in ways.items():
        if 'building' not in tg or tg.get('building') in ('roof', 'construction'): continue
        P = [G(nodes[i]) for i in nd if i in nodes]
        if len(P) < 4: continue
        b = min_rect(P)
        if not b or b[2] < 1.5 or b[3] < 1.5: continue
        if not all(ok(x, y) for x, y in corners(b)): continue
        S = near_segs(b); C = clash(b, S)
        if C:
            # cut the box back from the road: move the side facing it in, a step at a time
            for _ in range(24):
                if not C: break
                s = C[0]; mx, my = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2
                c, sn = math.cos(b[4]), math.sin(b[4]); dx, dy = b[0] - mx, b[1] - my
                # nearest point of the road to the box centre decides the side
                d, tt = dseg(b[0], b[1], *s[:4]); px, py = s[0] + (s[2] - s[0]) * tt, s[1] + (s[3] - s[1]) * tt
                u, v = (px - b[0]) * c + (py - b[1]) * sn, -(px - b[0]) * sn + (py - b[1]) * c
                st = 2.0
                if abs(u) / max(b[2], 1) > abs(v) / max(b[3], 1):
                    sg = 1 if u > 0 else -1; b[2] -= st / 2; b[0] -= sg * c * st / 2; b[1] -= sg * sn * st / 2
                else:
                    sg = 1 if v > 0 else -1; b[3] -= st / 2; b[0] += sg * sn * st / 2; b[1] -= sg * c * st / 2
                if b[2] < 2.5 or b[3] < 2.5: break
                C = clash(b, S)
            if C or b[2] < 2.5 or b[3] < 2.5: stats['drop'] += 1; continue
            stats['cut'] += 1
        rm2 = area_poly(P) / k / k
        lv = tg.get('building:levels', '')
        h = zlib.crc32(wid.encode())
        try: fl = max(1, min(12, int(float(lv))))
        except ValueError:
            r = (h >> 3) % 100
            if rm2 < 140: fl = 2 if r < 25 else 3 if r < 60 else 4 if r < 88 else 5
            elif rm2 < 450: fl = 1 if r < 15 else 2 if r < 55 else 3 if r < 85 else 4
            elif rm2 < 2500: fl = 1 if r < 40 else 2 if r < 80 else 3
            else: fl = 1 if r < 70 else 2
        kind = tg.get('building', 'yes')
        roof = 0
        if fl <= 2 and rm2 < 400 and (h >> 9) % 100 < (40 if t['key'] == 'bt' else 18): roof = 1        # tiled gable
        elif rm2 > 2500 or kind in ('industrial', 'warehouse', 'factory'): roof = 2                     # metal roof
        chim = 1 if t['key'] == 'bt' and fl <= 2 and (h >> 15) % 100 < 5 else 0                          # pottery kiln chimney
        col = (h >> 20) % 12
        bld.append([round(b[0]), round(b[1]), round(b[2] * 10), round(b[3] * 10), round(b[4] * 1000), fl, col + roof * 16 + chim * 64])
    # ---------- labels ----------
    labels = []; seen_n = set()
    PRI = dict(marketplace=9, university=8, college=7, place_of_worship=7, townhall=8, school=5, hospital=6, police=4, kindergarten=2)
    cand = []
    for ll, tg in pois:
        n = tg.get('name', ''); pr = PRI.get(tg.get('amenity'), 0) + (6 if tg.get('historic') else 0) + (5 if tg.get('tourism') in ('attraction', 'museum') else 0)
        if pr: cand.append((pr, n, G(ll)))
    for wid, (nd, tg) in ways.items():
        n = tg.get('name', ''); pr = PRI.get(tg.get('amenity'), 0) + (6 if tg.get('historic') else 0) + (5 if tg.get('tourism') in ('attraction', 'museum') else 0)
        if n and pr and 'building' not in tg or (n and pr and tg.get('amenity')):
            P = [G(nodes[i]) for i in nd if i in nodes]
            if P: cand.append((pr, n, (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))))
    cand.sort(key=lambda c: -c[0])
    for pr, n, (x, y) in cand:
        if n in seen_n or not (bx0 < x < bx1 and by0 < y < by1): continue
        if any(math.hypot(x - l['x'], y - l['y']) < 260 for l in labels): continue
        seen_n.add(n); labels.append(dict(x=round(x), y=round(y), t=n, poi=1))
        if len(labels) >= 10: break
    # street names on the longest stretch of each named traffic road
    best = {}
    for r in roads:
        if r['w'] < TRAFFIC_W or not r['n']: continue
        for i in range(len(r['P']) - 1):
            (ax, ay), (bx2, by2) = r['P'][i], r['P'][i + 1]; L = math.hypot(bx2 - ax, by2 - ay)
            if L > best.get(r['n'], (0,))[0]: best[r['n']] = (L, (ax + bx2) / 2, (ay + by2) / 2, math.atan2(by2 - ay, bx2 - ax))
    for n, (L, x, y, a) in best.items():
        if L < 120: continue
        if a > math.pi / 2: a -= math.pi
        if a < -math.pi / 2: a += math.pi
        labels.append(dict(x=round(x), y=round(y), t=n, a=round(a, 2), street=1))
    out_roads = [dict(w=r['w'], c=r['cl'], n=r['n'], p=[v for q in r['P'] for v in (round(q[0], 1), round(q[1], 1))]) for r in roads]
    print(f"{t['name']}: box {[round(v) for v in box]}, roads {len(roads)} ({len(T)} traffic), graph {len(gnodes)} nodes {len(gedges)} edges, "
          f"buildings {len(bld)} (cut {stats['cut']}, left out {stats['drop']}), labels {len(labels)}, conn {[(c['side'], c['x0'], c['y0'], c['x1'], c['y1']) for c in conns]}")
    return dict(key=t['key'], name=t['name'], label=t['label'], box=[round(v) for v in box], k=k,
                roads=out_roads, nodes=gnodes, edges=gedges, conn=conns, bld=[v for b in bld for v in b], labels=labels)

def main():
    folder = sys.argv[1] if len(sys.argv) > 1 else '/tmp/osm-towns'
    os.makedirs(folder, exist_ok=True)
    glam = load_glam(); res = []
    for t in TOWNS:
        nodes, ways, pois = parse(tiles_of(t, folder))
        res.append(build(t, nodes, ways, pois, glam))
    js = json.dumps(res, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf8') as f:
        f.write('/* Trâu Quỳ and Bát Tràng (Gia Lâm, Hà Nội): real streets and buildings, made by tools/make-towns.py\n'
                '   from OpenStreetMap data (© OpenStreetMap contributors, ODbL 1.0, openstreetmap.org/copyright).\n'
                '   Mirrored east-west and scaled like the Gia Lâm terrain; see the tool. Do not edit by hand. */\n')
        f.write('const TOWNS_RAW = ' + js + ';\n')
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')

if __name__ == '__main__':
    main()
