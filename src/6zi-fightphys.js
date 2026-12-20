'use strict';
/* ---------- vật lý khi đánh nhau (người dùng yêu cầu: áp dụng định luật vật lý đời thật) ----------
   Units: 1 game unit = 10 cm, so speeds are in u/s (10 u/s = 1 m/s), g = 98 u/s², masses in kg,
   momentum (xung lượng) in kg·u/s.
   - Newton 2 / xung lượng: a blow gives the one hit Δv = J / m. A light person flies further than a
     heavy one; the tank zombie barely moves, the zombie king not at all.
   - Động lượng của người đánh: a running punch carries part of the attacker's own momentum (FP_BODY).
   - Newton 3: hitting someone heavier pushes the attacker back (recoil).
   - Đạn: a bullet's momentum is tiny (8 g × 360 m/s), so being shot does not throw anyone (the films lie).
   - Thăng bằng: Δv over FP_STAG and the person stumbles (cannot hit back for a moment), over FP_FALL
     they go down.
   - Ma sát: a stumbling or sliding body slows by μ·g (μ by the ground: road, dirt, snow; less when wet).
   - Va tường: sliding into a wall turns the kinetic energy ½mv² into damage; it bounces back a little.
   - Va người: a body thrown into another shares its momentum (va chạm, hệ số đàn hồi FP_REST), so it
     can knock that one down too.
   - Nổ: the blast's push falls off with distance like 1 / (1 + (d/r0)²).
   fpHit is called from hurtAlly, hurtCop, hurtZombie, hurtPlayer; fpBlast from blastAt; fpUpdate
   each step after combatWorldUpdate. FIGHTPHYS.on = false turns it off (old pushes stay off too). */
const G_ACC = 98, FP_STAG = 9, FP_FALL = 34, FP_WALL = 26, FP_REST = 0.3, FP_BODY = 0.25;
const FP_MASS = { walker: 65, runner: 55, tank: 140, king: 400 };
// the striking part: effective mass (kg) × speed (u/s) of the fist / blade / shaft
const FP_STRIKE = { fist: [6, 220], sword: [4, 330], spear: [9, 240], machete: [5, 300], pigknife: [9, 250], bottle: [2, 200] };
const FP_ZSTRIKE = { walker: 1200, runner: 1000, tank: 2400, king: 2500 };   // a bite and a shove: it staggers, it does not throw down (the stomp and the roar do that)
const FIGHTPHYS = { on: true, falls: 0, slams: 0, bumps: 0, stags: 0 };
let FP_SRC = null, FP_NOPUSH = false;

function fpMass(e) {
  if (e === P) return 75;
  if (FP_MASS[e.kind]) return FP_MASS[e.kind];
  if (e.boss) return 95;
  if (e.look && e.look.kid) return 35;
  return 70;
}
// μ of the ground under someone: stumbling feet brake poorly (0.3), a body on the ground slides at 0.5
function fpMu(e, lying) {
  const s = surfaceAt(e.x, e.y);
  let k = s === SURF.snow ? 0.3 : s === SURF.dirt ? 0.85 : 1;
  if (G.wet > 0.2 && s !== SURF.dirt) k *= 1 - 0.3 * G.wet;
  return (lying ? 0.5 : 0.3) * k;
}
// who struck (meleeHit only has the place): the fighter standing there
function fpSrc(x, y, w, owner) {
  let a = null;
  if (owner === 'player') a = P;
  else for (const list of [gangers, mates, soldiers, raiders, cops]) { for (const e of list) if (Math.abs(e.x - x) < 0.6 && Math.abs(e.y - y) < 0.6) { a = e; break; } if (a) break; }
  return { w, a };
}
// the momentum a blow carries along (dx, dy)
function fpBlowJ(dx, dy) {
  const S = FP_SRC, k = S && S.w ? Object.keys(WEAP).find(n => WEAP[n] === S.w) : 'fist';
  const st = FP_STRIKE[k] || (S && S.w && S.w.blade ? FP_STRIKE.machete : FP_STRIKE.fist);
  let J = st[0] * st[1];
  const a = S && S.a;
  if (a) { const along = (a.vx || 0) * dx + (a.vy || 0) * dy; if (along > 0) J += FP_BODY * fpMass(a) * along; }
  return J;
}
function fpIsAlly(e) { return e.kind === 'mate' || e.kind === 'gang' || e.kind === 'police' || e.kind === 'soldier' || e.kind === 'leaver' || mates.includes(e) || gangers.includes(e); }
// give e the momentum (jx, jy): stumble, fall, or only a nudge
function fpPush(e, jx, jy) {
  if (!FIGHTPHYS.on || !e) return 0;
  const m = fpMass(e), dvx = jx / m, dvy = jy / m, dv = Math.hypot(dvx, dvy);
  if (dv < 0.05) return 0;
  if (e === P) {
    if (P.car || !P.active) return dv;
    if (dv > FP_FALL && !(P.downT > 0) && !(P.fpNoFall > G.t)) { FIGHTPHYS.falls++; knockPlayer(dvx / dv, dvy / dv, dv); P.downT = clamp(0.6 + dv / 90, 0.8, 2); P.fpNoFall = G.t + P.downT + 2; }   // just up: braced for a moment
    else { P.fpx = (P.fpx || 0) + dvx; P.fpy = (P.fpy || 0) + dvy; if (dv > FP_STAG) { P.fpT = 0.15 + dv / 120; FIGHTPHYS.stags++; } }
    return dv;
  }
  if (FP_MASS[e.kind] && zombies.includes(e)) {   // zombies: their own stun slide uses z.vx
    if (e.state === 'dead') { e.vx += dvx; e.vy += dvy; return dv; }
    e.vx += dvx; e.vy += dvy;
    if (dv > FP_STAG && !zHeavy(e)) { e.state = 'stun'; e.stunT = Math.max(e.stunT || 0, 0.15 + dv / (dv > FP_FALL ? 40 : 120)); }
    return dv;
  }
  if (e.inCar) return dv;
  if (e.state === 'down') { e.vx = (e.vx || 0) + dvx; e.vy = (e.vy || 0) + dvy; return dv; }
  const isPed = peds.includes(e);
  if (dv > FP_FALL) {
    FIGHTPHYS.falls++;
    if (isPed) { knockPed(e, null, dvx / dv, dvy / dv, dv); return dv; }
    if (fpIsAlly(e) && !cops.includes(e)) { e.knockT = clamp(0.7 + dv / 70, 1, 2.4); e.vx = dvx; e.vy = dvy; e.fpx = e.fpy = 0; voxHurt(e, 'hit'); return dv; }
  }
  e.fpx = (e.fpx || 0) + dvx; e.fpy = (e.fpy || 0) + dvy;
  if (dv > FP_STAG) {
    FIGHTPHYS.stags++; e.fpT = Math.max(e.fpT || 0, 0.15 + dv / 110);
    if (e.fireCD !== undefined) e.fireCD = Math.max(e.fireCD, e.fpT);
    if (e.swingT !== undefined) e.swingT = Math.max(e.swingT, e.fpT);
  }
  return dv;
}
// a hit landed on e from direction (dx, dy) (unit): from hurtAlly / hurtCop / hurtZombie
function fpHit(e, dmg, dx, dy) {
  if (!FIGHTPHYS.on || FP_NOPUSH) return;
  if (MELEE_NOW) {
    const J = fpBlowJ(dx, dy);
    fpPush(e, dx * J, dy * J);
    // Newton 3: the attacker feels it, more so against someone heavier
    const a = FP_SRC && FP_SRC.a;
    if (a && a !== e) { const ma = fpMass(a), mt = fpMass(e); if (mt > ma) fpPush(a, -dx * J * 0.5 * (mt - ma) / mt, -dy * J * 0.5 * (mt - ma) / mt); }
  } else {
    // a bullet or a bottle: real momentum is small (≈ 1 kg·u/s per point of damage)
    const J = Math.min(400, dmg * 1.2);
    fpPush(e, dx * J, dy * J);
  }
}
// the player hit in melee (by a gang member, a mate's swing...) or by a zombie
function fpHitPlayer(dx, dy, J) {
  if (!FIGHTPHYS.on || FP_NOPUSH) return;
  if (J === undefined) J = fpBlowJ(dx, dy);
  fpPush(P, dx * J, dy * J);
}
// an explosion at (x, y): everyone near is pushed away
function fpBlast(x, y) {
  if (!FIGHTPHYS.on) return;
  const push = e => {
    const d = dist(x, y, e.x, e.y); if (d > 220 || d < 0.01) return;
    const J = 9000 / (1 + (d / 40) * (d / 40));
    fpPush(e, (e.x - x) / d * J, (e.y - y) / d * J);
  };
  for (const list of [mates, gangers, soldiers, raiders, cops]) for (const e of list) if (!e.inCar) push(e);
  for (const z of zombies) if (z.kind !== 'king') push(z);
}

/* ---------- each step: stumbling, sliding, walls and bodies ---------- */
function fpMoving(e) {
  if (e.knockT > 0 || e.state === 'down') return [e.vx || 0, e.vy || 0, true];
  return [e.fpx || 0, e.fpy || 0, false];
}
function fpSlam(e, vn) {
  // ½ m v² into the wall (kg·u²/s² → hit points /2400)
  const dmg = 0.5 * fpMass(e) * vn * vn / 2400; FIGHTPHYS.slams++;
  FP_NOPUSH = true;
  try {
    if (e === P) hurtPlayer(dmg * 0.5);
    else if (cops.includes(e) && e.state !== 'down') hurtCop(e, dmg, 0, 0, false);
    else if (fpIsAlly(e) && e.state !== 'down') hurtAlly(e, dmg, 0, 0);
  } finally { FP_NOPUSH = false; }
  if (inView(e.x, e.y, 30)) puff(e.x, e.y, '#d8d2c4');
}
function fpStep(e, dt, list) {
  if (e.inCar || e.hop) return;
  const [vx, vy, lying] = fpMoving(e), s = Math.hypot(vx, vy);
  if (e.fpWall > 0) e.fpWall -= dt;
  if (s < 0.5) { if (!lying) { e.fpx = e.fpy = 0; } if (e.fpT > 0) e.fpT -= dt; e.fpBump = null; return; }
  // the wall ahead: slam into it
  const r = 7, ux = vx / s, uy = vy / s;
  if (s > FP_WALL && !e.fpWall && solidAt(e.x + ux * (r + s * dt), e.y + uy * (r + s * dt))) {
    e.fpWall = 0.4; fpSlam(e, s);
    if (lying) { e.vx = -vx * FP_REST; e.vy = -vy * FP_REST; } else { e.fpx = -vx * FP_REST; e.fpy = -vy * FP_REST; }
    return;
  }
  // bodies: a thrown one hitting a standing one shares its momentum
  if (s > 20 && list) {
    const m1 = fpMass(e);
    for (const L of list) for (const o of L) {
      if (o === e || o.inCar || o.state === 'down' || o.knockT > 0 || o.fpBump === e) continue;
      const dx = o.x - e.x, dy = o.y - e.y, d2 = dx * dx + dy * dy; if (d2 > 121 || d2 < 0.01) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vrel = vx * nx + vy * ny; if (vrel <= 0) continue;
      const m2 = fpMass(o), j = (1 + FP_REST) * vrel * m1 * m2 / (m1 + m2);
      o.fpBump = e; FIGHTPHYS.bumps++;
      fpPush(o, nx * j, ny * j);
      if (lying) { e.vx -= nx * j / m1; e.vy -= ny * j / m1; } else { e.fpx -= nx * j / m1; e.fpy -= ny * j / m1; }
    }
  }
  if (lying) return;   // a body on the ground: allyStep / the knock code slides it
  // stumbling: the push carries the body, friction μ·g slows it
  e.x += vx * dt; e.y += vy * dt;
  if (e === P) footCollide(); else pedCollideStatic(e, 6);
  const k = Math.max(0, s - fpMu(e, false) * G_ACC * dt) / s;
  e.fpx = vx * k; e.fpy = vy * k;
  if (e.fpT > 0) e.fpT -= dt;
  if (k === 0) e.fpBump = null;
}
function fpUpdate(dt) {
  if (!FIGHTPHYS.on) return;
  const people = [mates, gangers, soldiers, raiders, cops];
  for (const L of people) for (const e of L) if (e.fpx || e.fpy || e.knockT > 0 || (e.state === 'down' && (e.vx || e.vy))) fpStep(e, dt, people);
  for (const p of peds) if (p.fpx || p.fpy) fpStep(p, dt, null);
  if (P.active && !P.car && (P.fpx || P.fpy)) fpStep(P, dt, people);
  else if (P.car) P.fpx = P.fpy = 0;
}
