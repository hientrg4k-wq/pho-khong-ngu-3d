/* =====================================================================
   3h2-xemoi.js: xe mới của giai đoạn đồ họa: xe bán tải (dùng chung vật lý xe con), xe tải nhỏ ba kiểu thùng
   (thùng kín, mui bạt, thùng ben chở cát). Không hãng, không logo. Cùng dạng trả về với 3h-vehicles2.js.
   ===================================================================== */
for (const k of ['truck', 'truck_mui', 'truck_ben']) MODEL_DEF[k] = { L: 62, W: 23, max: 310, acc: 150, brake: 440, turn: 1.9, grip: 8, mass: 2.6, hp: 180, cruise: [160, 210] };
const TRUCK_COL = ['#2457a6', '#e3e0d6', '#1f6b5c', '#b3262e', '#4b7fb5', '#d9a441'];
function buildPickup(C) {
  const hl = 23, hw = 9.9, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), black = [0.06, 0.06, 0.065], plastic = [0.11, 0.11, 0.115], silver = [0.7, 0.72, 0.75], wr = 4.3, wx = [14.6, -14.2], BX = -5.4;
  bodyLoft(P, [[BX, 3.4, 11.2, 9.9, 1.6], [0, 3.2, 11.1, 9.9, 1.9], [9, 3.2, 11, 9.9, 1.9], [16.6, 3.3, 10.8, 9.8, 2], [20.4, 3.4, 10.4, 9.5, 1.9], [22.2, 3.6, 9.6, 9.1, 1.6], [hl, 3.8, 8.6, 8.5, 1.3]], W1);
  cabin(P, T, C, [BX - 0.2, 11.2], -4.2, 3.6, [9.2, 11], 17.2, 9.1, 7.9, { cw: 1, bx: 1.4 });
  // the open load bed: walls, a ribbed liner, the tailgate, a roll bar behind the cab
  for (const s of [-1, 1]) { sideBox(P, s, -hl + 0.3, 4, BX, 11.2, hw - 1, hw, W1); sideBox(T, s, -hl + 0.8, 6.6, BX, 11.25, hw - 1.25, hw - 1, plastic); sideBox(T, s, -hl + 0.3, 11.2, BX, 11.6, hw - 1.2, hw + 0.05, plastic); }
  P.box(-hl, 4.4, -hw + 0.3, -hl + 0.9, 11.2, hw - 0.3, W1); T.box(-hl + 0.6, 6, -hw + 0.9, BX, 6.6, hw - 0.9, plastic); for (let k = -4; k <= 4; k++) T.box(-hl + 1, 6.6, k * 1.9 - 0.25, BX, 6.85, k * 1.9 + 0.25, [0.15, 0.15, 0.155]); T.box(BX - 0.3, 6.4, -hw + 1, BX, 11.4, hw - 1, plastic);
  for (const s of [-1, 1]) { sBeam(T, [BX - 1.4, 11.4, s * (hw - 1.2)], [BX - 1.4, 16.8, s * 7.4], 0.9, black); sBeam(T, [BX - 1.4, 16.8, s * 7.4], [BX - 7, 11.6, s * (hw - 1)], 0.8, black); } sBeam(T, [BX - 1.4, 16.8, -7.4], [BX - 1.4, 16.8, 7.4], 0.9, black);
  T.box(hl - 0.6, 5.6, -5.6, hl + 0.3, 8.6, 5.6, black); for (let k = 0; k < 3; k++) T.box(hl + 0.2, 6 + k * 0.9, -5.3, hl + 0.42, 6.3 + k * 0.9, 5.3, silver); T.box(hl - 1.4, 3, -hw + 0.8, hl + 0.5, 5.2, hw - 0.8, plastic); T.box(hl - 0.4, 2.7, -5, hl + 0.7, 3.8, 5, silver); T.box(hl + 0.5, 4, -2.3, hl + 0.62, 4.9, 2.3, PLATE);
  T.box(-hl - 0.9, 3.2, -hw + 1, -hl + 0.4, 5, hw - 1, silver); T.box(-hl - 0.12, 7, -2.3, -hl, 7.9, 2.3, PLATE); T.box(-hl - 0.15, 9.4, -1.6, -hl, 10, 1.6, black);
  for (const s of [-1, 1]) {
    sideBox(LF, s, hl - 1.4, 7, hl + 0.25, 8.9, hw - 4, hw - 1.3, [1, 0.97, 0.9]); sideBox(LF, s, hl + 0.2, 3.7, hl + 0.55, 4.6, hw - 3.4, hw - 1.8, [1, 0.95, 0.8]); sideBox(LR, s, -hl - 0.2, 6.6, -hl + 0.8, 10.6, hw - 1.7, hw + 0.05, [0.9, 0.06, 0.1]);
    sideBox(T, s, -9.6, 2.6, 9.6, 3.2, hw - 0.3, hw + 1.1, black); sideBox(P, s, 7.2, 11.2, 9, 13, hw - 0.7, hw + 1.6, W1); for (const x of [2, BX + 0.2]) sideBox(T, s, x - 0.08, 4.4, x + 0.08, 11, hw - 0.3, hw + 0.03, black); for (const x of [3.6, -3.6]) sideBox(T, s, x - 0.8, 9.4, x + 0.8, 9.8, hw - 0.3, hw + 0.15, silver);
  }
  for (const x of wx) { wheelArch(P, T, x, wr, hw, plastic); for (const s of [-1, 1]) carWheel(T, x, wr, s * (hw - 1.1), wr, 3, 14, C.tire, C.hub); }
  return { P, T, LF, LR };
}
// a small cab-over truck; kind: 'kin' closed box, 'mui' canvas on hoops, 'ben' tipper with sand
function buildTruck(C, kind) {
  const d = MODEL_DEF.truck, hl = d.L / 2, hw = d.W / 2, P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), black = [0.06, 0.06, 0.065], dark = [0.13, 0.13, 0.14], steel = [0.5, 0.52, 0.54], wr = 4.6, CB = hl - 15.5, B0 = 9;
  // the cab: a flat nose, a big windscreen leaning back, a roof with a wind deflector
  extT(P, [[CB, 5], [hl - 0.7, 5], [hl, 7], [hl - 0.1, 12.6], [hl - 1, 13.8], [CB, 13.8]], [hw - 0.5, hw - 0.7, hw - 0.7, hw - 0.5, hw - 0.4, hw - 0.4], W1); const W = hw - 0.5, R = hw - 1.3, fx = hl - 1.1, rx = hl - 3.8, Y0 = 13.8, Y1 = 23, nx = (Y1 - Y0) / Math.hypot(Y1 - Y0, fx - rx), ny = (fx - rx) / Math.hypot(Y1 - Y0, fx - rx);
  for (const s of [-1, 1]) {
    T.quad([fx, Y0, 0], [fx, Y0, s * W], [rx, Y1, s * R], [rx, Y1, 0], [nx, ny, 0], C.glass); const m = CB + 6.4, zz = y => s * lerp(W, R, (y - Y0) / (Y1 - Y0)); for (const [a, b, c, e] of [[CB + 1, m, m, CB + 1], [m, fx, rx, m]]) T.quad([a, Y0, zz(Y0)], [b, Y0, zz(Y0)], [c, Y1, zz(Y1)], [e, Y1, zz(Y1)], [0, 0.08, s], C.glass);
    for (const [a, b] of [[fx, rx], [m, m], [CB + 0.6, CB + 0.6]]) sBeam(P, [a, Y0, s * (W - 0.1)], [b, Y1, s * (R - 0.1)], 1, W1);
    sideBox(T, s, m - 0.1, 5.6, m + 0.1, 13.6, hw - 0.7, hw - 0.42, black); sideBox(T, s, CB + 1.6, 11.6, CB + 3.6, 12.2, hw - 0.7, hw - 0.3, black); sBeam(T, [hl - 2, 20, s * (R + 0.4)], [hl + 0.6, 20.4, s * (hw + 1)], 0.3, black); T.box(hl + 0.1, 15.8, s * (hw + 1) - 0.9, hl + 0.7, 20.4, s * (hw + 1) + 0.9, black);
    sideBox(LF, s, hl - 0.6, 7.2, hl + 0.25, 9.6, hw - 4.6, hw - 1.6, [1, 0.97, 0.88]); sideBox(LF, s, hl - 0.4, 7.4, hl + 0.2, 9.2, hw - 1.5, hw - 0.7, [1, 0.6, 0.15]); sideBox(LR, s, -hl - 0.2, 6, -hl + 0.3, 7.6, hw - 5, hw - 1.2, [0.9, 0.06, 0.1]);
    sideBox(T, s, -hl, 6.2, CB, 7.6, 4, 5.4, dark); sideBox(T, s, -3, 4.2, 5, 7.6, hw - 3.6, hw - 1, steel); sideBox(T, s, -hl + 2, 3.8, -hl + 4, 6, hw - 4, hw - 0.6, black); sideBox(T, s, -10, 5.2, -4, 5.5, hw - 1.4, hw - 1.1, steel); sideBox(T, s, 5.6, 5.2, 12, 5.5, hw - 1.4, hw - 1.1, steel);
  }
  P.box(CB, Y0, -W, CB + 0.8, Y1, W, W1); P.box(CB, Y1 - 0.2, -R - 0.1, rx + 0.4, Y1 + 0.9, R + 0.1, W1); P.quad([rx - 2, Y1 + 0.9, -R + 1], [rx - 2, Y1 + 0.9, R - 1], [CB + 1, Y1 + 4.4, R - 1], [CB + 1, Y1 + 4.4, -R + 1], [0.6, 0.8, 0], W1);
  T.box(hl - 0.2, 9.9, -6.4, hl + 0.12, 12, 6.4, black); T.box(hl - 1, 3.8, -hw + 0.4, hl + 0.8, 6.2, hw - 0.4, dark); T.box(hl + 0.8, 4.4, -2.4, hl + 0.95, 5.6, 2.4, PLATE); sBeam(T, [fx + 0.1, Y0 + 0.4, 0.6], [lerp(fx, rx, 0.6) + 0.15, lerp(Y0, Y1, 0.6), 4.6], 0.18, black); sBeam(T, [fx + 0.1, Y0 + 0.4, -6], [lerp(fx, rx, 0.6) + 0.15, lerp(Y0, Y1, 0.6), -2], 0.18, black);
  T.box(-hl - 0.3, 5.4, -hw + 1, -hl + 0.4, 8, hw - 1, dark); T.box(-hl - 0.45, 6.2, -2.4, -hl - 0.3, 7.4, 2.4, PLATE); T.box(-hl, 7.6, -hw + 0.6, CB - 0.8, B0, hw - 0.6, dark);
  const x0 = -hl, x1 = CB - 1;
  if (kind === 'kin') {
    const w = [0.88, 0.89, 0.88]; T.box(x0, B0, -hw, x1, 29.6, hw, w); for (const s of [-1, 1]) { for (let x = x0 + 2.4; x < x1; x += 2.6) sideBox(T, s, x, B0 + 1.4, x + 0.5, 28.6, hw, hw + 0.18, [0.76, 0.77, 0.77]); sideBox(T, s, x0, B0, x1, B0 + 1, hw, hw + 0.25, steel); sideBox(T, s, x0, 28.8, x1, 29.7, hw, hw + 0.25, steel); sideBox(P, s, x0 + 4, 17, x1 - 4, 21, hw + 0.05, hw + 0.24, W1); }
    T.box(x0 - 0.15, B0 + 0.6, -0.12, x0, 29, 0.12, black); for (const s of [-1, 1]) for (const z of [2.2, 8.6]) { sBeam(T, [x0 - 0.3, B0 + 1, s * z], [x0 - 0.3, 28.6, s * z], 0.3, steel); }
  } else {
    const c = kind === 'ben' ? [0.36, 0.38, 0.36] : [0.42, 0.33, 0.22], h = kind === 'ben' ? 17.5 : 16;
    for (const s of [-1, 1]) { sideBox(kind === 'ben' ? P : T, s, x0, B0, x1, h, hw - 0.7, hw, kind === 'ben' ? W1 : c); for (let x = x0 + 0.4; x < x1; x += 7) sideBox(T, s, x, B0, x + 0.8, h + 0.3, hw, hw + 0.4, steel); }
    T.box(x0, B0, -hw + 0.6, x1, B0 + 0.5, hw - 0.6, c); for (const x of [x0, x1 - 0.6]) (kind === 'ben' ? P : T).box(x, B0, -hw + 0.6, x + 0.6, h, hw - 0.6, kind === 'ben' ? W1 : c);
    if (kind === 'ben') { // a heap of sand
      const n = 9, H = (i, j) => { const u = i / n * 2 - 1, v = j / 4 * 2 - 1; return h - 1.6 + 4.6 * Math.max(0, 1 - u * u * 0.95) * Math.max(0, 1 - v * v * 0.95) + ((i * 7 + j * 5) % 3) * 0.15; }, pt = (i, j) => [lerp(x0 + 0.6, x1 - 0.6, i / n), H(i, j), lerp(-hw + 0.7, hw - 0.7, j / 4)];
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) T.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), [0, 1, 0], (i + j) & 1 ? [0.72, 0.58, 0.38] : [0.69, 0.55, 0.36]);
      sBeam(T, [x1 - 0.4, h, -hw + 1], [x1 + 0.4, h + 4.5, -hw + 1], 0.6, steel); sBeam(T, [x1 - 0.4, h, hw - 1], [x1 + 0.4, h + 4.5, hw - 1], 0.6, steel);
    } else { // canvas over round hoops, open at the back
      const g = [0.2, 0.33, 0.3], N = 8, p = k => { const a = Math.PI * k / N; return [16 + Math.sin(a) ** 0.6 * 12.6, -Math.cos(a) * (hw + 0.1)]; };
      for (let q = 0; q < 6; q++) { const a = lerp(x0 + 0.4, x1, q / 6), b = lerp(x0 + 0.4, x1, (q + 1) / 6), m = (a + b) / 2; for (let k = 0; k < N; k++) { const [y0, z0] = p(k), [y1, z1] = p(k + 1), nn = [0, z1 - z0, y0 - y1]; for (const [u, v, e, f] of [[a, m, 0, -0.35], [m, b, -0.35, 0]]) { const c2 = e ? g : g.map(t => t * 0.86); T.quad([u, y0 + e, z0], [v, y0 + f, z0], [v, y1 + f, z1], [u, y1 + e, z1], nn, c2); T.quad([u, y0 + e - 0.1, z0], [v, y0 + f - 0.1, z0], [v, y1 + f - 0.1, z1], [u, y1 + e - 0.1, z1], [0, -nn[1], -nn[2]], [0.1, 0.15, 0.14]); } } }
      for (let i = 0; i < 9; i++) { const x = x0 + 4 + (i % 3) * 9, z = [-6, 0.4, 6][Math.floor(i / 3)], y = B0 + 0.5; T.box(x, y, z - 2.8, x + 8, y + 5 + (i * 5 % 4), z + 2.8, i % 2 ? [0.62, 0.48, 0.32] : [0.78, 0.74, 0.62]); }
    }
  }
  for (const x of [hl - 8.5, -hl + 12]) { wheelArch(P, T, x, wr, hw - 0.4, black); for (const s of [-1, 1]) carWheel(T, x, wr, s * (hw - 1.6), wr, x < 0 ? 4.2 : 2.8, 12, C.tire, [0.6, 0.6, 0.58]); }
  return { P, T, LF, LR };
}
// ordinary traffic now and then gets one of these instead of a small car (spawnTraffic, 2-game.js)
function newTraffic(type) { if (type !== 'sedan' && type !== 'hatch') return null; const r = Math.random(); return r < 0.13 ? { type: 'van', model: ['truck', 'truck_mui', 'truck_ben'][Math.floor(r / 0.0434) % 3], color: pick(TRUCK_COL) } : r < 0.19 ? { type: 'sedan', model: 'pickup' } : r < 0.205 ? { type: 'van', color: '#f4f4f0', amb: true } : null; }
