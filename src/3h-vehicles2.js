/* =========================================================
   Vehicles from the user's reference pictures (bo_asset_game): four cars and four bikes,
   at their real size (1 unit = 10 cm) and in the pictures' colours. Shapes only: no maker
   names, badges or logos. Each builder returns { P (paint), T (trim), LF, LR (lights) } like
   the older ones in 3c-dyn.js, and cars may add `wheel(W)` to draw their own wheel.
   Also exported one by one as FBX files (tools/export-fbx.js).
   ========================================================= */

// the paint each new style comes in (the picture's colour); the garage can still repaint it
const MODEL_COLOR = { sport_r35: '#16171a', sport_f8: '#c3121b', sport_hy: '#b4471c', sport_sv: '#6b2fc0', sedan_rs: '#ecebe7', moto: '#ecebe6', moto_sh2: '#e4e4e1', moto_ex: '#141618', moto_rr: '#131315', moto_cs: '#eef1f4', moto_r15: '#1f3fae' };
// where the rider sits on each bike (x back from the middle, y = lift of the hips over standing
// height, lean = forward tilt) and the passenger behind; fpSeat puts the eyes there too
const MOTO_RIDE = {
  moto: { x: -1.2, y: -0.05, px: -7.0, py: 0.75, lean: 0 },
  moto_sh2: { x: -1.2, y: -0.05, px: -7.0, py: 0.75, lean: 0 },
  moto_ex: { x: -1.8, y: -0.35, px: -5.6, py: 0.15, lean: 0.12 },
  moto_rr: { x: -2.2, y: -0.25, px: -6.2, py: 0.75, lean: 0.42 },
  moto_cs: { x: -2.2, y: -0.25, px: -6.2, py: 0.75, lean: 0.42 },
  moto_r15: { x: -2.2, y: -0.15, px: -6.2, py: 0.85, lean: 0.42 },
  moto_tg: { x: -1.6, y: 0.6, px: -5.6, py: 0.9, lean: 0 },
  moto_vi: { x: -1.6, y: -0.45, px: -5.6, py: -0.2, lean: 0 },
};
// where the hands hold the bar and the feet rest (rider, then passenger), at the bike's own size
{ const G0 = (m, bar, ft, pf) => Object.assign(MOTO_RIDE[m], { bar, ft, pf: pf || [-4.6, 4.3, 2.6] });
  for (const m of ['moto', 'moto_sh2']) G0(m, [3.5, 11.2, 3.95], [2.2, 3.9, 1.5]);
  G0('moto_ex', [3.4, 9.9, 3.0], [-0.6, 4.1, 2.4]); for (const m of ['moto_rr', 'moto_cs', 'moto_r15']) G0(m, [3.95, 9.4, 2.9], [-3, 4.3, 2.3], [-5, 5, 2.4]);
  G0('moto_tg', [3, 11.7, 3.2], [2.2, 4, 1.4]); G0('moto_vi', [3, 10.2, 2.9], [2, 3.8, 1.3]); }
const motoRide = v => MOTO_RIDE[xeOf(v) && XE.alias[v.model] || v.model] || MOTO_RIDE.moto;   // on the real-looking body once it is there
// looking out of the rider's own eyes: on a racing bike they sit up, or the bike is out of sight below the chin
const motoFp = R => R.lean > 0.1 ? R.fpr || (R.fpr = Object.assign({}, R, { lean: R.lean * 0.25, x: R.x - 1.1 })) : R;
// how far ahead of the seat point the hips are, so that the hands reach the grips (the driving clip alone sits too far back)
const motoHz = R => R.bar ? clamp(R.bar[0] - R.x - 4 - (R.lean || 0) * 6, -1.4, 0.6) : -0.4;

// a round lamp (or exhaust tip) facing along x (dir = ±1): a short cylinder with a cap
function discX(g, x, y, z, r, dir, col, seg = 12, depth = 0.4) {
  tube(g, [x - dir * depth, y, z], [x, y, z], r, r, seg, col);
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
    g.tri([x, y, z], [x, y + Math.cos(a0) * r, z + Math.sin(a0) * r], [x, y + Math.cos(a1) * r, z + Math.sin(a1) * r], col, [dir, 0, 0]);
  }
}
// a flat polygon (convex, in order) with a normal, for light shapes and panels
function poly(g, pts, n, col) { for (let i = 1; i < pts.length - 1; i++) g.tri(pts[0], pts[i], pts[i + 1], col, n); }
// glasshouse: tinted glass tent from the rear foot rf [x, y] up to the roof (rr .. fr at height
// gy) and down to the front foot ff; w0 = half width at the belt, w1 at the roof. A body-colour
// roof panel, pillars and a black belt line go with it.
function cabin(P, T, C, rf, rr, fr, ff, gy, w0, w1, o = {}) {
  const lean = 1 - w1 / w0, roof = o.roof || W1;
  bodyLoft(T, [[rf[0], rf[1] - 0.3, rf[1] + 0.05, w0, 0.2, 0.1, 0], [rr, rf[1] - 0.3, gy, w0, 1.0, lean, 0], [fr, ff[1] - 0.3, gy, w0, 1.0, lean, 0], [ff[0], ff[1] - 0.3, ff[1] + 0.05, w0, 0.2, 0.1, 0]], C.glass);
  bodyLoft(P, [[rr - 0.1, gy - 0.35, gy + 0.1, w1 - 0.5, 0.3, 0.04, 0], [rr + 0.7, gy - 0.4, gy + 0.4, w1 - 0.3, 0.4, 0.06, 0], [fr - 0.7, gy - 0.4, gy + 0.4, w1 - 0.3, 0.4, 0.06, 0], [fr + 0.1, gy - 0.35, gy + 0.1, w1 - 0.5, 0.3, 0.04, 0]], roof);
  for (const s of [-1, 1]) {
    const zf = s * (w0 + 0.02), zt = s * (w1 + 0.02);
    tube(P, [ff[0], ff[1], zf], [fr, gy, zt], 0.4, 0.33, 5, W1);
    tube(P, [rf[0], rf[1], zf], [rr, gy, zt], o.cw || 0.7, 0.5, 5, W1);
    if (o.bx !== undefined) tube(T, [o.bx, Math.max(rf[1], ff[1]), zf], [o.bx - 0.9, gy, zt], 0.32, 0.28, 5, [0.06, 0.06, 0.07]);
  }
}
// a sports-car wheel: round-shouldered tyre, deep rim with a coloured lip, split spokes, a
// brake disc behind them (the wheel is drawn on both sides, so both faces get the same)
function wheelCar(g, r, w, o) {
  const seg = 20, tire = [0.06, 0.06, 0.065], rim = o.rim, lip = o.lip || rim, ri = r * 0.73, rl = ri - 0.16, rh = r * 0.17, deep = [rim[0] * 0.5, rim[1] * 0.5, rim[2] * 0.5];
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), ca = Math.cos(am), sa = Math.sin(am);
    const e = w * 0.2, rs = r * 0.93;
    g.quad([c0 * r, s0 * r, -w / 2 + e], [c1 * r, s1 * r, -w / 2 + e], [c1 * r, s1 * r, w / 2 - e], [c0 * r, s0 * r, w / 2 - e], [ca, sa, 0], tire);
    for (const sd of [-1, 1]) {
      const z = sd * w / 2, zt = sd * (w / 2 - e), n = [0, 0, sd], zl = sd * (w / 2 - 0.04), zb = sd * (w / 2 - 0.9);
      g.quad([c0 * r, s0 * r, zt], [c1 * r, s1 * r, zt], [c1 * rs, s1 * rs, z], [c0 * rs, s0 * rs, z], [ca * 0.7, sa * 0.7, sd * 0.7], tire);
      g.quad([c0 * rs, s0 * rs, z], [c1 * rs, s1 * rs, z], [c1 * ri, s1 * ri, z], [c0 * ri, s0 * ri, z], n, tire);
      g.quad([c0 * ri, s0 * ri, zl], [c1 * ri, s1 * ri, zl], [c1 * rl, s1 * rl, zl], [c0 * rl, s0 * rl, zl], n, lip);
      g.quad([c0 * rl, s0 * rl, zl], [c1 * rl, s1 * rl, zl], [c1 * rl, s1 * rl, zb], [c0 * rl, s0 * rl, zb], [-ca, -sa, 0], deep);   // barrel
      // brake disc deep inside
      const dz = sd * (w / 2 - 1.0), dr = r * 0.6;
      g.quad([c0 * dr, s0 * dr, dz], [c1 * dr, s1 * dr, dz], [c1 * rh * 1.4, s1 * rh * 1.4, dz], [c0 * rh * 1.4, s0 * rh * 1.4, dz], n, k % 2 ? [0.62, 0.62, 0.64] : [0.5, 0.5, 0.52]);
    }
  }
  // spokes: o.spokes pairs (o.split) or single, slightly dished toward the hub
  const n = o.spokes || 10, wd = o.split ? 0.15 : 0.28;
  for (const sd of [-1, 1]) {
    const zo = sd * (w / 2 - 0.12), zi = sd * (w / 2 - 0.55), nn = [0, 0, sd];
    for (let k = 0; k < n; k++) for (const off of o.split ? [-0.3, 0.3] : [0]) {
      const a = k / n * TAU + 0.2, c = Math.cos(a), s = Math.sin(a), pc = -s, ps = c;
      const A = [c * rh + pc * off * 0.35, s * rh + ps * off * 0.35], B = [c * rl + pc * off, s * rl + ps * off];
      g.quad([A[0] - pc * wd, A[1] - ps * wd, zi], [B[0] - pc * wd * 1.4, B[1] - ps * wd * 1.4, zo], [B[0] + pc * wd * 1.4, B[1] + ps * wd * 1.4, zo], [A[0] + pc * wd, A[1] + ps * wd, zi], nn, rim);
    }
    for (let k = 0; k < 10; k++) { const a0 = k / 10 * TAU, a1 = (k + 1) / 10 * TAU; g.tri([0, 0, zi + sd * 0.05], [Math.cos(a0) * rh, Math.sin(a0) * rh, zi], [Math.cos(a1) * rh, Math.sin(a1) * rh, zi], deep, nn); }
  }
}
// brake calipers stay put while the wheel turns: drawn on the body (T), inside the wheel
function calipers(T, xs, r, zc, w, col) {
  for (const x of xs) for (const s of [-1, 1]) { const z = s * (zc - w / 2 + 1.15), a = x > 0 ? 2.3 : 0.85; const cx = x + Math.cos(a) * r * 0.52, cy = r + Math.sin(a) * r * 0.52; T.box(cx - 0.7, cy - 0.7, z - 0.3, cx + 0.7, cy + 0.7, z + 0.3, col); }
}
const PLATE = [0.93, 0.93, 0.9];

/* ---------- black wide-body GT (picture: oto_gtr_den) ----------
   4.71 × 1.90 × 1.37 m, wheelbase 2.78 m: tall front with a big black grille, hood power
   bulge, fastback roof, rear wing on stands, four round tail lights, red lip and skirt line,
   black wheels with a red rim lip. */
function buildGTWide(C) {
  const hl = 23.55, hw = 9.45, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const dark = [0.035, 0.035, 0.04], red = [0.78, 0.05, 0.07], carbon = [0.08, 0.08, 0.09], head = [1, 0.97, 0.9], led = [0.88, 0.94, 1], tail = [0.9, 0.06, 0.08], ti = [0.5, 0.46, 0.43];
  const wr = 3.5, ww = 2.9, wz = hw - 1.5, wx = [13.9, -13.9];
  bodyLoft(P, [[-hl, 2.6, 8.1, 8.3, 1.6], [-22.6, 2.0, 8.7, 9.0, 2.0], [-19, 1.5, 8.95, 9.4, 2.2], [-14, 1.4, 8.9, 9.45, 2.4], [-8, 1.4, 8.6, 9.2, 2.4], [0, 1.4, 8.4, 9.2, 2.4], [8, 1.4, 8.3, 9.3, 2.2], [14, 1.4, 8.15, 9.45, 2.2], [19.5, 1.3, 7.7, 9.4, 2.0], [22.6, 1.4, 6.8, 9.0, 1.9], [hl, 2.0, 5.8, 8.0, 1.5]], W1);
  cabin(P, T, C, [-17.6, 8.85], -7.4, -0.6, [6.6, 8.3], 13.65, 8.4, 6.4, { cw: 0.9 });
  bodyLoft(P, [[8.6, 7.95, 8.6, 2.3, 0.4, 0.2, 0.1], [14, 7.85, 8.55, 2.6, 0.45, 0.2, 0.1], [19.6, 7.4, 7.95, 2.1, 0.35, 0.2, 0.1]], W1, 3);   // hood bulge
  // front: grille with slats, side intakes, carbon splitter on a red lip, headlights, plate
  T.box(22.3, 2.3, -4.4, hl + 0.3, 5.5, 4.4, dark);
  for (let k = 0; k < 4; k++) T.box(hl + 0.25, 2.75 + k * 0.72, -4.0, hl + 0.38, 2.95 + k * 0.72, 4.0, [0.22, 0.22, 0.24]);
  T.box(20.6, 0.85, -8.7, hl + 0.7, 1.3, 8.7, red); T.box(20.8, 1.3, -8.6, hl + 0.5, 1.9, 8.6, carbon);
  for (const s of [-1, 1]) {
    sideBox(T, s, 21.8, 1.9, hl + 0.15, 4.4, 5.0, 7.9, dark);
    for (const z of [5.9, 6.9]) sideBox(T, s, hl - 0.2, 2.0, hl + 0.25, 4.3, z, z + 0.18, carbon);
    sideBox(LF, s, 20.5, 6.0, 23.15, 6.85, 4.6, 8.2, head);
    sideBox(LF, s, 21.0, 5.62, 23.35, 5.86, 5.2, 8.45, led);
    // side: carbon skirt with a red line, fender vent, door seams and handle, mirror
    sideBox(T, s, -12, 1.25, 12, 2.1, hw - 0.45, hw + 0.15, carbon);
    sideBox(T, s, -12, 1.0, 12, 1.25, hw - 0.4, hw + 0.2, red);
    sideBox(T, s, 7.6, 4.3, 10.4, 6.5, hw - 0.25, hw + 0.04, dark);
    for (let k = 0; k < 3; k++) sideBox(T, s, 7.8, 4.75 + k * 0.6, 10.2, 4.9 + k * 0.6, hw - 0.2, hw + 0.08, carbon);
    for (const x of [6.0, -7.4]) sideBox(T, s, x - 0.1, 2.3, x + 0.1, 8.1, hw - 0.3, hw + 0.03, dark);
    sideBox(T, s, -5.6, 7.2, -4.2, 7.55, hw - 0.3, hw + 0.06, carbon);
    sideBox(P, s, 4.6, 8.7, 6.4, 10.0, 8.0, 10.4, W1); sideBox(T, s, 4.55, 8.85, 4.6, 9.85, 8.3, 10.25, [0.55, 0.6, 0.66]);
    // rear wing stands and end plates
    sideBox(T, s, -22.3, 8.5, -21.3, 10.7, 5.0, 5.6, carbon);
    sideBox(T, s, -24.1, 9.8, -20.3, 11.5, 8.6, 8.8, carbon);
    // four round tail lights in dark rings; quad exhaust
    for (const z of [3.7, 6.2]) { discX(T, -hl - 0.05, 6.85, s * z, 1.32, -1, dark, 14, 0.3); discX(LR, -hl - 0.2, 6.85, s * z, 1.0, -1, tail, 14, 0.3); }
    for (const z of [4.6, 6.1]) { tube(T, [-hl - 0.7, 2.3, s * z], [-21, 2.3, s * z], 0.62, 0.62, 10, ti); discX(T, -hl - 0.72, 2.3, s * z, 0.45, -1, dark, 10, 0.1); }
  }
  T.box(-24.1, 10.7, -8.6, -20.3, 11.15, 8.6, carbon);
  T.box(-hl - 0.45, 1.2, -7.6, -20.8, 3.0, 7.6, carbon);
  T.box(hl + 0.3, 1.95, -2.2, hl + 0.45, 2.85, 2.2, PLATE); T.box(-hl - 0.25, 4.1, -2.2, -hl - 0.1, 5.2, 2.2, PLATE);
  for (const x of wx) { wheelArch(P, T, x, wr, hw, carbon); for (const s of [-1, 1]) carWheel(T, x, wr, s * wz, wr, ww, 14, C.tire, C.hub); }
  return { P, T, LF, LR, wheel: W => wheelCar(W, wr, ww, { rim: [0.05, 0.05, 0.055], lip: red, spokes: 6, split: true }) };
}

/* ---------- red mid-engine sports car (picture: oto_sieu_xe_do) ----------
   4.57 × 1.95 × 1.21 m, wheelbase 2.65 m: low nose between high fenders, swept headlights,
   cab-forward glass, big intake ahead of each rear wheel, short tail with a lip, twin round
   tail lights each side, black wheels and yellow calipers. */
function buildMidEngine(C) {
  const hl = 22.85, hw = 9.75, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const dark = [0.035, 0.035, 0.04], carbon = [0.08, 0.08, 0.09], head = [1, 0.97, 0.9], led = [0.9, 0.95, 1], tail = [0.92, 0.08, 0.1], yel = [0.95, 0.75, 0.1];
  const wr = 3.42, ww = 2.8, wz = hw - 1.5, wx = [12.95, -13.55];
  bodyLoft(P, [[-hl, 3.4, 8.5, 8.2, 1.4], [-22, 2.4, 9.15, 9.0, 2.2], [-19, 1.6, 9.4, 9.6, 2.6], [-14, 1.4, 9.3, 9.75, 2.8], [-9, 1.4, 8.8, 9.75, 2.8], [-3, 1.4, 7.8, 9.5, 2.6], [3, 1.4, 7.6, 9.4, 2.6], [8, 1.3, 7.7, 9.6, 2.6], [13, 1.3, 7.95, 9.75, 2.6], [17, 1.3, 7.3, 9.6, 2.4], [21.4, 1.3, 5.6, 8.8, 1.8], [hl, 2.0, 4.6, 7.0, 1.4]], W1);
  cabin(P, T, C, [-11.2, 8.9], -5.0, -0.8, [6.4, 7.65], 12.1, 8.2, 5.5, { cw: 0.8 });
  // front fender humps over the wheels, the hood sits lower between them
  for (const s of [-1, 1]) { shiftMark(P); bodyLoft(P, [[8, 7.3, 7.9, 2.2, 0.5, 0.3, 0.1], [13, 7.6, 8.45, 2.5, 0.6, 0.3, 0.1], [17.8, 6.8, 7.6, 2.2, 0.5, 0.3, 0.1]], W1, 3); shiftZ(P, s * (hw - 2.7)); }
  // engine cover: dark louvred glass between the buttresses, a lip spoiler on the tail
  bodyLoft(T, [[-20.4, 9.0, 9.5, 3.6, 0.3, 0.1, 0], [-15.5, 9.2, 9.7, 4.0, 0.3, 0.1, 0], [-11.5, 9.1, 9.45, 3.6, 0.3, 0.1, 0]], dark, 3);
  for (let k = 0; k < 5; k++) T.box(-19.6 + k * 1.7, 9.62, -3.4, -19.0 + k * 1.7, 9.85, 3.4, carbon);
  bodyLoft(P, [[-hl - 0.3, 9.0, 9.6, 8.2, 0.25, 0.05, 0.05], [-21.6, 8.9, 9.5, 8.6, 0.3, 0.05, 0.05]], W1, 3);
  // front: black lower grille, two intakes, headlights swept up the fenders
  T.box(21.2, 1.0, -5.0, hl + 0.35, 3.3, 5.0, dark);
  T.box(20.5, 0.8, -8.9, hl + 0.55, 1.2, 8.9, carbon);
  for (const s of [-1, 1]) {
    sideBox(T, s, 20.4, 1.2, hl - 0.2, 3.8, 5.4, 8.5, dark);
    poly(LF, [[22.2, 5.2, s * 4.6], [19.0, 7.2, s * 8.6], [18.2, 7.15, s * 8.9], [21.2, 5.0, s * 5.2]].map(p => [p[0], p[1] + 0.12, p[2]]), [0.35, 0.93, 0], head);
    poly(LF, [[22.5, 4.75, s * 4.8], [19.8, 6.3, s * 8.9], [19.6, 6.15, s * 8.95], [22.3, 4.6, s * 5.0]].map(p => [p[0] + 0.15, p[1], p[2]]), [0.6, 0.8, 0], led);
    // side intake ahead of the rear wheel, door seam, mirror, black sill
    sideBox(T, s, -9.6, 3.6, -6.4, 7.1, hw - 1.1, hw + 0.06, dark);
    sideBox(P, s, -6.6, 3.4, -5.9, 7.4, hw - 0.6, hw + 0.25, W1);
    sideBox(T, s, 6.3, 2.2, 6.5, 7.5, hw - 0.3, hw + 0.03, dark);
    sideBox(P, s, 4.4, 7.7, 6.0, 8.95, 7.9, 10.5, W1); sideBox(T, s, 4.35, 7.85, 4.4, 8.8, 8.2, 10.3, [0.55, 0.6, 0.66]);
    sideBox(T, s, -11, 1.05, 10, 1.6, hw - 0.5, hw + 0.08, carbon);
    // two round tail lights each side, black mesh below, exhaust pipes
    for (const z of [4.7, 6.9]) { discX(T, -hl - 0.05, 7.3, s * z, 1.15, -1, dark, 14, 0.3); discX(LR, -hl - 0.2, 7.3, s * z, 0.85, -1, tail, 14, 0.3); }
    tube(T, [-hl - 0.6, 3.6, s * 2.4], [-21, 3.6, s * 2.4], 0.6, 0.6, 10, [0.45, 0.45, 0.47]); discX(T, -hl - 0.62, 3.6, s * 2.4, 0.42, -1, dark, 10, 0.1);
  }
  T.box(-hl - 0.4, 1.3, -7.6, -20.6, 4.9, 7.6, dark);
  T.box(-hl - 0.5, 5.3, -2.1, -hl - 0.35, 6.3, 2.1, PLATE);
  for (const x of wx) { wheelArch(P, T, x, wr, hw, carbon); for (const s of [-1, 1]) carWheel(T, x, wr, s * wz, wr, ww, 14, C.tire, C.hub); }
  calipers(T, wx, wr, wz, ww, yel);
  return { P, T, LF, LR, wheel: W => wheelCar(W, wr, ww, { rim: [0.06, 0.06, 0.065], spokes: 5, split: true }) };
}
// moves every vertex added since the last call sideways by dz (for mirrored parts built at z 0)
let _shiftFrom = 0;
function shiftZ(g, dz) { for (let k = _shiftFrom; k < g.vc; k++) g.P[k * 3 + 2] += dz; _shiftFrom = g.vc; return g; }
function shiftMark(g) { _shiftFrom = g.vc; }

/* ---------- purple wedge supercar with a big wing (picture: oto_sieu_xe_tim) ----------
   4.94 × 2.03 × 1.14 m, wheelbase 2.70 m: knife-edge nose, one long line up the windscreen,
   Y-shaped head and tail lights, hexagon intakes, air scoops on the shoulders, louvred engine
   cover, carbon wing on two stands, black wheels. */
function buildWedge(C) {
  const hl = 24.7, hw = 10.15, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const dark = [0.03, 0.03, 0.035], carbon = [0.07, 0.07, 0.08], led = [0.92, 0.96, 1], tail = [0.92, 0.07, 0.1];
  const wr = 3.5, ww = 3.1, wz = hw - 1.6, wx = [14.3, -12.7];
  bodyLoft(P, [[-hl, 3.6, 8.2, 8.4, 1.0], [-23.6, 2.4, 9.0, 9.4, 1.8], [-20, 1.5, 9.3, 10.0, 2.4], [-15, 1.3, 9.4, 10.15, 2.6], [-10, 1.3, 9.2, 10.15, 2.6], [-4, 1.3, 8.6, 9.8, 2.4], [3, 1.3, 8.2, 9.6, 2.4], [8, 1.2, 7.9, 9.9, 2.4], [14, 1.2, 7.4, 10.15, 2.2], [18, 1.2, 6.6, 10.1, 2.0], [23, 1.2, 4.8, 9.4, 1.6], [hl, 1.8, 3.6, 7.5, 1.0]], W1);
  cabin(P, T, C, [-13.6, 9.35], -5.6, -1.8, [5.6, 8.1], 11.4, 8.3, 5.4, { cw: 0.7 });
  // louvred engine cover and shoulder scoops
  bodyLoft(T, [[-21.2, 9.0, 9.55, 4.2, 0.3, 0.1, 0], [-17, 9.2, 9.75, 4.6, 0.3, 0.1, 0], [-13.4, 9.1, 9.5, 4.0, 0.3, 0.1, 0]], dark, 3);
  for (let k = 0; k < 6; k++) T.box(-20.6 + k * 1.2, 9.66, -4.0, -20.1 + k * 1.2, 9.95, 4.0, carbon);
  for (const s of [-1, 1]) {
    sideBox(T, s, -10.5, 8.7, -5.6, 9.55, hw - 3.4, hw - 0.9, dark);
    sideBox(P, s, -10.8, 8.5, -5.2, 8.75, hw - 3.6, hw - 0.6, W1);
    // nose: hexagon intakes, Y headlights; side: deep intake behind the door, black sill
    poly(T, [[hl - 1.6, 1.3, s * 3.2], [hl + 0.25, 1.3, s * 3.6], [hl - 0.2, 3.4, s * 4.0], [hl - 1.8, 4.2, s * 8.6], [hl - 2.8, 3.4, s * 9.4], [hl - 2.6, 1.3, s * 9.2]], [1, 0, 0], dark);
    T.box(hl - 2.7, 1.0, s > 0 ? 3.0 : -9.5, hl + 0.3, 1.35, s > 0 ? 9.5 : -3.0, carbon);
    poly(LF, [[21.8, 5.05, s * 5.4], [19.4, 6.35, s * 9.0], [19.0, 6.3, s * 9.2], [21.5, 4.95, s * 5.6]].map(p => [p[0], p[1] + 0.15, p[2]]), [0.45, 0.89, 0], led);
    poly(LF, [[20.9, 5.6, s * 7.0], [21.9, 4.4, s * 9.4], [21.7, 4.35, s * 9.6], [20.6, 5.6, s * 7.4]].map(p => [p[0], p[1] + 0.15, p[2]]), [0.5, 0.86, 0], led);
    poly(T, [[-5.0, 3.6, s * (hw + 0.04)], [-1.2, 3.0, s * (hw + 0.04)], [-6.4, 7.6, s * (hw + 0.04)], [-9.8, 7.8, s * (hw + 0.04)]], [0, 0, s], dark);
    sideBox(T, s, -10, 1.0, 10, 1.6, hw - 0.5, hw + 0.08, carbon);
    sideBox(T, s, 5.2, 2.0, 5.4, 7.9, hw - 0.3, hw + 0.03, dark);
    sideBox(P, s, 4.2, 8.0, 5.8, 9.1, 8.0, 10.6, W1); sideBox(T, s, 4.15, 8.15, 4.2, 8.95, 8.2, 10.4, [0.55, 0.6, 0.66]);
    // Y tail lights on a black tail, wing stands
    poly(LR, [[-hl - 0.25, 7.5, s * 4.2], [-hl - 0.25, 7.9, s * 4.2], [-hl - 0.25, 7.9, s * 8.0], [-hl - 0.25, 7.5, s * 8.0]], [-1, 0, 0], tail);
    poly(LR, [[-hl - 0.25, 7.9, s * 6.6], [-hl - 0.25, 7.6, s * 6.9], [-hl - 0.25, 6.0, s * 5.0], [-hl - 0.25, 6.3, s * 4.7]], [-1, 0, 0], tail);
    sideBox(T, s, -22.0, 9.3, -21.0, 11.1, 4.2, 4.8, carbon);
    sideBox(T, s, -24.2, 10.2, -20.0, 11.9, 9.3, 9.5, carbon);
  }
  T.box(-hl - 0.2, 6.0, -8.2, -hl + 0.1, 8.4, 8.2, dark);
  T.box(-24.2, 11.1, -9.3, -20.0, 11.6, 9.3, carbon);
  T.box(-hl - 0.4, 1.3, -8.4, -21.8, 5.6, 8.4, dark);
  for (let k = 0; k < 6; k++) T.box(-hl - 0.6, 1.3, -6 + k * 2.4, -22, 3.6, -5.8 + k * 2.4, carbon);   // diffuser fins
  poly(T, [[-hl - 0.7, 3.2, -1.6], [-hl - 0.7, 3.2, 1.6], [-hl - 0.7, 4.4, 2.2], [-hl - 0.7, 5.6, 1.6], [-hl - 0.7, 5.6, -1.6], [-hl - 0.7, 4.4, -2.2]], [-1, 0, 0], [0.4, 0.4, 0.42]);   // hexagon exhaust
  T.box(hl - 0.5, 1.6, -2.0, hl + 0.35, 2.5, 2.0, PLATE); T.box(-hl - 0.45, 5.7, -2.1, -hl - 0.3, 6.0, 2.1, PLATE);
  for (const x of wx) { wheelArch(P, T, x, wr, hw, carbon); for (const s of [-1, 1]) carWheel(T, x, wr, s * wz, wr, ww, 14, C.tire, C.hub); }
  return { P, T, LF, LR, wheel: W => wheelCar(W, wr, ww, { rim: [0.05, 0.05, 0.055], spokes: 10, split: false }) };
}

/* ---------- white sedan with a sport kit (picture: oto_vios_trang) ----------
   4.43 × 1.73 × 1.44 m, wheelbase 2.55 m: the everyday sedan recipe at this size, plus a big
   black grille, black mirrors, trunk spoiler, skirts, black wheels and red calipers. */
function buildSedanRS(C) {
  const d = { L: 44.25, W: 17.3 }, hl = d.L / 2, hw = d.W / 2, g = buildCar(C, d, 'sedan'), { P, T } = g;
  const dark = [0.04, 0.04, 0.045], gloss = [0.08, 0.08, 0.09], red = [0.8, 0.07, 0.1], yb = 2.8, wx = hl - d.L * 0.2;
  // trapezoid grille and lower intake (covers the chrome bars), lip, fog-light pockets
  poly(T, [[hl + 0.75, yb + 0.1, -5.2], [hl + 0.75, yb + 0.1, 5.2], [hl + 0.55, yb + 2.7, 4.0], [hl + 0.55, yb + 2.7, -4.0]], [1, 0, 0], dark);
  T.box(hl - 0.2, yb - 0.6, -4.6, hl + 0.8, yb + 0.15, 4.6, dark);
  T.box(hl - 1.0, 0.9, -hw + 1.0, hl + 0.95, 1.35, hw - 1.0, gloss);
  T.box(hl + 0.7, yb + 1.0, -1.7, hl + 0.9, yb + 1.6, 1.7, PLATE);
  for (const s of [-1, 1]) {
    sideBox(T, s, hl - 0.4, yb - 0.5, hl + 0.7, yb + 1.3, hw - 3.3, hw - 1.4, dark);
    sideBox(T, s, hl + 0.55, yb + 1.2, hl + 0.85, yb + 1.45, hw - 3.2, hw - 1.6, red);
    // black mirror caps over the body-colour ones, black skirt
    sideBox(T, s, 8.3, 8.95, 10.4, 10.75, hw - 0.6, hw + 1.45, gloss);
    sideBox(T, s, -hl + 5, 1.6, hl - 5, 2.6, hw - 0.2, hw + 0.15, gloss);
  }
  // spoiler on the trunk lid: two stands and a wide blade
  for (const s of [-1, 1]) sideBox(T, s, -hl + 1.5, yb + 5.7, -hl + 2.3, yb + 6.8, 4.6, 5.2, gloss);
  T.box(-hl + 0.4, yb + 6.8, -hw + 1.2, -hl + 3.0, yb + 7.2, hw - 1.2, gloss);
  calipers(T, [wx, -wx], 3.4, hw - 1.2, 3, red);
  g.wheel = W => wheelCar(W, 3.4, 3, { rim: [0.06, 0.06, 0.065], spokes: 10, split: false });
  return g;
}

/* ---------- bikes ---------- */
// every vertex of a model scaled about the ground point under its middle
function scaleModel(m, k) { for (const g of [m.P, m.T, m.LF, m.LR]) { for (let i = 0; i < g.vc * 3; i++) g.P[i] *= k; for (let j = 0; j < 3; j++) { g.min[j] *= k; g.max[j] *= k; } } return m; }
// a bike wheel: tyre, rim of colour rim (with an optional pin stripe), n split spokes, discs
function wheelBike(g, cx, cy, r, w, o) {
  const tire = [0.06, 0.06, 0.065], rim = o.rim, stripe = o.stripe, seg = 18, ri = r * 0.68, rr = r * 0.62;
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), ca = Math.cos(am), sa = Math.sin(am);
    const e = w * 0.3, rs = r * 0.88;
    g.quad([cx + c0 * r, cy + s0 * r, -w / 2 + e], [cx + c1 * r, cy + s1 * r, -w / 2 + e], [cx + c1 * r, cy + s1 * r, w / 2 - e], [cx + c0 * r, cy + s0 * r, w / 2 - e], [ca, sa, 0], tire);
    for (const sd of [-1, 1]) {
      const z = sd * w / 2, zt = sd * (w / 2 - e), n = [0, 0, sd], zr = sd * (w / 2 - 0.12);
      g.quad([cx + c0 * r, cy + s0 * r, zt], [cx + c1 * r, cy + s1 * r, zt], [cx + c1 * rs, cy + s1 * rs, z], [cx + c0 * rs, cy + s0 * rs, z], [ca * 0.7, sa * 0.7, sd * 0.7], tire);
      g.quad([cx + c0 * rs, cy + s0 * rs, z], [cx + c1 * rs, cy + s1 * rs, z], [cx + c1 * ri, cy + s1 * ri, z], [cx + c0 * ri, cy + s0 * ri, z], n, tire);
      g.quad([cx + c0 * ri, cy + s0 * ri, zr], [cx + c1 * ri, cy + s1 * ri, zr], [cx + c1 * rr, cy + s1 * rr, zr], [cx + c0 * rr, cy + s0 * rr, zr], n, stripe || rim);
    }
    g.quad([cx + c0 * rr, cy + s0 * rr, -w / 2 + 0.12], [cx + c1 * rr, cy + s1 * rr, -w / 2 + 0.12], [cx + c1 * rr, cy + s1 * rr, w / 2 - 0.12], [cx + c0 * rr, cy + s0 * rr, w / 2 - 0.12], [-ca, -sa, 0], rim);
  }
  const n = o.spokes || 5, hz = w / 2 - 0.15, wd = 0.13;
  for (let k = 0; k < n; k++) for (const off of o.split ? [-0.26, 0.26] : [0]) {
    const a = k / n * TAU + 0.3, c = Math.cos(a), s = Math.sin(a), pc = -s, ps = c, h0 = r * 0.15;
    const A = [cx + c * h0 + pc * off * 0.4, cy + s * h0 + ps * off * 0.4], B = [cx + c * rr + pc * off, cy + s * rr + ps * off];
    for (const sd of [-1, 1]) g.quad([A[0] - pc * wd, A[1] - ps * wd, sd * hz], [B[0] - pc * wd, B[1] - ps * wd, sd * hz], [B[0] + pc * wd, B[1] + ps * wd, sd * hz], [A[0] + pc * wd, A[1] + ps * wd, sd * hz], [0, 0, sd], rim);
  }
  tube(g, [cx, cy, -hz - 0.2], [cx, cy, hz + 0.2], r * 0.15, r * 0.15, 10, [0.5, 0.5, 0.52]);
  for (const dz of o.discs || []) {
    const dr = r * 0.55;
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      g.quad([cx + Math.cos(a0) * dr, cy + Math.sin(a0) * dr, dz], [cx + Math.cos(a1) * dr, cy + Math.sin(a1) * dr, dz], [cx + Math.cos(a1) * r * 0.3, cy + Math.sin(a1) * r * 0.3, dz], [cx + Math.cos(a0) * r * 0.3, cy + Math.sin(a0) * r * 0.3, dz], [0, 0, Math.sign(dz)], k % 3 ? [0.7, 0.71, 0.73] : [0.42, 0.43, 0.45]);
    }
    const ca = cx > 0 ? 2.3 : 0.6, px = cx + Math.cos(ca) * dr * 0.85, py = cy + Math.sin(ca) * dr * 0.85, zz = dz + Math.sign(dz) * 0.25;
    g.box(px - 0.55, py - 0.6, Math.min(zz, dz) - 0.25, px + 0.55, py + 0.6, Math.max(zz, dz) + 0.25, o.caliper || [0.15, 0.15, 0.16]);
  }
}

/* sport bike (pictures: xe_may_the_thao_do_den, xe_may_the_thao_xanh): 1.98 × 0.71 × 1.12 m,
   seat 0.79 m, wheelbase 1.31 m. Full fairing with twin headlights and a tinted screen, tank,
   split seat, sharp tail, gold upside-down forks, short exhaust on the right, clip-on bars. */
function buildSportBike(C, o) {
  const P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const black = [0.05, 0.05, 0.055], dark = [0.11, 0.11, 0.12], seatC = [0.07, 0.07, 0.075], gold = [0.85, 0.62, 0.18], chrome = [0.82, 0.84, 0.87], head = [1, 0.97, 0.9], led = [0.9, 0.95, 1], screen = [0.12, 0.14, 0.17];
  const acc = o.acc, low = o.low || black, FX = 6.8, RX = -6.3, RF = 3.0, RR = 3.08;
  // nose fairing, side fairings, belly pan
  bodyLoft(P, [[2.6, 4.2, 10.4, 2.9, 1.0, 0.2, 0.25], [4.6, 5.0, 10.5, 3.1, 1.1, 0.25, 0.2], [6.3, 6.4, 10.0, 2.5, 1.0, 0.28, 0.2], [7.6, 7.6, 9.25, 1.5, 0.6, 0.25, 0.2], [8.4, 8.05, 8.7, 0.55, 0.22, 0.1, 0.1]], W1, 4);
  bodyLoft(T, [[-1.2, 2.2, 5.6, 2.5, 0.8, 0.1, 0.25], [1.0, 1.7, 6.2, 2.9, 1.0, 0.1, 0.25], [3.4, 2.4, 6.8, 2.9, 1.0, 0.1, 0.2], [4.8, 3.6, 6.0, 2.2, 0.7, 0.1, 0.2]], low, 4);
  // tinted screen, twin headlights, small position light, mirrors
  bodyLoft(T, [[4.0, 9.95, 11.25, 1.5, 0.5, 0.35, 0], [5.4, 9.75, 10.75, 1.75, 0.5, 0.35, 0], [6.8, 9.4, 10.0, 1.3, 0.4, 0.25, 0]], screen, 3);
  for (const s of [-1, 1]) {
    poly(LF, [[7.35, 8.45, s * 0.35], [7.05, 8.95, s * 1.35], [7.55, 8.55, s * 1.5], [8.15, 8.05, s * 0.5]].map(p => [p[0] + 0.12, p[1] + 0.05, p[2] * 1.02]), [0.7, 0.7, s * 0.1], head);
    stripeZ(LF, [[6.0, 9.2], [7.2, 8.45]], s * 2.2, 0.18, led);
    tube(T, [4.4, 9.9, s * 2.4], [4.2, 10.7, s * 3.4], 0.12, 0.12, 5, black);
    blob(T, 4.15, 10.85, s * 3.7, 0.25, 0.45, 0.75, 8, 4, black);
  }
  // the middle of the fairing in the accent colour (o.acc), with a white pin stripe under it
  bodyLoft(T, [[1.6, 4.6, 8.2, 2.95, 0.9, 0.2, 0.25], [3.4, 4.9, 8.9, 3.2, 1.0, 0.25, 0.2], [5.4, 5.8, 8.8, 3.05, 1.0, 0.3, 0.2], [6.6, 7.0, 8.4, 2.3, 0.6, 0.3, 0.2]], acc, 4);
  for (const s of [-1, 1]) stripeZ(T, [[1.8, 4.75], [4.0, 5.0], [6.0, 6.2]], s * 3.08, 0.12, [0.92, 0.92, 0.9]);
  // tank, seats, tail cowl with the tail light, hugger with the plate
  bodyLoft(P, [[-2.2, 7.7, 9.3, 1.9, 0.8, 0.3, 0.1], [0.2, 7.3, 10.2, 2.8, 1.2, 0.35, 0.1], [2.4, 7.6, 10.45, 2.6, 1.1, 0.35, 0.1], [3.6, 8.6, 10.2, 1.7, 0.7, 0.25, 0.1]], W1, 4);
  bodyLoft(T, [[-5.4, 7.6, 8.15, 1.3, 0.3, 0.25, 0.05], [-3.6, 7.4, 8.0, 2.0, 0.4, 0.3, 0.05], [-1.8, 7.4, 7.95, 2.0, 0.4, 0.3, 0.05]], seatC, 3);
  bodyLoft(T, [[-7.8, 8.4, 9.15, 1.0, 0.3, 0.2, 0.05], [-5.6, 8.2, 8.95, 1.3, 0.35, 0.25, 0.05]], seatC, 3);
  bodyLoft(P, [[-9.7, 8.7, 9.35, 0.45, 0.2, 0.1, 0.1], [-8.4, 7.9, 9.45, 1.2, 0.5, 0.2, 0.2], [-5.6, 6.5, 8.6, 1.9, 0.7, 0.2, 0.2], [-3.2, 5.8, 7.9, 2.2, 0.8, 0.2, 0.2]], W1, 4);
  for (const s of [-1, 1]) stripeZ(T, [[-8.6, 8.9], [-5.6, 8.0], [-3.4, 7.2]], s * (1.9 + 0.12), 0.35, acc);
  LR.box(-9.85, 8.75, -0.55, -9.55, 9.15, 0.55, [0.92, 0.1, 0.12]);
  extZ(T, [[-8.6, 7.6], [-10.8, 5.0], [-11.2, 5.2], [-9.0, 7.9]], -0.9, 0.9, black);
  T.quad([-11.25, 5.3, -1.1], [-11.25, 5.3, 1.1], [-10.6, 6.6, 1.1], [-10.6, 6.6, -1.1], [-0.9, 0.4, 0], PLATE);
  for (const s of [-1, 1]) sideBox(LR, s, -10.4, 6.6, -10.0, 6.9, 0.9, 1.7, [1, 0.55, 0.08]);
  // forks, top clamp, clip-on bars, front fender
  for (const s of [-1, 1]) { tube(T, [FX, RF, s * 0.95], [FX - 0.95, RF + 2.6, s * 0.95], 0.34, 0.34, 7, gold); tube(T, [FX - 0.95, RF + 2.6, s * 0.95], [FX - 2.3, 9.5, s * 0.95], 0.4, 0.4, 7, dark); }
  T.box(4.1, 9.3, -1.3, 4.9, 9.7, 1.3, dark);
  for (const s of [-1, 1]) { tube(T, [4.4, 9.35, s * 1.1], [4.0, 9.1, s * 3.0], 0.16, 0.16, 6, dark); tube(T, [4.0, 9.1, s * 2.3], [3.9, 9.05, s * 3.3], 0.3, 0.3, 7, black); }
  for (let k = 0; k < 7; k++) {
    const a0 = 0.45 + k / 7 * 1.6, a1 = 0.45 + (k + 1) / 7 * 1.6, ro = RF + 0.35, hw = 0.75, p = a => [FX + Math.cos(a) * ro, RF + Math.sin(a) * ro], A = p(a0), B = p(a1), am = (a0 + a1) / 2;
    P.quad([A[0], A[1], -hw], [B[0], B[1], -hw], [B[0], B[1], hw], [A[0], A[1], hw], [Math.cos(am), Math.sin(am), 0], W1);
  }
  // frame spar, engine, swingarm, rear shock, foot pegs, exhaust
  for (const s of [-1, 1]) extZ(T, [[-1.6, 5.6], [3.8, 8.8], [4.2, 8.2], [-1.2, 4.6]], s > 0 ? 2.3 : -2.5, s > 0 ? 2.5 : -2.3, o.frame || dark);
  T.box(-1.8, 1.5, -1.5, 2.4, 5.6, 1.5, dark);
  for (const s of [-1, 1]) extZ(T, [[-1.2, 4.0], [RX, RR - 0.4], [RX, RR + 0.4], [-1.2, 5.0]], s > 0 ? 1.2 : -1.6, s > 0 ? 1.6 : -1.2, o.arm || [0.55, 0.56, 0.58]);
  tube(T, [-2.2, 4.4, 0], [-3.4, 7.2, 0], 0.4, 0.4, 6, o.shock || [0.8, 0.1, 0.1]);
  for (const s of [-1, 1]) { tube(T, [-1.8, 3.6, s * 1.4], [-1.8, 3.6, s * 2.6], 0.2, 0.2, 5, chrome); tube(T, [-6.0, 5.6, s * 1.3], [-6.0, 5.6, s * 2.2], 0.18, 0.18, 5, chrome); }
  tube(T, [1.8, 1.6, 0.9], [-2.4, 1.6, 1.4], 0.42, 0.42, 7, dark);
  tube(T, [-2.4, 1.6, 1.4], [-4.0, 3.6, 2.1], 0.42, 0.42, 7, dark);
  tube(T, [-3.8, 3.6, 2.15], [-7.2, 5.0, 2.15], 0.95, 0.75, 10, o.pipe || black);
  discX(T, -7.25, 5.02, 2.15, 0.5, -1, chrome, 10, 0.2);
  wheelBike(T, FX, RF, RF, 1.0, { rim: o.rim, stripe: o.stripe, spokes: 5, split: true, discs: [-0.8, 0.8], caliper: o.caliper });
  wheelBike(T, RX, RR, RR, 1.3, { rim: o.rim, stripe: o.stripe, spokes: 5, split: true, discs: [0.9] });
  return { P, T, LF, LR };
}

/* underbone sport moped (picture: xe_may_do_xanh_la): 1.98 × 0.67 × 0.98 m, seat 0.76 m,
   wheelbase 1.28 m. Sharp front cowl with the headlight, tank shroud, step-through frame
   behind it, long seat, raised tail, black body with lime graphics and lime wheels, long
   exhaust low on the right. */
function buildUnderbone(C) {
  const P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const black = [0.05, 0.05, 0.055], dark = [0.12, 0.12, 0.13], lime = [0.55, 0.85, 0.12], seatC = [0.07, 0.07, 0.075], chrome = [0.8, 0.82, 0.85], head = [1, 0.97, 0.9];
  const FX = 6.6, RX = -6.2, RF = 2.8, RR = 2.88;
  // front cowl round the headlight, the handlebar on top with its cover
  bodyLoft(P, [[3.4, 6.4, 9.0, 1.7, 0.6, 0.2, 0.2], [4.8, 7.0, 9.3, 1.9, 0.7, 0.25, 0.2], [6.0, 7.4, 8.9, 1.5, 0.6, 0.25, 0.2], [6.8, 7.7, 8.3, 0.7, 0.3, 0.1, 0.1]], W1, 4);
  poly(LF, [[6.55, 7.85, -0.8], [6.55, 7.85, 0.8], [6.1, 8.6, 0.6], [6.1, 8.6, -0.6]].map(p => [p[0] + 0.25, p[1], p[2]]), [0.85, 0.5, 0], head);
  for (const s of [-1, 1]) poly(T, [[3.6, 7.0, s * 1.75], [5.8, 7.5, s * 1.6], [6.4, 8.2, s * 1.0], [4.2, 8.8, s * 1.85]], [0, 0, s], lime);
  T.box(3.4, 9.0, -1.0, 4.6, 9.6, 1.0, dark);
  for (const s of [-1, 1]) { tube(T, [4.0, 9.4, 0], [3.4, 9.6, s * 3.3], 0.15, 0.15, 6, chrome); tube(T, [3.5, 9.6, s * 2.5], [3.35, 9.6, s * 3.4], 0.3, 0.3, 7, black); tube(T, [4.0, 9.6, s * 1.6], [3.6, 11.2, s * 2.4], 0.1, 0.1, 5, black); blob(T, 3.55, 11.45, s * 2.6, 0.2, 0.35, 0.6, 8, 4, black); }
  // tank shroud from the steering head to the seat, step-through gap with the backbone below
  bodyLoft(P, [[-1.4, 6.6, 7.9, 1.8, 0.7, 0.25, 0.2], [0.6, 6.4, 8.6, 2.3, 0.9, 0.3, 0.2], [2.4, 6.4, 8.9, 2.0, 0.8, 0.3, 0.2], [3.6, 6.8, 8.9, 1.5, 0.6, 0.25, 0.2]], W1, 4);
  for (const s of [-1, 1]) { poly(T, [[-1.0, 6.7, s * 1.95], [2.2, 6.5, s * 2.05], [3.2, 7.3, s * 1.7], [0.6, 8.0, s * 2.2]], [0, 0, s], lime); stripeZ(T, [[-0.8, 7.7], [2.6, 8.5]], s * 2.32, 0.12, [0.9, 0.9, 0.88]); }
  tube(T, [3.6, 6.8, 0], [0.4, 3.4, 0], 0.55, 0.55, 8, black);
  // engine with the cylinder forward, side covers, foot pegs, kick stand
  T.box(-1.8, 1.4, -1.4, 1.6, 4.6, 1.4, dark);
  tube(T, [0.6, 3.6, 0], [2.6, 4.4, 0], 0.95, 0.8, 9, dark);
  for (const s of [-1, 1]) { tube(T, [-0.2, 2.6, s * 1.4], [-0.2, 2.6, s * 2.5], 0.2, 0.2, 5, chrome); tube(T, [-5.0, 4.6, s * 1.2], [-5.0, 4.6, s * 2.0], 0.17, 0.17, 5, chrome); }
  // long seat, side panels in black with lime, raised tail with the tail light and plate
  bodyLoft(T, [[-7.6, 7.75, 8.45, 1.1, 0.3, 0.25, 0.05], [-5.0, 7.5, 8.0, 1.6, 0.35, 0.3, 0.05], [-1.6, 7.35, 7.75, 1.8, 0.35, 0.3, 0.05]], seatC, 3);
  bodyLoft(P, [[-9.4, 7.6, 8.3, 0.5, 0.2, 0.1, 0.1], [-8.0, 6.6, 8.1, 1.3, 0.5, 0.2, 0.2], [-4.8, 5.2, 7.6, 1.9, 0.7, 0.2, 0.2], [-1.8, 4.9, 7.4, 1.9, 0.7, 0.2, 0.2]], W1, 4);
  for (const s of [-1, 1]) poly(T, [[-8.2, 7.2, s * 1.38], [-4.6, 6.4, s * 1.98], [-2.2, 5.6, s * 1.98], [-2.4, 6.6, s * 1.98], [-6.0, 7.5, s * 1.75]], [0, 0, s], lime);
  LR.box(-9.6, 7.6, -0.5, -9.35, 8.1, 0.5, [0.92, 0.1, 0.12]);
  extZ(T, [[-8.6, 6.8], [-10.2, 4.6], [-10.6, 4.8], [-9.0, 7.1]], -0.8, 0.8, black);
  T.quad([-10.65, 4.9, -1.0], [-10.65, 4.9, 1.0], [-10.05, 6.1, 1.0], [-10.05, 6.1, -1.0], [-0.9, 0.4, 0], PLATE);
  // forks, front fender, swingarm, twin shocks, exhaust
  for (const s of [-1, 1]) tube(T, [FX, RF, s * 0.85], [FX - 2.3, 8.0, s * 0.85], 0.28, 0.3, 7, chrome);
  for (let k = 0; k < 7; k++) {
    const a0 = 0.5 + k / 7 * 1.5, a1 = 0.5 + (k + 1) / 7 * 1.5, ro = RF + 0.3, hw = 0.6, p = a => [FX + Math.cos(a) * ro, RF + Math.sin(a) * ro], A = p(a0), B = p(a1), am = (a0 + a1) / 2;
    P.quad([A[0], A[1], -hw], [B[0], B[1], -hw], [B[0], B[1], hw], [A[0], A[1], hw], [Math.cos(am), Math.sin(am), 0], W1);
  }
  for (const s of [-1, 1]) { extZ(T, [[-1.0, 3.0], [RX, RR - 0.35], [RX, RR + 0.35], [-1.0, 3.8]], s > 0 ? 1.0 : -1.35, s > 0 ? 1.35 : -1.0, black); tube(T, [RX + 0.4, RR + 0.5, s * 1.2], [RX + 1.4, 7.1, s * 1.2], 0.28, 0.28, 6, black); }
  tube(T, [2.4, 3.6, 0.6], [1.2, 1.3, 0.9], 0.35, 0.35, 7, chrome);
  tube(T, [1.2, 1.3, 0.9], [-3.4, 2.2, 1.9], 0.35, 0.35, 7, chrome);
  tube(T, [-3.2, 2.3, 1.95], [-8.4, 4.2, 1.95], 0.75, 0.65, 10, [0.6, 0.6, 0.62]);
  discX(T, -8.45, 4.22, 1.95, 0.4, -1, dark, 10, 0.2);
  wheelBike(T, FX, RF, RF, 0.8, { rim: lime, spokes: 5, split: true, discs: [-0.55] });
  wheelBike(T, RX, RR, RR, 0.95, { rim: lime, spokes: 5, split: true, discs: [0.6] });
  return { P, T, LF, LR };
}
// the second white scooter (picture: xe_may_sh_trang_2): the same recipe at real size with
// silver side lines, grey floor and dark rims (no red stripe)
function buildScooter2(C) {
  const m = scaleModel(buildScooterSH(C), 0.82), T = m.T, silver = [0.72, 0.73, 0.75];
  // recolour: red pin stripes and shocks become silver / dark grey
  for (let k = 0; k < T.vc; k++) {
    const r = T.C[k * 4], g = T.C[k * 4 + 1], b = T.C[k * 4 + 2];
    if (r > 150 && g < 60 && b < 60) { T.C[k * 4] = 120; T.C[k * 4 + 1] = 122; T.C[k * 4 + 2] = 126; }
  }
  for (const s of [-1, 1]) stripeZ(T, [[-3.0, 5.6], [-6.4, 6.6], [-9.6, 7.2]], s * 2.78, 0.22, silver);
  return m;
}

/* ---------- the user's three street vehicles (Three.js code sent in chat, rebuilt here) ----------
   The user sent Three.js builders (buildLuxurySedan, buildModernSUV, buildVietnamScooter). The game
   has no Three.js, so the same shapes are made with bodyLoft / cabin / wheelCar at their sizes (metres
   × 10, their +z forward = our +x). No maker names or badges. */

/* luxury sedan (sedan_lux): long and low, 4.68 × 1.88 × 1.41 m, wheelbase 2.96 m: long bonnet, coupé
   roof line, chrome window line, vertical-slat chrome grille, slim LED headlights, a light bar across
   the tail, twin chrome tailpipes, many-spoke silver wheels. */
function buildLuxSedan(C) {
  const hl = 23.4, hw = 9.4, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const dark = [0.04, 0.04, 0.045], chrome = [0.86, 0.88, 0.91], head = [1, 0.97, 0.9], led = [0.88, 0.97, 1], tail = [0.85, 0.02, 0.04];
  const wr = 3.45, ww = 2.6, wz = hw - 1.15, wx = [14.8, -14.8];
  bodyLoft(P, [[-hl, 2.6, 5.8, 7.9, 1.2], [-22.6, 2.0, 7.6, 8.8, 1.6], [-21.0, 1.8, 8.5, 9.1, 1.8], [-14, 1.7, 8.8, 9.4, 1.9], [0, 1.7, 8.75, 9.4, 1.9], [8, 1.7, 8.55, 9.4, 1.9], [16, 1.7, 8.0, 9.35, 1.8], [20.4, 1.8, 7.3, 9.1, 1.6], [22.6, 2.0, 6.0, 8.6, 1.4], [hl, 2.2, 4.8, 7.6, 1.1]], W1);
  cabin(P, T, C, [-15.8, 8.75], -8.6, 1.8, [7.8, 8.5], 14.1, 8.5, 6.9, { cw: 0.85, bx: -2.6 });
  // a sharp character line along each side, from the headlight to the tail light (the user's bodyLoft6 idea)
  for (const s of [-1, 1]) sideBox(P, s, -18.5, 6.3, 18.5, 6.55, hw - 0.4, hw + 0.05, W1);
  // chrome line round the side windows
  for (const s of [-1, 1]) { tube(T, [7.4, 8.62, s * 8.56], [-3.0, 8.82, s * 8.56], 0.13, 0.13, 5, chrome); tube(T, [-3.0, 8.82, s * 8.56], [-15.4, 8.82, s * 8.56], 0.13, 0.13, 5, chrome); }
  // front: chrome-framed grille of vertical slats, lower intake, plate
  T.box(hl - 0.7, 2.5, -3.7, hl + 0.2, 4.95, 3.7, dark);
  T.box(hl + 0.1, 2.45, -3.85, hl + 0.32, 2.7, 3.85, chrome); T.box(hl + 0.1, 4.75, -3.85, hl + 0.32, 5.0, 3.85, chrome);
  for (const s of [-1, 1]) T.box(hl + 0.1, 2.45, s > 0 ? 3.6 : -3.85, hl + 0.32, 5.0, s > 0 ? 3.85 : -3.6, chrome);
  for (let i = -5; i <= 5; i++) T.box(hl + 0.05, 2.7, i * 0.62 - 0.09, hl + 0.3, 4.75, i * 0.62 + 0.09, chrome);
  T.box(hl - 0.8, 1.15, -6.0, hl + 0.12, 2.15, 6.0, dark);
  T.box(hl + 0.05, 1.3, -2.1, hl + 0.2, 2.1, 2.1, PLATE);
  for (const s of [-1, 1]) {
    // slim LED headlights with a light strip under them, a fog lamp low in the bumper
    sideBox(LF, s, hl - 2.4, 5.55, hl - 0.2, 6.2, hw - 5.6, hw - 1.6, head);
    sideBox(LF, s, hl - 1.6, 5.2, hl + 0.05, 5.42, hw - 5.4, hw - 1.9, led);
    sideBox(LF, s, hl - 0.4, 1.5, hl + 0.15, 2.0, 5.2, 6.4, led);
    // side: door seams, chrome handles, chrome strip low on the doors, mirrors
    for (const x of [7.2, -2.6, -12.6]) sideBox(T, s, x - 0.1, 2.4, x + 0.1, 8.2, hw - 0.35, hw - 0.12, dark);
    for (const x of [3.6, -6.6]) sideBox(T, s, x - 1.5, 7.2, x, 7.6, hw - 0.4, hw - 0.05, chrome);
    sideBox(T, s, -12, 2.5, 12, 2.75, hw - 0.95, hw - 0.6, chrome);
    sideBox(P, s, 6.0, 8.9, 7.8, 10.1, hw - 0.9, hw + 0.9, W1); sideBox(T, s, 5.95, 9.05, 6.0, 9.95, hw - 0.7, hw + 0.75, [0.55, 0.6, 0.66]);
    // tail lights wrapping round the corners, twin chrome tailpipes
    sideBox(LR, s, -hl + 0.2, 5.05, -hl + 2.6, 5.85, hw - 1.35, hw - 0.3, tail);
    sideBox(T, s, -hl - 0.55, 2.0, -hl + 0.6, 2.75, 4.6, 6.8, chrome);
    sideBox(T, s, -hl - 0.6, 2.15, -hl - 0.5, 2.6, 4.8, 6.6, dark);
  }
  LR.box(-hl - 0.3, 5.1, -7.2, -hl + 0.5, 5.45, 7.2, tail);     // the light bar across the tail
  T.box(-hl - 0.45, 1.55, -4.2, -hl + 1.0, 2.5, 4.2, dark);       // diffuser
  T.box(-hl - 0.32, 3.3, -2.2, -hl - 0.18, 4.4, 2.2, PLATE);
  for (const x of wx) { wheelArch(P, T, x, wr, hw, dark); for (const s of [-1, 1]) carWheel(T, x, wr, s * wz, wr, ww, 14, C.tire, C.hub); }
  calipers(T, wx, wr, wz, ww, [0.85, 0.14, 0.12]);   // red calipers behind the rims
  return { P, T, LF, LR, wheel: W => wheelCar(W, wr, ww, { rim: [0.8, 0.82, 0.85], spokes: 10, split: true }) };
}

/* big SUV (suv_lx): square and tall, 4.52 × 1.96 × 1.78 m, wheelbase 2.88 m: upright nose with a big
   honeycomb grille and a silver skid plate, C-shaped running lights, black wheel-arch flares and sill
   cladding, roof rails, side steps, tall tail lamps, big wheels. */
function buildBigSUV(C) {
  const hl = 22.6, hw = 9.8, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const black = [0.06, 0.06, 0.065], plastic = [0.1, 0.1, 0.105], silver = [0.72, 0.74, 0.78], head = [1, 0.97, 0.9], led = [0.95, 0.98, 1], tail = [0.9, 0.06, 0.1];
  const wr = 4.2, ww = 2.8, wz = hw - 1.2, wx = [14.4, -14.4];
  bodyLoft(P, [[-hl, 3.8, 9.4, 8.6, 1.4], [-22.0, 3.4, 10.6, 9.4, 1.8], [-19.5, 3.0, 10.9, 9.8, 2.0], [0, 3.0, 10.8, 9.8, 2.0], [7.5, 3.0, 10.6, 9.8, 2.0], [16, 3.1, 10.2, 9.7, 2.0], [19.6, 3.2, 9.8, 9.5, 1.9], [21.8, 3.4, 9.0, 9.1, 1.6], [hl, 3.6, 8.0, 8.4, 1.3]], W1);
  const gy = 16.8;
  cabin(P, T, C, [-21.2, 10.8], -19.8, 1.8, [7.2, 10.6], gy, 9.0, 7.9, { cw: 1.0, bx: -5.0 });
  P.box(-22.0, gy - 0.3, -7.0, -19.4, gy + 0.45, 7.0, W1);              // spoiler over the tailgate glass
  for (const s of [-1, 1]) sideBox(P, s, -18.5, 7.5, 18.0, 7.78, hw - 0.4, hw + 0.06, W1);   // character line
  // roof rails on short feet
  for (const s of [-1, 1]) {
    sideBox(T, s, -18.4, gy + 0.85, 0.6, gy + 1.35, 6.1, 6.6, silver);
    for (const x of [-17.6, -8.6, -0.2]) sideBox(T, s, x - 0.5, gy + 0.3, x + 0.5, gy + 0.9, 6.1, 6.6, black);
  }
  // front: big honeycomb grille in a silver frame, black bumper, silver skid plate, plate
  T.box(hl - 0.5, 4.6, -5.4, hl + 0.3, 7.6, 5.4, black);
  for (let k = 0; k < 4; k++) T.box(hl + 0.25, 5.05 + k * 0.7, -5.1, hl + 0.38, 5.2 + k * 0.7, 5.1, [0.2, 0.2, 0.22]);
  for (let k = -6; k <= 6; k++) T.box(hl + 0.25, 4.8, k * 0.8 - 0.07, hl + 0.38, 7.4, k * 0.8 + 0.07, [0.2, 0.2, 0.22]);
  T.box(hl + 0.2, 7.55, -5.6, hl + 0.45, 7.85, 5.6, silver);
  T.box(hl - 1.0, 3.0, -hw + 0.9, hl + 0.35, 4.6, hw - 0.9, plastic);
  T.box(hl - 0.6, 2.4, -5.8, hl + 0.55, 3.5, 5.8, silver);
  T.box(hl + 0.35, 3.7, -2.2, hl + 0.5, 4.5, 2.2, PLATE);
  for (const s of [-1, 1]) {
    // headlights high on the corners, a C of running lights round each one
    sideBox(LF, s, hl - 1.6, 7.7, hl + 0.2, 8.45, hw - 4.6, hw - 1.6, head);
    sideBox(LF, s, hl - 0.3, 5.3, hl + 0.32, 7.5, hw - 2.1, hw - 1.6, led);
    sideBox(LF, s, hl - 0.3, 5.3, hl + 0.32, 5.7, hw - 3.8, hw - 1.6, led);
    // side: cladding along the sill, door seams and handles, big mirrors, side steps
    sideBox(T, s, -18.5, 3.0, 18.5, 4.8, hw - 0.3, hw + 0.12, plastic);
    for (const x of [6.8, -5.0, -16.0]) sideBox(T, s, x - 0.1, 4.6, x + 0.1, 10.4, hw - 0.35, hw - 0.12, black);
    for (const x of [2.6, -8.6]) sideBox(T, s, x - 1.6, 9.1, x, 9.55, hw - 0.4, hw - 0.05, silver);
    sideBox(P, s, 5.6, 11.0, 7.6, 12.6, hw - 0.9, hw + 1.3, W1); sideBox(T, s, 5.55, 11.15, 5.6, 12.45, hw - 0.7, hw + 1.15, [0.55, 0.6, 0.66]);
    sideBox(T, s, -9.5, 2.3, 9.5, 2.75, hw - 0.4, hw + 1.1, silver);
    for (const x of [-7, 7]) sideBox(T, s, x - 0.4, 2.75, x + 0.4, 3.2, hw - 0.6, hw + 0.4, black);
    // tall tail lamps wrapping round, a silver skid plate under the rear bumper
    sideBox(LR, s, -hl - 0.25, 7.9, -hl + 0.5, 9.3, hw - 3.8, hw - 1.3, tail);
    sideBox(LR, s, -hl + 0.3, 7.9, -hl + 2.3, 9.3, hw - 0.8, hw - 0.1, tail);
  }
  T.box(-hl - 0.45, 3.2, -hw + 1.0, -hl + 0.8, 5.4, hw - 1.0, plastic);
  T.box(-hl - 0.6, 2.6, -5.4, -hl + 0.6, 3.4, 5.4, silver);
  T.box(-hl - 0.3, 6.0, -2.2, -hl - 0.15, 7.2, 2.2, PLATE);
  for (const x of wx) {
    wheelArch(P, T, x, wr, hw, plastic);
    for (const s of [-1, 1]) carWheel(T, x, wr, s * wz, wr, ww, 14, C.tire, C.hub);
    // thick flare over each wheel
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
      const a0 = 0.15 + k / 7 * (Math.PI - 0.3), a1 = 0.15 + (k + 1) / 7 * (Math.PI - 0.3), R0 = wr + 0.9, R1 = wr + 1.7, z = s * (hw + 0.35);
      T.quad([x + Math.cos(a0) * R0, wr + Math.sin(a0) * R0, z], [x + Math.cos(a1) * R0, wr + Math.sin(a1) * R0, z], [x + Math.cos(a1) * R1, wr + Math.sin(a1) * R1, z], [x + Math.cos(a0) * R1, wr + Math.sin(a0) * R1, z], [0, 0, s], plastic);
      T.quad([x + Math.cos(a0) * R1, wr + Math.sin(a0) * R1, s * (hw - 0.2)], [x + Math.cos(a1) * R1, wr + Math.sin(a1) * R1, s * (hw - 0.2)], [x + Math.cos(a1) * R1, wr + Math.sin(a1) * R1, z], [x + Math.cos(a0) * R1, wr + Math.sin(a0) * R1, z], [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], plastic);
    }
  }
  calipers(T, wx, wr, wz, ww, [0.2, 0.2, 0.22]);
  return { P, T, LF, LR, wheel: W => wheelCar(W, wr, ww, { rim: [0.62, 0.64, 0.68], lip: [0.3, 0.31, 0.33], spokes: 6, split: true }) };
}

/* step-through scooters (the user's buildVietnamScooter): big = tall big-wheel scooter (16-inch
   wheels, seat 0.80 m), else the small city scooter (14-inch, seat 0.73 m, silver wheels). Rounded
   rear body over the drive unit, two-level seat, chrome grab rail, flat floor, curved front apron with
   a black centre spine, V of LED lights, small screen, mirrors, belt case on the left, muffler on the
   right. The fork does not turn on its own (bikes lean as one piece). */
function buildTayGa(C, big) {
  const P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const k = big ? 1.08 : 0.94, W = big ? 1 : 0.9, R = big ? 3.0 : 2.5, FX = big ? 6.6 : 6.0, RX = big ? -6.4 : -5.8;
  const black = [0.06, 0.06, 0.065], inner = [0.12, 0.12, 0.13], seatC = [0.07, 0.07, 0.075], chrome = [0.84, 0.86, 0.89], grey = [0.3, 0.32, 0.35];
  const head = [1, 0.97, 0.9], led = [0.88, 0.97, 1], tail = [0.92, 0.08, 0.12], amber = [1, 0.55, 0.08], screen = [0.12, 0.14, 0.18];
  const Y = y => y * k;
  // rear wheel, belt case on the left, engine, muffler on the right, shock
  wheelBike(T, RX, R, R, big ? 1.1 : 0.95, { rim: big ? [0.08, 0.08, 0.09] : [0.62, 0.64, 0.67], stripe: big ? [0.7, 0.72, 0.75] : null, spokes: 5, split: big, discs: big ? [0.75] : [] });
  extZ(T, [[-0.6, R - 0.6], [-0.8, R + 1.4], [-3.0, R + 1.8], [RX - 0.4, R + 0.9], [RX - 0.6, R - 0.2], [RX + 0.6, R - 0.9]], -2.0 * W, -1.0, grey);
  T.box(-3.4, 1.6, -1.2, -0.2, Y(4.4), 1.4, inner);
  tube(T, [-0.6, R - 0.6, 0.9], [-3.0, R - 0.2, 1.7], 0.32, 0.32, 7, black);
  tube(T, [-2.8, R - 0.1, 1.75], [RX - 1.8, R + 1.0, 1.75], 0.7, 0.58, 10, black);
  extZ(T, [[-3.6, R + 0.25], [RX - 1.0, R + 0.95], [RX - 1.0, R + 1.6], [-3.8, R + 0.85]], 2.38, 2.48, chrome);
  discX(T, RX - 1.85, R + 1.02, 1.75, 0.38, -1, chrome, 10, 0.2);
  tube(T, [RX + 0.3, R + 0.5, 1.4], [RX - 0.6, Y(6.6), 1.4], 0.32, 0.32, 6, big ? [0.75, 0.1, 0.12] : grey);
  // rear body: a rounded boot that rises toward the tail
  bodyLoft(P, [[-0.6, Y(3.6), Y(6.9), 1.7 * W, 0.7, 0.1, 0.25], [-2.6, Y(4.1), Y(7.3), 2.25 * W, 0.9, 0.12, 0.2], [-5.0, Y(4.9), Y(7.5), 2.3 * W, 1.0, 0.14, 0.15], [-7.4, Y(5.6), Y(7.5), 1.9 * W, 0.8, 0.15, 0.15], [-8.9, Y(6.2), Y(7.2), 1.1 * W, 0.4, 0.1, 0.1]], W1, 4);
  for (const s of [-1, 1]) stripeZ(T, [[-2.2, Y(5.2)], [-5.0, Y(5.7)], [-7.6, Y(6.2)]], s * (2.32 * W), 0.14, big ? chrome : [0.2, 0.2, 0.22]);
  // two-level seat, grab rail, tail light, indicators, hugger with the plate
  bodyLoft(T, [[0.2, Y(6.85), Y(7.3), 1.2 * W, 0.3, 0.2, 0.05], [-0.8, Y(6.9), Y(7.75), 1.6 * W, 0.5, 0.25, 0.05], [-3.6, Y(7.2), Y(7.85), 1.7 * W, 0.5, 0.25, 0.05], [-5.8, Y(7.4), Y(8.1), 1.6 * W, 0.5, 0.25, 0.05], [-7.4, Y(7.4), Y(8.0), 1.2 * W, 0.4, 0.2, 0.05]], seatC, 4);
  for (const s of [-1, 1]) tube(T, [-6.2, Y(7.75), s * 1.6 * W], [-8.8, Y(7.85), s * 1.0], 0.2, 0.2, 6, chrome);
  tube(T, [-8.85, Y(7.85), -1.05], [-8.85, Y(7.85), 1.05], 0.22, 0.22, 6, chrome);
  LR.box(-9.15, Y(6.45), -0.9 * W, -8.8, Y(7.0), 0.9 * W, tail);
  for (const s of [-1, 1]) sideBox(LR, s, -8.9, Y(6.2), -8.4, Y(6.45), 0.9 * W, 1.4 * W, amber);
  extZ(T, [[-7.6, Y(5.5)], [-8.9, 3.4], [-9.3, 3.55], [-8.1, Y(5.8)]], -0.85, 0.85, black);
  T.quad([-9.35, 3.65, -1.0], [-9.35, 3.65, 1.0], [-8.85, 4.75, 1.0], [-8.85, 4.75, -1.0], [-0.9, 0.4, 0], PLATE);
  // flat floor: black mat on body-colour sills, black underside
  T.box(-0.7, Y(2.3), -1.9 * W, 2.3, Y(2.65), 1.9 * W, inner);
  for (const s of [-1, 1]) sideBox(P, s, -0.9, Y(1.55), 2.5, Y(2.45), 1.5 * W, 1.98 * W, W1);
  T.box(-0.9, 1.3, -1.5 * W, 2.5, Y(1.6), 1.5 * W, black);
  // front apron (leg shield behind it in black), black centre spine, V of LEDs, headlight
  bodyLoft(P, [[1.8, Y(2.3), Y(8.6), 1.7 * W, 0.7, 0.12, 0.3], [2.6, Y(2.5), Y(9.4), 2.0 * W, 0.9, 0.16, 0.2], [3.8, Y(3.4), Y(9.6), 2.15 * W, 1.0, 0.2, 0.15], [4.9, Y(4.8), Y(9.2), 1.95 * W, 1.0, 0.22, 0.15], [5.8, Y(6.2), Y(8.4), 1.3 * W, 0.6, 0.2, 0.2], [6.3, Y(6.9), Y(7.7), 0.6 * W, 0.25, 0.1, 0.1]], W1, 4);
  T.box(1.6, Y(2.6), -1.5 * W, 1.85, Y(8.3), 1.5 * W, inner);
  bodyLoft(T, [[3.6, Y(8.95), Y(9.7), 0.85 * W, 0.3, 0.05, 0.1], [4.9, Y(8.4), Y(9.3), 0.75 * W, 0.28, 0.05, 0.1], [5.8, Y(7.6), Y(8.5), 0.55 * W, 0.2, 0.05, 0.1], [6.36, Y(7.0), Y(7.8), 0.32 * W, 0.12, 0.05, 0.1]], black, 3);
  for (const s of [-1, 1]) stripeZ(LF, [[3.9, Y(9.5)], [5.0, Y(9.0)], [5.9, Y(8.2)]], s * 1.45 * W, 0.22, led);
  LF.quad([6.42, Y(7.05), -0.5 * W], [6.42, Y(7.05), 0.5 * W], [6.05, Y(7.75), 0.62 * W], [6.05, Y(7.75), -0.62 * W], [0.88, 0.48, 0], head);
  for (const s of [-1, 1]) sideBox(T, s, 5.0, Y(6.4), 5.6, Y(6.8), 1.55 * W, 1.75 * W, amber);
  // handlebar cover with the dash, a small screen, grips, mirrors
  bodyLoft(P, [[1.8, Y(9.6), Y(10.3), 1.5 * W, 0.4, 0.1, 0.1], [2.6, Y(9.4), Y(10.9), 2.4 * W, 0.6, 0.15, 0.1], [3.8, Y(9.4), Y(10.8), 2.5 * W, 0.6, 0.15, 0.1], [4.7, Y(9.6), Y(10.3), 1.8 * W, 0.4, 0.1, 0.1], [5.1, Y(9.8), Y(10.0), 0.9 * W, 0.15, 0.1, 0.1]], W1, 3);
  T.quad([2.0, Y(10.85), -1.3 * W], [2.0, Y(10.85), 1.3 * W], [3.0, Y(11.05), 1.3 * W], [3.0, Y(11.05), -1.3 * W], [-0.2, 1, 0], inner);
  extZ(T, [[4.3, Y(10.6)], [4.55, Y(10.55)], [4.1, Y(11.9)], [3.85, Y(11.9)]], -1.05 * W, 1.05 * W, screen);
  LF.box(4.75, Y(9.75), -0.75 * W, 5.2, Y(10.15), 0.75 * W, head);   // headlight on the handlebar cover
  tube(T, [3.0, Y(10.6), -3.4 * W], [3.0, Y(10.6), 3.4 * W], 0.24, 0.24, 6, inner);
  for (const s of [-1, 1]) {
    tube(T, [3.0, Y(10.6), s * 2.4 * W], [3.0, Y(10.6), s * 3.6 * W], 0.38, 0.38, 7, black);
    tube(T, [3.1, Y(10.8), s * 2.4 * W], [2.8, Y(12.3), s * 3.0 * W], 0.12, 0.1, 5, chrome);
    blob(T, 2.75, Y(12.65), s * 3.25 * W, 0.24, 0.5, 0.85, 8, 4, black);
  }
  // forks, front fender, front wheel
  for (const s of [-1, 1]) tube(T, [FX, R, s * 0.85], [FX - 2.2, Y(7.4), s * 0.85], 0.24, 0.27, 7, chrome);
  for (let j = 0; j < 7; j++) {
    const a0 = 0.45 + j / 7 * 1.7, a1 = 0.45 + (j + 1) / 7 * 1.7, ro = R + 0.45, w = 0.8, p = a => [FX + Math.cos(a) * ro, R + Math.sin(a) * ro], A = p(a0), B = p(a1), am = (a0 + a1) / 2;
    P.quad([A[0], A[1], -w], [B[0], B[1], -w], [B[0], B[1], w], [A[0], A[1], w], [Math.cos(am), Math.sin(am), 0], W1);
  }
  wheelBike(T, FX, R, R, big ? 0.95 : 0.85, { rim: big ? [0.08, 0.08, 0.09] : [0.62, 0.64, 0.67], stripe: big ? [0.7, 0.72, 0.75] : null, spokes: 5, split: big, discs: [-0.6] });
  return { P, T, LF, LR };
}

// Reflective enamel lettering, stamped on the plate rather than facing the camera.
function xePlateGeometry(g,x,y,text) {
  const face=[-1,0,0], ink=[.055,.059,.068];
  const mark=(z,h,w,d,depth,c)=>g.quad([x-depth,y+h,z],[x-depth,y+h+d,z],[x-depth,y+h+d,z+w],[x-depth,y+h,z+w],face,c);
  g.box(x+.01,y-.66,-2.32,x+.25,y+.66,2.32,ink);
  mark(-2.23,-.56,4.46,1.12,.01,PLATE);
  const strokes=[[0,.77,.31,.08],[.25,.39,.075,.43],[.25,0,.075,.41],[0,0,.31,.08],[0,0,.075,.41],[0,.39,.075,.43],[0,.38,.31,.08]];
  for(let i=0;i<text.length;i++) {
    const bits=[63,6,91,79,102,109,125,7,127,111,119][parseInt(text[i],11)], left=-2+i*.46+(i>=3?.23:0);
    for(let j=0;j<7;j++) if(bits&(1<<j)){
      const [z,h,w,d]=strokes[j]; mark(left+z,h-.42,w,d,.034,ink);
    }
  }
  mark(-.69,-.02,.2,.075,.034,ink);
  for(const s of [-1,1]) mark(s*2.12-.045,-.04,.09,.09,.04,[.31,.33,.37]);
}

// A Vietnamese motorbike plate: nearly square, two lines ("29-H1" over "123.45"), centred on the origin, facing back.
function xeBikePlate(g, a, b) {
  const face = [-1, 0, 0], ink = [0.055, 0.059, 0.068], bits = { A: 119, C: 57, E: 121, F: 113, H: 118, L: 56, P: 115 }, dig = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  const mark = (z, h, w, d, dep, c) => g.quad([-dep, h, z], [-dep, h + d, z], [-dep, h + d, z + w], [-dep, h, z + w], face, c);
  g.box(0.01, -0.76, -1.02, 0.14, 0.76, 1.02, ink); mark(-0.97, -0.71, 1.94, 1.42, 0.01, PLATE);
  const strokes = [[0, 0.5, 0.2, 0.06], [0.16, 0.26, 0.055, 0.28], [0.16, 0, 0.055, 0.27], [0, 0, 0.2, 0.06], [0, 0, 0.055, 0.27], [0, 0.26, 0.055, 0.28], [0, 0.25, 0.2, 0.06]];
  const line = (t, h) => { const n = t.length, w = 0.325; for (let i = 0; i < n; i++) { const z = -n * w / 2 + 0.06 + i * w, ch = t[i]; if (ch === '-') { mark(z, h + 0.25, 0.18, 0.06, 0.03, ink); continue; } if (ch === '.') { mark(z + 0.07, h, 0.07, 0.07, 0.03, ink); continue; } const q = bits[ch] || dig[+ch]; for (let j = 0; j < 7; j++) if (q & (1 << j)) mark(z + strokes[j][0], h + strokes[j][1], strokes[j][2], strokes[j][3], 0.03, ink); } };
  line(a, 0.09); line(b, -0.63);
}

// Rounded road and track variants, while the detailed car is loading.
function buildHyperCar(C, track = true) {
  const hl = 23, hw = 10.2, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo();
  const dark = [0.035, 0.035, 0.04], carbon = [0.07, 0.07, 0.08], head = [1, 0.97, 0.9], led = [0.9, 0.95, 1], tail = [1, 0.06, 0.08], metal = [0.5, 0.5, 0.53];
  const wr = 3.55, ww = 3.0, wz = hw - 1.6, wx = [13.4, -13.6];
  bodyLoft(P, [[-hl, 3.2, 8.0, 8.6, 1.2], [-22, 2.0, 8.9, 9.6, 2.0], [-18, 1.4, 9.3, 10.2, 2.6], [-13, 1.4, 9.2, 10.2, 2.8], [-8, 1.4, 8.6, 9.9, 2.8], [-2, 1.4, 7.6, 9.6, 2.6],
    [4, 1.4, 7.2, 9.5, 2.6], [9, 1.3, 7.2, 9.8, 2.6], [13, 1.3, 7.45, 10.0, 2.6], [17, 1.2, 6.6, 9.8, 2.2], [21, 1.2, 4.8, 9.0, 1.6], [hl, 1.8, 3.8, 7.4, 1.2]], W1);
  cabin(P, T, C, [-10.8, 9.0], -4.6, 0.2, [6.8, 7.25], 11.4, 8.0, 5.2, { cw: 0.8 });
  // front fender humps, the bonnet lower between them
  for (const s of [-1, 1]) { shiftMark(P); bodyLoft(P, [[8.5, 6.9, 7.5, 2.3, 0.5, 0.3, 0.1], [13.4, 7.2, 8.15, 2.6, 0.6, 0.3, 0.1], [18.2, 6.2, 7.0, 2.2, 0.5, 0.3, 0.1]], W1, 3); shiftZ(P, s * (hw - 2.8)); }
  // rear haunches over the wheels
  for (const s of [-1, 1]) { shiftMark(P); bodyLoft(P, [[-19.5, 8.6, 9.2, 2.4, 0.5, 0.3, 0.1], [-13.6, 9.0, 9.95, 2.8, 0.6, 0.3, 0.1], [-8.5, 8.4, 9.0, 2.4, 0.5, 0.3, 0.1]], W1, 3); shiftZ(P, s * (hw - 2.6)); }
  // Rear deck, rising glasshouse buttresses and the fluted engine cover.
  const mesh = [0.125,0.135,0.15], satin = [0.28,0.32,0.36];
  bodyLoft(T, [[-21,9.2,9.65,4.6,.25],[-16,9.4,9.85,4.8,.38],[-11,9.2,9.64,4.15,.2]], [0.075,0.107,0.129], 3);
  for (const s of [-1,1]) {
    const rib = (x0,y0,z0,x1,y1,z1,r,c,g=T) => tube(g,[x0,y0,s*z0],[x1,y1,s*z1],r,r,6,c);
    rib(-20.5,9.6,4.6,-12.4,9.7,4.8,.16,satin);
    rib(-12.4,9.7,4.8,-4.1,11.32,4.95,.26,W1,P);
    for (let i=0;i<6;i++) {
      const x=-20.2+i*1.49, y=9.83+.26*Math.sin(i*.63);
      T.quad([x,y,0],[x+.42,y+.09,0],[x+1,y-.05,4.2*s],[x+.58,y-.11,4.2*s],[0,1,0],i%2?mesh:carbon);
    }
    // Narrow profiled spoiler, raised on two forged supports on the track car.
    if (track) {
      rib(-21.8,8.8,4.7,-20.6,10.85,4.1,.26,mesh);
      rib(-20.6,10.85,4.1,-21.8,11.54,4.1,.23,carbon);
      T.quad([-23.66,11.96,s*8.88],[-20.7,11.42,s*8.88],[-20.52,10.99,s*8.88],[-23.82,11.15,s*8.88],[0,0,s],carbon);
    }
    for(let i=0;i<5;i++) {
      const wing=(j,d)=>{const t=j/5;return [-22.9+1.18*t*t+d*(track?2.1:1.4),(track?11.63:9.38)-.36*d-.43*t*t,(track?8.9:8.1)*t*s]};
      T.quad(wing(i,0),wing(i+1,0),wing(i+1,1),wing(i,1),[.17,1,s*i*.02],carbon);
      tube(T,wing(i,0),wing(i+1,0),.095,.095,5,mesh);
    }
    // Narrow red light ribbons under a smoke lens. Segments recede around the shoulders.
    for (let i=0;i<9;i++) {
      const p=(i,h)=>{const t=i/9;return [-23.53+.79*Math.pow(t,5),7.5-.26*t+.62*t*t*t+h,s*(.47+8.28*t)]};
      const N=[-1,.2,s*i*.061];
      const ribbon=(g,lo,hi,col,x,gap=0)=>{
        const q=(j,h)=>{const a=p(j,h);a[0]+=x;return a};
        g.quad(q(i+gap,lo),q(i+1-gap,lo),q(i+1-gap,hi),q(i+gap,hi),N,col);
      };
      ribbon(T,-.47,.39,dark,.14);
      ribbon(LR,-.07,.18,tail,0);
      if(i>3) ribbon(LR,-.31,-.16,[.77,.038,.02],.02,.08);
      ribbon(T,.19,.27,[.65,.22,.16],.04);
    }
    rib(-22.75,7.87,8.71,-20.1,7.7,9.32,.14,tail,LR);
    // Spun finish exhausts with dark recessed bores.
    const z=track?3.5:5.8;
    tube(T,[-23.85,4.2,s*z],[-20.5,4.2,s*z],.82,.78,16,metal);
    discX(T,-23.88,4.2,s*z,.63,-1,[.022,.021,.023],16,.24);
    rib(-23.44,3.29,6.8,-23.31,3.32,7.91,.087,[.51,.034,.024]);
  }
  T.box(-23.16,3.33,-7.87,-21.5,7.15,7.87,dark);
  for(let i=0;i<5;i++) T.box(-23.27,5.02+i*.39,-7.64,-23.14,5.11+i*.39,7.64,i%2?mesh:satin);
  T.box(-23.46,4.94,-2.49,-23.1,6.45,2.49,carbon);
  xePlateGeometry(T,-23.51,5.68,track?'30A38142':'29A79052');
  bodyLoft(T,[[-23.8,1.38,2.06,7.7,.38],[-22.7,1.23,2.82,8.3,.4],[-19,1.02,3.2,8.9,.6]],carbon,3);
  for(let k=-3;k<=3;k++){
    const z=k*2.3;
    T.quad([-23.98,1.09,z],[-23.86,2.68,z],[-20.8,2.81,z],[-20.19,.95,z],[0,0,1],mesh);
    tube(T,[-23.98,1.09,z],[-23.86,2.68,z],.068,.068,5,satin);
  }
  // front: splitter, central intake, slim headlights swept back
  T.box(20.6, 0.7, -9.2, hl + 0.6, 1.1, 9.2, carbon);
  T.box(21.0, 1.1, -4.6, hl + 0.3, 3.3, 4.6, dark);
  for (const s of [-1, 1]) {
    sideBox(T, s, 20.2, 1.1, hl - 0.1, 3.6, 5.6, 8.6, dark);
    poly(LF, [[22.4, 4.4, s * 4.4], [19.4, 6.4, s * 8.6], [18.8, 6.35, s * 8.9], [21.6, 4.2, s * 5.0]].map(p => [p[0], p[1] + 0.12, p[2]]), [0.35, 0.93, 0], head);
    poly(LF, [[22.6, 4.0, s * 4.6], [20.0, 5.6, s * 8.9], [19.8, 5.45, s * 8.95], [22.4, 3.85, s * 4.8]].map(p => [p[0] + 0.15, p[1], p[2]]), [0.6, 0.8, 0], led);
    // side: big intake ahead of the rear wheel, door blade, mirror on a stalk, carbon sill
    sideBox(T, s, -9.4, 3.4, -5.6, 7.6, hw - 1.3, hw + 0.06, dark);
    sideBox(P, s, -5.8, 3.0, -5.0, 7.8, hw - 0.6, hw + 0.3, W1);
    sideBox(P, s, 3.6, 7.5, 5.4, 8.6, 7.9, 10.6, W1); sideBox(T, s, 3.55, 7.65, 3.6, 8.45, 8.2, 10.4, [0.55, 0.6, 0.66]);
    sideBox(T, s, -10.5, 0.95, 10, 1.55, hw - 0.5, hw + 0.12, carbon);
  }
  for (const x of wx) { wheelArch(P, T, x, wr, hw, carbon); for (const s of [-1, 1]) carWheel(T, x, wr, s * wz, wr, ww, 14, C.tire, C.hub); }
  calipers(T, wx, wr, wz, ww, [0.85, 0.1, 0.1]);
  return { P, T, LF, LR, wheel: W => wheelCar(W, wr, ww, { rim: [0.05, 0.05, 0.055], spokes: 10, split: false }) };
}
// All vehicle models by key for buildVehicleModels() and the FBX export.
function vehicleBuilders(C) {
  return {
    // the everyday cars and the bus: CC0 kit models (3n-kitmesh.js); KIT_ON = false brings back the hand-built ones
    sedan: () => KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.sedan, 'sedan') : buildCar(C, VDEF.sedan, 'sedan'), taxi: () => KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.taxi, 'taxi') : buildCar(C, VDEF.taxi, 'taxi'),
    police: () => KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.police, 'police') : buildCar(C, VDEF.police, 'police'), hatch: () => KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.hatch, 'hatch') : buildCar(C, VDEF.hatch, 'hatch'),
    suv: () => KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.sedan, 'suv') : buildCar(C, VDEF.sedan, 'suv'), van: () => buildMinibus(C, VDEF.van), apc: () => buildApc(C, MODEL_DEF.apc), bus: () => KIT_ON && KIT_CAR_ON ? kitCar(C, VDEF.bus, 'bus') : buildBus(C, VDEF.bus),
    sport: () => buildHyperCar(C, false), sport_gt: () => buildGTCar(C),
    sport_r35: () => buildGTWide(C), sport_f8: () => buildMidEngine(C), sport_hy: () => buildHyperCar(C), sport_sv: () => buildWedge(C), sedan_rs: () => buildSedanRS(C),
    pickup: () => buildPickup(C), truck: () => buildTruck(C, 'kin'), truck_mui: () => buildTruck(C, 'mui'), truck_ben: () => buildTruck(C, 'ben'), truck_fire: () => buildFireTruck(C), tank: () => buildTank(C),   // 3h2-xemoi.js
    sedan_lux: () => buildLuxSedan(C), suv_lx: () => buildBigSUV(C), moto_tg: () => buildTayGa(C, true), moto_vi: () => buildTayGa(C, false),
    moto_xl: () => buildXichLo(C), moto_bg: () => buildBaGac(C),   // 6zo-nguoiviet.js
    moto: () => scaleModel(buildScooterSH(C), 0.82), moto_sh2: () => buildScooter2(C), moto_ex: () => buildUnderbone(C),
    moto_rr: () => buildSportBike(C, { acc: [0.78, 0.06, 0.08], rim: [0.05, 0.05, 0.055], stripe: [0.78, 0.06, 0.08], caliper: [0.8, 0.1, 0.1] }),
    moto_cs: () => buildSportBike(C, { acc: [0.12, 0.3, 0.85], rim: [0.06, 0.06, 0.07], stripe: [0.12, 0.3, 0.85], caliper: [0.75, 0.1, 0.1] }),   // traffic police (6zb-csgt.js): white, blue stripe
    moto_r15: () => buildSportBike(C, { acc: [0.05, 0.05, 0.055], low: [0.05, 0.05, 0.055], rim: [0.12, 0.28, 0.78], frame: [0.7, 0.72, 0.75], arm: [0.12, 0.12, 0.13], shock: [0.12, 0.28, 0.78], caliper: [0.85, 0.62, 0.18] }),
  };
}
// the models that came from the user's pictures, with their names for the FBX files
const PICTURE_MODELS = [
  ['sport_r35', 'oto_gt_den'], ['sport_f8', 'oto_sieu_xe_do'], ['sport_sv', 'oto_sieu_xe_tim'], ['sedan_rs', 'oto_sedan_trang'],
  ['moto', 'xe_may_tay_ga_trang'], ['moto_sh2', 'xe_may_tay_ga_trang_2'], ['moto_ex', 'xe_may_con_tay_den_xanh_la'], ['moto_rr', 'xe_may_the_thao_do_den'], ['moto_r15', 'xe_may_the_thao_xanh'],
];
