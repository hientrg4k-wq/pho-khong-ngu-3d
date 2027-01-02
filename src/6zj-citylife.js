'use strict';
/* =====================================================================
   Phố sống (người dùng yêu cầu: nơi ăn chơi, phố đèn đỏ, quán nhậu, quán hát, chợ, NPC sống và
   làm việc như thật). Chỗ đặt chọn bằng mulberry32 riêng, không đụng srand của thành phố.
   Mỗi chỗ (CL.V) có giờ mở cửa; camera tới gần lúc mở cửa thì có người làm việc ở đó: người
   đi đường thật (peds) ở trạng thái 'job' (p.job = { V, role, sit, mv, ... }). Có tiếng súng, nổ
   (panicAround) hay bị đánh thì họ thành người đi đường thường và bỏ chạy.
   ===================================================================== */
const CL_KINDS = {
  nhau: { name: 'QUÁN NHẬU', open: [[10.5, 13.5], [16, 24.5]], col: '#ffb347', icon: '🍺', len: 130 },
  karaoke: { name: 'KARAOKE', open: [[18.5, 26.5]], col: '#ff4fd8', icon: '🎤', len: 64 },
  dem: { name: 'PHỐ ĐÈN ĐỎ', open: [[20, 28]], col: '#ff3b3b', icon: '🏮', len: 220 },
  cho: { name: 'CHỢ', open: [[5, 18]], col: '#7bd88f', icon: '🧺', len: 0 },
  cafe: { name: 'CÀ PHÊ VỈA HÈ', open: [[6, 18.5]], col: '#c8a27a', icon: '☕', len: 80 },
  bar: { name: 'BAR NGOÀI TRỜI', open: [[18, 27]], col: '#45e0ff', icon: '🍸', len: 120 },
};
const CL_SY = h => h + 0.9 - 8.6;   // how high a seated person is drawn on a seat h high (hips 0.9 above it)
const CL_SIT_HI = CL_SY(8.4), CL_SIT_LOW = CL_SY(2.1), CL_SIT_CH = CL_SY(4.7), CL_SIT_SOFA = CL_SY(5.2);   // a tall bar stool, a tiny café stool, a chair, a sofa
const CL_BAR_STOOLS = [-46, -38, -30, -22, -14];
const CL_BAR_TABLES = [[-44, 6], [-20, 22], [0, 4], [-42, 34], [2, 32]];
const CL_BAR_FLOOR = { u0: 22, u1: 54, w0: -21, w1: 6 };
const CL_SIT = CL_SY(2.7);    // low plastic stools
const CL_NEAR = 620, CL_FAR = 820;
const CL = { on: true, V: [], n: 0, t: 0, mus: null, spawned: 0, quit: 0, toasts: 0 };
Object.assign(PSAY, {
  clDzo: ['Dzô!', 'Một, hai, ba, dzô!', 'Trăm phần trăm nhé!', 'Cạn đi ông!', 'Uống đi, sợ gì!', 'Dzô cái nữa!'],
  clDrink: ['Hôm nay tao bao!', 'Thêm két nữa không?', 'Mai lại đi làm, chán!', 'Kể nghe chuyện này...', 'Ông say rồi đấy!', 'Gọi thêm đĩa nữa đi!'],
  clWaiter: ['Có ngay ạ!', 'Thêm bia nhé anh!', 'Đồ nhắm ra đây!', 'Tính tiền bàn này ạ?', 'Đá đây ạ!'],
  clVendor: ['Rau tươi đây!', 'Mua gì đi em ơi!', 'Cá rô đồng tươi rói đây!', 'Hoa quả ngọt lắm, mua đi!', 'Rẻ thôi, mua đi cô ơi!', 'Thịt ngon, mới mổ sáng nay!'],
  clShop: ['Bao nhiêu một cân?', 'Bớt cho em đi!', 'Đắt thế!', 'Lấy cho em hai cân.', 'Có tươi không đấy?'],
  clGreet: ['Vào hát đi anh ơi!', 'Phòng VIP còn trống ạ!', 'Mời anh vào ạ!', 'Hát ở đây vui lắm anh!'],
  clBounce: ['Đi đâu đấy?', 'Ở đây không gây chuyện nhé!', 'Vào thì vào, đừng làm loạn.', 'Nhìn gì?'],
  clDj: ['Giơ tay lên nào!', 'Cả bar quẩy lên!', 'Một, hai, ba, nhảy!', 'Ồn lên nào!'],
  clCafe: ['Nghe nói giá vàng lại lên đấy!', 'Hôm qua đội nhà thua, tức thật!', 'Bà hàng xóm lại cãi nhau với chồng.', 'Đường này sắp mở rộng đấy.', 'Tối qua có vụ đánh nhau ở đầu phố!', 'Cho thêm cốc trà đá em ơi!', 'Dạo này Trẻ Trâu lượn suốt đêm.', 'Con bé nhà ông ấy đỗ đại học rồi!', 'Mua đất bây giờ là muộn rồi.', 'Cà phê ở đây đậm phết!'],
  clParty: ['Quẩy lên!', 'Tăng hai đi!', 'Nay tao bao!', 'Hát bài nữa đi!', 'Đi bar không?', 'Chụp cái ảnh đã!'],
});
const clOpen = (V) => { if (V.K.tet && !TET.on || tcShut(V)) return false; const h = G.clock / 60; return V.K.open.some(([a, b]) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b)); };
// a point of a venue: u along the pavement, w across (0 = the walkers' line, -PW = the house fronts, + = toward the road)
function clPt(V, u, w) { return [V.x + V.dx * u + V.nx * w, V.y + V.dy * u + V.ny * w]; }
const CL_FACE = (nx, ny) => ny < -0.5 ? 'N' : nx > 0.5 ? 'E' : ny > 0.5 ? 'S' : 'W';

/* ---------- placement ---------- */
(() => {
  const rnd = mulberry32(9917), keep = [];
  for (const H of GANG_HQ) keep.push(H); for (const S of SHOPS) keep.push(S); for (const c of CONTACTS) keep.push(c);
  for (const z of paintZones) keep.push(z); for (const B of BIZ) keep.push(B);
  const regs = landRegions.filter(r => (r.type === 'block' || r.type === 'downtown') && r.loop && r.loop.x0 > 200 && r.loop.x1 < SPAN - 200 && r.loop.y0 > 200 && r.loop.y1 < SPAN - 200);
  const sideOf = (L, s) => s === 0 ? { x: L.x0, y: L.y0, dx: 1, dy: 0, len: L.x1 - L.x0 } : s === 1 ? { x: L.x1, y: L.y0, dx: 0, dy: 1, len: L.y1 - L.y0 } : s === 2 ? { x: L.x1, y: L.y1, dx: -1, dy: 0, len: L.x1 - L.x0 } : { x: L.x0, y: L.y1, dx: 0, dy: -1, len: L.y1 - L.y0 };
  const want = [['dem', 1], ['karaoke', 2], ['nhau', 3], ['cafe', 3]];
  for (const [k, n] of want) {
    const K = CL_KINDS[k];
    for (let made = 0, tries = 0; made < n && tries < 900; tries++) {
      const r = regs[Math.floor(rnd() * regs.length)], s = Math.floor(rnd() * 4), S = sideOf(r.loop, s);
      if (S.len < K.len + 70) continue;
      const t = 35 + K.len / 2 + rnd() * (S.len - K.len - 70);
      const V = { k, K, name: K.name, x: S.x + S.dx * t, y: S.y + S.dy * t, dx: S.dx, dy: S.dy, nx: S.dy, ny: -S.dx, len: K.len, reg: r, peds: [], live: false };
      const far = tries < 600 ? 320 : 200;
      if (keep.some(o => dist(o.x, o.y, V.x, V.y) < far) || CL.V.some(o => dist(o.x, o.y, V.x, V.y) < (tries < 600 ? 700 : 420))) continue;
      let ok = true;
      for (let u = -K.len / 2; u <= K.len / 2 && ok; u += 10) for (const w of [-9, -3, 3]) { const [x, y] = clPt(V, u, w); if (onRoadway(x, y) || solidAt(x, y) || circAt(x, y, 3)) { ok = false; break; } }
      if (!ok) continue;
      CL.V.push(V); made++;
    }
  }
  // the old covered market: vendors along all four sides of it
  for (const r of regions) if (r.type === 'market') {
    const I = r.in, cols = 6;
    for (let s = 0; s < 4; s++) {
      const S = sideOf(r.loop, s), side = s % 2 === 0 ? I.x1 - I.x0 : I.y1 - I.y0, cw = side / cols;
      const mid = S.len / 2, V = { k: 'cho', K: CL_KINDS.cho, name: 'CHỢ', x: S.x + S.dx * mid, y: S.y + S.dy * mid, dx: S.dx, dy: S.dy, nx: S.dy, ny: -S.dx, len: side, reg: r, peds: [], live: false, stalls: [] };
      for (let a = 0; a < cols; a++) V.stalls.push(-side / 2 + (a + 0.5) * cw);
      CL.V.push(V);
    }
  }
  // the two parks (người dùng yêu cầu: bar ngoài trời, quán nhậu ngoài trời): an open-air bar in one,
  // a beer garden in the other, in the quarter across from the pond. Trees and lamps there are taken away.
  for (const [r, kind] of [[regAt(4, 2), 'bar'], [regAt(1, 10), 'garden']]) {
    if (!r || r.type !== 'park' || !r.pond) continue;
    const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2, sx = r.pond.x > cx ? -1 : 1, sy = r.pond.y > cy ? -1 : 1;
    const bar = kind === 'bar', K = bar ? CL_KINDS.bar : CL_KINDS.nhau;
    // +w points away from the park's middle, toward the road: the entrance arch is on that side
    const V = { k: bar ? 'bar' : 'nhau', K, name: bar ? K.name : 'BIA HƠI NGOÀI TRỜI', x: cx + sx * 88, y: cy + sy * 88, dx: 1, dy: 0, nx: 0, ny: sy, len: 120, hw: 48, reg: r, peds: [], live: false, park: true, garden: !bar };
    const inA = (x, y, m) => Math.abs(x - V.x) < V.len / 2 + m && Math.abs(y - V.y) < V.hw + m;
    for (let k = trees.length - 1; k >= 0; k--) {
      const t = trees[k]; if (!inA(t.x, t.y, 12)) continue;
      trees.splice(k, 1);
      const o = circs.find(c => c.kind === 'tree' && c.x === t.x && c.y === t.y); if (!o) continue;
      circs.splice(circs.indexOf(o), 1);
      for (let gy = gIdx(o.y - o.r); gy <= gIdx(o.y + o.r); gy++) for (let gx = gIdx(o.x - o.r); gx <= gIdx(o.x + o.r); gx++) { const L = cgrid[gx + gy * SGN], i = L.indexOf(o); if (i >= 0) L.splice(i, 1); }
    }
    for (let k = lamps.length - 1; k >= 0; k--) if (inA(lamps[k].x, lamps[k].y, 6)) { const L = lamps[k]; lamps.splice(k, 1); const j = lights.findIndex(q => q.x === L.x && q.y === L.y); if (j >= 0) lights.splice(j, 1); }
    const solid = (u0, u1, w0, w1) => { const [ax, ay] = clPt(V, u0, w0), [bx, by] = clPt(V, u1, w1); addSolid(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)); };
    if (bar) { solid(-50, -6, -46, -29); solid(22, 58, -48, -36); }
    else solid(-30, 10, -46, -40);
    CL.V.push(V);
  }
  for (const V of CL.V) {
    V.face = CL_FACE(V.nx, V.ny);
    if (V.k === 'nhau' && V.garden) {
      V.tables = []; for (const w of [-22, 4, 30]) for (const u of [-40, -8, 24]) V.tables.push({ u, w, toastT: 4 + rnd() * 10 });
      V.grill = 46; V.gw = -38; V.title = V.name;
    } else if (V.k === 'nhau') { V.tables = [-48, -16, 16, 48].map(u => ({ u, w: -5.5, toastT: 4 + rnd() * 10 })); V.grill = -60; V.gw = -8; V.title = ['BIA HƠI', 'NHẬU 24H', 'LẨU NƯỚNG', 'ỐC ĐÊM'][Math.floor(rnd() * 4)]; }
    if (V.k === 'karaoke') V.title = ['KARAOKE', 'KARAOKE VIP'][Math.floor(rnd() * 2)];
    if (V.k === 'cafe') { V.tables = [-20, 4, 28].map(u => ({ u, w: -6, toastT: 1e9 })); V.grill = -33; V.gw = -8; V.title = ['CÀ PHÊ', 'CAFE CÓC', 'TRÀ ĐÁ · CÀ PHÊ', 'CÀ PHÊ MUỐI'][Math.floor(rnd() * 4)]; }
    if (V.k === 'dem') V.clubs = [{ u: -84, t: 'BAR', c: '#ff3b6b' }, { u: -28, t: 'CLUB', c: '#c04dff' }, { u: 28, t: 'BIA TƯƠI', c: '#ffcc33' }, { u: 84, t: 'LOUNGE', c: '#33d6ff' }];
    if (V.k === 'nhau' || V.k === 'dem' || V.k === 'bar') lights.push({ x: V.x, y: V.y, r: V.k === 'dem' || V.park ? 300 : 170, warm: true });
  }
})();

/* ---------- static meshes (buildCity, after buildLandmarks) ---------- */
function clBox(g, V, u0, u1, w0, w1, y0, y1, col, top) {
  const [ax, az] = clPt(V, u0, w0), [bx, bz] = clPt(V, u1, w1);
  g.box(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), col, top);
}
function clSign(ch, V, text, col, kind, u0, u1, y0, y1) {
  const [ax, az] = clPt(V, u0, -PW + 0.9), [bx, bz] = clPt(V, u1, -PW + 0.9), f = V.face;
  if (f === 'N' || f === 'S') signBoard(ch, text, col, kind, Math.min(ax, bx), Math.max(ax, bx), az, y0, y1, f);
  else signBoard(ch, text, col, kind, Math.min(az, bz), Math.max(az, bz), ax, y0, y1, f);
}
function clSignAt(ch, V, text, col, kind, u0, u1, w, y0, y1, back) {
  const [ax, az] = clPt(V, u0, w), [bx, bz] = clPt(V, u1, w), f = back ? CL_FACE(-V.nx, -V.ny) : V.face;
  if (f === 'N' || f === 'S') signBoard(ch, text, col, kind, Math.min(ax, bx), Math.max(ax, bx), az, y0, y1, f);
  else signBoard(ch, text, col, kind, Math.min(az, bz), Math.max(az, bz), ax, y0, y1, f);
}
const CL_BULBS = ['#ffd98a', '#ff9f6b', '#fff1b8', '#ffe07a'];
function buildCityLife() {
  const rnd = mulberry32(4471);
  const blue = rgb01('#2f6fd6'), red = rgb01('#d63a2f'), dark = rgb01('#1d1b1a'), steel = rgb01('#6f7478');
  for (const V of CL.V) {
    if (V.store || V.inner || V.beach || V.tra || V.big || V.wide) continue;   // 6zm-places.js, 6zn-phoviet.js
    const ch = chunkAt(V.x, V.y), s = ch.g.solid, gl = ch.g.glow, ng = ch.g.nglow;
    const stool = (u, w, c) => { clBox(s, V, u - 1.4, u + 1.4, w - 1.4, w + 1.4, 0, 2.2, c); clBox(s, V, u - 1.7, u + 1.7, w - 1.7, w + 1.7, 2.2, 2.7, c); };
    // a string of bulbs from (u0, w0, h0) to (u1, w1, h1), hanging down in the middle
    const bulbs = (u0, w0, h0, u1, w1, h1, sag, step) => {
      const n = Math.max(2, Math.round(Math.hypot(u1 - u0, w1 - w0) / (step || 6)));
      for (let i = 0; i <= n; i++) { const f = i / n, [x, z] = clPt(V, u0 + (u1 - u0) * f, w0 + (w1 - w0) * f); ng.ico(x, h0 + (h1 - h0) * f - Math.sin(f * Math.PI) * sag, z, 0.42, rgb01(CL_BULBS[Math.floor(rnd() * 4)]), 1); }
    };
    const pole = (u, w, h, c) => { const [x, z] = clPt(V, u, w); s.cyl(x, z, 0, h, 0.45, 6, c || dark); };
    const table = (T) => {
      const tc = rnd() < 0.5 ? rgb01('#3a7bd5') : rgb01('#d94a3a');
      clBox(s, V, T.u - 3.6, T.u + 3.6, T.w - 3.6, T.w + 3.6, 4.0, 4.5, tc); clBox(s, V, T.u - 2.6, T.u + 2.6, T.w - 2.6, T.w + 2.6, 0, 4.0, tc);
      for (const [su, sw] of [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]]) stool(T.u + su, T.w + sw, rnd() < 0.7 ? blue : red);
      for (let q = 0; q < 5; q++) { const [x, z] = clPt(V, T.u + (rnd() - 0.5) * 5, T.w + (rnd() - 0.5) * 5); s.cyl(x, z, 4.5, 5.9, 0.42, 6, rgb01('#e6b23a')); }
      { const [x, z] = clPt(V, T.u, T.w); s.cyl(x, z, 4.5, 4.8, 1.6, 8, rgb01('#f2efe6')); }
      clBox(s, V, T.u + 4.6, T.u + 7.4, T.w + 1.5, T.w + 4.3, 0, 2.6, rgb01('#c9302c'));   // a crate of empties under the table
    };
    const grill = () => {
      const g0 = V.grill, w0 = V.gw;
      clBox(s, V, g0 - 5, g0 + 5, w0 - 3, w0 + 3, 0, 7, steel); clBox(s, V, g0 - 4.5, g0 + 4.5, w0 - 2.5, w0 + 2.5, 7, 7.6, dark);
      clBox(gl, V, g0 - 4, g0 + 4, w0 - 2, w0 + 2, 7.6, 7.9, rgb01('#ff6a1f'));
    };
    // the entrance arch of a park venue, a sign on both faces
    const arch = (text, col) => {
      const wood = rgb01('#5a3a24'), c = rgb01(col);
      for (const u of [-13, 13]) clBox(s, V, u - 1, u + 1, V.hw - 1, V.hw + 1, 0, 27, wood);
      clBox(s, V, -15, 15, V.hw - 1.4, V.hw + 1.4, 26, 28, wood);
      clBox(ng, V, -12, 12, V.hw - 1.6, V.hw - 1.4, 25.4, 25.9, c); clBox(ng, V, -12, 12, V.hw + 1.4, V.hw + 1.6, 25.4, 25.9, c);
      clSignAt(ch, V, text, col, 'shop', -15, 15, V.hw + 1.5, 29, 0, false);
      clSignAt(ch, V, text, col, 'shop', -15, 15, V.hw - 1.5, 29, 0, true);
      for (let u = -V.len / 2 + 4; u <= V.len / 2 - 4; u += 7) if (Math.abs(u) > 17) { const [x, z] = clPt(V, u, V.hw + 1); s.ico(x, 2.2, z, 2.6, rgb01(['#3c8a4a', '#2f7a3c', '#4a9a52'][Math.floor(rnd() * 3)]), 0.8); }
    };
    if (V.k === 'nhau' && V.garden) {
      // a beer garden in the park: gravel, a grid of poles with bulbs strung between them, a keg counter, a grill
      clBox(s, V, -V.len / 2, V.len / 2, -V.hw, V.hw, 0, 0.3, rgb01('#9a8f7c'));
      const us = [-60, -20, 20, 60], ws = [-48, 0, 48];
      for (const u of us) for (const w of ws) pole(u, w, 26);
      for (const w of ws) for (let i = 0; i < 3; i++) bulbs(us[i], w, 25, us[i + 1], w, 25, 2.6);
      for (const u of us) for (let i = 0; i < 2; i++) bulbs(u, ws[i], 25, u, ws[i + 1], 25, 2.6);
      for (const T of V.tables) table(T);
      const wood = rgb01('#7a5232');
      clBox(s, V, -30, 10, -46, -40, 0, 9, wood); clBox(s, V, -30.5, 10.5, -46.5, -39.5, 9, 9.6, dark);
      for (let u = -26; u <= 6; u += 8) { const [x, z] = clPt(V, u, -44); s.cyl(x, z, 9.6, 15.5, 2.1, 10, rgb01('#b9bec4')); s.cyl(x, z, 11.8, 12.4, 2.2, 10, rgb01('#7f858b')); }
      for (let u = -24; u <= 4; u += 7) { const [x, z] = clPt(V, u, -40.3); gl.cyl(x, z, 9.6, 11.6, 0.35, 6, rgb01('#ffcc33')); }
      clSignAt(ch, V, 'BIA HƠI', '#ffb347', 'shop', -26, 6, -47, 18, 0, true);
      grill();
      arch('BIA HƠI NGOÀI TRỜI', '#ffb347');
    } else if (V.k === 'nhau') {
      // open sky over the tables: poles at the kerb, bulbs strung in zigzags to the house fronts
      const ps = [-V.len / 2 + 2, -V.len / 6, V.len / 6, V.len / 2 - 2];
      for (const u of ps) pole(u, 3.6, 22, steel);
      for (let i = 0; i < 3; i++) { const um = (ps[i] + ps[i + 1]) / 2; bulbs(ps[i], 3.6, 21.5, um, -PW + 0.5, 24, 2.2); bulbs(um, -PW + 0.5, 24, ps[i + 1], 3.6, 21.5, 2.2); bulbs(ps[i], 3.6, 21.5, ps[i + 1], 3.6, 21.5, 1.6); }
      for (const T of V.tables) table(T);
      grill();
      clSign(ch, V, V.title, '#ffb347', 'shop', -30, 30, 27, 0);
    } else if (V.k === 'cafe') {
      // a pavement café: a coffee cart under a big umbrella, tiny tables and stools, coffee and iced tea
      const wood = rgb01('#8a5a34'), cup = rgb01('#3b2416'), tea = rgb01('#d9a441'), mini = (u, w, c) => { clBox(s, V, u - 1.1, u + 1.1, w - 1.1, w + 1.1, 0, 1.6, c); clBox(s, V, u - 1.35, u + 1.35, w - 1.35, w + 1.35, 1.6, 2, c); };
      clBox(s, V, V.grill - 5, V.grill + 5, -11, -5, 0, 9, wood); clBox(s, V, V.grill - 5.3, V.grill + 5.3, -11.3, -4.7, 9, 9.6, rgb01('#e9e1d0'));
      for (let q = 0; q < 6; q++) { const [x, z] = clPt(V, V.grill - 4 + q * 1.6, -7.5); s.cyl(x, z, 9.6, 11, 0.5, 6, q % 2 ? cup : tea); }
      { const [x, z] = clPt(V, V.grill, -2); s.cyl(x, z, 0, 21, 0.35, 6, steel); s.ico(x, 21, z, 11, rgb01(['#c0392b', '#2e7d32', '#1f5fa8'][Math.floor(rnd() * 3)]), 0.22); }
      for (const T of V.tables) {
        const tc = rgb01(['#2f6fd6', '#d63a2f', '#e0b23a'][Math.floor(rnd() * 3)]);
        clBox(s, V, T.u - 2.4, T.u + 2.4, T.w - 2.4, T.w + 2.4, 2.8, 3.2, tc); clBox(s, V, T.u - 1.8, T.u + 1.8, T.w - 1.8, T.w + 1.8, 0, 2.8, tc);
        for (const [su, sw] of [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]]) mini(T.u + su, T.w + sw, rnd() < 0.6 ? blue : red);
        for (let q = 0; q < 3; q++) { const [x, z] = clPt(V, T.u + (rnd() - 0.5) * 3.4, T.w + (rnd() - 0.5) * 3.4); s.cyl(x, z, 3.2, 4.4, 0.45, 6, rnd() < 0.5 ? cup : tea); }
      }
      { const [x, z] = clPt(V, V.len / 2 - 3, -PW + 2.5); s.box(x - 1.8, 0, z - 1.8, x + 1.8, 3.2, z + 1.8, rgb01('#5a4636')); s.ico(x, 6.2, z, 3.2, rgb01('#3c8a4a'), 1); }
      clSign(ch, V, V.title, '#c8a27a', 'shop', -26, 26, 27, 0);
    } else if (V.k === 'bar') {
      // the open-air bar: a wooden deck, a lit counter with shelves of bottles, tall stools, a DJ stage with
      // speakers and a lighting truss, a glowing dance floor, high tables, bulbs strung over everything
      const wood = rgb01('#7a5636'), plank = rgb01('#5e4129'), cyan = rgb01('#45e0ff'), pink = rgb01('#ff4fd8');
      clBox(s, V, -V.len / 2, V.len / 2, -V.hw, V.hw, 0, 0.7, wood);
      for (let u = -V.len / 2 + 6; u < V.len / 2; u += 6) clBox(s, V, u - 0.15, u + 0.15, -V.hw, V.hw, 0.7, 0.74, plank);
      // counter, shelves, bottles
      clBox(s, V, -50, -6, -36, -29, 0.7, 10.5, rgb01('#3b2a22')); clBox(s, V, -50.5, -5.5, -36.5, -28.5, 10.5, 11.3, rgb01('#22222a'));
      clBox(ng, V, -50, -6, -28.6, -28.4, 9, 9.5, cyan);
      clBox(s, V, -50, -6, -46, -43, 0.7, 21, rgb01('#2a1d17'));
      const bot = ['#e0a030', '#3faa55', '#d8e8f0', '#b5402a', '#f0d060'].map(rgb01);
      for (const h of [8, 13.5, 19]) { clBox(s, V, -50, -6, -43, -41.6, h - 0.4, h, rgb01('#5b4032')); for (let u = -48.5; u < -7; u += 2.6) { const [x, z] = clPt(V, u, -42.3); gl.cyl(x, z, h, h + 2.6 + rnd() * 0.8, 0.5, 6, bot[Math.floor(rnd() * bot.length)]); } }
      clSignAt(ch, V, 'COCKTAIL', '#45e0ff', 'shop', -42, -14, -43.1, 23, 0, true);
      for (const u of CL_BAR_STOOLS) { const [x, z] = clPt(V, u, -24); s.cyl(x, z, 0.7, 7.6, 0.35, 6, steel); s.cyl(x, z, 7.6, 8.4, 1.6, 8, red); s.cyl(x, z, 3.4, 3.7, 1.2, 8, steel); }
      // DJ stage, booth, speakers, truss with lamps
      clBox(s, V, 22, 58, -48, -30, 0.7, 3.5, rgb01('#1a1a22'));
      clBox(s, V, 32, 48, -40, -36, 3.5, 10.5, rgb01('#15151c')); clBox(ng, V, 32, 48, -35.9, -35.7, 4.5, 9.5, pink);
      for (const u of [25.5, 54.5]) { clBox(s, V, u - 3, u + 3, -47, -40, 3.5, 21, rgb01('#101014')); for (const h of [8, 15.5]) { const [x, z] = clPt(V, u, -39.9); ng.ico(x, h, z, 1.6, cyan, 1); } }
      for (const u of [22.5, 57.5]) clBox(s, V, u - 0.6, u + 0.6, -31, -29.8, 0, 33, steel);
      clBox(s, V, 22, 58, -31, -29.8, 32, 33.2, steel);
      for (let u = 27; u <= 53; u += 6.5) { const [x, z] = clPt(V, u, -30.4); ng.ico(x, 31, z, 1.1, [cyan, pink, rgb01('#ffd34d')][Math.round(u) % 3], 1); }
      clSignAt(ch, V, 'DJ', '#ff4fd8', 'shop', 30, 50, -47, 24, 0, true);
      // the dance floor: tiles that light up at night
      clBox(s, V, 18, 58, -26, 10, 0.7, 0.8, rgb01('#111118'));
      const tile = ['#ff4fd8', '#45e0ff', '#ffd34d', '#7bd88f', '#c04dff'].map(rgb01);
      for (let iu = 0; iu < 5; iu++) for (let iw = 0; iw < 4; iw++) { const u0 = 18 + iu * 8, w0 = -26 + iw * 9; clBox(ng, V, u0 + 0.4, u0 + 7.6, w0 + 0.4, w0 + 8.6, 0.8, 0.9, tile[(iu * 2 + iw * 3) % 5]); }
      // high tables
      for (const [u, w] of CL_BAR_TABLES) { const [x, z] = clPt(V, u, w); s.cyl(x, z, 0.7, 10, 0.4, 6, steel); s.cyl(x, z, 10, 10.6, 2.6, 10, rgb01('#22222a')); s.cyl(x, z, 0.7, 1.1, 1.8, 8, steel); gl.cyl(x, z, 10.6, 12, 0.35, 6, cyan); }
      // bulbs: round the edges and two zigzags across
      const H = V.hw, L = V.len / 2;
      for (const [u, w] of [[-L, -H], [0, -H], [L, -H], [-L, H], [0, H], [L, H]]) pole(u, w, 30);
      bulbs(-L, -H, 29, L, -H, 29, 3); bulbs(-L, H, 29, L, H, 29, 3); bulbs(-L, -H, 29, -L, H, 29, 3); bulbs(L, -H, 29, L, H, 29, 3);
      bulbs(-L, -H, 29, 0, H, 29, 4); bulbs(0, H, 29, L, -H, 29, 4); bulbs(-L, H, 29, 0, -H, 29, 4); bulbs(0, -H, 29, L, H, 29, 4);
      arch('BAR NGOÀI TRỜI', '#45e0ff');
    } else if (V.k === 'karaoke') {
      // a neon door frame, a red carpet, potted plants, the big sign
      const pink = rgb01('#ff4fd8'), cyan = rgb01('#45e0ff');
      for (const u of [-9, 9]) clBox(ng, V, u - 0.6, u + 0.6, -PW, -PW + 1.2, 0, 22, u < 0 ? pink : cyan);
      clBox(ng, V, -9.6, 9.6, -PW, -PW + 1.2, 21, 22.4, pink);
      clBox(s, V, -6, 6, -PW, -1, 0.05, 0.3, rgb01('#8e1b2a'));
      for (const u of [-13, 13]) { clBox(s, V, u - 1.6, u + 1.6, -PW + 0.5, -PW + 3.7, 0, 3.4, rgb01('#5a4636')); const [x, z] = clPt(V, u, -PW + 2.1); s.ico(x, 6, z, 3, rgb01('#3c8a4a'), 1); }
      for (let u = -26; u <= 26; u += 4) clBox(ng, V, u - 0.5, u + 0.5, -PW, -PW + 0.8, 44, 45, (u / 4) % 2 ? pink : cyan);
      clSign(ch, V, V.title, '#ff4fd8', 'shop', -24, 24, 30, 0);
    } else if (V.k === 'dem') {
      // red lanterns all along, a neon door and sign for each club, the street's name sign
      for (let u = -V.len / 2; u <= V.len / 2; u += 14) {
        const [x, z] = clPt(V, u, -PW + 3); s.box(x - 0.2, 27, z - 0.2, x + 0.2, 30, z + 0.2, dark);
        ng.ico(x, 25.5, z, 2.1, rgb01('#ff2a2a'), 1.25); s.cyl(x, z, 23.2, 23.8, 1.2, 6, rgb01('#e0b040'));
      }
      for (const C of V.clubs) {
        const c = rgb01(C.c);
        for (const u of [C.u - 8, C.u + 8]) clBox(ng, V, u - 0.6, u + 0.6, -PW, -PW + 1.2, 0, 21, c);
        clBox(ng, V, C.u - 8.6, C.u + 8.6, -PW, -PW + 1.2, 20, 21.4, c);
        clBox(s, V, C.u - 5, C.u + 5, -PW, -2, 0.05, 0.3, rgb01('#2a1a2a'));
        for (const u of [C.u - 6, C.u + 6]) { const [x, z] = clPt(V, u, -3); s.cyl(x, z, 0, 9, 0.35, 6, rgb01('#c9a54a')); }   // rope posts
        clBox(s, V, C.u - 6, C.u + 6, -3.2, -2.8, 7.2, 7.8, rgb01('#9b1b2a'));
        clSign(ch, V, C.t, C.c, 'shop', C.u - 18, C.u + 18, 29, 0);
      }
      clSign(ch, V, 'PHỐ ĐÈN ĐỎ', '#ff3b3b', 'label', -40, 40, 52, 66);
    } else if (V.k === 'cho') {
      // a trestle of produce in front of each stall, the vendor's stool
      const produce = ['#4caf50', '#8bc34a', '#e53935', '#ff9800', '#fdd835', '#8e24aa', '#f5f5f5', '#a0522d'].map(rgb01), wood = rgb01('#8a6a48');
      for (const u of V.stalls) {
        clBox(s, V, u - 9, u + 9, -9.6, -6, 0, 3.4, wood);
        for (let q = 0; q < 6; q++) { const cu = u - 7.5 + q * 3, c = produce[Math.floor(rnd() * produce.length)]; clBox(s, V, cu - 1.3, cu + 1.3, -9.2, -6.4, 3.4, 4.4 + rnd() * 0.8, c); }
        clBox(s, V, u - 9, u + 9, -10, -5.6, 3.3, 3.5, rgb01('#5b8fd6'));
        stool(u + rnd() * 6 - 3, -11.6, blue);
      }
    }
  }
}

/* ---------- the people at work ---------- */
function clDress(look, role) {
  if (role === 'bounce') { look.shirt = '#151515'; look.pants = '#151515'; look.hat = false; }
  else if (role === 'waiter') { look.shirt = '#f2f2ee'; look.pants = '#222222'; look.hat = false; }
  else if (role === 'greet') { look.shirt = pick(['#ff4fd8', '#c04dff', '#f2f2ee']); look.pants = '#151515'; }
  else if (role === 'vendor') { look.hat = Math.random() < 0.55; }
  return look;
}
function clAdd(V, role, u, w, a, o) {
  const [x, y] = clPt(V, u, w), p = spawnPedFree(x, y);
  p.state = 'job'; p.role = 'job'; p.x = x; p.y = y; p.a = a; p.phase = Math.random() * 6;
  p.job = Object.assign({ V, role, u, w, a, sit: false, mv: false, t: rr(1, 6), hx: x, hy: y }, o || {});
  clDress(p.look, role);
  if (role === 'party' || role === 'drink') { p.emo = 'happy'; p.emoT = rr(5, 30); }
  V.peds.push(p); CL.spawned++;
  if (V.residents && V.k!=='nv') residentBind(p);
  return p;
}
const clFaceTo = (V, u0, w0, u1, w1) => { const [ax, ay] = clPt(V, u0, w0), [bx, by] = clPt(V, u1, w1); return Math.atan2(by - ay, bx - ax); };
function clStaff(V) {
  const lo = typeof LOWEND !== 'undefined' && LOWEND, late = G.clock / 60 >= 20 || G.clock / 60 < 4;
  const outA = Math.atan2(V.ny, V.nx), inA = outA + Math.PI;
  if (V.tra) { pvStaff(V); return; }
  if (V.k === 'nv') { nvStaff(V); return; }
  if (V.home) { homeStaff(V); return; }
  if (V.big) { kcStaff(V); return; }
  if (V.store || V.inner) { plStaff(V); return; }
  if (V.wide) { pcStaff(V); return; }
  if (V.k === 'nhau' || V.k === 'cafe') {
    for (const T of V.tables) {
      if (Math.random() < (lo ? 0.4 : 0.1)) continue;
      const seats = [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]].filter((q, i) => i < 2 || Math.random() < (late ? 0.8 : 0.55));
      for (const [su, sw] of seats) clAdd(V, 'drink', T.u + su, T.w + sw, clFaceTo(V, T.u + su, T.w + sw, T.u, T.w), { sit: true, T, sy: V.k === 'cafe' ? CL_SIT_LOW : undefined });
    }
    clAdd(V, 'waiter', V.grill + 4, V.gw + 7, outA, { go: null });
    clAdd(V, 'cook', V.grill, V.gw - 4.2, outA);
    if (V.garden && !lo) clAdd(V, 'waiter', -10, -36, outA, { go: null });
  } else if (V.k === 'karaoke') {
    clAdd(V, 'greet', -11, -9.5, outA); clAdd(V, 'greet', 11, -9.5, outA);
    if (!lo) for (let k = 0; k < 3; k++) { const a = k * 2.1; clAdd(V, 'party', 24 + Math.cos(a) * 4, -5 + Math.sin(a) * 3, a + Math.PI); }
  } else if (V.k === 'dem') {
    for (const C of V.clubs) {
      clAdd(V, 'bounce', C.u - 6, -6, outA); clAdd(V, 'bounce', C.u + 6, -6, outA);
      const n = lo ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3), cu = C.u + rr(14, 22) * (Math.random() < 0.5 ? -1 : 1), cw = rr(-6, 1);
      for (let k = 0; k < n; k++) { const a = k / n * TAU + Math.random() * 0.4, pu = cu + Math.cos(a) * 4.5, pw = cw + Math.sin(a) * 3.5; clAdd(V, 'party', pu, pw, clFaceTo(V, pu, pw, cu, cw)); }
    }
  } else if (V.k === 'bar') {
    pcBarStaff(V);
    clAdd(V, 'tend', -28, -39.5, outA);
    clAdd(V, 'dj', 40, -43, outA, { y: 2.8 });
    clAdd(V, 'bounce', -17, V.hw + 3, outA); if (!lo) clAdd(V, 'bounce', 17, V.hw + 3, outA);
    const F = CL_BAR_FLOOR, nd = lo ? 3 : late ? 9 : 6;
    for (let k = 0; k < nd; k++) { const u = rr(F.u0 + 2, F.u1 - 2), w = rr(F.w0 + 2, F.w1 - 2); clAdd(V, 'dance', u, w, Math.random() * TAU, { dance: true, t: rr(0, 3) }); }
    for (const u of CL_BAR_STOOLS) if (Math.random() < (lo ? 0.35 : late ? 0.75 : 0.55)) clAdd(V, 'drink', u, -24, inA, { sit: true, hi: true });
    for (const [tu, tw] of CL_BAR_TABLES) {
      if (Math.random() < (lo ? 0.6 : 0.3)) continue;
      const n = 2 + Math.floor(Math.random() * 2);
      for (let k = 0; k < n; k++) { const a = k / n * TAU + Math.random() * 0.5, pu = tu + Math.cos(a) * 4.6, pw = tw + Math.sin(a) * 4.6; clAdd(V, 'party', pu, pw, clFaceTo(V, pu, pw, tu, tw)); }
    }
  } else if (V.k === 'cho') {
    for (const u of V.stalls) {
      if (Math.random() < (lo ? 0.5 : 0.2)) continue;
      clAdd(V, 'vendor', u, -11.6, outA, { sit: true });
      if (Math.random() < (lo ? 0.3 : 0.55)) clAdd(V, 'shop', u + rr(-5, 5), -3.2, inA);
    }
  }
}
// leave work: an ordinary passer-by from now on
function clQuit(p) {
  if (!p.job) return;
  const V = p.job.V;
  if (p.job.service) clServiceEnd(p.job.service);
  if (p.job.ben && V.order === p) V.order = null;
  p.job = null; V.coolT = 45; if (p.role === 'job') p.role = 'ped'; if (p.state === 'job') { p.state = 'return'; p.fx = p.x; p.fy = p.y; }
  const i = V.peds.indexOf(p); if (i >= 0) V.peds.splice(i, 1);
  CL.quit++;
}
function clDismiss(V) {
  for (const p of V.peds) if (p.job && p.job.service) clServiceEnd(p.job.service);
  for (const p of V.peds) { const i = peds.indexOf(p); if (i >= 0 && p.state === 'job') peds.splice(i, 1); else if (p.job) { p.job = null; if (p.role === 'job') p.role = 'ped'; } }
  V.peds.length = 0; V.live = false;
}
function clMoveTo(p, J, tx, ty, sp, dt) {
  sp = manPace(sp);
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 1.2) { J.mv = false; return true; }
  const st = Math.min(d, sp * dt); p.x += dx / d * st; p.y += dy / d * st; p.a = Math.atan2(dy, dx); p.phase += sp * dt * 0.17; J.mv = true;
  return false;
}
function clNearPlayer(p, r) { return P.active && !P.car && P.hp > 0 && dist2(p.x, p.y, P.x, P.y) < r * r; }
// One shared order per group. Only the waiter (or shopper) advances it.
// Stay on the original pedestrian jobs so closing, panic and seat requests
// interrupt the interaction without affecting purchases by the player.
function clServiceEnd(S) {
  for (const p of S.people) {
    const J=p.job;
    if (!J || J.service!==S) continue;
    J.service=J.attend=null;
    if (J.role==='guest') continue; // yielded a seat to the player
    J.mv=false; J.t=GAME_CONFIG.service.rest;
    if (p.act===J.serviceAct) { p.act=null; p.actT=0; }
    J.serviceAct=null;
  }
}
function clServicePose(p,act,target=null) {
  const J=p.job;
  J.attend=target; J.serviceAct=p.act=act;
  // pedMind clears short gestures. These belong to the order until its next step.
  p.actT=0;
  if (target && !J.sit) p.a=Math.atan2(target.y-p.y,target.x-p.x);
}
const CL_BARGAIN = [
  ['Bao nhiêu một cân đấy ạ?', 'Ba chục, lấy hai cân thì năm chục.'],
  ['Bớt cho tí đi, lấy cả túi mà.', 'Thôi được rồi, bán mở hàng đấy nhé.'],
];
const CL_BARGAIN_OLD = [['Bao nhiêu một cân?', 'Ba chục em ơi.']];
function clServiceStart(p,J) {
  const V=J.V, cfg=GAME_CONFIG.service;
  let guest, cook, path;
  if (J.role==='shop') {
    // Pick the vendor in front of the shopper, never a stall across the market.
    guest=V.peds.find(q=>q.state==='job' && q.job && q.job.role==='vendor' && !q.job.service &&
      dist2(q.x,q.y,p.x,p.y)<11*11);
    if (!guest) return false;
  } else {
    // Serve occupied tables in rotation. No extra patrons on mobile.
    const n=V.tables.length;
    for (let i=0;i<n;i++) {
      const index=((V.nextTable||0)+i)%n,T=V.tables[index];
      const seat=V.peds.find(q=>q.state==='job' && q.job && q.job.T===T && q.job.role==='drink' &&
        q.job.sit && q.job.u>T.u && !q.job.service && !(q.job.servedUntil>G.t));
      if (!seat) continue;
      cook=V.peds.find(q=>q.state==='job' && q.job && q.job.role==='cook' && !q.job.service &&
        (!T.F || Math.abs(q.job.u-T.F.u)<24));
      if (!cook) continue;
      guest=seat; V.nextTable=(index+1)%n;
      const u=cook.job.u, w=cook.job.w, aisle=V.wide || V.garden;
      // Follow the empty lane between rows, then turn in beside the stool.
      const lane=aisle ? w+9 : T.w+12.5;
      path=[clPt(V,u+(aisle?0:4),w+10),clPt(V,u+(aisle?0:4),lane),
            clPt(V,T.u+12,lane),clPt(V,T.u+12,T.w+6),clPt(V,T.u+6,T.w+6)];
      break;
    }
    if (!guest) return false;
  }
  const S={leader:p,guest,cook,people:cook?[p,guest,cook]:[p,guest],path,stage:cook?'approach':'ask',t:0};
  for (const q of S.people) q.job.service=S;
  if (cook) {
    S.index=1;
    clServicePose(p,'listen'); clServicePose(guest,'wave',p); clServicePose(cook,'cook');
  } else {
    const [ask,reply]=pedPair(p,guest,CL_BARGAIN,CL_BARGAIN_OLD);
    S.reply=reply;
    clServicePose(p,'talk',guest); clServicePose(guest,'listen',p);
    S.spoken=pedSay(p,ask,true);
    S.t=Math.max(cfg.order,S.spoken+GAME_CONFIG.streetLife.replyMin);
  }
  return true;
}
function clServiceTick(p,J,dt) {
  const S=J.service, V=J.V, cfg=GAME_CONFIG.service;
  if (S.people.some(q=>q.state!=='job' || !q.job || q.job.service!==S || q.job.go || q.job.role==='guest')) {
    clServiceEnd(S);
    return false;
  }
  if (p!==S.leader) return true;
  const g=S.guest, c=S.cook, cafe=V.k==='cafe';
  if ((S.t-=dt)>0) return true;
  const phase=(stage,time,a,b)=>{
    S.stage=stage; S.t=time;
    clServicePose(p,a,g); clServicePose(g,b,p);
  };
  if (!c) {
    if (S.stage==='ask') {
      const d=pedSay(g,S.reply,2,!S.spoken);
      phase('reply',Math.max(cfg.confirm,d),'listen','talk');
    } else if (S.stage==='reply') phase('pay',cfg.pay,'give','take');
    else if (S.stage==='pay') phase('collect',cfg.handoff,'take','serve');
    else clServiceEnd(S);
    return true;
  }
  const walk=(back,loaded)=>{
    const q=S.path[S.index];
    if (!clMoveTo(p,J,q[0],q[1],loaded?cfg.carry:cfg.walk,dt)) return false;
    S.index+=back?-1:1;
    return S.index<0 || S.index>=S.path.length;
  };
  switch (S.stage) {
    case 'approach':
      if (walk(false,false)) {
        phase('order',cfg.order,'listen','talk');
        S.spoken=benLine(g,cafe?'Cho em một ly cà phê sữa đá.':'Gọi thêm đĩa nữa đi!');
        S.t=Math.max(S.t,S.spoken+GAME_CONFIG.streetLife.replyMin);
      }
      break;
    case 'order':
      phase('confirm',cfg.confirm,'talk','listen');
      benLine(p,cafe && pedHasVoice(p,'Vâng, có ngay ạ.') ? 'Vâng, có ngay ạ.' : 'Có ngay ạ!',true,!S.spoken);
      break;
    case 'confirm':
      S.stage='pickup'; S.index=S.path.length-2;
      clServicePose(g,'text'); clServicePose(p,'listen'); clServicePose(c,cafe?'pour':'chop');
      break;
    case 'pickup':
      if (walk(true,false)) {
        S.stage='prep'; S.t=cfg.prep;
        clServicePose(p,'listen',c); clServicePose(c,cafe?'pour':'cook');
      }
      break;
    case 'prep':
      S.stage='load'; S.t=cfg.handoff;
      clServicePose(p,'take',c); clServicePose(c,cafe?'carryCup':'serve',p);
      break;
    case 'load':
      S.stage='deliver'; S.index=1;
      clServicePose(p,cafe?'carryCup':'serve'); clServicePose(g,'listen',p);
      clServicePose(c,'cook'); c.a=c.job.a;
      break;
    case 'deliver':
      if (walk(false,true)) phase('serve',cfg.handoff,cafe?'carryCup':'serve',cafe?'collectCup':'take');
      break;
    case 'serve':
      phase('pay',cfg.pay,'take','give'); break;
    case 'pay':
      S.stage='return'; S.index=S.path.length-2;
      clServicePose(p,'listen'); clServicePose(g,cafe?'drink':'eat');
      break;
    case 'return':
      if (walk(true,false)) {
        clServiceEnd(S);
        g.job.servedUntil=G.t+cfg.repeat;
        g.job.t=g.actT=cfg.meal; g.act=cafe?'drink':'eat';
        p.a=J.a;
      }
      break;
  }
  return true;
}
function clJob(p, dt) {
  const J = p.job; if (!J) { p.state = 'return'; return; }
  const V = J.V; J.t -= dt;
  if (!J.mv) p.phase += dt;
  if (J.ben) return benJob(p,J,dt);
  if (J.service && clServiceTick(p,J,dt)) return;
  if (p.resident && !J.service && residentJob(p,J,dt)) return;
  if (hmJob(p, J, dt) || plJob(p, J, dt) || pvJob(p, J, dt) || nvJob(p, J, dt) || kmJob(p, J, dt) || kqJob(p, J, dt) || nnJob(p, J, dt)) return;
  switch (J.role) {
    case 'drink': {
      const T = J.T;
      if (T && T.toastT <= 0) { p.act = 'wave'; p.actT = 1.3; p.emo = 'happy'; p.emoT = 6; if (T.lead === p) pedSay(p, 'clDzo', true); }
      else if (J.t <= 0) { J.t = rr(3, 8); const r = Math.random(); p.act = r < 0.55 ? 'talk' : r < 0.7 ? 'text' : r < 0.8 ? 'phone' : null; p.actT = J.t; if (p.act === 'talk' && Math.random() < (V.k === 'cafe' ? 0.35 : 0.25)) pedSay(p, V.k === 'cafe' ? 'clCafe' : 'clDrink'); }
      break;
    }
    case 'waiter': {
      if (!J.go) {
        if (J.t > 0) break;
        if (V.k==='nhau' || V.k==='cafe') {
          if (!clServiceStart(p,J)) J.t=GAME_CONFIG.service.rest;
          break;
        }
        const T = V.tables[Math.floor(Math.random() * V.tables.length)];
        J.go = Math.random() < 0.3 ? clPt(V, V.grill + 7, V.gw + 5) : clPt(V, T.u + rr(-3, 3), T.w + 8.5);
      }
      if (clMoveTo(p, J, J.go[0], J.go[1], 34, dt)) {
        J.go = null; J.t = rr(2, 5); p.a = Math.atan2(V.ny, V.nx) + Math.PI; p.act = 'talk'; p.actT = J.t * 0.8;
        if (Math.random() < 0.45) pedSay(p, 'clWaiter');
      }
      break;
    }
    case 'tend': {   // the bartender: walks along the counter, shakes a drink, talks to whoever sits there
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 18, dt)) { J.go = null; J.t = rr(2, 5); p.a = Math.atan2(V.ny, V.nx); p.act = Math.random() < 0.6 ? 'talk' : 'wave'; p.actT = J.t * 0.7; } break; }
      if (J.t <= 0) J.go = clPt(V, rr(-46, -10), -39.5);
      break;
    }
    case 'dj': if (J.t <= 0) { J.t = rr(1.5, 3.5); p.act = Math.random() < 0.55 ? 'fist' : Math.random() < 0.5 ? 'wave' : null; p.actT = J.t; p.emo = 'happy'; p.emoT = J.t + 1; if (Math.random() < 0.2) pedSay(p, 'clDj'); } break;
    case 'dance': if (J.t <= 0) { J.t = rr(4, 9); p.a += rr(-1.2, 1.2); p.emo = 'happy'; p.emoT = J.t + 1; if (Math.random() < 0.18) pedSay(p, 'clParty'); } break;
    case 'cook': if (J.t <= 0) { J.t = rr(2, 4); p.act = Math.random() < 0.5 ? 'talk' : null; p.actT = J.t; } break;
    case 'vendor': {
      if (J.t > 0) break;
      J.t = rr(4, 10); p.act = Math.random() < 0.5 ? 'talk' : 'wave'; p.actT = 1.8;
      if (Math.random() < 0.5 || clNearPlayer(p, 70)) pedSay(p, pedWithLine(p,'clVendor','Ơ, vào xem đi, lấy rẻ cho!'));
      break;
    }
    case 'shop': {
      if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 28, dt)) { J.go = null; J.t = rr(5, 12); p.a = Math.atan2(V.ny, V.nx) + Math.PI; clServiceStart(p,J); } break; }
      if (J.t <= 0) { const u = V.stalls[Math.floor(Math.random() * V.stalls.length)] + rr(-5, 5); J.go = clPt(V, u, -3.2); break; }
      if (Math.random() < dt * 0.12) { p.act = 'talk'; p.actT = 2.5; pedSay(p, 'clShop'); }
      break;
    }
    case 'greet': case 'bounce': {
      const near = clNearPlayer(p, J.role === 'greet' ? 60 : 38);
      if (near) { p.a = Math.atan2(P.y - p.y, P.x - p.x); if (J.t <= 0) { J.t = rr(5, 9); pedSay(p, J.role === 'greet' ? 'clGreet' : 'clBounce', true); if (J.role === 'greet') { p.act = 'wave'; p.actT = 1.6; } else { p.emo = 'angry'; p.emoT = 3; } } }
      else { if (Math.abs(p.a - J.a) > 0.01) p.a = J.a; if (J.t <= 0) { J.t = rr(4, 9); p.act = J.role === 'bounce' && Math.random() < 0.3 ? 'phone' : null; p.actT = 3; } }
      break;
    }
    case 'party': {
      if (J.t <= 0) { J.t = rr(3, 7); const r = Math.random(); p.act = r < 0.5 ? 'talk' : r < 0.65 ? 'phone' : r < 0.8 ? 'text' : 'wave'; p.actT = J.t; p.emo = 'happy'; p.emoT = J.t + 1; if (r < 0.5 && Math.random() < 0.3) pedSay(p, 'clParty'); }
      break;
    }
  }
}
// walkers step out toward the kerb past the tables of a quán nhậu
function clDetour(p) {
  xomDetour(p);
  for (const V of CL.V) {
    if ((V.k !== 'nhau' && V.k !== 'cafe') || V.park || V.big || V.wide || p.reg !== V.reg) continue;
    const ox = p.x - V.x, oy = p.y - V.y, w = ox * V.nx + oy * V.ny; if (Math.abs(w) > 2) continue;
    const u = Math.abs(ox * V.dx + oy * V.dy) - V.len / 2, k = u < 0 ? 1 : u > 14 ? 0 : 1 - u / 14;
    if (k > 0) { p.x += V.nx * 5.2 * k; p.y += V.ny * 5.2 * k; }
  }
}
function clTick(dt) {
  if (!CL.on) { benLifeTick(true); CL.n=0; for (const V of CL.V) if (V.live) clDismiss(V); return; }
  // toasts at each table of drinkers
  for (const V of CL.V) if (V.live && V.tables && V.k !== 'cafe') for (const T of V.tables) {
    if ((T.toastT -= dt) < -1.4) { T.toastT = rr(9, 22); T.lead = null; }
    else if (T.toastT <= 0 && !T.lead) { const ps = V.peds.filter(p => p.job && p.job.T === T); T.lead = ps[0] || 1; if (ps.length) CL.toasts++; }
  }
  if ((CL.t -= dt) > 0) return;
  CL.t = 0.5;
  const busy = ZG.on || HORDE.on || G.over;
  // a gun pointed at them: the workers drop everything and run
  if (typeof gunAiming === 'function' && gunAiming() && P.hp > 0) for (const V of CL.V) if (V.live && V.k !== 'qd' && !heiIn(V) && dist2(P.x, P.y, V.x, V.y) < 400 * 400) for (const p of V.peds.slice()) {
    const dx = p.x - P.x, dy = p.y - P.y, d2 = dx * dx + dy * dy; if (d2 > 200 * 200 || d2 < 1) continue;
    let da = Math.atan2(dy, dx) - P.aim; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) < 0.2 + 14 / Math.sqrt(d2)) { clQuit(p); p.state = 'run'; p.runT = rr(3, 5); p.fx = P.x; p.fy = P.y; p.panicT = 5; pedFright(p, P.x, P.y); }
  }
  let n = 0;
  for (const V of CL.V) {
    for (let k = V.peds.length - 1; k >= 0; k--) { const p = V.peds[k]; if (p.state !== 'job' || peds.indexOf(p) < 0) clQuit(p); }
    const d = dist(cam.x, cam.y, V.x, V.y), open = !busy && clOpen(V);
    if (V.live && (!open || d > (V.near ? V.near + 110 : CL_FAR))) clDismiss(V);
    else if (!V.live && open && d < (V.near || CL_NEAR)) { V.live = true; clStaff(V); }
    // everyone ran off: new people come back later, when nobody is looking
    else if (V.live && !V.peds.length && (V.coolT = (V.coolT || 0) - 0.5) <= 0 && !inView(V.x, V.y, 60)) clStaff(V);
    if (V.peds.length && V.coolT > 0) V.coolT -= 0.5;   // things calm down: guests come again
    clGuestTick(V);
    n += V.peds.length;
  }
  CL.n = n + benLifeTick(busy);
}

/* ---------- music through the walls (karaoke, clubs): made up here, no recordings ---------- */
const CL_PROG = [[110, 130.8, 164.8], [87.3, 110, 130.8], [130.8, 164.8, 196], [98, 123.5, 146.8]];
const CL_PENTA = [440, 493.9, 554.4, 659.3, 740, 880];
function clMusic(dt) {
  const c = AU.ctx; if (!c || !AU.sfx) return;
  let best = null, bd = 300;
  if (!ZG.on) for (const V of CL.V) if ((V.k === 'karaoke' || V.k === 'dem' || V.k === 'bar') && clOpen(V)) { const d = dist(cam.x, cam.y, V.x, V.y) - (V.k === 'bar' ? 80 : V.wide ? 130 : 0); if (d < bd) { bd = Math.max(0, d); best = V; } }
  if (!CL.mus) {
    if (!best) return;
    const lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.8; g.gain.value = 0;
    lp.connect(g); g.connect(AU.sfx);
    CL.mus = { lp, g, next: c.currentTime + 0.1, beat: 0, V: null };
  }
  const M = CL.mus, vol = best && !KARA.on ? 0.34 * Math.pow(1 - bd / 300, 1.6) * (P.car ? 0.6 : 1) : 0;
  M.g.gain.setTargetAtTime(vol, c.currentTime, 0.3); M.V = best;
  M.lp.frequency.setTargetAtTime(best && (bd < 60 || best.k === 'bar') ? (best.k === 'bar' ? 900 + 1300 * Math.max(0, 1 - bd / 200) : 1400) : 520, c.currentTime, 0.4);
  if (!best) { M.next = c.currentTime + 0.1; return; }
  const spb = 60 / 118;
  if (M.next < c.currentTime) M.next = c.currentTime + 0.05;
  while (M.next < c.currentTime + 0.6) {
    const t = M.next, b = M.beat, ch = CL_PROG[Math.floor(b / 4) % 4];
    const env = (o, g0, d0) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d0); o.connect(g); g.connect(M.lp); o.start(t); o.stop(t + d0 + 0.05); };
    const k = c.createOscillator(); k.type = 'sine'; k.frequency.setValueAtTime(120, t); k.frequency.exponentialRampToValueAtTime(42, t + 0.14); env(k, 0.9, 0.2);
    const bs = c.createOscillator(); bs.type = 'sawtooth'; bs.frequency.value = ch[0] / 2; env(bs, 0.22, spb * 0.45);
    if (b % 2 === 1) for (const f of ch) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f * 2; env(o, 0.06, spb * 0.6); }
    // somebody singing along, not quite in tune
    if (M.V.k === 'karaoke' && b % 8 < 6) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = CL_PENTA[(b * 7 + Math.floor(b / 8) * 3) % CL_PENTA.length] * (1 + (Math.random() - 0.5) * 0.04); o.detune.setValueAtTime(-40, t); o.detune.linearRampToValueAtTime(15, t + spb * 0.8); env(o, 0.05, spb * 0.9); }
    M.next += spb; M.beat++;
  }
}
function cityLifeUpdate(dt, rdt) { ktTick(dt); bcWorld(dt); troTick(dt); xomTick(dt); trTick(dt); lhTick(dt); cvTick(dt); cnTick(dt); aerTick(dt); ghoTick(dt); tnTick(dt); clTick(dt); placesTick(dt); kmTick(dt); btTick(dt); kqTick(dt); nnTick(dt); boatTick(dt); phTick(dt); s5Tick(dt); honTick(dt); tagTick(dt); seTick(dt); prTick(dt); cuuTick(dt); arrTick(dt); ddTick(dt); ruTick(dt); pcTick(dt); tvnTick(dt); tcTick(dt); dpTick(dt); clMusic(dt); hangoutUpdate(dt, rdt); homeTick(dt); phoVietUpdate(dt); nguoiVietUpdate(dt); tetUpdate(dt); }

/* ---------- map ---------- */
function drawCityLifeMap(c, pos, S0, u, mini, mapHit) {
  if (ZG.on) return;
  troMap(c, pos, S0, u, mini, mapHit); xomMap(c, pos, S0, u, mini, mapHit); ktMap(c, pos, S0, u, mini, mapHit); trMap(c, pos, S0, u, mini, mapHit); lhMapIcons(c, pos, S0, u, mini, mapHit); cvMap(c, pos, S0, u, mini, mapHit); cnMap(c, pos, S0, u, mini, mapHit); aerMap(c, pos, S0, u, mini, mapHit); ghoMap(c, pos, S0, u, mini, mapHit); tnMap(c, pos, S0, u, mini, mapHit); gtMap(c, pos, S0, u, mini, mapHit); btMapIcons(c, pos, S0, u, mini, mapHit); boatMap(c, pos, S0, u, mini, mapHit); honMap(c, pos, S0, u, mini, mapHit); ruMap(c, pos, S0, u, mini, mapHit); tagMap(c, pos, S0, u, mini, mapHit); seMap(c, pos, S0, u, mini, mapHit); prMap(c, pos, S0, u, mini, mapHit); cuuMap(c, pos, S0, u, mini, mapHit); ddMap(c, pos, S0, u, mini, mapHit); tcMap(c, pos, S0, u, mini, mapHit); dpMap(c, pos, S0, u, mini, mapHit);
  const seen = new Set();
  for (const V of CL.V) {
    if (V.k === 'choin' || ((V.tra || V.k === 'nv' && !V.K.tet) && !mini && MAPV.z < 2.5) || (V.K.tet && !TET.on)) continue;
    if (V.wide && V.st.V0 !== V) continue;   // one mark for the whole street
    if (V.k === 'cho') { if (seen.has(V.reg)) continue; seen.add(V.reg); }
    const [x0, y0] = V.k === 'cho' ? pos(V.reg.cx, V.reg.cy) : V.wide ? pos((V.st.x0 + V.st.x1) / 2, (V.st.y0 + V.st.y1) / 2) : pos(V.x, V.y);
    if (mini && (x0 < 0 || x0 > S0 || y0 < 0 || y0 > S0)) continue;
    const r = (mini ? 6 : 9) * u, open = clOpen(V);
    c.globalAlpha = open ? 1 : 0.55;
    c.fillStyle = 'rgba(12,10,16,0.82)'; c.beginPath(); c.arc(x0, y0, r, 0, TAU); c.fill();
    c.strokeStyle = V.K.col; c.lineWidth = 1.5 * u; c.stroke();
    c.font = Math.round(r * 1.15) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(V.K.icon, x0, y0 + 0.5 * u);
    c.globalAlpha = 1;
    if (mapHit) mapHit(x0, y0, 12 * u, V.name + (V.title && V.title !== V.name ? ' · ' + V.title : '') + ' · ' + (V.home ? 'vào chơi được' : (open ? 'đang mở cửa' : 'đóng cửa') + ' (' + V.K.open.map(([a, b]) => Math.floor(a) + 'h–' + Math.floor(b % 24) + 'h').join(', ') + ')'));
  }
}

// ----- Sinh hoạt quanh bãi xe Bến. The small groups use existing pedestrian
// physics, outfits, visible hand props and dialogue. They are deliberately
// separate from CL.V: no extra shop actions, payments or quest targets.
const BEN_CREWS = [
  ['coffee',2985,3667], ['gate',2966,3746], ['rice',2581,3705],
  ['garage',2581,3732], ['noodles',2562,3578]
].map(([k,x,y]) => ({ k,x,y,dx:1,dy:0,nx:0,ny:1,peds:[],alarm:0,coolT:0 }));
let benLastTick = 0;
function benShift(k,h) {
  if (k === 'gate') return 1;
  if (k === 'coffee') return h < 5.5 || h >= 23 ? 0 :
    (h < 9 || h >= 16 && h < 21) && !LOWEND ? 3 : 2;
  if (k === 'garage') return +(h >= 7 && h < 19);
  if (k === 'noodles') return +(h >= 5 && h < 11);
  return h >= 10 && h < 22 ? (h < 14 || h >= 17) && !LOWEND ? 2 : 1 : 0;
}
function benStand(V,i) {
  // Spawn, first refuge and a private walking lane for each shift.
  if (V.k === 'coffee') return [
    [2993,3667,2993,3703], [2936,3666,2921,3664], [2938,3692,2921,3698]
  ][i];
  if (V.k === 'gate') return [2966,3746.75,2965,3769];
  if (V.k === 'rice') return i ? [2587,3680,2585,3650] : [2580,3707,2581,3663];
  if (V.k === 'garage') return [2581,3728,2581,3782];
  return [2541,3575,2499,3575];
}
function benVacant(x,y,self) {
  if (solidAt(x,y) || circAt(x,y,2.1) || dist2(P.x,P.y,x,y)<7*7) return false;
  for (const v of vehicles) {
    if (v.ghost || v.boat || dist2(x,y,v.x,v.y)>10000) continue;
    const c=Math.cos(v.a),s=Math.sin(v.a),dx=x-v.x,dy=y-v.y;
    if (Math.abs(dx*c+dy*s)<v.d.L*0.5+4 && Math.abs(dy*c-dx*s)<v.d.W*0.5+4) return false;
  }
  for (const p of peds) if (p!==self && p.state!=='down' && dist2(p.x,p.y,x,y)<5.8*5.8) return false;
  return true;
}
function benHire(V,i) {
  const [x,y,rx,ry]=benStand(V,i);
  if (!benVacant(x,y)) return;
  const gate=V.k==='gate', cafe=V.k==='coffee', staff=gate || !i && (cafe || V.k==='rice' || V.k==='garage');
  const p=clAdd(V,'ben',x-V.x,y-V.y,gate || staff ? Math.PI : 0,
    {ben:true,slot:i,stage:'start',t:0,sit:gate,sy:CL_SIT_CH,rx,ry});
  if (cafe) {
    // Regulars share a counter at arm's length. Keep their scans and outfits distinct.
    p.look.rpn=['lan','manuel','claudia'][i];
    p.vk=['F','M','D'][i];
    p.look.rp=undefined;
    if (i) p.look.shirt=i===1?'#2d5767':'#a35a38';
    else p.look.uni=true;
  }
  if (staff) {
    p.look.hat=false;
    p.look.shirt=gate?'#425e73':cafe?'#f4e2be':V.k==='rice'?'#bd6f41':'#35475f';
    p.look.pants='#263443';
  }
}
function benPhase(p,stage,seconds,act) {
  const J=p.job;
  J.stage=stage; J.t=seconds; J.mv=false;
  p.act=act; p.actT=seconds+0.12;
}
function benLine(p,key,reply=false,silent=false) {
  if (dist2(p.x,p.y,P.x,P.y)<115*115 && !CUT.on) return pedSay(p,key,reply?2:false,silent);
  return 0;
}
function benAlarm(V,x,y,hard) {
  // A fresh disturbance extends the wait. Do not rewind people to the counter.
  V.ax=x; V.ay=y;
  V.alarm=Math.max(V.alarm,G.t+(hard?10:5));
  V.order=null;
  for (const p of V.peds) {
    if (p.state!=='job' || !p.job) continue;
    const J=p.job;
    J.sit=false;
    if (J.stage==='flee' || J.stage==='hide' || J.stage==='startle') continue;
    benPhase(p,'startle',0.22+0.12*J.slot,hard?'cower':'cover');
    p.emo=hard?'scared':'surprised'; p.emoT=hard?7:3;
    if (V.peds[0]===p) benLine(p,hard?'scared':'surprised');
  }
}
function benCrash(impact,x,y) {
  if (impact<105 || !benWeight(x,y)) return;
  for (const V of BEN_CREWS) if (V.peds.length && dist2(x,y,V.x,V.y)<155*155) benAlarm(V,x,y,impact>225);
}
function benLifeTick(busy) {
  const clear=busy || !CL.on || !P.active || G.state!=='play' || !benWeight(P.x,P.y);
  const reset=G.t<benLastTick; benLastTick=G.t;
  let count=0;
  for (const V of BEN_CREWS) {
    if (reset) { clDismiss(V); V.alarm=0; V.coolT=0; }
    if (V.order && !V.peds.includes(V.order)) V.order=null;
    if (V.coolT>0) V.coolT-=0.5;
    for (const p of V.peds.slice()) {
      if (!peds.includes(p) || p.state!=='job' || !p.job) {
        if (V.order===p) V.order=null;
        if (p.state==='down') benAlarm(V,p.x,p.y,true);
        if (p.job) clQuit(p); else V.peds.splice(V.peds.indexOf(p),1);
      }
    }
    const cap=clear || dist2(cam.x,cam.y,V.x,V.y)>600*600 ? 0 : benShift(V.k,G.clock/60);
    if (!cap) {
      if (V.peds.length) clDismiss(V);
      V.order=null;
      continue;
    }
    const close=dist2(P.x,P.y,V.x,V.y)<135*135;
    if (close && (VO.mv || P.swingT>0)) benAlarm(V,P.x,P.y,true);
    if (P.hp>0 && gunAiming() && dist2(P.x,P.y,V.x,V.y)<200*200 &&
        Math.abs(wrapAng(Math.atan2(V.y-P.y,V.x-P.x)-P.aim))<0.3) benAlarm(V,P.x,P.y,true);
    for (const p of V.peds.slice()) {
      if (p.job.slot>=cap && !inView(p.x,p.y,24)) {
        if (V.order===p) V.order=null;
        V.peds.splice(V.peds.indexOf(p),1);
        peds.splice(peds.indexOf(p),1);
      }
    }
    if (G.t>V.alarm && V.coolT<=0 && !(G.fightT>G.t && close)) {
      for (let i=0;i<cap;i++) if (!V.peds.some(p=>p.job.slot===i)) benHire(V,i);
    }
    count+=V.peds.length;
  }
  return count;
}
// A blocked pedestrian waits for the vehicle or passer-by instead of phasing
// through it. Curated lanes stay away from parking bays and the opening fight.
function benGo(p,x,y,dt,fast=false) {
  const J=p.job, dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
  if (d<1.1) { J.mv=false; return true; }
  const sp=fast?67:G.rain>0.45?26:17;
  const step=Math.min(1,manPace(sp)*dt/d);
  if (!benVacant(p.x+dx*step,p.y+dy*step,p)) { J.mv=false; return false; }
  return clMoveTo(p,J,x,y,sp,dt);
}
function benJob(p,J,dt) {
  const V=J.V, s=J.stage, i=J.slot;
  const look=(x,y)=>{p.a=wrapAng(p.a+clamp(wrapAng(Math.atan2(y-p.y,x-p.x)-p.a),-dt*5,dt*5));};
  if (s==='startle') {
    look(V.ax,V.ay);
    if (J.t<=0) benPhase(p,'flee',12,null);
    return;
  }
  if (s==='flee') {
    if (benGo(p,J.rx,J.ry,dt,true) || J.t<=0) benPhase(p,'hide',4,i?'cower':'phone');
    return;
  }
  if (s==='hide') {
    look(V.ax,V.ay);
    if (G.t>=V.alarm && J.t<=0) benPhase(p,'return',10,null);
    return;
  }
  if (s==='return') {
    if (benGo(p,J.hx,J.hy,dt)) benPhase(p,'start',0,null);
    return;
  }
  if (V.k==='gate') {
    J.sit=true; look(P.x,P.y);
    if (J.t<=0) benPhase(p,'watch',6,dist2(P.x,P.y,p.x,p.y)<80*80?'wave':G.clock>=1320 || G.clock<330?'phone':'text');
    return;
  }
  if (V.k==='coffee') {
    if (!i) {
      if (V.order) look(V.order.x,V.order.y); else look(2977,3666);
      if (!V.order && J.t<=0) benPhase(p,'prep',4,s==='prep' && p.act==='cook'?'text':'cook');
      return;
    }
    const worker=V.peds.find(q=>q.state==='job' && q.job && !q.job.slot);
    const table=i===1?3640:3700;
    if (!worker) { if (V.order===p) V.order=null; benPhase(p,'return',1,null); return; }
    if (s==='start') benPhase(p,'browse',i===1?1.5:5,'text');
    else if (s==='browse') {
      look(worker.x,worker.y);
      if (J.t<=0 && !V.order) { V.order=p; benPhase(p,'approach',8,null); }
    } else if (s==='approach') {
      if (benGo(p,2976,3667,dt)) {
        benPhase(p,'order',2.2,'talk'); benPhase(worker,'listen',2.2,'talk');
        look(worker.x,worker.y);
        const d=benLine(p,'Cho em một ly cà phê sữa đá.');
        J.t=worker.job.t=Math.max(J.t,d);
      } else if (J.t<=0) { V.order=null; benPhase(p,'return',4,null); }
    } else if (s==='order' && J.t<=0) {
      benPhase(p,'pay',1.65,'give'); benPhase(worker,'receive',1.65,'take');
    } else if (s==='pay' && J.t<=0) {
      benPhase(p,'collect',1.55,'take'); benPhase(worker,'pour',1.55,'serve');
      benLine(worker,'Cà phê của em đây!');
    } else if (s==='collect' && J.t<=0) benPhase(p,'carry',10,'serve');
    else if (s==='carry') {
      if (benGo(p,2976,table,dt) || J.t<=0) {
        V.order=null; benPhase(p,'break',9,'drink');
      }
    } else if (s==='break') {
      look(2983,table);
      if (J.t<=0) benPhase(p,'leave',8,null);
    } else if (s==='leave' && benGo(p,J.hx,J.hy,dt)) benPhase(p,'browse',7,'phone');
    return;
  }
  if (V.k==='rice' && !i) {
    look(2574,3707);
    if (J.t<=0) benPhase(p,'kitchen',4,p.act==='chop'?'cook':'chop');
    return;
  }
  if (V.k==='garage') {
    look(2574,p.y);
    if (s==='start' || s==='sweep' && J.t<=0) { J.goal=p.y<3734?3743:3728; benPhase(p,'walk',5,null); }
    if (s==='walk' && benGo(p,2581,J.goal,dt)) {
      J.goal=p.y<3734?3743:3728; benPhase(p,'sweep',5,'sweep');
    }
    return;
  }
  const noodles=V.k==='noodles', x=noodles?2562:2581, y=noodles?3578:3698;
  if (s==='start') benPhase(p,'visit',8,null);
  else if (s==='visit' && benGo(p,x,y,dt)) benPhase(p,'pay',2,'give');
  else if (s==='pay') {
    look(noodles?x:2574,noodles?3586:y);
    if (J.t<=0) benPhase(p,'meal',10,'eat');
  } else if (s==='meal' && J.t<=0) benPhase(p,'return',6,null);
}
// ----- End of Bến routines
