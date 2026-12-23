/* =====================================================================
   ZOMBIE ĐÊM MẠNH HƠN (người dùng yêu cầu)
   - The later the night, the stronger the dead (zdK: 0 at dusk, 1 from 23:00 to 4:00): faster, harder
     bites, more health, sharper ears, bigger groups, more often. Story jobs, Đêm Zombie and the big
     attack keep their own strength.
   - Two new kinds: the hunter (hunter, SĂN ĐÊM) crouches, then leaps from afar and throws people down;
     the howler (howler, KẺ HÚ) screams: everything dead nearby hears it, runs, and more come.
   - Their eyes glow in the dark. Head lamps dazzle them (high beam further): they slow down, no leaping.
   - Every fourth night is a blood moon (ĐÊM TRĂNG MÁU): red sky, far more of them, double pay, and a
     reward at dawn for whoever is still standing.
   ===================================================================== */
ZK.hunter = { hp: 110, spd: [66, 80], dmg: 11, r: 8, score: 35 }; ZK.howler = { hp: 95, spd: [44, 52], dmg: 6, r: 8, score: 30 };
FP_MASS.hunter = 58; FP_MASS.howler = 68; FP_ZSTRIKE.hunter = 1300; FP_ZSTRIKE.howler = 900;
const ZD = { blood: false, night: -1, kills: 0, died: false, leaps: 0, howls: 0, red: 0, LEAP_T: 0.55, PREP: 0.5 };
const ZD_COL = { hunter: [0.5, 0.58, 0.78], howler: [1.15, 0.72, 0.66] };

function zdRamp(m) { const h = m / 60; return h >= 19 ? clamp(0.15 + (h - 19) / 4 * 0.85, 0, 1) : h < 4 ? 1 : h < 5 ? lerp(1, 0.4, h - 4) : 0; }
function zdK(z) { if (ZG.on || z && (z.story || z.horde || z.dp || z.king)) return 0; return zdRamp(G.clock) * (ZD.blood ? 1.35 : 1); }
function zdSpd(z) { const k = zdK(z); return z.spd * (1 + 0.28 * k) * (z.rageT > 0 ? 1.35 : 1) * (z.blindT > 0 ? 0.4 : 1); }
function zdDmg(z) { return ZK[z.kind].dmg * (1 + 0.35 * zdK(z)); }
function zdSense(z) { return (1 + 0.5 * zdK(z)) * (P.crouch && !P.car ? 0.5 : 1); }
function zdPay(z, pay) { return Math.round((z.kind === 'hunter' || z.kind === 'howler' ? 15000 : pay) * (ZD.blood && !z.horde ? 2 : 1)); }
function zdKind(late, st) {   // who comes: st counts what the group already has
  const k = zdK(); if (k > 0.45 && !st.how && Math.random() < 0.1 * k) { st.how = 1; return 'howler'; }
  if (k > 0.35 && (st.hun || 0) < 3 && Math.random() < 0.17 * k) { st.hun = (st.hun || 0) + 1; return 'hunter'; }
  return Math.random() < (late ? 0.3 : 0.12) + 0.1 * k ? 'runner' : Math.random() < 0.06 + 0.05 * k ? 'tank' : 'walker';
}
function zdBoost(z) { const k = zdK(z); z.max = Math.round(z.max * (1 + 0.5 * k)); z.hp = z.max; return z; }

/* ---------- a step of one zombie. True: it is busy with its own thing ---------- */
function zdStep(z, t, tx, ty, d, dt) {
  if (z.rageT > 0) z.rageT -= dt; if (z.blindT > 0) z.blindT -= dt;
  if (z.lp) return zdLeap(z, dt);
  if (z.how > 0) { z.how -= dt; z.vx *= 0.8; z.vy *= 0.8; z.phase += dt * 2; return true; }
  if (z.kind === 'hunter') {
    z.leapCD = (z.leapCD === undefined ? rr(0.5, 1.6) : z.leapCD) - dt;
    if (z.leapCD <= 0 && d > 34 && d < 105 && !(z.blindT > 0) && !(t === P && P.car) && !(t.ez > 3) && zdClear(z.x, z.y, tx, ty)) { z.lp = { p: 0, x: 0, y: 0 }; z.voW = ZD.PREP + ZD.LEAP_T; if (dist2(z.x, z.y, cam.x, cam.y) < 9e4) zdSnd('ho', z); return true; }
  } else if (z.kind === 'howler') {
    z.howCD = (z.howCD === undefined ? rr(0.4, 1.2) : z.howCD) - dt;
    if (z.howCD <= 0 && t === P && d < 280) { zdHowl(z); return true; }
  }
  return false;
}
function zdClear(x0, y0, x1, y1) { const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 7); for (let i = 1; i < n; i++) if (solidAt(lerp(x0, x1, i / n), lerp(y0, y1, i / n), true)) return false; return true; }
function zdLeap(z, dt) {
  const L = z.lp, t = z.tgt; L.p += dt;
  if (L.p < ZD.PREP) {   // crouched, eyes on them; the place to land is chosen as it takes off
    z.voW = ZD.PREP + ZD.LEAP_T - L.p; z.vx *= 0.7; z.vy *= 0.7; if (t) z.a = Math.atan2(t.y - z.y, t.x - z.x);
    if (!zombieValidTarget(t)) { z.lp = null; z.voW = 0; } return true;
  }
  if (!L.go) { L.go = true; const q = 0.35, tx = t ? t.x + (t.vx || 0) * q : z.x, ty = t ? t.y + (t.vy || 0) * q : z.y, d = Math.min(118, dist(z.x, z.y, tx, ty)); z.a = Math.atan2(ty - z.y, tx - z.x); L.v = Math.max(0, d - 5) / ZD.LEAP_T; ZD.leaps++; }
  const k = (L.p - ZD.PREP) / ZD.LEAP_T; z.voW = Math.max(0.001, ZD.PREP + ZD.LEAP_T - L.p); z.vx = Math.cos(z.a) * L.v; z.vy = Math.sin(z.a) * L.v; z.x += z.vx * dt; z.y += z.vy * dt; pedCollideStatic(z, 6);
  z.z = Math.max(0, 26 * 4 * k * (1 - k) * 0.55);
  if (k < 1) return true;
  z.z = 0; z.lp = null; z.voW = 0; z.leapCD = rr(2.6, 4.2); z.atkCD = 0.9; z.vx *= 0.2; z.vy *= 0.2; puffLand(z.x, z.y);
  if (t && zombieValidTarget(t) && dist(z.x, z.y, t.x, t.y) < 16) {
    const a = Math.atan2(t.y - z.y, t.x - z.x);
    if (t === P) { if (!P.car && !(P.z > 6) && !leoHigh()) { const n = VO.n.block + VO.n.parry; if (voHurt(zdDmg(z) * 1.3, a + Math.PI, z) || VO.n.block + VO.n.parry === n) { if (P.downT <= 0 && P.hp > 0) { knockPlayer(Math.cos(a), Math.sin(a), 70); P.downT = 1.1; } bleed(P.x, P.y, Math.cos(a), Math.sin(a), 4); } sfxBite(z.x, z.y); } }
    else zombieAttack(z, t);
  } else { z.state = 'stun'; z.stunT = 0.7; }   // missed: it needs a moment
  return true;
}
function zdHowl(z) {
  z.how = 1.5; z.howCD = rr(12, 17); ZD.howls++; zdSnd('hu', z); camShake(2.5); let n = 0;
  for (const q of zombies) if (q !== z && q.state !== 'dead' && !q.story && dist2(q.x, q.y, z.x, z.y) < 900 * 900) { q.heardT = 14; q.hx = P.x; q.hy = P.y; q.rageT = 5.5; q.tgtT = 0; if (P.active) q.tgt = zombieValidTarget(P) ? P : q.tgt; n++; }
  if (!z.called && n < 14 && zombiesAllowed()) { z.called = true; for (let i = 0; i < 3; i++) { const s = freeSpotNear(z.x, z.y, 260, 520, true); if (!s || inView(s.x, s.y, 30)) continue; const q = zdBoost(spawnZombie(s.x, s.y, Math.random() < 0.35 ? 'runner' : 'walker')); q.roam = true; q.heardT = 16; q.hx = P.x; q.hy = P.y; q.rageT = 5; } }
  floatText(z.x, z.y, 'NÓ ĐANG GỌI BẦY!', '#ff7a5a');
}
function zdSnd(k, z) {
  const v = vol(z.x, z.y); if (v < 0.03 || !AU.ctx) return;
  if (k === 'ho') { nz(0.45, 340, 0.35 * v, 'bandpass', 2.5); tone(95, 0.45, 0.22 * v, 'sawtooth', 0, 60); } else { tone(300, 0.5, 0.2 * v, 'sawtooth', 0, 900); tone(900, 1.1, 0.2 * v, 'sawtooth', 0.45, 420); tone(907, 1.1, 0.14 * v, 'square', 0.47, 415); nz(1.4, 1300, 0.2 * v, 'bandpass', 3, undefined, 0.1); }
}

/* ---------- head lamps and the blood moon ---------- */
function zdTick(dt) {
  const v = P.car;
  if (v && P.active && R3.night > 0.3 && zombies.length) {
    const m = lampMode(v, R3.night); if (m.k > 0.3 && !m.fog) { const R = m.hi ? 260 : 120, ca = Math.cos(v.a), sa = Math.sin(v.a); for (const z of zombies) { if (z.state === 'dead' || z.king) continue; const dx = z.x - v.x, dy = z.y - v.y, f = dx * ca + dy * sa; if (f > 0 && f < R && Math.abs(-dx * sa + dy * ca) < 12 + f * 0.3) z.blindT = 0.5; } }
  }
  const nt = isNightClock(), id = G.clock >= 19 * 60 ? G.day || 0 : (G.day || 0) - 1;
  if (nt && ZD.night !== id) { ZD.night = id; ZD.kills = 0; ZD.died = false; ZD.blood = NZ.enabled && id > 0 && id % 4 === 3 && !NZ.noBlood; if (ZD.blood && !ZG.on && !G.mission) { bigMsg('ĐÊM TRĂNG MÁU', 'Zombie đông và khỏe hơn hẳn · trụ tới sáng có thưởng', 'bad', 4); NZ.nextT = Math.min(NZ.nextT, 12); } }
  if (!nt && ZD.night !== -1) {
    if (ZD.blood && !ZD.died && ZD.kills > 0 && P.active) { const m = 60000 + Math.min(40, ZD.kills) * 3000; G.money += m; xpGain(60, 'trăng máu'); bigMsg('QUA ĐÊM TRĂNG MÁU', 'Hạ ' + ZD.kills + ' zombie · thưởng ' + fmtMoney(m), 'good', 4); save(); }
    ZD.night = -1; ZD.blood = false;
  }
  if (ZD.blood && P.hp <= 0) ZD.died = true;
  ZD.red += ((ZD.blood ? smooth01(zdRamp(G.clock), 0, 0.6) : 0) - ZD.red) * Math.min(1, dt * 0.7);
}
function zdSky() {
  const k = ZD.red; if (k < 0.01) return; const mx = (a, b, q) => mix3(a, b, q * k);
  R3.zen = mx(R3.zen, [0.13, 0.015, 0.03], 0.85); R3.hor = mx(R3.hor, [0.36, 0.05, 0.05], 0.8); R3.fogCol = mx(R3.fogCol, [0.24, 0.04, 0.045], 0.75); R3.sunCol = mx(R3.sunCol, [0.34, 0.09, 0.08], 0.8); R3.sky = mx(R3.sky, [0.26, 0.1, 0.11], 0.6);
}
// what the drawing of a zombie adds: the colour, the crouch and the flight of a hunter, the howler's thrown-back head
function zdLook(z, o) {
  o.zdE = z; if (ZD_COL[z.kind]) o.tint = ZD_COL[z.kind];
  if (z.z > 0) o.y = z.z;
  if (z.lp) o.lean = [z.lp.go ? 0.75 : 0.45 * smooth01(z.lp.p, 0, 0.2), 0]; else if (z.how > 0) o.lean = [-0.38, 0]; else if (z.kind === 'hunter') o.lean = [0.22, 0];
  return o;
}
// glowing eyes, on the head bone (called by personRig while _B is the body's place)
function zdEyes(o, yo) {
  const e = o.zdE, k = R3.night * (e.blindT > 0 ? 1.6 : 1); if (k < 0.25) return; const C = e.kind === 'hunter' ? [1, 0.85, 0.2] : [1, 0.16, 0.1], w = e.rageT > 0 ? 1.5 : 1;
  rigOut(_BM, RB.head, yo); m34mul(_Bt, _BM, RIGC.head); m34mul(_HB, _B, _Bt);
  for (const sd of [-0.4, 0.4]) { const p = m34pt(_HB, [1.25, 1.75, sd]); qPush(QB.billA, p[0], p[1], p[2], 1.1 * w, ...atCell(AT.soft), 0, 1, C[0], C[1], C[2], 0.9 * k); }
}
