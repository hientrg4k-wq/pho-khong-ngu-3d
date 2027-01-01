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
// (the user asked for wider roads and more of them in Gia Lâm: LX_TQ and LY_MID are new, the country roads
// were 32 wide dirt and are now 40 and surfaced)
// Four lanes everywhere (the user asked): GW is the half width of the highways (two 35-wide lanes each way,
// like the ring road), GR of the other mainland roads, GT of the towns' main streets.
const GW = HWY, GR = 56, GT = 50;
const LX_TQ = -2367, LY_MID = 400, AVE_X0 = -6150;
for (const c of CAUSE) lroad(-RW, c, LX_NS, c, GW, 'hw'); // wide sea bridges and mainland approach
lroad(-RW, AVE_Y, AVE_X0, AVE_Y, GW, 'hw');                // ĐẠI LỘ ĐÔNG TÂY: across Gia Lâm and through the range
lroad(LX_NS, LY_N, LX_NS, LY_S, GW, 'hw');                 // wide north-south highway at the foot of the range
lroad(LX_NS, LY_N, LX_E, LY_N, GR, 'town');
lroad(LX_E, LY_N, LX_E, AVE_Y, GR, 'town');
lroad(LX_TQ, LY_N, LX_TQ, CAUSE[0], GR, 'town');                    // north on from Trâu Quỳ's road to the hills road
lroad(LX_NS, LY_MID, LX_E, LY_MID, GR, 'town');                     // across the northern fields
lroad(LX_NS, 1000, -2900, 1000, 18, 'dirt');                        // narrow farm lanes between the rice fields
lroad(-2900, 1000, -2900, 1260, 18, 'dirt');
lroad(-2900, 1260, -2640, 1260, 18, 'dirt');
// (the made-up village road at LX_VIL and the southern loop are gone: Trâu Quỳ and Bát Tràng stand there now)
lroad(LX_NS, LY_PASS, -5880, LY_PASS, GR, 'pass');                  // the mountain pass
// a switchback climb from the pass road to the north-west ridge lookout
const RIDGE_ROUTE = [[LX_NS, LY_PASS], [-4140, LY_PASS], [-4140, 2920], [-4640, 2920], [-4640, 2480], [-5140, 2480], [-5140, 2040], [-5640, 2040], [-5640, 1600], [-6040, 1600]];
for (let i = 2; i < RIDGE_ROUTE.length; i++) lroad(...RIDGE_ROUTE[i - 1], ...RIDGE_ROUTE[i], 26, 'ridge');

/* ---------- TRÂU QUỲ and BÁT TRÀNG: the real towns (the user asked for them) ----------
   Streets and buildings from OpenStreetMap (1a-towns.js, made by tools/make-towns.py), mirrored east-west
   and scaled like the Gia Lâm terrain. Roads are polylines (TROADS); the 'traffic' ones (w >= 24) join the
   road graph below (diagonal edges, town: true), lanes (ngõ) are drawn and drivable but get no AI traffic.
   Connectors (T.conn) are straight roads from a town node out to the mainland roads, added to LROADS so the
   river gets a bridge. Buildings are turned boxes (TBLD, collision addSolidOB in 1-core.js); b.front is the
   side facing the nearest street (shop front). The ground inside each town is flat (townMask, terrainH). */
const TOWNS = TOWNS_RAW;
/* The real streets came as many bits: the second carriageway of a divided road, stubs that ended just short of
   the road they meet, joints a car length apart. So the main streets are laid from the road graph itself (every
   street a car can drive is drawn, and the other way round): joints closer than 70 become one, main streets are
   four lanes (GT), old bits beside a main street go, the others stay as lanes (ngõ). */
for (const T of TOWNS) {
  const conn = new Set(T.conn.map(c => c.n));
  for (let again = true; again;) {
    again = false;
    for (const e of T.edges) {
      const [a, b, w] = e, A = T.nodes[a], B = T.nodes[b]; if (w < 28 || dist(A[0], A[1], B[0], B[1]) > 70 || (conn.has(a) && conn.has(b))) continue;
      const keep = conn.has(b) ? b : a, drop = keep === a ? b : a;
      if (!conn.has(keep)) { T.nodes[keep][0] = (A[0] + B[0]) / 2; T.nodes[keep][1] = (A[1] + B[1]) / 2; }
      const seen = new Set();
      T.edges = T.edges.filter(q => q !== e).map(q => [q[0] === drop ? keep : q[0], q[1] === drop ? keep : q[1], q[2]])
        .filter(q => { const k = Math.min(q[0], q[1]) + '-' + Math.max(q[0], q[1]); if (q[0] === q[1] || seen.has(k)) return false; seen.add(k); return true; });
      again = true; break;
    }
  }
  // (nodes no street uses any more go; the numbers move up)
  const used = T.nodes.map((n, i) => conn.has(i) || T.edges.some(e => e[0] === i || e[1] === i)), num = []; let k = 0;
  T.nodes.forEach((n, i) => { num[i] = used[i] ? k++ : -1; }); T.nodes = T.nodes.filter((n, i) => used[i]);
  T.edges = T.edges.map(e => [num[e[0]], num[e[1]], e[2] >= 28 ? GT : e[2]]); for (const c of T.conn) c.n = num[c.n];
  const near = (x, y) => Math.min(...T.edges.map(e => distToSeg(x, y, T.nodes[e[0]][0], T.nodes[e[0]][1], T.nodes[e[1]][0], T.nodes[e[1]][1])), ...T.conn.map(c => distToSeg(x, y, c.x0, c.y0, c.x1, c.y1)));
  const roads = [];
  for (const r of T.roads) {
    if (r.w < 24) { roads.push(r); continue; }
    let run = null;
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const L = dist(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]), n = Math.max(1, Math.ceil(L / 30));
      for (let q = 0; q < n; q++) {
        const x0 = lerp(r.p[i], r.p[i + 2], q / n), y0 = lerp(r.p[i + 1], r.p[i + 3], q / n), x1 = lerp(r.p[i], r.p[i + 2], (q + 1) / n), y1 = lerp(r.p[i + 1], r.p[i + 3], (q + 1) / n);
        if (near((x0 + x1) / 2, (y0 + y1) / 2) < 115) { run = null; continue; }
        if (!run) { run = { w: 14, c: 'lane', n: r.n, p: [x0, y0] }; roads.push(run); }
        run.p.push(x1, y1);
      }
    }
  }
  for (const [a, b, w] of T.edges) {
    const A = T.nodes[a], B = T.nodes[b], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; let name = '', bd = 60;
    for (const r of T.roads) if (r.w >= 24) for (let i = 0; i + 3 < r.p.length; i += 2) { const d = distToSeg(mx, my, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]); if (d < bd) { bd = d; name = r.n; } }
    roads.push({ w, c: 'tertiary', n: name, p: [A[0], A[1], B[0], B[1]], main: true });
  }
  T.roads = roads;
}
const TROADS = [], TSEGS = [], TBLD = [];
const TSG = new Map(), TSG_S = 200;
const tsgKey = (i, j) => i * 4096 + j;
for (const T of TOWNS) {
  T.cx = (T.box[0] + T.box[2]) / 2; T.cy = (T.box[1] + T.box[3]) / 2;
  for (const r of T.roads) {
    const o = { w: r.w, c: r.c, n: r.n, p: r.p, traffic: !!r.main, town: T }; TROADS.push(o);
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const sg = { ax: r.p[i], ay: r.p[i + 1], bx: r.p[i + 2], by: r.p[i + 3], w: r.w, r: o }; TSEGS.push(sg);
      for (let gi = Math.floor((Math.min(sg.ax, sg.bx) - r.w) / TSG_S); gi <= Math.floor((Math.max(sg.ax, sg.bx) + r.w) / TSG_S); gi++)
        for (let gj = Math.floor((Math.min(sg.ay, sg.by) - r.w) / TSG_S); gj <= Math.floor((Math.max(sg.ay, sg.by) + r.w) / TSG_S); gj++) {
          const k = tsgKey(gi, gj); if (!TSG.has(k)) TSG.set(k, []); TSG.get(k).push(sg);
        }
    }
  }
  // connectors out to the mainland: as wide as the town road they lead into
  for (const c of T.conn) {
    c.w = GT; lroad(c.x0, c.y0, c.x1, c.y1, GT, 'town'); LROADS[LROADS.length - 1].conn = c;
  }
}
// town street segments near (x, y) (within about r)
const _tq = [];
function townSegs(x, y, r) {
  _tq.length = 0;
  for (let gi = Math.floor((x - r) / TSG_S); gi <= Math.floor((x + r) / TSG_S); gi++) for (let gj = Math.floor((y - r) / TSG_S); gj <= Math.floor((y + r) / TSG_S); gj++) {
    const c = TSG.get(tsgKey(gi, gj)); if (c) for (const sg of c) if (!_tq.includes(sg)) _tq.push(sg);
  }
  return _tq;
}
// the town (if any) whose box holds (x, y), with a margin m
function townIn(x, y, m) { m = m || 0; for (const T of TOWNS) { const b = T.box; if (x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m) return T; } return null; }
// 1 where the ground is levelled for a town, fading out just outside its box
function townMask(x, y) {
  let k = 0;
  for (const T of TOWNS) { const b = T.box, d = Math.min(x - b[0], b[2] - x, y - b[1], b[3] - y); if (d > -40) k = Math.max(k, sstep(-40, 10, d)); }
  return k;
}
const LOOKOUT = { x0: -6080, y0: LY_PASS - 110, x1: -5860, y1: LY_PASS + 110 };
// the square at the western end of the avenue, up in the range
const AVE_END = { x0: AVE_X0 - 70, y0: AVE_Y - 120, x1: AVE_X0 + 170, y1: AVE_Y + 120 };
// BÃI XE TRẺ TRÂU: the motorbike yard of the Trẻ Trâu gang, just off the avenue (6n-bikers.js); its gate is on
// the avenue side (y0), the bikes stand in rows (BIKE_LOT.slots), the gang hangs out under the shed
const BIKE_LOT = { x0: -2990, y0: AVE_Y + GW + 14, x1: -2780, y1: AVE_Y + GW + 189 };
BIKE_LOT.cx = (BIKE_LOT.x0 + BIKE_LOT.x1) / 2; BIKE_LOT.cy = (BIKE_LOT.y0 + BIKE_LOT.y1) / 2;
BIKE_LOT.gate = { x: BIKE_LOT.cx, y: BIKE_LOT.y0 };
BIKE_LOT.slots = [];
for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) BIKE_LOT.slots.push({ x: BIKE_LOT.x0 + 22 + k * 24, y: BIKE_LOT.y0 + 58 + r * 54, a: -Math.PI / 2 });
BIKE_LOT.shed = { x0: BIKE_LOT.x0 + 8, y0: BIKE_LOT.y1 - 44, x1: BIKE_LOT.x0 + 120, y1: BIKE_LOT.y1 - 6 };
addSolid(BIKE_LOT.x0, BIKE_LOT.y1 - 3, BIKE_LOT.x1, BIKE_LOT.y1); addSolid(BIKE_LOT.x0, BIKE_LOT.y0 + 30, BIKE_LOT.x0 + 3, BIKE_LOT.y1); addSolid(BIKE_LOT.x1 - 3, BIKE_LOT.y0 + 30, BIKE_LOT.x1, BIKE_LOT.y1);
const inBikeLot = (x, y, m) => { m = m || 0; return x > BIKE_LOT.x0 - m && x < BIKE_LOT.x1 + m && y > BIKE_LOT.y0 - m && y < BIKE_LOT.y1 + m; };
// distance from a point to the nearest road edge (negative inside a road)
function roadDist(x, y) {
  let d = 1e9;
  for (const r of LROADS) {
    const dx = Math.max(r.x0 - r.w - x, 0, x - r.x1 - r.w), dy = Math.max(r.y0 - r.w - y, 0, y - r.y1 - r.w);
    const inner = Math.min(x - (r.x0 - r.w), r.x1 + r.w - x, y - (r.y0 - r.w), r.y1 + r.w - y);
    d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -inner);
  }
  for (const L of [LOOKOUT, AVE_END, BIKE_LOT]) { const dx = Math.max(L.x0 - x, 0, x - L.x1), dy = Math.max(L.y0 - y, 0, y - L.y1); d = Math.min(d, Math.hypot(dx, dy)); }
  if (townIn(x, y, 260)) for (const sg of townSegs(x, y, 220)) d = Math.min(d, distToSeg(x, y, sg.ax, sg.ay, sg.bx, sg.by) - sg.w);
  return d;
}
function landRoadKind(x, y) {
  let best = 1e9, kind = null;
  for (const r of LROADS) {
    const dx = r.h ? Math.max(r.x0 - x, 0, x - r.x1) : Math.abs(x - r.x0);
    const dy = r.h ? Math.abs(y - r.y0) : Math.max(r.y0 - y, 0, y - r.y1);
    const d = Math.hypot(dx, dy);
    if (d <= r.w && (d < best || (d === best && kind === 'dirt' && r.kind !== 'dirt'))) { best = d; kind = r.kind; }
  }
  return kind;
}

/* ---------- NÚI XÁC SỐNG: the zombie nest ----------
   A bowl hollowed out of the western range, out beyond the army base, reached by a gorge
   running south from the mountain pass road. Zombies crawl out of the cave in its south wall
   day and night, and the Zombie King lives there (6l-horde.js). Meshes: buildNest (3f-land.js). */
const NEST = { x: -5500, y: 4150, r: 290, gw: 75 };   // out at the rim of the outskirts (user's request)
NEST.cave = { x: NEST.x, y: NEST.y + NEST.r - 40 };
// how far (x, y) is from the open floor of the bowl or the gorge (negative: inside)
function nestDist(x, y) {
  const gy = clamp(y, LY_PASS, NEST.y);
  return Math.min(dist(x, y, NEST.x, NEST.y) - NEST.r, Math.hypot(x - NEST.x, y - gy) - NEST.gw);
}
const inNest = (x, y, m) => dist(x, y, NEST.x, NEST.y) < NEST.r + (m || 0);
const NEST_FIRES = [[-150, -60], [150, -40], [-90, 150], [100, 170]].map(([dx, dy]) => ({ x: NEST.x + dx, y: NEST.y + dy }));

/* ---------- military base (CĂN CỨ QUÂN ĐỘI) ----------
   Out at the rim of the outskirts (the user asked for it there), beside the north-south highway at the
   foot of the range; its gate opens onto the southern bridge road, straight on to the city. Soldiers and their AI live in 6b-allies.js; meshes in 3f-land.js. */
const BASE_DX = -2200;   // everything below was laid out 2200 further east; shifted as one
const BASE = { x0: -1300 + BASE_DX, y0: 4110, x1: -760 + BASE_DX, y1: 4760, gx: -1030 + BASE_DX, gw: 44, wall: 22, t: 6 };
BASE.cx = (BASE.x0 + BASE.x1) / 2; BASE.cy = (BASE.y0 + BASE.y1) / 2;
// gate: a point just inside and just outside
BASE.gateIn = { x: BASE.gx, y: BASE.y1 - 34 }; BASE.gateOut = { x: BASE.gx, y: BASE.y1 + 40 };
BASE.towers = [[BASE.x0 + 28, BASE.y0 + 28], [BASE.x1 - 28, BASE.y0 + 28], [BASE.x0 + 28, BASE.y1 - 28], [BASE.x1 - 28, BASE.y1 - 28]].map(([x, y]) => ({ x, y }));
BASE.towerH = 36;
BASE.barracks = [{ x0: -1250 + BASE_DX, y0: 4170, x1: -1110 + BASE_DX, y1: 4245 }, { x0: -1250 + BASE_DX, y0: 4290, x1: -1110 + BASE_DX, y1: 4365 }];
BASE.hq = { x0: -960 + BASE_DX, y0: 4160, x1: -820 + BASE_DX, y1: 4250 };
BASE.flag = { x: -890 + BASE_DX, y: 4300 };
BASE.pad = { x: -880 + BASE_DX, y: 4450, r: 62 };
BASE.trucks = [{ x: -1200 + BASE_DX, y: 4470 }, { x: -1200 + BASE_DX, y: 4545 }, { x: -1200 + BASE_DX, y: 4620 }];
BASE.tents = [{ x: -1040 + BASE_DX, y: 4330 }, { x: -1040 + BASE_DX, y: 4420 }];
BASE.armory = { x: -985 + BASE_DX, y: 4560 };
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
   In the inner city (the user asked for it there): a walled yard round the city police station
   (block 6,5; its building and the two parked patrol cars come from genPolice in 1-core.js), the gate
   in the south wall opening onto the street, so the riot police set out through town
   (callTroops in 6i-brawl.js, hordeTroops in 6l-horde.js). Meshes in 3f-land.js (buildPHQ). */
const PHQ = (() => {
  const I = regAt(6, 5).in, h = I.y1 - I.y0, cx = (I.x0 + I.x1) / 2;
  return { x0: I.x0, y0: I.y0, x1: I.x1, y1: I.y1, gx: cx, gw: 34, wall: 11, t: 4, city: true,
    main: { x0: I.x0 + 8, y0: I.y0 + 8, x1: I.x1 - 8, y1: I.y0 + h * 0.5 } };
})();
PHQ.cx = (PHQ.x0 + PHQ.x1) / 2; PHQ.cy = (PHQ.y0 + PHQ.y1) / 2;
PHQ.gateIn = { x: PHQ.gx, y: PHQ.y1 - 34 }; PHQ.gateOut = { x: PHQ.gx, y: PHQ.y1 + 46 };
PHQ.flag = { x: PHQ.x1 - 28, y: PHQ.main.y1 + 26 };
PHQ.booth = { x0: PHQ.gx + PHQ.gw + 8, y0: PHQ.y1 - 28, x1: PHQ.gx + PHQ.gw + 26, y1: PHQ.y1 - PHQ.t };
// lanes in the yard where the dispatched patrol cars line up, nose toward the gate (clear of the parked cars)
PHQ.lineup = [[PHQ.gx, PHQ.y1 - 50], [PHQ.gx, PHQ.y1 - 108], [PHQ.gx + 40, PHQ.y1 - 58]].map(([x, y]) => ({ x, y }));
function inPHQ(x, y, m) { m = m || 0; return x > PHQ.x0 - m && x < PHQ.x1 + m && y > PHQ.y0 - m && y < PHQ.y1 + m; }
{
  const B = PHQ, t = B.t;
  addSolid(B.x0, B.y0, B.x0 + t, B.y1); addSolid(B.x1 - t, B.y0, B.x1, B.y1);
  addSolid(B.x0, B.y1 - t, B.gx - B.gw, B.y1); addSolid(B.gx + B.gw, B.y1 - t, B.x1, B.y1);
  addSolid(B.booth.x0, B.booth.y0, B.booth.x1, B.booth.y1);
  addCirc(B.flag.x, B.flag.y, 3, 'post');
}

/* ---------- the disputed ground (BÃI TRANH CHẤP) ----------
   A big square open dirt yard (1400 × 1400, the user asked for one big square) on the mainland, between
   the eastern edge of Trâu Quỳ and the Red River, where the three gangs meet for the big war
   (6i-brawl.js). No fence: people and cars come and go on every side. Dirt roads from the north and the
   south bridge roads end at the north and south edges (gates: just where the roads meet the yard).
   One gang in each of three corners (lots: north-east, north-west, south-west); the fourth corner
   (south-east, troopLot) is where the army and the police come in when they are called. Each corner
   has an L-shaped fort of sandbags and concrete barriers facing the middle, with a container at the
   elbow; a lane along the yard's edges stays clear for the cars (from the north gate west to the
   north-west corner, from the south gate both ways). The middle: a yard of containers, barriers,
   sandbags and burnt-out cars; between the corners: a container row (north), a scrapyard (south),
   wrecks and sandbags (west and east).
   Tall cover (containers, crate stacks) stops bullets; low cover stops people and cars, not bullets,
   but someone crouching behind one is hard to hit (coverShield in 6b-allies.js). Meshes in
   3f-land.js (buildArena). */
const ARENA = { x0: -2190, y0: 2860, x1: -790, y1: 4260, t: 3 };
ARENA.cx = (ARENA.x0 + ARENA.x1) / 2; ARENA.cy = (ARENA.y0 + ARENA.y1) / 2;
ARENA.roadN = { x: -950, y0: CAUSE[0] + GW, y1: ARENA.y0, w: 17 };        // dirt road from the northern bridge road
ARENA.roadS = { x: -1400, y0: ARENA.y1, y1: CAUSE[1] - GW, w: 17 };       // and from the southern one
// where the dirt roads meet the yard; inner/outer points for the drive in and out
ARENA.gates = [
  { side: 'N', x: ARENA.roadN.x, y: ARENA.y0, w: 110 }, { side: 'S', x: ARENA.roadS.x, y: ARENA.y1, w: 110 },
].map(g => { const s = g.side === 'N' ? -1 : 1;
  return Object.assign(g, { v: true, inn: { x: g.x, y: g.y - s * 40 }, out: { x: g.x, y: g.y + s * 45 } }); });
ARENA.fenceRuns = [];
// the corners: [corner x, corner y, x towards the middle, y towards the middle]
ARENA.corners = [[ARENA.x1, ARENA.y0, -1, 1], [ARENA.x0, ARENA.y0, 1, 1], [ARENA.x0, ARENA.y1, 1, -1], [ARENA.x1, ARENA.y1, -1, -1]]
  .map(([x, y, sx, sy], k) => ({ k, x, y, sx, sy, name: ['ĐÔNG BẮC', 'TÂY BẮC', 'TÂY NAM', 'ĐÔNG NAM'][k] }));
// the lots where the gangs' cars park, one in each of three corners (in from gate N or S, along the edge lanes)
ARENA.lots = [
  { x: -870, y: 3060, gate: 0, corner: 0, via: [{ x: -950, y: 2930 }, { x: -900, y: 2990 }] },   // (off the lane west from the gate)
  { x: -2050, y: 2990, gate: 0, corner: 1, via: [{ x: -950, y: 2925 }, { x: -1350, y: 2920 }, { x: -1750, y: 2920 }, { x: -1960, y: 2935 }] },
  { x: -2050, y: 4130, gate: 1, corner: 2, via: [{ x: -1400, y: 4195 }, { x: -1700, y: 4200 }, { x: -1960, y: 4185 }] },
  // the fourth gang (Bạch Ưng, người dùng yêu cầu: thêm vào đại chiến): no corner, just inside
  // the south gate, off the lane west (on the north side its parked cars closed the lane to the north-west corner)
  { x: -1590, y: 4135, gate: 1, via: [{ x: -1400, y: 4185 }, { x: -1500, y: 4165 }] },
];
// the fourth corner: the army and the police drive in here and fight from it
ARENA.troopLot = { x: -930, y: 4130, gate: 1, corner: 3, via: [{ x: -1400, y: 4195 }, { x: -1150, y: 4200 }, { x: -1010, y: 4185 }] };
// cover: [x, y, w, h, kind]; container/crates are tall, the rest low
ARENA.cover = [];
{
  const C = ARENA.cover, add = (x, y, w, h, kind) => C.push([x, y, w, h, kind]);
  // the corner forts: an L of sandbags and barriers 300 in from both edges, facing the middle (the
  // lane along each edge stays open, so the cars drive in), a container at the elbow, crates inside
  for (const q of ARENA.corners) {
    const { x, y, sx, sy } = q, F = 300;
    for (const [d, kind] of [[150, 'sandbag'], [205, 'barrier'], [262, 'sandbag']]) {
      const w = kind === 'barrier' ? 60 : 44;
      add(x + sx * d, y + sy * F, w, kind === 'barrier' ? 10 : 9, kind);            // the side facing north/south
      add(x + sx * F, y + sy * d, kind === 'barrier' ? 10 : 9, w, kind);            // the side facing east/west
    }
    add(x + sx * (F + 22), y + sy * (F + 22), 28, 28, 'crates');                     // the elbow
    add(x + sx * (F + 70), y + sy * (F + 70), 46, 22, 'wreck');                      // a burnt-out car in front of it
    add(x + sx * 240, y + sy * 238, 22, 22, 'crates');                               // inside, behind the wall
  }
  // the middle: the old yard, round the centre
  const mx = ARENA.cx, my = ARENA.cy;
  for (const [dx, dy, w, h, kind] of [
    [-60, -90, 90, 28, 'container'], [60, 90, 90, 28, 'container'], [-150, 70, 28, 90, 'container'], [150, -90, 28, 90, 'container'],
    [0, -180, 60, 10, 'barrier'], [0, 180, 60, 10, 'barrier'], [240, 30, 10, 60, 'barrier'], [-240, 0, 10, 60, 'barrier'],
    [-170, -150, 44, 9, 'sandbag'], [170, 160, 44, 9, 'sandbag'], [90, -170, 44, 9, 'sandbag'], [-90, 170, 44, 9, 'sandbag'],
    [0, 0, 46, 22, 'wreck'], [-200, -70, 22, 46, 'wreck'], [210, -30, 22, 46, 'wreck'], [100, 230, 46, 22, 'wreck'], [-110, -230, 46, 22, 'wreck'],
    [130, 10, 22, 22, 'crates'], [-130, -10, 22, 22, 'crates'], [-30, 100, 22, 22, 'crates'], [30, -110, 22, 22, 'crates'],
  ]) add(mx + dx, my + dy, w, h, kind);
  // between the corners: a container row in the north, a scrapyard in the south, wrecks and sandbags west and east
  for (const [x, y, w, h, kind] of [
    [mx - 170, 3080, 90, 28, 'container'], [mx + 60, 3080, 90, 28, 'container'], [mx - 60, 3150, 90, 28, 'container'], [mx + 190, 3160, 28, 70, 'container'],
    [mx - 260, 3170, 44, 9, 'sandbag'], [mx + 110, 3230, 60, 10, 'barrier'], [mx - 150, 3240, 22, 22, 'crates'],
    [mx - 180, 4030, 46, 22, 'wreck'], [mx + 40, 4050, 22, 46, 'wreck'], [mx + 200, 3990, 46, 22, 'wreck'], [mx - 60, 3950, 90, 28, 'container'],
    [mx + 120, 4080, 60, 10, 'barrier'], [mx - 270, 3960, 44, 9, 'sandbag'], [mx + 260, 4070, 22, 22, 'crates'],
    [ARENA.x0 + 120, my - 90, 22, 46, 'wreck'], [ARENA.x0 + 200, my + 60, 46, 22, 'wreck'], [ARENA.x0 + 90, my + 140, 9, 44, 'sandbag'], [ARENA.x0 + 260, my - 160, 28, 90, 'container'], [ARENA.x0 + 150, my + 10, 22, 22, 'crates'],
    [ARENA.x1 - 120, my + 90, 22, 46, 'wreck'], [ARENA.x1 - 200, my - 60, 46, 22, 'wreck'], [ARENA.x1 - 90, my - 140, 9, 44, 'sandbag'], [ARENA.x1 - 260, my + 160, 28, 90, 'container'], [ARENA.x1 - 150, my - 10, 22, 22, 'crates'],
  ]) add(x, y, w, h, kind);
  ARENA.cover = C.map(([x, y, w, h, kind]) => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2, x, y, kind, tall: kind === 'container' || kind === 'crates', h: { container: 26, crates: 17, barrier: 9, sandbag: 8, wreck: 12 }[kind] }));
}
// where a beaten crowd falls back to when the army and the police come (6i-brawl.js): the corners
// and the middle of each side, and a little way out into the fields north and south
ARENA.rally = [[-2100, 2960], [-880, 2960], [-2100, 4160], [-880, 4160], [-2110, 3560], [-870, 3560], [-1490, 2700], [-1490, 4420]].map(([x, y]) => ({ x, y }));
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
  for (const c of A.cover) addSolid(c.x0, c.y0, c.x1, c.y1, c.tall);
  // a few oil drums
  A.drums = [];
  for (const q of A.corners) A.drums.push({ x: q.x + q.sx * 40, y: q.y + q.sy * 290 }, { x: q.x + q.sx * 52, y: q.y + q.sy * 304 });
  A.drums.push({ x: A.cx - 20, y: A.cy - 260 }, { x: A.cx + 300, y: A.cy + 120 }, { x: A.cx - 310, y: A.cy - 120 });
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
/* Gia Lâm: the plain is the real ground of Gia Lâm (Hà Nội), from 1a-gialam.js (tools/make-gialam.py):
   the Đuống river winding across the north, its banks and dykes. Negative = river (water shows below
   -7), positive = dyke. The river keeps its depth under the roads (they cross on bridges, LBRIDGES);
   the dykes open where a road goes through. */
GLAM.h = Int8Array.from(atob(GLAM.b64), ch => ch.charCodeAt(0) << 24 >> 24); GLAM.b64 = null;
function glamH(x, y) {
  const G = GLAM;
  if (x < G.x0 - 200 || x > G.x1 + 20 || y < G.y0 || y > G.y1) return 0;
  const fx = clamp((x - G.x0) / G.s, 0, G.nx - 1), fy = (y - G.y0) / G.s, i = Math.min(G.nx - 2, Math.floor(fx)), j = Math.min(G.ny - 2, Math.floor(fy)), u = fx - i, v = fy - j;
  const at = (a, b) => G.h[a + b * G.nx];
  let h = lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
  if (x < G.x0) h *= 1 - (G.x0 - x) / 200;        // fades out into the foot of the range
  return h;
}
const GL_LO = -0.3;
// hills and mountains (0 on the plains) and the Gia Lâm river and dykes; karst peaks are separate (PEAKS)
// the disputed ground is flat too (its dirt yard lies on the ground), with a strip round it
function arenaMask(x, y) { const A = ARENA, d = Math.min(x - A.x0, A.x1 - x, y - A.y0, A.y1 - y); return d > -90 ? sstep(-90, 0, d) : 0; }
function terrainH(x, y) {
  const h = terrainH0(x, y), m = Math.max(townMask(x, y), arenaMask(x, y));
  return m > 0 && h > -6 ? h * (1 - m) : h;
}
function terrainH0(x, y) {
  const g = glamH(x, y);
  if (g < GL_LO) return g;
  return Math.max(terrainHills(x, y), g > 0 ? g * sstep(58, 120, roadDist(x, y)) : 0);
}
function terrainHills(x, y) { return x > LAND.x1 + 1 ? 0 : hillsRaw(x, y); }
// the ranges without Gia Lâm's edge (1h-island.js carries them on past it)
function hillsRaw(x, y) {
  let west = sstep(-3760, -4350, x);
  // the pass: a valley through the range, closed again behind the lookout
  if (west > 0) west *= Math.max(sstep(130, 380, Math.abs(y - LY_PASS)), sstep(-6090, -6200, x));
  // and the avenue: a wide cutting through the range to its square at the rim
  if (west > 0) west *= Math.max(sstep(150, 420, Math.abs(y - AVE_Y)), ISLAND ? 0 : sstep(AVE_X0 - 80, AVE_X0 - 150, x));   // (on the island the ring road's spur carries on west)
  // the zombie nest: a bowl and the gorge leading to it, steep rock all round
  if (west > 0) west *= sstep(0, 150, nestDist(x, y));
  const m = Math.max(west, sstep(-780, -1260, y), sstep(6480, 6960, y));
  if (m <= 0) return 0;
  // (người dùng: địa hình rìa ngoài sai nhiều; these were bare walls 700 high: now the rolling hills of the forest)
  return m * rungH(x, y) * sstep(14, 330, roadDist(x, y));
}
/* ---------- RỪNG NGUYÊN SINH (6zzd-rung.js): the ground ----------
   RUNG_SPOTS: flat clearings (c: the flat part, r: where the hills are whole again); RUNG_PK: the high tops;
   RUNG_TR: footpaths from the roads to the clearings; RUNG_GATE: the wooden gates where they start. */
const RUNG_SPOTS = [
  { k: 'ho', x: -4300, y: -2700, c: 270, r: 660, t: 'HỒ RỒNG THIÊNG' }, { k: 'cay', x: -5250, y: 5560, c: 140, r: 460, t: 'CÂY THẦN NGHÌN NĂM' },
  { k: 'den', x: -4900, y: 560, c: 120, r: 430, t: 'ĐỀN CỔ TRONG RỪNG' }, { k: 'bai', x: -2450, y: -2900, c: 230, r: 640, t: 'BÃI VOI CHÍN NGÀ' } ];
const RUNG_PK = [[-5650, -1700, 380, 900], [-2000, -4400, 460, 1050], [-5300, 7700, 340, 850], [-1500, -1900, 250, 700], [-5950, 330, 260, 640], [-3500, -4100, 300, 800], [-4300, 7000, 240, 640]];
const RUNG_TR = [
  [[LX_TQ, LY_N - 60], [-2420, -1100], [-2280, -1700], [-2440, -2300], [-2450, -2700]], [[-2650, -2950], [-3200, -3080], [-3700, -2850], [-4030, -2720]],
  [[-4420, -2430], [-4600, -1800], [-4380, -1100], [-4720, -400], [-4880, 200], [-4900, 460]], [[-4900, 680], [-4960, 1100], [-4900, AVE_Y - 70]], [[LX_NS - 60, 5640], [-4200, 5700], [-4700, 5480], [-5130, 5560]] ];
const RUNG_GATE = [[LX_TQ, LY_N - 130, -Math.PI / 2], [-4900, AVE_Y - 130, -Math.PI / 2], [LX_NS - 130, 5645, Math.PI]];
const RU_PIL = [[-62, 34, 26, 0], [62, 34, 22, 0], [0, 96, 30, 0], [-40, -44, 5, 44], [40, -44, 5, 44], [-78, -20, 4, 16], [78, -24, 4, 22], [-20, -70, 4, 12], [24, -72, 4, 36]];   // dx, dy, radius, height (towers: over 12)
// the forest floor: fallen leaves, moss, bare earth; ash and dead soil round the zombie mountain. c: the colour there before
function rungCol(c, x, y) {
  const w = sstep(-500, -900, x); if (w <= 0) return c; const a = vnoise(x / 95, y / 95, 631), b = vnoise(x / 330, y / 330, 632), d = vnoise(x / 34, y / 34, 633), nd = nestDist(x, y), M = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  let q = M([0.17, 0.235, 0.1], [0.27, 0.205, 0.12], sstep(0.4, 0.72, a * 0.6 + b * 0.4)); q = M(q, [0.2, 0.3, 0.1], sstep(0.55, 0.8, b) * 0.6); q = q.map(v => v * (0.86 + 0.28 * d));
  if (nd < 620) q = M(q, [0.17, 0.15, 0.13], 0.85 * (1 - sstep(180, 620, nd))); return M(c, q, w * 0.86);
}
function rungH(x, y) {
  let h = 26 + 190 * Math.pow(vnoise(x / 1500, y / 1500, 621), 1.25) + 74 * vnoise(x / 560, y / 560, 622) + 14 * vnoise(x / 170, y / 170, 623);
  for (const [px, py, ph, pr] of RUNG_PK) { const d = Math.hypot(x - px, y - py) * (0.86 + 0.28 * vnoise(x / 480, y / 480, 624)); if (d < pr) h += ph * (1 - sstep(0, pr, d)); }
  const nd = nestDist(x, y); if (nd < 760) h += 150 * sstep(0, 170, nd) * (1 - sstep(260, 760, nd));   // NÚI XÁC SỐNG: its bowl keeps a steep dark rim
  for (const s of RUNG_SPOTS) { const d = Math.hypot(x - s.x, y - s.y); if (d < s.r) h *= sstep(s.c, s.r, d); }
  return h;
}
// karst peaks standing in the rice fields
const PEAKS = [];
// (Gia Lâm is flat river land: the karst peaks that stood here are gone)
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
function landHeight(x, z) { return x > LAND.x1 || x < LAND.x0 || z < LAND.y0 || z > LAND.y1 ? (ISL_READY ? wildAt(x, z) : 0) : Math.max(terrainAt(x, z), peakH(x, z)); }
// bridges: where a mainland road runs over the river (spans along the road, a..b)
const LBRIDGES = [];
for (const r of LROADS) {
  const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0; let a = null;
  for (let d = 0; d <= len; d += 10) {
    const x = r.h ? r.x0 + d : r.x0, y = r.h ? r.y0 : r.y0 + d;
    const wet = d < len && Math.min(terrainAt(x, y), terrainAt(r.h ? x : x - r.w, r.h ? y - r.w : y), terrainAt(r.h ? x : x + r.w, r.h ? y + r.w : y)) < -3;
    if (wet && a === null) a = d;
    else if (!wet && a !== null) { const p0 = (r.h ? r.x0 : r.y0) + a - 14, p1 = (r.h ? r.x0 : r.y0) + d + 14; const L = LBRIDGES[LBRIDGES.length - 1];
      if (L && L.r === r && p0 <= L.b + 30) L.b = p1; else LBRIDGES.push({ r, a: p0, b: p1 });
      a = null; }
  }
}
// railing runs on each side of a bridge, broken where another road joins
for (const B of LBRIDGES) {
  const r = B.r; B.rails = [];
  for (const sd of [-1, 1]) {
    let a = null; const o = sd * (r.w + 2);
    for (let d = B.a; d <= B.b + 5; d += 5) {
      const x = r.h ? d : r.x0 + o, y = r.h ? r.y0 + o : d;
      const ok = d <= B.b && !LROADS.some(q => q !== r && x > q.x0 - q.w - 3 && x < q.x1 + q.w + 3 && y > q.y0 - q.w - 3 && y < q.y1 + q.w + 3);
      if (ok && a === null) a = d; else if (!ok && a !== null) { if (d - a > 8) B.rails.push({ sd, a, b: Math.min(d, B.b) }); a = null; }
    }
  }
}

// not flat ground here (hill, mountain, river bank or dyke) within r
function offFlat(x, y, r) {
  for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (Math.abs(terrainAt(x + dx, y + dy)) > 0.5) return true;
  return false;
}
/* ---------- villages ---------- */
const LHOUSES = [];
function village(x0, y0, x1, y1, n) {
  for (let tries = 0, made = 0; made < n && tries < n * 30; tries++) {
    const w = lr(46, 72), d = lr(38, 54), x = lr(x0, x1), y = lr(y0, y1);
    const b = { x0: x - w / 2, y0: y - d / 2, x1: x + w / 2, y1: y + d / 2 };
    if (roadDist(x, y) < Math.max(w, d) / 2 + 26 || offFlat(x, y, Math.max(w, d) / 2 + 20) || peakH(x, y) > 0) continue;
    if (LHOUSES.some(o => b.x0 < o.x1 + 30 && b.x1 > o.x0 - 30 && b.y0 < o.y1 + 30 && b.y1 > o.y0 - 30)) continue;
    b.h = lr(24, 32); b.wall = lpick(['#efe6d2', '#e7cf8c', '#dfe2d6', '#e9d7b8', '#d7c5a3']); b.roof = lpick(['#a9472f', '#b5533c', '#8c3b2c', '#6b5443']);
    LHOUSES.push(b); addSolid(b.x0, b.y0, b.x1, b.y1); made++;
  }
}
village(-2900, CAUSE[0] - 380, -2300, CAUSE[0] + 380, 8);
// more people in Gia Lâm (the user asked): villages along the new roads
village(-3400, LY_MID - 330, -2500, LY_MID + 330, 14);
village(-2250, LY_MID - 330, -1450, LY_MID + 330, 14);
village(-3400, LY_N + 60, -1450, LY_N + 360, 12);
village(-2250, CAUSE[0] + 60, -1450, AVE_Y + 230, 10);
village(-3400, AVE_Y + 60, -2500, 1990, 8);
// a town building that stands in a widened street: its street side is cut back, or it moves back, or it goes
let TBLD_GONE = 0;
function boxesHit(a, b, m) {
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [c, s] of [[a.c, a.s], [-a.s, a.c], [b.c, b.s], [-b.s, b.c]]) {
    const ra = Math.abs(a.c * c + a.s * s) * a.hx + Math.abs(-a.s * c + a.c * s) * a.hy, rb = Math.abs(b.c * c + b.s * s) * b.hx + Math.abs(-b.s * c + b.c * s) * b.hy;
    if (Math.abs(dx * c + dy * s) > ra + rb + m) return false;
  }
  return true;
}
function clearStreet(b) {
  const hit = () => {   // the worst overlap with a main street or mainland road: [how much, away x, away y]
    let w = 0, nx = 0, ny = 0;
    const seg = (ax, ay, bx, by, hw) => {
      const sx = bx - ax, sy = by - ay, l2 = sx * sx + sy * sy || 1, t = clamp(((b.x - ax) * sx + (b.y - ay) * sy) / l2, 0, 1);
      let dx = b.x - ax - sx * t, dy = b.y - ay - sy * t, d = Math.hypot(dx, dy); if (d < 0.5) { dx = -sy; dy = sx; d = Math.hypot(dx, dy); w = Math.max(w, 99); nx = dx / d; ny = dy / d; return; }
      dx /= d; dy /= d; const o = hw + 9 + Math.abs(dx * b.c + dy * b.s) * b.hx + Math.abs(-dx * b.s + dy * b.c) * b.hy - d; if (o > w) { w = o; nx = dx; ny = dy; }
    };
    for (const sg of townSegs(b.x, b.y, 130)) if (sg.r.traffic) seg(sg.ax, sg.ay, sg.bx, sg.by, sg.w);
    for (const r of LROADS) if (b.x > r.x0 - 150 && b.x < r.x1 + 150 && b.y > r.y0 - 150 && b.y < r.y1 + 150) seg(r.x0, r.y0, r.x1, r.y1, r.w);
    return [w, nx, ny];
  };
  for (let k = 0; k < 4; k++) {
    const [w, nx, ny] = hit(); if (w < 0.5) return true;
    const u = nx * b.c + ny * b.s, v = -nx * b.s + ny * b.c, alongU = Math.abs(u) > Math.abs(v), h = alongU ? b.hx : b.hy, cut = w / Math.max(Math.abs(u), Math.abs(v));
    if (h * 2 - cut >= 18) {   // cut the street side back
      const s = Math.sign(alongU ? u : v); if (alongU) { b.hx -= cut / 2; b.x += s * b.c * cut / 2; b.y += s * b.s * cut / 2; } else { b.hy -= cut / 2; b.x += -s * b.s * cut / 2; b.y += s * b.c * cut / 2; }
      continue;
    }
    if (w > 70) break;
    b.x += nx * w; b.y += ny * w;
    if (TBLD.some(o => Math.abs(o.x - b.x) < 120 && Math.abs(o.y - b.y) < 120 && boxesHit(o, b, 1))) break;
  }
  if (hit()[0] < 0.5) return true;
  TBLD_GONE++; return false;
}
// the towns' buildings: turned boxes, each with its side facing the nearest street (b.front: 0 +u, 1 -u, 2 +v, 3 -v)
for (const T of TOWNS) {
  const B = T.bld;
  for (let i = 0; i < B.length; i += 7) {
    const st = B[i + 6], fl = B[i + 5], b = { x: B[i], y: B[i + 1], hx: B[i + 2] / 10, hy: B[i + 3] / 10, a: B[i + 4] / 1000, fl, col: st & 15, roof: (st >> 4) & 3, chim: (st >> 6) & 1, town: T };
    b.h = 21 + (fl - 1) * 13 + (hash3(b.x, b.y, 17) % 4); b.c = Math.cos(b.a); b.s = Math.sin(b.a);
    let best = 1e9, px = 0, py = 0;
    for (const sg of townSegs(b.x, b.y, 90)) {
      const sx = sg.bx - sg.ax, sy = sg.by - sg.ay, l2 = sx * sx + sy * sy || 1, t = clamp(((b.x - sg.ax) * sx + (b.y - sg.ay) * sy) / l2, 0, 1);
      const qx = sg.ax + sx * t, qy = sg.ay + sy * t, d = dist(b.x, b.y, qx, qy) - sg.w; if (d < best) { best = d; px = qx; py = qy; }
    }
    const lu = (px - b.x) * b.c + (py - b.y) * b.s, lv = -(px - b.x) * b.s + (py - b.y) * b.c;
    b.front = Math.abs(lu) / b.hx > Math.abs(lv) / b.hy ? (lu > 0 ? 0 : 1) : (lv > 0 ? 2 : 3);
    b.street = best < 30;
    if (!clearStreet(b)) continue;
    TBLD.push(b); addSolidOB(b.x, b.y, b.hx, b.hy, b.a);
  }
}
// lookout pavilion at the end of the pass
const PAVILION = { x: -5990, y: LY_PASS, s: 34 };
for (const sx of [-1, 1]) for (const sy of [-1, 1]) addCirc(PAVILION.x + sx * PAVILION.s, PAVILION.y + sy * PAVILION.s, 3, 'post');

/* ---------- rice fields ---------- */
// crop and soil types: flooded, young/green/ripe rice, vegetable plots, and small orchards
const PADDY_COL = { green: '#5f9a3c', young: '#86b54e', ripe: '#c9ad4a', flood: '#6f9790', vegetables: '#668d43', orchard: '#527b45' };
const PADDIES = [];
for (let y = LAND.y0 + 400; y < LAND.y1 - 400; y += 128) {
  for (let x = -3520; x < LAND.x1 - 40; x += 176) {
    const cx = x + 88, cy = y + 64;
    if (roadDist(cx, cy) < 104 || offFlat(cx, cy, 110) || Math.abs(terrainH(x, y)) > 0.5 || Math.abs(terrainH(x + 176, y + 128)) > 0.5) continue;
    if (PEAKS.some(p => dist(cx, cy, p.x, p.y) < p.r + 110)) continue;
    if (LHOUSES.some(o => cx > o.x0 - 120 && cx < o.x1 + 120 && cy > o.y0 - 100 && cy < o.y1 + 100)) continue;
    if (inBase(cx, cy, 110) || inPHQ(cx, cy, 110) || arenaGround(x + 4, y + 4, x + 172, y + 124, 20) || townIn(cx, cy, 100)) continue;
    const n = vnoise(cx / 760, cy / 760, 77), type = (hash3(cx | 0, cy | 0, 31) % 1000) / 1000;
    const k = type < 0.16 ? 'vegetables' : type < 0.28 ? 'orchard' : type < 0.4 ? 'ripe' : n < 0.3 ? 'flood' : n < 0.5 ? 'young' : n < 0.72 ? 'green' : 'ripe';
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
for (const f of PADDIES) if (f.k === 'orchard') for (const [dx, dy] of [[42, 34], [126, 34], [42, 88], [126, 88]]) {
  const x = f.x0 + dx, y = f.y0 + dy;
  if (!solidAt(x, y) && !circAt(x, y, 10)) landTree(x, y, 12);
}
for (const b of LHOUSES) for (let k = 0; k < 2; k++) {
  const a = lr(0, TAU), x = (b.x0 + b.x1) / 2 + Math.cos(a) * lr(60, 90), y = (b.y0 + b.y1) / 2 + Math.sin(a) * lr(55, 80);
  if (roadDist(x, y) > 14 && !solidAt(x, y) && !circAt(x, y, 12) && !offFlat(x, y, 16)) landTree(x, y, lr(18, 26));
}
for (const r of LROADS) {
  if (r.kind === 'pass') continue;
  const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0;
  for (let s = 60; s < len - 60; s += lr(120, 260)) for (const side of [-1, 1]) {
    if (lrand() < 0.45) continue;
    const x = r.h ? r.x0 + s : r.x0 + side * (r.w + 26), y = r.h ? r.y0 + side * (r.w + 26) : r.y0 + s;
    if (x > LAND.x1 - 40 || offFlat(x, y, 24) || solidAt(x, y) || circAt(x, y, 20) || roadDist(x, y) < 14 || inBase(x, y, 40) || inPHQ(x, y, 40) || arenaGround(x, y, x, y, 30) || townIn(x, y, 20)) continue;
    landTree(x, y, lr(17, 25));
  }
}
// street trees along the towns' main streets (own random stream: the rest of the mainland stays as it was)
{
  const tr = mulberry32(5170), bends = [];
  // no trees at the bends and forks of the main streets: turning cars cut the corner there
  for (const r of TROADS) if (r.traffic) for (let i = 0; i < r.p.length; i += 2) {
    const end = i === 0 || i + 2 >= r.p.length;
    if (end) { bends.push(r.p[i], r.p[i + 1]); continue; }
    const a0 = Math.atan2(r.p[i + 1] - r.p[i - 1], r.p[i] - r.p[i - 2]), a1 = Math.atan2(r.p[i + 3] - r.p[i + 1], r.p[i + 2] - r.p[i]);
    if (Math.abs(wrapAng(a1 - a0)) > 0.35) bends.push(r.p[i], r.p[i + 1]);
  }
  const nearBend = (x, y) => { for (let k = 0; k < bends.length; k += 2) if (Math.abs(bends[k] - x) < 75 && Math.abs(bends[k + 1] - y) < 75) return true; return false; };
  for (const r of TROADS) {
    if (!r.traffic) continue;
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const ax = r.p[i], ay = r.p[i + 1], bx = r.p[i + 2], by = r.p[i + 3], L = dist(ax, ay, bx, by), ux = (bx - ax) / L, uy = (by - ay) / L;
      for (let d = 30; d < L - 30; d += 70 + tr() * 60) for (const side of [-1, 1]) {
        if (tr() < 0.5) continue;
        const x = ax + ux * d - uy * side * (r.w + 11), y = ay + uy * d + ux * side * (r.w + 11);
        if (solidAt(x, y) || circAt(x, y, 16) || roadDist(x, y) < 10 || !townIn(x, y, -10) || nearBend(x, y)) continue;
        const t = { x, y, r: 14 + tr() * 6, z: 40 + tr() * 18, blobs: [] }, n = 3 + Math.floor(tr() * 2);
        for (let k = 0; k < n; k++) { const a = tr() * TAU, dd = tr() * t.r * 0.4; t.blobs.push({ dx: Math.cos(a) * dd, dy: Math.sin(a) * dd, r: t.r * (0.55 + tr() * 0.25), c: GREENS[Math.floor(tr() * GREENS.length)] }); }
        t.s = CAMH / (CAMH - t.z); trees.push(t); addCirc(x, y, 4, 'tree');
      }
    }
  }
}
// lamps over the sea bridges and through the villages; the pass is dark
for (const c of SEA_ROWS) for (let x = -SHORE - 60, k = 0; x > LAND.x1 - 40; x -= 150, k++) {
  const side = k % 2 ? 1 : -1, y = c + side * (GW + 5);
  lamps.push({ x, y, a: side > 0 ? -Math.PI / 2 : Math.PI / 2 }); lights.push({ x, y: c, r: 140 });
}
// lamps all along the avenue across Gia Lâm and up the cutting (not at the crossings, not over the river)
for (let x = LAND.x1 - 160, k = 0; x > AVE_X0 + 60; x -= 170, k++) {
  const side = k % 2 ? 1 : -1, y = AVE_Y + side * (GW + 5);
  if (LROADS.some(q => !q.h && Math.abs(x - q.x0) < q.w + 30 && AVE_Y > q.y0 - 5 && AVE_Y < q.y1 + 5)) continue;
  if (solidAt(x, y) || circAt(x, y, 6) || terrainAt(x, y) < -3 || inBikeLot(x, y, 20)) continue;
  lamps.push({ x, y, a: side > 0 ? -Math.PI / 2 : Math.PI / 2 }); lights.push({ x, y: AVE_Y + side * 10, r: 150 });
}
// street lamps along the towns' main streets
for (const r of TROADS) {
  if (!r.traffic) continue;
  for (let i = 0, next = 60, acc = 0, side = 1; i + 3 < r.p.length; i += 2) {
    const ax = r.p[i], ay = r.p[i + 1], bx = r.p[i + 2], by = r.p[i + 3], L = dist(ax, ay, bx, by), ux = (bx - ax) / L, uy = (by - ay) / L;
    for (; next < acc + L; next += 150) {
      side = -side;
      const d = next - acc, x = ax + ux * d - uy * side * (r.w + 3), y = ay + uy * d + ux * side * (r.w + 3);
      if (!solidAt(x, y) && !circAt(x, y, 4) && townIn(x, y, -5) && roadDist(x, y) > -1) { lamps.push({ x, y, a: Math.atan2(-ux * side, uy * side) }); lights.push({ x: x + uy * side * r.w * 0.6, y: y - ux * side * r.w * 0.6, r: 135, warm: true }); }
    }
    acc += L;
  }
}
// floodlights in the army base
for (const [x, y, a] of [[BASE.x0 + 70, BASE.y0 + 140, 0], [BASE.x1 - 70, BASE.y0 + 330, Math.PI], [BASE.x0 + 70, BASE.y1 - 120, 0], [BASE.x1 - 70, BASE.y1 - 90, Math.PI]]) { lamps.push({ x, y, a }); lights.push({ x: x + Math.cos(a) * 50, y, r: 190 }); }
// floodlights round the yard: the corners and the middle of the long sides
for (const [x, y, a] of [[ARENA.x0 + 12, ARENA.y0 + 12, Math.PI / 4], [ARENA.x1 - 12, ARENA.y0 + 12, Math.PI * 3 / 4], [ARENA.x0 + 12, ARENA.y1 - 12, -Math.PI / 4], [ARENA.x1 - 12, ARENA.y1 - 12, -Math.PI * 3 / 4],
  [ARENA.x0 + 12, ARENA.cy, 0], [ARENA.x1 - 12, ARENA.cy, Math.PI], [ARENA.cx, ARENA.y0 + 12, Math.PI / 2], [ARENA.cx, ARENA.y1 - 12, -Math.PI / 2]]) { lamps.push({ x, y, a }); lights.push({ x: x + Math.cos(a) * 70, y: y + Math.sin(a) * 70, r: 230 }); }
for (const [x, y, a] of [[PHQ.x0 + 14, PHQ.y1 - 40, 0], [PHQ.x1 - 14, PHQ.y1 - 40, Math.PI]]) { lamps.push({ x, y, a }); lights.push({ x: x + Math.cos(a) * 50, y, r: 180 }); }
for (const [x, y] of [[LOOKOUT.x1 - 10, LOOKOUT.y0 + 8], [LOOKOUT.x1 - 10, LOOKOUT.y1 - 8]]) { lamps.push({ x, y, a: Math.PI }); lights.push({ x: x - 40, y, r: 150, warm: true }); }

// Hạ đèo sau khi tạo làng để giữ nguyên tọa độ nhà và các ô lưu.
if (ISLAND) for (let j = 0; j < LG.ny; j++) for (let i = 0; i < LG.nx; i++) {
  const k = i + j * LG.nx;
  if (LG.h[k] > 0) LG.h[k] *= lmSlope(LAND.x0 + i * LG.s, LAND.y0 + j * LG.s);
}

/* ---------- collision: hills, mountains and peaks are walls ---------- */
{
  const S = 40;
  for (let y = LAND.y0; y < LAND.y1; y += S) {
    let run = null;
    for (let x = LAND.x0; x <= LAND.x1; x += S) {
      const solid = x < LAND.x1 && terrainAt(x + S / 2, y + S / 2) > 4 && roadDist(x + S / 2, y + S / 2) > 21;
      if (solid && run === null) run = x;
      else if (!solid && run !== null) { addHill(run, y, x, y + S); run = null; }
    }
  }
  // the river: solid water in 20-unit cells, kept off the roads (they cross on bridges)
  const W = 20, G = GLAM;
  for (let y = G.y0; y < G.y1; y += W) {
    let run = null;
    for (let x = G.x0 - 200; x <= G.x1 + 20; x += W) {
      const wet = x < G.x1 + 20 && terrainAt(x + W / 2, y + W / 2) < -5 && roadDist(x + W / 2, y + W / 2) > 12;
      if (wet && run === null) run = x;
      else if (!wet && run !== null) { addSolid(run, y, x, y + W, false); run = null; }
    }
  }
  for (const B of LBRIDGES) for (const R of B.rails) {
    const r = B.r, o = R.sd * (r.w + 2);
    if (r.h) addSolid(R.a, r.y0 + o - 1.5, R.b, r.y0 + o + 1.5, false); else addSolid(r.x0 + o - 1.5, R.a, r.x0 + o + 1.5, R.b, false);
  }
  for (const p of PEAKS) { addCirc(p.x, p.y, p.r * 0.92, 'rock'); }
  // the cave's rock hump, the fire bowls and the burnt truck in the zombie nest
  addCirc(NEST.cave.x, NEST.cave.y + 52, 60, 'rock'); addCirc(NEST.cave.x - 46, NEST.cave.y + 40, 36, 'rock'); addCirc(NEST.cave.x + 48, NEST.cave.y + 44, 38, 'rock');
  for (const f of NEST_FIRES) addCirc(f.x, f.y, 6, 'post');
  addSolid(NEST.x + 94, NEST.y - NEST.r + 59, NEST.x + 156, NEST.y - NEST.r + 81);
}
// labels for the big map (the river's name goes on its deepest point in the middle of the plain)
const GL_RIVER_LABEL = (() => { let best = { x: -2100, y: 600, h: 0 }; for (let y = GLAM.y0; y < GLAM.y1; y += 40) for (let x = -2600; x < -1600; x += 40) { const h = terrainAt(x, y); if (h < best.h) best = { x, y, h }; } return best; })();
const LAND_LABELS = [
  { x: -1150, y: 2650, t: 'GIA LÂM' }, { x: GL_RIVER_LABEL.x, y: GL_RIVER_LABEL.y, t: 'SÔNG ĐUỐNG', water: true }, { x: -400, y: 3050, t: 'SÔNG HỒNG', water: true }, { x: -5000, y: 1500, t: 'DÃY NÚI' }, { x: -5000, y: LY_PASS - 260, t: 'ĐÈO MÂY' },
  { x: -2600, y: 1150, t: 'LÀNG QUÊ' }, { x: -5200, y: 2250, t: 'ĐƯỜNG ĐÈO LÊN ĐỈNH' },
  { x: BASE.cx, y: BASE.y0 - 70, t: 'CĂN CỨ QUÂN ĐỘI' }, { x: NEST.x, y: NEST.y - NEST.r - 60, t: 'NÚI XÁC SỐNG', zom: true }, { x: PHQ.cx, y: PHQ.y0 - 60, t: 'TRỤ SỞ CÔNG AN' }, { x: ARENA.cx, y: ARENA.y0 - 70, t: 'BÃI TRANH CHẤP' }, { x: -2300, y: -1050, t: 'ĐỒI BẮC' }, { x: -2300, y: 6900, t: 'ĐỒI NAM' }, { x: -400, y: CAUSE[0] - 110, t: 'CẦU SÔNG HỒNG', water: true }, { x: -400, y: CAUSE[1] + 110, t: 'CẦU SÔNG HỒNG', water: true },
  { x: -400, y: AVE_Y + 110, t: 'CẦU ĐẠI LỘ', water: true }, { x: -2900, y: AVE_Y - 70, t: 'ĐẠI LỘ ĐÔNG TÂY', ave: true }, { x: -5000, y: AVE_Y - 70, t: 'ĐẠI LỘ ĐÔNG TÂY', ave: true },
  { x: (AVE_END.x0 + AVE_END.x1) / 2, y: AVE_END.y0 - 50, t: 'ĐẦU ĐẠI LỘ' }, { x: BIKE_LOT.cx, y: BIKE_LOT.y1 + 40, t: 'BÃI XE TRẺ TRÂU' },
];
// the towns: their names, then (zoomed in) landmarks from the real map (the street names are left out:
// the user asked for a tidier map)
for (const T of TOWNS) {
  LAND_LABELS.push({ x: T.cx, y: T.box[1] - 50, t: T.label, town: true });
  for (const l of T.labels) if (!l.street) LAND_LABELS.push({ x: l.x, y: l.y, t: l.t, poi: true, minZ: 1.6 });
}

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
  const HN = add(LX_NS, LY_N), EN = add(LX_E, LY_N), HS = add(LX_NS, LY_S);
  const row = CAUSE.map(c => ({ city: nearestNode(0, c), E: add(LX_E, c), H: add(LX_NS, c) }));
  const HP = add(LX_NS, LY_PASS);
  let ridgeFrom = HP, PJ = -1;
  for (const [x, y] of RIDGE_ROUTE.slice(1)) {
    const ridgeTo = add(x, y); link(ridgeFrom, ridgeTo);
    const e = edges[edges.length - 1]; e.ridge = true; e.noTraffic = true;
    if (PJ < 0) PJ = ridgeTo;
    ridgeFrom = ridgeTo;
  }
  link(PJ, add(-5880, LY_PASS)); edges[edges.length - 1].noTraffic = true;   // the pass itself, on to the lookout
  // the dirt roads to the disputed ground (ARENA) branch off the bridge roads at J; no ordinary traffic goes down them
  const J = [add(ARENA.roadN.x, CAUSE[0]), add(ARENA.roadS.x, CAUSE[1])];
  link(row[0].city, J[0], true); link(J[0], row[0].E, true); link(row[1].city, row[1].E, true);
  // the avenue: from the city's row 4 over the river, its crossing with the arena's dirt road (AJ) first
  const AV = { city: nearestNode(0, AVE_Y), J: add(ARENA.roadN.x, AVE_Y), E: add(LX_E, AVE_Y), H: add(LX_NS, AVE_Y), W: add(AVE_X0, AVE_Y), L: add(BIKE_LOT.cx, AVE_Y) };   // L: in front of the Trẻ Trâu bike lot
  link(AV.city, AV.J, true);
  ARENA.nodes = [add(ARENA.roadN.x, ARENA.gates[0].out.y), add(ARENA.roadS.x, ARENA.gates[1].out.y)];
  for (const id of ARENA.nodes) nodes[id].noTraffic = true;
  link(J[0], AV.J); link(AV.J, ARENA.nodes[0]); link(J[1], ARENA.nodes[1]);
  for (const e of edges.slice(-3)) e.noTraffic = true;
  // the new northern roads: LY_MID across the fields, LX_TQ up from the bridge road to the hills road
  const NM = { H: add(LX_NS, LY_MID), T: add(LX_TQ, LY_MID), E: add(LX_E, LY_MID) }, TN = add(LX_TQ, LY_N);
  link(HN, TN); link(TN, EN); link(NM.H, NM.T); link(NM.T, NM.E);
  link(EN, NM.E); link(NM.E, row[0].E); link(row[0].E, AV.E);
  // where the towns' connector roads meet the bridge roads and the highway: a node on that road
  const onRow = [[], []], onHw = [];
  const at = (x, y) => { const n = LNODES.find(q => Math.abs(q.x - x) < 1 && Math.abs(q.y - y) < 1); return n ? n.id : add(x, y); };
  const onAve = [];
  for (const T of TOWNS) for (const c of T.conn) {
    const ax = c.x0, ay = c.y0, k = CAUSE.indexOf(ay), k1 = CAUSE.indexOf(c.y1);
    if (c.side === 'W') { c.anchor = at(ax, ay); onHw.push(c.anchor); }
    else if (c.side === 'N') {
      c.anchor = at(ax, ay); onRow[k].push(c.anchor);
      // a connector that crosses the avenue: a crossing there (c.mid), the connector runs through it
      if (c.x0 === c.x1 && ay < AVE_Y && c.y1 > AVE_Y) { c.mid = at(ax, AVE_Y); onAve.push(c.mid); }
      if (ax === LX_TQ && ay === CAUSE[0]) link(NM.T, c.anchor);   // LX_TQ runs on north
    }
    else { c.anchor = at(c.x1, c.y1); onRow[k1].push(c.anchor); }
  }
  // the bridge roads east to west, the highway north to south, through every node on them
  const chain = (ids, key) => { const u = [...new Set(ids)].sort((a, b) => key(nodes[a]) - key(nodes[b])); for (let i = 0; i + 1 < u.length; i++) link(u[i], u[i + 1]); };
  chain([row[0].E, ...onRow[0], row[0].H], n => -n.x);
  chain([row[1].E, J[1], ...onRow[1], row[1].H], n => -n.x);
  chain([HN, NM.H, row[0].H, AV.H, HP, row[1].H, HS, ...onHw], n => n.y);
  chain([AV.J, AV.E, ...onAve, AV.H, AV.L, AV.W], n => -n.x);
  // the towns' own streets: nodes off the grid, diagonal edges (town: true, w = half width of the road);
  // n.box is how far a car stops short of a junction (0 where the street just bends)
  for (const T of TOWNS) {
    const ids = T.nodes.map(([x, y]) => { const id = add(x, y); nodes[id].town = T; return id; });
    for (const [a, b, w] of T.edges) {
      link(ids[a], ids[b]); const e = edges[edges.length - 1]; e.town = T; e.w = w;
      for (const id of [ids[a], ids[b]]) nodes[id].tw = Math.min(nodes[id].tw || 99, w);
    }
    for (const id of ids) { const n = nodes[id]; n.box = n.nb.length > 2 ? Math.max(...n.nb.map(k => { const e = edges.find(q => (q.a === id && q.b === k) || (q.b === id && q.a === k)); return e && e.w ? e.w : RW; })) + 6 : 0; }
    for (const c of T.conn) { if (c.mid !== undefined) { link(c.anchor, c.mid); link(c.mid, ids[c.n]); } else link(c.anchor, ids[c.n]); c.node = ids[c.n]; }
    T.nodeIds = ids;
  }
  // how far short of a mainland crossing cars stop: the widest road there
  for (const n of LNODES) if (!n.town) { let w = 0; for (const r of LROADS) if (n.x > r.x0 - 2 && n.x < r.x1 + 2 && n.y > r.y0 - 2 && n.y < r.y1 + 2) w = Math.max(w, r.w); if (w) n.box = w + 6; }
  LAND_GRAPH = true;
}
function nearestLandNode(x, y, clear, ez) {
  let best = -1, bd = 1e18;
  for (const n of nodes) {
    if (!n.nb.length || (!n.xg && n.nb.every(k => !nodes[k].xg))) continue;   // off-grid nodes (mainland, east district) and the city's bridgeheads
    const d = dist2(x, y, n.x, n.y); if (d >= bd) continue;
    if (n.dz !== undefined && ez !== undefined && Math.abs(n.dz - ez) > 30 && d < 40000) continue;   // the mountain road passes over itself
    if (clear && !clearPath(x, y, n.x, n.y)) continue;
    bd = d; best = n.id;
  }
  return best >= 0 || !clear ? best : nearestLandNode(x, y, false, ez);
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
