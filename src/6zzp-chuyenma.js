'use strict';
/* =====================================================================
   CHUYỆN MA VÀ BÍ ẨN BAN ĐÊM (người dùng chọn: thế giới đặc sắc hơn, phần 6)
   XÓM CŨ ở rìa nam thành phố: nhà hoang, giếng cổ, cây đa, nghĩa địa, bến xe buýt cuối cùng. Năm bí ẩn, mỗi bí ẩn cho
   một kỷ vật của cô Mây và anh Lâm (người lái chuyến xe cuối, mất trong đêm bão); đủ năm thì mở đoạn kết ở giếng cổ.
   Chỉ có chuyện từ 19h tới 5h. Sổ tay ở điện thoại (U), ngăn SỔ TAY. Hồn ma là hình vẽ riêng (ghMay, ghLam), không dùng
   người quét thật; không máu me, chỉ gió, nến và sương.
   ===================================================================== */
const GHO = { on: KM_ON, got: {}, end: false, k: 0, near: false, t: 0, lit: [0, 0, 0, 0], gust: 0, show: null, w: null, tree: null, ride: null, bus: null, fin: null, seen: 0, snd: 0, blue: true, dark: 0, calm: 0, bx: 0, by: 0 };
const GHO_X = 4700, GHO_Y = 5960, GHO_WELL = [4794, 5894], GHO_TREE = [4540, 5945], GHO_STOP = [4590, 5786], GHO_LANE = 5744, GHO_GATE = [4700, 5792];
const GHO_CAN = [[4756, 5966, 'bàn thờ'], [4646, 5968, 'góc sảnh'], [4644, 6034, 'buồng trái'], [4756, 6034, 'buồng phải']];
const GHO_TOMB = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) GHO_TOMB.push([4570 - i * 30, 6036 + j * 34]);
const GHO_LAM = 11, GHO_CEM = { x0: 4456, y0: 6014, x1: 4592, y1: 6128 };
const GHO_KEY = [
  { k: 'anh', ic: '🖼️', n: 'Nhà hoang số 13', got: 'Tấm ảnh cưới', how: 'Đêm tới nhà hoang ở Xóm Cũ, thắp sáng cả bốn cây nến trước khi gió thổi tắt', st: 'Trong ảnh, cô Mây cười rất tươi cạnh một anh mặc áo tài xế.' },
  { k: 'bia', ic: '🔥', n: 'Đốm lửa nghĩa địa', got: 'Mảnh bia khắc tên Lâm', how: 'Đêm ra nghĩa địa Xóm Cũ, đi chậm theo đốm lửa xanh, đừng chạy', st: 'Ngôi mộ không ai nhang khói là của anh Lâm, tài xế chuyến xe cuối.' },
  { k: 'hen', ic: '🌳', n: 'Cây đa gọi tên', got: 'Lời hẹn trên thân cây', how: 'Đứng dưới gốc đa lúc đêm rồi bước đi. Ai gọi cũng đừng quay đầu', st: '"Mây chờ anh ở giếng. Chuyến cuối về là cưới." Nét khắc còn nguyên.' },
  { k: 'khan', ic: '👻', n: 'Người xin đi nhờ', got: 'Chiếc khăn tay thêu mây', how: 'Đêm lái xe tới chân đèo, có người áo trắng đứng vẫy bên đường', st: 'Đêm bão năm ấy cô ra tận chân đèo đón anh, rồi không thấy về nữa.' },
  { k: 've', ic: '🚌', n: 'Chuyến xe số 0', got: 'Tấm vé cuối cùng', how: 'Từ 23h tới 4h đợi ở bến xe Xóm Cũ. Lên xe thì trả lời cho đúng', st: 'Anh Lâm vẫn chạy chuyến ấy mỗi đêm, tìm một người khách chưa đón được.' },
];
const ghoNight = () => { const c = G.clock % 1440; return c >= 1140 || c < 300; }, ghoLate = () => { const c = G.clock % 1440; return c >= 1380 || c < 240; }, ghoN = () => GHO_KEY.filter(q => GHO.got[q.k]).length;
const ghoClear = (x, y) => GHO.on && x > 4440 && x < 4850 && y > 5772 && y < 6136 && (x > 4618 && x < 4782 && y > 5910 && y < 6062 || Math.abs(x - GHO_X) < 14 && y < 5930 || x > 4448 && x < 4600 && y > 6004 || dist2(x, y, ...GHO_WELL) < 900 || dist2(x, y, ...GHO_STOP) < 1600);

/* ---------- the houses, walls and stones: run twice, for the solids and for the shapes ---------- */
function ghoGeo() {
  const r = mulberry32(1313), wall = KC('#b5ab8c', 14), wet = KC('#6a6d55', 14), wood = KC('#4a3626', 10), dk = KC('#2c231c', 10), stone = KC('#8b8c84', 7), moss = KC('#66704f', 14), tile = KC('#7d4a35', 9), x0 = 4634, x1 = 4766, y0 = 5950, y1 = 6048, H = 27;
  const W = (a, b, c, d, h) => { kBox(a, 0, b, c, h || H, d, wall, true); kBox(a - 0.15, 0, b - 0.15, c + 0.15, 4 + r() * 3, d + 0.15, wet); };
  const shut = (x, y, s) => { kBox(x - 6, 8, y - 0.3 * s, x + 6, 20, y + 0.4 * s, [0.05, 0.05, 0.06, 20]); kBox(x - 6.6, 7, y, x + 6.6, 8, y + 0.9 * s, wood); for (const q of [-4, 3]) kBox(x + q - 2.6, 8, y + 0.4 * s, x + q + 2, 20 - r() * 5, y + 0.8 * s, wood); for (let k = 0; k < 2; k++) kBox(x - 7, 10 + k * 5 + r() * 2, y + 0.8 * s, x + 7, 11.6 + k * 5, y + 1.1 * s, dk); };
  // outer walls (a door in the middle of the front, a collapsed gap at the back right), inner walls with doorways
  W(x0, y0, 4691, y0 + 3); W(4709, y0, x1, y0 + 3); kBox(4691, 21, y0, 4709, H, y0 + 3, wall); W(x0, y0, x0 + 3, y1); W(x1 - 3, y0, x1, y1); W(x0, y1 - 3, 4722, y1); W(4722, y1 - 3, 4738, y1, 9); W(4738, y1 - 3, x1, y1, 19);
  W(x0, 5996, 4660, 5999); W(4677, 5996, 4723, 5999); W(4740, 5996, x1, 5999); W(4698.5, 5999, 4701.5, y1); for (const x of [4668.5, 4731.5]) kBox(x - 8.5, 20, 5996, x + 8.5, H, 5999, wall);
  for (const x of [4650, 4674, 4726, 4750]) shut(x, y0, -1); for (const x of [4655, 4680]) shut(x, y1, 1); kBox(4709.5, 0, y0 - 12, 4710.6, 19, y0, wood);
  // the veranda: posts, a sagging tiled roof; what is left of the main roof: rafters and patches of tiles
  for (const x of [4637, 4668, 4732, 4763]) { kCyl(x, y0 - 17, 0, 24, 1.3, 7, wood, true); } kBox(x0 - 2, 0, y0 - 20, x1 + 2, 1, y0, stone); kRoof(x0 - 5, y0 - 23, x1 + 5, y0 + 6, 24.5, 9, 3, tile);
  kFlat(x0 + 3, y0 + 3, x1 - 3, y1 - 3, 0.35, KC('#8d7a66', 13));
  if (KM.draw) {
    const g = chunkAt(GHO_X, 5998).g.solid, ym = 5999, zt = H + 17; sBeam(g, [x0, zt, ym], [x1, zt - 2.5, ym], 1.8, dk);
    for (let k = 0; k <= 11; k++) { const x = x0 + 2 + k * (x1 - x0 - 4) / 11; for (const e of [y0, y1]) { const br = r() < 0.2 ? 0.45 : 1; sBeam(g, [x, H, e], [x, lerp(H, zt - 1, br), lerp(e, ym, br)], 1.1, dk); } }
    for (let i = 0; i < 22; i++) for (let j = 0; j < 6; j++) for (const e of [y0, y1]) { const edge = i < 4 || i > 17 ? 0.75 : 0.22; if (r() > edge) continue; const a = x0 - 2 + i * 6.2, u = j / 6, v = (j + 1) / 6, s = e < ym ? 1 : -1, P0 = (x, q) => [x, lerp(H + 0.8, zt + 0.8, q) - (r() * 0.5), lerp(e - s * 3, ym, q)], c = 0.75 + r() * 0.4, col = [tile[0] * c, tile[1] * c, tile[2] * c, tile[3]], A = [P0(a, u), P0(a + 6.4, u), P0(a + 6.4, v), P0(a, v)]; g.quad(A[0], A[1], A[2], A[3], [0, 0.8, -0.6 * s], col); g.quad(A[3], A[2], A[1], A[0], [0, -0.8, 0.6 * s], dk); }
    // ivy up the walls, weeds in the cracks, rubble under the gap
    for (let k = 0; k < 150; k++) { const f = r() < 0.6, x = f ? lerp(x0, x1, r()) : r() < 0.5 ? x0 - 0.6 : x1 + 0.6, z = f ? y0 - 0.7 : lerp(y0, y1, r()); if (f && Math.abs(x - 4700) < 12) continue; const t = f ? Math.abs(Math.sin(x * 0.13)) : Math.abs(Math.sin(z * 0.17)), h = r() * H * t; g.ico(x, h, z, 1 + r() * 1.5, [0.13 + r() * 0.1, 0.24 + r() * 0.14, 0.1, 10], 0.8); }
    for (let k = 0; k < 40; k++) { const x = 4730 + (r() - 0.5) * 34, z = y1 + (r() - 0.6) * 22; g.ico(x, 0.7, z, 0.8 + r() * 1.7, r() < 0.5 ? wall : tile, 0.7); }
  }
  // inside: the altar, an upturned table, the bed, the wardrobe, a cot
  kBox(4752, 0, 5958, 4762, 11, 5976, KC('#6a2f20', 10), true); kBox(4760, 11, 5962, 4762.5, 21, 5972, KC('#8a3a22', 10)); kBox(4761.8, 13, 5964, 4759.8, 19.5, 5970, KC('#c9a24a')); for (const z of [5960, 5974]) kCyl(4757, z, 11, 14.5, 1.1, 8, KC('#3f6f8f'));
  kBox(4668, 2, 5976, 4684, 3.4, 5988, wood); kBox(4668, 0, 5976, 4669.4, 9, 5988, wood); for (const z of [5977, 5986]) kBox(4669, 5, z, 4678, 6, z + 1, wood);
  kBox(4642, 0, 6006, 4656, 5, 6030, wood, true); kBox(4642.6, 5, 6006.6, 4655.4, 6.4, 6029.4, KC('#b7ad95')); kBox(4640, 0, 6004, 4657, 13, 6005.4, wood); kBox(4680, 0, 6036, 4696, 22, 6044, dk, true); kBox(4687.7, 2, 6035.6, 4688.3, 20, 6036, KC('#8a6a3a'));
  kBox(4746, 0, 6006, 4761, 9, 6016, wood, true); kBox(4760.4, 10, 6004, 4762.6, 24, 6018, KC('#8a6a3a')); kBox(4760, 11, 6005, 4760.6, 23, 6017, [0.25, 0.3, 0.33, 20]);
  // the well: a ring of stones, two posts, a beam with a rope
  { const [x, y] = GHO_WELL; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, c = 0.85 + r() * 0.3; if (KM.draw) chunkAt(x, y).g.solid.rbox(x + Math.cos(a) * 9.4, y + Math.sin(a) * 9.4, a, 3, 4.6, 0, 8.4 + r() * 0.8, k % 3 ? [stone[0] * c, stone[1] * c, stone[2] * c, 7] : moss); } if (!KM.draw) addCirc(x, y, 11, 'post'); kCyl(x, y, 0, 2.2, 8.4, 14, [0.02, 0.05, 0.06, 20]); for (const s of [-1, 1]) kBox(x + s * 12 - 0.9, 0, y - 0.9, x + s * 12 + 0.9, 25, y + 0.9, wood); kCyl(x, y, 6, 23, 0.25, 4, KC('#a08a5a')); if (KM.draw) { const g = chunkAt(x, y).g.solid; sBeam(g, [x - 15, 24, y], [x + 15, 24, y], 1.6, wood); g.cyl(x, y, 4.5, 8, 1.8, 8, wood, dk); } }
  // the banyan: a plaited trunk, hanging roots, red ribbons, a bowl for incense
  { const [x, y] = GHO_TREE; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; kCyl(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 0, 46 + r() * 14, 3.6 + r() * 1.6, 7, KC(k % 2 ? '#5a4b3a' : '#4d4234', 10)); } if (!KM.draw) addCirc(x, y, 12, 'tree'); kCyl(x, y, 0, 60, 6.4, 9, KC('#54463a', 10)); for (let k = 0; k < 26; k++) { const a = r() * TAU, d = 16 + r() * 34, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; kCyl(u, v, d < 24 ? 0 : 26 + r() * 14, 58, 0.25 + r() * 0.35, 5, KC('#6b5a46', 10)); }
    if (KM.draw) { const g = chunkAt(x, y).g.solid; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r(); sBeam(g, [x, 42 + r() * 10, y], [x + Math.cos(a) * 34, 60 + r() * 8, y + Math.sin(a) * 34], 3.4, KC('#54463a', 10)); sBeam(g, [x + Math.cos(a) * 5, 5, y + Math.sin(a) * 5], [x + Math.cos(a) * 18, 0.4, y + Math.sin(a) * 18], 2.6, KC('#54463a', 10)); } }
    kBox(x + 11.4, 14, y - 6, x + 11.8, 15.4, y + 6, KMC.red); kCyl(x + 17, y, 0, 3, 2.2, 9, KC('#9a9488')); for (let k = 0; k < 3; k++) kCyl(x + 16.4 + k * 0.6, y + (k - 1) * 0.6, 3, 7, 0.12, 4, KMC.red); }
  // the graves inside a low wall
  { const C = GHO_CEM, w = (a, b, c, d) => { kBox(a, 0, b, c, 6, d, moss, true); kBox(a - 0.4, 6, b - 0.4, c + 0.4, 6.8, d + 0.4, stone); }; w(C.x0, C.y0, C.x1, C.y0 + 2); w(C.x0, C.y1 - 2, C.x1, C.y1); w(C.x0, C.y0, C.x0 + 2, C.y1); w(C.x1 - 2, C.y0, C.x1, 6058); w(C.x1 - 2, 6082, C.x1, C.y1); for (const y of [6058, 6082]) { kBox(C.x1 - 3, 0, y - 1.8, C.x1 + 1.4, 15, y + 1.8, stone, true); kBox(C.x1 - 3.8, 15, y - 2.6, C.x1 + 2.2, 16.4, y + 2.6, tile); }
    GHO_TOMB.forEach(([x, y], i) => { const c = 0.7 + r() * 0.4, s = [stone[0] * c, stone[1] * c, stone[2] * c, 7], lam = i === GHO_LAM; kBox(x - 9, 0, y - 5, x + 9, lam ? 1.2 : 2.6 + r(), y + 5, lam ? moss : s, false); kBox(x - 10.4, 0, y - 4, x - 8, lam ? 7 : 13, y + 4, lam ? KC('#5d5f57', 7) : s, true); if (!lam) { kBox(x - 11, 13, y - 5, x - 7.4, 15, y + 5, i % 3 ? tile : moss); kCyl(x + 6, y, 2.6, 4.4, 1, 7, KC('#9a9488')); kBox(x - 8, 4, y - 2.4, x - 7.8, 8.6, y + 2.4, KC('#3a3a36')); } }); }
  // the last stop: a rusty shelter, a bench, the sign, two dead lamps at the gate of the hamlet
  { const [x, y] = GHO_STOP, ru = KC('#6b4a38', 11); for (const u of [-17, 17]) for (const v of [2, 13]) kCyl(x + u, y + v, 0, 24, 0.7, 5, ru, true); kBox(x - 20, 24, y - 1, x + 20, 25, y + 16, ru); kBox(x - 17, 3, y + 12, x + 17, 22, y + 13, [0.3, 0.34, 0.32, 20], true); kBox(x - 13, 5, y + 6, x + 13, 6, y + 11, wood); for (const u of [-11, 11]) kBox(x + u - 0.7, 0, y + 6, x + u + 0.7, 5, y + 11, dk); kCyl(x + 26, y - 1, 0, 26, 0.6, 5, ru, true); kBox(x + 12, 19, y - 1.6, x + 40, 28, y - 0.9, KC('#2f5f78', 11)); }
  for (const s of [-1, 1]) { kBox(GHO_X + s * 15 - 2, 0, 5790, GHO_X + s * 15 + 2, 27, 5794, moss, true); kBox(GHO_X + s * 15 - 2.8, 27, 5789, GHO_X + s * 15 + 2.8, 28.6, 5795, tile); } kBox(GHO_X - 13, 21, 5791, GHO_X + 13, 27, 5793, wood);
  if (KM.draw) { const pt = KC('#6d6250', 5); for (const [a, b, c, d] of [[GHO_X - 8, 5772, GHO_X + 8, 5930], [GHO_X + 8, 5890, 4782, 5902], [4560, 5894, GHO_X - 8, 5906], [4604, 5906, 4616, 6076], [4592, 6064, 4604, 6076], [4546, 5906, 4558, 5936]]) kFlat(a, b, c, d, 0.35, pt); const ch = chunkAt(...GHO_STOP); signBoard(ch, 'BẾN CUỐI · SỐ 0', '#e8f0ff', 'label', GHO_STOP[0] + 13, GHO_STOP[0] + 39, GHO_STOP[1] - 1.7, 20, 27, 'N'); signBoard(chunkAt(...GHO_GATE), 'XÓM CŨ', '#d8cfae', 'label', GHO_X - 12, GHO_X + 12, 5790.8, 21.6, 26.4, 'N'); }
}
if (GHO.on) {
  for (const A of [trees, palms, PINES, ISL_TREES]) cbDrop(A, t => t.y > 5890 && ghoClear(t.x, t.y)); for (const c of [...circs].filter(c => c.y > 5890 && ghoClear(c.x, c.y))) rmCirc(c);
  ghoGeo(); withRng(1313, () => { for (const [dx, dy, r] of [[0, 0, 62], [-22, 14, 46]]) { let x = GHO_TREE[0] + dx; while (hash3(x | 0, (GHO_TREE[1] + dy) | 0, 31) % 10 >= 6) x++; addTree(x, GHO_TREE[1] + dy, r, true); } });   // a round green crown (kind 0 in 3b-scene.js), not a flame tree LAND_LABELS.push({ x: GHO_X, y: GHO_Y + 60, t: 'XÓM CŨ' });
}
function buildChuyenMa() { if (!GHO.on) return; KM.draw = true; ghoGeo(); KM.draw = false; }

/* ---------- the shapes of the dead: no faces, dress and hair fading to nothing ---------- */
function ghoInit() {
  if (IM.ghMay) return; const mk = (k, n, f) => { const g = new Geo(); f(g); IM[k] = glInst(g, n); };
  const lathe = (g, L, c, x0, z0) => { const n = 12; for (let i = 0; i + 1 < L.length; i++) for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, Q = (t, q) => [(x0 || 0) + Math.cos(t) * q[1] * (q[2] || 1), q[0], (z0 || 0) + Math.sin(t) * q[1]], m = (a + b) / 2, s = (L[i][1] - L[i + 1][1]) / Math.max(0.5, L[i + 1][0] - L[i][0]); g.quad(Q(a, L[i]), Q(b, L[i]), Q(b, L[i + 1]), Q(a, L[i + 1]), [Math.cos(m), s, Math.sin(m)], c); } };
  const arm = (g, s, a, b, c) => sBeam(g, a, b, 1.7, c);
  mk('ghMay', 6, g => { const w = [0.94, 0.95, 0.98], h = [0.03, 0.03, 0.045], sk = [0.86, 0.87, 0.88]; lathe(g, [[0.4, 5.2, 0.8], [3, 4.1, 0.8], [7, 2.7, 0.8], [9.6, 1.9, 0.8], [11.6, 2.3, 0.8], [13.6, 2.2, 0.75], [14.3, 0.8]], w); for (const s of [-1, 1]) { arm(g, s, [0, 13.4, s * 2.2], [0.6, 10.2, s * 3.1], w); arm(g, s, [0.6, 10.2, s * 3.1], [2.6, 8.2, s * 1.2], w); g.ico(2.8, 8, s * 0.8, 0.6, sk, 1); } g.ico(0.2, 16, 0, 1.45, sk, 1.2); lathe(g, [[7, 1.3, 0.5], [10, 1.9, 0.6], [14, 2, 0.8], [16.4, 1.75], [17.6, 1.2], [18, 0.1]], h, -0.65); for (const s of [-1, 1]) sBeam(g, [0.9, 17.2, s * 1.1], [0.9, 11.6, s * 1.5], 0.9, h); });
  mk('ghLam', 8, g => { const b = [0.36, 0.5, 0.66], p = [0.12, 0.15, 0.2], sk = [0.8, 0.83, 0.85]; for (const s of [-1, 1]) { lathe(g, [[0.5, 0.7], [5, 1.1], [9, 1.3]], p, 0, s * 1.2); arm(g, s, [0, 14, s * 2.3], [0.3, 10.8, s * 2.8], b); arm(g, s, [0.3, 10.8, s * 2.8], [1.4, 8.2, s * 2.6], b); g.ico(1.5, 7.8, s * 2.6, 0.65, sk, 1); } lathe(g, [[8.6, 1.9, 0.7], [11, 2.2, 0.7], [14, 2.3, 0.7], [15, 0.8]], b); g.ico(0.1, 16.7, 0, 1.45, sk, 1.2); lathe(g, [[17.2, 1.75], [18.3, 1.9], [18.7, 0.2]], p); g.box(1.2, 17.2, -1.2, 2.7, 17.5, 1.2, p); });
  mk('ghCan', 8, g => { g.cyl(0, 0, 0, 0.5, 1.4, 9, [0.55, 0.42, 0.2], [0.45, 0.34, 0.16]); g.cyl(0, 0, 0.5, 4, 0.55, 7, [0.93, 0.9, 0.8], [0.8, 0.78, 0.7]); });
  mk('ghChair', 2, g => { const c = [0.24, 0.16, 0.1]; g.box(-3, 5, -3, 3, 5.8, 3, c); for (let k = 0; k < 5; k++) g.box(-3.6 - 0, 5.8, -2.8 + k * 1.3, -3, 15, -2.4 + k * 1.3, c); g.box(-3.8, 14, -3.2, -2.8, 16, 3.2, c); for (const s of [-3, 2.5]) { g.box(-3, 0.8, s, -2.4, 5, s + 0.5, c); g.box(2.4, 0.8, s, 3, 5, s + 0.5, c); g.box(-6, 0, s, 5, 0.8, s + 0.5, c); g.box(-3, 9, s, 3, 9.6, s + 0.5, c); } });
  mk('ghDen', 30, g => { g.cyl(0, 0, 0, 7, 2.6, 8, [1, 0.72, 0.34], [1, 0.8, 0.5]); });
}
// a spirit at x, y, facing a; v 0..1 how much of it is there
function ghoSpirit(m, x, y, a, v, z, dim) { if (v <= 0.02) return; const q = 0.35 + 0.65 * v, f = (0.55 + 0.45 * R3.night) * v * (dim || 1), h = (z || 0) + 0.8 + Math.sin(G.t * 1.7 + x) * 0.5; instPush(IM[m], x, h, y, a, 0, Math.sin(G.t * 1.1) * 0.03, 1, 0.7 * q + 0.2, 0.82 * q + 0.14, 0.95 * q + 0.05, 0.1 + 0.35 * f, q); const ba = QB.billA; qPush(ba, x, h + 10, y, 46, ...atCell(AT.soft), 0, 1, 0.35, 0.6, 0.9, 0.26 * f); qPush(ba, x, h + 1, y, 26, ...atCell(AT.soft), 0, 1, 0.4, 0.65, 0.9, 0.3 * f); }
const ghoShow = (m, x, y, t, a) => { GHO.show = { m, x, y, t, T: t, a: a === undefined ? Math.atan2(P.y - y, P.x - x) : a }; };

/* ---------- sound: wind, an owl, a music box ---------- */
function ghoWhisper(x, y, g) { if (!AU.ctx) return; const v = (g || 1) * Math.max(0.35, vol(x, y)), d = spat(x, y); for (let k = 0; k < 5; k++) nz(0.12 + Math.random() * 0.1, rr(1400, 3200), 0.1 * v, 'bandpass', 5, d, AU.ctx.currentTime + k * 0.14); }
function ghoSting() { if (!AU.ctx) return; for (const f of [311, 330, 466, 494]) tone(f, 1.6, 0.09, 'sawtooth', 0, f * 0.97); tone(48, 1.4, 0.5, 'sine', 0, 30); nz(0.9, 900, 0.3, 'bandpass', 0.7); }
function ghoBox(n) { const L = [0, 7, 12, 11, 7, 3, 2, 0]; for (let k = 0; k < (n || 8); k++) tone(523 * Math.pow(2, L[k % 8] / 12), 1.1, 0.07, 'sine', k * 0.42); }
function ghoChime() { [0, 4, 7, 12, 16].forEach((s, k) => tone(392 * Math.pow(2, s / 12), 1.4, 0.09, 'triangle', k * 0.13)); }

/* ---------- a keepsake found ---------- */
function ghoGive(k) {
  if (GHO.got[k]) return; const q = GHO_KEY.find(o => o.k === k); GHO.got[k] = 1; ghoChime(); const n = ghoN(); bigMsg(q.ic + ' ' + q.got, q.st, '', 5); G.money += 200000; xpGain(80, 'bí ẩn: ' + q.n.toLowerCase()); setTimeout(() => toast(n < 5 ? 'Sổ tay bí ẩn ' + n + '/5 · xem trong điện thoại (' + (IN.touch ? 'nút điện thoại' : 'U') + '), ngăn SỔ TAY' : 'Đủ 5 kỷ vật rồi! Đêm nay ra GIẾNG CỔ ở Xóm Cũ, trả lại cho hai người', 6), 5200); save();
}

/* ---------- key G ---------- */
function ghoGirlAt() {   // on the verge beside the road at the foot of the pass
  if (GHO.gp) return GHO.gp; const f = DEO.foot, rd = (x, y) => onRoadway(x, y) || surfaceAt(x, y).k === 'road', ok = (x, y) => !rd(x, y) && !solidAt(x, y) && !circAt(x, y, 7) && groundZ(x, y) < 14 && !(elevTop(x, y) > 1) && seaD(x, y) < -10;
  for (let d = 24; d < 260; d += 6) for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d; if (!ok(x, y)) continue; for (let q = 0; q < 12; q++) if (rd(x + Math.cos(q * 0.524) * 20, y + Math.sin(q * 0.524) * 20) && !(elevTop(x + Math.cos(q * 0.524) * 20, y + Math.sin(q * 0.524) * 20) > 1)) return GHO.gp = [x, y]; }
  return GHO.gp = [f.x + 40, f.y];
}
function ghoAt() {
  if (!GHO.on || !P.active || P.downT > 0 || G.over || ZG.on || MGM.on || G.mission) return null; const nt = ghoNight(), n = (p, r) => dist2(P.x, P.y, p[0], p[1]) < r * r;
  if (P.car) return nt && !GHO.got.khan && !GHO.ride && P.car.driver === 'player' && !P.car.boat && Math.hypot(P.car.vx, P.car.vy) < 40 && n(ghoGirlAt(), 70) ? 'di' : null;
  if (!GHO.near || CLP.sit) return null; if (n(GHO_STOP, 26)) return nt ? ghoLate() ? GHO.bus && GHO.bus.st === 'wait' ? 'xe' : null : 'doi2' : 'doi1'; if (n(GHO_WELL, 24)) return GHO.end ? 'gieng3' : nt && ghoN() === 5 ? 'gieng2' : 'gieng1';
  if (!nt) return null; if (n(GHO_TREE, 34) && !GHO.tree && !GHO.got.hen) return 'da'; if (!GHO.got.anh) for (let i = 0; i < 4; i++) if (!GHO.lit[i] && n(GHO_CAN[i], 16)) return 'nen' + i; if (n(GHO_TOMB[GHO_LAM], 22) && (GHO.got.bia || GHO.w && GHO.w.done)) return 'huong'; return null;
}
function ghoHint() { const k = ghoAt(); return k ? clKey() + ({ di: 'CHO CÔ GÁI ÁO TRẮNG ĐI NHỜ', xe: 'LÊN CHUYẾN XE SỐ 0', doi1: 'NGỒI CHỜ ĐẾN TỐI', doi2: 'NGỒI CHỜ ĐẾN NỬA ĐÊM', gieng1: 'NHÌN XUỐNG GIẾNG', gieng2: 'TRẢ LẠI NĂM KỶ VẬT', gieng3: 'NGỒI NGHỈ BÊN GIẾNG', da: 'ĐỨNG DƯỚI GỐC ĐA', huong: 'THẮP HƯƠNG' }[k] || 'THẮP NẾN') : null; }
function ghoAction() {
  const k = ghoAt(); if (!k) return false;
  if (k === 'doi1') { G.clock = Math.floor(G.clock / 1440) * 1440 + 1145; toast('Trời tối dần, sương lên từ phía nghĩa địa...', 4); if (AU.ctx) nz(2.4, 300, 0.2, 'lowpass', 0.6); } else if (k === 'doi2') { G.clock = Math.floor(G.clock / 1440) * 1440 + 1382; toast('23 giờ. Có tiếng máy nổ rất xa, mà đường thì vắng tanh...', 4); }
  else if (k === 'di') ghoPick(); else if (k === 'xe') ghoBusRide(); else if (k === 'da') ghoTree(); else if (k === 'gieng2') ghoFinale();
  else if (k === 'gieng1') { toast(ghoNight() ? 'Đáy giếng có bóng trăng, và một bóng người đứng sau lưng anh...' : 'Giếng cạn từ lâu. Thành giếng có hàng chữ mờ: "Mây đợi Lâm"', 4); if (ghoNight()) { ghoWhisper(P.x, P.y); const a = Math.atan2(P.y - GHO_WELL[1], P.x - GHO_WELL[0]); ghoShow('ghMay', P.x + Math.cos(a) * 24, P.y + Math.sin(a) * 24, 1.4); } }
  else if (k === 'gieng3') { clHeal(1); toast('Nước giếng trong lại rồi. Gió mát rượi, khỏe cả người', 3); ghoBox(5); }
  else if (k === 'huong') { CLP.act = 'pray'; CLP.actT = 3; for (let q = 0; q < 6; q++) vkPuff(GHO_TOMB[GHO_LAM][0] + 6, GHO_TOMB[GHO_LAM][1], 5, rr(-3, 3), rr(-3, 3), rr(2, 3.4), 1.4, 7); if (!GHO.got.bia) { GHO.w = null; ghoShow('ghLam', GHO_TOMB[GHO_LAM][0] - 3, GHO_TOMB[GHO_LAM][1], 5); setTimeout(() => ghoGive('bia'), 1600); } else toast('Khói hương bay thẳng lên. Mong anh yên nghỉ', 3); }
  else { const i = +k.slice(3); GHO.lit[i] = 1; nz(0.25, 2600, 0.14, 'highpass', 0.6); const n = GHO.lit.filter(Boolean).length; if (n === 1) { GHO.gust = 13; toast('Nến thứ nhất. Thắp đủ bốn cây trước khi gió lùa: sảnh hai cây, mỗi buồng một cây', 5); ghoBox(8); } else if (n < 4) toast('Nến ' + n + '/4', 2); if (n === 4) { ghoShow('ghMay', 4738, 5968, 6, Math.PI); toast('Gió lặng. Cô áo trắng đứng bên bàn thờ, chỉ tay vào tấm ảnh...', 4); setTimeout(() => ghoGive('anh'), 2600); } else { const p = [[4720, 5985], [4670, 6020], [4720, 6030], [4650, 5985]][(i + 1) % 4]; ghoShow('ghMay', p[0], p[1], 1.3); if (AU.ctx) tone(90, 0.8, 0.2, 'sine', 0, 55); } }
  return true;
}

/* ---------- the banyan: walk away and never look back ---------- */
const GHO_CALL = ['Anh ơi...', 'Đợi em với...', 'Anh đánh rơi cái gì kìa!', 'Quay lại đây một chút thôi...', 'Lâm... có phải anh đó không?', 'Sau lưng anh có người...'];
function ghoTree() { GHO.tree = { t: 0, n: 0, c: 1.6 }; CAM.yaw = Math.atan2(5900 - P.y, GHO_X - P.x); CAM.userT = 0; toast('Luật của cây đa: bước ra cổng xóm, ai gọi cũng ĐỪNG QUAY ĐẦU NHÌN LẠI', 5); nz(1.6, 420, 0.24, 'lowpass', 0.6); }
function ghoTreeTick(dt) {
  const T = GHO.tree; T.t += dt; const dx = GHO_TREE[0] - P.x, dy = GHO_TREE[1] - P.y, d = Math.hypot(dx, dy); if (P.car || P.downT > 0 || !ghoNight()) { GHO.tree = null; return; }
  const look = (Math.cos(CAM.yaw) * dx + Math.sin(CAM.yaw) * dy) / (d || 1); if (T.t > 1.5 && d > 40 && look > 0.35) { GHO.tree = null; ghoSting(); GHO.dark = 1.2; const a = CAM.yaw; P.x = GHO_TREE[0] + 26; P.y = GHO_TREE[1] + 6; P.vx = P.vy = 0; cam.x = P.x; cam.y = P.y; ghoShow('ghMay', P.x + Math.cos(a) * 15, P.y + Math.sin(a) * 15, 1.5); toast('Anh đã quay lại nhìn... và thấy mình vẫn đứng dưới gốc đa', 4); return; }
  if ((T.c -= dt) <= 0) { T.c = rr(2, 3.2); const s = GHO_CALL[T.n++ % GHO_CALL.length], a = CAM.yaw + Math.PI + rr(-0.8, 0.8); ghoWhisper(P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, 1.3); toast('(sau lưng) "' + s + '"', 2); }
  if (d > 175) { GHO.tree = null; ghoGive('hen'); }
}

/* ---------- the wisp among the graves ---------- */
function ghoWisp(dt) {
  const near = dist2(P.x, P.y, 4524, 6070) < 190 * 190; if (GHO.got.bia || !near || P.car) { GHO.w = null; return; }
  if (!GHO.w) { const r = mulberry32(77 + (LH.day | 0)), L = []; while (L.length < 5) { const i = Math.floor(r() * 11); if (!L.includes(i)) L.push(i); } GHO.w = { L: [[GHO_CEM.x1 + 14, 6070], [GHO_CEM.x1 - 6, 6070], ...L.map(i => [GHO_TOMB[i][0] + 12, GHO_TOMB[i][1]]), [GHO_TOMB[GHO_LAM][0] + 14, GHO_TOMB[GHO_LAM][1]]], i: 0, x: GHO_CEM.x1 + 14, y: 6070, done: false, fl: 0 }; toast('Một đốm lửa xanh lập lòe trước cổng nghĩa địa. Đi thật chậm theo nó', 5); }
  const w = GHO.w, p = w.L[w.i], d = dist(P.x, P.y, w.x, w.y), e = dist(w.x, w.y, ...p); if (w.done) return;
  if (w.fl > 0) { w.fl -= dt; if (w.fl <= 0) { w.i = 0; [w.x, w.y] = w.L[0]; } return; }
  if (d < 70 && Math.hypot(P.vx, P.vy) > GHO_RUN && !G.over) { w.fl = 1.8; nz(0.5, 1800, 0.2, 'highpass', 0.5); toast('Anh chạy làm lửa hoảng, nó tắt rồi hiện lại ở cổng. Đi bộ thôi', 3); return; }
  if (e > 2) { if (d < 75) { const s = Math.min(e, 26 * dt); w.x += (p[0] - w.x) / e * s; w.y += (p[1] - w.y) / e * s; } } else if (d < 24) { if (w.i < w.L.length - 1) { w.i++; tone(660 + w.i * 60, 0.5, 0.07, 'sine'); } else { w.done = true; ghoChime(); toast('Lửa dừng trên ngôi mộ phủ rêu, không ai nhang khói', 4); } }
}

/* ---------- the girl on the road ---------- */
const GHO_LINE = ['Cảm ơn anh. Cho em về Xóm Cũ, gần bến xe cuối ạ.', 'Đêm nay lạnh quá, như đêm bão năm ấy...', 'Anh chạy chậm thôi. Người ta cũng hứa với em là chạy chậm.', 'Anh có thấy chiếc xe buýt nào chạy ngang đây không?', 'Sắp tới rồi. Mùi nước giếng, em nhận ra ngay.'];
function ghoPick() { GHO.ride = { v: P.car, t: 0, n: 0, c: 0.6 }; G.waypoint = { x: GHO_X, y: 5752 }; G.gpsT = 0; if (AU.ctx) nz(0.3, 500, 0.3, 'lowpass', 0.8); }
function ghoRideTick(dt) {
  const R = GHO.ride, v = P.car; if (v !== R.v || v.dead || v.wreck || !ghoNight()) { GHO.ride = null; if (P.active) toast('Quay sang thì ghế bên trống không... Cô gái lại đứng ở chân đèo', 4); return; }
  R.t += dt; if ((R.c -= dt) <= 0 && R.n < GHO_LINE.length) { R.c = R.n ? 13 : 7; toast('Cô gái: "' + GHO_LINE[R.n++] + '"', 4); }
  if (dist2(v.x, v.y, GHO_X, 5752) < 150 * 150) { GHO.ride = null; if (G.waypoint && Math.abs(G.waypoint.x - GHO_X) < 2) G.waypoint = null; ghoWhisper(P.x, P.y); ghoShow('ghMay', GHO_X, 5800, 5); toast('Tới nơi, ghế bên trống trơn, nệm ướt sũng. Chỉ còn một chiếc khăn tay', 5); setTimeout(() => ghoGive('khan'), 1500); }
}

/* ---------- the last bus ---------- */
const GHO_ASK = [['Bác tài không quay đầu lại, chỉ hỏi: "Chuyến này về đâu?"', ['Ra sân bay', 'Về Xóm Cũ, bến cuối', 'Đâu cũng được'], 1], ['"Ai còn đứng đợi ở bến cuối?"', ['Cô Mây, ở bên giếng', 'Không có ai đâu', 'Công an đấy, chạy đi'], 0], ['Cả xe im phăng phắc. "Nghe gọi sau lưng thì làm gì?"', ['Quay lại xem ai gọi', 'Bật nhạc thật to', 'Đi thẳng, đừng ngoái nhìn'], 2]];
function ghoBusRide() {
  const b = GHO.bus; b.st = 'ride'; const o = mgStart({ x: b.x, y: GHO_LANE, a: 0, ez: 6, seat: 5, back: true, bus: true, q: 0, w: 4 }); CAM.yaw = 0.5; CAM.pitch = 0.22; nz(0.7, 700, 0.3, 'lowpass', 0.6); toast('Cửa xe khép lại sau lưng. Khách trên xe không ai nói gì', 4); o.end = () => { b.st = 'off'; b.v = 90; };
  o.tick = dt => { b.v = Math.min(95, b.v + 40 * dt); b.x += b.v * dt; if (b.x > 5560) b.x = 3760; o.x = b.x + 8; o.y = GHO_LANE; if ((o.w -= dt) <= 0) { if (o.q < 3) { const Q = GHO_ASK[o.q]; o.w = 99; ghoWhisper(P.x, P.y); storyChoice('CHUYẾN XE SỐ 0', Q[0], Q[1], i => { if (MGM.on !== o) return; if (i === Q[2]) { o.q++; o.w = o.q < 3 ? 5 : 3.5; toast(['Bác tài gật đầu. Đèn trong xe sáng lên một chút', 'Tay lái run nhẹ. Cả xe quay nhìn anh', 'Bác tài cười. Ngoài cửa kính, sương tan dần'][o.q - 1], 3); } else { ghoSting(); GHO.dark = 1.4; mgEnd(); toast('Mắt tối sầm. Tỉnh dậy, anh vẫn ngồi ở bến... Đi hỏi thêm chuyện Xóm Cũ rồi thử lại', 5); } }); } else { const f = !GHO.got.ve; mgEnd(); if (f) ghoGive('ve'); else toast('Xe dừng ở đúng chỗ cũ. Bác tài vẫy tay', 3); } } };
  o.hint = () => 'CHUYẾN XE SỐ 0 · ESC: XUỐNG XE';
}
function ghoBusTick(dt) {
  if (GHO.end || !ghoLate() || !GHO.near) { if (GHO.bus && GHO.bus.st !== 'ride') GHO.bus = null; return; } const b = GHO.bus || (GHO.bus = { x: 3900, v: 95, st: 'come' });
  if (b.st === 'come') { const d = GHO_STOP[0] - b.x; b.v = Math.min(95, Math.max(8, d * 0.6)); b.x += b.v * dt; if (d < 2) { b.st = 'wait'; b.w = 26; b.v = 0; if (AU.ctx) nz(1.1, 1500, 0.2 * vol(b.x, GHO_LANE), 'highpass', 0.5); } } else if (b.st === 'wait') { if ((b.w -= dt) <= 0) b.st = 'off'; } else if (b.st === 'off') { b.v = Math.min(95, b.v + 30 * dt); b.x += b.v * dt; if (b.x > 5560) { b.x = 3760; b.st = 'come'; } }
  if ((b.s = (b.s || 0) - dt) <= 0) { b.s = 0.34; const V = vol(b.x, GHO_LANE); if (V > 0.03) { tone(46 + b.v * 0.2, 0.4, 0.2 * V, 'triangle', 0, 44); } }
}

/* ---------- the end of the story, at the well ---------- */
function ghoFinale() {
  const o = mgStart({ x: 4756, y: 5892, a: Math.PI, st: 0 }); GHO.fin = o; CAM.yaw = Math.PI - 0.35; CAM.pitch = 0.17; o.end = () => { GHO.fin = null; }; ghoBox(16); toast('Năm kỷ vật chìm xuống giếng, từng món một phát sáng...', 5); let said = 0; o.den = Array.from({ length: LOWEND ? 14 : 28 }, (_, k) => ({ x: 4700 + Math.cos(k * 2.4) * (12 + k * 4), y: 5880 + Math.sin(k * 2.4) * (12 + k * 3), s: 0.7 + (k * 7 % 10) / 14, d: (k % 9) * 0.5 }));
  const L = [[4, 'Trong nhà hoang có người bước ra. Ngoài cổng, chiếc xe số 0 tắt máy.'], [9, 'Mây: "Anh về trễ quá." · Lâm: "Mưa to, đường trơn... Anh xin lỗi."'], [14, 'Mây: "Về là được rồi." Cả xóm bỗng thơm mùi hoa cau.'], [19, 'Hai người quay sang, cúi đầu cảm ơn anh.']];
  o.tick = () => { cbDrop(zombies, z => dist2(z.x, z.y, P.x, P.y) < 90000); if (said < L.length && o.t > L[said][0]) toast(L[said++][1], 4.6); if (o.t > 9 && !o.c1) { o.c1 = 1; ghoBox(16); } if (o.t > 17 && !o.c2) { o.c2 = 1; ghoChime(); } if (o.t > 25) { mgEnd(); if (!GHO.end) { GHO.end = true; GHO.bus = null; G.money += 2000000; bigMsg('CHUYẾN XE ĐÃ VỀ BẾN', 'Giải xong cả 5 bí ẩn Xóm Cũ · thưởng 2.000.000₫', '', 5); xpGain(400, 'giải xong chuyện Xóm Cũ'); setTimeout(() => toast('Đốm lửa xanh từ nay theo anh mỗi đêm, soi đường (bật/tắt trong SỔ TAY)', 6), 5200); save(); } } };
  o.hint = () => 'ĐOẠN KẾT XÓM CŨ';
}

/* ---------- every frame ---------- */
const GHO_RUN = 44;
function ghoTick(dt) {
  if (!GHO.on) return; const nt = ghoNight(); GHO.near = dist2(P.x, P.y, GHO_X, GHO_Y) < 620 * 620 || !!(MGM.on && MGM.on.bus); const on = GHO.near && nt && !ZG.on; GHO.k += ((on ? clamp(1.25 - dist(P.x, MGM.on && MGM.on.bus ? GHO_Y : P.y, MGM.on && MGM.on.bus ? P.x : GHO_X, GHO_Y) / 560, 0, 1) * (GHO.end ? 0.35 : 1) : 0) - GHO.k) * Math.min(1, dt * 0.8); GHO.dark = Math.max(0, GHO.dark - dt);
  if (GHO.show && (GHO.show.t -= dt) <= 0) GHO.show = null; if (GHO.ride) ghoRideTick(dt); if (GHO.tree) ghoTreeTick(dt);
  if (!GHO.seen && P.active && nt && !G.mission && !GHO.msg && G.t > 240 && G.stars === 0 && !MGM.on && G.state === 'play') { GHO.msg = 1; phAdd('Chú Sáu', 'Nghe bảo đêm nào Xóm Cũ phía nam cũng có đèn sáng, mà xóm đó bỏ hoang mấy chục năm rồi. Con có gan thì ghé coi, chú ghi mấy chuyện lạ vào SỔ TAY trong điện thoại.', 'xomcu'); }
  if (!GHO.near) return; GHO.t += dt; if (!GHO.seen && dist2(P.x, P.y, GHO_X, GHO_Y) < 220 * 220) { GHO.seen = 1; bigMsg('XÓM CŨ', nt ? 'Người ta bỏ đi hết từ đêm bão năm ấy...' : 'Ban ngày chỉ là xóm hoang. Đêm xuống hãy quay lại', '', 4); xpGain(30, 'khám phá Xóm Cũ'); }
  ghoBusTick(dt); if (!on) { GHO.lit = [0, 0, 0, 0]; GHO.w = null; return; } ghoWisp(dt);
  const n = GHO.lit.filter(Boolean).length; if (!GHO.got.anh && n && n < 4 && (GHO.gust -= dt) <= 0) { GHO.gust = 11; const L = [0, 1, 2, 3].filter(i => GHO.lit[i]), i = pick(L); GHO.lit[i] = 0; nz(1.1, 700, 0.3, 'bandpass', 0.8); toast('Gió lùa qua mái thủng, nến ở ' + GHO_CAN[i][2] + ' tắt mất!', 3); if (dist2(P.x, P.y, GHO_X, 6000) > 160 * 160) GHO.lit = [0, 0, 0, 0]; }
  if (AU.ctx && !GHO.end && (GHO.snd -= dt) <= 0) { GHO.snd = rr(4, 9); const q = Math.random(); if (q < 0.45) nz(rr(2, 3.5), rr(240, 480), 0.13 * GHO.k, 'lowpass', 3); else if (q < 0.7) { const a = rr(0, TAU), d = spat(P.x + Math.cos(a) * 120, P.y + Math.sin(a) * 120); tone(410, 0.32, 0.08 * GHO.k, 'sine', 0, 350, d); tone(390, 0.6, 0.08 * GHO.k, 'sine', 0.42, 320, d); } else if (q < 0.85) { const d = spat(4731, 5998); tone(150, 0.9, 0.05 * GHO.k, 'sawtooth', 0, 95, d); } else ghoWhisper(P.x + rr(-60, 60), P.y + rr(-60, 60), 0.5 * GHO.k); }
  // someone at a window now and then, gone when one comes near
  if (!GHO.end && !GHO.show && !MGM.on && Math.random() < dt * 0.05) { const p = pick([[4674, 5940], [4726, 5940], [4794, 5876], [4700, 5976], [4560, 5990]]); const d = dist(P.x, P.y, ...p); if (d > 70 && d < 330) ghoShow('ghMay', p[0], p[1], 2.4); }
}
function ghoFog() { if (GHO.k > 0.01) { const k = GHO.k; R3.fog = [lerp(R3.fog[0], 40, k), lerp(R3.fog[1], 520, k * 0.96)]; } }

/* ---------- drawing ---------- */
function ghoFlame(x, z, y, s, k) { const ba = QB.billA, q = 0.8 + 0.2 * Math.sin(G.t * 13 + x) + 0.1 * Math.sin(G.t * 29 + y); qPush(ba, x, z, y, 7 * s * q, ...atCell(AT.fire), G.t * 3, 1, 0.5, 0.9, 1.3, k); qPush(ba, x, z + 1.6 * s, y, 4 * s, ...atCell(AT.soft), 0, 1, 0.9, 1.2, 1.4, k); qPush(ba, x, z, y, 34 * s, ...atCell(AT.soft), 0, 1, 0.15, 0.5, 0.95, 0.4 * k * q); }
function drawChuyenMa() {
  if (!GHO.on) return; const ba = QB.billA, bn = QB.billN, da = QB.decA, nt = R3.night; ghoInit();
  if (GHO.end && GHO.blue && nt > 0.3 && P.active && !P.car && !MGM.on && !vkZoomed() && !HOMES.inside) { const t = G.t * 0.8; GHO.bx += (P.x + Math.cos(t) * 17 - GHO.bx) * 0.06; GHO.by += (P.y + Math.sin(t) * 17 - GHO.by) * 0.06; if (dist2(GHO.bx, GHO.by, P.x, P.y) > 200 * 200) { GHO.bx = P.x; GHO.by = P.y; } const z = (P.ez || groundZ(P.x, P.y)) + 19 + Math.sin(t * 2.3) * 2; ghoFlame(GHO.bx, z, GHO.by, 0.6, 1); qPush(da, GHO.bx, z - 18, GHO.by, 0, 150, 150, ...atCell(AT.soft), 0.3, 0.7, 1, 0.5 * nt); }
  if (GHO.ride && P.car === GHO.ride.v) { const v = P.car, c = Math.cos(v.a), s = Math.sin(v.a), b = v.d.W < 11, u = b ? -6 : 0, w = b ? 0 : 4.6; instPush(IM.ghMay, v.x + c * u - s * w, (v.ez || 0) + (v._el || 0) + (b ? 5 : 1.5), v.y + s * u + c * w, v.a, 0, 0, 0.78, 0.7, 0.82, 0.95, 0.25); }
  if (ghoNight() && !GHO.got.khan && !GHO.ride && !G.mission) { const [x, y] = ghoGirlAt(); if (dist2(cam.x, cam.y, x, y) < 700 * 700 && inView(x, y, 40)) { const z = groundZ(x, y), f = dist2(P.x, P.y, x, y) < 60 * 60 && !P.car ? 0.25 : 1; ghoSpirit('ghMay', x, y, Math.atan2(P.y - y, P.x - x), f, z); } }
  const D = dist2(cam.x, cam.y, GHO_X, GHO_Y); if (D > 1300 * 1300 && !(MGM.on && MGM.on.bus)) return; const ev = GHO.k * nt, see = (x, y, r) => inView(x, y, r);
  // a chair rocking by itself, the candles
  if (D < 500 * 500) instPush(IM.ghChair, 4718, 1, 6022, 2.4, ghoNight() && !GHO.end ? Math.sin(G.t * 1.6) * 0.16 : 0, 0, 1, 1, 1, 1, 0);
  GHO_CAN.forEach(([x, y], i) => { const z = i ? 0.3 : 11; if (!see(x, y, 20)) return; instPush(IM.ghCan, x, z, y, 0, 0, 0, 1, 1, 1, 1, 0); if (GHO.lit[i] || (GHO.got.anh && nt > 0.3)) { const f = fireFlicker(i * 3); qPush(ba, x, z + 5, y, 3.4, ...atCell(AT.fire), 0, 1, 1.4, 0.9, 0.4, 1); qPush(ba, x, z + 5, y, 52 * f, ...atCell(AT.soft), 0, 1, 1, 0.55, 0.2, 0.35); qPush(da, x, z + 0.4, y, 0, 110, 110, ...atCell(AT.soft), 1, 0.55, 0.22, 0.6 * f); } });
  if (GHO.got.bia && see(...GHO_TOMB[GHO_LAM], 20)) { const [x, y] = GHO_TOMB[GHO_LAM]; for (let k = 0; k < 7; k++) qPush(bn, x - 5 + k * 1.6, 2.4 + (k % 2), y + Math.sin(k * 5) * 3, 2.4, ...atCell(AT.disc), 0, 1, k % 2 ? 0.95 : 0.9, k % 2 ? 0.8 : 0.4, k % 2 ? 0.25 : 0.6, 1); }
  if (ev > 0.02 && !LOWEND) for (let k = 0; k < 34; k++) { const a = k * 2.4, d = 40 + (k * 53 % 240), x = GHO_X + Math.cos(a) * d + Math.sin(G.t * 0.11 + k) * 26, y = GHO_Y + 10 + Math.sin(a) * d * 0.75 + Math.cos(G.t * 0.09 + k) * 20; if (see(x, y, 60)) qPush(bn, x, 5 + (k % 4) * 2, y, 92 + k % 5 * 16, ...atCell(AT.smoke), k + G.t * 0.02, 1, 0.34, 0.42, 0.5, 0.26 * ev * (GHO.end ? 0.4 : 1)); }
  const w = GHO.w; if (w && w.fl <= 0) { const z = 9 + Math.sin(G.t * 2.1) * 2.4; ghoFlame(w.x, z, w.y, 1, 1); qPush(da, w.x, 0.8, w.y, 0, 90, 90, ...atCell(AT.soft), 0.2, 0.6, 1, 0.7); }
  if (ev > 0.1 && !GHO.end) for (const i of [2, 5, 8]) if (Math.sin(G.t * 0.5 + i * 2) > 0.3) ghoFlame(GHO_TOMB[i][0], 7 + Math.sin(G.t + i) * 2, GHO_TOMB[i][1], 0.45, 0.5 * ev);
  // the bus: pale, no wheels on the road, a cold light inside and heads that do not move
  const b = GHO.bus; if (b && VM.bus && see(b.x, GHO_LANE, 90)) { const z = 2.5 + Math.sin(G.t * 1.3) * 0.8, M = VM.bus, L = VDEF.bus.L; instPush(M.paint, b.x, z, GHO_LANE, 0, 0, 0, 1, 0.42, 0.56, 0.66, 0.22); instPush(M.trim, b.x, z, GHO_LANE, 0, 0, 0, 1, 0.8, 0.9, 1, 0.1); instPush(M.lf, b.x, z, GHO_LANE, 0, 0, 0, 1, 0.6, 0.9, 1, 2); instPush(M.lr, b.x, z, GHO_LANE, 0, 0, 0, 1, 0.8, 0.3, 0.4, 0.9); for (let k = 0; k < 7; k++) for (const q of [-1, 1]) { const f = 0.75 + 0.25 * Math.sin(G.t * 7 + k * 2.1); qPush(ba, b.x - L * 0.36 + k * L * 0.115, z + 18, GHO_LANE + q * (VDEF.bus.W / 2 + 0.7), 15, ...atCell(AT.soft), 0, 1, 0.3, 0.8, 0.9, 0.55 * f); } qPush(da, b.x + L * 0.5 + 60, 1, GHO_LANE, 0, 190, 80, ...atCell(AT.soft), 0.5, 0.85, 1, 0.7); for (let k = 0; k < 8; k++) qPush(bn, b.x - L / 2 + k * L / 7, 3, GHO_LANE + Math.sin(k * 3 + G.t) * 6, 34, ...atCell(AT.smoke), k + G.t * 0.2, 1, 0.3, 0.4, 0.46, 0.3); }
  const s = GHO.show; if (s) ghoSpirit(s.m, s.x, s.y, s.a, Math.min(1, s.t * 2.5, (s.T - s.t) * 4 + 0.1), groundZ(s.x, s.y));
  const o = GHO.fin; if (o && MGM.on === o) {
    const t = o.t, u = clamp((t - 4) / 5, 0, 1), v = clamp((t - 19) / 6, 0, 1), up = v * v * 90, yM = lerp(5945, 5886, u), yL = lerp(5800, 5876, u), f = Math.min(1, t / 4) * (1 - v * 0.8), c = t > 19; if (t > 3.2) { ghoSpirit('ghMay', 4700, yM, c ? 0 : -Math.PI / 2, f, up, 1.4); ghoSpirit('ghLam', 4700, yL, c ? 0 : Math.PI / 2, f, up, 1.4); }
    if (t < 6) GHO_KEY.forEach((q, i) => { const e = clamp(t - i * 0.6, 0, 3); if (e > 0 && e < 3) { const z = 22 - e * e * 2.2; qPush(ba, GHO_WELL[0] + Math.cos(i * 1.3 + t) * 5, z, GHO_WELL[1] + Math.sin(i * 1.3 + t) * 5, 11, ...atCell(AT.spark), t, 1, 1.4, 1.1, 0.6, 1); } }); qPush(ba, GHO_WELL[0], 9, GHO_WELL[1], 60, ...atCell(AT.soft), 0, 1, 0.4, 0.8, 1, 0.5); if (u > 0.9) { qPush(ba, 4700, 12 + up, 5881, 120 + v * 90, ...atCell(AT.soft), 0, 1, 1, 0.75, 0.4, 0.4 * (1 - v)); qPush(da, 4700, 1, 5881, 0, 260, 260, ...atCell(AT.soft), 1, 0.7, 0.35, 0.6 * (1 - v)); }
    if (t > 13) for (const q of o.den) { const e = t - 13 - q.d; if (e < 0) continue; const z = 6 + e * e * 1.1 * q.s + e * 5, x = q.x + Math.sin(e * 0.6 + q.y) * 6; instPush(IM.ghDen, x, z, q.y, e * 0.3, 0, 0, 1, 1, 1, 1, 1.1); qPush(ba, x, z + 3, q.y, 30, ...atCell(AT.soft), 0, 1, 1, 0.6, 0.25, 0.5); }
  }
}
// the screen goes black for a blink, a cold rim while in the hamlet at night (3d-view.js)
function ghoHud(c) { if (GHO.dark > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(0.96, GHO.dark).toFixed(2) + ')'; c.fillRect(0, 0, VW, VH); } const w = GHO.w, n = GHO.lit.filter(Boolean).length; if (n && n < 4 && !GHO.got.anh && !MGM.on) { mgText(c, '🕯️ ' + n + '/4', VW / 2, VH * 0.2, 20, '#ffd890'); mgBar(c, VW / 2 - 60, VH * 0.2 + 18, 120, 6, GHO.gust / 11, '#8fc8ff'); } }

/* ---------- the notebook in the phone (6zz2-dienthoai.js) ---------- */
function ghoBook(L, row) {
  row(L, '📖', 'BÍ ẨN XÓM CŨ · ' + ghoN() + '/5', GHO.end ? 'Chuyến xe đã về bến. Hai người đã gặp nhau.' : 'Rìa nam thành phố, chỉ có chuyện từ 19h tới 5h · bấm để dẫn đường', () => { G.waypoint = { x: GHO_X, y: 5752 }; G.gpsT = 0; closePhone(true); toast('Đã dẫn đường tới Xóm Cũ', 3); });
  for (const q of GHO_KEY) { const g = GHO.got[q.k]; row(L, g ? q.ic : '❔', q.n + (g ? ' · ĐÃ GIẢI' : ''), g ? q.got + ': ' + q.st : q.how, !g && q.k === 'khan' ? () => { const p = ghoGirlAt(); G.waypoint = { x: p[0], y: p[1] }; G.gpsT = 0; closePhone(true); toast('Đã dẫn đường tới chân đèo', 3); } : null); }
  row(L, GHO.end ? '✨' : '🔒', 'Đoạn kết ở giếng cổ', GHO.end ? 'Đã xong' : ghoN() === 5 ? 'Đủ kỷ vật rồi, đêm nay ra giếng' : 'Cần đủ 5 kỷ vật', null); if (GHO.end) row(L, '🔵', 'Đốm lửa xanh đi theo: ' + (GHO.blue ? 'BẬT' : 'TẮT'), 'Bấm để đổi · soi sáng quanh anh ban đêm', () => { GHO.blue = !GHO.blue; phRender(); });
}

/* ---------- map, saving ---------- */
function ghoMap(c, pos, S0, u, mini, mapHit) { if (!GHO.on) return; const [x, y] = pos(GHO_X, GHO_Y - 40); if (!(mini && (x < 0 || x > S0 || y < 0 || y > S0))) { trIcon(c, x, y, (mini ? 0.62 : 0.95) * u, '👻', 'rgba(52,44,84,0.95)'); if (mapHit) mapHit(x, y, 12 * u, 'XÓM CŨ · nhà hoang, giếng cổ, nghĩa địa, bến xe số 0 · bí ẩn ' + ghoN() + '/5'); } if (GHO.seen && !GHO.got.khan && ghoNight()) { const g = ghoGirlAt(), [a, b] = pos(g[0], g[1]); if (!(mini && (a < 0 || a > S0 || b < 0 || b > S0))) { trIcon(c, a, b, (mini ? 0.55 : 0.85) * u, '👻', 'rgba(90,96,120,0.95)'); if (mapHit) mapHit(a, b, 11 * u, 'Có người áo trắng đứng vẫy xe ở chân đèo'); } } }
function ghoPaint(m) { if (!GHO.on) return; m.fillStyle = '#6d6250'; for (const [a, b, c, d] of [[4692, 5772, 4708, 5930], [4560, 5894, 4800, 5906], [4604, 5906, 4616, 6076]]) m.fillRect(a, b, c - a, d - b); m.fillStyle = '#7d4a35'; m.fillRect(4634, 5928, 132, 120); m.fillStyle = '#7e8078'; m.fillRect(GHO_CEM.x0, GHO_CEM.y0, GHO_CEM.x1 - GHO_CEM.x0, GHO_CEM.y1 - GHO_CEM.y0); }
const ghoSaveData = () => ({ g: Object.keys(GHO.got), e: GHO.end ? 1 : 0, s: GHO.seen, b: GHO.blue ? 1 : 0, m: GHO.msg ? 1 : 0 });
function ghoRestore(s) { GHO.got = {}; if (s && Array.isArray(s.g)) for (const q of GHO_KEY) if (s.g.includes(q.k)) GHO.got[q.k] = 1; GHO.end = !!(s && s.e) && ghoN() === 5; GHO.seen = s && s.s ? 1 : 0; GHO.blue = !(s && s.b === 0); GHO.msg = s && s.m ? 1 : 0; GHO.lit = [0, 0, 0, 0]; GHO.w = GHO.tree = GHO.ride = GHO.bus = GHO.show = GHO.fin = null; }
