'use strict';
/* ---------- looking glasses in rooms ---------- */
// The rented room, the barber, the gym, the clothes shop, a wardrobe's door: a glass there shows the room and the player.
// A room hands in its glasses while it is built (gnAdd, from pic('guongb') and the scanned 'guong' in 3y3-noithat.js);
// those in one plane share a picture. Each frame the one that fills most of the view is drawn (gnBegin, gnRender): the
// scene seen by the eye behind the glass, through the glass as a window (so nothing behind it gets in the way).
// It lends the matrices of the car mirrors (MIR in 3u2-guong.js): one never looks into both. Others, or on weak
// machines all, are plain silver.
const GN = { on: true, cur: null, n: 0, skip: 0, W: 0, H: 0, fbo: null, ms: null, tex: null, P: null, vao: null, buf: null, data: null, u: null };
const VS_GN = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aU; uniform mat4 uVP; out vec4 vU; out vec3 vP;
void main() { vU = aU; vP = aP; gl_Position = uVP * vec4(aP, 1.0); gl_Position.z -= 0.0008 * gl_Position.w; }`;
const FS_GN = `#version 300 es
precision highp float; in vec4 vU; in vec3 vP; uniform sampler2D uTex; uniform float uOn; uniform float uLit; uniform vec3 uCam; out vec4 o;
void main() {
  vec3 V = normalize(uCam - vP); float s = 0.5 + 0.5 * sin((vU.z + vU.w * 0.6) * 1.7 + (V.x + V.z) * 5.0 + V.y * 3.0);
  vec3 c = uOn > 0.5 ? texture(uTex, vU.xy).rgb * vec3(0.93, 0.955, 0.96) + 0.008 : mix(vec3(0.3, 0.335, 0.35), vec3(0.62, 0.66, 0.68), s * s) * uLit;
  o = vec4(c, 1.0);
}`;
// the outline of the glass in the scanned mirror, metres in the scan (3y3-noithatdata.js)
const GN_SCAN = [[-0.216, 0.027], [0.216, 0.027], [0.217, 0.572], [0.204, 0.612], [0.176, 0.65], [0.136, 0.679], [0.086, 0.7], [0, 0.712], [-0.086, 0.7], [-0.136, 0.679], [-0.176, 0.65], [-0.204, 0.612], [-0.217, 0.572]];
// the glasses of a room, gathered by plane: L = [{p: points, n: the way it looks, g: the part of the house}]
function gnGroups(L) {
  const M = new Map();
  for (const q of L) {
    const d = q.p[0][0] * q.n[0] + q.p[0][2] * q.n[2], k = q.g + ':' + q.n.map(v => v.toFixed(2)) + ':' + Math.round(d * 2.5); let o = M.get(k);
    if (!o) M.set(k, o = { n: q.n, d, r: [-q.n[2], 0, q.n[0]], g: q.g, polys: [], a0: 1e9, a1: -1e9, y0: 1e9, y1: -1e9 });   // r: to the right for the eye behind the glass
    o.polys.push(q.p); for (const v of q.p) { const a = v[0] * o.r[0] + v[2] * o.r[2]; o.a0 = Math.min(o.a0, a); o.a1 = Math.max(o.a1, a); o.y0 = Math.min(o.y0, v[1]); o.y1 = Math.max(o.y1, v[1]); }
  }
  return [...M.values()].map(o => { const a = (o.a0 + o.a1) / 2; o.c = [o.r[0] * a + o.n[0] * o.d, (o.y0 + o.y1) / 2, o.r[2] * a + o.n[2] * o.d]; o.R = Math.hypot(o.a1 - o.a0, o.y1 - o.y0) / 2; return o; });
}
// the part of a group's rectangle that is on the screen (the picture is spent on that alone): [a0, a1, y0, y1]
const _GNC = new Uint8Array(17 * 17);
function gnSeen(g) {
  const N = 16, M = R3.vp, da = (g.a1 - g.a0) / N, dy = (g.y1 - g.y0) / N; let i0 = N, i1 = -1, j0 = N, j1 = -1;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const a = g.a0 + da * i, x = g.r[0] * a + g.n[0] * g.d, z = g.r[2] * a + g.n[2] * g.d, y = g.y0 + dy * j, w = M[3] * x + M[7] * y + M[11] * z + M[15], X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13];
    _GNC[j * 17 + i] = (X < -w ? 1 : 0) | (X > w ? 2 : 0) | (Y < -w ? 4 : 0) | (Y > w ? 8 : 0) | (w < 0.05 ? 16 : 0);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * 17 + i; if (_GNC[k] & _GNC[k + 1] & _GNC[k + 17] & _GNC[k + 18]) continue; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
  if (i1 < 0) return null; i0 = Math.max(0, i0 - 1); i1 = Math.min(N - 1, i1 + 1); j0 = Math.max(0, j0 - 1); j1 = Math.min(N - 1, j1 + 1);
  return [g.a0 + da * i0, g.a0 + da * (i1 + 1), g.y0 + dy * j0, g.y0 + dy * (j1 + 1)];
}
// right after mirBegin: which glass, and its camera (into MIR's matrices)
function gnBegin() {
  GN.cur = null; const H = HOMES.inside; if (!GN.on || !H || !H.nt || !NT.on || MIR.cur !== null || P.car || GFX.level === 'low' || LOWEND && !PHONE_HI || G.state === 'title' || CUT.on) return;
  ntSee(R3.eye[0], R3.eye[2]); const L = H.nt.mir, e = R3.eye; if (!L || !L.length || !H.nt.show) return; let b = null, bs = 0.012;
  for (const g of L) { if (!H.nt.show[g.g]) continue; const d = e[0] * g.n[0] + e[2] * g.n[2] - g.d; if (d < 0.3) continue; const D = Math.hypot(e[0] - g.c[0], e[1] - g.c[1], e[2] - g.c[2]); if (D > 130 || !sphereVisible(g.c[0], g.c[1], g.c[2], g.R)) continue; const s = (g.a1 - g.a0) * (g.y1 - g.y0) * d / (D * D * D + 1); if (s > bs) { bs = s; b = g; } }
  const W = b && gnSeen(b); if (!W) return; GN.cur = b; GN.skip++; if (GFX.level !== 'high' && GN.skip % 2 && GN.last === b) return;
  const d = e[0] * b.n[0] + e[2] * b.n[2] - b.d, E = MIR.eye; E[0] = e[0] - 2 * d * b.n[0]; E[1] = e[1]; E[2] = e[2] - 2 * d * b.n[2]; const o = E[0] * b.r[0] + E[2] * b.r[2], l = W[0] - o, r = W[1] - o, lo = W[2] - E[1], hi = W[3] - E[1], far = 420, nr = d + 0.16, m = MIR.proj;
  // the near plane lies just in front of the glass
  m.fill(0); m[0] = 2 * d / (r - l); m[5] = 2 * d / (hi - lo); m[8] = (r + l) / (r - l); m[9] = (hi + lo) / (hi - lo); m[10] = (far + nr) / (nr - far); m[11] = -1; m[14] = 2 * far * nr / (nr - far);
  M4.look(MIR.view, E, [E[0] + b.n[0] * 20, E[1], E[2] + b.n[2] * 20], [0, 1, 0]); M4.mul(MIR.vp, MIR.proj, MIR.view);
  MIR.tanX = (r - l) / (2 * d); MIR.tanY = (hi - lo) / (2 * d); MIR.right = b.r.slice(); MIR.up = [0, 1, 0]; const kx = (r + l) / (2 * d), ky = (hi + lo) / (2 * d); MIR.fwd = [b.n[0] + b.r[0] * kx, ky, b.n[2] + b.r[2] * kx];
  MIR.far = 300; MIR.cur = 'n'; GN.last = b; GN.o = W;
}
function gnInit() {
  const S = GN.W = GN.H = GFX.level === 'high' ? 768 : 512; GN.P = glProgram(VS_GN, FS_GN); GN.fbo = gl.createFramebuffer(); GN.ms = POST.ms > 0 ? gl.createFramebuffer() : null;
  const rb = (at, f, fmt, ms) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, S, S); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); };
  if (GN.ms) { rb(gl.COLOR_ATTACHMENT0, GN.ms, gl.RGBA8, POST.ms); rb(gl.DEPTH_ATTACHMENT, GN.ms, gl.DEPTH_COMPONENT24, POST.ms); } else rb(gl.DEPTH_ATTACHMENT, GN.fbo, gl.DEPTH_COMPONENT24, 0);
  const t = GN.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, S);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
}
// called by mirRender in its turn
function gnRender() {
  if (!GN.tex) gnInit(); const q = RP3.fpH, D = RP3.data; let k = null;
  if (q) { k = D.slice(q.o, q.o + 12); D.set(q.M, q.o); }   // through one's own eyes the head is left out; in the glass one has it
  mirPass(GN.fbo, GN.ms, GN.W, GN.H, GN.tex, 0.5); MIR.far = 760; if (q) { D.set(k, q.o); RP3.fr = -1; } GN.n++;
}
// the glasses in the main picture (from ntDraw)
function gnDraw(L) {
  if (!GN.vao) {
    if (!GN.P) GN.P = glProgram(VS_GN, FS_GN); GN.vao = gl.createVertexArray(); gl.bindVertexArray(GN.vao); GN.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, GN.buf); GN.data = new Float32Array(7 * 600); gl.bufferData(gl.ARRAY_BUFFER, GN.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null);
  }
  let U = null; const D = GN.data;
  for (const o of L) if (o.mir && o.mir.length) for (const g of o.mir) {
    if (!o.show[g.g] || !sphereVisible(g.c[0], g.c[1], g.c[2], g.R)) continue; const on = g === GN.cur && GN.tex && GN.last === g, q = on ? GN.o : [g.a0, g.a1, g.y0, g.y1]; let n = 0;
    if (!U) { U = useProg(GN.P).u; gl.uniform1i(U.uTex, 0); gl.uniform1f(U.uLit, 1 - R3.night * 0.45); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(GN.vao); gl.bindBuffer(gl.ARRAY_BUFFER, GN.buf); }
    for (const p of g.polys) for (let i = 1; i + 1 < p.length && n < 597; i++) for (const v of [p[0], p[i], p[i + 1]]) { const a = v[0] * g.r[0] + v[2] * g.r[2]; D.set([v[0], v[1], v[2], (a - q[0]) / (q[1] - q[0]), (v[1] - q[2]) / (q[3] - q[2]), a, v[1]], n * 7); n++; }
    gl.bindTexture(gl.TEXTURE_2D, on ? GN.tex : R3.white); gl.uniform1f(U.uOn, on ? 1 : 0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 7); gl.drawArrays(gl.TRIANGLES, 0, n); R3.calls++;
  }
  if (U) { gl.bindTexture(gl.TEXTURE_2D, R3.white); gl.bindVertexArray(null); }
}
