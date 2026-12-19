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
function rigSolve() {
  const Q = RP.q;
  for (let i = 0; i < RK; i++) {
    const k = RIG.order[i], p = RIG.par[k], x = Q[k * 4], y = Q[k * 4 + 1], z = Q[k * 4 + 2], w = Q[k * 4 + 3];
    _L[0] = 1 - 2 * (y * y + z * z); _L[1] = 2 * (x * y - z * w); _L[2] = 2 * (x * z + y * w);
    _L[4] = 2 * (x * y + z * w); _L[5] = 1 - 2 * (x * x + z * z); _L[6] = 2 * (y * z - x * w);
    _L[8] = 2 * (x * z - y * w); _L[9] = 2 * (y * z + x * w); _L[10] = 1 - 2 * (x * x + y * y);
    const mi = k === RP.mv[0] ? 0 : k === RP.mv[1] ? 1 : -1;
    if (mi >= 0) { _L[3] = RP.t[mi * 3]; _L[7] = RP.t[mi * 3 + 1]; _L[11] = RP.t[mi * 3 + 2]; }
    else { const T = RIG.restT[k]; _L[3] = T[0]; _L[7] = T[1]; _L[11] = T[2]; }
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
}, RIG_HEAD = 1.08;
function rigModels() {
  RQ = b64Arr(RIG.q, Int16Array); RTR = b64Arr(RIG.t, Int16Array);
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
  RIGC.palmR = palm[RB['hand.R']];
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
  const H = rigOut(new Float32Array(12), kH), pR = m34pt(H, RIGC.palmR), GRIP = { pistol: [1, -1.9], smg: [2.8, -2.5], shotgun: [0.5, -0.4], rifle: [2.9, -2.8] };
  RIGC.gun = {}; for (const g in GRIP) RIGC.gun[g] = rigAttach(kH, [pR[0] - GRIP[g][0] * GUN_S, pR[1] - GRIP[g][1] * GUN_S, pR[2]], GUN_S);
  // blades (meshes made for the arm frame: grip at y -7.3, blade forward) with the arm hanging
  rigPose('Idle_Loop', 0);
  const H2 = rigOut(new Float32Array(12), kH), pI = m34pt(H2, RIGC.palmR);
  RIGC.blade = rigAttach(kH, [pI[0], pI[1] + 7.3, pI[2]]);
  // moments in clips: the strike of a sword swing and of a jab, the fall of Death01, foot fronts
  const handZ = (c, t) => { rigPose(c, t); return RG[kH][11]; }, fistZ = (c, t) => { rigPose(c, t); return Math.max(RG[kH][11], RG[RB['hand.L']][11]); };
  const peak = (c, f) => { const C = RIG.clips[c]; let best = 0, bv = -1e9; for (let i = 0; i < C.n; i++) { const v = f(i / RIG.fps); if (v > bv) { bv = v; best = i / RIG.fps; } } return best; };
  RIGC.jab = peak('Punch_Jab', t => fistZ('Punch_Jab', t));
  RIGC.strike = peak('Sword_Attack', t => handZ('Sword_Attack', t + 0.05) - handZ('Sword_Attack', t));
  const D = RIG.clips.Death01; RIGC.fallT = D.dur;
  for (let i = 0; i < D.n; i++) { rigPose('Death01', i / RIG.fps); if (RG[kHips][7] < 0.3) { RIGC.fallT = i / RIG.fps; break; } }
  RIGC.u0 = {};
  for (const c of ['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Fwd_Loop']) { const C = RIG.clips[c]; RIGC.u0[c] = peak(c, t => { rigPose(c, t); return RG[RB['foot.L']][11] - RG[RB['foot.R']][11]; }) / C.dur; }
}

/* ---------- a person ---------- */
const _rst = new WeakMap(), _HB = new Float32Array(12), _BM = new Float32Array(12), _Bt = new Float32Array(12), _SEGC = [];
const smooth01 = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rigState(look, phase, moving) {
  let s = _rst.get(look);
  if (!s) { s = { ph: phase, t: G.t, v: moving ? 34 : 0, m: moving ? 1 : 0, u: 0 }; _rst.set(look, s); }
  const dt = G.t - s.t;
  if (dt > 0) {
    const dph = phase - s.ph;
    if (dt < 0.6 && dph >= 0 && dph < 8) {
      const vv = moving ? dph / dt / 0.17 : 0;
      s.v += (vv - s.v) * Math.min(1, dt * 6);
      const j = smooth01(s.v, 45, 75), sp = smooth01(s.v, 110, 135);
      s.u += dph / TAU * ((1 - j) + j * (1 - sp) * 0.7 + j * sp * 0.5);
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
  const j = smooth01(s.v, 45, 75), sp = smooth01(s.v, 110, 135);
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
  if (typeof SFP === 'undefined') return;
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
  if (!SF_ON || !SFM.length) return look;
  const cops = SFP.map((md, m) => md.cat === 'cop' ? m : -1).filter(m => m >= 0);
  if (cop && cops.length && Math.random() < 0.35) { look.sf = pick(cops); return look; }
  const L = SFP.map((md, m) => md.cat === 'civ' && md.sc && md.pc && !SF_NODRESS.includes(md.name) ? m : -1).filter(m => m >= 0);
  if (L.length) { look.sf = pick(L); look.sfRe = true; }
  return look;
}
// give a passer-by's look a Sketchfab model (civ, now and then a kid)
function sfPick(look) {
  if (!SF_ON || !SFM.length || Math.random() > SF_PED) return look;
  const L = [];
  SFP.forEach((md, m) => { if (md.cat === 'civ' || (md.cat === 'kid' && Math.random() < 0.4)) L.push(m); });
  if (L.length) look.sf = pick(L);
  return look;
}
function personRig(look, x, z, a, pose, phase, moving, o) {
  const F = look.fit ? FITS[look.fit] : null, ex = lookExtra(look), C = RIG.clips;
  const sfi = o.sfz !== undefined ? o.sfz : look.sf, sm = sfi !== undefined && SF_ON ? SFM[sfi] : null, kid = sm && SFP[sfi].cat === 'kid';
  const s = (o.scale || (F && F.fem ? 0.94 : 1)) * (o.vary ? ex.tall : 1) * (kid ? 0.7 : 1), skin = rgb01(look.skin), shirt = rgb01(look.shirt), pants = rgb01(look.pants);
  const lie = pose === 'down', sit = pose === 'ride' || pose === 'pass';
  const act = lie ? null : o.act, emo = o.emo || 'calm', tm = o.tm || 0, tb = G.t + ex.bo;
  let y = (o.y || 0) + (F && F.lift && !sit ? F.lift * s : 0), pitch = 0, roll = o.roll || 0;
  if (o.lean && !lie) { pitch -= o.lean[0]; roll += o.lean[1]; }
  m34(_B, x, y, z, a, pitch, roll, s);
  const st = rigState(look, phase, moving && !lie && !sit);
  for (let k = 0; k < RK; k++) TWN[k] = 0;
  // the legs' clip (whole body)
  if (lie) rigMix([C.Death01, o.fall === undefined || o.fall >= 1 ? C.Death01.dur : o.fall * RIGC.fallT, 1]);
  else if (pose === 'ride') rigMix([C.Driving_Loop, tb, 1]);
  else if (pose === 'pass') rigMix([C.Sitting_Idle_Loop, tb, 1]);
  else if (o.air) rigMix([C.Jump_Loop, tb, 1]);
  else rigMix(locoList(st, act === 'talk' ? 'Idle_Talking_Loop' : 'Idle_Loop', tb, o.crouch || act === 'cower'));
  // what the hands hold (upper body)
  const gup = o.gun ? (o.up === undefined ? 1 : o.up) : 1, pole = POLE(o.blade);
  if (!lie) {
    if (o.gun) rigMix([C.Pistol_Idle_Loop, tb, 1 - gup, C.Pistol_Aim_Neutral, 0, gup], UPPER);
    else if (pole) rigMix([C.Pistol_Aim_Neutral, 0, 1], UPPER);
    else if (o.blade) { const sw = clamp(o.swing || 0, 0, 1); rigMix(sw > 0 ? [C.Sword_Attack, clamp(RIGC.strike + (0.55 - sw) * 0.7, 0, C.Sword_Attack.dur), 1] : [C.Sword_Idle, tb, 1], UPPER); }
    else if (o.punch) { if (!st.pOn) st.pS = G.t; rigMix([C.Punch_Jab, clamp(RIGC.jab - 0.2 + (G.t - st.pS) * 1.6, 0, RIGC.jab + 0.15), 1], UPPER); }
    st.pOn = !!o.punch;
  }
  // gestures: turns of the arms on top of the clip
  let nod = 0;
  const X = (b, an) => tw(b, 1, 0, 0, an), Zr = (b, an) => tw(b, 0, 0, 1, an);
  if (act === 'cower' || act === 'cover') { X('upper_arm.L', -2.3); X('upper_arm.R', -2.3); X('forearm.L', -1.4); X('forearm.R', -1.4); nod = act === 'cower' ? 0.45 : 0.15; }
  else if (act === 'hands') { Zr('upper_arm.L', 2.55 + Math.sin(tm * 3) * 0.05); Zr('upper_arm.R', -2.55 - Math.sin(tm * 3) * 0.05); nod = -0.05; }
  else if (act === 'fist') { X('upper_arm.R', -2.4 - Math.sin(tm * 10) * 0.3); X('forearm.R', -0.9); nod = -0.12; }
  else if (act === 'phone') { X('upper_arm.R', -0.35); Zr('upper_arm.R', -0.5); X('forearm.R', -2.5); nod = 0.05; }
  else if (act === 'text') { X('upper_arm.L', -0.3); X('upper_arm.R', -0.3); X('forearm.L', -1.3); X('forearm.R', -1.3); nod = 0.4; }
  else if (act === 'talk') nod = Math.sin(tm * 1.7) * 0.08;
  else if (!lie && !sit) { if (emo === 'sad') nod = 0.3; else if (emo === 'happy') nod = -0.08; }
  if (o.sfz !== undefined && !lie) { const sw = Math.sin(tb * 1.3) * 0.12; X('upper_arm.L', -1.35 + sw); X('upper_arm.R', -1.5 - sw); X('forearm.L', -0.25); X('forearm.R', -0.15); nod = 0.2; }   // a zombie reaching out
  if ((o.wave || act === 'wave') && !o.gun) { Zr('upper_arm.R', -2.6 - Math.sin((o.tm || phase) * 6) * 0.25); Zr('forearm.R', -0.3); }
  rigSolve();
  // seated: the hips where the seats expect them (8.6 up)
  const yo = sit ? 8.6 - RG[RB.hips][7] * RIG.scale : 0;
  if (sm) {
    const md = SFP[sfi], shC = look.sfRe ? shirt : md.sc, paC = look.sfRe ? pants : md.pc;
    for (const k in sm) {
      const q = sm[k]; rigOut(_BM, k, yo); m34mul(_O, _B, _BM);
      if (q.b) instPushM(q.b, _O, 1, 1, 1, 0);
      if (q.s) instPushM(q.s, _O, shC[0], shC[1], shC[2], 0);
      if (q.p) instPushM(q.p, _O, paC[0], paC[1], paC[2], 0);
    }
  }
  else {
  // colours of the pieces (the outfit)
  const lg = F && F.legs, top = F && F.top, bareLeg = lg === 'shorts' || lg === 'skirt' || lg === 'dress', bareArm = top === 'tank' || top === 'crop' || top === 'dress';
  const jk = F && F.jacket ? rgb01(F.jacket) : null, body = jk || shirt, longS = jk || top === 'hoodie';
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
      if (o.gun) { m34mul(_Bt, _BM, RIGC.gun[o.gun] || RIGC.gun.pistol); m34mul(_O, _B, _Bt); instPushM(PM.gun[o.gun], _O, GUNCOL[0], GUNCOL[1], GUNCOL[2], 0); }
      else if (pole) {
        const p = m34pt(_BM, RIGC.palmR), th = o.swing > 0 ? Math.sin(Math.min(1, o.swing) * Math.PI) : 0;
        partAt(PM.blade[o.blade], p[0] + th * 10 - 2, p[1], p[2], 0, 0, 0, WHITE3);
      }
      else { m34mul(_Bt, _BM, RIGC.blade); m34mul(_O, _B, _Bt); instPushM(PM.blade[o.blade], _O, 1, 1, 1, 0); }
    }
  }
  if (lie) STARS.push([x + Math.cos(a) * 17 * s, z + Math.sin(a) * 17 * s]);
}
