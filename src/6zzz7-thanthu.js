'use strict';
/* =====================================================================
   THẦN THÚ ĐÊM GIÔNG (người dùng yêu cầu: "những đêm mưa to sấm chớp có thể thấy các sinh vật huyền ảo bí ẩn bay trên trời").

   Five creatures of Vietnamese legend: Rồng, Phượng hoàng, Cá Ông, Rùa Vàng, đàn chim Lạc. Their models are in
   3z3-thanthudata.js (TTD, made by tools/make-thanthu.js, loaded late). One flies over at a time (THU.on): thuStart lays its
   way (O.Q, a line every TH_ST units: from far off, past the player, away), thuTick moves it, thuSpine puts TH_N points of
   its body on that way, one behind the other, and the shader bends the model along them (VS_THU). thDraw is called by tvDraw
   (3a3-troi.js) right after the sky: real depth, so houses hide it. They come in any storm at night, one at a time
   (tvnPlan 'giong' = nights that surely bring one), or at once from SỰ KIỆN → SINH VẬT ĐÊM GIÔNG (thuOpen).
   Whoever sees one for the first time gets it into the notebook; it drops a keepsake (THU.drop) to be picked up.
   ===================================================================== */
const THU = { on: null, seen: {}, rel: {}, all: 0, wait: 26, drop: null, n: 0, seeT: 0 };
/* sc: units of the world per unit of the model; v: speed; wa, wb, wl: how far it weaves sideways and up, over what length; bank: leaning in turns;
   beat: the tail (whale); flap: [swing, times a second, lag towards the tip, resting angle]; hin: the wing's hinge x, y and its reach; way: [ahead, aside, up] */
const THU_K = {
  rong: {
    ic: '🐉', n: 'Rồng', tip: 'Rồng thời Lý, mình dài trăm mét, đuổi theo viên ngọc giữa mây giông', xp: 90, sc: 106, v: 235, hair: 0.17, wa: 118, wb: 74, wl: 900, bank: 420, mist: [34, 150], spark: [54, 5, 1, 0.72, 0.3], rim: [0.55, 0.85, 0.75], r: 0.4,
    way: [[4300, -1500, 1200], [3100, -900, 860], [2050, 250, 560], [1350, 900, 420], [760, 720, 340], [330, 150, 300], [-260, -430, 360], [-1300, -820, 640], [-3000, -400, 1100], [-5600, 600, 1700]],
    rel: 'Vảy Rồng', rt: 'To bằng bàn tay, sờ vào thấy ấm như còn sống', col: [0.3, 1, 0.7],
    say(d, k) { const t = now0(); nz(3.4, 210, 0.62 * k, 'lowpass', 2, d, t); nz(2.6, 620, 0.2 * k, 'bandpass', 1.4, d, t + 0.15); for (const [f, g, s] of [[62, 0.34, 38], [93, 0.2, 52], [141, 0.11, 66]]) tone(f, 3, g * k, 'sawtooth', t + 0.05, s, d); tone(320, 1.5, 0.05 * k, 'sawtooth', t + 0.2, 130, d); }
  },
  phuong: {
    ic: '🔥', n: 'Phượng hoàng', tip: 'Lông vũ rực lửa, đuôi dài thướt tha, bay tới đâu tàn lửa rơi tới đó', xp: 80, sc: 92, v: 215, hair: 0.3, wa: 46, wb: 40, wl: 1500, bank: 520, flap: [0.62, 0.36, 1.15, 0.12], hin: [0.15, 0.1, 3], mist: [10, 120], spark: [110, 5.5, 1, 0.5, 0.14], rim: [1, 0.62, 0.3], r: 0.9,
    way: [[4200, 1700, 1000], [2900, 1300, 760], [1900, 420, 520], [1250, -520, 400], [720, -640, 330], [260, -260, 290], [-320, 260, 340], [-1300, 900, 620], [-2900, 1300, 1050], [-5200, 1000, 1500]],
    rel: 'Lông Phượng Hoàng', rt: 'Cầm trên tay vẫn còn ánh lửa, mà không nóng', col: [1, 0.55, 0.2],
    say(d, k) { const t = now0(); for (const [a, b, w, g] of [[1180, 2350, 0, 0.13], [2350, 1560, 0.62, 0.12], [1760, 2650, 1.15, 0.1], [2650, 990, 1.7, 0.11]]) { tone(a, 0.7, g * k, 'triangle', t + w, b, d); tone(a * 1.5, 0.6, g * 0.4 * k, 'sine', t + w, b * 1.5, d); } nz(2.4, 3800, 0.05 * k, 'bandpass', 3, d, t); }
  },
  caong: {
    ic: '🐋', n: 'Cá Ông', tip: 'Cá voi thần dân chài thờ, bơi giữa trời mưa như bơi dưới biển', xp: 80, sc: 158, v: 135, hair: 0, wa: 60, wb: 46, wl: 2100, bank: 260, beat: [0.42, 0.24], flap: [0.2, 0.12, 0.6, -0.08], hin: [0.42, -0.1, 0.85], mist: [22, 190], spark: [80, 5, 0.3, 0.85, 1], rim: [0.3, 0.75, 1], r: 0.62,
    way: [[3400, -2100, 900], [2500, -1300, 700], [1750, -350, 520], [1250, 560, 420], [760, 820, 360], [220, 420, 330], [-420, -120, 400], [-1400, -500, 640], [-3000, -500, 1000], [-5000, -200, 1400]],
    rel: 'Ngọc Biển', rt: 'Áp vào tai nghe thấy tiếng cá Ông hát', col: [0.35, 0.8, 1],
    say(d, k) { const t = now0(); for (const [a, b, w, l, g] of [[190, 88, 0, 2.6, 0.2], [96, 310, 2.4, 2.2, 0.13], [420, 170, 4.4, 2.8, 0.1], [140, 72, 6.6, 3, 0.18]]) { tone(a, l, g * k, 'sine', t + w, b, d); tone(a * 2.01, l * 0.8, g * 0.35 * k, 'sine', t + w, b * 2.01, d); } nz(5, 140, 0.16 * k, 'lowpass', 1, d, t); }
  },
  rua: {
    ic: '🐢', n: 'Rùa Vàng', tip: 'Thần Kim Quy chở tháp trên lưng, miệng ngậm gươm báu', xp: 80, sc: 470, v: 125, hair: 0, stiff: 1, wa: 40, wb: 34, wl: 1700, bank: 200, flap: [0.55, 0.2, 1.5, 0], hin: [0.27, 0.0, 0.42], mist: [18, 170], spark: [60, 4.5, 1, 0.8, 0.3], rim: [1, 0.85, 0.45], r: 0.42,
    way: [[3300, 1900, 900], [2400, 1200, 680], [1650, 300, 500], [1150, -520, 410], [700, -700, 350], [200, -330, 330], [-420, 160, 400], [-1400, 600, 640], [-3000, 700, 1000], [-5000, 300, 1400]],
    rel: 'Móng Rùa Vàng', rt: 'Ngày xưa An Dương Vương dùng nó làm lẫy nỏ thần', col: [1, 0.82, 0.35],
    say(d, k) { const t = now0(); for (const [f, l, g] of [[73, 6, 0.36], [146, 5, 0.16], [201, 4.4, 0.13], [395, 3, 0.06], [583, 2.2, 0.035]]) tone(f, l, g * k, 'sine', t, f * 0.985, d); nz(0.5, 420, 0.2 * k, 'lowpass', 1, d, t); }
  },
  lac: {
    ic: '🕊️', n: 'Đàn chim Lạc', tip: 'Đàn chim trên mặt trống đồng Đông Sơn, bay theo hình mũi tên', xp: 70, sc: 52, v: 230, hair: 0.05, stiff: 1, flock: 19, wa: 60, wb: 40, wl: 1900, bank: 300, flap: [0.6, 0.85, 0.9, 0.1], hin: [0.1, 0.05, 2], mist: [0, 0], spark: [0, 0, 1, 1, 1], rim: [1, 0.75, 0.35], r: 1,
    way: [[3900, -1300, 760], [2700, -900, 600], [1700, -150, 420], [1050, 420, 310], [560, 420, 250], [120, 60, 230], [-460, -300, 280], [-1500, -500, 520], [-3000, -300, 900], [-5200, 200, 1300]],
    rel: 'Mảnh Trống Đồng', rt: 'Hoa văn mặt trời và chim Lạc, gõ vào còn ngân', col: [1, 0.7, 0.28],
    say(d, k) { const t = now0(); for (let i = 0; i < 6; i++) { tone(118, 1.1, 0.24 * k * (i % 3 ? 0.55 : 1), 'sine', t + i * 0.34, 84, d); tone(292, 0.5, 0.06 * k, 'triangle', t + i * 0.34, 260, d); } for (let i = 0; i < 9; i++) tone(rr(760, 1050), 0.22, 0.035 * k, 'sawtooth', t + 0.2 + i * rr(0.18, 0.3), rr(520, 700), d); }
  },
};
const THU_O = Object.keys(THU_K), TH_N = 26, TH_ST = 24;
const THQ = { M: {}, ok: true, S: new Float32Array(TH_N * 4), P: null, F: null, far: null, sun: [0, 1, 0] };

/* ---------- draw: the shaders ---------- */
const TH_CR = `
vec3 spine(float k, out vec3 f) {   // the centre line at point k (they run from the head back), f = forwards
  float kc = clamp(k, 0.0, uSp.w - 1.001); int i = int(kc), n = int(uSp.w) - 1; float t = kc - float(i); vec3 b = uS[i].xyz, c = uS[i + 1].xyz, a = i > 0 ? uS[i - 1].xyz : 2.0 * b - c, d = i + 2 <= n ? uS[i + 2].xyz : 2.0 * c - b;
  vec3 e = c - a, g = 2.0 * a - 5.0 * b + 4.0 * c - d, h = 3.0 * b - a - 3.0 * c + d, tg = 0.5 * (e + 2.0 * g * t + 3.0 * h * t * t); f = -normalize(tg);
  return 0.5 * (2.0 * b + e * t + g * t * t + h * t * t * t) + tg * (k - kc); }`;
const TH_FAR = `if (gl_Position.w > 0.9 * uFar.z) { float w = gl_Position.w; gl_Position.z = w * (uFar.x - uFar.y / (uFar.z * (1.0 - 0.09 * uFar.z / w))); }   // beyond the end of the picture: squeezed in behind everything`;
const VS_THU = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aM; layout(location=2) in vec4 aN; layout(location=3) in vec2 aU; layout(location=4) in vec2 aL;
uniform mat4 uVP; uniform vec4 uS[${TH_N}], uSp, uFlap, uHin; uniform vec3 uFar, uFw; uniform vec2 uMu; uniform float uT, uHair; uniform int uFlock;
out vec3 vN, vP, vQ, vO; out vec2 vU; out vec4 vE; flat out int vM;
${TH_CR}
void main() {
  vec3 p = aP * uMu.x, n = aN.xyz; float w = max(aN.w, 0.0), ph = aL.y / 255.0 * 12.0, T = uT, fp = 0.0; int l = int(aL.x + 0.5); vM = int(aM.x + 0.5); vQ = p; vO = n; vU = aU * uMu.y; vE = vec4(aM.y / 255.0, 0.0, ph, w);
  if (uFlock > 0) { fp = uS[gl_InstanceID].w; T += fp; }
  if (uFlap.x > 0.0 && l == 1) {   // wings, flippers: bent along their length, the tip comes after the root
    float sx = sign(p.x), d = abs(p.x) - uHin.x;
    if (d > 0.0) { vec2 q = vec2(uHin.x, 0.0); float a = 0.0, st = d / 8.0, w0 = T * uFlap.y * 6.2832, gl = 0.55 + 0.45 * smoothstep(-0.4, 0.5, sin(T * 0.43 + fp));
      for (int i = 0; i < 8; i++) { float u = (float(i) + 0.5) * st / uHin.z; a = uFlap.w * (1.0 - u) + uFlap.x * gl * (0.5 + 0.7 * u) * sin(w0 - u * uFlap.z * 2.0); q += vec2(cos(a), sin(a)) * st; }
      float h = p.y - uHin.y; p.x = sx * (q.x - sin(a) * h); p.y = uHin.y + q.y + cos(a) * h; n = vec3(n.x * cos(a) - sx * n.y * sin(a), n.y * cos(a) + sx * n.x * sin(a), n.z);
      p.y += min(p.z - uHin.w, 0.0) * 0.32 * gl * uFlap.x * cos(w0 - uFlap.z) * smoothstep(0.0, 0.5, d / uHin.z); } }
  else if (l == 2) { float a = sin(T * 1.3 + (p.x > 0.0 ? 0.0 : 1.6)); p.y += w * 0.05 * a; p.x += sign(p.x) * w * 0.03 * a; }
  else if (l == 3) { p.z += w * 0.2 * sin(T * 1.7 + ph); p.y += w * 0.09 * cos(T * 1.7 + ph); }
  else if (l == 5) p.xy += w * uHair * vec2(sin(T * 2.7 + p.z * 1.9 + ph * 5.0), cos(T * 2.3 + p.z * 1.5 + ph * 3.7));
  else if (l == 6) p.xy += w * vec2(0.24, 0.34) * sin(T * vec2(1.7, 2.1) + p.z * 2.4 + ph);
  else if (l == 7) p.xy += w * vec2(0.34, 0.2) * sin(T * vec2(2.2, 1.7) + p.z * 1.3 + ph * 0.3);
  else if (l == 8) p += vec3(sin(T * 0.9) * 0.3, cos(T * 1.4) * 0.22, sin(T * 0.7) * 0.4);
  vec3 f, c; float s = uSp.x - p.z, ro = 0.0;
  if (uFlock > 0) { f = normalize(uFw + vec3(0.0, 0.08 * sin(T * 0.9), 0.0)); c = uS[gl_InstanceID].xyz - f * s * uSp.z; ro = 0.14 * sin(T * 0.6 + fp * 3.0); }
  else { float k = s / uSp.y; c = spine(k, f); int i = int(clamp(k, 0.0, uSp.w - 1.001)); ro = mix(uS[i].w, uS[i + 1].w, clamp(k - float(i), 0.0, 1.0)); }
  vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), f)), Y = cross(f, X), x = X * cos(ro) + Y * sin(ro), y = Y * cos(ro) - X * sin(ro);
  vP = c + (x * p.x + y * p.y) * uSp.z; vN = x * n.x + y * n.y + f * n.z; vE.y = s; gl_Position = uVP * vec4(vP, 1.0); ${TH_FAR}
}`;
const FS_THU = `#version 300 es
precision highp float; precision highp int;
in vec3 vN, vP, vQ, vO; in vec2 vU; in vec4 vE; flat in int vM; uniform vec3 uCam, uAmb, uGnd, uKey, uKeyC, uFlD, uRim, uMist; uniform float uFl, uT, uVis, uVeil; uniform int uK, uPass; uniform sampler2D uTex, uNoi; out vec4 oCol;
float n2(vec2 u) { return texture(uNoi, u).a; }
float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// overlapping scales: x how near its rim (0..1), y 0 at the root, 1 at the free end, z its own number
vec3 scl(vec2 u) { float j = ceil((u.y - 0.62) * 2.0); for (int i = 0; i < 4; i++) { float o = mod(j, 2.0) * 0.5, c = floor(u.x - o + 0.5) + o; vec2 q = vec2((u.x - c) / 0.56, (u.y - j * 0.5) / 0.62); float d = length(q); if (d < 1.0) return vec3(d, q.y * 0.5 + 0.5, hs(vec2(c, j))); j += 1.0; } return vec3(1.0, 0.0, 0.5); }
vec3 bump(vec3 n, float h, float k) { vec3 a = dFdx(vP), b = dFdy(vP), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - k * g + 1e-7 * n); }
float fil(float v) { return 1.0 - smoothstep(0.7, 2.4, fwidth(v)); }   // fades a stripe pattern before it gets finer than the picture
vec2 side(vec3 q, vec3 a) { return a.x > max(a.y, a.z) ? vec2(q.y, -q.z) : a.y > a.z ? vec2(q.x, -q.z) : vec2(q.x, -q.y); }
void main() {
  vec3 V = uCam - vP; float D = length(V), fa = smoothstep(500.0, 1900.0, D); V /= D; vec3 n = normalize(vN), gold = vec3(1.0, 0.7, 0.26); int m = vM; float t = vU.y, x = vU.x * 2.0 - 1.0, ph = vE.z, ao = vE.x, cut = 9.0, cv = 1.0;
  if (m == 11) { float hw = smoothstep(-0.03, 0.22, t) * sqrt(max(0.0, 1.0 - pow(max(0.0, (t - 0.68) / 0.32), 2.0))); hw *= 1.0 - 0.12 * smoothstep(0.5, 0.9, n2(vec2(t * 0.35 + x * 0.1, ph * 0.13))); cut = hw - abs(x); }
  if (m == 10) { float e = length(vec2(x * 1.02, (t - 0.925) * 13.0)), st = 0.34 + 0.3 * n2(vec2(t * 2.2 - abs(x) * 0.12, ph * 0.11 + sign(x) * 0.3)); st *= smoothstep(-0.01, 0.06, t); cut = max(st - abs(x), 0.96 - e); }
  if (cut < 9.0) { cv = clamp(cut / max(fwidth(cut), 1e-4) + 0.5, 0.0, 1.0); if (cv < (uPass == 0 ? 0.5 : 0.02)) discard; }
  if (uPass == 0) { oCol = vec4(0.0); return; }
  if (dot(n, V) < 0.0) n = -n;
  vec3 al = vec3(0.4), em = vec3(0.0); float gs = 0.35, sh = 26.0;
  if (m == 0) {
    vec2 u = vec2(vU.x * 26.0, vU.y * 10.0); float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(vU * vec2(26.0, 10.0)))), be = min(vU.x, 1.0 - vU.x), tp = 1.0 - abs(vU.x - 0.5) * 2.0; vec3 s = scl(u); float rim = smoothstep(0.66, 0.98, s.x) * fd;
    vec3 c = mix(vec3(0.05, 0.36, 0.25), vec3(0.02, 0.2, 0.2), smoothstep(0.45, 1.0, tp)); c *= 0.62 + 0.66 * mix(0.5, s.z, fd) + 0.3 * (s.y - 0.5) * fd; c = mix(c, gold * vec3(0.95, 0.82, 0.6), rim * 0.62 + 0.16 * (1.0 - fd));
    float b = smoothstep(0.135, 0.11, be), y = fract(vU.y * 10.0 / 1.9); vec3 cb = mix(vec3(0.92, 0.7, 0.4), vec3(0.5, 0.26, 0.1), smoothstep(0.7, 1.0, y) + 0.3 * smoothstep(0.12, 0.0, y)); al = mix(c, cb, b);
    n = bump(n, mix((1.0 - s.x * s.x) * 0.6 + s.y * 0.7, 1.0 - y * y, b), 2.6 * fd); gs = 0.75; sh = 34.0; float wv = pow(0.5 + 0.5 * sin(vE.y * 2.1 - uT * 2.4), 12.0); em = gold * (rim * (0.13 + 0.9 * wv) + (0.05 + 0.5 * fa) * wv) * (1.0 - b) + mix(c, cb * 0.6, b) * (0.14 + 0.75 * fa);
  } else if (m == 1) {
    vec2 u = side(vQ, abs(vO)) * 12.0; float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(u))), h = vE.y < 1.75 ? 0.45 : 1.0; vec3 s = scl(u); float rim = smoothstep(0.7, 0.98, s.x) * fd * h, no = n2(vQ.zy * 0.22 + vQ.x * 0.1);
    vec3 c = mix(vec3(0.03, 0.24, 0.2), vec3(0.09, 0.42, 0.28), no) * (0.7 + 0.5 * mix(0.5, s.z, fd * h)); c = mix(c, gold * vec3(0.9, 0.78, 0.55), rim * 0.55); if (h < 1.0) { float g = smoothstep(0.34, 0.75, ao) * smoothstep(0.2, 1.0, n.y * 0.5 + 0.5); c = mix(vec3(0.3, 0.09, 0.05), c, smoothstep(0.12, 0.42, ao)); c = mix(c, gold * vec3(0.8, 0.66, 0.42), 0.34 * smoothstep(0.7, 1.0, ao) * smoothstep(0.55, 0.95, no + 0.2 * g)); }
    al = c; n = bump(n, (1.0 - s.x * s.x) * h + no * 1.6, 2.2 * fd); gs = 0.6; em = c * 0.12 + gold * rim * 0.1;
  } else if (m == 2) { float g = n2(vec2(vE.y * 1.3, vQ.y * 1.9)); al = mix(vec3(0.62, 0.42, 0.18), vec3(1.0, 0.9, 0.66), 0.35 + 0.65 * g); gs = 0.7; sh = 50.0; em = al * 0.14; if (uK == 1) { al = vec3(1.0, 0.66, 0.16); em = al * 0.3; } if (uK == 3) { al = vec3(1.0, 0.68, 0.22); em = al * 0.28; } }
  else if (m == 3) { float k = min(t, 1.0), w = vU.x * 34.0 + n2(vec2(vU.x * 0.7, t * 0.22 + ph)) * 5.0, st = 1.0 + 0.24 * sin(w) * fil(w) + 0.22 * (hs(vec2(floor(ph * 7.0), 1.0)) - 0.5); al = mix(vec3(0.5, 0.045, 0.02), vec3(0.95, 0.3, 0.05), smoothstep(0.0, 0.5, k)); al = mix(al, vec3(1.0, 0.72, 0.25), smoothstep(0.42, 1.0, k)) * st; em = al * (0.2 + 0.4 * k * (0.6 + 0.4 * sin(uT * 2.2 - vE.y * 2.0 + ph))); gs = 0.35; sh = 14.0; }
  else if (m == 4) { float r = length(vU); vec3 i = mix(vec3(1.0, 0.86, 0.3), vec3(1.0, 0.36, 0.05), smoothstep(0.15, 0.85, r)); float pu = uK == 0 ? smoothstep(0.03, 0.0, abs(vU.x) - 0.17 * (1.0 - vU.y * vU.y * 1.5)) : smoothstep(0.42, 0.36, r); al = i * (1.0 - pu) * smoothstep(1.0, 0.86, r); em = al * (uK == 0 ? 2.3 : uK == 1 ? 1.5 : 0.7); gs = 1.4; sh = 90.0; }
  else if (m == 5) { al = mix(vec3(0.34, 0.03, 0.02), vec3(0.85, 0.2, 0.14), ao); em = vec3(1.0, 0.3, 0.06) * (0.12 + 0.75 * (1.0 - ao) * (0.7 + 0.3 * sin(uT * 3.0))); gs = 0.7; }
  else if (m == 6) { float g = n2(vQ.xy * 1.4 + uT * 0.03) + 0.5 * n2(vQ.zy * 2.6 - uT * 0.05); al = vec3(1.0); em = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.98, 0.86), smoothstep(0.5, 1.0, g)) * (1.15 + 0.5 * pow(max(dot(n, V), 0.0), 2.0)); }
  else if (m == 9) { vec2 u = side(vQ, abs(vO)) * 17.0; float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(u))); vec3 s = scl(u); float rim = smoothstep(0.55, 0.98, s.x) * fd, ch = smoothstep(0.1, -0.2, vQ.y); vec3 c = mix(vec3(0.66, 0.05, 0.03), vec3(1.0, 0.42, 0.06), ch * 0.8 + 0.25 * s.z); al = mix(c, gold, rim * 0.65); n = bump(n, s.y + 0.4 * (1.0 - s.x), 1.4 * fd); em = al * 0.34; }
  else if (m == 11) {
    float w = t * 54.0 - abs(x) * 9.0, br = (0.92 + 0.16 * sin(w) * fil(w)) * (0.5 + 0.5 * smoothstep(0.0, 0.55, t)) * (0.86 + 0.28 * hs(vec2(floor(ph * 40.0), 2.0))), sf = smoothstep(0.09, 0.02, abs(x)) * (1.0 - t * 0.6);
    if (uK == 4) { float ln = smoothstep(0.2, 0.9, sin(t * 26.0)) * step(0.5, t) * fil(t * 26.0); al = mix(vec3(0.42, 0.24, 0.07), vec3(0.85, 0.55, 0.18), 0.2 + ln * 0.6 + sf * 0.4) * br; em = gold * (0.12 + 0.4 * ln + 0.2 * sf) * 0.5 + al * 0.55 * fa + gold * 0.12 * fa; gs = 0.9; sh = 30.0; }
    else { float q = ph < 1.0 ? 1.0 : ph < 1.99 ? 0.72 : 0.36; vec3 a = vec3(0.72, 0.04, 0.02), b = vec3(1.0, 0.4, 0.04), c = vec3(1.0, 0.82, 0.3); al = mix(a, mix(b, c, smoothstep(0.55, 1.0, t)), smoothstep(0.1, 0.75, t) * q); if (ph > 1.99) al = mix(al, c, smoothstep(0.74, 0.95, t) * 0.55); al *= br; al += c * sf * 0.35; em = al * (0.32 + 0.5 * smoothstep(0.35, 1.0, t) * q); }
  } else if (m == 10) { float e = length(vec2(x * 1.02, (t - 0.925) * 13.0)), k = smoothstep(0.0, 0.8, t); vec3 a = mix(vec3(0.85, 0.08, 0.02), mix(vec3(1.0, 0.5, 0.06), vec3(0.95, 0.85, 0.3), k), smoothstep(0.0, 0.35, t)); { float w = t * 230.0 - abs(x) * 14.0; al = a * (0.85 + 0.2 * sin(w) * fil(w)) * (1.1 - 0.7 * smoothstep(0.1, 0.62, abs(x))); } al += gold * smoothstep(0.07, 0.0, abs(x)) * 0.5; em = al * (0.4 + 0.25 * sin(uT * 2.0 - t * 9.0 + ph));
    if (e < 0.96) { al = e < 0.26 ? vec3(0.03, 0.05, 0.2) : e < 0.5 ? vec3(0.05, 0.75, 0.7) : e < 0.74 ? vec3(1.0, 0.66, 0.12) : vec3(0.8, 0.12, 0.03); em = al * (e < 0.74 && e > 0.26 ? 0.95 : 0.35); } }
  else if (m == 12) { vec2 u = vec2(vQ.z, vQ.y); float p = n2(vQ.zy * 0.9 + vQ.x), ci = length(fract(u * vec2(7.0, 7.0)) - 0.5), ln = (smoothstep(0.06, 0.03, abs(ci - 0.33)) + smoothstep(0.12, 0.07, ci)) * (1.0 - smoothstep(0.1, 0.4, length(fwidth(u)) * 7.0)); al = mix(vec3(0.5, 0.29, 0.09), vec3(0.16, 0.4, 0.32), smoothstep(0.62, 0.85, p)); al = mix(al, vec3(0.95, 0.66, 0.26), ln * 0.6); em = gold * ln * 0.3 + al * (0.14 + 0.5 * fa) + gold * 0.16 * fa; gs = 1.0; sh = 36.0; }
  else if (m == 13) { vec2 q = vec2(fract(vU.x) - 0.5, vU.y); al = vec3(0.46, 0.42, 0.35) * (0.6 + 0.6 * n2(vQ.xy * 5.0 + vQ.z * 3.0)); gs = 0.1; if (vU.y >= 0.0) { float a = max(abs(q.x) - 0.21, max(q.y - 0.5, 0.0) > 0.0 ? length(vec2(q.x, q.y - 0.5)) - 0.21 : -1.0); if (a < 0.0 && q.y > 0.06) { al = vec3(0.05); em = vec3(1.0, 0.62, 0.2) * (1.5 + 0.3 * sin(uT * 5.0 + vU.x * 9.0)); } } em += al * 0.12; }
  else if (m == 14) { al = vec3(0.7, 0.9, 1.0); em = vec3(0.5, 0.85, 1.0) * (1.5 + 0.4 * sin(uT * 4.0 - vQ.x * 20.0)); gs = 1.5; sh = 80.0; }
  else if (m == 8) { vec3 c = texture(uTex, vU).rgb; float lu = dot(c, vec3(0.3, 0.59, 0.11));
    if (uK == 2) { al = mix(vec3(0.05, 0.14, 0.24), vec3(0.42, 0.62, 0.74), smoothstep(0.1, 0.75, lu)); vec2 u = vec2(vQ.z * 7.0, vQ.y * 9.0 + sign(vQ.x) * 31.0), i = floor(u); float g = hs(i), d = length(fract(u) - 0.5 - 0.3 * vec2(hs(i + 3.1) - 0.5, hs(i + 7.7) - 0.5)), wv = pow(0.5 + 0.5 * sin(vQ.z * 3.2 + uT * 1.5), 6.0), sp = smoothstep(0.24 * g, 0.03, d) * step(0.45, g) * smoothstep(-0.32, -0.05, vQ.y);
      float ed = smoothstep(0.03, 0.0, abs(vQ.y - 0.02 - 0.05 * sin(vQ.z * 5.0))); em = vec3(0.25, 0.85, 1.0) * (sp * (0.55 + 1.5 * wv) + ed * step(vE.w, 0.01) * (0.12 + 0.8 * wv)) + al * 0.16; gs = 0.7; sh = 40.0; }
    else { vec2 h = vec2(vQ.x, vQ.z + 0.09) * 6.6; h.x *= 0.95; vec2 g1 = vec2(1.0, 1.732), a1 = mod(h, g1) - g1 * 0.5, b1 = mod(h - g1 * 0.5, g1) - g1 * 0.5, q = abs(dot(a1, a1) < dot(b1, b1) ? a1 : b1); float hx = 0.5 - max(q.x, dot(q, vec2(0.5, 0.866))), shl = step(vE.w, 0.02) * smoothstep(0.02, 0.1, vQ.y) * smoothstep(0.34, 0.24, vQ.z), se = max(smoothstep(0.07, 0.02, hx), 0.45 * smoothstep(0.06, 0.03, abs(hx - 0.2)));
      c = mix(c, c * (0.72 + 0.5 * hs(floor(h * 0.5 + 9.0))), shl); lu = mix(lu, lu * 0.75, shl); float wv = pow(0.5 + 0.5 * sin(length(vQ.xz) * 17.0 - uT * 1.9), 5.0); al = mix(c * vec3(1.15, 0.86, 0.46), vec3(1.0, 0.7, 0.22) * (0.3 + 0.75 * lu), 0.6) * (1.0 - 0.5 * se * shl); em = gold * (se * shl * (0.22 + 0.9 * wv) + 0.1 * al.g) + al * 0.14; gs = 0.7; } }
  float nk = max(dot(n, uKey), 0.0), nf = max(dot(n, uFlD), 0.0), fr = pow(1.0 - max(dot(n, V), 0.0), 3.0), oc = 0.35 + 0.65 * ao;
  vec3 li = mix(uGnd, uAmb, n.y * 0.5 + 0.5) * oc + uKeyC * nk + vec3(0.86, 0.92, 1.1) * uFl * (nf * 1.15 + 0.22 * oc), c = al * li;
  float sk = pow(max(dot(n, normalize(uKey + V)), 0.0), sh), sf = pow(max(dot(n, normalize(uFlD + V)), 0.0), sh); c += gs * (uKeyC * sk + vec3(0.9, 0.95, 1.1) * uFl * sf * 1.5) * mix(vec3(1.0), al, 0.4) + uRim * fr * oc * (0.3 + 0.5 * fa + 1.1 * uFl) + em;
  float v = uVis; if (uVeil > 0.0) { float a = n2(vP.xz * 0.00042 + vP.y * 0.0007 + uT * 0.004) * 0.7 + n2(vP.zy * 0.0013 - uT * 0.006) * 0.3; v *= mix(1.0, smoothstep(0.34, 0.6, a), uVeil); }   // far off it swims in the clouds
  c = mix(uMist * (1.0 + uFl * 1.6), c, 0.35 + 0.65 * v); float mx = max(c.r, max(c.g, c.b)); if (mx > 1.0) c *= (1.0 + (mx - 1.0) * 0.22) / mx; oCol = vec4(c, clamp(v * 1.15, 0.0, 1.0) * cv);   // held down near 1: brighter than that its outline turns to steps
}`;
// clouds it drags along (uKi 0) and sparks it leaves behind (1)
const VS_THM = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec4 uS[${TH_N}], uSp; uniform vec3 uFar, uRi, uUp; uniform vec4 uA; uniform float uT; uniform int uKi; out vec2 vQ; out vec4 vR;
${TH_CR}
float h1(float n) { return fract(sin(n * 91.345 + 3.7) * 4745.5453); }
void main() {
  float i = float(gl_InstanceID), a = h1(i), b = h1(i + 37.0), c = h1(i + 71.0), e = h1(i + 113.0), ag, k, sz, al, r; vec3 f;
  if (uKi == 0) { ag = 0.0; k = (i + b) / uA.x * (uSp.w - 1.0) * 1.08; sz = uA.y * (0.7 + 0.8 * c); al = 0.55 + 0.45 * sin(uT * 0.5 + e * 6.3); r = uA.z * (0.5 + 1.2 * a); }
  else { ag = fract(a + uT * (0.16 + 0.1 * c)); k = (0.02 + b * 0.55 + ag * 0.9) * (uSp.w - 1.0); sz = uA.y * (0.35 + e) * (1.0 - ag * 0.6); al = smoothstep(0.0, 0.05, ag) * (1.0 - ag) * (0.6 + 0.4 * sin(uT * (9.0 + 8.0 * c) + e * 20.0)); r = uA.z * (0.3 + 1.2 * e) * (1.0 + ag); }
  vec3 p = spine(k, f), X = normalize(cross(vec3(0.0, 1.0, 0.0), f)), Y = cross(f, X); float an = e * 6.283 + a * 3.0 + uT * 0.12;
  p += (X * cos(an) + Y * sin(an) * 0.75) * r; if (uKi == 1) p += vec3(sin(uT * 0.7 + a * 30.0) * 26.0 * ag, -150.0 * ag * ag * uA.w, cos(uT * 0.6 + c * 30.0) * 26.0 * ag);
  p += (uRi * aQ.x + uUp * aQ.y) * sz; vQ = aQ; vR = vec4(al, a, c, e); gl_Position = uVP * vec4(p, 1.0); ${TH_FAR}
}`;
const FS_THM = `#version 300 es
precision highp float; precision highp int;
in vec2 vQ; in vec4 vR; uniform vec3 uC; uniform float uT, uVis; uniform int uKi; uniform sampler2D uNoi; out vec4 oCol;
void main() { float r = dot(vQ, vQ); if (uKi == 1) { oCol = vec4(uC, exp(-r * 6.0) * smoothstep(1.0, 0.7, r) * vR.x * uVis); return; }
  vec2 u = vQ * 0.085 + vR.yz * 7.0 + vec2(uT * 0.006, 0.0); float a = texture(uNoi, u).a * 0.65 + texture(uNoi, u * 2.7 + 0.3).a * 0.35; oCol = vec4(uC * (0.82 + 0.4 * a), smoothstep(0.42, 0.78, a + 0.3 * (1.0 - r) - 0.12) * smoothstep(1.0, 0.25, r) * 0.5 * vR.x * uVis); }`;

/* ---------- draw: the models ---------- */
function thuInit() {
  if (THQ.P || !THQ.ok) return THQ.ok; try { THQ.P = glProgram(VS_THU, FS_THU); THQ.F = glProgram(VS_THM, FS_THM); } catch (e) { THQ.ok = false; console.error('thần thú: ' + e); } return THQ.ok;
}
const thuData = () => { if (typeof TTD !== 'undefined') return TTD; if (!THQ.ask && typeof BOOT !== 'undefined') { THQ.ask = true; BOOT.more('thanthudata'); } return null; };
function thuMesh(k) {
  if (THQ.M[k]) return THQ.M[k]; const T = thuData(), D = T && T[k]; if (!D) return null; const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b64Arr(D.v, Uint8Array), gl.STATIC_DRAW); for (const [i, n, t, q, o] of [[0, 3, gl.SHORT, true, 0], [1, 2, gl.UNSIGNED_BYTE, false, 6], [2, 4, gl.BYTE, true, 8], [3, 2, gl.SHORT, true, 12], [4, 2, gl.UNSIGNED_BYTE, false, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, q, 20, o); }
  const a = b64Arr(D.i, Uint16Array), b = b64Arr(D.j, Uint16Array), I = new Uint16Array(a.length + b.length); I.set(a); I.set(b, a.length); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  const M = THQ.M[k] = { vao, n: a.length, lo: b.length, D, tex: null }; if (D.tex) { const im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0); M.tex = glTex(im, true, true); }; im.src = D.tex; } return M;
}
function thDraw(mir) {
  const O = THU.on; if (!O || mir || !O.sp || O.vis <= 0.004 || CV.in || TR.dark || !thuInit()) return; const M = thuMesh(O.k); if (!M || M.D.tex && !M.tex) return;
  const K = O.K, D = M.D, T = O.T0 + O.t, pr = R3.proj, far = R3.fog[1] + 200, fl = Math.max(TV.fl, (G.flash || 0) * 0.6), near = O.dist < 1500 && GFX.level !== 'low', veil = smoothstep(800, 2600, O.dist) * 0.62, fog = TV.fogB ? mix3(R3.fogCol, TV.fogB, 0.5) : R3.fogCol, u3 = (u, c) => gl.uniform3f(u, c[0], c[1], c[2]);
  let P = useProg(THQ.P), u = P.u; gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, TV.noi); gl.uniform1i(u.uNoi, 11); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, M.tex || R3.white); gl.uniform1i(u.uTex, 0);
  gl.uniform4fv(u.uS, THQ.S); gl.uniform4f(u.uSp, D.z0, O.ds, K.sc, TH_N); const F = K.flap; if (F) { gl.uniform4f(u.uFlap, F[0], F[1], F[2], F[3]); gl.uniform4f(u.uHin, K.hin[0], K.hin[1], K.hin[2], 0.25); } else gl.uniform4f(u.uFlap, 0, 0, 0, 0);
  gl.uniform3f(u.uFar, -pr[10], -pr[14], far); u3(u.uFw, O.fw); gl.uniform2f(u.uMu, D.m, D.us); gl.uniform1f(u.uT, T % 4000); gl.uniform1f(u.uHair, K.hair); gl.uniform1i(u.uFlock, K.flock || 0);
  const nt = R3.night; u3(u.uAmb, mul3(R3.sky, lerp(0.9, 1.75, nt))); u3(u.uGnd, mul3(R3.gnd, lerp(0.9, 3.4, nt))); u3(u.uKey, R3.sunDir); u3(u.uKeyC, mul3(R3.sunCol, lerp(1, 2.3, nt))); u3(u.uFlD, TV.flD); gl.uniform1f(u.uFl, fl); u3(u.uRim, K.rim); u3(u.uMist, fog); gl.uniform1f(u.uVis, O.vis); gl.uniform1f(u.uVeil, veil); gl.uniform1i(u.uK, THU_O.indexOf(O.k));
  const go = () => { const n = near ? M.n : M.lo, at = near ? 0 : M.n * 2; if (K.flock) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at, K.flock); else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at); R3.calls++; };
  gl.bindVertexArray(M.vao); gl.depthMask(true); gl.colorMask(false, false, false, false); gl.uniform1i(u.uPass, 0); go(); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.uPass, 1); go(); gl.depthMask(false);
  if (!K.flock && TV.quad) {
    P = useProg(THQ.F); u = P.u; gl.uniform1i(u.uNoi, 11); gl.uniform4fv(u.uS, THQ.S); gl.uniform4f(u.uSp, D.z0, O.ds, K.sc, TH_N); gl.uniform3f(u.uFar, -pr[10], -pr[14], far); u3(u.uRi, R3.right); u3(u.uUp, R3.up); gl.uniform1f(u.uT, T % 4000); gl.uniform1f(u.uVis, O.vis); gl.bindVertexArray(TV.quad); const lw = GFX.level === 'low' ? 0.5 : 1;
    const m = K.mist, s = K.spark; gl.uniform1i(u.uKi, 0); gl.uniform1f(u.uVis, O.vis * lerp(1, 0.6, smoothstep(700, 2200, O.dist))); gl.uniform4f(u.uA, m[0] * lw, m[1], K.r * K.sc, 0); gl.uniform3f(u.uC, fog[0] * 1.3 + 0.045 + fl * 0.34, fog[1] * 1.3 + 0.053 + fl * 0.37, fog[2] * 1.3 + 0.075 + fl * 0.44); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m[0] * lw | 0);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.uniform1i(u.uKi, 1); gl.uniform1f(u.uVis, O.vis); gl.uniform4f(u.uA, s[0] * lw, s[1], K.r * K.sc, O.k === 'caong' ? 0.2 : 1); gl.uniform3f(u.uC, s[2] * 1.7, s[3] * 1.7, s[4] * 1.7); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s[0] * lw | 0); R3.calls += 2;
  }
  gl.disable(gl.BLEND);
}
// the keepsake that falls, turning, under a beam of light (from honDraw's row of small things in 6zz-thuyen.js)
function thuDropDraw() {
  const d = THU.drop; if (!d || dist2(d.x, d.y, P.x, P.y) > 1600 * 1600) return; if (!PM.thuRel) { const g = new Geo(), c = [1, 1, 1]; for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU, q = w => [Math.sin(w) * 1.5, Math.cos(w) * (Math.cos(w) < 0 ? 2.5 : 1.7), 0]; g.tri(...(s > 0 ? [[0, 0, 0.6], q(b), q(a)] : [[0, 0, -0.6], q(a), q(b)]), c); } PM.thuRel = glInst(g, 2); }
  const c = THU_K[d.k].col, f = 0.75 + 0.25 * Math.sin(G.t * 3); instPush(PM.thuRel, d.x, d.z + 5 + Math.sin(G.t * 1.6) * 0.8, d.y, G.t * 1.5, 0, 0, 1.5, c[0], c[1], c[2], 1.1); qPush(QB.beam, d.x, d.z, d.y, 9, d.x, d.z + 420, d.y, AT.beam, c[0], c[1], c[2], 0.75 * f); qPush(QB.beam, d.x, d.z, d.y, 26, d.x, d.z + 420, d.y, AT.beam, c[0], c[1], c[2], 0.2 * f);
}

/* ---------- the way it flies ---------- */
// from the points of K.way (ahead of the player's eyes, to one side, up) a line with a point every TH_ST units, well above hills and roofs
function thuWay(O) {
  const K = O.K, ca = Math.cos(O.a), sa = Math.sin(O.a), g = groundZ(P.x, P.y) + (P.ez || 0), C = K.way.map(([f, r, h]) => { const x = P.x + f * ca - r * O.s * sa, y = P.y + f * sa + r * O.s * ca; let top = 0; const w = K.flock ? 260 : 170, m = K.flock ? 2 : 1; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) top = Math.max(top, heightAt(x + i * w, y + j * w), groundZ(x + i * w, y + j * w)); return [x, Math.max(g + h, top + 130), y]; });
  for (let i = 1; i < C.length - 1; i++) C[i][1] = Math.max(C[i][1], (C[i - 1][1] + C[i + 1][1]) / 2 - 190);
  const at = (i, t) => { const n = C.length - 1, a = C[Math.max(0, i - 1)], b = C[i], c = C[i + 1], d = C[Math.min(n, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
  const Q = [C[0]]; let p = C[0], q = 0; for (let i = 0; i < C.length - 1; i++) for (let j = 1; j <= 90; j++) { const r = at(i, j / 90); let l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); while (q + l >= TH_ST) { const t = (TH_ST - q) / l; p = [lerp(p[0], r[0], t), lerp(p[1], r[1], t), lerp(p[2], r[2], t)]; Q.push(p); l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); q = 0; } q += l; p = r; }
  O.Q = Q; O.len = (Q.length - 1) * TH_ST;
}
// where the head is after d units of it, weaving
function thuPos(O, d, o) {
  const Q = O.Q, K = O.K, i = clamp(Math.floor(d / TH_ST), 0, Q.length - 2), t = d / TH_ST - i, a = Q[i], b = Q[i + 1], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1, w = d / K.wl * TAU, s = K.wa * Math.sin(w) + K.wa * 0.3 * Math.sin(w * 1.7 + 1);
  o[0] = a[0] + x * t - z / l * s + O.ox; o[1] = a[1] + (b[1] - a[1]) * t + K.wb * Math.sin(w * 1.27 + 0.8); o[2] = a[2] + z * t + x / l * s + O.oy; return o;
}
const _tA = [0, 0, 0], _tB = [0, 0, 0], _tC = [0, 0, 0];
function thuSpine(O) {
  const K = O.K, D = TTD[O.k], L = D.len * K.sc, S = THQ.S, N = TH_N, sg = L * 1.01 / (N - 1), T = O.T0 + O.t; O.ds = sg / K.sc; const put = (i, p) => { S[i * 4] = p[0]; S[i * 4 + 1] = p[1]; S[i * 4 + 2] = p[2]; S[i * 4 + 3] = 0; }, h = thuPos(O, O.d, _tA);
  if (K.stiff) {   // a stiff body: along the line from where it was to where it is; a flock: a wedge of birds
    const b = thuPos(O, O.d - Math.max(L, 260), _tB), f = v3n([h[0] - b[0], (h[1] - b[1]) * 0.7, h[2] - b[2]]); O.fw = f;
    if (K.flock) { const r = Math.hypot(f[0], f[2]) || 1, sx = -f[2] / r, sz = f[0] / r; for (let i = 0; i < K.flock; i++) { const k = (i + 1) >> 1, s = i & 1 ? 1 : -1, e = i * 2.4, q = thuPos(O, O.d - k * K.sc * 1.75 - Math.sin(e) * 16, _tB), w = s * k * K.sc * 1.6 + Math.sin(T * 0.4 + e) * 12; S[i * 4] = q[0] + sx * w; S[i * 4 + 1] = q[1] + Math.sin(T * 0.7 + e * 1.3) * 9 + k * 2; S[i * 4 + 2] = q[2] + sz * w; S[i * 4 + 3] = i ? 0.4 + (e % 1.7) : 0; } return; }
    const g = thuPos(O, O.d + 240, _tC), tu = (f[2] * (g[0] - h[0]) - f[0] * (g[2] - h[2])) / 240; for (let i = 0; i < N; i++) { put(i, [h[0] - f[0] * sg * i, h[1] - f[1] * sg * i, h[2] - f[2] * sg * i]); S[i * 4 + 3] = clamp(tu * K.bank / 300, -0.5, 0.5); } return;
  }
  put(0, h); let p = h.slice(), q = O.d, k = 1, ac = 0; const st = sg / 3; for (let n = 0; n < 400 && k < N; n++) { q -= st; const r = thuPos(O, q, _tB); let l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); while (ac + l >= sg && k < N) { const t = (sg - ac) / l; p = [lerp(p[0], r[0], t), lerp(p[1], r[1], t), lerp(p[2], r[2], t)]; put(k++, p); l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); ac = 0; } ac += l; p = [r[0], r[1], r[2]]; }
  while (k < N) put(k++, p); O.fw = v3n([S[0] - S[8], S[1] - S[9], S[2] - S[10]]);
  for (let i = 1; i < N - 1; i++) { const a = i * 4, ax = S[a - 4] - S[a], az = S[a - 2] - S[a + 2], bx = S[a] - S[a + 4], bz = S[a + 2] - S[a + 6]; S[a + 3] = clamp((az * bx - ax * bz) / (sg * sg * sg) * K.bank, -0.75, 0.75); } S[3] = S[7]; S[N * 4 - 1] = S[N * 4 - 5];
  if (K.beat) for (let i = 0; i < N; i++) { const u = i / (N - 1); S[i * 4 + 1] += K.sc * K.beat[0] * (u * u - 0.12) * Math.sin(T * K.beat[1] * TAU - u * 2.7); }
}

/* ---------- running ---------- */
function thuStart(k, hard) {
  if (!THU_K[k] || !thuData()) return null; const w = R3.fwd || [1, 0, 0], a = P.car ? P.a : Math.atan2(w[2], w[0]), O = { k, K: THU_K[k], t: 0, T0: Math.random() * 60, d: 0, a: a + rr(-0.12, 0.12), s: Math.random() < 0.5 ? -1 : 1, px: P.x, py: P.y, ox: 0, oy: 0, hard: !!hard, vis: 0, dist: 9999, best: 1e9, bt: 1.2, say: 2.6, fw: [1, 0, 0], sp: false };
  thuWay(O); O.d = 60; THU.on = O; THU.seeT = 0; THU.n++; TVN.gzN = 0; thuMesh(k); thuInit(); return O;
}
function thuStop() { THU.on = null; TV.aim = null; if (TVN.gz && THU_K[TVN.gz.k]) TVN.gz = null; }
// where to look for it: its head, a little towards the middle of its body
function thuDir() { const O = THU.on; if (!O || !O.sp) return null; const S = THQ.S, e = R3.eye || [P.x, 15, P.y], m = O.K.stiff ? 0 : 20, x = S[0] * 0.7 + S[m] * 0.3 - e[0], y = S[1] * 0.7 + S[m + 1] * 0.3 - e[1], z = S[2] * 0.7 + S[m + 2] * 0.3 - e[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
const thuStorm = () => G.rain > 0.5 && G.wind > 0.5 && R3.night > 0.55;
function thuTick(dt, calm, plan, n, h) {
  thuDropTick(dt); let O = THU.on; if (O && !O.hard && !calm) { thuStop(); O = null; }
  if (!O) { if (!calm || TVN.live.length || !tvnOut() || !thuStorm()) { THU.wait = Math.max(THU.wait, 14); return; } THU.wait -= dt; if (THU.wait < 8) thuData(); if (THU.wait <= 0) { const N = THU_O.filter(k => !THU.seen[k]), L = N.length ? N : THU_O.filter(k => k !== THU.last), k = L[Math.random() * L.length | 0]; THU.wait = thuStart(k) ? rr(95, 190) : 5; THU.last = k; } return; }
  TVN.wx = 'storm'; if (O.hard) { TVN.hard = true; G.rain = Math.max(G.rain, 0.8); } if (!thuData()) return; O.t += dt; const K = O.K, L = TTD[O.k].len * K.sc;
  // it keeps up a little with whoever drives; slower as it passes close by
  O.ox += clamp((P.x - O.px - O.ox) * dt * 0.5, -260 * dt, 260 * dt); O.oy += clamp((P.y - O.py - O.oy) * dt * 0.5, -260 * dt, 260 * dt); O.d += K.v * dt * lerp(1.35, 0.8, smoothstep(2600, 900, O.dist)); thuSpine(O); O.sp = true;
  const S = THQ.S, e = R3.eye || [P.x, 15, P.y]; let nr = 1e9; for (let i = 0; i < TH_N; i += 3) { if (K.flock && i >= K.flock) break; nr = Math.min(nr, Math.hypot(S[i * 4] - e[0], S[i * 4 + 1] - e[1], S[i * 4 + 2] - e[2])); } O.dist = nr; O.vis = smoothstep(4400, 2300, nr) * smoothstep(0, 2.5, O.t);
  O.bt -= dt; if (O.bt <= 0) { O.bt = rr(3.2, 6.5); const d = thuDir(), el = Math.asin(clamp(d[1], -1, 1)), az = Math.atan2(d[2], d[0]); TV.aim = el < 1 ? [az + rr(-0.2, 0.2), clamp(el + rr(-0.05, 0.2), 0.22, 0.95)] : null; G.flash = 0.85; G.boltT = Math.max(G.boltT || 0, 5); G.thunderT = clamp(nr / 1500, 0.5, 2.4); }   // lightning behind it
  O.say -= dt; if (O.say <= 0) { O.say = rr(11, 17); const x = S[0], z = S[2]; K.say(spat(x, z, true), clamp(1.25 - nr / 3600, 0.25, 1)); if (nr < 1100 && O.k !== 'lac') cam.shake = Math.max(cam.shake || 0, O.k === 'rong' ? 2.2 : 1); }
  if (!O.told && O.t > 3.5) { O.told = 1; toast(K.ic + ' Có gì đó đang bay trong mây giông...', 4); } if (O.dist < O.best) O.best = O.dist; else if (!O.gave && O.dist > O.best + 60 && O.best < 1500) { O.gave = 1; if (!THU.rel[O.k] && !THU.drop) thuDropStart(O.k); }
  thuLook(O, dt); tvnPeds(dt, O.k); if (O.d - L > O.len || O.t > 20 && O.dist > 4600) thuStop();
}
function thuLook(O, dt) {
  if (THU.seen[O.k] || !tvnOut() || O.dist > 2700 || O.vis < 0.3) return; const d = thuDir(), w = R3.fwd; if (!d || !w || v3d(d, w) < 0.76) return; THU.seeT += dt; if (THU.seeT < 1.5) return;
  THU.seen[O.k] = 1; const n = THU_O.filter(k => THU.seen[k]).length; xpGain(O.K.xp, 'thấy ' + O.K.n.toLowerCase()); bigMsg(O.K.n.toUpperCase(), O.K.tip, '', 4.5); toast(O.K.ic + ' Ghi vào Sổ thần thú (' + n + '/' + THU_O.length + ')', 4);
}

/* ---------- what it leaves ---------- */
function thuDropStart(k) {
  const w = R3.fwd || [1, 0, 0], a0 = Math.atan2(w[2], w[0]); for (let i = 0; i < 40; i++) { const a = a0 + (Math.random() - 0.5) * (0.8 + i * 0.12), r = rr(60, 110) + i * 4, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (solidAt(x, y) || heightAt(x, y) > groundZ(x, y) + 6 || groundZ(x, y) < -3) continue; THU.drop = { k, x, y, z: groundZ(x, y) + 420, g: groundZ(x, y), v: 0, t: 0 }; toast('✨ ' + THU_K[k].rel + ' rơi xuống gần anh kìa, tới nhặt đi!', 5); return; }
}
function thuDropTick(dt) {
  const d = THU.drop; if (!d) return; d.t += dt; if (d.z > d.g) { d.z = Math.max(d.g, d.z - dt * 70); if (d.z === d.g) { const t = now0(); [1318, 1760, 2637].forEach((f, i) => tone(f, 1.4, 0.05, 'sine', t + i * 0.09, 0, spat(d.x, d.y))); } }
  const r = dist2(d.x, d.y, P.x, P.y); if (d.t > 150 && r > 700 * 700 || r > 2600 * 2600) { THU.drop = null; return; } if (d.z > d.g + 14 || P.car || !P.active || r > 15 * 15) return; THU.drop = null; thuGive(d.k);
}
function thuGive(k) {
  const K = THU_K[k]; THU.rel[k] = 1; const n = THU_O.filter(q => THU.rel[q]).length; G.money += 150000; sfxCash(); sfxPickup(); xpGain(60, 'nhặt ' + K.rel); bigMsg(K.rel.toUpperCase(), K.rt, '', 4.5); toast(K.ic + ' Được ' + K.rel + ' (' + n + '/' + THU_O.length + ') · ' + fmtMoney(150000), 4.5);
  if (n === THU_O.length && !THU.all) { THU.all = 1; G.money += 1000000; xpGain(300, 'đủ 5 báu vật'); setTimeout(() => bigMsg('NGƯỜI CỦA TRỜI', 'Đủ năm báu vật đêm giông · thưởng ' + fmtMoney(1000000), '', 5.5), 4600); }
}

/* ---------- opened by hand, notebook ---------- */
function thuOpen(k) {
  const w = tvnFree(); if (w) { toast(w, 3.5); return false; } if (!thuData()) { toast('Đang tải thần thú, đợi vài giây rồi bấm lại nhé', 3.5); return false; } tvnStopAll(); thuStop(); fadeFlash(); const h = tvnHour(); if (h > 5 && h < 20.4) tvnSkip(21.5); G.rain = 1; G.cloud = 1; G.wind = 1; G.wet = Math.max(G.wet, 0.8); G.fog = 0.1; TV.first = true;
  const O = thuStart(k, true); if (!O) return false; TVN.wx = G.skyWx = 'storm'; TVN.hard = G.skyHard = true; O.d = 700; TVN.gz = P.car ? null : { k, t: 8 }; return true;
}
function thuMenu() {
  const n = THU_O.filter(k => THU.seen[k]).length; thuData(); storyChoice('SINH VẬT ĐÊM GIÔNG', 'Đã gặp ' + n + '/' + THU_O.length + ' · chọn là trời nổi giông ngay, nhớ ngẩng lên nhìn', THU_O.map(k => THU_K[k].ic + ' ' + THU_K[k].n + (THU.seen[k] ? ' ✓' : '')).concat(['Thôi']), i => { if (THU_O[i]) thuOpen(THU_O[i]); });
}
function thuBook(L, row) {
  const n = THU_O.filter(k => THU.seen[k]).length, m = THU_O.filter(k => THU.rel[k]).length; row(L, '⛈️', 'SỔ THẦN THÚ · ' + n + '/' + THU_O.length + ' · BÁU VẬT ' + m + '/' + THU_O.length, 'Đêm giông bão chúng bay ngang trời · muốn gặp ngay: SỰ KIỆN → SINH VẬT ĐÊM GIÔNG', null);
  for (const k of THU_O) { const K = THU_K[k], s = THU.seen[k], r = THU.rel[k]; row(L, s ? K.ic : '❔', s ? K.n + ' · ĐÃ GẶP' : '???', (s ? K.tip : 'Chỉ hiện trong đêm mưa to sấm chớp') + (r ? ' · có ' + K.rel : ''), null); }
}
