'use strict';
/* =====================================================================
   6zzf2-bangviet.js: BĂNG ĐẢNG ĐẬM CHẤT VIỆT (người dùng yêu cầu).
   Mỗi băng một gốc gác, một kiểu ăn mặc, một nghề treo biển ngoài tường và một góc chơi trong sân:
   - Hắc Long: dân đất cảng, bàn bi-a dưới mái tôn
   - Rắn Lục: dân miền Tây, khăn rằn, chòi lá mắc võng, chum rượu rắn
   - Hổ Vàng: dân bến xe, sới gà, xe ba gác
   - Bạch Ưng: dân cầm đồ, đòi nợ thuê, dàn loa kéo hát karaoke
   Băng nào cũng có bàn thờ Quan Công cạnh cổng. Sân và chỗ đứng là của 6zzf-cancu.js (cbPt, C.posts).
   Câu nói ở đây chỉ hiện chữ (chưa có tiếng thu sẵn) nên để riêng trong BV_SAY, không nằm trong SAY.
   ===================================================================== */
const BV = { on: true, t: 3, said: 0 };
// hair: aoHair cuts (11 cropped, 12 slicked back); each outfit: [weight, hair, hat, glasses, mask, worn, bare head]
const BV_GOLD = [1, 1, 1], BV_K = [
  { que: 'đất cảng', nghe: ['BI-A HẮC LONG', 'VỰA HẢI SẢN'], nick: ['Hải Lửa', 'Cường Cảng', 'Tý Sẹo', 'Bình Cụt', 'Tuấn Chó', 'Thắng Xích', 'Sơn Đen', 'Lâm Kều'],
    fit: [[4, 11, null, ['shades', [1, 1, 1]], null, ['aXich', BV_GOLD], 1], [3, 11, null, null, null, ['aXich', BV_GOLD], 1], [3, 0, null, null, ['kMask', [0.1, 0.1, 0.11]], null, 0]],
    xe: [['sedan', 'sedan_l'], ['moto', 'moto_pk'], ['moto', 'moto_vi']] },
  { que: 'miền Tây', nghe: ['RƯỢU RẮN TƯ RẮN', 'LẨU MẮM MIỀN TÂY'], nick: ['Út Mười', 'Năm Lươn', 'Bảy Cá Sấu', 'Sáu Đờn', 'Hai Lúa', 'Ba Đọt', 'Chín Ghe', 'Tám Khạp'],
    fit: [[4, 0, ['aTai', [0.3, 0.42, 0.22]], null, null, ['eScarf', [0.55, 0.56, 0.58]], 1], [3, 0, ['hat'], null, null, ['eScarf', [0.5, 0.16, 0.16]], 1], [3, 0, null, null, null, ['eScarf', [0.55, 0.56, 0.58]], 0]],
    xe: [['sedan', 'pickup'], ['moto', 'moto_vi'], ['moto', 'moto_vi']] },
  { que: 'bến xe', nghe: ['BA GÁC HỔ VÀNG', 'BẾN XE ÔM'], nick: ['Tèo Ba Gác', 'Lộc Lùn', 'Phúc Xe Ôm', 'Vinh Vé Số', 'Toàn Gà', 'Hậu Hói', 'Dũng Bến', 'Quý Còi'],
    fit: [[4, 0, null, null, ['kMask', [0.5, 0.72, 0.84]], ['kSling', [0.12, 0.13, 0.15]], 0], [3, 0, null, null, null, ['kSling', [0.36, 0.25, 0.16]], 0], [3, 11, null, null, null, null, 1]],
    xe: [['moto', 'moto_bg'], ['moto', 'moto_vi'], ['moto', 'moto_bg']] },
  { que: 'cầm đồ', nghe: ['CẦM ĐỒ BẠCH ƯNG', 'CHO VAY NHANH'], nick: ['Kiên Cận', 'Đạt Lãi', 'Huy Sổ Đỏ', 'Long Tín Dụng', 'Khánh Cà Vạt', 'Nam Góp', 'Tùng Trắng', 'Phát Lộc'],
    fit: [[4, 12, null, ['kGlass', [1, 1, 1]], null, ['kSling', [0.1, 0.1, 0.12]], 1], [3, 12, null, ['shades', [1, 1, 1]], null, ['aXich', BV_GOLD], 1], [3, 12, null, null, null, null, 1]],
    xe: [['sedan', 'sedan_lux'], ['sedan', 'suv_lx'], ['moto', 'moto_tg']] },
];
const BV_SAY = [
  ['Ván này ai thua trả tiền bàn nhé!', 'Bi số tám vào lỗ góc, xem tao đây!', 'Hàng về cảng đêm nay, đứa nào trực?', 'Cho cốc nâu đá, ít đường thôi!', 'Thắp nén hương cho Quan Ông rồi hẵng đi!', 'Đại ca dặn hôm nay không gây sự.'],
  ['Dô cái coi, một trăm phần trăm!', 'Rượu rắn này ngâm ba năm rồi đó nghen!', 'Hổng có gì gấp, nằm võng chút đã!', 'Ca một câu vọng cổ nghe chơi, Sáu Đờn!', 'Mắm kho xong chưa, đói bụng quá trời!', 'Tía dặn bữa nay đừng kiếm chuyện nghen!'],
  ['Con ô chân vàng kìa, đá hay lắm!', 'Lên đi, lên đi con!', 'Chạy xong cuốc này về xem gà!', 'Xe ba gác chở gì cũng được, có giá hết!', 'Đứa nào lấy mũ bảo hiểm của tao?', 'Con xám này nuôi hai năm đấy!'],
  ['Bài sau của tao, đừng ai bấm bỏ!', 'Hợp đồng này đến hạn hôm qua rồi.', 'Hát lạc nhịp rồi, đưa mic đây!', 'Xe chính chủ mới nhận cầm nhé!', 'Gọi lại cho khách, nói chuyện nhẹ nhàng thôi.', 'Sếp bảo hôm nay thu sổ xong nghỉ sớm.'],
];
const bvOf = def => { const i = GANG_DEFS.indexOf(def); return BV.on && i >= 0 ? BV_K[i] : null; };
// one member's clothes on top of the gang's colours (gangLook, 6c-gangs.js)
function bvDress(def, L) {
  const K = bvOf(def); if (!K) return L; let r = Math.random() * 10, f = K.fit[0]; for (const q of K.fit) { if ((r -= q[0]) < 0) { f = q; break; } }
  L.ao = { toc: f[1], col: L.hair, mu: f[2], kinh: f[3], mat: f[4], lung: f[5] }; L.bare = !!f[6]; return L;
}
// what a member of a crew does while the crew just stands about on the street (drawGangs3)
const BV_IDLE = ['talk', 'smoke', 'text', 'cross', 'drink'];
const bvIdle = e => BV.on && e.state === 'hang' && !e.boss && !e.tgt && !e.inCar && !(e.knockT > 0) && e.crew && !e.crew.war && !e.crew.clash && !(e.crew.hate > 0) && !(e.crew.warn > 0) && e.crew.def && !e.crew.def.biker ? BV_IDLE[(e.slot + e.crew.id) % 5] : null;

/* ---------- placement: runs after the bases are laid out (6zzf-cancu.js) ---------- */
(() => {
  for (const C of CB.list) {
    if (!BV_K[C.i]) continue; const U = 66, W = 64, circ = (u, w, r) => { const [x, y] = cbPt(C, u, w); addCirc(x, y, r, 'post'); };
    const add = (u, w, tu, tw, o) => { const [x, y] = cbPt(C, u, w); C.posts.push({ x, y, a: cbA(C, u, w, tu, tw), bv: true, ...o }); };
    C.bv = { u: U, w: W }; circ(84, 8, 4);   // the altar by the gate
    if (C.i === 0) { circ(U - 6, W, 6.5); circ(U + 6, W, 6.5); add(U - 19, W, U, W, { act: 'hips' }); add(U + 2, W - 13, U, W, { act: 'cross' }); add(U + 9, W + 13, U, W, { act: 'smoke' }); add(U - 8, W + 13, U, W, { act: 'talk' }); }
    if (C.i === 1) { for (const s of [-1, 1]) { circ(U - 15, W + s * 12, 1); circ(U + 15, W + s * 12, 1); add(U - 3, W + s * 12, U - 3, W, { sit: true, act: s > 0 ? 'drink' : 'phone' }); } circ(U + 1, W, 3.4); add(U + 9, W + 1, U, W, { sit: true, act: 'cheers' }); }
    if (C.i === 2) { circ(U, W, 11.5); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; add(U + Math.cos(a) * 17, W + Math.sin(a) * 17, U, W, { act: ['fist', 'cheers', 'talk', 'wave', 'smoke', 'fist'][k] }); } }
    if (C.i === 3) { circ(U + 13, W, 4.5); circ(U - 6, W + 2, 4); add(U + 3, W - 12, U - 12, W - 6, { act: 'phone' }); for (const [u, w, act] of [[-15, 2, 'cheers'], [-6, 11.5, 'drink'], [-6, -7.5, 'wave']]) add(U + u, W + w, U - 6, W + 2, { sit: true, act }); }
  }
})();

/* ---------- meshes (buildCanCu) ---------- */
function buildBangViet() {
  const c = rgb01, wood = mat(c('#7a5233'), 10), steel = c('#8d949b'), white = c('#f1ede2'), red = c('#b3202a'), gold = c('#d9a93e'), dark = c('#1d1c20'), leaf = mat(c('#a08a58'), 9), tin = mat(c('#5f7f93'), 12);
  for (const C of CB.list) {
    const K = BV_K[C.i]; if (!K || !C.bv) continue; const { u: U, w: W } = C.bv, G = (u, w) => chunkAt(...cbPt(C, u, w)), face = C.s > 0 ? 'N' : 'S';
    const B = (u0, u1, w0, w1, y0, y1, col, k) => { const a = cbPt(C, u0, w0), b = cbPt(C, u1, w1); G((u0 + u1) / 2, (w0 + w1) / 2).g[k || 'solid'].box(Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), col); };
    const cy = (u, w, y0, y1, r, col, n, k) => { const [x, z] = cbPt(C, u, w); G(u, w).g[k || 'solid'].cyl(x, z, y0, y1, r, n || 10, col); }, ico = (u, y, w, r, col, sy) => { const [x, z] = cbPt(C, u, w); G(u, w).g.solid.ico(x, y, z, r, col, sy || 1); };
    const beam = (a, b, r, col) => { const p = cbPt(C, a[0], a[2]), q = cbPt(C, b[0], b[2]); sBeam(G(a[0], a[2]).g.solid, [p[0], a[1], p[1]], [q[0], b[1], q[1]], r, col); };
    // the trade the gang lives on: two boards on the outside of the wall
    K.nghe.forEach((t, k) => { const [x, z] = cbPt(C, k ? 92 : -92, -1.6); signBoard(G(k ? 92 : -92, -1.6), t, C.H.def.tag === '#ff4b5c' ? '#b3122e' : C.i === 1 ? '#2f7d32' : C.i === 2 ? '#c98a10' : '#3f5a78', 'shop', x - 22, x + 22, z, 5.4, 0, face); });
    // the altar of Quan Công by the gate: a red cabinet, a red-faced figure in green, incense, two candles, a plate of fruit
    B(78, 90, 4, 11, 0, 9, red); B(77.4, 90.6, 4, 11.6, 9, 9.8, gold); B(78, 90, 4, 4.8, 9.8, 22, red); for (const u of [78, 89]) B(u, u + 1, 4, 11, 9.8, 22, red); B(76.6, 91.4, 3.6, 12.4, 22, 23.4, gold); B(79, 89, 4.8, 5, 11, 21, c('#e0b24c'));
    cy(84, 6.6, 9.8, 14.6, 1.7, c('#2f7d4a'), 10); ico(84, 16, 6.6, 1.25, c('#b5382e')); B(83.6, 84.4, 7.4, 8, 12.4, 15.4, dark); cy(84, 6.6, 16.8, 17.8, 1, c('#2f7d4a'), 8); beam([86, 9.8, 7], [86, 19.4, 7], 0.3, steel); B(85.4, 86.6, 6.8, 7.2, 17.4, 20, steel);
    cy(84, 9.6, 9.8, 11, 0.9, gold, 10); for (let q = -1; q < 2; q++) beam([84 + q * 0.3, 11, 9.6], [84 + q * 0.7, 13.6, 9.6], 0.09, c('#c9302c')); for (const s of [-1, 1]) { cy(84 + s * 3.6, 9.6, 9.8, 12, 0.45, red, 8); cy(84 + s * 3.6, 9.6, 12, 12.7, 0.3, c('#ffb84a'), 6, 'nglow'); } for (let q = 0; q < 3; q++) ico(80.4 + q * 0.9, 10.5, 9.8, 0.62, c(['#e8942a', '#d8b52c', '#c9402c'][q]));
    if (C.i === 0) {   // a billiard table under a tin roof, cues in their rack, a lamp over the cloth
      B(U - 13, U + 13, W - 7, W + 7, 6, 8.4, wood); B(U - 11.6, U + 11.6, W - 5.6, W + 5.6, 8.4, 8.5, c('#1f7a4a')); for (const a of [-1, 1]) for (const b of [-1, 1]) cy(U + a * 11, W + b * 5.4, 0, 6, 1.1, wood, 8); for (const b of [-1, 1]) B(U - 12.6, U + 12.6, W + b * 6.2 - 0.6, W + b * 6.2 + 0.6, 8.4, 9.2, wood); for (const a of [-1, 1]) B(U + a * 12.2 - 0.6, U + a * 12.2 + 0.6, W - 6.6, W + 6.6, 8.4, 9.2, wood);
      ['#d8302a', '#e8c52c', '#2a58b0', '#f4f2ea', '#1c1c1e', '#c8642a', '#3a8f4a', '#7a2a7a'].forEach((q, k) => ico(U + [4, 5, 5, -7, 6, 6, 6, 1][k], 9, W + [0, 0.6, -0.6, 1, 0, 1.2, -1.2, 3][k], 0.42, c(q))); beam([U - 9, 9.2, W + 2], [U + 2, 9, W - 4], 0.16, c('#d8b67a'));
      for (const a of [-1, 1]) for (const b of [-1, 1]) cy(U + a * 21, W + b * 16, 0, 27, 0.6, steel, 8); B(U - 23, U + 23, W - 18, W + 18, 27, 27.8, tin); B(U - 8, U + 8, W - 1.2, W + 1.2, 21, 22, c('#2f6a4a')); B(U - 7.6, U + 7.6, W - 0.9, W + 0.9, 20.7, 21, [1, 0.95, 0.8], 'nglow'); for (const a of [-6, 6]) beam([U + a, 22, W], [U + a, 27, W], 0.08, dark);
      B(U + 14, U + 20, W + 16, W + 16.8, 6, 17, wood); for (let q = 0; q < 4; q++) beam([U + 15 + q * 1.4, 4, W + 15.8], [U + 15 + q * 1.4, 18, W + 15.8], 0.16, c('#d8b67a'));
    } else if (C.i === 1) {   // a leaf-roofed hut, two hammocks, jars of snake wine on the low table
      for (const a of [-1, 1]) for (const b of [-1, 1]) cy(U + a * 15, W + b * 12, 0, 22, 0.8, wood, 8);
      { const a = cbPt(C, U - 19, W - 17), b = cbPt(C, U + 19, W + 17); G(U, W).g.solid.hip(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 21, 11, 14, leaf); }
      for (const b of [-1, 1]) { const n = 12, at = k => { const t = k / n * 2 - 1; return [U + t * 14.4, 3.4 + t * t * t * t * 7.6, W + b * 12]; }, col = c(b > 0 ? '#3f7ab0' : '#5a9a4a'); for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1), wd = 2.7 * (1 - Math.abs((k + 0.5) / n * 2 - 1) ** 3); for (const s of [-1, 0, 1]) beam([p[0], p[1] + Math.abs(s) * 0.7, p[2] + s * wd], [q[0], q[1] + Math.abs(s) * 0.7, q[2] + s * wd], 0.55 + wd * 0.18, col); } }
      cy(U + 1, W, 0.1, 5, 3.6, wood, 14); for (const [a, b, h] of [[-0.6, 1, 5.4], [2, -0.6, 4.4], [0.2, -1.8, 3.6]]) { cy(U + 1 + a, W + b, 5, 5 + h, 1.05, c('#c98f3a'), 12, 'glow'); cy(U + 1 + a, W + b, 5 + h, 5.7 + h, 0.8, red, 10); for (let q = 0; q < 7; q++) { const t = q * 1.1; ico(U + 1 + a + Math.cos(t) * 1.02, 5.5 + q * h * 0.11, W + b + Math.sin(t) * 1.02, 0.24, c('#3c4a24')); } }
      for (const [a, b] of [[17.5, 6], [17.5, 0], [17.5, -6]]) { cy(U + a, W + b, 0, 5.6, 2.3, c('#8a4a2c'), 14); cy(U + a, W + b, 5.6, 6.4, 1.7, c('#5a3020'), 12); }
      cy(U + 9, W + 1, 0.1, 2.7, 2, red, 10);
    } else if (C.i === 2) {   // the cock ring: a low fence of woven bamboo round a bed of sand, two coops, a board
      { const [x, z] = cbPt(C, U, W), g = G(U, W).g.solid, mt = mat(c('#c9a768'), 10); g.cyl(x, z, 0.1, 0.5, 11.4, 28, mat(c('#cdb58a'), 6)); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, b = (k + 1) / 28 * TAU, p = [x + Math.cos(a) * 11.6, z + Math.sin(a) * 11.6], q = [x + Math.cos(b) * 11.6, z + Math.sin(b) * 11.6]; for (const y of [1.2, 2.6, 4]) sBeam(g, [p[0], y, p[1]], [q[0], y, q[1]], 1.05, shade(mt, 0.86 + (k + y | 0) % 2 * 0.2)); sBeam(g, [p[0], 0, p[1]], [p[0], 5.2, p[1]], 0.4, mt); } }
      for (const [a, b] of [[18, 17], [11, 22]]) { const [x, z] = cbPt(C, U + a, W + b), g = G(U, W).g.solid; for (let k = 0; k < 10; k++) { const t = k / 10 * TAU; let p = [x + Math.cos(t) * 3.4, 0.1, z + Math.sin(t) * 3.4]; for (let q = 1; q < 5; q++) { const f = q / 4 * 1.45, r = Math.cos(f) * 3.4, n = [x + Math.cos(t) * r, Math.sin(f) * 5, z + Math.sin(t) * r]; sBeam(g, p, n, 0.2, wood); p = n; } } for (const y of [1.3, 3]) for (let k = 0; k < 12; k++) { const r = Math.sqrt(1 - (y / 5) ** 2) * 3.4, t = k / 12 * TAU, s = (k + 1) / 12 * TAU; sBeam(g, [x + Math.cos(t) * r, y, z + Math.sin(t) * r], [x + Math.cos(s) * r, y, z + Math.sin(s) * r], 0.2, wood); } }
    } else {   // a pull-along loudspeaker with its lights, a screen on a stand, a low tea table
      B(U + 9, U + 17, W - 4, W + 4, 0.8, 15, dark); for (const y of [4.6, 10.8]) { const [x, z] = cbPt(C, U + 9, W), g = G(U, W).g; g.solid.box(x - 0.5, y - 2.6, z - 2.6, x, y + 2.6, z + 2.6, c('#3a3a42')); g.glow.box(x - 0.6, y - 1.5, z - 1.5, x - 0.5, y + 1.5, z + 1.5, c(y > 6 ? '#3fd0ff' : '#ff4fd8')); } for (const b of [-1, 1]) cy(U + 16, W + b * 3.4, 0, 1.6, 0.9, steel, 8);
      B(U + 12.6, U + 13.4, W - 0.4, W + 0.4, 15, 19, steel); B(U + 12.4, U + 13.6, W - 7, W + 7, 19, 27, dark); B(U + 12.1, U + 12.4, W - 6.4, W + 6.4, 19.6, 26.4, c('#2a7fd0'), 'glow'); B(U + 11.9, U + 12.1, W - 5, W + 5, 20.6, 21.6, white, 'glow'); B(U + 11.9, U + 12.1, W - 3.4, W + 3.4, 22.6, 23.4, c('#ffe08a'), 'glow');
      cy(U - 6, W + 2, 0.1, 4.6, 0.7, steel, 8); cy(U - 6, W + 2, 4.6, 5.3, 4, c('#c9302c'), 16); cy(U - 6, W + 2, 5.3, 7.2, 1, c('#3f6fa8'), 10); for (const [a, b] of [[-2, 1], [1.8, 1.4], [0.6, -2.2]]) cy(U - 6 + a, W + 2 + b, 5.3, 6.4, 0.5, c('#c98f3a'), 8, 'glow'); for (const [a, b] of [[-15, 2], [-6, 11.5], [-6, -7.5]]) cy(U + a, W + b, 0.1, 2.7, 2, c('#2a6fb0'), 10);
    }
  }
}
// the two cocks: body and wings turning with the bird (nvModels, 6zo-nguoiviet.js)
function bvModels(add) {
  const c = rgb01, hen = (g, b, n, t) => { g.ico(0, 3.4, 0, 1.7, c(b), 0.9); g.ico(1, 4.4, 0, 1.05, c(n), 1.2); sBeam(g, [1.2, 4.6, 0], [2, 6.6, 0], 0.9, c(n)); g.ico(2.2, 6.9, 0, 0.62, c('#c23a2a')); g.box(2.1, 7.2, -0.12, 2.8, 8, 0.12, c('#d8302a')); sBeam(g, [2.6, 6.8, 0], [3.3, 6.6, 0], 0.24, c('#e8b03a')); for (const z of [-0.6, 0.6]) { sBeam(g, [0.1, 2.4, z], [0.3, 0.2, z], 0.3, c('#d8a03a')); sBeam(g, [0.3, 0.2, z], [1.1, 0.1, z], 0.22, c('#d8a03a')); } for (let k = 0; k < 5; k++) sBeam(g, [-1.2, 3.8, (k - 2) * 0.24], [-3.2 - k % 2 * 0.5, 6.4 - Math.abs(k - 2) * 0.7, (k - 2) * 0.5], 0.4, c(t)); for (const z of [-1, 1]) g.ico(-0.2, 3.7, z * 1.2, 1.05, c(n), 0.7); };
  add('ga1', g => hen(g, '#2a1c1a', '#a8321e', '#1c3a34'), 4); add('ga2', g => hen(g, '#6b6a66', '#c8893a', '#2a2a30'), 4);
}
function bvDraw(push) {
  for (const C of CB.list) {
    if (C.i !== 2 || !C.bv) continue; const [x, y] = cbPt(C, C.bv.u, C.bv.w); if (!inView(x, y, 40)) continue;
    const t = G.t, r = 3.6 + Math.sin(t * 0.9) * 1.6, a = t * 0.35 + Math.sin(t * 0.7) * 0.6; for (const s of [0, 1]) { const q = a + s * Math.PI, hop = Math.max(0, Math.sin(t * 3.1 + s * 2)) ** 6 * 3.4; push(s ? 'ga2' : 'ga1', x + Math.cos(q) * r, 0.5 + hop, y + Math.sin(q) * r, q + Math.PI + Math.sin(t * 5 + s) * 0.16); }
  }
}

/* ---------- they talk among themselves while nothing is wrong (hqUpdate) ---------- */
function bvTick(dt) {
  if (!BV.on || (BV.t -= dt) > 0) return; BV.t = rr(3.5, 7);
  const L = gangers.filter(e => bvOf(e.crew && e.crew.def) && !e.gone && !e.inCar && e.state === 'hang' && !e.boss && !(e.sayT > 0) && (cbPose(e) || bvIdle(e) && Math.hypot(e.vx, e.vy) < 8) && !(e.crew.inn) && dist2(e.x, e.y, P.x, P.y) < 190 * 190);
  if (!L.length) return; const e = pick(L), T = BV_SAY[GANG_DEFS.indexOf(e.crew.def)]; let s = pick(T); if (s === BV.last) s = pick(T); BV.last = s; e.say = s; e.sayT = 3.2; e.sayCD = 5; BV.said++;
}
