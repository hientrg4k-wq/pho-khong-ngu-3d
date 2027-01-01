/* =====================================================================
   CÕI TU TIÊN lies at the end of a peninsula. Its original shoreline (tienD) is still the boundary for the
   sects, spells and outfits. The new land along the ten lanes of ĐẠI LỘ THÔNG THIÊN belongs to the city.
   The pictures: 3z6-tutien.js; people, spells, shops: 6zzz9-tutien.js. The ground is flat (0); the Thiên Thê stair and the
   terrace on top are a raised road (elevAdd). All positions come from TIEN.y (TIEN_Y in 1-core.js).
   ===================================================================== */
const TIEN = { groves: [], x: 16600, y: TIEN_Y, r: 1720, hw: 150, sx: 0, NODES: [], EDGES: [], W: new Map(), x0: 14600, x1: 18560, y0: TIEN_Y - 1960, y1: TIEN_Y + 1960, loop: { x: 15245, y: TIEN_Y, r: 240 } };
// the lanes: `lane` 0..4 from the middle outwards; mid = half the planted strip, lw = width of a lane
Object.assign(TIEN, { mid: 12, lw: 25 });
const tienLane = k => TIEN.mid + (k + 0.5) * TIEN.lw;
// Signed distance to the original realm. Do not use the new coastline for the rules.
function tienD(x, y) { const dx = x - TIEN.x, dy = y - TIEN.y, a = Math.atan2(dy, dx), r = TIEN.r * (0.9 + 0.13 * vnoise(Math.cos(a) * 2.1 + 9, Math.sin(a) * 2.1 + 9, 881) + 0.05 * vnoise(Math.cos(a) * 7 + 9, Math.sin(a) * 7 + 9, 882)); return Math.hypot(dx, dy * 1.02) - r; }
// Wind the two shores independently. The dry verge leaves room to walk beside both rows of lights.
function tienNeckD(x, y) {
  const K = GAME_CONFIG.peninsula, side = y < TIEN.y ? 0 : 1;
  const ripple = 1.6 * vnoise(x / 660, side, 885) + 0.4 * vnoise(x / 190, side, 886) - 1;
  const width = Math.max(TIEN.hw + K.verge + 110, K.shore + K.coves * ripple);
  return Math.max(BELT.x1 - K.join - x, x - TIEN.loop.x, Math.abs(y - TIEN.y) - width);
}
// East of the mainland grid the sea, foot collisions, minimap and mesh share this function.
function tienCoastD(x, y) {
  const K = GAME_CONFIG.peninsula;
  if (x > TIEN.loop.x + K.join) return tienD(x, y);
  return smin(tienNeckD(x, y), tienD(x, y), K.join);
}
// distance from the middle line of the avenue (big when not beside it)
const tienRoadD = (x, y) => x < TIEN.sx - 10 || x > TIEN.loop.x ? 1e9 : Math.abs(y - TIEN.y);
const tienRoad = (x, y) => tienRoadD(x, y) < TIEN.hw + 26 && x > 10300;
const inTien = (x, y, m = 0) => x > TIEN.x0 - m && x < TIEN.x1 + m && y > TIEN.y0 - m && y < TIEN.y1 + m && tienD(x, y) < m;
const tienFlat = (x, y) => x > 10300 && (tienRoad(x, y) || inTien(x, y, 60));
// what stands there, for the walls below and the pictures: x, y, hx, hy half sizes, face = the way the front looks (radians)
const TIEN_B = (() => {
  const Y = TIEN.y, S = Math.PI / 2, L = [];
  const shop = (k, name, x, s) => L.push({ k, t: 'shop', name, x, y: Y + s * 205, hx: 74, hy: 52, h: 46, face: -s * S, s });
  shop('phap', 'TÀNG KINH CÁC', 15900, -1); shop('ao', 'NGHÊ THƯỜNG CÁC', 16090, -1); shop('dan', 'LUYỆN ĐAN PHÒNG', 16280, -1);
  shop('kiem', 'NGỰ KIẾM ĐƯỜNG', 15900, 1); shop('tuu', 'TÚY TIÊN LÂU', 16090, 1); shop('bao', 'VẠN BẢO CÁC', 16280, 1);
  L.push({ k: 'thap', t: 'pagoda', name: 'CỬU TRÙNG THÁP', x: 16010, y: Y - 760, hx: 92, hy: 92, h: 60, n: 9, face: S });
  L.push({ k: 'dien2', t: 'hall', name: 'LUYỆN KIẾM ĐÀI', x: 17010, y: Y - 560, hx: 130, hy: 70, h: 60, face: Math.PI });
  L.push({ k: 'dien3', t: 'hall', name: 'BÁCH THẢO VIÊN', x: 15860, y: Y + 760, hx: 110, hy: 66, h: 54, face: -S });
  return L;
})();
Object.assign(TIEN, {
  gate: { x: 15640, w: 118 }, path: { x0: 15500, x1: 17060, w: 74 }, dai: { x: 16560, y: TIEN.y - 640, r: 205 }, ho: { x: 16480, y: TIEN.y + 690, rx: 350, ry: 235, isle: 62 }, dao: { x: 17080, y: TIEN.y + 720, r: 330 },
  the: { x0: 17060, x1: 17470, x2: 17860, w: 96, h: 172 }, tran: { x: 16620, y: TIEN.y, r: 105 }, NUI: [], CAY: [], DA: [], DEN: [], BAY: [],
});
if (MERGED) withRng(9901, () => {
  /* the avenue: from the cross-map road straight east; a loop of ordinary streets at its end turns the traffic round */
  const T0 = BROAD.reduce((b, n) => Math.abs(n.y - TIEN.y) < Math.abs(b.y - TIEN.y) ? n : b, BROAD[0]); TIEN.sx = T0.x; T0.box = undefined; T0.tien0 = true;
  const add = (x, y, o) => { const n = Object.assign({ id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, land: true, xg: true, tien: true }, o || {}); nodes.push(n); TIEN.NODES.push(n); return n; };
  const link = (A, B, wide) => {
    A.nb.push(B.id); B.nb.push(A.id); const f = A.x + A.y <= B.x + B.y;
    const e = { a: f ? A.id : B.id, b: f ? B.id : A.id, h: Math.abs(A.y - B.y) < 1, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false, land: true, tien: true, wide: !!wide };
    edges.push(e); TIEN.EDGES.push(e); msegAdd({ x0: A.x, y0: A.y, x1: B.x, y1: B.y, w: wide ? TIEN.hw : RW, e }); if (wide) TIEN.W.set(Math.min(A.id, B.id) * 65536 + Math.max(A.id, B.id), TIEN.hw);
  };
  const Lp = TIEN.loop, xe = Lp.x - Lp.r, n = Math.round((xe - T0.x) / 330); let p = T0;
  for (let k = 1; k <= n; k++) { const q = add(lerp(T0.x, xe, k / n), TIEN.y, { box: k === n ? undefined : 0 }); link(p, q, true); p = q; }
  const c = [[xe, -Lp.r], [Lp.x + Lp.r, -Lp.r], [Lp.x + Lp.r, Lp.r], [xe, Lp.r]].map(([x, y]) => add(x, TIEN.y + y, {}));
  link(p, c[0]); link(c[0], c[1]); link(c[1], c[2]); link(c[2], c[3]); link(c[3], p); lights.push({ x: T0.x, y: T0.y, r: 180 });
  for (let x = T0.x + 330; x < xe - 60; x += 210) for (const s of [-1, 1]) lamps.push({ x, y: TIEN.y + s * (TIEN.hw + 9) });
  for (const [x, y] of [[-300, -300], [300, -300], [300, 300], [-300, 300]]) lamps.push({ x: Lp.x + x, y: TIEN.y + y });
});
/* mountains like stone pillars round the rim, trees, rocks, lanterns: each spot once, clear of the paths and houses */
withRng(9907, () => {
  const Y = TIEN.y, seg = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t); };
  // the paths of the island: [x0, y0, x1, y1, half width]
  TIEN.PATHS = [[TIEN.path.x0, Y, TIEN.path.x1, Y, 74], [16560, Y - 60, 16560, Y - 640, 34], [16010, Y - 640, 16560, Y - 480, 24], [16010, Y - 640, 16010, Y - 680, 40], [16560, Y - 560, 16890, Y - 560, 30], [16480, Y + 60, 16480, Y + 470, 34], [15860, Y + 660, 16480, Y + 400, 24], [16480, Y + 420, 17080, Y + 480, 24], [17080, Y + 480, 17080, Y + 800, 22]];
  const free = (x, y, r) => tienD(x, y) < -r - 40 && Math.hypot(x - TIEN.loop.x, Math.max(0, Math.abs(y - Y) - 0)) > 420 + r * 0.4 && !(x < 15560 && Math.abs(y - Y) < 420 + r) && TIEN.PATHS.every(p => seg(x, y, p[0], p[1], p[2], p[3]) > p[4] + r) && TIEN_B.every(b => Math.abs(x - b.x) > b.hx + r + 16 || Math.abs(y - b.y) > b.hy + r + 16)
    && Math.hypot(x - TIEN.dai.x, y - TIEN.dai.y) > TIEN.dai.r + r + 26 && Math.hypot((x - TIEN.ho.x) / (TIEN.ho.rx + r + 14), (y - TIEN.ho.y) / (TIEN.ho.ry + r + 14)) > 1 && !(x > 16980 && Math.abs(y - Y) < 300 + r);
  const apart = (L, x, y, r) => L.every(o => Math.hypot(o.x - x, o.y - y) > (o.r + r) * 0.92);
  for (let t = 0; t < 2600 && TIEN.NUI.length < 40; t++) {
    const x = sr(TIEN.x0, TIEN.x1), y = sr(TIEN.y0, TIEN.y1), D = tienD(x, y), far = -D < 520, r = sr(62, 128) * (far ? 1 : 0.62); if (!far && srand() < 0.8) continue;
    if (!free(x, y, r + 26) || Math.hypot(x - TIEN.dao.x, y - TIEN.dao.y) < TIEN.dao.r + r || !apart(TIEN.NUI, x, y, r)) continue;
    TIEN.NUI.push({ x, y, r, h: r * sr(3, 5.6), s: Math.floor(srand() * 1e6) });
  }
  // peach trees: a wood of them in the south-east, some along the paths; pines elsewhere
  for (let t = 0; t < 6000 && TIEN.CAY.length < 210; t++) {
    const wood = TIEN.CAY.length < 84, a = sr(0, TAU), q = Math.sqrt(srand()) * TIEN.dao.r, x = wood ? TIEN.dao.x + Math.cos(a) * q : sr(TIEN.x0, TIEN.x1), y = wood ? TIEN.dao.y + Math.sin(a) * q : sr(TIEN.y0, TIEN.y1);
    if (!free(x, y, 20) || TIEN.NUI.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 22) || TIEN.CAY.some(o => Math.hypot(o.x - x, o.y - y) < (wood ? 40 : 58))) continue;
    TIEN.CAY.push({ x, y, k: wood || srand() < 0.42 ? 'dao' : srand() < 0.6 ? 'tung' : 'truc', s: sr(0.8, 1.35), a: sr(0, TAU) });
  }
  for (let t = 0; t < 900 && TIEN.DA.length < 46; t++) { const x = sr(TIEN.x0, TIEN.x1), y = sr(TIEN.y0, TIEN.y1); if (!free(x, y, 24) || TIEN.NUI.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 26) || TIEN.CAY.some(o => Math.hypot(o.x - x, o.y - y) < 30)) continue; TIEN.DA.push({ x, y, s: sr(0.7, 1.7), c: Math.floor(srand() * 5), a: sr(0, TAU) }); }   // spirit crystals
  // floating islands: high up, nothing to bump into
  for (let t = 0; t < 400 && TIEN.BAY.length < 11; t++) { const a = sr(0, TAU), d = sr(420, 1500), x = TIEN.x + Math.cos(a) * d, y = Y + Math.sin(a) * d, r = sr(60, 150); if (x < 15500 || TIEN.BAY.some(o => Math.hypot(o.x - x, o.y - y) < 430) || Math.abs(y - Y) < 230 && x > 16900) continue; TIEN.BAY.push({ x, y, r, h: sr(330, 640), s: Math.floor(srand() * 1e6), fall: srand() < 0.75, house: srand() < 0.6 }); }
  for (let x = TIEN.path.x0 + 60; x < TIEN.path.x1; x += 92) for (const s of [-1, 1]) TIEN.DEN.push({ x, y: Y + s * 82 });
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU; TIEN.DEN.push({ x: TIEN.dai.x + Math.cos(a) * (TIEN.dai.r + 14), y: TIEN.dai.y + Math.sin(a) * (TIEN.dai.r + 14) }); }
});
// paved ground: the paths, the duelling stage, the circle
const tienPave = (x, y) => Math.hypot(x - TIEN.dai.x, y - TIEN.dai.y) < TIEN.dai.r || Math.hypot(x - TIEN.tran.x, y - TIEN.tran.y) < TIEN.tran.r + 34 || TIEN.PATHS.some(p => distToSeg(x, y, p[0], p[1], p[2], p[3]) < p[4]);
// the walls; called from 1h-island.js in place of its wall across the east (X1 = the old edge of the world)
function tienWalls(X1, Y0, Y1, B) {
  const T = TIEN, S = WG.s, K = GAME_CONFIG.peninsula;
  addSolid(X1, Y0, T.x1 + 400 + B, T.y0, false);
  addSolid(X1, T.y1, T.x1 + 400 + B, Y1, false);
  addSolid(T.x1 + 200, T.y0, T.x1 + 400 + B, T.y1, false);
  // The barriers along the old bridge are gone. Only the sea blocks movement.
  for (let y = T.y0; y < T.y1; y += S) {
    let run = null;
    for (let x = X1; x < T.x1 + 200; x += S) {
      const sea = tienCoastD(x + S / 2, y + S / 2) > -S / 2;
      if (sea && run === null) run = x;
      else if (!sea && run !== null) { addSolid(run, y, x, y + S, false); run = null; }
    }
    if (run !== null) addSolid(run, y, T.x1 + 200, y + S, false);
  }
  // Small groves turn from pines to flowering peach as the gate approaches. Preserve the old seeds.
  withRng(9909, () => {
    for (let t = 0; t < K.trees * 12 && T.groves.length < K.trees; t++) {
      const x = sr(BELT.x1 + S, T.loop.x - T.loop.r - K.verge);
      const y = T.y + (t % 2 ? 1 : -1) * sr(T.hw + K.verge, K.shore + K.coves);
      if (islandD(x, y) > -110 || solidAt(x, y) || circAt(x, y, 42)) continue;
      const k = srand() < sstep(BELT.x1, T.loop.x, x) * 0.85 ? 'dao' : 'tung';
      const s = sr(0.82, 1.25);
      T.groves.push({ x, y, k, s, a: sr(0, TAU) });
      addCirc(x, y, 4.5 * s, 'tree');
    }
  });
}
// everything on the island one can bump into
{
  const T = TIEN, Y = T.y;
  for (const b of TIEN_B) addSolid(b.x - b.hx, b.y - b.hy, b.x + b.hx, b.y + b.hy);
  for (const o of T.NUI) addCirc(o.x, o.y, o.r * 0.9, 'rock'); for (const o of T.CAY) addCirc(o.x, o.y, 4.5 * o.s, 'tree'); for (const o of T.DA) addCirc(o.x, o.y, 8 * o.s, 'rock'); for (const o of T.DEN) addCirc(o.x, o.y, 3, 'pole');
  addCirc(T.loop.x, Y, 70, 'rock');
  if (T.sx) { const xb = T.loop.x - T.loop.r; for (const x of [T.sx + 420, (T.sx + xb) / 2 + 300, xb - 380]) for (const s of [-1, 0, 1]) addCirc(x, Y + s * (T.hw + 7), 8, 'pole'); }   // the three gates of honour
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; addCirc(T.dai.x + Math.cos(a) * (T.dai.r + 34), T.dai.y + Math.sin(a) * (T.dai.r + 34), 4, 'pole'); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.52; addCirc(T.ho.x + Math.cos(a) * 40, T.ho.y + Math.sin(a) * 40, 3, 'pole'); }
  for (const s of [-1, 1]) { addSolid(T.gate.x - 9, Y + s * T.gate.w - 9, T.gate.x + 9, Y + s * T.gate.w + 9); addSolid(T.gate.x - 9, Y + s * 62 - 7, T.gate.x + 9, Y + s * 62 + 7); const a = Y + s * (T.gate.w + 12), b = Y + s * 640; addSolid(T.gate.x - 8, Math.min(a, b), T.gate.x + 8, Math.max(a, b)); }
  // the lake: only the pier to the pavilion in the middle can be walked on
  const H = T.ho; for (let y = H.y - H.ry; y < H.y + H.ry; y += 20) { const w = H.rx * Math.sqrt(Math.max(0, 1 - ((y + 10 - H.y) / H.ry) ** 2)); if (w < 14) continue; const d = y + 10 - H.y, g = d < 0 && d > -H.ry ? Math.max(20, Math.abs(d) < H.isle ? Math.sqrt(H.isle * H.isle - d * d) : 0) : Math.abs(d) < H.isle ? Math.sqrt(H.isle * H.isle - d * d) : 0; if (g) { addSolid(H.x - w, y, H.x - g, y + 20, false); addSolid(H.x + g, y, H.x + w, y + 20, false); } else addSolid(H.x - w, y, H.x + w, y + 20, false); }
}
