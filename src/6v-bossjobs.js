/* =========================================================================================
   6v-bossjobs.js · Băng đảng phần bốn: VIỆC TỪ ĐẠI CA
   A member of a gang opens the HQ (G at the HQ) and takes the boss's job (#hqJob). The jobs come
   round in turn (BOSSJOB_KINDS, G.bossJobN): chở hàng (drive the gang's van of goods across town,
   a rival gang comes after it), đánh úp (take down a rival crew standing on a corner), hộ tống (the
   boss's car drives across town, keep the rival cars sent at it off), thu bảo kê (collect from 3 shops,
   a rival crew holds one of them, bring the money back to the HQ). A job is a G.mission with id 'boss'
   (startMission/missionUpdate/missionTarget in 2-game.js know it), so the GPS, the objective line and
   endMission work as for the other jobs. Done: money and uy tín (G.rep, saved with the gang in
   hqSaveData; the ranks in the gang come from it).
   ========================================================================================= */

/* ---------- việc từ đại ca ---------- */
const BOSSJOB_KINDS = ['cho', 'up', 'ho', 'thu'];
const BOSSJOB = {
  cho: { name: 'CHỞ HÀNG', pay: 120000, rep: 10, time: 200, text: 'Lái xe hàng của băng tới chỗ khách. Băng khác đánh hơi được sẽ cho xe đuổi theo, đừng để xe hàng nổ.' },
  up: { name: 'ĐÁNH ÚP', pay: 150000, rep: 12, time: 240, text: 'Một nhóm của băng {r} đứng chơi ở góc phố. Tới đó hạ hết bọn chúng.' },
  ho: { name: 'HỘ TỐNG', pay: 140000, rep: 12, time: 260, text: 'Xe của anh em băng chở đồ quan trọng đi qua thành phố. Lên xe đi theo, băng {r} sẽ cho xe tới chặn, giữ cho xe tới nơi.' },
  thu: { name: 'THU BẢO KÊ', pay: 110000, rep: 10, time: 300, text: 'Đi thu tiền bảo kê ở 3 tiệm, đứng trước tiệm vài giây là có tiền. Một tiệm có người băng {r} đang giữ, phải đuổi chúng đi. Xong mang tiền về trụ sở.' },
};
const bossName = def => def.boss ? def.boss.name : 'Đại ca ' + def.name;
const bossJobNext = () => BOSSJOB_KINDS[(G.bossJobN || 0) % BOSSJOB_KINDS.length];
// a rival gang for the job: one of the three street gangs that is not the player's
const bossRival = () => pick(GANG_DEFS.filter(d => d !== myGang()));
// why the boss has no job right now ('' = there is one)
function bossJobWhy(H) {
  if (!hqMember(H)) return 'Chỉ người trong băng mới được giao việc';
  if (G.mission) return 'Anh đang làm việc khác';
  if (G.stars > 0) return 'Cắt đuôi công an trước rồi đại ca mới giao việc';
  if (BRAWL.on || ZG.on || HORDE.on) return 'Đang có sự kiện lớn, đại ca chưa giao việc';
  return '';
}
// a road crossing in town between r0 and r1 from (x, y), not on the mainland
// (a: only ahead of a car facing a, so it sets off forward and need not turn round)
function bossNode(x, y, r0, r1, a) {
  const c = nodes.filter(n => !n.land && !n.town && n.x > 0 && n.x < SPAN && n.y > 0 && n.y < SPAN && (d => d > r0 && d < r1)(dist(n.x, n.y, x, y))
    && (a === undefined || (n.x - x) * Math.cos(a) + (n.y - y) * Math.sin(a) > 0.5 * dist(n.x, n.y, x, y)));
  if (!c.length && a !== undefined) return bossNode(x, y, r0, r1);
  return c.length ? pick(c) : bossNodeAny(x, y, r0, r1);
}
// outside town (the Trẻ Trâu HQ is the bike lot in Gia Lâm): any road crossing in range, on every part of the map
function bossNodeAny(x, y, r0, r1) {
  const ok = n => n && !n.fly && !n.deo && !(n.ez > 1.5);
  for (const k of [1, 1.6, 2.4]) {
    const c = nodes.filter(n => ok(n) && (d => d > r0 / k && d < r1 * k)(dist(n.x, n.y, x, y)));
    if (c.length) return pick(c);
  }
  return null;
}
// a spot on a lane near the HQ: the town's lanes first (roadSpot), then the roads of every region (s2Spot)
const bossSpot = (x, y, kind) => roadSpot(x, y, 50, 700, kind, false) || s2Spot(x, y, kind, 500);
// a shop front for thu bảo kê: the town's pavements, or beside a road crossing elsewhere (off the roadway)
function bossShopSpot(H) {
  const s = randomSidewalkPoint(350, 1300, H.x, H.y, DEST_TYPES), d = dist(s.x, s.y, H.x, H.y);
  if (d >= 350 && d <= 1300) return s;
  const n = bossNodeAny(H.x, H.y, 350, 1300); if (!n) return s;
  const a = Math.random() * TAU, p = offRoadNear(n.x + Math.cos(a) * 60, n.y + Math.sin(a) * 60, 160, 10);
  return p || s;
}
function bossJobStart(H) {
  const why = bossJobWhy(H); if (why) { toast(why, 2.5); sfxFail(); return false; }
  const kind = bossJobNext(), J = BOSSJOB[kind], def = myGang(), rival = bossRival();
  const m = { id: 'boss', kind, c: null, stage: '', time: J.time, obj: '', sub: '', earned: 0, H, def, rival, J };
  const ok = ({ cho: bjChoStart, up: bjUpStart, ho: bjHoStart, thu: bjThuStart })[kind](m);
  if (!ok) { toast('Đại ca: "Hôm nay chưa có việc, lát quay lại"', 2.5); return false; }
  G.mission = m; G.bossJobN = (G.bossJobN || 0) + 1;
  closeHQ();
  bigMsg(J.name, bossName(def) + ': "' + J.text.replace('{r}', rival.name) + '"', 'good', 4.5);
  sfxStart();
  return true;
}
// a job done: money through endMission, and uy tín
const bossPay = J => Math.round(J.pay * rankPayK() / 1000) * 1000;   // a high rank gets more (6w-ranks.js)
function bossJobWin(m, text) {
  G.bossJobsDone = (G.bossJobsDone || 0) + 1;
  endMission(true, text + ' · +' + m.J.rep + ' uy tín', bossPay(m.J));
  repGain(m.J.rep);   // a new rank is announced over the job's message
}
function bossJobUpdate(m, dt) {
  m.time -= dt;
  if (myGang() !== m.def) return endMission(false, 'Anh đã rời băng, việc bỏ dở');
  ({ cho: bjChoUpdate, up: bjUpUpdate, ho: bjHoUpdate, thu: bjThuUpdate })[m.kind](m, dt);
}
function bossJobTarget(m) {
  switch (m.kind) {
    case 'cho': return m.stage === 'car' ? (vehicles.includes(m.car) ? m.car : null) : m.dest;
    case 'up': return m.crew ? { x: m.crew.mx || m.crew.x, y: m.crew.my || m.crew.y } : null;
    case 'ho': return m.stage === 'go' && vehicles.includes(m.vip) && dist(P.x, P.y, m.vip.x, m.vip.y) > 260 ? m.vip : m.stage === 'go' ? m.dest : m.vip;
    case 'thu': return m.stage === 'back' ? { x: m.H.x, y: m.H.y } : m.shops.find(s => !s.done) || null;
  }
  return null;
}
// a rival carload after the player (cho) or sent at the boss's car (ho)
function bossAmbush(m, x, y, o) {
  const c = callBackup(m.rival, x, y, Object.assign({ hostile: true, force: true }, o));
  if (c) { c.bossJob = true; m.amb.push(c); toast('Băng ' + m.rival.name + ' cho xe tới!', 2.6); }
  return c;
}

/* chở hàng: the van waits by the HQ; drive it to the buyer; a rival car comes after it on the way */
function bjChoStart(m) {
  const s = bossSpot(m.H.x, m.H.y, 'van'), dest = s && bossNode(s.x, s.y, 1500, 2700);
  if (!s || !dest) return false;
  const v = makeVehicle('van', s.x, s.y, s.a, { role: 'player', mission: true, color: m.def.shirt });
  v.keep = true; v.cargo = true; v.hp = v.maxHp = Math.max(v.maxHp, 260);
  Object.assign(m, { car: v, dest: { x: dest.x, y: dest.y }, d0: dist(s.x, s.y, dest.x, dest.y), amb: [], stage: 'car', ambN: 0 });
  m.obj = 'Lên <b>xe hàng</b> của băng';
  return true;
}
function bjChoUpdate(m, dt) {
  const v = m.car;
  if (!vehicles.includes(v) || v.dead) return endMission(false, 'Xe hàng nổ tung, mất sạch hàng');
  if (m.time <= 0) return endMission(false, 'Khách chờ lâu quá, bỏ đi rồi');
  const hp = Math.round(100 * v.hp / v.maxHp);
  if (m.stage === 'car') {
    m.sub = fmtTime(m.time);
    if (P.car === v) { m.stage = 'go'; m.obj = 'Chở hàng tới <b>chỗ khách</b>'; toast('Chở hàng tới chỗ khách, đi cẩn thận', 2.4); }
    return;
  }
  const d = dist(v.x, v.y, m.dest.x, m.dest.y);
  m.sub = 'XE HÀNG ' + hp + '% · ' + Math.round(d * 0.1) + ' M · ' + fmtTime(m.time);
  if (P.car !== v) { m.obj = 'Quay lại <b>xe hàng</b>'; } else m.obj = 'Chở hàng tới <b>chỗ khách</b>';
  // a rival car once a third of the way, another at two thirds
  const prog = 1 - d / m.d0;
  if ((m.ambN === 0 && prog > 0.3) || (m.ambN === 1 && prog > 0.65)) { m.ambN++; bossAmbush(m, v.x, v.y, { chase: true }); }
  if (P.car === v && d < 70 && Math.abs(v.vf || 0) < 40) { v.keep = false; bossJobWin(m, 'Giao hàng trót lọt cho băng ' + m.def.name); }
}

/* đánh úp: a rival crew stands on a corner across town; take them all down */
function bjUpStart(m) {
  const n = bossNode(P.x, P.y, 700, 1400); if (!n) return false;
  const s = gangSpot(n.x, n.y, 20, 70, false) || { x: n.x + 30, y: n.y + 30 };
  const c = spawnCrew(s.x, s.y, m.rival, 5);
  Object.assign(c, { called: true, moveT: 1e9, home: null, bossJob: true });
  m.crew = c; m.stage = 'go';
  m.obj = 'Tới chỗ <b>băng ' + m.rival.name + '</b>';
  return true;
}
function bjUpUpdate(m) {
  const c = m.crew;
  // the crew went (the player drove off and they were left far behind): the job is off
  // (all of them down: won, even when the crew has been cleared off the street in the same moment)
  if (!GANG.crews.includes(c) && !(c.members.length && c.members.every(e => e.state === 'down'))) return endMission(false, 'Băng ' + m.rival.name + ' đã rút đi');
  const left = c.members.filter(e => !gangBeaten(e)).length;
  if (!left) return bossJobWin(m, 'Đánh úp gọn băng ' + m.rival.name);
  if (m.time <= 0) return endMission(false, 'Băng ' + m.rival.name + ' đã rút đi');
  const d = dist(P.x, P.y, c.mx || c.x, c.my || c.y);
  if (m.stage === 'go' && d < 300) { m.stage = 'fight'; gangProvoke(c); toast('Đánh úp!', 1.6); }
  m.obj = m.stage === 'go' ? 'Tới chỗ <b>băng ' + m.rival.name + '</b>' : 'Hạ hết <b>băng ' + m.rival.name + '</b>';
  m.sub = 'CÒN ' + left + ' TÊN · ' + (m.stage === 'go' ? Math.round(d * 0.1) + ' M · ' : '') + fmtTime(m.time);
}

// does the way from the parked spot s to the goal start off ahead of the car? (else it would shunt back and forth to turn round)
function bjAhead(s, dest) {
  const hx = Math.cos(s.a), hy = Math.sin(s.a), p = astar(nearestNodeClear(s.x, s.y), nearestNodeClear(dest.x, dest.y), undefined, CELL * 0.8, hx, hy);
  if (!p || !p.length) return false;
  const f = n => (nodes[n].x - s.x) * hx + (nodes[n].y - s.y) * hy;
  const k = f(p[0]) > 0 || p.length < 2 ? 0 : 1;      // (the first junction may lie behind: the car is past it)
  return f(p[k]) > 60 && (p.length < k + 2 || f(p[k + 1]) > f(p[k]) - 80);
}

/* hộ tống: the gang's car drives across town; rival cars are sent at it; keep up and keep it whole */
function bjHoStart(m) {
  let s = null, dest = null;
  for (let t = 0; t < 12; t++) { s = bossSpot(m.H.x, m.H.y, 'sedan'); dest = s && bossNode(s.x, s.y, 1600, 2700, s.a); if (dest && bjAhead(s, dest)) break; }
  if (!s || !dest) return false;
  // a parked car right at the spot would box the boss's car in: moved off
  for (let k = vehicles.length - 1; k >= 0; k--) { const o = vehicles[k]; if (o !== P.car && !o.keep && !o.mission && !(o.riders && o.riders.length) && o.driver !== 'player' && dist(o.x, o.y, s.x, s.y) < 80) removeVehicle(k); }
  const v = makeVehicle('sedan', s.x, s.y, s.a, { driver: 'ai', role: 'gangcar', mission: true, model: 'sedan_lux', color: '#15161b' });
  v.keep = true; v.vip = m.def; v.tuned = true; v.hp = v.maxHp = 520;
  v.ai = { kind: 'goto', T: { x: dest.x, y: dest.y, near: 70 }, via: [], aggr: 0.7, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0, waitT: 1e9, vmax: v.d.max * 0.5 };
  Object.assign(m, { vip: v, dest: { x: dest.x, y: dest.y }, d0: dist(s.x, s.y, dest.x, dest.y), amb: [], stage: 'wait', ambN: 0, farT: 0 });
  m.obj = 'Tới <b>xe anh em</b>, lên xe đi theo';
  return true;
}
function bjHoUpdate(m, dt) {
  const v = m.vip;
  if (!vehicles.includes(v) || v.dead) return endMission(false, 'Xe anh em bị phá, hàng mất');
  if (m.time <= 0) return endMission(false, 'Đi lâu quá, khách hủy rồi');
  const hp = Math.round(100 * v.hp / v.maxHp), dP = dist(P.x, P.y, v.x, v.y);
  if (m.stage === 'wait') {
    m.sub = 'XE ANH EM · ' + Math.round(dP * 0.1) + ' M · ' + fmtTime(m.time);
    // leaves once the player is close by in a vehicle (or close on foot for a while)
    m.waitT = dP < 220 ? (m.waitT || 0) + dt : 0;
    if (dP < 300 && (P.car || m.waitT > 6)) { m.stage = 'go'; v.ai.waitT = 0; m.obj = 'Đi theo, giữ <b>xe anh em</b> an toàn'; toast('Xe anh em xuất phát, bám theo!', 2.2); }
    return;
  }
  const d = dist(v.x, v.y, m.dest.x, m.dest.y);
  m.sub = 'XE ANH EM ' + hp + '% · CÒN ' + Math.round(d * 0.1) + ' M · ' + fmtTime(m.time);
  // the car keeps pace with the player: slows down when the player falls behind
  v.ai.vmax = v.d.max * (dP > 450 ? 0.22 : dP > 250 ? 0.4 : 0.55);
  m.farT = dP > 700 ? m.farT + dt : 0;
  if (m.farT > 15) return endMission(false, 'Anh bỏ xe anh em lại một mình');
  if (dP > 700) m.sub = 'BÁM THEO XE ANH EM · ' + Math.ceil(15 - m.farT) + ' GIÂY';
  const prog = 1 - d / m.d0;
  if ((m.ambN === 0 && prog > 0.25) || (m.ambN === 1 && prog > 0.6)) { m.ambN++; bossAmbush(m, v.x, v.y, { chase: false }); }
  // the rival cars drive at the boss's car (not the player), ram it and fire into it
  for (const c of m.amb) for (const r of TURF.cars) if (r.backup === c && r.riders.length && r.ai) {
    r.ai.T.x = v.x; r.ai.T.y = v.y; r.ai.arrived = false;
    if (dist(r.x, r.y, v.x, v.y) < 170 && Math.random() < dt * 2) damageVehicle(v, rr(4, 9), r);
  }
  if (d < 110 || v.ai.arrived) { v.keep = false; bossJobWin(m, 'Xe anh em tới nơi an toàn'); }
}

/* thu bảo kê: 3 shops on the pavement; stand by each a moment; a rival crew holds one; then back to the HQ */
const THU_T = 2.5;
function bjThuStart(m) {
  const shops = [];
  for (let k = 0; k < 40 && shops.length < 3; k++) {
    const s = bossShopSpot(m.H), d = dist(s.x, s.y, m.H.x, m.H.y);
    if (d < 350 || d > 1300 || onRoadway(s.x, s.y) || gangOnRoad(s.x, s.y) || solidAt(s.x, s.y)) continue;
    if (shops.some(o => dist(o.x, o.y, s.x, s.y) < 300)) continue;
    shops.push({ x: s.x, y: s.y, done: false, t: 0, guard: null });
  }
  if (shops.length < 3) return false;
  Object.assign(m, { shops, held: 1 + Math.floor(Math.random() * 2), stage: 'go', got: 0 });
  m.obj = 'Thu bảo kê <b>0/3</b> tiệm';
  return true;
}
function bjThuUpdate(m, dt) {
  if (m.time <= 0) return endMission(false, 'Hết giờ, đại ca không vui');
  if (m.stage === 'back') {
    const d = dist(P.x, P.y, m.H.x, m.H.y);
    m.sub = 'MANG TIỀN VỀ TRỤ SỞ · ' + Math.round(d * 0.1) + ' M · ' + fmtTime(m.time);
    if (d < (m.H.r || 60) + 20) bossJobWin(m, 'Nộp đủ tiền bảo kê 3 tiệm');
    return;
  }
  const s = m.shops.find(o => !o.done), i = m.shops.indexOf(s), d = dist(P.x, P.y, s.x, s.y);
  // the shop the rival gang holds: their crew turns up as the player comes close
  if (i === m.held && !s.guard && !s.cleared && d < 650) { const c = spawnCrew(s.x + 20, s.y, m.rival, 4); Object.assign(c, { called: true, moveT: 1e9, home: null, bossJob: true }); s.guard = c; }
  if (s.guard && !GANG.crews.includes(s.guard) && s.guard.members.length && s.guard.members.every(e => e.state === 'down')) s.cleared = true;
  if (s.guard && !GANG.crews.includes(s.guard)) s.guard = null;   // gone with the player far off: they turn up again
  const guards = s.guard ? s.guard.members.filter(e => !gangBeaten(e)).length : 0;
  if (guards) {
    m.obj = 'Đuổi <b>băng ' + m.rival.name + '</b> khỏi tiệm';
    m.sub = 'CÒN ' + guards + ' TÊN · ' + fmtTime(m.time);
    if (d < 300 && s.guard.hate <= 0) gangProvoke(s.guard);
    s.t = 0; return;
  }
  if (s.guard) s.cleared = true;   // beaten: they do not come back while the job runs
  m.obj = 'Thu bảo kê <b>' + m.got + '/3</b> tiệm';
  const near = d < 42 && (!P.car || Math.abs(P.car.vf || 0) < 30);
  s.t = near ? s.t + dt : 0;
  m.sub = near ? 'ĐANG THU TIỀN ' + Math.round(100 * s.t / THU_T) + '%' : Math.round(d * 0.1) + ' M · ' + fmtTime(m.time);
  if (s.t >= THU_T) {
    s.done = true; m.got++; sfxCash(); floatText(s.x, s.y - 14, 'Bảo kê ✓', '#ffd34d');
    toast(pick(['Chủ tiệm: Dạ, gửi anh, tháng này làm ăn hơi chậm...', 'Chủ tiệm: Có ngay, có ngay!', 'Chủ tiệm: Nhờ anh em trông giùm nha.']), 2.6);
    if (m.got >= 3) { m.stage = 'back'; m.obj = 'Mang tiền về <b>trụ sở</b>'; }
  }
}
// rings on the pavement at the shops still to collect from
function drawBossJob3() {
  const m = G.mission; if (!m || m.id !== 'boss' || m.kind !== 'thu' || m.stage === 'back') return;
  const c = rgb01('#ffd34d');
  for (const s of m.shops) if (!s.done && inView(s.x, s.y, 40)) { qPush(QB.decA, s.x, 0.8, s.y, 0, 64, 64, ...atCell(AT.ring), c[0], c[1], c[2], 0.85); qPush(QB.billA, s.x, 30 + Math.sin(G.t * 3) * 1.5, s.y, 7, ...atCell(AT.star), G.t * 0.6, 1, c[0], c[1], c[2], 0.9); }
}
// the boss's car on the minimap: a gold dot
function drawBossJobMini(blip) {
  const m = G.mission; if (!m || m.id !== 'boss') return;
  if (m.kind === 'ho' && m.vip) blip(m.vip.x, m.vip.y, '#ffd34d', 3.4, true);
  if (m.kind === 'thu') for (const s of m.shops) if (!s.done) blip(s.x, s.y, '#ffd34d', 2.6, false);
}
// the HQ screen button
function bossJobLabel(H) {
  const b = document.getElementById('hqJob'); if (!b) return;
  const member = hqMember(H) && !H.own; b.hidden = !member; if (!member) return;   // the player's own gang: the player is the boss
  const why = bossJobWhy(H), J = BOSSJOB[bossJobNext()];
  b.textContent = why ? 'VIỆC TỪ ĐẠI CA · ' + why.toUpperCase() : 'NHẬN VIỆC TỪ ĐẠI CA: ' + J.name + ' · ' + fmtMoney(bossPay(J)) + ' + ' + J.rep + ' UY TÍN';
  b.disabled = !!why;
}
document.getElementById('hqJob').addEventListener('click', () => { if (HQ.open) bossJobStart(HQ.open); });
