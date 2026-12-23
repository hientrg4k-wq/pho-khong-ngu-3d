/* =====================================================================
   3w2-phukien.js: phụ kiện để người đi phố không ai giống ai (giai đoạn đồ họa): khẩu trang, kính cận, kính râm,
   mũ lưỡi trai, tai nghe, ba lô, túi đeo chéo, túi xách, túi ni lông. Chọn một lần theo màu đồ của người đó.
   ===================================================================== */
const PK = { on: true };
function pkInit() {
  const W = [1, 1, 1], one = (n, f) => { const q = new Geo(); f(q); PM[n] = glInst(q, 70); };
  // head frame: x forward, y up from the neck, z right
  one('kMask', q => { const P = [[1.0, 0.98, 0], [0.86, 1.0, 0.42], [0.42, 1.08, 0.74]], Q = [[1.12, 1.62, 0], [0.92, 1.6, 0.44], [0.4, 1.56, 0.76]], R = [[1.06, 1.86, 0], [0.84, 1.74, 0.4], [0.4, 1.66, 0.75]];
    for (const s of [-1, 1]) { const f = p => [p[0], p[1], p[2] * s]; for (const [A, B] of [[P, Q], [Q, R]]) for (let i = 0; i < 2; i++) q.quad(f(A[i]), f(A[i + 1]), f(B[i + 1]), f(B[i]), [0.9 - i * 0.4, A === P ? -0.25 : 0.2, s * (0.35 + i * 0.5)], W); for (const y of [1.12, 1.62]) sBeam(q, [0.4, y, 0.75 * s], [-0.1, 1.6, 0.8 * s], 0.05, W); } });
  one('kGlass', q => { const c = [0.05, 0.05, 0.06]; for (const s of [-1, 1]) { const z0 = 0.13 * s, z1 = 0.56 * s, x = 1.02; for (const [a, b] of [[[x, 1.88, z0], [x - 0.08, 1.88, z1]], [[x, 2.2, z0], [x - 0.08, 2.2, z1]], [[x, 1.88, z0], [x, 2.2, z0]], [[x - 0.08, 1.88, z1], [x - 0.08, 2.2, z1]], [[x - 0.08, 2.14, z1], [0, 2.1, 0.7 * s]]]) sBeam(q, a, b, 0.055, c); } sBeam(q, [1.03, 2.08, -0.13], [1.03, 2.08, 0.13], 0.05, c); });
  one('kCap', q => { blob(q, -0.02, 2.3, 0, 1.12, 0.98, 0.96, 14, 6, W, 0.02, Math.PI / 2); const n = 6; for (let i = 0; i < n; i++) { const a = -0.85 + i / n * 1.7, b = -0.85 + (i + 1) / n * 1.7, p = (t, r, y) => [Math.cos(t) * r * 1.05, y, Math.sin(t) * r * 0.92]; q.quad(p(a, 1, 2.42), p(b, 1, 2.42), p(b, 1.85, 2.26), p(a, 1.85, 2.26), [0.1, 1, 0], W); q.quad(p(a, 1, 2.38), p(b, 1, 2.38), p(b, 1.85, 2.22), p(a, 1.85, 2.22), [0, -1, 0], [0.5, 0.5, 0.5]); } });
  // body frame round the top of the back: x forward
  one('kPack', q => {
    const dk = [0.3, 0.3, 0.3], md = [0.78, 0.78, 0.78];
    loft(q, [[-3.1, 0.42, 0.95, -0.72], [-2.95, 0.62, 1.12, -0.74], [-2, 0.74, 1.24, -0.78], [-0.5, 0.74, 1.24, -0.76], [0.55, 0.64, 1.14, -0.68], [1.05, 0.44, 0.86, -0.6], [1.22, 0.14, 0.34, -0.55]], 18, W, true, true);
    loft(q, [[-2.85, 0.2, 0.7, -1.4], [-2.65, 0.32, 0.84, -1.42], [-1.4, 0.34, 0.86, -1.44], [-1.05, 0.26, 0.76, -1.4], [-0.95, 0.08, 0.5, -1.34]], 14, md, true, true);
    for (const [y, x, w] of [[-1.02, -1.62, 0.78], [0.1, -1.44, 0.98]]) for (let k = 0; k < 8; k++) { const f = t => [x + t * t * 0.42, y - t * t * 0.02, t * w]; sBeam(q, f(-1 + k / 4), f(-0.75 + k / 4), 0.045, [0.16, 0.16, 0.16]); }   // zips
    for (const s of [-1, 1]) { pkStrap(q, [[-0.15, 1, s * 0.72], [0.35, 1.5, s * 0.92], [0.95, 1.36, s * 1.04], [1.42, 0.7, s * 1.08], [1.6, -0.2, s * 1.12], [1.35, -1.2, s * 1.3], [0.6, -1.9, s * 1.42], [-0.3, -2.3, s * 1.1]], 0.42, dk); }
    pkStrap(q, [[-0.5, 1.2, -0.2], [-0.6, 1.5, -0.1], [-0.6, 1.5, 0.1], [-0.5, 1.2, 0.2]], 0.14, dk);
  });
  one('kSling', q => { const d = [0.35, 0.35, 0.35]; sBeam(q, [0.9, 1.55, -1.3], [1.68, -0.5, 0], 0.26, d); sBeam(q, [1.68, -0.5, 0], [1.2, -3.6, 1.7], 0.26, d); sBeam(q, [0.9, 1.55, -1.3], [-0.35, 0.2, -0.4], 0.26, d); sBeam(q, [-0.35, 0.2, -0.4], [0.5, -3.6, 1.9], 0.26, d); q.box(-0.4, -5.2, 1.75, 1.7, -3.4, 2.4, W); q.box(-0.4, -4.1, 2.4, 1.7, -3.4, 2.5, [0.8, 0.8, 0.8]); });
  // in the hand, hanging
  one('kHand', q => { sBeam(q, [-0.6, -1, 0], [0, 0, 0], 0.12, [0.4, 0.4, 0.4]); sBeam(q, [0.6, -1, 0], [0, 0, 0], 0.12, [0.4, 0.4, 0.4]); q.box(-1.1, -2.7, -0.4, 1.1, -1, 0.4, W); q.box(-0.2, -1.5, -0.45, 0.2, -1.2, 0.45, [1.6, 1.3, 0.6]); });
  one('kNylon', q => { loft(q, [[-2.9, 0.5, 0.35], [-2.5, 0.95, 0.7], [-1.6, 0.85, 0.6], [-0.7, 0.4, 0.2], [0, 0.12, 0.08]], 9, W, true, false); });
}
// a flat strap along points, two-sided; it lies on the body (its normal points away from the axis of the chest)
function pkStrap(q, P, w, col) {
  const nor = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const E = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = nor(b.map((c, k) => c - a[k])), o = nor([p[0] - 0.4, p[1] > 1 ? 1.2 : 0.1, p[2] * 0.6]), s = nor(cr(t, o)), n = cr(s, t); return { a: p.map((c, k) => c + s[k] * w / 2 + n[k] * 0.05), b: p.map((c, k) => c - s[k] * w / 2 + n[k] * 0.05), n }; });
  for (let i = 0; i < P.length - 1; i++) { const A = E[i], B = E[i + 1]; q.quad(A.a, B.a, B.b, A.b, A.n, col); q.quad(A.b, B.b, B.a, A.a, A.n.map(c => -c), col); }
}
/* ---------- things made to fit each head: glasses, masks, caps ---------- */
// per model (metres/10, head frame): height of the eyes and of the nose tip, middle of the face, bridge of the nose, chin
const PK_HD = { nathan: [1.37, 0.98, 0, 1.13, 0.3], manuel: [1.62, 1.28, -0.02, 1.11, 0.55], eric: [1.6, 1.22, 0.14, 1.2, 0.5], tuan: [1.2, 0.86, 0, 1.13, 0.2], sophia: [1.67, 1.33, 0, 1.33, 0.62], carla: [1.77, 1.42, 0, 1.18, 0.7], claudia: [1.35, 1.02, 0, 1.12, 0.36], lan: [1.42, 1.13, 0, 1.03, 0.5] };
const PK_FIT = { kMask: 1, kGlass: 1, shades: 1, kCap: 1, kPhones: 1 }, PK_SK = [];
// a smooth sheet: f(u, v) -> point, u and v 0..1; the normals point away from the middle of the head
function pkSheet(q, nu, nv, f, col) {
  q.grow((nu + 1) * (nv + 1), nu * nv * 6); const base = q.vc, C = EMO.C, I = q.I;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v), a = f(Math.max(0, u - 0.02), v), b = f(Math.min(1, u + 0.02), v), c = f(u, Math.max(0, v - 0.02)), d = f(u, Math.min(1, v + 0.02)), x = b.map((t, k) => t - a[k]), y = d.map((t, k) => t - c[k]);
    let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n) || 1, s = n[0] * (p[0] - C[0]) + n[1] * (p[1] - C[1]) + n[2] * (p[2] - C[2]) < 0 ? -1 / l : 1 / l; n = n.map(t => t * s); q.v(p[0], p[1], p[2], n, typeof col === 'function' ? col(u, v) : col);
    if (i && j) { const A = base + j * (nu + 1) + i, D = A - nu - 1; for (const t of s > 0 ? [D - 1, D, A, D - 1, A, A - 1] : [D - 1, A, D, D - 1, A - 1, A]) I[q.ic++] = t; }
  }
}
function pkFit(mi, name) {
  const key = name + '_' + mi; if (PM[key]) return PM[key];
  const [ey, ny, zc, bx, ch] = PK_HD[RPD.m[mi].name] || PK_HD.eric, skin = PK_SK[mi] || (PK_SK[mi] = headSkin(mi, /tuan|lan/.test(RPD.m[mi].name) ? 40 : 200)), C = EMO.C, W = [1, 1, 1], q = new Geo();
  const at = (az, y, off) => { let el = 0, p; for (let k = 0; k < 5; k++) { p = skin(az, el, off); el = clamp(el + (y - p[1]) * 0.8, -1.5, 1.5); } return p; };   // on the skin at height y
  if (name === 'kMask') {
    const top = t => ey - 0.13 - 0.3 * t * t, bot = t => ch - 0.06 + 0.42 * t * t, A = 1.12;
    pkSheet(q, 18, 12, (u, v) => { const t = u * 2 - 1, y = top(t) + (bot(t) - top(t)) * v, w = Math.sin(v * Math.PI), p = at(t * A, y, 0.035 + 0.03 * w); let m = 0; for (const s of [-0.16, 0.16]) m += at(t * A + s, y + (ny - y) * 0.12, 0.05)[0]; const k = (1 - t * t) * w * 0.5, z = p[2] + zc * (1 - Math.abs(t)); return [p[0] + Math.max(0, m / 2 + 0.05 - p[0]) * k + Math.sin(v * Math.PI * 7) * 0.012 * w, p[1], z]; }, (u, v) => { const e = Math.min(v, 1 - v) < 0.09 || Math.min(u, 1 - u) < 0.05 ? 0.84 : 1; return [e, e, e]; });
    for (const s of [-1, 1]) for (const y of [top(1), bot(1)]) { const a = at(s * A, y, 0.04), e = at(s * 1.62, ey - 0.12 + (y > ny ? 0.1 : -0.32), 0.03), m = at(s * 1.36, (y + e[1]) / 2, 0.035); sBeam(q, a, m, 0.022, W); sBeam(q, m, e, 0.022, W); }
  } else if (name === 'kGlass' || name === 'shades') {
    const dark = name === 'shades', c = dark ? [0.03, 0.03, 0.035] : [0.07, 0.06, 0.06], rx = dark ? 0.29 : 0.245, ry = dark ? 0.235 : 0.2, n = 22;
    for (const s of [-1, 1]) {
      const m = [bx + 0.09, ey - 0.03, zc + s * 0.33], e = (t, k) => { const cs = Math.cos(t), sn = Math.sin(t), z = Math.sign(cs) * Math.pow(Math.abs(cs), 0.72) * rx * k, y = Math.sign(sn) * Math.pow(Math.abs(sn), 0.72) * ry * k * (sn < 0 ? 1.05 : 0.95); return [m[0] - Math.max(0, z / rx) * 0.12 - 0.02 * Math.abs(y / ry), m[1] + y, m[2] + z * s]; };
      for (let i = 0; i < n; i++) sBeam(q, e(i / n * TAU, 1), e((i + 1) / n * TAU, 1), 0.034, c);
      if (dark) for (let i = 0; i < n; i++) { const a = e(i / n * TAU, 0.97), b = e((i + 1) / n * TAU, 0.97), g = [0.05, 0.055, 0.07]; q.quad(m, a, b, m, [0.9, 0.35, s * 0.2], g); q.quad(m, b, a, m, [0.9, 0.35, s * 0.2], g); }
      const h = e(0.35, 1), t0 = at(s * 1.2, ey + 0.02, 0.05), t1 = at(s * 1.62, ey, 0.045), t2 = at(s * 1.85, ey - 0.2, 0.05); t0[2] = s * Math.max(Math.abs(t0[2]), Math.abs(h[2] - zc) + 0.03) + zc * 0.5; sBeam(q, h, t0, 0.036, c); sBeam(q, t0, t1, 0.036, c); sBeam(q, t1, t2, 0.034, c);
      sBeam(q, [bx + 0.05, ey - 0.12, zc + s * 0.1], [bx + 0.0, ey - 0.2, zc + s * 0.13], 0.03, [0.6, 0.58, 0.55]);   // nose pads
    }
    sBeam(q, [bx + 0.09, ey + 0.04, zc - 0.095], [bx + 0.12, ey + 0.06, zc], 0.034, c); sBeam(q, [bx + 0.12, ey + 0.06, zc], [bx + 0.09, ey + 0.04, zc + 0.095], 0.034, c);
  } else if (name === 'kPhones') {
    // a thin band over the crown, two round cups on the ears with dark cushions
    const y = ey - 0.14, B = (el, s, off) => { const p = skin(s * Math.PI / 2, el, off); return [0.06, p[1], p[2]]; }, e0 = Math.atan2(y + 0.2 - C[1], 0.8), n = 12, P = []; for (let i = 0; i <= n; i++) P.push(B(e0 + (Math.PI / 2 - e0) * i / n, 1, 0.09)); for (let i = n - 1; i >= 0; i--) P.push(B(e0 + (Math.PI / 2 - e0) * i / n, -1, 0.09));
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], nr = [0, a[1] + b[1] - 2 * C[1], a[2] + b[2]], w = 0.11, o = (p, x, k) => [p[0] + x, p[1] + nr[1] * k, p[2] + nr[2] * k]; q.quad(o(a, -w, 0.02), o(a, w, 0.02), o(b, w, 0.02), o(b, -w, 0.02), nr, W); q.quad(o(a, -w, 0), o(a, w, 0), o(b, w, 0), o(b, -w, 0), nr.map(c => -c), [0.35, 0.35, 0.35]); for (const x of [-w, w]) q.quad(o(a, x, 0), o(b, x, 0), o(b, x, 0.02), o(a, x, 0.02), [Math.sign(x), 0, 0], [0.8, 0.8, 0.8]); }
    for (const s of [-1, 1]) {
      const z0 = Math.abs(at(s * Math.PI / 2, y, 0)[2]) - 0.02, m = 22, ring = [[z0, 0.27, 0.16], [z0 + 0.09, 0.31, 0.2], [z0 + 0.1, 0.33, 0.95], [z0 + 0.2, 0.33, 1], [z0 + 0.25, 0.27, 0.9], [z0 + 0.255, 0.001, 0.75]], pt = (r, i) => { const t = i / m * TAU; return [0.06 + Math.cos(t) * r[1] * 0.86, y + Math.sin(t) * r[1], s * r[0]]; };
      for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < m; i++) { const t = (i + 0.5) / m * TAU, k = j < 1 ? 0.2 : ring[j + 1][2], a = ring[j], b = ring[j + 1]; q.quad(pt(a, i), pt(a, i + 1), pt(b, i + 1), pt(b, i), j > 2 ? [Math.cos(t) * (j === 3 ? 0.7 : 0), Math.sin(t) * (j === 3 ? 0.7 : 0), s] : [Math.cos(t), Math.sin(t), 0], [k, k, k]); }
    }
  } else {
    // a baseball cap: six panels on the skull, a button, a curved peak
    const y0 = ey + 0.42, lo = az => Math.atan2(y0 - 0.14 * (1 - Math.cos(az)) - C[1], 1), rr = (az, el) => { let s = 0; for (const k of [-0.24, 0, 0.24]) s += Math.hypot(...skin(az + k, el, 0).map((c, i) => c - C[i])); return Math.max(s / 3, Math.hypot(...skin(az, el, 0).map((c, i) => c - C[i])) * 0.99) + 0.075; };
    const P = (az, v) => { const el = lo(az) + (Math.PI / 2 - lo(az)) * v, r = rr(az, el) * (1 - 0.012 * Math.pow(Math.abs(Math.cos(az * 3)), 24)), ce = Math.cos(el); return [C[0] + Math.cos(az) * ce * r, C[1] + Math.sin(el) * r, C[2] + Math.sin(az) * ce * r]; };
    pkSheet(q, 36, 10, (u, v) => P(u * TAU, v), (u, v) => { const sm = Math.abs(((u * 6 + 0.5) % 1) - 0.5) < 0.05 ? 0.8 : 1, k = v < 0.06 ? 0.72 : sm; return [k, k, k]; });
    const tp = P(0, 1); blob(q, tp[0], tp[1], 0, 0.07, 0.05, 0.07, 8, 4, [0.85, 0.85, 0.85]);
    const pk = off => (u, v) => { const az = (u * 2 - 1) * 1.02, p = P(az, 0.02), l = 0.72 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 2.6))) + 0.01, t = Math.abs(u * 2 - 1); return [p[0] + l * v * (0.97 + 0 * az), p[1] - 0.02 - l * v * 0.2 - t * t * 0.16 * v + off, p[2] * (1 + 0.04 * v)]; };
    const F = pk(0), G2 = pk(-0.035); q.grow(0, 0); pkPeak(q, F, 1, W); pkPeak(q, G2, -1, [0.55, 0.55, 0.55]);
    for (let i = 0; i < 16; i++) { const a = F(i / 16, 1), b = F((i + 1) / 16, 1), c = G2((i + 1) / 16, 1), d = G2(i / 16, 1), n = [a[0] - 0.6, 0, a[2]], l = Math.hypot(...n) || 1; q.quad(d, c, b, a, n.map(t => t / l), [0.8, 0.8, 0.8]); q.quad(a, b, c, d, n.map(t => t / l), [0.8, 0.8, 0.8]); }
  }
  return (PM[key] = glInst(q, 40));
}
function pkPeak(q, f, up, col) {   // the peak of a cap, seen from above (up 1) or below (-1)
  const n = 16, m = 4; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = f(i / n, j / m), b = f((i + 1) / n, j / m), c = f((i + 1) / n, (j + 1) / m), d = f(i / n, (j + 1) / m), N = [0.15 * up, 0.97 * up, a[2] * 0.25 * up]; const s = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (s * up > 0) q.quad(a, b, c, d, N, col); else q.quad(d, c, b, a, N, col); }
}
const PK_COL = [[0.1, 0.11, 0.13], [0.16, 0.22, 0.36], [0.42, 0.12, 0.13], [0.3, 0.33, 0.24], [0.45, 0.31, 0.2], [0.5, 0.5, 0.52], [0.72, 0.42, 0.5], [0.2, 0.4, 0.44]];
// what this person wears, from their look (h: rpPerson's hash)
function pkOf(look, h, fem) {
  if (look.pk) return look.pk; const r = k => (Math.imul(h ^ k * 7919, 2654435761) >>> 0) / 4294967296, c = k => PK_COL[Math.floor(r(k) * 8)];
  const a = r(1), b = r(2), d = r(3), o = { h: [], b: null, n: null };
  if (a < 0.17) o.h.push(['kMask', r(4) < 0.55 ? [0.5, 0.72, 0.84] : r(4) < 0.8 ? [0.93, 0.93, 0.93] : [0.12, 0.12, 0.13]]); else if (a < 0.2) o.h.push(['kPhones', c(5)]);
  if (b < 0.15) o.h.push(['kGlass', RP_WHITE]); else if (b < 0.21) o.h.push(['shades', RP_WHITE]); if (!look.hat && d < (fem ? 0.07 : 0.2)) o.h.push(['kCap', c(6)]);
  const e = r(7); if (e < 0.13) o.b = ['kPack', c(8)]; else if (e < (fem ? 0.3 : 0.22)) o.b = ['kSling', c(8)]; else if (e < (fem ? 0.48 : 0.24)) o.n = ['kHand', c(8)]; else if (e < 0.58) o.n = ['kNylon', r(9) < 0.4 ? [0.85, 0.2, 0.2] : r(9) < 0.7 ? [0.9, 0.9, 0.92] : [0.12, 0.12, 0.14]];
  return (look.pk = o);
}
// called by rpPerson for ordinary people nearby; hp: puts a mesh on the head
function pkDraw(look, h, fem, hp, yo, o, L) {
  if (!PM.kMask) pkInit(); const k = pkOf(look, h, fem), helm = !!o.helmet;
  for (const [m, c] of k.h) if (!(helm && (m === 'kCap' || m === 'kPhones')) && !(L.act && m === 'kMask' && /drink|cheers|eat|smoke/.test(L.act))) PK_FIT[m] ? hp(pkFit(rpOf(look), m), c, 1) : hp(PM[m], c, 1.2, -0.72, 0.1);
  const sit = !!L.act && !/phone|text/.test(L.act);
  if (k.b && !(sit && k.b[0] === 'kPack')) { rigOut(_BM, RB['spine.003'], yo); const x = _BM[3], y = _BM[7], z = _BM[11]; rigOut(_BM, RB.head, yo); const p = Math.atan2(_BM[3] - x, Math.max(0.5, _BM[7] - y)); partAt(PM[k.b[0]], x - 0.75, y + 1.1, z, 0, clamp(p - 0.28, -0.2, 0.6) * 0.7, 0, k.b[1]); }
  if (k.n && !L.act && !o.wave && !o.gun && !o.blade) { rigOut(_BM, RB['hand.L'], yo); const p = m34pt(_BM, RIGC.palmL); partAt(PM[k.n[0]], p[0], p[1] - 0.2, p[2], 0, 0, 0, k.n[1]); }
}
