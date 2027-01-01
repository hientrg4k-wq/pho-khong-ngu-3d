/* =========================================================
   ĐẢO (the user asked for the map to be one island like the big open-world games: a natural coast, the
   parts of the map flowing into each other, not boxes in the sea): one coastline wanders round everything.
   - islandD(x, y): signed distance to the coast (< 0 on land). The coast is a smooth union of the parts of
     the map (Gia Lâm and a new mountain corner north-west of it, everything east of the old strait, the
     south, a mountain peninsula south-west) pushed out by a wandering margin (coastMargin): capes, coves,
     the bay of Hạ Long between the peninsula and the south. Where the parts already had beaches (the
     south's coast, the cross-map road's coast) the sea stays close.
   - The new land (wild: not inside any part, inContent) carries Gia Lâm's ranges on past its edges
     (hillsRaw in 1b-land.js), falling away towards the flat parts and down to the beaches.
   - WG: heights sampled once on a 40-unit grid lined up with Gia Lâm's (LG), so the two meet exactly;
     wildAt reads it (landHeight, heightAt, the camera). Walls: the sea and the steep hills, in 40-unit runs.
   Mesh: buildIsland in 3r-island.js; map: drawIslandMap in 3e-maps.js.
   ========================================================= */
var ISL_READY = false;
const RNODES = [], REDGES = [], RCHAIN = [];   // the ring road's nodes, edges, and its main line in order
// the parts of the map that stay land, with a rounding radius per corner [nw, ne, sw, se]
const ISL_RECTS = [
  { x0: LAND.x0, x1: LAND.x1, y0: NORTH.y0, y1: LAND.y1, r: [1800, 0, 0, 0] },          // Gia Lâm + the mountain corner
  { x0: LAND.x0 - 1000, x1: LAND.x0 + 300, y0: NORTH.y0 + 400, y1: 9000, r: [1300, 0, 1000, 0] },   // the west coast's range (room for the ring road)
  { x0: LAND.x1, x1: BELT.x1, y0: NORTH.y0, y1: SOUTH.y0, r: [0, 520, 0, 0] },          // the north, the old straits, the city, the east, the belt
  { x0: SOUTH.x0, x1: BELT.x1, y0: SOUTH.y0, y1: SOUTH.y1, r: [0, 0, 520, 520] },       // the south and the belt's coast
  { x0: LAND.x0, x1: -3900, y0: 6000, y1: 10000, r: [0, 0, 1300, 900] },               // the peninsula
  { x0: -3000, x1: BELT.x1, y0: NORTH.y0 - 1900, y1: NORTH.y0 + 200, r: [1500, 1500, 0, 0] },   // the northern range behind the north
];
// the parts themselves (inside: not wild land); the flat ones pull the hills down near them
const ISL_FLAT = [NORTH, SOUTH, { x0: BELT.x0, x1: BELT.x1, y0: BELT.y0, y1: BELT.y1 }, { x0: LAND.x1, x1: BELT.x0, y0: NORTH.y1, y1: SOUTH.y0 }];
const inBox = (B, x, y) => x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1;
const inLandBox = (x, y) => inBox(LAND, x, y);
const inContent = (x, y) => inLandBox(x, y) || ISL_FLAT.some(B => inBox(B, x, y));
function boxDist(B, x, y) { const dx = Math.max(B.x0 - x, 0, x - B.x1), dy = Math.max(B.y0 - y, 0, y - B.y1); return Math.hypot(dx, dy); }
function sdRB(x, y, R) {
  const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, px = x - cx, py = y - cy;
  const r = px > 0 ? (py > 0 ? R.r[3] : R.r[1]) : (py > 0 ? R.r[2] : R.r[0]);
  const qx = Math.abs(px) - (R.x1 - R.x0) / 2 + r, qy = Math.abs(py) - (R.y1 - R.y0) / 2 + r;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// small islands off the coast (drawn as wild land: beach, grass, trees), kept out of the bay of Hạ Long
const ISL_ISLETS = [[-9000, -3600, 260], [-8900, 2400, 180], [-1600, -8900, 300], [4600, -8750, 220], [11900, -2600, 330], [11800, 4300, 210], [12000, 7600, 260], [5200, 11900, 240], [-8300, 10400, 200]];
function islandCore(x, y) {
  let d = sdRB(x, y, ISL_RECTS[0]); for (let k = 1; k < ISL_RECTS.length; k++) d = smin(d, sdRB(x, y, ISL_RECTS[k]), 1100);
  for (const [ix, iy, r] of ISL_ISLETS) { const e = Math.hypot(x - ix, y - iy) - r * (0.8 + 0.4 * vnoise(Math.atan2(y - iy, x - ix) * 1.3 + 9, r, 75)); if (e < d) d = e; }
  return d;
}
// how far the coast lies out from the parts: wandering capes and coves; close by the old beaches
function coastMargin(x, y) {
  let m = 60 + 900 * Math.pow(vnoise(x / 5200, y / 5200, 71), 1.6) + 170 * vnoise(x / 1400, y / 1400, 72) + 60 * vnoise(x / 420, y / 420, 74);
  const w = Math.max(sstep(SOUTH.y1 - 500, SOUTH.y1 - 40, y) * sstep(SOUTH.x0 + 100, SOUTH.x0 + 700, x), sstep(BELT.x1 - 500, BELT.x1 - 40, x) * sstep(8300, 8900, y));
  if (w > 0) m = lerp(m, 50 + 80 * vnoise(x / 700, y / 700, 73), w);
  return Math.max(35, m);
}
function islandD(x, y) {
  if (x >= ISLE.x1) return tienCoastD(x, y);
  const d = islandCore(x, y) - coastMargin(x, y), K = GAME_CONFIG.peninsula;
  if (x < BELT.x1 - K.join || y < TIEN.y0 || y > TIEN.y1) return d;
  return smin(d, tienNeckD(x, y), Math.min(K.join, ISLE.x1 - x));
}
/* ---------- the ring road ---------- */
// ĐƯỜNG VÀNH ĐAI (the user asked for natural roads round the island that pass the scenery): from the north end of
// the cross-map road west through the foothills of the northern range, round the north-west massif, down the
// west coast's mountains, through the peninsula and over the bay of Hạ Long on a long bridge to the south.
// Spurs run to the north's columns and the avenue's end. The hills are cut away along it (islandHills); the
// graph (RNODES, REDGES) is built further down, the mesh in 3r-island.js.
const RING_BR = { y: SY[1], x0: -4150, x1: SOUTH.x0 };   // the bay bridge, straight along the south's middle row
const RING_CP = ISLAND ? [
  [beltRoadX(BELT.y0 + 160), BELT.y0 + 160], [9450, -6250], [8600, -6560], [7300, -6420], [6000, -6650], [4700, -6460], [3500, -6330],
  [2300, -6560], [1000, -6420], [-300, -6600], [-1600, -6420], [-2800, -6050], [-3900, -5500], [-4900, -4800], [-5800, -3900],
  [-6600, -2800], [-6850, -1500], [-6780, -100], [-6900, 1300], [-6820, 2800], [-6760, 4300], [-6860, 5800], [-6720, 7100],
  [-6300, 8300], [-5500, 9150], [-4650, 9150], [RING_BR.x0, RING_BR.y], [RING_BR.x1, RING_BR.y], [SX[0], RING_BR.y],
] : [];
function ringSpline(cp) {
  const out = [];
  for (let i = 0; i + 1 < cp.length; i++) {
    const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 40));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t3)));
    }
  }
  if (cp.length) out.push(cp[cp.length - 1].slice());
  return out;
}
const RPTS = ringSpline(RING_CP);
// the spurs: [index of the ring point it leaves from, target x, y]; north ones only where the column reaches the
// north's top row and nothing stands in the way
const RSPURS = [];
if (ISLAND) {
  const nearIdx = (fx, fy) => { let b = 0, d = 1e9; RPTS.forEach((p, i) => { const e = Math.hypot(p[0] - fx, p[1] - fy); if (e < d) { d = e; b = i; } }); return b; };
  RSPURS.push([nearIdx(AVE_X0 - 700, AVE_Y), AVE_X0, AVE_Y]);
  for (const x of NX) {
    if (!NNODES.some(n => Math.abs(n.x - x) < 1 && Math.abs(n.y - NY[2]) < 1)) continue;
    let ok = true; for (let y = NY[2] - 40; y > NORTH.y0 - 10 && ok; y -= 20) for (const o of [-RW, 0, RW]) if (circAt(x + o, y, 4) || solidAt(x + o, y)) ok = false;
    if (ok) { let b = 0, d = 1e9; RPTS.forEach((p, i) => { if (p[1] < NORTH.y0 - 200 && Math.abs(p[0] - x) < d) { d = Math.abs(p[0] - x); b = i; } }); RSPURS.push([b, x, NY[2]]); }
  }
}
// distance to the ring road (and its spurs), from a bucket grid of its pieces
const RSEG = [], RSG = new Map(), RSG_S = 400;
{
  const addSeg = (ax, ay, bx, by) => {
    const s = [ax, ay, bx, by]; RSEG.push(s);
    for (let i = Math.floor((Math.min(ax, bx) - 800) / RSG_S); i <= Math.floor((Math.max(ax, bx) + 800) / RSG_S); i++)
      for (let j = Math.floor((Math.min(ay, by) - 800) / RSG_S); j <= Math.floor((Math.max(ay, by) + 800) / RSG_S); j++) { const k = i * 100003 + j; let L = RSG.get(k); if (!L) RSG.set(k, L = []); L.push(s); }
  };
  for (let i = 0; i + 1 < RPTS.length; i++) addSeg(RPTS[i][0], RPTS[i][1], RPTS[i + 1][0], RPTS[i + 1][1]);
  for (const [i, x, y] of RSPURS) addSeg(RPTS[i][0], RPTS[i][1], x, y);
}
function ringDist(x, y) {
  const L = RSG.get(Math.floor(x / RSG_S) * 100003 + Math.floor(y / RSG_S)); if (!L) return 1e9;
  let d = 1e9;
  for (const [ax, ay, bx, by] of L) { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); }
  return d;
}
const onRingBridge = (x, y) => Math.abs(y - RING_BR.y) < HWY + 30 && x > RING_BR.x0 - 300 && x < RING_BR.x1 + 40;
// the ground of the wild land: beach down into the sea, Gia Lâm's ranges carried on west of the old strait
function islandBase(D) { return D < -110 ? 0 : D < 0 ? -6.6 * sstep(-110, 0, D) : Math.max(-24, -6.6 - D * 0.15); }
// (west of the old strait Gia Lâm's ranges run on; elsewhere ranges of their own, highest far from the parts)
function islandHills(x, y, D) {
  if (D > -40) return 0;
  let dF = 1e9; for (const B of ISL_FLAT) dF = Math.min(dF, boxDist(B, x, y));
  // The two shoulders of the avenue are walkable and taper down to the flat eastern peninsula.
  const verge = TIEN.hw + GAME_CONFIG.peninsula.verge;
  const low = x < BELT.x1 || y < TIEN.y0 || y > TIEN.y1 ? 1 : sstep(ISLE.x1 - 100, ISLE.x1 - 600, x) * sstep(verge, verge + 240, tienRoadD(x, y));
  const k = sstep(120, 900, dF) * sstep(40, 700, -D) * low;
  if (k <= 0) return 0;
  const w = sstep(200, -650, x), own = w < 1 ? (200 + 700 * ridged(x, y)) * sstep(150, 1000, dF) : 0;
  // (gentle banks along the ring road through the forest; the east's range is lower: no walls over the road)
  return k * lerp(own * lerp(1, 0.42, sstep(8500, 9300, x)), w > 0 ? hillsRaw(x, y) : 0, w) * sstep(HWY + 50, HWY + lerp(lerp(300, 620, sstep(8500, 9300, x)), 560, w), ringDist(x, y)) * (x > 10000 ? sstep(TIEN.hw + 60, TIEN.hw + 520, tienRoadD(x, y)) : 1);
}
const WG = { s: 40, ox: LAND.x0 - 40 * Math.ceil((LAND.x0 - ISLE.x0) / 40), oy: LAND.y0 - 40 * Math.ceil((LAND.y0 - ISLE.y0) / 40) };
WG.nx = Math.ceil((ISLE.x1 - WG.ox) / WG.s) + 1; WG.ny = Math.ceil((ISLE.y1 - WG.oy) / WG.s) + 1;
WG.h = new Float32Array(WG.nx * WG.ny); WG.d = new Float32Array(WG.nx * WG.ny); WG.m = new Float32Array(WG.nx * WG.ny); WG.f = new Uint8Array(WG.nx * WG.ny);
if (ISLAND) {
  for (let j = 0; j < WG.ny; j++) for (let i = 0; i < WG.nx; i++) {
    const x = WG.ox + i * WG.s, y = WG.oy + j * WG.s, k = i + j * WG.nx, D = islandD(x, y);
    WG.d[k] = D;
    if (inLandBox(x, y)) { WG.f[k] = 2; WG.h[k] = terrainAt(x, y); continue; }
    if (ISL_FLAT.some(B => inBox(B, x, y))) { WG.f[k] = 1; continue; }
    const m = islandHills(x, y, D) * lmSlope(x, y); WG.m[k] = m; WG.h[k] = islandBase(D) + m;
  }
  // VỊNH HẠ LONG: the islands and junks that the new land covers are gone
  for (let k = KARST.length - 1; k >= 0; k--) if (islandD(KARST[k].x, KARST[k].y) < KARST[k].r + 50 || Math.abs(KARST[k].y - RING_BR.y) < KARST[k].r + 110) KARST.splice(k, 1);
  for (let k = BOATS.length - 1; k >= 0; k--) if (islandD(BOATS[k].x, BOATS[k].y) < 60 || Math.abs(BOATS[k].y - RING_BR.y) < 160) BOATS.splice(k, 1);
}
const wgAt = (i, j) => WG.h[clamp(i, 0, WG.nx - 1) + clamp(j, 0, WG.ny - 1) * WG.nx];
function wildAt(x, y) {
  if (tienFlat(x, y)) return 0;
  if (x >= ISLE.x1) return islandBase(tienCoastD(x, y));
  const fx = (x - WG.ox) / WG.s, fy = (y - WG.oy) / WG.s, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  return lerp(lerp(wgAt(i, j), wgAt(i + 1, j), u), lerp(wgAt(i, j + 1), wgAt(i + 1, j + 1), u), v);
}
const ISL_TREES = [];
if (ISLAND) {
  // walls: the sea past the coast and the steep hills, in 40-unit runs along each row (the parts keep their own)
  const S = WG.s;
  for (let j = 0; j < WG.ny - 1; j++) {
    let sea = null, hill = null;
    const y = WG.oy + j * S;
    for (let i = 0; i <= WG.nx - 1; i++) {
      const x = WG.ox + i * S, cx = x + S / 2, cy = y + S / 2, k = i + j * WG.nx, last = i === WG.nx - 1;
      const mine = !last && !inContent(cx, cy);
      const isSea = mine && islandD(cx, cy) > 0 && !onRingBridge(cx, cy) && !tienRoad(cx, cy);
      const isHill = mine && !isSea && (WG.m[k] + WG.m[k + 1] + WG.m[k + WG.nx] + WG.m[k + WG.nx + 1]) / 4 > 6 && !(cx < LAND.x1 && roadDist(cx, cy) < 21);
      if (isSea && sea === null) sea = x; else if (!isSea && sea !== null) { addSolid(sea, y, x, y + S, false); sea = null; }
      if (isHill && hill === null) hill = x; else if (!isHill && hill !== null) { addHill(hill, y, x, y + S); hill = null; }
    }
  }
  const B = 4000, X0 = WG.ox, Y0 = WG.oy, X1 = WG.ox + (WG.nx - 1) * S, Y1 = WG.oy + (WG.ny - 1) * S;
  addSolid(X0 - B, Y0 - B, X1 + B, Y0, false); addSolid(X0 - B, Y1, X1 + B, Y1 + B, false);
  addSolid(X0 - B, Y0, X0, Y1, false); tienWalls(X1, Y0, Y1, B);
  // pines on the lower slopes, a few broad trees on the flat wild ground
  withRng(6151, () => {
    let pines = 0, broad = 0;
    for (let t = 0; t < 30000 && (pines < 900 || broad < 140); t++) {
      const x = sr(WG.ox, X1), y = sr(WG.oy, Y1);
      if (inContent(x, y) || RUNG_SPOTS.some(s => dist2(x, y, s.x, s.y) < (s.c + 40) ** 2)) continue;   // (the forest's clearings stay open)
      const D = islandD(x, y); if (D > -150 || ringDist(x, y) < HWY + 40 || tienRoadD(x, y) < TIEN.hw + 50) continue;
      const fx = Math.round((x - WG.ox) / S), fy = Math.round((y - WG.oy) / S), m = WG.m[clamp(fx, 0, WG.nx - 1) + clamp(fy, 0, WG.ny - 1) * WG.nx];
      if (m > 14 && m < 330 && pines < 900) {
        if (vnoise(x / 900, y / 900, 77) < 0.42) continue;   // forest in patches
        const h = wildAt(x, y); ISL_TREES.push({ x, y, z: h - 3, pine: true, h: sr(55, 90), r: sr(13, 20) }); pines++;
      } else if (m < 1 && broad < 140 && srand() < 0.12 && !circAt(x, y, 30)) {
        const r = sr(22, 34); addTree(x, y, r); ISL_TREES.push({ x, y, pine: false }); broad++;
      }
    }
  });
  // the ring road's graph: a node every ~4 points (~160), one where each spur leaves; the first is the cross-map
  // road's north end, the last the south's node at the bridge's landing
  withRng(6203, () => {
    const at = (x, y) => nodes.find(n => Math.abs(n.x - x) < 1 && Math.abs(n.y - y) < 1);
    const add = (x, y) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, land: true, xg: true, ring: true }; nodes.push(n); RNODES.push(n); return n; };
    const link = (A, B, main) => {
      A.nb.push(B.id); B.nb.push(A.id);
      const e = { a: A.x + A.y <= B.x + B.y ? A.id : B.id, b: A.x + A.y <= B.x + B.y ? B.id : A.id, h: A.y === B.y, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false, land: true, ring: true, main: !!main, rb: onRingBridge((A.x + B.x) / 2, (A.y + B.y) / 2) };
      edges.push(e); REDGES.push(e); msegAdd({ x0: A.x, y0: A.y, x1: B.x, y1: B.y, w: main ? HWY : RW, e });
    };
    const forced = new Set(RSPURS.map(s => s[0])), idx = [];
    for (let i = 0; i < RPTS.length; i++) if (i === 0 || i === RPTS.length - 1 || forced.has(i) || (i % 4 === 0 && ![...forced].some(f => Math.abs(f - i) < 2) && i < RPTS.length - 2)) idx.push(i);
    const byIdx = new Map();
    for (const i of idx) {
      const [x, y] = RPTS[i];
      const n = i === 0 ? BROAD[0] : i === RPTS.length - 1 ? (at(x, y) || add(x, y)) : add(x, y);
      if (RCHAIN.length) link(RCHAIN[RCHAIN.length - 1], n, true);
      RCHAIN.push(n); byIdx.set(i, n);
    }
    for (const [i, x, y] of RSPURS) { const T = at(x, y); if (T) link(byIdx.get(i), T); }
    for (const n of RCHAIN) if (n.ring) n.box = n.nb.length === 2 ? 0 : undefined;
    for (const n of RCHAIN) if (n.ring && n.nb.length > 2) lights.push({ x: n.x, y: n.y, r: 150 });
    // street lamps: every third node, on alternate sides; along the bridge both sides
    for (let k = 2; k + 1 < RCHAIN.length; k += 3) {
      const A = RCHAIN[k - 1], B = RCHAIN[k + 1], n = RCHAIN[k], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
      const br = onRingBridge(n.x, n.y), w = br ? HWY + 9 : HWY + 14;   // on the bridge the lamps stand on the deck, between the barrier and the edge
      for (const s of br ? [-1, 1] : [k % 2 ? 1 : -1]) lamps.push({ x: n.x - dy / L * w * s, y: n.y + dx / L * w * s });
    }
  });
  ISL_READY = true;
}
