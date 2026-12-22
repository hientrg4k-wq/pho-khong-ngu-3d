/* =========================================================
   KHU ĐÔ THỊ MỚI: the new district across the eastern strait
   Built after the old city and the mainland, with its own random stream (withRng), so the old
   city keeps every house where it was. Its crossroads join the road graph (xg: off the city
   grid, like the mainland's) and its lots are regions like the city's, so the renderer, people,
   parked cars, traffic, police, the GPS and missions all use it without special cases.
   Meshes for its land slab, bridges, containers and cranes: 3b-scene.js.
   ========================================================= */
const ENODES = [], EREGIONS = [], EBRIDGES = [];
const ELOT = new Array(EAST.cols * EAST.rows).fill(null);
// the land slab (roads + a promenade of SHORE all round) and the box used to clip its sidewalks
const EBOUND = { x0: EAST.x0 - SHORE, y0: EAST.y0 - SHORE, x1: EAST.x1 + SHORE, y1: EAST.y1 + SHORE };
function eastRegionAt(x, y) {
  const k = Math.floor((x - EAST.x0) / CELL), l = Math.floor((y - EAST.y0) / CELL);
  return k < 0 || l < 0 || k >= EAST.cols || l >= EAST.rows ? null : ELOT[k + l * EAST.cols];
}
const GLASS = ['#5f8fa8', '#6d9bb0', '#4f7f98', '#7aa3b8', '#8fb3c9', '#3f6f8a', '#9cc0d4', '#6a8fa0', '#7f9cb8', '#5d7f99'];
const GLASS_ROOF = ['#3c4250', '#454b57', '#353a46', '#2f343e'];
const BOX_COLORS = ['#c0392b', '#2e6fb5', '#e0a526', '#2e8b57', '#7b4ea8', '#d35400', '#1f8a9c', '#8a8d93', '#b03a5b'];

function genTowers(r) {
  const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2, qw = (I.x1 - I.x0) / 2, qh = (I.y1 - I.y0) / 2;
  const put = (x0, y0, tw, th, z) => {
    const b = newB({ kind: 'tower', x0, y0, x1: x0 + tw, y1: y0 + th, z, roof: spick(GLASS_ROOF), wall: spick(GLASS) });
    b.det.push({ t: 'box', x: tw * sr(0.12, 0.3), y: th * sr(0.12, 0.3), w: tw * 0.25, h: th * 0.2 });
    if (srand() < 0.5) b.det.push({ t: 'box', x: tw * 0.6, y: th * 0.6, w: tw * 0.22, h: th * 0.2 });
    addSolid(b.x0, b.y0, b.x1, b.y1);
    return b;
  };
  const q = srand();
  if (q < 0.3) {   // one slim landmark tower in a plaza
    const tw = sr(120, 160), th = sr(120, 160);
    put(cx - tw / 2 + sr(-30, 30), cy - th / 2 + sr(-30, 30), tw, th, sr(260, 380));
  } else {         // two or three towers in the corners of the lot
    const quads = [[I.x0, I.y0], [cx, I.y0], [I.x0, cy], [cx, cy]];
    for (let k = quads.length - 1; k > 0; k--) { const j = Math.floor(srand() * (k + 1)); [quads[k], quads[j]] = [quads[j], quads[k]]; }
    const n = q < 0.7 ? 2 : 3;
    for (let k = 0; k < n; k++) {
      const [qx, qy] = quads[k], tw = sr(qw * 0.55, qw - 26), th = sr(qh * 0.55, qh - 26);
      put(qx + sr(13, qw - tw - 13), qy + sr(13, qh - th - 13), tw, th, sr(130, 290));
    }
  }
  for (let k = 0; k < 10; k++) { const tx = sr(I.x0 + 16, I.x1 - 16), ty = sr(I.y0 + 16, I.y1 - 16); if (solidAt(tx, ty) || circAt(tx, ty, 26)) continue; addTree(tx, ty, sr(14, 19)); }
  lamps.push({ x: cx + 22, y: cy + 22 });
}
function genMall(r, label) {
  const I = r.in, h = I.y1 - I.y0;
  makeCivic(I.x0 + 14, I.y0 + 14, I.x1 - 14, I.y0 + h * 0.6, 52, { roof: '#3d4450', wall: '#dfe3ea', label, labelColor: '#1aa3ff', deco: 'stripe', det: [{ t: 'box', x: 30, y: 24, w: 40, h: 26 }, { t: 'ac', x: 120, y: 40, w: 10, h: 8 }] });
  r.yard = 'asphalt';
  r.bays = [];
  for (let x = I.x0 + 20; x + 30 <= I.x1 - 20; x += 32) {
    r.bays.push({ x, y: I.y1 - 8 - 54, w: 30, h: 54, top: false });
    if (srand() < 0.55) { const t = srand(); spots.push({ x: x + 15, y: I.y1 - 35, a: -Math.PI / 2, type: t < 0.12 ? 'sport' : t < 0.45 ? 'hatch' : t < 0.6 ? 'taxi' : 'sedan' }); }
  }
}
function genPort(r) {
  const I = r.in, cx = (I.x0 + I.x1) / 2;
  r.yard = 'asphalt';
  // a warehouse along the north side
  makeCivic(I.x0 + 20, I.y0 + 16, I.x0 + 300, I.y0 + 120, 40, { roof: '#7d8691', wall: '#c9ccd1', label: 'KHO CẢNG', labelColor: '#ffd23f' });
  // container stacks in blocks, with aisles wide enough to drive through
  r.stacks = [];
  for (let by = I.y0 + 170; by + 100 <= I.y1 - 30; by += 150) {
    for (let bx = I.x0 + 30; bx + 64 <= I.x1 - 30; bx += 84) {
      if (srand() < 0.12) continue;
      for (let row = 0; row < 3; row++) {
        const y0 = by + row * 30, lv = 1 + Math.floor(srand() * 3);
        const b = newB({ kind: 'container', x0: bx, y0, x1: bx + 64, y1: y0 + 26, z: lv * 26, lv, wall: spick(BOX_COLORS), roof: '#8a8d93', cols: [] });
        for (let k = 0; k < lv; k++) b.cols.push(spick(BOX_COLORS));
      }
      addSolid(bx, by, bx + 64, by + 86);   // one block for all three rows, so nobody slips into the gaps
    }
  }
  // two gantry cranes over the stacks (only their legs block)
  for (const u of [0.3, 0.72]) {
    const x = lerp(I.x0, I.x1, u), b = newB({ kind: 'crane', x0: x - 26, y0: I.y0 + 150, x1: x + 26, y1: I.y1 - 20, z: 130, wall: '#e0a526', roof: '#e0a526' });
    for (const lx of [b.x0, b.x1]) for (const ly of [b.y0, b.y1]) addCirc(lx, ly, 5, 'post');
  }
  for (const [x, y] of [[I.x0 + 10, I.y0 + 140], [I.x1 - 10, I.y0 + 140], [I.x0 + 10, I.y1 - 10], [I.x1 - 10, I.y1 - 10]]) lamps.push({ x, y, big: true });
  for (let k = 0; k < 3; k++) spots.push({ x: cx + 60 + k * 40, y: I.y0 + 140, a: 0, type: 'hatch' });
}

withRng(6607, () => {
  const C = EAST.cols, Rw = EAST.rows, NX = C + 1;
  // plots bigger than one lot: [k0, l0, k1, l1, type, map label]
  const PLOTS = [[1, 1, 2, 2, 'downtown', 'QUẢNG TRƯỜNG MỚI'], [1, 4, 2, 5, 'park', 'CÔNG VIÊN BỜ ĐÔNG'], [2, 8, 3, 9, 'port', 'CẢNG CONTAINER'], [0, 6, 0, 6, 'mall', 'SIÊU THỊ'], [3, 4, 3, 4, 'parking', 'BÃI XE ĐÔNG']];
  const plotOf = new Array(C * Rw).fill(-1);
  PLOTS.forEach((p, n) => { for (let l = p[1]; l <= p[3]; l++) for (let k = p[0]; k <= p[2]; k++) plotOf[k + l * C] = n; });
  const same = (k0, l0, k1, l1) => k0 >= 0 && k1 >= 0 && l0 >= 0 && l1 >= 0 && k0 < C && k1 < C && l0 < Rw && l1 < Rw && plotOf[k0 + l0 * C] >= 0 && plotOf[k0 + l0 * C] === plotOf[k1 + l1 * C];

  // crossroads and streets
  const nid = [];
  for (let b = 0; b <= Rw; b++) for (let a = 0; a <= C; a++) {
    const x = EAST.x0 + a * CELL, y = EAST.y0 + b * CELL;
    const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, xg: true, east: true };
    nodes.push(n); ENODES.push(n); nid.push(n.id);
  }
  const link = (A, B, o) => {
    A.nb.push(B.id); B.nb.push(A.id);
    edges.push(Object.assign({ a: A.id, b: B.id, h: A.y === B.y, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false }, o));
  };
  for (let b = 0; b <= Rw; b++) for (let a = 0; a < C; a++) if (!same(a, b - 1, a, b)) link(nodes[nid[a + b * NX]], nodes[nid[a + 1 + b * NX]]);
  for (let b = 0; b < Rw; b++) for (let a = 0; a <= C; a++) if (!same(a - 1, b, a, b)) link(nodes[nid[a + b * NX]], nodes[nid[a + (b + 1) * NX]]);
  // the two bridges from the city's east edge
  for (const c of SEA_ROWS) {
    const city = nodes[nearestNode(SPAN, c)], e = nodes[nid[(c - EAST.y0) / CELL * NX]];
    link(city, e, { bridge: true, deck: true });
    EBRIDGES.push({ y: c, x0: SPAN + SHORE, x1: EAST.x0 - SHORE });
  }
  for (const n of ENODES) n.lit = n.nb.length >= 3;

  // lots: one region per plot or single lot, shaped like the city's
  const regionFor = (k0, l0, k1, l1, type, label) => {
    const g = { x0: EAST.x0 + k0 * CELL, y0: EAST.y0 + l0 * CELL, x1: EAST.x0 + (k1 + 1) * CELL, y1: EAST.y0 + (l1 + 1) * CELL };
    const r = { id: regions.length, i0: 100 + k0, j0: 100 + l0, i1: 100 + k1, j1: 100 + l1, g, type, label: label || null, bound: EBOUND, east: true };
    r.in = { x0: g.x0 + MARG, y0: g.y0 + MARG, x1: g.x1 - MARG, y1: g.y1 - MARG };
    r.cx = (g.x0 + g.x1) / 2; r.cy = (g.y0 + g.y1) / 2;
    r.loop = { x0: r.in.x0 - PW, y0: r.in.y0 - PW, x1: r.in.x1 + PW, y1: r.in.y1 + PW };
    regions.push(r); landRegions.push(r); EREGIONS.push(r);
    for (let l = l0; l <= l1; l++) for (let k = k0; k <= k1; k++) ELOT[k + l * C] = r;
    return r;
  };
  for (const p of PLOTS) regionFor(...p);
  for (let l = 0; l < Rw; l++) for (let k = 0; k < C; k++) if (!ELOT[k + l * C]) regionFor(k, l, k, l, srand() < 0.55 ? 'tower' : 'block');
  for (const r of EREGIONS) {
    switch (r.type) {
      case 'block': genBlock(r); break;
      case 'tower': genTowers(r); break;
      case 'park': genPark(r); break;
      case 'downtown': genDowntown(r); break;
      case 'parking': genParking(r, false); break;
      case 'mall': genMall(r, r.label); break;
      case 'port': genPort(r); break;
    }
  }

  // street trees, lamps, night lights and traffic signals (same rules as the old city)
  for (const r of EREGIONS) if (r.alley) { const a = r.alley; if (a.h) { const y = (a.y0 + a.y1) / 2; alleyMouths.push([a.x0 - 14, y], [a.x1 + 14, y]); } else { const x = (a.x0 + a.x1) / 2; alleyMouths.push([x, a.y0 - 14], [x, a.y1 + 14]); } }
  const eEdges = edges.filter(e => nodes[e.a].east && nodes[e.b].east);
  for (const e of eEdges) {
    if (srand() > 0.5) continue;
    for (const side of [-1, 1]) {
      const rg = regionAtPoint((e.x0 + e.x1) / 2 + (e.h ? 0 : side * (MARG + 30)), (e.y0 + e.y1) / 2 + (e.h ? side * (MARG + 30) : 0));
      if (rg && ['parking', 'mall', 'port'].includes(rg.type)) continue;
      for (let s = MARG + 32; s <= CELL - MARG - 32; s += 76) {
        const x = e.h ? e.x0 + s : e.x0 + side * (RW + 5), y = e.h ? e.y0 + side * (RW + 5) : e.y0 + s;
        if (solidAt(x, y) || nearAlleyMouth(x, y)) continue;
        addTree(e.h ? x : e.x0 + side * (CRW + 5.5), e.h ? e.y0 + side * (CRW + 5.5) : y, sr(18, 24));
      }
    }
  }
  const lamp0 = lamps.length;
  for (const n of ENODES) {
    if (!n.nb.length) continue;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = n.x + sx * (CRW + 7), y = n.y + sy * (CRW + 7); if (!solidAt(x, y)) lamps.push({ x, y }); }
    lights.push({ x: n.x, y: n.y, r: n.lit ? 190 : 160 });
  }
  for (const e of eEdges) {
    const side = (e.a % 2) ? 1 : -1;
    const x = e.h ? (e.x0 + e.x1) / 2 : e.x0 + side * (CRW + 5), y = e.h ? e.y0 + side * (CRW + 5) : (e.y0 + e.y1) / 2;
    if (!solidAt(x, y)) lamps.push({ x, y });
  }
  for (const b of EBRIDGES) for (let x = b.x0 + 60, k = 0; x < b.x1 - 20; x += 150, k++) {
    const side = k % 2 ? 1 : -1, y = b.y + side * (RW - 5);
    lamps.push({ x, y, a: side > 0 ? -Math.PI / 2 : Math.PI / 2 }); lights.push({ x, y: b.y, r: 140 });
  }
  for (let k = lamp0; k < lamps.length; k++) {
    const L = lamps[k]; if (L.a !== undefined) continue;
    if (L.big) { lights.push({ x: L.x, y: L.y, r: 260 }); continue; }
    const nn = nodes[nearestNode(L.x, L.y)];
    if (nn && dist(L.x, L.y, nn.x, nn.y) < RW * 2) continue;
    lights.push({ x: L.x, y: L.y, r: 120 });
  }
  // signals: the new crossroads, plus the bridge approaches into the city's edge crossroads
  const signal = (n, o) => { const tx = Math.sign(n.x - o.x), ty = Math.sign(n.y - o.y), rx = -ty, ry = tx; signals.push({ x: n.x - tx * (CRW + 10) + rx * (CRW + 7), y: n.y - ty * (CRW + 10) + ry * (CRW + 7), node: n, axis: ty === 0 ? 'h' : 'v', a: Math.atan2(ty, tx) }); };
  for (const n of ENODES) if (n.lit) for (const k of n.nb) signal(n, nodes[k]);
  for (const n of nodes) if (!n.xg && n.lit) for (const k of n.nb) if (nodes[k].xg) signal(n, nodes[k]);
  // promenade palms
  for (let s = 60; s < 2 * (EBOUND.x1 - EBOUND.x0 + EBOUND.y1 - EBOUND.y0); s += 124) {
    loopPos({ x0: EBOUND.x0 + 42, y0: EBOUND.y0 + 42, x1: EBOUND.x1 - 42, y1: EBOUND.y1 - 42 }, s, _lp);
    const x = _lp.x, y = _lp.y;
    if (solidAt(x, y) || (x < EAST.x0 && (nearCause(y, 30) || Math.abs(y - AVE_Y) < RW + 30))) continue;
    const pr = sr(16, 21), prot = srand() * TAU;
    if (y > EAST.y1 && Math.abs(x - SBR[1]) < RW + 30) continue;   // (the bridge to the south came later: the draws above still happen)
    if (y < EAST.y0 && Math.abs(x - NBR[1]) < RW + 30) continue;   // (and the bridge to the north, later again)
    if (MERGED && (((y < EAST.y0 || y > EAST.y1) && Math.abs(x - Math.round(x / CELL) * CELL) < RW + 30) || (x < EAST.x0 && Math.abs(y - Math.round(y / CELL) * CELL) < RW + 30))) continue;   // (one landmass, 1f-merge.js)
    palms.push({ x, y, r: pr, rot: prot }); addCirc(x, y, 4, 'palm');
  }
});
EAST_READY = true;
