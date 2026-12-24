// The creatures of the stormy nights for src/3z3-thanthudata.js (drawn by src/6zzz7-thanthu.js).
// The dragon, the phoenix, the Lạc bird and the small tower are modelled HERE, by code: soft shapes melted into one another
// (`sd`), turned into triangles (`net`), plus tubes, locks of hair and feathers. The whale and the sea turtle are scans/models from
// Sketchfab, CC BY 4.0: "Blue Whale - Textured" by Bohdan Lvov, "Model 53A - Flatback Sea Turtle" by DigitalLife3D.
//   NODE_PATH=<meshoptimizer; sharp for the two scans> node tools/make-thanthu.js rong ho …      only these are made anew, the others stay
//                                                            … caong=<whale.glb> rua=<turtle.glb>   the scans need their files
// Every model looks along +z, y up. A vertex (20 bytes): position int16 x3 (of `m`), material, shade; normal int8 x3, how much it
// moves; uv int16 x2 (of `us`); which part (limb), its phase, 2 spare.
'use strict';
const fs = require('fs'), path = require('path'); let sharp;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mixv = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, rr = (a, b) => a + rnd() * (b - a);
const TAU_ = Math.PI * 2;
// materials (read by FS_THU); on the body (0) uv.x goes round from the belly, uv.y counts rows of scales / 10
const M = { than: 0, dau: 1, sung: 2, bom: 3, mat: 4, mieng: 5, ngoc: 6, anh: 8, minh: 9, dai: 10, long: 11, dong: 12, thap: 13, guom: 14, sat: 15, da: 16, vai: 17, voi: 18, ho: 19, chep: 20, vay: 21, tre: 22, lua: 23 };

/* ---------- soft shapes ---------- */
const E = (c, r, k = 0.06, o) => ({ t: 0, c, r, k, ...o }), K = (a, b, ra, rb, k = 0.06, o) => ({ t: 1, a, b, ra, rb, k, ...o }), ONE = [1, 1, 1];
function part(o, x, y, z) {
  if (!o.one) x = Math.abs(x);
  if (o.t === 0) { let a = x - o.c[0], b = y - o.c[1], c = z - o.c[2]; const r = o.r, p = a / r[0], q = b / r[1], s = c / r[2], k0 = Math.sqrt(p * p + q * q + s * s), k1 = Math.sqrt(p * p / (r[0] * r[0]) + q * q / (r[1] * r[1]) + s * s / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; }
  const f = o.f || ONE, bx = (o.b[0] - o.a[0]) * f[0], by = (o.b[1] - o.a[1]) * f[1], bz = (o.b[2] - o.a[2]) * f[2], px = (x - o.a[0]) * f[0], py = (y - o.a[1]) * f[1], pz = (z - o.a[2]) * f[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return (Math.sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) - lerp(o.ra, o.rb, t)) / Math.max(f[0], f[1], f[2]);
}
function sd(S, x, y, z) {
  let d = 1e9; for (const o of S) { const e = part(o, x, y, z), k = o.k; if (o.cut) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * 0.25; } else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } } return d;
}
// the skin of a soft shape as triangles (surface nets), normals and shade from the shape itself
function net(S, lo, hi, h, mat, o = {}) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = sd(S, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(c => F[at(i + c[0], j + c[1], k + c[2])]); let a = 0; for (const x of v) if (x < 0) a++; if (!a || a === 8) continue;
    let q = [0, 0, 0], m = 0; for (const [s, e] of EG) if (v[s] < 0 !== v[e] < 0) { const t = v[s] / (v[s] - v[e]); q = add(q, mixv(C[s], C[e], t)); m++; } id[at(i, j, k)] = P.length; P.push([lo[0] + (i + q[0] / m) * h, lo[1] + (j + q[1] / m) * h, lo[2] + (k + q[2] / m) * h]);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  const gr = (p, e = h * 0.7) => nrm([sd(S, p[0] + e, p[1], p[2]) - sd(S, p[0] - e, p[1], p[2]), sd(S, p[0], p[1] + e, p[2]) - sd(S, p[0], p[1] - e, p[2]), sd(S, p[0], p[1], p[2] + e) - sd(S, p[0], p[1], p[2] - e)]);
  const V = P.map(p => { let g = gr(p); for (let q = 0; q < 2; q++) { p = add(p, g, -sd(S, p[0], p[1], p[2]) * 0.8); g = gr(p); } let ao = 1; for (let q = 0; q < 5; q++) { const s = h * 1.6 * 2 ** q * 0.9; ao -= Math.max(0, s - sd(S, p[0] + g[0] * s, p[1] + g[1] * s, p[2] + g[2] * s)) / s * [0.16, 0.2, 0.22, 0.2, 0.12][q]; }
    const r = { p, n: g, m: mat, ao: clamp(ao, 0.12, 1), w: 0, uv: [0, 0], l: 0, ph: 0 }; if (o.fix) o.fix(r); return r; });
  return { V, I };
}

/* ---------- tubes, locks, feathers ---------- */
const cat = (P, t) => { const n = P.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], g = (a, b, c, d) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); return Array.isArray(b) ? b.map((_, k) => g(a[k], b[k], c[k], d[k])) : g(a, b, c, d); };
// o: {f: [wide, high] of the section, up, seg, sides, uvk, w(t), l, ph, sec(a) = radius factor}
function tube(P, R, mat, o = {}) {
  const sg = o.seg || P.length * 4, sd2 = o.sides || 8, V = [], I = [], f = o.f || [1, 1]; let up = o.up || [0, 1, 0], len = 0, last = null;
  for (let i = 0; i <= sg; i++) { const t = i / sg, c = cat(P, t), T = nrm(sub(cat(P, t + 0.004), cat(P, t - 0.004))), X = nrm(crs(up, T)), Y = crs(T, X); up = Y; const r = cat(R, t); if (last) len += Math.hypot(...sub(c, last)) / (o.vk ? r * o.vk : 1); last = c; const r2 = (cat(R, Math.min(1, t + 0.02)) - cat(R, Math.max(0, t - 0.02)));
    for (let j = 0; j <= sd2; j++) { const a = j / sd2 * Math.PI * 2 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), k = o.sec ? o.sec(a, t) : 1; const p = add(add(c, X, ca * r * f[0] * k), Y, sa * r * f[1] * k), n = nrm(add(add(mul(X, ca / f[0]), Y, sa / f[1]), T, -r2 * 6)); V.push({ p, n, m: mat, ao: o.ao ? o.ao(t, a) : 1, w: o.w ? o.w(t) : 0, uv: [j / sd2 * (o.uk || 1), len], l: o.l || 0, ph: o.ph || 0 }); } }
  const q = sd2 + 1; for (let i = 0; i < sg; i++) for (let j = 0; j < sd2; j++) { const a = i * q + j, b = a + 1, c = a + q, d = c + 1; I.push(a, b, d, a, d, c); } return { V, I };
}
// a lock of mane: from b, starts along d0, ends along d1; wide side across `side`
function lock(b, d0, d1, len, w, th, mat, o = {}) {
  const sg = o.seg || 6, V = [], I = [], side0 = o.side || nrm(crs(d0, [0, 1, 0.01])); let p = b;
  for (let i = 0; i <= sg; i++) { const t = i / sg, T = nrm(mixv(d0, d1, t * t * (3 - 2 * t))), X = nrm(sub(side0, mul(T, dot(side0, T)))), Y = crs(T, X), W = w * (t < 0.25 ? lerp(0.7, 1, t / 0.25) : Math.pow(1 - (t - 0.25) / 0.75, 0.8)) + 0.002, H = th * (1 - t * 0.85), wv = Math.sin(t * 7 + (o.ph || 0)) * 0.035 * len * t; const c = add(p, X, wv);
    for (const [x, y] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) V.push({ p: add(add(c, X, x * W), Y, y * H), n: nrm(add(mul(X, x * 0.35 * H / W * 4), Y, y === 0 ? 0.25 : y)), m: mat, ao: (o.ao0 || 0.45) + (1 - (o.ao0 || 0.45)) * t, w: (o.w || 1) * t * t, uv: [(x + 1) / 2, t], l: o.l || 5, ph: o.ph || 0 }); p = add(p, T, len / sg); }
  for (let i = 0; i < sg; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b2 = i * 4 + (j + 1) % 4; I.push(a, a + 4, b2 + 4, a, b2 + 4, b2); } return { V, I };
}
// a feather: b base, d direction, n its upper side, bend: how much the tip sinks (-) or rises
function feather(b, d, n, len, w, mat, o = {}) {
  const sg = o.seg || 5, V = [], I = [], X = nrm(crs(n, d)); let p = b, T = d;
  for (let i = 0; i <= sg; i++) { const t = i / sg; T = nrm(add(add(d, n, (o.bend || 0) * t), X, (o.sweep || 0) * t)); const N = nrm(crs(T, X)); for (const u of [-1, 0, 1]) V.push({ p: add(add(p, X, u * w / 2), N, u ? 0 : w * 0.07), n: nrm(add(N, X, u * 0.3)), m: mat, ao: o.ao ? lerp(o.ao, 1, sm(0, 0.6, t)) : 1, w: o.wf ? o.wf(t, add(p, X, u * w / 2)) : 0, uv: [(u + 1) / 2, t], l: o.l || 0, ph: o.ph || 0 }); p = add(p, T, len / sg); }
  for (let i = 0; i < sg; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 3, a + 4, a, a + 4, a + 1); } return { V, I };
}
const cone = (b, d, len, r, mat = M.sung, bend = [0, 0, 0], o) => tube([b, add(b, d, len * 0.5), add(add(b, d, len), bend)], [r, r * 0.68, r * 0.05], mat, { seg: 4, sides: 6, ...o });
class Mesh { constructor() { this.V = []; this.I = []; } add(g, tf) { const b = this.V.length; for (const v of g.V) this.V.push(tf ? tf({ ...v }) : v); for (const i of g.I) this.I.push(i + b); return this; } }
const flip = g => ({ V: g.V.map(v => ({ ...v, p: [-v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]] })), I: g.I.reduce((o, _, i, a) => { if (i % 3 === 0) o.push(a[i], a[i + 2], a[i + 1]); return o; }, []) });
const both = (G, g) => { G.add(g); G.add(flip(g)); };
const shift = z => v => { v.p = [v.p[0], v.p[1], v.p[2] + z]; return v; };

/* ---------- making it lighter ---------- */
let MS;
function light(g, tris) {
  if (g.I.length / 3 <= tris) return g; const n = g.V.length, P = new Float32Array(n * 3), A = new Float32Array(n * 5); g.V.forEach((v, i) => { P.set(v.p, i * 3); A.set([...v.n, v.ao * 0.6, v.m * 2], i * 5); });
  const r = MS.simplifyWithAttributes(Uint32Array.from(g.I), P, 3, A, 5, [0.35, 0.35, 0.35, 0.2, 0.5], null, tris * 3, 1, ['Prune'])[0], map = new Map(), V = [], I = []; for (const i of r) { let k = map.get(i); if (k === undefined) { k = V.length; map.set(i, k); V.push(g.V[i]); } I.push(k); } return { V, I };
}

/* ---------- the dragon ---------- */
function rong() {
  const G = new Mesh();
  const mouth = K([0, -0.06, 0.24], [0, -0.17, 1.06], 0.03, 0.12, 0.03, { f: [0.82, 1, 1], cut: 1 });
  const S = [
    K([0, -0.03, -0.62], [0, 0.05, 0], 0.27, 0.265), E([0, 0.13, 0.07], [0.265, 0.235, 0.33], 0.12), K([0, 0.13, 0.28], [0, 0.075, 0.92], 0.2, 0.135, 0.12, { f: [0.86, 1.12, 1] }), E([0, 0.12, 1.0], [0.155, 0.1, 0.11], 0.07),
    E([0.1, 0.15, 1.03], [0.07, 0.062, 0.075], 0.035), K([0, 0.255, 0.42], [0, 0.215, 0.92], 0.05, 0.034), E([0.235, 0.03, 0.16], [0.115, 0.145, 0.18], 0.08), E([0.2, -0.11, 0.06], [0.1, 0.14, 0.17], 0.08),
    K([0.2, 0.005, 0.34], [0.188, -0.014, 0.72], 0.045, 0.046, 0.035), K([0.188, -0.014, 0.72], [0.105, -0.004, 1.05], 0.046, 0.042, 0.03), K([0.105, -0.004, 1.05], [0, 0.004, 1.085], 0.042, 0.046, 0.03),
    K([0.09, 0.29, 0.47], [0.235, 0.345, 0.28], 0.038, 0.062, 0.035), K([0.235, 0.345, 0.28], [0.345, 0.435, 0.03], 0.055, 0.014, 0.03), K([0.17, 0.165, 0.47], [0.285, 0.17, 0.25], 0.028, 0.034, 0.03),
    E([0.075, 0.345, 0.2], [0.05, 0.045, 0.075], 0.05), E([0, 0.335, 0.33], [0.045, 0.04, 0.075], 0.04), E([0.145, 0.335, 0.01], [0.08, 0.062, 0.08], 0.04),
    K([0.27, 0.2, 0], [0.42, 0.29, -0.24], 0.05, 0.006, 0.03), K([0.29, 0.07, -0.02], [0.46, 0.09, -0.28], 0.05, 0.006, 0.03), K([0.25, -0.07, -0.04], [0.38, -0.14, -0.3], 0.048, 0.006, 0.03),
    K([0, -0.16, 0.08], [0, -0.365, 0.84], 0.155, 0.095, 0.05, { f: [0.85, 1.25, 1] }), E([0, -0.385, 0.9], [0.115, 0.06, 0.09], 0.05), K([0.17, -0.13, 0.3], [0.138, -0.3, 0.8], 0.036, 0.035, 0.03), K([0.138, -0.3, 0.8], [0, -0.325, 0.965], 0.035, 0.037, 0.03), K([0.17, -0.22, 0.22], [0.25, -0.35, -0.02], 0.042, 0.006, 0.03),
    ...[0.55, 0.65, 0.75, 0.85].map(z => K([0, 0.232 - (z - 0.55) * 0.05, z], [0.165, 0.13, z - 0.05], 0.022, 0.015, 0.022)), ...[0, 1, 2].map(i => K([0.15 + i * 0.045, 0.1 - i * 0.02, 0.62 - i * 0.12], [0.2 + i * 0.03, 0.045, 0.66 - i * 0.12], 0.02, 0.014, 0.025)),
    mouth, E([0.135, 0.165, 1.085], [0.034, 0.028, 0.045], 0.02, { cut: 1 }), E([0.24, 0.23, 0.345], [0.072, 0.06, 0.088], 0.025, { cut: 1 }),
  ], big = { ...mouth, ra: 0.065, rb: 0.155 };
  G.add(light(net(S, [-0.56, -0.52, -0.6], [0.56, 0.52, 1.2], 0.0125, M.dau, { fix: v => { const [x, y, z] = v.p; if (z > 0.26 && part(big, x, y, z) < 0 && Math.abs(x) < 0.16 && (v.n[1] < -0.35 && y > -0.12 - (z - 0.3) * 0.1 || v.n[1] > 0.35 && y < -0.1 - (z - 0.3) * 0.12 || Math.abs(x) < 0.1)) v.m = M.mieng; v.uv = [x, y]; } }), 9200));
  // eyes, teeth, tongue
  both(G, (() => { const c = [0.212, 0.226, 0.322], r = 0.067, d = nrm([0.72, 0.06, 0.69]), X = nrm(crs([0, 1, 0], d)), Y = crs(d, X), V = [], I = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 14; j++) { const a = i / 8 * 1.75, b = j / 14 * Math.PI * 2, n = nrm(add(add(mul(d, Math.cos(a)), X, Math.sin(a) * Math.cos(b)), Y, Math.sin(a) * Math.sin(b))); V.push({ p: add(c, n, r), n, m: M.mat, ao: 1, w: 0, uv: [Math.sin(a) * Math.cos(b) * (a > 1.57 ? 2 - Math.sin(a) : 1), Math.sin(a) * Math.sin(b)], l: 0, ph: 0 }); if (i < 8 && j < 14) { const q = i * 15 + j; I.push(q, q + 15, q + 16, q, q + 16, q + 1); } } return { V, I }; })());
  for (const [x, y, z, l, r] of [[0.185, -0.03, 0.42, 0.055, 0.02], [0.187, -0.035, 0.52, 0.06, 0.02], [0.185, -0.04, 0.62, 0.065, 0.021], [0.18, -0.045, 0.72, 0.07, 0.022], [0.163, -0.04, 0.82, 0.085, 0.024], [0.128, -0.03, 0.95, 0.19, 0.034], [0.08, -0.03, 1.05, 0.06, 0.02], [0.03, -0.03, 1.075, 0.055, 0.02]]) both(G, cone([x, y, z], nrm([-0.05, -1, 0.05]), l, r, M.sung, [0, 0, -l * 0.18]));
  for (const [x, y, z, l, r] of [[0.16, -0.155, 0.42, 0.05, 0.018], [0.155, -0.18, 0.51, 0.055, 0.019], [0.15, -0.205, 0.6, 0.06, 0.02], [0.145, -0.23, 0.69, 0.065, 0.02], [0.122, -0.285, 0.85, 0.15, 0.03], [0.045, -0.3, 0.94, 0.05, 0.018]]) both(G, cone([x, y, z], nrm([0.03, 1, 0.12]), l, r, M.sung, [0, 0, -l * 0.15]));
  G.add(tube([[0, -0.14, 0.2], [0, -0.185, 0.5], [0, -0.215, 0.8], [0.02, -0.15, 1.06], [0.03, -0.03, 1.2]], [0.07, 0.08, 0.075, 0.05, 0.008], M.mieng, { f: [1, 0.36], seg: 14, sides: 8 }));
  // horns like a deer's
  both(G, tube([[0.145, 0.34, 0.02], [0.19, 0.5, -0.17], [0.25, 0.63, -0.46], [0.28, 0.82, -0.76], [0.22, 1.02, -0.96]], [0.058, 0.052, 0.042, 0.027, 0.004], M.sung, { seg: 16, sides: 9 }));
  both(G, tube([[0.195, 0.51, -0.18], [0.3, 0.64, -0.2], [0.35, 0.83, -0.3]], [0.038, 0.028, 0.004], M.sung, { seg: 8, sides: 7 })); both(G, tube([[0.252, 0.64, -0.48], [0.37, 0.74, -0.55], [0.43, 0.92, -0.7]], [0.032, 0.022, 0.004], M.sung, { seg: 8, sides: 7 }));
  // whiskers and beard, the flame on the nose (the sign of the dragons of the Lý kings)
  both(G, tube([[0.15, 0.06, 1.0], [0.34, 0.03, 1.12], [0.58, 0.1, 0.92], [0.76, 0.06, 0.4], [0.86, -0.02, -0.5], [0.8, -0.06, -1.5]], [0.032, 0.026, 0.021, 0.017, 0.012, 0.003], M.bom, { seg: 30, sides: 6, l: 6, w: t => t * t, ph: 0.4 }));
  both(G, tube([[0.1, -0.4, 0.88], [0.2, -0.52, 0.86], [0.3, -0.62, 0.6], [0.34, -0.66, 0.1], [0.3, -0.62, -0.4]], [0.024, 0.02, 0.016, 0.011, 0.003], M.bom, { seg: 20, sides: 6, l: 6, w: t => t * t * 0.7, ph: 2.1 }));
  for (let i = -3; i <= 3; i++) G.add(lock([i * 0.03, -0.42, 0.9 - Math.abs(i) * 0.05], nrm([i * 0.06, -1, 0.15]), nrm([i * 0.05, -0.35, -1]), rr(0.36, 0.5) - Math.abs(i) * 0.04, 0.04, 0.018, M.bom, { side: [1, 0, 0], ph: i }));
  for (const [x, l, a] of [[0, 0.42, 0], [0.05, 0.32, 0.25], [-0.05, 0.32, -0.25]]) G.add(lock([x, 0.17, 1.06], nrm([a, 0.7, 0.75]), nrm([a * 0.6, 0.75, -0.9]), l, 0.05, 0.026, M.bom, { side: [0.25, 0, 1], w: 0.5, ph: x * 30, ao0: 0.8 }));
  // ears, mane round the neck
  both(G, lock([0.28, 0.22, -0.02], nrm([0.8, 0.45, -0.35]), nrm([0.75, 0.3, -0.9]), 0.34, 0.085, 0.025, M.dau, { side: [0, 0.6, 0.6], w: 0.25, seg: 6 }));
  for (let r = 0; r < 7; r++) for (let a = -4.5; a <= 4.6; a++) { const an = (a + (r & 1 ? 0.5 : 0) + rr(-0.15, 0.15)) * 0.33, z = 0.0 - r * 0.15, R = 0.262, s = Math.sin(an), c = Math.cos(an), top = Math.max(0, c); G.add(lock([s * R, 0.035 + c * R - (z < -0.3 ? 0.03 : 0), z], nrm([s * 0.75, c * 0.75, -0.75]), nrm([s * 0.42, c * 0.3 + 0.22, -1]), rr(0.5, 0.72) + r * 0.05 + top * 0.12, rr(0.075, 0.105), 0.03, M.bom, { ph: r * 1.7 + a, side: nrm([c, -s, 0]) })); }
  for (let i = 0; i < 4; i++) both(G, lock([0.24, -0.02 - i * 0.07, 0.02 - i * 0.02], nrm([0.8, -0.2 - i * 0.12, -0.5]), nrm([0.5, -0.1 - i * 0.12, -1]), rr(0.42, 0.55), 0.07, 0.026, M.bom, { ph: i * 2, side: [0, 1, 0.2] }));
  // the long body, 0.35 .. 10 behind the head
  const RT = [[0, 0.262], [0.1, 0.275], [0.28, 0.345], [0.46, 0.34], [0.6, 0.285], [0.75, 0.185], [0.88, 0.095], [0.97, 0.035], [1, 0.012]], R = t => { let i = 0; while (i < RT.length - 2 && RT[i + 1][0] < t) i++; return lerp(RT[i][1], RT[i + 1][1], sm(0, 1, (t - RT[i][0]) / (RT[i + 1][0] - RT[i][0]))); }, Z0 = -0.4, LB = 9.6, zt = t => Z0 - t * LB;
  const pts = [], rad = []; for (let i = 0; i <= 60; i++) { pts.push([0, -0.02 * (1 - i / 60), zt(i / 60)]); rad.push(R(i / 60)); }
  G.add(tube(pts, rad, M.than, { seg: 150, sides: 18, f: [0.93, 1], vk: TAU_ / 26 * 10, sec: a => { const s = -Math.sin(a); return s > 0.55 ? 1 - (s - 0.55) * 0.2 : 1; }, ao: (t, a) => 0.62 + 0.38 * sm(-1, 0.1, Math.sin(a)) }));
  // fins like flames all along the back, a tuft at the end of the tail
  for (let i = 0; i < 78; i++) { const t = 0.012 + i / 78 * 0.95, r = R(t), h = (0.17 + r * 0.75) * (i % 2 ? 0.8 : 1.05); G.add(lock([0, r * 0.93, zt(t)], nrm([0, 0.95, -0.35]), nrm([0, 0.5, -1]), h, 0.052 + r * 0.17, 0.018, M.bom, { side: [0, 0, 1], w: 0.3, seg: 5, ph: i * 0.55, ao0: 0.6 })); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2, k = i % 3 ? 1 : 0.6; G.add(lock([Math.cos(a) * 0.02, Math.sin(a) * 0.02, zt(0.955)], nrm([Math.cos(a) * 0.5 * k, Math.sin(a) * 0.55 * k, -1]), nrm([Math.cos(a + 0.4) * 0.12, Math.sin(a) * 0.12 + 0.15, -1]), rr(0.8, 1.25), 0.085, 0.022, M.bom, { ph: i, l: 7, seg: 8, ao0: 0.7 })); }
  // four legs, stretched out as it flies; five claws (a king's dragon)
  const leg = (z0, k, back, ph) => {
    const q = (x, y, z) => [x * k + (1 - k) * 0.2, y * k, z * k - back * (0.3 - y) * 0.55], palm = q(0.7, -0.6, 0.17), A = [K(q(0.14, -0.06, 0.06), q(0.5, -0.3, -0.26), 0.19 * k, 0.115 * k, 0.1), E(q(0.34, -0.15, -0.1), [0.15 * k, 0.14 * k, 0.19 * k], 0.08), K(q(0.5, -0.3, -0.26), q(0.655, -0.53, 0.05), 0.105 * k, 0.07 * k, 0.05), E(q(0.6, -0.43, -0.12), [0.075 * k, 0.09 * k, 0.09 * k], 0.05), E(palm, [0.1 * k, 0.062 * k, 0.12 * k], 0.05)], C = [];
    for (const a of [-0.75, -0.25, 0.25, 0.75]) { const d = nrm([Math.sin(a) * 0.9 + 0.12, -0.12, Math.cos(a)]), m = add(palm, d, 0.2 * k), e = add(m, nrm([d[0] * 0.8, -0.62, d[2] * 0.8]), 0.13 * k); A.push(K(palm, m, 0.046 * k, 0.04 * k, 0.03), K(m, e, 0.043 * k, 0.03 * k, 0.02)); C.push([e, nrm([d[0], -0.75, d[2]])]); }
    const b = add(palm, nrm([-0.25, -0.35, -1]), 0.17 * k); A.push(K(palm, b, 0.042 * k, 0.03 * k, 0.03)); C.push([b, nrm([-0.2, -0.9, -0.5])]);
    const fix = v => { const s = clamp((Math.hypot(v.p[0] - Math.sign(v.p[0]) * 0.2, v.p[1] + 0.08) - 0.12) / 0.75, 0, 1); v.w = s; v.l = 3; v.ph = v.p[0] > 0 ? ph : ph + 3; v.p = [v.p[0], v.p[1], v.p[2] + z0]; v.uv = [v.p[0], v.p[1]]; return v; };
    const N = net(A, [-0.98, -0.95, -0.75 - back * 0.5], [0.98, 0.22, 0.62], 0.0165, M.dau); G.add(light(N, 3400), fix);
    for (const [e, d] of C) { const c = cone(add(e, d, -0.02), d, 0.17 * k, 0.032 * k, M.sung, [0, -0.03, -0.075 * k]); G.add(c, fix); G.add(flip(c), fix); }
    for (let i = 0; i < 4; i++) { const f = lock(q(0.5 + i * 0.02, -0.26 - i * 0.05, -0.3 + i * 0.03), nrm([0.4, 0.3 - i * 0.15, -0.9]), nrm([0.2, 0.35 - i * 0.12, -1]), rr(0.42, 0.62) * k, 0.07, 0.022, M.bom, { ph: i * 1.3, side: [0, 1, 0.2] }), z = v => { v.p = [v.p[0], v.p[1], v.p[2] + z0]; return v; }; G.add(f, z); G.add(flip(f), z); }
  };
  leg(-2.55, 1, 0.25, 0); leg(-5.75, 1.05, 0.75, 1.6);
  // the pearl it chases
  G.add((() => { const V = [], I = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 18; j++) { const a = i / 12 * Math.PI, b = j / 18 * Math.PI * 2, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; V.push({ p: add([0, -0.06, 2.35], n, 0.15), n, m: M.ngoc, ao: 1, w: 1, uv: [j / 18, i / 12], l: 8, ph: 0 }); if (i < 12 && j < 18) { const q = i * 19 + j; I.push(q, q + 20, q + 19, q, q + 1, q + 20); } } return { V, I }; })());
  return { g: G, z0: 1.2, len: 12.4 };
}

/* ---------- the phoenix ---------- */
function wing(G, o) {   // bones S shoulder, L elbow, W wrist, T tip; hands of feathers above and below
  const { S, L, W, T } = o, span = T[0] - S[0], wf = (t, p) => clamp((p[0] - S[0]) / (o.reach || span * 2), 0, 1), half = new Mesh(), F = (b, d, n, len, w, q) => half.add(feather(b, d, n, len, w, o.mat, { wf, l: 1, ...q }));
  half.add(tube([add(S, [-0.06, 0, 0]), S, L, W, T], [o.r * 1.1, o.r, o.r * 0.62, o.r * 0.42, o.r * 0.1], o.bone, { seg: 14, sides: 7, f: [1, 0.72], l: 1 })); for (const v of half.V) v.w = wf(0, v.p);
  const NP = o.np, NS = o.ns, up = [0, 1, 0];
  for (let i = 0; i < NP; i++) { const u = i / (NP - 1), a = lerp(o.a0, o.a1, u), b = mixv(T, W, u * 0.96), l = lerp(o.lp0, o.lp1, sm(0, 1, u)) * (i === 0 ? 0.86 : 1); F(add(b, up, -0.012 + u * 0.01), nrm([Math.cos(a), 0.02, Math.sin(a)]), up, l, o.wp, { seg: 7, bend: 0.16, sweep: 0.1, ph: u, ao: 0.6 }); }
  for (let i = 0; i < NS; i++) { const u = (i + 0.5) / NS, b = u < 0.62 ? mixv(W, L, u / 0.62) : mixv(L, S, (u - 0.62) / 0.38), a = lerp(o.a1 - 0.1, -Math.PI / 2 - 0.12, u); F(add(b, up, -0.02), nrm([Math.cos(a), 0, Math.sin(a)]), up, lerp(o.ls0, o.ls1, u), o.wp * 1.08, { seg: 5, bend: 0.1, ph: 1 + u, ao: 0.55 }); }
  const at = u => u < 0.3 ? mixv(T, W, u / 0.3) : u < 0.7 ? mixv(W, L, (u - 0.3) / 0.4) : mixv(L, S, (u - 0.7) / 0.3);
  for (const [n, len, w, y, z] of o.cov) for (const s of o.two ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = lerp(o.a0 - 0.35, -Math.PI / 2 - 0.1, sm(0, 0.55, u)), b = add(at(u), [0, s * (y + o.r * 0.25 * u), z]); F(b, nrm([Math.cos(a), s * 0.05, Math.sin(a)]), [0, s, 0], len * lerp(0.75, 1.05, u), w, { seg: 3, bend: -0.08, ph: 2 + len, ao: 0.7 }); }
  G.add(half); G.add(flip(half));
}
function phuong() {
  const G = new Mesh(), A = [E([0, 0.285, 1.07], [0.105, 0.105, 0.135]), K([0, 0.29, 1.16], [0, 0.265, 1.32], 0.052, 0.026, 0.03), K([0, 0.265, 1.32], [0, 0.205, 1.39], 0.026, 0.006, 0.015), K([0, 0.23, 1.15], [0, 0.215, 1.26], 0.034, 0.012, 0.02), K([0, 0.25, 1.02], [0, 0.13, 0.62], 0.075, 0.115, 0.08), K([0, 0.13, 0.62], [0, 0.01, 0.3], 0.115, 0.215, 0.1), E([0, -0.01, 0.2], [0.215, 0.225, 0.42], 0.1), K([0, -0.02, 0], [0, 0.03, -0.62], 0.19, 0.075, 0.1), E([0.16, 0.05, 0.34], [0.12, 0.12, 0.24], 0.08), E([0.09, -0.15, -0.12], [0.075, 0.085, 0.16], 0.06), K([0.09, -0.19, -0.2], [0.085, -0.17, -0.62], 0.03, 0.02, 0.03), K([0.05, 0.31, 1.13], [0.1, 0.345, 1.06], 0.02, 0.016, 0.02), E([0.088, 0.297, 1.105], [0.03, 0.026, 0.03], 0.012, { cut: 1 })];
  G.add(light(net(A, [-0.36, -0.36, -0.75], [0.36, 0.46, 1.44], 0.0125, M.minh, { fix: v => { const [, y, z] = v.p; if (z > 1.205 && y < 0.34) v.m = M.sung; if (z < -0.22 && y < -0.12) v.m = M.sung; v.uv = [z, y]; } }), 3000));
  both(G, (() => { const c = [0.083, 0.298, 1.106], V = [], I = []; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 9; j++) { const a = i / 5 * 1.6, b = j / 9 * Math.PI * 2, n = nrm([Math.cos(a), Math.sin(a) * Math.sin(b), Math.sin(a) * Math.cos(b)]); V.push({ p: add(c, n, 0.027), n, m: M.mat, ao: 1, w: 0, uv: [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)], l: 0, ph: 0 }); if (i < 5 && j < 9) { const q = i * 10 + j; I.push(q, q + 11, q + 10, q, q + 1, q + 11); } } return { V, I }; })());
  for (const [x, l, a] of [[0, 0.78, 0], [0.03, 0.66, 0.16], [-0.03, 0.66, -0.16], [0.045, 0.5, 0.36], [-0.045, 0.5, -0.36]]) G.add(feather([x, 0.375, 1.04], nrm([a, 0.95, -0.3]), nrm([a * 0.3, 0.3, 0.95]), l, 0.12, M.dai, { seg: 9, bend: -1.35, l: 5, wf: t => t * t * 0.5, ph: a * 5 }));
  for (let i = 0; i < 26; i++) { const a = rr(-2.2, 2.2), z = rr(0.45, 0.95), r = lerp(0.18, 0.09, (z - 0.45) / 0.5), y = lerp(0.1, 0.25, (z - 0.45) / 0.5); G.add(lock([Math.sin(a) * r, y + Math.cos(a) * r, z], nrm([Math.sin(a) * 0.4, Math.cos(a) * 0.4, -1]), nrm([Math.sin(a) * 0.35, Math.cos(a) * 0.35 + 0.1, -1]), rr(0.22, 0.36), 0.045, 0.012, M.bom, { ph: i, seg: 4, w: 0.4 })); }
  wing(G, { S: [0.15, 0.09, 0.4], L: [0.72, 0.14, 0.14], W: [1.25, 0.16, 0.44], T: [1.66, 0.13, 0.34], r: 0.1, mat: M.long, bone: M.minh, np: 11, ns: 13, a0: 0.18, a1: -1.12, lp0: 1.62, lp1: 1.15, ls0: 1.08, ls1: 0.86, wp: 0.235, reach: 3, two: 1, cov: [[17, 0.56, 0.2, 0.022, 0.0], [17, 0.36, 0.17, 0.034, 0.02], [15, 0.21, 0.14, 0.046, 0.045]] });
  for (let i = -5; i <= 5; i++) { const a = i * 0.14; G.add(feather([i * 0.014, 0.05 - Math.abs(i) * 0.004, -0.5], nrm([Math.sin(a), 0, -Math.cos(a)]), [0, 1, 0], 1.05 - Math.abs(i) * 0.05, 0.2, M.long, { seg: 5, bend: 0.12, ph: 1.4, l: 5, wf: t => t * t * 0.3, ao: 0.6 })); }
  for (let i = -4; i <= 4; i++) { const a = i * 0.1; G.add(feather([i * 0.02, 0.06 + (i & 1) * 0.02, -0.62], nrm([Math.sin(a), 0.04, -Math.cos(a)]), [0, 1, 0], 5.3 - Math.abs(i) * 0.42 - (i & 1) * 0.35, 0.4, M.dai, { seg: 30, sweep: -i * 0.03, ph: i * 1.3, l: 5, wf: t => t * (0.35 + t * 0.9) })); }
  return { g: G, z0: 1.4, len: 7.4 };
}
/* ---------- the Lạc bird of the bronze drums ---------- */
function lac() {
  const G = new Mesh(), A = [K([0, 0, 0.34], [0, 0.02, -0.5], 0.135, 0.055, 0.06), E([0, -0.01, 0.12], [0.13, 0.14, 0.32], 0.08), K([0, 0.02, 0.36], [0, 0.11, 0.92], 0.075, 0.042, 0.08), E([0, 0.125, 1.0], [0.058, 0.062, 0.1], 0.04), K([0, 0.115, 1.06], [0, 0.03, 1.74], 0.038, 0.007, 0.02), K([0.045, -0.05, -0.36], [0.05, -0.045, -1.12], 0.018, 0.01, 0.03), K([0.05, -0.045, -1.12], [0.055, -0.06, -1.26], 0.016, 0.004, 0.01)];
  G.add(light(net(A, [-0.24, -0.22, -1.32], [0.24, 0.24, 1.8], 0.0145, M.dong, { fix: v => { v.uv = [v.p[2], v.p[1]]; } }), 700));
  G.add(lock([0, 0.17, 0.98], nrm([0, 0.8, -0.5]), nrm([0, 0.25, -1]), 0.72, 0.075, 0.014, M.dong, { side: [0, 1, 0.3], w: 0.3, seg: 6, ao0: 0.9 }));
  wing(G, { S: [0.1, 0.05, 0.24], L: [0.52, 0.09, 0.1], W: [0.95, 0.1, 0.24], T: [1.22, 0.08, 0.16], r: 0.055, mat: M.long, bone: M.dong, np: 7, ns: 7, a0: 0.05, a1: -1.15, lp0: 0.82, lp1: 0.72, ls0: 0.68, ls1: 0.55, wp: 0.24, reach: 2, two: 0, cov: [[8, 0.36, 0.2, 0.02, 0]] });
  for (let i = -2; i <= 2; i++) { const a = i * 0.17; G.add(feather([i * 0.02, 0.02, -0.42], nrm([Math.sin(a), 0, -Math.cos(a)]), [0, 1, 0], 0.95 - Math.abs(i) * 0.06, 0.2, M.long, { seg: 4, bend: 0.05, ph: 1.5, l: 5, wf: t => t * 0.15 })); }
  for (const v of G.V) if (v.m === M.long) v.ph = 9;   // (bronze, not fire)
  return { g: G, z0: 1.75, len: 3.1 };
}

/* ---------- those that run on four legs ---------- */
// Legs hang straight down; the shader swings them (limb 9 in front, 10 behind) round the hip and folds them at the knee (K.leg in
// 6zzz7-thanthu.js). leg parts: which vertices go with a leg, and how much.
const eye = (G, c, r, dir, n = 9) => both(G, (() => { const d = nrm(dir), X = nrm(crs([0, 1, 0], d)), Y = crs(d, X), V = [], I = [], m = 6; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * 1.65, b = j / n * TAU_, u = add(add(mul(d, Math.cos(a)), X, Math.sin(a) * Math.cos(b)), Y, Math.sin(a) * Math.sin(b)); V.push({ p: add(c, u, r), n: nrm(u), m: M.mat, ao: 1, w: 0, uv: [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)], l: 0, ph: 0 }); if (i < m && j < n) { const q = i * (n + 1) + j; I.push(q, q + n + 2, q + n + 1, q, q + 1, q + n + 2); } } return { V, I }; })());
const legs = (L, hip, o = {}) => v => { const [x, y, z] = v.p; let d = 1e9; for (const q of L) d = Math.min(d, part(q, x, y, z)); const h = z > 0 ? hip[0] : hip[1]; v.l = z > (o.mid || 0) ? 9 : 10; v.w = sm(0.05, 0.52, h - y) * sm(o.near || 0.1, 0, d); if (v.w < 0.004) v.l = 0; };
const four = (f, h) => [...f, ...h];

/* ---------- the kỳ lân: scales, one horn, a mane of flames, hooves of fire ---------- */
function kylan() {
  const G = new Mesh(), F = [K([0.17, -0.05, 0.5], [0.2, -0.52, 0.52], 0.15, 0.085, 0.08), K([0.2, -0.52, 0.52], [0.2, -0.95, 0.48], 0.075, 0.05, 0.04), E([0.2, -0.52, 0.53], [0.08, 0.09, 0.085], 0.04), E([0.2, -1.03, 0.51], [0.075, 0.075, 0.09], 0.04)];
  const H = [E([0.17, -0.12, -0.58], [0.16, 0.32, 0.24], 0.1), K([0.2, -0.22, -0.54], [0.21, -0.52, -0.42], 0.17, 0.095, 0.08), K([0.21, -0.52, -0.42], [0.2, -0.72, -0.72], 0.09, 0.055, 0.05), K([0.2, -0.72, -0.72], [0.2, -1.0, -0.66], 0.055, 0.045, 0.04), E([0.2, -1.05, -0.63], [0.072, 0.072, 0.09], 0.04)], L = four(F, H);
  const body = [E([0, 0.03, 0.44], [0.27, 0.36, 0.4], 0.2), E([0, -0.02, -0.04], [0.245, 0.285, 0.62], 0.2), E([0, 0.05, -0.56], [0.255, 0.31, 0.36], 0.2), K([0, 0.14, 0.58], [0, 0.72, 0.98], 0.25, 0.165, 0.14, { f: [1.1, 1, 1] })];
  const head = [E([0, 0.86, 1.08], [0.19, 0.18, 0.23], 0.1), K([0, 0.86, 1.18], [0, 0.755, 1.56], 0.145, 0.108, 0.08, { f: [0.84, 1.1, 1] }), E([0, 0.785, 1.6], [0.12, 0.082, 0.082], 0.05), E([0.07, 0.825, 1.61], [0.05, 0.045, 0.05], 0.03), K([0.075, 0.99, 1.24], [0.19, 1.04, 1.08], 0.032, 0.045, 0.03), E([0.17, 0.77, 1.12], [0.075, 0.1, 0.11], 0.05), K([0.14, 0.76, 1.24], [0.1, 0.72, 1.56], 0.034, 0.034, 0.025), K([0, 0.72, 1.12], [0, 0.6, 1.46], 0.115, 0.07, 0.04, { f: [0.9, 1.15, 1] }), E([0, 0.585, 1.5], [0.082, 0.045, 0.06], 0.035), ...[1.3, 1.38, 1.46].map(z => K([0, 0.975 - (z - 1.3) * 0.28, z], [0.115, 0.89 - (z - 1.3) * 0.26, z - 0.03], 0.016, 0.01, 0.016)),
    K([0, 0.71, 1.24], [0, 0.655, 1.66], 0.024, 0.075, 0.025, { f: [0.8, 1, 1], cut: 1 }), E([0.092, 0.83, 1.65], [0.024, 0.02, 0.032], 0.015, { cut: 1 }), E([0.165, 0.885, 1.2], [0.05, 0.043, 0.062], 0.02, { cut: 1 })];
  const lf = legs(L, [-0.1, -0.12], { near: 0.09 });
  G.add(light(net([...body, ...L, ...head], [-0.44, -1.16, -1.0], [0.44, 1.14, 1.74], 0.019, M.dau, { fix: v => { lf(v); const [x, y, z] = v.p; if (v.l && y < -0.97) v.m = M.sung; if (z > 1.24 && Math.abs(x) < 0.11 && y < 0.74 && y > 0.6 && (v.n[1] < -0.4 && y > 0.66 || v.n[1] > 0.4 && y < 0.7)) v.m = M.mieng; v.uv = [x, y]; } }), 9500));
  eye(G, [0.146, 0.882, 1.187], 0.046, [0.76, 0.1, 0.62], 12);
  for (const [x, y, z, l] of [[0.082, 0.715, 1.6, 0.1], [0.045, 0.715, 1.645, 0.045], [0.1, 0.725, 1.5, 0.05], [0.112, 0.735, 1.42, 0.045]]) both(G, cone([x, y, z], [-0.05, -1, 0.05], l, 0.018, M.sung, [0, 0, -l * 0.2])); both(G, cone([0.062, 0.64, 1.5], [0.05, 1, 0.1], 0.085, 0.017));
  // the horn of the forehead, ears, beard, whiskers
  G.add(tube([[0, 1.0, 1.17], [0, 1.2, 1.13], [0, 1.42, 1.0], [0, 1.62, 0.78]], [0.056, 0.045, 0.028, 0.003], M.sung, { seg: 16, sides: 9, sec: (a, t) => 1 + 0.1 * Math.sin(t * 60 + a) })); both(G, tube([[0.11, 0.98, 1.02], [0.2, 1.14, 0.9], [0.26, 1.24, 0.7]], [0.03, 0.022, 0.003], M.sung, { seg: 8, sides: 6 }));
  both(G, lock([0.17, 0.95, 1.02], nrm([0.9, 0.4, -0.2]), nrm([0.8, 0.35, -0.8]), 0.27, 0.07, 0.02, M.dau, { side: [0, 0.6, 0.6], w: 0.25 })); both(G, tube([[0.1, 0.78, 1.6], [0.24, 0.76, 1.68], [0.38, 0.84, 1.5], [0.47, 0.8, 1.1], [0.5, 0.74, 0.6]], [0.02, 0.016, 0.012, 0.008, 0.002], M.bom, { seg: 18, sides: 5, l: 6, w: t => t * t * 0.4, ph: 1 }));
  for (let i = -3; i <= 3; i++) G.add(lock([i * 0.025, 0.56, 1.46 - Math.abs(i) * 0.05], nrm([i * 0.08, -1, 0.1]), nrm([i * 0.06, -0.5, -0.9]), rr(0.26, 0.36) - Math.abs(i) * 0.03, 0.032, 0.014, M.bom, { side: [1, 0, 0], ph: i }));
  // the mane from the crown down the neck, along the back, on the elbows and hocks, the tail
  for (let i = 0; i < 17; i++) { const t = i / 16, c = [0, lerp(1.0, 0.36, t), lerp(1.0, 0.42, t)], r = lerp(0.12, 0.24, t); for (const a of [-1.15, -0.72, -0.3, 0.05, 0.4, 0.8, 1.2]) { const an = a + rr(-0.14, 0.14), s = Math.sin(an), k = Math.cos(an); G.add(lock(add(c, [s * r, k * r * 0.55, -k * r * 0.6]), nrm([s * 0.8, k * 0.6 + 0.2, -0.6]), nrm([s * 0.5, 0.28, -1]), rr(0.34, 0.56) * (0.8 + 0.35 * k), rr(0.055, 0.08), 0.022, M.bom, { ph: i * 0.7 + a, w: 0.7 })); } }
  for (let i = 0; i < 15; i++) { const z = 0.3 - i * 0.075; G.add(lock([0, 0.3 + (i > 9 ? 0.03 : 0), z], [0, 0.95, -0.35], nrm([0, 0.4, -1]), rr(0.16, 0.26), 0.05, 0.016, M.bom, { side: [0, 0, 1], w: 0.3, ph: i })); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU_, k = i % 3 ? 1 : 0.55; G.add(lock([Math.cos(a) * 0.05, 0.2 + Math.sin(a) * 0.05, -0.84], nrm([Math.cos(a) * 0.35 * k, 0.75 + Math.sin(a) * 0.3, -0.75]), nrm([Math.cos(a) * 0.3, 0.25 + Math.sin(a) * 0.3, -1]), rr(0.85, 1.3), 0.085, 0.024, M.bom, { ph: i, l: 7, seg: 9, w: 0.55, ao0: 0.65 })); }
  const onLeg = l => g => { for (const v of g.V) { v.l = l; v.w = 1; } return g; }; for (let i = 0; i < 4; i++) { both(G, onLeg(9)(lock([0.2, -0.84 - i * 0.05, 0.42], nrm([0.5, 0.4 - i * 0.25, -0.8]), nrm([0.25, 0.5 - i * 0.2, -1]), rr(0.26, 0.42), 0.05, 0.016, M.bom, { ph: i, seg: 4 }))); both(G, onLeg(10)(lock([0.2, -0.76 - i * 0.07, -0.76], nrm([0.5, 0.4 - i * 0.25, -0.8]), nrm([0.25, 0.5 - i * 0.2, -1]), rr(0.28, 0.46), 0.05, 0.016, M.bom, { ph: i + 2, seg: 4 }))); }
  return { g: G, z0: 1.7, len: 3.5 };
}

/* ---------- the iron horse and the boy of Gióng with his bamboo ---------- */
function ngua() {
  const G = new Mesh(), F = [K([0.15, -0.05, 0.52], [0.17, -0.55, 0.54], 0.135, 0.075, 0.08), K([0.17, -0.55, 0.54], [0.17, -1.02, 0.5], 0.06, 0.042, 0.03), E([0.17, -0.56, 0.55], [0.07, 0.085, 0.075], 0.03), E([0.17, -1.03, 0.51], [0.055, 0.05, 0.06], 0.03), K([0.17, -1.08, 0.53], [0.17, -1.2, 0.57], 0.05, 0.08, 0.03)];
  const H = [E([0.15, -0.1, -0.62], [0.155, 0.32, 0.25], 0.1), K([0.17, -0.2, -0.58], [0.19, -0.5, -0.44], 0.17, 0.095, 0.08), K([0.19, -0.5, -0.44], [0.17, -0.76, -0.76], 0.085, 0.05, 0.05), K([0.17, -0.76, -0.76], [0.17, -1.06, -0.71], 0.05, 0.04, 0.03), K([0.17, -1.08, -0.7], [0.17, -1.2, -0.65], 0.048, 0.078, 0.03)], L = four(F, H);
  const S = [E([0, 0.02, 0.46], [0.245, 0.35, 0.4], 0.2), E([0, -0.02, -0.06], [0.24, 0.28, 0.66], 0.2), E([0, 0.06, -0.62], [0.25, 0.3, 0.34], 0.2), K([0, 0.16, 0.62], [0, 0.88, 1.14], 0.25, 0.135, 0.12, { f: [1.35, 1, 1] }), E([0, 0.95, 1.22], [0.115, 0.15, 0.17], 0.08), K([0, 0.94, 1.28], [0, 0.62, 1.68], 0.115, 0.075, 0.07, { f: [1.1, 1, 1] }), E([0, 0.585, 1.71], [0.075, 0.075, 0.07], 0.04), E([0.1, 0.84, 1.25], [0.045, 0.12, 0.11], 0.05), K([0, 0.72, 1.34], [0, 0.52, 1.6], 0.07, 0.045, 0.03), K([0.06, 1.05, 1.13], [0.085, 1.24, 1.12], 0.04, 0.01, 0.03), K([0, 0.6, 1.55], [0, 0.5, 1.76], 0.012, 0.035, 0.015, { f: [0.7, 1, 1], cut: 1 }), E([0.052, 0.63, 1.755], [0.02, 0.026, 0.024], 0.012, { cut: 1 }), ...L];
  const lf = legs(L, [-0.1, -0.12], { near: 0.09 });
  G.add(light(net(S, [-0.4, -1.3, -1.02], [0.4, 1.32, 1.82], 0.019, M.sat, { fix: v => { lf(v); if (v.l && v.p[1] < -1.07) v.m = M.sung; v.uv = [v.p[0], v.p[1]]; } }), 8600));
  eye(G, [0.107, 0.965, 1.3], 0.034, [0.86, 0.1, 0.5], 9);
  // mane and tail of fire, the breath
  for (let i = 0; i < 22; i++) { const t = i / 21, c = [0, lerp(1.13, 0.42, t), lerp(1.06, 0.42, t)]; for (const s of [-1, 0, 1]) G.add(lock(add(c, [s * 0.05, 0, 0]), nrm([s * 0.35, 0.85, -0.55]), nrm([s * 0.25, 0.32, -1]), rr(0.34, 0.6), rr(0.05, 0.075), 0.02, M.bom, { ph: i * 0.6 + s, w: 0.8, ao0: 0.7 })); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU_, k = i % 3 ? 1 : 0.55; G.add(lock([Math.cos(a) * 0.05, 0.22 + Math.sin(a) * 0.05, -0.9], nrm([Math.cos(a) * 0.3 * k, 0.55 + Math.sin(a) * 0.3, -0.9]), nrm([Math.cos(a) * 0.25, 0.05 + Math.sin(a) * 0.25, -1]), rr(0.95, 1.45), 0.08, 0.024, M.bom, { ph: i, l: 7, seg: 9, w: 0.5, ao0: 0.7 })); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, k = (i % 4) / 4 + 0.15; G.add(lock([Math.cos(a) * 0.012, 0.545 + Math.sin(a) * 0.012, 1.68], nrm([Math.cos(a) * 0.14, -0.32 + Math.sin(a) * 0.14, 1]), nrm([Math.cos(a) * 0.4 * k, 0.06 + Math.sin(a) * 0.36 * k, 1]), rr(0.8, 1.75), rr(0.1, 0.17), 0.07, M.lua, { ph: i * 1.7, l: 5, seg: 8, w: 1.6, ao0: 0.9 })); }
  // armour of the horse: plates over chest and rump, saddle cloth, reins
  const shell = (c, r, a0, a1, z0, z1, mt, o = {}) => { const V = [], I = [], n = 14, k = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = lerp(a0, a1, i / n), z = lerp(z0, z1, j / k), q = o.r ? o.r(j / k) : 1, d = [Math.sin(a), Math.cos(a), 0]; V.push({ p: [c[0] + d[0] * r[0] * q, c[1] + d[1] * r[1] * q, z], n: nrm([d[0] / r[0], d[1] / r[1], 0]), m: mt, ao: 1, w: 0, uv: [i / n * 6, j / k * 2], l: 0, ph: 0 }); if (i < n && j < k) { const e = i * (k + 1) + j; I.push(e, e + 1, e + k + 2, e, e + k + 2, e + k + 1); } } return { V, I }; };
  G.add(shell([0, -0.02], [0.285, 0.315], -2.0, 2.0, -0.34, 0.22, M.vai)); both(G, tube([[0.07, 0.6, 1.66], [0.17, 0.72, 1.2], [0.24, 0.62, 0.7], [0.12, 0.66, 0.4]], [0.012, 0.012, 0.012, 0.012], M.sung, { seg: 14, sides: 5 }));
  // the boy: legs round the horse, gold armour, one hand at the reins, the bamboo raised in the other
  const B = [E([0, 0.45, -0.05], [0.15, 0.13, 0.13], 0.06), K([0, 0.5, -0.05], [0, 0.88, 0.0], 0.13, 0.155, 0.06, { f: [0.86, 1, 1.1] }), K([0.09, 0.42, 0], [0.31, 0.22, 0.22], 0.095, 0.075, 0.05), K([0.31, 0.22, 0.22], [0.32, -0.16, 0.08], 0.068, 0.05, 0.03), K([0.32, -0.17, 0.08], [0.33, -0.22, 0.24], 0.05, 0.036, 0.02), E([0.17, 0.92, 0], [0.085, 0.075, 0.085], 0.04), K([0, 0.98, 0.01], [0, 1.08, 0.03], 0.058, 0.055, 0.03), E([0, 1.19, 0.05], [0.1, 0.125, 0.115], 0.03), E([0, 1.17, 0.165], [0.018, 0.024, 0.02], 0.015), E([0.1, 1.18, 0.04], [0.02, 0.035, 0.025], 0.015),
    K([0.18, 0.92, 0], [0.27, 0.7, 0.14], 0.058, 0.045, 0.03, { one: 1 }), K([0.27, 0.7, 0.14], [0.12, 0.66, 0.38], 0.043, 0.035, 0.02, { one: 1 }), E([0.12, 0.66, 0.4], [0.04, 0.045, 0.045], 0.02, { one: 1 }), K([-0.18, 0.93, 0], [-0.42, 1.0, 0.02], 0.058, 0.048, 0.03, { one: 1 }), K([-0.42, 1.0, 0.02], [-0.47, 1.28, 0.1], 0.045, 0.036, 0.02, { one: 1 }), E([-0.47, 1.32, 0.11], [0.048, 0.05, 0.055], 0.02, { one: 1 })];
  G.add(light(net(B, [-0.56, -0.3, -0.24], [0.42, 1.36, 0.5], 0.0135, M.sung, { fix: v => { const [x, y, z] = v.p; v.m = y > 1.02 && Math.abs(x) < 0.16 || y > 1.02 && x < -0.4 || z > 0.34 && y > 0.6 ? M.da : y < 0.4 && Math.abs(x) > 0.1 && y > -0.02 ? M.vai : M.sung; v.uv = [x * 8, y * 8]; } }), 3600));
  G.add(tube([[0, 1.215, 0.045], [0, 1.27, 0.045], [0, 1.34, 0.04], [0, 1.42, 0.035], [0, 1.52, 0.03]], [0.128, 0.118, 0.075, 0.022, 0.004], M.sung, { seg: 10, sides: 12, up: [0, 0, 1] })); for (let i = 0; i < 5; i++) G.add(lock([0, 1.5, 0.03], nrm([(i - 2) * 0.12, 0.8, -0.6]), nrm([(i - 2) * 0.12, 0.05, -1]), rr(0.3, 0.45), 0.04, 0.012, M.bom, { ph: i }));
  for (let i = 0; i < 7; i++) G.add(lock([(i - 3) * 0.045, 0.92, -0.13], nrm([(i - 3) * 0.05, 0.25, -1]), nrm([(i - 3) * 0.08, -0.1, -1]), rr(0.75, 1.0), 0.07, 0.014, M.vai, { side: [1, 0, 0], ph: i * 0.5, l: 7, w: 0.5, seg: 8 }));
  const hand = [-0.47, 1.32, 0.11], bd = nrm([0.1, 0.3, 1]); for (const [x, y, a, l] of [[0, 0, 0, 1.7], [0.035, 0.02, 0.05, 1.5], [-0.03, 0.03, -0.05, 1.6], [0.0, -0.035, 0.02, 1.4]]) { const d = nrm(add(bd, [a, a * 0.6, 0])), o = add(hand, [x, y, 0]), a0 = add(o, d, -0.75), a1 = add(o, d, l); G.add(tube([a0, mixv(a0, a1, 0.5), add(a1, [0, 0.05, 0])], [0.024, 0.021, 0.008], M.tre, { seg: 34, sides: 6, sec: (_, t) => 1 + 0.28 * Math.pow(Math.max(0, Math.cos(t * 44)), 24) })); for (let i = 0; i < 9; i++) { const t = 0.55 + i / 9 * 0.45, b = mixv(a0, a1, t), an = i * 2.4 + x * 90; G.add(feather(b, nrm([Math.cos(an) * 0.75, Math.sin(an) * 0.75, 0.62]), nrm([-Math.sin(an), Math.cos(an), 0.2]), rr(0.2, 0.34), 0.05, M.tre, { seg: 3, bend: -0.3, l: 5, wf: t => t * 0.3, ph: 9 })); } }
  return { g: G, z0: 1.8, len: 3.5 };
}

/* ---------- a tiger (five of them, each its own colour) ---------- */
function ho() {
  const G = new Mesh(), F = [K([0.17, -0.05, 0.5], [0.18, -0.42, 0.5], 0.155, 0.095, 0.08), K([0.18, -0.42, 0.5], [0.18, -0.76, 0.5], 0.09, 0.07, 0.05), E([0.18, -0.8, 0.56], [0.1, 0.07, 0.13], 0.05)];
  const H = [E([0.17, -0.1, -0.62], [0.15, 0.27, 0.25], 0.1), K([0.18, -0.18, -0.58], [0.2, -0.42, -0.46], 0.17, 0.1, 0.08), K([0.2, -0.42, -0.46], [0.18, -0.6, -0.74], 0.09, 0.06, 0.05), K([0.18, -0.6, -0.74], [0.18, -0.78, -0.68], 0.058, 0.055, 0.04), E([0.18, -0.81, -0.62], [0.09, 0.062, 0.13], 0.05)], L = four(F, H);
  const S = [E([0, 0.02, 0.44], [0.245, 0.3, 0.4], 0.2), E([0, -0.02, -0.08], [0.22, 0.245, 0.62], 0.2), E([0, 0.03, -0.62], [0.225, 0.26, 0.32], 0.2), K([0, 0.1, 0.62], [0, 0.26, 0.98], 0.235, 0.2, 0.14), E([0, 0.33, 1.08], [0.225, 0.205, 0.22], 0.08), E([0.15, 0.25, 1.1], [0.1, 0.12, 0.13], 0.06), K([0, 0.33, 1.2], [0, 0.285, 1.36], 0.085, 0.065, 0.05), E([0.055, 0.235, 1.35], [0.075, 0.065, 0.085], 0.04), E([0, 0.305, 1.42], [0.05, 0.035, 0.035], 0.025), K([0, 0.19, 1.16], [0, 0.115, 1.31], 0.09, 0.055, 0.03), E([0.095, 0.435, 1.2], [0.055, 0.03, 0.05], 0.04), E([0.165, 0.52, 1.02], [0.075, 0.085, 0.032], 0.04), E([0.172, 0.525, 1.05], [0.044, 0.052, 0.03], 0.02, { cut: 1 }), K([0, 0.19, 1.24], [0, 0.155, 1.46], 0.016, 0.05, 0.02, { f: [0.62, 1, 1], cut: 1 }), E([0.105, 0.36, 1.27], [0.036, 0.03, 0.045], 0.018, { cut: 1 }), ...L];
  const lf = legs(L, [-0.08, -0.1], { near: 0.09 });
  G.add(light(net(S, [-0.36, -0.92, -0.98], [0.36, 0.64, 1.5], 0.0155, M.ho, { fix: v => { lf(v); const [x, y, z] = v.p; if (z > 1.25 && Math.abs(x) < 0.09 && y < 0.225 && y > 0.12 && (v.n[1] < -0.4 && y > 0.17 || v.n[1] > 0.4 && y < 0.19)) v.m = M.mieng; v.uv = [z, y]; } }), 5600));
  eye(G, [0.098, 0.358, 1.256], 0.034, [0.5, 0.12, 0.86], 9); for (const [x, z, l] of [[0.055, 1.385, 0.085], [0.025, 1.405, 0.03]]) both(G, cone([x, 0.205, z], [0, -1, 0.05], l, 0.014, M.sung)); both(G, cone([0.042, 0.135, 1.32], [0, 1, 0.1], 0.06, 0.012));
  G.add(tube([[0, 0.12, -0.86], [0, 0.14, -1.1], [0, 0.34, -1.38], [0, 0.62, -1.5], [0, 0.84, -1.74], [0, 0.82, -2.0]], [0.07, 0.056, 0.05, 0.048, 0.046, 0.022], M.ho, { seg: 26, sides: 8, l: 7, w: t => t * t * 0.45, ph: 2, vk: 0 }));
  for (let i = 0; i < 6; i++) both(G, tube([[0.085, 0.235 - i * 0.014, 1.39], [0.2, 0.24 - i * 0.03, 1.38 - i * 0.02], [0.36 - i * 0.02, 0.2 - i * 0.045, 1.26 - i * 0.03]], [0.005, 0.004, 0.001], M.sung, { seg: 4, sides: 3 }));
  for (let i = 0; i < 9; i++) both(G, lock([0.19, 0.34 - i * 0.03, 1.02 - (i % 3) * 0.03], nrm([0.8, -0.2, -0.3]), nrm([0.45, -0.5, -0.8]), rr(0.12, 0.2), 0.035, 0.012, M.ho, { ph: i, w: 0.2, seg: 3 }));
  const claw = l => g => { for (const v of g.V) { v.l = l; v.w = 1; } return g; }; for (const x of [0.12, 0.165, 0.21, 0.25]) { both(G, claw(9)(cone([x, -0.81, 0.67], [0, -0.35, 1], 0.06, 0.014, M.sung, [0, -0.02, 0]))); both(G, claw(10)(cone([x - 0.005, -0.82, -0.5], [0, -0.35, 1], 0.055, 0.013, M.sung, [0, -0.02, 0]))); }
  return { g: G, z0: 1.46, len: 3.4 };
}

/* ---------- the elephant with nine tusks ---------- */
function voi() {
  const G = new Mesh(), F = [K([0.3, -0.15, 0.55], [0.32, -0.75, 0.56], 0.25, 0.175, 0.12), K([0.32, -0.75, 0.56], [0.32, -1.32, 0.56], 0.165, 0.165, 0.06), E([0.32, -1.38, 0.59], [0.2, 0.1, 0.21], 0.06)], H = [E([0.27, -0.2, -0.72], [0.24, 0.42, 0.33], 0.12), K([0.3, -0.35, -0.68], [0.31, -0.8, -0.62], 0.24, 0.17, 0.1), K([0.31, -0.8, -0.62], [0.31, -1.32, -0.7], 0.165, 0.16, 0.06), E([0.31, -1.38, -0.67], [0.195, 0.1, 0.2], 0.06)], L = four(F, H);
  const S = [E([0, 0.06, 0.42], [0.48, 0.56, 0.56], 0.25), E([0, 0.02, -0.2], [0.52, 0.56, 0.78], 0.25), E([0, 0.05, -0.76], [0.44, 0.5, 0.42], 0.25), K([0, 0.3, 0.8], [0, 0.42, 1.08], 0.38, 0.32, 0.15), E([0, 0.55, 1.22], [0.31, 0.36, 0.32], 0.12), E([0.12, 0.83, 1.2], [0.17, 0.15, 0.19], 0.1), E([0.2, 0.36, 1.32], [0.13, 0.17, 0.19], 0.08), K([0, 0.4, 1.4], [0, 0.12, 1.62], 0.2, 0.17, 0.1), K([0, 0.22, 1.2], [0, 0.0, 1.44], 0.13, 0.07, 0.05), E([0.268, 0.55, 1.36], [0.045, 0.035, 0.05], 0.03, { cut: 1 }), ...L];
  const lf = legs(L, [-0.25, -0.28], { near: 0.13 });
  G.add(light(net(S, [-0.66, -1.52, -1.24], [0.66, 1.04, 1.86], 0.031, M.voi, { fix: v => { lf(v); if (v.l && v.p[1] < -1.36 && v.n[2] > 0.3) v.m = M.sung; v.uv = [v.p[2], v.p[1]]; } }), 6800));
  // the trunk, thrown up; ears; tail
  G.add(tube([[0, 0.18, 1.5], [0, -0.1, 1.72], [0, -0.22, 2.0], [0, -0.08, 2.3], [0, 0.24, 2.46], [0, 0.6, 2.42], [0, 0.84, 2.24]], [0.2, 0.165, 0.138, 0.115, 0.095, 0.08, 0.062], M.voi, { seg: 44, sides: 14, sec: (a, t) => 1 + 0.035 * Math.sin(t * 150), l: 11, w: t => t * t }));
  { const V = [], I = [], n = 12, k = 9; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = lerp(-2.05, 1.75, i / n), u = j / k, r = (0.62 + 0.13 * Math.cos(a * 1.3 - 0.4)) * u, rf = Math.sin(a * 5 + u * 2) * 0.03 * u; V.push({ p: [0.27 + Math.max(0, Math.cos(a)) * r * 0.86 + 0.05 * u + (Math.cos(a) < 0 ? Math.cos(a) * r * 0.3 : 0), 0.5 + Math.sin(a) * r * 0.95, 1.14 - u * 0.3 - u * u * 0.12 + rf], n: nrm([0.35, 0, 1]), m: M.voi, ao: 0.6 + 0.4 * u, w: u * u, uv: [a, u], l: 4, ph: 0 }); if (i < n && j < k) { const q = i * (k + 1) + j; I.push(q, q + k + 2, q + 1, q, q + k + 1, q + k + 2); } } both(G, { V, I }); }
  G.add(tube([[0, 0.18, -1.12], [0, 0.0, -1.32], [0, -0.32, -1.4], [0, -0.62, -1.38]], [0.05, 0.035, 0.026, 0.02], M.voi, { seg: 12, sides: 6, l: 7, w: t => t * 0.3 })); for (let i = 0; i < 6; i++) G.add(lock([0, -0.6, -1.38], nrm([(i - 2.5) * 0.12, -1, 0]), nrm([(i - 2.5) * 0.1, -1, -0.3]), 0.3, 0.03, 0.012, M.bom, { ph: i, w: 0.4 }));
  // nine tusks: four on each side, fanned out, and one in the middle
  [[0.17, 0.12, 1.5, 0.95, 0.075, 0.1, 0.35], [0.21, 0.2, 1.46, 0.82, 0.062, 0.42, 0.45], [0.245, 0.28, 1.42, 0.68, 0.052, 0.78, 0.5], [0.265, 0.36, 1.37, 0.54, 0.043, 1.1, 0.5]].forEach(([x, y, z, l, r, a, up]) => both(G, tube([[x, y, z], [x + Math.sin(a) * l * 0.38, y - 0.14, z + l * 0.42], [x + Math.sin(a) * l * 0.62, y - 0.02 + up * 0.1, z + l * 0.82], [x + Math.sin(a) * l * 0.66, y + up * 0.75, z + l]], [r, r * 0.88, r * 0.6, 0.004], M.sung, { seg: 16, sides: 8 })));
  G.add(tube([[0, -0.02, 1.4], [0, -0.34, 1.66], [0, -0.46, 2.04], [0, -0.32, 2.36]], [0.06, 0.054, 0.036, 0.004], M.sung, { seg: 14, sides: 8 })); eye(G, [0.252, 0.55, 1.355], 0.04, [0.9, 0.05, 0.42], 9);
  // the cloth of the back and the forehead
  { const V = [], I = [], n = 22, k = 10; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = lerp(-1.95, 1.95, i / n), z = lerp(-0.82, 0.42, j / k), q = Math.sqrt(Math.max(0.05, 1 - ((z + 0.2) / 1.75) ** 2)), d = [Math.sin(a), Math.cos(a), 0]; V.push({ p: [d[0] * 0.575 * q, 0.04 + d[1] * 0.62 * q, z], n: nrm([d[0], d[1], 0]), m: M.vai, ao: 1, w: 0, uv: [i / n * 8, j / k * 3], l: 0, ph: 0 }); if (i < n && j < k) { const e = i * (k + 1) + j; I.push(e, e + 1, e + k + 2, e, e + k + 2, e + k + 1); } } G.add({ V, I }); for (let i = 0; i <= 10; i++) both(G, cone([0.545, -0.2, -0.78 + i * 0.118], [0.1, -1, 0], 0.15, 0.022, M.sung)); }
  G.add(lock([0, 0.99, 1.3], nrm([0, -0.1, 1]), nrm([0, -1, 0.35]), 0.5, 0.17, 0.02, M.vai, { side: [1, 0, 0], w: 0, seg: 6, l: 0 })); G.add(tube([[-0.36, 0.72, 1.12], [-0.2, 0.93, 1.3], [0, 0.98, 1.36], [0.2, 0.93, 1.3], [0.36, 0.72, 1.12]], [0.022, 0.022, 0.03, 0.022, 0.022], M.sung, { seg: 20, sides: 6 }));
  return { g: G, z0: 2.45, len: 3.9 };
}

/* ---------- a carp on its way to become a dragon ---------- */
function chep() {
  const G = new Mesh(), S = [E([0, 0.02, 0.35], [0.25, 0.36, 0.55], 0.2), E([0, 0.0, -0.15], [0.225, 0.33, 0.7], 0.2), K([0, 0.0, -0.6], [0, 0.0, -1.12], 0.17, 0.075, 0.14, { f: [1.25, 0.8, 1] }), E([0, 0.0, 0.82], [0.185, 0.235, 0.3], 0.12), E([0, -0.045, 1.06], [0.11, 0.095, 0.11], 0.07), E([0, -0.065, 1.17], [0.05, 0.035, 0.045], 0.02, { cut: 1 }), E([0.165, 0.055, 0.9], [0.035, 0.035, 0.035], 0.02, { cut: 1 }), K([0.21, 0.16, 0.62], [0.225, -0.14, 0.6], 0.012, 0.012, 0.02)];
  G.add(light(net(S, [-0.32, -0.42, -1.26], [0.32, 0.46, 1.24], 0.0175, M.chep, { fix: v => { v.uv = [v.p[2], v.p[1]]; } }), 3000)); eye(G, [0.152, 0.055, 0.9], 0.036, [0.95, 0.05, 0.25], 9);
  both(G, tube([[0.085, -0.08, 1.12], [0.17, -0.18, 1.16], [0.24, -0.26, 1.06]], [0.014, 0.01, 0.002], M.vay, { seg: 8, sides: 4 })); both(G, tube([[0.1, -0.06, 1.06], [0.24, -0.1, 1.06], [0.36, -0.12, 0.9], [0.42, -0.06, 0.66]], [0.013, 0.01, 0.007, 0.002], M.vay, { seg: 10, sides: 4, l: 5, w: t => t * 0.2 }));
  const F = (b, d, n, l, w, o) => feather(b, nrm(d), nrm(n), l, w, M.vay, { seg: 6, l: 5, wf: t => t * t * 0.55, ...o });
  for (let i = 0; i < 11; i++) { const t = i / 10; G.add(F([0, 0.36 - t * 0.12, 0.42 - t * 0.85], [0, 0.85 - t * 0.35, -0.55 - t * 0.3], [1, 0, 0], lerp(0.52, 0.24, t) * (i ? 1 : 0.8), 0.17, { ph: t * 2 })); }
  for (let i = 0; i < 9; i++) { const a = lerp(-1.02, 1.02, i / 8), l = 0.62 + 0.55 * Math.pow(Math.abs(Math.sin(a)), 1.5); G.add(F([0, Math.sin(a) * 0.07, -1.1], [0, Math.sin(a), -Math.cos(a) * 0.85], [1, 0, 0], l * 1.12, 0.25, { ph: i * 0.3, seg: 8 })); }
  for (let i = 0; i < 6; i++) { const a = lerp(-0.1, 0.95, i / 5); both(G, F([0.2, -0.16, 0.58 - i * 0.02], [Math.cos(a), -0.35, -Math.sin(a) - 0.25], [0.3, 1, 0], 0.62 - i * 0.05, 0.14, { ph: i * 0.2 + 3 })); both(G, F([0.12, -0.3, -0.08 - i * 0.02], [Math.cos(a) * 0.7, -0.6, -Math.sin(a) - 0.3], [0.5, 0.8, 0], 0.42 - i * 0.03, 0.11, { ph: i * 0.2 + 5 })); }
  for (let i = 0; i < 5; i++) G.add(F([0, -0.27, -0.6 - i * 0.05], [0, -0.8, -0.6 - i * 0.1], [1, 0, 0], 0.4 - i * 0.04, 0.12, { ph: i }));
  return { g: G, z0: 1.16, len: 3.3 };
}

/* ---------- the scans ---------- */
function glb(f) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), B = b.subarray(28 + n), CT = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], [fn, s] = CT[a.componentType], c = NC[a.type], st = v.byteStride || s * c, o = (v.byteOffset || 0) + (a.byteOffset || 0), r = []; for (let k = 0; k < a.count; k++) { const q = []; for (let e = 0; e < c; e++) q.push(B[fn](o + k * st + e * s)); r.push(c === 1 ? q[0] : q); } return r; };
  const img = i => { const v = j.bufferViews[j.images[j.textures[i].source].bufferView]; return Buffer.from(B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); };
  const prim = i => { const p = j.meshes[i].primitives[0], P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), U = acc(p.attributes.TEXCOORD_0), I = acc(p.indices); return { V: P.map((q, k) => ({ p: q, n: N[k], m: M.anh, ao: 1, w: 0, uv: [U[k][0] - Math.floor(U[k][0]), U[k][1] - Math.floor(U[k][1])], l: 0, ph: 0 })), I }; };
  return { j, img, prim };
}
async function caong(f) {
  const s = glb(f), i = s.j.meshes.findIndex(m => s.j.accessors[m.primitives[0].attributes.POSITION].count > 1000), g = s.prim(i); let lo = 0, hi = 0; for (const v of g.V) { if (v.p[2] < -2.3) lo = Math.max(lo, Math.abs(v.p[0])); if (v.p[2] > 1.7) hi = Math.max(hi, Math.abs(v.p[0])); }
  const turn = hi > lo; const G = new Mesh(); G.add(g, v => { if (turn) { v.p = [-v.p[0], v.p[1], -v.p[2]]; v.n = [-v.n[0], v.n[1], -v.n[2]]; } const x = Math.abs(v.p[0]); if (x > 0.42 && v.p[2] > -1.2) { v.l = 1; v.w = clamp((x - 0.42) / 0.75, 0, 1); } return v; });
  let a = 1e9, b = -1e9; for (const v of G.V) { a = Math.min(a, v.p[2]); b = Math.max(b, v.p[2]); } console.log('  cá ông: đuôi', turn ? 'phía +z, đã xoay' : 'phía -z', lo.toFixed(2), hi.toFixed(2));
  return { g: G, z0: b, len: b - a, tex: 'data:image/webp;base64,' + (await sharp(s.img(0)).resize(1024, 1024).webp({ quality: 74 }).toBuffer()).toString('base64') };
}
async function rua(f) {
  const s = glb(f), G = new Mesh(), tf = v => { v.p = [v.p[0] - 0.01, v.p[2] - 0.13, -v.p[1]]; v.n = [v.n[0], v.n[2], -v.n[1]]; return v; }, bi = s.j.meshes.findIndex(m => /body/.test(m.name));
  G.add(light(s.prim(bi), 9500), v => { tf(v); const [x, , z] = v.p, e = Math.sqrt((x / 0.355) ** 2 + ((z + 0.09) / 0.46) ** 2), head = Math.abs(x) < 0.15 && z > 0.28; if (!head && e > 0.93) { v.w = clamp((e - 0.93) / 0.55, 0, 1); v.l = z > 0 ? 1 : 2; } return v; });
  s.j.meshes.forEach((m, i) => { if (/^eye/.test(m.name)) G.add(light(s.prim(i), 90), v => { tf(v); v.m = M.mat; const c = v.p[0] > 0 ? 1 : -1; v.uv = [v.n[2], v.n[1]]; v.n = nrm(v.n); return v; }); else if (/claw/.test(m.name)) G.add(light(s.prim(i), 60), v => { tf(v); v.m = M.sung; const e = Math.sqrt((v.p[0] / 0.355) ** 2 + ((v.p[2] + 0.09) / 0.46) ** 2); v.w = clamp((e - 0.93) / 0.55, 0, 1); v.l = v.p[2] > 0 ? 1 : 2; return v; }); });
  // the little tower on its back: three storeys with lit arches (uv: x = arches, y = height of the storey)
  let top = -1; for (const v of G.V) if (Math.hypot(v.p[0], v.p[2] + 0.12) < 0.09) top = Math.max(top, v.p[1]); const box = (y, w, h, d, nx, nz, ph) => { for (const [n, r, W, D, a] of [[[0, 0, 1], [1, 0, 0], w, d, nx], [[0, 0, -1], [-1, 0, 0], w, d, nx], [[1, 0, 0], [0, 0, -1], d, w, nz], [[-1, 0, 0], [0, 0, 1], d, w, nz]]) { const V = [], c = [0, y, -0.12]; for (const [s1, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) V.push({ p: add(add(add(c, n, D / 2), r, s1 * W / 2), [0, 1, 0], t * h), n, m: M.thap, ao: 1, w: 0, uv: [(s1 + 1) / 2 * a, t], l: 0, ph }); G.add({ V, I: [0, 1, 2, 0, 2, 3] }); } };
  const slab = (y, w, d, h) => { const c = [0, y, -0.12], V = [], I = []; for (const [n, r, u, W, H, D] of [[[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d, h], [[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h, d], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h, d], [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h, w], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h, w]]) { const b = V.length; for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) V.push({ p: add(add(add(add(c, [0, h / 2, 0]), n, D / 2), r, a * W / 2), u, e * H / 2), n, m: M.thap, ao: 1, w: 0, uv: [0, -1], l: 0, ph: 0 }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } G.add({ V, I }); };
  const y = top - 0.012; slab(y, 0.27, 0.2, 0.022); box(y + 0.022, 0.22, 0.085, 0.15, 3, 2, 0); slab(y + 0.107, 0.245, 0.175, 0.01); box(y + 0.117, 0.175, 0.07, 0.115, 3, 2, 0); slab(y + 0.187, 0.2, 0.14, 0.01); box(y + 0.197, 0.105, 0.06, 0.075, 1, 1, 0); slab(y + 0.257, 0.135, 0.105, 0.012); slab(y + 0.269, 0.085, 0.062, 0.022);
  // the sword of the lake across its mouth
  let hz = -1, hy = 0; for (const v of G.V) if (v.m === M.anh && v.p[2] > hz) { hz = v.p[2]; hy = v.p[1]; } const Y = hy - 0.012, Z = hz - 0.035; G.add(tube([[-0.13, Y, Z], [0.1, Y, Z], [0.36, Y, Z], [0.42, Y, Z]], [0.018, 0.018, 0.015, 0.001], M.guom, { f: [1, 0.22], seg: 14, sides: 6, up: [0, 1, 0] })); G.add(tube([[-0.25, Y, Z], [-0.14, Y, Z]], [0.011, 0.011], M.sung, { seg: 3, sides: 6 })); G.add(tube([[-0.135, Y - 0.045, Z], [-0.135, Y + 0.045, Z]], [0.011, 0.011], M.sung, { seg: 3, sides: 6, up: [1, 0, 0] })); G.add(tube([[-0.27, Y, Z], [-0.245, Y, Z]], [0.019, 0.019], M.sung, { seg: 3, sides: 7 }));
  let a = 1e9, b = -1e9; for (const v of G.V) { a = Math.min(a, v.p[2]); b = Math.max(b, v.p[2]); } const ti = s.j.materials[s.j.meshes[bi].primitives[0].material], sg = (ti.extensions || {}).KHR_materials_pbrSpecularGlossiness, tx = sg ? sg.diffuseTexture.index : ti.pbrMetallicRoughness.baseColorTexture.index;
  return { g: G, z0: b, len: b - a, tex: 'data:image/webp;base64,' + (await sharp(s.img(tx)).resize(1024, 1024).removeAlpha().webp({ quality: 74 }).toBuffer()).toString('base64') };
}

/* ---------- writing ---------- */
function pack(name, o) {
  const V = o.g.V, I = o.g.I; let m = 0, u = 0; for (const v of V) for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(v.p[k])); for (const v of V) u = Math.max(u, Math.abs(v.uv[0]), Math.abs(v.uv[1])); u = Math.max(u, 1);
  const b = Buffer.alloc(V.length * 20); V.forEach((v, i) => { const q = i * 20, n = nrm(v.n); for (let k = 0; k < 3; k++) { b.writeInt16LE(Math.round(clamp(v.p[k] / m, -1, 1) * 32767), q + k * 2); b.writeInt8(Math.round(clamp(n[k], -1, 1) * 127), q + 8 + k); } b[q + 6] = v.m; b[q + 7] = Math.round(clamp(v.ao, 0, 1) * 255); b[q + 11] = Math.round(clamp(v.w, 0, 1) * 127); b.writeInt16LE(Math.round(v.uv[0] / u * 32767), q + 12); b.writeInt16LE(Math.round(v.uv[1] / u * 32767), q + 14); b[q + 16] = v.l; b[q + 17] = Math.round(((v.ph / 12 % 1) + 1) % 1 * 255); });
  if (V.length > 65535) throw new Error(name + ' quá nhiều đỉnh'); const P = new Float32Array(V.length * 3); V.forEach((v, i) => P.set(v.p, i * 3)); const lo = MS.simplify(Uint32Array.from(I), P, 3, Math.round(I.length / 3 * 0.4) * 3, 0.05, ['Permissive'])[0];
  const i16 = a => Buffer.from(Uint16Array.from(a).buffer).toString('base64'), r = { n: V.length, m: +m.toFixed(5), us: +u.toFixed(5), z0: +o.z0.toFixed(4), len: +o.len.toFixed(4), v: b.toString('base64'), i: i16(I), j: i16(lo) }; if (o.tex) r.tex = o.tex; console.log(name.padEnd(8), V.length, 'đỉnh', I.length / 3, 'tam giác, nhẹ', lo.length / 3, '·', Math.round(JSON.stringify(r).length / 1024) + ' KB'); return r;
}
(async () => {
  ({ MeshoptSimplifier: MS } = await import(require.resolve('meshoptimizer').replace(/index\.\w+$/, 'index.js')).catch(() => require('meshoptimizer'))); await MS.ready; MS.useExperimentalFeatures = true; const t0 = Date.now(), out = path.join(__dirname, '..', 'src', '3z3-thanthudata.js'), T = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8').replace(/^[\s\S]*?const TTD = /, '').replace(/;\s*$/, '')) : {};
  const BY = { rong, phuong, lac, kylan, ngua, ho, voi, chep, caong, rua }; for (const a of process.argv.slice(2)) { const [k, f] = a.split('='); if (!BY[k]) throw new Error('không có ' + k); if (f) sharp = sharp || require('sharp'); seed = 7; T[k] = pack(k, await BY[k](f)); }
  fs.writeFileSync(out, "'use strict';\n// Made by tools/make-thanthu.js, do not edit. Whale: \"Blue Whale - Textured\" by Bohdan Lvov; turtle: \"Model 53A - Flatback Sea Turtle\" by DigitalLife3D (Sketchfab, CC BY 4.0). The others: modelled by the tool.\nconst TTD = " + JSON.stringify(T) + ';\n'); console.log(Math.round(fs.statSync(out).size / 1024) + ' KB', Math.round((Date.now() - t0) / 1000) + ' s');
})();
