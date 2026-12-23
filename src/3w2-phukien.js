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
  // in the hand, hanging
  one('kHand', q => {   // a leather handbag: two arched handles, a flap with its clasp
    const X = [1, 0, 0], Z = [0, 0, 1]; pkPill(q, [0, -2.25, 0], X, Z, 2.5, 1.7, 0.86, 0.42, 0.34, W); pkPill(q, [0, -1.92, 0.06], X, Z, 2.42, 1.06, 0.88, 0.4, 0.34, [0.86, 0.86, 0.86]); pkPill(q, [0, -2.38, 0.47], X, Z, 0.3, 0.2, 0.1, 0.5, 0.5, [1.8, 1.55, 0.9]);
    for (const z of [-0.2, 0.2]) for (let i = 0; i < 9; i++) { const f = t => [-Math.cos(t) * 0.72, -1.45 + Math.sin(t) * 1.45, z * (1 - Math.sin(t) * 0.8)]; sBeam(q, f(i / 9 * Math.PI), f((i + 1) / 9 * Math.PI), 0.12, [0.7, 0.7, 0.7]); }
  });
  one('kNylon', q => { loft(q, [[-2.9, 0.5, 0.35], [-2.5, 0.95, 0.7], [-1.6, 0.85, 0.6], [-0.7, 0.4, 0.2], [0, 0.12, 0.08]], 9, W, true, false); });
}
/* ---------- bags and chains that fit each body: made on the scan at rest (game units: x to the left, y up, z ahead), carried by the chest ---------- */
const PK_BD = [], PK_BODY = { kPack: 1, kSling: 1, aXich: 1, aXich2: 1 };
const pkSc = mi => { const A = RP3.B[mi].A[RB['spine.003']]; return Math.hypot(A[0], A[4], A[8]); };   // the scans are in centimetres: game units per centimetre
function pkBody(mi) {
  if (PK_BD[mi]) return PK_BD[mi];
  const m = RPD.m[mi], V = b64Arr(m.v, Uint8Array), Q = new Int16Array(V.buffer, V.byteOffset, V.length >> 1), I = b64Arr(m.l[1], Uint16Array), ok = new Set(), T = [], sc = pkSc(mi), p = i => [Q[i * 14] / 150 * sc, Q[i * 14 + 1] / 150 * sc, Q[i * 14 + 2] / 150 * sc];
  for (const k in RB) if (/^(hips|spine|shoulder|neck|thigh)/.test(k)) ok.add(RB[k]);
  const at = k => { const A = RP3.B[mi].A[RB[k]], x = A[3], y = A[7], z = A[11]; return [-(A[0] * x + A[4] * y + A[8] * z) / sc, -(A[1] * x + A[5] * y + A[9] * z) / sc, -(A[2] * x + A[6] * y + A[10] * z) / sc]; };   // where a joint is at rest
  const nk = at('neck'), L = at('upper_arm.L'), R = at('upper_arm.R'), wd = (L[0] - R[0]) / 2;
  const mine = i => { const q = p(i); if (Math.abs(q[0]) < wd * 1.25 && q[1] > L[1] - 1.6 && q[1] < nk[1] + 0.9) return true; if (q[1] > nk[1] + 0.9 && V[i * 28 + 16] === RB.head) return false; let w = 0; for (let j = 0; j < 4; j++) if (ok.has(V[i * 28 + 16 + j])) w += V[i * 28 + 20 + j]; return w > 120 || q[1] < nk[1] && V[i * 28 + 11] === 3; };   // the caps of the shoulders and long hair on the back count
  for (let t = 0; t < I.length; t += 3) if (mine(I[t]) && mine(I[t + 1]) && mine(I[t + 2])) T.push([p(I[t]), p(I[t + 1]), p(I[t + 2])]);
  // how far the body reaches from o in the direction d
  const hit = (o, d) => { let best = 0; for (const [a, b, c] of T) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], k = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(k) < 1e-9) continue;
    const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / k; if (u < 0 || u > 1) continue; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / k; if (v < 0 || u + v > 1) continue;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / k; if (t > best) best = t; } return best; };
  // the farthest the body reaches along n between two heights, within a strip of the width w round u0 (u across n)
  const reach = (n, y0, y1, u0, w) => { let b = -9; for (const t of T) for (const q of t) if (q[1] > y0 && q[1] < y1 && Math.abs(q[0] * n[2] - q[2] * n[0] - u0) < w) b = Math.max(b, q[0] * n[0] + q[2] * n[2]); return b; };
  return PK_BD[mi] = { hit, reach, sh: (L[1] + R[1]) / 2, w: wd, z: (L[2] + R[2]) / 2, hip: at('hips')[1], nk };
}
// a tight loop round the body: the directions f(0..1) from o; strap points with the way out of the body (pulled straight over hollows)
function pkLoop(B, o, f, n, off) {
  const D = [], r = []; for (let i = 0; i <= n; i++) { const d = f(i / n), l = Math.hypot(...d); D.push(d.map(v => v / l)); r.push(B.hit(o, D[i])); }
  for (let i = 0; i <= n; i++) if (!r[i]) { let a = i, b = i; while (a > 0 && !r[a]) a--; while (b < n && !r[b]) b++; r[i] = r[a] && r[b] ? r[a] + (r[b] - r[a]) * (i - a) / (b - a) : r[a] || r[b] || 1; }
  const P = D.map((d, i) => d.map(v => v * r[i])), R = r.slice();
  for (let i = 0; i < n; i++) for (let j = i + 2; j <= n; j++) { const dt = D[i][0] * D[j][0] + D[i][1] * D[j][1] + D[i][2] * D[j][2]; if (dt < -0.35) break; for (let k = i + 1; k < j; k++) { let a = 0, b = 1; const q = t => P[i].map((v, c) => v + (P[j][c] - v) * t), g = t => { const v = q(t), l = Math.hypot(...v); return (v[0] * D[i][0] + v[1] * D[i][1] + v[2] * D[i][2]) / l - (D[k][0] * D[i][0] + D[k][1] * D[i][1] + D[k][2] * D[i][2]); }; for (let s = 0; s < 12; s++) { const m = (a + b) / 2; if (g(m) > 0) a = m; else b = m; } R[k] = Math.max(R[k], Math.hypot(...q((a + b) / 2))); } }
  const S = D.map((d, i) => d.map((v, c) => o[c] + v * (R[i] + off))); return S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n, i + 1)], t = b.map((v, c) => v - a[c]), l = Math.hypot(...t) || 1, d = D[i], k = (d[0] * t[0] + d[1] * t[1] + d[2] * t[2]) / l / l; const N = d.map((v, c) => v - t[c] * k), m = Math.hypot(...N) || 1; return { p, n: N.map(v => v / m), t: t.map(v => v / l) }; });
}
function pkRib(q, S, w, col) {   // a flat ribbon on those points, a little thick
  const E = S.map(({ p, n, t }) => { const s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]; return [-1, 1].map(k => [0, 0.035].map(h => p.map((c, i) => c + s[i] * k * w / 2 + n[i] * h))).concat([s]); });
  for (let i = 0; i < S.length - 1; i++) { const [a, b, s] = E[i], [c, d] = E[i + 1], n = S[i].n, m = s.map(v => -v); q.quad(a[1], b[1], d[1], c[1], n, col); q.quad(b[0], a[0], c[0], d[0], n.map(v => -v), col); q.quad(b[0], d[0], d[1], b[1], s, col); q.quad(a[1], c[1], c[0], a[0], m, col); }
}
const pkSm = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
function pkBuild(name, mi) {
  const B = pkBody(mi), q = new Geo(), W = [1, 1, 1];
  if (name === 'kSling') {   // a messenger bag on the back of the right hip, its strap from the left shoulder across the chest
    const yb = B.hip + 1.35, o = [-0.15, (B.sh + yb) / 2, B.z * 0.5], top = [B.w * 0.56, B.sh, 0], low = [-B.w * 1.02, yb + 0.6, 0], e = top.map((v, i) => v - low[i]), l = Math.hypot(...e); o[0] = (top[0] + low[0]) / 2;
    pkRib(q, pkLoop(B, o, t => { const a = t * TAU; return [e[0] / l * Math.cos(a), e[1] / l * Math.cos(a), Math.sin(a)]; }, 44, 0.03), 0.34, [0.42, 0.42, 0.42]);
    const n = [-0.62, 0, -0.78], u = [-n[2], 0, n[0]], u0 = -0.35, d = B.reach(n, yb - 0.9, yb + 1, u0, 1.1) + 0.3, at = (a, b, c) => [n[0] * (d + c) + u[0] * (a - u0), yb + b, n[2] * (d + c) + u[2] * (a - u0)];
    pkPill(q, at(0, 0, 0), u, n, 2.7, 1.95, 0.72, 0.34, 0.32, W); pkPill(q, at(0, 0.36, 0.1), u, n, 2.78, 1.3, 0.66, 0.34, 0.3, [0.84, 0.84, 0.84]);
    for (const s of [-0.72, 0.72]) { sBeam(q, at(s, 0.95, 0.42), at(s, -0.52, 0.44), 0.16, [0.55, 0.55, 0.55]); pkPill(q, at(s, -0.42, 0.47), u, n, 0.26, 0.2, 0.08, 0.5, 0.5, [1.7, 1.5, 1]); }
  } else if (name === 'kPack') {
    const n = [0, 0, -1], a = B.reach(n, B.sh - 1.9, B.sh - 0.3, 0, 0.9), b = B.reach(n, B.sh - 4.2, B.sh - 2.6, 0, 0.9), k = clamp((a - b) / 2.4, -0.22, 0.3), top = B.sh + 0.25, x0 = (y) => -(a + (y - (B.sh - 1.1)) * k) - 0.02, G = new Geo(), md = [0.78, 0.78, 0.78];
    // the bag as drawn: x ahead, y up from the straps, z to the right; then turned onto the back
    loft(G, [[-3.1, 0.42, 0.95, -0.72], [-2.95, 0.62, 1.12, -0.74], [-2, 0.74, 1.24, -0.78], [-0.5, 0.74, 1.24, -0.76], [0.55, 0.64, 1.14, -0.68], [1.05, 0.44, 0.86, -0.6], [1.22, 0.14, 0.34, -0.55]], 20, W, true, true);
    loft(G, [[-2.85, 0.2, 0.7, -1.4], [-2.65, 0.32, 0.84, -1.42], [-1.4, 0.34, 0.86, -1.44], [-1.05, 0.26, 0.76, -1.4], [-0.95, 0.08, 0.5, -1.34]], 16, md, true, true);
    for (const [y, x, w] of [[-1.02, -1.62, 0.78], [0.1, -1.44, 0.98]]) for (let i = 0; i < 8; i++) { const f = t => [x + t * t * 0.42, y - t * t * 0.02, t * w]; sBeam(G, f(-1 + i / 4), f(-0.75 + i / 4), 0.045, [0.16, 0.16, 0.16]); }   // zips
    sBeam(G, [-0.5, 1.12, -0.22], [-0.5, 1.42, -0.12], 0.12, [0.3, 0.3, 0.3]); sBeam(G, [-0.5, 1.42, -0.12], [-0.5, 1.42, 0.12], 0.12, [0.3, 0.3, 0.3]); sBeam(G, [-0.5, 1.42, 0.12], [-0.5, 1.12, 0.22], 0.12, [0.3, 0.3, 0.3]);
    const c = 1 / Math.hypot(1, k), sn = k * c, base = q.vc, Y = v => top + (v - 1.22) * 0.94, col = i => [G.C[i * 4] / 255, G.C[i * 4 + 1] / 255, G.C[i * 4 + 2] / 255]; q.grow(G.vc, G.ic);
    for (let i = 0; i < G.vc; i++) { const x = G.P[i * 3], y = Y(G.P[i * 3 + 1]), z = G.P[i * 3 + 2], nx = G.N[i * 4] / 127, ny = G.N[i * 4 + 1] / 127, nz = G.N[i * 4 + 2] / 127, v = q.vc; q.v(-z, y, x0(y) + x + 0.02, [-nz, ny * c - nx * sn, nx * c + ny * sn], W); q.C.set(G.C.subarray(i * 4, i * 4 + 4), v * 4); }
    for (let i = 0; i < G.ic; i++) q.I[q.ic++] = base + G.I[i];
    for (const s of [-1, 1]) {   // over the shoulder, down the chest, under the arm, back to the lower corner
      const S = pkLoop(B, [s * 0.75, B.sh - 1.5, B.z * 0.6 + 0.1], t => { const h = -0.62 + t * 4.35; return [s * (0.16 + 0.75 * pkSm(h, 1.5, 3) - 0.3 * pkSm(h, 3.1, 3.7)), Math.cos(h), Math.sin(h)]; }, 26, 0.03), y = Y(-2.6); S.unshift({ p: [s * 0.62, top - 0.3, x0(top) - 0.25], n: S[0].n, t: S[0].t }); S.push({ p: [s * 0.95, y, x0(y) - 0.3], n: S[S.length - 1].n, t: S[S.length - 1].t }); pkRib(q, S, 0.44, [0.3, 0.3, 0.3]);
    }
  } else {   // a gold chain round the neck, lying on the chest
    const big = name === 'aXich2', gold = [0.95, 0.72, 0.26], o = [B.nk[0], B.nk[1] - 0.35, B.nk[2] + 0.1], low = big ? 1.75 : 1.2, S = pkLoop(B, o, t => { const a = t * TAU, c = Math.cos(a); return [Math.sin(a) * 0.5, c > 0 ? 0.62 - (0.62 + low) * Math.pow(c, 1.4) : 0.62, c * (c > 0 ? 1 : 0.5)]; }, 40, big ? 0.07 : 0.045), w = big ? 0.17 : 0.1;
    for (let i = 0; i < 40; i++) sBeam(q, S[i].p, S[i + 1].p, w * (i % 2 ? 1 : 0.72), i % 2 ? gold : [1, 0.82, 0.4]); const c = S[0]; blob(q, c.p[0], c.p[1] - 0.18, c.p[2] + 0.03, 0.17 + big * 0.1, 0.2 + big * 0.1, 0.07, 14, 8, gold);
  }
  return PM[name + '_' + mi] = glInst(q, 40);
}
const _pkA = new Float32Array(12), _pkS = new Float32Array(12);
function pkWear(name, mi, yo, c) {   // the chest of the scan carries it: it follows every breath, turn and bow
  const k = 1 / pkSc(mi), A = RP3.B[mi].A[RB['spine.003']]; for (let i = 0; i < 12; i++) _pkS[i] = i % 4 === 3 ? A[i] : A[i] * k;
  rigOut(_BM, RB['spine.003'], yo); m34mul(_Bt, _BM, _pkS); m34mul(_pkA, _B, _Bt); instPushM(PM[name + '_' + mi] || pkBuild(name, mi), _pkA, c[0], c[1], c[2], 0);
}
// a soft box (superellipsoid): middle c, width w along u, height h, thickness d along n; e1, e2 near 0: square, 1: round. It sags a little
function pkPill(q, c, u, n, w, h, d, e1, e2, col) {
  const M = 24, R = 10, base = q.vc, p = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), up = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], sg = up[1] < 0 ? -1 : 1; q.grow((R + 1) * M, R * M * 6);
  for (let i = 0; i <= R; i++) { const t = -Math.PI / 2 + Math.PI * i / R, ct = Math.max(0, Math.cos(t)), st = Math.sin(t); for (let k = 0; k < M; k++) {
    const f = k / M * TAU, cf = Math.cos(f), sf = Math.sin(f), y = p(ct, e1) * p(sf, e2), x = p(ct, e1) * p(cf, e2) * (1 - y * 0.05), z = p(st, e1) * (1 - y * 0.12), nx = p(ct, 2 - e1) * p(cf, 2 - e2) / w, ny = p(ct, 2 - e1) * p(sf, 2 - e2) / h, nz = p(st, 2 - e1) / d, P = [0, 1, 2].map(a => c[a] + u[a] * x * w / 2 + up[a] * sg * y * h / 2 + n[a] * z * d / 2), N = [0, 1, 2].map(a => u[a] * nx + up[a] * sg * ny + n[a] * nz), l = Math.hypot(...N) || 1;
    q.v(P[0], P[1], P[2], N.map(v => v / l), col); if (i < R) { const a = base + i * M + k, b = base + i * M + (k + 1) % M; for (const v of sg > 0 ? [a, b, b + M, a, b + M, a + M] : [a, b + M, b, a, a + M, b + M]) q.I[q.ic++] = v; } } }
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
  if (k.b && !(sit && k.b[0] === 'kPack')) pkWear(k.b[0], rpOf(look), yo, k.b[1]);
  if (k.n && !L.act && !o.wave && !o.gun && !o.blade) { rigOut(_BM, RB['hand.L'], yo); const p = m34pt(_BM, RIGC.palmL); partAt(PM[k.n[0]], p[0], p[1] - 0.2, p[2], 0, 0, 0, k.n[1]); }
}
