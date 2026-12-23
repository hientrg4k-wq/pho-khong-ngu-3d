/* =====================================================================
   6zzz2-phongtro.js: PHÒNG TRỌ ĐẦU ĐỜI (người dùng chọn: "sau mở đầu có một phòng trọ ọp ẹp, sửa dần theo từng chặng,
   nhìn là thấy mình khá lên"). Một căn nhà ống gần tiệm Chú Sáu được khoét như 6zl-homes.js; TRO.H là căn nhà đó
   (HOMES.list, không nằm trong CL.V nên không có chủ nhà hay khách). Vỏ nhà là mesh tĩnh; tường, sàn và đồ đạc của từng mức
   sửa phòng (TRO_LV[TRO.lv]) do nnTro (6zzz5-noithatnha.js) vẽ. G ở trong phòng: ngủ, nấu mì, thay đồ, chế đồ, sửa phòng. Save key `tro`.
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
// the shell: floor, walls, the front, the storeys above (called by buildHome)
function buildTro(H) {
  const ch = chunkAt(H.cx, H.cy), s = ch.g.solid, { hw, t, D } = H.L, Y = HOME_H, wallC = rgb01('#c9b98f'), inC = mat(rgb01('#b9b3a2'), 22), iron = rgb01('#3a4a52'), w = TRO.w;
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
