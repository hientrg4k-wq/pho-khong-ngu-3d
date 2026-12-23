/* =====================================================================
   VÕ TAY KHÔNG (người dùng yêu cầu: võ tay không có đỡ và phản đòn)
   - A chain of blows with bare hands: jab, cross, hook, kick. Each lands part-way through its movement
     (VO_MV: T seconds long, lands at h), with its own weight behind it (st = [kg, speed], see FP_STRIKE).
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
  throw: { T: 0.68, h: 0.3, dmg: 2.6, st: [30, 165] }
};
const VO_CHAIN = ['jab', 'cross', 'hook', 'kick'], VO_PARRY = 0.3, VO_WIND = 0.36, VO_HIT = 0.4;   // VO_HIT: where in a pose the blow lands (0..1)
const VO = { on: false, g: 0, t0: -9, up: -9, st: 100, brk: 0, step: 0, last: -9, mv: null, ctr: null, ctrT: -9, n: { block: 0, parry: 0, counter: 0, chain: 0 } };

/* ---------- the player's blows ---------- */
function voAlive(e) { return !!e && e.state !== 'dead' && e.state !== 'down' && !(e.knockT > 0) && !e.gone && !e.inCar; }
// who stands in front, to turn the body to them; foe: only those who are after the player (all round, nobody in front)
function voNear(r, arc, foe) {
  let b = null, bd = r; const t = e => { if (!voAlive(e) || foe && !ZK[e.kind] && e.tgt !== P) return; const d = dist(P.x, P.y, e.x, e.y) - (ZK[e.kind] ? ZK[e.kind].r - 6 : 0); if (d < bd && Math.abs(wrapAng(Math.atan2(e.y - P.y, e.x - P.x) - P.aim)) < arc) { bd = d; b = e; } };
  zombies.forEach(t); for (const e of gangers) if (!friendlyCrew(e.crew)) t(e); raiders.forEach(t); return b;
}
function voPunch() {   // instead of the single jab: the next blow of the chain. Returns the time until the next one
  const ctr = VO.ctr && VO.ctrT > G.t && voAlive(VO.ctr) && dist(P.x, P.y, VO.ctr.x, VO.ctr.y) < 34 ? VO.ctr : null; let k;
  if (ctr) { k = ctr.kind === 'tank' || ctr.kind === 'king' ? 'hook' : 'throw'; P.aim = Math.atan2(ctr.y - P.y, ctr.x - P.x); }
  else { if (G.t - VO.last > 0.75) VO.step = 0; k = VO_CHAIN[VO.step]; VO.step = (VO.step + 1) % 4; const e = voNear(30, 0.9) || voNear(24, 7, true); if (e) P.aim = Math.atan2(e.y - P.y, e.x - P.x); }
  const M = VO_MV[k]; VO.mv = { k, t: 0, M, hit: false, ctr }; VO.last = G.t + M.T; P.punchT = M.T; P.a = P.aim; VO.ctr = null;
  if (ctr) VO.n.counter++; else if (k === 'kick') VO.n.chain++;
  const e = ctr || voNear(30, 0.6); if (e && dist(P.x, P.y, e.x, e.y) > 13) { P.vx += Math.cos(P.aim) * 26; P.vy += Math.sin(P.aim) * 26; }   // a step in
  sfxSwing(P.x, P.y); return M.T * 0.96;
}
function voLand(m) {
  if (leoHigh()) return;
  const M = m.M, K = skK('don') * gymK() * M.dmg * (m.ctr && m.k === 'hook' ? 2.4 : 1), ca = Math.cos(P.aim), sa = Math.sin(P.aim), far = m.k === 'kick' ? 18 : 15, hx = P.x + ca * far, hy = P.y + sa * far, R = 15; let hit = 0;
  MELEE_NOW = true; FP_SRC = FIGHTPHYS.on ? { w: Object.assign({}, WEAP.fist, { st: M.st }), a: P } : null;
  try {
    const only = m.ctr && m.k === 'throw' ? m.ctr : null, near = (e, r) => only ? e === only : dist2(e.x, e.y, hx, hy) < r * r;
    for (const z of zombies) if (z.state !== 'dead' && near(z, 14 + ZK[z.kind].r)) { hurtZombie(z, WEAP.fist.dmg * K, ca, sa, true); hit = 1; }
    for (const p of peds) if (p.state !== 'down' && near(p, R)) { knockPed(p, null, ca, sa, 120); p.downT = rr(3, 5); crime('punch'); hit = 1; }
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
  if (!hit) return; voThud(hx, hy, m.k === 'kick' || m.k === 'throw' || m.k === 'hook' && !!m.ctr);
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
  const m = VO.mv; if (!m) return; m.t += dt;
  if (P.downT > 0 || P.car || !P.active) { VO.mv = null; return; }
  if (!m.hit && m.t >= m.M.h) { m.hit = true; voLand(m); }
  if (m.t >= m.M.T) VO.mv = null;
}
function voSlow() { return VO.on ? 0.55 : 1; }
function voFace() {   // on guard the body turns to whoever is about to strike
  if (!VO.on) return; let b = null, bd = 34;
  for (const L of [gangers, zombies, raiders]) for (const e of L) if (voAlive(e) && (e.voW > 0 || e.tgt === P)) { const d = dist(P.x, P.y, e.x, e.y) - (e.lp ? 90 : e.voW > 0 ? 14 : 0); if (d < bd) { bd = d; b = e; } }
  if (b) P.aim = Math.atan2(b.y - P.y, b.x - P.x);
}
// a blow of d points from direction `from` by src: what is left of it. -1: turned aside
function voTake(d, from, src) {
  if (!VO.on || Math.abs(wrapAng(from - P.aim)) > 1.25) return d;
  const heavy = !!src && (src.kind === 'tank' || src.kind === 'king'), px = -Math.cos(from), py = -Math.sin(from);
  if (G.t - VO.t0 < VO_PARRY && src && src.kind !== 'king') {
    VO.ctr = src; VO.ctrT = G.t + 1.2; VO.n.parry++; VO.st = Math.min(100, VO.st + 20); src.voW = 0; src.fpx = -px * -8; src.fpy = -py * -8;
    if (ZK[src.kind]) { src.state = 'stun'; src.stunT = heavy ? 0.7 : 1.1; } else { src.fpT = Math.max(src.fpT || 0, 1); src.fireCD = Math.max(src.fireCD || 0, 1.3); src.swingT = 0; }
    floatText(P.x, P.y, 'ĐỠ ĐẸP · ĐÁNH LẠI!', '#7dffa8'); camShake(2);
    nz(0.05, 2600, 0.5, 'bandpass', 1.2); tone(660, 0.12, 0.16, 'triangle', 0, 990); return -1;
  }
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
  if (!(e.voW > 0)) { e.voW = VO_WIND; e.voK = VO_CHAIN[Math.random() * 4 | 0]; return true; }
  e.voW -= dt; if (e.voW > 0) return true; e.voW = 0; return false;
}

/* ---------- how it looks ---------- */
const _vo = { k: null, p: 0, g: 0, b: false }, _voE = { k: null, p: 0, g: 0, b: false };
function voMine() {
  const m = VO.mv; if (!m && VO.g < 0.02) return undefined;
  _vo.k = m ? m.k : null; _vo.p = m ? m.t < m.M.h ? m.t / m.M.h * VO_HIT : VO_HIT + (m.t - m.M.h) / (m.M.T - m.M.h) * (1 - VO_HIT) : 0; _vo.g = m ? 0.6 : VO.g; _vo.b = P.weapon !== 'fist'; return _vo;
}
function voOf(e) {   // a fighter who is not the player (6b-allies.js)
  const fist = e.weapon === 'fist', G1 = e.voG > G.t; if (!fist && !G1) return undefined;
  _voE.b = !fist; _voE.g = G1 ? 1 : e.tgt && foeNear(e) && fist ? 0.75 : 0; _voE.k = null; _voE.p = 0;
  if (!G1 && e.voW > 0) { _voE.k = e.voK; _voE.p = VO_HIT * (1 - e.voW / VO_WIND); }
  else if (e.swingT > 0 && e.voH !== undefined && G.t - e.voH < 0.32) { _voE.k = e.voK || 'jab'; _voE.p = VO_HIT + (G.t - e.voH) / 0.32 * (1 - VO_HIT); }
  return _voE.k || _voE.g ? _voE : undefined;
}
// a leg reached to a place takes its toes along
const _vf = new Float32Array(12);
function voLeg(q, x, y, z, px, py, pz, w) {
  const F = RG[RB[q === 'l' ? 'foot.L' : 'foot.R']], T = RG[RB[q === 'l' ? 'toe.L' : 'toe.R']]; _vf.set(F); rpReach(q, x, y, z, px, py, pz, w);
  let s2 = 0; for (let j = 0; j < 3; j++) s2 += _vf[j] * _vf[j]; const O = new Float32Array(T), Q = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) Q.push((F[i * 4] * _vf[j * 4] + F[i * 4 + 1] * _vf[j * 4 + 1] + F[i * 4 + 2] * _vf[j * 4 + 2]) / s2);
  for (let i = 0; i < 3; i++) for (let c = 0; c < 4; c++) { let v = 0; for (let j = 0; j < 3; j++) v += Q[i * 3 + j] * (O[j * 4 + c] - (c === 3 ? _vf[j * 4 + 3] : 0)); T[i * 4 + c] = v + (c === 3 ? F[i * 4 + 3] : 0); }
}
// arms, chest and leg in the body's own metres (+x its left, +z forward)
function voPose(st, v, o) {
  const N = RG[RB.neck], hp = RG[RB.hips], hd = RG[RB.head], B = RG[RB['spine.001']], k = v.k, p = v.p, g = v.g, hit = k ? p < VO_HIT ? smooth01(p, 0, VO_HIT) : 1 - smooth01(p, VO_HIT + 0.12, 1) : 0, back = k ? smooth01(p, 0, 0.2) * (1 - smooth01(p, 0.2, VO_HIT)) : 0;
  const still = st.m < 0.35, w = clamp(Math.max(g, k ? 1 : 0), 0, 1), turn = (l, an) => rpTurnBones(GAIT_UP, l[3], l[7], l[11], 0, 1, 0, an), bend = an => rpTurnBones(GAIT_UP, B[3], B[7], B[11], 1, 0, 0, an);
  const low = o.fp ? -0.16 : 0;
  // a fighter's stance: left foot ahead, knees soft
  if (still && !o.crouch && w > 0.05 && !o.fp) {
    const L = RG[RB['foot.L']], R = RG[RB['foot.R']], lx = L[3], ly = L[7], lz = L[11], rx = R[3], ry = R[7], rz = R[11], d = 0.05 * w; for (const b of GAIT_ALL) RG[b][7] -= d;
    voLeg('l', lx + 0.03, ly, lz + 0.17, 0.15, 0, 1, w); if (k !== 'kick') voLeg('r', rx - 0.05, ry, rz - 0.17, -0.25, 0, 1, w);
  }
  if (k === 'jab') turn(B, -0.35 * hit + 0.1 * back); else if (k === 'cross') turn(B, 0.6 * hit - 0.15 * back); else if (k === 'hook') turn(B, -0.75 * hit + 0.45 * back);
  else if (k === 'kick') { turn(B, 0.35 * hit); bend(-0.38 * hit); } else if (k === 'throw') { turn(B, -0.5 + 1.5 * smooth01(p, 0.25, 0.75)); bend(0.55 * hit); }
  else if (g > 0) bend(0.1 * g);
  if (k === 'kick') { const q = smooth01(p, 0, 0.26) * (1 - smooth01(p, 0.72, 1)), e = smooth01(p, 0.2, VO_HIT) * (1 - smooth01(p, VO_HIT + 0.1, 0.8)); voLeg('r', -0.1 + 0.06 * e, hp[7] - 0.34 + 0.46 * e, 0.24 + 0.62 * e, -0.3, 0.6, 1, q); }
  if (v.b) { if (g > 0 && !k) rpReach('R', -0.02, N[7] + 0.02 + low, 0.36, -1, -0.4, 0.1, g * 0.9); return; }   // a blade held across
  const gy = hd[7] + 0.0 + low, tL = [0.1, gy, 0.3], tR = [-0.09, gy - 0.05, 0.2], y = N[7] + 0.03;   // both fists before the face
  if (k === 'jab') { tL[0] = lerp(0.12, -0.02, hit); tL[1] = lerp(gy, y + 0.04, hit); tL[2] = 0.24 - 0.08 * back + 0.46 * hit; }
  else if (k === 'cross') { tR[0] = lerp(-0.12, 0.02, hit); tR[1] = lerp(gy, y + 0.03, hit); tR[2] = 0.18 - 0.1 * back + 0.54 * hit; }
  else if (k === 'hook') { tL[0] = 0.12 + 0.42 * back - 0.16 * hit; tL[1] = y + 0.02; tL[2] = 0.24 - 0.02 * back + 0.28 * hit; }
  else if (k === 'throw') { const a = smooth01(p, 0, 0.25), b = smooth01(p, 0.3, 0.6), c = 1 - smooth01(p, 0.75, 1); tL[0] = lerp(0.1, 0.02 - 0.3 * b, a * c); tR[0] = lerp(-0.09, -0.08 - 0.3 * b, a * c); tL[1] = lerp(gy, y - 0.05 - 0.6 * b, a * c); tR[1] = lerp(gy, y + 0.05 - 0.62 * b, a * c); tL[2] = lerp(0.3, 0.5 - 0.12 * b, a * c); tR[2] = lerp(0.2, 0.5 - 0.1 * b, a * c); }
  rpReach('L', tL[0], tL[1], tL[2], k === 'hook' ? 1 : 0.5, k === 'hook' ? 0.1 : -1, -0.2, w); rpReach('R', tR[0], tR[1], tR[2], -0.5, -1, -0.2, w);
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
