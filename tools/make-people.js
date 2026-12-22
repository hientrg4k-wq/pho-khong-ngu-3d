#!/usr/bin/env node
/* Makes src/3o-people.js: the realistic people of the game (skinned meshes + one photo atlas), from rigged 3D scans.
   Run:  NODE_PATH=<dir with node_modules: sharp, meshoptimizer> node tools/make-people.js <dir with the .glb files>

   Source: free sample people by Renderpeople on Sketchfab, CC BY 4.0 (credited in the THÔNG TIN screen):
     nathan (143a2b1e…), sophia (dc448c3b…), manuel (e65e0fef…), eric (a46bc9f6…), carla (acf520f4…),
     claudia (c659bd0a…), mei (07f308b8…), dennis (e211ffd5…). Changes made: fewer triangles, smaller pictures,
     marks on shoes and jeans painted over, clothes masks for dyeing; the heads of the two unrigged scans
     (mei, dennis) sit on the bodies of claudia and eric so they can move.

   Vertices stay in the scan's own bind pose (cm); for every bone of the game's skeleton (3k-rig.js) the file holds the
   matrix that takes them to that bone's frame in game units, so the game blends once (3w-people.js). */
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const ROOT = path.join(__dirname, '..'), DIR = process.argv[2];
const RIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/3k-rig.js'), 'utf8').match(/const RIG = (\{.*?\});\n/)[1]);
const B = RIG.bones, NB = B.length, RB = {}; B.forEach((b, i) => { RB[b] = i; });
const EXTRA = ['f1.L', 'f2.L', 'th.L', 'f1.R', 'f2.R', 'th.R']; EXTRA.forEach((b, i) => { RB[b] = NB + i; });   // fingers: turned in the hand's frame

/* ---------- small vector maths (matrices row-major 3x4) ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mulS = (a, s) => a.map(v => v * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(...a), norm = a => mulS(a, 1 / (len(a) || 1)), avg = L => mulS(L.reduce(add, [0, 0, 0]), 1 / L.length);
const m3 = (r0, r1, r2) => [...r0, ...r1, ...r2], m3v = (M, v) => [dot(M.slice(0, 3), v), dot(M.slice(3, 6), v), dot(M.slice(6, 9), v)];
const m3m = (A, C) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * C[c] + A[r * 3 + 1] * C[3 + c] + A[r * 3 + 2] * C[6 + c]); return o; };
const m3t = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]], I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const quatM = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
const axisM = (a, t) => { const [x, y, z] = a, c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [k * x * x + c, k * x * y - s * z, k * x * z + s * y, k * x * y + s * z, k * y * y + c, k * y * z - s * x, k * x * z - s * y, k * y * z + s * x, k * z * z + c]; };
const turn = (a, b) => { const c = cross(a, b), l = len(c), d = dot(a, b); return l < 1e-6 ? I3 : axisM(mulS(c, 1 / l), Math.atan2(l, d)); };   // smallest turn a -> b

/* ---------- the game's skeleton at rest ---------- */
const TR = [], TP = [];
for (const k of RIG.order) { const p = RIG.par[k], R = quatM(RIG.restQ[k]), t = RIG.restT[k]; if (p < 0) { TR[k] = R; TP[k] = t; } else { TR[k] = m3m(TR[p], R); TP[k] = add(TP[p], m3v(TR[p], t)); } }
const T0 = b => TP[RB[b]];
// the game's skeleton with this person's own bone lengths (directions stay, so the clips fit): rest offsets, places, hip height
function skeleton(J, g) {
  const L = {}, d = (a, b) => len(sub(J[a], J[b])) * g; L['spine.002'] = d('spine_01', 'spine_02'); L['spine.003'] = d('spine_02', 'spine_03'); L.neck = d('spine_03', 'neck'); L.head = d('neck', 'head');
  for (const [s, S] of [['l', 'L'], ['r', 'R']]) { L['upper_arm.' + S] = d('shoulder_' + s, 'upperarm_' + s); L['forearm.' + S] = d('upperarm_' + s, 'lowerarm_' + s); L['hand.' + S] = d('lowerarm_' + s, 'hand_' + s); L['shin.' + S] = d('upperleg_' + s, 'lowerleg_' + s); L['foot.' + S] = d('lowerleg_' + s, 'foot_' + s); }
  const rt = RIG.restT.map((t, k) => { const l = L[B[k]]; return l ? mulS(t, l / len(t)) : t.slice(); });
  // hips: as wide as the scan's
  for (const [s, S] of [['l', 'L'], ['r', 'R']]) rt[RB['thigh.' + S]][0] = J['upperleg_' + s][0] * g;
  const leg = b => len(b[RB['shin.L']]) + len(b[RB['foot.L']]), foot = J.foot_l[1] * g, foot0 = TP[RB['foot.L']][1], hk = (leg(rt) + foot) / (leg(RIG.restT) + foot0);
  const p = [], h = RIG.restT[RB.hips]; rt[RB.hips] = [h[0], h[1], h[2] * hk];
  for (const k of RIG.order) { const q = RIG.par[k]; p[k] = q < 0 ? rt[k] : add(p[q], m3v(TR[q], rt[k])); }
  return { rt, TP: p, T: b => p[RB[b]], hk };
}

/* ---------- reading a scan ---------- */
function load(name) {
  const b = fs.readFileSync(path.join(DIR, name + '.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n).toString()), bin = b.slice(28 + n);
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type], S = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], st = v.byteStride || N * S, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float64Array(a.count * N);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < N; c++) { const q = o + i * st + c * S; out[i * N + c] = a.componentType === 5126 ? bin.readFloatLE(q) : a.componentType === 5125 ? bin.readUInt32LE(q) : a.componentType === 5123 ? bin.readUInt16LE(q) : bin[q]; } return out; };
  const p = j.meshes[0].primitives[0], at = p.attributes, m = { name, P: acc(at.POSITION), N: acc(at.NORMAL), U: acc(at.TEXCOORD_0), I: Uint32Array.from(acc(p.indices)) };
  const im = j.images[j.textures[j.materials[0].pbrMetallicRoughness.baseColorTexture.index].source], bv = j.bufferViews[im.bufferView]; m.img = bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
  if (j.skins) {
    const s = j.skins[0], ib = acc(s.inverseBindMatrices), J = {}, map = s.joints.map(() => -1), par = {};
    j.nodes.forEach((q, i) => (q.children || []).forEach(c => { par[c] = i; }));
    const nm = i => (j.nodes[i].name || '').replace(/^rp_[a-z]+_animated_\d+_[a-z]+_/, '').replace(/_0\d+$/, '');
    s.joints.forEach((q, k) => { const M = ib.slice(k * 16, k * 16 + 16), R = [M[0], M[4], M[8], M[1], M[5], M[9], M[2], M[6], M[10]], t = [M[12], M[13], M[14]], sc = len(R.slice(0, 3)) ** 2; J[nm(q)] = mulS(m3v(m3t(R), t), -1 / sc); });
    const TB = { hip: 'hips', root: 'hips', _rootJoint: 'hips', spine_01: 'spine.001', spine_02: 'spine.002', spine_03: 'spine.003', neck: 'neck', head: 'head' };
    for (const [s2, S2] of [['l', 'L'], ['r', 'R']]) Object.assign(TB, { ['shoulder_' + s2]: 'shoulder.' + S2, ['upperarm_' + s2]: 'upper_arm.' + S2, ['lowerarm_' + s2]: 'forearm.' + S2, ['hand_' + s2]: 'hand.' + S2, ['upperleg_' + s2]: 'thigh.' + S2, ['lowerleg_' + s2]: 'shin.' + S2, ['foot_' + s2]: 'foot.' + S2, ['ball_' + s2]: 'toe.' + S2, ['thumb_02_' + s2]: 'th.' + S2, ...Object.fromEntries(['index', 'middle', 'ring', 'pinky'].flatMap(f => [[f + '_01_' + s2, 'f1.' + S2], [f + '_02_' + s2, 'f2.' + S2]])) });
    const bone = q => { for (let i = q; i !== undefined; i = par[i]) { const t = TB[nm(i)]; if (t) return RB[t]; } return RB.hips; };
    s.joints.forEach((q, k) => { map[k] = bone(q); });
    m.J = J; const JJ = acc(at.JOINTS_0), W = acc(at.WEIGHTS_0), nv = W.length / 4; m.W = [];
    for (let i = 0; i < nv; i++) { const o = new Map(); for (let c = 0; c < 4; c++) { const w = W[i * 4 + c]; if (w > 0) o.set(map[JJ[i * 4 + c]], (o.get(map[JJ[i * 4 + c]]) || 0) + w); } m.W.push([...o.entries()].sort((a, b) => b[1] - a[1])); }
  }
  return m;
}

/* ---------- from the scan's bind pose to each bone's frame ---------- */
function bones(J) {
  const g = T0('head')[1] / J.head[1]; const own = skeleton(J, g), T = own.T, TP = own.TP, out = [], mid = (s, k) => avg(['index', 'middle', 'ring', 'pinky'].map(f => J[`${f}_0${k}_${s}`]));
  const row = (b, src, dst, R, along, dir) => {   // v -> dst + R (v - src), scaled g, and `along` along dir (source)
    const k = RB[b], iR = m3t(TR[k]); let A = R.map(v => v * g);
    if (dir) { const e = along / g - 1; const D = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) D.push((r === c ? 1 : 0) + e * dir[r] * dir[c]); A = m3m(A, D); }
    const M = m3m(iR, A), t = m3v(iR, sub(sub(dst, m3v(A, src)), TP[k])), S = RIG.scale;
    out[k] = [M[0], M[1], M[2], t[0], M[3], M[4], M[5], t[1], M[6], M[7], M[8], t[2]].map(v => +(v * S).toFixed(5));
  };
  const span = (b, sa, sb, ta, tb) => { const s = sub(sb, sa), t = sub(tb, ta), ds = norm(s); row(b, sa, ta, turn(ds, norm(t)), len(t) / len(s), ds); };
  row('hips', J.hip, T('hips'), I3); row('root', J.hip, T('hips'), I3);
  span('spine.001', J.spine_01, J.spine_02, T('spine.001'), T('spine.002')); span('spine.002', J.spine_02, J.spine_03, T('spine.002'), T('spine.003'));
  span('spine.003', J.spine_03, J.neck, T('spine.003'), T('neck')); span('neck', J.neck, J.head, T('neck'), T('head')); row('head', J.head, T('head'), I3);
  for (const [s, S] of [['l', 'L'], ['r', 'R']]) {
    const q = n => J[n + '_' + s], t = n => T(n + '.' + S);
    span('shoulder.' + S, q('shoulder'), q('upperarm'), t('shoulder'), t('upper_arm')); span('upper_arm.' + S, q('upperarm'), q('lowerarm'), t('upper_arm'), t('forearm'));
    // hand: a whole frame (forward to the knuckles, little finger to first finger), so palms face the way the clips expect
    const fT = norm(sub(t('hand'), t('forearm'))), fS = norm(sub(mid(s, 1), q('hand'))), across = f => { const a = sub(J['index_01_' + s], J['pinky_01_' + s]); return norm(sub(a, mulS(f, dot(a, f)))); };
    const sS = across(fS), sT = norm(sub([0, 0, 1], mulS(fT, fT[2]))), RH = m3m(m3t(m3(fT, sT, cross(fT, sT))), m3(fS, sS, cross(fS, sS)));
    row('hand.' + S, q('hand'), t('hand'), RH);
    // the forearm takes half of the hand's twist
    const dF = norm(sub(q('hand'), q('lowerarm'))), R0 = turn(dF, fT), a = norm(sub(m3v(R0, sS), mulS(fT, dot(m3v(R0, sS), fT)))), tw = Math.atan2(dot(cross(a, sT), fT), dot(a, sT));
    row('forearm.' + S, q('lowerarm'), t('forearm'), m3m(axisM(fT, tw * 0.5), R0), len(sub(t('hand'), t('forearm'))) / len(sub(q('hand'), q('lowerarm'))), dF);
    span('thigh.' + S, q('upperleg'), q('lowerleg'), t('thigh'), t('shin')); span('shin.' + S, q('lowerleg'), q('foot'), t('shin'), t('foot'));
    row('foot.' + S, q('foot'), t('foot'), I3); row('toe.' + S, q('ball'), add(t('foot'), mulS(sub(q('ball'), q('foot')), g)), I3);
  }
  const fin = {}; for (const [s, S] of [['l', 'L'], ['r', 'R']]) { const ax = norm(sub(J['index_01_' + s], J['pinky_01_' + s])); fin[S] = [ax, mid(s, 1), mid(s, 2), J['thumb_02_' + s], J['hand_' + s]].map(v => v.map(x => +x.toFixed(3))); }
  // the ankles of the scans differ (heels!): how far the soles are from the ground once in place
  return { A: out, fin, g, rt: own.rt.map(t => t.map(v => +v.toFixed(5))), hk: +own.hk.toFixed(4) };
}

/* ---------- pictures ---------- */
const TS = 1024;
const isSkin = (r, g, b) => r > 75 && r > g * 1.12 && g > b * 1.02 && r - b > 32 && g / r > 0.42;
async function picture(m) { const { data, info } = await sharp(m.img).removeAlpha().resize(TS, TS).raw().toBuffer({ resolveWithObject: true }); m.px = data; m.pw = info.width; }
const texel = (m, u, v) => { const x = Math.min(TS - 1, Math.max(0, u * TS | 0)), y = Math.min(TS - 1, Math.max(0, v * TS | 0)), o = (y * TS + x) * 3; return [m.px[o], m.px[o + 1], m.px[o + 2]]; };
function raster(m, fn, pad) {   // fn(o, tri) for every texel of every triangle
  const { I, U } = m;
  for (let t = 0; t < I.length; t += 3) {
    const p = [0, 1, 2].map(c => [U[I[t + c] * 2] * TS, U[I[t + c] * 2 + 1] * TS]), x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]) - pad)), x1 = Math.min(TS - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0]) + pad)), y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]) - pad)), y1 = Math.min(TS - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1]) + pad));
    const a = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]), s = Math.sign(a) || 1, e = (i, j, x, y) => ((p[j][0] - p[i][0]) * (y - p[i][1]) - (p[j][1] - p[i][1]) * (x - p[i][0])) * s / (Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) || 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (e(0, 1, x + 0.5, y + 0.5) > -pad && e(1, 2, x + 0.5, y + 0.5) > -pad && e(2, 0, x + 0.5, y + 0.5) > -pad) fn(y * TS + x, t);
  }
}
const SHIRT = new Set(['spine.001', 'spine.002', 'spine.003', 'shoulder.L', 'shoulder.R', 'upper_arm.L', 'upper_arm.R', 'forearm.L', 'forearm.R', 'neck'].map(b => RB[b])), PANTS = new Set(['thigh.L', 'thigh.R', 'shin.L', 'shin.R'].map(b => RB[b])), FEET = new Set(['foot.L', 'foot.R', 'toe.L', 'toe.R'].map(b => RB[b]));
function masks(m, opt) {
  // lab: 1 torso and arms, 2 legs, 3 feet, 4 the belt zone (either)
  const lab = new Uint8Array(TS * TS), px = m.px;
  const kind = t => { const k = m.W[m.I[t]][0][0]; return FEET.has(k) ? 3 : PANTS.has(k) ? 2 : k === RB.hips ? (opt.hang ? 4 : m.P[m.I[t] * 3 + 1] > m.J.hip[1] + (opt.waist || 0) ? 1 : 2) : SHIRT.has(k) ? 1 : 0; };
  const K = new Map(); raster(m, (o, t) => { let k = K.get(t); if (k === undefined) K.set(t, k = kind(t)); if (k && (!lab[o] || k < 3)) lab[o] = k; }, 2);
  if (opt.fix) opt.fix(px, lab);
  // the usual colour of the shirt and of the trousers; every texel goes to the nearer one, or to none (hair, vest, belt)
  const C = [0, 1, 2].map(() => [0, 0, 0, 0]), at = o => [px[o * 3], px[o * 3 + 1], px[o * 3 + 2]];
  for (let o = 0; o < TS * TS; o++) { const k = lab[o]; if (k !== 1 && k !== 2) continue; const c = at(o); if (isSkin(...c) || (k === 1 && opt.shirt && !opt.shirt(...c))) continue; for (let i = 0; i < 3; i++) C[k][i] += c[i]; C[k][3]++; }
  const mc = C.map(c => c.slice(0, 3).map(v => v / (c[3] || 1))), sum = [0, 0, 0], cnt = [0, 0, 0], on = new Uint8Array(TS * TS), lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  for (let o = 0; o < TS * TS; o++) {
    const k = lab[o]; if (!k || k === 3) continue; const c = at(o); if (isSkin(...c)) continue;
    const ds = len(sub(c, mc[1])), dp = k === 1 ? 1e9 : len(sub(c, mc[2])), w = k === 2 ? (opt.hang && ds < dp * 0.5 ? 1 : 2) : ds < dp ? 1 : 2; if (Math.min(ds, dp) > (opt.near || 120) && !(k === 2 && w === 2)) continue;
    on[o] = w; sum[w] += lum(c); cnt[w]++;
  }
  // grow the masks a little over the seams, so no light edge is left
  for (let it = 0; it < 6; it++) { const c = Uint8Array.from(on); for (let y = 1; y < TS - 1; y++) for (let x = 1; x < TS - 1; x++) { const o = y * TS + x; if (c[o] || (lab[o] && it > 1) || (lab[o] === 0 && isSkin(...at(o)))) continue; const w = c[o - 1] || c[o + 1] || c[o - TS] || c[o + TS]; if (w) on[o] = w; } }
  const mean = sum.map((v, i) => v / (cnt[i] || 1)), out = Buffer.alloc(TS * TS * 3);
  for (let o = 0; o < TS * TS; o++) { const k = on[o], L = lum(at(o)), mm = mean[k || (lab[o] === 1 ? 1 : 2)] || 128, kf = Math.min(1, mm / 90); if (k) out[o * 3 + k - 1] = 255; out[o * 3 + 2] = Math.max(20, Math.min(255, 128 * (1 + (L / mm - 1) * (0.35 + 0.65 * kf)))); }
  m.mask = out; m.mean = mean;
}

/* ---------- a head from an unrigged scan ---------- */
const dropTris = (m, bad) => { const I = []; for (let t = 0; t < m.I.length; t += 3) if (!bad(t)) I.push(m.I[t], m.I[t + 1], m.I[t + 2]); m.I = Uint32Array.from(I); };
const triMid = (m, t) => avg([0, 1, 2].map(c => [...m.P.slice(m.I[t + c] * 3, m.I[t + c] * 3 + 3)])), triCol = (m, t) => { let u = 0, v = 0; for (let c = 0; c < 3; c++) { u += m.U[m.I[t + c] * 2] / 3; v += m.U[m.I[t + c] * 2 + 1] / 3; } return texel(m, u, v); };
function axes(m, f) { for (let i = 0; i < m.P.length; i += 3) { const p = f(m.P[i], m.P[i + 1], m.P[i + 2]), n = f(m.N[i], m.N[i + 1], m.N[i + 2]); m.P.set(p, i); m.N.set(n, i); } }
function move(m, R, s, c, t) { for (let i = 0; i < m.P.length; i += 3) { m.P.set(add(mulS(m3v(R, sub([...m.P.slice(i, i + 3)], c)), s), t), i); m.N.set(m3v(R, [...m.N.slice(i, i + 3)]), i); } }
// iterative closest points: turns head `a` (points) onto head `b`; returns R, s, t about the centre c
function fitHead(a, b, yaw, pitch) {
  let R = m3m(axisM([1, 0, 0], pitch), axisM([0, 1, 0], yaw)); const c = avg(a), cb = avg(b); let t = cb, s = 1;
  for (let it = 0; it < 60; it++) {
    const pa = a.map(p => add(mulS(m3v(R, sub(p, c)), s), t)), pr = [];
    pa.forEach((p, i) => { let bd = 1e9, bj = 0; for (let j = 0; j < b.length; j++) { const d = (p[0] - b[j][0]) ** 2 + (p[1] - b[j][1]) ** 2 + (p[2] - b[j][2]) ** 2; if (d < bd) { bd = d; bj = j; } } pr.push([i, bj, bd]); });
    pr.sort((x, y) => x[2] - y[2]); const K = pr.slice(0, pr.length * 0.7 | 0), ma = avg(K.map(k => pa[k[0]])), mb = avg(K.map(k => b[k[1]]));
    // small turn that best lines up the pairs
    let tq = [0, 0, 0], q = 0, sa = 0, sb = 0; for (const [i, j] of K) { const u = sub(pa[i], ma), v = sub(b[j], mb); tq = add(tq, cross(u, v)); q += dot(u, u); sa += len(u); sb += len(v); }
    const w = mulS(tq, 1.5 / q), an = len(w), D = an > 1e-6 ? axisM(mulS(w, 1 / an), an) : I3; R = m3m(D, R); t = add(m3v(D, sub(t, ma)), mb); if (it > 25) s *= Math.max(0.98, Math.min(1.02, sb / sa));
  }
  return { R, s, c, t };
}
function graft(body, head, neckY) {   // head's triangles onto body, weighted between neck and head bones
  const n0 = body.P.length / 3, cat = (a, b) => { const o = new Float64Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  body.tile2 = n0; body.P = cat(body.P, head.P); body.N = cat(body.N, head.N); body.U = cat(body.U, head.U);
  const y0 = body.J.neck[1], y1 = body.J.head[1];
  for (let i = 0; i < head.P.length / 3; i++) { const y = head.P[i * 3 + 1], h = Math.max(0, Math.min(1, (y - y0 - 1.5) / (y1 - y0 + 3))), c = Math.max(0, Math.min(1, (y0 - 1 - y) / 5)); body.W.push([[RB.head, h], [RB.neck, (1 - h) * (1 - c)], [RB['spine.003'], (1 - h) * c]].filter(w => w[1] > 0.01).sort((a, b) => b[1] - a[1])); }
  body.I = Uint32Array.from([...body.I, ...[...head.I].map(i => i + n0)]);
}

(async () => {
  const { MeshoptSimplifier: MS } = await import(require.resolve('meshoptimizer').replace(/index\.js$/, 'meshopt_simplifier.js')); await MS.ready;
  const NAMES = ['nathan', 'sophia', 'manuel', 'eric', 'carla', 'claudia', 'mei', 'dennis'], M = {};
  for (const n of NAMES) { M[n] = load(n); await picture(M[n]); }
  axes(M.mei, (x, y, z) => [y, z, x]); axes(M.dennis, (x, y, z) => [x, z, -y]);
  const patch = (px, box, dx, dy) => { const s = TS / 500; for (let y = box[1] * s | 0; y < box[3] * s; y++) for (let x = box[0] * s | 0; x < box[2] * s; x++) { const o = (y * TS + x) * 3, q = ((y + dy * s | 0) * TS + (x + dx * s | 0)) * 3; px[o] = px[q]; px[o + 1] = px[q + 1]; px[o + 2] = px[q + 2]; } };
  masks(M.nathan, { hang: true, fix: (px, lab) => { for (let o = 0; o < TS * TS; o++) if (lab[o] === 3) { const r = px[o * 3], g = px[o * 3 + 1], b = px[o * 3 + 2]; if (Math.min(r, g, b) > 105) px[o * 3] = px[o * 3 + 1] = px[o * 3 + 2] = 34; } } });   // plain black shoes
  masks(M.sophia, { hang: true, shirt: (r, g, b) => b > 140, near: 90 });
  masks(M.manuel, { hang: true, fix: px => { patch(px, [331, 36, 356, 64], -40, 6); patch(px, [208, 222, 258, 252], -48, 4); patch(px, [193, 97, 209, 117], 28, 6); } });
  masks(M.eric, { shirt: (r, g, b) => b > 150, near: 62 }); masks(M.carla, {}); masks(M.claudia, { waist: 4, shirt: (r, g, b) => b > 150 });
  for (const n of ['mei', 'dennis']) { M[n].mask = Buffer.alloc(TS * TS * 3, 0); M[n].mean = [0, 0, 0]; }
  const copy = m => Object.assign({}, m, { P: m.P.slice(), N: m.N.slice(), U: m.U.slice(), I: m.I.slice(), W: m.W.slice() });
  // a woman: mei's head on claudia's blouse
  {
    const h = M.mei, b = copy(M.claudia), D = [-29, 13.3, -34.8]; move(h, I3, 1, [0, 0, 0], D);
    dropTris(h, t => { const p = triMid(h, t), c = triCol(h, t); if (p[1] < 145 || Math.abs(p[0]) > 13) return true; return p[1] < 165 && c[2] > c[0] - 12 && c[0] > 90; });
    dropTris(b, t => { const p = triMid(b, t), c = triCol(b, t), k = b.W[b.I[t]][0][0]; if (k === RB.head) return true; return p[1] > 143 && Math.abs(p[0]) < 24 && c[0] - c[2] > 22; });
    graft(b, h); b.head = 'mei'; M.lan = b;
  }
  {
    const h = M.dennis, b = copy(M.eric), pts = (m, y0, f) => { const L = []; for (let i = 0; i < m.P.length; i += 3) if (m.P[i + 1] > y0 && (!f || f(i / 3))) L.push([m.P[i], m.P[i + 1], m.P[i + 2]]); const st = Math.max(1, L.length / 1100 | 0); return L.filter((_, i) => i % st === 0); };
    const F = fitHead(pts(h, 161), pts(M.nathan, 160.5, i => M.nathan.W[i][0][0] === RB.head), 0.5, -0.2); move(h, F.R, F.s, F.c, F.t); console.log('dennis head: scale', F.s.toFixed(3), 'turn', F.R.map(v => +v.toFixed(2)).join());
    // nathan and eric are the same height; line up the necks
    move(h, I3, 1, [0, 0, 0], sub(M.eric.J.head, M.nathan.J.head));
    dropTris(h, t => { const p = triMid(h, t), c = triCol(h, t); if (p[1] < 150 || Math.abs(p[0]) > 12) return true; return p[1] < 163 && !(c[0] - c[2] > 20); });
    dropTris(b, t => { const p = triMid(b, t), c = triCol(b, t), k = b.W[b.I[t]][0][0]; if (k === RB.head) return true; return p[1] > 146 && Math.abs(p[0]) < 14 && isSkin(...c); });
    graft(b, h); b.head = 'dennis'; M.tuan = b;
  }
  const LIST = [['nathan', 0], ['manuel', 0], ['eric', 0], ['tuan', 0], ['sophia', 1], ['carla', 1], ['claudia', 1], ['lan', 1]], out = [];
  for (const [n, fem] of LIST) {
    const m = M[n], nv = m.P.length / 3, { A, fin, g, rt, hk } = bones(m.J), tile = i => NAMES.indexOf(m.tile2 !== undefined && i >= m.tile2 ? m.head : n === 'lan' ? 'claudia' : n === 'tuan' ? 'eric' : n);
    // simpler meshes; the head and hands count more, so faces keep their shape
    const Q = new Float32Array(nv * 3), AT = new Float32Array(nv * 5), H = m.J.head;
    for (let i = 0; i < nv; i++) { const wh = m.W[i].reduce((s, w) => s + (w[0] === RB.head ? w[1] : 0), 0), k = 1 + 1.3 * wh; for (let c = 0; c < 3; c++) { Q[i * 3 + c] = H[c] + (m.P[i * 3 + c] - H[c]) * k; AT[i * 5 + c] = m.N[i * 3 + c]; } AT[i * 5 + 3] = m.U[i * 2]; AT[i * 5 + 4] = m.U[i * 2 + 1]; }
    const lods = []; let src = m.I;
    for (const [tri, w] of [[3600, 0.25], [1300, 0.2], [420, 0.1]]) { const [ix, err] = MS.simplifyWithAttributes(src, Q, 3, AT, 5, [w, w, w, 0.5, 0.5], null, tri * 3, 1, tri < 1000 ? ['Permissive'] : []); lods.push(ix); src = ix; }
    const used = new Map(), order = []; for (const L of lods) for (const i of L) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
    const V = Buffer.alloc(order.length * 24);
    order.forEach((i, o) => {
      const q = o * 24; for (let c = 0; c < 3; c++) V.writeInt16LE(Math.round(m.P[i * 3 + c] * 150), q + c * 2);
      const nn = norm([m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]); for (let c = 0; c < 3; c++) V.writeInt8(Math.round(nn[c] * 127), q + 8 + c);
      const t = tile(i), u = (t % 4 + Math.max(0.001, Math.min(0.999, m.U[i * 2]))) / 4, v = ((t >> 2) + Math.max(0.001, Math.min(0.999, m.U[i * 2 + 1]))) / 2; V.writeUInt16LE(Math.round(u * 65535), q + 12); V.writeUInt16LE(Math.round(v * 65535), q + 14);
      const w = m.W[i].slice(0, 4), s = w.reduce((a, b) => a + b[1], 0); let left = 255; w.forEach((e, c) => { const x = c === w.length - 1 ? left : Math.min(left, Math.round(e[1] / s * 255)); left -= x; V[q + 16 + c] = e[0]; V[q + 20 + c] = x; });
    });
    let y0 = 1e9, y1 = -1e9; for (const i of order) { y0 = Math.min(y0, m.P[i * 3 + 1]); y1 = Math.max(y1, m.P[i * 3 + 1]); }
    out.push({ name: n, fem, nv: order.length, h: +(y1 * g * RIG.scale).toFixed(2), sole: +(y0 * g * RIG.scale).toFixed(2), A, fin, rt, hk, v: V.toString('base64'), l: lods.map(L => Buffer.from(Uint16Array.from([...L].map(i => used.get(i))).buffer).toString('base64')) });
    console.log(n, 'verts', order.length, 'tris', lods.map(l => l.length / 3).join('/'), 'height', out[out.length - 1].h, 'sole', out[out.length - 1].sole);
  }
  // the atlas: 4 x 2 pictures
  const comp = async (get, sz, q) => { const L = []; for (let i = 0; i < 8; i++) L.push({ input: await sharp(get(M[NAMES[i]]), { raw: { width: TS, height: TS, channels: 3 } }).resize(sz, sz).png().toBuffer(), left: i % 4 * sz, top: (i >> 2) * sz }); return sharp({ create: { width: sz * 4, height: sz * 2, channels: 3, background: '#000' } }).composite(L).webp({ quality: q, effort: 6 }).toBuffer(); };
  // empty parts of the pictures (the scan's watermark pattern) get flat colour: smaller file, no bleeding
  for (const n of NAMES) { const m = M[n], on = new Uint8Array(TS * TS); raster(m, o => { on[o] = 1; }, 5); for (let o = 0; o < TS * TS; o++) if (!on[o]) { m.px[o * 3] = 70; m.px[o * 3 + 1] = 64; m.px[o * 3 + 2] = 60; m.mask[o * 3] = m.mask[o * 3 + 1] = 0; m.mask[o * 3 + 2] = 128; } }
  const tex = await comp(m => m.px, 1024, 78), mask = await comp(m => m.mask, 512, 70);
  if (process.argv[3]) { await sharp(tex).png().toFile(process.argv[3] + '/tex.png'); await sharp(mask).png().toFile(process.argv[3] + '/mask.png'); }
  const js = `/* =====================================================================
   3o-people.js: realistic people (skinned meshes and their photo atlas), made by tools/make-people.js (do not edit by hand)
   Based on free sample scans by Renderpeople (sketchfab.com/renderpeople), CC BY 4.0, changed: fewer triangles, smaller
   pictures, clothes masks. Credited in the THÔNG TIN screen. Drawn by 3w-people.js.
   ===================================================================== */
const RPD = ${JSON.stringify({ tex: 'data:image/webp;base64,' + tex.toString('base64'), mask: 'data:image/webp;base64,' + mask.toString('base64'), m: out })};
`;
  fs.writeFileSync(path.join(ROOT, 'src/3o-people.js'), js); console.log('picture', tex.length >> 10, 'KB, mask', mask.length >> 10, 'KB, file', js.length >> 10, 'KB');
})();
