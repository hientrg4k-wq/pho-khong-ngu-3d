/* =========================================================
   MIỀN CẢNH ĐẸP: meshes (data and collision: 1d-south.js). The land slab with its beaches, the roads,
   the two sea bridges, the paved squares with their name boards, and the sights, each built from
   simple shapes: buildSouth, called from buildCity (3b-scene.js). Everything sits in the city's
   chunks (chunkAt), so it is culled like the rest; tall sights also mark the camera height grid (hgMark).
   ========================================================= */
// a ring wall from radius r0 at height y0 to r1 at y1 round (cx, cz); wob(a) bends the radius, rz squashes z
function sRing(g, cx, cz, y0, y1, r0, r1, seg, col, wob, rz) {
  rz = rz || 1; const W = wob || (() => 1), sl = (r0 - r1) / Math.max(1, y1 - y0);
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, w0 = W(a0), w1 = W(a1);
    const P = (a, w, r, y) => [cx + Math.cos(a) * r * w, y, cz + Math.sin(a) * r * w * rz];
    g.quad(P(a0, w0, r0, y0), P(a1, w1, r0, y0), P(a1, w1, r1, y1), P(a0, w0, r1, y1), [Math.cos(am), sl, Math.sin(am) / rz], col);
  }
}
// a flat ring (or disc, ri = 0) facing up at height y
function sDisc(g, cx, cz, y, ri, ro, seg, col, wob, rz, wobI) {
  rz = rz || 1; const W = wob || (() => 1), WI = wobI || W;
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
    const P = (a, w, r) => [cx + Math.cos(a) * r * w, y, cz + Math.sin(a) * r * w * rz];
    if (ri <= 0) g.tri([cx, y, cz], P(a0, W(a0), ro), P(a1, W(a1), ro), col, [0, 1, 0]);
    else g.quad(P(a0, W(a0), ro), P(a1, W(a1), ro), P(a1, WI(a1), ri), P(a0, WI(a0), ri), [0, 1, 0], col);
  }
}
// a square beam of side w from point a to point b (iron lattice, rails, fingers)
function sBeam(g, a, b, w, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, d = [dx / l, dy / l, dz / l];
  const ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const ul = Math.hypot(...u); u = u.map(c => c / ul);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], h = w / 2;
  const C = (p, su, sv) => [p[0] + (u[0] * su + v[0] * sv) * h, p[1] + (u[1] * su + v[1] * sv) * h, p[2] + (u[2] * su + v[2] * sv) * h];
  for (const [s0, t0, s1, t1, n] of [[1, -1, 1, 1, u], [-1, 1, -1, -1, u.map(c => -c)], [1, 1, -1, 1, v], [-1, -1, 1, -1, v.map(c => -c)]]) g.quad(C(a, s0, t0), C(a, s1, t1), C(b, s1, t1), C(b, s0, t0), n, col);
}
// a round face standing upright, facing (nx, nz): clock faces
function sVDisc(g, cx, cy, cz, r, nx, nz, seg, col) {
  const tx = -nz, tz = nx;
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
    g.tri([cx, cy, cz], [cx + tx * Math.cos(a0) * r, cy + Math.sin(a0) * r, cz + tz * Math.cos(a0) * r], [cx + tx * Math.cos(a1) * r, cy + Math.sin(a1) * r, cz + tz * Math.cos(a1) * r], col, [nx, 0, nz]);
  }
}
// a pyramid on a square base (half side s, height h); stepped: thin dark bands like courses of stone
function sPyramid(g, cx, cz, s, h, col, y0) {
  y0 = y0 || 0; const T = [cx, y0 + h, cz], C = [[cx - s, y0, cz - s], [cx + s, y0, cz - s], [cx + s, y0, cz + s], [cx - s, y0, cz + s]];
  for (let k = 0; k < 4; k++) { const A = C[k], B = C[(k + 1) % 4], mx = (A[0] + B[0]) / 2 - cx, mz = (A[2] + B[2]) / 2 - cz; g.tri(A, B, T, col, [mx, s * 0.5, mz]); }
}
const swob = (seed, a1, a2) => a => 1 + a1 * Math.sin(3 * a + seed) + a2 * Math.sin(7 * a + seed * 1.7);

function buildSouth(gl0) {
  const S = SOUTH, L = gl0.land;
  const grass = mat(rgb01('#5f7d3f'), 4), sand = mat(rgb01('#dcc792'), 5), wet = mat(rgb01('#b9a674'), 5), asph = cc('asphalt'), line = cc('line');
  // the land: grass, a sandy shore sloping into the sea all round, beaches between the coast roads and the sea
  L.flat(S.x0, S.y0, S.x1, S.y1, 0, grass);
  const out = 60;
  L.quad([S.x0, 0, S.y0], [S.x1, 0, S.y0], [S.x1 + out, -9, S.y0 - out], [S.x0 - out, -9, S.y0 - out], [0, 0.98, -0.15], wet);
  L.quad([S.x0, 0, S.y1], [S.x1, 0, S.y1], [S.x1 + out, -9, S.y1 + out], [S.x0 - out, -9, S.y1 + out], [0, 0.98, 0.15], wet);
  L.quad([S.x0, 0, S.y0], [S.x0, 0, S.y1], [S.x0 - out, -9, S.y1 + out], [S.x0 - out, -9, S.y0 - out], [-0.15, 0.98, 0], wet);
  L.quad([S.x1, 0, S.y0], [S.x1, 0, S.y1], [S.x1 + out, -9, S.y1 + out], [S.x1 + out, -9, S.y0 - out], [0.15, 0.98, 0], wet);
  const bw = RW + 10;
  L.flat(S.x0, S.y0, S.x1, SY[0] - bw, 0.08, sand); L.flat(S.x0, SY[2] + bw, S.x1, S.y1, 0.08, sand);
  L.flat(S.x0, SY[0] - bw, SX[0] - bw, SY[2] + bw, 0.08, sand); L.flat(SX[3] + bw, SY[0] - bw, S.x1, SY[2] + bw, 0.08, sand);
  // the desert round the pyramids, with a few low dunes
  { const x0 = SX[0] + bw, x1 = SX[1] - bw, y0 = SY[1] + bw, y1 = SY[2] - bw, g = chunkAt((x0 + x1) / 2, (y0 + y1) / 2).g;
    L.flat(x0, y0, x1, y1, 0.1, mat(rgb01('#d8b979'), 5));
    for (let k = 0; k < 14; k++) { const x = lerp(x0 + 80, x1 - 80, (hash3(k, 3, 91) % 1000) / 1000), z = lerp(y0 + 80, y1 - 80, (hash3(k, 5, 91) % 1000) / 1000); if (solidAt(x, z) || southRoadDist(x, z) < 40) continue; g.ground.ico(x, 0, z, 40 + (k % 4) * 14, mat(rgb01('#d3b06f'), 5), 0.18); } }

  // roads: asphalt, centre dashes, edge lines; the bridges get a deck, railings, pillars and pylons
  const SEG = 600;
  for (const r of SROADS) {
    const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0;
    for (let s = 0; s < len; s += SEG) {
      const e = Math.min(len, s + SEG), m = (s + e) / 2, g = chunkAt(r.h ? r.x0 + m : r.x0, r.h ? r.y0 : r.y0 + m).g.ground;
      if (r.h) g.flat(r.x0 + s - (s ? 0 : r.w), r.y0 - r.w, r.x0 + e + (e === len ? r.w : 0), r.y0 + r.w, 0.2, asph);
      else g.flat(r.x0 - r.w, r.y0 + s + (s ? 0 : r.kind === 'bridge' ? r.w : -r.w), r.x0 + r.w, r.y0 + e + (e === len ? r.w : 0), 0.2, asph);
      for (let d = s + 40; d + 18 <= e - 20; d += 34) { if (r.h) g.flat(r.x0 + d, r.y0 - 1.1, r.x0 + d + 18, r.y0 + 1.1, 0.24, line); else g.flat(r.x0 - 1.1, r.y0 + d, r.x0 + 1.1, r.y0 + d + 18, 0.24, line); }
      for (const side of [-1, 1]) { const o = side * (r.w - 4); if (r.h) g.flat(r.x0 + s, r.y0 + o - 1, r.x0 + e, r.y0 + o + 1, 0.24, line); else g.flat(r.x0 + o - 1, r.y0 + s, r.x0 + o + 1, r.y0 + e, 0.24, line); }
    }
  }
  for (const n of SNODES) chunkAt(n.x, n.y).g.ground.flat(n.x - RW, n.y - RW, n.x + RW, n.y + RW, 0.21, asph);
  const rail = rgb01('#e6e0d2'), pier = rgb01('#7d7a72'), steel = rgb01('#e9eef2'), cab = rgb01('#f6f4ee');
  for (const [x, z0] of [[SBR[0], SPAN + SHORE], [SBR[1], EAST.y1 + SHORE]]) {
    const z1 = S.y0;
    for (let z = z0 - 10; z < z1 + 10; z += SEG) {
      const ze = Math.min(z1 + 10, z + SEG), g = chunkAt(x, (z + ze) / 2).g;
      g.ground.box(x - SEA_BRIDGE_W, -3, z, x + SEA_BRIDGE_W, 0.1, ze, cc('walk'), cc('walk'), true);
      for (const s of [-1, 1]) g.solid.box(x + s * (SEA_BRIDGE_W - 2) - 1.5, 0.1, z, x + s * (SEA_BRIDGE_W - 2) + 1.5, 9, ze, rail);
      for (let q = z + 60; q < ze - 20; q += 120) g.solid.box(x - SEA_BRIDGE_W + 12, -16, q - 6, x + SEA_BRIDGE_W - 12, -3, q + 6, pier);
    }
    // two pylons, an H each, with fans of white stays down to the deck both ways
    const Lz = z1 - z0, top = 150, half = SEA_BRIDGE_W + 6;
    for (const pz of [z0 + Lz * 0.3, z0 + Lz * 0.7]) {
      const g = chunkAt(x, pz).g.solid;
      for (const s of [-1, 1]) g.box(x + s * half - 5, -16, pz - 5, x + s * half + 5, top, pz + 5, steel);
      for (const y of [top - 14, 56]) g.box(x - half, y, pz - 4, x + half, y + 8, pz + 4, steel);
      for (const s of [-1, 1]) for (const dir of [-1, 1]) for (let k = 1; k <= 6; k++) {
        const ax = x + s * half, ay = top - 8 - k * 9, bz = pz + dir * k * Lz * 0.045, bx = x + s * (SEA_BRIDGE_W - 4);
        g.quad([ax, ay + 0.7, pz], [bx, 6.7, bz], [bx, 5.3, bz], [ax, ay - 0.7, pz], [s, 0, 0], cab);
        g.quad([ax, ay - 0.7, pz], [bx, 5.3, bz], [bx, 6.7, bz], [ax, ay + 0.7, pz], [-s, 0, 0], cab);
      }
      chunkAt(x, pz).g.glow.box(x - 2, top + 1, pz - 2, x + 2, top + 4, pz + 2, rgb01('#ff4040'));
      hgMark(x - half - 6, pz - 6, x + half + 6, pz + 6, top);
    }
  }
  // the city's and the east district's promenade: the road runs on to the bridge
  chunkAt(SBR[0], SPAN + 100).g.ground.flat(SBR[0] - RW, SPAN + SEA_BRIDGE_W, SBR[0] + RW, SPAN + SHORE + 1, 0.2, asph);
  chunkAt(SBR[1], EAST.y1 + 100).g.ground.flat(SBR[1] - RW, EAST.y1 + SEA_BRIDGE_W, SBR[1] + RW, EAST.y1 + SHORE + 1, 0.2, asph);

  // palms on the beaches, umbrellas
  for (const u of UMBRELLAS) {
    const g = chunkAt(u.x, u.y).g.solid, c = rgb01(u.c);
    g.cyl(u.x, u.y, 0, 22, 0.8, 5, rgb01('#ddd'));
    g.cone(u.x, u.y, 17, 25, 14, 8, c);
    g.box(u.x + 6, 0, u.y - 4, u.x + 22, 1.6, u.y + 4, rgb01('#f2f2f2'));
  }

  // the squares: paving, a kerb, a name board facing the road
  for (const T of SIGHTS) {
    const p = T.plaza, ch = chunkAt(T.cx, T.cy), g = ch.g;
    g.ground.flat(p.x0, p.y0, p.x1, p.y1, 0.18, mat(rgb01('#bdb29a'), 3));
    for (let x = p.x0 + 20; x < p.x1 - 10; x += 40) for (let z = p.y0 + 20; z < p.y1 - 10; z += 40) g.ground.flat(x - 0.6, z - 14, x + 0.6, z + 14, 0.2, rgb01('#9e947e'));
    const roadSide = T.key === 'bay' ? 'E' : SY.some(y => Math.abs(p.y0 - (y + RW)) < 1) ? 'N' : 'S';
    const sx0 = T.cx - 50, sx1 = T.cx + 50, stone = rgb01('#8a8272');
    if (roadSide === 'E') {
      const c = p.x1 - 8; for (const z of [T.cy - 52, T.cy + 48]) g.solid.box(c - 2, 0, z, c + 2, 30, z + 4, stone);
      g.solid.box(c - 2, 12, T.cy - 52, c + 2, 30, T.cy + 52, rgb01('#2a2620'));
      signBoard(ch, T.name, '#ffd98a', 'label', T.cy - 50, T.cy + 50, c + 2.2, 13, 29, 'E');
    } else {
      const c = roadSide === 'N' ? p.y0 + 8 : p.y1 - 8; for (const x of [sx0 - 2, sx1 - 2]) g.solid.box(x, 0, c - 2, x + 4, 30, c + 2, stone);
      g.solid.box(sx0 - 2, 12, c - 2, sx1 + 2, 30, c + 2, rgb01('#2a2620'));
      signBoard(ch, T.name, '#ffd98a', 'label', sx0, sx1, roadSide === 'N' ? c - 2.2 : c + 2.2, 13, 29, roadSide === 'N' ? 'N' : 'S');
    }
    addSolidOnce(T);
    SOUTH_BUILD[T.key](T, g, ch);
  }
  // VỊNH HẠ LONG: limestone islands rising sheer from the sea, green on top; junks with red sails
  const lime = mat(rgb01('#8f8b7c'), 8), limeD = mat(rgb01('#6d695c'), 8), moss = mat(rgb01('#4d6a36'), 4);
  for (const k of KARST) {
    const g = chunkAt(k.x, k.y).g.solid, w = swob(k.s % 97, 0.12, 0.07), h = k.h, r = k.r;
    sRing(g, k.x, k.y, -8, 2, r * 1.02, r, 12, limeD, w);
    const lv = [[2, r], [h * 0.3, r * 0.94], [h * 0.6, r * 0.86], [h * 0.82, r * 0.72], [h * 0.95, r * 0.45]];
    for (let i = 0; i + 1 < lv.length; i++) sRing(g, k.x, k.y, lv[i][0], lv[i + 1][0], lv[i][1], lv[i + 1][1], 12, i === 3 ? moss : lime, w);
    sDisc(g, k.x, k.y, h * 0.95, 0, r * 0.45, 12, moss, w);
    crown(g, k.x, h * 0.95, k.y, r * 0.42, 0.5, rgb01('#4f7038'), k.s % 991, 0);
    hgMark(k.x - r * 0.7, k.y - r * 0.7, k.x + r * 0.7, k.y + r * 0.7, h);
  }
  for (const b of BOATS) {
    const g = chunkAt(b.x, b.y).g.solid, c = Math.cos(b.a), s = Math.sin(b.a), hull = rgb01('#6b4a2e'), sail = rgb01('#b5452f');
    g.rbox(b.x, b.y, b.a, 70, 18, -6, 4, hull); g.rbox(b.x - c * 10, b.y - s * 10, b.a, 30, 14, 4, 10, rgb01('#8a6a44'));
    for (const [o, hgt] of [[18, 52], [-8, 64]]) {
      const mx = b.x + c * o, mz = b.y + s * o; g.cyl(mx, mz, 4, hgt, 0.8, 4, hull);
      for (const f of [1, -1]) g.quad([mx - c * 2, 10, mz - s * 2], [mx - c * 2, hgt - 4, mz - s * 2], [mx - c * 26, hgt - 8, mz - s * 26], [mx - c * 24, 12, mz - s * 24], [-s * f, 0, c * f], sail);
    }
  }
}
// (the sights block movement through 1d-south.js; this only keeps them out of the camera)
function addSolidOnce(T) {
  if (T.hg) return; T.hg = true;
  for (const [x, y, r] of T.circ) hgMark(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, T.key === 'golden' ? 260 : T.key === 'terrace' ? 120 : T.key === 'arena' ? 90 : 4);
  for (const [x0, y0, x1, y1] of T.solid) hgMark(x0, y0, x1, y1, T.key === 'clock' ? 300 : T.key === 'statue' ? 260 : T.key === 'pyramid' ? 160 : T.key === 'iron' ? 120 : 40);
}

// one builder per sight
const SOUTH_BUILD = {
  // RUỘNG BẬC THANG: a hill of curving terraces, green and golden rice in turn, a hut on top
  terrace(T) {
    const [cx, cz, R] = T.circ[0], g = chunkAt(cx, cz).g.solid, K = 9, step = 13;
    const earth = mat(rgb01('#7a5f3e'), 5), rice = [mat(rgb01('#7fae3b'), 4), mat(rgb01('#a5b83f'), 4), mat(rgb01('#c9b24a'), 4)];
    for (let k = 0; k < K; k++) {
      const r0 = R * (1 - k / K * 0.86), r1 = R * (1 - (k + 1) / K * 0.86), w = swob(k * 0.7, 0.07, 0.04), y0 = k * step, y1 = (k + 1) * step;
      sRing(g, cx, cz, y0, y1, r0, r0 * 0.985, 28, earth, w);
      sDisc(g, cx, cz, y1, k + 1 < K ? r1 : 0, r0 * 0.985, 28, rice[k % 3], w, 1, swob((k + 1) * 0.7, 0.07, 0.04));
      sDisc(g, cx, cz, y1 + 0.4, r0 * 0.94, r0 * 0.96, 28, rgb01('#5a4a30'), w);   // the little dyke round each paddy
    }
    const top = K * step, hut = rgb01('#6b4a2e');
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(cx + sx * 12 - 1.5, top, cz + sz * 12 - 1.5, cx + sx * 12 + 1.5, top + 16, cz + sz * 12 + 1.5, hut);
    g.gable(cx - 18, cz - 16, cx + 18, cz + 16, top + 16, 12, rgb01('#c8a65a'), hut);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; crown(g, cx + Math.cos(a) * R * 0.12, top + 8, cz + Math.sin(a) * R * 0.12, 8, 1.2, rgb01('#3f6b2c'), k + 40, 0); }
  },
  // HỒ GƯƠM: a green lake in a stone rim, Tháp Rùa on its mound, the red Thê Húc bridge to the temple islet
  lake(T) {
    const cx = T.x, cz = T.y, g = chunkAt(cx, cz).g, rx = 520, rz = 360 / 520;
    sDisc(g.ground, cx, cz, 0.6, 0, rx, 40, rgb01('#3e7a6a'), null, rz);
    sDisc(g.ground, cx, cz, 0.7, rx * 0.97, rx * 1.04, 40, mat(rgb01('#a49c8a'), 7), null, rz);
    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU + 0.1, x = cx + Math.cos(a) * rx * 1.1, z = cz + Math.sin(a) * rx * rz * 1.12; crown(g.solid, x, 18, z, 13, 1.5, rgb01('#6f9a3e'), k + 300, 0); g.solid.cyl(x, z, 0, 14, 1.4, 5, rgb01('#5b4330')); }
    // Tháp Rùa: a mound, three storeys of weathered stone with arched openings, a little roof on top
    const tx = cx + 120, tz = cz + 40, s = g.solid, stone = rgb01('#d8ccae'), dark = rgb01('#3b3427');
    crown(s, tx, -2, tz, 34, 0.35, rgb01('#5d7f3a'), 77, 0);
    for (const [hw, hd, y0, y1] of [[22, 15, 8, 30], [17, 11, 30, 46], [11, 8, 46, 58]]) {
      s.box(tx - hw, y0, tz - hd, tx + hw, y1, tz + hd, stone);
      for (const f of [-1, 1]) { s.box(tx - hw * 0.5, y0 + 3, tz + f * (hd + 0.2) - 0.1, tx + hw * 0.5, y1 - 4, tz + f * (hd + 0.2) + 0.1, dark); s.box(tx + f * (hw + 0.2) - 0.1, y0 + 3, tz - hd * 0.4, tx + f * (hw + 0.2) + 0.1, y1 - 4, tz + hd * 0.4, dark); }
      s.box(tx - hw - 1.5, y1 - 1.5, tz - hd - 1.5, tx + hw + 1.5, y1, tz + hd + 1.5, rgb01('#bfb294'));
    }
    s.hip(tx - 9, tz - 7, tx + 9, tz + 7, 58, 8, 5, rgb01('#8c6d4a'));
    hgMark(tx - 22, tz - 15, tx + 22, tz + 15, 66);
    // the temple islet near the north shore and the arched red bridge to it
    const ix = cx - 190, iz = cz - 250;
    crown(s, ix, -2, iz, 46, 0.3, rgb01('#5d7f3a'), 78, 0);
    s.box(ix - 22, 6, iz - 16, ix + 22, 22, iz + 16, rgb01('#c9b98f')); s.hip(ix - 28, iz - 22, ix + 28, iz + 22, 22, 14, 9, rgb01('#7a3b2a'));
    const red = rgb01('#c0262d'), z0 = cz - rx * rz - 30, z1 = iz - 30;
    for (let k = 0; k < 10; k++) {
      const u0 = k / 10, u1 = (k + 1) / 10, y0 = 3 + Math.sin(u0 * Math.PI) * 14, y1 = 3 + Math.sin(u1 * Math.PI) * 14, za = lerp(z0, z1, u0), zb = lerp(z0, z1, u1);
      s.quad([ix - 7, y0, za], [ix + 7, y0, za], [ix + 7, y1, zb], [ix - 7, y1, zb], [0, 1, 0], red);
      for (const sx of [-7, 7]) sBeam(s, [ix + sx, y0 + 6, za], [ix + sx, y1 + 6, zb], 1.4, red);
      if (k % 2 === 0) for (const sx of [-7, 7]) s.box(ix + sx - 0.8, y0, za - 0.8, ix + sx + 0.8, y0 + 6, za + 0.8, red);
    }
    g.glow.box(tx - 1.5, 52, tz - 9, tx + 1.5, 54, tz + 9, rgb01('#ffe2a0'));
  },
  // CHÙA MỘT CỘT: a square lotus pond, a stone pillar, the little hall with its curving roof, steps up
  pillar(T) {
    const cx = T.x, cz = T.y, g = chunkAt(cx, cz).g, s = g.solid, wood = rgb01('#8b2e1f'), roof = rgb01('#6f3a25');
    s.box(cx - 80, 0, cz - 80, cx + 80, 4, cz + 80, mat(rgb01('#9d9584'), 7));
    g.ground.flat(cx - 72, cz - 72, cx + 72, cz + 72, 4.2, rgb01('#3f7a6e'));
    for (let k = 0; k < 16; k++) { const x = cx - 60 + (hash3(k, 1, 7) % 120), z = cz - 60 + (hash3(k, 2, 7) % 120); if (Math.abs(x - cx) < 14 && Math.abs(z - cz) < 14) continue; sDisc(s, x, z, 4.5, 0, 4 + k % 3, 7, rgb01('#4f8a3a')); if (k % 4 === 0) s.ico(x, 7, z, 2.4, rgb01('#f08bb0')); }
    s.cyl(cx, cz, 0, 34, 5, 10, rgb01('#a49c8a'));
    s.box(cx - 16, 34, cz - 16, cx + 16, 36, cz + 16, wood);
    s.box(cx - 13, 36, cz - 13, cx + 13, 52, cz + 13, rgb01('#9b3a26'));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(cx + sx * 15 - 1, 36, cz + sz * 15 - 1, cx + sx * 15 + 1, 52, cz + sz * 15 + 1, wood);
    s.hip(cx - 22, cz - 22, cx + 22, cz + 22, 52, 12, 13, roof);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) sBeam(s, [cx + sx * 18, 53, cz + sz * 18], [cx + sx * 25, 58, cz + sz * 25], 1.6, roof);
    s.box(cx - 2, 64, cz - 2, cx + 2, 70, cz + 2, rgb01('#c9a54a'));
    // steps from the south edge of the pond up to the hall
    for (let k = 0; k < 12; k++) s.box(cx - 6, 4 + k * 2.6, cz + 78 - k * 5, cx + 6, 6.6 + k * 2.6, cz + 83 - k * 5, rgb01('#b9b09a'));
    hgMark(cx - 22, cz - 22, cx + 22, cz + 22, 70);
  },
  // CẦU VÀNG: a forested mountain; round its northern flank the golden bridge, held up by two stone hands
  golden(T) {
    const [cx, cz, R] = T.circ[0], g = chunkAt(cx, cz).g.solid, w = swob(2.1, 0.06, 0.05), rock = mat(rgb01('#5e6b48'), 8), forest = mat(rgb01('#3f5f2e'), 4);
    const lv = [[0, R * 1.04], [70, R * 0.92], [150, R * 0.78], [230, R * 0.56], [300, R * 0.32], [340, R * 0.1]];
    for (let i = 0; i + 1 < lv.length; i++) sRing(g, cx, cz, lv[i][0], lv[i + 1][0], lv[i][1], lv[i + 1][1], 24, i % 2 ? forest : rock, w);
    for (let k = 0; k < 26; k++) { const a = k * 2.4, rr0 = R * (0.3 + (k % 5) * 0.12), y = 300 * (1 - rr0 / R) + 10; crown(g, cx + Math.cos(a) * rr0, y, cz + Math.sin(a) * rr0, 26, 0.8, rgb01(k % 2 ? '#3d6a2a' : '#4f7a34'), k + 500, 0); }
    // the deck: a golden curve at height 150 just outside the slope, from west round the north to east
    const gold = rgb01('#d9b24c'), Y = 150, ri = R * 0.86, ro = R * 0.92, a0 = Math.PI * 1.05, a1 = Math.PI * 1.95, n = 30;
    const P = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
    for (let k = 0; k < n; k++) {
      const u0 = a0 + (a1 - a0) * k / n, u1 = a0 + (a1 - a0) * (k + 1) / n;
      g.quad(P(u0, ri, Y), P(u1, ri, Y), P(u1, ro, Y), P(u0, ro, Y), [0, 1, 0], gold);
      g.quad(P(u0, ri, Y - 4), P(u1, ri, Y - 4), P(u1, ro, Y - 4), P(u0, ro, Y - 4), [0, -1, 0], gold);
      g.quad(P(u0, ro, Y - 4), P(u1, ro, Y - 4), P(u1, ro, Y), P(u0, ro, Y), [Math.cos(u0), 0, Math.sin(u0)], gold);
      for (const r of [ri + 1, ro - 1]) { sBeam(g, P(u0, r, Y + 9), P(u1, r, Y + 9), 1.2, gold); g.box(P(u0, r, 0)[0] - 0.7, Y, P(u0, r, 0)[2] - 0.7, P(u0, r, 0)[0] + 0.7, Y + 9, P(u0, r, 0)[2] + 0.7, gold); }
      if (k % 3 === 0) chunkAt(cx, cz).g.glow.box(P(u0, ro - 1, 0)[0] - 1, Y + 9.5, P(u0, ro - 1, 0)[2] - 1, P(u0, ro - 1, 0)[0] + 1, Y + 11, P(u0, ro - 1, 0)[2] + 1, rgb01('#ffe2a0'));
    }
    // two giant hands of mossy stone: a forearm out of the slope, the palm under the deck, fingers up over its edge
    const stone = mat(rgb01('#7c7f6c'), 8);
    for (const ah of [Math.PI * 1.36, Math.PI * 1.64]) {
      const ox = Math.cos(ah), oz = Math.sin(ah), tx = -oz, tz = ox, rm = (ri + ro) / 2, hx = cx + ox * rm, hz = cz + oz * rm;
      sBeam(g, [hx - ox * 70, 30, hz - oz * 70], [hx - ox * 6, Y - 30, hz - oz * 6], 34, stone);   // forearm
      g.rbox(hx + ox * 4, hz + oz * 4, ah, 56, 62, Y - 40, Y - 5, stone);                       // palm
      for (let f = 0; f < 4; f++) {
        const o = (f - 1.5) * 14, bx = hx + ox * 30 + tx * o, bz = hz + oz * 30 + tz * o, up = f === 0 || f === 3 ? 18 : 24;
        const k1 = [bx + ox * 6, Y + up * 0.6, bz + oz * 6], k2 = [bx - ox * 4, Y + up, bz - oz * 4];
        sBeam(g, [bx, Y - 22, bz], k1, 11, stone); sBeam(g, k1, k2, 10, stone);
      }
      for (const sd of [-1, 1]) if ((ah < Math.PI * 1.5) === (sd > 0)) { const bx = hx + tx * sd * 34, bz = hz + tz * sd * 34; sBeam(g, [bx, Y - 30, bz], [bx + ox * 14 + tx * sd * 6, Y - 6, bz + oz * 14 + tz * sd * 6], 12, stone); }
      hgMark(hx - 40, hz - 40, hx + 40, hz + 40, Y + 20);
    }
  },
  // BẾN VỊNH HẠ LONG: a wooden jetty out over the water, a stone gate, boats tied up
  bay(T) {
    const p = T.plaza, s = chunkAt(T.cx, T.cy).g.solid, wood = rgb01('#7a5a3a');
    s.box(SOUTH.x0 - 240, -1, T.cy - 16, p.x0 + 2, 2, T.cy + 16, wood);
    for (let x = SOUTH.x0 - 230; x < p.x0; x += 30) for (const sz of [-15, 15]) s.cyl(x, T.cy + sz, -10, 8, 1.6, 5, wood);
    for (const sz of [-1, 1]) s.box(p.x0 + 20 - 4, 0, T.cy + sz * 40 - 4, p.x0 + 20 + 4, 34, T.cy + sz * 40 + 4, rgb01('#a49c8a'));
    s.box(p.x0 + 14, 34, T.cy - 48, p.x0 + 26, 40, T.cy + 48, rgb01('#7a3b2a'));
    for (const [dz, a] of [[-40, 0.2], [44, -0.15]]) { const bx = SOUTH.x0 - 120, bz = T.cy + dz; s.rbox(bx, bz, a, 60, 16, -5, 4, rgb01('#6b4a2e')); s.cyl(bx, bz, 4, 46, 0.8, 4, rgb01('#6b4a2e')); s.quad([bx, 10, bz], [bx, 42, bz], [bx - 22, 38, bz + 2], [bx - 20, 12, bz + 2], [0, 0, 1], rgb01('#b5452f')); }
  },
  // KIM TỰ THÁP: three pyramids of sandy stone and the lion with a man's head lying before them
  pyramid(T) {
    const st = mat(rgb01('#cfae73'), 8);
    for (const [x0, z0, x1, z1] of T.solid.slice(0, 3)) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = (x1 - x0) / 2, h = s * 1.25, g = chunkAt(cx, cz).g.solid;
      sPyramid(g, cx, cz, s, h, st);
      g.box(cx - s - 6, 0, cz - s - 6, cx + s + 6, 3, cz + s + 6, mat(rgb01('#bfa169'), 8));
      hgMark(cx - s * 0.5, cz - s * 0.5, cx + s * 0.5, cz + s * 0.5, h * 0.5);
    }
    const [x0, z0, x1, z1] = T.solid[3], cx = (x0 + x1) / 2, g = chunkAt(cx, z0).g.solid, sp = mat(rgb01('#c8a466'), 8);
    g.box(x0 + 20, 0, z0 + 40, x1 - 20, 30, z1 - 10, sp);                          // body
    for (const sx of [-1, 1]) g.box(cx + sx * 26 - 9, 0, z0 + 6, cx + sx * 26 + 9, 10, z0 + 46, sp);   // paws
    g.box(cx - 17, 22, z0 + 22, cx + 17, 58, z0 + 52, sp);                         // head
    g.box(cx - 22, 30, z0 + 30, cx + 22, 56, z0 + 54, mat(rgb01('#b89a5e'), 8));   // head-cloth
    g.box(cx - 10, 36, z0 + 21.5, cx + 10, 46, z0 + 22.5, rgb01('#8a6f44'));
  },
  // THÁP SẮT PARIS: four lattice legs on stone feet, arches between them, two platforms, the taper to the top
  iron(T) {
    const cx = T.x, cz = T.y, g = chunkAt(cx, cz).g, s = g.solid, iron = rgb01('#6b5a43'), B = 102, H1 = 120, b1 = 62, H2 = 250, b2 = 30, H3 = 500, b3 = 6;
    const C = (sx, sz, b, y) => [cx + sx * b, y, cz + sz * b];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const leg = (y0, y1, bo0, bo1, bi0, bi1, sx, sz, w, n) => {
      // each leg: a square column of four chords (outer corner, two sides, inner corner), ties and braces between
      const pts = u => { const bo = lerp(bo0, bo1, u), bi = lerp(bi0, bi1, u), y = lerp(y0, y1, u); return [[cx + sx * bo, y, cz + sz * bo], [cx + sx * bo, y, cz + sz * bi], [cx + sx * bi, y, cz + sz * bi], [cx + sx * bi, y, cz + sz * bo]]; };
      const A = pts(0), Bq = pts(1);
      for (let k = 0; k < 4; k++) sBeam(s, A[k], Bq[k], w, iron);
      for (let i = 0; i < n; i++) {
        const P0 = pts(i / n), P1 = pts((i + 1) / n);
        for (let k = 0; k < 4; k++) { sBeam(s, P0[k], P1[(k + 1) % 4], w * 0.45, iron); sBeam(s, P1[k], P1[(k + 1) % 4], w * 0.45, iron); }
      }
    };
    for (const [sx, sz] of corners) {
      s.box(cx + sx * B - 20, 0, cz + sz * B - 20, cx + sx * B + 20, 6, cz + sz * B + 20, rgb01('#a49c8a'));
      leg(0, H1, B + 18, b1 + 8, B - 2, b1 - 8, sx, sz, 4.5, 5);
      leg(H1, H2, b1 + 8, b2 + 4, b1 - 8, b2 - 4, sx, sz, 3.6, 6);
    }
    // the arches between the legs at the bottom
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k], [bx, bz] = corners[(k + 1) % 4];
      for (let i = 0; i < 12; i++) {
        const u0 = i / 12, u1 = (i + 1) / 12, Y = u => 30 + Math.sin(u * Math.PI) * 58, X = u => cx + lerp(ax, bx, u) * B * 0.86, Z = u => cz + lerp(az, bz, u) * B * 0.86;
        sBeam(s, [X(u0), Y(u0), Z(u0)], [X(u1), Y(u1), Z(u1)], 3, iron);
      }
    }
    // platforms: a deck with railings, lit at night
    for (const [y, b] of [[H1, b1 + 14], [H2, b2 + 10]]) {
      s.box(cx - b, y - 6, cz - b, cx + b, y, cz + b, iron, rgb01('#7d6c52'), true);
      for (let k = 0; k < 4; k++) sBeam(s, C(corners[k][0], corners[k][1], b, y + 6), C(corners[(k + 1) % 4][0], corners[(k + 1) % 4][1], b, y + 6), 1.2, iron);
      for (const [sx, sz] of corners) g.glow.box(cx + sx * b - 1.5, y - 5, cz + sz * b - 1.5, cx + sx * b + 1.5, y - 2, cz + sz * b + 1.5, rgb01('#ffcf6a'));
    }
    // the upper part: four chords drawing together, ties every few metres
    const up = 8;
    for (let i = 0; i < up; i++) {
      const u0 = i / up, u1 = (i + 1) / up, y0 = lerp(H2, H3, u0), y1 = lerp(H2, H3, u1), c0 = lerp(b2, b3, Math.pow(u0, 0.8)), c1 = lerp(b2, b3, Math.pow(u1, 0.8));
      for (let k = 0; k < 4; k++) {
        const [sx, sz] = corners[k], [tx, tz] = corners[(k + 1) % 4];
        sBeam(s, C(sx, sz, c0, y0), C(sx, sz, c1, y1), 3.2 - u0 * 1.6, iron);
        sBeam(s, C(sx, sz, c1, y1), C(tx, tz, c1, y1), 1.6, iron);
        sBeam(s, C(sx, sz, c0, y0), C(tx, tz, c1, y1), 1.2, iron);
      }
      if (i % 2 === 1) for (const [sx, sz] of corners) g.glow.box(cx + sx * c1 - 1, y1 - 1, cz + sz * c1 - 1, cx + sx * c1 + 1, y1 + 1, cz + sz * c1 + 1, rgb01('#ffcf6a'));
    }
    s.box(cx - 9, H3, cz - 9, cx + 9, H3 + 14, cz + 9, iron);
    s.cyl(cx, cz, H3 + 14, H3 + 46, 1.6, 6, iron);
    g.glow.box(cx - 3, H3 + 6, cz - 3, cx + 3, H3 + 12, cz + 3, rgb01('#fff2c0'));
    hgMark(cx - 20, cz - 20, cx + 20, cz + 20, H3);
    // the lawn before it
    g.ground.flat(cx - 70, T.plaza.y1, cx + 70, cz - B - 30, 0.15, mat(rgb01('#5a7d3a'), 4));
  },
  // ĐẤU TRƯỜNG LA MÃ: an oval of three tiers of arches, the top storey fallen on one side, sand inside
  arena(T) {
    const cx = T.x, cz = T.y, g = chunkAt(cx, cz).g, s = g.solid, trav = mat(rgb01('#d2c29c'), 6), shadow = rgb01('#4a4232'), RX = 230, RZ = 180 / 230, seg = 40;
    const H = a => { const k = Math.cos(a - 0.6); return k > 0.55 ? 62 + (1 - k) * 60 : 96; };   // lower where it has fallen
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, h = H(am);
      const P = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * RZ], n = [Math.cos(am), 0, Math.sin(am) / RZ];
      s.quad(P(a0, RX, 0), P(a1, RX, 0), P(a1, RX, h), P(a0, RX, h), n, trav);
      s.quad(P(a0, RX * 0.9, 0), P(a1, RX * 0.9, 0), P(a1, RX * 0.9, h), P(a0, RX * 0.9, h), [-n[0], 0, -n[2]], trav);
      s.quad(P(a0, RX * 0.9, h), P(a1, RX * 0.9, h), P(a1, RX, h), P(a0, RX, h), [0, 1, 0], trav);
      // arches: dark openings on the outer face, three tiers (two where it has fallen)
      for (const [y0, y1] of [[8, 26], [36, 54], [64, 82]]) {
        if (y1 > h - 6) continue;
        const b0 = lerp(a0, a1, 0.22), b1 = lerp(a0, a1, 0.78), R2 = RX + 0.4;
        s.quad(P(b0, R2, y0), P(b1, R2, y0), P(b1, R2, y1), P(b0, R2, y1), n, shadow);
        s.quad(P(b0, R2, y1), P(b1, R2, y1), P((b0 + b1) / 2, R2, y1 + 4), P((b0 + b1) / 2, R2, y1 + 4), n, shadow);
      }
      // the seats: a slope of stone from the top of the inner wall down to the arena floor
      s.quad(P(a0, RX * 0.9, Math.min(h, 80) - 6), P(a1, RX * 0.9, Math.min(h, 80) - 6), P(a1, RX * 0.58, 10), P(a0, RX * 0.58, 10), [-Math.cos(am) * 0.6, 1, -Math.sin(am) * 0.6], mat(rgb01('#b8a988'), 7));
      s.quad(P(a0, RX * 0.58, 10), P(a1, RX * 0.58, 10), P(a1, RX * 0.58, 0.3), P(a0, RX * 0.58, 0.3), [-n[0], 0, -n[2]], trav);
    }
    sDisc(g.ground, cx, cz, 0.3, 0, RX * 0.58, seg, mat(rgb01('#c9a96a'), 5), null, RZ);
    for (let k = 0; k < 10; k++) { const a = 0.6 + (k - 5) * 0.09, r = RX + 20 + (k % 3) * 12; s.box(cx + Math.cos(a) * r - 6, 0, cz + Math.sin(a) * r * RZ - 5, cx + Math.cos(a) * r + 6, 5 + (k % 4) * 3, cz + Math.sin(a) * r * RZ + 5, trav); }
  },
  // THÁP ĐỒNG HỒ LONDON: a gothic tower with four lit clock faces and a spire, the long parliament beside it
  clock(T) {
    const [x0, z0, x1, z1] = T.solid[0], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ch = chunkAt(cx, cz), s = ch.g.solid, sand = mat(rgb01('#c8ae74'), 6), gold = rgb01('#c9a54a'), roof = rgb01('#3e4a46');
    s.box(x0, 0, z0, x1, 220, z1, sand);
    for (let k = 1; k < 6; k++) for (const f of [-1, 1]) { const o = -32 + k * 64 / 6; s.box(cx + o - 1.5, 10, cz + f * 32 - 1.2, cx + o + 1.5, 216, cz + f * 32 + 1.2, rgb01('#b49a62')); s.box(cx + f * 32 - 1.2, 10, cz + o - 1.5, cx + f * 32 + 1.2, 216, cz + o + 1.5, rgb01('#b49a62')); }
    s.box(x0 - 4, 220, z0 - 4, x1 + 4, 282, z1 + 4, sand);
    for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const fx = cx + nx * 36.3, fz = cz + nz * 36.3;
      sVDisc(ch.g.glow, fx, 251, fz, 22, nx, nz, 20, rgb01('#fff6dc'));
      sVDisc(s, fx - nx * 0.1, 251, fz - nz * 0.1, 25, nx, nz, 20, gold);
      const tx = -nz, tz = nx;
      sBeam(s, [fx + nx * 0.6, 251, fz + nz * 0.6], [fx + nx * 0.6 + tx * 4, 266, fz + nz * 0.6 + tz * 4], 1.6, rgb01('#1b1b1b'));
      sBeam(s, [fx + nx * 0.6, 251, fz + nz * 0.6], [fx + nx * 0.6 + tx * 12, 247, fz + nz * 0.6 + tz * 12], 1.6, rgb01('#1b1b1b'));
    }
    s.box(x0 + 4, 282, z0 + 4, x1 - 4, 310, z1 - 4, sand);
    sPyramid(s, cx, cz, 30, 90, roof, 310);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { s.box(cx + sx * 30 - 3, 282, cz + sz * 30 - 3, cx + sx * 30 + 3, 330, cz + sz * 30 + 3, sand); sPyramid(s, cx + sx * 30, cz + sz * 30, 4, 18, roof, 330); }
    s.cyl(cx, cz, 400, 420, 1.2, 5, gold);
    // the parliament: long, with buttresses and small spires all along, and a taller tower at the far end
    const [p0, q0, p1, q1] = T.solid[1], g2 = chunkAt((p0 + p1) / 2, (q0 + q1) / 2).g.solid;
    g2.box(p0, 0, q0, p1, 78, q1, sand); g2.gable(p0, q0 + 6, p1, q1 - 6, 78, 24, roof, sand);
    for (let x = p0 + 20; x < p1; x += 40) for (const z of [q0, q1]) { g2.box(x - 3, 0, z - 3, x + 3, 92, z + 3, rgb01('#b49a62')); sPyramid(g2, x, z, 3.5, 14, roof, 92); }
    for (let x = p0 + 40; x < p1; x += 40) for (const [z, f] of [[q0 - 0.2, -1], [q1 + 0.2, 1]]) for (const y of [14, 40]) ch.g.glow.box(x - 6, y, z - 0.1 * f, x + 6, y + 14, z + 0.1 * f, rgb01('#ffe7a8'));
    g2.box(p1 - 60, 0, q0 - 6, p1, 170, q1 + 6, sand); sPyramid(g2, p1 - 30, (q0 + q1) / 2, 30, 34, roof, 170);
    hgMark(p0, q0, p1, q1, 100); hgMark(p1 - 60, q0, p1, q1, 200);
  },
  // TƯỢNG NỮ THẦN TỰ DO: star-shaped fort, a tall pedestal, the copper-green figure with torch and tablet
  statue(T) {
    const cx = T.x, cz = T.y, ch = chunkAt(cx, cz), s = ch.g.solid, stone = mat(rgb01('#b5ab95'), 7), cu = rgb01('#5fa596'), cuD = rgb01('#4d8a7c');
    s.rbox(cx, cz, 0, 150, 150, 0, 16, stone); s.rbox(cx, cz, Math.PI / 4, 150, 150, 0, 16, stone);
    s.box(cx - 46, 16, cz - 46, cx + 46, 40, cz + 46, stone);
    s.box(cx - 36, 40, cz - 36, cx + 36, 120, cz + 36, mat(rgb01('#c6bca6'), 7));
    s.box(cx - 40, 120, cz - 40, cx + 40, 128, cz + 40, stone);
    for (const f of [-1, 1]) { s.box(cx - 16, 70, cz + f * 36.3 - 0.2, cx + 16, 100, cz + f * 36.3 + 0.2, rgb01('#9a917d')); s.box(cx + f * 36.3 - 0.2, 70, cz - 16, cx + f * 36.3 + 0.2, 100, cz + 16, rgb01('#9a917d')); }
    // the figure (facing south, out to sea)
    sRing(s, cx, cz, 128, 210, 24, 15, 12, cu);
    sRing(s, cx, cz, 210, 222, 15, 11, 12, cuD);
    s.ico(cx, 232, cz, 11, cu);
    for (let k = 0; k < 7; k++) { const a = Math.PI * (0.15 + k * 0.7 / 6); sBeam(s, [cx + Math.cos(a) * 9, 240, cz + Math.sin(a) * 9], [cx + Math.cos(a) * 22, 250, cz + Math.sin(a) * 22], 2, cu); }
    sBeam(s, [cx + 13, 214, cz], [cx + 17, 290, cz + 4], 6, cu);              // the raised right arm
    s.cyl(cx + 17, cz + 4, 290, 300, 4, 8, gold());
    ch.g.glow.box(cx + 13, 300, cz, cx + 21, 316, cz + 8, rgb01('#ffb347'));   // the flame, lit
    sBeam(s, [cx - 14, 210, cz], [cx - 16, 180, cz + 10], 6, cu);            // left arm
    s.rbox(cx - 18, cz + 14, 0.3, 16, 5, 172, 198, cuD);                    // the tablet
    hgMark(cx - 46, cz - 46, cx + 46, cz + 46, 250);
    function gold() { return rgb01('#c9a54a'); }
  },
};
