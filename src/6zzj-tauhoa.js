/* =========================================================
   TÀU HỎA (người dùng yêu cầu: thế giới đặc sắc hơn). A closed railway round the city, 34 600 units long,
   run clockwise by two passenger trains; four stations, level crossings with barriers, an iron bridge over
   the river, a tunnel through a red mountain and a "phố đường tàu": cafés with their tables beside the rails,
   cleared away each time a train comes. One can ride (seat, roof, the driver's cab) or jump on and off.
   - The line is a rounded rectangle (TRK). trAt(s) → {x, y, a}; trD(x, y): signed distance from it
     (outside > 0); trS(x, y): the place along it. A side offset w is to the right of the travel = inwards.
   - T.s is the front of a train, its cars behind it (TR_CARS). Everything is placed by code each frame.
   ========================================================= */
const TRK = { x0: -560, y0: -1000, x1: 8620, y1: 7130, R: 380 };
{ const W = TRK.x1 - TRK.x0 - 2 * TRK.R, H2 = TRK.y1 - TRK.y0 - 2 * TRK.R, q = TRK.R * Math.PI / 2; TRK.W = W; TRK.H = H2; TRK.q = q; TRK.L = 2 * W + 2 * H2 + 4 * q; TRK.seg = [0, W, W + q, W + q + H2, W + 2 * q + H2, 2 * W + 2 * q + H2, 2 * W + 3 * q + H2, 2 * W + 3 * q + 2 * H2]; }
const trMod = s => ((s % TRK.L) + TRK.L) % TRK.L;
function trAt(s) {
  s = trMod(s); const { x0, y0, x1, y1, R, W, H, seg: g } = TRK, arc = (cx, cy, a0, d) => { const t = a0 + d / R; return { x: cx + Math.cos(t) * R, y: cy + Math.sin(t) * R, a: t + Math.PI / 2 }; };
  if (s < g[1]) return { x: x0 + R + s, y: y0, a: 0 };
  if (s < g[2]) return arc(x1 - R, y0 + R, -Math.PI / 2, s - g[1]);
  if (s < g[3]) return { x: x1, y: y0 + R + s - g[2], a: Math.PI / 2 };
  if (s < g[4]) return arc(x1 - R, y1 - R, 0, s - g[3]);
  if (s < g[5]) return { x: x1 - R - (s - g[4]), y: y1, a: Math.PI };
  if (s < g[6]) return arc(x0 + R, y1 - R, Math.PI / 2, s - g[5]);
  if (s < g[7]) return { x: x0, y: y1 - R - (s - g[6]), a: -Math.PI / 2 };
  return arc(x0 + R, y0 + R, Math.PI, s - g[7]);
}
function trD(x, y) {
  const { x0, y0, x1, y1, R } = TRK, qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + R, qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + R;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - R;
}
// no grass on the line, the platforms, the café street
function trClear(x, y) {
  const d = trD(x, y); if (d > 100 || d < -110) return false; if (Math.abs(d) < 17) return true; const s = trS(x, y);
  for (const S of TR.ST) if (Math.abs(s - S.s) < S.len / 2 + 4 && d < 0 && d > -52 || Math.abs(s - S.s) < 174 && d < -40 && d > -100) return true;
  for (const c of TR.X) if (Math.abs(s - c.s) < c.w + 26 && Math.abs(d) < 48) return true;
  return s > TR.street.s0 - 8 && s < TR.street.s1 + 8 && Math.abs(d) < 26;
}
function trS(x, y) {
  const { x0, y0, x1, y1, R, seg: g } = TRK, L = x < x0 + R, Rr = x > x1 - R, T = y < y0 + R, B = y > y1 - R, ang = (cx, cy, a0) => clamp(wrapAng(Math.atan2(y - cy, x - cx) - a0), 0, Math.PI / 2) * R;
  if (T && Rr) return g[1] + ang(x1 - R, y0 + R, -Math.PI / 2); if (B && Rr) return g[3] + ang(x1 - R, y1 - R, 0); if (B && L) return g[5] + ang(x0 + R, y1 - R, Math.PI / 2); if (T && L) return g[7] + ang(x0 + R, y0 + R, Math.PI);
  const d = [y - y0, x1 - x, y1 - y, x - x0].map(Math.abs), k = d.indexOf(Math.min(...d));
  return k === 0 ? x - x0 - R : k === 1 ? g[2] + y - y0 - R : k === 2 ? g[4] + x1 - R - x : g[6] + y1 - R - y;
}
// a point beside the line: w to the right of the travel (inwards)
const trPt = (s, w) => { const p = trAt(s); return [p.x - Math.sin(p.a) * w, p.y + Math.cos(p.a) * w, p.a]; };
const TR_LOCO = 150, TR_COACH = 172, TR_GAP = 8, TR_N = 3, TR_LEN = TR_LOCO + TR_N * (TR_COACH + TR_GAP), TR_W = 14.5, TR_V = 230, TR_ACC = 24;
const TR_CARS = [{ c: TR_LOCO / 2, l: TR_LOCO }]; for (let k = 0; k < TR_N; k++) TR_CARS.push({ c: TR_LOCO + TR_GAP + TR_COACH / 2 + k * (TR_COACH + TR_GAP), l: TR_COACH });
const TR_FLOOR = 10, TR_ROOF = 38;
const TR = { X: [], ST: [], T: [], cafe: [], street: null, tun: null, ride: null, wait: [], bells: 0, done: 0, rides: 0, seen: 0, sm: {} };
const TR_TICKET = 15000;

/* ---------- where things stand ---------- */
(() => {
  // the crossings: wherever the line runs over a road
  let r = null; const L = TRK.L;
  for (let s = 0; s < L; s += 5) {
    const p = trAt(s), on = surfaceAt(p.x, p.y) === SURF.road;
    if (on) { if (r && s - r[1] <= 12) r[1] = s; else { if (r && r[1] - r[0] > 30) TR.X.push(r); r = [s, s]; } }
  }
  if (r && r[1] - r[0] > 30) TR.X.push(r);
  TR.X = TR.X.map(([a, b], i) => { const s = (a + b) / 2, p = trAt(s); return { i, s, x: p.x, y: p.y, a: p.a, w: (b - a) / 2 + 4, on: false, k: 0, look: null }; });
  // the stations: [name, middle, the stop: the train's front at the platform's end]
  const st = (name, sub, x, y) => { const s = trS(x, y), p = trAt(s); TR.ST.push({ i: TR.ST.length, name, sub, s, x: p.x, y: p.y, a: p.a, stop: s + 350, len: 720, yard: trPt(s, 32) }); };
  st('GA THUNG LŨNG', 'cửa ngõ miền núi phía bắc', 4020, TRK.y0); st('GA ĐÔNG', 'khu cảng và quận Đông', TRK.x1, 2200); st('GA BIỂN NAM', 'xuống miền biển phía nam', 7000, TRK.y1); st('GA PHỐ CŨ', 'phố đường tàu, sang Gia Lâm', TRK.x0, 2190);
  // phố đường tàu, on the west side
  TR.street = { s0: trS(TRK.x0, 5760), s1: trS(TRK.x0, 5040) }; TR.street.s = (TR.street.s0 + TR.street.s1) / 2; { const p = trAt(TR.street.s); TR.street.x = p.x; TR.street.y = p.y; }
  TR.river = { s0: trS(TRK.x0, 3470), s1: trS(TRK.x0, 3130) };
  // the tunnel: where a mesa stands on the line
  for (const M of MESAS) { const d = Math.abs(trD(M.x, M.y)); if (d > M.r * 0.9) continue; const s = trS(M.x, M.y), h = Math.sqrt((M.r * 1.2) ** 2 - d * d); TR.tun = { s0: s - h - 6, s1: s + h + 6, M }; }
  // everything that grew or lay on the line makes room (the platforms, the café street too)
  const room = (x, y, r) => {
    const d = trD(x, y); if (Math.abs(d) > 110) return false;
    if (Math.abs(d) < 24 + r) return true; const s = trS(x, y);
    for (const S of TR.ST) if (Math.abs(s - S.s) < S.len / 2 + 14 + r && d < 24 && d > -100 - r) return true;
    return s > TR.street.s0 - 20 && s < TR.street.s1 + 20 && Math.abs(d) < 86 + r;
  };
  const keep = new Set(MESAS);
  for (const A of [trees, palms, PINES, ISL_TREES, NROCKS, CACTI, BAMBOO, PEAKS_N, NPOOLS, LAVA]) cbDrop(A, t => !keep.has(t) && room(t.x, t.y, A === NROCKS ? t.r : 2));
  for (const c of circs.filter(c => c.kind !== 'water' && !(TR.tun && c.x === TR.tun.M.x && c.y === TR.tun.M.y) && room(c.x, c.y, Math.min(c.r, 30)))) rmCirc(c);
  cbDrop(lamps, l => room(l.x, l.y, 0));
  // solid: station houses, the café street's houses, the tunnel
  const box = (s, u0, u1, w0, w1, sight) => { const p = trAt(s), c = Math.round(Math.cos(p.a)), n = Math.round(Math.sin(p.a)), q = (u, w) => [p.x + u * c - w * n, p.y + u * n + w * c], a = q(u0, w0), b = q(u1, w1); return addSolid(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), sight); };
  for (const S of TR.ST) { S.box = box(S.s, -110, 110, 52, 84, true); for (const k of [-1, 1]) for (let q = 0; q < 3; q++) { const [x, y] = trPt(S.s + k * (150 + q * 70), 46); addCirc(x, y, 2, 'post'); } lights.push({ x: S.yard[0], y: S.yard[1], r: 170, warm: true }); for (const k of [-1, 1]) { const q = trPt(S.s + k * 240, 32); lights.push({ x: q[0], y: q[1], r: 150, warm: true }); } }
  if (TR.tun) box((TR.tun.s0 + TR.tun.s1) / 2, -(TR.tun.s1 - TR.tun.s0) / 2, (TR.tun.s1 - TR.tun.s0) / 2, -26, 26, true);
  const St = TR.street, n = Math.floor((St.s1 - St.s0) / 45); St.H = [];
  for (let k = 0; k < n; k++) for (const e of [-1, 1]) {
    const s = St.s0 + (k + 0.5) * (St.s1 - St.s0) / n; if (k === (n >> 1) && e > 0) continue;   // one gap: the lane in from the avenue
    const h = hash3(k, e + 2, 771), H = { s, e, h, cafe: k % 2 === (e > 0 ? 0 : 1) && k > 0 && k < n - 1, box: box(s, -22.6, 22.6, e > 0 ? 27.5 : -76, e > 0 ? 76 : -27.5, true) }; St.H.push(H);
    if (H.cafe) for (const u of [-11, 11]) TR.cafe.push({ s: s + u, e, H, seed: hash3(k, u + 40, 91 + e), ppl: null });
  }
  for (let k = 0; k < 6; k++) { const p = trAt(St.s0 + 60 + k * 120); lights.push({ x: p.x, y: p.y, r: 120, warm: true }); }
  for (const c of TR.X) { const q = trPt(c.s + c.w + 16, 38); c.hut = { x: q[0], y: q[1] }; addSolid(q[0] - 7, q[1] - 7, q[0] + 7, q[1] + 7, false); for (const e of [-1, 1]) for (const f of [-1, 1]) { const g = trPt(c.s + f * (c.w + 4), e * 27); addCirc(g[0], g[1], 2, 'post'); } }
  // two trains, half a lap apart
  for (let k = 0; k < 2; k++) TR.T.push({ id: k, s: TR.ST[k * 2].stop, v: 0, st: k * 2, dwell: 8, len: TR_LEN, trip: 0, clk: 0, hornT: 0, man: false, thr: 0 });
})();

/* ---------- meshes ---------- */
function buildTau() {
  const L = TRK.L, bal = rgb01('#6f6a62'), bal2 = rgb01('#5f5a53'), conc = rgb01('#9a968c'), steel = rgb01('#8f8a84'), rust = rgb01('#5b4335'), up = [0, 1, 0], yel = rgb01('#e8c36a'), cream = rgb01('#f3ead2'), red = rgb01('#a63a2a'), green = rgb01('#2f5d50'), dark = rgb01('#2a2c30');
  const Q = (g, s0, s1, w0, y0, w1, y1, col, n) => { const a = trPt(s0, w0), b = trPt(s1, w0), c = trPt(s1, w1), d = trPt(s0, w1); g.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], n || up, col); };
  const xAt = s => TR.X.find(c => s > c.s - c.w && s < c.s + c.w), rv = s => s > TR.river.s0 && s < TR.river.s1, inSt = s => s > TR.street.s0 - 10 && s < TR.street.s1 + 10;
  for (let s = 0; s < L; s += 30) {
    const e = Math.min(L, s + 30), m = s + 15, p = trAt(m), g = chunkAt(p.x, p.y).g.solid, X = xAt(m), nr = [-Math.sin(p.a), 0, Math.cos(p.a)], nl = [-nr[0], 0, -nr[2]];
    if (!X && !rv(m) && !inSt(m)) { Q(g, s, e, -9.5, 0.6, 9.5, 0.6, bal); Q(g, s, e, 9.5, 0.6, 15, 0.05, bal2); Q(g, s, e, -15, 0.05, -9.5, 0.6, bal2); }
    if (inSt(m)) Q(g, s, e, -23, 0.45, 23, 0.45, rgb01('#8e877c'));
    for (const w of [-5.2, 5.2]) { const h = X ? 0.95 : 1.9, b = 0.3; Q(g, s, e, w - 0.45, h, w + 0.45, h, steel); Q(g, s, e, w + 0.45, h, w + 0.45, b, rust, nr); Q(g, s, e, w - 0.45, b, w - 0.45, h, rust, nl); }
  }
  for (let s = 4; s < L; s += 9) { if (xAt(s)) continue; const p = trAt(s), g = chunkAt(p.x, p.y).g.solid, f = [Math.cos(p.a), 0, Math.sin(p.a)], v = hash3(s | 0, 3, 5) % 5, c = shade(conc, 0.82 + v * 0.06); Q(g, s - 1.3, s + 1.3, -9.5, 1.1, 9.5, 1.1, c); const a = trPt(s + 1.3, -9.5), b = trPt(s + 1.3, 9.5), a2 = trPt(s - 1.3, -9.5), b2 = trPt(s - 1.3, 9.5); g.quad([a[0], 0.6, a[1]], [b[0], 0.6, b[1]], [b[0], 1.1, b[1]], [a[0], 1.1, a[1]], f, shade(c, 0.7)); g.quad([a2[0], 0.6, a2[1]], [b2[0], 0.6, b2[1]], [b2[0], 1.1, b2[1]], [a2[0], 1.1, a2[1]], [-f[0], 0, -f[2]], shade(c, 0.7)); }
  // a box in the line's own frame at s (straight pieces only)
  const bx = (g, s, u0, u1, w0, w1, y0, y1, col, top, bot) => { const p = trAt(s), c = Math.round(Math.cos(p.a)), n = Math.round(Math.sin(p.a)), a = [p.x + u0 * c - w0 * n, p.y + u0 * n + w0 * c], b = [p.x + u1 * c - w1 * n, p.y + u1 * n + w1 * c]; g.box(Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), col, top, bot); };
  const hm = (s, u0, u1, w0, w1, h) => { const a = trPt(s, 0), c = Math.round(Math.cos(a[2])), n = Math.round(Math.sin(a[2])), A = [a[0] + u0 * c - w0 * n, a[1] + u0 * n + w0 * c], B = [a[0] + u1 * c - w1 * n, a[1] + u1 * n + w1 * c]; hgMark(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1]), h); return [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1])]; };
  // face letter for signBoard: the side with normal (nx, ny)
  const sign = (s, u0, u1, w, y0, y1, out, text, col, kind) => { const p = trAt(s), c = Math.round(Math.cos(p.a)), n = Math.round(Math.sin(p.a)), a = [p.x + u0 * c - w * n, p.y + u0 * n + w * c], b = [p.x + u1 * c - w * n, p.y + u1 * n + w * c], nx = -n * out, ny = c * out, ch = chunkAt(p.x, p.y); if (ny) signBoard(ch, text, col, kind, Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], y0, y1, ny < 0 ? 'N' : 'S'); else signBoard(ch, text, col, kind, Math.min(a[1], b[1]), Math.max(a[1], b[1]), a[0], y0, y1, nx < 0 ? 'W' : 'E'); };
  // ---- crossings
  for (const c of TR.X) {
    const ch = chunkAt(c.x, c.y), g = ch.g.solid; bx(g, c.s, -c.w, c.w, -4.4, 4.4, 0.2, 0.85, rgb01('#6b5a48')); for (const e of [-1, 1]) bx(g, c.s, -c.w, c.w, e > 0 ? 6 : -11, e > 0 ? 11 : -6, 0.2, 0.75, rgb01('#6b5a48'));
    for (const e of [-1, 1]) for (const f of [-1, 1]) {
      const q = trPt(c.s + f * (c.w + 4), e * 27); g.box(q[0] - 1.7, 0, q[1] - 1.7, q[0] + 1.7, 10.4, q[1] + 1.7, rgb01('#d9d5c8'), rgb01('#c33a2c')); g.cyl(q[0], q[1], 10.4, 27, 0.5, 6, rgb01('#d9d5c8'));
      const A = trAt(c.s).a, d = [Math.cos(A) * 5, Math.sin(A) * 5]; for (const z of [-1, 1]) sBeam(g, [q[0] - d[0], 24 - 3.4 * z, q[1] - d[1]], [q[0] + d[0], 24 + 3.4 * z, q[1] + d[1]], 1, z > 0 ? rgb01('#f2efe6') : rgb01('#c33a2c'));
    }
    g.box(c.hut.x - 7, 0, c.hut.y - 7, c.hut.x + 7, 22, c.hut.y + 7, yel); g.hip(c.hut.x - 9, c.hut.y - 9, c.hut.x + 9, c.hut.y + 9, 22, 6, 9, red); ch.g.nglow.box(c.hut.x - 7.2, 9, c.hut.y - 3, c.hut.x + 7.2, 16, c.hut.y + 3, rgb01('#ffdf9a')); hgMark(c.hut.x - 7, c.hut.y - 7, c.hut.x + 7, c.hut.y + 7, 24);
  }
  // ---- stations: a yellow colonial hall, a long platform with roofs on iron posts, benches, a clock
  for (const S of TR.ST) {
    const ch = chunkAt(S.x, S.y), g = ch.g.solid, h = S.len / 2;
    Q(g, S.s - h, S.s + h, 15.6, 0.45, 50, 0.45, rgb01('#b9b2a3')); Q(g, S.s - h, S.s + h, 15.6, 0.02, 15.6, 0.45, conc, [Math.sin(S.a), 0, -Math.cos(S.a)]); Q(g, S.s - h, S.s + h, 17.4, 0.7, 19.4, 0.7, rgb01('#e6b422'));
    Q(g, S.s - 170, S.s + 170, 50, 0.4, 98, 0.4, rgb01('#a29b8d'));
    bx(g, S.s, -110, 110, 52, 84, 0, 30, yel, cream); bx(g, S.s, -34, 34, 49.6, 86, 0, 42, yel, cream); bx(g, S.s, -112, 112, 51, 85, 28.4, 30.6, cream); bx(g, S.s, -36, 36, 48.8, 86.8, 40, 42.6, cream); bx(g, S.s, -111, 111, 51.6, 84.4, 0, 3, rgb01('#8a7a60'));
    { const b = hm(S.s, -110, 110, 52, 84, 40); g.hip(b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3, 30.6, 12, 14, red); const t = hm(S.s, -34, 34, 50, 86, 58); g.hip(t[0] - 3, t[1] - 3, t[2] + 3, t[3] + 3, 42.6, 14, 16, red); }
    for (let u = -96; u <= 96; u += 24) { if (Math.abs(u) < 30) continue; for (const [w0, w1] of [[51.4, 52.2], [83.8, 84.6]]) { bx(g, S.s, u - 6, u + 6, w0, w1, 6, 23, green); bx(g, S.s, u - 7, u + 7, w0 - 0.2, w1 + 0.2, 23, 25, cream); bx(ch.g.nglow, S.s, u - 4.6, u + 4.6, w0 - 0.15, w1 + 0.15, 9, 21, rgb01('#ffd98c')); } }
    for (const e of [-1, 1]) for (const w of [60, 76]) { const u = e * 110; bx(g, S.s, u - 0.6, u + 0.6, w - 5, w + 5, 6, 23, green); bx(g, S.s, u - 0.8, u + 0.8, w - 6, w + 6, 23, 25, cream); bx(ch.g.nglow, S.s, u - 0.8, u + 0.8, w - 3.6, w + 3.6, 9, 21, rgb01('#ffd98c')); }
    for (const [w0, w1] of [[49, 49.8], [85.9, 86.6]]) { for (const u of [-20, 0, 20]) { bx(g, S.s, u - 6.6, u + 6.6, w0, w1, 0.6, 23, dark); bx(ch.g.nglow, S.s, u - 5.4, u + 5.4, w0 - 0.2, w1 + 0.2, 1, 21, rgb01('#ffe3a6')); } }
    for (const [w, o] of [[48.6, -1], [87, 1]]) { sign(S.s, -30, 30, w, 27, 37, o, S.name, '#a5281c', 'label'); }
    { const q = trPt(S.s, 68); g.box(q[0] - 7, 50, q[1] - 7, q[0] + 7, 70, q[1] + 7, yel, cream); g.hip(q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9, 70, 10, 9, red); for (const [dx, dy] of [[7.2, 0], [-7.2, 0], [0, 7.2], [0, -7.2]]) ch.g.glow.box(q[0] + dx - (dx ? 0.3 : 4.4), 56, q[1] + dy - (dy ? 0.3 : 4.4), q[0] + dx + (dx ? 0.3 : 4.4), 65, q[1] + dy + (dy ? 0.3 : 4.4), rgb01('#fff3d0')); }
    for (const k of [-1, 1]) {
      const u0 = k > 0 ? 130 : -310, u1 = u0 + 180, q = trAt(S.s + (u0 + u1) / 2), c2 = chunkAt(q.x, q.y), g2 = c2.g.solid; bx(g2, S.s, u0, u1, 26, 58, 31, 32.6, rgb01('#7e8c86'), rgb01('#9a4a38'), true); for (let z = 0; z < 3; z++) { const u = k * (150 + z * 70); bx(g2, S.s, u - 1.2, u + 1.2, 44.8, 47.2, 0, 31, green); bx(g2, S.s, u - 0.8, u + 0.8, 30, 46, 27, 28.4, green); bx(c2.g.nglow, S.s, u - 3, u + 3, 36, 38, 30.2, 31, rgb01('#fff0c8')); if (z < 2) { const a = u + k * 35; bx(g2, S.s, a - 14, a + 14, 42.5, 47, 4, 5, rgb01('#8b5a35')); bx(g2, S.s, a - 14, a + 14, 47, 47.8, 5, 10.5, rgb01('#8b5a35')); for (const e of [-11, 11]) bx(g2, S.s, a + e - 0.6, a + e + 0.6, 43, 47, 0, 4, dark); } }
      sign(S.s, (u0 + u1) / 2 - 22, (u0 + u1) / 2 + 22, 25.8, 25, 31, -1, S.name, '#1f4e79', 'label');
    }
  }
  // ---- the iron bridge over the river
  { const R = TR.river, n = 6, d = (R.s1 - R.s0) / n, ir = rgb01('#8a4a36'), s = (R.s0 + R.s1) / 2, h = (R.s1 - R.s0) / 2, g = chunkAt(...trPt(s, 0)).g.solid;
    for (const w of [-7, 7]) bx(g, s, -h, h, w - 1.6, w + 1.6, -5, 0.5, ir, ir, true); bx(g, s, -h, h, -18, 18, -1.2, 0.35, rgb01('#6b5a48'), null, true);
    for (const w of [-18.5, 18.5]) { const P = (u, y) => { const q = trPt(R.s0 + u, w); return [q[0], y, q[1]]; }; sBeam(g, P(0, 1), P(2 * h, 1), 2.4, ir); for (let k = 0; k <= n; k++) { const top = q => 14 + 32 * Math.sin(Math.PI * (q + 0.35) / (n + 0.7)); sBeam(g, P(k * d, 0), P(k * d, top(k)), 1.8, ir); if (k < n) { sBeam(g, P(k * d, top(k)), P(k * d + d, top(k + 1)), 2.4, ir); sBeam(g, k % 2 ? P(k * d, 1) : P(k * d, top(k)), k % 2 ? P(k * d + d, top(k + 1)) : P(k * d + d, 1), 1.4, ir); } } }
    for (let k = 1; k < n; k++) { const a = trPt(R.s0 + k * d, -18.5), b = trPt(R.s0 + k * d, 18.5), y = 14 + 32 * Math.sin(Math.PI * (k + 0.35) / (n + 0.7)); if (y > 43) sBeam(g, [a[0], y, a[1]], [b[0], y, b[1]], 1.6, ir); }
    for (const u of [-h / 3, h / 3]) bx(g, s, u - 7, u + 7, -15, 15, -30, -5, conc); }
  // ---- the tunnel: a stone gallery with dark mouths, lamps inside
  if (TR.tun) { const T = TR.tun, s = (T.s0 + T.s1) / 2, h = (T.s1 - T.s0) / 2, g = chunkAt(...trPt(s, 0)).g.solid, st = rgb01('#8d8576'), inn = rgb01('#4a4640'), bk = [0.012, 0.012, 0.014];
    for (const e of [-1, 1]) bx(g, s, -h, h, e > 0 ? 20 : -26, e > 0 ? 26 : -20, 0, 62, st); bx(g, s, -h, h, -26, 26, 54, 66, st, shade(st, 1.1), true);
    for (const e of [-1, 1]) for (let u = -h + 20; u < h - 10; u += 40) { bx(g, s, u - 2, u + 2, e > 0 ? 18.6 : -20, e > 0 ? 20 : -18.6, 0, 54, inn); bx(chunkAt(...trPt(s, 0)).g.glow, s, u + 16, u + 24, e > 0 ? 19.2 : -20, e > 0 ? 20 : -19.2, 34, 36, rgb01('#ffd08a')); }
    for (const f of [-1, 1]) { bx(g, s, f * h - 5, f * h + 5, -40, -20, 0, 58, st); bx(g, s, f * h - 5, f * h + 5, 20, 40, 0, 58, st); bx(g, s, f * h - 5, f * h + 5, -40, 40, 54, 74, st); bx(g, s, f * h - 7, f * h + 7, -44, 44, 74, 79, shade(st, 1.15)); sign(s, f * h - 0, f * h + 0.01, 0, 60, 70, 1, 'HẦM ĐÁ ĐỎ', '#f2efe6', 'label');
      const a = trPt(s + f * (h - 7), -20), b = trPt(s + f * (h - 7), 20), n = trAt(s).a; g.quad([a[0], 0.3, a[1]], [b[0], 0.3, b[1]], [b[0], 54, b[1]], [a[0], 54, a[1]], [Math.cos(n) * f, 0, Math.sin(n) * f], bk); }
    hm(s, -h, h, -26, 26, 66); }
  // ---- phố đường tàu: tube houses right up to the line, wires of lanterns over it, pots, washing
  { const St = TR.street, wl = ['#e8d9a8', '#cfe0d2', '#e6c0a8', '#d6d2e6', '#f0ead8', '#bcd3dc'], lc = ['#ff5a3c', '#ffd34d', '#ff8a3c', '#7dffb0'].map(rgb01);
    for (const H of St.H) {
      const p = trPt(H.s, H.e * 49.5), c = Math.round(Math.cos(p[2])), n = Math.round(Math.sin(p[2])), f = [n * H.e, -c * H.e], ch = chunkAt(p[0], p[1]), g = ch.g.solid, ht = 62 + H.h % 58, w = rgb01(wl[H.h % wl.length]);
      let top = 0; if (KIT_ON) top = kitLot({ cx: p[0], cz: p[1], f, along: 53, across: 45, h: ht, y: 0, name: 'casa_media', seed: H.h, wall: w, roof: red, vn: VN_ON }, ch); if (!top) { bx(g, H.s, -22.5, 22.5, H.e > 0 ? 23 : -76, H.e > 0 ? 76 : -23, 0, ht, w, red); hm(H.s, -22, 22, H.e > 0 ? 23 : -76, H.e > 0 ? 76 : -23, ht); }
      if (H.cafe) sign(H.s, -15, 15, H.e * 22.4, 26, 33.5, -H.e, ['CÀ PHÊ ĐƯỜNG TÀU', 'TRÀ ĐÁ ĐƯỜNG RAY', 'CÀ PHÊ SÁT RAY', 'BIA HƠI GA CŨ'][(H.h >>> 3) % 4], ['#ffd34d', '#7dffb0', '#ff8ad5', '#ffb25a'][(H.h >>> 5) % 4], 'shop');
      for (const u of [-19, 19]) { const q = trPt(H.s + u, H.e * 21.2); g.cyl(q[0], q[1], 0.5, 3.4, 1.3, 7, rgb01('#9a5a3c')); g.ico(q[0], 5.4, q[1], 2.1, rgb01((H.h + u) % 3 ? '#3f7d3a' : '#6a9a3e'), 1.2); }
    }
    for (let k = 0, s = St.s0 + 30; s < St.s1; s += 42, k++) { const a = trPt(s, -22.5), b = trPt(s + (k % 2 ? 14 : -14), 22.5), ch = chunkAt(a[0], a[1]), P = t => [lerp(a[0], b[0], t), 47 - Math.sin(Math.PI * t) * 3.5, lerp(a[1], b[1], t)]; for (let i = 0; i < 8; i++) { sBeam(ch.g.solid, P(i / 8), P((i + 1) / 8), 0.18, dark); if (i) { const q = P(i / 8); if (k % 3 === 0) { ch.g.solid.ico(q[0], q[1] - 1.9, q[2], 1.5, lc[(i + k) % 4], 1.1); ch.g.nglow.ico(q[0], q[1] - 1.9, q[2], 1.56, lc[(i + k) % 4], 1.1); } else ch.g.nglow.box(q[0] - 0.35, q[1] - 1, q[2] - 0.35, q[0] + 0.35, q[1] - 0.2, q[2] + 0.35, rgb01('#ffe9a8')); } } }
    sign(St.s0 - 12, -18, 18, -24, 0, 0.01, -1, ' ', '#fff', 'label'); }
  trMeshes();
}
// the cars themselves (model space: x forward, y up, z right; white parts take the instance's colour)
function trMeshes() {
  const W = [1, 1, 1], cr = rgb01('#f2ecdc'), dk = rgb01('#24272c'), gr = rgb01('#6f757b'), st = rgb01('#9aa0a6'), wd = rgb01('#8a5a34'), fl = rgb01('#77736a'), blu = rgb01('#1f4e8c'), yl = rgb01('#f0c23c'), lg = rgb01('#ffe7b0');
  const bogie = (g, x) => { g.box(x - 13, 2.4, -6.6, x + 13, 5.2, 6.6, dk, dk, true); for (const a of [-8, 8]) for (const s of [-1, 1]) { wheel(g, x + a, 4.4, s * 5.4, 3, 1.1, 12, gr, st); g.box(x + a - 1.6, 3.4, s * 7 - 0.5, x + a + 1.6, 5.6, s * 7 + 0.5, dk); } };
  // the coach: a floor, walls with open windows, a round roof, wooden benches in twos with an aisle
  const c = new Geo(), cT = new Geo(), G2 = new Geo(), n2 = new Geo(), hl = TR_COACH / 2, NW = 9, d = (TR_COACH - 30) / NW;
  cT.box(-hl, 7, -TR_W, hl, TR_FLOOR, TR_W, dk, fl, true); for (const x of [-hl + 26, hl - 26]) bogie(cT, x); cT.box(-22, 2.6, -9, 22, 7, 9, dk, dk, true);
  for (const s of [-1, 1]) {
    const z0 = s > 0 ? TR_W - 0.9 : -TR_W, z1 = z0 + 0.9; c.box(-hl + 12, TR_FLOOR, z0, hl - 12, 18.4, z1, W); cT.box(-hl + 12, 17, z0 - 0.12, hl - 12, 18.4, z1 + 0.12, cr, cr, true); c.box(-hl + 12, 29.6, z0, hl - 12, 33.4, z1, W, W, true); cT.box(-hl + 12, 7.4, z0 - 0.15, hl - 12, 8.8, z1 + 0.15, cr);
    for (let k = 0; k <= NW; k++) { const x = -hl + 15 + k * d; c.box(x - 2.2, 18.4, z0, x + 2.2, 29.6, z1, W); }
    for (let k = 0; k < NW; k++) { const x = -hl + 15 + k * d; cT.box(x + 2.2, 23.8, z0 + 0.25, x + d - 2.2, 24.4, z1 - 0.25, st, st, true); }
    for (const e of [-1, 1]) { const x0 = e > 0 ? hl - 2 : -hl, x1 = x0 + 2; c.box(x0, TR_FLOOR, z0, x1, 33.4, z1, W); cT.box(e > 0 ? hl - 12 : -hl + 2, 6, s > 0 ? TR_W - 4 : -TR_W, e > 0 ? hl - 2 : -hl + 12, 7, s > 0 ? TR_W : -TR_W + 4, gr, gr, true); cT.box(e > 0 ? hl - 12.5 : -hl + 11.6, TR_FLOOR, z0 + 0.1, e > 0 ? hl - 11.6 : -hl + 12.5, 30, z1 - 0.1, yl); }
    // curved roof edge
    const za = s * TR_W, zb = s * (TR_W - 4); cT.quad([-hl, 33.4, za], [hl, 33.4, za], [hl, 36.6, zb], [-hl, 36.6, zb], [0, 0.7, s * 0.7], gr); cT.quad([-hl, 33.3, za], [hl, 33.3, za], [hl, 33.3, 0], [-hl, 33.3, 0], [0, -1, 0], cr);
  }
  cT.quad([-hl, 36.6, -TR_W + 4], [hl, 36.6, -TR_W + 4], [hl, 38, 0], [-hl, 38, 0], [0, 1, -0.12], gr); cT.quad([-hl, 36.6, TR_W - 4], [hl, 36.6, TR_W - 4], [hl, 38, 0], [-hl, 38, 0], [0, 1, 0.12], gr);
  for (const e of [-1, 1]) { const x = e * (hl - 0.5); for (const s of [-1, 1]) c.box(x - 0.5, TR_FLOOR, s > 0 ? 4 : -TR_W, x + 0.5, 33.4, s > 0 ? TR_W : -4, W); c.box(x - 0.5, 28, -4, x + 0.5, 33.4, 4, W); cT.tri([x, 33.4, -TR_W], [x, 33.4, TR_W], [x, 38, 0], gr, [e, 0, 0]); cT.box(e > 0 ? hl : -hl - 4, 8, -3.4, e > 0 ? hl + 4 : -hl, 30, 3.4, dk); }
  for (let k = -3; k <= 3; k++) cT.box(k * 22 - 4, 37.4, -2.4, k * 22 + 4, 39.4, 2.4, st);
  for (const x of trRows()) for (const s of [-1, 1]) { const a = s > 0 ? 4 : -13.4, b = s > 0 ? 13.4 : -4; cT.box(x - 4, 14.2, a, x + 4, 15.2, b, wd, wd, true); cT.box(x - 4.8, 14.6, a, x - 3.8, 23.4, b, wd); cT.box(x - 3, TR_FLOOR, a + 1, x + 3, 14.2, a + 1.8, dk); cT.box(x - 3, TR_FLOOR, b - 1.8, x + 3, 14.2, b - 1, dk); }
  for (let k = -2; k <= 2; k++) G2.box(k * 30 - 9, 32, -2.4, k * 30 + 9, 33.2, 2.4, lg, lg, true);
  // night: the light of the lamps on the inside walls, seen through the windows
  for (const s of [-1, 1]) { const z = s * (TR_W - 0.95), q = (x0, x1, y0, y1) => cT.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, -s], cr); q(-hl + 12, hl - 12, TR_FLOOR, 18.4); q(-hl + 12, hl - 12, 29.6, 33.2); for (let k = 0; k <= NW; k++) { const x = -hl + 15 + k * d; q(x - 2.2, x + 2.2, 18.4, 29.6); } }
  for (const s of [-1, 1]) { const z = s * (TR_W - 1), q = (x0, x1, y0, y1) => n2.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, -s], rgb01('#c8925a')); q(-hl + 12, hl - 12, TR_FLOOR, 18.4); q(-hl + 12, hl - 12, 29.6, 33.2); for (let k = 0; k <= NW; k++) { const x = -hl + 15 + k * d; q(x - 2.2, x + 2.2, 18.4, 29.6); }
    n2.quad([-hl + 12, 33.1, s * 13], [hl - 12, 33.1, s * 13], [hl - 12, 33.1, 0], [-hl + 12, 33.1, 0], [0, -1, 0], rgb01('#e8b878')); }
  // the engine: a cab at each end, a grille, a stripe
  const l = new Geo(), lT = new Geo(), LG = new Geo(), h2 = TR_LOCO / 2;
  lT.box(-h2 + 3, 7, -13, h2 - 3, TR_FLOOR, 13, dk, dk, true); for (const x of [-h2 + 28, h2 - 28]) bogie(lT, x); lT.box(-26, 2.4, -9, 26, 7, 9, gr, gr, true);
  l.box(-h2 + 4, TR_FLOOR, -13.6, h2 - 26, 35, 13.6, W, gr); lT.box(-h2 + 3.8, 18, -13.8, h2 - 25.9, 21, 13.8, cr); lT.box(-h2 + 3.7, 11, -13.9, h2 - 25.8, 12.6, 13.9, yl);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const x = -50 + k * 13; lT.box(x, 23, s * 13.7 - 0.3, x + 9, 31, s * 13.7 + 0.3, dk); }
  for (let k = 0; k < 4; k++) lT.cyl(-46 + k * 20, 0, 35, 37.6, 6, 12, st, dk); lT.box(30, 35, -3, 38, 39.4, 3, dk);
  { const x0 = h2 - 26, x1 = h2 - 2; for (const s of [-1, 1]) { const z = s * 13; l.box(x0, TR_FLOOR, s > 0 ? 12.7 : -13.6, x1, 22, s > 0 ? 13.6 : -12.7, W); l.box(x0, 31, s > 0 ? 12.7 : -13.6, x1 - 4, 35, s > 0 ? 13.6 : -12.7, W, W, true); l.box(x1 - 3, 22, z - 0.5, x1 - 1.4, 31.4, z + 0.5, W); lT.box(x0, 18, s > 0 ? 13.6 : -13.8, x1, 21, s > 0 ? 13.8 : -13.6, cr); }
    l.box(x1 - 1, TR_FLOOR, -13.6, x1 + 2, 22, 13.6, W, W, true); lT.box(x1 + 1.9, 13, -13.6, x1 + 2.2, 17, 13.6, cr); l.box(x1 - 4, 31, -13.6, x1, 35, 13.6, W, W, true); lT.box(x0 - 2, 34.6, -13.8, x1 + 0.6, 36, 13.8, gr, gr, true); l.box(x1 - 2.6, 22, -0.6, x1 - 1.4, 31, 0.6, W); lT.box(x1 - 8, TR_FLOOR, -12.6, x1 - 1, 20.6, 12.6, dk, gr); lT.box(x1 - 14, 14, -8, x1 - 9.4 - 3, 15.4, -2, wd, wd, true); lT.box(x1 - 15, 15, -8, x1 - 14, 23, -2, wd);
    lT.box(x1 + 2, 4, -12, x1 + 5, 8.5, 12, yl); l.cone && 0; for (const s of [-1, 1]) { LG.cyl && LG.box(x1 + 2, 14.4, s * 9 - 1.8, x1 + 2.7, 17.6, s * 9 + 1.8, [1, 0.96, 0.84]); } LG.box(x1 - 0.2, 32, -2.4, x1 + 0.6, 34.6, 2.4, [1, 0.96, 0.84]); lT.box(-h2 + 1, 8, -3.4, -h2 + 4, 30, 3.4, dk); }
  IM.trCar = glInst(c, 8); IM.trCarT = glInst(cT, 8); IM.trLocoT = glInst(lT, 4); IM.trCarG = glInst(G2, 8); IM.trCarN = glInst(n2, 8); IM.trLoco = glInst(l, 4); IM.trLocoG = glInst(LG, 4);
  const arm = new Geo(); for (let k = 0; k < 7; k++) arm.box(k * 6, -0.6, -0.35, k * 6 + 6, 0.6, 0.35, k % 2 ? [0.95, 0.94, 0.9] : rgb01('#c8291c'), null, true); arm.box(-5, -1.4, -0.8, -1, 1.4, 0.8, dk, dk, true); IM.trArm = glInst(arm, 64);
  const lp = new Geo(); lp.box(-0.5, -1.2, -1.2, 0.5, 1.2, 1.2, [1, 1, 1]); IM.trLamp = glInst(lp, 96);
  const tb = new Geo(), rc = rgb01('#c9553a'); tb.box(-3.6, 4.2, -2.8, 3.6, 4.7, 2.8, W, W, true); for (const x of [-3, 3]) for (const z of [-2.2, 2.2]) tb.box(x - 0.25, 0, z - 0.25, x + 0.25, 4.2, z + 0.25, gr); tb.cyl(-1.4, 0.6, 4.7, 6.2, 0.5, 6, rgb01('#5a3a22')); tb.cyl(1.3, -0.7, 4.7, 6.2, 0.5, 6, rgb01('#e8e0c8')); IM.trTab = glInst(tb, 40);
  const so = new Geo(); so.box(-1.7, 0, -1.7, 1.7, 2.1, 1.7, shade(rc, 0.8), W); IM.trStool = glInst(so, 90);
}
const trRows = () => { const r = []; for (let x = -58; x <= 62; x += 15) r.push(x); return r; };

/* ---------- the trains' day ---------- */
const trGap = (a, b) => trMod(b - a);   // how far b lies ahead of a
function trCarPose(T, i, o) {
  const C = TR_CARS[i], h = C.l * 0.36, a = trAt(T.s - C.c + h), b = trAt(T.s - C.c - h); o = o || {};
  o.x = (a.x + b.x) / 2; o.y = (a.y + b.y) / 2; o.a = Math.atan2(a.y - b.y, a.x - b.x); return o;
}
// seconds until some train's front reaches s (0 while one stands or runs over it); hold: a train waiting at its platform counts from its leaving
function trEta(s, pad) {
  let best = 1e9;
  for (const T of TR.T) {
    const back = trGap(s - (pad || 0), T.s); if (back < T.len + (pad || 0) * 2) return 0;   // over it now
    const d = trGap(T.s, s) - (pad || 0), wait = T.dwell > 0 ? T.dwell : 0, stop = trGap(T.s, TR.ST[T.st].stop);
    const t = T.dwell > 0 ? wait + Math.sqrt(2 * d / TR_ACC) : d < stop + 5 ? d / Math.max(40, T.v) : 1e9; if (t < best) best = t;
  }
  return best;
}
function trTick(dt) {
  if (!TR.T.length) return;
  for (const T of TR.T) {
    const o = TR.T[1 - T.id], S = TR.ST[T.st], v0 = T.v;
    if (T.dwell > 0) { T.dwell -= dt; T.dwT = (T.dwT || 0) + dt; T.v = 0; if (T.man) T.dwell = 0; if (T.dwell <= 0) { T.st = (T.st + 1) % TR.ST.length; T.trip++; T.dwT = 0; trHorn(T, 0.5); } }
    else {
      const d = trGap(T.s, S.stop), front = trGap(T.s, o.s - o.len) - 220; let want = Math.min(TR_V, Math.sqrt(2 * TR_ACC * 0.9 * Math.max(0, front)));
      if (T.man) { want = Math.min(want, 300); T.v = Math.max(0, T.v + (T.v > want ? -90 : T.thr > 0 ? 30 : T.thr < 0 ? -70 : -4) * dt); if (d > TRK.L - 400 && T.passed !== T.st) { T.passed = T.st; T.st = (T.st + 1) % TR.ST.length; } }
      else { if (d < 6000) want = Math.min(want, Math.sqrt(2 * TR_ACC * 0.9 * d) + 2); T.v += clamp(want - T.v, -90 * dt, TR_ACC * dt); if (d < 2 && T.v < 40 || d > TRK.L - 60) { T.v = 0; T.dwell = 16; T.dwT = 0; trArrive(T, S); } }
      T.s = trMod(T.s + T.v * dt);
    }
    T.acc = (T.v - v0) / Math.max(dt, 1e-3); trSound(T, dt);
  }
  // crossings
  TR.cls = TR.cls || []; TR.cls.length = 0; let bell = 0;
  for (const c of TR.X) { const e = trEta(c.s, c.w + 12); c.on = e < 6.5; c.k = clamp(c.k + (c.on ? dt / 2.2 : -dt / 2.6), 0, 1); if (c.on || c.k > 0.4) TR.cls.push(c); if (c.on && vol(c.x, c.y) > bell) { bell = vol(c.x, c.y); TR.bellAt = c; } }
  if (bell > 0.05 && (TR.bells -= dt) <= 0) { TR.bells = 0.42; TR.bk = !TR.bk; tone(TR.bk ? 1175 : 988, 0.3, 0.07 * bell, 'triangle', 0, 0, spat(TR.bellAt.x, TR.bellAt.y)); }
  trHits(dt); trCafeTick(dt); trRideTick(dt);
  // near the café street for the first time: what this is
  if (P.active && !(TR.seen & 1) && dist2(P.x, P.y, TR.street.x, TR.street.y) < 340 * 340 && !G.over) { TR.seen |= 1; toast('PHỐ ĐƯỜNG TÀU · nhà sát hai bên ray. Nghe chuông thì nép vào tường!', 5); }
}
function trArrive(T, S) {
  const R = TR.ride; if (!R || R.T !== T) return;
  R.st = S.i; TR.done |= 1 << S.i; toast('Tàu đến ' + S.name + ' · ' + S.sub, 4);
  if (TR.done === 15 && !(TR.seen & 2)) { TR.seen |= 2; G.money += 200000; sfxSuccess(); bigMsg('ĐỦ BỐN GA', 'Đã đi tàu tới cả bốn ga · +' + fmtMoney(200000), '', 3.5); save(); }
}
/* ---------- sounds: horn, wheels over the joints, the rumble ---------- */
function trHorn(T, k) { const p = trAt(T.s), v = vol(p.x, p.y); if (v < 0.03) return; const d = spat(p.x, p.y, true), t = now0(); for (const [q, l] of [[0, 0.5], [0.7, 1.1]]) for (const f of [311, 392, 466]) tone(f, l, 0.075 * v * (k || 1), 'sawtooth', t + q, f * 0.985, d); }
function trSound(T, dt) {
  const i = TR.ride && TR.ride.T === T ? null : trNearCar(T), p = i ? i : TR.ride ? { x: P.x, y: P.y } : null, v = p ? vol(p.x, p.y) : 0;
  // the horn before a crossing or the café street
  T.hornT -= dt; if (T.v > 60 && T.hornT <= 0) { let near = false; for (const c of TR.X) { const d = trGap(T.s, c.s); if (d > 300 && d < 520) near = true; } const d = trGap(T.s, TR.street.s0); if (d > 500 && d < 760) near = true; if (near) { T.hornT = 6; trHorn(T, 1); } }
  if (v < 0.03 || T.v < 8) return;
  const k = Math.min(1, T.v / 200) * v * (TR.ride && TR.ride.T === T ? 0.45 : 1); T.clk += T.v * dt;
  if ((T.rum = (T.rum || 0) - dt) <= 0) { T.rum = 0.22; nz(0.34, 150 + T.v * 0.5, 0.3 * k, 'lowpass', 0, spat(p.x, p.y)); }
  if (T.clk > 62) { T.clk %= 62; const t = now0(), d = spat(p.x, p.y); for (const q of [0, 0.075]) { nz(0.045, 1300, 0.17 * k, 'bandpass', 1.4, d, t + q); tone(105, 0.06, 0.13 * k, 'sine', t + q, 70, d); } }
}
function trNearCar(T) { let b = null, bd = 1e9; for (let i = 0; i < TR_CARS.length; i++) { const p = trAt(T.s - TR_CARS[i].c), d = dist2(p.x, p.y, cam.x, cam.y); if (d < bd) { bd = d; b = p; } } return b; }

/* ---------- traffic: the speed a car may keep towards a closed crossing (2-game.js: both drivers) ---------- */
function trCap(v) {
  const L = TR.cls; if (!L || !L.length || v.boat) return 1e9;
  for (const c of L) {
    const dx = v.x - c.x, dy = v.y - c.y; if (dx * dx + dy * dy > 330 * 330) continue;
    const ca = Math.cos(c.a), sa = Math.sin(c.a), u = dx * ca + dy * sa, w = -dx * sa + dy * ca, to = -Math.sign(w) * (-Math.cos(v.a) * sa + Math.sin(v.a) * ca), gap = Math.abs(w) - 31 - v.d.L / 2;
    if (Math.abs(u) < c.w + 26 && to > 0.35 && gap > -14) return Math.max(0, gap < 6 ? 0 : followSpeed(gap + 4, 0));
  }
  return 1e9;
}
/* ---------- what the train hits; people keep off the line ---------- */
function trHits(dt) {
  for (const v of vehicles) {
    const m = TR_W + v.d.W / 2 + 1; if (v.boat || (v.ez || 0) > 12) continue; const d = trD(v.x, v.y); if (Math.abs(d) > TR_W + v.d.L / 2 + 2) continue;
    const s = trS(v.x, v.y);
    for (const T of TR.T) {
      const rel = trGap(s, T.s + v.d.L / 2), p = trAt(s), ca = Math.abs(Math.cos(v.a - p.a)), sz = v.d.L / 2 * Math.sqrt(1 - ca * ca) + v.d.W / 2 * ca + TR_W; if (rel > T.len + v.d.L || Math.abs(d) > sz) continue;
      const out = d >= 0 ? 1 : -1, nx = Math.sin(p.a) * out, ny = -Math.cos(p.a) * out, pen = sz - Math.abs(d);
      v.sleep = false;
      if (rel < v.d.L + 26 && T.v > 26) {   // the front: thrown ahead and aside
        if ((v._trT || 0) < G.t) { v._trT = G.t + 1.2; const f = T.v; v.vx = Math.cos(p.a) * f * 1.05 + nx * (90 + f * 0.6); v.vy = Math.sin(p.a) * f * 1.05 + ny * (90 + f * 0.6); v.w = rr(-7, 7); v.x += nx * 6; v.y += ny * 6; onVehicleImpact(v, f * 2.2, v.x - Math.cos(p.a) * 10, v.y - Math.sin(p.a) * 10, null); sfxCrash(420, v.x, v.y); if (P.car === v) { cam.shake = Math.max(cam.shake || 0, 16); toast('TÀU ĐÂM! Thấy gác chắn hạ thì dừng lại nhé', 3.5); } }
        else { v.x += nx * 90 * dt; v.y += ny * 90 * dt; }
      } else { const vn = v.vx * nx + v.vy * ny; v.x += nx * pen; v.y += ny * pen; if (vn < 0) { v.vx -= 1.25 * vn * nx; v.vy -= 1.25 * vn * ny; if (vn < -70) onVehicleImpact(v, -vn, v.x - nx * v.d.W / 2, v.y - ny * v.d.W / 2, null); } v.vx += Math.cos(p.a) * T.v * 0.6 * dt; v.vy += Math.sin(p.a) * T.v * 0.6 * dt; }
    }
  }
  for (const L of [peds, zombies, cops, gangers, raiders, mates, soldiers]) for (const e of L) {
    if (e.inCar || e.state === 'dead' || (e.ez || 0) > 8) continue; const d = trD(e.x, e.y), ad = Math.abs(d); if (ad > 21) continue;
    const s = trS(e.x, e.y); for (const T of TR.T) {
      const rel = trGap(s, T.s), a = trAt(s).a, o = d >= 0 ? 1 : -1, nx = Math.sin(a) * o, ny = -Math.cos(a) * o;
      if (rel < T.len) { if (ad > TR_W + 4) continue; if (rel < 30 && T.v > 40 && e.state !== 'down') { if (L === peds) knockPed(e, null, nx, ny, 190); else if (L === zombies) hurtZombie(e, 9999, nx, ny, false); } const k = TR_W + 4 - ad; e.x += nx * k; e.y += ny * k; }
      else if (L !== zombies && T.v > 20 && trGap(T.s, s) < T.v * 3.2 + 40) { e.x += nx * 42 * dt; e.y += ny * 42 * dt; }   // the horn: off the line
    }
  }
  if (P.active && !P.car && !TR.ride && !G.over && (P.ez || 0) < 8) {
    const d = trD(P.x, P.y), ad = Math.abs(d), St = TR.street; if (ad < TR_W + 4 && !(CLP.sit && CLP.sit.ray)) { const s = trS(P.x, P.y), a = trAt(s).a, o = d >= 0 ? 1 : -1, nx = Math.sin(a) * o, ny = -Math.cos(a) * o;
      for (const T of TR.T) { const rel = trGap(s, T.s + 4); if (rel > T.len + 8) { if (ad > 9 && s > St.s0 && s < St.s1 && T.v > 30 && trGap(T.s, s) < T.v * 1.3 + 20) { P.x += nx * 24 * dt; P.y += ny * 24 * dt; } continue; } const k = TR_W + 4 - ad;
        if (rel < 34 && T.v > 40 && P.downT <= 0) { if (CLP.sit) clStand(); P.x += nx * 5; P.y += ny * 5; hurtPlayer(PLAYER_HP * 0.75 * Math.min(1, T.v / 220), null); knockPlayer(nx, ny, 260); cam.shake = 14; sfxThud(P.x, P.y); toast('BỊ TÀU TÔNG! Nghe còi là phải tránh xa đường ray', 3.5); } else { P.x += nx * k; P.y += ny * k; } } }
  }
}

/* ---------- phố đường tàu: tables beside the rails, folded away when the train comes ---------- */
function trCafeTick(dt) {
  const St = TR.street, near = dist2(cam.x, cam.y, St.x, St.y) < 900 * 900; St.near = near; if (!near) return;
  for (const c of TR.cafe) {
    const e = trEta(c.s, 30), go = e < 7.5; c.k = clamp((c.k || 0) + (go ? dt / 1.5 : -dt / 2.4), 0, 1);
    if (!c.ppl) { const r = mulberry32(c.seed), n = 1 + Math.floor(r() * 2.99); c.ppl = []; for (let i = 0; i < n; i++) c.ppl.push({ look: makeLook(), u: [-6, 6, 0][i], w: [0, 0, -4.6][i], act: ['drink', 'talk', 'phone', 'text', 'smoke', 'cheers'][Math.floor(r() * 6)], ph: r() * 9 }); }
  }
  // the player at a table there is moved to the wall as well
  const S = CLP.sit; if (S && S.ray) { const c = S.ray, w = lerp(c.w, 20.4, c.c.k) * c.c.e, q = trPt(c.c.s + c.u, w); S.x = q[0]; S.y = q[1]; if (c.c.k > 0.05 && !c.said) { c.said = true; toast('TÀU TỚI! Cả phố dọn bàn ghế, nép sát vào tường', 3.5); } if (c.c.k <= 0) c.said = false; }
}
function trCafeNear() { if (!TR.street.near || !P.active || P.car || P.downT > 0 || G.over || ZG.on || CLP.sit) return null; let b = null, bd = 30 * 30; for (const c of TR.cafe) { if ((c.k || 0) > 0.05) continue; const q = trPt(c.s, c.e * 15), d = dist2(q[0], q[1], P.x, P.y); if (d < bd) { bd = d; b = c; } } return b; }
function drawTau() {
  if (!IM.trCar) return; const N = R3.night, o = {}, P1 = TR.ride, low = LOWEND ? 2 : 5;
  for (const T of TR.T) for (let i = 0; i < TR_CARS.length; i++) {
    trCarPose(T, i, o); if (!inView(o.x, o.y, 110)) continue; const ro = Math.sin(T.s * 0.021 + i * 1.7) * 0.006 * Math.min(1, T.v / 120), y = Math.sin(T.s * 0.05 + i) * 0.12 * Math.min(1, T.v / 120), c = i ? (T.id ? [0.1, 0.25, 0.44] : [0.42, 0.07, 0.06]) : [0.5, 0.08, 0.06];
    instPush(i ? IM.trCar : IM.trLoco, o.x, y, o.y, o.a, 0, ro, 1, ...c, 0); instPush(i ? IM.trCarT : IM.trLocoT, o.x, y, o.y, o.a, 0, ro, 1, 1, 1, 1, 0); if (i) { if (N > 0.15 || TR.dark) { instPush(IM.trCarG, o.x, y, o.y, o.a, 0, ro, 1, 1, 1, 1, 1); instPush(IM.trCarN, o.x, y, o.y, o.a, 0, ro, 1, 1, 1, 1, 0.55); } } else instPush(IM.trLocoG, o.x, y, o.y, o.a, 0, ro, 1, 1, 1, 1, N > 0.15 ? 1 : 0.35);
    const ca = Math.cos(o.a), sa = Math.sin(o.a);
    if (!i && N > 0.2) { qPush(QB.decA, o.x + ca * 250, 1.2, o.y + sa * 250, o.a, 380, 110, ...atCell(AT.cone), 1, 0.95, 0.8, 0.8 * N); }
    if (dist2(o.x, o.y, CAM.eye[0], CAM.eye[2]) > 420 * 420) continue;
    // passengers: other people after each station
    if (i) { const R = trRows(); let n = 0; for (let k = 0; k < R.length && n < low + 3; k++) for (const s of [-1, 1]) { const h = hash3(T.id * 40 + i, k * 2 + s, T.trip + 5); if (h % 5 > 2 || n >= low + 3) continue; if (P1 && P1.T === T && P1.i === i && P1.mode === 'in' && Math.abs(P1.u - R[k]) < 9 && Math.sign(P1.w) === s) continue; n++; const u = R[k] + 0.6, w = s * 9.4, L = trLook(h); castP(L, o.x + u * ca - w * sa, o.y + u * sa + w * ca, o.a, 0, false, { pose: 'pass', ez: TR_FLOOR + y, y: CL_SY(5.2), noSh: true, act: ['phone', null, 'text', 'talk'][h % 4], tm: G.t + h % 9 }); } }
    else if (!(P1 && P1.T === T && P1.mode === 'cab')) { const u = TR_LOCO / 2 - 14, w = -5; castP(TR_DRV, o.x + u * ca - w * sa, o.y + u * sa + w * ca, o.a, 0, false, { pose: 'pass', ez: TR_FLOOR + y, y: CL_SY(5.4), noSh: true }); }
  }
  for (const c of TR.X) {
    if (!inView(c.x, c.y, 130) || dist2(c.x, c.y, cam.x, cam.y) > 1500 * 1500) continue; const k = c.k * c.k * (3 - 2 * c.k), bl = c.on && Math.sin(G.t * 7) > 0;
    for (const e of [-1, 1]) for (const f of [-1, 1]) { const q = trPt(c.s + f * (c.w + 4), e * 27); instPush(IM.trArm, q[0], 9, q[1], c.a + (f > 0 ? Math.PI : 0), (1 - k) * 1.35, 0, (c.w + 2) / 42, 1, 1, 1, 0); for (const z of [-1, 1]) { const on = c.on && (bl ? z > 0 : z < 0); for (const t of [-1, 1]) instPush(IM.trLamp, q[0] + Math.cos(c.a) * z * 2.4 - Math.sin(c.a) * t * 0.7, 18.6, q[1] + Math.sin(c.a) * z * 2.4 + Math.cos(c.a) * t * 0.7, c.a + Math.PI / 2, 0, 0, 1, on ? 1 : 0.25, on ? 0.12 : 0.04, on ? 0.08 : 0.04, on ? 1 : 0); } }
    if (dist2(c.x, c.y, cam.x, cam.y) < 500 * 500) { const q = trPt(c.s + c.w + 14, 24); castP(TR_GUARD, q[0], q[1], c.on ? c.a + Math.PI : c.a - Math.PI / 2, 0, false, { act: c.on ? 'wave' : null }); }
  }
  // people on the platforms: waiting, getting on, new ones coming out of the hall
  for (const S of TR.ST) {
    if (!inView(S.yard[0], S.yard[1], 320) || dist2(S.x, S.y, cam.x, cam.y) > 800 * 800) continue; if (!S.w) { S.w = []; for (let k = 0; k < (LOWEND ? 4 : 9); k++) S.w.push({ look: makeLook(), u: [-250, -215, -165, -60, -28, 34, 70, 170, 235][k], w: 26 + hash3(k, S.i, 7) % 16, act: ['phone', 'talk', 'text', null, 'back', 'smoke'][hash3(k, S.i, 9) % 6], a: rr(-0.7, 0.7) }); S.t0 = G.t - 99; }
    const T = TR.T.find(T => T.dwell > 0 && T.st === S.i); if (T) S.t0 = G.t; const el = T ? T.dwT : 0, back = G.t - S.t0;
    S.w.forEach((p, k) => { let w = p.w, mv = false, a = S.a - Math.PI / 2 + p.a; if (T) { const t = clamp((el - 3 - k * 0.5) / 2.2, 0, 1); if (t >= 1) return; w = lerp(p.w, 13, t); mv = t > 0; if (mv) a = S.a - Math.PI / 2; } else if (back < 99) { const t = clamp((back - 6 - k * 3) / 3, 0, 1); if (t <= 0) return; w = lerp(50, p.w, t); mv = t < 1; if (mv) a = S.a - Math.PI / 2; } const q = trPt(S.s + p.u, w); castP(p.look, q[0], q[1], a, G.t * 8 + k, mv, { act: mv ? null : p.act }); });
  }
  // the cafés
  if (TR.street.near) for (const c of TR.cafe) {
    const q0 = trPt(c.s, c.e * 15); if (!inView(q0[0], q0[1], 40)) continue; const k = (c.k || 0), ks = k * k * (3 - 2 * k), w = lerp(15, 21, ks) * c.e, t = trPt(c.s, w), col = c.seed % 3 ? [0.75, 0.2, 0.15] : [0.2, 0.42, 0.7];
    instPush(IM.trTab, t[0], 0.5 + ks * 2.4, t[1], q0[2], 0, 0, 1, ...(c.seed % 2 ? [0.62, 0.42, 0.26] : [0.85, 0.86, 0.88]), 0);
    if (c.ppl) c.ppl.forEach((p, i) => { const mv = k > 0.02 && k < 0.98, up = k > 0.02, pu = c.s + p.u * lerp(1, 1.35, ks), pw = lerp(15 - p.w * -1, 20.2, ks) * c.e, q = trPt(pu, pw), f = trPt(c.s, c.e * 15), a = up ? q0[2] - c.e * Math.PI / 2 : Math.atan2(f[1] - q[1], f[0] - q[0]);
      const st = trPt(c.s + p.u * lerp(1, 0.7, ks), lerp(15 + p.w, 22, ks) * c.e); instPush(IM.trStool, st[0], 0.5 + (ks > 0.5 ? 4 + i * 2.2 : 0), st[1], q0[2], 0, 0, 1, ...col, 0);
      castP(p.look, q[0], q[1], a, G.t * 9 + p.ph, mv, up ? { act: k > 0.9 ? (i % 2 ? 'phone' : null) : null, ez: 0.5 } : { pose: 'pass', y: CL_SIT_LOW, ez: 0.5, act: p.act }); });
  }
}
const TR_DRV = { shirt: '#c9d6e2', pants: '#1d2a40', skin: '#c68c5f', hair: '#1a1410', hat: false }, TR_GUARD = { shirt: '#c9d6e2', pants: '#1d2a40', skin: '#b9875f', hair: '#1a1410', hat: false };
const TR_LK = new Map(); function trLook(h) { const k = h % 40; let L = TR_LK.get(k); if (!L) TR_LK.set(k, L = makeLook()); return L; }

/* ---------- riding ---------- */
const TR_V0 = { home: true, k: 'tau', K: { open: [[0, 24]] } };
// the car of a train beside the player (on foot): {T, i, u} or null
function trBeside(r) {
  if (!P.active || P.car || P.downT > 0 || G.over || ZG.on || CLP.sit || (P.ez || 0) > 8) return null; const d = trD(P.x, P.y); if (Math.abs(d) > (r || 36)) return null; const s = trS(P.x, P.y);
  for (const T of TR.T) { const rel = trGap(s, T.s); for (let i = 0; i < TR_CARS.length; i++) if (Math.abs(rel - TR_CARS[i].c) < TR_CARS[i].l / 2 + 3) return { T, i, u: TR_CARS[i].c - rel, d }; }
  return null;
}
function trBoard(T, i, u, mode, free) {
  const R0 = trRows(); TR.ride = { T, i, u: mode === 'in' ? R0.reduce((a, b) => Math.abs(b - u) < Math.abs(a - u) ? b : a) + 0.6 : mode === 'cab' ? TR_LOCO / 2 - 14 : u, w: mode === 'in' ? (trD(P.x, P.y) > 0 ? -9.4 : 9.4) : mode === 'cab' ? -5 : 0, mode, z: 0, vz: 0, cam: CAM.mode, pa: null, st: -1 };
  if (P.cover) coverLeave(); P.aiming = false; P.crouch = false; P.vx = P.vy = 0; P.z = 0; TR.rides++; sfxDoor(); CLP.sit = { V: TR_V0, tr: true, inside: mode === 'roof', x: P.x, y: P.y, a: 0, sy: CL_SY(mode === 'cab' ? 5.4 : 5.2) };
  if (mode === 'cab') { T.man = true; T.thr = 0; } if (mode !== 'roof') { CAM.mode = 3; CAM.pitch = 0.03; } trRidePos(0); CAM.yaw = P.a + (mode === 'in' ? -Math.sign(TR.ride.w) * -0.9 : 0);
  toast(mode === 'cab' ? 'LÁI TÀU · W tăng tốc · S phanh · SPACE kéo còi · ' + (IN.touch ? 'chạm ĐỘI' : 'G') + ' để thôi' : mode === 'roof' ? 'TRÊN NÓC TÀU · đi lại được, nhảy qua khe toa' : free ? 'Đã nhảy lên tàu đang chạy!' : 'Đã mua vé · ngồi bên cửa sổ ngắm cảnh', 4.5);
}
const _trP = {};
function trRidePos(dt) {
  const R = TR.ride, o = trCarPose(R.T, R.i, _trP), ca = Math.cos(o.a), sa = Math.sin(o.a); P.x = o.x + R.u * ca - R.w * sa; P.y = o.y + R.u * sa + R.w * ca; if (R.pa !== null) CAM.yaw = wrapAng(CAM.yaw + wrapAng(o.a - R.pa)); R.pa = o.a;
  P.ez = R.mode === 'roof' ? TR_ROOF : TR_FLOOR; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; if (R.mode !== 'roof') { P.a = o.a; P.z = 0; } const S = CLP.sit; if (S) { S.x = P.x; S.y = P.y; S.a = P.a; }
  R.dark = !!(TR.tun && trGap(TR.tun.s0, R.T.s - TR_CARS[R.i].c) < TR.tun.s1 - TR.tun.s0); TR.dark = R.dark; cam.x = P.x; cam.y = P.y;
}
// called for the sitting player (clSitUpdate): the roof can be walked on, the cab driven
function trRideCtl(dt, c) {
  const R = TR.ride; if (!R) { CLP.sit = null; return; } P.vx = P.vy = 0;
  let mx = 0, my = 0; if (c.joy) { if (c.mag > 0.12) { const l = Math.hypot(c.jx, c.jy) || 1; mx = c.jx / l * c.mag; my = c.jy / l * c.mag; } } else { mx = c.mx; my = c.my; const l = Math.hypot(mx, my); if (l > 0) { mx /= l; my /= l; } }
  if (R.mode === 'cab') { R.T.thr = c.thr || (IN.joy.on && Math.abs(IN.joy.y - IN.joy.oy) > 14 ? -Math.sign(IN.joy.y - IN.joy.oy) : 0); if (c.jump && R.T.hornT < 4.4) { R.T.hornT = 6; trHorn(R.T, 1.2); } return; }
  if (R.mode !== 'roof') return;
  const C = TR_CARS[R.i], sp = Math.hypot(mx, my) > 0.1 ? (c.sprint || c.joy && c.mag > 0.9 ? 78 : 34) : 0, a = _trP.a || 0, du = (mx * Math.cos(a) + my * Math.sin(a)) * sp * dt, dw = (-mx * Math.sin(a) + my * Math.cos(a)) * sp * dt; R.u += du; R.w += dw;
  if (sp) { P.a += wrapAng(Math.atan2(my, mx) - P.a) * Math.min(1, 14 * dt); P.phase += sp * dt * 0.17; P.vx = mx * sp; P.vy = my * sp; } else P.vx = P.vy = 0;
  if (c.jump && R.z <= 0) { R.vz = 62; R.z = 0.1; sfxJump(); } if (R.z > 0) { R.z += R.vz * dt; R.vz -= 190 * dt; if (R.z <= 0) { R.z = 0; sfxThud(P.x, P.y); } } P.z = R.z;
  if (R.u > C.l / 2 + 4) { if (R.i > 0) { R.u -= C.l / 2 + TR_GAP + TR_CARS[R.i - 1].l / 2; R.i--; } else R.u = C.l / 2 + 4; } else if (R.u < -C.l / 2 - 4) { if (R.i < TR_CARS.length - 1) { R.u += C.l / 2 + TR_GAP + TR_CARS[R.i + 1].l / 2; R.i++; } else R.u = -C.l / 2 - 4; }
  if (Math.abs(R.w) > TR_W + 1) trOff(false, Math.sign(R.w));
}
function trRideTick(dt) {
  const R = TR.ride; if (!R) return; if (!P.active || P.car || G.over || !CLP.sit || !CLP.sit.tr) { trEnd(); return; } trRidePos(dt);
}
function trEnd() { const R = TR.ride; if (!R) return; if (R.mode === 'cab') { R.T.man = false; R.T.thr = 0; } if (CLP.sit && CLP.sit.tr) CLP.sit = null; CAM.mode = R.cam === 3 ? 3 : R.cam; TR.ride = null; TR.dark = false; P.ez = 0; P.z = 0; }
// down from the train: onto the platform side when it stands at a station, else a jump
function trOff(quiet, side) {
  const R = TR.ride; if (!R) return; const T = R.T, s = T.s - TR_CARS[R.i].c + R.u, at = T.v < 6 && T.dwell > 0, w0 = side || 1; let q = null;
  for (const w of at ? [28, 24, 34, -28] : [w0 * 26, -w0 * 26, w0 * 32, -w0 * 32]) { const p = trPt(s, w); if (!solidAt(p[0], p[1]) && !circAt(p[0], p[1], 5)) { q = p; q.w = w; break; } } if (!q) q = trPt(s, w0 * 24);
  if (R.dark || (trGap(TR.river.s0 - 10, s) < TR.river.s1 - TR.river.s0 + 20)) { if (!quiet) { toast(R.dark ? 'Đang trong hầm, chưa xuống được' : 'Đang trên cầu, chưa xuống được', 2.5); if (R.w > TR_W) R.w = TR_W - 1; if (R.w < -TR_W) R.w = 1 - TR_W; return; } }
  const v = T.v, a = trAt(s).a, roof = R.mode === 'roof'; trEnd(); P.x = q[0]; P.y = q[1]; P._ef = -9; P.ez = 0; cam.x = P.x; cam.y = P.y; if (quiet) return;
  if (v > 70 || roof && v > 25) { hurtPlayer(PLAYER_HP * Math.min(0.45, (v - 25) / 420 + (roof ? 0.06 : 0)), null); const k = Math.sign(q.w || 1); knockPlayer(-Math.sin(a) * k, Math.cos(a) * k, 60); P.vx += Math.cos(a) * v * 0.8; P.vy += Math.sin(a) * v * 0.8; } else sfxStep(P.x, P.y, false, false, false);
}
function trRideHint() { const R = TR.ride, k = clKey(); if (!R) return ''; const S = TR.ST[R.T.st], km = R.T.dwell > 0 ? 'ĐANG ĐỖ ' + S.name : 'GA TỚI: ' + S.name; return (R.mode === 'cab' ? Math.round(R.T.v * 0.36) + ' KM/H · ' : '') + km + ' · ' + k + (R.mode === 'cab' ? 'THÔI LÁI' : 'XUỐNG TÀU, LEO NÓC'); }
function trMenu() {
  const R = TR.ride; if (!R) return; const T = R.T, opts = [], fn = []; const add = (t, f) => { opts.push(t); fn.push(f); };
  add(T.dwell > 0 ? 'Xuống ' + TR.ST[T.st].name : T.v > 70 ? 'Nhảy xuống khi tàu đang chạy (đau đấy!)' : 'Nhảy xuống', () => trOff(false));
  if (R.mode === 'roof') add('Chui vào trong toa', () => { const i = Math.max(1, R.i), u = R.i ? R.u : 40, c0 = R.cam; trEnd(); trBoard(T, i, u, 'in', true); TR.ride.cam = c0; });
  else if (R.mode === 'in') add('Leo lên nóc tàu', () => { const i = R.i, u = R.u, c0 = R.cam; trEnd(); CAM.mode = 0; trBoard(T, i, u, 'roof'); TR.ride.cam = c0; });
  add('Đi tiếp', () => { }); storyChoice('TRÊN TÀU', 'Ga tới: ' + TR.ST[T.st].name + ' · ' + TR.ST[T.st].sub, opts, i => fn[i] && fn[i]());
}
function trHint() {
  const b = trBeside(); if (b) { if (!b.i) return b.T.v < 4 ? clKey() + 'LÊN BUỒNG LÁI TÀU' : ''; return b.T.v < 4 ? clKey() + 'LÊN TÀU · VÉ ' + fmtMoney(TR_TICKET) : b.T.v < 130 ? clKey() + 'BÁM THÀNH TOA, NHẢY LÊN TÀU' : ''; }
  const c = trCafeNear(); if (c) return clKey() + 'NGỒI CÀ PHÊ SÁT RAY · ' + fmtMoney(25000);
  for (const S of TR.ST) if (P.active && !P.car && !CLP.sit && !ZG.on && dist2(P.x, P.y, S.yard[0], S.yard[1]) < 330 * 330 && trD(P.x, P.y) > -48 && trD(P.x, P.y) < -14) { const e = trNext(S); return S.name + ' · ' + (e > 0 ? 'TÀU TỚI SAU ' + Math.max(1, Math.round(e)) + ' GIÂY' : 'TÀU ĐANG ĐỖ'); }
  return '';
}
// seconds until a train stands at the station
function trNext(S) { let b = 1e9; for (const T of TR.T) { if (T.dwell > 0 && T.st === S.i) return 0; const d = trGap(T.s, S.stop), n = (S.i - T.st + 4) % 4, t = d / TR_V + 5 + n * 26 + Math.max(0, T.dwell); if (t < b) b = t; } return b; }
function trAction() {
  const b = trBeside(); if (b) { if (!b.i) { if (b.T.v >= 4) return false; trBoard(b.T, 0, 0, 'cab'); return true; } if (b.T.v < 4) { if (!clPay(TR_TICKET)) return true; trBoard(b.T, b.i, b.u, 'in'); return true; } if (b.T.v < 130) { trBoard(b.T, b.i, b.u, 'in', true); return true; } return false; }
  const c = trCafeNear(); if (!c) return false; if (!clPay(25000)) return true; clHeal(0.25);
  const q = trPt(c.s, c.e * 15), used = (c.ppl || []).map(p => p.u + ',' + p.w), o = [[0, 4.6], [0, -4.6], [6, 0], [-6, 0]].find(z => !used.includes(z[0] + ',' + z[1])) || [0, 5]; const p = trPt(c.s + o[0], c.e * (15 + o[1]));
  P.aiming = false; P.crouch = false; if (P.cover) coverLeave(); CLP.sit = { V: TR_V0, home: true, th: 'ĐANG UỐNG CÀ PHÊ SÁT RAY', T: null, x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]), sy: CL_SIT_LOW + 0.5, ray: { c, u: o[0], w: 15 + o[1] } }; P.x = p[0]; P.y = p[1]; P.vx = P.vy = 0; P.a = CLP.sit.a;
  const e = trEta(c.s, 30); toast(e < 900 ? 'Cà phê ngon! Khoảng ' + Math.round(e) + ' giây nữa tàu chạy qua' : 'Cà phê ngon! Ngồi chờ tàu chạy qua nhé', 4); return true;
}

/* ---------- maps ---------- */
function trPaint(m) {
  const path = () => { const { x0, y0, x1, y1, R } = TRK; m.beginPath(); m.moveTo(x0 + R, y0); m.lineTo(x1 - R, y0); m.arc(x1 - R, y0 + R, R, -Math.PI / 2, 0); m.lineTo(x1, y1 - R); m.arc(x1 - R, y1 - R, R, 0, Math.PI / 2); m.lineTo(x0 + R, y1); m.arc(x0 + R, y1 - R, R, Math.PI / 2, Math.PI); m.lineTo(x0, y0 + R); m.arc(x0 + R, y0 + R, R, Math.PI, Math.PI * 1.5); m.closePath(); };
  m.save(); m.lineCap = 'butt'; m.strokeStyle = '#15171c'; m.lineWidth = 34; path(); m.stroke(); m.strokeStyle = '#f2efe6'; m.lineWidth = 20; m.setLineDash([90, 90]); path(); m.stroke(); m.setLineDash([]); m.restore();
}
function trIcon(c, x, y, k, txt, col) { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = col || 'rgba(140,34,26,0.95)'; c.beginPath(); c.arc(0, 0, 9.5, 0, TAU); c.fill(); c.strokeStyle = '#ffe9c0'; c.lineWidth = 1.5; c.stroke(); c.font = '12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt || '🚉', 0, 0.8); c.restore(); }
function trMap(c, pos, S0, u, mini, mapHit) {
  const put = (X, Y, t, col, k, tip) => { const [x, y] = pos(X, Y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, (mini ? 0.62 : 0.95) * k * u, t, col); if (mapHit) mapHit(x, y, 12 * u, tip); };
  for (const S of TR.ST) put(S.x, S.y, '🚉', null, 1, S.name + ' · lên tàu ' + fmtMoney(TR_TICKET)); put(TR.street.x, TR.street.y, '☕', 'rgba(90,52,28,0.95)', 1, 'PHỐ ĐƯỜNG TÀU · cà phê sát đường ray');
  for (const T of TR.T) { const p = trAt(T.s - T.len / 2); put(p.x, p.y, '🚂', 'rgba(20,24,32,0.95)', 0.9, 'Tàu đang chạy · ga tới: ' + TR.ST[T.st].name); }
}
const trSaveData = () => ({ d: TR.done, r: TR.rides, s: TR.seen });
function trRestore(s) { trEnd(); TR.done = s && s.d & 15 || 0; TR.rides = s && Number.isInteger(s.r) ? s.r : 0; TR.seen = s && s.s & 3 || 0; if (P.active && !P.car && Math.abs(trD(P.x, P.y)) < 24) { const q = trPt(trS(P.x, P.y), 30); P.x = q[0]; P.y = q[1]; } }
