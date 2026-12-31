/* =====================================================================
   3w3-zombie.js: realistic zombies (3o4-zomdata.js): the skinned drawing of the people (3w-people.js) with a picture and a
   program of their own (hair and torn hems are cut out by the picture's alpha, open wounds are wet, eyes glow at night).
   personRig (3l-body.js) works out the bones and calls zmPerson; the rows of all bodies lie in one texture.
   ===================================================================== */
const ZM3 = { on: typeof ZMD !== 'undefined', i0: 0, P: null, tex: null, ready: false };
const FS_ZOM = `  // zombies (3w3-zombie.js): one picture with alpha; vCol tints the whole body, vDyeS is the colour of the eyes, vEm how much they glow
  float skn = 0.0, clo = 0.0, wv = 0.0, gor = 0.0;
  { vec4 t = texture(uMap, vUV, -0.6); vec2 fx = dFdx(vUV) * 2048.0, fy = dFdy(vUV) * 2048.0; float lod = max(0.0, 0.5 * log2(max(dot(fx, fx), dot(fy, fy))));
    if (t.a * (1.0 + lod * 0.35) < 0.42) discard;   // (small mip levels lose thin strands: lower the cut there)
    base = t.rgb * vCol; gor = vHM == 3 ? 0.0 : smoothstep(0.09, 0.22, t.r - t.g * 1.08); skn = vHM == 4 ? 1.0 - gor : 0.0; clo = vHM == 0 ? 1.0 - gor : 0.0;
    if (vHM == 2) { gor = 0.0; emi = vDyeS.rgb * vEm; base = mix(base, vec3(0.75, 0.72, 0.6), 0.35); } }
`;
function zmInit() {
  if (!ZM3.on) return; ZM3.i0 = RP3.B.length;
  ZM3.P = glProgram(VS_SKIN, FS_LIT(false, true, true)); ZM3.P.lit = true;
  for (const m of ZMD.m) RP3.B.push(Object.assign(rpBody(m), { zom: true }));
  ZM3.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ZM3.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([96, 92, 80, 255]));
  const im = new Image(); im.onload = () => {
    let s = im; if (LOWEND) { s = document.createElement('canvas'); s.width = s.height = 1024; s.getContext('2d').drawImage(im, 0, 0, 1024, 1024); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ZM3.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 6);
    if (RP3.af && !LOWEND) gl.texParameteri(gl.TEXTURE_2D, RP3.af.TEXTURE_MAX_ANISOTROPY_EXT, 4); ZM3.ready = true;
  }; im.src = ZMD.tex;
}
// after the people (rpDraw)
function zmDraw() {
  if (!ZM3.on || !RP3.B.some(M => M.zom && M.rows.some(L => L.length))) return;
  useProg(ZM3.P); const u = ZM3.P.u; gl.uniform1i(u.uBones, 7); gl.uniform1i(u.uTex, 3); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uDetK, 0); gl.uniform1f(u.uFine, GFX.level === 'low' ? 0 : 1); gl.uniform4f(u.uPeople, 0, 0, 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ZM3.tex); rpBatches('rows', u, true);
}
// which body: the same zombie keeps the same one
const zmPick = (look, zv) => ((zv || 0) + hashStr(look.shirt || '')) % ZMD.m.length;
const ZM_EYE = { hunter: [1, 0.72, 0.12], any: [1, 0.13, 0.06] };
// how they carry themselves (after the walking clip, rig metres: x left, y up, z ahead). Hands from the shoulder, the side the elbow
// points to, fingers, palm: g = 1 for the left. Every zombie has a way of its own (o.zv): both arms out, one hanging dead, claws low
const ZM_ARM = {
  out: (g, a, b) => [-0.05 * g, -0.04 + 0.035 * a, 0.42 + 0.02 * b, 0.5 * g, -1, 0.1, -0.05 * g, -0.5 - 0.18 * a, 0.9, 0, -1, -0.45],
  limp: (g, a, b, c) => [0.1 * g, -0.47, 0.02 + 0.07 * c, 0.3 * g, 0, -1, 0, -1, 0.14, -g, 0, 0.15],
  low: (g, a, b) => [0.03 * g, -0.27 + 0.025 * a, 0.33 + 0.03 * b, 0.9 * g, -0.5, -0.3, -0.12 * g, 0.02, 1, 0, -1, 0.1],
  run: (g, a, b, c) => [0.04 * g, -0.13 + 0.1 * c * g, 0.35 + 0.1 * c * g, 0.8 * g, -0.6, -0.4, 0, -0.12, 1, 0, -1, -0.1],
  up: g => [0.1 * g, 0.24, 0.27, g, 0.2, -0.2, 0, 0.5, 0.85, 0, -0.75, 0.65],
  hit: g => [-0.08 * g, -0.2, 0.44, 0.9 * g, -0.4, 0, -0.1 * g, -0.75, 0.65, 0, -0.7, -0.7],
  howl: g => [0.27 * g, -0.33, -0.12, 0.5 * g, 0, -1, 0.35 * g, -1, 0, -0.2 * g, 0, 1]
};
const _za = new Float64Array(12);
function zmPose(st, o, tb) {
  const e = o.zdE || ZM3, v = o.zv || 0, kd = v % 4, run = e.kind === 'runner' || e.kind === 'hunter', big = e.kind === 'tank' || e.kind === 'king', cd = e.atkCD || 0, dt = clamp(tb - (st.zt === undefined ? tb : st.zt), 0, 0.1); st.zt = tb;
  if (st.zc !== undefined && cd > st.zc + 0.2) st.zh = 0.42; st.zc = cd; st.zh = Math.max(0, (st.zh || 0) - dt);   // the bite has just landed
  const ez = (k, to, r) => (st[k] = (st[k] || 0) + (to - (st[k] || 0)) * Math.min(1, dt * r)), up = ez('zu', e.voW > 0 || e.lp ? 1 : 0, 12), hw = ez('zw', e.how > 0 ? 1 : 0, 8), hit = smooth01(st.zh, 0, 0.3);
  const c = Math.sin(TAU * st.u) * st.m, B = RG[RB['spine.001']], N = RG[RB.neck], bend = (run ? 0.34 : big ? 0.26 : kd === 3 ? 0.4 : 0.2) * (1 - hw) + hit * 0.16, tip = ((v * 5 + 2) % 7 - 3) * 0.075;
  rpTurnBones(GAIT_UP, B[3], B[7], B[11], 1, 0, 0, bend); rpTurnBones(GAIT_UP, B[3], B[7], B[11], 0, 0, 1, c * (run ? 0.05 : 0.1) - tip * 0.4); rpTurnBones(GAIT_UP, B[3], B[7], B[11], 0, 1, 0, Math.sin(tb * 0.8 + v) * 0.08);
  rpTurnBones(GAIT_HD, N[3], N[7], N[11], 1, 0, 0, -bend * 0.75 + 0.1 - hw * 0.45 + Math.sin(tb * 1.1 + v) * 0.05); rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 0, 1, tip + Math.sin(tb * 0.7 + v * 2) * 0.06);
  for (let i = 0; i < 2; i++) {
    const g = i ? -1 : 1, s = i ? 'R' : 'L', a = Math.sin(tb * 1.3 + v + i * 2), b = Math.sin(tb * 1.9 + v * 2 + i), S = RG[RB['upper_arm.' + s]], w = run ? 'run' : big || kd === 3 ? 'low' : kd === 1 && i === 0 || kd === 2 && i === 1 ? 'limp' : 'out', T = ZM_ARM[w](g, a, b, c);
    for (let k = 0; k < 12; k++) _za[k] = T[k]; const mix = (q, f) => { if (f > 0.01) for (let k = 0; k < 12; k++) _za[k] += (q[k] - _za[k]) * f; }, dead = w === 'limp' ? 0.3 : 1; mix(ZM_ARM.up(g), up * dead); mix(ZM_ARM.hit(g), hit * dead); mix(ZM_ARM.howl(g), hw);
    const K = big ? 1.04 : 1; rpReach(s, S[3] + _za[0] * K, S[7] + _za[1] * K, S[11] + _za[2] * K, _za[3], _za[4], _za[5], 1); rpHandTo(s, _za[6], _za[7], _za[8], _za[9], _za[10], _za[11], 1);
    st['g' + s] = w === 'limp' ? 0.4 : 0.3 + 0.14 * b - up * 0.2 + hit * 0.25;
  }
  // a lame leg: the foot is dragged, not lifted
  if (!run && !big && kd > 0 && st.m > 0.05) { const s = kd === 1 ? 'L' : 'R', F = RG[RB['foot.' + s]], O = RG[RB['toe.' + s]], x = F[3], y = F[7], z = F[11], q = O[7]; rpReach(kd === 1 ? 'l' : 'r', x * 1.12, Math.min(y, 0.1), z * 0.72 - 0.07 * st.m, 0, 0.1, 1, st.m); O[3] += F[3] - x; O[7] = Math.max(0.02, q + F[7] - y); O[11] += F[11] - z; }
}
function zmPerson(zi, look, st, o, yo, x, z, lie) {
  const mi = ZM3.i0 + zi, r = RP3.rows, e = o.zdE, t = o.tint, D = RP3.data; personReal(mi, x, z, yo, lie ? 0.35 : st.gL, lie ? 0.25 : st.gR, null, null, 0, false, false, 0); if (RP3.rows === r) return;
  const q = (r * RP3.W + RP_KD) * 4; if (t) { D[q + 8] = t[0]; D[q + 9] = t[1]; D[q + 10] = t[2]; }
  const night = R3.night, k = lie ? 0 : (0.12 + 0.88 * night) * (e && e.blindT > 0 ? 0.3 : 1) * (e && e.rageT > 0 ? 1.6 : 1), C = e && ZM_EYE[e.kind] || ZM_EYE.any;
  D[q] = C[0]; D[q + 1] = C[1]; D[q + 2] = C[2]; D[q + 3] = 0; D[q + 11] = k * 1.5;
  if (MAU.m.size) mauFill(look, r);   // wounds from bullets (6zzr-maunguoi.js)
  if (night < 0.25 || lie) return;
  // a small red shine round each eye
  rigOut(_BM, RB.head, yo); m34mul(_RN, _B, _BM); m34mul(_RM, _RN, RP3.B[mi].A[RB.head]);
  for (const p of ZMD.m[zi].eye) { const w = m34pt(_RM, p); qPush(QB.billA, w[0], w[1], w[2], 0.95 * (o.scale || 1), ...atCell(AT.soft), 0, 1, C[0], C[1], C[2], 0.55 * k * night); }
}
