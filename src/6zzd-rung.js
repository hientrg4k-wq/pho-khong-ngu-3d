/* ============ RỪNG NGUYÊN SINH: the primeval forest ============
   (người dùng yêu cầu: địa hình rìa ngoài sai nhiều, làm một khu rừng nguyên thuỷ thật rộng, có động vật và
   sinh vật thần thoại, trùm lên núi zombie) It covers every range round Gia Lâm, from the northern shore to the
   peninsula; the zombie nest (NEST) lies deep inside it. The ground (rungH, RUNG_SPOTS, RUNG_TR) is in
   1b-land.js: rolling hills one can walk and ride, flat clearings, trails.
   RU.T: every tree, found once at load, in 400-unit buckets; the near ones are drawn whole (trunk, leaf cards),
   the far ones as plain crowns, all instanced. RU.A: the animals round the player. RU.M: the eight creatures of
   Vietnamese legend, each with its own place. SỔ TAY RỪNG: what the player has seen (RU.seen, save key ru). */
const RU = { T: [], B: new Map(), BS: 400, A: [], M: [], seen: {}, bless: {}, on: true, t: 0, leaf: [], sayT: 0, k: 0, done: false, fast: 0, near: LOWEND ? 460 : 820 };
const RU_SP = {
  huou: { n: 'HƯƠU SAO', d: 260 }, voi: { n: 'VOI RỪNG', d: 330 }, ho: { n: 'HỔ', d: 260 }, lon: { n: 'LỢN RỪNG', d: 230 }, bo: { n: 'BÒ TÓT', d: 280 }, co: { n: 'CÒ TRẮNG', d: 360 },
  rong: { n: 'RỒNG', d: 1100, m: 1 }, phuong: { n: 'PHƯỢNG HOÀNG', d: 700, m: 1 }, lan: { n: 'KỲ LÂN', d: 280, m: 1 }, rua: { n: 'RÙA VÀNG', d: 300, m: 1 }, cao: { n: 'CÁO CHÍN ĐUÔI', d: 240, m: 1 },
  voi9: { n: 'VOI CHÍN NGÀ', d: 340, m: 1 }, ga9: { n: 'GÀ CHÍN CỰA', d: 230, m: 1 }, ngua9: { n: 'NGỰA CHÍN HỒNG MAO', d: 300, m: 1 },
};
const RU_N = Object.keys(RU_SP).length;
/* ---------- where things grow ---------- */
// is this the forest? (hills of the west, off the roads, the beaches, the nest and the base)
function ruIn(x, y) {
  if (!ISLAND) return false; const L = inLandBox(x, y), i = Math.round((x - WG.ox) / WG.s), j = Math.round((y - WG.oy) / WG.s); if (i < 1 || j < 1 || i >= WG.nx - 1 || j >= WG.ny - 1) return false;
  if (!L && (WG.d[i + j * WG.nx] > -170 || inContent(x, y))) return false;
  if (lmDist(x, y) < RW + GAME_CONFIG.links.shoulder || tienRoadD(x, y) < TIEN.hw + 46) return false;   // the avenue to the immortals' land
  if (x > -640) return WG.m[i + j * WG.nx] > 14;   // the other wild ranges: trees only
  return (L ? hillsRaw(x, y) : landHeight(x, y)) > 5 || !L && x < -3000 || RUNG_SPOTS.some(s => dist2(x, y, s.x, s.y) < (s.r + 40) ** 2);
}
const ruWild = (x, y) => x < -640 && ruIn(x, y);   // the primeval forest itself (animals, undergrowth, the banner)
const ruTrail = (x, y, m) => RUNG_TR.some(L => { for (let k = 0; k + 1 < L.length; k++) if (segDist(x, y, L[k][0], L[k][1], L[k + 1][0], L[k + 1][1]) < m) return true; return false; });
function segDist(x, y, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }
if (ISLAND) (() => {
  const S = 66, st = s => s && !s.hill;
  for (let gx = Math.floor(ISLE.x0 / S); gx < ISLE.x1 / S; gx++) for (let gy = Math.floor(ISLE.y0 / S); gy < ISLE.y1 / S; gy++) {
    const h = hash3(gx, gy, 611), x = (gx + 0.15 + (h % 997) / 997 * 0.7) * S, y = (gy + 0.15 + ((h >>> 10) % 991) / 991 * 0.7) * S; if (!ruIn(x, y)) continue;
    const L = inLandBox(x, y); if (L && roadDist(x, y) < 40 || ringDist(x, y) < HWY + 26 || nestDist(x, y) < 8 || inRect(BASE, x, y, 50) || L && townIn(x, y, 40)) continue;
    if (RUNG_SPOTS.some(s => dist2(x, y, s.x, s.y) < s.c * s.c) || ruTrail(x, y, 17)) continue;
    const z = groundZ(x, y), sl = Math.hypot(_gnd.gx, _gnd.gy); if (sl > (x > -640 ? 1.9 : nestDist(x, y) < 330 ? 1.5 : 1.05) || z < 0) continue; const wood = vnoise(x / 620, y / 620, 612); if ((wood < 0.2 || x > -640 && wood < 0.36) && h % 3) continue; if (x > -1200 && DEO.near(x, y) < DEO.w + 34) continue;
    if (st(solidAt(x, y)) || circAt(x, y, 14) || typeof elevProbe === 'function' && elevProbe(x, y, 0, 24).near) continue;
    const r = (h >>> 20) % 100, k = z > (x > -640 ? 60 : 300) && r < 75 ? 4 : r < 8 ? 0 : r < 40 ? 1 : r < 66 ? 2 : r < 80 ? 3 : r < 90 ? 5 : 4, s = [1.05, 0.95, 0.9, 0.8, 0.95, 0.85][k] * (0.78 + ((h >>> 5) % 100) / 210);
    const T = { x, y, z: z - 2.5, k, s, a: h % 628 / 100, c: 0.8 + ((h >>> 13) % 100) / 260 }; RU.T.push(T); addCirc(x, y, [9, 4.5, 4, 2.2, 3, 5][k] * s, 'tree');
    const key = Math.floor(x / RU.BS) * 1000 + Math.floor(y / RU.BS); let B = RU.B.get(key); if (!B) RU.B.set(key, B = []); B.push(T);
  }
  for (const s of RUNG_SPOTS) { LAND_LABELS.push({ x: s.x, y: s.y - s.r * 0.6, t: s.t }); if (s.k === 'cay') addCirc(s.x, s.y, 30, 'tree'); if (s.k === 'ho') addCirc(s.x, s.y, s.c * 0.84, 'water'); if (s.k === 'den') for (const [dx, dy, r] of RU_PIL) addCirc(s.x + dx, s.y + dy, r, 'post'); }
  LAND_LABELS.push({ x: -5400, y: -1100, t: 'RỪNG NGUYÊN SINH', town: true }, { x: -5300, y: 6700, t: 'RỪNG NGUYÊN SINH', town: true });
})();
/* ---------- shapes ---------- */
// a smooth tube along a path of [x, y, z, ry, rz]: bodies, limbs, trunks, roots, horns. col(f along, a round, ring) -> colour
function ruTube(g, P, n, col, sub) {
  P = P.map(p => [p[0], p[1], p[2], p[3], p[4] === undefined ? p[3] : p[4]]);
  if (sub > 1) { const Q = []; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < sub; k++) { const t = k / sub, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; Q.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } Q.push(P[P.length - 1]); P = Q; }
  const N = P.length, base = g.vc; g.grow(N * (n + 1), N * n * 6 + n * 6);
  let sx = 0, sy = 0, sz = 0;
  for (let i = 0; i < N; i++) {
    const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    // side: level at the start, then carried along the path (no twist where a trunk stands straight up); up: square to both
    if (!i) { const l = Math.hypot(tx, tz); if (l < 0.05) sz = 1; else { sx = -tz / l; sz = tx / l; } }
    const q0 = sx * tx + sy * ty + sz * tz; sx -= q0 * tx; sy -= q0 * ty; sz -= q0 * tz; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl; const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx;
    const ry = Math.max(0.02, p[3]), rz = Math.max(0.02, p[4] === undefined ? p[3] : p[4]), dr = ((a[3] - b[3]) / (tl || 1)) * 0.7;
    for (let k = 0; k <= n; k++) { const t = k / n * TAU, c = Math.cos(t), s = Math.sin(t), nx = c / rz * sx + s / ry * ux, ny = c / rz * sy + s / ry * uy, nz = c / rz * sz + s / ry * uz, nl = Math.hypot(nx, ny, nz) || 1, w = [nx / nl + tx * dr, ny / nl + ty * dr, nz / nl + tz * dr], wl = Math.hypot(...w) || 1, X = p[0] + sx * c * rz + ux * s * ry, Y = p[1] + sy * c * rz + uy * s * ry, Z = p[2] + sz * c * rz + uz * s * ry; g.v(X, Y, Z, [w[0] / wl, w[1] / wl, w[2] / wl], typeof col === 'function' ? col(i / (N - 1), t, X, Y, Z) : col); }
  }
  const q = (a, b, c) => { const A = a * 3, B = b * 3, C = c * 3, p = g.P, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2], d = (uy * vz - uz * vy) * g.N[a * 4] + (uz * vx - ux * vz) * g.N[a * 4 + 1] + (ux * vy - uy * vx) * g.N[a * 4 + 2]; g.I[g.ic++] = a; g.I[g.ic++] = d >= 0 ? b : c; g.I[g.ic++] = d >= 0 ? c : b; };
  for (let i = 0; i + 1 < N; i++) for (let k = 0; k < n; k++) { const a = base + i * (n + 1) + k, b = a + 1, c = a + n + 1, d = c + 1; q(a, b, c); q(b, d, c); }
}
const ruC = (h, k) => { const c = rgb01(h); return k ? [c[0] * k, c[1] * k, c[2] * k] : c; }, ruMix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ruH = (a, b, c) => (hash3(a | 0, b | 0, c | 0) % 1000) / 1000;
// a flat thin leaf or feather of both faces: from p to q, w wide
function ruBlade(g, p, q, w, side, col, col2) { const m = [(p[0] + q[0]) / 2 + side[0] * w, (p[1] + q[1]) / 2 + side[1] * w, (p[2] + q[2]) / 2 + side[2] * w], o = [(p[0] + q[0]) / 2 - side[0] * w, (p[1] + q[1]) / 2 - side[1] * w, (p[2] + q[2]) / 2 - side[2] * w], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], n = [uy * side[2] - uz * side[1], uz * side[0] - ux * side[2], ux * side[1] - uy * side[0]], l = Math.hypot(...n) || 1; for (const s of [1, -1]) { const N = n.map(v => v / l * s); g.quad(p, m, q, o, N, s > 0 ? col : col2 || col); } }
/* the forest's plants: each a trunk mesh and a cloud of leaf cards; the same tree far off as a few plain crowns */
const RU_TREE = [
  { h: 150, tr: 8, cr: [[0, 150, 0, 40], [34, 128, 10, 30], [-30, 132, 18, 31], [6, 124, -36, 30], [-14, 112, -30, 22]], root: 1, vine: 1, c: '#3f6b2c', tile: 'broad', bark: '#5b4a38' },
  { h: 98, tr: 3.6, cr: [[0, 98, 0, 27], [16, 82, 9, 19], [-15, 80, -8, 19]], root: 0.5, c: '#4a7a30', tile: 'heart', bark: '#6a5842' },
  { h: 66, tr: 3.1, cr: [[0, 64, 0, 25], [14, 54, -10, 17], [-13, 52, 12, 18]], c: '#567f33', tile: 'broad', bark: '#594a3a' },
  { h: 34, tr: 1.6, fern: 13, c: '#4f8a36', tile: 'palm', bark: '#4a3a2a' },
  { h: 100, tr: 2.6, fir: 1, c: '#335f2f', tile: 'fir', bark: '#54412f' },
  { h: 72, tr: 0.75, bamboo: 9, c: '#7c9c3f', tile: 'bush', bark: '#8ba24a' },
];
function ruCards(g, cx, cy, cz, r, c, seed, tile, n) {
  const nf = (X, Y, Z) => { const a = (X - cx) / r, b = (Y - cy) / r + 0.3, d = (Z - cz) / r, l = Math.hypot(a, b, d) || 1; return [a / l, b / l, d / l]; };
  for (let i = 0; i < n; i++) {
    const h = 1 - (i + 0.5) / n * 1.75, a = i * 2.39996 + seed, q = Math.sqrt(Math.max(0, 1 - h * h)), d = 0.68 + leafRnd(seed, i, 1) * 0.3, dx = Math.cos(a) * q, dz = Math.sin(a) * q, x = cx + dx * r * d, y = cy + h * r * 0.72 * d, z = cz + dz * r * d;
    let nx = dx + leafRnd(seed, i, 2) - 0.5, ny = h * 0.8 + 0.4, nz = dz + leafRnd(seed, i, 4) - 0.5; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; let ux = nz, uz = -nx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const s = r * (0.52 + leafRnd(seed, i, 5) * 0.2), t = 0.84 + leafRnd(seed, i, 6) * 0.3, vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux;
    leafCard(g, x, y, z, ux * s, 0, uz * s, vx * s, vy * s, vz * s, tile, hash3(seed, i, 7) & 3, nf, (X, Y) => { const k = t * (0.5 + 0.55 * clamp(0.5 + (Y - cy) / (r * 1.5), 0, 1)); return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; }, clamp(y / 160, 0.1, 0.7));
  }
}
function ruInit() {
  if (IM.ruT0) return;
  RU_TREE.forEach((K, k) => {
    const g = new Geo(), L = LEAF.on ? new Geo(true) : null, f = new Geo(), bark = ruC(K.bark), moss = ruC('#4d5c31'), c0 = ruC(K.c), lc = leafCol(c0, 1.18), dark = mul3(leafCol(c0), LEAF.on ? 0.58 : 0.9), far = mul3(leafCol(c0), 0.86);
    const bk = (t, a, X, Y) => { const v = 0.8 + 0.3 * ruH(X * 3, Y * 0.7, 5), m = clamp(0.75 - Y / 46, 0, 0.75) * (Math.cos(a) > -0.3 ? 1 : 0.3); return ruMix(bark, moss, m).map(q => q * v); };
    if (K.cr) {
      const H = K.h; ruTube(g, [[0, -6, 0, K.tr * 1.7], [0.3, 5, 0, K.tr * 1.15], [0.8, H * 0.35, 0.5, K.tr * 0.9], [-0.6, H * 0.7, 0, K.tr * 0.68], [0, H * 0.98, 0, K.tr * 0.3]], k ? 7 : 10, bk, 2);
      ruTube(f, [[0, -6, 0, K.tr * 1.3], [0, H * 0.8, 0, K.tr * 0.6]], 4, bark);
      if (K.root) for (let i = 0, n = k ? 4 : 7; i < n; i++) { const a = i / n * TAU + 0.3, l = K.tr * (2.6 + ruH(i, k, 3) * 1.4) * (k ? 0.8 : 1), c = Math.cos(a), s = Math.sin(a); ruTube(g, [[c * K.tr * 0.4, K.tr * 3.4, s * K.tr * 0.4, K.tr * 0.5, 0.8], [c * l * 0.45, K.tr * 1.15, s * l * 0.45, K.tr * 0.75, 0.9], [c * l, -1.4, s * l, 1.5, 0.8], [c * l * 1.2, -6, s * l * 1.2, 1, 0.6]], 6, bk, 2); }
      K.cr.forEach(([x, y, z, r], i) => { if (i) ruTube(g, [[x * 0.1, y - r * 1.7, z * 0.1, K.tr * 0.42], [x * 0.55, y - r * 0.8, z * 0.55, K.tr * 0.3], [x, y, z, K.tr * 0.12]], 5, bk); crown(g, x, y, z, r * (L ? 0.7 : 1), 0.74, dark, k * 9 + i, 1, null); crown(f, x, y, z, r * 1.08, 0.78, mul3(far, 0.86 + (i % 3) * 0.13), k * 9 + i, LOWEND ? 0 : 1, null); if (L) ruCards(L, x, y, z, r, lc, k * 31 + i * 7 + 3, K.tile, k ? 17 : 20); });
      if (K.vine) for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 16 + (i % 3) * 9, x = Math.cos(a) * R, z = Math.sin(a) * R, y0 = 116, y1 = 20 + ruH(i, 4, 8) * 62; ruTube(g, [[x, y0, z, 0.45], [x * 1.05, (y0 + y1) / 2, z * 1.05 + 2, 0.4], [x * 1.02, y1, z, 0.25]], 4, ruC('#46602b')); }
    } else if (K.fern) {
      ruTube(g, [[0, -4, 0, K.tr * 1.4], [0.8, K.h * 0.5, 0, K.tr], [0, K.h, 0, K.tr * 0.9]], 6, bk, 2); for (let i = 0; i < K.fern; i++) { const a = i / K.fern * TAU + (i % 2) * 0.2; if (L) palmFrond(L, [0, K.h, 0], a, 25 + (i % 3) * 5, i, lc); else ruBlade(g, [0, K.h, 0], [Math.cos(a) * 24, K.h - 7 - (i % 3) * 3, Math.sin(a) * 24], 3.4, [-Math.sin(a), 0, Math.cos(a)], c0); }
      ruTube(f, [[0, -4, 0, K.tr], [0, K.h, 0, K.tr]], 4, bark); crown(f, 0, K.h - 1, 0, 21, 0.4, far, 5, LOWEND ? 0 : 1, null);
    } else if (K.fir) {
      ruTube(g, [[0, -4, 0, K.tr * 1.2], [0, K.h * 0.5, 0, K.tr * 0.7], [0, K.h * 0.95, 0, 0.3]], 7, bk); g.cone(0, 0, K.h * 0.2, K.h * 0.95, 8, 7, dark); f.cone(0, 0, K.h * 0.12, K.h * 0.6, 22, 6, far); f.cone(0, 0, K.h * 0.45, K.h, 14, 6, far); ruTube(f, [[0, -4, 0, 3], [0, 14, 0, 2.4]], 4, bark);
      for (let w = 0; w < 9; w++) { const q = w / 8, yy = K.h * (0.15 + q * 0.74), R = 25 * (1.1 - q * 0.88), m = 6; for (let i = 0; i < m; i++) { const a = i / m * TAU + w * 0.7, c = Math.cos(a), s = Math.sin(a), l = R * (0.85 + ruH(w, i, 2) * 0.3), dr = l * (0.42 - q * 0.5), wd = l * 0.5; if (L) leafCard(L, c * l * 0.5, yy - dr * 0.5, s * l * 0.5, -s * wd, 0, c * wd, c * l * 0.5, -dr * 0.5, s * l * 0.5, 'fir', 0, () => [c * 0.5, 0.8, s * 0.5], (X, Y, Z, j) => mul3(lc, (0.8 + ruH(w, i, 9) * 0.3) * (j > 1 ? 1.1 : 0.55)), j => j > 1 ? 0.3 + q * 0.3 : q * 0.2); else ruBlade(g, [0, yy, 0], [c * l, yy - dr, s * l], wd * 0.5, [-s, 0, c], c0); } }
    } else {
      for (let i = 0; i < K.bamboo; i++) { const a = i * 2.4, r = 2 + (i % 4) * 2.6, x = Math.cos(a) * r, z = Math.sin(a) * r, H = K.h * (0.7 + ruH(i, 3, 3) * 0.4), ox = Math.cos(a) * H * 0.2, oz = Math.sin(a) * H * 0.2; ruTube(g, [[x, -4, z, K.tr], [x + ox * 0.15, H * 0.45, z + oz * 0.15, K.tr * 0.9], [x + ox * 0.6, H * 0.82, z + oz * 0.6, K.tr * 0.6], [x + ox * 1.4, H, z + oz * 1.4, 0.12]], 5, (t, b, X, Y) => mul3(bark, Math.abs(Y % 7) < 0.8 ? 0.6 : 0.95), 2); if (L) for (let q = 0; q < 3; q++) ruCards(L, x + ox * (0.5 + q * 0.42), H * (0.68 + q * 0.14), z + oz * (0.5 + q * 0.42), 9, lc, i * 5 + q, 'bush', 5); else crown(g, x + ox, H * 0.86, z + oz, 9, 0.7, c0, i, 0, null); }
      crown(f, 0, K.h * 0.72, 0, 21, 1.15, far, 3, LOWEND ? 0 : 1, null); ruTube(f, [[0, -4, 0, 5], [0, K.h * 0.5, 0, 6]], 5, mul3(bark, 0.7));
    }
    IM['ruT' + k] = glInst(g, LOWEND ? 160 : 420); IM['ruF' + k] = glInst(f, 1600); RU.leaf[k] = L ? glInst(L, LOWEND ? 160 : 420) : null;
  });
  // undergrowth: ferns, a mossy boulder, a fallen trunk, glowing mushrooms, wild flowers
  const mk = (n, f, max) => { const g = new Geo(); f(g); IM[n] = glInst(g, max); };
  { const L = LEAF.on ? new Geo(true) : null; if (L) { for (let i = 0; i < 8; i++) palmFrond(L, [0, 1.4, 0], i / 8 * TAU, 7.6 + i % 3, i, leafCol(ruC('#5b9440'), 1.2)); RU.fern = glInst(L, 700); const B = new Geo(true); ruCards(B, 0, 4.4, 0, 6.4, leafCol(ruC('#4d7a34'), 1.1), 77, 'bush', 9); ruCards(B, 4.6, 3, 2, 4.6, leafCol(ruC('#557f36'), 1.1), 78, 'broad', 6); RU.bush = glInst(B, 400); } }
  mk('ruRock', g => { crown(g, 0, 2, 0, 7, 0.75, ruC('#77766c'), 4, 1, null); crown(g, 1, 4.6, 0.6, 5.6, 0.62, ruC('#55683a'), 6, 1, null); }, 200);
  mk('ruLog', g => { const b = ruC('#54442f'), m = ruC('#4e6a30'); ruTube(g, [[-22, 2.4, 0, 0.3], [-21.6, 2.5, 0, 3], [0, 3, 1, 3.3], [20, 2.4, 0, 2.6], [21, 2.4, 0, 0.3]], 9, (t, a, X, Y) => Y > 4 ? mul3(m, 0.8 + ruH(X, 1, 2) * 0.4) : mul3(b, 0.7 + ruH(X * 2, Y, 2) * 0.4), 3); for (const [x, s] of [[-9, 1], [6, -1]]) ruTube(g, [[x, 4, 0, 1], [x + 4, 9, s * 5, 0.5]], 5, b); }, 90);
  mk('ruMush', g => { for (const [x, z, s] of [[0, 0, 1], [2.6, 1, 0.7], [-1.6, 2.2, 0.55], [1, -2.4, 0.45]]) { ruTube(g, [[x, 0, z, 0.42 * s], [x, 3 * s, z, 0.34 * s]], 6, ruC('#dfe9d8')); ruTube(g, [[x, 2.6 * s, z, 1.9 * s], [x, 3.4 * s, z, 1.6 * s], [x, 4 * s, z, 0.7 * s], [x, 4.2 * s, z, 0.05]], 9, ruC('#6fe3d0')); } }, 160);
  mk('ruFlow', g => { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 1 + i * 0.7, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 2.6 + i % 3; ruTube(g, [[x, 0, z, 0.1], [x, h, z, 0.08]], 3, ruC('#4f7d35')); for (let q = 0; q < 5; q++) { const b = q / 5 * TAU; ruBlade(g, [x, h, z], [x + Math.cos(b) * 1.1, h + 0.5, z + Math.sin(b) * 1.1], 0.4, [-Math.sin(b), 0, Math.cos(b)], [1, 1, 1]); } } }, 200);
  ruBeasts(mk);
}
/* ---------- the animals' bodies (x forward, y up, z right, feet at 0) ---------- */
const RU_K = {};   // kind -> { legs: [x, y, z, front], l1, l2, head: [x, y], tail }
function ruBeasts(mk) {
  const leg = (n, r, l1, l2, c, hoof, cH) => { mk(n + 'U', g => ruTube(g, [[0, 1, 0, r[0] * 0.8, r[0] * 0.6], [0, 0, 0, r[0], r[0] * 0.75], [0, -l1 * 0.6, 0, r[1], r[1] * 0.9], [0, -l1, 0, r[2], r[2]]], 8, c, 2), 60); mk(n + 'L', g => { ruTube(g, [[0, 0.3, 0, r[2]], [0, -l2 * 0.5, 0, r[3]], [0, -l2 + hoof, 0, r[3] * 1.05], [0.1, -l2 + hoof * 0.8, 0, r[3] * 1.35]], 7, c, 2); ruTube(g, [[0.15, -l2 + hoof, 0, r[3] * 1.3], [0.4, -l2, 0, r[3] * 1.6], [0.4, -l2 - 0.02, 0, 0.05]], 7, cH); }, 60); };
  const eye = (g, x, y, z, s, c) => { for (const k of [-1, 1]) ruTube(g, [[x, y, z * k, 0.02], [x, y, (z + s * 0.25) * k, s], [x, y, (z + s * 0.75) * k, s * 0.6], [x, y, (z + s) * k, 0.02]], 6, c || [0.03, 0.03, 0.04]); };
  const ears = (g, x, y, z, l, w, c, sp) => { for (const k of [-1, 1]) ruTube(g, [[x, y, z * k, w * 0.5, 0.25], [x - l * 0.2, y + l * 0.6, (z + l * (sp || 0.5)) * k, w, 0.25], [x - l * 0.3, y + l, (z + l * (sp || 0.5) * 1.6) * k, 0.05]], 6, c); };
  // HƯƠU SAO
  { const c = (t, a, X, Y, Z) => Math.sin(a) < -0.55 ? ruC('#e9dcc4') : ruH(X * 1.1, Math.round(a * 3), 4) > 0.78 && Y > 8 && X < 6 ? ruC('#f3e6cf') : ruC('#a9683a');
    mk('huouB', g => { ruTube(g, [[-8.2, 9.2, 0, 0.4], [-7.6, 9.4, 0, 2, 1.6], [-5.5, 9.5, 0, 2.6, 2.1], [-2, 9, 0, 2.5, 2.2], [2, 8.9, 0, 2.7, 2.2], [5, 9.4, 0, 2.7, 1.9], [7, 10.6, 0, 2, 1.4], [8.6, 12.6, 0, 1.5, 1.05], [9.6, 14.6, 0, 1.15, 0.9], [10.2, 15.8, 0, 0.9, 0.8]], 12, c, 3); ruTube(g, [[-8, 10, 0, 0.7, 0.5], [-9.3, 8.6, 0, 0.8, 0.5], [-9.8, 7.4, 0, 0.1]], 6, ruC('#efe4d2')); }, 24);
    mk('huouH', g => { const k = ruC('#9c5f35'); ruTube(g, [[-1, 0, 0, 0.7], [0.3, 0.4, 0, 1.35, 1.1], [1.8, 0.1, 0, 1.1, 0.95], [3.4, -0.5, 0, 0.75, 0.65], [4.4, -0.8, 0, 0.55, 0.55], [4.7, -0.85, 0, 0.1]], 10, (t) => t > 0.86 ? [0.08, 0.06, 0.05] : k, 2); eye(g, 1.5, 0.6, 0.82, 0.3); ears(g, -0.3, 1.1, 0.7, 1.9, 0.65, k, 0.8); const h = ruC('#c9ad84'); for (const s of [-1, 1]) { ruTube(g, [[0.2, 1.3, 0.5 * s, 0.34], [-0.8, 4, 1.8 * s, 0.28], [0, 7.4, 3 * s, 0.2], [1, 9, 2.7 * s, 0.04]], 6, h, 2); for (const [y, x] of [[3, 2.2], [5.6, 2.4]]) ruTube(g, [[-0.6, y, (1.4 + y * 0.15) * s, 0.2], [x, y + 2, (2 + y * 0.2) * s, 0.04]], 5, h); } }, 24);
    leg('huouF', [1.5, 0.8, 0.5, 0.36], 4.3, 4.5, ruC('#a0633a'), 0.8, [0.1, 0.08, 0.07]); leg('huouR', [2, 1, 0.52, 0.38], 4.4, 4.7, ruC('#a0633a'), 0.8, [0.1, 0.08, 0.07]); RU_K.huou = { f: 'huou', legs: [[5.2, 8.6, 1.25, 1], [-5.6, 9, 1.35, 0]], l1: [4.3, 4.4], head: [10.2, 15.8], sp: [16, 105], tail: 0 }; }
  // VOI, VOI CHÍN NGÀ
  for (const [n, sk, dk, nine] of [['voi', '#8a837b', '#756e67', 0], ['voi9', '#efe9dd', '#d9cfbb', 1]]) {
    const c = (t, a, X, Y, Z) => mul3(ruC(sk), 0.86 + 0.16 * ruH(X * 1.3, Y * 1.3 + Z, 6)), gold = ruC('#e2b23c');
    mk(n + 'B', g => { ruTube(g, [[-17.5, 15, 0, 0.6], [-16.6, 16, 0, 5.4, 4.6], [-12, 18, 0, 8.4, 7.4], [-4, 17.8, 0, 9.6, 8.6], [4, 18, 0, 9.4, 8.2], [10, 19.6, 0, 8, 6.6], [14, 21.6, 0, 6.5, 5.2], [16.6, 22.6, 0, 4.6, 4]], 16, c, 3); ruTube(g, [[-17, 19, 0, 0.7], [-18.6, 14, 0, 0.45], [-18.4, 8, 0, 0.3], [-18.4, 6.4, 0, 0.6], [-18.4, 5.6, 0, 0.05]], 6, ruC(dk)); if (nine) { ruTube(g, [[-7, 27.6, 0, 0.5, 5], [0, 27.9, 0, 0.7, 6.4], [6, 27.6, 0, 0.5, 5]], 12, ruC('#b3242b'), 2); for (const x of [-7, 0, 6]) ruTube(g, [[x, 18.2, 0, 10.1, 9.2], [x + 0.9, 18.2, 0, 10.1, 9.2]], 18, gold); } }, 12);
    mk(n + 'H', g => { ruTube(g, [[-3, 0, 0, 3.6], [0, 1.6, 0, 6, 5.2], [3.6, 1.8, 0, 5.8, 4.8], [6.6, 0, 0, 3.8, 3.2], [8, -2.4, 0, 2.4, 2.2]], 14, c, 3); eye(g, 5, 1, 3.7, 0.55); if (nine) ruTube(g, [[2, 7.2, 0, 0.3, 3.4], [6, 5.2, 0, 0.4, 3], [8, 2.4, 0, 0.3, 1.2]], 10, gold, 2);
      for (const s of [-1, 1]) for (let q = 0; q < 7; q++) { const a = -1.5 + q * 0.5, b = a + 0.5, p = (t, r) => [-2.4 + Math.cos(t) * -r * 0.42 - 1.2, 0.6 + Math.sin(t) * r, s * (4.6 + r * 0.42 + Math.cos(t) * r * 0.36)]; for (const f of [1, -1]) g.quad(p(a, 0.4), p(b, 0.4), p(b, 7.4), p(a, 7.4), [0.7 * f, 0, s * 0.7 * f], f > 0 ? ruC(nine ? '#eec9bb' : dk) : ruC(sk)); }
      const iv = ruC('#f3ead2'), T = nine ? [[-1, 0], [1, 0], [-1, 1], [1, 1], [-1, 2], [1, 2], [-1, 3], [1, 3], [0, 4]] : [[-1, 0], [1, 0]]; for (const [s, q] of T) ruTube(g, [[6.4, -2.4 - q * 0.2, s * (2.1 + q * 0.35), 0.7], [9.5, -6.2 + q * 1, s * (3 + q * 1.1), 0.6], [13.6 + q * 0.4, -6.4 + q * 1.9, s * (3 + q * 1.5), 0.42], [16.6, -3.6 + q * 2.4, s * (2.6 + q * 1.7), 0.05]], 7, iv, 3); }, 12);
    mk(n + 'T', g => ruTube(g, [[0, 0.6, 0, 1.9], [0, -2, 0, 1.75], [0, -4.4, 0, 1.45]], 9, (t, a, X, Y) => mul3(ruC(sk), Math.abs(Y * 2 % 2) < 0.7 ? 0.76 : 0.94), 4), 70);
    leg(n + 'F', [4, 3, 2.7, 2.7], 7.4, 7.6, c, 1.4, ruC(dk)); leg(n + 'R', [4.8, 3.2, 2.6, 2.6], 7.2, 7.4, c, 1.4, ruC(dk)); RU_K[n] = { f: n, legs: [[9, 14.8, 4.2, 1], [-11.6, 14.4, 4.4, 0]], l1: [7.4, 7.2], head: [16.4, 23], sp: nine ? [10, 40] : [11, 60], trunk: 1 };
  }
  // HỔ, KỲ LÂN (the same build: scales, a horn, a mane of flame)
  for (const n of ['ho', 'lan']) {
    const L = n === 'lan', or = ruC('#d8802c'), wh = ruC('#f3ead8'), bl = [0.07, 0.05, 0.05], jade = ruC('#2f9c86'), gold = ruC('#e6b93f');
    const c = (t, a, X, Y, Z) => { if (L) return Math.sin(a) < -0.6 ? gold : (Math.floor(X * 1.4) + Math.floor(a * 3.2)) % 2 ? jade : mul3(jade, 0.72); const s = Math.sin(a); if (s < -0.62) return wh; return Math.sin(X * 2.9 + Math.sin(a * 2 + X) * 0.9 + (s > 0 ? 0 : 0.6)) > 0.56 ? bl : ruMix(wh, or, clamp((s + 0.75) * 2, 0, 1)); };
    mk(n + 'B', g => { ruTube(g, [[-9.6, 7.8, 0, 0.3], [-8.9, 7.8, 0, 2, 1.7], [-6.4, 7.9, 0, 2.5, 2.1], [-1, 7.3, 0, 2.4, 2.1], [4, 7.6, 0, 2.8, 2.3], [7, 8.2, 0, 2.5, 2], [9, 9, 0, 2, 1.7], [10.2, 9.6, 0, 1.5, 1.4]], 18, c, 7); if (L) for (let q = 0; q < 9; q++) { const x = 6 - q * 1.7; ruBlade(g, [x, 10, 0], [x - 2.4, 12.6, 0], 0.7, [0.9, 0.4, 0], ruC('#ff8a2a'), ruC('#ffc94a')); } }, 14);
    mk(n + 'H', g => { ruTube(g, [[-1.2, 0, 0, 1.1], [0.4, 0.3, 0, 2, 2], [1.9, 0.1, 0, 1.75, 1.75], [3.2, -0.5, 0, 1.15, 1.2], [4.1, -0.7, 0, 0.85, 0.95], [4.4, -0.7, 0, 0.1]], 12, (t, a, X, Y, Z) => L ? (Math.sin(a) < -0.5 ? gold : jade) : t > 0.93 ? ruC('#c96f68') : Math.sin(a) < -0.35 || t > 0.78 ? wh : Math.sin(X * 5 + a * 2) > 0.6 ? bl : or, 3); eye(g, 2.6, 0.75, 1.05, 0.34, L ? [1, 0.75, 0.2] : ruC('#e0b32c')); ears(g, 0.1, 1.6, 1.2, 1.1, 0.7, L ? gold : or, 0.3);
      if (L) { ruTube(g, [[1.6, 1.6, 0, 0.45], [2.6, 4.4, 0, 0.3], [2.4, 7, 0, 0.03]], 7, gold, 2); for (let q = 0; q < 16; q++) { const a = -0.5 + q / 15 * 4.1, y = Math.sin(a), z = Math.cos(a); ruBlade(g, [-0.4, y * 1.4, z * 1.4], [-3.4 - (q % 3) * 0.7, y * 3.6 + 0.6, z * 3.4], 0.6, [0, -z, y], ruC(q % 2 ? '#ff7a22' : '#ffd04a')); } for (const s of [-1, 1]) ruTube(g, [[4, -0.4, 0.8 * s, 0.16], [6, 0.6, 2.4 * s, 0.1], [5.4, 2.6, 3.4 * s, 0.03]], 4, gold, 2); } }, 14);
    mk(n + 'T', g => ruTube(g, [[0.4, 0, 0, 0.5], [-1.4, 0, 0, 0.48], [-2.8, 0, 0, 0.44]], 7, (t, a, X) => L ? gold : X < -1.6 ? bl : or, 2), 80);
    leg(n + 'F', [1.9, 1.1, 0.85, 0.75], 3.5, 3.5, L ? jade : or, 0.7, L ? gold : wh); leg(n + 'R', [2.2, 1.2, 0.8, 0.72], 3.6, 3.6, L ? jade : or, 0.7, L ? gold : wh); RU_K[n] = { f: n, legs: [[5.6, 6.8, 1.35, 1], [-6.4, 7, 1.35, 0]], l1: [3.5, 3.6], head: [10.4, 10], sp: [13, 118], tail: [5, -9.2, 8.6] };
  }
  // LỢN RỪNG, BÒ TÓT
  { const c = (t, a, X, Y) => mul3(ruC('#4d3d31'), 0.75 + 0.45 * ruH(X * 4, a * 5, 3)); mk('lonB', g => { ruTube(g, [[-6.8, 5.4, 0, 0.3], [-6.2, 5.5, 0, 1.8, 1.4], [-3.6, 5.6, 0, 2.4, 1.9], [0, 5.5, 0, 2.6, 2.1], [3, 5.9, 0, 2.7, 2], [5.4, 5.7, 0, 2.1, 1.6], [6.6, 5.5, 0, 1.6, 1.3]], 12, c, 3); for (let q = 0; q < 12; q++) ruBlade(g, [5 - q, 7.9, 0], [4 - q, 9.4, 0], 0.4, [1, 0.2, 0], ruC('#2c221b')); ruTube(g, [[-6.6, 6, 0, 0.2], [-8, 4.6, 0, 0.12], [-8.2, 3.6, 0, 0.3], [-8.2, 3.2, 0, 0.02]], 4, ruC('#2c221b')); }, 24);
    mk('lonH', g => { ruTube(g, [[-1, 0, 0, 1.2], [0.6, 0.1, 0, 1.6, 1.4], [2.6, -0.7, 0, 1.15, 1], [4.6, -1.5, 0, 0.8, 0.75], [5.4, -1.7, 0, 0.8, 0.75], [5.5, -1.7, 0, 0.05]], 10, (t, a, X, Y) => t > 0.9 ? ruC('#8f6a5c') : c(t, a, X, Y), 2); eye(g, 1.9, 0.3, 1.05, 0.24); ears(g, 0.2, 1, 0.8, 1.6, 0.6, ruC('#3f3128'), 0.3); for (const s of [-1, 1]) ruTube(g, [[4, -1.9, 0.7 * s, 0.22], [4.7, -1.6, 1.3 * s, 0.18], [4.6, -0.4, 1.4 * s, 0.02]], 5, ruC('#f0e6cd'), 2); }, 24);
    leg('lonF', [1.2, 0.8, 0.5, 0.42], 2.4, 2.5, ruC('#43352a'), 0.6, [0.08, 0.07, 0.06]); leg('lonR', [1.6, 0.9, 0.5, 0.42], 2.4, 2.6, ruC('#43352a'), 0.6, [0.08, 0.07, 0.06]); RU_K.lon = { f: 'lon', legs: [[3.6, 4.8, 1.15, 1], [-4.2, 4.9, 1.15, 0]], l1: [2.4, 2.4], head: [6.6, 5.6], sp: [14, 88] }; }
  { const c = (t, a, X, Y) => mul3(ruC('#3a2c24'), 0.8 + 0.3 * ruH(X * 3, a * 4, 3)); mk('boB', g => { ruTube(g, [[-13.6, 13.4, 0, 0.4], [-12.8, 13.4, 0, 3.4, 2.7], [-8, 13.4, 0, 4.4, 3.6], [-1, 13, 0, 4.8, 4.1], [4, 14.4, 0, 5.8, 4], [8, 14.2, 0, 4.6, 3], [11, 14, 0, 3, 2.1], [12.6, 14.2, 0, 2.2, 1.7]], 14, c, 3); ruTube(g, [[-13, 15, 0, 0.4], [-14.6, 10, 0, 0.3], [-14.4, 5.4, 0, 0.7], [-14.4, 4, 0, 0.05]], 5, ruC('#1d1613'), 2); }, 14);
    mk('boH', g => { ruTube(g, [[-1, 0, 0, 1.7], [0.8, 0.3, 0, 2.2, 1.9], [3.4, -1, 0, 1.6, 1.4], [6, -2.6, 0, 1.3, 1.25], [6.8, -3, 0, 0.2]], 11, (t, a, X, Y) => t > 0.84 ? ruC('#b9a58c') : c(t, a, X, Y), 3); eye(g, 2.2, 0.6, 1.55, 0.36); ears(g, 0, 1, 1.4, 2.2, 0.8, ruC('#3a2c24'), 1); for (const s of [-1, 1]) ruTube(g, [[0.6, 1.8, 1.2 * s, 0.75], [0.4, 3, 4 * s, 0.65], [1, 6, 5.2 * s, 0.4], [1.8, 8, 4 * s, 0.04]], 7, (t) => ruMix(ruC('#d8c58c'), [0.08, 0.07, 0.06], clamp(t * 1.8 - 0.7, 0, 1)), 3); }, 14);
    leg('boF', [2.6, 1.5, 0.95, 0.8], 6, 6.2, (t, a, X, Y) => ruC('#3a2c24'), 1, [0.08, 0.07, 0.06]); leg('boR', [3.2, 1.6, 0.95, 0.8], 6, 6.2, ruC('#3a2c24'), 1, [0.08, 0.07, 0.06]); RU_K.bo = { f: 'bo', legs: [[6.2, 12, 2.1, 1], [-9.4, 12.1, 2.1, 0]], l1: [6, 6], head: [12.8, 14.4], sp: [12, 80] }; }
  // NGỰA CHÍN HỒNG MAO: nine red manes
  { const w = ruC('#f4efe6'), red = '#e0202c'; mk('ngua9B', g => { ruTube(g, [[-10, 13, 0, 0.5], [-9.2, 13.3, 0, 2.9, 2.4], [-6, 13.4, 0, 3.4, 2.9], [-1, 12.7, 0, 3.2, 2.9], [3.5, 12.9, 0, 3.5, 2.8], [6.5, 14, 0, 3.1, 2.2], [8.6, 16.4, 0, 2.4, 1.5], [10.4, 19, 0, 1.85, 1.1], [11.4, 20.8, 0, 1.4, 1]], 14, w, 3); }, 6);
    mk('ngua9M', g => { for (let q = 0; q < 9; q++) { const f = q / 8, x = 6 + f * 5, y = 17 + f * 6; for (let k = 0; k < 4; k++) ruBlade(g, [x, y, (k - 1.5) * 0.3], [x - 3.4 - k * 0.5, y + 0.8 - k * 1.3, (k - 1.5) * 1.3], 0.65, [0.3, 0.9, 0.2], ruC(k % 2 ? red : '#ff5a3a'), ruC('#ffb03a')); } }, 6);
    mk('ngua9H', g => { ruTube(g, [[-1.2, 0, 0, 1], [0.3, 0.4, 0, 1.7, 1.25], [2.4, -0.4, 0, 1.4, 1.05], [4.6, -1.7, 0, 0.95, 0.8], [6, -2.6, 0, 0.95, 0.85], [6.6, -3, 0, 0.1]], 11, (t) => t > 0.88 ? ruC('#c9a59a') : w, 3); eye(g, 1.9, 0.5, 0.98, 0.34); ears(g, 0, 1.6, 0.6, 1.8, 0.5, w, 0.15); }, 6);
    mk('ngua9T', g => { for (let q = 0; q < 7; q++) ruTube(g, [[0, 0, 0, 0.5], [-3, -0.6, (q - 3) * 0.3, 0.5], [-5.4, -4.6, (q - 3) * 0.6, 0.36], [-6, -8.5 + q % 3, (q - 3) * 0.7, 0.04]], 4, ruC(q % 2 ? red : '#ff5a3a'), 3); }, 6);
    leg('ngua9F', [2, 1.1, 0.72, 0.5], 6, 6.6, w, 1.1, ruC('#d9a53a')); leg('ngua9R', [2.7, 1.3, 0.74, 0.52], 6, 6.6, w, 1.1, ruC('#d9a53a')); RU_K.ngua9 = { f: 'ngua9', legs: [[5, 12.4, 1.6, 1], [-6.6, 12.6, 1.7, 0]], l1: [6, 6], head: [11.4, 21.2], sp: [17, 150] }; }
  // CÁO CHÍN ĐUÔI
  { const w = ruC('#fbf7f2'); mk('caoB', g => { ruTube(g, [[-5.4, 5, 0, 0.2], [-4.8, 5, 0, 1.25, 1.05], [-2, 4.9, 0, 1.4, 1.15], [1.6, 5, 0, 1.55, 1.2], [3.6, 5.7, 0, 1.3, 1], [4.8, 6.8, 0, 0.95, 0.85]], 11, w, 3); }, 4);
    mk('caoH', g => { ruTube(g, [[-0.8, 0, 0, 0.7], [0.3, 0.2, 0, 1.2, 1.15], [1.4, -0.1, 0, 0.8, 0.75], [2.7, -0.5, 0, 0.36, 0.34], [2.95, -0.5, 0, 0.05]], 10, (t) => t > 0.92 ? [0.1, 0.07, 0.07] : w, 3); eye(g, 1, 0.35, 0.66, 0.2, ruC('#d22b3c')); ears(g, 0, 0.9, 0.55, 1.6, 0.6, ruC('#f0b8b0'), 0.2); }, 4);
    mk('caoT', g => ruTube(g, [[0, 0, 0, 0.35], [-2.4, 0.7, 0, 0.9], [-5, 1.6, 0, 1.15], [-7.6, 2, 0, 0.8], [-9.2, 1.9, 0, 0.04]], 8, (t) => ruMix(w, ruC('#7fd4ff'), clamp(t * 2.4 - 1.3, 0, 1)), 3), 12);
    leg('caoF', [0.8, 0.5, 0.36, 0.32], 2.2, 2.4, w, 0.5, ruC('#b9c4cc')); leg('caoR', [1, 0.55, 0.36, 0.32], 2.2, 2.4, w, 0.5, ruC('#b9c4cc')); RU_K.cao = { f: 'cao', legs: [[2.4, 4.4, 0.7, 1], [-3.6, 4.5, 0.75, 0]], l1: [2.2, 2.2], head: [4.9, 7.3], sp: [13, 120], tails: 9, s: 1.35 }; }
  // GÀ CHÍN CỰA
  { const gold = ruC('#e8a92c'), red = ruC('#d5261f'); mk('ga9B', g => { ruTube(g, [[-4.6, 7.4, 0, 0.3], [-3.6, 7.1, 0, 1.5, 1.2], [-1, 6.4, 0, 2.3, 1.9], [1.6, 6.6, 0, 2.3, 1.8], [3, 8, 0, 1.7, 1.3], [3.8, 10, 0, 1.15, 0.95], [4.2, 11.4, 0, 0.8, 0.75]], 12, (t, a) => t > 0.62 ? ruMix(gold, ruC('#ffcf57'), Math.sin(a * 6) * 0.5 + 0.5) : t > 0.3 ? ruMix(ruC('#8f2a17'), gold, clamp(Math.sin(a) * 0.8, 0, 1)) : ruC('#1e5b45'), 3); const P = ['#0f6b55', '#1b4fa0', '#e8a92c', '#c3341f']; for (let q = 0; q < 12; q++) ruTube(g, [[-3.8, 7.6, (q % 4 - 1.5) * 0.4, 0.3], [-7, 11.6 + q % 3, (q % 4 - 1.5) * 1, 0.55, 0.16], [-10.6, 11 + q % 4, (q % 4 - 1.5) * 1.6, 0.5, 0.14], [-13 - q % 2, 6 + q % 5, (q % 4 - 1.5) * 2, 0.03]], 5, ruC(P[q % 4]), 3); for (const s of [-1, 1]) ruTube(g, [[2.2, 7.4, 1.7 * s, 0.6, 0.25], [-0.8, 7, 2.2 * s, 1.5, 0.35], [-4.4, 6.8, 1.6 * s, 0.1]], 7, (t) => ruMix(red, ruC('#174a7a'), t), 3); }, 4);
    mk('ga9H', g => { ruTube(g, [[-0.6, 0, 0, 0.6], [0.4, 0.3, 0, 0.95, 0.85], [1.2, 0.1, 0, 0.5, 0.5], [2.5, -0.3, 0, 0.05]], 8, (t) => t > 0.6 ? ruC('#f0c14a') : red, 3); eye(g, 0.6, 0.5, 0.62, 0.17); for (let q = 0; q < 5; q++) ruTube(g, [[-0.8 + q * 0.45, 0.8, 0, 0.35, 0.18], [-1.1 + q * 0.5, 2.3 - Math.abs(q - 2) * 0.25, 0, 0.05]], 5, red); ruTube(g, [[1, -0.4, 0, 0.35, 0.25], [0.9, -1.6, 0, 0.4, 0.25], [0.8, -2.1, 0, 0.03]], 5, red); }, 4);
    mk('ga9L', g => { const y = ruC('#e9b23a'); ruTube(g, [[0, 1, 0, 1], [0, -1, 0, 0.6], [0.2, -4.8, 0, 0.3]], 7, (t) => t < 0.4 ? ruC('#8f2a17') : y, 2); for (const a of [-0.6, 0, 0.6, Math.PI]) ruTube(g, [[0.2, -4.8, 0, 0.26], [0.2 + Math.cos(a) * 2, -5.2, Math.sin(a) * 2, 0.08]], 4, y); for (let q = 0; q < 5; q++) ruTube(g, [[0, -2.2 - q * 0.55, 0, 0.2], [-1.7, -1.7 - q * 0.55, 0, 0.02]], 4, ruC('#fff0c0')); }, 8); RU_K.ga9 = { f: 'ga9', bird: 1, head: [4.3, 11.8], sp: [9, 70], s: 1.5 }; }
  // RÙA VÀNG with the sword of the lake on its back
  { const gold = ruC('#dba92e'), dk = ruC('#8a6414'), sk = ruC('#9db04a'); mk('ruaB', g => { ruTube(g, [[-15, 5, 0, 0.4], [-13.6, 5.4, 0, 3.4, 6.6], [-8, 6.4, 0, 6, 10.4], [0, 7, 0, 7.2, 12], [8, 6.4, 0, 6, 10.4], [13.4, 5.4, 0, 3.4, 6.6], [15, 5, 0, 0.4]], 20, (t, a, X, Y) => Math.sin(a) < -0.15 ? ruC('#e6d08c') : Math.abs((X + 100) % 6 - 3) < 0.55 || Math.abs((a * 3.2) % 1 - 0.5) < 0.1 ? dk : gold, 4); const st = [0.75, 0.95, 1]; ruTube(g, [[-9, 15, 0, 0.7], [-5.4, 15.2, 0, 0.5]], 6, ruC('#7a2a22')); ruTube(g, [[-5.6, 15.2, 0, 0.5, 2.3], [-5, 15.2, 0, 0.5, 2.3]], 6, gold); ruTube(g, [[-5, 15.2, 0, 0.22, 0.8], [8, 15.4, 0, 0.2, 0.7], [11, 15.4, 0, 0.03]], 6, st); }, 3);
    mk('ruaH', g => { ruTube(g, [[-2, -1, 0, 1.8], [2, 0, 0, 1.7], [5, 1, 0, 1.6], [7, 1.6, 0, 2.2, 2], [9.4, 1.2, 0, 1.4, 1.4], [10.4, 0.8, 0, 0.1]], 11, sk, 3); eye(g, 8.2, 2.4, 1.5, 0.4, [0.05, 0.05, 0.05]); for (let q = 0; q < 6; q++) ruBlade(g, [5.6, 2.6, (q - 2.5) * 0.4], [2.6, 4.4, (q - 2.5) * 0.9], 0.4, [0, 0, 1], ruC('#f1e6c8')); }, 3);
    mk('ruaL', g => ruTube(g, [[0, 0, 0, 2.2], [1.6, -2.4, 3.2, 1.9], [2, -4.6, 5, 1.8, 2.4], [2.6, -4.9, 6.4, 0.1]], 8, sk, 3), 10); }
  // CÒ TRẮNG, PHƯỢNG HOÀNG: a body and wings of two parts
  { const w = ruC('#fbfbf8'); mk('coB', g => { ruTube(g, [[-3.4, 0, 0, 0.1], [-1.6, 0.1, 0, 0.7], [0.8, 0.1, 0, 0.75], [2, 0.6, 0, 0.35], [2.7, 1, 0, 0.28], [3.1, 0.7, 0, 0.32], [4.4, 0.4, 0, 0.03]], 7, (t) => t > 0.88 ? ruC('#e6a33a') : w, 2); for (const s of [-1, 1]) ruTube(g, [[-2, -0.3, 0.25 * s, 0.1], [-5.6, -0.5, 0.25 * s, 0.07]], 4, ruC('#3a3a3a')); }, 40);
    const wing = (g, l, a, b, c1, c2, n) => { for (let q = 0; q < n; q++) { const z0 = q / n * l, z1 = (q + 1) / n * l, f0 = q / n, f1 = (q + 1) / n, x = f => a * (1 - f * 0.2), y = f => -b * (1 - f * 0.35); for (const s of [1, -1]) { g.quad([x(f0), 0, z0], [x(f1), 0, z1], [y(f1) * 0.35, 0.02 * s, z1], [y(f0) * 0.35, 0.02 * s, z0], [0, s, 0], c1); g.quad([y(f0) * 0.35, 0.02 * s, z0], [y(f1) * 0.35, 0.02 * s, z1], [y((f0 + f1) / 2) * (q % 2 ? 1 : 0.9), 0, z1], [y(f0) * 0.94, 0, z0 + (z1 - z0) * 0.2], [0, s, 0], c2); } } };
    mk('coW', g => wing(g, 4.4, 0.8, 2, w, w, 3), 160); const r = ruC('#e8341c'), o = ruC('#ff9d1e'), y = ruC('#ffd95a');
    mk('phB', g => { ruTube(g, [[-6, 0, 0, 0.6], [-3.4, 0, 0, 2.1], [0.6, 0.2, 0, 2.5, 2.2], [4, 1.4, 0, 1.5, 1.3], [6.4, 4, 0, 0.9, 0.8], [8, 5.6, 0, 0.95, 0.85], [9.2, 5.6, 0, 0.6], [11, 5.2, 0, 0.04]], 12, (t, a) => t > 0.86 ? ruC('#ffe9a0') : ruMix(r, o, clamp(0.4 - Math.sin(a) * 0.6 + Math.sin(t * 40) * 0.15, 0, 1)), 3); eye(g, 8.4, 5.9, 0.7, 0.2); for (let q = 0; q < 5; q++) ruTube(g, [[7.6, 6.4, 0, 0.18], [6.4 - q * 0.5, 8.6 - q * 0.4, (q - 2) * 0.5, 0.12], [5 - q * 0.8, 9.8 - q * 0.9, (q - 2) * 0.9, 0.35], [4.6 - q * 0.8, 9.8 - q * 0.9, (q - 2) * 0.9, 0.02]], 4, y, 2); }, 2);
    mk('phW', g => wing(g, 13, 2.6, 8, r, o, 6), 4); mk('phV', g => wing(g, 13, 2.2, 9, o, y, 6), 4);
    mk('phT', g => { ruTube(g, [[0.6, 0, 0, 0.2, 0.5], [-1.6, 0, 0, 0.2, 0.9], [-4, 0, 0, 0.15, 0.7]], 6, (t) => ruMix(r, y, t), 2); }, 90); mk('phE', g => { ruTube(g, [[0, 0, 0, 0.1, 0.4], [-2, 0, 0, 0.2, 1.7], [-4, 0, 0, 0.18, 1.4], [-6, 0, 0, 0.05]], 8, (t, a) => t < 0.3 ? r : t < 0.6 ? ruC('#1fa3a0') : y, 3); }, 10); }
  // RỒNG: a scaled body of many links, the head with antlers, whiskers and a mane, four clawed legs
  { const gr = ruC('#2f8f4e'), gd = ruC('#e7bd45'), rd = ruC('#d8301f'); mk('rgS', g => { ruTube(g, [[-3.6, 0, 0, 4.6], [0, 0, 0, 4.9], [3.6, 0, 0, 4.6]], 14, (t, a, X) => Math.sin(a) < -0.45 ? gd : (Math.floor((X + 40) * 0.8) + Math.floor(a * 3)) % 2 ? gr : mul3(gr, 0.7)); ruBlade(g, [2.6, 4.2, 0], [-3.4, 9, 0], 1.5, [0.8, 0.55, 0], rd, ruC('#ff8a3a')); }, 120);
    mk('rgH', g => { ruTube(g, [[-4, 0, 0, 4.4], [0, 1, 0, 5.4, 5], [5, 1.4, 0, 4.6, 4.4], [9, 0.8, 0, 3, 3.2], [13, 0.4, 0, 2.5, 2.8], [15.4, 0.6, 0, 2.2, 2.4], [16.4, 0.4, 0, 0.3]], 14, (t, a) => Math.sin(a) < -0.5 ? gd : gr, 3); ruTube(g, [[4, -3.4, 0, 1.4, 3], [9, -4.6, 0, 1.1, 2.4], [13.6, -4.4, 0, 0.8, 1.8], [14.6, -4.2, 0, 0.1]], 9, gd, 2); ruTube(g, [[6, -2.4, 0, 0.5, 1.6], [14, -2.6, 0, 0.3, 1], [17, -1.6, 0, 0.05]], 6, rd, 2); eye(g, 6.6, 3.4, 3, 1.1, [1, 0.86, 0.3]); eye(g, 7.1, 3.5, 3.9, 0.45, [0.05, 0.02, 0.02]);
      for (const s of [-1, 1]) { ruTube(g, [[1, 5, 2.4 * s, 0.9], [-4, 11, 5 * s, 0.7], [-9, 14, 6 * s, 0.4], [-12, 18, 5 * s, 0.05]], 7, gd, 3); ruTube(g, [[-4, 11, 5 * s, 0.55], [-2, 16, 7.4 * s, 0.05]], 5, gd); ruTube(g, [[14, 1.4, 2 * s, 0.4], [20, 5, 6 * s, 0.3], [16, 9, 12 * s, 0.22], [6, 7, 16 * s, 0.05]], 5, gd, 4); for (const x of [10, 12.4]) ruTube(g, [[x, -1, 2.1 * s, 0.4], [x + 0.3, -3.4, 2 * s, 0.03]], 4, [1, 1, 0.94]); } for (let q = 0; q < 22; q++) { const a = -0.7 + q / 21 * 4.5, y = Math.sin(a), z = Math.cos(a); ruBlade(g, [-2, y * 4.4, z * 4.4], [-12 - (q % 3) * 2.4, y * 9 + 1, z * 8.6], 1.3, [0, -z, y], q % 2 ? rd : ruC('#ff8a3a')); } }, 2);
    mk('rgL', g => { ruTube(g, [[0, 1, 0, 2.6], [-3, -4, 2, 2], [1, -9, 3, 1.3], [2, -11, 3, 1.4]], 8, gr, 3); for (const a of [-0.8, 0, 0.8, 3.1]) ruTube(g, [[2, -11, 3, 0.7], [2 + Math.cos(a) * 3, -11.6, 3 + Math.sin(a) * 3, 0.45], [2 + Math.cos(a) * 4.6, -13.6, 3 + Math.sin(a) * 4.6, 0.04]], 5, gd, 2); }, 6); mk('rgT', g => { for (let q = 0; q < 9; q++) { const a = q / 9 * TAU; ruBlade(g, [0, 0, 0], [-14 - q % 3 * 2, Math.sin(a) * 6, Math.cos(a) * 6], 1.6, [0, -Math.cos(a), Math.sin(a)], q % 2 ? rd : ruC('#ffb03a')); } }, 2); }
}
/* ---------- drawing ---------- */
const _rB = new Float32Array(12), _rL = new Float32Array(12), _rO = new Float32Array(12), _rJ = new Float32Array(12);
// a four-legged one: legs of two parts, head, tail or trunk; e: how much it glows
function ruDrawBeast(a, c, e) {
  const K = RU_K[a.k], n = K.f, run = clamp((a.v - K.sp[0] * 1.6) / (K.sp[1] * 0.6), 0, 1), A = Math.min(1, a.v / K.sp[0]) * lerp(0.42, 0.85, run), s = a.s, bob = a.v > 2 ? Math.abs(Math.sin(a.ph)) * lerp(0.15, 1.2, run) * (K.legs ? K.legs[0][1] / 9 : 1) : 0, br = Math.sin(G.t * 1.6 + a.id) * 0.012; e = e || 0; c = c || [1, 1, 1];
  const put = (m, x, y, z, yaw, pitch, roll, B, keep) => { m34(_rL, x, y, z, yaw, pitch, roll || 0, 1); m34mul(_rO, B || _rB, _rL); if (IM[m]) instPushM(IM[m], _rO, c[0], c[1], c[2], e); if (keep) keep.set(_rO); };
  m34(_rB, a.x, a.z + bob * s, a.y, a.a, (a.pi || 0) + (run ? Math.sin(a.ph + 0.6) * 0.09 * run : 0), 0, s * (1 + br)); put(n + 'B', 0, 0, 0, 0, 0);
  if (n === 'ngua9') put('ngua9M', 0, 0, 0, 0, Math.sin(G.t * 5) * 0.02);
  const hx = K.head[0], hy = K.head[1], hp = a.eat ? -0.95 * a.eat : Math.sin(G.t * 0.7 + a.id) * 0.05 + (a.look || 0);
  put(n + 'H', hx - (a.eat || 0) * 0.4 * hy * 0.12, hy - (a.eat || 0) * (K.trunk ? 0.4 : hy * 0.2), 0, (a.hd || 0) + Math.sin(G.t * 0.43 + a.id) * 0.14, hp, 0, null, _rJ);
  if (K.trunk) { const H = new Float32Array(_rJ); let x = 8.4, y = -3.6; let B = H; const up = a.tr || 0; for (let q = 0; q < 5; q++) { const N = new Float32Array(12); m34(_rL, q ? 0 : x, q ? -4.1 : y, 0, 0, Math.sin(G.t * 1.1 + a.id + q * 0.6) * 0.13 + (q > 2 ? 0.2 : 0.05) + up * 0.62, Math.sin(G.t * 0.8 + a.id + q * 0.5) * 0.07, q ? 0.86 : 1); m34mul(N, B, _rL); instPushM(IM[n + 'T'], N, c[0], c[1], c[2], e); B = N; } }
  if (K.tail) { let B = _rB; for (let q = 0; q < K.tail[0]; q++) { const N = new Float32Array(12); m34(_rL, q ? -2.6 : K.tail[1], q ? 0 : K.tail[2], 0, Math.sin(G.t * 1.9 + a.id - q * 0.7) * 0.28, q === 0 ? 0.6 : -0.26 + run * 0.1, 0, q ? 0.93 : 1); m34mul(N, B, _rL); instPushM(IM[n + 'T'], N, c[0], c[1], c[2], e); B = N; } }
  if (n === 'ngua9') put('ngua9T', -9.6, 14.6, 0, Math.sin(G.t * 2.4) * 0.2, 0.1 - run * 0.5);
  if (K.tails) for (let q = 0; q < 9; q++) put('caoT', -5, 5.2, 0, (q - 4) * 0.2 + Math.sin(G.t * 1.5 + q * 0.7) * 0.13, -0.5 + Math.abs(q - 4) * 0.09 + Math.sin(G.t * 1.2 + q) * 0.1, (q - 4) * 0.12);
  if (K.bird) { for (const z of [-1, 1]) put('ga9L', 0.2, 5.4, z * 0.95, 0, Math.sin(a.ph + (z > 0 ? Math.PI : 0)) * A * 1.1); return; }
  const o = run > 0.4 ? [0, 0.6, 2.9, 3.4] : [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5]; let q = 0;
  for (const [x, y, z, f] of K.legs) for (const sd of [-1, 1]) {
    const p = a.ph + o[q++], u = Math.sin(p) * A, l1 = K.l1[f ? 0 : 1], b = Math.max(0, Math.cos(p)) * A * 1.25 + 0.04, N = new Float32Array(12); m34(_rL, x, y, z * sd, 0, u + (f ? 0 : 0.05), 0, 1); m34mul(N, _rB, _rL); instPushM(IM[n + (f ? 'F' : 'R') + 'U'], N, c[0], c[1], c[2], e);
    m34(_rL, 0, -l1, 0, 0, (f ? -1 : -1) * b, 0, 1); m34mul(_rO, N, _rL); instPushM(IM[n + (f ? 'F' : 'R') + 'L'], _rO, c[0], c[1], c[2], e);
  }
}
function ruBird(a, m, w, v, sc, e) {   // body, two wings of one or two parts
  const f = Math.sin(a.ph), A = 0.75; m34(_rB, a.x, a.z, a.y, a.a, a.pi || 0, a.ro || 0, sc); if (m) instPushM(IM[m], _rB, 1, 1, 1, e || 0);
  for (const s of [-1, 1]) { const N = new Float32Array(12); m34(_rL, 0.4, 0.4, s * 0.5, s < 0 ? Math.PI : 0, 0, -f * A - 0.1, 1); if (s < 0) { _rL[0] = -_rL[0]; _rL[4] = -_rL[4]; _rL[8] = -_rL[8]; } m34mul(N, _rB, _rL); instPushM(IM[w], N, 1, 1, 1, e || 0); if (v) { m34(_rL, 0, 0, 13, 0, 0, -Math.sin(a.ph - 0.9) * 0.7, 1); m34mul(_rO, N, _rL); instPushM(IM[v], _rO, 1, 1, 1, e || 0); } }
}
function ruSeeTree(dx, dz, fx, fz, d, steep) { return steep || d < 110 || dx * fx + dz * fz > d * 0.42 - 60; }
function ruDraw() {
  RU.k = 0; if (!RU.on || !RU.T.length) return; const ex = CAM.eye[0], ez = CAM.eye[2], ey = CAM.eye[1]; if (ex === undefined) return;
  let fx = CAM.tgt[0] - ex, fy = CAM.tgt[1] - ey, fz = CAM.tgt[2] - ez; const l3 = Math.hypot(fx, fy, fz) || 1, fl = Math.hypot(fx, fz) || 1, steep = Math.abs(fy / l3) > 0.7; fx /= fl; fz /= fl;
  ruInit(); const far = Math.min(R3.fog && R3.fog[1] || 2000, LOWEND ? 1500 : 2600), R1 = RU.near * (gfx().detail ? 1 : 0.6), S = RU.BS, i0 = Math.floor((ex - far) / S), i1 = Math.floor((ex + far) / S), j0 = Math.floor((ez - far) / S), j1 = Math.floor((ez + far) / S); for (const m of RU.leaf) if (m) m.count = 0; let near = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const B = RU.B.get(i * 1000 + j); if (!B) continue; const cx = (i + 0.5) * S - ex, cz = (j + 0.5) * S - ez, cd = Math.hypot(cx, cz); if (cd > far + 290 || !steep && cd > 420 && cx * fx + cz * fz < cd * 0.42 - 420) continue;
    for (const T of B) {
      const dx = T.x - ex, dz = T.y - ez, d = Math.hypot(dx, dz); if (d > far || !ruSeeTree(dx, dz, fx, fz, d, steep)) continue; if (d < 14 && ey < T.z + 150) { near++; }
      const c = T.c; if (d < R1) { near++; instPush(IM['ruT' + T.k], T.x, T.z, T.y, T.a, 0, 0, T.s, 1, 1, 1, 0); if (RU.leaf[T.k]) instPush(RU.leaf[T.k], T.x, T.z, T.y, T.a, 0, 0, T.s, c, c, c, 0); } else instPush(IM['ruF' + T.k], T.x, T.z, T.y, T.a, 0, 0, T.s, c, c, c, 0);
    }
  }
  RU.k = near; ruUnder(ex, ez, fx, fz); for (const a of RU.A) if (a.k === 'co') { if (inView(a.x, a.y, 200)) ruBird(a, 'coB', 'coW', null, 1.1); } else if (dist2(a.x, a.y, ex, ez) < 1e6 && (inView(a.x, a.y, 60) || dist2(a.x, a.y, ex, ez) < 9e4)) ruDrawBeast(a, a.c, 0);
  for (const a of RU.M) ruDrawMyth(a, ex, ez);
}
// ferns, stones, logs, mushrooms, flowers on a jittered grid round the camera
const RU_U = { N: LOWEND ? 26 : 38, S: 16, key: null, d: null };
function ruUnder(ex, ez) {
  const N = RU_U.N, S = RU_U.S, H = N >> 1, ci = Math.floor(ex / S), cj = Math.floor(ez / S), R = H * S; if (RU.fern) RU.fern.count = RU.bush.count = 0; if (!RU.k || !gfx().detail && LOWEND) return; if (!RU_U.key) { RU_U.key = new Int32Array(N * N).fill(-2147483648); RU_U.d = new Float32Array(N * N * 5); }
  const D = RU_U.d; let bud = 260; for (let j = cj - H; j < cj + H; j++) for (let i = ci - H; i < ci + H; i++) {
    const w = ((i % N) + N) % N + (((j % N) + N) % N) * N, key = (i * 65536 + j) | 0, o = w * 5;
    if (RU_U.key[w] !== key) { if (bud-- < 0) continue; RU_U.key[w] = key; const h = hash3(i, j, 613), x = (i + (h % 97) / 97) * S, y = (j + ((h >>> 7) % 97) / 97) * S; let k = 0; const L = inLandBox(x, y); if (ruWild(x, y) && !(L && PADDIES.some(p => x > p.x0 - 4 && x < p.x1 + 4 && y > p.y0 - 4 && y < p.y1 + 4)) && !(L && roadDist(x, y) < 14) && ringDist(x, y) > HWY + 14 && nestDist(x, y) > 4 && !ruTrail(x, y, 9) && !circAt(x, y, 5) && !RUNG_SPOTS.some(s => dist2(x, y, s.x, s.y) < s.c * s.c * (s.k === 'ho' ? 1.1 : 0.5))) { const r = (h >>> 14) % 100; k = r < 34 ? 1 : r < 52 ? 6 : r < 56 ? 2 : r < 57 ? 3 : r < 62 ? 4 : r < 70 ? 5 : 0; } D[o] = x; D[o + 1] = k ? groundZ(x, y) : 0; D[o + 2] = y; D[o + 3] = k; D[o + 4] = h % 1000; }
    const k = D[o + 3]; if (!k) continue; const x = D[o], z = D[o + 2], q = D[o + 4], d = Math.hypot(x - ex, z - ez); if (d > R) continue; const s = (0.75 + (q % 37) / 60) * (1 - smoothstep(R * 0.7, R, d)); if (s < 0.05) continue;
    if (k === 6) { if (RU.bush) instPush(RU.bush, x, D[o + 1], z, q, 0, 0, s * 1.15, 0.72, 0.78, 0.7, 0); } else if (k === 1) { if (RU.fern) instPush(RU.fern, x, D[o + 1], z, q, 0, 0, s * 1.35, 0.85, 0.85, 0.85, 0); } else if (k === 2) instPush(IM.ruRock, x, D[o + 1], z, q, 0, 0, s * 0.95, 1, 1, 1, 0); else if (k === 3) instPush(IM.ruLog, x, D[o + 1], z, q, 0, 0, s, 1, 1, 1, 0); else if (k === 4) instPush(IM.ruMush, x, D[o + 1], z, q, 0, 0, s, 1, 1, 1, 0.12 + 0.75 * R3.night); else { const c = [[1, 0.5, 0.62], [1, 0.86, 0.35], [0.75, 0.6, 1], [1, 1, 1]][q % 4]; instPush(IM.ruFlow, x, D[o + 1], z, q, 0, 0, s, c[0], c[1], c[2], 0); }
  }
}
function ruLeaves() { if (!RU.k) return; for (const m of RU.leaf) if (m && m.count) leafInst(m); if (RU.fern && RU.fern.count) leafInst(RU.fern); if (RU.bush && RU.bush.count) leafInst(RU.bush); }   // from leavesDraw (3x-plants.js)
function ruDrawMyth(a, ex, ez) {
  if (a.k === 'rong') { const p = ruFly(a, G.t); a.x = p[0]; a.z = p[1]; a.y = p[2]; }
  const d = Math.hypot(a.x - ex, a.y - ez), nt = R3.night; if (a.hide || d > (a.fly ? 2300 : 1000)) return;
  const pool = (r, c, k) => { QT.x = a.gx || 0; QT.y = a.gy || 0; qPush(QB.decA, a.x, a.z + 0.7, a.y, 0, r, r, ...atCell(AT.pool), c[0], c[1], c[2], k); QT.x = QT.y = 0; };
  if (a.k === 'rong') {
    const n = 56, hd = ruFly(a, G.t); for (let q = 0; q < n; q++) { const t = G.t - q * 0.105, p = ruFly(a, t), b = ruFly(a, t + 0.05), yaw = Math.atan2(b[2] - p[2], b[0] - p[0]), pi2 = Math.atan2(b[1] - p[1], Math.hypot(b[2] - p[2], b[0] - p[0])), f = q / n, s = a.s * (q < 6 ? 0.72 + q * 0.05 : 1.02 - Math.max(0, f - 0.35) * 1.25), e = 0.1 + nt * 0.4; if (q) instPush(IM.rgS, p[0], p[1], p[2], yaw, pi2, 0, s, 1, 1, 1, e); if (q === 0) instPush(IM.rgH, p[0], p[1], p[2], yaw, pi2, 0, a.s, 1, 1, 1, e); if (q === n - 1) instPush(IM.rgT, p[0], p[1], p[2], yaw, pi2, 0, a.s, 1, 1, 1, e); if (q === 13 || q === 33) for (const z of [-1, 1]) instPush(IM.rgL, p[0], p[1] - 2, p[2], yaw, pi2 + Math.sin(t * 2 + z) * 0.3, z * 0.5, a.s, 1, 1, 1, e); } a.x = hd[0]; a.z = hd[1]; a.y = hd[2]; return;
  }
  if (a.k === 'phuong') {
    ruBird(a, 'phB', 'phW', 'phV', a.s, 0.3 + nt * 0.5); for (let k = 0; k < 7; k++) { let px = a.x - Math.cos(a.a) * 5 * a.s, py = a.z, pz = a.y - Math.sin(a.a) * 5 * a.s; for (let q = 0; q < 10; q++) { const w = Math.sin(G.t * 3 - q * 0.55 + k) * 0.28, y = a.a + (k - 3) * 0.09 + w * 0.5, pt = 0.12 + (k % 3) * 0.05 + w * 0.5; instPush(q === 9 ? IM.phE : IM.phT, px, py, pz, y, pt, 0, a.s, 1, 1, 1, 0.35 + nt * 0.5); px -= Math.cos(y) * Math.cos(pt) * 4 * a.s; pz -= Math.sin(y) * Math.cos(pt) * 4 * a.s; py -= Math.sin(pt) * 4 * a.s; } } if (Math.random() < 0.5 && d < 900) addPart('ember', a.x + rr(-8, 8), a.y + rr(-8, 8), rr(-6, 6), rr(-6, 6), rr(0.8, 1.6), rr(1, 2), { h: a.z, vh: rr(-8, 2), g: 6 }); return;
  }
  if (a.k === 'rua') { m34(_rB, a.x, a.z, a.y, a.a, 0, Math.sin(G.t * 0.8) * 0.02, a.s); const e = 0.1 + nt * 0.35; instPushM(IM.ruaB, _rB, 1, 1, 1, e); const put = (m, x, y, z, yaw, pi, ro) => { m34(_rL, x, y, z, yaw, pi, ro || 0, 1); m34mul(_rO, _rB, _rL); instPushM(IM[m], _rO, 1, 1, 1, e); }; put('ruaH', 13, 5, 0, Math.sin(G.t * 0.5) * 0.25, 0.25 + Math.sin(G.t * 0.7) * 0.1); for (const [x, yw] of [[8, 0.2], [-9, 0.7]]) for (const s of [-1, 1]) put('ruaL', x, 5, s * 7.6, s > 0 ? yw + Math.sin(a.ph) * 0.3 : Math.PI - yw + Math.sin(a.ph) * 0.3, 0); pool(120, [1, 0.8, 0.3], 0.22 + nt * 0.3); return; }
  const E = { voi9: 0.06 + nt * 0.2, ngua9: 0.1 + nt * 0.3, lan: 0.1 + nt * 0.4, ga9: 0.06 + nt * 0.2, cao: 0.15 + nt * 0.45 }[a.k], C = { voi9: [1, 0.9, 0.6], ngua9: [1, 0.35, 0.2], lan: [0.4, 1, 0.8], ga9: [1, 0.75, 0.3], cao: [0.5, 0.8, 1] }[a.k]; ruDrawBeast(a, null, E); pool(70, C, 0.16 + nt * 0.34);
  if (d < 420 && Math.random() < 0.3) addPart('spark', a.x + rr(-10, 10), a.y + rr(-10, 10), rr(-3, 3), rr(-3, 3), rr(0.8, 1.5), 1, { h: a.z + rr(2, 14), vh: rr(4, 9), c: '#fff2b8' });
}
// the dragon's way at a time: a wide ring over the lake and the ridge, winding and rising and falling
function ruFly(a, t) { const w = t * 0.085, r = 520 + 130 * Math.sin(w * 2.3), m = Math.sin(t * 1.35) * 24, x = a.hx + Math.cos(w) * (r + m), y = a.hy + Math.sin(w) * (r + m) * 1.25, H = RUNG_SPOTS[0]; return [x, 190 + 290 * sstep(280, 760, Math.hypot(x - H.x, y - H.y)) + 26 * Math.sin(w * 3.1) + Math.sin(t * 1.7) * 11, y]; }   // (low over the lake, high over the hills)
/* ---------- life ---------- */
const ruSpot = k => RUNG_SPOTS.find(s => s.k === k);
function ruMyths() {
  if (RU.M.length || !RUNG_SPOTS.length) return; let id = 100; const add = (k, s, dx, dy, o) => { const x = s.x + dx, y = s.y + dy; RU.M.push(Object.assign({ k, id: id++, x, y, hx: x, hy: y, z: 0, a: 1, v: 0, ph: 0, s: 1, t: 2, r: 90, st: 'idle' }, o)); }, H = ruSpot('ho'), C = ruSpot('cay'), D = ruSpot('den'), B = ruSpot('bai');
  add('rong', H, 0, 420, { s: 1.5, fly: 1 }); add('phuong', B, 0, 0, { s: 1.25, fly: 1, z: 150 }); add('rua', H, 60, 262, { s: 1.35, r: 34 }); add('voi9', B, 40, 30, { s: 1.12, r: 100 }); add('ga9', C, 80, 30, { s: 1.5, r: 60 }); add('ngua9', B, -120, 300, { s: 1.1, r: 330 }); add('lan', D, 30, 70, { s: 1.35, r: 70 }); add('cao', C, -70, -60, { s: 1.5, r: 110 });
}
function ruGo(a, x, y, sp, dt) {   // towards a point: round trunks, never onto a road, into deep water or a wall
  const want = Math.atan2(y - a.y, x - a.x), sn = a.k === 'voi' || a.k === 'voi9' ? 1.3 : 2.8; a.a += clamp(angDiff(want + (a.av || 0), a.a), -sn * dt, sn * dt); a.v += (sp - a.v) * Math.min(1, dt * 2.5);
  const c = Math.cos(a.a), s = Math.sin(a.a), st = a.v * dt, nx = a.x + c * st, ny = a.y + s * st, R = 6 * a.s, bad = (px, py) => circAt(px, py, R) || (q => q && !q.hill)(solidAt(px, py)) || inLandBox(px, py) && roadDist(px, py) < 12 || seaD(px, py) > -40 || a.k !== 'rua' && ruSpot('ho') && dist2(px, py, ruSpot('ho').x, ruSpot('ho').y) < ruSpot('ho').c ** 2 * 0.72;
  if (bad(nx + c * R, ny + s * R)) { a.av = a.av || (Math.random() < 0.5 ? 1.1 : -1.1); a.avT = 0.8; a.a += Math.sign(a.av) * dt * 3; if (!bad(nx, ny)) { a.x = nx; a.y = ny; } else a.stuck = (a.stuck || 0) + dt; } else { a.x = nx; a.y = ny; a.stuck = 0; if ((a.avT = (a.avT || 0) - dt) < 0) a.av = 0; }
  a.ph += a.v * dt / (a.s * (RU_K[a.k] && RU_K[a.k].legs ? RU_K[a.k].legs[0][1] * 0.34 : 2)); return dist2(a.x, a.y, x, y) < 900;
}
function ruGround(a, dt) { const g = groundZ(a.x, a.y), gx = _gnd.gx, gy = _gnd.gy; a.gx = gx; a.gy = gy; a.z += (g - a.z) * Math.min(1, dt * 14); const p = Math.atan(gx * Math.cos(a.a) + gy * Math.sin(a.a)); a.pi = (a.pi || 0) + (p - (a.pi || 0)) * Math.min(1, dt * 6); }
function ruSpawn() {
  const max = LOWEND ? 7 : 14; if (RU.A.filter(a => a.k !== 'co').length < max) {
    for (let t = 0; t < 8; t++) { const an = Math.random() * TAU, d = rr(190, 620), x = P.x + Math.cos(an) * d, y = P.y + Math.sin(an) * d; if (!ruWild(x, y) || circAt(x, y, 12) || inLandBox(x, y) && roadDist(x, y) < 60 || ringDist(x, y) < HWY + 50 || nestDist(x, y) < 160 || inRect(BASE, x, y, 160) || RUNG_SPOTS.some(s => dist2(x, y, s.x, s.y) < s.c * s.c) || inView(x, y, 30) && d < 420) continue;
      const r = Math.random(), k = r < 0.4 ? 'huou' : r < 0.6 ? 'lon' : r < 0.76 ? 'voi' : r < 0.9 ? 'bo' : 'ho', n = k === 'ho' ? 1 : k === 'voi' || k === 'bo' ? 2 + (Math.random() * 2 | 0) : 3 + (Math.random() * 3 | 0), H = { x, y, t: 0 }; if (k === 'ho' && RU.A.some(a => a.k === 'ho')) return;
      for (let q = 0; q < n; q++) { const px = x + rr(-34, 34) * (q ? 1 : 0), py = y + rr(-34, 34) * (q ? 1 : 0); if (circAt(px, py, 8) || !ruWild(px, py)) continue; const young = q > 1 && Math.random() < 0.5; RU.A.push({ k, id: Math.random() * 99, x: px, y: py, z: groundZ(px, py), a: rr(0, TAU), v: 0, ph: rr(0, 6), s: (young ? 0.62 : rr(0.92, 1.1)) * 1.08, st: 'graze', t: rr(2, 7), H, tx: px, ty: py, c: (v => [v, v, v])(rr(0.88, 1.08)) }); } return; }
  }
  if (!RU.A.some(a => a.k === 'co') && !isNightClock() && Math.random() < 0.5) { const an = Math.random() * TAU, x = P.x + Math.cos(an) * 700, y = P.y + Math.sin(an) * 700, da = an + Math.PI + rr(-0.5, 0.5); for (let q = 0; q < 9; q++) { const s = q % 2 ? 1 : -1, n = (q + 1) >> 1; RU.A.push({ k: 'co', id: q, x: x - Math.cos(da) * n * 11 - Math.sin(da) * n * 9 * s, y: y - Math.sin(da) * n * 11 + Math.cos(da) * n * 9 * s, z: landHeight(P.x, P.y) + 190, a: da, v: 62, ph: q * 0.7, s: 1, t: 40 }); } }
}
function ruTick(dt) {
  if (!RU.on || !RU.T.length || G.state !== 'play') return; if (RU.fast > 0) RU.fast -= dt; if (P.x > 400) { if (RU.A.length) RU.A.length = 0; return; } ruMyths(); RU.t -= dt; const inF = ruWild(P.x, P.y);
  if (inF !== RU.inF) { RU.inF = inF; if (inF && G.t > RU.sayT) { RU.sayT = G.t + 240; bigMsg('RỪNG NGUYÊN SINH', 'Sổ tay rừng: ' + Object.keys(RU.seen).length + '/' + RU_N + ' loài · đi khẽ thì thú không bỏ chạy', 'good', 3.4); } }
  if (RU.t < 0) { RU.t = 1.1; if (ruWild(P.x, P.y) || RUNG_SPOTS.some(s => dist2(P.x, P.y, s.x, s.y) < 640000) || landHeight(P.x, P.y) > 5) ruSpawn(); }
  const quiet = !P.car && (P.crouch || Math.hypot(P.vx, P.vy) < 24), shot = G.fightT > G.t, px = P.x, py = P.y;
  for (let i = RU.A.length - 1; i >= 0; i--) {
    const a = RU.A[i], d = dist(a.x, a.y, px, py); if (d > 1050 || a.stuck > 6 && !inView(a.x, a.y, 30)) { RU.A.splice(i, 1); continue; } a.t -= dt;
    if (a.k === 'co') { a.x += Math.cos(a.a) * a.v * dt; a.y += Math.sin(a.a) * a.v * dt; a.ph += dt * 6.5; if (a.t < 0) RU.A.splice(i, 1); else if (a.id === 4) ruSee(a, d); continue; }
    if (d < 260) ruSee(a, d); const K = RU_K[a.k] || { sp: [12, 90] }, scare = a.k === 'voi' ? 34 : a.k === 'bo' ? 50 : a.k === 'ho' ? 0 : quiet ? 62 : 165;
    if (a.st !== 'flee' && (d < scare && P.active || shot && d < 520 || P.car && P.car.speed > 60 && d < 200)) { for (const b of RU.A) if (b.H === a.H) { b.st = 'flee'; b.t = rr(4, 7); b.eat = 0; b.fa = Math.atan2(b.y - py, b.x - px) + rr(-0.4, 0.4); } if (a.k === 'voi' && d < 500) ruSnd('voi', a); }
    if (a.st === 'flee') { ruGo(a, a.x + Math.cos(a.fa) * 200, a.y + Math.sin(a.fa) * 200, K.sp[1], dt); if (a.t < 0) { a.st = 'graze'; a.t = 2; a.H.x = a.x; a.H.y = a.y; } }
    else if (a.k === 'ho') ruTiger(a, d, dt);
    else if (a.st === 'walk') { a.eat = Math.max(0, (a.eat || 0) - dt * 2); if (ruGo(a, a.tx, a.ty, K.sp[0], dt) || a.t < 0) { a.st = 'graze'; a.t = rr(4, 11); } }
    else { a.v *= Math.exp(-dt * 4); const w = a.t % 5 > 1.4 ? 1 : 0; a.eat = (a.eat || 0) + (w - (a.eat || 0)) * Math.min(1, dt * 2); if (a.k === 'voi') { a.tr = (a.tr || 0) + ((a.t % 7 > 5 ? 1 : 0) - (a.tr || 0)) * dt; a.eat *= 0.3; } if (a.t < 0) { a.st = 'walk'; a.t = 12; if (Math.random() < 0.3) { a.H.x += rr(-120, 120); a.H.y += rr(-120, 120); } a.tx = a.H.x + rr(-46, 46); a.ty = a.H.y + rr(-46, 46); } }
    ruGround(a, dt);
  }
  for (const a of RU.M) ruMythTick(a, dt, px, py);
  if (inF && G.t > (RU.sndT || 0)) { RU.sndT = G.t + rr(3, 9); ruSnd(isNightClock() ? pick(['cu', 'de']) : pick(['chim', 'chim', 'vuon']), { x: px + rr(-260, 260), y: py + rr(-260, 260) }); }
}
// the tiger stalks someone on foot, leaps, and lets go when the player runs it off (a shot) or gets into a car
function ruTiger(a, d, dt) {
  const prey = P.active && !P.car && !G.over && P.downT <= 0 && !CHEAT.ghost;
  if (a.rest > 0) { a.rest -= dt; if (ruGo(a, a.tx, a.ty, 13, dt) || a.t < 0) { a.t = 9; a.tx = a.x + rr(-150, 150); a.ty = a.y + rr(-150, 150); } return; }
  if (!prey || d > 300) { a.rest = 2; a.tx = a.x + rr(-150, 150); a.ty = a.y + rr(-150, 150); return; }
  if (a.st !== 'hunt') { a.st = 'hunt'; a.hits = 0; ruSnd('ho', a); toast('Có hổ rình! Nổ súng hoặc lên xe thì nó bỏ chạy', 3.4); }
  ruGo(a, P.x, P.y, d > 150 ? 15 : 112, dt); a.bite = (a.bite || 0) - dt; if (d < 17 && a.bite < 0) { a.bite = 1.3; a.hits++; hurtPlayer(13, a); ruSnd('ho', a); camShake(5); if (a.hits >= 3) { a.st = 'flee'; a.t = 7; a.fa = Math.atan2(a.y - P.y, a.x - P.x); a.rest = 30; } }
}
function ruMythTick(a, dt, px, py) {
  const d = dist(a.x, a.y, px, py), nt = isNightClock(); a.hide = a.k === 'cao' && !nt && G.fog < 0.5; if (a.hide || d > 2600) return; if (!a.fly || d < RU_SP[a.k].d) ruSee(a, d); if (a.k === 'rong') return;
  if (a.k === 'phuong') { const w = G.t * 0.16, R = 260 + 60 * Math.sin(w * 1.7), x = a.hx + Math.cos(w) * R, y = a.hy + Math.sin(w) * R; a.a = Math.atan2(y - a.y, x - a.x) || a.a; a.x = x; a.y = y; a.z = landHeight(x, y) + 120 + 34 * Math.sin(w * 2.6); a.ph += dt * 3.4; a.ro = 0.28; return; }
  if (d > 1300) return; a.t -= dt; const near = d < 46 && !P.car;
  if (near) { a.v *= Math.exp(-dt * 5); a.a += angDiff(Math.atan2(py - a.y, px - a.x), a.a) * Math.min(1, dt * 1.6); a.eat = 0; if (a.k === 'voi9') a.tr = Math.min(1, (a.tr || 0) + dt); }
  else if (a.st === 'go') { const sp = a.k === 'rua' ? 6 : a.k === 'ngua9' ? (a.r > 200 && a.fastT > 0 ? 130 : 18) : RU_K[a.k].sp[0]; a.fastT = (a.fastT || 0) - dt; if (ruGo(a, a.tx, a.ty, sp, dt) || a.t < 0) { a.st = 'idle'; a.t = rr(3, 8); } }
  else { a.v *= Math.exp(-dt * 4); if (a.tr) a.tr = Math.max(0, a.tr - dt * 0.5); if (a.t < 0) { a.st = 'go'; a.t = 26; a.fastT = Math.random() < 0.5 ? 8 : 0; const an = rr(0, TAU), r = Math.sqrt(Math.random()) * a.r; a.tx = a.hx + Math.cos(an) * r; a.ty = a.hy + Math.sin(an) * r; } }
  ruGround(a, dt);
}
function ruSee(a, d) {
  if (RU.seen[a.k] || !P.active || G.over || d > RU_SP[a.k].d || !(a.fly ? CAM.tgt && ruFacing(a) : inView(a.x, a.y, 0))) return; const S = RU_SP[a.k]; RU.seen[a.k] = 1; const n = Object.keys(RU.seen).length, m = S.m ? 200000 : 50000; G.money += m; sfxSuccess(); xpGain(S.m ? 80 : 25, 'gặp ' + S.n.toLowerCase()); bigMsg((S.m ? 'SINH VẬT TRUYỀN THUYẾT: ' : 'LOÀI MỚI: ') + S.n, 'Sổ tay rừng ' + n + '/' + RU_N + ' · +' + fmtMoney(m), 'good', 3.6);
  if (n >= RU_N && !RU.done) { RU.done = true; G.money += 3000000; xpGain(600, 'gặp đủ muôn loài'); toast('Đủ sổ tay rừng! Thưởng ' + fmtMoney(3000000), 5); } save();
}
function ruFacing(a) { const fx = CAM.tgt[0] - CAM.eye[0], fz = CAM.tgt[2] - CAM.eye[2], dx = a.x - CAM.eye[0], dz = a.y - CAM.eye[2], l = Math.hypot(fx, fz) * Math.hypot(dx, dz) || 1; return (fx * dx + fz * dz) / l > 0.8; }
function ruSnd(k, a) {
  const v = vol(a.x, a.y); if (v < 0.03 || !AU.ctx) return; const d = spat(a.x, a.y), t = AU.ctx.currentTime;
  if (k === 'ho') { tone(92, 0.9, 0.2 * v, 'sawtooth', t, 54, d); nz(0.8, 260, 0.22 * v, 'lowpass', 0.8, d); } else if (k === 'voi') { tone(330, 0.5, 0.12 * v, 'sawtooth', t, 620, d); tone(560, 0.5, 0.1 * v, 'sawtooth', t + 0.4, 300, d); }
  else if (k === 'chim') for (let q = 0; q < 3; q++) tone(rr(1700, 2900), 0.12, 0.035 * v, 'sine', t + q * 0.17, rr(1500, 3200), d); else if (k === 'vuon') for (let q = 0; q < 4; q++) tone(420 + q * 60, 0.22, 0.035 * v, 'sine', t + q * 0.26, 700 + q * 40, d); else if (k === 'cu') { tone(340, 0.3, 0.05 * v, 'sine', t, 320, d); tone(330, 0.5, 0.05 * v, 'sine', t + 0.45, 290, d); } else for (let q = 0; q < 6; q++) tone(3900, 0.04, 0.012 * v, 'square', t + q * 0.07, 3800, d);
}
/* ---------- G next to one of the legends: its blessing, once in ten minutes ---------- */
const RU_BL = { rua: ['Chạm mai rùa thần', 'Rùa Vàng ban sức khỏe: đầy máu và giáp'], voi9: ['Vuốt ve voi chín ngà', 'Voi thần tặng anh túi vàng'], ga9: ['Chào gà chín cựa', 'Gà thần gáy vang: thêm kinh nghiệm'], ngua9: ['Vuốt bờm ngựa thần', 'Ngựa thần truyền sức: chạy nhanh gấp rưỡi trong 2 phút'], lan: ['Cúi chào kỳ lân', 'Kỳ Lân ban lộc: tiền và đạn'], cao: ['Lại gần cáo chín đuôi', 'Cáo thần làm phép: xoá dấu vết, hết truy nã'] };
function ruNear() { if (!RU.on || P.car || P.downT > 0 || !P.active || P.x > 400) return null; let b = null, bd = 34 * 34; for (const a of RU.M) { if (a.fly || a.hide) continue; const d = dist2(a.x, a.y, P.x, P.y); if (d < bd) { bd = d; b = a; } } return b; }
function ruHint() { const a = ruNear(); if (!a) return null; const w = (RU.bless[a.k] || 0) - G.t; return w > 0 ? RU_SP[a.k].n + ' ĐÃ BAN PHÚC · CHỜ ' + Math.ceil(w / 60) + ' PHÚT' : clKey() + RU_BL[a.k][0].toUpperCase(); }
function ruAction() {
  const a = ruNear(); if (!a) return false; if ((RU.bless[a.k] || 0) > G.t) return true; RU.bless[a.k] = G.t + 600; toast(RU_BL[a.k][1], 4); sfxSuccess(); a.t = 3; a.st = 'idle';
  if (a.k === 'rua') { P.hp = PLAYER_HP; P.armor = Math.max(P.armor || 0, 100); } else if (a.k === 'voi9') { G.money += 300000; floatText(P.x, P.y, '+' + fmtMoney(300000), '#8fe08a'); a.tr = 1; ruSnd('voi', a); } else if (a.k === 'ga9') xpGain(120, 'gà thần'); else if (a.k === 'ngua9') RU.fast = 120; else if (a.k === 'lan') { G.money += 150000; for (const g of GUNS) if (P.ammo[g] > 0) P.ammo[g] += WEAP[g].pick; } else if (G.stars > 0) setStars(0); else xpGain(60, 'cáo thần');
  for (let k = 0; k < 26; k++) addPart('conf', P.x + rr(-10, 10), P.y + rr(-10, 10), rr(-14, 14), rr(-14, 14), 2.2, 1, { h: rr(10, 26), vh: rr(-4, 6), c: pick(['#ffe27a', '#fff', '#8ff0d0']) }); save(); return true;
}
const ruSaveData = () => ({ s: Object.keys(RU.seen), d: RU.done ? 1 : 0 });
function ruRestore(s) { RU.seen = {}; RU.bless = {}; RU.fast = 0; RU.done = !!(s && s.d); RU.A.length = 0; if (s && Array.isArray(s.s)) for (const k of s.s) if (RU_SP[k]) RU.seen[k] = 1; }
/* ---------- the clearings, trails and gates (static) ---------- */
function buildRung() {
  if (!RU.T.length) return; const dirt = mat(ruC('#7a6242'), 5), stone = mat(ruC('#8d8a7c'), 8), moss = mat(ruC('#5d6b43'), 8), wood = ruC('#5a4128');
  for (const L of RUNG_TR) for (let k = 0; k + 1 < L.length; k++) {
    const [ax, ay] = L[k], [bx, by] = L[k + 1], l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l / 11), px = -(by - ay) / l, py = (bx - ax) / l; let prev = null;
    for (let q = 0; q <= n; q++) { const t = q / n, w = 5.4 + Math.sin(q * 0.9) * 0.9, off = Math.sin(t * Math.PI * 3) * 6 * Math.sin(t * Math.PI), x = lerp(ax, bx, t) + px * off, y = lerp(ay, by, t) + py * off, at = o => { const X = x + px * o, Y = y + py * o; return [X, groundZ(X, Y) + 0.5, Y]; }, c = [at(-w), at(0), at(w)]; if (prev && !(inLandBox(x, y) && roadDist(x, y) < 3)) { const g = chunkAt(x, y).g.ground; g.quad(prev[0], c[0], c[1], prev[1], [0, 1, 0], dirt); g.quad(prev[1], c[1], c[2], prev[2], [0, 1, 0], dirt); } prev = c; }
  }
  for (const [x, y, a] of RUNG_GATE) { const ch = chunkAt(x, y), g = ch.g.solid, c = Math.cos(a), s = Math.sin(a), z = groundZ(x, y); for (const k of [-1, 1]) { const X = x - s * 19 * k, Y = y + c * 19 * k; ruTube(g, [[X, z - 6, Y, 2.4], [X, z + 30, Y, 2]], 8, wood); addCirc(X, Y, 3, 'post'); } ruTube(g, [[x + s * 25, z + 29, y - c * 25, 1.8], [x, z + 32, y, 2.1], [x - s * 25, z + 29, y + c * 25, 1.8]], 7, wood, 3); const F = Math.abs(c) > Math.abs(s) ? ['E', 'W'] : ['N', 'S']; for (const f of F) { const o = f === 'E' || f === 'S' ? 2.4 : -2.4; if (f === 'E' || f === 'W') signBoard(ch, 'RỪNG NGUYÊN SINH', '#ffe7b0', 'label', y - 17, y + 17, x + o, z + 19, z + 27, f); else signBoard(ch, 'RỪNG NGUYÊN SINH', '#ffe7b0', 'label', x - 17, x + 17, y + o, z + 19, z + 27, f); } }
  const H = ruSpot('ho'), C = ruSpot('cay'), D = ruSpot('den');
  { const g = chunkAt(H.x, H.y).g.ground, K = 40, w = a => H.c * (0.86 + 0.14 * vnoise(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9, 87)), R = (a, f, y) => [H.x + Math.cos(a) * w(a) * f, y, H.y + Math.sin(a) * w(a) * f]; for (let k = 0; k < K; k++) { const a = k / K * TAU, b = (k + 1) / K * TAU; g.quad(R(a, 0.94, 0.3), R(b, 0.94, 0.3), R(b, 1.09, 0.3), R(a, 1.09, 0.3), [0, 1, 0], mat(ruC('#a99563'), 5)); g.tri([H.x, 0.34, H.y], R(b, 0.95, 0.34), R(a, 0.95, 0.34), ruC('#1f7078'), [0, 1, 0]); }
    for (let k = 0; k < 46; k++) { const a = k * 2.4, r = H.c * (0.3 + ruH(k, 1, 88) * 0.52), x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r, s = 3 + ruH(k, 2, 88) * 3; g.cyl ? chunkAt(x, y).g.solid.cyl(x, y, 0.4, 0.8, s, 9, ruC(k % 2 ? '#3f7d3a' : '#4c8a42'), ruC(k % 2 ? '#3f7d3a' : '#4c8a42')) : 0; if (k % 4 === 0) for (let q = 0; q < 7; q++) { const b = q / 7 * TAU; ruBlade(chunkAt(x, y).g.solid, [x, 1, y], [x + Math.cos(b) * 2.4, 3.2, y + Math.sin(b) * 2.4], 0.8, [-Math.sin(b), 0, Math.cos(b)], ruC('#f29ac0')); } }
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU + ruH(k, 3, 88) * 0.2, r = H.c * 1.04, x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r, s = 5 + ruH(k, 4, 88) * 8; crown(chunkAt(x, y).g.solid, x, s * 0.3, y, s, 0.7, ruC(k % 3 ? '#7d7c70' : '#5f6f42'), k, 1, null); } }
  { const x = C.x, y = C.y, g = chunkAt(x, y).g.solid, bk = (t, a, X, Y, Z) => mul3(ruMix(ruC('#5d4a37'), ruC('#4f6532'), clamp(0.8 - Y / 90, 0.1, 0.8)), 0.75 + 0.35 * ruH(X, Y * 0.4, Z)); ruTube(g, [[x, -8, y, 40], [x + 1, 14, y, 31], [x + 3, 70, y + 2, 25], [x - 3, 150, y, 22], [x, 230, y + 3, 15], [x, 300, y, 5]], 18, bk, 4);
    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, c = Math.cos(a), s = Math.sin(a), l = 74 + ruH(k, 5, 89) * 40; ruTube(g, [[x + c * 16, 58, y + s * 16, 12, 5], [x + c * 40, 20, y + s * 40, 11, 5], [x + c * l, 1, y + s * l, 5, 3.6], [x + c * l * 1.3, -7, y + s * l * 1.3, 2]], 8, bk, 3); }
    for (let k = 0; k < 15; k++) { const a = k * 2.4, h = 170 + (k % 5) * 34, r = 62 + (k % 3) * 34, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, R = 46 + (k % 4) * 8; ruTube(g, [[x, h - 50, y, 7], [(x + X) / 2, h - 16, (y + Y) / 2, 5], [X, h, Y, 1.5]], 6, bk, 2); crown(chunkAt(X, Y).g.solid, X, h, Y, R, 0.66, ruC(k % 2 ? '#3f7030' : '#4b7d35'), k + 7, 1, 'broad'); if (k % 2) for (let q = 0; q < 4; q++) { const vx = X + (q - 1.5) * 13, vy = Y + (q % 2 ? 9 : -9); ruTube(chunkAt(vx, vy).g.solid, [[vx, h - 12, vy, 0.6], [vx + 2, h - 70, vy, 0.5], [vx, 34 + q * 12, vy, 0.2]], 4, ruC('#46602b')); } } crown(chunkAt(x, y).g.solid, x, 306, y, 62, 0.7, ruC('#4b7d35'), 3, 1, 'broad'); hgMark(x - 26, y - 26, x + 26, y + 26, 220); }
  { const x = D.x, y = D.y; for (const [dx, dy, r, h] of RU_PIL) { const X = x + dx, Y = y + dy, g = chunkAt(X, Y).g.solid; if (r > 12) { for (let q = 0; q < 7; q++) { const w = 25 - q * 2.9, z0 = q * 13 + (q ? 6 : 0); g.box(X - w, q ? z0 : -4, Y - w, X + w, z0 + 13.2, Y + w, q % 2 ? moss : stone); g.box(X - w - 1.6, z0 + 11.4, Y - w - 1.6, X + w + 1.6, z0 + 13.6, Y + w + 1.6, stone); } g.box(X - 6, 0, Y - 26, X + 6, 17, Y - 24.6, [0.05, 0.05, 0.05]); g.cone(X, Y, 96, 112, 6, 8, stone); for (let q = 0; q < 6; q++) ruTube(g, [[X - 24 + q * 9, 84 - q * 7, Y - 27, 1.4], [X - 22 + q * 9, 34, Y - 28.4, 1], [X - 24 + q * 9.4, -2, Y - 32, 1.6]], 5, ruC('#5e5136'), 2); }
      else { g.cyl(X, Y, -4, 3, r + 2, 8, stone, moss); g.cyl(X, Y, 3, h, r, 9, h > 30 ? stone : moss, stone); if (h > 30) g.cyl(X, Y, h, h + 3, r + 1.6, 8, moss, moss); } } chunkAt(x, y).g.ground.flat(x - 60, y - 50, x + 60, y + 60, 0.4, mat(ruC('#77745f'), 8)); }
}
/* ---------- the map ---------- */
const RU_MI = { rong: '🐉', phuong: '🔥', rua: '🐢', voi9: '🐘', ga9: '🐓', ngua9: '🐎', lan: '🦄', cao: '🦊' };
function ruIcon(c, x, y, s, k, seen) { c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = seen ? 1 : 0.75; c.fillStyle = '#1f5a34'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.strokeStyle = '#ffe27a'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fff'; c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(seen ? RU_MI[k] : '?', 0, 0.8); c.restore(); }
function ruMap(c, pos, S0, u, mini, mapHit) { if (!RU.T.length) return; for (const a of RU.M) { const q = a.fly ? [a.hx, a.hy] : [a.x, a.y], [x, y] = pos(q[0], q[1]); if (mini && (x < 0 || x > S0 || y < 0 || y > S0) || a.hide) continue; ruIcon(c, x, y, (mini ? 0.7 : 0.95) * u, a.k, RU.seen[a.k]); if (mapHit) mapHit(x, y, 12 * u, RU.seen[a.k] ? RU_SP[a.k].n : 'SINH VẬT TRUYỀN THUYẾT · CHƯA GẶP'); } }
