// ĐẢO (1h-island.js): the wild land round the parts of the map, from the 40-unit grid WG: beaches sloping
// into the sea, grass, and Gia Lâm's ranges carried on (forest, rock, snow on the highest tops); pines
// The ground's colour everywhere off Gia Lâm (the user asked for the landscapes to flow into each other,
// not sit in boxes): each place takes the colour of its landscape (rawGround), sampled round a ring at a
// point pushed about by noise, so the borders wander and blend over a few hundred units.
const GD = { grass: ['#5f7d3f', 4], wild: ['#5f8240', 4], land: ['#647f43', 4], desert: ['#d8b979', 5] };
const gdc = G => G.c || (G.c = [...rgb01(G[0]), G[1]]);
function rawGround(x, y) {
  if (inBox(NORTH, x, y)) return gdc(NB_GROUND[nBiome(x, y)]);
  if (inBelt(x, y)) return gdc(BZ_GROUND[bZoneAt(y).k]);
  if (inBox(SOUTH, x, y)) { const bw = RW + 10; return gdc(x > SX[0] + bw && x < SX[1] - bw && y > SY[1] + bw && y < SY[2] - bw ? GD.desert : GD.grass); }
  if (inLandBox(x, y)) return gdc(GD.land);
  return gdc(inContent(x, y) ? GD.grass : GD.wild);
}
function groundCol(x, y) {
  const wx = x + 900 * (vnoise(x / 2000, y / 2000, 81) - 0.5) + 260 * (vnoise(x / 520, y / 520, 82) - 0.5);
  const wy = y + 900 * (vnoise(x / 2000, y / 2000, 83) - 0.5) + 260 * (vnoise(x / 520, y / 520, 84) - 0.5);
  const c0 = rawGround(wx, wy); let r = c0[0] * 2, g = c0[1] * 2, b = c0[2] * 2, n = 2;
  for (let i = 0; i < 12; i++) { const a = i * TAU / 6 + (i < 6 ? 0 : 0.5), R = i < 6 ? 200 : 440, q = rawGround(wx + R * Math.cos(a), wy + R * Math.sin(a)); r += q[0]; g += q[1]; b += q[2]; n++; }
  const v = 0.9 + 0.17 * vnoise(x / 900, y / 900, 85);
  return [r / n * v, g / n * v, b / n * v, c0[3]];
}
// those colours once per WG vertex (the sea left out)
let WGC = null;
function wgCols() {
  if (WGC) return WGC;
  WGC = { c: new Float32Array(WG.nx * WG.ny * 3), m: new Uint8Array(WG.nx * WG.ny) };
  for (let j = 0; j < WG.ny; j++) for (let i = 0; i < WG.nx; i++) {
    const k = i + j * WG.nx; if (WG.d[k] > 80) continue;
    const q = groundCol(WG.ox + i * WG.s, WG.oy + j * WG.s); WGC.c[k * 3] = q[0]; WGC.c[k * 3 + 1] = q[1]; WGC.c[k * 3 + 2] = q[2]; WGC.m[k] = q[3];
  }
  return WGC;
}
const wgCol = k => [WGC.c[k * 3], WGC.c[k * 3 + 1], WGC.c[k * 3 + 2]];
// the flat ground of the parts (not Gia Lâm, the city, the east district or the river): cut on the edges of those boxes
const flatPart = (x, y) => ISL_FLAT.some(B => inBox(B, x, y)) && !inLandBox(x, y) && !inCitySlab(x, y) && !inEastSlab(x, y) && !inMRiver(x, y);
const ISL_CUTX = [], ISL_CUTY = [];
function islCuts() {
  if (ISL_CUTX.length) return;
  const B = [...ISL_FLAT, LAND, { x0: -SHORE, x1: SPAN + SHORE, y0: -SHORE, y1: SPAN + SHORE }, EBOUND, { x0: MG.x0, x1: MG.x1, y0: MRIV.y0, y1: MRIV.y1 }];
  for (const b of B) { ISL_CUTX.push(b.x0, b.x1); ISL_CUTY.push(b.y0, b.y1); }
}
function buildIsland(gl0) {
  if (!ISLAND) return;
  wgCols(); islCuts();
  const S = WG.s, nx = WG.nx, OFF = 0.25;
  const grass = rgb01('#5e8a3e'), grass2 = rgb01('#66903f'), forest = rgb01('#3b6a33'), forest2 = rgb01('#45743a'), rock = rgb01('#857f70'), rock2 = rgb01('#9a9383');
  const snow = rgb01('#eef2f5'), sand = rgb01('#dcc792'), wet = rgb01('#b9a674'), bed = rgb01('#9c8a62');
  const nearSandy = (x, y) => boxDist(SOUTH, x, y) < 320 || (x > BELT.x1 - 40 && y > 8500);
  let GC = grass;
  const nrmAt = (k, L) => { const X = k % nx, Y = (k / nx) | 0, v = (a, b) => WG.h[clamp(a, 0, nx - 1) + clamp(b, 0, WG.ny - 1) * nx]; const a = (v(X - 1, Y) - v(X + 1, Y)) / (2 * S), b = (v(X, Y - 1) - v(X, Y + 1)) / (2 * S), l = Math.hypot(a, b, 1); return [a / l, 1 / l, b / l]; };
  const colFor = (nrm, h, m, D, x, y, k) => {
    const v = 0.94 + (k % 7) * 0.018;
    let c, t;
    if (h < -7.2) { c = bed; t = 5; }
    else if (m < 4 && (D > -130 || (D > -420 && nearSandy(x, y)))) { c = D > -35 ? wet : sand; t = 5; }
    else if (nrm[1] < 0.5) { c = h > 380 ? rock2 : rock; t = 8; }
    else if (h > 660 && nrm[1] > 0.6) { c = snow; t = 7; }
    else if (h < 40) { c = mixRgb(GC, forest, sstep(4, 40, h)); t = 4; }
    else if (h < 330) { c = k % 3 ? forest : forest2; t = 4; }
    else { c = nrm[1] < 0.75 ? rock : forest2; t = nrm[1] < 0.75 ? 8 : 4; }
    return mat([Math.min(1, c[0] * v), Math.min(1, c[1] * v), Math.min(1, c[2] * v)], t);   // (a colour over 1 wraps round to 0: the snow had yellow patches)
  };
  const vy = k => WG.f[k] === 2 ? WG.h[k] : WG.h[k] - OFF;
  // one cell from grid vertex (i, j), n vertices wide: 2 (80 units) in the open, 1 (40) where it meets Gia Lâm
  const cell = (i, j, n) => {
    const k00 = i + j * nx, k10 = k00 + n, k01 = k00 + n * nx, k11 = k01 + n, ks = [k00, k10, k01, k11];
    if (ks.every(k => WG.f[k])) return;                        // inside the parts: their own ground
    if (ks.every(k => WG.d[k] > 140)) return;                  // deep sea: the water plane
    const L = S * n, x0 = WG.ox + i * S, y0 = WG.oy + j * S, x1 = x0 + L, y1 = y0 + L, cx = x0 + L / 2, cy = y0 + L / 2;
    if (ks.every(k => WG.f[k] !== 2 && Math.abs(WG.h[k]) < 0.01 && WG.d[k] < -140) && !nearSandy(cx, cy)) {
      const cm = c => [c[0], c[1], c[2], 4];
      chunkAt(cx, cy).g.ground.quadC([x0, -OFF, y0], [x1, -OFF, y0], [x1, -OFF, y1], [x0, -OFF, y1], [0, 1, 0], cm(wgCol(k00)), cm(wgCol(k10)), cm(wgCol(k11)), cm(wgCol(k01)));
      return;
    }
    GC = wgCol(k00);
    const a = [x0, vy(k00), y0], b = [x1, vy(k10), y0], c = [x1, vy(k11), y1], d = [x0, vy(k01), y1];
    const m = Math.max(WG.m[k00], WG.m[k10], WG.m[k01], WG.m[k11]), D = (WG.d[k00] + WG.d[k11]) / 2, kk = hash3(i, j, 17);
    const g = chunkAt(cx, cy).g[m > 6 ? 'solid' : 'ground'];
    // soft hills: each corner has its own colour and the ground's true normal, so no facets show; the shader (material
    // HILL_M) puts rock on the steep parts. Beaches, snow and the sea bed keep their own material
    if (DET_SOFT) {
      const sd = [0, 0, 0, 0], V = [k00, k10, k11, k01].map((k, q) => {
        const P = [a, b, c, d][q], N = nrmAt(k), h = P[1] + OFF, Dk = WG.d[k], wide = nearSandy(P[0], P[2]), gc = wgCol(k), v = 0.95 + 0.1 * vnoise(P[0] / 210, P[2] / 210, 63);
        let C = h < -7.2 ? bed : h > 640 && N[1] > 0.55 ? snow : h < 40 ? mixRgb(gc[0] + gc[1] > 0.1 ? gc : GC, forest, sstep(4, 40, h)) : forest2; if (h > 3) C = mixRgb(C, rungCol(C, P[0], P[2]), sstep(3, 24, h));
        // the beach fades into the grass (a saw edge of sand and grass triangles before)
        if (h >= -7.2 && h < 30) { const s = Math.max(wide ? sstep(-470, -360, Dk) : 0, sstep(-190, -95, Dk)) * (1 - sstep(6, 26, h)); sd[q] = s; if (s > 0) C = mixRgb(C, mixRgb(sand, wet, sstep(-70, -15, Dk)), s); }
        return [P, N, [Math.min(1, C[0] * v), Math.min(1, C[1] * v), Math.min(1, C[2] * v)]]; });
      const low = Math.max(a[1], b[1], c[1], d[1]) < 14, top = Math.min(a[1], b[1], c[1], d[1]) > 610, t = Math.max(...sd) > 0.55 || Math.min(a[1], b[1], c[1], d[1]) < -7 ? 5 : low ? 4 : top ? 7 : HILL_M;
      const T3 = (p, q, r) => { g.grow(3, 3); const ids = [p, q, r].map(v => g.v(...V[v][0], V[v][1], mat(V[v][2], t))), A = V[p][0], B = V[q][0], E = V[r][0]; const up = (B[2] - A[2]) * (E[0] - A[0]) - (B[0] - A[0]) * (E[2] - A[2]) > 0; g.I[g.ic++] = ids[0]; g.I[g.ic++] = ids[up ? 1 : 2]; g.I[g.ic++] = ids[up ? 2 : 1]; };
      if (kk & 1) { T3(0, 1, 2); T3(0, 2, 3); } else { T3(0, 1, 3); T3(1, 2, 3); }
      return;
    }
    const tri = (p, q, r, kh) => {
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
      let ax = uy * wz - uz * wy, ay = uz * wx - ux * wz, az = ux * wy - uy * wx; const l = Math.hypot(ax, ay, az) || 1; if (ay < 0) { ax = -ax; ay = -ay; az = -az; }
      g.tri(p, q, r, colFor([ax / l, ay / l, az / l], (p[1] + q[1] + r[1]) / 3 + OFF, m, D, cx, cy, kh), [ax, ay, az]);
    };
    if (kk & 1) { tri(a, b, c, kk); tri(a, c, d, kk >> 3); } else { tri(a, b, d, kk); tri(b, c, d, kk >> 3); }
  };
  // the parts' flat ground from vertex (i, j), n vertices wide: split where a box edge crosses it, each piece
  // coloured from the four corners (one photo material per piece: the nearest corner's)
  const part = (i, j, n) => {
    const k00 = i + j * nx, k10 = k00 + n, k01 = k00 + n * nx, k11 = k01 + n, L = S * n, x0 = WG.ox + i * S, y0 = WG.oy + j * S, x1 = x0 + L, y1 = y0 + L;
    if (![k00, k10, k01, k11].some(k => WG.f[k] === 1)) return;
    const xs = [x0, ...ISL_CUTX.filter(v => v > x0 && v < x1), x1].sort((a, b) => a - b), ys = [y0, ...ISL_CUTY.filter(v => v > y0 && v < y1), y1].sort((a, b) => a - b);
    const C = [wgCol(k00), wgCol(k10), wgCol(k01), wgCol(k11)], M = [WGC.m[k00], WGC.m[k10], WGC.m[k01], WGC.m[k11]];
    const at = (x, y, t) => { const u = (x - x0) / L, v = (y - y0) / L, c = [0, 1, 2].map(q => lerp(lerp(C[0][q], C[1][q], u), lerp(C[2][q], C[3][q], u), v)); c.push(t); return c; };
    for (let a = 0; a + 1 < xs.length; a++) for (let b = 0; b + 1 < ys.length; b++) {
      const ax = xs[a], bx = xs[a + 1], ay = ys[b], by = ys[b + 1], cx = (ax + bx) / 2, cy = (ay + by) / 2;
      if (bx - ax < 0.5 || by - ay < 0.5 || !flatPart(cx, cy)) continue;
      const t = M[(cx - x0 > L / 2 ? 1 : 0) + (cy - y0 > L / 2 ? 2 : 0)] || 4;
      chunkAt(cx, cy).g.ground.quadC([ax, 0, ay], [bx, 0, ay], [bx, 0, by], [ax, 0, by], [0, 1, 0], at(ax, ay, t), at(bx, ay, t), at(bx, by, t), at(ax, by, t));
    }
  };
  for (let j = 0; j + 2 < WG.ny; j += 2) for (let i = 0; i + 2 < nx; i += 2) {
    let land = false;
    for (let b = 0; b <= 2 && !land; b++) for (let a = 0; a <= 2; a++) if (WG.f[i + a + (j + b) * nx] === 2) { land = true; break; }
    if (!land && WG.fine && WG.fine[i + j * nx]) land = true;   // by a road on a slope (1i-elev.js)
    if (!land) { cell(i, j, 2); part(i, j, 2); continue; }
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { cell(i + a, j + b, 1); part(i + a, j + b, 1); }
  }
  // trees: pines on the slopes (standing on the ground there), the broad trees are drawn with the others
  // each pine: a tapering trunk and 5 drooping tiers in mixed greens, each a little off-centre, a pale new tip
  const bark = rgb01('#5a4632'), greens = ['#2f5a32', '#27502d', '#3a6838', '#335f2f'].map(rgb01), tip = rgb01('#4f8046');
  for (const T of ISL_TREES) {
    if (!T.pine) continue;
    const g = chunkAt(T.x, T.y).g.solid, h = T.h, r = T.r, z = T.z, hs = hash3(T.x | 0, T.y | 0, 53);
    if (LEAF.on) { firTree(T.x, T.y, z, h, r, greens[hs % 4], hs >>> 3, z > 560 ? 0.8 : 0); continue; }
    g.cyl(T.x, T.y, z, z + h * 0.3, 2, 6, bark);
    g.cyl(T.x, T.y, z + h * 0.3, z + h * 0.8, 1.2, 5, bark);
    for (let k = 0; k < 5; k++) {
      const a = (hash3(hs, k, 3) % 628) / 100, o = r * 0.06, x = T.x + Math.cos(a) * o, y = T.y + Math.sin(a) * o, f = k / 4;
      g.cone(x, y, z + h * (0.16 + f * 0.6), z + h * (0.4 + f * 0.6), r * (1.08 - f * 0.66), 8, k === 4 ? tip : greens[(hs + k) % 4]);
    }
  }
  buildRing();
}
// ĐƯỜNG VÀNH ĐAI (1h-island.js): one mitered strip through the main line's nodes (edge lines, centre dashes),
// guard rails in the mountains and over the bay; the bridge gets a deck edge, pillars down into the sea; spurs
// are straight strips running in under the road
function buildRing() {
  const P = RCHAIN; if (P.length < 2) return;
  const asph = cc('asphalt'), line = cc('line'), steel = rgb01('#c9ced4'), conc = rgb01('#b8b4aa');
  const bushC = ['#4d7a35', '#3d6b2f', '#5e8a3a'].map(rgb01), bloom = ['#d9578a', '#f0c23a', '#e8e4dc'].map(rgb01);
  const conc2 = rgb01('#d4d0c6'), yel = rgb01('#e2b83a'), shoulder = rgb01('#8f8a7e'), post = rgb01('#eeeae2'), refl = rgb01('#ff8a1e');
  const off = [];
  for (let i = 0; i < P.length; i++) {
    const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
    let nx = -dy / l, ny = dx / l, k = 1;
    if (i > 0 && i < P.length - 1) { const sx = P[i + 1].x - P[i].x, sy = P[i + 1].y - P[i].y, sl = Math.hypot(sx, sy) || 1; k = 1 / Math.max(0.7, nx * -sy / sl + ny * sx / sl); }
    off.push([nx * k, ny * k]);
  }
  const at = (i, w) => [P[i].x + off[i][0] * w, P[i].y + off[i][1] * w];
  // on (or right beside) a road that joins or crosses: no bush there
  const side = REDGES.filter(e => !e.main && !e.deo).concat(LM.edges.filter(e => nodes[e.a].ring || nodes[e.b].ring)).map(e => [nodes[e.a], nodes[e.b]]); if (SX.length) side.push([{ x: SX[0], y: SY[0] }, { x: SX[0], y: SY[SY.length - 1] }]);
  const onSideRoad = (x, y) => (DEO.near && DEO.near(x, y) < DEO.w + 18) || side.some(([A, B]) => { const dx = B.x - A.x, dy = B.y - A.y, t = clamp(((x - A.x) * dx + (y - A.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - A.x - dx * t, y - A.y - dy * t) < RW + 18; });
  const H = i => P[i].ez || 0;   // the bay bridge's height at each node (1i-elev.js)
  const band = (g, i, w0, w1, y, col) => { const a0 = at(i, w0), a1 = at(i, w1), b1 = at(i + 1, w1), b0 = at(i + 1, w0), ya = y + H(i), yb = y + H(i + 1); g.quad([a0[0], ya, a0[1]], [b0[0], yb, b0[1]], [b1[0], yb, b1[1]], [a1[0], ya, a1[1]], [0, 1, 0], col); };
  const rail = (g, i, s) => {
    const a = at(i, s * (HWY + 8)), b = at(i + 1, s * (HWY + 8)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l * s, 0, dx / l * s];
    const ha = H(i), hb = H(i + 1);
    g.quad([a[0], ha + 3, a[1]], [b[0], hb + 3, b[1]], [b[0], hb + 6.5, b[1]], [a[0], ha + 6.5, a[1]], n, steel);
    g.quad([a[0], ha + 6.5, a[1]], [b[0], hb + 6.5, b[1]], [b[0], hb + 3, b[1]], [a[0], ha + 3, a[1]], [-n[0], 0, -n[2]], steel);
    g.box(a[0] - 0.7, ha, a[1] - 0.7, a[0] + 0.7, ha + 6, a[1] + 0.7, steel);
  };
  // a concrete barrier on the bridge (the rail sits on top of it): inner face, top, outer face
  const barrier = (g, i, s) => {
    const ha = H(i), hb = H(i + 1);
    for (const [w, n] of [[HWY + 5, -s], [HWY + 9, s]]) {
      const a = at(i, s * w), b = at(i + 1, s * w), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nn = [-dy / l * n, 0, dx / l * n];
      const q = n * s > 0 ? [[a[0], ha, a[1]], [b[0], hb, b[1]], [b[0], hb + 4, b[1]], [a[0], ha + 4, a[1]]] : [[a[0], ha + 4, a[1]], [b[0], hb + 4, b[1]], [b[0], hb, b[1]], [a[0], ha, a[1]]];
      g.quad(q[0], q[1], q[2], q[3], nn, conc2);
    }
    band(g, i, s > 0 ? HWY + 5 : -(HWY + 9), s > 0 ? HWY + 9 : -(HWY + 5), 4, conc2);
  };
  for (let i = 0; i + 1 < P.length; i++) {
    const A = P[i], B = P[i + 1], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, g = chunkAt(mx, my).g, br = onRingBridge(mx, my);
    band(g.ground, i, -HWY, HWY, 0.2, asph);
    // two lanes each way: edge lines, a dashed line between the lanes, a double yellow line in the middle
    for (const s of [-1, 1]) {
      band(g.ground, i, s * (HWY - 6), s * (HWY - 3.6), 0.24, line);
      if (i % 2 === 0) band(g.ground, i, s * (HWY / 2 - 0.9), s * (HWY / 2 + 0.9), 0.24, line);
      band(g.ground, i, s * 1.1, s * 2.7, 0.24, yel);
    }
    // a gravel shoulder beyond the asphalt; white posts with orange reflectors along the open road
    if (!br) for (const s of [-1, 1]) {
      band(g.ground, i, s * HWY, s * (HWY + 12), 0.16, shoulder);
      if (i % 3 === 1 && A.nb.length === 2) { const [x, z] = at(i, s * (HWY + 7)); g.solid.box(x - 0.7, 0, z - 0.7, x + 0.7, 6, z + 0.7, post); g.solid.box(x - 0.75, 4, z - 0.75, x + 0.75, 5.2, z + 0.75, refl); }
    }
    // shrubs and flowering bushes in the verge beyond the shoulder (a hash, not the world's random stream)
    if (!br && A.nb.length === 2) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) {
      const hq = hash3(i, s + 5, 77 + q); if (hq % 5 > 2) continue;
      const d = s * (HWY + 22 + hq % 46), t = (hq >>> 6) % 100 / 100, a = at(i, d), b = at(i + 1, d), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      if (islandD(x, y) > -30 || onSideRoad(x, y)) continue;
      const z = landHeight(x, y), r = 7 + hq % 8, c = hq % 7 === 0 ? bloom[(hq >>> 3) % 3] : bushC[(hq >>> 4) % 3];
      crown(g.solid, x, z + r * 0.45, y, r, 0.6, c, hq, 0);
      if (hq % 3 === 0) crown(g.solid, x + r * 0.9, z + r * 0.3, y + r * 0.4, r * 0.7, 0.6, bushC[hq % 3], hq + 1, 0);
    }
    const steep = wildAt(mx + off[i][0] * (HWY + 60), my + off[i][1] * (HWY + 60)) > 25 || wildAt(mx - off[i][0] * (HWY + 60), my - off[i][1] * (HWY + 60)) > 25;
    if ((br || steep) && A.nb.length === 2 && B.nb.length === 2) for (const s of [-1, 1]) { rail(g.solid, i, s); if (br) barrier(g.solid, i, s); }
    if (br) {   // the deck's edge and a pillar pair under every other node
      const ha = H(i), hb = H(i + 1);
      for (const s of [-1, 1]) { const a = at(i, s * (HWY + 10)), b = at(i + 1, s * (HWY + 10)); g.solid.quad([a[0], ha - 3, a[1]], [b[0], hb - 3, b[1]], [b[0], hb + 0.2, b[1]], [a[0], ha + 0.2, a[1]], [off[i][0] * s, 0, off[i][1] * s], conc); }
      band(g.solid, i, -(HWY + 10), HWY + 10, -3, conc);
      // a pier under every other node: two columns on a cap beam, down into the sea (or the ground)
      if (i % 2 === 0 && ha > 6) {
        const base = islandD(A.x, A.y) > -20 ? -24 : 0;
        for (const s of [-0.6, 0.6]) { const [x, z] = at(i, s * HWY); g.solid.cyl(x, z, base, ha - 6, ha > 30 ? 7.5 : 6, 10, conc); }
        const [x0, z0] = at(i, -0.8 * HWY), [x1, z1] = at(i, 0.8 * HWY);
        g.solid.box(Math.min(x0, x1) - 5, ha - 8, Math.min(z0, z1), Math.max(x0, x1) + 5, ha - 3, Math.max(z0, z1), conc);
      }
    }
  }
  bayTowers(steel, conc);
  for (const e of REDGES) {
    if (e.main || e.deo) continue;
    const A = nodes[e.a], B = nodes[e.b], Lh = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / Lh, uy = (B.y - A.y) / Lh, n = Math.ceil(Lh / 300), vx = -uy, vy = ux;
    for (let k = 0; k < n; k++) {
      const s = Lh * k / n, t = Lh * (k + 1) / n, ax = A.x + ux * s, ay = A.y + uy * s, bx = A.x + ux * t, by = A.y + uy * t, g = chunkAt((ax + bx) / 2, (ay + by) / 2).g.ground;
      g.quad([ax - vx * RW, 0.19, ay - vy * RW], [bx - vx * RW, 0.19, by - vy * RW], [bx + vx * RW, 0.19, by + vy * RW], [ax + vx * RW, 0.19, ay + vy * RW], [0, 1, 0], asph);
      for (let d = Math.max(s, RW + 10); d + 18 <= Math.min(t, Lh - RW - 10); d += 34) { const px = A.x + ux * d, py = A.y + uy * d; g.quad([px - vx * 1.1, 0.24, py - vy * 1.1], [px + ux * 18 - vx * 1.1, 0.24, py + uy * 18 - vy * 1.1], [px + ux * 18 + vx * 1.1, 0.24, py + uy * 18 + vy * 1.1], [px + vx * 1.1, 0.24, py + vy * 1.1], [0, 1, 0], line); }
    }
  }
}

// CẦU VỊNH (1i-elev.js): two H towers over the crest, a fan of stays from each to the deck's edges, red lights
// on top (glow); the deck itself is the ring road's strip above
function bayTowers(steel, conc) {
  if (!BAY.E) return;
  const y = RING_BR.y, w = HWY + 16, white = rgb01('#e9e6df'), red = rgb01('#ff3a2a');
  const cable = rgb01('#f2f0ea');
  for (const tx of BAY.towers) {
    const h = bayH(tx), top = h + 190, ch = chunkAt(tx, y), S = ch.g.solid;
    // each leg narrows in 4 steps from a wide footing in the sea to a slim tip
    for (const s of [-1, 1]) {
      const z = y + s * w;
      S.box(tx - 14, -24, z - 12, tx + 14, 2, z + 12, conc);   // footing at the waterline
      const steps = [[2, h - 10, 8.5], [h - 10, h + 60, 7.5], [h + 60, top - 40, 6.5], [top - 40, top, 5.5]];
      for (const [z0, z1, r] of steps) S.box(tx - r, z0, z - r, tx + r, z1, z + r, white);
      ch.g.glow.box(tx - 1.2, top, z - 1.2, tx + 1.2, top + 3, z + 1.2, red);
      ch.g.glow.box(tx - 1, top - 70, z - s * 6.6 - 1, tx + 1, top - 68, z - s * 6.6 + 1, red);
    }
    S.box(tx - 5, top - 20, y - w, tx + 5, top - 8, y + w, white);   // top beam
    S.box(tx - 4.5, top - 90, y - w, tx + 4.5, top - 80, y + w, white);   // middle beam
    S.box(tx - 6, h - 14, y - w, tx + 6, h - 3, y + w, conc);   // beam under the deck
    hgMark(tx - 9, y - w - 9, tx + 9, y + w + 9, top);
    // stays: a fan of 10 cables each way from the upper leg down to the deck edge
    for (const s of [-1, 1]) for (const dir of [-1, 1]) for (let k = 1; k <= 10; k++) {
      const dx = dir * k * 44, x1 = tx + dx, h1 = bayH(x1) + 4, z = y + s * (HWY + 9), ht = top - 24 - k * 6;
      const len = Math.hypot(dx, ht - h1), yaw = Math.atan2(0, -dx), pitch = Math.atan2(ht - h1, Math.abs(dx));
      plank(chunkAt(x1, y).g.solid, x1, h1, z, yaw, pitch, len, 1.1, 1.1, cable);
    }
  }
}
