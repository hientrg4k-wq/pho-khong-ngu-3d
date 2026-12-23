/* =====================================================================
   6zzz2-phongtro.js: PHÒNG TRỌ ĐẦU ĐỜI (người dùng chọn: "sau mở đầu có một phòng trọ ọp ẹp, sửa dần theo từng chặng,
   nhìn là thấy mình khá lên"). Một căn nhà ống gần tiệm Chú Sáu được khoét như 6zl-homes.js; TRO.H là căn nhà đó
   (HOMES.list, không nằm trong CL.V nên không có chủ nhà hay khách). Vỏ nhà là mesh tĩnh; đồ đạc là 5 mesh động
   TRO_LV[TRO.lv] dựng khi cần (troMesh). G ở trong phòng: ngủ, nấu mì, thay đồ, chế đồ, sửa phòng. Save key `tro`.
   ===================================================================== */
const TRO = { H: null, lv: 0, rest: 0, eatT: 0, met: 0, w: 50, box: null };
// each state of the room: name, price, the chapter of the journey that must be over, what one says about it
const TRO_LV = [
  { name: 'PHÒNG ỌP ẸP', cost: 0, ch: 0, about: 'Chiếu trải dưới đất, mái dột phải hứng xô' },
  { name: 'PHÒNG SẠCH SẼ', cost: 150000, ch: 0, about: 'Quét vôi lại, giường sắt, bếp ga, quạt máy' },
  { name: 'PHÒNG ĐÀNG HOÀNG', cost: 500000, ch: 1, about: 'Lát sàn gỗ, giường gỗ, tủ lạnh, ti vi cũ' },
  { name: 'PHÒNG XỊN', cost: 1200000, ch: 2, about: 'Điều hòa, sofa, ti vi to, cây xanh' },
  { name: 'CĂN HỘ MƠ ƯỚC', cost: 3000000, ch: 3, about: 'Đèn hắt, dàn loa, bể cá, tủ trưng bày' },
];

/* ---------- the house: near Chú Sáu's shop, cut out of its block ---------- */
{
  const S = STORY_SHOP(); let best = null, bd = 1e9;
  for (const b of buildings) {
    if (b.kind !== 'house' || b.open || b.z > 82 || !homeFN[b.front]) continue; const [fx, fy] = homeFN[b.front], W = fx ? b.y1 - b.y0 : b.x1 - b.x0, D = fx ? b.x1 - b.x0 : b.y1 - b.y0; if (W < 32 || W > 42 || D < 60 || D > 80) continue;
    const Fx = fx < 0 ? b.x0 : fx > 0 ? b.x1 : (b.x0 + b.x1) / 2, Fy = fy < 0 ? b.y0 : fy > 0 ? b.y1 : (b.y0 + b.y1) / 2, d = dist(Fx, Fy, S.x, S.y); if (d < 120 || d > bd) continue;
    if (solidAt(Fx + fx * 6, Fy + fy * 6) || onRoadway(Fx + fx * 6, Fy + fy * 6) || circAt(Fx + fx * 6, Fy + fy * 6, 4) || homeKeep().some(o => dist(o.x, o.y, Fx, Fy) < 90) || CL.V.some(V => dist(V.x, V.y, Fx, Fy) < (V.len || 0) / 2 + 50)) continue;
    const o = solids.find(q => !q.ob && q.x0 <= b.x0 + 0.01 && q.x1 >= b.x1 - 0.01 && q.y0 <= b.y0 + 0.01 && q.y1 >= b.y1 - 0.01); if (!o) continue; bd = d; best = { b, o, fx, fy, W, D, Fx, Fy };
  }
  if (best) {
    const { b, o, fx, fy, W, D, Fx, Fy } = best; homeCarve(o, b); b.open = true;
    const H = TRO.H = { k: 'tro', K: { open: [[0, 24]] }, title: 'PHÒNG TRỌ CỦA ANH', x: Fx, y: Fy, dx: -fy, dy: fx, nx: fx, ny: fy, len: W, D, b, bs: [b], cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, reg: null, peds: [], live: false, tro: true, cam: [58, 1.24], i: 'tro' };
    H.face = CL_FACE(fx, fy); const hw = W / 2, t = HOME_T, w = TRO.w; H.L = { hw, t, D, door: 7 };
    const sol = (u0, u1, d0, d1) => { const r = hmRect(H, u0, u1, d0, d1); addSolid(r[0], r[1], r[2], r[3]); };
    sol(-hw, -hw + t, 0, D); sol(hw - t, hw, 0, D); sol(-hw, hw, w, D); sol(-hw, -7, 0, t); sol(7, hw, 0, t);   // (what is behind the room belongs to the landlady)
    H.F = { bed: [-hw + t, -hw + t + 11.5, w - 23, w - 0.5], ward: [hw - t - 6, hw - t, w - 11, w - 0.5], desk: [hw - t - 6, hw - t, 19, 33], cook: [hw - t - 5.5, hw - t, 3.5, 14], side: [-hw + t, -hw + t + 6.5, 6, 21] };
    for (const k in H.F) sol(...H.F[k]);
    { const [x, y] = hmPt(H, 0, w * 0.55); lights.push({ x, y, r: 58, warm: true }); }
    H.at = hmPt(H, 0, w * 0.6); H.gate = hmPt(H, 0, -8); HOMES.list.push(H);
  }
}
const troX = (u, d) => { const [x, y] = hmPt(TRO.H, u, d); return [x - TRO.H.cx, y - TRO.H.cy]; };
// the shell: floor, walls, the front, the storeys above (called by buildHome)
function buildTro(H) {
  const ch = chunkAt(H.cx, H.cy), s = ch.g.solid, { hw, t, D } = H.L, Y = HOME_H, wallC = rgb01('#c9b98f'), inC = rgb01('#b9b3a2'), iron = rgb01('#3a4a52'), w = TRO.w;
  const B = (g, u0, u1, d0, d1, y0, y1, c, top) => hmBox(g, H, u0, u1, d0, d1, y0, y1, c, top);
  B(s, -hw, hw, 0, D, 0, 0.3, rgb01('#8d8a82')); B(s, -hw, -hw + t, 0, D, 0, Y, inC); B(s, hw - t, hw, 0, D, 0, Y, inC); B(s, -hw, hw, D - t, D, 0, Y, inC); B(s, -hw, hw, w, w + 1, 0, Y, inC); B(s, -hw + t, hw - t, w + 1, D - t, 18, 18.6, rgb01('#6a6660'));
  for (const g of [-1, 1]) {
    const f = (a, b, y0, y1, c, d0, d1) => B(s, Math.min(g * a, g * b), Math.max(g * a, g * b), d0 || 0, d1 || t, y0, y1, c); f(7, 9.5, 0, Y, wallC); f(hw - 2.5, hw, 0, Y, wallC); f(9.5, hw - 2.5, 0, 10, wallC); f(9.5, hw - 2.5, 19, Y, wallC);
    for (let k = 0; k < 4; k++) { const u = 10 + (hw - 13) * k / 3; f(u, u + 0.4, 10, 19, iron, 0.3, 0.8); }
  }
  B(s, -7, 7, 0, t, 22, Y, wallC); B(s, -7.6, -7, -0.3, t, 0, 22, iron); B(s, 7, 7.6, -0.3, t, 0, 22, iron);
  for (let k = 0; k < 5; k++) B(s, -6.8 + k * 0.55, -6.5 + k * 0.55, -0.6, 0.3, 0.6, 21.6, iron);   // the folding gate, pushed aside
  B(ch.g.nglow, -2, 2, -0.6, -0.2, 23, 24.2, rgb01('#ffe2a0')); clSignAt(ch, H, 'PHÒNG TRỌ', '#d8482f', 0, -9, 9, 0.7, 24.6, 28.6);
  homeUpper(H, H.b, wallC);
}
// the things of the room at each state, in one mesh (and one that glows)
function troMesh(lv) {
  const key = 'troS' + lv; if (IM[key] !== undefined) return key; const H = TRO.H, { hw, t } = H.L, w = TRO.w, g = new Geo(), n = new Geo(), C = h => rgb01(h), rnd = mulberry32(880 + lv);
  const X = (q, u0, u1, d0, d1, y0, y1, c, top) => { const r = hmRect(H, u0, u1, d0, d1); q.box(r[0] - H.cx, y0, r[1] - H.cy, r[2] - H.cx, y1, r[3] - H.cy, typeof c === 'string' ? C(c) : c, top && C(top)); }, B = (...a) => X(g, ...a), N = (...a) => X(n, ...a), cyl = (q, u, d, y0, y1, r, c) => { const [x, z] = troX(u, d); q.cyl(x, z, y0, y1, r, 12, C(c), C(c)); }, ball = (u, d, y, r, c) => { const [x, z] = troX(u, d); g.ico(x, y, z, r, C(c), 1); };
  const I = -hw + t, O = hw - t, wall = ['#a8a08a', '#e9e2cf', '#dfe6e0', '#e9e4da', '#3d4654'][lv], floor = ['#8d8a82', '#c9bfa6', '#a9835a', '#8f6a45', '#5b4433'][lv];
  // walls and floor
  B(I, I + 0.25, t, w, 0.3, HOME_H, wall); B(O - 0.25, O, t, w, 0.3, HOME_H, wall); B(I, O, w - 0.25, w, 0.3, HOME_H, wall); B(I, O, t, w, 0.3, 0.42, floor);
  if (lv === 0) {   // damp patches, bare bricks, cracks
    for (let k = 0; k < 9; k++) { const d = 4 + rnd() * 40, h = 3 + rnd() * 18, a = 2 + rnd() * 5, L = rnd() < 0.5; B(L ? I + 0.25 : O - 0.32, L ? I + 0.32 : O - 0.25, d, d + a, h, h + 2 + rnd() * 5, pick(['#7f7a66', '#8a8570', '#6f6d5c'])); }
    for (let k = 0; k < 7; k++) B(-9 + (k % 4) * 2.6 + (k >> 2), -6.8 + (k % 4) * 2.6 + (k >> 2), w - 0.4, w - 0.25, 8 + (k >> 2) * 1.6, 9.3 + (k >> 2) * 1.6, '#9c5a40'); for (let k = 0; k < 6; k++) B(-4 + k * 1.3, -2.4 + k * 1.3, 24, 24.3, 0.42, 0.45, '#5f5c55');
  } else if (lv < 2) { for (let u = I, a = 0; u < O - 0.5; u += 4, a++) for (let d = t, k = 0; d < w - 0.5; d += 4, k++) if ((a + k) % 2) B(u, Math.min(u + 4, O), d, Math.min(d + 4, w), 0.42, 0.46, '#b3a88c'); }
  else for (let u = I; u < O - 0.2; u += 2.4) B(u, u + 0.12, t, w, 0.42, 0.45, '#4a3524');
  // the bed
  const [a0, a1, b0, b1] = H.F.bed, wd = ['', '', '#7a5232', '#5e4028', '#2b2b30'][lv];
  if (lv === 0) { B(a0 + 0.4, a1, b0, b1, 0.42, 0.7, '#c2a24e'); for (let k = 0; k < 5; k++) B(a0 + 0.4, a1, b0 + 2 + k * 4.4, b0 + 2.7 + k * 4.4, 0.7, 0.75, '#a33b32'); B(a0 + 1, a1 - 0.8, b0 + 1, b1 - 1, 0.75, 1.7, '#8f8a7c'); B(a0 + 2.5, a1 - 2.5, b1 - 5.5, b1 - 1.4, 1.7, 2.9, '#b9ae92'); B(a0 + 1.4, a1 - 1.6, b0 + 1.6, b0 + 9, 1.7, 2.3, '#4d5f4a'); }
  else {
    const top = lv < 2 ? 4.4 : 4.8, sheet = ['', '#7fa3c4', '#d9cdb4', '#e8e6e0', '#f0eeea'][lv], bl = ['', '#c2473a', '#3f6f8a', '#54705a', '#5a3f7a'][lv];
    if (lv === 1) { for (const u of [a0 + 0.4, a1 - 0.8]) for (const d of [b0 + 0.3, b1 - 1]) B(u, u + 0.5, d, d + 0.5, 0.42, d > b0 + 5 ? 10 : 7, '#6a7a86'); for (const y of [5.5, 7.5, 9.5]) B(a0 + 0.4, a1 - 0.3, b1 - 0.8, b1 - 0.5, y, y + 0.4, '#6a7a86'); B(a0 + 0.4, a1 - 0.3, b0 + 0.3, b1 - 0.5, 2.6, 3, '#6a7a86'); }
    else { B(a0 + 0.2, a1, b0, b1, 0.42, 3.2, wd); B(a0 + 0.2, a1, b1 - 1, b1, 3.2, lv > 2 ? 12 : 10, wd); }
    B(a0 + 0.6, a1 - 0.4, b0 + 0.5, b1 - 1.1, 3, top, sheet); B(a0 + 0.5, a1 - 0.2, b0 + 0.4, b0 + 13, top, top + 0.7, bl); for (const u of lv > 2 ? [a0 + 1, a0 + 6] : [a0 + 3.4]) B(u, u + 4.6, b1 - 5, b1 - 1.6, top, top + 1.2, '#f4f1ea');
  }
  // the wardrobe
  const [c0, c1, e0, e1] = H.F.ward;
  if (lv === 0) { B(c0, c1 - 0.5, e0 + 1, e0 + 6, 0.42, 5, '#b08a58'); B(c0 + 0.6, c1, e0 + 6.2, e1, 0.42, 4, '#a27c4c'); B(c0 + 1, c1 - 1.2, e0 + 1.8, e0 + 5.4, 5, 8.4, '#b8935f'); B(c0 - 0.02, c0, e0 + 3.2, e0 + 3.8, 0.6, 5, '#d9c79a'); }
  else if (lv === 1) { B(c0, c1, e0, e1, 0.6, 17, '#4f7fa8'); for (let k = 0; k < 5; k++) B(c0 - 0.05, c0, e0 + 0.8 + k * 2, e0 + 1.6 + k * 2, 0.8, 16.8, '#7fa8c8'); B(c0, c1, e0, e1, 17, 17.5, '#d8d8d4'); }
  else { B(c0, c1, e0, e1, 0.42, 20, lv < 4 ? '#8a6238' : '#e4e2dc'); B(c0 - 0.1, c0, (e0 + e1) / 2 - 0.1, (e0 + e1) / 2 + 0.1, 1, 19.5, '#2a2018'); for (const s of [-1, 1]) B(c0 - 0.4, c0, (e0 + e1) / 2 + s * 0.9 - 0.15, (e0 + e1) / 2 + s * 0.9 + 0.15, 9, 11.5, '#c9a54a'); if (lv > 2) B(c0 - 0.12, c0, e0 + 0.6, e0 + 4.6, 2, 19, '#b9cdd8'); }
  // the desk side: what one looks at
  const [f0, f1, h0, h1] = H.F.desk;
  if (lv === 0) { B(f0 + 1, f1, h0 + 2, h0 + 9, 0.42, 5.5, '#9a7448', '#b08a58'); cyl(g, (f0 + f1) / 2, h0 + 4, 5.5, 8, 0.6, '#3c6f52'); cyl(g, (f0 + f1) / 2 + 0.6, h0 + 7, 5.5, 6.6, 1, '#d8d4c6'); cyl(g, f0 - 2.5, h0 + 5, 0.42, 4.2, 1.6, '#c93a30'); }
  else {
    const dc = ['', '#a5794a', '#7a5232', '#5e4028', '#26262b'][lv]; B(f0, f1, h0, h1, 6.8, 7.4, dc); for (const [u, d] of [[f0 + 0.3, h0 + 0.3], [f0 + 0.3, h1 - 0.8], [f1 - 0.8, h0 + 0.3], [f1 - 0.8, h1 - 0.8]]) B(u, u + 0.5, d, d + 0.5, 0.42, 6.8, dc); if (lv > 1) B(f0 + 0.6, f1, h0 + 0.6, h1 - 0.6, 0.6, 4.6, dc);
    if (lv === 1) { cyl(g, f1 - 2.5, h1 - 3, 7.4, 8, 1.3, '#d9dde0'); B(f1 - 3.4, f1 - 2.8, h1 - 5.6, h1 - 0.4, 9, 14, '#7fb7c9'); B(f1 - 2.8, f1 - 2.2, h1 - 3.6, h1 - 2.4, 8, 12.5, '#d9dde0'); B(f0 + 1, f0 + 4, h0 + 1.5, h0 + 5.5, 7.4, 8.2, '#c2473a'); cyl(g, f0 - 2.5, h0 + 5, 0.42, 4.2, 1.6, '#2f7fc1'); }
    else { const z = lv === 2 ? [h0 + 3.5, h1 - 3.5, 8, 15] : lv === 3 ? [h0 + 0.8, h1 - 0.8, 8.4, 16.6] : [h0 - 2, h1 + 2, 9, 20]; B(f1 - (lv === 2 ? 4 : 1), f1 - 0.2, z[0], z[1], z[2], z[3], '#15161a'); N(f1 - (lv === 2 ? 4.1 : 1.1), f1 - (lv === 2 ? 4 : 1), z[0] + 0.5, z[1] - 0.5, z[2] + 0.5, z[3] - 0.5, '#7fb4ee'); if (lv > 2) for (const d of [h0 + 0.2, h1 - 1.8]) B(f0 + 0.8, f0 + 3, d, d + 1.6, 7.4, lv > 3 ? 8.6 : 10, '#1c1d22'); }
  }
  // cooking, by the door
  const [k0, k1, m0, m1] = H.F.cook;
  if (lv === 0) { B(k0 + 1, k1, m0 + 1, m0 + 8, 0.42, 3, '#8a8578'); cyl(g, k0 + 3.2, m0 + 4.4, 3, 4.6, 1.5, '#3b3b3e'); cyl(g, k0 + 3.2, m0 + 4.4, 4.6, 6.4, 1.7, '#9aa0a4'); }
  else { const cc = ['', '#cfd3d4', '#e6e2d6', '#f0efec', '#34363c'][lv]; B(k0, k1, m0, m1, 0.42, 8.8, cc); B(k0 - 0.2, k1, m0 - 0.2, m1 + 0.2, 8.8, 9.3, lv > 3 ? '#e8e4dc' : '#6f6a62'); B(k0 + 1, k1 - 0.8, m0 + 1, m0 + 5, 9.3, 9.8, '#1d1e22'); n.cyl(...troX((k0 + k1) / 2, m0 + 3), 9.8, 9.9, 0.9, 10, C('#4f9bff')); cyl(g, (k0 + k1) / 2, m0 + 3, 9.9, 12, 1.4, '#b8bdc0'); B(k0 + 1.2, k1 - 1, m1 - 4.4, m1 - 1, 9.1, 9.4, '#9aa0a4'); if (lv > 1) { B(k1 - 2.6, k1, m0, m1, 16, 22, lv > 3 ? '#4a4d55' : '#a5794a'); } }
  // the other side of the door: a bucket under the leak → a rack → the fridge → a sofa
  const [p0, p1, q0, q1] = H.F.side;
  if (lv === 0) { cyl(g, p0 + 3, q0 + 4, 0.42, 4.4, 1.9, '#2f7fc1'); cyl(g, p0 + 3, q0 + 4, 3.6, 3.7, 1.75, '#9cc6dc'); B(p0 + 1.4, p1 - 1, q0 + 8, q1 - 1, 0.42, 3, '#7d7a70'); for (const d of [q0 + 1, q0 + 13]) B(I, I + 0.5, d, d + 0.4, 21, 21.5, '#555'); for (let k = 0; k < 4; k++) B(p0 + 0.6, p0 + 0.9, q0 + 1.6 + k * 3, q0 + 3.8 + k * 3, 14.5, 21, ['#5b7fa8', '#a8483a', '#d8d2c0', '#4a5a48'][k]); B(p0 + 0.65, p0 + 0.8, q0, q1, 21, 21.2, '#8a8a86'); }
  else if (lv === 1) { for (const d of [q0 + 0.5, q1 - 1]) B(p0 + 0.6, p1 - 0.6, d, d + 0.5, 0.42, 12, '#6a7a86'); for (const y of [1.6, 6, 10.5]) B(p0 + 0.6, p1 - 0.6, q0 + 0.5, q1 - 0.5, y, y + 0.4, '#8a98a2'); for (let k = 0; k < 4; k++) B(p0 + 1.4, p1 - 1.4, q0 + 1.4 + k * 3.2, q0 + 3.6 + k * 3.2, 2, 3.4, ['#f0efe8', '#2a2c30', '#c2473a', '#2f6fae'][k]); B(p0 + 1.4, p1 - 1.4, q0 + 2, q0 + 7, 6.4, 9, '#b08a58'); cyl(g, p0 + 3.2, q1 - 4, 6.4, 9.4, 1.3, '#3c8a5a'); }
  else if (lv === 2) { B(p0, p1 - 0.4, q0, q0 + 6.4, 0.42, 14.5, '#d7dadb'); B(p1 - 0.4, p1 - 0.25, q0 + 0.2, q0 + 6.2, 9.6, 9.8, '#8a9096'); B(p1 - 0.4, p1, q0 + 0.7, q0 + 1.2, 4, 9, '#8a9096'); B(p0, p1 - 1, q0 + 7.5, q1, 0.42, 6, '#7a5232', '#94663e'); cyl(g, p0 + 2.6, q0 + 11, 6, 8.4, 1.2, '#c9743a'); ball(p0 + 2.6, q0 + 11, 10.6, 2.6, '#3c8a4a'); }
  else { const sc = lv > 3 ? '#6a3f86' : '#4a6a78'; B(p0, p1, q0, q1, 0.42, 4.6, sc); B(p0, p0 + 1.8, q0, q1, 4.6, 10.4, sc); for (const d of [q0, q1 - 1.5]) B(p0, p1, d, d + 1.5, 4.6, 7, sc); for (const d of [q0 + 1.8, q0 + 7.6]) B(p0 + 1.8, p1 - 0.2, d, d + 5.4, 4.6, 5.6, lv > 3 ? '#8a5aa8' : '#658a98'); }
  // light, rug, plants, and what hangs on the walls
  if (lv < 2) { const [x, z] = troX(0, w * 0.5); g.box(x - 0.08, 24, z - 0.08, x + 0.08, HOME_H, z + 0.08, C('#2a2a2a')); n.ico(x, 23.4, z, 0.8, C('#ffd890'), 1); } else N(-5, 5, w * 0.5 - 0.6, w * 0.5 + 0.6, HOME_H - 0.8, HOME_H - 0.4, '#fff2d6');
  if (lv > 1) { const r = lv === 2 ? '#8a4a3a' : lv === 3 ? '#c9b78f' : '#24262e'; B(-5.5, 6, 14, 32, 0.46, 0.62, r); B(-4.5, 5, 15, 31, 0.62, 0.66, lv === 4 ? '#7a4aa0' : '#d8c8a4'); }
  if (lv === 1) { B(I + 0.25, I + 0.32, 24, 26.6, 14, 18.6, '#d6402f'); B(I + 0.32, I + 0.36, 24.3, 26.3, 14.4, 16.4, '#f4f0e4'); }
  if (lv === 2) { B(I + 0.25, I + 0.4, 9, 15, 13, 19, '#3a2a1c'); B(I + 0.4, I + 0.44, 9.6, 14.4, 13.6, 18.4, '#5fa0b8'); B(I + 0.44, I + 0.46, 9.6, 14.4, 13.6, 15.4, '#3c8a4a'); }
  if (lv > 2) { for (const [u, d, r] of [[I + 2.6, 24.5, 3], [O - 3, 16.4, 2.4]]) { cyl(g, u, d, 0.42, 4, 1.5, '#e8e4da'); ball(u, d, 8, r, '#2f7a42'); ball(u + 0.8, d - 0.6, 10.6, r * 0.7, '#3c8f4e'); } B(I + 0.25, I + 2.4, 28, 40, 21, 25, '#f2f2ee'); B(I + 2.4, I + 2.5, 28.6, 39.4, 21.4, 22, '#9aa0a4'); }
  if (lv === 3) for (let k = 0; k < 3; k++) { B(I + 0.25, I + 0.45, 6.5 + k * 5, 10 + k * 5, 14, 19, '#22201c'); B(I + 0.45, I + 0.5, 7 + k * 5, 9.5 + k * 5, 14.5, 18.5, ['#c9743a', '#3f6f8a', '#b8a84a'][k]); }
  if (lv === 4) {
    for (const [u0, u1, d0, d1] of [[I + 0.25, I + 0.55, 2, w - 1], [O - 0.55, O - 0.25, 2, w - 1], [I + 0.5, O - 0.5, w - 0.6, w - 0.3]]) { N(u0, u1, d0, d1, 27.4, 27.8, '#b06aff'); N(u0, u1, d0, d1, 0.5, 0.75, '#5a7bff'); }
    B(-4, 7, w - 4.4, w - 0.4, 0.42, 7, '#2b2b30'); B(-3.6, 6.6, w - 4, w - 0.8, 7, 13, '#7fc4dd'); N(-3.6, 6.6, w - 4.05, w - 4, 7.4, 12.6, '#3aa8d8'); for (let k = 0; k < 6; k++) N(-2.8 + k * 1.6, -2 + k * 1.6, w - 4.15, w - 4.06, 8.4 + (k * 7 % 5) * 0.7, 9 + (k * 7 % 5) * 0.7, k % 2 ? '#ff8a3a' : '#ffd34d');   // the fish tank
    for (let k = 0; k < 3; k++) { B(I + 0.25, I + 2, 7 + k * 4.6, 10.4 + k * 4.6, 13, 13.4, '#e8e4dc'); cyl(g, I + 1.2, 8.7 + k * 4.6, 13.4, 16.4, 0.55, '#e0b53a'); }   // cups on the shelf
  }
  IM[key] = glInst(g, 1); IM[key + 'g'] = glInst(n, 1); return key;
}
function troDraw() {   // from drawHomes3
  const H = TRO.H; if (!H || !inView(H.cx, H.cy, 90) || dist2(P.x, P.y, H.cx, H.cy) > 420 * 420) return; const k = troMesh(TRO.lv), nt = clamp(R3.night, 0, 1);
  if (IM[k]) instPush(IM[k], H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, nt * [0.02, 0.05, 0.08, 0.1, 0.1][TRO.lv]); if (IM[k + 'g']) instPush(IM[k + 'g'], H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, 1);
}

/* ---------- living there ---------- */
const troIn = () => !!TRO.H && HOMES.inside === TRO.H;
const troFree = () => P.active && !P.car && !G.over && G.state === 'play' && !CUT.on;
const troHint = () => troFree() && troIn() ? clKey() + 'PHÒNG CỦA ANH' : null;
function troTick(dt) {
  if (!TRO.H) return; if (TRO.rest > 0) TRO.rest -= dt;
  if (troIn() && !TRO.met && troFree() && !G.mission && HT.md !== 1 && !window.NO_MODAU) { TRO.met = 1; storySay('Cô Mận', 'Phòng này rẻ nhất xóm rồi đấy. Trời mưa thì lấy xô mà hứng nhé!', 0); toast('Phòng trọ của anh! Ngủ, nấu mì, thay đồ và sửa sang dần ở đây.', 5); save(); }
}
const troCost = U => Math.round(U.cost * (xomS('man') >= 4 ? 0.8 : 1) / 1000) * 1000;   // the landlady likes you: a fifth off
const troLock = n => { const L = TRO_LV[n]; return L ? htLock(L.ch) : ''; };
function troAction() {
  if (!troFree() || !troIn()) return false; const n = TRO.lv + 1, U = TRO_LV[n], lk = troLock(n), L = TRO_LV[TRO.lv], a = [];
  const add = (t, f) => a.push([t, f]);
  add('Ngủ một giấc (qua 6 tiếng, đầy máu, ' + (TRO.lv ? 'nhận thêm ' + TRO.lv * 10 + '% kinh nghiệm)' : 'đau lưng tí)'), () => troSleep());
  add('Nấu mì tôm (hồi ' + (25 + TRO.lv * 10) + '% máu)', () => troEat()); add('Mở tủ thay đồ', () => aoOpen(null, 'ao')); add('Ngồi chế đồ', () => cheOpen());
  if (U) add('Sửa thành ' + U.name + (lk ? ' · ' + lk : ' (' + fmtMoney(troCost(U)) + ')'), () => troFix());
  add('Thôi', () => { });
  storyChoice(L.name, L.about + (U ? ' · tiền của anh: ' + fmtMoney(G.money) : ''), a.map(q => q[0]), i => a[i][1]()); return true;
}
function troSleep() {
  if (G.stars) { toast('Công an đang lùng ngoài kia, ngủ sao nổi!', 3); return false; } const s0 = HOMES.sleeps; homeSleep(TRO.H); if (HOMES.sleeps === s0) return false;
  TRO.rest = TRO.lv ? 420 : 0; fadeFlash(); if (TRO.lv) toast('Ngủ ngon! 7 phút tới nhận thêm ' + TRO.lv * 10 + '% kinh nghiệm', 4); else toast('Ngủ chiếu dưới đất, sáng dậy đau hết cả lưng. Kiếm tiền sửa phòng thôi!', 4); save(); return true;
}
function troEat() { if (G.t < TRO.eatT) { toast('Vừa ăn xong, bụng còn no căng'); return false; } TRO.eatT = G.t + 60; clHeal(0.25 + TRO.lv * 0.1); htAdd('quan', 1); toast(['Mì tôm úp, không người lái. Vẫn ngon!', 'Mì tôm trứng, thêm cọng hành.', 'Mì xào bò, có cả rau.', 'Cơm nóng, cá kho, tủ lạnh có bia.', 'Bít tết tự làm. Ai ngờ có ngày này!'][TRO.lv], 4); return true; }
function troFix() {
  const n = TRO.lv + 1, U = TRO_LV[n]; if (!U) return false; const lk = troLock(n); if (lk) { toast('Muốn sửa lên nữa thì ' + lk.replace('🔒 ', '').toLowerCase() + ' của Hành trình đã', 4); sfxFail(); return false; }
  if (!clPay(troCost(U))) return false; TRO.lv = n; G.dispMoney = G.money; sfxCash(); fadeFlash(); xpGain(40 * n, 'sửa phòng trọ'); sfxSuccess(); bigMsg(U.name, U.about, 'good', 4);
  if (n === 1) storySay('Cô Mận', 'Ơ, quét vôi rồi à? Trông ra dáng cái phòng rồi đấy!', 0); else if (n === 2) storySay('Cô Mận', 'Có cả tủ lạnh cơ à? Dạo này làm ăn khá nhỉ!', 0);
  else if (n === 3) storySay('Cô Mận', 'Điều hòa chạy vừa vừa thôi nhé, tiền điện cháu tự trả đấy!', 0); else storySay('Cô Mận', 'Trời ơi, phòng cháu đẹp hơn nhà cô rồi. Cho cô chụp ảnh khoe hàng xóm nhé!', 0);
  save(); return true;
}
// where the opening leaves the player: in the room, in the morning
function troWake() { const H = TRO.H; if (!H) return false; P.x = H.at[0]; P.y = H.at[1]; P.vx = P.vy = 0; P.a = P.aimYaw = Math.atan2(H.ny, H.nx); CAM.yaw = Math.atan2(-H.ny, -H.nx); CAM.userT = 9; cam.x = P.x; cam.y = P.y; fadeFlash(); return true; }
function troMap(c, pos, S0, u, mini, mapHit) {
  const H = TRO.H; if (!H) return; const [x, y] = pos(H.x, H.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, (mini ? 0.62 : 0.95) * u, '🛏', 'rgba(216,120,40,0.96)'); if (mapHit) mapHit(x, y, 12 * u, 'PHÒNG TRỌ CỦA ANH · ' + TRO_LV[TRO.lv].name.toLowerCase());
}
const troSaveData = () => ({ lv: TRO.lv, met: TRO.met });
function troRestore(d) { const o = d && typeof d === 'object' ? d : {}; TRO.lv = clamp(o.lv | 0, 0, TRO_LV.length - 1); TRO.met = o.met ? 1 : 0; TRO.rest = 0; TRO.eatT = 0; }
