'use strict';
/* =====================================================================
   BẮN SÚNG ĐÃ TAY (người dùng yêu cầu): súng giật thật, băng đạn và nạp đạn (phím Y / nút NẠP), trúng đầu, trúng chân,
   chớp lửa đầu nòng, khói, tiếng súng nhiều lớp. Chỉ dành cho người chơi; người máy vẫn bắn như cũ (6-combat.js).
   P.ammo[k] vẫn là TỔNG số đạn (bản lưu, tiệm súng, bài kiểm tra); SUNG.mag[k] là số viên đang nằm trong súng.
   ===================================================================== */
const SUNG = { mag: {}, re: null, vy: 0, vx: 0, by: 0, bx: 0, gk: 0, bloom: 0, heat: 0, shotT: -9, act: 0, actK: '', stop: 0, zone: null, heads: 0, legs: 0, reloads: 0, wisp: 0, ads: false, side: 1 };
// mag rounds in the gun (0: loaded one at a time inside w.rate), re seconds to reload (one: per shell), up / sd kick of the
// view (radians), gk kick of the arms, fl size of the flash, bl how fast the aim opens, act: a pump or a bolt between shots
const SUNG_K = {
  pistol: { mag: 12, re: 1.25, up: 0.012, sd: 0.004, gk: 0.6, fl: 1, bl: 0.16 }, revolver: { mag: 6, re: 2, up: 0.027, sd: 0.006, gk: 1, fl: 1.5, bl: 0.3 }, autopis: { mag: 20, re: 1.4, up: 0.006, sd: 0.005, gk: 0.35, fl: 0.8, bl: 0.08 }, sawed: { mag: 2, re: 1.5, up: 0.05, sd: 0.014, gk: 1.2, fl: 2, bl: 0.6 },
  smg: { mag: 30, re: 1.6, up: 0.0055, sd: 0.0045, gk: 0.35, fl: 0.85, bl: 0.07 }, rifle: { mag: 10, re: 1.7, up: 0.019, sd: 0.005, gk: 0.75, fl: 1.3, bl: 0.2 }, assault: { mag: 30, re: 1.9, up: 0.0075, sd: 0.005, gk: 0.45, fl: 1.15, bl: 0.08 }, lmg: { mag: 100, re: 3.6, up: 0.007, sd: 0.0065, gk: 0.5, fl: 1.35, bl: 0.05 },
  sniper: { mag: 5, re: 2.4, up: 0.05, sd: 0.008, gk: 1.1, fl: 1.9, bl: 0.6, act: 1 }, shotgun: { mag: 6, re: 0.42, one: true, up: 0.042, sd: 0.01, gk: 1.1, fl: 1.8, bl: 0.5, act: 1 }, phaohoa: { mag: 4, re: 1.6, up: 0.02, sd: 0.006, gk: 0.8, fl: 1.4, bl: 0.2 },
  crossbow: { mag: 0, up: 0.008, sd: 0.002, gk: 0.5, fl: 0, bl: 0.3 }, taser: { mag: 0, up: 0.004, sd: 0.001, gk: 0.3, fl: 0, bl: 0.2 }, launcher: { mag: 0, up: 0.034, sd: 0.008, gk: 1.1, fl: 1.2, bl: 0.4 }, rocket: { mag: 0, up: 0.05, sd: 0.01, gk: 1.3, fl: 0, bl: 0.6 }, flamer: { mag: 0, up: 0.0004, sd: 0.0006, gk: 0.12, fl: 0, bl: 0 },
};
const SUNG_N = {}; for (const k in SUNG_K) SUNG_N[WEAP[k].name] = SUNG_K[k];
const SUNG_CALM = REDUCED_MOTION ? 0.3 : 1;

/* ---------- the magazine ---------- */
function sungMag(k) { const K = SUNG_K[k]; if (!K || !K.mag) return P.ammo[k] || 0; const m = SUNG.mag[k]; return Math.min(m === undefined ? K.mag : m, K.mag, P.ammo[k] || 0); }
function sungReset() { SUNG.actK = ''; SUNG.shotT = -9; SUNG.mag = {}; SUNG.re = null; SUNG.vy = SUNG.vx = SUNG.by = SUNG.bx = SUNG.gk = SUNG.bloom = SUNG.heat = SUNG.act = 0; }
// starts reloading; wait: a moment first (the last shot is still ringing)
function sungReload(wait) {
  const k = P.weapon, K = SUNG_K[k]; if (!K || !K.mag || SUNG.re && !SUNG.re.vis || !P.active || P.downT > 0 || G.over) return false;
  const m = sungMag(k); if (m >= Math.min(K.mag, P.ammo[k])) return false;
  SUNG.re = { k, t: -(wait || 0), T: K.re * (1 - 0.08 * skRank('sung')), n: 0, st: 0, one: !!K.one }; return true;
}
function sungKey() { if (P.weapon === 'phep') { tnNext(); return; } if (P.active && !G.over && isGun(P.weapon) && !sungReload()) { if (!SUNG.re && P.ammo[P.weapon] > 0) toast(SUNG_K[P.weapon] && SUNG_K[P.weapon].mag ? 'Băng đạn đang đầy' : 'Súng này tự nạp sau mỗi phát', 1.4); } }
// may the trigger be pulled? An empty gun reloads by itself; a new press stops loading shells one by one
function sungCan(w, k) {
  if (w.melee || w.throw || !(P.ammo[k] > 0)) return true; const K = SUNG_K[k]; if (!K || !K.mag) return true;
  const R = SUNG.re; if (R && !R.vis && R.k === k) { if (R.one && sungMag(k) > 0 && P.fireQ > 0) { SUNG.re = null; return true; } return false; }
  if (sungMag(k) <= 0) { sfxEmpty(); P.fireCD = Math.max(P.fireCD, 0.12); sungReload(); return false; }
  return true;
}
const sungClick = (f, g, d) => { nz(0.03, f, g, 'bandpass', 2.5, null, now0() + (d || 0)); tone(f * 0.5, 0.02, g * 0.3, 'square', now0() + (d || 0)); };
function sungTick(dt) {
  SUNG.gk *= Math.exp(-dt * 13); if (SUNG.gk < 0.004) SUNG.gk = 0; const idle = G.t - SUNG.shotT; SUNG.bloom = Math.max(0, SUNG.bloom - dt * (idle > 0.2 ? 2.6 : 0.2)); SUNG.heat = Math.max(0, SUNG.heat - dt * 0.35);
  const w = WEAP[P.weapon], K = SUNG_K[P.weapon];
  SUNG.ads = !!K && !P.car && P.aiming && P.gunUp > 0.4 && (IN.mouse.aim || IN.codes.has('NumpadDecimal'));
  if (SUNG.act > 0 && (SUNG.act -= dt) <= 0 && SUNG.actK === P.weapon) { sungClick(1500, 0.28); sungClick(2300, 0.26, 0.13); SUNG.gk = Math.max(SUNG.gk, 0.3); }
  // smoke curls out of a hot barrel once the shooting stops
  if (K && SUNG.heat > 0.45 && idle > 0.18 && idle < 1.6 && !P.car && (SUNG.wisp -= dt) < 0) { SUNG.wisp = 0.07; const m = muzzleAt(P.x, P.y, P.aiming ? P.aim : P.a, P.gunUp > 0.6 ? w.tip : w.tip * 0.7); vkPuff(m.x, m.y, (P.ez || groundZ(P.x, P.y)) + (P.gunUp > 0.6 ? GUN_Y : GUN_Y - 6), rr(-2, 2), rr(-2, 2), rr(0.5, 0.9), 0.5, rr(9, 15)); }
  const R = SUNG.re; if (!R) return;
  if (R.k !== P.weapon || P.downT > 0 || G.over || !P.active) { SUNG.re = null; return; }
  R.t += dt; if (R.t < 0) return; const p = R.t / R.T;
  if (R.vis) { if (R.st === 0 && p > 0.45) { R.st = 1; sungClick(1300, 0.16); } if (p >= 1) { sungClick(2200, 0.18); SUNG.re = null; } return; }
  if (R.one) {   // shell after shell
    if (p >= 1) { R.t = 0; R.n++; SUNG.mag[R.k] = sungMag(R.k) + 1; sungClick(1100 + R.n * 60, 0.24); if (sungMag(R.k) >= Math.min(SUNG_K[R.k].mag, P.ammo[R.k])) { SUNG.re = null; SUNG.reloads++; SUNG.act = 0.12; SUNG.actK = R.k; } }
    return;
  }
  if (R.st === 0 && p > 0.16) { R.st = 1; sungClick(1700, 0.24); nz(0.05, 700, 0.12, 'bandpass', 1.4); const a = P.aiming ? P.aim : P.a; if (!P.car && R.k !== 'revolver' && R.k !== 'sawed') addPart('shell', P.x + Math.cos(a) * 6, P.y + Math.sin(a) * 6, rr(-8, 8), rr(-8, 8), 2.4, 1, { c: '#23252b', h: 11, vh: -10, rot: rr(0, 6), vr: rr(-5, 5), sz: 1.3 }); }   // the empty magazine drops
  else if (R.st === 1 && p > 0.62) { R.st = 2; sungClick(1050, 0.34); tone(190, 0.05, 0.14, 'square', 0, 120); SUNG.gk = Math.max(SUNG.gk, 0.25); }
  else if (R.st === 2 && p > 0.86) { R.st = 3; sungClick(2500, 0.28); sungClick(1800, 0.24, 0.07); }
  if (p >= 1) { SUNG.mag[R.k] = Math.min(SUNG_K[R.k].mag, P.ammo[R.k]); SUNG.re = null; SUNG.reloads++; }
}
// 0..1 through the reload for the arms (3w-people.js), 0 when not reloading
// Distance along the weapon's own axis, shared by the wrist and the sliding grip.
// Use the animation clock only. It never changes firing rate, ammo or hit tests.
function sungPump() {
  if (P.weapon !== 'shotgun' || SUNG.actK !== 'shotgun' || SUNG.re || sungMag('shotgun') <= 0) return 0;
  const t = (G.t - SUNG.shotT) / WEAP.shotgun.rate;
  return 1.82 * smooth01(t, 0.19, 0.42) * (1 - smooth01(t, 0.46, 0.68));
}
function sungRe() { const R = SUNG.re; if (!R || R.t < 0) return 0; const p = clamp(R.t / R.T, 0.001, 1); return R.one ? 0.2 + 0.45 * p : p; }

/* ---------- one shot of the player ---------- */
// how wide the shot may stray: the first is true, a long burst or walking opens it; pellets keep their pattern
function sungSpr(w) { return (w.pellets || 1) > 1 ? 1 : 0.55 + SUNG.bloom * 1.1 + Math.min(1, Math.hypot(P.vx, P.vy) / 60) * 0.4; }
function sungW(w) { return w.spread ? Object.assign({}, w, { spread: w.spread * sungSpr(w) }) : w; }
function sungShot(w, k) {   // called after P.ammo[k] went down by one
  const K = SUNG_K[k]; if (!K) return; const car = !!P.car, low = P.crouch ? 0.75 : 1, sk = 1 - 0.1 * skRank('sung');
  let left = 1;
  if (K.mag) { left = SUNG.mag[k] = Math.max(0, Math.min(SUNG.mag[k] === undefined ? K.mag : SUNG.mag[k], P.ammo[k] + 1) - 1); if (!(P.ammo[k] > 0)) delete SUNG.mag[k]; if (left <= 0 && P.ammo[k] > 0) { SUNG.re = null; sungReload(Math.min(0.3, w.rate * 0.8)); } }
  else if (K.gk > 0.2 && P.ammo[k] > 0) SUNG.re = { k, t: -0.12, T: Math.max(0.2, w.rate - 0.2), n: 0, st: 0, vis: true };
  SUNG.bloom = Math.min(1, SUNG.bloom + K.bl); SUNG.heat = Math.min(1.2, SUNG.heat + K.gk * 0.13); SUNG.shotT = G.t; SUNG.gk = Math.min(1.4, SUNG.gk * 0.4 + K.gk);
  if (!car) { if (Math.random() < 0.28) SUNG.side = -SUNG.side; SUNG.vy += K.up * low * sk * SUNG_CALM * rr(0.85, 1.15); SUNG.vx += K.sd * low * sk * SUNG_CALM * SUNG.side * rr(0.3, 1.1); }
  // A rapid weapon switch must not reuse the previous gun's cycle.
  SUNG.act = 0; SUNG.actK = '';
  if (K.act && left > 0) { SUNG.act = w.rate * 0.42; SUNG.actK = k; }
  // sound: a thump in the chest, a crack on top, the tail rolling away; the last rounds ring hollow
  const t = now0(), b = Math.min(1, 0.35 + K.gk * 0.6), auto = w.rate < 0.15;
  if (K.fl) { tone(66, 0.1 + 0.08 * b, 0.34 * b, 'sine', t, 27); nz(0.022, 6200, 0.2 * b, 'highpass', 0, null, t); if (!auto || Math.random() < 0.3) nz(0.5 + 0.6 * b, 620, 0.1 * b, 'lowpass', 0, null, t + 0.05); }
  if (K.mag && left > 0 && left <= K.mag * 0.25) tone(1250 + 500 * (1 - left / (K.mag * 0.25)), 0.035, 0.07, 'triangle', t + 0.02);
  if (K.fl && !car) { const m = muzzleAt(P.x, P.y, P.aim, w.tip), n = K.fl > 1.6 ? 3 : auto && Math.random() < 0.6 ? 0 : 1, z = (P.ez || groundZ(P.x, P.y)) + GUN_Y; for (let i = 0; i < n; i++) vkPuff(m.x, m.y, z, Math.cos(P.aim) * rr(12, 40) + rr(-5, 5), Math.sin(P.aim) * rr(12, 40) + rr(-5, 5), rr(0.3, 0.6), rr(0.8, 1.4) * K.fl, rr(2, 8)); }
}
/* ---------- the view kicks ---------- */
function sungCam(dt) {   // called by updateCamera before it looks
  if (P.car || !P.active || CUT.on) { SUNG.vy = SUNG.vx = SUNG.by = SUNG.bx = 0; return; }
  if (SUNG.vy || SUNG.vx) {
    const q = 1 - Math.exp(-dt * 30), y = SUNG.vy * q, x = SUNG.vx * q; SUNG.vy -= y; SUNG.vx -= x; if (SUNG.vy < 1e-5) SUNG.vy = 0; if (Math.abs(SUNG.vx) < 1e-5) SUNG.vx = 0;
    const p0 = CAM.pitch, lo = Math.min(p0, fpView() ? -0.8 : -0.12); CAM.pitch = Math.max(lo, p0 - y); SUNG.by += (p0 - CAM.pitch) * 0.85; CAM.yaw += x; SUNG.bx += x * 0.7;
  }
  // the aim settles back by itself once the finger is off the trigger; pulling the mouse down does it sooner (sungLook)
  if ((SUNG.by || SUNG.bx) && G.t - SUNG.shotT > 0.13) { const q = 1 - Math.exp(-dt * 7.5), y = SUNG.by * q, x = SUNG.bx * q; CAM.pitch += y; SUNG.by -= y; CAM.yaw -= x; SUNG.bx -= x; if (SUNG.by < 1e-4) SUNG.by = 0; if (Math.abs(SUNG.bx) < 1e-4) SUNG.bx = 0; }
}
function sungLook(dy) { if (dy > 0 && SUNG.by > 0) SUNG.by = Math.max(0, SUNG.by - dy); }
function sungEye(eye, f, k) { if (SUNG.gk > 0.01 && !P.car) { const d = SUNG.gk * k * SUNG_CALM; eye[0] -= f[0] * d; eye[1] -= f[1] * d; eye[2] -= f[2] * d; } }
const sungFov = () => SUNG.ads ? GUN_LONG[P.weapon] || P.weapon === 'smg' ? 0.84 : 0.92 : 1;
// a kill holds the picture for a blink (only in loop(), never in the simulation's own steps)
function sungSlow(rdt) { if (!(SUNG.stop > 0)) return 1; SUNG.stop -= rdt; return NET.room ? 1 : 0.15; }

/* ---------- where it hit ---------- */
// what a bullet of the player does by the part under the crosshair; sets SUNG.zone ('head' | 'leg' | null)
function sungZone(h, dx, dy) {
  SUNG.zone = null; const e = h.ent; if (MELEE_NOW || P.car || !e || AIMPT.ent !== e || !(h.kind === 'zombie' || h.kind === 'cop' || h.kind === 'ally' || h.kind === 'ped')) return 1;
  const y = AIMPT.yr, w = WEAP[P.weapon]; if (Math.abs((e.x - h.x) * dy - (e.y - h.y) * dx) > (h.kind === 'zombie' ? 3.4 * zScale(e) : 3.2)) return 1;
  if (y >= 14.6) { SUNG.zone = 'head'; SUNG.heads++; return (w.pellets || 1) > 1 ? 1.35 : e.kind === 'king' ? 1.5 : 2.4; }
  if (y < 6) { SUNG.zone = 'leg'; SUNG.legs++; return 0.8; }
  return 1;
}
function sungAfter(h, dx, dy) {   // the blow is dealt: the body's answer
  const e = h.ent, z = SUNG.zone; if (!e) return; if (e.look && h.kind !== 'veh') { e.look._ht = G.t; e.look._hs = Math.random() < 0.5 ? -1 : 1; }
  if (h.kind === 'veh') { if (!e.ghost) { sparks(h.x, h.y, 5); tone(rr(1500, 2600), 0.09, 0.12 * vol(h.x, h.y), 'triangle', 0, 900, spat(h.x, h.y)); } return; }
  if (z === 'leg') { if (h.kind === 'zombie' && e.state !== 'dead' && !zHeavy(e)) { e.state = 'stun'; e.stunT = Math.max(e.stunT || 0, 0.5); } else if (e.fireCD !== undefined && e.state !== 'down') { e.fpT = Math.max(e.fpT || 0, 0.45); e.fireCD = Math.max(e.fireCD, 0.6); } }
  const kill = e.state === 'down' || e.state === 'dead';
  if (z === 'head') { for (let k = 0; k < (kill ? 6 : 3); k++) addPart('mist', h.x + dx * 2, h.y + dy * 2, dx * rr(20, 90) + rr(-20, 20), dy * rr(20, 90) + rr(-20, 20), rr(0.3, 0.5), rr(1.6, 2.6), { c: h.kind === 'zombie' ? '#4a2614' : '#8a0e12', h: 16, vh: rr(2, 16) }); if (kill && h.kind !== 'ped' && !(SUNG.txT > G.t)) { SUNG.txT = G.t + 0.3; floatText(e.x, e.y - 18, 'TRÚNG ĐẦU!', '#ffd34d'); } }
  if (kill && !REDUCED_MOTION) SUNG.stop = z === 'head' ? 0.075 : 0.045;
}
function sungMarkSfx(kill) { if (SUNG.zone !== 'head') return; const t = now0(); tone(2900, 0.12, 0.13, 'triangle', t, 2500); tone(4300, 0.07, 0.06, 'sine', t); if (kill) nz(0.06, 1400, 0.2, 'bandpass', 1.2, null, t + 0.01); }
// a bullet of the player on a wall or the ground: dust, chips
let _sgN = 0, _sgT = 0;
function sungWall(x, y, dx, dy, w, h) {
  if (_sgT !== G.t) { _sgT = G.t; _sgN = 0; } if (++_sgN > 4 || !inView(x, y, 40)) return; const K = SUNG_N[w.name], b = K ? Math.max(0.8, K.gk + 0.3) : 1, z = clamp(h || GUN_Y, 1, 40) + elevLow(x, y);
  vkPuff(x - dx * 2, y - dy * 2, z, -dx * rr(8, 24), -dy * rr(8, 24), rr(0.45, 0.8), 1.5 * b, rr(3, 9));
  for (let k = 0; k < 3; k++) addPart('shell', x - dx * 2, y - dy * 2, -dx * rr(20, 70) + rr(-30, 30), -dy * rr(20, 70) + rr(-30, 30), rr(0.5, 0.9), 1, { c: pick(['#a79f90', '#8d8578', '#c2b9a8']), h: Math.max(1, z - elevLow(x, y)), vh: rr(10, 60), rot: rr(0, 6), vr: rr(-20, 20), sz: rr(0.35, 0.8) });
}

/* ---------- drawing ---------- */
// the flash at the muzzle: a ball, a jet forward and two to the sides for the long guns (called by drawShots3)
function sungFlash(f, z) {
  if (R3.frame - MT.mzF < 3 && fpDraw() && !P.car && dist2(f.x, f.y, P.x, P.y) < 400) f = Object.assign({}, f, { x: MT.mz[0], y: MT.mz[2] }), z = MT.mz[1];   // at the gun as the player sees it (3u3-mat.js)
  const k = clamp(f.life / 0.06, 0, 1), s = f.s || 1, ba = QB.billA; if (s <= 0) return;
  qPush(ba, f.x, z, f.y, 4.2 * s + 2.4, ...atCell(AT.flash), Math.random() * 3, 1, 1, 0.85, 0.55, k); qPush(ba, f.x, z, f.y, 12 * s, ...atCell(AT.soft), 0, 1, 1, 0.62, 0.25, 0.32 * k);
  if (f.a === undefined) return; const ca = Math.cos(f.a), sa = Math.sin(f.a), L = (4 + f.q * 4) * s;
  qPush(QB.beam, f.x - ca, z, f.y - sa, 0.9 * s, f.x + ca * L, z, f.y + sa * L, AT.beam, 1, 0.86, 0.5, k);
  if (s > 1.1) for (const q of [-1, 1]) qPush(QB.beam, f.x, z, f.y, 0.55 * s, f.x - sa * q * L * 0.42 + ca * L * 0.25, z + 1, f.y + ca * q * L * 0.42 + sa * L * 0.25, AT.beam, 1, 0.75, 0.35, k * 0.85);
}
// the crosshair: opens with the kick, a ring for shot, a filling arc while reloading
function sungCross(c, x, y, hot) {
  const k = P.weapon, w = WEAP[k], K = SUNG_K[k]; if (!K) { ret(c, x, y, hot ? 9 : 7); return; }
  const pel = (w.pellets || 1) > 1 || w.sp === 'flame', sp = (w.spread || 0.02) * sungSpr(w), r = pel ? 17 + SUNG.bloom * 8 + SUNG.gk * 5 : 4 + 34 * (1 - Math.exp(-sp * 9)) + SUNG.gk * 6, L = 6;
  c.beginPath();
  if (pel) for (let q = 0; q < 4; q++) { const a = q * TAU / 4 + 0.35; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.arc(x, y, r, a, a + 0.87); }
  else { c.moveTo(x - r - L, y); c.lineTo(x - r, y); c.moveTo(x + r, y); c.lineTo(x + r + L, y); c.moveTo(x, y - r - L); c.lineTo(x, y - r); c.moveTo(x, y + r); c.lineTo(x, y + r + L); }
  c.moveTo(x + 0.8, y); c.arc(x, y, 0.8, 0, TAU); c.stroke();
}
function sungRing(c, x, y) {
  const R = SUNG.re; if (!R || R.t < 0) return; const K = SUNG_K[R.k], p = R.one ? (sungMag(R.k) + clamp(R.t / R.T, 0, 1)) / Math.min(K.mag, P.ammo[R.k]) : clamp(R.t / R.T, 0, 1);
  c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 5.5; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke(); c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * p); c.stroke(); c.lineCap = 'butt';
}
function sungAmmoText(k) { if (k === 'phep') return tnHud(); const K = SUNG_K[k], a = P.ammo[k]; if (!K || !K.mag) return a === Infinity ? '∞' : String(a); const m = sungMag(k); return m + ' / ' + (a === Infinity ? '∞' : a - m); }
const sungLow = (k, w) => { const K = SUNG_K[k]; return K && K.mag ? sungMag(k) <= Math.ceil(K.mag * 0.25) : P.ammo[k] <= Math.ceil(w.pick * 0.25); };
