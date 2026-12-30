/* =====================================================================
   6zzx-modau.js: MỞ ĐẦU (người dùng chọn: "10 phút đầu có dẫn dắt, mở màn bằng một cảnh gay cấn").
   Game mới: cảnh quay, ba người đòi nợ của bà Tám (đấm, đỡ) → lên xe chạy trốn hai xe đen → công an
   chặn chúng lại → tiệm Chú Sáu, sáng hôm sau bắt đầu HÀNH TRÌNH (6zzy-hanhtrinh.js).
   Là một nhiệm vụ truyện số 0 (STORY_ZERO): dùng chung phụ đề, thanh tiến độ, dọn dẹp của 6y-story.js.
   Không thua được: máu, xe không xuống dưới mức sàn; bỏ được ở cửa sổ CỐT TRUYỆN. Bài test tắt bằng window.NO_MODAU.
   ===================================================================== */
const DAT_LOOK = { shirt: '#1b1b1f', pants: '#22242b', skin: '#c99466', hair: '#101010', hat: false, fem: false, rpn: 'manuel' };
const TAM_DEF = { name: 'bà Tám', shirt: '#1b1b1f', cap: '#8a1f2b', color: '#c2414f', hp: 70, spd: 112, sizes: [3], weap: ['fist'],
  look: () => ({ shirt: pick(['#1b1b1f', '#3a1016', '#26282e']), pants: '#22242b', skin: pick(['#c99466', '#d8ab82', '#b98255']), hair: '#101010', hat: false, fem: false }) };
const MD = { t: 0, el: null, at: 0, n: 0 };
const STORY_ZERO = { clock: null, name: 'HẠN CHÓT', line: 'Người của bà Tám tới đòi nợ', act: 'MỞ ĐẦU', text: 'Đêm bà Tám đòi nợ.', start: mdBegin, update: mdUpdate };
const storyDef = k => k ? STORY_NV[k - 1] : STORY_ZERO;
MP_STEPS[0] = [['danh', 'Đánh ba người đòi nợ'], ['xe', 'Lên chiếc xe cam'], ['chay', 'Chạy thoát hai xe đen'], ['tiem', 'Tới tiệm Chú Sáu']];
const mdOn = () => !!(G.mission && G.mission.id === 'story' && G.mission.nv === 0);

// from the title screen: a game never begun opens with the film
function mdBoot(fresh) {
  const had = !!loadSave(); startGame(fresh); if (G.state !== 'play' || window.NO_MODAU) return;
  if (!fresh && had && HT.md !== 1) return;   // (HT.md 1: left in the middle of the opening)
  let seen = false; try { seen = gameProgress.getItem('pkn-md') === '1'; } catch (e) { /* ignore */ }
  if (!seen) return mdStart();
  storyChoice('CHƠI TỪ ĐẦU', 'Anh đã xem cảnh mở đầu rồi.', ['Xem lại từ đầu', 'Bỏ qua, vào phố luôn'], i => { if (i) mdDone(true); else mdStart(); });
}
function mdStart(stage) {
  HT.md = 1; G.tut = 3; toastQ.length = 0; mdMoney(20000);
  if (STORY.clock === undefined) STORY.clock = null;
  G.clockLock = 18.75 * 60; STORY.leadAt = null; STORY.next = null; STORY.retry = null;
  const m = { id: 'story', nv: 0, c: null, stage: '', time: 0, obj: '', sub: '', earned: 0, tgt: null, from: stage };
  return storyBegin(m, false);
}
function mdMoney(n) { if (G.money === ECO.start) { G.money = G.dispMoney = n; if (SKL.money !== null) SKL.money = n; } }
function mdTitle(a, b, sec) {
  if (!MD.el) { MD.el = document.createElement('div'); MD.el.id = 'mdTitle'; MD.el.innerHTML = '<b></b><span></span>'; document.body.appendChild(MD.el); }
  MD.el.children[0].textContent = a; MD.el.children[1].textContent = b || ''; MD.el.hidden = false; MD.el.classList.remove('go'); void MD.el.offsetWidth; MD.el.classList.add('go'); MD.t = sec || 5;
}
// the player's car in the bay by the start (or one put there)
function mdCar() {
  let v = vehicles.find(q => q.type === 'hatch' && !q.driver && !q.dead && dist(q.x, q.y, START.x, START.y) < 90);
  if (!v) { v = makeVehicle('hatch', START.x, START.y - 51, Math.PI / 2, { color: '#e8a33a', role: 'player' }); }
  v.keep = true; v.owned = true; v.role = 'player'; return v;
}
function mdThugs(m, x, y, n, hp) {
  const c = s2Crew(spawnCrew(x, y, TAM_DEF, n)); c.moveT = 1e9; c.home = null; c.called = true; m.crew = c;
  for (const e of c.members) { e.weapon = 'fist'; e.hp = e.max = hp; e.hitK = 0.35; }
  const d = c.members[0]; d.name = 'Đạt Lùn'; d.look = Object.assign({}, DAT_LOOK); d.story = true; return c;
}
function mdBegin(m) {
  const v = mdCar(); Object.assign(m, { car: v, k: 0, d0: 0, stage: m.from || 'phim', near: 0, cars: [], hint: 0 });
  P.weapon = 'fist'; setStars(0);
  if (m.from) { m.stage = m.from; return true; }
  storyPlace(START.x + 30, START.y + 30, Math.PI * 0.3);
  for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, P.x, P.y) < 160) peds.splice(k, 1);
  const x = P.x, y = P.y;
  cutPlay([
    { e0: [x - 460, 300, y + 640], e1: [x - 180, 130, y + 300], t0: [x + 420, 10, y - 700], t1: [x + 40, 20, y - 160], d: 5.5, on: () => mdTitle('PHỐ KHÔNG NGỦ', '18 giờ 45, một bãi xe gần trung tâm', 5), say: () => storySay('Minh', 'Phố này không bao giờ ngủ. Tôi cũng vậy, vì nợ.', 3) },
    { e0: [x + 26, 15, y + 36], e1: [x + 12, 16, y + 24], t0: cutAt(x, y, 14.5), d: 5, say: () => storySay('Minh', 'Xưởng xe phá sản, tôi nợ bà Tám năm triệu. Đêm nay là hạn cuối.', 3.6) },
    { e0: [x - 34, 22, y - 34], e1: [x - 20, 18, y - 30], t0: cutAt(x + 26, y + 14, 12), d: 4,
      on: () => { if (!m.crew) mdThugs(m, x + 52, y + 30, 3, 110); for (const q of m.crew.members) { q.a = Math.atan2(y - q.y, x - q.x); q.post = { x: q.x, y: q.y, a: q.a }; } },
      say: () => { storySay('Đạt Lùn', 'Thằng Minh đây rồi! Tiền của bà Tám đâu?', 2.6); storySay('Minh', 'Anh nói bà cho tôi khất thêm một tuần.', 2.4); storySay('Đạt Lùn', 'Tuần cái đầu mày! Mày biết bố mày là ai không? Anh em, cho nó biết mặt!', 3.6); } },
  ], () => { if (G.mission !== m) return; m.stage = 'danh'; gangProvoke(m.crew); CAM.yaw = P.a = P.aimYaw = Math.atan2(m.crew.members[0].y - P.y, m.crew.members[0].x - P.x); CAM.pitch = 0.2; mdHelp(IN.touch ? 'Chạm nút ĐẤM để đấm · giữ nút ĐỠ để đỡ, đỡ đúng lúc thì phản đòn' : 'CHUỘT TRÁI để đấm · giữ CHUỘT PHẢI để đỡ, đỡ đúng lúc thì phản đòn'); });
  return true;
}
function mdHelp(t) { MD.help = t; MD.at = G.t; toast(t, 5); }
const mdLeft = m => m.crew ? m.crew.members.filter(e => !gangBeaten(e)).length : 0;
function mdUpdate(m, dt) {
  P.hp = Math.max(P.hp, PLAYER_HP * 0.45); if (G.stars) setStars(0);
  const v = m.car; if (m.stage === 'het') { m.tgt = m.ring = null; m.obj = m.sub = ''; return; }
  if (m.stage === 'phim') { m.obj = ''; if (!CUT.on && !m.crew) m.stage = 'danh'; return; }
  if (m.stage === 'danh') {
    if (!m.crew) { mdThugs(m, P.x + 40, P.y + 20, 3, 110); gangProvoke(m.crew); }
    m.crew.hate = Math.max(m.crew.hate, 30); const n = mdLeft(m), t = m.crew.members.filter(e => !gangBeaten(e)).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0];
    m.obj = 'Đánh gục <b>người đòi nợ</b>'; m.sub = 'CÒN ' + n + ' NGƯỜI'; m.tgt = null; m.who = t;
    // one at a time, as in the films: a new player always gets a blow in
    m.crew.members.forEach((e, k) => { if (gangBeaten(e)) return; if (e !== t) e.fireCD = Math.max(e.fireCD || 0, 0.7); else if (e.voH && G.t - e.voH < 1.5) e.fireCD = Math.max(e.fireCD || 0, 1.5 - (G.t - e.voH)); });
    if (G.t - MD.at > 14) mdHelp(MD.help || 'Đánh đi!');
    if (n && dist(P.x, P.y, START.x, START.y) < 520 && !(P.car && dist(P.x, P.y, START.x, START.y) > 260)) return;
    m.stage = 'xe'; storySay('Đạt Lùn', 'Gọi thêm người! Cho hai xe tới đây, đừng để nó thoát!', 2.8); storySay('Minh', 'Đông quá rồi. Phải chuồn thôi!', 2);
    mdHelp(IN.touch ? 'Lại gần chiếc xe cam rồi chạm NÚT XE' : 'Lại gần chiếc xe cam, nhấn F để lên xe');
    return;
  }
  if (!vehicles.includes(v) || v.dead) { const s = roadSpot(P.x, P.y, 20, 200, 'hatch', false); if (P.car && !P.car.dead) m.car = P.car; else if (s) { m.car = makeVehicle('hatch', s.x, s.y, s.a, { color: '#e8a33a', role: 'player' }); m.car.keep = m.car.owned = true; } return; }
  if (m.stage === 'xe') {
    if (P.car && !P.car.boat) m.car = P.car;
    m.obj = 'Lên <b>chiếc xe cam</b>'; m.tgt = v; m.sub = '';
    if (P.car && !P.board) {
      m.stage = 'chay'; mdChasers(m); mdHelp(IN.touch ? 'Giữ GA, bẻ lái theo mũi tên, giữ DRIFT để ôm cua' : 'W tới · A D bẻ lái · SPACE drift · SHIFT nitro · chạy theo mũi tên');
      storySay('Đạt Lùn', 'Đứng lại! Mày chạy đâu cho thoát!', 2.4);
    }
    return;
  }
  v.hp = Math.max(v.hp, v.maxHp * 0.35);
  const p = pPos(), W = STORY_SHOP(), d = dist(p.x, p.y, W.x, W.y);   // straight to the shop, any way there
  if (!P.car) { m.obj = 'Lên lại <b>xe</b>'; m.tgt = v; m.sub = ''; mdChase(m, p, dt); return; }
  if (P.car !== v) m.car = P.car;
  m.tgt = W; m.ring = { x: W.x, y: W.y, r: 70 };
  if (m.stage === 'chay') {
    G.clockLock = Math.min(20.6 * 60, G.clockLock + dt * 3.5);   // night falls on the way
    mdChase(m, p, dt);
    const g = m.cars.filter(q => vehicles.includes(q) && !q.dead).map(q => dist(q.x, q.y, p.x, p.y)).sort((a, b) => a - b)[0] || 999;
    m.obj = 'Chạy thoát <b>hai xe đen</b>'; m.sub = 'TIỆM CHÚ SÁU ' + Math.round(d / 10) + ' M · XE ĐEN CÁCH ' + Math.round(g / 10) + ' M';
    if (g < 70 && P.car.speed < 60) { m.near += dt; if (m.near > 4) { m.near = 0; hintFlash('CHẠY TIẾP ĐI, ĐỪNG DỪNG!'); hurtPlayer(12, m.cars[0]); } } else m.near = 0;
    m.d0 = Math.max(m.d0, d); const f = 1 - d / m.d0;   // how much of the way is behind
    if (m.k === 0 && f > 0.25) { m.k = 1; P.nitro = 1; storySay('Minh', 'Tụi nó bám dai như đỉa. Qua mấy ngã tư nữa là tới tiệm Chú Sáu.', 3); }
    if (m.k === 1 && f > 0.6) { m.k = 2; P.nitro = 1; mdPolice(m); m.stage = 'tiem'; }
    return;
  }
  m.obj = 'Dừng trước <b>tiệm Chú Sáu</b>'; m.sub = Math.round(d / 10) + ' M';
  if (d < 130 && P.car.speed < 90) mdShop(m);
}
// two black cars from the streets behind
function mdChasers(m) {
  for (let k = 0; k < 2; k++) {
    const s = roadSpot(P.x, P.y, 170 + k * 90, 420 + k * 120, 'sedan', true) || s2Spot(P.x, P.y, 'sedan', 420); if (!s) continue;
    const q = storyCar('sedan', s.x, s.y, s.a, { model: 'sedan_lux', color: '#121316' }); q.hp = q.maxHp = 9999; s2Ai(q, P.car, [], 300 + k * 25, 1 + k); q.ai.aggr = 1; m.cars.push(q);
  }
}
function mdChase(m, p, dt) {
  for (const q of m.cars) {
    if (!q.ai || q.ai.parked || !vehicles.includes(q)) continue; const d = dist(q.x, q.y, p.x, p.y);
    q.ai.T.x = p.x; q.ai.T.y = p.y; q.ai.vmax = d > 500 ? 430 : d > 220 ? 340 : 270;   // hard on the heels, never quite there
    q.farT = d > 900 ? (q.farT || 0) + dt : 0;
    if (q.farT > 2.5) { q.farT = 0; const s = roadSpot(p.x, p.y, 380, 640, 'sedan', true); if (s) { q.x = s.x; q.y = s.y; q.a = s.a; q.vx = q.vy = q.vf = 0; q.ai.cpts = null; q.ai.pathT = 0; } }
  }
}
function mdPolice(m) {
  for (const q of m.cars) if (q.ai) { q.ai.parked = true; }
  const q = m.cars.find(o => vehicles.includes(o)); if (q) { const pv = storyCar('police', q.x - Math.cos(q.a) * 60, q.y - Math.sin(q.a) * 60, q.a, {}); pv.siren = true; }
  storySay('Loa công an', 'Hai xe đen phía trước, tấp vào lề ngay!', 2.6); storySay('Minh', 'May quá, công an chặn tụi nó rồi.', 2.2);
}
function mdShop(m) {
  if (m.stage === 'het') return; m.stage = 'het'; const S = STORY_SHOP(), v = P.car; if (v) { v.vx = v.vy = v.vf = 0; exitCar(true); }
  const cars = [m.car, ...m.cars].filter(q => q && vehicles.includes(q)), pk = [];   // the cars out of the picture, the player's parked close by
  for (const q of cars) { if (dist(q.x, q.y, S.x, S.y) > 110 && q !== m.car) continue; const r = roadSpot(S.x, S.y, 110, 420, q.type, false); if (r && !pk.some(o => dist(o.x, o.y, r.x, r.y) < 60)) { q.x = r.x; q.y = r.y; q.a = r.a; q.vx = q.vy = q.vf = 0; pk.push(r); } }
  // both in front of the shop, face to face along the pavement; the camera on the street side
  const f = S.a, cx = S.x + Math.cos(f) * 14, cy = S.y + Math.sin(f) * 14, sx = -Math.sin(f), sy = Math.cos(f), A = { x: cx + sx * 9, y: cy + sy * 9 }, B = { x: cx - sx * 9, y: cy - sy * 9 };
  P.x = B.x; P.y = B.y; P.a = P.aimYaw = Math.atan2(A.y - B.y, A.x - B.x); P.vx = P.vy = 0; P.hp = PLAYER_HP; const w0 = P.weapon; P.weapon = 'fist';
  const e = [cx + Math.cos(f) * 44 + sx * 12, 17, cy + Math.sin(f) * 44 + sy * 12];
  const sau = storyActor('Chú Sáu', SAU_LOOK, A.x, A.y, { hp: 400, max: 400, inf: true, post: { x: A.x, y: A.y, a: P.a + Math.PI } }); sau.a = sau.post.a; sau.weapon = 'fist'; sau.inf = sau.noArm = true;
  cutPlay([
    { e0: e, e1: [e[0] * 0.78 + cx * 0.22, 16, e[2] * 0.78 + cy * 0.22], t0: cutAt(cx, cy, 13), d: 6, say: () => { storySay('Chú Sáu', 'Vào đây nhanh! Mày lại nợ nần ai nữa hả con?', 2.8); storySay('Minh', 'Năm triệu, chú ơi. Con hết đường rồi.', 2.6); storySay('Chú Sáu', 'Đường thì còn, chỉ sợ mày lười. Phố này ai chịu khó cũng có tiền.', 3.4); } },
    { e0: [cx + Math.cos(f) * 26 - sx * 24, 17, cy + Math.sin(f) * 26 - sy * 24], t0: cutAt(cx + sx * 3, cy + sy * 3, 13.4), d: 6.8, on: () => { for (const [q, k] of [[sau, 6], [P, -6]]) { q.x = cx + sx * k; q.y = cy + sy * k; } sau.post.x = sau.x; sau.post.y = sau.y; sau.act = 'give'; CLP.act = 'take'; CLP.actT = 7; sau.actAt = G.t + 3.7; CLP.actAt = G.t + 4.3; }, say: () => { storySay('Bà Tám (điện thoại)', 'Minh hả con. Trả dần từng đợt cũng được, nhưng quỵt thì đừng trách bà.', 3.6); storySay('Chú Sáu', 'Cầm năm chục nghìn này. Chú thuê sẵn cho mày phòng trọ gần đây, ngủ đi rồi mai đi làm.', 2.8); } },
    { e0: [S.x - 260, 190, S.y + 420], e1: [S.x + 120, 330, S.y + 720], t0: [S.x, 10, S.y - 200], t1: [S.x + 200, 20, S.y - 700], d: 4.5, on: () => { CLP.actT = CLP.actAt = 0; sau.act = null; G.clockLock = 6.6 * 60; mdTitle('CHẶNG 1 · ' + HT_CH[0].name, 'Sáng hôm sau. Món nợ: ' + fmtMoney(HT.debt), 4.5); } },
  ], () => { if (G.mission === m) { G.mission = null; STORY.live = null; storyClean(true); STORY.clock = undefined; P.weapon = w0; if (!troWake()) { const q = freeSpotNear(S.x, S.y, 70, 160, false); if (q) { P.x = q.x; P.y = q.y; } P.a = P.aimYaw = CAM.yaw = Math.atan2(S.y - P.y, S.x - P.x); } Object.assign(KT.m.dat, { s: 1, n: 1, how: 'dam' }); mdDone(false); } });
}
// the opening over (played or skipped): morning, some money, the journey begins
// the clock of the game follows the real one: move on to 6:36 as sleeping does
function mdMorning() {
  const now = Date.now(); let add = 0; while (add < 900000 && Math.abs(clockFromWall(now + HOMES.skip + add) - 396) > 3) add += 500;
  HOMES.skip += add; G.clock = clockFromWall(now + HOMES.skip);
}
function mdDone(skip) {
  try { gameProgress.setItem('pkn-md', '1'); } catch (e) { /* ignore */ }
  G.clockLock = null; mdMorning(); STORY.clock = undefined; G.tut = 3; HT.md = 2; HT.thug = 1; HT.c.modau = 1; MD.n++;
  if (skip) mdMoney(20000); G.money += 50000; if (SKL.money !== null) SKL.money += 50000;
  for (const v of vehicles) if (v.owned && v.type === 'hatch') v.mission = false;
  xpGain(60); sfxSuccess(); htEval(true); save();
  toast(IN.touch ? 'Ô HÀNH TRÌNH dưới bản đồ nhỏ luôn chỉ việc nên làm tiếp. Chạm vào để xem.' : 'Ô HÀNH TRÌNH ở góc phải luôn chỉ việc nên làm tiếp. Bấm H để xem.', 6);
}
function mdTick(dt) { if (MD.t > 0 && (MD.t -= dt) <= 0 && MD.el) MD.el.hidden = true; }

// A separate launch link for the two blocks at Bến 07. The ordinary title
// and the opening mission stay available at the original address.
function benMenu() {
  if (!BEN_DEMO) return;
  const play = $('playBtn');
  play.textContent = 'DẠO PHỐ LÚC CHIỀU';
  xeBenWarmup();
  for (const id of ['loadBtn','newBtn','xfBtn','zomBtn','pSave','pLoad','zBest']) $(id).hidden = true;
  if ($('benRain')) return;
  document.querySelector('#title .kicker').textContent = 'BẾN 07 · KHU PHỐ MẪU';
  document.querySelector('#title .tag').textContent = 'Lái xe ven kênh, ghé quán cà phê hoặc đối đầu ba người đòi nợ. Chơi thử ở đây không ghi vào bản lưu chính.';
  const buttons = document.createDocumentFragment();
  for (const [id, label, mode] of [['benRain','ĐÊM MƯA','rain'],['benFight','ĐÁNH Ở BÃI XE','fight']]) {
    const b = document.createElement('button');
    b.id = id; b.className = 'btn ghost'; b.textContent = label;
    b.addEventListener('click', () => benVisit(mode));
    buttons.appendChild(b);
  }
  const drive = document.createElement('button');
  drive.id = 'benDrive'; drive.className = 'btn'; drive.textContent = 'LÁI XE VEN KÊNH';
  drive.addEventListener('click', () => benVisit('drive'));
  play.classList.add('ghost');
  play.before(drive);
  play.after(buttons);
}
function benVisit(mode) {
  startGame(true);
  if (G.state !== 'play') return;
  // Discard an abandoned encounter before its deferred cleanup can restore
  // the old clock or trigger a retry during the next visit.
  storyClean(false);
  STORY.live=STORY.next=STORY.retry=STORY.ck=STORY.sub=null;
  STORY.subs.length=STORY.subT=0;
  MD.t=0;
  if (MD.el) MD.el.hidden=true;
  // Transient staff state and alarms must not survive a trip to the title.
  G.fightT = 0;
  HURT.dirs.length=HURT.splats.length=0;
  HURT.beatT=P.hurtT=flashT=cam.shake=0;
  EL.flash.style.opacity='0';
  for (const V of BEN_CREWS) {
    clDismiss(V); V.order = null; V.alarm = V.coolT = 0;
  }
  CL.t = 0;
  G.tut = 3;
  toastQ.length = toastT = 0; toastCur = ''; EL.toast.hidden = true;
  // Returning to the menu can leave a retired test car in the traffic pool.
  for (let i=vehicles.length-1;i>=0;i--) if (vehicles[i].benSedan) removeVehicle(i);
  const rain = mode === 'rain', driving = mode === 'drive';
  WEATHER.pick = WEATHER.kind = rain ? 'rain' : 'clear';
  const w = WX[WEATHER.kind];
  G.clock = G.clockLock = rain ? 19*60+35 : driving ? GAME_CONFIG.quay.hour : 17*60+35;
  G.rain = w.rain; G.wet = rain ? 0.88 : 0; G.cloud = w.cloud; G.fog = w.fog; G.wind = w.wind;
  G.flash = G.thunderT = 0;
  weaponRestore({ w:'fist', a:{ pistol:48, shotgun:16 }, armor:50 });
  CAM.mode = 0;
  if (driving) {
    // Westbound lane on the south bank. Leave the cycle lane free.
    storyPlace(GAME_CONFIG.quay.x,GAME_CONFIG.quay.y,Math.PI);
    // Retire loose traffic and a previously driven hatch in this lane.
    // The demo car is independent of the mission vehicle list.
    for (let i=vehicles.length-1;i>=0;i--) {
      const q=vehicles[i];
      if (dist(q.x,q.y,P.x,P.y)<70 && (!q.keep || q.owned) && !q.mission && !q.riders?.length) removeVehicle(i);
    }
    const v = makeVehicle('sedan',P.x,P.y,P.a,{model:'sedan_lux',role:'player',color:GAME_CONFIG.quay.color});
    v.keep = true;
    v.benSedan = true;
    v.owned = true;
    enterCar(v,false);
    // Begin at idle. Keep normal exhaust effects when actually driving.
    v.pops=null;
    benOrbitStart(v);
    return;
  }
  if (mode === 'fight') {
    // Reuse the opening encounter so it can continue into the chase.
    storyPlace(START.x+30, START.y+30, Math.atan2(20,40));
    mdStart('danh');
    G.clock = G.clockLock;
    mdHelp(IN.touch ? 'ĐẤM để tấn công · giữ ĐỠ · giữ ĐỔI để lấy súng' : 'Chuột trái để đấm · chuột phải để đỡ · giữ Tab để chọn súng');
    return;
  }
  storyPlace(2930,3681,0.025);
  const car = mdCar();
  car.color = '#e8a33a'; car.cols = vehColors(car);
  P.lastCar = car;
  toast(IN.touch ? 'Đến quầy và chạm ĐỘI để gọi món · chạm XE để lên xe' :
    'Đến quầy và nhấn G để gọi món · nhấn F cạnh xe để lái', 5);
}
