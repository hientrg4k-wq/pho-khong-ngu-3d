/* ============ how fast people are ============
   10 game units = 1 metre, so 10 units a second = 1 m/s. People walk at 1.2–1.7 m/s, jog at 3.6, run at 6–7;
   they need a moment to get going and to stop, hardly steer in the air, and jump half a metre high under the
   real pull of the earth. The numbers of the player are all here; the others: FOOT_K (everybody who goes
   through steer(): gangs, police, soldiers, mates, zombies) and manPace() (people at work, in events). */
const MOVE = { walk: 17, jog: 36, run: 72, crouch: 12, cover: 13, grav: 98, moon: 16.2, jump: 30, jumpRun: 27, jumpMoon: 36 };
const FOOT_K = 0.52;
// the speeds written in the old jobs and events → real ones: an errand is a walk, 46 and more a jog or a run
const manPace = sp => sp < 24 ? sp * 0.62 + 3.6 : sp < 44 ? 18.5 + (sp - 24) * 0.15 : sp * 0.67;
// in danger one does not stroll: without Shift the player jogs
const moveHurry = () => G.fightT > G.t || G.stars > 0 || (P.aiming && zombies.some(z => z.state !== 'dead' && dist2(z.x, z.y, P.x, P.y) < 26e4));
function moveGoal(c, mag, run) {   // the speed wanted now. On a phone the stick goes from a stroll over a jog to a run
  let s = run ? MOVE.run : moveHurry() ? MOVE.jog : MOVE.walk;
  if (c.joy && !run) s = mag < 0.5 ? MOVE.walk * mag / 0.5 : Math.max(s, lerp(MOVE.walk, MOVE.jog, clamp((mag - 0.5) / 0.3, 0, 1)));
  if (P.crouch) s = MOVE.crouch * mag; if (P.landT > 0 && P.landK > 0.5) s *= 0.55;
  return s * (RU.fast > 0 ? 1.35 : 1) * beachSlow(P.ez);
}
function moveStep(tx, ty, dt) {   // P.vx, P.vy towards (tx, ty) as legs can: quick to walk, a second and a half to a full run
  const dx = tx - P.vx, dy = ty - P.vy, d = Math.hypot(dx, dy); if (d < 1e-6) return;
  const v = Math.hypot(P.vx, P.vy), t = Math.hypot(tx, ty);
  let a = 150; if (t > v * 0.98) { const co = v > 3 ? (P.vx * tx + P.vy * ty) / (v * t) : 1; a = lerp(170, 88 - 34 * Math.min(1, v / MOVE.run), clamp(co, 0, 1)); }
  if (P.z > 0) a = 9;   // no ground to push against
  let s = Math.min(d, a * dt); if (v > 110 && P.z <= 0) s = Math.max(s, d * Math.min(1, 6 * dt));   // thrown about: that fades by itself
  P.vx += dx / d * s; P.vy += dy / d * s;
}
/* ---------- the jump: knees bent, up, down, knees bent again ---------- */
function jumpStep(dt, c) {
  if (P.landT > 0) P.landT -= dt;
  if (P.vault) { vaultStep(dt); return; }
  if (P.z > 0 || P.vz > 0) {
    P.vz -= (CHEAT.moon ? MOVE.moon : MOVE.grav) * dt; P.z += P.vz * dt;
    if (P.z <= 0) { P.landK = clamp(-P.vz / 42, 0.2, 1) * (Math.hypot(P.vx, P.vy) > 24 ? 0.55 : 1); P.landT = 0.34; P.z = 0; P.vz = 0; puffLand(P.x, P.y); }
  }
  if (P.preT > 0) { P.preT -= dt; if (P.preT <= 0 && P.downT <= 0) { const sp = Math.hypot(P.vx, P.vy); P.vz = CHEAT.moon ? MOVE.jumpMoon : sp > 24 ? MOVE.jumpRun : MOVE.jump; P.z = 0.01; P.jrun = sp > 24 ? 1 : 0; sfxJump(); } }
  else if (c.jump && !P.jumpHeld && P.z <= 0 && P.downT <= 0) { if (!vaultTry(c)) { P.preT = Math.hypot(P.vx, P.vy) > 24 ? 0.05 : 0.14; P.crouch = false; } }
}
// a car or a motorbike in the way, across: over its bonnet with a hand on it
function vaultTry(c) {
  let dx = c.joy ? c.jx : c.mx, dy = c.joy ? c.jy : c.my; const l = Math.hypot(dx || 0, dy || 0); if (l > 0.1) { dx /= l; dy /= l; } else { dx = Math.cos(P.a); dy = Math.sin(P.a); }
  for (const v of vehicles) {
    if (dist2(v.x, v.y, P.x, P.y) > 70 * 70 || !sameLevel(P, v) || Math.hypot(v.vx, v.vy) > 12 || v.boat) continue;
    const ca = Math.cos(v.a), sa = Math.sin(v.a), al = (P.x - v.x) * ca + (P.y - v.y) * sa, ac = -(P.x - v.x) * sa + (P.y - v.y) * ca, s = Math.sign(ac) || 1, W = v.d.W / 2, L = v.d.L / 2;
    if (Math.abs(al) > L || Math.abs(ac) > W + 17 || (-dx * sa + dy * ca) * -s < 0.7) continue;
    const bike = v.d.W < 11, tall = v.type === 'van' || v.type === 'bus' || v.type === 'truck' || v.d.L > 58; if (tall) { continue; }
    const cabin = !bike && al < L * 0.3 && al > -L * 0.72, u = bike ? al : cabin ? L * 0.52 : al, x1 = v.x + ca * u + sa * s * (W + 10), y1 = v.y + sa * u - ca * s * (W + 10);
    if (Math.abs(al - u) > 14 || solidAt(x1, y1) || circAt(x1, y1, 7) || anyVehicleNear(x1, y1, 9)) continue;
    P.vault = { t: 0, T: bike ? 0.75 : 0.95, x0: P.x, y0: P.y, x1, y1, h: bike ? 9.5 : 8.6, a: Math.atan2(y1 - P.y, x1 - P.x) }; P.crouch = false; sfxJump(); return true;
  }
  return false;
}
function vaultStep(dt) {
  const B = P.vault; B.t += dt; const k = Math.min(1, B.t / B.T), e = k * k * (3 - 2 * k); P.x = lerp(B.x0, B.x1, e); P.y = lerp(B.y0, B.y1, e); P.a = B.a;
  P.z = B.h * Math.min(1, 1.35 * Math.sin(Math.PI * k)); P.vx = Math.cos(B.a) * 22; P.vy = Math.sin(B.a) * 22;
  if (k >= 1 || P.downT > 0) { P.vault = null; P.z = 0; P.vz = 0; P.landK = 0.6; P.landT = 0.34; }
}
// what the body does (3w2-gait.js): [knees bent 0–1, in the air 0–1, going up −1…1, a running jump, over a car]
const _jp = [0, 0, 0, 0, 0];
function jumpPose() {
  const L = P.landT > 0 ? P.landT / 0.34 : 0; _jp[0] = P.preT > 0 ? 1 : L ? P.landK * Math.sin(Math.PI * Math.pow(L, 1.6)) : 0;
  _jp[1] = P.z > 0.05 ? 1 : 0; _jp[2] = clamp((P.vz || 0) / 28, -1, 1); _jp[3] = P.z > 0.05 && P.jrun && !P.vault ? 1 : 0; _jp[4] = P.vault ? 1 : 0; return _jp;
}
