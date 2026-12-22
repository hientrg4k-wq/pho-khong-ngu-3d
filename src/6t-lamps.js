/* ---------- headlights (người dùng yêu cầu: đèn xe xịn hơn, chiếu sáng mặt đường và tường ban đêm) ----------
   gatherSpots (called by gatherLights in 3d-view.js every frame) picks up to 4 spot lights for FS_LIT:
   the player's car has two lamps (one on a bike, one on touch devices), then the NPC cars nearest the
   camera whose beams fall into view. The shader lights whatever the beam hits, road and walls, with a
   low-beam cut. Every car with its lights on also paints the cone on the road (drawVehicles3 in 3c-dyn.js),
   fainter when a real spot already lights it (v._spotF), plus a bright patch in front of each lamp,
   faint light shafts in fog, rain or night haze, a red glow behind a braking car and white when reversing. */
const LAMPS = { npc: 0, player: 0 };   // spots given this frame (tests)
const LAMP_NPC_R = 520;                // NPC cars further from the camera than this get only the decal
const BEAM_SEG = [[2, 40, 4, 0.5], [36, 95, 9, 0.3], [90, 170, 15, 0.15]];   // shaft pieces: from, to, width, alpha
// how much light the front lamps give: none when smashed, flickering when the front is hurt
function lampK(v) {
  const Dz = v.dmgZ; if (!Dz) return 1;
  return Dz[0] > 0.7 ? 0 : Dz[0] > 0.45 ? (Math.sin(G.t * 37 + v.id) > 0.2 ? 1 : 0.1) : 1;
}
// KIỂU ĐÈN (người dùng yêu cầu: đèn xe có nhiều kiểu, có cả nháy pha để xe khác né). The player's car: E goes
// through LAMP_MODES (auto = low beam once it is dark), Q held flashes the high beam (NPC cars ahead pull over,
// flashSeen), Z / C are the turn signals, X the hazard lights. The garage changes the bulbs' colour (v.lampC).
const LAMP_MODES = [['auto', 'TỰ ĐỘNG'], ['low', 'ĐÈN CỐT'], ['high', 'ĐÈN PHA'], ['fog', 'ĐÈN SƯƠNG MÙ'], ['off', 'TẮT ĐÈN']];
const LAMP_COLORS = [['Vàng halogen', '#ffe9c4'], ['Trắng LED', '#f4f8ff'], ['Xanh xenon', '#bcd4ff'], ['Vàng đậm', '#ffc94a'], ['Xanh băng', '#8fe6ff'], ['Tím', '#d0a8ff']];
const LAMPK = { mode: 'auto', flash: false, flashT: 0, yields: 0, sigA: 0 };
const LAMP_NPC_C = ['#ffe9c4', '#ffe9c4', '#f4f8ff', '#fff3dc', '#dbe7ff'];
function lampCol(v) { const h = v.lampC || LAMP_NPC_C[(v.id || 0) % LAMP_NPC_C.length]; if (v._lcK !== h) { v._lcK = h; const c = rgb01(h), m = Math.max(...c) || 1; v._lc = c.map(q => q / m); } return v._lc; }
// what the front lamps do now: k (0 off), hi (high beam), fog, flash (lit right now by a flash)
const _lm = { k: 0, hi: false, fog: false, flash: false };
function lampMode(v, night) {
  const o = _lm, nk = smoothstep(0.12, 0.45, night), mine = v.driver === 'player' || (v === P.car && v.driver === 'mate');
  o.k = nk; o.hi = false; o.fog = false; o.flash = false;
  if (mine) {
    const m = LAMPK.mode, dim = Math.max(nk, 0.35);
    if (m === 'low') o.k = dim; else if (m === 'high') { o.k = dim; o.hi = true; } else if (m === 'fog') { o.k = dim; o.fog = true; } else if (m === 'off') o.k = 0;
  }
  if (v.flashT > 0 && (REDUCED_MOTION || (v.flashT * 3) % 1 > 0.4)) { o.k = Math.max(nk, 0.6); o.hi = true; o.fog = false; o.flash = true; }
  return o;
}
function lampCycle() {
  const i = LAMP_MODES.findIndex(m => m[0] === LAMPK.mode), m = LAMP_MODES[(i + 1) % LAMP_MODES.length];
  LAMPK.mode = m[0]; toast('Đèn xe: ' + m[1], 1.4); sfxClick();
}
// Z / C / X: s = -1 left, 1 right, 2 hazard; the same key again puts it out
function lampSignal(s) { const v = P.car; if (!v || P.pass) return; v.sig = v.sig === s ? 0 : s; LAMPK.sigA = v.a; sfxClick(); }
// an NPC flashes at someone (n blinks)
function lampBlink(v, n) { if (!(v.flashT > 0) && lampsOn(v)) v.flashT = n / 3; }
function lampUpdate(dt) {
  for (const v of vehicles) if (v.flashT > 0 && v !== P.car) v.flashT -= dt;
  const v = P.car; if (!v || P.pass) { LAMPK.flash = false; return; }
  // held: it blinks on and on; a quick tap still gives two blinks
  if (LAMPK.flash) { v.flashT = v.flashT > 0.34 ? v.flashT - dt : v.flashT > 0 ? v.flashT - dt + 1 / 3 : 2 / 3; v._fl = 0.35; }
  else if (v.flashT > 0) v.flashT -= dt;
  if (v._fl > 0) v._fl -= dt;
  // a turn signal goes out by itself after the corner
  if ((v.sig === 1 || v.sig === -1) && Math.abs(wrapAng(v.a - LAMPK.sigA)) > 1.1) v.sig = 0;
  if (LAMPK.mode === 'high' && R3.night > 0.3) {   // dazzled drivers coming the other way flash back
    LAMPK.dazT = (LAMPK.dazT || 0) - dt; if (LAMPK.dazT <= 0) { LAMPK.dazT = 0.5; const c = Math.cos(v.a), s = Math.sin(v.a);
      for (const o of vehicles) { if (o.driver !== 'ai' || o._daz > G.t) continue; const dx = o.x - v.x, dy = o.y - v.y, al = dx * c + dy * s; if (al > 40 && al < 300 && Math.abs(-dx * s + dy * c) < 80 && Math.cos(o.a - v.a) < -0.7) { o._daz = G.t + 12; lampBlink(o, 2); } } }
  }
}
// the driver v sees the player flash from behind in the same direction (yield) or from ahead on their side of the
// road: one in ten is stubborn and does not care. Returns the player's car.
function flashSeen(v) {
  const o = P.car; if (!o || o === v || !(o._fl > 0) || !sameLevel(o, v) || v.id % 10 === 7 || v.siren) return null;
  const c = Math.cos(v.a), s = Math.sin(v.a), dx = o.x - v.x, dy = o.y - v.y, al = dx * c + dy * s, lat = -dx * s + dy * c, same = Math.cos(o.a - v.a);
  if ((same > 0.5 && al < -10 && al > -380 && Math.abs(lat) < 75) || (same < -0.5 && al > 10 && al < 420 && Math.abs(lat) < 45)) return o;
  return null;
}
function lampsOn(v) { return !!v.driver && !v.dead && !v.wreck && !v.flip && !v.upside && !v.ghost; }
function pushLamp(S, v, off, r, cosw, k, tilt) {
  tilt += Math.sin(v._ep || 0); const col = lampCol(v);
  const c = Math.cos(v.a), s = Math.sin(v.a), f = v.d.L / 2 + 1.5, h = Math.sqrt(1 - tilt * tilt);
  S.push({ x: v.x + c * f - s * off, y: (v.type === 'moto' ? 9 : 7) + (v.ez || 0) + (v._el || 0) + Math.sin(v._ep || 0) * f, z: v.y + s * f + c * off, dx: c * h, dy: tilt, dz: s * h, cos: cosw, r, c: [k * col[0], k * col[1], k * col[2]] });
}
function gatherSpots(night) {
  const S = R3.spots = []; LAMPS.npc = 0; LAMPS.player = 0;
  if (G.state === 'title') return;
  // the torch in Đêm Zombie (on foot)
  if (P.active && !P.car && ZG.on && P.downT <= 0 && night > 0.3) {
    const a = P.aiming ? P.aim : P.a, c = Math.cos(a), s = Math.sin(a);
    S.push({ x: P.x + c * 4, y: 15, z: P.y + s * 4, dx: c * 0.99, dy: -0.14, dz: s * 0.99, cos: 0.86, r: 340, c: [1.6, 1.6, 1.45] });
  }
  const nk = smoothstep(0.12, 0.45, night);
  const pv = P.active && P.car && lampsOn(P.car) ? P.car : null;
  if (pv) {
    const m = lampMode(pv, night), k = lampK(pv) * m.k * smoothstep(0.02, 0.2, night);   // (in daylight the beam does not show on the ground, the lamps still glow)
    if (k > 0) {
      // low: short and cut off; high: far, narrow, lights high up; fog: wide, low and close
      const R = m.hi ? -1050 : m.fog ? 330 : 580, cw = m.hi ? 0.88 : m.fog ? 0.62 : 0.8, g = m.hi ? 1.45 : m.fog ? 0.95 : 1, tl = m.hi ? -0.07 : m.fog ? -0.24 : -0.15;
      if (pv.type === 'moto' || LOWEND) pushLamp(S, pv, 0, R, cw, 1.75 * k * g, tl);
      else { const w = pv.d.W * 0.32; pushLamp(S, pv, -w, R, cw, 1.1 * k * g, tl); pushLamp(S, pv, w, R, cw, 1.1 * k * g, tl); }
      pv._spotF = R3.frame; LAMPS.player = 1;
    }
  }
  if (nk <= 0) return;
  if (LOWEND) return;   // one spot is enough for a phone's GPU
  const cand = [];
  for (const v of vehicles) {
    if (v === pv || !lampsOn(v)) continue;
    const d = dist2(v.x, v.y, cam.x, cam.y); if (d > LAMP_NPC_R * LAMP_NPC_R) continue;
    const c = Math.cos(v.a), s = Math.sin(v.a);
    if (!inView(v.x + c * 120, v.y + s * 120, 140) && !inView(v.x, v.y, 60)) continue;
    cand.push([d, v]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const e of cand) {
    if (S.length >= 4) break;
    const v = e[1], moto = v.type === 'moto', fade = clamp((LAMP_NPC_R - Math.sqrt(e[0])) / 120, 0, 1), k = lampK(v) * nk * fade;
    if (k <= 0.02) continue;
    const hi = lampMode(v, night).flash;
    pushLamp(S, v, 0, hi ? -800 : moto ? 300 : 420, moto ? 0.86 : 0.8, (moto ? 0.9 : 1.3) * k * (hi ? 1.4 : 1), hi ? -0.07 : -0.16);
    v._spotF = R3.frame; LAMPS.npc++;
  }
}
// what each car with its lights on paints around itself at night (called from drawVehicles3)
function lampFx3(v, L, moto, night, aq, braking) {
  const c = Math.cos(v.a), s = Math.sin(v.a), hw = moto ? 0 : v.d.W * 0.32, f = L / 2 - 1;
  const near = dist2(v.x, v.y, cam.x, cam.y) < 450 * 450;
  const haze = near ? clamp(0.12 + (G.fog || 0) * 1.5 + (G.rain || 0) * 0.9, 0, 1) * night : 0;
  const z = (v.ez || 0) + (v._el || 0) + Math.sin(v._ep || 0) * f, C = lampCol(v), M = lampMode(v, night), hi = M.hi, lit = M.k > 0.02, up = v._ep || 0;
  if (lit) for (const o of hw ? [-hw, hw] : [0]) {
    const x = v.x + c * f - s * o, y = v.y + s * f + c * o;
    qPush(aq, x + c * 14, 0.66 + slopeZ(v, x + c * 14, y + s * 14), y + s * 14, 0, 34, 34, ...atCell(AT.soft), C[0], C[1], C[2], 0.3 * night);
    if (haze > 0.02) for (const g of BEAM_SEG) {
      // a shaft pointing at the camera would show as a blob: fade it out (seen from behind it looks right)
      const mx = x + c * (g[0] + g[1]) / 2, my = y + s * (g[0] + g[1]) / 2, ex = mx - R3.eye[0], ey = 6 + z - R3.eye[1], ez = my - R3.eye[2], el = Math.hypot(ex, ey, ez) || 1;
      const side = 1 - smoothstep(0.55, 0.85, -(ex * c + ez * s) / el);
      const L1 = hi ? 1.7 : M.fog ? 0.6 : 1, dn = up - (hi ? 0.005 : M.fog ? 0.06 : 0.03);
      if (side > 0.01) qPush(QB.beam, x + c * g[0] * L1, 6.5 + z + g[0] * L1 * dn, y + s * g[0] * L1, g[2] * (M.fog ? 1.5 : 1), x + c * g[1] * L1, 6.5 + z + g[1] * L1 * dn, y + s * g[1] * L1, AT.beam, C[0], C[1], C[2], g[3] * haze * side * (hi ? 1.5 : 1));
    }
  }
  const bx = v.x - c * (L / 2 + 14), by = v.y - s * (L / 2 + 14);
  if (braking) qPush(aq, bx, 0.62 + slopeZ(v, bx, by), by, v.a, 46, v.d.W * 1.4, ...atCell(AT.soft), 1, 0.12, 0.08, 0.45 * night);
  else if ((v.vf || 0) < -5 && !moto) qPush(aq, bx, 0.62 + slopeZ(v, bx, by), by, v.a, 40, v.d.W * 1.2, ...atCell(AT.soft), 0.9, 0.9, 0.85, 0.35 * night);
}
// the glare of the lamps themselves, day and night: the high beam and the flash are seen from far off
function lampGlare3(v, L, moto, night, ba) {
  const m = lampMode(v, night); if (!m.hi) return;
  const c = Math.cos(v.a), s = Math.sin(v.a), hw = moto ? 0 : v.d.W * 0.32, f = L / 2 + 0.6, C = lampCol(v), h = (moto ? 9 : 6.6) + (v.ez || 0) + (v._el || 0) + Math.sin(v._ep || 0) * f;
  const ex = R3.eye[0] - v.x, ey = R3.eye[2] - v.y, face = (ex * c + ey * s) / (Math.hypot(ex, ey) || 1), k = clamp(0.35 + face, 0.25, 1);
  for (const o of hw ? [-hw, hw] : [0]) qPush(ba, v.x + c * f - s * o, h, v.y + s * f + c * o, (m.flash ? 17 : 11) * (0.5 + 0.5 * k), ...atCell(AT.soft), 0, 1, C[0], C[1], C[2], (m.flash ? 0.95 : 0.6) * k);
}
