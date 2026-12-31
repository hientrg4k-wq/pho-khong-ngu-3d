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
   - Xe tông người (fpCarHit): xe và người là hai vật va chạm (khối lượng xe thật FP_CAR_KG, hệ số đàn hồi
     FP_CAR_E, ma sát giữa thân xe và người FP_CAR_MU): người văng theo động lượng, xe chậm lại đúng phần
     động lượng đã truyền (xe buýt gần như không chậm, xe máy chậm hẳn), chấn thương theo Δv² (FP_CAR_HURT).
     Người văng bay một quãng ngắn (fpAir) rồi trượt trên đường với ma sát FP_SLIDE·g (fpSlide), đập vào
     tường, người khác, hoặc xe khác (động lượng chia theo khối lượng, xe bị móp).
   fpHit is called from hurtAlly, hurtCop, hurtZombie, hurtPlayer; fpBlast from blastAt; fpUpdate
   each step after combatWorldUpdate. FIGHTPHYS.on = false turns it off (old pushes stay off too). */
const G_ACC = 98, FP_STAG = 9, FP_FALL = 34, FP_WALL = 26, FP_REST = 0.3, FP_BODY = 0.25;
const FP_MASS = { walker: 65, runner: 55, tank: 140, king: 2500 };   // the king is three times a man: 27 times the mass
// the striking part: effective mass (kg) × speed (u/s) of the fist / blade / shaft
const FP_STRIKE = { fist: [6, 220], sword: [4, 330], spear: [9, 240], machete: [5, 300], pigknife: [9, 250], bottle: [2, 200] };
const FP_ZSTRIKE = { walker: 1200, runner: 1000, tank: 2400, king: 2500 };   // a bite and a shove: it staggers, it does not throw down (the stomp and the roar do that)
const FIGHTPHYS = { on: true, falls: 0, slams: 0, bumps: 0, stags: 0, carHits: 0, intoCars: 0 };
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
  const st = (S && S.w && S.w.st) || FP_STRIKE[k] || (S && S.w && S.w.blade ? FP_STRIKE.machete : FP_STRIKE.fist);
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
    const cfg = GAME_CONFIG.impact;
    voImpact(e, dx, dy, clamp(J / cfg.impulse, cfg.min, cfg.max), false, voStrikeZone(FP_SRC && FP_SRC.a));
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
  if (J > 450) {
    const cfg = GAME_CONFIG.impact;
    voImpact(P, dx, dy, clamp(J / cfg.impulse, cfg.min, cfg.max), false, voStrikeZone(FP_SRC && FP_SRC.a));
  }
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
  let lying;
  if (e === P) lying = P.downT > 0;
  else if (e.stunT !== undefined) lying = e.state === 'stun' || e.state === 'dead';   // a zombie
  else lying = e.knockT > 0 || e.state === 'down';
  if (!lying) { e.fpSlide = false; e.fpSv = null; }
  return lying ? [e.vx || 0, e.vy || 0, true] : [e.fpx || 0, e.fpy || 0, false];
}
// injury from a sudden change of speed dv (u/s): the same law for a car, a wall, another car
function fpInjure(e, dv) {
  const dmg = dv * dv / FP_CAR_HURT;
  FP_NOPUSH = true;
  try {
    if (e === P) hurtPlayer(dmg * 0.5 * helmK());
    else if (e.stunT !== undefined) { if (e.state !== 'dead') hurtZombie(e, dmg, 0, 0, false); }
    else if (cops.includes(e)) { if (e.state !== 'down') hurtCop(e, dmg, 0, 0, false); }
    else if (peds.includes(e)) { if (e.state === 'down') e.downT = Math.max(e.downT, 2 + dv / 50); }
    else if (e.state !== 'down') hurtAlly(e, dmg, 0, 0);
  } finally { FP_NOPUSH = false; }
  return dmg;
}

/* ---------- xe tông người ---------- */
const FP_CAR_KG = { moto: 230, hatch: 1150, sedan: 1400, taxi: 1400, sport: 1450, van: 2600, bus: 11000, police: 1600 };
const FP_CAR_E = 0.2, FP_CAR_MU = 0.35, FP_CAR_HURT = 225, FP_SLIDE = 0.7;
function fpCarKg(v) { return FP_CAR_KG[v.type] || v.d.mass * 1400; }
// car v hits body e; (nx, ny) points from the car to the body. Sets the car's new velocity, returns the body's
function fpCarHit(e, v, nx, ny) {
  const m = fpMass(e), M = fpCarKg(v), tx = -ny, ty = nx;
  const vn = Math.max(0, v.vx * nx + v.vy * ny), vt = v.vx * tx + v.vy * ty;
  const J = (1 + FP_CAR_E) * vn * m * M / (m + M), un = J / m;
  // the bonnet drags the body sideways too, at most μ·J (Coulomb), at most until they move together
  const ut = Math.sign(vt) * Math.min(Math.abs(vt) * M / (m + M), FP_CAR_MU * un);
  const bx = nx * un + tx * ut, by = ny * un + ty * ut, u = Math.hypot(bx, by) || 0.01;
  const pvx = v.vx, pvy = v.vy;
  v.vx -= bx * m / M; v.vy -= by * m / M; v.sleep = false;
  // a motorbike: the bike jolts by u·m/M, the rider (not tied to it) keeps going and goes over the bars
  if (v.type === 'moto' && u * m / M > FP_SPILL_DV) FP_SPILL.push({ v, vx: pvx * 0.9, vy: pvy * 0.9 });
  if (m >= 100) damageVehicle(v, Math.min(60, m * u / 4000), null);   // a tank zombie, the king: the car dents
  FIGHTPHYS.carHits++;
  e.fpAir = clamp(u / 500, 0.05, 0.45); e.fpSlide = true; e.fpSv = null; e.fpCar = v; e.fpCarT = 0.3;
  return { u, bx, by, nx: bx / u, ny: by / u, dmg: u * u / FP_CAR_HURT };
}
function fpSetV(e, vx, vy) { e.vx = vx; e.vy = vy; }

/* ---------- người đi xe máy văng ----------
   Newton 1: the rider is not bolted to the bike. When a car hits the bike, the rider keeps their own
   speed and is struck by the car as one body of 70 kg (fpMotoFly); when the bike itself hits someone
   or something hard, the bike stops but the rider flies on over the handlebars (fpMotoSpill). */
const FP_SPILL_DV = 30;
const FP_SPILL = [];
// a car hits a bike: the rider's velocity after (pre-impact speeds from the collision, v.pvx/pvy)
function fpMotoFly(v, car) {
  let nx = v.x - car.x, ny = v.y - car.y; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
  const rvx = v.pvx !== undefined ? v.pvx : v.vx, rvy = v.pvy !== undefined ? v.pvy : v.vy;
  const cvx = car.pvx !== undefined ? car.pvx : car.vx, cvy = car.pvy !== undefined ? car.pvy : car.vy;
  // in the rider's own frame the car comes at them with (cv - rv)
  const tmp = { type: car.type, d: car.d, vx: cvx - rvx, vy: cvy - rvy }, rider = { x: v.x, y: v.y };
  const h = fpCarHit(rider, tmp, nx, ny); FIGHTPHYS.carHits--;
  const fx = rvx + h.bx, fy = rvy + h.by, F = Math.hypot(fx, fy) || 0.01;
  return { ux: fx / F, uy: fy / F, F, dmg: h.dmg };
}
// someone thrown off at (vx, vy): flags for the flight and the slide
function fpThrown(e, vx, vy) {
  const u = Math.hypot(vx, vy);
  e.vx = vx; e.vy = vy; e.fpx = e.fpy = 0; e.fpSlide = true; e.fpSv = null; e.fpAir = clamp(u / 500, 0.08, 0.45);
  return u;
}
function fpMotoSpill(v, vx, vy) {
  if (!vehicles.includes(v) || v.fallen || v.dead || v.csgt || v.role === 'csgt' || v.role === 'police' || v.ghost) return;
  const u = Math.hypot(vx, vy); if (u < 40) return;
  const ux = vx / u, uy = vy / u, ahead = (e, k) => { e.x = v.x + ux * 8 + (k ? -uy * 4 : 0); e.y = v.y + uy * 8 + (k ? ux * 4 : 0); };
  if (P.car === v) {
    exitCar(true); ahead(P, 0); fpThrown(P, vx, vy); P.downT = clamp(0.8 + u / 110, 1.2, 3.5); toast('Văng khỏi xe máy!');
  } else if (v.biker) {
    const riders = v.riders.slice(); if (!riders.length) return;
    bikerOff(v, 0);
    riders.forEach((e, k) => { ahead(e, k); fpThrown(e, vx * (k ? 0.85 : 1), vy * (k ? 0.85 : 1)); if (e.state !== 'down') { e.knockT = clamp(0.8 + u / 90, 1.2, 5); voxHurt(e, 'car'); } });
  } else if (v.driver === 'ai') {
    const pass = v.passenger, look = typeof carShotLook === 'function' ? carShotLook(v) : null, p = ejectDriver(v, true);
    if (!p) return;
    if (look) p.look = look;
    ahead(p, 0); knockPed(p, null, ux, uy, u); fpThrown(p, vx, vy); p.downT = clamp(2 + u / 60, 3.5, 9); p.emoT = 0; pedFeel(p, 'scared', 6, 'hit'); voxHurt(p, 'car', 'M');
    if (pass) { const pp = spawnPedFree(v.x, v.y); pp.look = pass.look || pp.look; v.passenger = null; ahead(pp, 1); knockPed(pp, null, ux, uy, u * 0.85); fpThrown(pp, vx * 0.85, vy * 0.85); pp.downT = rr(3.5, 6); }
  } else return;
  v.fallen = true; v.throttle = 0;
  if (typeof CARSHOT !== 'undefined') CARSHOT.fallen.push(v);
  sfxThud(v.x, v.y); FIGHTPHYS.spills = (FIGHTPHYS.spills || 0) + 1;
}
function fpSlam(e, vn) {
  // the body stops dead and bounces: injury by the change of speed
  FIGHTPHYS.slams++; fpInjure(e, vn * (1 + FP_REST));
  if (inView(e.x, e.y, 30)) puff(e.x, e.y, '#d8d2c4');
}
function fpStep(e, dt, list) {
  if (e.inCar || e.hop) return;
  let [vx, vy, lying] = fpMoving(e);
  if (e.fpCarT > 0) { e.fpCarT -= dt; if (e.fpCarT <= 0) e.fpCar = null; }
  // thrown by a car: a short flight, then a slide at μ·g (the owner's own exp() slowing is undone)
  if (lying && e.fpSlide) {
    const sv = e.fpSv, cs = Math.hypot(vx, vy);
    if (sv && cs <= Math.hypot(sv[0], sv[1]) + 1) {
      const ss = Math.hypot(sv[0], sv[1]) || 0.01;
      let ns = ss;
      if (e.fpAir > 0) { e.fpAir -= dt; if (e.fpAir <= 0 && ss > 60) fpInjure(e, ss * 0.3); }   // landing
      else ns = Math.max(0, ss - FP_SLIDE * fpMu(e, true) / 0.5 * G_ACC * dt);
      const tx = sv[0] * ns / ss, ty = sv[1] * ns / ss;
      e.x += (tx - vx) * dt; e.y += (ty - vy) * dt; vx = tx; vy = ty; fpSetV(e, vx, vy);
    }
    e.fpSv = [vx, vy];
    if (Math.hypot(vx, vy) < 1) { e.fpSlide = false; e.fpSv = null; }
  }
  const s = Math.hypot(vx, vy);
  if (e.fpWall > 0) e.fpWall = Math.max(0, e.fpWall - dt);
  if (s < 0.5) { if (!lying) { e.fpx = e.fpy = 0; } if (e.fpT > 0) e.fpT -= dt; e.fpBump = null; return; }
  // the wall ahead: slam into it
  const r = 7, ux = vx / s, uy = vy / s;
  if (s > FP_WALL && !e.fpWall && solidAt(e.x + ux * (r + s * dt), e.y + uy * (r + s * dt))) {
    e.fpWall = 0.4; fpSlam(e, s);
    const cfg = GAME_CONFIG.impact;
    voImpact(e, -ux, -uy, clamp(s / cfg.wallScale, cfg.min, cfg.max), false, 'wall');
    if (lying) { e.vx = -vx * FP_REST; e.vy = -vy * FP_REST; if (e.fpSlide) e.fpSv = [e.vx, e.vy]; } else { e.fpx = -vx * FP_REST; e.fpy = -vy * FP_REST; }
    return;
  }
  // thrown into a car (parked or moving): the two share the momentum by their masses
  if (s > FP_WALL) for (const v of vehicles) {
    if (v.ghost || v === e.fpCar) continue;
    const R = v.d.L / 2 + 12, dx = e.x - v.x, dy = e.y - v.y;
    if (dx * dx + dy * dy > R * R || !sameLevel(e, v)) continue;
    const ca = Math.cos(v.a), sa = Math.sin(v.a), rs = v.circles.r + 6 + s * dt;
    let hit = false;
    for (const o of v.circles.offs) {
      const cx = v.x + ca * o, cy = v.y + sa * o, ddx = e.x - cx, ddy = e.y - cy, d = Math.hypot(ddx, ddy);
      if (d >= rs || d < 0.01) continue;
      const nx = ddx / d, ny = ddy / d, rel = (vx - v.vx) * nx + (vy - v.vy) * ny;
      if (rel > -FP_WALL || v.vx * nx + v.vy * ny > 75) break;   // not closing fast, or the car is the one hitting
      const m = fpMass(e), M = fpCarKg(v), j = -(1 + FP_CAR_E) * rel * m * M / (m + M);
      vx += nx * j / m; vy += ny * j / m;
      v.vx -= nx * j / M; v.vy -= ny * j / M; v.sleep = false;
      damageVehicle(v, Math.min(40, j / 4000), null);
      FIGHTPHYS.intoCars++; e.fpCar = v; e.fpCarT = 0.4; fpInjure(e, j / m);
      sfxThud(e.x, e.y); if (inView(e.x, e.y, 30)) puff(e.x, e.y, '#d8d2c4');
      if (lying) { fpSetV(e, vx, vy); if (e.fpSlide) e.fpSv = [vx, vy]; } else { e.fpx = vx; e.fpy = vy; }
      hit = true; break;
    }
    if (hit) return;
  }
  // bodies: a thrown one hitting a standing one shares its momentum
  if (s > 20 && list) {
    const m1 = fpMass(e);
    for (const L of list) for (const o of L) {
      if (o === e || o.inCar || o.state === 'down' || o.state === 'dead' || o.knockT > 0 || o.fpBump === e || (o === P && (P.car || !P.active || P.downT > 0))) continue;
      const dx = o.x - e.x, dy = o.y - e.y, d2 = dx * dx + dy * dy; if (d2 > 121 || d2 < 0.01) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vrel = vx * nx + vy * ny; if (vrel <= 0) continue;
      const m2 = fpMass(o), j = (1 + FP_REST) * vrel * m1 * m2 / (m1 + m2);
      o.fpBump = e; FIGHTPHYS.bumps++;
      fpPush(o, nx * j, ny * j);
      if (lying) { e.vx -= nx * j / m1; e.vy -= ny * j / m1; if (e.fpSlide) e.fpSv = [e.vx, e.vy]; } else { e.fpx -= nx * j / m1; e.fpy -= ny * j / m1; }
    }
  }
  if (lying) return;   // a body on the ground: allyStep / the knock code slides it
  // stumbling: the push carries the body, friction μ·g slows it
  e.x += vx * dt; e.y += vy * dt;
  if (e === P) footCollide(); else pedCollideStatic(e, 6);
  const k = Math.max(0, s - fpMu(e, s > FP_FALL) * G_ACC * dt) / s;   // fast: half falling, it slides
  e.fpx = vx * k; e.fpy = vy * k;
  if (e.fpT > 0) e.fpT -= dt;
  if (k === 0) e.fpBump = null;
}
function fpUpdate(dt) {
  if (!FIGHTPHYS.on) { FP_SPILL.length = 0; return; }
  while (FP_SPILL.length) { const s = FP_SPILL.shift(); fpMotoSpill(s.v, s.vx, s.vy); }
  const people = [mates, gangers, soldiers, raiders, cops], hit = [mates, gangers, soldiers, raiders, cops, peds, zombies, [P]];
  for (const L of people) for (const e of L) if (e.fpx || e.fpy || e.knockT > 0 || (e.state === 'down' && (e.vx || e.vy))) fpStep(e, dt, hit);
  for (const p of peds) if (p.fpx || p.fpy || (p.state === 'down' && p.fpSlide)) fpStep(p, dt, hit);
  for (const z of zombies) if (z.fpSlide) fpStep(z, dt, hit);
  if (P.active && !P.car && (P.fpx || P.fpy || P.downT > 0)) fpStep(P, dt, hit);
  else if (P.car) P.fpx = P.fpy = 0;
}
