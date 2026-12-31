/* =====================================================================
   3u3-mat.js: MẮT THẬT (người dùng yêu cầu: "góc nhìn thứ nhất chân thực hơn, đúng tầm mắt, cả khi lái xe và đi bộ")
   First person. The eyes sit in the head of the body that is really drawn: personReal() hands over where its head bone is
   each frame (mtGrab), so walking, running, crouching, landing move the view the way they move the head.
   Hands: a gun, a blade and the fists are carried in front of the eyes and follow the look up and down (mtArms).
   In a vehicle the head has its own weight (brake, pull away, corner), looks a little into the bend, tilts with the road
   or the lean of the bike; behind the old cabins (van, bus, truck) a body with hands on the wheel (mtCab).
   fpCamera() is called by updateCamera() (3d-view.js) whenever fpView() is on.
   ===================================================================== */
const MT = { on: true, hf: 0, hs: 0, hy: 0, fr: -9, sy: 0, sf: 0, ss: 0, by: 0, vyaw: 0, ly: 0, lp: 0, ex: 0, ez: 0, dx: 0, dz: 0, vf: 0, va: 0, ax: 0, lat: 0, turn: 0, car: null, up: [0, 1, 0], roll: 0, ads: 0, run: 0, land: 0, vland: 0, vz: 0, mz: null, mzF: -9, eyeF: 0.95, eyeU: 0.9 };
// from personReal(): the head bone of the player's own body (world matrix), before the head is folded away
function mtGrab(M, x, z) {
  const a = CAM.yaw, c = Math.cos(a), s = Math.sin(a), dx = M[3] - x, dz = M[11] - z;
  if (P.car && P.car.type === 'moto') { const v = P.car, m = mirBody(v, 1), ex = M[3] - m[3], ey = M[7] - m[7], ez = M[11] - m[11]; MT.loc = [m[0] * ex + m[4] * ey + m[8] * ez, m[1] * ex + m[5] * ey + m[9] * ez, m[2] * ex + m[6] * ey + m[10] * ez]; MT.locC = v; }
  MT.hf = dx * c + dz * s; MT.hs = -dx * s + dz * c; MT.hy = M[7]; MT.fr = R3.frame;
}
// the body faces where the view looks (or, with the mouse free, turns the gun towards the cursor)
const mtYaw = () => CAM.yaw + (P.aiming ? clamp(wrapAng(P.aim - CAM.yaw), -0.6, 0.6) : 0);
const mtK = (dt, r) => 1 - Math.exp(-dt * r);
function fpCamera(dt) {
  const calm = REDUCED_MOTION, v = P.car, q = mtK(dt, 9); let eye, yaw, tiltUp = 0; MT.up[0] = MT.up[2] = 0; MT.up[1] = 1;
  if (v) {
    const s = fpSeat(v).slice(), moto = v.type === 'moto', still = dt > 0 ? 1 / Math.max(dt, 0.008) : 0;
    if (MT.car !== v) { MT.car = v; MT.vf = v.vf || 0; MT.va = v.a; MT.ax = MT.lat = MT.turn = MT.ex = MT.ez = MT.dx = MT.dz = 0; }
    // on a bike the eyes are where the rider's head really is; in a car a hand below the ceiling
    if (moto) { if (MT.locC === v && MT.loc) { if (MT.seatC !== v) { MT.seatC = v; MT.seat = MT.loc.slice(); } for (let i = 0; i < 3; i++) MT.seat[i] += (MT.loc[i] - MT.seat[i]) * mtK(dt, 8); s[0] = MT.seat[0] + 0.2; s[1] = MT.seat[1] + MT.eyeU; s[2] = MT.seat[2]; } }
    else { const C = xeCab(v); if (C) { s[1] -= 0.5; if (C.mr && !P.pass) s[0] += clamp((C.mrF || C.mr).bar[0] - s[0] - 5.3, -0.4, 0.8); } }
    // looking around springs back to straight ahead; the view turns with the car at once
    if (CAM.userT > 1.3) { CAM.look *= Math.exp(-dt * 2.5); CAM.pitch += ((moto ? 0.34 : cockpitShown() ? CK.pitch + (v.type === 'van' || v.type === 'bus' || v.type === 'truck' ? 0.05 : 0) : 0.03) - CAM.pitch) * mtK(dt, 1.5); }
    // the head: what the car does to it, one spring each way
    const vf = v.vf || 0, w = clamp(wrapAng(v.a - MT.va) * still, -4, 4), ax = clamp((vf - MT.vf) * still, -900, 900); MT.vf = vf; MT.va = v.a;
    MT.ax += (ax - MT.ax) * mtK(dt, 6); MT.lat += (clamp(w * vf, -900, 900) - MT.lat) * mtK(dt, 6);
    const gx = calm ? 0 : -MT.ax / 900 * (moto ? 0.5 : 0.8), gz = calm ? 0 : -MT.lat / 900 * (moto ? 0.3 : 0.8);
    for (let n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; n > 0; n--) { MT.dx += ((gx - MT.ex) * 90 - MT.dx * 13) * h; MT.dz += ((gz - MT.ez) * 90 - MT.dz * 13) * h; MT.ex += MT.dx * h; MT.ez += MT.dz * h; }
    MT.turn += ((calm || P.pass ? 0 : clamp(v.steer || 0, -1, 1) * clamp(Math.abs(vf) / 160, 0, 1) * (vf < -5 ? 0 : 1) * 0.13) - MT.turn) * mtK(dt, 3.5);
    const lk = Math.abs(CAM.look), over = clamp((lk - 1.7) / 1, 0, 1) * (moto ? 0 : 1.3), sg = s[2] < 0 ? 1 : -1;   // looking over the shoulder: out of the seat, towards the middle
    const sp = Math.min(1, Math.abs(vf) / 320), hum = calm ? 0 : (Math.sin(G.t * 47) + Math.sin(G.t * 31.7 + 1)) * 0.012 * (0.25 + sp * (moto ? 1.6 : 1));
    const bow = Math.max(0, Math.sin(CAM.pitch) - 0.25) * (moto ? 0.8 : 2.4), px = s[0] + bow + clamp(MT.ex, -1, 1) + (moto ? 0 : 0.25 * Math.sin(Math.min(lk, 1.5))), py = s[1] + hum - Math.abs(MT.ex) * 0.12, pz = s[2] + clamp(MT.ez, -0.9, 0.9) + sg * over;
    yaw = CAM.yaw = wrapAng(v.a + CAM.look); yaw += MT.turn * Math.max(0, Math.cos(CAM.look));
    // the seat leans with the body on a slope, and so does the look ahead; on a bike the eyes go with the lean, the head stays half level
    const M = moto ? mirBody(v, 1) : m34(_FPm, v.x, (v.ez || 0) + (v._el || 0), v.y, v.a, v._ep || 0, v._er || 0, 1);
    eye = [M[0] * px + M[1] * py + M[2] * pz + M[3], M[4] * px + M[5] * py + M[6] * pz + M[7], M[8] * px + M[9] * py + M[10] * pz + M[11]];
    const k = calm && moto ? 0 : moto ? 0.45 : 0.85; MT.up = [M[1] * k, 1 - k + M[5] * k, M[9] * k];
    if (!moto && !calm) { const t = clamp(MT.lat / 900, -1, 1) * 0.022; MT.up[0] += Math.sin(v.a) * -t; MT.up[2] += Math.cos(v.a) * t; }
    tiltUp = Math.atan((v._tx || 0) * Math.cos(yaw) + (v._ty || 0) * Math.sin(yaw)) + (calm ? 0 : MT.ax / 900 * 0.014);
  } else {
    CAM.look = 0; MT.car = null;
    // the character faces where the view looks; the gun fires at the crosshair (or the cursor)
    if (P.sc && (P.board || P.alight)) CAM.yaw += wrapAng(P.a - CAM.yaw) * mtK(dt, 5);   // getting in: the view turns with the body
    yaw = CAM.yaw = wrapAng(CAM.yaw);
    const base = P.z + (P.sc ? P.sc.y : 0) + (P.ez || 0), real = RP3.on && !CHIBI.on && R3.frame - MT.fr < 4, sp = Math.hypot(P.vx, P.vy);
    const hy = real ? MT.hy - base : CHIBI.on ? (P.crouch ? 9.9 : 13.3) : P.crouch ? 10.6 : 14.7, hf = real ? clamp(MT.hf, -1.5, 3.4) : 0.3, hs = real ? clamp(MT.hs, -1.5, 1.5) : 0;
    if (!MT.sy || Math.abs(hy - MT.sy) > 7) { MT.sy = hy; MT.sf = hf; MT.ss = hs; }
    // the slow part (standing up, bending down, leaning into a run) comes in full, each step's bounce about half
    MT.sy += (hy - MT.sy) * mtK(dt, 7); MT.sf += (hf - MT.sf) * mtK(dt, 7); MT.ss += (hs - MT.ss) * mtK(dt, 7);
    MT.by += ((calm ? 0 : clamp(hy - MT.sy, -1, 1) * 0.55) - MT.by) * mtK(dt, 24);
    // landing: the knees give
    if (P.z > 0.5) MT.vz = Math.max(MT.vz, P.z); else if (MT.vz > 0.5) { if (!calm) MT.vland = -Math.min(14, 4 + MT.vz * 0.7); MT.vz = 0; }
    for (let n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; n > 0; n--) { MT.vland += (-MT.land * 120 - MT.vland * 16) * h; MT.land += MT.vland * h; }
    // the eyes turn about the top of the neck: looking down brings them forward, over the chest
    const p = CAM.pitch, c = Math.cos(p), s = Math.sin(p), dn = Math.max(0, s), f = MT.sf + MT.eyeF * c + MT.eyeU * s * 0.6 + dn * 0.6, u = MT.sy + MT.by + MT.land + MT.eyeU * c - MT.eyeF * s - dn * 0.25, r = calm ? 0 : MT.ss * 0.6;
    const br = calm ? 0 : Math.sin(G.t * (sp > 60 ? 5 : 1.7)) * 0.05, ca = Math.cos(yaw), sa = Math.sin(yaw);
    eye = [P.x + ca * f - sa * r, base + u + br, P.y + sa * f + ca * r];
    const side = -P.vx * sa + P.vy * ca; MT.roll += ((calm ? 0 : clamp(side / 100, -1, 1) * 0.014 + clamp(r, -1, 1) * 0.006) - MT.roll) * mtK(dt, 7);
    MT.up = [-sa * MT.roll, 1, ca * MT.roll];
    // what the hands carry trails the look a little
    const dy = clamp(wrapAng(yaw - MT.vyaw), -0.3, 0.3); MT.vyaw = yaw; MT.ly += (clamp(dy / Math.max(dt, 0.008) * 0.02, -0.08, 0.08) - MT.ly) * q;
    yaw += CAM.gl || 0;
  }
  MT.ads += ((gunAiming() ? 1 : 0) - MT.ads) * mtK(dt, 13); MT.run += ((!v && !gunAiming() && Math.hypot(P.vx, P.vy) > 62 ? 1 : 0) - MT.run) * mtK(dt, 8);
  const pitch = CAM.pitch - tiltUp, cp = Math.cos(pitch), f = [Math.cos(yaw) * cp, -Math.sin(pitch), Math.sin(yaw) * cp];
  sungEye(eye, f, 0.35);
  if (cam.shake > 0.05) { eye[0] += rr(-1, 1) * cam.shake * 0.1; eye[1] += rr(-1, 1) * cam.shake * 0.08; eye[2] += rr(-1, 1) * cam.shake * 0.1; cam.shake = Math.max(0, cam.shake - dt * 30); }
  CAM.eye = eye; CAM.tgt = [eye[0] + f[0] * 20, eye[1] + f[1] * 20, eye[2] + f[2] * 20]; CAM.up3 = MT.up;
  CAM.dist = 0; CAM.coll = 1; CAM.side = 0; CAM.near = 0.42;
  const portrait = VH > VW * 1.05, baseF = (portrait ? 74 : v ? 61 : 62) * Math.PI / 180, boostF = v && v.boost ? 0.1 : 0;
  CAM.fovY += (vkFov(baseF) + (v ? Math.min(v.speed, 600) / 600 * 0.1 : 0) + boostF - CAM.fovY) * mtK(dt, boostF ? 5 : vkZoomed() || SUNG.ads || CAM.fovY < 0.8 ? 12 : 3);
}
/* ---------- the arms before the eyes ---------- */
const _mtR = new Float32Array(12), _mtO = new Float32Array(12), _mtL = new Float32Array(12);
// called by personRig() when every bone is in place (body space, metres: x to the left, y up, z ahead)
function mtArms(o, sit) {
  if (!MT.on || sit || !(o.gun || o.blade || o.vo)) return;
  const k = 1 / RIG.scale, H = RG[RB.head], p = clamp(CAM.pitch, -0.8, 1.35), c = Math.cos(p), s = Math.sin(p), dn = Math.max(0, s), R = RG[RB['hand.R']];
  // the eye in body space
  const ey = H[7] + (MT.eyeU * c - MT.eyeF * s - dn * 0.25) * k, ez = H[11] + (MT.eyeF * c + MT.eyeU * s * 0.6 + dn * 0.6) * k, ex = H[3], E0 = H[7] + MT.eyeU * k, F0 = H[11] + MT.eyeF * k;
  const st = P.phase, mv = Math.min(1, Math.hypot(P.vx, P.vy) / 60) * (REDUCED_MOTION ? 0 : 1), w = MT.run, L = RG[RB['hand.L']], hr = _mtO, hl = _mtL;
  if (o.gun) {
    // the gun itself is put in the frame of the look (ahead f, up u, right r, in game units from the eye); the hands hold on to it
    const G0 = RIGC.gun[o.gun] || RIGC.gun.pistol, b = mtBox(o.gun), a = MT.ads, m = mv * (1 - a * 0.8), re = o.re > 0 ? 1 : 0, big = b[1] - b[0] > 7, stock = VK_FORE[o.gun] && b[0] < -4, rk = o.gun === 'rocket', gs = Math.hypot(G0[0], G0[4], G0[8]);
    const top = b[3] * gs, back = b[0] * gs, mid = (1 - a) * (1 - re), sw = Math.sin(st), bo = Math.abs(sw);
    // a stock goes to the shoulder (behind the eye), a short gun is held out ahead, the rocket launcher lies on the shoulder beside the face
    const f = (rk ? 2.4 + back : stock ? 0.1 - a * 0.2 : big ? 2.3 - a * 0.5 : 4 + a * 0.4) - back - SUNG.gk * 0.5 - re * 0.4, u = (rk ? -1.05 - 0.75 * mid : -top - (0.22 * a + (stock ? 1.35 : 1.2) * mid)) - 1.9 * re - w * 0.7 + bo * 0.14 * m, r = ((stock ? 1.3 : 1.45) * mid + 1.2 * re + (rk ? 0.85 * a : 0)) - MT.ly * 5 + sw * 0.14 * m;
    const q = p + w * 0.4 - re * 0.35 - SUNG.gk * 0.05, qc = Math.cos(q), qs = Math.sin(q), y = -0.045 * mid - w * 0.35, yc = Math.cos(y), ys = Math.sin(y);
    // columns of the gun in body space, game axes: x ahead, y up, z right
    const X = [qc * yc, -qs * yc, ys], Y = [qs, qc, 0], Z = [-qc * ys, qs * ys, yc], Q = new Float32Array(9), iv = 1 / gs;
    for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) Q[i * 3 + n] = (X[i] * G0[n * 4] + Y[i] * G0[n * 4 + 1] + Z[i] * G0[n * 4 + 2]) * iv;   // the hand's turn: gun x inverse of its place in the hand
    const wx = ez * RIG.scale + f * c + u * s, wy = ey * RIG.scale - f * s + u * c, wz = -ex * RIG.scale + r, hx = wx - (Q[0] * G0[3] + Q[1] * G0[7] + Q[2] * G0[11]), hy = wy - (Q[3] * G0[3] + Q[4] * G0[7] + Q[5] * G0[11]), hz = wz - (Q[6] * G0[3] + Q[7] * G0[7] + Q[8] * G0[11]);
    for (let n = 0; n < 3; n++) { hr[8 + n] = Q[n]; hr[4 + n] = Q[3 + n]; hr[n] = -Q[6 + n]; } hr[11] = hx * k; hr[7] = hy * k; hr[3] = -hz * k;
    m34mul(_mtR, hr, m34inv(_mtI, R)); m34mul(hl, _mtR, L);   // the other hand keeps its place on the gun
  } else if (o.blade && !POLE(o.blade)) {   // a blade (or a thing to throw) stands up before the eyes, and strikes across them (6zzo2-dangvukhi.js)
    const G0 = RIGC.blade, gs = Math.hypot(G0[0], G0[4], G0[8]), K = vkFpHold(o.swing, o.mv), sw = Math.sin(st), rest = o.swing > 0 ? 0 : 1, f = K[1], u = K[2] - w * 0.5 + Math.abs(sw) * 0.14 * mv * rest, r = K[3] - MT.ly * 5 + sw * 0.14 * mv * rest, q = p - K[4], qc = Math.cos(q), qs = Math.sin(q), y = K[5], yc = Math.cos(y), ys = Math.sin(y), Q = new Float32Array(9), iv = 1 / gs;
    // the blade ahead and up by K[4], turned to the left by K[5]; its edge faces forward and down
    const cr = Math.cos(K[6] || 0), sr = Math.sin(K[6] || 0), X = [qc * yc, -qs * yc, -ys], y0 = [qs, qc, 0], z0 = [qc * ys, -qs * ys, yc], Y = y0.map((v, i) => v * cr + z0[i] * sr), Z = z0.map((v, i) => v * cr - y0[i] * sr);
    for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) Q[i * 3 + n] = (X[i] * G0[n * 4] + Y[i] * G0[n * 4 + 1] + Z[i] * G0[n * 4 + 2]) * iv;
    const hx = ez * RIG.scale + f * c + u * s, hy = ey * RIG.scale - f * s + u * c, hz = -ex * RIG.scale + r, pm = RIGC.palmR;   // the palm goes there
    const wx = hx - (Q[0] * pm[0] + Q[1] * pm[1] + Q[2] * pm[2]), wy = hy - (Q[3] * pm[0] + Q[4] * pm[1] + Q[5] * pm[2]), wz = hz - (Q[6] * pm[0] + Q[7] * pm[1] + Q[8] * pm[2]);
    for (let n = 0; n < 3; n++) { hr[8 + n] = Q[n]; hr[4 + n] = Q[3 + n]; hr[n] = -Q[6 + n]; } hr[11] = wx * k; hr[7] = wy * k; hr[3] = -wz * k; hl.set(L);
  } else {
    const lx = R[3] - ex, ly = R[7] - E0, lz = R[11] - F0, tx = 0, ty = 0.05, tz = 0.04;
    // the hands (with what they hold) go into the frame of the look
    _mtR[0] = 1; _mtR[5] = c; _mtR[6] = -s; _mtR[9] = s; _mtR[10] = c; _mtR[1] = _mtR[2] = _mtR[4] = _mtR[8] = 0;
    _mtR[3] = tx; _mtR[7] = ey + (ty - E0) * c - (tz - F0) * s; _mtR[11] = ez + (ty - E0) * s + (tz - F0) * c; m34mul(hr, _mtR, R); m34mul(hl, _mtR, L);
  }
  // the arms reach after them from the shoulders; what is out of reach comes back by as much
  const hold = o.gun ? 0 : 1, tR = vkTw('R'), tL = vkTw('L'); rpReach('R', hr[3], hr[7], hr[11], -0.8, -1, -0.3, 1); const ax = (R[3] - hr[3]) * hold, ay = (R[7] - hr[7]) * hold, az = (R[11] - hr[11]) * hold;
  hr[3] += ax; hr[7] += ay; hr[11] += az; R.set(hr); vkTwist('R', tR);
  if (o.gun && VK_FORE[o.gun] && !(o.re > 0)) { rigOut(_mtI, RB['hand.R'], 0); vkLeftHand(m34mul(_mtR, _mtI, RIGC.gun[o.gun]), vkSupport(o), 1, 1); return; }
  if (o.vo || o.gun || POLE(o.blade)) { if (!o.vo) { hl[3] += ax; hl[7] += ay; hl[11] += az; } rpReach('L', hl[3], hl[7], hl[11], 0.8, -1, -0.3, 1); hl[3] = L[3]; hl[7] = L[7]; hl[11] = L[11]; L.set(hl); vkTwist('L', tL); }
}
const _mtI = new Float32Array(12), _mtB = {};
// the box of a gun's model: x0, x1, y0, y1
function mtBox(g) {
  if (_mtB[g]) return _mtB[g]; const G = PM.gun[g].src, b = [9e9, -9e9, 9e9, -9e9]; for (let i = 0; i < G.vc; i++) { const x = G.P[i * 3], y = G.P[i * 3 + 1]; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); } return (_mtB[g] = b);
}
// the muzzle of the gun as drawn (world), for the flash
function mtMuzzle(M, gun) { const d = mtBox(gun)[1]; MT.mz = [M[3] + M[0] * d, M[7] + M[4] * d + M[5] * 0.5, M[11] + M[8] * d]; MT.mzF = R3.frame; }
/* ---------- behind the wheel of the old cabins ---------- */
// (van, bus, truck: the cabin of 3u-cockpit.js) a seat and hands on the wheel, for drawVanRiders3()
function mtCab(v) {
  const C = ckFor(v); if (!C || !C.L) return null; if (C.mt) return C.mt; const L = C.L, E = L.E, sx = E[0] - 0.9, S = 0.96, y = E[1] - 15.9 * S;
  return (C.mt = { seats: [[sx, E[2]], [sx, -E[2]]], seatS: S, seatY: y, mr: { x: sx, y, px: sx, py: y, lean: 0, sw: 0, bar: [L.wx - 0.4, L.wy + 0.9, L.wr * 0.84], ft: [L.wx + 2.4, y + 1.6, 1], pf: [sx + 5.6, y + 1.4, 0.9] } });
}
/* ---------- the rim of the helmet ---------- */
function mtOverlay(c) {
  if (!P.helmOn || !P.car || P.car.type !== 'moto' || !fpDraw()) return; const h = VH * 0.075, g = c.createLinearGradient(0, 0, 0, h * 1.5);
  g.addColorStop(0, 'rgba(8,8,10,0.96)'); g.addColorStop(0.6, 'rgba(10,10,12,0.9)'); g.addColorStop(1, 'rgba(10,10,12,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(VW, 0); c.lineTo(VW, h * 2.6); c.quadraticCurveTo(VW * 0.9, h * 0.9, VW * 0.5, h * 0.85); c.quadraticCurveTo(VW * 0.1, h * 0.9, 0, h * 2.6); c.closePath(); c.fill();
}
