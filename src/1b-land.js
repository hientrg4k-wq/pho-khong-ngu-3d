/* =========================================================
   The mainland west of the city: rice plains, villages, karst peaks
   (núi đá vôi), a mountain range with a pass, and hills to the north
   and south. Reached over two sea bridges (CAUSE rows, see 1-core.js).
   Physics stays flat: mountains and peaks are walls you drive around,
   and the pass road runs along a valley between them.
   Only data and collision live here; the 3D meshes are in 3f-land.js.
   ========================================================= */
// own random stream, so adding land never shifts anything the city generator makes
const lrand = mulberry32(9071);
const lr = (a, b) => a + lrand() * (b - a);
const lpick = arr => arr[Math.floor(lrand() * arr.length)];

/* ---------- roads (axis-aligned; drivable everywhere, no AI traffic) ---------- */
// w = half width. 'hw' roads are wide with lines, 'road' are narrower country roads.
const LROADS = [];
function lroad(x0, y0, x1, y1, w, kind) { LROADS.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), w, kind, h: y0 === y1 }); }
const LX_NS = -3600, LX_VIL = -2100, LX_E = -1300, LY_N = -500, LY_S = 6200, LY_PASS = 3300;
for (const c of CAUSE) lroad(-RW, c, LX_NS, c, RW, 'hw');           // sea bridges, straight on across the plain
lroad(LX_NS, LY_N, LX_NS, LY_S, RW, 'hw');                          // north-south highway at the foot of the range
lroad(LX_NS, LY_N, LX_E, LY_N, 32, 'road'); lroad(LX_NS, LY_S, LX_E, LY_S, 32, 'road');
lroad(LX_E, LY_N, LX_E, CAUSE[0], 32, 'road'); lroad(LX_E, CAUSE[1], LX_E, LY_S, 32, 'road');
lroad(LX_VIL, CAUSE[0], LX_VIL, CAUSE[1], 32, 'road');              // village road through the middle
lroad(LX_NS, LY_PASS, -5880, LY_PASS, 36, 'pass');                  // the mountain pass
const LOOKOUT = { x0: -6080, y0: LY_PASS - 110, x1: -5860, y1: LY_PASS + 110 };
// distance from a point to the nearest road edge (negative inside a road)
function roadDist(x, y) {
  let d = 1e9;
  for (const r of LROADS) {
    const dx = Math.max(r.x0 - r.w - x, 0, x - r.x1 - r.w), dy = Math.max(r.y0 - r.w - y, 0, y - r.y1 - r.w);
    const inner = Math.min(x - (r.x0 - r.w), r.x1 + r.w - x, y - (r.y0 - r.w), r.y1 + r.w - y);
    d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -inner);
  }
  { const L = LOOKOUT, dx = Math.max(L.x0 - x, 0, x - L.x1), dy = Math.max(L.y0 - y, 0, y - L.y1); d = Math.min(d, Math.hypot(dx, dy)); }
  return d;
}

/* ---------- NÚI XÁC SỐNG: the zombie nest ----------
   A bowl hollowed out of the western range, out beyond the army base, reached by a gorge
   running south from the mountain pass road. Zombies crawl out of the cave in its south wall
   day and night, and the Zombie King lives there (6l-horde.js). Meshes: buildNest (3f-land.js). */
const NEST = { x: -4750, y: 4150, r: 290, gw: 75 };
NEST.cave = { x: NEST.x, y: NEST.y + NEST.r - 40 };
// how far (x, y) is from the open floor of the bowl or the gorge (negative: inside)
function nestDist(x, y) {
  const gy = clamp(y, LY_PASS, NEST.y);
  return Math.min(dist(x, y, NEST.x, NEST.y) - NEST.r, Math.hypot(x - NEST.x, y - gy) - NEST.gw);
}
const inNest = (x, y, m) => dist(x, y, NEST.x, NEST.y) < NEST.r + (m || 0);
const NEST_FIRES = [[-150, -60], [150, -40], [-90, 150], [100, 170]].map(([dx, dy]) => ({ x: NEST.x + dx, y: NEST.y + dy }));

/* ---------- military base (CĂN CỨ QUÂN ĐỘI) ----------
   On the mainland's east shore, its gate opening onto the southern sea bridge, so soldiers
   reach the city quickly. Soldiers and their AI live in 6b-allies.js; meshes in 3f-land.js. */
const BASE = { x0: -1300, y0: 4110, x1: -760, y1: 4760, gx: -1030, gw: 44, wall: 22, t: 6 };
BASE.cx = (BASE.x0 + BASE.x1) / 2; BASE.cy = (BASE.y0 + BASE.y1) / 2;
// gate: a point just inside and just outside
BASE.gateIn = { x: BASE.gx, y: BASE.y1 - 34 }; BASE.gateOut = { x: BASE.gx, y: BASE.y1 + 40 };
BASE.towers = [[BASE.x0 + 28, BASE.y0 + 28], [BASE.x1 - 28, BASE.y0 + 28], [BASE.x0 + 28, BASE.y1 - 28], [BASE.x1 - 28, BASE.y1 - 28]].map(([x, y]) => ({ x, y }));
BASE.towerH = 36;
BASE.barracks = [{ x0: -1250, y0: 4170, x1: -1110, y1: 4245 }, { x0: -1250, y0: 4290, x1: -1110, y1: 4365 }];
BASE.hq = { x0: -960, y0: 4160, x1: -820, y1: 4250 };
BASE.flag = { x: -890, y: 4300 };
BASE.pad = { x: -880, y: 4450, r: 62 };
BASE.trucks = [{ x: -1200, y: 4470 }, { x: -1200, y: 4545 }, { x: -1200, y: 4620 }];
BASE.tents = [{ x: -1040, y: 4330 }, { x: -1040, y: 4420 }];
BASE.armory = { x: -985, y: 4560 };
BASE.sandbags = [[BASE.gx - BASE.gw - 40, BASE.y1 - 60, 34, 8], [BASE.gx + BASE.gw + 6, BASE.y1 - 60, 34, 8]];
function inBase(x, y, m) { m = m || 0; return x > BASE.x0 - m && x < BASE.x1 + m && y > BASE.y0 - m && y < BASE.y1 + m; }
{
  const B = BASE, t = B.t;
  addSolid(B.x0, B.y0, B.x1, B.y0 + t); addSolid(B.x0, B.y0, B.x0 + t, B.y1); addSolid(B.x1 - t, B.y0, B.x1, B.y1);
  addSolid(B.x0, B.y1 - t, B.gx - B.gw, B.y1); addSolid(B.gx + B.gw, B.y1 - t, B.x1, B.y1);
  for (const T of B.towers) addSolid(T.x - 11, T.y - 11, T.x + 11, T.y + 11);
  for (const b of [...B.barracks, B.hq]) addSolid(b.x0, b.y0, b.x1, b.y1);
  for (const k of B.trucks) addSolid(k.x - 30, k.y - 11, k.x + 30, k.y + 11);
  for (const s of B.sandbags) addSolid(s[0], s[1], s[0] + s[2], s[1] + s[3]);
  for (const e of B.tents) addSolid(e.x - 26, e.y - 20, e.x + 26, e.y + 20);
  addCirc(B.flag.x, B.flag.y, 3, 'post');
  // guard booth beside the gate
  B.booth = { x0: B.gx - B.gw - 30, y0: B.y1 - 34, x1: B.gx - B.gw - 10, y1: B.y1 - t };
  addSolid(B.booth.x0, B.booth.y0, B.booth.x1, B.booth.y1);
}

/* ---------- police headquarters (TRỤ SỞ CÔNG AN) ----------
   A walled compound on the mainland shore beside the northern sea bridge: its gate opens onto
   the bridge road, so the riot police reach the city fast (callTroops in 6i-brawl.js).
   Meshes in 3f-land.js (buildPHQ). */
const PHQ = { x0: -1230, y0: 640, x1: -780, y1: 1230, gx: -1005, gw: 42, wall: 14, t: 5 };
PHQ.cx = (PHQ.x0 + PHQ.x1) / 2; PHQ.cy = (PHQ.y0 + PHQ.y1) / 2;
PHQ.gateIn = { x: PHQ.gx, y: PHQ.y1 - 34 }; PHQ.gateOut = { x: PHQ.gx, y: PHQ.y1 + 46 };
PHQ.main = { x0: -1160, y0: 690, x1: -850, y1: 800 };         // the main building, five storeys
PHQ.wing = { x0: -880, y0: 880, x1: -820, y1: 1080 };         // a lower office wing on the east side
PHQ.garage = { x0: -1205, y0: 890, x1: -1095, y1: 1150 };     // open shed with parked patrol cars
PHQ.cars = [{ x: -1150, y: 925 }, { x: -1150, y: 985 }, { x: -1150, y: 1045 }, { x: -1150, y: 1105 }];
PHQ.flag = { x: -1005, y: 850 };
PHQ.booth = { x0: PHQ.gx + PHQ.gw + 10, y0: PHQ.y1 - 32, x1: PHQ.gx + PHQ.gw + 32, y1: PHQ.y1 - PHQ.t };
// lanes inside the yard where the dispatched patrol cars line up, nose toward the gate
PHQ.lineup = [[PHQ.gx, PHQ.y1 - 70], [PHQ.gx, PHQ.y1 - 130], [PHQ.gx, PHQ.y1 - 190], [PHQ.gx + 60, PHQ.y1 - 100]].map(([x, y]) => ({ x, y }));
function inPHQ(x, y, m) { m = m || 0; return x > PHQ.x0 - m && x < PHQ.x1 + m && y > PHQ.y0 - m && y < PHQ.y1 + m; }
{
  const B = PHQ, t = B.t;
  addSolid(B.x0, B.y0, B.x1, B.y0 + t); addSolid(B.x0, B.y0, B.x0 + t, B.y1); addSolid(B.x1 - t, B.y0, B.x1, B.y1);
  addSolid(B.x0, B.y1 - t, B.gx - B.gw, B.y1); addSolid(B.gx + B.gw, B.y1 - t, B.x1, B.y1);
  for (const b of [B.main, B.wing, B.booth]) addSolid(b.x0, b.y0, b.x1, b.y1);
  for (const k of B.cars) addSolid(k.x - 23, k.y - 11, k.x + 23, k.y + 11);
  addSolid(B.garage.x0, B.garage.y0, B.garage.x0 + 4, B.garage.y1);   // back wall of the shed
  addCirc(B.flag.x, B.flag.y, 3, 'post');
}

/* ---------- the disputed ground (BÃI TRANH CHẤP) ----------
   A fenced dirt yard on the mainland between the police headquarters and the army base, where
   the three gangs meet for the big war (6i-brawl.js). Four openings in the fence; dirt roads
   from the north and the south sea-bridge roads to the north and south openings.
   Inside: shipping containers and crate stacks (tall: they stop bullets), concrete barriers,
   sandbag walls and burnt-out cars (low: they stop people and cars, not bullets, but someone
   crouching behind one is hard to hit, see coverShield in 6b-allies.js).
   Three corner lots (lots) where the gangs park and unload. Meshes in 3f-land.js (buildArena). */
const ARENA = { x0: -1540, y0: 3280, x1: -760, y1: 3980, t: 3, fence: 15 };
ARENA.cx = (ARENA.x0 + ARENA.x1) / 2; ARENA.cy = (ARENA.y0 + ARENA.y1) / 2;
ARENA.roadN = { x: -950, y0: CAUSE[0] + RW, y1: ARENA.y0, w: 17 };        // dirt road from the northern bridge road
ARENA.roadS = { x: -1400, y0: ARENA.y1, y1: CAUSE[1] - RW, w: 17 };       // and from the southern one
// openings: where, which side, how wide; inner/outer points for walking through
ARENA.gates = [
  { side: 'N', x: ARENA.roadN.x, y: ARENA.y0, w: 110 }, { side: 'S', x: ARENA.roadS.x, y: ARENA.y1, w: 110 },
  { side: 'W', x: ARENA.x0, y: ARENA.cy, w: 80 }, { side: 'E', x: ARENA.x1, y: ARENA.cy, w: 80 },
].map(g => { const v = g.side === 'N' || g.side === 'S', s = g.side === 'N' || g.side === 'W' ? -1 : 1;
  return Object.assign(g, { v, inn: v ? { x: g.x, y: g.y - s * 40 } : { x: g.x - s * 40, y: g.y }, out: v ? { x: g.x, y: g.y + s * 45 } : { x: g.x + s * 45, y: g.y } }); });
// corner lots where the gangs' cars park; drive in through gate (N or S), via the ring inside the fence
ARENA.lots = [
  { x: -850, y: 3365, gate: 0, via: [{ x: -950, y: 3345 }] },
  { x: -1450, y: 3365, gate: 0, via: [{ x: -950, y: 3345 }, { x: -1250, y: 3352 }] },
  { x: -1450, y: 3895, gate: 1, via: [{ x: -1400, y: 3915 }] },
];
// cover: [x, y, w, h, kind]; container/crates are tall, the rest low
ARENA.cover = [
  [-1210, 3540, 90, 28, 'container'], [-1090, 3720, 90, 28, 'container'], [-1300, 3700, 28, 90, 'container'], [-1000, 3540, 28, 90, 'container'],
  [-1150, 3450, 60, 10, 'barrier'], [-1150, 3810, 60, 10, 'barrier'], [-1390, 3600, 10, 60, 'barrier'], [-910, 3660, 10, 60, 'barrier'], [-1250, 3630, 10, 50, 'barrier'],
  [-1320, 3480, 44, 9, 'sandbag'], [-980, 3790, 44, 9, 'sandbag'], [-1060, 3460, 44, 9, 'sandbag'], [-1240, 3800, 44, 9, 'sandbag'], [-1420, 3740, 9, 44, 'sandbag'], [-880, 3500, 9, 44, 'sandbag'],
  [-1150, 3630, 46, 22, 'wreck'], [-1360, 3560, 22, 46, 'wreck'], [-940, 3600, 22, 46, 'wreck'], [-1050, 3860, 46, 22, 'wreck'],
  [-1020, 3640, 22, 22, 'crates'], [-1280, 3620, 22, 22, 'crates'], [-1180, 3730, 22, 22, 'crates'], [-1120, 3520, 22, 22, 'crates'],
].map(([x, y, w, h, kind]) => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2, x, y, kind, tall: kind === 'container' || kind === 'crates', h: { container: 26, crates: 17, barrier: 9, sandbag: 8, wreck: 12 }[kind] }));
function inArena(x, y, m) { m = m || 0; return x > ARENA.x0 - m && x < ARENA.x1 + m && y > ARENA.y0 - m && y < ARENA.y1 + m; }
// the arena and its two dirt roads, with a margin (no fields or trees on them)
function arenaGround(x0, y0, x1, y1, m) {
  const A = ARENA, ov = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;
  if (ov(x0, x1, A.x0 - m, A.x1 + m) && ov(y0, y1, A.y0 - m, A.y1 + m)) return true;
  for (const r of [A.roadN, A.roadS]) if (ov(x0, x1, r.x - r.w - m, r.x + r.w + m) && ov(y0, y1, r.y0 - m, r.y1 + m)) return true;
  return false;
}
{
  const A = ARENA, t = A.t;
  // fence with its openings
  const side = (hz, c, a0, a1) => {
    const gs = A.gates.filter(g => g.v === hz && (hz ? g.y : g.x) === c).map(g => [(hz ? g.x : g.y) - g.w / 2, (hz ? g.x : g.y) + g.w / 2]).sort((p, q) => p[0] - q[0]);
    let a = a0; A.fenceRuns = A.fenceRuns || [];
    for (const [g0, g1] of [...gs, [a1, a1]]) { if (g0 > a) { A.fenceRuns.push(hz ? [a, c - t / 2, g0, c + t / 2] : [c - t / 2, a, c + t / 2, g0]); } a = g1; }
  };
  side(true, A.y0, A.x0, A.x1); side(true, A.y1, A.x0, A.x1); side(false, A.x0, A.y0, A.y1); side(false, A.x1, A.y0, A.y1);
  for (const r of A.fenceRuns) addSolid(r[0], r[1], r[2], r[3], false);
  for (const c of A.cover) addSolid(c.x0, c.y0, c.x1, c.y1, c.tall);
  // a few oil drums
  A.drums = [[-1480, 3620], [-1470, 3640], [-830, 3780], [-1100, 3298], [-1330, 3940], [-1190, 3900]].map(([x, y]) => ({ x, y }));
  for (const d of A.drums) addCirc(d.x, d.y, 4.5, 'post');
}

/* ---------- terrain height ---------- */
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash3(a, b, s) / 4294967296;
  return lerp(lerp(h(ix, iy), h(ix + 1, iy), u), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), u), v);
}
function ridged(x, y) {
  let s = 0, a = 0.55, f = 1 / 700;
  for (let o = 0; o < 4; o++) { s += a * (1 - Math.abs(2 * vnoise(x * f, y * f, 31 + o) - 1)); a *= 0.5; f *= 2.1; }
  return s / 1.03;
}
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// hills and mountains (0 on the plains); karst peaks are separate (PEAKS)
function terrainH(x, y) {
  if (x > LAND.x1 + 1) return 0;
  let west = sstep(-3760, -4350, x);
  // the pass: a valley through the range, closed again behind the lookout
  if (west > 0) west *= Math.max(sstep(130, 380, Math.abs(y - LY_PASS)), sstep(-6090, -6200, x));
  // the zombie nest: a bowl and the gorge leading to it, steep rock all round
  if (west > 0) west *= sstep(0, 150, nestDist(x, y));
  const m = Math.max(west, sstep(-780, -1260, y), sstep(6480, 6960, y));
  if (m <= 0) return 0;
  let h = m * (160 + 620 * ridged(x, y)) * (0.75 + 0.25 * m);
  h *= sstep(10, 170, roadDist(x, y));
  return h;
}
// karst peaks standing in the rice fields
const PEAKS = [];
for (let tries = 0; PEAKS.length < 17 && tries < 600; tries++) {
  const r = lr(85, 170), x = lr(-3450, -950), y = lr(-350, 6050);
  if (roadDist(x, y) < r + 110) continue;
  if (PEAKS.some(p => dist(x, y, p.x, p.y) < r + p.r + 240)) continue;
  if (Math.abs(x - LX_VIL) < 520 && y > 1800 && y < 3100) continue;     // keep the village open
  if (inBase(x, y, r + 160)) continue;                                   // and the army base
  PEAKS.push({ x, y, r, h: lr(230, 430), seed: Math.floor(lr(0, 1e6)) });
}
function peakH(x, y) {
  let h = 0;
  for (const p of PEAKS) { const d = dist(x, y, p.x, p.y); if (d < p.r) h = Math.max(h, p.h * Math.min(1, (p.r - d) / (p.r * 0.25))); }
  return h;
}
// terrain sampled once on a 40-unit grid: meshes, collision and the camera all read this
const LG = { s: 40, nx: Math.round((LAND.x1 - LAND.x0) / 40) + 1, ny: Math.round((LAND.y1 - LAND.y0) / 40) + 1, h: null };
LG.h = new Float32Array(LG.nx * LG.ny);
for (let j = 0; j < LG.ny; j++) for (let i = 0; i < LG.nx; i++) LG.h[i + j * LG.nx] = terrainH(LAND.x0 + i * LG.s, LAND.y0 + j * LG.s);
const lgAt = (i, j) => LG.h[clamp(i, 0, LG.nx - 1) + clamp(j, 0, LG.ny - 1) * LG.nx];
function terrainAt(x, y) {
  if (x > LAND.x1 || x < LAND.x0 || y < LAND.y0 || y > LAND.y1) return 0;
  const fx = (x - LAND.x0) / LG.s, fy = (y - LAND.y0) / LG.s, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  return lerp(lerp(lgAt(i, j), lgAt(i + 1, j), u), lerp(lgAt(i, j + 1), lgAt(i + 1, j + 1), u), v);
}
function landHeight(x, z) { return x > LAND.x1 ? 0 : Math.max(terrainAt(x, z), peakH(x, z)); }

/* ---------- villages ---------- */
const LHOUSES = [];
function village(x0, y0, x1, y1, n) {
  for (let tries = 0, made = 0; made < n && tries < n * 30; tries++) {
    const w = lr(46, 72), d = lr(38, 54), x = lr(x0, x1), y = lr(y0, y1);
    const b = { x0: x - w / 2, y0: y - d / 2, x1: x + w / 2, y1: y + d / 2 };
    if (roadDist(x, y) < Math.max(w, d) / 2 + 26 || terrainH(x, y) > 0 || peakH(x, y) > 0) continue;
    if (LHOUSES.some(o => b.x0 < o.x1 + 30 && b.x1 > o.x0 - 30 && b.y0 < o.y1 + 30 && b.y1 > o.y0 - 30)) continue;
    b.h = lr(24, 32); b.wall = lpick(['#efe6d2', '#e7cf8c', '#dfe2d6', '#e9d7b8', '#d7c5a3']); b.roof = lpick(['#a9472f', '#b5533c', '#8c3b2c', '#6b5443']);
    LHOUSES.push(b); addSolid(b.x0, b.y0, b.x1, b.y1); made++;
  }
}
village(LX_VIL - 330, 1950, LX_VIL + 330, 2950, 16);
village(LX_E - 300, LY_S - 420, LX_E + 260, LY_S + 180, 9);
village(-2900, CAUSE[0] - 380, -2300, CAUSE[0] + 380, 8);
// lookout pavilion at the end of the pass
const PAVILION = { x: -5990, y: LY_PASS, s: 34 };
for (const sx of [-1, 1]) for (const sy of [-1, 1]) addCirc(PAVILION.x + sx * PAVILION.s, PAVILION.y + sy * PAVILION.s, 3, 'post');

/* ---------- rice fields ---------- */
// kinds: green rice, young rice, ripe (golden), flooded (just planted)
const PADDY_COL = { green: '#5f9a3c', young: '#86b54e', ripe: '#c9ad4a', flood: '#6f9790' };
const PADDIES = [];
for (let y = LAND.y0 + 400; y < LAND.y1 - 400; y += 128) {
  for (let x = -3520; x < LAND.x1 - 40; x += 176) {
    const cx = x + 88, cy = y + 64;
    if (roadDist(cx, cy) < 104 || terrainH(cx, cy) > 0.5 || terrainH(x, y) > 0.5 || terrainH(x + 176, y + 128) > 0.5) continue;
    if (PEAKS.some(p => dist(cx, cy, p.x, p.y) < p.r + 110)) continue;
    if (LHOUSES.some(o => cx > o.x0 - 120 && cx < o.x1 + 120 && cy > o.y0 - 100 && cy < o.y1 + 100)) continue;
    if (inBase(cx, cy, 110) || inPHQ(cx, cy, 110) || arenaGround(x + 4, y + 4, x + 172, y + 124, 20)) continue;
    const n = vnoise(cx / 900, cy / 900, 77), k = n < 0.3 ? 'flood' : n < 0.5 ? 'young' : n < 0.72 ? 'green' : 'ripe';
    PADDIES.push({ x0: x + 4, y0: y + 4, x1: x + 172, y1: y + 124, k });
  }
}

/* ---------- trees, bamboo, lamps ---------- */
function landTree(x, y, r) {
  const blobs = [], n = 3 + Math.floor(lrand() * 3);
  for (let k = 0; k < n; k++) { const a = lrand() * TAU, d = lrand() * r * 0.45; blobs.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: r * lr(0.55, 0.8), c: lpick(GREENS) }); }
  const t = { x, y, r, z: lr(46, 70), blobs };
  t.s = CAMH / (CAMH - t.z);
  trees.push(t); addCirc(x, y, 5, 'tree');
}
for (const b of LHOUSES) for (let k = 0; k < 2; k++) {
  const a = lr(0, TAU), x = (b.x0 + b.x1) / 2 + Math.cos(a) * lr(60, 90), y = (b.y0 + b.y1) / 2 + Math.sin(a) * lr(55, 80);
  if (roadDist(x, y) > 14 && !solidAt(x, y) && !circAt(x, y, 12)) landTree(x, y, lr(18, 26));
}
for (const r of LROADS) {
  if (r.kind === 'pass') continue;
  const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0;
  for (let s = 60; s < len - 60; s += lr(120, 260)) for (const side of [-1, 1]) {
    if (lrand() < 0.45) continue;
    const x = r.h ? r.x0 + s : r.x0 + side * (r.w + 26), y = r.h ? r.y0 + side * (r.w + 26) : r.y0 + s;
    if (x > LAND.x1 - 40 || terrainH(x, y) > 0 || solidAt(x, y) || circAt(x, y, 20) || roadDist(x, y) < 14 || inBase(x, y, 40) || inPHQ(x, y, 40) || arenaGround(x, y, x, y, 30)) continue;
    landTree(x, y, lr(17, 25));
  }
}
// lamps over the sea bridges and through the villages; the pass is dark
for (const c of CAUSE) for (let x = -SHORE - 60, k = 0; x > LAND.x1 - 40; x -= 150, k++) {
  const side = k % 2 ? 1 : -1, y = c + side * (RW - 5);
  lamps.push({ x, y, a: side > 0 ? -Math.PI / 2 : Math.PI / 2 }); lights.push({ x, y: c, r: 140 });
}
for (let y = 2000; y < 2950; y += 170) { const x = LX_VIL - 38; lamps.push({ x, y, a: 0 }); lights.push({ x: LX_VIL, y, r: 130, warm: true }); }
// floodlights in the army base
for (const [x, y, a] of [[BASE.x0 + 70, BASE.y0 + 140, 0], [BASE.x1 - 70, BASE.y0 + 330, Math.PI], [BASE.x0 + 70, BASE.y1 - 120, 0], [BASE.x1 - 70, BASE.y1 - 90, Math.PI]]) { lamps.push({ x, y, a }); lights.push({ x: x + Math.cos(a) * 50, y, r: 190 }); }
for (const [x, y, a] of [[ARENA.x0 + 12, ARENA.y0 + 12, Math.PI / 4], [ARENA.x1 - 12, ARENA.y0 + 12, Math.PI * 3 / 4], [ARENA.x0 + 12, ARENA.y1 - 12, -Math.PI / 4], [ARENA.x1 - 12, ARENA.y1 - 12, -Math.PI * 3 / 4]]) { lamps.push({ x, y, a }); lights.push({ x: x + Math.cos(a) * 70, y: y + Math.sin(a) * 70, r: 230 }); }
for (const [x, y, a] of [[PHQ.x0 + 40, PHQ.y1 - 120, 0], [PHQ.x1 - 40, PHQ.y1 - 200, Math.PI], [PHQ.x0 + 40, PHQ.y0 + 200, 0]]) { lamps.push({ x, y, a }); lights.push({ x: x + Math.cos(a) * 50, y, r: 180 }); }
for (const [x, y] of [[LOOKOUT.x1 - 10, LOOKOUT.y0 + 8], [LOOKOUT.x1 - 10, LOOKOUT.y1 - 8]]) { lamps.push({ x, y, a: Math.PI }); lights.push({ x: x - 40, y, r: 150, warm: true }); }

/* ---------- collision: hills, mountains and peaks are walls ---------- */
{
  const S = 40;
  for (let y = LAND.y0; y < LAND.y1; y += S) {
    let run = null;
    for (let x = LAND.x0; x <= LAND.x1; x += S) {
      const solid = x < LAND.x1 && terrainAt(x + S / 2, y + S / 2) > 4;
      if (solid && run === null) run = x;
      else if (!solid && run !== null) { addSolid(run, y, x, y + S); run = null; }
    }
  }
  for (const p of PEAKS) { addCirc(p.x, p.y, p.r * 0.92, 'rock'); }
  // the cave's rock hump, the fire bowls and the burnt truck in the zombie nest
  addCirc(NEST.cave.x, NEST.cave.y + 52, 60, 'rock'); addCirc(NEST.cave.x - 46, NEST.cave.y + 40, 36, 'rock'); addCirc(NEST.cave.x + 48, NEST.cave.y + 44, 38, 'rock');
  for (const f of NEST_FIRES) addCirc(f.x, f.y, 6, 'post');
  addSolid(NEST.x + 94, NEST.y - NEST.r + 59, NEST.x + 156, NEST.y - NEST.r + 81);
}
// labels for the big map
const LAND_LABELS = [
  { x: -2300, y: 3900, t: 'ĐỒNG BẰNG' }, { x: LX_VIL, y: 2450, t: 'LÀNG QUÊ' }, { x: -5000, y: 1500, t: 'DÃY NÚI' }, { x: -5000, y: LY_PASS - 260, t: 'ĐÈO MÂY' },
  { x: BASE.cx, y: BASE.y0 - 70, t: 'CĂN CỨ QUÂN ĐỘI' }, { x: NEST.x, y: NEST.y - NEST.r - 60, t: 'NÚI XÁC SỐNG', zom: true }, { x: PHQ.cx, y: PHQ.y0 - 60, t: 'TRỤ SỞ CÔNG AN' }, { x: ARENA.cx, y: ARENA.y0 - 70, t: 'BÃI TRANH CHẤP' }, { x: -2300, y: -1050, t: 'ĐỒI BẮC' }, { x: -2300, y: 6900, t: 'ĐỒI NAM' }, { x: -400, y: CAUSE[0] - 110, t: 'CẦU VƯỢT BIỂN', water: true }, { x: -400, y: CAUSE[1] + 110, t: 'CẦU VƯỢT BIỂN', water: true },
];

/* ---------- mainland traffic and villagers ----------
   The mainland crossroads are appended to the city's road graph (nodes/edges) and marked
   land: true, so AI drivers, police chases and the GPS go out over the sea bridges like any
   other road. The renderer skips land nodes/edges (the mainland meshes come from LROADS).
   Grid helpers (nearestNode, A*) know the appended nodes do not sit on the CELL grid. */
const LNODES = [], LEDGES = [];
{
  const add = (x, y) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: 0, lit: false, land: true, xg: true }; nodes.push(n); LNODES.push(n); return n.id; };
  const link = (a, b, bridge) => {
    nodes[a].nb.push(b); nodes[b].nb.push(a);
    const A = nodes[a], B = nodes[b], h = A.y === B.y;
    const e = { a: A.x + A.y <= B.x + B.y ? a : b, b: A.x + A.y <= B.x + B.y ? b : a, h, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: !!bridge, land: true };
    edges.push(e); LEDGES.push(e);
  };
  const HN = add(LX_NS, LY_N), EN = add(LX_E, LY_N), HS = add(LX_NS, LY_S), ES = add(LX_E, LY_S);
  const row = CAUSE.map(c => ({ city: nearestNode(0, c), E: add(LX_E, c), V: add(LX_VIL, c), H: add(LX_NS, c) }));
  const HP = add(LX_NS, LY_PASS);
  // the dirt roads to the disputed ground (ARENA) branch off the bridge roads at J; no ordinary traffic goes down them
  const J = [add(ARENA.roadN.x, CAUSE[0]), add(ARENA.roadS.x, CAUSE[1])];
  link(row[0].city, J[0], true); link(J[0], row[0].E, true); link(row[0].E, row[0].V); link(row[0].V, row[0].H);
  link(row[1].city, row[1].E, true); link(row[1].E, J[1]); link(J[1], row[1].V); link(row[1].V, row[1].H);
  ARENA.nodes = [add(ARENA.roadN.x, ARENA.gates[0].out.y), add(ARENA.roadS.x, ARENA.gates[1].out.y)];
  for (const id of ARENA.nodes) nodes[id].noTraffic = true;
  link(J[0], ARENA.nodes[0]); link(J[1], ARENA.nodes[1]);
  for (const e of edges.slice(-2)) e.noTraffic = true;
  link(HN, EN); link(EN, row[0].E); link(HN, row[0].H); link(row[0].H, HP); link(HP, row[1].H); link(row[1].H, HS);
  link(HS, ES); link(ES, row[1].E); link(row[0].V, row[1].V);
  LAND_GRAPH = true;
}
function nearestLandNode(x, y, clear) {
  let best = -1, bd = 1e18;
  for (const n of nodes) {
    if (!n.nb.length || (!n.xg && n.nb.every(k => !nodes[k].xg))) continue;   // off-grid nodes (mainland, east district) and the city's bridgeheads
    const d = dist2(x, y, n.x, n.y); if (d >= bd) continue;
    if (clear && !clearPath(x, y, n.x, n.y)) continue;
    bd = d; best = n.id;
  }
  return best >= 0 || !clear ? best : nearestLandNode(x, y, false);
}

// villagers walk round their own houses (each house gets a footpath loop, kept clear of walls)
const VILLAGE_REGIONS = [];
for (const b of LHOUSES) {
  for (const m of [12, 18]) {
    const L = { x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m }, per = 2 * (L.x1 - L.x0 + L.y1 - L.y0);
    let ok = true;
    for (let t = 0; t < per && ok; t += 7) { loopPos(L, t, _lp); if (solidAt(_lp.x, _lp.y) || circAt(_lp.x, _lp.y, 5) || landHeight(_lp.x, _lp.y) > 2) ok = false; }
    if (!ok) continue;
    const r = { type: 'village', loop: L, in: { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 };
    VILLAGE_REGIONS.push(r); landRegions.push(r); break;
  }
}
