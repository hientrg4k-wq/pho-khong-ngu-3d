'use strict';
/* =====================================================================
   6zo2-viahe.js: "THẬT VIỆT NAM", phần vỉa hè và con người (người dùng yêu cầu).
   - quán vỉa hè (VH_KIND): quán ăn nóng, bia hơi, cà phê cóc, xe nước mía, xe trái cây; bấm G mua, hồi máu
   - tiệm vá xe, rửa xe; shipper dừng xem điện thoại; các cụ tập dưỡng sinh; nhà mở cửa buổi sáng (quét sân, tưới cây)
   - chủ quán nấu, bưng ra bàn, thu tiền rồi quay lại bếp (vhJob)
   - xe máy dựng trước cửa hàng (tvBikes)
   Chỗ đặt nằm chung NV.stands (6zo-nguoiviet.js), chia theo khu bằng tvZone (3y7-nhaviet.js).
   VH_SAY dùng tiếng thu sẵn đúng vai nếu có, còn lại vẫn hiện chữ.
   ===================================================================== */
const VHE = { n: {}, served: 0, bought: 0 };
Object.assign(CL_KINDS, {
  anuong: { name: 'QUÁN ĂN VỈA HÈ', open: [[5.5, 22.5]], col: '#ff9a4a', icon: '🍜', len: 52 },
  biahoi: { name: 'BIA HƠI VỈA HÈ', open: [[10, 23.5]], col: '#f2c12e', icon: '🍺', len: 60 },
  cacoc: { name: 'CÀ PHÊ CÓC', open: [[5.5, 22]], col: '#b98a58', icon: '☕', len: 44 },
  nuocmia: { name: 'XE NƯỚC MÍA', open: [[8, 22.5]], col: '#8fd05a', icon: '🥤', len: 34 },
  traicay: { name: 'XE TRÁI CÂY', open: [[6, 22]], col: '#ff7a5a', icon: '🥭', len: 34 },
  vaxe: { name: 'VÁ XE, BƠM XE', open: [[6, 22]], col: '#9aa6b0', icon: '🔧', len: 36 },
  ruaxe: { name: 'RỬA XE', open: [[7, 19.5]], col: '#5ab4e8', icon: '🧽', len: 40 },
  ship: { name: 'SHIPPER', open: [[8, 21.5]], col: '#3fae5a', icon: '📦', len: 26 },
  duongsinh: { name: 'TẬP DƯỠNG SINH', open: [[5, 8.5], [16, 18.5]], col: '#c7e08a', icon: '🧘', len: 56 },
  morning: { name: 'NHÀ MỞ CỬA', open: [[5, 9], [16.5, 18]], col: '#e0c890', icon: '🧹', len: 40 },
  congnhan: { name: 'CÔNG NHÂN NGHỈ CA', open: [[6, 8], [10.5, 13.5], [16.5, 19]], col: '#5a8fd0', icon: '👷', len: 44 },
  ruong: { name: 'NGƯỜI LÀM RUỘNG', open: [[5.5, 11], [14, 18]], col: '#c9b04a', icon: '🌾', len: 60 },
});
const VH_KIND = { anuong: 1, biahoi: 1, cacoc: 1, nuocmia: 1, traicay: 1, vaxe: 1, ruaxe: 1, ship: 1, duongsinh: 1, morning: 1, congnhan: 1, ruong: 1 };
const VH_SAY = {
  anuong: ['Có ngay, có ngay!', 'Của anh đây, ăn nóng nhé!', 'Bàn trong còn chỗ đấy!', 'Hai tô, một tô không hành!'],
  biahoi: ['Thêm hai cốc nữa em ơi!', 'Một hai ba, dzô!', 'Lạc rang của bàn mình đây!'],
  cacoc: ['Đen đá hay nâu đá anh?', 'Ngồi đi, ghế đây!', 'Hôm qua đá mấy không ấy nhỉ?'],
  nuocmia: ['Mía sạch, ép tại chỗ đây!', 'Ít đá hay nhiều đá?'], traicay: ['Xoài cát chín cây đây!', 'Ăn thử một miếng đi, không ngọt không lấy tiền!'],
  vaxe: ['Dính đinh rồi, vá một miếng là xong!', 'Bơm căng tí cho dễ đi nhé!'], ruaxe: ['Năm phút là sạch bong!', 'Đợi tí, sắp xong rồi!'],
  ship: ['Alô, em shipper đây, chị xuống lấy hàng nhé!', 'Số nhà bao nhiêu ấy anh ơi?', 'Đơn này trả tiền rồi ạ!'],
  duongsinh: ['Hít vào, thở ra!', 'Tay cao lên bà ơi!', 'Tập đều cho dẻo xương!'], morning: ['Sáng ra quét cái sân cho sạch!', 'Cây này sắp ra hoa rồi!', 'Mở hàng sớm lấy may!'],
  congnhan: ['Ăn nhanh còn vào ca!', 'Tháng này tăng ca nhiều ghê!', 'Lương về chưa mày?'], ruong: ['Vụ này được mùa rồi!', 'Trời nắng thế này gặt cho nhanh!', 'Uống miếng nước đã bà con!'],
};
// the dish each district is known for, and what a passer-by can buy
const VH_DISH = {
  phoco: ['PHỞ BÒ', 'Bát phở bò tái', 40000], trungtam: ['HỦ TIẾU', 'Tô hủ tiếu Nam Vang', 45000], chodem: ['ỐC - NƯỚNG', 'Đĩa ốc xào dừa', 60000], dancu: ['BÚN BÒ', 'Tô bún bò giò heo', 40000],
  vensong: ['BÁNH XÈO', 'Cái bánh xèo tôm thịt', 35000], kcn: ['CƠM 25K', 'Đĩa cơm công nhân', 25000], lang: ['BÚN RIÊU', 'Bát bún riêu cua', 30000],
};
const VH_MENU = {
  biahoi: [['Cốc bia hơi', 12000, 0.08], ['Đĩa lạc rang', 15000, 0.12]], cacoc: [['Cà phê nâu đá', 18000, 0.1], ['Cà phê đen', 15000, 0.08]],
  nuocmia: [['Ly nước mía tắc', 12000, 0.12], ['Nước mía sầu riêng', 20000, 0.18]], traicay: [['Đĩa xoài chấm muối ớt', 20000, 0.18], ['Bịch cóc, ổi', 15000, 0.12]],
};

/* ---------- placement ---------- */
(function vhPlaceAll() {
  const ok = landRegions.filter(r => r.loop && ['block', 'downtown', 'tower', 'park', 'pagoda', 'hospital', 'market'].includes(r.type)), by = {}, k = LOWEND ? 0.55 : 1;
  for (const r of ok) (by[tvZone(r.cx, r.cy)] ||= []).push(r);
  by.lang = VILLAGE_REGIONS.concat(SOUTH_REGIONS, NORTH_REGIONS);
  //            quán ăn, bia, cà phê, mía, trái cây, vá, rửa, ship, dưỡng sinh, mở cửa, công nhân
  const want = { phoco: [9, 4, 7, 2, 4, 1, 0, 2, 3, 6], trungtam: [8, 3, 5, 4, 3, 2, 2, 6, 2, 3], chodem: [6, 4, 2, 4, 3, 0, 0, 2, 0, 1], vensong: [4, 2, 3, 2, 4, 2, 1, 1, 2, 3], dancu: [12, 5, 9, 6, 5, 6, 4, 6, 4, 9], kcn: [7, 3, 4, 3, 1, 4, 2, 2, 0, 2, 8], lang: [7, 3, 6, 4, 4, 5, 2, 2, 3, 6] };
  const kinds = Object.keys(VH_KIND), w0 = { ruaxe: -8, duongsinh: -9 }; let seed = 52001;
  for (const z in want) { if (!by[z]) continue; want[z].forEach((n, i) => { seed++; if (n) nvPlace(kinds[i], Math.ceil(n * k), seed, w0[kinds[i]] || -10, by[z], 0, 150); }); }
  nvPlace('anuong', 0, 52901, -10, by.lang, LOWEND ? 4 : 8, 200); nvPlace('cacoc', 0, 52902, -10, by.lang, LOWEND ? 3 : 6, 200); nvPlace('vaxe', 0, 52903, -10, by.lang, LOWEND ? 2 : 5, 250); nvPlace('nuocmia', 0, 52904, -10, by.lang, LOWEND ? 2 : 5, 250);
  for (const V of NV.stands) if (VH_KIND[V.nv]) {
    VHE.n[V.nv] = (VHE.n[V.nv] || 0) + 1; V.zone = tvZone(V.x, V.y); V.title = V.nv === 'anuong' ? 'QUÁN ' + VH_DISH[V.zone][0] : V.name; const a = Math.atan2(V.dy, V.dx);
    const park = (u, w, da, o) => { const [x, y] = clPt(V, u, w); spots.push(Object.assign({ x, y, a: a + da, type: 'moto', tv: true }, o)); };
    if (V.nv === 'ship') park(-5, -5, 0.5, { model: 'moto_vi', color: '#2f9e4f' }); if (V.nv === 'ruaxe') park(4, -6, 0.2, {}); if (V.nv === 'vaxe') park(8, -5, 0.35, { model: 'moto_vi' });
    // something solid where the cart or the counter stands
    const S = { anuong: [[-15, -8, 4]], biahoi: [[-20, -9, 3.4]], nuocmia: [[-3, -6, 3], [3, -6, 3]], traicay: [[-3, -6, 3], [3, -6, 3]], cacoc: [[-14, -9, 3]] }[V.nv]; if (S) for (const [u, w, r] of S) { const [x, y] = clPt(V, u, w); addCirc(x, y, r, 'post').thin = true; }
  }
})();
// low tables of each kind of stall: [u, w]
const VH_ACT = { congnhan: ['eat', 'eat', 'talk', 'smoke', 'drink', 'text'], anuong: ['eat', 'eat', 'eat', 'talk', 'drink', 'text'], biahoi: ['cheers', 'drink', 'talk', 'eat', 'smoke', 'talk'], cacoc: ['drink', 'talk', 'smoke', 'text', 'talk', 'drink'] };
const VH_TABLE = { anuong: [[2, -7], [18, -7]], biahoi: [[-6, -7], [8, -7], [22, -7]], cacoc: [[-1, -8], [13, -8]] };

/* ---------- static pieces ---------- */
function buildViaHe() {
  const c = rgb01, wood = c('#8a5a34'), steel = [0.74, 0.76, 0.78, 18], dark = c('#2a2623'), red = c('#d23a2c'), blue = c('#2f6fd6'), green = c('#2f8a4a'), white = c('#efece2'), glass = c('#cfe6ea'), straw = c('#d9b36a'), cane = c('#a8b04a'), broth = c('#c98a3a'), greens = c('#5a9a3a');
  for (const V of NV.stands) {
    if (!VH_KIND[V.nv]) continue; const ch = chunkAt(V.x, V.y), g = ch.g.solid, a = Math.atan2(V.dy, V.dx), rnd = mulberry32(hash3(V.x | 0, V.y | 0, 77) >>> 0), G = groundZ(V.x, V.y);
    const B = (u0, u1, w0, w1, y0, y1, col, top) => { const [x, z] = clPt(V, (u0 + u1) / 2, (w0 + w1) / 2); g.rbox(x, z, a, u1 - u0, w1 - w0, G + y0, G + y1, col, top || col); }, C = (u, w, y0, y1, r, n, col, t) => { const [x, z] = clPt(V, u, w); g.cyl(x, z, G + y0, G + y1, r, n, col, t || col); };
    const ball = (u, w, y, r, col) => { const [x, z] = clPt(V, u, w); g.ico(x, G + y, z, r, col, 0.92); }, cone = (u, w, y0, y1, r, col) => { const [x, z] = clPt(V, u, w); g.cone(x, z, G + y0, G + y1, r, 10, col); };
    const text = (t, col, kind, u, w, y, wd, h) => { const [x, z] = clPt(V, u, w); pvText(ch, t, col, kind, x, G + y, z, V.ny, -V.nx, wd, h); };
    const plastic = [blue, red, green][Math.floor(rnd() * 3)], stool = (u, w, col) => { B(u - 1.35, u + 1.35, w - 1.35, w + 1.35, 1.8, 2.15, col); for (const s of [-1, 1]) for (const q of [-1, 1]) B(u + s * 1.1 - 0.22, u + s * 1.1 + 0.22, w + q * 1.1 - 0.22, w + q * 1.1 + 0.22, 0, 1.8, col); };
    const table = (u, w, col, inox) => { B(u - 2.9, u + 2.9, w - 2.5, w + 2.5, 4, 4.4, col); for (const s of [-1, 1]) for (const q of [-1, 1]) B(u + s * 2.5 - 0.2, u + s * 2.5 + 0.2, w + q * 2.1 - 0.2, w + q * 2.1 + 0.2, 0, 4, inox ? steel : col); };
    const umbrella = (u, w, col, r) => { C(u, w, 0, 25, 0.28, 6, steel); cone(u, w, 21.5, 25.6, r, col); };
    for (const [u, w] of VH_TABLE[V.nv] || []) {
      table(u, w, V.nv === 'cacoc' ? wood : V.nv === 'biahoi' ? steel : plastic, V.nv === 'biahoi'); for (const s of [-1, 1]) { stool(u + s * 5, w, plastic); if (V.nv !== 'cacoc') stool(u + s * 1.2, w + 4.6, plastic); }
      if (V.nv === 'anuong') { for (const s of [-1, 1]) { C(u + s * 1.5, w, 4.4, 5.2, 1, 9, white, broth); B(u + s * 1.5 - 0.7, u + s * 1.5 + 0.7, w - 0.05, w + 0.05, 5.2, 5.3, wood); } C(u, w - 1.6, 4.4, 6, 0.4, 6, red); C(u + 0.9, w - 1.7, 4.4, 5.6, 0.45, 6, greens); }
      else if (V.nv === 'biahoi') { for (let k = 0; k < 4; k++) C(u - 1.8 + k * 1.2, w + (k % 2 ? 0.9 : -0.9), 4.4, 5.7, 0.42, 7, c('#e0a62c'), white); C(u, w, 4.4, 4.7, 1, 9, white, straw); }
      else for (const s of [-1, 1]) C(u + s * 1.4, w, 4.4, 5.5, 0.42, 7, c('#4a2a18'), c('#8a5a3a'));
    }
    if (V.nv === 'anuong') {   // glass cabinet, the pot on the coal stove, bowls; an awning over it
      const d = VH_DISH[V.zone]; B(-19, -11, -9.6, -5.6, 0, 7.4, steel); for (const u of [-18.8, -11.2]) for (const w of [-9.4, -5.8]) B(u - 0.15, u + 0.15, w - 0.15, w + 0.15, 7.4, 13, steel); B(-19, -11, -9.6, -5.6, 13, 13.3, steel); B(-18.6, -11.4, -9.2, -6, 10, 10.2, glass);
      for (let k = 0; k < 5; k++) { B(-18.2 + k * 1.4, -17.2 + k * 1.4, -9, -6.4, 7.4, 8.1 + (k % 2) * 0.4, [c('#a84a3a'), greens, white, c('#d98a4a'), c('#c9473a')][k]); C(-18 + k * 1.4, -7.6, 10.2, 11.2, 0.55, 7, white, white); }
      C(-23, -8, 0, 3.4, 2, 10, dark); C(-23, -8, 3.4, 9, 2.7, 12, steel, broth); C(-23, -8, 9, 9.3, 1.2, 8, dark); text(d[0], ['#b3261e', '#1f5fb0', '#2f7a34'][d[0].length % 3], 'hieu', -15, -5.5, 5.2, 7.8, 2.6);
      const [ax, az] = clPt(V, 2, -6.5), wide = 46, col = [red, blue, green][Math.floor(rnd() * 3)]; for (let k = 0; k < 8; k++) { const u0 = 2 - wide / 2 + k * wide / 8, p0 = clPt(V, u0, -12.8), p1 = clPt(V, u0 + wide / 8, -12.8), p2 = clPt(V, u0 + wide / 8, -2.5), p3 = clPt(V, u0, -2.5), q = k % 2 ? white : col; for (const n of [1, -1]) g.quad([p0[0], G + 27, p0[1]], [p1[0], G + 27, p1[1]], [p2[0], G + 23.5, p2[1]], [p3[0], G + 23.5, p3[1]], [V.nx * 0.3 * n, 0.95 * n, V.ny * 0.3 * n], q); } for (const u of [-20.5, 24.5]) C(u, -2.8, 0, 23.6, 0.25, 6, steel);
    } else if (V.nv === 'biahoi') {
      C(-20, -9.2, 0, 9, 2.4, 12, steel, steel); C(-20, -9.2, 9, 9.7, 1, 8, dark); B(-17.4, -15.2, -9.8, -7.2, 0, 6, blue); B(-17.2, -15.4, -9.6, -7.4, 6, 6.4, white); for (let k = 0; k < 6; k++) C(-26 + (k % 3) * 1.4, -9.8 + (k >> 1) * 1.1, 0, 2.6, 0.55, 6, c('#5a3a1e')); text('BIA HƠI', '#c98a12', 'hieu', -20, -6.6, 13.4, 10, 3.2); C(-24.8, -6.9, 0, 15, 0.2, 5, steel); C(-15.2, -6.9, 0, 15, 0.2, 5, steel); umbrella(1, -10.6, red, 10); umbrella(16, -10.6, c('#f2c12e'), 10);
    } else if (V.nv === 'cacoc') {
      B(-17.5, -10.5, -10.6, -7.4, 0, 6, wood); for (let k = 0; k < 5; k++) C(-16.6 + k * 1.2, -9.4, 6, 7.4 + (k % 2) * 0.7, 0.45, 7, [glass, dark, white, straw, c('#4a2a18')][k]); C(-11.6, -8.6, 6, 8.4, 0.9, 9, steel, dark); text('CÀ PHÊ', '#5a3420', 'hieu', -14, -7.3, 3.2, 6.6, 2); umbrella(6, -11, c('#8a5a34'), 11);
    } else if (V.nv === 'nuocmia' || V.nv === 'traicay') {
      const mia = V.nv === 'nuocmia', body = mia ? green : blue; B(-6, 6, -8, -3.4, 3.2, 7.4, mia ? steel : body, steel); for (const u of [-4.2, 4.2]) for (const w of [-8.3, -3.1]) { for (let k = 0; k < 6; k++) { const t = k * Math.PI / 6; const [x, z] = clPt(V, u, w); sBeam(g, [x - V.dx * Math.cos(t) * 2, G + 2.1 - Math.sin(t) * 2, z - V.dy * Math.cos(t) * 2], [x + V.dx * Math.cos(t) * 2, G + 2.1 + Math.sin(t) * 2, z + V.dy * Math.cos(t) * 2], 0.14, dark); } const [x, z] = clPt(V, u, w); for (let k = 0; k < 12; k++) { const p = k * TAU / 12, q = (k + 1) * TAU / 12; sBeam(g, [x + V.dx * Math.cos(p) * 2, G + 2.1 + Math.sin(p) * 2, z + V.dy * Math.cos(p) * 2], [x + V.dx * Math.cos(q) * 2, G + 2.1 + Math.sin(q) * 2, z + V.dy * Math.cos(q) * 2], 0.34, dark); } }
      umbrella(0, -8.6, mia ? c('#f2c12e') : red, 12); text(mia ? 'NƯỚC MÍA' : 'TRÁI CÂY', mia ? '#2f7a34' : '#c4441c', 'hieu', 0, -3.3, 5.3, 10.6, 2.7);
      if (mia) { B(-5, -1, -7.4, -4.6, 7.4, 11.4, steel); for (const y of [8.6, 10.4]) { const [x0, z0] = clPt(V, -4.8, -4.5), [x1, z1] = clPt(V, -1.2, -4.5); tube(g, [x0, G + y, z0], [x1, G + y, z1], 0.6, 0.6, 8, dark); } for (let k = 0; k < 9; k++) { const [x, z] = clPt(V, 7.2 + (k % 3) * 0.8, -9.6 + Math.floor(k / 3) * 0.9), [x2, z2] = clPt(V, 7 + (k % 3), -11.6); tube(g, [x, G, z], [x2, G + 19 + k % 4, z2], 0.32, 0.26, 5, k % 2 ? cane : c('#8a5a6a')); } for (let k = 0; k < 6; k++) C(0.4 + (k % 3) * 1.5, -6.8 + (k >> 1) * 1, 7.4, 8.9, 0.45, 7, glass, c('#c9d06a')); }
      else { const F = ['#f2a52e', '#d8402e', '#7ab03a', '#f2d23e', '#8a3a6a', '#e8762e'].map(c); for (let k = 0; k < 4; k++) { const u = -4.4 + k * 2.95; B(u - 1.3, u + 1.3, -7.6, -4, 7.4, 8, wood); for (let q = 0; q < 6; q++) ball(u - 0.75 + (q % 2) * 1.5, -7 + (q >> 1) * 1.2, 8.5, 0.72, F[k]); ball(u, -6.4, 9.4, 0.72, F[k]); ball(u, -5.2, 9.4, 0.72, F[k]); } for (let k = 0; k < 3; k++) { C(9 + k * 1.2, -9.6 + k * 2.4, 0, 2.6, 1.5, 9, straw); ball(9 + k * 1.2, -9.6 + k * 2.4, 3.2, 1.3, F[(k + 4) % 6]); } }
    } else if (V.nv === 'vaxe') {
      B(-9, -4, -10.8, -8.4, 0, 4.6, c('#c9302c')); C(-2, -9.6, 1, 5, 1.7, 10, c('#d9822b')); B(-2.8, -1.2, -10.4, -8.8, 5, 6.4, dark); C(0.8, -9.8, 0, 2.4, 1.6, 10, blue, c('#4a6a78')); C(-13, -10.4, 0, 17, 0.3, 6, steel);
      for (let k = 0; k < 3; k++) { const [x, z] = clPt(V, -13, -10); for (let t = 0; t < 12; t++) { const p = t * TAU / 12, q = (t + 1) * TAU / 12, R = 2.5, y = 12.5 - k * 3.2; sBeam(g, [x + V.dx * Math.cos(p) * R, G + y + Math.sin(p) * R, z + V.dy * Math.cos(p) * R], [x + V.dx * Math.cos(q) * R, G + y + Math.sin(q) * R, z + V.dy * Math.cos(q) * R], 0.6, dark); } } text('VÁ XE', '#c9302c', 'hieu', -13, -9.2, 17.4, 8.4, 2.6); stool(2.8, -6, blue);
    } else if (V.nv === 'ruaxe') {
      C(-10, -9, 0, 7.6, 3, 12, blue, c('#6db7e8')); B(-15.5, -13, -10.8, -8.8, 0, 3.6, c('#d9822b')); C(-6, -6, 0, 2.2, 1.3, 9, red, white); { const pts = [[-13, -8.8], [-9, -5], [-3, -6.5], [0, -4]]; for (let k = 0; k < 3; k++) { const p = clPt(V, ...pts[k]), q = clPt(V, ...pts[k + 1]); tube(g, [p[0], G + 0.35, p[1]], [q[0], G + 0.35, q[1]], 0.26, 0.26, 5, c('#e0c83a')); } } { const [x, z] = clPt(V, 3, -6); ch.g.ground.rbox(x, z, a, 17, 9, G + 0.02, G + 0.16, c('#6f7a80'), c('#7d8b92')); } text('RỬA XE', '#1f5fb0', 'hieu', -14, -8.6, 15, 9, 2.8); C(-18, -8.8, 0, 16.5, 0.22, 5, steel); C(-10, -8.7, 7, 16.5, 0.22, 5, steel);
    } else if (V.nv === 'duongsinh') { B(-27, -23, -11, -8.6, 0, 3.6, dark); C(-25, -8.5, 1, 2.9, 0.9, 9, steel); }
    else if (V.nv === 'morning') for (let k = 0; k < 4; k++) { const u = 6 + k * 3.6; C(u, -10.6, 0, 2.6, 1.3, 8, c('#a8593a'), c('#3a2c20')); ball(u, -10.6, 4.2, 1.7, k % 2 ? greens : c('#3f7f3a')); if (k % 2) ball(u + 0.5, -9.8, 5, 0.6, c('#e0507a')); }
    else if (V.nv === 'congnhan') { B(-14, -2, -10.8, -8.4, 3.2, 4, wood); for (const u of [-13, -3]) B(u - 0.6, u + 0.6, -10.6, -8.6, 0, 3.2, dark); for (let k = 0; k < 5; k++) B(8 + (k % 3) * 4, 11.6 + (k % 3) * 4, -10.8, -7.4, k > 2 ? 3 : 0, k > 2 ? 5.8 : 2.8, c(k % 2 ? '#b98a58' : '#a97b4a')); }
    else if (V.nv === 'ruong') { if (V.ripe) for (let k = 0; k < 10; k++) { const u = -24 + (k % 5) * 11, w = 6 + Math.floor(k / 5) * 9; C(u, w, 0, 3.4, 1, 7, straw); cone(u, w, 2.6, 5, 2, straw); } B(24, 28, -14, -11, 0, 2.4, blue); C(21, -12, 0, 3, 0.8, 8, white); }
    else if (V.nv === 'ship') for (let k = 0; k < 4; k++) B(4 + (k % 2) * 3, 6.6 + (k % 2) * 3, -9.6, -7.2, (k >> 1) * 2.2, 2.1 + (k >> 1) * 2.2, c(k % 2 ? '#b98a58' : '#a97b4a'));
  }
}

/* ---------- who is there ---------- */
function vhStaff(V) {
  const outA = Math.atan2(V.ny, V.nx), D = (role, u, w, a, o, k) => { const p = clAdd(V, role, u, w, a, o); if (k) p.look = vnDress(k); return p; }, few = LOWEND ? 0.45 : 0.72, k = V.nv;
  for (const [u, w] of VH_TABLE[k] || []) for (const [du, dw] of k === 'cacoc' ? [[-5, 0], [5, 0]] : [[-5, 0], [5, 0], [1.2, 4.6]]) if (Math.random() < few) D('vhngoi', u + du, w + dw, clFaceTo(V, u + du, w + dw, u, w), { sit: true, sy: CL_SIT_LOW }, k === 'cacoc' && Math.random() < 0.4 ? 'old' : null);
  if (k === 'anuong') { D('vhban', -18, -11.3, outA, { home: [-18, -11.3] }, 'baba'); if (!LOWEND) D('vhbung', -8, -4, outA, { home: [-8, -4.5] }); }
  else if (k === 'biahoi') D('vhbung', -14, -6, outA, { home: [-14, -5] }); else if (k === 'cacoc') D('vhbung', -13, -5.6, outA + Math.PI, { home: [-13, -5.6] }, 'baba');
  else if (k === 'nuocmia' || k === 'traicay') { D('vhban', 0, -10.8, outA, {}, 'baba'); if (Math.random() < 0.6) D('vhkhach', 2, 0.6, outA + Math.PI, {}); }
  else if (k === 'vaxe') { D('vhtho', 4, -6, clFaceTo(V, 4, -6, 8, -5), { sit: true, sy: CL_SIT_LOW }); if (Math.random() < 0.6) D('vhkhach', 12, -2, clFaceTo(V, 12, -2, 7, -5), {}); }
  else if (k === 'ruaxe') { D('vhrua', -1.5, -4, clFaceTo(V, -1.5, -4, 4, -6), {}); if (Math.random() < 0.5) D('vhkhach', 13, -4, outA, {}); }
  else if (k === 'ship') { const p = D('vhship', 0, -3.5, outA, {}); p.look = Object.assign(fitLook('nam_xe_om'), { shirt: pick(['#2f9e4f', '#e0702a', '#d23a2c']) }); }
  else if (k === 'duongsinh') { const n = LOWEND ? 3 : 6; for (let i = 0; i < n; i++) D('vhtap', -17 + (i % 3) * 13, i < 3 ? -9 : -3.5, i === 0 ? outA : outA, { k: i, t: 0.1 }, 'old'); }
  else if (k === 'congnhan') { const L = p => { p.look = Object.assign(p.look, { shirt: pick(['#2f5f9e', '#2f5f9e', '#5f6f7a']), pants: '#26303c', hat: false }); p.job.o = { cap: true, capCol: pick(['#f2c12e', '#f2c12e', '#e8e6de', '#2f5f9e']) }; }; for (const u of [-12, -8, -4]) if (Math.random() < 0.85) L(D('vhngoi', u, -8.6, outA, { sit: true })); L(D('vhkhach', 3, -4, clFaceTo(V, 3, -4, -2, -2), {})); L(D('vhkhach', -1, -1.6, clFaceTo(V, -1, -1.6, 3, -4), {})); }
  else if (k === 'ruong') for (let i = 0; i < (LOWEND ? 2 : 4); i++) D('vhgat', -20 + i * 12, i % 2 ? 0 : -6, 0, {}, 'baba');
  else if (k === 'morning') { D('vhquet', -10, -7, outA, {}, 'baba'); D('vhtuoi', 6, -7.4, outA + Math.PI, {}, Math.random() < 0.6 ? 'old' : null); if (Math.random() < 0.7) D('vhmo', -2, -10.4, outA + Math.PI, {}); }
}
// Người ngồi gọi món, người bưng giao món. Lời mời khách dành cho người đứng quầy.
function vhLines(k,role) {
  const L=VH_SAY[k];
  if (k==='anuong') return role==='vhbung' ? [L[1],L[0]] : [L[2],L[3]];
  if (k==='biahoi') return role==='vhbung' ? [L[2]] : L.slice(0,2);
  if (k==='cacoc') return role==='vhbung' ? L.slice(0,2) : [L[2]];
  if (k==='morning') return [L[role==='vhquet'?0:role==='vhtuoi'?1:2]];
  return L;
}
function vhJob(p, J, dt) {
  const V = J.V, r = J.role, act = (a, t) => { p.act = a; p.actT = t; };
  const say = () => {
    if (!clNearPlayer(p,100) || Math.random() >= 0.55 || p.sayCD>0) return;
    pedSay(p,vhLines(V.nv,r));
  };
  if (r === 'vhbung') {   // from the kitchen to a table, puts it down, takes the money, back
    if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 26, dt)) { J.go = null; if (J.out) { J.t = rr(1.6, 3); act(Math.random() < 0.6 ? 'take' : 'talk', J.t); VHE.served++; say(); const T = J.T; p.a = clFaceTo(V, T[0], -2, T[0], -7); } else { J.t = rr(3, 7); act('chop', J.t); p.a = Math.atan2(V.ny, V.nx) + Math.PI; } } return true; }
    if (J.t > 0) return true;
    if (J.out) { J.out = false; J.go = clPt(V, ...J.home); act(null, 0); } else { J.T = pick(VH_TABLE[V.nv]); J.out = true; J.go = clPt(V, J.T[0] - 2.6, -1.4); act('serve', 9); } return true;
  }
  if (r === 'vhquet') { if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 7, dt)) { J.go = null; J.t = rr(2, 5); say(); } else act('sweep', 0.5); return true; } if (J.t > 0) { act('sweep', 0.5); return true; } J.go = clPt(V, rr(-17, -3), rr(-9, -5)); return true; }
  if (r === 'vhgat') { if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 9, dt)) { J.go = null; J.t = rr(4, 9); act('chop', J.t); if (Math.random() < 0.3) say(); } return true; } if (J.t > 0) return true; J.go = clPt(V, clamp(clLocal(V, p.x, p.y).u + rr(-7, 7), -30, 30), clamp(clLocal(V, p.x, p.y).w + rr(-5, 5), -16, 4)); p.act = null; return true; }
  if (r === 'vhtuoi') { if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 12, dt)) { J.go = null; J.t = rr(3, 6); p.a = Math.atan2(V.ny, V.nx) + Math.PI; act('spray', J.t); say(); } return true; } if (J.t > 0) return true; J.go = clPt(V, 6 + Math.floor(Math.random() * 4) * 3.6, -7.4); p.act = null; return true; }
  if (J.t > 0) return true;
  if (r === 'vhngoi') { J.t = rr(4, 10); const q = Math.random(); const L = VH_ACT[V.nv]; act(L[Math.floor(q * L.length)], J.t * 0.9); if (V.nv === 'biahoi') { p.emo = 'happy'; p.emoT = J.t; } if (q < 0.12 && V.nv !== 'anuong') say(); }
  else if (r === 'vhban') { J.t = rr(3, 7); act(Math.random() < 0.7 ? 'cook' : 'wave', J.t * 0.8); say(); }
  else if (r === 'vhtho' || r === 'vhrua') { J.t = rr(4, 8); act(r === 'vhtho' ? 'chop' : 'sweep', J.t * 0.9); if (Math.random() < 0.4) say(); }
  else if (r === 'vhship') { J.t = rr(5, 10); act(Math.random() < 0.6 ? 'text' : 'phone', J.t * 0.9); say(); }
  else if (r === 'vhtap') { J.t = 6; act('gym', 6.5); if (J.k === 0) say(); }
  else if (r === 'vhmo') { J.t = rr(5, 9); act(Math.random() < 0.6 ? 'wave' : null, 2); say(); }
  else { J.t = rr(5, 10); act(Math.random() < 0.5 ? 'text' : 'talk', 3); }
  return true;
}
/* ---------- key G ---------- */
function vhMenu(V) { if (V.nv === 'anuong') { const d = VH_DISH[V.zone]; return [[d[1], d[2], 0.35], ['Suất mang về', Math.round(d[2] * 0.75 / 5000) * 5000, 0.25]]; } return VH_MENU[V.nv]; }
function vhHint(V) { return vhMenu(V) ? clKey() + 'GỌI MÓN · ' + V.title : null; }
function vhAction(V) {
  const M = vhMenu(V); if (!M) return;
  storyChoice(V.title, 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', [...M.map(m => m[0] + ' (' + fmtMoney(m[1]) + ', hồi ' + Math.round(m[2] * 100) + '% máu)'), 'Thôi'], i => { const m = M[i]; if (!m || !clPay(m[1])) return; if (m[0] === 'Cốc bia hơi') clDrink(0.18); clHeal(m[2]); CLP.meals++; VHE.bought++; const p = V.peds.find(q => q.job && /ban|bung/.test(q.job.role)); if (p) pedSay(p, 'nvThanks', true); });
}
/* ---------- things in the hand ---------- */
function vhModels(add) {
  const r = rgb01; add('binh', g => { g.cyl(4.4, 0, 6.2, 9, 1.2, 9, r('#3f8f5a')); sBeam(g, [5.2, 7, 0], [8, 9.4, 0], 0.36, r('#3f8f5a')); g.cone(8.2, 0, 9, 9.8, 0.7, 7, r('#3f8f5a')); }, 30);
}
function vhDraw(push) { for (const V of NV.stands) if (V.live && (V.nv === 'morning') && inView(V.x, V.y, 60)) for (const p of V.peds) if (p.state === 'job' && p.job) { if (p.job.role === 'vhtuoi') push('binh', p.x, (p.ez || 0) + 4.4, p.y, p.a); } }

// motorbikes stood on the pavement in front of the shops (live ones: spots, 2-game.js), added when the file loads
(function tvBikes() {
  const rnd = mulberry32(77031), keep = [...GANG_HQ, ...SHOPS, ...CONTACTS, ...paintZones], step = LOWEND ? 5 : 3; let n = 0;
  for (const b of buildings) {
    if (b.kind !== 'house' || !b.front || b.open || rnd() > 1 / step) continue; const f = b.front, nx = f === 'E' ? 1 : f === 'W' ? -1 : 0, ny = f === 'S' ? 1 : f === 'N' ? -1 : 0, cx = nx ? (nx > 0 ? b.x1 : b.x0) : (b.x0 + b.x1) / 2, cy = ny ? (ny > 0 ? b.y1 : b.y0) : (b.y0 + b.y1) / 2, z = tvZone(cx, cy);
    if (z === 'lang' || n >= (LOWEND ? 130 : 330)) continue; const m = 1 + Math.floor(rnd() * (z === 'trungtam' || z === 'chodem' ? 4 : 3)), u0 = (rnd() - 0.5) * 24, a = Math.atan2(ny, nx) + 0.42;
    for (let k = 0; k < m; k++) {
      const u = u0 + (k - m / 2) * 8.5, x = cx + nx * 9.5 + ny * u, y = cy + ny * 9.5 + nx * u;
      if ([[0, 0], [nx * 9, ny * 9], [-nx * 7, -ny * 7]].some(([p, q]) => solidAt(x + p, y + q) || circAt(x + p, y + q, 4) || pvPaved(x + p, y + q)) || nearAlleyMouth(x, y) || keep.some(o => dist2(o.x, o.y, x, y) < 90 * 90) || CL.V.some(V => { if (dist2(V.x, V.y, x, y) > 200 * 200) return false; const L = clLocal(V, x, y); return Math.abs(L.u) < (V.len || 60) / 2 + 12 && L.w > -60 && L.w < 60; })) continue;
      spots.push({ x, y, a, type: 'moto', tv: true, model: rnd() < 0.6 ? 'moto_vi' : undefined }); n++;
    }
  }
  VNX.bikes = n;
})();
