'use strict';
/* =====================================================================
   BẦU TRỜI (người dùng yêu cầu: "bầu trời sắc nét, có mây, mặt trời, trăng, sao, sao chổi, mưa sao băng, nhật thực,
   nguyệt thực, siêu trăng, cực quang..."): phần vẽ. Lịch các hiện tượng: 6zzz6-thienvan.js, thần thú: 6zzz7-thanthu.js.

   Clouds are marched in 3D into a picture of the whole sky dome (TV.tex, seen from below: uv = d.xz / (1 + d.y)),
   a few of its 64 tiles a frame, so good clouds cost almost nothing. Three pictures take turns: two are shown fading into
   each other, the third is being drawn. drawScene calls tvDraw(mir) once everything solid stands:
     the sky (gradient, sun, Milky Way, halo, clouds, lightning inside them)  →  what adds light to it: stars (points),
     the moon, planets, comet, meteors, lightning bolts (one buffer of ribbons), aurora  →  creatures (thDraw).
   Everything of the sky sits at the far depth: only pixels nothing else covered are shaded.
   TV.sun, TV.moon: where they are seen (unit vectors); R3.sunDir stays the direction of the light. TV.age: 0 new, 0.5 full.
   ===================================================================== */
const TV = {
  ok: false, err: '', N: 0, tex: [null, null, null, null], fbo: null, a: 0, b: 0, w: 1, m: 1, tile: 64, first: true, at: [[0, 0], [0, 0], [0, 0], [0, 0]], off: [0, 0], noi: null, n3: null, horB: [0, 0, 0], moonT: null,
  sun: [0, 1, 0], moon: [0, -1, 0], age: 0.5, lit: 1, up: 1, mk: 1, dayN: 0, low: 0, Ld: [0, 1, 0], Lc: [1, 1, 1], cov: 0.4, wh: null, clk: null,
  near: 1, sunR: 0.0175, moonR: 0.0175,
  ec: 0, ecM: [0, 1, 0], ecK: 0, lun: 0, lunO: [9, 9], sup: 0, com: 0, comD: [0, 0.4, -1], aur: 0, halo: 0, iri: 0, pl: 0, clr: 0, red: 0, city: 1,
  fl: 0, flD: [0.6, 0.3, 0.6], flS: [], bolts: [], met: [], dots: [], star: null, rib: null, fogB: null, fs: [0, 1], cs: new Float32Array(4), fp: 0, rot: new Float32Array(9), gal: new Float32Array(9), n: 0,
};
// per graphics level: size of the dome, steps through the clouds, steps toward the light, stars, seconds a picture takes
const TVQ = { low: [512, 26, 2, 1800, 3.2], mid: [1024, 34, 4, 4200, 1.9], high: [1536, 46, 5, 7000, 1.5], ultra: [1792, 54, 6, 7000, 1.6] };
const tvQ = () => { const q = GFX.ultra ? TVQ.ultra : TVQ[GFX.level] || TVQ.mid; return LOWEND && q[0] > 768 ? [768, 24, 3, 2600, 2.4] : q; };

const DOME_GLSL = `
const float DR = 60.0, DH = 1.0, DK = 1.03;
float layT(float y, float h) { return sqrt(DR * DR * y * y + 2.0 * DR * h + h * h) - DR * y; }   // how far a ray goes to a layer at height h over a round earth
vec2 domeUV(vec3 d) { return d.xz / ((1.0 + max(d.y, -0.05)) * DK) * 0.5 + 0.5; }
// (the colour is kept as root(colour) x cover, so that reading between a cloud and the clear air makes no dark rim)
vec4 domeC(vec4 t) { vec3 c = t.rgb / max(t.a, 0.004); return vec4(min(c * c * 2.0, vec3(4.0)) * t.a, t.a); }`;
// a tile of noise: r billows (clouds), g their fine edge, b streaks (cirrus), a plain noise
const FS_NOI = `#version 300 es
precision highp float; precision highp int;
in vec2 vUV; out vec4 oCol;
uint hs(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return v.x ^ (v.y >> 3u); }
float h1(ivec2 p, int f, uint s) { ivec2 q = ivec2(((p.x % f) + f) % f, ((p.y % f) + f) % f); return float(hs(uvec3(uvec2(q), s)) & 65535u) / 65535.0; }
float vn(vec2 u, int f, uint s) { vec2 p = u * float(f); ivec2 i = ivec2(floor(p)); vec2 t = fract(p); t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0); return mix(mix(h1(i, f, s), h1(i + ivec2(1, 0), f, s), t.x), mix(h1(i + ivec2(0, 1), f, s), h1(i + ivec2(1, 1), f, s), t.x), t.y); }
float wo(vec2 u, int f, uint s) { vec2 p = u * float(f); ivec2 i = ivec2(floor(p)); vec2 t = fract(p); float m = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 c = ivec2(x, y); vec2 r = vec2(c) + vec2(h1(i + c, f, s), h1(i + c, f, s + 7u)) - t; m = min(m, dot(r, r)); } return 1.0 - min(sqrt(m), 1.0); }
float fb(vec2 u, int f, int n, uint s) { float a = 0.5, r = 0.0, w = 0.0; for (int k = 0; k < n; k++) { r += a * vn(u, f, s + uint(k)); w += a; f *= 2; a *= 0.52; } return r / w; }
void main() {
  vec2 u = vUV; float p = fb(u, 5, 5, 11u), w = wo(u, 9, 31u) * 0.58 + wo(u, 18, 32u) * 0.28 + wo(u, 37, 33u) * 0.14;
  float r = clamp(p * 0.62 + w * 0.62 - 0.1, 0.0, 1.0); r = smoothstep(0.16, 0.86, r);
  float g = wo(u, 14, 51u) * 0.5 + wo(u, 29, 52u) * 0.32 + wo(u, 61, 53u) * 0.18;
  vec2 q = u + (vec2(fb(u, 4, 3, 71u), fb(u, 4, 3, 75u)) - 0.5) * 0.24; float b = fb(vec2(q.x, q.y), 3, 3, 81u) * 0.45 + (1.0 - abs(vn(vec2(q.x, q.y), 24, 91u) * 2.0 - 1.0)) * 0.2 + fb(vec2(q.x * 1.0, q.y), 12, 4, 95u) * 0.35;
  oCol = vec4(r, g, b, clamp((fb(u, 9, 6, 101u) - 0.5) * 1.55 + 0.5, 0.0, 1.0));
}`;
// the same in 3D, one slice at a time: r the body of a cloud (perlin eaten by cells), g billows for its edge
const FS_NOI3 = `#version 300 es
precision highp float; precision highp int;
in vec2 vUV; out vec4 oCol; uniform float uZ; uniform float uFine;
uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 h3(ivec3 p, int f, uint s) { ivec3 q = ((p % f) + f) % f; return vec3(pcg(uvec3(q) + uvec3(s, s * 7u, s * 13u)) >> 16u) / 65535.0; }
float wo(vec3 u, int f, uint s) { vec3 p = u * float(f); ivec3 i = ivec3(floor(p)); vec3 t = fract(p); float m = 9.0; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec3 c = ivec3(x, y, z); vec3 r = vec3(c) + h3(i + c, f, s) - t; m = min(m, dot(r, r)); } return 1.0 - min(sqrt(m), 1.0); }
float gr(vec3 u, int f, uint s) { vec3 p = u * float(f); ivec3 i = ivec3(floor(p)); vec3 t = fract(p), w = t * t * t * (t * (t * 6.0 - 15.0) + 10.0); float r = 0.0;
  for (int k = 0; k < 8; k++) { ivec3 c = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 g = normalize(h3(i + c, f, s) * 2.0 - 1.0 + 1e-4), v = mix(1.0 - w, w, vec3(c)); r += dot(g, t - vec3(c)) * v.x * v.y * v.z; } return r; }
void main() {
  vec3 u = vec3(vUV, uZ); float p = 0.0, a = 0.5; int f = 3; for (int k = 0; k < 4; k++) { p += a * gr(u, f, 5u + uint(k)) * (k > 2 ? uFine : 1.0); f *= 2; a *= 0.5; } p = clamp(p * 1.25 + 0.5, 0.0, 1.0);
  float w = wo(u, 4, 21u) * 0.6 + wo(u, 8, 22u) * 0.27 + (uFine > 0.0 ? wo(u, 16, 23u) : 0.5) * 0.13, r = (p - (w - 1.0)) / (2.0 - w);
  float g = wo(u, 5, 41u) * 0.56 + wo(u, 10, 42u) * 0.29 + (uFine > 0.0 ? wo(u, 20, 43u) : 0.5) * 0.15; oCol = vec4(clamp((r - 0.42) / 0.5, 0.0, 1.0), clamp((g - 0.2) / 0.68, 0.0, 1.0), w, p);
}`;
// the clouds, marched into the dome. uW: how much of the sky, thickness, storm, cirrus; the plan of the clouds is a flat map, their bodies come from the 3D noise
const FS_MAY = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 vUV; out vec4 oCol;
uniform sampler2D uNoi; uniform sampler3D uN3; uniform vec3 uLd; uniform vec3 uLc; uniform vec3 uAt; uniform vec3 uAb; uniform vec3 uHor; uniform vec3 uHoB; uniform vec4 uW; uniform vec3 uOff; uniform int uN; uniform int uNl; uniform float uPx; uniform float uHz; uniform float uM;
${DOME_GLSL}
float plan(vec2 w, float l) {   // 0 clear … 1 the middle of a cloud
  float n = textureLod(uNoi, w * 0.083, l).r, big = textureLod(uNoi, w * 0.0171 + 0.37, 0.0).a;
  return smoothstep(0.0, 0.42, n * 0.8 + (big - 0.5) * 0.75 * (1.0 - uW.z) + 0.2 - (1.0 - uW.x));
}
float body(vec3 p, float h, float c, float l) {
  float top = mix(0.3, 1.0, c * c), pr = smoothstep(0.0, 0.09, h) * smoothstep(top, top * 0.45, h);
  return textureLod(uN3, p * 0.43, l).r + c * pr * 1.06 - 1.0 + 0.16 * uW.z;
}
float ph(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }
void main() {
  vec2 q = (vUV * 2.0 - 1.0) * DK; float rr = dot(q, q); vec3 d = vec3(2.0 * q.x, 1.0 - rr, 2.0 * q.y) / (1.0 + rr);
  if (d.y < -0.03) { oCol = vec4(0.0); return; }
  float y = max(d.y, 0.0), t0 = layT(y, DH), t1 = layT(y, DH + uW.y), foot = t0 / (y + 0.18) * uPx, l0 = max(0.0, log2(foot * 0.43 * uM)), l1 = max(0.0, log2(foot * 1.9 * uM)), l2 = max(0.0, log2(foot * 0.083 * 512.0));
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), cs = dot(d, uLd);
  float p0 = 0.72 + 0.17 * min(ph(cs, 0.72), 9.0), p1 = 0.8 + 0.12 * min(ph(cs, 0.4), 4.0);
  vec2 hd = normalize(d.xz + 1e-5), sh = normalize(uLd.xz + 1e-5); float side = dot(hd, sh) * 0.5 + 0.5; vec3 hor = mix(uHoB, uHor, side * side);
  float soft = smoothstep(0.72, 1.05, uW.x); l0 += soft * 1.5;
  // long steps through clear air; at the first touch of a cloud one step back, then short ones
  vec3 col = vec3(0.0); float T = 1.0, ta = 0.0, L = t1 - t0, big = L / (float(uN) * 0.42), fin = big * 0.3, t = t0 + big * j * 0.5; int idle = 99;
  for (int i = 0; i < uN; i++) {
    if (t > t1) break; float h = (t - t0) / L;
    // The tops travel downwind of the base. Keep the displacement bounded so
    // that a long drive doesn't stretch the clouds into parallel lines.
    vec2 xz = d.xz * t + uOff.xy - vec2(0.22, 0.095) * h * h * (1.0 + uW.z);
    vec3 w = vec3(xz.x, h * uW.y, xz.y), p = w + vec3(0.0, uOff.z, 0.0); float c = plan(w.xz, l2), b = c > 0.0 ? body(p, h, c, l0) : -1.0;
    if (b <= 0.0) { idle++; t += idle > 5 ? big : fin; continue; }
    if (idle > 5) { idle = 0; t = max(t0, t - big + fin * (0.4 + j)); continue; } idle = 0;
    vec4 wq = textureLod(uN3, p * 0.71 + 0.3, l0); vec4 fq = textureLod(uN3, p * 1.7 + (wq.rab - 0.5) * 0.5 + vec3(uOff.z * 3.0, 0.0, 0.0), l1); float e = fq.g, ed = mix(1.0 - fq.a, 1.0 - e, smoothstep(0.06, 0.3, h)), den = clamp((b - ed * (0.29 - 0.12 * uW.z) * (1.0 - 0.6 * soft)) * 4.2, 0.0, 1.0); if (den < 0.004) { t += fin; continue; }
    float od = 0.0, s0 = 0.0; for (int k = 0; k < uNl; k++) { float s = 0.045 * pow(2.0, float(k)); vec3 v = p + uLd * (s0 + s) * 0.5; float lh = h + uLd.y * (s0 + s) * 0.5 / uW.y; if (lh > 1.0) break; float cc = k > 1 ? plan(v.xz, l2 + 1.0) : c; if (cc > 0.0) od += clamp((body(v, lh, cc, l0 + float(k) * 0.5) - 0.07) * 4.2, 0.0, 1.0) * (s - s0); s0 = s; }
    float x = od * 25.0, li = exp(-x) * p0 + 0.5 * exp(-x * 0.28) * p1 + 0.36 * exp(-x * 0.055); li *= 1.0 - 0.35 * exp(-den * 5.0) * (1.0 - max(cs, 0.0));
    // Separate the cool, shaded underside from sunlight diffusing through
    // the higher billows. Rain clouds absorb more near their thick bases.
    float rim = (1.0 - den) * max(cs, 0.0) * exp(-x * 0.47);
    vec3 bounce = mix(uAb, uAt, smoothstep(0.03, 0.92, h)) * (0.74 + 0.43 * e * e);
    vec3 S = uLc * (li * 0.84 + rim * 0.36) + bounce * (1.0 - uW.z * (1.0 - h) * 0.17);
    float a = 1.0 - exp(-den * 24.0 * fin);
    col += T * a * S; ta += T * a * t; T *= 1.0 - a; if (T < 0.012) { T = 0.0; break; } t += fin;
  }
  float A = 1.0 - T; if (A > 0.001) { float hz = 1.0 - exp(-pow(ta / A / uHz, 2.7)); col = mix(col, hor * A * 0.99, hz * 0.94); }
  if (uW.w > 0.01 && T > 0.0) {   // cirrus, high above: thin and combed by the wind
    vec2 p = d.xz * layT(y, 3.2) + uOff.xy * 0.7; p = vec2(p.x * 0.83 - p.y * 0.55, p.x * 0.55 + p.y * 0.83); float l = max(0.0, log2(layT(y, 3.2) / (y + 0.18) * uPx * 26.0)), n = textureLod(uNoi, p * vec2(0.017, 0.05), l).b, n2 = textureLod(uNoi, p * vec2(0.045, 0.16) + 0.21, l + 1.0).b, m = textureLod(uNoi, p * 0.013 + 0.5, 0.0).a;
    float a = smoothstep(0.4, 0.85, n * 0.72 + n2 * 0.3) * smoothstep(0.38, 0.75, m) * uW.w * 0.6 * smoothstep(0.02, 0.25, y); col += T * a * (uLc * 0.66 * p1 + uAt * 0.75); T *= 1.0 - a;
  }
  float f = smoothstep(-0.015, 0.05, d.y); float al = 1.0 - T; oCol = vec4(sqrt(clamp(col / max(al, 0.002), 0.0, 2.0) * 0.5) * al * f, al * f);
}`;
// the sky itself
const FS_TROI = `#version 300 es
precision highp float;
in vec2 vQ; out vec4 oCol;
uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUpV; uniform vec2 uTan; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGlow; uniform float uStars; uniform float uCloud;
uniform vec3 uSunD; uniform vec3 uSunC; uniform float uNight; uniform float uBow; uniform sampler2D uD0; uniform sampler2D uD1; uniform sampler2D uNoi; uniform float uMix; uniform vec4 uDo; uniform vec2 uOff; uniform float uPix;
uniform vec4 uDisc; uniform float uDusk; uniform vec4 uEcM; uniform float uCor; uniform vec4 uHalo; uniform vec3 uHaC; uniform vec3 uHoB; uniform float uIri; uniform mat3 uGal; uniform vec4 uFl; uniform float uZm; uniform float uEdge; uniform float uSoft;
uniform vec3 uCityAir;
uniform vec2 uRainBank;
uniform vec2 uBenAir;
${DOME_GLSL}
// (a small picture of the sky is read four times, that smooths its grain)
vec4 dm(sampler2D s, vec2 u) { if (uSoft <= 0.0) return texture(s, u); vec2 e = vec2(uSoft, uSoft * 0.4), f = vec2(-e.y, e.x); return (texture(s, u + e) + texture(s, u - e) + texture(s, u + f) + texture(s, u - f)) * 0.25; }
void main() {
  vec3 d = normalize(uFwd + uRight * vQ.x * uTan.x + uUpV * vQ.y * uTan.y); float y = d.y, yy = max(y, 0.0);
  float side = dot(normalize(d.xz + 1e-5), normalize(uSunD.xz + 1e-5)) * 0.5 + 0.5; side *= side; vec3 c = mix(mix(uHoB, uHor, side), uZen, 1.0 - exp(-yy * 3.3)); c *= 1.0 - 0.2 * smoothstep(0.3, 1.0, y);
  c += uGlow * pow(1.0 - clamp(abs(y), 0.0, 1.0), 6.0) * 0.6;
  float clr = 1.0 - uCloud * 0.86, sd = dot(d, uSunD), up = smoothstep(-0.16, 0.03, uSunD.y) * (1.0 - uZm);
  // Blue scattered light is brightest at right angles to the sun. A long
  // path through the lower atmosphere bleaches it towards the horizon.
  float air = up * clr * (1.0 - uCor) * (1.0 - uDusk * 0.68);
  float path = 1.0 / max(0.08, yy + 0.075);
  vec3 trans = exp(-vec3(0.022, 0.053, 0.105) * path);
  vec3 blue = (1.0 - trans) * vec3(0.54, 0.72, 1.0) * (1.0 - sd * sd);
  c += air * (blue * 0.48 - vec3(0.085, 0.069, 0.014) * smoothstep(0.08, 0.55, yy)) * smoothstep(0.0, 0.16, yy);
  // dusk and dawn: the fire on the sun's side, the pink belt over the blue shadow of the earth on the other
  if (uDusk > 0.0) {
    float s = side;
    c += (vec3(0.95, 0.30, 0.05) * exp(-yy * 7.5) * s * s + vec3(0.55, 0.23, 0.2) * exp(-yy * 3.2) * s * 0.5 + vec3(0.2, 0.07, 0.15) * (1.0 - s) * exp(-pow((y - 0.16) * 8.0, 2.0))) * uDusk * clr;
  }
  // the light in the air around the sun, then its disc: hard edged, a little darker at the rim
  float day = up * (1.0 - uCor); vec3 mist = uSunC * (0.1 * pow(max(sd, 0.0), 7.0) + 0.2 * pow(max(sd, 0.0), 48.0) + 0.5 * pow(max(sd, 0.0), 420.0) + 0.9 * pow(max(sd, 0.0), 2600.0)) * day * clr; c += mist;
  float a1 = sd > 0.0 ? length(cross(d, uSunD)) : 9.0, R = uDisc.w, D = smoothstep(R + uPix, R - uPix, a1), sunK = D * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - a1 * a1 / (R * R))));
  if (uEcM.w > 0.0) {   // the moon slides over it
    float am = length(cross(d, uEcM.xyz)), rm = R * 1.035, M = sd > 0.0 ? smoothstep(rm + uPix, rm - uPix, am) : 0.0; sunK *= (1.0 - M) * (1.0 + uCor * 5.0); if (uCor > 0.0) c = mix(c, vec3(0.004, 0.005, 0.01), M * uCor);
    if (uCor > 0.01 && sd > 0.0) {   // the corona: long rays, a pearly ring, a few pink flames at the edge
      vec3 rx = normalize(cross(vec3(0.0, 1.0, 0.0), uSunD)), ry = cross(uSunD, rx); vec2 q = vec2(dot(d, rx), dot(d, ry)) / rm; float r = length(q), an = atan(q.y, q.x) / 6.2831853;
      float n = textureLod(uNoi, vec2(an * 2.0, r * 0.012), 1.0).a * 0.6 + textureLod(uNoi, vec2(an * 5.0 + 0.3, r * 0.03), 0.0).a * 0.4, k = max(r, 1.0);
      float st = pow(k, -2.6 + 1.5 * n) * (0.35 + 1.1 * n * n) * exp(-(k - 1.0) * 0.55) + exp(-(k - 1.0) * 9.0) * 1.3; c += vec3(0.86, 0.93, 1.0) * st * (1.0 - M) * uCor * 0.95;
      c += vec3(1.0, 0.22, 0.32) * smoothstep(0.62, 0.8, textureLod(uNoi, vec2(an * 7.0, 0.61), 0.0).a) * exp(-(k - 1.0) * 24.0) * (1.0 - M) * uCor * 1.6;
    }
  }
  c += uDisc.rgb * sunK * up;
  // a ring of ice crystals round the sun or the moon, its two mock suns, the arc on top
  if (uHalo.w > 0.01) {
    float hd = dot(d, uHalo.xyz), an = acos(clamp(hd, -1.0, 1.0)), e = an - 0.384; vec3 ir = vec3(smoothstep(-0.012, 0.0, e) * exp(-max(e, 0.0) * 30.0), smoothstep(-0.006, 0.008, e) * exp(-max(e - 0.008, 0.0) * 26.0), smoothstep(0.0, 0.016, e) * exp(-max(e - 0.016, 0.0) * 22.0));
    vec3 hc = ir * 0.34 - vec3(0.05) * smoothstep(0.0, -0.06, e) * step(0.05, an) * dot(uHaC, vec3(0.33));
    float az = atan(d.z, d.x) - atan(uHalo.z, uHalo.x); az = abs(mod(az + 3.1415927, 6.2831853) - 3.1415927); float dy = asin(clamp(d.y, -1.0, 1.0)) - asin(clamp(uHalo.y, -1.0, 1.0)), w = 0.4 / max(0.35, sqrt(1.0 - uHalo.y * uHalo.y)), x = az - w, v = exp(-dy * dy * 1900.0);
    hc += vec3(exp(-pow((x + 0.012) * 55.0, 2.0)), exp(-pow(x * 52.0, 2.0)), exp(-pow((x - 0.014) * 48.0, 2.0))) * v * 1.5 + vec3(0.5) * v * smoothstep(0.0, 0.02, x) * exp(-max(x, 0.0) * 9.0);
    hc += ir * 0.5 * smoothstep(0.9, 1.0, normalize(vec3(d.xz - uHalo.xz * hd, dy)).z) * step(0.0, dy);
    c += max(hc, -c * 0.4) * uHaC * uHalo.w * smoothstep(-0.02, 0.06, y);
  }
  // the Milky Way: a band of haze with dark rifts, brightest toward Sagittarius
  if (uStars > 0.01 && y > -0.02) {
    vec3 g = uGal * d; float l = atan(g.y, g.x) / 6.2831853, b = g.z; float n = textureLod(uNoi, vec2(l * 3.0, b * 0.75), 0.6).a, n2 = textureLod(uNoi, vec2(l * 9.0, b * 2.6 + 0.4), 0.0).a, co = exp(-l * l * 52.0), sp = b + (n - 0.5) * 0.12;
    float bd = exp(-sp * sp * 34.0) * (0.42 + 1.25 * co) + exp(-(b * b * 22.0 + l * l * 95.0)) * 0.55, rf = smoothstep(0.1, 0.0, abs(b + 0.02 + (n2 - 0.5) * 0.1)) * smoothstep(0.42, 0.66, n) * smoothstep(0.42, 0.1, abs(l));
    float mw = bd * (0.3 + 1.0 * n * n2 * 2.0) * (1.0 - 0.8 * rf); c += mix(vec3(0.5, 0.6, 0.95), vec3(1.0, 0.8, 0.62), co * 0.75) * mw * uStars * 0.5 * smoothstep(0.0, 0.3, y);
  }
  // clouds: the two pictures of the dome, moved along with the wind since they were drawn
  float A = 0.0;
  if (y > -0.03) {
    vec3 p = d * layT(yy, DH + 0.25); vec3 q0 = normalize(vec3(p.x + uDo.x, p.y, p.z + uDo.y)), q1 = normalize(vec3(p.x + uDo.z, p.y, p.z + uDo.w));
    vec4 m = mix(domeC(dm(uD0, domeUV(q0))), domeC(dm(uD1, domeUV(q1))), uMix); A = m.a;
    float lod = max(0.0, log2(length(p) / (yy + 0.18) * uPix * 340.0)), n = textureLod(uNoi, (p.xz + uOff) * 0.66, lod).g, n3 = textureLod(uNoi, (p.xz + uOff) * 1.9 + 0.3, lod + 1.5).g, e = (n * 0.55 + n3 * 0.45 - 0.42) * smoothstep(0.02, 0.2, y);
    float a2 = clamp(A + e * uEdge * A * (1.0 - A) * 4.0, 0.0, 1.0); m.rgb *= a2 / max(A, 0.002); A = a2;
    // Feather distant cloud bases into the same haze as the skyline.
    float fade = mix(0.50,1.0,smoothstep(-0.03,0.22,y));
    m.rgb *= fade * (1.0 + 0.22*day*e*A); A *= fade;
    // A warm fringe on the thin edges of clouds crossing the sun.
    float back = max(sd, 0.0);
    m.rgb += uSunC * day * clr * A * (1.0 - A) * (1.22 * pow(back, 22.0) + 3.1 * pow(back, 185.0));
    if (uIri > 0.0) { float t = A * 1.7 + a1 * 5.0 + n * 0.5; m.rgb += (0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67)))) * smoothstep(0.62, 0.12, a1) * step(0.0, sd) * smoothstep(0.03, 0.3, A) * smoothstep(1.02, 0.45, A) * uIri * 0.55; }
    if (uFl.w > 0.0) { float fa = max(dot(d, uFl.xyz), 0.0), nn = textureLod(uNoi, (p.xz + uOff) * 0.31, 0.0).a; m.rgb += vec3(0.62, 0.68, 1.0) * uFl.w * A * (0.05 + 0.24 * pow(fa, 5.0) + 0.85 * pow(fa, 70.0)) * (0.2 + 1.7 * nn * nn) * (0.3 + n * 1.15); }
    c = c * (1.0 - A) + m.rgb;
    c += uDisc.rgb * D * up * 0.1 * A * (1.0 - A) * clr;   // the disc seen through a thin veil
  }
  // Dưới chân mây, phía sắp có mưa sẫm màu trước khi mưa tới chỗ người chơi.
  float bankK = max(0.0, dot(d.xz, uRainBank)) * (1.0-smoothstep(0.08,0.65,y)) * smoothstep(-0.02,0.08,y);
  c = mix(c, uHor * vec3(0.43,0.52,0.67), bankK * (0.34+0.34*A));
  if (uBenAir.x>0.0) {
    // Leave the zenith blue and catch the setting sun along the cloud base.
    float band=exp(-abs(y-0.11)*6.4), bank=smoothstep(0.02,0.74,A);
    c+=uBenAir.x*band*(0.45+0.55*bank)*
       mix(vec3(0.075,0.034,0.093),vec3(0.43,0.161,0.038),side);
    c*=1.0-uBenAir.x*vec3(0.085,0.057,0.015)*smoothstep(0.12,0.67,yy);
  }
  c+=vec3(0.105,0.059,0.043)*uBenAir.y*A*exp(-abs(y-0.10)*4.5);
  // Street light reflected off a low cloud base. Out of town the glow is
  // localised above the city instead of following the player's gaze.
  if (uCityAir.z > 0.001) {
    float downtown = dot(d.xz, uCityAir.xy);
    float glow = (1.0 + downtown * 0.88) * uCityAir.z * exp(-abs(y - 0.055) * (7.5 - A * 3.0));
    c += vec3(0.119, 0.066, 0.047) * glow * (0.67 + A * 0.85);
  }
  if (uBow > 0.01) {   // a rainbow opposite the sun, its second bow faint outside it
    vec3 bd = normalize(vec3(-uSunD.x, -0.3 * length(uSunD.xz) - 0.02, -uSunD.z)); float an = acos(clamp(dot(d, bd), -1.0, 1.0)), u2 = smoothstep(-0.02, 0.12, y);
    for (int k = 0; k < 2; k++) { float t = k == 0 ? (an - 0.66) / 0.075 : 1.0 - (an - 0.86) / 0.1; if (t > 0.0 && t < 1.0) { vec3 rb = vec3(smoothstep(0.42, 0.75, t) + 0.45 * (1.0 - smoothstep(0.0, 0.22, t)), smoothstep(0.18, 0.42, t) * (1.0 - smoothstep(0.66, 0.95, t)), 1.0 - smoothstep(0.32, 0.6, t)); c = mix(c, rb, smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.8, 1.0, t)) * uBow * u2 * (k == 0 ? 0.55 : 0.07)); } }
    c += vec3(0.05) * uBow * u2 * (1.0 - smoothstep(0.55, 0.67, an));
  }
  oCol = vec4(c, 1.0);
}`;
// stars: points, the bright ones in their true places
const VS_SAO = `#version 300 es
precision highp float;
layout(location=0) in vec3 aD; layout(location=1) in vec4 aC;
uniform mat4 uVP; uniform vec3 uCam; uniform mat3 uRot; uniform vec4 uK; uniform vec4 uMo; uniform sampler2D uD0; out vec3 vC; flat out float vB;
${DOME_GLSL}
void main() {
  vec3 d = uRot * aD; float m = aC.a * 255.0 / 32.0, y = d.y; gl_PointSize = 1.0; vC = vec3(0.0); vB = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (y < 0.005 || dot(d, uMo.xyz) > uMo.w) return;
  float ext = smoothstep(0.0, 0.22, y), I = pow(2.3, 3.9 - m) * uK.y * ext * (1.0 - texture(uD0, domeUV(d)).a); if (I < 0.03) return;
  float tw = 1.0 + (0.34 - 0.24 * ext) * sin(uK.z * (5.0 + fract(aD.x * 91.7) * 7.0) + aD.y * 700.0) + 0.1 * sin(uK.z * 13.0 + aD.z * 900.0);
  vec4 p = uVP * vec4(uCam + d * 500.0, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w);
  float s = clamp(1.9 + sqrt(I) * 0.95, 1.9, 8.5); vB = smoothstep(4.4, 7.0, s); gl_PointSize = s * uK.x * (1.0 + vB * 1.3); vC = aC.rgb * min(0.5 + I * 0.5, 2.6) * min(1.0, I * 2.4) * tw;
}`;
const FS_SAO = `#version 300 es
precision highp float;
in vec3 vC; flat in float vB; out vec4 oCol;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q), f = exp(-r * (4.2 + vB * 12.0)) * smoothstep(1.0, 0.6, r); if (vB > 0.0) f += vB * (exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.5) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.5)) * 0.4 * smoothstep(1.0, 0.3, r) + vB * exp(-r * 5.0) * 0.12; oCol = vec4(vC * f, 0.0); }`;
// the moon: a lit ball with its real dark seas and craters; its shape comes from where the sun stands
const VS_TRANG = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec3 uCam; uniform vec3 uM; uniform vec3 uX; uniform vec3 uY; uniform float uR; out vec2 vQ; out vec3 vD;
void main() { vec2 q = aQ * 12.0; vQ = q; vD = uM + (uX * q.x + uY * q.y) * uR; vec4 p = uVP * vec4(uCam + vD * 500.0, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`;
const FS_TRANG = `#version 300 es
precision highp float;
in vec2 vQ; in vec3 vD; out vec4 oCol; uniform sampler2D uMap; uniform sampler2D uD0; uniform vec3 uL; uniform vec3 uC; uniform vec4 uLe; uniform float uPr; uniform float uG;
${DOME_GLSL}
void main() {
  float r = length(vQ); if (r > 12.0) discard; vec3 d = normalize(vD); float veil = 1.0 - texture(uD0, domeUV(d)).a; vec3 c = vec3(0.0);
  float D = smoothstep(1.0 + uPr, 1.0 - uPr, r);
  if (D > 0.0) {
    vec2 q = vQ / max(1.0, r); vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q)))); vec2 uv = q * 0.495 + 0.5; vec2 t = texture(uMap, uv).rg; vec2 g = vec2(texture(uMap, uv + vec2(0.004, 0.0)).g, texture(uMap, uv + vec2(0.0, 0.004)).g) - t.g;
    vec3 b = normalize(n - vec3(g * 3.2, 0.0)); float ln = dot(n, uL), lb = dot(b, uL), lit = smoothstep(-0.03, 0.1, ln) * pow(clamp(mix(lb, 1.0, 0.25 + 0.5 * clamp(uL.z, 0.0, 1.0)), 0.0, 1.0), 0.55) * (0.86 + 0.14 * n.z);
    vec3 al = mix(vec3(0.50, 0.505, 0.53), vec3(1.0, 0.98, 0.93), t.r); c = al * (t.r * 0.78 + 0.22) * uC * lit + al * vec3(0.012, 0.015, 0.022) * smoothstep(0.3, 1.0, uLe.w) * (1.0 - lit);
    if (uLe.z > 0.0) { float e = length(vQ - uLe.xy), um = smoothstep(2.72, 2.56, e), pe = smoothstep(4.6, 2.6, e) * 0.5; vec3 cu = mix(vec3(0.62, 0.13, 0.05), vec3(1.0, 0.4, 0.18), smoothstep(0.4, 2.6, e)) * 1.25 + vec3(0.06, 0.16, 0.24) * smoothstep(0.35, 0.0, abs(e - 2.62)); c = mix(c * (1.0 - pe), al * (t.r * 0.8 + 0.2) * cu * 0.62, um); }
  }
  float gl = max(r - 1.0, 0.0); vec3 hc = uC * uG * (exp(-gl * 1.7) * 0.17 + exp(-gl * 0.5) * 0.05) * smoothstep(12.0, 6.0, r);
  oCol = vec4((c * D + hc * (1.0 - D * 0.8)) * (0.05 + 0.95 * veil), 0.0);
}`;
// ribbons on the sky: meteors (0), the glow they leave (1), lightning (2), planets and other dots (3), the comet (4)
const VS_VET = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec4 aC; uniform mat4 uVP; uniform vec3 uCam; out vec3 vT; out vec4 vC; out vec3 vD;
void main() { vT = aT; vC = aC; vD = aP; vec4 p = uVP * vec4(uCam + aP * 500.0, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`;
const FS_VET = `#version 300 es
precision highp float;
in vec3 vT; in vec4 vC; in vec3 vD; out vec4 oCol; uniform sampler2D uD0; uniform sampler2D uNoi; uniform float uTime;
${DOME_GLSL}
void main() {
  float u = vT.x, v = vT.y, k = vT.z, f = 0.0; vec3 d = normalize(vD), c = vC.rgb; float veil = 1.0 - texture(uD0, domeUV(d)).a, up = smoothstep(-0.01, 0.05, d.y);
  if (k < 0.5) { f = exp(-u * u * 9.0) * pow(v, 1.7) + exp(-u * u * 2.2) * pow(v, 5.0) * 0.22; c = mix(c, vec3(1.0), pow(v, 6.0) * exp(-u * u * 20.0)); }
  else if (k < 1.5) f = exp(-u * u * 5.0) * smoothstep(0.0, 0.3, v) * smoothstep(1.0, 0.55, v);
  else if (k < 2.5) { f = exp(-u * u * 260.0) * 1.9 + exp(-u * u * 7.0) * 0.16 * smoothstep(1.0, 0.7, abs(u)); veil = 1.0; }
  else if (k < 3.5) { float r = u * u + v * v; f = exp(-r * 26.0) * 1.6 + (exp(-abs(u) * 30.0) * exp(-abs(v) * 5.0) + exp(-abs(v) * 30.0) * exp(-abs(u) * 5.0)) * 0.3 * smoothstep(1.0, 0.2, r) + exp(-r * 6.0) * 0.14 * smoothstep(1.0, 0.5, r); }
  else {   // comet: v from just before the head (0) to the end of the tail (1 = 1.05 rad), u across (1 = 0.3 rad)
    float w = (v - 0.03) / 0.97, wp = max(w, 0.0), fan = 0.035 + wp, n = textureLod(uNoi, vec2(u * 0.16 / fan + 0.2, wp * 0.21 - uTime * 0.0016), 0.0).a, n2 = textureLod(uNoi, vec2((u - wp * wp * 0.5) * 0.9 / fan, wp * 0.03 + 0.4), 0.0).a;
    float dust = exp(-pow((u - wp * wp * 0.62) / (0.014 + wp * 0.44), 2.0)) * exp(-wp * 2.5) * smoothstep(-0.004, 0.03, w) * 1.5 / (1.0 + wp * 3.4) * (0.5 + 0.95 * n2) * (0.7 + 0.55 * n);
    float ion = exp(-pow((u + wp * 0.13) / (0.008 + wp * 0.06), 2.0)) * exp(-wp * 1.5) * smoothstep(-0.004, 0.03, w) * (0.3 + 1.3 * n * n2 * 1.6);
    vec2 h = vec2(u * 0.3, w * 1.02); float r = dot(h, h), co = exp(-r * 26000.0) * 3.4 + exp(-r * 3200.0) * 0.75 + exp(-r * 420.0) * 0.24, ed = smoothstep(1.0, 0.7, abs(u)) * smoothstep(1.0, 0.72, v) * smoothstep(0.0, 0.026, v);
    oCol = vec4((vec3(1.0, 0.88, 0.7) * dust * 0.85 + vec3(0.34, 0.6, 1.0) * ion * 0.85 + vec3(0.72, 1.0, 0.9) * co) * vC.a * veil * up * ed, 0.0); return;
  }
  oCol = vec4(c * f * vC.a * veil * up, 0.0);
}`;
// aurora: curtains of light standing on wavy lines, green below, purple and red above
const FS_AUR = `#version 300 es
precision highp float;
in vec2 vQ; out vec4 oCol; uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUpV; uniform vec2 uTan; uniform sampler2D uNoi; uniform sampler2D uD0; uniform float uTime; uniform float uK; uniform int uN;
${DOME_GLSL}
void main() {
  vec3 d = normalize(uFwd + uRight * vQ.x * uTan.x + uUpV * vQ.y * uTan.y); if (d.y < 0.01) { oCol = vec4(0.0); return; }
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), T = uTime; vec3 c = vec3(0.0), a = vec3(0.0); float st = 1.0 / float(uN);
  for (int i = 0; i < uN; i++) {   // up through the curtains, from their lower edge (h = 0) to where they fade; a = a running mean, so few steps leave no dots
    float g = (float(i) + j * 0.7) * st, h = g * g; vec2 p = d.xz * layT(d.y, 1.35 + h * 2.3), q = p * 0.021;
    float w = textureLod(uNoi, q * 0.5 + vec2(T * 0.0011, T * 0.0007), 1.5).a, w2 = textureLod(uNoi, q * 1.5 - vec2(T * 0.0015, 0.0), 1.5).a, s = p.y * 0.25 + w * 2.3 + w2 * 0.5 + 0.35, k = floor(s), l = abs(fract(s) - 0.5) * 2.0;
    float ray = textureLod(uNoi, vec2(p.x * 0.07 + w * 0.8 + T * 0.003, k * 0.37 + 0.1), 0.5).a, ray2 = textureLod(uNoi, vec2(p.x * 0.24 - T * 0.005, k * 0.21), 0.5).a, cu = pow(l, mix(13.0, 5.5, g)), I = cu * (0.12 + 1.9 * ray * ray + 0.6 * ray2 * ray2) * smoothstep(0.0, 0.012, h) * exp(-h * (6.2 - 4.4 * ray));
    vec3 cl = mix(mix(vec3(0.06, 1.0, 0.36), vec3(0.12, 0.85, 0.62), smoothstep(0.03, 0.16, h)), mix(vec3(0.42, 0.24, 1.0), vec3(1.0, 0.16, 0.46), smoothstep(0.4, 0.95, h)), smoothstep(0.12, 0.5, h));
    a = mix(a, cl * I, 0.55); c += a * (0.25 + g * 1.5);
  }
  vec2 sg = 1.0 - 2.0 * step(0.5, fract(gl_FragCoord.xy * 0.5)); c += 0.5 * sg.x * dFdx(c); c += 0.5 * sg.y * dFdy(c);   // the mean of four neighbours
  float hz = smoothstep(0.015, 0.13, d.y) * (0.45 + 0.55 * smoothstep(0.97, 0.5, d.y)); oCol = vec4(c * st * 9.5 * uK * hz * (0.8 + 0.2 * sin(T * 0.21)) * (1.0 - texture(uD0, domeUV(d)).a), 0.0);
}`;
let P_TROI, P_NOI, P_NOI3, P_MAY, P_SAO, P_TRANG, P_VET, P_AUR;

/* ---------- making it ---------- */
// real stars: hour of right ascension, declination, magnitude, colour (0 blue … 4 red)
const TV_SAO = '5.92,7.4,.5,4;5.24,-8.2,.13,0;5.42,6.35,1.64,0;5.8,-9.67,2.06,0;5.68,-1.94,1.77,0;5.6,-1.2,1.69,0;5.53,-.3,2.23,0;5.59,-5.91,2.77,0;5.588,-5.39,3,4;5.585,9.93,3.5,0;11.06,61.75,1.79,3;11.03,56.38,2.37,1;11.9,53.69,2.44,1;12.26,57.03,3.31,1;12.9,55.96,1.77,1;13.4,54.93,2.23,1;13.79,49.31,1.86,0;2.5,89.26,1.98,2;14.85,74.16,2.08,3;15.35,71.83,3.05,1;.675,56.54,2.23,3;.153,59.15,2.27,2;.945,60.72,2.47,0;1.43,60.24,2.68,1;1.907,63.67,3.38,0;16.49,-26.43,1,4;16.005,-22.62,2.32,0;16.09,-19.8,2.6,0;15.98,-26.1,2.9,0;16.35,-25.6,2.9,0;16.6,-28.2,2.8,0;16.84,-34.3,2.29,3;16.87,-38.05,3,0;16.91,-42.36,3.6,3;17.2,-43.24,3.3,2;17.62,-43,1.87,2;17.79,-40.13,3,2;17.71,-39.03,2.4,0;17.56,-37.1,1.63,0;17.51,-37.3,2.7,0;18.4,-34.38,1.85,0;18.92,-26.3,2.05,0;19.04,-29.88,2.6,1;18.35,-29.83,2.7,3;18.47,-25.42,2.8,3;18.76,-26.99,3.17,0;19.12,-27.67,3.3,3;18.1,-30.42,2.98,3;12.44,-63.1,.77,0;12.795,-59.69,1.25,0;12.52,-57.11,1.63,4;12.25,-58.75,2.8,0;14.66,-60.83,-.27,2;14.06,-60.37,.61,0;6.75,-16.72,-1.46,1;6.98,-28.97,1.5,0;7.14,-26.39,1.83,2;6.38,-17.96,1.98,0;7.4,-29.3,2.45,0;6.4,-52.7,-.74,2;7.655,5.22,.34,2;7.45,8.29,2.89,0;7.755,28.03,1.14,3;7.577,31.89,1.58,1;6.63,16.4,1.93,1;4.6,16.51,.85,4;5.44,28.61,1.65,0;3.79,24.1,2.87,0;3.77,24.05,3.7,0;3.82,24.05,3.6,0;3.75,24.1,3.7,0;3.763,24.37,3.87,0;3.756,24.47,4.2,0;4.33,15.6,3.6,3;4.38,17.5,3.7,3;4.48,19.2,3.5,3;4.476,15.87,3.4,1;5.28,46,.08,2;5.99,44.95,1.9,1;3.405,49.86,1.79,2;3.136,40.96,2.12,0;.14,29.09,2.06,0;1.16,35.62,2.05,4;2.065,42.33,2.1,3;23.06,28.08,2.42,4;23.08,15.2,2.48,0;.22,15.18,2.83,0;21.74,9.87,2.39,3;20.69,45.28,1.25,1;20.37,40.26,2.23,2;20.77,33.97,2.48,3;19.75,45.13,2.87,0;19.51,27.96,3.08,3;18.615,38.78,.03,1;18.83,33.36,3.5,0;18.98,32.69,3.25,0;19.846,8.87,.77,1;19.77,10.61,2.72,3;19.92,6.41,3.7,2;14.26,19.18,-.05,3;14.75,27.07,2.4,3;13.42,-11.16,.97,0;10.14,11.97,1.35,0;11.82,14.57,2.13,1;10.33,19.84,2.1,3;11.235,20.52,2.56,1;10.12,16.76,3.5,1;9.76,23.77,2.98,2;22.96,-29.62,1.16,1;1.63,-57.24,.46,0;15.58,26.71,2.23,1;17.58,12.56,2.08,1;12.26,-17.54,2.6,0;12.57,-23.4,2.65,2;12.17,-22.62,3,3;12.5,-16.5,2.95,0;8.375,-59.5,1.86,3;9.22,-69.7,1.67,1;8.16,-47.3,1.8,0;8.745,-54.7,1.96,1;9.13,-43.4,2.2,3;9.46,-8.66,1.98,3;.726,-17.99,2.04,3;2.12,23.46,2,3;16.81,-69.03,1.9,3;20.43,-56.74,1.94,0;22.14,-46.96,1.74,0;22.71,-46.88,2.1,4';
const TV_SC = [[0.68, 0.8, 1], [0.93, 0.96, 1], [1, 0.96, 0.84], [1, 0.8, 0.56], [1, 0.62, 0.42]];
function tvStars() {
  const n = TVQ.high[3], F = [], C = [], put = (x, y, z, m, c, s) => { F.push(x, y, z); const k = TV_SC[c]; C.push(Math.round(255 * k[0]), Math.round(255 * k[1]), Math.round(255 * k[2]), clamp(Math.round((m + (s || 0)) * 32), 0, 255)); };
  for (const q of TV_SAO.split(';')) { const [a, d, m, c] = q.split(',').map(Number), r = a / 12 * Math.PI, e = d / 180 * Math.PI; put(Math.cos(e) * Math.cos(r), Math.cos(e) * Math.sin(r), Math.sin(e), Math.max(0, m + 1.5) * 0.72, c); }
  const R = mulberry32(20481), gp = [-0.8677, -0.1981, 0.456]; TV.nBright = F.length / 3;
  // the rest at random, thicker toward the Milky Way
  for (let i = 0; i < n * 3 && F.length / 3 < n; i++) { const z = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - z * z), x = s * Math.cos(a), y = s * Math.sin(a), b = Math.abs(x * gp[0] + y * gp[1] + z * gp[2]); if (R() > 0.4 + 0.6 * Math.exp(-b * b * 14)) continue; const m = 3.0 + 3.0 * Math.pow(R(), 0.45), c = R(); put(x, y, z, m, c < 0.3 ? 0 : c < 0.62 ? 1 : c < 0.82 ? 2 : c < 0.95 ? 3 : 4); }
  const v = gl.createVertexArray(); gl.bindVertexArray(v); const b1 = gl.createBuffer(), b2 = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(F), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(C), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindVertexArray(null); TV.star = { vao: v, n: F.length / 3 };
}
// the moon's real face (3a4-trangdata.js, NASA): red how bright the ground is, green how high
function tvMoonLoad() {
  const im = new Image(); im.onload = () => {
    const N = 512, c = cnv(N * 2, N), x = c.getContext('2d'); x.drawImage(im, 0, 0, N * 2, N); const d = x.getImageData(0, 0, N * 2, N).data, e = cnv(N, N), y = e.getContext('2d'), o = y.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j * N + i) * 4, p = (j * N * 2 + i) * 4; o.data[q] = d[p]; o.data[q + 1] = d[p + N * 4]; o.data[q + 3] = 255; }
    y.putImageData(o, 0, 0); gl.activeTexture(gl.TEXTURE0); TV.moonT = glTex(e, false, true, true); gl.bindTexture(gl.TEXTURE_2D, R3.white);
  }; im.src = TRANG_DATA;
}
// the 3D noise the clouds are cut from, M points a side (finer on a computer)
function tvNoi3(M) {
  TV.M = M; gl.activeTexture(gl.TEXTURE14); if (TV.n3) gl.deleteTexture(TV.n3); TV.n3 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, TV.n3); gl.texStorage3D(gl.TEXTURE_3D, M > 64 ? 8 : 7, gl.RGBA8, M, M, M); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.viewport(0, 0, M, M); gl.useProgram(P_NOI3.p); gl.uniform1f(P_NOI3.u.uFine, M > 64 ? 1 : 0); for (let z = 0; z < M; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, TV.n3, 0, z); gl.uniform1f(P_NOI3.u.uZ, (z + 0.5) / M); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(gl.TEXTURE_3D);
}
function tvInit() {
  try {
    P_NOI = glProgram(VS_POST, FS_NOI); P_NOI3 = glProgram(VS_POST, FS_NOI3); P_MAY = glProgram(VS_POST, FS_MAY); P_TROI = glProgram(VS_SKY, FS_TROI); P_SAO = glProgram(VS_SAO, FS_SAO); P_TRANG = glProgram(VS_TRANG, FS_TRANG); P_VET = glProgram(VS_VET, FS_VET); P_AUR = glProgram(VS_SKY, FS_AUR);
    const par = (t, w, mn) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mn); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); }; TV.par = par;
    TV.fbo = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE11); TV.noi = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TV.noi); gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, 512, 512); par(TV.noi, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, TV.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TV.noi, 0); gl.viewport(0, 0, 512, 512); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(P_NOI.p); gl.bindVertexArray(SKYVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
    tvNoi3(GFX.level === 'low' || LOWEND ? 64 : 128);
    gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, TV.noi); gl.generateMipmap(gl.TEXTURE_2D); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0);
    TV.moonT = R3.white; tvMoonLoad(); tvStars();
    TV.quad = gl.createVertexArray(); gl.bindVertexArray(TV.quad); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    TV.rib = { vao: gl.createVertexArray(), buf: gl.createBuffer(), d: new Float32Array(10 * 6 * 900), n: 0 }; gl.bindVertexArray(TV.rib.vao); gl.bindBuffer(gl.ARRAY_BUFFER, TV.rib.buf); gl.bufferData(gl.ARRAY_BUFFER, TV.rib.d.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); } gl.bindVertexArray(null); while (gl.getError()); TV.ok = true;
  } catch (e) { TV.ok = false; TV.err = String(e); console.error('bầu trời: ' + e); }
}

/* ---------- where the sun, the moon and the stars stand ---------- */
const v3n = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, v3c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], v3d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// the path across the sky: up at 5:36 in the east (+x), highest in the south (+z), down at 18:48 in the west
function tvArc(h, z) { const x = ((h - 5.6) % 24 + 24) % 24, t = x < 13.2 ? x / 13.2 * Math.PI : Math.PI + (x - 13.2) / 10.8 * Math.PI; return v3n([Math.cos(t) * 0.95, Math.sin(t) * 0.86, z]); }
// days since the beginning, with a fraction (a lunar month here is 8 of the game's days: about an hour of play)
function tvNow() { const h = ((G.clock / 60) % 24 + 24) % 24, n = TV.dayLock != null ? TV.dayLock : dayFromWall(Date.now() + (typeof HOMES !== 'undefined' ? HOMES.skip : 0)); return n + ((h - 20 + 24) % 24) / 24; }
const TV_MONTH = 8, TV_H = 9000;   // (TV_H: how high the clouds are, in world units)
function tvBodies(h) {
  const T = tvNow(), full = typeof LH !== 'undefined' && LH.k === 'trungthu' || TV.full || TV.sup > 0 || TV.lun > 0; TV.dayN = Math.floor(T);
  TV.age = TV.ageLock != null ? TV.ageLock : full ? 0.5 : (T / TV_MONTH) % 1; TV.lit = (1 - Math.cos(TV.age * TAU)) / 2;
  TV.sun = tvArc(h, 0.42); TV.moon = tvArc(h - TV.age * 24, 0.3); if (TV.moonLock) TV.moon = v3n(TV.moonLock); TV.up = smoothstep(-0.05, 0.12, TV.moon[1]);
  if (TV.ec > 0) TV.moon = TV.ecM;
  // the stars turn round the pole, low in the north (21 degrees up, as in Hà Nội); each season has its own constellations
  const sk = { xuan: 11, ha: 17, thu: 23, dong: 6 }[typeof seasonKey === 'function' ? seasonKey() : 'thu'] || 0, L = (h + sk) / 24 * TAU, sl = Math.sin(L), cl = Math.cos(L), sf = 0.3584, cf = 0.9336, M = TV.rot;
  M[0] = -sl; M[3] = cl; M[6] = 0; M[1] = cf * cl; M[4] = cf * sl; M[7] = sf; M[2] = sf * cl; M[5] = sf * sl; M[8] = -cf;
  const Z = [-0.8677, -0.1981, 0.456], X = [-0.0549, -0.8734, -0.4839], Y = v3c(Z, X), Q = TV.gal, rows = [X, Y, Z]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) Q[c * 3 + r] = rows[r][0] * M[c] + rows[r][1] * M[3 + c] + rows[r][2] * M[6 + c];   // sky → star frame (the transpose of M) → galactic
}
// where the light of the night comes from: the moon while it is up, else straight down from the sky glow
function tvMoonDir() { const m = TV.moon, w = TV.up; return [lerp(-0.4, m[0], w), lerp(0.72, Math.max(0.4, m[1]), w), lerp(-0.45, m[2], w)]; }
// called by updateLighting: the bodies, the light at dusk, moonlight, eclipses
function tvSun(di) {
  tvBodies(di.h); const y = TV.sun[1]; TV.low = smoothstep(0.34, 0.02, y); TV.dusk = smoothstep(-0.3, -0.02, y) * smoothstep(0.36, 0.06, y); TV.zm = di.zm ? 1 : 0;
}
function tvLight() {
  const n = R3.night, ml = TV.lit * TV.up * (1 + TV.sup * 0.8) * (1 - TV.lun * 0.85);
  if (!TV.zm && n > 0.02) {   // moonlight: a full moon lights the streets, a dark night belongs to the lamps
    const k = lerp(1, lerp(0.72, 1.5, ml), n); R3.sunCol = mul3(R3.sunCol, k); R3.sky = mul3(R3.sky, lerp(1, lerp(0.98, 1.2, ml), n)); R3.zen = mul3(R3.zen, lerp(1, lerp(1, 1.55, ml), n)); if (TV.lun > 0) R3.sunCol = mix3(R3.sunCol, [0.2, 0.07, 0.04], TV.lun * 0.5 * n);
    R3.stars *= 1 - 0.3 * ml;
  }
  if (TV.night0 === undefined) TV.night0 = 0; const c = TV.ec, k = smoothstep(0.7, 1, c); TV.ecK = smoothstep(0.985, 1, c);
  if (c > 0) {   // a solar eclipse: the day dims like nothing else, at the end the lamps come on and a ring of dusk stands all round
    const f = Math.max(0.05, 1 - c * 0.55 - k * 0.45); R3.sunCol = mul3(R3.sunCol, f); R3.sky = mix3(mul3(R3.sky, Math.max(0.34, 1 - c * 0.35)), [0.2, 0.22, 0.34], k); R3.gnd = mul3(R3.gnd, Math.max(0.16, f));
    R3.zen = mix3(mul3(R3.zen, 1 - c * 0.35), [0.018, 0.035, 0.1], k); R3.hor = mix3(mul3(R3.hor, 1 - c * 0.3), [0.62, 0.34, 0.2], k); R3.fogCol = mix3(R3.fogCol, [0.34, 0.2, 0.15], k);
    R3.night = Math.max(R3.night, smoothstep(0.82, 1, c) * 0.85); R3.emiK = Math.max(R3.emiK, smoothstep(0.85, 1, c)); R3.stars = Math.max(R3.stars, TV.ecK * 0.5);
  }
  R3.stars *= TV.city;
}
// at dusk the far side of the horizon is mauve and blue while the sun's side burns; the haze on the land takes the colour of the sky behind it
function tvHor() {
  const dk = TV.dusk * (1 - TV.zm) * (1 - (R3.cloud || 0) * 0.8) * (1 - (G.fog || 0) * 0.7), f = R3.fogCol, l = Math.hypot(TV.sun[0], TV.sun[2]) || 1; TV.fs = [TV.sun[0] / l, TV.sun[2] / l];
  TV.horB = mix3(R3.hor, mix3(R3.zen, [0.5, 0.36, 0.46], 0.55), dk * 0.8); TV.fogB = mix3(f, mix3(TV.horB, R3.zen, 0.12), dk); R3.fogCol = [f[0] + 0.42 * dk, f[1] + 0.13 * dk, f[2] + 0.02 * dk];
  // clouds over the land: how far their shadows fall (the layer is 900 m up), none when the sun is low or hidden
  const s = R3.sunDir, y = Math.max(0.1, s[1]), o = TV.off, a = TV.at[TV.b], k = TV.ok && gfx().fx && R3.night < 0.5 && !CV.in ? 0.62 * smoothstep(0.2, 0.42, s[1]) * (1 - (R3.cloud || 0)) * (1 - TV.zm) : 0; TV.cs.set([s[0] / y * 1.25 + o[0] - a[0], s[2] / y * 1.25 + o[1] - a[1], 1 / TV_H, k]);
}
// what the water needs to mirror this sky (fxWater)
function tvWater(u) {
  const n = R3.night, y = TV.sun[1], day = y > -0.06 && n < 0.85, cl = 1 - (R3.cloud || 0) * 0.85, lw = smoothstep(0.3, 0, y), d = day ? TV.sun : TV.moon, c = day ? mul3(mix3([1, 0.94, 0.8], [1.9, 0.86, 0.34], lw), smoothstep(-0.06, 0.03, y) * (1 - smoothstep(0.4, 1, TV.ec) * 0.95)) : mul3(TV.lun > 0.4 || TV.zm ? [0.8, 0.26, 0.14] : [0.62, 0.68, 0.86], TV.lit * TV.up * n * (1 + TV.sup * 0.7));
  gl.uniform3fv(u.uGl, d); gl.uniform3fv(u.uGc, mul3(c, cl * (1 - (G.fog || 0) * 0.8))); gl.uniform4f(u.uSunD, TV.sun[0], TV.sun[1], TV.sun[2], TV.dusk * (1 - TV.zm) * cl); gl.uniform3fv(u.uHoB, TV.horB); gl.uniform1f(u.uDm, TV.ok && TV.tex[TV.b] ? 1 : 0); gl.uniform1i(u.uD0, 12);
  if (TV.ok && TV.tex[TV.b]) { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, TV.tex[TV.b]); gl.activeTexture(gl.TEXTURE0); }
}
// the light on the clouds, and their weather
function tvCloudSet() {
  const y = TV.sun[1], cl = R3.cloud || 0, warm = smoothstep(0.3, -0.02, y), S = mul3(mix3([1.08, 1.03, 0.96], [1.55, 0.66, 0.27], warm), smoothstep(-0.16, 0.05, y) * (1 - cl * 0.55) * (1 - smoothstep(0.5, 1, TV.ec) * 0.94)), n = R3.night, m = TV.lit * TV.up * (TV.zm ? 0.4 : 1) * (1 + TV.sup * 0.6);
  const day = S[0] + S[1] > 0.12, M = mul3(TV.lun > 0.4 || TV.zm ? [0.3, 0.1, 0.06] : [0.19, 0.22, 0.31], m * n * (1 - cl * 0.7)); TV.Lc = [S[0] + M[0], S[1] + M[1], S[2] + M[2]];
  TV.Ld = day ? v3n([TV.sun[0], Math.max(0.06, y), TV.sun[2]]) : TV.moon[1] > 0.05 ? TV.moon : [0.3, 0.9, 0.3];
  // the shade in them: blue from above, the haze from below; mauve at dusk, a flat light grey when it is overcast, slate in a storm
  const h = R3.hor, z = R3.zen, st = R3.rain > 0.5 ? smoothstep(0.5, 1, R3.rain) : 0, du = TV.dusk * (1 - TV.zm), gr = mix3([0.6, 0.64, 0.7], [0.27, 0.3, 0.35], st), dn = 1 - n * 0.8, f = (a, q, c) => { let v = [h[0] * a[0] + z[0] * a[1], h[1] * a[0] + z[1] * a[1], h[2] * a[0] + z[2] * a[1]]; v = mix3(v, q, du * 0.75); return mix3(v, mul3(gr, c * dn), cl * 0.85); };
  TV.At = f([0.3, 0.5], [0.34, 0.32, 0.5], 1.05); TV.Ab = f([0.36, 0.14], [0.36, 0.25, 0.33], 0.72); { const q = n * (1 + cl * 0.6); TV.Ab = [TV.Ab[0] + 0.045 * q, TV.Ab[1] + 0.036 * q, TV.Ab[2] + 0.034 * q]; }
  // some days nearly clear, some full of heaps; at night the sky opens for the stars
  const r = hash3(TV.dayN, 41, 7) % 1000 / 1000, base = lerp(0.3, 0.54, r) - 0.08 * n; TV.cov = lerp(Math.max(0.1, TV.covL || 0, base * (1 - TV.clr * 0.8)), 1.06, smoothstep(0, 0.85, cl)); TV.wh = [TV.cov, lerp(0.95, 0.7, cl), Math.max(st, cl * 0.35), clamp(0.75 - cl + TV.halo * 0.5, 0, 1) * (1 - TV.clr * 0.75)];
}

/* ---------- the dome of clouds ---------- */
function tvDome() {
  if (!TV.ok) return; const Q = tvQ(), N = Q[0], NQ = N < 600 ? 256 : 384; tvCloudSet();
  if (TV.N !== N) { gl.activeTexture(gl.TEXTURE12); for (let i = 0; i < 4; i++) { if (TV.tex[i]) gl.deleteTexture(TV.tex[i]); const n = i < 3 ? N : NQ; TV.tex[i] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TV.tex[i]); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n); TV.par(0, gl.CLAMP_TO_EDGE, gl.LINEAR); } gl.bindTexture(gl.TEXTURE_2D, null); if (N > 600 && TV.M < 128 && !LOWEND) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(SKYVAO); gl.bindFramebuffer(gl.FRAMEBUFFER, TV.fbo); tvNoi3(128); } gl.activeTexture(gl.TEXTURE0); TV.N = N; TV.first = true; }
  // the clock or the weather jumped: a quick small picture (number 3) at once, the good ones follow
  const now = G.clock + TV.dayN * 1440, jump = TV.clk !== null && Math.abs(now - TV.clk) > 25, wj = TV.wl && Math.abs(TV.wl[0] - TV.wh[0]) + Math.abs(TV.wl[2] - TV.wh[2]) > 0.3; TV.clk = now; if (jump || wj) TV.first = true;
  {
    const wind = (G.wind || 0) * 0.65 + (G.gust || 0) * 0.35;
    const w = R3.dt * (0.009 + wind * 0.029), e = R3.eye, o = TV.off;
    TV.wx = ((TV.wx || 0) - w) % 4096; TV.wy = ((TV.wy || 0) - w * 0.42) % 4096;
    const x = TV.wx + e[0] / TV_H, y = TV.wy + e[2] / TV_H;
    if (Math.abs(x - o[0]) + Math.abs(y - o[1]) > 0.12) TV.first = true;
    TV.off = [x, y];
    TV.evo = ((TV.evo || 0) + R3.dt * (0.004 + wind * 0.006)) % 64;
  }
  const draw = (i, n, steps, nl, x, y, ww, hh) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, TV.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TV.tex[i], 0); gl.viewport(0, 0, n, n); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, ww, hh);
    const u = P_MAY.u, W = TV.sn; gl.useProgram(P_MAY.p); R3.prog = P_MAY; gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, TV.noi); gl.uniform1i(u.uNoi, 11); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_3D, TV.n3); gl.uniform1i(u.uN3, 14);
    gl.uniform3fv(u.uLd, W.Ld); gl.uniform3fv(u.uLc, W.Lc); gl.uniform3fv(u.uAt, W.At); gl.uniform3fv(u.uAb, W.Ab); gl.uniform3fv(u.uHor, W.hor); gl.uniform3fv(u.uHoB, W.horB); gl.uniform4fv(u.uW, W.wh); gl.uniform3f(u.uOff, TV.at[i][0], TV.at[i][1], W.evo); gl.uniform1i(u.uN, steps); gl.uniform1i(u.uNl, nl); gl.uniform1f(u.uPx, 2.1 / n); gl.uniform1f(u.uHz, W.hz); gl.uniform1f(u.uM, TV.M);
    gl.bindVertexArray(SKYVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); R3.calls++;
  }, snap = () => { TV.sn = { Ld: TV.Ld, Lc: TV.Lc, At: TV.At, Ab: TV.Ab, hor: R3.hor, horB: TV.horB, wh: TV.wh, evo: TV.evo, hz: 9.6 * (1 - 0.62 * (G.fog || 0)) * (1 - 0.25 * (R3.rain || 0)) }; TV.wl = TV.wh; };
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false);
  if (TV.first) { TV.first = false; snap(); TV.a = TV.b = 3; TV.w = 0; TV.at[3] = TV.off.slice(); draw(3, NQ, 16, 2, 0, 0, NQ, NQ); TV.tile = 0; TV.m = 1; TV.at[0] = TV.off.slice(); TV.acc = 0; }
  else {
    TV.acc = Math.min(6, (TV.acc || 0) + Math.max(R3.dt, 0.004) * 64 / Q[4]);
    while (TV.acc >= 1) {
      TV.acc--; const T = N / 8, k = TV.tile; draw(TV.w, N, Q[1], Q[2], (k % 8) * T, (k >> 3) * T, T, T); TV.tile++;
      if (TV.tile >= 64) { TV.a = TV.b; TV.b = TV.w; TV.w = [0, 1, 2].find(i => i !== TV.a && i !== TV.b); TV.tile = 0; TV.at[TV.w] = TV.off.slice(); snap(); TV.n++; }
    }
    TV.m = (TV.tile + TV.acc) / 64;
  }
  gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
}

/* ---------- ribbons ---------- */
const _rp = (o, D, p, u, v, k, c, a) => { D[o] = p[0]; D[o + 1] = p[1]; D[o + 2] = p[2]; D[o + 3] = u; D[o + 4] = v; D[o + 5] = k; D[o + 6] = c[0]; D[o + 7] = c[1]; D[o + 8] = c[2]; D[o + 9] = a; };
function tvQuad(A, B, wa, wb, k, c, al, va = 0, vb = 1) {   // from A to B (directions), wa and wb half as wide as it is at each end
  const R = TV.rib, D = R.d; if (R.n + 6 > D.length / 10) return; const s = v3n(v3c(A, B)), a0 = [A[0] - s[0] * wa, A[1] - s[1] * wa, A[2] - s[2] * wa], a1 = [A[0] + s[0] * wa, A[1] + s[1] * wa, A[2] + s[2] * wa], b0 = [B[0] - s[0] * wb, B[1] - s[1] * wb, B[2] - s[2] * wb], b1 = [B[0] + s[0] * wb, B[1] + s[1] * wb, B[2] + s[2] * wb]; let o = R.n * 10;
  for (const [p, u, v] of [[a0, -1, va], [a1, 1, va], [b0, -1, vb], [b0, -1, vb], [a1, 1, va], [b1, 1, vb]]) { _rp(o, D, p, u, v, k, c, al); o += 10; } R.n += 6;
}
function tvDot(d, r, c, al) { const x = v3n(v3c(Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], d)), y = v3c(d, x), A = [d[0] - y[0] * r, d[1] - y[1] * r, d[2] - y[2] * r], B = [d[0] + y[0] * r, d[1] + y[1] * r, d[2] + y[2] * r]; tvQuad(A, B, r, r, 3, c, al, -1, 1); }
const slerpD = (a, b, t) => v3n([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
function tvRibbons() {
  const R = TV.rib; R.n = 0; const st = clamp(R3.stars * 1.3, 0, 1);
  if (st > 0.02) {
    for (const m of TV.met) {
      const u = m.t / m.T, h = slerpD(m.a, m.b, Math.min(1, u)), q = Math.max(0, u - m.l), fade = u > 1 ? Math.max(0, 1 - (u - 1) / m.l) : Math.min(1, u * 6);
      if (u < 1 + m.l) { const tl = slerpD(m.a, m.b, Math.min(1, q)); if (v3d(tl, h) < 0.9999999) tvQuad(tl, h, m.w * 0.12, m.w, 0, m.c, m.k * fade * st); if (u < 1) tvDot(h, m.w * (m.big ? 9 : 4.5), m.big ? [0.75, 1, 0.8] : [1, 1, 1], m.k * (m.big ? 2.2 : 0.7) * fade * st); }
      if (m.tr && u > 0.35) { const a = Math.max(0, 1 - (m.t - m.T * 0.35) / m.tr); if (a > 0) tvQuad(slerpD(m.a, m.b, 0.3), h, m.w * (1.4 + (1 - a) * 3), m.w * (1.4 + (1 - a) * 3), 1, m.big ? [0.5, 1, 0.7] : [0.6, 0.8, 1], a * a * m.k * 0.24 * st); }
    }
    if (TV.com > 0) { const c = TV.comD, up = v3n([c[0] - TV.sun[0] * 0.9, c[1] + 0.9, c[2] - TV.sun[2] * 0.9]), q = v3d(up, c), T = v3n([up[0] - c[0] * q, up[1] - c[1] * q, up[2] - c[2] * q]), at = k => v3n([c[0] + T[0] * k, c[1] + T[1] * k, c[2] + T[2] * k]), n = 6; for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n, w = k => Math.tan(-0.0315 + k * 1.05); tvQuad(at(w(f)), at(w(g)), 0.3, 0.3, 4, [1, 1, 1], TV.com * st * 1.15, f, g); } }
    for (const p of TV.dots) if (p.d[1] > 0) tvDot(p.d, p.r, p.c, p.k * (p.now ? 1 : st) * smoothstep(0, 0.12, p.d[1]));
  }
  for (const b of TV.bolts) if (b.i > 0.02) for (const s of b.s) tvQuad(s[0], s[1], s[2], s[2] * 0.96, 2, [0.72, 0.78, 1], b.i * s[3]);
}

/* ---------- drawing ---------- */
function tvBind(P, D1) { const u = P.u; gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, TV.noi); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, TV.tex[TV.b]); if (u.uNoi) gl.uniform1i(u.uNoi, 11); if (u.uD0) gl.uniform1i(u.uD0, D1 ? 13 : 12); if (u.uD1) gl.uniform1i(u.uD1, 12); if (D1) { gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, TV.tex[TV.a]); } }
const tvView = u => { gl.uniform3fv(u.uFwd, R3.fwd); gl.uniform3fv(u.uRight, R3.right); gl.uniform3fv(u.uUpV, R3.up); gl.uniform2f(u.uTan, R3.tanX, R3.tanY); };
function tvDraw(mir) {
  if (!TV.ok) return; const H = mir ? 192 : CH, pix = 2 * R3.tanY / H, sy = TV.sun[1];
  gl.depthMask(false); gl.disable(gl.CULL_FACE);
  let P = useProg(P_TROI), u = P.u; tvBind(P, true); tvView(u);
  const cx = SPAN * 0.5 - R3.eye[0], cz = SPAN * 0.5 - R3.eye[2], urban = Math.hypot(cx, cz);
  const glow = smoothstep(0.48, 0.95, R3.night) * (1 - TV.zm) * (1 - TV.ecK) * (1 - smoothstep(2500, 10200, urban));
  gl.uniform2f(u.uBenAir,BEN_IR.weight*BEN_IR.sunset,BEN_IR.weight*BEN_IR.light*(0.45+R3.rain));
  gl.uniform3f(u.uCityAir, cx / (urban + 1400), cz / (urban + 1400), glow);
  if (mienAuto() && R3.cloud > 0) {
    const x = cam.x, y = cam.y, t = mienTime(), d = GAME_CONFIG.climate.horizon;
    const dx = mienFront(x+d,y,t) - mienFront(x-d,y,t);
    const dy = mienFront(x,y+d,t) - mienFront(x,y-d,t);
    gl.uniform2f(u.uRainBank, dx*R3.cloud, dy*R3.cloud);
  } else gl.uniform2f(u.uRainBank, 0, 0);
  gl.uniform3fv(u.uZen, R3.zen); gl.uniform3fv(u.uHor, R3.hor); gl.uniform3fv(u.uGlow, R3.glow); gl.uniform1f(u.uStars, R3.stars * (mir ? 0 : 1)); gl.uniform1f(u.uCloud, R3.cloud || 0); gl.uniform1f(u.uNight, R3.night); gl.uniform1f(u.uBow, HON.bow); gl.uniform1f(u.uZm, TV.zm); gl.uniform3fv(u.uHoB, TV.horB); { const q3 = TV.b === 3 ? 1 : TV.a === 3 ? 1 - TV.m : 0; gl.uniform1f(u.uEdge, 0.9 * (1 - q3)); gl.uniform1f(u.uSoft, q3 > 0.02 ? 1.35 / (TV.N < 600 ? 256 : 384) * q3 + (TV.N < 1200 ? 0.85 / TV.N : 0) * (1 - q3) : TV.N < 1200 ? 0.85 / TV.N : 0); }   // (the quick first picture is coarse: smoothed, no cut edges)
  const lw = smoothstep(0.3, 0.0, sy), sc = mix3([1, 0.975, 0.92], [1.25, 0.42, 0.12], lw), dc = mix3([1, 0.975, 0.92], [1.3, 0.8, 0.36], lw), dk = lerp(14, 3.1, lw) * (1 - (R3.cloud || 0) * 0.7); gl.uniform3fv(u.uSunD, TV.sun); gl.uniform3fv(u.uSunC, mul3(sc, (1 - smoothstep(0.4, 1, TV.ec) * 0.95) * (1 - TV.zm)));
  gl.uniform4f(u.uDisc, dc[0] * dk, dc[1] * dk, dc[2] * dk, TV.sunR * TV.near * (1 + lw * 0.45)); gl.uniform1f(u.uDusk, TV.dusk * (1 - TV.zm)); gl.uniform4f(u.uEcM, TV.ecM[0], TV.ecM[1], TV.ecM[2], TV.ec > 0 || TV.ecOn ? 1 : 0); gl.uniform1f(u.uCor, TV.ecK);
  { const n = R3.night > 0.5, hd = n ? TV.moon : TV.sun, k = TV.halo * (n ? TV.lit * TV.up : smoothstep(0.02, 0.15, sy)); gl.uniform4f(u.uHalo, hd[0], hd[1], hd[2], k); gl.uniform3fv(u.uHaC, n ? [0.2, 0.22, 0.27] : [0.62, 0.6, 0.56]); }
  gl.uniform1f(u.uIri, TV.iri * smoothstep(0.02, 0.2, sy)); gl.uniformMatrix3fv(u.uGal, false, TV.gal); gl.uniform4f(u.uFl, TV.flD[0], TV.flD[1], TV.flD[2], TV.fl); gl.uniform1f(u.uPix, pix); gl.uniform1f(u.uMix, TV.m); gl.uniform2f(u.uOff, TV.off[0] % 512, TV.off[1] % 512);
  { const o = TV.off, a = TV.at[TV.a], b = TV.at[TV.b]; gl.uniform4f(u.uDo, o[0] - a[0], o[1] - a[1], o[0] - b[0], o[1] - b[1]); }
  gl.bindVertexArray(SKYVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); R3.calls++;
  // what adds its light: seen only through gaps in the clouds
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  if (TV.aur > 0.01 && R3.stars > 0.05 && mir < 1) { P = useProg(P_AUR); u = P.u; tvBind(P); tvView(u); gl.uniform1f(u.uTime, R3.time % 9000); gl.uniform1f(u.uK, TV.aur * R3.stars); gl.uniform1i(u.uN, GFX.level === 'high' && !mir ? 44 : GFX.level === 'low' ? 14 : 26); gl.bindVertexArray(SKYVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); R3.calls++; }
  if (R3.stars > 0.01 && mir < 1) {
    P = useProg(P_SAO); u = P.u; tvBind(P); gl.uniformMatrix4fv(u.uVP, false, R3.vp); gl.uniform3fv(u.uCam, R3.eye); gl.uniformMatrix3fv(u.uRot, false, TV.rot); gl.uniform4f(u.uK, Math.max(1, CH / 900) * (R3.tanY < 0.3 ? 1.3 : 1), R3.stars * 1.05, R3.time % 3000, 0); gl.uniform4f(u.uMo, TV.moon[0], TV.moon[1], TV.moon[2], Math.cos(tvMoonR()));
    gl.bindVertexArray(TV.star.vao); gl.drawArrays(gl.POINTS, 0, Math.min(TV.star.n, tvQ()[3])); R3.calls++;
  }
  const my = TV.moon[1]; if (my > -0.12 && !TV.ec && (TV.lit > 0.03 || R3.night > 0.4)) {
    P = useProg(P_TRANG); u = P.u; tvBind(P); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TV.moonT); gl.uniform1i(u.uMap, 0); gl.uniformMatrix4fv(u.uVP, false, R3.vp); gl.uniform3fv(u.uCam, R3.eye);
    const m = TV.moon, nor = v3n([TV.rot[6] - m[0] * v3d([TV.rot[6], TV.rot[7], TV.rot[8]], m), TV.rot[7] - m[1] * v3d([TV.rot[6], TV.rot[7], TV.rot[8]], m), TV.rot[8] - m[2] * v3d([TV.rot[6], TV.rot[7], TV.rot[8]], m)]), rx = v3c(m, nor), R = tvMoonR(), ph = TV.age * TAU, sx = v3d(TV.sun, rx), syy = v3d(TV.sun, nor), sl = Math.hypot(sx, syy) || 1, s = Math.abs(Math.sin(ph));
    gl.uniform3fv(u.uM, m); gl.uniform3fv(u.uX, rx); gl.uniform3fv(u.uY, nor); gl.uniform1f(u.uR, R); gl.uniform3f(u.uL, sx / sl * s, syy / sl * s, -Math.cos(ph)); gl.uniform1f(u.uPr, clamp(pix / R, 0.004, 0.4));
    const lo = smoothstep(0.3, 0.0, my), nk = lerp(0.3, 1.18 + TV.sup * 0.25, R3.night) * smoothstep(-0.1, 0.02, my) * (1 - (G.fog || 0) * 0.8); let c = mix3([1, 0.98, 0.93], [1.05, 0.62, 0.3], lo * (0.75 + TV.sup * 0.2)); if (TV.zm || TV.red > 0) c = mix3(c, [1.1, 0.26, 0.13], TV.zm ? 0.9 : TV.red); gl.uniform3fv(u.uC, mul3(c, nk)); gl.uniform1f(u.uG, TV.lit * TV.lit * R3.night * (1 - TV.lun * 0.8) * (1 + TV.sup * 0.5));
    gl.uniform4f(u.uLe, TV.lunO[0], TV.lunO[1], TV.lun > 0 || TV.lunOn ? 1 : 0, R3.night); gl.bindVertexArray(TV.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); R3.calls++;
  }
  if (mir < 1) { tvRibbons(); const R = TV.rib; if (R.n) { P = useProg(P_VET); u = P.u; tvBind(P); gl.uniformMatrix4fv(u.uVP, false, R3.vp); gl.uniform3fv(u.uCam, R3.eye); gl.uniform1f(u.uTime, R3.time % 9000); gl.bindVertexArray(R.vao); gl.bindBuffer(gl.ARRAY_BUFFER, R.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.d.subarray(0, R.n * 10)); gl.drawArrays(gl.TRIANGLES, 0, R.n); R3.calls++; } }
  gl.disable(gl.BLEND); if (mir < 1 && typeof thDraw === 'function') thDraw(mir);   // creatures in the storm (6zzz7-thanthu.js)
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R3.white); gl.depthMask(true); gl.enable(gl.CULL_FACE);
}
// how big the moon looks (rad): a little more near the horizon, much more for a super moon
function tvMoonR() { return TV.moonR * (1 + smoothstep(0.35, 0.02, TV.moon[1]) * 0.4) * (1 + TV.sup * 1.3) * TV.near * (TV.zm ? 1.7 : 1); }

/* ---------- lightning ---------- */
// a strike in direction (az, el of the cloud base): a jagged line to the ground, or across the cloud, with branches
function tvStrike(az, el, o = {}) {
  const S = [], R = Math.random, dir = (a, e) => [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], line = (a0, e0, a1, e1, w, k, dep) => {
    let pts = [[a0, e0], [a1, e1]], amp = Math.hypot(a1 - a0, e1 - e0) * 0.17; for (let i = 0; i < (dep ? 4 : 6); i++) { const q = [pts[0]]; for (let j = 1; j < pts.length; j++) { const A = pts[j - 1], B = pts[j], s = (R() - 0.5) * 2 * amp, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; q.push([(A[0] + B[0]) / 2 - dy / l * s, (A[1] + B[1]) / 2 + dx / l * s], B); } pts = q; amp *= 0.55; }
    for (let j = 1; j < pts.length; j++) { const t = j / pts.length; S.push([dir(...pts[j - 1]), dir(...pts[j]), w * (dep ? 1 - t * 0.7 : 1), k * (dep ? 1 - t * 0.6 : 1)]); if (!dep && R() < 0.13 && t < 0.85) { const L = (o.flat ? 0.12 : 0.1) * (0.5 + R()), s = R() < 0.5 ? -1 : 1; line(pts[j][0], pts[j][1], pts[j][0] + s * L * (0.4 + R()), pts[j][1] - L * (o.flat ? R() - 0.3 : 0.5 + R() * 0.7), w * 0.55, k * 0.5, 1); } }
  };
  const w = 0.02 * (o.near ? 1.6 : 1); if (o.flat) line(az, el, az + (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.4), el + (R() - 0.3) * 0.12, w, 0.8, 0); else line(az, el, az + (R() - 0.5) * 0.22, -0.01, w, 1, 0);
  TV.bolts.push({ s: S, t: 0, i: 1, q: [1, 0.25, 0.9, 0.1, 0.05, 0.7, 0.2, 0.45, 0.1] }); TV.flD = dir(az, Math.max(0.12, el * 0.8)); TV.flS = { t: 0, q: [1, 0.3, 1, 0.35, 0.2, 0.85, 0.4, 0.55, 0.25, 0.1] };
}
function tvTick(dt) {
  // the weather (2-game.js) flashes: show where it struck, mostly somewhere in view; the closer it is the sooner its thunder comes
  const f = G.flash || 0; if (f > TV.fp + 0.3 && f > 0.5 && (R3.rain || 0) > 0.3 && !CV.in && TV.ok) { const w = R3.fwd || [1, 0, 0], a = Math.atan2(w[2], w[0]) + (Math.random() < 0.7 ? (Math.random() - 0.5) * 1.5 : Math.random() * TAU), nr = G.thunderT > 0 && G.thunderT < 1.2, am = TV.aim; TV.aim = null; if (am) tvStrike(am[0], am[1], { near: true, flat: Math.random() < 0.6 }); else tvStrike(a, 0.24 + Math.random() * 0.3, { near: nr, flat: !nr && Math.random() < 0.35 }); } TV.fp = f;
  for (const b of TV.bolts) { b.t += dt; const k = b.t / 0.055 | 0; b.i = k < b.q.length ? b.q[k] : 0; b.end = k >= b.q.length; } if (TV.bolts.some(b => b.end)) TV.bolts = TV.bolts.filter(b => !b.end);
  const F = TV.flS; if (F && F.q) { F.t += dt; const x = F.t / 0.07, k = x | 0; TV.fl = k < F.q.length ? F.q[k] : 0; if (k >= F.q.length) TV.flS = null; } else TV.fl = 0;
  for (const m of TV.met) m.t += dt; if (TV.met.length) TV.met = TV.met.filter(m => m.t < Math.max(m.T * (1 + m.l), m.T * 0.35 + (m.tr || 0)));
}
