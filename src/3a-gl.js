/* =========================================================
   3D renderer, part 1: a tiny WebGL2 engine (no libraries)
   World (x, y) maps to 3D (x, z); height is +Y.
   ========================================================= */
const cv = document.getElementById('game');
const ovl = document.getElementById('ovl'), octx = ovl.getContext('2d');
// no MSAA on touch devices or on sharp (high-DPI) screens: there the pixels are already small,
// and 4x multisampling at 2x resolution costs a lot of GPU time for little visible gain
const gl = cv.getContext('webgl2', { antialias: !LOWEND && (window.devicePixelRatio || 1) < 1.5, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
const GL_OK = !!gl;
// which GPU the browser really uses (on laptops with two GPUs it may be the weaker built-in one)
if (gl) {
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); GFX.gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) { /* hidden by the browser */ }
  if (!LOWEND) {
    if (/swiftshader|llvmpipe|software|basic render/i.test(GFX.gpu)) GFX.auto = 'low';
    else if (/\bRTX\s*3050\b/i.test(GFX.gpu)) GFX.auto = 'laptop';
    else if (/nvidia|geforce|rtx|gtx|quadro|radeon.{0,8}(rx|pro)|apple m\d|arc\(tm\) a|intel.{0,12}arc/i.test(GFX.gpu)) GFX.auto = 'high';
  }
  gfxApply();
}
// short GPU name for the pause menu, e.g. "NVIDIA GeForce RTX 3050 Laptop GPU"
function gpuName() { const m = /ANGLE \([^,]*,\s*([^,(]+)/.exec(GFX.gpu); return (m ? m[1] : GFX.gpu).trim(); }
// highest render scale for this level: supersampling only on screens that are not already sharp
function qualMax() { return (window.devicePixelRatio || 1) < 1.5 ? gfx().qmax : Math.min(1, gfx().qmax); }
let CW = 1, CH = 1, DPR = 1, QUAL = gfx().q0, VW = 1, VH = 1;
const SIGNFONT = "Bungee, 'Arial Black', Impact, sans-serif";
const REDUCED_MOTION = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const COL = {
  sea: '#123a52', prom: '#a7a295', seawall: '#d9d3c4', walk: '#9b978d', curb: '#cdc8bb', asphalt: '#34373f', line: '#e6e0cf', zebra: '#e6e0cf',
  court: '#5e5a52', alley: '#8a8478', grass: '#3d7a3a', path: '#c4b593', water: '#1c4b66', bank: '#26292e', plaza: '#a9a499', lot: '#3b3e46', bay: '#d9d4c2', brick: '#9a5c4a', glass: '#22303c',
};

/* ---------- small math ---------- */
const M4 = {
  persp(o, fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) * nf; o[11] = -1; o[14] = 2 * f * n * nf; return o; },
  look(o, e, c, up) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1; return o;
  },
  ortho(o, l, r, b, t, n, f) { o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  mul(o, a, b) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; }
    return o;
  },
};
const _hc = {};
function rgb01(h) { let c = _hc[h]; if (!c) { const n = parseInt(h.slice(1), 16); c = _hc[h] = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; } return c; }
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/* ---------- geometry builder (typed arrays that grow) ---------- */
class Geo {
  constructor(uv) { this.cap = 128; this.vc = 0; this.ic = 0; this.uv = !!uv; this.P = new Float32Array(this.cap * 3); this.N = new Int8Array(this.cap * 4); this.C = new Uint8Array(this.cap * 4); this.U = uv ? new Float32Array(this.cap * 2) : null; this.I = new Uint32Array(this.cap * 2); this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; }
  grow(nv, ni) {
    if (this.vc + nv > this.cap) {
      let c = this.cap; while (this.vc + nv > c) c *= 2;
      const P = new Float32Array(c * 3); P.set(this.P); this.P = P; const N = new Int8Array(c * 4); N.set(this.N); this.N = N; const C = new Uint8Array(c * 4); C.set(this.C); this.C = C;
      if (this.uv) { const U = new Float32Array(c * 2); U.set(this.U); this.U = U; }
      this.cap = c;
    }
    if (this.ic + ni > this.I.length) { let c = this.I.length; while (this.ic + ni > c) c *= 2; const I = new Uint32Array(c); I.set(this.I); this.I = I; }
  }
  v(x, y, z, n, c, u, w) {
    const k = this.vc++;
    this.P[k * 3] = x; this.P[k * 3 + 1] = y; this.P[k * 3 + 2] = z;
    this.N[k * 4] = Math.max(-127, Math.min(127, Math.round(n[0] * 127))); this.N[k * 4 + 1] = Math.max(-127, Math.min(127, Math.round(n[1] * 127))); this.N[k * 4 + 2] = Math.max(-127, Math.min(127, Math.round(n[2] * 127)));
    this.C[k * 4] = c[0] * 255; this.C[k * 4 + 1] = c[1] * 255; this.C[k * 4 + 2] = c[2] * 255; this.C[k * 4 + 3] = c.length > 3 ? c[3] : 255;   // alpha = photo material (DET_MATS), 255 = guess
    if (this.uv) { this.U[k * 2] = u || 0; this.U[k * 2 + 1] = w || 0; }
    if (x < this.min[0]) this.min[0] = x; if (y < this.min[1]) this.min[1] = y; if (z < this.min[2]) this.min[2] = z;
    if (x > this.max[0]) this.max[0] = x; if (y > this.max[1]) this.max[1] = y; if (z > this.max[2]) this.max[2] = z;
    return k;
  }
  // a quad a-b-c-d around its perimeter; winding fixed from the intended normal n
  quad(a, b, c, d, n, col, uv) {
    this.grow(4, 6);
    const nl = Math.hypot(n[0], n[1], n[2]) || 1; if (Math.abs(nl - 1) > 1e-3) n = [n[0] / nl, n[1] / nl, n[2] / nl];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    const i0 = this.v(a[0], a[1], a[2], n, col, uv && uv[0], uv && uv[1]);
    this.v(b[0], b[1], b[2], n, col, uv && uv[2], uv && uv[3]);
    this.v(c[0], c[1], c[2], n, col, uv && uv[4], uv && uv[5]);
    this.v(d[0], d[1], d[2], n, col, uv && uv[6], uv && uv[7]);
    const I = this.I; let k = this.ic;
    if (flip) { I[k++] = i0; I[k++] = i0 + 2; I[k++] = i0 + 1; I[k++] = i0; I[k++] = i0 + 3; I[k++] = i0 + 2; }
    else { I[k++] = i0; I[k++] = i0 + 1; I[k++] = i0 + 2; I[k++] = i0; I[k++] = i0 + 2; I[k++] = i0 + 3; }
    this.ic = k;
  }
  // a quad with its own colour at each corner (the ground blending from one landscape into the next)
  quadC(a, b, c, d, n, ca, cb, cc, cd) {
    this.grow(4, 6);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    const i0 = this.v(a[0], a[1], a[2], n, ca); this.v(b[0], b[1], b[2], n, cb); this.v(c[0], c[1], c[2], n, cc); this.v(d[0], d[1], d[2], n, cd);
    const I = this.I; let k = this.ic;
    if (flip) { I[k++] = i0; I[k++] = i0 + 2; I[k++] = i0 + 1; I[k++] = i0; I[k++] = i0 + 3; I[k++] = i0 + 2; }
    else { I[k++] = i0; I[k++] = i0 + 1; I[k++] = i0 + 2; I[k++] = i0; I[k++] = i0 + 2; I[k++] = i0 + 3; }
    this.ic = k;
  }
  tri(a, b, c, col, nIn) {
    this.grow(3, 3);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let flip = false;
    if (nIn && nx * nIn[0] + ny * nIn[1] + nz * nIn[2] < 0) { flip = true; nx = -nx; ny = -ny; nz = -nz; }
    const n = [nx, ny, nz], i0 = this.v(a[0], a[1], a[2], n, col); this.v(b[0], b[1], b[2], n, col); this.v(c[0], c[1], c[2], n, col);
    const I = this.I; let k = this.ic;
    if (flip) { I[k++] = i0; I[k++] = i0 + 2; I[k++] = i0 + 1; } else { I[k++] = i0; I[k++] = i0 + 1; I[k++] = i0 + 2; }
    this.ic = k;
  }
  // horizontal rectangle (world x0..x1, z0..z1) at height y, facing up
  flat(x0, z0, x1, z1, y, col) { this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], col); }
  // axis-aligned box; top color optional; bottom skipped unless asked
  box(x0, y0, z0, x1, y1, z1, col, top, bottom) {
    this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], top || col);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], col);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col);
    this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], col);
    if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col);
  }
  // box centred on (cx, cz) and rotated by yaw a (world angle) — for props
  rbox(cx, cz, a, l, w, y0, y1, col, top) {
    const c = Math.cos(a), s = Math.sin(a), hl = l / 2, hw = w / 2;
    const P = (u, v, y) => [cx + u * c - v * s, y, cz + u * s + v * c];
    const fx = [c, 0, s], rt = [-s, 0, c];
    this.quad(P(-hl, -hw, y1), P(hl, -hw, y1), P(hl, hw, y1), P(-hl, hw, y1), [0, 1, 0], top || col);
    this.quad(P(hl, -hw, y0), P(hl, hw, y0), P(hl, hw, y1), P(hl, -hw, y1), fx, col);
    this.quad(P(-hl, -hw, y0), P(-hl, hw, y0), P(-hl, hw, y1), P(-hl, -hw, y1), [-c, 0, -s], col);
    this.quad(P(-hl, hw, y0), P(hl, hw, y0), P(hl, hw, y1), P(-hl, hw, y1), rt, col);
    this.quad(P(-hl, -hw, y0), P(hl, -hw, y0), P(hl, -hw, y1), P(-hl, -hw, y1), [s, 0, -c], col);
  }
  cyl(cx, cz, y0, y1, r, seg, col, top, rz) {
    const rzz = rz || r;
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2;
      const p0 = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * rzz], p1 = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * rzz];
      this.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], [Math.cos(am), 0, Math.sin(am)], col);
      if (top) this.tri([cx, y1, cz], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], top, [0, 1, 0]);
    }
  }
  cone(cx, cz, y0, y1, r, seg, col) {
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      this.tri([cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r], [cx, y1, cz], col, [Math.cos((a0 + a1) / 2), 0.6, Math.sin((a0 + a1) / 2)]);
    }
  }
  // flat-shaded icosahedron (low-poly blob)
  ico(cx, cy, cz, r, col, sy) {
    const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const k = r / Math.hypot(1, t), s = sy || 1, P = i => [cx + V[i][0] * k, cy + V[i][1] * k * s, cz + V[i][2] * k];
    for (const f of F) { const a = P(f[0]), b = P(f[1]), c = P(f[2]); this.tri(a, b, c, col, [(a[0] + b[0] + c[0]) / 3 - cx, (a[1] + b[1] + c[1]) / 3 - cy, (a[2] + b[2] + c[2]) / 3 - cz]); }
  }
  // gable roof over x0..x1, z0..z1 with ridge along the longer side
  gable(x0, z0, x1, z1, y, h, col, end) {
    const along = (x1 - x0) >= (z1 - z0);
    if (along) {
      const zm = (z0 + z1) / 2, nz = (z1 - z0) / 2, l = Math.hypot(nz, h);
      this.quad([x0, y, z0], [x1, y, z0], [x1, y + h, zm], [x0, y + h, zm], [0, nz / l, -h / l], col);
      this.quad([x0, y, z1], [x1, y, z1], [x1, y + h, zm], [x0, y + h, zm], [0, nz / l, h / l], col);
      this.tri([x0, y, z0], [x0, y, z1], [x0, y + h, zm], end, [-1, 0, 0]); this.tri([x1, y, z0], [x1, y, z1], [x1, y + h, zm], end, [1, 0, 0]);
    } else {
      const xm = (x0 + x1) / 2, nx = (x1 - x0) / 2, l = Math.hypot(nx, h);
      this.quad([x0, y, z0], [x0, y, z1], [xm, y + h, z1], [xm, y + h, z0], [-h / l, nx / l, 0], col);
      this.quad([x1, y, z0], [x1, y, z1], [xm, y + h, z1], [xm, y + h, z0], [h / l, nx / l, 0], col);
      this.tri([x0, y, z0], [x1, y, z0], [xm, y + h, z0], end, [0, 0, -1]); this.tri([x0, y, z1], [x1, y, z1], [xm, y + h, z1], end, [0, 0, 1]);
    }
  }
  // hip roof (truncated pyramid) with overhang
  hip(x0, z0, x1, z1, y, h, inset, col) {
    const a = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], b = [[x0 + inset, y + h, z0 + inset], [x1 - inset, y + h, z0 + inset], [x1 - inset, y + h, z1 - inset], [x0 + inset, y + h, z1 - inset]];
    const N = [[0, inset, -h], [h, inset, 0], [0, inset, h], [-h, inset, 0]];
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, n = N[k], l = Math.hypot(n[0], n[1], n[2]); this.quad(a[k], a[j], b[j], b[k], [n[0] / l, n[1] / l, n[2] / l], col); }
    this.quad(b[0], b[1], b[2], b[3], [0, 1, 0], col);
  }
}

/* ---------- GL plumbing ---------- */
function glShader(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); console.error(log); throw new Error('shader: ' + log); }
  return s;
}
// smoothstep(big, small, x) (falling instead of rising) is left open by the language and some phones draw nonsense: written the safe way round here
const GL_FALL = `
float fallstep(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }`;
function glSafe(src) {
  let n = 0; const s = src.replace(/\bsmoothstep\(\s*(-?\d*\.\d+)\s*,\s*(-?\d*\.\d+)\s*,/g, (m, a, b) => +a > +b ? (n++, 'fallstep(' + b + ', ' + a + ',') : m); if (!n) return src;
  const at = /precision\s+highp\s+float\s*;/.test(s) ? /precision\s+highp\s+float\s*;/ : /#version 300 es/; return s.replace(at, m => m + GL_FALL);
}
// The five programs with the full light code take seconds each. glWarm hands them to the driver together at the start, without
// asking for the result, so they are made side by side while the city is built. glProgram picks them up by their text.
// Computers only: on phones several at once would need more memory (PHO-03 in LOI.md).
const GL_WARM = new Map();
function glWarm() {
  GL_WARM.clear(); if (LOWEND) return;
  for (const [v, f] of [[VS_LIT, FS_LIT(false)], [VS_LIT, FS_LIT(true)], [VS_HOUSE, FS_LIT(false)], [VS_SKIN, FS_LIT(false, true)], [VS_SKIN, FS_LIT(false, true, true)]]) {
    const vs = glSafe(v), fs = glSafe(f), p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(type); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); GL_WARM.set(vs + fs, p);
  }
}
function glProgram(vs, fs) {
  vs = glSafe(vs); fs = glSafe(fs); const w = GL_WARM.get(vs + fs); GL_WARM.delete(vs + fs);
  if (w && gl.getProgramParameter(w, gl.LINK_STATUS)) return glUniforms(w);   // failed: made again below, which says what is wrong
  const p = gl.createProgram(); gl.attachShader(p, glShader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, glShader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  return glUniforms(p);
}
function glUniforms(p) {
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const name = info.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, info.name); }
  return { p, u, frame: -1 };
}
// the haze far away: uFogCol toward the sun, uFogB on the other side (they differ only at dusk and dawn)
const FOG_GLSL = `uniform vec3 uFogCol; uniform vec3 uFogB; uniform vec2 uFogS; uniform vec2 uFog; uniform vec3 uCam;
vec3 fogC(vec3 p) { vec2 h = p.xz - uCam.xz; float s = dot(h / (length(h) + 1e-3), uFogS) * 0.5 + 0.5; return mix(uFogB, uFogCol, s * s); }`;
const VS_LIT = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec2 aUV;
layout(location=4) in vec4 iR0; layout(location=5) in vec4 iR1; layout(location=6) in vec4 iR2; layout(location=7) in vec4 iCol;
uniform mat4 uVP; uniform mat4 uModel; uniform int uInst; uniform vec2 uSway;
out vec3 vPos; out vec3 vNor; out vec3 vCol; out vec2 vUV; out float vEm; out float vMat;
void main() {
  vec4 p = vec4(aPos, 1.0); vec3 n = aNor; vec3 c = aCol.rgb; float em = 0.0;
  if (uInst == 1) { p = vec4(dot(iR0, p), dot(iR1, p), dot(iR2, p), 1.0); n = vec3(dot(iR0.xyz, n), dot(iR1.xyz, n), dot(iR2.xyz, n)); c *= iCol.rgb; em = iCol.a; }
  else { p = uModel * p; n = mat3(uModel) * n; }
  // leaves and grass in the wind (3x-plants.js): uSway = time, strength; the vertex alpha says how loose a corner is
  if (uSway.y > 0.0) {
    float w = aCol.a * uSway.y, t = uSway.x, g = 0.6 + 0.4 * sin(t * 0.5 + p.x * 0.006 + p.z * 0.004);
    p.xz += w * g * vec2(1.6 + sin(t * 1.3 + p.x * 0.021 + p.z * 0.017) * 1.5, sin(t * 1.1 + p.z * 0.023) * 1.1);
    p.xyz += w * 0.35 * vec3(sin(t * 5.1 + p.z * 0.9 + p.y), sin(t * 4.3 + p.x * 0.7), cos(t * 4.7 + p.x * 0.8 + p.y));
  }
  vPos = p.xyz; vNor = n; vCol = c; vUV = aUV; vEm = em; vMat = uInst == 1 ? 0.0 : aCol.a * 255.0;
  gl_Position = uVP * p;
}`;
// alphaTest: only the sign program has `discard`. A shader that can discard stops many GPUs
// (most phones) from skipping hidden pixels early, so everything else uses the plain one.
const FS_LIT = (alphaTest, skin, zom) => `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vNor; in vec3 vCol; in vec2 vUV; in float vEm; in float vMat;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uGnd; uniform float uInn; ${FOG_GLSL}
${alphaTest ? 'uniform vec4 uCab[4]; uniform vec4 uPeek; ' : ''}uniform int uTex; uniform sampler2D uMap; uniform sampler2D uEmi; uniform float uEmiK; uniform float uUnlit; uniform float uWater; uniform float uTime;
uniform int uNL; uniform vec4 uLP[4]; uniform vec3 uLC[4]; uniform int uNS; uniform vec4 uSpotP[4]; uniform vec4 uSpotD[4]; uniform vec3 uSpotC[4];
uniform highp sampler2DShadow uShadow; uniform mat4 uShadowVP; uniform float uShadowK; uniform float uShadowTx; uniform float uWet; uniform float uGloss; uniform float uAO; uniform sampler2D uCsT; uniform vec4 uCs;
uniform highp sampler2DArray uDetA; uniform highp sampler2DArray uDetN; uniform float uDetK; uniform vec3 uDetP[16]; uniform float uAlpha; uniform float uLeaf;
${skin ? 'in vec4 vDyeS; in vec4 vDyeP; in vec4 vTail; in float vSl; in vec3 vBP; flat in int vR; in vec2 vHUV; flat in int vHM; uniform highp sampler2D uBones; uniform sampler2D uHead; uniform sampler2D uFab; uniform vec3 uFabS; uniform vec3 uFabP; uniform vec4 uBT; uniform vec4 uFold; uniform float uFine; uniform vec4 uPeople; flat in vec4 vMark; float rpHair = 0.5, rpHr = 0.0, rpPore = 0.0, rpFold = 0.0, rpOil = 0.0, rpLip = 0.0;   // RP_DETAIL_GLSL\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.85); }\nfloat n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 a = i.xy + i.z * 17.0, b = a + 17.0; const vec2 e = vec2(1.0, 0.0); return mix(mix(mix(h2(a), h2(a + e), f.x), mix(h2(a + e.yx), h2(a + 1.0), f.x), f.y), mix(mix(h2(b), h2(b + e), f.x), mix(h2(b + e.yx), h2(b + 1.0), f.x), f.y), f.z); }\n' : ''}out vec4 oCol;
uniform sampler2D uCityAtlas;
uniform float uLocal, uFinish, uDayAir, uStreetAir, uLaptop;
uniform vec4 uGrid; // spacing, half road, pavement edge, main grid span
uniform vec4 uEast; // limits of the eastern street grid
uniform sampler2D uBenMap;
uniform vec4 uBen; // camera blend, lamp level, sunset, rain
vec2 benUV(vec2 p) {
  return clamp((p-vec2(2160.0,3400.0))/vec2(1024.0,1280.0),vec2(0.002),vec2(0.998,0.498));
}
// Four horizontal 90 degree views in +X,+Z,-X,-Z order. Transparent background
// shows the live sky, including moving clouds. Blur only the rougher surfaces.
vec3 cityLight(vec3 r, vec3 sky, float rough) {
  if (uCs.w > 0.0 && r.y > 0.0) {
    vec4 cl = textureLod(uCsT, r.xz / ((1.0+r.y)*1.03)*0.5+0.5, 0.0);
    vec3 c = cl.rgb/max(cl.a,0.004);
    sky = mix(sky, min(c*c*2.0, vec3(1.5)), cl.a*0.72);
  }
  // Negative weights select the bank panorama. Reproject from the surface
  // to a proxy around the capture, so the reflected curb slides with the car.
  bool bank = uLocal<0.0;
  if (bank) {
    if (uTex!=3) return sky;
    vec3 offset=vPos-vec3(2926.0,10.0,3504.0);
    float range=mix(115.0,65.0,smoothstep(0.0,0.9,abs(r.z)));
    float travel=r.y < -0.01 ? min(range, max(0.0,vPos.y)/(-r.y)) : range;
    r=normalize(r*travel + vec3(clamp(offset.xz,vec2(-46.0),vec2(46.0)),offset.y).xzy);
  } else if (uLocal<0.5) return sky;
  float d = max(abs(r.x), abs(r.z));
  if (d < 0.001 || abs(r.y) >= d) return sky;
  vec2 uv = abs(r.x)>abs(r.z) ? vec2(r.x>0.0 ? 0.0:2.0, r.z*sign(r.x)) :
                                   vec2(r.z>0.0 ? 1.0:3.0, -r.x*sign(r.z));
  float v = r.y/d;
  vec2 st = vec2((uv.x+clamp(uv.y/d*0.5+0.5,0.022,0.978))*0.25,v*0.5+0.5);
  vec4 c = textureLod(uCityAtlas, st, rough*3.2);
  float k=bank ? -uLocal*(1.0-smoothstep(36.0,136.0,length(vPos.xz-vec2(2926.0,3504.0)))) : c.a;
  return mix(sky, c.rgb, k*(1.0-smoothstep(0.72,1.0,abs(v))));
}
// GGX normal distribution, Schlick Fresnel and Smith masking, in linear light.
// The rest of the scene uses display colours, so only this term is converted.
vec3 cityBRDF(vec3 N, vec3 V, vec3 L, vec3 f0, float rough) {
  vec3 H = normalize(V + L + vec3(0.00001));
  float nv = clamp(dot(N,V),0.01,1.0), nl = clamp(dot(N,L),0.0,1.0);
  float nh = clamp(dot(N,H),0.0,1.0), vh = clamp(dot(V,H),0.0,1.0);
  float a2 = rough*rough*rough*rough;
  float d = nh*nh*(a2-1.0)+1.0, k = (1.0+rough)*(1.0+rough)*0.125;
  float vis = 0.25 / (mix(nv,1.0,k)*mix(nl,1.0,k));
  vec3 f = mix(f0,vec3(1.0),pow(1.0-vh,5.0));
  return sqrt(min(vec3(6.0),f*(nl*vis*a2)/(3.141593*d*d)));
}
float cityHash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(0.1031,0.1030,0.0973));
  a += dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float cityNoise(vec2 p) {
  vec2 a=floor(p), b=fract(p); b=b*b*(3.0-2.0*b);
  return mix(mix(cityHash(a),cityHash(a+vec2(1,0)),b.x),
             mix(cityHash(a+vec2(0,1)),cityHash(a+1.0),b.x),b.y);
}
${!alphaTest && !skin ? `// Road repairs. Piecewise-linear displacement leaves sharp turns in the tar.
// World units are decimetres. Fade thin branches before they become subpixel.
float roadZig(float t, float seed) {
  vec2 a=vec2(floor(t),seed);
  return mix(cityHash(a),cityHash(a+vec2(1.0,0.0)),fract(t))-0.5;
}
float roadCrack(vec2 p, float px) {
  float id=floor((p.x-2240.0)/96.0), h=cityHash(vec2(id,13.0));
  float y=p.y-(h-0.5)*43.0;
  float x=p.x-(2288.0+96.0*id)+(h-0.5)*23.0;
  float extent=1.0-smoothstep(13.0,32.0,abs(y));
  if (extent<=0.0 || abs(x)>32.0 || px>1.3) return 0.0;
  float split=x+y*(0.4-fract(h*65.0)*0.8)+6.5*roadZig(y*0.16,id)
            +1.9*roadZig(y*0.53,id+9.0)+0.51*roadZig(y*1.92,id+25.0);
  float fork=abs(split-y*(h>0.5 ? 0.85 : -0.85));
  float branch=(1.0-smoothstep(0.025,0.09+px*0.56,fork))
             *(1.0-smoothstep(3.0,12.0,y))*smoothstep(-0.4,0.0,y);
  float width=0.09+0.12*extent;
  float seal=1.0-smoothstep(width*0.48,width+px*0.60,abs(split));
  return max(seal,branch*0.70)*extent*(1.0-smoothstep(0.13,1.3,px));
}
` : ''}
${LAMP_GLSL}
// how much sun reaches this point: 4 hardware-filtered taps of the shadow map, faded out at its edges
// the clouds pass their shadows over the land: where the way to the sun goes through the picture of the sky (3a3-troi.js)
float cloudSh(vec3 p) { vec2 q = (p.xz - uCam.xz) * uCs.z + uCs.xy; vec3 d = normalize(vec3(q.x, 1.25 - dot(q, q) / 120.0, q.y)); return d.y < 0.05 ? 1.0 : 1.0 - smoothstep(0.1, 0.95, texture(uCsT, d.xz / ((1.0 + d.y) * 1.03) * 0.5 + 0.5).a) * uCs.w; }
float sunShadow(vec3 p, vec3 n) {
  if (uShadowK <= 0.0) return 1.0;
  vec4 sc = uShadowVP * vec4(p + n * 1.4, 1.0);
  vec3 s = sc.xyz * 0.5 + 0.5;
  float edge = min(min(s.x, 1.0 - s.x), min(s.y, 1.0 - s.y));
  if (edge <= 0.0 || s.z >= 1.0) return 1.0;
  float z = s.z - 0.00035, t = 0.0;${SOFT_GLSL}
  t += texture(uShadow, vec3(s.xy + vec2(-0.6, -0.6) * uShadowTx, z));
  t += texture(uShadow, vec3(s.xy + vec2(0.6, -0.6) * uShadowTx, z));
  t += texture(uShadow, vec3(s.xy + vec2(-0.6, 0.6) * uShadowTx, z));
  t += texture(uShadow, vec3(s.xy + vec2(0.6, 0.6) * uShadowTx, z));
  if (uFinish >= 2.0) {
    vec2 stride = vec2(uShadowTx*1.65,0.0);
    t += texture(uShadow,vec3(s.xy+stride,z)) + texture(uShadow,vec3(s.xy-stride,z));
    t += texture(uShadow,vec3(s.xy+stride.yx,z)) + texture(uShadow,vec3(s.xy-stride.yx,z));
    t *= 0.5;
  }
  return mix(1.0, t * 0.25, uShadowK * smoothstep(0.0, 0.06, edge));
}
// wet ground: puddles come and go with a cheap pattern
float puddle(vec2 p) { return smoothstep(0.15, 0.75, 0.5 + 0.3 * sin(p.x * 0.031 + sin(p.y * 0.023) * 2.0) * sin(p.y * 0.027 + sin(p.x * 0.019) * 2.3) + 0.2 * sin(p.x * 0.11 + p.y * 0.07)); }
// photo material: from the vertex alpha, or guessed from the colour and which way the face points
float detMat(vec3 n) {
  float m = floor(vMat + 0.5);
  if (m < 249.5) return m;   // (250: the dark heart of a tree)
  if (vCol.g > vCol.r * 1.12 && vCol.g > vCol.b * 1.12) return 4.0;   // greenery
  if (abs(n.y) < 0.35) return 6.0;                                     // walls: plaster
  if (n.y < 0.0) return 0.0;
  return vCol.r > vCol.g * 1.25 && vCol.r > vCol.b * 1.4 ? 9.0 : 7.0;  // red roofs: tiles, else concrete
}
void main() {
  float viewDepth=distance(vPos,uCam);
  float paintMask=0.0; vec3 base = vCol; vec3 emi = vec3(0.0); float wm = 1.0;
  // world-space screen derivatives, taken here where every pixel runs them (the detail branch is not uniform)
  vec3 dpx = dFdx(vPos), dpy = dFdy(vPos);
${alphaTest ? `  if (uCab[3].x > 0.0) { vec4 w = vec4(vPos, 1.0); vec3 q = vec3(dot(uCab[0], w), dot(uCab[1], w), dot(uCab[2], w)); if (q.x > uCab[3].y && q.x < uCab[3].z && q.y > 1.0 && q.y < 13.35 && abs(q.z) < uCab[3].w) discard; }   // the body of the player's own car does not reach into the cabin (3z2-xethat.js)
  // what stands between the eye and the player opens up: a lane to the whole body, uPeek.w to each side; leaves close to the eye are left out (uPeek: a point on the player and the width, 0 = off; camPeek in 3u4-camnha.js)
  if (uPeek.w > 0.0) {
    float lf = uLeaf > 0.0 || abs(vMat - 250.0) < 0.5 ? 1.0 : 0.0, w = uPeek.w * (1.0 + 0.6 * lf), y = vPos.y; vec2 a = uPeek.xz - uCam.xz, d = vPos.xz - uCam.xz; float L = max(length(a), 0.01), t = dot(d, a) / L;
    float up = max(max(y - mix(uCam.y, uPeek.y + 6.0, t / L), (mix(uCam.y, uPeek.y - 8.0, t / L) - y) * 2.5), 0.0);
    float k = t > 0.0 && t < L - 2.6 && y > uPeek.y - 8.0 ? smoothstep(w * 0.8, w, length(vec2((d.y * a.x - d.x * a.y) / L, up))) : 1.0; if (lf > 0.0) k = min(k, smoothstep(20.0, 24.0, distance(vPos, uCam)));
    if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= k) discard;
  }
` : ''}  if (uTex == 1) { vec3 t = texture(uMap, vUV).rgb; base *= t; emi = texture(uEmi, vUV).rgb * uEmiK; wm = smoothstep(0.8, 0.95, dot(t, vec3(0.3333))); }
  else if (uTex == 3) { vec4 t = texture(uMap, vUV); paintMask=clamp((t.a-0.2)*1.25,0.0,1.0); base=t.rgb*mix(vec3(1.0),vCol,paintMask); if (vEm < 0.0) base *= 1.0 + vEm; }   // real-looking vehicles: alpha = how much of the paint colour (3z2-xethat.js)
  else if (uTex == 2) { vec4 t = texture(uMap, vUV); ${alphaTest ? `
    if (uLeaf > 0.0) {
      // leaves right in front of the camera thin out, so a tree never covers the whole view
      float nr = distance(vPos, uCam); if (uPeek.w <= 0.0 && nr < 22.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(7.0, 22.0, nr)) discard;
      // smaller mip levels lose their thin leaves: lower the cut there, so far trees stay full
      vec2 fx = dFdx(vUV) * vec2(2048.0, 1024.0), fy = dFdy(vUV) * vec2(2048.0, 1024.0); float lod = max(0.0, 0.5 * log2(max(dot(fx, fx), dot(fy, fy))));
      if (t.a * (1.0 + lod * 0.28) < 0.45) discard;
    }
    else if (t.a < 0.45) discard;` : ''} base *= t.rgb${alphaTest ? ' * (uLeaf > 0.0 ? 2.16 : 1.0)' : ''}; }
${zom ? FS_ZOM : skin ? `  // people (3w-people.js): photo clothes; the mask says where the shirt (r) and the trousers (g) are, their folds come from the photo (uFold: usual brightness and strength)
  // heads and hands come from sharp pictures of their own (vHUV), near clothes show the weave of their cloth (uFab)
  float skn = 0.0, clo = 0.0, wv = 0.0;
  { vec2 m = texture(uEmi, vUV).rg; float m0 = m.r; vec2 ux = dFdx(vUV), uy = dFdy(vUV), hx = dFdx(vHUV), hy = dFdy(vHUV), T4 = vec2(4.0, 2.0);
    bool hd = vHM > 0 && vHM < 4; vec3 ph = hd ? textureGrad(uHead, vHUV, hx * 0.8, hy * 0.8).rgb : uBT.z > 0.5 ? textureGrad(uMap, vUV * T4 - uBT.xy, ux * T4 * 0.8, uy * T4 * 0.8).rgb : textureGrad(uMap, vUV, ux * 0.8, uy * 0.8).rgb;
    base = ph;
    if (vHM == 5) m = vec2(1.0, 0.0);   // surely the shirt: sleeves, armpits (rpVerts)
    if (vDyeS.a > 0.0 && (hd ? vHM != 2 && vBP.y < uBT.w && dot(vBP.xz, vBP.xz) < 480.0 : vBP.y > 70.0)) { float hi = max(ph.r, max(ph.g, ph.b)), lo = min(ph.r, min(ph.g, ph.b)); m.r = max(m.r, (hd ? 1.0 : smoothstep(0.03, 0.3, texture(uEmi, vUV, 3.0).r)) * (1.0 - smoothstep(0.05, 0.13, hi - lo)) * (1.0 - smoothstep(0.3, 0.5, abs(dot(ph, vec3(0.3, 0.59, 0.11)) / uFold.x - 1.0))) * (1.0 - m.g)); }   // hem and collar: pale threads of the photo just outside the mask are cloth too (a light line ran along them)
    float dt = m.r + m.g; vec2 f = clamp(1.0 + (dot(ph, vec3(0.3, 0.59, 0.11)) / uFold.xz - 1.0) * uFold.yw, 0.16, 2.0); if (vHM == 5) f.x = mix(min(f.x, 0.88), f.x, m0); vec3 dyS = mix(ph, vDyeS.rgb * f.x, min(vDyeS.a, 1.0)), dyP = mix(ph, vDyeP.rgb * f.y, vDyeP.a);   // where shirt and trousers meet both are half there: no light line of the photo in between
    base = mix(base, (dyS * m.r + dyP * m.g) / max(dt, 0.001), smoothstep(0.12, 0.55, dt)); if (vDyeS.a > 1.5) base = mix(base, vDyeS.rgb * clamp(dot(ph, vec3(0.35, 0.5, 0.15)) * 1.9, 0.4, 1.15), vSl * (1.0 - smoothstep(0.12, 0.55, dt))); base *= vCol;
    float sk = smoothstep(0.02, 0.14, ph.r - ph.b) * smoothstep(0.2, 0.4, ph.r) * step(ph.g, ph.r); skn = vHM == 1 || vHM == 3 || vHM == 4 ? sk * (1.0 - min(dt, 1.0)) : 0.0;
    clo = hd ? 0.0 : 1.0 - sk * (1.0 - max(m.r, m.g));
    if (uFine > 0.0 && clo > 0.0) {
      vec3 w = textureGrad(uFab, vUV * vec2(64.0, 32.0), ux * 64.0 * vec2(1.0, 0.5), uy * 64.0 * vec2(1.0, 0.5)).rgb * 2.0 - 1.0;
      wv = dot(w, m.r + m.g > 0.2 ? uFabS * m.r + uFabP * m.g : vec3(0.0, 0.0, 0.5)) * clo; base *= 1.0 + wv * 0.3;
    }
    ${RP_SURFACE_GLSL}
    ${RP_CLOTH_FS}
    ${RP_DETAIL_GLSL}
  }
` : ''}${skin ? `  // blood (6zzr-maunguoi.js): round every wound the cloth is soaked, runs go down from it; places in cm on the body at rest
  if (vR >= 0) {
    float B = 0.0, K = 0.0, nz = n3(vBP * 0.42) * 0.6 + n3(vBP * 1.3) * 0.4;
    for (int i = 0; i < 5; i++) {
      vec4 w = texelFetch(uBones, ivec2(${RP_KD + 3} + i, vR), 0); if (w.w <= 0.0) break;
      float L = floor(w.w / 100.0) * 0.1, r = mod(w.w, 100.0); vec3 d = vBP - w.xyz;
      float q = length(d) / r + (nz - 0.5) * 1.1; B = max(B, 1.0 - smoothstep(0.72, 1.05, q)); K = max(K, 1.0 - smoothstep(0.1, 0.42, q)); 
      vec2 no = normalize(vec2(w.x * 0.6, w.z) + vec2(0.0, 0.001)); float u = dot(d.xz, vec2(-no.y, no.x)) + sin(vBP.y * 0.45 + float(i)) * 0.35, lw = 2.3;
      if (d.y < 0.0 && -d.y < L && abs(u) < r * 0.8 && dot(d.xz, no) > -7.0) {
        float id = floor(u / lw), l = L * (0.35 + 0.65 * h2(vec2(id + w.x, w.y))), f = abs(fract(u / lw) - 0.5) * lw, wd = 0.62 * (1.0 - 0.45 * -d.y / max(l, 0.1));
        if (-d.y < l) { float g = 1.0 - smoothstep(wd * 0.6, wd, f); B = max(B, g * 0.95); K = max(K, g * 0.35); }
      }
    }
    vec3 bl = mix(vec3(0.36, 0.018, 0.02), vec3(0.13, 0.004, 0.006), clamp(K + (nz - 0.5) * 0.5, 0.0, 1.0));
    base = mix(base, bl, B * 0.93);
  }
` : ''}  vec3 col;
  vec2 buv=vec2(0.0); vec4 pools=vec4(0.0);
  if (uBen.x>0.0) {
    buv=benUV(vPos.xz);
    pools=textureLod(uBenMap,buv+vec2(0.0,0.5),0.0);
  }
  float district=uBen.x*pools.a;
  if (uUnlit > 0.0) {
    // Keep lettering readable under additive lamp halos and the night exposure.
    float signDim=uTex==2 ? district*(0.045+0.31*uBen.y) : 0.0;
    col=base*uUnlit*(1.0-signDim);
  }
  else {
    vec3 n = normalize(vNor);
${skin ? `    if (!gl_FrontFacing && dot(n, uCam - vPos) < 0.0) n = -n; vec3 ng = n;
    if (uFine > 0.0) {   // small folds, threads, pores, lips and lids stand out: a bump from the picture itself
      float px = length(dpx) + length(dpy), hh = dot(base, vec3(0.3, 0.6, 0.1)) / (1.0 + wv * 0.3); hh = hh / (hh + 0.25) * (vHM == 3 ? 0.012 : skn > 0.5 ? vHM == 1 ? 0.014 : 0.007 : 0.022) + wv * 0.0024 * (1.0 - smoothstep(0.005, 0.014, px)) + rpFold * 0.05 * uPeople.z + rpPore * 0.003 * uPeople.y; vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float dt = dot(dpx, r1);
      vec3 bg = (dFdx(hh) * r1 + dFdy(hh) * r2) * (1.0 - smoothstep(0.03, 0.16, px)) * 1.1; bg *= min(1.0, 0.3 * abs(dt) / max(length(bg), 1e-12)); n = normalize(abs(dt) * n - sign(dt) * bg);
    }
` : ''}    if (uWater > 0.0) n = normalize(vec3(sin(vPos.x * 0.045 + uTime * 0.9) * 0.07 + sin(vPos.z * 0.11 - uTime * 1.3) * 0.04, 1.0, cos(vPos.z * 0.05 + uTime * 0.7) * 0.07));
    // the side wall of a tube house (3n-kitmesh.js): slabs, small windows with a frame and a drip stain, a vent here and there
    float side = fract(vMat) > 0.2 && fract(vMat) < 0.4 ? 1.0 : 0.0, sLit = 0.0;
    if (side > 0.0) {
      vec2 q = vec2(vUV.x + 5.0, vUV.y), c = vec2(floor(q.x / 2.6), floor(q.y / 3.3)), f = vec2(fract(q.x / 2.6) * 2.6 - 1.3, fract(q.y / 3.3) * 3.3 - 1.9);
      float id = floor(dot(vPos.xz, n.xz) * 0.05 + 0.5), h = fract(sin(dot(vec3(c, id), vec3(12.99, 78.23, 37.72))) * 43758.5), aw = max(fwidth(vUV.x), fwidth(vUV.y));
      base *= 1.0 - 0.16 * (1.0 - smoothstep(0.1, 0.16 + aw, abs(fract(q.y / 3.3 + 0.5) - 0.5) * 3.3));
      if (c.y > 0.5 && h < 0.42) {
        vec2 r = h < 0.3 ? vec2(0.42 + h * 0.8, 0.6) : vec2(0.24, 0.2), d = abs(f) - r; float o = max(d.x, d.y), fr = 1.0 - smoothstep(0.08, 0.08 + aw, o), pn = 1.0 - smoothstep(-aw, 0.0, o);
        base *= 1.0 - 0.3 * step(abs(f.x), r.x) * smoothstep(-r.y - 1.5, -r.y, f.y) * step(f.y, -r.y); base = mix(base, h < 0.15 ? vec3(0.78) : vec3(0.3, 0.27, 0.23), fr);
        float bar = h < 0.3 ? step(abs(f.x), 0.03) : step(0.5, fract(f.y * 9.0)); pn *= 1.0 - bar; base = mix(base, vec3(0.1, 0.12, 0.14), pn); sLit = pn * step(h, 0.3) * step(fract(h * 91.7), 0.3); wm = 1.0 - max(fr, pn);
      }
    }
    float surfaceR=0.0, surfaceK=0.0;
    if (uDetK > 0.0) {
      float m = detMat(n); bool inn = m > 21.5 && m < 22.5; if (inn) m = 6.0;   // 22: plaster indoors, no rain has run down it
     
      // paint-box greens turn into the olive greens of real grass
      if (m > 30.5 || (m > 3.5 && m < 4.5)) { float l = dot(base, vec3(0.3, 0.6, 0.1)); base = mix(base, l * vec3(0.98, 1.06, 0.52), 0.62 * uDetK); }
      if (m > 30.5) {
        // the hills: grass on gentle slopes, bare rock where it is steep (three projections, so it never smears)
        vec3 dp = uDetP[3], rp = uDetP[7]; vec2 uv = vPos.xz * dp.x, gx = dpx.xz * dp.x, gy = dpy.xz * dp.x;
        float big = textureGrad(uDetA, vec3(uv * 0.061 + 0.13, 3.0), gx * 0.1, gy * 0.1).g * 2.0, mid = textureGrad(uDetA, vec3(uv * 0.21 + 0.5, 3.0), gx * 0.3, gy * 0.3).g * 2.0;
        float slope = 1.0 - n.y + (mid - 1.0) * 0.12 + (big - 1.0) * 0.1, hi = smoothstep(300.0, 520.0, vPos.y);
        float rk = smoothstep(0.30 - hi * 0.1, 0.44 - hi * 0.1, slope), soil = smoothstep(0.17, 0.3, slope) * (1.0 - rk);
        vec3 a = textureGrad(uDetA, vec3(uv, 3.0), gx, gy).rgb * 2.0;
        vec3 g = base * mix(vec3(1.0), a, dp.z) * mix(vec3(0.78, 0.84, 0.72), vec3(1.06, 1.03, 0.92), clamp(big * 0.9 + mid * 0.35 - 0.65, 0.0, 1.0));
        g = mix(g, vec3(0.36, 0.29, 0.19) * a, soil * 0.6);
        vec2 tn = (textureGrad(uDetN, vec3(uv, 3.0), gx, gy).xy * 2.0 - 1.0) * dp.y;
        vec3 bump = vec3(tn.x, 0.0, -tn.y);
        if (rk > 0.0) {
          vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vPos * rp.x, qx = dpx * rp.x, qy = dpy * rp.x;
          vec3 rc = textureGrad(uDetA, vec3(q.zy, 7.0), qx.zy, qy.zy).rgb * w.x + textureGrad(uDetA, vec3(q.xz, 7.0), qx.xz, qy.xz).rgb * w.y + textureGrad(uDetA, vec3(q.xy, 7.0), qx.xy, qy.xy).rgb * w.z;
          float far = textureGrad(uDetA, vec3(q.xy * 0.17 + q.zy * 0.13, 7.0), qx.xy * 0.2, qy.xy * 0.2).g * 2.0;
          vec2 n1 = textureGrad(uDetN, vec3(q.zy, 7.0), qx.zy, qy.zy).xy * 2.0 - 1.0, n2 = textureGrad(uDetN, vec3(q.xz, 7.0), qx.xz, qy.xz).xy * 2.0 - 1.0, n3 = textureGrad(uDetN, vec3(q.xy, 7.0), qx.xy, qy.xy).xy * 2.0 - 1.0;
          bump = mix(bump, (vec3(0.0, n1.y, n1.x) * w.x + vec3(n2.x, 0.0, n2.y) * w.y + vec3(n3.x, n3.y, 0.0) * w.z) * 1.3, rk);
          g = mix(g, vec3(0.47, 0.45, 0.41) * rc * 2.0 * mix(0.72, 1.15, clamp(far * 0.6, 0.0, 1.0)), rk);
        }
        base = mix(base, g, uDetK); n = normalize(n + bump * uDetK);
      }
      else if (m > 0.5 && m < 16.5) {
        int L = int(m) - 1; vec3 dp = uDetP[L]; float lf = float(L);
        // planar mapping in world units: floors use x/z, walls run along the wall and up
        vec3 T, B;
        if (abs(n.y) > 0.7) { T = vec3(1.0, 0.0, 0.0); B = vec3(0.0, 0.0, -1.0); }
        else { vec3 h = normalize(vec3(n.x, 0.0, n.z)); T = vec3(h.z, 0.0, -h.x); B = vec3(0.0, 1.0, 0.0); }
        vec2 uv = vec2(dot(vPos, T), dot(vPos, B)) * dp.x, gx = vec2(dot(dpx, T), dot(dpx, B)) * dp.x, gy = vec2(dot(dpy, T), dot(dpy, B)) * dp.x;
        vec3 a = textureGrad(uDetA, vec3(uv, lf), gx, gy).rgb * 2.0;
        // a big blurry copy breaks up the repeating tiles
        float mac = textureGrad(uDetA, vec3(uv * 0.137 + 0.29, lf), gx * 1.1, gy * 1.1).g * 2.0;
        float k = uDetK * wm * (inn ? 0.3 : 1.0);
        base *= mix(vec3(1.0), a * mix(1.0, mac, 0.45), k * dp.z);
        // painted walls age: rain streaks from above, damp and moss near the ground, blotches here and there
        if (abs(n.y) < 0.4 && (L == 5 || L == 14) && !inn) {
          vec2 w = uv / dp.x; float iq = uDetP[13].x;
          float bl = textureGrad(uDetA, vec3(w * iq * 0.55, 13.0), gx / dp.x * iq * 0.55, gy / dp.x * iq * 0.55).g * 2.0, st = textureGrad(uDetA, vec3(w.x * iq * 1.9, w.y * iq * 0.09, 13.0), vec2(gx.x * 1.9, gx.y * 0.09) / dp.x * iq, vec2(gy.x * 1.9, gy.y * 0.09) / dp.x * iq).g * 2.0;
          float dirt = clamp((1.02 - bl) * 0.9 + (1.0 - st) * 0.8 + 0.5 * (1.0 - smoothstep(0.0, 11.0, vPos.y)) * (1.5 - bl), 0.0, 1.0) * k;
          base = mix(base, base * vec3(0.6, 0.585, 0.53), dirt * 0.62) * (1.0 + 0.1 * k);
        }
        vec3 t3 = textureGrad(uDetN, vec3(uv, lf), gx, gy).xyz; vec2 tn = t3.xy * 2.0 - 1.0; base *= mix(1.0, t3.z, 0.7 * k);
        n = normalize(n + (T * tn.x + B * tn.y) * dp.y * k);
        // Tiled stone, shutters, wood and porous masonry share the packed
        // detail maps. Estimate micro-roughness from albedo contrast and AO.
        if (uLaptop>0.5 && !inn && viewDepth<340.0 && (L<=2 || L==5 || L==6 || L>=9)) {
          surfaceK=k*(1.0-smoothstep(145.0,340.0,viewDepth));
          float r=L>=14 ? 0.32 : (L==10 || L==11) ? 0.46 : L==9 ? 0.62 : L==0 ? 0.81 : 0.86;
          surfaceR=clamp(r+0.12*(mac-a.g)+0.17*(1.0-t3.z),0.28,0.96);
        }
      }
    }
    // window glass: a dim room or a curtain behind it (vUV.x: a number per pane, 3n-kitmesh.js), the street and the sky on it
    float gls = !gl_FrontFacing ? 0.0 : floor(vMat + 0.5) == 17.0 ? 1.0 : 0.0;
    float gem = ${zom ? '0.0' : 'max(vEm, 0.0)'}, cwall = gl_FrontFacing && floor(vMat + 0.5) == 21.0 ? 1.0 : 0.0;   // 21: tinted mirror glass (6zu-khumoi.js)
    if (side > 0.0) { gem = vEm * sLit; base = mix(base, vec3(1.0, 0.8, 0.5), sLit * step(0.05, vEm)); }
    if (gls > 0.0) {
      // frame and glazing bars (vUV: 0..1 inside the pane, vCol.gb: its size in 5 m)
      vec2 sz = vCol.gb * 5.0, q = vUV * sz, e = min(q, sz - q); float bars = max(1.0, floor(sz.x / 0.85 + 0.5)), bx = abs(fract(vUV.x * bars + 0.5) - 0.5) * sz.x / bars, aw = 0.7 * max(fwidth(q.x), fwidth(q.y));
      float fd = min(min(e.x, e.y), bars > 1.5 ? bx + 0.015 : 9.0); if (sz.y > 1.5) fd = min(fd, abs(q.y - sz.y + 0.5) + 0.015);
      float fk = (1.0 - smoothstep(0.045 - aw, 0.045 + aw, fd)) * clamp(1.3 - aw * 6.0, 0.25, 1.0), h = fract(vCol.r * 7.31), t = fract(vCol.r * 3.7);
      vec3 rm = vEm > 0.0 ? (h < 0.7 ? vec3(1.0, 0.8, 0.5) : vec3(0.86, 0.93, 1.0)) * (0.65 + 0.35 * h) * (0.75 + 0.25 * vUV.y) : h < 0.4 ? mix(vec3(0.5, 0.48, 0.43), t < 0.5 ? vec3(0.36, 0.42, 0.44) : vec3(0.5, 0.36, 0.3), step(0.5, h * 2.5)) * (0.75 + 0.25 * sin(q.x * 40.0)) : vec3(0.09, 0.105, 0.12);
      float seam = 0.0;
      if (uLaptop > 0.5) {
        // Behind each pane of the kit houses: a blind part of the way down or curtains drawn aside, and the
        // shadow of the reveal. On it: a rubber seal and a latch. Fine lines fade out before they get thinner than a pixel.
        float up = sz.y - q.y, sd = min(q.x, sz.x - q.x), s = fract(vCol.r * 11.3), w = fract(vCol.r * 5.9), big = step(0.6, min(sz.x, sz.y));
        float near = clamp(1.3 - aw * 25.0, 0.0, 1.0), mid = clamp(1.3 - aw * 9.0, 0.0, 1.0);
        vec3 cloth = w < 0.3 ? vec3(0.62, 0.57, 0.47) : w < 0.55 ? vec3(0.45, 0.5, 0.51) : w < 0.8 ? vec3(0.55, 0.36, 0.27) : vec3(0.33, 0.41, 0.34);
        cloth = vEm > 0.0 ? rm * (0.45 + 0.6 * cloth) : cloth * 1.4;
        if (s < 0.4) {
          float drop = sz.y * (0.2 + 0.45 * w), on = big * (1.0 - smoothstep(drop - aw, drop + aw, up));
          float slat = 1.0 - 0.3 * mid * smoothstep(0.55, 0.95, fract(up / 0.075)), hem = 1.0 - smoothstep(0.022, 0.022 + aw, abs(up - drop));
          rm = mix(rm, cloth * slat * (1.0 - 0.45 * hem), on);
          float cord = (1.0 - smoothstep(0.006, 0.006 + aw, abs(q.x - sz.x + 0.13))) * step(up, drop + 0.3) * near * big;
          rm = mix(rm, vec3(0.7, 0.68, 0.6), 0.7 * cord);
        } else if (s < 0.78) {
          float edge = sz.x * (0.13 + 0.17 * w) + 0.05 * sin(q.y * 1.7 + s * 20.0), on = big * (1.0 - smoothstep(edge - aw, edge + aw, sd));
          rm = mix(rm, cloth * (1.0 - 0.34 * mid * (0.5 + 0.5 * sin(sd * 62.0 + 0.7 * sin(q.y * 2.3)))), on);
        }
        rm *= mix(0.5, 1.0, smoothstep(0.0, 0.24, up)) * mix(0.72, 1.0, smoothstep(0.0, 0.12, sd));
        seam = near * (1.0 - smoothstep(0.013, 0.013 + aw, abs(fd - 0.056)));
        float xm = sz.x * floor(bars * 0.5 + 0.5) / bars - 0.085, lat = max(abs(q.x - xm) - 0.013, abs(q.y - min(1.05, sz.y * 0.5)) - 0.06);
        rm = mix(rm, vec3(0.6, 0.6, 0.57), big * near * (1.0 - smoothstep(0.0, aw, lat)));
      }
      base = mix(rm, t < 0.45 ? vec3(0.8, 0.8, 0.78) : t < 0.75 ? vec3(0.17, 0.18, 0.2) : vec3(0.38, 0.24, 0.14), fk); base *= 1.0 - 0.8 * seam; gls = 1.0 - max(fk, seam); gem = vEm * (1.0 - fk);
    }
    float sh = sunShadow(vPos, ${skin ? 'ng' : 'n'}); if (uCs.w > 0.0) sh *= cloudSh(vPos);
    // wet: flat ground near street level gets darker and glossy (stronger in puddles)
    float wet = uWet > 0.0 && n.y > 0.9 && vPos.y < 2.5 && uWater <= 0.0 ? uWet * (0.55 + 0.45 * puddle(vPos.xz)) : 0.0;
    float rough = mix(0.46,0.2,clamp(uGloss,0.0,1.0));
    bool street = uDetK>0.0 && abs(vMat-1.0)<0.5 && vNor.y>0.82;
    if (street && uFinish>0.0) {
      // Broad resurfacing patches, fine aggregate and tar seams in world space.
      vec2 p = vPos.xz;
      float fresh=cityNoise(p*0.024), fine=1.0-smoothstep(0.32,1.7,length(dpx)+length(dpy));
      float edge=abs(fract((p.x+0.7* sin(p.y*0.16)+1.5*fresh)/107.0)-0.5)*107.0;
      float joint=(1.0-smoothstep(0.04,0.24,edge))*fine;
      base *= (0.81+0.38*fresh)*(1.0-0.42*joint);
      if (uFinish>1.5 && fine>0.0) base *= 1.0+fine*0.19*(cityNoise(p*2.9)-0.5);
      float pool=smoothstep(0.3,0.67,0.56*fresh+0.44*puddle(p));
      wet = uWet*(0.36+pool*0.64);
      n=normalize(mix(n,vec3(0.0,1.0,0.0),0.18+wet*0.72));
      rough=mix(0.83,0.23,wet);
    }
${!alphaTest && !skin ? `    // Only streets built with buildStreets have a standard cross section.
    // Hills, bridges and outlying roads still use the same aggregate and tar.
    if (uFinish>0.0 && uDetK>0.0 && vNor.y>0.82 && viewDepth<650.0 &&
        (street || (vPos.y>0.0 && vPos.y<1.2 && (abs(vMat-2.0)<0.5 || abs(vMat-7.0)<0.5)))) {
      vec2 a=vPos.xz;
      vec2 cell=floor(a/uGrid.x+0.5), offset=a-cell*uGrid.x;
      bool horizontal=abs(offset.y)<abs(offset.x);
      float w=min(abs(offset.x),abs(offset.y));
      bool mainGrid=min(a.x,a.y)>=-uGrid.z && max(a.x,a.y)<=uGrid.w+uGrid.z;
      bool eastGrid=all(greaterThanEqual(a,uEast.xy-uGrid.z)) && all(lessThanEqual(a,uEast.zw+uGrid.z));
      bool grid=(mainGrid || eastGrid) && w<uGrid.z && vPos.y>0.0 && vPos.y<1.2;
      float px=max(length(dpx.xz),length(dpy.xz));
      float k=uDetK*(1.0-smoothstep(230.0,650.0,viewDepth));
      float detail=1.0-smoothstep(0.33,2.4,px);
      // Fade directional wear at crossings. Offset each road's crack pattern.
      float block=grid ? smoothstep(uGrid.y-2.0,uGrid.y+21.0,max(abs(offset.x),abs(offset.y))) : 0.0;
      vec2 p=horizontal ? vec2(a.x+(cell.y-8.0)*57.13,offset.y) : vec2(a.y+cell.x*73.7,offset.x);
      if (street) {
        if (!grid || w>=uGrid.y) block=0.0;
        // Warm aged aggregate, polished tracks and occasional darker repairs.
        // Use the existing asphalt photo to vary wear along the painted lines.
        float grit=clamp(base.g/max(vCol.g,0.01)-1.0,-0.55,0.55);
        float age=block>0.0 ? cityNoise(p*vec2(0.046,0.23)) : cityNoise(a*0.14);
        if (block>0.0 && block<1.0) age=mix(cityNoise(a*0.14),age,block);
        float lane=abs(abs(w-15.0)-6.5+(age-0.5)*1.3);
        float wheel=(1.0-smoothstep(0.6,2.6+px,lane))*block*detail;
        float chips=clamp(-grit*1.85+0.28*(age-0.5),0.0,1.0);
        if (vCol.r>0.5) {
          base*=1.0-k*(0.08+chips*0.55+wheel*0.16);
        } else {
          float edge=block*smoothstep(31.0,37.0,w);
          float oil=smoothstep(0.68,0.96,age+grit*0.16)*detail;
          float tar=block>0.0 ? block*roadCrack(p,px) : 0.0;
          if (!grid) {
            // Stagger short stretches of repaired tarmac in world space.
            float row=floor(a.y/110.0+0.5);
            tar=roadCrack(vec2(a.x+row*51.7,a.y-row*110.0),px);
          }
          float tone=dot(base,vec3(0.3,0.6,0.1));
          vec3 road=tone*vec3(1.29,1.25,1.20)*(1.0-0.10*wheel-0.21*oil-0.23*edge);
          road*=1.0-tar*(0.53+grit*0.14);
          base=mix(base,road,k);
          n=normalize(mix(n,vec3(0.0,1.0,0.0),k*(0.17*wheel+0.32*oil+0.36*tar)));
          rough*=1.0-k*(0.09*wheel+0.21*oil+0.17*tar);
        }
      } else if (grid && abs(vMat-2.0)<0.5 && w>42.0 && vCol.b>0.35) {
        // 60 cm slabs. The four-by-four photograph and its normal map already
        // share the material array. Footprints filter the recessed joints.
        vec2 uv=vec2(a.x,-a.y)/24.0;
        vec2 gx=dpx.xz*vec2(1.0,-1.0)/24.0, gy=dpy.xz*vec2(1.0,-1.0)/24.0;
        vec3 slab=textureGrad(uDetA,vec3(uv,2.0),gx,gy).rgb*2.0;
        vec2 bump=textureGrad(uDetN,vec3(uv,2.0),gx,gy).xy*2.0-1.0;
        vec2 dist=abs(fract(uv*4.0+0.5)-0.5)*6.0;
        float gap=(1.0-smoothstep(0.018,0.09+px*0.48,min(dist.x,dist.y)))*detail;
        float tint=1.0+0.11*(cityHash(floor(uv*4.0))-0.5)*detail;
        base=mix(base,slab*mix(vCol,vec3(0.70,0.67,0.62),0.68+0.32*district)*tint*(1.0-0.31*gap),k);
        n=normalize(mix(n,vec3(bump.x,1.0,-bump.y),k));
      } else if (grid && w>36.8 && w<42.3 && abs(vMat-7.0)<0.5) {
        float stain=cityNoise(p*vec2(0.19,0.55));
        base*=1.0-k*block*(0.06+0.32*stain*(1.0-smoothstep(0.0,2.5,abs(w-39.6))));
      }
    }
` : ''}
    if (uFinish>0.0 && uBen.w>0.02 && wet>0.05 && uDayAir>0.0 && viewDepth<180.0 && (street || district>0.0)) {
      // Raindrop rings have independent birth times. Fade before the rings
      // become sub-pixel. Avoid this per-pixel animation on phones.
      vec2 cell=vPos.xz*0.155;
      float seed=cityHash(floor(cell)), age=fract(seed+uTime*1.64);
      vec2 q=fract(cell)-0.5+0.13*vec2(seed-0.5,fract(seed*18.1)-0.5);
      float r=length(q), wave=r-0.40*age;
      float foot=length(dpx)+length(dpy);
      float ring=sin(wave*67.0)*(1.0-smoothstep(0.005,0.095,abs(wave)))*(1.0-age);
      n.xz+=q/max(0.02,r)*ring*0.092*max(float(street),district)*uBen.w*wet*(1.0-smoothstep(0.3,1.4,foot));
      n=normalize(n);
    }
    base *= 1.0 - wet * 0.38;
    vec3 V = normalize(uCam - vPos), R = reflect(-V, n); vec3 spec = vec3(0.0);
    float nls = dot(n, uSunDir);${skin ? ' { float g = dot(ng, uSunDir); nls = mix(g, nls, smoothstep(0.12, 0.8, g)); }   // where the sun only grazes the body every thread and every grain of the photo threw a spark' : ''}
    vec3 bounce = mix(uGnd, uSky, n.y * 0.5 + 0.5);
    vec3 L = bounce * mix(0.8, 1.0, sh) + uSunCol * max(nls, 0.0) * sh;
    if (uDayAir>0.0) {
      // Broad sky fill, warm pavement bounce. Smoothing the sun terminator
      // avoids a hard line on faces and the curved panels of cars.
      float wrap = clamp((nls+0.115)/1.115,0.0,1.0);
      vec3 skyLight = bounce * mix(0.91,0.99,sh) * vec3(0.955,0.99,1.025);
      vec3 groundLight = uSunCol * (0.047-0.045*n.y);
      vec3 daylight = skyLight + groundLight + uSunCol * sh * wrap * 0.82;
      L = mix(L, daylight, uDayAir);
    }
    L += (uSky + uGnd) * uInn * (0.06 + 0.3 * smoothstep(0.5, 1.0, -n.y));   // in a room the light comes back from the floor and the walls
    // leaves let the sun through: the side turned away from it glows too, most when looking toward the sun
    if (uLeaf > 0.0) L = mix(uGnd, uSky, n.y * 0.35 + 0.65) * mix(0.75, 1.0, sh) + uSunCol * sh * (0.25 + 0.6 * max(dot(n, uSunDir), 0.0) + vec3(0.55, 0.62, 0.2) * pow(max(dot(-V, uSunDir), 0.0), 3.0) + vec3(0.16, 0.2, 0.05) * max(dot(-n, uSunDir), 0.0));
${skin ? `    { // skin lets a little light through (a warm edge where the light ends), eyes are wet, hair and cloth have a sheen of their own
      float nl = nls, nv = max(dot(n, V), 0.0); vec3 H = normalize(uSunDir + V); float nh = max(dot(n, H), 0.0), rim = pow(1.0 - nv, 4.0);
      if (skn > 0.0) { L += skn * (uSunCol * sh * vec3(0.2, 0.075, 0.04) * smoothstep(-0.35, 0.15, nl) * (1.0 - smoothstep(0.15, 0.7, nl)) + (uSky + uGnd) * 0.07); spec += skn * (uSunCol * sh * (pow(nh, 22.0) * 0.07 + pow(nh, 90.0) * 0.06) + uSky * rim * 0.16); }
      if (skn > 0.0) spec += skn * (uSunCol * sh * (0.2 * rpOil * pow(nh, 38.0) + 0.42 * rpLip * pow(nh, 46.0)) + uSky * rpLip * 0.09) * uPeople.y * (0.8 + rpPore);
      if (vHM == 2) { vec3 c = normalize(V + vec3(0.0, 0.55, 0.0) + uSunDir * 0.35); L += uSky * 0.12; spec += uSunCol * sh * pow(nh, 260.0) * 1.1 + (uSky * 0.55 + uSunCol * 0.15) * smoothstep(0.985, 0.994, dot(n, c)); }
      else if ((vHM == 3 || rpHr > 0.1) && skn < 0.99) { vec3 t = normalize(vec3(0.0, 1.0, 0.0) - n * n.y + 0.001); float a = dot(t, H), lum = dot(base, vec3(0.3, 0.6, 0.1)); spec += (uSunCol * sh * pow(max(1.0 - a * a, 0.0), 24.0) * 0.22 * max(nl + 0.3, 0.0) + uSky * rim * 0.1) * (0.15 + lum * 2.2) * (base / (lum + 0.05) * 0.5 + 0.5) * (1.0 - skn);
        if (uPeople.x > 0.0) {   // two bands of light over the locks: a white one from the outside of the hair, a coloured one deeper in, broken up by the strands
          vec3 g = normalize(vec3(0.0, 0.5, 0.0) - n * n.y * 0.5 + 0.001); float w = (rpHair - 0.5) * 0.5, a1 = dot(normalize(g + n * (0.1 + w)), H), a2 = dot(normalize(g + n * (w - 0.24)), H);
          float lit = sh * smoothstep(-0.2, 0.5, nl), s1 = pow(max(1.0 - a1 * a1, 0.0), 90.0), s2 = pow(max(1.0 - a2 * a2, 0.0), 22.0);
          spec += uPeople.x * rpHr * (0.35 + 0.65 * rpHair) * (uSunCol * lit * (0.09 * s1 + s2 * (0.03 + base * 0.95)) + uSky * (0.024 + 0.5 * base) * s2);
        }
      }
      else spec += clo * (uSky + uSunCol * sh * 0.25) * rim * 0.12;${zom ? '\n      spec += gor * (uSunCol * sh * pow(nh, 60.0) * 0.4 + uSky * (rim * 0.3 + 0.04));   // open wounds are wet' : ''}
    }
` : ''}    // walls darken towards the street (a cheap stand-in for ambient occlusion)
    if (uAO > 0.0 && abs(n.y) < 0.5) L *= 1.0 - uAO * 0.3 * (1.0 - smoothstep(0.0, 8.0, vPos.y));
    float gs = ${zom ? 'step(0.45, gor)' : 'max(wet, uGloss)'};   // how shiny: wet ground or glossy paint / glass
    if (surfaceK>0.0) {
      float r=street ? clamp(rough+(surfaceR-0.81)*(1.0-wet),0.2,0.97) : mix(surfaceR,0.26,wet);
      rough=mix(rough,r,surfaceK);
      if (gs<=0.0) spec+=surfaceK*0.52*sh*uSunCol*cityBRDF(n,V,uSunDir,vec3(0.04),rough);
    }
    if (gs>0.0 && uFinish>0.0) {
      vec3 f0=mix(vec3(0.04),base*base,0.28*uGloss);
      spec += sh*uSunCol*cityBRDF(n,V,uSunDir,f0,rough);
    } else if (gs > 0.0) spec += uSunCol * pow(max(dot(R, uSunDir), 0.0), mix(50.0, 90.0, uGloss)) * sh * mix(1.2, 2.2, uGloss);
    for (int i = 0; i < 4; i++) {
      if (i >= uNL) break;
      vec3 d = uLP[i].xyz - vPos; float dl = length(d) + 0.001; float att = clamp(1.0 - dl / uLP[i].w, 0.0, 1.0);
      L += uLC[i] * att * att * (0.35 + 0.65 * max(dot(n, d / dl), 0.0));
      if (gs > 0.0) spec += uLC[i] * att * pow(max(dot(R, d / dl), 0.0), 24.0) * 1.6;
    }
    if (district>0.0) {
      // Near masonry and under a canopy, remove a little skylight and return
      // a diffuse contribution tinted by the surrounding walls or foliage.
      vec4 b=textureLod(uBenMap,buv,0.0);
      float floorK=district*(1.0-smoothstep(6.0,49.0,vPos.y));
      float openSky=0.46+0.54*max(n.y,0.0);
      L*=1.0-0.38*floorK*b.a*openSky;
      L+=floorK*b.rgb*(uSky+uSunCol*0.36)*(0.065+0.15*max(0.0,1.0-n.y));
      L+=floorK*pools.rgb*uBen.y*(0.52+0.32*openSky);
      // Cool shadow lift and warm rim on surfaces facing the low sun.
      float rim=1.0-max(dot(n,V),0.0);
      L+=district*uBen.z*(vec3(0.036,0.053,0.095)*(1.0-sh)
         +vec3(0.29,0.126,0.035)*rim*rim*max(nls,0.0)*sh);
      if (uBen.y>0.01 && (wet>0.03 || gls>0.0 || cwall>0.0 || uGloss>0.0)) {
        // Project the reflected direction into the layer of shop lights.
        float plane=clamp((23.0-vPos.y)/max(0.16,abs(R.y)),0.0,110.0);
        vec3 neon=textureLod(uBenMap,benUV(vPos.xz+R.xz*plane)+vec2(0.0,0.5),0.0).rgb;
        spec+=neon*district*uBen.y*(0.14+0.49*rim*rim);
      }
    }
    L += lampLight(vPos, n);
    if (gs > 0.0 || gls > 0.0) spec += lampGlint(vPos, R, clamp(rough, 0.05, 0.9));
    // spot lights (6t-lamps.js): headlights, the torch in Đêm Zombie. A soft edge, a bright middle
    // and a low-beam cut (little light goes above the lamp, so walls are lit low, as by real headlights)
    for (int i = 0; i < 4; i++) {
      if (i >= uNS) break;
      vec3 d = vPos - uSpotP[i].xyz; float dl = length(d) + 0.001; vec3 dn = d / dl;
      float cd = dot(dn, uSpotD[i].xyz), cw = uSpotD[i].w;
      float cone = smoothstep(cw, cw + 0.07, cd) * (0.5 + 0.9 * smoothstep(cw + 0.05, 1.0, cd));
      float cut = uSpotP[i].w < 0.0 ? 1.0 - smoothstep(0.3, 0.6, dn.y) : 1.0 - smoothstep(0.04, 0.24, dn.y);   // (a negative reach: high beam, it lights the walls and trees higher up)
      float a = clamp(1.0 - dl / abs(uSpotP[i].w), 0.0, 1.0); a *= 0.35 + 0.65 * a;
      float face = 0.3 + 0.7 * max(dot(n, -dn), 0.0);
      L += uSpotC[i] * cone * cut * a * face;
      if (gs > 0.0) spec += uSpotC[i] * a * cut * smoothstep(cw - 0.25, cw + 0.1, cd) * pow(max(dot(R, -dn), 0.0), 18.0) * 1.4;
    }
    col = base * L + base * gem + emi${zom ? ' + min(spec, 0.5)' : skin ? ' + spec' : ''};
    if (wet > 0.0) { float fr = 0.03 + 0.4 * pow(1.0 - max(dot(n, V), 0.0), 5.0); vec3 env = uFogCol*0.55+uSky*0.1;
      if (uFinish>0.0 && street) env=cityLight(R,env,rough);
      col=mix(col,env,fr*wet)+spec*wet; }
    else if (uGloss > 0.0) {
      // glossy: reflects a simple sky (ground colour below the horizon, haze at it, sky above)
      float fr = 0.05 + 0.75 * pow(1.0 - max(dot(n, V), 0.0), 4.0);
      vec3 env = mix(uGnd * 0.45, mix(uFogCol, uSky * 1.15, smoothstep(0.0, 0.6, R.y)), smoothstep(-0.25, 0.05, R.y));
      if (uFinish>0.0) {
        env=cityLight(R,env,rough);
        fr+=0.19*uGloss;
        col*=1.0-0.08*uGloss;
      }
      vec3 finish = mix(col, env, min(0.9,fr * uGloss)) + spec * uGloss;
      if (uFinish>0.0 && uTex==3 && uGloss>=0.48 && vEm>=0.0) {
        // Transparent lacquer over coloured paint. Reflect in linear light.
        float glint=pow(clamp(1.0-dot(n,V),0.0,1.0),5.0);
        float pane=step(0.001,uAlpha);
        // Without a scene capture, shade the lower panels from the ground
        // and keep a thin bright band of sky on the shoulder of the body.
        if (uLocal==0.0 && uStreetAir>0.0) {
          float rim=1.0-smoothstep(0.0,0.105,abs(R.y-0.12));
          env*=1.0-0.28*uStreetAir*(1.0-smoothstep(-0.15,0.14,R.y));
          env+=uFogCol*(0.18*rim*uStreetAir);
        }
        float clear=mix(0.155+0.61*glint,0.66+0.32*glint,pane);
        if (uLocal>0.5) clear=mix(clear+0.13*(1.0-clear),clear,pane);   // with houses to mirror (3a8-phanchieu.js) the lacquer may show more of them
        vec3 reflected=sqrt(mix(col*col,env*env,clear))+min(spec,vec3(1.9))*0.66;
        finish=mix(finish,reflected,max(paintMask,pane));
      }
      col=finish;
    }
    if (cwall > 0.0) gls = 1.0;
    if (gls > 0.0) {
      float fr = 0.16 + 0.34 * cwall + (0.7 - 0.25 * cwall) * pow(1.0 - max(dot(n, V), 0.0), 4.0), a = atan(R.z, R.x) * 9.0;
      float line = 0.16 + 0.09 * sin(a) + 0.07 * sin(a * 2.7 + vPos.x * 0.01) + 0.05 * sign(sin(a * 5.3));   // roofs across the street
      vec3 env = mix(uGnd * 0.5 + uSunCol * 0.1, mix(uFogCol * 1.05, uSky * 1.2, smoothstep(line, 0.8, R.y)), smoothstep(line - 0.015, line + 0.015, R.y));
      if (uFinish>0.0 && viewDepth<510.0) {
        float closeGlass=(0.63+0.37*district)*(1.0-smoothstep(190.0,510.0,viewDepth));
        // Slightly warped glass. Water moves vertically on a rainy pane.
        vec2 pane=vec2(dot(vPos.xz,vec2(n.z,-n.x)),vPos.y);
        float flow=uBen.w>0.0 ? cityNoise(pane*vec2(0.56,0.058)+vec2(0.0,uTime*0.68)) : 0.5;
        float warp=0.013*sin(pane.x*0.78)+0.083*uBen.w*(flow-0.5);
        R=normalize(R+closeGlass*vec3(n.z*warp,0.43*warp,-n.x*warp));
        float horizon=1.0-smoothstep(0.0,0.42,abs(R.y));
        env+=district*(uBen.z*vec3(0.37,0.139,0.045)*horizon+spec*uBen.y*0.7);
        fr=min(0.92,fr+0.17*closeGlass*(1.0-0.6*float(vEm>0.0)));
      }
      if (uFinish>0.0) env=cityLight(R,env,0.12);
      col = mix(col, env, gls * (vEm > 0.0 ? fr * 0.35 : fr)) + gls * uSunCol * pow(max(dot(R, uSunDir), 0.0), 220.0) * sh * 2.5;
    }
    if (uWater > 0.0) { vec3 v = normalize(uCam - vPos); float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0); col = mix(col, uFogCol * 1.15, fr * 0.6) + uSunCol * pow(max(dot(reflect(-v, n), uSunDir), 0.0), 60.0) * 0.8; }
  }
  float f = smoothstep(uFog.x,uFog.y,viewDepth);
  // Aerial perspective also within the first block, clear up close.
  float air = clamp((viewDepth-60.0)/max(300.0,uFog.x),0.0,1.8);
  f += (1.0-f)*uDayAir*air*(0.16+0.07*max(dot(normalize(vPos-uCam),uSunDir),0.0));
  // uAlpha > 0: see-through (premultiplied, blended ONE / ONE_MINUS_SRC_ALPHA); 0 = solid
  // Bright humid air over the streets, strongest by the canal.
  float streetAir=uStreetAir*mix(0.61,1.0,uBen.x);
  float mist=streetAir*smoothstep(112.0,610.0,viewDepth);
  vec3 fc = mix(col, fogC(vPos), f+(1.0-f)*mist*0.29);
  fc+=streetAir*vec3(0.035,0.029,0.019)*(1.0-smoothstep(0.0,0.38,dot(fc,vec3(0.3,0.6,0.1))));
  oCol = uAlpha > 0.0 ? vec4(fc * uAlpha, uAlpha) : vec4(fc, 1.0);
}`;
// ground decals: instanced quads lying flat
const VS_DECAL = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iC; layout(location=4) in vec2 iT;
uniform mat4 uVP; uniform float uCell; out vec2 vUV; out vec4 vC; out vec3 vP;
void main() {
  float c = cos(iA.w), s = sin(iA.w); vec2 q = aQ * iB.xy;
  vec3 p = vec3(iA.x + q.x * c - q.y * s, iA.y, iA.z + q.x * s + q.y * c);
  p.y += dot(p.xz - iA.xz, iT);   // lying on a slope (QT)
  vUV = (iB.zw + 0.5 + aQ * 0.96) * uCell; vC = iC; vP = p;
  gl_Position = uVP * vec4(p, 1.0);
}`;
// camera-facing billboards
const VS_BILL = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iC;
uniform mat4 uVP; uniform float uCell; uniform vec3 uRight; uniform vec3 uUp; out vec2 vUV; out vec4 vC; out vec3 vP;
void main() {
  float c = cos(iB.z), s = sin(iB.z); vec2 q = vec2(aQ.x * c - aQ.y * s, aQ.x * s + aQ.y * c) * iA.w;
  q.x *= iB.w;
  vec3 p = iA.xyz + uRight * q.x + uUp * q.y;
  vUV = (iB.xy + 0.5 + vec2(aQ.x, -aQ.y) * 0.96) * uCell; vC = iC; vP = p;
  gl_Position = uVP * vec4(p, 1.0);
}`;
// beams between two points, widened toward the camera
const VS_BEAM = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iC;
uniform mat4 uVP; uniform vec3 uCam; uniform float uCell; out vec2 vUV; out vec4 vC; out vec3 vP;
void main() {
  vec3 a = iA.xyz, b = iB.xyz; vec3 d = b - a; vec3 m = mix(a, b, aQ.x + 0.5);
  vec3 side = normalize(cross(d, uCam - m) + vec3(0.0001, 0.0, 0.0));
  vec3 p = m + side * aQ.y * iA.w;
  vec2 cell = vec2(mod(iB.w, 8.0), floor(iB.w / 8.0));
  vUV = (cell + 0.5 + vec2(aQ.y, -aQ.x) * 0.96) * uCell; vC = iC; vP = p;
  gl_Position = uVP * vec4(p, 1.0);
}`;
const FS_FX = `#version 300 es
precision highp float;
in vec2 vUV; in vec4 vC; in vec3 vP; uniform sampler2D uAtlas; uniform vec4 uMul; ${FOG_GLSL} out vec4 oCol;
void main() {
  vec4 t = texture(uAtlas, vUV) * vC * uMul; float f = 1.0 - smoothstep(uFog.x, uFog.y, distance(vP, uCam));
  float a = t.a * f; oCol = vec4(t.rgb * a, a);
}`;
// rain: every drop is placed by the GPU from its instance number and the time, in a box that
// follows the camera (uMode 0: falling streaks; 1: little rings where drops hit the ground)
const VS_RAIN = `#version 300 es
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform float uBox; uniform vec2 uWind; uniform float uLen; uniform highp int uMode;
out vec2 vQ; out float vA;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float f = float(gl_InstanceID); int v = gl_VertexID;
  vec2 q = vec2(v == 1 || v == 4 || v == 5 ? 1.0 : -1.0, v == 2 || v == 3 || v == 5 ? 1.0 : -1.0);
  vec3 r = vec3(h1(f), h1(f + 17.31), h1(f + 41.77));
  float half_ = uBox * 0.5;
  vec2 lo = uCam.xz - half_;
  vec3 p; p.xz = lo + mod(r.xz * uBox - lo, uBox);
  float fade = 1.0 - smoothstep(half_ * 0.55, half_, length(p.xz - uCam.xz));
  if (uMode == 0) {
    float H = 150.0, sp = 300.0 + r.y * 90.0;
    p.y = max(uCam.y - 75.0, -10.0) + mod(r.y * H - uTime * sp, H);
    vec3 dir = normalize(vec3(uWind.x, -sp, uWind.y));
    vec3 side = normalize(cross(dir, uCam - p) + vec3(0.0001, 0.0, 0.0));
    vec3 w = p + dir * q.y * uLen + side * q.x * max(0.3, length(uCam - p) * 0.0025);
    vA = fade * (0.35 + 0.35 * r.x); vQ = q;
    gl_Position = uVP * vec4(w, 1.0);
  } else if (uMode == 2) {
    // snow (the north's mountains): slow flakes that sway, round soft dots facing the camera
    float H = 150.0, sp = 22.0 + r.y * 14.0, t = uTime * (0.8 + r.x) + f;
    p.y = max(uCam.y - 75.0, -10.0) + mod(r.y * H - uTime * sp, H);
    p.x += sin(t * 1.3) * 3.0 + uWind.x * 0.02; p.z += cos(t * 1.1) * 3.0 + uWind.y * 0.02;
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), uCam - p) + vec3(0.0001, 0.0, 0.0)), up = vec3(0.0, 1.0, 0.0);
    float s = uLen * (0.7 + r.x * 0.6);
    vA = fade * (0.55 + 0.45 * r.z); vQ = q;
    gl_Position = uVP * vec4(p + side * q.x * s + up * q.y * s, 1.0);
  } else {
    float ph = fract(uTime * 1.6 + r.y), rad = 0.4 + ph * 2.4;
    p.y = 0.45;
    vA = fade * (1.0 - ph) * 0.7; vQ = q;
    gl_Position = uVP * vec4(p.x + q.x * rad, p.y, p.z + q.y * rad, 1.0);
  }
}`;
const FS_RAIN = `#version 300 es
precision mediump float;
in vec2 vQ; in float vA; uniform vec3 uCol; uniform highp int uMode; out vec4 oCol;
void main() {
  float a;
  if (uMode == 0) a = vA * (1.0 - abs(vQ.x)) * smoothstep(-1.0, 0.2, vQ.y);
  else if (uMode == 2) a = vA * (1.0 - smoothstep(0.35, 1.0, length(vQ)));
  else { float d = length(vQ); a = vA * smoothstep(0.7, 0.86, d) * (1.0 - smoothstep(0.86, 1.0, d)); }
  oCol = vec4(uCol * a, a);
}`;
// depth only, for the shadow map
const FS_DEPTH = `#version 300 es
precision mediump float;
void main() {}`;
const FS_DEPTHA = `#version 300 es
precision mediump float;
in vec2 vUV; uniform sampler2D uMap; void main() { if (texture(uMap, vUV, -1.0).a < 0.4) discard; }`;
const VS_SKY = `#version 300 es
layout(location=0) in vec2 aQ; out vec2 vQ; void main() { vQ = aQ; gl_Position = vec4(aQ, 0.99999, 1.0); }`;
// the plain sky, only for a machine where 3a3-troi.js cannot start: a gradient and the sun
const FS_SKY = `#version 300 es
precision highp float;
in vec2 vQ; uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUpV; uniform vec2 uTan; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGlow; uniform vec3 uSunD; uniform vec3 uSunC; uniform float uNight; out vec4 oCol;
void main() {
  vec3 d = normalize(uFwd + uRight * vQ.x * uTan.x + uUpV * vQ.y * uTan.y), c = mix(uHor, uZen, smoothstep(-0.02, 0.55, d.y)); float sd = dot(d, uSunD);
  c += uGlow * pow(1.0 - clamp(abs(d.y), 0.0, 1.0), 6.0) * 0.6 + uSunC * (smoothstep(0.9994, 0.9997, sd) * 3.0 + pow(max(sd, 0.0), 220.0) * 0.5) * (1.0 - uNight); oCol = vec4(c, 1.0);
}`;

const R3 = {
  frame: 0, vp: new Float32Array(16), view: new Float32Array(16), proj: new Float32Array(16), ident: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  eye: [0, 0, 0], fwd: [1, 0, 0], right: [0, 0, 1], up: [0, 1, 0], tanX: 1, tanY: 1, planes: [],
  fog: [400, 1500], fogCol: [0, 0, 0], sky: [0, 0, 0], gnd: [0, 0, 0], sunDir: [0.4, 0.8, 0.3], sunCol: [1, 1, 1], zen: [0, 0, 0], hor: [0, 0, 0], glow: [0, 0, 0], stars: 0,
  lights: [], spot: null, dark: 0, night: 0, emiK: 0, time: 0, calls: 0, tris: 0, fovY: 1, aspect: 1,
};
for (let i = 0; i < 6; i++) R3.planes.push(new Float32Array(4));
let P_LIT, P_LITA, P_DECAL, P_BILL, P_BEAM, P_SKY, P_RAIN, P_DEPTH, P_DEPTHA, QUADVAO, SKYVAO;
// the sun's shadow map: a depth texture on texture unit 2, always valid (1x1 when shadows are off)
const SHADOW = { size: 0, tex: null, fbo: null, vp: new Float32Array(16), view: new Float32Array(16), proj: new Float32Array(16), k: 0, R: 500 };
function shadowSize(n) {
  n = Math.max(1, n | 0); if (SHADOW.size === n && SHADOW.tex) return;
  if (!SHADOW.tex) { SHADOW.tex = gl.createTexture(); SHADOW.fbo = gl.createFramebuffer(); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, SHADOW.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, SHADOW.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, SHADOW.tex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  if (n > 1) { gl.viewport(0, 0, n, n); gl.clear(gl.DEPTH_BUFFER_BIT); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.activeTexture(gl.TEXTURE0);
  SHADOW.size = n;
}

/* ---------- post-processing ----------
   The scene is drawn into an off-screen buffer (HDR when the GPU allows it, with 4x MSAA),
   then bloom (bright lights glow), a soft highlight roll-off, colour grading and a light
   vignette are applied on the way to the screen. Off on THẤP. */
const VS_POST = `#version 300 es
layout(location=0) in vec2 aQ; out vec2 vUV; void main() { vUV = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
// downsample: 4 bilinear taps (16 texels); the first pass also keeps only the bright part
const FS_DOWN = `#version 300 es
precision mediump float;
in vec2 vUV; uniform sampler2D uSrc; uniform vec2 uTx; uniform float uThr; out vec4 oCol;
void main() {
  vec3 c = texture(uSrc, vUV + uTx * vec2(-1.0, -1.0)).rgb + texture(uSrc, vUV + uTx * vec2(1.0, -1.0)).rgb
         + texture(uSrc, vUV + uTx * vec2(-1.0, 1.0)).rgb + texture(uSrc, vUV + uTx * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  if (uThr > 0.0) { float b = max(max(c.r, c.g), c.b); float k = clamp(b - uThr, 0.0, 0.5); k = k * k / 0.5 + max(b - uThr - 0.5, 0.0); c *= min(k / max(b, 1e-4), 1.0); c = min(c, vec3(6.0)); }
  oCol = vec4(c, 1.0);
}`;
// upsample: a tent filter of the smaller level, added onto the bigger one
const FS_UP = `#version 300 es
precision mediump float;
in vec2 vUV; uniform sampler2D uSrc; uniform vec2 uTx; out vec4 oCol;
void main() {
  vec3 c = texture(uSrc, vUV).rgb * 4.0;
  c += (texture(uSrc, vUV + vec2(uTx.x, 0.0)).rgb + texture(uSrc, vUV - vec2(uTx.x, 0.0)).rgb + texture(uSrc, vUV + vec2(0.0, uTx.y)).rgb + texture(uSrc, vUV - vec2(0.0, uTx.y)).rgb) * 2.0;
  c += texture(uSrc, vUV + uTx).rgb + texture(uSrc, vUV - uTx).rgb + texture(uSrc, vUV + vec2(uTx.x, -uTx.y)).rgb + texture(uSrc, vUV + vec2(-uTx.x, uTx.y)).rgb;
  oCol = vec4(c / 16.0, 1.0);
}`;
const FS_FINAL = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uScene; uniform sampler2D uBloom; uniform float uBloomK; uniform float uExpo; uniform vec4 uGrade; uniform vec3 uTint; uniform float uVig; uniform float uSeed; uniform vec2 uPx; uniform float uSharp; uniform sampler2D uAo; uniform vec4 uAoK; out vec4 oCol;
uniform vec4 uPost; // edge smoothing, vibrance, warm light and cool shade, calmer neon colours
float lumT(vec3 c) { float l = dot(c,vec3(0.3,0.59,0.11)); return l/(1.0+l); }
uniform highp sampler2D uZ;
uniform vec4 uStreet; // projection Z terms and tan half angles
uniform vec3 uRight, uUp, uForward, uEye;
uniform int uRays;
uniform float uWetness;
float cityDepth(vec2 p) {
  return uStreet.y/(textureLod(uZ,p,0.0).r*2.0-1.0+uStreet.x);
}
vec3 streetReflection(vec3 src) {
  vec2 slope=(vUV*2.0-1.0)*uStreet.zw;
  vec3 ray=uForward+uRight*slope.x+uUp*slope.y;
  float z=cityDepth(vUV);
  vec3 pos=uEye+ray*z;
  vec3 normal=cross(dFdx(pos),dFdy(pos));
  if (abs(pos.y-0.4)>1.6 || ray.y>=-0.035 || z>600.0 ||
      abs(normal.y)<0.96*length(normal) || src.g>max(src.r,src.b)*1.2) return src;
  vec3 dir=normalize(ray);
  float ripple=sin(pos.x*0.73+pos.z*0.86)*sin(pos.x*1.31+pos.z*0.36);
  vec3 r=reflect(dir,normalize(vec3(0.009*ripple,1.0,0.008*ripple)));
  vec3 stepV=vec3(dot(r,uRight),dot(r,uUp),dot(r,uForward));
  float travel=2.8, stride=max(2.5,z*0.04);
  for (int i=0;i<24;i++) {
    if (i>=uRays) break;
    travel+=stride;
    vec3 p=vec3(slope*z,z)+stepV*travel;
    if (p.z<=1.0) break;
    vec2 q=0.5+0.5*p.xy/(p.z*uStreet.zw);
    vec2 edge=min(q,1.0-q);
    if (min(edge.x,edge.y)<0.001) break;
    float dz=p.z-cityDepth(q);
    if (dz>0.1 && dz<stride*1.8+1.0) {
      float k=smoothstep(0.0,0.09,min(edge.x,edge.y))*(1.0-smoothstep(290.0,600.0,z));
      vec2 blur=vec2(0.0,uPx.y*(1.0+abs(ripple)*2.4));
      vec3 hit=textureLod(uScene,q,0.0).rgb*0.5+
        (textureLod(uScene,q-blur,0.0).rgb+textureLod(uScene,q+blur,0.0).rgb)*0.25;
      float pool=0.72+0.28*sin(pos.x*0.13+sin(pos.z*0.21))*sin(pos.z*0.07);
      return mix(src,hit,k*pool*uWetness*(0.18+0.32*pow(1.0+dir.y,3.0)));
    }
    stride*=uRays<12?1.64:1.27;
  }
  return src;
}
// highlights roll off smoothly instead of clipping (keeps the hue: works on the brightest channel)
vec3 roll(vec3 c) { float m = max(max(c.r, c.g), c.b); if (m <= 0.72) return c; float n = 0.72 + 0.28 * (1.0 - exp(-(m - 0.72) / 0.28)); return c * (n / m); }
void main() {
  vec3 c = texture(uScene, vUV).rgb;
  if (uSharp > 0.0 || uPost.x > 0.0) {
    vec2 dx = vec2(uPx.x,0.0), dy = vec2(0.0,uPx.y);
    vec3 e = texture(uScene,vUV+dx).rgb, w = texture(uScene,vUV-dx).rgb;
    vec3 n = texture(uScene,vUV+dy).rgb, s = texture(uScene,vUV-dy).rgb, src = c;
    float lc = lumT(c), le = lumT(e), lw = lumT(w), ln = lumT(n), ls = lumT(s);
    float lo = min(lc,min(min(le,lw),min(ln,ls))), hi = max(lc,max(max(le,lw),max(ln,ls))), edge = smoothstep(0.05,0.22,hi-lo);
    // Smooth the steps MSAA does not see: leaves, wires, bright edges, highlights. Look at the four corners for the way
    // the edge runs, then average along it; the longer average is dropped when it reaches past the edge.
    if (uPost.x > 0.0 && hi-lo > max(0.022,hi*0.09)) {
      float a = lumT(textureLod(uScene,vUV+(-dx-dy)*0.75,0.0).rgb), b = lumT(textureLod(uScene,vUV+(dx-dy)*0.75,0.0).rgb);
      float d = lumT(textureLod(uScene,vUV+(-dx+dy)*0.75,0.0).rgb), g = lumT(textureLod(uScene,vUV+(dx+dy)*0.75,0.0).rgb);
      vec2 run = vec2((a+b)-(d+g), (b+g)-(a+d));
      run = clamp(run/(min(abs(run.x),abs(run.y))+max((a+b+d+g)*0.03,0.008)),-5.0,5.0)*uPx;
      vec3 near = (textureLod(uScene,vUV-run*0.17,0.0).rgb+textureLod(uScene,vUV+run*0.17,0.0).rgb)*0.5;
      vec3 far = near*0.5+(textureLod(uScene,vUV-run*0.5,0.0).rgb+textureLod(uScene,vUV+run*0.5,0.0).rgb)*0.25;
      float lf = lumT(far); c = mix(c, lf<lo || lf>hi ? near : far, uPost.x);
    }
    // sharpen: more where the picture is calm, less where it already has contrast, none on a hard outline
    float room = sqrt(clamp(min(lo,1.0-hi)/max(hi,0.001),0.0,1.0));
    c = max(c + clamp(src-(n+s+e+w)*0.25,-0.065,0.065)*uSharp*(0.6+1.1*room)*(1.0-edge),0.0);
  }
  if (uRays>0) c=streetReflection(c);
  // corners in the shade (not on things that glow), then the shafts of sun (3a2-hieuung.js)
  if (uAoK.a > 0.0) { vec2 o = texture(uAo, vUV).rg; float b = max(max(c.r, c.g), c.b); c *= mix(1.0, o.r, uAoK.a * (1.0 - smoothstep(0.85, 1.5, b))); c += uAoK.rgb * o.g; }
  c += texture(uBloom, vUV).rgb * uBloomK;
  c = roll(c * uExpo);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uGrade.y);                                     // saturation
  { float hi = max(max(c.r,c.g),c.b), pure = hi > 0.001 ? 1.0-min(min(c.r,c.g),c.b)/hi : 0.0;   // dull colours gain, pure ones step back
    c = max(mix(vec3(l), c, 1.0 + uPost.y*(1.0-pure)*smoothstep(0.02,0.2,pure) - uPost.w*smoothstep(0.68,1.0,pure)*smoothstep(0.25,0.8,hi)), 0.0);
    c = max(c + mix(vec3(-0.35,-0.02,0.6),vec3(0.55,0.2,-0.5),smoothstep(0.08,0.72,l))*l*(1.0-l)*uPost.z, 0.0); }
  c = mix(c, c * c * (3.0 - 2.0 * c), uGrade.x);                     // contrast (gentle S curve)
  c *= mix(vec3(1.0), uTint, uGrade.z);                              // time-of-day tint
  vec2 q = vUV - 0.5; c *= 1.0 - uVig * dot(q, q) * 1.6;            // vignette
  c += (fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;   // dither: no colour bands in the sky
  oCol = vec4(c, 1.0);
}`;
let P_DOWN, P_UP, P_FINAL;
const POST = { ok: true, active: false, w: 0, h: 0, ms: 0, hdr: false, fmt: 0, fboMS: null, rbC: null, rbD: null, fbo: null, tex: null, rbD1: null, lv: [], err: '' };
function postTex(w, h) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, POST.fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f, w, h };
}
function postFree() {
  const del = (o, fn) => { if (o) gl[fn](o); };
  del(POST.fboMS, 'deleteFramebuffer'); del(POST.rbC, 'deleteRenderbuffer'); del(POST.rbD, 'deleteRenderbuffer'); del(POST.rbD1, 'deleteRenderbuffer');
  if (POST.tex) { gl.deleteTexture(POST.tex.t); gl.deleteFramebuffer(POST.tex.f); }
  for (const l of POST.lv) { gl.deleteTexture(l.t); gl.deleteFramebuffer(l.f); }
  fxFree(); POST.fboMS = POST.rbC = POST.rbD = POST.rbD1 = POST.tex = null; POST.lv = []; POST.w = POST.h = 0;
}
// (re)build the buffers for a w x h screen; tries HDR+MSAA, then plain 8-bit, then gives up
function postSize(w, h, ms) {
  if (POST.w === w && POST.h === h && POST.msWant === ms && POST.fxWant === !!gfx().fx) return POST.ok; POST.fxWant = !!gfx().fx;
  postFree(); POST.msWant = ms;
  const fl = !!gl.getExtension('EXT_color_buffer_float');
  const tries = []; if (fl) tries.push([gl.RGBA16F, ms]); tries.push([gl.RGBA8, ms]); if (ms) tries.push([gl.RGBA8, 0]);
  for (const [fmt, m0] of tries) {
    const m = Math.min(m0, gl.getParameter(gl.MAX_SAMPLES) || 0);
    POST.fmt = fmt; POST.hdr = fmt === gl.RGBA16F; POST.ms = m;
    try {
      POST.tex = postTex(w, h);
      if (m > 0) {
        POST.fboMS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, POST.fboMS);
        POST.rbC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, POST.rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, m, fmt, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, POST.rbC);
        POST.rbD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, POST.rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, m, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, POST.rbD);
      } else {
        gl.bindFramebuffer(gl.FRAMEBUFFER, POST.tex.f);
        POST.rbD1 = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, POST.rbD1); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, POST.rbD1);
      }
      let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      // bloom levels: 1/2, 1/4 ... of the screen
      let bw = w, bh = h;
      for (let i = 0; i < 5 && ok; i++) { bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); const l = postTex(bw, bh); POST.lv.push(l); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      while (gl.getError()) ok = false;
      if (ok) { POST.w = w; POST.h = h; if (gfx().fx) fxSize(w, h); while (gl.getError()); }
      if (ok) { POST.w = w; POST.h = h; POST.ok = true; return true; }
    } catch (e) { POST.err = String(e); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); postFree(); POST.msWant = ms;
  }
  POST.ok = false; POST.w = w; POST.h = h;
  return false;
}
function glInit() {
  glWarm();
  P_LIT = glProgram(VS_LIT, FS_LIT(false)); P_LITA = glProgram(VS_LIT, FS_LIT(true)); P_LIT.lit = P_LITA.lit = true; P_DECAL = glProgram(VS_DECAL, FS_FX); P_BILL = glProgram(VS_BILL, FS_FX); P_BEAM = glProgram(VS_BEAM, FS_FX); P_SKY = glProgram(VS_SKY, FS_SKY);
  P_RAIN = glProgram(VS_RAIN, FS_RAIN); P_DEPTH = glProgram(VS_LIT, FS_DEPTH); P_DEPTHA = glProgram(VS_LIT, FS_DEPTHA);
  P_DOWN = glProgram(VS_POST, FS_DOWN); P_UP = glProgram(VS_POST, FS_UP); P_FINAL = glProgram(VS_POST, FS_FINAL);
  shadowSize(1); fxInit();
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  SKYVAO = gl.createVertexArray(); gl.bindVertexArray(SKYVAO);
  const sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  // keep valid textures on units 0 and 1 so unused samplers never warn
  const w = document.createElement('canvas'); w.width = w.height = 2; const g2 = w.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, 2, 2);
  R3.white = glTex(w, false, false);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R3.white); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R3.white);
  detInit(); leafInit(); tvInit();   // photo materials, leaves, the sky (3a3-troi.js)
}

/* ---------- photo materials ----------
   CC0 photo textures from Poly Haven (src/3g-texdata.js, made by tools/make-textures.py), in two
   texture arrays on units 5 (colour, average moved to mid grey) and 6 (normal map). FS_LIT maps them
   in world space onto the static city, so the game's own colours still set the tint.
   Material number = vertex alpha (see mat()); 255 means "guess from colour and facing" (detMat). */
const DET_MATS = [
  // name                  world units per tile, normal strength, colour strength
  ['asphalt', 30, 0.9, 1.0],      // 1 roads, car parks
  ['pavers', 15, 1.0, 0.9],       // 2 pavements (interlocking concrete pavers)
  ['tiles', 22, 0.8, 0.75],       // 3 squares, promenade, alleys
  ['grass', 26, 0.8, 0.9],        // 4 grass, fields, hills, leaves
  ['dirt', 26, 0.8, 1.0],         // 5 dirt paths
  ['plaster', 26, 0.55, 0.85],    // 6 walls
  ['concrete', 22, 0.6, 0.8],     // 7 kerbs, roofs, concrete
  ['rock', 64, 1.0, 1.0],         // 8 mountains, karst peaks, cliffs
  ['rooftiles', 18, 1.0, 1.0],    // 9 clay roof tiles
  ['wood', 20, 0.8, 1.0],         // 10 upright boards: doors, slats, benches
  ['shutter', 19, 1.3, 0.8],      // 11 roller shutters
  ['tinroof', 22, 1.3, 0.8],      // 12 ribbed metal sheets
  ['brick', 17, 1.2, 1.0],        // 13 bare brick with old plaster
  ['oldwall', 44, 0.9, 1.0],      // 14 damp, mossy cement render (also the stains on painted walls)
  ['walltiles', 14, 0.9, 0.7],    // 15 small ceramic wall tiles
  ['granite', 24, 0.6, 0.9],      // 16 stone tiles
];   // without a picture: 17 window glass, 18 painted metal, 21 mirror glass; HILL_M: the hills, grass (4) turning to rock (8) with the slope
const HILL_M = 31;
const DET = { k: 0, ready: false, tA: null, tN: null, p: new Float32Array(DET_MATS.flatMap(m => [1 / m[1], m[2], m[3]])) };
const mat = (c, m) => [c[0], c[1], c[2], m];
function detInit() {
  const n = DET_DATA.length, an = gl.getExtension('EXT_texture_filter_anisotropic');
  const make = DET.make = (unit, size) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.RGBA8, size, size, n);
    // until the pictures are decoded every layer is flat mid grey with a flat normal
    const px = new Uint8Array(size * size * 4); for (let i = 0; i < px.length; i += 4) { px[i] = px[i + 1] = 128; px[i + 2] = unit === 6 ? 255 : 128; px[i + 3] = 255; }
    // Reuse one staging layer while building the array, especially during mobile startup.
    for (let i=0; i<n; i++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    return t;
  };
  DET.tA = make(5, 512); DET.tN = make(6, 256); gl.activeTexture(gl.TEXTURE0);
  let left = n * 2;
  DET_DATA.forEach((d, i) => {
    for (const [src, t, unit] of [[d.a, DET.tA, 5], [d.n, DET.tN, 6]]) {
      const im = new Image();
      im.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, im.width, im.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, im);
        if (--left === 0) { for (const [u2, t2] of [[5, DET.tA], [6, DET.tN]]) { gl.activeTexture(gl.TEXTURE0 + u2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t2); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } DET.ready = true; }
        gl.activeTexture(gl.TEXTURE0);
      };
      im.onerror = () => { left = -1; };
      im.src = src;
    }
  });
}
// the sharp set (3g-texhd.js), once it is here and the graphics level is CAO: made beside the old one, a picture at a time, then swapped in
function detSharp() {
  if (DET.hd || !DET.ready || !gfx().hd || typeof DETHD_DATA === 'undefined') { if (gfx().hd && !DET.hd && typeof BOOT !== 'undefined') BOOT.more('texhd'); return; }
  DET.hd = 1; const D = DETHD_DATA, tA = DET.make(5, 1024), tN = DET.make(6, 512); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, DET.tA); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D_ARRAY, DET.tN); gl.activeTexture(gl.TEXTURE0);
  let k = 0; const next = () => {
    const i = k >> 1, n = k & 1, unit = 5 + n, t = n ? tN : tA, old = n ? DET.tN : DET.tA, im = new Image();
    im.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, im.width, im.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, im);
      if (++k < D.length * 2) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, old); gl.activeTexture(gl.TEXTURE0); setTimeout(next, 60); return; }
      for (const [u, T, o] of [[5, tA, DET.tA], [6, tN, DET.tN]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D_ARRAY, T); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.deleteTexture(o); }
      DET.tA = tA; DET.tN = tN; DET.hd = 2; gl.activeTexture(gl.TEXTURE0);
    };
    im.src = n ? D[i].n : D[i].a;
  }; next();
}
// static mesh from a Geo
function glMesh(g) {
  if (!g || !g.ic) return null;
  const vao = gl.createVertexArray(), bufs = []; gl.bindVertexArray(vao);
  const buf = (data, loc, size, type, norm) => { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); };
  buf(g.P.subarray(0, g.vc * 3), 0, 3, gl.FLOAT, false);
  buf(g.N.subarray(0, g.vc * 4), 1, 4, gl.BYTE, true);
  buf(g.C.subarray(0, g.vc * 4), 2, 4, gl.UNSIGNED_BYTE, true);
  if (g.uv) buf(g.U.subarray(0, g.vc * 2), 3, 2, gl.FLOAT, false); else gl.vertexAttrib2f(3, 0, 0);
  const ib = gl.createBuffer(); bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.I.subarray(0, g.ic), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, bufs, type: g.I.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, n: g.ic, min: g.min.slice(), max: g.max.slice(), tris: g.ic / 3 };
}
// instanced mesh: a Geo plus up to `max` transforms (3x4 rows + rgba)
function glInst(g, max) {
  const m = glMesh(g); if (!m) return null;
  gl.bindVertexArray(m.vao);
  m.max = max; m.data = new Float32Array(max * 16); m.count = 0; m.buf = gl.createBuffer(); m.src = g;   // src: for the FBX export
  gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, m.data.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(4 + k, 1); }
  gl.bindVertexArray(null);
  return m;
}
// quad batches for decals / billboards / beams: 14 floats per instance; the last two are the slope (height per unit
// of x and y) a ground decal lies on, taken from QT: whoever draws on a slope sets it and puts it back to 0
const QT = { x: 0, y: 0 }, QN = 14;
function glQuads(max) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const data = new Float32Array(max * QN), buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, QN * 4, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
  gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, QN * 4, 48); gl.vertexAttribDivisor(4, 1);
  gl.bindVertexArray(null);
  return { vao, buf, data, max, count: 0, dirty: true };
}
function qPush(q, a0, a1, a2, a3, b0, b1, b2, b3, r, g, b, a) {
  if (q.count >= q.max) return;
  const d = q.data, k = q.count++ * QN;
  d[k] = a0; d[k + 1] = a1; d[k + 2] = a2; d[k + 3] = a3; d[k + 4] = b0; d[k + 5] = b1; d[k + 6] = b2; d[k + 7] = b3; d[k + 8] = r; d[k + 9] = g; d[k + 10] = b; d[k + 11] = a; d[k + 12] = QT.x; d[k + 13] = QT.y;
}
// instance transform: position, yaw (world angle a), pitch (nose up), roll (right side down), scale
const _m = new Float32Array(12);
function instPush(m, x, y, z, a, pitch, roll, s, r, g, b, e, sy) {
  if (m.count >= m.max) return;
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr2 = Math.sin(roll), ys = (sy || 1) * s;
  // R = Yaw * Pitch(about local z) * Roll(about local x); local +x forward, +z right
  const fx = ca * cp, fy = sp, fz = sa * cp;                       // forward
  const ux = -ca * sp * cr + (-sa) * sr2, uy = cp * cr, uz = -sa * sp * cr + ca * sr2; // up
  const rx = ca * sp * sr2 + (-sa) * cr, ry = -cp * sr2, rz = sa * sp * sr2 + ca * cr; // right
  const d = m.data, k = m.count++ * 16;
  d[k] = fx * s; d[k + 1] = ux * ys; d[k + 2] = rx * s; d[k + 3] = x;
  d[k + 4] = fy * s; d[k + 5] = uy * ys; d[k + 6] = ry * s; d[k + 7] = y;
  d[k + 8] = fz * s; d[k + 9] = uz * ys; d[k + 10] = rz * s; d[k + 11] = z;
  d[k + 12] = r; d[k + 13] = g; d[k + 14] = b; d[k + 15] = e;
}
// push a raw 3x4 matrix (rows) + colour
function instPushM(m, M, r, g, b, e) {
  if (m.count >= m.max) return;
  const d = m.data, k = m.count++ * 16;
  for (let i = 0; i < 12; i++) d[k + i] = M[i];
  d[k + 12] = r; d[k + 13] = g; d[k + 14] = b; d[k + 15] = e;
}
// 3x4 helpers for articulated characters
function m34(o, x, y, z, a, pitch, roll, s) {
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr2 = Math.sin(roll);
  o[0] = ca * cp * s; o[1] = (-ca * sp * cr - sa * sr2) * s; o[2] = (ca * sp * sr2 - sa * cr) * s; o[3] = x;
  o[4] = sp * s; o[5] = cp * cr * s; o[6] = -cp * sr2 * s; o[7] = y;
  o[8] = sa * cp * s; o[9] = (-sa * sp * cr + ca * sr2) * s; o[10] = (sa * sp * sr2 + ca * cr) * s; o[11] = z;
  return o;
}
function m34mul(o, A, B) { // o = A * B (both affine 3x4)
  for (let r = 0; r < 3; r++) {
    const a0 = A[r * 4], a1 = A[r * 4 + 1], a2 = A[r * 4 + 2], a3 = A[r * 4 + 3];
    o[r * 4] = a0 * B[0] + a1 * B[4] + a2 * B[8]; o[r * 4 + 1] = a0 * B[1] + a1 * B[5] + a2 * B[9]; o[r * 4 + 2] = a0 * B[2] + a1 * B[6] + a2 * B[10]; o[r * 4 + 3] = a0 * B[3] + a1 * B[7] + a2 * B[11] + a3;
  }
  return o;
}
function glTex(canvas, repeat, mip, flip) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!flip);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
  if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  if (an && mip) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t;
}
function glUpdateTex(t, canvas, mip) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); if (mip) gl.generateMipmap(gl.TEXTURE_2D); }

/* ---------- per-frame state ---------- */
const _LP = new Float32Array(16), _LC = new Float32Array(12), _SP = new Float32Array(16), _SD = new Float32Array(16), _SC = new Float32Array(12);
function useProg(P) {
  gl.useProgram(P.p); R3.prog = P;
  if (P.frame === R3.frame) return P;
  P.frame = R3.frame;
  const u = P.u;
  if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, R3.vp);
  if (u.uFogCol) gl.uniform3fv(u.uFogCol, R3.fogCol);
  if (u.uFogB) { gl.uniform3fv(u.uFogB, TV.fogB || R3.fogCol); gl.uniform2f(u.uFogS, TV.fs[0], TV.fs[1]); }
  if (u.uFog) gl.uniform2f(u.uFog, R3.fog[0], R3.fog[1]);
  if (u.uCam) gl.uniform3fv(u.uCam, R3.eye);
  if (P.lit) {
    gl.uniform4f(u.uBen,BEN_IR.weight,BEN_IR.light,BEN_IR.sunset,R3.streetRain||0);
    gl.uniform1i(u.uBenMap,4); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D,BEN_IR.tex||R3.white);
    gl.activeTexture(gl.TEXTURE0);
    if (u.uGrid) {
      gl.uniform4f(u.uGrid,CELL,CRW,MARG,SPAN);
      gl.uniform4f(u.uEast,EAST.x0,EAST.y0,EAST.x1,EAST.y1);
    }
    gl.uniform1f(u.uStreetAir,R3.streetAir || 0);
    gl.uniform1f(u.uDayAir, LOWEND ? 0 : Math.min(1, R3.sky[1] * 1.45) * (1 - (R3.inn || 0)));
    gl.uniform1f(u.uLaptop, GFX.laptop ? 1 : 0); lampUniforms(u);
    gl.uniform1f(u.uFinish, GFX.ultra ? 3 : GFX.level === 'high' ? 2 : GFX.level === 'mid' ? 1 : 0);
    const photo=BEN_IR.reflection>0.001;
    gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, photo ? BEN_IR.photo : CITY_ENV.tex || PANO.tex || R3.white); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uCityAtlas, 15); gl.uniform1f(u.uLocal, photo ? -BEN_IR.reflection : CITY_ENV.tex || PANO.tex ? 1 : 0);
    gl.uniform3fv(u.uSunDir, R3.sunDir); gl.uniform3fv(u.uSunCol, R3.sunCol); gl.uniform3fv(u.uSky, R3.sky); gl.uniform3fv(u.uGnd, R3.gnd);
    gl.uniform1f(u.uTime, R3.time); if (u.uInn) gl.uniform1f(u.uInn, R3.inn || 0);
    const n = Math.min(4, R3.lights.length); gl.uniform1i(u.uNL, n);
    if (n) { const lp = _LP, lc = _LC; for (let i = 0; i < n; i++) { const L = R3.lights[i]; lp.set([L.x, L.y, L.z, L.r], i * 4); lc.set([L.c[0], L.c[1], L.c[2]], i * 3); } gl.uniform4fv(u.uLP, lp); gl.uniform3fv(u.uLC, lc); }
    const S = R3.spots || [], ns = Math.min(4, S.length); gl.uniform1i(u.uNS, ns);
    if (ns) { for (let i = 0; i < ns; i++) { const s = S[i]; _SP.set([s.x, s.y, s.z, s.r], i * 4); _SD.set([s.dx, s.dy, s.dz, s.cos], i * 4); _SC.set([s.c[0], s.c[1], s.c[2]], i * 3); } gl.uniform4fv(u.uSpotP, _SP); gl.uniform4fv(u.uSpotD, _SD); gl.uniform3fv(u.uSpotC, _SC); }
    gl.uniformMatrix4fv(u.uModel, false, R3.ident);
    gl.uniform1i(u.uMap, 0); gl.uniform1i(u.uEmi, 1); gl.uniform1i(u.uShadow, 2); gl.uniform1i(u.uDetA, 5); gl.uniform1i(u.uDetN, 6); gl.uniform3fv(u.uDetP, DET.p);
    gl.uniformMatrix4fv(u.uShadowVP, false, SHADOW.vp); gl.uniform1f(u.uShadowK, SHADOW.k); gl.uniform1f(u.uShadowTx, 1 / SHADOW.size); gl.uniform1f(u.uWet, R3.wet || 0); gl.uniform1f(u.uAO, R3.ao || 0); gl.uniform1i(u.uCsT, 12); gl.uniform4fv(u.uCs, TV.cs);
  } else {
    if (u.uAtlas) gl.uniform1i(u.uAtlas, 0);
    if (u.uCell) gl.uniform1f(u.uCell, 1 / 8);
    if (u.uRight) gl.uniform3fv(u.uRight, R3.right);
    if (u.uUp) gl.uniform3fv(u.uUp, R3.up);
  }
  return P;
}
// draw a static mesh with the lit program
function drawLit(m, opt) {
  if (!m) return;
  const P = opt && (opt.tex === 2 || opt.cut) ? P_LITA : P_LIT;
  if (R3.prog !== P) useProg(P);
  const u = P.u;
  gl.uniform1i(u.uInst, 0);
  gl.uniform1i(u.uTex, opt && opt.tex ? opt.tex : 0);
  gl.uniform1f(u.uUnlit, opt && opt.unlit ? opt.unlit : 0);
  gl.uniform1f(u.uWater, opt && opt.water ? 1 : 0); gl.uniform1f(u.uGloss, opt && opt.gloss || 0); gl.uniform1f(u.uDetK, opt && opt.det ? DET.k : 0);
  if (opt && opt.model) gl.uniformMatrix4fv(u.uModel, false, opt.model);
  if (opt && opt.tex === 1) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, opt.map); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, opt.emi); gl.uniform1f(u.uEmiK, opt.emiK || 0); }
  else if (opt && opt.tex === 2) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, opt.map); }
  gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type || gl.UNSIGNED_INT, 0);
  if (opt && opt.model) gl.uniformMatrix4fv(u.uModel, false, R3.ident);
  R3.calls++; R3.tris += m.tris;
}
function drawInst(m, opt) {
  if (!m || !m.count) return;
  if (R3.prog !== P_LIT) useProg(P_LIT);
  const u = P_LIT.u;
  gl.uniform1i(u.uInst, 1); gl.uniform1i(u.uTex, m.tex ? 3 : 0); if (m.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex.tex); } gl.uniform1f(u.uUnlit, opt && opt.unlit ? opt.unlit : 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, opt && opt.gloss || 0); gl.uniform1f(u.uDetK, 0);
  instUpload(m);
  gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.count);
  R3.calls++; R3.tris += m.tris * m.count;
}
// instance data goes to the GPU once a frame (the shadow pass and the main pass share it)
function instUpload(m) { if (m.upF === R3.frame && m.upN === m.count) return; m.upF = R3.frame; m.upN = m.count; gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, m.count * 16); }
// depth-only draws for the shadow map (P_DEPTH must be in use)
function depthMesh(m) { if (!m) return; gl.uniform1i(P_DEPTH.u.uInst, 0); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type || gl.UNSIGNED_INT, 0); R3.calls++; }
function depthInst(m) { if (!m || !m.count) return; instUpload(m); gl.uniform1i(P_DEPTH.u.uInst, 1); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.count); R3.calls++; }
function drawQuads(P, q, tex, additive, mul) {
  if (!q.count) return;
  useProg(P);
  gl.uniform4fv(P.u.uMul, mul || [1, 1, 1, 1]);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.bindBuffer(gl.ARRAY_BUFFER, q.buf); if (q.dirty) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.data, 0, q.count * QN); if (q.static) q.dirty = false; }
  gl.bindVertexArray(q.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, q.count);
  gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  R3.calls++;
}
// view frustum planes from VP (for chunk culling)
function frustumFromVP() {
  const m = R3.vp, P = R3.planes;
  const set = (p, a, b, c, d) => { const l = Math.hypot(a, b, c) || 1; p[0] = a / l; p[1] = b / l; p[2] = c / l; p[3] = d / l; };
  set(P[0], m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]);
  set(P[1], m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]);
  set(P[2], m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]);
  set(P[3], m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]);
  set(P[4], m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]);
  set(P[5], m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14]);
}
function boxVisible(min, max) {
  for (const p of R3.planes) {
    const x = p[0] > 0 ? max[0] : min[0], y = p[1] > 0 ? max[1] : min[1], z = p[2] > 0 ? max[2] : min[2];
    if (p[0] * x + p[1] * y + p[2] * z + p[3] < 0) return false;
  }
  return true;
}
// is a sphere at least partly inside the view (frustum planes, far plane included)?
function sphereVisible(x, y, z, r) {
  for (const p of R3.planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false;
  return true;
}
// world -> screen (CSS px); returns null when behind the camera. y: above the ground, or above the raised road there (1i-elev.js)
function project(x, y, z, out) {
  if (ELEV_SURF) y += elevLow(x, z);
  const m = R3.vp, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (cw < 0.5) return null;
  out = out || {}; out.x = (cx / cw * 0.5 + 0.5) * VW; out.y = (0.5 - cy / cw * 0.5) * VH; out.w = cw; out.wx = x; out.wz = z; return out;
}
