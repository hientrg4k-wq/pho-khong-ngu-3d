// Builds src/3k-rig.js from the CC0 mannequin and animations of Quaternius's Universal Animation
// Library (assets/rig, glTF). Usage: node tools/make-rig.js
// The skinned mannequin is cut into rigid pieces, one per bone (fingers go with the hand; head and
// neck are left out: the game puts its own head, face and hair on the head bone). Each piece's
// vertices are stored in its bone's space. The chosen clips are sampled at FPS frames a second as
// local bone rotations (plus the hips' and root's position), so the game can blend clips and work
// out where every bone is each frame.
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'assets', 'rig');
const G = JSON.parse(fs.readFileSync(path.join(DIR, 'AnimationLibrary_Godot_Standard.gltf'), 'utf8'));
const BIN = fs.readFileSync(path.join(DIR, G.buffers[0].uri));
const FPS = 20;
// the clips the game uses (name in the pack → loop?)
const CLIPS = {
  Idle_Loop: 1, Idle_Talking_Loop: 1, Walk_Loop: 1, Jog_Fwd_Loop: 1, Sprint_Loop: 1, Death01: 0, Hit_Chest: 0,
  Pistol_Idle_Loop: 1, Pistol_Aim_Neutral: 1, Pistol_Shoot: 0, Punch_Jab: 0, Punch_Enter: 0, Sword_Idle: 1, Sword_Attack: 0,
  Driving_Loop: 1, Sitting_Idle_Loop: 1, Crouch_Idle_Loop: 1, Crouch_Fwd_Loop: 1, Jump_Loop: 1, Interact: 0, Dance_Loop: 1,
};
const LOCO = { Walk_Loop: 0.6, Jog_Fwd_Loop: 0.42, Sprint_Loop: 0.36, Crouch_Fwd_Loop: 0.6 };   // stance share of the cycle

// ---------- accessors ----------
const CT = { 5120: [Int8Array, 1], 5121: [Uint8Array, 1], 5122: [Int16Array, 2], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function acc(i) {
  const a = G.accessors[i], v = G.bufferViews[a.bufferView], [T, sz] = CT[a.componentType], n = NC[a.type];
  const off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || sz * n, out = new Float32Array(a.count * n);
  const dv = new DataView(BIN.buffer, BIN.byteOffset);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
    const o = off + k * stride + c * sz;
    let x = T === Float32Array ? dv.getFloat32(o, true) : T === Uint8Array ? dv.getUint8(o) : T === Uint16Array ? dv.getUint16(o, true) : T === Uint32Array ? dv.getUint32(o, true) : T === Int16Array ? dv.getInt16(o, true) : dv.getInt8(o);
    if (a.normalized) x = T === Uint8Array ? x / 255 : T === Uint16Array ? x / 65535 : T === Int16Array ? Math.max(x / 32767, -1) : Math.max(x / 127, -1);
    out[k * n + c] = x;
  }
  return out;
}

// ---------- small math (column-major 4x4 like glTF) ----------
const mul = (A, B) => { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += A[k * 4 + r] * B[c * 4 + k]; o[c * 4 + r] = s; } return o; };
function trs(t, q, s) {
  const [x, y, z, w] = q, [sx, sy, sz] = s || [1, 1, 1];
  return Float64Array.from([(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, t[0], t[1], t[2], 1]);
}
const xf = (M, p) => [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]];
const xn = (M, n) => { const v = [M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]], l = Math.hypot(...v) || 1; return v.map(c => c / l); };
function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const bb = d < 0 ? b.map(v => -v) : b; d = Math.abs(d);
  if (d > 0.9995) { const r = a.map((v, i) => v + (bb[i] - v) * t), l = Math.hypot(...r); return r.map(v => v / l); }
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return a.map((v, i) => v * wa + bb[i] * wb);
}

// ---------- the skeleton ----------
const N = G.nodes, skin = G.skins[0], JN = skin.joints, par = {};
N.forEach((n, i) => (n.children || []).forEach(c => { par[c] = i; }));
const name = i => N[i].name.replace(/^DEF-/, '');
const finger = nm => /^(f_|thumb)/.test(nm);
const KEEP = JN.filter(j => !finger(name(j)));                      // bones the game animates
const kidx = new Map(KEEP.map((j, k) => [j, k]));
const owner = j => { while (!kidx.has(j)) j = par[j]; return kidx.get(j); };   // a finger → its hand
const kpar = KEEP.map(j => (kidx.has(par[j]) ? kidx.get(par[j]) : -1));
// parents first
const order = []; const seen = new Set(); const visit = k => { if (seen.has(k)) return; if (kpar[k] >= 0) visit(kpar[k]); seen.add(k); order.push(k); }; KEEP.forEach((_, k) => visit(k));
const restT = KEEP.map(j => N[j].translation || [0, 0, 0]), restQ = KEEP.map(j => N[j].rotation || [0, 0, 0, 1]);
KEEP.forEach(j => { if (N[j].scale && N[j].scale.some(v => Math.abs(v - 1) > 1e-4)) console.warn('scale on', name(j)); });
const IB = acc(skin.inverseBindMatrices), ibOf = j => Float64Array.from(IB.subarray(JN.indexOf(j) * 16, JN.indexOf(j) * 16 + 16));
// global rest pose from the node tree (the Rig node above the root has no transform)
function globals(Q, T) {
  const Gm = [];
  for (const k of order) { const L = trs(T[k], Q[k]); Gm[k] = kpar[k] >= 0 ? mul(Gm[kpar[k]], L) : L; }
  return Gm;
}
const GR = globals(restQ, restT);
// check: the rest pose is the bind pose
let worst = 0; KEEP.forEach((j, k) => { const P = mul(GR[k], ibOf(j)); for (let i = 0; i < 16; i++) worst = Math.max(worst, Math.abs(P[i] - (i % 5 === 0 ? 1 : 0))); });
console.log('bones', KEEP.length, 'rest vs bind error', worst.toFixed(5));
const kNeck = KEEP.findIndex(j => name(j) === 'neck'), kHead = KEEP.findIndex(j => name(j) === 'head');
const neckY = GR[kNeck][13], SCALE = 15.6 / neckY;   // the game's neck base is 15.6 units up
console.log('neck height', neckY.toFixed(3), 'm → scale', SCALE.toFixed(3));

// ---------- the mesh, cut into one rigid piece per bone ----------
const segs = KEEP.map(() => ({ P: [], N: [], C: [], I: [], map: new Map() }));
const prim = G.meshes[0].primitives;
for (const pr of prim) {
  const P = acc(pr.attributes.POSITION), Nn = acc(pr.attributes.NORMAL), J = acc(pr.attributes.JOINTS_0), W = acc(pr.attributes.WEIGHTS_0), I = acc(pr.indices);
  const joints = G.materials[pr.material].name === 'M_Joints', shade = joints ? 0.62 : 1;
  const dom = v => { let b = 0; for (let c = 1; c < 4; c++) if (W[v * 4 + c] > W[v * 4 + b]) b = c; return owner(JN[J[v * 4 + b]]); };
  for (let t = 0; t < I.length; t += 3) {
    const vs = [I[t], I[t + 1], I[t + 2]], ds = vs.map(dom);
    if (ds.some(d => d === kHead || d === kNeck)) continue;
    const s = ds[0] === ds[1] || ds[0] === ds[2] ? ds[0] : ds[1] === ds[2] ? ds[1] : ds[0];
    const S = segs[s], ib = ibOf(KEEP[s]);
    for (const v of vs) {
      const key = v * 2 + (joints ? 1 : 0);
      if (!S.map.has(key)) {
        S.map.set(key, S.P.length / 3);
        const p = xf(ib, [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]), n = xn(ib, [Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2]]);
        S.P.push(...p.map(c => c * SCALE)); S.N.push(...n); S.C.push(shade);
      }
      S.I.push(S.map.get(key));
    }
  }
}
let nv = 0, ni = 0; segs.forEach(S => { nv += S.P.length / 3; ni += S.I.length; });
console.log('pieces', segs.filter(S => S.I.length).length, 'verts', nv, 'tris', ni / 3);

// ---------- the clips ----------
const anims = Object.fromEntries(G.animations.map(a => [a.name, a]));
function sampler(a, s) { const S = a.samplers[s]; return { t: acc(S.input), v: acc(S.output), lin: S.interpolation !== 'STEP', cub: S.interpolation === 'CUBICSPLINE' }; }
function sampleAt(sm, time, n) {
  const T = sm.t, w = sm.cub ? 3 : 1, get = i => Array.from(sm.v.subarray((i * w + (sm.cub ? 1 : 0)) * n, (i * w + (sm.cub ? 1 : 0)) * n + n));
  if (time <= T[0]) return get(0);
  if (time >= T[T.length - 1]) return get(T.length - 1);
  let i = 0; while (T[i + 1] < time) i++;
  const u = (time - T[i]) / (T[i + 1] - T[i]);
  if (!sm.lin) return get(i);
  const a = get(i), b = get(i + 1);
  return n === 4 ? slerp(a, b, u) : a.map((x, c) => x + (b[c] - x) * u);
}
const kHips = KEEP.findIndex(j => name(j) === 'hips'), kRoot = KEEP.findIndex(j => name(j) === 'root');
const MOVERS = [kRoot, kHips];
const clipOut = {}; const qAll = [], tAll = [];
for (const [cn, loop] of Object.entries(CLIPS)) {
  const a = anims[cn]; if (!a) { console.warn('no clip', cn); continue; }
  const ch = {}; a.channels.forEach(c => { const k = kidx.get(c.target.node); if (k === undefined) return; (ch[k] = ch[k] || {})[c.target.path] = sampler(a, c.sampler); });
  let dur = 0; a.samplers.forEach(s => { const t = acc(s.input); dur = Math.max(dur, t[t.length - 1]); });
  const frames = Math.max(2, Math.round(dur * FPS) + (loop ? 0 : 1));
  const q0 = qAll.length / 4, t0 = tAll.length / 3;
  let fmin = 1e9, fmax = -1e9; const kFoot = KEEP.findIndex(j => name(j) === 'foot.L');
  for (let f = 0; f < frames; f++) {
    const time = Math.min(dur, f / FPS), Q = [], T = [];
    KEEP.forEach((j, k) => { Q[k] = ch[k] && ch[k].rotation ? sampleAt(ch[k].rotation, time, 4) : restQ[k]; T[k] = ch[k] && ch[k].translation ? sampleAt(ch[k].translation, time, 3) : restT[k]; });
    for (const q of Q) qAll.push(...q.map(v => Math.round(v * 32767)));
    for (const k of MOVERS) tAll.push(...T[k].map(v => Math.round(v * 2000)));
    if (LOCO[cn]) { const Gm = globals(Q, T), fz = Gm[kFoot][14]; fmin = Math.min(fmin, fz); fmax = Math.max(fmax, fz); }
  }
  const o = { q: q0, t: t0, n: frames, dur: +dur.toFixed(4), loop };
  // how far one loop carries the body (in game units): the foot slides back over its stance
  if (LOCO[cn]) { const v = (fmax - fmin) / (LOCO[cn] * dur); o.dist = +(v * dur * SCALE).toFixed(2); o.speed = +(v * SCALE).toFixed(1); }
  clipOut[cn] = o;
}
console.log('frames', qAll.length / 4 / KEEP.length, Object.entries(clipOut).filter(([, o]) => o.dist).map(([k, o]) => k + ' ' + o.speed + '/s').join(', '));

// ---------- write ----------
const b64 = (T, arr) => Buffer.from(new T(arr).buffer).toString('base64');
const meshOut = segs.map(S => S.I.length ? { v: b64(Int16Array, S.P.map(c => Math.round(c * 1000))), n: b64(Int8Array, S.N.map(c => Math.round(c * 127))), c: b64(Uint8Array, S.C.map(c => Math.round(c * 255))), i: b64(Uint16Array, S.I) } : null);
const js = `/* =====================================================================
   3k-rig.js: the people's body and moves, made by tools/make-rig.js (do not edit by hand)
   Mannequin and animations: Universal Animation Library by Quaternius (quaternius.com), CC0.
   ===================================================================== */
const RIG = ${JSON.stringify({ fps: FPS, scale: +SCALE.toFixed(5), bones: KEEP.map(name), par: kpar, order, restQ: restQ.map(q => q.map(v => +v.toFixed(5))), restT: restT.map(t => t.map(v => +v.toFixed(5))), movers: MOVERS, clips: clipOut })};
RIG.mesh = ${JSON.stringify(meshOut)};
RIG.q = '${b64(Int16Array, qAll)}';
RIG.t = '${b64(Int16Array, tAll)}';
`;
fs.writeFileSync(path.join(__dirname, '..', 'src', '3k-rig.js'), js);
console.log('src/3k-rig.js', (js.length / 1024).toFixed(0), 'KB');
