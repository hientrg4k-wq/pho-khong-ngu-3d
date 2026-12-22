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
  one('kPhones', q => { const n = 10, r = 1.02; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI; sBeam(q, [0, 2 + Math.sin(a) * 1.02, Math.cos(a) * r], [0, 2 + Math.sin(b) * 1.02, Math.cos(b) * r], 0.13, W); } for (const s of [-1, 1]) q.box(-0.3, 1.6, s * 0.95 - 0.13, 0.3, 2.2, s * 0.95 + 0.13, W); });
  one('kCap', q => { blob(q, -0.02, 2.3, 0, 1.12, 0.98, 0.96, 14, 6, W, 0.02, Math.PI / 2); const n = 6; for (let i = 0; i < n; i++) { const a = -0.85 + i / n * 1.7, b = -0.85 + (i + 1) / n * 1.7, p = (t, r, y) => [Math.cos(t) * r * 1.05, y, Math.sin(t) * r * 0.92]; q.quad(p(a, 1, 2.42), p(b, 1, 2.42), p(b, 1.85, 2.26), p(a, 1.85, 2.26), [0.1, 1, 0], W); q.quad(p(a, 1, 2.38), p(b, 1, 2.38), p(b, 1.85, 2.22), p(a, 1.85, 2.22), [0, -1, 0], [0.5, 0.5, 0.5]); } });
  // body frame round the top of the back: x forward
  one('kPack', q => { q.rbox ? q.box(-1.5, -3.1, -1.25, 0, 1.1, 1.25, W) : 0; q.box(-1.95, -2.9, -1, -1.5, -0.9, 1, [0.8, 0.8, 0.8]); q.box(-1.52, -0.6, -1.05, -1.48, -0.5, 1.05, [0.2, 0.2, 0.2]); q.box(-1.3, 1.1, -0.9, -0.2, 1.35, 0.9, [0.85, 0.85, 0.85]); for (const s of [-1, 1]) { sBeam(q, [-0.1, 1, s * 0.85], [0.85, 1.42, s * 1.05], 0.3, [0.3, 0.3, 0.3]); sBeam(q, [0.85, 1.42, s * 1.05], [1.62, 0.1, s * 1.1], 0.3, [0.3, 0.3, 0.3]); sBeam(q, [1.62, 0.1, s * 1.1], [0.9, -2.2, s * 1.5], 0.22, [0.3, 0.3, 0.3]); } });
  one('kSling', q => { const d = [0.35, 0.35, 0.35]; sBeam(q, [0.9, 1.55, -1.3], [1.68, -0.5, 0], 0.26, d); sBeam(q, [1.68, -0.5, 0], [1.2, -3.6, 1.7], 0.26, d); sBeam(q, [0.9, 1.55, -1.3], [-0.35, 0.2, -0.4], 0.26, d); sBeam(q, [-0.35, 0.2, -0.4], [0.5, -3.6, 1.9], 0.26, d); q.box(-0.4, -5.2, 1.75, 1.7, -3.4, 2.4, W); q.box(-0.4, -4.1, 2.4, 1.7, -3.4, 2.5, [0.8, 0.8, 0.8]); });
  // in the hand, hanging
  one('kHand', q => { sBeam(q, [-0.6, -1, 0], [0, 0, 0], 0.12, [0.4, 0.4, 0.4]); sBeam(q, [0.6, -1, 0], [0, 0, 0], 0.12, [0.4, 0.4, 0.4]); q.box(-1.1, -2.7, -0.4, 1.1, -1, 0.4, W); q.box(-0.2, -1.5, -0.45, 0.2, -1.2, 0.45, [1.6, 1.3, 0.6]); });
  one('kNylon', q => { loft(q, [[-2.9, 0.5, 0.35], [-2.5, 0.95, 0.7], [-1.6, 0.85, 0.6], [-0.7, 0.4, 0.2], [0, 0.12, 0.08]], 9, W, true, false); });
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
  for (const [m, c] of k.h) if (!(helm && (m === 'kCap' || m === 'kPhones')) && !(L.act && m === 'kMask' && /drink|cheers|eat|smoke/.test(L.act))) m === 'shades' ? hp(PM[m], c, 0.98, -0.3, 0.32) : hp(PM[m], c, 1.2, -0.72, 0.1);
  const sit = !!L.act && !/phone|text/.test(L.act);
  if (k.b && !(sit && k.b[0] === 'kPack')) { rigOut(_BM, RB['spine.003'], yo); const x = _BM[3], y = _BM[7], z = _BM[11]; rigOut(_BM, RB.head, yo); const p = Math.atan2(_BM[3] - x, Math.max(0.5, _BM[7] - y)); partAt(PM[k.b[0]], x - 0.75, y + 1.1, z, 0, clamp(p - 0.28, -0.2, 0.6) * 0.7, 0, k.b[1]); }
  if (k.n && !L.act && !o.wave && !o.gun && !o.blade) { rigOut(_BM, RB['hand.L'], yo); const p = m34pt(_BM, RIGC.palmL); partAt(PM[k.n[0]], p[0], p[1] - 0.2, p[2], 0, 0, 0, k.n[1]); }
}
