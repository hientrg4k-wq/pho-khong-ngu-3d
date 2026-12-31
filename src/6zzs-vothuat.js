/* =====================================================================
   VÕ TAY KHÔNG (người dùng yêu cầu: võ tay không có đỡ và phản đòn)
   - A chain of blows with bare hands: jab, cross, hook, kick. Each lands part-way through its movement
     (VO_MV: T seconds long, lands at h), with its own weight behind it (st = [kg, speed], see FP_STRIKE).
   - Guard + a new attack is an uppercut. A new attack while closing at speed
     is a knee strike. Both spend guard stamina and can miss at contact.
   - Holding the right mouse button (Num Del, the ĐỠ button) raises the guard: blows from the front cost
     little health but tire the arms (VO.st). Raised just before the blow (VO_PARRY) it is turned aside:
     the attacker staggers, and the next punch throws them to the ground.
   - Enemies who go for the player wind up first (voWind) so the blow can be seen coming, a mark over the
     head says when; some raise their own guard under a chain of punches: only the kick breaks it.
   voPose moves the arms, the chest and the kicking leg on top of the walk (called at the end of rpHands).
   ===================================================================== */
const VO_MV = {
  jab: { T: 0.27, h: 0.1, dmg: 0.8, st: [6, 150] }, cross: { T: 0.32, h: 0.12, dmg: 1, st: [6, 200] },
  hook: { T: 0.38, h: 0.15, dmg: 1.2, st: [7, 220] }, kick: { T: 0.52, h: 0.2, dmg: 1.6, st: [14, 215] },
  upper: { T: 0.47, h: 0.19, dmg: 1.42, st: [9, 205], cost: 16, reach: 11 },
  knee: { T: 0.54, h: 0.21, dmg: 1.55, st: [13, 170], cost: 20, reach: 12 },
  throw: { T: 0.68, h: 0.3, dmg: 2.6, st: [30, 165] }
};
const VO_CHAIN = ['jab', 'cross', 'hook', 'kick'], VO_PARRY = 0.3, VO_WIND = 0.36, VO_HIT = 0.4;   // VO_HIT: where in a pose the blow lands (0..1)
const VO = { on: false, g: 0, t0: -9, up: -9, st: 100, brk: 0, step: 0, last: -9, mv: null, ctr: null, ctrT: -9, n: { block: 0, parry: 0, counter: 0, chain: 0 } };

/* ---------- the player's blows ---------- */
// Buffer a single press during the final 140 ms of recovery. Holding attack
// keeps the basic four-beat combination. A parry takes priority over a special.
function voInput(fire) {
  const fresh = fire && !P.fireHeld, m = VO.mv;
  if (fresh && m && m.hit && P.fireCD > 0 && P.fireCD <= 0.14) m.queued = true;
  const queued = VO.ready || (m && m.queued && P.fireCD <= 0);
  VO.ready = false;
  VO.tap = !!(fresh || queued);
  if (queued && m) m.queued = false;
  return !!(fire || queued);
}
function voSpecial() {
  if (!VO.tap || !voCan() || P.crouch || P.cover || P.fpT > 0) return null;
  if (VO.on && VO.st >= VO_MV.upper.cost) return 'upper'; // ĐỠ + ĐẤM
  const toward = P.vx * Math.cos(P.aim) + P.vy * Math.sin(P.aim);
  if (toward > 41 && VO.st >= VO_MV.knee.cost && voNear(33, 0.72)) return 'knee';
  return null;
}
function voAlive(e) { return !!e && e.state !== 'dead' && e.state !== 'down' && !(e.knockT > 0) && !e.gone && !e.inCar; }
// who stands in front, to turn the body to them; foe: only those who are after the player (all round, nobody in front)
function voNear(r, arc, foe) {
  let b = null, bd = r; const t = e => { if (!voAlive(e) || foe && !ZK[e.kind] && e.tgt !== P) return; const d = dist(P.x, P.y, e.x, e.y) - (ZK[e.kind] ? ZK[e.kind].r - 6 : 0); if (d < bd && Math.abs(wrapAng(Math.atan2(e.y - P.y, e.x - P.x) - P.aim)) < arc) { bd = d; b = e; } };
  zombies.forEach(t); for (const e of gangers) if (!friendlyCrew(e.crew)) t(e); raiders.forEach(t); for (const p of peds) if (p.foe) t(p); return b;
}
// Resolve the pose once at wind-up, so a moving opponent cannot change
// the gesture in mid-air. VO_MV still owns damage, impact frame and recovery.
function voStyle(k,d) {
  const cfg=GAME_CONFIG.moves;
  if (k==='jab' && d<cfg.body) return 'body';
  if (k==='hook' && d<cfg.elbow) return 'elbow';
  if (k==='kick') return d<cfg.low ? 'low' : d<cfg.round ? 'round' : 'push';
  return null;
}
// How hard to step in so the fist or foot meets the opponent on the impact
// frame. The pose covers reach + maxStep, the walk itself the rest. Speed the
// player already has towards them counts. Range and damage stay as they were.
function voLunge(m,e,d) {
  const cfg=GAME_CONFIG.moves.lunge, body=GAME_CONFIG.impact, reach=body.reach[m.style];
  if (!reach) return cfg.min;
  const wide=ZK[e.kind] ? ZK[e.kind].r-6 : 0;
  const h=m.M.h, going=Math.max(0,P.vx*Math.cos(P.aim)+P.vy*Math.sin(P.aim))*h;
  const gap=d-wide-going-10*(reach+body.maxStep);
  return gap>0 ? clamp(gap/h+cfg.brake*h/2,cfg.min,cfg.max) : cfg.min;
}
// The planted foot stops what is left of the step, so nobody slides on
// through the opponent. Speed from the player's own running is kept.
function voPlant(m) {
  const cfg=GAME_CONFIG.moves.lunge, ca=Math.cos(P.aim), sa=Math.sin(P.aim);
  const left=m.lunge>cfg.min ? m.lunge-cfg.brake*m.M.h : 0;
  const cut=Math.min(left,P.vx*ca+P.vy*sa);
  if (cut>0) { P.vx-=ca*cut; P.vy-=sa*cut; }
}
function voBladeStart(w,opponent) {
  const cfg=GAME_CONFIG.moves;
  const t=opponent || voNear(w.reach,w.arc);
  const d=t ? dist(P.x,P.y,t.x,t.y) : Infinity;
  const reverse=VO.bladeWeapon===P.weapon && G.t>=VO.bladeAt && G.t-VO.bladeAt<w.rate+cfg.link && !VO.reverse;
  VO.bladeAt=G.t; VO.reverse=reverse; VO.bladeWeapon=P.weapon;
  if (P.weapon==='spear' || P.weapon==='pigknife') return d<cfg.spear || reverse ? 'lowThrust' : 'highThrust';
  if (P.weapon==='sword' || P.weapon==='machete' || P.weapon==='axe') return reverse ? 'backhand' : d<cfg.slash ? 'diagonal' : null;
  return null;
}

function voPunch() {   // instead of the single jab: the next blow of the chain. Returns the time until the next one
  const ctr = VO.ctr && VO.ctrT > G.t && voAlive(VO.ctr) && dist(P.x, P.y, VO.ctr.x, VO.ctr.y) < 34 ? VO.ctr : null; let k;
  const special = !ctr && voSpecial(); VO.tap = false;
  if (ctr) { k = ctr.kind === 'tank' || ctr.kind === 'king' ? 'hook' : 'throw'; P.aim = Math.atan2(ctr.y - P.y, ctr.x - P.x); }
  else if (special) {
    k = special; VO.st -= VO_MV[k].cost; VO.step = 0;
    const e = voNear(k === 'knee' ? 33 : 23, 0.72);
    if (e) P.aim = Math.atan2(e.y - P.y, e.x - P.x);
    VO.on = false; VO.up = G.t;
  }
  else { if (G.t - VO.last > 0.75) VO.step = 0; k = VO_CHAIN[VO.step]; VO.step = (VO.step + 1) % 4; const e = voNear(30, 0.9) || voNear(24, 7, true); if (e) P.aim = Math.atan2(e.y - P.y, e.x - P.x); }
  const M = VO_MV[k]; VO.mv = { k, t: 0, M, hit: false, ctr }; VO.last = G.t + M.T; P.punchT = M.T; P.a = P.aim; VO.ctr = null;
  if (ctr) VO.n.counter++; else if (k === 'kick') VO.n.chain++;
  const e = ctr || voNear(30, 0.6);
  VO.mv.distance = !ctr && e ? dist(P.x, P.y, e.x, e.y) : 0;
  VO.mv.style = VO.mv.distance ? voStyle(k, VO.mv.distance) : null;
  const gap = e ? dist(P.x, P.y, e.x, e.y) : 0;
  if (gap > 13 && k !== 'knee') { const v = VO.mv.lunge = voLunge(VO.mv, e, gap); P.vx += Math.cos(P.aim) * v; P.vy += Math.sin(P.aim) * v; }   // a step in
  sfxSwing(P.x, P.y); return M.T * 0.96;
}
function voLand(m) {
  if (leoHigh()) return;
  const M = m.M, K = skK('don') * gymK() * M.dmg * (m.ctr && m.k === 'hook' ? 2.4 : 1), ca = Math.cos(P.aim), sa = Math.sin(P.aim), far = M.reach || (m.k === 'kick' ? 18 : 15), hx = P.x + ca * far, hy = P.y + sa * far, R = M.reach ? 11 : 15; let hit = 0;
  MELEE_NOW = true; FP_SRC = FIGHTPHYS.on ? { w: Object.assign({}, WEAP.fist, { st: M.st }), a: P } : null;
  try {
    const only = m.ctr && m.k === 'throw' ? m.ctr : null;
    const near = (e, r) => {
      if (only) return e === only;
      if (M.reach && !ZK[e.kind]) r = R;
      if (M.reach && ZK[e.kind]) r = 6 + ZK[e.kind].r;
      if (dist2(e.x, e.y, hx, hy) >= r * r) return false;
      if (!M.reach) return true;
      // A lifted knee and an uppercut are close, directional strikes. Resolve
      // against current positions so sidestepping can avoid the contact.
      const x = e.x - P.x, y = e.y - P.y;
      return x * ca + y * sa > 0 && Math.abs(x * sa - y * ca) < r * 0.84 &&
        !solidAt(P.x + x * 0.5, P.y + y * 0.5, true);
    };
    for (const z of zombies) if (z.state !== 'dead' && near(z, 14 + ZK[z.kind].r)) { hurtZombie(z, WEAP.fist.dmg * K, ca, sa, true); hit = 1; }
    for (const p of peds) if (p.state !== 'down' && near(p, R)) { voImpact(p, ca, sa, Math.min(M.dmg, GAME_CONFIG.impact.max), false, voStrikeZone(P)); pedStruck(p, 22 * K, ca, sa, m.k === 'throw'); hit = 1; }
    for (const o of cops) if (o.state !== 'down' && near(o, R)) { hurtCop(o, 22 * K, ca, sa, true); hit = 1; }
    for (const e of gangers.concat(raiders)) if (e.state !== 'down' && near(e, R)) {
      if (e.voG > G.t && !m.ctr) {   // their guard is up
        if (m.k !== 'kick') { hurtAlly(e, 2 * K, ca * 0.2, sa * 0.2); voThud(e.x, e.y, false); hit = Math.max(hit, 0.5); continue; }
        e.voG = 0; floatText(e.x, e.y, 'VỠ THẾ ĐỠ', '#ffb23e');
      }
      gangHurt(e, 22 * K, ca, sa, 'player'); hit = 1;
      if (e.state !== 'down' && !(e.knockT > 0) && WEAP[e.weapon].melee && !(e.voN > G.t) && Math.random() < (e.boss ? 0.5 : 0.28)) { e.voG = G.t + rr(0.8, 1.3); e.voN = G.t + 3; e.voW = 0; }
    }
    if (NET.room) for (const r of NET.remotes.values()) if (r.mode === 'f' && !r.down && near(r, R)) { netHit(r.peer, Math.round(12 * M.dmg)); hit = 1; }
  } finally { MELEE_NOW = false; FP_SRC = null; }
  if (!hit) return; m.contact = hit; voThud(hx, hy, !!M.reach || m.k === 'kick' || m.k === 'throw' || m.k === 'hook' && !!m.ctr);
  if (hit === 1) { G.hitMk = { t: G.t, kill: false }; sfxHitMark(false); camShake(m.k === 'jab' ? 1.2 : m.k === 'cross' ? 1.8 : m.k === 'hook' ? 2.6 : 4.5); }
}
function voThud(x, y, big) { const v = vol(x, y); if (v < 0.02) return; if (big) { nz(0.16, 190, 0.7 * v, 'lowpass', 1); tone(74, 0.16, 0.4 * v, 'sine', 0, 40); nz(0.05, 1500, 0.22 * v, 'bandpass', 0.8); } else { nz(0.07, 420, 0.5 * v, 'lowpass', 1); nz(0.03, 1900, 0.16 * v, 'bandpass', 0.9); } }

/* ---------- the guard ---------- */
function voCan() { return P.active && !P.car && !(P.downT > 0) && !G.over && !P.vault && !(P.z > 1) && !CLP.sit && !!WEAP[P.weapon].melee && !(VO.brk > 0); }
function voTick(dt) {
  const want = (IN.mouse.aim || IN.codes.has('NumpadDecimal') || IN.guard) && voCan() && !VO.mv;
  if (want && !VO.on) { VO.t0 = G.t - VO.up > 0.32 ? G.t : -9; }   // hammering the button parries nothing
  if (!want && VO.on) VO.up = G.t;
  VO.on = want; VO.g = clamp(VO.g + (want ? dt / 0.1 : -dt / 0.16), 0, 1);
  if (VO.brk > 0) VO.brk -= dt; else if (VO.st < 100) VO.st = Math.min(100, VO.st + (VO.on ? 6 : 26) * dt);
  VO.ready = false;
  const m = VO.mv; if (!m) return; m.t += dt;
  if (P.downT > 0 || P.car || !P.active || G.over || P.weapon !== 'fist') { VO.mv = null; return; }
  if (!m.hit && m.t >= m.M.h) { m.hit = true; voPlant(m); voLand(m); }
  if (m.t >= m.M.T) {
    VO.ready = !!m.queued; VO.mv = null;
    VO.recover = G.t + 0.24;
  }
}
function voSlow() {
  if (VO.on) return 0.55;
  // A running knee travels on the existing velocity. Braking is handled
  // by moveStep, including collision with curbs, cars and walls.
  return VO.mv && VO.mv.k === 'knee' ? 0.32 : 1;
}
function voFace() {   // on guard the body turns to whoever is about to strike
  if (!VO.on) return; let b = null, bd = 34;
  for (const L of [gangers, zombies, raiders, peds]) for (const e of L) if (voAlive(e) && (e.voW > 0 || e.tgt === P)) { const d = dist(P.x, P.y, e.x, e.y) - (e.lp ? 90 : e.voW > 0 ? 14 : 0); if (d < bd) { bd = d; b = e; } }
  if (b) P.aim = Math.atan2(b.y - P.y, b.x - P.x);
}
// a blow of d points from direction `from` by src: what is left of it. -1: turned aside
function voTake(d, from, src) {
  if (!VO.on || Math.abs(wrapAng(from - P.aim)) > 1.25) return d;
  const heavy = !!src && (src.kind === 'tank' || src.kind === 'king'), px = -Math.cos(from), py = -Math.sin(from);
  if (G.t - VO.t0 < VO_PARRY && src && src.kind !== 'king') {
    voImpact(P, px, py, 0.65, true); voImpact(src, -px, -py, 0.82, false);
    VO.ctr = src; VO.ctrT = G.t + 1.2; VO.n.parry++; VO.st = Math.min(100, VO.st + 20); src.voW = 0; src.fpx = -px * -8; src.fpy = -py * -8;
    if (ZK[src.kind]) { src.state = 'stun'; src.stunT = heavy ? 0.7 : 1.1; } else { src.fpT = Math.max(src.fpT || 0, 1); src.fireCD = Math.max(src.fireCD || 0, 1.3); src.swingT = 0; }
    floatText(P.x, P.y, 'ĐỠ ĐẸP · ĐÁNH LẠI!', '#7dffa8'); camShake(2);
    nz(0.05, 2600, 0.5, 'bandpass', 1.2); tone(660, 0.12, 0.16, 'triangle', 0, 990); return -1;
  }
  voImpact(P, px, py, heavy ? 1 : 0.5, false);
  VO.n.block++; VO.st -= 9 + d * (heavy ? 1.6 : 1.1); voThud(P.x, P.y, heavy); camShake(heavy ? 4 : 1.6); P.vx += px * (heavy ? 60 : 22); P.vy += py * (heavy ? 60 : 22); P.fpNoFall = Math.max(P.fpNoFall || 0, G.t + 0.4);
  if (VO.st <= 0) { VO.st = 30; VO.brk = 1.4; VO.on = false; P.fpT = 0.7; floatText(P.x, P.y, 'MỎI TAY · VỠ THẾ ĐỠ', '#ff6a5a'); return d * 0.7; }
  return d * (heavy ? 0.45 : 0.12);
}
// the same for a blow that calls hurtPlayer itself: true if it still lands
function voHurt(d, from, src) {
  if (leoHigh()) return false;   // up on a wall or a roof (6zzv-leotreo.js)
  const k = voTake(d, from, src); if (k < 0) return false; if (k === d) { hurtPlayer(d, from); return true; }
  const n = FP_NOPUSH; FP_NOPUSH = true; try { hurtPlayer(k, from); } finally { FP_NOPUSH = n; } return false;
}
// an enemy about to strike the player: the arm goes back first. True while it does
function voWind(e, dt) {
  if (e.fpT > 0) { e.voW = 0; return true; }
  if (e.voG > G.t) return true;
  if (!(e.voW > 0)) {
    e.voW = VO_WIND;
    const pick = Math.random();
    e.voK = e.weapon === 'fist' && pick < 0.2 && dist2(e.x, e.y, P.x, P.y) < 18 * 18
      ? pick < 0.1 ? 'upper' : 'knee' : VO_CHAIN[pick * 4 | 0];
    e.voDistance = dist(e.x, e.y, P.x, P.y);
    e.voStyle = voStyle(e.voK, e.voDistance);
    return true;
  }
  e.voW -= dt; if (e.voW > 0) return true; e.voW = 0; return false;
}

/* ---------- how it looks ---------- */
// Transient reactions stay off the saved outfit. Direction is transformed
// into the receiver's frame so a glancing hit rolls the correct shoulder.
const VO_IMPACT = new WeakMap();
// A reaction never modifies velocity, collision, hit points or the weapon timer.
function voImpact(e, dx, dy, strength, slip, zone = 'body') {
  if (!e || !e.look || typeof e.look !== 'object' || e.inCar || (e === P && e.car)) return;
  if (!(strength > 0) || !(dx * dx + dy * dy > 0)) return;
  const a = e === P && P.aiming ? P.aim : e.a || 0;
  const old = VO_IMPACT.get(e.look);
  // A scatter of pellets in one tick makes one reaction. Keep the strongest.
  if (old && old.t === G.t && old.strength > strength && zone !== 'wall') return;
  VO_IMPACT.set(e.look, { t:G.t, strength, slip, zone,
    forward:dx * Math.cos(a) + dy * Math.sin(a),
    side:dx * Math.sin(a) - dy * Math.cos(a) });
}
function voStrikeZone(actor) {
  const m = actor === P ? VO.mv : null;
  const k = m ? m.k : actor && actor.voK, style = m ? m.style : actor && actor.voStyle;
  if (!actor || actor.weapon !== 'fist') return 'body';
  if (style === 'low') return 'leg';
  if (k === 'upper' || k === 'hook' || (k === 'jab' && style !== 'body')) return 'head';
  return 'body';
}
function voReaction(look) {
  const q = VO_IMPACT.get(look);
  if (q && (q.t > G.t || G.t - q.t >= GAME_CONFIG.impact.duration)) {
    VO_IMPACT.delete(look);
    return null;
  }
  return q;
}
function voRecoil(look, o, q = voReaction(look), falling = false) {
  if (!q || o.fp || o.air) return;
  const cfg = GAME_CONFIG.impact, t = G.t - q.t;
  const head = q.zone === 'head', leg = q.zone === 'leg', wall = q.zone === 'wall';
  const power = q.strength * (REDUCED_MOTION ? cfg.reduced : 1);
  const peak = head ? cfg.headPeak : cfg.peak;
  const rise = smooth01(t, 0, peak);
  const release = smooth01(t, peak, cfg.release);
  const settle = REDUCED_MOTION ? 0 : smooth01(t, peak, cfg.release) * (1 - smooth01(t, cfg.release, cfg.duration));
  const r = power * (rise * (1 - release) - (wall ? 0.24 : 0.13) * settle);
  // The skull lags a blow to the torso, but leads when hit directly.
  const lag = head ? 0 : cfg.lag;
  const neck = power * smooth01(t, lag, peak + lag) * (1 - smooth01(t, peak + lag, cfg.duration));
  const side = q.slip ? (q.side < 0 ? -1 : 1) : q.side;
  const B = RG[RB['spine.001']], N = RG[RB.neck];
  if (leg && !o.crouch && !falling && !REDUCED_MOTION) {
    // Briefly take weight off the struck leg. Re-solve both feet at their
    // original locations instead of translating the character on the map.
    const L = RG[RB['foot.L']], R = RG[RB['foot.R']];
    const dip = Math.max(0, r) * cfg.kneeDip;
    if (dip > 0.001) {
      for (const k of GAIT_ALL) RG[k][7] -= dip;
      voLeg('l', L[3], L[7] + dip, L[11], 0.18, 0, 1, 1);
      voLeg('r', R[3], R[7] + dip, R[11], -0.18, 0, 1, 1);
    }
  }
  const tilt = wall ? 0.34 : head ? 0.14 : leg ? 0.1 : 0.25;
  rpTurnBones(GAIT_UP, B[3], B[7], B[11], 1, 0, 0, r * (q.slip ? 0.12 : leg ? 0.18 : q.forward * tilt));
  rpTurnBones(GAIT_UP, B[3], B[7], B[11], 0, 0, 1, -side * r * tilt);
  rpTurnBones(GAIT_S2, B[3], B[7], B[11], 0, 1, 0, side * r * (wall ? 0.32 : 0.21));
  rpTurnBones(GAIT_HD, N[3], N[7], N[11], 1, 0, 0, q.forward * neck * (head ? 0.35 : 0.10));
  rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 1, 0, side * neck * (head ? 0.38 : 0.13));
  rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 0, 1, -side * neck * (head ? 0.23 : 0.06));
}
// Sample the landing and settling portion of the clip too. Otherwise the
// original cutoff at the first hip contact jumps straight to the last frame.
function voFallTime(p) {
  const contact = RIGC.fallT;
  if (p == null || p >= 1) return RIG.clips.Death01.dur;
  if (p < 0.65) return contact * p / 0.65;
  return lerp(contact, GAME_CONFIG.impact.settleClip, (p - 0.65) / 0.35);
}
function voBraceFall(p, rising) {
  if (REDUCED_MOTION || !(p > 0 && p < 1)) return;
  const hip = RG[RB.hips];
  const brace = smooth01(p, 0.47, 0.66) * (1 - smooth01(p, 0.78, 0.99));
  if (rising) {
    // Lead with the chest and tuck the soles under the hips. This avoids
    // playing the kick of the legs at landing backwards on the way up.
    const curl = smooth01(p, 0.08, 0.61) * (1 - smooth01(p, 0.72, 0.99));
    rpTurnBones(GAIT_UP, hip[3], hip[7], hip[11], 1, 0, 0, curl * 0.39);
    const tuck = smooth01(p, 0.36, 0.67) * (1 - smooth01(p, 0.93, 1));
    voLeg('l', 0.14, 0.105, 0.12, 0.28, 1, 0.6, tuck);
    voLeg('r', -0.14, 0.105, -0.07, -0.32, 1, 0.6, tuck);
  }
  if (brace < 0.01) return;
  // Brace just behind the hips. One arm takes the load slightly earlier.
  for (const side of ['L','R']) {
    const sign = side === 'L' ? 1 : -1;
    const w = side === 'L' ? brace : brace * (0.72 + 0.28 * smooth01(p, 0.56, 0.7));
    rpReach(side, sign * 0.34, 0.061, -0.8 + sign * 0.045, sign, 0.12, -0.68, w);
    rpHandTo(side, sign * 0.28, 0, 1, 0, -1, 0, w * 0.92);
  }
}
// Rotation of the shoulder girdle and a braking motion of the free arm
// complement the existing attack clip. Pole grips are fitted afterwards.
function voBlade(o, pole) {
  const p = 1 - clamp(o.swing, 0, 1);
  const load = Math.sin(Math.PI * smooth01(p, 0, 0.43));
  const cut = Math.sin(Math.PI * smooth01(p, 0.18, 1));
  const B = RG[RB['spine.001']], N = RG[RB.neck];
  const reverse=o.bladeStyle==='backhand', diagonal=o.bladeStyle==='diagonal';
  const yaw=(reverse?-1:1)*((pole?0.16:diagonal?0.42:0.28)*cut-0.16*load);
  rpTurnBones(GAIT_UP,B[3],B[7],B[11],0,1,0,yaw);
  rpTurnBones(GAIT_UP,B[3],B[7],B[11],1,0,0,(pole?0.19:diagonal?0.26:0.10)*cut);
  rpTurnBones(GAIT_HD,N[3],N[7],N[11],0,1,0,-yaw*0.75);
  if (!pole) rpReach('L',0.29,N[7]-0.27,0.33-0.42*cut,1,-1,0,cut*0.63);
  if (reverse || diagonal) {
    const arc=smooth01(p,0.16,0.83);
    const w=smooth01(p,0,0.18)*(1-smooth01(p,0.73,1));
    const x=reverse ? 0.20-0.69*arc : -0.38+0.53*arc;
    const y=reverse ? -0.22+0.13*cut : 0.17-0.53*arc;
    rpReach('R',x,N[7]+y,0.24+0.31*cut,-1,reverse?-0.34:0.3,-0.5,w);
  }
}
const _vo = { k: null, p: 0, g: 0, b: false }, _voE = { k: null, p: 0, g: 0, b: false };
function voMine() {
  // A fading guard must not pull the support wrist off a newly equipped gun.
  if (!WEAP[P.weapon]?.melee) return undefined;
  const m = VO.mv, rem = (VO.recover || 0) - G.t;
  const settle = P.weapon === 'fist' && rem > 0 && rem <= 0.24 ? 0.7 * smooth01(rem, 0, 0.24) : 0;
  if (!m && VO.g < 0.02 && settle < 0.02) return undefined;
  _vo.style = m && m.style || null;
  _vo.distance = m && m.distance || 0;
  _vo.contact = m && m.contact || 0;
  _vo.k = m ? m.k : null; _vo.p = m ? m.t < m.M.h ? m.t / m.M.h * VO_HIT : VO_HIT + (m.t - m.M.h) / (m.M.T - m.M.h) * (1 - VO_HIT) : 0; _vo.g = m ? 0.6 : Math.max(VO.g, settle); _vo.b = P.weapon !== 'fist'; return _vo;
}
function voOf(e) {   // a fighter who is not the player (6b-allies.js)
  const fist = e.weapon === 'fist', G1 = e.voG > G.t; if (!fist && !G1) return undefined;
  _voE.b = !fist; _voE.g = G1 ? 1 : e.tgt && foeNear(e) && fist ? 0.75 : 0; _voE.k = null; _voE.p = 0;
  if (!G1 && e.voW > 0) { _voE.k = e.voK; _voE.p = VO_HIT * (1 - e.voW / VO_WIND); }
  else if (e.voH !== undefined && G.t >= e.voH && G.t - e.voH < 0.32) { _voE.k = e.voK || 'jab'; _voE.p = VO_HIT + (G.t - e.voH) / 0.32 * (1 - VO_HIT); }
  _voE.style = _voE.k ? e.voStyle || null : null;
  _voE.distance = e.voDistance || 0;
  return _voE.k || _voE.g ? _voE : undefined;
}
// a leg reached to a place takes its toes along
const _vf = new Float32Array(12), _voToe = new Float32Array(12), _voRot = new Float32Array(9);
function voLeg(q, x, y, z, px, py, pz, w) {
  if (w < 0.01) return;
  const F = RG[RB[q === 'l' ? 'foot.L' : 'foot.R']], T = RG[RB[q === 'l' ? 'toe.L' : 'toe.R']]; _vf.set(F); rpReach(q, x, y, z, px, py, pz, w);
  let s2 = 0; for (let j = 0; j < 3; j++) s2 += _vf[j] * _vf[j]; const O = _voToe, Q = _voRot; O.set(T);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) Q[i * 3 + j] = (F[i * 4] * _vf[j * 4] + F[i * 4 + 1] * _vf[j * 4 + 1] + F[i * 4 + 2] * _vf[j * 4 + 2]) / s2;
  for (let i = 0; i < 3; i++) for (let c = 0; c < 4; c++) { let v = 0; for (let j = 0; j < 3; j++) v += Q[i * 3 + j] * (O[j * 4 + c] - (c === 3 ? _vf[j * 4 + 3] : 0)); T[i * 4 + c] = v + (c === 3 ? F[i * 4 + 3] : 0); }
}
// Recorded extension, trunk rotation and lean for strikes. The original
// contact instant corresponds to key 8, so the retiming never moves a hit.
function benStrike(table, phase, track) {
  const t = clamp(phase,0,1)*20, i = Math.min(19,Math.floor(t)), j = i*3+track;
  return lerp(table[j], table[j+3], t-i)*0.001;
}
// Point the instep through a roundhouse instead of presenting the heel.
// Rotate the foot and toe together, preserving their length.
function voInstep(p) {
  const w = smooth01(p, 0.18, VO_HIT) * (1 - smooth01(p, 0.55, 0.82));
  if (w < 0.01) return;
  const foot = RB['foot.R'], toe = RB['toe.R'], F = RG[foot], T = RG[toe];
  rpAim([foot, toe], foot, T[3], T[7], T[11], lerp(T[3], F[3]+0.04, w),
    lerp(T[7], F[7]+0.015, w), lerp(T[11], F[11]+0.17, w));
}
// The root moves only inside the rendered pose. The support foot lands
// first and stays planted during contact. No change to world position or hitbox.
function voStepIn(v, still) {
  const p = v.p, cfg = GAME_CONFIG.impact, reach = cfg.reach[v.style];
  if (!reach) return;
  const length = clamp(v.distance / 10 - reach, 0, cfg.maxStep);
  const drive = smooth01(p, 0.04, VO_HIT) * (1 - smooth01(p, 0.53, 0.97));
  const offset = length * drive;
  if (offset < 0.001) return;
  for (const b of GAIT_ALL) RG[b][11] += offset;
  if (!still) return;
  const L = RG[RB['foot.L']], R = RG[RB['foot.R']];
  const plant = smooth01(p, 0.04, 0.25) * (1 - smooth01(p, 0.72, 0.97));
  const lift = 0.065 * Math.sin(Math.PI * plant);
  voLeg('l', L[3], L[7]+lift, L[11]-offset+length*plant*0.56, 0.15, 0, 1, drive);
  if (v.k !== 'kick') voLeg('r', R[3], R[7]+0.045*drive, R[11]-0.67*offset, -0.22, 0, 1, drive);
}
// arms, chest and leg in the body's own metres (+x its left, +z forward)
function voPose(st, v, o) {
  const N = RG[RB.neck], hp = RG[RB.hips], hd = RG[RB.head], B = RG[RB['spine.001']], k = v.k, p = v.p, g = v.g, hit = k ? p < VO_HIT ? smooth01(p, 0, VO_HIT) : 1 - smooth01(p, VO_HIT + 0.12, 1) : 0, back = k ? smooth01(p, 0, 0.2) * (1 - smooth01(p, 0.2, VO_HIT)) : 0;
  const style = v.style;
  const still = st.m < 0.35, w = clamp(Math.max(g, k ? 1 - 0.3 * smooth01(p, 0.80, 1) : 0), 0, 1), turn = (l, an) => rpTurnBones(GAIT_UP, l[3], l[7], l[11], 0, 1, 0, an), bend = an => rpTurnBones(GAIT_UP, B[3], B[7], B[11], 1, 0, 0, an);
  const low = o.fp ? -0.16 : 0;
  const weight = st.ben || 0;
  const arm = weight && (k === 'jab' || k === 'cross' || k === 'hook') ? BEN_CAPTURE.punch : null;
  const leg = weight && k === 'kick' ? BEN_CAPTURE.kick : null;
  const twist = arm ? lerp(hit,benStrike(arm,p,1),0.6*weight) : hit;
  const reach = arm ? lerp(hit,benStrike(arm,p,0),0.47*weight) : hit;
  // The hips lead the fist. On contact the weight recoils briefly, while
  // a missed strike travels farther before returning to guard.
  const bounce = v.contact ? Math.sin(Math.PI * smooth01(p, VO_HIT, 0.68)) * v.contact : 0;
  const advancing = k === 'knee' || k === 'kick', right = k === 'cross' || k === 'upper' || advancing;
  const shift = (right ? 1 : -1) * (0.043 * hit - 0.027 * back);
  const drive = (k === 'jab' ? 0.075 : 0.10) * hit - 0.04 * back - 0.033 * bounce;
  // a fighter's stance: left foot ahead, knees soft
  if (still && !o.crouch && w > 0.05 && !o.fp) {
    const L = RG[RB['foot.L']], R = RG[RB['foot.R']], lx = L[3], ly = L[7], lz = L[11], rx = R[3], ry = R[7], rz = R[11];
    const d = 0.054 * w + (k === 'upper' ? 0.102 : 0.028) * back - (k === 'upper' ? 0.038 * hit : 0);
    for (const b of GAIT_ALL) { RG[b][3] += shift; RG[b][7] -= d; RG[b][11] += drive; }
    voLeg('l', lx + 0.03, ly, lz + 0.17, 0.15, 0, 1, w); voLeg('r', rx - 0.05, ry + (right ? 0.038 * hit : 0), rz - 0.17, -0.25, 0, 1, w);
  }
  if (k === 'upper') { turn(B, 0.53 * hit - 0.34 * back); bend(0.29 * back - 0.11 * hit); }
  else if (k === 'knee') {
    const lift = smooth01(p, 0.05, VO_HIT) * (1 - smooth01(p, 0.51, 0.97));
    turn(B, 0.29 * hit - 0.09 * back); bend(-0.18 * hit + 0.13 * back);
    voLeg('r', -0.10, hp[7] - 0.39, hp[11] + 0.18, 0.05, 0.8, 1, lift);
  }
  else if (style === 'body') { turn(B, -0.41 * twist + 0.14 * back); bend(0.29 * hit); }
  else if (style === 'elbow') { turn(B, -0.95 * twist + 0.37 * back); bend(0.09 * hit); }
  else if (k === 'jab') turn(B, -0.35 * twist + 0.1 * back); else if (k === 'cross') turn(B, 0.6 * twist - 0.15 * back); else if (k === 'hook') turn(B, -0.75 * twist + 0.45 * back);
  else if (k === 'kick') {
    const yaw = style === 'round' ? 0.87 : style === 'low' ? 0.58 : style === 'push' ? 0.19 : 0.35;
    turn(B, yaw * hit);
    bend((style === 'low' ? -0.12 : style === 'push' ? -0.46 : -0.38) * hit);
  } else if (k === 'throw') { turn(B, -0.5 + 1.5 * smooth01(p, 0.25, 0.75)); bend(0.55 * hit); }
  else if (g > 0) bend(0.1 * g);
  if (arm) bend(0.097 * weight * benStrike(arm,p,2));
  if (!o.fp && k && k !== 'throw') {
    const follow = (right ? -1 : 1) * (0.26 * hit - 0.10 * back);
    rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 1, 0, follow);
    bend(-0.069 * bounce);
  }
  if (k === 'kick') {
    const q = smooth01(p, 0, 0.26) * (1 - smooth01(p, 0.72, 1));
    const e = smooth01(p, 0.2, VO_HIT) * (1 - smooth01(p, VO_HIT + 0.1, 0.8));
    const up = leg ? lerp(e,benStrike(leg,p,1),0.62*weight) : e;
    const out = leg ? lerp(e,benStrike(leg,p,0),0.62*weight) : e;
    // Chamber, extend and retract. The planted foot still uses the existing IK.
    if (v.style==='low') {
      voLeg('r',-0.22+0.28*out,hp[7]-0.56+0.10*up,0.19+0.50*out,-0.53,0.25,1,q);
    } else if (v.style==='round') {
      const sweep=smooth01(p,0.13,0.62);
      voLeg('r',-0.59+0.86*sweep,hp[7]-0.21+0.42*up,0.24+0.57*out,-0.87,0.18,0.48,q);
      voInstep(p);
    } else if (v.style==='push') {
      voLeg('r',-0.12+0.035*e,hp[7]-0.28+0.26*up,0.11+0.82*out,-0.09,1,0.28,q);
    } else voLeg('r',-0.1+0.06*e,hp[7]-0.34+0.46*up,0.24+0.62*out,-0.3,0.6,1,q);
  }
  if (v.b) { if (g > 0 && !k) rpReach('R', -0.02, N[7] + 0.02 + low, 0.36, -1, -0.4, 0.1, g * 0.9); return; }   // a blade held across
  const gy = hd[7] + 0.0 + low, tL = [0.1, gy, 0.3], tR = [-0.09, gy - 0.05, 0.2], y = N[7] + 0.03;   // both fists before the face
  if (k === 'upper') {
    // Drop the rear hand with the knees, rise under the guard, then tuck.
    const load = smooth01(p, 0, 0.19) * (1 - smooth01(p, 0.19, VO_HIT));
    tR[0] -= 0.14 * load - 0.10 * hit;
    tR[1] += 0.09 * hit - 0.42 * load;
    tR[2] += 0.32 * hit - 0.11 * load;
    tL[0] += 0.035 * hit; tL[2] -= 0.055 * hit;
  }
  else if (k === 'knee') {
    tL[2] += 0.14 * back - 0.085 * hit; tR[0] -= 0.15 * hit;
    tR[1] -= 0.32 * hit; tR[2] -= 0.29 * hit;
  }
  else if (style === 'body') {
    tL[0] = lerp(0.12, -0.015, hit); tL[1] = lerp(gy, y - 0.37, hit); tL[2] = 0.23 - 0.08 * back + 0.34 * reach;
  }
  else if (style === 'elbow') {
    tL[0] = 0.11 + 0.18 * back - 0.26 * hit; tL[1] = gy - 0.12 * hit;
    tL[2] = 0.23 + 0.05 * reach; tR[2] -= 0.08 * hit;
  }
  else if (k === 'kick' && style) {
    const swing = style === 'round' ? 0.46 : 0.18;
    tR[0] -= swing * hit; tR[1] -= 0.29 * hit; tR[2] -= 0.27 * hit; tL[2] += 0.08 * hit;
  }
  else if (k === 'jab') { tL[0] = lerp(0.12, -0.02, hit); tL[1] = lerp(gy, y + 0.04, hit); tL[2] = 0.24 - 0.08 * back + 0.46 * reach; }
  else if (k === 'cross') { tR[0] = lerp(-0.12, 0.02, hit); tR[1] = lerp(gy, y + 0.03, hit); tR[2] = 0.18 - 0.1 * back + 0.54 * reach; }
  else if (k === 'hook') { tL[0] = 0.12 + 0.42 * back - 0.16 * hit; tL[1] = y + 0.02; tL[2] = 0.24 - 0.02 * back + 0.28 * reach; }
  else if (k === 'throw') { const a = smooth01(p, 0, 0.25), b = smooth01(p, 0.3, 0.6), c = 1 - smooth01(p, 0.75, 1); tL[0] = lerp(0.1, 0.02 - 0.3 * b, a * c); tR[0] = lerp(-0.09, -0.08 - 0.3 * b, a * c); tL[1] = lerp(gy, y - 0.05 - 0.6 * b, a * c); tR[1] = lerp(gy, y + 0.05 - 0.62 * b, a * c); tL[2] = lerp(0.3, 0.5 - 0.12 * b, a * c); tR[2] = lerp(0.2, 0.5 - 0.1 * b, a * c); }
  if (right) tR[2] -= bounce * 0.07; else tL[2] -= bounce * 0.07;
  rpReach('L', tL[0], tL[1], tL[2], k === 'hook' ? 1 : 0.5, style === 'elbow' ? lerp(-1, 0.42, hit) : k === 'hook' ? 0.1 : -1, style === 'elbow' ? -0.2 + hit : -0.2, w);
  rpReach('R', tR[0], tR[1], tR[2], -0.5, -1, -0.2, w);
  if (v.distance && style && !o.fp && !o.crouch && !REDUCED_MOTION) voStepIn(v, still);
}
// marks on the screen: who is about to strike, and how tired the arms are
function voHud(c) {
  if (P.car || G.over || !P.active) return;
  if (WEAP[P.weapon].melee) for (const L of [gangers, raiders, zombies]) for (const e of L) if (e.voW > 0 && dist2(e.x, e.y, P.x, P.y) < (e.lp ? 140 * 140 : 60 * 60)) {
    const q = project(e.x, 21.5 * (ZK[e.kind] ? zScale(e) : 1), e.y, _pp); if (!q) continue; const now = e.voW < VO_PARRY, r = now ? 9 : 6;
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.arc(q.x, q.y, r + 2, 0, TAU); c.fill(); c.fillStyle = now ? '#ff4b3a' : '#ffd34d'; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(q.x - 1.3, q.y - 4.6, 2.6, 5.4); c.fillRect(q.x - 1.3, q.y + 2, 2.6, 2.4);
  }
  if (VO.st < 99 || VO.g > 0.05) {
    const x = VW / 2, y = VH * 0.5 + 34, W = 74, k = clamp(VO.st / 100, 0, 1); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x - W / 2 - 1.5, y - 1.5, W + 3, 7); c.fillStyle = VO.brk > 0 ? '#ff5a4a' : k < 0.35 ? '#ffb23e' : '#8fd3ff'; c.fillRect(x - W / 2, y, W * k, 4);
  }
}
