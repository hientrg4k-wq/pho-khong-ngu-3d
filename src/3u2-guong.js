'use strict';
/* ---------- car mirrors that show what is really behind ---------- */
// User's request: the rear-view mirror and the wing mirrors reflect the real street behind the car.
// The glass is found once in each model (the patch of triangles that looks backwards, where a mirror sits),
// kept as a flat polygon in the car's space. While the player looks out of a car (or rides a bike) in first
// person, one mirror a turn gets a fresh picture: the scene drawn again, small, by a second camera that looks
// back (drawScene(true) in 3d-view.js). The polygon then shows that picture, left and right swapped.
// Things behind the player are not in the frame's lists by themselves: while drawWorldDynamic fills them,
// inViewAt also accepts what the mirror of this turn sees (mirSees).
const MIR = { on: true, n: 0, turn: 0, skip: 0, list: [], cur: null, dyn: false, W: 512, H: 192, fbo: null, tex: [], P: null, vao: null, buf: null, far: 760,
  view: new Float32Array(16), proj: new Float32Array(16), vp: new Float32Array(16), planes: [], eye: [0, 0, 0], fwd: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], tanX: 1, tanY: 1 };
for (let i = 0; i < 6; i++) MIR.planes.push(new Float32Array(4));
const VS_MIR = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aU; uniform mat4 uVP; out vec4 vU;
void main() { vU = aU; gl_Position = uVP * vec4(aP, 1.0); }`;
// uKind 0: the inside mirror, framed by the rear window with two head rests; 1: a wing mirror
const FS_MIR = `#version 300 es
precision highp float; in vec4 vU; uniform sampler2D uTex; uniform float uKind; uniform float uLit; out vec4 o;
void main() {
  vec3 c = texture(uTex, vU.xy).rgb * vec3(0.9, 0.94, 0.97);
  if (uKind < 0.5) {
    vec2 q = vU.zw, w = vec2(q.x / (0.9 - 0.08 * q.y), (q.y - 0.06) / 0.86); float f = pow(abs(w.x), 5.0) + pow(abs(w.y), 5.0);
    vec2 h = vec2((abs(q.x) - 0.42) / 0.17, (q.y + 1.0) / 0.62); float r = pow(abs(h.x), 3.0) + pow(abs(h.y), 3.0);
    c = mix(vec3(0.05, 0.05, 0.055) * uLit, c, (1.0 - smoothstep(0.92, 1.08, f)) * smoothstep(0.92, 1.08, r));
  }
  o = vec4(c, 1.0);
}`;
/* ---------- finding the glass in a model ---------- */
// the biggest connected patch of triangles that look backwards among those `reg` accepts -> {p: polygon, c, r (to the right), t (up), w, h}
function mirPatch(pos, I, n, reg, k, back) {
  const par = new Map(), T = [], top = a => { while (par.get(a) !== a) a = par.get(a); return a; }, key = p => Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20) + ',' + Math.round(p[2] * 20);
  for (let i = 0; i < n; i += 3) {
    const A = pos(I[i]); if (!reg(A)) continue; const B = pos(I[i + 1]), C = pos(I[i + 2]); if (!reg(B) || !reg(C)) continue;
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(m[0], m[1], m[2]);
    if (l < 1e-5 || m[0] / l > -(back || 0.8)) continue;
    const q = [key(A), key(B), key(C)]; for (const s of q) if (!par.has(s)) par.set(s, s);
    par.set(top(q[1]), top(q[0])); par.set(top(q[2]), top(q[0])); T.push([q[0], A, B, C, m, l / 2]);
  }
  const G = new Map(); for (const q of T) { const g = top(q[0]); let e = G.get(g); if (!e) G.set(g, e = { a: 0, m: [0, 0, 0], v: [] }); e.a += q[5]; for (let i = 0; i < 3; i++) e.m[i] += q[4][i]; e.v.push(q[1], q[2], q[3]); }
  let best = null, bs = 0;
  for (const e of G.values()) {
    const l = Math.hypot(e.m[0], e.m[1], e.m[2]) || 1, N = e.m.map(x => x / l), rl = Math.hypot(N[0], N[2]) || 1, r = [-N[2] / rl, 0, 0]; r[0] = N[2] / rl; r[2] = -N[0] / rl;   // to the right for someone who looks at the glass
    const t = [N[1] * r[2], N[2] * r[0] - N[0] * r[2], -N[1] * r[0]]; if (t[1] < 0) for (let i = 0; i < 3; i++) t[i] = -t[i];
    let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9, d = 1e9; const Q = [];
    for (const p of e.v) { const s = p[0] * r[0] + p[2] * r[2], y = p[0] * t[0] + p[1] * t[1] + p[2] * t[2]; Q.push([s, y]); s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, y); t1 = Math.max(t1, y); d = Math.min(d, p[0] * -N[0] + p[1] * -N[1] + p[2] * -N[2]); }
    const w = s1 - s0, h = t1 - t0; if (w < 0.7 || h < 0.5 || w > 4.2 || h > 7.5 || w > h * 6 || h > w * 5) continue;
    if (e.a < bs) continue; bs = e.a;
    // the outline: the convex hull, a little smaller than the housing
    Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = L => { const H = []; for (const p of L) { while (H.length > 1) { const a = H[H.length - 2], b = H[H.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 1e-6) H.pop(); else break; } H.push(p); } H.pop(); return H; };
    const H = half(Q).concat(half(Q.slice().reverse())), sc = (s0 + s1) / 2, tc = (t0 + t1) / 2, f = k || 0.94, dd = -(d - 0.05), at = (s, y) => [N[0] * dd + r[0] * s + t[0] * y, N[1] * dd + t[1] * y, N[2] * dd + r[2] * s + t[2] * y];
    best = { c: at(sc, tc), w, h, p: H.map(q => { const s = (q[0] - sc) * f, y = (q[1] - tc) * f; return [...at(sc + s, tc + y), s / (w / 2 * f), y / (h / 2 * f)]; }) };
  }
  return best;
}
const mirRect = (x, y0, y1, z0, z1) => ({ c: [x, (y0 + y1) / 2, (z0 + z1) / 2], w: z1 - z0, h: y1 - y0, p: [[x, y0, z0, -1, -1], [x, y0, z1, 1, -1], [x, y1, z1, 1, 1], [x, y1, z0, -1, 1]] });
// the round glass of a bike's mirror: [x, y, z, width, height, dx per unit outwards] (XE_CAR, 3z2-xethat.js)
function mirRound(m, s) {
  const z = m[2] * s, p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, u = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.8), v = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.8), d = u * m[3] / 2; p.push([m[0] - 0.03 + d * Math.sign(z) * m[5], m[1] + v * m[4] / 2, z + d, u, v]); }
  return { c: [m[0] - 0.03, m[1], z], w: m[3], h: m[4], p };
}
// the mirrors of this vehicle: [inside, left, right], each a patch or null (in the car's space)
function mirOf(v) {
  const X = xeOf(v), M = X || VM[v.model] || VM[v.type]; if (!M) return null; const F = xeFit(v), moto = v.type === 'moto';
  if (M._mir && M._mirF === F) return M._mir;
  const R = [null, null, null], raw = X && X.raw, src = !raw && M.trim && M.trim.src, src2 = src && M.paint && M.paint.src; if (!raw && !src) return null;
  const Q = raw ? raw.F : src.P, st = raw ? 5 : 3, I = raw ? raw.I : src.I, n = raw ? I.length : src.ic, pos = i => [Q[i * st], Q[i * st + 1], Q[i * st + 2]];
  const top = raw ? X.bb[4] : src.max[1], hw = raw ? X.bb[5] : src.max[2], E = moto ? null : fpSeat0(v);
  const kn = moto && X ? X.C.mir : undefined;
  if (kn !== undefined) { if (kn) { R[1] = kn[0] && (kn.length > 1 ? mirRound(kn[0], 1) : mirRound(kn[0], -1)); const r = kn.length > 1 ? kn[1] : kn[0]; R[2] = r ? mirRound(r, 1) : null; } }
  else for (const s of [-1, 1]) {
    const reg = moto ? c => c[1] > top * 0.72 && c[2] * s > 1.1 && c[0] > 0.5 : c => c[2] * s > hw * 0.76 && c[0] > E[0] + 1.5 && c[0] < E[0] + 12 && c[1] > E[1] - 4.6 && c[1] < E[1] + 6;
    R[s < 0 ? 1 : 2] = mirPatch(pos, I, n, reg) || mirPatch(pos, I, n, c => reg(c) && (moto || c[1] > E[1] - 2.9), 0.9, 0.5) || (src2 ? mirPatch(i => [src2.P[i * 3], src2.P[i * 3 + 1], src2.P[i * 3 + 2]], src2.I, src2.ic, reg) : null);   // (older bodies: the back of the housing)
  }
  if (!moto) {
    if (F) { const N = xeGet('noithat'); if (N) { if (N._mi === undefined) { const q = N.raw; N._mi = mirPatch(i => [q.F[i * 5], q.F[i * 5 + 1], q.F[i * 5 + 2]], q.I, q.I.length, c => c[0] > 3 && c[1] > 10 && Math.abs(c[2]) < 2.2, 0.9); } if (N._mi) { const m = N._mi; R[0] = { c: xeAt(F, m.c), w: m.w * F[2], h: m.h * F[1], p: m.p.map(q => [...xeAt(F, q), q[3], q[4]]) }; } } }
    else if (X && X.rawIn) { const q = X.rawIn; R[0] = mirPatch(i => [q.F[i * 5], q.F[i * 5 + 1], q.F[i * 5 + 2]], q.I, q.I.length, c => c[0] > E[0] + 1.5 && c[1] > E[1] - 0.6 && Math.abs(c[2]) < 2.4, 0.9); }
    else if (!(X && X.C.own && X.k !== 'bus_ph')) { const C = ckFor(v); if (C && C.L.mir) R[0] = mirRect(...C.L.mir); }
  }
  M._mir = R; M._mirF = F; return R;
}
/* ---------- the camera that looks back ---------- */
const _MB = new Float32Array(12), _MA = [0, 0, 0];
const mirPt = (M, p, o) => { o[0] = M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3]; o[1] = M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7]; o[2] = M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]; return o; };
// the inside mirror hangs in the cabin (which does not rock), the others move with the body
function mirBody(v, k) {
  const s = v.sus, moto = v.type === 'moto', ez = (v.ez || 0) + (v._el || 0); if (!k) return m34(_MB, v.x, ez, v.y, v.a, v._ep || 0, v._er || 0, 1);
  return m34(_MB, v.x, ez + (s && !moto ? s.y + (v.tip || 0) * v.d.W * 0.12 : 0), v.y, v.a, (s ? (moto ? s.p * 0.4 : s.p) : 0) + (v._ep || 0), (s ? s.r : 0) + (v._er || 0), 1);
}
// called right after the main camera is set: which mirrors are in sight, whose turn it is, its camera
function mirBegin() {
  const v = P.car; MIR.list.length = 0; MIR.cur = null;
  if (!MIR.on || !v || v.dead || v.boat || v.flip || v.upside || CUT.on || G.state === 'title' || !fpDraw()) return;
  const R = mirOf(v); if (!R) return;
  for (let k = 0; k < 3; k++) {
    const m = R[k]; if (!m || (k && GFX.level === 'low') || (k && v.type !== 'moto' && v.dr && v.dr[k - 1] && v.dr[k - 1].o > 0.03)) continue;   // an open door takes its mirror along
    mirPt(mirBody(v, k), m.c, _MA); if (sphereVisible(_MA[0], _MA[1], _MA[2], Math.max(m.w, m.h) * 0.5)) MIR.list.push(k);
  }
  if (!MIR.list.length) return;
  MIR.skip++; const every = GFX.level === 'low' || !FX.on ? 3 : GFX.level === 'high' ? 1 : 2; if (MIR.skip % every && MIR.tex[MIR.list[0]]) return;
  const k = MIR.cur = MIR.list[MIR.turn++ % MIR.list.length], m = R[k], sd = k === 1 ? -1 : 1, B = mirBody(v, k), moto = v.type === 'moto', X = xeOf(v), hl = Math.max(v.d.L / 2, X ? -X.bb[0] : 0);
  const asp = clamp(m.w / m.h, 0.4, 3.6), hf = k ? clamp(0.62 * Math.sqrt(asp), 0.42, 0.72) : 0.8, yaw = k ? sd * (moto ? 0.16 : hf * 0.28) : 0, dip = k ? 0.06 : 0.035;
  const e = mirPt(B, k ? [m.c[0] - 0.3, m.c[1], m.c[2] + sd * 0.2] : [-hl - 1, Math.max(9, fpSeat0(v)[1] - 0.8), 0], MIR.eye), c = v.a + Math.PI - yaw, t = Math.atan((v._tx || 0) * Math.cos(c) + (v._ty || 0) * Math.sin(c)) - dip;
  MIR.tanX = Math.tan(hf / 2); MIR.tanY = MIR.tanX / asp;
  M4.persp(MIR.proj, 2 * Math.atan(MIR.tanY), asp, 0.6, Math.min(R3.fog[1] + 100, MIR.far * 1.5));
  M4.look(MIR.view, e, [e[0] + Math.cos(c) * Math.cos(t) * 20, e[1] + Math.sin(t) * 20, e[2] + Math.sin(c) * Math.cos(t) * 20], [0, 1, 0]); M4.mul(MIR.vp, MIR.proj, MIR.view);
  const w = MIR.view; MIR.right = [w[0], w[4], w[8]]; MIR.up = [w[1], w[5], w[9]]; MIR.fwd = [-w[2], -w[6], -w[10]];
}
// does the mirror of this turn see this place? (asked by inViewAt while the moving things are gathered)
function mirSees(x, y, m, Y) {
  const M = MIR.vp, dx = x - MIR.eye[0], dz = y - MIR.eye[2]; if (dx * dx + dz * dz > (MIR.far + m) * (MIR.far + m)) return false;
  const cw = M[3] * x + M[7] * Y + M[11] * y + M[15]; if (cw < 1) return false;
  return Math.abs(M[0] * x + M[4] * Y + M[8] * y + M[12]) < cw + (m + 12) / MIR.tanX && Math.abs(M[1] * x + M[5] * Y + M[9] * y + M[13]) < cw + (m + 40) / MIR.tanY;
}
/* ---------- the picture ---------- */
function mirInit() {
  MIR.P = glProgram(VS_MIR, FS_MIR); MIR.fbo = gl.createFramebuffer(); MIR.ms = POST.ms > 0 ? gl.createFramebuffer() : null;
  const low = GFX.level === 'low', W = MIR.W = low ? 256 : 512, H = MIR.H = low ? 96 : 192, rb = (at, f, fmt, ms) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); };
  if (MIR.ms) { rb(gl.COLOR_ATTACHMENT0, MIR.ms, gl.RGBA8, POST.ms); rb(gl.DEPTH_ATTACHMENT, MIR.ms, gl.DEPTH_COMPONENT24, POST.ms); } else rb(gl.DEPTH_ATTACHMENT, MIR.fbo, gl.DEPTH_COMPONENT24, 0);
  MIR.vao = gl.createVertexArray(); gl.bindVertexArray(MIR.vao); MIR.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, MIR.buf); MIR.data = new Float32Array(7 * 240); gl.bufferData(gl.ARRAY_BUFFER, MIR.data.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null);
}
function mirTex() {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, MIR.W, MIR.H);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  return t;
}
const MIR_K = ['view', 'proj', 'vp', 'planes', 'eye', 'fwd', 'right', 'up', 'tanX', 'tanY'], _MS = {};
// draws the scene for the mirror of this turn (called by render between the shadows and the main picture)
function mirRender() {
  const k = MIR.cur; if (k === null) return; if (k === 'n') { gnRender(); return; }   // a looking glass in a room (3u5-guongnha.js)
  if (!MIR.P) mirInit(); if (!MIR.tex[k]) MIR.tex[k] = mirTex();
  mirPass(MIR.fbo, MIR.ms, MIR.W, MIR.H, MIR.tex[k], k + 1);
}
// the scene through the camera in MIR, W x H, into tex; arg: what drawScene is told
function mirPass(fbo, ms, W, H, tex, arg) {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R3.white);   // the picture must not be read while it is drawn
  for (const q of MIR_K) { _MS[q] = R3[q]; R3[q] = MIR[q]; } const fr = R3.frame; R3.frame = fr - 0.5; frustumFromVP();   // half a frame: every program and list is sent again
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); if (ms) gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
  gl.viewport(0, 0, W, H); updateSignalLamps();
  try { drawScene(arg); } finally {
    if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const q of MIR_K) R3[q] = _MS[q]; R3.frame = fr; updateSignalLamps(); MIR.n++;
  }
}
// the glass in the main picture
function mirDraw() {
  if (!MIR.list.length || !MIR.P) return; const v = P.car, R = mirOf(v), D = MIR.data, U = useProg(MIR.P).u;
  gl.uniform1i(U.uTex, 0); gl.uniform1f(U.uLit, 1 - R3.night * 0.75); gl.activeTexture(gl.TEXTURE0); gl.disable(gl.CULL_FACE); gl.bindVertexArray(MIR.vao); gl.bindBuffer(gl.ARRAY_BUFFER, MIR.buf);
  for (const k of MIR.list) {
    const m = R[k]; if (!MIR.tex[k] || !m) continue; const B = mirBody(v, k), p = m.p; let n = 0;
    for (let i = 1; i + 1 < p.length && n < 237; i++) for (const q of [p[0], p[i], p[i + 1]]) { mirPt(B, q, _MA); D.set([_MA[0], _MA[1], _MA[2], 0.5 - q[3] * 0.5, 0.5 + q[4] * 0.5, q[3], q[4]], n * 7); n++; }
    gl.bindTexture(gl.TEXTURE_2D, MIR.tex[k]); gl.uniform1f(U.uKind, k ? 1 : 0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 7); gl.drawArrays(gl.TRIANGLES, 0, n); R3.calls++;
  }
  gl.bindTexture(gl.TEXTURE_2D, R3.white); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); useProg(P_LIT);
}
