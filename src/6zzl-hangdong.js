'use strict';
/* =====================================================================
   HANG THẦN KIM QUY (người dùng yêu cầu: hang động khổng lồ và di tích cổ)
   Một núi đá vôi lớn phía đông nam, đi bộ thẳng vào trong: đại sảnh thạch nhũ có giếng trời, sông ngầm, hang dơi pha lê,
   đền cổ bỏ hoang với câu đố bốn linh vật, bẫy nhũ đá rơi, bẫy tên, khúc gỗ đung đưa, tảng đá lăn.
   Hang là một trường khoảng cách (cvD: + là khoảng trống); lưới đá, trần, nền và va chạm đều lấy từ đó.
   Ánh sáng đuốc nướng sẵn vào màu đỉnh. Không dùng ở ngoài: CV.on = false thì không có gì.
   ===================================================================== */
const CV_C = [8650, 8020], CV_BOX = { x0: 7960, y0: 7400, x1: 9340, y1: 8640, s: 10 }, CV_F = 8;
// rooms: ellipse [x, y, rx, ry, height] or a passage [ax, ay, bx, by, r, height]
const CV_R = [
  { n: 'mouth', a: [8350, 7400], b: [8350, 7610], r: 32, h: 62 }, { n: 'bend', a: [8350, 7610], b: [8470, 7710], r: 28, h: 56 },
  { n: 'hall', c: [8550, 7840], rx: 158, ry: 132, h: 205 },
  { n: 'west', a: [8420, 7890], b: [8255, 8025], r: 28, h: 56 }, { n: 'river', c: [8210, 8140], rx: 136, ry: 158, h: 118 },
  { n: 'trap', a: [8310, 8230], b: [8520, 8320], r: 25, h: 60 }, { n: 'temple', c: [8690, 8340], rx: 196, ry: 158, h: 165 },
  { n: 'run', a: [8610, 7950], b: [8660, 8210], r: 25, h: 58 }, { n: 'bats', a: [8690, 7850], b: [8800, 7880], r: 22, h: 50 }, { n: 'crystal', c: [8890, 7910], rx: 104, ry: 90, h: 92 },
];
const CV_RIV = [[8080, 8010], [8150, 8090], [8215, 8130], [8250, 8180], [8180, 8250], [8120, 8300]], CV_SKY = [8550, 7830, 27];
const CV = { on: KM_ON, g: null, in: false, k: 0, day: -1, ord: null, got: 0, seq: [], open: false, tk: null, chest: null, gem: [], drop: [], dart: [], run: null, bats: 0, seen: 0, found: 0, lamps: [], hurt: 0, say: null, t: 0 };
const cvN = (x, y) => Math.sin(x * 0.043 + Math.sin(y * 0.031) * 1.7) * 0.5 + Math.sin(y * 0.052 + x * 0.017) * 0.35 + Math.sin(x * 0.13 + y * 0.11) * 0.15;
function cvSeg(px, py, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); }
// exact field: + free space, and the height of the vault there
function cvRaw(x, y, o) {
  let W = 0, H = 0, E = 0; const n = cvN(x, y);
  for (const R of CV_R) { const d = (R.c ? (1 - Math.hypot((x - R.c[0]) / R.rx, (y - R.c[1]) / R.ry)) * Math.min(R.rx, R.ry) : R.r - cvSeg(x, y, R.a, R.b)) + n * (R.c ? 11 : 4), w = Math.exp(clamp(d, -120, 200) / 9), q = Math.exp(clamp(d, -90, 40) / 13) * (R.c ? 1.4 : 1); E += w; W += q; H += q * R.h; }
  o[0] = 9 * Math.log(E); o[1] = H / W; return o;
}
// the mountain itself: + inside its foot
function cvFoot(x, y) { const dx = x - CV_C[0], dy = y - CV_C[1], a = Math.atan2(dy, dx), k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7 + 2) + 0.02 * Math.sin(a * 13); return (1 - Math.hypot(dx / (640 * k), dy / (590 * k))) * 600; }
function cvInit() {
  const B = CV_BOX, nx = Math.round((B.x1 - B.x0) / B.s) + 1, ny = Math.round((B.y1 - B.y0) / B.s) + 1, g = { nx, ny, d: new Float32Array(nx * ny), h: new Float32Array(nx * ny), f: new Float32Array(nx * ny) }, o = [0, 0];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = B.x0 + i * B.s, y = B.y0 + j * B.s, k = i + j * nx; cvRaw(x, y, o); g.d[k] = o[0]; g.h[k] = o[1]; let f = CV_F, r = 1e9; for (let q = 0; q + 1 < CV_RIV.length; q++) r = Math.min(r, cvSeg(x, y, CV_RIV[q], CV_RIV[q + 1])); f -= 6.2 * (1 - smoothstep(17, 30, r)); f += 5 * (1 - smoothstep(74, 92, dist(x, y, 8700, 8360))); f = lerp(0.7, f, smoothstep(7432, 7500, y)); g.f[k] = f; }
  CV.g = g;
}
function cvGet(A, x, y) { const B = CV_BOX, g = CV.g, fx = (x - B.x0) / B.s, fy = (y - B.y0) / B.s, i = clamp(Math.floor(fx), 0, g.nx - 2), j = clamp(Math.floor(fy), 0, g.ny - 2), u = clamp(fx - i, 0, 1), v = clamp(fy - j, 0, 1), k = i + j * g.nx; return lerp(lerp(A[k], A[k + 1], u), lerp(A[k + g.nx], A[k + g.nx + 1], u), v); }
const cvBox = (x, y) => CV.g && x > CV_BOX.x0 && x < CV_BOX.x1 && y > CV_BOX.y0 && y < CV_BOX.y1;
const cvD = (x, y) => cvGet(CV.g.d, x, y), cvFl = (x, y) => cvGet(CV.g.f, x, y);
function cvIn(x, y, m) { return !!CV.g && cvBox(x, y) && y > 7428 && cvD(x, y) > (m || 0) && cvFoot(x, y) > -6; }
// the vault: rises steeply from the wall, then rounds off
function cvTop(x, y, d, h) { const q = clamp(d / (h * 0.62), 0, 1), n = cvN(x * 1.7 + 40, y * 1.7) * 7 + cvN(x * 4.1, y * 4.1 + 9) * 2.4; return cvFl(x, y) + h * Math.sqrt(1 - (1 - q) * (1 - q)) + n * Math.min(1, d / 22); }
function cvClear(x, y) { return CV.on && x > 7950 && x < 9350 && y > 7340 && y < 8660 && (cvFoot(x, y) > -14 || Math.abs(x - 8350) < 24 && y < 7480); }

/* ---------- layout: solids, trees out of the way ---------- */
const CV_ST = [['long', 'RỒNG', '🐉', 8620, 8300], ['lan', 'LÂN', '🦁', 8780, 8300], ['quy', 'RÙA', '🐢', 8605, 8390], ['phung', 'PHƯỢNG', '🦚', 8795, 8390]];
const CV_BIA = [[8480, 7790], [8170, 8235], [8936, 7950], [8415, 8262]], CV_ALT = [8700, 8372], CV_CHEST = [8930, 7880];
const CV_GEM = [[8640, 7760], [8470, 7905], [8120, 8080], [8295, 8075], [8850, 7850], [8950, 7900], [8560, 8420], [8820, 8255]], CV_DROP = [[8350, 8240], [8385, 8268], [8425, 8276], [8455, 8300], [8490, 8302]], CV_DART = [[8545, 8322], [8572, 8338]], CV_LOG = [[8388, 7916, 0.7], [8338, 7953, 0.7]], CV_DOOR = [[8612, 7965], [8650, 8165]];
const CV_COL = [[8478, 7850, 13], [8620, 7880, 16], [8520, 7755, 11], [8655, 7800, 10], [8590, 7930, 8], [8160, 8200, 12], [8275, 8115, 10], [8850, 7950, 8], [8560, 8260, 11], [8830, 8420, 13]];
if (CV.on) {
  cvInit(); const B = CV_BOX, S = 20;
  for (let y = B.y0; y < B.y1; y += S) { let a = null; for (let x = B.x0; x <= B.x1; x += S) { const cx = x + S / 2, cy = y + S / 2, rock = x < B.x1 && cvFoot(cx, cy) > 8 && cvD(cx, cy) < -13; if (rock && a === null) a = x; if (!rock && a !== null) { addSolid(a, y, x, y + S); a = null; } } }
  for (const c of [...circs].filter(c => cvClear(c.x, c.y))) rmCirc(c);
  for (const [x, y, r] of CV_COL) addCirc(x, y, r * 0.8, 'post'); for (const s of CV_ST) addCirc(s[3], s[4], 6, 'post'); addCirc(CV_ALT[0], CV_ALT[1] + 22, 17, 'post'); for (const s of [-1, 1]) for (const v of [-1, 1]) addCirc(8700 + s * 52, 8360 + v * 40, 4, 'post');
  for (const A of [trees, palms, PINES, ISL_TREES, NROCKS, CACTI, BAMBOO, BDUNES]) cbDrop(A, t => cvClear(t.x, t.y)); LAND_LABELS.push({ x: CV_C[0], y: CV_C[1] + 60, t: 'NÚI THẦN KIM QUY' });
  
}

/* ---------- light baked into the rock ---------- */
const CV_WARM = [0.86, 0.55, 0.3], CV_CYAN = [0.2, 0.75, 1.05], CV_PURP = [0.72, 0.32, 1.1], CV_GREEN = [0.18, 0.8, 0.42];
CV.lamps = [[8322, 7448, 34, 90, CV_WARM], [8378, 7448, 34, 90, CV_WARM], [8326, 7560, 34, 100, CV_WARM], [8425, 7650, 34, 100, CV_WARM], [8425, 7800, 40, 170, CV_WARM], [8672, 7766, 40, 160, CV_WARM], [8650, 7905, 40, 150, CV_WARM], [8500, 7945, 40, 150, CV_WARM], [8550, 7835, 120, 230, [0.62, 0.78, 0.95]], [8350, 7965, 34, 110, CV_WARM], [8120, 8060, 30, 130, CV_CYAN], [8290, 8150, 30, 130, CV_CYAN], [8130, 8240, 26, 140, CV_GREEN], [8240, 8260, 30, 120, CV_WARM], [8420, 8255, 34, 100, CV_WARM], [8530, 8300, 34, 110, CV_WARM], [8640, 8320, 30, 150, CV_WARM], [8760, 8320, 30, 150, CV_WARM], [8640, 8400, 30, 150, CV_WARM], [8760, 8400, 30, 150, CV_WARM], [8820, 8300, 40, 130, CV_PURP], [8840, 7870, 22, 120, CV_PURP], [8920, 7960, 22, 120, CV_CYAN], [8945, 7860, 30, 110, CV_PURP], [8640, 8070, 34, 120, CV_WARM], [8760, 7865, 30, 80, CV_WARM]];
const cvTorch = l => l[4] === CV_WARM;
function cvShade(x, y, z, n, base) {   // y up
  let r = 0.075, g = 0.085, b = 0.11; for (const L of CV.lamps) { const dx = L[0] - x, dy = L[2] - y, dz = L[1] - z, d = Math.hypot(dx, dy, dz) || 1; if (d > L[3] * 1.5) continue; const q = Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / d) * 0.8 + 0.2, a = q * Math.max(0, 1 - d / (L[3] * 1.5)) ** 2 * 0.72; r += L[4][0] * a; g += L[4][1] * a; b += L[4][2] * a; }
  return [Math.min(1, base[0] * r * 1.5), Math.min(1, base[1] * g * 1.5), Math.min(1, base[2] * b * 1.5), 16];
}
// a stack of rings along a line, shaded: [x, y (up), z, r]
function cvTube(g, P, n, base, seed) {
  const b0 = g.vc, m = n + 1; g.grow(P.length * m, (P.length - 1) * n * 6);
  P.forEach((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], sl = (o[3] - q[3]) / (Math.hypot(q[1] - o[1], 0.01)); for (let k = 0; k <= n; k++) { const a = k / n * TAU, w = 1 + 0.16 * Math.sin(a * 3 + seed + i * 0.9) + 0.09 * Math.sin(a * 5 + seed * 2 - i), nr = [Math.cos(a), sl, Math.sin(a)], l = Math.hypot(nr[0], nr[1], nr[2]); nr[0] /= l; nr[1] /= l; nr[2] /= l; const x = p[0] + Math.cos(a) * p[3] * w, z = p[2] + Math.sin(a) * p[3] * w, v = 0.8 + 0.3 * ruH(i * 3.1 + seed, k, 7); g.v(x, p[1], z, nr, cvShade(x, p[1], z, nr, base.map(c => c * v))); } });
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const a = b0 + i * m + k, b = a + 1, c = a + m, d = c + 1; for (const q of P[i + 1][1] > P[i][1] ? [a, c, b, b, c, d] : [a, b, c, b, d, c]) g.I[g.ic++] = q; }
}
const CV_ROCK = [0.78, 0.7, 0.6], CV_LIME = [0.92, 0.84, 0.7];
function buildHangDong() {
  if (!CV.on) return; const B = CV_BOX;
  /* the inside: floor and vault on one grid */
  const g = new Geo(), s = 8, NX = Math.ceil((B.x1 - B.x0) / s), NY = Math.ceil((B.y1 - 7416) / s), V = new Map(), o = [0, 0];
  const vert = (i, j) => {
    const k = i * 1000 + j; let v = V.get(k); if (v) return v; let x = B.x0 + i * s, y = 7416 + j * s; cvRaw(x, y, o); let d = o[0];
    if (Math.abs(d) < s * 0.75) { const e = 3, a = cvRaw(x + e, y, [0, 0])[0] - cvRaw(x - e, y, [0, 0])[0], b = cvRaw(x, y + e, [0, 0])[0] - cvRaw(x, y - e, [0, 0])[0], l = (a * a + b * b) / (4 * e * e) || 1; x -= d * a / (2 * e) / l * 0.96; y -= d * b / (2 * e) / l * 0.96; d = 0.02; }
    const h = o[1], f = y < 7430 ? 0.5 : cvFl(x, y); v = { x, y, d, f, t: d > 0.1 ? Math.max(f + 2, cvTop(x, y, d, h)) : f - 4, h }; V.set(k, v); return v;
  };
  const VF = new Map(), flo = (i, j) => { const k = i * 1000 + j; let v = VF.get(k); if (!v) { const x = B.x0 + i * s, y = 7416 + j * s; cvRaw(x, y, o); v = { x, y, d: o[0], f: y < 7430 ? 0.5 : cvFl(x, y) }; VF.set(k, v); } return v; };
  const smooth = (i, j, top) => { const V2 = top ? vert : flo, L = V2(i - 1, j), R = V2(i + 1, j), U = V2(i, j - 1), D = V2(i, j + 1), H = v => top ? v.t : v.f, ax = (H(R) - H(L)) / (R.x - L.x || 1), az = (H(D) - H(U)) / (D.y - U.y || 1), l = Math.hypot(ax, 1, az), q = top ? 1 : -1; return [ax * q / l, -q / l, az * q / l]; };
  const emit = (i, j, top) => { const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = P.map(q => (top ? vert : flo)(q[0], q[1])), base = g.vc; g.grow(4, 6); v.forEach((q, k) => { let n = smooth(P[k][0], P[k][1], top); const y = top ? q.t : q.f, m = 0.6 + 0.5 * ruH(q.x * 0.3, q.y * 0.3, 3) + 0.2 * Math.sin(y * 0.24 + cvN(q.x, q.y) * 3) * (top ? 1 : 0.3), wet = top ? CV_ROCK : q.f < 7 && q.y > 7600 ? [0.34, 0.42, 0.42] : [0.66, 0.58, 0.48]; g.v(q.x, y, q.y, n, cvShade(q.x, y, q.y, n, wet.map(c => c * m))); }); for (const k of top ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) g.I[g.ic++] = base + k; };
  for (let j = 0; j < NY; j++) for (let i = 1; i < NX; i++) { const w = flo(i, j); if (w.d > -22 && cvFoot(w.x + 4, w.y + 4) > -4) emit(i, j, false); const c = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)]; if (c.every(v => v.d <= 0)) continue; if (c.some(v => v.d < -s * 0.8)) { if (c.filter(v => v.d > 0).length < 3) continue; } const mx = (c[0].x + c[2].x) / 2, my = (c[0].y + c[2].y) / 2; if (cvFoot(mx, my) < -4) continue; if (dist(mx, my, CV_SKY[0], CV_SKY[1]) > CV_SKY[2]) emit(i, j, true); }
  /* columns, stalactites, stalagmites */
  const r = mulberry32(9041), top = (x, y) => { cvRaw(x, y, o); return cvTop(x, y, o[0], o[1]); };
  for (const [x, y, w] of CV_COL) { const t = top(x, y) + 6, f = cvFl(x, y), P = []; for (let k = 0; k <= 12; k++) { const u = k / 12; P.push([x + Math.sin(u * 5 + x) * 1.6, f - 1 + (t - f) * u, y, w * (0.52 + 0.9 * Math.pow(Math.abs(u * 2 - 1), 2.2)) * (1 + 0.1 * Math.sin(k * 2.3))]); } cvTube(g, P, 14, CV_LIME, x); }
  for (let k = 0, n = 0; k < 1400 && n < 230; k++) { const x = B.x0 + r() * (B.x1 - B.x0), y = 7480 + r() * (B.y1 - 7480); cvRaw(x, y, o); if (o[0] < 13 || cvFoot(x, y) < 20 || dist(x, y, CV_SKY[0], CV_SKY[1]) < 44) continue; const big = o[1] > 80, t = top(x, y) + 3, L = (big ? 14 + r() * r() * 70 : 5 + r() * 12) * Math.min(1, o[0] / 40 + 0.4), w = 1.2 + L * 0.085; if (t - L < CV_F + 26) continue; n++; cvTube(g, [[x, t - L, y, 0.12], [x, t - L * 0.75, y, w * 0.3], [x, t - L * 0.4, y, w * 0.6], [x, t - L * 0.12, y, w], [x, t, y, w * 1.7]], 8, CV_LIME, k); }
  const busy = (x, y) => [...CV_BIA, ...CV_GEM, CV_ALT, CV_CHEST, ...CV_ST.map(q => [q[3], q[4]])].some(q => dist(x, y, q[0], q[1]) < 24); CV.smg = [];
  for (let k = 0, n = 0; k < 1600 && n < 120; k++) { const x = B.x0 + r() * (B.x1 - B.x0), y = 7500 + r() * (B.y1 - 7500); cvRaw(x, y, o); if (o[0] < 3 || o[0] > 26 || cvFoot(x, y) < 20 || busy(x, y) || cvFl(x, y) < 7 || o[1] < 74) continue; const f = cvFl(x, y), L = 5 + r() * r() * 34, w = 1.6 + L * 0.13; n++; cvTube(g, [[x, f - 1, y, w * 1.5], [x, f + L * 0.2, y, w], [x, f + L * 0.55, y, w * 0.66], [x, f + L * 0.88, y, w * 0.34], [x, f + L, y, 0.3]], 8, CV_LIME, k); }
  IM.cvIn = glInst(g, 1); cvShell(); cvThings();
}
/* the mountain from outside */
function cvShell() {
  const s = 24, o = [0, 0], H = (x, y) => { const f = cvFoot(x, y); if (f <= 0) return -2; const n = cvN(x * 0.45, y * 0.45); return 74 * smoothstep(0, 16, f) + 250 * Math.pow(clamp(f / 430, 0, 1), 0.7) * (1 + 0.3 * n) + 16 * cvN(x * 1.3, y * 1.3) * smoothstep(10, 60, f); };
  const lime = KC('#a09c8e', 8), pale = KC('#b9b4a4', 8), moss = KC('#5f7440', 4), dk = KC('#7c7a70', 8), hole = (x, y) => { cvRaw(x, y, o); return y < 7520 && o[0] > -1 && H(x, y) < cvTop(x, y, Math.max(0, o[0]), o[1]) + 9 || dist(x, y, CV_SKY[0], CV_SKY[1]) < CV_SKY[2]; };
  const P = (x, y) => { let f = cvFoot(x, y); if (Math.abs(f) < s * 0.7) { const e = 4, a = (cvFoot(x + e, y) - cvFoot(x - e, y)) / (2 * e), b = (cvFoot(x, y + e) - cvFoot(x, y - e)) / (2 * e), l = a * a + b * b || 1; x -= f * a / l; y -= f * b / l; return [x, -2, y]; } return [x, H(x, y), y]; };
  for (let y = 7380; y < 8680; y += s) for (let x = 7930; x < 9370; x += s) {
    const A = P(x, y), B = P(x + s, y), C = P(x + s, y + s), D = P(x, y + s); if (Math.max(A[1], B[1], C[1], D[1]) <= -1.9 || hole(x + s / 2, y + s / 2) || y < 7545 && Math.abs(x + s / 2 - 8350) < 42 && Math.min(A[1], B[1], C[1], D[1]) < 80) continue; const u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], v = [D[0] - B[0], D[1] - B[1], D[2] - B[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[1] < 0) n = n.map(q => -q); const l = Math.hypot(n[0], n[1], n[2]) || 1, up = n[1] / l, h = hash3(x | 0, y | 0, 31) % 10, col = up > 0.74 ? moss : up < 0.4 ? h > 6 ? dk : lime : h > 5 ? pale : lime, g = chunkAt(x + s / 2, y + s / 2).g.solid; g.tri(A, B, C, col, n); g.tri(A, C, D, col, n);
  }
  for (let y = 7400; y < 8640; y += 80) for (let x = 7960; x < 9340; x += 80) { const h = Math.min(H(x + 20, y + 20), H(x + 60, y + 20), H(x + 20, y + 60), H(x + 60, y + 60)); if (h > 40) hgMark(x, y, x + 80, y + 80, h); }
  // bushes on the slopes; the gate: a rock arch, a board, a path from the road
  const r = mulberry32(771); for (let k = 0; k < 90; k++) { const x = 8000 + r() * 1300, y = 7450 + r() * 1150, f = cvFoot(x, y); if (f < 40 || dist(x, y, CV_SKY[0], CV_SKY[1]) < 50) continue; chunkAt(x, y).g.solid.ico(x, H(x, y) + 3, y, 7 + r() * 9, KC(['#4d6b34', '#5a7a3a', '#42602e'][k % 3], 4), 0.75); }
  const M = chunkAt(8350, 7430).g.solid, ro = (x, h, y, q, c) => M.ico(x, h, y, q, c || lime, 0.95); for (const s2 of [-1, 1]) for (let k = 0; k < 8; k++) ro(8350 + s2 * 58, 8 + k * 13, 7446 + (k % 2) * 6, 17, k % 2 ? lime : dk); for (const s2 of [-1, 1]) for (let k = 0; k < 7; k++) ro(8350 + s2 * (45 - k * k * 0.75), 4 + k * 9.6, 7430 + (k % 2) * 5, 14 - k * 0.6, k % 2 ? pale : lime); for (let k = -2; k <= 2; k++) ro(8350 + k * 12, 70 - Math.abs(k) * 2, 7430 + (k & 1) * 4, 13, k % 2 ? dk : pale);
  for (const s2 of [-1, 1]) for (let k = 0; k < 14; k++) ro(8350 + s2 * (60 + (k % 2) * 7), 6 + Math.floor(k / 2) * 17, 7468 + (k % 2) * 26, 19, [dk, lime, pale][k % 3]); for (let k = 0; k < 24; k++) ro(8350 + (k % 6 - 2.5) * 19, 86 + Math.floor(k / 6) * 16, 7440 + Math.floor(k / 6) * 15, 17, [lime, pale, dk][k % 3]); M.box(8318, 48, 7411, 8382, 60, 7414, KMC.wood); signBoard(chunkAt(8350, 7410), 'HANG THẦN KIM QUY', '#ffe08a', 'label', 8321, 8379, 7410.8, 49, 59, 'N'); KM.draw = true; kFlat(8332, 7350, 8368, 7432, 0.45, KMC.pave); KM.draw = false;
}
/* the temple, the torches, small things: shaded too */
function cvThings() {
  const g = new Geo(), st = [0.62, 0.6, 0.54], old = [0.5, 0.52, 0.44], gold = [1, 0.78, 0.28], red = [0.7, 0.2, 0.14];
  const box = (x0, y0, z0, x1, y1, z1, c) => { const F = [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]], [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]]]; for (const f of F) { const m = [0, 1, 2].map(i => (f[0][i] + f[2][i]) / 2); g.quad(f[0], f[1], f[2], f[3], f[4], cvShade(m[0], m[1], m[2], f[4], c)); } };
  const cyl = (x, z, y0, y1, r, c, n) => cvTube(g, [[x, y0, z, r], [x, (y0 * 2 + y1) / 3, z, r], [x, (y0 + y1 * 2) / 3, z, r], [x, y1, z, r * 0.98], [x, y1 + 0.1, z, 0.1]], n || 12, c, 0.3);
  const F = CV_F + 5, X = 8700, Y = 8360; for (const s of [-1, 1]) for (const v of [-1, 1]) { const x = X + s * 52, y = Y + v * 40, h = s < 0 && v < 0 ? 26 : 62; cyl(x, y, F, F + 4, 6.5, st); cyl(x, y, F + 4, F + h, 4.2, s < 0 && v < 0 ? old : red); if (h > 30) box(x - 6, F + h, y - 6, x + 6, F + h + 4, y + 6, st); } box(X - 58, F + 66, Y + 36, X + 58, F + 72, Y + 44, st); box(X + 48, F + 66, Y - 46, X + 56, F + 72, Y + 44, st); for (const s of [-1, 0, 1]) box(X + s * 26 - 9, F, Y - 44 + (s + 1) * 3, X + s * 26 + 6, F + 5 + s, Y - 36, old);
  // the golden turtle on its altar, a sword held up
  const [ax, ay] = CV_ALT; box(ax - 22, F, ay + 8, ax + 22, F + 11, ay + 38, st); box(ax - 18, F + 11, ay + 11, ax + 18, F + 14, ay + 35, old); const ell = (cx, cy, cz, rx, ry, rz, c) => { const n = 14, m = 8, b0 = g.vc; g.grow((n + 1) * (m + 1), n * m * 6); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = (j / m - 0.5) * Math.PI, p = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], x = cx + p[0] * rx, y = cy + p[1] * ry, z = cz + p[2] * rz, w = (i + j) % 2 ? 1 : 0.8; g.v(x, y, z, p, cvShade(x, y, z, p, c.map(q => q * w * 1.25))); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + 1, c2 = a + n + 1, d = c2 + 1; for (const q of [a, c2, b, b, c2, d]) g.I[g.ic++] = q; } };
  ell(ax, F + 19, ay + 23, 13, 8, 11, gold); ell(ax, F + 24, ay + 9, 4, 4, 5, gold); ell(ax, F + 20, ay + 13, 3, 4, 4, gold); for (const s of [-1, 1]) for (const v of [-1, 1]) ell(ax + s * 11, F + 15, ay + 23 + v * 8, 4, 2.4, 3, gold); box(ax - 0.7, F + 27, ay + 5, ax + 0.7, F + 50, ay + 6, [0.85, 0.9, 1]); box(ax - 4, F + 27, ay + 4.6, ax + 4, F + 28.4, ay + 6.4, gold); box(ax - 9, F, ay - 7, ax + 9, F + 8.6, ay + 3, st);
  // pedestals of the four spirits, their names, the steles
  for (const q of CV_ST) { const f = cvFl(q[3], q[4]); box(q[3] - 6, f - 1, q[4] - 6, q[3] + 6, f + 9, q[4] + 6, st); box(q[3] - 7, f + 9, q[4] - 7, q[3] + 7, f + 10.4, q[4] + 7, old); if (q[0] === 'quy') { ell(q[3], f + 14, q[4], 6, 4, 5, st); ell(q[3], f + 15, q[4] - 7, 2, 2.4, 2.8, st); } signBoard(chunkAt(q[3], q[4]), q[1], '#ffcf5a', 'label', q[3] - 6, q[3] + 6, q[4] - 6.2, f + 3.6, f + 6.6, 'N'); }
  for (const [x, y] of CV_BIA) { const f = cvFl(x, y); box(x - 7, f - 1, y - 3, x + 7, f + 2.5, y + 3, old); box(x - 5.4, f + 2.5, y - 1.2, x + 5.4, f + 20, y + 1.2, st); box(x - 3.6, f + 20, y - 1.1, x + 3.6, f + 22, y + 1.1, st); }
  { const [x, y] = CV_CHEST, f = cvFl(x, y); box(x - 6, f, y - 4, x + 6, f + 5, y + 4, [0.5, 0.3, 0.16]); box(x - 6.3, f + 1.8, y - 4.3, x + 6.3, f + 2.6, y + 4.3, gold); }
  for (const l of CV.lamps) if (cvTorch(l) && cvIn(l[0], l[1])) { const f = cvFl(l[0], l[1]); cyl(l[0], l[1], f - 1, f + 17, 0.8, [0.45, 0.3, 0.18], 6); cyl(l[0], l[1], f + 16, f + 18.5, 1.8, [0.4, 0.4, 0.42], 8); }
  IM.cvTh = glInst(g, 1);
  const mk = (k, n, f) => { const q = new Geo(); f(q); IM[k] = glInst(q, n); }, W = [1, 1, 1, 16];
  mk('cvCry', 90, q => { for (const [x, z, h, a] of [[0, 0, 9, 0], [2.4, 0.6, 6, 0.4], [-2, 1.2, 5, -0.45], [0.6, -2.2, 6.4, 0.3], [-1.4, -1.8, 3.6, -0.7]]) for (let k = 0; k < 6; k++) { const b = k / 6 * TAU, c = (k + 1) / 6 * TAU, r = 1.1, P = (t, y, w) => [x + Math.cos(t) * r * w + a * y * 0.5, y, z + Math.sin(t) * r * w], n = [Math.cos((b + c) / 2), 0.2, Math.sin((b + c) / 2)]; const v = 0.65 + (k % 3) * 0.17; q.quad(P(b, -1, 0.8), P(c, -1, 0.8), P(c, h * 0.75, 1), P(b, h * 0.75, 1), n, [v, v, v, 20]); q.tri(P(b, h * 0.75, 1), P(c, h * 0.75, 1), [x + a * h * 0.5, h, z], [v, v, v, 20], n); } });
  mk('cvFire', 60, q => { q.ico(0, 0, 0, 1.6, [1, 0.62, 0.2, 0], 1.5); q.ico(0, 1.8, 0, 0.9, [1, 0.85, 0.45, 0], 1.8); });
  mk('cvWat', 1, q => { for (let k = 0; k + 1 < CV_RIV.length; k++) { const a = CV_RIV[k], b = CV_RIV[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 32, ny = (b[0] - a[0]) / l * 32, e = 0.16; q.quad([a[0] - nx - (b[0] - a[0]) * e, 6.1, a[1] - ny - (b[1] - a[1]) * e], [a[0] + nx - (b[0] - a[0]) * e, 6.1, a[1] + ny - (b[1] - a[1]) * e], [b[0] + nx, 6.1, b[1] + ny], [b[0] - nx, 6.1, b[1] - ny], [0, 1, 0], [0.1, 0.42, 0.46, 20]); } });
  mk('cvStone', 14, q => { q.cyl(0, 0, -6, 3.4, 7.5, 9, W, [0.9, 0.9, 0.88, 16]); });
  mk('cvSpike', 10, q => { q.cone(0, 0, 0, -13, 2.6, 8, W); q.cyl(0, 0, 0, 2, 2.6, 8, W); });
  mk('cvLog', 4, q => { q.box(-0.4, -40, -9, 0.4, 0, -8.2, [0.5, 0.42, 0.3, 10]); q.box(-0.4, -40, 8.2, 0.4, 0, 9, [0.5, 0.42, 0.3, 10]); q.box(-3, -46, -17, 3, -40, 17, [0.55, 0.36, 0.2, 10]); for (const z of [-17.5, 17.5]) q.box(-3.3, -46.3, z - 1, 3.3, -39.7, z + 1, [0.35, 0.33, 0.32, 18]); });
  mk('cvBall', 2, q => { kEll(q, 0, 0, 0, 17, 17, 17, [0.62, 0.57, 0.5, 16], 18, 12); for (let k = 0; k < 9; k++) q.ico(Math.sin(k * 2.4) * 13, Math.cos(k * 1.7) * 13, Math.cos(k * 2.4) * 9, 4.6, [0.5, 0.46, 0.4, 16], 1); });
  mk('cvDoor', 3, q => { q.box(-3, 0, -27, 3, 50, 27, [0.55, 0.52, 0.46, 16]); q.box(-3.6, 18, -12, 3.6, 34, 12, [0.42, 0.4, 0.34, 16]); });
  mk('cvPlate', 6, q => { q.box(-7, 0, -7, 7, 1, 7, W); });
  mk('cvBat', 40, q => { q.ico(0, 0, 0, 0.9, [0.12, 0.09, 0.1, 0], 0.9); }); mk('cvWing', 80, q => { for (const n of [1, -1]) q.tri([0.8, 0, 0], [-1.2, 0, 0], [-0.4, 0, 4], [0.16, 0.11, 0.12, 0], [0, n, 0]); });
  mk('cvTor', 1, q => { q.cyl(0, 0, 0, 5, 0.32, 6, [0.4, 0.26, 0.15, 10]); q.cyl(0, 0, 4.6, 5.8, 0.6, 7, [0.3, 0.3, 0.32, 18]); });
  mk('cvSeal', 1, q => { q.box(-2.4, 0, -2.4, 2.4, 2.6, 2.4, [1, 0.78, 0.25, 18]); q.ico(0, 4, 0, 1.6, [1, 0.8, 0.3, 18], 1.2); });
  mk('cvArrow', 12, q => { q.box(-5, -0.2, -0.2, 5, 0.2, 0.2, [0.5, 0.36, 0.2, 10]); q.box(5, -0.5, -0.5, 6.6, 0.5, 0.5, [0.7, 0.72, 0.75, 18]); });
}

/* ---------- a new day: the riddle, the treasure and the traps are set again ---------- */
function cvReset() {
  CV.day = LH.day; const r = mulberry32(CV.day * 7717 + 13), o = [0, 1, 2, 3]; for (let k = 3; k > 0; k--) { const q = Math.floor(r() * (k + 1)); [o[k], o[q]] = [o[q], o[k]]; } CV.ord = o; CV.seq = []; CV.open = false; CV.run = null; CV.chest = false; CV.tk = false; CV.gem = CV_GEM.map(() => true); CV.drop = CV_DROP.map(p => ({ x: p[0], y: p[1], st: 0, t: 0, h: 0, v: 0 })); CV.dart = CV_DART.map(p => ({ x: p[0], y: p[1], st: 0, t: 0 })); CV.read = [];
}
// keeps the player inside the walls and lifts whoever is in the cave onto its floor (after elevUpdate)
function cvLift() {
  if (!CV.g) return; const G1 = (x, y) => Math.max(cvD(x, y), -cvFoot(x, y));
  if (P.active && cvBox(P.x, P.y) && !P.car && !TR.ride) {
    const R = 7, w = G1(P.x, P.y); if (w < R && cvFoot(P.x, P.y) > -R) { const e = 4, a = G1(P.x + e, P.y) - G1(P.x - e, P.y), b = G1(P.x, P.y + e) - G1(P.x, P.y - e), l = Math.hypot(a, b) || 1, k = Math.min(R - w, 6); P.x += a / l * k; P.y += b / l * k; const vn = P.vx * a / l + P.vy * b / l; if (vn < 0) { P.vx -= vn * a / l; P.vy -= vn * b / l; } }
    if (!CV.tk) for (const q of CV_DOOR) { const a = P.x - q[0], b = P.y - q[1], u = a * 0.189 + b * 0.982; if (Math.abs(u) < 10 && Math.abs(a * 0.982 - b * 0.189) < 44) { const k = (u < 0 ? -10 : 10) - u; P.x += k * 0.189; P.y += k * 0.982; } }
    if (cvIn(P.x, P.y, -4)) P.ez = Math.max(cvStone(P.x, P.y) || 0, cvFl(P.x, P.y));
  }
  for (const L of [mates, peds, cops, gangers]) for (const m of L) if (cvBox(m.x, m.y) && cvIn(m.x, m.y, -2)) m.ez = cvFl(m.x, m.y);
}
// how much of the way back to the camera is open (3d-view.js)
function cvCam(a, e) {
  const o = [0, 0]; for (let s = 0.1; s <= 1.001; s += 0.05) { const x = lerp(a[0], e[0], s), y = lerp(a[1], e[1], s), z = lerp(a[2], e[2], s); if (z < 7424) return 1; cvRaw(x, z, o); if (o[0] < 5 || y > cvTop(x, z, o[0], o[1]) - 3 || CV_COL.some(q => dist2(x, z, q[0], q[1]) < (q[2] * 1.15 + 4) ** 2) || !CV.tk && CV_DOOR.some(q => Math.abs((x - q[0]) * 0.189 + (z - q[1]) * 0.982) < 6 && dist2(x, z, q[0], q[1]) < 1600)) return Math.max(0.12, s - 0.1); }
  return 1;
}
// stepping stones over the river
const CV_STONE = [[8222, 8082], [8207, 8101], [8199, 8121], [8186, 8140], [8178, 8159]];
function cvStone(x, y) { for (const s of CV_STONE) if (dist2(x, y, s[0], s[1]) < 8.4 * 8.4) return 8.6; return 0; }
function cvHurt(k, msg, nx, ny, f) { if (CV.hurt > CV.t) return; CV.hurt = CV.t + 0.8; hurtPlayer(PLAYER_HP * k, null); if (f) knockPlayer(nx, ny, f); toast(msg, 2); }
function cvTick(dt) {
  if (!CV.g) return; CV.t += dt; if (CV.day !== LH.day && !CV.in || CV.day < 0) cvReset();
  const was = CV.in, inn = P.active && !P.car && cvIn(P.x, P.y, -4) && P.y > 7470; CV.in = inn; const deep = inn ? smoothstep(7480, 7620, P.y) : 0; CV.k += (deep - CV.k) * Math.min(1, dt * 3); if (CV.k < 0.004) CV.k = 0;
  if (inn && !was) { if (!CV.seen) { CV.seen = 1; bigMsg('HANG THẦN KIM QUY', 'Đọc 4 bia đá để biết thứ tự bốn linh vật'); xpGain(40, 'khám phá hang động'); } else toast('Hang Thần Kim Quy', 2); }
  if (!inn) { if (CV.run && !cvIn(P.x, P.y, -4)) CV.run = null; return; }
  if (AU.ctx && Math.random() < dt * 0.7) tone(900 + Math.random() * 900, 0.09, 0.035, 'sine', 0, -300);
  // the river pushes along and slows down
  if (P.ez < 5 && P.z < 1) { let b = 0, bd = 1e9; for (let q = 0; q + 1 < CV_RIV.length; q++) { const d = cvSeg(P.x, P.y, CV_RIV[q], CV_RIV[q + 1]); if (d < bd) { bd = d; b = q; } } const A = CV_RIV[b], B = CV_RIV[b + 1], l = dist(A[0], A[1], B[0], B[1]); P.vx *= 1 - 2.2 * dt; P.vy *= 1 - 2.2 * dt; P.x += (B[0] - A[0]) / l * 16 * dt; P.y += (B[1] - A[1]) / l * 16 * dt; if (Math.random() < dt * 5) addPart('smoke', P.x, P.y, rr(-8, 8), rr(-8, 8), 0.5, rr(2, 4), { h: 7, c: [0.6, 0.8, 0.85] }); }
  // stones hanging by a thread over the passage
  for (const q of CV.drop) {
    if (q.st === 0 && dist2(q.x, q.y, P.x, P.y) < 17 * 17) { q.st = 1; q.t = 0.5; nz(0.4, 500, 0.12, 'lowpass', 1); } else if (q.st === 1 && (q.t -= dt) <= 0) { q.st = 2; q.h = 46; q.v = 0; }
    else if (q.st === 2) { q.v += 260 * dt; q.h -= q.v * dt; if (q.h <= 12) { q.st = 3; q.t = 25; nz(0.3, 240, 0.5, 'lowpass', 0.8); cam.shake = Math.max(cam.shake || 0, 4); for (let k = 0; k < 12; k++) addPart('debris', q.x, q.y, rr(-40, 40), rr(-40, 40), rr(0.4, 0.9), 1, { h: 10, vh: rr(10, 50) }); if (dist2(q.x, q.y, P.x, P.y) < 9 * 9) cvHurt(0.13, 'Nhũ đá rơi trúng đầu!', 0, 0, 0); } } else if (q.st === 3 && (q.t -= dt) <= 0) q.st = 0;
  }
  // plates in the floor, arrows out of the wall
  for (const q of CV.dart) { const on = dist2(q.x, q.y, P.x, P.y) < 10 * 10 && P.z < 3; if (q.st === 0 && on) { q.st = 1; q.t = 0.42; tone(210, 0.08, 0.2, 'square'); } else if (q.st === 1 && (q.t -= dt) <= 0) { q.st = 2; q.t = 0; nz(0.16, 3200, 0.3, 'bandpass', 2); } else if (q.st === 2) { q.t += dt; if (q.t < 0.35 && Math.abs(P.x - q.x) < 9 && Math.abs((q.y - 34 + q.t * 200) - P.y) < 8 && P.z < 6) cvHurt(0.09, 'Trúng tên bẫy! Nhảy qua phiến đá sáng hơn', 0, 1, 0); if (q.t > 1.4 && !on) q.st = 0; } }
  // swinging logs
  for (let k = 0; k < 2; k++) { const q = CV_LOG[k], sw = cvSwing(k), dx = P.x - q[0], dy = P.y - q[1], al = dx * -0.79 + dy * 0.61, ac = dx * 0.61 + dy * 0.79; if (Math.abs(al - sw * 24) < 6.5 && Math.abs(ac) < 18 && Math.abs(sw) < 0.75) cvHurt(0.1, 'Bị khúc gỗ hất ngã! Đợi nó văng qua rồi hãy chạy', -0.79 * Math.sign(cvSwing(k, 0.05) - sw), 0.61 * Math.sign(cvSwing(k, 0.05) - sw), 60); }
  // the stone ball
  const B = CV.run; if (B) {
    B.t += dt; if (B.t > 2.2) { const w = CV_BALL, i = Math.min(B.i, w.length - 1), q = w[i]; B.v = Math.min(74, B.v + 34 * dt); const d = dist(B.x, B.y, q[0], q[1]); if (d < 6) { if (B.i < w.length - 1) B.i++; else { cvRunEnd(true); return; } } else { B.a = Math.atan2(q[1] - B.y, q[0] - B.x); B.x += Math.cos(B.a) * B.v * dt; B.y += Math.sin(B.a) * B.v * dt; B.r += B.v * dt / 17; } cam.shake = Math.max(cam.shake || 0, 2.4 * clamp(1 - dist(B.x, B.y, P.x, P.y) / 260, 0, 1)); if (Math.random() < dt * 14) nz(0.12, 130, 0.3 * clamp(1 - dist(B.x, B.y, P.x, P.y) / 300, 0, 1), 'lowpass', 0.7); if (dist2(B.x, B.y, P.x, P.y) < 21 * 21) { cvHurt(0.4, 'Bị đá lăn đè!', Math.cos(B.a), Math.sin(B.a), 60); cvRunEnd(false); return; } }
    if (P.y < 7925 && B.t > 1) cvRunEnd(true);
  }
  if (cvD(8840, 7900) > 0 && P.x > 8800 && P.y < 8010 && !CV.batT) { CV.batT = CV.t; nz(0.8, 4200, 0.18, 'bandpass', 3); toast('Đàn dơi bay túa ra!', 2); } if (CV.batT && P.x < 8650) CV.batT = 0;
}
const cvSwing = (k, dt) => Math.sin((G.t + (dt || 0)) * 2.1 + k * 1.9);
const CV_BALL = [[8655, 8215], [8640, 8110], [8612, 7965], [8590, 7900], [8545, 7850]];
function cvRunEnd(ok) { const B = CV.run; CV.run = null; if (!B) return; if (ok) { const n = CV.found ? 150000 : 500000; CV.found++; G.money += n; sfxCash(); xpGain(120, 'lấy ấn vàng Thần Kim Quy'); bigMsg('THOÁT RỒI!', 'Ấn vàng bán được ' + fmtMoney(n)); save(); } else { CV.found = CV.found || 0; G.money += 60000; toast('Ấn vàng vỡ mất một góc, bán được ' + fmtMoney(60000), 4); } }

/* ---------- key G ---------- */
function cvAt() {
  if (!CV.in || !CV.g || P.downT > 0 || G.over || CLP.sit || P.car) return null; const n = (q, r) => dist2(P.x, P.y, q[0], q[1]) < r * r;
  for (let k = 0; k < 4; k++) { if (n(CV_BIA[k], 17)) return { k: 'bia', i: k }; if (!CV.open && n([CV_ST[k][3], CV_ST[k][4]], 19)) return { k: 'linh', i: k }; }
  if (CV.open && !CV.tk && n([CV_ALT[0], CV_ALT[1] - 6], 22)) return { k: 'an' }; if (!CV.chest && n(CV_CHEST, 17)) return { k: 'ruong' }; for (let k = 0; k < CV_GEM.length; k++) if (CV.gem[k] && n(CV_GEM[k], 13)) return { k: 'ngoc', i: k }; return null;
}
function cvHint() { const a = cvAt(); return a ? clKey() + ({ bia: 'ĐỌC BIA ĐÁ', ruong: 'MỞ RƯƠNG', ngoc: 'ĐÀO PHA LÊ', an: 'LẤY ẤN VÀNG' }[a.k] || 'XOAY TƯỢNG ' + CV_ST[a.i][1]) : CV.run ? 'CHẠY! TẢNG ĐÁ ĐANG LĂN TỚI' : null; }
const CV_NTH = ['THỨ NHẤT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ'];
function cvAction() {
  const a = cvAt(); if (!a) return false;
  if (a.k === 'bia') { const s = CV_ST[CV.ord[a.i]]; if (!CV.read.includes(a.i)) CV.read.push(a.i); bigMsg(s[2] + ' ' + s[1], 'Bia đá khắc: linh vật ' + CV_NTH[a.i] + ' · đã đọc ' + CV.read.length + '/4 bia'); }
  else if (a.k === 'linh') { nz(0.5, 200, 0.4, 'lowpass', 0.8); const need = CV.ord[CV.seq.length]; if (need === a.i) { CV.seq.push(a.i); tone(392 + CV.seq.length * 98, 0.5, 0.2, 'triangle'); if (CV.seq.length === 4) { CV.open = true; cam.shake = 6; bigMsg('BÀN THỜ MỞ RA', 'Lấy ấn vàng rồi chạy thật nhanh!'); } else toast(CV_ST[a.i][1] + ' đúng rồi · còn ' + (4 - CV.seq.length), 2.5); } else { CV.seq = []; cvHurt(0.07, 'Sai thứ tự! Tên bắn ra từ tường · làm lại từ đầu', 0, 0, 0); } }
  else if (a.k === 'an') { CV.tk = true; CV.run = { t: 0, x: 8690, y: 8245, a: 0, r: 0, v: 20, i: 0 }; CV.run.x = 8760; CV.run.y = 8290; cam.shake = 10; nz(1.6, 90, 0.8, 'lowpass', 0.7); bigMsg('CHẠY!', 'Cửa đá phía bắc đã mở, tảng đá đang lăn xuống'); }
  else if (a.k === 'ruong') { CV.chest = true; const n = 60000 + (hash3(CV.day, 5, 9) % 7) * 10000; G.money += n; sfxCash(); floatText(P.x, P.y, '+' + fmtMoney(n), '#ffd34d'); toast('Rương cổ: ' + fmtMoney(n), 3); clHeal(0.3); }
  else { CV.gem[a.i] = false; CV.gems = (CV.gems || 0) + 1; G.money += 15000; sfxCash(); floatText(P.x, P.y, '💎 +15.000₫', '#7fe0ff'); tone(1200, 0.4, 0.15, 'sine'); if (CV.gem.every(q => !q)) { G.money += 80000; toast('Đào hết pha lê hôm nay · thưởng thêm 80.000₫', 4); xpGain(40, 'đào pha lê'); } }
  CLP.act = 'serve'; CLP.actT = 0.8; return true;
}

/* ---------- drawing ---------- */
// night light while the player is inside (3d-view.js updateLighting)
function cvLight(di) { if (!CV.k || di.zm) return di; const k = CV.k; return { dark: Math.max(di.dark, lerp(di.dark, 0.5, k)), amb: mixRgb(di.amb, [6, 10, 30], k), h: k > 0.5 && di.h > 5 && di.h < 20 ? 22 : di.h, dusk: di.dusk ? di.dusk * (1 - k) : 0 }; }
function drawHangDong() {
  if (!IM.cvIn || !CV.g) return; const d2 = dist2(cam.x, cam.y, CV_C[0], CV_C[1]); if (d2 > 1500 * 1500) return; const near = CV.in || dist2(cam.x, cam.y, 8350, 7400) < 420 * 420;
  for (const x of [8322, 8378]) { const f = 0.9 + Math.sin(G.t * 11 + x) * 0.12; instPush(IM.cvFire, x, 19, 7448, G.t, 0, 0, f, 1, 1, 1, 1); } if (!near) return;
  const E = 0.96; instPush(IM.cvIn, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, E); instPush(IM.cvTh, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, E);
  const day = 1 - clamp(dayInfo().dark / 0.7, 0, 1), see = (x, y, r) => inView(x, y, r);
  for (const l of CV.lamps) { if (!see(l[0], l[1], 60)) continue; const f = cvIn(l[0], l[1]) ? cvFl(l[0], l[1]) : 2; if (cvTorch(l)) { const fl = 0.9 + Math.sin(G.t * 11 + l[0]) * 0.1 + Math.sin(G.t * 17 + l[1]) * 0.07; instPush(IM.cvFire, l[0], f + 20, l[1], G.t * 2, 0, 0, fl, 1, 1, 1, 1); qPush(QB.decA, l[0], f + 0.9, l[1], 0, 80 * fl, 80 * fl, ...atCell(AT.pool), 1, 0.55, 0.22, 0.34); qPush(QB.billA, l[0], f + 21, l[1], 16 * fl, ...atCell(AT.soft), 0, 1, 1, 0.5, 0.18, 0.5); }
    else if (l[2] < 40) { const c = l[4], x = l[0], y = l[1]; for (let k = 0; k < 4; k++) instPush(IM.cvCry, x + Math.cos(k * 1.9) * k * 6, cvFl(x, y) - 0.5, y + Math.sin(k * 1.9) * k * 6, k * 1.3, 0, 0, 1.5 - k * 0.22, 0.25 + c[0] * 0.75, 0.25 + c[1] * 0.75, 0.25 + c[2] * 0.7, 0.75); qPush(QB.decA, x, cvFl(x, y) + 0.9, y, 0, 90, 90, ...atCell(AT.pool), c[0], c[1], c[2], 0.3 + Math.sin(G.t + x) * 0.05); } }
  // the light well: a bright eye of sky, the shaft, the pool on the floor
  { const [x, y] = CV_SKY, c = day > 0.3 ? [0.75, 0.88, 1] : [0.3, 0.38, 0.6], a = 0.2 + day * 0.75; qPush(QB.decA, x, CV_F + 1, y, 0, 120, 120, ...atCell(AT.pool), ...c, 0.75 * a); for (let k = 0; k < 9; k++) qPush(QB.billA, x + k * 0.6, CV_F + 14 + k * 22, y, 40 - k * 1.2, ...atCell(AT.soft), 0, 1, ...c, 0.085 * a); }
  instPush(IM.cvWat, 0, Math.sin(G.t * 1.3) * 0.22, 0, 0, 0, 0, 1, 1, 1, 1, 0.5); for (let k = 0; k < 16; k++) { const t = (G.t * 0.05 + k / 16) % 1 * (CV_RIV.length - 1), i = Math.floor(t), u = t - i, A = CV_RIV[i], B = CV_RIV[Math.min(i + 1, CV_RIV.length - 1)]; qPush(QB.decA, lerp(A[0], B[0], u) + Math.sin(k * 5) * 14, 6.6, lerp(A[1], B[1], u) + Math.cos(k * 7) * 14, k, 26, 9, ...atCell(AT.soft), 0.3, 0.8, 0.85, 0.22); }
  for (const s of CV_STONE) instPush(IM.cvStone, s[0], 5.6, s[1], s[0], 0, 0, 1, 0.42, 0.44, 0.42, 0.35);
  // spirits, gems, chest lid, seal
  ruInit(); CV_ST.forEach((q, i) => { if (!see(q[3], q[4], 30)) return; const f = cvFl(q[3], q[4]) + 10.4, on = CV.open || CV.seq.includes(i), a = -Math.PI / 2 + (on ? 0 : 0.6), c = on ? [1.5, 1.2, 0.5] : [0.75, 0.72, 0.62], e = on ? 0.6 : 0.3; if (q[0] === 'long') instPush(IM.rgH, q[3], f + 6, q[4], a, 0.1, 0, 0.62, ...c, e); else if (q[0] === 'lan' || q[0] === 'phung') ruDrawBeast({ k: q[0] === 'lan' ? 'lan' : 'ga9', id: i, x: q[3], y: q[4], z: f, a, s: q[0] === 'lan' ? 0.62 : 0.8, v: 0, ph: 0 }, c, e); if (on) qPush(QB.billA, q[3], f + 8, q[4], 26, ...atCell(AT.soft), 0, 1, 1, 0.75, 0.25, 0.4); });
  CV_GEM.forEach((q, k) => { if (CV.gem[k] && see(q[0], q[1], 20)) { const c = [[0.3, 0.95, 1], [1, 0.45, 0.9], [0.5, 1, 0.5]][k % 3]; instPush(IM.cvCry, q[0], cvFl(q[0], q[1]) - 0.4, q[1], k, 0, 0, 0.9, ...c, 0.9); qPush(QB.billA, q[0], cvFl(q[0], q[1]) + 6, q[1], 15 + Math.sin(G.t * 2 + k) * 3, ...atCell(AT.soft), 0, 1, ...c, 0.4); } });
  if (!CV.chest) qPush(QB.billA, CV_CHEST[0], cvFl(...CV_CHEST) + 6, CV_CHEST[1], 18, ...atCell(AT.star), G.t * 0.5, 1, 1, 0.8, 0.3, 0.4 + Math.sin(G.t * 3) * 0.15);
  if (CV.open && !CV.tk) { const f = CV_F + 5 + 9.4; instPush(IM.cvSeal, CV_ALT[0], f + Math.sin(G.t * 2) * 0.4, CV_ALT[1] - 2, G.t, 0, 0, 1, 1, 1, 1, 0.8); qPush(QB.billA, CV_ALT[0], f + 3, CV_ALT[1] - 2, 34, ...atCell(AT.soft), 0, 1, 1, 0.8, 0.3, 0.7); }
  // traps
  for (const q of CV.drop) { const f = cvFl(q.x, q.y); if (q.st < 2) instPush(IM.cvSpike, q.x + (q.st ? Math.sin(G.t * 60) * 0.5 : 0), f + 52, q.y, q.x, 0, 0, 1, 0.5, 0.42, 0.34, 0.4); else if (q.st === 2) instPush(IM.cvSpike, q.x, f + q.h, q.y, q.x, 0, 0, 1, 0.5, 0.42, 0.34, 0.4); if (q.st === 1 || q.st === 2) qPush(QB.decN, q.x, f + 0.9, q.y, 0, 18, 18, ...atCell(AT.shadow), 0, 0, 0, 0.7); }
  for (const q of CV.dart) { const f = cvFl(q.x, q.y); instPush(IM.cvPlate, q.x, f - (q.st ? 0.7 : 0.2), q.y, 0.35, 0, 0, 1, 0.62, 0.56, 0.44, 0.5); if (q.st === 2 && q.t < 0.35) for (let k = -1; k <= 1; k++) instPush(IM.cvArrow, q.x + k * 5, f + 9 + k * 2, q.y - 34 + q.t * 200, Math.PI / 2, 0, 0, 1, 1, 1, 1, 0.3); }
  CV_LOG.forEach((q, k) => { const w = cvSwing(k) * 0.55; instPush(IM.cvLog, q[0], cvFl(q[0], q[1]) + 53, q[1], Math.atan2(0.61, -0.79), w, 0, 1, 0.8, 0.8, 0.8, 0.25); });
  if (!CV.tk) for (const q of CV_DOOR) instPush(IM.cvDoor, q[0], cvFl(q[0], q[1]) - 1, q[1], 1.35, 0, 0, 1, 0.55, 0.5, 0.42, 0.4);
  const B = CV.run; if (B && B.t > 0.6) instPush(IM.cvBall, B.x, cvFl(B.x, B.y) + 16.5, B.y, B.a, -B.r, 0, 1, 1, 1, 1, 0.3);
  // bats: hanging in circles, then out over the head
  for (let k = 0; k < (LOWEND ? 9 : 18); k++) { const T = CV.batT ? CV.t - CV.batT : 0, out = clamp((T - k * 0.12) / 4, 0, 1), a = G.t * (1.3 + (k % 5) * 0.2) + k * 2.1, R = 30 + (k % 6) * 8, x = lerp(8890 + Math.cos(a) * R, 8690 - k * 8, out), y = lerp(7910 + Math.sin(a) * R * 0.8, 7850 + Math.sin(k + G.t * 6) * 14, out), z = CV_F + lerp(48 + (k % 4) * 7, 27 + (k % 5) * 3, out), h = out > 0 && out < 1 ? Math.PI + 0.2 : a + Math.PI / 2, f = Math.sin(G.t * 19 + k) * 0.75; if (out >= 1 || !see(x, y, 10)) continue; instPush(IM.cvBat, x, z, y, h, 0, 0, 1, 1, 1, 1, 0.1); for (const s of [0, 1]) instPush(IM.cvWing, x, z, y, h + s * Math.PI, 0, s ? -f : -f, 1, 1, 1, 1, 0.12); }
  // the torch in the player's hand
  if (CV.in && P.active) { const hx = P.x + Math.cos(P.a) * 3.4 - Math.sin(P.a) * 3.3, hy = P.y + Math.sin(P.a) * 3.4 + Math.cos(P.a) * 3.3, z = P.ez + P.z, f = 1 + Math.sin(G.t * 13) * 0.08; instPush(IM.cvTor, hx, z + 8.6, hy, P.a, 0, 0, 1, 1, 1, 1, 0.5); instPush(IM.cvFire, hx, z + 14.4, hy, G.t * 3, 0, 0, 0.3 * f, 1, 1, 1, 1); qPush(QB.billA, hx, z + 15, hy, 9 * f, ...atCell(AT.soft), 0, 1, 1, 0.55, 0.2, 0.6); qPush(QB.decA, P.x, z + 0.95, P.y, 0, 130 * f, 130 * f, ...atCell(AT.pool), 1, 0.62, 0.3, 0.42); }
}

/* ---------- map, saving ---------- */
function cvMap(c, pos, S0, u, mini, mapHit) { if (!CV.on) return; const [x, y] = pos(8350, 7430); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, (mini ? 0.62 : 0.95) * u, '🐢', 'rgba(52,92,84,0.95)'); if (mapHit) mapHit(x, y, 12 * u, 'HANG THẦN KIM QUY · thạch nhũ, sông ngầm, đền cổ, kho báu'); }
function cvPaint(m) { if (!CV.on) return; for (const [k, c] of [[1, '#7d7a6c'], [0.72, '#6f7a55'], [0.42, '#8d8a7a']]) { m.fillStyle = c; m.beginPath(); for (let a = 0; a < TAU; a += 0.1) { const q = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7 + 2); m.lineTo(CV_C[0] + Math.cos(a) * 640 * q * k, CV_C[1] + Math.sin(a) * 590 * q * k); } m.fill(); } m.fillStyle = '#1c1a18'; m.beginPath(); m.arc(8350, 7440, 30, 0, TAU); m.fill(); }
const cvSaveData = () => ({ s: CV.seen, f: CV.found, g: CV.gems || 0 });
function cvRestore(s) { const n = q => Number.isFinite(+q) ? Math.max(0, +q | 0) : 0; CV.seen = s ? Math.min(1, n(s.s)) : 0; CV.found = s ? n(s.f) : 0; CV.gems = s ? n(s.g) : 0; CV.run = null; CV.day = -1; CV.in = false; CV.k = 0; CV.batT = 0; }
