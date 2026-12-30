/* =====================================================================
   3a2-hieuung.js: hiệu ứng hình ảnh lớn (giai đoạn đồ họa): nước thật (phản chiếu cảnh vật, thấy đáy chỗ nông,
   bọt sóng ven bờ), bóng tối ở góc khuất (SSAO), tia nắng xuyên qua cây và nhà.
   Cần ảnh độ sâu của khung hình: chỉ có khi khử răng cưa nhiều mẫu (mức VỪA, CAO trên máy tính). Điện thoại và mức
   THẤP: nước vẫn có sóng và phản chiếu bầu trời, không có hai hiệu ứng kia.
   ===================================================================== */
const FX = { ok: false, P_WATER: null, P_AO: null, P_BLUR: null, nor: null, depth: null, ao: null, ao2: null, w: 0, h: 0, on: true, ran: false };
const VS_WATER = `#version 300 es
layout(location=0) in vec3 aPos; uniform mat4 uVP; out vec3 vPos;
void main() { vPos = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`;
const FS_WATER = `#version 300 es
precision highp float;
in vec3 vPos; out vec4 oCol;
uniform vec3 uCam; uniform vec3 uFogCol; uniform vec2 uFog; uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uZen; uniform vec3 uHor;
uniform sampler2D uNor; uniform sampler2D uScene; uniform highp sampler2D uDepth; uniform mat4 uVP; uniform vec2 uPj; uniform vec3 uFwd; uniform vec2 uPx; uniform int uSteps; uniform float uWind; uniform float uNight; uniform float uRain; uniform sampler2D uD0; uniform vec4 uSunD; uniform vec3 uHoB; uniform float uDm; uniform vec3 uGl; uniform vec3 uGc; uniform vec3 uFogB; uniform vec2 uFogS;
float lin(float z) { return uPj.y / (z * 2.0 - 1.0 + uPj.x); }   // depth buffer to distance along the view
// the sky in the water: the same colours and clouds as FS_TROI in 3a3-troi.js, without the fine things
vec3 sky(vec3 d) {
  float y = max(d.y, 0.0), s = dot(normalize(d.xz + 1e-5), normalize(uSunD.xz + 1e-5)) * 0.5 + 0.5; s *= s; vec3 c = mix(mix(uHoB, uHor, s), uZen, 1.0 - exp(-y * 3.3));
  c += (vec3(0.95, 0.30, 0.05) * exp(-y * 7.5) * s * s + vec3(0.55, 0.23, 0.2) * exp(-y * 3.2) * s * 0.5) * uSunD.w + uSunCol * pow(max(dot(d, uSunDir), 0.0), 24.0) * 0.2 * (1.0 - uNight);
  if (uDm > 0.0) { vec4 m = texture(uD0, d.xz / ((1.0 + y) * 1.03) * 0.5 + 0.5); vec3 k = m.rgb / max(m.a, 0.004); c = c * (1.0 - m.a) + min(k * k * 2.0, vec3(4.0)) * m.a; } return c;
}
void main() {
  vec3 toP = vPos - uCam; float dist = length(toP); vec3 V = -toP / dist;
  // three layers of small waves over a slow swell, each its own way
  vec2 p = vPos.xz; float t = uTime;
  vec3 a = texture(uNor, p * 0.0052 + vec2(t * 0.013, t * 0.009)).xyz * 2.0 - 1.0, b = texture(uNor, p * 0.0131 + vec2(-t * 0.021, t * 0.017)).xyz * 2.0 - 1.0, c = texture(uNor, p * 0.039 + vec2(t * 0.045, -t * 0.038)).xyz * 2.0 - 1.0;
  float far = smoothstep(200.0, 1500.0, dist), k = (0.55 + uWind * 0.6) * (1.0 - far * 0.62);
  // At grazing angles a pixel spans several ripples. Attenuate the short
  // wavelengths first to keep the skyline reflection stable while driving.
  float spread = smoothstep(0.8,6.0,length(fwidth(p)));
  // The sheltered canal has short ripples, not the offshore swell.
  float canal=(1.0-smoothstep(380.0,490.0,abs(p.x-2665.0)))*(1.0-smoothstep(140.0,192.0,abs(p.y-3300.0)));
  k*=1.0-canal*(0.73-0.41*uRain);
  vec2 slope = a.xy*0.39 + b.xy*(0.32-0.16*spread) + c.xy*(0.235-0.22*spread);
  vec3 n = normalize(vec3(slope*k*(1.0-0.3*spread),1.0).xzy);
  float NV = max(dot(n, V), 0.02), fr = 0.02 + 0.98 * pow(1.0 - NV, 5.0); fr = min(fr, 0.82);
  // what is under it: the scene behind the water, bent by the waves, fading into blue-green with the depth
  vec3 lit = uSky * 0.75 + uSunCol * max(uSunDir.y, 0.0) * 0.8, deep = vec3(0.02, 0.17, 0.2) * lit * 1.3, body = deep; float deepH = 60.0;
  vec2 uv = gl_FragCoord.xy * uPx; float dw = dot(toP, uFwd);
  if (uSteps > 0) {
    vec2 uv2 = uv + n.xz * 0.045 * clamp(140.0 / dist, 0.15, 1.0); float dg = lin(texture(uDepth, uv2).r); if (dg < dw) { uv2 = uv; dg = lin(texture(uDepth, uv).r); }
    float h = (dg / dw - 1.0) * (uCam.y - vPos.y), len = (dg / dw - 1.0) * dist; deepH = dg > 1.0e5 ? 60.0 : max(h, 0.0);
    vec3 ab = exp(-vec3(0.105, 0.036, 0.03) * clamp(len, 0.0, 400.0)); body = mix(deep, texture(uScene, uv2).rgb * vec3(0.86, 0.97, 0.96), ab * step(0.0, h));
  }
  vec3 scat = vec3(0.03, 0.17, 0.15) * lit * pow(max(0.0, 0.5 + 0.5 * a.x), 2.0) * 0.35; body += scat * smoothstep(0.0, 12.0, deepH);
  // the mirror image: what stands on the shore (marched through the depth picture), else the sky
  vec3 R = reflect(-V, n); R.y = abs(R.y) + 0.015; R = normalize(R); vec3 rf = sky(R);
  if (uSteps > 0 && fr > 0.03) {
    vec3 q = vPos; float st = 5.0 + dist * 0.02, hit = 0.0; vec2 hu = vec2(0.0); float j = 0.45 + 0.23*a.x; q += R * st * j;
    for (int i = 0; i < uSteps; i++) {
      q += R * st; vec4 s = uVP * vec4(q, 1.0); if (s.w <= 0.0) break; vec2 u = s.xy / s.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break;
      float d = lin(texture(uDepth, u).r), e = s.w - d; if (e > 0.0 && e < st * 1.9 + 4.0) { hit = 1.0; hu = u; break; } st *= 1.23;
    }
    if (hit > 0.0) { vec2 e = smoothstep(vec2(0.0), vec2(0.1), hu) * smoothstep(vec2(0.0), vec2(0.1), 1.0 - hu); vec2 blur = uPx * vec2(0.65,1.1+spread);
      vec3 bank = textureLod(uScene,hu,0.0).rgb*0.5+(textureLod(uScene,hu-blur,0.0).rgb+textureLod(uScene,hu+blur,0.0).rgb)*0.25;
      rf = mix(rf, bank, e.x * e.y * (0.77-0.24*spread)); }
  }
  body=mix(body,lit*vec3(0.16,0.255,0.228),canal*0.65);
  vec3 col = mix(body, rf, fr*(1.0-0.24*canal));
  // the sun's glitter
  vec3 H = normalize(V + uGl); float g = pow(max(dot(n, H), 0.0), 420.0) + pow(max(dot(n, H), 0.0), 60.0) * 0.035; col += uGc * g * 3.2 * (1.0 - far * 0.5);
  // foam: a broken line that runs up and down the shore, streaks on the crests when it blows
  float fo = 0.0, nz = texture(uNor, p * 0.021 + vec2(t * 0.02, 0.0)).x * 0.6 + texture(uNor, p * 0.06 - vec2(0.0, t * 0.03)).y * 0.4;
  if (deepH < 14.0) { float w = sin(deepH * 1.15 - t * 1.5 + a.x * 2.0) * 0.5 + 0.5; fo = smoothstep(4.4, 0.4, deepH) * smoothstep(0.42, 0.62, nz + 0.12 * w) + smoothstep(0.8, 1.0, w) * smoothstep(10.0, 3.0, deepH) * smoothstep(0.5, 0.62, nz) * 0.7; }
  fo += smoothstep(0.68, 0.8, a.x * 0.5 + 0.5) * smoothstep(0.55, 0.7, nz) * uWind * 0.6 * (1.0 - far);
  col = mix(col, lit * 0.92, clamp(fo, 0.0, 0.85));
  if (uRain > 0.0) col = mix(col, uSky * 0.4, 0.18 * uRain * smoothstep(0.55, 0.9, texture(uNor, p * 0.12 + fract(t * 3.0)).x));
  float fs = dot(normalize(toP.xz + 1e-5), uFogS) * 0.5 + 0.5; oCol = vec4(mix(col, mix(uFogB, uFogCol, fs * fs), smoothstep(uFog.x, uFog.y, dist)), 1.0);
}`;
// ambient occlusion (r) and sun shafts (g) at half size, from the depth picture
const FS_AO = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 oCol; uniform highp sampler2D uDepth; uniform vec2 uPj; uniform vec2 uTan; uniform vec2 uPx; uniform vec3 uSun; uniform float uShaft; uniform int uN; uniform vec2 uRS;
uniform highp sampler2DShadow uLightDepth;
uniform mat4 uLightVP; uniform vec3 uEye, uFront, uSide, uTop, uLight;
uniform int uFogSteps; uniform vec2 uHaze;
uniform float uContact;
uniform sampler2D uDome; uniform vec3 uCover;
float lin(float z) { return uPj.y / (z * 2.0 - 1.0 + uPj.x); }
vec3 pos(vec2 u) { float d = lin(texture(uDepth, u).r); return vec3((u * 2.0 - 1.0) * uTan, 1.0) * d; }
// Integrate only the air between the eye and the first surface. The shadow
// camera is orthographic, so a single transform gives the whole ray.
float lightInAir(float z, float jitter) {
  vec2 xy = (vUV * 2.0 - 1.0) * uTan;
  vec3 ray = uFront + uSide * xy.x + uTop * xy.y;
  float reach = min(z * length(ray), uHaze.x), mu = max(dot(normalize(ray), uLight), 0.0);
  vec3 a = (uLightVP * vec4(uEye, 1.0)).xyz * 0.5 + 0.5;
  vec3 b = (uLightVP * vec4(normalize(ray) * reach, 0.0)).xyz * 0.5;
  float sum = 0.0;
  for (int i = 0; i < uFogSteps; ++i) {
    float t = (float(i) + jitter) / float(uFogSteps);
    vec3 p = a + b * t;
    vec2 edge = min(p.xy, 1.0 - p.xy);
    float vis = textureLod(uLightDepth, p, 0.0);
    sum += vis * smoothstep(0.0, 0.055, min(edge.x, edge.y)) * (1.0 - 0.6 * t);
  }
  float phase = 0.17 + mu * mu * (0.46 + 0.68 * pow(mu, 9.0));
  return sum / float(uFogSteps) * phase * (1.0 - exp(-reach * 0.0065)) * uHaze.y;
}
void main() {
  float z0 = texture(uDepth, vUV).r, rnd = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), ao = 1.0, sh = 0.0;
  if (z0 < 0.99999) {
    vec3 P = pos(vUV);
    // the surface: the flatter of the two neighbours each way
    vec3 r = pos(vUV + vec2(uPx.x, 0.0)) - P, l = P - pos(vUV - vec2(uPx.x, 0.0)), u = pos(vUV + vec2(0.0, uPx.y)) - P, d = P - pos(vUV - vec2(0.0, uPx.y));
    vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)); if (N.z > 0.0) N = -N;
    float R = uRS.x, o = 0.0, rs = clamp(R / P.z / uTan.y * 0.5, 0.004, 0.16);
    for (int i = 0; i < uN; i++) {
      float f = (float(i) + 0.5 + rnd * 0.5) / float(uN), a = float(i) * 2.3999632 + rnd * 6.2831; vec2 q = vUV + vec2(cos(a) * uTan.y / uTan.x, sin(a)) * rs * f;
      vec3 v = pos(q) - P; float dd = dot(v, v), h = dot(v, N) - 0.25 - P.z * 0.0014; o += max(h, 0.0) / (dd * 10.125 / (R * R) + 1.0) * smoothstep(R * R * 1.8, R * R * 0.5, dd);
    }
    // A second, much smaller radius under shoes, tires and furniture. The
    // existing bilateral blur removes sampling noise but respects depth edges.
    if (uContact>0.0 && P.z<205.0) {
      float contact=0.0;
      vec2 radius=clamp(1.15/(P.z*uTan),uPx*1.5,uPx*14.0);
      for(int i=0;i<4;i++) {
        float a=float(i)*1.570796+1.570796*rnd;
        vec3 d=pos(vUV+radius*vec2(cos(a),sin(a)))-P;
        float dd=dot(d,d);
        contact+=max(dot(d,N)-0.085,0.0)*(1.0-smoothstep(1.0,24.0,dd))*inversesqrt(0.1+dd);
      }
      o+=contact*uContact*(1.0-smoothstep(92.0,205.0,P.z))*float(uN)*0.098;
    }
    ao = clamp(1.0 - o * uRS.y / float(uN), 0.0, 1.0); ao = mix(ao, 1.0, smoothstep(700.0, 1500.0, P.z));
  }
  if (uFogSteps > 0) sh = lightInAir(lin(z0), rnd);
  if (uShaft > 0.0) {
    // The disc and the thin gaps between leaves are sharper than the light map.
    int n = uFogSteps > 0 ? 7 : 14;
    vec2 s = (uSun.xy - vUV) / float(n), q = vUV + s * rnd;
    float w = 1.0, rays = 0.0;
    for (int i = 0; i < n; i++) {
      if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) rays += step(0.99999, textureLod(uDepth, q, 0.0).r) * w;
      q += s; w *= 0.95;
    }
    float r = length((uSun.xy - vUV) * vec2(uTan.x / uTan.y, 1.0));
    sh += rays / float(n) * uShaft * pow(max(0.0, 1.0 - r * 0.9), 2.0);
  }
  if (uCover.z > 0.0 && sh > 0.0) sh *= 1.0 - textureLod(uDome, uCover.xy, 0.0).a * uCover.z;
  oCol = vec4(ao, sh, 0.0, 1.0);
}`;
const FS_BLUR = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 oCol; uniform sampler2D uSrc; uniform highp sampler2D uDepth; uniform vec2 uPj; uniform vec2 uDir;
float lin(float z) { return uPj.y / (z * 2.0 - 1.0 + uPj.x); }
void main() {
  float d0 = lin(texture(uDepth, vUV).r), w = 1.0, wg = 1.0; vec2 s = texture(uSrc, vUV).rg;
  for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 u = vUV + uDir * float(i); vec2 c = texture(uSrc, u).rg; float k = max(0.0, 1.0 - abs(lin(texture(uDepth, u).r) - d0) / (d0 * 0.012 + 1.0)); s.r += c.r * k; w += k; s.g += c.g; wg += 1.0; }
  oCol = vec4(s.r / w, s.g / wg, 0.0, 1.0);
}`;
function fxInit() {
  try {
    FX.P_WATER = glProgram(VS_WATER, FS_WATER); FX.P_AO = glProgram(VS_POST, FS_AO); FX.P_BLUR = glProgram(VS_POST, FS_BLUR);
    // a tile of small waves: sines that fit the tile, summed to a height, turned into slopes
    const N = 128, r = mulberry32(4711), W = []; for (let i = 0; i < 46; i++) { const f = 1 + Math.pow(r(), 1.6) * 17, a = r() * TAU, x = Math.round(Math.cos(a) * f), y = Math.round(Math.sin(a) * f), m = Math.hypot(x, y); if (m) W.push([x, y, r() * TAU, 1 / Math.pow(m, 1.05)]); }
    const px = new Uint8Array(N * N * 4), S = 1 / 5.2; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let gx = 0, gy = 0; for (const w of W) { const c = Math.cos((w[0] * i + w[1] * j) / N * TAU + w[2]) * w[3]; gx += c * w[0]; gy += c * w[1]; } const k = (i + j * N) * 4; px[k] = clamp(128 + gx * S * 127, 0, 255); px[k + 1] = clamp(128 + gy * S * 127, 0, 255); px[k + 2] = 255; px[k + 3] = 255; }
    FX.nor = gl.createTexture(); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, FX.nor); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0); FX.ok = true;
  } catch (e) { FX.ok = false; FX.err = String(e); }
}
// the depth picture and the half size buffers, made with the post-processing buffers (postSize); false: this card cannot
function fxSize(w, h) {
  fxFree(); FX.w = w; FX.h = h; if (!FX.ok || (!POST.ms && LOWEND && !PHONE_HI)) return false;
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); FX.depth = { t, f };
  gl.activeTexture(gl.TEXTURE3); FX.ao = fxTex(w >> 1, h >> 1); FX.ao2 = fxTex(w >> 1, h >> 1); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
  if (ok) { FX.resolve(gl.DEPTH_BUFFER_BIT); if (gl.getError()) { fxFree(); return false; } } else fxFree(); return ok;
}
function fxTex(w, h) {
  w = Math.max(1, w); h = Math.max(1, h); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
}
function fxFree() { for (const o of [FX.depth, FX.ao, FX.ao2]) if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } FX.depth = FX.ao = FX.ao2 = null; }
// copies the frame so far (many samples) into plain pictures
FX.resolve = bits => {
  // Without MSAA, the scene uses a single sample. Copy depth separately and reuse the first
  // half-size bloom buffer for refraction, never sample the active render target.
  const w = POST.w, h = POST.h, src = POST.ms ? POST.fboMS : POST.tex.f;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src);
  if (bits & gl.DEPTH_BUFFER_BIT) { gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FX.depth.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
  if (bits & gl.COLOR_BUFFER_BIT) { const dst = POST.ms ? POST.tex : POST.lv[0]; gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, dst.w, dst.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, src);
};
const fxDeep = () => FX.on && FX.ok && POST.active && !!FX.depth && !!gfx().fx;
// the sea, after everything solid and the sky
function fxWater(m) {
  if (!m || !boxVisible(m.min, m.max)) return; const deep = fxDeep(); let near = false;
  // is any of it in view? the eye looks at the plane: a ray through the lowest corner of the picture that goes down
  { const y = R3.fwd[1] - Math.abs(R3.up[1]) * R3.tanY - Math.abs(R3.right[1]) * R3.tanX; near = y < 0; } if (!near) return;
  if (deep) { FX.resolve(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); FX.ran = true; }
  const P = FX.P_WATER, u = P.u; useProg(P);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, deep ? (POST.ms ? POST.tex.t : POST.lv[0].t) : R3.white);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, deep ? FX.depth.t : R3.white);
  gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, FX.nor); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(u.uNor, 8); gl.uniform1i(u.uScene, 3); gl.uniform1i(u.uDepth, 7); gl.uniform1f(u.uTime, R3.time % 4000); gl.uniform3fv(u.uSunDir, R3.sunDir); gl.uniform3fv(u.uSunCol, R3.sunCol); gl.uniform3fv(u.uSky, R3.sky);
  gl.uniform3fv(u.uZen, R3.zen); gl.uniform3fv(u.uHor, R3.hor); gl.uniform2f(u.uPj, R3.proj[10], R3.proj[14]); gl.uniform3fv(u.uFwd, R3.fwd); gl.uniform2f(u.uPx, 1 / CW, 1 / CH);
  gl.uniform1i(u.uSteps, deep ? gfx().fx > 1 ? 22 : LOWEND ? 8 : 12 : 0); gl.uniform1f(u.uWind, clamp(0.25 + (R3.cloud || 0) * 0.35 + (R3.rain || 0) * 0.6, 0, 1.2)); gl.uniform1f(u.uNight, R3.night); gl.uniform1f(u.uRain, R3.rain || 0); tvWater(u);
  gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); R3.calls++; useProg(P_LIT);
}
// shade in the corners and shafts of sun: called with the finished frame resolved (postEnd)
function fxShade() {
  FX.shaded = false; if (!fxDeep()) return;
  FX.resolve(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(SKYVAO);
  const hi = gfx().fx > 1, s = TV.ok ? TV.sun : R3.sunDir, f = s[0] * R3.fwd[0] + s[1] * R3.fwd[1] + s[2] * R3.fwd[2], sx = (s[0] * R3.right[0] + s[1] * R3.right[1] + s[2] * R3.right[2]) / Math.max(f, 0.01) / R3.tanX * 0.5 + 0.5, sy = (s[0] * R3.up[0] + s[1] * R3.up[1] + s[2] * R3.up[2]) / Math.max(f, 0.01) / R3.tanY * 0.5 + 0.5;
  const daylight = CV.in || TV.zm ? 0 : smoothstep(0.005, 0.13, s[1]) * (1 - R3.night) * (1 - (R3.cloud || 0) * 0.84) * (1 - (G.fog || 0) * 0.5) * (1 - TV.ec);
  const volume = hi && daylight > 0.05 && SHADOW.k > 0.05 && f > -0.5 ? (GFX.ultra ? 20 : 11) : 0;
  const shaft = f > 0.15 ? clamp((f - 0.15) * 2.5, 0, 1) * daylight * clamp(1.5 - Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)) * 1.1, 0, 1) * (volume ? 0.43 : 1) : 0;
  let P = FX.P_AO, u = P.u; gl.useProgram(P.p); R3.prog = P; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, FX.depth.t); gl.uniform1i(u.uDepth, 7);
  gl.uniform1f(u.uContact,LOWEND || GFX.level==='low' ? 0 : 0.55+0.45*BEN_IR.weight);
  gl.uniform1i(u.uLightDepth, 2); gl.uniform1i(u.uDome, 12); gl.uniform1i(u.uFogSteps, volume);
  if (volume) {
    gl.uniformMatrix4fv(u.uLightVP, false, SHADOW.vp); gl.uniform3fv(u.uEye, R3.eye); gl.uniform3fv(u.uFront, R3.fwd);
    gl.uniform3fv(u.uSide, R3.right); gl.uniform3fv(u.uTop, R3.up); gl.uniform3fv(u.uLight, R3.sunDir);
    gl.uniform2f(u.uHaze, Math.min(390, R3.fog[1] * 0.4), daylight * (0.55 + 0.25 * TV.dusk + 0.18 * (R3.wet || 0)) * smoothstep(-0.5, 0.05, f));
  }
  const d = 0.5 / ((1 + Math.max(0, s[1])) * 1.03);
  gl.uniform3f(u.uCover, 0.5 + s[0] * d, 0.5 + s[2] * d, TV.ok ? 0.83 : 0);
  gl.uniform2f(u.uPj, R3.proj[10], R3.proj[14]); gl.uniform2f(u.uTan, R3.tanX, R3.tanY); gl.uniform2f(u.uPx, 1 / FX.w, 1 / FX.h); gl.uniform3f(u.uSun, sx, sy, 0); gl.uniform1f(u.uShaft, shaft); gl.uniform1i(u.uN, hi ? 14 : LOWEND ? 5 : 8); if (HOMES.inside && nhaCam()) gl.uniform2f(u.uRS, 7.5, 1.75); else gl.uniform2f(u.uRS, 15, 2.1);
  gl.bindFramebuffer(gl.FRAMEBUFFER, FX.ao.f); gl.viewport(0, 0, FX.ao.w, FX.ao.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
  P = FX.P_BLUR; u = P.u; gl.useProgram(P.p); R3.prog = P; gl.uniform1i(u.uDepth, 7); gl.uniform1i(u.uSrc, 3); gl.uniform2f(u.uPj, R3.proj[10], R3.proj[14]); gl.activeTexture(gl.TEXTURE3);
  for (const [a, b, x, y] of [[FX.ao, FX.ao2, 1 / FX.ao.w, 0], [FX.ao2, FX.ao, 0, 1 / FX.ao.h]]) { gl.bindTexture(gl.TEXTURE_2D, a.t); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.uniform2f(u.uDir, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  R3.calls += 3; FX.shaded = true; gl.activeTexture(gl.TEXTURE0);
}
