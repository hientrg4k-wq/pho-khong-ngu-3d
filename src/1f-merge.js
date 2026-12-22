/* ---------------- GỘP MAP: one landmass ----------------
   (người dùng yêu cầu: thành phố, Gia Lâm, các miền hòa chung một khối, đường đi thoải mái tự do, không tách
   riêng từng khu). The straits and seas between the city and its neighbours are land now (MG: the box from
   Gia Lâm to the east district's far edge and from the north to the south, less the city's and the east
   district's slabs; the city river runs on through the gaps), the inner sea walls are gone (MERGED in
   1-core.js), the old bridges are plain roads, and frame roads in the old straits (MFRAME) take a branch to
   every road end round them: the city's four edges, the east district, Gia Lâm, the north and the south. */
const MG = { x0: LAND.x1, x1: EBOUND.x1, y0: NORTH.y1, y1: SOUTH.y0 };
const MRIV = { y0: RIVER * CELL + MARG, y1: (RIVER + 1) * CELL - MARG };   // the city river, on through both gaps
const MFRAME = { w: -400, e: (SPAN + EAST.x0) / 2, n: (NORTH.y1 - SHORE) / 2, s: (SPAN + SHORE + SOUTH.y0) / 2, x1: EAST.x1 };
const MNODES = [], MEDGES = [], MSEGS = [], MTREES = [];
const inCitySlab = (x, y) => x > -SHORE && x < SPAN + SHORE && y > -SHORE && y < SPAN + SHORE;
const inEastSlab = (x, y) => x > EBOUND.x0 && x < EBOUND.x1 && y > EBOUND.y0 && y < EBOUND.y1;
// in the old gaps (the new land between the parts of the map)
const inMerge = (x, y) => MERGED && x > MG.x0 && x < MG.x1 && y > MG.y0 && y < MG.y1 && !inCitySlab(x, y) && !inEastSlab(x, y);
const inMRiver = (x, y) => inMerge(x, y) && y > MRIV.y0 && y < MRIV.y1;
let MERGE_READY = false;
// the grid of road pieces in the gaps (for the ground under the tyres): cells of CELL, each the list of segments
const MSG = new Map(), msgKey = (i, j) => i * 4096 + j;
function msegAdd(s) {
  const r = s.w + 10;
  for (let i = Math.floor((Math.min(s.x0, s.x1) - r) / CELL); i <= Math.floor((Math.max(s.x0, s.x1) + r) / CELL); i++)
    for (let j = Math.floor((Math.min(s.y0, s.y1) - r) / CELL); j <= Math.floor((Math.max(s.y0, s.y1) + r) / CELL); j++) {
      const k = msgKey(i, j); let L = MSG.get(k); if (!L) MSG.set(k, L = []); L.push(s);
    }
  MSEGS.push(s);
}
// distance to the edge of the nearest road in the gaps (negative on it)
function mergeRoadDist(x, y) {
  const L = MSG.get(msgKey(Math.floor(x / CELL), Math.floor(y / CELL))); if (!L) return 1e9;
  let d = 1e9;
  for (const s of L) {
    const dx = s.x1 - s.x0, dy = s.y1 - s.y0, l2 = dx * dx + dy * dy || 1, t = clamp(((x - s.x0) * dx + (y - s.y0) * dy) / l2, 0, 1);
    d = Math.min(d, Math.hypot(x - s.x0 - dx * t, y - s.y0 - dy * t) - s.w);
  }
  return d;
}
if (MERGED) withRng(5521, () => {
  const F = MFRAME, add = (x, y) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, land: true, xg: true, merge: true }; nodes.push(n); MNODES.push(n); return n; };
  const nodeAt = (x, y) => MNODES.find(n => Math.abs(n.x - x) < 1 && Math.abs(n.y - y) < 1) || add(x, y);
  const link = (A, B) => {
    if (A.nb.includes(B.id)) return;
    A.nb.push(B.id); B.nb.push(A.id);
    const e = { a: A.x + A.y <= B.x + B.y ? A.id : B.id, b: A.x + A.y <= B.x + B.y ? B.id : A.id, h: A.y === B.y, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false, land: true, merge: true };
    edges.push(e); MEDGES.push(e); msegAdd({ x0: A.x, y0: A.y, x1: B.x, y1: B.y, w: RW, e });
  };
  // a road the cars can use between two points: nothing in the way (houses, walls, trees, palms)
  const clear = (ax, ay, bx, by) => {
    const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 12);
    for (let k = 2; k < n - 1; k++) { const x = lerp(ax, bx, k / n), y = lerp(ay, by, k / n); if (solidAt(x, y) || circAt(x, y, 6) || (inMRiver(x, y) && !(Math.abs(x - F.w) < RW || Math.abs(x - F.e) < RW))) return false; }
    return true;
  };
  // an old bridge crossing a frame road: cut it there and join the frame
  const split = (A, B, x, y) => {
    const e = edges.find(q => (q.a === A.id && q.b === B.id) || (q.a === B.id && q.b === A.id)); if (!e) return null;
    const P = nodeAt(x, y); if (e.land) P.box = HWY + 6;
    A.nb[A.nb.indexOf(B.id)] = P.id; B.nb[B.nb.indexOf(A.id)] = P.id; P.nb.push(A.id, B.id);
    const first = A.x + A.y <= P.x + P.y ? A : P, second = first === A ? P : A, third = P.x + P.y <= B.x + B.y ? P : B, fourth = third === P ? B : P;
    const e2 = Object.assign({}, e, { a: third.id, b: fourth.id, x0: Math.min(P.x, B.x), y0: Math.min(P.y, B.y), x1: Math.max(P.x, B.x), y1: Math.max(P.y, B.y) });
    Object.assign(e, { a: first.id, b: second.id, x0: Math.min(A.x, P.x), y0: Math.min(A.y, P.y), x1: Math.max(A.x, P.x), y1: Math.max(A.y, P.y) });
    edges.push(e2); if (NEDGES.includes(e)) NEDGES.push(e2); if (SEDGES.includes(e)) SEDGES.push(e2);
    msegAdd({ x0: A.x, y0: A.y, x1: B.x, y1: B.y, w: e.land ? HWY : e.bridge ? SEA_BRIDGE_W : RW, e });
    return P;
  };
  const near = (x, y) => nodes.find(n => n.nb.length && Math.abs(n.x - x) < 1 && Math.abs(n.y - y) < 1);
  const cityN = (i, j) => nodes[i + j * N];
  // the bridges already over the gaps become crossings on the frame roads
  for (const c of SEA_ROWS) {
    const cw = cityN(0, c / CELL), ce = cityN(N - 1, c / CELL);
    for (const k of [...cw.nb]) { const o = nodes[k]; if (o.x < -SHORE) split(cw, o, F.w, c); }
    for (const k of [...ce.nb]) { const o = nodes[k]; if (o.x > SPAN + SHORE) split(ce, o, F.e, c); }
  }
  for (const [x, top, bot] of [[NBR[0], cityN(NBR[0] / CELL, 0), near(NBR[0], NORTH_Y0())], [NBR[1], ENODES.find(n => n.x === NBR[1] && n.y === EAST.y0), near(NBR[1], NORTH_Y0())]]) if (top && bot) split(top, bot, x, F.n);
  for (const [x, top, bot] of [[SBR[0], cityN(SBR[0] / CELL, N - 1), near(SBR[0], SOUTH_Y0())], [SBR[1], ENODES.find(n => n.x === SBR[1] && n.y === EAST.y1), near(SBR[1], SOUTH_Y0())]]) if (top && bot) split(top, bot, x, F.s);
  // branches from every road end round the gaps to the frame roads
  for (let j = 0; j < N; j++) {
    const y = j * CELL, A = cityN(0, j), B = cityN(N - 1, j);
    if (A.nb.length && !SEA_ROWS.includes(y) && clear(A.x, y, F.w, y)) link(A, nodeAt(F.w, y));
    if (B.nb.length && !SEA_ROWS.includes(y) && clear(B.x, y, F.e, y)) link(B, nodeAt(F.e, y));
  }
  for (let i = 0; i < N; i++) {
    const x = i * CELL, A = cityN(i, 0), B = cityN(i, N - 1);
    if (A.nb.length && x !== NBR[0] && clear(x, A.y, x, F.n)) link(A, nodeAt(x, F.n));
    if (B.nb.length && x !== SBR[0] && clear(x, B.y, x, F.s)) link(B, nodeAt(x, F.s));
  }
  for (const n of ENODES) {
    if (Math.abs(n.x - EAST.x0) < 1 && !SEA_ROWS.includes(n.y) && clear(n.x, n.y, F.e, n.y)) link(n, nodeAt(F.e, n.y));
    if (Math.abs(n.y - EAST.y0) < 1 && n.x !== NBR[1] && clear(n.x, n.y, n.x, F.n)) link(n, nodeAt(n.x, F.n));
    if (Math.abs(n.y - EAST.y1) < 1 && n.x !== SBR[1] && clear(n.x, n.y, n.x, F.s)) link(n, nodeAt(n.x, F.s));
  }
  // Gia Lâm's road ends on its east side, the north's bottom row and the south's top row
  for (const n of LNODES) if (n.nb.length && !n.town && n.x > -1500 && n.y > F.n + 60 && n.y < F.s - 60 && !SEA_ROWS.includes(n.y) && clear(n.x, n.y, F.w, n.y)) link(n, nodeAt(F.w, n.y));
  for (const n of NNODES) if (Math.abs(n.y - NORTH_Y0()) < 1 && n.x !== NBR[0] && n.x !== NBR[1]) { const fx = Math.round(n.x / CELL) * CELL, x = Math.abs(fx - n.x) < 60 ? fx : n.x; if (clear(n.x, n.y, x, F.n)) link(n, nodeAt(x, F.n)); }
  for (const n of SNODES) if (Math.abs(n.y - SOUTH_Y0()) < 1 && n.x !== SBR[0] && n.x !== SBR[1]) { const fx = Math.round(n.x / CELL) * CELL, x = Math.abs(fx - n.x) < 60 ? fx : n.x; if (clear(n.x, n.y, x, F.s)) link(n, nodeAt(x, F.s)); }
  // the frame roads themselves: west and east from the north frame to the south one, north and south across
  for (const [x, y] of [[F.w, F.n], [F.w, F.s], [F.e, F.n], [F.e, F.s], [F.x1, F.n], [F.x1, F.s]]) nodeAt(x, y);
  const chain = (list) => { list.sort((a, b) => a.x - b.x || a.y - b.y); for (let k = 0; k + 1 < list.length; k++) link(list[k], list[k + 1]); };
  chain(MNODES.filter(n => n.x === F.w && n.y >= F.n && n.y <= F.s));
  chain(MNODES.filter(n => n.x === F.e && n.y >= F.n && n.y <= F.s));
  chain(MNODES.filter(n => n.y === F.n && n.x >= F.w && n.x <= F.x1));
  chain(MNODES.filter(n => n.y === F.s && n.x >= F.w && n.x <= F.x1));
  for (const n of MNODES) lights.push({ x: n.x, y: n.y, r: 150 });
  // trees and bushes in the open land, clear of the roads and the river
  for (let k = 0; k < 2600; k++) {
    const x = MG.x0 + srand() * (MG.x1 - MG.x0), y = MG.y0 + srand() * (MG.y1 - MG.y0), r = sr(20, 32);
    if (!inMerge(x, y) || inMRiver(x, y) || mergeRoadDist(x, y) < 26 || Math.abs(y - MRIV.y0) < 30 || Math.abs(y - MRIV.y1) < 30) continue;
    if (inMerge(x, y - 60) === false || inMerge(x, y + 60) === false || inMerge(x - 60, y) === false || inMerge(x + 60, y) === false) continue;
    if (circAt(x, y, 14) || solidAt(x, y)) continue;
    addTree(x, y, r); MTREES.push(trees[trees.length - 1]);
  }
  // lamps and labels left over from the bridges: none in the middle of a crossing; no "strait" or "sea bridge" names
  for (let k = lamps.length - 1; k >= 0; k--) if (inMerge(lamps[k].x, lamps[k].y) && mergeRoadDist(lamps[k].x, lamps[k].y) < -RW + 30 && MNODES.some(n => dist(n.x, n.y, lamps[k].x, lamps[k].y) < RW + 14)) lamps.splice(k, 1);
  for (const L of [SOUTH_LABELS, NORTH_LABELS]) for (let k = L.length - 1; k >= 0; k--) if (inMerge(L[k].x, L[k].y)) L.splice(k, 1);
});
function NORTH_Y0() { return NY[0]; }
function SOUTH_Y0() { return SY[0]; }
MERGE_READY = true;
