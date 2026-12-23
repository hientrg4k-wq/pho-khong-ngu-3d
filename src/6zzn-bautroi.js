'use strict';
/* =====================================================================
   BẦU TRỜI (người dùng chọn: thế giới đặc sắc hơn, phần 5): khinh khí cầu, dù lượn, cáp treo qua vịnh
   Khu du lịch ở bờ đông vịnh, phía bắc chợ nổi. Cáp treo lên ĐỈNH NGỌC (một hòn núi đá giữa vịnh). Dù lượn nhảy từ đỉnh
   Đèo Sóng Mây, từ Đỉnh Ngọc hoặc từ trên khinh khí cầu. Mỗi chuyến bay là một trò trong khung MGM (6zzk-lehoi.js):
   o.x, o.y, o.ez là chỗ người chơi; hạ cánh luôn đưa về chỗ đứng được (aerDown). Bay cao thì nhìn xa hơn (AER.k).
   ===================================================================== */
const AER = { on: KM_ON, fly: null, k: 0, cam: 1, T: 0, see: {}, all: false, best: 0, rings: [], ringAll: 0, land: 0, t: 0, chk: 0, fix: false, tip: 0 };
const AER_PAD = [0, 9250], AER_TGT = [0, 9130], AER_A = [60, 9340], AER_K = [-2628, 9994], AER_TOP = 352, AER_V = 55, AER_N = 14;
const AER_CAB = [[60, 9340, 36], [-150, 9390, 190], [-1290, 9661, 345], [-2572, 9966, AER_TOP + 28]], AER_SAG = [10, 44, 44];
const AER_SEE = [['Chợ nổi Vịnh Ngọc', -600, 9500], ['Cầu vịnh', -1700, 8900], ['Bãi biển', 60, 9980], ['Trung tâm thành phố', 3200, 3000], ['Núi Thần Kim Quy', 8650, 8050], ['Đèo Sóng Mây', 3500, -7300], ['Núi lửa', 7140, -5386], ['Hồ Rồng Thiêng', -4300, -3096], ['Căn cứ quân đội', -3230, 4040], ['Đình làng Thượng', -1000, 5500]];
const AER_TH = [[-900, 9150], [-1900, 9500], [2300, 7000], [600, 4200], [4150, -5600], [3100, -4000], [3900, -2300], [5200, 5200], [-1500, 6300], [2600, 300]];   // rising warm air, birds circle in it
const AER_LEN = [];   // lengths of the cable's spans
if (AER.on) {
  for (let i = 0; i < 3; i++) AER_LEN.push(Math.hypot(AER_CAB[i + 1][0] - AER_CAB[i][0], AER_CAB[i + 1][1] - AER_CAB[i][1], AER_CAB[i + 1][2] - AER_CAB[i][2]));
  elevAdd([[AER_K[0] + 34, AER_K[1] - 8, AER_TOP], [AER_K[0] - 34, AER_K[1] + 8, AER_TOP]], 56, { under: false, clear: 0, cafe: true });
  const near = q => q.x > -120 && q.x < 130 && q.y > 9030 && q.y < 9390; for (const A of [trees, palms]) cbDrop(A, near); for (const c of [...circs].filter(c => near(c) && c.kind !== 'water')) rmCirc(c);
  for (const [x, y] of [[AER_CAB[1][0], AER_CAB[1][1]]]) addCirc(x, y, 9, 'post'); addSolid(66, 9046, 100, 9072, true); addSolid(84, 9318, 96, 9362, true); LAND_LABELS.push({ x: 10, y: 9170, t: 'KHU DU LỊCH BẦU TRỜI' }, { x: AER_K[0], y: AER_K[1] - 60, t: 'ĐỈNH NGỌC' });
}
const AER_L = AER_LEN.reduce((a, b) => a + b, 0);
const aerTop = k => AER.on && Math.hypot(k.x - AER_K[0], k.y - AER_K[1]) < 40;   // the rock under the terrace wears no bushes (3i-south.js)
const aerClear = (x, y) => AER.on && (x > -118 && x < 118 && y > 9036 && y < 9378 || x >= 118 && x < 300 && y > 9112 && y < 9150);
const aerNear = (x, y) => AER.on && x > -120 && x < 180 && y > 9010 && y < 9420;
// a place on the cable: s along it, w to the side (the cars go out on one side and come back on the other)
function aerCable(s, w) { s = clamp(s, 0, AER_L - 0.01); let i = 0; while (i < 2 && s > AER_LEN[i]) { s -= AER_LEN[i]; i++; } const A = AER_CAB[i], B = AER_CAB[i + 1], u = s / AER_LEN[i], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); return { x: A[0] + dx * u - dy / l * w, y: A[1] + dy * u + dx / l * w, z: A[2] + (B[2] - A[2]) * u - AER_SAG[i] * 4 * u * (1 - u), a: Math.atan2(dy, dx) }; }
const aerCar = i => { const u = (AER.T * AER_V + i * 2 * AER_L / AER_N) % (2 * AER_L), out = u < AER_L, p = aerCable(out ? u : 2 * AER_L - u, out ? 15 : -15); if (!out) p.a += Math.PI; p.u = u; return p; };
const aerStorm = () => ['storm', 'heavy'].includes(WEATHER.kind);
// boats keep off the tower standing in the bay (6zz-thuyen.js)
function aerHit(x, y, r, put) { if (!AER.on) return; const dx = x - AER_CAB[2][0], dy = y - AER_CAB[2][1], d = Math.hypot(dx, dy) || 1; if (d < 30 + r) put(30 + r - d, dx / d, dy / d); }

/* ---------- building ---------- */
function buildBauTroi() {
  if (!AER.on) return; KM.draw = true; const wood = KC('#9a7146', 10), red = KC('#c8432f', 20), white = KC('#f2efe6', 20), blue = KC('#2f7fb0', 20), steel = [0.62, 0.65, 0.68, 18], conc = KC('#a9a69c', 7), rock = KC('#8c897c', 8), G = (x, y) => chunkAt(x, y).g.solid;
  // the field: a round pad, the landing rings, a path from the road, a ticket hut, flags
  const disc = (x, y, r, z, c) => { const g = G(x, y); for (let k = 0; k < 36; k++) { const a = k / 36 * TAU, b = (k + 1) / 36 * TAU; g.tri([x, z, y], [x + Math.cos(a) * r, z, y + Math.sin(a) * r], [x + Math.cos(b) * r, z, y + Math.sin(b) * r], c, [0, 1, 0]); } };
  disc(...AER_PAD, 46, 0.4, KMC.pave); [[46, red], [36, white], [26, red], [16, white], [7, red]].forEach(([r, c], i) => disc(...AER_TGT, r, 0.4 + i * 0.16, c));
  kFlat(40, 9124, 290, 9138, 0.35, KMC.pave); kFlat(52, 9138, 68, 9330, 0.35, KMC.pave); kBox(66, 0, 9046, 100, 24, 9072, KC('#e9e2cf', 6)); kRoof(60, 9040, 106, 9078, 24, 12, 3, KMC.tile); kBox(65.4, 9, 9052, 66.2, 18, 9066, [0.1, 0.14, 0.18, 21]); kBox(62, 8, 9050, 66, 9, 9068, wood);
  for (const s of [-1, 1]) kCyl(140, 9131 + s * 17, 0, 40, 1.3, 8, blue); kBox(138.8, 31, 9110, 141.2, 42, 9152, blue); signBoard(chunkAt(142, 9131), 'KHU DU LỊCH BẦU TRỜI', '#ffe08a', 'label', 9111, 9151, 141.6, 32, 41.4, 'E'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.5, x = AER_PAD[0] + Math.cos(a) * 58, y = AER_PAD[1] + Math.sin(a) * 58; kCyl(x, y, 0, 26, 0.4, 5, steel); kBox(x, 19, y - 0.1, x + 9, 25, y + 0.1, [red, white, blue][k % 3]); }
  // stations: a hall open to the cable, the big wheel under the roof
  const stat = (x, y, z, a, name) => { const c = Math.cos(a), s = Math.sin(a), at = (u, w) => [x + c * u - s * w, y + s * u + c * w], g = G(x, y); for (const u of [-24, 20]) for (const w of [-27, 27]) { const p = at(u, w); g.cyl(p[0], p[1], z - 2, z + 46, 1.6, 8, steel); } g.rbox(x, y, a, 62, 66, z + 46, z + 49, red); g.rbox(x, y, a, 56, 60, z + 49, z + 52, white); g.cyl(...at(14, 0), z + 34, z + 38, 15, 24, blue, steel); g.cyl(...at(14, 0), z, z + 46, 2.4, 10, steel); g.rbox(...at(24, 0), a, 5, 50, z, z + 30, KC('#d8d2c2', 6)); for (const w of [-20, 20]) g.rbox(...at(0, w), a, 40, 1, z + 9, z + 10, steel); const q = at(-26, 0); if (name) signBoard(chunkAt(...q), name, '#ffe08a', 'label', x - 24, x + 24, y - 34, z + 39, z + 48, 'N'); };
  stat(66, 9341, 0, Math.PI - 0.233, 'GA CÁP TREO'); stat(-2580, 9968, AER_TOP, -0.233, null);
  // towers: a lattice mast on a block of concrete, arms with rollers
  for (const i of [1, 2]) { const [x, y, z] = AER_CAB[i], g = G(x, y), w = i === 2 ? 26 : 12, b = i === 2 ? 14 : 5; g.cyl(x, y, i === 2 ? -30 : 0, b, w + 6, 14, conc); const n = Math.round(z / 34); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) sBeam(g, [x + p * w * 0.7, b, y + q * w * 0.7], [x + p * 4, z + 4, y + q * 4], 2.2, i % 2 ? white : red); for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n, R = t => lerp(w * 0.7, 4, t), h = t => lerp(b, z + 4, t); for (let j = 0; j < 4; j++) { const c0 = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j], c1 = [[-1, -1], [1, -1], [1, 1], [-1, 1]][(j + 1) % 4]; sBeam(g, [x + c0[0] * R(u), h(u), y + c0[1] * R(u)], [x + c1[0] * R(v), h(v), y + c1[1] * R(v)], 1, k % 2 ? red : white); } } const L = aerCable(AER_LEN.slice(0, i).reduce((a, q) => a + q, 0), 17), M = aerCable(AER_LEN.slice(0, i).reduce((a, q) => a + q, 0), -17); sBeam(g, [L.x, z + 3, L.y], [M.x, z + 3, M.y], 3, steel); chunkAt(x, y).g.nglow.ico(x, z + 9, y, 2, [1, 0.15, 0.1], 1); }
  for (const w of [15, -15]) for (let s = 0; s < AER_L; s += 60) { const a = aerCable(s, w), b = aerCable(Math.min(AER_L - 0.1, s + 60), w); sBeam(G((a.x + b.x) / 2, (a.y + b.y) / 2), [a.x, a.z, a.y], [b.x, b.z, b.y], 0.9, [0.16, 0.17, 0.18, 18]); }
  // the summit: a rock base, a paved terrace with a rail, a pavilion, telescopes, a ramp to run off
  { const [x, y] = AER_K, T = AER_TOP, g = G(x, y); for (let k = 0; k < 4; k++) g.cyl(x + 34 - k * 22.6, y - 8 + k * 5.3, 268, T - 0.2, 60, 16, rock, KMC.pave); for (let k = 0; k < 26; k++) { const t = k / 26 * TAU, sx = Math.cos(t) > 0 ? 34 : -34, px = x + sx + Math.cos(t) * 57, py = y - sx * 0.235 + Math.sin(t) * 57; if (py < y - 30 && Math.abs(px - x + 4) < 26) continue; kCyl(px, py, T, T + 9, 0.7, 5, white); const v = (k + 1) / 26 * TAU, s2 = Math.cos(v) > 0 ? 34 : -34, qx = x + s2 + Math.cos(v) * 57, qy = y - s2 * 0.235 + Math.sin(v) * 57; if (!(qy < y - 30 && Math.abs(qx - x + 4) < 26)) sBeam(g, [px, T + 8, py], [qx, T + 8, qy], 0.8, steel); }
    const p = [x - 46, y + 24]; for (const a of [0, 1, 2, 3, 4, 5]) kCyl(p[0] + Math.cos(a / 6 * TAU) * 17, p[1] + Math.sin(a / 6 * TAU) * 17, T, T + 24, 1, 7, KMC.red); kRoof(p[0] - 22, p[1] - 22, p[0] + 22, p[1] + 22, T + 24, 15, 5, KMC.tile); kCyl(p[0], p[1], T, T + 7, 5, 10, KMC.stone); for (const [u, v] of [[-20, 50], [20, 42]]) { kCyl(x + u, y + v, T, T + 11, 0.7, 6, steel); sBeam(g, [x + u, T + 11, y + v - 2.4], [x + u, T + 13, y + v + 3], 1.8, blue); } kBox(x - 24, T - 1, y - 88, x + 14, T + 0.1, y - 50, wood); signBoard(chunkAt(x, y), 'ĐỈNH NGỌC', '#ffe08a', 'label', x - 60, x - 32, y + 24 - 23, T + 17.5, T + 23.5, 'N'); }
  // the ramp and the windsock on the pass
  { const D = DEO.plaza; if (D) { const x = 3450, y = D.y + 60, T = D.h; kBox(x - 13, T + 0.1, y - 6, x + 13, T + 0.7, y + 34, wood); kCyl(x + 20, y + 4, T, T + 34, 0.6, 6, steel); signBoard(chunkAt(x, y), 'DÙ LƯỢN', '#ffe08a', 'label', x - 30, x - 14, y + 4, T + 8, T + 14, 'N'); } }
  KM.draw = false;
}
function aerInit() {
  if (IM.aerEnv) return; const mk = (k, n, f) => { const g = new Geo(); f(g); IM[k] = glInst(g, n); }, W = [1, 1, 1];
  // the envelope: gores in turn plain and tinted, the mouth at y 0, 150 high
  mk('aerEnv', 6, g => { const P = [[0, 13], [14, 24], [36, 46], [62, 65], [86, 74], [108, 72], [128, 58], [142, 34], [149, 12], [150.5, 0.1]], n = 24; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, m = (a + b) / 2, Q = (p, t) => [Math.cos(t) * p[1], p[0], Math.sin(t) * p[1]], sl = (P[i][1] - P[i + 1][1]) / (P[i + 1][0] - P[i][0]), l = Math.hypot(1, sl), c = i === 4 || i === 3 ? (k + i) % 2 ? [1, 0.95, 0.85] : [0.98, 0.98, 0.96] : k % 4 < 2 ? W : [0.62, 0.62, 0.62]; g.quad(Q(P[i], a), Q(P[i], b), Q(P[i + 1], b), Q(P[i + 1], a), [Math.cos(m) / l, sl / l, Math.sin(m) / l], c); if (i < 2) g.quad(Q(P[i], b), Q(P[i], a), Q(P[i + 1], a), Q(P[i + 1], b), [-Math.cos(m), 0, -Math.sin(m)], c.map(v => v * 0.6)); } });
  mk('aerBas', 6, g => { const c = [0.62, 0.42, 0.22]; g.box(-9, 0, -9, 9, 1, 9, c); for (const s of [-1, 1]) { g.box(-9, 1, s * 9 - 0.6, 9, 11, s * 9 + 0.6, c); g.box(s * 9 - 0.6, 1, -9, s * 9 + 0.6, 11, 9, c.map(v => v * 0.9)); g.box(-9.8, 10.6, s * 9 - 1, 9.8, 12, s * 9 + 1, [0.35, 0.2, 0.12]); g.box(s * 9 - 1, 10.6, -9.8, s * 9 + 1, 12, 9.8, [0.35, 0.2, 0.12]); for (const t of [-1, 1]) { sBeam(g, [s * 8.6, 11, t * 8.6], [s * 4, 29, t * 4], 0.7, [0.3, 0.3, 0.32]); sBeam(g, [s * 4, 29, t * 4], [s * 9.4, 41, t * 9.4], 0.35, [0.75, 0.7, 0.6]); } } g.box(-4.4, 28.4, -4.4, 4.4, 29.6, 4.4, [0.35, 0.36, 0.38]); for (const s of [-1.8, 1.8]) g.cyl(s, 0, 29, 33, 1.1, 8, [0.6, 0.6, 0.62]); });
  // the glider: curved cells, lines down to the harness (pilot at 0, wing 46 above)
  mk('aerWing', 3, g => { const n = 18, P = (i, u, up) => { const t = (i / n - 0.5) * 2, a = t * 0.95, R = 52, ch = 17 * Math.sqrt(1 - t * t * 0.72), x = (0.38 - u) * ch, th = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.62 + 0.25) * 2.4 * up; return [x + 3, Math.cos(a) * (R + th) - 6, Math.sin(a) * (R + th)]; }; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * 1.9, nr = [0, Math.cos(a), Math.sin(a)], c = i % 6 < 2 ? [1, 1, 1] : i % 6 < 4 ? [1, 0.55, 0.2] : [0.95, 0.25, 0.2]; for (let j = 0; j < 4; j++) { const u = j / 4, v = (j + 1) / 4; g.quad(P(i, u, 1), P(i + 1, u, 1), P(i + 1, v, 1), P(i, v, 1), nr, c); g.quad(P(i, v, 0), P(i + 1, v, 0), P(i + 1, u, 0), P(i, u, 0), nr.map(q => -q), c.map(q => q * 0.72)); } g.quad(P(i, 0, 0), P(i + 1, 0, 0), P(i + 1, 0, 1), P(i, 0, 1), [1, 0, 0], [0.12, 0.1, 0.12]); if (i % 2 === 1) for (const u of [0.15, 0.7]) sBeam(g, P(i, u, 0), [0, 13, i < n / 2 ? -2.6 : 2.6], 0.14, [0.85, 0.85, 0.85]); } g.box(-3.4, 4.6, -2.2, -2.2, 9, 2.2, [0.12, 0.3, 0.5]); g.box(-3, 4.2, -2.4, 4, 5, 2.4, [0.12, 0.3, 0.5]); for (const s of [-1, 1]) sBeam(g, [-2, 6, s * 2.3], [0.5, 13.5, s * 2.6], 0.5, [0.1, 0.12, 0.15]); });
  // a cable car: open windows, benches, the hanger (its grip at y 0)
  mk('aerCar', AER_N, g => { const c = W, d = [0.25, 0.27, 0.3]; g.box(-14, -46, -10, 14, -44.6, 10, d); g.box(-14.6, -22, -10.6, 14.6, -20, 10.6, c); g.box(-12, -20, -8, 12, -18.6, 8, c); for (const s of [-1, 1]) { g.box(-14, -44.6, s * 10 - 0.5, 14, -36, s * 10 + 0.5, c); g.box(s * 14 - 0.5, -44.6, -10, s * 14 + 0.5, -36, 10, c); for (const t of [-1, 1]) g.box(s * 13.4 - 0.7, -36, t * 9.6 - 0.7, s * 13.4 + 0.7, -22, t * 9.6 + 0.7, d); g.box(s * 11 - 2.6, -44.6, -9, s * 11 + 2.6, -40.6, 9, [0.75, 0.6, 0.4]); } g.box(-1, -19, -1, 1, 1, 1, d); g.box(-4, -0.6, -1, 4, 1.2, 1, d); });
  mk('aerRing', 10, g => { const n = 28; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; sBeam(g, [0, Math.sin(a) * 26, Math.cos(a) * 26], [0, Math.sin(b) * 26, Math.cos(b) * 26], 1.6, W); } }); mk('aerBird', 40, g => { for (const s of [-1, 1]) for (const n of [1, -1]) g.tri([1.6, 0, 0], [-1.2, 0, 0], [-0.6, 1.4, s * 6], [0.16, 0.16, 0.18], [0, n, 0]); });
  AER.pilot = vnDress('old'); AER.tour = [vnDress('aodai'), vnDress('baba'), makeLook(), makeLook(), makeLook(), makeLook()];
}

/* ---------- flying ---------- */
// down again: always on a spot where one can stand
function aerDown(x, y) {
  const free = (a, b) => seaD(a, b) < -6 && !solidAt(a, b) && !circAt(a, b, 8); let s = null; if (seaD(x, y) > -6) { const b = boatLand(x, y, 6000) || START; x = b.x; y = b.y; }
  for (let r = 0; r < 700 && !s; r += 14) for (let k = 0, n = r ? 6 + (r / 14 | 0) * 2 : 1; k < n && !s; k++) { const a = k / n * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (free(X, Y)) s = [X, Y]; } if (!s) s = [START.x, START.y];
  P.x = s[0]; P.y = s[1]; P.vx = P.vy = 0; P._ef = -9; cam.x = P.x; cam.y = P.y;
}
const aerFR = c => { const a = CAM.yaw, x = c.mx || 0, y = c.my || 0; return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]; };
function aerFollow(o, dt) { if (CAM.userT > 1.6 && !fpView()) { CAM.yaw += wrapAng(o.a - CAM.yaw) * (1 - Math.exp(-dt * 1.8)); CAM.pitch += (0.3 - CAM.pitch) * (1 - Math.exp(-dt * 0.8)); } }
function aerEdge(o, dt) { const cx = clamp(o.x, -8300, 12700), cy = clamp(o.y, -9300, 12500); if (cx !== o.x || cy !== o.y) { o.x = cx; o.y = cy; o.a += wrapAng(Math.atan2(2000 - o.y, 2500 - o.x) - o.a) * Math.min(1, dt * 2); } }
function aerWind(o, dt, v) { if ((o.sn = (o.sn || 0) - dt) <= 0) { o.sn = 0.5; nz(0.8, 300 + v * 5, 0.04 + v * 0.0006, 'bandpass', 0.5); } }
function aerBalloon() {
  if (aerStorm()) { toast('Gió lớn quá, khinh khí cầu không cất cánh được'); return; } if (!clPay(100000)) return;
  const o = mgStart({ x: AER_PAD[0], y: AER_PAD[1], a: Math.PI, ez: 2, k: 'bal', free: true, z: 0.5, vz: 0, v: 0, air: false, fire: 0 }); AER.fly = o; AER.cam = 3.6; toast((IN.touch ? 'Cần gạt lên' : 'W') + ' đốt lửa bay lên · ' + (IN.touch ? 'gạt xuống' : 'S') + ' hạ xuống · A/D xoay hướng · càng cao bay càng nhanh', 8);
  o.tick = (dt, c) => {
    const [f, r] = aerFR(c), g = Math.max(0, heightAt(o.x, o.y)), flat = g <= Math.max(0, groundZ(o.x, o.y)) + 1; o.fire = f > 0.25 ? 1 : Math.max(0, o.fire - dt * 3); if (o.fire === 1 && (o.fs = (o.fs || 0) - dt) <= 0) { o.fs = 0.3; nz(0.4, 240, 0.28, 'lowpass', 0.6); }
    o.vz += ((f > 0.25 ? 30 : f < -0.25 ? -26 : o.z - g > 30 ? 0 : -3) - o.vz) * Math.min(1, dt * 0.7); if (o.z > 1000) o.vz = Math.min(o.vz, 0); o.z += o.vz * dt; o.a = wrapAng(o.a + r * 0.55 * dt); if (o.z - g > 8) o.air = true;
    const want = o.z - g < 5 && flat ? 0 : 16 + clamp(o.z, 0, 800) * 0.095; o.v += (want - o.v) * Math.min(1, dt * 0.6); const nx = o.x + Math.cos(o.a) * o.v * dt, ny = o.y + Math.sin(o.a) * o.v * dt, h = Math.max(0, heightAt(nx, ny)); if (h > o.z - 2 && h > g + 6) { o.vz = Math.max(o.vz, 16); o.v *= 0.9; } else { o.x = nx; o.y = ny; } aerEdge(o, dt);
    if (o.z < g + 0.5) { if (o.vz < -14 && o.air) { cam.shake = 5; nz(0.3, 200, 0.4, 'lowpass', 0.8); } o.z = g + 0.5; o.vz = Math.max(0, o.vz); if (o.air && flat) o.v = 0; } o.ez = o.z + 1; o.down = o.z - g < 4; o.g = g; aerFollow(o, dt); aerWind(o, dt, o.v);
  };
  o.hit = () => { if (o.z - o.g > 130) { aerGlide(o.x, o.y, o.z, o.a, null); toast('Nhảy khỏi khinh khí cầu! Dù đã bung', 3); } else if (o.down) mgEnd(); else toast('Hạ thấp sát đất rồi hãy ra, hoặc bay lên trên 130 để nhảy dù', 3); };
  o.hint = () => clKey() + (o.z - o.g > 130 ? 'NHẢY DÙ' : o.down ? 'RA KHỎI KHINH KHÍ CẦU' : 'HẠ THẤP ĐỂ ĐÁP') + ' · ESC: THÔI'; o.draw = (c, W, H) => aerHud(c, W, H, o); o.end = () => aerEnd(o);
}
function aerOnTop() { P.x = AER_K[0] + 20; P.y = AER_K[1] + 4; P.vx = P.vy = 0; P.ez = AER_TOP; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; cam.x = P.x; cam.y = P.y; }
function aerEnd(o) { if (AER.fly === o) AER.fly = null; AER.cam = 1; AER.rings = []; if (o.keep) return; if (o.st === 'B') aerOnTop(); else if (o.st === 'A') aerDown(62, 9300); else aerDown(o.x, o.y); }
// from where, how high, which way; rings: the gates to fly through, or null
function aerGlide(x, y, z, a, to) {
  if (MGM.on) { MGM.on.keep = true; mgEnd(); } const o = mgStart({ x, y, a, ez: z, k: 'du', seat: 4, free: true, z, v: 74, vs: 26, bank: 0, got: 0, n: 0, br: 0, T0: 0 }); AER.fly = o; AER.cam = 1.9; CAM.yaw = a; CAM.pitch = 0.3; AER.rings = [];
  if (to) { const L = dist(x, y, to[0], to[1]), n = 8, D = Math.min(L * 0.9, 4400), ux = (to[0] - x) / L, uy = (to[1] - y) / L; let best = null; for (const A of [150, -150, 90, -90, 230, -230, 320, -320]) { const R = []; let c = 1e9; for (let i = 0; i < n; i++) { const d = 330 + (D - 330) * i / (n - 1) * 0.9, w = Math.sin(i * 1.25 + 0.6) * A * Math.min(1, i / 2), X = x + ux * d - uy * w, Y = y + uy * d + ux * w; R.push({ x: X, y: Y, z: Math.max(heightAt(X, Y) + 50, z - 12 - d * 0.104), a: Math.atan2(uy, ux), on: true }); } for (let i = 1; i < n; i++) for (let t = 0; t < 1; t += 0.1) for (const e of [-30, 0, 30]) c = Math.min(c, lerp(R[i - 1].z, R[i].z, t) - heightAt(lerp(R[i - 1].x, R[i].x, t) - uy * e, lerp(R[i - 1].y, R[i].y, t) + ux * e)); if (!best || c > best.c + 8 && best.c < 25) best = { c, R }; } AER.rings = best.R; o.n = n; toast('Bay qua 8 vòng mây · A/D liệng · W chúi xuống · S hãm dù · luồng chim lượn có gió nâng', 7); }
  else toast('A/D liệng · W chúi xuống · S hãm dù · sát đất thì giữ S để đáp êm', 6);
  o.tick = (dt, c) => {
    const [f, r] = aerFR(c); o.br = f < -0.3 ? 1 : 0; const dv = f > 0.3 && o.t > 3; o.v += ((o.br ? 44 : dv ? 118 : 76) - o.v) * Math.min(1, dt * 1.3); o.bank += (r - o.bank) * Math.min(1, dt * 3); o.a = wrapAng(o.a + o.bank * 0.72 * dt); let up = 0; for (const q of AER_TH) { const d = dist(o.x, o.y, q[0], q[1]); if (d < 150 && o.z < 760) up = Math.max(up, 34 * (1 - (d / 150) ** 2)); } o.up = up;
    const g = Math.max(0, heightAt(o.x, o.y)), low = o.z - g < 26, sink = (o.br ? low ? 5 : 7 : dv ? 27 : 6.6) + Math.abs(o.bank) * 2.5; o.vs += (up - sink - o.vs) * Math.min(1, dt * 1.6); o.z += o.vs * dt; const nx = o.x + Math.cos(o.a) * o.v * dt, ny = o.y + Math.sin(o.a) * o.v * dt, h = Math.max(0, heightAt(nx, ny));
    if (h > o.z + 6 && h - g > 8) { o.a = wrapAng(o.a + Math.PI * 0.8); o.v = 40; cam.shake = 6; nz(0.3, 260, 0.4, 'lowpass', 0.8); hurtPlayer(PLAYER_HP * 0.08, null); toast('Va vào tường! Bẻ lái ra xa nhà cửa, vách núi', 2.5); if (MGM.on !== o) return; } else { o.x = nx; o.y = ny; } aerEdge(o, dt);
    for (const q of AER.rings) if (q.on && dist2(o.x, o.y, q.x, q.y) < 30 * 30 && Math.abs(o.z + 8 - q.z) < 30) { q.on = false; o.got++; G.money += 20000; floatText(P.x, P.y, '+20.000₫', '#ffd34d'); tone(523 + o.got * 66, 0.35, 0.22, 'triangle'); tone(784 + o.got * 66, 0.35, 0.14, 'triangle', 0.08); if (o.got === o.n) { const first = !AER.ringAll; AER.ringAll++; G.money += first ? 300000 : 100000; bigMsg('TRỌN VẸN 8 VÒNG MÂY', 'Thưởng ' + fmtMoney(first ? 300000 : 100000)); xpGain(80, 'dù lượn'); sfxCash(); } }
    o.ez = o.z; aerFollow(o, dt); aerWind(o, dt, o.v); if (o.z <= g + 0.5) aerLand(o, g);
  };
  o.hint = () => 'W CHÚI · S HÃM · A/D LIỆNG · ESC: THÔI'; o.draw = (c, W, H) => aerHud(c, W, H, o); o.end = () => aerEnd(o);
}
function aerLand(o, g) {
  const soft = o.v < 60, sea = seaD(o.x, o.y) > 0, d = dist(o.x, o.y, AER_TGT[0], AER_TGT[1]), roof = g > Math.max(0, groundZ(o.x, o.y)) + 8; AER.land++; mgEnd();
  if (sea) { cnSplash(o.x, o.y, 14); toast('Rơi tõm xuống biển, bơi vào bờ thôi!', 3.5); return; } if (d < 46) { const m = Math.round((300000 * (1 - d / 60)) / 10000) * 10000; G.money += m; if (m > AER.best) AER.best = m; sfxCash(); bigMsg(d < 8 ? 'TRÚNG HỒNG TÂM!' : 'ĐÁP TRÚNG BIA', 'Cách tâm ' + (d / 10).toFixed(1).replace('.', ',') + ' m · thưởng ' + fmtMoney(m)); xpGain(40, 'đáp trúng bia'); if (soft) return; }
  if (roof) { toast('Đáp trúng mái nhà, trèo xuống đất an toàn', 3); return; } if (soft) { toast('Tiếp đất êm ru!', 2.5); xpGain(15, 'dù lượn'); } else { hurtPlayer(PLAYER_HP * clamp((o.v - 50) / 380, 0.05, 0.2), null); cam.shake = 5; nz(0.25, 200, 0.4, 'lowpass', 0.8); toast('Đáp nhanh quá, lăn mấy vòng! Lần sau giữ S trước khi chạm đất', 3.5); }
}
function aerRide(from) {
  if (aerStorm()) { toast('Gió giật mạnh, cáp treo tạm dừng'); return; } if (!clPay(50000)) return; const A = from === 'A', s0 = A ? [50, 9330] : [-2566, 9984];
  const o = mgStart({ x: s0[0], y: s0[1], a: A ? Math.PI : 0, ez: A ? 0 : AER_TOP, k: 'cap', free: true, car: -1, st: from, z: A ? 0 : AER_TOP }); AER.fly = o; AER.cam = 1.7; toast('Chờ cabin tới...', 2);
  o.tick = dt => {
    if (o.car < 0) { for (let i = 0; i < AER_N; i++) { const u = aerCar(i).u - (A ? 0 : AER_L); if (u >= 0 && u < AER_V * Math.max(dt, 0.02) * 2) { o.car = i; o.a = aerCar(i).a; CAM.yaw = o.a; CAM.pitch = 0.22; CAM.userT = 0; nz(0.3, 500, 0.2, 'lowpass', 0.8); if (CLP.sit) { CLP.sit.inside = false; CLP.sit.sy = CL_SY(4); } } } return; }
    const p = aerCar(o.car), sw = Math.sin(AER.T * 0.9 + o.car) * 0.02; o.x = p.x - Math.cos(p.a) * 8; o.y = p.y - Math.sin(p.a) * 8; o.z = o.ez = p.z - 44.6 + sw; o.a = p.a; aerWind(o, dt, 50); if (Math.random() < dt * 0.1) tone(140, 0.2, 0.05, 'triangle');
    const u = p.u - (A ? 0 : AER_L); if (u > AER_L - 24 || u < 0) { o.st = A ? 'B' : 'A'; mgEnd(); if (A) { bigMsg('ĐỈNH NGỌC', 'Ngắm cả vịnh · nhảy dù lượn từ cầu gỗ phía bắc'); xpGain(20, 'đi cáp treo'); } }
  };
  o.hit = () => { if (o.car < 0) mgEnd(); else toast('Cabin đang treo giữa trời, tới ga rồi hãy xuống!', 2.5); }; o.hint = () => o.car < 0 ? 'CHỜ CABIN... · ESC: THÔI' : 'NGẮM CẢNH VỊNH'; o.draw = (c, W, H) => aerHud(c, W, H, o); o.end = () => aerEnd(o);
}
function aerHud(c, W, H, o) {
  const g = Math.max(0, heightAt(o.x, o.y)), y = H * 0.17; if (o.k === 'cap') { if (o.car >= 0) mgText(c, 'Độ cao ' + Math.round(o.z / 10) + ' m', W / 2, y, 16, '#dff2ff'); return; } mgText(c, 'Độ cao ' + Math.max(0, Math.round((o.z - g) / 10)) + ' m · ' + Math.round(o.v * 0.36 * 1.6) + ' km/h', W / 2, y, 18, '#dff2ff'); const vs = o.k === 'bal' ? o.vz : o.vs; mgText(c, vs > 3 ? '▲ ĐANG LÊN' : vs < -3 ? '▼ ĐANG XUỐNG' : '■ GIỮ ĐỘ CAO', W / 2, y + 24, 13, vs > 3 ? '#8fe07a' : vs < -14 ? '#ff8a6a' : '#cfd8dc'); if (o.n) mgText(c, 'Vòng mây ' + o.got + '/' + o.n, W / 2, y + 46, 15, '#ffd34d'); if (o.k === 'du' && o.z - g < 60 && !o.br) mgText(c, 'GIỮ ' + (IN.touch ? 'CẦN XUỐNG' : 'S') + ' ĐỂ ĐÁP ÊM', W / 2, y + 68, 16, '#ffd34d');
}

/* ---------- key G ---------- */
function aerAt() {
  if (!AER.on || !P.active || P.car || P.downT > 0 || G.over || ZG.on || HORDE.on || CLP.sit || MGM.on) return null; const n = (x, y, r) => dist2(P.x, P.y, x, y) < r * r; if ((P.ez || 0) < 5) { if (n(...AER_PAD, 30)) return 'bal'; if (n(48, 9334, 26)) return 'capA'; if (n(58, 9059, 16)) return 've'; return null; }
  if (P.ez > AER_TOP - 5 && n(...AER_K, 130)) { if (n(-2566, 9984, 20)) return 'capB'; if (n(AER_K[0] - 5, AER_K[1] - 44, 20)) return 'duK'; if (n(AER_K[0], AER_K[1] + 44, 30)) return 'ong'; return null; } const D = DEO.plaza; return D && P.ez > D.h - 6 && n(3450, D.y + 62, 22) ? 'duD' : null;
}
function aerHint() { const k = aerAt(); return k ? clKey() + { bal: 'BAY KHINH KHÍ CẦU (100.000₫)', capA: 'ĐI CÁP TREO LÊN ĐỈNH NGỌC (50.000₫)', capB: 'ĐI CÁP TREO VỀ BỜ (50.000₫)', ve: 'QUẦY VÉ · ALBUM TRÊN CAO', duK: 'NHẢY DÙ LƯỢN (50.000₫)', duD: 'NHẢY DÙ LƯỢN (50.000₫)', ong: 'NHÌN ỐNG NHÒM' }[k] : null; }
const aerSeen = () => AER_SEE.filter((q, i) => AER.see[i]).length;
function aerAction() {
  const k = aerAt(); if (!k) return false; if (k === 'bal') aerBalloon(); else if (k === 'capA' || k === 'capB') aerRide(k[3]);
  else if (k === 've') storyChoice('ALBUM TRÊN CAO · ' + aerSeen() + '/10', AER_SEE.map((q, i) => AER.see[i] ? '📷 ' + q[0] : '❔ ' + q[0]).join(' · '), ['Chỉ đường tới bãi nhảy dù trên Đèo Sóng Mây', 'Đóng'], i => { if (i === 0 && DEO.plaza) { MAPGOTO([DEO.plaza.x, DEO.plaza.y]); toast('Đã ghim đỉnh đèo trên bản đồ'); } });
  else if (k === 'ong') { const o = mgStart({ x: P.x, y: P.y, a: Math.PI / 2, ez: AER_TOP, keepZ: true, k: 'ong' }); const m = CAM.mode; CAM.mode = 3; CAM.yaw = Math.PI / 2; CAM.pitch = 0.1; o.tick = () => { CAM.fovY = 0.28; }; o.free = true; o.hit = () => mgEnd(); o.hint = () => clKey() + 'THÔI NHÌN'; o.end = () => { CAM.mode = m; }; }
  else { if (aerStorm()) { toast('Gió giật mạnh, không ai cho nhảy lúc này'); return true; } if (!clPay(50000)) return true; if (k === 'duD') aerGlide(3450, DEO.plaza.y + 100, DEO.plaza.h + 14, Math.PI / 2, [3500, -1500]); else aerGlide(AER_K[0] - 5, AER_K[1] - 96, AER_TOP + 14, Math.atan2(AER_TGT[1] - AER_K[1], AER_TGT[0] - AER_K[0]), AER_TGT); }
  return true;
}

/* ---------- every frame ---------- */
function aerTick(dt) {
  if (!AER.on) return; AER.T += dt; const o = AER.fly, z = o && MGM.on === o ? o.z : P.active && !P.car && P.ez > 300 ? P.ez : 0, k = z ? clamp(z / 260, 0, 1) : 0; AER.k += (k - AER.k) * Math.min(1, dt * 1.2); if (AER.k < 0.003) AER.k = 0; if (o && MGM.on !== o) AER.fly = null;
  if (AER.fix && P.active) { AER.fix = false; if (!P.car && !MGM.on) { if (dist2(P.x, P.y, ...AER_K) < 95 * 95) aerOnTop(); else if (seaD(P.x, P.y) > 8 && elevTop(P.x, P.y) < 1) aerDown(P.x, P.y); } }
  if (o && o.z > 90 && (AER.chk -= dt) <= 0) { AER.chk = 0.4; AER_SEE.forEach((q, i) => { if (AER.see[i] || dist2(o.x, o.y, q[1], q[2]) > 620 * 620) return; AER.see[i] = 1; G.money += 30000; nz(0.06, 5200, 0.25, 'highpass', 2); toast('📷 ' + q[0] + ' nhìn từ trên cao · +30.000₫ · album ' + aerSeen() + '/10', 4); if (aerSeen() === 10 && !AER.all) { AER.all = true; G.money += 500000; setTimeout(() => bigMsg('ĐỦ ALBUM TRÊN CAO', 'Thưởng 500.000₫'), 1500); xpGain(150, 'ngắm cả đảo'); } }); }
}
// farther sight from high up (3d-view.js updateLighting)
function aerFog() { if (AER.k) { const q = LOWEND ? 1.3 : gfx().view > 0.9 ? 2 : 1.7; R3.fog = [R3.fog[0] * lerp(1, q * 1.25, AER.k), R3.fog[1] * lerp(1, q, AER.k)]; } }
function aerBal(x, y, z, a, c, fire, dark) { instPush(IM.aerBas, x, z, y, a, 0, 0, 1, 1, 1, 1, 0); const fl = fire * (0.8 + Math.random() * 0.2); instPush(IM.aerEnv, x, z + 41, y, a, Math.sin(AER.T * 0.7 + x) * 0.012, 0, 1, ...c, dark * (0.3 + fl * 0.6) + fl * 0.08); if (fl > 0.05) { qPush(QB.billA, x, z + 38, y, 16 * fl, ...atCell(AT.soft), 0, 1, 1, 0.6, 0.2, 0.9); qPush(QB.billA, x, z + 46, y, 12 * fl, ...atCell(AT.soft), 0, 1, 0.5, 0.6, 1, 0.6); qPush(QB.billA, x, z + 100, y, 190, ...atCell(AT.soft), 0, 1, 1, 0.6, 0.3, 0.25 * dark * fl); } }
function drawBauTroi() {
  if (!AER.on) return; aerInit(); const o = AER.fly && MGM.on === AER.fly ? AER.fly : null, dark = clamp(dayInfo().dark / 0.7, 0, 1), see = (x, y, r) => dist2(cam.x, cam.y, x, y) < 90000 || inView(x, y, r), storm = aerStorm();
  if (o && o.k === 'bal') aerBal(o.x, o.y, o.z, o.a, [1, 0.45, 0.25], o.fire, dark); else if (see(...AER_PAD, 90) && !storm) aerBal(AER_PAD[0], AER_PAD[1], 0.5, 0.4, [1, 0.45, 0.25], Math.sin(AER.T * 0.8) > 0.8 ? 0.8 : 0, dark);
  if (!storm) [[-900, 8900, 900, 360, 0.012, [0.35, 0.65, 1]], [3000, 5200, 1500, 560, 0.008, [1, 0.8, 0.3]], [2600, 9000, 1100, 430, -0.01, [0.6, 1, 0.55]]].forEach(([cx, cy, R, h, w, c], i) => { const t = AER.T * w + i * 2, x = cx + Math.cos(t) * R, y = cy + Math.sin(t) * R; if (see(x, y, 100)) aerBal(x, y, h + Math.sin(AER.T * 0.05 + i) * 60, t, c, Math.sin(AER.T * 0.6 + i * 2) > 0.75 ? 0.9 : 0, dark); });
  // the cars
  if (dist2(cam.x, cam.y, -1200, 9650) < 3600 * 3600) for (let i = 0; i < AER_N; i++) { const p = aerCar(i); if (!see(p.x, p.y, 40)) continue; instPush(IM.aerCar, p.x, p.z, p.y, p.a, 0, Math.sin(AER.T * 0.9 + i) * 0.02, 1, ...[[1, 0.35, 0.25], [0.3, 0.6, 1], [1, 0.8, 0.25], [0.35, 0.8, 0.45]][i % 4], dark * 0.25); if (dark > 0.1) qPush(QB.billA, p.x, p.z - 28, p.y, 26, ...atCell(AT.soft), 0, 1, 1, 0.8, 0.45, 0.6 * dark); }
  if (o && o.k === 'du') { const b = o.bank * 0.5; instPush(IM.aerWing, o.x, o.z, o.y, o.a, (o.br ? 0.12 : 0) - (o.v > 90 ? 0.14 : 0), b, 1, 1, 1, 1, dark * 0.2); }
  if (o) { const g = Math.max(0, heightAt(o.x, o.y)), s = o.k === 'bal' ? 120 : 60; if (o.k !== 'cap' && dark < 0.6) qPush(QB.decN, o.x, g + 0.8, o.y, o.a, s * 0.4, s, ...atCell(AT.shadow), 0, 0, 0, 0.4); }
  for (const q of AER.rings) if (q.on && see(q.x, q.y, 40)) { const f = 0.8 + Math.sin(AER.T * 4 + q.x) * 0.2; instPush(IM.aerRing, q.x, q.z, q.y, q.a, 0, 0, 1, 1, 0.82, 0.3, 0.9); qPush(QB.billA, q.x, q.z, q.y, 74 * f, ...atCell(AT.soft), 0, 1, 1, 0.8, 0.35, 0.22); }
  for (const [x, y] of AER_TH) { if (!see(x, y, 160) || dark > 0.7) continue; const base = Math.max(0, heightAt(x, y)) + 130; for (let k = 0; k < 5; k++) { const a = AER.T * 0.5 + k * 1.26, R = 60 + k * 14; instPush(IM.aerBird, x + Math.cos(a) * R, base + k * 42 + Math.sin(AER.T + k) * 8, y + Math.sin(a) * R, a + Math.PI / 2, 0, 0.35, 1.3, 1, 1, 1, 0, 1 + Math.sin(AER.T * 3 + k * 2) * 0.8); } if (o && o.k === 'du') for (let k = 0; k < 7; k++) qPush(QB.billA, x, base + ((k * 90 + AER.T * 34) % 630) - 80, y, 90, ...atCell(AT.soft), 0, 1, 1, 0.95, 0.7, 0.05); }
  if (dist2(cam.x, cam.y, 30, 9200) < 420 * 420 && AER.pilot) { const T = AER.tour; castP(AER.pilot, 24, 9272, 2.4, 0, false, { act: 'serve' }); castP(T[2], 72, 9112, 2.8, 0, false, { act: 'talk' }); castP(T[0], 60, 9106, 0.4, 0, false, { act: 'hands' }); castP(T[3], 40, 9318, 2.6, 0, false, { act: null }); castP(T[1], 72, 9059, Math.PI, 0, false, { ez: 1, act: 'serve' }); }
  if (P.ez > 250 && dist2(cam.x, cam.y, ...AER_K) < 420 * 420 || o && dist2(cam.x, cam.y, ...AER_K) < 420 * 420) { const T = AER.tour, [x, y] = AER_K; castP(T[4], x - 18, y + 42, Math.PI / 2, 0, false, { ez: AER_TOP, act: 'hands' }); castP(T[5], x + 32, y + 36, 1.2, 0, false, { ez: AER_TOP, act: 'talk' }); castP(T[0], x + 38, y + 40, 3.4, 0, false, { ez: AER_TOP, act: 'talk' }); }
}

/* ---------- map, saving ---------- */
function aerMap(c, pos, S0, u, mini, mapHit) { if (!AER.on) return; const put = (X, Y, ic, tip) => { const [x, y] = pos(X, Y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, (mini ? 0.62 : 0.95) * u, ic, 'rgba(52,120,196,0.95)'); if (mapHit) mapHit(x, y, 12 * u, tip); }; put(...AER_PAD, '🎈', 'KHU DU LỊCH BẦU TRỜI · khinh khí cầu, cáp treo, bia đáp dù'); put(...AER_K, '🚡', 'ĐỈNH NGỌC · ga cáp treo, nhảy dù lượn'); if (DEO.plaza) put(3450, DEO.plaza.y + 60, '🪂', 'NHẢY DÙ LƯỢN · đỉnh Đèo Sóng Mây'); }
function aerPaint(m) { if (!AER.on) return; m.strokeStyle = '#22303a'; m.lineWidth = 7; m.beginPath(); AER_CAB.forEach((q, i) => i ? m.lineTo(q[0], q[1]) : m.moveTo(q[0], q[1])); m.stroke(); m.fillStyle = '#c9c2b2'; m.beginPath(); m.arc(...AER_PAD, 46, 0, TAU); m.fill(); for (const [r, c] of [[46, '#c8432f'], [32, '#f2efe6'], [18, '#c8432f']]) { m.fillStyle = c; m.beginPath(); m.arc(...AER_TGT, r, 0, TAU); m.fill(); } m.fillStyle = '#d8d2c2'; m.beginPath(); m.arc(...AER_K, 70, 0, TAU); m.fill(); }
const aerSaveData = () => ({ s: AER.see, a: AER.all ? 1 : 0, r: AER.ringAll, b: AER.best, n: AER.land });
function aerRestore(s) { const n = q => Number.isFinite(+q) ? Math.max(0, +q | 0) : 0; if (AER.fly) mgEnd(); AER.see = {}; if (s && s.s && typeof s.s === 'object') for (let i = 0; i < 10; i++) if (s.s[i]) AER.see[i] = 1; AER.all = !!(s && s.a); AER.ringAll = s ? n(s.r) : 0; AER.best = s ? n(s.b) : 0; AER.land = s ? n(s.n) : 0; AER.k = 0; AER.fix = true; }
