'use strict';
/* =====================================================================
   ĐIỆN THOẠI (người dùng chọn: giai đoạn 4). Phím U hoặc nút điện thoại ở góc phải: DANH BẠ (gọi băng,
   Chú Sáu, cứu hộ xe, cơm giao tận nơi, luật sư xoá sao, bác sĩ), TIN NHẮN (người trong truyện nhắn sau
   mỗi nhiệm vụ, ngư dân báo chỗ có rương), TAXI (chọn điểm đến: xe tới đón, chở đi thật, G để tới ngay).
   Màn hình #phScreen mở trong lúc tạm dừng, như việc hằng ngày (6zt-hangngay.js). Tin nhắn lưu trong save 'ph'.
   ===================================================================== */
const PH = { tab: 'db', msg: [], un: 0, seen: {}, quick: false, t: 1, sd: null, food: 0, doc: 0, el: null, n: 0 };
const PH_MAX = 40, PH_COST = { xe: 60000, com: 35000, luat: 150000, bs: 90000 };
function phAdd(who, text, key) {
  if (key) { if (PH.seen[key]) return false; PH.seen[key] = 1; }
  PH.msg.unshift({ w: who, t: text, h: Math.floor(G.clock), n: 1 }); if (PH.msg.length > PH_MAX) PH.msg.length = PH_MAX;
  PH.un = PH.msg.filter(m => m.n).length; sfxPhone(); return true;   // the number on the phone button says it
}
// what the people of the story write after each mission
const PH_STORY = {
  1: ['Thảo', 'Cảm ơn anh Minh đã chở em về. Tay em cứ nóng ran, chắc không sao đâu…'],
  2: ['Chú Sáu', 'Giữ được tiệm rồi. Nghỉ chút đi con, mai tính tiếp.'],
  3: ['Chú Sáu', 'Gara giờ là nhà mình. Cần sửa xe, cất xe thì cứ về đây.'],
  4: ['Bác sĩ Hùng', 'Mọi người lên xe đủ cả. Cậu cứu được nhiều người lắm, tôi nợ cậu một lần.'],
  6: ['Anh Tư', 'Chạy ghê đó Minh! Xe ôm mấy chục năm mà anh còn nể.'],
  8: ['Đàn em', 'Đại ca, từ nay anh em mình một nhà. Cần người cứ bấm gọi.'],
  9: ['Tùng', 'Chuyện hôm đó… tao nhớ. Đừng nói ai là tao nhắn.'],
  12: ['Đại úy Khánh', 'Vành đai đã gỡ. Báo cáo của tôi ghi tên cậu ở dòng đầu.'],
  13: ['Đàn em', 'Trụ sở yên rồi anh Minh. Tụi Bạch Ưng rút hết.'],
  15: ['Chú Sáu', 'Khải Râu nói gì thì nói, con nhớ nhìn sau lưng.'],
  16: ['Thảo', 'Cả nhà chờ cơm. Đừng về trễ nữa nha anh!'],
  17: ['Bé Na', 'Anh Minh ơi, em học được cách đọc hải đồ rồi! Đảo nào em cũng chỉ được.'],
  18: ['Bác sĩ Hùng', 'Mẫu trong thùng đó không phải huyết thanh. Tôi đang xem, cậu cẩn thận.'],
  19: ['Đại úy Khánh', 'Tôi đọc sổ hàng rồi. Tên trên đó không ai dám đọc to đâu Minh.'],
  20: ['Chú Sáu', 'Đảo ngủ được rồi. Chú pha trà, con ghé uống.'],
};
/* ---------- the calls ---------- */
function phRoadCar(v) {
  const s = roadSpot(P.x, P.y, 40, 420, v.type, false) || taxiSpot(P.x, P.y); if (!s || dist(s.x, s.y, P.x, P.y) > 700) return false;
  v.x = s.x; v.y = s.y; v.a = s.a; v.vx = v.vy = v.w = 0; v.ez = 0; v._ef = -9; v.sleep = false; return true;
}
function phCall(k) {
  const close = () => { if (G.state === 'pause') closePhone(true); };
  if (k === 'pv') { close(); heiCall(); return; }   // 6zzz8-phivu.js
  if (k === 'bang') { close(); gangPhone(); return; }
  if (k === 'sau') { close(); if (storyOn()) { toast('Chú Sáu: "Lo cho xong việc đang làm đi con!"', 3); return; } const n = STORY.done + 1; if (n > STORY_NV.length) { toast('Chú Sáu: "Hết chuyện lớn rồi. Rảnh thì ghé uống trà."', 3); return; }
    storyChoice('CHÚ SÁU', 'NV' + n + ' · ' + STORY_NV[n - 1].name + '. ' + STORY_NV[n - 1].line, ['Con đi làm liền', 'Để sau chú ơi'], i => { if (i === 0) storyPlayAll(); }); return; }
  const pay = c => { if (G.money < c) { toast('Cần ' + fmtMoney(c), 2); sfxFail(); return false; } G.money -= c; floatText(P.x, P.y - 14, '-' + fmtMoney(c), '#ff8a8a'); return true; };
  if (k === 'xe') {
    close(); if (P.car) { toast('Anh đang ngồi trên xe mà', 2); return; }
    let v = P.lastCar && vehicles.includes(P.lastCar) && !P.lastCar.boat && !P.lastCar.dead && !P.lastCar.driver ? P.lastCar : null;
    if (!v && !G.garage.length) { toast('Chưa có xe nào: lái một xe về gara cất trước đã', 3); sfxFail(); return; }
    { const q = taxiSpot(P.x, P.y); if (!q || dist(q.x, q.y, P.x, P.y) > 700) { toast('Chỗ này xe cứu hộ không vào được, ra gần đường lớn rồi gọi', 3); sfxFail(); return; } }
    if (!pay(PH_COST.xe)) return;
    if (!v) { const c = G.garage[G.garage.length - 1]; v = makeVehicle(c.type, P.x, P.y, 0, { role: 'loose', color: c.color, model: c.model }); if (c.tune) v.tune = JSON.parse(JSON.stringify(c.tune)); v.tyreWear = tyreCopy(c.tyreWear); G.garage.pop(); }
    phRoadCar(v); P.lastCar = v; v.keep = true; setTimeout(() => { v.keep = false; }, 90000); G.waypoint = { x: v.x, y: v.y }; toast('Cứu hộ đã kéo xe của anh ra đường gần đây · theo điểm đánh dấu', 4); sfxPhone(); return;
  }
  if (k === 'com') { close(); if (PH.food > 0) { toast('Cơm đang trên đường tới', 2); return; } if (!pay(PH_COST.com)) return; PH.food = 7; toast('Đã đặt cơm sườn · shipper tới ngay', 2.6); sfxPhone(); return; }
  if (k === 'bs') { close(); if (P.hp >= PLAYER_HP) { toast('Bác sĩ Hùng: "Cậu khỏe như trâu, khám gì nữa?"', 2.6); return; } if (PH.doc > 0) { toast('Bác sĩ đang tới', 2); return; } if (!pay(PH_COST.bs)) return; PH.doc = 5; toast('Bác sĩ Hùng: "Ngồi yên đó, tôi tới liền."', 2.6); sfxPhone(); return; }
  if (k === 'luat') {
    close(); if (!G.stars) { toast('Luật sư Hà: "Anh đang sạch, giữ thế nhé."', 2.6); return; }
    if (G.stars > 3) { toast('Luật sư Hà: "Từ 4 sao thì tôi chịu, chạy đi anh!"', 3); sfxFail(); return; }
    const c = PH_COST.luat * G.stars; storyChoice('LUẬT SƯ HÀ', 'Xoá ' + G.stars + ' sao truy nã, phí ' + fmtMoney(c), ['Đồng ý', 'Thôi'], i => { if (i === 0 && pay(c)) { setStars(0); toast('Hồ sơ đã được rút · hết bị truy nã', 3); sfxSuccess(); } }); return;
  }
}
/* ---------- taxi ---------- */
const TAXI = { v: null, st: '', D: null, t: 0, from: 0, rides: 0, look: { shirt: '#f2f4f5', pants: '#22303c', skin: '#c99a72', hair: '#2b2b2b', hat: false, fem: false } };
function taxiPlaces() {
  const L = []; const add = (n, x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) L.push({ n, x, y }); };
  if (G.waypoint) add('Điểm đánh dấu trên bản đồ', G.waypoint.x, G.waypoint.y);
  const vi = (KM.villas || []).find(V => V.own); if (vi) add('Nhà mình · ' + vi.bt.name, vi.gate.x, vi.gate.y);
  add('Tiệm Chú Sáu, trung tâm', STORY_SHOP().x, STORY_SHOP().y); add('Gara căn cứ', STORY_GARA.x, STORY_GARA.y);
  const H = myGang && myGang() ? GANG_HQ.find(q => q.def === myGang()) : null; if (H) add('Trụ sở băng ' + H.def.name, H.x, H.y);
  add('Bãi biển vịnh', 420, 9960); add('Khu Vườn Sao', KM.L.gx, KM.L.y1 + 40); add('Khu chùa tâm linh', KM.T.x1 + 40, (KM.T.y0 + KM.T.y1) / 2);
  for (const D of BOAT.docks) if (!D.beach && taxiNear(D)) add('Bến tàu · ' + D.name.toLowerCase().replace('bến ', ''), D.land.x, D.land.y);
  const p = pPos(); for (const q of L) q.d = dist(p.x, p.y, q.x, q.y); return L.filter(q => q.d > 250);
}
const taxiFare = d => Math.round((15000 + d * 8) / 1000) * 1000;
function taxiCall(D) {
  closePhone(true);
  if (P.car) { toast('Xuống xe đã rồi hãy gọi taxi', 2); return false; }
  if (G.stars > 1) { toast('Tổng đài: "Đang bị truy nã, tài xế không dám nhận!"', 3); sfxFail(); return false; }
  if (ZG.on || HORDE.on || BRAWL.on) { toast('Tổng đài: "Ngoài đó loạn quá, không xe nào chạy!"', 3); sfxFail(); return false; }
  if (G.money < taxiFare(D.d)) { toast('Cần ' + fmtMoney(taxiFare(D.d)) + ' cho cuốc này', 2.4); sfxFail(); return false; }
  taxiEnd(); const s = roadSpot(P.x, P.y, 260, 620, 'taxi', true) || roadSpot(P.x, P.y, 160, 900, 'taxi', false) || taxiSpot(P.x, P.y);
  if (!s || dist(s.x, s.y, P.x, P.y) > 1300) { toast('Chỗ này taxi không vào được · ra gần đường lớn rồi gọi', 3); sfxFail(); return false; }
  const v = makeVehicle('taxi', s.x, s.y, s.a, { driver: 'ai', role: 'taxi' }); v.keep = true; v.taxi = true; v.hp = v.maxHp = 400;
  v.ai = taxiAi(P.x, P.y, 70); Object.assign(TAXI, { v, st: 'come', D, t: 50 }); PH.n++; sfxPhone();
  toast('Taxi đang tới đón · đi ' + D.n + ' · ' + fmtMoney(taxiFare(D.d)), 3.4); return true;
}
const taxiAi = (x, y, near) => ({ kind: 'goto', T: { x, y, near }, via: [], aggr: 0.62, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, revDir: 1, stuckT: 0 });
function taxiEnd() {
  const v = TAXI.v; TAXI.v = null; TAXI.st = ''; if (!v || !vehicles.includes(v)) return;
  v.taxi = false; v.keep = false; if (P.car === v) return; if (v.driver !== 'player') { v.driver = 'ai'; v.role = 'traffic'; v.story = null; aiInitRoute(v); }
}
// F beside the waiting taxi: into the back seat
function taxiBoard() {
  const v = TAXI.v; if (!v || TAXI.st === 'go' || P.car || !P.active || P.jack || P.board || P.downT > 0) return false;
  if (dist(P.x, P.y, v.x, v.y) > 62) return false;
  if (v.speed > 60) { toast('Chờ taxi dừng hẳn', 1.4); return true; }
  P.car = v; P.pass = true; PASS.seat = 3; PASS.m = null; PASS.stop = ''; P.vx = P.vy = 0; v.driver = 'mate'; v.role = 'chauffeur'; v.hb = false; TAXI.st = 'go'; TAXI.from = dist(v.x, v.y, TAXI.D.x, TAXI.D.y); TAXI.rides++;
  v.story = [TAXI.look, P.look]; const D = TAXI.D; v.ai = taxiAi(D.x, D.y, 90); v.ai.aggr = 0.7; sfxDoor(); toast('Tài xế: "' + D.n + ' nhé anh!" · ' + (IN.touch ? 'chạm ĐỘI' : 'G') + ' để tới nơi ngay', 4); return true;
}
// called by passDrive (6m-doors.js) while the player rides
function taxiDrive(v, dt) {
  if (v !== P.car || !P.pass || TAXI.v !== v) { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.keep = false; v.taxi = false; v.story = null; v.role = 'loose'; return; }
  if (v.dead || v.upside) { exitCar(true); taxiEnd(); toast('Taxi hỏng rồi! Nhảy ra ngoài', 2); return; }
  const D = TAXI.D, d = dist(v.x, v.y, D.x, D.y);
  if (PASS.stop || d < 120 || v.ai.arrived) {
    v.throttle = v.vf > 5 ? -1 : v.vf < -5 ? 0.6 : 0; v.hb = v.speed < 60; v.steer = 0;
    if (v.speed < 25) taxiArrive(d > 260 && !v.ai.arrived);
    return;
  }
  aiUpdate(v, dt);
}
function taxiArrive(early) {
  const v = TAXI.v, fare = taxiFare(early ? Math.max(0, TAXI.from - dist(v.x, v.y, TAXI.D.x, TAXI.D.y)) : TAXI.D.d), c = Math.min(G.money, fare);
  exitCar(true); G.money -= c; floatText(P.x, P.y - 14, '-' + fmtMoney(c), '#ff8a8a'); sfxDoor(); toast(early ? 'Xuống giữa đường · trả ' + fmtMoney(c) : 'Tới nơi! ' + TAXI.D.n + ' · trả ' + fmtMoney(c), 3);
  taxiEnd(); P.lastCar = P.lastCar === v ? null : P.lastCar;
}
// the nearest free place on any road, the land roads too (roadSpot knows the city's streets only)
// a dock with a road by it (no taxi goes to the lonely ones, nor comes back from there)
function taxiNear(D) { if (D.txN === undefined) { let m = 1e9; for (const e of edges) if (!e.bridge) { const vx = e.x1 - e.x0, vy = e.y1 - e.y0, u = clamp(((D.land.x - e.x0) * vx + (D.land.y - e.y0) * vy) / (vx * vx + vy * vy || 1), 0, 1); m = Math.min(m, dist(e.x0 + vx * u, e.y0 + vy * u, D.land.x, D.land.y)); } D.txN = m; } return D.txN < 700; }
function taxiSpot(x, y) {
  const L = []; for (const e of edges) if (!e.bridge) { const vx = e.x1 - e.x0, vy = e.y1 - e.y0, u = clamp(((x - e.x0) * vx + (y - e.y0) * vy) / (vx * vx + vy * vy || 1), 0.15, 0.85); L.push({ e, u, d: dist(e.x0 + vx * u, e.y0 + vy * u, x, y) }); }
  L.sort((a, b) => a.d - b.d);
  for (const { e, u } of L.slice(0, 40)) {
    const A = nodes[e.a], B = nodes[e.b], l = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / l, dy = (B.y - A.y) / l, off = e.land ? 8 : LANE;
    for (const q of [u, u + 0.2, u - 0.2]) { if (q < 0.05 || q > 0.95) continue; const sx = A.x + (B.x - A.x) * q - dy * off, sy = A.y + (B.y - A.y) * q + dx * off; if (!solidAt(sx, sy) && !circAt(sx, sy, 12) && !anyVehicleNear(sx, sy, 45) && seaD(sx, sy) < -8) return { x: sx, y: sy, a: Math.atan2(dy, dx) }; }
  }
  return null;
}
// G in the taxi: a fade, and the car stands by the destination
function taxiSkip() {
  const v = TAXI.v; if (!v || TAXI.st !== 'go' || P.car !== v) return false;
  const D = TAXI.D, s = taxiSpot(D.x, D.y);
  if (!s) { toast('Đường tới đó đang kẹt, ngồi chờ chút', 2); return true; }
  fadeFlash(); v.x = s.x; v.y = s.y; v.a = s.a; v.vx = v.vy = v.w = 0; v.ez = 0; v._ef = -9; P.x = s.x; P.y = s.y; CAM.yaw = s.a; cam.x = s.x; cam.y = s.y; taxiArrive(false);
  const near = freeSpotNear(D.x, D.y, 0, 60, false); if (near && dist(near.x, near.y, P.x, P.y) > 260) { P.x = near.x; P.y = near.y; P._ef = -9; }
  return true;
}
function taxiHint() {
  const v = TAXI.v; if (!v) return ''; const go = TAXI.st === 'go';
  if (go) return 'ĐI TAXI · CÒN ' + Math.round(dist(v.x, v.y, TAXI.D.x, TAXI.D.y) * 0.1) + ' M · ' + clKey() + 'TỚI NƠI NGAY · ' + (IN.touch ? 'XE' : 'F') + ': XUỐNG SỚM';
  if (!P.car && dist(P.x, P.y, v.x, v.y) < 62) return (IN.touch ? 'CHẠM NÚT XE' : 'NHẤN F') + ' ĐỂ LÊN TAXI';
  return '';
}
/* ---------- every frame ---------- */
function phTick(dt) {
  if (PH.food > 0 && (PH.food -= dt) <= 0) { P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * 0.4); floatText(P.x, P.y - 14, '+40% máu', '#8fe08a'); toast('Shipper: "Cơm sườn nóng của anh đây!"', 2.6); CLP.act = 'text'; CLP.actT = 1; }
  if (PH.doc > 0 && (PH.doc -= dt) <= 0) { P.hp = PLAYER_HP; floatText(P.x, P.y - 14, 'ĐẦY MÁU', '#8fe08a'); toast('Bác sĩ Hùng băng bó xong, máu đầy', 2.6); }
  const v = TAXI.v;
  if (v && TAXI.st === 'come') {
    if (!vehicles.includes(v) || v.dead || v.driver !== 'ai') { TAXI.v = null; TAXI.st = ''; toast('Taxi bị hỏng hoặc bị cướp · gọi xe khác nhé', 2.6); }
    else {
      const d = dist(v.x, v.y, P.x, P.y); TAXI.t -= dt; v.ai.T.x = P.x; v.ai.T.y = P.y; if (d > 130) v.ai.arrived = false;
      if (d < 110 && !TAXI.here) { TAXI.here = true; v.hornOn = false; toast('Taxi tới rồi · lại gần rồi ' + (IN.touch ? 'chạm nút XE' : 'bấm F'), 3); }
      // the way in is blocked: it comes as near as a road does
      if (TAXI.t <= 0 && d > 140 && !inView(v.x, v.y, 40)) { if (!phRoadCar(v)) { toast('Taxi không vào được đây, tài xế huỷ cuốc', 3); taxiEnd(); } else { v.ai = taxiAi(P.x, P.y, 70); TAXI.t = 25; } }
      if (d > 2600) { toast('Anh đi xa quá, taxi huỷ cuốc', 2.4); taxiEnd(); }
    }
  }
  if (!v) TAXI.here = false;
  tinTick(dt);
  if ((PH.t -= dt) > 0 || G.state !== 'play' || !P.active || ZG.on) return; PH.t = 2;
  if (PH.el === null) PH.el = document.getElementById('phBtn');
  const un = PH.un + TIN.un; if (PH.el && PH.shown !== un) { PH.shown = un; PH.el.classList.toggle('new', un > 0); PH.el.setAttribute('data-n', un || ''); }
  if (G.t > 40 && G.mission === null) phAdd('Chú Sáu', 'Máy mới hả con? Danh bạ chú lưu sẵn rồi: gọi băng, taxi, cứu hộ, cơm, cả luật sư. Cần gì cứ bấm.', 'hi');
  if (PH.sd === null) PH.sd = STORY.done;
  if (STORY.done > PH.sd) { PH.sd = STORY.done; const m = PH_STORY[PH.sd]; if (m) phAdd(m[0], m[1], 'nv' + PH.sd); }
  if (BOAT.rides > 0 || BOAT.got.length) phAdd('Ngư dân Tám', 'Quanh đảo có 9 hòn đảo nhỏ, hòn nào cũng có rương kho báu người xưa giấu. Mở bản đồ, tìm dấu ? màu vàng ngoài biển.', 'ruong');
  if (BOAT.got.length >= 9) phAdd('Ngư dân Tám', 'Đủ 9 rương rồi hả? Tui đi biển cả đời mà chưa ai làm được. Phục chú em!', 'ruong9');
}
/* ---------- the screen ---------- */
const PH_BOOK = [
  ['sau', '🧓', 'Chú Sáu', () => 'Hỏi việc trong cốt truyện'], ['bang', '🧢', 'Đàn em trong băng', () => myGang() ? 'Gọi băng ' + myGang().name + ' tới giúp · ' + fmtMoney(rankCost(PHONE_COST)) : 'Phải vào băng trước đã'],
  ['xe', '🛻', 'Cứu hộ xe', () => 'Kéo xe của anh tới gần đây · ' + fmtMoney(PH_COST.xe)], ['com', '🍱', 'Cơm giao tận nơi', () => 'Hồi 40% máu · ' + fmtMoney(PH_COST.com)],
  ['pv', '🕵️', 'Tư Kính, dân buôn tin', () => heiPhone()], ['bs', '🩺', 'Bác sĩ Hùng', () => 'Tới băng bó, đầy máu · ' + fmtMoney(PH_COST.bs)], ['luat', '⚖️', 'Luật sư Hà', () => G.stars ? 'Xoá ' + G.stars + ' sao truy nã · ' + fmtMoney(PH_COST.luat * G.stars) : 'Xoá sao truy nã (đến 3 sao)'],
];
function phRow(L, icon, name, sub, fn, cls) {
  const b = document.createElement('button'); b.className = 'phRow' + (cls ? ' ' + cls : ''); const i = document.createElement('i'); i.textContent = icon; const d = document.createElement('span'), n = document.createElement('b'), s = document.createElement('em'); n.textContent = name; s.textContent = sub; d.append(n, s); b.append(i, d);
  if (fn) b.addEventListener('click', () => { sfxClick(); fn(); }); else b.disabled = true; L.appendChild(b); return b;
}
function phRender() {
  const L = document.getElementById('phList'), m = Math.floor(G.clock) % 1440; document.getElementById('phClock').textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); L.innerHTML = ''; L.scrollTop = 0;
  for (const b of document.querySelectorAll('#phTabs button')) { const on = b.dataset.t === PH.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
  document.querySelector('#phTabs [data-t="tn"]').textContent = 'TIN NHẮN' + (PH.un ? ' (' + PH.un + ')' : '');
  document.querySelector('#phTabs [data-t="tt"]').textContent = 'BẢNG TIN' + (TIN.un ? ' (' + TIN.un + ')' : '');
  if (PH.tab === 'tt') tinRender(L);   // 6zz2b-bangtin.js
  else if (PH.tab === 'db') {
    for (const [k, ic, n, s] of PH_BOOK) phRow(L, ic, n, s(), () => phCall(k));
    phRow(L,'🏘','Nhịp sống','Tin đường phố và người quen',()=>{PH.tab='city';phRender();});
  } else if (PH.tab === 'city') worldBook(L);
  else if (PH.tab === 'taxi') { if (TAXI.v) phRow(L, '🚕', 'Taxi đang chạy tới ' + TAXI.D.n, TAXI.st === 'come' ? 'Bấm để huỷ cuốc' : 'Anh đang ngồi trên xe', TAXI.st === 'come' ? () => { taxiEnd(); phRender(); } : null); else for (const D of taxiPlaces().sort((a, b) => a.d - b.d).slice(0, 12)) phRow(L, '📍', D.n, (D.d * 0.0001).toFixed(1).replace('.', ',') + ' km · ' + fmtMoney(taxiFare(D.d)), () => taxiCall(D)); }
  else if (PH.tab === 'bi') { ghoBook(L, phRow); tvnBook(L, phRow); }   // 6zzp-chuyenma.js
  else {
    if (!PH.msg.length) { const p = document.createElement('p'); p.className = 'phNo'; p.textContent = 'Chưa có tin nhắn nào.'; L.appendChild(p); }
    for (const q of PH.msg) { const d = document.createElement('div'); d.className = 'phMsg' + (q.n ? ' new' : ''); const b = document.createElement('b'), s = document.createElement('em'), t = document.createElement('p'); b.textContent = q.w; s.textContent = String(Math.floor(q.h / 60)).padStart(2, '0') + ':' + String(q.h % 60).padStart(2, '0'); t.textContent = q.t; d.append(b, s, t); L.appendChild(d); q.n = 0; }
    PH.un = 0;
  }
}
function openPhone() { if (G.state !== 'pause') return; phRender(); showScreen('pause', false); showScreen('phScreen', true); }
function closePhone(all) { showScreen('phScreen', false); if (all || PH.quick) { PH.quick = false; closePause(); } else if (G.state === 'pause') showScreen('pause', true); }
function phQuick() { if (G.state !== 'play' || G.over || !P.active || ZG.on) return; openPause(); PH.quick = true; if (PH.un) PH.tab = 'tn'; else if (TIN.un) PH.tab = 'tt'; openPhone(); }
document.getElementById('phBtn').addEventListener('click', () => { sfxClick(); phQuick(); });
document.getElementById('pMobile').addEventListener('click', () => { sfxClick(); PH.quick = false; openPhone(); });
document.getElementById('phBack').addEventListener('click', () => { sfxClick(); closePhone(); });
for (const b of document.querySelectorAll('#phTabs button')) b.addEventListener('click', () => { sfxClick(); PH.tab = b.dataset.t; phRender(); });
const phSaveData = () => ({ m: PH.msg.slice(0, 25), s: Object.keys(PH.seen) });
function phRestore(s) {
  PH.msg = s && Array.isArray(s.m) ? s.m.filter(q => q && typeof q.w === 'string' && typeof q.t === 'string').slice(0, PH_MAX).map(q => ({ w: q.w.slice(0, 40), t: q.t.slice(0, 300), h: +q.h || 0, n: q.n ? 1 : 0 })) : [];
  PH.seen = {}; if (s && Array.isArray(s.s)) for (const k of s.s.slice(0, 99)) PH.seen[String(k)] = 1; PH.un = PH.msg.filter(m => m.n).length; PH.sd = null; PH.food = PH.doc = 0; TAXI.v = null; TAXI.st = '';
}
