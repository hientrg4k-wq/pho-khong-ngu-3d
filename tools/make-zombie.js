#!/usr/bin/env node
/* Makes src/3o4-zomdata.js: the zombies of the game (skinned meshes + one photo atlas with alpha for hair and torn hems).
   Run:  NODE_PATH=<dir with node_modules: sharp, meshoptimizer> node tools/make-zombie.js <dir with z1.glb, z2.glb, z3.glb> [dir for test pictures]

   Source: "Zombie (Male 1)" f40dda49…, "Zombie (Female 1)" ce037bf3…, "Zombie (Type Female 2)" d0f13665… by martinezequielgorno
   on Sketchfab, CC BY 4.0 (credited in the THÔNG TIN screen). They stand with their arms out and have no skeleton: the places of
   the joints are measured by hand (JO below, cm), the weights of every point come from where it lies between them (weigh).
   Changes made: the body under the clothes is gone, fewer triangles, all pictures packed into one, folds and wounds of the
   relief pictures painted into the colours, skin greyer. Drawn by 3w3-zombie.js on the game's skeleton, like the people. */
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const { ROOT, RIG, RB, bones, sub, add, mulS, dot, cross, len, norm } = require('./make-people.js');
const DIR = process.argv[2], OUT = process.argv[3], TS = 1024; sharp.cache(false);
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- joints (cm; x to the zombie's left, y up, z ahead); the right side mirrors the left ---------- */
const JO = [
  { hip: [0, 95, 0], spine_01: [0, 107, -1], spine_02: [0, 121, -2], spine_03: [0, 135, -3], neck: [0, 149.5, -3], head: [0, 157.5, 1],
    shoulder: [2.5, 145, -2.5], upperarm: [17, 143, -4], lowerarm: [45, 141.5, -5], hand: [71, 140.5, -6],
    index_01: [80.5, 139.8, -2.4], middle_01: [81.5, 139.8, -4.7], ring_01: [81, 139.5, -7], pinky_01: [79.5, 139, -9], index_02: [85.7, 139.4, -2.4], middle_02: [86.8, 139.4, -4.9], ring_02: [86.2, 139, -7.2], pinky_02: [84, 138.5, -9], thumb_02: [78.8, 138.2, 1], thumb_t: [84, 136, 4],
    upperleg: [9, 92, 0], lowerleg: [10, 49, -1], foot: [9.5, 8.5, -6], ball: [10, 2, 7] },
  { hip: [0, 95, 0], spine_01: [0, 106, -1], spine_02: [0, 118.5, -2], spine_03: [0, 132, -3], neck: [0, 146.5, -3], head: [0, 154.5, 0.5],
    shoulder: [2.2, 142, -3], upperarm: [15, 140, -4.5], lowerarm: [41, 139.3, -5], hand: [65, 138.7, -5],
    index_01: [73, 138, -2.3], middle_01: [73.8, 138, -4.5], ring_01: [73.3, 138, -6.9], pinky_01: [72.3, 137.7, -8.9], index_02: [77.5, 137.5, -2], middle_02: [78.4, 137.5, -4.6], ring_02: [77.7, 137.4, -7.2], pinky_02: [76, 137.2, -9.4], thumb_02: [71, 135.5, 1], thumb_t: [74, 134.3, 2.5],
    upperleg: [8.5, 93, -1], lowerleg: [8.8, 49, -4.5], foot: [8, 8.5, -7], ball: [8.5, 2, 5] },
  { hip: [0, 95, 0], spine_01: [0, 107, -1], spine_02: [0, 120, -2], spine_03: [0, 134, -3], neck: [0, 148.5, -3], head: [0, 156.5, 1],
    shoulder: [2.4, 143.5, -3], upperarm: [15.5, 142, -4.5], lowerarm: [43, 141.5, -5], hand: [68.5, 141, -5.5],
    index_01: [78, 139.5, -2.3], middle_01: [78.8, 139.5, -4.6], ring_01: [78.3, 139.3, -7], pinky_01: [77, 139, -9.2], index_02: [83, 138.8, -1.9], middle_02: [84, 138.8, -4.8], ring_02: [83.2, 138.6, -7.5], pinky_02: [81.5, 138.3, -9.8], thumb_02: [76, 136.5, 1], thumb_t: [80, 134.8, 3],
    upperleg: [9.5, 93, 0], lowerleg: [10, 48, -3.5], foot: [8.5, 9, -6], ball: [8.8, 2, 5] },
];
const PARTS = ['Body', 'material', 'Bottom', 'Hair', 'Shoes'];   // skin, shirt, trousers, hair, sandals

/* ---------- reading ---------- */
async function load(k) {
  const b = fs.readFileSync(path.join(DIR, `z${k + 1}.glb`)), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n).toString()), bin = b.slice(28 + n);
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], S = { 5123: 2, 5125: 4, 5126: 4 }[a.componentType], st = v.byteStride || N * S, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float64Array(a.count * N);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < N; c++) { const q = o + i * st + c * S; out[i * N + c] = a.componentType === 5126 ? bin.readFloatLE(q) : a.componentType === 5125 ? bin.readUInt32LE(q) : bin.readUInt16LE(q); } return out; };
  const pic = async t => { if (!t) return null; const im = j.images[j.textures[t.index].source], v = j.bufferViews[im.bufferView], r = await sharp(bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: r.data, w: r.info.width, h: r.info.height }; };
  const m = { P: [], N: [], U: [], I: [], part: [], px: [], nor: [] };
  for (const q of j.meshes) for (const p of q.primitives) {
    const mt = j.materials[p.material], e = PARTS.indexOf(mt.name), P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), U = acc(p.attributes.TEXCOORD_0), I = acc(p.indices), o = m.part.length;
    for (let i = 0; i < P.length; i += 3) { m.P.push(P[i], P[i + 2], -P[i + 1]); m.N.push(N[i], N[i + 2], -N[i + 1]); m.part.push(e); } for (const u of U) m.U.push(u); for (const i of I) m.I.push(i + o);
    m.px[e] = await pic(mt.pbrMetallicRoughness.baseColorTexture); m.nor[e] = await pic(mt.normalTexture);
  }
  // the eyeballs: two balls of 760 triangles
  { const nv = m.part.length, par = Int32Array.from({ length: nv }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, ky = new Map(), n = new Map(); m.ball = new Uint8Array(nv); m.eye = [];
    for (const i of m.I) { if (m.part[i]) continue; const q = [0, 1, 2].map(c => m.P[i * 3 + c].toFixed(3)).join(); if (ky.has(q)) par[f(i)] = f(ky.get(q)); else ky.set(q, i); } for (let t = 0; t < m.I.length; t += 3) if (!m.part[m.I[t]]) { par[f(m.I[t])] = f(m.I[t + 1]); par[f(m.I[t + 1])] = f(m.I[t + 2]); }
    for (let t = 0; t < m.I.length; t += 3) if (!m.part[m.I[t]]) { const r = f(m.I[t]); n.set(r, (n.get(r) || 0) + 1); }
    for (const [r, c] of n) if (c === 760) { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const i of m.I) if (!m.part[i] && f(i) === r) { m.ball[i] = 1; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], m.P[i * 3 + a]); hi[a] = Math.max(hi[a], m.P[i * 3 + a]); } } const e = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] + 0.2]; if (hi[2] > 8) m.eye.push(e.map(v => +v.toFixed(2))); }   // (one eye of the second is gone: that socket stays dark)
  }
  m.J = {}; for (const [q, v] of Object.entries(JO[k])) { if (v[0] === 0) m.J[q] = v; else { m.J[q + '_l'] = v; m.J[q + '_r'] = [-v[0], v[1], v[2]]; } }
  return m;
}
/* ---------- the body where cloth lies over it goes ---------- */
function undress(m) {
  const { P, N, I, part } = m, C = [], key = (x, y, z) => x + 64 * (y + 64 * z), G = new Map(), CS = 6, at = v => Math.floor((v + 100) / CS), pt = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  for (let t = 0; t < I.length; t += 3) if (part[I[t]] === 1 || part[I[t]] === 2 || part[I[t]] === 4) {
    const q = [pt(I[t]), pt(I[t + 1]), pt(I[t + 2])], k = C.push(q) - 1, lo = [0, 1, 2].map(c => at(Math.min(q[0][c], q[1][c], q[2][c]))), hi = [0, 1, 2].map(c => at(Math.max(q[0][c], q[1][c], q[2][c])));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const e = key(x, y, z); if (!G.has(e)) G.set(e, []); G.get(e).push(k); }
  }
  const hit = (o, d, far) => { const seen = new Set(); for (let s = 0; s <= far + CS; s += CS / 2) { const e = G.get(key(at(o[0] + d[0] * Math.min(s, far)), at(o[1] + d[1] * Math.min(s, far)), at(o[2] + d[2] * Math.min(s, far)))); if (e) for (const k of e) { if (seen.has(k)) continue; seen.add(k);
    const [a, b, c] = C[k], e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), q = dot(e1, h); if (Math.abs(q) < 1e-9) continue; const f = 1 / q, s1 = sub(o, a), u = f * dot(s1, h); if (u < 0 || u > 1) continue; const r = cross(s1, e1), v = f * dot(d, r); if (v < 0 || u + v > 1) continue; const t = f * dot(e2, r); if (t > -0.8 && t < far) return true; } } return false; };
  const hid = new Uint8Array(P.length / 3); for (let i = 0; i < hid.length; i++) if (part[i] === 0) { const n = norm([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); if (hit(pt(i), n, 9)) hid[i] = 1; }
  // two rings inside the hems stay
  for (let it = 0; it < 2; it++) { const c = hid.slice(); for (let t = 0; t < I.length; t += 3) if (!(c[I[t]] && c[I[t + 1]] && c[I[t + 2]])) for (let q = 0; q < 3; q++) hid[I[t + q]] = 0; }
  const K = []; for (let t = 0; t < I.length; t += 3) if (!(hid[I[t]] && hid[I[t + 1]] && hid[I[t + 2]])) K.push(I[t], I[t + 1], I[t + 2]); console.log('  under the clothes:', (I.length - K.length) / 3, 'of', I.length / 3, 'triangles gone'); m.I = K;
}
/* ---------- weights ---------- */
function weigh(m) {
  const { J, P, part } = m, nv = part.length; m.W = new Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x), S = x >= 0 ? 'L' : 'R', q = n => J[n + '_l'], w = new Map(), put = (b, v) => { if (v > 0.002) w.set(RB[b], (w.get(RB[b]) || 0) + v); }, pa = part[i];
    if (pa === 3) { m.W[i] = [[RB.head, 1]]; continue; }
    const Sh = q('upperarm'), arm = y > 118 ? ss(-5, 5, ax - (Sh[0] + (Sh[1] - y) * 0.28)) * (1 - ss(2, 7, y - Sh[1] - (ax > 11 ? 9 : 0))) : 0;   // (the ears are not arms)
    if (arm > 0) {   // along the arm
      const el = ss(-4, 4, ax - q('lowerarm')[0]), wr = pa === 0 ? ss(-2.4, 2.4, ax - q('hand')[0]) : 0; put('upper_arm.' + S, arm * (1 - el)); put('forearm.' + S, arm * el * (1 - wr));
      if (wr > 0) {
        const h = arm * el * wr, T = q('thumb_02'), Tt = q('thumb_t'), d = norm(sub(Tt, T)), ix = q('index_01');
        if (z > ix[2] + 1.7 && ax > T[0] - 5) { const k = ss(-1, 1, dot([ax - T[0], y - T[1], z - T[2]], d)); put('th.' + S, h * k); put('hand.' + S, h * (1 - k)); }
        else { let f = 'index', bd = 1e9; for (const n of ['index', 'middle', 'ring', 'pinky']) { const a = q(n + '_01'), b = q(n + '_02'), t = Math.max(0, Math.min(2, (ax - a[0]) / (b[0] - a[0]))), e = Math.abs(z - a[2] - (b[2] - a[2]) * t); if (e < bd) { bd = e; f = n; } } const a = q(f + '_01')[0], b = q(f + '_02')[0], k1 = ss(-1.1, 1.1, ax - a), k2 = ss(-0.8, 0.8, ax - b); put('hand.' + S, h * (1 - k1)); put('f1.' + S, h * k1 * (1 - k2)); put('f2.' + S, h * k2); }
      }
    }
    const rest = 1 - arm;
    if (rest > 0) {
      const U = q('upperleg'), leg = 1 - ss(-9, 7, y - U[1] - (ax - U[0]) * 0.55 + 1), side = y > 78 ? ss(-2.6, 2.6, x) : x > 0 ? 1 : 0;
      if (leg > 0) for (const [T, k] of [['L', side], ['R', 1 - side]]) {
        const h = rest * leg * k; if (h <= 0) continue; const kn = 1 - ss(-5, 5, y - q('lowerleg')[1]), F = q('foot'), an = pa === 2 ? 0 : 1 - ss(-3, 3, y - F[1] - Math.max(-3, (z - F[2])) * 0.5), to = ss(-2.5, 2.5, z - q('ball')[2]);
        put('thigh.' + T, h * (1 - kn)); put('shin.' + T, h * kn * (1 - an)); put('foot.' + T, h * kn * an * (1 - to)); put('toe.' + T, h * kn * an * to);
      }
      const b = rest * (1 - leg); if (b > 0) {
        const Y = n => J[n][1], ch = ['hips', 'spine.001', 'spine.002', 'spine.003'], cut = ['spine_01', 'spine_02', 'spine_03'].map(n => ss(-6, 6, y - Y(n)));
        const nk = ss(-3.5, 3.5, y - Y('neck') + ax * 0.45 - 1), hd = pa === 0 ? ss(-3, 3, y + (z - J.head[2]) * 0.55 - Y('head')) * nk : 0;
        const cl = (1 - hd) * (1 - nk * (ax > 7 ? 0 : 1)) * ss(4, 13, ax) * ss(-15, -1, y - Sh[1]) * 0.85, up = b * (1 - hd) * (1 - cl), tor = up * (1 - nk);
        put('head', b * hd); put('neck', up * nk * (pa === 0 ? 1 : 0.55)); if (pa !== 0) put('spine.003', up * nk * 0.45); put('shoulder.' + S, b * cl);
        for (let k = 0; k < 4; k++) put(ch[k], tor * (k ? cut[k - 1] : 1) * (k < 3 ? 1 - cut[k] : 1));
      }
    }
    m.W[i] = [...w.entries()];
  }
  // smoother over the mesh: a few rounds with the neighbours (points at one place count as one)
  const id = new Int32Array(nv), key = new Map(); for (let i = 0; i < nv; i++) { const k = part[i] + ',' + [0, 1, 2].map(c => P[i * 3 + c].toFixed(2)).join(); if (!key.has(k)) key.set(k, i); id[i] = key.get(k); }
  const nb = new Map(); for (let t = 0; t < m.I.length; t += 3) for (let c = 0; c < 3; c++) { const a = id[m.I[t + c]], b = id[m.I[t + (c + 1) % 3]]; for (const [p, q] of [[a, b], [b, a]]) { if (!nb.has(p)) nb.set(p, new Set()); nb.get(p).add(q); } }
  for (let it = 0; it < 3; it++) { const W2 = new Map(); for (const [i, L] of nb) { const o = new Map(); for (const [b, v] of m.W[i]) o.set(b, v * 0.5); for (const j of L) for (const [b, v] of m.W[j]) o.set(b, (o.get(b) || 0) + v * 0.5 / L.size); W2.set(i, [...o.entries()]); } for (const [i, w] of W2) m.W[i] = w; }
  for (let i = 0; i < nv; i++) { const w = m.W[id[i]].slice().sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, b) => a + b[1], 0); m.W[i] = w.map(e => [e[0], e[1] / s]).filter(e => e[1] > 0.004); }
}
/* ---------- one picture for everything ---------- */
const isBlood = (r, g, b) => ss(18, 58, r - g * 1.12);
function grade(pa, c, k) {   // dead skin: grey-green, the blood dark; k: relief
  let [r, g, b] = c; if (pa === 0) { const bl = isBlood(r, g, b), l = r * 0.3 + g * 0.59 + b * 0.11, sk = [l * 0.8, l * 0.86, l * 0.7]; const m = 0.62 * (1 - bl); r = r * (1 - m) + sk[0] * m; g = g * (1 - m) + sk[1] * m; b = b * (1 - m) + sk[2] * m; const d = 0.86 - 0.22 * bl; r *= d; g *= d * (1 - 0.25 * bl); b *= d * (1 - 0.25 * bl); }
  else if (pa === 1) { r *= 0.86; g *= 0.86; b *= 0.84; } else if (pa === 3) { r = r * 0.8 + 6; g = g * 0.8 + 5; b = b * 0.8 + 5; }
  return [r * k, g * k, b * k];
}
async function atlas(m) {
  const { I, U, P, part } = m, nv = part.length, par = Int32Array.from({ length: nv }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const ky = new Map(); for (const i of I) { const k = part[i] + ',' + U[i * 2].toFixed(5) + ',' + U[i * 2 + 1].toFixed(5); if (ky.has(k)) par[f(i)] = f(ky.get(k)); else ky.set(k, i); }
  for (let t = 0; t < I.length; t += 3) { par[f(I[t])] = f(I[t + 1]); par[f(I[t + 1])] = f(I[t + 2]); }
  const C = new Map(); for (let t = 0; t < I.length; t += 3) {
    const r = f(I[t]); let c = C.get(r); if (!c) C.set(r, c = { T: [], b: [9, 9, -9, -9], a3: 0, a2: 0, pa: part[I[t]], y: 0, x: 0, z: -1e9 }); c.T.push(t); const q = [0, 1, 2].map(k => I[t + k]), p = q.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), u = q.map(i => [U[i * 2], U[i * 2 + 1]]);
    c.a3 += len(cross(sub(p[1], p[0]), sub(p[2], p[0]))) / 2; c.a2 += Math.abs((u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1])) / 2;
    for (let k = 0; k < 3; k++) { c.b = [Math.min(c.b[0], u[k][0]), Math.min(c.b[1], u[k][1]), Math.max(c.b[2], u[k][0]), Math.max(c.b[3], u[k][1])]; c.y += p[k][1]; c.x = Math.max(c.x, Math.abs(p[k][0])); c.z = Math.max(c.z, p[k][2]); }
  }
  const L = [...C.values()]; for (const c of L) { c.y /= c.T.length * 3; const head = c.pa === 0 && c.y > m.J.head[1] - 6 && c.x < 14; c.src = Math.sqrt(c.a2 / c.a3) * TS; c.eye = !!m.ball[I[c.T[0]]]; c.want = head ? (c.eye ? 1.2 : c.a3 < 90 ? 0.5 : 2) : c.pa === 0 ? (c.x > 60 ? 1 : 0.8) : c.pa === 3 ? 0.62 : c.pa === 4 ? 0.7 : 1; }
  const PAD = 5, pack = d => { const R = L.map(c => { const s = Math.min(1.15, d * c.want / c.src); return { c, s, w: Math.ceil((c.b[2] - c.b[0]) * TS * s) + PAD * 2, h: Math.ceil((c.b[3] - c.b[1]) * TS * s) + PAD * 2 }; }).sort((a, b) => b.h - a.h), sky = [[0, 0, TS]];
    for (const r of R) { let best = null; for (const [x] of sky) { if (x + r.w > TS) continue; let y = 0; for (const [sx, sy, sw] of sky) if (sx < x + r.w && sx + sw > x) y = Math.max(y, sy); if (y + r.h <= TS && (!best || y < best[1])) best = [x, y]; } if (!best) return null; [r.x, r.y] = best;
      const n = []; for (const [sx, sy, sw] of sky) { const e = sx + sw, x0 = r.x, x1 = r.x + r.w; if (e <= x0 || sx >= x1) { n.push([sx, sy, sw]); continue; } if (sx < x0) n.push([sx, sy, x0 - sx]); if (e > x1) n.push([x1, sy, e - x1]); } n.push([r.x, r.y + r.h, r.w]); sky.length = 0; sky.push(...n.sort((a, b) => a[0] - b[0])); } return R; };
  let lo = 1, hi = 12; for (let i = 0; i < 14; i++) { const q = (lo + hi) / 2; if (pack(q)) lo = q; else hi = q; }
  const R = pack(lo), px = new Float32Array(TS * TS * 4), on = new Uint8Array(TS * TS); m.U2 = new Float64Array(nv * 2); m.mat = new Uint8Array(nv);
  const wr = (v, n) => ((v % n) + n) % n;
  for (const r of R) {
    const c = r.c, I0 = m.px[c.pa], Nm = m.nor[c.pa], W = I0.w, st = 1 / r.s;
    // relief → light and shade: creases dark, edges light (how the slopes of the relief picture spread)
    const relief = (x, y) => { if (!Nm) return 1; const g = (X, Y, k) => Nm.d[(wr(Y, Nm.h) * Nm.w + wr(X, Nm.w)) * 4 + k] / 127.5 - 1, X = Math.floor(x), Y = Math.floor(y); let v = 0; for (const [e, w] of [[1, 0.5], [3, 0.5]]) v += w * (g(X + e, Y, 0) - g(X - e, Y, 0) + g(X, Y - e, 1) - g(X, Y + e, 1)); const nx = g(X, Y, 0), ny = g(X, Y, 1); return Math.max(0.5, Math.min(1.35, 1 + v * 0.42 + ny * 0.22)) * (1 - 0.25 * Math.min(1, nx * nx + ny * ny)); };
    const samp = (x, y) => { let a = 0, o = [0, 0, 0]; const n = st > 1.6 ? 3 : 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = Math.floor(x + ((i + 0.5) / n - 0.5) * st), Y = Math.floor(y + ((j + 0.5) / n - 0.5) * st), q = (wr(Y, I0.h) * W + wr(X, W)) * 4, al = I0.d[q + 3] / 255, g = grade(c.pa, [I0.d[q], I0.d[q + 1], I0.d[q + 2]], relief(X, Y)); a += al; for (let k = 0; k < 3; k++) o[k] += g[k] * al; } return [...o.map(v => v / Math.max(a, 1e-4)), a / (n * n)]; };
    for (const t of c.T) {
      const p = [0, 1, 2].map(q => { const i = I[t + q], X = r.x + PAD + (U[i * 2] - c.b[0]) * TS * r.s, Y = r.y + PAD + (U[i * 2 + 1] - c.b[1]) * TS * r.s; m.U2[i * 2] = X / TS; m.U2[i * 2 + 1] = Y / TS; m.mat[i] = c.eye ? 2 : c.pa === 0 ? 4 : c.pa === 3 ? 3 : 0; return [X, Y]; });
      const e = (i, j, x, y) => (p[j][0] - p[i][0]) * (y - p[i][1]) - (p[j][1] - p[i][1]) * (x - p[i][0]), s = Math.sign(e(0, 1, p[2][0], p[2][1])) || 1, ln = (i, j) => Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) || 1, l = [ln(0, 1), ln(1, 2), ln(2, 0)];
      for (let y = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1])) - 1); y <= Math.min(TS - 1, Math.max(p[0][1], p[1][1], p[2][1]) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0])) - 1); x <= Math.min(TS - 1, Math.max(p[0][0], p[1][0], p[2][0]) + 1); x++) {
        const X = x + 0.5, Y = y + 0.5, o = y * TS + x; if (on[o] || e(0, 1, X, Y) * s < -0.8 * l[0] || e(1, 2, X, Y) * s < -0.8 * l[1] || e(2, 0, X, Y) * s < -0.8 * l[2]) continue;
        on[o] = 1; const q = samp(c.b[0] * W + (X - r.x - PAD) / r.s * W / TS, c.b[1] * I0.h + (Y - r.y - PAD) / r.s * I0.h / TS); for (let k = 0; k < 4; k++) px[o * 4 + k] = q[k];
      }
    }
  }
  // colours grow outwards over the empty texels (and under the clear ones), so small mip levels show no seams
  let ok = new Uint8Array(TS * TS); for (let o = 0; o < TS * TS; o++) ok[o] = on[o] && px[o * 4 + 3] > 0.25 ? 1 : 0;
  for (let it = 0; it < 24; it++) { const w = ok.slice(); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const o = y * TS + x; if (w[o]) continue; let n = 0, a = [0, 0, 0]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= TS || Y >= TS) continue; const q = Y * TS + X; if (w[q]) { n++; for (let c = 0; c < 3; c++) a[c] += px[q * 4 + c]; } } if (n) { ok[o] = 1; for (let c = 0; c < 3; c++) px[o * 4 + c] = a[c] / n; if (!on[o]) px[o * 4 + 3] = 1; } } }
  for (let o = 0; o < TS * TS; o++) if (!ok[o]) { px[o * 4] = 60; px[o * 4 + 1] = 52; px[o * 4 + 2] = 46; px[o * 4 + 3] = 1; }
  console.log('  atlas:', L.length, 'islands,', lo.toFixed(1), 'px/cm on cloth, eyes', L.filter(c => c.eye).map(c => c.T.length).join('/'));
  return Buffer.from(Uint8ClampedArray.from(px, (v, i) => i % 4 === 3 ? v * 255 : v).buffer);
}

(async () => {
  const { MeshoptSimplifier: MS } = await import(require.resolve('meshoptimizer').replace(/index\.js$/, 'meshopt_simplifier.js')); await MS.ready;
  const out = [], PX = [];
  for (let k = 0; k < 3; k++) {
    const m = await load(k); undress(m); weigh(m); PX.push(await atlas(m));
    const nv = m.part.length, { A, fin, g, rt, hk } = bones(m.J), Q = new Float32Array(nv * 3), AT = new Float32Array(nv * 5), H = m.J.head;
    for (let i = 0; i < nv; i++) { const hd = m.part[i] === 0 && m.W[i].some(w => w[0] === RB.head && w[1] > 0.5) ? 2.1 : m.part[i] === 0 && Math.abs(m.P[i * 3]) > 60 ? 1 : 1, c0 = hd > 1 ? H : [0, 0, 0]; for (let c = 0; c < 3; c++) { Q[i * 3 + c] = c0[c] + (m.P[i * 3 + c] - c0[c]) * hd + (hd > 1 && c === 1 ? 60 : 0); AT[i * 5 + c] = m.N[i * 3 + c]; } AT[i * 5 + 3] = m.U2[i * 2]; AT[i * 5 + 4] = m.U2[i * 2 + 1]; }
    const lods = [], hair = [], rest = []; for (let t = 0; t < m.I.length; t += 3) (m.part[m.I[t]] === 3 ? hair : rest).push(m.I[t], m.I[t + 1], m.I[t + 2]);
    let a = Uint32Array.from(rest), b = Uint32Array.from(hair);
    for (const [t1, t2, w] of [[5600, 1700, 0.3], [2300, 700, 0.25], [820, 220, 0.2], [290, 70, 0.1]]) {
      const S = (s, n, fl) => s.length / 3 <= n ? s : MS.simplifyWithAttributes(s, Q, 3, AT, 5, [w, w, w, 0.5, 0.5], null, n * 3, 1, fl)[0];
      a = S(a, t1, t1 < 1000 ? ['Permissive'] : []); b = S(b, t2, ['Prune', 'Permissive']); lods.push(Uint32Array.from([...a, ...b]));
    }
    const used = new Map(), order = []; for (const L of lods) for (const i of L) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
    const V = Buffer.alloc(order.length * 28);
    order.forEach((i, o) => {
      const q = o * 28; for (let c = 0; c < 3; c++) V.writeInt16LE(Math.round(m.P[i * 3 + c] * 150), q + c * 2); const nn = norm([m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]); for (let c = 0; c < 3; c++) V.writeInt8(Math.round(nn[c] * 127), q + 8 + c); V[q + 11] = m.mat[i];
      const u = (k % 2 + m.U2[i * 2]) / 2, v = ((k >> 1) + m.U2[i * 2 + 1]) / 2; for (const e of [12, 24]) { V.writeUInt16LE(Math.round(u * 65535), q + e); V.writeUInt16LE(Math.round(v * 65535), q + e + 2); }
      const w = m.W[i]; let left = 255; w.forEach((e, c) => { const x = c === w.length - 1 ? left : Math.min(left, Math.round(e[1] * 255)); left -= x; V[q + 16 + c] = e[0]; V[q + 20 + c] = x; });
    });
    out.push({ name: ['zom1', 'zom2', 'zom3'][k], nv: order.length, eye: m.eye, A, fin, rt, hk, v: V.toString('base64'), l: lods.map(L => Buffer.from(Uint16Array.from([...L].map(i => used.get(i))).buffer).toString('base64')) });
    console.log('zombie', k + 1, 'verts', order.length, 'tris', lods.map(l => l.length / 3).join('/'), 'g', g.toFixed(3));
  }
  const all = Buffer.alloc(TS * TS * 16); for (let o = 0; o < TS * TS * 4; o++) { all[o * 4] = 60; all[o * 4 + 1] = 52; all[o * 4 + 2] = 46; all[o * 4 + 3] = 255; }
  PX.forEach((d, i) => { for (let y = 0; y < TS; y++) d.copy(all, (((i >> 1) * TS + y) * TS * 2 + (i % 2) * TS) * 4, y * TS * 4, (y + 1) * TS * 4); });
  const tex = await sharp(all, { raw: { width: TS * 2, height: TS * 2, channels: 4 } }).webp({ quality: 80, alphaQuality: 55, effort: 6, exact: true }).toBuffer(); if (OUT) { fs.writeFileSync(OUT + '/atlas.webp', tex); }
  const js = `/* =====================================================================
   3o4-zomdata.js: the zombies (skinned meshes and their picture), made by tools/make-zombie.js (do not edit by hand)
   Based on "Zombie (Male 1)", "Zombie (Female 1)" and "Zombie (Type Female 2)" by martinezequielgorno (Sketchfab), CC BY 4.0,
   changed. Credited in the THÔNG TIN screen. Drawn by 3w3-zombie.js.
   ===================================================================== */
const ZMD = ${JSON.stringify({ tex: 'data:image/webp;base64,' + tex.toString('base64'), m: out })};
`;
  fs.writeFileSync(path.join(ROOT, 'src/3o4-zomdata.js'), js); console.log('picture', tex.length >> 10, 'KB, file', js.length >> 10, 'KB');
})();
