/* =====================================================================
   6zzu-quanao.js: ĐỔI QUẦN ÁO, NGOẠI HÌNH (người dùng yêu cầu). Tiệm quần áo (loại tiệm 'ao', 3 tiệm) và tiệm tóc
   mở cùng một màn: bấm một món để mặc thử (thấy ngay trên người), bấm lần nữa để mua. Món đã mua giữ mãi.
   AO.on: đang mặc gì { mục: món }; AO.own: đã mua; look.ao: phần vẽ thêm trên người (tóc, mũ, kính, khẩu trang…).
   Món có `need` không bán bằng tiền suông: phải làm được việc đó trước. Thay đồ lúc công an mất dấu thì bớt 2 sao.
   ===================================================================== */
Object.assign(PSAY, { stAoHi: ['Mua gì cứ tự nhiên nhé!'], stAoAsk: ['Áo này còn cỡ to hơn không chị?'], stAoSell: ['Kiểu này đang mốt đấy!', 'Đủ rồi, cảm ơn nhé!'], stAoTalk: ['Màu này chất quá!', 'Đẹp thật đấy!', 'Lại tăng giá rồi à?'] });
STORE_K.ao = { name: 'TIỆM QUẦN ÁO', open: [[7, 23]], col: '#c08bff', icon: '👕', p: 'stAo', hint: 'THỬ ĐỒ, MUA ĐỒ', t: ['THỜI TRANG ĐÊM', 'SHOP QUẦN ÁO CÔ HẠNH', 'ĐỒ HIỆU PHỐ CŨ'], n: 3, k: 'ao', hi: 'stAoHi', ask: 'stAoAsk', sell: 'stAoSell', talk: 'stAoTalk' };
const AO = { on: {}, own: {}, tryOn: {}, open: null, tab: 'ao', last: null, zom: 0, yaw: 0, spin: 0, hideT: -999, was: '', bought: 0 };
// what has to be done first
const AO_NEED = {
  mai: ['Tìm đủ 26 thùng đồ trên mái nhà', () => !!LEO.cr && Object.keys(LEO.got).length >= LEO.cr.length],
  tt: ['Kết thân với băng Trẻ Trâu', () => !!(G.tt || G.ttFriend)], story: ['Đi hết 5 hồi cốt truyện', () => STORY.done >= STORY_N], ma: ['Giải 4 bí ẩn trong sổ tay', () => ghoN() >= 4],
  linh: ['Nhập ngũ', () => !!NN.on], bay: ['Ngắm đủ 3 cảnh từ trên trời', () => Object.keys(AER.see).length >= 3], lv10: ['Lên cấp 10', () => SKL.lv >= 10], lv20: ['Lên cấp 20', () => SKL.lv >= 20],
  zom: ['Hạ 30 zombie ban đêm', () => AO.zom >= 30], ca: ['Câu được 5 loại cá', () => Object.keys(CN.book).length >= 5], lixi: ['Nhặt đủ bao lì xì', () => pickups.length > 0 && G.lixi.size >= pickups.length], duoi: ['Cắt đuôi công an 5 lần', () => AO.esc >= 5], dai: ['Lập băng riêng', () => !!G.own],
};
AO.esc = 0; AO.e0 = 0;
// [id, name, price, colour or mesh, need]
const AO_CAT = {
  ao: ['ÁO', 'ao', [['goc', 'Áo cũ của anh', 0], ['den', 'Đen', 4000, '#16171a'], ['trang', 'Trắng', 4000, '#eceae4'], ['xam', 'Xám khói', 4000, '#6d7278'], ['do', 'Đỏ tươi', 5000, '#a3201d'], ['xanh', 'Xanh dương', 5000, '#235a9e'], ['reu', 'Xanh rêu', 5000, '#47553a'], ['be', 'Màu be', 5000, '#c2a77c'], ['hong', 'Hồng', 6000, '#d9789c'], ['tim', 'Tím than', 6000, '#3c2c5e'], ['cam', 'Cam cháy', 6000, '#c8622a'], ['chuoi', 'Xanh nõn chuối', 6000, '#9dbf3a'], ['mau', 'Đỏ trăng máu', 25000, '#6d0c12', 'zom'], ['lua', 'Vàng đồng', 60000, '#c79a34', 'lv20']]],
  quan: ['QUẦN', 'ao', [['goc', 'Quần cũ của anh', 0], ['den', 'Đen', 3000, '#17181b'], ['bo', 'Xanh bò', 4000, '#33486a'], ['bac', 'Bò bạc màu', 4000, '#7f93a8'], ['kaki', 'Kaki', 4000, '#a08b62'], ['xam', 'Xám', 3000, '#5a5e63'], ['trang', 'Trắng', 5000, '#e6e3da'], ['reu', 'Rằn rêu', 5000, '#3f4a30'], ['do', 'Đỏ mận', 6000, '#6a2030']]],
  mu: ['MŨ', 'ao', [['', 'Không đội', 0], ['luoi', 'Lưỡi trai đen', 3000, 'kCap', [0.1, 0.1, 0.12]], ['luoi2', 'Lưỡi trai đỏ', 3000, 'kCap', [0.72, 0.13, 0.12]], ['len', 'Mũ len', 4000, 'aLen', [0.24, 0.28, 0.36]], ['tai', 'Mũ tai bèo', 4000, 'aTai', [0.45, 0.47, 0.33]], ['non', 'Nón lá', 3000, 'hat'], ['nghe', 'Tai nghe to', 9000, 'kPhones', [0.86, 0.86, 0.9]], ['linh', 'Mũ lính', 5000, 'kCap', [0.29, 0.35, 0.2], 'linh'], ['trau', 'Sừng trâu', 15000, 'aTrau', [1, 1, 1], 'tt'], ['cat', 'Mũ dân chài', 8000, 'aTai', [0.86, 0.8, 0.62], 'ca'], ['vua', 'Vương miện vàng', 90000, 'aVua', [1, 1, 1], 'story']]],
  kinh: ['KÍNH', 'ao', [['', 'Không đeo', 0], ['ram', 'Kính râm', 3000, 'shades'], ['can', 'Kính cận', 2000, 'kGlass'], ['bay', 'Kính phi công', 12000, 'aBay', [1, 1, 1], 'bay']]],
  mat: ['KHẨU TRANG', 'ao', [['', 'Không đeo', 0], ['den', 'Đen', 1500, 'kMask', [0.1, 0.1, 0.11]], ['yte', 'Y tế xanh', 1000, 'kMask', [0.5, 0.72, 0.84]], ['do', 'Khăn đỏ bịt mặt', 5000, 'kMask', [0.62, 0.1, 0.1], 'duoi'], ['toi', 'Khăn bóng đêm', 5000, 'kMask', [0.05, 0.06, 0.13], 'mai'], ['quy', 'Mặt nạ quỷ', 30000, 'aQuy', [1, 1, 1], 'ma']]],
  lung: ['ĐỒ ĐEO', 'ao', [['', 'Không đeo', 0], ['balo', 'Ba lô đen', 6000, 'kPack', [0.12, 0.13, 0.15]], ['balo2', 'Ba lô đỏ', 6000, 'kPack', [0.6, 0.14, 0.12]], ['cheo', 'Túi đeo chéo', 5000, 'kSling', [0.36, 0.25, 0.16]], ['khan', 'Khăn quàng', 4000, 'eScarf', [0.72, 0.16, 0.14]], ['xich', 'Dây chuyền vàng', 45000, 'aXich', [1, 1, 1], 'lv10'], ['xich2', 'Dây chuyền đại ca', 80000, 'aXich2', [1, 1, 1], 'dai']]],
  toc: ['KIỂU TÓC', 'toc', [['', 'Tóc của anh', 0], ['cua', 'Ngắn gọn', 2000, 11], ['vuot', 'Vuốt ngược', 4000, 12], ['bui', 'Búi cao', 4000, 13], ['dai', 'Dài ngang vai', 5000, 14], ['cheo', 'Mái chéo 9X', 6000, 1], ['nhim', 'Dựng nhím 9X', 6000, 2], ['tang', 'Nhiều tầng 9X', 6000, 3]]],
  nhuom: ['MÀU TÓC', 'toc', [['den', 'Đen', 0, '#141011'], ['nau', 'Nâu hạt dẻ', 3000, '#5a3420'], ['vang', 'Vàng kim', 4000, '#d9b04a'], ['do', 'Đỏ rượu', 4000, '#8e1b2a'], ['bach', 'Bạch kim', 5000, '#d8dce0'], ['khoi', 'Xanh khói', 5000, '#4a6a8a'], ['hong', 'Hồng phấn', 5000, '#e08ab0'], ['la', 'Xanh lá', 5000, '#4aa04e'], ['bac', 'Bạc của cụ', 3000, '#9a9a96']]],
  dang: ['DÁNG NGƯỜI', 'toc', [['', 'Anh Mạnh', 0], ['eric', 'Anh Khôi', 20000], ['nathan', 'Anh Nam', 20000], ['tuan', 'Chú Tuấn', 20000], ['sophia', 'Chị Vy', 20000], ['lan', 'Cô Lan', 20000], ['carla', 'Chị Hà', 20000], ['claudia', 'Cô Diễm', 20000]]],
};
const aoIt = (c, id) => AO_CAT[c][2].find(q => q[0] === id), aoFree = q => !q[2], aoHas = (c, q) => aoFree(q) || !!AO.own[c + ':' + q[0]], aoWear = () => Object.assign({}, AO.on, AO.tryOn);
const aoNeed = q => q[5] || (typeof q[4] === 'string' ? q[4] : null), aoOk = q => { const n = aoNeed(q); return !n || AO_NEED[n][1](); };

/* ---------- the clothes on the look ---------- */
// L: the player's look; own clothes take the colours, a gang's or an army's uniform keeps its own
function aoPut(L) {
  if (!L) return; const w = aoWear(), own = !NN.uni && (!G.ownLook || L === G.ownLook), c = (k) => { const q = w[k] && aoIt(k, w[k]); return q && q[3] || null; };
  if (own) for (const [k, f] of [['ao', 'shirt'], ['quan', 'pants']]) { const v = c(k); if (v) { if (!L.ao0) L.ao0 = {}; if (L.ao0[f] === undefined) L.ao0[f] = L[f]; L[f] = v; } else if (L.ao0 && L.ao0[f] !== undefined) { L[f] = L.ao0[f]; delete L.ao0[f]; } }
  if (L.rpn !== (w.dang || undefined)) { L.rpn = w.dang || undefined; L.fem = w.dang ? !!RPD.m[RP_IDX[w.dang]].fem : undefined; delete L.rp; }
  const G_ = k => { const q = w[k] && aoIt(k, w[k]); return q ? [q[3], Array.isArray(q[4]) ? q[4] : RP_WHITE, q[0]] : null; }, o = { toc: (G_('toc') || [0])[0], col: c('nhuom') || '#141011', mu: G_('mu'), kinh: G_('kinh'), mat: G_('mat'), lung: G_('lung') };
  L.ao = o.toc || o.mu || o.kinh || o.mat || o.lung ? o : undefined;
}
function aoTick() { const e = G.escapes || 0; if (e > AO.e0) AO.esc += e - AO.e0; AO.e0 = e; if (P.look !== AO.last) { AO.last = P.look; aoPut(P.look); } }
const aoFace = () => { const w = AO.on; return [w.ao, w.quan, w.mu, w.kinh, w.mat, w.dang, w.toc, w.nhuom].join(); };
// a real head of hair: grown on the model's own head as in 3y-toc9x.js. 11 cropped, 12 slicked back, 13 a topknot, 14 to the shoulders
function aoHair(mi, cut) {
  if (cut < 10) return emoHair(mi, cut); const key = mi + '_' + cut; if (EMO.m[key]) return EMO.m[key];
  const at = headSkin(mi), g = new Geo(), rnd = mulberry32(1700 + mi * 7 + cut), R = (a, b) => a + (b - a) * rnd(), D = Math.PI / 180, sh = cut === 11 ? 0.045 : 0.07, F0 = RPD.m[mi].name === 'tuan' ? 19 : 31;
  const low = az => { const f = Math.abs(((az + Math.PI * 3) % TAU) - Math.PI) / Math.PI; return D * (f < 0.24 ? F0 : f < 0.36 ? F0 - (f - 0.24) / 0.12 * F0 : f < 0.62 ? -(f - 0.36) / 0.26 * 34 : -36); };
  const NA = 32, NE = 8, b0 = g.vc, tn = 0.5; g.grow((NA + 1) * (NE + 1), NA * NE * 6);
  for (let j = 0; j <= NE; j++) for (let i = 0; i <= NA; i++) { const az = i / NA * TAU, l = low(az), el = l + (Math.PI / 2 - l) * j / NE, p = at(az, el, j ? sh : 0.015), n = [p[0] - EMO.C[0], p[1] - EMO.C[1], p[2]], q = Math.hypot(...n); g.v(...p, n.map(v => v / q), [tn, tn, tn]); }
  for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = b0 + j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; for (const k of [a, c, b, b, c, d]) g.I[g.ic++] = k; }
  const lock = (a, b, c, w, th) => emoLock(g, a, b, c, w, th || 0.05, R(0.78, 1)), rel = az => ((az + Math.PI * 3) % TAU) - Math.PI;
  if (cut === 11) for (let k = 0; k < 420; k++) { const az = R(-Math.PI, Math.PI), l = low(az), el = Math.asin(R(Math.sin(l), 1)), b = az + (Math.abs(az) < 1.2 ? 0 : 0.12 * Math.sign(az)), e2 = el - R(0.1, 0.2); lock(at(az, el, 0.03), at(b, (el + e2) / 2, 0.08), at(b, Math.max(e2, l - 0.05), 0.07), R(0.05, 0.08), 0.03); }
  else {   // combed from the forehead over the crown to the back
    const up = cut === 12 ? 0.22 : 0.05;
    for (let k = 0; k < 260; k++) {
      const s = rnd() < 0.5 ? 1 : -1, az = s * Math.pow(rnd(), 0.8) * Math.PI * 0.98, f = Math.abs(az) / Math.PI, l = low(az), el = Math.asin(R(Math.sin(l + 0.03), 0.99)), hi = Math.max(0, Math.sin(el)), t = R(0.35, 0.6);
      if (cut === 14 && (f > 0.27 || el < 40 * D)) continue;
      const a2 = s * Math.min(Math.PI, Math.abs(az) + t * (1.1 + hi * 1.4)), e2 = f > 0.62 ? el - t * 0.7 : el + (hi > 0.6 ? 0.1 : -0.04), lift = f < 0.4 && hi > 0.45 ? up : 0;
      lock(at(az, el, 0.03), at((az + a2) / 2, (el + e2) / 2, 0.1 + lift), at(a2, Math.max(e2, -40 * D), 0.06 + lift * 0.4), R(0.07, 0.12), 0.05);
    }
    if (cut === 13) { const c = at(Math.PI, 62 * D, 0.32); blob(g, c[0], c[1] + 0.12, c[2], 0.42, 0.38, 0.42, 12, 8, [0.62, 0.62, 0.62]); for (let k = 0; k < 40; k++) { const a = R(0, TAU), b = a + R(0.8, 1.6), y = R(-0.2, 0.3), r = 0.44 * Math.cos(y * 1.6), p = (q, h, m) => [c[0] + Math.cos(q) * r * m, c[1] + 0.12 + h, c[2] + Math.sin(q) * r * m]; lock(p(a, y, 0.96), p((a + b) / 2, y + R(-0.1, 0.1), 1.06), p(b, y + R(-0.12, 0.12), 1), R(0.06, 0.1), 0.04); } }
    if (cut === 14) for (let k = 0; k < 330; k++) {   // parted in the middle, falling to the shoulders
      const s = k % 2 ? 1 : -1, az = s * R(1.0, Math.PI), f = Math.abs(az) / Math.PI, top = at(s * R(0.25, 0.9) * (0.6 + f), R(60, 86) * D, 0.05), m = at(az, R(4, 26) * D, 0.15 + rnd() * 0.05), y = R(-0.75, -0.3) + (f < 0.42 ? 0.3 : 0), e = [m[0] * 0.9 - (f > 0.7 ? 0.12 : 0), y, m[2] * (f > 0.75 ? 1.05 : 0.98)];
      lock(top, at((az + s * 0.55) / 2 + az * 0.1, 48 * D, 0.13), m, R(0.09, 0.15), 0.05); lock(m, [m[0] * 1.02, (m[1] + y) / 2, m[2] * 1.06], e, R(0.1, 0.16), 0.05);
    }
  }
  return EMO.m[key] = [PM['emo' + key] = glInst(g, 40), null];
}
function aoProps() {
  if (!PM.kMask) pkInit(); if (!PM.eScarf) emoProps(); const W = [1, 1, 1], gold = [0.98, 0.76, 0.28], one = (n, f) => { const q = new Geo(); f(q); PM[n] = glInst(q, 12); };
  one('aLen', q => { blob(q, -0.04, 2.2, 0, 1.13, 1.18, 0.99, 16, 7, W, 0.05, Math.PI / 2); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, p = t => [-0.04 + Math.cos(t) * 1.13, 2.34, Math.sin(t) * 0.99]; sBeam(q, p(a), p(b), 0.24, i % 2 ? [0.8, 0.8, 0.8] : W); } blob(q, -0.04, 3.45, 0, 0.26, 0.26, 0.26, 9, 6, [0.92, 0.92, 0.92]); });
  one('aTai', q => { blob(q, -0.02, 2.28, 0, 1.12, 1.02, 0.98, 16, 6, W, 0.02, Math.PI / 2); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU, p = (t, r, y) => [Math.cos(t) * r * 1.08, y, Math.sin(t) * r * 0.97]; q.quad(p(a, 1, 2.42), p(b, 1, 2.42), p(b, 1.62, 2.1), p(a, 1.62, 2.1), [Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4], [0.93, 0.93, 0.93]); q.quad(p(a, 1, 2.38), p(b, 1, 2.38), p(b, 1.62, 2.06), p(a, 1.62, 2.06), [0, -1, 0], [0.55, 0.55, 0.55]); } });
  one('aTrau', q => { for (const s of [-1, 1]) { let a = [0, 2.75, 0.62 * s]; for (let i = 1; i <= 9; i++) { const t = i / 9, b = [0.05 - t * 0.35, 2.75 + Math.sin(t * 1.9) * 0.95, s * (0.62 + Math.sin(t * 1.5) * 0.95)]; sBeam(q, a, b, 0.4 * (1 - t * 0.85) + 0.03, i > 7 ? [0.12, 0.1, 0.09] : [0.34, 0.3, 0.27]); a = b; } } sBeam(q, [0.05, 2.82, -0.75], [0.05, 2.82, 0.75], 0.24, [0.5, 0.1, 0.1]); });
  one('aVua', q => { const N = 20, p = (t, r, y) => [Math.cos(t) * r * 1.02, y, Math.sin(t) * r * 0.9]; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, m = (a + b) / 2, h = i % 4 === 1 ? 3.72 : i % 2 ? 3.35 : 3.05, n = [Math.cos(m), 0.1, Math.sin(m)]; q.quad(p(a, 1, 2.62), p(b, 1, 2.62), p(b, 1.05, 3.02), p(a, 1.05, 3.02), n, gold); q.quad(p(a, 1.05, 3.02), p(b, 1.05, 3.02), p(m, 1.12, h), p(m, 1.12, h), n, gold); sBeam(q, p(a, 1.02, 2.64), p(b, 1.02, 2.64), 0.1, [0.85, 0.6, 0.2]); if (i % 4 === 1) { const c = p(m, 1.12, h + 0.06); blob(q, ...c, 0.1, 0.1, 0.1, 7, 5, i % 8 === 1 ? [0.95, 0.1, 0.12] : [0.12, 0.45, 0.95]); } } });
  one('aBay', q => { const N = 8; for (const s of [-1, 1]) { const c = [0.98, 2.02, 0.37 * s], e = t => [c[0] - Math.abs(Math.cos(t)) * 0.03 - Math.max(0, Math.cos(t) * 1) * 0.06, c[1] + Math.sin(t) * 0.25, c[2] + Math.cos(t) * 0.29 * s]; for (let i = 0; i < N * 2; i++) { const a = i / N * Math.PI, b = (i + 1) / N * Math.PI; sBeam(q, e(a), e(b), 0.07, gold); q.quad(c, e(a), e(b), c, [1, 0.1, 0], [0.2, 0.14, 0.1]); } sBeam(q, [0.88, 2.1, 0.66 * s], [0, 2.1, 0.74 * s], 0.06, gold); } sBeam(q, [1.02, 2.14, -0.1], [1.02, 2.14, 0.1], 0.07, gold); });
  one('aQuy', q => { const red = [0.62, 0.06, 0.05], P3 = [[1.02, 0.85], [1.16, 1.2], [1.14, 1.62], [1.08, 2.0], [1.0, 2.4], [0.84, 2.72]], Z = [0, 0.36, 0.66, 0.84], X = [0, -0.06, -0.24, -0.58]; for (const s of [-1, 1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const f = (jj, ii) => [P3[jj][0] + X[ii], P3[jj][1], s * Z[ii] * (jj === 0 ? 0.6 : jj === 5 ? 0.85 : 1)]; if (j === 2 && i === 1) { q.quad(f(j, i), f(j, i + 1), f(j + 1, i + 1), f(j + 1, i), [1, 0, s * 0.3], [0.02, 0.02, 0.02]); continue; } q.quad(f(j, i), f(j, i + 1), f(j + 1, i + 1), f(j + 1, i), [1 - i * 0.3, 0.1, s * (0.15 + i * 0.35)], j === 0 ? [0.45, 0.04, 0.04] : red); } for (const s of [-1, 1]) { sBeam(q, [1.1, 2.18, 0.12 * s], [0.95, 2.42, 0.62 * s], 0.14, [0.08, 0.05, 0.05]); sBeam(q, [0.92, 2.62, 0.4 * s], [1.02, 3.3, 0.62 * s], 0.2, [0.85, 0.78, 0.6]); sBeam(q, [1.18, 1.28, 0.26 * s], [1.26, 1.62, 0.3 * s], 0.1, [0.95, 0.92, 0.82]); blob(q, 1.0, 1.82, 0.5 * s, 0.09, 0.09, 0.09, 6, 4, [1, 0.85, 0.15]); } sBeam(q, [1.18, 1.26, -0.34], [1.18, 1.26, 0.34], 0.13, [0.05, 0.02, 0.02]); sBeam(q, [1.14, 1.95, 0], [1.3, 1.62, 0], 0.2, red); });
  for (const [n, w, big] of [['aXich', 0.12, 0], ['aXich2', 0.2, 1]]) one(n, q => { const N = 22, p = t => { const a = t * TAU; return [0.1 + Math.cos(a) * (0.6 + Math.max(0, Math.cos(a)) * 0.74), 0.32 - Math.max(0, Math.cos(a)) * (1.05 + big * 0.35) + Math.max(0, -Math.cos(a)) * 0.25, Math.sin(a) * 0.86]; }; for (let i = 0; i < N; i++) sBeam(q, p(i / N), p((i + 1) / N), w, i % 2 ? gold : [0.95, 0.7, 0.24]); const c = p(0); blob(q, c[0] + 0.05, c[1] - 0.2, 0, 0.09, 0.2 + big * 0.1, 0.18 + big * 0.1, 9, 6, gold); });
}
// called by rpPerson with the head frame in _HB; hp puts a mesh on the head
function aoDraw(a, look, mi, hp, yo, o, L, helm, d) {
  if (d > 330) return; if (!PM.aLen) aoProps(); const h = (q, s, y, x) => hp(PM[q[0]], q[1], s, y, x), fit = (q, s) => hp(pkFit(mi, q[0]), q[1], s || 1, s ? (1 - s) * 2 : 0, 0), full = a.mu && a.mu[0] !== 'kPhones' && a.mu[0] !== 'aTrau' && a.mu[0] !== 'aVua';
  if (a.toc && !look.emo && !helm && (!full || a.toc === 11 || a.toc === 14)) { const [m, m2] = aoHair(mi, a.toc), c = rgb01(a.col); instPushM(m, _HB, c[0], c[1], c[2], 0); if (m2) instPushM(m2, _HB, c[0] * 1.25, c[1] * 1.25, c[2] * 1.25, 0); }
  if (a.mu && !helm && !o.cap && !look.emo) { const m = a.mu[0], big = a.toc ? 1.05 : 1; if (m === 'hat') h(['hat', rgb01('#e6d3a0')], 0.9, 0.5, 0.1); else if (PK_FIT[m]) fit(a.mu, big); else if (m === 'cap') h(a.mu, 1.2 * big, -0.75, 0.1); else h(a.mu, 1.2 * big, (m === 'aVua' ? -0.98 : -0.72) - (big - 1) * 2, 0.1); }
  if (a.mat && !(L.act && /drink|cheers|eat|smoke/.test(L.act))) if (PK_FIT[a.mat[0]]) fit(a.mat); else h(a.mat, a.mat[0] === 'aQuy' ? 1.12 : 1.2, a.mat[0] === 'aQuy' ? -0.55 : -0.72, a.mat[0] === 'aQuy' ? 0.2 : 0.1);
  if (a.kinh && !(a.mat && a.mat[0] === 'aQuy')) PK_FIT[a.kinh[0]] ? fit(a.kinh) : h(a.kinh, 1.2, -0.72, 0.1);
  if (a.lung) {
    const m = a.lung[0]; if (m === 'eScarf') instPushM(PM.eScarf, _HB, ...a.lung[1], 0); else if (m === 'kPack' && L.act && !/phone|text/.test(L.act)) return;
    else { rigOut(_BM, RB['spine.003'], yo); const x = _BM[3], y = _BM[7], z = _BM[11]; rigOut(_BM, RB.head, yo); const p = Math.atan2(_BM[3] - x, Math.max(0.5, _BM[7] - y)), pt = clamp(p - 0.28, -0.2, 0.6) * 0.7; if (m === 'aXich' || m === 'aXich2') partAt(PM[m], _BM[3] - 0.42, _BM[7] - 0.35, _BM[11], 0, pt * 0.5, 0, a.lung[1]); else partAt(PM[m], x - 0.75, y + 1.1, z, 0, pt, 0, a.lung[1]); }
  }
}

/* ---------- the screen ---------- */
const aoHide = () => G.stars > 0 && G.seenT > 1.2;
function aoOpen(V, grp) {
  if (P.car) return; AO.open = { V, grp }; AO.tryOn = {}; AO.tab = grp; AO.spin = 0.35; AO.yaw = CAM.yaw + Math.PI; AO.was = aoFace(); G.state = 'shop'; releaseInputs(); P.aiming = false; P.vx = P.vy = 0; P.a = AO.yaw;
  const el = document.getElementById('shopScreen'); el.classList.add('ao'); document.getElementById('aoTabs').hidden = false; showScreen('shopScreen', true); aoRender();
}
function aoClose() {
  const S = AO.open; if (!S) return; AO.open = null; AO.tryOn = {}; aoPut(P.look); if (G.ownLook && G.ownLook !== P.look) aoPut(G.ownLook);
  document.getElementById('shopScreen').classList.remove('ao'); document.getElementById('aoTabs').hidden = true;
  if (aoFace() !== AO.was && aoHide()) {
    if (G.t - AO.hideT > 90) { AO.hideT = G.t; const s = Math.max(0, G.stars - 2); setStars(s); if (!s) G.escapes = (G.escapes || 0) + 1; toast(s ? 'Đổi bộ dạng rồi: công an khó nhận ra anh, còn ' + s + ' sao' : 'Đổi bộ dạng: công an không nhận ra anh nữa!', 4); }
    else toast('Vừa đổi đồ xong, công an chưa kịp quên mặt đâu', 3);
  }
  if (S.V) storeSay(S.V, S.V.S.sell);
  save();
}
function aoPick(c, id) {
  const q = aoIt(c, id); if (!q) return; const w = aoWear();
  if (!aoOk(q)) { AO.tryOn[c] = id; toast('🔒 ' + AO_NEED[aoNeed(q)][0] + ' thì mới mua được', 3); sfxClick(); }
  else if (aoHas(c, q)) { AO.on[c] = id; delete AO.tryOn[c]; aoFitOff(c); sfxClick(); }
  else if (w[c] !== id) { AO.tryOn[c] = id; sfxClick(); }
  else if (pay(q[2])) { AO.own[c + ':' + id] = 1; AO.on[c] = id; delete AO.tryOn[c]; aoFitOff(c); AO.bought++; STORES.sales = (STORES.sales || 0) + 1; toast('Đã mua: ' + AO_CAT[c][0].toLowerCase() + ' ' + q[1].toLowerCase(), 2); if (G.ownLook && !NN.uni && (c === 'ao' || c === 'quan')) toast('Đang mặc đồ của băng: rời băng thì mới thấy ' + AO_CAT[c][0].toLowerCase() + ' này', 3.5); }
  aoPut(P.look); aoRender();
}
// an outfit from the pause menu would hide the new colours
function aoFitOff(c) { if ((c === 'ao' || c === 'quan' || c === 'mu' || c === 'kinh') && FIT.pick !== 'none') { FIT.pick = 'none'; applyFit(); updateFitLabel(); try { localStorage.setItem('pkn-fit', 'none'); } catch (e) { /* ignore */ } AO.last = P.look; aoPut(G.ownLook || P.look); } }
function aoRender() {
  const el = id => document.getElementById(id), list = el('shopList'), S = AO.open, T = el('aoTabs'), w = aoWear(); if (!S) return;
  const V = S.V, C = AO_CAT[AO.tab]; el('shopName').textContent = V ? V.title : 'TỦ ĐỒ'; el('shopName').style.color = V ? V.S.col : '#c08bff'; el('shopWho').textContent = S.grp === 'toc' ? 'LÀM TÓC, ĐỔI NGOẠI HÌNH' : V ? 'THỬ ĐỒ, MUA ĐỒ' : 'ĐỒ ANH ĐANG CÓ';
  let have = 0, all = 0; for (const k in AO_CAT) for (const q of AO_CAT[k][2]) if (q[2]) { all++; if (AO.own[k + ':' + q[0]]) have++; }
  el('shopInfo').textContent = 'Tiền: ' + fmtMoney(G.money) + ' · Bộ sưu tập ' + have + '/' + all + (V ? '. Bấm để thử, bấm lần nữa để mua.' : '. Bấm một món để mặc.') + ' Kéo ngang để xoay người.';
  T.textContent = ''; for (const k in AO_CAT) { if (AO_CAT[k][1] !== S.grp) continue; const b = document.createElement('button'); b.className = 'btn ghost' + (k === AO.tab ? ' on' : ''); b.textContent = AO_CAT[k][0]; b.dataset.k = k; b.addEventListener('click', () => { AO.tab = k; sfxClick(); aoRender(); }); T.append(b); }
  const keep = list.scrollTop, same = list.dataset.t === AO.tab; list.textContent = ''; list.dataset.t = AO.tab; list.classList.add('vk'); el('shopLeave').textContent = 'XONG';
  for (const q of C[2]) {
    if (!V && !aoHas(AO.tab, q)) continue;   // the wardrobe at home: one's own clothes only (6zzz2-phongtro.js)
    const b = document.createElement('button'), on = (w[AO.tab] || C[2][0][0]) === q[0], own = aoHas(AO.tab, q), ok = aoOk(q), tr = on && AO.tryOn[AO.tab] === q[0]; b.className = 'btn ghost' + (on ? ' on' : '') + (!own && ok && G.money < skPrice(q[2]) ? ' poor' : '');
    b.dataset.id = q[0]; if (typeof q[3] === 'string' && q[3][0] === '#') { const i = document.createElement('i'); i.style.background = q[3]; b.append(i); }
    b.append(q[1].toUpperCase() + (own ? tr || !on ? '' : ' · ĐANG DÙNG' : !ok ? ' · 🔒 ' + AO_NEED[aoNeed(q)][0] : tr ? ' · MUA ' + fmtMoney(skPrice(q[2])) : ' · ' + fmtMoney(skPrice(q[2]))));
    b.addEventListener('click', () => aoPick(AO.tab, q[0])); list.append(b);
  }
  if (same) list.scrollTop = keep;
}
// the mirror: the player from the front, turned with a drag; the card stands beside
function aoCam(dt) {
  P.a = AO.yaw + AO.spin; const face = AO.tab === 'toc' || AO.tab === 'nhuom' || AO.tab === 'mu' || AO.tab === 'kinh' || AO.tab === 'mat', wide = VW > VH * 1.05, r = face ? 11 : wide ? 33 : 40, z = P.ez || 0, h = face ? 15.6 : 9.5, a = AO.yaw, sx = -Math.sin(a), sy = Math.cos(a), off = wide ? -r * 0.3 : 0, dy = wide ? 0 : -r * 0.22;
  const e = [P.x + Math.cos(a) * r + sx * off, z + h + (face ? 0.6 : 3) + dy, P.y + Math.sin(a) * r + sy * off], t = [P.x + sx * off, z + h + dy, P.y + sy * off]; if (e[1] < z + 2) e[1] = z + 2;
  cam.x = P.x; cam.y = P.y; CAM.eye = e; CAM.tgt = t; CAM.near = 1.2; CAM.fovY = 0.75; CAM.dist = r;
}
{
  const el = document.getElementById('shopScreen'); let x0 = null;
  el.addEventListener('pointerdown', e => { if (AO.open && e.target === el) x0 = e.clientX; });
  el.addEventListener('pointermove', e => { if (x0 === null || !AO.open) return; AO.spin += (x0 - e.clientX) * 0.012; x0 = e.clientX; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, () => { x0 = null; });
}

/* ---------- the shop itself ---------- */
function aoLay(L, F, back) { const { hw, t } = L; L.shelf = F(-hw + t, -hw + t + 5, 6, back); L.shelf2 = F(hw - t - 5, hw - t, 6, back); if (hw > 19) L.mid = F(-3, 3, 16, back - 5); }
function aoInside(H, k) {
  const { B, s, gl, ng, cyl, ico, L, steel, dark, any, back } = k, { hw, t } = L, cols = ['#16171a', '#eceae4', '#c42a26', '#235a9e', '#47553a', '#c2a77c', '#d9789c', '#3c2c5e', '#c8622a', '#9dbf3a', '#33486a'];
  for (const [f, sg] of [[L.shelf, -1], [L.shelf2, 1]]) {   // two rails of clothes on hangers along each wall
    const u = (f.u0 + f.u1) / 2; for (const y of [9.4, 19]) { B(s, u - 0.18, u + 0.18, f.d0, f.d1, y, y + 0.4, steel); for (let d = f.d0 + 0.8; d < f.d1 - 0.8; d += 0.95) { const c = any(cols), h = 5.6 + (d * 7 % 1) * 1.2; B(s, u - 1.9, u + 1.9, d, d + 0.6, y - h, y - 0.5, c); B(s, u - 0.2, u + 0.2, d + 0.2, d + 0.4, y - 0.5, y, dark); } }
    for (const d of [f.d0, f.d1 - 0.4]) B(s, u - 0.25, u + 0.25, d, d + 0.4, 0, 19.4, steel); B(ng, sg * (hw - t - 0.3), sg * (hw - t - 0.1), f.d0, f.d1, 22, 22.5, rgb01('#c08bff'));
  }
  if (L.mid) { const m = L.mid; B(s, m.u0, m.u1, m.d0, m.d1, 0, 6.8, rgb01('#efeae2')); B(s, m.u0 - 0.3, m.u1 + 0.3, m.d0 - 0.3, m.d1 + 0.3, 6.8, 7.3, rgb01('#7a5232')); for (let d = m.d0 + 0.6; d < m.d1 - 2; d += 2.6) for (const u of [-2.6, 0.3]) for (let y = 0; y < 3; y++) B(s, u, u + 2.2, d, d + 2, 7.3 + y * 0.55, 7.8 + y * 0.55, any(cols)); }
  for (const [u, c1, c2] of [[-hw + 6, '#c42a26', '#17181b'], [hw - 6, '#235a9e', '#a08b62']]) {   // mannequins in the window
    const w = rgb01('#e8dccb'); cyl(s, u, 3.4, 0, 0.5, 2, steel, 12); cyl(s, u, 3.4, 0.5, 8.4, 1.15, rgb01(c2), 10); cyl(s, u, 3.4, 8.4, 13.6, 1.7, rgb01(c1), 10); cyl(s, u, 3.4, 13.6, 14.6, 0.5, w, 8); ico(s, u, 15.8, 3.4, 1.15, w, 1.25); for (const q of [-1, 1]) cyl(s, u + q * 2, 3.4, 8, 13.4, 0.5, rgb01(c1), 6);
  }
  B(s, -7, -1, back - 0.5, back, 3, 21, rgb01('#7a5232')); B(gl, -6.5, -1.5, back - 0.6, back - 0.5, 3.6, 20.4, rgb01('#b8d4e0'));   // the mirror
  for (let u = 2; u < hw - t - 3; u += 3.4) { B(s, u, u + 2.8, back - 2, back, 13, 13.4, rgb01('#7a5232')); cyl(s, u + 1.4, back - 1.1, 13.4, 14.8, 1, any(cols), 9); }
}
function aoSaveData() { return { on: AO.on, own: Object.keys(AO.own), z: AO.zom, e: AO.esc }; }
function aoRestore(d) {
  AO.on = {}; AO.own = {}; AO.tryOn = {}; AO.last = null; AO.open = null; AO.zom = d && d.z > 0 ? d.z | 0 : 0; AO.esc = d && d.e > 0 ? d.e | 0 : 0; AO.e0 = G.escapes || 0;
  if (d && Array.isArray(d.own)) for (const k of d.own) { const [c, id] = String(k).split(':'); if (AO_CAT[c] && aoIt(c, id)) AO.own[k] = 1; }
  if (d && d.on) for (const c in AO_CAT) { const q = aoIt(c, d.on[c]); if (q && aoHas(c, q)) AO.on[c] = q[0]; }
  aoPut(P.look); if (G.ownLook && G.ownLook !== P.look) aoPut(G.ownLook);
}
storeOpen(mulberry32(7411), [['ao', STORE_K.ao.t, 800]]);
