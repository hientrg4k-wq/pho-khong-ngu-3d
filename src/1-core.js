'use strict';
document.body.classList.add('booting');
/* =========================================================
   PHỐ KHÔNG NGỦ — core: utilities, world, physics, people
   ========================================================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
function wrapAng(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the city's own random stream. Later districts swap in their own stream (withRng) so that
// adding them never changes a single house of the old city.
let SRNG = mulberry32(1103);
const srand = () => SRNG();
function withRng(seed, fn) { const keep = SRNG; SRNG = mulberry32(seed); try { fn(); } finally { SRNG = keep; } }
const sr = (a, b) => a + srand() * (b - a);
const sri = (a, b) => Math.floor(sr(a, b + 1));
const spick = arr => arr[Math.floor(srand() * arr.length)];
const rr = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function fmtMoney(v) { v = Math.round(v); const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 ? '-' : '') + s + '₫'; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbStr(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function shadeHex(h, f) { const c = hexRgb(h); return rgbStr(f < 0 ? mixRgb(c, [0, 0, 0], -f) : mixRgb(c, [255, 255, 255], f)); }
function hash3(a, b, c) { let h = (a ^ Math.imul(b + 1, 374761393) ^ Math.imul(c + 7, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
function distToSeg(px, py, ax, ay, bx, by) { const sx = bx - ax, sy = by - ay, l2 = sx * sx + sy * sy || 1; const t = clamp(((px - ax) * sx + (py - ay) * sy) / l2, 0, 1); return dist(px, py, ax + sx * t, ay + sy * t); }

/* ---------------- world layout ---------------- */
const CELL = 440, RW = 46, SEA_BRIDGE_W = RW + 10, LANE = 23, SW = 20, N = 14, NL = N - 1;
// the island highway (đường vành đai, cầu vịnh): wider than a city street, two lanes each way and a shoulder (the user asked: roads wide and real)
const HWY = RW + 24;
// phố trong thành phố và khu đông: nửa lòng đường (làn ô tô + làn xe máy); vỉa hè rộng MARG - CRW = 26 (vẽ ở 3v-streets.js)
const CRW = 40;
const SPAN = (N - 1) * CELL, SHORE = 150, CAMH = 1150, RIVER = 7, PW = 13, MARG = RW + SW;
const CROSS = 2 * (MARG - PW);
const BRIDGES = [2, 5, 8, 11];
// GỘP MAP (1f-merge.js): the seas between the parts of the map are land; false = the old islands and bridges
const MERGED = true;
// ĐẢO (1h-island.js): one island round everything, a natural coast instead of the straight edges; false = the old edges
const ISLAND = MERGED && true;
// the mainland west of the city (plains, karst peaks, mountains: see 1b-land.js), reached by two
// sea bridges that carry the road rows CAUSE out from the city's west edge
const LAND = { x0: -6300, x1: -650, y0: -1500, y1: 7300 }, CAUSE = [3 * CELL, 11 * CELL];
const nearCause = (y, m) => CAUSE.some(c => Math.abs(y - c) < RW + m);
// ĐẠI LỘ ĐÔNG TÂY (the user asked for a road and bridges from one end of the map to the other): road row 4
// of the city, carried west over Sông Hồng, across Gia Lâm and through the range to the rim, and east over
// the strait to the far side of the new district. SEA_ROWS: every row with a bridge over the two straits
const AVE_Y = 4 * CELL, SEA_ROWS = [CAUSE[0], AVE_Y, CAUSE[1]];
// the new east district (KHU ĐÔ THỊ MỚI, see 1c-east.js): its road grid spans x0..x1, y0..y1 and its
// land reaches SHORE beyond; two bridges carry the CAUSE road rows across the eastern strait
const EAST = { x0: SPAN + 2 * CELL, y0: 2 * CELL, cols: 4, rows: 10 };
EAST.x1 = EAST.x0 + EAST.cols * CELL; EAST.y1 = EAST.y0 + EAST.rows * CELL;
// MIỀN CẢNH ĐẸP (the user asked for a bigger map, new roads and the sights of Vietnam and the world; see
// 1d-south.js): a land south of the city and the east district, across the southern sea. SBR: the x of its
// two sea bridges, one from the city's bottom road row, one from the east district's
const SOUTH = { x0: 200, x1: 7730, y0: 7000, y1: 10800 }, SBR = [6 * CELL, EAST.x0 + 2 * CELL];
// MIỀN THIÊN NHIÊN (the user asked for more kinds of terrain and surroundings; see 1e-north.js): a land
// north of the city and the east district, across the northern sea. NBR: the x of its two sea bridges,
// from the city's top road row and from the east district's
const NORTH = { x0: 200, x1: 7730, y0: -5900, y1: -1100 }, NBR = [8 * CELL, EAST.x0 + 2 * CELL];
// CUNG ĐƯỜNG XUYÊN MIỀN (1g-belt.js): a strip of land east of everything, north to south, with one winding road
const BELT = { x0: NORTH.x1, x1: 10700, y0: NORTH.y0, y1: SOUTH.y1 };
// the island's box (1h-island.js): the coast wanders out up to ~1200 past the parts of the map, the sea beyond
const ISLE = { x0: LAND.x0 - 2300, y0: NORTH.y0 - 3700, x1: BELT.x1 + 2300, y1: SOUTH.y1 + 2000 };
// the whole playable world (mainland + city + east district + the south + the belt)
const TIEN_Y = 3500;   // the immortals' island lies in the sea to the east, on this row (1g2-tutien.js)
const WORLD = ISLAND ? { x0: ISLE.x0, y0: ISLE.y0, x1: 18700, y1: ISLE.y1 } : { x0: LAND.x0, y0: Math.min(LAND.y0, -SHORE, NORTH.y0 - SHORE), x1: BELT.x1 + SHORE, y1: Math.max(LAND.y1, SPAN + SHORE, SOUTH.y1 + SHORE) };

const H = new Uint8Array(N * N), V = new Uint8Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N - 1; i++) H[i + j * N] = 1;
for (let j = 0; j < N - 1; j++) for (let i = 0; i < N; i++) V[i + j * N] = 1;
function mergeLots(i0, j0, i1, j1) {
  for (let x = i0 + 1; x <= i1; x++) for (let y = j0; y <= j1; y++) V[x + y * N] = 0;
  for (let y = j0 + 1; y <= j1; y++) for (let x = i0; x <= i1; x++) H[x + y * N] = 0;
}
for (let x = 0; x < N; x++) if (!BRIDGES.includes(x)) V[x + RIVER * N] = 0;
mergeLots(4, 2, 5, 3); mergeLots(8, 3, 9, 4); mergeLots(9, 9, 10, 10); mergeLots(1, 10, 2, 11);
mergeLots(0, 4, 0, 5); mergeLots(11, 1, 12, 1); mergeLots(6, 11, 6, 12); mergeLots(12, 9, 12, 10);

const nodes = [];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const id = i + j * N, nb = [];
  if (i < N - 1 && H[id]) nb.push(id + 1);
  if (i > 0 && H[id - 1]) nb.push(id - 1);
  if (j < N - 1 && V[id]) nb.push(id + N);
  if (j > 0 && V[id - N]) nb.push(id - N);
  nodes.push({ id, i, j, x: i * CELL, y: j * CELL, nb, off: sr(0, 11), lit: nb.length >= 3 });
}
const edges = [];
let LAND_GRAPH = false;   // set once 1b-land.js has appended the mainland crossroads (xg: off the city grid)
let EAST_READY = false;   // set once 1c-east.js has built the east district
for (let j = 0; j < N; j++) for (let i = 0; i < N - 1; i++) if (H[i + j * N]) edges.push({ a: i + j * N, b: i + 1 + j * N, h: true, x0: i * CELL, y0: j * CELL, x1: (i + 1) * CELL, y1: j * CELL, bridge: false });
for (let j = 0; j < N - 1; j++) for (let i = 0; i < N; i++) if (V[i + j * N]) edges.push({ a: i + j * N, b: i + (j + 1) * N, h: false, x0: i * CELL, y0: j * CELL, x1: i * CELL, y1: (j + 1) * CELL, bridge: j === RIVER });

/* regions = connected groups of lots */
const lotReg = new Int32Array(NL * NL).fill(-1);
const regions = [];
(function () {
  const par = new Int32Array(NL * NL); for (let k = 0; k < par.length; k++) par[k] = k;
  const find = k => { while (par[k] !== k) { par[k] = par[par[k]]; k = par[k]; } return k; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  for (let j = 0; j < NL; j++) for (let i = 0; i < NL; i++) {
    if (i < NL - 1 && !V[(i + 1) + j * N]) uni(i + j * NL, i + 1 + j * NL);
    if (j < NL - 1 && !H[i + (j + 1) * N]) uni(i + j * NL, i + (j + 1) * NL);
  }
  const map = new Map();
  for (let j = 0; j < NL; j++) for (let i = 0; i < NL; i++) {
    const root = find(i + j * NL);
    let r = map.get(root);
    if (!r) { r = { id: regions.length, i0: i, j0: j, i1: i, j1: j }; map.set(root, r); regions.push(r); }
    r.i0 = Math.min(r.i0, i); r.j0 = Math.min(r.j0, j); r.i1 = Math.max(r.i1, i); r.j1 = Math.max(r.j1, j);
    lotReg[i + j * NL] = r.id;
  }
})();
function anyH(y, i0, i1) { if (y < 0 || y > N - 1) return false; for (let x = i0; x <= i1; x++) if (H[x + y * N]) return true; return false; }
function anyV(x, j0, j1) { if (x < 0 || x > N - 1) return false; for (let y = j0; y <= j1; y++) if (V[x + y * N]) return true; return false; }
for (const r of regions) {
  r.g = { x0: r.i0 * CELL, y0: r.j0 * CELL, x1: (r.i1 + 1) * CELL, y1: (r.j1 + 1) * CELL };
  const T = anyH(r.j0, r.i0, r.i1), B = anyH(r.j1 + 1, r.i0, r.i1), L = anyV(r.i0, r.j0, r.j1), R = anyV(r.i1 + 1, r.j0, r.j1);
  const far = SHORE + 600;
  r.in = { x0: L ? r.g.x0 + MARG : r.g.x0 - far, y0: T ? r.g.y0 + MARG : r.g.y0 - far, x1: R ? r.g.x1 - MARG : r.g.x1 + far, y1: B ? r.g.y1 - MARG : r.g.y1 + far };
  r.cx = (r.g.x0 + r.g.x1) / 2; r.cy = (r.g.y0 + r.g.y1) / 2;
  r.type = r.j0 === RIVER ? 'water' : 'block';
}
const regAt = (i, j) => regions[lotReg[i + j * NL]];
function regionAtPoint(x, y) { if (x > SPAN + SHORE) return EAST_READY ? eastRegionAt(x, y) : null; const i = Math.floor(x / CELL), j = Math.floor(y / CELL); if (i < 0 || j < 0 || i >= NL || j >= NL) return null; return regions[lotReg[i + j * NL]]; }
regAt(4, 2).type = 'park'; regAt(8, 3).type = 'downtown'; regAt(9, 9).type = 'stadium'; regAt(1, 10).type = 'park';
for (const [i, j, t] of [[6, 8, 'parking'], [11, 6, 'parking'], [6, 5, 'police'], [5, 10, 'hospital'], [1, 3, 'paint'], [10, 12, 'paint'], [3, 8, 'market'], [12, 4, 'gas'], [12, 12, 'pagoda']]) regAt(i, j).type = t;
for (const r of regions) if (r.type !== 'water') { r.loop = { x0: r.in.x0 - PW, y0: r.in.y0 - PW, x1: r.in.x1 + PW, y1: r.in.y1 + PW }; }

/* ---------------- static collision grid ---------------- */
const solids = [], circs = [];
const SG = 220, SG0 = -9000 - SG * Math.max(0, Math.ceil((-8600 - Math.min(WORLD.x0, WORLD.y0)) / SG));   // (cells kept on the same lines as before the island grew)
const SGN = Math.ceil((Math.max(WORLD.x1, WORLD.y1) + 900 - SG0) / SG) + 1;
const sgrid = [], cgrid = [];
for (let k = 0; k < SGN * SGN; k++) { sgrid.push([]); cgrid.push([]); }
const gIdx = v => clamp(Math.floor((v - SG0) / SG), 0, SGN - 1);
// ĐI TRÊN NÚI (1j-hill.js): hill walls (o.hill) stop everyone but the player, their men and whoever is already up;
// open: the player is up on a hill, so nothing there counts as a wall for seeing, shooting or finding a way
const HILL = { on: true, open: false, tipT: 0, hops: 0, air: 0 };
function addHill(x0, y0, x1, y1) { const o = addSolid(x0, y0, x1, y1); o.hill = true; return o; }
function addSolid(x0, y0, x1, y1, sight = true) {
  const o = { x0, y0, x1, y1, sight, _s: 0 }; solids.push(o);
  for (let gy = gIdx(y0); gy <= gIdx(y1); gy++) for (let gx = gIdx(x0); gx <= gIdx(x1); gx++) sgrid[gx + gy * SGN].push(o);
  return o;
}
// a box turned by angle a (the real buildings of the towns, 1b-land.js): kept in the grid by its bounding box,
// tested in its own frame (o.ob)
function addSolidOB(cx, cy, hx, hy, a, sight = true) {
  const c = Math.cos(a), s = Math.sin(a), ex = Math.abs(c) * hx + Math.abs(s) * hy, ey = Math.abs(s) * hx + Math.abs(c) * hy;
  const o = addSolid(cx - ex, cy - ey, cx + ex, cy + ey, sight); o.ob = { cx, cy, c, s, hx, hy };
  return o;
}
// how to push a circle (x, y, r) out of solid o: _sp.pen > 0 with the normal (nx, ny); inside: the centre was inside
const _sp = { nx: 0, ny: 0, pen: 0, inside: false };
function solidPush(o, x, y, r) {
  _sp.pen = 0;
  const b = o.ob;
  if (b) {
    const dx0 = x - b.cx, dy0 = y - b.cy, lx = dx0 * b.c + dy0 * b.s, ly = -dx0 * b.s + dy0 * b.c;
    if (Math.abs(lx) > b.hx + r || Math.abs(ly) > b.hy + r) return _sp;
    const qx = clamp(lx, -b.hx, b.hx), qy = clamp(ly, -b.hy, b.hy), dx = lx - qx, dy = ly - qy, d2 = dx * dx + dy * dy;
    let nl, nm;
    if (d2 > 1e-6) { const dd = Math.sqrt(d2); if (dd >= r) return _sp; nl = dx / dd; nm = dy / dd; _sp.pen = r - dd; _sp.inside = false; }
    else { const ex = b.hx - Math.abs(lx), ey = b.hy - Math.abs(ly); if (ex < ey) { nl = lx < 0 ? -1 : 1; nm = 0; _sp.pen = ex + r; } else { nl = 0; nm = ly < 0 ? -1 : 1; _sp.pen = ey + r; } _sp.inside = true; }
    _sp.nx = nl * b.c - nm * b.s; _sp.ny = nl * b.s + nm * b.c;
    return _sp;
  }
  if (x + r < o.x0 || x - r > o.x1 || y + r < o.y0 || y - r > o.y1) return _sp;
  const px = clamp(x, o.x0, o.x1), py = clamp(y, o.y0, o.y1), dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
  if (d2 > 1e-6) { const dd = Math.sqrt(d2); if (dd >= r) return _sp; _sp.nx = dx / dd; _sp.ny = dy / dd; _sp.pen = r - dd; _sp.inside = false; }
  else {
    const l = x - o.x0, rg = o.x1 - x, t = y - o.y0, bt = o.y1 - y, m = Math.min(l, rg, t, bt);
    if (m === l) { _sp.nx = -1; _sp.ny = 0; _sp.pen = l + r; } else if (m === rg) { _sp.nx = 1; _sp.ny = 0; _sp.pen = rg + r; } else if (m === t) { _sp.nx = 0; _sp.ny = -1; _sp.pen = t + r; } else { _sp.nx = 0; _sp.ny = 1; _sp.pen = bt + r; }
    _sp.inside = true;
  }
  return _sp;
}
function addCirc(x, y, r, kind) {
  const o = { x, y, r, kind, _s: 0 }; circs.push(o);
  for (let gy = gIdx(y - r); gy <= gIdx(y + r); gy++) for (let gx = gIdx(x - r); gx <= gIdx(x + r); gx++) cgrid[gx + gy * SGN].push(o);
  return o;
}
let qStamp = 1;
const qOut = [], qcOut = [];
function querySolids(x, y, r) {
  qOut.length = 0; qStamp++;
  const gx0 = gIdx(x - r), gx1 = gIdx(x + r), gy0 = gIdx(y - r), gy1 = gIdx(y + r);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const c = sgrid[gx + gy * SGN];
    for (let k = 0; k < c.length; k++) { const o = c[k]; if (o._s !== qStamp) { o._s = qStamp; qOut.push(o); } }
  }
  return qOut;
}
function queryCircs(x, y, r) {
  qcOut.length = 0; qStamp++;
  const gx0 = gIdx(x - r), gx1 = gIdx(x + r), gy0 = gIdx(y - r), gy1 = gIdx(y + r);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const c = cgrid[gx + gy * SGN];
    for (let k = 0; k < c.length; k++) { const o = c[k]; if (o._s !== qStamp) { o._s = qStamp; qcOut.push(o); } }
  }
  return qcOut;
}
function solidAt(x, y, sightOnly) {
  const c = sgrid[gIdx(x) + gIdx(y) * SGN];
  for (let k = 0; k < c.length; k++) {
    const o = c[k];
    if (o.hill && HILL.open) continue;
    if ((!sightOnly || o.sight) && x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) {
      if (!o.ob) return o;
      const b = o.ob, dx = x - b.cx, dy = y - b.cy;
      if (Math.abs(dx * b.c + dy * b.s) <= b.hx && Math.abs(-dx * b.s + dy * b.c) <= b.hy) return o;
    }
  }
  return null;
}
function circAt(x, y, pad) {
  const c = cgrid[gIdx(x) + gIdx(y) * SGN];
  for (let k = 0; k < c.length; k++) { const o = c[k]; if (dist2(x, y, o.x, o.y) < (o.r + pad) * (o.r + pad)) return o; }
  return null;
}
// how far a straight line from (x, y) along (dx, dy) gets before it meets a wall (max: none on the way). The exact
// place, however thin the wall is; low things (o.sight false) do not count, unless they stop bullets (o.shot, with shot).
// Starting inside a wall: only counts when it is still inside it `grace` further on; end > 0: the same for the far end
function solidRay(x, y, dx, dy, max, shot, grace, end) {
  let gx = gIdx(x), gy = gIdx(y), best = max;
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ax = Math.abs(dx) < 1e-9 ? 1e18 : SG / Math.abs(dx), ay = Math.abs(dy) < 1e-9 ? 1e18 : SG / Math.abs(dy);
  let tx = Math.abs(dx) < 1e-9 ? 1e18 : ((SG0 + (gx + (sx > 0 ? 1 : 0)) * SG) - x) / dx, ty = Math.abs(dy) < 1e-9 ? 1e18 : ((SG0 + (gy + (sy > 0 ? 1 : 0)) * SG) - y) / dy;
  for (let n = 0; n < 400; n++) {
    const c = sgrid[gx + gy * SGN];
    for (let k = 0; k < c.length; k++) {
      const o = c[k]; if (!(o.sight || (shot && o.shot)) || (o.hill && HILL.open)) continue;
      let px = x, py = y, vx = dx, vy = dy, x0 = o.x0, x1 = o.x1, y0 = o.y0, y1 = o.y1;
      if (o.ob) { const b = o.ob, qx = x - b.cx, qy = y - b.cy; px = qx * b.c + qy * b.s; py = -qx * b.s + qy * b.c; vx = dx * b.c + dy * b.s; vy = -dx * b.s + dy * b.c; x0 = -b.hx; x1 = b.hx; y0 = -b.hy; y1 = b.hy; }
      let a = -1e18, b = 1e18;
      if (Math.abs(vx) < 1e-9) { if (px < x0 || px > x1) continue; } else { const p = (x0 - px) / vx, q = (x1 - px) / vx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (Math.abs(vy) < 1e-9) { if (py < y0 || py > y1) continue; } else { const p = (y0 - py) / vy, q = (y1 - py) / vy; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (a > b || b <= 0 || a >= best) continue;
      if (a <= 0) { if (b < grace) continue; a = grace; }          // starts inside it
      else if (end > 0 && b >= max && max - a < end) continue;     // the far end stands in it
      if (a < best) best = a;
    }
    const t = Math.min(tx, ty); if (t >= best) break;
    if (tx < ty) { gx += sx; tx += ax; } else { gy += sy; ty += ay; }
    if (gx < 0 || gy < 0 || gx >= SGN || gy >= SGN) break;
  }
  return best;
}
function hasLOS(ax, ay, bx, by) {
  { const d = dist(ax, ay, bx, by); if (d > 1 && ciWallT(ax, ay, (bx - ax) / d, (by - ay) / d, d) < d) return false; }
  { const d = dist(ax, ay, bx, by); if (d > 1 && solidRay(ax, ay, (bx - ax) / d, (by - ay) / d, d, false, 24, 24) < d) return false; }
  return !HILL.open || hillClear(ax, ay, bx, by);
}
function clearPath(ax, ay, bx, by) {
  { const d = dist(ax, ay, bx, by); if (d > 1 && ciWallT(ax, ay, (bx - ax) / d, (by - ay) / d, d) < d) return false; }
  const n = Math.ceil(dist(ax, ay, bx, by) / 22);
  for (let k = 1; k < n; k++) { const t = k / n; if (solidAt(ax + (bx - ax) * t, ay + (by - ay) * t, false)) return false; }
  return true;
}

/* ---------------- content generation ---------------- */
const buildings = [], trees = [], palms = [], lamps = [], signals = [], spots = [], pickups = [], paintZones = [];
const RESPAWN = {};
let START = { x: 0, y: 0, a: 0 };
const WALLS = ['#e9d8a6', '#f2c6b4', '#b9dccb', '#c9d6ea', '#f0e2c8', '#e8b9c6', '#d7e3a8', '#efece4', '#a7cadb', '#e9c27f', '#d9c2e8', '#f5d0a0', '#cfe0c3', '#f2dcb3'];
const ROOF_FLAT = ['#8a8d93', '#9b978f', '#7f8792', '#a3a19b', '#6f747c', '#959aa1', '#8e8577'];
const ROOF_TILE = ['#b4553a', '#a24a33', '#c0663f', '#9a4b38', '#b8613f'];
const ROOF_TIN = ['#5f7f96', '#4f6f7f', '#8a5a44', '#6b7f6b', '#7d8fa3', '#9a6a4a'];
const NEONS = ['#ff4f8b', '#3ff0ff', '#ffd23f', '#7cff6b', '#ff7a3d', '#c77dff'];
const SIGNS = ['PHỞ 24H', 'CÀ PHÊ', 'KARAOKE', 'BIA HƠI', 'CƠM TẤM', 'BÚN BÒ', 'HOTEL', 'TẠP HOÁ', 'BÁNH MÌ', 'TRÀ SỮA', 'QUÁN ỐC', 'HỦ TIẾU', 'NHÀ THUỐC', 'VÀNG BẠC', 'SỬA XE', 'LẨU', 'CHÈ', 'GỎI CUỐN'];
const GREENS = ['#2f6b35', '#3a7d3c', '#2a5e30', '#45883f', '#356f3a', '#3f7740'];

function newB(o) { o.s = CAMH / (CAMH - o.z); o.cEpoch = -1; o.c = null; if (o.seed === undefined) o.seed = (srand() * 2147483647) | 0; if (!o.det) o.det = []; buildings.push(o); return o; }
function makeHouse(x0, y0, x1, y1, front, zOverride) {
  const tall = srand() < 0.06;
  const z = zOverride || (tall ? sr(105, 145) : sr(28, 82));
  const q = srand(), roofType = (tall || zOverride) ? 'flat' : q < 0.55 ? 'flat' : q < 0.8 ? 'tile' : 'tin';
  const roof = roofType === 'flat' ? spick(ROOF_FLAT) : roofType === 'tile' ? spick(ROOF_TILE) : spick(ROOF_TIN);
  const w = x1 - x0, h = y1 - y0;
  const b = newB({ kind: 'house', x0, y0, x1, y1, z, roofType, roof, wall: spick(WALLS), front, sign: null });
  if (roofType === 'flat') {
    if (srand() < 0.7) b.det.push({ t: 'tank', x: sr(0.3, 0.7) * w, y: sr(0.3, 0.7) * h, r: sr(3.4, 5.2) });
    if (srand() < 0.5) b.det.push({ t: 'ac', x: sr(0.12, 0.6) * w, y: sr(0.12, 0.6) * h, w: 7, h: 5 });
    if (srand() < 0.35) b.det.push({ t: 'plant', x: sr(0.2, 0.8) * w, y: sr(0.2, 0.8) * h, r: sr(2.6, 4.6) });
    if (srand() < 0.16) b.det.push({ t: 'solar', x: 3, y: 3, w: Math.min(w * 0.55, 18), h: Math.min(h * 0.35, 12) });
  }
  if (!zOverride && srand() < 0.22) b.sign = { text: spick(SIGNS), color: spick(NEONS) };
  return b;
}
function addTree(x, y, r, decor) {
  const blobs = [], n = 3 + Math.floor(srand() * 3);
  for (let k = 0; k < n; k++) { const a = srand() * TAU, d = srand() * r * 0.45; blobs.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: r * sr(0.55, 0.8), c: spick(GREENS) }); }
  const t = { x, y, r, z: sr(46, 70), blobs };
  t.s = CAMH / (CAMH - t.z);
  trees.push(t);
  if (!decor) addCirc(x, y, 5, 'tree');
  return t;
}
function fillStripH(xa, xb, yEdge, dir, D, front, full) {
  let x = xa;
  while (x < xb - 2) {
    let w = sr(26, 46); if (xb - x - w < 22) w = xb - x;
    const end = full || x === xa || x + w >= xb - 0.5;
    const d = end ? D : sr(D * 0.6, D);
    makeHouse(x, dir > 0 ? yEdge : yEdge - d, x + w, dir > 0 ? yEdge + d : yEdge, front);
    x += w;
  }
}
function fillStripV(ya, yb, xEdge, dir, D, front, full) {
  let y = ya;
  while (y < yb - 2) {
    let w = sr(26, 46); if (yb - y - w < 22) w = yb - y;
    const end = full || y === ya || y + w >= yb - 0.5;
    const d = end ? D : sr(D * 0.6, D);
    makeHouse(dir > 0 ? xEdge : xEdge - d, y, dir > 0 ? xEdge + d : xEdge, y + w, front);
    y += w;
  }
}
function genBlock(r) {
  const I = r.in, w = I.x1 - I.x0, h = I.y1 - I.y0;
  const single = r.i0 === r.i1 && r.j0 === r.j1;
  const D = Math.min(104, Math.min(w, h) / 2 - 30);
  const AW = 18;
  let alley = null;
  if (single && srand() < 0.42) {
    if (srand() < 0.5) { const ay = (I.y0 + I.y1) / 2 + sr(-28, 28); alley = { h: true, x0: I.x0, x1: I.x1, y0: ay - AW / 2, y1: ay + AW / 2 }; }
    else { const ax = (I.x0 + I.x1) / 2 + sr(-28, 28); alley = { h: false, x0: ax - AW / 2, x1: ax + AW / 2, y0: I.y0, y1: I.y1 }; }
    r.alley = alley;
  }
  if (alley && !alley.h) {
    fillStripH(I.x0, alley.x0, I.y0, 1, D, 'N'); fillStripH(alley.x1, I.x1, I.y0, 1, D, 'N');
    fillStripH(I.x0, alley.x0, I.y1, -1, D, 'S'); fillStripH(alley.x1, I.x1, I.y1, -1, D, 'S');
    fillStripV(I.y0 + D, I.y1 - D, I.x0, 1, D, 'W'); fillStripV(I.y0 + D, I.y1 - D, I.x1, -1, D, 'E');
    const dL = alley.x0 - (I.x0 + D), dR = (I.x1 - D) - alley.x1;
    if (dL > 14) fillStripV(I.y0 + D, I.y1 - D, alley.x0, -1, dL, 'E', true);
    if (dR > 14) fillStripV(I.y0 + D, I.y1 - D, alley.x1, 1, dR, 'W', true);
  } else {
    fillStripH(I.x0, I.x1, I.y0, 1, D, 'N'); fillStripH(I.x0, I.x1, I.y1, -1, D, 'S');
    if (alley) {
      fillStripV(I.y0 + D, alley.y0, I.x0, 1, D, 'W'); fillStripV(alley.y1, I.y1 - D, I.x0, 1, D, 'W');
      fillStripV(I.y0 + D, alley.y0, I.x1, -1, D, 'E'); fillStripV(alley.y1, I.y1 - D, I.x1, -1, D, 'E');
      const dT = alley.y0 - (I.y0 + D), dB = (I.y1 - D) - alley.y1;
      if (dT > 14) fillStripH(I.x0 + D, I.x1 - D, alley.y0, -1, dT, 'S', true);
      if (dB > 14) fillStripH(I.x0 + D, I.x1 - D, alley.y1, 1, dB, 'N', true);
    } else {
      fillStripV(I.y0 + D, I.y1 - D, I.x0, 1, D, 'W'); fillStripV(I.y0 + D, I.y1 - D, I.x1, -1, D, 'E');
    }
  }
  if (!alley) {
    const C = { x0: I.x0 + D, y0: I.y0 + D, x1: I.x1 - D, y1: I.y1 - D }, cw = C.x1 - C.x0, ch = C.y1 - C.y0;
    if (cw > 170 || ch > 170) {
      const long = cw > ch, n = Math.max(1, Math.round((long ? cw : ch) / 170));
      for (let k = 0; k < n; k++) {
        const a0 = k / n, a1 = (k + 1) / n;
        const bx0 = long ? lerp(C.x0, C.x1, a0) + 8 : C.x0 + 10, bx1 = long ? lerp(C.x0, C.x1, a1) - 8 : C.x1 - 10;
        const by0 = long ? C.y0 + 10 : lerp(C.y0, C.y1, a0) + 8, by1 = long ? C.y1 - 10 : lerp(C.y0, C.y1, a1) - 8;
        makeHouse(bx0, by0, bx1, by1, 'S', sr(95, 160));
      }
    } else if (cw > 30 && ch > 30) {
      if (srand() < 0.55) addTree((C.x0 + C.x1) / 2, (C.y0 + C.y1) / 2, sr(18, 26), true);
      else makeHouse(C.x0 + 14, C.y0 + 14, C.x1 - 14, C.y1 - 14, 'S', sr(16, 24));
    }
    addSolid(I.x0, I.y0, I.x1, I.y1);
  } else if (alley.h) { addSolid(I.x0, I.y0, I.x1, alley.y0); addSolid(I.x0, alley.y1, I.x1, I.y1); }
  else { addSolid(I.x0, I.y0, alley.x0, I.y1); addSolid(alley.x1, I.y0, I.x1, I.y1); }
  if (single && srand() < 0.36) {
    const side = sri(0, 3), n = sri(3, 5), u0 = sr(0.2, 0.55);
    for (let k = 0; k < n; k++) {
      const u = u0 + k * 0.046;
      let x, y, a;
      if (side === 0) { x = lerp(I.x0, I.x1, u); y = I.y0 - 9; a = -Math.PI / 2 + 0.6; }
      else if (side === 1) { x = lerp(I.x0, I.x1, u); y = I.y1 + 9; a = Math.PI / 2 + 0.6; }
      else if (side === 2) { x = I.x0 - 9; y = lerp(I.y0, I.y1, u); a = Math.PI + 0.6; }
      else { x = I.x1 + 9; y = lerp(I.y0, I.y1, u); a = 0.6; }
      if (alley && (alley.h ? Math.abs(y - (alley.y0 + alley.y1) / 2) < 24 : Math.abs(x - (alley.x0 + alley.x1) / 2) < 24)) continue;
      spots.push({ x, y, a, type: 'moto' });
    }
  }
}
function genPark(r) {
  const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2;
  const pr = sr(62, 82), px = cx + sr(-80, 80) + (srand() < 0.5 ? -150 : 150), py = cy + sr(-80, 80) + (srand() < 0.5 ? -150 : 150);
  r.pond = { x: px, y: py, r: pr };
  addCirc(px, py, pr - 4, 'pond');
  const n = Math.floor((I.x1 - I.x0) * (I.y1 - I.y0) / 6200);
  for (let k = 0; k < n; k++) {
    const tx = sr(I.x0 + 14, I.x1 - 14), ty = sr(I.y0 + 14, I.y1 - 14);
    if (dist(tx, ty, px, py) < pr + 26) continue;
    if (Math.abs(tx - cx) < 24 || Math.abs(ty - cy) < 24) continue;
    if (Math.abs(Math.abs(tx - cx) - ((I.x1 - I.x0) / 2 - 46)) < 14 && Math.abs(ty - cy) < (I.y1 - I.y0) / 2 - 30) continue;
    if (Math.abs(Math.abs(ty - cy) - ((I.y1 - I.y0) / 2 - 46)) < 14 && Math.abs(tx - cx) < (I.x1 - I.x0) / 2 - 30) continue;
    addTree(tx, ty, sr(18, 30));
  }
  for (let k = -2; k <= 2; k++) { if (!k) continue; lamps.push({ x: cx + k * 140, y: cy + 16 }); lamps.push({ x: cx - 16, y: cy + k * 140 }); }
}
function genDowntown(r) {
  const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2;
  const qw = (I.x1 - I.x0) / 2, qh = (I.y1 - I.y0) / 2;
  let tallest = null;
  for (const [qx, qy] of [[I.x0, I.y0], [cx, I.y0], [I.x0, cy], [cx, cy]]) {
    const tw = sr(150, 200), th = sr(150, 200);
    const x0 = qx + sr(34, qw - tw - 34), y0 = qy + sr(34, qh - th - 34);
    const b = newB({ kind: 'tower', x0, y0, x1: x0 + tw, y1: y0 + th, z: sr(200, 320), roof: spick(['#3c4250', '#454b57', '#353a46']), wall: spick(['#5f8fa8', '#6d9bb0', '#4f7f98', '#7aa3b8']) });
    b.det.push({ t: 'box', x: tw * 0.18, y: th * 0.22, w: tw * 0.26, h: th * 0.18 }, { t: 'box', x: tw * 0.58, y: th * 0.6, w: tw * 0.22, h: th * 0.2 });
    addSolid(b.x0, b.y0, b.x1, b.y1);
    if (!tallest || b.z > tallest.z) tallest = b;
  }
  tallest.helipad = true; tallest.det.length = 0;
  r.fountain = { x: cx, y: cy, r: 34 }; addCirc(cx, cy, 34, 'fountain');
  for (let k = 0; k < 16; k++) { const tx = sr(I.x0 + 18, I.x1 - 18), ty = sr(I.y0 + 18, I.y1 - 18); if (solidAt(tx, ty) || circAt(tx, ty, 30) || dist(tx, ty, cx, cy) < 80) continue; addTree(tx, ty, sr(15, 20)); }
  for (const [dx, dy] of [[-70, -70], [70, -70], [-70, 70], [70, 70]]) lamps.push({ x: cx + dx, y: cy + dy });
}
function genStadium(r) {
  const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2;
  const rx = (I.x1 - I.x0) / 2 - 44, ry = (I.y1 - I.y0) / 2 - 96;
  newB({ kind: 'stadium', x0: cx - rx, y0: cy - ry, x1: cx + rx, y1: cy + ry, cx, cy, rx, ry, z: 54, roof: '#8a93a3', wall: '#5b6370' });
  addSolid(cx - rx * 0.95, cy - ry * 0.3, cx + rx * 0.95, cy + ry * 0.3);
  addSolid(cx - rx * 0.7, cy - ry * 0.7, cx + rx * 0.7, cy + ry * 0.7);
  addSolid(cx - rx * 0.3, cy - ry * 0.95, cx + rx * 0.3, cy + ry * 0.95);
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lamps.push({ x: cx + sx * (rx + 14), y: cy + sy * (ry + 14), big: true });
}
function genParking(r, isStart) {
  const I = r.in, bw = 30, bd = 54;
  r.bays = [];
  for (let x = I.x0 + 14; x + bw <= I.x1 - 14; x += bw + 2) { r.bays.push({ x, y: I.y0 + 8, w: bw, h: bd, top: true }); r.bays.push({ x, y: I.y1 - 8 - bd, w: bw, h: bd, top: false }); }
  const startBay = isStart ? r.bays[6] : null;
  for (const b of r.bays) {
    if (b === startBay || srand() < (isStart ? 0.75 : 0.6)) {
      const t = srand(), type = b === startBay ? 'hatch' : t < 0.1 ? 'sport' : t < 0.38 ? 'hatch' : t < 0.52 ? 'taxi' : 'sedan';
      spots.push({ x: b.x + bw / 2, y: b.y + bd / 2, a: b.top ? Math.PI / 2 : -Math.PI / 2, type, color: b === startBay ? '#e8a33a' : null });
    }
  }
  for (let y = I.y0 + 80; y < I.y1 - 80; y += 14) spots.push({ x: I.x0 + 22, y, a: 0, type: 'moto' });
  const bx = I.x1 - 46, by = (I.y0 + I.y1) / 2 - 15;
  newB({ kind: 'choi', x0: bx, y0: by, x1: bx + 30, y1: by + 30, z: 26, roof: '#c9a54a', wall: '#e8e2d0', roofType: 'flat' }); addSolid(bx, by, bx + 30, by + 30);
  // three islands down the middle: twin street lamps, a tree at both outer ones (drawn by 3y5-baixe.js)
  r.isl = []; const cy = (I.y0 + I.y1) / 2; for (const q of [0.2, 0.5, 0.8]) { const x = Math.round(lerp(I.x0, I.x1, q)); r.isl.push(x); for (const a of [Math.PI / 2, -Math.PI / 2]) lamps.push({ x, y: cy, a, tw: a < 0 }); if (q !== 0.5) withRng(9100 + x, () => addTree(x + (q < 0.5 ? -11 : 11), cy, 13)); }
  if (isStart) START = { x: startBay.x + bw / 2, y: I.y0 + 86, a: -Math.PI / 2 };
}
function makeCivic(x0, y0, x1, y1, z, o) {
  const b = newB({ kind: o.kind || 'civic', x0, y0, x1, y1, z, roof: o.roof || '#8a8d93', wall: o.wall || '#dcd8ce', label: o.label || null, labelColor: o.labelColor || '#ffffff', deco: o.deco || null, front: o.front || 'S', det: o.det || [], sign: null, roofType: 'flat' });
  if (o.solid !== false) addSolid(x0, y0, x1, y1);
  return b;
}
function genPolice(r) {
  const I = r.in, h = I.y1 - I.y0, cx = (I.x0 + I.x1) / 2;
  makeCivic(I.x0 + 8, I.y0 + 8, I.x1 - 8, I.y0 + h * 0.5, 64, { roof: '#2b3956', wall: '#e6e4dd', label: 'CÔNG AN', deco: 'stripe', det: [{ t: 'box', x: 20, y: 18, w: 26, h: 18 }] });
  r.yard = 'asphalt';
  spots.push({ x: I.x0 + 64, y: I.y0 + h * 0.74, a: 0, type: 'police' }, { x: I.x1 - 64, y: I.y0 + h * 0.74, a: Math.PI, type: 'police' });
  RESPAWN.police = { x: cx, y: I.y1 + PW, a: Math.PI / 2 };
}
function genHospital(r) {
  const I = r.in, h = I.y1 - I.y0, cx = (I.x0 + I.x1) / 2;
  makeCivic(I.x0 + 10, I.y0 + 10, I.x1 - 10, I.y0 + h * 0.62, 80, { roof: '#e3e7ea', wall: '#cfe3ea', label: 'BỆNH VIỆN', labelColor: '#d62839', deco: 'cross' });
  r.yard = 'plaza';
  spots.push({ x: I.x0 + 70, y: I.y0 + h * 0.83, a: 0, type: 'van', color: '#f4f4f0', amb: true });
  RESPAWN.hospital = { x: cx, y: I.y1 + PW, a: Math.PI / 2 };
}
function genPaint(r) {
  const I = r.in, h = I.y1 - I.y0, cx = (I.x0 + I.x1) / 2;
  makeCivic(I.x0 + 30, I.y0 + 12, I.x1 - 30, I.y0 + h * 0.5, 42, { roof: '#4d3f5e', wall: '#e8d9b0', label: 'SƠN XE', labelColor: '#ff4f8b', deco: 'garage' });
  r.yard = 'asphalt';
  paintZones.push({ x: cx, y: I.y0 + h * 0.5 + 46, r: 38, inside: false, reg: r });
}
function genGas(r) {
  const I = r.in;
  r.yard = 'asphalt';
  makeCivic(I.x0 + 40, I.y0 + 48, I.x1 - 40, I.y0 + 182, 32, { kind: 'canopy', roof: '#f1f1ec', wall: '#c62f2f', label: 'XĂNG', labelColor: '#c62f2f', solid: false });
  r.pumps = [];
  for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) { const px = lerp(I.x0 + 84, I.x1 - 84, k / 2), py = I.y0 + 92 + q * 48; addCirc(px, py, 6, 'pump'); r.pumps.push({ x: px, y: py }); }
  makeCivic(I.x0 + 64, I.y1 - 80, I.x1 - 64, I.y1 - 12, 30, { roof: '#9aa0a6', wall: '#f0efe8' });
  for (let k = 0; k < 4; k++) spots.push({ x: I.x0 + 28 + k * 14, y: I.y1 - 40, a: -Math.PI / 2, type: 'moto' });
}
function genPagoda(r) {
  const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2;
  r.yard = 'brick';
  makeCivic(cx - 82, cy - 72, cx + 82, cy + 48, 66, { kind: 'pagoda', roof: '#a8322a', wall: '#7a2a20' });
  for (const [dx, dy] of [[-122, -112], [122, -112], [-126, 2], [126, 2], [-118, 116], [118, 116]]) addTree(cx + dx, cy + dy, sr(20, 27));
  r.pond = { x: cx, y: cy + 108, r: 32 }; addCirc(cx, cy + 108, 30, 'pond');
}
function genMarket(r) {
  const I = r.in, cols = 6, rows = 6, cw = (I.x1 - I.x0) / cols, ch = (I.y1 - I.y0) / rows;
  const tarps = [['#d94141', '#f2efe6'], ['#2f73c9', '#f2efe6'], ['#e8b52f', '#c8452f'], ['#3c9a5f', '#f2efe6'], ['#e2672f', '#f6d36b'], ['#8e44ad', '#f2efe6']];
  for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
    const x0 = I.x0 + a * cw + 5, y0 = I.y0 + b * ch + 5, t = spick(tarps);
    newB({ kind: 'stall', x0, y0, x1: x0 + cw - 10, y1: y0 + ch - 10, z: sr(15, 22), roof: t[0], roof2: t[1], wall: '#6b5a4a', vert: srand() < 0.5 });
  }
  addSolid(I.x0, I.y0, I.x1, I.y1);
  r.bulbs = [];
  for (let k = 0; k <= cols; k++) for (let q = 0; q < 12; q++) r.bulbs.push({ x: I.x0 + k * cw, y: I.y0 + (q + 0.5) * (I.y1 - I.y0) / 12 });
}
for (const r of regions) {
  switch (r.type) {
    case 'block': genBlock(r); break;
    case 'park': genPark(r); break;
    case 'downtown': genDowntown(r); break;
    case 'stadium': genStadium(r); break;
    case 'parking': genParking(r, r.i0 === 6 && r.j0 === 8); break;
    case 'police': genPolice(r); break;
    case 'hospital': genHospital(r); break;
    case 'paint': genPaint(r); break;
    case 'gas': genGas(r); break;
    case 'pagoda': genPagoda(r); break;
    case 'market': genMarket(r); break;
    case 'water': if (MERGED) addSolid(Math.max(r.in.x0, -SHORE), r.in.y0, Math.min(r.in.x1, SPAN + SHORE), r.in.y1, false); else addSolid(r.in.x0, r.in.y0, r.in.x1, r.in.y1, false); break;   // merged map: the river walls past the city edge are in the sea block, with gaps for the frame roads
  }
}
{ // sea
  const B = 4000; let y = 0;
  if (MERGED) {
    // one landmass (1f-merge.js): only the outer coast is walled; the city river runs on through the old straits,
    // open where the frame roads cross it
    const ry0 = RIVER * CELL + MARG, ry1 = (RIVER + 1) * CELL - MARG, fw = -400, fe = (SPAN + EAST.x0) / 2;
    addSolid(LAND.x1, ry0, fw - RW - 4, ry1, false); addSolid(fw + RW + 4, ry0, -SHORE, ry1, false);
    addSolid(SPAN + SHORE, ry0, fe - RW - 4, ry1, false); addSolid(fe + RW + 4, ry0, EAST.x0 - SHORE, ry1, false);
    // the belt (1g-belt.js) runs on east of everything: its outer coast
    if (!ISLAND) { addSolid(BELT.x1, BELT.y0 - B, BELT.x1 + B, BELT.y1 + B, false); addSolid(NORTH.x1, BELT.y0 - B, BELT.x1, BELT.y0, false); }
  } else {
  // west: the strait between the city and the mainland, open only where the sea bridges cross
  y = -SHORE - B;
  for (const c of SEA_ROWS) { addSolid(LAND.x1, y, -SHORE, c - SEA_BRIDGE_W, false); y = c + SEA_BRIDGE_W; }
  addSolid(LAND.x1, y, -SHORE, SPAN + SHORE + B, false);
  }
  // around the mainland (the island's coast is walled in 1h-island.js instead)
  if (!ISLAND) {
  addSolid(LAND.x0 - B, LAND.y0 - B, LAND.x1, LAND.y0, false); addSolid(LAND.x0 - B, LAND.y1, LAND.x1, LAND.y1 + B, false);
  addSolid(LAND.x0 - B, LAND.y0, LAND.x0, LAND.y1, false);
  addSolid(LAND.x0 - B, -SHORE - B, LAND.x1, LAND.y0 - B, false); addSolid(LAND.x0 - B, LAND.y1 + B, LAND.x1, SPAN + SHORE + B, false);
  }
  // east: the strait to the new district (open at the bridges) and the sea around it
  if (!MERGED) {
  y = -SHORE - B;
  y = NORTH.y1;
  for (const c of SEA_ROWS) { addSolid(SPAN + SHORE, y, EAST.x0 - SHORE, c - SEA_BRIDGE_W, false); y = c + SEA_BRIDGE_W; }
  addSolid(SPAN + SHORE, y, EAST.x0 - SHORE, SOUTH.y0, false);
  addSolid(EAST.x0 - SHORE, NORTH.y1, NBR[1] - SEA_BRIDGE_W, EAST.y0 - SHORE, false); addSolid(NBR[1] + SEA_BRIDGE_W, NORTH.y1, EAST.x1 + SHORE + B, EAST.y0 - SHORE, false);
  }
  // the southern sea, open where the two bridges to the south cross it (SBR)
  if (!MERGED) {
  addSolid(EAST.x0 - SHORE, EAST.y1 + SHORE, SBR[1] - SEA_BRIDGE_W, SOUTH.y0, false); addSolid(SBR[1] + SEA_BRIDGE_W, EAST.y1 + SHORE, EAST.x1 + SHORE + B, SOUTH.y0, false);
  }
  if (!MERGED) addSolid(EAST.x1 + SHORE, EAST.y0 - SHORE, EAST.x1 + SHORE + B, EAST.y1 + SHORE, false);
  if (!MERGED) {
  addSolid(-SHORE, NORTH.y1, NBR[0] - SEA_BRIDGE_W, -SHORE, false); addSolid(NBR[0] + SEA_BRIDGE_W, NORTH.y1, SPAN + SHORE, -SHORE, false);
  }
  // and round the north (the northern sea is open where its two bridges cross it, NBR)
  if (!ISLAND) { addSolid(LAND.x1, NORTH.y0 - B, NORTH.x0, NORTH.y1, false); if (!MERGED) addSolid(NORTH.x1, NORTH.y0 - B, NORTH.x1 + B, NORTH.y1, false);
  addSolid(NORTH.x0, NORTH.y0 - B, NORTH.x1, NORTH.y0, false); }
  if (!MERGED) {
  addSolid(-SHORE, SPAN + SHORE, SBR[0] - SEA_BRIDGE_W, SOUTH.y0, false); addSolid(SBR[0] + SEA_BRIDGE_W, SPAN + SHORE, SPAN + SHORE, SOUTH.y0, false);
  }
  // and round the south
  if (!ISLAND) { addSolid(SOUTH.x0 - B, SOUTH.y0, SOUTH.x0, SOUTH.y1 + B, false); if (!MERGED) addSolid(SOUTH.x1, SOUTH.y0, SOUTH.x1 + B, SOUTH.y1 + B, false);
  addSolid(SOUTH.x0 - B, SOUTH.y1, SOUTH.x1 + B, SOUTH.y1 + B, false); }
}
// street trees (kept clear of alley mouths)
const alleyMouths = [];
for (const r of regions) if (r.alley) { const a = r.alley; if (a.h) { const y = (a.y0 + a.y1) / 2; alleyMouths.push([a.x0 - 14, y], [a.x1 + 14, y]); } else { const x = (a.x0 + a.x1) / 2; alleyMouths.push([x, a.y0 - 14], [x, a.y1 + 14]); } }
const nearAlleyMouth = (x, y) => alleyMouths.some(m => dist(x, y, m[0], m[1]) < 36);
for (const e of edges) {
  if (e.bridge || srand() > 0.45) continue;
  for (const side of [-1, 1]) {
    const mx = (e.x0 + e.x1) / 2 + (e.h ? 0 : side * (MARG + 30)), my = (e.y0 + e.y1) / 2 + (e.h ? side * (MARG + 30) : 0);
    const rg = regionAtPoint(mx, my);
    if (rg && ['parking', 'gas', 'paint', 'police', 'hospital'].includes(rg.type)) continue;
    for (let s = MARG + 32; s <= CELL - MARG - 32; s += 76) {
      const x = e.h ? e.x0 + s : e.x0 + side * (RW + 5), y = e.h ? e.y0 + side * (RW + 5) : e.y0 + s;
      if (solidAt(x, y) || nearAlleyMouth(x, y)) continue;
      addTree(e.h ? x : e.x0 + side * (CRW + 5.5), e.h ? e.y0 + side * (CRW + 5.5) : y, sr(20, 28));   // (chỗ cũ thử trước: thứ tự srand không đổi)
    }
  }
}
// lamps at intersection corners and mid-block
for (const n of nodes) {
  if (!n.nb.length) continue;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = n.x + sx * (CRW + 7), y = n.y + sy * (CRW + 7); if (!solidAt(x, y)) lamps.push({ x, y }); }
}
for (const e of edges) {
  const side = (e.a % 2) ? 1 : -1;
  const x = e.h ? (e.x0 + e.x1) / 2 : e.x0 + side * (CRW + 5), y = e.h ? e.y0 + side * (CRW + 5) : (e.y0 + e.y1) / 2;
  if (!solidAt(x, y)) lamps.push({ x, y });
}
// light sources for the night light map (one per intersection, one per mid-block lamp)
const lights = [];
for (const n of nodes) if (n.nb.length) lights.push({ x: n.x, y: n.y, r: n.lit ? 190 : 160 });
for (const L of lamps) {
  if (L.big) { lights.push({ x: L.x, y: L.y, r: 260 }); continue; }
  if (L.tw !== undefined) { if (L.tw) lights.push({ x: L.x, y: L.y, r: 120 }); continue; }   // a post with two arms: one pool of light
  const nn = nodes[nearestNode(L.x, L.y)];
  if (nn && dist(L.x, L.y, nn.x, nn.y) < RW * 2) continue;
  lights.push({ x: L.x, y: L.y, r: 120 });
}
for (const r of regions) if (r.type === 'market') lights.push({ x: r.cx, y: r.cy, r: 300, warm: true });
// traffic signals
for (const n of nodes) {
  if (!n.lit) continue;
  for (const nb of n.nb) {
    const o = nodes[nb], tx = Math.sign(n.x - o.x), ty = Math.sign(n.y - o.y), rx = -ty, ry = tx;
    signals.push({ x: n.x - tx * (CRW + 10) + rx * (CRW + 7), y: n.y - ty * (CRW + 10) + ry * (CRW + 7), node: n, axis: ty === 0 ? 'h' : 'v', a: Math.atan2(ty, tx) });
  }
}
// promenade palms
for (let s = -SHORE + 60; s <= SPAN + SHORE - 60; s += 124) {
  for (const [x, y] of [[s, -108], [s, SPAN + 108], [-108, s], [SPAN + 108, s]]) {
    if (solidAt(x, y) || (x < 0 && nearCause(y, 30))) continue;
    const pr = sr(16, 21), prot = srand() * TAU;
    // (the avenue's bridgeheads came later: the draws above still happen so the city stays the same)
    if ((x < 0 || x > SPAN) && Math.abs(y - AVE_Y) < RW + 30) continue;
    if (y > SPAN && Math.abs(x - SBR[0]) < RW + 30) continue;   // (the bridge to the south, later still)
    if (y < 0 && Math.abs(x - NBR[0]) < RW + 30) continue;      // (and the bridge to the north)
    if (MERGED && ((x < 0 || x > SPAN) ? Math.abs(y - Math.round(y / CELL) * CELL) : Math.abs(x - Math.round(x / CELL) * CELL)) < RW + 30) continue;   // (one landmass: a road leaves every road end)
    palms.push({ x, y, r: pr, rot: prot }); addCirc(x, y, 4, 'palm');
  }
}
/* sidewalk loop helpers */
const _lp = { x: 0, y: 0, dx: 0, dy: 0 };
function loopPos(L, t, out) {
  const w = L.x1 - L.x0, h = L.y1 - L.y0, P = 2 * (w + h);
  t = ((t % P) + P) % P;
  if (t < w) { out.x = L.x0 + t; out.y = L.y0; out.dx = 1; out.dy = 0; }
  else if (t < w + h) { out.x = L.x1; out.y = L.y0 + (t - w); out.dx = 0; out.dy = 1; }
  else if (t < 2 * w + h) { out.x = L.x1 - (t - w - h); out.y = L.y1; out.dx = -1; out.dy = 0; }
  else { out.x = L.x0; out.y = L.y1 - (t - 2 * w - h); out.dx = 0; out.dy = -1; }
  return out;
}
function loopParam(L, x, y) {
  const w = L.x1 - L.x0, h = L.y1 - L.y0;
  const cx = clamp(x, L.x0, L.x1), cy = clamp(y, L.y0, L.y1);
  const dT = cy - L.y0, dB = L.y1 - cy, dL = cx - L.x0, dR = L.x1 - cx, m = Math.min(dT, dB, dL, dR);
  if (m === dT) return cx - L.x0;
  if (m === dR) return w + (cy - L.y0);
  if (m === dB) return w + h + (L.x1 - cx);
  return 2 * w + h + (L.y1 - cy);
}
const landRegions = regions.filter(r => r.loop);
function randomSidewalkPoint(minD, maxD, fx, fy, types) {
  for (let k = 0; k < 80; k++) {
    const r = pick(landRegions);
    if (types && !types.includes(r.type)) continue;
    const L = r.loop, t = Math.random() * 2 * (L.x1 - L.x0 + L.y1 - L.y0);
    loopPos(L, t, _lp);
    const d = dist(_lp.x, _lp.y, fx, fy);
    if (d >= minD && d <= maxD) return { x: _lp.x, y: _lp.y, reg: r, t };
  }
  const r = pick(landRegions), L = r.loop; loopPos(L, 0, _lp); return { x: _lp.x, y: _lp.y, reg: r, t: 0 };
}
/* lì xì pickups */
(function () {
  const cand = [];
  const alleyRegs = regions.filter(r => r.alley);
  for (const r of alleyRegs) { const a = r.alley; cand.push({ x: a.h ? lerp(a.x0 + 40, a.x1 - 40, srand()) : (a.x0 + a.x1) / 2, y: a.h ? (a.y0 + a.y1) / 2 : lerp(a.y0 + 40, a.y1 - 40, srand()), pri: 0 }); }
  const chosen = [];
  while (chosen.length < 9 && cand.length) chosen.push(cand.splice(Math.floor(srand() * cand.length), 1)[0]);
  const open = regions.filter(r => ['park', 'downtown', 'pagoda', 'stadium'].includes(r.type));
  let guard = 0;
  while (chosen.length < 15 && guard++ < 400) {
    const r = spick(open), x = sr(r.in.x0 + 20, r.in.x1 - 20), y = sr(r.in.y0 + 20, r.in.y1 - 20);
    if (solidAt(x, y) || circAt(x, y, 14)) continue;
    chosen.push({ x, y });
  }
  for (let k = 0; k < 3; k++) { const s = sr(200, SPAN - 200); chosen.push(spick([{ x: s, y: -96 }, { x: SPAN + 96, y: s }, { x: s, y: SPAN + 96 }])); }
  guard = 0;
  while (chosen.length < 24 && guard++ < 400) {
    const r = spick(landRegions), L = r.loop; loopPos(L, srand() * 2 * (L.x1 - L.x0 + L.y1 - L.y0), _lp);
    if (circAt(_lp.x, _lp.y, 12)) continue;
    chosen.push({ x: _lp.x, y: _lp.y });
  }
  chosen.forEach((c, i) => pickups.push({ id: i, x: c.x, y: c.y, taken: false }));
})();
/* mission contacts */
const CONTACTS = [
  { id: 'giao', who: 'Cô Ba', reg: regAt(3, 8), side: 'B', color: '#ffb23e', look: { shirt: '#c0392b', pants: '#2b2b33', skin: '#e4b896', hair: '#1a1410', hat: true } },
  { id: 'xeom', who: 'Anh Tư', reg: regAt(7, 9), side: 'T', color: '#ffb23e', look: { shirt: '#2e7d32', pants: '#1f2a36', skin: '#c99a6e', hair: '#141110', hat: false } },
  { id: 'dua', who: 'Bé Na', reg: regAt(9, 6), side: 'B', color: '#ffb23e', look: { shirt: '#ff4f8b', pants: '#111', skin: '#efcfae', hair: '#3a2416', hat: false } },
  { id: 'truy', who: 'Chú Sáu', reg: regAt(8, 3), side: 'L', color: '#ffb23e', look: { shirt: '#e9e4d8', pants: '#3a3a3a', skin: '#d8ab82', hair: '#9a9a9a', hat: false } },
];
for (const c of CONTACTS) {
  const L = c.reg.loop, mx = (L.x0 + L.x1) / 2, my = (L.y0 + L.y1) / 2;
  if (c.side === 'T') { c.x = mx; c.y = L.y0; c.a = -Math.PI / 2; }
  else if (c.side === 'B') { c.x = mx; c.y = L.y1; c.a = Math.PI / 2; }
  else if (c.side === 'L') { c.x = L.x0; c.y = my; c.a = Math.PI; }
  else { c.x = L.x1; c.y = my; c.a = 0; }
  c.inside = false;
}
const BSORT = buildings.slice().sort((a, b) => a.z - b.z);

/* ---------------- graph helpers ---------------- */
// ez: the height of the thing asking; one up on a raised road skips the junction under an overpass (n.fly)
function nearestNode(x, y, ez) {
  if (LAND_GRAPH && (x < -SHORE || x > SPAN + SHORE || y > SPAN + SHORE || y < -SHORE - 60)) return nearestLandNode(x, y, false, ez);
  const i = clamp(Math.round(x / CELL), 0, N - 1), j = clamp(Math.round(y / CELL), 0, N - 1);
  let best = -1, bd = 1e18;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
    const n = nodes[ii + jj * N]; if (!n.nb.length || (n.fly && ez > 1.5)) continue;
    const d = dist2(x, y, n.x, n.y); if (d < bd) { bd = d; best = n.id; }
  }
  return best;
}
function nearestNodeClear(x, y, ez) {
  if (LAND_GRAPH && (x < -SHORE || x > SPAN + SHORE || y > SPAN + SHORE || y < -SHORE - 60)) return nearestLandNode(x, y, true, ez);
  const i = clamp(Math.round(x / CELL), 0, N - 1), j = clamp(Math.round(y / CELL), 0, N - 1);
  const c = [];
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
    const n = nodes[ii + jj * N]; if (n.nb.length && !(n.fly && ez > 1.5)) c.push(n);
  }
  c.sort((a, b) => dist2(x, y, a.x, a.y) - dist2(x, y, b.x, b.y));
  for (const n of c) if (clearPath(x, y, n.x, n.y)) return n.id;
  return c.length ? c[0].id : 0;
}
// turnCost: extra cost of each turn (expert drivers prefer long straights to a staircase of corners)
const BANK = 1 << 20;   // key of the edge a→b in a ban set: a * BANK + b
function astar(s, g, ban, turnCost, hx, hy) {   // hx, hy: the way the car faces at s (a turn there counts too)
  if (s < 0 || g < 0) return null;
  if (s === g) return [s];
  const NN = nodes.length, gs = new Float64Array(NN).fill(Infinity), fs = new Float64Array(NN).fill(Infinity), came = new Int32Array(NN).fill(-1), inO = new Uint8Array(NN);
  const hh = (a) => (Math.abs(nodes[a].i - nodes[g].i) + Math.abs(nodes[a].j - nodes[g].j)) * CELL;
  const open = [s]; gs[s] = 0; fs[s] = hh(s); inO[s] = 1;
  while (open.length) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (fs[open[k]] < fs[open[bi]]) bi = k;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop(); inO[cur] = 0;
    if (cur === g) { const p = [g]; let c = g; while (came[c] >= 0) { c = came[c]; p.push(c); } return p.reverse(); }
    for (const nb of nodes[cur].nb) {
      if (cur === s && nb === ban) continue;
      if (ban && ban.has && ban.has(cur * BANK + nb)) continue;   // a set of banned edges (a jammed road)
      const A = nodes[cur], B = nodes[nb];
      let t = gs[cur] + (A.xg || B.xg ? Math.abs(A.x - B.x) + Math.abs(A.y - B.y) : CELL);
      if (turnCost && (came[cur] >= 0 || (cur === s && hx !== undefined))) { const Z = came[cur] >= 0 ? nodes[came[cur]] : { x: A.x - hx, y: A.y - hy }, ax = A.x - Z.x, ay = A.y - Z.y, bx = B.x - A.x, by = B.y - A.y; if (ax * bx + ay * by < 0.7 * Math.hypot(ax, ay) * Math.hypot(bx, by)) t += turnCost; }
      if (t < gs[nb]) { came[nb] = cur; gs[nb] = t; fs[nb] = t + hh(nb); if (!inO[nb]) { open.push(nb); inO[nb] = 1; } }
    }
  }
  return null;
}

/* ---------------- vehicles ---------------- */
// an army vehicle that carries soldiers: gang war, zombie attacks, the soldiers' tasks
function armyCar(x, y, a, o) { return makeVehicle('van', x, y, a, Object.assign({ model: 'apc', color: '#4b5a32' }, o)); }
// the length and width of the body that is drawn, mirrors left out (measured on the models of 3z-xedata.js; 1 = 10 cm): what cars, people and
// bullets bump into is the car itself, not a wider box around it (người dùng chọn: "thu bề ngang ô tô về đúng cỡ xe thật").
// tw: the track the steering and rolling over were tuned with, left as it was
const VSIZE = { sedan: [43.6, 16.8], sedan_ki: [44, 16.8], sedan_rs: [44.4, 18.4], sedan_lux: [48.2, 18.6], suv: [43.4, 17.8], suv_lx: [48.2, 19.6], pickup: [48, 17], pickup_lb: [49, 19], mpv_gd: [42.5, 17], taxi: [42.5, 17], hatch: [38.6, 17], hatch_mi: [33, 15.6],
  sport: [44.2, 19.6], sport_gt: [46.5, 19.3], sport_r35: [45, 18], sport_f8: [44.8, 19], sport_sv: [44.6, 19.8], sport_hy: [42.5, 20], sport_az: [45.5, 18.4], sport_v12: [47, 22.4], police: [46, 18.6] }, _carDef = {};
function carDef(type, model) {
  if (model && MODEL_DEF[model]) return MODEL_DEF[model];
  const q = VSIZE[model]; if (!q || type === 'moto') return VDEF[type];
  const k = type + '/' + model; return _carDef[k] || (_carDef[k] = Object.assign({}, VDEF[type], { L: q[0], W: q[1] }));
}
const CAR_COLORS = ['#d8d4cc', '#2c2f38', '#b3262e', '#2457a6', '#e3e0d6', '#7b8794', '#1f6b5c', '#c98a2b', '#5a3d7a', '#9c9a95', '#f2f0ea', '#3b4a5e', '#8c2f39', '#41689c'];
const MOTO_COLORS = ['#202124', '#7d8a8f', '#2a2338', '#e9e6de', '#a3161c', '#1d3f73', '#b9bcc0', '#3a3d42', '#5b4a3a', '#c8b27a'];
const SKINS = ['#e8c4a0', '#d9a77f', '#c68c5f', '#f0d0b0', '#b9875f'];
const SHIRTS = ['#e74c3c', '#3498db', '#f1c40f', '#ecf0f1', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c', '#34495e', '#f5b7b1', '#a3e4d7', '#d35400', '#fdfefe', '#5d6d7e', '#f8c471'];
const PANTS = ['#2c3e50', '#1b2631', '#5d4037', '#283747', '#424949', '#6e2c00', '#17202a', '#7d6608'];
const HAIRS = ['#1a1410', '#241a12', '#2e2016', '#0f0f10', '#3b2a1c'];
const HELMETS = ['#e8e4da', '#c0392b', '#f1c40f', '#2980b9', '#27ae60', '#ecf0f1', '#e67e22', '#8e44ad', '#d35400', '#1abc9c'];
const vehicles = [];
let VID = 1;
function makeCircles(d) { const r = d.W / 2 + 1, n = Math.max(2, Math.ceil(d.L / (2 * r))), span = d.L / 2 - r, offs = []; for (let k = 0; k < n; k++) offs.push(-span + 2 * span * k / (n - 1)); return { r, offs }; }
function defaultColor(type) {
  switch (type) {
    case 'moto': return pick(MOTO_COLORS);
    case 'taxi': return '#2f9e5a';
    case 'police': return '#eef0f3';
    case 'bus': return pick(['#e2b53a', '#2e7d5b', '#d9534f', '#2f6db5']);
    case 'van': return pick(['#e8e6e0', '#c9ced6', '#8fa3b8', '#d8c08a', '#b9c6a5']);
    case 'sport': return pick(['#d62828', '#f4a300', '#1d4ed8', '#16181d', '#e5e5e5', '#7c3aed', '#0e9f6e']);
    default: return pick(CAR_COLORS);
  }
}
function vehColors(v) { return { body: v.color, roof: shadeHex(v.color, 0.16), dark: shadeHex(v.color, -0.3) }; }
function makeVehicle(type, x, y, a, o = {}) {
  const id = VID++, model = o.model || (o.amb && type === 'van' ? 'van_amb' : vehModel(type, id)), d = carDef(type, model);
  const v = {
    id, type, d, x, y, a, vx: 0, vy: 0, w: 0, vf: 0, speed: 0, slip: 0, throttle: 0, steer: 0, hb: false,
    hp: d.hp, maxHp: d.hp, color: o.color || defaultColor(type), driver: o.driver || null, role: o.role || 'traffic', ai: null,
    dead: false, wreck: false, fireT: 0, sleep: !!o.sleep, siren: false, hornOn: false, spinT: 0, circles: makeCircles(d),
    rider: { shirt: pick(SHIRTS), helmet: pick(HELMETS) }, passenger: null, spot: o.spot || null, mission: !!o.mission,
    smokeT: 0, lastSkid: null, joyRev: 0, joyStuck: 0, amb: !!o.amb, flash: Math.random() * 10, honkT: 0, hitByPlayer: 0,
  };
  v.model = model;
  // the styles from the user's pictures come in the picture's paint (the scooter keeps its many colours)
  if (!o.color && v.model !== 'moto' && typeof MODEL_COLOR !== 'undefined' && MODEL_COLOR[v.model]) v.color = MODEL_COLOR[v.model];
  v.cols = vehColors(v);
  vehicles.push(v);
  return v;
}
// body styles that share one set of physics: chosen from the id, so no random number is drawn
const VMODELS = { sport: ['sport', 'sport_gt', 'sport_r35', 'sport_f8', 'sport_sv', 'sport_hy', 'sport_hy'], sedan: ['sedan', 'sedan', 'suv', 'sedan_rs', 'sedan_lux', 'suv_lx', 'pickup'], moto: ['moto', 'moto', 'moto_sh2', 'moto_sh2', 'moto_ex', 'moto_ex', 'moto_rr', 'moto_r15', 'moto_tg', 'moto_vi', 'moto_vi'] };
function vehModel(type, id) { const l = VMODELS[type]; return l ? l[hash3(id, 7, 3) % l.length] : type; }
function repaint(v, color) { v.color = color; v.cols = vehColors(v); }

function vehStep(v, dt) {
  if (v.sleep || v.ghost) return;
  if (v.boat) { boatStep(v, dt); return; }   // 6zz-thuyen.js
  if (v.driver === 'player' && !v.dead && !v.upside && !v.flip) { playerVehStep(v, dt); suspStep(v, dt); return; }
  if (v.dst) v.dst.s = 'grip';
  const d = v.d;
  let ca = Math.cos(v.a), sa = Math.sin(v.a);
  let vf = v.vx * ca + v.vy * sa, vl = -v.vx * sa + v.vy * ca;
  if (v.flip) flipStep(v, dt);
  const thr = (v.dead || !v.driver || v.upside) ? 0 : v.throttle;
  // nitro (player only): much stronger pull and a higher top speed while it lasts
  const boost = v.boost && v.driver === 'player' && !v.dead, acc = boost ? d.acc * 1.9 : d.acc, vmax = boost ? d.max * 1.3 : d.max;
  if (thr > 0) {
    if (vf < -8) vf += d.brake * thr * dt;
    else if (vf < vmax) vf = Math.min(vmax, vf + acc * thr * dt * (1 - 0.6 * Math.max(0, vf) / vmax));
  } else if (thr < 0) {
    if (vf > 8) vf -= d.brake * -thr * dt;
    else if (vf > -d.max * 0.32) vf -= d.acc * 0.55 * -thr * dt;
  } else {
    const c = (v.driver ? 70 : 150) * dt; vf = Math.abs(vf) < c ? 0 : vf - Math.sign(vf) * c;
  }
  if (v.hb) { const c = 230 * dt; vf = Math.abs(vf) < c ? 0 : vf - Math.sign(vf) * c; }
  if (vf > vmax) vf -= (vf - vmax) * Math.min(1, 2 * dt);
  const sp = Math.abs(vf);
  let grip = (v.hb ? 1.7 : d.grip * (1 - 0.22 * Math.min(1, sp / d.max))) * (1 - 0.2 * G.wet);   // wet roads are slippery
  if (v.spinT > 0) { grip *= 0.35; v.spinT -= dt; }
  if (v.dead || !v.driver || v.upside) grip = Math.max(grip, v.upside ? 7 : 5);
  const vl2 = vl * Math.exp(-grip * dt);
  v.slip = Math.abs(vl);
  const tf = Math.min(1, sp / 120) * (1 - 0.42 * Math.min(1, sp / d.max));
  let tw = (v.dead || !v.driver || v.upside || (v.flip && !v.flip.done)) ? 0 : v.steer * d.turn * tf * (vf < 0 ? -1 : 1);
  if (v.hb) tw *= 1.5;
  const yg = v.spinT > 0 ? 1.8 : (v.hb ? 4.5 : 11);
  v.w += (tw - v.w) * Math.min(1, yg * dt);
  v.a += v.w * dt;
  ca = Math.cos(v.a); sa = Math.sin(v.a);
  v.vx = ca * vf - sa * vl2; v.vy = sa * vf + ca * vl2;
  v.x += v.vx * dt; v.y += v.vy * dt;
  v.vf = vf; v.speed = Math.hypot(v.vx, v.vy); v.ay = vf * v.w;
  suspStep(v, dt);
}

/* ---------- handling of the player's car ----------
   Arcade "fake physics" with a small state machine, so the driver always feels in control
   (not a real tyre model):
   grip  — the car goes where the front wheels point, up to what the tyres can hold: past that
           it runs wide (understeer). Weight moves with the suspension: braking loads the front
           (turns in better), throttle loads the rear.
   drift — the car slides at an angle the driver sets: the path turns at a rate the driver
           sets too (steer in = tighter, counter-steer = wider and straightens up), throttle
           holds the slide, lifting off ends it. Start it with the handbrake, a quick tap of
           the brake while steering, or full throttle in a rear-drive car.
   After a hard hit (spinT) the tyres hold little until the car settles.
   Units: 10 units = 1 m, so 1 g = 98 units/s². */
const G0 = 98;
// cg: centre of gravity height; wf: weight on the front; drv: driven wheels; g: tyre grip (in g);
// hz, z: suspension stiffness (bounce frequency) and damping; drift: how far it likes to slide
const HD = {
  moto: { cg: 7, wf: 0.48, drv: 'R', g: 2.3, hz: 2.6, z: 0.7, drift: 0.45 },
  hatch: { cg: 5.4, wf: 0.62, drv: 'F', g: 2.2, hz: 1.8, z: 0.45, drift: 0.85 },
  sedan: { cg: 5.6, wf: 0.57, drv: 'F', g: 2.15, hz: 1.5, z: 0.4, drift: 0.9 },
  suv: { cg: 8, wf: 0.55, drv: 'A', g: 1.95, hz: 1.3, z: 0.38, drift: 0.75 },
  taxi: { cg: 5.6, wf: 0.57, drv: 'F', g: 2.15, hz: 1.5, z: 0.4, drift: 0.9 },
  police: { cg: 5, wf: 0.52, drv: 'R', g: 2.45, hz: 2, z: 0.5, drift: 1.05 },
  sport: { cg: 4, wf: 0.43, drv: 'R', g: 2.7, hz: 2.4, z: 0.6, drift: 1.15 },
  sport_r35: { cg: 4.6, wf: 0.54, drv: 'A', g: 2.8, hz: 2.4, z: 0.6, drift: 0.95 },
  sport_sv: { cg: 3.8, wf: 0.43, drv: 'A', g: 2.85, hz: 2.5, z: 0.6, drift: 1.05 },
  sedan_rs: { cg: 5.3, wf: 0.58, drv: 'F', g: 2.3, hz: 1.8, z: 0.45, drift: 1.0 },
  sedan_lux: { cg: 5.2, wf: 0.53, drv: 'R', g: 2.3, hz: 1.4, z: 0.45, drift: 0.95 },
  suv_lx: { cg: 8.4, wf: 0.55, drv: 'A', g: 1.95, hz: 1.25, z: 0.38, drift: 0.7 },
  van: { cg: 9.8, wf: 0.55, drv: 'R', g: 1.8, hz: 1.35, z: 0.35, drift: 0.65 },
  apc: { cg: 4.6, wf: 0.5, drv: 'A', g: 2.05, hz: 1.5, z: 0.5, drift: 0.5 },
  bus: { cg: 12, wf: 0.4, drv: 'R', g: 1.45, hz: 1.15, z: 0.32, drift: 0.35 },
};
function hd(v) { return v._hd || (v._hd = HD[v.model] || HD[v.type] || HD.sedan); }
// driving aids, picked in the pause menu (HỖ TRỢ LÁI): grip scale, largest slide angle, ABS
// (brakes never lock), roll stability control, and whether an over-rotated slide spins out
const ASSIST = {
  easy: { name: 'DỄ', grip: 1.45, bmax: 0.62, abs: true, rsc: true, spin: false },
  mid: { name: 'CÂN BẰNG', grip: 1.15, bmax: 0.85, abs: true, rsc: true, spin: false },
  real: { name: 'THỰC TẾ', grip: 0.95, bmax: 1.25, abs: false, rsc: false, spin: true },
};
const ASSIST_ORDER = ['mid', 'real', 'easy'];
const DRIVE = { pick: 'mid' };
try { const a = localStorage.getItem('pkn-assist'); if (ASSIST[a]) DRIVE.pick = a; } catch (e) { /* storage unavailable */ }
function assist() { return ASSIST[DRIVE.pick] || ASSIST.mid; }
// what the tyres are on: g = grip, bump = how rough, drag = rolling resistance
const SURF = { road: { k: 'road', g: 1, bump: 0.25, drag: 0 }, walk: { k: 'walk', g: 0.96, bump: 0.6, drag: 0.05 }, dirt: { k: 'dirt', g: 0.7, bump: 1.7, drag: 0.35 }, snow: { k: 'snow', g: 0.5, bump: 0.8, drag: 0.22 } };
let ELEV_SURF = false;   // set by 1i-elev.js: a raised road (bridge, overpass, mountain road) is road under the tyres
function surfaceAt(x, y) {
  if (kmRoad(x, y)) return SURF.road;   // the avenue of the villas (6zu-khumoi.js)
  if (ELEV_SURF && elevTop(x, y) > 0.5) return SURF.road;
  // Đường liên miền dùng chung một lưới, kể cả khi hai đầu ở hai vùng khác nhau.
  if (MERGE_READY && (x < 0 || y < 0 || x > SPAN || y > SPAN) && mergeRoadDist(x, y) < 0) return SURF.road;
  if (x > 10300 && tienFlat(x, y)) return x >= TIEN.x0 && tienPave(x, y) ? SURF.walk : SURF.dirt;   // the immortals' land (1g2-tutien.js)
  if (x < LAND.x1) {
    if (roadDist(x, y) >= 0) return SURF.dirt;
    return landRoadKind(x, y) === 'dirt' ? SURF.dirt : SURF.road;
  }
  if (BELT_READY && inBelt(x, y)) return bZoneAt(y).k === 'snow' ? SURF.snow : SURF.dirt;   // the cross-map road's land (1g-belt.js)
  if (MERGE_READY && inMerge(x, y)) return SURF.dirt;   // the land in the old straits (1f-merge.js)
  if (y > SPAN + SHORE && x > -SHORE && SOUTH_READY) return southRoadDist(x, y) < 0 ? SURF.road : SURF.dirt;   // the south (1d-south.js)
  if (y < -SHORE && x > -SHORE && NORTH_READY) return northRoadDist(x, y) < 0 ? SURF.road : nBiome(x, y) === 'snow' ? SURF.snow : SURF.dirt;   // the north (1e-north.js): slippery snow
  if (ISL_READY && !inContent(x, y)) return SURF.dirt;   // the wild land of the island (1h-island.js)
  if (x < 0 || y < 0 || x > SPAN || y > SPAN) return SURF.road;
  const dx = Math.abs(x - Math.round(x / CELL) * CELL), dy = Math.abs(y - Math.round(y / CELL) * CELL);
  return Math.min(dx, dy) <= CRW ? SURF.road : SURF.walk;
}
function playerVehStep(v, dt) {
  const d = v.d, h = hd(v), A = assist(), moto = v.type === 'moto';
  const active = tyreRoad(v), wear = active && v.tyreWear;
  const worn = wear ? Math.max(wear[0],wear[1],wear[2],wear[3]) : 0;
  const st = v.dst || (v.dst = { s: 'grip', t: 0, dir: 1, lift: 0, brT: 0, pw: 0, pts: 0, hit: false, tip: 0 });
  st.t += dt;
  let ca = Math.cos(v.a), sa = Math.sin(v.a);
  let vf = v.vx * ca + v.vy * sa, vl = -v.vx * sa + v.vy * ca;
  const thr = v._air ? 0 : v.throttle * (v._trac === undefined ? 1 : v._trac), steer = v._air ? 0 : clamp(v.steer + tyrePull(v,wear),-1,1), hb = v.hb && !v._air;   // in the air the wheels do nothing; on too steep a hill they spin (1j-hill.js)
  const boost = v.boost && !v.dead, acc = boost ? d.acc * 1.9 : d.acc, vmax = boost ? d.max * 1.3 : d.max;
  const surf = surfaceAt(v.x, v.y);
  if (v.surf && v.surf !== surf && v.sus && v.speed > 40) v.sus.yv += (surf === SURF.road ? -1 : 1) * Math.min(14, v.speed * 0.04);   // kerb
  v.surf = surf;
  const brake = active ? tyreBrake(v,surf,worn) : d.brake;
  const tyre = (1 - GAME_CONFIG.wheels.gripLoss*worn) * surf.g * (1 - 0.2 * G.wet) * (v.gripK || 1) * (v.driver === 'player' ? skK('lop') : 1), aMax = h.g * A.grip * G0 * tyre;
  // weight transfer from the suspension pitch (+ nose up): braking loads the front, throttle the rear
  const pitch = v.sus ? v.sus.p : 0, fLoad = clamp(1 - pitch * 6, 0.65, 1.35), rLoad = clamp(1 + pitch * 6, 0.65, 1.35);
  const tipA = moto ? 1e9 : (d.tw || d.W) * 0.5 / h.cg * G0 * 1.5;    // sideways pull that lifts the inner wheels
  const sp = Math.hypot(v.vx, v.vy);
  // the slide starts: handbrake, a short brake tap while steering, or power in a rear-drive car
  if (st.s === 'grip' && v.spinT <= 0) {
    let go = hb && Math.abs(steer) > 0.3 && sp > 110;
    if (thr < -0.3 && vf > 140 && Math.abs(steer) > 0.5) st.brT += dt;
    else { if (st.brT > 0 && st.brT < 0.45 && Math.abs(steer) > 0.5 && sp > 130) go = true; st.brT = 0; }
    // power oversteer (rear-drive sports and police cars): full throttle at the grip limit for a moment
    if (h.drift >= 1 && thr > 0.9 && Math.abs(steer) > 0.8 && sp > 130 && sp < vmax * 0.85 && Math.abs(vf * v.w) > aMax * 0.8 * rLoad) st.pw += dt; else st.pw = 0;
    if (st.pw > 0.25) go = true;
    if (go) { st.s = 'drift'; st.t = 0; st.pw = 0; st.dir = Math.sign(steer) || Math.sign(v.w) || 1; st.lift = 0; st.pts = 0; st.hit = false; }
  }
  let ay;
  if (st.s === 'drift') {
    const th = Math.atan2(v.vy, v.vx), into = steer * st.dir;
    let beta = wrapAng(v.a - th);
    const bmax = A.bmax * (moto ? 0.4 : Math.min(1.15, h.drift + 0.15));
    let bT = (0.38 + 0.3 * Math.max(0, into) + 0.12 * Math.max(0, thr) - 0.55 * Math.max(0, -into) + (hb ? 0.15 : 0)) * h.drift;
    if (A.spin && h.drv === 'R' && thr > 0.9 && into > 0.5) bT += 0.5;     // too much power: it keeps rotating
    bT = st.dir * clamp(bT, 0.1, A.spin ? 2 : bmax);
    beta += (bT - beta) * Math.min(1, (into < -0.4 ? 6 : 3.5) * dt);   // counter-steer straightens it quicker
    // the path turns at a rate the driver sets, up to a little more than the grip would allow
    const turnK = Math.max(0.06, 0.45 + 0.7 * Math.max(0, into) + 0.2 * Math.max(0, thr) - 0.55 * Math.max(0, -into));
    let wPath = st.dir * turnK * Math.min(2.4, aMax * 0.95 / Math.max(sp, 60));
    if (A.rsc && Math.abs(sp * wPath) > tipA * 0.9) wPath = Math.sign(wPath) * tipA * 0.9 / Math.max(sp, 1);
    // the slide scrubs speed (more at a bigger angle); throttle keeps it going
    let s2 = sp - sp * Math.abs(Math.sin(beta)) * 0.5 * dt;
    if (thr > 0) s2 += acc * 0.62 * thr * dt * Math.max(0, 1 - s2 / vmax);
    else if (thr < 0) s2 -= brake * 0.7 * -thr * dt;
    if (hb) s2 -= 110 * dt;
    s2 = Math.max(0, s2 - s2 * surf.drag * dt);
    const th2 = th + wPath * dt, a2 = th2 + beta;
    v.vx = Math.cos(th2) * s2; v.vy = Math.sin(th2) * s2;
    v.w = wrapAng(a2 - v.a) / dt; v.a = a2;
    ay = s2 * wPath;
    st.pts += s2 * Math.abs(Math.sin(beta)) * dt * 0.1;
    // the slide ends: lifting off, counter-steering it straight, too slow, or (THỰC TẾ) spinning out
    st.lift = thr > 0.05 || hb ? 0 : st.lift + dt;
    const spun = A.spin && Math.abs(beta) > 1.35;
    if (st.lift > 0.3 || (into < -0.4 && Math.abs(beta) < 0.14) || s2 < 75 || st.hit || spun) {
      if (spun) { v.spinT = 0.9; toast('Xe xoay vòng!'); }
      driftEnd(v, st, !st.hit && !spun);
    }
    vf = Math.cos(beta) * s2; vl = -Math.sin(beta) * s2;
  } else {
    // Quãng phanh phụ thuộc tải, độ ướt, mặt đường và tình trạng lốp.
    if (thr > 0) {
      if (vf < -8) vf += brake * thr * dt;
      else if (vf < vmax) vf = Math.min(vmax, vf + acc * thr * dt * (1 - 0.6 * Math.max(0, vf) / vmax));
    } else if (thr < 0) {
      if (vf > 8) vf -= brake * -thr * dt;
      else if (vf > -d.max * 0.32) vf -= d.acc * 0.55 * -thr * dt;
    } else { const c = 70 * dt; vf = Math.abs(vf) < c ? 0 : vf - Math.sign(vf) * c; }
    if (hb) { const c = 230 * dt; vf = Math.abs(vf) < c ? 0 : vf - Math.sign(vf) * c; }
    if (vf > vmax) vf -= (vf - vmax) * Math.min(1, 2 * dt);
    vf -= vf * (surf.drag + GAME_CONFIG.wheels.drag*worn) * dt;
    const spd = Math.abs(vf), wb = d.L * 0.6;
    // steering: front wheel angle shrinks a little with speed; the yaw rate the wheels ask for,
    // capped by what the front tyres hold (more with the nose loaded, less with locked brakes)
    const lock = (moto ? 0.75 : 0.62) / (1 + spd / 420);
    const wKin = vf * Math.tan(steer * lock) / wb;
    let front = aMax * Math.sqrt(fLoad);
    if (!A.abs && thr < -0.9 && vf > 100) front *= 0.45;     // no ABS: locked front wheels barely steer
    let wLim = front / Math.max(spd, 40);
    if (A.rsc && spd * wLim > tipA * 0.9) wLim = tipA * 0.9 / Math.max(spd, 1);   // stability control
    let wT = clamp(wKin, -wLim, wLim);
    if (!A.abs && Math.abs(wKin) > wLim * 1.6) wT *= 0.85;   // THỰC TẾ: too much lock scrubs the front
    if (v.spinT > 0) { v.spinT -= dt; v.w += (wT * 0.3 - v.w) * Math.min(1, 1.6 * dt); }
    else v.w += (wT - v.w) * Math.min(1, (moto ? 12 : 10) * dt);
    v.a += v.w * dt;
    // sideways sliding dies off as the rear tyres bite (softly just after a drift, so it does not snap)
    let kLat = (moto ? 14 : 12) * rLoad * tyre;
    if (hb) kLat = 1.7;
    if (st.t < 0.4) kLat *= 0.4 + 1.5 * st.t;
    if (v.spinT > 0) kLat *= 0.3;
    if (v._air) kLat = 0; else if (v._trac < 1) kLat *= 0.25 + 0.75 * v._trac;
    vl *= Math.exp(-kLat * dt);
    ca = Math.cos(v.a); sa = Math.sin(v.a);
    v.vx = ca * vf - sa * vl; v.vy = sa * vf + ca * vl;
    ay = vf * v.w;
  }
  // centre of gravity: a hard turn in a tall car lifts the inner wheels; without stability
  // control (THỰC TẾ) it can roll over
  const over = Math.abs(ay) / tipA;
  v.tip = clamp((over - 0.85) / 0.25, 0, 1);
  if (!A.rsc && over > 1) { st.tip += dt * (over - 0.95) * 5; if (st.tip > 1) { st.tip = 0; driftEnd(v, st, false); flipCar(v, ay > 0 ? -1 : 1, 1); } }
  else st.tip = Math.max(0, st.tip - dt * 2);
  v.x += v.vx * dt; v.y += v.vy * dt;
  v.vf = vf; v.slip = Math.abs(vl); v.ay = ay; v.speed = Math.hypot(v.vx, v.vy);
  if (moto) tyreSkid(v,dt,active,worn);
}
function driftEnd(v, st, clean) {
  if (st.s !== 'drift') return;
  st.s = 'grip'; st.t = 0;
  if (clean && st.pts > 30 && v.driver === 'player') {
    const p = Math.round(st.pts);
    P.nitro = Math.min(1, P.nitro + Math.min(0.4, p / 400));
    P.driftBest = Math.max(P.driftBest || 0, p);
    floatText(v.x, v.y, 'DRIFT +' + p, '#7fd6ff');
  }
  st.pts = 0;
}
// suspension: the body pitches, rolls and bounces on springs (visual, and the pitch moves the
// player's grip between front and back). Moto: the lean into a turn.
function suspStep(v, dt) {
  const h = hd(v), s = v.sus || (v.sus = { p: 0, pv: 0, r: 0, rv: 0, y: 0, yv: 0, vf: v.vf || 0, odo: 0, nb: 0 });
  const vf = v.vf || 0, ax = clamp((vf - s.vf) / Math.max(dt, 1e-4), -1500, 1500), ay = v.ay || 0; s.vf = vf;
  v.odo = (v.odo || 0) + vf * dt;   // distance rolled: turns the wheels
  const moto = v.type === 'moto', w = TAU * h.hz, z = h.z;
  const pT = clamp(ax * h.cg * 1.5e-5, -0.09, 0.07);
  const rT = moto ? clamp(Math.atan(ay / G0) * 0.55, -0.6, 0.6) : clamp(-ay * h.cg * 5e-5 - (v.tip || 0) * Math.sign(ay) * 0.1, -0.2, 0.2);
  s.pv += (w * w * (pT - s.p) - 2 * z * w * s.pv) * dt; s.p += s.pv * dt;
  s.rv += (w * w * (rT - s.r) - 2 * z * w * s.rv) * dt; s.r += s.rv * dt;
  // bumps in the road: a small kick every few metres, bigger off the road and at speed
  const sp = v.speed || 0;
  s.odo += sp * dt;
  if (s.odo > s.nb) {
    const surf = v.surf || SURF.road, q = (hash3(s.nb | 0, v.id, 5) % 1000) / 1000 - 0.5;
    s.nb = s.odo + 30 + (hash3(v.id, s.nb | 0, 9) % 60);
    s.yv += q * surf.bump * Math.min(1, sp / 300) * 6; s.rv += q * surf.bump * Math.min(1, sp / 300) * 0.08;
  }
  s.yv += (w * w * (0 - s.y) - 2 * z * w * s.yv) * dt; s.y += s.yv * dt;
  s.p = clamp(s.p, -0.15, 0.15); s.y = clamp(s.y, -1.5, 1.5);
}
function inertia(v) { return v.d.mass * (v.d.L * v.d.L + (v.d.tw || v.d.W) ** 2) / 12; }
function impulseStatic(v, px, py, nx, ny) {
  const rx = px - v.x, ry = py - v.y;
  const vcx = v.vx - v.w * ry, vcy = v.vy + v.w * rx;
  const vn = vcx * nx + vcy * ny;
  if (vn >= 0) return 0;
  const m = v.d.mass, I = inertia(v), rn = rx * ny - ry * nx;
  const j = -(1.25) * vn / (1 / m + rn * rn / I);
  v.vx += j * nx / m; v.vy += j * ny / m; v.w += rn * j / I * 0.3;
  const tx = -ny, ty = nx, vt = vcx * tx + vcy * ty;
  const jt = clamp(-vt * 0.12 * m, -Math.abs(j) * 0.4, Math.abs(j) * 0.4);
  v.vx += jt * tx / m; v.vy += jt * ty / m;
  const impact = -vn;
  if (impact > 70) {
    worldEmit('impact',px,py,{source:v,target:null,power:impact});
    onVehicleImpact(v, impact, px, py, null);
  }
  return impact;
}
function collideStatic(v) {
  if (v.ez > ELEV_ON && !v._hl) return;   // on a raised road: its rails hold it (1i-elev.js); on a hill trees and houses still count
  const c = v.circles, ca = Math.cos(v.a), sa = Math.sin(v.a);
  const qs = querySolids(v.x, v.y, v.d.L / 2 + 4);
  for (let k = 0; k < c.offs.length; k++) {
    let cx = v.x + ca * c.offs[k], cy = v.y + sa * c.offs[k];
    for (let q = 0; q < qs.length; q++) {
      const sp = solidPush(qs[q], cx, cy, c.r); if (sp.pen <= 0 || (qs[q].hill && hillPass(v, sp))) continue;
      const nx = sp.nx, ny = sp.ny, pen = sp.pen;
      v.x += nx * pen; v.y += ny * pen; cx += nx * pen; cy += ny * pen;
      impulseStatic(v, cx - nx * c.r, cy - ny * c.r, nx, ny);
    }
  }
  const qc = queryCircs(v.x, v.y, v.d.L / 2 + 40), byAI = v.driver && v.driver !== 'player';
  for (let q = 0; q < qc.length; q++) {
    const o = qc[q];
    if (o.thin && byAI) continue;   // a power pole (6zn-phoviet.js) stops the player's car, not the drivers who use the edge of the road
    for (let k = 0; k < c.offs.length; k++) {
      const cx = v.x + ca * c.offs[k], cy = v.y + sa * c.offs[k];
      const dx = cx - o.x, dy = cy - o.y, rs = c.r + o.r, d2 = dx * dx + dy * dy;
      if (d2 >= rs * rs) continue;
      const dd = Math.sqrt(d2) || 0.01, nx = dx / dd, ny = dy / dd, pen = rs - dd;
      v.x += nx * pen; v.y += ny * pen;
      impulseStatic(v, o.x + nx * o.r, o.y + ny * o.r, nx, ny);
      break;
    }
  }
}
function collideVehicles() {
  const n = vehicles.length;
  for (let a = 0; a < n; a++) {
    const A = vehicles[a];
    for (let b = a + 1; b < n; b++) {
      const B = vehicles[b];
      if ((A.sleep && B.sleep) || (A.ghost && B.ghost)) continue;
      const R = (A.d.L + B.d.L) * 0.5 + 2, dx = B.x - A.x, dy = B.y - A.y;
      if (dx * dx + dy * dy > R * R || !sameLevel(A, B)) continue;
      const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a);
      const rA = A.circles.r, rB = B.circles.r;
      let best = 0, nx = 0, ny = 0, px = 0, py = 0;
      for (const oa of A.circles.offs) {
        const ax = A.x + ca * oa, ay = A.y + sa * oa;
        for (const ob of B.circles.offs) {
          const bx = B.x + cb * ob, by = B.y + sb * ob, ddx = bx - ax, ddy = by - ay, d2 = ddx * ddx + ddy * ddy, rs = rA + rB;
          if (d2 < rs * rs) { const d = Math.sqrt(d2) || 0.01, pen = rs - d; if (pen > best) { best = pen; nx = ddx / d; ny = ddy / d; px = ax + nx * rA; py = ay + ny * rA; } }
        }
      }
      if (best <= 0) continue;
      const mA = A.d.mass, mB = B.d.mass, tm = mA + mB;
      if (A.ghost) { B.x += nx * best; B.y += ny * best; }
      else if (B.ghost) { A.x -= nx * best; A.y -= ny * best; }
      else { A.x -= nx * best * mB / tm; A.y -= ny * best * mB / tm; B.x += nx * best * mA / tm; B.y += ny * best * mA / tm; }
      const wasSleepA = A.sleep, wasSleepB = B.sleep;
      A.sleep = false; B.sleep = false;
      const rax = px - A.x, ray = py - A.y, rbx = px - B.x, rby = py - B.y;
      const vax = A.vx - A.w * ray, vay = A.vy + A.w * rax, vbx = B.vx - B.w * rby, vby = B.vy + B.w * rbx;
      const vn = (vbx - vax) * nx + (vby - vay) * ny;
      if (vn >= 0) continue;
      A.pvx = A.vx; A.pvy = A.vy; B.pvx = B.vx; B.pvy = B.vy;   // before the impulse (6zi-fightphys.js: a rider keeps it)
      const IA = inertia(A), IB = inertia(B), ran = rax * ny - ray * nx, rbn = rbx * ny - rby * nx;
      const j = -1.3 * vn / (1 / mA + 1 / mB + ran * ran / IA + rbn * rbn / IB);
      if (!A.ghost) { A.vx -= j * nx / mA; A.vy -= j * ny / mA; A.w -= ran * j / IA * 0.45; }
      if (!B.ghost) { B.vx += j * nx / mB; B.vy += j * ny / mB; B.w += rbn * j / IB * 0.45; }
      const impact = -vn;
      // a hard hit into the side rolls the lighter car over
      if (impact > 290) for (const [X, Y, s] of [[A, B, -1], [B, A, 1]]) {
        const lat = (-Math.sin(X.a) * nx + Math.cos(X.a) * ny) * s;
        if (Math.abs(lat) > 0.72 && Y.d.mass >= X.d.mass * 0.8) flipCar(X, lat > 0 ? 1 : -1, impact / 300);
      }
      if (impact > 60) {
        const sp = Math.min(0.55, impact / 600);
        if (!A.ghost) A.spinT = Math.max(A.spinT, sp); if (!B.ghost) B.spinT = Math.max(B.spinT, sp);
        if (A.driver === 'player') B.hitByPlayer = G.t; if (B.driver === 'player') A.hitByPlayer = G.t;
        if (!A.ghost && !B.ghost) worldEmit('impact',px,py,{source:A,target:B,power:impact});
        onVehicleImpact(A, impact, px, py, B); onVehicleImpact(B, impact, px, py, A);
        if (A.driver === 'player' || B.driver === 'player' || impact > 160) sfxCrash(impact, px, py);
      } else if ((wasSleepA || wasSleepB) && impact > 25) sfxCrash(impact * 0.6, px, py);
    }
  }
}
/* ---------------- damage by part ----------------
   v.dmgZ = [front, rear, left, right], 0 (new) .. 1 (wrecked), from where the hits land.
   Front: dents, cracked windscreen, headlights out, the bumper falls off, steam from the
   bonnet and less power; rear: dents, tail lights out; sides: dents. The garage repairs it. */
const droppedParts = [];
function partDamage(v, px, py, dmg) {
  if (v.type === 'moto' || v.dead && v.wreck) return;
  const dx = px - v.x, dy = py - v.y, ca = Math.cos(v.a), sa = Math.sin(v.a);
  const lx = (dx * ca + dy * sa) / (v.d.L / 2), lz = (-dx * sa + dy * ca) / (v.d.W / 2);
  const z = Math.abs(lx) * 0.85 > Math.abs(lz) ? (lx > 0 ? 0 : 1) : (lz < 0 ? 2 : 3);
  const D = v.dmgZ || (v.dmgZ = [0, 0, 0, 0]);
  const was = D[z]; D[z] = Math.min(1, D[z] + dmg / (v.maxHp * 0.32));
  // the front bumper comes off once the nose is badly smashed
  if (z <= 1 && was < 0.6 && D[z] >= 0.6) {
    const back = z === 1 ? -1 : 1, bx = v.x + ca * v.d.L * 0.55 * back, by = v.y + sa * v.d.L * 0.55 * back;
    if (droppedParts.length > 24) droppedParts.shift();
    droppedParts.push({ x: bx, y: by, a: v.a + rr(-0.5, 0.5), w: v.d.W, col: v.color, t: G.t });
    sparks(bx, by, 6);
    if (v.driver === 'player') toast('Rơi cản ' + (z ? 'sau' : 'trước') + '! Ghé GARA để sửa');
  }
  if (z === 0 && was < 0.45 && D[0] >= 0.45 && v.driver === 'player') toast('Đầu xe hỏng: máy yếu đi, đèn pha chập chờn');
  applyTune(v);
}
// tuning (garage) and damage decide the car's engine and grip: v.d becomes the car's own copy
function applyTune(v) {
  const base = carDef(v.type, v.model), t = v.tune || {}, f = v.dmgZ ? v.dmgZ[0] : 0;
  const eng = 1 + 0.08 * (t.eng || 0), acc = 1 + 0.12 * (t.eng || 0), loss = 1 - 0.22 * Math.max(0, f - 0.3);
  if (!v.tune && !f) { v.d = base; v.gripK = 1; return; }
  if (v.d === base) v.d = Object.assign({}, base);
  v.d.max = base.max * eng * loss; v.d.acc = base.acc * acc * loss; v.d.grip = base.grip * (1 + 0.06 * (t.grip || 0));
  v.gripK = 1 + 0.07 * (t.grip || 0);
}
function repairParts(v) { v.tyreWear = null; v.skidHold = 0; v.dmgZ = null; applyTune(v); }
function onVehicleImpact(v, impact, px, py, other) {
  if (v.ghost) return;
  const ratio = other ? clamp(other.d.mass / v.d.mass, 0.5, 1.8) : 1;
  const dmg = (impact - 90) * 0.065 * ratio * (v.role === 'convoy' ? 0.2 : 1);   // the convoy trucks are armoured against knocks
  if (dmg > 0) { damageVehicle(v, dmg, other); partDamage(v, px, py, dmg); }
  if (impact > 130) sparks(px, py, Math.min(12, impact / 45));
  if (!other && v.driver === 'player') sfxCrash(impact, px, py);
  if (v.sus) { const k = Math.min(1, impact / 400); v.sus.yv += 9 * k; v.sus.rv += (Math.random() - 0.5) * 2.4 * k; v.sus.pv += (Math.random() - 0.5) * 1.6 * k; }
  if (v.dst && impact > 110) v.dst.hit = true;
  if (v.driver === 'player') {
    camShake(Math.min(14, impact / 30));
    missionImpact(impact);
    if (v.type === 'moto' && impact > 210 && !v.dead) throwOffBike(v, impact, other);
  }
  // a car hits a motorbike: whoever rides it flies off, the bike falls over (2-game.js)
  if (v.type === 'moto' && other && other.type !== 'moto' && impact > MOTO_THROW && !v.dead) motoThrow(v, other, impact);
  if (other && other.driver === 'player' && (v.role === 'police' || v.csgt) && v.driver === 'ai' && impact > 90) crime('rampolice');
  if (v.driver === 'ai' && other && other.driver === 'player' && v.ai) v.ai.annoyT = 3;
}
function damageVehicle(v, dmg, src) {
  if (v.dead || dmg <= 0 || v.ghost) return;
  if (v.driver === 'player') dmg *= skK('giuxe');   // skill (6zs-capdo.js)
  v.hp -= dmg;
  if (v.hp <= 0) {
    v.hp = 0; v.dead = true; v.throttle = 0;
    if (v.type === 'moto') { v.wreck = true; if (v.driver === 'player') throwOffBike(v, 300); }
    else v.fireT = 3.4;
    if (v.driver === 'ai') ejectDriver(v, true);
    if ((v.role === 'police' || v.csgt) && (src && src.driver === 'player' || G.t - v.hitByPlayer < 2)) crime('killpolice');
  }
}
function explode(v) {
  v.wreck = true; v.dead = true; v.fireT = 0; repaint(v, '#2a2622'); wreckIgnite(v);
  if (v === P.car || v === P.lastCar) netExplosion(v.x, v.y);
  blastAt(v.x, v.y, v);
}
function blastAt(x, y, v) {
  const near = dist(x, y, cam.x, cam.y);
  if (near < 900) camShake(16 * (1 - near / 900) + 2);
  sfxExplosion(x, y);
  stain(x, y, rr(70, 90), 'scorch');
  explodeFx(x, y);   // 6s-fire.js
  for (const o of vehicles) {
    if (o === v || o.ghost) continue;
    const d = dist(x, y, o.x, o.y);
    if (d < 150 && d > 0.1) {
      const f = 1 - d / 150, nx = (o.x - x) / d, ny = (o.y - y) / d;
      o.sleep = false; o.vx += nx * 300 * f / o.d.mass; o.vy += ny * 300 * f / o.d.mass; o.w += rr(-4, 4) * f; o.spinT = 0.5;
      if (d < 115) flipCar(o, Math.random() < 0.5 ? 1 : -1, 1 + f);
      damageVehicle(o, 50 * f, v);
    }
  }
  for (const p of peds) { const d = dist(x, y, p.x, p.y); if (d < 130 && p.state !== 'down') { const nx = (p.x - x) / (d || 1), ny = (p.y - y) / (d || 1); knockPed(p, null, nx, ny, 260 * (1 - d / 130) + 60); } }
  if (P.active) {
    if (v && P.car === v) { exitCar(true); hurtPlayer(999); }
    else if (!P.car) { const d = dist(x, y, P.x, P.y); if (d < 120) { hurtPlayer(80 * (1 - d / 120) + 10); knockPlayer((P.x - x) / (d || 1), (P.y - y) / (d || 1), 220); } }
  }
  blastCombat(x, y, v);
  fpBlast(x, y);   // 6zi-fightphys.js
}
/* ---------- rolling over ----------
   flip.r goes 0 → to (π: ends on the roof and is done for; 2π: a full roll back onto the wheels) */
const FLIP_H = { sport: 12, van: 26 };
function flipCar(v, side, power) {
  if (v.flip || v.upside || v.ghost || v.type === 'moto' || v.type === 'bus' || v.wreck) return;
  if (v.d.noflip) { if (v.sus) v.sus.rv = (v.sus.rv || 0) + side * 0.9 * Math.min(2, power); return; }   // it rocks on its springs and comes back down
  v.flip = { r: 0, side, t: 0, dur: power > 1.6 ? 1.15 : 0.8, to: power > 1.6 ? TAU : Math.PI, done: false };
  v.sleep = false;
  if (v.driver === 'player') { camShake(10); toast(v.flip.to > 4 ? 'Xe lộn một vòng!' : 'Xe bị lật!'); }
}
function flipStep(v, dt) {
  const f = v.flip; if (f.done) return;
  f.t += dt; const u = Math.min(1, f.t / f.dur);
  f.r = f.to * (1 - (1 - u) * (1 - u));
  if (u >= 1) {
    f.done = true;
    if (f.to < 4) { v.upside = true; v.upT = 0; damageVehicle(v, v.hp * 0.4, null); if (v.driver === 'ai') ejectDriver(v, true); if (v.driver === 'player') toast('Xe nằm ngửa! Chui ra ngay (F) trước khi cháy'); }
    else { v.flip = null; damageVehicle(v, 15, null); }
  }
}
function flipLift(v) {
  // how high the body sits while it rolls: on its side it stands on half its width, on its roof on its full height
  const f = v.flip; if (!f) return 0;
  const H = FLIP_H[v.type] || 14;
  return Math.abs(Math.sin(f.r)) * v.d.W * 0.5 + (1 - Math.cos(f.r)) * 0.5 * H;
}
function ejectDriver(v, panic) {
  if (v.driver !== 'ai') return;
  // a Trẻ Trâu bike: its own riders jump off (and are angry: 6n-bikers.js), nobody new appears
  if (v.biker) { const c = v.biker.crew; bikerOff(v, 0.2); if (c && P.active && dist(v.x, v.y, P.x, P.y) < 400) gangProvoke(c); return null; }
  const ca = Math.cos(v.a), sa = Math.sin(v.a), side = v.d.W / 2 + 9;
  let x = v.x + sa * side, y = v.y - ca * side;
  if (solidAt(x, y)) { x = v.x - sa * side; y = v.y + ca * side; }
  const p = spawnPedFree(x, y);
  if (v.type === 'moto') p.look.hat = false;
  p.state = 'run'; p.runT = rr(3, 5); p.fx = v.x; p.fy = v.y; p.panicT = 6;
  if (v.role === 'police') p.look = copLook();
  v.driver = null; v.ai = null; v.throttle = 0; v.siren = false;
  if (v.role === 'traffic' || v.role === 'police') v.role = 'loose';
  return p;
}

/* ---------------- pedestrians ---------------- */
const peds = [];
// about one passer-by in five wears one of the outfits from the user's pictures (FITS in 3c-dyn.js)
let FITS_ON = false;   // set once 3c-dyn.js has defined FITS
let NV_ON = false;     // set once 6zo-nguoiviet.js has placed its people
const TET = { on: false, pick: 'auto', luck: 0, tree: null, wish: 0, got: 0, lan: 0 };   // 6zp-tet.js
let SEASON_ON = false; // set once 6r-seasons.js has defined SEASONS
function makeLook() { if (SEASON_ON) return seasonLook(); if (FITS_ON && Math.random() < 0.2) return fitLook(pick(FIT_KEYS)); return { shirt: pick(SHIRTS), pants: pick(PANTS), skin: pick(SKINS), hair: pick(HAIRS), hat: Math.random() < 0.14 }; }
function spawnPed(reg, t) {
  const p = { x: 0, y: 0, a: 0, vx: 0, vy: 0, state: 'walk', reg, t, dir: Math.random() < 0.5 ? 1 : -1, spd: rr(11.5, 16), look: makeLook(), phase: Math.random() * 6, downT: 0, panicT: 0, cross: null, role: 'ped', runT: 0, fx: 0, fy: 0, spin: 0, chk: Math.random() * 0.2 };
  loopPos(reg.loop, t, _lp); p.x = _lp.x; p.y = _lp.y; p.a = Math.atan2(_lp.dy * p.dir, _lp.dx * p.dir);
  moodInit(p); wkPed(p); peds.push(p); return p;
}
function spawnPedFree(x, y) {
  const reg = regionAtPoint(x, y);
  const p = { x, y, a: Math.random() * TAU, vx: 0, vy: 0, state: 'return', reg: reg && reg.loop ? reg : null, t: 0, dir: 1, spd: rr(11.5, 16), look: makeLook(), phase: 0, downT: 0, panicT: 0, cross: null, role: 'ped', runT: 0, fx: x, fy: y, spin: 0, chk: 0 };
  moodInit(p); wkPed(p); peds.push(p); return p;
}
function crossedCorner(t0, t1, ct, Pm) {
  if (t1 > t0) return (ct > t0 && ct <= t1) || (ct + Pm > t0 && ct + Pm <= t1);
  return (ct < t0 && ct >= t1) || (ct - Pm < t0 && ct - Pm >= t1);
}
function tryCross(p, c) {
  const L = p.reg.loop;
  const cx = (c === 0 || c === 3) ? L.x0 : L.x1, cy = (c === 0 || c === 1) ? L.y0 : L.y1;
  const vy = c <= 1 ? -1 : 1, hx = (c === 0 || c === 3) ? -1 : 1;
  const [dx, dy] = Math.random() < 0.5 ? [0, vy] : [hx, 0];
  const tx = cx + dx * CROSS, ty = cy + dy * CROSS;
  const rg = regionAtPoint(tx, ty);
  if (!rg || !rg.loop || rg === p.reg) return false;
  p.state = 'cross'; p.cross = { x0: cx, y0: cy, x1: tx, y1: ty, u: 0, reg: rg };
  p.a = Math.atan2(dy, dx); p.x = cx; p.y = cy;
  return true;
}
function pedCollideStatic(p, r) {
  if (p.ez > ELEV_ON && !p._hl) return;
  const qs = querySolids(p.x, p.y, r + 2);
  for (let k = 0; k < qs.length; k++) {
    const sp = solidPush(qs[k], p.x, p.y, r); if (sp.pen <= 0 || (qs[k].hill && hillPass(p, sp))) continue;
    p.x += sp.nx * sp.pen; p.y += sp.ny * sp.pen;
    if (!sp.inside) { const vn = p.vx * sp.nx + p.vy * sp.ny; if (vn < 0) { p.vx -= 1.4 * vn * sp.nx; p.vy -= 1.4 * vn * sp.ny; } }
  }
  const qc = queryCircs(p.x, p.y, r + 40);
  for (let k = 0; k < qc.length; k++) { const o = qc[k]; const dx = p.x - o.x, dy = p.y - o.y, rs = r + o.r, d2 = dx * dx + dy * dy; if (d2 < rs * rs) { const d = Math.sqrt(d2) || 0.01; p.x += dx / d * (rs - d); p.y += dy / d * (rs - d); } }
}
function pedUpdate(p, dt) {
  if (p.rescue && rescueWalk(p,dt)) return;
  if (p.foe && pedFightStep(p, dt)) return;   // hitting back (6zzs2-danhlai.js)
  switch (p.state) {
    case 'job': clJob(p, dt); break;   // working at a quán nhậu, karaoke, the market (6zj-citylife.js)
    case 'walk': {
      const L = p.reg.loop, w = L.x1 - L.x0, h = L.y1 - L.y0, Pm = 2 * (w + h);
      if (p.panicT > 0) { p.panicT -= dt; p.holdT = 0; }
      if (pedHold(p, dt)) break;
      const sp = p.panicT > 0 ? (p.flee || (p.flee = rr(48, 62))) * wkFlee(p) : p.spd * pedPace(p);
      const t0 = p.t; p.t += p.dir * sp * dt;
      if (p.panicT <= 0 && p.role === 'ped') {
        const cs = [0, w, w + h, 2 * w + h];
        for (let c = 0; c < 4; c++) if (crossedCorner(t0, p.t, cs[c], Pm) && Math.random() < 0.32 && tryCross(p, c)) return;
      }
      p.t = ((p.t % Pm) + Pm) % Pm;
      loopPos(L, p.t, _lp);
      p.x = _lp.x; p.y = _lp.y; p.a = Math.atan2(_lp.dy * p.dir, _lp.dx * p.dir); p.phase += sp * dt * 0.17;
      clDetour(p); wkWeave(p);
      break;
    }
    case 'cross': {
      const c = p.cross, sp = (p.panicT > 0 ? 56 * wkFlee(p) : Math.max(p.pace < 0.6 ? 10 : 16, p.spd * 1.2) * pedPace(p));
      if (p.panicT > 0) p.panicT -= dt;
      if (pedHold(p, dt)) break;
      c.u += dt * sp / CROSS;
      if (c.u >= 1) { p.reg = c.reg; p.t = loopParam(c.reg.loop, c.x1, c.y1); p.dir = Math.random() < 0.5 ? 1 : -1; p.state = 'walk'; p.cross = null; break; }
      p.x = lerp(c.x0, c.x1, c.u); p.y = lerp(c.y0, c.y1, c.u); p.phase += sp * dt * 0.17;
      break;
    }
    case 'down': {
      p.downT -= dt;
      const f = Math.exp(-3.2 * dt);
      p.vx *= f; p.vy *= f; p.spin *= f;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
      pedCollideStatic(p, 6);
      if (p.downT <= 0) { p.state = p.role === 'customer' ? 'wait' : 'return'; p.panicT = 4; pedGetUp(p); }
      break;
    }
    case 'run': case 'return': {
      if (pedHold(p, dt)) break;
      let tx, ty, sp;
      if (p.state === 'run') {
        p.runT -= dt; if (p.runT <= 0) { p.state = 'return'; tirePedStop(p); break; }
        const dx = p.x - p.fx, dy = p.y - p.fy, d = Math.hypot(dx, dy) || 1;
        tx = p.x + dx / d * 50; ty = p.y + dy / d * 50; sp = tirePed(p, (p.flee || (p.flee = rr(48, 62))) * wkFlee(p), dt);
      } else {
        let reg = regionAtPoint(p.x, p.y);
        if (!reg || !reg.loop) reg = p.reg;
        if (!reg || !reg.loop) { reg = nearestLandRegion(p.x, p.y); }
        p.reg = reg;
        const t = loopParam(reg.loop, p.x, p.y); loopPos(reg.loop, t, _lp); tx = _lp.x; ty = _lp.y; sp = tirePed(p, p.panicT > 0 ? 48 : 16, dt);
        if (p.panicT > 0) p.panicT -= dt;
        if (dist(p.x, p.y, tx, ty) < 4) { p.t = t; p.state = 'walk'; p.dir = Math.random() < 0.5 ? 1 : -1; break; }
      }
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, st = Math.min(d, sp * dt);
      p.x += dx / d * st; p.y += dy / d * st; p.a = Math.atan2(dy, dx); p.phase += sp * dt * 0.17;
      pedCollideStatic(p, 6);
      break;
    }
    case 'wait': p.phase += dt * 3; break;
  }
}
function nearestLandRegion(x, y) {
  let best = landRegions[0], bd = 1e18;
  for (const r of landRegions) { const d = dist2(x, y, clamp(x, r.loop.x0, r.loop.x1), clamp(y, r.loop.y0, r.loop.y1)); if (d < bd) { bd = d; best = r; } }
  return best;
}
// A witnessed impact affects the pose only. Never change the route, collision
// state, attack timing or random stream from this notification.
function noticeImpact(x,y,r) {
  const cfg=GAME_CONFIG.streetLife;
  for(const p of peds) {
    if(p.state==='down' || p.state==='jacked' || (p.job && p.job.role==='qd')) continue;
    const d2=dist2(p.x,p.y,x,y);
    if(d2>=r*r || (p.notice && G.t>=p.notice.t && G.t-p.notice.t<cfg.quiet)) continue;
    p.notice={x,y,t:G.t,k:1-0.64*d2/(r*r)};
    if (p.exchange) p.exchange.stopped=true;
  }
}
function knockPed(p, v, nx, ny, force) {
  noticeImpact(p.x,p.y,GAME_CONFIG.streetLife.witness);
  p.state = 'down'; p.downT = rr(3.5, 5); p.cross = null;
  if (v) { p.vx = v.vx * 0.85 + nx * 70; p.vy = v.vy * 0.85 + ny * 70; }
  else { p.vx = nx * force; p.vy = ny * force; }
  p.spin = rr(-9, 9);
  for (const o of peds) if (o !== p && (o.state === 'walk' || o.state === 'cross') && dist2(o.x, o.y, p.x, p.y) < 160 * 160) pedWitness(o, p.x, p.y);
}
function pedVehicleCollisions() {
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i];
    for (let k = 0; k < vehicles.length; k++) {
      const v = vehicles[k];
      if (v.sleep) continue;
      const R = v.d.L / 2 + 8, dx = p.x - v.x, dy = p.y - v.y;
      if (dx * dx + dy * dy > R * R || !sameLevel(p, v)) continue;
      const ca = Math.cos(v.a), sa = Math.sin(v.a), rs = v.circles.r + 6;
      for (const o of v.circles.offs) {
        const cx = v.x + ca * o, cy = v.y + sa * o, ddx = p.x - cx, ddy = p.y - cy, d2 = ddx * ddx + ddy * ddy;
        if (d2 >= rs * rs) continue;
        const d = Math.sqrt(d2) || 0.01, nx = ddx / d, ny = ddy / d, vn = v.vx * nx + v.vy * ny;
        if (vn > 85 && p.state !== 'down') {
          if (FIGHTPHYS.on) {   // mass and speed (6zi-fightphys.js)
            const h = fpCarHit(p, v, nx, ny); knockPed(p, null, h.nx, h.ny, h.u); p.downT = clamp(2 + h.u / 60, 3.5, 9);
            p.fpSlide = true; p.fpAir = clamp(h.u / 500, 0.05, 0.45); p.fpSv = null; if (h.u > 160) deathFx(p.x, p.y, h.nx, h.ny);
          } else { knockPed(p, v, nx, ny); v.vx *= 0.94; v.vy *= 0.94; }
          worldEmit('impact',p.x,p.y,{source:v,target:p,power:vn,ped:true});
          voxHurt(p, 'car', 'M');
          sfxThud(p.x, p.y);
          if (v.driver === 'player') { crime('hitped'); missionImpact(70); }
        } else {
          p.x += nx * (rs - d); p.y += ny * (rs - d);
          if (p.state === 'walk' || p.state === 'cross') { p.state = 'return'; p.cross = null; p.panicT = 2; }
          if (v.speed > 8 && p.emo !== 'angry') pedAngryAt(p, v.x, v.y);
        }
        break;
      }
    }
  }
}

/* ---------------- moods: personality, emotions and reactions of passers-by ----------------
   Each ped has a personality (p.pers) and a current emotion (p.emo, fading after p.emoT
   seconds back to its everyday mood). Reactions set an emotion, an action shown by the body
   (p.act: cower, hands up, shaking a fist, phoning, texting, chatting, waving), sometimes a
   pause where the ped stands still facing something (p.holdT, p.lx/p.ly) and a line of speech
   (p.say). The renderer reads emo for the face, act for the pose. */
const EMO_RANK = { calm: 0, happy: 1, sad: 2, surprised: 3, angry: 4, scared: 5 };
const PSAY = {
  troiDep: ['Ơ kìa, nhìn lên trời kìa!', 'Đẹp dã man luôn!', 'Cả đời mới thấy một lần đấy!', 'Quay nhanh không nó hết!', 'Giời hôm nay lạ thế nhỉ?'],
  troiSao: ['Sao băng kìa, ước nhanh lên!', 'Ước trúng số đi!', 'Kìa, lại một cái nữa!', 'Rơi thế này thì ước mỏi mồm!', 'Ước có người yêu đi em ơi!'],
  troiToi: ['Sao tự dưng tối om thế này?', 'Nhật thực đấy, đừng nhìn thẳng!', 'Gà lên chuồng hết rồi kìa!', 'Ban ngày mà như nửa đêm!'],
  troiThu: ['Con gì to thế kia?', 'Lạy các cụ, con gì thế kia!', 'Ối mẹ ơi, nó bay trên mây kìa!', 'Quay lại đi, kẻo không ai tin!', 'Mày có thấy cái tao thấy không?', 'Thần linh đấy, chắp tay vào!'],
  scared: ['Cứu với!', 'Chạy mau!', 'Trời ơi!', 'Ối giời ơi!', 'Mẹ ơi!'],
  angry: ['Ơ hay!', 'Đi đứng kiểu gì thế!', 'Mắt để đâu vậy?', 'Coi chừng chứ!', 'Bực cả mình!', 'Lái cẩn thận vào!'],
  surprised: ['Ơ!', 'Hả?', 'Úi!', 'Gì vậy trời?'],
  sad: ['Ui da...', 'Đau quá...', 'Xui thật...'],
  hands: ['Đừng bắn!', 'Tôi không có gì!', 'Bình tĩnh đã!', 'Xin tha cho tôi!'],
  phone: ['Alô, công an hả?', 'Có tai nạn ở đây!', 'Alô, cấp cứu ơi!'],
  hello: ['Chào anh!', 'Hôm nay đẹp trời ghê!', 'Ăn cơm chưa?', 'Đi đâu đấy?'],
  chatA: ['Lâu quá không gặp!', 'Dạo này sao rồi?', 'Đi đâu đấy?', 'Giá xăng lại lên rồi!'],
  chatB: ['Vẫn khỏe, còn anh?', 'Đi chợ thôi!', 'Ừ, bận quá!', 'Thật à? Khổ ghê!'],
  rain: ['Mưa to quá!', 'Ướt hết rồi!', 'Quên mang áo mưa!'],
  pedHit: ['Ơ hay!', 'Bực cả mình!', 'Coi chừng chứ!'],
  horn: ['Bấm còi gì mà ghê!', 'Từ từ thôi!', 'Ồn quá!'],
};
// Giữ cả cặp để câu sau đáp đúng câu trước. Dùng các cặp cũ khi thiếu vai hoặc đang tải tiếng.
const PED_CHAT = [
  ['Ơ, đi đâu mà vội thế?', 'Ra chợ tí, về ngay ấy mà.'],
  ['Dạo này thế nào rồi?', 'Vẫn thế, cứ đi làm rồi về thôi.'],
  ['Lâu lắm mới gặp đấy nhỉ!', 'Ừ, dạo này bận túi bụi.'],
  ['Ăn gì chưa đấy?', 'Chưa, đang tính đi làm bát phở đây.'],
];
const PED_CHAT_OLD = [
  ['Đi đâu đấy?', 'Đi chợ thôi!'], ['Giá xăng lại lên rồi!', 'Thật à? Khổ ghê!'],
  ['Lâu quá không gặp!', 'Ừ, bận quá!'],
];
function pedHasVoice(p,line) {
  return typeof VOX_PHO!=='undefined' && !!VOX_PHO[voxKind(p)+'|'+line];
}
function pedWithLine(p,key,line) {
  return pedHasVoice(p,line) ? [line,...PSAY[key]] : key;
}
function pedPair(a,b,lines,other) {
  if (typeof VOX_PHO !== 'undefined') {
    const x=voxKind(a)+'|', y=voxKind(b)+'|';
    const pairs=lines.filter(([ask,reply])=>VOX_PHO[x+ask] && VOX_PHO[y+reply]);
    if (pairs.length) return voxPick(pairs);
  }
  return voxPick(other);
}
// brave: few frights, phones for help; timid: frightened easily, cowers; grumpy: quick to anger; cheerful: smiles, greets
function moodInit(p) {
  if (p.pers) return;
  const r = Math.random();
  p.pers = r < 0.2 ? 'brave' : r < 0.45 ? 'timid' : r < 0.6 ? 'grumpy' : r < 0.8 ? 'cheerful' : 'calm';
  p.emo = 'calm'; p.emoT = 0; p.act = null; p.actT = 0; p.holdT = 0; p.lx = null; p.ly = 0;
  p.say = ''; p.sayT = 0; p.sayCD = rr(0, 3); p.next = null; p.later = null; p.idleT = rr(2, 10);
}
function pedSay(p, key, force, silent = false) {   // force: 1 says it whatever was said before, 2 an answer (its turn to speak); returns the length of the voice
  if (!force && p.sayCD > 0) return 0;
  p.say = voxPick(Array.isArray(key) ? key : PSAY[key] || [key]); p.sayCD = rr(3, 6);
  const d = silent ? 0 : voxEnt(p, p.say, 'M', { gan: !!force, tra: force === 2 });
  p.sayT = Math.max(2.3, d + GAME_CONFIG.streetLife.subtitleTail); return d;
}
// set an emotion for t seconds unless a stronger one is still going; act/actT for the body
function pedFeel(p, emo, t, key, act, actT) {
  moodInit(p);
  if (p.emoT > 0 && EMO_RANK[emo] < EMO_RANK[p.emo]) return false;
  p.emo = emo; p.emoT = t;
  if (act !== undefined) { p.act = act; p.actT = actT || t; }
  if (key) pedSay(p, key, EMO_RANK[emo] >= 4);
  return true;
}
function pedLookAt(p, x, y, t) { p.lx = x; p.ly = y; p.holdT = Math.max(p.holdT || 0, t); }
// standing still (hands up, a chat, shaking a fist): turn toward what it looks at
function pedHold(p, dt) {
  if (!(p.holdT > 0)) return false;
  // nobody stops in the traffic lane to chat or shake a fist (hands up and cowering still do)
  if (p.act !== 'hands' && p.act !== 'cower' && (p.state === 'cross' || surfaceAt(p.x, p.y) === SURF.road)) { p.holdT = 0; return false; }
  p.holdT -= dt; if (p.act === 'puff') puffSound(p, dt);
  if (p.lx !== null && p.lx !== undefined) p.a = Math.atan2(p.ly - p.y, p.lx - p.x);
  return true;
}
// walking speed: hurried by the rain or a fright, slower when sad
function pedPace(p) {
  let k = 1;
  if (p.emo === 'sad' && p.emoT > 0) k = 0.75;
  if (G.rain > 0.3 && !ZG.on) k *= 1.35;
  return k;
}
function pedAngryAt(p, x, y) {
  moodInit(p);
  if (p.pers === 'timid') { pedFeel(p, 'scared', 2.5, 'scared'); return; }
  if (pedFeel(p, 'angry', 3.5, 'angry', 'fist', 2.2)) { p.lx = x; p.ly = y; if (p.state === 'walk' || p.state === 'return') p.holdT = Math.max(p.holdT, 1.6); }
}
// someone nearby was knocked down: a start, then fear, anger, or a call for help
function pedWitness(p, x, y) {
  moodInit(p);
  p.panicT = rr(3, 5);
  if (pedFeel(p, 'surprised', 0.8, 'surprised')) { p.lx = x; p.ly = y; p.next = p.pers === 'brave' ? 'phone' : p.pers === 'grumpy' ? 'angry' : 'scared'; p.nx = x; p.ny = y; }
}
// a gunshot or explosion: run; the timid cower first
function pedFright(p, x, y) {
  moodInit(p);
  pedFeel(p, 'scared', rr(4, 7), 'scared', p.pers === 'timid' && Math.random() < 0.7 ? 'cower' : 'run', rr(0.9, 1.6));
  if (p.act === 'cower') { p.holdT = p.actT; p.lx = null; }
}
// getting up after being knocked down
function pedGetUp(p) {
  moodInit(p);
  p.emoT = 0;
  if (p.pers === 'brave' || p.pers === 'grumpy') pedFeel(p, 'angry', 4, 'angry', 'fist', 2.5);
  else pedFeel(p, 'sad', 6, 'sad');
}
function pedApplyNext(p) {
  const n = p.next; p.next = null;
  if (n === 'phone') { pedFeel(p, 'scared', 5, 'phone', 'phone', 4.5); p.panicT = 0; p.holdT = 4.5; p.lx = p.nx; p.ly = p.ny; }
  else if (n === 'angry') { pedFeel(p, 'angry', 3, 'angry', 'fist', 2); p.panicT = 0; p.holdT = 1.6; p.lx = p.nx; p.ly = p.ny; }
  else if (n === 'scared') pedFeel(p, 'scared', 4, 'scared');
}
function pedMind(p, dt) {
  moodInit(p);
  if (p.sayT > 0) p.sayT -= dt;
  p.sayCD -= dt;
  if (p.exchange && (p.state!=='walk' || p.act!=='talk' || p.panicT>0 || p.exchange.stopped || G.t>=p.exchange.until)) {
    p.exchange.stopped=true; p.later=null; p.exchange=null;
  }
  if (p.later && (p.later.t -= dt) <= 0) {
    pedSay(p,p.later.key,2,p.later.silent);
    p.later=null;
  }
  if (p.actT > 0) {
    p.actT -= dt;
    if (p.actT <= 0) {
      // hands up until the gun turns away, then run from it
      if (p.act === 'hands' && p.state !== 'down') { p.state = 'run'; p.runT = rr(2.5, 4); p.fx = P.x; p.fy = P.y; p.cross = null; p.holdT = 0; }
      p.act = null;
    }
  }
  if (p.emoT > 0) { p.emoT -= dt; if (p.emoT <= 0 && p.next) pedApplyNext(p); }
  if (p.emoT <= 0) p.emo = p.pers === 'cheerful' && G.rain < 0.3 && !ZG.on ? 'happy' : G.rain > 0.5 && p.pers !== 'cheerful' ? 'sad' : 'calm';
  if (p.state === 'down') { p.act = null; p.holdT = 0; return; }
  // everyday life: texting while walking, stopping for a chat, greeting the player
  if (p.state !== 'walk' || p.role !== 'ped' || ZG.on) return;
  if ((p.idleT -= dt) > 0 || p.act || p.emoT > 0 || p.panicT > 0) return;
  p.idleT = rr(6, 16);
  if (G.rain > 0.4) {
    if (Math.random() < 0.3) {
      pedSay(p,pedWithLine(p,'rain','Mưa thế này, tạnh mới về được.'));
    }
    return;
  }
  const r = Math.random();
  if (r < 0.3) { p.act = 'text'; p.actT = rr(4, 9); return; }
  if (r < 0.6) {
    for (const o of peds) {
      if (o === p || o.state !== 'walk' || o.act || o.panicT > 0 || o.holdT > 0 || dist2(o.x, o.y, p.x, p.y) > 45 * 45) continue;
      moodInit(o);
      const meeting = rr(3.5, 6);
      const [ask,reply]=pedPair(p,o,PED_CHAT,PED_CHAT_OLD), cfg=GAME_CONFIG.streetLife;
      const d=pedSay(p,ask,true);
      // Nếu câu hỏi chỉ hiện chữ thì câu đáp cũng chỉ hiện chữ.
      o.later={key:reply,silent:!d,t:d ? d+rr(cfg.replyMin,cfg.replyMax) : cfg.answerDelay};
      o.sayCD=0;
      if (d) p.sayT=o.later.t;
      // Cả hai còn đứng lại đến cuối lời đáp, kể cả khi người thứ hai nói chậm.
      const clip=d && typeof VOX_PHO!=='undefined' && VOX_PHO[o.vk+'|'+reply];
      const t=clip ? Math.max(meeting,o.later.t+clip[0]/voxRate(o)) : meeting;
      for (const [a, b] of [[p, o], [o, p]]) { a.act = 'talk'; a.actT = t; a.holdT = t; a.lx = b.x; a.ly = b.y; a.idleT = rr(10, 20); if (a.pers !== 'grumpy') { a.emo = 'happy'; a.emoT = t; } }
      p.exchange=o.exchange={switchAt:G.t+o.later.t,until:G.t+t,stopped:false};
      p.answers=false; o.answers=true;
      return;
    }
  }
  if (r > 0.75 && !P.car && P.hp > 0 && (p.pers === 'cheerful' || p.pers === 'calm') && dist2(p.x, p.y, P.x, P.y) < 110 * 110) {
    pedFeel(p, 'happy', 2.5, 'hello', 'wave', 2); pedLookAt(p, P.x, P.y, 1.6);
  }
}

/* ---------------- particles, skids, floaters ---------------- */
const parts = [], skids = [], floaters = [], stains = [];
let PART_MAX = 520;   // 6s-fire.js raises it (lower on touch devices)
// marks left on the ground: blood ('blood', fades after 40 s) and soot from explosions ('scorch', 90 s)
// grow: seconds a pool of blood takes to spread out under a body (0 = a splash that appears at once)
function stain(x, y, r, kind, a, grow) {
  if (stains.length > 140) stains.shift();
  stains.push({ x, y, r, kind, a: a === undefined ? Math.random() * TAU : a, t: G.t, grow: grow || 0, z: elevLow(x, y) });
}
function addPart(k, x, y, vx, vy, life, r, extra) {
  if (parts.length > PART_MAX) parts.splice(0, 60);
  const p = { k, x, y, vx, vy, life, max: life, r, z0: elevLow(x, y) };
  if (extra) Object.assign(p, extra);
  parts.push(p); return p;
}
function smoke(x, y, dark, big) { addPart('smoke', x + rr(-4, 4), y + rr(-4, 4), rr(-12, 12), rr(-12, 12), rr(1.1, 2.1), big ? rr(8, 12) : rr(4, 7), { g: dark ? rr(30, 60) : rr(130, 175), grow: big ? 20 : 11 }); }
function sparks(x, y, n) { for (let k = 0; k < n; k++) addPart('spark', x, y, rr(-1, 1) * 240, rr(-1, 1) * 240, rr(0.15, 0.35), 1); }
function updateParts(dt) {
  const W = windV();
  for (let k = parts.length - 1; k >= 0; k--) {
    const p = parts[k];
    p.life -= dt;
    if (p.life <= 0) { parts[k] = parts[parts.length - 1]; parts.pop(); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.wind || p.burn || p.k === 'fball') fxPartStep(p, dt, W);
    const f = Math.exp(-(p.k === 'debris' ? 2 : 2.6) * dt); p.vx *= f; p.vy *= f;
    if (p.grow) p.r += p.grow * dt;
    if (p.vr) p.rot += p.vr * dt;
  }
  fxFlush();
  for (let k = floaters.length - 1; k >= 0; k--) { const f = floaters[k]; f.life -= dt; f.y -= 30 * dt; if (f.life <= 0) floaters.splice(k, 1); }
  if (skids.length > 900) skids.splice(0, skids.length - 900);
  while (stains.length && G.t - stains[0].t > (stains[0].kind === 'scorch' ? 90 : 40)) stains.shift();
}
function floatText(x, y, text, color) { floaters.push({ x, y, text, color: color || '#ffb23e', life: 1.8 }); }
function skidUpdate(v) {
  const on = v.slip > 100 || (v.hb && v.speed > 110) || (v.throttle < -0.5 && v.vf > 220);
  if (!on || v.dead) { v.lastSkid = null; return; }
  const ca = Math.cos(v.a), sa = Math.sin(v.a), back = v.d.L / 2 - 7, bx = v.x - ca * back, by = v.y - sa * back;
  const half = v.type === 'moto' ? 0 : v.d.W / 2 - 3, ox = -sa * half, oy = ca * half;
  const l = [bx + ox, by + oy, bx - ox, by - oy];
  if (v.lastSkid) {
    skids.push({ x0: v.lastSkid[0], y0: v.lastSkid[1], x1: l[0], y1: l[1], t: G.t, z: v.ez || 0, tx: v._tx, ty: v._ty });
    if (half) skids.push({ x0: v.lastSkid[2], y0: v.lastSkid[3], x1: l[2], y1: l[3], t: G.t, z: v.ez || 0, tx: v._tx, ty: v._ty });
  }
  v.lastSkid = l;
  if (Math.random() < 0.3) smoke(bx, by, false, false);
}
