#!/usr/bin/env node
/* Makes src/3o-people.js: the realistic people of the game (skinned meshes + one photo atlas), from rigged 3D scans.
   Run:  NODE_PATH=<dir with node_modules: sharp, meshoptimizer> node tools/make-people.js <dir with the .glb files (1K pictures)> <dir for test pictures> <dir with the 8K pictures: name/*baseColor.jpeg>
   Also makes src/3o2-matdata.js (heads and hands from the 8K pictures in an atlas of their own, cloth weaves) and
   src/3o3-aohd.js (clothes at twice the size, only for the CAO graphics level).

   Source: free sample people by Renderpeople on Sketchfab, CC BY 4.0 (credited in the THÔNG TIN screen):
     nathan (143a2b1e…), sophia (dc448c3b…), manuel (e65e0fef…), eric (a46bc9f6…), carla (acf520f4…),
     claudia (c659bd0a…), mei (07f308b8…), dennis (e211ffd5…). Changes made: fewer triangles, smaller pictures,
     marks on shoes and jeans painted over, clothes masks for dyeing; the heads of the two unrigged scans
     (mei, dennis) sit on the bodies of claudia and eric so they can move.

   Vertices stay in the scan's own bind pose (cm); for every bone of the game's skeleton (3k-rig.js) the file holds the
   matrix that takes them to that bone's frame in game units, so the game blends once (3w-people.js). */
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const ROOT = path.join(__dirname, '..'), DIR = process.argv[2], OUT = process.argv[3], HD = process.argv[4];
sharp.cache(false);
const big = n => path.join(HD, n, fs.readdirSync(path.join(HD, n)).find(f => /baseColor/.test(f)));   // the scan's own 8192 x 8192 picture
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
  for (const [s, S] of [['l', 'L'], ['r', 'R']]) rt[RB['thigh.' + S]][0] = (J['upperleg_' + s][0] - J.hip[0]) * g;   // (some scans stand beside the origin)
  const leg = b => len(b[RB['shin.L']]) + len(b[RB['foot.L']]), foot = J.foot_l[1] * g, foot0 = TP[RB['foot.L']][1], hk = (leg(rt) + foot) / (leg(RIG.restT) + foot0);
  const p = [], h = RIG.restT[RB.hips]; rt[RB.hips] = [h[0], h[1], h[2] * hk];
  // the back, the neck and the shoulders stand where the scan has them, over the middle of the hips. (With the game's own
  // directions the arms hung 3 to 5 cm too far in and up to 8 cm too high, and the pelvis 5 cm behind the legs.)
  const PL = { 'spine.001': 'spine_01', 'spine.002': 'spine_02', 'spine.003': 'spine_03', neck: 'neck', head: 'head' }; for (const [s, S] of [['l', 'L'], ['r', 'R']]) { PL['shoulder.' + S] = 'shoulder_' + s; PL['upper_arm.' + S] = 'upperarm_' + s; }
  const hipP = m3v(TR[RIG.par[RB.hips]] || I3, rt[RB.hips]), legT = ['L', 'R'].map(S => add(hipP, m3v(TR[RB.hips], rt[RB['thigh.' + S]]))), O = sub(avg(legT), mulS(avg([J.upperleg_l, J.upperleg_r]), g));
  for (const k of RIG.order) { const q = RIG.par[k], w = PL[B[k]]; if (w && q >= 0) rt[k] = m3v(m3t(TR[q]), sub(add(O, mulS(J[w], g)), p[q])); p[k] = q < 0 ? rt[k] : add(p[q], m3v(TR[q], rt[k])); }
  return { rt, TP: p, T: b => p[RB[b]], hk, O };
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
  const hipD = add(own.O, mulS(J.hip, g));   // the pelvis over the legs, not at the clip's hip point behind them
  row('hips', J.hip, hipD, I3); row('root', J.hip, hipD, I3);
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
async function picture(m) { const { data, info } = await sharp(big(m.name), { limitInputPixels: false }).removeAlpha().resize(TS, TS, { kernel: 'lanczos3' }).sharpen({ sigma: 0.7, m1: 0.5, m2: 1.1 }).raw().toBuffer({ resolveWithObject: true }); m.px = data; m.pw = info.width; }
const texel = (m, u, v) => { const x = Math.min(TS - 1, Math.max(0, u * TS | 0)), y = Math.min(TS - 1, Math.max(0, v * TS | 0)), o = (y * TS + x) * 3; return [m.px[o], m.px[o + 1], m.px[o + 2]]; };
function raster(m, fn, pad) {   // fn(o, tri) for every texel of every triangle
  const { I, U } = m;
  for (let t = 0; t < I.length; t += 3) {
    const p = [0, 1, 2].map(c => [U[I[t + c] * 2] * TS, U[I[t + c] * 2 + 1] * TS]), x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]) - pad)), x1 = Math.min(TS - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0]) + pad)), y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]) - pad)), y1 = Math.min(TS - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1]) + pad));
    const a = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]), s = Math.sign(a) || 1, e = (i, j, x, y) => ((p[j][0] - p[i][0]) * (y - p[i][1]) - (p[j][1] - p[i][1]) * (x - p[i][0])) * s / (Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) || 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (e(0, 1, x + 0.5, y + 0.5) > -pad && e(1, 2, x + 0.5, y + 0.5) > -pad && e(2, 0, x + 0.5, y + 0.5) > -pad) fn(y * TS + x, t);
  }
}
/* Empty texels take the colour of the cloth next to them (push-pull over a pyramid): small mip levels and the picture's own
   compression then never bring a foreign colour over a seam. d: 3 channels, W x W; on(o): this texel is good */
function bleed(d, W, on, x0 = 0, y0 = 0, w = W, h = W, put) {
  const L = []; let a = new Float32Array(w * h * 3), n = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y + y0) * W + x + x0, q = y * w + x; if (on(o)) { n[q] = 1; for (let c = 0; c < 3; c++) a[q * 3 + c] = d[o * 3 + c]; } }
  L.push([a, n, w, h]);
  while (L[L.length - 1][2] > 1 || L[L.length - 1][3] > 1) {
    const [A, N, pw, ph] = L[L.length - 1], nw = Math.max(1, (pw + 1) >> 1), nh = Math.max(1, (ph + 1) >> 1), B2 = new Float32Array(nw * nh * 3), M2 = new Float32Array(nw * nh);
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const q = y * pw + x, t = (y >> 1) * nw + (x >> 1); if (N[q] > 0) { M2[t] += 1; for (let c = 0; c < 3; c++) B2[t * 3 + c] += A[q * 3 + c]; } }
    for (let t = 0; t < nw * nh; t++) if (M2[t] > 0) { for (let c = 0; c < 3; c++) B2[t * 3 + c] /= M2[t]; M2[t] = 1; }
    L.push([B2, M2, nw, nh]);
  }
  for (let l = L.length - 2; l >= 0; l--) {   // an empty place takes the smooth colour of the coarser level
    const [A, N, pw, ph] = L[l], [Bc, , nw, nh] = L[l + 1];
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const q = y * pw + x; if (N[q] > 0) continue; const fx = Math.max(0, Math.min(nw - 1, (x - 0.5) / 2)), fy = Math.max(0, Math.min(nh - 1, (y - 0.5) / 2)), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, i1 = Math.min(nw - 1, i + 1), j1 = Math.min(nh - 1, j + 1);
      for (let c = 0; c < 3; c++) A[q * 3 + c] = (Bc[(j * nw + i) * 3 + c] * (1 - u) + Bc[(j * nw + i1) * 3 + c] * u) * (1 - v) + (Bc[(j1 * nw + i) * 3 + c] * (1 - u) + Bc[(j1 * nw + i1) * 3 + c] * u) * v; }
  }
  [a, n] = L[0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y + y0) * W + x + x0, q = y * w + x; if (put ? put(o) : !on(o)) for (let c = 0; c < 3; c++) d[o * 3 + c] = Math.max(0, Math.min(255, Math.round(a[q * 3 + c]))); }
}
// badges and holes in the jeans: the smooth colour around them plus the weave of a clean piece. Boxes in 1/500 of the
// picture: [the mark: x0, y0, x1, y1], [a clean piece]. Light grey texels in the box (the hem of the shirt) stay
function heal(d, W, boxes, good) {
  const k = W / 500, src = Uint8Array.from(d), R = v => Math.round(v * k), jeans = o => src[o * 3 + 2] - src[o * 3] > 6 && good(o);
  for (const [b, c] of boxes) {
    const x0 = R(b[0]), y0 = R(b[1]), x1 = R(b[2]), y1 = R(b[3]), e = R(14), shirt = o => { const r = src[o * 3], g = src[o * 3 + 1], l = src[o * 3 + 2]; return Math.max(r, g, l) - Math.min(r, g, l) < 26 && r > 118 && !b[4]; }, bad = o => { const x = o % W, y = o / W | 0; return x >= x0 && x < x1 && y >= y0 && y < y1 && !shirt(o); };
    bleed(d, W, o => !bad(o) && jeans(o), x0 - e, y0 - e, x1 - x0 + e * 2, y1 - y0 + e * 2, bad);
    const cx = R(c[0]), cy = R(c[1]), cw = R(c[2] - c[0]), ch = R(c[3] - c[1]), fold = (v, n) => { v = ((v % (2 * n)) + 2 * n) % (2 * n); return v < n ? v : 2 * n - 1 - v; }, r = Math.max(2, Math.round(k * 1.5));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = y * W + x; if (!bad(o)) continue; const sx = cx + fold(x - x0, cw), sy = cy + fold(y - y0, ch); for (let q = 0; q < 3; q++) { let a = 0, n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { a += src[((sy + j) * W + sx + i) * 3 + q]; n++; } d[o * 3 + q] = Math.max(0, Math.min(255, d[o * 3 + q] + src[(sy * W + sx) * 3 + q] - a / n)); } }
  }
}
const SHIRT = new Set(['spine.001', 'spine.002', 'spine.003', 'shoulder.L', 'shoulder.R', 'upper_arm.L', 'upper_arm.R', 'forearm.L', 'forearm.R', 'neck'].map(b => RB[b])), PANTS = new Set(['thigh.L', 'thigh.R', 'shin.L', 'shin.R'].map(b => RB[b])), FEET = new Set(['foot.L', 'foot.R', 'toe.L', 'toe.R'].map(b => RB[b]));
const ARMS = new Set(['upper_arm.L', 'upper_arm.R', 'forearm.L', 'forearm.R', 'hand.L', 'hand.R'].map(b => RB[b]));
function pieces(m, of) {   // the islands of the picture: a number for every vertex (same number = same island)
  const nv = m.P.length / 3, par = Int32Array.from({ length: nv }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, key = new Map();
  for (const i of m.I) { const q = (of ? of(i) + ',' : '') + m.U[i * 2].toFixed(5) + ',' + m.U[i * 2 + 1].toFixed(5); if (key.has(q)) par[f(i)] = f(key.get(q)); else key.set(q, i); }
  for (let t = 0; t < m.I.length; t += 3) { par[f(m.I[t])] = f(m.I[t + 1]); par[f(m.I[t + 1])] = f(m.I[t + 2]); }
  return f;
}
const uvArea = (m, t) => { const u = [0, 1, 2].map(c => [m.U[m.I[t + c] * 2], m.U[m.I[t + c] * 2 + 1]]); return Math.abs((u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1])); };
/* Where the shirt (1) and the trousers (2) are, texel by texel: from the bones (which part of the body), the colour, and the
   neighbours (no speckles, smooth edges). Only texels that belong to a triangle of that part are ever dyed: a face, teeth or
   hair next to a sleeve in the picture stay as they are. opt: hang = the shirt hangs over the trousers (told apart by
   colour), band = below this height (cm) lighter cloth between the
   halves of a jacket is the trousers' waistband, shirt = test for the usual (white) shirt colour, near, nearArm =
   how far from it still counts, top = the collar is not higher (cm), cuff = how far over the hand a sleeve reaches (cm),
   waist = cm above the hips, calm = how far threads are averaged, spot = smaller spots go, force = boxes */
function masks(m, opt) {
  // lab: 1 torso and arms, 2 legs, 3 feet, 4 the belt zone (either)
  const lab = new Uint8Array(TS * TS), zone = new Uint8Array(TS * TS), px = m.px, HN = m.J.neck[1] - 1, HND = { [RB['hand.L']]: m.J.hand_l, [RB['hand.R']]: m.J.hand_r }, skinny = opt.shirt ? (r, g, b) => isSkin(r, g, b) && r - b > (opt.pink || 52) : isSkin;   // (a white blouse in the shade is a little pink)
  const kind = t => { const i = m.I[t], k = m.W[i][0][0], y = m.P[i * 3 + 1]; if (opt.top && y > opt.top) return 0; if (opt.cuff && HND[k]) return len(sub([...m.P.slice(i * 3, i * 3 + 3)], HND[k])) < opt.cuff ? 1 : 0;   // the end of a long sleeve lies over the hand
    if ((k === RB.head || k === RB.neck) && y < HN) return 1;   // hair on the chest: the blouse under it is a blouse
    return FEET.has(k) ? 3 : PANTS.has(k) ? 2 : k === RB.hips ? (opt.hang ? 4 : y > m.J.hip[1] + (opt.waist || 0) ? 1 : 2) : SHIRT.has(k) ? 1 : 0; };
  const K = new Map(); for (let t = 0; t < m.I.length; t += 3) K.set(t, kind(t));
  if (!opt.hang) {   // shirt and trousers are pieces of their own in the picture: a whole piece is one or the other (no torn edge at the waist)
    const f = pieces(m), n = new Map();
    for (const [t, k] of K) if (k === 1 || k === 2) { const r = f(m.I[t]), e = n.get(r) || [0, 0, 0]; e[k] += uvArea(m, t); n.set(r, e); }
    for (const [t, k] of K) if (k === 1 || k === 2) { const e = n.get(f(m.I[t])); K.set(t, e[1] > e[2] ? 1 : 2); }
  }
  raster(m, (o, t) => { const k = K.get(t); if (k && (!lab[o] || k < 3)) { lab[o] = k; zone[o] = ARMS.has(m.W[m.I[t]][0][0]) ? 1 : opt.band && k === 1 && m.P[m.I[t] * 3 + 1] < opt.band ? 2 : 0; } }, 0.8);
  if (opt.fix) opt.fix(px, lab);
  const force = o => { const x = o % TS * 500 / TS, y = (o / TS | 0) * 500 / TS; for (const b of opt.force || []) if (x >= b[0] && x < b[2] && y >= b[1] && y < b[3]) return b[4]; return 0; };
  // a calm copy of the picture (threads, checks and stitching averaged) to judge by
  const calm = new Float32Array(TS * TS * 3), R = opt.calm || 1;
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const o = y * TS + x; if (!lab[o]) continue; let n = 0, a = [0, 0, 0]; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= TS || Y >= TS) continue; const q = Y * TS + X; if (!lab[q]) continue; n++; for (let c = 0; c < 3; c++) a[c] += px[q * 3 + c]; } for (let c = 0; c < 3; c++) calm[o * 3 + c] = a[c] / n; }
  const at = o => [calm[o * 3], calm[o * 3 + 1], calm[o * 3 + 2]], lum = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  // the usual colour of the shirt and of the trousers; every texel goes to the nearer one, or to none (hair, vest, belt)
  const C = [0, 1, 2].map(() => [0, 0, 0, 0]);
  for (let o = 0; o < TS * TS; o++) { const k = lab[o]; if (k !== 1 && k !== 2) continue; const c = at(o); if (skinny(...c) || (k === 1 && opt.shirt && !opt.shirt(...c))) continue; for (let i = 0; i < 3; i++) C[k][i] += c[i]; C[k][3]++; }
  const mc = C.map(c => c.slice(0, 3).map(v => v / (c[3] || 1))); let on = new Uint8Array(TS * TS); const light = lum(mc[1]) > 140;
  for (let o = 0; o < TS * TS; o++) {
    const k = lab[o]; if (!k || k === 3) continue; const c = at(o); if (skinny(...c)) continue;
    if (zone[o] === 2 && lum(c) > lum(mc[1]) * 1.55) { on[o] = 2; continue; }   // the waistband of the trousers under an open jacket
    const ds = len(sub(c, mc[1])), dp = k === 1 ? 1e9 : len(sub(c, mc[2])), w = force(o) || (k === 2 ? (opt.hang && ds < dp * 0.5 ? 1 : 2) : ds < dp ? 1 : 2); if (Math.min(ds, dp) > (zone[o] === 1 && opt.nearArm || opt.near || 120) && !(k === 2 && w === 2)) continue;
    on[o] = w;
  }
  // a white blouse is white up to the hair and the skin over it: pale texels beside it belong to it
  if (light) for (let it = 0; it < 5; it++) { const c = Uint8Array.from(on); for (let y = 1; y < TS - 1; y++) for (let x = 1; x < TS - 1; x++) { const o = y * TS + x; if (c[o] || lab[o] !== 1) continue; if (c[o - 1] !== 1 && c[o + 1] !== 1 && c[o - TS] !== 1 && c[o + TS] !== 1) continue; const q = at(o), hi = Math.max(...q), lo = Math.min(...q); if (lum(q) > lum(mc[1]) * 0.55 && hi - lo < hi * (opt.pale || 0.23)) on[o] = 1; } }
  // and a clean white texel is always the blouse, also a thin edge of it on the picture of the skin (necklines, armholes)
  const sure = new Uint8Array(TS * TS); if (light && opt.sure) for (let o = 0; o < TS * TS; o++) if (lab[o] === 1) { const q = [px[o * 3], px[o * 3 + 1], px[o * 3 + 2]], hi = Math.max(...q); if (lum(q) > lum(mc[1]) * 0.68 && hi - Math.min(...q) < hi * 0.17) on[o] = sure[o] = 1; }
  // each texel follows the most of its neighbours: no speckles, smooth edges
  for (const [r, n] of [[opt.hang ? 3 : 2, 3], [1, 1]]) for (let it = 0; it < n; it++) { const c = Uint8Array.from(on); for (let y = r; y < TS - r; y++) for (let x = r; x < TS - r; x++) { const o = y * TS + x; if (!lab[o] || lab[o] === 3 || sure[o]) continue; const e = [0, 0, 0]; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = o + j * TS + i; if (lab[q] && lab[q] !== 3) e[c[q]]++; } on[o] = e[0] > e[1] + e[2] ? 0 : e[1] >= e[2] ? 1 : 2; } }
  // spots smaller than a button follow what is round them
  { const seen = new Uint8Array(TS * TS), st = []; for (let s = 0; s < TS * TS; s++) { if (seen[s] || !lab[s] || lab[s] === 3) continue; const k = on[s], L = [s], e = [0, 0, 0]; seen[s] = 1; for (let q = 0; q < L.length; q++) for (const d of [1, -1, TS, -TS]) { const o = L[q] + d; if (o < 0 || o >= TS * TS || !lab[o] || lab[o] === 3) continue; if (on[o] !== k) { e[on[o]]++; continue; } if (!seen[o]) { seen[o] = 1; L.push(o); } } if (L.length < (opt.spot || 90) && e[0] + e[1] + e[2] > 0 && !(L.length > 5 && L.filter(o => sure[o]).length > L.length * 0.6)) { const w = e[0] >= e[1] && e[0] >= e[2] ? 0 : e[1] >= e[2] ? 1 : 2; st.push([L, w]); } } for (const [L, w] of st) for (const o of L) on[o] = w; }
  // how bright the cloth is on average, and how much its own folds count when it is dyed (dark cloth: less, its noise is large)
  const sum = [0, 0, 0], cnt = [0, 0, 0]; for (let o = 0; o < TS * TS; o++) if (on[o]) { sum[on[o]] += px[o * 3] * 0.3 + px[o * 3 + 1] * 0.59 + px[o * 3 + 2] * 0.11; cnt[on[o]]++; }
  m.fold = [1, 2].flatMap(k => { const q = cnt[k] ? sum[k] / cnt[k] : 128; return [+(q / 255).toFixed(4), +(0.35 + 0.65 * Math.min(1, q / 90)).toFixed(3)]; });
  // soft edges, one texel wide
  const out = Buffer.alloc(TS * TS * 3), G = [1, 2, 1];
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const o = y * TS + x; if (!lab[o]) continue; let n = 0, a = 0, b = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= TS || Y >= TS) continue; const q = Y * TS + X; if (!lab[q]) continue; const w = G[i + 1] * G[j + 1]; n += w; if (on[q] === 1) a += w; else if (on[q] === 2) b += w; } out[o * 3] = Math.round(a / n * 16) * 15.9375; out[o * 3 + 1] = Math.round(b / n * 16) * 15.9375; }
  m.mask = out; m.lab = lab; m.on = on;
}

/* ---------- heads and hands in an atlas of their own, cut from the 8K pictures ---------- */
// every island of the picture that belongs to the head or a hand gets a new, bigger place: FT x FT texels per person
const FT = 1024, HANDB = new Set(['hand.L', 'hand.R', ...EXTRA].map(b => RB[b]));
let _raw = [];   // the last pictures, 200 MB each
async function raw8(n) { let e = _raw.find(q => q[0] === n); if (!e) { const { data, info } = await sharp(big(n), { limitInputPixels: false }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); e = [n, data, info.width]; _raw.push(e); if (_raw.length > 2) _raw.shift(); } return e; }
async function headAtlas(m, tileOf) {
  const nv = m.P.length / 3, f = pieces(m, tileOf);
  const C = new Map();
  for (let t = 0; t < m.I.length; t += 3) {
    const r = f(m.I[t]); let c = C.get(r); if (!c) C.set(r, c = { r, T: [], head: 0, hand: 0, n: 0, b: [1, 1, 0, 0], a3: 0, a2: 0, fz: 0, sk: 0, L: [], tile: tileOf(m.I[t]) }); c.T.push(t); c.n++;
    const q = [0, 1, 2].map(k => m.I[t + k]), P3 = q.map(i => [...m.P.slice(i * 3, i * 3 + 3)]), U = q.map(i => [m.U[i * 2], m.U[i * 2 + 1]]), a = len(cross(sub(P3[1], P3[0]), sub(P3[2], P3[0]))) / 2;
    c.a3 += a; c.a2 += Math.abs((U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (U[1][1] - U[0][1])) / 2;
    for (const i of q) { const w = m.W[i][0][0]; if (w === RB.head || w === RB.neck) c.head++; if (HANDB.has(w)) c.hand++; c.b = [Math.min(c.b[0], m.U[i * 2]), Math.min(c.b[1], m.U[i * 2 + 1]), Math.max(c.b[2], m.U[i * 2]), Math.max(c.b[3], m.U[i * 2 + 1])]; }
    const p = M_[c.tile], uu = (U[0][0] + U[1][0] + U[2][0]) / 3, vv = (U[0][1] + U[1][1] + U[2][1]) / 3; const tx = texel(p, uu, vv), y = (P3[0][1] + P3[1][1] + P3[2][1]) / 3; c.L.push(tx[0] + tx[1] + tx[2]);
    if (isSkin(...tx)) { c.sk += a; if (y > m.J.head[1] - 3) c.fz += a * Math.max(0, m.N[q[0] * 3 + 2]) ** 2; }
  }
  const L = [...C.values()].filter(c => (m.tile2 !== undefined && c.tile === m.head) || c.head > c.n * 1.5 || (c.hand > c.n * 1.2 && c.sk > c.a3 * 0.4)), heads = L.filter(c => c.hand <= c.n);
  const face = heads.reduce((a, c) => c.fz > a.fz ? c : a);
  for (const c of L) {
    const eye = c !== face && c.head > c.n * 2 && [165, 195, 225, 255, 480].includes(c.n);
    c.mat = c === face ? 1 : c.hand > c.n ? 1 : eye ? 2 : c.sk > c.a3 * 0.6 ? 1 : 3; c.src = Math.sqrt(c.a2 / c.a3) * 8192;   // texels per cm in the 8K picture
    const mean = c.L.reduce((a, b) => a + b) / c.L.length, sd = Math.sqrt(c.L.reduce((a, b) => a + (b - mean) ** 2, 0) / c.L.length);
    c.want = c === face ? 1 : eye ? (sd < 12 ? 0.2 : 1.4) : c.hand > c.n ? 0.24 : [282, 522, 428, 556].includes(c.n) || c.n < 20 ? 0.22 : c.head < c.n * 2.6 ? 0.34 : c.mat === 3 ? 0.45 : 0.5;   // (282..556: teeth and tongue)
  }
  // the greatest density that still fits
  const pack = d => { const R = L.map(c => { const s = Math.min(1, d * c.want / c.src); return { c, s, w: Math.ceil((c.b[2] - c.b[0]) * 8192 * s) + 8, h: Math.ceil((c.b[3] - c.b[1]) * 8192 * s) + 8 }; }).sort((a, b) => b.h - a.h), sky = [[0, 0, FT]];
    for (const r of R) { let best = null; for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + r.w > FT) continue; let y = 0; for (const [sx, sy, sw] of sky) if (sx < x + r.w && sx + sw > x) y = Math.max(y, sy); if (y + r.h <= FT && (!best || y < best[1])) best = [x, y]; } if (!best) return null; r.x = best[0]; r.y = best[1];
      const n = []; for (const [sx, sy, sw] of sky) { const e = sx + sw, x0 = r.x, x1 = r.x + r.w; if (e <= x0 || sx >= x1) { n.push([sx, sy, sw]); continue; } if (sx < x0) n.push([sx, sy, x0 - sx]); if (e > x1) n.push([x1, sy, e - x1]); } n.push([r.x, r.y + r.h, r.w]); sky.length = 0; sky.push(...n.sort((a, b) => a[0] - b[0])); }
    return R; };
  let lo = 4, hi = 130; for (let i = 0; i < 14; i++) { const q = (lo + hi) / 2; if (pack(q)) lo = q; else hi = q; }
  const R = pack(lo), px = Buffer.alloc(FT * FT * 3), on = new Uint8Array(FT * FT); m.U2 = new Float64Array(nv * 2); m.mat = new Uint8Array(nv);
  for (const r of R) {
    const c = r.c, [, data, W] = await raw8(M_[c.tile].name), x0 = Math.floor(c.b[0] * W), y0 = Math.floor(c.b[1] * W), pad = Math.ceil(4 / r.s), sx = Math.max(0, x0 - pad), sy = Math.max(0, y0 - pad), sw = Math.min(W - sx, Math.round(r.w / r.s)), sh = Math.min(W - sy, Math.round(r.h / r.s));
    let im = sharp(data, { raw: { width: W, height: W, channels: 3 }, limitInputPixels: false }).extract({ left: sx, top: sy, width: sw, height: sh }).resize(r.w, r.h, { fit: 'fill', kernel: 'lanczos3' });
    im = im.sharpen({ sigma: 0.8, m1: 0.7, m2: 1.6 }); let b = await im.raw().toBuffer();
    if (c.mat !== 3) { const wide = await sharp(b, { raw: { width: r.w, height: r.h, channels: 3 } }).blur(c === face ? 9 : 5).raw().toBuffer(); b = Buffer.from(b); for (let i = 0; i < b.length; i++) b[i] = Math.max(0, Math.min(255, b[i] + (b[i] - wide[i]) * (c.mat === 2 ? 0.45 : 0.32))); }   // local contrast: brows, lashes, lips
    if (m.tone && c.tile !== m.head) { b = Buffer.from(b); toneSkin(b, m.tone); }
    for (let y = 0; y < r.h; y++) b.copy(px, ((r.y + y) * FT + r.x) * 3, y * r.w * 3, (y + 1) * r.w * 3);
    const kx = r.w / sw, ky = r.h / sh;
    for (const t of c.T) {
      const p = [0, 1, 2].map(q => { const i = m.I[t + q], X = r.x + (m.U[i * 2] * W - sx) * kx, Y = r.y + (m.U[i * 2 + 1] * W - sy) * ky; m.U2[i * 2] = X / FT; m.U2[i * 2 + 1] = Y / FT; m.mat[i] = c.mat; return [X, Y]; });
      const e = (i, j, x, y) => (p[j][0] - p[i][0]) * (y - p[i][1]) - (p[j][1] - p[i][1]) * (x - p[i][0]), s = Math.sign(e(0, 1, p[2][0], p[2][1])) || 1;
      for (let y = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1])) - 1); y <= Math.min(FT - 1, Math.max(p[0][1], p[1][1], p[2][1]) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0])) - 1); x <= Math.min(FT - 1, Math.max(p[0][0], p[1][0], p[2][0]) + 1); x++) if (e(0, 1, x + 0.5, y + 0.5) * s >= -0.5 && e(1, 2, x + 0.5, y + 0.5) * s >= -0.5 && e(2, 0, x + 0.5, y + 0.5) * s >= -0.5) on[y * FT + x] = 1;
    }
  }
  // colour grows outwards over the empty parts, so small mip levels show no dark seams
  let sum = [0, 0, 0], cnt = 0; for (let o = 0; o < FT * FT; o++) if (on[o]) { for (let c = 0; c < 3; c++) sum[c] += px[o * 3 + c]; cnt++; }
  for (let it = 0; it < 14; it++) { const w = Uint8Array.from(on); for (let y = 0; y < FT; y++) for (let x = 0; x < FT; x++) { const o = y * FT + x; if (w[o]) continue; let n = 0, a = [0, 0, 0]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= FT || Y >= FT || !w[Y * FT + X]) continue; const q = (Y * FT + X) * 3; a[0] += px[q]; a[1] += px[q + 1]; a[2] += px[q + 2]; n++; } if (n) { for (let c = 0; c < 3; c++) px[o * 3 + c] = a[c] / n; on[o] = 1; } } }
  for (let o = 0; o < FT * FT; o++) if (!on[o]) for (let c = 0; c < 3; c++) px[o * 3 + c] = sum[c] / cnt;
  console.log('  head atlas', L.length, 'islands,', lo.toFixed(0), 'px/cm on the face (was', (face.src / 8).toFixed(1) + ')', L.map(c => c.mat + ':' + c.n).join(' '));
  return px;
}
let M_ = null;

/* ---------- cloth weaves: a piece of the 8K picture, made to repeat ---------- */
async function weave(n, box, amp) {
  // the calmest of a few places in the box: no seams, no holes
  const [, D, WW] = await raw8(n); let u = 0, v = 0, bd = 1e9;
  for (let k = 0; k < 49; k++) { const cu = box[0] + (box[2] - box[0]) * (k % 7) / 6, cv = box[1] + (box[3] - box[1]) * (k / 7 | 0) / 6, B = []; for (let by = 0; by < 12; by++) for (let bx = 0; bx < 12; bx++) { let a = 0; for (let y = 0; y < 48; y += 3) for (let x = 0; x < 48; x += 3) a += D[((Math.round(cv * WW) + by * 50 + y) * WW + Math.round(cu * WW) + bx * 50 + x) * 3 + 1]; B.push(a / 256); } B.sort((a, b) => a - b); const w = (B[143] - B[0]) / B[72]; if (w < bd) { bd = w; u = cu; v = cv; } }
  console.log('weave', n, u.toFixed(3), v.toFixed(3), bd.toFixed(2));
  const N = 512, B2 = 96, [, d, W] = await raw8(n), g = await sharp(d, { raw: { width: W, height: W, channels: 3 }, limitInputPixels: false }).extract({ left: Math.round(u * W), top: Math.round(v * W), width: N + B2, height: N + B2 }).greyscale().raw().toBuffer({ resolveWithObject: true }), ch = g.info.channels, w = N + B2;
  const a = new Float32Array(w * w); for (let i = 0; i < w * w; i++) a[i] = g.data[i * ch];
  const bl = await sharp(Buffer.from(Uint8Array.from(a)), { raw: { width: w, height: w, channels: 1 } }).blur(9).raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < w * w; i++) a[i] -= bl.data[i * bl.info.channels];
  const o = new Float32Array(N * N); let s2 = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // the last strip fades into the piece before the first
    const at = (X, Y) => a[Y * w + X], kx = x < B2 ? x / B2 : 1, ky = y < B2 ? y / B2 : 1, row = Y => at(x, Y) * Math.sqrt(kx) + (kx < 1 ? at(x + N, Y) * Math.sqrt(1 - kx) : 0); const q = row(y) * Math.sqrt(ky) + (ky < 1 ? row(y + N) * Math.sqrt(1 - ky) : 0); o[y * N + x] = q; s2 += q * q; }
  const sd = Math.sqrt(s2 / (N * N)) || 1; return Uint8Array.from(o, q => Math.max(0, Math.min(255, 128 + q / sd * amp)));
}

/* ---------- a head from an unrigged scan ---------- */
const dropTris = (m, bad) => { const I = []; for (let t = 0; t < m.I.length; t += 3) if (!bad(t)) I.push(m.I[t], m.I[t + 1], m.I[t + 2]); m.I = Uint32Array.from(I); };
const triMid = (m, t) => avg([0, 1, 2].map(c => [...m.P.slice(m.I[t + c] * 3, m.I[t + c] * 3 + 3)])), triCol = (m, t) => { let u = 0, v = 0; for (let c = 0; c < 3; c++) { u += m.U[m.I[t + c] * 2] / 3; v += m.U[m.I[t + c] * 2 + 1] / 3; } return texel(m, u, v); };
const vtxCol = (m, i) => texel(m, m.U[i * 2], m.U[i * 2 + 1]);
function axes(m, f) { for (let i = 0; i < m.P.length; i += 3) { const p = f(m.P[i], m.P[i + 1], m.P[i + 2]), n = f(m.N[i], m.N[i + 1], m.N[i + 2]); m.P.set(p, i); m.N.set(n, i); } }
function move(m, R, s, c, t) { for (let i = 0; i < m.P.length; i += 3) { m.P.set(add(mulS(m3v(R, sub([...m.P.slice(i, i + 3)], c)), s), t), i); m.N.set(m3v(R, [...m.N.slice(i, i + 3)]), i); } }
const copyMesh = m => Object.assign({}, m, { P: m.P.slice(), N: m.N.slice(), U: m.U.slice(), I: m.I.slice(), W: m.W && m.W.slice() });
const angOf = (x, z) => (Math.atan2(x, z) / Math.PI * 180 + 360) % 360;   // round the neck: 0 the chin, 90 her left, 180 the nape
const ringAt = (L, a) => { const n = L.length, q = a / 360 * n - 0.5, i = Math.floor(q), k = q - i; return L[(i + n) % n] * (1 - k) + L[(i + 1) % n] * k; };
function addVerts(m, L) { const n = m.P.length / 3, P = new Float64Array((n + L.length) * 3), N = new Float64Array((n + L.length) * 3), U = new Float64Array((n + L.length) * 2); P.set(m.P); N.set(m.N); U.set(m.U); L.forEach((v, i) => { P.set(v.p, (n + i) * 3); N.set(v.n, (n + i) * 3); U.set(v.u, (n + i) * 2); if (m.W) m.W.push(v.w); }); m.P = P; m.N = N; m.U = U; return n; }
const vert = (m, i) => ({ p: [...m.P.slice(i * 3, i * 3 + 3)], n: [...m.N.slice(i * 3, i * 3 + 3)], u: [...m.U.slice(i * 2, i * 2 + 2)], w: m.W && m.W[i] });
// cuts triangles where f(vertex) = 0 and keeps the side f > 0 (of the triangles `of` says): a clean edge instead of a torn one
function clip(m, f, of) {
  const F = i => f([...m.P.slice(i * 3, i * 3 + 3)], i), I = [], L = [], n0 = m.P.length / 3, made = new Map();
  const mid = (a, b, fa, fb) => { const k = a < b ? a + ',' + b : b + ',' + a; if (made.has(k)) return made.get(k); const A = vert(m, a), B = vert(m, b), t = fa / (fa - fb), lerp = (p, q) => p.map((v, i) => v + (q[i] - v) * t), w = m.W && (() => { const o = new Map(); for (const [k, v] of A.w) o.set(k, v * (1 - t)); for (const [k, v] of B.w) o.set(k, (o.get(k) || 0) + v * t); return [...o.entries()].sort((x, y) => y[1] - x[1]); })(); L.push({ p: lerp(A.p, B.p), n: norm(lerp(A.n, B.n)), u: lerp(A.u, B.u), w }); const i = n0 + L.length - 1; made.set(k, i); return i; };
  for (let t = 0; t < m.I.length; t += 3) {
    const q = [m.I[t], m.I[t + 1], m.I[t + 2]]; if (of && !of(t)) { I.push(...q); continue; } const v = q.map(F), up = v.map(x => x > 0); if (up.every(Boolean)) { I.push(...q); continue; } if (!up.some(Boolean)) continue;
    const poly = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (up[i]) poly.push(q[i]); if (up[i] !== up[j]) poly.push(mid(q[i], q[j], v[i], v[j])); } for (let i = 1; i + 1 < poly.length; i++) I.push(poly[0], poly[i], poly[i + 1]);
  }
  addVerts(m, L); m.I = Uint32Array.from(I); return new Set(L.map((_, i) => n0 + i));
}
const spots = m => { const key = new Map(), id = new Int32Array(m.P.length / 3); for (let i = 0; i < id.length; i++) { const k = [0, 1, 2].map(c => m.P[i * 3 + c].toFixed(3)).join(); if (!key.has(k)) key.set(k, i); id[i] = key.get(k); } return id; };   // vertices at the same place count as one
function reNormal(m, which) { const id = spots(m), A = new Map(); for (let t = 0; t < m.I.length; t += 3) { const q = [m.I[t], m.I[t + 1], m.I[t + 2]], p = q.map(i => [...m.P.slice(i * 3, i * 3 + 3)]), n = cross(sub(p[1], p[0]), sub(p[2], p[0])); for (const i of q) A.set(id[i], add(A.get(id[i]) || [0, 0, 0], n)); } for (let i = 0; i < id.length; i++) if (which(i, id[i]) && A.has(id[i])) m.N.set(norm(A.get(id[i])), i * 3); }
// the head of a body goes: whole pieces of the picture, but not the collar; what is left of the skin ends just above the collar's rim
function headOff(b, white, rimTop, ax, hi) {
  const f = pieces(b), n = new Map(); for (let t = 0; t < b.I.length; t += 3) { const r = f(b.I[t]), e = n.get(r) || [0, 0], k = b.W[b.I[t]][0][0]; e[0]++; if (k === RB.head || k === RB.neck) e[1]++; n.set(r, e); }
  dropTris(b, t => { const e = n.get(f(b.I[t])); return e[1] > e[0] * 0.6 && !(triMid(b, t)[1] < hi && [triCol(b, t), ...[0, 1, 2].map(c => vtxCol(b, b.I[t + c]))].some(white)); });
  clip(b, p => { const x = p[0] - ax[0], z = p[2] - ax[1]; return p[1] < 140 || Math.hypot(x, z) > 9.5 && p[1] < hi ? 1 : ringAt(rimTop, angOf(x, z)) + 0.35 - p[1]; });
}
/* The neck of a head scan: its own collar and shoulders go, the skin is cut along low[] (12 heights round the neck), drawn in to
   slip inside the collar of the other body (rim[]: 12 radii at height top, round bx) and carried on downwards out of sight */
function neckOnly(h, isCloth, low, rim, top, ax, bx) {
  const A = p => angOf(p[0] - ax[0], p[2] - ax[1]), R = p => Math.hypot(p[0] - ax[0], p[2] - ax[1]);
  dropTris(h, t => { const p = triMid(h, t); return p[1] < top - 14 || (p[1] < top - 4.5 && R(p) > 11) || (p[1] < top + 8 && isCloth(triCol(h, t), p)); });
  clip(h, p => p[1] > top + 9 ? 1 : p[1] - ringAt(low, A(p)));
  { // scraps of the old collar that hang on nothing go
    const id = spots(h), par = Int32Array.from(id), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }; for (let i = 0; i < par.length; i++) par[i] = id[i]; for (let t = 0; t < h.I.length; t += 3) { par[f(id[h.I[t]])] = f(id[h.I[t + 1]]); par[f(id[h.I[t + 1]])] = f(id[h.I[t + 2]]); }
    const hi = new Map(); for (let t = 0; t < h.I.length; t += 3) { const r = f(id[h.I[t]]); hi.set(r, Math.max(hi.has(r) ? hi.get(r) : -1e9, h.P[h.I[t] * 3 + 1])); } dropTris(h, t => hi.get(f(id[h.I[t]])) < top + 7);
  }
  const pull = p => { const k = 1 - Math.max(0, Math.min(1, (p[1] - top) / 6)), r = R(p), w = k * k * (3 - 2 * k), want = ringAt(rim, A(p)) - 0.35, q = want / r; return [p[0] + (bx[0] + (p[0] - ax[0]) * q - p[0]) * w, p[1], p[2] + (bx[1] + (p[2] - ax[1]) * q - p[2]) * w]; };
  for (let i = 0; i < h.P.length; i += 3) { const p = [h.P[i], h.P[i + 1], h.P[i + 2]]; if (p[1] > top + 6 || R(p) > 9) continue; const k = Math.max(0, Math.min(1, (h.N[i + 1] + 0.72) / 0.36)), q = pull(p); h.P.set(p.map((v, c) => v + (q[c] - v) * k), i); }   // (not the underside of the jaw)
  // the open edge of the neck goes 6 cm further down
  const id = spots(h), E = new Map(); for (let t = 0; t < h.I.length; t += 3) for (let c = 0; c < 3; c++) { const a = h.I[t + c], b = h.I[t + (c + 1) % 3], k = id[a] < id[b] ? id[a] + ',' + id[b] : id[b] + ',' + id[a]; E.has(k) ? E.set(k, null) : E.set(k, [a, b]); }
  const skin = []; for (let i = 0; i < h.P.length / 3; i++) { const p = [...h.P.slice(i * 3, i * 3 + 3)], c = vtxCol(h, i); if (p[1] > top - 6 && p[1] < top + 6 && R(p) < 9 && isSkin(...c) && c[0] > 95) skin.push([p, i]); }
  const like = v => { if (isSkin(...texel(h, ...v.u))) return v.u; let bd = 1e9, bi = 0; for (const [p, i] of skin) { const d = (p[0] - v.p[0]) ** 2 + (p[1] - v.p[1]) ** 2 + (p[2] - v.p[2]) ** 2; if (d < bd) { bd = d; bi = i; } } return [...h.U.slice(bi * 2, bi * 2 + 2)]; };
  const I = [], L = [], n0 = h.P.length / 3; for (const e of E.values()) { if (!e) continue; const [a, b] = e.map(i => vert(h, i)); if (a.p[1] > top + 5 || b.p[1] > top + 5 || R(a.p) > 9 || R(b.p) > 9) continue; const o = n0 + L.length, own = [a, b].every(v => isSkin(...texel(h, ...v.u))) && Math.hypot(a.u[0] - b.u[0], a.u[1] - b.u[1]) < 0.02, one = like(a); for (const v of [a, b]) { const u = own ? v.u : one, n = norm([v.p[0] - bx[0], 0, v.p[2] - bx[1]]); L.push({ ...v, u, n }, { ...v, u, n, p: [bx[0] + (v.p[0] - bx[0]) * 0.9, Math.min(v.p[1] - 1, top - 8), bx[1] + (v.p[2] - bx[1]) * 0.9] }); } I.push(o + 2, o, o + 1, o + 2, o + 1, o + 3); }
  addVerts(h, L); h.I = Uint32Array.from([...h.I, ...I]);
}
// the photo's skin takes the tone of the other scan's skin: f = per channel
const skinTone = (m, y0, y1, ax) => { const s = [0, 0, 0]; let n = 0; for (let t = 0; t < m.I.length; t += 3) { const p = triMid(m, t), c = triCol(m, t); if (p[1] < y0 || p[1] > y1 || Math.hypot(p[0] - ax[0], p[2] - ax[1]) > 9 || !isSkin(...c) || c[0] < 120) continue; const a = len(cross(sub([...m.P.slice(m.I[t + 1] * 3, m.I[t + 1] * 3 + 3)], p), sub([...m.P.slice(m.I[t + 2] * 3, m.I[t + 2] * 3 + 3)], p))); for (let c2 = 0; c2 < 3; c2++) s[c2] += c[c2] * a; n += a; } return s.map(v => v / n); };
const skinPart = (r, g, b) => { const k = Math.max(0, Math.min(1, (r - b - 26) / 30)); return r > g && g >= b - 4 ? k * k * (3 - 2 * k) : 0; };
function toneSkin(d, f, from = 0, to = d.length) { for (let o = from; o < to; o += 3) { const k = skinPart(d[o], d[o + 1], d[o + 2]); if (k > 0) for (let c = 0; c < 3; c++) d[o + c] = Math.max(0, Math.min(255, Math.round(d[o + c] * (1 + (f[c] - 1) * k)))); } }
/* a woman: mei's head on claudia's blouse. Claudia's ponytail lies on the back of the blouse (it is one surface with it): there
   the back is drawn smooth from the cloth round it, in the mesh and in the picture (b.paint: texels to take from the cloth) */
function makeLan(M) {
  const h = copyMesh(M.mei), b = copyMesh(M.claudia), ax = [0, 0], TOP = 157, rim = [5.4, 4.8, 4.7, 4.4, 4.3, 4.35, 4.4, 4.5, 4.7, 5, 5.6, 5.8]; move(h, I3, 1, [0, 0, 0], [-29, 13.3, -34.8]);
  const f1 = skinTone(h, 158, 176, ax), f0 = skinTone(M.claudia, 158, 176, ax); b.tone = f1.map((v, i) => +(v / f0[i]).toFixed(3));
  neckOnly(h, (c, p) => p[1] < TOP + 3.4 ? !isSkin(...c) || c[0] < 85 : c[2] > c[0] - 14 && c[0] > 80, [147.5, 150.4, 153.6, 157.4, 160.3, 160.4, 160.4, 160.3, 159.5, 156.2, 152.6, 147.8], rim, TOP, ax, ax);
  headOff(b, c => Math.min(...c) > 120 && c[0] - c[2] < 30, [152.6, 155, 156.2, 157, 170, 170, 170, 157, 157.2, 157, 155.2, 152.4], ax, TOP + 2);
  const hair = c => c[0] - c[2] > 22, back = p => p[2] < -1 && Math.abs(p[0]) < 9 && p[1] > 132;
  // the picture first (its texels are found through the mesh as it is)
  const bad = new Uint8Array(TS * TS), own = new Uint8Array(TS * TS); raster(b, (o, t) => { const p = triMid(b, t); if (!back(p)) return; own[o] = 1; if (hair([b.px[o * 3], b.px[o * 3 + 1], b.px[o * 3 + 2]])) bad[o] = 1; }, 0.8);
  { let c = bad; for (let it = 0; it < 4; it++) { const e = Uint8Array.from(c); for (let y = 1; y < TS - 1; y++) for (let x = 1; x < TS - 1; x++) { const o = y * TS + x; if (own[o] && (c[o - 1] || c[o + 1] || c[o - TS] || c[o + TS])) e[o] = 1; } c = e; } b.paint = { bad: c, own }; }
  const hv = new Uint8Array(b.P.length / 3); for (let t = 0; t < b.I.length; t += 3) if (back(triMid(b, t)) && [0, 1, 2].some(c => hair(vtxCol(b, b.I[t + c]))) ) for (let c = 0; c < 3; c++) hv[b.I[t + c]] = 1;
  const isB = t => back(triMid(b, t)); b.hv = hv; const cut = clip(b, p => TOP - p[1], isB);
  // free: under the hair; the cut edge lies on the collar's rim
  const id = spots(b), nv = b.P.length / 3, free = new Uint8Array(nv); for (let i = 0; i < hv.length; i++) if (hv[i]) free[id[i]] = 1; for (const i of cut) { const p = [...b.P.slice(i * 3, i * 3 + 3)]; if (Math.hypot(p[0], p[2]) > 5.5) free[id[i]] = 2; }
  const nb = new Map(); for (let t = 0; t < b.I.length; t += 3) for (let c = 0; c < 3; c++) { const p = id[b.I[t + c]], q = id[b.I[t + (c + 1) % 3]]; if (!nb.has(p)) nb.set(p, new Set()); if (!nb.has(q)) nb.set(q, new Set()); nb.get(p).add(q); nb.get(q).add(p); }
  for (let i = 0; i < nv; i++) if (id[i] === i && free[i] === 2) { const x = Math.max(-3.4, Math.min(3.4, b.P[i * 3] * 0.62)), r = ringAt(rim, angOf(x, -4)); b.P.set([x, TOP, -Math.sqrt(r * r - x * x)], i * 3); }
  const F = []; for (let i = 0; i < nv; i++) if (id[i] === i && free[i] === 1 && nb.has(i)) F.push(i);
  for (let it = 0; it < 400; it++) for (const i of F) { let s = [0, 0, 0], n = 0; for (const j of nb.get(i)) { s = add(s, [b.P[j * 3], b.P[j * 3 + 1], b.P[j * 3 + 2]]); n++; } b.P.set(mulS(s, 1 / n), i * 3); }
  for (let i = 0; i < nv; i++) if (id[i] !== i) for (let c = 0; c < 3; c++) b.P[i * 3 + c] = b.P[id[i] * 3 + c];
  const near = new Set(F); for (const i of F) for (const j of nb.get(i)) near.add(j); reNormal(b, (i, k) => near.has(k) || near.has(id[i]));
  return { h, b };
}
// the same painting on a picture of any size: the cloth round the hair spreads over it
function paintBack(d, W, pt) { const k = TS / W, at = o => (Math.floor((o / W | 0) * k)) * TS + Math.floor(o % W * k); bleed(d, W, o => { const q = at(o); return pt.own[q] && !pt.bad[q]; }, 0, 0, W, W, o => pt.bad[at(o)]); }
function makeTuan(M) {
  const h = copyMesh(M.dennis), b = copyMesh(M.eric), pts = (m, y0, f) => { const L = []; for (let i = 0; i < m.P.length; i += 3) if (m.P[i + 1] > y0 && (!f || f(i / 3))) L.push([m.P[i], m.P[i + 1], m.P[i + 2]]); const st = Math.max(1, L.length / 1100 | 0); return L.filter((_, i) => i % st === 0); };
  const F = fitHead(pts(h, 161), pts(M.nathan, 160.5, i => M.nathan.W[i][0][0] === RB.head), 0.5, -0.2); move(h, F.R, F.s, F.c, F.t); console.log('dennis head: scale', F.s.toFixed(3), 'turn', F.R.map(v => +v.toFixed(2)).join());
  move(h, I3, 1, [0, 0, 0], sub(M.eric.J.head, M.nathan.J.head));   // nathan and eric are the same height; line up the necks
  const ax = [0.6, -2.2], bx = [-0.5, 0], f1 = skinTone(h, 163, 180, ax), f0 = skinTone(M.eric, 163, 180, bx); b.tone = f1.map((v, i) => +(v / f0[i]).toFixed(3));
  neckOnly(h, (c, p) => p[1] < 164.5 && !(c[0] - c[2] > 20), M.lowT || [156, 156, 157, 158.6, 160.4, 162.6, 163.4, 163, 161.4, 159.6, 157.6, 156.4], [5.6, 5.7, 5.6, 5.4, 5.3, 5.3, 5.4, 5.6, 5.8, 6, 6, 5.8], 161, ax, bx);
  headOff(b, c => !isSkin(...c) && c[0] - c[2] < 26, [159.3, 160.3, 161.3, 161.9, 162.2, 162.4, 162.4, 162.2, 161.7, 160.6, 159.6, 159.2], bx, 163.9);
  return { h, b };
}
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

// (the original pictures have badges and holes on the jeans)
const MARKS = { manuel: [[[331.5, 36.5, 355.5, 64.5, 1], [297, 44, 328, 74]], [[209.5, 228, 255.5, 272, 1], [167, 245, 207, 266]], [[186, 117.5, 211, 143], [214, 122, 232, 142]]], sophia: [[[317.5, 35, 339, 52, 1], [287, 32, 311, 56]]] };
const OPT = {
  nathan: { hang: true, fix: (px, lab) => { for (let o = 0; o < TS * TS; o++) if (lab[o] === 3) { const r = px[o * 3], g = px[o * 3 + 1], b = px[o * 3 + 2]; if (Math.min(r, g, b) > 105) px[o * 3] = px[o * 3 + 1] = px[o * 3 + 2] = 34; } } },   // plain black shoes
  sophia: { hang: true, shirt: (r, g, b) => b > 140, near: 90, pale: 0.32, pink: 62, sure: 1 },
  manuel: { hang: true, near: 400, spot: 260, force: [[0, 0, 62, 62, 1]] },   // force: a dark fold of the shirt that looks like jeans
  eric: { shirt: (r, g, b) => b > 150, near: 84, nearArm: 150, cuff: 6 }, carla: { band: 111.5, calm: 2, near: 95, top: 150.5, cuff: 4 }, claudia: { waist: 4, shirt: (r, g, b) => b > 150, cuff: 6, sure: 1 },
};

if (require.main !== module) module.exports = { ROOT, RIG, RB, NB, bones, bleed, sub, add, mulS, dot, cross, len, norm, avg };   // tools/make-zombie.js works with the same skeleton
else (async () => {
  const { MeshoptSimplifier: MS } = await import(require.resolve('meshoptimizer').replace(/index\.js$/, 'meshopt_simplifier.js')); await MS.ready;
  const NAMES = ['nathan', 'sophia', 'manuel', 'eric', 'carla', 'claudia', 'mei', 'dennis'], M = {};
  for (const n of NAMES) { M[n] = load(n); await picture(M[n]); }
  M_ = M; axes(M.mei, (x, y, z) => [y, z, x]); axes(M.dennis, (x, y, z) => [x, z, -y]);
  for (const n of NAMES.slice(0, 6)) { const m = M[n], on = m.cov = new Uint8Array(TS * TS); raster(m, o => { on[o] = 1; }, 0.8); if (MARKS[n]) heal(m.px, TS, MARKS[n], o => on[o]); masks(m, OPT[n]); }
  // lan and tuan: a body and a head of two scans; the body gets a picture of its own (skin in the tone of the face, no ponytail)
  const TILES = ['nathan', 'sophia', 'manuel', 'eric', 'carla', 'claudia', 'lan', 'tuan'];
  for (const [n, mk, body, head] of [['lan', makeLan, 'claudia', 'mei'], ['tuan', makeTuan, 'eric', 'dennis']]) {
    const { h, b } = mk(M), px = Buffer.from(M[body].px), n0 = b.P.length / 3; if (b.paint) paintBack(px, TS, b.paint); toneSkin(px, b.tone); Object.assign(b, { px, name: body, scan: body, head }); masks(b, OPT[body]);
    // a spot of the picture that no triangle uses: there is never any dye there (the head points at it)
    const free = new Int32Array(TS * TS); let best = 0; for (let y = 1; y < TS; y++) for (let x = 1; x < TS; x++) { const o = y * TS + x; if (b.cov[o]) continue; free[o] = Math.min(free[o - 1], free[o - TS], free[o - TS - 1]) + 1; if (free[o] > free[best]) best = o; } const s = free[best] >> 1; b.bare = [(best % TS - s + 0.5) / TS, ((best / TS | 0) - s + 0.5) / TS]; console.log(n, 'tone', b.tone.join(), 'free spot', free[best]);
    graft(b, h); M[n] = b;
  }
  const LIST = [['nathan', 0], ['manuel', 0], ['eric', 0], ['tuan', 0], ['sophia', 1], ['carla', 1], ['claudia', 1], ['lan', 1]], out = [], HEADS = [];
  for (const [n, fem] of LIST) {
    const m = M[n], nv = m.P.length / 3, { A, fin, g, rt, hk } = bones(m.J), isH = i => m.tile2 !== undefined && i >= m.tile2, scanOf = i => isH(i) ? m.head : n, slot = TILES.indexOf(n);
    const hpx = await headAtlas(m, scanOf); HEADS.push(hpx); const hi = out.length;
    for (let t = 0; t < m.I.length; t += 3) { const q = [m.I[t], m.I[t + 1], m.I[t + 2]]; if (m.mat[q[0]] % 4 === 0 && (isSkin(...triCol(m, t)) || q.some(i => isSkin(...vtxCol(m, i))))) for (const i of q) if (!m.mat[i]) m.mat[i] = 4; }   // bare arms, necks and ankles in the picture of the clothes
    // simpler meshes; the head and hands count more, so faces keep their shape
    const Q = new Float32Array(nv * 3), AT = new Float32Array(nv * 5), H = m.J.head;
    for (let i = 0; i < nv; i++) { const wh = m.W[i].reduce((s, w) => s + (w[0] === RB.head ? w[1] : 0), 0), k = 1 + 1.3 * wh; for (let c = 0; c < 3; c++) { Q[i * 3 + c] = H[c] + (m.P[i * 3 + c] - H[c]) * k; AT[i * 5 + c] = m.N[i * 3 + c]; } AT[i * 5 + 3] = m.U[i * 2]; AT[i * 5 + 4] = m.U[i * 2 + 1]; }
    const lods = []; let src = m.I;
    for (const [tri, w] of [[9000, 0.3], [3600, 0.25], [1300, 0.2], [420, 0.1]]) { const [ix, err] = MS.simplifyWithAttributes(src, Q, 3, AT, 5, [w, w, w, 0.5, 0.5], null, tri * 3, 1, tri < 1000 ? ['Permissive'] : []); lods.push(ix); src = ix; }
    const used = new Map(), order = []; for (const L of lods) for (const i of L) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
    const V = Buffer.alloc(order.length * 28);
    order.forEach((i, o) => {
      const q = o * 28; for (let c = 0; c < 3; c++) V.writeInt16LE(Math.round(m.P[i * 3 + c] * 150), q + c * 2);
      const nn = norm([m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]); for (let c = 0; c < 3; c++) V.writeInt8(Math.round(nn[c] * 127), q + 8 + c);
      V[q + 11] = m.mat[i]; if (m.mat[i] && m.mat[i] < 4) { V.writeUInt16LE(Math.round((hi % 4 + m.U2[i * 2]) / 4 * 65535), q + 24); V.writeUInt16LE(Math.round(((hi >> 2) + m.U2[i * 2 + 1]) / 2 * 65535), q + 26); }   // 24: place in the atlas of heads; 11: 1 skin, 2 eye, 3 hair, 4 skin in the picture of the body
      const uv = isH(i) ? m.bare : [m.U[i * 2], m.U[i * 2 + 1]], u = (slot % 4 + Math.max(0.001, Math.min(0.999, uv[0]))) / 4, v = ((slot >> 2) + Math.max(0.001, Math.min(0.999, uv[1]))) / 2; V.writeUInt16LE(Math.round(u * 65535), q + 12); V.writeUInt16LE(Math.round(v * 65535), q + 14);
      const w = m.W[i].slice(0, 4), s = w.reduce((a, b) => a + b[1], 0); let left = 255; w.forEach((e, c) => { const x = c === w.length - 1 ? left : Math.min(left, Math.round(e[1] / s * 255)); left -= x; V[q + 16 + c] = e[0]; V[q + 20 + c] = x; });
    });
    let y0 = 1e9, y1 = -1e9; for (const i of order) { y0 = Math.min(y0, m.P[i * 3 + 1]); y1 = Math.max(y1, m.P[i * 3 + 1]); }
    out.push({ name: n, fem, nv: order.length, h: +(y1 * g * RIG.scale).toFixed(2), sole: +(y0 * g * RIG.scale).toFixed(2), bt: slot, fold: m.fold, A, fin, rt, hk, v: V.toString('base64'), l: lods.map(L => Buffer.from(Uint16Array.from([...L].map(i => used.get(i))).buffer).toString('base64')) });
    console.log(n, 'verts', order.length, 'tris', lods.map(l => l.length / 3).join('/'), 'height', out[out.length - 1].h, 'sole', out[out.length - 1].sole);
  }
  // the atlas: 4 x 2 pictures
  const comp = async (get, sz, q) => { const L = []; for (let i = 0; i < 8; i++) L.push({ input: await sharp(get(M[TILES[i]]), { raw: { width: TS, height: TS, channels: 3 } }).resize(sz, sz).png().toBuffer(), left: i % 4 * sz, top: (i >> 2) * sz }); return sharp({ create: { width: sz * 4, height: sz * 2, channels: 3, background: '#000' } }).composite(L).webp(q ? { quality: q, effort: 6, smartSubsample: true } : { lossless: true, effort: 6 }).toBuffer(); };
  // the empty parts of the pictures (the scan's watermark pattern) take the colour of the nearest cloth
  for (const n of TILES) { const m = M[n], ok = o => m.cov[o]; bleed(m.px, TS, ok); bleed(m.mask, TS, ok); if (m.bare) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const o = ((m.bare[1] * TS | 0) + y) * TS + (m.bare[0] * TS | 0) + x; m.mask.fill(0, o * 3, o * 3 + 3); } }
  const tex = await comp(m => m.px, 1024, 78), mask = await comp(m => m.mask, 1024, 0);
  if (OUT) { await sharp(tex).png().toFile(OUT + '/tex.png'); await sharp(mask).png().toFile(OUT + '/mask.png'); }
  const js = `/* =====================================================================
   3o-people.js: realistic people (skinned meshes and their photo atlas), made by tools/make-people.js (do not edit by hand)
   Based on free sample scans by Renderpeople (sketchfab.com/renderpeople), CC BY 4.0, changed: fewer triangles, smaller
   pictures, clothes masks. Credited in the THÔNG TIN screen. Drawn by 3w-people.js.
   ===================================================================== */
const RPD = ${JSON.stringify({ tex: 'data:image/webp;base64,' + tex.toString('base64'), mask: 'data:image/webp;base64,' + mask.toString('base64'), m: out })};
`;
  fs.writeFileSync(path.join(ROOT, 'src/3o-people.js'), js); console.log('picture', tex.length >> 10, 'KB, mask', mask.length >> 10, 'KB, file', js.length >> 10, 'KB');
  // heads, weaves
  const q64 = b => 'data:image/webp;base64,' + b.toString('base64'), LH = []; for (let i = 0; i < 8; i++) LH.push({ input: await sharp(HEADS[i], { raw: { width: FT, height: FT, channels: 3 } }).png().toBuffer(), left: i % 4 * FT, top: (i >> 2) * FT });
  const headT = await sharp({ create: { width: FT * 4, height: FT * 2, channels: 3, background: '#000' } }).composite(LH).webp({ quality: 84, effort: 6 }).toBuffer();
  const F = []; for (const [n, b, a] of [['nathan', [0.03, 0.05, 0.12, 0.4], 34], ['manuel', [0.05, 0.03, 0.2, 0.2], 34], ['claudia', [0.04, 0.06, 0.1, 0.2], 30]]) F.push(await weave(n, b, a));
  const fb = Buffer.alloc(512 * 512 * 3); for (let i = 0; i < 512 * 512; i++) for (let c = 0; c < 3; c++) fb[i * 3 + c] = F[c][i];
  const fab = await sharp(fb, { raw: { width: 512, height: 512, channels: 3 } }).webp({ quality: 86, effort: 6, smartSubsample: true }).toBuffer(), fabP = await sharp(fb, { raw: { width: 512, height: 512, channels: 3 } }).png().toBuffer();
  if (OUT) { fs.writeFileSync(OUT + '/heads.webp', headT); fs.writeFileSync(OUT + '/fab.png', fabP); }
  const note = '   Made by tools/make-people.js (do not edit by hand) from free sample scans by Renderpeople (sketchfab.com/renderpeople),\n   CC BY 4.0, changed. Drawn by 3w-people.js.\n   ===================================================================== */\n', line = '/* =====================================================================\n';
  fs.writeFileSync(path.join(ROOT, 'src/3o2-matdata.js'), line + '   3o2-matdata.js: heads and hands of the people in sharp pictures, and cloth weaves (r denim, g knit, b woven cotton).\n' + note + `const RPH = ${JSON.stringify({ tex: q64(headT), fab: 'data:image/png;base64,' + fabP.toString('base64') })};\n`);
  // clothes at twice the size, one picture per body (CAO only)
  const HS = 2048, hd = {};
  for (const n of TILES) {
    const m = M[n], b = Buffer.from(await sharp(big(m.name), { limitInputPixels: false }).removeAlpha().resize(HS, HS, { kernel: 'lanczos3' }).sharpen({ sigma: 0.7, m1: 0.5, m2: 1.2 }).raw().toBuffer());
    const good = o => m.cov[(o / HS >> 1) * TS + (o % HS >> 1)]; if (MARKS[n]) heal(b, HS, MARKS[n], good); if (m.paint) paintBack(b, HS, m.paint); if (m.tone) toneSkin(b, m.tone);
    if (n === 'nathan') for (let o = 0; o < HS * HS; o++) if (m.lab[(o / HS >> 1) * TS + (o % HS >> 1)] === 3 && Math.min(b[o * 3], b[o * 3 + 1], b[o * 3 + 2]) > 105) b[o * 3] = b[o * 3 + 1] = b[o * 3 + 2] = 34;
    bleed(b, HS, good);
    const w = await sharp(b, { raw: { width: HS, height: HS, channels: 3 } }).webp({ quality: 80, effort: 6 }).toBuffer(); hd[TILES.indexOf(n)] = q64(w); if (OUT) fs.writeFileSync(OUT + '/ao-' + n + '.webp', w); console.log('clothes', n, w.length >> 10, 'KB');
  }
  fs.writeFileSync(path.join(ROOT, 'src/3o3-aohd.js'), line + '   3o3-aohd.js: the clothes of the people at twice the size, loaded only at the CAO graphics level.\n' + note + `const RPHD = ${JSON.stringify(hd)};\n`);
  console.log('heads', headT.length >> 10, 'KB, weaves', fabP.length >> 10, 'KB');
})();
