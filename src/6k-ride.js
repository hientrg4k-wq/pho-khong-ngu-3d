/* =====================================================================
   Fighting from vehicles, and the team riding along.
   - The player shoots out of the window while driving (any gun, aimed by
     itself at the nearest foe in range, else where the camera looks), or
     swings a blade at someone beside a motorbike (carCombat).
   - Teammates (đàn em) ride in the player's car (matesCar in 6b-allies.js):
     on a bike the one on the back shows (v.passenger.mate), and they fire
     (or swing, on a bike) at foes on the way (mateDriveBy).
   - Teammates left behind (the player's ride is full or drove off) take a
     car of their own: an empty one parked close by, else one of the gang's
     out of sight, and follow the player in it, firing from the windows,
     getting out where the player gets out (RIDE).
   - Orders for that car (G while driving, rideCmd): BÁM SAU (just behind),
     ĐI TRƯỚC (out in front, clearing the way), TẤN CÔNG (after the nearest
     foe: cutting in ahead of a foe's car to ram it, or pulling up by foes on
     foot, the riders shooting all the way).
   ===================================================================== */
const RIDE = { v: null, waitT: 0, startT: 0, cmd: 0, tgt: null, tgtT: 0 };
const RIDE_CMDS = [
  { k: 'follow', name: 'BÁM SAU', say: 'Bám sau đại ca!', col: '#5be38a' },
  { k: 'lead', name: 'ĐI TRƯỚC', say: 'Để em mở đường!', col: '#5bc0ff' },
  { k: 'attack', name: 'TẤN CÔNG', say: 'Lên! Chặn đầu nó!', col: '#ff6b5c' },
];
const RIDE_SEATS = v => v.type === 'moto' ? 2 : v.type === 'bus' ? 0 : 4;

/* ---------- a spot on a street lane ---------- */
// on a lane r0–r1 from (x, y), out of sight if possible (outOfSight: only out of sight), facing along the road
function roadSpot(x, y, r0, r1, kind, outOfSight) {
  const cand = [];
  for (const e of edges) {
    if (e.land || e.noTraffic || e.bridge) continue;
    const d = dist((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, x, y);
    if (d > r0 && d < r1) cand.push(e);
  }
  for (let pass = 0; pass < (outOfSight ? 1 : 2); pass++) for (let tries = 0; tries < 30 && cand.length; tries++) {
    const e = cand[Math.floor(Math.random() * cand.length)], fwd = Math.random() < 0.5, A = nodes[fwd ? e.a : e.b], B = nodes[fwd ? e.b : e.a];
    const L = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / L, dy = (B.y - A.y) / L, u = rr(0.3, 0.7), off = kind === 'moto' ? 30 : LANE;
    const sx = A.x + (B.x - A.x) * u - dy * off, sy = A.y + (B.y - A.y) * u + dx * off;
    if ((pass === 0 && inView(sx, sy, 90)) || anyVehicleNear(sx, sy, 60) || solidAt(sx, sy)) continue;
    return { x: sx, y: sy, a: Math.atan2(dy, dx) };
  }
  return null;
}

/* ---------- the player fighting from a vehicle ---------- */
// what is worth shooting at from the car: zombies, a gang after the player (or a rival gang of the
// player's), the police when wanted, and the cars bringing gang backup or hunting the player
function carFoes() {
  const out = [];
  for (const z of zombies) if (z.state !== 'dead') out.push(z);
  for (const g of gangers) if (!g.inCar && g.state !== 'down' && g.state !== 'surrender' && g.state !== 'run' && (gangHostile(g) || rivalCrew(g.crew))) out.push(g);
  if (G.stars > 0) { for (const o of cops) if (o.state !== 'down') out.push(o); for (const r of raiders) if (r.state !== 'down') out.push(r); }
  for (const v of TURF.cars) if (!v.dead && v.riders.length && v.backup.hate > 0) out.push(v);
  for (const v of vehicles) if ((v.hunting || (v.biker && v.biker.crew && v.biker.crew.hate > 0 && v.riders.length)) && !v.dead) out.push(v);
  return out;
}
// the nearest foe in range with a clear line, ones ahead of the camera first
function carTarget(v, R) {
  let best = null, bs = Infinity;
  for (const t of carFoes()) {
    if (t === v) continue;
    const d = dist(v.x, v.y, t.x, t.y); if (d > R) continue;
    const off = Math.abs(wrapAng(Math.atan2(t.y - v.y, t.x - v.x) - CAM.yaw));
    const s = d * (1 + off * 0.35);
    if (s < bs && hasLOS(v.x, v.y, t.x, t.y)) { bs = s; best = t; }
  }
  return best;
}
const canCarAttack = () => { const v = P.car, w = WEAP[P.weapon]; return !!v && !v.dead && P.weapon !== 'fist' && (!w.melee || (w.blade && v.type === 'moto')); };
function carCombat(dt, c) {
  P.aiming = false; P.gunUp = 0; P.fireQ = 0; P.crouch = false; P.cover = null;
  const v = P.car, w = WEAP[P.weapon];
  if (!c.fire || P.fireCD > 0 || !canCarAttack() || G.over || P.downT > 0) return;
  if (w.melee) {
    // a swing at whoever is beside the bike
    const t = carTarget(v, w.reach + 22), ang = t ? Math.atan2(t.y - v.y, t.x - v.x) : v.a + Math.PI / 2;
    P.swingT = 0.24; P.fireCD = w.rate * 1.15; P.carAng = ang;
    meleeHit(v.x, v.y, ang, Object.assign({}, w, { reach: w.reach + 10 }), 'player');
    G.carHits = (G.carHits || 0) + 1;
    return;
  }
  if (!(P.ammo[P.weapon] > 0)) { autoSwitch(); return; }
  if (w.throw) {
    // a bottle out of the window (or off the bike) at the nearest foe, or straight out to the side
    const t = carTarget(v, w.range * 0.9), ang = t ? Math.atan2(t.y - v.y, t.x - v.x) : CAM.yaw;
    P.ammo[P.weapon]--; P.swingT = 0.3; P.carAng = ang; P.fireCD = w.rate * 1.2;
    throwBottle(v.x, v.y, ang, w, 'player', t ? dist(v.x, v.y, t.x, t.y) : w.range * 0.7, 0, v);
    G.carShots = (G.carShots || 0) + 1;
    if (P.ammo[P.weapon] === 0) { toast('Hết ' + w.name.toLowerCase()); autoSwitch(); }
    return;
  }
  const t = carTarget(v, Math.min(w.range * 0.85, 360));
  const ang = t ? Math.atan2(t.y - v.y, t.x - v.x) : CAM.yaw, r = Math.max(v.d.L, v.d.W) / 2 + 4;
  // a shaky hand from a moving car: more spread, more on a bike
  const spread = (w.spread || 0.03) * 1.5 + (v.type === 'moto' ? 0.015 : 0) + Math.min(0.03, Math.abs(v.vf) / 20000);
  P.ammo[P.weapon]--; P.shotT = G.t; P.carAng = ang; P.fireCD = w.rate * 1.2;
  shoot(v.x + Math.cos(ang) * r, v.y + Math.sin(ang) * r, ang, Object.assign({}, w, { spread }), 'player');
  netShot(ang, WORDER.indexOf(P.weapon)); crime('gunfire');
  G.carShots = (G.carShots || 0) + 1;
  if (P.ammo[P.weapon] === 0) { toast('Hết đạn ' + w.name.toLowerCase()); autoSwitch(); }
}

/* ---------- orders for the team's car ---------- */
function rideCmd() {
  if (!mates.length) { toast(IN.touch ? 'Chưa có đàn em: đứng sát một người rồi chạm ĐỘI để rủ' : 'Chưa có đàn em: đứng sát một người rồi nhấn G để rủ'); return; }
  RIDE.cmd = (RIDE.cmd + 1) % RIDE_CMDS.length; RIDE.tgt = null; RIDE.tgtT = 0;
  const C = RIDE_CMDS[RIDE.cmd], R = RIDE.v;
  const sp = (R && mates.find(m => m.inCar === R)) || mates.find(m => m.state !== 'down');
  if (sp) say(sp, C.say, true);
  if (R && R.ai) { R.ai.cpts = null; R.ai.pathT = 0; }
  toast('Xe đàn em: ' + C.name + (R ? '' : ' (khi đàn em đi xe riêng)') + (IN.touch ? ' · chạm ĐỘI để đổi lệnh' : ' · nhấn G để đổi lệnh'), 3);
  sfxPickup();
}
const rideCmdKey = () => RIDE_CMDS[RIDE.cmd].k;
const foeGone = t => !t || t.dead || t.state === 'dead' || t.state === 'down' || (t.d && vehicles.indexOf(t) < 0);
// what the team's car goes after: the nearest foe round the player, a foe's car first
function rideFoe(R, pv) {
  RIDE.tgtT -= 1 / 60;
  const t = RIDE.tgt;
  if (!foeGone(t) && dist(t.x, t.y, pv.x, pv.y) < 900 && RIDE.tgtT > 0) return t;
  RIDE.tgtT = 1; RIDE.tgt = null;
  let bs = 650;
  for (const f of carFoes()) {
    if (f === R || f === pv || foeGone(f)) continue;
    const d = dist(f.x, f.y, pv.x, pv.y), s = d * (f.d ? 0.6 : 1);
    if (d < 650 && s < bs) { bs = s; RIDE.tgt = f; }
  }
  return RIDE.tgt;
}
// a point on open ground ahead of the player's car (closer in if the far one is inside a wall)
function rideAhead(pv) {
  const ahead = 110 + Math.min(220, Math.abs(pv.vf) * 0.6);
  for (const k of [1, 0.65, 0.4]) {
    const x = pv.x + Math.cos(pv.a) * ahead * k, y = pv.y + Math.sin(pv.a) * ahead * k;
    if (!solidAt(x, y) && clearPath(pv.x, pv.y, x, y)) return { x, y };
  }
  return { x: pv.x + Math.cos(pv.a) * 40, y: pv.y + Math.sin(pv.a) * 40 };
}

/* ---------- teammates in their own car, following the player ---------- */
function rideRelease(v, out) {
  // everyone out round the car; the car stays parked there
  for (const m of mates) if (m.inCar === v) {
    const s = freeSpotNear(v.x, v.y, v.d.L / 2 + 8, v.d.L / 2 + 36, false) || { x: v.x, y: v.y };
    m.inCar = null; m.x = s.x; m.y = s.y; m.vx = m.vy = 0; m.path = null; m.state = 'idle'; m.thinkT = 0;
    if (out) hurtAlly(m, m.max * 0.5, rr(-1, 1), rr(-1, 1));
  }
  for (const m of mates) if (m.boardV === v) m.boardV = null;
  v.mateCar = false; v.keep = false; v.passenger = null;
  if (v.driver === 'ai') { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; }
  if (RIDE.v === v) RIDE.v = null;
}
function rideGo(v) {
  const riders = mates.filter(m => m.inCar === v);
  v.driver = 'ai'; v.sleep = false; v.role = 'matecar'; v.keep = true;
  v.ai = { kind: 'goto', T: { x: P.x, y: P.y, near: 60 }, via: [], aggr: 0.92, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
  if (v.type === 'moto' && riders[0]) { v.rider = { shirt: riders[0].look.shirt, helmet: riders[0].capCol || '#e8e4da' }; v.passenger = riders[1] ? { shirt: riders[1].look.shirt, helmet: riders[1].capCol || '#e8e4da', mate: riders[1] } : null; }
  if (riders[0]) say(riders[0], 'Đi thôi, theo đại ca!', true);
}
function rideUpdate(dt) {
  const pv = P.car && !P.car.dead ? P.car : null;
  let R = RIDE.v;
  // the player took the team's car: it is simply the player's car now
  if (R && R === P.car) { R.mateCar = false; R.keep = false; RIDE.v = null; R = null; }
  if (R && vehicles.indexOf(R) < 0) { for (const m of mates) if (m.inCar === R) { m.inCar = null; m.x = P.x + rr(-30, 30); m.y = P.y + rr(-30, 30); } RIDE.v = null; R = null; }
  if (R) {
    if (R.dead) { rideRelease(R, true); return; }
    const riders = mates.filter(m => m.inCar === R), boarding = mates.filter(m => m.boardV === R);
    if (!R.ai) {
      // waiting for the others to get in (not for ever)
      RIDE.startT += dt;
      if (riders.length && (!boarding.length || RIDE.startT > 7)) { for (const m of boarding) m.boardV = null; rideGo(R); }
      else if (!riders.length && !boarding.length) rideRelease(R);
      return;
    }
    if (!riders.length) { rideRelease(R); return; }
    // follow just behind the player's ride (or go ahead, or after a foe, as ordered), or drive up to the player on foot and get out
    const tg = pv || P, back = pv ? 55 + pv.d.L / 2 : 0, cmd = pv ? rideCmdKey() : 'follow';
    R.ai.T.x = tg.x - Math.cos(tg.a || 0) * back; R.ai.T.y = tg.y - Math.sin(tg.a || 0) * back; R.ai.T.near = pv ? 45 : 70;
    R.ai.aggr = cmd === 'follow' ? 0.92 : 1;
    R.mode = cmd;
    R.ai.ram = null;
    if (cmd === 'lead') {
      // still behind the player's car: by it on one side first (not into its back), then out in front
      const ca = Math.cos(pv.a), sa = Math.sin(pv.a), f = (R.x - pv.x) * ca + (R.y - pv.y) * sa, side = (R.x - pv.x) * -sa + (R.y - pv.y) * ca;
      if (f < pv.d.L / 2 + R.d.L / 2) {
        let sd = side >= 0 ? 1 : -1;
        const off = (pv.d.W + R.d.W) / 2 + 12, at = Math.max(f + 70, -20);
        if (solidAt(pv.x + ca * at - sa * off * sd, pv.y + sa * at + ca * off * sd)) sd = -sd;
        R.ai.T.x = pv.x + ca * at - sa * off * sd; R.ai.T.y = pv.y + sa * at + ca * off * sd; R.ai.T.near = 12;
      } else { const q = rideAhead(pv); R.ai.T.x = q.x; R.ai.T.y = q.y; R.ai.T.near = 40; }
    }
    else if (cmd === 'attack') {
      const f = rideFoe(R, pv);
      if (f && f.d) {
        // a foe's car: aim just ahead of it to cut it off and ram it
        const lead = Math.min(0.7, dist(R.x, R.y, f.x, f.y) / 400);
        R.ai.T.x = f.x + (f.vx || 0) * lead + Math.cos(f.a) * 25; R.ai.T.y = f.y + (f.vy || 0) * lead + Math.sin(f.a) * 25; R.ai.T.near = 8;
        R.ai.ram = f;   // flat out into it: not something to steer round (aiPro)
      } else if (f) { R.ai.T.x = f.x; R.ai.T.y = f.y; R.ai.T.near = 85; }
      R.mode = f ? 'attack' : 'follow';
    }
    if (pv) R.ai.arrived = false;
    const d = dist(R.x, R.y, tg.x, tg.y);
    if (!pv && (R.ai.arrived || (d < 110 && Math.abs(R.vf) < 30))) { rideRelease(R); return; }
    // fallen far behind out of sight: on to a road nearer the player, out of sight too
    if (d > 900 && !inView(R.x, R.y, 60)) {
      const s = roadSpot(tg.x, tg.y, 250, 520, R.type, true);
      if (s) { R.x = s.x; R.y = s.y; R.a = s.a; R.vx = R.vy = R.w = 0; R.ai.cpts = null; R.ai.pathT = 0; for (const m of riders) { m.x = s.x; m.y = s.y; } }
    }
    return;
  }
  // the player drives and some of the team are left behind
  const left = pv ? mates.filter(m => !m.inCar && m.state !== 'down' && !m.hold && !m.boardV) : [];
  const away = left.filter(m => dist(m.x, m.y, pv.x, pv.y) > 90);
  if (!away.length) { RIDE.waitT = 0; return; }
  RIDE.waitT += dt;
  if (RIDE.waitT < 0.8) return;
  // 1. an empty car parked close by: they walk over and get in
  let car = null, bd = 240;
  for (const v of vehicles) {
    if (v === pv || v.driver || v.dead || v.wreck || v.upside || v.type === 'bus' || v.mission || v.jacked || v.riders) continue;
    const d = dist(v.x, v.y, away[0].x, away[0].y); if (d < bd) { bd = d; car = v; }
  }
  if (car) {
    const n = Math.min(away.length, RIDE_SEATS(car));
    for (let k = 0; k < n; k++) { away[k].boardV = car; away[k].thinkT = 0; away[k].hold = null; }
    RIDE.v = car; RIDE.startT = 0; RIDE.waitT = 0; car.mateCar = true; car.keep = true; car.sleep = false;
    say(away[0], 'Lấy xe kia, theo đại ca!', true);
    return;
  }
  // 2. none: once they are out of sight (or after a while), a car of their own turns up for them out of sight
  if (RIDE.waitT < 5 && away.some(m => inView(m.x, m.y, 20))) return;
  const g = away[0].gang >= 0 ? GANG_DEFS[away[0].gang] : null, kind = away.length > 1 ? 'sedan' : pv.type === 'moto' ? 'moto' : 'sedan';
  const s = roadSpot(pv.x, pv.y, 220, 520, kind, false); if (!s) return;
  const v = makeVehicle(kind, s.x, s.y, s.a, { driver: null, role: 'matecar', color: g ? (kind === 'moto' ? g.cap : g.shirt) : undefined });
  if (g) v.tuned = true;
  const n = Math.min(away.length, RIDE_SEATS(v));
  for (let k = 0; k < n; k++) { const m = away[k]; m.inCar = v; m.x = v.x; m.y = v.y; m.hold = null; m.tgt = null; }
  v.mateCar = true; RIDE.v = v; RIDE.waitT = 0; rideGo(v);
}
