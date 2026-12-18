/* =========================================================
   MIỀN CẢNH ĐẸP: the land across the southern sea (the user asked for a bigger map, new roads and
   the beautiful sights of Vietnam and of the world). Two long sea bridges come down from the city's
   bottom road row and from the east district (SBR in 1-core.js) to a ring of coast roads with two
   roads across; between them stand the sights (SIGHTS): terraced rice fields, Hồ Gươm with Tháp Rùa,
   Chùa Một Cột, Cầu Vàng held by stone hands, the pyramids, an iron lattice tower, a Roman arena,
   a clock tower, a statue with a torch, and out in the sea the karst islands of a bay.
   Like the mainland's, its crossroads are appended to nodes/edges (land: true, xg: true, south: true),
   so traffic, police, the GPS and the gangs' convoys (6z-capture.js) drive here like anywhere else;
   the roads themselves are drawn by buildSouth (3i-south.js). Built in withRng, so nothing before
   it changes. Every sight has a paved square by the road (plaza): tourists walk round it, and it is
   the point the gangs fight over.
   ========================================================= */
const SX = [450, SBR[0], 5060, SBR[1]], SY = [7250, 8900, 10550];
const SROADS = [], SNODES = [], SEDGES = [], SIGHTS = [], SOUTH_REGIONS = [], SOUTH_LABELS = [], KARST = [], BOATS = [], UMBRELLAS = [];
let SOUTH_READY = false;
const inSouth = (x, y, m) => { m = m || 0; return x > SOUTH.x0 - m && x < SOUTH.x1 + m && y > SOUTH.y0 - m && y < SOUTH.y1 + m; };
// a road: an axis-aligned strip of half width w (like the mainland's LROADS)
function sroad(x0, y0, x1, y1, w, kind) { SROADS.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), w, kind, h: y0 === y1 }); }
// distance to the nearest road edge or paved square (negative on it)
function southRoadDist(x, y) {
  let d = 1e9;
  for (const r of SROADS) {
    const dx = Math.max(r.x0 - r.w - x, 0, x - r.x1 - r.w), dy = Math.max(r.y0 - r.w - y, 0, y - r.y1 - r.w);
    d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -Math.min(x - (r.x0 - r.w), r.x1 + r.w - x, y - (r.y0 - r.w), r.y1 + r.w - y));
  }
  for (const S of SIGHTS) for (const p of S.lot ? [S.plaza, S.lot] : [S.plaza]) { const dx = Math.max(p.x0 - x, 0, x - p.x1), dy = Math.max(p.y0 - y, 0, y - p.y1); d = Math.min(d, dx || dy ? Math.hypot(dx, dy) : -1); }
  return d;
}

/* ---------- a guarded car park beside a square (người dùng yêu cầu: bãi trông coi trước mỗi khu) ----------
   LOT_W along the road, as deep as the square, on whichever side is free (ok(x, y) for every point).
   face: the side the road is on. Visitors park here (spots), the gangs fight to hold it (6z-capture.js). */
const LOT_W = 200, LOT_GAP = 12;
function lotBeside(p, alongX, ok, roadAt) {   // roadAt(x, y): how far that point is from the road the square opens onto
  for (const s of [1, -1]) {
    const r = alongX ? (s > 0 ? { x0: p.x1 + LOT_GAP, x1: p.x1 + LOT_GAP + LOT_W, y0: p.y0, y1: p.y1 } : { x0: p.x0 - LOT_GAP - LOT_W, x1: p.x0 - LOT_GAP, y0: p.y0, y1: p.y1 })
      : (s > 0 ? { x0: p.x0, x1: p.x1, y0: p.y1 + LOT_GAP, y1: p.y1 + LOT_GAP + LOT_W } : { x0: p.x0, x1: p.x1, y0: p.y0 - LOT_GAP - LOT_W, y1: p.y0 - LOT_GAP });
    let good = true;
    for (let x = r.x0; x <= r.x1 + 0.1 && good; x += 10) for (let y = r.y0; y <= r.y1 + 0.1 && good; y += 10) if (!ok(x, y)) good = false;
    if (!good) continue;
    r.cx = (r.x0 + r.x1) / 2; r.cy = (r.y0 + r.y1) / 2;
    r.face = alongX ? (roadAt(r.cx, r.y0 - 4) < roadAt(r.cx, r.y1 + 4) ? 'N' : 'S') : (roadAt(r.x0 - 4, r.cy) < roadAt(r.x1 + 4, r.cy) ? 'W' : 'E');
    return r;
  }
  return null;
}
const inRect = (r, x, y, m) => x > r.x0 - m && x < r.x1 + m && y > r.y0 - m && y < r.y1 + m;

/* ---------- the sights ----------
   key, name on the map, where it stands (x, y), its paved square by the road (plaza: from the road edge
   inward, side 'N'/'S'/'W' of the road it opens onto), and how it blocks (solid: rectangles, circ: circles) */
{
  const R = RW;
  // a square of w × d next to a road: along a horizontal road at y (dir +1: south of it, -1: north)
  const sqH = (cx, y, dir, w, d) => dir > 0 ? { x0: cx - w / 2, y0: y + R, x1: cx + w / 2, y1: y + R + d } : { x0: cx - w / 2, y0: y - R - d, x1: cx + w / 2, y1: y - R };
  const sqV = (x, cy, dir, w, d) => dir > 0 ? { x0: x + R, y0: cy - w / 2, x1: x + R + d, y1: cy + w / 2 } : { x0: x - R - d, y0: cy - w / 2, x1: x - R, y1: cy + w / 2 };
  const add = (key, name, vn, x, y, plaza, circ, solid, info) => SIGHTS.push({ key, name, vn, x, y, plaza, circ: circ || [], solid: solid || [], info, cx: (plaza.x0 + plaza.x1) / 2, cy: (plaza.y0 + plaza.y1) / 2 });
  // Vietnam
  add('terrace', 'RUỘNG BẬC THANG', true, 1450, 8120, sqH(1450, SY[0], 1, 240, 150), [[1450, 8120, 500]], [], 'ruộng lúa bậc thang trên đồi, như ở Mù Cang Chải');
  add('lake', 'HỒ GƯƠM · THÁP RÙA', true, 3480, 8130, sqH(3300, SY[0], 1, 260, 150), [[3480, 8130, 360], [3290, 8130, 326], [3670, 8130, 326]], [], 'hồ nước xanh, Tháp Rùa trên gò giữa hồ, cầu Thê Húc đỏ');
  add('pillar', 'CHÙA MỘT CỘT', true, 4560, 8340, sqH(4560, SY[1], -1, 230, 150), [], [[4480, 8260, 4640, 8420]], 'ngôi chùa nhỏ trên một cột đá giữa hồ sen vuông');
  add('golden', 'CẦU VÀNG', true, 6280, 8190, sqH(6280, SY[0], 1, 260, 150), [[6280, 8190, 500]], [], 'cây cầu vàng uốn lượn, đỡ bởi hai bàn tay đá khổng lồ');
  add('bay', 'BẾN VỊNH HẠ LONG', true, 330, 9380, sqV(SX[0], 9380, -1, 240, SX[0] - R - SOUTH.x0 - 20), [], [], 'bến thuyền nhìn ra vịnh với hàng trăm đảo đá vôi');
  // the world
  add('pyramid', 'KIM TỰ THÁP', false, 1380, 9800, sqH(1500, SY[1], 1, 260, 150), [], [[1100 - 190, 9720 - 190, 1100 + 190, 9720 + 190], [1720 - 150, 9930 - 150, 1720 + 150, 9930 + 150], [2200 - 100, 10200 - 100, 2200 + 100, 10200 + 100], [1440, 9250, 1560, 9400]], 'ba kim tự tháp và tượng nhân sư giữa sa mạc, như ở Ai Cập');
  add('iron', 'THÁP SẮT PARIS', false, 3350, 9700, sqH(3350, SY[1], 1, 260, 170), [], [[3350 - 120, 9700 - 120, 3350 - 84, 9700 - 84], [3350 + 84, 9700 - 120, 3350 + 120, 9700 - 84], [3350 - 120, 9700 + 84, 3350 - 84, 9700 + 120], [3350 + 84, 9700 + 84, 3350 + 120, 9700 + 120]], 'tháp sắt cao nhất bản đồ, xe chạy lọt giữa bốn chân tháp');
  add('arena', 'ĐẤU TRƯỜNG LA MÃ', false, 4400, 9760, sqH(4400, SY[2], -1, 260, 150), [[4400, 9760, 160], [4310, 9760, 150], [4490, 9760, 150]], [], 'đấu trường hình bầu dục bằng đá, một phía đã đổ nát');
  add('clock', 'THÁP ĐỒNG HỒ LONDON', false, 5600, 9520, sqH(5600, SY[1], 1, 240, 150), [], [[5568, 9488, 5632, 9552], [5660, 9470, 6260, 9570]], 'tháp đồng hồ bốn mặt bên tòa nhà quốc hội kiểu gothic');
  add('statue', 'TƯỢNG NỮ THẦN TỰ DO', false, 6880, 10000, sqH(6880, SY[2], -1, 260, 150), [], [[6880 - 75, 10000 - 75, 6880 + 75, 10000 + 75]], 'tượng nữ thần giơ cao ngọn đuốc, nhìn ra biển');
  // a car park beside each square: clear of roads, squares, the sights themselves and the beach
  const road0 = (x, y) => Math.abs(SY.reduce((m, v) => Math.abs(y - v) < Math.abs(m) ? y - v : m, 1e9)) + 0 * x;   // how far from a road row (the squares open onto rows)
  const okS = (x, y) => x > SOUTH.x0 + 30 && x < SOUTH.x1 - 30 && y > SOUTH.y0 + 30 && y < SOUTH.y1 - 260 && southRoadDist(x, y) > 2 && !solidAt(x, y) && !circAt(x, y, 4)
    && !SIGHTS.some(T => (T.lot && inRect(T.lot, x, y, 14)) || T.circ.some(c => dist(x, y, c[0], c[1]) < c[2] + 20) || T.solid.some(b => inRect({ x0: b[0], y0: b[1], x1: b[2], y1: b[3] }, x, y, 20)));
  for (const S of SIGHTS) S.lot = lotBeside(S.plaza, S.key !== 'bay', okS, S.key !== 'bay' ? road0 : (x, y) => Math.min(...SX.map(v => Math.abs(x - v))));
  for (const S of SIGHTS) {
    for (const [x, y, r] of S.circ) addCirc(x, y, r, 'rock');
    for (const [x0, y0, x1, y1] of S.solid) addSolid(x0, y0, x1, y1);
  }
}

withRng(8811, () => {
  // roads: the coast ring (N, S rows and W, E columns), the cross roads, and the two bridges
  for (const y of SY) sroad(SX[0], y, SX[3], y, RW, y === SY[1] ? 'mid' : 'coast');
  for (const x of SX) sroad(x, SY[0], x, SY[2], RW, x === SX[0] || x === SX[3] ? 'coast' : 'mid');
  sroad(SBR[0], SPAN, SBR[0], SY[0], RW, 'bridge'); sroad(SBR[1], EAST.y1, SBR[1], SY[0], RW, 'bridge');

  // the crossroads: a grid of SX × SY, joined to the city's bottom row and the east district's
  const add = (x, y) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, land: true, xg: true, south: true }; nodes.push(n); SNODES.push(n); return n; };
  const link = (A, B, bridge) => {
    A.nb.push(B.id); B.nb.push(A.id);
    const e = { a: A.x + A.y <= B.x + B.y ? A.id : B.id, b: A.x + A.y <= B.x + B.y ? B.id : A.id, h: A.y === B.y, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: !!bridge, land: true, south: true };
    edges.push(e); SEDGES.push(e);
  };
  const GR = SY.map(y => SX.map(x => add(x, y)));
  for (let r = 0; r < SY.length; r++) for (let c = 0; c + 1 < SX.length; c++) link(GR[r][c], GR[r][c + 1]);
  for (let c = 0; c < SX.length; c++) for (let r = 0; r + 1 < SY.length; r++) link(GR[r][c], GR[r + 1][c]);
  const city = nodes[SBR[0] / CELL + (N - 1) * N], east = ENODES.find(n => n.x === SBR[1] && n.y === EAST.y1);
  link(city, GR[0][1], true); link(east, GR[0][3], true);
  for (const n of SNODES) lights.push({ x: n.x, y: n.y, r: 190 });
  // traffic lights at the crossroads (no lights, four ways of traffic stopped in the box could block
  // each other for good), like the east side's
  for (const n of SNODES) if (n.nb.length >= 3) {
    n.lit = true;
    for (const k of n.nb) { const o = nodes[k], tx = Math.sign(n.x - o.x), ty = Math.sign(n.y - o.y), rx = -ty, ry = tx; signals.push({ x: n.x - tx * (RW + 10) + rx * (RW + 8), y: n.y - ty * (RW + 10) + ry * (RW + 8), node: n, axis: ty === 0 ? 'h' : 'v', a: Math.atan2(ty, tx) }); }
  }

  // tourists walk round each sight's square (a loop inside its edge, like the villagers round their houses)
  for (const S of SIGHTS) {
    const p = S.plaza, L = { x0: p.x0 + 14, y0: p.y0 + 14, x1: p.x1 - 14, y1: p.y1 - 14 };
    const r = { type: 'tour', loop: L, in: { x0: L.x0 + 10, y0: L.y0 + 10, x1: L.x1 - 10, y1: L.y1 - 10 }, cx: S.cx, cy: S.cy, sight: S };
    SOUTH_REGIONS.push(r); landRegions.push(r);
    // a lamp at each corner of the square, light for the night
    for (const [x, y] of [[p.x0 + 6, p.y0 + 6], [p.x1 - 6, p.y0 + 6], [p.x0 + 6, p.y1 - 6], [p.x1 - 6, p.y1 - 6]]) if (southRoadDist(x, y) < 0 && !solidAt(x, y)) lamps.push({ x, y });
    lights.push({ x: S.cx, y: S.cy, r: 220 }, { x: S.x, y: S.y, r: 260 });
  }

  // street lamps along every road (alternate sides), a light pool under each
  for (const r of SROADS) {
    const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0, br = r.kind === 'bridge';
    for (let s = 90, k = 0; s < len - 60; s += br ? 150 : 210, k++) {
      const side = k % 2 ? 1 : -1, x = r.h ? r.x0 + s : r.x0 + side * (br ? RW - 5 : RW + 8), y = r.h ? r.y0 + side * (RW + 8) : r.y0 + s;
      if (!br && (solidAt(x, y) || circAt(x, y, 6) || inSouth(x, y) === false)) continue;
      if (br && (y < SPAN + SHORE + 30 || (r.x0 === SBR[1] && y < EAST.y1 + SHORE + 30) || y > SOUTH.y0 - 20)) continue;
      lamps.push(br ? { x, y, a: side > 0 ? Math.PI : 0 } : { x, y });
      lights.push({ x, y, r: br ? 140 : 120 });
    }
  }

  // trees in the open country (none on roads, squares, sights, the desert or the beaches)
  const desert = (x, y) => x > SX[0] + RW && x < SX[1] - RW && y > SY[1] + RW && y < SY[2] - RW;
  for (let y = SOUTH.y0 + 260; y < SOUTH.y1 - 260; y += 120) for (let x = SOUTH.x0 + 260; x < SOUTH.x1 - 260; x += 130) {
    const tx = x + sr(-50, 50), ty = y + sr(-45, 45), keep = srand() < 0.3, r = sr(15, 22);
    if (!keep || desert(tx, ty) || southRoadDist(tx, ty) < 26 || solidAt(tx, ty) || circAt(tx, ty, 30)) continue;
    if (SIGHTS.some(S => dist(tx, ty, S.x, S.y) < (S.key === 'iron' ? 260 : S.key === 'clock' ? 120 : 160))) continue;
    addTree(tx, ty, r);
  }
  // palms and beach umbrellas along the coast (between the coast roads and the sea)
  const beach = (x, y) => { const pr = sr(16, 21), prot = srand() * TAU; if (solidAt(x, y) || circAt(x, y, 10) || southRoadDist(x, y) < 14) return; palms.push({ x, y, r: pr, rot: prot }); addCirc(x, y, 4, 'palm'); };
  for (let x = SOUTH.x0 + 120; x < SOUTH.x1 - 120; x += 135) { beach(x + sr(-20, 20), SOUTH.y1 - 90); beach(x + sr(-20, 20), SOUTH.y0 + 70); }
  for (let y = SOUTH.y0 + 300; y < SOUTH.y1 - 200; y += 140) { beach(SOUTH.x0 + 80, y + sr(-20, 20)); beach(SOUTH.x1 - 80, y + sr(-20, 20)); }
  for (let x = SOUTH.x0 + 300; x < SOUTH.x1 - 300; x += 260) { const y = SOUTH.y1 - 150 + sr(-15, 15), u = { x: x + sr(-60, 60), y, c: spick(['#e74c3c', '#f1c40f', '#3498db', '#ffffff', '#e67e22']) }; if (!circAt(u.x, u.y, 12) && southRoadDist(u.x, u.y) > 18) { UMBRELLAS.push(u); addCirc(u.x, u.y, 2, 'post'); } }

  // VỊNH HẠ LONG: karst islands in the sea west and south of the land, and some junks with red sails
  const sea = (x, y, r) => !(x > SOUTH.x0 - r - 60 && x < SOUTH.x1 + r + 60 && y > SOUTH.y0 - r - 60 && y < SOUTH.y1 + r + 60) && !(x < LAND.x1 + r + 80 && y < LAND.y1 + r + 80) && y > SPAN + SHORE + r + 200;
  for (let tries = 0; tries < 900 && KARST.length < 70; tries++) {
    const west = srand() < 0.55, x = west ? sr(-3200, SOUTH.x0 - 120) : sr(SOUTH.x0 - 600, SOUTH.x1 + 900), y = west ? sr(7500, SOUTH.y1 + 900) : sr(SOUTH.y1 + 150, SOUTH.y1 + 1500);
    const r = sr(40, 150) * (srand() < 0.15 ? 1.6 : 1), h = r * sr(1.2, 2.4) + 40;
    if (!sea(x, y, r) || KARST.some(k => dist(k.x, k.y, x, y) < k.r + r + 40)) continue;
    KARST.push({ x, y, r, h, s: Math.floor(srand() * 1e6) });
  }
  for (let k = 0; k < 9; k++) {
    const x = k < 5 ? sr(-1600, SOUTH.x0 - 200) : sr(SOUTH.x0 + 400, SOUTH.x1 - 400), y = k < 5 ? sr(8200, 10600) : sr(SOUTH.y1 + 200, SOUTH.y1 + 700), a = srand() * TAU;
    if (KARST.some(q => dist(q.x, q.y, x, y) < q.r + 70)) continue;
    BOATS.push({ x, y, a });
  }
});
SOUTH_LABELS.push({ x: (SOUTH.x0 + SOUTH.x1) / 2, y: SOUTH.y0 + 120, t: 'MIỀN CẢNH ĐẸP', town: true }, { x: -1300, y: 9700, t: 'VỊNH HẠ LONG', water: true },
  { x: SBR[0] + 150, y: (SPAN + SOUTH.y0) / 2, t: 'CẦU VƯỢT BIỂN' }, { x: SBR[1] - 150, y: (EAST.y1 + SOUTH.y0) / 2, t: 'CẦU VƯỢT BIỂN ĐÔNG' }, { x: (SOUTH.x0 + SOUTH.x1) / 2, y: SY[2] + 140, t: 'ĐƯỜNG VEN BIỂN' });
SOUTH_READY = true;
