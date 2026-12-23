/* ---------- tóc nhuộm kiểu 9X ---------- */
// TRẺ TRÂU KIỂU NHÓM NHẠC 9X (người dùng yêu cầu): only the style of the time, nobody real. look.emo = 1..3 is the cut
// (1 mái chéo che mắt, 2 dựng nhím, 3 nhiều tầng dài gáy), look.hair the dye, look.hair2 the streaks, look.kh the scarf.
// The hair is grown on the very head of each model: headSkin() measures it (radius by azimuth and height), a shell
// covers the scan's own hair and pointed locks lie or stand on it. Built once per model and cut, on first use.
const EMO = { m: {}, C: [0.12, 1.62, 0], AZ: 24, EL: 13 };
function headSkin(mi, wMin = 200) {   // wMin: how much of a point must belong to the head (of 255)
  const m = RPD.m[mi], V = b64Arr(m.v, Uint8Array), Q = new Int16Array(V.buffer, V.byteOffset, V.length >> 1), A = RP3.B[mi].A[RB.head], H = RIGC.head, { AZ, EL, C } = EMO;
  const [a, b, c, , d, e, f, , g, h, i] = H, D = a * (e * i - f * h) + b * (f * g - d * i) + c * (d * h - e * g);
  const N = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map(v => v / D), R = new Float32Array(AZ * EL);
  for (let k = 0; k < V.length / 28; k++) {
    let w = 0; for (let j = 0; j < 4; j++) if (V[k * 28 + 16 + j] === RB.head) w += V[k * 28 + 20 + j]; if (w < wMin) continue;
    const v = [0, 1, 2].map(j => Q[k * 14 + j] / 150), q = [0, 1, 2].map(r => A[r * 4] * v[0] + A[r * 4 + 1] * v[1] + A[r * 4 + 2] * v[2] + A[r * 4 + 3] - H[r * 4 + 3]);
    const p = [0, 1, 2].map(r => N[r * 3] * q[0] + N[r * 3 + 1] * q[1] + N[r * 3 + 2] * q[2] - C[r]), l = Math.hypot(...p); if (l > 1.6) continue;
    const u = (Math.atan2(p[2], p[0]) / TAU + 1) % 1 * AZ, t = (Math.asin(p[1] / l) / Math.PI + 0.5) * (EL - 1);
    for (let y = Math.floor(t); y <= Math.floor(t) + 1; y++) for (let x = 0; x < AZ; x++) { const dx = Math.abs(((x - u) % AZ + AZ * 1.5) % AZ - AZ / 2) * Math.max(0.15, Math.cos((y / (EL - 1) - 0.5) * Math.PI)); if (y < EL && dx < 1) R[x + y * AZ] = Math.max(R[x + y * AZ], l); }
  }
  for (let n = 0; n < 14; n++) { const S = R.slice(); for (let y = 0; y < EL; y++) for (let x = 0; x < AZ; x++) if (!S[x + y * AZ]) { let s = 0, c = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = y + j < 0 || y + j >= EL ? 0 : S[(x + i + AZ) % AZ + (y + j) * AZ]; if (r) { s += r; c++; } } if (c) R[x + y * AZ] = s / c; } }
  const S = R.slice(); for (let y = 0; y < EL; y++) for (let x = 0; x < AZ; x++) { let s = 0; for (const i of [-1, 0, 1]) s += S[(x + i + AZ) % AZ + y * AZ]; R[x + y * AZ] = Math.max(S[x + y * AZ] * 0.985, s / 3); }
  // a point off the head: azimuth (0 front, + the left hand side), elevation, distance from the skin
  return (az, el, off) => {
    const u = ((az / TAU) % 1 + 1) % 1 * AZ, t = clamp((el / Math.PI + 0.5) * (EL - 1), 0, EL - 1.001), x = Math.floor(u) % AZ, y = Math.floor(t), fu = u - Math.floor(u), fy = t - y, x1 = (x + 1) % AZ;
    const r = (R[x + y * AZ] * (1 - fu) + R[x1 + y * AZ] * fu) * (1 - fy) + (R[x + (y + 1) * AZ] * (1 - fu) + R[x1 + (y + 1) * AZ] * fu) * fy + off, ce = Math.cos(el);
    return [C[0] + Math.cos(az) * ce * r, C[1] + Math.sin(el) * r, C[2] + Math.sin(az) * ce * r];
  };
}
// a lock: a curve through three points, flat with a ridge, pointed at the end
function emoLock(g, a, b, c, w, thick, tone) {
  const n = 5, base = g.vc, C = EMO.C, nor = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }; g.grow(n * 3 + 1, n * 18);
  const at = t => [0, 1, 2].map(k => { const m = 2 * b[k] - (a[k] + c[k]) / 2; return (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * m + t * t * c[k]; });
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = at(t), q = at(Math.min(1, t + 0.05)), q0 = at(Math.max(0, t - 0.05)), T = nor(q.map((v, k) => v - q0[k]));
    let U = nor(p.map((v, k) => v - C[k])); const dp = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = nor(U.map((v, k) => v - T[k] * dp));
    const Z = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]], k = Math.pow(1 - t, 0.7) * (0.75 + t * 0.9), s = tone * (0.42 + 0.58 * Math.min(1, t * 1.5)), col = [s, s, s];
    if (i === n) { g.v(...p, U, col); break; }
    for (const [z, u] of [[-w, 0], [0, thick], [w, 0]]) g.v(p[0] + (Z[0] * z + U[0] * u) * k, p[1] + (Z[1] * z + U[1] * u) * k, p[2] + (Z[2] * z + U[2] * u) * k, nor(U.map((v, j) => v + Z[j] * Math.sign(z) * 0.9)), col);
  }
  const I = g.I, two = (x, y, z) => { I[g.ic++] = x; I[g.ic++] = y; I[g.ic++] = z; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const A = base + i * 3 + k, B = base + i * 3 + (k + 1) % 3, D = i < n - 1 ? A + 3 : base + n * 3, E = i < n - 1 ? B + 3 : D;
    two(A, D, B); if (E !== D) two(B, D, E);
  }
}
function emoHair(mi, cut) {
  const key = mi + '_' + cut; if (EMO.m[key]) return EMO.m[key];
  const at = headSkin(mi), g = new Geo(), g2 = new Geo(), rnd = mulberry32(900 + mi * 7 + cut), R = (a, b) => a + (b - a) * rnd(), D = Math.PI / 180;
  // the shell under the locks: down to the hairline in front, over the ears, to the nape
  const low = az => { const f = Math.abs(((az + Math.PI * 3) % TAU) - Math.PI) / Math.PI; return D * (f < 0.24 ? 31 : f < 0.36 ? 31 - (f - 0.24) / 0.12 * 38 : f < 0.62 ? -7 - (f - 0.36) / 0.26 * 32 : -39); };
  const NA = 28, NE = 7, b0 = g.vc; g.grow((NA + 1) * (NE + 1), NA * NE * 6);
  for (let j = 0; j <= NE; j++) for (let i = 0; i <= NA; i++) { const az = i / NA * TAU, l = low(az), el = l + (Math.PI / 2 - l) * j / NE, p = at(az, el, j ? 0.08 : 0.02), n = [p[0] - EMO.C[0], p[1] - EMO.C[1], p[2]], q = Math.hypot(...n); g.v(...p, n.map(v => v / q), [0.5, 0.5, 0.5]); }
  for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = b0 + j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; for (const k of [a, c, b, b, c, d]) g.I[g.ic++] = k; }
  const lock = (a, b, c, w, th) => emoLock(rnd() < 0.2 ? g2 : g, a, b, c, w, th || 0.07, R(0.8, 1)), add = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  // the crown: layers from the top down, each lock lies along the head and lifts off at the tip; on top it is teased up
  const up = cut === 2 ? 1 : cut === 1 ? 0.4 : 0.55;
  for (let k = 0; k < 210; k++) {
    const az = R(-Math.PI, Math.PI), f = Math.abs(az) / Math.PI, el = Math.asin(R(Math.sin(Math.max(low(az) + 0.3, f < 0.3 ? 50 * D : -0.1)), 1)), a = at(az, el, 0.03), hi = Math.sin(el);
    if (hi > 0.72 && (f < 0.34 || rnd() < 0.3 + up * 0.35)) {   // teased: up and back
      const l = R(0.3, 0.55) * (0.7 + up * 0.75), dx = Math.cos(az) * 0.4 - 0.75, dz = Math.sin(az) * 0.85; lock(a, add(at(az, el, 0.2), dx * l * 0.35, up * l * 0.3, dz * l * 0.4), add(a, dx * l * 1.5, l * (0.35 + up * 0.75), dz * l * 1.5), R(0.08, 0.14)); continue;
    }
    const d = R(0.55, 0.95), t = az + R(-0.18, 0.18) + (f < 0.4 ? Math.sign(az) * 0.35 : 0); lock(a, at((az + t) / 2, el - d * 0.5, 0.12 + up * 0.07), at(t, el - d, 0.13 + R(0, 0.16) + up * 0.2), R(0.08, 0.15));
  }
  // the fringe: from a parting on one side across the forehead, over one eye
  const L = cut === 1 ? 1 : cut === 3 ? 0.75 : 0.5;
  for (let k = 0; k < 30; k++) {
    const t = k / 29, a0 = 0.95 - t * 0.7 + R(-0.06, 0.06), az = 0.7 - t * 1.75, el = (16 - t * 34 * L + R(-5, 5)) * D;
    lock(at(a0, R(56, 70) * D, 0.05), at(lerp(a0, az, 0.55), R(33, 38) * D, 0.17), at(az, el, 0.1 + R(0, 0.07)), R(0.08, 0.14), 0.05);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) { const az = s * R(0.7, 1.35), el = R(52, 74) * D; lock(at(az, el, 0.04), at(az + s * 0.15, el - 0.42, 0.13), at(az + s * R(0.2, 0.45), el - R(0.75, 1), 0.13 + R(0, 0.08)), R(0.09, 0.15), 0.06); }   // the temples
  // in front of the ears and over them, down to the jaw
  for (const s of [-1, 1]) for (let k = 0; k < 18; k++) { const az = s * R(0.98, 1.95), a = at(az, R(30, 55) * D, 0.05), b = at(az, 2 * D, 0.13), y = R(-0.05, 0.6) - (cut === 3 ? 0.4 : 0); lock(a, b, [b[0] + R(-0.05, 0.2), y, b[2] + s * R(-0.16, 0.06)], R(0.07, 0.13), 0.05); }
  // the long nape, tips turned out
  const tail = cut === 3 ? 1.6 : cut === 1 ? 1.15 : 0.95;
  for (let k = 0; k < 44; k++) { const az = Math.PI + R(-1.15, 1.15), a = at(az, R(-5, 28) * D, 0.05), b = at(az, -30 * D, 0.14), q = R(0.55, 1); lock(a, b, [b[0] - 0.1 - q * 0.3, b[1] - tail * q, b[2] * 1.15 + R(-0.12, 0.12)], R(0.08, 0.15), 0.06); }
  return EMO.m[key] = [PM['emo' + key] = glInst(g, 40), PM['emoS' + key] = glInst(g2, 40)];   // PM: drawn and emptied with the other parts
}
function emoProps() {
  const W = [1, 1, 1], one = (n, f) => { const q = new Geo(); f(q); PM[n] = glInst(q, 60); };
  // a scarf wound loosely round the neck, and a studded belt with a chain
  one('eScarf', q => { loft(q, [[-0.32, 0.8, 0.86, 0.1], [-0.16, 0.98, 1.02, 0.12], [0.02, 0.86, 0.9, 0.15], [0.1, 0.8, 0.84, 0.17], [0.2, 0.93, 0.95, 0.2], [0.36, 0.86, 0.86, 0.24], [0.46, 0.76, 0.74, 0.26], [0.2, 0.68, 0.66, 0.26]].slice(0, 7), 16, W, false, false); loft(q, [[0.46, 0.76, 0.74, 0.26], [0.15, 0.66, 0.64, 0.26]], 16, [0.55, 0.55, 0.55], false, false); });
  one('eBelt', q => {
    const X = 1.22, Z = 1.62, y = 0.75; loft(q, [[y - 0.2, X, Z, 0.1], [y + 0.2, X, Z, 0.1]], 20, [0.07, 0.07, 0.08], false, false);
    for (let i = 0; i < 22; i++) { const t = i / 22 * TAU, x = 0.1 + Math.cos(t) * (X + 0.03), z = Math.sin(t) * (Z + 0.03); q.box(x - 0.07, y - 0.07, z - 0.07, x + 0.07, y + 0.07, z + 0.07, [0.85, 0.86, 0.9], W); }
    q.box(X + 0.08, y - 0.24, -0.3, X + 0.2, y + 0.24, 0.3, [0.85, 0.86, 0.9], W);
    for (let i = 0; i <= 16; i++) { const t = i / 16, an = 0.5 + t * 1.5, x = Math.cos(an) * (X + 0.12), z = -Math.sin(an) * (Z + 0.12), h = y - 0.2 - Math.sin(t * Math.PI) * 1.5; q.box(x - 0.05, h - 0.08, z - 0.05, x + 0.05, h + 0.08, z + 0.05, [0.8, 0.82, 0.86], W); }
  });
}
// called by rpPerson with the head frame ready in _HB
function emoDraw(look, mi, d) {
  if (d > 330) return; if (!PM.eScarf) emoProps();
  const [a, b] = emoHair(mi, look.emo), p = (m, c) => { c = rgb01(c); instPushM(m, _HB, c[0], c[1], c[2], 0); };
  p(a, look.hair); p(b, look.hair2 || look.hair); if (look.kh) p(PM.eScarf, look.kh);
}
