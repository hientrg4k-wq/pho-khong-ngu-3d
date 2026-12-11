/* =====================================================================
   NÚI XÁC SỐNG and the Zombie King; the horde that comes for the city.
   - The nest (NEST in 1b-land.js): a bowl in the western range beyond the
     army base. Close by, zombies crawl out of its cave day and night
     (z.nest: never burnt by daylight) and the Zombie King (ZK.king: three
     times a man's size, thousands of hit points, roars up more zombies,
     stomps everything round it) waits there. Killing it pays KING_PRIZE; it
     is back after KING_BACK seconds.
   - ZOMBIE TẤN CÔNG THÀNH PHỐ (HORDE): from the pause menu (or now and then
     late at night): hordeTotal() zombies come for the city, up to hordeCap()
     at once round the player (z.horde). Everyone is on the same side tonight:
     gangs drop any grudge and fight zombies (and send cars of men:
     hordeGangs), the police and the army drive in and unload squads that
     stay by the player (hordeTroops, soldiers with hordeDef). Once most of
     the horde is out the Zombie King turns up; killing it saves the city
     (HORDE_PRIZE) and the rest of the horde falls.
   ===================================================================== */
const KING = { e: null, backT: 0 };
const KING_PRIZE = 150000, KING_BACK = 600, HORDE_PRIZE = 300000;
const NEST_N = () => LOWEND ? 10 : 18;
const hordeTotal = () => LOWEND ? 260 : 480;
const hordeCap = () => LOWEND ? 40 : 75;
const HORDE = { on: false, phase: '', t: 0, total: 0, spawned: 0, kills: 0, pk: 0, spawnT: 0, troopT: 0, gangT: 0, warnT: 0, endT: 0, troops: 0, cars: [], king: null, alive: 0, autoT: 900, spawnN: 0 };
const KING_LOOK = () => ({ shirt: '#3a1210', pants: '#1c1614', skin: '#5f7f4a', hair: '#151510' });

/* ---------- the Zombie King ---------- */
function spawnKing(x, y) {
  const z = spawnZombie(x, y, 'king');
  z.look = KING_LOOK(); z.king = true; z.roarT = rr(4, 7); z.stompT = 2; z.zv = 3;
  KING.e = z;
  return z;
}
// roars (calling up zombies round it, knocking people back) and stomps when close; from zombieUpdate
function kingThink(z, dt) {
  z.roarT -= dt; z.stompT -= dt;
  const dc = dist(z.x, z.y, cam.x, cam.y);
  if (z.roarT <= 0) {
    z.roarT = rr(9, 13);
    sfxGroan(z.x, z.y, true); sfxGroan(z.x + 5, z.y, true);
    if (dc < 500) camShake(dc < 200 ? 6 : 3);
    let alive = 0; for (const o of zombies) if (o.state !== 'dead') alive++;
    const n = alive < (z.horde ? hordeCap() + 12 : NEST_N() + 8) ? 4 : 0;
    for (let k = 0; k < n; k++) {
      const s = freeSpotNear(z.x, z.y, 30, 80, false); if (!s) continue;
      const m = spawnZombie(s.x, s.y, Math.random() < 0.5 ? 'runner' : 'walker');
      m.horde = z.horde; m.nest = z.nest; m.roam = z.roam; m.state = 'stun'; m.stunT = 0.6;
      if (z.horde) { HORDE.spawned++; HORDE.total++; }
    }
    shockwave(z.x, z.y, 110, 18, z);
    if (dc < 700) toast('Zombie chúa gầm lên, gọi thêm zombie!', 2.4);
  }
  const t = z.tgt;
  if (t && z.stompT <= 0) {
    const tx = t === P && P.car ? P.car.x : t.x, ty = t === P && P.car ? P.car.y : t.y;
    if (dist(z.x, z.y, tx, ty) < ZK.king.r + 30) {
      z.stompT = rr(3.5, 5);
      shockwave(z.x, z.y, 80, 38, z);
      for (let k = 0; k < 10; k++) addPart('puff', z.x + rr(-10, 10), z.y + rr(-10, 10), rr(-90, 90), rr(-90, 90), rr(0.5, 0.9), rr(5, 9), { c: '#8a7f6a' });
      sfxThud(z.x, z.y); if (dc < 400) camShake(5);
    }
  }
}
// everyone within r of (x, y) is hurt and thrown back (the player, teammates, soldiers, gangs, police, people)
function shockwave(x, y, r, dmg, from) {
  const push = (o, k) => { const d = dist(x, y, o.x, o.y) || 1; return [(o.x - x) / d, (o.y - y) / d, 1 - d / r * k]; };
  if (P.active && !G.over && dist(x, y, P.x, P.y) < r) {
    if (P.car) { damageVehicle(P.car, dmg * 0.8, null); const [dx, dy] = push(P.car, 0); P.car.vx += dx * 120; P.car.vy += dy * 120; }
    else if (!(P.z > 8)) { const [dx, dy] = push(P, 0); hurtPlayer(dmg * 0.7, Math.atan2(y - P.y, x - P.x)); P.vx += dx * 160; P.vy += dy * 160; }
  }
  for (const e of mates.concat(soldiers, gangers, raiders)) {
    if (e.state === 'down' || e.inCar || dist(x, y, e.x, e.y) > r) continue;
    const [dx, dy] = push(e, 0); hurtAlly(e, dmg * 1.5, dx, dy);
  }
  for (const p of peds) { if (p.state === 'down' || dist(x, y, p.x, p.y) > r) continue; const [dx, dy] = push(p, 0); knockPed(p, null, dx, dy, 60); }
}
function kingDown(z, byPlayer) {
  if (KING.e === z) KING.e = null;
  if (z.horde && HORDE.on) { hordeWin(); return; }
  KING.backT = KING_BACK;
  const near = dist(z.x, z.y, P.x, P.y) < 900;
  if (byPlayer || near) G.money += KING_PRIZE;
  bigMsg('HẠ GỤC ZOMBIE CHÚA', (byPlayer || near ? 'Thưởng ' + fmtMoney(KING_PRIZE) + ' · ' : '') + 'nó sẽ trở lại Núi Xác Sống sau 10 phút', 'good', 4);
  sfxSuccess();
}

/* ---------- the nest ---------- */
function nestUpdate(dt) {
  if (KING.backT > 0) KING.backT -= dt;
  const dc = dist(cam.x, cam.y, NEST.x, NEST.y);
  // the fire bowls burn when anyone is near enough to see them
  if (dc < 1300) for (const f of NEST_FIRES) if (Math.random() < dt * 14) addPart('fire', f.x + rr(-3, 3), f.y + rr(-3, 3), rr(-6, 6), rr(-6, 6), rr(0.35, 0.7), rr(3, 5.5));
  const active = dc < 1500 && !HORDE.on && !ZG.on && P.active && G.state === 'play';
  // far from the nest (or the city under attack): its zombies wander back in, out of sight
  for (const z of zombies) if (z.nest && !z.horde && z.state !== 'dead' && (!active || dist(z.x, z.y, NEST.x, NEST.y) > 1300) && !inView(z.x, z.y, 40)) z.remove = true;
  if (KING.e && KING.e.remove) KING.e = null;
  if (!active) return;
  NEST.spawnT = (NEST.spawnT || 0) - dt;
  if (NEST.spawnT > 0) return;
  NEST.spawnT = 1.6;
  const C = NEST.cave;
  if (!KING.e && KING.backT <= 0) { const z = spawnKing(C.x, C.y - 34); z.nest = true; z.roam = true; z.a = -Math.PI / 2; return; }
  let n = 0; for (const z of zombies) if (z.nest && z.state !== 'dead') n++;
  if (n >= NEST_N()) return;
  // crawling out of the cave
  const kind = Math.random() < 0.25 ? 'runner' : Math.random() < 0.08 ? 'tank' : 'walker';
  const z = spawnZombie(C.x + rr(-14, 14), C.y - rr(8, 20), kind);
  z.nest = true; z.roam = true; z.a = -Math.PI / 2 + rr(-0.4, 0.4);
}
// a nest zombie with nobody to go for keeps to the bowl (zombieUpdate)
function nestWander(z, dt) {
  if (!z.nest || z.horde || inNest(z.x, z.y, -70)) return false;
  navigate(z, NEST.x + rr(-60, 60), NEST.y + rr(-60, 60), z.spd * 0.6, dt);
  return true;
}

/* ---------- ZOMBIE TẤN CÔNG THÀNH PHỐ ---------- */
function hordeCanStart() { return !HORDE.on && !ZG.on && P.active && !G.over && G.state === 'play'; }
function hordeStart() {
  if (!hordeCanStart()) return false;
  if (G.mission) endMission(false, '', 0, true);
  if (BRAWL.on) endBrawl(false);
  if (P.jack) P.jack = null;
  Object.assign(HORDE, { on: true, phase: 'warn', t: 0, total: hordeTotal(), spawned: 0, kills: 0, pk: 0, spawnT: 0, troopT: 4, gangT: 10, warnT: 6, endT: 0, troops: 0, cars: [], king: null, alive: 0 });
  setStars(0); clearCops();
  for (const c of GANG.crews) { c.hate = 0; c.clash = null; c.war = null; }
  // the nest's own zombies and king stay at home
  for (const z of zombies) if (z.nest && z.state !== 'dead' && !inView(z.x, z.y, 40)) z.remove = true;
  P.ammo.pistol = Math.max(P.ammo.pistol || 0, 60); if (!isGun(P.weapon)) equipBest();
  bigMsg('ZOMBIE TẤN CÔNG THÀNH PHỐ!', 'Bầy zombie khổng lồ từ Núi Xác Sống đang tràn về. Công an, quân đội và các băng đảng cùng chống trả!', 'zom', 5);
  sfxWanted(); sfxWave();
  updateHordeLabel();
  return true;
}
function hordeEnd(kind) {
  if (!HORDE.on) return;
  HORDE.on = false; HORDE.phase = '';
  for (const z of zombies) if (z.horde && z.state !== 'dead') { if (inView(z.x, z.y, 40)) { z.state = 'dead'; z.deadT = 0; } else z.remove = true; }
  if (KING.e && KING.e.horde) KING.e = null;
  HORDE.king = null;
  for (const e of soldiers) if (e.hordeDef) { e.hordeDef = false; e.escort = false; e.kind = 'leaver'; e.state = 'leave'; e.thinkT = 0; }
  for (const v of HORDE.cars) { v.troop = 0; v.driver = null; v.ai = null; v.role = 'parked'; v.keep = false; }
  HORDE.cars.length = 0;
  if (kind === 'quit') toast('Đã dừng sự kiện zombie tấn công · hạ ' + HORDE.kills + ' zombie', 3.5);
  updateHordeLabel();
}
function hordeWin() {
  if (HORDE.phase === 'win') return;
  HORDE.phase = 'win'; HORDE.endT = 4.5;
  G.money += HORDE_PRIZE;
  bigMsg('THÀNH PHỐ ĐƯỢC GIẢI CỨU!', 'Zombie chúa đã gục · thưởng ' + fmtMoney(HORDE_PRIZE) + ' · cả thành phố hạ ' + HORDE.kills + ' zombie', 'good', 5);
  sfxSuccess();
  for (const z of zombies) if (z.horde && z.state !== 'dead') z.dieT = rr(0.2, 3.5);
  const s = soldiers.find(e => e.hordeDef && e.state !== 'down'); if (s) say(s, 'Thắng rồi! Thành phố an toàn!', true);
}
// a horde zombie down (hurtZombie): counted for the city, and for the player
function hordeZombieDown(z, byPlayer) {
  if (z.king) { kingDown(z, byPlayer); return; }
  if (z.horde && HORDE.on) { HORDE.kills++; if (byPlayer) HORDE.pk++; }
}
// a group of 2–4 out of sight round the player, mostly from the side the nest is on
function hordeSpawnGroup() {
  const from = Math.atan2(NEST.y - P.y, NEST.x - P.x), city = zoneOf(P.x) === 0;
  let p = null;
  for (let tries = 0; tries < 16 && !p; tries++) {
    const q = city ? randomSidewalkPoint(420, 820, P.x, P.y, null) : freeSpotNear(P.x, P.y, 420, 820, true);
    if (!q || inBase(q.x, q.y, 40) || inView(q.x, q.y, 40) || solidAt(q.x, q.y)) continue;
    if (tries < 10 && Math.abs(wrapAng(Math.atan2(q.y - P.y, q.x - P.x) - from)) > 1.5 && Math.random() < 0.7) continue;
    p = q;
  }
  if (!p) return 0;
  let tanks = 0; for (const z of zombies) if (z.horde && z.kind === 'tank' && z.state !== 'dead') tanks++;
  const n = Math.min(2 + Math.floor(Math.random() * 3), HORDE.total - HORDE.spawned);
  for (let k = 0; k < n; k++) {
    const s = k ? freeSpotNear(p.x, p.y, 0, 30, false) || p : p;
    const r = Math.random(), kind = r < 0.05 && tanks < 4 ? 'tank' : r < 0.35 ? 'runner' : 'walker';
    if (kind === 'tank') tanks++;
    const z = spawnZombie(s.x, s.y, kind);
    z.horde = true; z.roam = false; z.born = G.t - 18; z.tgtT = 0;
    HORDE.spawned++;
  }
  return n;
}
// the King, out of sight on the nest's side
function spawnHordeKing() {
  const city = zoneOf(P.x) === 0, from = Math.atan2(NEST.y - P.y, NEST.x - P.x);
  let p = null;
  for (let tries = 0; tries < 30 && !p; tries++) {
    const q = city ? randomSidewalkPoint(450, 700, P.x, P.y, null) : freeSpotNear(P.x, P.y, 450, 700, true);
    if (!q || inView(q.x, q.y, 60) || solidAt(q.x, q.y) || circAt(q.x, q.y, 22)) continue;
    if (tries < 20 && Math.abs(wrapAng(Math.atan2(q.y - P.y, q.x - P.x) - from)) > 1.6) continue;
    p = q;
  }
  if (!p) return null;
  const z = spawnKing(p.x, p.y); z.horde = true; z.roam = false; z.born = G.t - 30;
  HORDE.king = z; HORDE.phase = 'king';
  bigMsg('ZOMBIE CHÚA XUẤT HIỆN!', 'Hạ nó để giải cứu thành phố · xem bản đồ (M)', 'zom', 4);
  sfxGroan(z.x, z.y, true);
  return z;
}
// the army (a truck of soldiers) and the police (a car of officers), in turn, drive up to the player
function hordeTroops() {
  const have = soldiers.filter(s => s.hordeDef && s.state !== 'down').length + HORDE.cars.reduce((a, v) => a + v.troop, 0);
  if (have >= (LOWEND ? 8 : 16)) return null;
  const army = HORDE.troops % 2 === 0;
  const s = roadSpot(P.x, P.y, 380, 700, 'sedan', true) || roadSpot(P.x, P.y, 380, 700, 'sedan', false); if (!s) return null;
  HORDE.troops++;
  const v = makeVehicle(army ? 'van' : 'police', s.x, s.y, s.a, { driver: 'ai', role: 'convoy', color: army ? '#4b5a32' : undefined });
  v.ai = { kind: 'goto', T: { x: P.x, y: P.y, near: 110 }, via: [], aggr: 0.9, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
  v.keep = true; v.siren = true; v.troop = army ? (LOWEND ? 4 : 6) : 3; v.army = army; v.callT = 0; v.hordeCar = true;
  HORDE.cars.push(v);
  toast(army ? 'Xe quân đội đang tới tiếp viện!' : 'Công an đang tới hỗ trợ!', 2.6);
  return v;
}
function hordeUnload(v) {
  for (let k = 0; k < v.troop; k++) {
    const s = freeSpotNear(v.x, v.y, 14, 50, false) || { x: v.x, y: v.y };
    const e = spawnSoldier(s.x, s.y, { escort: true, state: 'escort', hordeDef: true, weapon: pick(v.army ? ['rifle', 'rifle', 'smg', 'shotgun'] : ['pistol', 'smg', 'shotgun']), hp: 260, max: 260 });
    if (!v.army) { e.look = copLook(); e.cop = true; }
    e.a = Math.atan2(P.y - s.y, P.x - s.x);
    if (k === 0) say(e, v.army ? 'Quân đội tới rồi! Giữ vững phòng tuyến!' : 'Công an đây! Bảo vệ người dân!', true);
  }
  v.troop = 0; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; v.keep = false;
  const i = HORDE.cars.indexOf(v); if (i >= 0) HORDE.cars.splice(i, 1);
}
// a gang sends a car or two of its men to fight the zombies with everyone else
function hordeGangs() {
  const def = pick(GANG_DEFS), crew = callBackup(def, P.x, P.y, { chase: true });
  if (crew) toast('Băng ' + def.name + ' kéo quân tới đánh zombie!', 2.6);
  return crew;
}
function hordeUpdate(dt) {
  if (!HORDE.on) {
    // now and then, late at night, the horde comes by itself (not while something else is on)
    HORDE.autoT -= dt;
    if (HORDE.autoT <= 0) {
      HORDE.autoT = 300;
      if (NZ.enabled && G.clock >= 22 * 60 && Math.random() < 0.35 && !G.mission && !BRAWL.on && G.stars === 0 && zoneOf(P.x) === 0) hordeStart();
    }
    return;
  }
  HORDE.t += dt;
  zombieCrowdUpdate(dt);
  // tonight everyone is on the same side
  for (const c of GANG.crews) { c.hate = 0; c.clash = null; c.war = null; }
  if (G.stars > 0) setStars(0);
  if (HORDE.phase === 'warn') { HORDE.warnT -= dt; if (HORDE.warnT <= 0) { HORDE.phase = 'fight'; toast('Zombie tới rồi! Giữ chặt đường phố!', 3); sfxWave(); } }
  if (HORDE.phase === 'win') {
    HORDE.endT -= dt;
    for (const z of zombies) if (z.horde && z.state !== 'dead' && z.dieT !== undefined && (z.dieT -= dt) <= 0) { hurtZombie(z, 1e5, rr(-1, 1), rr(-1, 1), false); for (let k = 0; k < 3; k++) addPart('fire', z.x + rr(-4, 4), z.y + rr(-4, 4), rr(-10, 10), rr(-10, 10), rr(0.4, 0.8), rr(4, 7)); }
    if (HORDE.endT <= 0) hordeEnd('win');
    return;
  }
  let alive = 0;
  for (const z of zombies) {
    if (!z.horde || z.state === 'dead') continue;
    // left far behind the camera: back into the horde still to come
    if (!z.king && dist2(z.x, z.y, cam.x, cam.y) > 1500 * 1500 && !inView(z.x, z.y, 40)) { z.remove = true; HORDE.spawned--; continue; }
    alive++;
  }
  HORDE.alive = alive;
  if (HORDE.phase !== 'warn' && !G.over) {
    HORDE.spawnT -= dt;
    while (HORDE.spawnT <= 0 && alive < hordeCap() && HORDE.spawned < HORDE.total) {
      HORDE.spawnT += 0.12; const n = hordeSpawnGroup(); if (!n) break; alive += n;
    }
    if (HORDE.spawnT < 0) HORDE.spawnT = 0;
    if (!HORDE.king && HORDE.spawned >= HORDE.total * 0.7) spawnHordeKing();
  }
  // the King fallen far behind (the player drove off): out of sight, closer in again
  const K = HORDE.king;
  if (K && K.state !== 'dead' && dist(K.x, K.y, P.x, P.y) > 1100 && !inView(K.x, K.y, 60)) {
    const s = zoneOf(P.x) === 0 ? randomSidewalkPoint(450, 650, P.x, P.y, null) : freeSpotNear(P.x, P.y, 450, 650, true);
    if (s && !inView(s.x, s.y, 60)) { K.x = s.x; K.y = s.y; K.path = null; }
  }
  // help: the army and the police in turn, and the gangs
  HORDE.troopT -= dt; if (HORDE.troopT <= 0) { HORDE.troopT = rr(16, 24); hordeTroops(); }
  HORDE.gangT -= dt; if (HORDE.gangT <= 0) { HORDE.gangT = rr(24, 34); hordeGangs(); }
  for (const v of HORDE.cars.slice()) {
    if (v.dead || vehicles.indexOf(v) < 0) { const i = HORDE.cars.indexOf(v); if (i >= 0) HORDE.cars.splice(i, 1); continue; }
    v.callT += dt;
    if (v.ai) { const tg = P.car || P; v.ai.T.x = tg.x; v.ai.T.y = tg.y; v.ai.arrived = false; }
    const d = dist(v.x, v.y, P.x, P.y);
    if ((d < 170 && Math.abs(v.vf) < 45) || v.callT > 45) hordeUnload(v);
    // stuck far off out of sight: on to a road near the player
    else if (v.callT > 20 && d > 900 && !inView(v.x, v.y, 60)) { const s = roadSpot(P.x, P.y, 300, 520, 'sedan', true); if (s) { v.x = s.x; v.y = s.y; v.a = s.a; v.vx = v.vy = v.w = 0; v.ai.cpts = null; } }
  }
}
function hordeObjective() {
  if (!HORDE.on) return null;
  const left = Math.max(0, HORDE.total - HORDE.kills);
  if (HORDE.phase === 'warn') return ['<b>ZOMBIE ĐANG KÉO TỚI!</b> Chuẩn bị chiến đấu', 'CÔNG AN · QUÂN ĐỘI · BĂNG ĐẢNG CÙNG CHỐNG TRẢ'];
  if (HORDE.phase === 'win') return ['<b>THÀNH PHỐ ĐƯỢC GIẢI CỨU!</b>', 'ĐÃ HẠ ' + HORDE.kills + ' ZOMBIE'];
  const K = HORDE.king;
  if (K && K.state !== 'dead') return ['Hạ <b>ZOMBIE CHÚA</b> · máu <b>' + Math.ceil(K.hp / K.max * 100) + '%</b>', Math.round(dist(P.x, P.y, K.x, K.y) * 0.1) + ' M · ĐÃ HẠ ' + HORDE.kills + ' ZOMBIE (ANH ' + HORDE.pk + ')'];
  return ['Zombie tấn công thành phố · còn <b>' + left + '</b>', 'ĐÃ HẠ ' + HORDE.kills + ' (ANH ' + HORDE.pk + ') · ĐANG CÓ ' + HORDE.alive + ' QUANH ĐÂY'];
}
function updateHordeLabel() { const b = document.getElementById('pHorde'); if (b) b.textContent = HORDE.on ? 'DỪNG ZOMBIE TẤN CÔNG' : 'ZOMBIE TẤN CÔNG THÀNH PHỐ'; }

/* ---------- drawing: the King's name and health, the big bar on top, the map ---------- */
function drawHordeTags(c) {
  const K = KING.e;
  if (!K || K.state === 'dead') return;
  const near = dist(K.x, K.y, P.x, P.y) < 700;
  if (inView(K.x, K.y, 30)) {
    const p = project(K.x, 64, K.y, _pp);
    if (p && p.w < 2200) {
      tagPill('☠ ZOMBIE CHÚA', p.x, p.y - 14, '#ff4b5c', false);
      const w = 70; c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(p.x - w / 2, p.y - 2, w, 6); c.fillStyle = '#ff4b5c'; c.fillRect(p.x - w / 2, p.y - 2, w * clamp(K.hp / K.max, 0, 1), 6);
    }
  }
  if (near || K.horde) {
    const W = VW, bw = Math.min(360, W * 0.5), x = (W - bw) / 2, y = 90;
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - 3, y - 3, bw + 6, 14);
    c.fillStyle = '#ff4b5c'; c.fillRect(x, y, bw * clamp(K.hp / K.max, 0, 1), 8);
    c.font = '700 12px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
    c.fillText('ZOMBIE CHÚA', W / 2, y - 7); c.textAlign = 'left';
  }
}
function drawHordeMap(c, X, Y, u) {
  // the nest: a red ring; the King: a big red dot
  c.strokeStyle = 'rgba(255,75,92,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(X(NEST.x), Y(NEST.y), Math.max(5, NEST.r * u), 0, TAU); c.stroke();
  const K = KING.e;
  if (K && K.state !== 'dead') { c.fillStyle = '#ff4b5c'; c.beginPath(); c.arc(X(K.x), Y(K.y), 7, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
}
