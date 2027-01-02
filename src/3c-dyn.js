/* =========================================================
   3D renderer, part 3: vehicles, people, effects, markers
   ========================================================= */
const VM = {};

/* ---------- detailed body styles ----------
   extT: a side profile (convex, counter-clockwise in x/y) pushed out sideways; hw gives each
   corner its own half width, so cabins can lean in toward the roof. */
function extT(g, pts, hw, col) {
  const n = pts.length, H = i => (Array.isArray(hw) ? hw[i] : hw);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pts[i], b = pts[j], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1;
    g.quad([a[0], a[1], -H(i)], [b[0], b[1], -H(j)], [b[0], b[1], H(j)], [a[0], a[1], H(i)], [ey / l, -ex / l, 0], col);
  }
  for (let i = 1; i < n - 1; i++) {
    g.tri([pts[0][0], pts[0][1], H(0)], [pts[i][0], pts[i][1], H(i)], [pts[i + 1][0], pts[i + 1][1], H(i + 1)], col, [0, 0, 1]);
    g.tri([pts[0][0], pts[0][1], -H(0)], [pts[i][0], pts[i][1], -H(i)], [pts[i + 1][0], pts[i + 1][1], -H(i + 1)], col, [0, 0, -1]);
  }
}
// smooth body: cross-sections along X (the car's length), each a closed rounded shape: tucked
// under at the sill, fullest low on the side, leaning in (tumblehome) to a rounded shoulder and a
// slightly crowned top. st = [x, y0, y1, hw, r, tuck at the top, tuck at the bottom]; the ends are
// capped. Normals are smoothed across neighbouring sections, faces wound outward.
function bodyLoft(g, st, col, K) {
  K = K || 5;
  const ring = s => {
    const [x, y0, y1, hw, r0, tt = 0.06, tb = 0.1] = s, h = Math.max(0.02, y1 - y0), r = Math.max(0.05, Math.min(r0, h * 0.48, hw * 0.8));
    const zt = hw * (1 - tt), L = [[-hw * (1 - tb), y0], [-hw, y0 + 0.3 * h], [-zt, y1 - r]];
    for (let j = 1; j <= K; j++) { const t = Math.PI - j / K * Math.PI / 2; L.push([-zt + r + r * Math.cos(t), y1 - r + r * Math.sin(t)]); }
    const crown = Math.min(0.25, h * 0.05), pts = L.map(q => [x, q[1], q[0]]);
    pts.push([x, y1 + crown, 0]);
    for (let j = L.length - 1; j >= 0; j--) pts.push([x, L[j][1], -L[j][0]]);
    return { pts, c: [x, (y0 + y1) / 2, 0] };
  };
  const R = st.map(ring), n = R[0].pts.length, m = R.length, base = g.vc;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const N = [];
  g.grow(m * n + 2 * (n + 1), (m - 1) * n * 6 + 2 * n * 3);
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) {
    const p = R[i].pts[k], ta = sub(R[Math.min(m - 1, i + 1)].pts[k], R[Math.max(0, i - 1)].pts[k]), tr = sub(R[i].pts[(k + 1) % n], R[i].pts[(k + n - 1) % n]);
    let nn = cr(tr, ta); if (dot(nn, sub(p, R[i].c)) < 0) nn = nn.map(v => -v);
    const l = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn = nn.map(v => v / l); N.push(nn);
    g.v(p[0], p[1], p[2], nn, col);
  }
  const I = g.I, P3 = (i, k) => R[i].pts[k];
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, a = base + i * n + k, b = base + i * n + k2, c = a + n, d = b + n;
    const fn = cr(sub(P3(i, k2), P3(i, k)), sub(P3(i + 1, k), P3(i, k))), out = dot(fn, N[i * n + k]) > 0;
    if (out) { I[g.ic++] = a; I[g.ic++] = b; I[g.ic++] = c; I[g.ic++] = b; I[g.ic++] = d; I[g.ic++] = c; }
    else { I[g.ic++] = a; I[g.ic++] = c; I[g.ic++] = b; I[g.ic++] = b; I[g.ic++] = c; I[g.ic++] = d; }
  }
  for (const [i, sx] of [[0, -1], [m - 1, 1]]) {
    const c0 = g.vc, rc = R[i];
    g.v(rc.c[0], rc.c[1], 0, [sx, 0, 0], col);
    for (let k = 0; k < n; k++) g.v(rc.pts[k][0], rc.pts[k][1], rc.pts[k][2], [sx, 0, 0], col);
    for (let k = 0; k < n; k++) {
      const a = c0 + 1 + k, b = c0 + 1 + (k + 1) % n, fn = cr(sub(rc.pts[k], rc.c), sub(rc.pts[(k + 1) % n], rc.c));
      if (fn[0] * sx > 0) { I[g.ic++] = c0; I[g.ic++] = a; I[g.ic++] = b; } else { I[g.ic++] = c0; I[g.ic++] = b; I[g.ic++] = a; }
    }
  }
}
// a wheel seen from the side: dark tyre ring, a lighter rim set in a little, a dark hub cap and spokes
function wheel2(g, cx, cy, cz, r, w, seg, tire, rim) {
  const ri = r * 0.64, rc = r * 0.2, cap = [0.12, 0.12, 0.13];
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    // tread, then a rounded shoulder down to the sidewall on each side
    const e = w * 0.2, rs = r * 0.92, ca = Math.cos(am), sa = Math.sin(am);
    g.quad([cx + c0 * r, cy + s0 * r, cz - w / 2 + e], [cx + c1 * r, cy + s1 * r, cz - w / 2 + e], [cx + c1 * r, cy + s1 * r, cz + w / 2 - e], [cx + c0 * r, cy + s0 * r, cz + w / 2 - e], [ca, sa, 0], tire);
    for (const sd of [-1, 1]) {
      const z = cz + sd * w / 2, zi = cz + sd * (w / 2 - 0.25), n = [0, 0, sd], zt = cz + sd * (w / 2 - e);
      g.quad([cx + c0 * r, cy + s0 * r, zt], [cx + c1 * r, cy + s1 * r, zt], [cx + c1 * rs, cy + s1 * rs, z], [cx + c0 * rs, cy + s0 * rs, z], [ca * 0.7, sa * 0.7, sd * 0.7], tire);
      g.quad([cx + c0 * rs, cy + s0 * rs, z], [cx + c1 * rs, cy + s1 * rs, z], [cx + c1 * ri, cy + s1 * ri, z], [cx + c0 * ri, cy + s0 * ri, z], n, tire);
      g.quad([cx + c0 * ri, cy + s0 * ri, zi], [cx + c1 * ri, cy + s1 * ri, zi], [cx + c1 * rc, cy + s1 * rc, zi], [cx + c0 * rc, cy + s0 * rc, zi], n, k % 2 ? rim : [rim[0] * 0.55, rim[1] * 0.55, rim[2] * 0.57]);
      g.tri([cx, cy, zi], [cx + c0 * rc, cy + s0 * rc, zi], [cx + c1 * rc, cy + s1 * rc, zi], cap, n);
    }
  }
}
// car wheels are separate meshes (they spin, steer and stay on the road while the body moves
// on its springs): while WHL is a list the builders record each wheel there instead
let WHL = null;
function carWheel(T, cx, cy, cz, r, w, seg, tire, rim) { if (WHL) WHL.push({ x: cx, y: cy, z: cz, r, w }); else wheel2(T, cx, cy, cz, r, w, seg, tire, rim); }
// both sides of the car: f(s) with s = -1 (left) and +1 (right); box() wants z0 < z1
const zr = (s, a, b) => (s < 0 ? [-b, -a] : [a, b]);
function sideBox(g, s, x0, y0, x1, y1, za, zb, col) { const z = zr(s, za, zb); g.box(x0, y0, z[0], x1, y1, z[1], col); }
const W1 = [1, 1, 1];
// low mid-engine wedge: sharp nose, cab-forward glass, side intakes, louvres, wing, light bar
function buildSuperCar(C) {
  const hl = 23, hw = 11, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  extT(P, [[-hl, 2.2], [hl, 2.2], [hl + 0.4, 4.2], [hl - 3, 5.6], [6, 7.2], [-13, 8.3], [-hl, 8.1], [-hl - 0.4, 4.5]], [hw, hw, 10.4, 10.8, hw, hw, 10.4, 10.4], W1);
  extT(T, [[-17, 8.2], [8, 7.1], [-1, 11.4], [-11, 11.6]], [9.8, 9.8, 7.2, 7.2], C.glass);
  P.quad([-10.7, 11.62, -7.1], [-1.2, 11.42, -7.1], [-1.2, 11.42, 7.1], [-10.7, 11.62, 7.1], [0, 1, 0], W1);
  for (let i = 0; i < 4; i++) T.box(-20.5 + i * 1.8, 8.0, -5.5, -19.6 + i * 1.8, 8.75, 5.5, C.trim);
  for (const s of [-1, 1]) {
    sideBox(T, s, -12.5, 4.0, -5, 7.0, hw - 1.3, hw + 0.12, C.trim);          // side intake
    sideBox(T, s, -12, 4.6, -5.5, 6.4, hw + 0.1, hw + 0.2, [0.05, 0.05, 0.06]); // its dark mouth
    sideBox(P, s, 5.4, 7.4, 7.2, 8.8, hw - 0.2, hw + 1.5, W1);                  // mirror
    sideBox(LF, s, hl - 2.2, 4.4, hl + 0.35, 5.1, hw - 5.6, hw - 1.4, [1, 0.97, 0.88]);
    sideBox(T, s, -hl + 2, 8.0, -hl + 3, 10.4, 3.6, 4.6, C.trim);             // wing stand
    sideBox(T, s, -hl - 0.8, 2.5, -hl - 0.1, 3.6, 0.6, 2.2, C.hub);            // exhaust
    for (const x of [hl - 8, -hl + 8.5]) carWheel(T, x, 3.4, s * (hw - 1.6), 3.4, 3.2, 12, C.tire, C.hub);
  }
  T.box(hl - 3, 1.5, -hw + 0.6, hl + 0.9, 2.3, hw - 0.6, C.trim);            // splitter
  T.box(-hl - 0.5, 1.4, -hw + 3.2, -hl + 2, 3.2, hw - 3.2, C.trim);          // diffuser
  T.box(-hl + 0.2, 10.4, -hw + 1.2, -hl + 4.6, 11.0, hw - 1.2, C.trim);      // wing
  LR.box(-hl - 0.55, 6.3, -hw + 1.2, -hl - 0.1, 7.1, hw - 1.2, [0.92, 0.12, 0.14]);
  return { P, T, LF, LR };
}
// front-engine grand tourer: long bonnet, fastback roof, ducktail, four tailpipes
function buildGTCar(C) {
  const hl = 23, hw = 11, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  extT(P, [[-hl, 2.4], [hl, 2.4], [hl + 0.3, 5.4], [hl - 2.5, 6.9], [3, 7.8], [-15, 8.0], [-hl, 7.2], [-hl - 0.3, 4.4]], [hw, hw, 10.4, 10.8, hw, hw, 10.4, 10.4], W1);
  extT(T, [[-19, 7.9], [2, 7.7], [-6, 11.6], [-13, 11.4]], [9.6, 9.6, 7.4, 7.4], C.glass);
  P.quad([-12.6, 11.42, -7.3], [-6.3, 11.62, -7.3], [-6.3, 11.62, 7.3], [-12.6, 11.42, 7.3], [0, 1, 0], W1);
  P.box(6, 7.4, -3.2, 18, 8.25, 3.2, W1);                                    // bonnet bulge
  P.box(-hl, 7.0, -hw + 1, -hl + 2.2, 8.1, hw - 1, W1);                      // ducktail
  for (const s of [-1, 1]) {
    sideBox(P, s, 1.6, 7.6, 3.2, 9.0, hw - 0.2, hw + 1.5, W1);
    sideBox(LF, s, hl - 1.6, 4.8, hl + 0.45, 6.0, hw - 4.6, hw - 1.6, [1, 0.97, 0.88]);
    sideBox(LR, s, -hl - 0.45, 5.4, -hl - 0.05, 6.6, hw - 5, hw - 1.4, [0.92, 0.12, 0.14]);
    sideBox(T, s, 8, 5.2, 12, 6.0, hw - 0.1, hw + 0.15, C.hub);               // side vent strake
    sideBox(T, s, -hl - 0.8, 2.6, -hl - 0.1, 3.6, 1.2, 2.4, C.hub); sideBox(T, s, -hl - 0.8, 2.6, -hl - 0.1, 3.6, 3, 4.2, C.hub);
    for (const x of [hl - 8.5, -hl + 8]) carWheel(T, x, 3.4, s * (hw - 1.6), 3.4, 3.2, 12, C.tire, C.hub);
  }
  T.box(hl - 0.3, 3.2, -4.5, hl + 0.5, 5.0, 4.5, C.trim);                    // grille
  T.box(-hl - 0.4, 1.8, -hw + 2, -hl + 1.5, 3.0, hw - 2, C.trim);
  return { P, T, LF, LR };
}
// the scooter (rider sits at x = -1.5, lifted RIDE_Y onto the seat). One model for every bike:
// a premium big-wheel scooter, tall curved front apron with a centre spine and LED headlight,
// flat floor, a sweeping tail with a two-level seat, black wheels with a red pin stripe,
// red rear shocks, long rear hugger. Generic shapes only: no maker names or badges.
const RIDE_Y = 1.6;
// a profile (counter-clockwise in x/y) pushed out between z0 and z1
function extZ(g, pts, z0, z1, col) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pts[i], b = pts[j], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1;
    g.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [ey / l, -ex / l, 0], col);
  }
  for (let i = 1; i < n - 1; i++) { g.tri([...pts[0], z1], [...pts[i], z1], [...pts[i + 1], z1], col, [0, 0, 1]); g.tri([...pts[0], z0], [...pts[i], z0], [...pts[i + 1], z0], col, [0, 0, -1]); }
}
// a flat strip in the x/y plane at side z, from a list of points, w wide (for pin stripes, trims)
function stripeZ(g, pts, z, w, col) {
  const s = Math.sign(z) || 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
    g.quad([a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], [a[0] + nx, a[1] + ny, z], [0, 0, s], col);
  }
}
// scooter wheel: round-shouldered tyre, black rim with a red pin stripe, five split spokes, disc
function wheelSH(g, cx, cy, r, w, disc) {
  const tire = [0.07, 0.07, 0.075], rimC = [0.09, 0.09, 0.1], red = [0.75, 0.08, 0.1], hubC = [0.55, 0.56, 0.58], seg = 18;
  const ri = r * 0.7, rr = r * 0.63;
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), ca = Math.cos(am), sa = Math.sin(am);
    const e = w * 0.28, rs = r * 0.9;
    g.quad([cx + c0 * r, cy + s0 * r, -w / 2 + e], [cx + c1 * r, cy + s1 * r, -w / 2 + e], [cx + c1 * r, cy + s1 * r, w / 2 - e], [cx + c0 * r, cy + s0 * r, w / 2 - e], [ca, sa, 0], tire);
    for (const sd of [-1, 1]) {
      const z = sd * w / 2, zt = sd * (w / 2 - e), zr2 = sd * (w / 2 - 0.3), n = [0, 0, sd];
      g.quad([cx + c0 * r, cy + s0 * r, zt], [cx + c1 * r, cy + s1 * r, zt], [cx + c1 * rs, cy + s1 * rs, z], [cx + c0 * rs, cy + s0 * rs, z], [ca * 0.7, sa * 0.7, sd * 0.7], tire);
      g.quad([cx + c0 * rs, cy + s0 * rs, z], [cx + c1 * rs, cy + s1 * rs, z], [cx + c1 * ri, cy + s1 * ri, z], [cx + c0 * ri, cy + s0 * ri, z], n, tire);
      // rim lip with the red stripe, then the inside of the rim
      const rl = ri - 0.09;
      g.quad([cx + c0 * ri, cy + s0 * ri, z * 0.98], [cx + c1 * ri, cy + s1 * ri, z * 0.98], [cx + c1 * rl, cy + s1 * rl, z * 0.98], [cx + c0 * rl, cy + s0 * rl, z * 0.98], n, red);
      g.quad([cx + c0 * rl, cy + s0 * rl, zr2], [cx + c1 * rl, cy + s1 * rl, zr2], [cx + c1 * rr, cy + s1 * rr, zr2], [cx + c0 * rr, cy + s0 * rr, zr2], n, rimC);
    }
    g.quad([cx + c0 * rr, cy + s0 * rr, -w / 2 + 0.3], [cx + c1 * rr, cy + s1 * rr, -w / 2 + 0.3], [cx + c1 * rr, cy + s1 * rr, w / 2 - 0.3], [cx + c0 * rr, cy + s0 * rr, w / 2 - 0.3], [-ca, -sa, 0], rimC);
  }
  // five split spokes from the hub to the rim
  const hz = w / 2 - 0.5, sp = (a, off) => {
    const c = Math.cos(a), s = Math.sin(a), pc = -s, ps = c, h0 = r * 0.16, wd = 0.17;
    const A = [cx + c * h0 + pc * off * 0.4, cy + s * h0 + ps * off * 0.4], B = [cx + c * rr + pc * off, cy + s * rr + ps * off];
    for (const sd of [-1, 1]) g.quad([A[0] - pc * wd, A[1] - ps * wd, sd * hz], [B[0] - pc * wd, B[1] - ps * wd, sd * hz], [B[0] + pc * wd, B[1] + ps * wd, sd * hz], [A[0] + pc * wd, A[1] + ps * wd, sd * hz], [0, 0, sd], rimC);
    g.quad([A[0] - pc * wd, A[1] - ps * wd, -hz], [B[0] - pc * wd, B[1] - ps * wd, -hz], [B[0] - pc * wd, B[1] - ps * wd, hz], [A[0] - pc * wd, A[1] - ps * wd, hz], [-pc, -ps, 0], rimC);
    g.quad([A[0] + pc * wd, A[1] + ps * wd, -hz], [B[0] + pc * wd, B[1] + ps * wd, -hz], [B[0] + pc * wd, B[1] + ps * wd, hz], [A[0] + pc * wd, A[1] + ps * wd, hz], [pc, ps, 0], rimC);
  };
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; sp(a, -0.32); sp(a, 0.32); }
  tube(g, [cx, cy, -hz - 0.25], [cx, cy, hz + 0.25], r * 0.17, r * 0.17, 10, hubC);
  if (disc) {   // brake disc and caliper on the left side
    const dz = -hz - 0.35, dr = r * 0.58;
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      g.quad([cx + Math.cos(a0) * dr, cy + Math.sin(a0) * dr, dz], [cx + Math.cos(a1) * dr, cy + Math.sin(a1) * dr, dz], [cx + Math.cos(a1) * r * 0.3, cy + Math.sin(a1) * r * 0.3, dz], [cx + Math.cos(a0) * r * 0.3, cy + Math.sin(a0) * r * 0.3, dz], [0, 0, -1], k % 3 ? [0.7, 0.71, 0.73] : [0.45, 0.46, 0.48]);
    }
    const ca = disc > 0 ? 2.2 : 0.5;    // caliper angle: behind the fork at the front, low at the back
    const px = cx + Math.cos(ca) * dr * 0.86, py = cy + Math.sin(ca) * dr * 0.86;
    g.box(px - 0.65, py - 0.75, dz - 0.75, px + 0.65, py + 0.75, dz - 0.05, [0.78, 0.1, 0.12]);
  }
}
function buildScooterSH(C) {
  const P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const black = [0.06, 0.06, 0.065], dark = [0.12, 0.12, 0.13], seat = [0.07, 0.07, 0.075], silver = [0.68, 0.7, 0.72], chrome = [0.85, 0.87, 0.9], red = [0.78, 0.1, 0.12];
  const FX = 8.8, RX = -7.8, R = 3.3, head = [1, 0.97, 0.9], led = [0.9, 0.95, 1];
  // front apron: smooth sections from the leg shield (rear) to the nose; tall, slim and curved
  bodyLoft(P, [[3.3, 4.6, 11.0, 2.4, 0.9, 0.12, 0.3], [4.3, 4.4, 12.0, 3.0, 1.2, 0.16, 0.2], [5.6, 5.0, 12.5, 3.2, 1.4, 0.2, 0.15], [6.8, 6.3, 12.2, 3.05, 1.4, 0.22, 0.12], [7.9, 7.1, 11.3, 2.7, 1.3, 0.24, 0.15], [8.9, 7.6, 10.0, 2.1, 1.0, 0.2, 0.2], [9.7, 7.9, 8.8, 1.2, 0.4, 0.1, 0.1]], W1, 5);
  // black centre spine down the front with two red pin stripes, LED headlight, side position lights
  bodyLoft(T, [[7.0, 7.6, 12.05, 0.75, 0.3, 0.05, 0.1], [8.0, 7.6, 11.1, 0.62, 0.25, 0.05, 0.1], [9.05, 7.9, 9.85, 0.45, 0.2, 0.05, 0.1], [9.8, 8.0, 8.75, 0.3, 0.12, 0.05, 0.1]], black, 3);
  for (const s of [-1, 1]) stripeZ(T, [[6.8, 12.15], [7.9, 11.2], [8.9, 9.95], [9.6, 8.85]], s * 0.82, 0.12, red);
  for (const s of [-1, 1]) {
    const z0 = s * 0.95, z1 = s * 2.55;
    LF.quad([7.15, 11.8, z0], [6.95, 12.0, z1], [7.6, 11.25, z1 * 0.97], [7.8, 11.0, z0], [0.75, 0.66, s * 0.1], head);           // twin headlight
    stripeZ(LF, [[8.0, 10.85], [8.7, 9.95], [9.15, 9.1]], s * 1.9, 0.22, led);                                                       // DRL
    sideBox(T, s, 7.2, 9.0, 8.0, 9.5, 2.72, 2.82, [1, 0.6, 0.1]);                                                                         // amber reflector
  }
  // handlebar cover with the instrument panel, handlebar, grips, mirrors on tall stalks
  bodyLoft(P, [[2.9, 12.0, 12.9, 1.7, 0.4, 0.1, 0.1], [3.7, 11.7, 13.7, 2.6, 0.7, 0.15, 0.1], [5.0, 11.6, 13.6, 2.7, 0.7, 0.15, 0.1], [6.1, 11.7, 12.9, 2.2, 0.5, 0.1, 0.1], [6.7, 11.9, 12.4, 1.3, 0.2, 0.1, 0.1]], W1, 3);
  T.quad([3.1, 13.55, -1.6], [3.1, 13.55, 1.6], [4.2, 13.85, 1.6], [4.2, 13.85, -1.6], [-0.3, 1, 0], dark);                       // dash
  LF.quad([5.2, 13.62, -0.6], [5.2, 13.62, 0.6], [6.0, 13.1, 0.6], [6.0, 13.1, -0.6], [0.5, 1, 0], head);                           // top light strip
  tube(T, [4.3, 13.3, -5.3], [4.3, 13.3, 5.3], 0.28, 0.28, 6, dark);
  for (const s of [-1, 1]) {
    tube(T, [4.3, 13.3, s * 4.0], [4.3, 13.3, s * 5.6], 0.42, 0.42, 7, black);                                                         // grip
    tube(T, [4.6, 13.6, s * 2.9], [4.0, 13.4, s * 4.0], 0.2, 0.2, 5, chrome);                                                          // lever
    tube(T, [4.3, 13.5, s * 3.4], [4.0, 15.9, s * 4.3], 0.15, 0.13, 5, black);                                                         // mirror stalk
    blob(T, 3.95, 16.35, s * 4.65, 0.26, 0.62, 0.95, 8, 4, black);                                                                       // mirror
    T.quad([3.67, 15.9, s * 3.95], [3.67, 15.9, s * 5.35], [3.67, 16.8, s * 5.35], [3.67, 16.8, s * 3.95], [-1, 0, 0], [0.55, 0.6, 0.66]);  // glass
  }
  // front fender hugging the wheel, forks, wheels
  for (let k = 0; k < 8; k++) {
    const a0 = 0.35 + k / 8 * 1.75, a1 = 0.35 + (k + 1) / 8 * 1.75, ro = R + 0.6, hw = 1.2;
    const p = a => [FX + Math.cos(a) * ro, R + Math.sin(a) * ro];
    const A = p(a0), B = p(a1), am = (a0 + a1) / 2;
    P.quad([A[0], A[1], -hw], [B[0], B[1], -hw], [B[0], B[1], hw], [A[0], A[1], hw], [Math.cos(am), Math.sin(am), 0], W1);
    for (const s of [-1, 1]) P.quad([A[0], A[1], s * hw], [B[0], B[1], s * hw], [FX + Math.cos(a1) * (ro - 0.5), R + Math.sin(a1) * (ro - 0.5), s * hw], [FX + Math.cos(a0) * (ro - 0.5), R + Math.sin(a0) * (ro - 0.5), s * hw], [0, 0, s], W1);
  }
  for (const s of [-1, 1]) { tube(T, [FX, R, s * 1.35], [FX - 1.45, R + 3.4, s * 1.35], 0.5, 0.55, 7, black); tube(T, [FX, R, s * 1.35], [FX - 0.3, R + 0.7, s * 1.35], 0.62, 0.62, 7, dark); }
  wheelSH(T, FX, R, R, 2.0, 1); 
  // floorboard: flat black mat, the body-colour sill under it, black underside
  T.box(-1.6, 4.45, -2.9, 3.6, 4.65, 2.9, dark);
  for (const s of [-1, 1]) { sideBox(T, s, -2.2, 3.1, 3.8, 4.55, 2.6, 3.0, black); stripeZ(T, [[-2.0, 3.05], [3.7, 3.05]], s * 3.08, 0.25, silver); }
  T.box(-2.4, 2.2, -2.4, 3.4, 3.1, 2.4, black);
  // tail: a sweeping body that lifts away from the engine toward the back, black lower skirt
  bodyLoft(P, [[-1.9, 4.6, 8.3, 2.7, 1.0, 0.1, 0.25], [-3.2, 5.0, 8.8, 3.25, 1.2, 0.12, 0.2], [-5.4, 6.1, 9.1, 3.45, 1.3, 0.14, 0.15], [-7.8, 7.15, 9.35, 3.25, 1.2, 0.15, 0.15], [-10.2, 7.8, 9.6, 2.7, 0.9, 0.15, 0.15], [-11.9, 8.25, 9.75, 1.9, 0.6, 0.15, 0.15], [-12.9, 8.6, 9.6, 1.0, 0.3, 0.1, 0.1]], W1, 4);
  bodyLoft(T, [[-1.4, 3.0, 5.0, 2.5, 0.6, 0.05, 0.2], [-3.0, 3.4, 5.6, 2.9, 0.7, 0.05, 0.2], [-5.0, 4.6, 6.4, 2.9, 0.7, 0.05, 0.2], [-6.2, 5.6, 6.8, 2.6, 0.5, 0.05, 0.2]], black, 3);
  for (const s of [-1, 1]) {
    stripeZ(T, [[-3.4, 7.3], [-6.4, 8.15], [-9.4, 8.75], [-11.6, 9.15]], s * 3.3, 0.16, chrome);                                         // chrome side line
    LR.quad([-12.95, 8.75, s * 0.3], [-12.6, 8.65, s * 1.6], [-12.4, 9.45, s * 1.6], [-12.85, 9.5, s * 0.3], [-0.9, 0, s * 0.3], [0.92, 0.12, 0.14]);
    sideBox(LR, s, -12.2, 8.5, -11.2, 8.8, 1.55, 2.25, [1, 0.55, 0.08]);                                                                 // rear indicator
  }
  // two-level seat with a red stitch line, passenger grab rack behind it
  bodyLoft(T, [[0.6, 8.25, 8.9, 1.3, 0.35, 0.2, 0.05], [-0.4, 8.3, 9.55, 2.5, 0.7, 0.25, 0.05], [-2.6, 8.55, 9.45, 2.95, 0.8, 0.25, 0.05], [-5.0, 8.85, 9.75, 2.9, 0.8, 0.25, 0.05], [-6.4, 9.0, 10.35, 2.7, 0.8, 0.25, 0.05], [-9.2, 9.2, 10.5, 2.4, 0.8, 0.25, 0.05], [-10.9, 9.35, 10.3, 1.7, 0.5, 0.2, 0.05]], seat, 4);
  for (const s of [-1, 1]) stripeZ(T, [[-0.3, 9.1], [-2.6, 9.05], [-5.0, 9.35], [-6.4, 9.85], [-9.4, 10.0]], s * 2.62, 0.08, [0.55, 0.08, 0.1]);
  for (const s of [-1, 1]) tube(T, [-8.6, 10.0, s * 2.3], [-12.7, 10.25, s * 1.5], 0.3, 0.28, 6, black);
  tube(T, [-12.9, 10.25, -1.7], [-12.9, 10.25, 1.7], 0.32, 0.32, 6, black);
  // long rear hugger with the number plate
  extZ(T, [[-11.3, 8.3], [-12.9, 5.0], [-13.4, 5.15], [-12.3, 8.6]], -1.3, 1.3, black);
  T.quad([-13.05, 5.6, -1.35], [-13.05, 5.6, 1.35], [-12.45, 7.0, 1.35], [-12.45, 7.0, -1.35], [-0.92, 0.4, 0], [0.92, 0.92, 0.88]);
  // engine, belt case on the left, muffler on the right, red twin shocks, rear wheel
  T.box(-4.6, 2.0, -2.2, -0.6, 5.6, 2.2, dark);
  extZ(T, [[-0.8, 2.4], [-1.0, 5.4], [-3.4, 6.0], [-8.2, 4.9], [-9.0, 3.9], [-8.4, 2.6]], -3.3, -1.6, black);
  extZ(T, [[-4.0, 3.6], [-4.2, 4.9], [-6.4, 4.7], [-6.3, 3.6]], -3.4, -3.32, silver);
  tube(T, [-1.0, 2.6, 1.8], [-4.4, 3.4, 2.8], 0.5, 0.5, 7, dark);
  tube(T, [-4.2, 3.6, 2.9], [-10.6, 4.6, 2.9], 1.0, 0.85, 10, black);
  extZ(T, [[-5.2, 4.0], [-9.2, 4.4], [-9.2, 5.25], [-5.4, 4.95]], 3.83, 3.92, silver);                                                   // heat shield
  tube(T, [-10.6, 4.6, 2.9], [-11.0, 4.7, 2.9], 0.85, 0.55, 10, dark);
  for (const s of [-1, 1]) {
    const a = [RX + 0.3, R + 0.9, s * 2.3], b = [RX - 1.8, 8.2, s * 2.3];
    tube(T, a, b, 0.3, 0.3, 6, chrome);
    for (let k = 0; k < 7; k++) { const t0 = 0.22 + k * 0.1, t1 = t0 + 0.05, L = (t, i) => a[i] + (b[i] - a[i]) * t; tube(T, [L(t0, 0), L(t0, 1), a[2]], [L(t1, 0), L(t1, 1), a[2]], 0.62, 0.62, 8, red); }
  }
  wheelSH(T, RX, R, R, 2.5, -1);
  return { P, T, LF, LR };
}
/* ---------- everyday cars, minibus and bus ---------- */
// dark wheel well and a plastic arch around it, on both sides (the wheel sits just outside it)
function wheelArch(P, T, x, r, hw, col) {
  const seg = 9, dark = [0.05, 0.05, 0.06];
  for (const s of [-1, 1]) {
    const z = s * (hw + 0.04), zo = s * (hw + 0.14), n = [0, 0, s];
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * Math.PI, a1 = (k + 1) / seg * Math.PI, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), R0 = r + 0.35, R1 = r + 1.15;
      P.tri([x, r, z], [x + c0 * R0, r + s0 * R0, z], [x + c1 * R0, r + s1 * R0, z], dark, n);
      T.quad([x + c0 * R0, r + s0 * R0, zo], [x + c1 * R0, r + s1 * R0, zo], [x + c1 * R1, r + s1 * R1, zo], [x + c0 * R1, r + s0 * R1, zo], n, col);
    }
  }
}
// sedan, taxi, police car, hatchback and SUV share one recipe with different profiles
function buildCar(C, d, kind) {
  const L = d.L, hl = L / 2, hw = d.W / 2, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const suv = kind === 'suv', hatch = kind === 'hatch', yb = suv ? 3.6 : 2.8, wr = suv ? 4.0 : 3.4, wx = hl - L * 0.2;
  const head = [1, 0.97, 0.88], tail = [0.92, 0.12, 0.14], plate = [0.95, 0.95, 0.9], chrome = [0.75, 0.77, 0.8];
  // body: smooth sections from the rear bumper to the nose (bodyLoft): [x, sill, top, half width, corner radius]
  const body = suv ? [[-hl - 0.35, yb + 0.4, yb + 5.6, hw - 1.0, 1.3], [-hl + 0.5, yb, yb + 6.75, hw - 0.3, 1.3], [-hl + 2, yb, yb + 6.85, hw, 1.2], [0, yb, yb + 6.7, hw, 1.2], [hl * 0.4, yb, yb + 6.5, hw, 1.3], [hl - 3, yb, yb + 6.0, hw - 0.1, 1.5], [hl - 1.0, yb, yb + 5.5, hw - 0.4, 1.6], [hl + 0.3, yb + 0.3, yb + 3.8, hw - 0.9, 1.4], [hl + 0.65, yb + 0.9, yb + 3.1, hw - 1.7, 0.9]]
    : hatch ? [[-hl - 0.35, yb + 0.5, yb + 4.3, hw - 1.0, 1.4], [-hl + 0.4, yb, yb + 6.0, hw - 0.4, 1.5], [-hl + 1.6, yb, yb + 6.2, hw - 0.1, 1.4], [0, yb, yb + 6.0, hw, 1.4], [hl * 0.32, yb, yb + 5.75, hw, 1.5], [hl - 4, yb, yb + 5.0, hw - 0.15, 1.7], [hl - 1.4, yb, yb + 4.3, hw - 0.5, 1.9], [hl + 0.1, yb + 0.3, yb + 3.3, hw - 1.1, 1.6], [hl + 0.55, yb + 0.8, yb + 2.5, hw - 1.8, 1.0]]
    : [[-hl - 0.4, yb + 0.6, yb + 3.4, hw - 1.2, 1.4], [-hl + 0.3, yb, yb + 5.3, hw - 0.45, 1.6], [-hl + 1.6, yb, yb + 5.9, hw - 0.2, 1.5], [-hl * 0.58, yb, yb + 6.15, hw, 1.4], [0, yb, yb + 6.05, hw, 1.4], [hl * 0.38, yb, yb + 5.9, hw, 1.5], [hl - 4.5, yb, yb + 5.2, hw - 0.15, 1.7], [hl - 1.4, yb, yb + 4.5, hw - 0.5, 1.9], [hl + 0.1, yb + 0.3, yb + 3.4, hw - 1.1, 1.6], [hl + 0.55, yb + 0.8, yb + 2.6, hw - 1.8, 1.0]];
  bodyLoft(P, body, W1);
  // glasshouse: rear foot, front foot, front top, rear top; the glass leans inward toward the roof
  const g = suv ? [[-hl + 0.8, yb + 6.7], [hl * 0.4, yb + 6.5], [hl * 0.06, yb + 12.4], [-hl + 1.6, yb + 12.5]]
    : hatch ? [[-hl + 0.6, yb + 6.1], [hl * 0.32, yb + 5.7], [-hl * 0.02, yb + 10.6], [-hl + 2.0, yb + 10.7]]
    : [[-hl * 0.58, yb + 6.1], [hl * 0.38, yb + 5.9], [hl * 0.02, yb + 10.8], [-hl * 0.34, yb + 10.9]];
  const gw = [hw - 0.75, hw - 0.75, hw - 2.4, hw - 2.4], gy = Math.max(g[2][1], g[3][1]), lean = 1 - gw[2] / gw[0];
  bodyLoft(T, [[g[0][0], g[0][1] - 0.3, g[0][1] + 0.05, gw[0], 0.2, 0.1, 0], [g[3][0], g[0][1] - 0.3, gy, gw[0], 1.0, lean, 0], [g[2][0], g[1][1] - 0.3, gy, gw[0], 1.0, lean, 0], [g[1][0], g[1][1] - 0.3, g[1][1] + 0.05, gw[0], 0.2, 0.1, 0]], C.glass);
  // roof panel in body colour over the top of the glass
  bodyLoft(P, [[g[3][0] - 0.1, gy - 0.35, gy + 0.1, gw[2] - 0.5, 0.3, 0.04, 0], [g[3][0] + 0.7, gy - 0.4, gy + 0.4, gw[2] - 0.3, 0.4, 0.06, 0], [g[2][0] - 0.7, gy - 0.4, gy + 0.4, gw[2] - 0.3, 0.4, 0.06, 0], [g[2][0] + 0.1, gy - 0.35, gy + 0.1, gw[2] - 0.5, 0.3, 0.04, 0]], W1);
  // pillars in body colour, the belt line and window frames in black
  for (const s of [-1, 1]) {
    const zf = s * (gw[0] + 0.02), zt = s * (gw[2] + 0.02), mx = (g[1][0] + g[0][0]) / 2 - (suv || hatch ? 1 : 2);
    tube(P, [g[1][0], g[1][1], zf], [g[2][0], g[2][1], zt], 0.4, 0.35, 5, W1);                          // A
    tube(P, [mx, g[0][1] + 0.1, zf], [mx - 0.8, gy, zt], 0.4, 0.35, 5, W1);                              // B
    tube(P, [g[0][0], g[0][1], zf], [g[3][0], g[3][1], zt], 0.75, 0.55, 5, W1);                          // C
    sideBox(T, s, g[0][0], g[0][1] - 0.25, g[1][0], g[0][1] + 0.15, hw - 0.6, hw - 0.3, [0.08, 0.08, 0.09]);
    // doors: seams, handles; mirrors; side skirt
    for (const x of [g[1][0] - 0.6, mx, suv || hatch ? -hl + 6 : -hl * 0.5]) sideBox(T, s, x - 0.12, yb + 0.8, x + 0.12, g[0][1] - 0.4, hw - 0.36, hw - 0.18, [0.1, 0.1, 0.11]);
    for (const x of [mx + 4.5, mx - 3.5]) sideBox(T, s, x - 1.6, g[0][1] - 1.6, x, g[0][1] - 1.1, hw - 0.4, hw - 0.12, chrome);
    sideBox(P, s, g[1][0] - 2.2, g[1][1] + 0.2, g[1][0] - 0.3, g[1][1] + 1.8, hw - 0.5, hw + 1.3, W1);
    sideBox(T, s, g[1][0] - 1.9, g[1][1] + 0.35, g[1][0] - 0.35, g[1][1] + 1.65, hw + 1.3, hw + 1.36, [0.55, 0.6, 0.66]);
    sideBox(T, s, -hl + 5, yb - 0.1, hl - 5, yb + 0.9, hw - 0.2, hw + 0.08, suv ? [0.12, 0.12, 0.13] : C.trim);
    // lights: headlight with a running-light strip, tail light wrapping round the corner
    sideBox(LF, s, hl - 1.9, yb + 2.7, hl + 0.2, yb + 3.55, hw - 5.0, hw - 1.4, head);
    sideBox(LF, s, hl - 0.9, yb + 2.45, hl + 0.25, yb + 2.7, hw - 5.2, hw - 1.6, [0.9, 0.95, 1]);
    sideBox(LR, s, -hl - 0.36, yb + 3.8, -hl + 0.5, yb + 5.2, hw - 4.8, hw - 0.7, tail);
    sideBox(LR, s, -hl + 0.3, yb + 3.8, -hl + 2.4, yb + 5.2, hw - 0.42, hw + 0.05, tail);
    sideBox(T, s, -hl - 0.4, yb + 2.4, -hl + 0.3, yb + 3.2, hw - 3.6, hw - 1.4, [0.95, 0.95, 0.95]);   // reversing light
  }
  for (const x of [wx, -wx]) { wheelArch(P, T, x, wr, hw, suv ? [0.12, 0.12, 0.13] : C.trim); for (const s of [-1, 1]) carWheel(T, x, wr, s * (hw - 1.2), wr, 3, 12, C.tire, C.hub); }
  // grille, bumpers, number plates
  T.box(hl - 0.1, yb + 1.5, -hw + 5.4, hl + 0.62, yb + 2.6, hw - 5.4, [0.08, 0.08, 0.09]);
  for (let k = 0; k < 2; k++) T.box(hl + 0.6, yb + 1.75 + k * 0.5, -hw + 5.6, hl + 0.68, yb + 1.95 + k * 0.5, hw - 5.6, chrome);
  bodyLoft(T, [[hl - 1.4, yb - 0.5, yb + 1.1, hw - 0.3, 0.5, 0.05, 0.1], [hl + 0.2, yb - 0.5, yb + 1.15, hw - 0.7, 0.55, 0.05, 0.1], [hl + 0.75, yb - 0.3, yb + 1.0, hw - 1.6, 0.4, 0.05, 0.1]], C.trim, 3);   // bumpers
  bodyLoft(T, [[-hl - 0.75, yb - 0.3, yb + 1.0, hw - 1.6, 0.4, 0.05, 0.1], [-hl - 0.2, yb - 0.5, yb + 1.15, hw - 0.7, 0.55, 0.05, 0.1], [-hl + 1.4, yb - 0.5, yb + 1.1, hw - 0.3, 0.5, 0.05, 0.1]], C.trim, 3);
  T.box(hl + 0.65, yb + 0.1, -2.6, hl + 0.8, yb + 1.0, 2.6, plate); T.box(-hl - 0.8, yb + 1.2, -2.6, -hl - 0.6, yb + 2.6, 2.6, plate);
  if (hatch) bodyLoft(P, [[g[3][0] - 1.3, gy - 0.1, gy + 0.55, hw - 3.2, 0.3, 0.05, 0.05], [g[3][0] + 0.2, gy, gy + 0.75, hw - 3.0, 0.35, 0.05, 0.05], [g[3][0] + 1.6, gy, gy + 0.45, hw - 3.2, 0.2, 0.05, 0.05]], W1, 3);   // roof spoiler
  if (suv) for (const s of [-1, 1]) sideBox(T, s, g[3][0] + 1, gy + 0.55, g[2][0] - 1.5, gy + 1.2, hw - 3.4, hw - 2.8, chrome);   // roof rails
  if (kind === 'taxi') { T.box(-1.5, gy + 0.5, -3.2, 3.5, gy + 3, 3.2, rgb01('#ffe14d')); T.box(-1.2, gy + 0.9, -3.25, 3.2, gy + 2.2, 3.25, [0.1, 0.1, 0.1]); }
  if (kind === 'police') {
    for (const s of [-1, 1]) sideBox(T, s, -hl + 4, yb + 2.6, hl - 4, yb + 4.0, hw - 0.3, hw + 0.06, rgb01('#1f3c88'));
    T.box(-3.2, gy + 0.5, -7.2, 3.2, gy + 1.1, 7.2, C.trim);
  }
  return { P, T, LF, LR, roof: gy + 0.55 };
}
/* 16-seat van (only the gangs and the army drive these, painted in their colours): a hollow cabin
   behind see-through glass (G, drawn blended after the solid things) with 16 seats in VAN_SEATS
   (row 1: driver on the left + 2; three rows of 3; a back bench of 4), so the people riding in it
   show through the windows. Sliding door on the right (VAN_DOOR), hinged front doors. */
const VAN_SEATS = (() => {
  const hl = VDEF.van.L / 2, out = [];
  for (const z of [-6.8, 0, 6.8]) out.push([hl - 18, z]);
  for (const x of [hl - 26.5, hl - 35, hl - 43.5]) for (const z of [-7, 0, 7]) out.push([x, z]);
  for (const z of [-8.4, -2.8, 2.8, 8.4]) out.push([hl - 52, z]);
  return out;
})();
// a 2D outline (x, y; counter-clockwise) pushed out between z0 and z1
function prismZ(g, pts, z0, z1, col) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pts[i], b = pts[j], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1;
    g.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [ey / l, -ex / l, 0], col);
  }
  for (let i = 1; i < n - 1; i++) {
    g.tri([pts[0][0], pts[0][1], z1], [pts[i][0], pts[i][1], z1], [pts[i + 1][0], pts[i + 1][1], z1], col, [0, 0, 1]);
    g.tri([pts[0][0], pts[0][1], z0], [pts[i][0], pts[i][1], z0], [pts[i + 1][0], pts[i + 1][1], z0], col, [0, 0, -1]);
  }
}
function buildMinibus(C, d) {
  // the shape of the high-roof 16-seat van in the user's photo (no maker's name or badge): a sloping
  // nose with swept-back LED lamps and a black grille with two chrome bars, a big raked windscreen,
  // a tall rounded roof, a blacked-out band of side windows, a black rubbing strip and bumpers, big
  // mirrors, a step under the sliding door, twin rear doors and tall tail lamps
  const hl = d.L / 2, hw = d.W / 2, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), G = new Geo(), dark = [0.08, 0.08, 0.09];
  const BELT = 13.4, WIN0 = 14.2, WIN1 = 22.6, TOP = 26.4, th = 0.7, lining = [0.3, 0.31, 0.33], seat = [0.15, 0.16, 0.19], floor = [0.2, 0.2, 0.22];
  const chrome = [0.78, 0.8, 0.83], black = [0.05, 0.05, 0.06], FA = hl - 9, RA = -hl + 10.5, BP = 7.6, BQ = 9.0, NOSE = hl - 12;
  const wsx = y => hl - 10.2 - (y - BELT) * 0.63;   // the windscreen / A pillar line
  // nose: bonnet sloping up to the windscreen, a little narrower at the front
  extT(P, [[NOSE, 3], [hl - 0.4, 3], [hl + 0.4, 5.4], [hl + 0.4, 7.4], [hl + 0.05, 10.2], [hl - 1.4, 11.1], [hl - 6, 12.6], [hl - 10.2, BELT], [NOSE, BELT]],
    [hw, hw - 0.5, hw - 0.6, hw - 0.7, hw - 0.9, hw - 0.8, hw - 0.4, hw - 0.2, hw], W1);
  T.box(hl - 14.6, BELT - 1, -hw + th, hl - 10.4, BELT + 0.7, hw - th, dark);              // dashboard
  for (const s of [-1, 1]) {
    const zo = s * hw, zi = s * (hw - th), z0 = Math.min(zo, zi), z1 = Math.max(zo, zi), zg = s * (hw - 0.25), n = [0, 0, s];
    // thin walls round the cabin (hollow, so the riders show through the glass)
    prismZ(P, [[-hl, 3], [NOSE, 3], [NOSE, BELT], [-hl, BELT]], z0, z1, W1);
    sideBox(P, s, -hl, BELT, BQ, WIN0, hw - th, hw, W1);                                      // body colour under the windows
    sideBox(T, s, -hl + 0.6, 5.2, NOSE, BELT - 0.2, hw - th - 0.1, hw - th, lining);         // inner lining
    // the window band is blacked out: dark pillars between the panes, the B pillar, the A pillar
    for (const [x0, x1] of [[-hl - 0.2, -hl + 1.6], [-16.2, -15.2], [-4.4, -3.4], [BP, BQ]]) sideBox(T, s, x0, x0 === BP ? BELT : WIN0, x1, WIN1, hw - th, hw + 0.02, black);
    prismZ(T, [[hl - 10.5, BELT], [hl - 9.6, BELT], [wsx(24.2) + 0.7, 24.2], [wsx(24.2) - 0.2, 24.2]], z0, z1 + (s > 0 ? 0.02 : 0), black);
    sideBox(T, s, BQ, WIN1 - 0.3, wsx(WIN1) + 0.3, 23.6, hw - th, hw + 0.02, black);
    // glass: three side panes, the front door window (its front edge follows the A pillar)
    for (const [x0, x1] of [[-hl + 1.6, -16.2], [-15.2, -4.4], [-3.4, BP]]) G.quad([x0, WIN0, zg], [x1, WIN0, zg], [x1, WIN1, zg], [x0, WIN1, zg], n, C.glass);
    G.quad([BQ, BELT + 0.2, zg], [hl - 10.7, BELT + 0.2, zg], [wsx(WIN1 - 0.2) - 0.3, WIN1 - 0.2, zg], [BQ, WIN1 - 0.2, zg], n, C.glass);
    // black rubbing strip and sills, wheel arches with black flares, wells inside the cabin
    sideBox(T, s, -hl + 0.8, 5.6, hl - 3.2, 7.4, hw - 0.1, hw + 0.24, black);
    sideBox(T, s, -hl + 0.8, 3, hl - 3.2, 3.9, hw - 0.1, hw + 0.16, black);
    sideBox(T, s, RA - 4.6, 5.2, RA + 4.6, 8, hw - 4.4, hw - th, dark);
    // mirrors on arms, door handles
    sideBox(T, s, hl - 12.2, 15.6, hl - 11.2, 16.2, hw - 0.4, hw + 1.6, black);
    sideBox(T, s, hl - 12.6, 14.6, hl - 11.4, 20.4, hw + 1.4, hw + 2.6, black);
    sideBox(T, s, hl - 14.2, 11.4, hl - 12.6, 11.9, hw, hw + 0.2, black);
    // lamps: LED headlamps swept back along the bonnet edge with a light strip, fog lamps, tall tail lamps
    sideBox(LF, s, hl - 1.6, 8.6, hl + 0.28, 10.2, hw - 5.4, hw - 1.1, [1, 0.97, 0.88]);
    sideBox(LF, s, hl - 4.2, 10.6, hl - 1.2, 11.3, hw - 2.2, hw - 0.9, [1, 0.97, 0.88]);
    sideBox(LF, s, hl + 0.2, 8.4, hl + 0.36, 8.8, hw - 5.2, hw - 1.4, [0.95, 0.98, 1]);
    sideBox(LF, s, hl + 0.7, 3.9, hl + 0.95, 4.7, hw - 3.8, hw - 1.6, [1, 0.97, 0.88]);
    sideBox(LR, s, -hl - 0.45, 9.5, -hl + 0.2, 20, hw - 1.7, hw - 0.1, [0.92, 0.12, 0.14]);
    sideBox(T, s, -hl - 0.5, 9.5, -hl + 0.2, 10.6, hw - 1.7, hw - 0.1, [0.95, 0.6, 0.2]);
  }
  // the tall roof with rounded edges, dipping toward the top of the windscreen
  bodyLoft(P, [[-hl - 0.1, WIN1, TOP - 0.8, hw, 1.8, 0.04, 0], [-hl + 1.4, WIN1, TOP, hw, 2.4, 0.05, 0], [hl - 20, WIN1, TOP, hw, 2.4, 0.05, 0],
    [hl - 18, 23.0, TOP - 0.6, hw - 0.2, 2.0, 0.05, 0], [hl - 16.8, 23.6, 24.9, hw - 0.4, 0.8, 0.05, 0]], W1);
  T.box(-hl + 0.6, WIN1 - 0.4, -hw + th, hl - 16, WIN1, hw - th, [0.62, 0.62, 0.6]);      // headliner
  // back: twin doors with two windows, a centre seam, the bumper and the plate
  P.box(-hl - 0.3, 3, -hw, -hl + 0.6, WIN0, hw, W1);
  for (const s of [-1, 1]) sideBox(P, s, -hl - 0.3, WIN0, -hl + 0.6, WIN1, hw - 1.8, hw, W1);
  P.box(-hl - 0.3, WIN0 - 0.2, -0.5, -hl + 0.6, WIN1, 0.5, W1);
  for (const s of [-1, 1]) { const z = zr(s, 0.5, hw - 1.8); G.quad([-hl - 0.1, WIN0, s > 0 ? z[1] : z[0]], [-hl - 0.1, WIN0, s > 0 ? z[0] : z[1]], [-hl - 0.1, WIN1 - 0.4, s > 0 ? z[0] : z[1]], [-hl - 0.1, WIN1 - 0.4, s > 0 ? z[1] : z[0]], [-1, 0, 0], C.glass); }
  T.box(-hl - 0.42, 3.4, -0.08, -hl - 0.28, WIN1, 0.08, black);
  T.box(-hl - 0.45, 11.2, 1.2, -hl - 0.3, 11.8, 3.2, chrome);
  T.box(-hl - 1, 2.2, -hw + 0.3, -hl + 0.4, 5.4, hw - 0.3, black);
  T.box(-hl - 0.85, 6.4, -2.6, -hl - 0.7, 7.8, 2.6, [0.95, 0.95, 0.9]);
  T.box(-hl + 0.6, 3, -hw + th, NOSE, 5.2, hw - th, floor);
  // windscreen
  const nl = Math.hypot(10.8, 6.8), nx = 10.8 / nl, ny = 6.8 / nl, o = 0.07;
  G.quad([hl - 10.0 + nx * o, 13.6 + ny * o, -hw + 1.0], [hl - 10.0 + nx * o, 13.6 + ny * o, hw - 1.0], [wsx(24.0) + nx * o, 24.0 + ny * o, hw - 1.3], [wsx(24.0) + nx * o, 24.0 + ny * o, -hw + 1.3], [nx, ny, 0], C.glass);
  T.box(wsx(24) - 0.6, 12.9, -0.2, wsx(24) + 0.6, 13.5, 0.2, black);                          // wipers' spindle
  for (const s of [-1, 1]) T.box(hl - 10.9, 13.5, s > 0 ? 0.6 : -7.6, hl - 10.3, 13.9, s > 0 ? 7.6 : -0.6, black);
  // front: black trapezoid grille with two chrome bars, black bumper with the lower intake and the plate
  T.box(hl + 0.2, 5.8, -hw + 5.4, hl + 0.6, 9.6, hw - 5.4, black);
  for (const y of [7.0, 8.5]) T.box(hl + 0.5, y, -hw + 5.8, hl + 0.75, y + 0.45, hw - 5.8, chrome);
  T.box(hl - 0.6, 2.2, -hw + 0.4, hl + 0.9, 5.8, hw - 0.4, black);
  T.box(hl + 0.85, 2.6, -hw + 6, hl + 1.0, 3.6, hw - 6, [0.02, 0.02, 0.02]);
  T.box(hl + 0.9, 4.0, -2.6, hl + 1.05, 5.3, 2.6, [0.95, 0.95, 0.9]);
  // 16 seats: cushion, back, headrest; the steering wheel in front of the driver
  for (let k = 0; k < VAN_SEATS.length; k++) {
    const [sx, sz] = VAN_SEATS[k], w = k >= 12 ? 2.6 : 2.9;
    T.box(sx - 2.6, 5.2, sz - w, sx + 2.4, 8.2, sz + w, seat);
    T.box(sx - 3.4, 8.2, sz - w, sx - 2.5, 15.2, sz + w, seat);
    T.box(sx - 3.3, 15.2, sz - 1.4, sx - 2.6, 16.8, sz + 1.4, seat);
  }
  T.box(hl - 15.2, 11.4, -8.4, hl - 14.6, 14, -5.2, dark); T.box(hl - 15.6, 9.4, -7, hl - 14.8, 11.8, -6.6, dark);
  // sliding door on the right (its seams and handle; the door mesh is in doorModels), the step under it
  for (const x of [-3.6, BP]) sideBox(T, 1, x - 0.12, 4, x + 0.12, WIN0, hw - 0.1, hw + 0.1, dark);
  sideBox(T, 1, -2.6, 11.2, -0.8, 11.7, hw, hw + 0.2, black);
  sideBox(T, 1, -3.2, 2.3, 7.2, 2.8, hw - 1.2, hw + 0.7, [0.86, 0.68, 0.22]);
  for (const x of [FA, RA]) { wheelArch(P, T, x, 3.8, hw, black); for (const s of [-1, 1]) carWheel(T, x, 3.8, s * (hw - 1.2), 3.8, 3, 12, C.tire, [0.78, 0.8, 0.83]); }
  return { P, T, LF, LR, G };
}
// the army's troop carrier (user's request: one that does not roll over): low and wide, sloped armour, six big wheels,
// the crew sits on the van's seats (VAN_SEATS) behind small armoured windows, a roll cage over the roof, skids along the sides
function buildApc(C, d) {
  const hl = d.L / 2, hw = d.W / 2, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), G = new Geo(), th = 0.8, black = [0.05, 0.05, 0.06], dark = [0.1, 0.11, 0.09], steel = [0.32, 0.34, 0.33], floor = [0.18, 0.19, 0.17], seat = [0.2, 0.22, 0.17];
  const B0 = 5.6, BELT = 14.6, W0 = 15.4, W1y = 20.6, SH = 22.4, TOP = 26.2, IN = 2.8, NX = hl - 11;
  // the armoured nose: a blunt ram plate, the bonnet rising to the windscreen
  extT(P, [[NX, B0], [hl - 2.6, B0], [hl, 8], [hl, 12.2], [hl - 1.2, 13.4], [hl - 8.6, BELT], [NX, BELT]], [hw, hw - 1, hw - 0.9, hw - 0.9, hw - 0.9, hw - 0.2, hw], W1);
  for (const s of [-1, 1]) {
    const zo = s * hw, zi = s * (hw - th), z0 = Math.min(zo, zi), z1 = Math.max(zo, zi), zg = s * (hw - 0.3), n = [0, 0, s];
    prismZ(P, [[-hl, B0], [NX, B0], [NX, BELT], [-hl, BELT]], z0, z1, W1); sideBox(P, s, -hl, BELT, hl - 9.2, W0, hw - th, hw, W1); sideBox(T, s, -hl + 0.6, 5.4, NX, BELT, hw - th - 0.1, hw - th, dark);
    // the window line: thick posts between small panes, a shutter plate over each
    for (const [a, b] of [[-hl, -hl + 2], [-18.4, -16.2], [-5.6, -3.6], [7.6, 9.4], [hl - 13.4, hl - 11.6]]) sideBox(P, s, a, W0, b, W1y, hw - th, hw, W1); sideBox(P, s, -hl, W1y, hl - 12, SH, hw - th, hw, W1);
    for (const [a, b] of [[-hl + 2, -18.4], [-16.2, -5.6], [-3.6, 7.6], [9.4, hl - 13.4]]) {
      // two small panes in the armour, each under a raised shutter
      const m = (a + b) / 2; sideBox(P, s, a, W0, b, 16.6, hw - th, hw, W1); sideBox(P, s, m - 0.8, 16.6, m + 0.8, W1y, hw - th, hw, W1);
      for (const [p, q] of b - a > 7 ? [[a, m - 0.8], [m + 0.8, b]] : [[a, b]]) { G.quad([p, 16.6, zg], [q, 16.6, zg], [q, W1y, zg], [p, W1y, zg], n, C.glass); sideBox(T, s, p - 0.2, W1y - 0.1, q + 0.2, W1y + 1.3, hw - 0.1, hw + 0.5, dark); sideBox(T, s, p, 16.2, q, 16.7, hw - 0.1, hw + 0.25, black); }
    }
    // the sides lean in to the roof
    { const N = [0, IN / 4.7, s * 0.8]; P.quad([-hl, SH, zo], [hl - 12.4, SH, zo], [hl - 15, TOP, s * (hw - IN)], [-hl + 1, TOP, s * (hw - IN)], N, W1); }
    // skid beams against a roll, steps, stowage boxes, wheel wells
    sideBox(T, s, -hl + 1.5, 4.4, hl - 5, 6.2, hw - 0.2, hw + 1.1, steel); sideBox(P, s, -3, 8, 6.8, 9.2, hw, hw + 0.8, W1); for (let k = 0; k < 9; k++) sideBox(T, s, -hl + 2 + k * 5.4, 14, -hl + 2.5 + k * 5.4, 14.5, hw, hw + 0.2, steel); for (const x of [hl - 11, -hl + 20, -hl + 8.4]) sideBox(T, s, x - 5.6, 5.4, x + 5.6, 11, hw - 4.6, hw - th, dark);
    // lamps behind guards, mirrors, tail lamps, a yellow star on the front door
    sideBox(LF, s, hl - 0.6, 8.8, hl + 0.3, 11, hw - 4.8, hw - 1.8, [1, 0.97, 0.88]); for (const q of [0, 1, 2]) sideBox(T, s, hl + 0.2, 8.6, hl + 0.6, 11.2, hw - 4.6 + q * 1.4, hw - 4.4 + q * 1.4, black); sideBox(LR, s, -hl - 0.4, 9, -hl + 0.1, 12.4, hw - 2.4, hw - 0.6, [0.92, 0.12, 0.14]);
    sideBox(T, s, hl - 11.4, 15.8, hl - 10.8, 16.3, hw - 0.2, hw + 1.8, black); sideBox(T, s, hl - 11.6, 14.8, hl - 10.6, 19.6, hw + 1.5, hw + 2.5, black);
    for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * TAU / 5, r = 2.3, p = (q, w) => [14 + Math.cos(q) * w, 10.6 + Math.sin(q) * w, s * (hw + 0.12)]; T.tri(p(a, r), p(a + TAU / 10, r * 0.4), p(a - TAU / 10, r * 0.4), [0.93, 0.74, 0.12], n); T.tri([14, 10.6, s * (hw + 0.12)], p(a + TAU / 10, r * 0.4), p(a - TAU / 10, r * 0.4), [0.93, 0.74, 0.12], n); }
    // the roll cage: tubes along the roof edge, hoops down to the skids at the back
    const zc = s * (hw - 1.6); sBeam(T, [-hl + 2, TOP + 1.6, zc], [hl - 15, TOP + 1.6, zc], 0.7, black); sBeam(T, [hl - 15, TOP + 1.6, zc], [hl - 9.4, BELT + 0.4, s * (hw - 0.5)], 0.7, black); for (const x of [-hl + 2, -10, 4, hl - 15]) sBeam(T, [x, TOP + 1.6, zc], [x, SH, s * (hw + 0.2)], 0.6, black);
  }
  P.box(-hl + 1, TOP - 0.5, -hw + IN, hl - 15, TOP, hw - IN, W1); T.box(-hl + 1, TOP - 0.8, -hw + IN, hl - 15.4, TOP - 0.5, hw - IN, dark); for (const x of [-hl + 2, -10, 4, hl - 15]) sBeam(T, [x, TOP + 1.6, -hw + 1.6], [x, TOP + 1.6, hw - 1.6], 0.6, black);
  // on the roof: two hatches, the aerial, beacons, a search light
  for (const x of [-16, 2]) { T.box(x - 3.6, TOP, -3.4, x + 3.6, TOP + 0.7, 3.4, steel); T.box(x - 0.8, TOP + 0.7, -1.4, x + 0.8, TOP + 1.1, 1.4, black); } sBeam(T, [-hl + 4, TOP, -hw + 4.4], [-hl + 2.6, TOP + 15, -hw + 4.4], 0.28, black); for (const s of [-1, 1]) LF.box(hl - 18, TOP, s * 6 - 1, hl - 16, TOP + 1.7, s * 6 + 1, s < 0 ? [0.3, 0.5, 1] : [1, 0.25, 0.2]);
  // the windscreen: two heavy panes, a post between, the visor
  const ax = hl - 9, bx = hl - 14.2, nl = Math.hypot(SH + 1 - BELT, ax - bx), nx = (SH + 1 - BELT) / nl, ny = (ax - bx) / nl, wx = y => ax + (bx - ax) * (y - BELT) / (SH + 1 - BELT);
  for (const s of [-1, 1]) { const z = zr(s, 0.6, hw - 1.6); G.quad([wx(15.2), 15.2, z[0]], [wx(15.2), 15.2, z[1]], [wx(21.8), 21.8, z[1]], [wx(21.8), 21.8, z[0]], [nx, ny, 0], C.glass); sBeam(P, [ax, BELT, s * (hw - 0.8)], [bx, SH + 1, s * (hw - 1.4)], 1.6, W1); }
  sBeam(P, [ax, BELT, 0], [bx, SH + 1, 0], 1.1, W1); P.quad([wx(21.8), 21.8, -hw + 1], [wx(21.8), 21.8, hw - 1], [hl - 15, TOP, hw - IN], [hl - 15, TOP, -hw + IN], [nx, ny, 0], W1); T.box(ax - 5, BELT - 1, -hw + th, ax - 1, BELT + 0.4, hw - th, dark);
  // the back: two doors with slits, the spare wheel, cans
  for (const y of [7.4, 9, 10.6]) T.box(hl + 0.02, y, -7, hl + 0.3, y + 0.6, 7, dark); P.box(-hl - 0.3, B0, -hw, -hl + 0.6, SH, hw, W1); P.quad([-hl - 0.3, SH, hw], [-hl - 0.3, SH, -hw], [-hl + 1, TOP, -hw + IN], [-hl + 1, TOP, hw - IN], [-0.95, 0.3, 0], W1); T.box(-hl - 0.42, B0 + 0.6, -0.1, -hl - 0.28, SH, 0.1, black); for (const s of [-1, 1]) sideBox(T, s, -hl - 0.4, 16.4, -hl - 0.28, 19.4, 2, 5.6, [0.08, 0.11, 0.13]);
  T.box(-hl - 2, 7.4, -9, -hl - 0.3, 13.6, -4.6, [0.27, 0.31, 0.18]); wheel2(T, -hl - 1.4, 11.2, 5.4, 3.6, 1.6, 12, C.tire, steel);
  // the bull bar with the winch, tow hooks, plate
  T.box(hl - 0.4, 4, -hw + 2, hl + 1.2, 6.4, hw - 2, black); for (const z of [-6, 0, 6]) sBeam(T, [hl + 1, 5, z], [hl + 0.8, 11.4, z], 0.7, black); sBeam(T, [hl + 0.8, 11.4, -6.6], [hl + 0.8, 11.4, 6.6], 0.7, black); T.box(hl + 1.1, 4.4, -2.6, hl + 1.3, 5.8, 2.6, [0.75, 0.12, 0.1]); T.box(hl + 0.1, 6.8, -5, hl + 0.5, 9.8, 5, black);
  T.box(-hl + 0.6, B0, -hw + th, NX, 5.2, hw - th, floor);
  for (const [sx, sz] of VAN_SEATS) { T.box(sx - 2.6, 5.2, sz - 2.6, sx + 2.4, 8.2, sz + 2.6, seat); T.box(sx - 3.4, 8.2, sz - 2.6, sx - 2.5, 14.6, sz + 2.6, seat); }
  for (const x of [hl - 11, -hl + 20, -hl + 8.4]) { wheelArch(P, T, x, 5.5, hw, black); for (const s of [-1, 1]) carWheel(T, x, 5.5, s * (hw - 0.8), 5.5, 4.2, 12, C.tire, [0.3, 0.33, 0.24]); }
  return { P, T, LF, LR, G };
}
// city bus: big windscreen, destination sign, window bays, two doors on the right, roof air-con
function buildBus(C, d) {
  const hl = d.L / 2, hw = d.W / 2, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), dark = [0.07, 0.07, 0.08], white = [0.96, 0.96, 0.93];
  extT(P, [[-hl, 3.4], [hl, 3.4], [hl + 0.3, 11], [hl - 0.2, 29.5], [hl - 1.6, 31.2], [-hl + 1, 31.2], [-hl, 29.8]], hw, W1);
  T.quad([hl + 0.4, 12.5, -hw + 1.2], [hl + 0.4, 12.5, hw - 1.2], [hl + 0.05, 27.4, hw - 1.2], [hl + 0.05, 27.4, -hw + 1.2], [1, 0.02, 0], C.glass);
  T.box(hl - 0.3, 19.6, -0.15, hl + 0.45, 27.4, 0.15, dark);
  LF.box(hl - 0.1, 27.9, -hw + 3, hl + 0.2, 29.6, hw - 3, [1, 0.62, 0.15]);        // destination sign
  for (const s of [-1, 1]) {
    const z = s * (hw + 0.06), n = [0, 0, s];
    for (let x = -hl + 3; x + 8 < hl - 4; x += 9.6) {
      const door = s > 0 && ((x > hl - 14) || (x > -6 && x < 4));
      if (door) T.quad([x, 4.2, z], [x + 8.2, 4.2, z], [x + 8.2, 27, z], [x, 27, z], n, dark);
      else T.quad([x, 15, z], [x + 8.2, 15, z], [x + 8.2, 27, z], [x, 27, z], n, C.glass);
    }
    sideBox(T, s, -hl + 1, 12, hl - 1, 13.4, hw - 0.1, hw + 0.12, white);
    sideBox(T, s, -hl + 1, 3.6, hl - 1, 5, hw - 0.1, hw + 0.12, C.trim);
    sideBox(T, s, hl - 1.5, 24, hl + 3.5, 24.8, hw - 1, hw - 0.4, dark); sideBox(T, s, hl + 2.8, 19, hl + 3.6, 24.8, hw - 1.2, hw - 0.2, dark);   // mirror arm
    sideBox(LF, s, hl - 0.2, 6, hl + 0.4, 8.6, hw - 5.5, hw - 1.2, [1, 0.97, 0.88]);
    sideBox(LR, s, -hl - 0.4, 6, -hl + 0.1, 16, hw - 2.6, hw - 0.8, [0.92, 0.12, 0.14]);
  }
  T.quad([-hl - 0.06, 18, hw - 3], [-hl - 0.06, 18, -hw + 3], [-hl - 0.06, 27, -hw + 3], [-hl - 0.06, 27, hw - 3], [-1, 0, 0], C.glass);
  T.box(-hl - 0.3, 7, -hw + 4, -hl + 0.1, 14, hw - 4, dark);
  T.box(hl - 1, 1.8, -hw - 0.2, hl + 1, 6, hw + 0.2, C.trim); T.box(-hl - 1, 1.8, -hw - 0.2, -hl + 1, 6, hw + 0.2, C.trim);
  P.box(-12, 31.2, -hw + 4, 10, 33.4, hw - 4, W1); T.box(-11, 33.4, -hw + 5, 9, 33.6, hw - 5, [0.6, 0.62, 0.65]);
  for (const x of [hl - 15, -hl + 16]) { wheelArch(P, T, x, 4.8, hw, C.trim); for (const s of [-1, 1]) carWheel(T, x, 4.8, s * (hw - 1.3), 4.8, 3.4, 12, C.tire, C.hub); }
  return { P, T, LF, LR };
}
/* ---------- damage meshes (see partDamage in 1-core.js) ----------
   crumpleGeo: the body panels of one zone (0 front, 1 rear, 2 left, 3 right) copied and
   pushed in and out by a bumpy noise with flat, creased faces; drawn over the body they
   read as dents. crackGeo: a star of cracks over the windscreen. */
function dentNoise(x, y, z) { return hash3(Math.round(x * 1.4) + 500, Math.round(y * 1.4) + 500, Math.round(z * 1.4) + 500) / 4294967296; }
function crumpleGeo(src, zone, seed) {
  const g = new Geo(), Pp = src.P, N = src.N, I = src.I;
  const hl = Math.max(-src.min[0], src.max[0]), hw = Math.max(-src.min[2], src.max[2]);
  const inZone = (x, z) => zone === 0 ? x > hl * 0.6 : zone === 1 ? x < -hl * 0.6 : zone === 2 ? z < -hw * 0.5 && Math.abs(x) < hl * 0.72 : z > hw * 0.5 && Math.abs(x) < hl * 0.72;
  const pos = k => { const n = [N[k * 4] / 127, N[k * 4 + 1] / 127, N[k * 4 + 2] / 127], x = Pp[k * 3], y = Pp[k * 3 + 1], z = Pp[k * 3 + 2], d = (dentNoise(x + seed, y, z) - 0.3) * 1.1; return [x + n[0] * d, y + n[1] * d * 0.5, z + n[2] * d]; };
  for (let t = 0; t < src.ic; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const cx = (Pp[a * 3] + Pp[b * 3] + Pp[c * 3]) / 3, cz = (Pp[a * 3 + 2] + Pp[b * 3 + 2] + Pp[c * 3 + 2]) / 3, cy = (Pp[a * 3 + 1] + Pp[b * 3 + 1] + Pp[c * 3 + 1]) / 3;
    if (!inZone(cx, cz) || cy < 1) continue;
    const A = pos(a), B = pos(b), C = pos(c);
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = 0.72 + dentNoise(cx * 3, cy * 3, cz * 3) * 0.28, col = [k, k, k];
    g.grow(3, 3); const i0 = g.v(A[0], A[1], A[2], [nx, ny, nz], col); g.v(B[0], B[1], B[2], [nx, ny, nz], col); g.v(C[0], C[1], C[2], [nx, ny, nz], col);
    g.I[g.ic++] = i0; g.I[g.ic++] = i0 + 1; g.I[g.ic++] = i0 + 2;
  }
  return g;
}
function crackGeo(src, glass) {
  const g = new Geo(), Pp = src.P, N = src.N, I = src.I, Cc = src.C, gc = [Math.floor(glass[0] * 255), Math.floor(glass[1] * 255), Math.floor(glass[2] * 255)];
  // the windscreen: glass triangles at the front that face forward
  let sx = 0, sy = 0, sz = 0, nx = 0, ny = 0, nz = 0, n = 0; const pts = [];
  for (let t = 0; t < src.ic; t += 3) {
    const a = I[t];
    if (Math.abs(Cc[a * 4] - gc[0]) > 1 || Math.abs(Cc[a * 4 + 1] - gc[1]) > 1 || Math.abs(Cc[a * 4 + 2] - gc[2]) > 1 || N[a * 4] / 127 < 0.3 || Pp[a * 3] < -2) continue;
    for (const k of [a, I[t + 1], I[t + 2]]) { sx += Pp[k * 3]; sy += Pp[k * 3 + 1]; sz += Pp[k * 3 + 2]; nx += N[k * 4]; ny += N[k * 4 + 1]; nz += N[k * 4 + 2]; n++; pts.push(Pp[k * 3], Pp[k * 3 + 1], Pp[k * 3 + 2]); }
  }
  if (!n) { g.box(0, 0, 0, 0.01, 0.01, 0.01, [0, 0, 0]); return g; }
  const c = [sx / n, sy / n, sz / n], nl = Math.hypot(nx, ny, nz), nn = [nx / nl, ny / nl, nz / nl];
  let ext = 0; for (let k = 0; k < pts.length; k += 3) ext = Math.max(ext, Math.hypot(pts[k] - c[0], pts[k + 1] - c[1], pts[k + 2] - c[2]));
  // two directions in the glass plane: across the car (z) and up the screen
  const u = [0, 0, 1], w = [nn[1] * u[2] - nn[2] * u[1], nn[2] * u[0] - nn[0] * u[2], nn[0] * u[1] - nn[1] * u[0]];
  const rnd = mulberry32(91), col = [0.86, 0.9, 0.93], o = 0.08, hit = [c[0] + w[0] * ext * 0.15, c[1] + w[1] * ext * 0.15, c[2] - ext * 0.25];
  const at = (r, an) => [hit[0] + (u[0] * Math.cos(an) + w[0] * Math.sin(an) * 0.55) * r + nn[0] * o, hit[1] + (u[1] * Math.cos(an) + w[1] * Math.sin(an) * 0.55) * r + nn[1] * o, hit[2] + (u[2] * Math.cos(an) + w[2] * Math.sin(an) * 0.55) * r + nn[2] * o];
  const seg = (A, B, wd) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1, sxv = [(dy * nn[2] - dz * nn[1]) / l * wd, (dz * nn[0] - dx * nn[2]) / l * wd, (dx * nn[1] - dy * nn[0]) / l * wd]; g.quad([A[0] - sxv[0], A[1] - sxv[1], A[2] - sxv[2]], [A[0] + sxv[0], A[1] + sxv[1], A[2] + sxv[2]], [B[0] + sxv[0], B[1] + sxv[1], B[2] + sxv[2]], [B[0] - sxv[0], B[1] - sxv[1], B[2] - sxv[2]], nn, col); };
  for (let k = 0; k < 9; k++) {
    let an = k / 9 * TAU + rnd() * 0.4, r = 0, prev = at(0, an);
    while (r < ext * (0.38 + rnd() * 0.3)) { r += 0.9 + rnd() * 1.2; an += (rnd() - 0.5) * 0.35; const p = at(r, an); seg(prev, p, 0.07); prev = p; }
  }
  for (const rr2 of [ext * 0.12, ext * 0.28]) { let prev = at(rr2, 0); for (let k = 1; k <= 14; k++) { const p = at(rr2 * (0.9 + rnd() * 0.2), k / 14 * TAU); if (rnd() < 0.75) seg(prev, p, 0.05); prev = p; } }
  return g;
}
/* ---------- doors that open (6m-doors.js decides when) ----------
   Each door: a panel built round its hinge (front edge at the origin, reaching back along -x),
   in paint (P) and glass/trim (T), and a dark box (hole) over the doorway shown while it is open.
   kind 'hinge' swings out round the front edge; 'slide' (the van's right side) steps out and rolls
   back along the body. Door index: 0 left front (the driver's), 1 right front, 2 the van's slider. */
function doorModels(key, g, C) {
  const mn = g.P.min, mx = g.P.max, L = mx[0] - mn[0], H = mx[1], hz = Math.max(-mn[2], mx[2]);
  let specs;
  if (key === 'apc') {
    const hl = MODEL_DEF.apc.L / 2, hw = MODEL_DEF.apc.W / 2;
    specs = [-1, 1].map(s => ({ kind: 'hinge', s, x0: 9.4, x1: hl - 12.4, y0: 5.6, belt: 15.4, y1: 20.6, hz: hw })).concat({ kind: 'slide', s: 1, x0: -3.6, x1: 7.6, y0: 5.6, belt: 15.4, y1: 20.6, hz: hw });
  } else if (/^truck/.test(key)) {
    const hl = MODEL_DEF.truck.L / 2, hw = MODEL_DEF.truck.W / 2; specs = [-1, 1, 1].map(s => ({ kind: 'hinge', s, x0: hl - 9.4, x1: hl - 2.4, y0: 5.4, belt: 13.8, y1: 22.6, hz: hw - 0.5 }));
  } else if (key === 'van') {
    const hl = VDEF.van.L / 2, hw = VDEF.van.W / 2;
    specs = [{ kind: 'hinge', s: -1, x0: 9.0, x1: hl - 10.4, y0: 4, belt: 13.4, y1: 22.2, hz: hw },
      { kind: 'hinge', s: 1, x0: 9.0, x1: hl - 10.4, y0: 4, belt: 13.4, y1: 22.2, hz: hw },
      { kind: 'slide', s: 1, x0: -3.6, x1: 7.6, y0: 3.4, belt: 14.2, y1: 22.4, hz: hw }];
  } else {
    const x1 = mn[0] + L * 0.66, x0 = mn[0] + L * 0.4, y0 = 2.6, belt = H * 0.6;
    // the body's real side and roof over the door (mirrors and roof racks would push a bounding box out)
    let side = 0, top = 0;
    const A = g.P.P;
    for (let k = 0; k < g.P.vc; k++) {
      const x = A[k * 3], y = A[k * 3 + 1], z = Math.abs(A[k * 3 + 2]);
      if (x < x0 || x > x1) continue;
      if (y > y0 + 1 && y < belt - 0.5 && z > side) side = z;
      if (y > top && z < 4) top = y;
    }
    if (!side) side = hz - 0.4;
    const y1 = Math.min(H * 0.9, (top || H) - 1.2);
    specs = [-1, 1].map(s => ({ kind: 'hinge', s, x0, x1, y0, belt, y1, hz: side - 0.1 }));
  }
  const dark = [0.04, 0.04, 0.05];
  return specs.map(d => {
    const len = d.x1 - d.x0, P = new Geo(), T = new Geo(), Hh = new Geo();
    P.box(-len, d.y0, -0.25, 0, d.belt, 0.25, W1);
    P.box(-len, d.y1 - 0.5, -0.2, 0, d.y1, 0.2, W1); P.box(-len, d.belt, -0.2, -len + 0.6, d.y1, 0.2, W1);
    T.box(-len + 0.6, d.belt, -0.08, -0.2, d.y1 - 0.5, 0.08, C.glass);
    T.box(-len * 0.75, d.belt - 1.6, -0.4, -len * 0.75 + 1.4, d.belt - 1.1, 0.4, [0.7, 0.72, 0.75]);
    const zs = zr(d.s, d.hz - 1.6, d.hz + 0.3); Hh.box(d.x0, d.y0 + 0.3, zs[0], d.x1, d.y1 - 0.3, zs[1], dark);
    return Object.assign(d, { len, P: glInst(P, 40), T: glInst(T, 40), hole: glInst(Hh, 40) });
  });
}
/* See-through cabins for every car (the van has its own, buildMinibus): the triangles in the glass
   colour move from the trim (g.T) to the glass mesh (g.G, drawn blended after the solid things);
   inside go a dark floor at the belt line, a dashboard and seat backs, and the seats (front row:
   driver on the left, -z) are worked out from the size of the glasshouse, so the driver and the
   passengers (vanRiders) show through the windows. */
const TWO_SEATS = { sport: 1, sport_gt: 1, sport_r35: 1, sport_f8: 1, sport_sv: 1, sport_hy: 1 };
function seeThroughCabin(g, glass, key) {
  const T = g.T, gc = [Math.floor(glass[0] * 255), Math.floor(glass[1] * 255), Math.floor(glass[2] * 255)];
  const isG = i => T.C[i * 4] === gc[0] && T.C[i * 4 + 1] === gc[1] && T.C[i * 4 + 2] === gc[2];
  const NT = new Geo(), NG = new Geo(), bb = [1e9, 1e9, -1e9, -1e9, 0];   // x0, y0, x1, y1, |z| max
  const copy = (dst, i) => { const n = [T.N[i * 4] / 127, T.N[i * 4 + 1] / 127, T.N[i * 4 + 2] / 127], c = [T.C[i * 4] / 255, T.C[i * 4 + 1] / 255, T.C[i * 4 + 2] / 255, T.C[i * 4 + 3]]; return dst.v(T.P[i * 3], T.P[i * 3 + 1], T.P[i * 3 + 2], n, c); };
  let nG = 0;
  for (let t = 0; t < T.ic; t += 3) {
    const a = T.I[t], b = T.I[t + 1], c = T.I[t + 2], gl3 = isG(a) && isG(b) && isG(c), D = gl3 ? NG : NT;
    D.grow(3, 3); const k0 = copy(D, a), k1 = copy(D, b), k2 = copy(D, c); D.I[D.ic++] = k0; D.I[D.ic++] = k1; D.I[D.ic++] = k2;
    if (gl3) { nG++; for (const i of [a, b, c]) { const x = T.P[i * 3], y = T.P[i * 3 + 1], z = T.P[i * 3 + 2]; bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); bb[4] = Math.max(bb[4], Math.abs(z)); } }
  }
  if (nG < 8) return null;
  const [x0, y0, x1, y1, hz] = bb, len = x1 - x0, mid = (x0 + x1) / 2, two = TWO_SEATS[key];
  const dark = [0.1, 0.1, 0.11], seatC = [0.16, 0.15, 0.15], dash = [0.07, 0.07, 0.08];
  // cabin floor at the belt line, a dashboard under the windscreen, seat backs
  NT.box(x0 + len * 0.1, y0 - 0.6, -hz * 0.88, x1 - len * 0.12, y0 + 0.15, hz * 0.88, dark);
  NT.box(x1 - len * 0.3, y0, -hz * 0.8, x1 - len * 0.17, y0 + 1.6, hz * 0.8, dash);
  const rows = two ? [mid - len * 0.06] : [mid + len * 0.07, mid - len * 0.27], seats = [];
  for (const sx of rows) for (const sd of [-1, 1]) {
    const sz = sd * hz * 0.46; seats.push([sx, sz]);
    NT.box(sx - 3.6, y0, sz - 2.6, sx - 2.4, y0 + (y1 - y0) * 0.55, sz + 2.6, seatC);
  }
  g.T = NT; g.G = NG;
  // a seated person scaled a little (cars are 1:1, people a touch tall): the head just under the roof
  // (the box people have a big square head: smaller, and lower in the seat)
  const sc = CHIBI.on ? 0.8 : RP3.on ? 0.97 : 0.9; if (CHIBI.on) return { seats, y: y1 - 0.9 - 21.6 * sc, s: sc, bb };
  return { seats, y: RP3.on ? y1 - 17.3 : y1 - 1.2 - 18.2 * sc, s: sc, bb };
}
function buildVehicleModels() {
  const glass = rgb01('#1d2833'), tire = rgb01('#141414'), hub = rgb01('#8d9096'), trim = rgb01('#2a2c30');
  const C = { glass, tire, hub, trim };
  const add = (key, build) => {
    WHL = []; const g = build(), wl = WHL; WHL = null;
    // every car (user's request): the tinted glass becomes see-through, with a cabin and seats inside
    let cab = null;
    if (!g.G && !key.startsWith('moto') && key !== 'bus') cab = seeThroughCabin(g, glass, key);
    const m = VM[key] = { paint: glInst(g.P, 90), trim: glInst(g.T, 90), lf: glInst(g.LF, 90), lr: glInst(g.LR, 90) };
    if (wl.length) { const W = new Geo(); if (g.wheel) g.wheel(W); else wheel2(W, 0, 0, 0, wl[0].r, wl[0].w, 14, tire, hub); m.wheel = glInst(W, 90 * wl.length); m.wl = wl; }
    if (!key.startsWith('moto')) { m.dz = [0, 1, 2, 3].map(z => glInst(crumpleGeo(g.P, z, 31 + z), 40)); m.crack = glInst(crackGeo(g.G || g.T, glass), 40); }
    if (g.G) m.glass = glInst(g.G, 40);
    if (cab) { m.seats = cab.seats; m.seatY = cab.y; m.seatS = cab.s; m.cab = cab.bb; }
    if (!key.startsWith('moto') && key !== 'bus') m.doors = doorModels(key, g, C);
  };
  const B = vehicleBuilders(C);
  for (const k in B) add(k, B[k]);
  const SL = new Geo(), SR = new Geo(), AX = new Geo();
  const sy = (KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.police, 'police') : buildCar(C, VDEF.police, 'police')).roof + 0.6;   // the light bar sits on the police car's roof
  SL.box(-2.8, sy, -6.6, 2.8, sy + 1.6, -0.4, [1, 0.15, 0.2]); SR.box(-2.8, sy, 0.4, 2.8, sy + 1.6, 6.6, [0.25, 0.45, 1]);
  const hlv = VDEF.van.L / 2, hwv = VDEF.van.W / 2, red = rgb01('#d62839');
  for (const s of [-1, 1]) { AX.box(-hlv * 0.25 - 2, 9, s * hwv - 0.25, -hlv * 0.25 + 2, 19, s * hwv + 0.25, red); AX.box(-hlv * 0.25 - 6, 12, s * hwv - 0.25, -hlv * 0.25 + 6, 16, s * hwv + 0.25, red); }
  AX.box(-4, 26.4, -1.6, 4, 26.8, 1.6, red); AX.box(-1.6, 26.4, -4, 1.6, 26.8, 4, red);
  VM.sirL = glInst(SL, 40); VM.sirR = glInst(SR, 40); VM.ambX = glInst(AX, 10);
}

/* ---------- articulated people ----------
   Smooth low-poly bodies. Joints (body frame, +X forward, +Z right): hips at y 8.6, z ±1.0;
   shoulders at y 15, z ±2.45; neck at y 15.6 (realistic proportions, see buildPeopleModels). Legs and arms have two segments each (knee,
   elbow): limb() places the lower part at the end of the upper one. Every part is a white
   mesh tinted per instance (shirt, pants, skin, hair, shoes); small fixed colours (eyes,
   mouth, soles) are vertex colours, so they keep their tone under any tint. */
// smooth ring-to-ring tube along Y. rings: [y, rx (front-back), rz (sideways), cx, cz]
function loft(g, rings, seg, col, capBot, capTop) {
  const n = rings.length, base = g.vc;
  g.grow(n * seg + 2, (n - 1) * seg * 6 + seg * 6);
  for (let i = 0; i < n; i++) {
    const [y, rx, rz, cx = 0, cz = 0] = rings[i], a = rings[Math.max(0, i - 1)], b = rings[Math.min(n - 1, i + 1)];
    const R = (rx + rz) / 2, dR = ((b[1] + b[2]) / 2 - (a[1] + a[2]) / 2) / ((b[0] - a[0]) || 1);
    for (let k = 0; k < seg; k++) {
      const t = k / seg * TAU, c = Math.cos(t), sn = Math.sin(t);
      const nx = c / rx * R, nz = sn / rz * R, ny = -dR, l = Math.hypot(nx, ny, nz) || 1;
      g.v(cx + c * rx, y, cz + sn * rz, [nx / l, ny / l, nz / l], col);
    }
  }
  const I = g.I, asc = rings[n - 1][0] > rings[0][0];   // winding depends on which way the rings run
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
    const a = base + i * seg + k, b = base + i * seg + (k + 1) % seg, c = a + seg, d = b + seg;
    if (asc) { I[g.ic++] = a; I[g.ic++] = c; I[g.ic++] = b; I[g.ic++] = b; I[g.ic++] = c; I[g.ic++] = d; }
    else { I[g.ic++] = a; I[g.ic++] = b; I[g.ic++] = c; I[g.ic++] = b; I[g.ic++] = d; I[g.ic++] = c; }
  }
  const cap = (ri, up) => {
    const [y, , , cx = 0, cz = 0] = rings[ri], m = g.v(cx, y, cz, [0, up ? 1 : -1, 0], col), r0 = base + ri * seg;
    for (let k = 0; k < seg; k++) { const a = r0 + k, b = r0 + (k + 1) % seg; if (up) { I[g.ic++] = m; I[g.ic++] = b; I[g.ic++] = a; } else { I[g.ic++] = m; I[g.ic++] = a; I[g.ic++] = b; } }
  };
  if (capBot) cap(0, !asc);       // first ring
  if (capTop) cap(n - 1, asc);    // last ring
}
// smooth ellipsoid (or a band of one: latitudes la0..la1, longitudes lo0..lo1, in radians)
function blob(g, cx, cy, cz, rx, ry, rz, seg, rings, col, la0 = -Math.PI / 2, la1 = Math.PI / 2, lo0 = 0, lo1 = TAU) {
  const base = g.vc, full = lo1 - lo0 >= TAU - 1e-6, cols = full ? seg : seg + 1;
  g.grow((rings + 1) * cols, rings * seg * 6);
  for (let i = 0; i <= rings; i++) {
    const la = la0 + (la1 - la0) * i / rings, cl = Math.cos(la), sl = Math.sin(la);
    for (let k = 0; k < cols; k++) {
      const lo = lo0 + (lo1 - lo0) * k / seg, x = Math.cos(lo) * cl, z = Math.sin(lo) * cl;
      const nx = x / rx, ny = sl / ry, nz = z / rz, l = Math.hypot(nx, ny, nz) || 1;
      g.v(cx + x * rx, cy + sl * ry, cz + z * rz, [nx / l, ny / l, nz / l], col);
    }
  }
  const I = g.I;
  for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) {
    const a = base + i * cols + k, b = base + i * cols + (full ? (k + 1) % seg : k + 1), c = a + cols, d = b + cols;
    I[g.ic++] = a; I[g.ic++] = c; I[g.ic++] = b; I[g.ic++] = b; I[g.ic++] = c; I[g.ic++] = d;
  }
}
const PM = {};
const SHOES = ['#1d1d1f', '#3b2a20', '#e8e6e0', '#5a4636', '#2b3440'];
// outfits from the user's pictures (bo_asset_game, nhan_vat_*): look.fit picks one. Colours as in
// the pictures; no printed words or logos. legs: wide (wide-leg trousers, cargo adds side
// pockets), shorts, skirt, dress; top: tank / crop / dress (bare arms), hoodie, jacket (open, over
// the shirt colour), collar (polo). fem: slimmer body, 0.94 scale; lift: heels raise the body.
const FITS = {
  nam_ao_den: { name: 'Áo thun đen, quần ống rộng', look: { shirt: '#17171a', pants: '#151518', skin: '#e3bd98', hair: '#100d0c' }, legs: 'wide', shoe: '#f2f2ef', shades: true },
  nam_ao_khoac: { name: 'Áo khoác jean đen', look: { shirt: '#f1f0ec', pants: '#18181b', skin: '#e6c2a0', hair: '#120f0d' }, legs: 'wide', cargo: true, jacket: '#202126', shoe: '#f2f2ef' },
  nam_ao_polo: { name: 'Áo polo đen, quần trắng', look: { shirt: '#18181b', pants: '#cfccc5', skin: '#e2bc96', hair: '#120f0d' }, collar: true, shoe: '#f2f2ef' },
  nam_bong_ro: { name: 'Đồ bóng rổ đỏ', look: { shirt: '#c3162b', pants: '#c3162b', skin: '#dcae86', hair: '#120f0d' }, top: 'tank', legs: 'shorts', sock: '#f4f4f2', shoe: '#f2f0ee' },
  nam_hoodie_trang: { name: 'Hoodie trắng, quần túi hộp', look: { shirt: '#ecebe8', pants: '#17171a', skin: '#e6c2a0', hair: '#100d0c' }, top: 'hoodie', legs: 'wide', cargo: true, shoe: '#f2f2ef', shades: true },
  nu_ao_den: { name: 'Croptop đen, váy ngắn, bốt', fem: true, look: { shirt: '#141416', pants: '#19191c', skin: '#f0d3ba', hair: '#141011' }, top: 'crop', legs: 'skirt', boots: '#101012', lift: 0.5, hair: 'xl' },
  nu_quan_trang: { name: 'Croptop trắng, quần túi hộp trắng', fem: true, look: { shirt: '#f3f2ee', pants: '#e8e5de', skin: '#f0d3ba', hair: '#141011' }, top: 'crop', legs: 'wide', cargo: true, shoe: '#ecebe8', hair: 'xl' },
  nu_vay_den: { name: 'Đầm đen, giày cao gót', fem: true, look: { shirt: '#151517', pants: '#151517', skin: '#f0d3ba', hair: '#160f0d' }, top: 'dress', legs: 'dress', heels: '#121214', lift: 0.55, hair: 'xl' },
  nu_ao_dai: { name: 'Áo dài', fem: true, look: { shirt: '#f6f4ee', pants: '#f6f4ee', skin: '#f0d3ba', hair: '#141011' }, legs: 'aodai', shoe: '#e9e2d4', hair: 'xl' },
  nam_xe_om: { name: 'Áo khoác xe ôm', look: { shirt: '#e9e4d8', pants: '#2c3444', skin: '#c99a6e', hair: '#141110' }, jacket: '#1f8a4d', helm: '#1f8a4d', shoe: '#3a3a3a' },
};
const FIT_KEYS = Object.keys(FITS); FITS_ON = true;
function fitLook(k) { const F = FITS[k]; return F ? Object.assign({ hat: false, fit: k }, F.look) : null; }
function buildPeopleModels() {
  const W = [1, 1, 1], g = () => new Geo();
  const sole = [0.35, 0.33, 0.32], dark = [0.06, 0.05, 0.05], brow = [0.2, 0.15, 0.12], lip = [0.72, 0.42, 0.4], white = [1.18, 1.18, 1.16];
  // Realistic proportions (about 7.5 heads tall, 1 unit = 10 cm): hips 8.6, shoulders 15 at
  // z ±2.45, neck 15.6, crown about 18.7. Shapes follow the muscles under the clothes.
  // legs: thigh (hip joint, quads in front) and shin (knee cap, calf behind) in pants;
  // shoe = a real foot shape (heel, arch, toe box, sole) in the shin's frame
  const thigh = g(); loft(thigh, [[0.7, 1.12, 1.08, -0.05], [-0.4, 1.14, 1.06, 0.08], [-1.6, 1.04, 0.95, 0.14], [-2.9, 0.86, 0.8, 0.1], [-3.9, 0.66, 0.64, 0.04], [-4.3, 0.6, 0.6]], 12, W, false, true);
  const shin = g(); loft(shin, [[0.25, 0.6, 0.6], [-0.5, 0.64, 0.58, -0.08], [-1.3, 0.68, 0.58, -0.16], [-2.3, 0.56, 0.5, -0.08], [-3.3, 0.42, 0.4, -0.02], [-3.8, 0.4, 0.38]], 12, W, true, false);
  blob(shin, 0.42, -0.05, 0, 0.3, 0.42, 0.42, 8, 5, W);                                      // knee cap
  loft(shin, [[-3.55, 0.44, 0.42], [-3.82, 0.45, 0.43]], 12, [0.88, 0.88, 0.88], false, false);   // hem
  const shoe = g();
  loft(shoe, [[-3.55, 0.44, 0.4, 0.02], [-3.9, 0.56, 0.5, 0.1]], 10, W, false, false);          // ankle collar
  blob(shoe, 0.62, -4.02, 0, 1.4, 0.38, 0.52, 12, 6, W);                                        // foot
  blob(shoe, -0.25, -3.98, 0, 0.55, 0.42, 0.47, 10, 5, W);                                      // heel
  blob(shoe, 1.55, -4.08, 0, 0.55, 0.3, 0.5, 10, 4, W);                                         // toe box
  shoe.box(-0.8, -4.35, -0.5, 2.1, -4.16, 0.5, sole);
  for (let k = 0; k < 4; k++) shoe.box(0.12 + k * 0.26, -3.69, -0.22, 0.24 + k * 0.26, -3.6, 0.22, [1.25, 1.25, 1.25]);   // laces
  // pelvis and seat (pants), torso (shirt): waist, ribs, chest with pecs, shoulder girdle, trapezius
  const hips = g(); loft(hips, [[-1.3, 1.12, 1.78, -0.05], [-0.5, 1.22, 1.8, -0.08], [0.4, 1.08, 1.66, -0.02], [1.1, 1.0, 1.5]], 14, W, true, true);
  blob(hips, -0.75, -0.55, -0.62, 0.62, 0.8, 0.78, 8, 5, W); blob(hips, -0.75, -0.55, 0.62, 0.62, 0.8, 0.78, 8, 5, W);   // seat
  const seam = [0.72, 0.72, 0.72];
  for (const z of [-0.64, 0.64]) { hips.box(-1.4, -0.8, z - 0.34, -1.28, -0.2, z + 0.34, [0.88, 0.88, 0.88]); hips.box(-1.41, -0.28, z - 0.35, -1.29, -0.2, z + 0.35, seam); }   // back pockets
  hips.box(1.08, -1.1, -0.05, 1.2, 0.3, 0.05, seam);                                           // fly
  const torso = g(); loft(torso, [[0.5, 1.0, 1.52], [1.6, 0.98, 1.42, 0.04], [2.9, 1.1, 1.56, 0.1], [4.1, 1.2, 1.7, 0.16], [5.1, 1.18, 1.88, 0.1], [5.85, 1.0, 2.05, 0], [6.4, 0.78, 1.62, -0.06], [6.9, 0.5, 0.62]], 14, W, true, true);
  blob(torso, 0.62, 4.6, 0, 0.66, 0.72, 1.5, 12, 6, W);                                       // chest (one broad, flat shape)
  loft(torso, [[0.42, 1.03, 1.55], [0.7, 1.02, 1.5]], 14, [0.84, 0.84, 0.84], false, false);     // hem
  loft(torso, [[6.72, 0.62, 0.86, -0.03], [6.95, 0.56, 0.74, -0.05]], 14, [0.8, 0.8, 0.8], false, false);   // neckline rib
  for (const z of [-0.9, 0.9]) blob(torso, -0.75, 5.0, z, 0.42, 0.9, 0.8, 8, 5, W);           // shoulder blades
  // arms: deltoid and sleeve (shirt, biceps in front); bare forearm, wrist and hand (skin)
  const uarm = g(); blob(uarm, 0.02, -0.5, 0, 0.66, 0.72, 0.62, 10, 6, W);
  loft(uarm, [[-0.35, 0.66, 0.62], [-1.3, 0.66, 0.58, 0.08], [-2.4, 0.56, 0.5, 0.04], [-3.45, 0.47, 0.45]], 10, W, false, true);
  const farm = g(); loft(farm, [[0.3, 0.46, 0.44], [-0.6, 0.52, 0.5, 0.02], [-1.6, 0.42, 0.4], [-2.65, 0.3, 0.27]], 10, W, true, false);
  blob(farm, 0.02, -3.25, 0, 0.36, 0.58, 0.17, 8, 5, W);                                       // palm
  for (let k = 0; k < 4; k++) {                                                                // four fingers, knuckles
    const fx = -0.22 + k * 0.145, fl = [0.3, 0.36, 0.34, 0.27][k];
    blob(farm, fx, -3.72, 0.01, 0.085, 0.1, 0.13, 6, 3, W);
    blob(farm, fx * 1.06, -3.72 - fl, 0.03, 0.068, fl, 0.1, 6, 4, W);
  }
  blob(farm, 0.36, -3.05, 0, 0.13, 0.38, 0.13, 6, 4, W);                                       // thumb
  // head (head frame, at the base of the neck): neck, skull, cheeks and jaw, chin, ears, nose, eyes
  const head = g();
  loft(head, [[-0.6, 0.6, 0.62], [0.4, 0.52, 0.5, 0.02], [1.05, 0.5, 0.48, 0.12]], 10, W, false, false);
  blob(head, -0.08, 1.98, 0, 1.0, 1.14, 0.82, 14, 10, W);                                       // skull
  blob(head, 0.3, 1.42, 0, 0.74, 0.72, 0.68, 12, 7, W);                                         // cheeks, jaw
  blob(head, 0.72, 0.98, 0, 0.3, 0.27, 0.34, 8, 4, W);                                          // chin
  for (const z of [-0.8, 0.8]) blob(head, -0.12, 1.82, z, 0.2, 0.32, 0.12, 6, 4, W);           // ears
  blob(head, 0.95, 1.86, 0, 0.12, 0.3, 0.1, 6, 4, W);                                           // nose bridge
  blob(head, 1.06, 1.62, 0, 0.14, 0.12, 0.13, 8, 4, W);                                          // tip
  for (const z of [-0.12, 0.12]) blob(head, 0.98, 1.58, z, 0.1, 0.08, 0.08, 6, 3, W);            // nostril wings
  for (const z of [-0.08, 0.08]) head.box(1.0, 1.5, z - 0.035, 1.06, 1.53, z + 0.035, [0.45, 0.45, 0.45]);   // nostrils
  for (const sd of [-1, 1]) {
    const zr2 = v => sd < 0 ? [-v[1], -v[0]] : v, ez = zr2([0.18, 0.48]);
    head.box(0.87, 2.11, ez[0], 0.93, 2.14, ez[1], [0.86, 0.86, 0.86]);                           // eyelid crease
  }
  // faces (brows and mouth) for each emotion, drawn over the head: [inner brow y, outer brow y, mouth]
  const mouthIn = [0.3, 0.08, 0.1], teeth = [1.1, 1.08, 1.02];
  const FACE = { zombie: [2.07, 2.28, 'tight'], calm: [2.2, 2.2, 'line'], happy: [2.24, 2.22, 'smile'], sad: [2.32, 2.14, 'frown'], angry: [2.07, 2.28, 'tight'], scared: [2.33, 2.27, 'open'], surprised: [2.36, 2.33, 'o'] };
  const faces = {};
  for (const k in FACE) {
    const f = g(), [bi, bo, mo] = FACE[k];
    for (const sd of [-1, 1]) {
      const zz = (a, b) => sd < 0 ? [-b, -a] : [a, b], zi = zz(0.15, 0.34), zo = zz(0.32, 0.53);
      f.box(0.86, bi, zi[0], 0.97, bi + 0.08, zi[1], brow); f.box(0.85, (bi + bo) / 2 + (bo - bi) * 0.25, zo[0], 0.96, (bi + bo) / 2 + (bo - bi) * 0.25 + 0.08, zo[1], brow);
    }
    if (k !== 'zombie') for (const sd of [-1, 1]) {
      const zc = sd * 0.33, wide = mo === 'o' || mo === 'open' ? 0.025 : 0;
      f.box(0.88, 1.95 - wide, zc - 0.14, 0.92, 2.07 + wide, zc + 0.14, [0.93, 0.91, 0.87]);        // white
      f.box(0.905, 1.955 - wide, zc - 0.07, 0.935, 2.065 + wide, zc + 0.07, [0.24, 0.15, 0.09]);    // iris
      f.box(0.925, 1.98, zc - 0.035, 0.945, 2.04, zc + 0.035, [0.03, 0.03, 0.03]);                  // pupil
      f.box(0.94, 2.03, zc + 0.01, 0.95, 2.05, zc + 0.03, [1.4, 1.4, 1.4]);                         // glint
      f.box(0.89, 2.07 + wide, zc - 0.15, 0.94, 2.1 + wide, zc + 0.15, [0.08, 0.06, 0.05]);        // lashes
    }
    if (mo === 'line') f.box(0.98, 1.28, -0.26, 1.06, 1.36, 0.26, lip);
    else if (mo === 'tight') f.box(0.99, 1.3, -0.22, 1.06, 1.35, 0.22, [0.6, 0.32, 0.3]);
    else if (mo === 'smile') { f.box(0.98, 1.25, -0.17, 1.06, 1.33, 0.17, lip); f.box(0.99, 1.29, -0.17, 1.065, 1.32, 0.17, teeth); for (const sd of [-1, 1]) f.box(0.96, 1.3, sd < 0 ? -0.33 : 0.15, 1.04, 1.39, sd < 0 ? -0.15 : 0.33, lip); }
    else if (mo === 'frown') { f.box(0.98, 1.31, -0.17, 1.06, 1.38, 0.17, lip); for (const sd of [-1, 1]) f.box(0.96, 1.23, sd < 0 ? -0.3 : 0.15, 1.04, 1.31, sd < 0 ? -0.15 : 0.3, lip); }
    else if (mo === 'open') { f.box(0.97, 1.16, -0.22, 1.06, 1.38, 0.22, lip); f.box(1.0, 1.2, -0.17, 1.075, 1.34, 0.17, mouthIn); f.box(1.01, 1.31, -0.15, 1.08, 1.34, 0.15, teeth); }
    else { f.box(0.97, 1.13, -0.15, 1.06, 1.41, 0.15, lip); f.box(1.0, 1.17, -0.1, 1.075, 1.37, 0.1, mouthIn); }
    faces[k] = f;
  }
  // hair: short (cap of hair + back) and long (falls to the shoulders)
  const hair = g(); blob(hair, -0.1, 2.02, 0, 1.06, 1.18, 0.88, 14, 6, W, 0.3, Math.PI / 2);
  blob(hair, -0.1, 2.02, 0, 1.06, 1.18, 0.88, 14, 4, W, -0.5, 0.35, Math.PI * 0.42, Math.PI * 1.58);
  blob(hair, 0.55, 2.72, 0, 0.42, 0.26, 0.72, 10, 4, W);                                        // fringe
  for (const z of [-0.84, 0.84]) blob(hair, 0.3, 2.0, z, 0.16, 0.32, 0.08, 6, 3, W);            // sideburns
  const hairL = g(); blob(hairL, -0.1, 2.02, 0, 1.08, 1.2, 0.9, 14, 6, W, 0.3, Math.PI / 2);
  blob(hairL, -0.1, 2.02, 0, 1.08, 1.2, 0.9, 14, 4, W, -0.6, 0.35, Math.PI * 0.4, Math.PI * 1.6);
  loft(hairL, [[-0.4, 0.4, 0.92, -0.72], [0.8, 0.5, 0.98, -0.66], [1.9, 0.55, 0.94, -0.45]], 10, W, true, false);
  // headwear (head frame): conical hat, cap, helmet
  const hat = g(); loft(hat, [[2.5, 2.6, 2.6], [2.7, 1.9, 1.9], [3.25, 0.95, 0.95], [3.9, 0.08, 0.08]], 18, W, true, true);
  hat.box(-0.05, 1.0, -0.95, 0.05, 2.6, -0.9, [0.6, 0.45, 0.3]); hat.box(-0.05, 1.0, 0.9, 0.05, 2.6, 0.95, [0.6, 0.45, 0.3]);
  const cap = g(); blob(cap, -0.08, 2.12, 0, 1.1, 1.16, 0.94, 14, 5, W, 0.2, Math.PI / 2);
  loft(cap, [[2.3, 0.62, 0.82, 1.32], [2.42, 0.56, 0.78, 1.28]], 10, W, true, true); blob(cap, -0.08, 3.28, 0, 0.15, 0.08, 0.15, 6, 3, [0.95, 0.78, 0.3]);
  const helm = g(); blob(helm, -0.05, 2.05, 0, 1.24, 1.28, 1.06, 14, 6, W, 0.0, Math.PI / 2);
  loft(helm, [[2.05, 1.27, 1.09], [2.18, 1.26, 1.08]], 14, W, true, false);
  helm.box(1.12, 2.12, -0.55, 1.32, 2.42, 0.55, [0.12, 0.16, 0.2]);
  for (const z of [-0.8, 0.8]) helm.box(-0.1, 0.9, z - 0.05, 0.1, 2.05, z + 0.05, [0.15, 0.15, 0.16]);
  const lid = g(); for (const sd of [-1, 1]) lid.box(0.9, 1.93, sd * 0.33 - 0.16, 0.97, 2.11, sd * 0.33 + 0.16, W);   // closed eyelids (a blink)
  const eyes = g(); eyes.box(0.88, 1.92, 0.2, 0.98, 2.1, 0.46, W); eyes.box(0.88, 1.92, -0.46, 0.98, 2.1, -0.2, W);
  // zombie extras (fixed colours, drawn untinted): blood and wounds on the torso (two patterns),
  // ribs showing through a torn side, an open mouth with dark sunken eyes; ragged shirt hem and a
  // tank's bulk take the shirt colour
  const blood = [0.32, 0.03, 0.03], blood2 = [0.2, 0.02, 0.02], bone = [0.78, 0.72, 0.6];
  const zgA = g(); blob(zgA, 1.02, 2.4, 0.55, 0.2, 0.75, 0.55, 8, 5, blood); blob(zgA, 1.2, 4.7, -0.7, 0.16, 0.5, 0.45, 8, 4, blood2); blob(zgA, -0.96, 3.2, 0.2, 0.2, 0.9, 0.7, 8, 5, blood);
  blob(zgA, 0.75, 3.3, -1.25, 0.42, 0.75, 0.32, 8, 5, blood2); for (let k = 0; k < 3; k++) zgA.box(0.55, 2.95 + k * 0.32, -1.5, 1.0, 3.07 + k * 0.32, -1.36, bone);
  const zgB = g(); blob(zgB, 1.1, 3.6, -0.3, 0.2, 1.1, 0.7, 8, 5, blood); blob(zgB, 1.08, 1.5, 0.6, 0.18, 0.5, 0.5, 8, 4, blood2); blob(zgB, 0.2, 5.6, 1.7, 0.6, 0.45, 0.35, 8, 4, blood);
  blob(zgB, 0.75, 3.3, 1.25, 0.42, 0.75, 0.32, 8, 5, blood2); for (let k = 0; k < 3; k++) zgB.box(0.55, 2.95 + k * 0.32, 1.36, 1.0, 3.07 + k * 0.32, 1.5, bone);
  const zrag = g();
  for (let k = 0; k < 16; k++) {
    const a0 = k / 16 * TAU, a1 = (k + 1) / 16 * TAU, am = (a0 + a1) / 2, L = 0.55 + (hash3(k, 3, 9) % 100) / 100 * 0.9;
    const P0 = [Math.cos(a0) * 1.04, 0.75, Math.sin(a0) * 1.56], P1 = [Math.cos(a1) * 1.04, 0.75, Math.sin(a1) * 1.56], T = [Math.cos(am) * 1.12, 0.75 - L, Math.sin(am) * 1.66], n = [Math.cos(am), 0, Math.sin(am)];
    zrag.tri(P0, T, P1, W, n); zrag.tri(P0, P1, T, W, [-n[0], 0, -n[2]]);
  }
  const zbulk = g(); blob(zbulk, -0.25, 5.5, 0, 1.45, 1.25, 2.45, 12, 7, W); blob(zbulk, 0.35, 2.2, 0, 1.45, 1.7, 1.85, 12, 7, W);
  const zmouth = g(); zmouth.box(0.96, 1.08, -0.3, 1.07, 1.4, 0.3, [0.07, 0.01, 0.01]); zmouth.box(0.97, 1.36, -0.26, 1.08, 1.42, 0.26, [0.85, 0.8, 0.62]);
  for (const z of [-0.33, 0.33]) zmouth.box(0.86, 1.86, z - 0.2, 0.9, 2.16, z + 0.2, [0.12, 0.06, 0.06]);
  // ---- clothes for the outfits (FITS) ----
  const wideLeg = gg => loft(gg, [[0.75, 1.34, 1.3, 0], [-0.4, 1.36, 1.3, 0.05], [-1.6, 1.3, 1.24, 0.07], [-2.9, 1.2, 1.16, 0.05], [-4.35, 1.12, 1.1]], 12, W, false, true);
  const thighW = g(); wideLeg(thighW);
  const thighC = g(); wideLeg(thighC);
  for (const z of [-1.2, 1.2]) { blob(thighC, 0.05, -2.5, z, 0.72, 0.95, 0.24, 8, 5, W); thighC.box(-0.62, -1.62, z - 0.27, 0.62, -1.42, z + 0.27, W); }   // cargo pockets with flaps
  const shinW = g(); loft(shinW, [[0.3, 1.12, 1.1], [-1.3, 1.1, 1.08], [-2.6, 1.08, 1.06], [-3.8, 1.12, 1.1]], 12, W, true, true);
  const shorts = g(); loft(shorts, [[0.8, 1.34, 1.32], [-0.6, 1.38, 1.32, 0.04], [-2.4, 1.32, 1.26, 0.06]], 12, W, false, true);
  const sock = g(); loft(sock, [[-1.7, 0.5, 0.48], [-3.0, 0.46, 0.43], [-3.75, 0.46, 0.43]], 10, W, true, false);
  // knee boots with a chunky heel and platform; pumps with a thin heel (the body is lifted by `lift`)
  const boot = g(); loft(boot, [[0.05, 0.68, 0.64], [-1.3, 0.72, 0.64, -0.12], [-2.4, 0.62, 0.56, -0.04], [-3.6, 0.58, 0.54]], 12, W, true, false);
  blob(boot, 0.62, -4.02, 0, 1.44, 0.42, 0.56, 12, 6, W); blob(boot, -0.25, -3.98, 0, 0.6, 0.47, 0.52, 10, 5, W); blob(boot, 1.55, -4.1, 0, 0.6, 0.34, 0.54, 10, 4, W);
  boot.box(0.3, -4.85, -0.54, 2.15, -4.25, 0.54, W); boot.box(-0.85, -4.95, -0.46, 0.25, -4.25, 0.46, W);
  const heelS = g(); blob(heelS, 0.5, -3.95, 0, 1.2, 0.36, 0.44, 12, 6, W); blob(heelS, 1.55, -4.55, 0, 0.62, 0.24, 0.4, 10, 4, W); blob(heelS, -0.2, -3.9, 0, 0.5, 0.42, 0.42, 10, 5, W);
  heelS.box(-0.5, -4.98, -0.12, -0.22, -4.2, 0.12, W);
  // mini skirt and the dress's skirt hang from the hips
  const skirt = g(); loft(skirt, [[0.95, 1.16, 1.78], [0.2, 1.64, 2.32, 0.08], [-1.1, 1.8, 2.5, 0.1], [-2.25, 1.94, 2.66, 0.1]], 18, W, true, false);
  const dressSk = g(); loft(dressSk, [[0.95, 1.16, 1.78], [0.2, 1.6, 2.3, 0.08], [-0.8, 1.72, 2.4, 0.1], [-1.9, 1.68, 2.36, 0.1], [-3.0, 1.62, 2.3, 0.1]], 18, W, true, false);
  // a woman's torso and hips: narrower shoulders and waist, bust, wider hips
  const torsoF = g(); loft(torsoF, [[0.5, 0.96, 1.6], [1.6, 0.84, 1.2, 0.03], [2.9, 0.88, 1.24, 0.08], [4.0, 0.96, 1.42, 0.1], [5.0, 0.98, 1.6, 0.06], [5.85, 0.88, 1.74, 0], [6.4, 0.7, 1.4, -0.06], [6.9, 0.45, 0.54]], 14, W, true, true);
  for (const z of [-0.6, 0.6]) blob(torsoF, 0.55, 4.55, z, 0.48, 0.5, 0.52, 10, 6, W);
  for (const z of [-0.8, 0.8]) blob(torsoF, -0.6, 5.0, z, 0.38, 0.8, 0.7, 8, 5, W);
  const hipsF = g(); loft(hipsF, [[-1.3, 1.16, 1.92, -0.05], [-0.5, 1.26, 1.96, -0.08], [0.4, 1.04, 1.68, -0.02], [1.1, 0.92, 1.5]], 14, W, true, true);
  blob(hipsF, -0.8, -0.5, -0.66, 0.66, 0.82, 0.8, 8, 5, W); blob(hipsF, -0.8, -0.5, 0.66, 0.66, 0.82, 0.8, 8, 5, W);
  // crop top over that torso (bare midriff below it)
  const crop = g(); loft(crop, [[3.35, 0.95, 1.36], [4.0, 1.03, 1.5, 0.1], [5.0, 1.05, 1.67, 0.06], [5.85, 0.95, 1.81, 0], [6.4, 0.76, 1.46, -0.06], [6.95, 0.49, 0.58]], 14, W, true, true);
  for (const z of [-0.6, 0.6]) blob(crop, 0.59, 4.55, z, 0.52, 0.54, 0.56, 10, 6, W);
  // hoodie: the hood bunched behind the neck, front pocket, cords; open jacket with collar over a
  // tee panel; polo collar; long sleeves over the forearm
  const hood = g(); blob(hood, -0.85, 6.55, 0, 0.72, 0.6, 1.35, 12, 6, W); blob(hood, -0.3, 6.9, 0, 0.6, 0.35, 1.15, 10, 4, W);
  blob(hood, 1.02, 1.9, 0, 0.14, 0.8, 1.2, 10, 5, W); for (const z of [-0.35, 0.35]) hood.box(1.05, 4.6, z - 0.05, 1.18, 6.2, z + 0.05, W);
  const jacket = g(); loft(jacket, [[0.25, 1.14, 1.68], [1.6, 1.12, 1.58, 0.04], [2.9, 1.26, 1.72, 0.1], [4.1, 1.38, 1.86, 0.16], [5.1, 1.36, 2.04, 0.1], [5.85, 1.14, 2.2, 0], [6.4, 0.9, 1.76, -0.06], [6.9, 0.62, 0.76]], 14, W, true, true);
  loft(jacket, [[6.55, 0.74, 0.88, -0.1], [7.25, 0.72, 0.84, -0.16]], 12, W, false, false);
  for (const z of [-1.0, 1.0]) jacket.box(0.6, 4.8, z - 0.55, 1.5, 5.4, z + 0.55, W);   // chest pockets
  const teeF = g(); blob(teeF, 1.36, 3.6, 0, 0.14, 2.9, 0.55, 8, 6, W);
  const collar = g(); loft(collar, [[6.45, 0.64, 0.8, -0.04], [6.95, 0.62, 0.76, -0.08]], 12, W, false, false); collar.box(0.95, 5.2, -0.16, 1.12, 6.6, 0.16, W);
  const sleeveL = g(); loft(sleeveL, [[0.35, 0.58, 0.56], [-0.6, 0.62, 0.6, 0.02], [-1.6, 0.52, 0.5], [-2.55, 0.45, 0.43]], 10, W, true, true);
  // sunglasses (head frame), and long straight hair down the back
  const shades = g(), sg = [0.04, 0.04, 0.05];
  for (const sd of [-1, 1]) { const zz = sd < 0 ? [-0.54, -0.12] : [0.12, 0.54]; shades.box(0.93, 1.9, zz[0], 1.01, 2.15, zz[1], sg); shades.box(-0.15, 2.08, sd * 0.86 - 0.04, 0.95, 2.14, sd * 0.86 + 0.04, sg); }
  shades.box(0.95, 2.06, -0.12, 1.0, 2.12, 0.12, sg);
  const hairXL = g(); blob(hairXL, -0.1, 2.02, 0, 1.08, 1.2, 0.9, 14, 6, W, 0.3, Math.PI / 2);
  blob(hairXL, -0.1, 2.02, 0, 1.08, 1.2, 0.9, 14, 4, W, -0.6, 0.35, Math.PI * 0.4, Math.PI * 1.6);
  loft(hairXL, [[-3.4, 0.3, 0.9, -0.9], [-1.6, 0.42, 1.0, -0.82], [0.0, 0.5, 1.0, -0.72], [1.0, 0.55, 0.98, -0.6], [1.9, 0.55, 0.94, -0.45]], 12, W, true, false);
  for (const z of [-0.86, 0.86]) loft(hairXL, [[-1.6, 0.22, 0.2, 0.25, z * 1.05], [0.2, 0.26, 0.2, 0.3, z], [1.7, 0.3, 0.2, 0.2, z * 0.95]], 8, W, true, false);   // locks in front of the shoulders
  const N = 360;
  PM.thighW = glInst(thighW, N); PM.thighC = glInst(thighC, N); PM.shinW = glInst(shinW, N); PM.shorts = glInst(shorts, 80); PM.sock = glInst(sock, 80);
  PM.boot = glInst(boot, 80); PM.heelS = glInst(heelS, 80); PM.skirt = glInst(skirt, 60); PM.dressSk = glInst(dressSk, 60);
  PM.torsoF = glInst(torsoF, N); PM.hipsF = glInst(hipsF, N); PM.crop = glInst(crop, 120); PM.hood = glInst(hood, 80); PM.jacket = glInst(jacket, 80); PM.teeF = glInst(teeF, 80);
  PM.collar = glInst(collar, 80); PM.sleeveL = glInst(sleeveL, 200); PM.shades = glInst(shades, 120); PM.hairXL = glInst(hairXL, N);
  PM.thigh = glInst(thigh, N * 2); PM.shin = glInst(shin, N * 2); PM.shoe = glInst(shoe, N * 2); PM.hips = glInst(hips, N); PM.torso = glInst(torso, N);
  PM.uarm = glInst(uarm, N * 2); PM.farm = glInst(farm, N * 2); PM.head = glInst(head, N); PM.hair = glInst(hair, N); PM.hairL = glInst(hairL, N);
  PM.zgA = glInst(zgA, 160); PM.zgB = glInst(zgB, 160); PM.zrag = glInst(zrag, 300); PM.zbulk = glInst(zbulk, 40); PM.zmouth = glInst(zmouth, 300);
  PM.face = {}; for (const k in faces) PM.face[k] = glInst(faces[k], k === 'calm' ? N + 60 : N);
  PM.hat = glInst(hat, 60); PM.cap = glInst(cap, 40); PM.helm = glInst(helm, 80); PM.eyes = glInst(eyes, 120); PM.lid = glInst(lid, 160);
  PM.gun = {}; PM.blade = {}; vkModels();   // 6zzo-vukhi.js, 6zzo2-dangvukhi.js
  rigModels();   // the rigged body (3l-body.js)
  rpInit();
}
// person() options for whatever is in the hands: a gun, or a blade with swing 1 (just started) .. 0
// eases a body's gun between lowered (0) and raised (1) over about a fifth of a second
function raiseGun(e, want) {
  const t = G.t, d = clamp(t - (e._guT === undefined ? t : e._guT), 0, 0.1); e._guT = t;
  if (e._gu === undefined) e._gu = want ? 1 : 0;
  e._gu = clamp(e._gu + (want ? d : -d) / (want ? 0.18 : 0.35), 0, 1);
  return e._gu;
}
function heldWeapon(k, swing) { return !k || k === 'fist' ? {} : k === 'phep' ? { act: G.t < TNP.castT ? 'give' : undefined } : WEAP[k].melee || WEAP[k].throw ? { blade: k, swing } : { gun: k }; }
const POLE = k => k === 'spear' || k === 'pigknife';   // long weapons held in both hands
const WHITE3 = [1, 1, 1];
// guns sit in the right hand at chest height, a little to the right of the body
// the gun meshes are drawn at GUN_S of their size, so they are real size next to the body
const GUN_Y = 15.5, GUN_SIDE = 2.5, GUN_S = 0.5, GUN_X = { pistol: 6.4, smg: 5.3, shotgun: 6.4, rifle: 5.3 };
// visual muzzle position (the simulation still traces from the body's centre line)
function muzzleAt(x, y, ang, tip) { const ca = Math.cos(ang), sa = Math.sin(ang), t = tip || 13; return { x: x + ca * t - sa * GUN_SIDE, y: y + sa * t + ca * GUN_SIDE }; }
const _B = new Float32Array(12), _Lc = new Float32Array(12), _O = new Float32Array(12);
function partAt(mesh, ox, oy, oz, yaw, swing, roll, col, e, sc) { m34(_Lc, ox, oy, oz, yaw, swing, roll, sc || 1); m34mul(_O, _B, _Lc); instPushM(mesh, _O, col[0], col[1], col[2], e || 0); }
// two-segment limb: upper part from the joint (yaw, swing), lower part from the end of the upper
// one, bent further by `bend` (knees bend backward: pass a negative bend)
function limb(up, low, extra, x, y, z, yaw, swing, bend, len, cUp, cLow, cExtra) {
  partAt(up, x, y, z, yaw, swing, 0, cUp);
  const s2 = Math.sin(swing) * len, kx = x + Math.cos(yaw) * s2, ky = y - Math.cos(swing) * len, kz = z + Math.sin(yaw) * s2;
  partAt(low, kx, ky, kz, yaw, swing + bend, 0, cLow);
  if (Array.isArray(extra)) { for (const e of extra) if (e) partAt(e[0], kx, ky, kz, yaw, swing + bend, 0, e[1]); }
  else if (extra) partAt(extra, kx, ky, kz, yaw, swing + bend, 0, cExtra);
}
const STARS = [];
const _lookCache = new WeakMap();
// per-look extras that the look objects do not carry: long hair, shoe colour
function lookExtra(look) {
  let e = _lookCache.get(look);
  if (!e) { const h = hashStr((look.shirt || '') + (look.skin || '') + (look.pants || '') + (look.hair || '')); e = { h, long: h % 3 === 0, shoe: rgb01(SHOES[(h >>> 3) % SHOES.length]), tall: 0.95 + ((h >>> 7) % 11) / 100, blink: 2.6 + ((h >>> 11) % 23) / 10, bo: ((h >>> 5) % 97) / 10 }; _lookCache.set(look, e); }
  return e;
}
function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// Only actors already due to recover may start standing. The physics timer
// remains authoritative, including for a teammate being helped back up.
const VO_RISING = new WeakSet();
function fallOf(e, down, pedestrian = false) {
  if (!down) {
    if (e._dn >= 0) VO_RISING.delete(e.look);
    e._dn = -1;
    return 1;
  }
  if (!(e._dn >= 0) || e._dn > G.t) e._dn = G.t;
  const cfg = GAME_CONFIG.impact, fall = clamp((G.t - e._dn) / cfg.fall, 0, 1);
  let remaining;
  if (e === P) {
    if (!G.over && P.hp > 0) remaining = P.downT;
  } else if (pedestrian || e.kind === 'mate' && e.state === 'down') remaining = e.downT;
  else if (e.state !== 'down' && e.state !== 'dead' && e.knockT > 0) remaining = e.knockT;
  if (e.look && remaining > 0 && remaining < cfg.stand) {
    VO_RISING.add(e.look);
    return Math.min(fall, smooth01(remaining, 0, cfg.stand));
  }
  VO_RISING.delete(e.look);
  return fall;
}
// pose: 'walk' | 'down' | 'wait' | 'ride' | 'pass' | 'zombie' | 'zdead'
function person(look, x, z, a, pose, phase, moving, o) {
  o = o || {};
  { const ez = o.ez !== undefined ? o.ez : elevLow(x, z); if (ez) o = Object.assign({}, o, { y: (o.y || 0) + ez, ez: 0, _ez: ez }); }   // tầng đường (1i-elev.js)
  if (RIG_ON && PM.seg && pose !== 'zombie' && pose !== 'zdead') return personRig(look, x, z, a, pose, phase, moving, o);   // 3l-body.js
  if (RIG_ON && PM.seg && CHIBI.on) { o.zb = true; if (o.sink) o.y = (o.y || 0) + o.sink; return personRig(look, x, z, a, pose === 'zdead' ? 'down' : 'zwalk', phase, pose === 'zombie', o); }   // box zombies
  if (RIG_ON && PM.seg && ZM3.on) { o.sfz = zmPick(look, o.zv); if (o.sink) o.y = (o.y || 0) + o.sink; return personRig(look, x, z, a, pose === 'zdead' ? 'down' : 'zwalk', phase, pose === 'zombie', o); }   // 3w3-zombie.js
  const lie = pose === 'down' || pose === 'zdead';
  const F = look.fit ? FITS[look.fit] : null;
  const ex0 = lookExtra(look);
  // o.vary: passers-by are not all the same height (0.95-1.05)
  const s = (o.scale || (F && F.fem ? 0.94 : 1)) * (o.vary ? ex0.tall : 1), skin = rgb01(look.skin), shirt = rgb01(look.shirt), pants = rgb01(look.pants), ex = lookExtra(look);
  let y = (o.y || 0) + (F && F.lift && pose !== 'ride' && pose !== 'pass' ? F.lift * s : 0), pitch = 0, roll = o.roll || 0;
  // o.fall 0..1: the body topples over its feet (accelerating like a real fall) before it lies flat
  const fall = lie && o.fall !== undefined ? o.fall * o.fall : 1;
  if (lie) { y = (o.y || 0) * (1 - fall) + (2.2 * s + (o.sink || 0) + (o._ez || 0)) * fall; pitch = -Math.PI / 2 * fall; }
  else if (pose === 'ride' || pose === 'pass') { pitch = -0.1; }
  else if (pose === 'zombie') pitch = o.zk === 'runner' ? -0.4 : o.zk === 'tank' ? -0.14 : -0.24;
  const act = lie ? null : o.act, emo = o.emo || 'calm';
  // crouching with hands over the head: hips drop and move back over the feet
  if (act === 'cower') { pitch = -0.35; y -= 2.4 * s; x -= Math.cos(a) * 5.4 * s; z -= Math.sin(a) * 5.4 * s; }
  else if (act === 'fist') pitch = -0.08;
  // o.crouch: hips drop over bent knees; o.lean: [forward, sideways] tilt of the whole body
  if (o.crouch && !lie) y -= 2.6 * s;
  if (o.lean && !lie) { pitch -= o.lean[0]; roll += o.lean[1]; }
  else if (emo === 'sad' && pose === 'walk') pitch = -0.06;
  // walking: the body rises over each step and the hips roll from foot to foot; standing: slow
  // breathing and a shift of weight now and then
  const still = !lie && pose === 'walk' && !moving && !o.air && !o.crouch && !act;
  if (!lie && pose === 'walk' && moving && !o.air) { y += Math.abs(Math.cos(phase)) * 0.32 * s; roll += Math.sin(phase) * 0.028; }
  else if (still) { const tb = G.t + ex0.bo; y += Math.sin(tb * 1.6) * 0.05 * s; roll += Math.sin(tb * 0.37) * 0.022; }
  m34(_B, x, y, z, a, pitch, roll, s);
  let legA = 0, armL = 0, armR = 0, armYaw = 0, yawL, yawR, kneeL = 0.05, kneeR = 0.05, elbL = 0.12, elbR = 0.12, legL, legR;
  const cph = Math.cos(phase);
  if (lie) { legA = 0.15 + (1 - fall) * 0.35; kneeL = kneeR = 0.05 + (1 - fall) * 0.5; armL = armR = 2.6 * fall + (1 - fall) * 1.3; elbL = elbR = 0.2 + (1 - fall) * 0.4; }
  else if (pose === 'ride' || pose === 'pass') { legA = 1.35; kneeL = kneeR = 1.45; armL = armR = pose === 'ride' ? 1.0 : 0.25; elbL = elbR = pose === 'ride' ? 0.35 : 1.0; armYaw = pose === 'ride' ? -0.1 : 0; }
  else if (pose === 'zombie') {
    // walker: shambles on a limp, one arm reaching, the other hanging; runner: lunges with
    // flailing arms; tank: heavy arms swinging low and wide
    const zk = o.zk || 'walker', zv = o.zv || 0, sn = Math.sin(phase);
    if (zk === 'runner') {
      legA = moving ? sn * 0.75 : 0; kneeL = 0.3 + (moving ? 1.0 * Math.max(0, cph) : 0); kneeR = 0.3 + (moving ? 1.0 * Math.max(0, -cph) : 0);
      armL = 1.1 + sn * 0.55; armR = 1.1 - sn * 0.55; elbL = elbR = 0.45; armYaw = -0.15;
    } else if (zk === 'tank') {
      legA = moving ? sn * 0.3 : 0; kneeL = 0.3 + (moving ? 0.35 * Math.max(0, cph) : 0); kneeR = 0.3 + (moving ? 0.35 * Math.max(0, -cph) : 0);
      armL = 0.35 - sn * 0.3; armR = 0.35 + sn * 0.3; elbL = elbR = 0.5; armYaw = -0.3;
    } else {
      legA = moving ? sn * 0.38 : 0; kneeL = 0.2 + (moving ? 0.45 * Math.max(0, cph) : 0); kneeR = 0.2 + (moving ? 0.45 * Math.max(0, -cph) : 0);
      const reach = 1.4 + Math.sin(phase * 0.7) * 0.1, hang = 0.2 + Math.sin(phase + 1) * 0.15;
      if (zv & 1) { armL = reach; armR = hang; elbL = 0.1; elbR = 0.35; } else { armL = hang; armR = reach; elbL = 0.35; elbR = 0.1; }
    }
  }
  else if (moving) { legA = Math.sin(phase) * 0.6; kneeL = 0.12 + 0.8 * Math.max(0, cph); kneeR = 0.12 + 0.8 * Math.max(0, -cph); armL = -Math.sin(phase) * 0.5; armR = -armL; elbL = 0.3 + 0.25 * Math.max(0, -armL); elbR = 0.3 + 0.25 * Math.max(0, -armR); }
  yawL = yawR = armYaw;
  // gun in the right hand, left hand steadying it from below
  let spearX = 0;
  // o.up 0..1: 0 = gun held low in front ("low ready", muzzle toward the ground), 1 = raised to aim
  const gup = o.gun ? (o.up === undefined ? 1 : o.up) : 1, gdn = 1 - gup;
  if (o.gun) { armL = 1.42 - gdn * 0.75; armR = 1.48 - gdn * 0.8; yawL = 0.62 - gdn * 0.12; yawR = 0; elbL = elbR = gdn * 0.6; }
  else if (POLE(o.blade)) { const th = o.swing > 0 ? Math.sin(Math.min(1, o.swing) * Math.PI) : 0; armL = 1.3; armR = 1.2 + th * 0.3; yawL = 0.5; yawR = 0; spearX = th * 10; elbL = elbR = 0; }
  else if (o.blade) { armR = 0.35 + 2.35 * clamp(o.swing || 0, 0, 1); elbR = 0; }
  else if (o.punch) { armR = 1.55; elbR = 0; }
  else if (o.wave || act === 'wave') { armR = 2.7 + Math.sin((o.tm || phase) * 6) * 0.25; elbR = 0.5; }
  // body language of passers-by (o.act from pedMind; o.tm is a clock for gestures while standing)
  let nod = 0;
  const tm = o.tm || 0;
  if (act === 'cower') { legA = 1.65; kneeL = kneeR = 1.7; armL = armR = 2.45; elbL = elbR = 2.1; yawL = yawR = 0.35; nod = 0.45; }
  else if (act === 'hands') { armL = armR = 2.85 + Math.sin(tm * 3) * 0.05; elbL = elbR = 0.35; yawL = yawR = -0.3; nod = -0.05; }
  else if (act === 'fist') { armR = 2.15 + Math.sin(tm * 10) * 0.3; elbR = 1.5; yawR = -0.15; nod = -0.12; }
  else if (act === 'phone') { armR = 0.4; elbR = 2.55; yawR = 0.4; nod = 0.05; }
  else if (act === 'salute') { armR = 2.2; elbR = 2; }
  else if (act === 'gym') { armL = armR = (0.5 - 0.5 * Math.cos((o.tm || 0) * 2.2)) * 3; }
  else if (act === 'pray') { armL = armR = 0.6; elbL = elbR = 1.9; yawL = yawR = 0.55; nod = 0.3; }
  else if (act === 'text') { armL = 0.45; armR = 0.5; elbL = elbR = 1.25; yawL = yawR = 0.35; nod = 0.4; }
  else if (act === 'talk') { armR = 0.45 + Math.max(0, Math.sin(tm * 2.3)) * 0.45; elbR = 1.1 + Math.sin(tm * 3.1) * 0.25; armL = 0.15; nod = Math.sin(tm * 1.7) * 0.08; }
  else if (act === 'cover') { armL = armR = 2.35; elbL = elbR = 2.3; yawL = yawR = 0.45; nod = 0.15; }
  else if (!lie && pose === 'walk') {
    if (emo === 'sad') { nod = 0.3; armL *= 0.5; armR *= 0.5; }
    else if (emo === 'happy') nod = -0.08;
    else if (emo === 'scared' && moving) { armL = armL * 1.5 + 0.3; armR = armR * 1.5 + 0.3; elbL = elbR = 1.1; nod = 0.1; }
  }
  // arms hanging at rest sway a little with the breath
  if (still && !o.gun && !o.blade && !o.punch && !o.wave) { const tb = G.t + ex0.bo; armL = 0.05 + Math.sin(tb * 1.6) * 0.02; armR = 0.05 + Math.sin(tb * 1.6 + 0.4) * 0.02; elbL = elbR = 0.18; yawL = yawR = -0.06; }
  if (o.air) { legA = 0.75; kneeL = kneeR = 1.0; armL = armR = 0.5; yawL = yawR = 0.3; }
  else if (o.crouch && !lie) { const sw = moving ? Math.sin(phase) * 0.22 : 0; legA = 0.85; kneeL = 1.6 + sw; kneeR = 1.6 - sw; }
  const legs = (pose === 'ride' || pose === 'pass' || o.air || act === 'cower' || (o.crouch && !lie));
  legL = legA; legR = legs ? legA : -legA;
  // a zombie walker drags one leg: short stiff steps on that side
  if (pose === 'zombie' && (o.zk || 'walker') === 'walker') { if ((o.zv || 0) & 2) { legL *= 0.45; kneeL = 0.08; } else { legR *= 0.45; kneeR = 0.08; } }
  // legs: thigh 4.3 long, the knee bends the shin backward
  // the outfit (FITS): which leg, foot, hip and torso shapes, and in which colours
  const lg = F && F.legs, bareLeg = lg === 'shorts' || lg === 'skirt' || lg === 'dress', wide = lg === 'wide';
  const TH = wide ? (F.cargo ? PM.thighC : PM.thighW) : PM.thigh, SN = wide ? PM.shinW : PM.shin, legC = bareLeg ? skin : pants;
  const footM = F && F.heels ? PM.heelS : F && F.boots ? PM.boot : PM.shoe, footC = F && (F.heels || F.boots || F.shoe) ? rgb01(F.heels || F.boots || F.shoe) : ex.shoe;
  const feet = F && F.sock ? [[footM, footC], [PM.sock, rgb01(F.sock)]] : footM, hz = F && F.fem ? 1.05 : 1.0;
  limb(TH, SN, feet, 0, 8.6, -hz, legs ? -0.12 : 0, legL, -kneeL, 4.3, legC, legC, footC);
  limb(TH, SN, feet, 0, 8.6, hz, legs ? 0.12 : 0, legR, -kneeR, 4.3, legC, legC, footC);
  if (lg === 'shorts') { partAt(PM.shorts, 0, 8.6, -hz, legs ? -0.12 : 0, legL, 0, pants); partAt(PM.shorts, 0, 8.6, hz, legs ? 0.12 : 0, legR, 0, pants); }
  const top = F && F.top, bareArm = top === 'tank' || top === 'crop' || top === 'dress';
  partAt(F && F.fem ? PM.hipsF : PM.hips, 0, 8.6, 0, 0, 0, 0, lg === 'dress' ? shirt : pants);
  if (lg === 'skirt') partAt(PM.skirt, 0, 8.6, 0, 0, 0, 0, pants);
  else if (lg === 'dress') partAt(PM.dressSk, 0, 8.6, 0, 0, 0, 0, shirt);
  partAt(F && F.fem ? PM.torsoF : PM.torso, 0, 8.6, 0, 0, 0, 0, top === 'crop' ? skin : F && F.jacket ? rgb01(F.jacket) : shirt);
  const jk = F && F.jacket ? rgb01(F.jacket) : null;
  if (top === 'crop') partAt(PM.crop, 0, 8.6, 0, 0, 0, 0, shirt);
  else if (top === 'hoodie') partAt(PM.hood, 0, 8.6, 0, 0, 0, 0, shirt);
  if (jk) { partAt(PM.jacket, 0, 8.6, 0, 0, 0, 0, jk); partAt(PM.teeF, 0, 8.6, 0, 0, 0, 0, shirt); }
  if (F && F.collar) partAt(PM.collar, 0, 8.6, 0, 0, 0, 0, shirt);
  const zom = pose === 'zombie' || pose === 'zdead';
  if (zom) {
    partAt((o.zv || 0) & 4 ? PM.zgB : PM.zgA, 0, 8.6, 0, 0, 0, 0, WHITE3);
    partAt(PM.zrag, 0, 8.6, 0, 0, 0, 0, shirt);
    if (o.zk === 'tank') partAt(PM.zbulk, 0, 8.6, 0, 0, 0, 0, shirt);
  }
  // arms: upper arm 3.45 long, the elbow bends the forearm forward
  const sz = F && F.fem ? 2.2 : 2.45, armC = bareArm ? skin : jk || shirt, longS = jk || top === 'hoodie' ? PM.sleeveL : null;
  limb(PM.uarm, PM.farm, longS, 0, 15, -sz, yawL, armL, elbL, 3.45, armC, skin, armC);
  limb(PM.uarm, PM.farm, longS, 0, 15, sz, -yawR, armR, elbR, 3.45, zom && ((o.zv || 0) & 1) ? skin : armC, skin, armC);
  const hy = 15.6;
  if (pose === 'zombie') nod = o.zk === 'runner' ? 0.05 : 0.35;
  // a zombie's head lolls to one side
  const tilt = pose === 'zombie' ? (((o.zv || 0) & 1) ? 0.3 : -0.3) + Math.sin(phase * 0.5) * 0.08 : 0;
  // o.see: turns the head toward the player close by (passers-by, gang members, mates)
  let hyaw = 0;
  if (o.see && !lie && !zom && P.active) {
    const d = Math.hypot(P.x - x, P.y - z);
    if (d > 6 && d < 130) { const rel = wrapAng(Math.atan2(P.y - z, P.x - x) - a); if (Math.abs(rel) < 2.0) hyaw = clamp(rel, -1.0, 1.0) * clamp((130 - d) / 40, 0, 1); }
  }
  // first person: the player's own head would fill the view, so it is left out
  if (!o.fp) {
    partAt(PM.head, 0, hy, 0, hyaw, -nod, tilt, skin, o.headE || 0);
    if (zom) partAt(PM.zmouth, 0, hy, 0, hyaw, -nod, tilt, WHITE3);
    if (PM.face) partAt(PM.face[zom ? 'zombie' : PM.face[emo] ? emo : 'calm'], 0, hy, 0, hyaw, -nod, tilt, WHITE3);
    // a blink every few seconds (each person at their own rhythm); eyes shut when lying down
    if (!zom && (pose === 'down' || (G.t + ex0.bo) % ex0.blink < 0.12)) partAt(PM.lid, 0, hy, 0, hyaw, -nod, tilt, skin);
    if (o.helmet) partAt(PM.helm, 0, hy, 0, hyaw, -nod, 0, rgb01(o.helmet));
    else if (o.cap) { partAt(PM.cap, 0, hy, 0, hyaw, 0, 0, rgb01(o.capCol || '#1b2742')); partAt(PM.hair, 0, hy, 0, hyaw, -nod, 0, rgb01(look.hair)); }
    else if (look.hat) partAt(PM.hat, 0, hy, 0, hyaw, 0, 0, rgb01('#dcc68f'));
    else partAt(F ? (F.hair === 'xl' ? PM.hairXL : PM.hair) : ex.long ? PM.hairL : PM.hair, 0, hy, 0, hyaw, -nod, tilt, rgb01(look.hair));
    if (F && F.shades && !o.helmet) partAt(PM.shades, 0, hy, 0, hyaw, -nod, tilt, WHITE3);
  }
  if (o.eyes) partAt(PM.eyes, 0, hy, 0, hyaw, -nod, tilt, [1, 0.12, 0.1], 2.2);
  if (o.gun && PM.gun[o.gun]) {
    // lowered: the gun sits in the hands at the belly, muzzle tipped toward the ground ahead
    const gx = GUN_X[o.gun] || 6;
    partAt(PM.gun[o.gun], gx - gdn * (gx - 4.6), GUN_Y - gdn * 4.1, GUN_SIDE - gdn * 0.9, 0, -gdn * 0.62, 0, WHITE3, 0, GUN_S);
  }
  else if (POLE(o.blade)) partAt(PM.blade[o.blade], spearX - 2, 13.6, GUN_SIDE, 0, 0, 0, WHITE3);
  else if (o.blade && PM.blade[o.blade]) partAt(PM.blade[o.blade], 0, 15, 2.45, -yawR, armR, 0, WHITE3);
  if (pose === 'down' && !RP3.on) STARS.push([x + Math.cos(a) * 17 * s, z + Math.sin(a) * 17 * s]);
}

/* ---------- small pickups ---------- */
const IM = {};
function buildItemModels() {
  const g = () => new Geo(), dark = rgb01('#2b2d33');
  const h = g(); h.box(-4, -3, -4, 4, 3, 4, rgb01('#f4f4f0')); h.box(-1.2, -3.2, -4.2, 1.2, 3.2, 4.2, rgb01('#d62839')); h.box(-4.2, -1.2, -4.2, 4.2, 1.2, 4.2, rgb01('#d62839'));
  const ar = g(); ar.box(-1.6, -4.5, -4, 1.6, 4.5, 4, rgb01('#2f6fbf')); ar.box(-1.8, 2, -2.6, 1.8, 4.6, -1.4, rgb01('#1f4f8f')); ar.box(-1.8, 2, 1.4, 1.8, 4.6, 2.6, rgb01('#1f4f8f'));
  const am = g(); am.box(-3.5, -2.5, -2.5, 3.5, 2.5, 2.5, rgb01('#6b5a2a')); for (let k = -1; k <= 1; k++) am.box(k * 2 - 0.5, 2.5, -0.5, k * 2 + 0.5, 4, 0.5, rgb01('#e8c34a'));
  // a red envelope of lucky money, twice its real size: gold border, a blossom in a ring on the front, the flap on the back
  const lx = g(), LR = rgb01('#c4161c'), LD = rgb01('#9c0f14'), LG = rgb01('#f0c04a').concat(18); lx.box(-0.07, -1.62, -0.88, 0.07, 1.62, 0.88, LR);
  for (const s of [-1, 1]) {
    const f = (z0, y0, z1, y1, col, e) => lx.quad([s * e, y0, z0], [s * e, y0, z1], [s * e, y1, z1], [s * e, y1, z0], [s, 0, 0], col), n = [s, 0, 0];
    f(-0.78, -1.52, 0.78, -1.47, LG, 0.085); f(-0.78, 1.47, 0.78, 1.52, LG, 0.085); f(-0.78, -1.52, -0.73, 1.52, LG, 0.085); f(0.73, -1.52, 0.78, 1.52, LG, 0.085);
    if (s > 0) {
      const at = (r, a, x) => [x, 0.12 + Math.sin(a) * r, Math.cos(a) * r]; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = (k + 1) / 24 * TAU; lx.quad(at(0.5, a, 0.085), at(0.5, b, 0.085), at(0.57, b, 0.085), at(0.57, a, 0.085), n, LG); }
      for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * TAU / 5, c = at(0.24, a, 0); for (let i = 0; i < 8; i++) { const u = i / 8 * TAU, v = (i + 1) / 8 * TAU; lx.tri([0.088, c[1], c[2]], [0.088, c[1] + Math.sin(u) * 0.15, c[2] + Math.cos(u) * 0.15], [0.088, c[1] + Math.sin(v) * 0.15, c[2] + Math.cos(v) * 0.15], LG, n); } }
      f(-0.42, -0.86, 0.42, -0.8, LG, 0.085); f(-0.3, -1.02, 0.3, -0.97, LG, 0.085); f(-0.36, 1.12, 0.36, 1.18, LG, 0.085);
    } else { lx.tri([-0.09, 1.62, -0.88], [-0.09, 1.62, 0.88], [-0.09, 0.62, 0], LD, n); for (const q of [-1, 1]) lx.quad([-0.095, 1.62, 0.88 * q], [-0.095, 1.54, 0.88 * q], [-0.095, 0.56, 0], [-0.095, 0.64, 0], n, LG); for (let i = 0; i < 12; i++) { const u = i / 12 * TAU, v = (i + 1) / 12 * TAU; lx.tri([-0.1, 0.62, 0], [-0.1, 0.62 + Math.sin(u) * 0.16, Math.cos(u) * 0.16], [-0.1, 0.62 + Math.sin(v) * 0.16, Math.cos(v) * 0.16], LG, n); } }
  }
  const bx = g(); bx.box(-6, 0, -4, 6, 7, 4, rgb01('#3a3f4a')); bx.box(-1.5, 3, 4, 1.5, 5, 4.4, rgb01('#ffb23e'));
  const wd = rgb01('#6b4426');
  // weapon rack of an armory: a green crate with guns standing in a frame
  const rk = g(), olive = rgb01('#4b5a32'), oliveD = rgb01('#38432a');
  rk.box(-14, 0, -9, 14, 9, 9, olive); rk.box(-14.4, 8.6, -9.4, 14.4, 10, 9.4, oliveD); rk.box(-4, 3, 9, 4, 6, 9.4, rgb01('#e8c34a'));
  for (const x of [-12, 12]) rk.box(x - 1, 10, -1, x + 1, 30, 1, oliveD);
  rk.box(-13, 28, -1.2, 13, 30, 1.2, oliveD); rk.box(-13, 15, -1.2, 13, 16.5, 1.2, oliveD);
  for (let k = 0; k < 5; k++) { const x = -9 + k * 4.5; rk.box(x - 0.6, 11, -2.4, x + 0.6, 29, -1.2, dark); rk.box(x - 0.9, 11, -2.6, x + 0.9, 15, -1.2, k % 2 ? wd : dark); }
  IM.rack = glInst(rk, 12); IM.health = glInst(h, 30); IM.armor = glInst(ar, 20); IM.ammo = glInst(am, 50); IM.lixi = glInst(lx, 30); IM.box = glInst(bx, 2);
  vkItemModels();
  // a fallen bumper: a curved bar with the number plate
  const bmp = new Geo(); bodyLoft(bmp, [[-1.6, 0.2, 2.0, 9.6, 0.6, 0.05, 0.1], [0, 0.2, 2.1, 10, 0.7, 0.05, 0.1], [0.8, 0.4, 1.8, 8.4, 0.5, 0.05, 0.1]], W1, 3); bmp.box(0.7, 0.6, -2.6, 0.9, 1.6, 2.6, [0.95, 0.95, 0.9]);
  IM.bumper = glInst(bmp, 26);
  // supply crate (wood with metal straps), its parachute, and a plank barricade
  const wood = rgb01('#8a6236'), strap = [0.25, 0.27, 0.3];
  const cr = new Geo(); cr.box(-6, 0, -6, 6, 10, 6, wood); for (const z of [-4, 4]) cr.box(-6.15, -0.01, z - 0.6, 6.15, 10.15, z + 0.6, strap); cr.box(-6.15, 4.4, -6.15, 6.15, 5.6, 6.15, strap);
  IM.crate = glInst(cr, 6);
  // a bundle of explosive sticks with a timer box (the nest cave job) and the rock pile that seals the cave
  const chg = new Geo(), stick = rgb01('#b3261e'), tape = rgb01('#2a2622');
  for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3], [0, 0]]) chg.cyl(x, z, 0, 6, 1.25, 8, stick, stick);
  chg.box(-2.8, 1.6, -2.8, 2.8, 2.6, 2.8, tape); chg.box(-1.6, 6, -1.2, 1.6, 7.6, 1.2, [0.12, 0.13, 0.14]); chg.box(-1, 7.6, -0.4, 1, 8.2, 0.4, [1, 0.2, 0.15]);
  IM.charge = glInst(chg, 8);
  const rub = new Geo(), rc = [rgb01('#4f4a44'), rgb01('#3d3934'), rgb01('#5c564e')];
  for (let k = 0; k < 16; k++) { const a = k * 2.399, r = 4 + (k % 5) * 5, x = Math.cos(a) * r * 1.4, z = Math.sin(a) * r * 0.5, h = 20 - r * 0.55 + (k % 3) * 3, w = 7 + (k % 4) * 2; rub.rbox(x, z, a, w * 1.3, w, 0, Math.max(5, h), rc[k % 3]); }
  IM.rubble = glInst(rub, 2);
  const ch = new Geo(), seg = 12, R = 26, top = 46;
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, c = i % 2 ? [0.95, 0.95, 0.92] : rgb01('#e8562a');
    for (let r = 0; r < 3; r++) {
      const e0 = r / 3 * Math.PI / 2.3, e1 = (r + 1) / 3 * Math.PI / 2.3, p = (a, e) => [Math.cos(a) * Math.sin(e) * R, top + Math.cos(e) * 10 - 10 + (1 - Math.cos(e)) * -6, Math.sin(a) * Math.sin(e) * R];
      const A = p(a0, e0), B = p(a1, e0), C = p(a1, e1), D = p(a0, e1), m = [(A[0] + C[0]) / 2, 1, (A[2] + C[2]) / 2];
      ch.quad(A, B, C, D, m, c); ch.quad(A, D, C, B, [-m[0], -1, -m[2]], c);
    }
    if (i % 3 === 0) tube(ch, [0, 10, 0], [Math.cos(a0) * R * 0.75, top - 16, Math.sin(a0) * R * 0.75], 0.15, 0.15, 3, [0.85, 0.85, 0.85]);
  }
  IM.chute = glInst(ch, 6);
  const bar = new Geo();
  for (const z of [-14, 0, 14]) bar.box(-1.2, 0, z - 1.2, 1.2, 15, z + 1.2, rgb01('#5a3d22'));
  for (const y of [3.5, 8, 12.5]) bar.box(-0.6, y, -18, 0.6, y + 2.6, 18, wood);
  tube(bar, [0.8, 1.5, -16], [0.8, 14, 16], 0.9, 0.9, 4, rgb01('#7a5530'));
  IM.barricade = glInst(bar, 14);
  // marker cylinder (additive, bright at the bottom)
  const cy = new Geo();
  for (let k = 0; k < 28; k++) {
    const a0 = k / 28 * TAU, a1 = (k + 1) / 28 * TAU, c0 = [Math.cos(a0), Math.sin(a0)], c1 = [Math.cos(a1), Math.sin(a1)];
    cy.grow(4, 6); const i0 = cy.v(c0[0], 0, c0[1], [c0[0], 0, c0[1]], [1, 1, 1]); cy.v(c1[0], 0, c1[1], [c1[0], 0, c1[1]], [1, 1, 1]); cy.v(c1[0], 1, c1[1], [c1[0], 0, c1[1]], [0, 0, 0]); cy.v(c0[0], 1, c0[1], [c0[0], 0, c0[1]], [0, 0, 0]);
    cy.I.set([i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3], cy.ic); cy.ic += 6;
  }
  IM.cyl = glInst(cy, 12);
  // police helicopter
  const hb = new Geo(), navy = rgb01('#1f2b46');
  hb.box(-14, -6, -7, 14, 7, 7, navy, navy, true); hb.box(4, -4, -6, 15, 5, 6, rgb01('#9fc3e0'));
  hb.box(-46, -1.5, -1.5, -14, 2.5, 1.5, navy); hb.box(-48, -1, -0.6, -42, 10, 0.6, navy);
  for (const s2 of [-1, 1]) { hb.box(-12, -10, s2 * 7 - 0.6, 10, -9, s2 * 7 + 0.6, rgb01('#c9ced6')); hb.box(-6, -9, s2 * 6.4 - 0.4, -4, -6, s2 * 6.4 + 0.4, rgb01('#c9ced6')); hb.box(4, -9, s2 * 6.4 - 0.4, 6, -6, s2 * 6.4 + 0.4, rgb01('#c9ced6')); }
  hb.box(-2, 7, -1, 2, 10, 1, rgb01('#30343c'));
  const rot = new Geo(); rot.box(-40, 0, -1.2, 40, 0.6, 1.2, rgb01('#2a2c30')); rot.box(-1.2, 0, -40, 1.2, 0.6, 40, rgb01('#2a2c30'));
  IM.heli = glMesh(hb); IM.rotor = glMesh(rot);
}

/* ---------- quad batches ---------- */
const QB = {};
function buildBatches() {
  QB.decN = glQuads(1600); QB.decA = glQuads(700); QB.billN = glQuads(900); QB.billA = glQuads(1200); QB.beam = glQuads(160); QB.wet = glQuads(900);
  // static: light pools, lamp halos, sign glows
  QB.pools = glQuads(lights.length + 40);
  const warm = rgb01('#e9a65e');
  for (const Lt of lights) { const c = Lt.warm ? rgb01('#ffbf6e') : warm; qPush(QB.pools, Lt.x, 0.6, Lt.y, 0, Lt.r * 2.2, Lt.r * 2.2, ...atCell(AT.pool), c[0] * 0.55, c[1] * 0.55, c[2] * 0.55, 1); }
  for (const z of paintZones) qPush(QB.pools, z.x, 0.6, z.y, 0, 160, 160, ...atCell(AT.pool), 0.6, 0.2, 0.4, 1);
  for (const r of regions) if (r.pumps) { const x = (r.in.x0 + r.in.x1) / 2, y = r.in.y0 + 115; qPush(QB.pools, x, 0.6, y, 0, 300, 220, ...atCell(AT.pool), 0.55, 0.58, 0.62, 1); }
  QB.halo = glQuads(LAMPHALO.length + SIGNGLOW.length + 10);
  for (const h of LAMPHALO) qPush(QB.halo, h.x, h.y, h.z, h.s, ...atCell(AT.soft), 0, 1, 1, 0.78, 0.5, 0.5);
  for (const s of SIGNGLOW) qPush(QB.halo, s.x, s.y, s.z, s.s, ...atCell(AT.soft), 0, 1, s.c[0], s.c[1], s.c[2], 0.35);
  // traffic light lamps: static transforms, colours updated per frame
  const lamp = new Geo(); lamp.box(-0.5, -1.7, -1.7, 0.5, 1.7, 1.7, [1, 1, 1]);
  QB.sig = glInst(lamp, SIGLAMPS.length * 3 + 3);
  for (const s of SIGLAMPS) for (let k = 0; k < 3; k++) instPush(QB.sig, s.x, 43 - k * 4.6, s.z, s.a, 0, 0, 1, 0.2, 0.2, 0.2, 0);
  QB.sigCount = QB.sig.count;
  // keep full copies: each frame only the ones in view are sent to the GPU (cullStatic)
  for (const q of [QB.pools, QB.halo]) { q.all = q.data.slice(0, q.count * QN); q.allN = q.count; q.count = 0; }
  QB.sig.all = QB.sig.data.slice(0, QB.sigCount * 16); QB.sig.count = 0;
}
// static quads (light pools on the ground, lamp halos): copy only those inside the view
function cullStatic(q, cell) {
  if (!q.all) return;
  const A = q.all, d = q.data; let n = 0;
  for (let i = 0; i < q.allN; i++) {
    const k = i * QN, r = cell ? Math.max(A[k + 4], A[k + 5]) * 0.75 : A[k + 3] * 1.5;
    if (!sphereVisible(A[k], A[k + 1], A[k + 2], r)) continue;
    d.set(A.subarray(k, k + QN), n * QN); n++;
  }
  q.count = n; q.dirty = true;
}
const SIG_COL = [[1, 0.18, 0.22], [1, 0.82, 0.2], [0.2, 1, 0.5]], SIG_ON = ['r', 'y', 'g'];
// traffic lights: only those in view are drawn
function updateSignalLamps() {
  const d = QB.sig.data, A = QB.sig.all, night = R3.night;
  let k = 0, j = 0;
  for (const s of SIGLAMPS) {
    if (!sphereVisible(s.x, 38, s.z, 9)) { j += 3; continue; }
    const st = signalState(s.s.node, s.s.axis);
    for (let i = 0; i < 3; i++, k++, j++) {
      d.set(A.subarray(j * 16, j * 16 + 12), k * 16);
      const c = SIG_COL[i], o = k * 16 + 12;
      if (st === SIG_ON[i]) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 1.4 + night * 1.2; } else { d[o] = c[0] * 0.18; d[o + 1] = c[1] * 0.18; d[o + 2] = c[2] * 0.18; d[o + 3] = 0; }
    }
  }
  QB.sig.count = k;
}

// four wheels: rolling with the distance driven (v.odo), front ones turned by the steering.
// Upright they sit on the road; rolling over (or a wreck) they follow the body.
const _Wb = new Float32Array(12), _Wl = new Float32Array(12), _Wo = new Float32Array(12);
function carWheels(v, M, lift, roll) {
  const free = v.flip || v.upside || v.wreck || (v.type === 'moto' && v.wh > 0.01);
  m34(_Wb, v.x, free ? lift : (v.ez || 0) + (v._el || 0), v.y, v.a, free ? v._pitch : v._ep || 0, free ? roll : v._er || 0, 1);
  const st = v.wreck ? 0 : clamp(v.steer || 0, -1, 1) * 0.5, odo = v.odo || 0, tm = v.wreck ? 0.3 : 1;
  // painted wheels (garage): the hub's grey (0.55) is tinted toward the chosen colour
  const rim = v.rim ? (v._rk === v.rim ? v._r3 : (v._rk = v.rim, v._r3 = rgb01(v.rim).map(c => clamp(c / 0.55, 0.25, 1.8)))) : W1;
  for (const w of M.wl) {
    m34(_Wl, w.x, w.y, w.z, w.x > 0 ? st : 0, -odo / w.r, 0, 1);
    if (v.tyreWear) tyrePose(v,_Wl);
    m34mul(_Wo, _Wb, _Wl); instPushM(M.wheel, _Wo, tm * rim[0], tm * rim[1], tm * rim[2], 0);
  }
}
/* ---------- open doors and the people inside a van ---------- */
const _Db = new Float32Array(12), _Dl = new Float32Array(12), _Do = new Float32Array(12);
function drawDoors3(v, M, lift, roll, col) {
  m34(_Db, v.x, lift, v.y, v.a, v._pitch, roll, 1);
  for (let i = 0; i < M.doors.length; i++) {
    const d = M.doors[i], o = v.dr.o[i] || 0; if (o < 0.01) continue;
    const e = o * o * (3 - 2 * o);
    instPushM(d.hole, _Db, 1, 1, 1, 0);
    if (d.kind === 'slide') m34(_Dl, d.x1 - d.len * 0.97 * Math.max(0, (e - 0.25) / 0.75), 0, d.s * (d.hz + 0.9 * Math.min(1, e * 4)), 0, 0, 0, 1);
    else m34(_Dl, d.x1, 0, d.s * (d.hz - 0.25), -d.s * 1.15 * e, 0, 0, 1);
    m34mul(_Do, _Db, _Dl);
    instPushM(d.P, _Do, col[0], col[1], col[2], 0); instPushM(d.T, _Do, 1, 1, 1, 0);
  }
}
// who sits where: the driver, then the gang riders / the player's mates / the soldiers carried
const VAN_DRV = { shirt: '#3d4a5c', pants: '#2c3e50', skin: '#d9a77f', hair: '#1a1410' };
function vanRiders(v) {
  const out = [], mo = m => ({ look: m.look, o: m.mil ? { helmet: '#4f5d35' } : m.capCol ? { cap: true, capCol: m.capCol } : {} });
  // riding as a passenger: the teammate at the wheel (seat 0), the player beside them (seat 1)
  const pd = v.driver === 'mate' && P.car === v && PASS.m && PASS.m.inCar === v ? PASS.m : null;
  if (pd) out.push(mo(pd));
  if (v.driver === 'player' || pd) out.push({ seat: pd ? 2 : 0, look: P.look, o: { fp: fpDraw(), cap: NN.uni || G.gang >= 0 || !!G.own, capCol: NN.uni ? '#4b5a32' : G.own && OWN.def ? OWN.def.cap : G.gang >= 0 ? GANG_DEFS[G.gang].cap : null } });
  if (v.riders && v.riders.length) for (const e of v.riders) out.push({ look: e.look, o: e.crew ? { cap: !e.boss && !e.look.bare, capCol: e.crew.def.cap } : e.capCol ? { cap: true, capCol: e.capCol } : {} });
  for (const m of mates) if (m.inCar === v && m !== pd) out.push(mo(m));
  if (v.taxi && P.car === v) { return [{ look: v.story[0], o: {} }, { seat: 2, look: P.look, o: { fp: fpDraw() } }]; }   // the player's taxi (6zz2-dienthoai.js)
  if (v.story) for (const L of v.story) out.push({ look: L, o: {} });   // the story's people in the car (6y-story.js)
  if (v.unq) for (const it of v.unq) { const e = it.e; if (e.inCar === v && !out.some(r => r.look === e.look)) out.push({ look: e.look, o: e.crew ? { cap: !e.boss && !e.look.bare, capCol: e.crew.def.cap } : {} }); }
  const troop = v.troop || 0;
  if (troop > 0) {
    if (v.driver === 'ai' && !out.length) out.push({ look: v.army ? SOLDIER_SEAT[0] : drvLook(v), o: v.army ? { helmet: '#4f5d35' } : {} });
    for (let k = 0; k < troop && out.length < VAN_SEATS.length; k++) out.push({ look: v.army ? SOLDIER_SEAT[k % SOLDIER_SEAT.length] : VAN_DRV, o: v.army ? { helmet: '#4f5d35' } : {} });
  }
  if (v.driver === 'ai' && !out.length) { const gp = v.gangPatrol !== undefined && v.gangPatrol !== null ? GANG_DEFS[v.gangPatrol] : null; out.push({ look: drvLook(v), o: Object.assign(gp ? { cap: true, capCol: gp.cap } : v.type === 'police' ? { cap: true, capCol: '#1a2236' } : {}, v.shot ? { act: v.shot.act, emo: v.shot.emo, tm: v.shot.t } : null) }); }
  return out;
}
// the NPC at the wheel: the same look for the same car (from its id, not the game's random numbers)
function drvLook(v) {
  if (v._dl) return v._dl;
  const h = k => hash3(v.id, k, 77), gp = v.gangPatrol !== undefined && v.gangPatrol !== null ? GANG_DEFS[v.gangPatrol] : null;
  const skin = SKINS[h(1) % SKINS.length], hair = HAIRS[h(2) % HAIRS.length];
  return (v._dl = v.type === 'police' ? copLook() : gp ? { shirt: gp.shirt, pants: gp.pants, skin, hair } : v.troop || v.army ? VAN_DRV : { shirt: SHIRTS[h(3) % SHIRTS.length], pants: PANTS[h(4) % PANTS.length], skin, hair });
}
const SOLDIER_SEAT = ['#4b5a32', '#56653a', '#4f5d35'].map((c, k) => ({ shirt: c, pants: '#3a4428', skin: ['#d9a77f', '#c68e62', '#e2b48c'][k], hair: '#111' }));
function drawVanRiders3(v, lift, roll) {
  const cb0 = xeOf(v) || xeInside(v) ? xeCab(v) : null, cb = (!cb0 || !cb0.mr) && v === P.car && cockpitShown() && mtCab(v) || cb0, M = cb || VM[v.model] || VM[v.type], SEATS = M && M.seats || VAN_SEATS, sy = M && M.seats ? M.seatY : -0.3, sc = M && M.seats ? M.seatS : undefined;
  if (dist(v.x, v.y, cam.x, cam.y) > (M && M.seats ? (LOWEND ? 300 : 480) : 700)) return;
  const list = vanRiders(v); if (!list.length) return;
  const ca = Math.cos(v.a), sa = Math.sin(v.a), up = Math.sin(v._ep || 0), rt = Math.sin(v._er || 0), lean = up || rt ? [-(v._ep || 0), 0] : null;   // they lean with the car on a slope
  // a rider with r.seat keeps that seat (the player beside a teammate driver: the right front seat);
  // the others fill the free seats in order
  const fixed = list.filter(r => r.seat !== undefined).map(r => r.seat);
  if (cb && cb.mr) { cb.mr.sw = clamp(v.steer || 0, -1, 1) * 0.7; if (cb.mrF) cb.mrF.sw = cb.mr.sw; }   // the hands turn with the wheel
  for (let k = 0, q = 0; k < list.length; k++) {
    const r = list[k];
    let n = r.seat; if (n === 2 && P.pass && v === P.car && SEATS !== VAN_SEATS) n = Math.min(PASS.seat || 1, SEATS.length - 1);
    if (n === undefined) { while (fixed.indexOf(q) >= 0) q++; n = q++; }
    if (n >= SEATS.length || (r.o.fp && !cb)) continue;
    const [sx, sz] = SEATS[n];
    person(r.look, v.x + ca * sx - sa * sz, v.y + sa * sx + ca * sz, v.a, n === 0 ? 'ride' : 'pass', 0, false, Object.assign({ ez: 0, y: lift + sy - (r.o.fp && n === 0 ? 0.7 : 0) + up * sx - rt * sz, roll, scale: sc, lean, mr: cb ? r.o.fp && cb.mrF || cb.mr : undefined, hz: cb ? (r.o.fp && n === 0 && cb.mr ? clamp((cb.mrF || cb.mr).bar[0] - sx - 4.8, 0.4, 2.4) : 0.4) : undefined }, r.o));
  }
}
/* ---------- per-frame gathering ---------- */
const _XLm = { f: 0, r: 0, lfk: 1, c: W1 };
// Select the body language for this frame without overwriting simulation
// actions (in particular hands-up, cowering and the job state machine).
function streetPose(p,o) {
  if (p.state==='down' || o.gun || o.blade || o.held || o.vo || o.wave || o.act==='hands' || o.act==='cower') return o;
  o.pedestrian=true;
  const J=p.state==='job' && p.job, cfg=GAME_CONFIG.streetLife;
  const face=(x,y)=>{o.see=false; o.look=wrapAng(Math.atan2(y-p.y,x-p.x)-p.a);};
  const event=p.notice, elapsed=event ? G.t-event.t : -1;
  if (elapsed>=0 && elapsed<cfg.glance) {
    face(event.x,event.y);
    o.look*=1-smooth01(elapsed,cfg.recoil,cfg.glance);
    o.flinch=event.k*(1-smooth01(elapsed,cfg.recoil*0.33,cfg.recoil));
    o.act=o.flinch>0.01 ? 'flinch' : p.act==='run' ? 'run' : 'watch';
    return o;
  }
  if (o.emo==='surprised' && p.next && p.panicT>0) {
    face(p.nx,p.ny); o.act='flinch'; o.flinch=0.62; return o;
  }
  if (J) {
    if (J.ben && J.V.k==='coffee') {
      if (J.stage==='listen') o.act='listen';
      if (J.stage==='pour') o.act='pour';
      if (J.stage==='carry') o.act='carryCup';
      if (J.stage==='collect') o.act='collectCup';
      if (J.stage==='break') o.act='sipCoffee';
    }
    if (J.V && J.V.k==='cafe') {
      if (o.act==='drink') o.act='sipCoffee';
      const order=J.service;
      if (order && order.stage==='serve') {
        o.handoff=true;
        // The cup only changes hands once, near the midpoint of the reach.
        o.hasCup=(o.act==='collectCup')===(order.t<=GAME_CONFIG.service.handoff*0.5);
      }
    }
    if (J.attend) face(J.attend.x,J.attend.y);
    else if (o.act && (J.ben || o.act==='serve' || o.act==='pour' || o.act==='cook')) o.see=false;
  } else if (p.exchange && p.holdT>0 && o.act==='talk') {
    face(p.lx,p.ly);
    if (p.exchange.stopped || (G.t>=p.exchange.switchAt)!==p.answers) o.act='listen';
  }
  if (o.act==='text' || o.act==='phone') o.see=false;
  return o;
}
function drawWorldDynamic() {
  const night = R3.night, dq = QB.decN, aq = QB.decA, bn = QB.billN, ba = QB.billA, beam = QB.beam;
  for (const k in VM) { const m = VM[k]; if (m.paint) { m.paint.count = m.trim.count = m.lf.count = m.lr.count = 0; if (m.wheel) m.wheel.count = 0; if (m.glass) m.glass.count = 0; if (m.doors) for (const d of m.doors) d.P.count = d.T.count = d.hole.count = 0; if (m.dz) { for (const q of m.dz) q.count = 0; m.crack.count = 0; } } else if (m.count !== undefined) m.count = 0; }
  for (const k in PM) { if (PM[k].count !== undefined) PM[k].count = 0; }
  for (const k in PM.gun) PM.gun[k].count = 0;
  for (const k in PM.blade) PM.blade[k].count = 0;
  for (const k in PM.face) PM.face[k].count = 0;
  for (const k in PM.seg) PM.seg[k].count = 0;
  for (const k in PM.sf) PM.sf[k].count = 0;
  for (const k in PM.bk) { if (k === 'face') { for (const f in PM.bk.face) PM.bk.face[f].count = 0; } else PM.bk[k].count = 0; }
  for (const k in IM) if (IM[k] && IM[k].count !== undefined) IM[k].count = 0;
  STARS.length = 0; ckReset(); rpReset(); xeTick(); xeReset();
  drawCsgt3(aq, ba, night);   // traffic police lights (6zb-csgt.js)
  const shadowA = 0.5 - night * 0.18;
  // vehicles (and the cars on show in the salon, 6zm-places.js)
  for (const v of showCars()) {
    const L = v.d.L;
    if (v.boat) { drawBoat3(v); continue; }   // 6zz-thuyen.js
    if (!inView(v.x, v.y, L + 20)) continue;
    const M = VM[v.model] || VM[v.type]; if (!M) continue;
    const vf = v.vf || 0, moto = v.type === 'moto', s = v.sus;
    // body on its springs (suspStep in 1-core.js); the wheels stay on the road
    const ez = (v.ez || 0) + (v._el || 0);   // the raised road or the hill under it (1i-elev.js, 1j-hill.js)
    QT.x = v._tx || 0; QT.y = v._ty || 0;
    v._pitch = (s ? (moto ? s.p * 0.4 : s.p) : 0) + (v._ep || 0);
    let roll = (s ? s.r : 0) + (v._er || 0), lift = (s && !moto ? s.y + (v.tip || 0) * v.d.W * 0.12 : 0) + ez;
    // a wheelie (6n-bikers.js): nose up about the back wheel, which stays on the road
    const whA = moto && v.wh > 0.01 ? v.wh * 0.42 : 0;
    if (whA) { v._pitch += whA; lift += Math.sin(whA) * L * 0.42; }
    if (v.wreck || v.fallen) roll = moto ? 1.3 : 0.05;   // v.fallen: a bike dropped by its shot rider (6za-carshot.js)
    if (v.flip) { roll += v.flip.r * v.flip.side; lift = flipLift(v) + ez; }
    const col = v.wreck ? [0.17, 0.15, 0.14] : (v._c3 && v._c3k === v.color ? v._c3 : (v._c3k = v.color, v._c3 = rgb01(v.color)));
    const on = !!v.driver && !v.dead, tm = v.wreck ? 0.35 : 1;
    const pc = v.mud > 0.03 && !v.wreck ? mudPaint(v, col) : col;   // 6zz5-phohon.js
    const X = xeOf(v), inFit = xeInside(v) && xeFit(v);   // a real-looking body (3z2-xethat.js); from inside, the shared cabin takes the place of the plain one
    if (!X && inFit) { m34(_XB, v.x, lift, v.y, v.a, v._pitch, roll, 1); xeOwn(M.paint, _XB, pc[0], pc[1], pc[2], 0); }
    else if (!X) { instPush(M.paint, v.x, lift, v.y, v.a, v._pitch, roll, 1, pc[0], pc[1], pc[2], 0);
    if (!inFit) instPush(M.trim, v.x, lift, v.y, v.a, v._pitch, roll, 1, tm, tm, tm, 0); }
    const fb = on ? (night > 0.3 ? 1.8 : 0.45) : 0.12, braking = on && v.throttle < -0.2 && vf > 5, rb = on ? (braking ? 2.2 : night > 0.3 ? 0.9 : 0.3) : 0.1, lm = lampMode(v, night), lmK = lm.k, lmHi = lm.hi, lmC = lampCol(v), fbL = on ? (lmHi ? 3.2 : night > 0.3 || lmK > 0 ? (lmK > 0 ? 1.8 : 0.12) : v === P.car && LAMPK.mode === 'off' ? 0.12 : 0.45) : fb;   // kinds of light: 6t-lamps.js
    // broken lights: flickering when the end is hurt, dark when it is smashed
    const Dz = v.dmgZ, lfk = Dz ? (Dz[0] > 0.7 ? 0 : Dz[0] > 0.45 ? (Math.sin(G.t * 37 + v.id) > 0.2 ? 1 : 0.1) : 1) : 1, lrk = Dz && Dz[1] > 0.7 ? 0 : 1;
    if (X) { _XLm.f = v.wreck ? 0 : fbL * lfk; _XLm.r = v.wreck ? 0 : rb * lrk; _XLm.lfk = lfk ? 1 : 0.35; _XLm.c = lmC; xeDraw(v, X, lift, roll, pc, _XLm); }
    else { instPush(M.lf, v.x, lift, v.y, v.a, v._pitch, roll, 1, (lfk ? 1 : 0.35) * lmC[0], (lfk ? 1 : 0.35) * lmC[1], (lfk ? 1 : 0.35) * lmC[2], v.wreck ? 0 : fbL * lfk); instPush(M.lr, v.x, lift, v.y, v.a, v._pitch, roll, 1, 1, 1, 1, v.wreck ? 0 : rb * lrk); }
    if (Dz && M.dz && !X) {
      for (let z = 0; z < 4; z++) if (Dz[z] > 0.22) { const k = 1 - 0.3 * Dz[z]; instPush(M.dz[z], v.x, lift, v.y, v.a, v._pitch, roll, 1, col[0] * k, col[1] * k, col[2] * k, 0); }
      if (Dz[0] > 0.3) instPush(M.crack, v.x, lift, v.y, v.a, v._pitch, roll, 1, 1, 1, 1, 0);
    }
    if (v.model === 'truck_fire') fireLamps(v, lift);
    if (v.type === 'police' && !v.wreck) {
      const ph = Math.floor(G.t * 7 + v.flash) % 2, sl = v.siren ? (ph ? 2.6 : 0.15) : 0.1, sr2 = v.siren ? (ph ? 0.15 : 2.6) : 0.1;
      const sh = X ? lift + X.C.sir : lift; instPush(VM.sirL, v.x, sh, v.y, v.a, v._pitch, roll, 1, 1, 1, 1, sl); instPush(VM.sirR, v.x, sh, v.y, v.a, v._pitch, roll, 1, 1, 1, 1, sr2);
      if (v.siren) { const c = ph ? [1, 0.18, 0.22] : [0.25, 0.45, 1]; qPush(aq, v.x, ez + 0.7, v.y, 0, 150, 150, ...atCell(AT.soft), c[0], c[1], c[2], 0.35 + night * 0.45); }
    }
    if (on && lmHi && lfk > 0.5 && !v.flip) lampGlare3(v, L, moto, night, ba);
    // turn signals of the NPC drivers (2-game.js sets v.blink) and of the player (v.sig, 6t-lamps.js): amber, front and back corners on that side
    const sigs = v.driver === 'ai' ? v.blink : v === P.car ? v.sig : 0;
    if (sigs && on && !v.wreck && (G.t * 1.6 + v.id * 0.13) % 1 < 0.5) for (const sg of sigs === 2 ? [-1, 1] : [sigs]) {
      const c0 = Math.cos(v.a), s0 = Math.sin(v.a), hw = v.d.W / 2 - 1, rx = -s0 * hw * sg, ry = c0 * hw * sg;
      for (const f of moto ? [0.5] : [0.5, -0.5]) qPush(aq, v.x + c0 * (L * f - 2 * Math.sign(f)) + rx, ez + (moto ? 7 : 5.5), v.y + s0 * (L * f - 2 * Math.sign(f)) + ry, 0, 9, 9, ...atCell(AT.soft), 1, 0.55, 0.05, 0.95);
    }
    if (M.wheel && !X) carWheels(v, M, lift, roll);
    if (M.glass && !X) instPush(M.glass, v.x, lift, v.y, v.a, v._pitch, roll, 1, 1, 1, 1, 0);
    if (v.dr && M.doors && !X) drawDoors3(v, M, lift, roll, v.wreck ? [0.17, 0.15, 0.14] : col);
    if ((X ? X.seats && X.near : M.glass || v === P.car && cockpitShown()) && !v.wreck) drawVanRiders3(v, lift, roll);
    if (v === P.car && !moto && cockpitShown()) drawCockpit3(v);   // 3u-cockpit.js
    if (v.amb && !v.wreck && !X) instPush(VM.ambX, v.x, lift, v.y, v.a, v._pitch, roll, 1, 1, 1, 1, 0);
    qPush(dq, v.x, ez + 0.45, v.y, v.a, L * 1.12, v.d.W * 1.5, ...atCell(AT.shadow), 0, 0, 0, shadowA);
    if (on && night > 0.05 && !v.flip && lfk > 0.5) {
      const mf = lampMode(v, night).fog, len = (moto ? 150 : 215) * (lmHi ? 1.7 : mf ? 0.6 : 1), wid = (moto ? 84 : 132) * (mf ? 1.35 : 1), cx = v.x + Math.cos(v.a) * (L / 2 - 4 + len / 2), cy = v.y + Math.sin(v.a) * (L / 2 - 4 + len / 2);
      const flat = slopeFit(v, len);   // the glow lies along the slope; it fades where the road ahead bends away from it
      if (lmK > 0.02 && flat > 0.02) qPush(aq, cx, slopeZ(v, cx, cy) + 0.65, cy, v.a, len, wid, ...atCell(AT.cone), lmC[0], lmC[1], lmC[2], (v._spotF === R3.frame ? 0.3 : 0.55) * night * flat);
      lampFx3(v, L, moto, night, aq, braking && lrk > 0);   // 6t-lamps.js
    }
    if (v.dead && !v.wreck) { const fl = 0.7 + Math.random() * 0.3; qPush(aq, v.x, ez + 0.7, v.y, 0, 170, 170, ...atCell(AT.pool), 1, 0.55, 0.2, 0.5 * fl); }
    // riders
    if (moto && !v.wreck) {
      const ca = Math.cos(v.a), sa = Math.sin(v.a), MR = v.driver === 'player' && fpDraw() ? motoFp(motoRide(v)) : motoRide(v);
      if (v.driver === 'player' || v.driver === 'ai' || v.driver === 'remote' || v.driver === 'mate') {
        const look = v.driver === 'player' ? P.look : v.rider.look || { shirt: v.rider.shirt, pants: '#2c3e50', skin: '#d9a77f', hair: '#1a1410' };
        // a Trẻ Trâu rider swinging or throwing from the saddle shows the weapon (v.rider.e: the gang member)
        const re = v.driver === 'ai' && v.rider.e, ro = re && re.swingT > 0 ? heldWeapon(re.weapon, re.swingT / 0.24) : {};
        person(look, v.x + ca * MR.x, v.y + sa * MR.x, v.a, 'ride', 0, false, Object.assign(ro, { ez: 0, mr: MR, hz: motoHz(MR), y: ez + MR.y + Math.sin(v._ep || 0) * MR.x + (whA ? Math.sin(whA) * (L * 0.42 + MR.x) : 0), roll, lean: MR.lean || whA || v._ep ? [(MR.lean || 0) - whA * 0.9 - (v._ep || 0) * 0.8, 0] : null, helmet: v.driver === 'player' ? P.helmOn ? '#1d1d1f' : undefined : v.rider.helmet, fp: v.driver === 'player' && fpDraw() }, v.shot ? { act: v.shot.act, emo: v.shot.emo, tm: v.shot.t } : null));
      }
      if (v.passenger) {
        const pe = v.passenger.e, po = pe ? heldWeapon(pe.weapon, pe.swingT > 0 ? pe.swingT / 0.24 : 0) : {};
        const me = !!v.passenger.me;   // the player on the back, a teammate driving (6m-doors.js)
        if (me) Object.assign(po, heldWeapon(P.weapon, P.swingT / 0.24), { fp: fpDraw() });
        person(me ? P.look : v.passenger.look || { shirt: v.passenger.shirt || '#e9e4d8', pants: '#2c3e50', skin: '#e2b48c', hair: '#1a1410' }, v.x + ca * MR.px, v.y + sa * MR.px, v.a, 'pass', 0, false, Object.assign(po, { ez: 0, mr: MR, y: ez + MR.py + Math.sin(v._ep || 0) * MR.px + (whA ? Math.sin(whA) * (L * 0.42 + MR.px) : 0), roll, lean: MR.lean || whA ? [(MR.lean || 0) * 0.5 - whA * 0.9, 0] : null, helmet: v.passenger.e || v.passenger.bare ? v.passenger.helmet : v.passenger.helmet || '#e8e4da' }));
      }
    }
  }
  QT.x = QT.y = 0;
  // people
  for (const p of peds) {
    if (!inView(p.x, p.y, 30)) continue;
    const moving = p.foe ? p.foe.mv : p.state === 'walk' || p.state === 'cross' || p.state === 'run' || p.state === 'return';
    const stand = p.holdT > 0, rainy = G.rain > 0.3 && !p.act && moving && !stand && p.pers !== 'brave' && !ZG.on;
    const J = p.state === 'job' ? p.job : null;
    if (p.jk && p.state === 'jacked') { const K = p.jk; person(p.look, p.x, p.y, p.a, K.pose, p.phase, K.mv, { ez: p.ez || 0, y: K.y, scale: K.s, lean: K.lean, helmet: K.helm, act: K.act, emo: 'scared', tm: G.t }); continue; }   // dragged out (6zzg-lenxe.js)
    if (J) { person(p.look, p.x, p.y, p.a, J.sit ? 'pass' : J.dance && !J.mv ? 'dance' : 'walk', p.phase, J.mv, streetPose(p,{ ...J.o, ez: p.ez || 0, y: J.sit ? (J.hi ? CL_SIT_HI : J.sy !== undefined ? J.sy : CL_SIT) : J.y || 0, fl: J.sit ? J.fl || (J.hi ? 3.7 : 0) : undefined, act: J.dance ? null : p.act, emo: p.emo, tm: G.t + p.phase, vary: !J.sit, see: !J.sit, job: J.role || 'job', bare: hatOff(p) })); qPush(dq, p.x, (p.ez || 0) + 0.5, p.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, shadowA * 0.9); continue; }
    person(p.look, p.x, p.y, p.a, p.state === 'down' ? 'down' : 'walk', p.phase, moving && !stand, streetPose(p,{ ez: p.ez || 0, fall: fallOf(p, p.state === 'down', true), wave: p.role === 'customer' && p.state === 'wait', act: rainy ? 'cover' : p.act, emo: p.emo, tm: G.t + p.phase, vary: true, see: true, vo: p.foe ? voOf(p) : undefined }));
    QT.x = p._gx || 0; QT.y = p._gy || 0; qPush(dq, p.x, (p.ez || 0) + 0.5, p.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, shadowA * 0.9); QT.x = QT.y = 0;
  }
  xomDraw(dq, shadowA);   // the neighbours (6zzz3-xomlang.js)
  if (!ZG.on) for (const c of CONTACTS) if (inView(c.x, c.y, 30) && !(c.id === 'truy' && STORY.actors.length)) { person(c.look, c.x, c.y, c.a, 'walk', G.t * 2, false, { who: c.who, see: true, wave: Math.sin(G.t * 1.3 + c.x) > 0.6 }); qPush(dq, c.x, 0.5, c.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, shadowA); }
  drawCombatBodies3();
  drawAllies3();
  drawRemotePeds3();
  if (P.active && !P.car && !(KARA.on && !KARA.outdoor) && !biAiming()) {
    const down = P.downT > 0;
    const air = P.z > 0.5, sit = !!CLP.sit && !CLP.sit.inside && !CLP.sit.bi && !down, dance = KARA.on && !down;
    const sc = P.sc && (P.board || P.alight || P.jack) && !down ? P.sc : null;   // getting in or out (6zzg-lenxe.js)
    if (sc) person(P.look, P.x, P.y, P.a, sc.pose, P.phase, sc.mv, Object.assign({ ez: P.ez || 0, y: sc.y, scale: sc.s, fp: fpDraw(), tm: G.t, cap: !sc.o.helmet && (NN.uni || G.gang >= 0 || !!G.own), capCol: NN.uni ? '#4b5a32' : G.own && OWN.def ? OWN.def.cap : G.gang >= 0 ? GANG_DEFS[G.gang].cap : null }, sc.o));
    else if (!vkZoomed() && !CAM.hide) person(P.look, P.x, P.y, fpDraw() && !sit ? mtYaw() : (P.aiming && !down ? P.aim : P.a) - (DV.b ? dvTurn(DV.b.m, dvMine().swing) : 0), down ? 'down' : dance ? 'dance' : sit ? 'pass' : 'walk', P.phase, Math.hypot(P.vx, P.vy) > 3.5 && !air, Object.assign(heldWeapon(down ? null : KQ.sh ? 'rifle' : P.weapon, P.swingT / 0.24), WEAP[P.weapon].blade ? dvMine() : null, { me: G.t - (P.hitAt || -99) > 10, ez: P.ez || 0, fall: fallOf(P, down), helmet: P.helmOn ? '#1d1d1f' : undefined, leo: leoPoseK(), vo: down || sit || air || dance || LEO.cl ? undefined : voMine(), y: sit ? (CLP.sit.hi ? CL_SIT_HI : CLP.sit.sy !== undefined ? CLP.sit.sy : CL_SIT) : P.z, fl: sit ? CLP.sit.hi ? 3.7 : 0 : undefined, air: air && !down, jp: down || sit ? null : jumpPose(), rdy: G.fightT > G.t, fp: fpDraw(), up: fpDraw() ? 1 : P.gunUp, kb: SUNG.gk, re: sungRe(), pump: sungPump(), dr: CLP.drunk > 0.12 ? CLP.drunk : 0, cap: NN.uni || G.gang >= 0 || !!G.own, capCol: NN.uni ? '#4b5a32' : G.own && OWN.def ? OWN.def.cap : G.gang >= 0 ? GANG_DEFS[G.gang].cap : null, crouch: P.crouch && !down, act: CLP.actT > 0 && !down && !(CLP.actAt > G.t) ? CLP.act : P.phoneT > 0 && !down && (!P.weapon || P.weapon === 'fist') ? 'phone' : undefined, lean: Math.abs(P.leanP) + Math.abs(P.leanR) > 0.01 ? [P.leanP, P.leanR] : null }));
    const ss = 16 * (1 - Math.min(0.5, P.z / 40));
    QT.x = P._gx || 0; QT.y = P._gy || 0; if (!AER.fly && !LEO.cl) qPush(dq, P.x, (P.ez || 0) + 0.5, P.y, 0, ss, ss, ...atCell(AT.shadow), 0, 0, 0, shadowA); QT.x = QT.y = 0;
  }
  for (const s of STARS) for (let k = 0; k < 3; k++) { const an = G.t * 5 + k * 2.1; qPush(bn, s[0] + Math.cos(an) * 5, 7 + Math.sin(an * 1.3), s[1] + Math.sin(an) * 5, 2.6, ...atCell(AT.star), 0, 1, 1, 0.88, 0.3, 1); }
  // skid marks
  const alphas = [0.42, 0.28, 0.16, 0.07];
  for (const s of skids) {
    QT.x = s.tx || 0; QT.y = s.ty || 0;
    const age = G.t - s.t; if (age > 34) continue;
    const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2; if (!inView(mx, my, 20)) continue;
    const a = alphas[age < 8 ? 0 : age < 16 ? 1 : age < 24 ? 2 : 3];
    qPush(dq, mx, (s.z || 0) + 0.4, my, Math.atan2(s.y1 - s.y0, s.x1 - s.x0), Math.hypot(s.x1 - s.x0, s.y1 - s.y0) + 1.2, 3.4, ...atCell(AT.skid), 0.06, 0.06, 0.07, a);
  }
  QT.x = QT.y = 0;
  while (skids.length && G.t - skids[0].t > 34) skids.shift();
  // bumpers that fell off lie in the road for a minute
  for (let k = droppedParts.length - 1; k >= 0; k--) {
    const b = droppedParts[k]; if (G.t - b.t > 60) { droppedParts.splice(k, 1); continue; }
    if (!inView(b.x, b.y, 20)) continue;
    const c = rgb01(b.col); instPush(IM.bumper, b.x, 0, b.y, b.a, 0, 0.12, b.w / 20, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, 0);
  }
  // blood and soot on the ground (grow in quickly, fade at the end)
  for (const st of stains) {
    if (!inView(st.x, st.y, st.r)) continue;
    const age = G.t - st.t, sc = st.kind === 'scorch', life = sc ? 90 : 40, a = Math.min(1, age * 6) * clamp((life - age) / 8, 0, 1), r = st.r * (sc ? 1 : st.grow ? Math.min(1, 0.12 + 0.88 * Math.sqrt(age / st.grow)) : Math.min(1, 0.35 + age * 2.5));
    if (sc) qPush(dq, st.x, (st.z || 0) + 0.35, st.y, st.a, r * 2, r * 2, ...atCell(AT.scorch), 0.04, 0.035, 0.03, a * 0.85);
    else if (st.grow) { const zb = st.kind === 'zblood'; qPush(dq, st.x, (st.z || 0) + 0.42, st.y, st.a, r * 2.1, r * 1.8, ...atCell(AT.splat), zb ? 0.08 : 0.13, zb ? 0.035 : 0.004, 0.008, a * 0.92); qPush(dq, st.x, (st.z || 0) + 0.43, st.y, st.a + 1.3, r * 1.3, r * 1.1, ...atCell(AT.soft), zb ? 0.07 : 0.1, 0.004, 0.006, a * 0.6); }
    else { const zb = st.kind === 'zblood'; qPush(dq, st.x, (st.z || 0) + 0.45, st.y, st.a, r * 2.4, r * 1.6, ...atCell(AT.splat), zb ? 0.1 : 0.17, zb ? 0.04 : 0.008, 0.01, a * 0.85); }
  }
  drawGhost3();
  nvDraw();   // quang gánh, cầu, hàng chở, múa lân, đào quất, pháo hoa (6zo, 6zp)
  drawParticles3();
  drawMarkers3();
  drawItems3();
  drawShots3();
  drawHeli3();
}
function drawParticles3() {
  const bn = QB.billN, ba = QB.billA, aq = QB.decA, dt = Math.min(0.05, R3.dt || 0.016);
  for (const p of parts) {
    if (!inView(p.x, p.y, 60)) continue;
    const a = p.life / p.max;
    if (p.h === undefined) { if (p.k === 'blood') { p.h = 10 + Math.random() * 3; p.vh = 10 + Math.random() * 35; } else p.h = p.k === 'smoke' ? 6 + Math.random() * 6 : p.k === 'debris' ? 4 : p.k === 'spark' ? 5 + Math.random() * 8 : p.k === 'puff' ? 11 : 3; }
    if (p.vh === undefined) p.vh = p.k === 'smoke' ? 12 + Math.random() * 10 : p.k === 'debris' ? 60 + Math.random() * 80 : p.k === 'spark' ? 20 + Math.random() * 40 : p.k === 'fire' ? 12 + Math.random() * 12 : 4;
    if (p.k === 'mist') { p.vx *= 1 - Math.min(1, dt * 5); p.vy *= 1 - Math.min(1, dt * 5); p.vh -= 12 * dt; }
    if (p.k === 'jet') p.vh -= 60 * dt; else if (p.k === 'conf') { p.vh += (-9 - p.vh) * Math.min(1, dt * 3); if (p.h < 0.4) { p.h = 0.4; p.vx = p.vy = 0; } }
    p.h += p.vh * dt; if (p.k === 'debris' || p.k === 'spark') { p.vh -= 260 * dt; if (p.h < 0.6) { p.h = 0.6; p.vh = 0; } }
    else if (p.k === 'blood') { p.vh -= 300 * dt; if (p.h < 0.3) { p.life = 0; continue; } }
    else if (p.k === 'shell') { p.vh -= 320 * dt; if (p.h < 0.4) { p.h = 0.4; p.vh = Math.abs(p.vh) > 18 ? -p.vh * 0.35 : 0; p.vx *= 0.5; p.vy *= 0.5; p.vr = (p.vr || 0) * 0.5; } }
    switch (p.k) {
      case 'smoke': { const n = 1 - R3.night * 0.55, g = (p.g === undefined ? 165 : p.g) / 255 * n, c = p.c; qPush(bn, p.x, p.z0 + p.h, p.y, p.r * 2.6, ...atCell(AT.smoke), p.x * 0.01, 1, c ? c[0] * n : g, c ? c[1] * n : g, c ? c[2] * n : g * 1.02, a * 0.5); break; }
      case 'fire': { const c = a > 0.6 ? [1, 0.88, 0.55] : a > 0.3 ? [1, 0.6, 0.24] : [0.8, 0.25, 0.12]; qPush(ba, p.x, p.z0 + p.h + 2, p.y, p.r * 2.2 * (0.6 + a * 0.6), ...atCell(AT.fire), 0, 1, c[0], c[1], c[2], a); break; }
      case 'flame': { const c = a > 0.55 ? [0.75, 0.88, 1] : [0.3, 0.45, 1]; qPush(ba, p.x, p.z0 + p.h, p.y, p.r * 2 * (0.45 + a * 0.75), ...atCell(AT.fire), 0, 1, c[0], c[1], c[2], a * 0.8); break; }
      case 'spark': { const s = (p.sz || 2.4) * (p.sz ? 0.5 + a * 0.6 : 1), w = a > 0.55; qPush(ba, p.x, p.z0 + p.h, p.y, s, ...atCell(AT.spark), 0, 1, 1, w ? 0.95 : 0.7, w ? 0.7 : 0.3, Math.min(1, a * 1.4)); break; }
      case 'ring': qPush(aq, p.x, p.z0 + 1, p.y, 0, (12 + (1 - a) * 140) * 2, (12 + (1 - a) * 140) * 2, ...atCell(AT.thin), 1, 0.85, 0.62, a); break;
      case 'debris': qPush(bn, p.x, p.z0 + p.h, p.y, 4, ...atCell(AT.debris), p.rot || 0, 1, 0.16, 0.15, 0.14, Math.min(1, a * 2)); break;
      case 'mist': { const c = rgb01(p.c), g = 1 - R3.night * 0.45; qPush(bn, p.x, p.z0 + p.h, p.y, p.r * (1 + (1 - a) * 2.4), ...atCell(AT.smoke), p.x * 0.03, 1, c[0] * g, c[1] * g, c[2] * g, a * 0.75); break; }
      case 'hit': qPush(ba, p.x, p.z0 + p.h, p.y, p.r * (0.6 + a * 0.6), ...atCell(AT.flash), p.x, 1, 1, 0.55, 0.4, a); break;
      case 'blood': { const c = rgb01(p.c); qPush(bn, p.x, p.z0 + p.h, p.y, p.r * 1.3, ...atCell(AT.disc), 0, 1, c[0], c[1], c[2], Math.min(1, a * 3)); break; }
      case 'shell': { const c = rgb01(p.c), k = 1 - R3.night * 0.65; qPush(bn, p.x, p.z0 + p.h, p.y, p.sz || 0.8, ...atCell(AT.box), p.rot || 0, 0.4, c[0] * k, c[1] * k, c[2] * k, Math.min(1, a * 4)); break; }
      case 'glow': qPush(aq, p.x, p.z0 + 0.9, p.y, 0, p.r * (0.6 + (1 - a) * 0.6), p.r * (0.6 + (1 - a) * 0.6), ...atCell(AT.soft), 1, 0.55, 0.2, a * (0.45 + R3.night * 0.5)); break;
      case 'jet': qPush(bn, p.x, p.z0 + p.h, p.y, p.r * (1 + (1 - a) * 1.6), ...atCell(AT.smoke), p.x, 1, 0.82, 0.92, 1, 0.55 + a * 0.35); break;
      case 'conf': { const c = rgb01(p.c); qPush(bn, p.x, p.z0 + p.h, p.y, 1.1, ...atCell(AT.box), G.t * 5 + p.x, 0.25 + 0.75 * Math.abs(Math.sin(G.t * 7 + p.y)), c[0], c[1], c[2], Math.min(1, a * 4)); break; }
      case 'puff': { const c = rgb01(p.c || '#d8d2c4'); qPush(bn, p.x, p.z0 + p.h, p.y, p.r * 2.6 * (1.7 - a * 0.7), ...atCell(AT.smoke), 0, 1, c[0], c[1], c[2], a * 0.8); break; }
      default: drawFxPart(p, a, dt, bn, ba, aq);   // fireball, smoke column, embers, flash, fire glow (6s-fire.js)
    }
  }
}
function drawMarkers3() {
  const aq = QB.decA, bn = QB.billN, t = G.t;
  if (G.state === 'title') return;
  const ringAt = (x, y, r, c, a) => { if (ringIn(x, y, r)) return; const k = (t * 0.8) % 1, z = elevLow(x, y); qPush(aq, x, 0.8 + z, y, 0, r * 2.2, r * 2.2, ...atCell(AT.ring), c[0], c[1], c[2], 0.9 * a); qPush(aq, x, 0.85 + z, y, 0, r * 2.2 * (1 + k * 0.6), r * 2.2 * (1 + k * 0.6), ...atCell(AT.thin), c[0], c[1], c[2], 0.5 * (1 - k) * a); };
  const amber = rgb01('#ffb23e'), pink = rgb01('#ff4f8b'), wp = rgb01('#ff6ad5');
  if (!ZG.on) {
    if (!G.mission) for (const c of CONTACTS) if (inView(c.x, c.y, 80)) { ringAt(c.x, c.y, 24, amber, 1); qPush(bn, c.x, 38 + Math.sin(t * 3) * 1.5, c.y, 9, ...atCell(AT['g_' + (c.g || c.id)]), 0, 1, 1, 1, 1, 1); qPush(QB.decA, c.x, 0.7, c.y, 0, 130, 130, ...atCell(AT.pool), 1, 0.65, 0.3, 0.35 + R3.night * 0.25); }
    for (const z of paintZones) if (inView(z.x, z.y, 80)) { ringAt(z.x, z.y, z.r, pink, 0.85); qPush(bn, z.x, 34, z.y, 9, ...atCell(AT.g_paint), 0, 1, 1, 1, 1, 1); }
    for (const p of pickups) if (!p.taken && inView(p.x, p.y, 30)) { const y = 9.4 + Math.sin(t * 2.2 + p.x) * 0.5; instPush(IM.lixi, p.x, y, p.y, t * 1.1 + p.y, 0, 0.12, 1.15, 1, 1, 1, 0.22); qPush(QB.decA, p.x, 0.7, p.y, 0, 15, 15, ...atCell(AT.pool), 1, 0.42, 0.22, 0.4); qPush(QB.billA, p.x, y, p.y, 7.5, ...atCell(AT.soft), 0, 1, 1, 0.62, 0.25, 0.16 + 0.06 * Math.sin(t * 2.2 + p.x)); }
  }
  const m = G.mission;
  if (m && m.cps) {
    for (let k = m.pcp; k < m.cps.length; k++) {
      const cp = m.cps[k]; if (!inView(cp.x, cp.y, 120)) continue;
      const last = k === m.cps.length - 1, c = last ? [1, 1, 1] : amber, a = k === m.pcp ? 1 : k === m.pcp + 1 ? 0.4 : 0.22;
      ringAt(cp.x, cp.y, 70, c, a);
      instPush(IM.cyl, cp.x, 0, cp.y, 0, 0, 0, 70, c[0] * 0.5 * a, c[1] * 0.5 * a, c[2] * 0.5 * a, 0, 120 / 70);
    }
  } else {
    const tg = G.gpsTarget;
    if (tg && !tg.d && inView(tg.x, tg.y, 80)) { const c = m ? amber : wp; ringAt(tg.x, tg.y, m ? 34 : 30, c, 1); instPush(IM.cyl, tg.x, elevLow(tg.x, tg.y), tg.y, 0, 0, 0, m ? 34 : 30, c[0] * 0.4, c[1] * 0.4, c[2] * 0.4, 0, 90 / (m ? 34 : 30)); }
    if (m && m.id === 'truy' && m.stage === 'box' && inView(m.box.x, m.box.y, 30)) instPush(IM.box, m.box.x, 0.3, m.box.y, t, 0, 0, 1, 1, 1, 1, 0.2);
  }
  const tg = G.gpsTarget;
  if (tg && inView(tg.x, tg.y, 80)) { const c = m ? (m.id === 'truy' && m.stage === 'chase' ? rgb01('#ff3b52') : amber) : wp; qPush(bn, tg.x, (tg.d ? 44 : 52) + Math.sin(t * 4) * 3 + elevLow(tg.x, tg.y), tg.y, 9, ...atCell(AT.chevron), 0, 1, c[0], c[1], c[2], 1); }
  if (m && m.id === 'dua' && m.racers) for (const r of m.racers) if (inView(r.x, r.y, 40)) { const c = rgb01(r.color); qPush(bn, r.x, 30, r.y, 4, ...atCell(AT.disc), 0, 1, c[0], c[1], c[2], 1); }
  // GPS route painted on the road
  const gp = G.gps;
  if (gp && G.state === 'play' && P.active) {
    const c = G.mission ? amber : wp; let budget = 1100, carry = 20;
    for (let k = 2; k < gp.length && budget > 0; k += 2) {
      const x0 = gp[k - 2], y0 = gp[k - 1], x1 = gp[k], y1 = gp[k + 1], len = Math.hypot(x1 - x0, y1 - y0); if (len < 1) continue;
      const a = Math.atan2(y1 - y0, x1 - x0);
      for (let s = carry; s < len && budget > 0; s += 34) { budget -= 34; const x = x0 + (x1 - x0) * s / len, y = y0 + (y1 - y0) * s / len; if (dist2(x, y, P.x, P.y) < 30 * 30) continue; qPush(QB.decA, x, 0.9, y, a, 16, 16, ...atCell(AT.arrow), c[0], c[1], c[2], 0.55); }
      if (len <= carry) carry -= len; else carry = carry + 34 * (Math.floor((len - carry) / 34) + 1) - len;
    }
  }
}
function drawItems3() {
  if (G.state === 'title') return;
  const t = G.t, aq = QB.decA;
  for (const it of ITEMS) {
    if (it.t > 0 || !inView(it.x, it.y, 30)) continue;
    if (it.drop && it.life < 5 && Math.floor(t * 6) % 2) continue;
    const mesh = IM[it.kind]; if (!mesh) continue;
    const gunLike = WEAP[it.kind] !== undefined;   // guns and blades float at a size closer to real
    instPush(mesh, it.x, (gunLike ? 8 : 9) + Math.sin(t * 3 + it.x) * 1.5, it.y, t * 1.8 + it.y, 0, 0, gunLike ? 0.8 : 1.25, 1, 1, 1, 0.3);
    const c = it.kind === 'health' ? [1, 0.42, 0.42] : it.kind === 'armor' ? [0.3, 0.67, 0.97] : [1, 0.85, 0.54];
    qPush(aq, it.x, 0.8, it.y, 0, 34, 34, ...atCell(AT.ring), c[0], c[1], c[2], 0.65 + 0.35 * Math.sin(t * 4));
    qPush(aq, it.x, 0.7, it.y, 0, 60, 60, ...atCell(AT.pool), c[0], c[1], c[2], 0.35);
  }
}
// how bright the laser sight is now: 0 unless a shot left the gun in the last 0.3 s
function laserK() {
  const age = G.t - (P.shotT === undefined ? -9 : P.shotT);
  if (G.state !== 'play' || !P.active || P.car || WEAP[P.weapon].melee || WEAP[P.weapon].throw || P.downT > 0 || G.over || P.gunUp <= 0.6 || age >= 0.3 || age < 0) return 0;
  return (P.lock ? 0.85 : 0.6) * (1 - age / 0.3);
}
function drawBottles3() {
  for (const b of BOTTLES) { if (!inView(b.x, b.y, 20)) continue; instPush(IM.bottle, b.x, b.z, b.y, Math.atan2(b.vy, b.vx), b.rot, 0, 0.8, 1, 1, 1, 0.05); }
}
function drawShots3() {
  drawBottles3(); drawVuKhi(); tnDraw(); tnFalls();   // the immortals' land (3z6-tutien.js)
  const beam = QB.beam, ba = QB.billA;
  for (const tr of tracers) qPush(beam, tr.x0, GUN_Y + (tr.h || 0) + elevLow(tr.x0, tr.y0), tr.y0, tr.me ? 1.7 : 1.1, tr.x1, GUN_Y - 1 + (tr.h ? 4 : 0) + elevLow(tr.x1, tr.y1), tr.y1, AT.beam, 1, 0.9, 0.62, tr.life / 0.07);
  // laser sight: only while shooting (the user asked for it): it flashes on with each shot and fades
  // 0.3 s after the last one; brighter on an auto-aim lock
  const lk = laserK();
  if (lk > 0) {
    const m = muzzleAt(P.x, P.y, P.aim, WEAP[P.weapon].tip);
    qPush(beam, m.x, GUN_Y + elevLow(m.x, m.y), m.y, 0.42, P.aimX, P.aimH + elevLow(P.aimX, P.aimY), P.aimY, AT.beam, 1, 0.16, 0.12, lk);
  }
  for (const f of flashes) {
    const fz = elevLow(f.x, f.y);
    sungFlash(f, GUN_Y + (f.h || 0) + fz);   // 6zzq-dasung.js
    // the flash lights up the ground around the shooter, most visible at night
    if (!f.h) qPush(QB.decA, f.x, 0.8 + fz, f.y, 0, 90, 90, ...atCell(AT.soft), 1, 0.7, 0.35, (f.life / 0.06) * (0.15 + R3.night * 0.55));
  }
  // zombie eyes glow so they read in the dark
  if (R3.night > 0.2 && !(RIG_ON && PM.seg && ZM3.on && !CHIBI.on)) for (const z of zombies) { if (z.state === 'dead' || !inView(z.x, z.y, 20)) continue; const s = zScale(z); qPush(ba, z.x + Math.cos(z.a) * 3 * s, 18 * s, z.y + Math.sin(z.a) * 3 * s, 4 * s, ...atCell(AT.spark), 0, 1, 1, 0.15, 0.1, 0.9); }
}
function drawHeli3() {
  const h = G.heli; if (!h) return;
  const hy = 230, a = Math.atan2(h.vy, h.vx) || 0;
  R3.heliM = R3.heliM || new Float32Array(16); R3.rotM = R3.rotM || new Float32Array(16);
  const M = R3.heliM, c = Math.cos(a), s = Math.sin(a), tilt = clamp(Math.hypot(h.vx, h.vy) / 300, 0, 1) * 0.18;
  // model matrix: yaw a, slight nose-down tilt
  const ct = Math.cos(-tilt), st = Math.sin(-tilt);
  M.set([c * ct, st, s * ct, 0, -c * st, ct, -s * st, 0, -s, 0, c, 0, h.x, hy, h.y, 1]);
  const R = R3.rotM, rc = Math.cos(h.rot * 0.6), rs = Math.sin(h.rot * 0.6);
  R.set([rc, 0, rs, 0, 0, 1, 0, 0, -rs, 0, rc, 0, h.x, hy + 10, h.y, 1]);
  R3.heliDraw = true;
  if (!h.leave) {
    qPush(QB.beam, h.x, hy - 8, h.y, 26, h.sx, 1, h.sy, AT.pillar, 1, 1, 0.92, 0.18 + R3.night * 0.25);
    qPush(QB.decA, h.sx, 1, h.sy, 0, 280, 280, ...atCell(AT.pool), 1, 1, 0.92, 0.35 + R3.night * 0.45);
  }
  const ph = Math.floor(G.t * 6) % 2;
  qPush(QB.billA, h.x - c * 6, hy - 6, h.y - s * 6, 6, ...atCell(AT.spark), 0, 1, ph ? 1 : 0.3, ph ? 0.2 : 0.5, ph ? 0.25 : 1, 1);
}
