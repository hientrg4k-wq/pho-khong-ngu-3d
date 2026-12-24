'use strict';
/* =====================================================================
   CHỢ NỔI VÀ LÀNG CHÀI VỊNH NGỌC (người dùng chọn: thế giới đặc sắc hơn, phần 4)
   Cầu gỗ từ bờ đông vịnh ra sàn chợ: ghe bán trái cây, bún, cà phê; nhà bè, lồng cá, nhà hàng bè, vựa cá.
   Sáng sớm (4:30–10:30) ghe đậu kín, trưa vãn, tối lên đèn. Câu cá ở ba đầu cầu (khung MGM của 6zzk-lehoi.js),
   cá để trong giỏ, bán theo cân, nhờ nhà hàng nướng; đủ 8 loài vào sổ thì có thưởng.
   Sàn đi được là elevAdd (1i-elev.js): lan can vô hình giữ người, mặt nước ở BOAT_SEA.
   ===================================================================== */
const CN = { on: KM_ON, fish: [], book: {}, sold: 0, all: false, near: false, t: 0, boats: [], folk: [], jump: null, snd: 0, seen: 0, lk: null };
const CN_X = -600, CN_Y = 9500, CN_H = 7, CN_W = -6.6;   // the square's middle, the decks' height, the water's face
const CN_SPOT = [[-752, 9500, Math.PI, 'đầu cầu phía tây'], [-600, 9298, -Math.PI / 2, 'đầu cầu phía bắc'], [-600, 9690, Math.PI / 2, 'đầu cầu phía nam']];
// the shops: x, y where one stands to buy, what
const CN_SHOP = [{ k: 'trai', x: -628, y: 9535, bx: -628, by: 9551, a: 0, n: 'GHE TRÁI CÂY' }, { k: 'bun', x: -580, y: 9535, bx: -580, by: 9551, a: Math.PI, n: 'GHE BÚN NƯỚC' }, { k: 'cafe', x: -628, y: 9465, bx: -628, by: 9449, a: 0, n: 'GHE CÀ PHÊ' }, { k: 'vua', x: -578, y: 9468, n: 'VỰA CÁ' }, { k: 'nhahang', x: -556, y: 9600, n: 'NHÀ HÀNG BÈ' }];
const CN_HOUSE = [[-1, 9420, '#3f7f9a'], [1, 9410, '#c9574a'], [-1, 9345, '#d9a441'], [1, 9330, '#5b9a6a'], [-1, 9590, '#8a6fb0'], [-1, 9655, '#3f9a8a'], [1, 9665, '#c98a4a']];
// name, weight range (kg), price a kg, how hard it pulls, chance, night only
const CN_FISH = [
  { n: 'Cá đối', ic: '🐟', w: [0.2, 0.8], p: 60000, f: 0.5, q: 26 }, { n: 'Cá chỉ vàng', ic: '🐠', w: [0.1, 0.4], p: 120000, f: 0.4, q: 22 }, { n: 'Ghẹ xanh', ic: '🦀', w: [0.3, 1], p: 180000, f: 0.7, q: 14 }, { n: 'Cá vược', ic: '🐟', w: [1.2, 5], p: 90000, f: 1, q: 14 },
  { n: 'Mực ống', ic: '🦑', w: [0.4, 1.4], p: 200000, f: 0.7, q: 26, night: true }, { n: 'Tôm hùm', ic: '🦞', w: [0.5, 1.6], p: 400000, f: 0.9, q: 6 }, { n: 'Cá mú đỏ', ic: '🐡', w: [2, 9], p: 130000, f: 1.3, q: 6 }, { n: 'Cá ngừ đại dương', ic: '🐋', w: [18, 60], p: 40000, f: 1.7, q: 3 },
  { n: 'Chiếc dép tổ ong', ic: '🩴', w: [0.2, 0.3], p: 0, f: 0.2, q: 6, junk: true }];
const cnOpen = () => { const c = G.clock; return c >= 270 && c < 630 ? 2 : c >= 1080 || c < 60 ? 1 : 0; };   // 2 the morning market, 1 the evening lanterns
if (CN.on) {
  const o = { under: true, clear: 0, cafe: true }, H = CN_H, D = (p, w) => elevAdd(p, w, Object.assign({}, o));
  D([[-116, CN_Y, 0], [-158, CN_Y, H], [-758, CN_Y, H]], 9); D([[-628, CN_Y, H], [-572, CN_Y, H]], 42); D([[CN_X, CN_Y, H], [CN_X, 9292, H]], 8); D([[CN_X, CN_Y, H], [CN_X, 9696, H]], 8); D([[CN_X, 9600, H], [-552, 9600, H]], 14);
  for (const [s, y] of CN_HOUSE) D([[CN_X, y, H], [CN_X + s * 32, y, H]], 7);
  BOAT.docks.push({ name: 'BẾN CHỢ NỔI', beach: true, cho: true, x: -742, y: CN_Y, land: { x: -104, y: CN_Y }, berth: [{ x: -716, y: CN_Y + 24, a: Math.PI, k: 'cano' }, { x: -716, y: CN_Y - 28, a: Math.PI, k: 'thuyencau' }] });
  for (const [a, b, c, d] of [[-116, CN_Y, -758, CN_Y], [CN_X, 9292, CN_X, 9696], [CN_X, 9600, -552, 9600]]) { const l = Math.hypot(c - a, d - b); (BOAT.piers || (BOAT.piers = [])).push({ x0: a, y0: b, dx: (c - a) / l, dy: (d - b) / l, l }); }
  LAND_LABELS.push({ x: -640, y: 9440, t: 'CHỢ NỔI VỊNH NGỌC' });
}
// boats keep off the rafts, the cages and the market (6zz-thuyen.js boatHit)
function cnHit(x, y, r, put) {
  if (!CN.on || x > -380 || x < -860 || y < 9230 || y > 9760) return; const bx = (x0, y0, x1, y1) => { const px = clamp(x, x0, x1), py = clamp(y, y0, y1), dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d >= r) return; if (d > 0.01) put(r - d, dx / d, dy / d); else put(r + 4, x < (x0 + x1) / 2 ? -1 : 1, 0); };
  bx(-672, 9456, -528, 9544); for (const [s, h] of CN_HOUSE) bx(s < 0 ? -696 : -600, h - 24, s < 0 ? -600 : -504, h + 24); bx(-552, 9574, -470, 9626);
}

/* ---------- building ---------- */
function buildChoNoi() {
  if (!CN.on) return; const wood = KC('#9a7146', 10), dk = KC('#5a3f28', 10), tin = KC('#9aa3a8', 11), blue = [0.12, 0.34, 0.6, 20], H = CN_H, r = mulberry32(6060); KM.draw = true;
  const deck = (x0, y0, x1, y1, lean) => { const lx = x1 - x0 > y1 - y0; kBox(x0, H - 1.6, y0, x1, H - 0.1, y1, dk); const n = Math.round((lx ? x1 - x0 : y1 - y0) / 4.4); for (let k = 0; k < n; k++) { const u = k / n, v = (k + 0.9) / n, c = 0.86 + r() * 0.28, q = [wood[0] * c, wood[1] * c, wood[2] * c, wood[3]]; lx ? kBox(lerp(x0, x1, u), H - 0.1, y0 - 0.4, lerp(x0, x1, v), H + 0.12, y1 + 0.4, q) : kBox(x0 - 0.4, H - 0.1, lerp(y0, y1, u), x1 + 0.4, H + 0.12, lerp(y0, y1, v), q); } if (!lean) for (let u = 6; u < (lx ? x1 - x0 : y1 - y0); u += 26) for (const s of [0, 1]) { const x = lx ? x0 + u : s ? x1 : x0, y = lx ? (s ? y1 : y0) : y0 + u; kCyl(x, y, -30, H + 5.5, 0.9, 6, dk); } };
  // ramp from the shore, walkways, the square, the restaurant raft
  { const g = chunkAt(-137, CN_Y).g.solid; for (let k = 0; k < 10; k++) { const x0 = -116 - k * 4.2, z0 = k * 0.7, z1 = z0 + 0.7; g.quad([x0, z0 + 0.1, CN_Y - 9], [x0 - 4, z1 + 0.1, CN_Y - 9], [x0 - 4, z1 + 0.1, CN_Y + 9], [x0, z0 + 0.1, CN_Y + 9], [0, 1, 0], k % 2 ? wood : shade(wood, 0.9)); } }
  deck(-758, CN_Y - 9, -670, CN_Y + 9); deck(-530, CN_Y - 9, -340, CN_Y + 9); deck(-340, CN_Y - 9, -158, CN_Y + 9); deck(-670, CN_Y - 42, -530, CN_Y + 42, true); for (const u of [-670, -643, -530, -557]) for (const s of [-42, 42]) kCyl(u, CN_Y + s, -30, H + 5.5, 0.9, 6, dk); deck(CN_X - 8, 9292, CN_X + 8, CN_Y - 42); deck(CN_X - 8, CN_Y + 42, CN_X + 8, 9696); deck(-592, 9586, -470, 9626);
  for (const [s, y] of CN_HOUSE) deck(Math.min(CN_X + s * 8, CN_X + s * 40), y - 7, Math.max(CN_X + s * 8, CN_X + s * 40), y + 7);
  // rope rails along the long walk, lantern posts
  for (const w of [-9, 9]) kBox(-530, H + 4.4, CN_Y + w - 0.15, -160, H + 4.8, CN_Y + w + 0.15, KC('#d8c59a'));
  const lamp = (x, y, h) => { kCyl(x, y, H, H + h, 0.5, 5, dk); kBox(x - 0.3, H + h - 1, y - 3, x + 0.3, H + h - 0.4, y + 3, dk); for (const s of [-3, 3]) kGlow(x - 1.1, H + h - 5, y + s - 1.1, x + 1.1, H + h - 1.6, y + s + 1.1, s > 0 ? [1, 0.42, 0.2] : [1, 0.78, 0.36]); };
  CN.lamps = [[-664, 9464], [-664, 9536], [-536, 9464], [-536, 9536], [-740, 9507], [-420, 9507], [-330, 9493], [-210, 9507], [-593, 9304], [-593, 9684], [-593, 9380]]; for (const [x, y] of CN.lamps) lamp(x, y, 24);
  // floating houses: drums under the raft, a hut with a tin roof, a porch with nets, washing, pots, a television mast
  CN_HOUSE.forEach(([s, y, col], i) => {
    const c = CN_X + s * 68, X = (a, b) => [Math.min(c + s * a, c + s * b), Math.max(c + s * a, c + s * b)], Bx = (a, z0, b0, b, z1, b1, k) => { const q = X(a, b); kBox(q[0], z0, y + b0, q[1], z1, y + b1, k); }, paint = KC(col, 10), lite = KC(col, 11).map((v, j) => j < 3 ? Math.min(1, v * 1.25) : v);
    deck(...[X(-28, 28)[0], y - 24, X(-28, 28)[1], y + 24], true); for (let k = -24; k <= 24; k += 8) for (const b of [-22, 22]) kCyl(c + k, y + b, -9.5, H - 1.6, 3.2, 8, blue);
    Bx(-12, H, -17, 24, H + 24, -16, paint); Bx(-12, H, 16, 24, H + 24, 17, paint); Bx(23, H, -17, 24, H + 24, 17, paint); Bx(-12, H, -17, -11, H + 24, -5, lite); Bx(-12, H, 5, -11, H + 24, 17, lite); Bx(-12, H + 19, -5, -11, H + 24, 5, lite); Bx(-11, H + 0.2, -16, 23, H + 0.4, 16, KC('#7a5a3a', 10));
    { const g = chunkAt(c, y).g.solid, q = X(-22, 27), zt = H + 33, ze = H + 23; g.quad([q[0], ze, y - 21], [q[1], ze, y - 21], [q[1], zt, y], [q[0], zt, y], [0, 0.9, -0.4], tin); g.quad([q[0], ze, y + 21], [q[1], ze, y + 21], [q[1], zt, y], [q[0], zt, y], [0, 0.9, 0.4], shade(tin, 0.88)); g.quad([q[0], ze - 0.3, y - 21], [q[1], ze - 0.3, y - 21], [q[1], zt - 0.3, y], [q[0], zt - 0.3, y], [0, -0.9, 0.4], dk); g.quad([q[0], ze - 0.3, y + 21], [q[1], ze - 0.3, y + 21], [q[1], zt - 0.3, y], [q[0], zt - 0.3, y], [0, -0.9, -0.4], dk); for (const e of [c + s * -12, c + s * 24]) g.tri([e, H + 24, y - 17], [e, H + 24, y + 17], [e, H + 32, y], paint, [e < c ? -1 : 1, 0, 0]); }
    for (const b of [-18, 18]) kCyl(c - s * 21, y + b, H, H + 24, 0.6, 5, dk); kGlow(c + s * 2 - 1, H + 18, y - 1, c + s * 2 + 1, H + 20, y + 1, [1, 0.8, 0.45]); kGlow(c - s * 5 - 4, H + 9, y - 17.2, c - s * 5 + 4, H + 16, y - 17, [1, 0.72, 0.35]); kGlow(c + s * 8 - 4, H + 9, y + 17, c + s * 8 + 4, H + 16, y + 17.2, [1, 0.72, 0.35]);
    // bed, shelf, chest, pots inside; crates, floats, a net on the porch rail
    Bx(9, H, 6, 22, H + 4, 15, KC('#a97c4a', 10)); Bx(9, H + 4, 6, 22, H + 4.8, 15, KC(['#c94f4f', '#4f79c9', '#cfae4f'][i % 3])); Bx(18, H, -15, 22, H + 13, -6, dk); Bx(18, H + 7, -14, 20, H + 10, -9, [0.08, 0.09, 0.1, 21]); Bx(-9, H, -15, -2, H + 5, -10, KC('#7d8a92', 18)); kCyl(c - s * 5, y - 12, H + 5, H + 7.6, 1.8, 9, [0.72, 0.73, 0.75, 18]);
    for (let k = 0; k < 3; k++) kCyl(c - s * (17 + k * 2.2), y + 14 - k * 4.6, H, H + 3.4, 1.7, 8, [blue, KC('#d9843a'), KC('#e9e4d8')][k]); for (let k = 0; k < 5; k++) chunkAt(c, y).g.solid.ico(c - s * (15 + k * 2), H + 1.1, y - 15 + (k % 2) * 2, 1.3, KC(k % 2 ? '#e2632f' : '#f0ede4'), 1);
    kBox(c - 24, H + 17, y + (i % 2 ? -23 : 23) - 0.1, c + 24, H + 17.2, y + (i % 2 ? -23 : 23) + 0.1, dk); for (let k = 0; k < 6; k++) kBox(c - 20 + k * 7, H + 9.5 + (k % 2) * 2, y + (i % 2 ? -23 : 23) - 0.15, c - 15 + k * 7, H + 17, y + (i % 2 ? -23 : 23) + 0.15, KC(['#e8e2d2', '#c2574a', '#4a7fa8', '#e0b64a', '#6aa06a', '#d77fa0'][(k + i) % 6]));
    kCyl(c + s * 20, y - 10, H + 24, H + 46, 0.35, 4, KMC.steel); for (const z of [40, 43]) kBox(c + s * 20 - 5, H + z, y - 10.2, c + s * 20 + 5, H + z + 0.4, y - 9.8, KMC.steel);
    // fish cages beside: planks round squares of dark water
    const cx = c + s * 58; if (cx > -790 && cx < -400) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const x0 = cx - 24 + a * 24, y0 = y - 24 + b * 24; for (const q of [[x0, y0, x0 + 24, y0 + 2.4], [x0, y0, x0 + 2.4, y0 + 24], [x0, y0 + 21.6, x0 + 24, y0 + 24], [x0 + 21.6, y0, x0 + 24, y0 + 24]]) kBox(q[0], -6.4, q[1], q[2], -4, q[3], wood); kBox(x0 + 2.4, -6.7, y0 + 2.4, x0 + 21.6, -6.4, y0 + 21.6, [0.05, 0.2, 0.22, 20]); (CN.cage || (CN.cage = [])).push([x0 + 12, y0 + 12]); }
  });
  // the fish trader: an awning, scales, trays of ice with fish, tanks
  { const x = -560, y = 9462; for (const [a, b] of [[-22, -4], [22, -4], [-22, 14], [22, 14]]) kCyl(x + a, y + b - 2, H, H + 27, 0.6, 5, dk); const g = chunkAt(x, y).g.solid; g.quad([x - 26, H + 29, y - 9], [x + 26, H + 29, y - 9], [x + 26, H + 25, y + 16], [x - 26, H + 25, y + 16], [0, 1, 0.15], KC('#2f6f9f', 20)); g.quad([x - 26, H + 28.8, y - 9], [x + 26, H + 28.8, y - 9], [x + 26, H + 24.8, y + 16], [x - 26, H + 24.8, y + 16], [0, -1, 0], KC('#8fb4cc', 20)); for (let k = 0; k < 4; k++) { const X = x - 18 + k * 11; kBox(X, H, y - 6, X + 9, H + 7, y + 1, KC('#5f7d90', 20), false, KC('#e8f2f6', 20)); for (let f = 0; f < 4; f++) chunkAt(X, y).g.solid.ico(X + 1.6 + f * 1.9, H + 7.5, y - 2.5, 1.5, KC(['#8fa3b0', '#d9a24a', '#c95a42', '#6d7f92'][k], 18), 0.45); } kCyl(x + 24, y + 6, H, H + 10, 3, 10, KMC.steel); kBox(x + 21, H + 10, y + 3, x + 27, H + 10.6, y + 9, KMC.steel); kBox(x - 15, H + 18.4, y + 15.6, x + 15, H + 25.4, y + 16.1, KC('#2f6f9f', 20)); signBoard(chunkAt(x, y + 16), 'VỰA CÁ', '#ffe08a', 'label', x - 14, x + 14, y + 16.3, H + 19, H + 25, 'S'); }
  // the restaurant: posts, a palm-leaf roof with raised corners, red lanterns, tables
  { const x0 = -536, x1 = -474, y0 = 9582, y1 = 9630; for (const x of [x0 + 3, x1 - 3]) for (const y of [y0 + 6, y1 - 6]) kCyl(x, y, H, H + 26, 1, 7, KMC.red); kRoof(x0 - 3, y0, x1 + 3, y1, H + 25, 13, 4, KC('#8a6a42', 9)); kBox(x1 - 16, H, y0 + 8, x1 - 14, H + 9, y1 - 8, KC('#6b432a', 10), false, KC('#c9a26a', 10)); for (const [x, y] of [[-524, 9595], [-524, 9617], [-502, 9595], [-502, 9617]]) { kBox(x - 6, H + 6.6, y - 5, x + 6, H + 7.4, y + 5, KC('#b5834e', 10)); for (const a of [-4, 4]) kBox(x + a - 0.5, H, y - 0.5, x + a + 0.5, H + 6.6, y + 0.5, dk); for (const b of [-8, 8]) kCyl(x, y + b, H, H + 4, 1.8, 8, KC('#d0453a', 20)); } for (let k = 0; k < 5; k++) kGlow(x0 + 6 + k * 12.4, H + 18.5, y0 + 4, x0 + 9 + k * 12.4, H + 23, y0 + 7, [1, 0.25, 0.14]); kBox(x0 - 3.7, H + 17, 9589, x0 - 3.2, H + 24.6, 9623, KC('#5a2a18', 10)); signBoard(chunkAt(x0 - 5, 9606), 'NHÀ HÀNG BÈ', '#ffe08a', 'label', 9590, 9622, x0 - 4, H + 17.5, H + 24, 'W'); }
  // the gate on the shore
  for (const s of [-1, 1]) kCyl(-112, CN_Y + s * 13, 0, 34, 1.4, 8, KMC.red); kBox(-113.4, 27, CN_Y - 17, -110.6, 36, CN_Y + 17, KC('#2f6f9f', 20)); signBoard(chunkAt(-110, CN_Y), 'CHỢ NỔI VỊNH NGỌC', '#ffe08a', 'label', CN_Y - 16, CN_Y + 16, -110.4, 27.6, 35.4, 'E'); kFlat(-116, CN_Y - 9, -40, CN_Y + 9, 0.4, KMC.pave);
  KM.draw = false;
}
function cnInit() {
  if (IM.cnSam) return; const W = [1, 1, 1], wood = rgb01('#8a6236'), S = [[-28, 1.2, 0.7, 7.4, 2.2], [-17, 5.2, 3, 4, 0.4], [12, 5.4, 3.2, 3.8, 0.2], [28, 0.7, 0.4, 8, 3]], mk = (k, n, f) => { const g = new Geo(); f(g); IM[k] = glInst(g, n); };
  mk('cnSam', 40, g => { boatHull(g, S, W, wood, 1.6); for (const x of [-15, -3, 10]) g.box(x - 1.4, 3, -4.6, x + 1.4, 3.6, 4.6, [0.55, 0.38, 0.22]); g.box(24.5, 5, -0.9, 27, 5.9, 0.9, [0.8, 0.15, 0.1]); for (const s of [-1, 1]) g.ico(21, 5.1, s * 2.4, 0.9, [0.95, 0.95, 0.9], 1); });
  mk('cnMui', 24, g => { const n = 9; for (let k = 0; k < n; k++) { const a = k / n * Math.PI, b = (k + 1) / n * Math.PI, P = (t, x, q) => [x, 3.4 + Math.sin(t) * 13 * q, Math.cos(t) * 5.8 * q], c = k % 2 ? [0.62, 0.5, 0.32] : [0.54, 0.43, 0.27], m = [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)]; g.quad(P(a, -12, 1), P(a, 6, 1), P(b, 6, 1), P(b, -12, 1), m, c); g.quad(P(a, -12, 0.96), P(b, -12, 0.96), P(b, 6, 0.96), P(a, 6, 0.96), m.map(v => -v), [0.3, 0.23, 0.15]); } });
  // the pole with what is for sale hanging from it
  mk('cnBeo', 24, g => { g.cyl(19, 0, 2, 38, 0.35, 5, [0.75, 0.62, 0.36]); g.box(12.5, 36, -0.2, 21, 36.4, 0.2, [0.75, 0.62, 0.36]); [[0.95, 0.72, 0.15], [0.3, 0.55, 0.2], [0.85, 0.25, 0.4], [0.9, 0.5, 0.15]].forEach((c, k) => { g.box(13.2 + k * 1.9, 33.6 - k % 2 * 2, -0.05, 13.3 + k * 1.9, 36, 0.05, [0.3, 0.25, 0.2]); g.ico(13.2 + k * 1.9, 32.6 - k % 2 * 2, 0, 1.4, c, 1.2); }); });
  const pile = (k, col, r, sy, leaf) => mk('cnF' + k, 30, g => { const H = mulberry32(k * 31 + 7); for (const [n, y, w] of [[9, 0.8, 1], [5, 0.8 + r * 1.35, 0.6], [2, 0.8 + r * 2.6, 0.3]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + y, q = i % 3 === 2 ? 0.4 : 1, x = Math.cos(a) * 4 * w * q, z = Math.sin(a) * 3 * w * q, c = 0.85 + H() * 0.3; g.ico(x, 1.6 + y, z, r, col.map(v => v * c), sy); if (leaf) g.ico(x, 1.6 + y + r * 1.4, z, r * 0.55, [0.25, 0.5, 0.2], 1.5); } });
  pile(0, [0.96, 0.7, 0.16], 1.15, 0.9); pile(1, [0.18, 0.42, 0.16], 1.7, 0.9); pile(2, [0.88, 0.2, 0.42], 1.2, 1.1, true); pile(3, [0.82, 0.55, 0.15], 1.25, 1.35, true); pile(4, [0.55, 0.72, 0.3], 1.5, 0.85);
  mk('cnRod', 2, g => { g.cyl(0, 0, 0, 34, 0.22, 5, [0.35, 0.22, 0.12], [0.8, 0.7, 0.5]); g.cyl(0, 0, 3, 5, 0.55, 6, [0.15, 0.15, 0.17]); }); mk('cnLine', 2, g => { g.box(-0.05, 0, -0.05, 0.05, 1, 0.05, [0.95, 0.95, 0.95]); }); mk('cnBob', 2, g => { g.ico(0, 0, 0, 0.8, [0.95, 0.2, 0.12], 1); g.ico(0, 0.7, 0, 0.6, [1, 1, 1], 1); });
  mk('cnFish', 14, g => { kEll(g, 0, 0, 0, 3, 1.1, 0.6, W, 10, 6); for (const n of [1, -1]) { g.tri([-2.6, 0, 0], [-4.6, 1.3, 0], [-4.6, -1.3, 0], [0.8, 0.8, 0.8], [0, 0, n]); g.tri([0.6, 0.9, 0], [-1, 0.9, 0], [-0.8, 2, 0], [0.8, 0.8, 0.8], [0, 0, n]); } });
  mk('cnPad', 24, g => { g.cyl(0, 0, -9, 10, 0.25, 5, [0.6, 0.42, 0.24]); g.box(-1, -14, -0.2, 1, -8, 0.2, [0.6, 0.42, 0.24]); });
}
// the market's boats: rows either side of the walk, some paddling about
function cnLay() {
  CN.lk = 1; const r = mulberry32(4242), L = []; for (const [x0, y0] of [[-800, 9560], [-800, 9640], [-800, 9390], [-800, 9310]]) for (let k = 0; k < 3; k++) L.push({ x: x0 + k * 62 - 40 + r() * 14, y: y0 + r() * 22, a: r() * 1.2 - 0.6 + (r() < 0.5 ? Math.PI : 0) });
  for (const [x, y] of [[-690, 9562], [-505, 9562], [-500, 9440], [-450, 9470]]) L.push({ x, y, a: r() * TAU }); CN.boats = L.map((b, i) => Object.assign(b, { f: [i % 5, (i * 3 + 1) % 5, (i * 2 + 3) % 5], c: [0.55 + r() * 0.45, 0.4 + r() * 0.4, 0.3 + r() * 0.4], mui: i % 3 === 0, ph: r() * 9, late: i % 4 === 0, look: vnDress('baba'), buy: i % 2 ? vnDress(i % 4 === 1 ? 'old' : 'baba') : null }));
  CN.mv = [[-880, 9480, 34], [-470, 9530, 24], [-890, 9620, 40]].map(([x, y, q], i) => ({ x, y, q, f: [i, i + 2, 4], c: [0.5, 0.6 + i * 0.1, 0.65], look: vnDress('baba'), ph: i * 2 }));
  CN.shop = CN_SHOP.map((s, i) => ({ look: i === 4 ? vnDress('aodai') : vnDress('baba'), c: [[0.9, 0.5, 0.35], [0.45, 0.65, 0.75], [0.6, 0.45, 0.35]][i] || [1, 1, 1] }));
  const o = n => vnDress(n); CN.folk = [{ x: -650, y: 9486, a: -0.4, look: o('old'), act: 'talk' }, { x: -642, y: 9481, a: 2.6, look: o('baba'), act: 'talk' }, { x: -547, y: 9520, a: 2, look: o('baba'), act: 'hands' }, { x: -607, y: 9640, a: 0.2, look: FISHER[0], act: 'hands' }, { x: -640, y: 9414, a: 0, look: FISHER[1] || FISHER[0], act: 'hands' }, { x: -560, y: 9324, a: 3, look: o('old'), act: 'talk' }, { x: -640, y: 9348, a: 0.3, look: o('baba'), act: 'serve' }, { x: -636, y: 9594, a: 0, look: o('old'), act: null }, { x: -562, y: 9668, a: 3, look: FISHER[0], act: 'hands' }];
  CN.kid = { look: { shirt: '#e0a27a', pants: '#2f6fb0', skin: '#b9875f', hair: '#15100c', hat: false }, t: 0 };
}

/* ---------- fishing ---------- */
const cnNight = () => dayInfo().dark > 0.3;
function cnPick(far) { const nt = cnNight(), L = CN_FISH.filter(f => !f.night || nt), w = f => f.q * (f.junk ? 1 - far * 0.7 : f.q < 10 ? 0.4 + far * 1.8 : 1) * (f.night ? 1.4 : 1); let s = L.reduce((a, f) => a + w(f), 0) * Math.random(); for (const f of L) if ((s -= w(f)) <= 0) return f; return L[0]; }
function cnFishing(i) {
  const s = CN_SPOT[i], ca = Math.cos(s[2]), sa = Math.sin(s[2]); if (CN.fish.length >= 12) { toast('Giỏ đầy 12 con rồi · mang tới VỰA CÁ bán đi'); return; }
  const o = mgStart({ x: s[0], y: s[1], a: s[2], ez: CN_H, keepZ: true, st: 0, far: 0, pw: 0, back: false }); CAM.yaw = s[2]; CAM.pitch = 0.16; CN.rod = o; toast('CÂU CÁ · ' + (IN.touch ? 'chạm' : 'bấm G') + ' để quăng, phao chìm thì giật, rồi kéo từ từ kẻo đứt dây', 5);
  const at = d => [s[0] + ca * d, s[1] + sa * d];
  o.end = () => { CN.rod = null; }; o.bx = s[0] + ca * 14; o.by = s[1] + sa * 14; o.bz = CN_W + 10;
  o.tick = dt => {
    if (o.st === 0) { o.pw = 0.5 - 0.5 * Math.cos(o.t * 2.6); return; } if (o.st === 1) { o.fl += dt * 1.5; const k = Math.min(1, o.fl), p = at(14 + (o.d - 14) * k); o.bx = p[0]; o.by = p[1]; o.bz = lerp(CN_H + 22, CN_W + 0.4, k) + Math.sin(k * Math.PI) * 26; if (k >= 1) { o.st = 2; o.w = rr(2.2, 7); cnSplash(o.bx, o.by, 6); } }
    else if (o.st === 2) { o.w -= dt; o.bz = CN_W + 0.4 + Math.sin(o.t * 2) * 0.3 - (o.w < 1.2 && o.w > 0 && Math.sin(o.w * 21) > 0.7 ? 0.7 : 0); if (o.w <= 0) { o.st = 3; o.bt = 1.15; o.k = cnPick(o.far); cnSplash(o.bx, o.by, 8); if (AU.ctx) tone(180, 0.12, 0.25, 'sine', 0, -90); } }
    else if (o.st === 3) { o.bz = CN_W - 2.2; if ((o.bt -= dt) <= 0) { o.st = 2; o.w = rr(2.5, 6); toast('Giật chậm quá, cá rỉa mất mồi!', 2); } }
    else if (o.st === 4) {
      o.pull = Math.max(0, o.pull - dt * 1.6); o.ru -= dt; if (o.ru <= 0) { o.run = !o.run; o.ru = o.run ? rr(0.5, 1.1) * (0.6 + o.k.f * 0.4) : rr(0.8, 1.8); }
      o.ten += ((o.run ? 0.34 * o.k.f : 0) - 0.36) * dt; o.ten = Math.max(0, o.ten); o.dd += (o.run ? 13 * o.k.f * (1 - o.ten * 0.6) : 0) * dt; o.slack = o.ten < 0.04 ? o.slack + dt : 0; const p = at(12 + o.dd), w = Math.sin(o.t * 3) * 5; o.bx = p[0] - sa * w; o.by = p[1] + ca * w; o.bz = CN_W - 0.6; if (Math.random() < dt * (o.run ? 12 : 4)) cnSplash(o.bx, o.by, 2);
      if (o.ten >= 1) { nz(0.12, 3800, 0.3, 'highpass', 1); toast('Kéo căng quá, đứt dây rồi! Cá vùng thì nghỉ tay một nhịp', 3); o.st = 0; o.t = 0.3; } else if (o.slack > 2.6 || o.dd > 150) { toast('Dây chùng, cá tuột mất rồi!', 2.5); o.st = 0; o.t = 0.3; } else if (o.dd <= 0) cnCatch(o);
    }
  };
  o.hit = () => {
    if (o.st === 0) { o.far = o.pw; o.d = 40 + o.pw * 70; o.st = 1; o.fl = 0; nz(0.25, 1400, 0.14, 'bandpass', 1); CLP.act = 'chop'; CLP.actT = 0.4; } else if (o.st === 2) { o.st = 0; toast('Chưa cắn câu đã giật · chờ phao chìm hẳn', 2); }
    else if (o.st === 3) { o.st = 4; o.dd = o.d - 12; o.ten = 0.35; o.slack = 0; o.run = true; o.ru = 0.7; o.pull = 1; tone(520, 0.1, 0.2, 'triangle'); } else if (o.st === 4) { o.dd -= (o.run ? 3.4 : 8.5) / (0.75 + o.k.f * 0.35); o.ten += (o.run ? 0.17 : 0.085) * (0.7 + o.k.f * 0.3); o.pull = 1; nz(0.04, 2600, 0.08, 'bandpass', 4); }
  };
  o.hint = () => clKey() + ['QUĂNG CÂU', '...', 'CHỜ CÁ CẮN', 'GIẬT!', o.run ? 'CÁ VÙNG · NGHỈ TAY' : 'KÉO!'][o.st] + ' · ESC: THÔI';
  o.draw = (c, W, H) => {
    const w = Math.min(320, W * 0.7), x = W / 2 - w / 2, y = H * 0.2; if (o.st === 0) { mgText(c, 'LỰC QUĂNG · càng xa càng dễ có cá quý', W / 2, y - 20, 16); mgBar(c, x, y, w, 14, o.pw, o.pw > 0.85 ? '#ffd34d' : '#5fc4ff'); } else if (o.st === 2) mgText(c, 'Chờ phao chìm...', W / 2, y, 18, '#cfeaff'); else if (o.st === 3) mgText(c, 'CẮN CÂU! GIẬT!', W / 2, y, 34, '#ffd34d');
    else if (o.st === 4) { mgText(c, o.run ? 'CÁ VÙNG! NGHỈ TAY' : 'KÉO!', W / 2, y - 24, 24, o.run ? '#ff7a5a' : '#8fe07a'); mgBar(c, x, y, w, 16, o.ten, o.ten > 0.75 ? '#ff4a3a' : o.ten > 0.5 ? '#ffb347' : '#7ad06a'); mgText(c, 'độ căng dây', x + w / 2, y + 8, 12); mgBar(c, x, y + 30, w, 10, 1 - o.dd / 120, '#5fc4ff'); mgText(c, 'còn ' + Math.max(0, o.dd / 10).toFixed(0) + ' m', x + w / 2, y + 52, 14); }
    mgText(c, '🧺 ' + CN.fish.length + '/12', W / 2, H * 0.2 + 82, 16);
  };
}
function cnSplash(x, y, n) { for (let k = 0; k < n; k++) addPart('smoke', x, y, rr(-10, 10), rr(-10, 10), rr(0.25, 0.5), rr(0.5, 1.2), { h: CN_W + 1, vh: rr(6, 18), c: [0.45, 0.55, 0.6] }); if (n > 4) nz(0.18, 1100, 0.18 * vol(x, y), 'bandpass', 0.8); }
function cnCatch(o) {
  const f = o.k, w = +(rr(f.w[0], f.w[1]) * (0.8 + o.far * 0.4)).toFixed(1) || 0.1, i = CN_FISH.indexOf(f); o.st = 0; o.t = 0; cnSplash(o.bx, o.by, 9); CN.show = { i, t: 2.4 };
  if (f.junk) { toast('🩴 Câu được một chiếc dép tổ ong! Ném trả lại biển...', 3); return; } const old = CN.book[i] || 0; CN.book[i] = Math.max(old, w); CN.fish.push({ i, w }); bigMsg(f.ic + ' ' + f.n + ' ' + String(w).replace('.', ',') + ' kg', !old ? 'Loài mới! Sổ cá ' + cnKinds() + '/8' : w > old ? 'Kỷ lục mới của anh!' : 'Giỏ cá ' + CN.fish.length + '/12'); sfxCash(); xpGain(8 + Math.round(f.f * 8), 'câu cá');
  if (cnKinds() === 8 && !CN.all) { CN.all = true; G.money += 500000; setTimeout(() => toast('Đủ 8 loài cá vịnh Ngọc! Hội làng chài thưởng 500.000₫', 6), 2500); xpGain(150, 'đủ sổ cá'); } save();
}
const cnKinds = () => CN_FISH.filter((f, i) => !f.junk && CN.book[i]).length, cnWant = () => LH.day * 5 % 8, cnPrice = f => Math.round(f.w * CN_FISH[f.i].p * (f.i === cnWant() ? 2 : 1) / 1000) * 1000;

/* ---------- key G ---------- */
function cnAt() {
  if (!CN.on || !CN.near || !P.active || P.car || P.downT > 0 || G.over || ZG.on || CLP.sit || MGM.on || (P.ez || 0) < 4) return null; const n = (x, y, r) => dist2(P.x, P.y, x, y) < r * r;
  for (let i = 0; i < 3; i++) if (n(CN_SPOT[i][0], CN_SPOT[i][1], 13)) return { k: 'cau', i }; for (const s of CN_SHOP) if (n(s.x, s.y, 17) && (s.k === 'vua' || s.k === 'nhahang' || cnShopOn(s))) return { k: s.k, s }; return null;
}
const cnShopOn = s => s.k === 'cafe' || G.clock >= 270 && G.clock < 1320;
function cnHint() { const a = cnAt(); return a ? clKey() + { cau: 'CÂU CÁ', trai: 'MUA TRÁI CÂY', bun: 'ĂN BÚN NƯỚC TRÊN GHE', cafe: 'MUA CÀ PHÊ GHE', vua: 'BÁN CÁ · ' + CN.fish.length + ' CON TRONG GIỎ', nhahang: 'NHÀ HÀNG BÈ' }[a.k] : null; }
function cnEat(p, h, msg, act) { if (!clPay(p)) return; clHeal(h); CLP.act = act || 'eat'; CLP.actT = 2.2; toast(msg, 3); }
function cnAction() {
  const a = cnAt(); if (!a) return false; if (a.k === 'cau') { cnFishing(a.i); return true; }
  if (a.k === 'trai') { const L = [['Xoài cát', 20000, 0.25], ['Thanh long', 30000, 0.35], ['Dưa hấu nguyên quả', 40000, 0.5]]; storyChoice('GHE TRÁI CÂY', 'Trái cây mới hái chở ra từ đêm qua', L.map(q => q[0] + ' (' + fmtMoney(q[1]) + ', hồi ' + q[2] * 100 + '% máu)').concat(['Trả giá: "Một nửa thôi dì ơi!"', 'Thôi']), i => { if (i < 3) cnEat(L[i][1], L[i][2], L[i][0] + ' ngọt lịm!'); else if (i === 3) { if (CN.hag === LH.day) toast('Dì bán hàng lườm: "Trả giá một lần thôi con!"', 3); else { CN.hag = LH.day; if (Math.random() < 0.55) cnEat(10000, 0.35, 'Dì cười xòa: "Thôi mở hàng, lấy đi con!" · xoài nửa giá'); else toast('"Có mười nghìn mà đòi ăn xoài à?" · cả chợ cười ồ', 3.5); } } }); }
  else if (a.k === 'bun') storyChoice('GHE BÚN NƯỚC', 'Nồi nước dùng sôi sùng sục giữa lòng ghe', ['Bún cá (35.000₫, hồi 50% máu)', 'Bún hải sản đầy đủ (60.000₫, hồi 90% máu)', 'Thôi'], i => { if (i === 0) cnEat(35000, 0.5, 'Ngồi mép sàn, chan nước nóng, sóng đung đưa'); else if (i === 1) cnEat(60000, 0.9, 'Tôm, mực, ghẹ đầy ắp tô!'); });
  else if (a.k === 'cafe') { if (clPay(15000)) { clHeal(0.15); CLP.act = 'drink'; CLP.actT = 2; P.stam = 1; toast('Cà phê ghe đậm đặc, tỉnh cả người', 3); } }
  else if (a.k === 'vua') { const T = CN.fish.reduce((s, f) => s + cnPrice(f), 0), W = CN_FISH[cnWant()]; if (!CN.fish.length) { storyChoice('VỰA CÁ', 'Hôm nay cần ' + W.ic + ' ' + W.n + ' · trả GẤP ĐÔI', ['Xem sổ cá (' + cnKinds() + '/8 loài)', 'Thôi'], i => { if (i === 0) cnBook(); }); return true; }
    storyChoice('VỰA CÁ', 'Hôm nay cần ' + W.ic + ' ' + W.n + ' (gấp đôi) · giỏ: ' + CN.fish.map(f => CN_FISH[f.i].ic + String(f.w).replace('.', ',')).join(' '), ['Bán cả giỏ (' + fmtMoney(T) + ')', 'Xem sổ cá (' + cnKinds() + '/8 loài)', 'Thôi'], i => { if (i === 0) { G.money += T; CN.sold += T; CN.fish = []; sfxCash(); floatText(P.x, P.y, '+' + fmtMoney(T), '#7ad06a'); xpGain(10, 'bán cá'); save(); } else if (i === 1) cnBook(); }); }
  else { const f = CN.fish.length ? CN.fish.reduce((a2, b) => cnPrice(b) > cnPrice(a2) ? a2 : b) : null; storyChoice('NHÀ HÀNG BÈ', 'Hải sản bắt dưới lồng, nướng ngay trên bè', ['Lẩu hải sản (150.000₫, hồi đầy máu)', f ? 'Nhờ nướng ' + CN_FISH[f.i].n + ' trong giỏ (20.000₫, hồi đầy máu)' : 'Nhờ nướng cá (chưa có cá trong giỏ)', 'Thôi'], i => { if (i === 0) cnEat(150000, 1, 'Nồi lẩu nghi ngút giữa vịnh, no căng!'); else if (i === 1) { if (!f) toast('Ra đầu cầu câu vài con đã'); else if (clPay(20000)) { CN.fish.splice(CN.fish.indexOf(f), 1); clHeal(1); CLP.act = 'eat'; CLP.actT = 2.5; toast('Cá tự tay câu, nướng than hoa: ngon nhất trần đời!', 4); xpGain(15, 'ăn cá tự câu'); } } }); }
  return true;
}
function cnBook() { setTimeout(() => storyChoice('SỔ CÁ VỊNH NGỌC · ' + cnKinds() + '/8', CN_FISH.filter(f => !f.junk).map((f, i) => CN.book[i] ? f.ic + ' ' + f.n + ' ' + String(CN.book[i]).replace('.', ',') + ' kg' : '❔ ' + (f.night ? 'chỉ cắn ban đêm' : f.q < 7 ? 'quăng thật xa mới có' : 'chưa câu được')).join(' · '), ['Đóng sổ'], () => {}), 30); }

/* ---------- every frame ---------- */
function cnTick(dt) {
  if (!CN.on) return; CN.near = dist2(P.x, P.y, CN_X, CN_Y) < 900 * 900; if (!CN.near) return; CN.t += dt; if (!CN.lk) cnLay(); if (CN.show && (CN.show.t -= dt) <= 0) CN.show = null;
  if (!CN.seen && (P.ez || 0) > 4 && dist2(P.x, P.y, CN_X, CN_Y) < 90 * 90) { CN.seen = 1; bigMsg('CHỢ NỔI VỊNH NGỌC', 'Đông nhất lúc 4:30–10:30 sáng · câu cá ở ba đầu cầu'); xpGain(30, 'khám phá chợ nổi'); }
  const V = vol(CN_X, CN_Y); if (V > 0.03 && AU.ctx && (CN.snd -= dt) <= 0) { CN.snd = rr(0.7, 1.8); nz(0.6, 420, 0.07 * V, 'lowpass', 0.6); if (cnOpen() === 2) for (let k = 0; k < 3; k++) tone(rr(170, 330), 0.12, 0.03 * V, 'triangle', k * 0.11, rr(-40, 40)); }
  // a boy running off the porch into the water, again and again
  const K = CN.kid; if (K) { const was = K.t; K.t = (K.t + dt) % 9; if (was < 1.55 && K.t >= 1.55 && G.clock > 420 && G.clock < 1080) cnSplash(-566, 9382, 10); }
  if (CN.cage && !CN.jump && Math.random() < dt * 0.8) { const c = pick(CN.cage); CN.jump = { x: c[0], y: c[1], t: 0, a: rr(0, TAU) }; } if (CN.jump && (CN.jump.t += dt) > 0.8) { cnSplash(CN.jump.x, CN.jump.y, 3); CN.jump = null; }
}
function cnBoat(b, x, y, a, z, see) {
  const roll = Math.sin(G.t * 1.1 + b.ph) * 0.035; instPush(IM.cnSam, x, z, y, a, Math.sin(G.t * 0.9 + b.ph) * 0.02, roll, 1, ...b.c, 0); const ca = Math.cos(a), sa = Math.sin(a), at = (u, w) => [x + ca * u - sa * w, y + sa * u + ca * w]; if (b.mui) instPush(IM.cnMui, x, z, y, a, 0, roll, 1, 1, 1, 1, 0);
  (b.mui ? [13] : [13, 4, -6]).forEach((u, i) => { const p = at(u, 0); instPush(IM['cnF' + b.f[i]], p[0], z + 1, p[1], a + i, 0, 0, 0.95, 1, 1, 1, 0); }); if (see) { const p = at(-17, 0); castP(b.look, p[0], p[1], a, 0, false, { pose: 'pass', y: CL_SY(4), ez: z + 1.4, noSh: true, act: b.mvg ? null : 'hands' }); } return at;
}
function drawChoNoi() {
  if (!CN.on || !CN.lk || dist2(cam.x, cam.y, CN_X, CN_Y) > 1300 * 1300) return; cnInit(); const op = cnOpen(), dark = clamp(dayInfo().dark / 0.7, 0, 1), sea = BOAT_SEA, see = (x, y, r) => inView(x, y, r), bob = p => sea + Math.sin(G.t * 1.2 + p) * 0.4, close = (x, y) => dist2(cam.x, cam.y, x, y) < (LOWEND ? 260 : 460) ** 2;
  const glow = (x, z, y, s, c, a) => qPush(QB.billA, x, z, y, s, ...atCell(AT.soft), 0, 1, c[0], c[1], c[2], a), pool = (x, z, y, s, c, a) => qPush(QB.decA, x, z, y, 0, s, s, ...atCell(AT.pool), c[0], c[1], c[2], a), WM = [1, 0.62, 0.26];
  // moored boats: all of them in the morning, every fourth one later on, with a lantern after dark
  CN.boats.forEach((b, i) => { if (op !== 2 && !b.late || !see(b.x, b.y, 40)) return; const z = bob(b.ph), at = cnBoat(b, b.x, b.y, b.a, z, close(b.x, b.y)); if (op === 2 || b.late) instPush(IM.cnBeo, b.x, z, b.y, b.a, 0, Math.sin(G.t + b.ph) * 0.03, 1, 1, 1, 1, 0); if (b.buy && op === 2 && close(b.x, b.y)) { const p = at(-8, 0); castP(b.buy, p[0], p[1], b.a + 0.6, 0, false, { ez: z + 1.8, noSh: true, act: 'talk' }); } if (dark > 0.1) { const p = at(8, 0); glow(p[0], z + 15, p[1], 15, WM, 0.7 * dark); pool(p[0], sea + 0.5, p[1], 54, WM, 0.26 * dark); } });
  for (const m of CN.mv) { if (op === 0 && m.ph > 1) continue; const t = CN.t * 14 / m.q + m.ph, x = m.x + Math.cos(t) * m.q, y = m.y + Math.sin(t) * m.q * 0.8, a = Math.atan2(Math.cos(t) * 0.8, -Math.sin(t)); if (!see(x, y, 40)) continue; m.mvg = true; const z = bob(m.ph), at = cnBoat(m, x, y, a, z, close(x, y)), p = at(-20, 5 * Math.sign(Math.sin(CN.t * 0.7) || 1)); instPush(IM.cnPad, p[0], z + 7, p[1], a, Math.sin(CN.t * 3) * 0.5, 0.2, 1, 1, 1, 1, 0); if (dark > 0.1) glow(x, z + 14, y, 14, WM, 0.6 * dark); }
  // the shop boats at the edge of the square, the trader, the restaurant's hostess
  CN_SHOP.forEach((s, i) => { const L = CN.shop[i]; if (s.bx !== undefined) { if (!cnShopOn(s) || !see(s.bx, s.by, 40)) return; const z = bob(i * 2), at = cnBoat({ c: L.c, f: i ? [4, 4, 4] : [0, 1, 2], look: L.look, ph: i * 2, mui: i > 0 }, s.bx, s.by, s.a, z, true); if (i === 1) { const p = at(8, 0); if (Math.random() < 0.05) addPart('smoke', p[0], p[1], rr(-2, 2), rr(-2, 2), 1.6, 1.6, { h: z + 10, vh: 9, grow: 2.5, c: [0.6, 0.6, 0.62] }); } glow(s.bx, z + 17, s.by, 13, WM, 0.7 * dark); } else castP(L.look, i === 3 ? -560 : -540, i === 3 ? 9456 : 9600, i === 3 ? Math.PI / 2 : Math.PI, 0, false, { ez: CN_H, act: 'serve' }); });
  if (close(CN_X, CN_Y)) for (const f of CN.folk) if (see(f.x, f.y, 20)) castP(f.look, f.x, f.y, f.a, 0, false, { ez: CN_H, act: f.act });
  if (G.clock > 420 && G.clock < 1080 && CN.kid && see(-580, 9400, 60)) { const t = CN.kid.t, K = CN.kid.look; if (t < 1) castP(K, -592 + t * 14, 9382, 0, G.t * 9, true, { ez: CN_H, scale: 0.72, noSh: true }); else if (t < 1.6) { const u = (t - 1) / 0.6; castP(K, -578 + u * 12, 9382, 0, 0, false, { ez: CN_H + Math.sin(u * 2.2) * 9 - u * 21, scale: 0.72, noSh: true, act: 'hands' }); } else if (t < 7) castP(K, -566 + Math.sin(t) * 5, 9382 + Math.cos(t) * 6, t, G.t * 4, true, { ez: sea - 10.5, scale: 0.72, noSh: true, act: 'hands' }); }
  if (CN.jump) { const j = CN.jump, u = j.t / 0.8; instPush(IM.cnFish, j.x + Math.cos(j.a) * (u - 0.5) * 9, sea + Math.sin(u * Math.PI) * 9, j.y + Math.sin(j.a) * (u - 0.5) * 9, j.a, (0.5 - u) * 2.4, 0, 1, 0.75, 0.8, 0.86, 0.1); }
  // night: lantern pools on the planks and long lights on the water; squid boats far out
  if (dark > 0.05) { for (const [x, y] of CN.lamps || []) if (see(x, y, 70)) { { const sq = Math.abs(x - CN_X) > 60 && Math.abs(x - CN_X) < 68; pool(sq ? x - Math.sign(x - CN_X) * 27 : Math.abs(x - CN_X) < 12 ? CN_X : x, CN_H + 0.5, sq ? y - Math.sign(y - CN_Y) * 10 : Math.abs(x - CN_X) < 12 ? y : CN_Y, sq ? 74 : 26, WM, 0.55 * dark); } glow(x, CN_H + 20.5, y, 17, [1, 0.6, 0.25], 0.6 * dark); pool(x, sea + 0.5, y, 80, WM, 0.09 * dark); } for (const [s, y] of CN_HOUSE) { const x = CN_X + s * 68; if (see(x, y, 60)) { pool(x, CN_H + 0.5, y, 48, WM, 0.55 * dark); pool(x + s * 10, sea + 0.5, y + 24, 56, WM, 0.18 * dark); } } pool(-505, CN_H + 0.6, 9606, 46, [1, 0.4, 0.2], 0.6 * dark); for (let k = 0; k < 5; k++) glow(-528.5 + k * 12.4, CN_H + 21, 9587, 9, [1, 0.25, 0.12], 0.55 * dark); }
  for (const [x, y, a, k] of [[-1180, 9720, 0.4, 0], [-1240, 9290, 2.6, 1], [-980, 9820, 1.4, 2]]) { if (!see(x, y, 80)) continue; const z = bob(k * 3); instPush(IM.cnSam, x, z, y, a, 0, Math.sin(G.t + k) * 0.03, 1.5, 0.4, 0.55, 0.7, 0); instPush(IM.cnMui, x, z, y, a, 0, 0, 1.4, 1, 1, 1, 0); if (dark > 0.1) { for (let j = -2; j <= 2; j++) glow(x + Math.cos(a) * j * 13, z + 23, y + Math.sin(a) * j * 13, 13, [0.75, 1, 0.9], 0.85 * dark); pool(x, sea + 0.5, y, 260, [0.35, 1, 0.8], 0.6 * dark); } }
  // the rod, the line, the float; what was caught hangs in front of the player
  const o = CN.rod; if (o && MGM.on === o) { const ca = Math.cos(o.a), sa = Math.sin(o.a), hx = P.x + ca * 4 - sa * 2.4, hy = P.y + sa * 4 + ca * 2.4, th = 0.75 + (o.st === 4 ? 0.12 - o.pull * 0.25 + (o.run ? 0.14 : 0) : 0), tx = hx + ca * Math.sin(th) * 34, ty = hy + sa * Math.sin(th) * 34, tz = CN_H + 9 + Math.cos(th) * 34; instPush(IM.cnRod, hx, CN_H + 9, hy, o.a, -th, 0, 1, 1, 1, 1, 0); if (o.st) { const dx = o.bx - tx, dy = o.by - ty, dz = o.bz - tz, h = Math.hypot(dx, dy), l = Math.hypot(h, dz); instPush(IM.cnLine, tx, tz, ty, Math.atan2(dy, dx), -Math.PI / 2 - Math.atan2(-dz, h) + Math.PI * 0, 0, 1, 1, 1, 1, 0.6, l); instPush(IM.cnBob, o.bx, o.bz, o.by, 0, 0, 0, 1, 1, 1, 1, 0.2); } if (CN.show) { const k = CN_FISH[CN.show.i], c = [[0.7, 0.76, 0.8], [0.98, 0.78, 0.25], [0.3, 0.5, 0.75], [0.75, 0.75, 0.68], [0.95, 0.8, 0.8], [0.95, 0.35, 0.2], [0.95, 0.4, 0.3], [0.35, 0.45, 0.62], [0.85, 0.75, 0.4]][CN.show.i]; instPush(IM.cnFish, P.x + ca * 9, CN_H + 13 + Math.sin(G.t * 9), P.y + sa * 9, o.a + Math.PI / 2, Math.sin(G.t * 14) * 0.4, 0, clamp(0.7 + k.w[1] * 0.09, 0.8, 2.6), ...c, 0.15); } }
}

/* ---------- map, saving ---------- */
function cnMap(c, pos, S0, u, mini, mapHit) { if (!CN.on) return; const [x, y] = pos(CN_X, CN_Y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, (mini ? 0.62 : 0.95) * u, '🛶', 'rgba(24,104,128,0.95)'); if (mapHit) mapHit(x, y, 12 * u, 'CHỢ NỔI VỊNH NGỌC · trái cây, bún ghe, câu cá, bán cá' + (cnOpen() === 2 ? ' · đang họp chợ' : '')); }
function cnPaint(m) { if (!CN.on) return; m.fillStyle = '#a07a4e'; for (const [x0, y0, x1, y1] of [[-758, 9489, -116, 9511], [-670, 9458, -530, 9542], [-610, 9292, -590, 9696], [-592, 9584, -470, 9628]]) m.fillRect(x0, y0, x1 - x0, y1 - y0); for (const [s, y, c] of CN_HOUSE) { m.fillStyle = c; m.fillRect(CN_X + s * 68 - 26, y - 22, 52, 44); } }
const cnSaveData = () => ({ f: CN.fish.map(f => [f.i, f.w]), b: CN.book, a: CN.all ? 1 : 0, s: CN.sold, n: CN.seen });
function cnRestore(s) { const n = q => Number.isFinite(+q) ? Math.max(0, +q) : 0; CN.fish = s && Array.isArray(s.f) ? s.f.filter(f => Array.isArray(f) && CN_FISH[f[0]] && !CN_FISH[f[0]].junk && n(f[1]) > 0).slice(0, 12).map(f => ({ i: f[0] | 0, w: Math.min(80, n(f[1])) })) : []; CN.book = {}; if (s && s.b && typeof s.b === 'object') for (let i = 0; i < 8; i++) if (n(s.b[i])) CN.book[i] = Math.min(80, n(s.b[i])); CN.all = !!(s && s.a); CN.sold = s ? n(s.s) : 0; CN.seen = s && s.n ? 1 : 0; if (CN.rod) mgEnd(); CN.show = null; }
