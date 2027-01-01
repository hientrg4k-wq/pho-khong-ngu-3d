/* =========================================================
   3D renderer, mainland meshes (data in 1b-land.js):
   terrain, karst peaks, rice fields, roads, sea bridges, villages
   ========================================================= */
function buildLand(gl0) {
  const base = rgb01('#6f8048');
  // the plain itself (dykes show between the rice fields) and its coast
  // flat sheets, except over Gia Lâm's river and dykes (those cells are terrain triangles, buildTerrain)
  const S = LG.s, Gm = GLAM, gj0 = Math.round((Gm.y0 - LAND.y0) / S), gj1 = gj0 + Gm.ny - 1, ia = Math.round((Gm.x0 - 200 - LAND.x0) / S), last = LG.nx - 1;
  gl0.land.flat(LAND.x0, LAND.y0, LAND.x1, Gm.y0, 0, base); gl0.land.flat(LAND.x0, Gm.y1, LAND.x1, LAND.y1, 0, base);
  gl0.land.flat(LAND.x0, Gm.y0, LAND.x0 + ia * S, Gm.y1, 0, base);
  const flatAt = (i, j) => Math.abs(lgAt(i, j)) < 0.3;
  for (let j = gj0; j < gj1; j++) {
    let run = null;
    for (let i = ia; i <= last; i++) {
      const ok = i < last && flatAt(i, j) && flatAt(i + 1, j) && flatAt(i, j + 1) && flatAt(i + 1, j + 1);
      if (ok && run === null) run = i;
      else if (!ok && run !== null) { gl0.land.flat(LAND.x0 + run * S, LAND.y0 + j * S, LAND.x0 + i * S, LAND.y0 + (j + 1) * S, 0, base); run = null; }
    }
    // the sliver between the last grid column and the shore
    const x0 = LAND.x0 + last * S, y0 = LAND.y0 + j * S, a = lgAt(last, j), b = lgAt(last, j + 1);
    if (flatAt(last, j) && flatAt(last, j + 1)) gl0.land.flat(x0, y0, LAND.x1, y0 + S, 0, base);
    else gl0.land.quad([x0, a, y0], [x0, b, y0 + S], [LAND.x1, b, y0 + S], [LAND.x1, a, y0], [0, 1, 0], rgb01('#7d6f52'));
  }
  // the shore: a low cliff down to the water, open where the Đuống runs out into the Red River
  const cliff = mat(rgb01('#6b6458'), 8);
  for (let j = 0; j < LG.ny - 1; j++) {
    const y0 = LAND.y0 + j * S, y1 = Math.min(LAND.y1, y0 + S), a = Math.min(0, lgAt(last, j)), b = Math.min(0, lgAt(last, j + 1));
    gl0.land.quad([LAND.x1, -22, y0], [LAND.x1, -22, y1], [LAND.x1, b, y1], [LAND.x1, a, y0], [1, 0, 0], cliff);
  }
  buildTerrain(); buildPeaks(); buildPaddies(); buildLandRoads(); buildTowns(); buildHouses(); buildBase(); buildPHQ(); buildArena(); buildNest();
}

// hills and mountains: flat-shaded triangles coloured by height and steepness
function buildTerrain() {
  const S = LG.s, grass = rgb01('#5e8a3e'), forest = rgb01('#3b6a33'), forest2 = rgb01('#45743a'), rock = rgb01('#857f70'), rock2 = rgb01('#9a9383'), cliff = mat(rgb01('#6b6458'), 8);
  const bed = rgb01('#4e4a3c'), mud = rgb01('#7d6f52'), sand = rgb01('#a39370');
  const colFor = (n, y, k) => {
    const v = 0.93 + (k % 7) * 0.02;
    if (y < -0.3) { const c = y < -7 ? bed : n[1] > 0.97 ? sand : mud; return [c[0] * v, c[1] * v, c[2] * v, 5]; }
    const c = n[1] < 0.5 ? (y > 380 ? rock2 : rock) : y < 40 ? grass : y < 330 ? (k % 3 ? forest : forest2) : n[1] < 0.75 ? rock : forest2;
    return [c[0] * v, c[1] * v, c[2] * v, c === rock || c === rock2 ? 8 : 4];
  };
  const tri = (g, a, b, c, k) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    g.tri(a, b, c, colFor([nx / l, ny / l, nz / l], (a[1] + b[1] + c[1]) / 3, k), [nx, ny, nz]);
  };
  for (let j = 0; j < LG.ny - 1; j++) for (let i = 0; i < LG.nx - 1; i++) {
    const h00 = lgAt(i, j), h10 = lgAt(i + 1, j), h01 = lgAt(i, j + 1), h11 = lgAt(i + 1, j + 1);
    if (Math.abs(h00) < 0.3 && Math.abs(h10) < 0.3 && Math.abs(h01) < 0.3 && Math.abs(h11) < 0.3) continue;
    const x0 = LAND.x0 + i * S, y0 = LAND.y0 + j * S, x1 = x0 + S, y1 = y0 + S, g = chunkAt(x0 + S / 2, y0 + S / 2).g.solid, k = hash3(i, j, 5);
    const a = [x0, h00, y0], b = [x1, h10, y0], c = [x1, h11, y1], d = [x0, h01, y1];
    if (DET_SOFT && Math.min(h00, h10, h01, h11) > -0.3) {   // soft hills (as in 3r-island.js)
      const N = (p, q) => { const u = (lgAt(p - 1, q) - lgAt(p + 1, q)) / (2 * S), v = (lgAt(p, q - 1) - lgAt(p, q + 1)) / (2 * S), l = Math.hypot(u, v, 1); return [u / l, 1 / l, v / l]; };
      const V = [[a, N(i, j)], [b, N(i + 1, j)], [c, N(i + 1, j + 1)], [d, N(i, j + 1)]], col = p => { const y = p[1], c = y < 0 ? mud : y < 40 ? mix3(grass, forest, clamp(y / 40, 0, 1)) : y < 330 ? forest : forest2, w = y > 2 ? sstep(2, 24, y) * sstep(1, 8, hillsRaw(p[0], p[2])) : 0; return mat(w > 0 ? mix3(c, rungCol(c, p[0], p[2]), w) : c, HILL_M); };
      const T3 = (p, q, r) => { g.grow(3, 3); const ids = [p, q, r].map(v => g.v(...V[v][0], V[v][1], col(V[v][0]))), A = V[p][0], B = V[q][0], E = V[r][0]; const up = (B[2] - A[2]) * (E[0] - A[0]) - (B[0] - A[0]) * (E[2] - A[2]) > 0; g.I[g.ic++] = ids[0]; g.I[g.ic++] = ids[up ? 1 : 2]; g.I[g.ic++] = ids[up ? 2 : 1]; };
      if (k & 1) { T3(0, 1, 2); T3(0, 2, 3); } else { T3(0, 1, 3); T3(1, 2, 3); }
    } else if (k & 1) { tri(g, a, b, c, k); tri(g, a, c, d, k >> 3); } else { tri(g, a, b, d, k); tri(g, b, c, d, k >> 3); }
    // skirts where the mountains meet the edge of the world
    if (i === 0) g.quad([x0, -16, y0], [x0, -16, y1], [x0, h01, y1], [x0, h00, y0], [-1, 0, 0], cliff);
    if (j === 0) g.quad([x0, -16, y0], [x1, -16, y0], [x1, h10, y0], [x0, h00, y0], [0, 0, -1], cliff);
    if (j === LG.ny - 2) g.quad([x0, -16, y1], [x1, -16, y1], [x1, h11, y1], [x0, h01, y1], [0, 0, 1], cliff);
    if (i === LG.nx - 2) g.quad([x1, -16, y0], [x1, -16, y1], [x1, h11, y1], [x1, h10, y0], [1, 0, 0], cliff);
  }
}

// karst peaks: bulging limestone towers with green ledges
function buildPeaks() {
  const rock = mat(rgb01('#9b9686'), 8), rock2 = mat(rgb01('#8a8576'), 8), moss = mat(rgb01('#4f7f3d'), 4), K = 11;
  for (const p of PEAKS) {
    const g = chunkAt(p.x, p.y).g.solid;
    const lv = [[0, 1], [0.22, 1.02], [0.45, 0.9], [0.64, 0.82], [0.8, 0.62], [0.93, 0.38]];
    const ring = lv.map(([t, rk], L) => {
      const pts = [];
      for (let k = 0; k < K; k++) { const a = k / K * TAU, w = rk * p.r * (0.82 + 0.3 * (hash3(p.seed, k, L) / 4294967296)); pts.push([p.x + Math.cos(a) * w, t * p.h, p.y + Math.sin(a) * w]); }
      return pts;
    });
    for (let L = 0; L < ring.length - 1; L++) for (let k = 0; k < K; k++) {
      const k1 = (k + 1) % K, a = ring[L][k], b = ring[L][k1], c = ring[L + 1][k1], d = ring[L + 1][k];
      const am = (k + 0.5) / K * TAU, col = L === 2 || L === 4 ? moss : (k + L) % 2 ? rock : rock2;
      g.tri(a, b, c, col, [Math.cos(am), 0.25, Math.sin(am)]); g.tri(a, c, d, col, [Math.cos(am), 0.25, Math.sin(am)]);
    }
    const top = ring[ring.length - 1], apex = [p.x, p.h, p.y];
    for (let k = 0; k < K; k++) g.tri(top[k], top[(k + 1) % K], apex, moss, [0, 1, 0]);
    hgMark(p.x - p.r * 0.6, p.y - p.r * 0.6, p.x + p.r * 0.6, p.y + p.r * 0.6, p.h * 0.9);
  }
}

function buildPaddies(fields = PADDIES) {
  const earth = rgb01('#827151'), water = rgb01('#92aaa0'), riceA = rgb01('#789e4e'), riceB = rgb01('#4c7a38'), ripe = rgb01('#d9c269');
  for (const f of fields) {
    const c = rgb01(PADDY_COL[f.k]), v = 0.94 + (hash3(f.x0 | 0, f.y0 | 0, 9) % 13) * 0.01;
    const G = chunkAt((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2).g.ground;
    G.flat(f.x0, f.y0, f.x1, f.y1, 0.12, [c[0] * v, c[1] * v, c[2] * v]);
    G.flat(f.x0, f.y0, f.x1, f.y0 + 1.8, 0.24, earth); G.flat(f.x0, f.y1 - 1.8, f.x1, f.y1, 0.24, earth);
    G.flat(f.x0, f.y0 + 1.8, f.x0 + 1.8, f.y1 - 1.8, 0.24, earth); G.flat(f.x1 - 1.8, f.y0 + 1.8, f.x1, f.y1 - 1.8, 0.24, earth);
    if (f.k === 'flood') {
      for (let row = 0; row < 3; row++) { const y = f.y0 + (f.y1 - f.y0) * (0.2 + row * 0.27); G.flat(f.x0 + 8, y, f.x1 - 8, y + 1.3, 0.17, water); }
      continue;
    }
    const rows = f.k === 'vegetables' ? 7 : f.k === 'orchard' ? 4 : 6;
    for (let row = 0; row < rows; row++) {
      const y = f.y0 + 12 + row * (f.y1 - f.y0 - 24) / rows;
      const band = (row + (hash3(f.x0 | 0, f.y0 | 0, row) & 1)) % 2;
      const tint = f.k === 'ripe' ? ripe : band ? riceA : riceB;
      G.flat(f.x0 + 8, y, f.x1 - 8, y + (f.k === 'vegetables' ? 2.4 : 1.4), 0.2, tint);
    }
  }
}

/* Lane paint for the four-lane roads (highways, mainland roads, the towns' main streets): edge lines, a dashed line
   between the lanes, a double yellow line in the middle, stop lines; none of it runs across a crossing. */
// (x, y) lies on another mainland road or main street than the one being painted (self: an LROADS row or a TROADS row)
function onOtherRoad(x, y, self, m) {
  for (const q of LROADS) if (q !== self && !q.conn && x > q.x0 - q.w - m && x < q.x1 + q.w + m && y > q.y0 - q.w - m && y < q.y1 + q.w + m) return true;
  for (const q of LROADS) if (q !== self && q.conn && distToSeg(x, y, q.x0, q.y0, q.x1, q.y1) < q.w + m) return true;
  if (townIn(x, y, 200)) for (const sg of townSegs(x, y, 60)) if (sg.r.traffic && sg.r !== self && distToSeg(x, y, sg.ax, sg.ay, sg.bx, sg.by) < sg.w + m) return true;
  return false;
}
// a strip along (ax, ay)-(bx, by) shifted sideways by o (+ = the right-hand side), from s0 to s1, in chunk-sized bits
function roadStrip(ax, ay, bx, by, o, hw, s0, s1, y, col) {
  const L = Math.hypot(bx - ax, by - ay); if (L < 0.01 || s1 - s0 < 0.05) return;
  const ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux, n = Math.max(1, Math.ceil((s1 - s0) / 260));
  for (let k = 0; k < n; k++) {
    const t0 = s0 + (s1 - s0) * k / n, t1 = s0 + (s1 - s0) * (k + 1) / n, x0 = ax + ux * t0 + nx * o, y0 = ay + uy * t0 + ny * o, x1 = ax + ux * t1 + nx * o, y1 = ay + uy * t1 + ny * o;
    chunkAt((x0 + x1) / 2, (y0 + y1) / 2).g.ground.quad([x0 - nx * hw, y, y0 - ny * hw], [x1 - nx * hw, y, y1 - ny * hw], [x1 + nx * hw, y, y1 + ny * hw], [x0 + nx * hw, y, y0 + ny * hw], [0, 1, 0], col);
  }
}
// J: how much of each end is junction (no paint); B: tangent of half the bend at each end (the lines meet round it)
function paintLanes(ax, ay, bx, by, w, self, J, B) {
  const line = cc('line'), yel = rgb01('#e0b23a'), L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
  const runs = (o, m) => {   // the stretches where a line at offset o is not on a crossing
    const s0 = J[0] || -o * B[0], s1 = L - (J[1] || -o * B[1]), out = []; let a = null;
    const free = d => !onOtherRoad(ax + ux * d + nx * o, ay + uy * d + ny * o, self, m);
    if (self.conn || self.traffic) { // town streets and connectors: only the mainland roads cut them, the joints are J
      const cut = d => LROADS.some(q => { if (q === self || q.conn) return false; const x = ax + ux * d + nx * o, y = ay + uy * d + ny * o; return x > q.x0 - q.w - m && x < q.x1 + q.w + m && y > q.y0 - q.w - m && y < q.y1 + q.w + m; });
      for (let d = s0; ; d += 5) { const e = d >= s1, ok = !e && !cut(d); if (ok && a === null) a = d; else if (!ok && a !== null) { out.push([a, Math.min(d, s1)]); a = null; } if (e) break; }
      return out;
    }
    for (let d = s0; ; d += 5) { const e = d >= s1, ok = !e && free(d); if (ok && a === null) a = d; else if (!ok && a !== null) { out.push([a, Math.min(d, s1)]); a = null; } if (e) break; }
    return out;
  };
  for (const o of [-(w - 4), w - 4]) for (const [a, b] of runs(o, 0)) roadStrip(ax, ay, bx, by, o, 1.1, a, b, 0.24, line);
  for (const o of [-1.9, 1.9]) for (const [a, b] of runs(o, 4)) roadStrip(ax, ay, bx, by, o, 0.8, a, b, 0.24, yel);
  const R = runs(0, 4);
  for (const [a, b] of R) {
    for (let d = a + 12; d + 16 <= b - 4; d += 34) for (const o of [-w / 2, w / 2]) roadStrip(ax, ay, bx, by, o, 0.9, d, d + 16, 0.24, line);
    if (b - a < 60) continue;
    const mid = (3 + w - 6) / 2, half = (w - 9) / 2;   // stop lines, on the side that drives up to the crossing
    if (J[1] || b < L - 1) roadStrip(ax, ay, bx, by, mid, half, b - 3, b, 0.24, line);
    if (J[0] || a > 1) roadStrip(ax, ay, bx, by, -mid, half, a, a + 3, 0.24, line);
  }
}

function buildLandRoads() {
  const asph = cc('asphalt'), line = cc('line'), dirt = rgb01('#8a7961'), track = rgb01('#675943'), rail = rgb01('#e6e0d2'), post = rgb01('#d8d4c8'), red = rgb01('#c0392b');
  const SEG = 600;
  for (const r of LROADS) {
    if (r.conn) continue;   // the towns' connectors: with the town streets (buildTowns)
    const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0, col = r.kind === 'dirt' ? dirt : asph;
    if (r.w >= GT) paintLanes(r.x0, r.y0, r.x1, r.y1, r.w, r, [0, 0], [0, 0]);
    for (let s = 0; s < len; s += SEG) {
      const e = Math.min(len, s + SEG), m = (s + e) / 2, ch = chunkAt(r.h ? r.x0 + m : r.x0, r.h ? r.y0 : r.y0 + m).g, g = ch.ground;
      if (r.h) g.flat(r.x0 + s - (s ? 0 : r.w), r.y0 - r.w, r.x0 + e + (e === len ? r.w : 0), r.y0 + r.w, 0.2, col);
      else g.flat(r.x0 - r.w, r.y0 + s - (s ? 0 : r.w), r.x0 + r.w, r.y0 + e + (e === len ? r.w : 0), 0.2, col);
      if (r.kind === 'dirt') {
        for (let d = s + 10; d + 14 < e - 8; d += 38) for (const side of [-1, 1]) {
          const o = side * r.w * 0.34;
          if (r.h) g.flat(r.x0 + d, r.y0 + o - 1, r.x0 + d + 14, r.y0 + o + 1, 0.23, track);
          else g.flat(r.x0 + o - 1, r.y0 + d, r.x0 + o + 1, r.y0 + d + 14, 0.23, track);
        }
      }
      if (r.kind === 'ridge') {   // the narrow climb: one lane each way
        const at = d => r.h ? [r.x0 + d, r.y0] : [r.x0, r.y0 + d];
        for (let d = s; d < e; d += 17) {
          const [x, y] = at(d + 8); if (onOtherRoad(x, y, r, 2)) continue;
          const f = (o, a, b, hw) => roadStrip(r.x0, r.y0, r.x1, r.y1, o, hw, a, Math.min(b, len), 0.24, line);
          f(r.w - 4, d, d + 17, 1); f(4 - r.w, d, d + 17, 1); if (Math.round(d / 17) % 2) f(0, d, d + 17, 1);
        }
      }
      // the pass: red-and-white guard posts on both sides
      if (r.kind === 'pass') for (let d = s + 20; d < e; d += 46) for (const side of [-1, 1]) { const y = r.y0 + side * (r.w + 6); if (onOtherRoad(r.x0 + d, y, r, 4)) continue;
        chunkAt(r.x0 + d, r.y0).g.solid.box(r.x0 + d - 1.5, 0, y - 1.5, r.x0 + d + 1.5, 9, y + 1.5, Math.round(d / 46) % 2 ? red : post); }
      if (r.kind === 'ridge') {
        // guard rails, open where the next leg joins
        const o = r.w + 7, beam = rgb01('#b9bdbe');
        for (const side of [-1, 1]) for (let d = s; d < e; d += 32) {
          const a = d, b = Math.min(e, d + 32), px = r.h ? r.x0 + (a + b) / 2 : r.x0 + side * o, py = r.h ? r.y0 + side * o : r.y0 + (a + b) / 2;
          if (onOtherRoad(px, py, r, 12)) continue;
          if (r.h) { ch.solid.box(r.x0 + a, 9, py - 1.2, r.x0 + b, 11, py + 1.2, rail); ch.solid.box(px - 1, 0, py - 2, px + 1, 10, py + 2, beam); }
          else { ch.solid.box(px - 1.2, 9, r.y0 + a, px + 1.2, 11, r.y0 + b, rail); ch.solid.box(px - 2, 0, py - 1, px + 2, 10, py + 1, beam); }
        }
      }
    }
  }
  // the lookout at the top of the pass
  { const L = LOOKOUT, g = chunkAt((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2).g; g.ground.flat(L.x0, L.y0, L.x1, L.y1, 0.18, rgb01('#a59f8f'));
    const P = PAVILION, s = P.s, wood = rgb01('#6b3b25');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.solid.box(P.x + sx * s - 2.5, 0, P.y + sy * s - 2.5, P.x + sx * s + 2.5, 30, P.y + sy * s + 2.5, wood);
    g.solid.hip(P.x - s - 12, P.y - s - 12, P.x + s + 12, P.y + s + 12, 30, 20, s * 0.7, rgb01('#8c3b2c'));
    g.solid.box(P.x - s, 0, P.y - s, P.x + s, 2, P.y + s, rgb01('#b8b09c')); }
  // bridges where the roads cross the Đuống: a deck under the road, white railings, pillars
  for (const B of LBRIDGES) {
    const r = B.r, w = r.w, m = (B.a + B.b) / 2, g = chunkAt(r.h ? m : r.x0, r.h ? r.y0 : m).g;
    const box = (gg, a0, a1, c0, c1, y0, y1, col) => r.h ? gg.box(a0, y0, r.y0 + c0, a1, y1, r.y0 + c1, col) : gg.box(r.x0 + c0, y0, a0, r.x0 + c1, y1, a1, col);
    box(g.ground, B.a, B.b, -w - 4, w + 4, -4, 0.12, cc('walk'));
    for (const R of B.rails) {
      const sd = R.sd;
      box(g.solid, R.a, R.b, sd * (w + 2) - 1.2, sd * (w + 2) + 1.2, 6.5, 8, rail);
      for (let d = R.a; d <= R.b; d += 12) box(g.solid, d - 0.8, d + 0.8, sd * (w + 2) - 0.8, sd * (w + 2) + 0.8, 0.1, 7, post);
    }
    for (let d = B.a + 30; d < B.b - 20; d += 60) box(g.solid, d - 5, d + 5, -w + 8, w - 8, -24, -4, rgb01('#8a867c'));
  }
  // sea bridges: decks, railings and pillars over the strait
  for (const c of SEA_ROWS) {
    const x0 = LAND.x1 - 10, x1 = -SHORE, g = chunkAt((x0 + x1) / 2, c).g;
    g.ground.box(x0, -3, c - SEA_BRIDGE_W, x1, 0.1, c + SEA_BRIDGE_W, cc('walk'), cc('walk'), true);
    g.ground.flat(x0, c - RW + 5, x1, c + RW - 5, 0.16, asph);
    for (let x = x0 + 20; x + 18 < x1; x += 34) g.ground.flat(x, c - 1.1, x + 18, c + 1.1, 0.22, line);
    if (!MERGED) for (const s of [-1, 1]) g.solid.box(x0, 0.1, c + s * (SEA_BRIDGE_W - 2) - 1.5, x1, 9, c + s * (SEA_BRIDGE_W - 2) + 1.5, rail);
    if (!MERGED) for (let x = x0 + 60; x < x1 - 20; x += 120) g.solid.box(x - 6, -16, c - SEA_BRIDGE_W + 12, x + 6, -3, c + SEA_BRIDGE_W - 12, rgb01('#7d7a72'));
    if (c === AVE_Y) avePylons(g.solid, x0 + 10, x1, c);
  }
  // the square at the western end of the avenue: paving, a stone marker with lamps round it
  { const A = AVE_END, g = chunkAt((A.x0 + A.x1) / 2, AVE_Y).g, stone = rgb01('#bdb6a6'), mx = A.x0 + 60;
    g.ground.flat(A.x0, A.y0, A.x1, A.y1, 0.18, rgb01('#a59f8f'));
    g.solid.box(mx - 16, 0, AVE_Y - 16, mx + 16, 6, AVE_Y + 16, stone);
    g.solid.box(mx - 8, 6, AVE_Y - 8, mx + 8, 70, AVE_Y + 8, rgb01('#d8d2c2'));
    g.solid.box(mx - 10, 70, AVE_Y - 10, mx + 10, 76, AVE_Y + 10, rgb01('#c9a54a')); }
  // BÃI XE TRẺ TRÂU: a gravel yard off the avenue, low wall round three sides, a tin-roofed shed, a gaudy sign
  { const B = BIKE_LOT, g = chunkAt(B.cx, B.cy).g, wall = rgb01('#b9b2a2'), pink = rgb01('#e04fb0'), lime = rgb01('#9be03a');
    g.ground.flat(B.x0, B.y0, B.x1, B.y1, 0.16, rgb01('#6f6a62'));
    for (const q of B.slots) g.ground.flat(q.x - 9, q.y - 14, q.x - 8, q.y + 14, 0.2, cc('line'));
    g.solid.box(B.x0, 0, B.y1 - 3, B.back[0], 9, B.y1, wall); g.solid.box(B.back[1], 0, B.y1 - 3, B.x1, 9, B.y1, wall);
    g.solid.box(B.x0, 0, B.y0 + 30, B.x0 + 3, 9, B.y1, wall); g.solid.box(B.x1 - 3, 0, B.y0 + 30, B.x1, 9, B.y1, wall);
    const S = B.shed;
    for (const x of [S.x0 + 2, S.x1 - 2]) for (const z of [S.y0 + 2, S.y1 - 2]) g.solid.box(x - 1.5, 0, z - 1.5, x + 1.5, 26, z + 1.5, rgb01('#5a5650'));
    g.solid.box(S.x0 - 4, 26, S.y0 - 4, S.x1 + 4, 28, S.y1 + 4, rgb01('#3d6fa3'));
    // the sign at the gate: two posts, a pink frame, the name in neon on both faces (lime stripe on top)
    for (const x of [B.x0 + 6, B.x0 + 64]) g.solid.box(x - 1.5, 0, B.y0 + 2, x + 1.5, 38, B.y0 + 5, rgb01('#444'));
    g.solid.box(B.x0 + 4, 21, B.y0 + 1, B.x0 + 66, 37, B.y0 + 6, pink);
    g.solid.box(B.x0 + 4, 37, B.y0 + 1, B.x0 + 66, 38.5, B.y0 + 6, lime);
    const ch = chunkAt(B.cx, B.cy);
    signBoard(ch, 'BÃI XE TRẺ TRÂU', '#ff4fd8', 'shop', B.x0 + 8, B.x0 + 62, B.y0 + 0.6, 23.2, 0, 'N');
    signBoard(ch, 'BÃI XE TRẺ TRÂU', '#9be03a', 'shop', B.x0 + 8, B.x0 + 62, B.y0 + 6.4, 23.2, 0, 'S'); }
}

/* ---------- the real towns (Trâu Quỳ, Bát Tràng; data 1a-towns.js, decoded in 1b-land.js) ---------- */
const TOWN_WALLS = ['#efe4c8', '#f2d98a', '#cfe0e8', '#f0c9b8', '#d5e6c8', '#f4f1ea', '#c9c6bd', '#f3c58f', '#e8d0e0', '#b9d3c6', '#e9b98f', '#dcd3a8'];
const TOWN_METAL = ['#3d6fa3', '#4f7f55', '#a8443a', '#8f969c'];
function buildTowns() {
  const asph = cc('asphalt'), walk = cc('walk'), line = cc('line'), lane = mat(rgb01('#8a877f'), 3), curb = cc('curb');
  // a strip under a segment (split into pieces so each sits in its own chunk) and round joints
  const strip = (ax, ay, bx, by, w, y, col) => {
    const L = Math.hypot(bx - ax, by - ay); if (L < 0.01) return;
    const ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy * w, ny = ux * w, n = Math.max(1, Math.ceil(L / 260));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, x0 = ax + (bx - ax) * t0, y0 = ay + (by - ay) * t0, x1 = ax + (bx - ax) * t1, y1 = ay + (by - ay) * t1;
      chunkAt((x0 + x1) / 2, (y0 + y1) / 2).g.ground.quad([x0 - nx, y, y0 - ny], [x1 - nx, y, y1 - ny], [x1 + nx, y, y1 + ny], [x0 + nx, y, y0 + ny], [0, 1, 0], col);
    }
  };
  const disc = (x, y, r, h, col) => {
    const g = chunkAt(x, y).g.ground, n = r > 20 ? 14 : 10;
    for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU; g.tri([x, h, y], [x + Math.cos(a0) * r, h, y + Math.sin(a0) * r], [x + Math.cos(a1) * r, h, y + Math.sin(a1) * r], col, [0, 1, 0]); }
  };
  // sidewalks first (two bands along each street, never across another one), then lanes, then the asphalt
  const LR = LROADS.filter(q => !q.conn), CR = LROADS.filter(q => q.conn).map(q => ({ w: q.w, p: q.conn.node !== undefined ? [nodes[q.conn.anchor].x, nodes[q.conn.anchor].y, nodes[q.conn.node].x, nodes[q.conn.node].y] : [q.x0, q.y0, q.x1, q.y1], conn: q.conn, row: q }));
  const under = (x, y, self, m) => {   // m inside the asphalt of a main road other than self
    for (const q of LR) if (x > q.x0 - q.w + m && x < q.x1 + q.w - m && y > q.y0 - q.w + m && y < q.y1 + q.w - m) return true;
    for (const q of CR) if (q !== self && distToSeg(x, y, q.p[0], q.p[1], q.p[2], q.p[3]) < q.w - m) return true;
    for (const sg of townSegs(x, y, 60)) if (sg.r.traffic && sg.r !== self && distToSeg(x, y, sg.ax, sg.ay, sg.bx, sg.by) < sg.w - m) return true;
    return false;
  };
  const band = (r, i, o, hw, y, col, m, ext) => {   // a strip beside segment i, left out where it would run under another road
    const p = r.p, ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], L = Math.hypot(bx - ax, by - ay); if (L < 1) return;
    const ux = (bx - ax) / L, uy = (by - ay) / L; let a = null; const s1 = L + ext;
    for (let d = -ext; ; d += 8) { const e = d >= s1, ok = !e && !under(ax + ux * (d + 4) - uy * o, ay + uy * (d + 4) + ux * o, r, m); if (ok && a === null) a = d; else if (!ok && a !== null) { roadStrip(ax, ay, bx, by, o, hw, a, Math.min(d, s1), y, col); a = null; } if (e) break; }
  };
  for (const r of TROADS) if (r.traffic) {
    for (const s of [-1, 1]) { band(r, 0, s * (r.w + 3.5), 3.5, 0.14, walk, 0, 8); band(r, 0, s * (r.w + 0.8), 0.8, 0.17, curb, 0, 0); }
  }
  for (const r of TROADS) if (!r.traffic) {
    for (let i = 0; i + 3 < r.p.length; i += 2) band(r, i, 0, r.w, 0.17, lane, r.w + 2, 0);
    for (let i = 0; i < r.p.length; i += 2) if (!under(r.p[i], r.p[i + 1], r, r.w + 2)) disc(r.p[i], r.p[i + 1], r.w, 0.17, lane);
  }
  for (const r of [...TROADS.filter(q => q.traffic), ...CR]) {
    const p = r.p; strip(p[0], p[1], p[2], p[3], r.w, 0.2, asph);
    const ends = r.conn ? [r.conn.anchor, r.conn.node] : [0, 2].map(k => { for (const T of TOWNS) for (const id of T.nodeIds) if (Math.abs(nodes[id].x - p[k]) < 1 && Math.abs(nodes[id].y - p[k + 1]) < 1) return id; return -1; });
    const J = [0, 0], B = [0, 0];
    ends.forEach((id, k) => {
      const n = nodes[id]; if (!n || !n.town) return;   // (the end on a mainland road: that road's paint rules)
      disc(n.x, n.y, r.w, 0.2, asph);
      if (n.nb.length > 2) { J[k] = n.box; return; }
      const o = n.nb.map(q => nodes[q]).find(q => Math.abs(q.x - p[k ? 0 : 2]) > 1 || Math.abs(q.y - p[k ? 1 : 3]) > 1); if (!o) return;
      const ux = p[2] - p[0], uy = p[3] - p[1], vx = k ? o.x - n.x : n.x - o.x, vy = k ? o.y - n.y : n.y - o.y, t = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
      B[k] = (k ? -1 : 1) * Math.tan(t / 2);   // the lines on the inside of the bend are shorter
    });
    if (r.w >= GT) paintLanes(p[0], p[1], p[2], p[3], r.w, r.row || r, J, B);
    else for (let d = 10; d + 16 < Math.hypot(p[2] - p[0], p[3] - p[1]); d += 34) roadStrip(p[0], p[1], p[2], p[3], 0, 0.9, d, d + 16, 0.24, line);
  }
  for (const b of TBLD) townHouse(b);
}
// one town house: a turned box with windows, a roof by type, a shop front on the street side
function townHouse(b) {
  const ch = chunkAt(b.x, b.y), S = ch.g.solid, H = ch.g.house, c = b.c, s = b.s, hx = b.hx, hy = b.hy, h = b.h;
  const seed = hash3(b.x | 0, b.y | 0, 41), wall = rgb01(TOWN_WALLS[b.col % 12]), ou = (seed >>> 3) % 8;
  const P = (u, v, y) => [b.x + u * c - v * s, y, b.y + u * s + v * c];
  const NU = [c, 0, s], NV = [-s, 0, c];
  // walls (+u, -u, +v, -v), windows from the atlas
  const side = (k, y0, y1, col, g, cw, fh, o) => {
    const q = k === 0 ? [P(hx, -hy, 0), P(hx, hy, 0), NU] : k === 1 ? [P(-hx, hy, 0), P(-hx, -hy, 0), [-c, 0, -s]] : k === 2 ? [P(hx, hy, 0), P(-hx, hy, 0), NV] : [P(-hx, -hy, 0), P(hx, -hy, 0), [s, 0, -c]];
    facade(g, q[0][0], q[0][2], q[1][0], q[1][2], y0, y1, q[2], col, cw, fh, o);
  };
  // the CC0 kit model (3n-kitmesh.js): only the Bát Tràng kiln chimney is added
  if (kitTownHouse(b, ch, wall, seed)) {
    if (b.chim) { const t = P(-hx * 0.5, 0, 0); S.cyl(t[0], t[2], h - 2, h + 30, 3.2, 8, rgb01('#7b3b2a'), rgb01('#2b2421')); S.cyl(t[0], t[2], h + 28, h + 31, 3.8, 8, rgb01('#5e2e22')); }
    return;
  }
  const shop = b.street && h > 26, gf = shop ? 19 : 0;
  for (let k = 0; k < 4; k++) side(k, k === b.front ? gf : 0, h, wall, H, 16, 15, ou + k);
  // the ground floor on the street: a roller shutter or an open shop, an awning and a sign board
  if (shop) {
    const f = b.front, open = (seed & 3) !== 0, half = f < 2 ? hy : hx, d = f < 2 ? hx : hy, sg = f === 0 || f === 2 ? 1 : -1;
    const Q = (t, o, y) => f < 2 ? P(sg * (d + o), t, y) : P(t, sg * (d + o), y), nrm = f === 0 ? NU : f === 1 ? [-c, 0, -s] : f === 2 ? NV : [s, 0, -c];
    S.quad(Q(-half, 0, 0), Q(half, 0, 0), Q(half, 0, gf), Q(-half, 0, gf), nrm, shade(wall, 0.9));
    const inner = open ? rgb01(['#5a4a3a', '#6b5b45', '#3f4a52'][seed % 3]) : rgb01('#8c9096');
    S.quad(Q(-half + 1.2, 0.15, 0.3), Q(half - 1.2, 0.15, 0.3), Q(half - 1.2, 0.15, 15), Q(-half + 1.2, 0.15, 15), nrm, inner);
    if (open) ch.g.glow.quad(Q(-half + 1.6, 0.25, 9), Q(half - 1.6, 0.25, 9), Q(half - 1.6, 0.25, 14), Q(-half + 1.6, 0.25, 14), nrm, rgb01('#ffe2a8'));
    const aw = rgb01(['#c0392b', '#2e86c1', '#27ae60', '#e67e22', '#8e44ad'][(seed >>> 5) % 5]);
    S.quad(Q(-half, 0, 17), Q(half, 0, 17), Q(half, 5, 14.5), Q(-half, 5, 14.5), [nrm[0], 1.6, nrm[2]], aw);
    const sc = rgb01(['#d63031', '#0984e3', '#fdcb6e', '#00b894', '#e17055', '#6c5ce7'][(seed >>> 8) % 6]);
    S.quad(Q(-half + 0.6, 0.4, 19.5), Q(half - 0.6, 0.4, 19.5), Q(half - 0.6, 0.4, 25), Q(-half + 0.6, 0.4, 25), nrm, sc);
    // a small balcony on each upper floor
    for (let y = 21 + 13; y < h - 4; y += 13) {
      const y0 = y - 13 + 0.5;
      S.quad(Q(-half + 1, 0, y0 + 1.2), Q(half - 1, 0, y0 + 1.2), Q(half - 1, 2.6, y0 + 1.2), Q(-half + 1, 2.6, y0 + 1.2), [0, 1, 0], rgb01('#d9d4c6'));
      S.quad(Q(-half + 1, 2.6, y0 + 1.2), Q(half - 1, 2.6, y0 + 1.2), Q(half - 1, 2.6, y0 + 5), Q(-half + 1, 2.6, y0 + 5), nrm, rgb01('#5d6066'));
    }
  }
  // roof: 0 flat with a parapet and a water tank, 1 tiled gable, 2 sheet metal
  const R = b.roof, alongU = hx >= hy;
  if (R === 0) {
    const top = rgb01('#9b978d');
    S.quad(P(-hx, -hy, h), P(hx, -hy, h), P(hx, hy, h), P(-hx, hy, h), [0, 1, 0], top);
    const pw = shade(wall, 0.92), ph = 2.5;
    for (let k = 0; k < 4; k++) side(k, h, h + ph, pw, S, 99, 99, 0);
    if ((seed >>> 11) % 3 === 0) { const t = P(hx * 0.4, hy * 0.3, 0); S.cyl(t[0], t[2], h, h + 7, 2.6, 8, rgb01('#d0d4d9'), rgb01('#e4e7ea')); }
    hgMark(b.x - Math.max(hx, hy) * 0.8, b.y - Math.max(hx, hy) * 0.8, b.x + Math.max(hx, hy) * 0.8, b.y + Math.max(hx, hy) * 0.8, h + ph);
  } else {
    const col = R === 1 ? rgb01(['#a9472f', '#b5533c', '#8c3b2c', '#9a4a32'][seed % 4]) : rgb01(TOWN_METAL[seed % 4]);
    const rh = Math.min(hx, hy) * (R === 1 ? 0.75 : 0.4), o = 1.2, end = shade(wall, 0.88);
    const A = alongU ? hx + o : hy + o, Wd = alongU ? hy + o : hx + o;
    const T = (a, w, y) => alongU ? P(a, w, y) : P(w, a, y);
    const up = alongU ? NV : NU;
    for (const sd of [-1, 1]) S.quad(T(-A, sd * Wd, h), T(A, sd * Wd, h), T(A, 0, h + rh), T(-A, 0, h + rh), [up[0] * sd * rh, Wd, up[2] * sd * rh], col);
    for (const ea of [-1, 1]) S.tri(T(ea * (A - o), -Wd + o, h), T(ea * (A - o), Wd - o, h), T(ea * (A - o), 0, h + rh), end, alongU ? [NU[0] * ea, 0, NU[2] * ea] : [NV[0] * ea, 0, NV[2] * ea]);
    hgMark(b.x - Math.max(hx, hy) * 0.8, b.y - Math.max(hx, hy) * 0.8, b.x + Math.max(hx, hy) * 0.8, b.y + Math.max(hx, hy) * 0.8, h + rh);
  }
  // Bát Tràng: a brick kiln chimney on some workshops
  if (b.chim) { const t = P(-hx * 0.5, 0, 0); S.cyl(t[0], t[2], h - 2, h + 30, 3.2, 8, rgb01('#7b3b2a'), rgb01('#2b2421')); S.cyl(t[0], t[2], h + 28, h + 31, 3.8, 8, rgb01('#5e2e22')); }
}

function buildHouses() {
  const door = rgb01('#4a3326'), win = rgb01('#2c3440'), hay = rgb01('#c9a54e');
  for (const b of LHOUSES) {
    const chv = chunkAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2), g = chv.g.solid, wall = rgb01(b.wall), roof = rgb01(b.roof);
    if (kitVillageHouse(b, chv, hash3(b.x0 | 0, b.y0 | 0, 9))) continue;   // the CC0 kit model (3n-kitmesh.js)
    g.box(b.x0, 0, b.y0, b.x1, b.h, b.y1, wall);
    g.gable(b.x0 - 4, b.y0 - 4, b.x1 + 4, b.y1 + 4, b.h, Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.38, roof, wall);
    // door and windows on the long sides
    const along = (b.x1 - b.x0) >= (b.y1 - b.y0), mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
    if (along) for (const z of [b.y0 - 0.3, b.y1 + 0.3]) { const n = [0, 0, z < my ? -1 : 1]; g.quad([mx - 5, 0, z], [mx + 5, 0, z], [mx + 5, 17, z], [mx - 5, 17, z], n, door); for (const dx of [-15, 15]) g.quad([mx + dx - 4, 10, z], [mx + dx + 4, 10, z], [mx + dx + 4, 18, z], [mx + dx - 4, 18, z], n, win); }
    else for (const x of [b.x0 - 0.3, b.x1 + 0.3]) { const n = [x < mx ? -1 : 1, 0, 0]; g.quad([x, 0, my - 5], [x, 0, my + 5], [x, 17, my + 5], [x, 17, my - 5], n, door); for (const dz of [-15, 15]) g.quad([x, 10, my + dz - 4], [x, 10, my + dz + 4], [x, 18, my + dz + 4], [x, 18, my + dz - 4], n, win); }
    hgMark(b.x0, b.y0, b.x1, b.y1, b.h + 12);
    // a haystack beside some houses
    if ((hash3(b.x0 | 0, b.y0 | 0, 3) & 3) === 0) { const hx = b.x1 + 22, hz = my; if (!solidAt(hx, hz) && roadDist(hx, hz) > 12) { g.cyl(hx, hz, 0, 9, 9, 8, hay); g.cone(hx, hz, 9, 22, 10, 8, hay); } }
  }
}

// the army base: walls with a gate, watchtowers, barracks, HQ, flag, helipad, trucks, tents
function buildBase() {
  const B = BASE, t = B.t, H = B.wall;
  const G = (x, y) => chunkAt(x, y).g;
  const conc = rgb01('#b7b3a6'), concD = rgb01('#8f8b80'), olive = rgb01('#5b6b3a'), oliveD = rgb01('#3f4a2a'), khaki = rgb01('#a89a6b');
  const yard = rgb01('#8c8a80'), stripe = rgb01('#d8c24a'), wire = rgb01('#4a4a48'), red = rgb01('#d62839'), star = rgb01('#ffd34d');
  // yard floor (pieces per chunk so far-away chunks can be culled)
  for (let x = B.x0; x < B.x1; x += 130) for (let y = B.y0; y < B.y1; y += 130) G(x + 65, y + 65).ground.flat(x, y, Math.min(B.x1, x + 130), Math.min(B.y1, y + 130), 0.14, yard);
  // driveway from the gate down to the sea bridge road
  G(B.gx, B.y1 + 20).ground.flat(B.gx - B.gw, B.y1, B.gx + B.gw, CAUSE[1] - RW + 1, 0.16, rgb01('#6d6f74'));
  // perimeter wall, with a darker cap and barbed wire posts
  const wall = (x0, y0, x1, y1) => {
    const g = G((x0 + x1) / 2, (y0 + y1) / 2).solid;
    g.box(x0, 0, y0, x1, H, y1, conc); g.box(x0 - 0.8, H, y0 - 0.8, x1 + 0.8, H + 1.6, y1 + 0.8, concD);
    const hz = x1 - x0 > y1 - y0, len = hz ? x1 - x0 : y1 - y0;
    for (let d = 8; d < len; d += 34) { const px = hz ? x0 + d : (x0 + x1) / 2, py = hz ? (y0 + y1) / 2 : y0 + d; g.box(px - 0.5, H + 1.6, py - 0.5, px + 0.5, H + 7, py + 0.5, wire); }
    if (hz) g.box(x0, H + 5.6, (y0 + y1) / 2 - 0.3, x1, H + 6.2, (y0 + y1) / 2 + 0.3, wire); else g.box((x0 + x1) / 2 - 0.3, H + 5.6, y0, (x0 + x1) / 2 + 0.3, H + 6.2, y1, wire);
    hgMark(x0, y0, x1, y1, H + 8);
  };
  // long walls are split so each piece stays in one chunk
  const split = (x0, y0, x1, y1) => { const hz = x1 - x0 > y1 - y0, L = hz ? x1 - x0 : y1 - y0, n = Math.ceil(L / 200); for (let k = 0; k < n; k++) { const a = k * L / n, b = (k + 1) * L / n; if (hz) wall(x0 + a, y0, x0 + b, y1); else wall(x0, y0 + a, x1, y0 + b); } };
  split(B.x0, B.y0, B.x1, B.y0 + t); split(B.x0, B.y0, B.x0 + t, B.y1); split(B.x1 - t, B.y0, B.x1, B.y1);
  split(B.x0, B.y1 - t, B.gx - B.gw, B.y1); split(B.gx + B.gw, B.y1 - t, B.x1, B.y1);
  // gate: striped pillars and a raised boom
  { const g = G(B.gx, B.y1).solid;
    for (const sx of [-1, 1]) { const px = B.gx + sx * B.gw; g.box(px - 4, 0, B.y1 - 8, px + 4, H + 6, B.y1 + 2, concD); g.box(px - 4.2, H - 4, B.y1 - 8.2, px + 4.2, H, B.y1 + 2.2, red); }
    const bx = B.gx - B.gw + 4; g.box(bx, 10, B.y1 - 3, bx + 3, 48, B.y1 - 1, red); for (let y = 16; y < 48; y += 10) g.box(bx - 0.1, y, B.y1 - 3.1, bx + 3.1, y + 5, B.y1 - 0.9, rgb01('#f4f4f0'));
    const b = B.booth; g.box(b.x0, 0, b.y0, b.x1, 18, b.y1, khaki); g.box(b.x0 - 2, 18, b.y0 - 2, b.x1 + 2, 20, b.y1 + 2, oliveD);
    g.quad([b.x1 + 0.3, 9, b.y0 + 4], [b.x1 + 0.3, 9, b.y1 - 4], [b.x1 + 0.3, 15, b.y1 - 4], [b.x1 + 0.3, 15, b.y0 + 4], [1, 0, 0], rgb01('#2c3440'));
    hgMark(b.x0, b.y0, b.x1, b.y1, 24); }
  // watchtowers: four legs, a platform with a low wall, and a roof
  for (const T of B.towers) {
    const g = G(T.x, T.y).solid, h = B.towerH, s = 11;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.box(T.x + sx * (s - 1) - 1.5, 0, T.y + sy * (s - 1) - 1.5, T.x + sx * (s - 1) + 1.5, h, T.y + sy * (s - 1) + 1.5, oliveD);
    g.box(T.x - s - 2, h - 2, T.y - s - 2, T.x + s + 2, h, T.y + s + 2, olive);
    for (const [ax, ay, bx2, by] of [[-1, -1, 1, -0.82], [-1, 0.82, 1, 1], [-1, -1, -0.82, 1], [0.82, -1, 1, 1]]) g.box(T.x + ax * (s + 2), h, T.y + ay * (s + 2), T.x + bx2 * (s + 2), h + 6, T.y + by * (s + 2), olive);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.box(T.x + sx * s - 0.8, h, T.y + sy * s - 0.8, T.x + sx * s + 0.8, h + 18, T.y + sy * s + 0.8, oliveD);
    g.hip(T.x - s - 5, T.y - s - 5, T.x + s + 5, T.y + s + 5, h + 18, 7, s * 0.9, oliveD);
    hgMark(T.x - s - 5, T.y - s - 5, T.x + s + 5, T.y + s + 5, h + 30);
  }
  // barracks: long green buildings with doors and windows
  for (const b of B.barracks) {
    const g = G((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2).solid, mx = (b.x0 + b.x1) / 2;
    g.box(b.x0, 0, b.y0, b.x1, 22, b.y1, olive); g.gable(b.x0 - 4, b.y0 - 4, b.x1 + 4, b.y1 + 4, 22, 16, oliveD, olive);
    for (const z of [b.y0 - 0.3, b.y1 + 0.3]) { const n = [0, 0, z < (b.y0 + b.y1) / 2 ? -1 : 1]; g.quad([mx - 6, 0, z], [mx + 6, 0, z], [mx + 6, 16, z], [mx - 6, 16, z], n, rgb01('#2f2a22')); for (let dx = -55; dx <= 55; dx += 22) if (Math.abs(dx) > 12) g.quad([mx + dx - 4, 9, z], [mx + dx + 4, 9, z], [mx + dx + 4, 15, z], [mx + dx - 4, 15, z], n, rgb01('#c9d6a0')); }
    hgMark(b.x0, b.y0, b.x1, b.y1, 40);
  }
  // headquarters: two storeys, flat roof with an antenna
  { const b = B.hq, g = G((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2).solid, mx = (b.x0 + b.x1) / 2;
    g.box(b.x0, 0, b.y0, b.x1, 36, b.y1, khaki); g.box(b.x0 - 1.5, 36, b.y0 - 1.5, b.x1 + 1.5, 39, b.y1 + 1.5, oliveD);
    const z = b.y1 + 0.3, n = [0, 0, 1];
    g.quad([mx - 8, 0, z], [mx + 8, 0, z], [mx + 8, 16, z], [mx - 8, 16, z], n, rgb01('#2f2a22'));
    for (let dx = -56; dx <= 56; dx += 16) for (const y of [8, 24]) if (y > 16 || Math.abs(dx) > 14) g.quad([mx + dx - 4, y, z], [mx + dx + 4, y, z], [mx + dx + 4, y + 7, z], [mx + dx - 4, y + 7, z], n, rgb01('#2c3440'));
    g.box(mx - 22, 0, z, mx + 22, 2.4, z + 10, conc);
    g.box(b.x1 - 20, 39, b.y0 + 10, b.x1 - 18, 70, b.y0 + 12, wire);
    hgMark(b.x0, b.y0, b.x1, b.y1, 48); }
  // flag (red with a yellow star) on a tall pole
  { const f = B.flag, g = G(f.x, f.y).solid; g.cyl(f.x, f.y, 0, 72, 1.1, 6, rgb01('#d8d8d8')); g.box(f.x - 6, 0, f.y - 6, f.x + 6, 2, f.y + 6, conc);
    g.box(f.x + 1, 52, f.y - 0.3, f.x + 31, 70, f.y + 0.3, red);
    const cx = f.x + 13, cy = 61; for (const zz of [f.y - 0.35, f.y + 0.35]) { const n = [0, 0, zz < f.y ? -1 : 1]; for (let k = 0; k < 5; k++) { const a0 = -Math.PI / 2 + k * TAU / 5, a1 = a0 + TAU / 10, a2 = a0 - TAU / 10; g.tri([cx + Math.cos(a0) * 5, cy - Math.sin(a0) * 5, zz], [cx + Math.cos(a1) * 2, cy - Math.sin(a1) * 2, zz], [cx + Math.cos(a2) * 2, cy - Math.sin(a2) * 2, zz], star, n); } g.quad([cx - 1.6, cy - 1.6, zz], [cx + 1.6, cy - 1.6, zz], [cx + 1.6, cy + 1.6, zz], [cx - 1.6, cy + 1.6, zz], n, star); } }
  // helipad with the H
  { const P = B.pad, g = G(P.x, P.y).ground;
    for (let k = 0; k < 24; k++) { const a0 = k / 24 * TAU, a1 = (k + 1) / 24 * TAU; g.tri([P.x, 0.2, P.y], [P.x + Math.cos(a1) * P.r, 0.2, P.y + Math.sin(a1) * P.r], [P.x + Math.cos(a0) * P.r, 0.2, P.y + Math.sin(a0) * P.r], rgb01('#5d5f62'), [0, 1, 0]);
      g.tri([P.x + Math.cos(a0) * (P.r - 5), 0.24, P.y + Math.sin(a0) * (P.r - 5)], [P.x + Math.cos(a1) * P.r, 0.24, P.y + Math.sin(a1) * P.r], [P.x + Math.cos(a0) * P.r, 0.24, P.y + Math.sin(a0) * P.r], stripe, [0, 1, 0]); }
    g.flat(P.x - 20, P.y - 24, P.x - 12, P.y + 24, 0.28, rgb01('#f2f2ee')); g.flat(P.x + 12, P.y - 24, P.x + 20, P.y + 24, 0.28, rgb01('#f2f2ee')); g.flat(P.x - 12, P.y - 4, P.x + 12, P.y + 4, 0.28, rgb01('#f2f2ee')); }
  // army trucks: cab, bed and a canvas cover, nose toward the east
  for (const k of B.trucks) {
    const g = G(k.x, k.y).solid, x = k.x, y = k.y;
    g.box(x + 14, 3, y - 10, x + 30, 20, y + 10, olive); g.box(x + 22, 12, y - 10.2, x + 29, 18, y + 10.2, rgb01('#2c3440')); g.box(x + 29.8, 6, y - 8, x + 30.4, 12, y + 8, oliveD);
    g.box(x - 30, 5, y - 11, x + 13, 10, y + 11, oliveD);
    g.box(x - 30, 10, y - 11, x + 13, 24, y + 11, khaki); g.box(x - 30.4, 22, y - 11.4, x + 13.4, 25, y + 11.4, rgb01('#968a5e'));
    for (const wx of [-20, -6, 22]) for (const s of [-1, 1]) g.box(x + wx - 5.5, 0, y + s * 10.5 - 1.8, x + wx + 5.5, 11, y + s * 10.5 + 1.8, rgb01('#1d1d1f'));
    hgMark(x - 31, y - 12, x + 31, y + 12, 32);
  }
  // tents and sandbags
  for (const e of B.tents) { const g = G(e.x, e.y).solid; g.gable(e.x - 26, e.y - 20, e.x + 26, e.y + 20, 4, 18, olive, oliveD); g.box(e.x - 26, 0, e.y - 20, e.x + 26, 4, e.y + 20, oliveD); hgMark(e.x - 26, e.y - 20, e.x + 26, e.y + 20, 28); }
  for (const sb of B.sandbags) { const g = G(sb[0] + sb[2] / 2, sb[1]).solid; for (let r = 0; r < 3; r++) for (let x = sb[0] + (r % 2) * 3; x < sb[0] + sb[2] - 3; x += 6) g.box(x, r * 2.7, sb[1], x + 5.6, r * 2.7 + 2.6, sb[1] + sb[3], khaki); }
  // painted bay where the armory rack stands
  { const A = B.armory, g = G(A.x, A.y).ground; g.flat(A.x - 34, A.y - 26, A.x + 34, A.y + 26, 0.2, rgb01('#4b5a32')); g.flat(A.x - 30, A.y - 22, A.x + 30, A.y + 22, 0.22, yard); }
}

// the police headquarters: yellow walls with railings, a five-storey main building with a
// portico, the emblem and a tiled roof, an office wing, a garage with patrol cars, a flag
function buildPHQ() {
  // the walled yard round the city police station (its building is the city's own, genPolice in 1-core.js)
  const B = PHQ, t = B.t, H = B.wall;
  const G = (x, y) => chunkAt(x, y).g;
  const ochre = rgb01('#e0b54a'), ochreD = rgb01('#c49a3a'), white = rgb01('#f1ede2'), glass = rgb01('#2c3a4c'), iron = rgb01('#2e3b33');
  const red = rgb01('#d62839'), star = rgb01('#ffd34d'), line = rgb01('#e8e6dc'), blue = rgb01('#1d4fa3');
  { const g = G(B.gx, B.y1 - 60).ground; for (let y = B.main.y1 + 30; y < B.y1 - 20; y += 30) g.flat(B.gx - 1.2, y, B.gx + 1.2, y + 16, 0.2, line); }
  // perimeter wall: yellow, a white cap and an iron railing on top
  const wall = (x0, y0, x1, y1) => {
    const g = G((x0 + x1) / 2, (y0 + y1) / 2).solid;
    g.box(x0, 0, y0, x1, H, y1, ochre); g.box(x0 - 0.8, H, y0 - 0.8, x1 + 0.8, H + 1.4, y1 + 0.8, white);
    const hz = x1 - x0 > y1 - y0, len = hz ? x1 - x0 : y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (let d = 4; d < len; d += 7) { const px = hz ? x0 + d : mx, py = hz ? my : y0 + d; g.box(px - 0.35, H + 1.4, py - 0.35, px + 0.35, H + 8, py + 0.35, iron); }
    if (hz) g.box(x0, H + 7, my - 0.4, x1, H + 8, my + 0.4, iron); else g.box(mx - 0.4, H + 7, y0, mx + 0.4, H + 8, y1, iron);
    for (let d = 0; d <= len; d += 60) { const px = hz ? Math.min(x1, x0 + d) : mx, py = hz ? my : Math.min(y1, y0 + d); g.box(px - 2.5, 0, py - 2.5, px + 2.5, H + 3, py + 2.5, white); }
    hgMark(x0, y0, x1, y1, H + 9);
  };
  wall(B.x0, B.y0, B.x0 + t, B.y1); wall(B.x1 - t, B.y0, B.x1, B.y1);
  wall(B.x0, B.y1 - t, B.gx - B.gw, B.y1); wall(B.gx + B.gw, B.y1 - t, B.x1, B.y1);
  // gate: two tall pillars, a beam with a red plate and the star, guard booth
  { const g = G(B.gx, B.y1).solid;
    for (const sx of [-1, 1]) { const px = B.gx + sx * B.gw; g.box(px - 5, 0, B.y1 - 9, px + 5, 30, B.y1 + 3, white); g.box(px - 5.5, 30, B.y1 - 9.5, px + 5.5, 33, B.y1 + 3.5, ochreD); }
    g.box(B.gx - B.gw, 24, B.y1 - 5, B.gx + B.gw, 30, B.y1 + 1, white);
    g.box(B.gx - 24, 25, B.y1 + 1, B.gx + 24, 29.5, B.y1 + 1.6, red);
    { const cx = B.gx, cy = 27.2, zz = B.y1 + 1.8, n = [0, 0, 1];
      for (let k = 0; k < 5; k++) { const a0 = Math.PI / 2 + k * TAU / 5, a1 = a0 + TAU / 10, a2 = a0 - TAU / 10;
        g.tri([cx, cy, zz], [cx + Math.cos(a2) * 0.8, cy + Math.sin(a2) * 0.8, zz], [cx + Math.cos(a0) * 2, cy + Math.sin(a0) * 2, zz], star, n);
        g.tri([cx, cy, zz], [cx + Math.cos(a0) * 2, cy + Math.sin(a0) * 2, zz], [cx + Math.cos(a1) * 0.8, cy + Math.sin(a1) * 0.8, zz], star, n); } }
    const b = B.booth; g.box(b.x0, 0, b.y0, b.x1, 17, b.y1, white); g.box(b.x0 - 2, 17, b.y0 - 2, b.x1 + 2, 19, b.y1 + 2, blue);
    g.quad([b.x0 - 0.3, 8, b.y1 - 4], [b.x0 - 0.3, 8, b.y0 + 4], [b.x0 - 0.3, 14, b.y0 + 4], [b.x0 - 0.3, 14, b.y1 - 4], [-1, 0, 0], glass);
    hgMark(B.gx - B.gw - 6, B.y1 - 10, B.gx + B.gw + 6, B.y1 + 4, 36); hgMark(b.x0, b.y0, b.x1, b.y1, 22); }
  // flag (red with a yellow star) on a tall pole
  { const f = B.flag, g = G(f.x, f.y).solid; g.cyl(f.x, f.y, 0, 72, 1.1, 6, rgb01('#d8d8d8')); g.box(f.x - 8, 0, f.y - 8, f.x + 8, 2, f.y + 8, white);
    g.box(f.x - 31, 52, f.y - 0.3, f.x - 1, 70, f.y + 0.3, red);
    const cx = f.x - 16, cy = 61; for (const zz of [f.y - 0.35, f.y + 0.35]) { const n = [0, 0, zz < f.y ? -1 : 1]; for (let k = 0; k < 5; k++) { const a0 = Math.PI / 2 + k * TAU / 5, a1 = a0 + TAU / 10, a2 = a0 - TAU / 10;
      g.tri([cx, cy, zz], [cx + Math.cos(a2) * 2.2, cy + Math.sin(a2) * 2.2, zz], [cx + Math.cos(a0) * 5.5, cy + Math.sin(a0) * 5.5, zz], star, n);
      g.tri([cx, cy, zz], [cx + Math.cos(a0) * 5.5, cy + Math.sin(a0) * 5.5, zz], [cx + Math.cos(a1) * 2.2, cy + Math.sin(a1) * 2.2, zz], star, n); } } }
}

// the disputed ground: open dirt yard (no fence), dirt roads, and the cover
// (containers, crate stacks, concrete barriers, sandbag walls, burnt-out cars, oil drums)
function buildArena() {
  const A = ARENA, G = (x, y) => chunkAt(x, y).g;
  const dirt = rgb01('#8a7a5c'), dirt2 = rgb01('#7b6b4f'), track = rgb01('#665840'), post = rgb01('#5a5f63'), wire = rgb01('#8b9196'), conc = rgb01('#c3bfb2'), concD = rgb01('#9d998d');
  const sand = rgb01('#b39b6b'), sandD = rgb01('#9a8458'), char = rgb01('#2b2622'), rust = rgb01('#6b4a34'), soot = rgb01('#161414'), wood = rgb01('#9a7448'), woodD = rgb01('#7a5a36');
  // yard and roads, with wheel ruts
  for (let x = A.x0; x < A.x1; x += 130) for (let y = A.y0; y < A.y1; y += 130) G(x + 65, y + 65).ground.flat(x, y, Math.min(A.x1, x + 130), Math.min(A.y1, y + 130), 0.12, ((x - A.x0) / 130 + (y - A.y0) / 130) % 2 ? dirt : dirt2);
  for (const r of [A.roadN, A.roadS]) for (let y = r.y0; y < r.y1; y += 150) {
    const y1 = Math.min(r.y1, y + 150), g = G(r.x, (y + y1) / 2).ground;
    g.flat(r.x - r.w, y, r.x + r.w, y1, 0.13, dirt2); g.flat(r.x - 10, y, r.x - 6, y1, 0.15, track); g.flat(r.x + 6, y, r.x + 10, y1, 0.15, track);
  }
  // no fence (the user asked): a ring of low painted stones and a sign post where each dirt road meets the yard
  for (const gt of A.gates) { const g = G(gt.x, gt.y).solid;
    for (const s of [-1, 1]) { const px = gt.x + s * gt.w / 2, py = gt.y; g.box(px - 2.5, 0, py - 2.5, px + 2.5, 3, py + 2.5, concD); } }
  // the cover
  const CONT = ['#b5452f', '#2f6fa0', '#3d7a46', '#c08a2a'];
  A.cover.forEach((c, k) => {
    const g = G(c.x, c.y).solid, hz = c.x1 - c.x0 >= c.y1 - c.y0;
    if (c.kind === 'container') {
      const col = rgb01(CONT[k % CONT.length]), dk = rgb01(CONT[k % CONT.length]).map((v, i) => i < 3 ? v * 0.72 : v);
      g.box(c.x0, 0, c.y0, c.x1, c.h, c.y1, col);
      const len = hz ? c.x1 - c.x0 : c.y1 - c.y0;
      for (let d = 4; d < len - 2; d += 4.5) for (const s of [0, 1]) {
        if (hz) { const z = s ? c.y1 : c.y0; g.box(c.x0 + d - 0.6, 0.5, z - 0.35, c.x0 + d + 0.6, c.h - 0.5, z + 0.35, dk); }
        else { const xx = s ? c.x1 : c.x0; g.box(xx - 0.35, 0.5, c.y0 + d - 0.6, xx + 0.35, c.h - 0.5, c.y0 + d + 0.6, dk); }
      }
      g.box(c.x0 - 0.4, c.h - 1.2, c.y0 - 0.4, c.x1 + 0.4, c.h, c.y1 + 0.4, dk);
      hgMark(c.x0, c.y0, c.x1, c.y1, c.h + 2);
    } else if (c.kind === 'crates') {
      g.box(c.x0, 0, c.y0, c.x1, 9, c.y1, wood); g.box(c.x0 + 0.5, 8.6, c.y0 + 0.5, c.x1 - 0.5, 9.2, c.y1 - 0.5, woodD);
      g.box(c.x0 + 3, 9, c.y0 + 2, c.x1 - 4, 17, c.y1 - 3, woodD); g.box(c.x0 + 3.3, 13, c.y0 + 1.7, c.x1 - 4.3, 13.8, c.y1 - 2.7, wood);
      hgMark(c.x0, c.y0, c.x1, c.y1, 18);
    } else if (c.kind === 'barrier') {
      // jersey barrier: a wide foot, a narrow top, red and white bands
      if (hz) { g.box(c.x0, 0, c.y0, c.x1, 3, c.y1, conc); g.box(c.x0, 3, c.y0 + 2.5, c.x1, c.h, c.y1 - 2.5, conc); for (let x = c.x0; x < c.x1 - 1; x += 12) g.box(x, c.h - 2.5, c.y0 + 2.3, x + 6, c.h - 1, c.y1 - 2.3, rgb01('#c7372f')); }
      else { g.box(c.x0, 0, c.y0, c.x1, 3, c.y1, conc); g.box(c.x0 + 2.5, 3, c.y0, c.x1 - 2.5, c.h, c.y1, conc); for (let y = c.y0; y < c.y1 - 1; y += 12) g.box(c.x0 + 2.3, c.h - 2.5, y, c.x1 - 2.3, c.h - 1, y + 6, rgb01('#c7372f')); }
    } else if (c.kind === 'sandbag') {
      for (let r = 0; r < 3; r++) {
        const z = r * 2.7, off = (r % 2) * 3.5;
        if (hz) for (let x = c.x0 + off; x < c.x1 - 3; x += 7) g.box(x, z, c.y0 + r * 0.6, Math.min(c.x1, x + 6.6), z + 2.6, c.y1 - r * 0.6, r % 2 ? sandD : sand);
        else for (let y = c.y0 + off; y < c.y1 - 3; y += 7) g.box(c.x0 + r * 0.6, z, y, c.x1 - r * 0.6, z + 2.6, Math.min(c.y1, y + 6.6), r % 2 ? sandD : sand);
      }
    } else if (c.kind === 'wreck') {
      // a burnt-out car: blackened shell, rusty roof, empty window holes, bare rims
      const L = hz ? c.x1 - c.x0 : c.y1 - c.y0, W = hz ? c.y1 - c.y0 : c.x1 - c.x0;
      const bx = (u0, z0, v0, u1, z1, v1, col) => hz ? g.box(c.x + u0, z0, c.y + v0, c.x + u1, z1, c.y + v1, col) : g.box(c.x + v0, z0, c.y + u0, c.x + v1, z1, c.y + u1, col);
      bx(-L / 2, 1.5, -W / 2 + 1, L / 2, 6.5, W / 2 - 1, char); bx(-L / 4, 6.5, -W / 2 + 2, L / 6, 11.5, W / 2 - 2, rust); bx(-L / 4 + 1, 7.2, -W / 2 + 1.8, L / 6 - 1, 10.6, W / 2 - 1.8, soot);
      bx(-L / 4 - 0.3, 11.2, -W / 2 + 2.3, L / 6 + 0.3, 12, W / 2 - 2.3, rust);
      for (const u of [-L / 2 + 8, L / 2 - 8]) for (const v of [-W / 2 + 1, W / 2 - 1]) bx(u - 3.5, 0, v - 1.2, u + 3.5, 6, v + 1.2, soot);
    }
  });
  for (const d of A.drums) { const g = G(d.x, d.y).solid; g.cyl(d.x, d.y, 0, 9, 4.5, 10, rgb01((d.x + d.y) % 3 ? '#2f5f8f' : '#8f3a2a'), rgb01('#3a3a3a')); }
}

// NÚI XÁC SỐNG: scorched floor, the cave in the south wall, bones, fire bowls, a burnt-out army
// truck, and the army's sandbag checkpoint where the gorge leaves the pass road
function buildNest() {
  const N = NEST, G = (x, y) => chunkAt(x, y).g, h01 = (a, b) => hash3(a, b, 77) / 4294967296;
  const ash = rgb01('#4a4335'), ash2 = rgb01('#524a3a'), blood = rgb01('#563029'), rock = mat(rgb01('#4f4a44'), 8), rock2 = mat(rgb01('#3d3934'), 8);
  const black = rgb01('#070605'), bone = rgb01('#d9d2bd'), bone2 = rgb01('#bdb59e'), iron = rgb01('#2c2a28'), sand = rgb01('#a89468'), sandD = rgb01('#8c7a53');
  const olive = rgb01('#2f3324'), rust = rgb01('#5a3a26'), red = rgb01('#b3261e'), white = rgb01('#e8e4da');
  // the floor of the bowl and the gorge: ash and old blood
  const S = 50;
  for (let x = N.x - N.r; x < N.x + N.r; x += S) for (let y = LY_PASS + 40; y < N.y + N.r; y += S) {
    const cx = x + S / 2, cy = y + S / 2; if (nestDist(cx, cy) > -10) continue;
    const k = hash3(x, y, 78) % 11, g = G(cx, cy).ground;
    g.flat(x, y, x + S, y + S, 0.11, k === 0 ? blood : k % 2 ? ash : ash2);
  }
  // the cave: a hump of dark rock with a black mouth facing the bowl
  const C = N.cave, gs = G(C.x, C.y).solid;
  gs.cyl(C.x, C.y + 52, 0, 78, 62, 9, rock2, true);
  gs.cyl(C.x - 46, C.y + 40, 0, 52, 38, 7, rock, true);
  gs.cyl(C.x + 48, C.y + 44, 0, 60, 40, 7, rock, true);
  gs.box(C.x - 22, 0, C.y - 2, C.x + 22, 34, C.y + 8, black);
  gs.box(C.x - 30, 34, C.y - 6, C.x + 30, 44, C.y + 12, rock);
  gs.box(C.x - 30, 0, C.y - 6, C.x - 21, 36, C.y + 10, rock2); gs.box(C.x + 21, 0, C.y - 6, C.x + 30, 36, C.y + 10, rock2);
  hgMark(C.x - 60, C.y, C.x + 60, C.y + 110, 80);
  // boulders round the rim
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * TAU + h01(k, 1) * 0.3, r = N.r - 25 - h01(k, 2) * 30, x = N.x + Math.cos(a) * r, y = N.y + Math.sin(a) * r;
    if (Math.abs(x - N.x) < N.gw + 20 && y < N.y) continue;   // keep the way in from the gorge open
    G(x, y).solid.cyl(x, y, 0, 10 + h01(k, 3) * 16, 9 + h01(k, 4) * 10, 6, k % 2 ? rock : rock2, true);
  }
  // bones and skulls scattered on the floor
  for (let k = 0; k < 70; k++) {
    const a = h01(k, 5) * TAU, r = Math.sqrt(h01(k, 6)) * (N.r - 40), x = N.x + Math.cos(a) * r, y = N.y + Math.sin(a) * r, g = G(x, y).solid, t = h01(k, 7) * TAU;
    if (k % 4 === 0) { g.cyl(x, y, 0, 2.6, 1.6, 6, bone, true); g.box(x - 0.6, 0.6, y - 1.9, x + 0.6, 1.4, y - 1.5, black); }
    else { const ca = Math.cos(t) * 4, sa = Math.sin(t) * 4; g.box(Math.min(x - ca, x + ca) - 0.4, 0, Math.min(y - sa, y + sa) - 0.4, Math.max(x - ca, x + ca) + 0.4, 0.8, Math.max(y - sa, y + sa) + 0.4, k % 3 ? bone : bone2); }
  }
  // fire bowls (the flames are particles: nestUpdate)
  for (const f of NEST_FIRES) { const g = G(f.x, f.y).solid; g.cyl(f.x, f.y, 0, 5, 3, 6, iron, true); g.cyl(f.x, f.y, 5, 8, 6, 8, iron, true); }
  // a burnt-out army truck on its side near the gorge
  { const x = N.x + 120, y = N.y - N.r + 70, g = G(x, y).solid;
    g.box(x - 26, 0, y - 11, x + 22, 14, y + 11, olive); g.box(x + 22, 0, y - 10, x + 36, 18, y + 10, rust); g.box(x - 26, 14, y - 11, x + 10, 22, y + 11, iron);
    for (const wx of [-18, 0, 28]) for (const sd of [-1, 1]) g.cyl(x + wx, y + sd * 12, 0, 6, 5, 8, black, true); }
  // the army's checkpoint where the gorge meets the pass road: sandbags, a striped barrier, a warning board
  { const y = LY_PASS + 70, g = G(N.x, y).solid;
    for (const sd of [-1, 1]) for (let q = 0; q < 3; q++) { const x0 = N.x + sd * (N.gw - 8) - (sd > 0 ? 34 : 0); g.box(x0, q * 4, y - 6 + (q % 2) * 2, x0 + 34, q * 4 + 4, y + 6, q % 2 ? sand : sandD); }
    for (let q = 0; q < 8; q++) g.box(N.x - 40 + q * 10, 9, y - 1, N.x - 30 + q * 10, 12, y + 1, q % 2 ? red : white);
    for (const sd of [-1, 1]) g.box(N.x + sd * 42 - 1, 0, y - 1, N.x + sd * 42 + 1, 12, y + 1, iron);
    g.box(N.x + N.gw + 4, 0, y + 20, N.x + N.gw + 6, 26, y + 22, iron); g.box(N.x + N.gw - 10, 18, y + 19, N.x + N.gw + 20, 32, y + 20, red); g.box(N.x + N.gw - 8, 23, y + 18.6, N.x + N.gw + 18, 27, y + 19, white); }
}
