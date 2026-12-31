/* =====================================================================
   PHI VỤ TIỆM VÀNG (người dùng chọn 24/12/2026): one robbery in steps, as G.mission { id: 'cuop' }.
     xem   do thám: walk round the shop as a customer and look at the camera, the safe and the guard (each makes
           the robbery easier); a gun in the hand or running about makes the guard suspicious (m.ngo → thrown out)
     ban   outside: choose the driver, the gunner, the safe-breaker (skill against share) and the way in
     gap   meet them at their car; from here on they are teammates (mates, e.hei) and ride together (v.crew)
     toi   back to the shop, G inside starts it
     cuop  the glass cases (stand still at one), the breaker works at the safe, the guard may shoot, the police come
           when m.t runs out; walking out ends it
     chay  to the hideout, straight there; it opens only without stars; the driver shakes one star off now and then
     chia  the split: as agreed, a bonus, or keep everything (HEI.loy, HEI.off)
   Two gold shops (store kind 'vang', its own dice, after all other stores). A robbed shop stays shut HEI_CD ms of
   real time. Saved as 'pv'. heiEnd() clears up whichever way the mission stops (called from endMission).
   ===================================================================== */
const HEI = { n: 0, best: 0, loy: 0, off: {}, cd: {}, seen: 0 }, HEI_CD = 45 * 60000, HEI_LV = 4, HEI_CASE = 250000;
const HEI_SAFE = { 0: 2000000, 1: 3200000 };
// id, name, skill 1–3, share %, what they say of themselves
const HEI_ROLE = [
  { k: 'lai', t: 'CHỌN TÀI XẾ', s: 'Tài xế giỏi: xe nhanh hơn, cắt đuôi công an sớm hơn', L: [['ticon', 'Tí Côn', 1, 8, 'mới có bằng'], ['baga', 'Cô Ba Ga', 2, 12, 'chạy taxi hai mươi năm'], ['drift', 'Lâm Drift', 3, 17, 'vua đua đêm đã giải nghệ']] },
  { k: 'sung', t: 'CHỌN NGƯỜI CANH CỬA', s: 'Người canh giỏi: khống chế bảo vệ nhanh, bắn trúng hơn', L: [['bayli', 'Bảy Lì', 1, 8, 'gan có thừa, ngắm thì hên xui'], ['hungseo', 'Hùng Sẹo', 2, 12, 'từng làm vệ sĩ'], ['diem', 'Chị Diễm', 3, 17, 'nói một câu cả tiệm im phăng phắc']] },
  { k: 'mo', t: 'CHỌN NGƯỜI MỞ KÉT', s: 'Người mở giỏi: két bung nhanh hơn', L: [['ut', 'Út Tua Vít', 1, 9, 'thợ sửa khoá dạo'], ['giao', 'Ông Giáo', 2, 13, 'về hưu mà tay còn nghề'], ['kim', 'Kim Tay Vàng', 3, 19, 'chưa có két nào chê']] },
];
const HEI_STEP = [['xem', 'Do thám tiệm vàng'], ['ban', 'Chọn người'], ['gap', 'Gặp nhóm ở xe'], ['toi', 'Quay lại tiệm'], ['cuop', 'Vơ vàng, mở két'], ['chay', 'Chạy về chỗ trú'], ['chia', 'Chia tiền']];
/* ---------- the shops ---------- */
Object.assign(PSAY, { stVangHi: ['Mua gì cứ tự nhiên nhé!'], stVangAsk: ['Lại tăng giá rồi à?'], stVangSell: ['Đủ rồi, cảm ơn nhé!'], stVangTalk: ['Đẹp thật đấy!', 'Giá này mua được cái nhà.', 'Màu này chất quá!'] });   // (lines that have a voice already)
STORE_K.vang = { name: 'TIỆM VÀNG', open: [[0, 24]], col: '#ffcf3a', icon: '💍', p: 'stVang', hint: 'XEM VÀNG', t: ['TIỆM VÀNG SAO ĐÊM', 'VÀNG BẠC GÓC PHỐ'], n: 2, k: 'vang', hi: 'stVangHi', ask: 'stVangAsk', sell: 'stVangSell', talk: 'stVangTalk' };
function heiLay(L, F, back) {
  const { hw, t } = L; L.shelf = F(-hw + t, -hw + t + 4, 7, back - 5); L.shelf2 = F(hw - t - 4, hw - t, 7, back - 5);
  L.cases = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) L.cases.push({ u: s * (hw - t - 8.5), d: 7 + (back - 12) * (k + 0.5) / 3 });
  L.safe = { u: L.counter.u0 + 7, d: L.D - t - 3 }; L.eye = [{ k: 'cam', t: 'CAMERA', u: -hw + t + 9, d: back - 4 }, { k: 'ket', t: 'KÉT SẮT', u: L.counter.u1 - 3, d: back + 2 }, { k: 'bv', t: 'BẢO VỆ', u: -2, d: 13 }];
}
storeOpen(mulberry32(7723), [['vang', STORE_K.vang.t, 1500]]);
if (NT.on) for (const H of STORES) if (H.st === 'vang') ntRoom(H, (u, d) => hmPt(H, u, d), nnStore);
const heiShops = () => STORES.filter(V => V.st === 'vang'), heiIx = V => heiShops().indexOf(V), heiShut = V => Math.max(0, (HEI.cd[heiIx(V)] || 0) - Date.now()), heiMin = V => Math.ceil(heiShut(V) / 60000);
function heiNext() { const o = P.car || P; return heiShops().filter(V => !heiShut(V)).sort((a, b) => dist2(a.x, a.y, o.x, o.y) - dist2(b.x, b.y, o.x, o.y))[0] || null; }
function heiFurnish(p) {
  const { W } = NDO, H = p.H, L = H.L, { hw, t, D } = L, c = L.counter, back = D - t, gold = '#f2c230', wood = '#5a1a1e/go', velvet = '#7a1f24/vai';
  for (const f of [L.shelf, L.shelf2]) {
    const s = f === L.shelf ? 1 : -1, w = f.d1 - f.d0, q = p.sub(s > 0 ? -hw + t : hw - t, (f.d0 + f.d1) / 2, s > 0 ? '+u' : '-u');
    q.box(-w / 2, w / 2, 0, 3.9, 0.36, 5.6, wood, { r: 0.14 }); q.box(-w / 2 + 0.2, w / 2 - 0.2, 0.2, 3.7, 5.6, 5.75, velvet, { r: 0 }); for (const a of [-w / 2, -w / 6, w / 6, w / 2 - 0.16]) for (const b of [0.05, 3.7]) q.box(a, a + 0.16, b, b + 0.16, 5.6, 8, gold, { r: 0 }); for (const b of [0.05, 3.7]) q.box(-w / 2, w / 2, b, b + 0.16, 7.86, 8.02, gold, { r: 0, b: 1 }); q.box(-w / 2 + 0.4, w / 2 - 0.4, 0.3, 0.5, 7.7, 7.84, '#fff0c8', { g: 'glow', r: 0, b: 1 });
    for (let a = -w / 2 + 1, k = 0; a < w / 2 - 0.7; a += 1.5, k++) { q.lathe(a, 1.1, 5.75, [[0, 0], [0.34, 0], [0.28, 0.9], [0, 1]], '#2a1418', { n: 10 }); q.ell(a, 6.6, 1.1, 0.3, 0.12, 0.3, k % 4 === 3 ? '#e6edf2' : gold, { n: 10 }); q.box(a - 0.45, a + 0.45, 2.1, 3.1, 5.75, 6 + (k % 3) * 0.12, k % 3 ? '#f7efe0' : '#24303a', { r: 0.08 }); q.ell(a, 6.2, 2.6, 0.24, 0.1, 0.24, gold, { n: 8 }); }
    q.box(-w / 2 + 0.6, w / 2 - 0.6, 0, 0.35, 10.4, 20.4, wood, { r: 0.12, b: 1 }); q.box(-w / 2 + 1.1, w / 2 - 1.1, 0.3, 0.45, 10.9, 19.9, velvet, { r: 0, b: 1 }); q.box(-w / 2 + 1.2, w / 2 - 1.2, 0.5, 0.75, 20.5, 20.75, '#ffe9b0', { g: 'glow', r: 0, b: 1 });
    for (let a = -w / 2 + 2.4, k = 0; a < w / 2 - 1.6; a += 2.7, k++) for (const y of [18.6, 14.4]) { const r = 0.75 + (k % 3) * 0.14, T = []; for (let j = 0; j <= 10; j++) { const g = Math.PI * j / 10; T.push([a - Math.cos(g) * r, y - Math.sin(g) * r * 1.9, 0.62]); } q.tube(T, 0.09 + (k % 2) * 0.04, gold, { n: 6 }); q.ell(a, y - r * 1.9 - 0.2, 0.64, 0.24, 0.3, 0.1, k % 2 ? '#c8303a' : '#3fbf8a', { n: 8 }); }
  }
  const y = NDO.quay(p, c, wood, gold, { flat: 1 }); NDO.pos(p.sub(c.u1 - 3.4, c.d1 - 0.4, '-d'), y); p.box(c.u0 + 10, c.u0 + 13, c.d0 + 1.4, c.d0 + 3.6, y, y + 0.5, W.kim, { r: 0.1 }); p.box(c.u0 + 10.3, c.u0 + 12.7, c.d0 + 1.2, c.d0 + 1.4, y + 0.1, y + 0.4, '#ff5040', { g: 'glow', r: 0 });
  // the safe, the price board, the camera
  const S = p.sub(L.safe.u, back, '-d'); S.box(-3.4, 3.4, 0, 5, 0.36, 8.6, '#343a42', { r: 0.25 }); S.box(-2.9, 2.9, 5, 5.25, 0.9, 8.1, '#454d57', { r: 0.12 }); S.cyl(0.9, 5.5, 4.5, 4.9, 0.95, gold, { n: 18 }); S.beam([-1.6, 3.4, 5.5], [-1.6, 5.6, 5.5], 0.2, W.kim, { n: 8 }); S.beam([0.9, 4.7, 5.2], [0.9, 4.7, 5.9], 0.5, gold, { n: 14 });
  const B = p.sub(Math.min(6, hw - t - 9), back, '-d'); B.box(-6, 6, 0, 0.4, 12, 20, '#17191f', { r: 0.12, b: 1 }); for (let k = 0; k < 4; k++) { B.box(-5.2, -1.2, 0.4, 0.5, 18.2 - k * 1.8, 18.9 - k * 1.8, gold, { g: 'glow', r: 0, b: 1 }); for (const a of [0.2, 3]) B.box(a, a + 2.1, 0.4, 0.5, 18.2 - k * 1.8, 18.9 - k * 1.8, a < 1 ? '#ff5040' : '#4fe08a', { g: 'glow', r: 0, b: 1 }); }
  p.put('camera', -hw + t + 1.6, back - 1.5, -3.9, { y: 25, k: 1.3 }); p.box(-L.door + 1, L.door - 1, 3, 8, 0.36, 0.46, '#8a1f26/vai', { r: 0, b: 1 });
}
/* ---------- the people inside ---------- */
const heiOn = () => G.mission && G.mission.id === 'cuop' ? G.mission : null;
function heiStaff(V) { const c = hmAdd(V, 'baove', V.L.door + 3.5, 6.5, Math.atan2(V.ny, V.nx) + Math.PI, 0, {}); c.look = Object.assign({}, c.look, { shirt: '#27406e', pants: '#1c2230', hat: null, pk: { h: [], b: null, n: null } }); }
function heiShot(p, a, L) { const c = Math.cos(a), s = Math.sin(a); flashes.push({ x: p.x + c * 12, y: p.y + s * 12, life: 0.06, h: 0 }); tracers.push({ x0: p.x + c * 12, y0: p.y + s * 12, x1: p.x + c * L, y1: p.y + s * L, life: 0.06, h: 0 }); sfxGun('pistol', p.x, p.y); }
const heiIn = V => { const m = heiOn(); return !!m && m.V === V && m.stage === 'cuop'; };   // the robbery is on in here: nobody runs off when a gun points at them
// true: this person is taken care of here
function heiPed(p, J, dt) {
  const m = heiOn(), V = J.V;
  if (m && m.V === V && m.stage === 'cuop') {
    if (J.role === 'baove' && m.fight > 0) {
      p.act = 'fist'; p.actT = 1; p.a = Math.atan2(P.y - p.y, P.x - p.x); J.sh = (J.sh === undefined ? 1.4 : J.sh) - dt;
      if (J.sh <= 0 && HOMES.inside === V) { J.sh = rr(1.1, 1.9); heiShot(p, p.a + rr(-0.05, 0.05), dist(p.x, p.y, P.x, P.y)); if (Math.random() < 0.5) hurtPlayer(9, p); }
    } else { p.act = J.role === 'look' || J.role === 'guest' ? 'cower' : 'hands'; p.actT = 1; p.emo = 'scared'; p.emoT = 2; p.a = Math.atan2(P.y - p.y, P.x - p.x); J.go = null; }
    return true;
  }
  if (J.role === 'baove') { p.a = clNearPlayer(p, 70) ? Math.atan2(P.y - p.y, P.x - p.x) : J.a; return true; }
  return false;
}
/* ---------- starting ---------- */
const heiQuiet = V => heiShut(V) > 0 || !!heiOn() && heiOn().V === V && heiOn().stage === 'cuop';   // no new customers
function heiWhy(V) { return SKL.lv < HEI_LV ? 'Chưa đủ tiếng tăm: lên cấp ' + HEI_LV + ' đã' : G.mission ? 'Đang có việc khác, làm xong đã' : HORDE.on || ZG.on || DP.on || TC.on || NN.duty ? 'Để lúc khác, phố đang loạn' : V && heiShut(V) ? 'Tiệm này mới bị cướp, còn đóng cửa ' + heiMin(V) + ' phút' : ''; }
function heiStart(V) {
  const w = heiWhy(V) || (V ? '' : 'Tiệm nào cũng đang căng, chờ vài chục phút nữa'); if (w) { toast(w, 3); sfxFail(); return false; }
  G.mission = { id: 'cuop', c: {}, time: 0, earned: 0, stage: 'xem', V, ix: heiIx(V), name: 'PHI VỤ ' + V.title, eye: {}, look: 0, ngo: 0, crew: {}, pick: 0, bag: 0, cases: {}, safe: 0, obj: '', sub: '', mpS: HEI_STEP, tgt: { x: V.x, y: V.y } }; sfxStart(); return true;
}
// in the shop: true when the heist takes the key
function heiAction(V) {
  const m = heiOn();
  if (m && m.V === V) { if (m.stage === 'toi') { if (G.stars) toast('Công an đang bám, cắt đuôi trước đã', 3); else heiGo(m); return true; } if (m.stage !== 'xem') return true; storeSay(V, 'stVangHi'); toast('Đi quanh tiệm như khách: nhìn camera, két sắt, bảo vệ', 3); return true; }
  if (heiShut(V)) { toast('Tiệm vừa bị cướp, còn kiểm kê, ' + heiMin(V) + ' phút nữa mới bán', 3); return true; }
  if (G.stars > 0) return false;
  storyChoice(V.title, 'Vàng hôm nay lại lên giá', ['Mua một chỉ vàng làm kỷ niệm (' + fmtMoney(80000) + ')', 'Để ý chỗ này… tính chuyện lớn', 'Thôi'], i => { if (i === 0 && clPay(80000)) { storeSay(V, 'stVangSell'); toast('Đeo nhẫn vàng, nhìn sang hẳn'); } else if (i === 1) heiStart(V); }); return true;
}
const heiHint = V => { const m = heiOn(); return m && m.V === V && m.stage === 'toi' ? 'RA TAY' : m && m.V === V && m.stage === 'cuop' ? '' : heiShut(V) ? 'TIỆM ĐANG ĐÓNG' : V.S.hint; };
const HEI_NO = 'Thôi, bỏ vụ này', heiDrop = () => { const m = heiOn(); if (m) endMission(false, m.bag ? 'Bỏ cả túi vàng, ai chạy đường nấy' : 'Anh đổi ý, cả nhóm giải tán'); };
const heiPhone = () => { if (heiOn()) return 'Đang làm phi vụ · bấm nếu muốn bỏ'; const w = heiWhy(null); return w || (heiNext() ? 'Có một tiệm vàng đang ngon ăn' : 'Đang im ắng, vài chục phút nữa gọi lại'); };
function heiCall() {
  if (heiOn()) { storyChoice('BỎ PHI VỤ?', heiOn().bag ? 'Túi vàng cũng mất luôn' : 'Cả nhóm sẽ giải tán', ['Làm tiếp', 'Bỏ'], i => { if (i === 1) heiDrop(); }); return; }
  const V = heiNext(); if (heiStart(V)) toast('Tư Kính: "' + V.title + ' đó. Vào xem như khách trước đã, đừng cầm súng."', 5); }
/* ---------- the crew ---------- */
const heiShare = m => clamp(HEI_ROLE.reduce((s, R) => s + (m.crew[R.k] ? m.crew[R.k][3] : 0), 0) - (HEI.loy >= 2 ? 3 : 0) + (HEI.loy <= -2 ? 6 : 0), 5, 70), heiOut = q => (HEI.off[q[0]] || 0) > HEI.n;
function heiPick(m) {
  if (m.pick < 3) {
    const R = HEI_ROLE[m.pick], L = R.L.filter(q => !heiOut(q)), use = L.length ? L : R.L.slice(0, 1);
    storyChoice(R.t, R.s, use.map(q => q[1] + ' · ' + '★'.repeat(q[2]) + ' · lấy ' + q[3] + '% · ' + q[4]).concat(HEI_NO), i => { if (m !== G.mission) return; if (i >= use.length) { heiDrop(); return; } m.crew[R.k] = use[i]; m.pick++; });
  } else storyChoice('VÀO KIỂU GÌ?', 'Ba người lấy tổng cộng ' + heiShare(m) + '% số tiền', ['Giả làm khách: êm, công an tới muộn hơn 20 giây', 'Xông thẳng: ai cũng khiếp, vơ mỗi tủ nhanh gấp rưỡi', HEI_NO], i => { if (m !== G.mission) return; if (i === 2) { heiDrop(); return; } m.loud = i === 1; m.pick++; heiMeet(m); });
}
function heiMeet(m) {
  const V = m.V, k = m.crew.lai[2], model = ['sedan', 'suv', 'sedan_rs'][k - 1], s = roadSpot(V.x, V.y, 300, 900, 'sedan', false) || s2Spot(V.x, V.y, 'sedan', 900) || { x: V.x, y: V.y, a: 0 };
  const v = m.car = makeVehicle('sedan', s.x, s.y, s.a, { role: 'loose', color: '#22242b', mission: true, model }); v.keep = true; v.crew = 3; v.tune = { eng: k, grip: k, nitro: k - 1 };
  m.gang = []; m.stage = 'gap'; m.obj = 'Ra <b>xe của nhóm</b>, họ đang đợi'; m.sub = ''; m.tgt = v;
}
function heiSpawn(m) {
  const v = m.car; let i = 0;
  for (const R of HEI_ROLE) {
    const q = m.crew[R.k], a = v.a + Math.PI / 2 + (i - 1) * 0.5, x = v.x + Math.cos(a) * (v.d.W / 2 + 12), y = v.y + Math.sin(a) * (v.d.W / 2 + 12), s = solidAt(x, y) ? freeSpotNear(v.x, v.y, 24, 60, false) || { x, y } : { x, y }, h = hashStr(q[0]), look = { shirt: '#23262e', pants: '#1c1f27', skin: SKINS[h % SKINS.length], hair: HAIRS[(h >>> 6) % HAIRS.length], hat: false, who: q[1], fem: /^(Cô|Chị|Kim)/.test(q[1]) }; look.pk = { h: [['kMask', [0.12, 0.12, 0.13]]], b: R.k === 'mo' ? ['kPack', [0.12, 0.13, 0.15]] : null, n: null };
    const e = makeAlly('mate', s.x, s.y, look, { a: a + Math.PI, name: q[1], trait: 'xathu', spd: 138, hp: 120 + q[2] * 40, max: 120 + q[2] * 40 }); e.hei = R.k; e.slot = mates.length; allyGive(e, R.k === 'sung' && q[2] > 1 ? 'smg' : 'pistol'); e.inf = true; e.hold = { x: s.x, y: s.y }; mates.push(e); m.gang.push(e); i++;
  }
  heiSay(m.gang[0], 'Lên xe đi anh, chỗ kia mình thuộc rồi.');
}
function heiSay(e, t) { if (e && mates.includes(e)) { e.say = t; e.sayCD = 5; e.sayT = Math.max(3, voxEnt(e, t, 'M', { lop: 'gan', tra: true }) + 0.4); } }
const heiBy = (m, k) => (m.gang || []).find(e => e.hei === k && mates.includes(e) && e.state !== 'down') || null;
// while they rob, an order to the team (G) is not for them
const heiWork = () => !!heiOn() && heiOn().stage === 'cuop';
// the driver stays at the wheel while the others go in
const heiWheel = e => { const m = heiOn(); return !!m && e.hei === 'lai' && (m.stage === 'toi' || m.stage === 'cuop') && e.inCar === m.car && vehicles.includes(m.car) && !m.car.dead; };
/* ---------- the robbery ---------- */
function heiGo(m) {
  const V = m.V, L = V.L, g = m.crew.sung[2]; m.stage = 'cuop'; m.t = 42 + (m.eye.cam ? 20 : 0) + (m.loud ? 0 : 20); m.out = 0; m.late = 0; m.tgt = { x: V.x, y: V.y };
  m.fight = Math.random() < 0.75 - g * 0.15 - (m.eye.bv ? 0.2 : 0) ? 7.5 - g * 1.7 : 0; if (P.weapon === 'fist') { const k = WORDER.find(q => q !== 'fist' && isGun(q) && P.ammo[q] > 0); if (k) P.weapon = k; }
  const at = (e, u, d) => { if (e) { const [x, y] = hmPt(V, u, d); e.hold = { x, y }; e.thinkT = 0; e.path = null; } };
  at(heiBy(m, 'sung'), -L.door + 2, 9); at(heiBy(m, 'mo'), L.safe.u + 1, L.safe.d - 5.5); { const e = heiBy(m, 'lai'); if (e && !e.inCar) at(e, 4, -22); }
  heiBell(); bigMsg('GIƠ TAY LÊN!', m.fight ? 'Bảo vệ rút súng, coi chừng!' : 'Vơ vàng trong tủ, chờ mở két', '', 2.4); heiSay(heiBy(m, 'sung'), 'Ai đứng yên đó! Nằm xuống hết!'); G.shake = Math.max(G.shake || 0, 2);
}
function heiBell() { const t = now0(); for (let k = 0; k < 6; k++) tone(k % 2 ? 940 : 760, 0.16, 0.09, 'square', t + k * 0.17); }
function heiMoney(m, n, x, y) { m.bag += n; floatText(x, y, '+' + fmtMoney(n), '#ffd34d'); sfxCash(); }
function heiTick(m, dt) {
  const V = m.V, L = V.L, inn = HOMES.inside === V, o = P.car || P;
  if (m.stage === 'xem') {
    const left = L.eye.filter(e => !m.eye[e.k]); m.sub = L.eye.map(e => e.t + (m.eye[e.k] ? ' ✓' : ' ○')).join(' · ');
    if (!inn) { m.obj = left.length < 3 ? 'Vào lại xem nốt, hoặc <b>đi xa ra</b> để chọn người' : 'Vào <b>' + V.title + '</b> xem trước như khách'; m.tgt = { x: V.x, y: V.y }; m.look = 0; if (left.length < 3 && (dist(o.x, o.y, V.x, V.y) > V.len / 2 + 60)) { m.stage = 'ban'; m.obj = 'Chọn người cho phi vụ'; m.sub = ''; } return; }
    if (!left.length) { m.obj = 'Xem đủ rồi, <b>ra ngoài</b> thôi'; const [x, y] = hmPt(V, 0, -70); m.tgt = { x, y }; } else {
      const q = left.map(e => { const [x, y] = hmPt(V, e.u, e.d); return { e, x, y, d: dist(x, y, P.x, P.y) }; }).sort((a, b) => a.d - b.d)[0]; m.tgt = { x: q.x, y: q.y }; m.obj = 'Lại gần nhìn <b>' + q.e.t.toLowerCase() + '</b>, làm như khách';
      m.look = q.d < 9 ? m.look + dt : 0; if (m.look > 1.6) { m.look = 0; m.eye[q.e.k] = 1; sfxPickup(); toast({ cam: 'Camera quay chậm, có góc khuất: công an tới muộn hơn 20 giây', ket: 'Két đời cũ, biết hiệu rồi: mở nhanh hơn', bv: 'Bảo vệ hay ngáp: ít dám chống cự hơn' }[q.e.k], 3.5); }
    }
    m.ngo = Math.max(0, m.ngo + (isGun(P.weapon) ? 0.22 : Math.hypot(P.vx, P.vy) > 150 ? 0.12 : -0.1) * dt); if (m.ngo > 0.25) m.sub = 'BẢO VỆ ĐỂ Ý ' + Math.round(m.ngo * 100) + '%' + (isGun(P.weapon) ? ' · CẤT SÚNG ĐI' : '');
    if (m.ngo >= 1 || G.stars > 0) { const [x, y] = hmPt(V, 0, -14); P.x = x; P.y = y; P.vx = P.vy = 0; HEI.cd[m.ix] = Date.now() + 5 * 60000; endMission(false, 'Bảo vệ nghi ngờ, mời anh ra ngoài'); } return;
  }
  if (m.stage === 'ban') { if (G.state === 'play' && G.stars === 0) heiPick(m); else if (G.stars) m.obj = 'Cắt đuôi công an rồi mới bàn được'; return; }
  const v = m.car; if (m.stage !== 'chia' && (!vehicles.includes(v) || v.dead)) { if (!m.noCar) { m.noCar = true; toast('Xe của nhóm hỏng rồi, kiếm xe khác', 3); if (m.stage === 'gap') { endMission(false, 'Xe của nhóm bị phá'); return; } } }
  if (m.stage === 'gap') { const d = dist(o.x, o.y, v.x, v.y); if (!m.gang.length && d < 520) heiSpawn(m); m.sub = m.crew.lai[1] + ' · ' + m.crew.sung[1] + ' · ' + m.crew.mo[1]; if (d < 70 && m.gang.length) { m.stage = 'toi'; for (const e of m.gang) e.hold = null; m.obj = 'Đưa nhóm tới <b>' + V.title + '</b>'; m.tgt = { x: V.x, y: V.y }; toast((IN.touch ? 'Chạm XE' : 'Bấm F') + ' để cầm lái, cả nhóm lên cùng', 3.5); } return; }
  if (m.stage === 'toi') { m.sub = inn ? (IN.touch ? 'CHẠM ĐỘI' : 'BẤM G') + ' ĐỂ RA TAY' : ''; m.obj = inn ? 'Vào vị trí, <b>ra tay</b>' : 'Đưa nhóm tới <b>' + V.title + '</b>, rồi vào trong'; if (G.stars > 0) m.sub = 'ĐANG BỊ TRUY NÃ, CẮT ĐUÔI TRƯỚC'; if (inn && G.stars === 0 && P.aiming && isGun(P.weapon)) heiGo(m); return; }
  if (m.stage === 'cuop') { heiRob(m, dt, inn); return; }
  if (m.stage === 'chia') { if (G.state === 'play' && (m.ask = (m.ask || 0) + dt) > 1) { m.ask = 0; heiSplit(m); } return; }   // the question was swept away by something else: ask again
  if (m.stage === 'chay') {
    const d = dist(o.x, o.y, m.tgt.x, m.tgt.y); m.obj = G.stars && d < 260 ? 'Đừng dắt công an về! <b>Cắt đuôi</b> rồi quay lại' : 'Chạy về <b>chỗ trú</b>'; m.sub = 'TÚI ' + fmtMoney(m.bag) + (G.stars ? ' · ' + G.stars + ' SAO' : ' · ĐÃ CẮT ĐUÔI');
    if (P.car === v && G.stars > 0 && heiBy(m, 'lai') && v.speed > 90 && (m.cut -= dt) <= 0) { m.cut = 34 - m.crew.lai[2] * 7; setStars(G.stars - 1); toast(m.crew.lai[1] + ' chỉ đường tắt: bớt một tốp bám đuôi', 2.6); }
    if (d < 90 && !G.stars && G.state === 'play') { m.stage = 'chia'; m.obj = 'Chia tiền'; m.sub = ''; heiSplit(m); }
  }
}
function heiRob(m, dt, inn) {
  const V = m.V, L = V.L, mo = heiBy(m, 'mo'), sg = heiBy(m, 'sung'), k = m.crew.mo[2];
  if (m.fight > 0) { m.fight -= dt * (sg ? 1 : 0.3); const g = V.peds.find(p => p.job && p.job.role === 'baove'); if (!g || g.state === 'down') m.fight = 0; if (m.fight <= 0) { m.fight = 0; if (sg && g) heiSay(sg, 'Bỏ súng xuống! Ngoan, vậy có phải hơn không.'); } }
  if (m.t > 0) { m.t -= dt; if (m.t <= 0) { setStars(Math.max(3, G.stars)); toast('Công an tới! Ra ngay!', 3); heiBell(); m.late = 0; } } else if ((m.late += dt) > 25) { m.late = 0; setStars(Math.min(5, G.stars + 1)); }
  // the safe: the breaker needs to get to it first
  if (m.safe < 1) {
    const [sx, sy] = hmPt(V, L.safe.u + 1, L.safe.d - 5.5), at = mo && dist(mo.x, mo.y, sx, sy) < 15; if (mo && !at && (m.stuck = (m.stuck || 0) + dt) > 9) { mo.x = sx; mo.y = sy; mo.vx = mo.vy = 0; mo.inCar = null; m.stuck = 0; }
    const me = !mo && dist(P.x, P.y, sx, sy) < 15; if (at || me) { m.safe = Math.min(1, m.safe + dt / ((at ? 64 - k * 10 : 75) * (m.eye.ket ? 0.75 : 1))); if (m.safe >= 1) { heiMoney(m, HEI_SAFE[m.ix] || 2000000, sx, sy); toast('Két bung rồi! Lấy hết, đi thôi!', 3); heiSay(mo, 'Mở rồi! Bỏ hết vào túi, đi!'); } }
  }
  // the cases: stand still at one
  let near = -1; if (inn && Math.hypot(P.vx, P.vy) < 40) L.cases.forEach((q, i) => { if (m.cases[i]) return; const [x, y] = hmPt(V, q.u, q.d); if (dist(x, y, P.x, P.y) < 8.5) near = i; });
  if (near >= 0) { if (m.at !== near) { m.at = near; m.hot = 0; sfxGlass(P.x, P.y); } m.hot += dt * (m.loud ? 1.5 : 1); if (m.hot >= 2.4) { m.cases[near] = 1; m.at = -1; heiMoney(m, HEI_CASE, P.x, P.y - 12); } } else m.at = -1;
  const left = L.cases.map((q, i) => ({ q, i })).filter(q => !m.cases[q.i]); if (inn && left.length) { const n = left.map(({ q }) => { const [x, y] = hmPt(V, q.u, q.d); return { x, y, d: dist(x, y, P.x, P.y) }; }).sort((a, b) => a.d - b.d)[0]; m.tgt = n; } else m.tgt = { x: V.x, y: V.y };
  m.obj = near >= 0 ? 'Đang vơ… <b>' + Math.round(m.hot / 2.4 * 100) + '%</b>' : left.length ? 'Đứng yên cạnh <b>tủ kính</b> để vơ vàng' : m.safe < 1 ? 'Hết tủ rồi, <b>canh người mở két</b> hoặc đi luôn' : '<b>Ra xe!</b>';
  m.sub = (m.t > 0 ? 'CÔNG AN ' + Math.ceil(m.t) + ' GIÂY' : 'CÔNG AN TỚI RỒI') + ' · KÉT ' + Math.round(m.safe * 100) + '% · TÚI ' + fmtMoney(m.bag);   // the clock first: the folded box cuts the end off
  m.out = inn ? 0 : m.out + dt; if (!inn && !m.bag) m.obj = '<b>Quay vào ngay</b>, đã lấy được gì đâu'; if (m.out > (m.bag ? 2.2 : 9)) heiRun(m);
}
function heiRun(m) {
  const V = m.V; for (const e of m.gang) if (e.hold) { e.hold = null; e.thinkT = 0; } HEI.cd[m.ix] = Date.now() + HEI_CD;
  if (!m.bag) { setStars(Math.max(1, G.stars)); tinPost('heistx', { ten: heiName(V) }); endMission(false, 'Ra tay không, chẳng lấy được gì'); return; }
  setStars(Math.max(m.t > 0 ? 2 : 3, G.stars)); m.stage = 'chay'; m.cut = 34 - m.crew.lai[2] * 7; const s = roadSpot(V.x, V.y, 1500, 2700, 'sedan', true) || s2Spot(V.x + 1800, V.y, 'sedan', 900) || roadSpot(V.x, V.y, 700, 4000, 'sedan', false) || START; m.tgt = { x: s.x, y: s.y }; bigMsg('CHUỒN THÔI!', 'Trong túi có ' + fmtMoney(m.bag), 'good', 2.4);
}
const heiName = V => V.title.toLowerCase().split(' ').map((w, i) => i < 2 && w !== 'góc' ? (i ? w : w[0].toUpperCase() + w.slice(1)) : w[0].toUpperCase() + w.slice(1)).join(' ');
/* ---------- the split ---------- */
function heiSplit(m) {
  const here = m.gang.filter(e => mates.includes(e) && e.state !== 'down'), lost = m.gang.length - here.length, sum = here.reduce((s, e) => s + m.crew[e.hei][3], 0), pc = here.length ? clamp(sum + heiShare(m) - HEI_ROLE.reduce((s, R) => s + m.crew[R.k][3], 0), 0, 70) : 0, cut = Math.round(m.bag * pc / 100), mine = m.bag - cut, tip = Math.round(m.bag * 0.08);
  if (P.car) { P.car.vx *= 0.1; P.car.vy *= 0.1; }
  const end = (n, text, loy) => { HEI.n++; HEI.best = Math.max(HEI.best, m.bag); HEI.loy = clamp(HEI.loy + loy - (lost ? 1 : 0), -3, 3); xpGain(160, 'phi vụ'); htAdd('phivu', 1); const V = m.V, bag = m.bag; endMission(true, text, n); setTimeout(() => tinPost('heist', { ten: heiName(V), n: fmtMoney(bag) }), 6000); };
  storyChoice('CHIA TIỀN', 'Được ' + fmtMoney(m.bag) + (lost ? ' · ' + lost + ' người không về kịp' : '') + ' · anh em lấy ' + pc + '%', ['Chia đúng lời: anh nhận ' + fmtMoney(mine)].concat(here.length ? ['Thưởng thêm cho anh em: anh nhận ' + fmtMoney(mine - tip) + ' (lần sau họ lấy ít hơn)', 'Ôm hết ' + fmtMoney(m.bag) + ' rồi chuồn (họ sẽ nhớ)'] : []), i => {
    if (i === 1) end(mine - tip, 'Anh em quý anh ra mặt', 2);
    else if (i === 2) { for (const e of here) HEI.off[m.crew[e.hei][0]] = HEI.n + 3; heiTurn(m, here); end(m.bag, 'Ôm trọn, nhưng phố này nhỏ lắm', -3); }
    else end(mine, 'Chia đều, ai về nhà nấy', 1);
  });
}
// left without their share: they come after the player
function heiTurn(m, L) { const s = freeSpotNear(P.x, P.y, 200, 420, true) || freeSpotNear(P.x, P.y, 260, 420, false); if (!s) return; const c = spawnCrew(s.x, s.y, GANG_DEFS[(G.gang + 1 + GANG_DEFS.length) % GANG_DEFS.length], L.length); if (c && c.members) { c.members.forEach((e, i) => { if (L[i]) { e.name = L[i].name; e.look = L[i].look; } }); m.foe = c; Object.assign(c, { moveT: 1e9, home: null, called: true }); gangProvoke(c); toast(L[0].name + ': "Tính chơi bẩn hả? Đứng lại!"', 4); } }
function heiEnd(m) {
  const L = (m.gang || []).filter(e => mates.includes(e)); if (L.length) { fadeFlash(); for (const e of L) { if (e.inCar && e.inCar.passenger && e.inCar.passenger.mate === e) e.inCar.passenger = null; mates.splice(mates.indexOf(e), 1); } mates.forEach((e, i) => { e.slot = i; }); }
  if (m.car) { m.car.crew = 0; if (P.car !== m.car) m.car.keep = false; else { const v = m.car; setTimeout(() => { v.keep = false; }, 60000); } }
  if (m.stage === 'cuop' || m.stage === 'chay') HEI.cd[m.ix] = Date.now() + HEI_CD;
}
/* ---------- save ---------- */
const heiSaveData = () => ({ n: HEI.n, b: HEI.best, l: HEI.loy, o: HEI.off, c: HEI.cd });
function heiRestore(s) {
  const n = (v, a, b) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : a; s = s && typeof s === 'object' ? s : {}; HEI.n = n(s.n || 0, 0, 9999); HEI.best = n(s.b || 0, 0, 1e8); HEI.loy = n(s.l || 0, -3, 3); HEI.off = {}; HEI.cd = {};
  if (s.o && typeof s.o === 'object') for (const R of HEI_ROLE) for (const q of R.L) if (s.o[q[0]]) HEI.off[q[0]] = n(s.o[q[0]], 0, HEI.n + 3); if (s.c && typeof s.c === 'object') for (const k of [0, 1]) if (s.c[k]) HEI.cd[k] = Math.min(Date.now() + HEI_CD, +s.c[k] || 0);
}
