'use strict';
/* =====================================================================
   THÊM NHÀ VÀ TIỆM VÀO ĐƯỢC (người dùng chọn: giai đoạn 4): 8 nhà dân nữa (homeOpen của 6zl-homes.js) và
   các tiệm mới: PHÒNG GYM (loại mới: ghế tập, tạ, bao cát, máy chạy; tập xong đấm mạnh hơn GYM_T giây),
   quán net, tiệm tóc, quán phở. Chạy sau 6zm-places.js nên các nhà và tiệm cũ giữ nguyên chỗ.
   ===================================================================== */
Object.assign(PSAY, {
  stGymHi: ['Vào tập đi anh!', 'Hôm nay tập ngực hay tập chân?'], stGymAsk: ['Cho em tập một buổi!', 'Tháng này có giảm giá không anh?'],
  stGymSell: ['Khởi động kỹ vào nhé!', 'Lên! Một cái nữa thôi!'], stGymTalk: ['Mỏi tay quá!', 'Thêm hai cân nữa đi!', 'Hôm qua tập chân, giờ đi không nổi.'],
});
STORE_K.gym = { name: 'PHÒNG GYM', open: [[5, 23]], col: '#ffb020', icon: '🏋', p: 'stGym', hint: 'TẬP TẠ', t: ['GYM ĐẦU PHỐ', 'GYM SẮT THÉP', 'GYM KHOẺ'], n: 3, k: 'gym', hi: 'stGymHi', ask: 'stGymAsk', sell: 'stGymSell', talk: 'stGymTalk' };
const GYM_T = 300, GYM = { until: 0, day: '', n: 0 };
STORE_PRICE.gym = 60;
const gymK = () => (G.t < GYM.until ? 1.3 : 1) * cheK();
function gymTrain(V) {
  if (!storeSeat(V, 'ĐANG TẬP TẠ')) return; GYM.until = G.t + GYM_T; GYM.n++; CLP.act = 'fist'; CLP.actT = 6; STORES.sales = (STORES.sales || 0) + 1; storeSay(V, 'stGymSell');
  const d = dlyToday(); if (GYM.day !== d) { GYM.day = d; xpGain(40, 'tập gym'); } toast('Người căng cứng! Đấm, chém mạnh hơn 30% trong 5 phút', 3.5);
}
// benches along the left wall, the dumbbell rack along the right one
function gymLay(L, F, back) {
  const { hw, t } = L; for (let d = 11; d < back - 5; d += 14) { const u = -hw + t + 8; F(u - 6.5, u - 1.6, d - 2.6, d + 2.6); L.seats.push({ u, d, fu: hw, fd: d }); }
  L.shelf = F(hw - t - 4.5, hw - t, 6, back - 3);
}
function gymInside(H, k) {
  const { B, s, gl, ng, cyl, ico, L, steel, dark, any, back } = k, { hw, t } = L, red = rgb01('#c8302a'), mat = rgb01('#30343c');
  B(s, -hw + t + 0.5, hw - t - 5.5, 5, L.counter.d0 - 4, 0.34, 0.5, mat);
  for (const q of L.seats) {   // a bench with a barbell on its stand behind
    B(s, q.u - 1.7, q.u + 5.5, q.d - 1.5, q.d + 1.5, 3.2, 4.4, red); for (const u of [q.u - 1.2, q.u + 4.8]) B(s, u - 0.3, u + 0.3, q.d - 1.2, q.d + 1.2, 0.3, 3.2, steel);
    for (const e of [-2.4, 2.4]) B(s, q.u - 4.4, q.u - 3.8, q.d + e - 0.3, q.d + e + 0.3, 0.3, 9.6, steel); B(s, q.u - 4.3, q.u - 3.9, q.d - 5, q.d + 5, 9.6, 10, steel);
    for (const e of [-4.6, -4, 4, 4.6]) B(s, q.u - 5.8, q.u - 2.4, q.d + e - 0.25, q.d + e + 0.25, 8.1, 11.5, e === 4 || e === -4 ? dark : red);
  }
  // dumbbells on three boards, a mirror over them
  const f = L.shelf; for (const y of [3, 6.4]) { B(s, f.u0, f.u1, f.d0, f.d1, y - 0.5, y, steel); for (let d = f.d0 + 1.6; d < f.d1 - 1.2; d += 2.6) { B(s, f.u0 + 0.6, f.u0 + 3.4, d - 0.2, d + 0.2, y + 0.6, y + 1, steel); for (const u of [0.4, 2.7]) B(s, f.u0 + u, f.u0 + u + 0.9, d - 0.8, d + 0.8, y, y + 1.6, dark); } }
  for (const d of [f.d0 + 0.3, f.d1 - 0.7]) B(s, f.u0, f.u1, d, d + 0.4, 0, 7, dark);
  B(gl, hw - t - 0.25, hw - t - 0.1, f.d0 + 1, f.d1 - 1, 10, 21, rgb01('#aebfca'));
  // a punch bag by the window, a treadmill, posters
  { const u = hw - t - 9, d = 7; cyl(s, u, d, 6, 15.5, 1.9, red, 10); cyl(s, u, d, 15.5, HOME_H - 0.5, 0.15, steel, 5); cyl(s, u, d, 9.6, 10.6, 1.95, rgb01('#f2f2ee'), 10); }
  B(s, -hw * 0.55, hw * 0.35, back - 0.4, back, 14, 23, dark); for (let q = 0; q < 3; q++) B(ng, -hw * 0.5, -hw * 0.5 + hw * [0.7, 0.5, 0.62][q], back - 0.55, back - 0.4, 15.5 + q * 2.4, 16.5 + q * 2.4, rgb01('#ffb020'));
}
(() => {
  // eight more homes, then the stores: their own dice
  homeOpen(mulberry32(6977), 16, 420, ['NHÀ ANH TÂM', 'NHÀ CÔ LIÊN', 'NHÀ ÔNG BẢY', 'NHÀ CHỊ HOA', 'NHÀ CHÚ TÀI', 'NHÀ BÀ NĂM', 'NHÀ ANH LONG', 'NHÀ CÔ THU'], 8);
  storeOpen(mulberry32(6991), [['gym', STORE_K.gym.t, 900], ['net', ['NET SAO ĐÊM', 'NET BẠN BÈ'], 800], ['toc', ['CẮT TÓC ANH TÚ', 'SALON TÓC MỚI'], 800], ['pho', ['PHỞ SÁNG', 'PHỞ GÓC PHỐ'], 800], ['tap', ['TẠP HOÁ CHỊ MAI'], 900]]);
})();
