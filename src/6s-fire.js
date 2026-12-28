/* ---------- fire, smoke and explosions (người dùng yêu cầu: khói lửa cháy nổ đẹp hơn) ----------
   explodeFx: a white flash, a fireball that rises, swells, darkens and turns into black smoke,
   flame tongues, a dust ring along the ground, embers drifting on the wind, debris (some of it burning).
   A wreck keeps burning for BURN_T seconds (wreckBurn): flames over the body, a smoke column leaning
   with the wind, embers, a flickering glow on the ground and a light that lights the walls (gatherLights).
   Smoke and embers drift with the wind (windV, from G.wind / G.gust: the same direction the rain slants). */
const BURN_T = 22;          // seconds a wreck burns after it blows up
const BURN_MAX = 6;         // wrecks burning at full length at once (more burn shorter)
const FIRE = { burns: 0, booms: 0 };   // counters for the tests
PART_MAX = LOWEND ? 460 : 820;
function fxK() { return LOWEND ? 0.5 : 1; }
// the wind that carries smoke and embers: a light breeze plus the weather's wind and its gusts
function windV() { const w = 5 + (G.wind || 0) * 25 + (G.gust || 0) * 90; return [w * 0.917, w * 0.397]; }
function plume(x, y, h, big, lit) {
  addPart('plume', x + rr(-4, 4), y + rr(-4, 4), rr(-8, 8), rr(-8, 8), big ? rr(3.2, 5.2) : rr(2.2, 3.6), big ? rr(8, 13) : rr(5, 8),
    { h, vh: big ? rr(16, 34) : rr(12, 22), grow: big ? rr(9, 15) : rr(6, 10), g: rr(26, 58), wind: 1, lit: lit ? 1 : 0, spin: rr(-0.8, 0.8) });
}
function ember(x, y, h, s) {
  const a = Math.random() * TAU, v = rr(10, s || 60);
  addPart('ember', x, y, Math.cos(a) * v, Math.sin(a) * v, rr(1.1, 2.6), rr(1, 1.9), { h, vh: rr(25, 70), wind: 0.8, ph: Math.random() * TAU });
}
function explodeFx(x, y) {
  const k = fxK(); FIRE.booms++;
  if (TNC_FX.warm) phoFx('no', 402, x, y, { s: 1.9, light: 0.5 }, 0.4);   // the library's fireball on top (6zzz9-tutien.js)
  addPart('flash', x, y, 0, 0, 0.18, 80);
  addPart('ring', x, y, 0, 0, 0.5, 10);
  addPart('glow', x, y, 0, 0, 0.9, 300);
  // the fireball
  for (let i = 0; i < 18 * k; i++) {
    const a = Math.random() * TAU, s = rr(15, 105), o = rr(0, 10);
    addPart('fball', x + Math.cos(a) * o, y + Math.sin(a) * o, Math.cos(a) * s, Math.sin(a) * s, rr(0.55, 1.05), rr(7, 12), { h: rr(4, 14), vh: rr(18, 58), grow: rr(10, 18) });
  }
  // flame tongues thrown out
  for (let i = 0; i < 14 * k; i++) { const a = Math.random() * TAU, s = rr(80, 260); addPart('fire', x, y, Math.cos(a) * s, Math.sin(a) * s, rr(0.3, 0.6), rr(5, 10), { h: rr(2, 8), vh: rr(5, 30) }); }
  // a black smoke cloud that rises and leans with the wind
  for (let i = 0; i < 14 * k; i++) plume(x + rr(-12, 12), y + rr(-12, 12), rr(6, 24), true, true);
  // dust pushed out along the ground
  const nd = Math.round(18 * k);
  for (let i = 0; i < nd; i++) { const a = i / nd * TAU + rr(-0.1, 0.1), s = rr(190, 300); addPart('puff', x + Math.cos(a) * 12, y + Math.sin(a) * 12, Math.cos(a) * s, Math.sin(a) * s, rr(0.55, 0.85), rr(4, 6.5), { c: '#8f8576', h: 2.5, vh: rr(2, 8) }); }
  for (let i = 0; i < 24 * k; i++) ember(x + rr(-6, 6), y + rr(-6, 6), rr(6, 18), 220);
  // debris, half of it burning (a trail of flame and smoke while it flies)
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, s = rr(120, 320); addPart('debris', x, y, Math.cos(a) * s, Math.sin(a) * s, rr(0.8, 1.5), 3, { rot: Math.random() * TAU, vr: rr(-12, 12), c: '#2b2724', burn: Math.random() < 0.5 }); }
  sparks(x, y, Math.round(14 * k));
}
// a car on fire before it blows up (v.dead && !v.wreck, v.fireT counts down from 3.4): the flames grow under the bonnet
function carBurn(v, dt) {
  const t = clamp(1 - v.fireT / 3.4, 0, 1), k = fxK(), c = Math.cos(v.a), s = Math.sin(v.a), fx = v.x + c * v.d.L * 0.28, fy = v.y + s * v.d.L * 0.28;
  if (!inView(v.x, v.y, 120) && dist2(v.x, v.y, cam.x, cam.y) > 700 * 700) return;
  const W = windV();
  if (Math.random() < dt * (28 + 50 * t) * k) addPart('fire', fx + rr(-7, 7), fy + rr(-6, 6), rr(-10, 10) + W[0] * 0.3, rr(-10, 10) + W[1] * 0.3, rr(0.25, 0.55), rr(4, 8) * (0.7 + t * 0.6), { h: rr(5, 10), vh: rr(14, 32) });
  if (Math.random() < dt * (5 + 8 * t) * k) plume(fx, fy, 10, t > 0.5, true);
  if (Math.random() < dt * 4 * k) ember(fx, fy, 10, 50);
  if (Math.random() < dt * 2.5 * t) sparks(fx, fy, 3);
}
// a wreck after the blast: burns hard, then dies down over the last 7 seconds, then only smoulders
function wreckBurn(v, dt) {
  if (!(v.burnT > 0)) { if (Math.random() < 0.04) smoke(v.x, v.y, true, false); return; }
  v.burnT -= dt;
  const near = dist2(v.x, v.y, cam.x, cam.y);
  if (!inView(v.x, v.y, 120) && near > 700 * 700) return;
  const k = Math.min(1, v.burnT / 7), f = fxK() * k, c = Math.cos(v.a), s = Math.sin(v.a), L = v.d.L * 0.4, Wd = v.d.W * 0.35, W = windV();
  const spot = () => { const u = rr(-1, 1), w = rr(-1, 1); return [v.x + c * u * L - s * w * Wd, v.y + s * u * L + c * w * Wd]; };
  if (Math.random() < dt * 42 * f) { const p = spot(); addPart('fire', p[0], p[1], rr(-6, 6) + W[0] * 0.35, rr(-6, 6) + W[1] * 0.35, rr(0.35, 0.75), rr(4, 8.5) * (0.55 + k * 0.45), { h: rr(4, 9), vh: rr(14, 30) }); }
  if (Math.random() < dt * 7 * f) { const p = spot(); plume(p[0], p[1], 12, k > 0.5, true); }
  if (Math.random() < dt * 5 * f) { const p = spot(); ember(p[0], p[1], 10, 40); }
  if (Math.random() < dt * 3) addPart('fglow', v.x, v.y, 0, 0, 0.45, 150 + 70 * k, { fl: k });
  if (near < 500 * 500 && Math.random() < dt * 1.6 * k) sfxPop(v.x + rr(-8, 8), v.y + rr(-8, 8), 'snap');
}
// called from explode (1-core.js): set the wreck alight
function wreckIgnite(v) {
  if (v.type === 'moto') return;
  let n = 0; for (const o of vehicles) if (o.burnT > 0) n++;
  v.burnT = n < BURN_MAX ? rr(BURN_T - 3, BURN_T + 3) : rr(6, 9);
  FIRE.burns++;
}
// the light of a fire, flickering smoothly (not a strobe)
function fireFlicker(seed) { return 0.72 + 0.16 * Math.sin(G.t * 13 + seed) + 0.12 * Math.sin(G.t * 31.7 + seed * 2.3); }
// spawns asked for by updateParts (it walks the list backwards, so it cannot add to it there)
const _fxSpawn = [];
function fxPartStep(p, dt, W) {
  if (p.wind) { p.x += W[0] * p.wind * dt; p.y += W[1] * p.wind * dt; }
  if (p.burn && p.h !== undefined && p.h > 0.7 && Math.random() < dt * 30) _fxSpawn.push(['fire', p.x, p.y, 0, 0, rr(0.15, 0.3), rr(2, 3.5), { h: p.h, vh: 6 }]);
  if (p.burn && p.h !== undefined && Math.random() < dt * 10) _fxSpawn.push(['smoke', p.x, p.y, 0, 0, rr(0.6, 1), rr(2, 3), { g: 50, grow: 6, h: p.h, vh: 10 }]);
  if (p.k === 'fball' && !p.sm && p.life < p.max * 0.4) {
    p.sm = 1;
    _fxSpawn.push(['plume', p.x, p.y, p.vx * 0.3, p.vy * 0.3, rr(2.4, 3.8), p.r * 0.85, { h: (p.h || 8) + 4, vh: rr(10, 24), grow: 9, g: rr(32, 60), wind: 1, lit: 1, spin: rr(-0.8, 0.8) }]);
  }
}
function fxFlush() { while (_fxSpawn.length) { const s = _fxSpawn.pop(); addPart(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7]); } }
// drawing the new kinds (drawParticles3 in 3c-dyn.js hands them here)
function drawFxPart(p, a, dt, bn, ba, aq) {
  switch (p.k) {
    case 'flash': qPush(ba, p.x, (p.z0 || 0) + 14, p.y, p.r * (0.7 + a * 0.9) * 2, ...atCell(AT.flash), p.x, 1, 1, 0.92, 0.72, a); qPush(aq, p.x, (p.z0 || 0) + 0.9, p.y, 0, p.r * 4, p.r * 4, ...atCell(AT.soft), 1, 0.8, 0.5, a * 0.8); return true;
    case 'fball': {
      p.vh *= 1 - Math.min(1, dt * 1.4);
      const age = 1 - a, u = clamp(age / 0.55, 0, 1), w = clamp((age - 0.55) / 0.45, 0, 1);
      const r = 1, g = 0.95 - 0.37 * u - 0.38 * w, b = 0.78 - 0.58 * u - 0.12 * w, al = Math.min(1, a / 0.3) * (1 - 0.35 * w);
      qPush(ba, p.x, (p.z0 || 0) + p.h, p.y, p.r * 2.3, ...atCell(AT.fire), p.x * 0.05, 1, r * (1 - 0.4 * w), g, Math.max(0.04, b), al);
      return true;
    }
    case 'plume': {
      p.vh *= 1 - Math.min(1, dt * 0.25);
      const al = Math.min(1, (1 - a) * 7) * Math.pow(a, 0.8) * 0.62, g = p.g / 255 * (1 - R3.night * 0.55);
      const warm = p.lit ? clamp(1 - p.h / 45, 0, 1) * (0.25 + R3.night * 0.5) : 0;
      qPush(bn, p.x, (p.z0 || 0) + p.h, p.y, p.r * 2.6, ...atCell(AT.smoke), p.x * 0.01 + (1 - a) * (p.spin || 0), 1, g + warm * 0.75, g + warm * 0.32, g * 1.02 + warm * 0.08, al);
      return true;
    }
    case 'ember': {
      p.vh *= 1 - Math.min(1, dt * 0.9); p.x += Math.sin(G.t * 3 + p.ph) * dt * 9;
      const fl = 0.6 + 0.4 * Math.sin(G.t * 21 + p.ph);
      qPush(ba, p.x, (p.z0 || 0) + p.h, p.y, p.r * (0.6 + a * 0.5), ...atCell(AT.spark), 0, 1, 1, 0.5 + 0.35 * a, 0.12, Math.min(1, a * 2) * fl);
      return true;
    }
    case 'fglow': { const fl = fireFlicker(p.x); qPush(aq, p.x, (p.z0 || 0) + 0.8, p.y, 0, p.r, p.r, ...atCell(AT.soft), 1, 0.5, 0.18, (0.22 + R3.night * 0.5) * p.fl * fl * Math.min(1, a * 3)); return true; }
  }
  return false;
}
