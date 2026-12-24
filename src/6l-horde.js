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
      m.horde = z.horde; m.nest = z.nest; if (z.dp) { m.dp = z.dp; m.heardT = 40; m.hx = DP.S.x; m.hy = DP.S.y; } m.roam = z.roam; m.state = 'stun'; m.stunT = 0.6;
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
    else if (!(P.z > 2)) { const [dx, dy] = push(P, 0); hurtPlayer(dmg * 0.7, Math.atan2(y - P.y, x - P.x)); P.vx += dx * 160; P.vy += dy * 160; }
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
  if (z.dp && DP.on) { dpKing(); return; }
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
  if (!active || NEST.sealT > 0) return;
  NEST.spawnT = (NEST.spawnT || 0) - dt;
  if (NEST.spawnT > 0) return;
  const C = NEST.cave, rush = BLAST.on && dist(P.x, P.y, C.x, C.y) < 500;
  NEST.spawnT = rush ? 0.9 : 1.6;
  if (!KING.e && KING.backT <= 0) { const z = spawnKing(C.x, C.y - 34); z.nest = true; z.roam = true; z.a = -Math.PI / 2; return; }
  let n = 0; for (const z of zombies) if (z.nest && z.state !== 'dead') n++;
  if (n >= NEST_N() + (rush ? 8 : 0)) return;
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
  P.board = P.alight = null;
  hordePickSide();
  Object.assign(HORDE, { on: true, phase: 'warn', t: 0, total: hordeTotal(), spawned: 0, kills: 0, pk: 0, spawnT: 0, troopT: 4, gangT: 10, warnT: 6, endT: 0, troops: 0, cars: [], king: null, alive: 0 });
  setStars(0); clearCops();
  for (const c of GANG.crews) { c.hate = 0; c.clash = null; c.war = null; }
  // the nest's own zombies and king stay at home
  for (const z of zombies) if (z.nest && z.state !== 'dead' && !inView(z.x, z.y, 40)) z.remove = true;
  P.ammo.pistol = Math.max(P.ammo.pistol || 0, 60); if (!isGun(P.weapon)) equipBest();
  bigMsg('ZOMBIE TẤN CÔNG THÀNH PHỐ!', 'Bầy zombie từ Núi Xác Sống tràn vào từ ' + HORDE.side.name.toUpperCase() + ' thành phố. Công an, quân đội và các băng đảng cùng chống trả!', 'zom', 5);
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
/* ---------- the horde comes in from one side of the city ----------
   (người dùng yêu cầu: zombie đi từ ngoài rìa thành phố vào theo một hướng duy nhất, không đột
   ngột xuất hiện quanh người chơi). HORDE.side: one edge of the city (HORDE_SIDES); the zombies
   come out on the roads at that edge, just outside the city, never where the camera sees them close
   by, and walk in (pickZombieTarget knows the player; navigate goes along the streets). */
const HORDE_SIDES = [
  { k: 'W', name: 'phía tây', dx: -1, dy: 0 }, { k: 'E', name: 'phía đông', dx: 1, dy: 0 },
  { k: 'N', name: 'phía bắc', dx: 0, dy: -1 }, { k: 'S', name: 'phía nam', dx: 0, dy: 1 },
];
// the road crossings on the city's rim on a side, and a spot a little outside each
function hordeEntries(S) {
  if (S.entries) return S.entries;
  const city = nodes.filter(n => !n.land && !n.town && !n.east && !n.xg && n.x >= -5 && n.x <= SPAN + 5 && n.y >= -5 && n.y <= SPAN + 5);
  const key = n => n.x * S.dx + n.y * S.dy, edge = Math.max(...city.map(key));
  S.entries = city.filter(n => key(n) >= edge - 5).map(n => {
    for (const out of [90, 60, 30, 0]) { const x = n.x + S.dx * out, y = n.y + S.dy * out; if (!solidAt(x, y)) return { x, y, n: n.id }; }
    return { x: n.x, y: n.y, n: n.id };
  });
  return S.entries;
}
function hordePickSide(k) {
  HORDE.side = HORDE_SIDES.find(S => S.k === k) || pick(HORDE_SIDES);
  // the middle of that edge, for the maps
  const E = hordeEntries(HORDE.side); let x = 0, y = 0; for (const e of E) { x += e.x; y += e.y; }
  HORDE.sx = x / E.length; HORDE.sy = y / E.length;
  return HORDE.side;
}
// an entry the player can't see come alive: out of view, or far from the camera
function hordeEntry(far) {
  const E = hordeEntries(HORDE.side), ok = E.filter(e => !inView(e.x, e.y, 60) || dist(e.x, e.y, cam.x, cam.y) > (far || 1100));
  return ok.length ? pick(ok) : null;
}
function hordeSpawnGroup() {
  const p = hordeEntry(); if (!p) return 0;
  let tanks = 0; for (const z of zombies) if (z.horde && z.kind === 'tank' && z.state !== 'dead') tanks++;
  const n = Math.min(2 + Math.floor(Math.random() * 3), HORDE.total - HORDE.spawned);
  for (let k = 0; k < n; k++) {
    const s = { x: p.x - HORDE.side.dx * k * 14 + rr(-12, 12) * Math.abs(HORDE.side.dy), y: p.y - HORDE.side.dy * k * 14 + rr(-12, 12) * Math.abs(HORDE.side.dx) };
    if (solidAt(s.x, s.y)) { s.x = p.x; s.y = p.y; }
    const r = Math.random(), kind = r < 0.05 && tanks < 4 ? 'tank' : r < 0.35 ? 'runner' : 'walker';
    if (kind === 'tank') tanks++;
    const z = spawnZombie(s.x, s.y, kind);
    z.horde = true; z.roam = false; z.born = G.t - 30; z.tgtT = 0; z.march = true; z.a = Math.atan2(-HORDE.side.dy, -HORDE.side.dx);
    z.chkT = 25; z.chkX = s.x; z.chkY = s.y; z.bx = s.x; z.by = s.y;
    HORDE.spawned++;
  }
  return n;
}
// the King comes in from the same side, out of sight
function spawnHordeKing() {
  const p = hordeEntry(900); if (!p) return null;
  const z = spawnKing(p.x, p.y); z.horde = true; z.roam = false; z.born = G.t - 30; z.march = true;
  HORDE.king = z; HORDE.phase = 'king';
  bigMsg('ZOMBIE CHÚA XUẤT HIỆN!', 'Nó đang đi vào từ ' + HORDE.side.name + ' thành phố · hạ nó để giải cứu thành phố · xem bản đồ (M)', 'zom', 4);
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
  const v = (army ? armyCar : (x, y, a, o) => makeVehicle('police', x, y, a, o))(s.x, s.y, s.a, { driver: 'ai', role: 'convoy' });
  v.ai = { kind: 'goto', T: { x: P.x, y: P.y, near: 110 }, via: [], aggr: 0.9, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
  v.keep = true; v.siren = true; v.troop = army ? (LOWEND ? 4 : 6) : 3; v.army = army; v.callT = 0; v.hordeCar = true;
  HORDE.cars.push(v);
  toast(army ? 'Xe quân đội đang tới tiếp viện!' : 'Công an đang tới hỗ trợ!', 2.6);
  return v;
}
function hordeUnload(v) {
  for (let k = 0; k < v.troop; k++) {
    const s = troopSpot(v, k);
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
    // stuck (hardly moved for 25 s) far off out of sight: back into the horde still to come
    if (!z.king && (z.chkT -= dt) <= 0) {
      if (dist2(z.x, z.y, z.chkX, z.chkY) < 60 * 60 && dist2(z.x, z.y, cam.x, cam.y) > 900 * 900 && !inView(z.x, z.y, 40)) { z.remove = true; HORDE.spawned--; continue; }
      z.chkT = 25; z.chkX = z.x; z.chkY = z.y;
    }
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
  // the King left very far behind (the player drove off): out of sight, on a street between the
  // player and the horde's side, so it still comes from there
  const K = HORDE.king;
  if (K && K.state !== 'dead' && dist(K.x, K.y, P.x, P.y) > 2400 && !inView(K.x, K.y, 60)) {
    const from = Math.atan2(HORDE.side.dy, HORDE.side.dx);
    for (let tries = 0; tries < 20; tries++) {
      const s = zoneOf(P.x) === 0 ? randomSidewalkPoint(900, 1200, P.x, P.y, null) : freeSpotNear(P.x, P.y, 900, 1200, true);
      if (s && !inView(s.x, s.y, 60) && Math.abs(wrapAng(Math.atan2(s.y - P.y, s.x - P.x) - from)) < 0.9) { K.x = s.x; K.y = s.y; K.path = null; break; }
    }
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
  if (HORDE.phase === 'warn') return ['<b>ZOMBIE ĐANG KÉO TỚI</b> từ ' + HORDE.side.name + ' · chuẩn bị chiến đấu', 'CÔNG AN · QUÂN ĐỘI · BĂNG ĐẢNG CÙNG CHỐNG TRẢ'];
  if (HORDE.phase === 'win') return ['<b>THÀNH PHỐ ĐƯỢC GIẢI CỨU!</b>', 'ĐÃ HẠ ' + HORDE.kills + ' ZOMBIE'];
  const K = HORDE.king;
  if (K && K.state !== 'dead') return ['Hạ <b>ZOMBIE CHÚA</b> · máu <b>' + Math.ceil(K.hp / K.max * 100) + '%</b>', Math.round(dist(P.x, P.y, K.x, K.y) * 0.1) + ' M · ĐÃ HẠ ' + HORDE.kills + ' ZOMBIE (ANH ' + HORDE.pk + ')'];
  return ['Zombie tràn vào từ <b>' + HORDE.side.name + '</b> · còn <b>' + left + '</b>', 'ĐÃ HẠ ' + HORDE.kills + ' (ANH ' + HORDE.pk + ') · ĐANG CÓ ' + HORDE.alive + ' TRONG THÀNH PHỐ'];
}
function updateHordeLabel() { const b = document.getElementById('pHorde'); if (b) b.textContent = HORDE.on ? 'DỪNG ZOMBIE TẤN CÔNG' : 'ZOMBIE TẤN CÔNG THÀNH PHỐ'; }

/* ---------- drawing: the King's name and health, the big bar on top, the map ---------- */
function drawHordeTags(c) {
  drawBlastTags(c);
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
  drawBlastMap(c, X, Y, u);
  // the nest: a small red mark, the same size at every zoom; the King: a big red dot
  c.fillStyle = 'rgba(255,75,92,0.28)'; c.strokeStyle = 'rgba(255,75,92,0.9)'; c.lineWidth = 2; c.beginPath(); c.arc(X(NEST.x), Y(NEST.y), 9, 0, TAU); c.fill(); c.stroke(); mapHit(X(NEST.x), Y(NEST.y), 14, 'NÚI XÁC SỐNG · ổ zombie, hang của zombie chúa');
  const K = KING.e;
  if (K && K.state !== 'dead') { c.fillStyle = '#ff4b5c'; c.beginPath(); c.arc(X(K.x), Y(K.y), 7, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
  // the horde's side: a red band on that edge of the city and arrows pointing in
  if (HORDE.on && HORDE.side) {
    const S = HORDE.side, E = hordeEntries(S), ph = 0.55 + 0.35 * Math.sin(G.t * 4);
    c.save(); c.strokeStyle = 'rgba(255,59,82,' + ph.toFixed(2) + ')'; c.lineWidth = 6; c.lineCap = 'round';
    const xs = E.map(e => e.x), ys = E.map(e => e.y);
    c.beginPath(); c.moveTo(X(Math.min(...xs)), Y(Math.min(...ys))); c.lineTo(X(Math.max(...xs)), Y(Math.max(...ys))); c.stroke();
    c.fillStyle = '#ff3b52';
    for (const e of E) { const x = X(e.x), y = Y(e.y), a = Math.atan2(-S.dy, -S.dx); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(10, 0); c.lineTo(-2, -6); c.lineTo(-2, 6); c.closePath(); c.fill(); c.restore(); }
    c.restore();
  }
}
// on the minimap: a red mark on the rim towards the horde's side
function drawHordeMini(blip) { if (HORDE.on && HORDE.side) blip(HORDE.sx, HORDE.sy, Math.floor(G.t * 4) % 2 ? '#ff3b52' : '#ff8a8a', 4.6, true); }

/* ---------- PHÁ HANG XÁC SỐNG: blowing the nest's cave shut ----------
   A crate of explosives waits at the army checkpoint where the gorge leaves the pass road. Walking up to
   it starts the job: plant 3 charges at the cave mouth (stand by each red mark for BLAST_PLANT seconds
   while the nest throws more zombies at you), then get clear before the fuse runs out. The blast kills
   the zombies near the cave, badly hurts the King and seals the cave (NEST.sealT): nothing crawls out,
   the King included, for NEST_SEAL seconds. Pays BLAST_PRIZE. */
const BLAST_PRIZE = 100000, NEST_SEAL = 900, BLAST_FUSE = 15, BLAST_PLANT = 2.2;
const BLAST = { on: false, stage: '', fuseT: 0, pts: [], tickT: 0, hintT: 0, smokeT: 0, runs: 0 };
const BLAST_CRATE = { x: NEST.x + 52, y: LY_PASS + 40 };
function blastPoints() { const C = NEST.cave; return [[-38, -16], [0, -22], [38, -16]].map(([dx, dy]) => ({ x: C.x + dx, y: C.y + dy, prog: 0, done: false })); }
function blastCanStart() { return !BLAST.on && !(NEST.sealT > 0) && !HORDE.on && !ZG.on && !BRAWL.on && !G.mission && P.active && !G.over && G.state === 'play'; }
function blastStart() {
  if (!blastCanStart()) return false;
  Object.assign(BLAST, { on: true, stage: 'plant', fuseT: 0, pts: blastPoints(), tickT: 0 });
  BLAST.runs++;
  squadJoin();
  bigMsg('PHÁ HANG XÁC SỐNG', 'Đặt 3 khối thuốc nổ ở cửa hang Núi Xác Sống, xong thì chạy thật xa!', 'zom', 4.5);
  sfxPickup();
  return true;
}
function blastEnd(kind) {
  if (!BLAST.on) return;
  BLAST.on = false; BLAST.stage = '';
  squadHome(false);
  if (kind === 'fail') toast('Nhiệm vụ phá hang thất bại · thùng thuốc nổ vẫn ở trạm gác', 3.5);
  else if (kind === 'quit') toast('Đã bỏ dở nhiệm vụ phá hang', 3);
}
function blastBoom() {
  const C = NEST.cave;
  BLAST.on = false; BLAST.stage = '';
  squadHome(true);
  for (const p of BLAST.pts) blastAt(p.x, p.y, null);
  blastAt(C.x, C.y + 8, null);
  camShake(22);
  for (let k = 0; k < 30; k++) { const a = -Math.PI / 2 + rr(-1.3, 1.3), s = rr(80, 300); addPart('debris', C.x + rr(-20, 20), C.y, Math.cos(a) * s, Math.sin(a) * s, rr(0.8, 1.6), 4, { rot: Math.random() * TAU, vr: rr(-10, 10), c: '#4f4a44' }); }
  for (let k = 0; k < 20; k++) addPart('puff', C.x + rr(-40, 40), C.y + rr(-20, 10), rr(-60, 60), rr(-80, 10), rr(1.2, 2.4), rr(10, 18), { c: '#7a7266' });
  // everything at the cave mouth is crushed; the King (if home) is badly hurt
  for (const z of zombies) {
    if (z.state === 'dead') continue;
    const d = dist(z.x, z.y, C.x, C.y); if (d > 260) continue;
    hurtZombie(z, z.king ? 2500 : 1e5, (z.x - C.x) / (d || 1), (z.y - C.y) / (d || 1), false);
  }
  NEST.sealT = NEST_SEAL; NEST.spawnT = 0; BLAST.smokeT = 60;
  G.money += BLAST_PRIZE;
  bigMsg('HANG XÁC SỐNG ĐÃ SẬP!', 'Thưởng ' + fmtMoney(BLAST_PRIZE) + ' · zombie không ra được trong 15 phút', 'good', 5);
  sfxSuccess();
}
function blastUpdate(dt) {
  const C = NEST.cave;
  squadUpdate(dt);
  if (NEST.sealT > 0) {
    NEST.sealT -= dt;
    if (NEST.sealT <= 0) { NEST.sealT = 0; if (dist(P.x, P.y, NEST.x, NEST.y) < 2500) toast('Zombie đã đào thông hang Núi Xác Sống!', 3); }
  }
  if (BLAST.smokeT > 0) { BLAST.smokeT -= dt; if (dist(cam.x, cam.y, C.x, C.y) < 1300 && Math.random() < dt * 5) smoke(C.x + rr(-24, 24), C.y + rr(-8, 4), true, true); }
  BLAST.hintT -= dt;
  if (!BLAST.on) {
    if (P.car || !P.active || G.over || G.state !== 'play') return;
    const d = dist(P.x, P.y, BLAST_CRATE.x, BLAST_CRATE.y);
    if (d < 22 && blastCanStart()) { blastStart(); return; }
    if (d < 320 && BLAST.hintT <= 0 && !(NEST.sealT > 0) && !HORDE.on && !ZG.on) {
      BLAST.hintT = 90;
      toast(blastCanStart() ? 'Trạm gác có thùng thuốc nổ · tới gần để nhận nhiệm vụ PHÁ HANG' : 'Làm xong việc đang làm rồi quay lại lấy thuốc nổ phá hang', 3.5);
    }
    return;
  }
  if (HORDE.on || ZG.on || BRAWL.on || G.mission) { blastEnd('quit'); return; }
  if (BLAST.stage === 'plant') {
    if (G.over) { blastEnd('fail'); return; }
    if (dist(P.x, P.y, NEST.x, NEST.y) > 2600) { blastEnd('fail'); return; }
    // the nearest mark not yet done fills while the player stands by it on foot
    let best = null, bd = 16;
    if (!P.car && !(P.downT > 0)) for (const p of BLAST.pts) if (!p.done) { const d = dist(P.x, P.y, p.x, p.y); if (d < bd) { bd = d; best = p; } }
    for (const p of BLAST.pts) if (!p.done && p !== best) p.prog = Math.max(0, p.prog - dt * 0.5);
    if (best) {
      best.prog += dt; BLAST.tickT -= dt;
      if (BLAST.tickT <= 0) { BLAST.tickT = 0.4; sfxClick(); }
      if (best.prog >= BLAST_PLANT) {
        best.done = true; sfxBeep(true);
        const n = BLAST.pts.filter(p => p.done).length;
        if (n < BLAST.pts.length) toast('Đã đặt khối thuốc nổ ' + n + '/' + BLAST.pts.length, 2);
        else { BLAST.stage = 'fuse'; BLAST.fuseT = BLAST_FUSE; BLAST.tickT = 0; squadFallBack(); bigMsg('ĐẶT XONG! CHẠY ĐI!', 'Thuốc nổ sẽ nổ sau ' + BLAST_FUSE + ' giây', 'zom', 2.5); }
      }
    }
  } else if (BLAST.stage === 'fuse') {
    BLAST.fuseT -= dt; BLAST.tickT -= dt;
    if (BLAST.tickT <= 0) { BLAST.tickT = BLAST.fuseT < 5 ? 0.25 : 1; sfxBeep(BLAST.fuseT < 5); }
    if (BLAST.fuseT <= 0) blastBoom();
  }
}
function blastObjective() {
  if (!BLAST.on) return null;
  const n = BLAST.pts.filter(p => p.done).length;
  if (BLAST.stage === 'fuse') return ['<b>CHẠY XA!</b> Nổ sau <b>' + Math.ceil(BLAST.fuseT) + '</b> giây', 'CÁCH HANG ' + Math.round(dist(P.x, P.y, NEST.cave.x, NEST.cave.y) * 0.1) + ' M · AN TOÀN KHI CÁCH HƠN 20 M'];
  let near = null, nd = 1e9, prog = 0;
  for (const p of BLAST.pts) if (!p.done) { const d = dist(P.x, P.y, p.x, p.y); if (d < nd) { nd = d; near = p; } prog = Math.max(prog, p.prog); }
  return ['Đặt thuốc nổ ở <b>cửa hang</b> · <b>' + n + '/' + BLAST.pts.length + '</b>', prog > 0 ? 'ĐANG ĐẶT ' + Math.min(99, Math.round(prog / BLAST_PLANT * 100)) + '%' : (near ? Math.round(nd * 0.1) + ' M · ĐỨNG CẠNH DẤU ĐỎ ĐỂ ĐẶT' : '')];
}
// 3D: the crate at the checkpoint, the red marks and the charges at the cave mouth, the rocks that seal it
function drawBlast3() {
  const t = G.t, aq = QB.decA, bn = QB.billN, C = NEST.cave, red = rgb01('#ff4b3c'), amber = rgb01('#ffb23e');
  const K = BLAST_CRATE;
  if (!BLAST.on && !(NEST.sealT > 0) && inView(K.x, K.y, 40)) {
    instPush(IM.crate, K.x, 0, K.y, 0.4, 0, 0, 1.1, 1, 0.8, 0.7, 0.1 + 0.1 * Math.sin(t * 4));
    for (const [dx, dz] of [[-3, -2], [2, 3]]) instPush(IM.charge, K.x + dx, 11, K.y + dz, t * 0.3 + dx, 0, 0, 1, 1, 1, 1, 0);
    qPush(aq, K.x, 0.8, K.y, 0, 50, 50, ...atCell(AT.ring), amber[0], amber[1], amber[2], 0.65 + 0.35 * Math.sin(t * 4));
    qPush(bn, K.x, 34 + Math.sin(t * 4) * 2, K.y, 9, ...atCell(AT.chevron), 0, 1, amber[0], amber[1], amber[2], 1);
  }
  if (BLAST.on) for (const p of BLAST.pts) {
    if (!inView(p.x, p.y, 40)) continue;
    if (p.done) { const blink = BLAST.stage === 'fuse' ? (Math.floor(t * (BLAST.fuseT < 5 ? 8 : 3)) % 2 ? 0.9 : 0) : 0.25; instPush(IM.charge, p.x, 0, p.y, 0.5, 0, 0, 1, 1, 1, 1, blink); continue; }
    const k = (t * 0.8) % 1;
    qPush(aq, p.x, 0.8, p.y, 0, 34, 34, ...atCell(AT.ring), red[0], red[1], red[2], 0.9);
    qPush(aq, p.x, 0.85, p.y, 0, 34 * (1 + k * 0.6), 34 * (1 + k * 0.6), ...atCell(AT.thin), red[0], red[1], red[2], 0.5 * (1 - k));
    instPush(IM.cyl, p.x, 0, p.y, 0, 0, 0, 16, red[0] * 0.5, red[1] * 0.5, red[2] * 0.5, 0, 70 / 16);
    qPush(bn, p.x, 40 + Math.sin(t * 4) * 2, p.y, 8, ...atCell(AT.chevron), 0, 1, red[0], red[1], red[2], 1);
  }
  if (NEST.sealT > 0 && inView(C.x, C.y, 60)) instPush(IM.rubble, C.x, 0, C.y - 4, 0, 0, 0, 1.2, 1, 1, 1, 0);
}
// 2D: the crate's name, the countdown over the cave
function drawBlastTags(c) {
  const K = BLAST_CRATE;
  // the squad's order over its first man in sight
  if (BLAST.on) { const e = squadAlive().find(s => inView(s.x, s.y, 20)); if (e) { const p = project(e.x, 27, e.y, _pp); if (p && p.w < 1300) tagPill('TỔ LÍNH · ' + (BLAST.stage === 'fuse' ? 'RÚT LUI' : SQ_CMDS[SQUAD.cmd].name), p.x, p.y - 34, '#c9f08a', false); } }
  if (!BLAST.on && !(NEST.sealT > 0) && inView(K.x, K.y, 30)) { const p = project(K.x, 26, K.y, _pp); if (p && p.w < 1300) tagPill('THUỐC NỔ · PHÁ HANG', p.x, p.y - 30, '#ffb23e', false); }
  if (BLAST.stage === 'fuse') {
    const C = NEST.cave;
    if (inView(C.x, C.y, 40)) { const p = project(C.x, 50, C.y, _pp); if (p && p.w < 2500) tagPill('NỔ SAU ' + Math.ceil(BLAST.fuseT), p.x, p.y, '#ff4b3c', false); }
  }
}
function drawBlastMap(c, X, Y, u) {
  const K = BLAST_CRATE;
  if (!BLAST.on && !(NEST.sealT > 0)) {
    const x = X(K.x), y = Y(K.y), r = 5 * u;
    mapHit(x, y, r * 1.6, 'THÙNG THUỐC NỔ · nhiệm vụ phá hang Núi Xác Sống');
    c.fillStyle = '#ffb23e'; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 1.5 * u; c.fillRect(x - r, y - r, r * 2, r * 2); c.strokeRect(x - r, y - r, r * 2, r * 2);
    c.fillStyle = '#b3261e'; c.fillRect(x - r * 0.25, y - r * 0.7, r * 0.5, r * 1.4);
  }
  if (BLAST.on) for (const e of squadAlive()) { c.fillStyle = '#c9f08a'; c.beginPath(); c.arc(X(e.x), Y(e.y), 3.5 * u, 0, TAU); c.fill(); }
  if (BLAST.on) for (const p of BLAST.pts) { c.fillStyle = p.done ? '#ffb23e' : '#ff4b3c'; c.beginPath(); c.arc(X(p.x), Y(p.y), 4 * u, 0, TAU); c.fill(); }
  if (NEST.sealT > 0) { c.fillStyle = '#ccc'; c.font = '700 ' + Math.round(10 * u) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('HANG SẬP · ' + Math.ceil(NEST.sealT / 60) + ' PHÚT', X(NEST.x), Y(NEST.y) + 4 * u); c.textAlign = 'left'; }
}

/* ---------- the checkpoint squad: soldiers who come along on the cave job ----------
   A few soldiers hold the sandbags at the checkpoint (SQUAD.posts) while the camera is near. When the
   player takes the explosives they come along (e.nestSq, escort), and G / ĐỘI (teamAction → squadOrder)
   cycles their order: ĐI THEO (follow), GIỮ CHỖ (hold where they stand), CHIẾM CỬA HANG (take positions
   in front of the cave mouth so the player can plant). Once the fuse is lit they fall back out of the
   blast; after it (or if the job is dropped) they walk back to the checkpoint. */
const SQ_CMDS = [
  { k: 'follow', name: 'ĐI THEO', line: 'Rõ! Bám sát anh!' },
  { k: 'hold', name: 'GIỮ CHỖ', line: 'Giữ vị trí!' },
  { k: 'cave', name: 'CHIẾM CỬA HANG', line: 'Xông lên, chiếm cửa hang!' }
];
const SQ_NAMES = ['Trung sĩ Hùng', 'Binh nhất Tú', 'Binh nhì Khoa', 'Hạ sĩ Lâm'];
const SQUAD = {
  near: false, cmd: 0,
  posts: [[-62, 52], [-26, 50], [18, 50], [92, 46]].map(([dx, dy], i) => ({ x: NEST.x + dx, y: LY_PASS + dy, a: Math.PI / 2, weapon: ['rifle', 'smg', 'rifle', 'shotgun'][i], name: SQ_NAMES[i], who: null, refillT: 0 }))
};
const squadAlive = () => soldiers.filter(e => e.nestSq && e.state !== 'down' && !e.gone && e.kind !== 'leaver');
function squadSpawn(p) {
  const e = spawnSoldier(p.x, p.y, { post: p, a: p.a, weapon: p.weapon, state: 'guard', hp: 320, max: 320 });
  e.nestSq = true; e.sqName = p.name; e.home = p;
  p.who = e; p.refillT = 40;
  return e;
}
function squadUpdate(dt) {
  const d = dist(cam.x, cam.y, BLAST_CRATE.x, BLAST_CRATE.y);
  if (d > 2400 && SQUAD.near && !BLAST.on) {
    // far away: the checkpoint goes quiet (filled again on the next visit)
    SQUAD.near = false;
    for (let k = soldiers.length - 1; k >= 0; k--) if (soldiers[k].nestSq) soldiers.splice(k, 1);
    for (const p of SQUAD.posts) { p.who = null; p.refillT = 0; }
  }
  if (d < 1700) SQUAD.near = true;
  if (!SQUAD.near || BLAST.on) return;
  for (const p of SQUAD.posts) {
    const w = p.who;
    if (w && soldiers.includes(w) && !w.gone && w.state !== 'down' && w.nestSq) continue;
    if (w && soldiers.includes(w) && w.state === 'down' && inView(w.x, w.y, 40)) continue;   // the fallen stay while someone watches
    if (p.refillT > 0) { p.refillT -= dt; continue; }
    if (inView(p.x, p.y, 40)) continue;
    if (w) { const i = soldiers.indexOf(w); if (i >= 0) soldiers.splice(i, 1); }
    squadSpawn(p);
  }
}
// give the squad an order (index into SQ_CMDS)
function squadApply(cmd, quiet) {
  SQUAD.cmd = cmd;
  const C = NEST.cave, list = squadAlive(), k = SQ_CMDS[cmd].k;
  list.forEach((e, i) => {
    e.thinkT = 0; e.path = null; e.tgt = null; e.sqPush = k === 'cave';
    if (k === 'follow') { e.escort = true; e.post = null; e.state = 'escort'; }
    else if (k === 'hold') { e.escort = false; e.post = { x: e.x, y: e.y, a: e.a }; e.state = 'guard'; }
    else { const off = [[-62, -72], [-22, -88], [22, -88], [62, -72]][i % 4]; e.escort = false; e.post = { x: C.x + off[0], y: C.y + off[1], a: Math.PI / 2 }; e.state = 'guard'; }
  });
  if (!quiet && list.length) { say(list[0], SQ_CMDS[cmd].line, true); toast('Tổ lính: ' + SQ_CMDS[cmd].name + (list.length < 4 ? ' · còn ' + list.length + ' người' : ''), 2.2); sfxClick(); }
}
// G / ĐỘI during the cave job (teamAction): true when it was an order for the squad
function squadOrder() {
  if (!BLAST.on || !squadAlive().length) return false;
  if (BLAST.stage === 'fuse') { toast('Tổ lính đang rút ra xa chỗ nổ', 2); return true; }
  squadApply((SQUAD.cmd + 1) % SQ_CMDS.length);
  return true;
}
function squadJoin() {
  const list = squadAlive(); if (!list.length) return;
  squadApply(0, true);
  say(list[0], 'Quân đội đi cùng anh! Vào hang thôi!', true);
  toast('Tổ ' + list.length + ' lính trạm gác đi cùng anh · ' + (IN.touch ? 'chạm ĐỘI' : 'nhấn G') + ' để ra lệnh', 4);
}
// the fuse is lit: everyone back out of the blast
function squadFallBack() {
  const C = NEST.cave;
  squadAlive().forEach((e, i) => { e.escort = false; e.sqPush = true; e.post = { x: C.x - 60 + i * 40, y: C.y - 300, a: Math.PI / 2 }; e.state = 'guard'; e.thinkT = 0; e.path = null; if (!i) say(e, 'Sắp nổ! Rút lui, rút lui!', true); });
}
// job done (or dropped): back to the sandbags
function squadHome(won) {
  let first = true;
  for (const e of soldiers) {
    if (!e.nestSq || e.state === 'down') continue;
    e.escort = false; e.sqPush = false; e.post = e.home; e.state = 'guard'; e.thinkT = 0; e.path = null;
    if (first && won) { say(e, 'Hang sập rồi! Làm tốt lắm!', true); first = false; }
  }
  SQUAD.cmd = 0;
}
