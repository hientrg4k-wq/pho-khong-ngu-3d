/* =====================================================================
   3z6-tutien.js: the pictures of CÕI TU TIÊN (1g2-tutien.js): the ten-lane avenue along the peninsula, the shore, gate, houses with
   curved roofs, the nine-storey tower, stone pillars, floating islands with waterfalls, peach trees, the lotus lake, the great stair.
   buildTuTien(gl0) is called once by buildCity(). tnG(g, x, z, a) = a drawing hand turned by `a` at (x, z): box, quad, roof in its own
   directions (u = front, v = to the right). Signs: one picture (TNS), one line of text each.
   ===================================================================== */
const TNC = {};
for (const [k, c, m] of [['da', '#c3c8c0', 16], ['da2', '#a9b0a8', 16], ['lat', '#d3d0c4', 3], ['ngoi', '#2c7f78', 9], ['ngoi2', '#7a3230', 9], ['vang', '#d9a63a', 0], ['do', '#a3302a', 0], ['tuong', '#efe9dc', 6], ['go', '#5b3625', 10], ['goT', '#33211a', 10], ['ngoc', '#8fd6c0', 0], ['nui', '#8c9691', 8], ['nui2', '#6f7a78', 8], ['reu', '#5f8f4e', 4], ['co', '#6fa055', 4], ['co2', '#88b46a', 4], ['cat', '#e0cf9f', 5], ['nuoc', '#bfeaf5', 0], ['than', '#4a372c', 10], ['dao', '#f08fb0', 0], ['dao2', '#fbc4d6', 0], ['tung', '#33604a', 4], ['truc', '#7fae4a', 4], ['nhua', '#3c4046', 1], ['vach', '#f2efe4', 0], ['sen', '#f7b9cf', 0], ['laSen', '#4f9a5c', 4]]) TNC[k] = m ? mat(rgb01(c), m) : rgb01(c);
function tnG(g, x, z, a) {
  const c = Math.cos(a), s = Math.sin(a), P = p => [x + c * p[0] - s * p[2], p[1], z + s * p[0] + c * p[2]], D = n => [c * n[0] - s * n[2], n[1], s * n[0] + c * n[2]];
  const H = { g, quad: (a1, b, d, e, n, col, uv) => g.quad(P(a1), P(b), P(d), P(e), D(n), col, uv), at: P, dir: D,
    box(u0, y0, v0, u1, y1, v1, col, top) {
      const q = H.quad; q([u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0], [1, 0, 0], col); q([u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], [-1, 0, 0], col);
      q([u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], [0, 0, 1], col); q([u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0], [0, 0, -1], col); q([u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1], [0, 1, 0], top || col);
    },
    pil(u, v, y0, y1, r, col, n = 10) { for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a2 = (k + 1) / n * TAU, am = (a0 + a2) / 2, q = (t, y) => [u + Math.cos(t) * r, y, v + Math.sin(t) * r]; H.quad(q(a0, y0), q(a2, y0), q(a2, y1), q(a0, y1), [Math.cos(am), 0, Math.sin(am)], col); } },
    // a roof with a hollow curve and corners that turn up: half sizes U, V at the eave, U1, V1 at the top; y the eave, r the rise
    roof(U, V, U1, V1, y, r, col, o = {}) {
      const N = o.n || 8, M = 5, lift = o.lift === undefined ? r * 0.36 : o.lift, trim = o.trim || TNC.vang, hh = (t, w) => y + r * (0.45 * t + 0.55 * t * t) + lift * Math.pow(Math.abs(w), 3.2) * (1 - t) * (1 - t);
      const pt = (side, w, t) => { const uu = lerp(U, U1, t), vv = lerp(V, V1, t), h = hh(t, w); return side === 0 ? [uu, h, w * vv] : side === 1 ? [w * uu, h, vv] : side === 2 ? [-uu, h, w * vv] : [w * uu, h, -vv]; };
      for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) {
        const w0 = i / N * 2 - 1, w1 = (i + 1) / N * 2 - 1, out = [[1, 0], [0, 1], [-1, 0], [0, -1]][s];
        for (let j = 0; j < M; j++) { const t0 = j / M, t1 = (j + 1) / M, a0 = pt(s, w0, t0), b0 = pt(s, w1, t0), b1 = pt(s, w1, t1), a1 = pt(s, w0, t1), run = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) || 1, up = a1[1] - a0[1], l = Math.hypot(run, up), n = [out[0] * up / l, run / l, out[1] * up / l]; H.quad(a0, b0, b1, a1, n, col); }
        // the edge: a golden strip and the dark underside
        const a0 = pt(s, w0, 0), b0 = pt(s, w1, 0), dn = p => [p[0], p[1] - 2.2, p[2]], a2 = dn(a0), b2 = dn(b0), inn = p => [p[0] * 0.82, y - 1, p[2] * 0.82]; H.quad(a2, b2, b0, a0, [out[0], 0, out[1]], trim); H.quad(a2, b2, inn(b2), inn(a2), [0, -1, 0], TNC.goT);
      }
      if (o.cap !== false) H.box(-U1, y + r - 0.5, -V1, U1, y + r + 0.8, V1, col);
    } };
  return H;
}
/* ---------- signs ---------- */
const TNS = { m: null, tex: null, g: null, L: [], W: 1024, H: 1024, R: 16 };
// a board with a name: middle (x, y, z), w wide, h high, facing `a`
function tnSign(text, x, y, z, w, h, a, gold) {
  let k = TNS.L.findIndex(q => q[0] === text); if (k < 0) k = TNS.L.push([text, gold]) - 1; const s = Math.sin(a), c = Math.cos(a), v0 = (k + 0.94) / TNS.R, v1 = (k + 0.06) / TNS.R, p = (q, e) => [x + s * q * w / 2, y + e * h / 2, z - c * q * w / 2];
  TNS.g.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [c, 0, s], [1, 1, 1], [0.01, v0, 0.99, v0, 0.99, v1, 0.01, v1]);
}
function tnSignArt() {
  const c = document.createElement('canvas'); c.width = TNS.W; c.height = TNS.H; const x = c.getContext('2d'), h = TNS.H / TNS.R;
  TNS.L.forEach(([t, gold], k) => { const y = k * h; x.fillStyle = gold ? '#6e1712' : '#1c2f2c'; x.fillRect(0, y, TNS.W, h); x.strokeStyle = '#e2b34a'; x.lineWidth = 4; x.strokeRect(8, y + 7, TNS.W - 16, h - 14); x.font = `800 ${h * 0.62}px 'Be Vietnam Pro', serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f7d77c'; x.fillText(t, TNS.W / 2, y + h * 0.54, TNS.W - 60); });
  return c;
}
/* ---------- houses ---------- */
// a hall: platform, red pillars, walls of panels with lit windows, one or two roofs; front = +u
function tnHall(b, o = {}) {
  const C = chunkAt(b.x, b.y).g, side = Math.abs(Math.sin(b.face)) > 0.5, U = side ? b.hy : b.hx, V = side ? b.hx : b.hy, g = tnG(C.solid, b.x, b.y, b.face), n = tnG(C.nglow, b.x, b.y, b.face), y0 = o.y || 0, H = b.h, col = o.col || TNC.ngoi, two = o.two !== false, wu = U - 14, wv = V - 12;
  g.box(-U, y0, -V, U, y0 + 5, V, TNC.da, TNC.lat); g.box(U, y0, -V * 0.32, U + 7, y0 + 2.4, V * 0.32, TNC.da2);
  g.box(-wu, y0 + 5, -wv, wu, y0 + H, wv, TNC.tuong);
  const np = Math.max(3, Math.round(V / 17)); for (let k = 0; k <= np; k++) { const v = lerp(-V + 5, V - 5, k / np); g.pil(U - 5, v, y0 + 5, y0 + H, 2.3, TNC.do); g.pil(-U + 5, v, y0 + 5, y0 + H, 2.3, TNC.do); }
  g.box(wu, y0 + H - 7, -wv, wu + 0.8, y0 + H - 2, wv, TNC.vang);
  for (let k = 0; k < np; k++) { const v0 = lerp(-wv, wv, k / np) + 3, v1 = lerp(-wv, wv, (k + 1) / np) - 3, mid = k === (np >> 1), y1 = y0 + H - 9; g.box(wu, y0 + 5, v0, wu + 0.9, y1, v1, mid ? TNC.do : TNC.go); if (!mid) { n.quad([wu + 1.1, y0 + 14, v0 + 2], [wu + 1.1, y0 + 14, v1 - 2], [wu + 1.1, y1 - 3, v1 - 2], [wu + 1.1, y1 - 3, v0 + 2], [1, 0, 0], [1, 0.72, 0.38]); g.box(wu + 0.9, y0 + 14, (v0 + v1) / 2 - 0.5, wu + 1.5, y1 - 3, (v0 + v1) / 2 + 0.5, TNC.goT); } else for (const s of [-1, 1]) g.box(wu + 0.9, y0 + 20, s * 1.8 + (v0 + v1) / 2 - 0.7, wu + 1.8, y0 + 22, s * 1.8 + (v0 + v1) / 2 + 0.7, TNC.vang); }
  g.roof(U + 13, V + 13, two ? U * 0.62 : 3, two ? V * 0.72 : V * 0.6, y0 + H, two ? 15 : 27, col);
  if (two) { g.box(-U * 0.58, y0 + H + 14, -V * 0.68, U * 0.58, y0 + H + 27, V * 0.68, TNC.do); g.roof(U * 0.58 + 13, V * 0.68 + 13, 2.5, V * 0.42, y0 + H + 27, 25, col); g.box(-3, y0 + H + 51, -V * 0.42, 3, y0 + H + 55, V * 0.42, TNC.vang); for (const s of [-1, 1]) g.box(-2, y0 + H + 53, s * V * 0.42 - 4, 2, y0 + H + 61, s * V * 0.42 + 4, TNC.vang); }
  else g.box(-3, y0 + H + 26, -V * 0.6, 3, y0 + H + 29, V * 0.6, TNC.vang);
  if (b.name) { const p = g.at([wu + 3.2, 0, 0]); tnSign(b.name, p[0], y0 + H - 4.4, p[2], Math.min(70, V * 0.95), 9, b.face, true); }
  hgMark(b.x - b.hx, b.y - b.hy, b.x + b.hx, b.y + b.hy, y0 + H + (two ? 40 : 20));
}
function tnPagoda(b) {
  const C = chunkAt(b.x, b.y).g, g = tnG(C.solid, b.x, b.y, 0), n = tnG(C.nglow, b.x, b.y, 0); let y = 7, w = b.hx - 16; g.box(-b.hx, 0, -b.hy, b.hx, 7, b.hy, TNC.da, TNC.lat);
  for (let k = 0; k < b.n; k++) {
    const h = 34 - k * 1.3; g.box(-w, y, -w, w, y + h, w, k % 2 ? TNC.tuong : TNC.do);
    for (let q = 0; q < 4; q++) { const s = tnG(C.solid, b.x, b.y, q * Math.PI / 2), l = tnG(C.nglow, b.x, b.y, q * Math.PI / 2); for (const v of [-0.52, 0, 0.52]) { s.box(w, y + 5, v * w - w * 0.15, w + 0.8, y + h - 6, v * w + w * 0.15, TNC.goT); l.quad([w + 1, y + 7, v * w - w * 0.12], [w + 1, y + 7, v * w + w * 0.12], [w + 1, y + h - 8, v * w + w * 0.12], [w + 1, y + h - 8, v * w - w * 0.12], [1, 0, 0], [1, 0.74, 0.4]); } for (const v of [-1, 1]) s.pil(w + 1, v * (w + 1), y, y + h, 1.9, TNC.vang, 6); }
    g.roof(w + 17, w + 17, w * 0.86, w * 0.86, y + h, 13, k % 2 ? TNC.ngoi : TNC.ngoi2, { cap: true }); y += h + 12; w *= 0.9;
  }
  g.roof(w + 14, w + 14, 1.5, 1.5, y, 34, TNC.vang, { lift: 8 }); g.pil(0, 0, y + 30, y + 66, 1.6, TNC.vang, 8); C.glow.ico(b.x, y + 70, b.y, 6, [0.5, 1, 0.92], 1.2);
  tnSign(b.name, b.x, 34, b.y + b.hy - 13, 62, 10, Math.PI / 2, true); hgMark(b.x - b.hx, b.y - b.hy, b.x + b.hx, b.y + b.hy, 420);
}
/* ---------- nature ---------- */
// a stone pillar: rings of rock that wander, green on the ledges, bushy on top
function tnRock(g, x, z, y0, y1, r, seed, o = {}) {
  const rnd = mulberry32(seed), N = o.n || 15, M = (o.m || 7) + 3, R = [], K = [], leanx = (rnd() - 0.5) * r * 0.5, leanz = (rnd() - 0.5) * r * 0.5, w = [], q0 = [rnd() * 6, rnd() * 6, rnd() * 6]; for (let i = 0; i < N; i++) w.push(0.8 + rnd() * 0.4);
  for (let j = 0; j <= M; j++) {
    const t = j / M, k = o.up ? lerp(0.1, 1, Math.pow(t, 0.62)) : lerp(1.04, 0.56, Math.pow(t, 0.7)) * (1 + 0.1 * Math.sin(j * 1.7 + seed)), row = [], cs = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU + j * 0.09, q = r * k * lerp(w[i], w[(i + j) % N], 0.35) * (0.94 + rnd() * 0.12); row.push([x + leanx * t + Math.cos(a) * q, lerp(y0, y1, t) + (j && j < M ? (rnd() - 0.5) * (y1 - y0) / M * 0.5 : 0), z + leanz * t + Math.sin(a) * q]);
      const m = o.up ? smooth01(t, 0.72, 1) * 0.8 : clamp(Math.sin(a * 2 + q0[0] + t * 5) * 0.5 + Math.sin(a * 3 + q0[1] - t * 9) * 0.35 + (t - 0.55) * 0.9 + (rnd() - 0.5) * 0.3, 0, 1) * 0.85, d = 0.8 + rnd() * 0.24, c = mix3([0.55 * d, 0.58 * d, 0.55 * d], [0.4 * d, 0.55 * d, 0.27 * d], m); cs.push(mat(c, 8));
    } R.push(row); K.push(cs);
  }
  const nor = (p, j) => { const n = [p[0] - x - leanx * j / M, o.up ? -r * 0.6 : r * 0.25, p[2] - z - leanz * j / M], l = Math.hypot(...n) || 1; return n.map(v => v / l); };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const e = (i + 1) % N, a = R[j][i], b = R[j][e], c = R[j + 1][e], d = R[j + 1][i]; g.quadC(a, b, c, d, nor([(a[0] + c[0]) / 2, 0, (a[2] + c[2]) / 2], j + 0.5), K[j][i], K[j][e], K[j + 1][e], K[j + 1][i]); }
  const top = R[M], cx = x + leanx, cz = z + leanz, gc = mat([0.42, 0.6, 0.3], 4); for (let i = 0; i < N; i++) g.tri([cx, y1 + (o.up ? 3 : r * 0.12), cz], top[i], top[(i + 1) % N], o.up ? TNC.co2 : gc, [0, 1, 0]);
  return { cx, cz, r: r * (o.up ? 1 : 0.56) };
}
function tnTree(c, x, z, y, s, k, a, seed) {
  const g = c.g, rnd = mulberry32(seed);
  if (k === 'truc') { for (let q = 0; q < 7; q++) { const u = rnd() * TAU, d = rnd() * 13 * s, h = (60 + rnd() * 34) * s, bx = x + Math.cos(u) * d, bz = z + Math.sin(u) * d; plank(g.solid, bx, y, bz, u, 1.46, h, 1.5, 1.5, TNC.truc); for (let e = 0; e < 3; e++) g.solid.ico(bx + Math.cos(u) * h * 0.11, y + h * (0.68 + e * 0.14), bz + Math.sin(u) * h * 0.11, (8.5 - e * 1.6) * s, TNC.truc, 0.55); } return; }
  const h = (k === 'tung' ? 40 : 21) * s, n = k === 'tung' ? 5 : 7, C1 = k === 'tung' ? TNC.tung : TNC.dao, C2 = k === 'tung' ? shade(TNC.tung, 1.25).concat(4) : TNC.dao2;
  plank(g.solid, x, y - 1, z, a, 1.32, h * 0.62, 4.6 * s, 4.6 * s, TNC.than); const bx = x + Math.cos(a) * h * 0.15, bz = z + Math.sin(a) * h * 0.15; plank(g.solid, bx, y + h * 0.56, bz, a + 2.4, 1.05, h * 0.62, 3.2 * s, 3.2 * s, TNC.than);
  for (let q = 0; q < n; q++) { const u = a + q * 2.4, d = q ? (k === 'tung' ? 13 - q : 14) * s : 0, yy = y + h * (k === 'tung' ? 0.6 + q * 0.17 : 1 + (q % 3) * 0.2), r = (k === 'tung' ? 15 - q * 1.5 : 11 + rnd() * 4) * s; const X = bx + Math.cos(u) * d, Z = bz + Math.sin(u) * d, C = q % 2 ? C1 : C2, sq = k === 'tung' ? 0.36 : 0.72; if (LEAF.on) { if (k === 'tung') { leafCloud(X, yy, Z, r * 1.1, sq, C, seed + q * 7, 'fir'); g.solid.ico(X, yy, Z, r * 0.6, mul3(C, 0.62), sq); } else { g.solid.ico(X, yy, Z, r * 0.86, mul3(C, 0.92), sq); for (let e = 0; e < 6; e++) { const b = e * 2.4 + q, f = 0.15 + rnd() * 0.75, m = Math.sqrt(1 - f * f) * r * 0.82; g.solid.ico(X + Math.cos(b) * m, yy + f * r * sq * 0.8, Z + Math.sin(b) * m, r * (0.26 + rnd() * 0.16), e % 3 ? C : [1, 0.88, 0.93], 0.8); } } } else g.solid.ico(X, yy, Z, r, C, sq); }
}
/* ---------- the avenue ---------- */
function tnRoad(gl0) {
  const T = TIEN, Y = T.y, xa = T.sx, xb = T.loop.x - T.loop.r, w = T.hw, S = 300;
  for (let x = xa; x < xb; x += S) {
    const e = Math.min(xb, x + S), g = chunkAt((x + e) / 2, Y).g, x0 = x === xa ? x + RW - 3 : x; g.ground.flat(x0, Y - w, e, Y + w, 0.21, TNC.nhua);
    if (x > xa + 100) for (const s of [-1, 1]) { g.ground.flat(x0, Math.min(Y + s * w, Y + s * (w + 14)), e, Math.max(Y + s * w, Y + s * (w + 14)), 1.4, TNC.lat); g.ground.quad([x0, 0.2, Y + s * w], [e, 0.2, Y + s * w], [e, 1.4, Y + s * w], [x0, 1.4, Y + s * w], [0, 0, -s], TNC.da2); }
    // the planted strip in the middle
    if (x > xa + 100) { g.ground.box(x0, 0, Y - T.mid + 3, e, 2, Y + T.mid - 3, TNC.da, TNC.co); for (let q = x0 + 20; q < e; q += 50) { g.solid.ico(q, 6, Y, 6.5, (q / 50 | 0) % 3 ? TNC.co2 : TNC.dao, 0.8); } }
    for (const s of [-1, 1]) { g.ground.flat(x0, Y + s * (T.mid + 1.2) - 0.8, e, Y + s * (T.mid + 1.2) + 0.8, 0.26, TNC.vang); g.ground.flat(x0, Y + s * (w - 9) - 0.8, e, Y + s * (w - 9) + 0.8, 0.26, TNC.vach); for (let k = 1; k < 5; k++) { const y = Y + s * (T.mid + k * T.lw); for (let q = x0 + 15; q < e - 30; q += 75) g.ground.flat(q, y - 0.7, q + 32, y + 0.7, 0.26, TNC.vach); } }
    // Low outer kerbs instead of the old bridge railings. Both shoulders are open.
    if (x > xa + 100) for (const s of [-1, 1]) {
      const z = Y + s * (w + 14);
      g.ground.quad([x0, -1, z], [e, -1, z], [e, 1.4, z], [x0, 1.4, z], [0, 0, s], TNC.da2);
    }
  }
  // three gates of honour over the ten lanes
  for (const [x, t] of [[xa + 420, 'ĐẠI LỘ THÔNG THIÊN'], [(xa + xb) / 2 + 300, 'PHÀM TRẦN · TIÊN GIỚI'], [xb - 380, 'CÕI TU TIÊN']]) {
    const c = chunkAt(x, Y).g, g = tnG(c.solid, x, Y, Math.PI), W = w + 7; for (const s of [-1, 0, 1]) { g.pil(0, s * W, 0, 78, 5.5, TNC.do, 12); g.box(-8, 0, s * W - 8, 8, 9, s * W + 8, TNC.da); }
    g.box(-4, 62, -W, 4, 70, W, TNC.go); g.box(-3, 74, -W, 3, 79, W, TNC.vang); g.box(-3, 50, -W * 0.42, 3, 62, W * 0.42, TNC.goT);
    for (const [v, vv, y] of [[-W * 0.68, W * 0.33, 78], [W * 0.68, W * 0.33, 78], [0, W * 0.4, 88]]) { const h = tnG(c.solid, x, Y + v, Math.PI); if (!v) h.box(-4, 78, -vv, 4, 88, vv, TNC.do); h.roof(16, vv + 9, 1.5, vv * 0.8, y, 17, TNC.ngoi); }
    for (const a of [0, Math.PI]) tnSign(t, x + Math.cos(a) * 3.6, 56, Y, W * 0.8, 11, a, true);
  }
}
/* ---------- the peninsula ---------- */
function tnGround(gl0) {
  // buildIsland draws pairs of WG cells. Share its last edge exactly, including midpoint heights.
  const T = TIEN, S = WG.s, last = (WG.nx - 1) & ~1, start = WG.ox + last * S;
  const first = Math.floor((T.y0 - 320 - WG.oy) / S);
  const point = (x, j) => {
    const y = WG.oy + j * S, d = islandD(x, y);
    let h = islandBase(d);
    if (x === start) h = (j & 1) ? (wgAt(last, j - 1) + wgAt(last, j + 1)) / 2 : wgAt(last, j);
    const mix = sstep(start, T.x0, x), grass = mix3(rgb01('#5f8240'), rgb01('#8eae63'), mix);
    const variation = 0.83 + 0.29 * vnoise(x / 260, y / 260, 883) + 0.1 * vnoise(x / 90, y / 90, 884);
    const sand = sstep(-165, -65, d), beach = mix3(rgb01('#e0cf9f'), rgb01('#b9a674'), sstep(-70, -15, d));
    const c = mix3(mul3(grass, variation), beach, sand);
    return { p: [x, h - 0.25, y], d, col: mat(c, sand > 0.5 ? 5 : 4) };
  };
  const row = j => {
    const pts = [];
    for (let x = start; x <= T.x1 + 320; x += S) pts.push(point(x, j));
    return pts;
  };
  let top = row(first);
  for (let j = first; WG.oy + j * S < T.y1 + 320; j++) {
    const bot = row(j + 1);
    for (let i = 0; i + 1 < top.length; i++) {
      const a = top[i], b = top[i + 1], c = bot[i + 1], d = bot[i];
      if (Math.min(a.d, b.d, c.d, d.d) > 140) continue;
      const g = chunkAt(a.p[0] + S / 2, a.p[2] + S / 2).g.ground;
      g.quadC(a.p, b.p, c.p, d.p, [0, 1, 0], a.col, b.col, c.col, d.col);
    }
    top = bot;
  }
}
function buildTuTien(gl0) {
  if (!MERGED || !TIEN.sx) return; const T = TIEN, Y = T.y; TNS.g = new Geo(true); tnRoad(gl0); tnGround(gl0);
  const G = (x, y) => chunkAt(x, y).g, disc = (x, y, r, h, col, r0 = 0) => { const g = G(x, y).ground, N = 40; for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, p = (t, q) => [x + Math.cos(t) * q, h, y + Math.sin(t) * q]; if (r0) g.quad(p(a, r0), p(b, r0), p(b, r), p(a, r), [0, 1, 0], col); else g.tri([x, h, y], p(a, r), p(b, r), col, [0, 1, 0]); } };
  // the loop at the end of the avenue, a giant sword stuck in its middle
  { const L = T.loop, r = L.r, g = G(L.x, Y).ground, R = RW; for (const s of [-1, 1]) { g.flat(L.x - r - R, Math.min(Y + s * (r - R), Y + s * (r + R)), L.x + r + R, Math.max(Y + s * (r - R), Y + s * (r + R)), 0.2, TNC.nhua); g.flat(L.x + s * r - R, Y - r + R, L.x + s * r + R, Y + r - R, 0.2, TNC.nhua); for (let q = -r + 60; q < r - 60; q += 60) { g.flat(L.x + q, Y + s * r - 0.8, L.x + q + 28, Y + s * r + 0.8, 0.25, TNC.vach); g.flat(L.x + s * r - 0.8, Y + q, L.x + s * r + 0.8, Y + q + 28, 0.25, TNC.vach); } }
    disc(L.x, Y, 176, 0.35, TNC.lat); disc(L.x, Y, 150, 0.42, TNC.ngoc, 143); disc(L.x, Y, 100, 0.42, TNC.vang, 97); const s = G(L.x, Y).solid; for (const [q, h] of [[70, 6], [56, 12], [42, 18]]) s.cyl(L.x, Y, 0, h, q, 28, TNC.da, TNC.lat);
    const b = tnG(s, L.x, Y, 0), W = 11; for (const e of [-1, 1]) for (const f of [-1, 1]) { b.quad([f * 3.4, 18, 0], [0, 18, e * W], [0, 172, e * W], [f * 3.4, 172, 0], [f * 0.92, 0, e * 0.38], [0.8, 0.87, 0.92]); } b.box(-6, 172, -30, 6, 181, 30, TNC.vang); b.pil(0, 0, 181, 226, 4.4, TNC.go, 10); b.pil(0, 0, 226, 234, 7.5, TNC.vang, 10); G(L.x, Y).glow.box(L.x - 3.9, 30, Y - 0.9, L.x + 3.9, 160, Y + 0.9, [0.35, 0.95, 1]); hgMark(L.x - 30, Y - 30, L.x + 30, Y + 30, 230); }
  // the gate and its white walls
  { const x = T.gate.x, w = T.gate.w, c = G(x - 1, Y), g = tnG(c.solid, x, Y, Math.PI); for (const v of [-w, -62, 62, w]) { g.pil(0, v, 0, Math.abs(v) < 80 ? 92 : 70, 7, TNC.do, 14); g.box(-11, 0, v - 11, 11, 10, v + 11, TNC.da); }
    g.box(-5, 74, -66, 5, 86, 66, TNC.go); g.box(-3, 58, -44, 3, 74, 44, TNC.goT); for (const s of [-1, 1]) { g.box(-5, 52, Math.min(s * 58, s * (w + 5)), 5, 62, Math.max(s * 58, s * (w + 5)), TNC.go); tnG(c.solid, x, Y - s * 92, Math.PI).roof(24, 44, 2, 30, 68, 20, TNC.ngoi); } g.roof(32, 88, 2.5, 58, 92, 30, TNC.ngoi); g.box(-3, 121, -58, 3, 125, 58, TNC.vang); for (const a of [0, Math.PI]) tnSign('SƠN MÔN', x + Math.cos(a) * 3.7, 66, Y, 84, 14, a, true);
    for (const s of [-1, 1]) for (let v = w + 12; v < 640; v += 88) { const e = Math.min(640, v + 88), q = G(x, Y + s * v).solid, a = Y + s * v, b = Y + s * e; q.box(x - 6, 0, Math.min(a, b), x + 6, 34, Math.max(a, b), TNC.tuong); tnG(q, x, (a + b) / 2, 0).roof(13, Math.abs(b - a) / 2, 1.5, Math.abs(b - a) / 2, 34, 9, TNC.ngoi, { lift: 0, n: 2, trim: TNC.goT }); hgMark(x - 8, Math.min(a, b), x + 8, Math.max(a, b), 42); } }
  // paths of pale stone, the great circle where they meet, the duelling stage
  for (const [x0, y0, x1, y1, w] of T.PATHS) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(l / 150), nx = -(y1 - y0) / l, ny = (x1 - x0) / l; for (let k = 0; k < n; k++) { const a = [lerp(x0, x1, k / n), lerp(y0, y1, k / n)], b = [lerp(x0, x1, (k + 1) / n), lerp(y0, y1, (k + 1) / n)], g = G((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).ground, q = (p, s, h) => [p[0] + nx * s, h, p[1] + ny * s]; g.quad(q(a, -w, 0.12), q(b, -w, 0.12), q(b, w, 0.12), q(a, w, 0.12), [0, 1, 0], TNC.lat); for (const s of [-1, 1]) g.quad(q(a, s * (w - 4), 0.18), q(b, s * (w - 4), 0.18), q(b, s * w, 0.18), q(a, s * w, 0.18), [0, 1, 0], TNC.da2); } }
  { const C = T.tran; disc(C.x, C.y, C.r + 34, 0.24, TNC.da); disc(C.x, C.y, C.r + 20, 0.3, TNC.vang, C.r + 14); disc(C.x, C.y, C.r, 0.3, TNC.ngoc, C.r - 5);
    // âm dương in the middle, the eight trigrams round it
    const g = G(C.x, C.y).ground, N = 36, R = 52, B = [0.13, 0.15, 0.17], W = [0.93, 0.93, 0.88]; for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU; g.tri([C.x, 0.31, C.y], [C.x + Math.cos(a) * R, 0.31, C.y + Math.sin(a) * R], [C.x + Math.cos(b) * R, 0.31, C.y + Math.sin(b) * R], k < N / 2 ? B : W, [0, 1, 0]); }
    for (const [s, c1, c2] of [[1, B, W], [-1, W, B]]) { disc(C.x + s * R / 2, C.y, R / 2, 0.34, c1 === B ? B : W); disc(C.x + s * R / 2, C.y, R / 7, 0.37, c2); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, t = tnG(g, C.x, C.y, a); for (let j = 0; j < 3; j++) { const u = 68 + j * 9, yin = (k >> j) & 1; for (const [v0, v1] of yin ? [[-13, -3], [3, 13]] : [[-13, 13]]) t.quad([u, 0.36, v0], [u + 5, 0.36, v0], [u + 5, 0.36, v1], [u, 0.36, v1], [0, 1, 0], B); } } }
  { const D = T.dai, s = G(D.x, D.y).solid; disc(D.x, D.y, D.r, 0.3, TNC.da); disc(D.x, D.y, D.r - 16, 0.36, TNC.do, D.r - 22); disc(D.x, D.y, 92, 0.36, TNC.vang, 88); disc(D.x, D.y, 40, 0.36, TNC.do, 34); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, x = D.x + Math.cos(a) * (D.r + 34), y = D.y + Math.sin(a) * (D.r + 34); s.cyl(x, y, 0, 62, 3, 8, TNC.do); G(x, y).solid.quad([x, 30, y], [x + 22 * Math.cos(a + 1.57), 30, y + 22 * Math.sin(a + 1.57)], [x + 22 * Math.cos(a + 1.57), 58, y + 22 * Math.sin(a + 1.57)], [x, 58, y], [Math.cos(a), 0, Math.sin(a)], k % 2 ? TNC.do : TNC.vang); G(x, y).solid.quad([x, 30, y], [x + 22 * Math.cos(a + 1.57), 30, y + 22 * Math.sin(a + 1.57)], [x + 22 * Math.cos(a + 1.57), 58, y + 22 * Math.sin(a + 1.57)], [x, 58, y], [-Math.cos(a), 0, -Math.sin(a)], k % 2 ? TNC.do : TNC.vang); } }
  for (const b of TIEN_B) b.t === 'pagoda' ? tnPagoda(b) : tnHall(b, { col: b.t === 'hall' ? TNC.ngoi2 : b.s > 0 ? TNC.ngoi : TNC.ngoi });
  // the lake: water (a pale sheet), lotus, the pier and the pavilion
  { const H = T.ho, g = G(H.x, H.y), N = 48, e = (t, k) => [H.x + Math.cos(t) * (H.rx + k), 0.16, H.y + Math.sin(t) * (H.ry + k)]; for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, m = e((a + b) / 2, 0), q = G(m[0], m[2]).ground; q.tri([H.x, 0.16, H.y], e(a, 0), e(b, 0), mat([0.16, 0.42, 0.46], 21), [0, 1, 0]); const u = e(a, 0), v = e(b, 0), u1 = e(a, 9), v1 = e(b, 9); u[1] = v[1] = u1[1] = v1[1] = 2; q.quad(u, v, v1, u1, [0, 1, 0], TNC.da); q.quad([u[0], 0, u[2]], [v[0], 0, v[2]], v, u, [-Math.cos(a), 0, -Math.sin(a)], TNC.da2); q.quad([u1[0], 0, u1[2]], [v1[0], 0, v1[2]], v1, u1, [Math.cos(a), 0, Math.sin(a)], TNC.da2); }
    g.ground.box(H.x - 20, 0, H.y - H.ry - 12, H.x + 20, 2.05, H.y - H.isle + 8, TNC.da, TNC.go); g.ground.cyl(H.x, H.y, 0, 2.05, H.isle, 26, TNC.da, TNC.lat); for (const s of [-1, 1]) for (let y = H.y - H.ry; y < H.y - H.isle; y += 24) { g.solid.box(H.x + s * 19 - 1, 2, y, H.x + s * 19 + 1, 11, y + 2.4, TNC.do); g.solid.box(H.x + s * 19 - 0.7, 8.6, y, H.x + s * 19 + 0.7, 10, y + 24, TNC.do); }
    const p = tnG(g.solid, H.x, H.y, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.52; p.pil(Math.cos(a) * 40, Math.sin(a) * 40, 2, 42, 2.4, TNC.do); } p.roof(56, 56, 22, 22, 42, 14, TNC.ngoi); p.box(-20, 55, -20, 20, 64, 20, TNC.do); p.roof(34, 34, 1.5, 1.5, 64, 26, TNC.ngoi); g.glow.ico(H.x, 95, H.y, 4, [1, 0.8, 0.34], 1.2); tnSign('VỌNG NGUYỆT ĐÌNH', H.x, 38, H.y - 38, 44, 7, -Math.PI / 2, true);
    const rnd = mulberry32(771); for (let k = 0; k < 120; k++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.92, x = H.x + Math.cos(a) * H.rx * q, y = H.y + Math.sin(a) * H.ry * q; if (Math.hypot(x - H.x, y - H.y) < H.isle + 14 || Math.abs(x - H.x) < 32 && y < H.y) continue; const r = 5 + rnd() * 5; const f = G(x, y); f.ground.cyl(x, y, 0.2, 0.7, r, 9, TNC.laSen, TNC.laSen); if (rnd() < 0.42) for (let j = 0; j < 7; j++) { const t = j / 7 * TAU, c = Math.cos(t), s = Math.sin(t); f.solid.tri([x - s * 1.6, 1.4, y + c * 1.6], [x + s * 1.6, 1.4, y - c * 1.6], [x + c * 5.2, 6.4, y + s * 5.2], j % 2 ? TNC.sen : TNC.dao2, [-c * 0.5, 0.8, -s * 0.5]); } } }
  // pillars, trees, crystals, lanterns
  T.NUI.forEach((o, i) => { const c = G(o.x, o.y), q = tnRock(c.solid, o.x, o.y, -4, o.h, o.r, o.s, { m: 8 }); hgMark(o.x - o.r * 0.8, o.y - o.r * 0.8, o.x + o.r * 0.8, o.y + o.r * 0.8, o.h); for (let k = 0; k < 3; k++) tnTree({ g: c }, q.cx + Math.cos(k * 2.1 + i) * q.r * 0.5, q.cz + Math.sin(k * 2.1 + i) * q.r * 0.5, o.h + 1, 0.9, 'tung', k, o.s + k); });
  T.groves.forEach((o, i) => tnTree({ g: G(o.x, o.y) }, o.x, o.y, groundZ(o.x, o.y), o.s, o.k, o.a, i + 900));
  T.CAY.forEach((o, i) => tnTree({ g: G(o.x, o.y) }, o.x, o.y, 0, o.s, o.k, o.a, i + 40));
  for (const o of T.DA) { const c = G(o.x, o.y), K = [[0.32, 0.95, 1], [0.66, 0.42, 1], [0.4, 1, 0.55], [1, 0.72, 0.3], [1, 0.42, 0.66]][o.c]; for (let k = 0; k < 5; k++) { const a = o.a + k * 1.26, d = k ? 5 * o.s : 0, h = (k ? 11 : 21) * o.s, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; c.glow.cone(x, y, 2, h, 2.8 * o.s, 5, K); c.solid.cyl(x, y, -1, 3, 3.6 * o.s, 6, TNC.nui2); } }
  for (const o of T.DEN) { const c = G(o.x, o.y); c.solid.box(o.x - 3, 0, o.y - 3, o.x + 3, 2.6, o.y + 3, TNC.da); c.solid.cyl(o.x, o.y, 2.6, 13, 1.5, 6, TNC.da2); c.solid.box(o.x - 3.2, 13, o.y - 3.2, o.x + 3.2, 14.2, o.y + 3.2, TNC.da); c.glow.box(o.x - 2.2, 14.2, o.y - 2.2, o.x + 2.2, 19, o.y + 2.2, [1, 0.7, 0.34]); tnG(c.solid, o.x, o.y, 0).roof(5.4, 5.4, 0.6, 0.6, 19, 4.6, TNC.da2, { n: 2, trim: TNC.da }); }
  // the great stair on its mountain, the terrace and the main hall
  { const S = T.the, W = S.w, n = 46; for (let k = 0; k < n; k++) { const x0 = lerp(S.x0, S.x1, k / n), x1 = lerp(S.x0, S.x1, (k + 1) / n), h = S.h * (k + 1) / n, c = G((x0 + x1) / 2, Y); c.ground.flat(x0, Y - W, x1, Y + W, h, k % 2 ? TNC.lat : TNC.da); c.ground.quad([x0, S.h * k / n, Y - W], [x0, S.h * k / n, Y + W], [x0, h, Y + W], [x0, h, Y - W], [-1, 0, 0], TNC.da2); c.ground.quad([x0 - 0.25, h - 0.9, Y - W], [x0 - 0.25, h - 0.9, Y + W], [x0 - 0.25, h + 0.05, Y + W], [x0 - 0.25, h + 0.05, Y - W], [-1, 0, 0], TNC.lat); for (const s of [-1, 1]) { const z = Y + s * W; c.solid.quad([x0, -4, z], [x1, -4, z], [x1, h, z], [x0, h, z], [0, 0, s], TNC.da2); c.solid.box(x0, h - 4, z - 3, x1, h + 9, z + 3, TNC.tuong); } }
    G(S.x1 + 60, Y).ground.flat(S.x1, Y - 230, S.x2 + 250, Y + 230, S.h, TNC.lat); const m = G(S.x1 + 200, Y).solid, z0 = Y - 230, z1 = Y + 230; for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, x = (S.x1 + S.x2 + 250) / 2 + Math.cos(a) * 270, y = Y + Math.sin(a) * 205; tnRock(m, x, y, -6, S.h - 4, 128, 3300 + k, { m: 6 }); } m.box(S.x1, S.h - 16, z0, S.x2 + 250, S.h - 0.2, z1, TNC.da2);
    for (const s of [-1, 1]) { const a = Y + s * W, b = Y + s * 230; m.box(S.x1 - 3, S.h, Math.min(a, b), S.x1 + 3, S.h + 10, Math.max(a, b), TNC.tuong); m.box(S.x1, S.h, Y + s * 230 - 3, S.x2 + 250, S.h + 10, Y + s * 230 + 3, TNC.tuong); }
    tnHall({ x: S.x2 + 120, y: Y, hx: 96, hy: 196, h: 74, face: Math.PI, name: 'LĂNG TIÊU BẢO ĐIỆN' }, { y: S.h, col: TNC.ngoi }); for (const s of [-1, 1]) { const x = S.x2 - 60, y = Y + s * 175; m.cyl(x, y, S.h, S.h + 20, 15, 12, TNC.vang); m.cone(x, y, S.h + 20, S.h + 30, 17, 12, TNC.vang); } hgMark(S.x1, Y - 230, S.x2 + 250, Y + 230, S.h); }
  // floating islands: a cone of rock under a green top, water falling off the edge
  T.BAY.forEach((o, i) => { const c = G(o.x, o.y); tnRock(c.solid, o.x, o.y, o.h - o.r * 1.5, o.h, o.r, o.s, { up: true, m: 6 }); for (let k = 0; k < 5; k++) tnTree({ g: c }, o.x + Math.cos(k * 1.9 + i) * o.r * 0.6, o.y + Math.sin(k * 1.9 + i) * o.r * 0.6, o.h + 1, 1.1, k % 2 ? 'dao' : 'tung', k, o.s + k);
    if (o.house) { const s = Math.min(0.5, o.r / 240); const h = tnG(c.solid, o.x, o.y, i); h.box(-70 * s, o.h, -70 * s, 70 * s, o.h + 5, 70 * s, TNC.da); for (let f = 0, w = 48 * s, y = o.h + 5; f < 3; f++, w *= 0.8) { h.box(-w, y, -w, w, y + 26 * s * 2, w, f % 2 ? TNC.do : TNC.tuong); y += 52 * s; h.roof(w + 18 * s, w + 18 * s, f < 2 ? w * 0.7 : 1, f < 2 ? w * 0.7 : 1, y, (f < 2 ? 12 : 30) * s * 2, TNC.ngoi, { n: 4 }); y += 20 * s; } }
    if (o.fall) { const a = i * 2.3, x = o.x + Math.cos(a) * o.r * 0.95, y = o.y + Math.sin(a) * o.r * 0.95, nx = Math.cos(a), ny = Math.sin(a), w = o.r * 0.24; T.THAC = T.THAC || []; T.THAC.push({ x: x + nx * 2, y: y + ny * 2, h: o.h, a, w }); disc(x + nx * 6, y + ny * 6, w * 2.4, 0.2, mat([0.3, 0.56, 0.6], 21)); } });
  TNS.m = glMesh(TNS.g); TNS.tex = glTex(tnSignArt(), false, true); TNS.g = null;
}

/* ---------- falling water, clouds round the peaks: drawn every frame (3d-view.js) ---------- */
function tnFalls() {
  if (!TNS.m || R3.eye[0] < 13200) return; const T = TIEN, L = 0.55 * (1 - R3.night) + 0.14, q = QB.billA, t = G.t;
  for (const f of T.THAC || []) {
    const d = Math.hypot(f.x - R3.eye[0], f.y - R3.eye[2]); if (d > R3.fog[1] + 100) continue; const n = LOWEND ? 12 : 26, H = f.h, nx = Math.cos(f.a), ny = Math.sin(f.a);
    for (let k = 0; k < n; k++) for (const e of [0, 1, 2]) { const u = ((k + e * 0.37) / n + t * (0.16 + e * 0.02)) % 1, v = u * u * 0.6 + u * 0.4, y = H * (1 - v), s = (hash3(k, e, 5) % 100 / 100 - 0.5) * f.w * (1.5 - v * 0.3), r = f.w * (0.62 + v * 0.55); qPush(q, f.x + nx * v * 14 - ny * s, y, f.y + ny * v * 14 + nx * s, H / n * 2.6, ...atCell(AT.soft), 0, r * 1.05 / (H / n * 2.6), L * 1.0, L * 1.12, L * 1.2, 0.34 * Math.min(1, u * 9)); }
    for (let k = 0; k < 7; k++) { const u = (k / 7 + t * 0.2) % 1, a = k * 2.4; qPush(q, f.x + nx * 14 + Math.cos(a) * f.w * (0.5 + u * 2), 6 + u * 26, f.y + ny * 14 + Math.sin(a) * f.w * (0.5 + u * 2), 34 + u * 46, ...atCell(AT.soft), 0, 1.35, L * 1.1, L * 1.16, L * 1.2, 0.3 * (1 - u) * Math.min(1, u * 5)); }
  }
  // slow belts of cloud between the pillars and under the floating islands
  const N = LOWEND ? 14 : 34; for (let k = 0; k < N; k++) { const h = hash3(k, 7, 990), a = h % 628 / 100 + t * 0.004 * (k % 2 ? 1 : -1), d = 480 + (h >>> 8) % 1150, x = T.x + Math.cos(a) * d, y = T.y + Math.sin(a) * d, z = 90 + (h >>> 4) % 330, D = Math.hypot(x - R3.eye[0], z - R3.eye[1], y - R3.eye[2]), al = 0.2 * smoothstep(120, 420, D); if (al < 0.01) continue; for (let j = 0; j < 3; j++) qPush(q, x + (j - 1) * 110, z + (j % 2) * 14, y + (j - 1) * 46, 74, ...atCell(AT.soft), 0, 4.4, L * 1.25, L * 1.25, L * 1.3, al); }
}
/* ---------- robes: look.tien = { c cloth, t trim, h 1: long hair of his own } (called by rpPerson, 3w-people.js) ----------
   A wide skirt and a sash on the hips, crossed collar and shoulder cape on the chest, hanging sleeves on the forearms, a topknot or
   long hair down the back. White meshes, coloured when drawn. */
function tnRobes() {
  const W = [1, 1, 1], G9 = [0.86, 0.86, 0.86], one = (n, f) => { const q = new Geo(); f(q); PM[n] = glInst(q, 60); };
  // rings [y, front-back, side]; folds deepen toward the hem
  const skirt = (q, R, n, fold, c0) => { for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) { const p = (j, e) => { const a = e / n * TAU, [y, rx, rz] = R[j], f = 1 + Math.sin(a * 9) * fold * j / R.length; return [Math.cos(a) * rx * f, y, Math.sin(a) * rz * f]; }, a = (k + 0.5) / n * TAU, c = k % 3 ? c0 : G9; const P4 = [p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k)]; q.quad(...P4, [Math.cos(a), 0.25, Math.sin(a)], c); q.quad(...P4, [-Math.cos(a), -0.25, -Math.sin(a)], [0.6, 0.6, 0.6]); } };
  one('tnVay', q => skirt(q, [[1.7, 1.32, 1.72], [0.4, 1.5, 1.98], [-2, 1.85, 2.2], [-4.6, 2.2, 2.5], [-7.2, 2.62, 2.85]], 27, 0.09, W));
  one('tnVien', q => { skirt(q, [[-6.85, 2.62, 2.86], [-7.5, 2.72, 2.95]], 27, 0.09, W); loft(q, [[0.75, 1.42, 1.86], [1.9, 1.36, 1.8]], 18, W, false, false);
    for (const [z, l] of [[0.45, -5.2], [-0.35, -4.2]]) { const P4 = [[1.52, 1.2, z - 0.34], [1.52, 1.2, z + 0.34], [2.35, l, z + 0.42], [2.35, l, z - 0.42]]; q.quad(...P4, [1, 0.2, 0], W); q.quad(...P4, [-1, -0.2, 0], G9); } });
  // the chest frame starts 7 below the neck: a cape over the shoulders and the two edges of the collar
  one('tnVai', q => { const R = [[7.15, 0.72, 0.74], [6.55, 1.28, 1.75], [5.5, 1.5, 2.45], [4.7, 1.62, 2.72]]; skirt(q, R, 20, 0.03, W); });
  one('tnCo', q => { for (const s of [-1, 1]) { const P4 = [[0.78, 7.35, s * 0.62], [0.95, 7.3, s * 0.28], [1.72, 3.1, -s * 0.72], [1.68, 3.1, -s * 0.28]]; q.quad(...P4, [1, 0.3, 0], W); q.quad(...P4, [-1, -0.3, 0], G9); } const P5 = (a, y, r, z) => [Math.cos(a) * r, y, Math.sin(a) * z]; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, b = (k + 1) / 20 * TAU; q.quad(P5(a, 4.95, 1.66, 2.76), P5(b, 4.95, 1.66, 2.76), P5(b, 4.6, 1.7, 2.82), P5(a, 4.6, 1.7, 2.82), [Math.cos((a + b) / 2), 0.2, Math.sin((a + b) / 2)], W); } });
  one('tnTay', q => { const R = [[-0.4, 0.62, 0.62], [1, 0.8, 0.85], [2.2, 1.1, 1.22], [2.95, 1.35, 1.6]]; loft(q, R, 14, W, false, false); loft(q, R.slice().reverse().map(r => [r[0], r[1] * 0.96, r[2] * 0.96]), 14, [0.5, 0.5, 0.5], false, false); });
  one('tnTayV', q => loft(q, [[2.6, 1.27, 1.48], [3.02, 1.42, 1.68]], 14, W, false, false));
  one('tnBap', q => loft(q, [[0.1, 0.78, 0.82], [1.4, 0.72, 0.76], [2.9, 0.7, 0.72]], 12, W, false, false));
  one('tnToc', q => { const n = 7, L = [[-0.72, 2.7, 0.62], [-1.12, 1.4, 0.95], [-1.3, 0, 1.05], [-1.5, -1.8, 0.98], [-1.62, -3.6, 0.8], [-1.66, -5.2, 0.42]]; for (let i = 0; i + 1 < L.length; i++) for (let k = 0; k < n; k++) { const p = (j, e) => { const [x, y, w] = L[j], u = e / n * 2 - 1; return [x + (1 - u * u) * -0.34 + 0.1, y, u * w]; }, u = (k + 0.5) / n * 2 - 1, P4 = [p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k)], c = k % 2 ? [0.9, 0.9, 0.9] : W; q.quad(...P4, [-1, 0.1, u], c); q.quad(...P4, [1, -0.1, -u], [0.7, 0.7, 0.7]); } });
  one('tnTram', q => { sBeam(q, [-0.5, 3.42, -0.9], [-0.5, 3.42, 0.9], 0.12, W); for (const s of [-1, 1]) { const P4 = [[-0.95, 3.1, s * 0.15], [-0.95, 3.1, s * 0.42], [-1.75, -1.6, s * 0.75], [-1.75, -1.6, s * 0.5]]; q.quad(...P4, [-1, 0.2, 0], W); q.quad(...P4, [1, -0.2, 0], G9); } });
}
function tnWear(look, mi, o, yo, L, mv) {
  if (!PM.tnVay) tnRobes(); const T = look.tien, c = T.c, t = T.t, on = (m, b, cal, col, kx, kz) => { rigOut(_BM, b, yo); if (cal) { m34mul(_Bt, _BM, cal); m34mul(_O, _B, _Bt); } else m34mul(_O, _B, _BM); if (kx) { _O[0] *= kx; _O[4] *= kx; _O[8] *= kx; _O[2] *= kz; _O[6] *= kz; _O[10] *= kz; } instPushM(PM[m], _O, col[0], col[1], col[2], 0); };
  const k = mv ? 1.22 + Math.sin((o.tm || G.t) * 9) * 0.06 : 1; on('tnVay', RB.hips, RIGC.hips, c, k, k * 0.98); on('tnVien', RB.hips, RIGC.hips, t, k, k * 0.98);
  if (L.d < 300 || look === P.look) { on('tnVai', RB['spine.003'], RIGC.chest, c); on('tnCo', RB['spine.003'], RIGC.chest, t); for (const s of ['L', 'R']) { on('tnBap', RB['upper_arm.' + s], null, c); on('tnTay', RB['forearm.' + s], null, c); on('tnTayV', RB['forearm.' + s], null, t); } }
}
function tnHead(look, mi, h) { if (!look.tien || !look.tien.h || !PM.tnToc) return; const c = rgb01(look.hair); instPushM(PM.tnToc, h, c[0], c[1], c[2], 0); instPushM(PM.tnTram, h, look.tien.t[0], look.tien.t[1], look.tien.t[2], 0); const m = aoHair(mi, look.fem ? 14 : 13)[0]; instPushM(m, h, c[0], c[1], c[2], 0); }
/* ---------- the people of the island, flying swords, bolts of light, the pillars of the spirit veins ---------- */
function tnDraw() {
  const city = P.x < 13600 && cam.x < 13600; if (city && !TNF.L.length && !GTH.R && !GTH.hold && !(GTH.spot && dist2(GTH.spot.x, GTH.spot.y, cam.x, cam.y) < 700 * 700)) return; const near = (x, y, r) => dist2(x, y, cam.x, cam.y) < r * r;
  if (!IM.tnKiem) { const g = new Geo(), s = [0.82, 0.9, 0.96]; for (const e of [-1, 1]) for (const f of [-1, 1]) { g.quad([-6, 0, 0], [-6, f * 0.5, 0], [8, f * 0.35, 0], [8, 0, 0], [0, f, 0.1], s); g.quad([-7, f * 0.35, 0], [-7, 0, e * 1.35], [9, 0, e * 1.15], [9, f * 0.35, 0], [0, f, e * 0.3], s); } g.cone(0, 0, 0, 0.01, 0.01, 3, s); for (const f of [-1, 1]) g.tri([9, f * 0.35, -1.15], [9, f * 0.35, 1.15], [13.5, 0, 0], s, [0, f, 0]); g.box(-7.8, -0.6, -2.4, -6.8, 0.6, 2.4, [0.9, 0.7, 0.25]); g.box(-11.5, -0.45, -0.45, -7.8, 0.45, 0.45, [0.35, 0.2, 0.12]); IM.tnKiem = glInst(g, 24); }
  if (GTH.spot && !GTH.spot.none) gtDraw(GTH.spot);
  if (TNA.L && !city) for (const q of TNA.L) {
    if (!near(q.x, q.y, q.r === 'bay' ? 1500 : 620)) continue; if (q.r === 'bay') { castP(q.look, q.x, q.y, q.a, 0, false, { ez: q.z, act: 'back', noSh: true }); instPush(IM.tnKiem, q.x, q.z - 0.6, q.y, q.a, 0, 0, 1.15, 1, 1, 1, 0.25); qPush(QB.billA, q.x - Math.cos(q.a) * 14, q.z, q.y - Math.sin(q.a) * 14, 26, ...atCell(AT.soft), 0, 1, 0.35, 0.6, 0.7, 0.5); }
    else castP(q.look, q.x, q.y, q.a, q.ph, q.mv, { act: q.mv ? undefined : q.act, ez: q.z !== undefined ? q.z + Math.sin(G.t * 1.2 + q.ph) * 1.2 : undefined });
  }
  for (const f of TNF.L) { if (!near(f.x, f.y, 760)) continue; const dn = f.st === 'down', S = TTM[f.sect]; castP(f.look, f.x, f.y, dn ? f.fa : f.a, f.ph, f.mv && !dn, { pose: dn ? 'down' : 'walk', scale: f.lead ? 1.12 : 1, blade: f.sect === 0 || f.lead ? 'sword' : undefined, swing: f.swing, rdy: !!f.foe, hp: f.hp }); if (!dn) qPush(QB.decA, f.x, 0.8, f.y, 0, f.lead ? 46 : 26, f.lead ? 46 : 26, ...atCell(AT.soft), S.bolt[0], S.bolt[1], S.bolt[2], f.lead ? 0.5 : 0.28); }
  for (const b of TNF.bolts) { const c = b.c; for (let k = 0; k < 4; k++) qPush(QB.billA, b.x - Math.cos(b.a) * k * 5, b.z, b.y - Math.sin(b.a) * k * 5, 13 - k * 2.6, ...atCell(AT.soft), 0, 1, c[0], c[1], c[2], 0.95 - k * 0.2); }
  const H = GTH.R && GTH.R.kind === 'pho' ? GTH.R : GTH.hold; for (const V of H ? TNV.concat([{ x: H.x, y: H.y, own: H.k, p: 1, live: !!GTH.R, nho: true }]) : TNV) { if (!near(V.x, V.y, 1700)) continue; const c = V.rob > G.t ? [0.25, 0.25, 0.28] : TTM[V.own].bolt, war = TNW.V === V || V.live || GTH.R && GTH.R.V === V, a = war ? 0.55 + 0.35 * Math.sin(G.t * 7) : 0.6, c2 = TNW.V === V && V.p < 0.99 ? mix3(TTM[TNW.a].bolt, c, V.p) : c; for (let k = 0; k < 7; k++) qPush(QB.billA, V.x, 14 + k * 26, V.y, 46 - k * 3, ...atCell(AT.soft), 0, 0.42, c2[0], c2[1], c2[2], (0.42 - k * 0.05) * a); qPush(QB.decA, V.x, 0.9, V.y, G.t * 0.2, V.nho ? 120 : 270, V.nho ? 120 : 270, ...atCell(AT.ring), c2[0], c2[1], c2[2], V.nho ? 0.3 : war ? 0.6 : 0.24); }
}
// names of the sects' people: only near and in sight (tagAt)
function tnTags() {
  { const S = GTH.spot; if (S && !S.none) tagAt(S, S.x, S.y, 38, 'CHỢ HAI CÕI', '#c9a0ff', 200); const R = GTH.R; if (R) tagAt(R, R.x, R.y, 44, TTM[R.k].s + ' đấu ' + GANG_DEFS[R.g].name, TTM[R.k].col, 260); }
  if (!TNP.on) return; for (const f of TNF.L) if (f.lead && f.st !== 'down') tagAt(f, f.x, f.y, 24, TTM[f.sect].lead + ' · ' + TTM[f.sect].s, TTM[f.sect].col, 130); for (const V of TNV) tagAt(V, V.x, V.y, 40, V.n + ' · ' + TTM[V.own].s + (TNW.V === V ? ' ' + Math.round(V.p * 100) + '%' : ''), TTM[V.own].col, 220);
}
/* ---------- the stall of CHỢ HAI CÕI in the city (6zzza-giaothoa.js) ---------- */
function gtDraw(S) {
  if (dist2(S.x, S.y, cam.x, cam.y) > 700 * 700) return;
  if (!IM.gtCho) { const g = new Geo(), go = rgb01('#5b3625'), do_ = rgb01('#a3302a'), xanh = rgb01('#2c7f78'), v = rgb01('#e0b04a'); g.box(-7, 0, -13, 5, 8.5, 13, go); g.box(-8, 8.5, -14, 6, 9.6, 14, do_); for (const [x, z] of [[-7, -13], [-7, 13], [5, -13], [5, 13]]) g.box(x - 0.6, 0, z - 0.6, x + 0.6, 24, z + 0.6, do_);
    for (const s of [-1, 1]) { g.quad([-1, 30, -13], [-1, 30, 13], [-1 + s * 11, 23, 17], [-1 + s * 11, 23, -17], [s * 0.5, 0.86, 0], xanh); g.quad([-1, 29.6, -13], [-1, 29.6, 13], [-1 + s * 11, 22.6, 17], [-1 + s * 11, 22.6, -17], [-s * 0.5, -0.86, 0], shade(xanh, 0.6)); } g.box(-1.7, 29.4, -14.5, -0.3, 31, 14.5, v);
    for (let k = 0; k < 5; k++) { g.ico(-3 + k % 2 * 4, 11, -10 + k * 5, 1.5, [v, rgb01('#7fd0c0'), rgb01('#d8707a'), rgb01('#b9a0e8'), rgb01('#7fb59a')][k], 1); } for (const z of [-13, 13]) g.ico(6, 20, z, 2, rgb01('#e8543a'), 1.25); IM.gtCho = glInst(g, 2); }
  instPush(IM.gtCho, S.x, groundZ(S.x, S.y), S.y, S.a, 0, 0, 1, 1, 1, 1, 0.12); castP(S.look, S.x - Math.cos(S.a) * 13, S.y - Math.sin(S.a) * 13, S.a, 0, false, { act: 'cross' }); for (const s of [-1, 1]) qPush(QB.billA, S.x + Math.cos(S.a) * 6 - Math.sin(S.a) * 13 * s, 20, S.y + Math.sin(S.a) * 6 + Math.cos(S.a) * 13 * s, 16, ...atCell(AT.soft), 0, 1, 1, 0.45, 0.2, 0.4);
}
