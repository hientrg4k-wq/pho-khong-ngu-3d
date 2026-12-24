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
STORE_PRICE.gym = 60000;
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
(() => {
  // eight more homes, then the stores: their own dice
  homeOpen(mulberry32(6977), 16, 420, ['NHÀ ANH TÂM', 'NHÀ CÔ LIÊN', 'NHÀ ÔNG BẢY', 'NHÀ CHỊ HOA', 'NHÀ CHÚ TÀI', 'NHÀ BÀ NĂM', 'NHÀ ANH LONG', 'NHÀ CÔ THU'], 8);
  storeOpen(mulberry32(6991), [['gym', STORE_K.gym.t, 900], ['net', ['NET SAO ĐÊM', 'NET BẠN BÈ'], 800], ['toc', ['CẮT TÓC ANH TÚ', 'SALON TÓC MỚI'], 800], ['pho', ['PHỞ SÁNG', 'PHỞ GÓC PHỐ'], 800], ['tap', ['TẠP HOÁ CHỊ MAI'], 900]]);
})();
