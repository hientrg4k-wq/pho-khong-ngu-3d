'use strict';
/* =====================================================================
   Nhà mở cửa (người dùng yêu cầu: mở một số căn nhà, đi vào trong được, làm ngay trên bản đồ chính).
   Vài nhà ống trong phố (chọn bằng mulberry32 riêng, không đụng srand) được khoét khỏi khối va chạm
   của khu phố, dựng lại thành tầng trệt có tường mỏng, cửa ra vào, phòng khách (sofa, bàn nước, TV,
   bàn thờ), vách ngăn, bếp, bàn ăn, cầu thang. Tầng trên và mái là mesh động (IM): người chơi bước
   vào thì ẩn đi, camera nhìn từ trên xuống. Mỗi nhà là một chỗ của 6zj-citylife.js (k 'home') nên có
   người nhà ngồi xem TV, nấu cơm (peds 'job'); G ở trong nhà: xin nước, xem TV, ngủ một giấc.
   ===================================================================== */
CL_KINDS.home = { name: 'NHÀ MỞ CỬA', open: [[0, 24]], col: '#9be7a0', icon: '🏠', len: 0 };
CL_KINDS.kinh = { name: 'CÀ PHÊ KÍNH', open: [[7, 23]], col: '#e8b070', icon: '☕', len: 0 };
const HOMES = { list: [], inside: null, enters: 0, sleeps: 0, skip: 0 };
const HOME_H = 30, HOME_T = 1.2;
const KC_Y1 = 30, KC_Y2 = 58, KC_TER = 16;   // the big café: upper floor, roof, depth of the terrace   // the ground floor's height, wall thickness
const HOME_FAM = ['NHÀ BÁC TƯ', 'NHÀ CÔ HẠNH', 'NHÀ ÔNG KHANG', 'NHÀ CHỊ LAN', 'NHÀ ANH BÌNH', 'NHÀ BÀ SÁU', 'NHÀ CHÚ PHONG', 'NHÀ CÔ NGA'];
const HOME_TV = ['Thời sự', 'Phim truyền hình', 'Bóng đá', 'Ca nhạc', 'Dự báo thời tiết', 'Phim hoạt hình', 'Gameshow'];
Object.assign(PSAY, {
  hmHi: ['Ai đấy? À, vào chơi đi!', 'Vào đi cháu, cởi dép ra!', 'Ngồi chơi uống nước đã!', 'Khách đến nhà à? Mời vào!'],
  hmTv: ['Phim hay quá!', 'Chuyển kênh đi!', 'Ơ, lại quảng cáo!', 'Mai trời mưa đấy.', 'Đội nhà đá chán thế!'],
  hmCook: ['Sắp có cơm rồi!', 'Ai đi chợ mua hộ bó rau?', 'Nồi canh sôi rồi!', 'Rửa tay đi rồi ăn!'],
  hmWater: ['Uống đi cháu!', 'Nước chè đây, uống cho mát.', 'Uống thêm cốc nữa không?'],
  hmOut: ['Ra ngoài! Tôi gọi công an bây giờ!', 'Đi ra ngay!', 'Cứu! Có kẻ xấu vào nhà!'],
  kcHi: ['Mời anh vào! Uống gì ạ?', 'Tầng hai có ban công mát lắm anh!', 'Hôm nay có cà phê muối nhé!', 'Anh ngồi đâu cũng được ạ!'],
  kcBar: ['Một nâu đá, một bạc xỉu!', 'Bàn số ba xong rồi!', 'Hết sữa tươi rồi!', 'Ai gọi cà phê muối?'],
  kcServe: ['Đồ uống của anh chị đây ạ!', 'Chúc anh chị ngon miệng!', 'Mật khẩu wifi dán trên bàn ạ!'],
  hmBye: ['Lần sau lại sang chơi nhé!', 'Đi cẩn thận nhé!'],
});
// a point in a house: u along the front, d deep into the house (0 = the front wall's outer face)
const hmPt = (H, u, d) => clPt(H, u, -d);
const hmBox = (g, H, u0, u1, d0, d1, y0, y1, col, top) => clBox(g, H, u0, u1, -d1, -d0, y0, y1, col, top);
function hmRect(H, u0, u1, d0, d1) { const [ax, ay] = hmPt(H, u0, d0), [bx, by] = hmPt(H, u1, d1); return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)]; }
// where things are, from the house's size
function homeLay(H) {
  const hw = H.len / 2, t = HOME_T, D = H.D, part = Math.round(D * 0.55);
  return {
    hw, t, D, part,
    door: 8,                                        // the front door: u -8..8 (wide enough to walk through)
    pdoor: [hw - t - 13, hw - t - 1],               // the doorway in the partition
    sofa: { u0: -hw + t, u1: -hw + t + 7, d0: 12, d1: 28 },
    table: { u0: -hw + t + 11, u1: -hw + t + 17, d0: 15, d1: 25 },
    tv: { u0: hw - t - 4, u1: hw - t, d0: 13, d1: 27 },
    stairs: { u0: -hw + t, u1: -hw + t + 7, d0: part + 3, n: 10, step: Math.min(2.2, (D - t - part - 4) / 10) },
    counter: { u0: -hw + t + 9, u1: hw - t - 8, d0: D - t - 6, d1: D - t },
    fridge: { u0: hw - t - 7, u1: hw - t, d0: D - t - 7, d1: D - t },
    dine: { u: hw * 0.25, d: part + (D - part) / 2 - 1.5 },
  };
}

/* ---------- placement: which houses open, cut out of the block's solid ---------- */
function homeCarve(o, b) {
  solids.splice(solids.indexOf(o), 1);
  for (let gy = gIdx(o.y0); gy <= gIdx(o.y1); gy++) for (let gx = gIdx(o.x0); gx <= gIdx(o.x1); gx++) { const L = sgrid[gx + gy * SGN], k = L.indexOf(o); if (k >= 0) L.splice(k, 1); }
  const add = (x0, y0, x1, y1) => { if (x1 - x0 > 0.5 && y1 - y0 > 0.5) addSolid(x0, y0, x1, y1, o.sight); };
  add(o.x0, o.y0, b.x0, o.y1); add(b.x1, o.y0, o.x1, o.y1); add(b.x0, o.y0, b.x1, b.y0); add(b.x0, b.y1, b.x1, o.y1);
}
const homeFN = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
function homeKeep() { const keep = []; for (const H of GANG_HQ) keep.push(H); for (const S of SHOPS) keep.push(S); for (const c of CONTACTS) keep.push(c); for (const B of BIZ) keep.push(B); for (const z of paintZones) keep.push(z); return keep; }
// the big café (người dùng yêu cầu: quán cà phê kính như ảnh, to, nhiều tầng, lên được ban công): two or
// three town houses side by side on one front are joined into one lot
(() => {
  const rnd = mulberry32(6127), keep = homeKeep();
  const cand = buildings.filter(b => b.kind === 'house' && homeFN[b.front] && b.x0 > 600 && b.x1 < SPAN - 600 && b.y0 > 600 && b.y1 < SPAN - 600);
  for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const q = cand[k]; cand[k] = cand[j]; cand[j] = q; }
  for (const b of cand) {
    const [fx, fy] = homeFN[b.front], line = fx ? (fx < 0 ? b.x0 : b.x1) : (fy < 0 ? b.y0 : b.y1);
    const o = solids.find(q => !q.ob && q.x0 <= b.x0 + 0.01 && q.x1 >= b.x1 - 0.01 && q.y0 <= b.y0 + 0.01 && q.y1 >= b.y1 - 0.01); if (!o) continue;
    // neighbours on the same front line, inside the same block solid, grown one at a time along the front
    const same = buildings.filter(c => c.kind === 'house' && c.front === b.front && Math.abs((fx ? (fx < 0 ? c.x0 : c.x1) : (fy < 0 ? c.y0 : c.y1)) - line) < 0.6 && c.x0 >= o.x0 - 0.01 && c.x1 <= o.x1 + 0.01 && c.y0 >= o.y0 - 0.01 && c.y1 <= o.y1 + 0.01);
    let bs = [b], r = { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
    const W = () => fx ? r.y1 - r.y0 : r.x1 - r.x0;
    for (let grow = true; grow && W() < 80;) {
      grow = false;
      for (const c of same) {
        if (bs.includes(c)) continue;
        const touch = fx ? (Math.abs(c.y0 - r.y1) < 0.6 || Math.abs(c.y1 - r.y0) < 0.6) : (Math.abs(c.x0 - r.x1) < 0.6 || Math.abs(c.x1 - r.x0) < 0.6);
        if (!touch) continue;
        bs.push(c); r = { x0: Math.min(r.x0, c.x0), y0: Math.min(r.y0, c.y0), x1: Math.max(r.x1, c.x1), y1: Math.max(r.y1, c.y1) }; grow = true; break;
      }
    }
    const D = fx ? r.x1 - r.x0 : r.y1 - r.y0;
    if (W() < 70 || W() > 120 || D < 64 || D > 110) continue;
    // the joined box may not cut into any other building
    if (buildings.some(c => !bs.includes(c) && c.x0 < r.x1 - 0.3 && c.x1 > r.x0 + 0.3 && c.y0 < r.y1 - 0.3 && c.y1 > r.y0 + 0.3)) continue;
    const Fx = fx < 0 ? r.x0 : fx > 0 ? r.x1 : (r.x0 + r.x1) / 2, Fy = fy < 0 ? r.y0 : fy > 0 ? r.y1 : (r.y0 + r.y1) / 2;
    if (solidAt(Fx + fx * 6, Fy + fy * 6) || onRoadway(Fx + fx * 6, Fy + fy * 6) || circAt(Fx + fx * 6, Fy + fy * 6, 4)) continue;
    if (keep.some(q => dist(q.x, q.y, Fx, Fy) < 260) || GANG_HQ.some(q => dist(q.x, q.y, Fx, Fy) < 1000) || CL.V.some(V => dist(V.x, V.y, Fx, Fy) < (V.len || 0) / 2 + 120)) continue;
    homeCarve(o, r);
    for (const c of bs) c.open = true;
    const H = { k: 'cafe', K: CL_KINDS.kinh, name: 'CÀ PHÊ KÍNH', title: 'CÀ PHÊ KÍNH', x: Fx, y: Fy, dx: -fy, dy: fx, nx: fx, ny: fy, len: W(), D, b: r, bs, cx: (r.x0 + r.x1) / 2, cy: (r.y0 + r.y1) / 2, reg: null, peds: [], live: false, cafe: true, big: true, i: HOMES.list.length };
    H.face = CL_FACE(fx, fy); H.wall = b.wall; H.L = kcLay(H);
    kcSolids(H);
    HOMES.list.push(H); CL.V.push(H); HOMES.cafe = H;
    break;
  }
})();
// open town houses until there are `max` homes, `gap` apart; names[k - k0] is the k-th home's name
function homeOpen(rnd, max, gap, names, k0) {
  const keep = homeKeep();
  const FN = homeFN;
  const cand = buildings.filter(b => b.kind === 'house' && !(k0 && b.open) && b.z <= 82 && FN[b.front] && b.x0 > 200 && b.x1 < SPAN - 200 && b.y0 > 200 && b.y1 < SPAN - 200);
  for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const q = cand[k]; cand[k] = cand[j]; cand[j] = q; }
  for (const b of cand) {
    if (HOMES.list.filter(q => q.home).length >= max) break;
    const [fx, fy] = FN[b.front], W = fx ? b.y1 - b.y0 : b.x1 - b.x0, D = fx ? b.x1 - b.x0 : b.y1 - b.y0;
    if (W < 30 || W > 48 || D < 44 || D > 95) continue;
    const Fx = fx < 0 ? b.x0 : fx > 0 ? b.x1 : (b.x0 + b.x1) / 2, Fy = fy < 0 ? b.y0 : fy > 0 ? b.y1 : (b.y0 + b.y1) / 2;
    // the front must open on a pavement
    if (solidAt(Fx + fx * 6, Fy + fy * 6) || onRoadway(Fx + fx * 6, Fy + fy * 6) || circAt(Fx + fx * 6, Fy + fy * 6, 4)) continue;
    if (keep.some(o => dist(o.x, o.y, Fx, Fy) < 220) || GANG_HQ.some(q => dist(q.x, q.y, Fx, Fy) < 600) || CL.V.some(V => dist(V.x, V.y, Fx, Fy) < (V.len || 0) / 2 + 90) || HOMES.list.some(H => dist(H.x, H.y, Fx, Fy) < gap)) continue;
    const o = solids.find(q => !q.ob && q.x0 <= b.x0 + 0.01 && q.x1 >= b.x1 - 0.01 && q.y0 <= b.y0 + 0.01 && q.y1 >= b.y1 - 0.01);
    if (!o) continue;
    homeCarve(o, b);
    b.open = true;
    const H = { k: 'home', K: CL_KINDS.home, name: 'NHÀ MỞ CỬA', title: names[HOMES.list.filter(q => q.home).length - k0], x: Fx, y: Fy, dx: -fy, dy: fx, nx: fx, ny: fy, len: W, D, b, bs: [b], cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, reg: null, peds: [], live: false, home: true, i: HOMES.list.length };
    H.face = CL_FACE(fx, fy); H.L = homeLay(H);
    // the walls and the big furniture are solid
    const L = H.L, sol = (u0, u1, d0, d1) => { const r = hmRect(H, u0, u1, d0, d1); addSolid(r[0], r[1], r[2], r[3]); };
    sol(-L.hw, -L.hw + L.t, 0, D); sol(L.hw - L.t, L.hw, 0, D); sol(-L.hw, L.hw, D - L.t, D);
    sol(-L.hw, -L.door, 0, L.t); sol(L.door, L.hw, 0, L.t);
    sol(-L.hw, L.pdoor[0], L.part, L.part + 1); sol(L.pdoor[1], L.hw, L.part, L.part + 1);
    for (const f of [L.sofa, L.table, L.tv, L.counter, L.fridge]) sol(f.u0, f.u1, f.d0, f.d1);
    sol(L.stairs.u0, L.stairs.u1, L.stairs.d0, L.stairs.d0 + L.stairs.n * L.stairs.step);
    sol(L.dine.u - 5, L.dine.u + 5, L.dine.d - 3.5, L.dine.d + 3.5);
    for (const [u, d] of [[0, L.part * 0.5], [0, (L.part + D) / 2]]) { const [x, y] = hmPt(H, u, d); lights.push({ x, y, r: 55, warm: true }); }
    HOMES.list.push(H); CL.V.push(H);
  }
}
homeOpen(mulberry32(6121), 8, 650, HOME_FAM, 0);

// the floors above and the roof of a house open to visitors: a mesh of their own (drawHomes3)
function homeUpper(H, b, wallC) {
  const L = H.L, Y = HOME_H, dark = rgb01('#232326'), white = rgb01('#eeeeea');
  const g = new Geo(), x0 = b.x0 - H.cx, x1 = b.x1 - H.cx, z0 = b.y0 - H.cy, z1 = b.y1 - H.cy, h = Math.max(Y + 14, b.z * HSCALE);
  g.box(x0, Y, z0, x1, h, z1, wallC, rgb01(b.roof), true);
  const roofC = rgb01(b.roof);
  if (b.roofType === 'tile' || b.roofType === 'tin') g.gable(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5, h, Math.min(x1 - x0, z1 - z0) * (b.roofType === 'tile' ? 0.34 : 0.2), roofC, shade(wallC, 0.85));
  else g.box(x0, h, z0, x1, h + 2.5, z1, shade(wallC, 0.9), roofC);
  // windows and a balcony on the front of each floor above
  const fl = Math.max(1, Math.floor((h - Y) / 13)), lb = (u0, u1, d0, d1, y0, y1, c) => { const r = hmRect(H, u0, u1, d0, d1); g.box(r[0] - H.cx, y0, r[1] - H.cy, r[2] - H.cx, y1, r[3] - H.cy, c); };
  for (let f = 0; f < fl; f++) {
    const y = Y + f * 13;
    lb(-L.hw + 3, L.hw - 3, -0.35, 0.05, y + 3, y + 10, rgb01('#2d3f52'));
    lb(-L.hw + 3, L.hw - 3, -0.45, 0, y + 6.3, y + 6.8, white);
    if (f === 0) { lb(-L.hw, L.hw, -3.5, 0, y, y + 1.2, shade(wallC, 0.85)); lb(-L.hw, L.hw, -3.5, -3.1, y + 1.2, y + 5, dark); }
  }
  H.im = IM['home' + H.i] = glInst(g, 1);
}
/* ---------- meshes: the ground floor (static), the floors above and the roof (drawn while outside) ---------- */
function buildHome(b) {
  const H = HOMES.list.find(q => q.bs[0] === b); if (!H) return;   // the other lots of the big café: nothing
  if (H.cafe) { buildBigCafe(H); return; }
  if (H.store) { buildStore(H); return; }
  if (H.tro) { buildTro(H); return; }   // the player's rented room (6zzz2-phongtro.js)
  const ch = chunkAt(H.cx, H.cy), s = ch.g.solid, gl = ch.g.glow, ng = ch.g.nglow, L = H.L, Y = HOME_H;
  const rnd = mulberry32(7300 + H.i), wallC = rgb01(b.wall), inC = rgb01(['#efe6d2', '#e3ecd8', '#f1e0d0', '#dfe6ee'][H.i % 4]);
  const wood = rgb01('#7a5232'), dark = rgb01('#232326'), white = rgb01('#eeeeea'), steel = rgb01('#8a9096');
  const B = (g, u0, u1, d0, d1, y0, y1, c, top) => hmBox(g, H, u0, u1, d0, d1, y0, y1, c, top);
  const P = (u, d) => hmPt(H, u, d);
  // floor: checked tiles in the living room, plain in the kitchen
  B(s, -L.hw, L.hw, 0, L.D, 0, 0.3, rgb01('#cfc2a6'));
  for (let u = -L.hw + L.t, a = 0; u < L.hw - L.t - 0.5; u += 6, a++) for (let d = L.t, k = 0; d < L.part - 0.5; d += 6, k++) if ((a + k) % 2) B(s, u, Math.min(u + 6, L.hw - L.t), d, Math.min(d + 6, L.part), 0.3, 0.34, rgb01('#b9ab8e'));
  // walls: sides and back (inside colour), the front with a door, two barred windows and a lit lintel
  B(s, -L.hw, -L.hw + L.t, 0, L.D, 0, Y, inC); B(s, L.hw - L.t, L.hw, 0, L.D, 0, Y, inC); B(s, -L.hw, L.hw, L.D - L.t, L.D, 0, Y, inC);
  for (const sg of [-1, 1]) {
    const a = sg * L.door, e = sg * L.hw, w0 = sg * (L.door + 3), w1 = sg * (L.hw - 3.5);
    B(s, Math.min(a, w0), Math.max(a, w0), 0, L.t, 0, Y, wallC); B(s, Math.min(w1, e), Math.max(w1, e), 0, L.t, 0, Y, wallC);
    B(s, Math.min(w0, w1), Math.max(w0, w1), 0, L.t, 0, 9, wallC); B(s, Math.min(w0, w1), Math.max(w0, w1), 0, L.t, 20, Y, wallC);
    for (let k = 1; k < 4; k++) { const u = w0 + (w1 - w0) * k / 4; B(s, u - 0.25, u + 0.25, 0.3, 0.9, 9, 20, dark); }
  }
  B(s, -L.door, L.door, 0, L.t, 23, Y, wallC);
  B(ng, -L.door + 0.5, L.door - 0.5, -0.2, 0, 23.5, 24, rgb01('#ffd98a'));
  B(s, -L.door - 0.6, -L.door, -0.4, L.t, 0, 23, wood); B(s, L.door, L.door + 0.6, -0.4, L.t, 0, 23, wood);
  // partition between the living room and the kitchen, with a doorway
  B(s, -L.hw, L.pdoor[0], L.part, L.part + 1, 0, Y, inC); B(s, L.pdoor[1], L.hw, L.part, L.part + 1, 0, Y, inC); B(s, L.pdoor[0], L.pdoor[1], L.part, L.part + 1, 23, Y, inC);
  // the living room: sofa, coffee table with a teapot, TV on a cabinet, the family altar, a plant
  const so = L.sofa, sofaC = rgb01(['#7a4a3a', '#3f5f7a', '#6b6b3a', '#7a3a52'][H.i % 4]);
  B(s, so.u0, so.u1, so.d0, so.d1, 0, 4.5, sofaC); B(s, so.u0, so.u0 + 2, so.d0, so.d1, 4.5, 10, sofaC);
  B(s, so.u0, so.u1, so.d0, so.d0 + 1.5, 4.5, 7, sofaC); B(s, so.u0, so.u1, so.d1 - 1.5, so.d1, 4.5, 7, sofaC);
  for (const d of [so.d0 + 4.5, so.d0 + 11.5]) B(s, so.u0 + 2, so.u1 - 0.4, d - 2.5, d + 2.5, 4.5, 5.4, shade(sofaC, 1.2));
  const tb = L.table; B(s, tb.u0, tb.u1, tb.d0, tb.d1, 3.4, 4, wood); B(s, tb.u0 + 0.5, tb.u1 - 0.5, tb.d0 + 0.5, tb.d1 - 0.5, 0, 3.4, shade(wood, 0.8));
  { const [x, z] = P((tb.u0 + tb.u1) / 2, (tb.d0 + tb.d1) / 2); s.cyl(x, z, 4, 5.6, 0.9, 8, white); for (const q of [-2.2, 2.2]) { const [cx, cz] = P((tb.u0 + tb.u1) / 2 + 1.5, (tb.d0 + tb.d1) / 2 + q); s.cyl(cx, cz, 4, 4.8, 0.45, 6, white); } }
  const tv = L.tv; B(s, tv.u0, tv.u1, tv.d0, tv.d1, 0, 5.5, wood, shade(wood, 1.15)); B(s, tv.u1 - 1.6, tv.u1 - 1, tv.d0 + 2, tv.d1 - 2, 6, 14.5, dark); B(s, tv.u1 - 1.3, tv.u1 - 1, (tv.d0 + tv.d1) / 2 - 1, (tv.d0 + tv.d1) / 2 + 1, 5.5, 6, dark);
  B(gl, tv.u1 - 1.75, tv.u1 - 1.6, tv.d0 + 2.4, tv.d1 - 2.4, 6.4, 14.1, rgb01('#8fc0ff'));
  B(s, -7, 5, L.part - 3, L.part, 15, 15.8, rgb01('#8b2a1e')); B(s, -6.5, 4.5, L.part - 3, L.part, 15.8, 16.2, rgb01('#d9a640'));
  { const [x, z] = P(-1, L.part - 1.5); s.cyl(x, z, 16.2, 17.8, 0.9, 8, rgb01('#c9a54a')); }
  for (const u of [-5, 3]) { const [x, z] = P(u, L.part - 1.6); ng.ico(x, 17.2, z, 0.5, rgb01('#ff3b2a'), 1.6); }
  B(s, -3, 1, L.part - 0.6, L.part, 18, 22, dark); B(gl, -2.6, 0.6, L.part - 0.7, L.part - 0.6, 18.4, 21.6, rgb01('#d8c8a8'));
  { const [x, z] = P(L.hw - L.t - 3, 4); s.cyl(x, z, 0.3, 4, 1.8, 8, rgb01('#8a5a3a')); s.ico(x, 8, z, 3.6, rgb01('#3c8a4a'), 1.1); }
  // the kitchen: counter with a stove and a sink, fridge, dining table and stools, the stairs going up
  const co = L.counter; B(s, co.u0, co.u1, co.d0, co.d1, 0, 9.4, white); B(s, co.u0 - 0.2, co.u1 + 0.2, co.d0 - 0.3, co.d1, 9.4, 10, rgb01('#bdb6a8'));
  const sc = co.u0 + 5; B(s, sc - 3, sc + 3, co.d0 + 1, co.d1 - 1, 10, 10.4, dark);
  for (const q of [-1.5, 1.5]) { const [x, z] = P(sc + q, (co.d0 + co.d1) / 2); gl.cyl(x, z, 10.4, 10.5, 1.1, 10, rgb01('#ff6a1f')); }
  { const [x, z] = P(sc - 1.5, (co.d0 + co.d1) / 2); s.cyl(x, z, 10.5, 13.5, 1.6, 10, steel); }
  B(s, co.u1 - 8, co.u1 - 3, co.d0 + 1, co.d1 - 1, 9.7, 10.1, steel);
  const fr = L.fridge; B(s, fr.u0, fr.u1, fr.d0, fr.d1, 0, 19, rgb01('#e8ecef')); B(s, fr.u0 + 0.5, fr.u0 + 0.9, fr.d0 - 0.2, fr.d0, 7, 15, steel);
  const di = L.dine; B(s, di.u - 5, di.u + 5, di.d - 3.5, di.d + 3.5, 7, 7.6, wood); B(s, di.u - 4.4, di.u + 4.4, di.d - 2.9, di.d + 2.9, 0, 7, shade(wood, 0.75));
  for (const [su, sd] of [[-3, -5.5], [3, -5.5], [-3, 5.5], [3, 5.5]]) B(s, di.u + su - 1.4, di.u + su + 1.4, di.d + sd - 1.4, di.d + sd + 1.4, 0, 4.4, rgb01('#d63a2f'));
  for (let q = 0; q < 4; q++) { const [x, z] = P(di.u - 3 + q * 2, di.d + (q % 2 ? 1.2 : -1.2)); s.cyl(x, z, 7.6, 8.4, 1, 8, white); }
  const st = L.stairs;
  for (let k = 0; k < st.n; k++) B(s, st.u0, st.u1, st.d0 + k * st.step, st.d0 + (k + 1) * st.step, 0, (k + 1) * (Y / st.n), rgb01('#8b6a4a'), rgb01('#a88660'));
  B(s, st.u1, st.u1 + 0.4, st.d0, st.d0 + st.n * st.step, 6, 9, wood);
  homeUpper(H, b, wallC);
  // no hgMark: the camera grid is coarser than these thin walls and would see the rooms as solid
}
function drawHomes3() {
  troDraw();
  for (const H of HOMES.list) {
    if (!H.im || !inView(H.cx, H.cy, H.r || (H.cafe ? 140 : 90))) continue;
    if (H.cafe) {
      // the big café: the upper floor is hidden while the player is downstairs, the roof while inside at all
      const ins = H === HOMES.inside, up = (P.ez || 0) > 15;
      const full = !ins || nhaCam(); if (full || up) { instPush(H.im, H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, 0); instPush(H.imG, H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, 1); }
      if (full) instPush(H.imR, H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, 0);
    } else if (H !== HOMES.inside || nhaCam()) { instPush(H.im, H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, 0); if (H.imN && R3.night > 0.05) instPush(H.imN, H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, R3.night); }
  }
}

/* ---------- the player inside ---------- */
function homeAt(x, y) { for (const H of HOMES.list) { const b = H.b; if (x > b.x0 + 0.3 && x < b.x1 - 0.3 && y > b.y0 + 0.3 && y < b.y1 - 0.3) return H; } return null; }
// the camera looks down into the house while the player is in it
function homeCamOn() { return (!!HOMES.inside || MK.inside) && CAM.mode === 2; }
// [distance, pitch]: a narrow house between tall neighbours is seen almost from straight above
function homeCamK() { const H = HOMES.inside; if (!H) return [68, 0.95]; return H.cam ? H.cam : !H.cafe ? [60, 1.35] : (P.ez || 0) > 15 ? [64, 1.1] : [54, 1.22]; }
function homeTick(dt) {
  const H = P.active && !P.car && !G.over && !LEO.on ? homeAt(P.x, P.y) : null;
  if (H !== HOMES.inside) {
    HOMES.inside = H;
    if (H) {
      HOMES.enters++;
      const p = H.peds.filter(q => q.job && (H.cafe ? q.job.role === 'barista' : !H.store || q.job.role === 'seller')).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0];
      if (H.cafe) { if (p && !G.stars) pedSay(p, 'kcHi', true); }
      else if (H.store) { if (p && !G.stars) { pedSay(p, H.S.hi, true); p.act = 'wave'; p.actT = 1.4; } }
      else if (p) { pedSay(p, G.stars > 0 ? 'hmOut' : 'hmHi', true); p.emo = G.stars > 0 ? 'scared' : 'happy'; p.emoT = 4; if (G.stars > 0) { p.act = 'cower'; p.actT = 4; } }
    }
  }
  // turn the camera to look in from the street side, unless the player is turning it
  if (H && CAM.mode === 2 && CAM.userT > 1.3 && !CLP.sit) {
    // the café is seen from the back, over the street trees
    const want = H.cafe ? Math.atan2(H.ny, H.nx) : Math.atan2(-H.ny, -H.nx);
    let d = want - CAM.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    CAM.yaw += d * (1 - Math.exp(-dt * 1.6));
  }
}
function homeAction(H) {
  const L = H.L, res = H.peds.find(p => p.job && p.job.role !== 'kid');
  if (G.stars > 0) { if (res) { pedSay(res, 'hmOut', true); res.act = 'cower'; res.actT = 4; } toast('Chủ nhà sợ hãi: "Đi ra! Tôi gọi công an bây giờ!"'); return; }
  storyChoice(H.title, 'Chủ nhà mời anh vào chơi · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Xin cốc nước chè (hồi 10% máu)', 'Ngồi xem TV cùng nhà', 'Lên gác ngủ một giấc (qua 6 tiếng, hồi đầy máu)', 'Chào rồi về'], i => {
    if (i === 0) { P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * 0.1); floatText(P.x, P.y, '+10% máu', '#8fe08a'); CLP.act = 'wave'; CLP.actT = 1; if (res) pedSay(res, 'hmWater', true); HOMES.waters = (HOMES.waters || 0) + 1; }
    else if (i === 1) homeSit(H);
    else if (i === 2) homeSleep(H);
    else if (i === 3 && res) pedSay(res, 'hmBye', true);
  });
}
function homeSeats(H) { const so = H.L.sofa; return [so.d0 + 4.5, (so.d0 + so.d1) / 2, so.d1 - 4.5].map(d => ({ u: so.u1 - 2.6, d })); }
function homeSit(H) {
  let best = null;
  for (const q of homeSeats(H)) { const [x, y] = hmPt(H, q.u, q.d); if (!H.peds.some(p => p.job && p.job.sit && dist2(p.x, p.y, x, y) < 9)) { best = { x, y }; break; } }
  if (!best) { toast('Sofa hết chỗ rồi'); return; }
  P.aiming = false; P.crouch = false;
  const tv = H.L.tv, [tx, ty] = hmPt(H, tv.u1, (tv.d0 + tv.d1) / 2);
  CLP.sit = { V: H, home: true, T: null, x: best.x, y: best.y, a: Math.atan2(ty - best.y, tx - best.x), sy: CL_SIT_SOFA };
  P.x = best.x; P.y = best.y; P.vx = P.vy = 0; P.a = CLP.sit.a;
  toast('📺 Đang chiếu: ' + pick(HOME_TV));
}
function homeSitMenu(S) {
  if (S.V.bt) { btSitMenu(); return; }
  storyChoice(S.V.title, 'Ngồi xem TV · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Chuyển kênh', 'Hỏi chuyện chủ nhà', 'Đứng dậy'], i => {
    if (!CLP.sit) return;
    if (i === 0) { toast('📺 Đang chiếu: ' + pick(HOME_TV)); const p = S.V.peds.find(q => q.job && q.job.sit); if (p) pedSay(p, 'hmTv', true); }
    else if (i === 1) clGossip(S.V);
    else if (i === 2) clStand();
  });
}
// the in-game clock follows the wall clock: sleeping moves it on by six hours
function homeSleep(H) {
  if (G.clockLock != null || G.mission || ZG.on || HORDE.on) { toast('Đang có việc, chưa ngủ được'); return; }
  const now = Date.now(), c0 = clockFromWall(now + HOMES.skip);
  let add = 0; while (add < 900000 && ((clockFromWall(now + HOMES.skip + add) - c0 + 1440) % 1440) < 360) add += 1000;
  HOMES.skip += add; HOMES.sleeps++;
  G.clock = clockFromWall(now + HOMES.skip);
  P.hp = PLAYER_HP; CLP.drunk = 0;
  const hh = Math.floor(G.clock / 60), mm = Math.floor(G.clock % 60);
  bigMsg('NGỦ MỘT GIẤC', 'Tỉnh dậy lúc ' + hh + ':' + String(mm).padStart(2, '0') + ' · máu đầy', '', 2.6);
}
function homeUpdate(dt) { homeTick(dt); }

/* ---------- CÀ PHÊ KÍNH: the big two-floor café (người dùng yêu cầu: như ảnh anh gửi, lên được ban công) ---------- */
// ground floor behind a glass front in black steel frames, brick walls, the counter with an espresso machine,
// chalk menus, pendant lamps; stairs (a raised road of 1i-elev.js, so walking up them is real) to the upper
// floor: a terrace with a glass rail in front (the balcony), a glass room behind it, the roof above
function kcLay(H) {
  const hw = H.len / 2, t = 1.4, D = H.D, c0 = Math.round(D * 0.55);
  const L = {
    hw, t, D, door: 7,
    st: { u0: -hw + t, u1: -hw + t + 20, us: -hw + t + 10, d0: D - t - 50, d1: D - t - 3 },
    counter: { u0: -hw + t + 28, u1: hw - t - 12, d0: c0, d1: c0 + 6 },
    tables: [], sofa: { u0: hw - t - 8, u1: hw - t, d0: KC_TER + 10, d1: KC_TER + 34 },
  };
  for (let d = 12; d <= c0 - 10; d += 16) for (let u = -hw + t + 32; u <= hw - t - 10; u += 18) L.tables.push({ u, d, ez: 0 });
  for (let u = -hw + 14; u <= hw - 14; u += 22) L.tables.push({ u, d: 8, ez: KC_Y1, ter: true });
  for (let d = KC_TER + 12; d <= D - t - 14; d += 16) for (let u = -hw + t + 32; u <= hw - t - 24; u += 18) L.tables.push({ u, d, ez: KC_Y1 });
  return L;
}
function kcSolids(H) {
  const L = H.L, st = L.st, sol = (u0, u1, d0, d1) => { const r = hmRect(H, u0, u1, d0, d1); addSolid(r[0], r[1], r[2], r[3]); };
  sol(-L.hw, -L.hw + L.t, 0, L.D); sol(L.hw - L.t, L.hw, 0, L.D); sol(-L.hw, L.hw, L.D - L.t, L.D);
  sol(-L.hw, -L.door, 0, 1.4); sol(L.door, L.hw, 0, 1.4);
  const c = L.counter; sol(c.u0, c.u1, c.d0, c.d1); sol(c.u0, c.u1 + 6, L.D - L.t - 3, L.D - L.t);
  sol(st.u0, st.u1, st.d0 + 14, st.d1);
  // the upper floor and the stairs: raised roads; people on the ground walk under the floor (clear 20)
  const E = (pts, w) => elevAdd(pts.map(([u, d, h]) => { const [x, y] = hmPt(H, u, d); return [x, y, h]; }), w, { under: true, clear: 20, cafe: true });
  E([[st.us, st.d0, 0], [st.us, st.d1, KC_Y1]], 10);
  E([[st.us, st.d1 - 3, KC_Y1], [st.u1 + 6, st.d1 - 3, KC_Y1]], 10);
  for (let u = -L.hw + L.t + 4; u <= L.hw - L.t - 4 + 0.01; u += 5) {
    const hole = u - 3 < st.u1 + 2;
    E([[u, 4, KC_Y1], [u, hole ? st.d0 - 4 : L.D - L.t - 4, KC_Y1]], 10);
  }
  for (const [u, d] of [[0, L.counter.d0 * 0.5], [0, L.D - 10]]) { const [x, y] = hmPt(H, u, d); lights.push({ x, y, r: 70, warm: true }); }
  H.tables = L.tables.map(T => ({ u: T.u, w: -T.d, ez: T.ez, ter: T.ter, toastT: 1e9 }));
}
function buildBigCafe(H) {
  const ch = chunkAt(H.cx, H.cy), s = ch.g.solid, gl = ch.g.glow, ng = ch.g.nglow, L = H.L, st = L.st, c = L.counter, Y = KC_Y1;
  const rnd = mulberry32(7411);
  const brick = rgb01('#8e4b34'), brickD = rgb01('#6c3624'), steel = rgb01('#1c1f22'), wood = rgb01('#a0744a'), woodD = rgb01('#5b3b24');
  const white = rgb01('#f0ede6'), warm = rgb01('#ffd28a'), chrome = rgb01('#c4c8cc'), green = rgb01('#3f8a4a'), pot = rgb01('#d8d2c6');
  const B = (g, u0, u1, d0, d1, y0, y1, col, top) => hmBox(g, H, Math.min(u0, u1), Math.max(u0, u1), d0, d1, y0, y1, col, top);
  const P2 = (u, d) => hmPt(H, u, d);
  // floor: wooden planks
  B(s, -L.hw, L.hw, 0, L.D, 0, 0.3, wood);
  for (let u = -L.hw + 4; u < L.hw - 1; u += 4) B(s, u, u + 0.25, 0.3, L.D - L.t, 0.3, 0.33, woodD);
  // brick walls, darker mortar lines on the front piers
  B(s, -L.hw, -L.hw + L.t, 0, L.D, 0, Y, brick); B(s, L.hw - L.t, L.hw, 0, L.D, 0, Y, brick); B(s, -L.hw, L.hw, L.D - L.t, L.D, 0, Y, brick);
  for (const sg of [-1, 1]) {
    const a = sg * L.hw, e = sg * (L.hw - 3.2);
    B(s, a, e, -0.6, 1.4, 0, 26.5, brick);
    for (let y = 2; y < 26; y += 2.4) B(s, a, e, -0.7, -0.6, y, y + 0.3, brickD);
  }
  // the glass front: black steel mullions, sill, top beam, the door frame
  const n = Math.max(4, Math.round((L.hw * 2 - 6.4) / 13)), span = L.hw * 2 - 6.4;
  for (let k = 0; k <= n; k++) { const u = -L.hw + 3.2 + span * k / n; if (Math.abs(u) < L.door + 1) continue; B(s, u - 0.45, u + 0.45, 0, 1.2, 0, 25, steel); }
  for (const sg of [-1, 1]) { B(s, sg * L.door, sg * (L.door + 0.9), -0.2, 1.4, 0, 25, steel); B(s, sg * (L.door + 0.9), sg * (L.hw - 3.2), 0, 1.4, 0, 1.4, steel); }
  B(s, -L.hw + 3.2, L.hw - 3.2, -0.2, 1.4, 25, 26.5, steel);
  B(ng, -L.hw + 4, L.hw - 4, 1.6, 2, 24.2, 24.6, warm);
  // the brick band between the floors, with the name in lights
  B(s, -L.hw, L.hw, -0.6, 1.4, 26.5, 34, brick);
  for (let y = 27.2; y < 34; y += 2.4) B(s, -L.hw, L.hw, -0.7, -0.6, y, y + 0.3, brickD);
  clSignAt(ch, H, 'CÀ PHÊ KÍNH', '#ffe2a8', 'label', L.hw * 0.05, L.hw - 6, 0.75, 27.6, 33.2);
  // the counter: brick front, wooden top, espresso machine, grinder, a glass case of cakes, the till
  B(s, c.u0, c.u1, c.d0, c.d1, 0, 10, brick, brickD);
  for (let y = 1.5; y < 10; y += 2.2) B(s, c.u0, c.u1, c.d0 - 0.1, c.d0, y, y + 0.25, brickD);
  B(s, c.u0 - 0.5, c.u1 + 0.5, c.d0 - 0.6, c.d1, 10, 10.8, woodD);
  const em = c.u0 + (c.u1 - c.u0) * 0.62;
  B(s, em, em + 8, c.d0 + 1.2, c.d0 + 5, 10.8, 15.8, chrome); B(s, em - 0.2, em + 8.2, c.d0 + 1, c.d0 + 5.2, 15.8, 16.4, steel);
  B(gl, em + 1, em + 1.8, c.d0 + 1.1, c.d0 + 1.2, 14.4, 15, rgb01('#ff4a3a')); B(gl, em + 6.2, em + 7, c.d0 + 1.1, c.d0 + 1.2, 14.4, 15, rgb01('#5aff8a'));
  { const [x, z] = P2(em + 11, c.d0 + 3); s.cyl(x, z, 10.8, 15, 1.1, 8, steel); s.cyl(x, z, 15, 17.2, 1.5, 8, rgb01('#8a6a4a')); }
  const ck = c.u0 + 3; B(s, ck, ck + 12, c.d0 + 0.6, c.d0 + 5, 10.8, 11.3, steel); B(gl, ck + 0.3, ck + 11.7, c.d0 + 0.8, c.d0 + 4.8, 11.3, 14.6, rgb01('#ffe9c4'));
  for (let q = 0; q < 5; q++) { const cu = ck + 1.4 + q * 2.3; B(s, cu, cu + 1.6, c.d0 + 1.6, c.d0 + 3.4, 11.4, 12.6, rgb01(['#7a4a2a', '#f2d0e0', '#e8c070', '#5a3020', '#f4f0e0'][q])); }
  B(s, c.u1 - 6, c.u1 - 2, c.d0 + 1.5, c.d0 + 4.5, 10.8, 13.4, rgb01('#2a2a2e'));
  for (let q = 0; q < 6; q++) { const [x, z] = P2(em - 2 - q * 1.6, c.d0 + 3 + (q % 2)); s.cyl(x, z, 10.8, 12, 0.5, 6, white); }
  // the back wall: shelves of jars and bags, three chalk menus
  const back = L.D - L.t, mid = (c.u0 + c.u1) / 2;
  for (const y of [13, 18, 23]) {
    B(s, c.u0, mid - 2, back - 3, back, y, y + 0.6, woodD);
    for (let u = c.u0 + 1.2; u < mid - 3; u += 2.2) { const [x, z] = P2(u, back - 1.5); s.cyl(x, z, y + 0.6, y + 2 + rnd() * 1.6, 0.6, 6, rgb01(['#7a5232', '#d9c9a0', '#3a2a1e', '#efe6d2', '#b04a2a'][Math.floor(rnd() * 5)])); }
  }
  for (let k = 0; k < 3; k++) {
    const u0 = mid + 1 + k * ((c.u1 + 6 - mid) / 3), u1 = u0 + (c.u1 + 6 - mid) / 3 - 2;
    B(s, u0, u1, back - 0.5, back, 13, 25, rgb01('#1f2422'));
    for (let q = 0; q < 6; q++) { const y = 23.2 - q * 1.6; B(gl, u0 + 1, u0 + 1 + (u1 - u0 - 2) * (q ? 0.5 + rnd() * 0.45 : 0.8), back - 0.6, back - 0.5, y, y + 0.32, q ? white : warm); }
  }
  // pendant lamps over the counter and the tables
  const pend = (g, gg, u, d, yTop, yLamp) => { const [x, z] = P2(u, d); g.cyl(x, z, yLamp + 1.6, yTop, 0.08, 4, steel); g.cyl(x, z, yLamp, yLamp + 1.6, 1.5, 8, rgb01('#2c2a28')); gg.ico(x, yLamp - 0.2, z, 0.6, warm, 1); };
  for (let u = c.u0 + 4; u < c.u1; u += 10) pend(s, gl, u, (c.d0 + c.d1) / 2, Y, 19);
  // tables and chairs; a table here is a small round one with up to four wooden chairs
  const chair = (g, u, d, au, ad, y0) => {
    B(g, u - 1.7, u + 1.7, d - 1.7, d + 1.7, y0 + 4, y0 + 4.6, woodD); B(g, u - 0.3, u + 0.3, d - 0.3, d + 0.3, y0, y0 + 4, steel);
    const bu = u + au * 1.5, bd = d + ad * 1.5; B(g, bu - (au ? 0.25 : 1.7), bu + (au ? 0.25 : 1.7), bd - (ad ? 0.25 : 1.7), bd + (ad ? 0.25 : 1.7), y0 + 4.6, y0 + 9, woodD);
  };
  const table = (g, gg, T, y0) => {
    const [x, z] = P2(T.u, T.d); g.cyl(x, z, y0, y0 + 7.2, 0.5, 6, steel); g.cyl(x, z, y0, y0 + 0.4, 1.8, 8, steel); g.cyl(x, z, y0 + 7.2, y0 + 7.7, 3.6, 12, wood);
    for (const [su, sd] of [[-6.5, 0], [6.5, 0], [0, 6.2], [0, -6.2]]) chair(g, T.u + su, T.d + sd, Math.sign(su), Math.sign(sd), y0);
    const [cx, cz] = P2(T.u + 1, T.d - 0.8); g.cyl(cx, cz, y0 + 7.7, y0 + 8.7, 0.5, 6, white);
    if (gg) pend(g, gg, T.u, T.d, y0 === 0 ? Y : KC_Y2, y0 + 19);
  };
  for (const T of L.tables) if (!T.ez) table(s, gl, T, 0);
  const plant = (g, u, d, y0, k) => { const [x, z] = P2(u, d); g.cyl(x, z, y0, y0 + 4.5, 1.9, 8, pot); g.ico(x, y0 + 8 * k, z, 3.6 * k, green, 1.25); };
  plant(s, -L.door - 4, 4, 0, 1); plant(s, L.door + 4, 4, 0, 1); plant(s, L.hw - L.t - 4, c.d0 - 6, 0, 1.2);
  // the stairs up along the side wall: wooden treads, a steel stringer and rail
  const ns = 15, sl = (st.d1 - st.d0) / ns;
  for (let k = 0; k < ns; k++) {
    const d0 = st.d0 + k * sl, top = (k + 1) * Y / ns;
    B(s, st.u0 + 1, st.u1 - 1, d0, d0 + sl, Math.max(0, top - 2.2), top, wood, rgb01('#b8885a'));
    B(s, st.u1 - 1, st.u1 - 0.4, d0, d0 + sl, Math.max(0, top - 3), top + 0.4, steel);
    B(s, st.u1 - 0.9, st.u1 - 0.5, d0, d0 + sl, top + 8.5, top + 9.2, steel);
    if (k % 3 === 0) B(s, st.u1 - 0.9, st.u1 - 0.5, d0, d0 + 0.4, top, top + 8.5, steel);
  }
  // no hgMark (see buildHome)

  /* the upper floor (drawn unless the player is downstairs inside) and the roof (drawn while outside) */
  const g = new Geo(), gG = new Geo(), gR = new Geo();
  const box = (G, u0, u1, d0, d1, y0, y1, col, top) => { const r = hmRect(H, Math.min(u0, u1), Math.max(u0, u1), d0, d1); G.box(r[0] - H.cx, y0, r[1] - H.cy, r[2] - H.cx, y1, r[3] - H.cy, col, top); };
  const loc = { cyl: (G) => (x, z, y0, y1, r, nn, col) => G.cyl(x - H.cx, z - H.cy, y0, y1, r, nn, col), ico: (G) => (x, y, z, r, col, sy) => G.ico(x - H.cx, y, z - H.cy, r, col, sy) };
  const LG = { cyl: loc.cyl(g), ico: loc.ico(g) }, LGG = { cyl: loc.cyl(gG), ico: loc.ico(gG) };
  const U = (u0, u1, d0, d1, y0, y1, col, top) => box(g, u0, u1, d0, d1, y0, y1, col, top);
  // the floor, open over the stairs
  const flo = rgb01('#b08458'), under = rgb01('#3a3632'), hu = st.u1 + 1, hd0 = st.d0, hd1 = st.d1 - 5;
  U(-L.hw, hu, 0, hd0, Y - 0.8, Y + 0.3, under, flo); U(-L.hw, hu, hd1, L.D, Y - 0.8, Y + 0.3, under, flo); U(hu, L.hw, 0, L.D, Y - 0.8, Y + 0.3, under, flo); U(-L.hw, st.u0, hd0, hd1, Y - 0.8, Y + 0.3, under, flo);
  for (let u = -L.hw + 4; u < L.hw - 1; u += 4) { if (u > st.u0 && u < hu) { U(u, u + 0.25, 0.5, hd0, Y + 0.3, Y + 0.33, woodD); U(u, u + 0.25, hd1, L.D - L.t, Y + 0.3, Y + 0.33, woodD); } else U(u, u + 0.25, 0.5, L.D - L.t, Y + 0.3, Y + 0.33, woodD); }
  // a rail round the stairwell
  U(hu, hu + 0.5, hd0, hd1, Y + 8.4, Y + 9.2, steel); U(st.u0, hu, hd0 - 0.5, hd0, Y + 8.4, Y + 9.2, steel);
  for (let d = hd0; d <= hd1; d += 6) U(hu, hu + 0.5, d, d + 0.5, Y, Y + 8.4, steel);
  // the terrace: a glass rail on the brick band, short brick walls at the sides
  const frost = rgb01('#a9c4ce');
  U(-L.hw + 0.5, L.hw - 0.5, 0, 0.6, 34, 39.6, frost); U(-L.hw, L.hw, -0.2, 0.8, 39.6, 40.3, steel);
  for (let k = 0; k <= n; k++) { const u = -L.hw + 0.5 + (L.hw * 2 - 1) * k / n; U(u - 0.3, u + 0.3, -0.1, 0.7, 34, 39.6, steel); }
  for (const sg of [-1, 1]) { U(sg * L.hw, sg * (L.hw - L.t), 0, KC_TER, Y, 34, brick); U(sg * (L.hw - 0.2), sg * (L.hw - L.t + 0.2), 0, KC_TER, 34, 39.6, frost); U(sg * L.hw, sg * (L.hw - L.t), 0, KC_TER, 39.6, 40.3, steel); }
  // the glass room: an open front of folding doors, tinted glass sides between steel posts, a brick back
  const tint = rgb01('#3a4c57');
  for (let k = 0; k <= n; k++) { const u = -L.hw + L.t + (L.hw * 2 - L.t * 2) * k / n; if (k && k < n && Math.abs(u) < L.hw * 0.55) continue; U(u - 0.5, u + 0.5, KC_TER, KC_TER + 1, Y, KC_Y2, steel); }
  U(-L.hw, L.hw, KC_TER - 0.2, KC_TER + 1, KC_Y2 - 4, KC_Y2, steel);
  for (const sg of [-1, 1]) {
    for (let q = 0; q < 3; q++) { const u = sg * (L.hw - L.t - 1.2 - q * 2.4); U(u - 1.1, u + 1.1, KC_TER + 1 + q * 0.6, KC_TER + 1.5 + q * 0.6, Y + 0.5, KC_Y2 - 4.5, tint); }
    U(sg * L.hw, sg * (L.hw - L.t), KC_TER, L.D, Y, KC_Y2, tint);
    for (let d = KC_TER; d <= L.D; d += 12) U(sg * (L.hw + 0.2), sg * (L.hw - L.t - 0.2), d, d + 0.8, Y, KC_Y2, steel);
    U(sg * (L.hw + 0.2), sg * (L.hw - L.t - 0.2), KC_TER, L.D, Y, Y + 1, steel);
  }
  U(-L.hw, L.hw, L.D - L.t, L.D, Y, KC_Y2, brick);
  for (let y = Y + 2; y < KC_Y2; y += 2.4) U(-L.hw + L.t, L.hw - L.t, L.D - L.t - 0.1, L.D - L.t, y, y + 0.3, brickD);
  // upstairs: tables, a long sofa with a low table, a bookshelf on the back wall, plants, pendant lamps
  const ug = { cyl: LG.cyl, ico: LG.ico };
  const P3 = (u, d) => { const [x, z] = P2(u, d); return [x, z]; };
  for (const T of L.tables) if (T.ez) {
    const [x, z] = P3(T.u, T.d); ug.cyl(x, z, Y, Y + 7.2, 0.5, 6, steel); ug.cyl(x, z, Y + 7.2, Y + 7.7, 3.6, 12, wood);
    for (const [su, sd] of [[-6.5, 0], [6.5, 0], [0, 6.2], [0, -6.2]]) {
      const u = T.u + su, d = T.d + sd, au = Math.sign(su), ad = Math.sign(sd);
      U(u - 1.7, u + 1.7, d - 1.7, d + 1.7, Y + 4, Y + 4.6, woodD); U(u - 0.3, u + 0.3, d - 0.3, d + 0.3, Y, Y + 4, steel);
      const bu = u + au * 1.5, bd = d + ad * 1.5; U(bu - (au ? 0.25 : 1.7), bu + (au ? 0.25 : 1.7), bd - (ad ? 0.25 : 1.7), bd + (ad ? 0.25 : 1.7), Y + 4.6, Y + 9, woodD);
    }
    const [cx, cz] = P3(T.u + 1, T.d - 0.8); ug.cyl(cx, cz, Y + 7.7, Y + 8.7, 0.5, 6, white);
    if (!T.ter) { ug.cyl(x, z, Y + 20.6, KC_Y2, 0.08, 4, steel); ug.cyl(x, z, Y + 19, Y + 20.6, 1.5, 8, rgb01('#2c2a28')); LGG.ico(x, Y + 18.8, z, 0.6, warm, 1); }
  }
  const so = L.sofa, sofaC = rgb01('#6b4a36');
  U(so.u0, so.u1, so.d0, so.d1, Y, Y + 4.5, sofaC); U(so.u1 - 2, so.u1, so.d0, so.d1, Y + 4.5, Y + 10, sofaC);
  U(so.u0, so.u1, so.d0, so.d0 + 1.5, Y + 4.5, Y + 7, sofaC); U(so.u0, so.u1, so.d1 - 1.5, so.d1, Y + 4.5, Y + 7, sofaC);
  for (const d of [so.d0 + 5, so.d0 + 12, so.d0 + 19]) U(so.u0 + 0.4, so.u1 - 2, d - 3, d + 3, Y + 4.5, Y + 5.4, rgb01('#8a6248'));
  U(so.u0 - 9, so.u0 - 3, so.d0 + 6, so.d1 - 6, Y + 3.2, Y + 3.8, woodD); U(so.u0 - 8.5, so.u0 - 3.5, so.d0 + 6.5, so.d1 - 6.5, Y, Y + 3.2, steel);
  for (let u = c.u0; u < c.u1; u += 1.6) U(u, u + 1.2, L.D - L.t - 3, L.D - L.t, Y + 4 + (Math.floor(u) % 3 === 0 ? 6 : 0), Y + 8.5 + (Math.floor(u) % 3 === 0 ? 6 : 0) + rnd() * 1.4, rgb01(['#b04a2a', '#3a6a8a', '#d9c9a0', '#4a7a4a', '#7a3a52'][Math.floor(rnd() * 5)]));
  for (const y of [Y + 3.4, Y + 9.4, Y + 15.4]) U(c.u0 - 1, c.u1 + 1, L.D - L.t - 3.4, L.D - L.t, y, y + 0.6, woodD);
  for (const [u, d] of [[-L.hw + L.t + 24, KC_TER + 3], [L.hw - L.t - 4, KC_TER + 3], [-L.hw + 4, 4], [L.hw - 4, 4], [L.hw - L.t - 4, L.D - L.t - 6]]) { const [x, z] = P3(u, d); ug.cyl(x, z, Y, Y + 4.5, 1.9, 8, pot); ug.ico(x, Y + 8, z, 3.6, green, 1.25); }
  // the roof: a dark slab over the glass room with a deep overhang, an air-conditioner on top
  const rr0 = rgb01('#26292c'), rr1 = rgb01('#3a3d40');
  box(gR, -L.hw - 3, L.hw + 3, KC_TER - 3, L.D, KC_Y2, KC_Y2 + 2.6, rr0, rr1);
  box(gR, -L.hw * 0.4, -L.hw * 0.4 + 9, L.D - 16, L.D - 8, KC_Y2 + 2.6, KC_Y2 + 8, rgb01('#c8ccd0'));
  H.im = IM['home' + H.i] = glInst(g, 1); H.imG = IM['homeG' + H.i] = glInst(gG, 1); H.imR = IM['homeR' + H.i] = glInst(gR, 1);
}

/* ---------- the people inside: a family in each house, the café's staff and guests ---------- */
function hmAdd(V, role, u, d, a, ez, o) {
  const p = clAdd(V, role, u, -d, a, o);
  p.ez = ez || 0; p._ef = ELEV_F; p._ex = p.x; p._ey = p.y;
  return p;
}
function homeStaff(H) {
  const L = H.L, tv = L.tv, tvd = (tv.d0 + tv.d1) / 2, seats = homeSeats(H), n = Math.random() < 0.6 ? 2 : 1;
  for (let k = 0; k < n; k++) { const q = seats[k * 2]; hmAdd(H, 'tv', q.u, q.d, clFaceTo(H, q.u, -q.d, tv.u1, -tvd), 0, { sit: true, sy: CL_SIT_SOFA }); }
  const co = L.counter; hmAdd(H, 'hcook', co.u0 + 5, co.d0 - 3, clFaceTo(H, 0, -(co.d0 - 3), 0, -co.d0), 0, { go: null });
}
function kcStaff(V) {
  const L = V.L, c = L.counter, lo = typeof LOWEND !== 'undefined' && LOWEND, inA = Math.atan2(-V.ny, -V.nx), outA = inA + Math.PI;
  hmAdd(V, 'barista', (c.u0 + c.u1) / 2, c.d1 + 5, outA, 0, { go: null });
  if (!lo) hmAdd(V, 'barista', c.u0 + 6, c.d1 + 5, outA, 0, { go: null });
  hmAdd(V, 'serve', c.u0 - 4, c.d0 - 5, outA, 0, { go: null });
  for (const T of V.tables) {
    if (Math.random() < (lo ? 0.8 : 0.62)) continue;
    const ss = Math.random() < 0.5 ? [CL_SEATS[0], CL_SEATS[1]] : [CL_SEATS[Math.floor(Math.random() * 4)]];
    for (const [su, sw] of ss) hmAdd(V, 'drink', T.u + su, -(T.w + sw), clFaceTo(V, T.u + su, T.w + sw, T.u, T.w), T.ez, { sit: true, T, sy: CL_SIT_CH });
  }
  // somebody leaning on the balcony rail, looking at the street
  for (let k = 0; k < (lo ? 1 : 2); k++) hmAdd(V, 'party', rr(-L.hw + 10, L.hw - 10), 4.5, outA, KC_Y1, {});
}
// the jobs of the people in houses and in the café (the rest are the usual ones of 6zj-citylife.js)
function hmJob(p, J, dt) {
  const V = J.V;
  switch (J.role) {
    case 'guest': clGuestJob(p, J, dt); return true;
    case 'tv': if (J.t <= 0) { J.t = rr(4, 9); const r = Math.random(); p.act = r < 0.4 ? 'talk' : r < 0.6 ? 'text' : null; p.actT = J.t; if (r < 0.25) pedSay(p, 'hmTv'); } return true;
    case 'hcook': {
      const L = V.L, co = L.counter;
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 14, dt)) { J.go = null; J.t = rr(4, 9); p.a = J.back ? clFaceTo(V, 0, -(co.d0 - 3), 0, -co.d0) : p.a; p.act = 'talk'; p.actT = 1.5; if (Math.random() < 0.3) pedSay(p, 'hmCook'); } return true; }
      if (J.t <= 0) { J.back = !J.back; J.go = J.back ? hmPt(V, co.u0 + 5 + rr(0, 8), co.d0 - 3) : hmPt(V, L.dine.u + rr(-3, 3), L.dine.d - 6.5); }
      return true;
    }
    case 'barista': {
      const c = V.L.counter;
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 16, dt)) { J.go = null; J.t = rr(2, 6); p.a = Math.atan2(-V.ny, -V.nx) + Math.PI; p.act = Math.random() < 0.5 ? 'talk' : null; p.actT = J.t * 0.6; if (Math.random() < 0.2) pedSay(p, 'kcBar'); } return true; }
      if (J.t <= 0) J.go = hmPt(V, rr(c.u0 + 3, c.u1 - 3), c.d1 + 5);
      return true;
    }
    case 'serve': {
      const c = V.L.counter;
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 24, dt)) { J.go = null; J.t = rr(2, 5); p.act = 'talk'; p.actT = J.t * 0.7; if (Math.random() < 0.3) pedSay(p, 'kcServe'); } return true; }
      if (J.t <= 0) {
        const T = V.tables.filter(q => !q.ez); const t = T[Math.floor(Math.random() * T.length)];
        J.go = !t || Math.random() < 0.3 ? hmPt(V, rr(c.u0, c.u1), c.d0 - 5) : hmPt(V, t.u + rr(-2, 2), -t.w - 9);
      }
      return true;
    }
  }
  return false;
}

/* ---------- khách tự đến (người dùng yêu cầu: NPC tham gia các hoạt động như người chơi) ---------- */
// a passer-by near a place that is open turns in (or, failing that, someone comes along the pavement), does
// what the player can do there (orders at the counter and climbs the stairs to a table or the balcony,
// sits at a quán nhậu, a stool at the bar or dances, goes into the karaoke, visits a family and watches TV),
// stays a while and goes home. A guest is a job ped (role 'guest') that walks a path of points: J.path, J.k
const CL_GUEST_MAX = { store: 3, big: 8, home: 2, karaoke: 3, dem: 3, bar: 5, nhau: 4, cafe: 3 };
const CLG = { arrived: 0, left: 0, climbs: 0, entered: 0, out: 0 };
function clGuestKind(V) { return V.store ? 'store' : V.big ? 'big' : V.home ? 'home' : V.k; }
function clSeatFree(V, x, y, ez) {
  if (CLP.sit && CLP.sit.V === V && dist2(CLP.sit.x, CLP.sit.y, x, y) < 9) return false;
  return !V.peds.some(p => p.job && (p.job.sit || (p.job.role === 'guest' && p.job.seat)) && Math.abs((p.ez || 0) - (ez || 0)) < 9 && dist2(p.job.seat ? p.job.seat[0] : p.x, p.job.seat ? p.job.seat[1] : p.y, x, y) < 9);
}
// where a guest goes in this place and how it gets there: { path, seat, a, sy, hi, dance, enter, ez, T }
function clGuestPlan(V, p) {
  const K = clGuestKind(V), ins = (u, d) => hmPt(V, u, d);
  if (K === 'store') return storePlan(V);
  if (K === 'big') {
    const L = V.L, c = L.counter, st = L.st;
    const free = [];
    for (const T of V.tables) for (const [su, sw] of CL_SEATS) { const [x, y] = clPt(V, T.u + su, T.w + sw); if (clSeatFree(V, x, y, T.ez)) free.push({ T, u: T.u + su, w: T.w + sw, x, y }); }
    if (!free.length) return null;
    const up = free.filter(f => f.T.ez), pool = up.length && Math.random() < 0.6 ? up : free;   // most like it upstairs
    const S = pool[Math.floor(Math.random() * pool.length)], d = -S.w;
    const path = [ins(rr(-4, 4), -4), ins(rr(-3, 3), 6), ins(rr(c.u0 + 4, c.u1 - 4), c.d0 - 4), 'order'];
    if (S.T.ez) path.push(ins(st.us, st.d0 - 4), ins(st.us, st.d0 + 2), ins(st.us, st.d1 - 2), ins(st.u1 + 8, st.d1 - 3), ins(st.u1 + 8, Math.max(6, Math.min(L.D - 6, d))), [S.x, S.y]);
    else path.push([S.x, S.y]);
    return { path, seat: [S.x, S.y], T: S.T, ez: S.T.ez || 0, a: clFaceTo(V, S.u, S.w, S.T.u, S.T.w), sy: CL_SIT_CH, climb: !!S.T.ez };
  }
  if (K === 'home') {
    const L = V.L;
    // a visitor sits on a stool at the dining table (the sofa is for the family, and for the player)
    const di = L.dine, q = [[-3, -5.5], [3, -5.5], [-3, 5.5], [3, 5.5]].map(([su, sd]) => ({ u: di.u + su, d: di.d + sd })).find(q => { const [x, y] = ins(q.u, q.d); return clSeatFree(V, x, y, 0); }); if (!q) return null;
    const [x, y] = ins(q.u, q.d);
    return { path: [ins(rr(-3, 3), -4), ins(rr(-2, 2), 5), ins(L.pdoor[0] + 6, L.part - 4), ins(L.pdoor[0] + 6, L.part + 5), [x, y]], seat: [x, y], a: clFaceTo(V, q.u, -q.d, di.u, -di.d), sy: CL_SY(4.4), visit: true };
  }
  if (K === 'karaoke' || K === 'dem') {
    const u = K === 'dem' ? V.clubs[Math.floor(Math.random() * V.clubs.length)].u : 0;
    return { path: [clPt(V, u + rr(-3, 3), 4), clPt(V, u, (V.fw || -PW) + 1)], enter: true };
  }
  if (K === 'bar') {
    if (Math.random() < 0.5) {
      const u = CL_BAR_STOOLS.find(u => { const [x, y] = clPt(V, u, -24); return clSeatFree(V, x, y, 0); });
      if (u !== undefined) { const [x, y] = clPt(V, u, -24); return { path: [clPt(V, rr(-14, 14), V.hw + 4), clPt(V, u, -18), [x, y]], seat: [x, y], a: Math.atan2(-V.ny, -V.nx), hi: true }; }
    }
    const F = CL_BAR_FLOOR, u = rr(F.u0 + 3, F.u1 - 3), w = rr(F.w0 + 3, F.w1 - 3);
    return { path: [clPt(V, rr(-14, 14), V.hw + 4), clPt(V, u, w)], dance: true };
  }
  if ((K === 'nhau' || K === 'cafe') && V.tables) {
    const free = [];
    for (const T of V.tables) for (const [su, sw] of CL_SEATS) { const [x, y] = clPt(V, T.u + su, T.w + sw); if (clSeatFree(V, x, y, 0)) free.push({ T, u: T.u + su, w: T.w + sw, x, y }); }
    if (!free.length) return null;
    const S = free[Math.floor(Math.random() * free.length)];
    const path = V.park ? [clPt(V, S.u, V.hw + 4), [S.x, S.y]] : [clPt(V, S.u, 0), [S.x, S.y]];
    return { path, seat: [S.x, S.y], T: S.T, a: clFaceTo(V, S.u, S.w, S.T.u, S.T.w), sy: K === 'cafe' ? CL_SIT_LOW : undefined };
  }
  return null;
}
function clGuestTick(V) {
  for (let k = V.peds.length - 1; k >= 0; k--) { const p = V.peds[k]; if (p.job && p.job.gone) { V.peds.splice(k, 1); const i = peds.indexOf(p); if (i >= 0) peds.splice(i, 1); } }
  if (!V.live || !clOpen(V) || (V.coolT || 0) > 0) return;
  const K = clGuestKind(V), max = CL_GUEST_MAX[K]; if (!max) return;
  // somebody comes out of the karaoke or a club now and then
  if ((K === 'karaoke' || K === 'dem') && V.inside > 0 && Math.random() < 0.04) {
    V.inside--;
    const u = K === 'dem' ? V.clubs[Math.floor(Math.random() * V.clubs.length)].u : 0, [x, y] = clPt(V, u, (V.fw || -PW) + 1), p = spawnPedFree(x, y);
    p.state = 'job'; p.role = 'job'; p.x = x; p.y = y; p.phase = Math.random() * 6;
    p.job = { V, role: 'guest', stage: 'out', path: [clPt(V, u + rr(-4, 4), 5)], k: 0, mv: false, t: 0, sit: false };
    p.emo = 'happy'; p.emoT = 8; V.peds.push(p); CLG.out++;
    return;
  }
  if ((V.gT = (V.gT || rr(2, 6)) - 0.5) > 0) return;
  V.gT = rr(5, 13) * (LOWEND ? 1.6 : 1);
  if (V.peds.filter(p => p.job && p.job.role === 'guest').length >= max) return;
  if (K === 'home' && clock24() > 22) return;
  // a passer-by within 140 turns in; nobody about: one comes along the pavement, out of sight if possible
  let p = null, bd = 140 * 140;
  for (const q of peds) {
    if (q.state !== 'walk' || q.role !== 'ped' || q.job || q.inCar || (q.ez || 0) > 1) continue;
    const d = dist2(q.x, q.y, V.x, V.y); if (d < bd) { bd = d; p = q; }
  }
  const plan = clGuestPlan(V, p); if (!plan) return;
  if (!p) {
    const side = Math.random() < 0.5 ? -1 : 1, off = (V.len || 40) / 2 + 40, [x, y] = V.park ? clPt(V, side * (off + 20), V.hw + 10) : clPt(V, side * off, 3);
    p = spawnPedFree(x, y); p.x = x; p.y = y;
  }
  p.state = 'job'; p.role = 'job'; p.holdT = 0; p.act = null; p.ez = 0; p._ef = ELEV_F; p._ex = p.x; p._ey = p.y;
  p.job = Object.assign({ V, role: 'guest', stage: 'in', k: 0, mv: false, t: 0, sit: false }, plan);
  p.job.back = plan.path.filter(q => q !== 'order').slice(0, -1).reverse().concat(plan.enter ? [] : [V.park ? clPt(V, rr(-20, 20), V.hw + 8) : clPt(V, rr(-10, 10), V.home || V.big || V.store ? 6 : 3)]);
  if (V.home || V.big || V.store) p.job.back.push(hmPt(V, rr(-6, 6), -6));
  V.peds.push(p); CLG.arrived++;
}
function clGuestLeave(p) {
  const J = p.job, V = J.V, i = V.peds.indexOf(p); if (i >= 0) V.peds.splice(i, 1);
  p.job = null; p.role = 'ped'; p.state = 'return'; p.fx = p.x; p.fy = p.y; CLG.left++;
}
function clGuestJob(p, J, dt) {
  const V = J.V;
  if (J.stage === 'sit') {
    if ((J.t -= dt) <= 0) { J.sit = false; J.dance = false; J.stage = 'out'; J.path = J.back; J.k = 0; p.act = null; if (V.home) pedSay(p, 'hmBye'); return; }
    if ((J.t2 = (J.t2 || 0) - dt) <= 0) {
      J.t2 = rr(3, 8); const r = Math.random(); p.act = J.dance ? null : r < 0.5 ? 'talk' : r < 0.7 ? 'text' : r < 0.8 ? 'phone' : null; p.actT = J.t2;
      if (J.dance) { p.a += rr(-1.2, 1.2); p.emo = 'happy'; p.emoT = J.t2 + 1; }
      else if (p.act === 'talk' && Math.random() < 0.3) pedSay(p, V.S ? V.S.talk : V.home ? 'hmTv' : V.k === 'cafe' ? 'clCafe' : V.k === 'bar' ? 'clParty' : 'clDrink');
    }
    return;
  }
  if (J.wait > 0) { J.wait -= dt; return; }
  const q = J.path[J.k];
  if (q === 'order') {   // at the counter: order, wait for the cup
    J.k++; J.wait = rr(2, 4); p.a = Math.atan2(V.ny, V.nx) + Math.PI; p.act = 'talk'; p.actT = J.wait;
    const b = V.peds.find(o => o.job && (o.job.role === 'barista' || o.job.role === 'seller')); if (b && Math.random() < 0.6) pedSay(b, V.S ? V.S.sell : 'kcBar'); else if (V.S) pedSay(p, V.S.ask);
    return;
  }
  if (!q) {
    if (J.stage === 'out') { clGuestLeave(p); return; }
    if (J.enter) { if (!J.gone) { J.gone = true; V.inside = (V.inside || 0) + 1; CLG.entered++; } return; }   // removed by clGuestTick (not while peds is being walked)
    if (J.seat && CLP.sit && CLP.sit.V === V && dist2(CLP.sit.x, CLP.sit.y, J.seat[0], J.seat[1]) < 9) { J.stage = 'out'; J.path = J.back; J.k = 0; return; }   // the player took this seat meanwhile
    J.stage = 'sit'; J.t = J.stand ? rr(6, 14) : rr(25, 70); J.t2 = rr(1, 3);
    if (J.dance) { J.mv = false; }
    else { J.sit = !J.stand; if (J.seat) { p.x = J.seat[0]; p.y = J.seat[1]; } p.a = J.a; p.emo = 'happy'; p.emoT = 6; }
    if (V.home) { const r = V.peds.find(o => o !== p && o.job && o.job.role !== 'guest'); if (r) pedSay(r, 'hmHi'); }
    return;
  }
  if (clMoveTo(p, J, q[0], q[1], 22, dt)) { J.k++; J.bd = 1e9; J.stT = 0; }
  else {   // stuck guard: no progress toward the point for 7 s → skip ahead (seat on the way in, the door on the way out)
    const dd = Math.hypot(q[0] - p.x, q[1] - p.y);
    if (dd < (J.bd || 1e9) - 2) { J.bd = dd; J.stT = 0; }
    else if ((J.stT = (J.stT || 0) + dt) > 7) {
      const L = J.path[J.path.length - 1], out = J.stage === 'out';
      p.x = L[0]; p.y = L[1]; p.ez = out ? 0 : J.ez || 0; p._ef = ELEV_F; p._ex = p.x; p._ey = p.y;
      J.k = J.path.length; J.bd = 1e9; J.stT = 0; CLG.stuck = (CLG.stuck || 0) + 1;
    }
  }
  if (J.climb && !J.up && (p.ez || 0) > 25) { J.up = true; CLG.climbs++; }
}
function clock24() { return G.clock / 60; }
