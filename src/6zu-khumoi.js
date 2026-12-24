/* =====================================================================
   6zu-khumoi.js: two new districts (the player asked for them).
   KHU BIỆT THỰ VƯỜN SAO, just south of the city: gated avenue, modern villas with pools, a club, three glass towers.
   KHU TÂM LINH TĨNH TÂM, between the city and Gia Lâm: a three-door gate, lotus pond, nine-storey tower, bell and drum
   houses, the main hall and a great seated Buddha on a terrace.
   Every shape is described once and read twice: at load it gives the walls (KM.draw false), when the city is
   built it gives the picture (KM.draw true). Own random numbers: the old city stays where it was.
   ===================================================================== */
var KM_ON;   // var: asked for by surfaceAt before this file has run
const KM = { draw: false, t: 0, seen: {}, day: 0, bells: 0, bellT: 0, L: { x0: 2756, x1: 4944, y0: 6500, y1: 7064, bl: 6840, gx: 3812 }, T: { x0: -1830, x1: -1030, y0: 2060, y1: 2700, cy: 2380 }, loung: [], pool: null, bar: null, way: {} };
const kmX = a => -1030 - a, kmY = b => 2380 + b;   // the temple's own axes: a from the gate inward (west), b to the side
const kmInV = (x, y, m) => x > KM.L.x0 - m && x < KM.L.x1 + m && y > KM.L.y0 - m && y < KM.L.y1 + m;
const kmInT = (x, y, m) => x > KM.T.x0 - m && x < KM.T.x1 + m && y > KM.T.y0 - m && y < KM.T.y1 + m;
const kmIn = (x, y) => kmInV(x, y, 8) || (kmInT(x, y, 46) && (kmInT(x, y, 8) || Math.abs(y - 2380) < 118));
// asphalt of the avenue inside, its two ends and the north gate (surfaceAt)
function kmRoad(x, y) { if (!KM_ON) return false; const L = KM.L; return x > 2680 && x < 5020 && (Math.abs(y - L.bl) < 34 || (Math.abs(x - L.gx) < 30 && y > 6470 && y < L.bl)); }
const KC = (h, m) => mat(rgb01(h), m);
const KMC = {
  white: KC('#efeee9', 20), sand: KC('#d9cdb8', 20), dark: KC('#4a4e52', 20), gray: KC('#8f9294', 7), wood: KC('#8a5a34', 10), stone: KC('#b9b3a6', 16), black: [0.13, 0.14, 0.15, 18], steel: [0.62, 0.64, 0.66, 18],
  glass: [0.17, 0.26, 0.32, 21], lawn: KC('#5c8a3c', 4), hedge: KC('#38602c', 4), pave: KC('#b8b2a6', 2), asph: null, water: [0.12, 0.55, 0.66, 20], pool: KC('#8fd0dc', 15), deck: KC('#a9794c', 10), slab: KC('#dddbd4', 20),
  red: KC('#7a2b1c', 20), tile: KC('#8e4630', 9), och: KC('#d3a04a', 6), gold: [0.86, 0.64, 0.2, 18], jade: [0.93, 0.92, 0.87, 20], bronze: [0.42, 0.31, 0.16, 18], granite: KC('#9d978a', 16), brick: KC('#a86a4a', 3), pond: [0.13, 0.27, 0.22, 20]
};
/* ---------- the pen ---------- */
// a box; s: it is a wall too (and hides what is behind it for the camera)
function kBox(x0, y0, z0, x1, y1, z1, col, s, top) {
  if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
  if (KM.up) KM.up.g.box(x0 - KM.up.x, y0, z0 - KM.up.z, x1 - KM.up.x, y1, z1 - KM.up.z, col, top || col, true);
  else if (KM.draw) { chunkAt((x0 + x1) / 2, (z0 + z1) / 2).g.solid.box(x0, y0, z0, x1, y1, z1, col, top || col, y0 > 3); if (s && y1 > 14) hgMark(x0, z0, x1, z1, y1); }
  else if (s) addSolid(x0, z0, x1, z1, y1 > 17);
}
function kFlat(x0, z0, x1, z1, y, col) { if (!KM.draw) return; for (let x = x0; x < x1; x += 400) for (let z = z0; z < z1; z += 400) { const e = Math.min(x1, x + 400), f = Math.min(z1, z + 400); chunkAt((x + e) / 2, (z + f) / 2).g.ground.flat(x, z, e, f, y, col); } }
function kCyl(x, z, y0, y1, r, n, col, s, top) { if (KM.draw) chunkAt(x, z).g.solid.cyl(x, z, y0, y1, r, n, col, top || col); else if (s) addCirc(x, z, r, 'post'); }
function kGlow(x0, y0, z0, x1, y1, z1, c) { if (KM.up) { KM.up.n.box(x0 - KM.up.x, y0, z0 - KM.up.z, x1 - KM.up.x, y1, z1 - KM.up.z, c, c, true); return; } if (KM.draw) chunkAt((x0 + x1) / 2, (z0 + z1) / 2).g.nglow.box(x0, y0, z0, x1, y1, z1, c, c, true); }
// a smooth egg: the statue, bells, petals
function kEll(g, cx, cy, cz, rx, ry, rz, col, nu, nv) {
  nu = nu || 14; nv = nv || 9; const P = (i, j) => { const a = i / nu * TAU, b = (j / nv - 0.5) * Math.PI, c = Math.cos(b); return [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c]; }, base = g.vc; g.grow((nu + 1) * (nv + 1), nu * nv * 6);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = P(i, j), n = [p[0] / rx, p[1] / ry, p[2] / rz], l = Math.hypot(n[0], n[1], n[2]) || 1; g.v(cx + p[0] * rx, cy + p[1] * ry, cz + p[2] * rz, [n[0] / l, n[1] / l, n[2] / l], col); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; g.I[g.ic++] = a; g.I[g.ic++] = c; g.I[g.ic++] = b; g.I[g.ic++] = b; g.I[g.ic++] = c; g.I[g.ic++] = d; }
}
// a tiled roof with hollow slopes and lifted corners over x0..x1, z0..z1. s1 < 1: only the lower skirt of a two-tier roof
function kRoof(x0, z0, x1, z1, y, h, lift, col, s1) {
  if (!KM.draw) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, HX = (x1 - x0) / 2, HZ = (z1 - z0) / 2, m = Math.min(HX, HZ), g = chunkAt(cx, cz).g.solid, S = s1 || 1, RX = HX - m * 0.94, RZ = HZ - m * 0.94, nt = 8, ns = 4, und = KC('#54301f', 10);
  const pt = (side, t, s) => { const ax = lerp(HX, RX, s), az = lerp(HZ, RZ, s), q = Math.abs(t), yy = y + h * (0.5 * s + 0.5 * s * s) + lift * q * q * q * q * (1 - s) * (1 - s), o = 1 + 0.035 * q ** 6 * (1 - s); return side === 0 ? [cx + ax * t * o, yy, cz - az * o] : side === 1 ? [cx + ax * o, yy, cz + az * t * o] : side === 2 ? [cx - ax * t * o, yy, cz + az * o] : [cx - ax * o, yy, cz - az * t * o]; };
  for (let sd = 0; sd < 4; sd++) for (let i = 0; i < nt; i++) for (let j = 0; j < ns; j++) {
    const t0 = -1 + 2 * i / nt, t1 = -1 + 2 * (i + 1) / nt, a0 = S * j / ns, a1 = S * (j + 1) / ns, A = pt(sd, t0, a0), B = pt(sd, t1, a0), C = pt(sd, t1, a1), D = pt(sd, t0, a1);
    const u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], v = [D[0] - B[0], D[1] - B[1], D[2] - B[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[1] < 0) n = n.map(q => -q); if (Math.hypot(n[0], n[1], n[2]) < 1e-3) continue;
    g.quad(A, B, C, D, n, col); if (j < 2) { const k = q => [q[0], q[1] - 1.6, q[2]]; g.quad(k(A), k(B), k(C), k(D), [-n[0], -n[1], -n[2]], und); if (!j) g.quad(A, B, k(B), k(A), [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][sd], shade(col, 0.8).concat(9)); }
  }
  // the hips and the ridge, their ends curling up
  const rib = KC('#6d3423', 20); for (let sd = 0; sd < 4; sd++) for (let j = 0; j < 4; j++) { const A = pt(sd, 1, S * j / 4), B = pt(sd, 1, S * (j + 1) / 4); A[1] += 0.8; B[1] += 0.8; sBeam(g, A, B, 2.2, rib); if (!j) sBeam(g, A, [A[0] + (A[0] - B[0]) * 0.18, A[1] + lift * 0.45 + 2, A[2] + (A[2] - B[2]) * 0.18], 1.7, rib); }
  if (S === 1) { const yy = y + h, lx = RX > RZ, L = lx ? RX : RZ, Q = (d, e) => lx ? [cx + d, yy + e, cz] : [cx, yy + e, cz + d]; sBeam(g, Q(-L, 1), Q(L, 1), 3.2, rib); for (const s of [-1, 1]) { sBeam(g, Q(s * L, 1), Q(s * (L + 4), 6), 2.6, rib); sBeam(g, Q(s * (L + 4), 6), Q(s * (L + 1), 10), 1.8, rib); } }
}
// one flared ring of tiles round an n-sided tower
function kRing(g, cx, cz, r0, r1, y, h, n, col) {
  for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, b = (k + 1.5) / n * TAU, m = (a + b) / 2, P = (r, q, yy) => [cx + Math.cos(q) * r, yy, cz + Math.sin(q) * r], up = [Math.cos(m) * h, r1 - r0, Math.sin(m) * h];
    const M = P(r1 * Math.cos(Math.PI / n), m, y - 0.4), Mi = P(r0 * Math.cos(Math.PI / n), m, y + h); for (const [e, i] of [[a, 1], [b, 0]]) { g.quad(P(r0, e, y + h), Mi, M, P(r1, e, y + 2.4), up, col); g.quad(P(r0, e, y - 0.4), [Mi[0], y - 0.4, Mi[2]], [M[0], y - 1.2, M[2]], P(r1, e, y + 1.4), [0, -1, 0], KMC.red); } }
}

// a lotus petal leaning out from the ring: a pointed, hollow leaf
function kPetal(g, cx, cz, a, r, y, w, h, out, col) {
  const c = Math.cos(a), s = Math.sin(a), P = (u, t) => { const q = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) ** 0.7 * (t > 0.99 ? 0 : 1), R = r + out * Math.sin(t * 1.9) + (1 - u * u) * w * 0.28 * q; return [cx + c * R - s * u * w * q, y + h * t, cz + s * R + c * u * w * q]; };
  for (let j = 0; j < 4; j++) for (const [u0, u1] of [[-1, -0.4], [-0.4, 0.4], [0.4, 1]]) { const m = (u0 + u1) / 2, n = [c - s * m * 0.7, 0.25 - j * 0.1, s + c * m * 0.7]; g.quad(P(u0, j / 4), P(u1, j / 4), P(u1, (j + 1) / 4), P(u0, (j + 1) / 4), n, col); g.quad(P(u0, j / 4), P(u1, j / 4), P(u1, (j + 1) / 4), P(u0, (j + 1) / 4), n.map(q => -q), shade(col, 0.85).concat(20)); }
}

/* ---------- 1. the villas ---------- */
// style: wall colour, second colour, a third floor, wood on the upper floor
const KM_ST = [['white', 'dark', 0, 1], ['white', 'wood', 1, 0], ['sand', 'white', 0, 1], ['dark', 'white', 1, 1], ['white', 'stone', 0, 0]];
// paint: name, colour; the first is the house as it was built
const BT_PAINT = [['Như cũ', null], ['Trắng sứ', '#efeee9'], ['Vàng nghệ', '#e0ad4a'], ['Xanh ngọc', '#7fb8a4'], ['Xanh biển', '#5b86b4'], ['Hồng đất', '#c98a78'], ['Xám khói', '#6d7276'], ['Đỏ mận', '#7a2b30'], ['Đen than', '#2e3033']];
// the villas one can buy (6zw-bietthu.js): number in KM.villas -> name, price
const BT_SALE = {
  10: { name: 'BIỆT THỰ SAO HÔM', price: 400000, about: 'Nhỏ xinh, sát đại lộ' },
  2: { name: 'BIỆT THỰ SAO MAI', price: 700000, about: 'Vườn rộng, hồ bơi dài' },
  6: { name: 'BIỆT THỰ BẮC ĐẨU', price: 1200000, about: 'Ba tầng, to nhất khu' },
};
function kmVilla(V) {
  const rnd = mulberry32(9100 + V.i * 37), C = KMC, st = KM_ST[V.i % KM_ST.length], w1 = C[st[0]], w2 = C[st[1]], D = V.D, h0 = D - 128, h1 = D - 8, X = u => V.x + (V.mir ? 195 - u : u), Z = d => V.y + V.dir * d, f = -V.dir;
  const sale = BT_SALE[V.i]; if (sale && !KM.draw) btSetup(V); const up = on => { KM.up = on && sale && KM.draw ? V.up : null; }; if (sale && KM.draw) V.up = { x: V.H.cx, z: V.H.cy, g: new Geo(), n: new Geo() };   // up: what goes into the mesh of the upper floors
  const B = (u0, u1, d0, d1, y0, y1, c, s, top) => kBox(X(u0), y0, Z(d0), X(u1), y1, Z(d1), c, s, top);
  // glass across the front, a frame, and at night a warm room behind some of the panes
  const glass = (u0, u1, d, y0, y1, n, open) => {   // open: the panes are drawn with the room behind (nnVilla)
    if (!open) B(u0, u1, d, d - 0.6, y0, y1, C.glass); for (let k = 0; k <= n; k++) { const u = lerp(u0, u1, k / n); B(u - 0.45, u + 0.45, d, d - 1.2, y0, y1, C.black); }
    for (let k = 0; k < n; k++) if (rnd() < 0.62) { const a = lerp(u0, u1, k / n) + 0.8, b = lerp(u0, u1, (k + 1) / n) - 0.8, x = [X(a), X(b)].sort((p, q) => p - q); kGlow(x[0], y0 + 1, Math.min(Z(d - 0.7), Z(d - 0.9)), x[1], y1 - 1, Math.max(Z(d - 0.7), Z(d - 0.9)), rnd() < 0.7 ? [0.95, 0.74, 0.42] : [0.86, 0.84, 0.76]); }
  };
  kFlat(Math.min(X(0), X(195)), Math.min(Z(0), Z(D)), Math.max(X(0), X(195)), Math.max(Z(0), Z(D)), 0.18, C.lawn);
  // drive and front path
  kFlat(Math.min(X(134), X(172)), Math.min(Z(-2), Z(h0 + 26)), Math.max(X(134), X(172)), Math.max(Z(-2), Z(h0 + 26)), 0.3, C.stone); for (let d = 6; d < h0 + 12; d += 9) B(108, 122, d, d + 6, 0, 0.7, C.slab);
  // ground floor, garage, upper floor pushed out over the terrace, perhaps a third
  if (sale) { btRooms(V, B, w1, C); glass(24, 100, h0 + 16, 2, 30, 6, 1); } else { B(18, 120, h0 + 16, h1, 0, 33, w1, 1); glass(24, 100, h0 + 16, 2, 30, 6); B(103, 116, h0 + 15.6, h0 + 15, 0, 25, C.wood); B(114, 114.6, h0 + 15, h0 + 14.4, 10, 15, C.steel); }
  B(120, 184, h0 + 26, h1 - 14, 0, 30, w2, 1); B(127, 178, h0 + 25.8, h0 + 25, 0, 25, C.steel); for (let y = 5; y < 25; y += 5) B(127, 178, h0 + 25, h0 + 24.8, y, y + 0.4, C.black);
  B(118, 187, h0 + 18, h1 - 12, 30, 32.4, C.slab); up(1); B(6, 128, h0 - 6, h1 + 2, 33, 36, C.slab);
  if (sale) { btPen(V, 'u'); B(10, 118, h0 + 2, h1 - 4, 36, 68, C.white); btPen(V, null); up(1); } else B(10, 118, h0 + 2, h1 - 4, 36, 68, w1, 0); if (KM.draw && !sale) hgMark(Math.min(X(6), X(187)), Math.min(Z(h0 - 6), Z(h1)), Math.max(X(6), X(187)), Math.max(Z(h0 - 6), Z(h1)), 72);
  if (st[3]) { glass(14, 76, h0 + 2, 38, 66, 4); B(78, 118.4, h0 + 1.6, h0 + 0.8, 36, 68, C.wood); for (let u = 80; u < 118; u += 3.2) B(u, u + 1.1, h0 + 0.8, h0 - 0.4, 37, 67, C.wood); } else { glass(14, 60, h0 + 2, 38, 66, 3); glass(70, 114, h0 + 2, 38, 66, 3); }
  B(6, 122, h0 - 5, h1, 68, 71, C.slab);
  // glass balustrades: the balcony and the terrace over the garage
  for (const [a, b, d, y] of [[7, 118, h0 - 5, 36], [122, 186, h0 + 19, 32.4]]) { B(a, b, d, d - 0.3, y + 1, y + 10, [0.5, 0.62, 0.66, 21]); B(a, b, d + 0.2, d - 0.6, y + 10, y + 10.7, C.steel); }
  up(0); for (const u of [10, 116]) B(u - 1, u + 1, h0 - 4, h0 - 2, 0, 33, C.steel);
  up(1); if (st[2]) { B(36, 104, h0 + 30, h1 - 12, 71, 99, w2); glass(42, 98, h0 + 30, 73, 97, 4); B(30, 110, h0 + 22, h1 - 6, 99, 102, C.slab); } else { for (let k = 0; k < 3; k++) B(30 + k * 24, 50 + k * 24, h0 + 40, h0 + 66, 72, 73.5, [0.08, 0.12, 0.24, 21]); B(88, 100, h1 - 34, h1 - 22, 71, 80, C.steel); }
  up(0); if (sale && KM.draw) { const H = V.H; H.im = IM['home' + H.i] = glInst(V.up.g, 1); H.imN = V.up.n.ic === 0 ? null : IM['homeN' + H.i] = glInst(V.up.n, 1); V.up = null; if (!IM.btDoor) btMeshes(); const a = [X(62), X(118)].sort((p, q) => p - q); signBoard(chunkAt(a[0], Z(0)), sale.name.slice(9), '#ffe9b8', 'label', a[0], a[1], Z(-0.4), 1, 8.6, V.dir < 0 ? 'S' : 'N'); }
  // the pool with its deck, loungers
  const p0 = 16, p1 = Math.max(p0 + 26, h0 - 24); B(16, 98, p0 - 5, p1 + 7, 0, 0.9, C.deck); B(20, 94, p0, p1, 0.9, 1.5, C.pool, 1); B(22, 92, p0 + 2, p1 - 2, 1.5, 1.7, C.water);
  if (KM.draw && !LOWEND) for (const u of [30, 84]) kGlow(X(u) - 1.5, 1.7, Z((p0 + p1) / 2) - 1.5, X(u) + 1.5, 1.9, Z((p0 + p1) / 2) + 1.5, [0.4, 0.95, 1]);
  // the wall on the street, gate posts with lamps, hedges between the gardens
  B(0, 128, 0, 2.4, 0, 9, w2, 1); B(178, 195, 0, 2.4, 0, 9, w2, 1); B(3, 126, 2.6, 6.4, 0, 12, C.hedge); for (const u of [130, 176]) { B(u - 2, u + 2, -0.4, 3.6, 0, 15, C.stone, 1); kGlow(X(u) - 1.4, 15, Z(1.6) - 1.4, X(u) + 1.4, 17.4, Z(1.6) + 1.4, [1, 0.86, 0.58]); }
  B(0, 3, 6, D, 0, 13, C.hedge, 1); B(192, 195, 6, D, 0, 13, C.hedge, 1); B(0, 195, D - 2, D, 0, 15, C.hedge, 1);
  if (KM.draw) { const s = chunkAt(X(8), Z(12)).g.solid; for (let k = 0; k < 5; k++) { const u = 104 + (k % 2) * 20, d = 14 + k * (h0 - 20) / 5; crown(s, X(u), 5, Z(d), 4.6 + rnd() * 1.6, 0.9, rgb01(k % 2 ? '#4a7a36' : '#6a8f3a'), 900 + V.i * 9 + k); } for (const u of [122, 186]) prPut(rnd() < 0.5 ? 'pot1' : 'pot2', X(u), 0.2, Z(h0 + 22), rnd() * TAU, 1.3); }
  else { for (const [u, d] of [[10, 12], [102, p1 - 4]]) { palms.push({ x: X(u), y: Z(d), r: 15 + rnd() * 4, rot: rnd() * TAU }); addCirc(X(u), Z(d), 4, 'palm'); } if (V.i % 4 !== 2) { const t = [['sport', 'sport_f8'], ['sport', 'sport_sv'], ['sedan', 'sedan_lux'], ['sport', 'sport_hy'], ['sedan', 'suv_lx'], ['sport', 'sport_gt']][V.i % 6]; spots.push({ x: X(153), y: Z(h0 - 6), a: V.dir > 0 ? -Math.PI / 2 : Math.PI / 2, type: t[0], model: t[1] }); } if (V.i % 2) lights.push({ x: X(100), y: Z(40), r: 90, warm: true }); }
}
// a glass tower on a two-storey base
function kmTower(cx, cz, rx, rz, H, seed, name) {
  const C = KMC, rnd = mulberry32(seed), n = 28; kBox(cx - 72, 0, cz - 54, cx + 72, 44, cz + 54, C.glass, 1, C.gray); kBox(cx - 76, 44, cz - 58, cx + 76, 48, cz + 58, C.slab); kBox(cx - 73, 0, cz - 55, cx + 73, 3, cz + 55, C.stone);
  if (!KM.draw) return;
  const g = chunkAt(cx, cz).g; for (let x = -72; x <= 72; x += 12) for (const s of [-1, 1]) kBox(cx + x - 0.7, 3, cz + s * 54, cx + x + 0.7, 44, cz + s * 55.2, C.steel); for (let z = -54; z <= 54; z += 12) for (const s of [-1, 1]) kBox(cx + s * 72, 3, cz + z - 0.7, cx + s * 73.2, 44, cz + z + 0.7, C.steel);
  for (let x = -66; x < 66; x += 12) if (rnd() < 0.8) kGlow(cx + x + 1, 5, cz - 54.6, cx + x + 11, 21, cz - 54.4, [0.95, 0.78, 0.5]);
  kBox(cx - 22, 24, cz - 74, cx + 22, 26.5, cz - 54, C.white); for (const s of [-1, 1]) kCyl(cx + s * 19, cz - 71, 0, 24, 1.2, 8, C.steel); kBox(cx - 12, 0, cz - 55.6, cx + 12, 20, cz - 55.2, C.black);
  signBoard(chunkAt(cx, cz), name, '#ffe9b8', 'label', cx - 40, cx + 40, cz - 58.6, 45, 60, 'N');
  // the shaft: a glass oval, white floor edges that swell and shrink so the sides ripple
  g.solid.cyl(cx, cz, 48, H, rx, n, C.glass, C.gray, rz); const F = Math.round((H - 48) / 33), W = (k, f) => 2 + 5 * (0.5 + 0.5 * Math.sin(k / n * TAU * 2 + f * 0.32 + seed));
  for (let f = 0; f <= F; f++) { const y = 48 + f * (H - 48) / F; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, w0 = W(k, f), w1 = W(k + 1, f), P = (q, w, yy) => [cx + Math.cos(q) * (rx + w), yy, cz + Math.sin(q) * (rz + w)], m = (a + b) / 2;
    g.solid.quad(P(a, w0, y), P(b, w1, y), P(b, w1, y + 3), P(a, w0, y + 3), [Math.cos(m), 0, Math.sin(m)], C.white); g.solid.quad(P(a, -1, y + 3), P(b, -1, y + 3), P(b, w1, y + 3), P(a, w0, y + 3), [0, 1, 0], C.slab); g.solid.quad(P(a, -1, y), P(b, -1, y), P(b, w1, y), P(a, w0, y), [0, -1, 0], C.slab);
    if (f < F && rnd() < 0.34) { const e = 0.35, c = rnd() < 0.75 ? [0.95, 0.76, 0.46] : [0.8, 0.86, 0.9]; g.nglow.quad(P(a, e, y + 4), P(b, e, y + 4), P(b, e, y + 31), P(a, e, y + 31), [Math.cos(m), 0, Math.sin(m)], c); } } }
  g.solid.cyl(cx, cz, H, H + 14, rx * 0.6, 20, C.steel, C.gray, rz * 0.6); g.solid.cyl(cx, cz, H + 14, H + 70, 1.2, 6, C.steel); g.glow.box(cx - 1.6, H + 70, cz - 1.6, cx + 1.6, H + 73, cz + 1.6, rgb01('#ff4040')); hgMark(cx - rx, cz - rz, cx + rx, cz + rz, H);
}
// the club: a glass pavilion, the big pool, loungers under umbrellas, the pool bar
function kmClub() {
  const C = KMC, x0 = 3626, x1 = 3994, y0 = 6892, y1 = 7060; kFlat(x0, y0, x1, y1, 0.2, C.stone);
  const P = KM.pool = { x0: 3700, x1: 3850, y0: 6922, y1: 6992 }; kBox(P.x0 - 4, 0, P.y0 - 4, P.x1 + 4, 1.4, P.y1 + 4, C.slab, 0); if (!KM.draw) addSolid(P.x0, P.y0, P.x1, P.y1, false); kBox(P.x0, 1.4, P.y0, P.x1, 1.6, P.y1, C.water);
  for (let k = 1; k < 5; k++) kBox(P.x0 + 6, 1.6, lerp(P.y0, P.y1, k / 5) - 0.5, P.x1 - 6, 1.65, lerp(P.y0, P.y1, k / 5) + 0.5, [0.75, 0.86, 0.9, 20]); for (const x of [P.x0 + 12, P.x1 - 12]) for (const y of [P.y0 + 10, P.y1 - 10]) kGlow(x - 3, 1.65, y - 3, x + 3, 1.75, y + 3, [0.4, 0.95, 1]);
  // the pavilion at the back
  kBox(3690, 0, 7012, 3930, 36, 7056, C.glass, 1, C.gray); kBox(3680, 36, 7000, 3940, 40, 7060, C.white); for (let x = 3690; x <= 3930; x += 15) { kBox(x - 0.7, 0, 7010.6, x + 0.7, 36, 7012, C.black); if (x < 3930) kGlow(x + 1.4, 2, 7011.6, x + 13.6, 32, 7011.8, (x / 15) % 3 ? [0.95, 0.78, 0.5] : [0.55, 0.45, 0.3]); } for (const x of [3684, 3768, 3852, 3936]) kCyl(x, 7002, 0, 36, 1.4, 10, C.steel, 1);
  if (KM.draw) signBoard(chunkAt(3810, 7000), 'CLB VƯỜN SAO', '#e9c46a', 'label', 3740, 3880, 6999.6, 37, 56, 'N');
  // the bar by the water
  KM.bar = [3890, 6940]; kBox(3874, 0, 6952, 3906, 10.4, 6958, C.wood, 1, C.stone); kBox(3872, 25, 6938, 3908, 27, 6972, C.deck); for (const [x, y] of [[3874, 6940], [3906, 6940], [3874, 6970], [3906, 6970]]) kCyl(x, y, 0, 25, 0.8, 6, C.wood, 1); kBox(3876, 0, 6966, 3904, 16, 6969, C.wood, 1);
  if (KM.draw) { const g = chunkAt(3890, 6960).g; ['#e0a030', '#3faa55', '#d8e8f0', '#b5402a', '#f0d060', '#e0a030', '#d8e8f0'].forEach((c, k) => g.solid.cyl(3879 + k * 3.6, 6967.4, 16, 19, 0.6, 6, rgb01(c).concat(20))); for (let k = 0; k < 4; k++) { g.solid.cyl(3878 + k * 8, 6946, 0, 7.6, 0.4, 6, C.steel); g.solid.cyl(3878 + k * 8, 6946, 7.6, 8.4, 1.7, 8, C.wood, C.wood); } kGlow(3874, 24.4, 6938.2, 3906, 24.9, 6938.6, [1, 0.8, 0.5]); }
  // loungers in pairs round the pool, an umbrella each pair
  const row = []; for (let k = 0; k < 6; k++) row.push([3712 + k * 25, 6908, Math.PI / 2], [3712 + k * 25, 7003 - 1, -Math.PI / 2]); for (let k = 0; k < 3; k++) row.push([3682, 6932 + k * 24, 0]);
  row.forEach(([x, y, a], i) => {   // a: the way the feet point (to the water)
    if (!KM.draw) { KM.loung.push({ x, y, a }); return; } const g = chunkAt(x, y).g.solid, c = Math.cos(a), s = Math.sin(a), P2 = (u, v, h) => [x + c * u - s * v, h, y + s * u + c * v]; g.rbox(x + c * 2.5, y + s * 2.5, a, 13, 6.4, 2.6, 3.3, C.white); g.quad(P2(-4, -3.2, 3.3), P2(-4, 3.2, 3.3), P2(-10, 3.2, 8.4), P2(-10, -3.2, 8.4), [c * 0.6, 0.8, s * 0.6], C.white); g.quad(P2(-4, -3.2, 3), P2(-4, 3.2, 3), P2(-10, 3.2, 8.1), P2(-10, -3.2, 8.1), [-c * 0.6, -0.8, -s * 0.6], C.wood); for (const u of [-3, 8]) for (const v of [-2.7, 2.7]) { const q = P2(u, v, 0); g.box(q[0] - 0.3, 0, q[2] - 0.3, q[0] + 0.3, 2.6, q[2] + 0.3, C.wood); }
    if (i % 4 < 2 && i < 12) { const q = P2(-7, 6.5, 0); g.cyl(q[0], q[2], 0, 25, 0.5, 6, C.white); g.cone(q[0], q[2], 21, 26, 12, 8, KC(i % 8 < 4 ? '#e8e2d2' : '#2f6f7a', 20)); }
  });
  if (!KM.draw) { for (const [x, y] of [[3640, 6910], [3640, 6980], [3640, 7040], [3980, 6910], [3980, 6990], [3980, 7044]]) { palms.push({ x, y, r: 18, rot: x + y }); addCirc(x, y, 4, 'palm'); } lights.push({ x: 3780, y: 6955, r: 170 }); }
  else for (const [x, y] of [[3660, 6900], [3920, 6900], [3676, 7008], [3946, 7008]]) prPut('planter', x, 0.2, y, 0, 1.2);
}
function kmLuxury() {
  const L = KM.L, C = KMC, bl = L.bl, gx = L.gx, asph = KM.draw ? cc('asphalt') : null, line = KM.draw ? cc('line') : null;
  // lawns, the avenue from side road to side road, the north entrance, pavements
  kFlat(L.x0, L.y0, L.x1, L.y1, 0.12, C.lawn); kFlat(2686, bl - 34, 5014, bl + 34, 0.24, asph); kFlat(gx - 30, 6478, gx + 30, bl - 34, 0.24, asph);
  if (KM.draw) { for (let x = 2700; x < 5000; x += 34) if (Math.abs(x + 9 - gx) > 44) kFlat(x, bl - 0.8, x + 18, bl + 0.8, 0.3, line); for (let y = 6496; y < bl - 50; y += 34) kFlat(gx - 0.8, y, gx + 0.8, y + 18, 0.3, line); }
  for (const [a, b] of [[L.x0, gx - 30], [gx + 30, L.x1]]) kBox(a, 0, bl - 50, b, 1.1, bl - 34, C.pave); kBox(L.x0, 0, bl + 34, L.x1, 1.1, bl + 50, C.pave); for (const s of [-1, 1]) kBox(gx + s * 30, 0, L.y0, gx + s * 40, 1.1, bl - 50, C.pave);
  // the fence round it all: low stone, steel bars between pillars
  const fence = (x0, y0, x1, y1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 44)), h = x1 !== x0; if (!KM.draw) { addSolid(Math.min(x0, x1) - 1.5, Math.min(y0, y1) - 1.5, Math.max(x0, x1) + 1.5, Math.max(y0, y1) + 1.5, false); return; } for (let k = 0; k < n; k++) { const ax = lerp(x0, x1, k / n), ay = lerp(y0, y1, k / n), bx = lerp(x0, x1, (k + 1) / n), by = lerp(y0, y1, (k + 1) / n), q = h ? [0, 1.2] : [1.2, 0], r = h ? [0, 0.3] : [0.3, 0]; kBox(ax - 2, 0, ay - 2, ax + 2, 19, ay + 2, C.stone); kBox(ax - q[0], 0, ay - q[1], bx + q[0], 4.5, by + q[1], C.stone); for (const y of [7, 16.5]) kBox(ax - r[0], y, ay - r[1], bx + r[0], y + 0.8, by + r[1], C.black); for (let j = 1; j < 10; j++) { const px = lerp(ax, bx, j / 10), py = lerp(ay, by, j / 10); kBox(px - 0.25, 4.5, py - 0.25, px + 0.25, 18, py + 0.25, C.black); } } kBox(x1 - 2, 0, y1 - 2, x1 + 2, 19, y1 + 2, C.stone); };
  fence(L.x0, L.y0, gx - 46, L.y0); fence(gx + 46, L.y0, L.x1, L.y0); fence(L.x0, L.y1, L.x1, L.y1); for (const x of [L.x0, L.x1]) { fence(x, L.y0, x, bl - 52); fence(x, bl + 52, x, L.y1); }
  // the three gates: white frames over the road; the guard's box at the north one
  const arch = (x0, z0, x1, z1) => { const h = x1 - x0 > z1 - z0; for (const [x, z] of h ? [[x0, z0], [x1, z0]] : [[x0, z0], [x0, z1]]) { kBox(x - 4, 0, z - 4, x + 4, 62, z + 4, C.white, 1); kBox(x - 4.4, 0, z - 4.4, x + 4.4, 14, z + 4.4, C.stone); kGlow(x - 4.6, 20, z - 4.6, x + 4.6, 21, z + 4.6, [1, 0.8, 0.5]); } if (h) { kBox(x0 - 12, 56, z0 - 5, x1 + 12, 61, z0 + 5, C.white); kBox(x0 - 20, 63, z0 - 7, x1 + 6, 65.5, z0 + 7, C.wood); } else { kBox(x0 - 5, 56, z0 - 12, x0 + 5, 61, z1 + 12, C.white); kBox(x0 - 7, 63, z0 - 20, x0 + 7, 65.5, z1 + 6, C.wood); } };
  arch(gx - 40, 6506, gx + 40, 6506); arch(L.x0, bl - 44, L.x0, bl + 44); arch(L.x1, bl - 44, L.x1, bl + 44);
  if (KM.draw) { signBoard(chunkAt(gx, 6506), 'VƯỜN SAO', '#ffe9b8', 'label', gx - 38, gx + 38, 6500.6, 41, 55, 'N'); signBoard(chunkAt(L.x0, bl), 'VƯỜN SAO', '#ffe9b8', 'label', bl - 38, bl + 38, L.x0 - 5.4, 41, 55, 'W'); signBoard(chunkAt(L.x1, bl), 'VƯỜN SAO', '#ffe9b8', 'label', bl - 38, bl + 38, L.x1 + 5.4, 41, 55, 'E'); }
  kBox(gx + 54, 0, 6512, gx + 72, 26, 6532, C.white, 1, C.slab); kBox(gx + 52, 26, 6508, gx + 76, 28, 6536, C.wood); kBox(gx + 53.4, 9, 6514, gx + 54, 22, 6530, C.glass); kBox(gx + 56, 9, 6511.4, gx + 70, 22, 6512, C.glass); kGlow(gx + 53.1, 10, 6515, gx + 53.3, 21, 6529, [0.95, 0.85, 0.6]);
  if (KM.draw) { const g = chunkAt(gx, 6516).g.solid; g.cyl(gx + 44, 6516, 0, 11, 1.6, 8, C.black, C.black); for (let k = 0; k < 7; k++) sBeam(g, [gx + 44 - k * 1.4, 10 + k * 7.6, 6516], [gx + 42.6 - k * 1.4, 17.6 + k * 7.6, 6516], 1.2, KC(k % 2 ? '#d63a2f' : '#f4f2ea', 20)); }
  // the round lawn with a fountain and the name in front of the villas on the east side: a small park
  kFlat(4500, 6530, 4930, 6786, 0.16, C.lawn); kFlat(4500, 6650, 4930, 6662, 0.3, C.pave); kFlat(4709, 6530, 4721, 6786, 0.32, C.pave);
  kCyl(4715, 6656, 0, 3.4, 34, 28, C.stone, 1); if (KM.draw) { const g = chunkAt(4715, 6656).g.solid; g.cyl(4715, 6656, 3.4, 3.6, 31, 28, C.water, C.water); g.cyl(4715, 6656, 3, 12, 3, 12, C.white, C.white); g.cyl(4715, 6656, 12, 13.4, 13, 20, C.white, C.water); g.cyl(4715, 6656, 13, 20, 1.8, 10, C.white, C.white); g.cyl(4715, 6656, 20, 21, 7, 16, C.white, C.water); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; for (let j = 0; j < 4; j++) { const q = j / 4, p = (j + 1) / 4, H = v => 21 + 9 * v - 27 * v * v; sBeam(g, [4715 + Math.cos(a) * (4 + 20 * q), H(q), 6656 + Math.sin(a) * (4 + 20 * q)], [4715 + Math.cos(a) * (4 + 20 * p), H(p), 6656 + Math.sin(a) * (4 + 20 * p)], 0.5, [0.8, 0.9, 0.95, 20]); } } }
  for (const [x, y, a] of [[4670, 6640, 0], [4760, 6640, 0], [4670, 6674, 0], [4760, 6674, 0]]) if (KM.draw) prPut('bench', x, 0.2, y, y < 6656 ? Math.PI / 2 : -Math.PI / 2, 1);
  if (!KM.draw) { const r = mulberry32(7717); withRng(7717, () => { for (let k = 0; k < 26; k++) { const x = 4512 + r() * 410, y = 6536 + r() * 240; if (Math.abs(y - 6656) < 26 || Math.abs(x - 4715) < 26 || dist(x, y, 4715, 6656) < 62 || circAt(x, y, 24)) continue; addTree(x, y, 15 + r() * 7); } }); lights.push({ x: 4715, y: 6656, r: 140, warm: true }); }
  // trees and lamps along the avenue
  if (!KM.draw) { for (let x = 2800, k = 0; x < 4930; x += 76, k++) for (const s of [-1, 1]) { const y = bl + s * 45; if (Math.abs(x - gx) < 60 && s < 0) continue; if ((k + (s > 0 ? 1 : 0)) % 2) { palms.push({ x, y, r: 17, rot: k }); addCirc(x, y, 3.5, 'palm'); } else { lamps.push({ x, y: bl + s * 38, a: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); addCirc(x, bl + s * 38, 2, 'post'); if (k % 4 === (s > 0 ? 1 : 0)) lights.push({ x, y: bl, r: 120 }); } } }
  else for (const V of KM.villas) for (let k = 0; k < 6; k++) if (!V.bt || (V.mir ? k > 3 : k < 2)) crown(chunkAt(V.x, bl).g.solid, V.x + 12 + k * 21, 3, V.y - V.dir * 4, 3.4, 0.9, rgb01(['#5a8a3c', '#b8456a', '#6a8f3a'][k % 3]), V.i * 13 + k);
  for (const V of KM.villas) kmVilla(V);
  kmClub(); kmTower(4110, 6978, 58, 44, 720, 11, 'SAO MAI'); kmTower(4440, 6978, 62, 42, 910, 12, 'SAO HÔM'); kmTower(4770, 6978, 58, 44, 800, 13, 'SAO KHUÊ'); kFlat(4000, 6892, 4940, 7062, 0.2, C.stone);
  if (KM.draw) for (const cx of [4110, 4440, 4770]) for (const s of [-1, 1]) { prPut('planter', cx + s * 40, 0.3, 6914, 0, 1.4); prPut('bench', cx + s * 60, 0.3, 6910, -Math.PI / 2, 1); }
}

/* ---------- 2. the temple ---------- */
function kmTemple() {
  const T = KM.T, C = KMC, B = (a0, a1, b0, b1, y0, y1, c, s, top) => kBox(kmX(a0), y0, kmY(b0), kmX(a1), y1, kmY(b1), c, s, top), cy = (a, b, y0, y1, r, n, c, s) => kCyl(kmX(a), kmY(b), y0, y1, r, n, c, s), roof = (a0, a1, b0, b1, y, h, l, s1) => kRoof(kmX(a1), kmY(b0), kmX(a0), kmY(b1), y, h, l, C.tile, s1), fl = (a0, a1, b0, b1, y, c) => kFlat(kmX(a1), kmY(b0), kmX(a0), kmY(b1), y, c), G = (a, b) => chunkAt(kmX(a), kmY(b)).g;
  const wall = (a0, a1, b0, b1) => { B(a0, a1, b0, b1, 0, 20, C.och, 1); B(a0 - 1.4, a1 + 1.4, b0 - 1.4, b1 + 1.4, 20, 22, C.tile); B(a0 - 0.5, a1 + 0.5, b0 - 0.5, b1 + 0.5, 0, 3, C.granite); };
  // the ground: grass, a brick court, the way to the road
  fl(0, 800, -320, 320, 0.12, C.lawn); fl(-40, 560, -34, 34, 0.3, C.granite); fl(276, 402, -205, 205, 0.24, C.brick); fl(388, 700, -205, 205, 0.22, C.brick); fl(-40, 0, -110, 110, 0.24, C.brick);
  for (const s of [-1, 1]) { wall(0, 4, s * 74, s * 320); wall(0, 800, s * 320, s * 316); } wall(796, 800, -320, 320);
  // cổng tam quan: three doors, two tiers of roof in the middle
  for (const s of [-1, 1]) { B(0, 22, s * 21, s * 28, 0, 58, C.och, 1); B(0, 22, s * 64, s * 74, 0, 40, C.och, 1); B(-0.6, 22.6, s * 20.6, s * 28.4, 0, 6, C.granite); B(2, 20, s * 28, s * 64, 31, 38, C.och); roof(-8, 30, s > 0 ? 22 : -84, s > 0 ? 84 : -22, 39, 15, 5); B(-0.8, -0.2, s * 22, s * 27, 10, 50, C.red); B(-0.8, -0.2, s * 66, s * 72, 10, 34, C.red); }
  B(1, 21, -21, 21, 40, 58, C.och); roof(-11, 33, -37, 37, 58, 13, 6, 0.55); B(3, 19, -20, 20, 64, 78, C.red); roof(-8, 30, -31, 31, 78, 18, 7); if (KM.draw) { signBoard(chunkAt(kmX(-1), kmY(0)), 'CHÙA TĨNH TÂM', '#ffe08a', 'label', kmY(-20), kmY(20), kmX(0) + 0.4, 44, 54, 'E'); hgMark(kmX(30), kmY(-84), kmX(-8), kmY(84), 40); }
  // stone lanterns and frangipani along the way, five-colour flags, red lanterns on lines
  for (let a = 56; a < 276; a += 44) for (const s of [-1, 1]) { B(a - 3, a + 3, s * 41 - 3, s * 41 + 3, 0, 2, C.granite); cy(a, s * 41, 2, 11, 1.3, 8, C.granite, 1); B(a - 2.4, a + 2.4, s * 41 - 2.4, s * 41 + 2.4, 11, 15.4, C.granite); kGlow(kmX(a) - 2.5, 12, kmY(s * 41) - 1.4, kmX(a) + 2.5, 14.6, kmY(s * 41) + 1.4, [1, 0.8, 0.45]); if (KM.draw) G(a, s * 41).solid.cone(kmX(a), kmY(s * 41), 15.4, 19, 4.6, 6, C.granite); }
  if (KM.draw) { const cl = ['#2b5fae', '#e8c33a', '#c8382c', '#f2f0ea', '#e08a2a']; for (let a = 78; a < 276; a += 44) for (const s of [-1, 1]) { const g = G(a, s * 48).solid; g.cyl(kmX(a), kmY(s * 48), 0, 40, 0.5, 6, C.steel); cl.forEach((c, k) => g.box(kmX(a) + 0.5 + k * 2.4, 27, kmY(s * 48) - 0.12, kmX(a) + 2.9 + k * 2.4, 39, kmY(s * 48) + 0.12, KC(c, 20), null, true)); const y = 38, gl = G(a, 0); if (s < 0) for (let k = 0; k < 9; k++) { const z = q => kmY(-48 + 96 * q), h = q => y - 22 * q * (1 - q); sBeam(gl.solid, [kmX(a), h(k / 9), z(k / 9)], [kmX(a), h((k + 1) / 9), z((k + 1) / 9)], 0.25, C.black); if (k) { const q = k / 9; kEll(gl.solid, kmX(a), h(q) - 2.6, z(q), 2.3, 2, 2.3, KC('#c8281e', 20), 9, 6); kEll(gl.nglow, kmX(a), h(q) - 2.6, z(q), 2.4, 2.1, 2.4, [0.95, 0.3, 0.16], 9, 6); } } } }
  // the lotus pond with a shrine on one pillar
  { const a0 = 66, a1 = 250, b0 = -272, b1 = -92, am = (a0 + a1) / 2, bm = (b0 + b1) / 2; if (!KM.draw) addSolid(kmX(a1), kmY(b0), kmX(a0), kmY(b1), false);
    for (const [p, q, r, s] of [[a0, a0 + 4, b0, b1], [a1 - 4, a1, b0, b1], [a0, a1, b0, b0 + 4], [a0, a1, b1 - 4, b1]]) { B(p, q, r, s, 0, 2.6, C.granite); B(p + 1, q - 1, r + 1, s - 1, 8.4, 9.8, C.granite); } for (let k = 0; k <= 12; k++) for (const [a, b] of [[lerp(a0 + 2, a1 - 2, k / 12), b0 + 2], [lerp(a0 + 2, a1 - 2, k / 12), b1 - 2], [a0 + 2, lerp(b0 + 2, b1 - 2, k / 12)], [a1 - 2, lerp(b0 + 2, b1 - 2, k / 12)]]) B(a - 0.9, a + 0.9, b - 0.9, b + 0.9, 2.6, 11, C.granite);
    B(a0 + 4, a1 - 4, b0 + 4, b1 - 4, 0.6, 1.1, C.pond); cy(am, bm, 1, 24, 7, 14, C.granite); B(am - 17, am + 17, bm - 17, bm + 17, 24, 26.4, C.wood); B(am - 10, am + 10, bm - 10, bm + 10, 26.4, 42, C.red); for (const p of [-15, 15]) for (const q of [-15, 15]) B(am + p - 0.9, am + p + 0.9, bm + q - 0.9, bm + q + 0.9, 26.4, 44, C.red); for (const s of [-1, 1]) { B(am - 16, am + 16, bm + s * 16, bm + s * 16.6, 31, 32.4, C.wood); sBeamK([am, bm + s * 7, 12], [am, bm + s * 16, 24], 1.6); sBeamK([am + s * 7, bm, 12], [am + s * 16, bm, 24], 1.6); } roof(am - 26, am + 26, bm - 26, bm + 26, 44, 17, 7); kGlow(kmX(am - 10) + 0.1, 29, kmY(bm) - 4, kmX(am - 10) + 0.4, 39, kmY(bm) + 4, [1, 0.75, 0.35]);
    if (KM.draw) { const r = mulberry32(4411), g = G(am, bm).solid; for (let k = 0; k < (LOWEND ? 70 : 150); k++) { const a = a0 + 12 + r() * (a1 - a0 - 24), b = b0 + 12 + r() * (b1 - b0 - 24); if (Math.hypot(a - am, b - bm) < 22) continue; const x = kmX(a), z = kmY(b), q = r(), h = q < 0.5 ? 1.3 : 3 + r() * 4; g.cyl(x, z, h, h + 0.15, 2.6 + r() * 2.4, 8, KC(r() < 0.5 ? '#3f7a3f' : '#5a8f46', 20), KC(r() < 0.5 ? '#4a8a46' : '#5f9a4c', 20)); if (q >= 0.5) g.cyl(x, z, 1, h, 0.25, 5, KC('#4a7a3a', 20)); if (r() < 0.3) { const y = h + 3; g.cyl(x + 2, z, 1, y, 0.22, 5, KC('#4a7a3a', 20)); for (let j = 0; j < 7; j++) { const t = j / 7 * TAU; kEll(g, x + 2 + Math.cos(t) * 1.1, y + 1.3, z + Math.sin(t) * 1.1, 0.8, 1.7, 0.8, KC(r() < 0.75 ? '#e88aac' : '#f6eef0', 20), 6, 4); } kEll(g, x + 2, y + 1, z, 0.8, 0.8, 0.8, KC('#e8c33a', 20), 6, 4); } } } }
  // the nine-storey tower
  { const a = 158, b = 182, x = kmX(a), z = kmY(b); B(a - 56, a + 56, b - 56, b + 56, 0, 1.2, C.granite); B(a - 44, a + 44, b - 44, b + 44, 1.2, 9, C.granite, 1); if (KM.draw) { const g = G(a, b); let y = 9; for (let k = 0; k < 9; k++) { const r = 38 - k * 2.3, h = 34 - k * 1.3; g.solid.cyl(x, z, y, y + h, r, 8, k % 2 ? C.och : KC('#c98f52', 13), C.red); for (let j = 0; j < 8; j++) { const q = (j + 0.5) / 8 * TAU, R = r * Math.cos(Math.PI / 8) + 0.2, P = (u, yy, o) => [x + Math.cos(q) * (R + o) - Math.sin(q) * u, yy, z + Math.sin(q) * (R + o) + Math.cos(q) * u], w = r * 0.15, n = [Math.cos(q), 0, Math.sin(q)]; g.solid.quad(P(-w - 1, y + 4, 0), P(w + 1, y + 4, 0), P(w + 1, y + h - 9, 0), P(-w - 1, y + h - 9, 0), n, C.red); g.solid.quad(P(-w, y + 5, 0.1), P(w, y + 5, 0.1), P(w, y + h - 10, 0.1), P(-w, y + h - 10, 0.1), n, C.black); g.nglow.quad(P(-w, y + 5, 0.3), P(w, y + 5, 0.3), P(w, y + h - 10, 0.3), P(-w, y + h - 10, 0.3), n, [1, 0.72, 0.32]); } y += h; kRing(g.solid, x, z, r - 3, r + 9, y - 1, 6, 8, C.tile); y += 4; } g.solid.cone(x, z, y, y + 22, 20, 8, C.tile); for (let k = 0; k < 6; k++) g.solid.cyl(x, z, y + 18 + k * 5, y + 20 + k * 5, 5.4 - k * 0.7, 10, C.gold, C.gold); g.solid.cyl(x, z, y + 16, y + 58, 0.9, 6, C.gold); kEll(g.solid, x, y + 58, z, 2.4, 2.4, 2.4, C.gold, 8, 6); KM.towerH = y + 60; hgMark(x - 38, z - 38, x + 38, z + 38, y); } }
  // the bell and the drum, each under two roofs
  for (const s of [-1, 1]) { const a = 332, b = s * 152; B(a - 21, a + 21, b - 21, b + 21, 0, 5, C.granite, 1); for (const p of [-16, 16]) for (const q of [-16, 16]) cy(a + p, b + q, 5, 40, 1.8, 10, C.red); roof(a - 30, a + 30, b - 30, b + 30, 40, 13, 6, 0.6); B(a - 12, a + 12, b - 12, b + 12, 46, 62, C.red); kGlow(kmX(a - 12) + 0.1, 49, kmY(b) - 5, kmX(a - 12) + 0.4, 59, kmY(b) + 5, [1, 0.75, 0.35]); roof(a - 23, a + 23, b - 23, b + 23, 62, 18, 7);
    if (KM.draw) { const g = G(a, b).solid, x = kmX(a), z = kmY(b); hgMark(x - 23, z - 23, x + 23, z + 23, 60); B(a - 16, a + 16, b - 1, b + 1, 35, 37, C.wood); if (s < 0) { g.cyl(x, z, 12, 28, 7.4, 16, C.bronze); g.cyl(x, z, 11, 13.5, 8.2, 16, C.bronze); kEll(g, x, 28, z, 7.4, 4.6, 7.4, C.bronze, 16, 6); g.cyl(x, z, 31, 35, 1.2, 8, C.bronze); sBeam(g, [x + 10, 19, z - 9], [x + 10, 19, z + 9], 2.2, C.wood); } else { const dr = KC('#a8281c', 20), sk = KC('#e6d2a8', 20); for (let k = 0; k < 16; k++) { const p = k / 16 * TAU, q = (k + 1) / 16 * TAU, m = (p + q) / 2, R = 9, P = (t, h, r) => [x + h, 19 + Math.sin(t) * r, z + Math.cos(t) * r]; g.quad(P(p, -8, R), P(q, -8, R), P(q, 8, R), P(p, 8, R), [0, Math.sin(m), Math.cos(m)], dr); for (const h of [-8, 8]) g.tri([x + h, 19, z], P(p, h, R), P(q, h, R), sk, [Math.sign(h), 0, 0]); } B(a - 7, a + 7, b - 8, b - 6, 5, 13, C.wood); B(a - 7, a + 7, b + 6, b + 8, 5, 13, C.wood); } } }
  // the great incense burner
  { const x = kmX(330), z = kmY(0); if (!KM.draw) addCirc(x, z, 9, 'post'); else { const g = G(330, 0); g.solid.cyl(x, z, 0, 1.6, 13, 16, C.granite, C.granite); for (let k = 0; k < 3; k++) { const q = k / 3 * TAU; g.solid.cyl(x + Math.cos(q) * 6, z + Math.sin(q) * 6, 1.6, 7, 1.3, 8, C.bronze); } g.solid.cyl(x, z, 6, 14, 9, 18, C.bronze); g.solid.cyl(x, z, 14, 15.6, 10, 18, C.bronze, KC('#b9b09c', 5)); for (const s of [-1, 1]) { g.solid.box(x - 1.2, 14, z + s * 9.6 - 0.8, x + 1.2, 21, z + s * 9.6 + 0.8, C.bronze); } const r = mulberry32(77); for (let k = 0; k < 46; k++) { const q = r() * TAU, d = Math.sqrt(r()) * 7.6, h = 19 + r() * 3.4; g.solid.box(x + Math.cos(q) * d - 0.12, 15.4, z + Math.sin(q) * d - 0.12, x + Math.cos(q) * d + 0.12, h, z + Math.sin(q) * d + 0.12, KC('#b0342a', 20)); g.glow.box(x + Math.cos(q) * d - 0.16, h, z + Math.sin(q) * d - 0.16, x + Math.cos(q) * d + 0.16, h + 0.4, z + Math.sin(q) * d + 0.16, [1, 0.5, 0.2]); } } }
  // the main hall: stone steps, a row of columns, five open doors with the gilded altar behind, two roofs
  B(402, 548, -118, 118, 0, 1.4, C.granite); B(397, 402, -60, 60, 0, 0.7, C.granite); if (!KM.draw) { elevAdd([[kmX(421), kmY(-98), 1.4], [kmX(421), kmY(98), 1.4]], 19); addSolid(kmX(540), kmY(-102), kmX(441), kmY(102)); }
  B(470, 540, -102, 102, 1.4, 52, C.och); for (const s of [-1, 1]) { B(441, 470, s * 70, s * 102, 1.4, 52, C.och); B(440.4, 441, s * 78, s * 94, 14, 34, C.red); for (let k = 0; k < 5; k++) B(440, 440.4, s * 80 + k * 3 * s, s * 81 + k * 3 * s, 15, 33, C.wood); } B(441, 470, -70, 70, 42, 52, C.red);
  if (KM.draw) { G(470, 0).solid.quad([kmX(441), 1.5, kmY(-70)], [kmX(441), 1.5, kmY(70)], [kmX(470), 1.5, kmY(70)], [kmX(470), 1.5, kmY(-70)], [0, 1, 0], C.wood); const g = G(460, 0), x = kmX(462); B(456, 470, -48, 48, 1.4, 12, C.red); B(455.6, 456, -46, 46, 3, 11, C.gold); B(469.4, 469.8, -66, 66, 12, 42, KC('#8a1f18', 20)); const bud = (z, k) => { kEll(g.solid, x, 15 * 1, kmY(z), 4 * k, 2.6 * k, 6 * k, C.gold, 10, 6); kEll(g.solid, x, 14 + 7 * k, kmY(z), 3 * k, 5.4 * k, 4 * k, C.gold, 10, 6); kEll(g.solid, x + 0.3, 14 + 14 * k, kmY(z), 2 * k, 2.6 * k, 2 * k, C.gold, 10, 6); kEll(g.solid, x, 14 + 17 * k, kmY(z), 1 * k, 1 * k, 1 * k, C.gold, 8, 5); }; bud(0, 1.4); bud(-26, 1); bud(26, 1); for (const z of [-40, -14, 14, 40]) { g.solid.cyl(kmX(457.5), kmY(z), 12, 17, 0.7, 6, KC('#c8281e', 20)); g.glow.ico(kmX(457.5), 18, kmY(z), 0.7, [1, 0.75, 0.3], 1.4); } g.nglow.quad([kmX(469.2), 13, kmY(-60)], [kmX(469.2), 13, kmY(60)], [kmX(469.2), 41, kmY(60)], [kmX(469.2), 41, kmY(-60)], [1, 0, 0], [0.5, 0.24, 0.1]); }
  for (let k = 0; k < 8; k++) { const b = -98 + k * 28; cy(408, b, 1.4, 48, 2.2, 12, C.red, 1); cy(408, b, 1.4, 4, 3.4, 12, C.granite); if (k > 0 && k < 7) cy(441, b, 1.4, 44, 1.9, 10, C.red); if (k < 7) { kGlow(kmX(406) - 1.6, 34, kmY(b + 14) - 1.6, kmX(406) + 1.6, 38.6, kmY(b + 14) + 1.6, [0.95, 0.34, 0.16]); B(404.6, 407.4, b + 12.6, b + 15.4, 34, 38.4, KC('#c8281e', 20)); } } B(406, 410, -101, 101, 43, 48, C.red);
  roof(392, 554, -124, 124, 48, 34, 11, 0.42); B(428, 518, -86, 86, 58, 76, C.red); for (let b = -80; b < 80; b += 16) kGlow(kmX(428) + 0.1, 63, kmY(b) + 2, kmX(428) + 0.4, 73, kmY(b) + 14, [1, 0.72, 0.34]); roof(414, 532, -102, 102, 76, 40, 12); if (KM.draw) { hgMark(kmX(540), kmY(-104), kmX(420), kmY(104), 80); signBoard(chunkAt(kmX(427), kmY(0)), 'ĐẠI HÙNG BẢO ĐIỆN', '#ffe08a', 'label', kmY(-34), kmY(34), kmX(405.6), 41.5, 50, 'E'); const g = G(473, 0).solid, x = kmX(473), y = 120; kEll(g, x, y + 5, kmY(0), 1.4, 5, 5, C.gold, 14, 8); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const Q = q => [x, y - 2 + Math.sin(q * 5) * 2.4 + q * 5, kmY(s * (34 - q * 27))]; sBeam(g, Q(k / 6), Q((k + 1) / 6), 2.2 - k * 0.1, C.gold); } }
  // the monks' houses on both sides
  for (const s of [-1, 1]) { const b0 = s * 226, b1 = s * 276; B(410, 560, s * 214, s * 282, 0, 1.2, C.granite); B(414, 556, b0, b1, 1.2, 34, C.och, 1); for (let a = 418; a < 556; a += 23) { cy(a, s * 217, 1.2, 34, 1.5, 8, C.red); B(a + 5, a + 17, s * 225.6, s * 225, 1.2, 25, C.wood); if ((a / 23 | 0) % 2) kGlow(kmX(a + 16), 12, Math.min(kmY(s * 224.9), kmY(s * 224.7)), kmX(a + 6), 22, Math.max(kmY(s * 224.9), kmY(s * 224.7)), [1, 0.76, 0.42]); } roof(402, 568, s > 0 ? 206 : -290, s > 0 ? 290 : -206, 34, 26, 7); if (KM.draw) hgMark(kmX(556), Math.min(kmY(b0), kmY(b1)), kmX(414), Math.max(kmY(b0), kmY(b1)), 48); }
  // the terrace: a wide stair up to it, the Buddha on a lotus
  if (!KM.draw) { elevAdd([[kmX(562), kmY(0), 0], [kmX(608), kmY(0), 24]], 30); elevAdd([[kmX(640), kmY(-66), 24], [kmX(640), kmY(66), 24]], 34); addSolid(kmX(790), kmY(-100), kmX(675), kmY(100)); }
  B(606, 790, -100, 100, 0, 24, C.granite); B(604, 792, -102, 102, 0, 4, C.granite); if (KM.draw) { for (let k = 0; k < 16; k++) B(562 + k * 2.8, 608, -30, 30, 0, 1.5 * (k + 1), k % 2 ? C.granite : C.slab); const g = G(640, 0).solid; for (const s of [-1, 1]) { sBeam(g, [kmX(560), 8, kmY(s * 32)], [kmX(608), 33, kmY(s * 32)], 2.4, C.granite); for (let k = 0; k < 5; k++) { const a = 562 + k * 11; B(a - 1.2, a + 1.2, s * 30.8, s * 33.2, 0, 9 + k * 5.6, C.granite); } for (let b = 32; b <= 98; b += 11) B(606, 608.4, s * b - 1.2, s * b + 1.2, 24, 33, C.granite); B(606.4, 608, s * 32, s * 99, 32, 33.6, C.granite); for (let a = 606; a <= 674; a += 11) B(a - 1.2, a + 1.2, s * 96.8, s * 99.2, 24, 33, C.granite); B(606, 675, s * 97.2, s * 98.8, 32, 33.6, C.granite); prPut('planter', kmX(668), 24, kmY(s * 74), 0, 1.4); } kmBuddha(kmX(724), 24, kmY(0), 1.5); hgMark(kmX(790), kmY(-100), kmX(675), kmY(100), 24); hgMark(kmX(760), kmY(-50), kmX(694), kmY(50), 220); }
  // old trees: a spreading bồ đề, frangipani, bamboo along the walls
  const bo = [300, 250]; if (!KM.draw) { addCirc(kmX(bo[0]), kmY(bo[1]), 10, 'post'); const r = mulberry32(5512); withRng(5512, () => { for (const [a, b] of [[40, 110], [40, 285], [120, 285], [205, 285], [40, -290], [280, -285], [600, 200], [660, 240], [720, 180], [770, 270], [600, -200], [660, -240], [720, -180], [770, -270], [262, 130], [60, 66], [60, -66]]) addTree(kmX(a), kmY(b), a === 60 ? 11 : 17 + r() * 7); }); for (const [a, b, q] of [[-10, 0, 110], [160, 0, 110], [330, 0, 150], [660, 0, 150], [160, 180, 110], [160, -180, 120]]) lights.push({ x: kmX(a), y: kmY(b), r: q, warm: true }); }
  else { const g = G(...bo).solid, x = kmX(bo[0]), z = kmY(bo[1]), bk = rgb01('#6a5846'); tube(g, [x, 0, z], [x - 2, 34, z + 2], 10, 7, 10, bk); for (let k = 0; k < 7; k++) { const q = k / 7 * TAU; tube(g, [x + Math.cos(q) * 16, 0, z + Math.sin(q) * 16], [x + Math.cos(q) * 5, 12, z + Math.sin(q) * 5], 1.4, 4, 6, bk); tube(g, [x - 2, 30, z + 2], [x + Math.cos(q) * 34, 58 + (k % 3) * 7, z + Math.sin(q) * 34], 5, 1.6, 7, bk); crown(g, x + Math.cos(q) * 36, 64 + (k % 3) * 8, z + Math.sin(q) * 36, 24, 0.68, rgb01('#4f7f3a'), 60 + k, 0, 'heart'); } crown(g, x, 84, z, 32, 0.7, rgb01('#5a8a40'), 70, 0, 'heart'); for (let k = 0; k < 9; k++) { const q = k * 1.7, d = 20 + (k % 3) * 7; g.box(x + Math.cos(q) * d - 0.4, 34, z + Math.sin(q) * d - 0.1, x + Math.cos(q) * d + 0.4, 50, z + Math.sin(q) * d + 0.1, KC(['#c8281e', '#e8c33a', '#d8572a'][k % 3], 20), null, true); } g.cyl(x, z, 0, 5, 19, 16, C.granite, KC('#6a5a40', 5));
    [[290, -60], [290, 60], [386, -80], [386, 80], [-14, 60], [-14, -60]].forEach(([a, b], i) => prPut(i % 2 ? 'pot1' : 'pot2', kmX(a), 0.3, kmY(b), i, 1.8)); for (const [a, b, d] of [[246, 58, -1], [120, 58, -1], [246, -58, 1], [120, -58, 1]]) prPut('bench', kmX(a), 0.3, kmY(b), d * Math.PI / 2, 1); }
  // the flower and incense stall outside the gate
  { const a = -22, b = 92; B(a - 6, a + 6, b - 14, b + 14, 0, 8.4, C.wood, 1, KC('#c8b48a', 10)); for (const p of [-9, 9]) for (const q of [-15, 15]) cy(a + p, b + q, 0, 25, 0.6, 6, C.wood); roof(a - 14, a + 14, b - 20, b + 20, 25, 7, 1.5); if (KM.draw) { const g = G(a, b).solid; for (let k = 0; k < 7; k++) { const z = kmY(b - 12 + k * 4), x = kmX(a - 2); if (k % 2) { g.cyl(x, z, 8.4, 11.4, 1.3, 8, KC('#5a8a9a', 20)); for (let j = 0; j < 5; j++) g.ico(x - 1 + (j % 3), 12.6 + (j % 2), z - 0.8 + (j >> 1) * 0.8, 0.9, KC(['#f2d34a', '#e88aac', '#ffffff'][k % 3], 20), 1); } else for (let j = 0; j < 6; j++) g.box(x - 2 + j * 0.8, 8.4, z - 1.6, x - 1.6 + j * 0.8, 9.6, z + 1.6, KC(j % 2 ? '#b0342a' : '#d8a03a', 20)); } signBoard(chunkAt(kmX(a), kmY(b)), 'HƯƠNG HOA', '#e8b23a', 'shop', kmY(b - 14), kmY(b + 14), kmX(a) + 14.6, 17.5, 0, 'E'); } }
}
function sBeamK(p, q, w) { if (KM.draw) sBeam(chunkAt(kmX(p[0]), kmY(p[1])).g.solid, [kmX(p[0]), p[2], kmY(p[1])], [kmX(q[0]), q[2], kmY(q[1])], w, KMC.wood); }
// the seated Buddha, white stone, facing the gate (+x); k: scale
function kmBuddha(x, y, z, k) {
  const g = chunkAt(x, z).g, s = g.solid, W = KMC.jade, F = KC('#d9d4c4', 20), dk = KC('#8a8272', 20), E = (u, h, v, rx, ry, rz, c, nu, nv) => kEll(s, x + u * k, y + h * k, z + v * k, rx * k, ry * k, rz * k, c || W, nu || 18, nv || 12), Bm = (a, b, w, c) => sBeam(s, [x + a[0] * k, y + a[1] * k, z + a[2] * k], [x + b[0] * k, y + b[1] * k, z + b[2] * k], w * k, c || W), T = (a, b, r0, r1) => tube(s, [x + a[0] * k, y + a[1] * k, z + a[2] * k], [x + b[0] * k, y + b[1] * k, z + b[2] * k], r0 * k, r1 * k, 14, W);
  // the lotus seat
  s.cyl(x, z, y, y + 5 * k, 46 * k, 28, KMC.granite, KMC.granite); s.cyl(x, z, y + 5 * k, y + 14 * k, 34 * k, 24, F, F); for (const [n, R, y0, h, o, t] of [[16, 32, 5, 17, 9, 0], [16, 33, 4, 11, 13, 0.5]]) for (let i = 0; i < n; i++) kPetal(s, x, z, (i + t) / n * TAU, R * k, y + y0 * k, 7.4 * k, h * k, o * k, i % 2 ? W : F); for (let i = 0; i < 16; i++) kPetal(s, x, z, (i + 0.5) / 16 * TAU, 34 * k, y + 12 * k, 7 * k, -9 * k, 9 * k, F);
  // crossed legs, the robe falling over them, hands in the lap
  E(4, 26, 0, 26, 9, 33); for (const v of [-1, 1]) { T([-6, 30, v * 17], [15, 26, v * 33], 11, 8.6); E(15, 26, v * 33, 9.4, 8.8, 9); T([15, 25, v * 33], [25, 24, v * 2], 8.4, 6); } for (let i = -4; i <= 4; i++) Bm([18 + 7 * (1 - i * i / 20), 30, i * 5], [27 + 4 * (1 - i * i / 20), 19, i * 6], 1.1, F);
  E(-4, 50, 0, 15, 26, 21); E(-3, 66, 0, 14.6, 15, 24); for (const v of [-1, 1]) { E(-4, 75, v * 21, 9, 8.6, 9.4); T([-4, 74, v * 25], [0, 50, v * 31], 8.6, 7.4); E(0, 49, v * 31, 7.8, 7.8, 7.8); T([0, 48, v * 31], [21, 38, v * 7], 7.2, 4); E(22, 37.5, v * 5, 4.4, 2.6, 7); }
  // the robe across the chest: folds lying on the body from the left shoulder to the right hip
  const skin = (h, v) => { let b = -9; for (const [cx, cy, a, c, d] of [[-4, 50, 15, 26, 21], [-3, 66, 14.6, 15, 24], [4, 26, 26, 9, 33]]) { const q = 1 - ((h - cy) / c) ** 2 - (v / d) ** 2; if (q > 0) b = Math.max(b, cx + a * Math.sqrt(q)); } return [b + 0.2, h, v]; };
  for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) { const Q = t => skin(78 - f * 6 - 36 * t + (f ? 0 : 1), 17 + f * 0.8 - (27 - f * 4) * t - 3 * Math.sin(t * Math.PI)); Bm(Q(i / 9), Q((i + 1) / 9), f ? 0.9 : 1.7, f ? F : W); }
  // the head: long ears, a calm face with lowered eyes, rows of curls and the crown knot
  T([-3, 78, 0], [-2, 90, 0], 7, 6.4); E(0, 101, 0, 12, 15.5, 11.6, W, 22, 14); E(3, 95, 0, 9.6, 9.4, 9.4); for (const v of [-1, 1]) { E(-1, 97, v * 11.8, 2.2, 8.4, 1.5, W, 10, 8); Bm([11.1, 102.4, v * 2.4], [10, 101.8, v * 7], 0.75, dk); Bm([11.7, 106, v * 1.8], [10.2, 106.2, v * 7], 0.55, dk); E(9.6, 97, v * 4.4, 2.6, 3, 3, W, 8, 6); } T([11.6, 105, 0], [13.4, 98, 0], 0.8, 1.7); E(12.6, 97.6, 0, 1.5, 1.3, 2, W, 8, 6); Bm([12.6, 93, -2.6], [12.6, 93, 2.6], 0.9, KC('#b98a7a', 20)); E(12, 107.6, 0, 0.9, 0.9, 0.9, KMC.gold, 8, 6);
  const hr = KC('#5c6470', 20); E(-2.2, 107, 0, 12.6, 12.4, 12.4, hr, 18, 12); E(-3, 120, 0, 6, 5.4, 6, hr, 12, 8); for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) { const a = (i + (j % 2) * 0.5) / 16 * TAU, b = 0.12 + j * 0.27, q = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; if (q[0] > 0.72 && j < 2) continue; s.ico(x + (-2.2 + q[0] * 12.4) * k, y + (107 + q[1] * 12.2) * k, z + q[2] * 12.2 * k, 1.9 * k, hr, 1); }
  // the ring of light behind the head
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU, Q = (t, r) => [-13, 104 + Math.sin(t) * r, Math.cos(t) * r]; Bm(Q(a, 26), Q(b, 26), 1.8, KMC.gold); if (i % 2) Bm(Q(a, 19), Q(a, 25), 0.9, KMC.gold); const P = (t, r) => [x - 12 * k, y + (104 + Math.sin(t) * r) * k, z + Math.cos(t) * r * k]; g.nglow.quad(P(a, 24.4), P(b, 24.4), P(b, 27.4), P(a, 27.4), [1, 0, 0], [1, 0.8, 0.4]); } Bm([-13, 60, 0], [-13, 80, 0], 4);
}

/* ---------- at load: the land, the walls, the people's places ---------- */
KM_ON = true;
KM.villas = []; for (let k = 0; k < 4; k++) KM.villas.push({ x: 2768 + k * 206, y: 6786, dir: -1, D: 270, mir: k % 2 }); for (let k = 0; k < 3; k++) KM.villas.push({ x: 3866 + k * 206, y: 6786, dir: -1, D: 270, mir: (k + 1) % 2 }); for (let k = 0; k < 4; k++) KM.villas.push({ x: 2768 + k * 206, y: 6894, dir: 1, D: 166, mir: (k + 1) % 2 }); KM.villas.forEach((V, i) => { V.i = i; });
(() => {
  clearTrees((x, y) => kmInV(x, y, 14) || kmInT(x, y, 14));
  // the temple stands on level ground
  for (let j = 0; j < LG.ny; j++) for (let i = 0; i < LG.nx; i++) if (kmInT(LAND.x0 + i * LG.s, LAND.y0 + j * LG.s, 60)) { const k = i + j * LG.nx; if (Math.abs(LG.h[k]) < 6) LG.h[k] = 0; }
  kmLuxury(); kmTemple();
  const V = KM.VL = { k: 'vuon', K: { name: 'KHU BIỆT THỰ VƯỜN SAO', open: [[5, 23]], col: '#9fe0ff', icon: '🏡', len: 0 }, name: 'KHU BIỆT THỰ VƯỜN SAO', x: 3850, y: 6850, dx: 1, dy: 0, nx: 0, ny: 1, len: 400, reg: null, peds: [], live: false, inner: true };
  const C = KM.VT = { k: 'chua', K: { name: 'KHU TÂM LINH · CHÙA TĨNH TÂM', open: [[5, 21]], col: '#ffd98a', icon: '🪷', len: 0 }, name: 'KHU TÂM LINH · CHÙA TĨNH TÂM', x: kmX(330), y: kmY(0), dx: 1, dy: 0, nx: 0, ny: 1, len: 400, reg: null, peds: [], live: false, inner: true };
  CL.V.push(V, C);
  MAP_LABELS.push({ x: 3850, y: 6620, t: 'KHU BIỆT THỰ VƯỜN SAO', town: true }, { x: kmX(400), y: kmY(-240), t: 'KHU TÂM LINH TĨNH TÂM', town: true });
  // the ways people walk: points and which points they lead to
  KM.way.T = { p: [[10, 0], [150, 0], [278, 0], [300, -90], [300, 90], [378, -60], [378, 60], [392, -156], [556, -160], [574, 0], [392, 156], [556, 160], [-26, 0], [200, 60], [200, -60]].map(([a, b]) => [kmX(a), kmY(b)]), n: [[1, 12], [0, 2, 13, 14], [1, 3, 4], [2, 5], [2, 6], [3, 7, 6], [4, 10, 5], [5, 8], [7, 9], [8, 11], [6, 11], [10, 9], [0], [1, 2], [1, 2]] };
  KM.way.L = { p: [[2776, 6799], [3100, 6799], [3420, 6799], [3776, 6799], [3848, 6799], [4180, 6799], [4490, 6799], [4920, 6799], [2776, 6881], [3240, 6881], [3780, 6881], [4110, 6881], [4600, 6881], [4920, 6881], [3776, 6540], [3848, 6540]], n: [[1, 8], [0, 2], [1, 3], [2, 4, 10, 14], [3, 5, 15], [4, 6], [5, 7], [6, 13], [0, 9], [8, 10], [9, 11, 3], [10, 12], [11, 13], [12, 7], [3], [4]] };
  Object.assign(PSAY, {
    kmPray: ['Cầu cho cả nhà bình an.', 'Mong năm nay làm ăn thuận lợi.', 'Cầu trời khấn Phật cho con thi đỗ.', 'Mong mọi người mạnh khỏe.'], kmMonk: ['A Di Đà Phật.', 'Tâm tĩnh thì đời nhẹ, thí chủ ạ.', 'Quét lá cũng là quét phiền muộn.', 'Mời thí chủ vào vãn cảnh chùa.'],
    kmPilg: ['Chùa đẹp quá, mát rười rượi!', 'Tượng to thật, nhìn từ xa đã thấy.', 'Nói khẽ thôi, đang ở chùa mà.', 'Tháp chín tầng kia kìa!', 'Sen nở thơm ghê.'], kmHoa: ['Hương hoa đây, mua hộ em bó sen!', 'Nải chuối, thẻ hương lễ Phật đây ạ!', 'Sen mới hái sáng nay đấy!'],
    kmRich: ['Căn này view hồ bơi đấy.', 'Dạo này đất khu này lên giá lắm.', 'Tối ra câu lạc bộ bơi không?', 'Ở đây yên tĩnh, chẳng nghe tiếng còi xe.', 'Chó nhà bên cạnh lại sủa cả đêm.'], kmGuard: ['Chào anh, anh vào thăm nhà ai ạ?', 'Xe đi chậm trong khu giúp em nhé!', 'Khu này bảo vệ hai tư trên hai tư.'], kmPool: ['Nước mát lắm!', 'Thi bơi một vòng không?', 'Bôi kem chống nắng đi.', 'Nằm đây cả buổi cũng được.'], kmBar: ['Anh dùng nước ép hay sinh tố ạ?', 'Hôm nay có dừa tươi ngon lắm!']
  });
})();
function buildKhuMoi() { KMC.asph = cc('asphalt'); KM.draw = true; kmLuxury(); kmTemple(); KM.draw = false; }
// on the map: lawns, the avenue, pools and roofs
function kmMap(m) {
  const L = KM.L, T = KM.T, R = (c, x0, y0, x1, y1) => { m.fillStyle = c; m.fillRect(x0, y0, x1 - x0, y1 - y0); };
  R('#5d8a4a', L.x0, L.y0, L.x1, L.y1); R('#a9adb8', 2686, L.bl - 34, 5014, L.bl + 34); R('#a9adb8', L.gx - 30, 6470, L.gx + 30, L.bl); for (const V of KM.villas) { const y0 = V.y + V.dir * (V.D - 128), y1 = V.y + V.dir * (V.D - 8); R('#e6e4dc', V.x + 10, Math.min(y0, y1), V.x + 186, Math.max(y0, y1)); const p0 = V.y + V.dir * 16, p1 = V.y + V.dir * Math.max(42, V.D - 152), a = V.mir ? V.x + 101 : V.x + 20; R('#46b8cc', a, Math.min(p0, p1), a + 74, Math.max(p0, p1)); }
  const Q = KM.pool; R('#c9c2b2', 3626, 6892, 4940, 7060); R('#46b8cc', Q.x0, Q.y0, Q.x1, Q.y1); R('#8fb0c4', 3690, 7012, 3930, 7056); for (const x of [4110, 4440, 4770]) R('#8fb0c4', x - 72, 6924, x + 72, 7032);
  const r = (c, a0, a1, b0, b1) => R(c, kmX(a1), kmY(b0), kmX(a0), kmY(b1)); R('#d3a04a', T.x0, T.y0, T.x1, T.y1); r('#557f45', 4, 796, -316, 316); r('#b98a6a', -40, 700, -34, 34); r('#b98a6a', 276, 700, -205, 205); r('#2a6660', 66, 250, -272, -92); r('#9a4a34', 392, 554, -124, 124); r('#9a4a34', 402, 568, -290, -206); r('#9a4a34', 402, 568, 206, 290); r('#9a4a34', -8, 30, -84, 84); r('#c9c2b2', 606, 790, -100, 100); for (const [a, b, q, c] of [[158, 182, 42, '#c98f52'], [332, -152, 28, '#9a4a34'], [332, 152, 28, '#9a4a34'], [724, 0, 60, '#f2efe4']]) { m.fillStyle = c; m.beginPath(); m.arc(kmX(a), kmY(b), q, 0, TAU); m.fill(); }
}

/* ---------- the people ---------- */
function kmAdd(V, role, x, y, a, o, look) { const p = hmAdd(V, role, x - V.x, -(y - V.y), a, o && o.up ? 24 : 0, o); if (look) p.look = Object.assign({}, p.look, look); return p; }
const KM_ROBE = { shirt: '#8a5a2e', pants: '#7a4e28', hat: false, who: 'Sư thầy' }, KM_LE = ['#8d8f96', '#6d5a8a', '#c9c2b2', '#5a6f8a', '#a88a6a'];
function kmFill(V) {
  const lo = LOWEND, E = Math.PI;   // E: facing the hall (west)
  if (V === KM.VT) {
    for (let k = 0; k < (lo ? 3 : 7); k++) { const q = -1.2 + k * 0.4, x = kmX(330) + Math.cos(q) * 22, y = kmY(0) + Math.sin(q) * 22; kmAdd(V, 'kmpray', x, y, Math.atan2(kmY(0) - y, kmX(330) - x), {}, { shirt: pick(KM_LE), hat: false }); }
    for (let k = 0; k < (lo ? 1 : 4); k++) kmAdd(V, 'kmpray', kmX(425), kmY([-28, 28, -4, 4][k]), E, {}, { shirt: pick(KM_LE), hat: false }); for (const b of lo ? [0] : [-24, 14]) kmAdd(V, 'kmpray', kmX(650), kmY(b), E, { up: 1 }, { shirt: pick(KM_LE), hat: false });
    for (const [a, b] of lo ? [[300, 60]] : [[300, 66], [130, -56], [470, 180]]) kmAdd(V, 'kmsweep', kmX(a), kmY(b), 0, {}, KM_ROBE); for (let k = 0; k < (lo ? 1 : 2); k++) kmAdd(V, 'kmwalk', ...KM.way.T.p[5 + k], 0, { W: KM.way.T, at: 5 + k, sp: 17, say: 'kmMonk' }, KM_ROBE);
    for (let k = 0; k < (lo ? 3 : 9); k++) { const at = k % KM.way.T.p.length; kmAdd(V, 'kmwalk', ...KM.way.T.p[at], 0, { W: KM.way.T, at, sp: rr(19, 26), say: 'kmPilg' }, { shirt: pick(KM_LE) }); }
    kmAdd(V, 'kmsell', kmX(-22 + 9), kmY(92), 0, { say: 'kmHoa' });
  } else {
    for (let k = 0; k < (lo ? 4 : 12); k++) { const at = (k * 5) % KM.way.L.p.length; kmAdd(V, 'kmwalk', ...KM.way.L.p[at], 0, { W: KM.way.L, at, sp: rr(20, 30), say: 'kmRich' }); }
    const G0 = { shirt: '#24364f', pants: '#1a2230', hat: false }; kmAdd(V, 'kmsell', KM.L.gx + 47, 6524, -Math.PI / 2, { say: 'kmGuard' }, G0); kmAdd(V, 'kmsell', KM.L.x0 + 10, 6794, E, { say: 'kmGuard' }, G0);
    const S = KM.loung.slice().sort(() => Math.random() - 0.5); for (let k = 0; k < (lo ? 3 : 7); k++) kmAdd(V, 'kmsun', S[k].x, S[k].y, S[k].a, { sit: true, sy: CL_SY(3.3), fl: 3.4 }); const Q = KM.pool; for (let k = 0; k < (lo ? 2 : 4); k++) { const p = kmAdd(V, 'kmswim', rr(Q.x0 + 12, Q.x1 - 12), rr(Q.y0 + 10, Q.y1 - 10), rr(0, TAU), { go: null, y: -10.5 }); p.look.hat = false; }
    kmAdd(V, 'kmsell', 3890, 6962, -Math.PI / 2, { say: 'kmBar' }, { shirt: '#f2f2ee', pants: '#222222', hat: false }); if (!lo) for (const i of [1, 5, 9]) { const v = KM.villas[i]; kmAdd(V, 'kmsweep', v.x + 98, v.y + v.dir * 12, 0, {}); }
  }
}
function kmJob(p, J, dt) {
  switch (J.role) {
    case 'kmpray': p.act = 'pray'; p.actT = 2; if (J.t <= 0) { J.t = rr(7, 16); if (Math.random() < 0.3) pedSay(p, 'kmPray'); } return true;
    case 'kmsweep': if (J.go) { p.act = null; if (clMoveTo(p, J, J.go[0], J.go[1], 14, dt)) { J.go = null; J.t = rr(6, 14); } } else { p.act = 'sweep'; p.actT = 1; if (J.t <= 0) { J.go = [J.hx + rr(-16, 16), J.hy + rr(-6, 6)]; if (J.V === KM.VT && Math.random() < 0.4) pedSay(p, 'kmMonk'); } } return true;
    case 'kmwalk':
      if (J.go) { p.act = null; if (clMoveTo(p, J, J.go[0], J.go[1], J.sp, dt)) { J.go = null; J.t = Math.random() < 0.45 ? rr(2, 7) : 0; const r = Math.random(); p.act = J.t ? (r < 0.4 ? 'phone' : r < 0.75 ? 'talk' : 'text') : null; p.actT = J.t; if (J.t && Math.random() < 0.4) pedSay(p, J.say); } }
      else if (J.t <= 0) { const n = J.W.n[J.at], b = n.length > 1 ? pick(n.filter(q => q !== J.from)) : n[0]; J.from = J.at; J.at = b; J.go = [J.W.p[b][0] + rr(-4, 4), J.W.p[b][1] + rr(-4, 4)]; }
      return true;
    case 'kmsell': if (clNearPlayer(p, 70)) p.a = Math.atan2(P.y - p.y, P.x - p.x); else p.a = J.a; if (J.t <= 0) { J.t = rr(7, 15); p.act = Math.random() < 0.6 ? 'wave' : 'talk'; p.actT = 1.8; if (clNearPlayer(p, 160)) pedSay(p, J.say, clNearPlayer(p, 60)); } return true;
    case 'kmsun': if (J.t <= 0) { J.t = rr(6, 14); const r = Math.random(); p.act = r < 0.4 ? 'talk' : r < 0.6 ? 'text' : null; p.actT = J.t * 0.6; if (Math.random() < 0.3) pedSay(p, 'kmPool'); } return true;
    case 'kmswim': { const Q = KM.pool; if (J.go) { if (clMoveTo(p, J, J.go[0], J.go[1], 18, dt)) { J.go = null; J.t = rr(1, 6); p.act = Math.random() < 0.4 ? 'wave' : null; p.actT = 1.6; if (Math.random() < 0.25) pedSay(p, 'kmPool'); } } else if (J.t <= 0) J.go = [clamp(p.x + rr(-80, 80), Q.x0 + 10, Q.x1 - 10), clamp(p.y + rr(-40, 40), Q.y0 + 9, Q.y1 - 9)]; return true; }
  }
  return false;
}
/* ---------- what one can do there ---------- */
const kmFree = () => P.active && !P.car && P.hp > 0 && !(P.downT > 0) && !G.over && !ZG.on && !CLP.sit;
function kmNear() {
  if (!kmFree()) return null;
  if (kmInT(P.x, P.y, 60)) { const d = (a, b, r) => dist2(P.x, P.y, kmX(a), kmY(b)) < r * r; return d(330, 0, 28) ? 'huong' : d(332, -152, 46) ? 'chuong' : d(-22, 92, 34) ? 'hoa' : (P.ez || 0) > 20 && d(650, 0, 40) ? 'phat' : null; }
  if (kmInV(P.x, P.y, 0)) { if (dist2(P.x, P.y, 3890, 6946) < 26 * 26) return 'bar'; for (const L of KM.loung) if (dist2(P.x, P.y, L.x, L.y) < 15 * 15 && !KM.VL.peds.some(p => p.job && p.job.role === 'kmsun' && dist2(p.x, p.y, L.x, L.y) < 60)) { KM.near = L; return 'ghe'; } }
  return null;
}
function kmHint() { const k = kmNear(); return k ? clKey() + { huong: 'THẮP HƯƠNG, XIN QUẺ', chuong: 'THỈNH CHUÔNG', hoa: 'MUA HƯƠNG HOA', phat: 'KHẤN PHẬT', bar: 'QUẦY BAR HỒ BƠI', ghe: 'NẰM GHẾ BÊN HỒ BƠI (HỒI MÁU DẦN)' }[k] : null; }
const KM_QUE = ['Quẻ THƯỢNG: xuất hành hướng nào cũng gặp quý nhân, chỉ sợ gặp cảnh sát.', 'Quẻ THƯỢNG: tiền vào như nước, nhớ khóa cửa kẻo nước ra.', 'Quẻ TRUNG: việc lớn chưa vội, đi chậm lại một chút là qua.', 'Quẻ TRUNG: bạn bè đông vui, cẩn thận đứa hay mượn xe.', 'Quẻ TRUNG: hôm nay hợp lái xe đường dài, kiêng đi ngược chiều.', 'Quẻ THƯỢNG: kẻ thù tự tan, miễn là anh đừng đi tìm họ.', 'Quẻ HẠ: nóng giận hỏng việc, uống cốc trà đá rồi hẵng tính.', 'Quẻ TRUNG: có lộc ăn uống, nên ghé quán phở đầu ngõ.'];
// the first incense of the day is worth some experience
function kmDaily(n) { const d = dlyToday(); if (KM.day === d) return; KM.day = d; xpGain(n, 'đi lễ chùa hôm nay'); }
function kmPray(k) { CLP.act = 'pray'; CLP.actT = 3; clHeal(k); kmDaily(40); }
function kmBell() {
  if (KM.bellT > G.t) return; KM.bellT = G.t + 3; KM.bells++; const c = AU.ctx; for (const [f, v, d] of [[98, 0.3, 6], [196, 0.16, 5], [233, 0.12, 4], [294, 0.08, 3], [392, 0.05, 2]]) if (c) tone(f, d, v, 'sine', 0, f * 0.995); toast('Boong... tiếng chuông ngân khắp cánh đồng'); clHeal(0.05);
}
function kmAction() {
  const k = kmNear(); if (!k) return false; const m = 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%';
  if (k === 'chuong') kmBell();
  else if (k === 'phat') { kmPray(0.15); toast('Lòng nhẹ hẳn đi'); }
  else if (k === 'huong') storyChoice('LƯ HƯƠNG CHÙA TĨNH TÂM', m, ['Thắp ba nén hương (' + fmtMoney(STORE_PRICE.water) + ', hồi 30% máu)', 'Xin một quẻ (miễn phí)', 'Bỏ hòm công đức ' + fmtMoney(50000), 'Thôi'], i => { if (i === 0 && clPay(STORE_PRICE.water)) kmPray(0.3); else if (i === 1) toast(pick(KM_QUE), 5); else if (i === 2 && clPay(50000)) { xpGain(15, 'công đức'); kmDaily(40); } });
  else if (k === 'hoa') storyChoice('HƯƠNG HOA CỔNG CHÙA', m, ['Bó sen dâng Phật (' + fmtMoney(STORE_PRICE.bread) + ', hồi 20% máu)', 'Nải chuối ăn đường (' + fmtMoney(STORE_PRICE.water) + ', hồi 10% máu)', 'Thôi'], i => { if (i === 0 && clPay(STORE_PRICE.bread)) { clHeal(0.2); kmDaily(40); } else if (i === 1 && clPay(STORE_PRICE.water)) clHeal(0.1); });
  else if (k === 'bar') storyChoice('QUẦY BAR HỒ BƠI', m, ['Nước ép cam (' + fmtMoney(STORE_PRICE.bread) + ', hồi 25% máu)', 'Đĩa hoa quả (' + fmtMoney(STORE_PRICE.pho) + ', hồi 45% máu)', 'Thôi'], i => { if (i === 0 && clPay(STORE_PRICE.bread)) clHeal(0.25); else if (i === 1 && clPay(STORE_PRICE.pho)) clHeal(0.45); });
  else { const L = KM.near; plSit({ k: 'bien', K: { open: [[0, 24]] }, peds: [], x: L.x, y: L.y }, L.x, L.y, L.a, -1.6, 'ĐANG NẰM GHẾ BÊN HỒ BƠI', { lounge: true, club: true }); }
  return true;
}
function kmTick(dt) {
  if ((KM.t -= dt) > 0) return; KM.t = 0.5;
  for (const V of [KM.VL, KM.VT]) { if (!V.live) V.full = false; else if (!V.full && !(V.coolT > 0)) { V.full = true; kmFill(V); } }
  const x = kmX(330), y = kmY(0); if (GFX.level !== 'low' && dist2(cam.x, cam.y, x, y) < 520 * 520) addPart('smoke', x + rr(-4, 4), y + rr(-4, 4), rr(-3, 5), rr(-3, 3), 3.2, 2.2, { g: 205, h: 19, vh: 9, grow: 3 });
  // the first time in each place
  if (P.active && G.state === 'play') for (const [k, i, V] of [['v', kmInV(P.x, P.y, -10), KM.VL], ['t', kmInT(P.x, P.y, -10), KM.VT]]) { if (i && KM.at !== k) { KM.at = k; /* the name is on the gate */ if (!KM.seen[k]) { KM.seen[k] = 1; xpGain(60, 'lần đầu ghé khu mới'); } } else if (!i && KM.at === k) KM.at = null; }
}
function kmSaveData() { return { s: Object.keys(KM.seen), d: KM.day }; }
function kmRestore(s) { KM.seen = {}; KM.at = null; KM.day = s && Number.isFinite(+s.d) ? +s.d : 0; for (const k of s && Array.isArray(s.s) ? s.s : []) if (k === 'v' || k === 't') KM.seen[k] = 1; }
