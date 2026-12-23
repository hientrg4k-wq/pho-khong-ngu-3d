'use strict';
/* =====================================================================
   PHỐ ĐÈN ĐỎ, PHỐ ẨM THỰC, BAR NGOÀI TRỜI (người dùng yêu cầu: mỗi phố trùm lên một cung đường, nhà thụt
   sâu vào trong, vỉa hè rộng để bày bàn ghế ra ngoài; quán bar ngoài trời đặc sắc hơn).
   PC_ST: hai con phố, mỗi phố hai ô phố liền nhau, làm cả hai bên đường. File này chạy sau khi mọi thứ đã
   đặt xong (không đụng thứ tự srand): lùi mặt nhà vào PC_SB rồi đặt mỗi bên của mỗi ô một CL.V (V.wide,
   V.fw = mặt nhà mới tính theo w của clPt). Phố đèn đỏ là phố bar, sàn nhảy: nhân viên đứng cửa mời khách
   là người lớn, ăn mặc kín đáo; không có nội dung người lớn.
   ===================================================================== */
const PC_SB = 40, PC_FW = -PW - PC_SB;
const PC_ST = [
  { k: 'dem', name: 'PHỐ ĐÈN ĐỎ', x0: 506, x1: 1254, y0: 3894, y1: 4026, col: '#ff3b3b' },
  { k: 'nhau', name: 'PHỐ ẨM THỰC', x0: 66, x1: 814, y0: 2574, y1: 2706, col: '#ffb347' },
];
const PC_K = {
  dem: Object.assign({}, CL_KINDS.dem, { open: [[18, 28]] }),
  nhau: Object.assign({}, CL_KINDS.nhau, { name: 'PHỐ ẨM THỰC', icon: '🍜', open: [[6, 26]] }),
};
const PC_CLUB = [['BAR TRĂNG', '#ff3b6b'], ['CLUB 88', '#c04dff'], ['BIA TƯƠI', '#ffcc33'], ['LOUNGE', '#33d6ff'], ['VŨ TRƯỜNG', '#ff4fd8'], ['PUB PHỐ', '#7bd88f'], ['COCKTAIL', '#45e0ff'], ['DISCO', '#ff8a2a'],
  ['BAR HẺM', '#ff3b3b'], ['NEON CLUB', '#45e0ff'], ['BAR ĐÊM', '#c04dff'], ['SÀN NHẢY', '#ffd34d'], ['RƯỢU & NHẠC', '#ff4fd8'], ['BAR MÈO ĐEN', '#33d6ff'], ['CLUB ĐỎ', '#ff2a4a'], ['TẦNG THƯỢNG', '#7bd88f']];
// each kitchen: its sign, its dish, price, share of health given back, the colour of the front
const PC_FOOD = [['PHỞ BÒ', 'Bát phở bò tái', 50000, 0.5, '#c9302c'], ['BÚN CHẢ', 'Suất bún chả nướng than', 55000, 0.55, '#e07b2a'], ['ỐC LUỘC', 'Đĩa ốc luộc sả ớt', 60000, 0.35, '#2a8f8a'],
  ['LẨU THÁI', 'Nồi lẩu chua cay', 150000, 1, '#d0342c'], ['BÁNH XÈO', 'Bánh xèo giòn', 45000, 0.4, '#e0b23a'], ['CHÈ', 'Cốc chè thập cẩm', 25000, 0.25, '#b04fa0'],
  ['NƯỚNG', 'Xiên nướng than hoa', 70000, 0.5, '#a8341f'], ['HẢI SẢN', 'Đĩa hải sản tươi', 180000, 1, '#1f6fa8'], ['BÁNH CUỐN', 'Đĩa bánh cuốn nóng', 35000, 0.35, '#5a9a4a'],
  ['CƠM TẤM', 'Đĩa cơm tấm sườn', 45000, 0.5, '#d9822b'], ['MÌ VẰN THẮN', 'Bát mì vằn thắn', 50000, 0.5, '#c23a5a'], ['BÚN ĐẬU', 'Mẹt bún đậu', 50000, 0.45, '#7a9a3a']];
const PC = { V: [], posts: [], t: 0, jet: 0 };
const pcNight = () => R3.night > 0.25;

/* ---------- placement: at load, after everything else has its place ---------- */
(() => {
  let nc = 0, nf = 0, first = CL.V.find(V => V.k === 'dem');
  for (const S of PC_ST) {
    // the row of houses on both sides steps back; the solid ground under them too
    const inX = o => o.x1 > S.x0 && o.x0 < S.x1;
    for (const b of buildings) {
      if (!inX(b) || b.y1 - b.y0 < PC_SB + 12) continue;
      const was = { y0: b.y0, y1: b.y1, sign: b.sign };
      if (b.front === 'S' && b.y1 === S.y0) b.y1 -= PC_SB; else if (b.front === 'N' && b.y0 === S.y1) b.y0 += PC_SB; else continue;
      b.sb = was; b.sign = null; b.quiet = true;   // (the new fronts carry their own boards)
      const h = b.y1 - b.y0; for (const d of b.det || []) if (d.y !== undefined) { d.y = clamp(d.y, 4, Math.max(4, h - 8)); if (d.t === 'solar') { d.y = 3; d.h = Math.min(d.h, h - 6); } }
    }
    for (const o of solids) if (!o.ob && inX(o) && o.x1 - o.x0 < 330) { if (o.y1 === S.y0 && o.y1 - o.y0 > PC_SB + 6) o.y1 -= PC_SB; else if (o.y0 === S.y1 && o.y1 - o.y0 > PC_SB + 6) o.y0 += PC_SB; }
    const regs = [...new Set(regions.filter(r => r.type === 'block' && r.in.x0 >= S.x0 - 1 && r.in.x1 <= S.x1 + 1 && (r.in.y1 === S.y0 || r.in.y0 === S.y1)))];
    for (const r of regs) {
      const up = r.in.y1 === S.y0, dx = up ? -1 : 1, V = { k: S.k, K: PC_K[S.k], name: S.name, title: S.name, x: (r.in.x0 + r.in.x1) / 2, y: up ? S.y0 + PW : S.y1 - PW, dx, dy: 0, nx: 0, ny: -dx, len: r.in.x1 - r.in.x0, reg: r, peds: [], live: false, wide: true, fw: PC_FW, near: 440, st: S, tables: [] };
      V.face = CL_FACE(V.nx, V.ny);
      if (S.k === 'dem') {
        V.clubs = [-114, -38, 38, 114].map(u => { const c = PC_CLUB[nc++ % PC_CLUB.length]; return { u, t: c[0], c: c[1] }; });
        for (const C of V.clubs) for (const s of [-1, 1]) V.tables.push({ u: C.u + s * 23, w: -30, toastT: 4 + C.u % 7, C });
        V.grill = 0; V.gw = -44;
      } else {
        V.shops = [-102, 0, 102].map(u => { const f = PC_FOOD[nf++ % PC_FOOD.length]; return { u, t: f[0], dish: f[1], p: f[2], h: f[3], c: f[4] }; });
        for (const F of V.shops) for (const w of [-33, -17]) for (const q of [-36, -12, 12, 36]) V.tables.push({ u: F.u + q, w, toastT: 4 + (q + 40) % 9, F });
        V.grill = V.shops[1].u; V.gw = -46;
      }
      if (S.k === 'dem' && first) { for (const q of ['garden', 'park', 'hw']) delete first[q]; const o = lights.find(l => l.x === first.x && l.y === first.y); if (o) lights.splice(lights.indexOf(o), 1); Object.assign(first, V); PC.V.push(first); first = null; }
      else { CL.V.push(V); PC.V.push(V); }
      if (!S.V0) S.V0 = PC.V[PC.V.length - 1];
      if (S.k !== 'dem') { const [x, y] = clPt(V, 0, -34); lights.push({ x, y, r: 70, warm: true }); }
    }
    // poles at the kerb that carry the strings over the road, the two gates
    for (let x = S.x0 + 26; x < S.x1; x += 58) {
      if (roadDist && x > S.x0 + 300 && x < S.x1 - 300) continue;   // the crossing in the middle
      let X = x; for (let k = 0; k < 6 && [S.y0 + 20, S.y1 - 20].some(y => circAt(X, y, 5)); k++) X += 6;
      PC.posts.push({ S, x: X }); for (const y of [S.y0 + 20, S.y1 - 20]) addCirc(X, y, 1.4, 'post');
    }
    for (let k = PV.banners.length - 1; k >= 0; k--) { const b = PV.banners[k]; if (b.x > S.x0 - 5 && b.x < S.x1 + 5 && b.y > S.y0 && b.y < S.y1) PV.banners.splice(k, 1); }   // the lanterns take their place
    S.gates = [S.x0 + 6, S.x1 - 6]; for (const x of S.gates) for (const y of [S.y0 + 16, S.y1 - 16]) addCirc(x, y, 2.6, 'post');
  }
  // the fire dancer's ring and the sofas of the open-air bar in the park
  const B = CL.V.find(V => V.k === 'bar' && V.park); PC.bar = B;
})();

/* ---------- meshes ---------- */
function buildPhoChoi() {
  const rnd = mulberry32(8123), dark = rgb01('#1a171c'), steel = rgb01('#6f7478'), wood = rgb01('#6b4228'), cream = rgb01('#f2e8d2');
  for (const V of PC.V) {
    const S = V.st, dem = V.k === 'dem', up = V.ny > 0, at = u => chunkAt(...clPt(V, u, -30));
    const B = (kind, u0, u1, w0, w1, y0, y1, c, top) => clBox(at((u0 + u1) / 2).g[kind], V, u0, u1, w0, w1, y0, y1, c, top);
    const cy = (kind, u, w, y0, y1, r, c, n) => { const [x, z] = clPt(V, u, w); at(u).g[kind].cyl(x, z, y0, y1, r, n || 8, c); }, ic = (kind, u, y, w, r, c, sy) => { const [x, z] = clPt(V, u, w); at(u).g[kind].ico(x, y, z, r, c, sy || 1); };
    const sign = (t, c, u, len, w, y) => clSignAt(at(u), V, t, c, 'shop', u - len / 2, u + len / 2, w, y, 0, false);
    // the wide pavement where the houses stood: slabs in two shades
    const L = V.len / 2, a = dem ? ['#3a3640', '#45404d'] : ['#b9a58c', '#a8927a'];
    for (let u = -L, i = 0; u < L - 1; u += 22, i++) for (let w = PC_FW, j = 0; w < -PW + 1; w += 20, j++) B('solid', u, Math.min(L, u + 22), w, Math.min(-PW + 1, w + 20), 0, 0.12, rgb01(a[(i + j) % 2]));
    B('solid', -L, L, -13, -12.2, 0, 0.2, dem ? rgb01('#8e1b2a') : rgb01('#8a5a34'));
    if (dem) for (const C of V.clubs) {
      // a dark front with a lit door, a canopy, neon tubes and the sign above
      const c = rgb01(C.c), c2 = rgb01(pickR(rnd, ['#ff4fd8', '#45e0ff', '#ffd34d', '#ff3b3b'])), H = 40 + rnd() * 16, W = 36, f = PC_FW;
      B('solid', C.u - W, C.u + W, f - 1, f + 1.4, 0, H, rgb01(pickR(rnd, ['#1b1622', '#221a1f', '#161b24', '#241620'])));
      B('nglow', C.u - 7, C.u + 7, f + 1.4, f + 1.6, 0.3, 20, [c[0] * 0.35, c[1] * 0.35, c[2] * 0.35]); B('solid', C.u - 0.3, C.u + 0.3, f + 1.6, f + 1.9, 0.3, 20, dark); for (const s of [-1, 1]) B('glow', C.u + s * 1.4 - 0.25, C.u + s * 1.4 + 0.25, f + 1.6, f + 2.4, 8, 12, rgb01('#e0b040'));
      for (const s of [-1, 1]) B('nglow', C.u + s * 8.2 - 0.5, C.u + s * 8.2 + 0.5, f + 1.4, f + 2.4, 0, 21, c);
      B('solid', C.u - 13, C.u + 13, f + 1, f + 14, 21.4, 22.8, dark); for (const [p, q, r, s] of [[-13, 13, 14, 14.4], [-13.4, -13, 1.4, 14.4], [13, 13.4, 1.4, 14.4]]) B('nglow', C.u + p, C.u + q, f + r, f + s, 21.6, 22.6, c2);
      sign(C.t, C.c, C.u, 44, f + 1.8, 25);
      // tubes round the front, and a pattern of its own on each side of the door
      B('nglow', C.u - W + 1, C.u + W - 1, f + 1.4, f + 2, H - 1.4, H - 0.6, c); for (const s of [-1, 1]) B('nglow', C.u + s * (W - 1.4) - 0.4, C.u + s * (W - 1.4) + 0.4, f + 1.4, f + 2, 1, H - 1, c2);
      const pat = Math.floor(rnd() * 3); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
        if (pat === 0) B('nglow', C.u + s * (13 + k * 4) - 0.35, C.u + s * (13 + k * 4) + 0.35, f + 1.4, f + 1.9, 3, 6 + k * 3.4, k % 2 ? c : c2);
        else if (pat === 1) B('nglow', C.u + s * 22 - 8 + k, C.u + s * 22 + 8 - k, f + 1.4, f + 1.9, 3 + k * 4, 3.7 + k * 4, k % 2 ? c2 : c);
        else ic('nglow', C.u + s * (14 + k * 4.2), 11 + Math.sin(k * 1.3) * 6, f + 1.8, 1.1, k % 2 ? c : c2);
      }
      // windows of a warm room upstairs, red lanterns under the canopy
      if (H > 47) for (const s of [-1, 1]) { B('nglow', C.u + s * 28 - 4, C.u + s * 28 + 4, f + 1.4, f + 1.6, 31, 40, rgb01('#8a5a2a')); B('solid', C.u + s * 28 - 0.25, C.u + s * 28 + 0.25, f + 1.6, f + 1.9, 31, 40, dark); B('solid', C.u + s * 28 - 4.4, C.u + s * 28 + 4.4, f + 1.6, f + 1.9, 35.2, 35.8, dark); }
      for (const s of [-1, 1]) { ic('nglow', C.u + s * 11, 18.6, f + 12, 1.7, rgb01('#ff2a2a'), 1.25); cy('solid', C.u + s * 11, f + 12, 20.6, 21.5, 0.15, dark, 4); }
      // the carpet, the rope, the boards
      B('solid', C.u - 5, C.u + 5, f + 1.4, -15, 0.12, 0.3, rgb01('#8e1b2a')); for (const s of [-1, 1]) { for (const w of [-46, -37, -28]) cy('solid', C.u + s * 6.4, w, 0, 9, 0.35, rgb01('#c9a54a'), 6); B('solid', C.u + s * 6.4 - 0.2, C.u + s * 6.4 + 0.2, -46, -28, 7.2, 7.8, rgb01('#9b1b2a')); }
      // terrace: a glowing table with four stuffed chairs, a gas heater, a neon palm at the kerb side
      for (const T of V.tables) if (T.C === C) { cy('solid', T.u, T.w, 0.1, 4.4, 0.7, dark); cy('nglow', T.u, T.w, 4.4, 5, 2.9, c2, 12); for (let q = 0; q < 4; q++) cy('glow', T.u + Math.cos(q * 1.7) * 1.7, T.w + Math.sin(q * 1.7) * 1.7, 5, 6.4, 0.36, rgb01(['#e6b23a', '#d8e8f0', '#e0503a', '#7bd88f'][q]), 6);
        for (const [su, sw] of [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]]) { const sc = rgb01('#5a1830'); B('solid', T.u + su - 2.1, T.u + su + 2.1, T.w + sw - 2.1, T.w + sw + 2.1, 0.12, 2.6, sc); const bu = Math.sign(su) * 1.9, bw = Math.sign(sw) * 1.9; B('solid', T.u + su + (su ? bu - 0.3 : -2.1), T.u + su + (su ? bu + 0.3 : 2.1), T.w + sw + (sw ? bw - 0.3 : -2.1), T.w + sw + (sw ? bw + 0.3 : 2.1), 2.6, 6.4, sc); } }
      pcPalm(V, C.u + 38 * (C.u > 100 ? -1 : 1), -17, 24 + rnd() * 6, c, c2);
      { const u = C.u - 33; B('solid', u - 3, u + 3, -18.4, -17.8, 0.1, 9, dark); B('nglow', u - 2.6, u + 2.6, -17.8, -17.6, 1.6, 8.4, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5]); for (let k = 0; k < 4; k++) B('glow', u - 1.8, u + 1.8 - k * 0.5, -17.6, -17.5, 2.4 + k * 1.5, 2.9 + k * 1.5, cream); }
    } else for (const F of V.shops) {
      // an open kitchen across the front: tiled wall, shelves, counter with a glass case, pots, an awning, the sign
      const c = rgb01(F.c), f = PC_FW, H = 36 + rnd() * 10, W = 50.5;
      B('solid', F.u - W, F.u + W, f - 1, f + 1, 0, H, rgb01(pickR(rnd, ['#e9dcc0', '#dfe6df', '#efe0cf', '#e3d6c6']))); B('solid', F.u - W, F.u + W, f + 1, f + 1.2, 0, 6, c);
      B('nglow', F.u - 22, F.u + 22, f + 1.2, f + 1.4, 7, 20, rgb01('#c98a3a')); for (const y of [10, 15]) { B('solid', F.u - 22, F.u + 22, f + 1.4, f + 3.2, y, y + 0.4, wood); for (let k = 0; k < 14; k++) cy('solid', F.u - 20 + k * 3, f + 2.3, y + 0.4, y + 2.2 + rnd() * 1.4, 0.8, rgb01(pickR(rnd, ['#d9d4c4', '#b8562f', '#5a8f5a', '#e0b23a', '#8a5a34'])), 6); }
      B('solid', F.u + 31, F.u + 41, f + 1, f + 1.4, 0, 19, wood); B('nglow', F.u + 32, F.u + 40, f + 1.4, f + 1.5, 9, 18, rgb01('#c98a3a'));   // the door inside
      B('solid', F.u - 24, F.u + 24, -47, -43, 0.1, 9, c); B('solid', F.u - 24.4, F.u + 24.4, -47.4, -42.6, 9, 9.7, steel);
      B('glow', F.u - 23, F.u - 6, -46.6, -43.4, 9.7, 10, rgb01('#fff1c8')); for (let k = 0; k < 5; k++) { B('solid', F.u - 22 + k * 3.3, F.u - 20 + k * 3.3, -46, -44, 10, 11.4 + rnd(), rgb01(pickR(rnd, ['#c96a3a', '#6fae4a', '#e8d8b0', '#d0342c', '#e0b23a']))); } for (const u of [-23, -5.6]) B('solid', F.u + u - 0.2, F.u + u + 0.2, -46.8, -43.2, 9.7, 15, steel); B('solid', F.u - 23.2, F.u - 5.4, -46.8, -43.2, 15, 15.4, steel);
      for (const [u, r] of [[4, 2.6], [11, 3], [18, 2.4]]) { cy('solid', F.u + u, -45, 9.7, 13.4, r, rgb01('#b9bec4'), 12); cy('solid', F.u + u, -45, 13.4, 13.7, r * 0.92, u === 11 ? rgb01('#a8341f') : rgb01('#c9a45a'), 12); cy('nglow', F.u + u, -45, 9.5, 9.8, r + 0.4, rgb01('#ff7a2a'), 10); }
      { const n = 12, w0 = f + 1, w1 = f + 13; for (let k = 0; k < n; k++) { const u0 = F.u - 46 + k * 92 / n, u1 = u0 + 92 / n, [ax, az] = clPt(V, u0, w0), [bx, bz] = clPt(V, u1, w0), [cx, cz] = clPt(V, u1, w1), [ex, ez] = clPt(V, u0, w1), col = k % 2 ? cream : c, g = at(F.u).g.solid; g.quad([ax, 25, az], [bx, 25, bz], [cx, 20.6, cz], [ex, 20.6, ez], [0, 1, 0], col, null); g.quad([ex, 20.5, ez], [cx, 20.5, cz], [bx, 24.9, bz], [ax, 24.9, az], [0, -1, 0], shade(col, 0.8), null); B('solid', u0, u1, w1 - 0.2, w1, 18.8, 20.7, col); } }
      sign(F.t, F.c, F.u, 40, f + 1.6, 26.5);
      for (let u = -44; u <= 44; u += 11) { ic('nglow', F.u + u, 17.2, f + 12, 1.35, rgb01(Math.round(u / 11) % 2 ? '#ff5a2a' : '#ffc24a'), 1.2); }
      // tables with red and blue stools, bowls, chopsticks; parasols over half of the outer row
      for (const T of V.tables) if (T.F === F) {
        const tc = rnd() < 0.5 ? steel : rgb01(pickR(rnd, ['#2f6fd6', '#d63a2f', '#3c9a5f'])); B('solid', T.u - 3.6, T.u + 3.6, T.w - 3.6, T.w + 3.6, 4, 4.5, tc); for (const [p, q] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) B('solid', T.u + p - 0.25, T.u + p + 0.25, T.w + q - 0.25, T.w + q + 0.25, 0, 4, steel);
        const sc = rgb01(rnd() < 0.55 ? '#d63a2f' : '#2f6fd6'); for (const [su, sw] of [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]]) { B('solid', T.u + su - 1.3, T.u + su + 1.3, T.w + sw - 1.3, T.w + sw + 1.3, 0, 2.2, sc); B('solid', T.u + su - 1.7, T.u + su + 1.7, T.w + sw - 1.7, T.w + sw + 1.7, 2.2, 2.7, sc); }
        for (const [p, q] of [[-2, -1], [2, 1], [0.2, -2.2], [-0.4, 2.2]]) { cy('solid', T.u + p, T.w + q, 4.5, 5.2, 0.95, cream, 8); cy('solid', T.u + p, T.w + q, 5.2, 5.3, 0.75, rgb01(pickR(rnd, ['#c96a3a', '#6fae4a', '#e0b23a'])), 8); } cy('solid', T.u, T.w, 4.5, 6, 0.5, rgb01('#e0503a'), 6);
        if (T.w > -20 && Math.abs(T.u - F.u) > 20) { const [x, y] = clPt(V, T.u, T.w); cy('solid', T.u, T.w, 4.5, 21, 0.3, cream, 6); UMB.push({ x, y, z: 19, s: 1, c: Math.floor(rnd() * 5), a: T.u }); }
      }
      { const u = F.u + 47.5; B('solid', u - 1.2, u + 1.2, -20, -12.6, 0.1, 9, wood); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) B('glow', u + s * 1.25 - 0.05, u + s * 1.25 + 0.05, -19 , -14 - k * 0.8, 2 + k * 1.6, 2.6 + k * 1.6, cream); }   // the menu board
      { const u = F.u - 46; for (let k = 0; k < 3; k++) B('solid', u - 2, u + 2, -44 + k * 0.2, -40 + k * 0.2, k * 2.6, 2.5 + k * 2.6, rgb01(k % 2 ? '#2f6fd6' : '#c9302c')); }   // crates
    }
  }
  // poles, bulbs and lanterns over the road, the gates at both ends
  for (const p of PC.posts) {
    const S = p.S, dem = S.k === 'dem', G0 = chunkAt(p.x, (S.y0 + S.y1) / 2).g, ya = S.y0 + 20, yb = S.y1 - 20;
    for (const y of [ya, yb]) { G0.solid.cyl(p.x, y, 0, 47, 0.8, 8, dem ? dark : wood); G0.solid.cyl(p.x, y, 0, 3, 1.5, 8, dem ? dark : wood); }
    for (let i = 0; i <= 16; i++) { const f = i / 16, h = 46 - Math.sin(f * Math.PI) * 3, y = ya + (yb - ya) * f; if (i % 2) G0.nglow.ico(p.x, h - 1.8, y, dem ? 1.7 : 1.9, rgb01(dem ? '#ff2a2a' : ['#ff5a2a', '#ffc24a', '#ff3b5a', '#7bd88f'][(i >> 1) % 4]), 1.25); else G0.nglow.ico(p.x, h, y, 0.4, rgb01('#ffd98a'), 1); }
    for (const [y, s] of [[ya, -1], [yb, 1]]) for (let i = 1; i <= 9; i++) { const f = i / 9; G0.nglow.ico(p.x, 46 - f * 6 - Math.sin(f * Math.PI) * 3, y + s * f * 58, 0.42, rgb01(dem ? '#ff6a8a' : '#ffd98a'), 1); }
  }
  for (const S of PC_ST) for (const x of S.gates) {
    const ch = chunkAt(x, (S.y0 + S.y1) / 2), g = ch.g.solid, ng = ch.g.nglow, dem = S.k === 'dem', c = rgb01(S.col), red = rgb01(dem ? '#4a0f1a' : '#a8281f'), ya = S.y0 + 16, yb = S.y1 - 16, m = (ya + yb) / 2;
    for (const y of [ya, yb]) { g.cyl(x, y, 0, 60, 2.2, 10, red); g.cyl(x, y, 0, 4, 3.4, 10, steel); ng.cyl(x, y, 20, 20.8, 2.4, 10, c); ng.cyl(x, y, 40, 40.8, 2.4, 10, c); }
    g.box(x - 1.6, 50, ya - 4, x + 1.6, 66, yb + 4, dem ? dark : red); for (const s of [-1, 1]) { ng.box(x + s * 1.6 - 0.2, 50.4, ya - 3, x + s * 1.6 + 0.2, 51.2, yb + 3, c); ng.box(x + s * 1.6 - 0.2, 64.8, ya - 3, x + s * 1.6 + 0.2, 65.6, yb + 3, c); }
    if (!dem) for (let k = 0; k < 3; k++) g.box(x - 6 + k * 1.8, 66 + k * 1.8, ya - 9 + k * 4, x + 6 - k * 1.8, 67.8 + k * 1.8, yb + 9 - k * 4, rgb01('#7a2a1c')); else for (let k = 0; k < 9; k++) ng.ico(x, 69, ya + (yb - ya) * k / 8, 1.8, rgb01(k % 2 ? '#ff4fd8' : '#ff2a2a'), 1);
    for (const f of ['E', 'W']) signBoard(ch, S.name, S.col, 'label', m - 30, m + 30, x + (f === 'E' ? 1.9 : -1.9), 51.4, 64.6, f);
  }
  buildBarPlus(rnd);
  const u1 = new Geo(); u1.box(-0.5, 0, -0.5, 0.5, 1, 0.5, [1, 1, 1]); IM.pcBox = glInst(u1, 220);
}
const pickR = (rnd, a) => a[Math.floor(rnd() * a.length)];
// a palm of neon tubes
function pcPalm(V, u, w, h, c, c2) {
  const [x, z] = clPt(V, u, w), g = chunkAt(x, z).g; g.solid.cyl(x, z, 0, 1.2, 2.2, 10, rgb01('#1a171c')); g.nglow.cyl(x, z, 1.2, h, 0.5, 6, c2);
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; let px = x, py = h, pz = z; for (let j = 1; j <= 4; j++) { const r = j * 2.4, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r, ny = h + Math.sin(j / 4 * 2.6) * 2.6 - j * j * 0.22; ruTubeSafe(g.nglow, [px, py, pz], [nx, ny, nz], 0.34, c); px = nx; py = ny; pz = nz; } }
}
// a thin square bar from a to b
function ruTubeSafe(g, a, b, r, c) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, sx = -d[2] / (Math.hypot(d[0], d[2]) || 1) * r, sz = d[0] / (Math.hypot(d[0], d[2]) || 1) * r, n = [0, 1, 0]; void l;
  const q = (p, s, y) => [p[0] + sx * s, p[1] + y, p[2] + sz * s];
  g.quad(q(a, -1, r), q(a, 1, r), q(b, 1, r), q(b, -1, r), n, c, null); g.quad(q(a, 1, -r), q(a, -1, -r), q(b, -1, -r), q(b, 1, -r), [0, -1, 0], c, null);
  for (const s of [-1, 1]) g.quad(q(a, s, s * r), q(a, s, -s * r), q(b, s, -s * r), q(b, s, s * r), [sx * s / r, 0, sz * s / r], c, null);
}
// more for the open-air bar in the park: a wall of light behind the DJ, neon palms, sofas, the fire dancer's ring, a tower of glasses
function buildBarPlus(rnd) {
  const V = PC.bar; if (!V) return; const ch = chunkAt(V.x, V.y), s = ch.g.solid, ng = ch.g.nglow, gl = ch.g.glow, dark = rgb01('#14141a'), cyan = rgb01('#45e0ff'), pink = rgb01('#ff4fd8'), B = (g, ...q) => clBox(g, V, ...q);
  B(s, 20, 60, -51, -49.4, 0, 47, dark); B(ng, 20, 60, -49.4, -49.2, 46, 46.8, pink); for (const u of [20, 60]) B(ng, u - 0.4, u + 0.4, -49.4, -49, 1, 46.4, cyan);
  for (const [u, w, a, b] of [[-57, -44, pink, cyan], [-57, 40, cyan, pink], [57, 42, pink, cyan], [10, -42, cyan, pink], [-20, 43, pink, cyan], [20, 43, cyan, pink]]) pcPalm(V, u, w, 25, a, b);
  // the sofas round low glowing tables
  for (const T of PC_VIP) { const c = rgb01('#efe6da'); for (const q of [-1, 1]) { B(s, T.u - 6, T.u + 6, T.w + q * 7 - 2.2, T.w + q * 7 + 2.2, 0.7, 4.2, c); B(s, T.u - 6, T.u + 6, T.w + q * 9 - 0.6, T.w + q * 9 + 0.6, 0.7, 8, c); } B(ng, T.u - 4, T.u + 4, T.w - 2.4, T.w + 2.4, 0.9, 3.8, pink); B(s, T.u - 4.3, T.u + 4.3, T.w - 2.7, T.w + 2.7, 3.8, 4.3, dark); const [x, z] = clPt(V, T.u, T.w); s.cyl(x, z, 4.3, 7, 1.2, 10, rgb01('#c9d2da')); gl.cyl(x, z, 5.4, 8.6, 0.4, 6, rgb01('#e0b040')); }
  for (const f of [CL_FACE(-V.nx, -V.ny)]) { const [x, z] = clPt(V, 40, -51.2), [x0] = clPt(V, 24, 0), [x1] = clPt(V, 56, 0); signBoard(ch, 'BAR NGOÀI TRỜI', '#ff4fd8', 'label', Math.min(x0, x1), Math.max(x0, x1), z, 20, 28, f); void x; }
  // a ring of light round the fire dancer
  { const [x, z] = clPt(V, PC_FIRE.u, PC_FIRE.w); s.cyl(x, z, 0.7, 1.1, 7.4, 20, dark); for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; ng.ico(x + Math.cos(a) * 7.4, 1.3, z + Math.sin(a) * 7.4, 0.55, rgb01(k % 2 ? '#ff8a2a' : '#ffd34d'), 1); } }
  // glasses stacked on the counter
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++) for (let j = 0; j < 4 - k; j++) { const [x, z] = clPt(V, -11.4 + i * 1.3 + k * 0.65, -34.8 + j * 1.3 + k * 0.65); gl.cyl(x, z, 11.3 + k * 1.7, 12.9 + k * 1.7, 0.5, 6, rgb01('#ffe9a8')); }
}
const PC_VIP = [{ u: 44, w: 27 }], PC_FIRE = { u: 20, w: 24 };

/* ---------- the people ---------- */
// the woman or man at the door who asks guests in: long áo dài or a neat suit
function pcHostLook(k) { return k % 3 === 2 ? { shirt: '#f2f2ee', pants: '#1b1b1f', skin: pick(SKINS), hair: '#141011', hat: false } : Object.assign(fitLook('nu_ao_dai'), { shirt: pick(['#c8203a', '#b02a8f', '#2a5fb0', '#0f8f86', '#7a3ab8']), pants: '#f6f4ee', hat: false }); }
function pcStaff(V) {
  const lo = LOWEND, outA = Math.atan2(V.ny, V.nx), late = G.clock / 60 >= 19 || G.clock / 60 < 3;
  const sitAt = (T, n) => { const st = [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]].slice(0, n); for (const [su, sw] of st) clAdd(V, 'drink', T.u + su, T.w + sw, clFaceTo(V, T.u + su, T.w + sw, T.u, T.w), { sit: true, T, sy: V.k === 'dem' ? CL_SY(2.6) : undefined }); };
  if (V.k === 'dem') {
    V.clubs.forEach((C, i) => {
      clAdd(V, 'bounce', C.u - 9.5, -45, outA);
      for (let k = 0; k < (lo ? 1 : 2); k++) { const p = clAdd(V, 'greet', C.u + (k ? -11 : 11), -19 + k * 3, outA, { C }); p.look = pcHostLook(i + k); }
      if (!lo || i % 2) sitAt(V.tables[i * 2 + (Math.random() < 0.5 ? 0 : 1)], lo ? 2 : 2 + Math.floor(Math.random() * 3));
    });
    for (let g = 0; g < (lo ? 1 : 2); g++) { const C = V.clubs[Math.floor(Math.random() * 4)], cu = C.u + (Math.random() < 0.5 ? -21 : 21), cw = -13; for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, pu = cu + Math.cos(a) * 4.5, pw = cw + Math.sin(a) * 3.5; clAdd(V, 'party', pu, pw, clFaceTo(V, pu, pw, cu, cw)); } }
    return;
  }
  for (const F of V.shops) {
    clAdd(V, 'cook', F.u + 8, -49.5, outA);
    const T = V.tables.filter(T => T.F === F).sort(() => Math.random() - 0.5).slice(0, lo ? 1 : late ? 2 : 1); for (const t of T) sitAt(t, 2 + Math.floor(Math.random() * 3));
  }
  clAdd(V, 'waiter', V.shops[0].u + 28, -41, outA, { go: null }); if (!lo) clAdd(V, 'waiter', V.shops[2].u - 28, -41, outA, { go: null });
  const F = V.shops[Math.floor(Math.random() * 3)], h = clAdd(V, 'greet', F.u - 22, -9.5, outA, { food: true }); h.look = pcHostLook(2);
}
// the fire dancer and the guests on the sofas (called by clStaff for the bar in the park)
function pcBarStaff(V) {
  if (V !== PC.bar) return; const [x, y] = clPt(V, PC_FIRE.u, PC_FIRE.w); void x; void y;
  clAdd(V, 'dance', PC_FIRE.u, PC_FIRE.w, 0, { dance: true, lua: true, y: 0.4 }).look = { shirt: '#b5402a', pants: '#1b1b1f', skin: pick(SKINS), hair: '#141011', hat: false };
  for (const T of PC_VIP) for (const [u, w] of [[-3, -7], [3, -7], [0, 7]]) if (!LOWEND || u) clAdd(V, 'party', T.u + u, T.w + w, clFaceTo(V, T.u + u, T.w + w, T.u, T.w), { sit: true, sy: CL_SY(4.2) });
}

/* ---------- G: eat, drink, go in ---------- */
function pcShopAt(V, u) { return V.shops.reduce((a, b) => Math.abs(b.u - u) < Math.abs(a.u - u) ? b : a); }
function pcFoodAction(V, L) {
  const F = pcShopAt(V, L.u), h = Math.round(F.h * 100);
  storyChoice(F.t, F.dish + ' ' + fmtMoney(F.p) + ' · hồi ' + h + '% máu', ['Ngồi ăn ngoài vỉa hè (' + fmtMoney(F.p) + ', hồi ' + h + '% máu)', 'Mua mang đi (' + fmtMoney(F.p) + ')', 'Ngồi nhậu, gọi bia (' + fmtMoney(CL_BEER) + ')', 'Thôi'], i => {
    if (i === 0) { if (G.money < F.p + CL_BEER) { toast('Không đủ tiền'); return; } clSitDown(V); if (CLP.sit && clPay(F.p)) { clHeal(F.h); CLP.meals++; } }
    else if (i === 1 && clPay(F.p)) { clHeal(F.h); CLP.meals++; } else if (i === 2) clSitDown(V);
  });
}
const PC_TIPS = ['Đi ăn thì sang PHỐ ẨM THỰC phía bắc, nhà nào cũng bày bàn ra vỉa hè.', 'Trong rừng nguyên sinh phía tây có rồng bay trên hồ, khách kể suốt.', 'Đang bị truy nã thì bảo vệ không cho vào đâu.', 'Bar ngoài trời trong công viên có người múa lửa, đêm nào cũng đông.', 'Uống say thì để đàn em lái hộ nhé.', 'Đêm có sương mù, cáo chín đuôi mới ra khỏi rừng.'];
function pcTip(V) { const p = V.peds.filter(q => q.job && q.job.role === 'greet').sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; if (p) { p.a = Math.atan2(P.y - p.y, P.x - p.x); p.act = 'talk'; p.actT = 3; pedSay(p, 'clGreet', true); } PC.t++; toast('Nhân viên mời khách: "' + PC_TIPS[PC.t % PC_TIPS.length] + '"', 6); }
// a round for the whole bar
const PC_ROUND = 1000000;
function pcRound(V) {
  if (!clPay(PC_ROUND)) return; bigMsg('BAO CẢ QUÁN!', 'Cả bar nâng ly chúc anh', '', 3);
  for (const p of V.peds) { p.act = 'wave'; p.actT = 3 + Math.random() * 2; p.emo = 'happy'; p.emoT = 12; } const p = V.peds.find(q => q.job && q.job.role === 'dj'); if (p) pedSay(p, 'clDj', true);
  PC.jet = 5; tetFireworks(14); xpGain(40, 'Bao cả quán');
}

/* ---------- drawn every frame: steam and flames of the kitchens, chasing neon, the bar's lights ---------- */
function pcDraw() {
  const t = G.t, ba = QB.billA, sm = QB.billN, cell = AT.fire;
  for (const V of PC.V) {
    if (dist2(cam.x, cam.y, V.x, V.y) > 700 * 700 || !clOpen(V)) continue;
    if (V.k === 'nhau') for (const F of V.shops) {
      const [x, y] = clPt(V, F.u + 11, -45); if (!inView(x, y, 40)) continue;
      for (let k = 0; k < 3; k++) { const q = (t * 0.45 + k / 3 + F.u * 0.01) % 1; qPush(sm, x + Math.sin(t + k * 2) * q * 3, 14 + q * 16, y, 3 + q * 7, ...atCell(AT.smoke), k, 1, 0.9, 0.9, 0.88, 0.2 * (1 - q)); }
      // the wok flares up now and then
      const w = Math.sin(t * 0.9 + F.u) > 0.75 ? 1 : 0.3, [fx, fy] = clPt(V, F.u + 4, -45); qPush(ba, fx, 13.6 + w * 2, fy, 3 + w * 6 + Math.sin(t * 17) * 0.8, ...atCell(cell), t, 1.3, 1, 0.55, 0.2, 0.75 * w);
    } else if (pcNight()) for (const C of V.clubs) {
      // a light running round the canopy, a slow pulse on the door
      const c = rgb01(C.c); for (let k = 0; k < 6; k++) { const f = (t * 0.35 + k / 6) % 1, [x, y] = clPt(V, C.u - 13 + 26 * f, PC_FW + 14.6); if (inView(x, y, 20)) qPush(ba, x, 22.1, y, 2.4, ...atCell(AT.soft), 0, 1, 1, 0.9, 0.7, 0.8); }
      { const [gx, gy] = clPt(V, C.u, -30); if (inView(gx, gy, 60)) qPush(QB.decA, gx, 0.5, gy, 0, 96, 96, ...atCell(AT.pool), c[0], c[1], c[2], 0.34); }
      const [x, y] = clPt(V, C.u, PC_FW + 6); if (inView(x, y, 40)) qPush(ba, x, 13, y, 34 + 5 * Math.sin(t * 2.4 + C.u), ...atCell(AT.soft), 0, 1, c[0], c[1], c[2], 0.22);
    }
  }
  for (const V of CL.V) if (V.k === 'bar' && clOpen(V) && (V === PC.bar || V.beach) && dist2(cam.x, cam.y, V.x, V.y) < 1300 * 1300) pcBarDraw(V, t);
}
const PC_HUE = ['#ff4fd8', '#45e0ff', '#ffd34d', '#7bd88f', '#c04dff', '#ff5a3a'];
function pcBarDraw(V, t) {
  const night = pcNight(), bt = t * 118 / 60, beat = 1 - bt % 1, near = dist2(cam.x, cam.y, V.x, V.y) < 700 * 700, yaw = Math.atan2(V.dy, V.dx), hue = k => rgb01(PC_HUE[((k % 6) + 6) % 6]);
  if (night) {
    // two search beams over the roofs, seen from far away; fans of colour from the truss
    for (const s of [-1, 1]) { const a = t * 0.35 * s + s, [x, y] = clPt(V, 40 + s * 21, -52), c = hue(s > 0 ? 1 : 0); for (const [wd, al] of [[30, 0.3], [11, 0.5]]) qPush(QB.beam, x, 30, y, wd, x + Math.cos(a) * 170, 460, y + Math.sin(a) * 170, AT.beam, c[0], c[1], c[2], al); }
    if (near) for (let k = 0; k < 8; k++) { const [x, y] = clPt(V, 24 + k * 4.6, -30.4), [ex, ey] = clPt(V, 38 + Math.sin(t * 1.3 + k * 0.8) * 36, -4 + Math.cos(t * 0.9 + k) * 26), c = hue(k + Math.floor(bt / 4)); qPush(QB.beam, x, 31, y, 3.4, ex, 1, ey, AT.beam, c[0], c[1], c[2], 0.5); qPush(QB.decA, ex, 1.1, ey, 0, 6, 6, ...atCell(AT.pool), c[0], c[1], c[2], 0.5); }
  }
  if (!near) return;
  // the floor changes with the beat; the wall of light behind the DJ follows the music
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const [x, y] = clPt(V, 22 + a * 8, -21.5 + b * 9), c = hue(a * 2 + b * 3 + Math.floor(bt)), k = 0.35 + 0.65 * ((a + b + Math.floor(bt)) % 2 ? beat : 1 - beat); instPush(IM.pcBox, x, 0.86, y, yaw, 0, 0, 7.4, c[0] * k, c[1] * k, c[2] * k, night ? 0.9 : 0.35, 0.02); }
  if (V === PC.bar) for (let k = 0; k < 16; k++) { const h = 3 + 34 * Math.pow(Math.abs(Math.sin(bt * 1.57 + k * 0.9) * Math.sin(t * 2.1 + k * 0.37)), 0.7) * (0.55 + 0.45 * beat), [x, y] = clPt(V, 21.6 + k * 2.45, -48.6), c = hue(Math.floor(k / 3) + Math.floor(bt / 8)); instPush(IM.pcBox, x, 6, y, yaw, 0, 0, 1.7, c[0], c[1], c[2], night ? 1 : 0.5, h / 1.7); }
  // cold smoke from the stage
  const j = (t % 11) < 1.1 || PC.jet > 0; if (j) for (const u of [24, 56]) { const [x, y] = clPt(V, u, -29); for (let k = 0; k < 5; k++) { const q = (t * 1.6 + k / 5) % 1; qPush(QB.billN, x, 4 + q * 34, y, 5 + q * 13, ...atCell(AT.smoke), k + u, 1, 0.92, 0.95, 1, 0.45 * (1 - q)); } }
  // the fire dancer: two burning balls on chains
  const f = V === PC.bar && V.peds.find(p => p.job && p.job.lua); if (f) for (const s of [0, 1]) for (let k = 0; k < 7; k++) {
    const a = (t - k * 0.022) * 7 + s * Math.PI, r = 7.2, h = 12 + Math.sin(a) * r, q = Math.cos(a) * r, x = f.x + Math.cos(f.a + Math.PI / 2) * q, y = f.y + Math.sin(f.a + Math.PI / 2) * q; qPush(QB.billA, x, h, y, (k ? 3.4 : 5) * (1 - k * 0.1), ...atCell(AT.fire), a, 1, 1, 0.62 - k * 0.05, 0.2, 0.9 - k * 0.12);
  }
}
// coloured lamps that light the people and the walls (gatherLights in 3d-view.js, at most 4 in all)
function pcLights(L) {
  if (!pcNight()) return; const c = [], add = (V, u, w, h, r, col, k) => { const [x, z] = clPt(V, u, w), d = dist2(x, z, cam.x, cam.y); if (d < 420 * 420) c.push({ x, y: h, z, r, c: mul3(rgb01(col), k), p: 1, d }); };
  for (const V of PC.V) if (dist2(cam.x, cam.y, V.x, V.y) < 560 * 560 && clOpen(V)) { if (V.clubs) for (const C of V.clubs) add(V, C.u, -26, 26, 88, C.c, 0.85); else for (const F of V.shops) add(V, F.u, -28, 26, 100, '#ffc27a', 0.8); }
  for (const V of CL.V) if (V.k === 'bar' && (V === PC.bar || V.beach) && clOpen(V)) { const b = Math.floor(G.t * 118 / 240); add(V, 38, -6, 28, 90, PC_HUE[b % 6], 1); add(V, -28, -10, 26, 90, '#ffb98a', 0.8); add(V, 30, 28, 24, 60, '#ff8a3a', 0.8); }
  c.sort((a, b) => a.d - b.d); for (const l of c.slice(0, 4)) L.push(l);
}
function pcTick(dt) { if (PC.jet > 0) PC.jet -= dt; }
