// Mesh for the land that fills the old straits (1f-merge.js): grass, the river's stone banks, the outer coast,
// the frame roads (asphalt, centre dashes, edge lines), junctions, and the two little bridges over the river.
/* ---------- merged land mesh ---------- */
function buildMerge(gl0) {
  if (!MERGED) return;
  const grass = mat(rgb01('#5f7d3f'), 4), asph = cc('asphalt'), line = cc('line'), stone = rgb01('#8f8a7c'), rail = rgb01('#e6e0d2');
  // grass over every gap cell (not the city, the east district or the river), in tiles of at most 600
  const xs = [MG.x0, -SHORE, SPAN + SHORE, EBOUND.x0, EBOUND.x1], ys = [MG.y0, -SHORE, EBOUND.y0, MRIV.y0, MRIV.y1, EBOUND.y1, SPAN + SHORE, MG.y1].sort((a, b) => a - b);
  const T = 600;
  if (!ISLAND) for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (!inMerge(cx, cy) || inMRiver(cx, cy)) continue;
    const nx = Math.ceil((x1 - x0) / T), ny = Math.ceil((y1 - y0) / T);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const ax = lerp(x0, x1, a / nx), bx = lerp(x0, x1, (a + 1) / nx), ay = lerp(y0, y1, b / ny), by = lerp(y0, y1, (b + 1) / ny);
      chunkAt((ax + bx) / 2, (ay + by) / 2).g.ground.flat(ax, ay, bx, by, 0, grass);
    }
  }
  // stone banks down into the river in both gaps, and the outer coast
  const wallZ = (x0, x1, z, n) => { for (let x = x0; x < x1; x += T) { const e = Math.min(x1, x + T); chunkAt((x + e) / 2, z).g.ground.quad([x, -16, z], [e, -16, z], [e, 0, z], [x, 0, z], [0, 0, n], stone); } };
  const wallX = (z0, z1, x, n) => { for (let z = z0; z < z1; z += T) { const e = Math.min(z1, z + T); chunkAt(x, (z + e) / 2).g.ground.quad([x, -16, z], [x, -16, e], [x, 0, e], [x, 0, z], [n, 0, 0], stone); } };
  for (const [x0, x1] of [[MG.x0, -SHORE], [SPAN + SHORE, EBOUND.x0]]) { wallZ(x0, x1, MRIV.y0, 1); wallZ(x0, x1, MRIV.y1, -1); }
  if (!ISLAND) for (const [x0, x1] of [[MG.x0, NORTH.x0]]) { wallZ(x0, x1, MG.y0, -1); wallZ(x0, x1, MG.y1, 1); }   // (the east side runs on into the belt, 1g-belt.js)
  // the frame roads and every branch: asphalt strips along the segment (diagonals too), dashes, edge lines
  const strip = (g, ax, ay, bx, by, w, y, col) => {
    const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, vx = -uy * w, vy = ux * w;
    g.quad([ax - vx, y, ay - vy], [bx - vx, y, by - vy], [bx + vx, y, by + vy], [ax + vx, y, ay + vy], [0, 1, 0], col);
  };
  for (const e of MEDGES) {
    if (e.lm) continue;
    const A = nodes[e.a], B = nodes[e.b], L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, n = Math.ceil(L / T);
    for (let k = 0; k < n; k++) {
      const s = L * k / n, t = L * (k + 1) / n, P = d => [A.x + ux * d, A.y + uy * d], [ax, ay] = P(s), [bx, by] = P(t), g = chunkAt((ax + bx) / 2, (ay + by) / 2).g.ground;
      strip(g, ax, ay, bx, by, RW, 0.2, asph);
      for (let d = Math.max(s, RW + 10); d + 18 <= Math.min(t, L - RW - 10); d += 34) { const [p, q] = P(d), [p2, q2] = P(d + 18); strip(g, p, q, p2, q2, 1.1, 0.24, line); }
      const a0 = Math.max(s, RW), a1 = Math.min(t, L - RW);
      if (a1 > a0) for (const sd of [-1, 1]) { const ox = -uy * sd * (RW - 4), oy = ux * sd * (RW - 4), [p, q] = P(a0), [p2, q2] = P(a1); strip(g, p + ox, q + oy, p2 + ox, q2 + oy, 1, 0.24, line); }
    }
  }
  for (const n of MNODES) chunkAt(n.x, n.y).g.ground.flat(n.x - RW, n.y - RW, n.x + RW, n.y + RW, 0.21, asph);
  lmBuild(); vpBuild(); mienTrees();
  // two small bridges where the west and east frame roads cross the river: deck, railings, piers
  for (const x of [MFRAME.w, MFRAME.e]) {
    const z0 = MRIV.y0 - 14, z1 = MRIV.y1 + 14, ch = chunkAt(x, (z0 + z1) / 2).g, w = RW + 6;
    ch.ground.box(x - w, -4, z0, x + w, 0.1, z1, cc('walk'), cc('walk'), true);
    for (const s of [-1, 1]) {
      ch.solid.box(x + s * (w - 1.5) - 1.2, 6.5, MRIV.y0, x + s * (w - 1.5) + 1.2, 8, MRIV.y1, rail);
      for (let z = MRIV.y0; z <= MRIV.y1; z += 14) ch.solid.box(x + s * (w - 1.5) - 0.8, 0.1, z - 0.8, x + s * (w - 1.5) + 0.8, 7, z + 0.8, rail);
    }
    for (let z = MRIV.y0 + 50; z < MRIV.y1 - 20; z += 70) ch.solid.box(x - w + 8, -24, z - 5, x + w - 8, -4, z + 5, rgb01('#8a867c'));
  }
}
/* ---------- cross-map road mesh ---------- */
// CUNG ĐƯỜNG XUYÊN MIỀN (1g-belt.js): ground per landscape, the sea shore round the outside, the winding road
// (mitered at every bend, dashes, edge lines, guard rails in the mountains and by the sea), branches, dunes, lakes
const BZ_GROUND = { snow: ['#e9eef3', 7], pine: ['#3d5c32', 4], canyon: ['#b4673d', 5], hills: ['#5f8a3f', 4], desert: ['#d8b979', 5], coast: ['#5f7d3f', 4] };
function buildBelt(gl0) {
  if (!MERGED) return;
  const T = 600, asph = cc('asphalt'), line = cc('line'), wet = mat(rgb01('#b9a674'), 5), sand = mat(rgb01('#dcc792'), 5), steel = rgb01('#c9ced4');
  const ys = [BELT.y0, MG.y0, MG.y1, BELT.y1, ...BZONES.map(z => z.y1)].filter(y => y >= BELT.y0 && y <= BELT.y1).sort((a, b) => a - b);
  if (!ISLAND) for (let k = 0; k + 1 < ys.length; k++) {   // (on the island the ground is one blended grid: 3r-island.js)
    const y0 = ys[k], y1 = ys[k + 1]; if (y1 - y0 < 1) continue;
    const x0 = beltX0((y0 + y1) / 2), x1 = BELT.x1, G = BZ_GROUND[bZoneAt((y0 + y1) / 2).k], col = mat(rgb01(G[0]), G[1]);
    const nx = Math.ceil((x1 - x0) / T), ny = Math.ceil((y1 - y0) / T);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const ax = lerp(x0, x1, a / nx), bx = lerp(x0, x1, (a + 1) / nx), ay = lerp(y0, y1, b / ny), by = lerp(y0, y1, (b + 1) / ny);
      chunkAt((ax + bx) / 2, (ay + by) / 2).g.ground.flat(ax, ay, bx, by, 0, col);
    }
  }
  // the shore all round the outside, sloping into the sea; a beach along the coast road
  const out = 60, L = gl0.land, X1 = BELT.x1;
  if (!ISLAND) {
    L.quad([X1, 0, BELT.y0], [X1, 0, BELT.y1], [X1 + out, -9, BELT.y1 + out], [X1 + out, -9, BELT.y0 - out], [0.15, 0.98, 0], wet);
    L.quad([NORTH.x1, 0, BELT.y0], [X1, 0, BELT.y0], [X1 + out, -9, BELT.y0 - out], [NORTH.x1, -9, BELT.y0 - out], [0, 0.98, -0.15], wet);
    L.quad([SOUTH.x1, 0, BELT.y1], [X1, 0, BELT.y1], [X1 + out, -9, BELT.y1 + out], [SOUTH.x1, -9, BELT.y1 + out], [0, 0.98, 0.15], wet);
    { const z = BZONES[BZONES.length - 1], y0 = BZONES[BZONES.length - 2].y1;
      for (let y = y0; y < z.y1; y += 100) { const e = Math.min(z.y1, y + 100), x = Math.max(beltRoadX(y), beltRoadX(e)) + RW + 40; chunkAt((x + X1) / 2, (y + e) / 2).g.ground.flat(x, y, X1, e, 0.06, sand); } }
  }
  // the main road: one mitered strip through every node, so the bends join up
  const P = BROAD, off = [];
  for (let i = 0; i < P.length; i++) {
    const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
    let nx = -dy / l, ny = dx / l, k = 1;
    if (i > 0 && i < P.length - 1) { const sx = P[i + 1].x - P[i].x, sy = P[i + 1].y - P[i].y, sl = Math.hypot(sx, sy) || 1; k = 1 / Math.max(0.7, nx * -sy / sl + ny * sx / sl); }
    off.push([nx * k, ny * k]);
  }
  const at = (i, w) => [P[i].x + off[i][0] * w, P[i].y + off[i][1] * w];
  const band = (g, i, w0, w1, y, col) => { const a0 = at(i, w0), a1 = at(i, w1), b1 = at(i + 1, w1), b0 = at(i + 1, w0); g.quad([a0[0], y, a0[1]], [b0[0], y, b0[1]], [b1[0], y, b1[1]], [a1[0], y, a1[1]], [0, 1, 0], col); };
  for (let i = 0; i + 1 < P.length; i++) {
    const A = P[i], B = P[i + 1], g = chunkAt((A.x + B.x) / 2, (A.y + B.y) / 2).g, zk = bZoneAt((A.y + B.y) / 2).k;
    band(g.ground, i, -RW, RW, 0.2, asph);
    for (const s of [-1, 1]) band(g.ground, i, s * (RW - 5), s * (RW - 3), 0.24, line);
    if (i % 2 === 0) { const a = at(i, 0), b = at(i + 1, 0), mx = lerp(a[0], b[0], 0.25), my = lerp(a[1], b[1], 0.25), ex = lerp(a[0], b[0], 0.75), ey = lerp(a[1], b[1], 0.75), l = Math.hypot(ex - mx, ey - my) || 1, vx = -(ey - my) / l * 1.1, vy = (ex - mx) / l * 1.1; g.ground.quad([mx - vx, 0.24, my - vy], [ex - vx, 0.24, ey - vy], [ex + vx, 0.24, ey + vy], [mx + vx, 0.24, my + vy], [0, 1, 0], line); }
    // guard rails along the mountain pass, the canyon and the sea (not where a branch joins)
    if ((zk === 'snow' || zk === 'canyon' || zk === 'coast') && A.nb.length === 2 && B.nb.length === 2) for (const s of [-1, 1]) {
      const a = at(i, s * (RW + 8)), b = at(i + 1, s * (RW + 8)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l * s, 0, dx / l * s];
      g.solid.quad([a[0], 3, a[1]], [b[0], 3, b[1]], [b[0], 6.5, b[1]], [a[0], 6.5, a[1]], n, steel);
      g.solid.quad([a[0], 6.5, a[1]], [b[0], 6.5, b[1]], [b[0], 3, b[1]], [a[0], 3, a[1]], [-n[0], 0, -n[2]], steel);
      g.solid.box(a[0] - 0.7, 0, a[1] - 0.7, a[0] + 0.7, 6, a[1] + 0.7, steel);
    }
  }
  // branches: straight strips running in under the road
  for (const e of BEDGES) {
    if (e.main) continue;
    const A = nodes[e.a], B = nodes[e.b], Lh = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / Lh, uy = (B.y - A.y) / Lh, n = Math.ceil(Lh / T);
    for (let k = 0; k < n; k++) {
      const s = Lh * k / n, t = Lh * (k + 1) / n, ax = A.x + ux * s, ay = A.y + uy * s, bx = A.x + ux * t, by = A.y + uy * t, g = chunkAt((ax + bx) / 2, (ay + by) / 2).g.ground, vx = -uy, vy = ux;
      g.quad([ax - vx * RW, 0.19, ay - vy * RW], [bx - vx * RW, 0.19, by - vy * RW], [bx + vx * RW, 0.19, by + vy * RW], [ax + vx * RW, 0.19, ay + vy * RW], [0, 1, 0], asph);
      for (let d = Math.max(s, RW + 10); d + 18 <= Math.min(t, Lh - RW - 10); d += 34) { const px = A.x + ux * d, py = A.y + uy * d; g.quad([px - vx * 1.1, 0.24, py - vy * 1.1], [px + ux * 18 - vx * 1.1, 0.24, py + uy * 18 - vy * 1.1], [px + ux * 18 + vx * 1.1, 0.24, py + uy * 18 + vy * 1.1], [px + vx * 1.1, 0.24, py + vy * 1.1], [0, 1, 0], line); }
    }
  }
  // dunes in the desert, lakes in the pine forest and the hills
  for (const d of BDUNES) chunkAt(d.x, d.y).g.ground.ico(d.x, 0, d.y, d.r, mat(rgb01('#d3b06f'), 5), 0.18);
  const water = rgb01('#2d6478'), rim = mat(rgb01('#b9a674'), 5);
  for (const l of BLAKES) {
    const g = chunkAt(l.x, l.y).g.ground, K = 28;
    for (let k = 0; k < K; k++) {
      const a0 = k / K * TAU, a1 = (k + 1) / K * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      g.quad([l.x + c0 * l.r, 0.12, l.y + s0 * l.r], [l.x + c1 * l.r, 0.12, l.y + s1 * l.r], [l.x + c1 * (l.r + 16), 0.12, l.y + s1 * (l.r + 16)], [l.x + c0 * (l.r + 16), 0.12, l.y + s0 * (l.r + 16)], [0, 1, 0], rim);
      g.tri([l.x, 0.14, l.y], [l.x + c1 * l.r, 0.14, l.y + s1 * l.r], [l.x + c0 * l.r, 0.14, l.y + s0 * l.r], water, [0, 1, 0]);
    }
  }
}

// Liên miền. Mối nối theo đường phân giác tránh khe hở ở cua. Ngắt vạch trước ngã rẽ.
function lmBuild() {
  const asphalt = cc('asphalt'), line = cc('line'), yellow = rgb01('#e8c475');
  for (const road of LM.routes) {
    const normals = road.slice(1).map((b,i) => {
      const a = road[i], L = dist(a.x,a.y,b.x,b.y);
      return [(a.y-b.y)/L,(b.x-a.x)/L];
    });
    const join = road.map((a,i) => {
      const u = normals[i-1] || normals[i], v = normals[i] || u;
      const d = 1 + u[0]*v[0] + u[1]*v[1];
      return [(u[0]+v[0])/d,(u[1]+v[1])/d];
    });
    let phase = 0;
    for (let k=1; k<road.length; k++) {
      const a=road[k-1], b=road[k], L=dist(a.x,a.y,b.x,b.y), g=chunkAt((a.x+b.x)/2,(a.y+b.y)/2).g.ground;
      const vtx = (s,w,h) => {
        const t = s/L;
        return [lerp(a.x,b.x,t)+lerp(join[k-1][0],join[k][0],t)*w,h,lerp(a.y,b.y,t)+lerp(join[k-1][1],join[k][1],t)*w];
      };
      const strip = (s,t,u,v,h,c) => g.quad(vtx(s,u,h),vtx(t,u,h),vtx(t,v,h),vtx(s,v,h),[0,1,0],c);
      strip(0,L,-RW,RW,0.275,asphalt);
      const lo = k===1 ? RW+10 : 0, hi = k===road.length-1 ? L-RW-10 : L;
      if (lo < hi) {
        for (const side of [-1,1]) strip(lo,hi,side*(RW-4)-0.85,side*(RW-4)+0.85,0.32,line);
        for (let z=-phase; z<hi; z+=40) if (Math.min(z+20,hi)>Math.max(z,lo)) strip(Math.max(z,lo),Math.min(z+20,hi),-1,1,0.32,yellow);
      }
      phase=(phase+L)%40;
    }
  }
}
