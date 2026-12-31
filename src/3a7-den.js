/* ---------- Ánh đèn đường và cân sáng (G15 phần 4) ----------
   The shader has room for four point lights, far fewer than the lamps in a street. LAMPMAP is a small picture of the ground
   round the camera: how much lamp light falls on each spot and from which side. FS_LIT (lampLight) reads it, so people, cars
   and walls are lit by every lamp near them. It is made again when the camera has moved a few metres.
   Sizes and strengths: `lamps` and `light` of each level in 0-config.js. */
const LAMPMAP = { tex: null, n: 0, span: 0, x: Infinity, z: Infinity, px: null, sum: null, grid: null, count: 0, made: 0, k: 0 };
const LAMP_CELL = 256;
function lampGrid() {
  const g = new Map();
  for (const h of LAMPHALO) { const k = Math.floor(h.x / LAMP_CELL) * 4096 + Math.floor(h.z / LAMP_CELL); let a = g.get(k); if (!a) g.set(k, a = []); a.push(h); }
  LAMPMAP.grid = g; LAMPMAP.count = LAMPHALO.length;
}
// the light of one lamp on the ground: strongest under it, h³ / (h² + d²)^1.5 further out, ending softly at `reach`
function lampSplat(M, h, cfg) {
  const n = M.n, t = M.span / n, low = h.s < 24 ? 0.55 : 1, H = Math.max(30, Math.min(h.y, 156)), reach = H * cfg.reach, S = M.sum;
  const cx = (h.x - M.x) / t + n / 2 - 0.5, cz = (h.z - M.z) / t + n / 2 - 0.5, r = reach / t;
  for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(n - 1, Math.floor(cz + r)); j++)
    for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(n - 1, Math.floor(cx + r)); i++) {
      const dx = (cx - i) * t, dz = (cz - j) * t, d2 = dx * dx + dz * dz; if (d2 >= reach * reach) continue;
      const e = low * Math.pow(H * H / (H * H + d2), 1.5) * (1 - d2 / (reach * reach)), o = (j * n + i) * 4;
      S[o] += e; S[o + 1] += e * dx / H; S[o + 2] += e * dz / H; S[o + 3] += e * h.y;
    }
}
function lampMapMake(cfg) {
  const M = LAMPMAP, n = cfg.size;
  if (M.count !== LAMPHALO.length) lampGrid();
  if (M.n !== n) { M.n = n; M.px = new Uint8Array(n * n * 4); M.sum = new Float32Array(n * n * 4); }
  M.span = cfg.span; const t = M.span / n; M.x = Math.round(R3.eye[0] / t) * t; M.z = Math.round(R3.eye[2] / t) * t; M.sum.fill(0);
  const far = M.span / 2 + 156 * cfg.reach, a = v => Math.floor(v / LAMP_CELL);
  for (let i = a(M.x - far); i <= a(M.x + far); i++) for (let j = a(M.z - far); j <= a(M.z + far); j++) for (const h of M.grid.get(i * 4096 + j) || []) lampSplat(M, h, cfg);
  const S = M.sum, D = M.px;
  for (let o = 0; o < S.length; o += 4) {   // r: light from above (square root: finer steps in the dark), g b: from the side, a: height of the lamps
    const e = S[o]; D[o] = Math.min(255, Math.sqrt(e / 2) * 255); D[o + 1] = clamp(127.5 + S[o + 1] * 127.5, 0, 255); D[o + 2] = clamp(127.5 + S[o + 2] * 127.5, 0, 255); D[o + 3] = e > 0 ? Math.min(255, S[o + 3] / e / 2) : 0;
  }
  if (!M.tex) M.tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, M.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, D);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0); M.made++;
}
// once a frame, before anything lit is drawn
function lampMapTick() {
  const M = LAMPMAP, cfg = gfx().lamps;
  M.k = cfg && LAMPHALO.length && !CV.in ? cfg.power * smoothstep(0.12, 0.75, R3.night) * (1 - (R3.inn || 0)) : 0;
  if (M.k <= 0) return;
  const far = Math.max(Math.abs(R3.eye[0] - M.x), Math.abs(R3.eye[2] - M.z));
  if (!M.tex || M.n !== cfg.size || M.span !== cfg.span || far > cfg.span * 0.07 || M.count !== LAMPHALO.length) lampMapMake(cfg);
}
// the sky borrows this texture unit (tvBind), so it is bound again after it
function lampBind() { gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, LAMPMAP.k > 0 ? LAMPMAP.tex : R3.white); gl.activeTexture(gl.TEXTURE0); }
function lampUniforms(u) {
  const M = LAMPMAP; lampBind(); gl.uniform1i(u.uLampT, 13);
  if (M.k > 0) gl.uniform4f(u.uLampP, M.x, M.z, M.span, M.k); else gl.uniform4f(u.uLampP, 0, 0, 1, 0);
  gl.uniform1f(u.uSoft, Math.round((gfx().soft || 0) * eased('soft')));
}
/* Balance of sun and sky: on a clear day the sun is much stronger than the light of the sky, towards the evening it turns gold.
   Clouds, night and rooms take the change back. */
function lightBalance() {
  const c = gfx().light; if (!c || TV.zm) return;
  const k = (1 - clamp((R3.cloud || 0) * 1.2, 0, 1)) * (1 - R3.night) * (1 - (R3.inn || 0)) * (1 - TV.dusk), low = TV.dusk * (1 - clamp((R3.cloud || 0) * 1.2, 0, 1)) * (1 - R3.night * 0.6);
  R3.sunCol = mul3(R3.sunCol, lerp(1, c.sun, k)); R3.sky = mul3(R3.sky, lerp(1, c.fill, k)); R3.gnd = mul3(R3.gnd, lerp(1, c.fill, k));
  // the shade keeps the light of a bright evening sky
  if (low > 0) { const g = low * c.gold; R3.sunCol = [R3.sunCol[0] * (1 + 0.42 * g), R3.sunCol[1] * (1 + 0.1 * g), R3.sunCol[2] * (1 - 0.2 * g)]; R3.sky = [R3.sky[0] * (1 + 0.1 * g), R3.sky[1] * (1 + 0.09 * g), R3.sky[2] * (1 + 0.16 * g)]; }
}
const LAMP_GLSL = `
uniform sampler2D uLampT; uniform vec4 uLampP; uniform float uSoft;
// light of the street lamps at this point (3a7-den.js)
vec3 lampLight(vec3 p, vec3 n) {
  if (uLampP.w <= 0.0) return vec3(0.0);
  vec2 q = (p.xz - uLampP.xy) / uLampP.z + 0.5, e = min(q, 1.0 - q); float edge = smoothstep(0.0, 0.08, min(e.x, e.y));
  if (edge <= 0.0) return vec3(0.0);
  vec4 t = textureLod(uLampT, q, 0.0); float down = t.r * t.r * 2.0, H = t.a * 510.0; vec2 side = t.gb * 2.0 - 1.0;
  float near = clamp(p.y / max(H, 1.0), 0.0, 1.0), under = 1.0 - smoothstep(H * 0.8, H * 1.04, p.y);
  float k = down * (0.2 + 0.8 * max(n.y, 0.0)) + 0.92 * max(dot(n.xz, side), 0.0) + 0.11 * length(side);
  return vec3(1.0, 0.77, 0.47) * k * (1.0 + 0.7 * near) * under * edge * uLampP.w;
}
// their glint on paint, glass and wet ground: the map also knows from which side the light comes
vec3 lampGlint(vec3 p, vec3 r, float rough) {
  if (uLampP.w <= 0.0) return vec3(0.0);
  vec2 q = (p.xz - uLampP.xy) / uLampP.z + 0.5, e = min(q, 1.0 - q); if (min(e.x, e.y) <= 0.0) return vec3(0.0);
  vec4 t = textureLod(uLampT, q, 0.0); float down = t.r * t.r * 2.0; vec2 side = t.gb * 2.0 - 1.0; if (down < 0.004) return vec3(0.0);
  float d = max(dot(r, normalize(vec3(side.x, down, side.y))), 0.0), g = mix(420.0, 26.0, rough);
  return vec3(1.0, 0.8, 0.52) * (pow(d, g) * (1.7 - rough) + pow(d, g * 0.12) * 0.12) * min(1.0, sqrt(down) * 1.5) * smoothstep(0.0, 0.06, min(e.x, e.y)) * uLampP.w;
}`;
// soft shadows: the further the thing that throws the shadow, the wider its edge. Two looks at the map with a deeper
// comparison tell whether it is near (feet, cars), 4 m or 20 m away
const SOFT_GLSL = `
  if (uSoft > 0.0) {
    float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), away = 0.0, high = 0.0;
    vec2 c = vec2(cos(turn), sin(turn)); mat2 spin = mat2(c, -c.y, c.x);
    for (int i = 0; i < 4; i++) {
      vec2 o = spin * vec2(i < 2 ? 1.0 : -1.0, (i & 1) == 0 ? 1.0 : -1.0) * uShadowTx * 3.2;
      away += 0.25 - 0.25 * textureLod(uShadow, vec3(s.xy + o, z - 0.012), 0.0); high += 0.25 - 0.25 * textureLod(uShadow, vec3(s.xy + o * 1.7, z - 0.06), 0.0);
    }
    float k = uShadowK * smoothstep(0.0, 0.06, edge);
    if (high > 0.99) return 1.0 - k;   // deep in the shade of a building: nothing more to find out
    float wide = 0.85 + 1.9 * away + 4.4 * high, sum = 0.0; int taps = away + high > 0.0 ? int(uSoft) : 4; z -= (wide - 0.85) * 0.00042;
    for (int i = 0; i < 12; i++) {
      if (i >= taps) break;
      float a = float(i) * 2.3999632, r = sqrt((float(i) + 0.5) / float(taps));
      sum += textureLod(uShadow, vec3(s.xy + spin * vec2(cos(a), sin(a)) * r * wide * uShadowTx, z), 0.0);
    }
    return mix(1.0, sum / float(taps), k);
  }
`;
