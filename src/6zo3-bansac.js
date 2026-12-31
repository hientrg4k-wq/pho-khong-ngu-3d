'use strict';
/* =====================================================================
   6zo3-bansac.js: "THẬT VIỆT NAM", nét riêng của từng khu (người dùng yêu cầu). Khu nào ở đâu: tvZone (3y7-nhaviet.js).
   - Phố cổ: cổng phố mái ngói, dây đèn lồng giăng ngang đường
   - Trung tâm: màn quảng cáo lớn trên cao ốc
   - Ven sông: nhà sàn, bến đò, ghe neo, vó cất cá, lục bình, dừa
   - Chợ đêm: cổng đèn, dây đèn nhiều màu
   - Khu công nghiệp: nhà xưởng mái răng cưa, ống khói, xe tải; công nhân giờ nghỉ (6zo2-viahe.js, loại 'congnhan')
   - Ngoại thành: luống lúa, ao sen, trâu, cây rơm, cổng làng
   Chỗ đặt tính lúc nạp tệp (vật cản phải có từ đầu), hình dựng ở buildBanSac.
   ===================================================================== */
const BS = { on: true, gates: [], strings: [], river: [], hits: [], straw: [], ponds: [], trau: [], led: [], fac: [], trucks: 0 };
const BS_RY = [RIVER * CELL + MARG, (RIVER + 1) * CELL - MARG];   // the river's two banks
const BS_FAC = [['MÌ TÔM BA GÀ', '#c4321c'], ['XƯỞNG MAY BỜ ĐÔNG', '#24518f'], ['THÉP SÔNG CÁI', '#33383d'], ['BIA PHỐ', '#1a6a3a'], ['GẠCH MEN HOA SEN', '#8a4a1e']];
// small fields wherever the land lies flat and open: the first list (1b-land.js) had only fifteen
function bsFields(rnd) {
  const W = 104, D = 78, n0 = PADDIES.length, KD = ['green', 'green', 'ripe', 'ripe', 'young', 'flood', 'flood', 'vegetables'];
  for (let y = LAND.y0 + 160; y < LAND.y1 - 160 && PADDIES.length < n0 + (LOWEND ? 90 : 190); y += 29) for (let x = LAND.x0 + 160; x < LAND.x1 - 40; x += 37) {
    const cx = x + W / 2, cy = y + D / 2; if (roadDist(cx, cy) < 60 || nestDist(cx, cy) < 260 || offFlat(cx, cy, 66) || peakH(cx, cy) > 0 || inBase(cx, cy, 90) || inPHQ(cx, cy, 90) || arenaGround(x, y, x + W, y + D, 16) || townIn(cx, cy, 40) || ruIn(cx, cy)) continue;
    if (PADDIES.some(p => p.x0 < x + W + 4 && p.x1 > x - 4 && p.y0 < y + D + 4 && p.y1 > y - 4) || NV.stands.some(V => dist2(V.x, V.y, cx, cy) < 90 * 90) || [...CONTACTS, ...SHOPS, ...GANG_HQ, ...spots].some(c => c.x > x - 14 && c.x < x + W + 14 && c.y > y - 14 && c.y < y + D + 14)) continue;
    let bad = false; for (let a = -6; a <= W + 6 && !bad; a += 11) for (let b = -6; b <= D + 6; b += 10) if (solidAt(x + a, y + b) || circAt(x + a, y + b, 3) || a % 33 < 11 && b % 30 < 10 && !grassKind(x + a, y + b)) { bad = true; break; }
    if (!bad) PADDIES.push({ x0: x, y0: y, x1: x + W, y1: y + D, k: KD[Math.floor(rnd() * KD.length)] });
  }
  BS.fields = PADDIES.length - n0;
}
(function bsPlace() {
  const rnd = mulberry32(61007), few = LOWEND ? 0.5 : 1;
  const E = edges.filter(e => !e.deck && !e.bridge && !e.fly && !e.south && !e.north).map(e => { const A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y); return { e, A, B, L, ux: (B.x - A.x) / L, uy: (B.y - A.y) / L, hw: pvHalf(e), z: tvZone((A.x + B.x) / 2, (A.y + B.y) / 2) }; }).filter(q => q.L > 150 && q.hw);
  // gates over a street: two pillars on the pavement, a beam high enough for a lorry
  const gate = (q, t, text, style) => {
    const o = q.hw + 5.5, x = q.A.x + q.ux * q.L * t, y = q.A.y + q.uy * q.L * t, P2 = [-1, 1].map(s => [x - q.uy * o * s, y + q.ux * o * s]); if (P2.some(([a, b]) => !tvFree(a, b, 5) || [...CONTACTS, ...SHOPS, ...GANG_HQ, ...BIZ].some(c => dist2(c.x, c.y, a, b) < 60 * 60) || NV.stands.some(V => dist2(V.x, V.y, a, b) < 34 * 34)) || BS.gates.some(g => dist(g.x, g.y, x, y) < 380)) return false;
    for (const [a, b] of P2) addSolid(a - 2.6, b - 2.6, a + 2.6, b + 2.6); BS.gates.push({ x, y, ux: q.ux, uy: q.uy, o, text, style }); return true;
  };
  const put = (z, text, style, n, f) => { const L = E.filter(q => q.z === z && (!f || f(q))); for (let k = 0, made = 0; k < 160 && made < n && L.length; k++) if (gate(L[Math.floor(rnd() * L.length)], 0.12 + rnd() * 0.76, text, style)) made++; };
  put('phoco', 'PHỐ CỔ', 'co', 4); put('chodem', 'CHỢ ĐÊM', 'dem', 3); put('lang', 'LÀNG VĂN HÓA', 'lang', 5, q => q.e.land && LHOUSES.some(h => dist((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, (q.A.x + q.B.x) / 2, (q.A.y + q.B.y) / 2) < q.L / 2 + 160));
  // lanterns and bulbs across the streets, from house to house
  for (const q of E) if (q.z === 'phoco' || q.z === 'chodem') for (let d = 70; d < q.L - 60; d += LOWEND ? 170 : 92) { const x = q.A.x + q.ux * d, y = q.A.y + q.uy * d, o = q.hw + 21; if ([-1, 1].every(s => solidAt(x - q.uy * (o + 9) * s, y + q.ux * (o + 9) * s))) BS.strings.push({ x, y, ux: q.ux, uy: q.uy, o, k: q.z }); }
  // along the river
  for (const s of [1, -1]) { const by = s > 0 ? BS_RY[0] : BS_RY[1]; for (let x = -110; x < SPAN + 110; x += (LOWEND ? 104 : 56) + rnd() * 22) { if (BRIDGES.some(b => Math.abs(x - b * CELL) < MARG + 52)) continue; const r = rnd(), k = r < 0.4 ? 'nhasan' : r < 0.66 ? 'ghe' : r < 0.78 ? 'ben' : r < 0.87 ? 'vo' : 'lucbinh'; BS.river.push({ x, y: by, s, k, r: rnd() }); if (k !== 'lucbinh') BS.hits.push({ x, y: by + s * 24, r: 28 }); } }
  // hay by the village houses
  for (const h of LHOUSES) { if (rnd() > 0.7) continue; for (let t = 0; t < 8; t++) { const a = rnd() * TAU, d = Math.max(h.x1 - h.x0, h.y1 - h.y0) / 2 + 16 + rnd() * 10, x = (h.x0 + h.x1) / 2 + Math.cos(a) * d, y = (h.y0 + h.y1) / 2 + Math.sin(a) * d; if (solidAt(x, y) || circAt(x, y, 9) || roadDist(x, y) < 24 || solidAt(x + 7, y) || solidAt(x - 7, y) || solidAt(x, y + 7) || solidAt(x, y - 7)) continue; addCirc(x, y, 6, 'post'); BS.straw.push([x, y, 0.85 + rnd() * 0.4]); break; } }
  bsFields(rnd);
  // ponds, buffaloes and people at the harvest
  let near = 0; PADDIES.forEach((f, i) => { const h = hash3(f.x0 | 0, f.y0 | 0, 613) % 100, cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2; if (f.k === 'flood' && h < 45) { f.pond = true; BS.ponds.push(f); } else if ((f.k === 'flood' || f.k === 'young') && h < 62 && BS.trau.length < 26 * few) BS.trau.push([cx + (h - 40) * 1.4, cy + (h % 7 - 3) * 8, h]);
    else if ((f.k === 'ripe' || f.k === 'young') && h < 40 && near < 16 * few && !NV.stands.some(V => V.nv === 'ruong' && dist(V.x, V.y, cx, cy) < 520)) { near++; const K = CL_KINDS.ruong, V = { k: 'nv', nv: 'ruong', K, name: K.name, title: K.name, x: cx, y: cy, dx: 1, dy: 0, nx: 0, ny: -1, len: K.len, reg: VILLAGE_REGIONS.reduce((a, b) => dist2(a.cx, a.cy, cx, cy) < dist2(b.cx, b.cy, cx, cy) ? a : b), peds: [], live: false, tables: [], grill: 0, gw: 0, face: 'N', zone: 'lang', ripe: f.k === 'ripe' }; CL.V.push(V); NV.stands.push(V); } });
  // glass towers of the industrial quarter become workshops, with lorries beside them
  for (const b of buildings) if (b.kind === 'tower' && tvZone((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) === 'kcn') {
    b.kind = 'xuong'; b.z = 44; b.s = CAMH / (CAMH - b.z); b.sign = null; b.det = []; b.fac = BS.fac.length; BS.fac.push(b);
    for (const [x, y, a] of [[(b.x0 + b.x1) / 2, b.y1 + 20, 0], [(b.x0 + b.x1) / 2, b.y0 - 20, 0], [b.x1 + 20, (b.y0 + b.y1) / 2, Math.PI / 2], [b.x0 - 20, (b.y0 + b.y1) / 2, Math.PI / 2]]) { const c = Math.cos(a), s = Math.sin(a); let ok = true; for (const u of [-38, -19, 0, 19, 38]) for (const w of [-12, 0, 12]) { const px = x + c * u - s * w, py = y + s * u + c * w; if (solidAt(px, py) || circAt(px, py, 3) || pvPaved(px, py)) ok = false; } const r = regionAtPoint(x, y); if (!ok || !r || x < r.in.x0 + 14 || x > r.in.x1 - 14 || y < r.in.y0 + 14 || y > r.in.y1 - 14) continue; spots.push({ x, y, a, type: 'truck', model: ['truck', 'truck_mui', 'truck_ben'][BS.trucks % 3] }); BS.trucks++; break; }
  } else if (b.kind === 'tower' && tvZone((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) === 'trungtam' && b.z > 90 && b.x1 - b.x0 > 60) BS.led.push(b);
})();
// boats keep off the stilt houses and the landings (called from boatHit)
function bsHit(x, y, r, put) { if (y < BS_RY[0] - 40 || y > BS_RY[1] + 40 || x < -200 || x > SPAN + 200) return; for (const h of BS.hits) { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) || 1; if (d < h.r + r) put(h.r + r - d, dx / d, dy / d); } }

/* ---------- shapes ---------- */
// a sampan: x, y (water), heading, half length, half width
function bsGhe(g, x, z, a, L, W, col, load, r) {
  const ca = Math.cos(a), sa = Math.sin(a), Y = BOAT_SEA, wood = rgb01('#7a5230'), P = (u, w, y) => [x + ca * u - sa * w, Y + y, z + sa * u + ca * w], N = 8;
  for (let k = 0; k < N; k++) {
    const t0 = -1 + 2 * k / N, t1 = -1 + 2 * (k + 1) / N, w0 = W * (1 - Math.pow(Math.abs(t0), 2.6)), w1 = W * (1 - Math.pow(Math.abs(t1), 2.6)), h0 = 3 + 3.6 * t0 * t0 * t0 * t0, h1 = 3 + 3.6 * t1 * t1 * t1 * t1;
    for (const s of [-1, 1]) { const A = P(t0 * L, s * w0 * 0.7, -1), B = P(t1 * L, s * w1 * 0.7, -1), C = P(t1 * L, s * w1, h1), D = P(t0 * L, s * w0, h0), n = [-sa * s, 0.2, ca * s]; g.quad(A, B, C, D, n, k % 7 ? col : wood); g.quad(A, B, C, D, [-n[0], 0.2, -n[2]], wood); const E = P(t0 * L, s * (w0 + 0.3), h0), F = P(t1 * L, s * (w1 + 0.3), h1), e = P(t0 * L, s * w0 * 0.8, h0 + 0.05), f = P(t1 * L, s * w1 * 0.8, h1 + 0.05); g.quad(E, F, f, e, [0, 1, 0], rgb01('#d8402e')); }
    g.quad(P(t0 * L, -w0 * 0.85, 1.2), P(t1 * L, -w1 * 0.85, 1.2), P(t1 * L, w1 * 0.85, 1.2), P(t0 * L, w0 * 0.85, 1.2), [0, 1, 0], k % 2 ? wood : shade(wood, 1.15));
  }
  for (const s of [-1, 1]) { const e = P(L * 0.8, s * W * 0.5, 3.2); g.ico(e[0], e[1], e[2], 0.9, [0.95, 0.94, 0.9], 1); g.ico(e[0] - sa * s * 0.5, e[1], e[2] + ca * s * 0.5, 0.55, [0.05, 0.05, 0.06], 1); }
  if (load === 0) { const c = rgb01('#8f7a4a'); for (let k = 0; k < 6; k++) { const p = k / 6 * Math.PI, q = (k + 1) / 6 * Math.PI, A = P(-L * 0.55, Math.cos(p) * W * 0.95, 3 + Math.sin(p) * 8), B = P(L * 0.2, Math.cos(p) * W * 0.95, 3 + Math.sin(p) * 8), C = P(L * 0.2, Math.cos(q) * W * 0.95, 3 + Math.sin(q) * 8), D = P(-L * 0.55, Math.cos(q) * W * 0.95, 3 + Math.sin(q) * 8), m = (p + q) / 2, n = [-sa * Math.cos(m), Math.sin(m), ca * Math.cos(m)]; g.quad(A, B, C, D, n, k % 2 ? c : shade(c, 0.86)); g.quad(A, B, C, D, [-n[0], -n[1], -n[2]], shade(c, 0.55)); } }
  else { const F = [['#d8402e', '#f2a52e'], ['#5a9a3a', '#8fbf4a'], ['#e8b53a', '#d8762e']][load % 3].map(rgb01); for (let k = 0; k < (LOWEND ? 8 : 18); k++) { const e = P(-L * 0.5 + (k % 6) * L * 0.18, (Math.floor(k / 6) - 1) * W * 0.5, 2.4 + (k % 2)); g.ico(e[0], e[1], e[2], 1.5, F[k % 2], 0.9); } const a0 = P(L * 0.45, 0, 1), b0 = P(L * 0.45, 0, 24); tube(g, a0, b0, 0.25, 0.18, 5, wood); const f0 = P(L * 0.45, 0, 23); g.ico(f0[0], f0[1], f0[2], 1.5, F[0], 1); }   // the pole with what is for sale hung on it (cây bẹo)
}
function bsPalm(ch, x, z, h, a, seed) {
  const g = ch.g.solid, bark = rgb01('#8a7560'), top = [x + Math.cos(a) * h * 0.28, h, z + Math.sin(a) * h * 0.28], mid = [x + Math.cos(a) * h * 0.09, h * 0.55, z + Math.sin(a) * h * 0.09];
  tube(g, [x, -8, z], mid, 1.5, 1.1, 7, bark); tube(g, mid, top, 1.1, 0.8, 7, bark); for (let k = 0; k < 4; k++) g.ico(top[0] + Math.cos(k * 1.6) * 1.5, h - 1.6, top[2] + Math.sin(k * 1.6) * 1.5, 1.25, rgb01('#7a8f3a'), 1.1);
  if (LEAF.on) { const c = leafCol(rgb01('#4c7436'), 0.72); for (let k = 0; k < (LOWEND ? 8 : 12); k++) palmFrond(ch.g.leaf, top, seed + k * 2.39996, 27 + (k % 3) * 3, k, c); }
}
function bsLotus(g, x, z, y, n, rnd) { const pad = rgb01('#4a8a48'), pad2 = rgb01('#5f9f50'), pink = rgb01('#e88ab0'); for (let k = 0; k < n; k++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 16, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; g.cyl(px, pz, y, y + 0.16, 1.5 + rnd() * 1.1, 7, k % 2 ? pad : pad2, k % 2 ? pad : pad2); if (k % 5 === 0) { g.cyl(px, pz, y, y + 2.4, 0.14, 4, pad); g.ico(px, y + 3, pz, 0.95, pink, 1.2); } } }
// the water buffalo: one smooth model, drawn where BS.trau says (nvModels, nvDraw in 6zo-nguoiviet.js)
function bsModels(add) {
  const c = rgb01('#5b5450'), d = rgb01('#3a3532'), horn = rgb01('#2b2725'), skin = (t, a) => shade(c, 0.74 + 0.3 * Math.max(0, Math.sin(a)) + Math.sin(a * 5 + t * 23) * 0.03);
  add('trau', g => {
    ruTube(g, [[-9.4, 8.8, 0, 0.4], [-8.6, 9, 0, 2.6, 2.5], [-6, 9, 0, 4.2, 3.7], [-2, 8.3, 0, 4.7, 4.3], [2, 8.4, 0, 4.6, 4.1], [5.4, 9.3, 0, 4.1, 3.4], [7.6, 10, 0, 3, 2.4], [9.6, 10.6, 0, 2.3, 1.9]], 16, skin, 3);
    ruTube(g, [[8.8, 10.8, 0, 1.7, 1.7], [10.6, 11.2, 0, 2.1, 1.9], [12.6, 10.2, 0, 1.7, 1.6], [14.4, 8.8, 0, 1.3, 1.45], [15.4, 8.1, 0, 1.15, 1.4], [15.9, 7.8, 0, 0.3]], 12, (t, a) => t > 0.74 ? d : skin(t, a), 3);
    for (const z of [-1, 1]) {
      for (const [x, y] of [[-6.2, 8.4], [5.2, 8.2]]) ruTube(g, [[x, y, 2.2 * z, 1.9], [x + (x < 0 ? -0.6 : 0.2), 5, 2.5 * z, 1.25], [x + 0.1, 2.6, 2.5 * z, 0.85], [x, 1, 2.5 * z, 0.85], [x + 0.2, 0, 2.5 * z, 1.1]], 9, t => t > 0.8 ? horn : shade(c, 0.9 - t * 0.2), 2);
      ruTube(g, [[11, 12.6, 1 * z, 0.75], [10.6, 13.3, 3.4 * z, 0.72], [9.4, 14.2, 5.6 * z, 0.55], [7.4, 15.4, 6.3 * z, 0.35], [5.8, 16.4, 5.4 * z, 0.05]], 8, (t, a) => shade(horn, 1 + Math.sin(t * 60) * 0.16), 4);
      ruTube(g, [[10.6, 11.8, 1.7 * z, 0.3, 0.5], [10.3, 11.5, 3.4 * z, 0.3, 0.95], [10, 11, 5 * z, 0.05]], 7, c, 2); g.ico(12.4, 11.3, 1.45 * z, 0.32, [0.03, 0.03, 0.03], 1);
    }
    ruTube(g, [[-9.1, 10, 0, 0.45], [-10.4, 7.6, 0.3, 0.32], [-10.6, 4.8, 0.5, 0.25], [-10.6, 3.6, 0.5, 0.6], [-10.6, 2.6, 0.5, 0.05]], 6, t => t > 0.7 ? horn : c, 3);
  }, 24);
}
function bsDraw(push) { if (BS.on) for (const [x, y, h] of BS.trau) if (inView(x, y, 30) && dist2(x, y, CAM.eye[0], CAM.eye[2]) < 1.7e6) push('trau', x, groundZ(x, y) || 0, y, h * 0.7); }
function buildBanSac() {
  if (!BS.on) return; const c = rgb01, rnd = mulberry32(61999), ochre = c('#d6a64a'), brick = c('#8f4a34'), tile = mat(c('#a8492f'), 128), wood = c('#7a5230'), dk = c('#4a3422'), steel = [0.46, 0.48, 0.5, 18], red = c('#c62f2a'), wire = c('#1c1d20'), warm = [[1, 0.42, 0.16], [1, 0.7, 0.26], [1, 0.3, 0.22]], lite = [[1, 0.35, 0.3], [1, 0.82, 0.3], [0.35, 1, 0.55], [0.35, 0.7, 1], [1, 0.45, 0.85]];
  /* gates */
  for (const G of BS.gates) {
    const ch = chunkAt(G.x, G.y), g = ch.g.solid, a = Math.atan2(G.ux, -G.uy), H = 50, X = G.x, Y = G.y, dem = G.style === 'dem', nx = -G.uy, ny = G.ux, B = (u0, u1, hw, y0, y1, k, top) => { const u = (u0 + u1) / 2; g.rbox(X + nx * u, Y + ny * u, Math.atan2(ny, nx), u1 - u0, hw * 2, y0, y1, k, top || k); };
    for (const s of [-1, 1]) { const u = s * G.o; if (dem) { B(u - 1.6, u + 1.6, 1.6, 0, H + 10, red); B(u - 2.6, u + 2.6, 2.6, 0, 4, c('#5a5e62')); for (let k = 0; k < 5; k++) { const x = X + nx * u, z = Y + ny * u; g.ico(x + G.ux * 2.2, 9 + k * 9, z + G.uy * 2.2, 0.9, lite[k % 5], 1); ch.g.nglow.ico(x + G.ux * 2.2, 9 + k * 9, z + G.uy * 2.2, 1, lite[k % 5], 1); } } else { B(u - 2.6, u + 2.6, 2.6, 0, 5, brick); B(u - 2.1, u + 2.1, 2.1, 5, H + 4, ochre); B(u - 3, u + 3, 3, H + 4, H + 5.6, brick); g.cone(X + nx * u, Y + ny * u, H + 5.6, H + 12, 3.6, 4, c('#a8492f')); for (const f of [-1, 1]) { const x = X + nx * u + G.ux * 2.2 * f, z = Y + ny * u + G.uy * 2.2 * f; g.rbox(x, z, Math.atan2(ny, nx), 2.6, 0.24, 14, 40, red); } } }
    B(-G.o, G.o, dem ? 1 : 1.5, H - 3, H + (dem ? 1 : 2), dem ? red : ochre); if (dem) { B(-G.o, G.o, 0.9, H + 8, H + 9.4, red); for (let k = -5; k <= 5; k++) { const u = k * G.o / 5.6; B(u - 0.4, u + 0.4, 0.4, H, H + 8, red); const x = X + nx * u, z = Y + ny * u; g.ico(x, H + 10.6, z, 1.1, lite[(k + 10) % 5], 1); ch.g.nglow.ico(x, H + 10.6, z, 1.2, lite[(k + 10) % 5], 1); } }
    else { const E = (u, w, y) => [X + nx * u + G.ux * w, y, Y + ny * u + G.uy * w], L = 27, y0 = H + 13, y1 = H + 19; for (const s of [-1, 1]) { g.quad(E(-L - 3, s * 5, y0), E(L + 3, s * 5, y0), E(L, 0, y1), E(-L, 0, y1), [G.ux * s * 0.7, 0.75, G.uy * s * 0.7], tile); g.quad(E(-L - 3, s * 5, y0 - 0.1), E(L + 3, s * 5, y0 - 0.1), E(L, 0, y1 - 0.4), E(-L, 0, y1 - 0.4), [-G.ux * s * 0.3, -0.9, -G.uy * s * 0.3], dk); } B(-L, L, 0.7, y1 - 0.4, y1 + 1, brick); for (const s of [-1, 1]) { const p = E(s * (L + 1), 0, y1), q = E(s * (L + 5), 0, y1 + 4); tube(g, p, q, 0.9, 0.2, 6, c('#a8492f')); B(s * 22 - 1, s * 22 + 1, 1, H + 2, y0, ochre); } B(-22, 22, 0.5, H + 2, y0 - 0.6, brick); }
    for (const s of [-1, 1]) tvBoard(ch, G.text, dem ? '#c2187a' : '#8a2a1e', 'hieu', X + G.ux * s * (dem ? 1.3 : 1.7), dem ? H + 0.4 : H + 3, Y + G.uy * s * (dem ? 1.3 : 1.7), G.ux * s, G.uy * s, dem ? 32 : 38, dem ? 8 : 9.4);
    SIGNGLOW.push({ x: X, y: H + 7, z: Y, s: 34, c: dem ? [1, 0.4, 0.7] : [1, 0.75, 0.4] });
  }
  /* lanterns across the street */
  for (const q of BS.strings) { const ch = chunkAt(q.x, q.y), old = q.k === 'phoco', n = old ? 7 : 11, P = t => [q.x - q.uy * q.o * t, 45 - 6 * (1 - t * t), q.y + q.ux * q.o * t]; for (let k = 0; k < 8; k++) tube(ch.g.thin, P(-1 + k / 4), P(-0.75 + k / 4), 0.11, 0.11, 3, wire);
    for (let k = 0; k < n; k++) { const p = P(-0.86 + 1.72 * k / (n - 1)), col = old ? warm[(k + (q.x | 0)) % 3] : lite[k % 5], r = old ? 1.55 : 0.95, y = p[1] - r - 0.7; ch.g.solid.ico(p[0], y, p[2], r, old ? [col[0] * 0.85, col[1] * 0.6, col[2] * 0.5] : col, old ? 1.2 : 1); ch.g.nglow.ico(p[0], y, p[2], r * 1.04, col, old ? 1.2 : 1); if (old) { ch.g.solid.cyl(p[0], p[2], y + r * 1.1, y + r * 1.35, 0.6, 6, dk); ch.g.solid.cyl(p[0], p[2], y - r * 2, y - r * 1.05, 0.2, 4, red); } } }
  /* the river */
  for (const q of BS.river) {
    const ch = chunkAt(q.x, q.y), g = ch.g.solid, s = q.s, B = (u0, u1, v0, v1, y0, y1, k, top) => g.box(q.x + u0, y0, Math.min(q.y + s * v0, q.y + s * v1), q.x + u1, y1, Math.max(q.y + s * v0, q.y + s * v1), k, top || k), seed = q.r * 100;
    if (q.k === 'nhasan') {
      const wall = mat([c('#8fb7c2'), c('#a9764a'), c('#a7c4a0'), c('#c9a46a'), c('#7a5a3a')][Math.floor(seed) % 5], 10), leaf = seed % 2 < 1, rf = leaf ? c('#9a8250') : [c('#7d8a90'), c('#9a5a3a')][Math.floor(seed / 2) % 2], RF = leaf ? rf : mat(rf, 11), w = 15 + q.r * 3;
      for (const u of [-w - 2, 0, w + 2]) for (const v of [5, 22, 40]) g.cyl(q.x + u, q.y + s * v, -16, 0.2, 0.9, 6, dk); B(-w - 4, w + 4, -4, 43, 0.1, 1.3, wood, shade(wood, 1.2)); for (let v = 0; v < 43; v += 6) B(-w - 4, w + 4, v, v + 0.4, 1.3, 1.36, dk);
      B(-w, w, 8, 31, 1.3, 21, wall); B(-w + 4, -w + 11, 31, 31.3, 1.3, 16, dk); B(-w + 15, w - 4, 31, 31.3, 8, 16, c('#26343c')); B(-w + 15, w - 4, 31.3, 31.6, 11.8, 12.2, wood); B(-w + 4, -w + 11, 7.7, 8, 1.3, 16, dk); B(-w + 15, w - 4, 7.7, 8, 8, 16, c('#26343c'));
      { const z = v => q.y + s * v, x0 = q.x - w - 4, x1 = q.x + w + 4; for (const [v, e] of [[3, -1], [39, 1]]) { g.quad([x0, 20, z(v)], [x1, 20, z(v)], [x1, 31, z(19.5)], [x0, 31, z(19.5)], [0, 0.85, e * s * 0.5], RF); g.quad([x0, 19.8, z(v)], [x1, 19.8, z(v)], [x1, 30.6, z(19.5)], [x0, 30.6, z(19.5)], [0, -0.85, -e * s * 0.5], dk); } for (const [x, e] of [[q.x - w, -1], [q.x + w, 1]]) g.tri([x, 21, z(8)], [x, 21, z(31)], [x, 30, z(19.5)], wall, [e, 0, 0]); }
      for (const u of [-w - 3, w + 3]) { B(u - 0.4, u + 0.4, 38, 38.8, 1.3, 20.4, dk); B(u - 0.3, u + 0.3, 31, 42.6, 7.6, 8.2, wood); } B(-w - 3, w + 3, 42.2, 42.8, 7.6, 8.2, wood); for (let u = -w; u <= w; u += 5) B(u - 0.2, u + 0.2, 42.3, 42.7, 1.3, 7.6, wood);
      for (let k = 0; k < 3; k++) g.cyl(q.x + w - 2 - k * 4, q.y + s * 35, 1.3, 6, 1.7, 9, c('#7a4a30'), dk); for (let k = 0; k < 5; k++) { const k2 = TV_CLOTH[(Math.floor(seed) + k) % TV_CLOTH.length]; B(-w + 1 + k * 4, -w + 3.8 + k * 4, 38.2, 38.4, 11.5 - k % 2, 17.4, k2); } B(-w, w, 38.2, 38.4, 17.4, 17.6, steel);
      if (q.r > 0.45) bsGhe(g, q.x + (q.r - 0.7) * 30, q.y + s * 54, (q.r - 0.7) * 0.5, 17, 4, c(['#2f7a8a', '#3a7a4a', '#8a4a2a'][Math.floor(seed) % 3]), Math.floor(seed) % 4, 0); if (q.r < 0.4) bsPalm(ch, q.x + w + 9, q.y - s * 5, 40 + q.r * 24, s * 1.2, seed);
    } else if (q.k === 'ghe') { for (let k = 0; k < 2; k++) bsGhe(g, q.x + (k ? 13 : -9), q.y + s * (17 + k * 19), (k ? 0.12 : -0.08) + (q.r > 0.5 ? Math.PI : 0), 18 + k * 4, 4.4, c(['#2f7a8a', '#3a7a4a', '#8a4a2a', '#27506b'][(Math.floor(seed) + k) % 4]), (Math.floor(seed) + k) % 4, 0); B(-24, -23, 6, 7, -14, 3, dk); if (q.r > 0.6) bsPalm(ch, q.x, q.y - s * 6, 46, s * 1.3, seed); }
    else if (q.k === 'ben') { for (let v = 6; v < 58; v += 12) for (const u of [-6, 6]) g.cyl(q.x + u, q.y + s * v, -16, 1, 0.8, 6, dk); for (let v = -3; v < 56; v += 3) B(-7, 7, v, v + 2.6, -0.2, 0.7, v % 2 ? wood : shade(wood, 1.18)); for (const u of [-7.4, 7.4]) g.cyl(q.x + u, q.y + s * 2, 0, 27, 0.6, 6, dk); for (const f of [-1, 1]) tvBoard(ch, 'BẾN ĐÒ', '#24518f', 'hieu', q.x, 21, q.y + s * 2 + f * 0.5, 0, f, 15, 4); bsGhe(g, q.x + 14, q.y + s * 36, Math.PI / 2, 18, 4.6, c('#2f7a8a'), 0, 0); }
    else if (q.k === 'vo') {   // the big square net on four bamboo arms, hung over the water
      const z = q.y + s * 34, top = [q.x, 26, z], bam = c('#b8a05a'); tube(g, [q.x, 0, q.y - s * 2], [q.x, 36, z - s * 4], 0.8, 0.5, 6, bam); tube(g, [q.x, 36, z - s * 4], top, 0.15, 0.15, 4, dk); const K = [[-17, -17], [17, -17], [17, 17], [-17, 17]].map(([a, b]) => [q.x + a, 6, z + b]); for (const p of K) { const m = [(top[0] + p[0]) / 2 + (p[0] - top[0]) * 0.18, 22, (top[2] + p[2]) / 2 + (p[2] - top[2]) * 0.18]; tube(g, top, m, 0.4, 0.34, 5, bam); tube(g, m, p, 0.34, 0.2, 5, bam); }
      const N = LOWEND ? 5 : 9, Q = (i, j) => { const a = -1 + 2 * i / N, b = -1 + 2 * j / N; return [q.x + a * 17, 6 - 7 * (1 - a * a) * (1 - b * b), z + b * 17]; }, T = ch.g.thin, net = c('#c9d2cf'); for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) { tube(T, Q(i, j), Q(i, j + 1), 0.07, 0.07, 3, net); tube(T, Q(j, i), Q(j + 1, i), 0.07, 0.07, 3, net); }
    } else { for (let k = 0; k < (LOWEND ? 14 : 34); k++) { const a = rnd() * TAU, d = Math.sqrt(rnd()), x = q.x + Math.cos(a) * d * 25, z = q.y + s * (26 + Math.sin(a) * d * 17); g.ico(x, BOAT_SEA + 0.5, z, 1.5 + rnd(), c(k % 2 ? '#4f8a3a' : '#6aa04a'), 0.45); if (k % 4 === 0) g.ico(x, BOAT_SEA + 1.8, z, 0.6, c('#b79ae0'), 1.2); } if (q.r > 0.5) bsPalm(ch, q.x, q.y - s * 6, 42, s * 1.4, seed); }
  }
  /* the countryside */
  const earth = c('#7a6748');
  for (const f of PADDIES) {
    const ch = chunkAt((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2), g = ch.g.ground, cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
    if (f.pond) { const S = ch.g.solid; g.flat(f.x0 + 3, f.y0 + 3, f.x1 - 3, f.y1 - 3, 0.4, [0.13, 0.24, 0.22, 21]); for (const b of [[f.x0, f.y0, f.x1, f.y0 + 5], [f.x0, f.y1 - 5, f.x1, f.y1], [f.x0, f.y0 + 5, f.x0 + 5, f.y1 - 5], [f.x1 - 5, f.y0 + 5, f.x1, f.y1 - 5]]) S.box(b[0], 0, b[1], b[2], 1.5, b[3], earth, c('#6f8a42')); bsLotus(S, cx - (f.x1 - f.x0) * 0.27, cy + 14, 0.42, LOWEND ? 10 : 30, rnd); bsLotus(S, cx + (f.x1 - f.x0) * 0.25, cy - 12, 0.42, LOWEND ? 8 : 22, rnd); for (let k = 0; k < 6; k++) { const x = cx - 10 + k * 5 + rnd() * 3, z = cy + 24 + (k % 3) * 4; S.ico(x, 1.1, z, 1.1, c('#f2efe6'), 0.8); S.ico(x + 1.1, 2.1, z, 0.5, c('#f2efe6'), 1); S.ico(x + 1.7, 2, z, 0.25, c('#e8902e'), 0.7); } continue; }
    if (f.k !== 'young' && f.k !== 'green' && f.k !== 'ripe') continue;
    // rows of rice: blades on the leaf sheet; the ground between them stays the colour buildPaddies gave it
    const h = f.k === 'young' ? 2.5 : f.k === 'green' ? 4 : 4.6, col = leafCol(f.k === 'young' ? c('#a9cf5c') : f.k === 'green' ? c('#6fa844') : c('#e2c052'), 1.2), st = LOWEND ? 16 : 7.4, wd = LOWEND ? 15 : 9; if (!LEAF.on) continue;
    for (let y = f.y0 + 5, i = 0; y < f.y1 - 4; y += st, i++) for (let x = f.x0 + 8, k = 0; x < f.x1 - 6; x += wd * 1.5, k++) { const q = hash3(x | 0, y | 0, 5), a = (q % 60 - 30) / 90, hh = h * (0.85 + (q >>> 6) % 30 / 100), t = 0.86 + (q >>> 11) % 28 / 100, u = Math.cos(a) * wd, v = Math.sin(a) * wd; leafCard(ch.g.leaf, x, hh * 0.92, y, u, 0, v, 0, hh, 0, 'grass', 0, () => [0, 1, 0], (_, Y) => { const m = t * (Y > hh ? 1 : 0.55); return [Math.min(1, col[0] * m), Math.min(1, col[1] * m), Math.min(1, col[2] * m)]; }, w => w > 1 ? 0.35 : 0); }
  }
  for (const [x, y, k] of BS.straw) { const g = chunkAt(x, y).g.solid, G = groundZ(x, y), s1 = c('#cfae5a'), s2 = c('#b8954a'); g.cyl(x, y, G, G + 11 * k, 5.6 * k, 12, s2, s1); g.ico(x, G + 11 * k, y, 6 * k, s1, 0.8); g.cone(x, y, G + 13 * k, G + 21 * k, 4.4 * k, 10, s1); g.cyl(x, y, G, G + 25 * k, 0.4, 5, dk); }
  /* advertisements on the towers of the centre */
  BS.led.forEach((b, i) => { const L = TV_QC[i % TV_QC.length], h = kitTop3(b), S = i % 2 ? 1 : -1, x = (b.x0 + b.x1) / 2, w = Math.min(84, (b.x1 - b.x0) * 0.86), y = 66 + (i * 17) % 40; if (h < y + w / 2 + 6) return; const z = S > 0 ? b.y1 : b.y0, ch = chunkAt(x, z); ch.g.solid.box(x - w / 2 - 1, y - 1, Math.min(z - S * 6, z + S * 2.4), x + w / 2 + 1, y + w / 2 + 1, Math.max(z - S * 6, z + S * 2.4), TV_C.dark); tvBoard(ch, L, '#ffffff', 'bang', x, y, z + S * 2.6, 0, S, w, w / 2); SIGNGLOW.push({ x, y: y + w / 4, z: z + S * 4, s: 70, c: [1, 0.85, 0.6] }); });
}
const kitTop3 = b => b.z * (typeof TSCALE === 'number' ? TSCALE : 1);
// a workshop: corrugated walls, saw-tooth roof with skylights, roller doors, a chimney in red and white
function bsFactory(b, ch) {
  const g = ch.g.solid, c = rgb01, N = BS_FAC[b.fac % BS_FAC.length], wall = mat([c('#b9c4c9'), c('#8fa9b5'), c('#c9c1a8')][b.fac % 3], 11), low = c('#8f8a80'), roof = mat([c('#7d8a90'), c('#6f8a7a'), c('#9a6a4a')][b.fac % 3], 11), H = b.z, x0 = b.x0, x1 = b.x1, z0 = b.y0, z1 = b.y1, cx = (x0 + x1) / 2, n = Math.max(2, Math.round((x1 - x0) / 34)), s = (x1 - x0) / n, glass = [0.62, 0.74, 0.78, 18];
  g.box(x0, 0, z0, x1, H, z1, wall, roof); g.box(x0 - 0.6, 0, z0 - 0.6, x1 + 0.6, 9, z1 + 0.6, low, low);
  for (let k = 0; k < n; k++) { const a = x0 + k * s, e = a + s; g.quad([a, H, z0], [a, H, z1], [a, H + 13, z1], [a, H + 13, z0], [-1, 0, 0], glass); g.quad([a, H + 13, z0], [a, H + 13, z1], [e, H, z1], [e, H, z0], [0.35, 0.93, 0], roof); for (const [z, f] of [[z0, -1], [z1, 1]]) g.tri([a, H, z], [e, H, z], [a, H + 13, z], wall, [0, 0, f]); for (let q = 1; q < 6; q++) { const z = z0 + (z1 - z0) * q / 6; g.box(a - 0.4, H, z - 0.5, a + 0.2, H + 13, z + 0.5, low); } }
  for (const [z, f] of [[z0, -1], [z1, 1]]) { for (const u of [-0.28, 0.28]) { const x = cx + u * (x1 - x0), w = Math.min(15, (x1 - x0) * 0.14); g.box(x - w, 0, z + f * 0.6 - 0.4, x + w, 27, z + f * 0.6 + 0.4, mat(c('#5f7f96'), 11)); for (const e of [-1, 1]) for (let k = 0; k < 6; k++) g.box(x + e * (w + 0.9) - 0.8, k * 4.5, z + f * 0.8 - 0.5, x + e * (w + 0.9) + 0.8, k * 4.5 + 4.5, z + f * 0.8 + 0.5, k % 2 ? c('#1b1b1b') : c('#f2c12e')); } for (let k = 0; k < 6; k++) { const x = x0 + (x1 - x0) * (k + 0.5) / 6; g.box(x - 4, 32, z + f * 0.2 - 0.3, x + 4, 38, z + f * 0.2 + 0.3, glass); } tvBoard(ch, N[0], N[1], 'hieu', cx, 28.5, z + f * 1.4, 0, f, Math.min(52, (x1 - x0) * 0.62), Math.min(13, (x1 - x0) * 0.155)); }
  const px = x1 - 12, pz = z0 + 14, top = H + 62 + (b.fac % 3) * 16; for (let k = 0, y = H - 1; y < top; k++, y += 12) g.cyl(px, pz, y, Math.min(top, y + 12), 5 - k * 0.22, 14, k % 2 ? c('#e8e4da') : c('#b8352a'), c('#2a2623')); for (const w of [0.3, 0.6]) { const z = z0 + (z1 - z0) * w; g.cyl(x0 + 14, z, H + 4, H + 22, 3.4, 10, [0.72, 0.74, 0.76, 18]); g.cone(x0 + 14, z, H + 22, H + 25, 3.8, 10, [0.6, 0.62, 0.64, 18]); }
}
