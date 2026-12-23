'use strict';
/* =====================================================================
   Chỗ vào được (người dùng yêu cầu: vào trong tiệm súng, salon xe, thêm nội thất; bãi biển có bar ngoài
   trời giống Hạ Long; khu chợ đi vào trong được, NPC trong chợ nói chuyện với nhau).
   1. Cửa hàng (V.store): nhà phố khoét như 6zl-homes.js: tiệm súng, phở, cắt tóc, tạp hoá, nhà thuốc,
      quán net; salon xe là nhà kính riêng trên sân trước. STORE_K: từng loại; storeLay: chỗ đặt đồ.
   2. Bãi biển (BEACH) ở bờ tây miền nam, nhìn ra vịnh: beachZ() là mặt cát thoải xuống nước (ez âm).
   3. Chợ (MK): lối đi, 96 sạp, mái là mesh động (ẩn khi ở trong); hội thoại hai người (MK.talks).
   Mọi chỗ đặt dùng mulberry32 riêng, không đụng srand của thành phố.
   ===================================================================== */
Object.assign(PSAY, {
  stGunHi: ['Chào anh! Hàng mới về đấy!', 'Xem đi, đừng chĩa vào người tôi!'], stGunAsk: ['Khẩu này bao nhiêu?', 'Cho xem khẩu trên cùng.'], stGunSell: ['Hàng chuẩn, bắn thử thoải mái!', 'Giá đó là mềm rồi đấy!'], stGunTalk: ['Khẩu này đầm tay đấy.', 'Giật mạnh thế!'],
  stPhoHi: ['Mời anh vào ăn phở!', 'Tái hay chín hả anh?'], stPhoAsk: ['Cho bát tái nạm!', 'Bát chín nhiều hành nhé!'], stPhoSell: ['Có ngay! Một tái, một chín!', 'Quẩy nóng đây!'], stPhoTalk: ['Nước dùng ngọt thật!', 'Cho thêm đĩa quẩy!', 'Nóng quá, thổi đã!', 'Quán này ăn từ bé.'],
  stTocHi: ['Cắt tóc hay cạo râu hả anh?', 'Ngồi ghế này đi anh!'], stTocAsk: ['Cắt ngắn thôi nhé!', 'Tỉa gọn hai bên cho em.'], stTocSell: ['Chờ chút, sắp tới lượt rồi!', 'Kiểu này đang mốt đấy!'], stTocTalk: ['Đừng cắt ngắn quá nhé!', 'Sao lâu thế nhỉ?', 'Nghe nói sắp mở đường mới.'],
  stTapHi: ['Mua gì cứ tự nhiên nhé!', 'Nước lạnh trong tủ ấy anh!'], stTapAsk: ['Gói mì này bao nhiêu cô?', 'Cho cháu chai nước!'], stTapSell: ['Đủ rồi, cảm ơn nhé!', 'Không có tiền lẻ, lấy kẹo nhé?'], stTapTalk: ['Dầu ăn để đâu nhỉ?', 'Lại tăng giá rồi à?'],
  stThuHi: ['Anh đau ở đâu ạ?', 'Có đơn thuốc không anh?'], stThuAsk: ['Cho em vỉ thuốc đau đầu.', 'Bị đánh thâm tím thì bôi gì chị?'], stThuSell: ['Ngày hai lần, sau khi ăn nhé!', 'Không đỡ thì đi khám nhé!'], stThuTalk: ['Đau đầu quá!', 'Dạo này nhiều người ốm thật.'],
  stNetHi: ['Còn máy trống nhé anh!', 'Chơi mấy tiếng hả anh?'], stNetAsk: ['Cho em hai tiếng!', 'Máy nào mạnh nhất anh?'], stNetSell: ['Máy số bảy nhé!', 'Mì tôm trứng có ngay!'], stNetTalk: ['Bên trái! Bên trái!', 'Chết rồi, gà quá!', 'Ván nữa đi!', 'Mạng lag quá!', 'Thắng rồi!'],
  stCarHi: ['Mời anh xem xe! Mới nguyên!', 'Anh thích siêu xe hay xe gia đình?'], stCarAsk: ['Con này chạy êm không em?', 'Trả góp được không?'], stCarSell: ['Lái thử là mê luôn anh ạ!', 'Mua hôm nay em giảm giá!'], stCarTalk: ['Đẹp thật đấy!', 'Giá này mua được cái nhà.', 'Màu này chất quá!'],
  bhSun: ['Nắng đẹp quá!', 'Bôi kem chống nắng chưa?', 'Nằm đây cả ngày cũng được.', 'Biển hôm nay êm thật.'], bhSwim: ['Nước mát lắm, xuống đi!', 'Bơi ra xa kia không?', 'Mặn quá!'],
  bhBall: ['Đỡ này!', 'Đập đi!', 'Bóng ngoài rồi!', 'Hay quá!'], bhGuard: ['Đừng bơi ra xa quá phao!', 'Biển êm, cứ tắm thoải mái!'], bhKid: ['Lâu đài của tớ to hơn!', 'Sóng cuốn mất rồi!', 'Xúc thêm cát đi!'], bhKem: ['Dừa tươi, kem mát đây!', 'Kem đi các bạn ơi!'], bhWalk: ['Ngắm hòn đảo kia kìa!', 'Chụp cho anh tấm ảnh!'],
  mkPorter: ['Tránh ra nào, nóng nóng!', 'Xin đường, xin đường!', 'Cho tôi qua nhờ!'], mkSide: ['Đi từ từ thôi!', 'Ối, suýt đè vào chân tôi!'], mkEat: ['Bún ngon thật!', 'Thêm tí ớt đi cô!'], mkCook: ['Bún nóng đây, ngồi đi!', 'Đợi tí, có ngay!'],
});
// hội thoại trong chợ: hai người nói lần lượt; dòng cuối quyết định vui hay bực (deal: mua được)
const MK_HAGGLE = {
  rau: [['Rau muống mấy nghìn một mớ hả cô?', 'Năm nghìn, hái lúc sáng đấy!', 'Bốn nghìn em lấy ba mớ.', 'Ừ, lấy đi cho cô hết sớm!'], ['Rau này có phun thuốc không đấy?', 'Rau nhà trồng, ăn sống cũng được!', 'Thế cho em một mớ.']],
  qua: [['Cam này ngọt không cô?', 'Không ngọt không lấy tiền!', 'Cho em nếm một múi đã.', 'Đây, ăn đi rồi biết!', 'Ngọt thật! Cho em hai cân.'], ['Xoài bao nhiêu một cân?', 'Ba chục em ơi.', 'Đắt thế, hai chục thôi!', 'Hai chục thì tôi để ăn còn hơn!']],
  thit: [['Cho em nửa cân ba chỉ.', 'Miếng này ngon nhất đấy!', 'Lắm mỡ thế chị!', 'Thế mới là ba chỉ chứ em!'], ['Thịt này tươi không chị?', 'Mới mổ sáng nay, còn nóng đây này!', 'Thế lấy cho em một cân.']],
  ca: [['Bao nhiêu một cân cá này chị?', 'Tám chục em ơi, cá sông đấy!', 'Đắt thế, sáu chục thôi!', 'Thôi bảy chục, chị làm sạch cho!', 'Ừ, làm hộ em nhé.'], ['Con cá này chết rồi còn gì!', 'Nó đang ngủ đấy!', 'Ngủ gì mà ngửa bụng lên?', 'Không mua thì đi cho người ta bán hàng!']],
  ga: [['Con gà này mấy cân hả bác?', 'Hai cân rưỡi, gà chạy đồi đấy!', 'Bắt cho cháu con béo nhất.', 'Con này nó khoẻ lắm, giữ chặt nhé!']],
  vai: [['Áo này còn cỡ to hơn không chị?', 'Mặc vừa in rồi còn gì!', 'Chật bụng lắm chị ơi!', 'Thế thì giảm cân đi em!'], ['Vải này giặt có phai không?', 'Phai thì mang đây chị đổi!', 'Cắt cho em hai mét.']],
  kho: [['Tôm khô bán thế nào hả cô?', 'Ba trăm một cân, thơm lắm!', 'Bớt chút đi cô!', 'Cô thêm cho nắm mực nhé!'], ['Gạo này nấu có dẻo không?', 'Dẻo như lời tôi nói ấy!', 'Thế lấy năm cân.']],
  gd: [['Cái nón này bao nhiêu bà?', 'Bốn chục, nón làng nghề đấy!', 'Đội thử xem đẹp không nào?', 'Đẹp như hoa hậu!']],
  hoa: [['Hoa cúc bao nhiêu một bó?', 'Hai chục, mua cúng hay tặng vợ?', 'Tặng vợ, đang giận nhau!', 'Thế thì phải mua ba bó!']],
};
const MK_BAD = new Set(['Hai chục thì tôi để ăn còn hơn!', 'Không mua thì đi cho người ta bán hàng!', 'Thế thì giảm cân đi em!']);
const MK_GOSSIP = [
  ['Hôm nay ế quá bà ạ!', 'Tại trời nắng đấy, chiều khắc đông.', 'Mong là thế!'],
  ['Trông hộ tôi hàng một lát nhé!', 'Lại đi buôn chuyện chứ gì!', 'Đi vệ sinh, bà này!'],
  ['Con bé nhà bà sắp cưới à?', 'Ừ, tháng sau, mời cả chợ nhé!', 'Thế thì phải đi cân gà rồi!'],
  ['Đêm qua bọn băng đảng lại đánh nhau.', 'Tôi nghe tiếng súng, sợ chết khiếp!', 'Khổ, có yên được ngày nào đâu.'],
  ['Bà bán phá giá thế ai bán được?', 'Hàng tôi tôi bán, liên quan gì đến bà?', 'Để rồi xem!'],
  ['Cho tôi đổi ít tiền lẻ!', 'Đây, lần này trả đủ nhé!', 'Tôi có quỵt bà bao giờ đâu!'],
];
const MK_MEET = [
  ['Ơ, chị cũng đi chợ à?', 'Ừ, mua con cá về nấu canh.', 'Cá hàng đầu kia tươi hơn đấy!'],
  ['Lâu lắm mới gặp! Dạo này sao rồi?', 'Vẫn thế, bận tối mắt!', 'Hôm nào qua nhà ăn cơm nhé!'],
  ['Hôm nay thịt lại lên giá rồi!', 'Thế thì ăn rau vậy!'],
];
const mkShout = []; for (const L of [...Object.values(MK_HAGGLE).flat(), ...MK_GOSSIP, ...MK_MEET]) for (const t of L) mkShout.push(t);
PSAY.mkTalk = mkShout;   // (so the voice tool finds every line: pedSay(p, line) speaks a line by itself)

/* ---------- 1. the stores ---------- */
const STORE_K = {
  gun: { name: 'TIỆM SÚNG', open: [[0, 24]], col: '#ff5a3c', icon: '🔫', p: 'stGun', hint: 'MUA VŨ KHÍ' },
  car: { name: 'SALON XE', open: [[0, 24]], col: '#3fc1ff', icon: '🚗', p: 'stCar', hint: 'MUA XE' },
  pho: { name: 'QUÁN PHỞ', open: [[5, 23.5]], col: '#ffb067', icon: '🍜', p: 'stPho', hint: 'ĂN PHỞ', t: ['PHỞ BÒ', 'PHỞ GIA TRUYỀN', 'PHỞ GÀ'], n: 3 },
  toc: { name: 'TIỆM CẮT TÓC', open: [[7, 21]], col: '#ff8fd0', icon: '💈', p: 'stToc', hint: 'CẮT TÓC, NHUỘM TÓC', t: ['CẮT TÓC NAM NỮ', 'TÓC ĐẸP'], n: 2 },
  tap: { name: 'TẠP HOÁ', open: [[5.5, 23]], col: '#9be76b', icon: '🛒', p: 'stTap', hint: 'MUA ĐỒ', t: ['TẠP HOÁ CÔ BA', 'TẠP HOÁ ĐẦU PHỐ', 'TẠP HOÁ 24H'], n: 3 },
  thu: { name: 'NHÀ THUỐC', open: [[6, 23]], col: '#5fe0a0', icon: '💊', p: 'stThu', hint: 'MUA THUỐC', t: ['NHÀ THUỐC', 'NHÀ THUỐC SỐ 2'], n: 2 },
  net: { name: 'QUÁN NET', open: [[0, 24]], col: '#8fa8ff', icon: '🖥', p: 'stNet', hint: 'CHƠI GAME', t: ['NET CAO THỦ', 'NET ĐÊM'], n: 2 },
};
const STORES = [], STORE_PRICE = { pho: 40, water: 10, bread: 25, hair: 150, dye: 300, pill: 200, net: 20 };
const SALON = { H: null, cars: null };
for (const k in STORE_K) { const S = STORE_K[k]; S.k = k; for (const q of ['hi', 'ask', 'sell', 'talk']) S[q] = S.p + q[0].toUpperCase() + q.slice(1); }
// u across the front, d inward: the counter stands across the back, a gap on the right to walk behind it
function storeLay(H) {
  const hw = H.len / 2, t = HOME_T, D = H.D, k = H.st, L = { hw, t, D, door: 8, F: [], seats: [], tables: [] };
  const c = L.counter = { u0: -hw + t, u1: hw - t - 9, d0: D - 17, d1: D - 12 }, back = c.d0 - 8, F = (u0, u1, d0, d1) => { const f = { u0, u1, d0, d1 }; L.F.push(f); return f; };
  F(c.u0, c.u1, c.d0, c.d1);
  if (k === 'pho') for (const sg of [-1, 1]) for (let d = 14; d + 7 < back; d += 17) {
    const T = { u: sg * (hw - t - 5), d }; L.tables.push(T); F(T.u - 3.6, T.u + 3.6, d - 3.2, d + 3.2);
    for (const q of [-6.2, 6.2]) L.seats.push({ u: T.u, d: d + q, fu: T.u, fd: d });
  } else if (k === 'net') for (const sg of [-1, 1]) {
    const f = F(sg < 0 ? -hw + t : hw - t - 5, sg < 0 ? -hw + t + 5 : hw - t, 5, back - 2); (sg < 0 ? L.dl = f : L.dr = f);
    for (let d = 9.5; d < back - 5; d += 8.5) L.seats.push({ u: sg * (hw - t - 8.2), d, fu: sg * hw, fd: d });
  } else if (k === 'toc') {
    for (let d = 11; d < back - 4; d += 14) L.seats.push({ u: -hw + t + 8, d, fu: -hw, fd: d, cut: true });
    L.bench = F(hw - t - 4, hw - t, 8, back - 2); for (let d = 12; d < back - 4; d += 9) L.seats.push({ u: hw - t - 3, d, fu: -hw, fd: d });
  } else if (k === 'thu') { L.shelf = F(-hw + t, -hw + t + 4, 5, back); L.bench = F(hw - t - 4, hw - t, 8, back - 4); for (let d = 12; d < back - 6; d += 9) L.seats.push({ u: hw - t - 3, d, fu: -hw, fd: d }); }
  else if (k === 'tap') { L.shelf = F(-hw + t, -hw + t + 4, 5, back); L.shelf2 = F(hw - t - 4, hw - t, 5, back); if (hw > 19) L.mid = F(-2.5, 2.5, 17, back - 4); }
  else if (k === 'gym') gymLay(L, F, back);   // 6zm2-tiem.js
  else if (k === 'gun') { L.shelf = F(-hw + t, -hw + t + 3, 6, back); L.shelf2 = F(hw - t - 3, hw - t, 6, back); if (back - 4 > 21) L.mid = F(-4, 4, 17, Math.min(back - 6, 30)); }
  return L;
}
// everything a store needs in the lists of 6zj/6zl
function storeAdd(st, title, r, fx, fy, bs, wall) {
  const Fx = fx < 0 ? r.x0 : fx > 0 ? r.x1 : (r.x0 + r.x1) / 2, Fy = fy < 0 ? r.y0 : fy > 0 ? r.y1 : (r.y0 + r.y1) / 2;
  const H = { k: 'store', st, S: STORE_K[st], K: STORE_K[st], name: STORE_K[st].name, title, x: Fx, y: Fy, dx: -fy, dy: fx, nx: fx, ny: fy, len: fx ? r.y1 - r.y0 : r.x1 - r.x0, D: fx ? r.x1 - r.x0 : r.y1 - r.y0, b: r, bs, wall,
    cx: (r.x0 + r.x1) / 2, cy: (r.y0 + r.y1) / 2, reg: null, peds: [], live: false, store: true, i: HOMES.list.length };
  H.face = CL_FACE(fx, fy); HOMES.list.push(H); CL.V.push(H); STORES.push(H);
  return H;
}
// take away the trees and palms where inA(x, y), with what they block
function clearTrees(inA) {
  for (const [L, kind] of [[trees, 'tree'], [palms, 'palm']]) for (let k = L.length - 1; k >= 0; k--) {
    const t = L[k]; if (!inA(t.x, t.y)) continue;
    L.splice(k, 1); const o = circs.find(c => c.kind === kind && c.x === t.x && c.y === t.y); if (!o) continue;
    circs.splice(circs.indexOf(o), 1);
    for (let gy = gIdx(o.y - o.r); gy <= gIdx(o.y + o.r); gy++) for (let gx = gIdx(o.x - o.r); gx <= gIdx(o.x + o.r); gx++) { const g = cgrid[gx + gy * SGN], i = g.indexOf(o); if (i >= 0) g.splice(i, 1); }
  }
}
// umbrellas, drawn one by one: those between the camera and the player are left out
const UMB = [], UMB_COLS = ['#e74c3c', '#f1c40f', '#3498db', '#f4f2ea', '#2ecc71', '#c9a45a', '#3c9a5f'];
function drawUmbrellas() {
  const c = UMB.c || (UMB.c = UMB_COLS.map(rgb01)), ex = R3.eye[0], ey = R3.eye[2], dx = P.x - ex, dy = P.y - ey, l2 = dx * dx + dy * dy || 1;
  for (const u of UMB) {
    if (dist2(u.x, u.y, ex, ey) > 1.3e6 || !inView(u.x, u.y, 18)) continue;
    const t = clamp(((u.x - ex) * dx + (u.y - ey) * dy) / l2, 0, 0.93), qx = u.x - ex - dx * t, qy = u.y - ey - dy * t; if (P.active && qx * qx + qy * qy < 15.5 * 15.5 * u.s * u.s) continue;
    const k = c[u.c]; instPush(IM.bhUmb, u.x, u.z, u.y, u.a, 0, 0, u.s, k[0], k[1], k[2], 0);
  }
}
function storeSolid(H, u0, u1, d0, d1, sight) { const r = hmRect(H, u0, u1, d0, d1); addSolid(r[0], r[1], r[2], r[3], sight); }
// carve the front part of a town house (at most 64 deep) into a store
function storeCut(b, st, title) {
  const [fx, fy] = homeFN[b.front], D = Math.min(64, fx ? b.x1 - b.x0 : b.y1 - b.y0);
  const o = solids.find(q => !q.ob && q.x0 <= b.x0 + 0.01 && q.x1 >= b.x1 - 0.01 && q.y0 <= b.y0 + 0.01 && q.y1 >= b.y1 - 0.01); if (!o) return null;
  const r = { x0: fx > 0 ? b.x1 - D : b.x0, x1: fx < 0 ? b.x0 + D : b.x1, y0: fy > 0 ? b.y1 - D : b.y0, y1: fy < 0 ? b.y0 + D : b.y1 };
  homeCarve(o, r); b.open = true;
  const H = storeAdd(st, title, r, fx, fy, [b], b.wall), L = H.L = storeLay(H);
  storeSolid(H, -L.hw, -L.hw + L.t, 0, D); storeSolid(H, L.hw - L.t, L.hw, 0, D); storeSolid(H, -L.hw, L.hw, D - L.t, D);
  storeSolid(H, -L.hw, -L.door, 0, L.t); storeSolid(H, L.door, L.hw, 0, L.t);
  for (const f of L.F) storeSolid(H, f.u0, f.u1, f.d0, f.d1, false);
  H.cam = [62, 1.27]; clearTrees((x, y) => { const q = clLocal(H, x, y); return Math.abs(q.u) < L.hw + 22 && q.w > -4 && q.w < 34; });   // no tree between the camera and the room
  const [lx, ly] = hmPt(H, 0, D * 0.45); lights.push({ x: lx, y: ly, r: 62, warm: true });
  return H;
}
// more stores, [kind, titles, distance between two of a kind] each (6zm2-tiem.js)
function storeOpen(rnd, list) {
  const keep = homeKeep(), at = b => { const [fx, fy] = homeFN[b.front]; return [fx < 0 ? b.x0 : fx > 0 ? b.x1 : (b.x0 + b.x1) / 2, fy < 0 ? b.y0 : fy > 0 ? b.y1 : (b.y0 + b.y1) / 2, fx, fy]; };
  const cand = buildings.filter(b => b.kind === 'house' && homeFN[b.front] && !b.open && b.z <= 90 && b.x0 > 200 && b.x1 < SPAN - 200 && b.y0 > 200 && b.y1 < SPAN - 200);
  for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const q = cand[k]; cand[k] = cand[j]; cand[j] = q; }
  for (const [st, T, gap] of list) { let n = 0; for (const b of cand) {
    if (n >= T.length) break; if (b.open) continue;
    const [x, y, fx, fy] = at(b), W = fx ? b.y1 - b.y0 : b.x1 - b.x0, D = fx ? b.x1 - b.x0 : b.y1 - b.y0; if (W < 34 || W > 56 || D < 46) continue;
    if (solidAt(x + fx * 6, y + fy * 6) || onRoadway(x + fx * 6, y + fy * 6) || circAt(x + fx * 6, y + fy * 6, 4) || spots.some(q => dist(q.x, q.y, x, y) < 45) || keep.some(o => dist(o.x, o.y, x, y) < 170) || GANG_HQ.some(q => dist(q.x, q.y, x, y) < 480)) continue;
    if (CL.V.some(V => dist(V.x, V.y, x, y) < (V.len || 0) / 2 + 80) || STORES.some(H => dist(H.x, H.y, x, y) < (H.st === st ? gap : 220))) continue;
    if (storeCut(b, st, T[n])) n++;
  } }
}
(() => {
  const front = b => { const [fx, fy] = homeFN[b.front]; return [fx < 0 ? b.x0 : fx > 0 ? b.x1 : (b.x0 + b.x1) / 2, fy < 0 ? b.y0 : fy > 0 ? b.y1 : (b.y0 + b.y1) / 2, fx, fy]; };
  const free = b => { const [x, y, fx, fy] = front(b); return !solidAt(x + fx * 6, y + fy * 6) && !onRoadway(x + fx * 6, y + fy * 6) && !circAt(x + fx * 6, y + fy * 6, 4); };
  const dims = b => { const f = homeFN[b.front][0]; return f ? [b.y1 - b.y0, b.x1 - b.x0] : [b.x1 - b.x0, b.y1 - b.y0]; };
  const houses = buildings.filter(b => b.kind === 'house' && homeFN[b.front] && !b.open);
  // the gun shops: the house right behind each ring on the pavement
  for (const S of SHOPS) if (S.kind === 'gun') {
    const face = S.side === 'T' ? 'N' : S.side === 'B' ? 'S' : S.side === 'L' ? 'W' : 'E';
    const b = houses.filter(b => { const [w, d] = dims(b), [x, y] = front(b); return b.front === face && w >= 30 && w <= 60 && d >= 44 && dist(x, y, S.x, S.y) < 70 && free(b); }).sort((a, c) => { const p = front(a), q = front(c); return dist(p[0], p[1], S.x, S.y) - dist(q[0], q[1], S.x, S.y); })[0];
    if (!b) continue;
    const H = storeCut(b, 'gun', 'TIỆM SÚNG'); if (H) { H.shop = S; S.H = H; }
  }
  // the salon: a glass showroom on the forecourt beside the ring
  const C = SHOPS.find(S => S.kind === 'car');
  if (C) {
    const r = { x0: C.x + 34, x1: C.x + 144, y0: C.y - 109, y1: C.y - 21 };
    const hit = solids.some(o => o.x1 > r.x0 && o.x0 < r.x1 && o.y1 > r.y0 && o.y0 < r.y1);
    if (!hit) {
      const H = SALON.H = storeAdd('car', 'SALON XE', r, 0, 1, [], '#e9eef2'); H.shop = C; C.H = H; H.cam = [78, 1.12];
      const hw = 55, D = 88, L = H.L = { hw, t: 1.2, D, door: 12, F: [], seats: [], tables: [], counter: { u0: -13, u1: 13, d0: 68, d1: 73 }, cars: [
        { u: -34, d: 25, a: 0.5, type: 'sport', model: 'sport_v12' }, { u: 34, d: 25, a: -0.5, type: 'sport', model: 'sport_sv' }, { u: -34, d: 62, a: -0.35, type: 'sedan', model: 'sport_az' }, { u: 34, d: 62, a: 0.35, type: 'sedan', model: 'suv_lx' },
        { u: -8, d: 47, a: 1.2, type: 'moto', model: 'moto_pk' }, { u: 8, d: 47, a: -1.2, type: 'moto', model: 'moto_ve' }] };
      storeSolid(H, -hw, -hw + 1.2, 0, D, false); storeSolid(H, hw - 1.2, hw, 0, D, false); storeSolid(H, -hw, hw, D - 1.2, D); storeSolid(H, -hw, -12, 0, 1.2, false); storeSolid(H, 12, hw, 0, 1.2, false);
      storeSolid(H, L.counter.u0, L.counter.u1, L.counter.d0, L.counter.d1, false);
      for (const q of L.cars) { const V = VDEF[q.type], [x, y] = hmPt(H, q.u, q.d); addSolidOB(x, y, V.L / 2, V.W / 2, q.a + Math.PI / 2, false); }
      for (const u of [-34, 34]) { const [x, y] = hmPt(H, u, 42); lights.push({ x, y, r: 80, warm: false }); }
    }
  }
  // the others: town houses picked with their own dice
  const rnd = mulberry32(6203), keep = homeKeep(), cand = houses.filter(b => !b.open && b.z <= 90 && b.x0 > 200 && b.x1 < SPAN - 200 && b.y0 > 200 && b.y1 < SPAN - 200);
  for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const q = cand[k]; cand[k] = cand[j]; cand[j] = q; }
  for (const st of ['pho', 'toc', 'tap', 'thu', 'net']) {
    const S = STORE_K[st]; let n = 0;
    for (const b of cand) {
      if (n >= S.n) break;
      if (b.open) continue;
      const [W, D] = dims(b), [x, y] = front(b); if (W < 34 || W > 56 || D < 46) continue;
      if (!free(b) || spots.some(q => dist(q.x, q.y, x, y) < 45) || keep.some(o => dist(o.x, o.y, x, y) < 170) || GANG_HQ.some(q => dist(q.x, q.y, x, y) < 480) || CL.V.some(V => dist(V.x, V.y, x, y) < (V.len || 0) / 2 + 80) || STORES.some(H => dist(H.x, H.y, x, y) < (H.st === st ? 1100 : 260))) continue;
      if (storeCut(b, st, S.t[n])) n++;
    }
  }
})();

// the cars drawn this frame: the traffic, plus the salon's show cars when in sight (never in `vehicles`)
function showCars() { const L = showCars0(); return DBI.on && DBI.cars.length ? L.concat(DBI.cars) : L; }   // the parade's: 6zz8-duyetbinh.js
function showCars0() {
  const H = SALON.H; if (!H || !inView(H.cx, H.cy, 90) || dist(cam.x, cam.y, H.cx, H.cy) > 900) return vehicles;
  if (!SALON.cars) SALON.cars = H.L.cars.map(q => {
    const n = vehicles.length, [x, y] = hmPt(H, q.u, q.d), v = makeVehicle(q.type, x, y, q.a + Math.PI / 2, { model: q.model, role: 'show', sleep: true, color: MODEL_COLOR[q.model] });
    const i = vehicles.indexOf(v); if (i >= 0) vehicles.splice(i, 1); v.ez = 0.9; return v;
  });
  return vehicles.concat(SALON.cars);
}

/* ---------- store meshes ---------- */
function buildStore(H) {
  const b = H.bs[0], ch = chunkAt(H.cx, H.cy), s = ch.g.solid, gl = ch.g.glow, ng = ch.g.nglow, L = H.L, Y = HOME_H, st = H.st, hw = L.hw, t = L.t, D = L.D, c = L.counter;
  const rnd = mulberry32(8100 + H.i), wallC = rgb01(b.wall), wood = rgb01('#7a5232'), dark = rgb01('#232326'), white = rgb01('#eeeeea'), steel = rgb01('#8a9096'), acc = rgb01(H.S.col);
  const inC = rgb01({ gun: '#8b8f86', pho: '#f1e3c4', toc: '#f3dfe6', tap: '#e6ecd8', thu: '#eaf4ef', net: '#3a3f55', gym: '#d9d4c8' }[st]);
  const B = (g, u0, u1, d0, d1, y0, y1, col, top) => hmBox(g, H, Math.min(u0, u1), Math.max(u0, u1), d0, d1, y0, y1, col, top), Q = (u, d) => hmPt(H, u, d);
  const cyl = (g, u, d, y0, y1, r, col, n) => { const [x, z] = Q(u, d); g.cyl(x, z, y0, y1, r, n || 8, col); }, ico = (g, u, y, d, r, col, sy) => { const [x, z] = Q(u, d); g.ico(x, y, z, r, col, sy || 1); };
  const any = a => rgb01(a[Math.floor(rnd() * a.length)]);
  // floor tiles, walls, a wide shop window either side of the door
  const f0 = rgb01({ gun: '#6d6a62', pho: '#c9b48e', toc: '#e8e4e0', tap: '#cfc7b4', thu: '#e4ece8', net: '#2b2e3c', gym: '#55585e' }[st]);
  B(s, -hw, hw, 0, D, 0, 0.3, f0);
  for (let u = -hw + t, a = 0; u < hw - t - 0.5; u += 7, a++) for (let d = t, k = 0; d < D - t - 0.5; d += 7, k++) if ((a + k) % 2) B(s, u, Math.min(u + 7, hw - t), d, Math.min(d + 7, D - t), 0.3, 0.34, shade(f0, 0.9));
  B(s, -hw, -hw + t, 0, D, 0, Y, inC); B(s, hw - t, hw, 0, D, 0, Y, inC); B(s, -hw, hw, D - t, D, 0, Y, inC);
  for (const sg of [-1, 1]) {
    B(s, sg * L.door, sg * (L.door + 0.9), -0.3, t, 0, 22, dark); B(s, sg * (hw - 2), sg * hw, 0, t, 0, Y, wallC); B(s, sg * (L.door + 0.9), sg * (hw - 2), 0, t, 0, 4.5, wallC);
    const mid = sg * (L.door + hw) / 2; B(s, mid - 0.3, mid + 0.3, 0.3, 0.9, 4.5, 22, dark);
  }
  B(s, -hw, hw, 0, t, 22, Y, wallC); B(ng, -hw + 2, hw - 2, -0.25, 0, 22.2, 22.8, acc);
  // a striped awning over the pavement, the sign above it
  const n = Math.round(hw * 2 / 5); for (let k = 0; k < n; k++) B(s, -hw + k * hw * 2 / n, -hw + (k + 1) * hw * 2 / n, -6, 0, 23.2, 23.8, k % 2 ? white : acc);
  clSignAt(ch, H, H.title, H.S.col, 'shop', -12, 12, 0.9, 23.9, 0);
  // the rest of the house behind the store
  { const R = b, r = H.b; for (const q of [[R.x0, R.y0, r.x0, R.y1], [r.x1, R.y0, R.x1, R.y1], [r.x0, R.y0, r.x1, r.y0], [r.x0, r.y1, r.x1, R.y1]]) if (q[2] - q[0] > 1 && q[3] - q[1] > 1) s.box(q[0], 0, q[1], q[2], Y, q[3], wallC, shade(wallC, 0.8)); }
  // the counter and the till
  B(s, c.u0, c.u1, c.d0, c.d1, 0, 9.4, st === 'net' ? dark : wood); B(s, c.u0, c.u1 + 0.4, c.d0 - 0.5, c.d1, 9.4, 10.1, st === 'thu' ? white : shade(wood, 0.7)); B(ng, c.u0 + 1, c.u1 - 1, c.d0 - 0.6, c.d0 - 0.45, 7.6, 8.1, acc);
  B(s, c.u1 - 5.5, c.u1 - 1.5, c.d0 + 1, c.d0 + 4, 10.1, 12.8, dark); B(gl, c.u1 - 5, c.u1 - 2, c.d0 + 0.85, c.d0 + 1, 11, 12.4, rgb01('#9fe0b0'));
  const back = D - t;
  const goods = (f, sg, cols) => {   // a wall shelf of 3 boards full of things
    B(s, f.u0, f.u1, f.d0, f.d1, 0, 1, wood);
    for (const y of [6, 11.5, 17]) { B(s, f.u0, f.u1, f.d0, f.d1, y - 0.5, y, wood); for (let d = f.d0 + 1; d < f.d1 - 1.4; d += 2.3) { const h = 1.8 + rnd() * 2.2; B(s, f.u0 + 0.7, f.u1 - 0.7, d, d + 1.7, y, y + h, any(cols)); } }
    for (let d = f.d0 + 1; d < f.d1 - 1.4; d += 2.6) B(s, f.u0 + 0.5, f.u1 - 0.5, d, d + 2, 1, 1 + 2 + rnd() * 2, any(cols));
  };
  const gunOn = (g0, w0, y, len, sg) => {   // a long gun hung on a side wall, seen from the side
    const u = sg * (hw - t - 0.7), p = (a, e, y0, y1, col) => B(s, u - 0.35, u + 0.35, g0 + a, g0 + e, y0, y1, col);
    p(0, len * 0.28, y - 0.9, y + 0.3, w0); p(len * 0.28, len * 0.62, y - 0.3, y + 0.7, dark); p(len * 0.62, len, y + 0.05, y + 0.45, steel); p(len * 0.36, len * 0.42, y - 1.7, y - 0.3, dark); p(len * 0.46, len * 0.54, y - 2.2, y - 0.3, dark);
  };
  if (st === 'gun') {
    for (const sg of [-1, 1]) for (let q = 0; q < 4; q++) { const y = 11 + q * 4; for (let d = 7; d + 11 < c.d0 - 7; d += 13) gunOn(d, q % 2 ? wood : dark, y, 10.5 - (q === 0 ? 4 : 0), sg); }
    for (const f of [L.shelf, L.shelf2]) { B(s, f.u0, f.u1, f.d0, f.d1, 0, 6, rgb01('#4a4038')); for (let d = f.d0 + 1; d < f.d1 - 2.5; d += 3.2) B(s, f.u0 + 0.4, f.u1 - 0.4, d, d + 2.4, 6, 7.6, any(['#6b7a3a', '#8a6a3a', '#5a5f66'])); }
    if (L.mid) { const m = L.mid; B(s, m.u0, m.u1, m.d0, m.d1, 0, 7, dark); B(gl, m.u0 + 0.3, m.u1 - 0.3, m.d0 + 0.3, m.d1 - 0.3, 7, 7.2, rgb01('#c8d8e0')); for (let d = m.d0 + 1.5; d < m.d1 - 2; d += 3) { B(s, -2.4, 1.6, d, d + 0.9, 7.3, 7.9, steel); B(s, -2.4, -1.4, d, d + 2, 7.3, 7.9, dark); } }
    // targets and armour on the back wall
    for (let q = 0; q < 3; q++) { const u = -hw + t + 6 + q * 8; B(s, u - 2.8, u + 2.8, back - 0.4, back, 12, 21, white); B(s, u - 1.6, u + 1.6, back - 0.6, back - 0.4, 13, 17.6, dark); B(s, u - 0.8, u + 0.8, back - 0.6, back - 0.4, 17.9, 19.6, dark); B(gl, u - 0.4, u + 0.4, back - 0.7, back - 0.6, 15, 15.8, rgb01('#ff4a3a')); }
  } else if (st === 'pho') {
    for (const T of L.tables) {
      B(s, T.u - 3.6, T.u + 3.6, T.d - 3.2, T.d + 3.2, 6.6, 7.2, steel); for (const [a, e] of [[-3, -2.6], [3, -2.6], [-3, 2.6], [3, 2.6]]) B(s, T.u + a - 0.25, T.u + a + 0.25, T.d + e - 0.25, T.d + e + 0.25, 0, 6.6, steel);
      for (const q of [-1.7, 1.7]) { cyl(s, T.u, T.d + q, 7.2, 8.3, 1.25, white, 10); cyl(s, T.u, T.d + q, 8.3, 8.36, 1.05, rgb01('#c98a3a'), 10); }
      cyl(s, T.u + 2.6, T.d, 7.2, 9.2, 0.5, rgb01('#c0392b')); cyl(s, T.u - 2.6, T.d, 7.2, 9.8, 0.55, wood);
    }
    for (const q of L.seats) { B(s, q.u - 1.5, q.u + 1.5, q.d - 1.5, q.d + 1.5, 0, 4.2, any(['#d63a2f', '#2f6fd6'])); }
    // the pots of broth on the counter, beef hanging over it
    for (const [q, r] of [[5, 2.6], [12, 2.6]]) { cyl(s, c.u0 + q, c.d0 + 2.6, 10.1, 15, r, steel, 12); cyl(s, c.u0 + q, c.d0 + 2.6, 15, 15.1, r - 0.3, rgb01('#d9a860'), 12); }
    B(s, c.u0 + 2, c.u0 + 20, c.d1 - 0.5, c.d1, 22, 22.5, steel); for (let q = 0; q < 5; q++) B(s, c.u0 + 3 + q * 3.4, c.u0 + 5 + q * 3.4, c.d1 - 0.8, c.d1 + 0.2, 17 + (q % 2), 22, any(['#a8453a', '#8f3a30', '#c98a5a']));
    B(s, -hw * 0.5, hw * 0.4, back - 0.4, back, 14, 24, rgb01('#7a2a1e')); for (let q = 0; q < 5; q++) B(gl, -hw * 0.45, -hw * 0.45 + hw * (0.4 + rnd() * 0.35), back - 0.5, back - 0.4, 15.2 + q * 1.7, 15.7 + q * 1.7, rgb01('#ffe2a8'));
  } else if (st === 'net') {
    for (const f of [L.dl, L.dr]) {
      const sg = f === L.dl ? -1 : 1; B(s, f.u0, f.u1, f.d0, f.d1, 6.4, 7, rgb01('#1c1e28')); B(s, sg < 0 ? f.u0 : f.u1 - 0.6, sg < 0 ? f.u0 + 0.6 : f.u1, f.d0, f.d1, 0, 6.4, dark);
    }
    for (const q of L.seats) {
      const sg = Math.sign(q.u), e = sg * (hw - t); B(s, e - sg * 1.6, e - sg * 1, q.d - 2.9, q.d + 2.9, 8.4, 13, dark); B(gl, e - sg * 1.75, e - sg * 1.6, q.d - 2.6, q.d + 2.6, 8.7, 12.7, any(['#4a7dff', '#ff5a7a', '#48d08a', '#b06aff', '#ffb040']));
      B(s, e - sg * 4.4, e - sg * 3.2, q.d - 1.8, q.d + 1.4, 7, 7.3, white); B(s, q.u - 1.7, q.u + 1.7, q.d - 1.7, q.d + 1.7, 3.6, 4.5, rgb01('#c0303a')); B(s, q.u - sg * 1.7 - 0.3, q.u - sg * 1.7 + 0.3, q.d - 1.7, q.d + 1.7, 4.5, 11, dark); cyl(s, q.u, q.d, 0, 3.6, 0.5, steel, 6);
    }
    B(ng, -hw + t + 0.1, -hw + t + 0.3, 4, c.d0 - 6, 20, 20.6, rgb01('#ff4fd8')); B(ng, hw - t - 0.3, hw - t - 0.1, 4, c.d0 - 6, 20, 20.6, rgb01('#45e0ff'));
  } else if (st === 'toc') {
    for (const q of L.seats) if (q.cut) {
      cyl(s, q.u, q.d, 0, 3.4, 0.8, steel); cyl(s, q.u, q.d, 0, 0.6, 2.2, steel, 10); B(s, q.u - 2.2, q.u + 2.2, q.d - 2.3, q.d + 2.3, 3.4, 4.6, rgb01('#b03048')); B(s, q.u + 1.7, q.u + 2.4, q.d - 2.1, q.d + 2.1, 4.6, 11.5, rgb01('#b03048'));
      B(s, -hw + t, -hw + t + 0.5, q.d - 3.6, q.d + 3.6, 7.5, 18.5, wood); B(gl, -hw + t + 0.5, -hw + t + 0.6, q.d - 3, q.d + 3, 8.2, 17.8, rgb01('#b8d4e0')); B(s, -hw + t, -hw + t + 2.6, q.d - 3.6, q.d + 3.6, 6.4, 7, white);
      for (let k = 0; k < 4; k++) cyl(s, -hw + t + 1.4, q.d - 2.6 + k * 1.6, 7, 8.2 + rnd(), 0.42, any(['#e74c3c', '#3498db', '#f1c40f', '#9b59b6']), 6);
    }
    const [px, pz] = Q(L.door + 2.4, -1.6); s.cyl(px, pz, 6, 7, 1.3, 10, steel); s.cyl(px, pz, 16, 17, 1.3, 10, steel); for (let k = 0; k < 6; k++) gl.cyl(px, pz, 7 + k * 1.5, 8.5 + k * 1.5, 1, 10, rgb01(['#e03030', '#ffffff', '#3050d0'][k % 3]));
  } else if (st === 'gym') gymInside(H, { B, s, gl, ng, cyl, ico, L, steel, dark, any, back });
  else if (st === 'thu') {
    goods(L.shelf, -1, ['#ffffff', '#d8f0e4', '#8fd0b0', '#f0b0a0', '#a0c8f0']);
    // the wall of white drawers and boxes, the green cross
    for (let u = -hw + t + 1; u < hw - t - 5; u += 5) for (let y = 11; y < 25; y += 4.6) { B(s, u, u + 4.4, back - 2, back, y - 0.6, y, white); for (let k = 0; k < 3; k++) B(s, u + 0.3 + k * 1.4, u + 1.4 + k * 1.4, back - 1.7, back - 0.2, y, y + 1.6 + rnd() * 1.6, any(['#ffffff', '#5fc090', '#e87060', '#60a0e0', '#f0d060'])); }
    { const u = hw - 5; B(gl, u - 1, u + 1, -1.2, -0.6, 25, 31, rgb01('#30e080')); B(gl, u - 3, u + 3, -1.2, -0.6, 27, 29, rgb01('#30e080')); }
    for (let k = 0; k < 5; k++) B(s, c.u0 + 2 + k * 3, c.u0 + 4 + k * 3, c.d0 + 1, c.d0 + 3, 10.1, 11.4 + rnd(), any(['#ffffff', '#5fc090', '#e87060']));
  } else if (st === 'tap') {
    const col = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#e67e22', '#ecf0f1', '#9b59b6']; goods(L.shelf, -1, col); goods(L.shelf2, 1, col);
    if (L.mid) { const m = L.mid; B(s, m.u0, m.u1, m.d0, m.d1, 0, 1, wood); for (const y of [1, 5.5, 10]) { B(s, m.u0, m.u1, m.d0, m.d1, y - 0.5, y, wood); for (let d = m.d0 + 0.6; d < m.d1 - 1.5; d += 2.2) for (const u of [-1.9, 0.5]) B(s, u, u + 1.5, d, d + 1.6, y, y + 1.6 + rnd() * 1.8, any(col)); } }
    // a glass-door fridge of drinks behind the counter, bunches hanging over it
    B(s, -hw + t + 1, -hw + t + 11, back - 5, back, 0, 21, rgb01('#c8303a')); B(gl, -hw + t + 1.8, -hw + t + 10.2, back - 5.2, back - 5, 2, 18.5, rgb01('#d8f0ff')); for (let y = 2.4; y < 17; y += 4) for (let u = 0; u < 5; u++) cyl(s, -hw + t + 3 + u * 1.6, back - 5.4, y, y + 2.6, 0.5, any(col), 6);
    for (let u = c.u0 + 2; u < c.u1; u += 2.4) B(s, u, u + 1.4, c.d0 + 0.5, c.d0 + 1.2, 17.5, 21, any(col)); B(s, c.u0, c.u1, c.d0 + 0.6, c.d0 + 1, 21, 21.4, steel);
  }
  if (L.bench) { const e = L.bench; B(s, e.u0, e.u1, e.d0, e.d1, 3.4, 4.2, wood); B(s, e.u1 - 0.6, e.u1, e.d0, e.d1, 4.2, 9, wood); B(s, e.u0 + 0.6, e.u1 - 0.6, e.d0 + 1, e.d0 + 1.8, 0, 3.4, dark); B(s, e.u0 + 0.6, e.u1 - 0.6, e.d1 - 1.8, e.d1 - 1, 0, 3.4, dark); }
  if (st !== 'net' && st !== 'gun') { cyl(s, hw - t - 3, D - 5, 0.3, 4, 1.7, rgb01('#8a5a3a')); ico(s, hw - t - 3, 8, D - 5, 3.4, rgb01('#3c8a4a'), 1.1); }
  homeUpper(H, b, wallC);
}
function buildSalon() {
  const H = SALON.H; if (!H) return;
  const ch = chunkAt(H.cx, H.cy), s = ch.g.solid, gl = ch.g.glow, ng = ch.g.nglow, L = H.L, hw = L.hw, D = L.D, B = (g, u0, u1, d0, d1, y0, y1, c, top) => hmBox(g, H, u0, u1, d0, d1, y0, y1, c, top);
  const white = rgb01('#f2f4f6'), steel = rgb01('#4a525a'), tile = rgb01('#d9dde0'), blue = rgb01('#3fc1ff'), glass = rgb01('#a9c9d8');
  B(s, -hw, hw, 0, D, 0, 0.5, tile); for (let u = -hw + 11; u < hw; u += 11) B(s, u - 0.15, u + 0.15, 1, D - 1, 0.5, 0.54, rgb01('#b4babf')); for (let d = 11; d < D; d += 11) B(s, -hw + 1, hw - 1, d - 0.15, d + 0.15, 0.5, 0.54, rgb01('#b4babf'));
  B(s, -hw, hw, D - 1.2, D, 0, 34, white); B(ng, -hw + 6, hw - 6, D - 1.5, D - 1.2, 26, 26.8, blue);
  // glass walls: a low sill, a tinted strip, thin posts
  for (let k = 0; k <= 10; k++) { const u = -hw + 0.6 + (hw * 2 - 1.2) * k / 10; if (Math.abs(u) > 12) B(s, u - 0.5, u + 0.5, 0, 1.2, 0, 30, steel); }
  for (const sg of [-1, 1]) {
    B(s, Math.min(sg * 12, sg * hw), Math.max(sg * 12, sg * hw), 0, 1.2, 0, 1.6, steel); B(s, Math.min(sg * 12, sg * 13), Math.max(sg * 12, sg * 13), -0.3, 1.4, 0, 30, blue);
    const a = Math.min(sg * hw, sg * (hw - 1.2)), e = a + 1.2; B(s, a, e, 0, D, 0, 1.6, steel); B(s, a + 0.3, e - 0.3, 0, D, 21, 30, glass); for (let d = 0; d <= D; d += 11) B(s, a, e, d - 0.5, d + 0.5, 0, 30, steel);
  }
  clSignAt(ch, H, 'SALON XE', '#3fc1ff', 'shop', -23, 23, -D + 2, 47, 0); B(s, -24, 24, D - 1.9, D - 1.3, 34, 59, steel);
  for (const q of L.cars) { const [x, z] = hmPt(H, q.u, q.d), r = q.type === 'moto' ? 11 : 25; if (q.type !== 'moto') { s.cyl(x, z, 0.5, 0.9, r, 24, rgb01('#e9edf0')); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; ng.box(x + Math.cos(a) * r - 0.4, 0.5, z + Math.sin(a) * r - 0.4, x + Math.cos(a) * r + 0.4, 1.1, z + Math.sin(a) * r + 0.4, blue); } } }
  const c = L.counter; B(s, c.u0, c.u1, c.d0, c.d1, 0, 9, white); B(s, c.u0 - 0.4, c.u1 + 0.4, c.d0 - 0.4, c.d1, 9, 9.7, steel); B(ng, c.u0 + 1, c.u1 - 1, c.d0 - 0.2, c.d0, 2, 2.6, blue); for (const u of [-6, 6]) { B(s, u - 2.4, u + 2.4, c.d0 + 2, c.d0 + 2.5, 10.6, 14, steel); B(gl, u - 2.1, u + 2.1, c.d0 + 2.5, c.d0 + 2.6, 10.9, 13.7, rgb01('#bfe4ff')); }
  for (const [u, d] of [[-hw + 6, 6], [hw - 6, 6], [-hw + 6, D - 6], [hw - 6, D - 6], [-18, D - 6], [18, D - 6]]) { const [x, z] = hmPt(H, u, d); s.cyl(x, z, 0.5, 5, 2, 8, white); s.ico(x, 9.5, z, 3.8, rgb01('#3f8a4a'), 1.3); }
  const g = new Geo(); g.box(-hw - 3, 34, -D / 2 - 3, hw + 3, 36, D / 2 + 3, white, rgb01('#c9d0d6')); g.box(-hw, 30, D / 2 - 1.4, hw, 34, D / 2 + 0.6, white); g.box(-hw, 30.2, D / 2 + 0.6, hw, 31, D / 2 + 0.9, blue); for (const k of [-hw, hw - 1.2]) g.box(k, 30, -D / 2, k + 1.2, 34, D / 2, white); for (const u of [-34, 0, 34]) for (const d of [-20, 14]) g.box(u - 12, 33.6, d - 0.8, u + 12, 34, d + 0.8, rgb01('#fff6e0')); g.box(-30, 36, -30, -14, 41, -18, rgb01('#aab2b8'));
  H.im = IM.salonRoof = glInst(g, 1);
}

/* ---------- the people in the stores ---------- */
function plStaff(V) {
  if (V.inner) return;   // the market hall and the beach fill up in placesTick
  const L = V.L, c = L.counter, lo = LOWEND, outA = Math.atan2(V.ny, V.nx);
  hmAdd(V, 'seller', (c.u0 + c.u1) / 2, c.d1 + 4.5, outA, 0, { go: null });
  if (V.st === 'car') { hmAdd(V, 'greet2', -16, 14, outA, 0, {}); for (let k = 0; k < (lo ? 1 : 3); k++) hmAdd(V, 'look', rr(-14, 14), rr(20, 36), 0, 0, { go: null }); return; }
  if (V.st === 'tap' || V.st === 'gun') for (let k = 0; k < (lo ? 1 : 2); k++) hmAdd(V, 'look', rr(-6, 6), rr(8, 14), 0, 0, { go: null });
  for (const q of L.seats) {
    if (Math.random() < (lo ? 0.7 : V.st === 'net' ? 0.3 : 0.5)) continue;
    hmAdd(V, 'seat', q.u, q.d, clFaceTo(V, q.u, -q.d, q.fu, -q.fd), 0, { sit: true, sy: CL_SIT_CH });
    if (q.cut) hmAdd(V, 'barber', q.u + 6, q.d + 1.5, clFaceTo(V, q.u + 6, -q.d - 1.5, q.u, -q.d), 0, {});
  }
}
// a spot in front of the goods to look at
function storeSpot(V) {
  const L = V.L; if (V.st === 'car') { const q = L.cars[Math.floor(Math.random() * L.cars.length)], u = q.u - Math.sign(q.u) * (q.type === 'moto' ? -12 : 21); return { u: Math.abs(q.u) < 20 ? q.u * 1.9 : u, d: q.type === 'moto' ? 36 : q.d + rr(-4, 4), fu: q.u, fd: q.d }; }
  const sg = Math.random() < 0.5 ? -1 : 1, d = rr(9, L.counter.d0 - 11); return { u: sg * (L.hw - L.t - 8), d, fu: sg * L.hw, fd: d };
}
function storePlan(V) {
  const L = V.L, ins = (u, d) => hmPt(V, u, d), c = L.counter, inA = Math.atan2(-V.ny, -V.nx), path = [ins(rr(-4, 4), -5), ins(rr(-3, 3), 6)];
  const lane = (V.st === 'tap' || V.st === 'gun') && L.mid ? (Math.random() < 0.5 ? -1 : 1) * (L.mid.u1 + 4) : 0;
  if (V.st === 'car') { const q = storeSpot(V); path.push(ins(q.u, q.d)); return { path, stand: true, a: clFaceTo(V, q.u, -q.d, q.fu, -q.fd) }; }
  if (L.seats.length) {
    const free = L.seats.filter(q => !q.cut && clSeatFree(V, ...ins(q.u, q.d), 0)); if (!free.length) return null;
    const q = free[Math.floor(Math.random() * free.length)];
    path.push(ins(0, c.d0 - 5), 'order', ins(0, q.d), ins(q.u, q.d)); return { path, seat: ins(q.u, q.d), a: clFaceTo(V, q.u, -q.d, q.fu, -q.fd), sy: CL_SIT_CH };
  }
  const u = lane || rr(-3, 3); path.push(ins(u, 13), ins(u, c.d0 - 5), 'order'); return { path, stand: true, a: inA };
}
function plJob(p, J, dt) {
  const V = J.V;
  switch (J.role) {
    case 'seller': {
      const c = V.L.counter;
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 15, dt)) { J.go = null; J.t = rr(3, 8); p.a = Math.atan2(V.ny, V.nx); p.act = Math.random() < 0.4 ? 'talk' : null; p.actT = J.t * 0.5; } return true; }
      if (HOMES.inside === V && clNearPlayer(p, 34)) p.a = Math.atan2(P.y - p.y, P.x - p.x);
      if (J.t <= 0) { if (Math.random() < 0.25) pedSay(p, V.S.sell); J.go = hmPt(V, rr(c.u0 + 3, c.u1 - 3), c.d1 + 4.5); }
      return true;
    }
    case 'seat': if (J.t <= 0) { J.t = rr(4, 9); const r = Math.random(); p.act = V.st === 'gym' ? 'fist' : V.st === 'net' ? (r < 0.4 ? 'fist' : 'text') : r < 0.5 ? 'talk' : r < 0.7 ? 'text' : null; p.actT = J.t; if (r < 0.3) { pedSay(p, V.S.talk); if (V.st === 'net') { p.emo = r < 0.15 ? 'angry' : 'happy'; p.emoT = 4; } } } return true;
    case 'barber': if (J.t <= 0) { J.t = rr(2, 5); p.act = 'talk'; p.actT = J.t * 0.8; if (Math.random() < 0.12) pedSay(p, V.S.sell); } return true;
    case 'greet2': if (clNearPlayer(p, 60)) { p.a = Math.atan2(P.y - p.y, P.x - p.x); if (J.t <= 0) { J.t = rr(8, 14); p.act = 'wave'; p.actT = 1.5; pedSay(p, Math.random() < 0.5 ? V.S.hi : V.S.sell, true); } } else p.a = J.a; return true;
    case 'look': {
      if (J.go) { const last = J.go.length === 1, q = J.go[0]; if (clMoveTo(p, J, q[0], q[1], 20, dt)) { J.go.shift(); if (last) { J.go = null; J.t = rr(5, 11); p.a = J.fa; p.act = Math.random() < 0.5 ? 'talk' : null; p.actT = 3; if (Math.random() < 0.3) pedSay(p, V.S.talk); } } return true; }
      if (J.t <= 0) { const q = storeSpot(V), L = clLocal(V, p.x, p.y), mid = V.st === 'car' ? 0 : L.u < 0 ? -9 : 9; J.fa = clFaceTo(V, q.u, -q.d, q.fu, -q.fd); J.go = V.st === 'car' ? [hmPt(V, Math.sign(L.u) * 13, 36), hmPt(V, Math.sign(q.u) * 13, 36), hmPt(V, q.u, q.d)] : Math.sign(L.u) === Math.sign(q.u) ? [hmPt(V, q.u, q.d)] : [hmPt(V, mid, 12), hmPt(V, q.u, 12), hmPt(V, q.u, q.d)]; }
      return true;
    }
    case 'sun': case 'swim': case 'stroll': case 'ball': case 'kid': case 'guard': case 'kem': beachJob(p, J, dt); return true;
    case 'mv': case 'ms': case 'porter': case 'mcook': case 'meat': mkJob(p, J, dt); return true;
  }
  return false;
}
function plSit(V, x, y, a, sy, hint, o) { P.aiming = false; P.crouch = false; if (P.cover) coverLeave(); CLP.sit = Object.assign({ V, pl: true, T: null, x, y, a, sy, hint }, o); P.x = x; P.y = y; P.vx = P.vy = 0; P.a = a; }
function storeSeat(V, hint) {
  const L = V.L; let best = null, bd = 1e9;
  for (const q of L.seats) { if (V.st === 'toc' && !q.cut) continue; const [x, y] = hmPt(V, q.u, q.d); if (!clSeatFree(V, x, y, 0)) continue; const d = dist(x, y, P.x, P.y); if (d < bd) { bd = d; best = { q, x, y }; } }
  if (!best) { const p = V.peds.find(q => q.job && q.job.sit && q.job.role === 'seat'); if (!p) { toast('Hết chỗ ngồi rồi'); return false; } clQuit(p); V.coolT = 0; return storeSeat(V, hint); }
  const q = best.q; plSit(V, best.x, best.y, clFaceTo(V, q.u, -q.d, q.fu, -q.fd), -0.6, hint, {}); return true;
}
const HAIR_COLS = [['Đen', '#141011'], ['Nâu hạt dẻ', '#5a3420'], ['Vàng kim', '#d9b04a'], ['Đỏ rượu', '#8e1b2a'], ['Bạch kim', '#d8dce0'], ['Xanh khói', '#4a6a8a']];
function storeSay(V, key) { const p = V.peds.find(q => q.job && q.job.role === 'seller'); if (p) { pedSay(p, key, true); p.act = 'wave'; p.actT = 1.3; } }
function storeAction(V) {
  if (G.stars > 0) { storeSay(V, 'hmOut'); toast('Đang bị truy nã: người ta không dám bán cho anh'); return; }
  const S = STORE_PRICE, f = fmtMoney, hp = 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', V_ = V.st;
  const done = () => { STORES.sales = (STORES.sales || 0) + 1; storeSay(V, V.S.sell); };
  if (V.shop) { openShop(V.shop); return; }
  if (V_ === 'pho') storyChoice(V.title, hp, ['Ngồi ăn bát phở tái (' + f(S.pho) + ', hồi 45% máu)', 'Thôi'], i => { if (i === 0 && clPay(S.pho) && storeSeat(V, 'ĐANG ĂN PHỞ')) { clHeal(0.45); CLP.meals++; done(); } });
  else if (V_ === 'tap') storyChoice(V.title, hp, ['Chai nước lạnh (' + f(S.water) + ', hồi 8% máu)', 'Bánh mì (' + f(S.bread) + ', hồi 20% máu)', 'Thôi'], i => { if (i === 0 && clPay(S.water)) { clHeal(0.08); done(); } else if (i === 1 && clPay(S.bread)) { clHeal(0.2); CLP.meals++; done(); } });
  else if (V_ === 'thu') storyChoice(V.title, hp, ['Bông băng, thuốc (' + f(S.pill) + ', hồi đầy máu)', 'Thuốc giải rượu (' + f(S.water) + ')', 'Thôi'], i => { if (i === 0 && clPay(S.pill)) { P.hp = PLAYER_HP; floatText(P.x, P.y, 'Đầy máu', '#8fe08a'); done(); } else if (i === 1 && clPay(S.water)) { CLP.drunk = 0; toast('Tỉnh hẳn rượu'); done(); } });
  else if (V_ === 'toc') storyChoice(V.title, 'Chọn màu tóc mới · ' + f(S.dye), HAIR_COLS.map(h => h[0]).concat(['Thôi']), i => { const h = HAIR_COLS[i]; if (!h || !clPay(S.dye)) return; if (storeSeat(V, 'ĐANG CẮT TÓC')) CLP.act = 'talk'; P.look = Object.assign({}, P.look, { hair: h[1], hat: false }); toast('Tóc mới: ' + h[0].toLowerCase()); done(); });
  else if (V_ === 'gym') storyChoice(V.title, 'Một buổi ' + f(S.gym), ['Tập một buổi (đấm, chém mạnh hơn 30% trong 5 phút)', 'Thôi'], i => { if (i === 0 && clPay(S.gym)) gymTrain(V); });
  else if (V_ === 'net') storyChoice(V.title, 'Một ván ' + f(S.net), ['Ngồi chơi một ván', 'Thôi'], i => { if (i === 0 && clPay(S.net) && storeSeat(V, 'ĐANG CHƠI GAME')) { netPlay(); done(); } });
}
function netPlay() { const w = Math.random() < 0.5; STORES.wins = (STORES.wins || 0) + (w ? 1 : 0); toast(w ? '🎮 Thắng rồi! Cả quán vỗ tay' : '🎮 Thua sát nút, làm ván nữa?'); CLP.act = w ? 'wave' : 'talk'; CLP.actT = 2; }
function placeSitMenu(S) {
  if (S.lounge) { storyChoice(S.club ? 'GHẾ BÊN HỒ BƠI' : 'GHẾ NẰM BÃI BIỂN', 'Nằm nghỉ: máu tự hồi dần', ['Gọi quả dừa tươi (' + fmtMoney(STORE_PRICE.bread) + ', hồi 20% máu)', 'Đứng dậy'], i => { if (!CLP.sit) return; if (i === 0 && clPay(STORE_PRICE.bread)) clHeal(0.2); else if (i === 1) clStand(); }); return; }
  const V = S.V, net = V.st === 'net', pho = V.st === 'pho';
  storyChoice(V.title, net ? 'Một ván ' + fmtMoney(STORE_PRICE.net) : 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', [net ? 'Chơi ván nữa' : pho ? 'Gọi thêm bát nữa (' + fmtMoney(STORE_PRICE.pho) + ')' : 'Nghe chuyện trong tiệm', 'Đứng dậy'], i => {
    if (!CLP.sit) return;
    if (i === 1) clStand(); else if (net) { if (clPay(STORE_PRICE.net)) netPlay(); } else if (pho) { if (clPay(STORE_PRICE.pho)) clHeal(0.45); } else clGossip(V);
  });
}

/* ---------- 2. the beach ---------- */
const BEACH = { x0: -330, x1: 396, y0: 9580, y1: 10380, V: null, bar: null, loungers: [], ball: null, pier: { y: 10240, x0: 20, x1: -290, h: 7 }, swims: 0, waves: null, tower: [-6, 9960], kem: [322, 10120], court: [150, 10060], castle: [18, 10160] };
// how low the sand and the sea floor lie (0 inland, down to -13.5 where people swim, the sea's face is at -7)
function beachZ(x, y) { return x < 0 && x > BEACH.x0 - 60 && y > BEACH.y0 - 60 && y < BEACH.y1 + 60 ? Math.min(0, Math.max(-13.5, wildAt(x, y))) : 0; }
function beachSlow(ez) { return ez < -10 ? 0.55 : ez < -7.5 ? 0.75 : 1; }
// cars do not float: past the waterline they are dragged to a stop and pushed back up the sand
function beachVeh(v, dt) { if (v.ez < -5 && v.x < 0) { const k = Math.exp(-4 * dt); v.vx = v.vx * k + 60 * dt * (-v.ez); v.vy *= k; } }
(() => {
  const B = BEACH, rnd = mulberry32(6331);
  // open the sea along this shore (the player can wade and swim out to the buoys)
  for (const o of solids.filter(o => !o.sight && !o.ob && o.x1 > B.x0 && o.x0 < 0 && o.y1 > B.y0 + 1 && o.y0 < B.y1 - 1)) homeCarve(o, { x0: B.x0, y0: Math.max(o.y0, B.y0), x1: Math.max(o.x1, 0), y1: Math.min(o.y1, B.y1) });
  const V = B.bar = { k: 'bar', K: Object.assign({}, CL_KINDS.bar, { name: 'BAR BÃI BIỂN', open: [[9, 27]], icon: '🍹' }), name: 'BAR BÃI BIỂN', x: 176, y: 9780, dx: 0, dy: 1, nx: 1, ny: 0, len: 120, hw: 48, reg: null, peds: [], live: false, park: true, beach: true };
  V.face = CL_FACE(1, 0);
  clearTrees((x, y) => x > 116 && x < 250 && y > 9706 && y < 9854);
  const sol = (u0, u1, w0, w1) => { const [ax, ay] = clPt(V, u0, w0), [bx, by] = clPt(V, u1, w1); addSolid(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by), false); };
  sol(-50, -6, -36, -29); sol(22, 58, -48, -36);
  lights.push({ x: V.x, y: V.y, r: 300, warm: true });
  CL.V.push(V);
  // more palms, rows of loungers under umbrellas facing the sea
  for (let k = 0; k < 26; k++) { const x = rnd() < 0.6 ? 262 + rnd() * 110 : 84 + rnd() * 30, y = B.y0 + 20 + rnd() * 760; if (Math.abs(y - V.y) < 95 || Math.abs(y - B.pier.y) < 30 || dist(x, y, B.kem[0], B.kem[1]) < 40 || dist(x, y, B.court[0], B.court[1]) < 85 || solidAt(x, y) || circAt(x, y, 26)) continue; palms.push({ x, y, r: 16 + rnd() * 5, rot: rnd() * TAU }); addCirc(x, y, 4, 'palm'); }
  for (const x of [54, 12]) for (let y = B.y0 + 30; y < B.y1 - 20; y += 38) { if (Math.abs(y - B.pier.y) < 26 || dist(x, y, B.tower[0], B.tower[1]) < 34 || dist(x, y, B.castle[0], B.castle[1]) < 26) continue; B.loungers.push({ x, y: y - 8, u: y, c: Math.floor(rnd() * 5) }, { x, y: y + 8 }); }
  // the pier: a raised road (1i-elev.js), so walking on it is real and swimmers pass under it
  const p = B.pier; elevAdd([[p.x0 + 14, p.y, 0], [p.x0 - 24, p.y, p.h], [p.x1, p.y, p.h]], 9, { under: true, clear: 0, cafe: true });
  addCirc(B.tower[0], B.tower[1], 6, 'post'); addSolid(B.kem[0] - 7, B.kem[1] - 11, B.kem[0] + 7, B.kem[1] + 11, false);
  B.V = { k: 'bien', K: { name: 'BÃI BIỂN', open: [[5, 20]], col: '#ffe08a', icon: '🏖️', len: 0 }, name: 'BÃI BIỂN VỊNH', x: 60, y: 9980, dx: 1, dy: 0, nx: 0, ny: 1, len: 800, reg: null, peds: [], live: false, inner: true };
  CL.V.push(B.V);
})();
function buildBeach() {
  const B = BEACH, rnd = mulberry32(6332), sand = mat(rgb01('#f0dca6'), 5), G0 = (x, y) => chunkAt(x, y).g, wood = rgb01('#8a6440'), dark = rgb01('#5a3f28'), white = rgb01('#f4f2ea'), steel = rgb01('#9aa2a8');
  for (let y = B.y0; y < B.y1; y += 80) for (let x = -20; x < 380; x += 80) { const c = shade(rgb01('#f0dca6'), 0.97 + rnd() * 0.05); G0(x + 40, y + 40).ground.flat(x, y, Math.min(396, x + 80), y + 80, 0.15, mat(c, 5)); }
  // umbrellas and loungers; the head end is raised, toward the land
  const cols = ['#e74c3c', '#f1c40f', '#3498db', '#ffffff', '#2ecc71'].map(rgb01);
  for (const L of B.loungers) {
    const g = G0(L.x, L.y).solid; for (const [a, b] of [[-7, -3], [-7, 3], [6, -3], [6, 3]]) g.box(L.x + a - 0.3, 0, L.y + b - 0.3, L.x + a + 0.3, 2.6, L.y + b + 0.3, wood);
    g.box(L.x - 9, 2.6, L.y - 3.4, L.x + 4, 3.3, L.y + 3.4, white); g.quad([L.x + 4, 3.3, L.y - 3.4], [L.x + 4, 3.3, L.y + 3.4], [L.x + 10, 8.6, L.y + 3.4], [L.x + 10, 8.6, L.y - 3.4], [-0.66, 0.75, 0], white); g.quad([L.x + 10, 8.6, L.y - 3.4], [L.x + 10, 8.6, L.y + 3.4], [L.x + 4, 2.6, L.y + 3.4], [L.x + 4, 2.6, L.y - 3.4], [0.66, -0.75, 0], wood);
    if (L.u) { g.cyl(L.x + 5, L.u, 0, 24, 0.5, 6, white); UMB.push({ x: L.x + 5, y: L.u, z: 20, s: 1, c: L.c, a: L.u }); g.box(L.x - 1, 0, L.u - 2, L.x + 3, 3.4, L.u + 2, wood); g.cyl(L.x + 1, L.u, 3.4, 5.4, 0.9, 8, rgb01('#6aa84f')); }
  }
  // the pier: planks, piles, rope rails, lamps at the end, boats moored by it
  const p = B.pier; for (let x = p.x0; x > p.x1; x -= 20) {
    const g = G0(x - 10, p.y).solid, h = q => p.h * clamp((p.x0 + 14 - q) / 38, 0, 1), y0 = h(x), y1 = h(x - 20);
    g.quad([x, y0, p.y - 9], [x - 20, y1, p.y - 9], [x - 20, y1, p.y + 9], [x, y0, p.y + 9], [0, 1, 0], wood); for (let q = 0; q < 4; q++) { const a = x - q * 5; g.box(a - 0.2, h(a), p.y - 9, a + 0.2, h(a) + 0.12, p.y + 9, dark); }
    for (const s of [-1, 1]) { g.cyl(x, p.y + s * 9, -26, y0 + 7, 0.9, 6, dark); g.box(x - 20, y1 + 5.6, p.y + s * 9 - 0.25, x, y1 + 6.1, p.y + s * 9 + 0.25, rgb01('#d8c59a')); }
    g.box(x - 20, y1 - 1.6, p.y - 9, x, y1 - 0.2, p.y + 9, dark);
  }
  for (const s of [-1, 1]) { const g = G0(p.x1, p.y + s * 9); g.solid.cyl(p.x1, p.y + s * 9, -26, 24, 0.7, 6, dark); g.nglow.ico(p.x1, 24.5, p.y + s * 9, 1.6, rgb01('#ffd98a'), 1); }
  const junk = (x, y, a, L) => { const g = G0(x, y).solid, c = Math.cos(a), s = Math.sin(a), hull = rgb01('#6b4a2e'), sail = rgb01('#b5452f'); g.rbox(x, y, a, L, L * 0.27, -10, -1, hull); g.rbox(x - c * L * 0.1, y - s * L * 0.1, a, L * 0.5, L * 0.2, -1, 8, rgb01('#c9a26a')); g.rbox(x - c * L * 0.1, y - s * L * 0.1, a, L * 0.54, L * 0.24, 8, 9, hull); for (const [o, h] of [[L * 0.3, 50], [-L * 0.12, 62]]) { const mx = x + c * o, mz = y + s * o; g.cyl(mx, mz, -1, h, 0.8, 5, hull); for (const f of [1, -1]) g.quad([mx - c * 2, 11, mz - s * 2], [mx - c * 2, h - 4, mz - s * 2], [mx - c * L * 0.34, h - 8, mz - s * L * 0.34], [mx - c * L * 0.3, 13, mz - s * L * 0.3], [-s * f, 0, c * f], sail); } };
  junk(-262, p.y + 34, 0.1, 78); junk(-200, p.y - 36, Math.PI, 66); junk(-420, 9760, 1.1, 80); junk(-520, 10080, 2.2, 74);
  // buoys marking how far out one may swim
  for (let y = B.y0 + 10; y < B.y1; y += 32) { const g = G0(-322, y).solid; g.ico(-322, -6.4, y, 2.2, rgb01(Math.round(y / 32) % 2 ? '#ff6a2a' : '#ffffff'), 1); }
  // the lifeguard's tower, the volleyball court, the sandcastle, the coconut stall, boards, a sign by the road
  { const [x, y] = B.tower, g = G0(x, y).solid; for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) g.box(x + a - 0.5, -2, y + b - 0.5, x + a + 0.5, 30, y + b + 0.5, wood); g.box(x - 6.5, 15, y - 6.5, x + 6.5, 16, y + 6.5, white); g.box(x + 5.8, 16, y - 6, x + 6.4, 21, y + 6, rgb01('#d63a2f')); g.cone(x, y, 30, 37, 11, 4, rgb01('#d63a2f')); for (let k = 0; k < 6; k++) g.box(x + 6, k * 2.6, y - 2, x + 7 - k * 0.1, k * 2.6 + 0.6, y + 2, wood); }
  { const [x, y] = B.court, g = G0(x, y).solid; for (const s of [-1, 1]) { g.cyl(x, y + s * 30, 0, 22, 0.6, 6, white); } for (let k = 0; k <= 5; k++) g.box(x - 0.12, 13 + k * 1.6, y - 30, x + 0.12, 13.25 + k * 1.6, y + 30, white); for (let k = 0; k <= 24; k++) g.box(x - 0.1, 13, y - 30 + k * 2.5, x + 0.1, 21, y - 29.8 + k * 2.5, steel); for (const r of [[-52, -31, 52, -30], [-52, 30, 52, 31], [-52, -31, -51, 31], [51, -31, 52, 31]]) g.box(x + r[0], 0.1, y + r[1], x + r[2], 0.4, y + r[3], rgb01('#2f6fd6')); }
  { const [x, y] = B.castle, g = G0(x, y).solid, c = rgb01('#d9bd80'); g.box(x - 5, 0, y - 5, x + 5, 2.4, y + 5, c); for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5], [0, 0]]) { g.cyl(x + a, y + b, 0, a ? 4.5 : 6.5, 1.7, 8, c); g.cone(x + a, y + b, a ? 4.5 : 6.5, a ? 6.6 : 9, 1.8, 8, c); } g.cyl(x + 9, y + 3, 0, 2, 1.2, 8, rgb01('#e74c3c')); }
  { const [x, y] = B.kem, CC = chunkAt(x, y), g = CC.g.solid; g.box(x - 7, 0, y - 11, x + 7, 9, y + 11, rgb01('#3fb0c9')); g.box(x - 8, 9, y - 12, x + 8, 9.8, y + 12, white); for (const [a, b] of [[-7, -11], [7, -11], [-7, 11], [7, 11]]) g.cyl(x + a, y + b, 9, 24, 0.5, 6, white); g.gable(x - 11, y - 15, x + 11, y + 15, 24, 7, rgb01('#c9a45a'), rgb01('#a8843e')); for (let k = 0; k < 7; k++) { g.ico(x - 4 + (k % 2) * 3, 11.4, y - 9 + k * 3, 1.7, rgb01('#5da04a'), 1); } signBoard(CC, 'DỪA TƯƠI · KEM', '#3fb0c9', 'shop', y - 14, y + 14, x - 8.6, 16, 0, 'W'); signBoard(CC, 'DỪA TƯƠI · KEM', '#3fb0c9', 'shop', y - 14, y + 14, x + 8.6, 16, 0, 'E'); }
  { const g = G0(100, 9912).solid; g.box(99, 5, 9900, 100, 6, 9926, wood); for (let k = 0; k < 5; k++) { const y = 9902 + k * 5; g.box(98, 0, y - 1.7, 98.8, 17, y + 1.7, cols[k]); } }
  { const y = 9960, CC = chunkAt(388, y), g = CC.g.solid; for (const s of [-1, 1]) g.box(387, 0, y + s * 24 - 1, 389, 30, y + s * 24 + 1, wood); g.box(386.6, 29, y - 27, 389.4, 31, y + 27, wood); signBoard(CC, 'BÃI BIỂN', '#45e0ff', 'shop', y - 22, y + 22, 389.6, 32, 0, 'E'); signBoard(CC, 'BÃI BIỂN', '#45e0ff', 'shop', y - 22, y + 22, 386.4, 32, 0, 'W'); }
  buildBeachBar();
  const bg = new Geo(); bg.ico(0, 0, 0, 1.9, rgb01('#f8f4e0'), 1); IM.bhBall = glInst(bg, 1);
  const ug = new Geo(); ug.cone(0, 0, 0, 7, 15, 10, [1, 1, 1]); ug.cone(0, 0, 3.7, 7.4, 7, 10, [0.94, 0.94, 0.92]); IM.bhUmb = glInst(ug, 60);
}
// the beach bar: a deck on the sand, a thatched counter whose stools look out over the bay, DJ, dance floor
function buildBeachBar() {
  const V = BEACH.bar, ch = chunkAt(V.x, V.y), s = ch.g.solid, gl = ch.g.glow, ng = ch.g.nglow, rnd = mulberry32(6333), B = (g, a, b, c, d, e, f, col, top) => clBox(g, V, a, b, c, d, e, f, col, top);
  const wood = rgb01('#a07a4e'), plank = rgb01('#7d5c38'), bam = rgb01('#c9a45a'), dark = rgb01('#5b4028'), cyan = rgb01('#45e0ff'), pink = rgb01('#ff4fd8'), bulb = ['#ffd98a', '#ff9f6b', '#8fe8ff', '#ffe07a'].map(rgb01), H = V.hw, L = V.len / 2;
  const cy = (g, u, w, y0, y1, r, c, n) => { const [x, z] = clPt(V, u, w); g.cyl(x, z, y0, y1, r, n || 6, c); }, ic = (g, u, y, w, r, c, sy) => { const [x, z] = clPt(V, u, w); g.ico(x, y, z, r, c, sy || 1); };
  B(s, -L, L, -H, H, 0, 0.7, wood); for (let u = -L + 6; u < L; u += 6) B(s, u - 0.15, u + 0.15, -H, H, 0.7, 0.74, plank);
  // the counter: bamboo front, thatch roof on four posts, low shelves so the bay shows behind it
  B(s, -50, -6, -36, -29, 0.7, 10.5, bam); for (let u = -49; u < -6; u += 2.2) B(s, u, u + 0.4, -29, -28.8, 0.7, 10.5, dark); B(s, -50.6, -5.4, -36.6, -28.2, 10.5, 11.3, dark); B(ng, -50, -6, -28.3, -28.1, 9.4, 9.9, cyan);
  B(s, -50, -6, -46.5, -43.5, 0.7, 8, bam); const bot = ['#e0a030', '#3faa55', '#d8e8f0', '#b5402a', '#f0d060'].map(rgb01); for (let u = -48.5; u < -7; u += 2.6) cy(gl, u, -45, 8, 10.6 + rnd() * 0.8, 0.5, bot[Math.floor(rnd() * 5)]);
  for (const u of [-51, -5]) for (const w of [-46, -30]) cy(s, u, w, 0, 26, 0.8, dark);
  for (let k = 0; k < 4; k++) { const e = 5 - k * 3.4; B(s, -51 - e, -5 + e, -46 - e, -30 + e, 25 + k * 2.6, 28 + k * 2.6, shade(rgb01('#c9a45a'), 1 - k * 0.05)); }
  clSignAt(ch, V, 'COCKTAIL', '#45e0ff', 'shop', -44, -12, -24.6, 19, 0, false);
  for (const u of CL_BAR_STOOLS) { cy(s, u, -24, 0.7, 7.6, 0.4, dark); cy(s, u, -24, 7.6, 8.4, 1.6, bam, 8); }
  // DJ stage under a sail, speakers, the floor of lights
  B(s, 22, 58, -48, -30, 0.7, 3.5, plank); B(s, 32, 48, -40, -36, 3.5, 10.5, bam); B(ng, 32, 48, -35.9, -35.7, 4.5, 9.5, pink);
  for (const u of [25.5, 54.5]) { B(s, u - 3, u + 3, -47, -40, 3.5, 17, rgb01('#1a1a20')); for (const y of [7, 13]) ic(ng, u, y, -39.9, 1.5, cyan); }
  for (const [u, w] of [[21, -49], [59, -49], [21, -29], [59, -29]]) cy(s, u, w, 0, w < -40 ? 32 : 25, 0.6, dark);
  { const a = clPt(V, 21, -49), b = clPt(V, 59, -49), c = clPt(V, 59, -29), d = clPt(V, 21, -29), m = rgb01('#f4ead2'); s.quad([a[0], 32, a[1]], [b[0], 32, b[1]], [c[0], 25, c[1]], [d[0], 25, d[1]], [0, 1, 0], m); s.quad([d[0], 24.9, d[1]], [c[0], 24.9, c[1]], [b[0], 31.9, b[1]], [a[0], 31.9, a[1]], [0, -1, 0], shade(m, 0.8)); }
  B(s, 18, 58, -26, 10, 0.7, 0.8, dark); const tile = ['#ff4fd8', '#45e0ff', '#ffd34d', '#7bd88f', '#ff8a4a'].map(rgb01); for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) B(ng, 18.4 + a * 8, 25.6 + a * 8, -25.6 + b * 9, -17.4 + b * 9, 0.8, 0.9, tile[(a * 2 + b * 3) % 5]);
  // high tables, each under a small thatch umbrella; tiki torches; an arch toward the road
  for (const [u, w] of CL_BAR_TABLES) { cy(s, u, w, 0.7, 24, 0.5, dark); cy(s, u, w, 10, 10.6, 2.8, bam, 10); { const [x, z] = clPt(V, u, w); UMB.push({ x, y: z, z: 20, s: 0.68, c: 5, a: u }); } cy(gl, u + 1.5, w, 10.6, 12.2, 0.4, cyan); cy(gl, u - 1.4, w + 0.8, 10.6, 12.2, 0.4, rgb01('#ff9f40')); }
  for (const [u, w] of [[-L, -H], [L, -H], [-L, H], [L, H], [-L, 0], [L, 0], [-22, H], [22, H]]) { cy(s, u, w, 0, 14, 0.5, dark); cy(s, u, w, 14, 16, 1.1, bam, 8); ic(ng, u, 17.6, w, 1.5, rgb01('#ff8a2a'), 1.5); }
  const string = (u0, w0, u1, w1) => { const n = Math.round(Math.hypot(u1 - u0, w1 - w0) / 6); for (let i = 0; i <= n; i++) { const f = i / n; ic(ng, u0 + (u1 - u0) * f, 27 - Math.sin(f * Math.PI) * 4, w0 + (w1 - w0) * f, 0.45, bulb[i % 4]); } };
  for (const u of [-L, 0, L]) cy(s, u, H - 1, 0, 28, 0.5, dark);
  string(-L, H - 1, -5, -30); string(0, H - 1, -51, -30); string(0, H - 1, 21, -29); string(L, H - 1, 59, -29); string(-L, H - 1, 0, H - 1); string(0, H - 1, L, H - 1);
  for (const u of [-13, 13]) cy(s, u, H, 0, 27, 1, bam, 8); B(s, -15, 15, H - 1, H + 1, 26, 28, bam); B(ng, -12, 12, H + 1, H + 1.2, 25.4, 25.9, cyan);
  clSignAt(ch, V, 'BAR BÃI BIỂN', '#45e0ff', 'shop', -16, 16, H + 1.4, 29, 0, false); clSignAt(ch, V, 'BAR BÃI BIỂN', '#45e0ff', 'shop', -16, 16, H - 1.4, 29, 0, true);
}
const BH_LOOK = ['#ff6a5a', '#ffd34d', '#45c8e0', '#7bd88f', '#ff9ad0', '#f4f2ea', '#5a7aff'];
function bhAdd(role, x, y, a, o) { const V = BEACH.V, p = hmAdd(V, role, x - V.x, -(y - V.y), a, 0, o); p.look = Object.assign({}, p.look, { shirt: pick(BH_LOOK), pants: pick(BH_LOOK), hat: Math.random() < 0.25 }); return p; }
function beachFill() {
  const B = BEACH, lo = LOWEND, W = Math.PI, seats = B.loungers.slice().sort(() => Math.random() - 0.5);
  for (let k = 0; k < (lo ? 5 : 14); k++) { const L = seats[k]; bhAdd('sun', L.x - 1, L.y, W, { sit: true, sy: CL_SY(3.3), fl: 3.4 }); }
  for (let k = 0; k < (lo ? 3 : 8); k++) bhAdd('swim', rr(-240, -130), rr(B.y0 + 60, B.y1 - 60), rr(0, TAU), { go: null });
  for (let k = 0; k < (lo ? 2 : 6); k++) bhAdd('stroll', rr(-60, -20), rr(B.y0 + 40, B.y1 - 40), 0, { go: null });
  const [cx, cy] = B.court; if (!lo) { [[-26, -13], [-26, 13], [26, -13], [26, 13]].forEach(([a, b], i) => bhAdd('ball', cx + a, cy + b, a < 0 ? 0 : W, { i, bx: cx + a, by: cy + b })); B.ball = { to: 0, t: 0, T: 1.2, x0: cx, y0: cy, x1: cx - 26, y1: cy - 13 }; }
  for (const [a, b] of [[-9, 0], [1, 10]]) bhAdd('kid', B.castle[0] + a, B.castle[1] + b, Math.atan2(-b, -a), {});
  bhAdd('guard', B.tower[0] - 12, B.tower[1] - 4, W, {}).look.shirt = '#d63a2f'; bhAdd('kem', B.kem[0] - 11, B.kem[1], W, {});
}
function beachJob(p, J, dt) {
  const B = BEACH, talk = (k, c) => { J.t = rr(5, 12); const r = Math.random(); p.act = r < 0.4 ? 'talk' : r < 0.55 ? 'wave' : r < 0.7 ? 'phone' : null; p.actT = J.t * 0.6; if (r < c) pedSay(p, k); };
  switch (J.role) {
    case 'sun': if (J.t <= 0) talk('bhSun', 0.3); break;
    case 'swim':
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 20, dt)) { J.go = null; J.t = rr(3, 9); p.act = Math.random() < 0.5 ? 'wave' : null; p.actT = 2; p.emo = 'happy'; p.emoT = 5; if (Math.random() < 0.3) pedSay(p, 'bhSwim'); } }
      else if (J.t <= 0) J.go = [clamp(p.x + rr(-70, 70), -290, -118), clamp(p.y + rr(-70, 70), B.y0 + 20, B.y1 - 20)];
      break;
    case 'stroll':
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 24, dt)) { J.go = null; talk('bhWalk', 0.35); p.a = Math.PI; } }
      else if (J.t <= 0) J.go = [rr(-70, -16), clamp(p.y + rr(-240, 240), B.y0 + 20, B.y1 - 20)];
      break;
    case 'ball': { const b = B.ball; if (!b) break; if (J.jt > 0) { J.jt -= dt; J.y = Math.max(0, Math.sin((0.45 - J.jt) / 0.45 * Math.PI) * 6); } else J.y = 0; p.a = Math.atan2(b.y - p.y, b.x - p.x) || p.a; break; }
    case 'kid': if (J.t <= 0) { J.t = rr(3, 8); p.act = 'talk'; p.actT = J.t * 0.8; if (Math.random() < 0.35) pedSay(p, 'bhKid'); } break;
    case 'guard': if (J.t <= 0) { J.t = rr(8, 16); p.act = Math.random() < 0.4 ? 'wave' : null; p.actT = 2; if (P.active && (P.ez || 0) < -8 && dist(P.x, P.y, p.x, p.y) < 420) pedSay(p, 'bhGuard', true); } break;
    case 'kem': if (J.t <= 0) { J.t = rr(6, 13); p.act = 'wave'; p.actT = 1.6; pedSay(p, 'bhKem', clNearPlayer(p, 80)); } break;
  }
}
// the volleyball: thrown from player to player over the net, each one jumps to meet it
function beachBall(dt) {
  const B = BEACH, b = B.ball; if (!b || !B.V.live) { B.ball = null; return; }
  const ps = B.V.peds.filter(p => p.job && p.job.role === 'ball'); if (ps.length < 2) { B.ball = null; return; }
  b.t += dt; const f = b.t / b.T; b.x = lerp(b.x0, b.x1, f); b.y = lerp(b.y0, b.y1, f); b.z = 17 + Math.sin(f * Math.PI) * 20;
  const r = ps.find(p => p.job.i === b.to); if (r && f > 0.72 && !(r.job.jt > 0)) r.job.jt = 0.45;
  if (f >= 1) { const side = b.to < 2 ? 2 : 0, q = ps.filter(p => p.job.i >= side && p.job.i < side + 2)[Math.floor(Math.random() * 2)] || ps.find(p => p.job.i !== b.to); if (r) { r.act = 'wave'; r.actT = 0.6; if (Math.random() < 0.16) pedSay(r, 'bhBall'); } B.hits = (B.hits || 0) + 1; b.x0 = b.x1; b.y0 = b.y1; b.x1 = q.job.bx; b.y1 = q.job.by; b.to = q.job.i; b.t = 0; b.T = rr(1.05, 1.5); }
}
function loungerNear() { let best = null, bd = 15 * 15; if (Math.abs(P.x - 30) > 60 || P.y < BEACH.y0 || P.y > BEACH.y1) return null; for (const L of BEACH.loungers) { const d = dist2(P.x, P.y, L.x, L.y); if (d < bd && !BEACH.V.peds.some(p => p.job && p.job.sit && dist2(p.x, p.y, L.x - 1, L.y) < 16)) { bd = d; best = L; } } return best; }
const kemNear = () => dist(P.x, P.y, BEACH.kem[0], BEACH.kem[1]) < 32;
function placeHint() {
  if (!P.active || P.car || P.downT > 0 || G.over || ZG.on || CLP.sit) return null;
  if (P.x > 420 || P.y < BEACH.y0) return null;
  if (kemNear()) return clKey() + 'MUA DỪA TƯƠI, KEM (HỒI MÁU)';
  return loungerNear() ? clKey() + 'NẰM GHẾ NGẮM VỊNH (HỒI MÁU DẦN)' : (P.ez || 0) < -10 ? 'ĐANG BƠI · ĐỪNG RA QUÁ HÀNG PHAO' : null;
}
function placeAction() {
  if (!P.active || P.car || P.downT > 0 || P.x > 420 || P.y < BEACH.y0) return false;
  if (kemNear()) { storyChoice('DỪA TƯƠI · KEM', 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Quả dừa tươi (' + fmtMoney(STORE_PRICE.bread) + ', hồi 20% máu)', 'Que kem (' + fmtMoney(STORE_PRICE.water) + ', hồi 8% máu)', 'Thôi'], i => { if (i === 0 && clPay(STORE_PRICE.bread)) clHeal(0.2); else if (i === 1 && clPay(STORE_PRICE.water)) clHeal(0.08); }); return true; }
  const L = loungerNear(); if (!L) return false;
  plSit({ k: 'bien', K: { open: [[0, 24]] }, peds: [], x: L.x, y: L.y }, L.x - 1, L.y, Math.PI, -1.6, 'ĐANG NẰM GHẾ BÃI BIỂN', { lounge: true }); return true;
}

/* ---------- 3. the market hall ---------- */
const MK = { r: null, V: null, x0: 0, y0: 0, stalls: [], blocks: [], inside: false, talks: [], done: 0, deals: 0, n: { haggle: 0, gossip: 0, meet: 0 }, YA: [], XA: [], eat: [], t: 0 };
const MK_ROWS = [['rau', 'rau', 'thit', 'ca'], ['qua', 'rau', 'ca', 'ga'], ['qua', 'hoa', 'thit', 'ga'], ['vai', 'gd', 'kho', 'kho'], ['vai', 'vai', 'gd', 'kho'], ['vai', 'gd', 'kho', 'hoa']];
(() => {
  const r = regions.find(r => r.type === 'market'); if (!r) return;
  const I = r.in; MK.r = r; MK.x0 = I.x0; MK.y0 = I.y0; MK.S = I.x1 - I.x0;
  const o = solids.find(o => !o.ob && o.x0 === I.x0 && o.y0 === I.y0 && o.x1 === I.x1 && o.y1 === I.y1); if (o) homeCarve(o, I);
  for (const b of buildings) if (b.kind === 'stall' && b.x0 >= I.x0 && b.x1 <= I.x1 && b.y0 >= I.y0 && b.y1 <= I.y1) b.open = true;
  // six rows of stalls standing back to back, a wide aisle down the middle and a square across it
  const rows = [12, 58, 104, 180, 226, 272], S = MK.S;
  rows.forEach((b, j) => [12, S / 2 + 18].forEach((a, i) => {
    const len = S / 2 - 30, B = { x0: I.x0 + a, y0: I.y0 + b, x1: I.x0 + a + len, y1: I.y0 + b + 24, j, i }; MK.blocks.push(B); addSolid(B.x0, B.y0, B.x1, B.y1, false);
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const w = len / 4, x = B.x0 + (k + 0.5) * w, cy = (B.y0 + B.y1) / 2; MK.stalls.push({ x, w, sd, type: MK_ROWS[j][i * 2 + (k > 1 ? 1 : 0)], vx: x, vy: cy + sd * 2.6, fx: x, fy: cy + sd * 18, lane: j * 2 + (sd > 0 ? 1 : 0), row: B, id: MK.stalls.length, p: null }); }
  }));
  // the aisles: one y for each side of each row, three ways across
  MK.YA = rows.flatMap(b => [I.y0 + b - 6, I.y0 + b + 30]); MK.XA = [I.x0 + 6, I.x0 + S / 2, I.x1 - 6];
  // two noodle stands in the square
  for (const u of [-90, 90]) { const x = I.x0 + S / 2 + u, y = I.y0 + S / 2; MK.eat.push({ x, y }); addSolid(x - 9, y - 4, x + 9, y + 4, false); }
  r.bulbs = [];
  for (const y of [70, 154, 238]) for (const x of [80, 228]) lights.push({ x: I.x0 + x, y: I.y0 + y, r: 120, warm: true });
  MK.V = { k: 'choin', K: CL_KINDS.cho, name: 'TRONG CHỢ', x: r.cx, y: r.cy, dx: 1, dy: 0, nx: 0, ny: 1, len: S, reg: r, peds: [], live: false, inner: true };
  CL.V.push(MK.V);
})();
function buildMarket() {
  if (!MK.r) return;
  const rnd = mulberry32(6441), I = MK.r.in, S = MK.S, ch0 = chunkAt(MK.r.cx, MK.r.cy), wood = rgb01('#8a6a48'), dark = rgb01('#4f3b28'), white = rgb01('#f0ece0'), steel = rgb01('#9aa2a8');
  const any = a => rgb01(a[Math.floor(rnd() * a.length)]);
  for (const B of MK.blocks) {
    const g = chunkAt((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2).g.solid, cy = (B.y0 + B.y1) / 2;
    g.box(B.x0, 0.25, B.y0, B.x1, 1, B.y1, rgb01('#a39a88'));
    for (let k = 0; k <= 4; k++) { const x = B.x0 + (B.x1 - B.x0) * k / 4; for (const s of [-1, 1]) g.box(x - 0.4, 0, cy + s * 8 - 0.4, x + 0.4, 23, cy + s * 8 + 0.4, dark); g.box(x - 0.3, 23, cy - 8, x + 0.3, 23.6, cy + 8, dark); }
  }
  for (const T of MK.stalls) {
    const B = T.row, cy = (B.y0 + B.y1) / 2, s = T.sd, g = chunkAt(T.x, cy).g.solid, a = T.x - T.w / 2 + 0.8, e = T.x + T.w / 2 - 0.8;
    const bx = (x0, x1, w0, w1, y0, y1, c, top) => g.box(x0, y0, Math.min(cy + s * w0, cy + s * w1), x1, y1, Math.max(cy + s * w0, cy + s * w1), c, top), cy2 = (x, w, y0, y1, r, c, n) => g.cyl(x, cy + s * w, y0, y1, r, n || 8, c), ic = (x, y, w, r, c, sy) => g.ico(x, y, cy + s * w, r, c, sy || 1);
    // the awning over the stall: patched canvas, a valance in front
    const c1 = any(['#c8452f', '#2f73c9', '#3c9a5f', '#e2a82f', '#8a5a9a', '#d8d2c0', '#4a8a9a']), hh = 23.6 + rnd() * 1.4;
    g.quad([a - 0.6, 27.5, cy], [e + 0.6, 27.5, cy], [e + 0.6, hh, cy + s * 9.5], [a - 0.6, hh, cy + s * 9.5], [0, 0.95, s * 0.3], c1); g.quad([a - 0.6, 27.4, cy], [e + 0.6, 27.4, cy], [e + 0.6, hh - 0.1, cy + s * 9.5], [a - 0.6, hh - 0.1, cy + s * 9.5], [0, -0.95, -s * 0.3], shade(c1, 0.7));
    for (let k = 0; k < 6; k++) bx(a + (e - a) * k / 6, a + (e - a) * (k + 1) / 6, 9.4, 9.6, hh - 1.8, hh, k % 2 ? white : c1);
    const ty = T.type;
    if (ty !== 'vai') { bx(a, e, 5, 11.6, 1, 5, ty === 'thit' || ty === 'ca' ? rgb01('#c9d3d6') : wood, ty === 'thit' ? white : shade(wood, 1.15)); }
    const W = e - a;
    if (ty === 'rau') for (let k = 0; k < 5; k++) { const x = a + (k + 0.5) * W / 5; cy2(x, 7, 5, 6.2, 2.3, rgb01('#b98a4e'), 9); const c = any(['#4caf50', '#3a8a3e', '#8bc34a', '#e53935', '#ff9800', '#7a3a8a']); for (let q = 0; q < 3; q++) ic(x - 1 + q, 6.9 + (q % 2) * 0.6, 7 + (q - 1) * 0.8, 1.15, c, 0.8); if (k % 2) bx(x - 2, x + 2, 9.6, 11.2, 5, 6.4, rgb01('#4f9a45')); }
    else if (ty === 'qua') for (let k = 0; k < 4; k++) { const x = a + (k + 0.5) * W / 4, c = any(['#ff8c1a', '#e53935', '#c0d030', '#ffd02e', '#7a2a5a', '#6aa84f']); bx(x - 3, x + 3, 5.4, 11, 5, 5.8, rgb01('#b98a4e')); for (let q = 0; q < 9; q++) ic(x - 1.9 + (q % 3) * 1.9, 6.6, 6.4 + Math.floor(q / 3) * 1.8, 0.98, shade(c, 0.92 + rnd() * 0.16)); for (let q = 0; q < 4; q++) ic(x - 0.95 + (q % 2) * 1.9, 8, 7.3 + Math.floor(q / 2) * 1.8, 0.98, c); }
    else if (ty === 'thit') { for (let k = 0; k < 5; k++) { const x = a + (k + 0.3) * W / 5; bx(x, x + 3.4, 6 + (k % 2), 8.6 + (k % 2), 5, 6.4, any(['#c8504a', '#d8706a', '#a83c38'])); bx(x + 0.3, x + 3.1, 6.2 + (k % 2), 8.4 + (k % 2), 6.4, 6.7, rgb01('#f0d0c4')); } bx(a, e, 4.4, 4.8, 18.4, 18.8, steel); for (let k = 0; k < 5; k++) { const x = a + 2 + k * W / 5; bx(x, x + 1.9, 4, 5.2, 12.5 + rnd() * 2, 18.4, any(['#b8443e', '#d07a6a', '#8f322e'])); } cy2(e - 3, 10, 5, 6, 1.8, wood, 10); }
    else if (ty === 'ca') { for (let k = 0; k < 3; k++) { const x = a + (k + 0.5) * W / 3; cy2(x, 8.3, 5, 6.6, 3.2, rgb01(k % 2 ? '#d63a2f' : '#3a7bd5'), 12); cy2(x, 8.3, 6.6, 6.7, 2.9, rgb01('#8fc4d8'), 12); for (let q = 0; q < 4; q++) bx(x - 1.8, x + 1.6, 6.9 + q * 0.9, 7.4 + q * 0.9, 6.7, 7.3, any(['#9aa8b0', '#6f7f88', '#c0a080'])); } }
    else if (ty === 'ga') for (let k = 0; k < 3; k++) { const x = a + (k + 0.5) * W / 3; for (let q = -3; q <= 3; q++) bx(x + q * 1.1 - 0.12, x + q * 1.1 + 0.12, 11, 11.25, 5, 10.5, wood); bx(x - 3.6, x + 3.6, 5.6, 11.3, 10.5, 10.9, wood); for (const q of [-1.6, 1.4]) { const c = any(['#c87830', '#f0ece0', '#5a3a24']); ic(x + q, 6.8, 8.2, 1.5, c, 0.85); ic(x + q + 0.6, 8.6, 9, 0.75, c); ic(x + q + 0.7, 9.4, 9.1, 0.35, rgb01('#e03030')); } }
    else if (ty === 'vai') { bx(a, e, 5, 11.4, 1, 4.6, dark); for (let k = 0; k < 7; k++) { const x = a + 0.4 + k * (W - 0.8) / 7; for (let q = 0; q < 3; q++) bx(x, x + W / 7 - 0.5, 5.6, 11, 4.6 + q * 1.1, 5.6 + q * 1.1, any(['#e74c3c', '#f1c40f', '#3498db', '#9b59b6', '#ecf0f1', '#1abc9c', '#e67e22', '#2c3e50'])); } bx(a, e, 4.3, 4.6, 20.4, 20.8, steel); for (let k = 0; k < 6; k++) { const x = a + 1 + k * W / 6, c = any(['#e05a7a', '#4a7ad0', '#f0d060', '#50a070', '#f4f0e8', '#303848']); bx(x, x + 3, 4.1, 4.8, 14, 20.2, c); bx(x - 0.8, x, 4.2, 4.7, 17.4, 20.2, c); bx(x + 3, x + 3.8, 4.2, 4.7, 17.4, 20.2, c); } }
    else if (ty === 'kho') { for (let k = 0; k < 5; k++) { const x = a + (k + 0.5) * W / 5, c = any(['#f4ecd8', '#c0392b', '#8a5a2a', '#e0b050', '#4a3a2a', '#b06030']); cy2(x, 7.6, 5, 8, 2.2, rgb01('#d8c8a0'), 9); g.cone(x, cy + s * 7.6, 8, 9.8, 2, 9, c); } for (let k = 0; k < 6; k++) cy2(a + 1.6 + k * (W - 3) / 5, 11, 5, 7.2, 0.8, any(['#e0a030', '#b04030', '#d8d0b0']), 7); }
    else if (ty === 'gd') { for (let k = 0; k < 4; k++) { const x = a + (k + 0.5) * W / 4; if (k % 2) for (let q = 0; q < 4; q++) g.cone(x, cy + s * 8, 5 + q * 0.8, 8.4 + q * 0.8, 3, 12, rgb01('#e8d6a4')); else for (let q = 0; q < 4; q++) cy2(x, 8, 5 + q * 1.3, 6.1 + q * 1.3, 2.8 - q * 0.3, any(['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#ff7ab0']), 11); } for (let k = 0; k < 4; k++) { const x = a + 2 + k * 2.2; cy2(x, 4.6, 6, 19, 0.25, wood, 5); bx(x - 1, x + 1, 4.2, 5, 5, 8, rgb01('#d8b060')); } }
    else if (ty === 'hoa') for (let k = 0; k < 6; k++) { const x = a + (k + 0.5) * W / 6, c = any(['#ff5a7a', '#ffd34d', '#ffffff', '#c060d0', '#ff8040']); cy2(x, 8, 5, 8, 1.4, rgb01('#5a8a9a'), 8); for (let q = 0; q < 5; q++) ic(x - 1.2 + (q % 3) * 1.2, 9.6 + (q % 2) * 0.9, 7.2 + (q % 2) * 1.5, 0.85, q < 4 ? c : rgb01('#3c8a4a')); }
    // crates, baskets on the ground at the foot of some stalls; a set of scales, a hanging lamp
    if (rnd() < 0.55) { const x = a + 2 + rnd() * (W - 6); cy2(x, 14, 0.3, 2.4, 2.1, rgb01('#b98a4e'), 9); ic(x, 2.8, 14, 1.7, any(['#6aa84f', '#e67e22', '#c0392b', '#d8c050']), 0.6); }
    if (rnd() < 0.5) { cy2(e - 1.4, 5.8, 5, 7.4, 0.7, rgb01('#3a7bd5'), 8); bx(e - 2.6, e - 0.2, 4.8, 6.8, 7.4, 7.7, steel); }
    if (T.id % 2) chunkAt(T.x, cy).g.nglow.ico(T.x, 20.5, cy + s * 7, 0.8, rgb01('#ffe2a0'), 1);
  }
  // the noodle stands: a pot, bowls, low stools
  const g = ch0.g.solid;
  for (const E of MK.eat) {
    g.box(E.x - 9, 0, E.y - 4, E.x + 9, 5.6, E.y + 4, rgb01('#b8c0c4')); g.box(E.x - 9.5, 5.6, E.y - 4.5, E.x + 9.5, 6.2, E.y + 4.5, wood); g.cyl(E.x - 5, E.y, 6.2, 10.4, 2.4, 12, steel); for (let k = 0; k < 4; k++) g.cyl(E.x - 0.6 + k * 2.6, E.y + (k % 2 ? 1.6 : -1.6), 6.2, 7.3, 1, 9, white);
    for (const u of [-6, 0, 6]) { g.box(E.x + u - 1.4, 0, E.y + 8, E.x + u + 1.4, 2.7, E.y + 10.8, any(['#d63a2f', '#2f6fd6'])); } g.cyl(E.x, E.y - 3, 0, 25, 0.4, 6, steel); UMB.push({ x: E.x, y: E.y - 1, z: 21, s: 0.93, c: E.x < MK.r.cx ? 0 : 2, a: 0 });
  }
  // the hall's columns, a gate with a sign on each side
  for (const x of [6, 146, 162, S - 6]) for (const y of [6, 47, 93, 139, 169, 215, 261, S - 6]) if (!(x > 100 && x < 200 && (y < 20 || y > S - 20))) g.box(I.x0 + x - 0.9, 0, I.y0 + y - 0.9, I.x0 + x + 0.9, 38, I.y0 + y + 0.9, rgb01('#6a7a72'));
  for (const V of CL.V) if (V.k === 'cho' && V.reg === MK.r) { const ch = chunkAt(V.x, V.y), r = rgb01('#a83c2a'); for (const u of [-15, 15]) clBox(ch.g.solid, V, u - 1.2, u + 1.2, -14.2, -11.8, 0, 28, r); clBox(ch.g.solid, V, -18, 18, -14.4, -11.6, 27, 29, r); clSignAt(ch, V, 'CHỢ', '#ffcf5a', 'shop', -16, 16, -11.4, 30, 0, false); clSignAt(ch, V, 'CHỢ', '#ffcf5a', 'shop', -16, 16, -14.6, 30, 0, true); }
  // the roof: three long tiled gables on trusses, hidden while the player is inside
  const R = new Geo(), tile = rgb01('#a5533a'), under = rgb01('#5e4a3a'), h = S / 2, wd = (S + 8) / 3;
  for (let k = 0; k < 3; k++) { const y0 = -h - 4 + k * wd, y1 = y0 + wd, m = (y0 + y1) / 2, X = h + 5, st = 12; for (let q = 0; q < st; q++) { const a = -X + q * 2 * X / st, b = a + 2 * X / st, c = shade(tile, 0.93 + ((q + k) % 2) * 0.1); R.quad([a, 38, y0], [b, 38, y0], [b, 58, m], [a, 58, m], [0, 0.93, -0.36], c); R.quad([a, 58, m], [b, 58, m], [b, 38, y1], [a, 38, y1], [0, 0.93, 0.36], c); } R.quad([-X, 37.6, y0], [X, 37.6, y0], [X, 57.6, m], [-X, 57.6, m], [0, -0.93, 0.36], under); R.quad([-X, 57.6, m], [X, 57.6, m], [X, 37.6, y1], [-X, 37.6, y1], [0, -0.93, -0.36], under); for (const s of [-1, 1]) for (const n of [-1, 1]) R.tri([s * (X - 2), 38, y0], [s * (X - 2), 58, m], [s * (X - 2), 38, y1], rgb01('#e2c890'), [n, 0, 0]); R.box(-X, 57.4, m - 1, X, 59.4, m + 1, rgb01('#7d3a28')); }
  IM.mkRoof = glInst(R, 1);
  const bg = new Geo(); bg.box(-1.2, -3.2, -1, 1.2, 0, 1, [1, 1, 1]); bg.box(-0.15, 0, -0.9, 0.15, 1.6, 0.9, [0.9, 0.9, 0.9]); IM.mkBag = glInst(bg, 40);
  const cg = new Geo(); cg.box(-7, 4, -4, 7, 5, 4, wood); for (const s of [-1, 1]) { cg.box(-2, 0.2, s * 4.3 - 0.4, 2, 4.4, s * 4.3 + 0.4, dark); cg.box(-15, 6, s * 3 - 0.3, -6, 6.7, s * 3 + 0.3, dark); } for (const [a, b, c, e] of [[-4, -2, 5, '#c98a4e'], [3, -2, 5, '#6aa84f'], [-4, 2, 5, '#d8b060'], [3, 2, 5, '#c0503a'], [0, 0, 9, '#c98a4e']]) cg.box(a - 2.8, c, b - 1.8, a + 2.8, c + 4, b + 1.8, rgb01(e)); IM.mkCart = glInst(cg, 4);
}
// the way from one place to another along the aisles: out to the nearest crossing, over, in
function mkPath(x, y, tx, ty) {
  const near = (L, v) => L.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a), y0 = near(MK.YA, y), y1 = near(MK.YA, ty), j = rr(-2.5, 2.5), path = [[x, y0 + j]];
  if (Math.abs(y0 - y1) > 1) { let xc = MK.XA[1], bd = 1e9; for (const q of MK.XA) { const d = Math.abs(q - x) + Math.abs(q - tx); if (d < bd) { bd = d; xc = q; } } xc += rr(-3, 3); path.push([xc, y0 + j], [xc, y1 + j]); }
  path.push([tx, y1 + j], [tx, ty]); return path;
}
const mkBusy = p => p.job && p.job.talk;
function mkTalk(a, b, L, kind) { const T = { a, b, L, i: 0, t: 0, kind }; a.job.talk = b.job.talk = T; MK.talks.push(T); MK.n[kind]++; }
function mkTalkEnd(T, ok) {
  for (const p of [T.a, T.b]) if (p.job && p.job.talk === T) { p.job.talk = null; p.job.t = rr(2, 6); p.act = null; }
  if (!ok) return; MK.done++;
  const bad = MK_BAD.has(T.L[T.L.length - 1]);
  if (T.kind === 'haggle' && T.a.job) { T.a.emo = bad ? 'angry' : 'happy'; T.a.emoT = 6; if (bad) { T.b.emo = 'angry'; T.b.emoT = 5; } else { T.a.job.bag = pick(['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#ff7ab0']); MK.deals++; } }
}
function mkTalks(dt) {
  for (let k = MK.talks.length - 1; k >= 0; k--) {
    const T = MK.talks[k], ok = [T.a, T.b].every(p => p.state === 'job' && p.job && p.job.talk === T);
    if (!ok) { MK.talks.splice(k, 1); mkTalkEnd(T, false); continue; }
    T.a.a = Math.atan2(T.b.y - T.a.y, T.b.x - T.a.x); T.b.a = T.a.a + Math.PI;
    if ((T.t -= dt) > 0) continue;
    if (T.i >= T.L.length) { MK.talks.splice(k, 1); mkTalkEnd(T, true); continue; }
    const s = T.i % 2 ? T.b : T.a, o = T.i % 2 ? T.a : T.b, l = T.L[T.i++]; T.t = 1.5 + l.length * 0.055;
    pedSay(s, l, true); s.sayT = T.t; s.act = 'talk'; s.actT = T.t; o.act = T.i > 1 && Math.random() < 0.2 ? 'wave' : null; o.actT = 1; s.emo = T.kind === 'gossip' && /!$/.test(l) ? 'surprised' : 'happy'; s.emoT = T.t;
  }
}
function mkAdd(role, x, y, a, o) { return clAdd(MK.V, role, x - MK.V.x, y - MK.V.y, a, o); }
function mkJob(p, J, dt) {
  if (J.talk) { J.mv = false; return; }
  switch (J.role) {
    case 'mv': if (J.t <= 0) { J.t = rr(5, 12); p.a = J.a; p.act = Math.random() < 0.4 ? 'wave' : null; p.actT = 1.6; if (Math.random() < 0.35 || clNearPlayer(p, 40)) { const own = { rau: 0, ca: 2, qua: 3, thit: 5 }[J.stall.type], all = PSAY.clVendor; pedSay(p, all[own !== undefined && Math.random() < 0.6 ? own : Math.random() < 0.5 ? 1 : 4], true); } } break;   // cries what the stall sells
    case 'ms': {
      if (J.side > 0) { J.side -= dt; J.mv = false; break; }
      if (J.path) {
        const q = J.path[0]; if (clMoveTo(p, J, q[0], q[1], J.sp, dt)) { J.path.shift(); if (!J.path.length) { J.path = null; J.t = rr(2, 5); J.mv = false; if (J.bye) { J.gone = true; break; } const S = J.stall; p.a = Math.atan2(S.vy - p.y, 0); if (S.p && S.p.job && !mkBusy(S.p) && Math.random() < 0.85) mkTalk(p, S.p, pick(MK_HAGGLE[S.type]), 'haggle'); } }
        break;
      }
      if (J.t <= 0) { const near = MK.stalls.filter(S => dist2(S.fx, S.fy, p.x, p.y) < 130 * 130 && S !== J.stall), S = J.stall = pick(near.length ? near : MK.stalls); J.path = mkPath(p.x, p.y, S.fx + rr(-6, 6), S.fy); }
      break;
    }
    case 'porter': {
      if (!J.path) { const x = pick(MK.XA), y = pick([MK.YA[2], MK.YA[4], MK.YA[7], MK.YA[9]]); J.path = mkPath(p.x, p.y, x, y); }
      const q = J.path[0]; if (clMoveTo(p, J, q[0], q[1], 27, dt)) { J.path.shift(); if (!J.path.length) J.path = null; }
      // people in the way step aside
      if (J.t <= 0) { J.t = 0.4; const fx = Math.cos(p.a), fy = Math.sin(p.a); for (const o of MK.V.peds) if (o !== p && o.job && o.job.role === 'ms' && !o.job.talk && !(o.job.side > 0)) { const dx = o.x - p.x, dy = o.y - p.y, f = dx * fx + dy * fy, l = -dx * fy + dy * fx; if (f > 0 && f < 30 && Math.abs(l) < 7) { o.job.side = 1.6; o.x += -fy * 5 * (l < 0 ? -1 : 1) * 0.8; o.y += fx * 5 * (l < 0 ? -1 : 1) * 0.8; o.a = Math.atan2(p.y - o.y, p.x - o.x); pedSay(p, 'mkPorter'); if (Math.random() < 0.5) pedSay(o, 'mkSide'); MK.side = (MK.side || 0) + 1; } } }
      break;
    }
    case 'mcook': if (J.t <= 0) { J.t = rr(5, 11); p.act = 'talk'; p.actT = 2; if (Math.random() < 0.5) pedSay(p, 'mkCook'); } break;
    case 'meat': if (J.t <= 0) { J.t = rr(4, 9); p.act = Math.random() < 0.5 ? 'talk' : null; p.actT = J.t * 0.6; if (Math.random() < 0.3) pedSay(p, 'mkEat'); } break;
  }
}
// the hall fills up round the camera: a vendor at every stall nearby, shoppers, porters, people eating
function mkFill() {
  const V = MK.V, lo = LOWEND, R = lo ? 105 : 140, cx = P.active ? P.x : cam.x, cy = P.active ? P.y : cam.y, rm = p => { const i = V.peds.indexOf(p); if (i >= 0) V.peds.splice(i, 1); const j = peds.indexOf(p); if (j >= 0) peds.splice(j, 1); };
  for (const S of MK.stalls) {
    if (S.p && (S.p.state !== 'job' || !S.p.job || V.peds.indexOf(S.p) < 0)) S.p = null;
    const d = dist(S.x, S.vy, cx, cy); if (S.p && d > R + 40 && !S.p.job.talk) { rm(S.p); S.p = null; }
    else if (!S.p && d < R && (V.coolT || 0) <= 0 && V.peds.length < (lo ? 26 : 54) && S.id % 7 !== 3) { S.p = mkAdd('mv', S.vx + rr(-3, 3), S.vy, Math.atan2(S.sd, 0), { stall: S }); S.p.look.hat = Math.random() < 0.6; }
  }
  if ((V.coolT || 0) > 0) return;
  for (const p of V.peds.slice()) if (p.job && p.job.gone) rm(p);
  const ns = V.peds.filter(p => p.job && p.job.role === 'ms').length, want = lo ? 7 : 15;
  if (ns < want) for (let k = 0; k < (V.full ? 1 : want); k++) { const x = V.full ? pick(MK.XA) : pick(MK.stalls).fx, y = V.full ? pick([MK.y0 + 6, MK.y0 + MK.S - 6]) : pick(MK.YA); mkAdd('ms', x, y, 0, { sp: rr(20, 30), path: null, t: rr(0, 3), stall: null }); }
  V.full = true;
  if (!V.peds.some(p => p.job && p.job.role === 'porter')) for (let k = 0; k < (lo ? 1 : 2); k++) mkAdd('porter', MK.XA[k * 2], MK.YA[5], 0, { path: null });
  if (!V.peds.some(p => p.job && p.job.role === 'mcook')) for (const E of MK.eat) { mkAdd('mcook', E.x - 3, E.y - 7, Math.PI / 2, {}); for (const u of [-6, 0, 6]) if (Math.random() < 0.7) mkAdd('meat', E.x + u, E.y + 9.4, -Math.PI / 2, { sit: true }); }
  // neighbours gossip over their goods, shoppers who meet stop for a chat
  if (MK.talks.length < (lo ? 3 : 7)) {
    if (Math.random() < 0.3) { const a = pick(MK.stalls), b = MK.stalls.find(S => S.row === a.row && S !== a && S.p && Math.abs(S.x - a.x) < 40); if (a.p && b && !mkBusy(a.p) && !mkBusy(b.p)) mkTalk(a.p, b.p, pick(MK_GOSSIP), 'gossip'); }
    const sh = V.peds.filter(p => p.job && p.job.role === 'ms' && !p.job.talk && p.job.path && !(p.job.met > G.t)); for (let i = 0; i < sh.length; i++) for (let j = i + 1; j < sh.length; j++) if (!mkBusy(sh[i]) && !mkBusy(sh[j]) && dist2(sh[i].x, sh[i].y, sh[j].x, sh[j].y) < 200) { sh[i].job.met = sh[j].job.met = G.t + 40; if (Math.random() < 0.4) mkTalk(sh[i], sh[j], pick(MK_MEET), 'meet'); }
  }
}

/* ---------- every frame ---------- */
function placesTick(dt) {
  const M = MK.V, B = BEACH.V;
  MK.inside = !!M && P.active && !P.car && !G.over && P.x > MK.x0 && P.x < MK.x0 + MK.S && P.y > MK.y0 && P.y < MK.y0 + MK.S;
  if (M) { if (M.live) mkTalks(dt); else if (MK.talks.length) MK.talks.length = 0; }
  if (B.live) beachBall(dt);
  if (CLP.sit && CLP.sit.lounge && P.hp < PLAYER_HP) P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * 0.012 * dt);
  if ((P.ez || 0) < -10 && !P.car && P.active) { if (!BEACH.in) { BEACH.in = true; BEACH.swims++; toast('Xuống biển tắm!'); } if (Math.hypot(P.vx, P.vy) > 6 && Math.random() < dt * 5) addPart('dust', P.x + rr(-3, 3), P.y + rr(-3, 3), rr(-9, 9), rr(-9, 9), 0.5, 2.5); } else if ((P.ez || 0) > -4) BEACH.in = false;
  beachWaves();
  if ((MK.t -= dt) > 0) return;
  MK.t = 0.5;
  for (const V of [M, B]) if (V) { if (V.coolT > 0) V.coolT -= 0.5; if (!V.live) V.full = false; }
  if (M && M.live) mkFill();
  if (B.live && !B.full && !(B.coolT > 0)) { B.full = true; beachFill(); }
}
// the surf: soft noise swelling and falling near this shore
function beachWaves() {
  const c = AU.ctx; if (!c || !AU.sfx || !AU.noise) return;
  const d = Math.max(0, cam.x + 60, BEACH.y0 - cam.y, cam.y - BEACH.y1), near = cam.y > 9000 && cam.x < 700 && d < 520;
  if (!BEACH.waves) { if (!near) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 620; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(AU.sfx); s.start(); BEACH.waves = { g, f }; }
  const w = 0.55 + 0.45 * Math.sin(G.t * 0.75) * Math.sin(G.t * 0.31 + 1); BEACH.waves.g.gain.setTargetAtTime(near ? 0.13 * w * (1 - d / 520) * (P.car ? 0.5 : 1) : 0, c.currentTime, 0.4); BEACH.waves.f.frequency.setTargetAtTime(400 + 500 * w, c.currentTime, 0.4);
}
function drawPlaces3() {
  drawTau(); drawLeHoi(); drawHangDong(); drawChoNoi(); drawBauTroi(); drawChuyenMa(); drawQuanDoi(); drawCanCu3(); drawBietThu(); drawNhapNgu();
  if (IM.bhUmb) drawUmbrellas();
  if (MK.V && inView(MK.r.cx, MK.r.cy, 230)) {
    if (!MK.inside) instPush(IM.mkRoof, MK.r.cx, 0, MK.r.cy, 0, 0, 0, 1, 1, 1, 1, 0);
    for (const p of MK.V.peds) { const J = p.job; if (!J || !inView(p.x, p.y, 20)) continue; const c = Math.cos(p.a), s = Math.sin(p.a); if (J.bag) { const k = J.bc && J.bc0 === J.bag ? J.bc : (J.bc0 = J.bag, J.bc = rgb01(J.bag)); instPush(IM.mkBag, p.x - s * 4.6, 5.6, p.y + c * 4.6, p.a, 0, 0, 1, k[0], k[1], k[2], 0); } else if (J.role === 'porter') instPush(IM.mkCart, p.x + c * 16, 0, p.y + s * 16, p.a, 0, 0, 1, 1, 1, 1, 0); }
  }
  const b = BEACH.ball; if (b && b.x && BEACH.V.live) instPush(IM.bhBall, b.x, b.z, b.y, G.t * 5, 0, 0, 1, 1, 1, 1, 0);
}
function buildPlaces() { buildSalon(); buildBeach(); buildMarket(); boatInit(); buildDocks(); honInit(); tagInit(); }
