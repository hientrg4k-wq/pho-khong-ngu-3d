/* =====================================================================
   3l-body.js: people drawn with the rigged mannequin (RIG, 3k-rig.js) and its real animations
   Every clip is sampled for the 23 bones; clips are blended (walk / jog / sprint by speed,
   idle when standing, an upper-body clip for a gun, blade or punch), then each bone's place is
   worked out and its rigid piece drawn (PM.seg). The game's own head, face, hair and hats sit
   on the head bone; guns and blades in the right hand. Zombies keep the old body (person()).
   ===================================================================== */
/* ---------- rig data ---------- */
function b64Arr(s, T) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }
const RK = RIG.bones.length, RB = {}; RIG.bones.forEach((b, i) => { RB[b] = i; });
let RQ = null, RTR = null;
const RP = { q: new Float32Array(RK * 4), t: new Float32Array(6), mv: RIG.movers };
const RG = []; const _rgBuf = new Float32Array(RK * 12); for (let k = 0; k < RK; k++) RG[k] = _rgBuf.subarray(k * 12, k * 12 + 12);
// the upper body (for gun, blade and punch clips over the legs' clip)
const UPPER = new Uint8Array(RK);
for (const b of ['spine.001', 'spine.002', 'spine.003', 'neck', 'head', 'shoulder.L', 'upper_arm.L', 'forearm.L', 'hand.L', 'shoulder.R', 'upper_arm.R', 'forearm.R', 'hand.R']) UPPER[RB[b]] = 1;
// extra turns of a bone about an axis of the body (glTF axes: +X left, +Y up, +Z forward)
const TWA = new Float32Array(RK * 4), TWN = new Uint8Array(RK);
function tw(b, ax, ay, az, ang) { const k = RB[b]; TWA[k * 4] = ax; TWA[k * 4 + 1] = ay; TWA[k * 4 + 2] = az; TWA[k * 4 + 3] = ang; TWN[k] = 1; }
const RIGC = {};   // calibrations, filled by rigModels()
let RIG_ON = true;  // false: the old hand-built bodies

/* ---------- sampling and blending clips ---------- */
const _rq = new Float32Array(4);
// blends clip c at `time` seconds into the pose with weight w (1 = replace); mask: only those bones
function rigSample(c, time, w, mask) {
  const n = c.n; let f = time * RIG.fps;
  if (c.loop) { f %= n; if (f < 0) f += n; } else f = clamp(f, 0, n - 1);
  const i0 = Math.floor(f), i1 = c.loop ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), u = f - i0;
  const a0 = (c.q + i0 * RK) * 4, a1 = (c.q + i1 * RK) * 4, Q = RP.q;
  for (let k = 0; k < RK; k++) {
    if (mask && !mask[k]) continue;
    const p = a0 + k * 4, r = a1 + k * 4;
    let x1 = RQ[r], y1 = RQ[r + 1], z1 = RQ[r + 2], w1 = RQ[r + 3];
    if (RQ[p] * x1 + RQ[p + 1] * y1 + RQ[p + 2] * z1 + RQ[p + 3] * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
    let x = RQ[p] + (x1 - RQ[p]) * u, y = RQ[p + 1] + (y1 - RQ[p + 1]) * u, z = RQ[p + 2] + (z1 - RQ[p + 2]) * u, ww = RQ[p + 3] + (w1 - RQ[p + 3]) * u;
    let l = 1 / (Math.hypot(x, y, z, ww) || 1); x *= l; y *= l; z *= l; ww *= l;
    const o = k * 4;
    if (w < 1) {
      if (Q[o] * x + Q[o + 1] * y + Q[o + 2] * z + Q[o + 3] * ww < 0) { x = -x; y = -y; z = -z; ww = -ww; }
      x = Q[o] + (x - Q[o]) * w; y = Q[o + 1] + (y - Q[o + 1]) * w; z = Q[o + 2] + (z - Q[o + 2]) * w; ww = Q[o + 3] + (ww - Q[o + 3]) * w;
      l = 1 / (Math.hypot(x, y, z, ww) || 1); x *= l; y *= l; z *= l; ww *= l;
    }
    Q[o] = x; Q[o + 1] = y; Q[o + 2] = z; Q[o + 3] = ww;
  }
  if (mask && !mask[RP.mv[1]]) return;
  for (let m = 0; m < 2; m++) for (let j = 0; j < 3; j++) {
    const v0 = RTR[(c.t + i0 * 2 + m) * 3 + j], v1 = RTR[(c.t + i1 * 2 + m) * 3 + j], v = (v0 + (v1 - v0) * u) / 2000, o = m * 3 + j;
    RP.t[o] = w < 1 ? RP.t[o] + (v - RP.t[o]) * w : v;
  }
}
// several clips with weights: [clip, time, weight, ...]
function rigMix(list, mask) {
  let acc = 0;
  for (let i = 0; i < list.length; i += 3) { const w = list[i + 2]; if (w <= 0.001) continue; acc += w; rigSample(list[i], list[i + 1], acc === w ? 1 : w / acc, mask); }
}
function rigRest() { for (let k = 0; k < RK; k++) for (let j = 0; j < 4; j++) RP.q[k * 4 + j] = RIG.restQ[k][j]; for (let m = 0; m < 2; m++) for (let j = 0; j < 3; j++) RP.t[m * 3 + j] = RIG.restT[RP.mv[m]][j]; }

/* ---------- bones in place ---------- */
const _L = new Float32Array(12), _R3 = new Float32Array(9);
let RST = RIG.restT, RHK = 1;   // the bone lengths in use: the people of 3w-people.js bring their own
function rigSolve() {
  const Q = RP.q;
  for (let i = 0; i < RK; i++) {
    const k = RIG.order[i], p = RIG.par[k], x = Q[k * 4], y = Q[k * 4 + 1], z = Q[k * 4 + 2], w = Q[k * 4 + 3];
    _L[0] = 1 - 2 * (y * y + z * z); _L[1] = 2 * (x * y - z * w); _L[2] = 2 * (x * z + y * w);
    _L[4] = 2 * (x * y + z * w); _L[5] = 1 - 2 * (x * x + z * z); _L[6] = 2 * (y * z - x * w);
    _L[8] = 2 * (x * z - y * w); _L[9] = 2 * (y * z + x * w); _L[10] = 1 - 2 * (x * x + y * y);
    const mi = k === RP.mv[0] ? 0 : k === RP.mv[1] ? 1 : -1;
    if (mi >= 0) { _L[3] = RP.t[mi * 3]; _L[7] = RP.t[mi * 3 + 1]; _L[11] = RP.t[mi * 3 + 2] * (mi ? CHIBI_HK * RHK : 1); }
    else { const T = RST[k]; _L[3] = T[0]; _L[7] = T[1]; _L[11] = T[2]; }
    if (p < 0) RG[k].set(_L); else m34mul(RG[k], RG[p], _L);
    if (TWN[k]) {
      // turn the bone (and so everything below it) about a body axis through its joint
      const ax = TWA[k * 4], ay = TWA[k * 4 + 1], az = TWA[k * 4 + 2], an = TWA[k * 4 + 3], c = Math.cos(an), s = Math.sin(an), t = 1 - c, g = RG[k];
      _R3[0] = t * ax * ax + c; _R3[1] = t * ax * ay - s * az; _R3[2] = t * ax * az + s * ay;
      _R3[3] = t * ax * ay + s * az; _R3[4] = t * ay * ay + c; _R3[5] = t * ay * az - s * ax;
      _R3[6] = t * ax * az - s * ay; _R3[7] = t * ay * az + s * ax; _R3[8] = t * az * az + c;
      for (let col = 0; col < 3; col++) {
        const a = g[col], b = g[4 + col], d = g[8 + col];
        g[col] = _R3[0] * a + _R3[1] * b + _R3[2] * d; g[4 + col] = _R3[3] * a + _R3[4] * b + _R3[5] * d; g[8 + col] = _R3[6] * a + _R3[7] * b + _R3[8] * d;
      }
    }
  }
}
// bone k in the game body's frame (+X forward, +Y up, +Z right; game units), lifted by yo
function rigOut(o, k, yo) {
  const g = RG[k], S = RIG.scale;
  o[0] = g[8]; o[1] = g[9]; o[2] = g[10]; o[3] = g[11] * S;
  o[4] = g[4]; o[5] = g[5]; o[6] = g[6]; o[7] = g[7] * S + (yo || 0);
  o[8] = -g[0]; o[9] = -g[1]; o[10] = -g[2]; o[11] = -g[3] * S;
  return o;
}
function m34inv(o, A) {   // rigid 3x4
  o[0] = A[0]; o[1] = A[4]; o[2] = A[8]; o[4] = A[1]; o[5] = A[5]; o[6] = A[9]; o[8] = A[2]; o[9] = A[6]; o[10] = A[10];
  o[3] = -(o[0] * A[3] + o[1] * A[7] + o[2] * A[11]); o[7] = -(o[4] * A[3] + o[5] * A[7] + o[6] * A[11]); o[11] = -(o[8] * A[3] + o[9] * A[7] + o[10] * A[11]);
  return o;
}
const m34T = (x, y, z) => Float32Array.from([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]);
const m34pt = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]];
// an attachment: A = inv(bone in pose) × T(where the thing's origin should be), times a scale
function rigAttach(k, at, sc) {
  const B = rigOut(new Float32Array(12), k), A = m34mul(new Float32Array(12), m34inv(new Float32Array(12), B), m34T(at[0], at[1], at[2]));
  if (sc) for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) A[i] *= sc;
  return A;
}
function rigPose(name, time) { for (let k = 0; k < RK; k++) TWN[k] = 0; rigMix([RIG.clips[name], time, 1]); rigSolve(); }

/* ---------- models and calibration ---------- */
// slimmer than the mannequin (it was built like a bodybuilder: the people looked like giants): [x, along the bone, z]
const RIG_SLIM0 = [1, 1, 1], RIG_SLIM = {
  shoulder: [0.74, 0.9, 0.74], upper_arm: [0.7, 1, 0.7], forearm: [0.74, 1, 0.74], hand: [0.82, 0.88, 0.82],
  'spine.002': [0.9, 1, 0.88], 'spine.003': [0.86, 1, 0.84], 'spine.001': [0.92, 1, 0.9], hips: [0.94, 1, 0.92],
  thigh: [0.88, 1, 0.88], shin: [0.86, 1, 0.86], foot: [0.9, 1, 0.92], toe: [0.9, 1, 0.92],
}, RIG_HEAD0 = 1.08;
// khối vuông (người dùng yêu cầu: dáng chibi liền một khối, tay chân mỗi cái 1 khối, kiểu khối vuông): legs shortened on the
// skeleton (CHIBI.leg: shin and foot offsets), the body drawn as boxes in personBlocky (end of file); off = the models above
// (then the user chose realistic people, "mẫu 2": 3w-people.js, so the boxes are off)
const CHIBI = { on: false, leg: 0.6 };
const RIG_HEAD = RIG_HEAD0;
let CHIBI_HK = 1;   // the hips lowered so the shorter legs still reach the ground
function chibiRig() {
  if (!CHIBI.on || RIG._chibi) return; RIG._chibi = true;
  const T = RIG.restT, h0 = T[RB.hips][2], legs = T[RB['shin.L']][1] + T[RB['foot.L']][1];
  for (const b of ['shin.L', 'shin.R', 'foot.L', 'foot.R']) T[RB[b]][1] *= CHIBI.leg;
  CHIBI_HK = (h0 - legs * (1 - CHIBI.leg)) / h0;
}
function rigModels() {
  RQ = b64Arr(RIG.q, Int16Array); RTR = b64Arr(RIG.t, Int16Array); chibiRig();
  PM.seg = {}; const palm = {};
  RIG.mesh.forEach((m, k) => {
    if (!m) return;
    const V = b64Arr(m.v, Int16Array), Nn = b64Arr(m.n, Int8Array), C = b64Arr(m.c, Uint8Array), I = b64Arr(m.i, Uint16Array), g = new Geo(), nv = V.length / 3;
    g.grow(nv, I.length); let cx = 0, cy = 0, cz = 0;
    const sl = RIG_SLIM[RIG.bones[k].replace(/\.[LR]$/, '')] || RIG_SLIM0;
    for (let i = 0; i < nv; i++) { const c = C[i] / 255; g.v(V[i * 3] / 1000 * sl[0], V[i * 3 + 1] / 1000 * sl[1], V[i * 3 + 2] / 1000 * sl[2], [Nn[i * 3] / 127, Nn[i * 3 + 1] / 127, Nn[i * 3 + 2] / 127], [c, c, c]); cx += V[i * 3]; cy += V[i * 3 + 1]; cz += V[i * 3 + 2]; }
    for (let i = 0; i < I.length; i++) g.I[g.ic++] = I[i];
    palm[k] = [cx / nv / 1000, cy / nv / 1000, cz / nv / 1000];
    PM.seg[k] = glInst(g, 360);
  });
  RIGC.palmR = palm[RB['hand.R']]; RIGC.palmL = palm[RB['hand.L']];
  if (RP3.on) { RIGC.palmR = [-0.33, 0.95, 0.06]; RIGC.palmL = [0.33, 0.95, 0.06]; }   // the middle of a closed hand of the scanned people, measured: 9.5 cm from the wrist
  sfModels();
  const kH = RB['hand.R'], kHead = RB.head, kNeck = RB.neck, kHips = RB.hips, kChest = RB['spine.003'];
  // head frame: the game's head (built from the base of the neck) on the head bone, upright at rest
  rigRest(); for (let k = 0; k < RK; k++) TWN[k] = 0; rigSolve();
  const neck = rigOut(new Float32Array(12), kNeck), hip = rigOut(new Float32Array(12), kHips);
  RIGC.head = rigAttach(kHead, [neck[3], neck[7], 0], RIG_HEAD);
  RIGC.hips = rigAttach(kHips, [hip[3], hip[7], 0]);
  RIGC.chest = rigAttach(kChest, [neck[3], neck[7] - 7, 0]);
  // guns: the grip in the palm while aiming straight ahead (grip point of each gun mesh)
  rigPose('Pistol_Aim_Neutral', 0);
  const H = rigOut(new Float32Array(12), kH), pR = m34pt(H, RIGC.palmR), GRIP = VK_GRIP;
  RIGC.gun = {}; for (const g in GRIP) RIGC.gun[g] = rigAttach(kH, [pR[0] - GRIP[g][0] * GUN_S, pR[1] - GRIP[g][1] * GUN_S, pR[2]], GUN_S);
  // blades (meshes made for the arm frame: grip at y -7.3, blade forward) with the arm hanging
  rigPose('Idle_Loop', 0);
  const H2 = rigOut(new Float32Array(12), kH), pI = m34pt(H2, RIGC.palmR);
  const BS = RP3.on ? 0.66 : 1; RIGC.blade = rigAttach(kH, [pI[0], pI[1] + 7.3 * BS, pI[2]], BS);
  // moments in clips: the strike of a sword swing and of a jab, the fall of Death01, foot fronts
  const handZ = (c, t) => { rigPose(c, t); return RG[kH][11]; }, fistZ = (c, t) => { rigPose(c, t); return Math.max(RG[kH][11], RG[RB['hand.L']][11]); };
  const peak = (c, f) => { const C = RIG.clips[c]; let best = 0, bv = -1e9; for (let i = 0; i < C.n; i++) { const v = f(i / RIG.fps); if (v > bv) { bv = v; best = i / RIG.fps; } } return best; };
  RIGC.jab = peak('Punch_Jab', t => fistZ('Punch_Jab', t));
  RIGC.strike = peak('Sword_Attack', t => handZ('Sword_Attack', t + 0.05) - handZ('Sword_Attack', t));
  const D = RIG.clips.Death01; RIGC.fallT = D.dur;
  for (let i = 0; i < D.n; i++) { rigPose('Death01', i / RIG.fps); if (RG[kHips][7] < 0.3) { RIGC.fallT = i / RIG.fps; break; } }
  RIGC.u0 = {};
  for (const c of ['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Fwd_Loop']) { const C = RIG.clips[c]; RIGC.u0[c] = peak(c, t => { rigPose(c, t); return RG[RB['foot.L']][11] - RG[RB['foot.R']][11]; }) / C.dur; }
  if (CHIBI.on) blockyModels();
}

/* ---------- a person ---------- */
const _rst = new WeakMap(), _HB = new Float32Array(12), _BM = new Float32Array(12), _Bt = new Float32Array(12), _SEGC = [];
const smooth01 = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rigState(look, phase, moving, size) {   // size: a scanned person's scale (their steps: 3w2-gait.js)
  let s = _rst.get(look);
  if (!s) { s = { ph: phase, t: G.t, v: moving ? 34 : 0, m: moving ? 1 : 0, u: size ? (phase * 0.37) % 1 : 0 }; _rst.set(look, s); }
  const dt = G.t - s.t;
  if (dt > 0) {
    const dph = phase - s.ph;
    if (dt < 0.6 && dph >= 0 && dph < 8) {
      const vv = moving ? dph / dt / 0.17 : 0;
      s.v += (vv - s.v) * Math.min(1, dt * 6);
      const j = smooth01(s.v, 27, 43), sp = smooth01(s.v, 50, 74);
      if (size) s.u += Math.min(dph / 0.17 / gaitWay(s.v, size, wkLen(s.W, s.v)), dt * 3.1);
      else s.u += dph / 0.17 / gaitWay(s.v, 1) * 0.8;   // the pack's own clips (zombies, the old models): longer steps
    } else s.v = moving ? 34 : 0;
    s.m += ((moving ? 1 : 0) - s.m) * Math.min(1, dt * 7);
    s.t = G.t;
  }
  s.ph = phase;
  return s;
}
const _cl = [];
function locoList(s, idle, idleT, crouch) {
  const C = RIG.clips, u = s.u, m = s.m, L = _cl; L.length = 0;
  const at = c => (u + RIGC.u0[c]) * RIG.clips[c].dur;
  if (crouch) { L.push(C.Crouch_Idle_Loop, idleT, 1 - m, C.Crouch_Fwd_Loop, at('Crouch_Fwd_Loop'), m); return L; }
  const j = smooth01(s.v, 27, 43), sp = smooth01(s.v, 50, 74);
  L.push(C[idle], idleT, 1 - m, C.Walk_Loop, at('Walk_Loop'), m * (1 - j), C.Jog_Fwd_Loop, at('Jog_Fwd_Loop'), m * j * (1 - sp), C.Sprint_Loop, at('Sprint_Loop'), m * j * sp);
  return L;
}
/* ---------- people from Sketchfab (3o-sfpeople.js): own meshes and colours on the same skeleton ---------- */
var SFM = [], SFZ = [], SF_ON = true;          // SFM[m][bone] = instanced piece; var: read by sfPick before this file runs
const SF_PED = 0.75;                 // share of passers-by drawn with a Sketchfab model
// clothes that can be dyed: the commonest colour on the chest (shirt) and on the thighs (trousers);
// those triangles go to their own white meshes, tinted per person (gang colours, police uniform)
const SF_SHIRT = ['spine.001', 'spine.002', 'spine.003', 'shoulder.L', 'shoulder.R', 'upper_arm.L', 'upper_arm.R', 'forearm.L', 'forearm.R', 'hips'];
const SF_PANTS = ['hips', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R'];
function sfDominant(D, bones) {
  const bins = new Map();
  for (const b of bones) { const d = D[RB[b]]; if (!d) continue;
    for (let t = 0; t < d.I.length; t += 3) { const c = d.tc(t), key = (c[0] * 15 | 0) * 256 + (c[1] * 15 | 0) * 16 + (c[2] * 15 | 0), w = d.ta(t), e = bins.get(key) || [0, 0, 0, 0]; e[0] += w; e[1] += c[0] * w; e[2] += c[1] * w; e[3] += c[2] * w; bins.set(key, e); } }
  let best = null; for (const e of bins.values()) if (!best || e[0] > best[0]) best = e;
  return best && best[0] > 0 ? [best[1] / best[0], best[2] / best[0], best[3] / best[0]] : null;
}
const sfNear = (a, b, r) => !!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < r;
function sfModels() {
  PM.sf = {}; SFM = []; SFZ = [];
  if (typeof SFP === 'undefined' || CHIBI.on) return;   // the box people need no Sketchfab meshes
  SFP.forEach((md, m) => {
    const D = {};
    for (const k in md.seg) {
      const q = md.seg[k], V = b64Arr(q.v, Int16Array), C = b64Arr(q.c, Uint8Array), I = b64Arr(q.i, Uint16Array);
      D[k] = { V, C, I,
        tc: t => { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; return [(C[a] + C[b] + C[c]) / 765, (C[a + 1] + C[b + 1] + C[c + 1]) / 765, (C[a + 2] + C[b + 2] + C[c + 2]) / 765]; },
        ta: t => { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2]; return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); } };
    }
    const skin = sfDominant(D, ['neck']);
    let sc = md.cat === 'zom' ? null : sfDominant(D, ['spine.002', 'spine.003']), pc = md.cat === 'zom' ? null : sfDominant(D, ['thigh.L', 'thigh.R']);
    if (sfNear(sc, skin, 0.12)) sc = null;   // bare chest: nothing to dye
    if (sfNear(pc, skin, 0.12)) pc = null;   // bare legs
    if (sfNear(sc, pc, 0.08)) pc = null;     // a dress: one colour
    md.sc = sc; md.pc = pc;
    const segs = {};
    for (const k in D) {
      const { V, C, I, tc } = D[k], bn = RIG.bones[k], gs = [new Geo(), new Geo(), new Geo()];
      for (const g of gs) g.grow(I.length, I.length);
      for (let t = 0; t < I.length; t += 3) {   // flat facets: each triangle its own corners and normal
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, N = [nx / l, ny / l, nz / l];
        const col = tc(t), w = sc && SF_SHIRT.includes(bn) && sfNear(col, sc, 0.1) ? 1 : pc && SF_PANTS.includes(bn) && sfNear(col, pc, 0.1) ? 2 : 0, g = gs[w];
        for (const j of [a, b, c]) { g.I[g.ic++] = g.vc; g.v(V[j] / 1000, V[j + 1] / 1000, V[j + 2] / 1000, N, w ? [1, 1, 1] : [C[j] / 255, C[j + 1] / 255, C[j + 2] / 255]); }
      }
      const n = LOWEND ? 40 : 90, inst = (g, tag) => g.ic ? (PM.sf[m + '_' + k + tag] = glInst(g, n)) : null;
      segs[k] = { b: inst(gs[0], ''), s: inst(gs[1], 's'), p: inst(gs[2], 'p') };
    }
    SFM.push(segs);
    if (md.cat === 'zom') SFZ.push(m);
  });
}
// a uniform on a Sketchfab body: gang colours or police; cop: now and then the policewoman model as she is
const SF_NODRESS = ['ba_cu', 'bac_si'];   // the old lady and the doctor do not join gangs or the police
function sfDress(look, cop) {
  look.role = cop ? 'cop' : 'gang'; if (RP3.on || !SF_ON || !SFM.length) return look;
  const cops = SFP.map((md, m) => md.cat === 'cop' ? m : -1).filter(m => m >= 0);
  if (cop && cops.length && Math.random() < 0.35) { look.sf = pick(cops); return look; }
  const L = SFP.map((md, m) => md.cat === 'civ' && md.sc && md.pc && !SF_NODRESS.includes(md.name) ? m : -1).filter(m => m >= 0);
  if (L.length) { look.sf = pick(L); look.sfRe = true; }
  return look;
}
// give a passer-by's look a Sketchfab model (civ, now and then a kid)
function sfPick(look) {
  if (RP3.on || !SF_ON || !SFM.length || Math.random() > SF_PED) return look;
  const L = [];
  SFP.forEach((md, m) => { if (md.cat === 'civ' || (md.cat === 'kid' && Math.random() < 0.4)) L.push(m); });
  if (L.length) look.sf = pick(L);
  return look;
}
function personRig(look, x, z, a, pose, phase, moving, o) {
  const F = look.fit ? FITS[look.fit] : null, ex = lookExtra(look), C = RIG.clips;
  const sfi = o.sfz !== undefined ? o.sfz : look.sf, sm = sfi !== undefined && SF_ON ? SFM[sfi] : null, kid = sm && SFP[sfi].cat === 'kid';
  const rp = RP3.on && o.sfz === undefined && !o.zb ? rpOf(look, o.who) : -1, tl = rp >= 0 ? RP3.tall[RPD.m[rp].fem] : 1;
  const s = (o.scale || (rp < 0 && F && F.fem ? 0.94 : 1)) * (o.vary ? ex.tall : 1) * (kid ? 0.7 : 1) * tl, skin = rgb01(look.skin), shirt = rgb01(look.shirt), pants = rgb01(look.pants);
  const lie = pose === 'down', sit = pose === 'ride' || pose === 'pass';
  const act = lie ? null : o.act, emo = o.emo || 'calm', tm = o.tm || 0, tb = G.t + ex.bo;
  let y = (o.y || 0) + (F && F.lift && !sit && rp < 0 ? F.lift * s : 0), pitch = 0, roll = o.roll || 0;
  if (o.lean && !lie) { pitch -= o.lean[0]; roll += o.lean[1]; }
  m34(_B, x, y, z, a, pitch, roll, s);
  const st = rigState(look, phase, moving && !lie && !sit, rp >= 0 ? s : 0), RL = rp >= 0 ? (o.mu !== undefined && (st.u = o.mu), L_FEM = RPD.m[rp].fem, rpLife(st, x, z, a, moving && !lie && !sit, o, ex)) : null;
  const loco = !!RL && pose === 'walk' && (!o.air || o.jp) && act !== 'cower';   // standing, walking, running: 3w2-gait.js
  if (RL && RL.near) wkNow(st, look, o, ex, RL.dt || 0);
  // hands busy with the weapon: aiming, striking, on guard. Otherwise the arms swing and the weapon hangs in the hand
  const armed = o.gun ? (o.up === undefined || o.up > 0.5) || (o.fp && RL) : o.blade ? POLE(o.blade) ? vkPoleUp(st, o) : o.swing > 0 || (o.rdy && st.m < 0.4) : false, free = !!RL && loco && !armed;
  if (RL) { st.jp = o.jp; st.cw = o.crouch ? 1 : 0; st.gu = o.gun ? 1 : 0; } if (RL) gaitWant(st, loco, loco && !o.punch && !armed, RL.near, RL.dt);
  if (RL && !lie && !sit && (st.ln || st.lf)) m34(_B, x, y, z, a, pitch - st.lf, roll + st.ln, s);   // leans into turns and starts
  for (let k = 0; k < RK; k++) TWN[k] = 0;
  // the legs' clip (whole body)
  if (lie) rigMix([C.Death01, o.fall === undefined || o.fall >= 1 ? C.Death01.dur : o.fall * RIGC.fallT, 1]);
  else if (pose === 'ride') rigMix([C.Driving_Loop, tb, 1]);
  else if (pose === 'pass') rigMix([C.Sitting_Idle_Loop, tb, 1]);
  else if (pose === 'dance') rigMix([C.Dance_Loop, tb, 1]);
  else if (loco) gaitRest();
  else if (o.air) rigMix([C.Jump_Loop, tb, 1]);
  else rigMix(locoList(st, act === 'talk' ? 'Idle_Talking_Loop' : 'Idle_Loop', tb, o.crouch || act === 'cower'));
  // what the hands hold (upper body)
  const gup = o.gun ? (o.up === undefined ? 1 : o.up) : 1, pole = POLE(o.blade);
  if (!lie) {
    if (free && !o.punch) { /* the gait moves the arms */ }
    else if (o.gun) rigMix([C.Pistol_Idle_Loop, tb, 1 - gup, C.Pistol_Aim_Neutral, 0, gup], UPPER);
    else if (pole) { if (armed) rigMix([C.Pistol_Aim_Neutral, 0, 1], UPPER); }
    else if (o.blade) { const sw = clamp(o.swing || 0, 0, 1); rigMix(sw > 0 ? [C.Sword_Attack, clamp(RIGC.strike + (0.55 - sw) * 0.7, 0, C.Sword_Attack.dur), 1] : [C.Sword_Idle, tb, 1], UPPER); }
    else if (o.punch) { if (!st.pOn) st.pS = G.t; rigMix([C.Punch_Jab, clamp(RIGC.jab - 0.2 + (G.t - st.pS) * 1.6, 0, RIGC.jab + 0.15), 1], UPPER); }
    st.pOn = !!o.punch;
  }
  if (RL) rpBlend(st, lie ? 'lie' : pose + (free ? '' : o.gun ? gup > 0.5 ? 'aim' : 'gun' : o.blade || '') + (o.air && !o.jp ? 'air' : '') + (o.crouch && !loco ? 'c' : '') + (o.punch ? 'p' : ''), RL.near);
  // gestures: turns of the arms on top of the clip
  let nod = 0;
  const X = (b, an) => tw(b, 1, 0, 0, an), Zr = (b, an) => tw(b, 0, 0, 1, an);
  if (o.gun && o.kb > 0.01 && !lie) { X('upper_arm.R', -0.07 * o.kb); X('upper_arm.L', -0.07 * o.kb); X('forearm.R', -0.2 * o.kb); X('forearm.L', -0.16 * o.kb); }   // the gun kicks (6zzq-dasung.js)
  { const q = look._ht ? 1 - (G.t - look._ht) / 0.3 : 0; o.ht = q > 0 && q <= 1 ? q * (look._hs || 1) : 0; }
  if (RL) nod = rpTwist(st, RL, act, emo, lie, sit, tm, tb, o);
  else if (act === 'cower' || act === 'cover') { X('upper_arm.L', -2.3); X('upper_arm.R', -2.3); X('forearm.L', -1.4); X('forearm.R', -1.4); nod = act === 'cower' ? 0.45 : 0.15; }
  else if (act === 'hands') { Zr('upper_arm.L', 2.55 + Math.sin(tm * 3) * 0.05); Zr('upper_arm.R', -2.55 - Math.sin(tm * 3) * 0.05); nod = -0.05; }
  else if (act === 'fist') { X('upper_arm.R', -2.4 - Math.sin(tm * 10) * 0.3); X('forearm.R', -0.9); nod = -0.12; }
  else if (act === 'phone') { X('upper_arm.R', -0.35); Zr('upper_arm.R', -0.5); X('forearm.R', -2.5); nod = 0.05; }
  else if (act === 'salute') { X('upper_arm.R', -1.5); Zr('upper_arm.R', -0.8); X('forearm.R', -2.1); }
  else if (act === 'gym') { const q = (0.5 - 0.5 * Math.cos((o.tm || 0) * 2.2)) * 3; X('upper_arm.L', -q); X('upper_arm.R', -q); }
  else if (act === 'pray') { X('upper_arm.L', -0.5); X('upper_arm.R', -0.5); X('forearm.L', -1.9); X('forearm.R', -1.9); nod = 0.3; }
  else if (act === 'text') { X('upper_arm.L', -0.3); X('upper_arm.R', -0.3); X('forearm.L', -1.3); X('forearm.R', -1.3); nod = 0.4; }
  else if (act === 'talk') nod = Math.sin(tm * 1.7) * 0.08;
  else if (!lie && !sit) { if (emo === 'sad') nod = 0.3; else if (emo === 'happy') nod = -0.08; }
  if ((o.sfz !== undefined || o.zb) && !lie) { const sw = Math.sin(tb * 1.3) * 0.12; X('upper_arm.L', -1.35 + sw); X('upper_arm.R', -1.5 - sw); X('forearm.L', -0.25); X('forearm.R', -0.15); nod = 0.2; }   // a zombie reaching out
  if ((o.wave || act === 'wave') && !o.gun && !RL) { Zr('upper_arm.R', -2.6 - Math.sin((o.tm || phase) * 6) * 0.25); Zr('forearm.R', -0.3); }
  if (rp >= 0) { RST = RPD.m[rp].rt; RHK = RPD.m[rp].hk; }
  if (RL) gaitModel(rp);
  rigSolve(); if (RL) rpGait(st, rp, ex, tb, RL.near); RST = RIG.restT; RHK = 1;
  if (RL) rpHands(st, RL, act, pose, tm, tb, o, lie, sit, ex);   // hands to where they belong (3w-people.js)
  if (RL && pole && !lie && !sit) vkPole(st, RL, o);
  // seated: the hips where the seats expect them (8.6 up)
  const yo = sit ? 8.6 / tl - RG[RB.hips][7] * RIG.scale : 0;
  if (RL && sit && o.hz !== undefined) { const dz = o.hz / RIG.scale - RG[RB.hips][11]; for (let k = 0; k < RK; k++) RG[k][11] += dz; }   // on a car's seat: the hips right on it, whatever the clip does
  if (RL && sit && RL.near) { if (o.mr) rpOnBike(o, pose === 'ride', yo, s, st); else if (o.fl !== undefined) rpSitLegs(o, yo, s, ex); }
  if (RL && o.ik) rpWorld(o.ik, yo);
  if (RL && o.fp && !lie) mtArms(o, sit);   // 3u3-mat.js
  if (RL) rpPerson(look, rp, F, ex, o, yo, lie, x, z, st, RL);
  else if (CHIBI.on) personBlocky(look, F, ex, o, yo, lie, nod, emo, tb, x, z, a);
  else if (sm) {
    const md = SFP[sfi], shC = look.sfRe ? shirt : md.sc, paC = look.sfRe ? pants : md.pc;
    for (const k in sm) {
      const q = sm[k]; rigOut(_BM, k, yo); m34mul(_O, _B, _BM);
      if (q.b) { const t = o.tint; if (t) instPushM(q.b, _O, t[0], t[1], t[2], 0); else instPushM(q.b, _O, 1, 1, 1, 0); }
      if (q.s) instPushM(q.s, _O, shC[0], shC[1], shC[2], 0);
      if (q.p) instPushM(q.p, _O, paC[0], paC[1], paC[2], 0);
    }
    if (o.zdE) zdEyes(o, yo);
  }
  else {
  // colours of the pieces (the outfit)
  const lg = F && F.legs, top = F && F.top, bareLeg = lg === 'shorts' || lg === 'skirt' || lg === 'dress', bareArm = top === 'tank' || top === 'crop' || top === 'dress';
  const jk = F && F.jacket ? rgb01(F.jacket) : null, body = jk || shirt, longS = jk || top === 'hoodie' || lg === 'aodai';
  const footC = F && (F.heels || F.boots || F.shoe) ? rgb01(F.heels || F.boots || F.shoe) : ex.shoe;
  const hipC = lg === 'dress' ? shirt : pants, thighC = lg === 'skirt' || lg === 'dress' ? skin : pants, shinC = F && F.boots ? rgb01(F.boots) : bareLeg ? (F.sock ? rgb01(F.sock) : skin) : pants;
  const SC = _SEGC;
  SC[RB.hips] = hipC; SC[RB['spine.001']] = top === 'crop' ? skin : lg === 'dress' ? shirt : body; SC[RB['spine.002']] = SC[RB['spine.003']] = body;
  for (const sd of ['L', 'R']) {
    SC[RB['shoulder.' + sd]] = bareArm ? skin : body; SC[RB['upper_arm.' + sd]] = bareArm ? skin : body; SC[RB['forearm.' + sd]] = longS ? body : skin; SC[RB['hand.' + sd]] = skin;
    SC[RB['thigh.' + sd]] = thighC; SC[RB['shin.' + sd]] = shinC; SC[RB['foot.' + sd]] = SC[RB['toe.' + sd]] = footC;
  }
  for (const k in PM.seg) { rigOut(_BM, k, yo); m34mul(_O, _B, _BM); const c = SC[k]; instPushM(PM.seg[k], _O, c[0], c[1], c[2], 0); }
  // clothes hung on bones: skirts on the hips, the hood and collar on the chest
  const hang = (mesh, k, A, col) => { rigOut(_BM, k, yo); m34mul(_Bt, _BM, A); m34mul(_O, _B, _Bt); instPushM(mesh, _O, col[0], col[1], col[2], 0); };
  if (lg === 'skirt') hang(PM.skirt, RB.hips, RIGC.hips, pants);
  else if (lg === 'dress') hang(PM.dressSk, RB.hips, RIGC.hips, shirt);
  if (top === 'hoodie') hang(PM.hood, RB['spine.003'], RIGC.chest, shirt);
  if (F && F.collar) hang(PM.collar, RB['spine.003'], RIGC.chest, shirt);
  // the head and what is on it
  let hyaw = 0;
  if (o.see && !lie && P.active) {
    const d = Math.hypot(P.x - x, P.y - z);
    if (d > 6 && d < 130) { const rel = wrapAng(Math.atan2(P.y - z, P.x - x) - a); if (Math.abs(rel) < 2.0) hyaw = clamp(rel, -1.0, 1.0) * clamp((130 - d) / 40, 0, 1); }
  }
  rigOut(_BM, RB.head, yo); m34mul(_Bt, _BM, RIGC.head); m34mul(_HB, _B, _Bt);
  const hp = (mesh, yaw, pt, rl, col, e) => { m34(_Lc, 0, 0, 0, yaw, pt, rl, 1); m34mul(_O, _HB, _Lc); instPushM(mesh, _O, col[0], col[1], col[2], e || 0); };
  if (!o.fp) {
    hp(PM.head, hyaw, -nod, 0, skin, o.headE);
    if (PM.face) hp(PM.face[PM.face[emo] ? emo : 'calm'], hyaw, -nod, 0, WHITE3);
    if (lie || tb % ex.blink < 0.12) hp(PM.lid, hyaw, -nod, 0, skin);
    if (o.helmet) hp(PM.helm, hyaw, -nod, 0, rgb01(o.helmet));
    else if (o.cap) { hp(PM.cap, hyaw, 0, 0, rgb01(o.capCol || '#1b2742')); hp(PM.hair, hyaw, -nod, 0, rgb01(look.hair)); }
    else if (look.hat) hp(PM.hat, hyaw, 0, 0, rgb01('#dcc68f'));
    else hp(F ? (F.hair === 'xl' ? PM.hairXL : PM.hair) : ex.long ? PM.hairL : PM.hair, hyaw, -nod, 0, rgb01(look.hair));
    if (F && F.shades && !o.helmet) hp(PM.shades, hyaw, -nod, 0, WHITE3);
  }
  if (o.eyes) hp(PM.eyes, hyaw, -nod, 0, [1, 0.12, 0.1], 2.2);
  }
  // in the right hand
  if (!lie) {
    if ((o.gun && PM.gun[o.gun]) || (o.blade && PM.blade[o.blade])) {
      rigOut(_BM, RB['hand.R'], yo);
      if (o.gun) { m34mul(_Bt, _BM, RIGC.gun[o.gun] || RIGC.gun.pistol); m34mul(_O, _B, _Bt); instPushM(PM.gun[o.gun], _O, 1, 1, 1, o.fp ? 0.05 : 0); if (o.fp) mtMuzzle(_O, o.gun); }
      else if (pole) vkPoleDraw(st, o, yo);
      else { m34mul(_Bt, _BM, RIGC.blade); m34mul(_O, _B, _Bt); instPushM(PM.blade[o.blade], _O, 1, 1, 1, 0); }
    }
  }
  if (lie) STARS.push([x + Math.cos(a) * 17 * s, z + Math.sin(a) * 17 * s]);
}

/* ---------- box people (khối vuông) ---------- */
// every piece is one box, built in the game frame at the first frame of Idle_Loop and hung on one bone
// (BK[name] = {m: instanced mesh, k: bone, A: attach}), so a whole arm or leg turns at the shoulder or hip
const BK = {}, BKH = 5.2;   // BKH: the head cube
const BK_FACE = ['calm', 'happy', 'sad', 'angry', 'scared', 'surprised', 'zombie'];
function blockyModels() {
  PM.bk = {};
  const n = LOWEND ? 120 : 320, inst = (g, k) => glInst(g, k || n);
  rigPose('Idle_Loop', 0);
  const P3 = b => { const o = rigOut(new Float32Array(12), RB[b]); return [o[3], o[7], o[11]]; };
  const hipJ = P3('thigh.L'), neck = P3('neck'), side = Math.sign(hipJ[2]) || -1;
  const TW = 2.3, TD = 1.3, AH = 1.1, LH = 1.15, yH = hipJ[1], yT = neck[1], cx = (P3('hips')[0] + neck[0]) / 2, legX = hipJ[0];
  const W = [1, 1, 1], piece = (name, k, build) => {
    const g = new Geo(); build(g); g.ic && (PM.bk[name] = inst(g));
    const B = rigOut(new Float32Array(12), RB[k]); BK[name] = { m: PM.bk[name], k: RB[k], A: m34inv(new Float32Array(12), B) };
  };
  // the body: shirt from just above the hips to the neck, a pants band over the hips, skirts on the hips
  piece('torso', 'spine.002', g => g.box(cx - TD, yH + 0.4, -TW, cx + TD, yT, TW, W, W, true));
  piece('hip', 'hips', g => g.box(cx - TD - 0.04, yH - 0.7, -TW - 0.04, cx + TD + 0.04, yH + 0.8, TW + 0.04, W, W, true));
  piece('skirt', 'hips', g => g.box(cx - TD - 0.35, yH - 2.6, -TW - 0.35, cx + TD + 0.35, yH + 0.8, TW + 0.35, W, W, true));
  piece('dress', 'hips', g => g.box(cx - TD - 0.55, yH - 3.4, -TW - 0.55, cx + TD + 0.55, yH + 0.8, TW + 0.55, W, W, true));
  // áo dài: the two long panels, open at the sides from the waist
  piece('aodai', 'hips', g => { for (const s of [-1, 1]) { const x = cx + s * (TD + 0.28); g.box(x - 0.12, 1.7, -TW - 0.1, x + 0.12, yH + 0.9, TW + 0.1, W, W, true); } g.box(cx - TD - 0.2, yH - 0.2, -TW - 0.15, cx + TD + 0.2, yH + 0.9, TW + 0.15, W, W, true); });
  // arms and legs: one box each, split into coloured bands (sleeve / skin, trousers / shin / shoe)
  const armL = yT - yH + 0.3, yMid = yH * 0.5, slv = yT - armL * 0.42;
  for (const sd of ['L', 'R']) {
    const zs = sd === 'L' ? side : -side, Z = (a, b) => [Math.min(a * zs, b * zs), Math.max(a * zs, b * zs)];
    const [az0, az1] = Z(TW, TW + 2 * AH), [lz0, lz1] = Z(0.02, 2 * LH);
    piece('sleeve' + sd, 'upper_arm.' + sd, g => g.box(cx - AH, slv, az0, cx + AH, yT, az1, W, W));
    piece('sleeveS' + sd, 'upper_arm.' + sd, g => g.box(cx - AH, yT - armL * 0.14, az0, cx + AH, yT, az1, W, W));   // bare arms: only the shoulder
    piece('arm' + sd, 'upper_arm.' + sd, g => g.box(cx - AH + 0.02, yT - armL, az0 + 0.02, cx + AH - 0.02, yT - 0.05, az1 - 0.02, W, W, true));
    piece('legT' + sd, 'thigh.' + sd, g => g.box(legX - LH, yMid, lz0, legX + LH, yH + 0.5, lz1, W, W));
    piece('legB' + sd, 'thigh.' + sd, g => g.box(legX - LH, 1.1, lz0, legX + LH, yMid, lz1, W, W));
    piece('shoe' + sd, 'thigh.' + sd, g => g.box(legX - LH - 0.05, 0, lz0 - 0.05, legX + LH + 0.5, 1.1, lz1 + 0.05, W, W, true));
  }
  // the head: a cube from the base of the neck, its face, hair and hats (head frame: y up from the neck, +x forward)
  RIGC.bhead = rigAttach(RB.head, [neck[0], neck[1], 0]);
  const H = BKH, h = H / 2, u = H / 8, F0 = h + 0.03, hd = (name, build, max) => { const g = new Geo(); build(g); PM.bk[name] = inst(g, max); };
  const fbox = (g, y0, y1, z0, z1, col, d) => g.box(F0, y0, z0, F0 + (d || 0.06), y1, z1, col, col);   // a flat piece on the face
  hd('head', g => g.box(-h, 0, -h, h, H, h, W, W, true));
  const WH = [0.96, 0.96, 0.96], PU = [0.1, 0.08, 0.08], BR = [0.22, 0.15, 0.1], MO = [0.5, 0.16, 0.16], DK = [0.05, 0.04, 0.04];
  const eyes = (g, big) => { for (const zs of [-1, 1]) { const zi = zs * 0.9 * u, zo = zs * (big ? 3.1 : 2.8) * u; fbox(g, 3.1 * u, (big ? 4.6 : 4.2) * u, Math.min(zi, zo), Math.max(zi, zo), WH); const pc = zs * 1.9 * u, pw = big ? 0.45 * u : 0.55 * u; fbox(g, 3.2 * u, (big ? 4.1 : 4.0) * u, pc - pw, pc + pw, PU, 0.1); } };
  const brows = (g, y, tilt) => { for (const zs of [-1, 1]) for (let i = 0; i < 2; i++) { const z0 = zs * (1 + i) * u, z1 = zs * (2 + i) * u, yy = y + (i ? -tilt : tilt) * u * 0.5; fbox(g, yy, yy + 0.4 * u, Math.min(z0, z1), Math.max(z0, z1), BR); } };
  const FACE = {
    calm: g => { eyes(g); brows(g, 4.8 * u, 0); fbox(g, 1.5 * u, 2 * u, -1.2 * u, 1.2 * u, MO); },
    happy: g => { eyes(g); brows(g, 5 * u, 0); fbox(g, 1.3 * u, 1.8 * u, -1.4 * u, 1.4 * u, MO); fbox(g, 1.8 * u, 2.4 * u, -2 * u, -1.4 * u, MO); fbox(g, 1.8 * u, 2.4 * u, 1.4 * u, 2 * u, MO); },
    sad: g => { eyes(g); brows(g, 4.9 * u, -0.6); fbox(g, 1.8 * u, 2.3 * u, -1.4 * u, 1.4 * u, MO); fbox(g, 1.2 * u, 1.8 * u, -2 * u, -1.4 * u, MO); fbox(g, 1.2 * u, 1.8 * u, 1.4 * u, 2 * u, MO); },
    angry: g => { eyes(g); brows(g, 4.6 * u, 0.8); fbox(g, 1.5 * u, 2 * u, -1.8 * u, 1.8 * u, MO); },
    scared: g => { eyes(g, true); brows(g, 5.2 * u, -0.5); fbox(g, 1.1 * u, 2.2 * u, -0.9 * u, 0.9 * u, DK); },
    surprised: g => { eyes(g, true); brows(g, 5.3 * u, 0); fbox(g, 1 * u, 2.2 * u, -0.6 * u, 0.6 * u, DK); },
    zombie: g => { for (const zs of [-1, 1]) fbox(g, 3 * u, 4.3 * u, Math.min(zs * u, zs * 2.9 * u), Math.max(zs * u, zs * 2.9 * u), DK); fbox(g, 1 * u, 1.6 * u, -2 * u, 2 * u, DK); fbox(g, 1.6 * u, 2.1 * u, -1.4 * u, -0.6 * u, DK); fbox(g, 1.6 * u, 2.1 * u, 0.4 * u, 1.2 * u, DK); },
  };
  PM.bk.face = {}; for (const k of BK_FACE) { const g = new Geo(); FACE[k](g); PM.bk.face[k] = inst(g, k === 'calm' ? n + 80 : n); }
  hd('lid', g => { for (const zs of [-1, 1]) fbox(g, 3 * u, 4.7 * u, Math.min(zs * 0.8 * u, zs * 3.2 * u), Math.max(zs * 0.8 * u, zs * 3.2 * u), W, 0.14); }, 160);
  hd('eyes', g => { for (const zs of [-1, 1]) fbox(g, 3.2 * u, 4 * u, Math.min(zs * 1.3 * u, zs * 2.5 * u), Math.max(zs * 1.3 * u, zs * 2.5 * u), W, 0.16); }, 160);
  hd('shades', g => { fbox(g, 2.9 * u, 4.4 * u, -3.3 * u, 3.3 * u, [0.05, 0.05, 0.07], 0.18); }, 120);
  const t = 0.42, hair = (g, back) => {
    g.box(-h - t, H, -h - t, h + t, H + t, h + t, W, W);                 // top
    g.box(-h - t, back, -h - t, -h, H, h + t, W, W);                     // back
    for (const zs of [-1, 1]) g.box(-h, H * 0.55, Math.min(zs * h, zs * (h + t)), h * 0.45, H, Math.max(zs * h, zs * (h + t)), W, W);   // sides
    g.box(h, H * 0.8, -h - t, h + t, H, h + t, W, W);                    // fringe
  };
  hd('hair', g => hair(g, H * 0.35)); hd('hairL', g => hair(g, -1.6)); hd('hairXL', g => hair(g, -4.2));
  hd('cap', g => { g.box(-h - 0.3, H - 0.4, -h - 0.3, h + 0.3, H + 0.6, h + 0.3, W, W); g.box(h, H - 0.3, -h + 0.4, h + 2, H - 0.05, h - 0.4, W, W, true); }, 80);
  hd('helm', g => { const q = 0.45; g.box(-h - q, H, -h - q, h + q, H + 0.8, h + q, W, W); g.box(-h - q, H * 0.2, -h - q, -h, H, h + q, W, W);
    for (const zs of [-1, 1]) g.box(-h, H * 0.25, Math.min(zs * h, zs * (h + q)), h + q, H, Math.max(zs * h, zs * (h + q)), W, W);
    g.box(h, H * 0.82, -h, h + q, H, h, W, W); }, 120);
  hd('hat', g => { const r = H * 0.95, y0 = H * 0.82, top = [0, H + 2.6, 0], N = 8;   // a conical hat, eight sides
    for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, p0 = [Math.cos(a0) * r, y0, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, y0, Math.sin(a1) * r];
      g.tri(p0, top, p1, W, [Math.cos(a0) + Math.cos(a1), 1, Math.sin(a0) + Math.sin(a1)]); g.tri(p0, p1, [0, y0, 0], W, [0, -1, 0]); } }, 60);
}
// one person as boxes (called from personRig once the bones are in place)
function personBlocky(look, F, ex, o, yo, lie, nod, emo, tb, x, z, a) {
  const skin = rgb01(look.skin), shirt = rgb01(look.shirt), pants = rgb01(look.pants), zom = !!o.zb;
  const lg = F && F.legs, top = F && F.top, bareLeg = lg === 'shorts' || lg === 'skirt' || lg === 'dress', bareArm = zom ? ((o.zv || 0) & 2) : top === 'tank' || top === 'crop' || top === 'dress';
  const jk = F && F.jacket ? rgb01(F.jacket) : null, body = jk || shirt, longS = jk || top === 'hoodie' || lg === 'aodai';
  const shoe = F && (F.heels || F.boots || F.shoe) ? rgb01(F.heels || F.boots || F.shoe) : ex.shoe;
  const shin = F && F.boots ? rgb01(F.boots) : bareLeg ? (F.sock ? rgb01(F.sock) : skin) : pants;
  const put = (name, c, e) => { const P = BK[name]; if (!P || !P.m) return; rigOut(_BM, P.k, yo); m34mul(_Bt, _BM, P.A); m34mul(_O, _B, _Bt); instPushM(P.m, _O, c[0], c[1], c[2], e || 0); };
  put('torso', top === 'crop' ? skin : body);
  if (lg === 'aodai') put('aodai', shirt);
  if (lg === 'dress') put('dress', shirt); else if (lg === 'skirt') put('skirt', pants); else put('hip', pants);
  for (const sd of ['L', 'R']) {
    put('arm' + sd, longS ? body : skin); put((bareArm ? 'sleeveS' : 'sleeve') + sd, body);
    put('legT' + sd, lg === 'shorts' ? pants : bareLeg ? skin : pants); put('legB' + sd, shin); put('shoe' + sd, shoe);
  }
  if (o.fp) return;
  // the head turns toward the player close by
  let hyaw = 0;
  if (o.see && !lie && P.active) {
    const d = Math.hypot(P.x - x, P.y - z);
    if (d > 6 && d < 130) { const rel = wrapAng(Math.atan2(P.y - z, P.x - x) - a); if (Math.abs(rel) < 2.0) hyaw = clamp(rel, -1.0, 1.0) * clamp((130 - d) / 40, 0, 1); }
  }
  rigOut(_BM, RB.head, yo); m34mul(_Bt, _BM, RIGC.bhead); m34mul(_HB, _B, _Bt);
  const K = PM.bk, hp = (mesh, pt, col, e) => { if (!mesh) return; m34(_Lc, 0, 0, 0, hyaw, pt, 0, 1); m34mul(_O, _HB, _Lc); instPushM(mesh, _O, col[0], col[1], col[2], e || 0); };
  hp(K.head, -nod, skin, o.headE);
  hp(K.face[zom ? 'zombie' : K.face[emo] ? emo : 'calm'], -nod, WHITE3);
  if (!zom && (lie || tb % ex.blink < 0.12)) hp(K.lid, -nod, skin);
  if (o.helmet || F && F.helm) hp(K.helm, -nod, rgb01(o.helmet || F.helm));
  else if (o.cap) { hp(K.cap, -nod, rgb01(o.capCol || '#1b2742')); hp(K.hair, -nod, rgb01(look.hair)); }
  else if (look.hat) hp(K.hat, -nod, rgb01('#dcc68f'));
  else hp(F ? (F.hair === 'xl' ? K.hairXL : K.hair) : ex.long ? K.hairL : K.hair, -nod, rgb01(look.hair));
  if (F && F.shades && !o.helmet) hp(K.shades, -nod, WHITE3);
  if (o.eyes) hp(K.eyes, -nod, [1, 0.12, 0.1], 2.2);
}
