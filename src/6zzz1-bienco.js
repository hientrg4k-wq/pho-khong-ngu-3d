/* =====================================================================
   6zzz1-bienco.js: VIỆC LÀM CÓ BIẾN CỐ (người dùng chọn: "đang chở khách thì khách bị truy sát, đang giao phở thì bị
   chặn xe, thùng hàng hóa ra đồ cấm; anh chọn cách xử lý").
   Từ việc thứ hai trở đi, giữa chừng có thể xảy ra một biến cố (m.bc). BC_K[loại]: { ok(m): hợp việc nào, when: lúc nào,
   run(m) }. Thưởng: m.bcK nhân tiền công, m.bcAdd cộng thêm (bcPay trong endMission và lúc trả cước xe ôm).
   BC.rev: nhóm bị anh báo công an / lấy hàng sẽ tìm tới sau đó. Bài test tắt bằng window.NO_MODAU (BC.off). Save key `bc`.
   ===================================================================== */
const BC = { off: !!window.NO_MODAU, n: 0, last: '', dry: 0, phuc: 0, rev: null, seen: {} };
const BC_DEF = { name: 'cướp đường', shirt: '#4a3a2a', cap: '#2a2a2a', color: '#e07a3a', hp: 70, spd: 118, sizes: [3], weap: ['fist', 'pipe', 'machete'], look: () => ({ shirt: pick(['#4a3a2a', '#2f3b33', '#4b4b52']), pants: '#26272c', skin: pick(['#c08d5e', '#b98255', '#d8ab82']), hair: '#17120f', hat: false, fem: false }) };
const BC_DEF2 = Object.assign({}, BC_DEF, { name: 'buôn lậu', shirt: '#22242b', color: '#b44bd0', hp: 90, look: () => ({ shirt: pick(['#22242b', '#3a2030']), pants: '#1b1c22', skin: pick(['#c08d5e', '#d8ab82']), hair: '#17120f', hat: false, fem: false }) });
const bcDest = m => m.id === 'xeom' ? (m.stage === 'drop' ? m.dest : null) : m.id === 'giao' ? m.dest : m.reg ? m.stops[m.k] : null;
const bcAdd = (m, n) => { m.bcAdd = (m.bcAdd || 0) + n; };
const bcCargo = m => m.id === 'giao' || m.reg && (m.c.id === 'vl_pho' || m.c.id === 'rg_pottery' || m.c.id === 'rg_veg' || m.c.id === 'rg_port');
const bcLast = m => !m.reg || m.k === m.stops.length - 1;

/* ---------- the twists ---------- */
const BC_K = {
  // the passenger is hunted: two motorbikes behind
  truy: { ok: m => m.id === 'xeom', when: 'way', run(m) {
    storySay('Khách', 'Anh ơi chạy mau! Hai thằng phía sau đang tìm em!', 0);
    storyChoice('KHÁCH BỊ TRUY SÁT', 'Hai xe máy bám sát phía sau. Khách run lẩy bẩy sau lưng anh.', ['Bám chắc vào, tôi cắt đuôi chúng!', 'Dừng lại, để tôi xử lý', 'Mời khách xuống xe, tôi không dính vào'], i => {
      if (i === 0) { m.time += 45; bcChase(m, 2); }
      else if (i === 1) { m.time += 60; bcFight(m, BC_DEF, 3, 160000, 40, 110); }
      else { if (P.car) P.car.passenger = null; endMission(false, 'Khách chạy bộ vào ngõ, ngoái lại nhìn anh trách móc'); }
    }); } },
  // three with sticks across the street
  chan: { ok: m => m.id === 'xeom' || bcCargo(m), when: 'way', run(m) {
    storySay('Cướp đường', 'Dừng xe! Đường này của tụi tao, nộp tiền rồi hẵng đi!', 0);
    storyChoice('BỊ CHẶN ĐƯỜNG', 'Ba tên cầm gậy đứng chắn phía trước, đòi 50.000₫ tiền mãi lộ.', ['Xuống xe dạy cho chúng một bài', 'Nộp 50.000₫ cho xong chuyện', 'Rồ ga vọt qua'], i => {
      if (i === 0) { m.time += 60; bcFight(m, BC_DEF, 3, 120000, 60, 150); }
      else if (i === 1) { const n = Math.min(G.money, 50000); G.money -= n; toast('Mất ' + fmtMoney(n) + '. Chúng cười hô hố rồi dạt ra.', 4); }
      else { m.time += 25; bcChase(m, 1); toast('Một tên nhảy lên xe máy đuổi theo!', 3); }
    }); } },
  // the crate is not what it should be
  cam: { ok: m => m.id === 'giao', when: 'way', run(m) {
    storySay('Minh', 'Bình gốm gì mà nặng thế này? Lắc nghe lạo xạo bên trong...', 0);
    storyChoice('THÙNG HÀNG LẠ', 'Dưới đáy bình là hàng lậu gói kín. Người nhờ anh giao không hề nói gì.', ['Báo công an', 'Coi như không biết, giao tiếp (công gấp đôi)', 'Giữ lại đem bán chợ đen'], i => {
      if (i === 0) { xpGain(60, 'làm việc tốt'); BC.rev = { t: 100, n: 3 }; storySay('Loa công an', 'Cảm ơn anh. Chúng tôi sẽ lo phần còn lại.', 0); endMission(true, 'Công an thu hàng lậu, thưởng nóng cho anh', 190000); toast('Bọn buôn lậu biết ai đã báo đấy. Cẩn thận!', 5); }
      else if (i === 1) { m.bcK = 2; if (Math.random() < 0.5) m.bc.police = 5; else toast('Đi khéo vào. Đừng để ai để ý.', 3); }
      else { BC.rev = { t: 60, n: 4 }; endMission(false, 'Anh ôm luôn cả thùng hàng', 0, true); G.money += 380000; sfxCash(); bigMsg('BÁN SẠCH THÙNG HÀNG', '+' + fmtMoney(380000) + ' · chủ hàng sẽ đi tìm anh', '', 3.4); save(); }
    }); } },
  // somebody else took the same order
  doi: { ok: m => bcCargo(m) && bcLast(m), when: 'way', run(m) {
    storySay('Shipper lạ', 'Ê, đơn này của tôi! Ai tới trước người đó lấy tiền!', 0);
    storyChoice('SHIPPER GIÀNH ĐƠN', 'Có người nhận trùng đơn với anh, đang phóng xe tới cùng một chỗ.', ['Đua! Ai tới trước ăn cả', 'Chia đôi tiền công cho êm chuyện'], i => {
      if (i === 1) { m.bcK = 0.5; toast('Bắt tay. Tiền công chia đôi, chạy thong thả.', 4); m.time += 30; return; }
      const v = P.car || P, s = bcRoad(v, 40, 260), d = bcDest(m); if (!s || !d) { m.bcK = 1.5; return; }
      const q = makeVehicle('moto', s.x, s.y, s.a, { role: 'loose', mission: true, color: '#e8892e' }); s2Ai(q, d, [], 235, 2); q.ai.aggr = 0.8; m.bc.rival = q; m.bc.to = { x: d.x, y: d.y }; m.obj = 'Tới trước <b>shipper áo cam</b>';
    }); } },
  // at the door: no money
  quyt: { ok: m => m.id === 'xeom' || m.id === 'giao', when: 'near', run(m) {
    storySay('Khách', 'Ôi chết, em quên ví ở nhà rồi. Hôm khác em trả nhé?', 0);
    storyChoice('KHÁCH QUỴT TIỀN', 'Khách sờ hết túi này tới túi kia, mắt nhìn đi chỗ khác.', ['Nói chuyện phải trái', 'Túm cổ áo, trợn mắt', 'Thôi, coi như làm phước'], i => {
      if (i === 0) { m.bcK = 0.85; toast('Khách gãi đầu, moi trong tất ra được gần đủ tiền.', 4); }
      else if (i === 1) { if (Math.random() < 0.5) { m.bcK = 1.5; toast('Khách tái mặt, trả đủ còn dúi thêm.', 4); } else { m.bcK = 1; setStars(Math.max(G.stars, 1)); toast('Khách trả tiền rồi gọi công an luôn!', 4); } }
      else { m.bcK = 0; BC.phuc++; xpGain(70, 'làm phước'); toast('Khách rối rít cảm ơn. Biết đâu có ngày gặp lại.', 4); }
    }); } },
  // ill on the back of the bike
  benh: { ok: m => { const h = RESPAWN.hospital, d = h ? dist(P.x, P.y, h.x, h.y) : 0; return m.id === 'xeom' && d > 500 && d < 3600; }, when: 'way', run(m) {
    storySay('Khách', 'Anh ơi, em đau bụng quá, chắc em không chịu nổi nữa...', 0);
    storyChoice('KHÁCH ĐAU QUẰN QUẠI', 'Khách ôm bụng, mặt tái xanh. Phải tới bệnh viện ngay.', ['Chở thẳng tới bệnh viện!', 'Tấp vào lề, gọi cấp cứu rồi đợi'], i => {
      if (i === 1) { if (P.car) P.car.passenger = null; endMission(true, 'Xe cấp cứu tới kịp, khách cảm ơn anh', 60000); return; }
      const h = RESPAWN.hospital, d = dist(P.x, P.y, h.x, h.y); m.dest = { x: h.x, y: h.y }; m.d0 = d; m.time = Math.round(d / 260 + 16); m.obj = 'Chở khách tới <b>bệnh viện</b>, nhanh lên!'; bcAdd(m, 260000); m.bc.win = 'Bác sĩ bảo trễ mười phút nữa là nguy. Khách biếu anh ' + fmtMoney(260000); G.gps = null;
    }); } },
  // a wallet left on the seat
  vi: { ok: m => m.id === 'xeom', when: 'after', run(m) {
    storyChoice('CÁI VÍ BỎ QUÊN', 'Khách vừa xuống để quên cái ví dày cộp trên yên xe. Khách chưa đi xa.', ['Gọi lại trả ví', 'Nhét túi, chạy luôn'], i => {
      if (i === 0) { storySay('Khách', 'Trời ơi, cả tháng lương của em trong đó! Em cảm ơn anh nhiều lắm!', 0); G.money += 80000; sfxCash(); xpGain(40, 'thật thà'); toast('Khách hậu tạ ' + fmtMoney(80000), 3); }
      else { G.money += 220000; sfxCash(); if (Math.random() < 0.55) { setStars(Math.max(G.stars, 1)); toast('+' + fmtMoney(220000) + ', nhưng khách nhớ biển số xe và báo công an!', 5); } else toast('+' + fmtMoney(220000) + '. Trong ví có tấm ảnh gia đình, anh thấy hơi áy náy.', 5); }
    }); } },
};

/* ---------- what follows a choice ---------- */
const bcRoad = (v, r0, r1) => roadSpot(v.x, v.y, r0, r1, 'moto', false) || s2Spot(v.x, v.y, 'moto', r1);
function bcChase(m, n) {
  m.bc.cars = []; m.bc.far = 0; m.bc.near = 0; const v = P.car || P;
  for (let k = 0; k < n; k++) { const s = bcRoad(v, 110 + k * 60, 380 + k * 80); if (!s) continue; const q = makeVehicle('moto', s.x, s.y, s.a, { role: 'loose', mission: true, color: '#17181c' }); s2Ai(q, v, [], 300, 1 + k * 0.6); q.ai.aggr = 1; m.bc.cars.push(q); }
  if (!m.bc.cars.length) { m.bc.cars = null; bcAdd(m, 80000); }
}
function bcFight(m, def, n, prize, r0, r1) {
  const s = gangSpot(P.x, P.y, r0, r1, false) || { x: P.x + 60, y: P.y }, c = spawnCrew(s.x, s.y, def, n); Object.assign(c, { moveT: 1e9, home: null, called: true }); for (const e of c.members) { e.hp = e.max = def.hp + HT.ch * 12; e.inf = true; }
  gangProvoke(c); if (m && m.id === 'xeom' && P.car) m.bc.wait = P.car; if (m) { m.bc.crew = c; m.bc.prize = prize; m.bc.obj = m.obj; } return c;
}
// xe ôm: the bike with the passenger on it stands by while the player fights; true while it does
function bcWait(m) {
  const B = m.bc, w = B && B.wait; if (!w) return false; if (!vehicles.includes(w) || w.dead || !w.passenger) { B.wait = null; return false; }
  if (P.car === w && !B.crew) { B.wait = null; m.obj = 'Chở khách tới <b>điểm đánh dấu</b>'; return false; } if (P.car === w) return false;
  m.obj = B.crew ? 'Khách đang chờ, <b>xử lý bọn chúng</b>' : 'Quay lại <b>xe máy</b>, khách đang chờ'; m.sub = ''; return true;
}
// what the job pays now (called where the wage is handed over)
function bcPay(m, n) {
  if (!m || (m.bcK === undefined && !m.bcAdd)) return n; const r = Math.round((n * (m.bcK === undefined ? 1 : m.bcK) + (m.bcAdd || 0)) / 1000) * 1000; m.bcK = undefined; m.bcAdd = 0;
  if (m.bc && m.bc.win) { toast(m.bc.win, 5); m.bc.win = ''; } return r;
}
// with the job: one twist at most, some way along
function bcPlan(m) {
  m.bc = { k: '', st: 0, at: rr(0.22, 0.5), f: Math.floor(Math.random() * 2), ks: 0 };
  if (BC.off || G.done < 1 || !(m.id === 'xeom' || bcCargo(m)) || BC.dry < 1 && Math.random() < 0.35) { if (!BC.off) BC.dry++; return; }
  const L = Object.keys(BC_K).filter(k => k !== BC.last && (k === 'doi' ? bcCargo(m) : BC_K[k].ok(m))); if (!L.length) return;
  const nw = L.filter(k => !BC.seen[k]); m.bc.k = pick(nw.length ? nw : L); if (m.reg) m.bc.ks = m.bc.k === 'doi' ? m.stops.length - 1 : Math.floor(Math.random() * m.stops.length);
}
function bcTick(m, dt) {
  if (m !== G.mission) return; if (!m.bc) bcPlan(m); const B = m.bc, v = P.car || P;
  if (B.k && !B.st && G.state === 'play' && !G.over && !CUT.on) {
    const K = BC_K[B.k], d = bcDest(m); let go = false;
    if (K.when === 'after') go = m.stage === 'pickup' && m.fares === B.f + 1;
    else if (d && (m.id !== 'xeom' || m.fares === B.f) && (!m.reg || m.k === B.ks)) {
      const q = dist(v.x, v.y, d.x, d.y); if (B.leg !== d) { B.leg = d; B.l0 = q; }
      go = K.when === 'near' ? q < 170 : q < B.l0 * (1 - B.at) && q > 260;
    }
    if (go && G.stars < 2) { if (!K.ok(m)) { B.k = ''; return; } B.st = 1; BC.n++; BC.last = B.k; BC.dry = 0; BC.seen[B.k] = 1; if (P.car) { P.car.vx *= 0.5; P.car.vy *= 0.5; } sfxPickup(); K.run(m); return; }
  }
  if (!B.st) return;
  if (B.police > 0 && (B.police -= dt) <= 0) { setStars(Math.max(G.stars, 2)); toast('Chốt kiểm tra phát hiện thùng hàng! Cắt đuôi hoặc giao thật nhanh!', 4); }
  if (B.cars) {
    const L = B.cars.filter(q => vehicles.includes(q) && !q.dead && q.ai); let g = 9999;
    for (const q of L) { const d = dist(q.x, q.y, v.x, v.y); g = Math.min(g, d); q.ai.T.x = v.x; q.ai.T.y = v.y; q.ai.vmax = d > 420 ? 330 : 285; }
    B.far = g > 430 ? B.far + dt : 0; if (g < 62 && (!P.car || P.car.speed < 70)) { B.near += dt; if (B.near > 2.6) { B.near = 0; hurtPlayer(12, L[0]); hintFlash('CHẠY ĐI, ĐỪNG DỪNG!'); } } else B.near = 0;
    if (!L.length || B.far > 2.5) { for (const q of B.cars) q.mission && q.ai && (q.ai.parked = true); B.cars = null; bcAdd(m, 150000); sfxSuccess(); toast('Cắt đuôi rồi! Thưởng thêm ' + fmtMoney(150000) + ' khi xong việc', 4); }
    else m.sub += ' · KẺ ĐUỔI CÁCH ' + Math.round(g / 10) + ' M';
  }
  if (B.crew) {
    const c = B.crew, left = c.members.filter(e => !gangBeaten(e)).length; if (!B.wait || P.car === B.wait) m.time += dt;   // (the clock of the job waits for the fight)
    if (!left) { B.crew = null; bcAdd(m, B.prize); sfxSuccess(); toast('Dẹp xong! Thưởng thêm ' + fmtMoney(B.prize) + ' khi xong việc', 4); }
    else if (dist(c.members[0].x, c.members[0].y, P.x, P.y) > 700) { B.crew = null; toast('Anh bỏ xa chúng rồi, đi tiếp thôi', 3); }
    else m.sub = 'CÒN ' + left + ' TÊN';
  }
  if (B.rival) {
    const q = B.rival, d = vehicles.includes(q) && !q.dead ? dist(q.x, q.y, B.to.x, B.to.y) : 99999, me = dist(v.x, v.y, B.to.x, B.to.y);
    if (d < 120 && me > 64) { B.rival = null; m.bcK = 0.5; m.obj = 'Giao tới <b>điểm đánh dấu</b>'; if (q.ai) q.ai.parked = true; toast('Shipper kia tới trước, khách chỉ trả anh nửa tiền', 4); sfxFail(); }
    else { m.bcK = 1.6; m.sub += d > 9e4 ? '' : me < d ? ' · ANH ĐANG DẪN' : ' · BỊ DẪN TRƯỚC'; }
  }
}
// from endMission: ok or not, what was on the street for the twist goes home
function bcDone(m, ok) {
  const B = m.bc; if (!B) return; if (B.crew) for (const e of B.crew.members) if (!gangBeaten(e)) { e.state = 'run'; e.tgt = null; }
  if (ok && BC.phuc > 0 && !B.st && Math.random() < 0.5) { BC.phuc--; G.money += 200000; sfxCash(); storySay('Khách', 'Anh nhớ em không? Hôm trước anh cho em đi nhờ. Hôm nay em trả gấp mấy lần!', 0); toast('Người khách cũ trả ơn: +' + fmtMoney(200000), 5); }
}
// the ones who lost their goods come looking
function bcWorld(dt) {
  const R = BC.rev; if (!R || BC.off || (R.t -= dt) > 0) return; if (KT.on || !P.active || P.car || G.mission || G.over || G.stars || G.state !== 'play' || HOMES.inside || CUT.on || LEO.on || ZG.on || HORDE.on || BRAWL.on) return;
  const s = gangSpot(P.x, P.y, 120, 230, true); if (!s) { R.t = 5; return; } BC.rev = null; bcFight(null, BC_DEF2, R.n, 0, 120, 230); storySay('Trùm buôn lậu', 'Thằng kia! Thùng hàng của tao đâu? Tính sổ đi!', 0);
}
const bcSaveData = () => ({ n: BC.n, s: BC.seen, p: BC.phuc });
function bcRestore(d) { const o = d && typeof d === 'object' ? d : {}; BC.n = o.n > 0 ? o.n | 0 : 0; BC.phuc = clamp(o.p | 0, 0, 9); BC.seen = {}; for (const k in BC_K) if (o.s && o.s[k]) BC.seen[k] = 1; BC.last = ''; BC.dry = 0; BC.rev = null; }
