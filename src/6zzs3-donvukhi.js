/* =====================================================================
   ĐÒN RIÊNG CỦA VŨ KHÍ CẬN CHIẾN (người dùng yêu cầu: tầm đánh ngắn lại, mỗi loại có đòn riêng)
   - Mỗi vũ khí có một chuỗi đòn trong DV_SET. Giữ nút đánh thì đi hết chuỗi, đòn cuối nặng nhất.
   - Vũ khí vung tới nơi mới trúng (DV_HIT), không trúng ngay lúc bấm. Địch hơi xa thì bước tới một bước.
   - Băng đảng và đồng đội dùng cùng dáng đòn (e.mv), sức đòn của họ giữ như cũ.
   Một đòn:
     to   hướng vung nhìn từ sau lưng, tính bằng độ: 0 sang trái, 180 sang phải, -90 bổ xuống, 90 hất lên
     stab đâm thẳng, số là độ cao so với ngực (m)
     a    góc lúc lấy đà và lúc hết đà (radian, 0 là chĩa thẳng trước mặt)
     t    dài bằng mấy lần w.rate;  dmg, push: nhân sát thương và lực đẩy;  far: với xa thêm;  arc: nửa góc quét
     two  cầm hai tay;  floor: người đi đường ngã luôn;  stun: choáng mấy giây;  quake: rung đất quanh chỗ nện
     turn xoay cả người;  whirl: múa mấy vòng;  hits: trúng ở những lúc nào (phần của đòn)
   ===================================================================== */
const DV_HIT = 0.45;   // where in the pose the blow lands (the attack clip peaks there too)
const DV_SET = {
  sword: [{ to: -35, a: [-2, 1.6] }, { to: 172, a: [-1.8, 1.5], dmg: 0.95 }, { stab: 0.04, t: 1.2, dmg: 1.4, far: 4, arc: 0.45, push: 1.3 }],
  machete: [{ to: -55, a: [-2.2, 1.5] }, { to: 180, a: [-1.9, 1.7], dmg: 0.9, arc: 1.6 }, { to: -90, a: [-2.3, 1.1], t: 1.2, dmg: 1.45, arc: 0.7, push: 1.7, floor: true }],
  axe: [{ to: -90, a: [-2.3, 1.1], two: true, arc: 0.7 }, { to: -18, a: [-2, 1.6], two: true, dmg: 0.9 }, { to: -112, a: [-2.5, 1.2], two: true, t: 1.2, dmg: 1.4, arc: 0.8, floor: true }],
  bat: [{ to: -8, a: [-2, 1.6], two: true, push: 0.7 }, { to: 188, a: [-1.8, 1.5], two: true, push: 0.7 }, { to: 24, a: [-2.5, 2], two: true, t: 1.3, dmg: 1.5, push: 1.5, floor: true }],
  pipe: [{ to: -48, a: [-2.1, 1.4], push: 0.8 }, { to: -132, a: [-2, 1.4], push: 0.8 }, { to: -90, a: [-2.3, 1], t: 1.2, dmg: 1.35, arc: 0.7, stun: 1.1 }],
  hammer: [{ to: -14, a: [-1.9, 1.5], two: true, dmg: 0.85, push: 0.6 }, { to: -90, a: [-2.4, 1.25], two: true, t: 1.1, dmg: 1.2, arc: 0.8, floor: true, quake: 32 }, { to: 0, a: [-0.7, 0.5], two: true, turn: 1, t: 1.15, dmg: 0.95, push: 0.8, arc: Math.PI, floor: true }],
  nunchaku: [{ to: -40, a: [-2, 1.7] }, { to: -140, a: [-2, 1.7] }, { to: 28, a: [-2, 1.7] }, { to: -60, a: [-2, 2], whirl: 2, t: 2, dmg: 0.9, push: 1.6, arc: Math.PI, hits: [0.3, 0.6] }],
  pan: [{ to: 0, a: [-1.9, 1.5] }, { to: 180, a: [-1.8, 1.4] }, { to: -80, a: [-2.4, 0.9], t: 1.25, dmg: 1.4, arc: 0.8, stun: 1.4, push: 1.2 }],
  dieucay: [{ to: -30, a: [-2, 1.6] }, { to: -150, a: [-1.9, 1.5] }, { stab: -0.08, two: true, t: 1.1, dmg: 1.2, far: 3, arc: 0.5, push: 1.9 }],
  spear: [{ stab: 0.1 }, { stab: -0.2, dmg: 0.95 }, { to: -6, low: 0.3, a: [-1.4, 1.2], t: 1.2, dmg: 1.05, arc: 1.4, push: 1.2, floor: true }],
  pigknife: [{ stab: 0.06 }, { stab: -0.14, far: 3, dmg: 1.05 }, { to: -62, a: [-1.7, 0.9], t: 1.15, dmg: 1.2, arc: 1, push: 1.2 }]
};
const DV = { step: 0, k: null, last: -9, b: null, n: 0 };   // b: the blow under way

/* ---------- the player's blow ---------- */
function dvStart(w) {
  const cfg = GAME_CONFIG.blade, set = DV_SET[P.weapon], ctr = VO.ctr && VO.ctrT > G.t && voAlive(VO.ctr) ? VO.ctr : null;
  if (DV.k !== P.weapon || G.t - DV.last > cfg.link) DV.step = 0;
  const m = ctr ? set[set.length - 1] : set[DV.step % set.length];
  DV.step = ctr ? 0 : (DV.step + 1) % set.length; DV.k = P.weapon;
  if (ctr) { P.aim = Math.atan2(ctr.y - P.y, ctr.x - P.x); VO.ctr = null; VO.n.counter++; }
  const T = w.rate * (m.t || 1), h = clamp(T * cfg.hit, cfg.hitMin, cfg.hitMax), b = DV.b = { m, w, k: P.weapon, t: 0, T, h, i: 0, ctr: !!ctr, M: { h }, lunge: 0 };
  DV.last = G.t + T; P.swingT = T; P.a = P.aim;
  // a step in, so the weapon meets someone who stands just out of reach
  const reach = w.reach + (m.far || 0), e = voNear(reach + 6 + cfg.step, 0.7), gap = e ? dist(P.x, P.y, e.x, e.y) - (ZK[e.kind] ? ZK[e.kind].r - 6 : 0) - reach * cfg.meet : 0;
  if (gap > 0) { const L = GAME_CONFIG.moves.lunge; b.lunge = clamp(gap / h + L.brake * h / 2, L.min, L.max); P.vx += Math.cos(P.aim) * b.lunge; P.vy += Math.sin(P.aim) * b.lunge; }
  sfxSwing(P.x, P.y); return T;
}
function dvTick(dt) {
  const b = DV.b; if (!b) return;
  if (P.downT > 0 || P.car || !P.active || G.over || P.weapon !== b.k) { DV.b = null; P.swingT = 0; return; }
  b.t += dt; const at = b.m.hits ? b.T * b.m.hits[b.i] : b.i ? Infinity : b.h;
  if (b.t >= at) { b.i++; if (b.i === 1 && b.lunge) voPlant(b); dvLand(b); }
  if (b.t >= b.T) DV.b = null;
}
function dvLand(b) {
  const m = b.m, w = b.w, s = w.st || FP_STRIKE[b.k] || FP_STRIKE.machete, reach = w.reach + (m.far || 0), arc = m.arc || w.arc; DV.n++;
  const near = m.stun ? dvFoes(P.x, P.y, reach).filter(e => Math.abs(wrapAng(Math.atan2(e.y - P.y, e.x - P.x) - P.aim)) < arc) : null;
  const hit = meleeHit(P.x, P.y, P.aim, Object.assign({}, w, { dmg: w.dmg * (m.dmg || 1) * (b.ctr ? 2.2 : 1), reach, arc, st: [s[0] * (m.push || 1), s[1]], floor: m.floor }), 'player');
  if (hit && near) for (const e of near) if (voAlive(e)) dvStun(e, m.stun);
  if (hit && b.i === 1 && (m.floor || m.stun)) camShake(3);
  if (m.quake) dvQuake(m.quake);
}
// everyone the player can fight within r of a place
function dvFoes(x, y, r) {
  const o = [], t = e => { if (voAlive(e) && dist(x, y, e.x, e.y) < r + (ZK[e.kind] ? ZK[e.kind].r : 6)) o.push(e); };
  zombies.forEach(t); for (const e of gangers) if (!friendlyCrew(e.crew)) t(e); raiders.forEach(t); for (const p of peds) if (p.foe) t(p); return o;
}
function dvStun(e, s) {
  if (e.kind === 'king') return;
  if (ZK[e.kind]) { e.state = 'stun'; e.stunT = Math.max(e.stunT || 0, s); }
  else { e.fpT = Math.max(e.fpT || 0, s); e.voW = 0; if (e.fireCD !== undefined) e.fireCD = Math.max(e.fireCD, s + 0.2); if (e.foe) e.foe.cd = Math.max(e.foe.cd, s); }
}
// the sledgehammer on the ground: whoever stands near the place loses their footing
function dvQuake(r) {
  const x = P.x + Math.cos(P.aim) * 14, y = P.y + Math.sin(P.aim) * 14, J = GAME_CONFIG.blade.quake;
  for (const e of dvFoes(x, y, r - 6)) { const d = dist(x, y, e.x, e.y) || 1; if (e.foe) dvStun(e, 0.5); else fpPush(e, (e.x - x) / d * J, (e.y - y) / d * J); }
  if (inView(x, y, 40)) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; addPart('puff', x + Math.cos(a) * 5, y + Math.sin(a) * 5, Math.cos(a) * 46, Math.sin(a) * 46, 0.45, 2.4, { c: '#b9ae9c' }); }
  vkThud('bua', x, y); camShake(5);
}

/* ---------- how it looks ---------- */
// progress of the pose -> what the drawing code takes as `swing` (1 .. 0)
function dvMine() {
  const b = DV.b; if (!b || b.k !== P.weapon) return { swing: P.swingT / 0.24, mv: null };
  const p = b.m.hits ? b.t / b.T : b.t < b.h ? b.t / b.h * DV_HIT : DV_HIT + (b.t - b.h) / (b.T - b.h) * (1 - DV_HIT);
  return { swing: clamp(1 - p, 0.001, 1), mv: b.m };
}
function dvPick(e) { const s = DV_SET[e.weapon]; e.mv = s ? s[Math.random() * s.length | 0] : null; }
function dvOf(e) {   // a fighter who is not the player
  if (!DV_SET[e.weapon]) return { swing: e.swingT / 0.24, mv: null };
  if (e.voW > 0) return { swing: 1 - DV_HIT * clamp(1 - e.voW / VO_WIND, 0.02, 1), mv: e.mv };
  const t = e.voH === undefined ? 9 : G.t - e.voH; if (t >= 0 && t < 0.32) return { swing: (1 - t / 0.32) * (1 - DV_HIT), mv: e.mv };
  return { swing: e.fpT > 0 ? 0 : e.swingT / 0.24, mv: null };
}
const dvTurn = (mv, sw) => mv && mv.turn && sw > 0 && !REDUCED_MOTION ? smooth01(1 - sw, 0.16, 0.8) * TAU * mv.turn : 0;
// the pose at p (0..1): H the right wrist (left, up, ahead; metres; y from the neck), D the way the weapon points,
// E the way its edge faces, w how much of it counts, yaw and bend of the trunk
const _dv = { H: [0, 0, 0], D: [0, 0, 1], E: [0, -1, 0], w: 0, yaw: 0, bend: 0 };
function dvPose(m, p, pole) {
  const o = _dv, s = clamp((p - 0.22) / (2 * (DV_HIT - 0.22)), 0, 1), set = (v, a, b, c) => { v[0] = a; v[1] = b; v[2] = c; };
  o.w = smooth01(p, 0, 0.17) * (1 - smooth01(p, 0.74, 1));
  if (m.stab !== undefined) {   // back, out, a moment at full length, back again
    const out = smooth01(p, 0.2, DV_HIT) * (1 - smooth01(p, 0.58, 0.9)), l = Math.hypot(0.06, m.stab * 0.5, 1);
    set(o.H, -0.2 + 0.08 * out, -0.36 + m.stab * (0.4 + 0.6 * out), pole ? -0.16 + 0.44 * out : 0.02 + 0.56 * out);
    set(o.D, 0.06 / l, m.stab * 0.5 / l, 1 / l); set(o.E, 0, -1, 0);
    o.yaw = 0.34 * out - 0.2 * smooth01(p, 0, 0.2) * (1 - out); o.bend = 0.2 * out; return o;
  }
  const u = m.to * Math.PI / 180, ux = Math.cos(u), uy = Math.sin(u), [a0, a1] = m.a, th = s < 0.5 ? a0 * (1 - 4 * s * s) : a1 * (1 - 4 * (1 - s) * (1 - s));
  const an = th + (m.whirl ? s * TAU * m.whirl : 0), c = Math.cos(an), n = Math.sin(an), hc = Math.cos(th * 0.72), hn = Math.sin(th * 0.72), r = (pole ? 0.2 : 0.3) + 0.2 * hc * hc;
  set(o.H, -0.1 + ux * hn * r, -0.26 - (m.low || 0) + uy * hn * r, 0.08 + hc * r);
  set(o.D, ux * n, uy * n, c); set(o.E, ux * c, uy * c, -n);
  o.yaw = ux * th / 2 * 0.42; o.bend = 0.06 + clamp(-uy * th / 2, -0.4, 1) * 0.34; return o;
}
// the trunk, the right hand with its weapon, the other hand; after the attack clip (3l-body.js)
function dvBody(o, pole) {
  const q = dvPose(o.mv, 1 - clamp(o.swing, 0, 1), pole), w = q.w, B = RG[RB['spine.001']], N = RG[RB.neck], ny = N[7]; if (w < 0.01) return;
  rpTurnBones(GAIT_UP, B[3], B[7], B[11], 0, 1, 0, q.yaw * w); rpTurnBones(GAIT_UP, B[3], B[7], B[11], 1, 0, 0, q.bend * w);
  rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 1, 0, -q.yaw * w * 0.75);
  if (pole) return;   // the hands on a pole: vkPole
  const t = vkTw('R'); rpReach('R', q.H[0], ny + q.H[1], q.H[2], -1, -0.4, -0.5, w); dvHand(q, w, t);
  if (o.mv.two) dvGrip(q, w); else rpReach('L', 0.27, ny - 0.3, 0.3 - 0.36 * smooth01(1 - o.swing, 0.2, 0.6), 1, -1, 0, w * 0.6);
}
// the right hand turned so that what it holds points along D with its edge towards E
function dvHand(q, w, t) {
  const G0 = RIGC.blade, iv = 1 / Math.hypot(G0[0], G0[4], G0[8]), H = RG[RB['hand.R']], X = [q.D[2], q.D[1], -q.D[0]], Y = [-q.E[2], -q.E[1], q.E[0]];   // game axes: ahead, up, right
  const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  for (let n = 0; n < 3; n++) for (let i = 0; i < 3; i++) { const v = (X[i] * G0[n * 4] + Y[i] * G0[n * 4 + 1] + Z[i] * G0[n * 4 + 2]) * iv, k = (i === 0 ? 8 : i === 1 ? 4 : 0) + n; H[k] += ((i === 2 ? -v : v) - H[k]) * w; }
  vkOrtho(H); vkTwist('R', t);
}
const _dvA = new Float32Array(12);
function dvGrip(q, w) {   // the left hand on the handle, below the right one
  rigOut(_dvA, RB['hand.R'], 0); const p = m34pt(_dvA, RIGC.palmR), k = 1 / RIG.scale, S = RG[RB['upper_arm.L']], v = [-p[2] * k - q.D[0] * 0.1 - S[3], p[1] * k - q.D[1] * 0.1 - S[7], p[0] * k - q.D[2] * 0.1 - S[11]], f = 1 - 0.075 / (Math.hypot(...v) || 1);
  rpReach('L', S[3] + v[0] * f, S[7] + v[1] * f, S[11] + v[2] * f, 0.9, -0.8, -0.2, w);
}
// the same blow through the player's own eyes: [ , ahead, up, right, pitch, turn to the left, roll] for mtHands (3u3-mat.js)
function dvFp(m, sw, rest) {
  const q = dvPose(m, 1 - clamp(sw, 0, 1), false), w = q.w, S = RIG.scale, mix = (a, b) => a + (b - a) * w, P0 = rest[4], Y0 = rest[5];
  const D = [mix(Math.sin(Y0), q.D[0]), mix(Math.sin(P0) * Math.cos(Y0), q.D[1]), mix(Math.cos(P0) * Math.cos(Y0), q.D[2])], l = Math.hypot(...D) || 1, E = [mix(0, q.E[0]), mix(-Math.cos(P0), q.E[1]), mix(Math.sin(P0), q.E[2])];
  const pi = Math.atan2(D[1], D[2]), ya = Math.asin(clamp(D[0] / l, -1, 1)), y = [-Math.sin(pi), Math.cos(pi), 0], z = [Math.cos(pi) * Math.sin(ya), Math.sin(pi) * Math.sin(ya), Math.cos(ya)], e = [-E[2], -E[1], E[0]];
  return [rest[0], mix(rest[1], clamp(q.H[2] * S * 0.8 + 1.4, 3, 6.4)), mix(rest[2], (q.H[1] + 0.13) * S * 0.75), mix(rest[3], -q.H[0] * S * 0.85), pi, ya, Math.atan2(e[0] * z[0] + e[1] * z[1] + e[2] * z[2], e[0] * y[0] + e[1] * y[1])];
}
