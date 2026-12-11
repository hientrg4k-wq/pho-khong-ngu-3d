/* =====================================================================
   Gangs: crews of 3 or 5 in the same outfit (shirt, trousers and cap of
   their gang) patrolling their gang's turf (a circle round its HQ, TURF_R).
   Bump into one or hit one and the crew fights back. At the border between
   two turfs (GANG_WARS) two gangs fight each other when the player comes by. They shoot zombies, sometimes
   get raided by the police (a gunfight between the two), and turn on
   the player and the team when provoked (shot, rammed or held at gunpoint).
   Members and raiding officers reuse the allies' brain and moves
   (allyStep, allyFight); this file decides who fights whom.
   ===================================================================== */
const gangers = [], raiders = [];
const GANG_DEFS = [
  { name: 'Hắc Long', shirt: '#17171c', pants: '#17171c', cap: '#b3122e', tag: '#ff4b5c' },
  { name: 'Rắn Lục', shirt: '#2f7d32', pants: '#1d2a1e', cap: '#0f0f12', tag: '#5be38a' },
  { name: 'Hổ Vàng', shirt: '#e0ad17', pants: '#2b2b2e', cap: '#2b2b2e', tag: '#ffd34d' },
];
const GANG = { crews: [], spawnT: 6, clashT: 45, n: 0, shooter: null, wars: true, carT: 4, cars: 3 };   // cars: patrol cars at most (tests may set 0)   // wars: tests switch the turf wars off
const TURF_R = 1300;   // HQs are 3.1–4.1 km apart: turfs never overlap and the war zones stay between them
const GANG_SAY = {
  gangLook: ['Nhìn gì?', 'Đi chỗ khác chơi!', 'Khu này của bọn tao', 'Lượn đi!'],
  gangWarn: ['Chĩa súng vào ai đấy?', 'Bỏ súng xuống!', 'Mày muốn gì?'],
  gangYou: ['Mày chán sống à?', 'Dám đụng vào băng tao!', 'Xử nó!'],
  gangBump: ['Đi đứng kiểu gì đấy?!', 'Mắt để đâu hả?', 'Dám va vào tao à?', 'Muốn ăn đòn à?'],
  gangWar: ['Khu này của bọn tao!', 'Xử hết bọn nó!', 'Dám mò sang đây à?', 'Anh em, lên!'],
  gangCop: ['Cớm tới! Bắn!', 'Anh em, chơi tụi nó!', 'Không ai bị bắt hết!'],
  gangZ: ['Quái vật! Bắn đi!', 'Cái quái gì thế kia?', 'Giữ khu này!'],
  gangWin: ['Tụi cớm rút rồi!', 'Khu này vẫn là của bọn tao!'],
  copGo: ['Công an đây! Bỏ súng xuống!', 'Không được chạy!', 'Vây chúng lại!'],
  copWin: ['Đã khống chế!', 'Khu vực an toàn!'],
  copFlee: ['Rút lui! Gọi tiếp viện!'],
};
Object.assign(SAY, GANG_SAY);

function gangLook(def) { return { shirt: def.shirt, pants: def.pants, skin: pick(SKINS), hair: pick(HAIRS), hat: false }; }
function copLook() { return { shirt: '#24406e', pants: '#1a2236', skin: pick(SKINS), hair: '#111', hat: false }; }
const gangAlive = list => list.filter(e => e.state !== 'down' && !e.gone);

// the gang whose turf a point is in (its HQ), or null
function gangTurf(x, y) {
  let best = null, bd = TURF_R;
  for (const H of GANG_HQ) { const d = dist(x, y, H.x, H.y); if (d < bd) { bd = d; best = H; } }
  return best;
}
// is this point on a roadway (not the pavement)? gangs keep to the pavement so traffic can pass
function onRoadway(x, y) {
  if (x >= 0 && y >= 0 && x <= SPAN && y <= SPAN) { const dx = Math.abs(x - Math.round(x / CELL) * CELL), dy = Math.abs(y - Math.round(y / CELL) * CELL); return Math.min(dx, dy) <= RW + 3; }
  for (const e of edges) { if (e.land) continue; const A = nodes[e.a], B = nodes[e.b]; if (distToSeg(x, y, A.x, A.y, B.x, B.y) < RW + 3) return true; }
  return false;
}
// a free spot for a crew to stand, off the road if there is one
function gangSpot(cx, cy, r0, r1, notInView) {
  let any = null;
  for (let k = 0; k < 8; k++) { const s = freeSpotNear(cx, cy, r0, r1, notInView); if (!s) continue; if (!onRoadway(s.x, s.y)) return s; any = any || s; }
  return any;
}
function spawnCrew(x, y, def, n) {
  const crew = { id: ++GANG.n, def, x, y, members: [], hate: 0, warn: 0, look: 0, clash: null, war: null, moveT: rr(4, 10), home: null };
  // a crew inside its own gang's turf keeps to it on patrol; one passing through elsewhere just wanders
  const H = GANG_HQ.find(h => h.def === def); if (H && dist(x, y, H.x, H.y) < TURF_R) crew.home = H;
  n = n || (Math.random() < 0.5 ? 3 : 5);
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, s = gangSpot(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 0, 12, false) || { x, y };
    const e = makeAlly('gang', s.x, s.y, gangLook(def), { hp: 90, max: 90, inf: true, spd: 120, state: 'hang', crew, a: a + Math.PI, slot: k });
    allyGive(e, pick(['pistol', 'pistol', 'smg', 'shotgun', 'machete']));
    crew.members.push(e); gangers.push(e);
  }
  GANG.crews.push(crew);
  return crew;
}
function clearGangs() {
  gangers.length = 0; raiders.length = 0; GANG.crews.length = 0; clearBrawl();
  GANG.spawnT = 6; GANG.clashT = rr(40, 70);
  for (const w of GANG_WARS) { w.a = w.b = null; w.t = 0; }
}
// where two turfs meet: two gangs fight here whenever the player comes by (between HQs 0-1 and 1-2)
const GANG_WARS = [];
function gangWarsInit() {
  for (const [i, j] of [[0, 1], [1, 2]]) {
    const A = GANG_HQ[i], B = GANG_HQ[j]; if (!A || !B) continue;
    // an open spot near the middle of the line between the two HQs (no randomness: same every game)
    let s = null;
    for (let k = 0; k < 60 && !s; k++) {
      const t = 0.5 + (k % 2 ? 1 : -1) * Math.floor(k / 2) * 0.01, ox = ((k * 37) % 9 - 4) * 12, x = A.x + (B.x - A.x) * t + ox, y = A.y + (B.y - A.y) * t;
      if (!solidAt(x, y) && !circAt(x, y, 10)) s = { x, y };
    }
    if (s) GANG_WARS.push({ x: s.x, y: s.y, A, B, a: null, b: null, t: 0 });
  }
}
function warUpdate(dt) {
  for (const w of GANG_WARS) {
    const live = c => c && GANG.crews.includes(c) && gangAlive(c.members).length > 0;
    if (w.a || w.b) {
      if (live(w.a) && live(w.b)) continue;
      // one side is beaten: the winners cheer and go back to patrolling
      const win = live(w.a) ? w.a : live(w.b) ? w.b : null;
      if (win) { say(gangAlive(win.members)[0], 'gangWin', true); win.war = null; }
      if (w.a) w.a.war = null; if (w.b) w.b.war = null;
      w.a = w.b = null; w.t = rr(50, 90); continue;
    }
    if ((w.t -= dt) > 0 || ZG.on || !GANG.wars) continue;
    const d = dist(cam.x, cam.y, w.x, w.y); if (d > 800 || d < 250) continue;
    const sa = freeSpotNear(w.x, w.y, 40, 90, false), sb = freeSpotNear(w.x, w.y, 40, 90, false); if (!sa || !sb) continue;
    const a = spawnCrew(sa.x, sa.y, w.A.def), b = spawnCrew(sb.x, sb.y, w.B.def);
    a.war = b; b.war = a; a.moveT = b.moveT = 1e9; w.a = a; w.b = b;
    say(a.members[0], 'gangWar', true); say(b.members[0], 'gangWar', true);
    if (d < 700) toast('Băng ' + w.A.def.name + ' và ' + w.B.def.name + ' đang giao tranh gần đây!', 3);
  }
}
// the player hurt one of them, rammed one or kept a gun on them: the whole crew turns on the player
function gangProvoke(crew, why) {
  if (!crew) return;
  if (crew.hate <= 0) { const e = gangAlive(crew.members)[0]; if (e) say(e, 'gangYou', true); if (dist(crew.x, crew.y, P.x, P.y) < 900) toast('Băng ' + crew.def.name + ' đang truy đuổi anh!'); }
  crew.hate = 45;
  for (const e of crew.members) e.thinkT = 0;
}
const gangHostile = e => !!(e.crew && e.crew.hate > 0);
// is the player a target right now?
function playerTargetable() { return P.active && !G.over && P.downT <= 0 && !P.car; }

/* ---------- who fights whom ---------- */
function gangFoes(e) {
  const out = [];
  for (const z of zombies) if (z.state !== 'dead') out.push(z);
  if (e.kind === 'gang') {
    const c = e.crew;
    if (c.war) for (const g of c.war.members) if (g.state !== 'down' && !g.gone) out.push(g);
    if (c.clash) for (const r of raiders) if (r.state !== 'down' && r.clash === c) out.push(r);
    // officers on foot chasing the player come close: the gang opens fire on them too
    for (const o of cops) if (o.state !== 'down' && (c.clash || dist(o.x, o.y, e.x, e.y) < 260)) out.push(o);
    hqFoesFor(e, out);
    brawlFoesForGang(e, out);
    if (c.hate > 0) {
      if (playerTargetable()) out.push(P);
      for (const m of mates) if (m.state !== 'down' && !m.inCar) out.push(m);
    }
  } else {
    // a raiding officer: the gang being raided, and the player if wanted
    if (e.clash) for (const g of e.clash.members) if (g.state !== 'down' && !g.gone) out.push(g);
    brawlFoesForAlly(e, out);
    if (G.stars > 0 && playerTargetable()) out.push(P);
  }
  return out;
}
function gangThink(e) {
  const prev = e.state;
  // the big gang war: a beaten gang runs for its cars
  if (e.crew && e.crew.flee) { if (prev !== 'flee') { e.tgt = null; e.state = 'flee'; } return; }
  let best = null, bs = 1e9;
  for (const t of gangFoes(e)) {
    const d = dist(e.x, e.y, t.x, t.y); if (d > 460) continue;
    let s = d; if (t.tgt === e) s *= 0.6;
    if (s < bs) { bs = s; best = t; }
  }
  if (best && bs > 140 && !hasLOS(e.x, e.y, best.x, best.y)) best = bs < 260 ? best : null;
  e.tgt = best;
  if (best) e.state = 'fight';
  else if (e.kind === 'gang') e.state = e.crew.hate > 0 && playerTargetable() && dist(e.x, e.y, P.x, P.y) < 700 ? 'hunt' : 'hang';
  else e.state = (e.clash && gangAlive(e.clash.members).length) || (e.riot && BRAWL.on) ? 'raid' : 'leave';
  if (e.state === 'leave') e.kind = 'leaver';
  if (e.state === 'fight' && prev !== 'fight') {
    if (e.kind === 'gang') say(e, best === P || mates.includes(best) ? 'gangYou' : best.kind && ZK[best.kind] ? 'gangZ' : best.crew ? 'gangWar' : 'gangCop');
    else say(e, best.kind && ZK[best.kind] ? 'fightZ' : 'copGo');
  }
}
// the moves that are not fighting: hang about the turf (in a loose ring, facing in), go after the player, close in on a raid
function gangMove(e, dt) {
  if (e.state === 'hang') {
    const c = e.crew, n = Math.max(1, c.members.length), a = e.slot / n * TAU + 0.4, rad = c.brawl ? 70 + (e.slot % 3) * 55 : 16;
    let hx = c.x + Math.cos(a) * rad, hy = c.y + Math.sin(a) * rad;
    // a place in the ring that falls on the road: stand on the other side of the ring, or at its middle
    if (!c.brawl) {
      const key = c.x + ',' + c.y;
      if (e._hk !== key) { e._hk = key; e._hs = !onRoadway(hx, hy) ? 1 : !onRoadway(c.x * 2 - hx, c.y * 2 - hy) ? -1 : 0; }
      hx = c.x + (hx - c.x) * e._hs; hy = c.y + (hy - c.y) * e._hs;
    }
    if (allyGoTo(e, hx, hy, dt, 6)) { e.a += wrapAng(Math.atan2(c.y - e.y, c.x - e.x) - e.a) * Math.min(1, dt * 2); e.vx = e.vy = 0; }
  } else if (e.state === 'hunt') navigate(e, P.x, P.y, e.spd, dt);
  else if (e.state === 'raid' && e.clash) { const g = gangAlive(e.clash.members)[0]; if (g) navigate(e, g.x, g.y, e.spd * 0.9, dt); }
  else if (e.state === 'raid' && e.riot) allyGoTo(e, BRAWL.x + Math.cos(e.phase) * 50, BRAWL.y + Math.sin(e.phase) * 50, dt, 20);
  else if (e.state === 'flee') brawlFleeMove(e, dt);
}

/* ---------- getting hit (bullets and blades from 6-combat) ---------- */
// bullets: gang members are hit by everyone but their own; raiders by the gang and the player;
// teammates and soldiers by the gang
function gangRayTargets(owner, test) {
  // a friendly crew's shots (owner 'mate') pass its own members; a rival's shots can hit them
  if (owner !== 'gang') for (const e of gangers) if (e.state !== 'down' && !e.inCar && !(owner === 'mate' && friendlyCrew(e.crew))) test('ally', e, e.x, e.y, 7);
  // a gang's shots hit the player's gang, and the crew the shooter is at war with (GANG.shooter: set by allyFight)
  const war = GANG.shooter && GANG.shooter.war;
  if (owner === 'gang') for (const e of gangers) if (e.state !== 'down' && !e.inCar && (friendlyCrew(e.crew) || (war && e.crew === war) || brawlHits(GANG.shooter, e.crew))) test('ally', e, e.x, e.y, 7);
  // the player's own gang in the big war fights the troops sent in too
  if (owner === 'mate' && GANG.shooter && GANG.shooter.brawl) for (const list of [soldiers, raiders]) for (const e of list) if (e.riot && e.state !== 'down') test('ally', e, e.x, e.y, 7);
  if (owner === 'gang' || owner === 'player') for (const e of raiders) if (e.state !== 'down') test('ally', e, e.x, e.y, 7);
  if (owner === 'gang') for (const list of [mates, soldiers]) for (const e of list) if (e.state !== 'down' && !e.inCar && !(e.z > 0)) test('ally', e, e.x, e.y, 7);
  // the base by day: the guards shoot the intruder's team, and can be shot back
  if (owner === 'army') for (const e of mates) if (e.state !== 'down' && !e.inCar) test('ally', e, e.x, e.y, 7);
  if (ARMY.hostile && (owner === 'player' || owner === 'mate')) for (const e of soldiers) if (e.post && !e.riot && e.state !== 'down') test('ally', e, e.x, e.y, 7);
}
function gangHurt(e, dmg, dx, dy, owner) {
  const was = e.state;
  hurtAlly(e, dmg, dx, dy);
  if (owner === 'player' || owner === 'mate') {
    if (e.crew && e.crew.brawl) { if (e.state === 'down' && was !== 'down') brawlPlayerKill(e); if (!friendlyCrew(e.crew)) gangProvoke(e.crew); }
    else if (e.crew) { gangProvoke(e.crew); if (owner === 'player' && e.state === 'down') crime('shootped'); }
    if (e.kind === 'police' && owner === 'player') crime('shootpolice');
  }
}
function gangMelee(owner, inArc, ca, sa, w) {
  let hit = false;
  const me = owner === 'player' || owner === 'mate';
  if (owner !== 'gang') for (const e of gangers) if (e.state !== 'down' && !e.inCar && !(owner === 'mate' && friendlyCrew(e.crew)) && inArc(e.x, e.y, 6)) { gangHurt(e, w.dmg * 0.7, ca, sa, owner); hit = true; }
  if (me) for (const e of raiders) if (e.state !== 'down' && inArc(e.x, e.y, 6)) { gangHurt(e, w.dmg * 0.6, ca, sa, owner); hit = true; }
  if (owner === 'gang') {
    const war = GANG.shooter && GANG.shooter.war;
    if (war) for (const e of war.members) if (e.state !== 'down' && inArc(e.x, e.y, 6)) { hurtAlly(e, w.dmg * 0.6, ca, sa); hit = true; }
    if (GANG.shooter && GANG.shooter.brawl) for (const e of gangers) if (e.state !== 'down' && !e.inCar && brawlHits(GANG.shooter, e.crew) && inArc(e.x, e.y, 6)) { hurtAlly(e, w.dmg * 0.6, ca, sa); hit = true; }
    if (playerTargetable() && inArc(P.x, P.y, 6)) { hurtPlayer(w.dmg * 0.3, Math.atan2(-sa, -ca)); bleed(P.x, P.y, ca, sa, 3); hit = true; }
    for (const list of [mates, soldiers, raiders]) for (const e of list) if (e.state !== 'down' && !e.inCar && !(e.z > 0) && inArc(e.x, e.y, 6)) { hurtAlly(e, w.dmg * 0.6, ca, sa); hit = true; }
    for (const o of cops) if (o.state !== 'down' && inArc(o.x, o.y, 6)) { hurtCop(o, w.dmg * 0.6, ca, sa, false); hit = true; }
  }
  return hit;
}

/* ---------- the police raid ---------- */
function startRaid(crew) {
  const units = [];
  for (let tries = 0; tries < 30 && units.length < 3; tries++) {
    // out of sight if possible; otherwise further off, running in
    const s = freeSpotNear(crew.x, crew.y, 200, 320, true) || (tries > 12 && (freeSpotNear(crew.x, crew.y, 280, 400, false) || freeSpotNear(P.x, P.y, 150, 300, false))); if (!s) continue;
    const e = makeAlly('police', s.x, s.y, copLook(), { hp: 110, max: 110, inf: true, spd: 124, state: 'raid', clash: crew });
    allyGive(e, pick(['pistol', 'pistol', 'smg', 'shotgun', 'rifle']));
    e.a = Math.atan2(crew.y - s.y, crew.x - s.x);
    units.push(e); raiders.push(e);
  }
  if (!units.length) return false;
  crew.clash = { units };
  say(units[0], 'copGo', true);
  // the patrol car they came in, lights flashing
  const s = freeSpotNear(units[0].x, units[0].y, 30, 70, false);
  if (s) { const v = makeVehicle('police', s.x, s.y, units[0].a, { role: 'parked', sleep: true }); v.siren = true; crew.clash.car = v; }
  if (dist(crew.x, crew.y, P.x, P.y) < 1200) toast('Cảnh sát đột kích băng ' + crew.def.name + '!', 3);
  return true;
}
function raidUpdate(crew) {
  const cl = crew.clash; if (!cl) return;
  const cops2 = gangAlive(cl.units), gang = gangAlive(crew.members);
  if (gang.length && cops2.length) return;
  if (!gang.length && cops2.length) say(cops2[0], 'copWin', true);
  else if (gang.length) { say(gang[0], 'gangWin', true); for (const u of cl.units) if (u.state !== 'down') { u.kind = 'leaver'; u.state = 'leave'; } }
  if (cl.car) cl.car.siren = false;
  for (const u of cl.units) u.clash = null;
  crew.clash = null;
}

/* ---------- per-frame update ---------- */
// a patrol car of the gang whose headquarters is H, somewhere on its turf out of sight
function spawnGangCar(H) {
  const def = H.def, type = pick(['sport', 'sport', 'sedan', 'moto', 'moto']);
  const col = type === 'moto' ? (def.cap === '#0f0f12' ? def.shirt : def.cap) : def.shirt;
  const v = spawnTraffic(H.x, H.y, 0, TURF_R, false, { type, role: 'gangpatrol', color: col });
  if (!v) return null;
  v.gangPatrol = GANG_DEFS.indexOf(def); v.home = H; v.tuned = true; v.ai.cruise *= 0.85;   // cruising slowly, showing off
  if (type === 'moto') v.rider = { shirt: def.shirt, helmet: def.cap };
  return v;
}
// the player took a gang's car: that gang's crews nearby come after the player (not the player's own gang)
function gangCarJacked(v) {
  const def = GANG_DEFS[v.gangPatrol]; v.gangPatrol = undefined;
  if (!def || GANG_DEFS[G.gang] === def) return;
  toast('Anh vừa cướp xe của băng ' + def.name + '!', 2.5);
  for (const c of GANG.crews) if (c.def === def && !c.brawl && dist(c.x, c.y, P.x, P.y) < 700) gangProvoke(c);
}
function gangsUpdate(dt) {
  if (G.state === 'title' || !P.active) return;
  hqUpdate(dt);
  warUpdate(dt);
  brawlUpdate(dt);
  // patrolling crews come and go around the camera: mostly inside a gang's turf (that gang's
  // crews), now and then one passing through elsewhere; fewer on zombie night
  GANG.spawnT -= dt;
  if (GANG.spawnT <= 0) {
    GANG.spawnT = rr(8, 16);
    const want = ZG.on ? 1 : gangTurf(cam.x, cam.y) ? 6 : 4;   // busier inside a turf
    if (GANG.crews.filter(c => !c.hq && !c.war && !c.brawl).length < want) {
      const s = gangSpot(cam.x, cam.y, 450, 850, true), H = s && gangTurf(s.x, s.y);
      // only on the streets of the city or the new east side (never on a bridge or out in the country)
      const town = s && s.x > 0 && (regionAtPoint(s.x, s.y) || (H && s.x < SPAN));
      if (town && dist(s.x, s.y, BASE.cx, BASE.cy) > 1000 && (H || Math.random() < 0.3)) spawnCrew(s.x, s.y, H ? H.def : pick(GANG_DEFS));
    }
  }
  // gang cars cruise the turf the camera is in (or near): tuned sports cars, saloons and bikes in
  // the gang's colours with loud pipes (growl: audioUpdate in 4-ui.js; pops and bangs: exhaustFx)
  GANG.carT -= dt;
  if (GANG.carT <= 0) {
    GANG.carT = rr(3, 6);
    // one that has driven off (far and out of sight) goes, so a new one can turn up on the turf
    for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v.gangPatrol !== undefined && v.driver === 'ai' && (dist(v.x, v.y, cam.x, cam.y) > 1000 || (v.home && dist(v.x, v.y, v.home.x, v.home.y) > TURF_R * 1.4)) && !inView(v.x, v.y, 80)) removeVehicle(k); }
    const H = gangTurf(cam.x, cam.y) || GANG_HQ.find(h => dist(h.x, h.y, cam.x, cam.y) < TURF_R + 500);
    const n = vehicles.filter(v => v.gangPatrol !== undefined && v.driver === 'ai' && !v.dead).length;
    if (H && n < (ZG.on ? Math.min(1, GANG.cars) : GANG.cars) && !BRAWL.on) spawnGangCar(H);
  }
  // now and then the police raid a crew near the player (not while the player is wanted, not on zombie night)
  GANG.clashT -= dt;
  if (GANG.clashT <= 0) {
    GANG.clashT = rr(70, 140);
    if (!ZG.on && G.stars === 0) {
      const c = GANG.crews.find(c => !c.clash && !c.brawl && c.hate <= 0 && gangAlive(c.members).length >= 2 && dist(c.x, c.y, P.x, P.y) < 1100);
      if (c) startRaid(c);
    }
  }
  const aimAt = typeof gunAiming === 'function' && gunAiming();
  for (let i = GANG.crews.length - 1; i >= 0; i--) {
    const c = GANG.crews[i], live = gangAlive(c.members);
    if (c.hate > 0) c.hate -= dt * (dist(c.x, c.y, P.x, P.y) > 800 ? 3 : 1);
    raidUpdate(c);
    // patrol: walk together to another corner of the turf, stop a while, move on
    if (!c.clash && !c.war && c.hate <= 0 && (c.moveT -= dt) <= 0) {
      c.moveT = rr(12, 22);
      let s = gangSpot(c.x, c.y, 140, 300, false);
      if (c.home && s && dist(s.x, s.y, c.home.x, c.home.y) > TURF_R) s = gangSpot(c.home.x, c.home.y, 120, TURF_R * 0.7, false);
      if (s) { c.x = s.x; c.y = s.y; }
    }
    // bumped into: the one walked into shoves back and the crew fights
    if (live.length && c.hate <= 0 && !friendlyCrew(c) && !P.car && P.active && !G.over && Math.hypot(P.vx, P.vy) > 45)
      for (const e of live) if (dist(e.x, e.y, P.x, P.y) < 15.5) { say(e, 'gangBump', true); e.a = Math.atan2(P.y - e.y, P.x - e.x); gangProvoke(c, 'bump'); break; }
    // the player close by: a look and a word; a gun on one of them: a warning, then a fight
    if (live.length && c.hate <= 0 && playerTargetable()) {
      let near = null, nd = 1e9;
      for (const e of live) { const d = dist(e.x, e.y, P.x, P.y); if (d < nd) { nd = d; near = e; } }
      if (nd < 45 && (c.look += dt) > 2.5) { c.look = -6; say(near, friendlyCrew(c) ? 'hqHi' : 'gangLook', true); }
      if (friendlyCrew(c)) continue;
      let aimed = false;
      if (aimAt) for (const e of live) { const d = dist(e.x, e.y, P.x, P.y); if (d < 220 && Math.abs(wrapAng(Math.atan2(e.y - P.y, e.x - P.x) - P.aim)) < 0.12 + 10 / d) aimed = true; }
      if (aimed) { if (c.warn <= 0) say(near, 'gangWarn', true); c.warn += dt; if (c.warn > 1.3) gangProvoke(c); } else c.warn = Math.max(0, c.warn - dt);
    }
    // gone: everyone down, or the whole crew far away and out of sight
    const far = !c.brawl && c.members.every(e => dist(e.x, e.y, cam.x, cam.y) > 2000 && !inView(e.x, e.y, 40));
    if ((!live.length && !c.members.some(e => e.state === 'down')) || far) {
      for (const e of c.members) e.gone = true;
      if (c.clash) { for (const u of c.clash.units) u.clash = null; c.clash = null; }
      if (c.war) { c.war.war = null; c.war = null; }
      GANG.crews.splice(i, 1);
    }
  }
  for (const list of [gangers, raiders]) for (let k = list.length - 1; k >= 0; k--) {
    const e = list[k];
    if (!e.gone && !e.inCar) {
      const was = e.state;
      allyStep(e, dt);
      // a fallen gang member drops something worth picking up
      if (e.state === 'down' && was !== 'down' && e.crew) {
        const r = Math.random();
        if (r < 0.35) ITEMS.push({ kind: 'ammo', x: e.x, y: e.y, t: 0, drop: true, life: 25 });
        else if (r < 0.55 && e.weapon !== 'fist') ITEMS.push({ kind: e.weapon, x: e.x, y: e.y, t: 0, drop: true, life: 25 });
      }
    }
    if (e.gone || (e.kind === 'leaver' && dist(e.x, e.y, cam.x, cam.y) > 2000)) list.splice(k, 1);
  }
  // nobody stands inside anybody else
  const all = gangers.concat(raiders).filter(e => e.state !== 'down' && !e.inCar);
  for (let a = 0; a < all.length; a++) {
    const A = all[a];
    if (!P.car) separate(A, P, 13);
    for (let b = a + 1; b < all.length; b++) { const B = all[b]; if (Math.abs(A.x - B.x) < 13 && Math.abs(A.y - B.y) < 13) separate(A, B, 13); }
  }
}

/* ---------- drawing ---------- */
function drawGangs3() {
  const dq = QB.decN, shadowA = 0.5 - R3.night * 0.18;
  for (const list of [gangers, raiders]) for (const e of list) {
    if (e.inCar || !inView(e.x, e.y, 30)) continue;
    const down = e.state === 'down', moving = Math.hypot(e.vx, e.vy) > 8;
    const o = Object.assign(heldWeapon(down || (e.state === 'hang' && !e.crew.clash) ? null : e.weapon, e.swingT / 0.24), { cap: true, capCol: e.crew ? e.crew.def.cap : '#1b2742', emo: down ? 'sad' : e.state === 'fight' || e.state === 'hunt' ? 'angry' : 'calm' });
    o.fall = fallOf(e, down); if (e.crouch && !down) o.crouch = true;
    if (o.gun) o.up = raiseGun(e, !!e.tgt || e.fireCD > 0);
    person(e.look, e.x, e.y, e.a, down ? 'down' : 'walk', e.phase, moving && !down, o);
    qPush(dq, e.x, 0.5, e.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, shadowA);
  }
}
function drawGangTags(c) {
  drawHQTags(c);
  for (const crew of GANG.crews) {
    // the gang's name over the crew, a health bar over members that are after the player
    const live = gangAlive(crew.members);
    if (!live.length) continue;
    const e0 = live[0];
    if (inView(e0.x, e0.y, 20)) { const p = project(e0.x, 34, e0.y, _pp); if (p && p.w < 900) tagPill((crew.hate > 0 ? '⚠ ' : crew.war ? '⚔ ' : '') + 'Băng ' + crew.def.name, p.x, p.y - 14, crew.def.tag, false); }
    if (crew.hate > 0) for (const e of live) {
      if (!inView(e.x, e.y, 20)) continue;
      const p = project(e.x, 27, e.y, _pp); if (!p || p.w > 1100) continue;
      const w = 26; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(p.x - w / 2, p.y, w, 4); c.fillStyle = '#ff4b5c'; c.fillRect(p.x - w / 2, p.y, w * clamp(e.hp / e.max, 0, 1), 4);
    }
  }
  for (const list of [gangers, raiders]) for (const e of list) {
    if (!(e.sayT > 0) || !e.say || e.inCar || !inView(e.x, e.y, 20)) continue;
    const p = project(e.x, 27, e.y, _pp); if (!p || p.w > 900) continue;
    c.globalAlpha = Math.min(1, e.sayT * 2); tagPill(e.say, p.x, p.y - 24, e.crew ? e.crew.def.tag : '#4dabf7', true); c.globalAlpha = 1;
  }
}
