/* =====================================================================
   3y5-baixe.js: car parks as they really look (islands with twin lamps and trees, a tin roof over the motorbikes, a ticket booth
   with a barrier) and the painted side walls of the houses: old advertisements, murals, air conditioners and drain pipes.
   Everything is static: car parks go into the chunk meshes, all paintings are one mesh with one picture.
   ===================================================================== */
const BX_C = { conc: [0.62, 0.61, 0.58, 7], steel: [0.6, 0.62, 0.63, 18], blue: [0.16, 0.35, 0.58, 18], tin: [0.55, 0.62, 0.66, 12], red: [0.72, 0.13, 0.1, 18], white: [0.88, 0.88, 0.85, 18], soil: [0.34, 0.26, 0.19, 5], line: [0.86, 0.85, 0.8, 1] };
function buildDoXe() {
  for (const r of regions) {
    if (r.type !== 'parking' || !r.isl) continue; const I = r.in, cy = (I.y0 + I.y1) / 2, Y = BASEY, C = BX_C, at = (x, y) => chunkAt(x, y).g;
    const near = (x, y, m) => HON.wash.some(w => Math.abs(w.x - x) < 17 + m && Math.abs(w.y - y) < 35 + m);
    bxNumberedBays(r, C);
    // islands: a kerb, earth, low plants
    for (const x of r.isl) {
      const g = at(x, cy).solid, k = [0.8, 0.79, 0.75, 7]; g.box(x - 18, Y, cy - 5, x + 18, Y + 1.5, cy + 5, k); g.flat(x - 16.8, cy - 3.8, x + 16.8, cy + 3.8, Y + 1.56, C.soil);
      bxGarden(x, cy, Y, hash3(x, cy | 0, 129));
      const rnd = mulberry32(x * 7 | 0); for (let i = 0; i < 9; i++) { const u = x - 15 + rnd() * 30; if (Math.abs(u - x) < 3) continue; prPut(rnd() < 0.5 ? 'pot1' : 'pot2', u, Y + 1.55, cy + (rnd() - 0.5) * 5, rnd() * TAU, 0.75 + rnd() * 0.3); }
      for (const s of [-1, 1]) { g.box(x + s * 17.4 - 0.5, Y, cy - 5.1, x + s * 17.4 + 0.65, Y + 1.55, cy + 5.1, [0.85, 0.66, 0.1, 7]); }
    }
    // painted lines: a middle row on both sides of the islands' line, arrows in the lanes
    const g0 = (x, y) => at(x, y).ground; for (let x = I.x0 + 60; x <= I.x1 - 60; x += 32) { if (r.isl.some(q => Math.abs(q - x) < 21) || near(x, cy, 4)) continue; g0(x, cy).flat(x - 0.8, cy - 27, x + 0.8, cy + 27, Y + 0.05, C.line); }
    const arrow = (x, y, s) => { if (near(x, y, 16)) return; const g = g0(x, y); g.flat(Math.min(x, x - s * 14), y - 0.9, Math.max(x, x - s * 14), y + 0.9, Y + 0.05, C.line); g.tri([x, Y + 0.05, y - 3.4], [x, Y + 0.05, y + 3.4], [x + s * 8, Y + 0.05, y], C.line, [0, 1, 0]); };
    for (const q of [0.3, 0.7]) { arrow(lerp(I.x0, I.x1, q), I.y0 + 92, 1); arrow(lerp(I.x0, I.x1, q), I.y1 - 92, -1); }
    // wheel stops at the heads of the bays
    for (const b of r.bays) { const y = b.top ? b.y + 3 : b.y + b.h - 3; at(b.x, y).solid.box(b.x + 7, Y, y - 0.8, b.x + b.w - 7, Y + 1.1, y + 0.8, [0.75, 0.7, 0.3, 7]); }
    // the motorbikes' roof (the row at x0 + 22, 3 units apart from the kerb): steel posts, a sheet of corrugated tin
    const mx = I.x0 + 22, y0 = I.y0 + 72, y1 = I.y1 - 72, n = Math.max(2, Math.round((y1 - y0) / 41)); if (spots.some(s => s.type === 'moto' && Math.abs(s.x - mx) < 2)) {
      for (let k = 0; k <= n; k++) { const y = lerp(y0, y1, k / n), g = at(mx, y).solid; for (const s of [-1, 1]) { const x = mx + s * 13.5, h = s < 0 ? 24.4 : 27.6; g.cyl(x, y, Y, h, 0.55, 8, C.blue, C.blue); g.box(x - 1.3, Y, y - 1.3, x + 1.3, Y + 0.7, y + 1.3, C.conc); } plank(g, mx - 14.5, 24.6, y, 0, -Math.atan2(3.2, 27), 29.4, 0.7, 0.9, C.blue); }
      for (let k = 0; k < n; k++) { const a = lerp(y0, y1, k / n) - (k ? 0 : 2.5), b = lerp(y0, y1, (k + 1) / n) + (k < n - 1 ? 0 : 2.5), g = at(mx, (a + b) / 2).solid, x0 = mx - 16.5, x1 = mx + 16.5, h0 = 25.1, h1 = 29; g.quad([x0, h0, a], [x1, h1, a], [x1, h1, b], [x0, h0, b], [-0.12, 0.99, 0], C.tin); g.quad([x0, h0 - 0.12, a], [x1, h1 - 0.12, a], [x1, h1 - 0.12, b], [x0, h0 - 0.12, b], [0.12, -0.99, 0], C.tin.map((v, i) => i < 3 ? v * 0.62 : v)); g.box(x1 - 0.4, h1 - 1.6, a, x1 + 0.1, h1 + 0.2, b, C.blue); }
      const ch = chunkAt(mx, cy); ch.g.solid.box(mx + 16.4, 29.6, cy - 15, mx + 16.8, 34.8, cy + 15, C.white); pvText(ch, 'GIỮ XE MÁY 5K', '#1f5fb0', 'shop', mx + 17, 32.2, cy, 0, -1, 29, 4.7);
    }
  }
}
// Marks worn into the lot, stamped directly into the chunk rather than a
// screen layer. The two rows face opposite directions for drivers entering.
function bxNumberedBays(r, C) {
  const { x0, x1, y0, y1 } = r.in, Y = BASEY, rnd = mulberry32(hash3(x0 | 0, y0 | 0, 63));
  const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  const segments = [[0,0,3,0.54],[2.5,0.54,3,2.7],[2.5,3.24,3,5.4],[0,5.4,3,5.94],[0,3.24,0.5,5.4],[0,0.54,0.5,2.7],[0,2.7,3,3.24]];
  const charcoal = [0.12, 0.13, 0.14, 1], amber = [0.93, 0.68, 0.16, 1];
  r.bays.forEach((b, i) => {
    const x = b.x + b.w / 2, s = b.top ? 1 : -1, z = b.top ? b.y + b.h : b.y;
    const { ground: g, solid } = chunkAt(x, z).g, c = mat(shade(C.line, 0.68 + rnd() * 0.22), 1);
    const mark = (u, v, w, h, col) => g.flat(x + s * u, z + s * v, x + s * w, z + s * h, Y + 0.08, col);
    const digit = (u, k) => segments.forEach(([a, d, w, h], q) => {
      if (masks[k] & (1 << q)) mark(u + a, d - 8, u + w, h - 8, c);
    });
    digit(-3.6, Math.floor((i + 1) / 10) % 10); digit(0.6, (i + 1) % 10);
    for (const u of [-15, 10]) mark(u, -0.75, u + 5, 0.75, c);
    // Cast rubber on concrete stops with reflective stripes.
    const zz = z + s * (3 - b.h);
    for (const u of [-5.4, 0, 5.4]) {
      solid.box(x + u - 1.3, Y + 0.18, zz - 0.83, x + u + 1.3, Y + 1.16, zz + 0.83, charcoal, amber);
    }
    // Old engine oil stains, soft edges interpolated in the vertex colours.
    if (rnd() < 0.74) {
      const cx = x + rnd() * 5 - 2.5, cz = z - s * (b.h - 12 - rnd() * 10);
      const n = 9, edge = cc('lot'), stain = mat(shade(edge, 0.56 + rnd() * 0.25), 1);
      const ring = Array.from({ length: n }, (_, k) => {
        const a = k * TAU / n, r0 = 3 + rnd() * 5;
        return [Math.cos(a) * r0, Math.sin(a) * r0 * 0.76];
      });
      const point = (k, f) => [cx + ring[k % n][0] * f, Y + 0.046, cz + ring[k % n][1] * f];
      for (let k = 0; k < n; k++) {
        g.quadC(point(k, 1), point(k + 1, 1), point(k + 1, 0.38), point(k, 0.38), [0, 1, 0], edge, edge, stain, stain);
        g.tri(point(k, 0.38), point(k + 1, 0.38), point(k, 0), stain, [0, 1, 0]);
      }
    }
  });
  // Modular surface drains and narrow safety hatching at the ends of the aisles.
  for (const [z, s] of [[y0 + 67, 1], [y1 - 67, -1]]) {
    for (let u = x0 + 12; u < x1 - 24; u += 12) {
      const g = chunkAt(u, z).g.ground;
      g.flat(u, z - 0.85, u + 11.9, z + 0.85, Y + 0.052, charcoal);
      for (let v = 0; v < 8; v++) g.flat(u + v * 1.5, z - 0.78, u + v * 1.5 + 0.5, z + 0.78, Y + 0.086, C.steel);
    }
    for (let v = 4; v <= 50; v += 6) {
      const g = chunkAt(x1 - 7, z).g.ground;
      const q = (a, b) => [x1 - a, Y + 0.06, z - s * (b + a * 0.65)];
      g.quad(q(2, v), q(12, v), q(12, v + 2.1), q(2, v + 2.1), [0, 1, 0], amber);
    }
  }
}

// Long leaves spill out of the bed; put the existing plant scans on the soil,
// with a broken low layer between their pots and a bronze edge on the kerb.
function bxGarden(x, z, Y, seed) {
  const g = chunkAt(x, z).g, rnd = mulberry32(seed);
  for (const s of [-1, 1]) {
    g.solid.box(x - 16.8, Y + 0.19, z + s * 5 - 0.1, x + 16.8, Y + 1.15, z + s * 5 + 0.1, [0.41, 0.35, 0.27, 18]);
    g.glow.box(x - 15.5, Y + 1.05, z + s * 5 - 0.14, x + 15.5, Y + 1.24, z + s * 5 + 0.14, [1, 0.73, 0.38]);
    if (!LEAF.on) continue;
    for (let k = 0; k < 8; k++) {
      const xx = x - 14 + 4 * k + rnd(), zz = z + s * (1.6 + rnd()), h = 2.7 + rnd() * 2.5;
      const a = (rnd() - 0.5) * 1.1, l = 2 + rnd() * 1.8;
      const c = k % 3 ? [0.49, 0.67, 0.27] : [0.69, 0.71, 0.29];
      leafCard(g.leaf, xx, Y + 1.5 + h / 2, zz, l * Math.cos(a), 0, l * Math.sin(a), 0, h / 2, s * 0.82,
        'bush', 0, () => [0, 0.88, s * 0.47], (X, V, Z, p) => p > 1 ? c : shade(c, 0.47), p => p > 1 ? 0.06 : 0);
    }
  }
}

// the ticket booth: a low wall, windows all round, a roof with eaves, the board, a barrier on the way in, a stool and a fan
function bxBooth(b, S, ch) {
  const x0 = b.x0 + 3, x1 = b.x1 - 3, z0 = b.y0 + 3, z1 = b.y1 - 3, Y = BASEY, C = BX_C, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = [0.86, 0.83, 0.72, 6], fr = [0.2, 0.4, 0.62, 18], gl = [0.32, 0.45, 0.52, 21];
  S.box(b.x0, Y, b.y0, b.x1, Y + 1.3, b.y1, C.conc); S.box(x0, Y + 1.3, z0, x1, 10, z1, w); S.box(x0 - 0.3, 9.6, z0 - 0.3, x1 + 0.3, 10.4, z1 + 0.3, C.conc);
  if (benWeight(cx,cz) > 0) {
    S.box(x0+4,10.4,z0+.6,x1-.6,21,z1-.6,gl);
    S.box(x0+.6,10.4,cz,x0+4,21,z1-.6,gl);
    for(let i=0;i<4;i++) S.box(x0+.44,18+i*.68,z0+.5,x0+1.2,18.4+i*.68,cz,C.steel);
  } else S.box(x0 + 0.6, 10.4, z0 + 0.6, x1 - 0.6, 21, z1 - 0.6, gl);
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [cx, z0], [cx, z1], [x0, cz], [x1, cz]]) S.box(x - 0.8, 10.4, z - 0.8, x + 0.8, 21, z + 0.8, fr);
  S.box(x0 - 0.2, 20.4, z0 - 0.2, x1 + 0.2, 23.4, z1 + 0.2, w); S.box(b.x0 - 2.5, 23.4, b.y0 - 2.5, b.x1 + 2.5, 24.6, b.y1 + 2.5, [0.7, 0.24, 0.17, 12]); S.box(b.x0 - 1, 24.6, b.y0 - 1, b.x1 + 1, 25.4, b.y1 + 1, [0.62, 0.2, 0.15, 12]);
  S.box(cx - 3.4, Y + 1.3, z0 - 0.35, cx + 3.4, 20, z0 + 0.2, [0.3, 0.42, 0.5, 18]); S.box(cx + 2.2, 10, z0 - 0.7, cx + 2.7, 11.4, z0 - 0.3, C.steel);   // the door
  for (const s of [-1, 1]) { const x = s < 0 ? b.x0 - 2.7 : b.x1 + 2.7; S.box(x - 0.25, 25.2, cz - 14, x + 0.25, 31.4, cz + 14, C.white); pvText(ch, 'BÃI ĐỖ XE 24/24', '#c23030', 'shop', x + s * 0.4, 28.3, cz, 0, -s, 27, 5.6); }
  prPut('ac', x1 - 6, 13.5, z1 + 0.4, Math.PI / 2, 0.9); prPut('chair', x0 - 5, Y, cz + (benWeight(cx,cz)>0 ? 6.75 : 6), 2.6, 1); prPut('bin', x0 - 4, Y, z0 - 3, 0.4, 1); prPut('planter', b.x0 - 6, Y, b.y1 + 2, 0, 1);
  // a barrier, raised: nothing here ever stops the traffic
  const bx = b.x0 - 3, bz = b.y0 - 12; S.box(bx - 1.6, Y, bz - 1.6, bx + 1.6, 9.6, bz + 1.6, [0.86, 0.5, 0.08, 18]); const n = 9, a = 1.18, L = 40; for (let k = 0; k < n; k++) { const u = (k + 0.5) * L / n; plank(S, bx, 9 + u * Math.sin(a), bz - 1.9 - u * Math.cos(a), -Math.PI / 2, a, L / n, 0.7, 1.1, k % 2 ? C.white : C.red); }
  prPut('barrier', b.x0 - 14, Y, b.y1 + 16, 0.2, 1); hgMark(b.x0, b.y0, b.x1, b.y1, 26);
}

/* ---------- painted walls ---------- */
const TTG = { m: null, tex: null, n: 0, st: 0, W: 512, H: 384, CX: 4, CY: 3 };
// the flat part of a house model's side (s: -1 left, 1 right): { x, z0, z1, y0, y1 } in the model's metres
const TT_S = {};
function ttSide(name, s) {
  const key = name + s; if (TT_S[key] !== undefined) return TT_S[key];
  const D = kitData(name), q = 0.25, W = Math.ceil(D.size[2] / q), H = Math.ceil(D.size[1] / q), d = new Float32Array(W * H).fill(-1e6), { P, I } = D;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], X = i => (P[i + 2] - D.mn[2]) / q, Yy = i => (P[i + 1] - D.mn[1]) / q, ax = X(a), ay = Yy(a), bx = X(b), by = Yy(b), cx = X(c), cy = Yy(c), den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-6) continue;
    for (let j = Math.max(0, Math.floor(Math.min(ay, by, cy))); j < Math.min(H, Math.ceil(Math.max(ay, by, cy))); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i < Math.min(W, Math.ceil(Math.max(ax, bx, cx))); i++) {
      const px = i + 0.5, py = j + 0.5, u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den, w = 1 - u - v; if (u < -0.01 || v < -0.01 || w < -0.01) continue;
      const x = s * (u * P[a] + v * P[b] + w * P[c]), k = j * W + i; if (x > d[k]) d[k] = x;
    }
  }
  // the biggest rectangle of one depth (rows from 2.5 m up)
  const cnt = new Map(); for (const v of d) if (v > -1e5) { const k = Math.round(v * 20); cnt.set(k, (cnt.get(k) || 0) + 1); } const lv = [...cnt].sort((a, b) => b[1] - a[1])[0]; let best = null;
  if (lv) { const x = lv[0] / 20, h = new Int32Array(W); for (let j = Math.ceil(2.5 / q); j < H; j++) { for (let i = 0; i < W; i++) h[i] = Math.abs(d[j * W + i] - x) < 0.04 ? h[i] + 1 : 0; for (let i = 0; i < W; i++) { let m = h[i]; for (let k = i; k < W && m; k++) { m = Math.min(m, h[k]); const A = Math.min(k - i + 1, m * 2.2) * m; if (!best || A > best.A) best = { A, x: s * x, z0: D.mn[2] + i * q, z1: D.mn[2] + (k + 1) * q, y0: D.mn[1] + (j - m + 1) * q, y1: D.mn[1] + (j + 1) * q }; } } } }
  return (TT_S[key] = best && best.z1 - best.z0 > 3 && best.y1 - best.y0 > 2.2 ? best : null);
}
function buildTranhTuong() {
  if (!PR.on || !KH.all.length) return; const g = new Geo(true), white = [0.86, 0.86, 0.84], grey = rgb01('#8d9194'), pvc = rgb01('#d8d8d2'); let last = -1;
  for (const h of KH.all) {
    const o = h.o; if (!o.vn || h.name === 'vn_dangxay') continue;
    for (const s of [-1, 1]) {
      const F = ttSide(h.name, s); if (!F) continue; const M = h.M, w = (x, y, z) => [M[0] * x + M[2] * z + M[3], M[5] * y + M[7], M[8] * x + M[10] * z + M[11]], nx = h.ux[0] * s, nz = h.ux[1] * s, zm = (F.z0 + F.z1) / 2, c = w(F.x, 0, zm), len = (F.z1 - F.z0) * h.sF, hi = (F.y1 - F.y0) * h.sY;
      // seen from a street: nothing stands before it, a road runs within some 90 units
      let open = true; for (const u of [-0.35, 0, 0.35]) for (const d of [6, 14, 26]) if (solidAt(c[0] + nx * d + h.f[0] * len * u, c[2] + nz * d + h.f[1] * len * u)) open = false; if (!open) continue;
      let road = false; for (let d = 20; d < 100 && !road; d += 10) { const x = c[0] + nx * d, y = c[2] + nz * d; road = PV.asphalt(x, y) || x > 0 && y > 0 && x < EBOUND.x1 && y < SPAN && surfaceAt(x, y) === SURF.road; } if (!road) continue;
      const rnd = mulberry32((hash3(c[0] | 0, c[2] | 0, 313) >>> 0) + 3), SG = chunkAt(c[0], c[2]).g.solid, P = (u, v, e) => { const q = w(F.x, F.y0 + (F.y1 - F.y0) * v, F.z0 + (F.z1 - F.z0) * u); return [q[0] + nx * e, q[1], q[2] + nz * e]; }, out = Math.atan2(nz, nx);
      TTG.n++; let u0 = 0.04, u1 = 0.96;
      // a drain pipe and a bundle of cables near one edge
      if (rnd() < 0.75) { const u = rnd() < 0.5 ? 0.03 : 0.97, p = P(u, 0, 0.7), c2 = rnd() < 0.5 ? pvc : grey, top = P(0, 1, 0)[1]; SG.cyl(p[0], p[2], M[7], top, 0.5, 6, c2, c2); for (let y = 12; y < top; y += 19) SG.cyl(p[0], p[2], y, y + 1.2, 0.66, 6, c2, c2); if (u < 0.5) u0 = 0.09; else u1 = 0.91; }
      const st = dist2(c[0], c[2], START.x, START.y) < 430 * 430;   // (round the car park where the game begins there is always something to look at)
      if ((rnd() < (len > 80 && hi > 80 ? 0.84 : 0.66) || st) && len > 26) {
        let k = Math.floor(rnd() * 12); if (st && nx < -0.5) k = 6 + TTG.st++ % 6; else if (k === last) k = (k + 5) % 12; last = k; const W = (u1 - u0) * len, sc = Math.min(W * (0.72 + rnd() * 0.25) / 4, hi * (0.72 + rnd() * 0.2) / 3, st ? 25 : 21), pw = sc * 4 / len, ph = sc * 3 / hi, a = u0 + (u1 - u0 - pw) * rnd(), b = Math.min(1 - ph, rnd() * 0.25), t = k % 4, r = Math.floor(k / 4), U0 = (t + 0.004) / 4, U1 = (t + 0.996) / 4, V0 = (r + 0.004) / 3, V1 = (r + 0.996) / 3;
        // seen from outside the left of the picture must be on the viewer's left
        const L = P(a, b, 0.22), R = P(a + pw, b, 0.22), LT = P(a, b + ph, 0.22), RT = P(a + pw, b + ph, 0.22), flip = (R[0] - L[0]) * -nz + (R[2] - L[2]) * nx > 0;
        const uv = flip ? [U1, V1, U0, V1, U0, V0, U1, V0] : [U0, V1, U1, V1, U1, V0, U0, V0], sh = 0.8 + rnd() * 0.2; g.quad(L, R, RT, LT, [nx, 0, nz], white.map(v => v * sh), uv);
        if (rnd() < 0.5) prPut('ac', ...P(a > 0.4 ? a * 0.5 : Math.min(0.95, a + pw + (1 - a - pw) * 0.5), 0.3 + rnd() * 0.5, 2), out, 1, 0.8 + rnd() * 0.2);
      } else { const n = 1 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) prPut('ac', ...P(0.15 + rnd() * 0.7, 0.1 + (i + rnd() * 0.6) / n * 0.75, 2), out, 1, 0.8 + rnd() * 0.2); }
    }
  }
  if (!g.ic) return; TTG.m = glMesh(g); TTG.tex = glTex(ttPaint(), false, true);
}
// twelve pictures: six old advertisements, six murals
function ttPaint() {
  const k = LOWEND ? 0.5 : 1, W = 512, H = 384, c = cnv(W * 4 * k, H * 3 * k), g = c.getContext('2d'), FT = f => '900 ' + f + 'px "Arial Black", Arial, sans-serif', TX = (s, x, y, f, col, o = {}) => { let q = f; g.font = (o.f || FT)(q); const m = g.measureText(s).width, mx = o.w || 470; if (m > mx) { q *= mx / m; g.font = (o.f || FT)(q); } g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.s) { g.lineJoin = 'round'; g.lineWidth = o.l || 8; g.strokeStyle = o.s; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
  const patch = (col, y0 = 20, y1 = 364) => { const r = mulberry32(col.charCodeAt(1) * 31 + y0); g.fillStyle = col; g.beginPath(); g.moveTo(14, y0 + r() * 8); for (let x = 14; x <= 498; x += 22) g.lineTo(x, y0 + r() * 9); for (let y = y0; y <= y1; y += 26) g.lineTo(498 - r() * 9, y); for (let x = 498; x >= 14; x -= 22) g.lineTo(x, y1 - r() * 9); for (let y = y1; y >= y0; y -= 26) g.lineTo(14 + r() * 9, y); g.fill(); };
  const el = (x, y, a, b, col, r = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); }, pl = (col, ...p) => { g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }, grad = (...s) => { const q = g.createLinearGradient(0, 14, 0, 370); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; }, area = f => { g.save(); g.beginPath(); g.rect(14, 14, 484, 356); g.clip(); g.fillStyle = f; g.fillRect(0, 0, W, H); };
  const person = (x, y, s, shirt, hat) => { pl(shirt, x - 9 * s, y - 34 * s, x + 9 * s, y - 34 * s, x + 12 * s, y, x - 12 * s, y); pl('#2b2622', x - 9 * s, y, x + 9 * s, y, x + 7 * s, y + 26 * s, x - 7 * s, y + 26 * s); el(x, y - 42 * s, 7 * s, 8 * s, '#e0b48a'); if (hat) pl('#ecd9a4', x - 19 * s, y - 43 * s, x, y - 62 * s, x + 19 * s, y - 43 * s); }, lotus = (x, y, s, col) => { for (const [a, l] of [[-0.95, 30], [0.95, 30], [-0.5, 38], [0.5, 38], [0, 42]]) { g.save(); g.translate(x, y); g.rotate(a); el(0, -l * s * 0.55, 10 * s, l * s * 0.55, col); g.strokeStyle = 'rgba(160,40,80,0.5)'; g.lineWidth = 1.5; g.stroke(); g.restore(); } }, leaf = (x, y, a, b, col) => { el(x, y, a, b, col); g.strokeStyle = 'rgba(230,255,220,0.35)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * a * 0.9, y + Math.sin(t) * b * 0.9); g.stroke(); } };
  const D = [
    () => { patch('#ded9cb'); TX('KHOAN CẮT', 256, 105, 78, '#b3261c'); TX('BÊ TÔNG', 256, 195, 92, '#b3261c'); g.fillStyle = '#1d4f91'; g.fillRect(40, 258, 432, 74); TX('GỌI LÀ CÓ · 24/24', 256, 297, 44, '#f3efe2', { w: 400 }); },
    () => { patch('#1c5b9e'); TX('SƠN NHÀ ĐẸP', 256, 92, 66, '#f6f1df'); pl('#f2c531', 60, 150, 452, 140, 446, 226, 66, 232); TX('BỀN MÀU 10 NĂM', 256, 187, 46, '#a3271d', { w: 360 }); g.fillStyle = '#c8c8c2'; g.fillRect(120, 262, 150, 46); g.fillStyle = '#f2c531'; g.fillRect(114, 268, 150, 38); g.fillStyle = '#5a4634'; g.fillRect(286, 280, 96, 12); g.fillStyle = '#c8c8c2'; g.fillRect(268, 282, 22, 7); },
    () => { patch('#e3bb35'); TX('CHỐNG THẤM', 256, 96, 74, '#1d1b17'); TX('SỬA MÁI TÔN', 256, 186, 60, '#a3271d'); g.fillStyle = '#1d1b17'; g.fillRect(40, 240, 432, 8); TX('dột đâu có ngay đó', 256, 298, 48, '#1d1b17', { f: f => 'italic 700 ' + f + 'px Georgia, serif' }); },
    () => { patch('#8f1f1a'); TX('PHỞ BÒ', 330, 96, 84, '#f4d36a', { w: 300 }); TX('GIA TRUYỀN', 330, 172, 40, '#f3ead2', { w: 290 }); el(110, 190, 78, 24, '#efe8d8'); el(110, 188, 66, 18, '#c98d43'); pl('#efe8d8', 34, 194, 186, 194, 146, 262, 74, 262); for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 7; g.beginPath(); g.moveTo(80 + i * 30, 158); g.bezierCurveTo(60 + i * 30, 130, 104 + i * 30, 112, 82 + i * 30, 78); g.stroke(); } g.strokeStyle = '#7a4a22'; g.lineWidth = 7; g.beginPath(); g.moveTo(90, 184); g.lineTo(190, 112); g.moveTo(104, 190); g.lineTo(204, 122); g.stroke(); TX('NGÕ 12  →', 256, 318, 58, '#f4d36a'); },
    () => { patch('#d9d6cc'); TX('CHO THUÊ', 256, 100, 80, '#23303d'); TX('MẶT BẰNG', 256, 192, 80, '#23303d'); TX('CHÍNH CHỦ · MIỄN TRUNG GIAN', 256, 270, 32, '#b3261c'); TX('80m² · 3 TẦNG', 256, 322, 40, '#23303d'); },
    () => { patch('#2f7d45'); TX('NƯỚC MÍA', 324, 98, 70, '#f7f3df', { w: 320 }); TX('SIÊU SẠCH', 324, 172, 56, '#f4dc5a', { w: 310 }); pl('#e9e4d2', 62, 120, 152, 120, 140, 300, 74, 300); pl('#b9c94c', 66, 160, 148, 160, 139, 296, 75, 296); g.strokeStyle = '#d8462f'; g.lineWidth = 9; g.beginPath(); g.moveTo(118, 150); g.lineTo(140, 62); g.lineTo(170, 58); g.stroke(); for (let i = 0; i < 3; i++) { g.strokeStyle = '#7fa043'; g.lineWidth = 15; g.beginPath(); g.moveTo(214 + i * 24, 330); g.lineTo(232 + i * 26, 226); g.stroke(); } TX('TRÀ ĐÁ · TRÀ CHANH', 340, 280, 34, '#f7f3df', { w: 220 }); },
    () => { area(grad('#7cc2e6', '#cfeaf0', '#8fc36b', '#4d8f3f')); el(410, 84, 38, 38, '#f7d24a'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.strokeStyle = '#f7d24a'; g.lineWidth = 6; g.beginPath(); g.moveTo(410 + Math.cos(a) * 46, 84 + Math.sin(a) * 46); g.lineTo(410 + Math.cos(a) * 62, 84 + Math.sin(a) * 62); g.stroke(); } el(90, 330, 190, 90, '#69a94c'); el(400, 340, 210, 80, '#58983f'); for (const [x, h, col] of [[60, 92, '#e98a5b'], [104, 128, '#f0e6c8'], [150, 104, '#6fb0c9'], [330, 120, '#f2c36b'], [376, 96, '#d86f6a']]) { g.fillStyle = col; g.fillRect(x, 268 - h, 40, h); for (let y = 278 - h; y < 256; y += 20) for (const q of [7, 24]) { g.fillStyle = '#4c6d80'; g.fillRect(x + q, y, 9, 11); } } for (const [x, y, s] of [[230, 250, 1.3], [290, 268, 1], [446, 262, 1.2]]) { g.fillStyle = '#6b4a2c'; g.fillRect(x - 5 * s, y, 10 * s, 40 * s); el(x, y - 12 * s, 32 * s, 34 * s, '#2f7a3a'); el(x - 9 * s, y - 22 * s, 16 * s, 16 * s, '#48963f'); } for (const [x, y] of [[120, 70], [190, 96], [270, 62]]) { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 24, y - 10); g.quadraticCurveTo(x - 8, y - 16, x, y); g.quadraticCurveTo(x + 8, y - 16, x + 24, y - 10); g.stroke(); } TX('PHỐ EM XANH · SẠCH · ĐẸP', 256, 342, 40, '#fff', { s: '#1f5c2c' }); g.restore(); },
    () => { area(grad('#f0b56a', '#e9dcae', '#4f9b93', '#256b6d')); el(360, 110, 46, 46, '#e8543a'); for (const [x, y, a, b, cl] of [[90, 300, 82, 26, '#3f8a4a'], [230, 332, 92, 28, '#2f7a3f'], [400, 306, 88, 26, '#4a9650'], [320, 268, 58, 17, '#58a35a'], [160, 262, 50, 15, '#58a35a']]) leaf(x, y, a, b, cl); for (const [x, y, s, cl] of [[130, 232, 1.5, '#ee86a6'], [286, 212, 1.8, '#f4a3b8'], [420, 246, 1.35, '#f7e3e6'], [214, 296, 1.1, '#ee86a6']]) { g.strokeStyle = '#3c7a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 80); g.stroke(); lotus(x, y + 6, s, cl); } for (const [x, y] of [[70, 130], [470, 170]]) { el(x, y, 26, 3.4, '#2c4b57', 0.3); el(x - 4, y - 8, 20, 5, 'rgba(255,255,255,0.75)', -0.5); el(x + 4, y - 8, 20, 5, 'rgba(255,255,255,0.75)', 0.7); } g.restore(); },
    () => { area(grad('#e6cf9a', '#dcb978', '#b98d55')); let x = 14; for (const [w, h, cl, dr] of [[84, 128, '#d9a441', '#4a2f22'], [70, 158, '#c4893a', '#2f4d3c'], [92, 112, '#e0b95a', '#5b2c20'], [74, 170, '#caa04a', '#3a2a55'], [88, 134, '#d3963d', '#2f4d3c'], [90, 116, '#deb14e', '#5b2c20']]) { g.fillStyle = cl; g.fillRect(x, 286 - h, w, h); pl('#8b3b26', x - 5, 286 - h, x + w + 5, 286 - h, x + w - 8, 262 - h, x + 8, 262 - h); for (let i = 0; i < w - 14; i += 9) { g.fillStyle = 'rgba(60,20,10,0.35)'; g.fillRect(x + 8 + i, 263 - h, 2, 22); } g.fillStyle = dr; g.fillRect(x + w * 0.2, 232, w * 0.6, 54); g.fillRect(x + w * 0.32, 300 - h, w * 0.36, 30); x += w + 1; } g.fillStyle = '#8d7a62'; g.fillRect(0, 286, W, 100); for (const [q, y] of [[70, 196], [226, 208], [384, 186]]) { el(q, y, 12, 15, '#c9281f'); g.fillStyle = '#f2c531'; g.fillRect(q - 7, y - 18, 14, 4); g.fillRect(q - 2, y + 14, 4, 12); } person(150, 320, 1.15, '#7a4f8a', 1); g.strokeStyle = '#4a3018'; g.lineWidth = 5; g.beginPath(); g.moveTo(96, 282); g.quadraticCurveTo(150, 268, 204, 282); g.stroke(); for (const q of [96, 204]) { g.lineWidth = 2; g.beginPath(); g.moveTo(q, 282); g.lineTo(q - 14, 316); g.moveTo(q, 282); g.lineTo(q + 14, 316); g.stroke(); el(q, 322, 22, 10, '#7a5a2f'); for (let i = 0; i < 6; i++) el(q - 14 + i * 6, 312 - (i % 3) * 5, 7, 7, ['#e8536a', '#f4d04a', '#fff'][i % 3]); } person(360, 318, 1, '#2f6f63', 0); person(396, 324, 0.8, '#c9503d', 0); g.restore(); },
    () => { area('#e9dcb8'); g.strokeStyle = '#2f6d86'; g.lineWidth = 7; for (let y = 300; y < 380; y += 24) { g.beginPath(); for (let x = 0; x <= W; x += 4) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 9); g.stroke(); } el(400, 92, 44, 44, '#f3c94b'); g.save(); g.translate(230, 190); g.rotate(-0.18); pl('#b8261d', 150, 0, 224, -58, 206, 0, 224, 58); el(20, 0, 150, 58, '#cf3a26'); g.strokeStyle = '#f2c14a'; g.lineWidth = 4; for (let i = 0; i < 8; i++) for (let j = -2; j <= 2; j++) { g.beginPath(); g.arc(-40 + i * 24 + (j & 1) * 12, j * 17, 13, -1.3, 1.3); if (Math.hypot((-40 + i * 24) / 150, j * 17 / 58) < 0.9) g.stroke(); } el(-94, -4, 46, 40, '#e0573a'); el(-108, -14, 10, 10, '#fff'); el(-109, -14, 5, 5, '#111'); pl('#b8261d', 0, -50, 74, -96, 88, -44); pl('#b8261d', 10, 48, 60, 92, 70, 44); g.strokeStyle = '#7a1a12'; g.lineWidth = 4; g.beginPath(); g.moveTo(-130, 8); g.quadraticCurveTo(-164, 22, -152, 48); g.stroke(); g.restore(); lotus(80, 340, 1.1, '#e87a98'); g.restore(); },
    () => { area(grad('#f08a4b', '#f6c778', '#e8dfa8', '#7f9a4a')); el(256, 176, 62, 62, '#fbe3a0'); el(256, 372, 330, 70, '#5d7f38'); for (const x of [40, 62, 86, 430, 456, 478]) { g.strokeStyle = '#3f6b34'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, 360); g.quadraticCurveTo(x + (x < 256 ? 6 : -6), 180, x + (x < 256 ? 46 : -46), 40); g.stroke(); for (let i = 0; i < 9; i++) el(x + (x < 256 ? 26 : -26) + (i % 3 - 1) * 24, 60 + i * 15, 22, 5, '#4f8040', (i % 2 ? 0.6 : -0.5)); } const q = '#2a2622'; el(266, 288, 70, 34, q); el(192, 270, 26, 18, q); for (const x of [218, 240, 296, 318]) { g.fillStyle = q; g.fillRect(x, 300, 11, 48); } g.strokeStyle = q; g.lineWidth = 7; g.beginPath(); g.moveTo(186, 258); g.quadraticCurveTo(160, 236, 146, 250); g.moveTo(198, 256); g.quadraticCurveTo(206, 226, 184, 220); g.moveTo(334, 282); g.quadraticCurveTo(352, 300, 344, 326); g.stroke(); pl('#3b5e87', 252, 262, 284, 262, 278, 214, 258, 214); el(268, 202, 12, 13, '#d9a67c'); el(268, 193, 13, 8, '#1c1815'); g.strokeStyle = '#d9c28a'; g.lineWidth = 4; g.beginPath(); g.moveTo(258, 210); g.lineTo(216, 216); g.stroke(); g.restore(); },
    () => { area(grad('#fbeec2', '#fff7dd', '#a9d8a0')); ['#d8453b', '#ee8a34', '#f3cf45', '#59a653', '#3f86c2', '#7a55a5'].forEach((cl, i) => { g.strokeStyle = cl; g.lineWidth = 17; g.beginPath(); g.arc(256, 300, 206 - i * 17, Math.PI, 0); g.stroke(); }); [['#e05a4a', 130], ['#3f86c2', 196], ['#f0a63a', 262], ['#59a653', 328], ['#c65a9a', 392]].forEach(([cl, x], i) => { person(x, 292, 0.95, cl, i % 2); }); TX('MẦM NON HOA SỮA', 256, 346, 42, '#b3261c', { s: '#fff' }); g.restore(); }
  ];
  g.scale(k, k); D.forEach((f, i) => { g.save(); g.translate((i % 4) * W, Math.floor(i / 4) * H); f(); g.restore(); });
  // years of sun and rain: faded, streaked, the plaster shows through where it has come off
  const r = mulberry32(4242); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(196,190,176,0.2)'; g.fillRect(0, 0, W * 4, H * 3); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '70,62,52' : '225,220,208'},${0.03 + r() * 0.09})`; const x = r() * W * 4; g.fillRect(x, r() * H * 3, 1 + r() * 7, 20 + r() * 150); } for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,112,100,${0.06 + r() * 0.14})`; g.fillRect(r() * W * 4, r() * H * 3, 1 + r() * 4, 1 + r() * 4); }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let i = 0; i < 240; i++) { const x = r() * W * 4, y = r() * H * 3, n = 3 + Math.floor(r() * 7), s = 3 + r() * r() * 17; g.beginPath(); for (let q = 0; q < n + 3; q++) { const a = q / (n + 3) * TAU, l = s * (0.4 + r() * 0.8); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } g.fill(); }
  g.globalCompositeOperation = 'source-over'; return c;
}
