/* =====================================================================
   3y7-nhaviet.js: "THẬT VIỆT NAM", phần nhà phố và biển hiệu (người dùng yêu cầu).
   - tvZone(x, y): bảy khu, mỗi khu một nét riêng (phoco, trungtam, vensong, chodem, dancu, kcn, lang)
   - biển: hiệu mỗi khu một bộ tên, biển vẫy dọc, bảng giá, số nhà, tên ngõ, tên phố, biển báo giao thông,
     quảng cáo trên nóc. Chữ nằm ở phần dưới của bảng biển chung (TV_SLOT, vẽ bằng tvPaint).
   - trên nhà: quần áo phơi ở ban công, chuồng cọp, cửa sắt kéo, bình nước nóng, mái tôn chống nóng, chảo thu sóng
   prHouses (3y-props.js) gọi tvHouse cho từng nhà, buildThatViet dựng phần trên đường. Số điện thoại đều là số bịa.
   ===================================================================== */
const VNX = { on: true, n: { ao: 0, cop: 0, bien: 0, gia: 0, so: 0, keo: 0, nong: 0, ton: 0, qc: 0, pho: 0, bao: 0, ngo: 0 }, posts: [] };
const TV_NAME = { phoco: 'PHỐ CỔ', trungtam: 'TRUNG TÂM', vensong: 'VEN SÔNG', chodem: 'CHỢ ĐÊM', dancu: 'KHU DÂN CƯ', kcn: 'KHU CÔNG NGHIỆP', lang: 'NGOẠI THÀNH' };
const TV_BOX = { phoco: [493, 1813, 1760, 2587], trungtam: [3090, 890, 4830, 2630], chodem: [900, 3530, 2190, 4350], vensong: [-60, 2650, 5780, 3950] };   // x0, y0, x1, y1; the first that fits
function tvZone(x, y) {
  if (x > SPAN + 150 && x < EAST.x1 + 80 && y > EAST.y0 - 80 && y < EAST.y1 + 80) return y > 3530 ? 'kcn' : 'trungtam';
  if (x < -150 || x > SPAN + 150 || y < -150 || y > SPAN + 150) return 'lang';
  for (const k in TV_BOX) { const b = TV_BOX[k]; if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return k; }
  return 'dancu';
}
/* ---------- names ---------- */
const TV_SHOP = {
  phoco: [['HÀNG LỤA TƠ TẰM', '#7a2230'], ['BẠC MỸ NGHỆ', '#27506b'], ['ĐÈN LỒNG PHỐ CỔ', '#a8322a'], ['THUỐC BẮC', '#2d5a3a'], ['CHẢ CÁ GIA TRUYỀN', '#8a4a1e'], ['CÀ PHÊ TRỨNG', '#5a3a22'], ['Ô MAI GIA TRUYỀN', '#8a2f4a'], ['HÀNG MÃ', '#b0281e'], ['TRANH DÂN GIAN', '#6a4a1e']],
  trungtam: [['HỦ TIẾU NAM VANG', '#b8402a'], ['CƠM TẤM SƯỜN BÌ', '#c4691c'], ['CÀ PHÊ SỮA ĐÁ', '#5a3420'], ['ĐIỆN THOẠI TRẢ GÓP', '#1f5fb0'], ['VÀNG BẠC ĐÁ QUÝ', '#a3201c'], ['THỜI TRANG NỮ', '#a83a72'], ['NHÀ THUỐC 24H', '#1a7a48']],
  vensong: [['CÁ LÓC NƯỚNG TRUI', '#8a4a1e'], ['VẬT TƯ GHE XUỒNG', '#27506b'], ['VỰA TRÁI CÂY', '#2f7a34'], ['BÁNH XÈO MIỀN TÂY', '#b8741c'], ['LẨU MẮM', '#8a2f2a'], ['MẮM CÁ LINH', '#6a4a1e']],
  dancu: [['TẠP HÓA CÔ BA', '#c23030'], ['RỬA XE 30K', '#1f5fb0'], ['BÚN BÒ HUẾ', '#a8322a'], ['NƯỚC MÍA SẦU RIÊNG', '#2f7a34'], ['PHÒNG TRỌ GIÁ RẺ', '#1f5fb0'], ['GAS - NƯỚC BÌNH', '#24518f'], ['SỬA ĐIỀU HÒA', '#24518f']],
  kcn: [['CƠM CÔNG NHÂN 25K', '#c4691c'], ['BẢO HỘ LAO ĐỘNG', '#24518f'], ['CƠ KHÍ - HÀN XÌ', '#4a5058'], ['LỐP XE TẢI', '#33383d'], ['TUYỂN 200 CÔNG NHÂN', '#a8322a']],
};
TV_SHOP.chodem = TV_SHOP.dancu; TV_SHOP.lang = [['VẬT LIỆU XÂY DỰNG', '#8a4a1e'], ['GIỐNG CÂY TRỒNG', '#2f7a34'], ['THỨC ĂN CHĂN NUÔI', '#24518f'], ['TẠP HÓA CÔ BA', '#c23030'], ['XAY XÁT GẠO', '#8a6a1e']];
const TV_TRADES = new Set(Object.values(TV_SHOP).flat().map(q => q[0]));
const TV_GATE = new Set(['PHỐ CỔ', 'CHỢ ĐÊM', 'LÀNG VĂN HÓA', 'BẾN ĐÒ']);
const TV_DOC = {
  phoco: [['PHỞ GÀ', '#a8322a'], ['BÚN ĐẬU', '#6a4a1e'], ['CHÈ', '#2f7a34'], ['MAY ÁO DÀI', '#7a2230'], ['KHÁCH SẠN', '#24518f'], ['THUỐC NAM', '#2d5a3a']],
  trungtam: [['KARAOKE', '#c2187a'], ['HOTEL', '#1f5fb0'], ['NHA KHOA', '#1a8aa0'], ['SPA', '#a83a72'], ['LẨU DÊ', '#c4321c'], ['BIDA', '#1a7a48'], ['TRÀ SỮA', '#c4691c'], ['CẦM ĐỒ', '#b02020']],
  dancu: [['NHÀ NGHỈ', '#24518f'], ['CƠM PHỞ', '#b8402a'], ['GỘI ĐẦU', '#a83a72'], ['SỬA XE', '#33383d'], ['GIẶT LÀ', '#1a8aa0'], ['INTERNET', '#1f5fb0'], ['CẮT TÓC', '#24518f']],
  vensong: [['HẢI SẢN', '#1a6a90'], ['LẨU CÁ', '#c4321c'], ['NHÀ TRỌ', '#24518f'], ['CƠM PHỞ', '#b8402a']],
  kcn: [['NHÀ TRỌ', '#24518f'], ['CƠM', '#c4691c'], ['XĂM LỐP', '#33383d'], ['CẦM ĐỒ', '#b02020']],
};
TV_DOC.chodem = TV_DOC.trungtam; TV_DOC.lang = TV_DOC.vensong;
// price boards on the pavement: title | dish, price...
const TV_GIA = ['PHỞ BÒ|Tái 40k|Chín 40k|Gầu 45k|Quẩy 5k', 'CƠM|Sườn 35k|Gà 35k|Cá 30k|Canh 0đ', 'CÀ PHÊ|Đen 15k|Nâu 18k|Bạc xỉu 20k|Trà đá 3k', 'NƯỚC MÍA|Ly 10k|Tắc 12k|Sầu riêng 20k|Dừa 15k', 'SỬA XE|Vá 30k|Bơm 5k|Thay dầu 100k|Rửa 30k', 'BÚN BÒ|Thường 40k|Đặc biệt 55k|Giò heo 50k|Thêm chả 10k',
  'PHÒNG TRỌ|1tr5 / tháng|Điện 3k5|Nước 80k|0900 000 247', 'BÁNH MÌ|Trứng 15k|Pa tê 20k|Thập cẩm 25k|Bơ 10k', 'CẮT TÓC|Nam 50k|Gội 30k|Nhuộm 200k|Cạo râu 20k', 'BIA HƠI|Cốc 12k|Lạc 15k|Nem chua 30k|Đậu 25k', 'SIM THẺ|Nạp thẻ|Dán màn 30k|Ốp lưng 50k|Sạc 80k', 'GIẶT LÀ|1kg 12k|Chăn 60k|Vest 80k|Lấy ngay'];
const TV_QC = ['NƯỚC MẮM CÁ CƠM|Ngon từng giọt · 0900 000 588|#8a2f1a', 'BIA PHỐ|Một, hai, ba, dzô!|#1a6a3a', 'CÀ PHÊ PHIN|Đậm vị quê nhà|#4a2a1a', 'MÌ TÔM BA GÀ|Nửa đêm vẫn ngon|#c4321c', 'XE MÁY TRẢ GÓP|0 đồng lấy xe ngay · 0900 000 929|#1f4fa0', 'BÁN ĐẤT NỀN|Sổ đỏ trao tay · 0900 000 686|#a3201c', 'TÔN - THÉP|Bền hơn mái nhà bà ngoại|#24518f', 'TRÀ CHANH VỈA HÈ|Mát từ đầu ngõ|#2f7a34'];
const TV_STREET_H = ['PHỐ HÀNG THAN', 'PHỐ NHÀ THỜ', 'ĐƯỜNG BA GIAI', 'ĐƯỜNG LÊ LỢI', 'PHỐ HÀNG LỤA', 'PHỐ HÀNG BẠC', 'ĐƯỜNG BỜ KÊNH', 'ĐƯỜNG BẾN GHE', 'PHỐ CHỢ ĐÊM', 'ĐƯỜNG HAI BÀ TRƯNG', 'PHỐ CÂY GẠO', 'ĐƯỜNG VÀNH ĐAI', 'PHỐ GA CŨ', 'ĐƯỜNG CẦU VƯỢT'];
const TV_STREET_V = ['ĐƯỜNG ĐÊ', 'PHỐ HÀNG CÁ', 'PHỐ HÀNG THIẾC', 'PHỐ HÀNG CHIẾU', 'NGÕ CHỢ', 'PHỐ GIẾNG NƯỚC', 'ĐƯỜNG KHÔNG NGỦ', 'ĐƯỜNG NGUYỄN HUỆ', 'ĐƯỜNG TRẦN HƯNG ĐẠO', 'ĐƯỜNG ĐỒNG KHỞI', 'PHỐ LÒ RÈN', 'PHỐ CÂY ĐA', 'ĐƯỜNG BỜ ĐÔNG', 'ĐƯỜNG CẦU MỚI'];
const TV_ALLEY = ['NGÕ 12', 'NGÕ 45', 'NGÕ 78', 'HẺM 23', 'HẺM 101', 'NGÁCH 45/6', 'NGÕ 3', 'HẺM 9', 'NGÕ CỤT 17', 'NGÕ 156'];

/* ---------- the signs' own part of the shared sheet ---------- */
// kind: [w, h, how many, top row]; on phones the whole part is half the size
const TV_K = LOWEND ? 0.5 : 1, TV_Y0 = SIGN_H - Math.round(1704 * TV_K);
const TV_SLOT = { doc: [48, 192, 84, 0], bang: [256, 128, 16, 384], gia: [96, 128, 21, 640], hieu: [256, 64, 64, 768], ngo: [160, 40, 60, 1280], so: [64, 40, 128, 1480], bao: [64, 64, 32, 1640] };
const TV_USED = {};
function tvSlot(text, color, kind) {
  const [w, h, max, top] = TV_SLOT[kind], n = TV_USED[kind] || 0, per = Math.floor(2048 / w); TV_USED[kind] = n + 1;
  const k = n % max, x = (k % per) * w * TV_K, y = TV_Y0 + (top + Math.floor(k / per) * h) * TV_K, W = w * TV_K, H = h * TV_K;
  return { text, color, kind, x, y, w, h, tv: true, u0: (x + 0.5) / 2048, v0: (y + 0.5) / SIGN_H, u1: (x + W - 0.5) / 2048, v1: (y + H - 0.5) / SIGN_H };
}
function tvFit(g, t, font, size, max) { g.font = font.replace('$', size); const w = g.measureText(t).width; if (w > max) g.font = font.replace('$', (size * max / w).toFixed(1)); }
function tvPaint(g, s) {
  const W = s.w, H = s.h, P = s.text.split('|'), r = mulberry32(hash3(s.text.length, s.text.charCodeAt(0), s.text.charCodeAt(s.text.length - 1))), F = '900 $px "Arial Black", Arial, sans-serif', B = 'bold $px Arial, sans-serif';
  g.scale(TV_K, TV_K); g.textAlign = 'center'; g.textBaseline = 'middle';
  const grime = n => { for (let k = 0; k < n; k++) { g.fillStyle = `rgba(60,42,25,${0.05 + r() * 0.13})`; g.fillRect(r() * W, 0, 1 + r() * 2, H * (0.1 + r() * 0.5)); } };
  if (s.kind === 'hieu' && TV_GATE.has(s.text)) {   // a gate or a landing: gold letters, no trade line
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, s.color); gr.addColorStop(1, '#3a1210'); g.fillStyle = s.color === '#8a2a1e' ? gr : s.color; g.fillRect(0, 0, W, H); g.strokeStyle = '#f2c96a'; g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H - 8); tvFit(g, s.text, 'bold $px "Times New Roman", serif', 44, W - 30); g.fillStyle = '#ffe08a'; g.fillText(s.text, W / 2, H / 2 + 2); grime(6); return;
  }
  if (s.kind === 'hieu') { paintShopFascia(g, s); return; }
  if (s.kind === 'doc') {   // a light box hung out over the pavement, letters one under another
    g.fillStyle = s.color; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffe9a8'; g.lineWidth = 3; g.strokeRect(3, 3, W - 6, H - 6);
    const T = s.text.replace(/ /g, '·').split(''), step = (H - 34) / T.length, fs = Math.min(30, step * 1.05); g.font = F.replace('$', fs.toFixed(1)); g.fillStyle = '#fff6d8';
    T.forEach((c, k) => { if (c !== '·') g.fillText(c, W / 2, 12 + step * (k + 0.5), W - 10); }); g.font = 'bold 7px Arial'; g.fillText('0900 000', W / 2, H - 18); g.fillText(100 + Math.floor(r() * 899) + '', W / 2, H - 10); grime(9); return;
  }
  if (s.kind === 'gia') {
    g.fillStyle = s.text.length % 3 ? '#1f2a24' : '#f2ead2'; g.fillRect(0, 0, W, H); const ink = s.text.length % 3 ? '#fdf6dc' : '#23323a'; g.strokeStyle = '#7a5230'; g.lineWidth = 5; g.strokeRect(2, 2, W - 4, H - 4);
    g.fillStyle = s.text.length % 3 ? '#ffd23f' : '#b3261e'; tvFit(g, P[0], F, 19, W - 16); g.fillText(P[0], W / 2, 20); g.fillStyle = ink; P.slice(1).forEach((t, k) => { tvFit(g, t, B, 15, W - 16); g.fillText(t, W / 2, 44 + k * 21); }); return;
  }
  if (s.kind === 'bang') {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, P[2]); gr.addColorStop(1, '#f2c14e'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 0.22; g.fillStyle = '#fff'; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(r() * W, r() * H, 12 + r() * 36, 0, TAU); g.fill(); } g.globalAlpha = 1;
    tvFit(g, P[0], F, 40, W - 24); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = P[2]; g.strokeText(P[0], W / 2, 52); g.fillStyle = '#fff8e0'; g.fillText(P[0], W / 2, 52); g.fillStyle = '#1b1b1f'; g.fillRect(0, 92, W, 24); g.fillStyle = '#ffe36b'; tvFit(g, P[1], B, 17, W - 20); g.fillText(P[1], W / 2, 104); grime(14); return;
  }
  if (s.kind === 'ngo' || s.kind === 'so') {
    g.fillStyle = s.color; g.fillRect(0, 0, W, H); g.strokeStyle = '#f4f6f8'; g.lineWidth = 2; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = '#ffffff'; tvFit(g, s.text, B, s.kind === 'so' ? 24 : 21, W - 16); g.fillText(s.text, W / 2, H / 2 + 1); grime(4); return;
  }
  // road signs, on a clear ground
  g.clearRect(0, 0, W, H); const c = (R, col) => { g.fillStyle = col; g.beginPath(); g.arc(32, 32, R, 0, TAU); g.fill(); }, tri = (k, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(32, 4 + k); g.lineTo(62 - k * 0.9, 58 - k * 0.55); g.lineTo(2 + k * 0.9, 58 - k * 0.55); g.closePath(); g.fill(); }, bar = a => { g.save(); g.translate(32, 32); g.rotate(a); g.fillStyle = '#d3202a'; g.fillRect(-28, -3.5, 56, 7); g.restore(); };
  if (P[0] === 'camdo') { c(31, '#d3202a'); c(25, '#1f56b0'); bar(Math.PI / 4); }
  else if (P[0] === 'camdung') { c(31, '#d3202a'); c(25, '#1f56b0'); bar(Math.PI / 4); bar(-Math.PI / 4); }
  else if (P[0] === 'cam') { c(31, '#d3202a'); g.fillStyle = '#fff'; g.fillRect(9, 26, 46, 12); }
  else if (P[0] === 'toc') { c(31, '#d3202a'); c(25, '#fbfbf6'); g.fillStyle = '#16181a'; g.font = 'bold 30px Arial'; g.fillText(P[1], 32, 34); }
  else if (P[0] === 'vong') { c(31, '#1f56b0'); g.strokeStyle = '#fff'; g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(32, 32, 15, k * 2.09 + 0.2, k * 2.09 + 1.6); g.stroke(); } }
  else if (P[0] === 'ngdi') { g.fillStyle = '#1f56b0'; g.fillRect(1, 1, 62, 62); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 8); g.lineTo(56, 54); g.lineTo(8, 54); g.fill(); g.fillStyle = '#16181a'; g.beginPath(); g.arc(33, 26, 4, 0, TAU); g.fill(); g.fillRect(30, 30, 6, 12); g.fillRect(25, 42, 5, 9); g.fillRect(36, 42, 5, 9); }
  else { tri(0, '#d3202a'); tri(9, '#ffd21e'); g.fillStyle = '#16181a'; if (P[0] === 'treem') { for (const x of [25, 39]) { g.beginPath(); g.arc(x, 31, 3.4, 0, TAU); g.fill(); g.fillRect(x - 2.4, 35, 5, 9); g.fillRect(x - 3.4, 43, 2.6, 7); g.fillRect(x + 1.2, 43, 2.6, 7); } } else { g.font = 'bold 34px Arial'; g.fillText('!', 32, 42); } }
}
/* ---------- boards in space ---------- */
// centre of the foot (x, y, z), facing (nx, nz)
function tvBoard(ch, text, color, kind, x, y, z, nx, nz, w, h) {
  const s = signSlot(text, color, kind), ex = nz * w / 2, ez = -nx * w / 2;
  ch.g.sign.quad([x - ex, y, z - ez], [x + ex, y, z + ez], [x + ex, y + h, z + ez], [x - ex, y + h, z - ez], [nx, 0, nz], [1, 1, 1], [s.u0, s.v1, s.u1, s.v1, s.u1, s.v0, s.u0, s.v0]);
}
const TV_C = { bar: [0.46, 0.48, 0.5, 18], rust: [0.42, 0.29, 0.2, 18], dark: [0.16, 0.17, 0.18, 18], inox: [0.78, 0.8, 0.82, 18], tin: [0.42, 0.52, 0.6, 12], tin2: [0.6, 0.32, 0.24, 12], pane: [0.09, 0.13, 0.24, 18], white: [0.86, 0.86, 0.83, 18] };
const TV_CLOTH = ['#d64541', '#f2efe6', '#3a7bbf', '#e8b53a', '#5a8f5a', '#e07aa0', '#2b2f3a', '#9fc3d6', '#f2efe6', '#8a5a9a'].map(rgb01);
// which facades each district likes (kitRowVN); null: as before
const TV_OLD = ['vn_phap', 'vn_phap', 'vn_phap', 'vn_gachmoc', 'vn_cap4', 'vn_tapthe'], TV_LOW = ['vn_cap4', 'vn_cap4', 'vn_gachmoc'];
const TV_PAINT = { phoco: ['#e0b04a', '#d6a24a', '#cfae72', '#b9a06a', '#9db08c', '#e2c88a'], vensong: ['#8fb7c2', '#a7c4a0', '#d8c9a2', '#7fa6b8', '#d9b48a'], trungtam: ['#eceae4', '#e6d3c2', '#c9d6df', '#efe0b0', '#dcc4cf'] };
function tvModel(o, sd, k) {
  const z = tvZone(o.cx, o.cz), q = (hash3(sd, k, 611) % 1000) / 1000;
  if (z === 'phoco' && q < 0.7) return TV_OLD[Math.floor(q / 0.7 * TV_OLD.length)];
  if (z === 'vensong' && q < 0.3 && o.h < 80) return TV_LOW[Math.floor(q / 0.3 * TV_LOW.length)];
  return null;
}
function tvPaintWall(o, sd, wall) { const L = TV_PAINT[tvZone(o.cx, o.cz)]; return L && sd % 10 < 7 ? mix3(rgb01(L[(sd >>> 4) % L.length]), wall, 0.18) : wall; }
// the trade over a shop: mostly the district's own
function tvTrade(x, z, rnd) { const L = TV_SHOP[tvZone(x, z)]; return rnd() < 0.55 ? L[Math.floor(rnd() * L.length)] : null; }

/* ---------- on one house ---------- */
// W: model metres → world; q: { F, W, SG, aw, hw, out, shop, board, y }
function tvHouse(h, q) {
  if (!VNX.on) return;
  const { F, W, SG, hw } = q, z = tvZone(h.x, h.z), rnd = mulberry32((hash3(h.x | 0, h.z | 0, 1203) >>> 0) + 5), S = SG.solid, T = SG.thin, f = h.f, r = h.ux, C = TV_C, ch = { g: SG }, few = LOWEND ? 0.5 : 1, busy = z !== 'lang' ? 1 : 0.55;
  const B = (x0, x1, y0, y1, d0, d1, c, g) => { const a = W((x0 + x1) / 2, y0, (d0 + d1) / 2), b = W(0, y1, 0)[1]; (g || S).rbox(a[0], a[2], Math.atan2(r[1], r[0]), Math.abs(x1 - x0) * h.sR, Math.abs(d1 - d0) * h.sF, a[1], b, c); };
  // balconies
  for (const b of F.bal) {
    const t = rnd(), old = z === 'phoco' || z === 'dancu' || z === 'vensong', x0 = -hw * 0.86, x1 = hw * 0.86;
    if (t < (old ? 0.24 : 0.12) * few && b.back - b.d > 0.4 && h.name !== 'vn_tapthe') {   // chuồng cọp: a cage of steel bars round the balcony
      const c = rnd() < 0.5 ? C.inox : C.rust, top = b.y + 1.62, d = b.d + 0.03; VNX.n.cop++;
      for (let k = 0, n = LOWEND ? 9 : 15; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, p = W(x - 0.014, b.y, d), p2 = W(x + 0.014, top, d); S.quad(p, [p2[0], p[1], p2[2]], p2, [p[0], p2[1], p[2]], [f[0], 0, f[1]], c); }
      for (const y of [b.y + 0.55, b.y + 1.1, top]) B(x0, x1, y, y + 0.035, d - 0.02, d + 0.02, c); B(x0 - 0.05, x1 + 0.05, top + 0.03, top + 0.07, d - 0.18, b.back, rnd() < 0.5 ? C.tin : C.tin2);
    } else if (t < (old ? 0.72 : 0.42) * few) {   // the washing
      const y = b.y + 0.62 + rnd() * 0.15, d = b.d - 0.04, n = 3 + Math.floor(rnd() * 4), w0 = (x1 - x0) * 0.8 / n; VNX.n.ao++; B(x0 * 0.9, x1 * 0.9, y, y + 0.03, d - 0.015, d + 0.015, C.inox);
      for (let k = 0; k < n; k++) { if (rnd() < 0.15) continue; const a = x0 * 0.85 + k * w0, w = w0 * (0.62 + rnd() * 0.25), l = 0.5 + rnd() * 0.5, c0 = TV_CLOTH[Math.floor(rnd() * TV_CLOTH.length)], c = [c0[0], c0[1], c0[2], 20], p = [W(a, y - l, d - 0.03), W(a + w, y - l, d - 0.05), W(a + w, y, d), W(a, y, d)]; T.quad(p[0], p[1], p[2], p[3], [f[0], 0, f[1]], c); T.quad(p[0], p[1], p[2], p[3], [-f[0], 0, -f[1]], c); }
    } else if (t > 0.9 && !LOWEND) { const p = W(rnd() * hw - hw / 2, b.y - 0.1, b.d + 0.05); for (let k = 0; k < 3; k++) S.ico(p[0] + r[0] * (k * 3 - 3), p[1] + 1.2, p[2] + r[1] * (k * 3 - 3), 1.6, rgb01(k % 2 ? '#4b8a3c' : '#c94f7a'), 0.8); }
  }
  // cửa sắt kéo: the folding gate across a house that is not a shop
  if (!q.shop && F.ground < 1e5 && rnd() < 0.4 * few) {
    const c = [[0.2, 0.42, 0.36, 18], [0.24, 0.36, 0.52, 18], [0.5, 0.52, 0.53, 18]][Math.floor(rnd() * 3)], x0 = -hw * 0.6, x1 = hw * 0.6, d = F.ground - 0.05, n = LOWEND ? 8 : 14; VNX.n.keo++;
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, p = W(x - 0.025, 0.06, d), p2 = W(x + 0.025, 2.55, d); S.quad(p, [p2[0], p[1], p2[2]], p2, [p[0], p2[1], p[2]], [f[0], 0, f[1]], c); if (k < n && !LOWEND) for (const y of [0.5, 1.15, 1.8]) { const e = (x1 - x0) / n, u = W(x, y, d - 0.01), v = W(x + e, y + 0.6, d - 0.01), w = [0, 0.35, 0]; S.quad(u, v, [v[0], v[1] + w[1], v[2]], [u[0], u[1] + w[1], u[2]], [f[0], 0, f[1]], c); } }
    B(x0, x1, 2.52, 2.62, d - 0.06, d + 0.03, c); B(x0, x1, 0, 0.06, d - 0.06, d + 0.03, c);
  }
  // the number of the house
  if (F.ground < 1e5 && rnd() < 0.7 * few) { const p = W(hw * 0.82, 2.05, F.ground - 0.03), n = 1 + Math.floor(rnd() * 60); VNX.n.so++; tvBoard(ch, (rnd() < 0.3 ? n + 'B' : n * 2 + '').slice(0, 4), '#1d4fa3', 'so', p[0], p[1], p[2], f[0], f[1], 3.4, 2.1); }
  // the light box hung out over the pavement
  if ((q.shop || z === 'trungtam') && h.top > 58 && rnd() < ({ trungtam: 0.8, chodem: 0.75, phoco: 0.5, dancu: 0.45, vensong: 0.45, kcn: 0.35, lang: 0.2 })[z] * few) {
    const L = TV_DOC[z], b = L[Math.floor(rnd() * L.length)], s = rnd() < 0.5 ? -1 : 1, p = W(s * (hw - 0.16), 0, 0), y = 37 + rnd() * 5, H = 24, d = W(0, 0, F.up)[0] * f[0] + W(0, 0, F.up)[2] * f[1], off = d - (p[0] * f[0] + p[2] * f[1]), cx = p[0] + f[0] * (off + 5.2), cz = p[2] + f[1] * (off + 5.2);
    if (F.up < 1e5) { VNX.n.bien++; for (const k of [-1, 1]) tvBoard(ch, b[0], b[1], 'doc', cx + r[0] * k * 0.62, y, cz + r[1] * k * 0.62, r[0] * k, r[1] * k, 6, H); S.rbox(cx, cz, Math.atan2(f[1], f[0]), 6.4, 1.1, y - 0.3, y + H + 0.3, C.dark); for (const k of [2, H - 3]) S.rbox(cx - f[0] * 4, cz - f[1] * 4, Math.atan2(f[1], f[0]), 3, 0.5, y + k, y + k + 0.5, C.bar); if (b[0].length < 9 || z === 'trungtam') SIGNGLOW.push({ x: cx + f[0] * 3, y: y + H / 2, z: cz + f[1] * 3, s: 26, c: rgb01(b[1]) }); }
  }
  // a price board by the door
  if (q.shop && rnd() < 0.34 * few) { const p = W(hw * (rnd() < 0.5 ? -0.55 : 0.55), 0, F.ground), x = p[0] + f[0] * 9, y = p[2] + f[1] * 9; if (!PV.asphalt(x, y) && !circAt(x, y, 3) && !solidAt(x, y)) { const g = groundZ(x, y), t = TV_GIA[Math.floor(rnd() * TV_GIA.length)], a = Math.atan2(f[1], f[0]) + (rnd() - 0.5) * 0.7, c = Math.cos(a), s = Math.sin(a); VNX.n.gia++; for (const k of [-1, 1]) tvBoard(ch, t, '#222222', 'gia', x + c * k * 0.5, g + 0.8, y + s * k * 0.5, c * k, s * k, 5.4, 7.2); S.rbox(x, y, a + Math.PI / 2, 5.6, 0.7, g + 0.1, g + 8.1, [0.45, 0.3, 0.18, 10]); } }
  // on the roof
  const p = W((rnd() - 0.5) * hw * 0.7, 0, h.D.mx[2] * (0.1 + rnd() * 0.5)), y = roofAt(h, p[0], p[2]), flat = y > 30 && [[5, 0], [-5, 0], [0, 6], [0, -6]].every(([a, b]) => Math.abs(roofAt(h, p[0] + a, p[2] + b) - y) < 1);
  if (flat) {
    const t = rnd(), ax = Math.atan2(r[1], r[0]), P = (u, w, yy) => [p[0] + r[0] * u + f[0] * w, yy, p[2] + r[1] * u + f[1] * w];
    if (z === 'trungtam' && t < 0.1 && y > 90) {   // an advertisement on the roof
      const b = TV_QC[Math.floor(rnd() * TV_QC.length)], o = P(0, hw * 4, 0), w = 34, H = 17; VNX.n.qc++; for (const k of [-1, 1]) { tvBoard(ch, b, '#ffffff', 'bang', o[0] + f[0] * k * 0.5, y + 5, o[2] + f[1] * k * 0.5, f[0] * k, f[1] * k, w, H); S.rbox(o[0] + r[0] * k * 13, o[2] + r[1] * k * 13, ax, 0.8, 0.8, y, y + 5, C.bar); } S.rbox(o[0], o[2], ax, w + 0.8, 0.8, y + 4.6, y + H + 5.4, C.dark); SIGNGLOW.push({ x: o[0], y: y + 14, z: o[2], s: 40, c: [1, 0.85, 0.6] });
    } else if (t < 0.3 * busy) {   // the solar water heater
      VNX.n.nong++; const a = P(-7, 5, y + 1.5), b = P(7, 5, y + 1.5), c = P(7, -5, y + 7.5), d = P(-7, -5, y + 7.5), n = [f[0] * 0.5, 0.85, f[1] * 0.5]; S.quad(a, b, c, d, n, C.pane); S.quad(a, b, c, d, [-n[0], -0.85, -n[2]], C.bar); for (let k = 1; k < 8; k++) { const u = -7 + k * 1.75, e = P(u - 0.18, 5, y + 1.65), g = P(u + 0.18, 5, y + 1.65), m = P(u + 0.18, -5, y + 7.65), l = P(u - 0.18, -5, y + 7.65); S.quad(e, g, m, l, n, [0.35, 0.42, 0.55, 18]); }
      tube(S, P(-7.6, -5.6, y + 8.6), P(7.6, -5.6, y + 8.6), 1.7, 1.7, 9, C.inox); for (const u of [-6, 6]) { const q2 = P(u, -5.4, 0); S.rbox(q2[0], q2[2], ax, 0.5, 0.5, y, y + 7.4, C.bar); }
    } else if (t < 0.55 * busy) {   // a tin roof over the terrace against the heat
      VNX.n.ton++; const w = hw * h.sR * 0.82, c = rnd() < 0.5 ? C.tin : rnd() < 0.5 ? C.tin2 : [0.34, 0.5, 0.42, 12], H = 21; const a = P(-w, 10, y + H - 3), b = P(w, 10, y + H - 3), d = P(w, -10, y + H), e = P(-w, -10, y + H); S.quad(a, b, d, e, [f[0] * 0.14, 1, f[1] * 0.14], c); S.quad(a, b, d, e, [-f[0] * 0.14, -1, -f[1] * 0.14], shade(c, 0.7)); for (const u of [-w + 1, w - 1]) for (const v of [-9, 9]) { const q2 = P(u, v, 0); if (roofAt(h, q2[0], q2[2]) > y - 1) S.rbox(q2[0], q2[2], ax, 0.6, 0.6, y, y + H - 1.5 - v * 0.15, C.bar); }
    } else if (t < 0.7) { const c = P(0, 0, 0); S.cyl(c[0], c[2], y, y + 7, 0.3, 5, C.bar); S.cone(c[0] + f[0], c[2] + f[1], y + 6, y + 8.4, 3.4, 10, C.white); }
  }
}

/* ---------- along the streets: name plates, lane signs, road signs ---------- */
function tvFree(x, y, r) { return !PV.asphalt(x, y) && !solidAt(x, y) && !circAt(x, y, r) && Math.abs(groundZ(x, y)) < 1.5; }
function tvPost(x, y, h, c) { const S = chunkAt(x, y).g.solid; S.cyl(x, y, 0, h, 0.42, 6, c || TV_C.bar, c || TV_C.bar); addCirc(x, y, 0.8, 'post').thin = true; }
function buildThatViet() {
  if (!VNX.on) return; const rnd = mulberry32(90121);
  // blue plates with the street's name on a corner of each crossroads
  for (const n of nodes) {
    if (n.land || n.south || n.north || n.deck || (n.nb || []).length < 3) continue; const i = Math.round(n.x / CELL), j = Math.round(n.y / CELL); if (Math.abs(n.x - i * CELL) > 1 || Math.abs(n.y - j * CELL) > 1 || i < 0 || j < 0 || (n.x > SPAN + 1 && !n.east)) continue;
    const s = (i + j) % 2 ? 1 : -1, x = n.x + s * (CRW + 9), y = n.y + (CRW + 16); if (!tvFree(x, y, 2)) continue;
    const ch = chunkAt(x, y), H = TV_STREET_H[j % 14], V = TV_STREET_V[i % 14]; tvPost(x, y, 27.5); VNX.n.pho++;
    for (const k of [-1, 1]) { tvBoard(ch, H, '#17479e', 'ngo', x, 23.6, y + k * 0.5, 0, k, 14, 3.5); tvBoard(ch, V, '#17479e', 'ngo', x + k * 0.5, 19.6, y, k, 0, 14, 3.5); }
    ch.g.solid.box(x - 7.1, 23.5, y - 0.35, x + 7.1, 27.2, y + 0.35, TV_C.dark); ch.g.solid.box(x - 0.35, 19.5, y - 7.1, x + 0.35, 23.2, y + 7.1, TV_C.dark);
  }
  // the lane's number at its mouth
  alleyMouths.forEach((m, k) => {
    const r = regionAtPoint(m[0], m[1]); if (!r) return; const A = r.alley, hor = A ? A.h : Math.abs(m[0] - r.cx) > Math.abs(m[1] - r.cy);
    for (const s of k % 2 ? [1, -1] : [-1, 1]) { const x = m[0] + (hor ? 0 : s * 13), y = m[1] + (hor ? s * 13 : 0); if (!tvFree(x, y, 1.5)) continue; const nx = hor ? Math.sign(m[0] - r.cx) : 0, ny = hor ? 0 : Math.sign(m[1] - r.cy), ch = chunkAt(x, y); tvPost(x, y, 27); for (const q of [-1, 1]) tvBoard(ch, TV_ALLEY[hash3(k, 3, 9) % TV_ALLEY.length], '#17479e', 'ngo', x + nx * q * 0.5, 23.2, y + ny * q * 0.5, nx * q, ny * q, 12, 3); ch.g.solid.box(x - (nx ? 0.35 : 6.1), 23.1, y - (nx ? 6.1 : 0.35), x + (nx ? 0.35 : 6.1), 26.3, y + (nx ? 6.1 : 0.35), TV_C.dark); VNX.n.ngo++; break; }
  });
  // road signs: round, square and three-cornered, facing the traffic that comes up to them
  const KIND = ['camdo', 'toc|40', 'ngdi', 'camdung', 'treem', 'nguy', 'camdo', 'toc|50', 'camdo', 'vong'];
  for (const e of edges) {
    if (e.south || e.fly || e.bridge || e.deck) continue; const hw = pvHalf(e); if (!hw || rnd() > (e.land ? 0.4 : 0.55)) continue; const A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y); if (L < 200) continue;
    const ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, dir = rnd() < 0.5 ? 1 : -1, t = L * (0.3 + rnd() * 0.4);
    for (const o of [hw + 4, hw + 7]) { const x = A.x + ux * t - uy * dir * o, y = A.y + uy * t + ux * dir * o; if (!tvFree(x, y, 3)) continue; const k = KIND[Math.floor(rnd() * KIND.length)], ch = chunkAt(x, y), nx = -ux * dir, ny = -uy * dir; tvPost(x, y, 28.5, TV_C.white); tvBoard(ch, k, '#ffffff', 'bao', x + nx * 0.55, 21.5, y + ny * 0.55, nx, ny, 7, 7); ch.g.solid.cyl(x, y, 21.7, 22.1, 0.6, 6, TV_C.bar, TV_C.bar); VNX.n.bao++; break; }
  }
}
