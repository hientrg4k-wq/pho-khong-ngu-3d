/* =========================================================
   MIỀN THIÊN NHIÊN: the land across the northern sea (the user asked for more kinds of terrain and
   surroundings). Two sea bridges go up from the city's top road row and from the east district (NBR in
   1-core.js) to a ring of roads with two roads across, like the south's. Between the roads lie six
   landscapes (NB_KEYS, nBiome): mangrove swamp, bamboo forest with a waterfall, a red rock canyon,
   a pine forest round a lake, snowy mountains and a volcano with lava. Each has a lookout square by
   the road (NSPOTS) where tourists walk. Its crossroads join nodes/edges (land, xg, north), so traffic,
   police and the GPS work here too; meshes in 3j-north.js. Built in withRng, so nothing before it changes.
   ========================================================= */
const NX = [450, NBR[0], 5600, NBR[1]], NY = [-1350, -3500, -5650];
const NB_KEYS = [['swamp', 'bamboo', 'canyon'], ['pine', 'snow', 'volcano']];
const NB_NAME = { swamp: 'Đầm lầy rừng ngập mặn', bamboo: 'Rừng tre thác nước', canyon: 'Hẻm núi đá đỏ', pine: 'Rừng thông hồ nước', snow: 'Núi tuyết', volcano: 'Núi lửa' };
const NROADS = [], NNODES = [], NEDGES = [], NSPOTS = [], NORTH_REGIONS = [], NORTH_LABELS = [];
// the props of each landscape (all drawn by 3j-north.js; those that block also add a circle)
const NPOOLS = [], MANGROVES = [], REEDS = [], STILTS = [], BAMBOO = [], NROCKS = [], MESAS = [], CACTI = [], PINES = [], PEAKS_N = [], LAVA = [], LAVA_FLOWS = [];
const WATERFALL = { x: 4300, y: -2400, cliff: { x0: 4300, y0: -2950, x1: 4720, y1: -1850 }, h: 170, pool: { x: 4170, y: -2400, r: 115 } };
const NLAKE = { x: 1900, y: -4720, circ: [[1560, -4720, 330], [1900, -4720, 420], [2240, -4700, 340], [1900, -4980, 250]] };
const VOLCANO = { x: 6540, y: -4680, r: 560, h: 470, crater: 115 };
// a stone arch in the canyon (legs block), a log cabin by the lake, a lodge in the snow
const ARCH = { x: 6500, y: -1760, w: 70 }, CABIN = { x: 1560, y: -5330 }, LODGE = { x: 4860, y: -3820 };
let NORTH_READY = false;
const inNorth = (x, y, m) => { m = m || 0; return x > NORTH.x0 - m && x < NORTH.x1 + m && y > NORTH.y0 - m && y < NORTH.y1 + m; };
// which landscape (x, y) is in: the cell between the roads, the coast strips go with their neighbours
function nBiome(x, y) { return NB_KEYS[y > NY[1] ? 0 : 1][x < NX[1] ? 0 : x < NX[2] ? 1 : 2]; }
function nroad(x0, y0, x1, y1, w, kind) { NROADS.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), w, kind, h: y0 === y1 }); }
// distance to the nearest road edge or lookout square (negative on it)
function northRoadDist(x, y) {
  let d = 1e9;
  for (const r of NROADS) {
    const dx = Math.max(r.x0 - r.w - x, 0, x - r.x1 - r.w), dy = Math.max(r.y0 - r.w - y, 0, y - r.y1 - r.w);
    d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -Math.min(x - (r.x0 - r.w), r.x1 + r.w - x, y - (r.y0 - r.w), r.y1 + r.w - y));
  }
  for (const S of NSPOTS) for (const p of S.lot ? [S.plaza, S.lot] : [S.plaza]) { const dx = Math.max(p.x0 - x, 0, x - p.x1), dy = Math.max(p.y0 - y, 0, y - p.y1); d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -1); }
  return d;
}
// how cold or hot it is here, for tempNow (6r-seasons.js): snow −18 °C, by the volcano +9
function northTempAdj(x, y) {
  if (!NORTH_READY || !inNorth(x, y, 200)) return 0;
  const b = nBiome(x, y);
  return b === 'snow' ? -18 : b === 'pine' ? -6 : b === 'volcano' ? Math.round(9 * clamp(1 - (dist(x, y, VOLCANO.x, VOLCANO.y) - VOLCANO.r) / 1200, 0, 1)) : b === 'canyon' ? 5 : 0;
}
// how much of the snow mountains the camera is in (0–1, fades over 250 at the edges): snowfall, cold
function snowK(x, y) {
  if (!NORTH_READY) return 0;
  const ex = Math.min(x - NX[1], NX[2] - x, NY[1] - y, y - (NORTH.y0 - 100));
  return clamp((ex + 250) / 400, 0, 1);
}

/* ---------- the lookout squares ---------- */
{
  const R = RW;
  const sqH = (cx, y, dir, w, d) => dir > 0 ? { x0: cx - w / 2, y0: y + R, x1: cx + w / 2, y1: y + R + d } : { x0: cx - w / 2, y0: y - R - d, x1: cx + w / 2, y1: y - R };
  const sqV = (x, cy, dir, w, d) => dir > 0 ? { x0: x + R, y0: cy - w / 2, x1: x + R + d, y1: cy + w / 2 } : { x0: x - R - d, y0: cy - w / 2, x1: x - R, y1: cy + w / 2 };
  const add = (key, name, x, y, plaza, face, info) => NSPOTS.push({ key, name, x, y, plaza, face, info, cx: (plaza.x0 + plaza.x1) / 2, cy: (plaza.y0 + plaza.y1) / 2 });
  add('swamp', 'RỪNG NGẬP MẶN', 1700, -2350, sqH(1700, NY[0], -1, 240, 150), 'S', 'đầm lầy, rừng đước rễ chống, nhà sàn, lau sậy');
  add('bamboo', 'THÁC NƯỚC RỪNG TRE', WATERFALL.x, WATERFALL.y, sqV(NX[1], -2400, 1, 240, 150), 'W', 'rừng tre xanh, thác nước đổ từ vách đá xuống hồ');
  add('canyon', 'HẺM NÚI ĐÁ ĐỎ', 6500, -2500, sqH(6500, NY[0], -1, 240, 150), 'S', 'núi đá đỏ đỉnh bằng, vòm đá, xương rồng, cát đỏ');
  add('pine', 'HỒ RỪNG THÔNG', NLAKE.x, NLAKE.y, sqH(NLAKE.x, NY[2], 1, 260, 150), 'N', 'hồ nước giữa rừng thông, cầu gỗ, nhà gỗ');
  add('snow', 'NÚI TUYẾT', 4560, -4700, sqH(4560, NY[1], -1, 240, 150), 'S', 'đỉnh núi phủ tuyết, thông tuyết, tuyết rơi, đường trơn');
  add('volcano', 'NÚI LỬA', VOLCANO.x, VOLCANO.y, sqH(VOLCANO.x, NY[1], -1, 260, 150), 'S', 'miệng núi lửa đỏ rực, dòng dung nham, đồng đá đen, khói');
  // a car park beside each lookout (lotBeside in 1d-south.js): clear of the roads, the cliff, the lake, the volcano and the huts
  const okN = (x, y) => x > NORTH.x0 + 40 && x < NORTH.x1 - 40 && y > NORTH.y0 + 40 && y < NORTH.y1 - 40 && northRoadDist(x, y) > 2 && !solidAt(x, y) && !circAt(x, y, 4)
    && !inRect(WATERFALL.cliff, x, y, 40) && dist(x, y, WATERFALL.pool.x, WATERFALL.pool.y) > WATERFALL.pool.r + 30 && !NLAKE.circ.some(c => dist(x, y, c[0], c[1]) < c[2] + 30)
    && dist(x, y, VOLCANO.x, VOLCANO.y) > VOLCANO.r + 40 && dist(x, y, ARCH.x, ARCH.y) > 160 && dist(x, y, CABIN.x, CABIN.y) > 120 && dist(x, y, LODGE.x, LODGE.y) > 140
    && !NSPOTS.some(T => T.lot && inRect(T.lot, x, y, 14));
  for (const S of NSPOTS) S.lot = lotBeside(S.plaza, S.face !== 'W', okN, S.face !== 'W' ? (x, y) => Math.min(...NY.map(v => Math.abs(y - v))) : (x, y) => Math.min(...NX.map(v => Math.abs(x - v))));
}

withRng(9177, () => {
  const bw = RW + 10, R = (a, b) => sr(a, b);
  // roads: the coast ring, the two cross roads, the two bridges
  for (const y of NY) nroad(NX[0], y, NX[3], y, RW, y === NY[1] ? 'mid' : 'coast');
  for (const x of NX) nroad(x, NY[0], x, NY[2], RW, x === NX[0] || x === NX[3] ? 'coast' : 'mid');
  nroad(NBR[0], NY[0], NBR[0], 0, RW, 'bridge'); nroad(NBR[1], NY[0], NBR[1], EAST.y0, RW, 'bridge');

  // the crossroads, joined to the city's top row and the east district's
  const add = (x, y) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, land: true, xg: true, north: true }; nodes.push(n); NNODES.push(n); return n; };
  const link = (A, B, bridge) => {
    A.nb.push(B.id); B.nb.push(A.id);
    const e = { a: A.x + A.y <= B.x + B.y ? A.id : B.id, b: A.x + A.y <= B.x + B.y ? B.id : A.id, h: A.y === B.y, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: !!bridge, land: true, north: true };
    edges.push(e); NEDGES.push(e);
  };
  const GR = NY.map(y => NX.map(x => add(x, y)));
  for (let r = 0; r < NY.length; r++) for (let c = 0; c + 1 < NX.length; c++) link(GR[r][c], GR[r][c + 1]);
  for (let c = 0; c < NX.length; c++) for (let r = 0; r + 1 < NY.length; r++) link(GR[r][c], GR[r + 1][c]);
  const city = nodes[NBR[0] / CELL], east = ENODES.find(n => n.x === NBR[1] && n.y === EAST.y0);
  link(city, GR[0][1], true); link(east, GR[0][3], true);
  for (const n of NNODES) lights.push({ x: n.x, y: n.y, r: 190 });
  for (const n of NNODES) if (n.nb.length >= 3) {
    n.lit = true;
    for (const k of n.nb) { const o = nodes[k], tx = Math.sign(n.x - o.x), ty = Math.sign(n.y - o.y), rx = -ty, ry = tx; signals.push({ x: n.x - tx * (RW + 10) + rx * (RW + 8), y: n.y - ty * (RW + 10) + ry * (RW + 8), node: n, axis: ty === 0 ? 'h' : 'v', a: Math.atan2(ty, tx) }); }
  }

  // tourists walk round each lookout square
  for (const S of NSPOTS) {
    const p = S.plaza, L = { x0: p.x0 + 14, y0: p.y0 + 14, x1: p.x1 - 14, y1: p.y1 - 14 };
    const r = { type: 'tour', loop: L, in: { x0: L.x0 + 10, y0: L.y0 + 10, x1: L.x1 - 10, y1: L.y1 - 10 }, cx: S.cx, cy: S.cy, sight: S, north: true };
    NORTH_REGIONS.push(r); landRegions.push(r);
    for (const [x, y] of [[p.x0 + 6, p.y0 + 6], [p.x1 - 6, p.y0 + 6], [p.x0 + 6, p.y1 - 6], [p.x1 - 6, p.y1 - 6]]) lamps.push({ x, y });
    lights.push({ x: S.cx, y: S.cy, r: 220 });
  }

  // the big shapes first (they block), then the small things kept clear of them and of the roads
  const clearOf = (x, y, pad) => northRoadDist(x, y) > pad && !solidAt(x, y) && !circAt(x, y, pad * 0.4);
  // bamboo: the cliff the waterfall comes over, and its pool
  { const C = WATERFALL.cliff; addSolid(C.x0, C.y0, C.x1, C.y1); addCirc(WATERFALL.pool.x, WATERFALL.pool.y, WATERFALL.pool.r, 'rock'); }
  // pine: the lake
  for (const [x, y, r] of NLAKE.circ) addCirc(x, y, r, 'rock');
  // volcano: the cone
  addCirc(VOLCANO.x, VOLCANO.y, VOLCANO.r * 0.92, 'rock');
  addCirc(ARCH.x - ARCH.w, ARCH.y, 20, 'rock'); addCirc(ARCH.x + ARCH.w, ARCH.y, 20, 'rock');
  addSolid(CABIN.x - 30, CABIN.y - 22, CABIN.x + 30, CABIN.y + 22); addSolid(LODGE.x - 50, LODGE.y - 30, LODGE.x + 50, LODGE.y + 30);
  // canyon: flat-topped red rocks (mesas and buttes), a narrow gap between two big ones for the track
  const cell = (c, r) => ({ x0: NX[c] + bw + 40, x1: NX[c + 1] - bw - 40, y0: NY[r + 1] + bw + 40, y1: NY[r] - bw - 40 });
  { const B = cell(2, 0);
    for (let t = 0; t < 400 && MESAS.length < 13; t++) {
      const r = R(70, 230) * (srand() < 0.2 ? 1.3 : 1), x = R(B.x0 + r, B.x1 - r), y = R(B.y0 + r, B.y1 - r), h = R(70, 190) + r * 0.25;
      if (!clearOf(x, y, r + 60) || MESAS.some(m => dist(m.x, m.y, x, y) < m.r + r + 90)) continue;
      MESAS.push({ x, y, r, h, s: Math.floor(srand() * 1e6) }); addCirc(x, y, r * 0.96, 'rock');
    }
    for (let t = 0; t < 300 && CACTI.length < 40; t++) { const x = R(B.x0, B.x1), y = R(B.y0, B.y1); if (clearOf(x, y, 30)) { CACTI.push({ x, y, h: R(18, 34), a: srand() * TAU }); addCirc(x, y, 3, 'post'); } }
    for (let t = 0; t < 200 && NROCKS.length < 30; t++) { const x = R(B.x0, B.x1), y = R(B.y0, B.y1), r = R(8, 22); if (clearOf(x, y, r + 20)) { NROCKS.push({ x, y, r, c: 'red' }); addCirc(x, y, r * 0.8, 'rock'); } }
  }
  // snow: mountains, white on top
  { const B = cell(1, 1);
    for (let t = 0; t < 400 && PEAKS_N.length < 6; t++) {
      const r = R(220, 380), x = R(B.x0 + r * 0.7, B.x1 - r * 0.7), y = R(B.y0 + r * 0.7, B.y1 - r * 0.9), h = r * R(1.1, 1.5);
      if (!clearOf(x, y, r + 60) || PEAKS_N.some(m => dist(m.x, m.y, x, y) < (m.r + r) * 0.8)) continue;
      PEAKS_N.push({ x, y, r, h, s: Math.floor(srand() * 1e6) }); addCirc(x, y, r * 0.9, 'rock');
    }
  }
  // volcano: a field of black rock round the cone with pools of lava, and glowing rivers down its side
  { const B = cell(2, 1);
    for (let t = 0; t < 400 && LAVA.length < 9; t++) {
      const r = R(40, 110), a = srand() * TAU, d = VOLCANO.r + R(120, 520), x = VOLCANO.x + Math.cos(a) * d, y = VOLCANO.y + Math.sin(a) * d;
      if (x < B.x0 + r || x > B.x1 - r || y < B.y0 + r || y > B.y1 - r || !clearOf(x, y, r + 50) || LAVA.some(m => dist(m.x, m.y, x, y) < m.r + r + 80)) continue;
      LAVA.push({ x, y, r, s: Math.floor(srand() * 1e6) }); addCirc(x, y, r * 0.95, 'rock');
    }
    for (let k = 0; k < 5; k++) LAVA_FLOWS.push({ a: Math.PI / 2 + (k - 2) * 0.75 + R(-0.25, 0.25), w: R(14, 26), s: R(0, 10) });
    for (let t = 0; t < 200 && NROCKS.length < 60; t++) { const x = R(B.x0, B.x1), y = R(B.y0, B.y1), r = R(10, 26); if (dist(x, y, VOLCANO.x, VOLCANO.y) > VOLCANO.r + 40 && clearOf(x, y, r + 20)) { NROCKS.push({ x, y, r, c: 'black' }); addCirc(x, y, r * 0.8, 'rock'); } }
  }
  // swamp: pools of brown water, mangroves on their banks, reeds, houses on stilts
  { const B = cell(0, 0);
    for (let t = 0; t < 600 && NPOOLS.length < 18; t++) {
      const r = R(60, 170), x = R(B.x0 + r, B.x1 - r), y = R(B.y0 + r, B.y1 - r);
      if (!clearOf(x, y, r + 50) || NPOOLS.some(m => dist(m.x, m.y, x, y) < m.r + r + 70)) continue;
      NPOOLS.push({ x, y, r, s: Math.floor(srand() * 1e6) }); addCirc(x, y, r * 0.9, 'rock');
    }
    for (const p of NPOOLS) for (let k = 0; k < 7; k++) { const a = srand() * TAU, d = p.r + R(14, 40), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (clearOf(x, y, 24) && !MANGROVES.some(m => dist(m.x, m.y, x, y) < 30)) { MANGROVES.push({ x, y, r: R(16, 24), s: Math.floor(srand() * 1e6) }); addCirc(x, y, 6, 'tree'); } }
    for (let t = 0; t < 900 && REEDS.length < 160; t++) { const x = R(B.x0, B.x1), y = R(B.y0, B.y1); if (northRoadDist(x, y) > 20 && !solidAt(x, y) && !circAt(x, y, 4)) REEDS.push({ x, y, h: R(8, 16), s: Math.floor(srand() * 1e6) }); }
    for (let t = 0; t < 200 && STILTS.length < 5; t++) {
      const x = R(B.x0 + 60, B.x1 - 60), y = R(B.y0 + 60, B.y1 - 60), a = srand() < 0.5 ? 0 : Math.PI / 2;
      if (!clearOf(x, y, 90) || STILTS.some(m => dist(m.x, m.y, x, y) < 300)) continue;
      STILTS.push({ x, y, a }); addSolid(x - 30, y - 30, x + 30, y + 30);
    }
  }
  // bamboo: clumps everywhere but the cliff, the pool and the path to the square
  { const B = cell(1, 0);
    for (let t = 0; t < 900 && BAMBOO.length < 120; t++) {
      const x = R(B.x0, B.x1), y = R(B.y0, B.y1);
      if (!clearOf(x, y, 30) || (x < WATERFALL.cliff.x0 && Math.abs(y - WATERFALL.y) < 170) || BAMBOO.some(m => dist(m.x, m.y, x, y) < 46)) continue;
      BAMBOO.push({ x, y, r: R(9, 15), n: 6 + Math.floor(srand() * 8), s: Math.floor(srand() * 1e6) }); addCirc(x, y, 8, 'tree');
    }
    for (let t = 0; t < 200 && NROCKS.length < 80; t++) { const a = srand() * TAU, d = WATERFALL.pool.r + R(5, 50), x = WATERFALL.pool.x + Math.cos(a) * d, y = WATERFALL.pool.y + Math.sin(a) * d, r = R(8, 18); if (x < WATERFALL.cliff.x0 - 4 && clearOf(x, y, r + 8) && !NROCKS.some(m => dist(m.x, m.y, x, y) < m.r + r)) { NROCKS.push({ x, y, r, c: 'grey' }); addCirc(x, y, r * 0.8, 'rock'); } }
  }
  // pines: round the lake and over the snow mountains (white there)
  for (const [c, r, want] of [[0, 1, 170], [1, 1, 110]]) {
    const B = cell(c, r); let n = want;
    for (let t = 0; t < want * 6 && n > 0; t++) {
      const x = R(B.x0, B.x1), y = R(B.y0, B.y1), snow = c === 1;
      if (!clearOf(x, y, 26) || PINES.some(m => dist(m.x, m.y, x, y) < 34)) continue;
      if (snow && PEAKS_N.some(m => dist(m.x, m.y, x, y) < m.r * 1.02)) continue;
      PINES.push({ x, y, h: R(50, 80), r: R(12, 18), snow }); addCirc(x, y, 5, 'tree'); n--;
    }
  }

  // street lamps along every road
  for (const r of NROADS) {
    const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0, br = r.kind === 'bridge';
    for (let s = 90, k = 0; s < len - 60; s += br ? 150 : 230, k++) {
      const side = k % 2 ? 1 : -1, x = r.h ? r.x0 + s : r.x0 + side * (br ? RW - 5 : RW + 8), y = r.h ? r.y0 + side * (RW + 8) : r.y0 + s;
      if (!br && (solidAt(x, y) || circAt(x, y, 6) || !inNorth(x, y))) continue;
      if (br && (y < NORTH.y1 + 30 || y > (r.x0 === NBR[0] ? -SHORE : EAST.y0 - SHORE) - 30)) continue;   // bridges: only over the sea
      lamps.push(br ? { x, y, a: side > 0 ? Math.PI : 0 } : { x, y });
      lights.push({ x, y, r: br ? 140 : 120 });
    }
  }
  // the lava lights the night
  lights.push({ x: VOLCANO.x, y: VOLCANO.y, r: 700, warm: true });
  for (const L of LAVA) lights.push({ x: L.x, y: L.y, r: L.r * 2.4, warm: true });
});
NORTH_LABELS.push({ x: (NORTH.x0 + NORTH.x1) / 2, y: NORTH.y1 - 120, t: 'MIỀN THIÊN NHIÊN', town: true },
  { x: NBR[0] + 150, y: (NORTH.y1 - SHORE) / 2, t: 'CẦU BẮC' }, { x: NBR[1] - 150, y: (NORTH.y1 + EAST.y0) / 2, t: 'CẦU BẮC ĐÔNG' });
NORTH_READY = true;
