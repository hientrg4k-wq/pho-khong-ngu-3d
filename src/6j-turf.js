/* =====================================================================
   Gangs, part two (on top of 6c-gangs.js and 6f-hq.js):
   - the boss (đại ca) of each gang, standing in the middle of its HQ (BOSS)
   - backup by car: a crew losing a street fight with the player calls more
     men, who drive in and shoot from the windows on the way (drive-by);
     a gang's patrol cars do the same when that gang is after the player
   - turf zones: each gang's turf is cut into 4 zones (ZONES). Beat a rival
     zone's guards and the backup they call and the zone is the player's:
     it pays every game day (ZONE_PAY), shows in the player's colour on the
     map, and now and then a gang comes back to take one back (TURF.atk)
   ===================================================================== */
const ZONE_PAY = 12000, ZONE_DAY = 420, ZONE_R0 = 260, ZONE_TAKE = 15000, ZONE_KEEP = 8000, BOSS_PRIZE = 40000, BOSS_BACK = 600;
const SIDE_ME = -1;   // a zone's owner: a gang's index, or the player's side
const ZONE_NAMES = ['Chợ Cũ', 'Bến Xe', 'Phố Đèn', 'Hẻm Gạo', 'Cầu Sắt', 'Xóm Lưới', 'Ngã Bảy', 'Phố Kho', 'Bãi Cát', 'Lò Rèn', 'Vườn Mai', 'Dốc Đá'];
const ZONES = [];
const TURF = { fight: null, atk: null, payT: ZONE_DAY, atkT: 300, cars: [], on: true };
// the zones: 4 quarters (east, south, west, north) of the ring between the HQ yard and the turf's
// edge, each with a middle on a city street where its guards stand (same every game: no randomness)
(function zonesInit() {
  for (const H of GANG_HQ) for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    let c = null;
    for (const r of [700, 600, 800, 520, 900, 1000, 450]) {
      for (const da of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) {
        const x = H.x + Math.cos(a + da) * r, y = H.y + Math.sin(a + da) * r;
        if (x > 0 && regionAtPoint(x, y) && !solidAt(x, y) && !circAt(x, y, 12)) { c = { x, y }; break; }
      }
      if (c) break;
    }
    if (c) ZONES.push({ id: ZONES.length, H, home: H.idx, a, cx: c.x, cy: c.y, own: H.idx, name: 'Khu ' + ZONE_NAMES[ZONES.length % ZONE_NAMES.length], rest: false });
  }
})();
function zoneAt(x, y) {
  for (const z of ZONES) {
    const d = dist(x, y, z.H.x, z.H.y); if (d < ZONE_R0 || d > TURF_R) continue;
    if (Math.abs(wrapAng(Math.atan2(y - z.H.y, x - z.H.x) - z.a)) <= Math.PI / 4) return z;
  }
  return null;
}
const zoneMine = z => z.own === SIDE_ME || (G.gang >= 0 && z.own === G.gang);
// the gang whose crews walk a zone (the player's own zone: the player's gang, or nobody)
function zoneDef(z) { return z.own >= 0 ? GANG_DEFS[z.own] : myGang(); }
function zoneColor(z) { const d = zoneDef(z); return z.own === SIDE_ME && !d ? '#f4f1ea' : d.tag; }
function zoneOwnerName(z) { return z.own === SIDE_ME ? (myGang() ? 'anh (băng ' + myGang().name + ')' : 'anh') : 'băng ' + GANG_DEFS[z.own].name; }
// which gang's crews and cars turn up at a spot: the zone's owner, else the turf's gang
function turfDefAt(x, y) { const z = zoneAt(x, y); if (z) return zoneDef(z); const H = gangTurf(x, y); return H ? H.def : undefined; }
// beaten: down, gone, given up or running away
const gangBeaten = e => e.state === 'down' || e.gone || e.state === 'surrender' || e.state === 'run';

/* ---------- the boss at each HQ ---------- */
const BOSS = GANG_DEFS.map(() => ({ e: null, backT: 0 }));
function bossUpdate(dt) {
  for (const H of GANG_HQ) {
    const B = BOSS[H.idx];
    if (B.backT > 0) { B.backT -= dt; continue; }
    if (B.e && (B.e.gone || gangers.indexOf(B.e) < 0)) B.e = null;
    if (B.e || !HQ.guard || ZG.on || BRAWL.on || dist(cam.x, cam.y, H.x, H.y) > 750) continue;
    const b = H.def.boss, crew = { id: ++GANG.n, def: H.def, x: H.x, y: H.y, members: [], hate: 0, warn: 0, look: 0, clash: null, war: null, moveT: 1e9, home: null, bossOf: H, called: true };
    const look = Object.assign(fitLook(b.fit), { shirt: b.shirt, pants: b.pants, skin: pick(SKINS) }), q = H.bossAt || { x: H.x, y: H.y - 6 };
    const e = makeAlly('gang', q.x, q.y, look, { hp: b.hp, max: b.hp, inf: true, spd: 118, state: 'boss', crew, a: Math.PI / 2, slot: 0, boss: true, name: b.name });
    allyGive(e, b.weap);
    crew.members.push(e); gangers.push(e); GANG.crews.push(crew); B.e = e;
  }
}
// the player (or the team) took the boss down: a big reward, and the gang gets a new boss later
function bossDown(e) {
  const def = e.crew.def;
  BOSS[def.idx].backT = BOSS_BACK; G.bossKills = (G.bossKills || 0) + 1;
  G.money += BOSS_PRIZE; sfxCash();
  bigMsg('HẠ ĐẠI CA ' + e.name.toUpperCase(), '+' + fmtMoney(BOSS_PRIZE) + ' · băng ' + def.name + ' rối loạn, một thời gian nữa mới có đại ca mới', 'good', 3.6);
  if (myGang() && def !== myGang()) repGain(20, true);   // a rival's boss: uy tín in the player's gang
}

/* ---------- backup by car, shooting from the car ---------- */
// a gang's car (or two bikes) full of members, from a road out of sight, driving to (tx, ty), or after
// the player (o.chase). o.hostile: they come for the player; o.zg: they defend (or attack) that zone
function callBackup(def, tx, ty, o) {
  o = o || {};
  if (!o.force && TURF.cars.filter(v => v.riders.length).length >= 3) return null;
  const kind = pick(def.cars || ['sedan']), n = kind === 'sedan' ? 1 : 2, seats = kind === 'sedan' ? 4 : 2;
  const col = kind === 'moto' ? (def.cap === '#0f0f12' ? def.shirt : def.cap) : def.shirt;
  const cars = [];
  for (let k = 0; k < n; k++) {
    const v = o.spawn ? o.spawn(kind, col, k) : backupSpawn(kind, col, tx, ty);   // o.spawn: a spot of the caller's own (6n-bikers.js: on the avenue)
    if (v) cars.push(v);
  }
  if (!cars.length) return null;
  const crew = spawnCrew(cars[0].x, cars[0].y, def, cars.length * seats);
  Object.assign(crew, { backup: true, moveT: 1e9, home: null, called: true, zg: o.zg || null, atk: o.atk || null, hate: o.hostile ? 60 : 0 });
  const riders = crew.members.slice();
  for (const v of cars) {
    v.keep = true; v.tuned = true; v.backup = crew; v.riders = []; v.chase = !!o.chase; v.callT = 0; v.dbW = pick((def.weap || []).filter(isGun).concat(['smg']));
    v.ai = { kind: 'goto', T: { x: tx, y: ty, near: 80 }, via: [], aggr: 0.85, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
    for (let q = 0; q < seats && riders.length; q++) { const e = riders.shift(); e.inCar = v; e.x = v.x; e.y = v.y; v.riders.push(e); }
    if (kind === 'moto') { v.rider = { shirt: def.shirt, helmet: def.cap }; if (v.riders.length > 1) v.passenger = { shirt: def.shirt, helmet: def.cap }; }
    TURF.cars.push(v);
  }
  for (const e of riders) e.gone = true;
  return crew;
}
// a car on a street lane 380–720 from (tx, ty), out of sight if possible, facing along the road
function backupSpawn(kind, col, tx, ty) {
  const s = roadSpot(tx, ty, 380, 720, kind, false);
  return s ? makeVehicle(kind, s.x, s.y, s.a, { driver: 'ai', role: 'gangcar', color: col }) : null;
}
// everyone out round the car, into the fight; the car stays parked
function backupUnload(v) {
  carUnload(v, v.riders.slice(), (e, s) => { e.inCar = null; e.x = s.x; e.y = s.y; e.vx = e.vy = 0; e.state = 'hang'; e.thinkT = rr(0, 0.3); e.a = Math.atan2(P.y - s.y, P.x - s.x); });
  if (v.riders.length) gsay(v.riders[0], v.backup.hate > 0 ? 'gangYou' : 'gangWar', true);
  v.backup.x = v.x; v.backup.y = v.y;
  v.riders.length = 0; v.passenger = null; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.keep = false; v.sleep = false;
}
// one shot from a moving car at the player (or the player's car): out of the window, weak like street fire
function carShoot(v, dt, weapon) {
  v.dbCD = (v.dbCD === undefined ? rr(0.4, 0.9) : v.dbCD) - dt;
  if (v.dbCD > 0 || !P.active || G.over || P.downT > 0) return;
  const tg = P.car || P, d = dist(v.x, v.y, tg.x, tg.y);
  if (d > 270 || d < 18) return;
  v.dbCD = rr(0.35, 0.75);
  if (!hasLOS(v.x, v.y, tg.x, tg.y)) return;
  const ang = Math.atan2(tg.y - v.y, tg.x - v.x), r = Math.max(v.d.L, v.d.W) / 2 + 5, w = WEAP[weapon] || WEAP.smg;
  GANG.shooter = null;
  shoot(v.x + Math.cos(ang) * r, v.y + Math.sin(ang) * r, ang + rr(-0.09, 0.09), Object.assign({}, w, { dmg: w.dmg * 0.2 }), 'gang', 0);
  G.driveBys = (G.driveBys || 0) + 1;
}
const gangHatesPlayer = def => GANG.crews.some(c => c.def === def && c.hate > 0 && dist(c.mx || c.x, c.my || c.y, P.x, P.y) < 900);
function backupUpdate(dt) {
  for (let i = TURF.cars.length - 1; i >= 0; i--) {
    const v = TURF.cars[i], crew = v.backup;
    if (vehicles.indexOf(v) < 0) { for (const e of v.riders) e.gone = true; v.riders.length = 0; }
    if (!v.riders.length) { TURF.cars.splice(i, 1); continue; }
    if (v.dead) {
      // shot up on the way: they tumble out hurt
      for (const e of v.riders) { e.inCar = null; e.x = v.x + rr(-14, 14); e.y = v.y + rr(-14, 14); e.state = 'hang'; e.thinkT = 0; hurtAlly(e, e.max * 0.6, rr(-1, 1), rr(-1, 1)); }
      v.riders.length = 0; continue;
    }
    for (const e of v.riders) { e.x = v.x; e.y = v.y; }
    v.callT += dt;
    // after the player: the target moves with the player
    if (v.chase && v.ai) { const tg = P.car || P; v.ai.T.x = tg.x; v.ai.T.y = tg.y; }
    // firing from the windows on the way in, at a player they are after
    if (crew.hate > 0) carShoot(v, dt, v.dbW);
    const near = v.ai && dist(v.x, v.y, v.ai.T.x, v.ai.T.y) < 100;
    if (!v.ai || v.ai.arrived || (near && Math.abs(v.vf) < 40) || v.callT > 70) backupUnload(v);
  }
  // a gang's patrol cars turn on the player when that gang is after the player
  for (const v of vehicles) {
    if (v.gangPatrol === undefined || v.driver !== 'ai' || v.dead || !v.ai) continue;
    const def = GANG_DEFS[v.gangPatrol], after = P.active && !G.over && gangHatesPlayer(def), d = dist(v.x, v.y, P.x, P.y);
    if (after && d < 650) {
      if (!v.hunting) { v.hunting = true; v.dbW = v.dbW || pick((def.weap || []).filter(isGun).concat(['smg'])); v.ai = { kind: 'goto', T: { x: P.x, y: P.y, near: 50 }, via: [], aggr: 0.9, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 }; }
      const tg = P.car || P; v.ai.T.x = tg.x; v.ai.T.y = tg.y; v.ai.arrived = false;
      carShoot(v, dt, v.dbW);
    } else if (v.hunting && (!after || d > 1000)) {
      // lost interest: back to the HQ (far and out of sight it goes, like any patrol car)
      v.hunting = false; const H = v.home || GANG_HQ[v.gangPatrol];
      v.ai = { kind: 'goto', T: { x: H.x, y: H.y, near: 140 }, via: [], aggr: 0.7, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
    }
  }
  // a crew losing a street fight with the player calls more men (once)
  if (ZG.on || BRAWL.on) return;
  for (const c of GANG.crews) {
    if (c.called || c.hate <= 0 || c.brawl || c.war || c.members.length < 3) continue;
    const down = c.members.filter(gangBeaten).length;
    if (down < 2 || down >= c.members.length || dist(c.mx || c.x, c.my || c.y, P.x, P.y) > 700) continue;
    c.called = true;
    const e = c.members.find(m => !gangBeaten(m)); if (e) gsay(e, 'gangCall', true);
    if (callBackup(c.def, P.x, P.y, { chase: true, hostile: true })) toast('Băng ' + c.def.name + ' gọi thêm người tới!', 2.6);
  }
}

/* ---------- taking a zone ---------- */
function zoneGuardsUpdate() {
  // two crews stand guard in the middle of each rival zone near the camera
  for (const z of ZONES) {
    const dc = dist(cam.x, cam.y, z.cx, z.cy);
    if (z.rest && dc > 1100) z.rest = false;
    if (!TURF.on || zoneMine(z) || z.rest || dc > 650 || ZG.on || BRAWL.on || DP.on && DP.Q.includes(z)) continue;
    if (GANG.crews.some(c => c.zg === z)) continue;
    const def = GANG_DEFS[z.own];
    for (let k = 0; k < 2; k++) {
      const s = gangSpot(z.cx + (k ? 36 : -36), z.cy, 0, 40, false) || { x: z.cx + (k ? 30 : -30), y: z.cy };
      const c = spawnCrew(s.x, s.y, def); Object.assign(c, { zg: z, moveT: 1e9, home: null, called: true });
    }
  }
}
function zoneFightUpdate(dt) {
  const F = TURF.fight;
  if (!F) {
    if (DP.on) return;
    // the player started on a rival zone's guards: the fight for the zone is on
    const c = GANG.crews.find(c => c.zg && !c.atk && c.hate > 0 && !zoneMine(c.zg));
    if (c) { TURF.fight = { z: c.zg, wave: 1, t: 0, away: 0 }; bigMsg('GIÀNH ' + c.zg.name.toUpperCase(), 'Hạ hết người canh của băng ' + c.def.name + ' để chiếm khu này', 'bad', 3.4); }
    return;
  }
  F.t += dt;
  const z = F.z;
  // wandered off, died, or the zone is not a rival's any more: called off
  F.away = dist(P.x, P.y, z.cx, z.cy) > 900 || G.over ? F.away + dt : 0;
  if (F.away > 15 || zoneMine(z)) { TURF.fight = null; if (!zoneMine(z)) toast('Bỏ dở trận giành ' + z.name, 2.4); return; }
  const left = GANG.crews.filter(c => c.zg === z && !c.atk).reduce((n, c) => n + c.members.filter(e => !gangBeaten(e)).length, 0);
  if (left > 0) return;
  if (F.wave === 1) {
    // the guards are down: they had called for help, one more carload comes to hold the zone
    F.wave = 2;
    if (callBackup(GANG_DEFS[z.own], z.cx, z.cy, { hostile: true, zg: z })) { toast('Băng ' + GANG_DEFS[z.own].name + ' gọi thêm người tới giữ khu!', 3); return; }
  }
  zoneTaken(z);
}
function zoneTaken(z) {
  const was = GANG_DEFS[z.own];
  z.own = SIDE_ME; z.rest = true; TURF.fight = null;
  G.money += ZONE_TAKE; G.zonesTaken = (G.zonesTaken || 0) + 1; sfxCash();
  bigMsg('ĐÃ CHIẾM ' + z.name.toUpperCase(), 'Lấy từ băng ' + (was ? was.name : '') + ' · +' + fmtMoney(ZONE_TAKE) + ' · mỗi ngày thu ' + fmtMoney(ZONE_PAY) + ' tiền bảo kê', 'good', 4);
  TURF.atkT = Math.max(TURF.atkT, 240);
  repGain(15, true);   // uy tín in the gang (6w-ranks.js)
  save();
}

/* ---------- a gang comes back for one of the player's zones ---------- */
function turfAttackStart() {
  const mine = ZONES.filter(z => z.own === SIDE_ME); if (!mine.length) return false;
  // zones with đàn em on guard (6zg-owngang.js) are picked less often
  let w = Math.random() * mine.reduce((n, q) => n + 1 / (1 + 2 * (q.gd || 0)), 0);
  const z = mine.find(q => (w -= 1 / (1 + 2 * (q.gd || 0))) < 0) || mine[0];
  let gi = z.home; if (gi === G.gang) gi = pick(GANG_DEFS.map((_, i) => i).filter(i => i !== G.gang));
  TURF.atk = { z, gi, t: 150, spawned: false, crews: [] };
  bigMsg(z.name.toUpperCase() + ' BỊ TẤN CÔNG', 'Băng ' + GANG_DEFS[gi].name + ' kéo quân tới chiếm lại · tới giữ khu trong 2:30', 'bad', 4);
  G.waypoint = { x: z.cx, y: z.cy }; G.gps = null;
  return true;
}
function turfAttackUpdate(dt) {
  const A = TURF.atk; if (!A) return;
  A.t -= dt;
  const z = A.z, def = GANG_DEFS[A.gi];
  if (!A.spawned && P.active && !G.over && dist(P.x, P.y, z.cx, z.cy) < 550) {
    // the attackers are there, and another carload on its way; the player's gang sends a crew to help
    A.spawned = true; A.t = Math.max(A.t, 75);
    for (let k = 0; k < 2; k++) {
      const s = gangSpot(z.cx + (k ? 40 : -40), z.cy, 0, 60, false) || { x: z.cx, y: z.cy };
      const c = spawnCrew(s.x, s.y, def); Object.assign(c, { atk: A, moveT: 1e9, home: null, called: true, hate: 60 }); A.crews.push(c);
      gsay(c.members[0], 'gangWar', true);
    }
    const b = callBackup(def, z.cx, z.cy, { hostile: true, atk: A }); if (b) A.crews.push(b);
    if (myGang()) { const s = gangSpot(z.cx, z.cy + 50, 0, 60, false); if (s) { const c = spawnCrew(s.x, s.y, myGang(), 3); Object.assign(c, { moveT: 1e9, home: null, called: true }); } }
    // the đàn em on guard there fight the first crew
    const gd = GANG.crews.find(c => c.zgd === z); if (gd && A.crews[0]) { gd.war = A.crews[0]; A.crews[0].war = gd; }
  }
  if (A.spawned && A.crews.every(c => c.members.every(gangBeaten))) {
    TURF.atk = null; TURF.atkT = rr(360, 600); G.money += ZONE_KEEP; sfxCash();
    if (G.waypoint && dist(G.waypoint.x, G.waypoint.y, z.cx, z.cy) < 5) G.waypoint = null;
    bigMsg('ĐÃ GIỮ ĐƯỢC ' + z.name.toUpperCase(), 'Đánh lui băng ' + def.name + ' · +' + fmtMoney(ZONE_KEEP), 'good', 3.6);
    repGain(10, true);
    save(); return;
  }
  if (A.t <= 0) {
    if (!A.spawned && zgdHold(z)) {
      TURF.atk = null; TURF.atkT = rr(360, 600);
      if (G.waypoint && dist(G.waypoint.x, G.waypoint.y, z.cx, z.cy) < 5) G.waypoint = null;
      toast('Đàn em giữ được ' + z.name + ' trước băng ' + def.name + ' (còn ' + z.gd + ' người)', 4); save(); return;
    }
    z.gd = 0;
    z.own = A.gi; z.rest = false; TURF.atk = null; TURF.atkT = rr(360, 600);
    if (G.waypoint && dist(G.waypoint.x, G.waypoint.y, z.cx, z.cy) < 5) G.waypoint = null;
    toast('Mất ' + z.name + ' vào tay băng ' + def.name, 3.5); sfxFail();
    save();
  }
}

/* ---------- each frame (from gangsUpdate) ---------- */
function turfUpdate(dt) {
  bossUpdate(dt);
  backupUpdate(dt);
  zoneGuardsUpdate();
  zoneFightUpdate(dt);
  gangFrisk();
  if (ZG.on || G.state !== 'play') return;
  // protection money from the player's zones, once a game day
  if ((TURF.payT -= dt) <= 0) {
    TURF.payT = ZONE_DAY;
    const n = ZONES.filter(z => z.own === SIDE_ME).length;
    if (n) { const m = Math.round(ZONES.filter(z => z.own === SIDE_ME).reduce((s, z) => s + zonePay(z), 0)); G.money += m; sfxCash(); toast('Tiền bảo kê ' + n + ' khu của anh: +' + fmtMoney(m), 3.5); }
  }
  turfAttackUpdate(dt);
  gwarUpdate(dt);   // the gangs fight each other for zones (6zf-gangworld.js)
  if (!TURF.atk && !TURF.fight && !BRAWL.on && !G.mission && !BIZR.on && ZONES.some(z => z.own === SIDE_ME) && (TURF.atkT -= dt) <= 0) { TURF.atkT = rr(360, 600); turfAttackStart(); }
}
// the objective line while fighting for a zone
function turfObjective() {
  const F = TURF.fight, A = TURF.atk;
  if (A) {
    const left = A.spawned ? A.crews.reduce((n, c) => n + c.members.filter(e => !gangBeaten(e)).length, 0) : 0, d = dist(P.x, P.y, A.z.cx, A.z.cy);
    return ['Giữ <b>' + A.z.name + '</b> · băng ' + GANG_DEFS[A.gi].name + (A.spawned ? ' còn <b>' + left + '</b>' : ' đang tới'), (d > 300 ? Math.round(d * 0.1) + ' M · ' : '') + 'CÒN ' + Math.floor(Math.ceil(A.t) / 60) + ':' + String(Math.ceil(A.t) % 60).padStart(2, '0')];
  }
  if (F) {
    const left = GANG.crews.filter(c => c.zg === F.z && !c.atk).reduce((n, c) => n + c.members.filter(e => !gangBeaten(e)).length, 0);
    return ['Giành <b>' + F.z.name + '</b> · còn <b>' + left + '</b> người canh', F.wave === 2 ? 'ĐỢT CUỐI · XE CHỞ NGƯỜI ĐANG TỚI' : 'HẠ HẾT NGƯỜI CANH CỦA BĂNG ' + GANG_DEFS[F.z.own].name.toUpperCase()];
  }
  return null;
}

/* ---------- drawing ---------- */
// a ring on the ground in the middle of each zone near the camera, in the owner's colour
function drawTurf3() {
  if (ZG.on) return;
  for (const z of ZONES) {
    if (!inView(z.cx, z.cy, 60)) continue;
    const c = rgb01(zoneColor(z)), hot = (TURF.fight && TURF.fight.z === z) || (TURF.atk && TURF.atk.z === z) || gwarHot(z), k = (G.t * (hot ? 1.6 : 0.6)) % 1;
    qPush(QB.decA, z.cx, 0.7, z.cy, 0, 70, 70, ...atCell(AT.ring), c[0], c[1], c[2], hot ? 0.9 : 0.5);
    if (hot) qPush(QB.decA, z.cx, 0.75, z.cy, 0, 70 * (1 + k * 0.6), 70 * (1 + k * 0.6), ...atCell(AT.thin), c[0], c[1], c[2], 0.5 * (1 - k));
  }
}
function drawTurfTags(c) {
  if (ZG.on) return;
  for (const z of ZONES) {
    if (!inView(z.cx, z.cy, 30)) continue;
    const p = project(z.cx, 30, z.cy, _pp); if (!p || p.w > 650) continue;
    tagPill((zoneMine(z) ? '★ ' : '') + z.name.toUpperCase() + ' · ' + (z.own === SIDE_ME ? 'CỦA ANH' + (z.gd ? ' · ' + z.gd + ' ĐÀN EM GIỮ' : '') : 'BĂNG ' + GANG_DEFS[z.own].name.toUpperCase()), p.x, p.y, zoneColor(z), false);
  }
}
// the big map: each zone a slice of the turf ring in its owner's colour
function drawZonesMap(c, X, Y, u, mapHit) {
  for (const H of GANG_HQ) {
    const r0 = Math.abs(X(H.x + ZONE_R0) - X(H.x));
    c.fillStyle = H.def.tag + '22'; c.beginPath(); c.arc(X(H.x), Y(H.y), r0, 0, TAU); c.fill();
  }
  for (const z of ZONES) {
    const H = z.H, hx = X(H.x), hy = Y(H.y), r0 = Math.abs(X(H.x + ZONE_R0) - hx), r1 = Math.abs(X(H.x + TURF_R) - hx), col = zoneColor(z);
    const hot = (TURF.fight && TURF.fight.z === z) || (TURF.atk && TURF.atk.z === z) || gwarHot(z);
    c.fillStyle = col + (z.own === SIDE_ME ? '40' : '24'); c.strokeStyle = col + (hot ? 'ff' : '90'); c.lineWidth = (hot ? 3 : 1.4) * u;
    c.beginPath(); c.arc(hx, hy, r1, z.a - Math.PI / 4, z.a + Math.PI / 4); c.arc(hx, hy, r0, z.a + Math.PI / 4, z.a - Math.PI / 4, true); c.closePath(); c.fill(); c.stroke();
    const zx = X(z.cx), zy = Y(z.cy), rr2 = (hot ? 7 + Math.sin(G.t * 6) * 1.5 : 5) * u;
    c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = 1.4 * u; c.beginPath(); c.arc(zx, zy, rr2, 0, TAU); c.fill(); c.stroke();
    if (z.own === SIDE_ME) { c.fillStyle = '#111'; c.font = '700 ' + Math.round(8 * u) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', zx, zy + 0.5 * u); }
    mapHit(zx, zy, 9 * u, z.name.toUpperCase() + ' · của ' + zoneOwnerName(z) + (z.own === SIDE_ME ? ' · +' + fmtMoney(zonePay(z)) + ' mỗi ngày' + (z.gd ? ' · ' + z.gd + ' đàn em giữ' : '') : zoneMine(z) ? '' : ' · hạ người canh để chiếm') + (gwarHot(z) ? ' · ĐANG BỊ BĂNG KHÁC ĐÁNH' : ''));
  }
}

/* ---------- saving ---------- */
function zonesSaveData() { return ZONES.map(z => z.own); }
function zonesGdData() { return ZONES.map(z => z.gd || 0); }
function zonesRestore(list) {
  for (const z of ZONES) { z.own = z.home; z.rest = false; z.gd = 0; }
  TURF.fight = null; TURF.atk = null; TURF.payT = ZONE_DAY; TURF.atkT = 300; TURF.cars.length = 0;
  for (const B of BOSS) { B.e = null; B.backT = 0; }
  if (!Array.isArray(list)) return;
  ZONES.forEach((z, i) => { const o = list[i]; if (o === SIDE_ME || (o >= 0 && o < GANG_DEFS.length)) z.own = o; });
}
