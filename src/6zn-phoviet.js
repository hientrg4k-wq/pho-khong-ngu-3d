'use strict';
/* =====================================================================
   PHỐ VIỆT (người dùng yêu cầu: lồng phố Việt vào toàn bộ game). Có ở thành phố, khu đông, Trâu Quỳ,
   Bát Tràng, các làng, miền nam, miền bắc và dọc các con đường:
   - cột điện bê tông, dây điện chằng chịt, cuộn cáp, trạm biến áp, dây chùng vào từng nhà
   - cờ đỏ sao vàng trước cửa nhà và trên cột cờ; băng rôn đỏ căng ngang đường
   - giấy dán "KHOAN CẮT BÊ TÔNG" (số điện thoại bịa) trên cột điện, tủ điện, tường
   - quán trà đá vỉa hè: ghế nhựa thấp, ngồi uống và nghe chuyện (chỗ V.tra trong CL.V, phím G)
   - loa phường: kêu lúc 6 giờ sáng và 5 giờ chiều
   Chỗ đặt chọn bằng mulberry32 riêng, chạy sau khi dựng xong thế giới nên không đụng srand cũ.
   ===================================================================== */
const PV = { poles: [], spans: [], flags: [], masts: [], loa: [], banners: [], tra: 0, on: true, played: 0, heard: 0 };
const PV_TEM = [
  ['KHOAN CẮT BÊ TÔNG', '0900 000 113', '#1d3f9c'], ['KHOAN CẮT BÊ TÔNG', 'GỌI LÀ CÓ MẶT', '#b3261e'], ['HÚT BỂ PHỐT', '0900 000 456', '#1d3f9c'], ['THÔNG TẮC CỐNG', '0900 000 789', '#1b1b1f'],
  ['CHO THUÊ PHÒNG', 'KHÔNG CHUNG CHỦ', '#b3261e'], ['SỬA ĐIỆN NƯỚC', '24/24 · 0900 000 247', '#1d3f9c'], ['GIA SƯ MỌI MÔN', 'DỐT MẤY CŨNG NHẬN', '#1b1b1f'], ['TÌM CHÓ LẠC', 'TÊN VÀNG · HẬU TẠ', '#b3261e'],
];
const PV_BANNER = ['TOÀN DÂN ĐOÀN KẾT XÂY DỰNG ĐỜI SỐNG VĂN HÓA', 'KHU PHỐ VĂN HÓA', 'NÓI KHÔNG VỚI PHÓNG NHANH VƯỢT ẨU', 'NHIỆT LIỆT CHÀO MỪNG QUÝ KHÁCH'];
CL_KINDS.tra = { name: 'TRÀ ĐÁ VỈA HÈ', open: [[6, 23.5]], col: '#8fe08a', icon: '🫖', len: 34 };
Object.assign(PSAY, {
  pvTra: ['Trà đá đi em ơi!', 'Ngồi đây uống cốc trà cho mát!', 'Kẹo lạc, hướng dương đây!', 'Có cốc trà mà ngồi từ sáng tới giờ!', 'Uống xong trả tiền rồi hãy đi nhé!'],
  pvLoa: ['A lô, a lô! Loa phường Phố Không Ngủ xin kính chào bà con!', 'Đề nghị bà con không đổ rác ra đường.', 'Nhà ai thả chó rông, xin rọ mõm giúp, nhất là con Vàng đầu ngõ.', 'Sáng mai mất nước từ sáu giờ, bà con tranh thủ hứng nước.',
    'Đề nghị thanh niên không nẹt pô ban đêm, các cụ mất ngủ hết rồi.', 'Hộ nào chưa đóng tiền điện, mời ra nhà văn hóa, đừng trốn nữa.', 'Khoan cắt bê tông xin đừng dán lên cột điện nữa.', 'Ai nhặt được cái dép tổ ong bên trái, xin trả lại bác tổ trưởng.', 'Chúc bà con một ngày vui vẻ. Loa phường xin hết!'],
});

/* ---------- placement ---------- */
// half the asphalt of an edge, 0 where no power line should follow it
function pvHalf(e) {
  if (e.tien || e.fly || e.deck || e.bridge || e.rb || e.deo || e.ridge) return 0;
  if (!e.land) return e.flyOld ? 0 : CRW;
  return e.town ? e.w || GT : road4(e.a, e.b) || (landLaneMax(nodes[e.a], nodes[e.b]) < 99 ? landLaneMax(nodes[e.a], nodes[e.b]) + 14 : RW);
}
// (surfaceAt calls all of the east side road: there the street grid is measured instead)
const pvEast = (x, y) => x > SPAN && x < EAST.x1 + 20 && y > EAST.y0 && y < EAST.y1;
const pvPaved = (x, y) => pvEast(x, y) ? Math.min(Math.abs(x - Math.round(x / CELL) * CELL), Math.abs(y - Math.round(y / CELL) * CELL)) < CRW : surfaceAt(x, y) === SURF.road;
const pvFree = (x, y, r) => !solidAt(x, y) && !circAt(x, y, r) && !pvPaved(x, y) && !(Math.abs(x + 3230) < 70 && Math.abs(y - 4840) < 130) && Math.abs(landHeight(x, y)) < 1.5 && elevTop(x, y) < 0.5;
(() => {
  const rnd = mulberry32(31007), atNode = new Map();
  const doors = CL.V.filter(V => V.store || V.home || V.big || V.k === 'karaoke');
  const blocked = (x, y) => doors.some(V => { const L = clLocal(V, x, y); return Math.abs(L.u) < 12 && L.w > -4 && L.w < 40; }) || (typeof alleyMouths !== 'undefined' && nearAlleyMouth(x, y) && alleyMouths.some(m => dist(x, y, m[0], m[1]) < 17));
  // (two roads running close together, a side road joining at an angle)
  const lanes = edges.filter(e => e.land && pvHalf(e)).map(e => { const A = nodes[e.a], B = nodes[e.b], h = pvHalf(e) + 2; return [A.x, A.y, B.x, B.y, h, Math.min(A.x, B.x) - h, Math.max(A.x, B.x) + h, Math.min(A.y, B.y) - h, Math.max(A.y, B.y) + h]; });
  const onAsphalt = (x, y) => lanes.some(q => x > q[5] && x < q[6] && y > q[7] && y < q[8] && distToSeg(x, y, q[0], q[1], q[2], q[3]) < q[4]);
  PV.asphalt = onAsphalt;   // (3y-props.js)
  for (const e of edges) {
    const h = pvHalf(e); if (!h) continue;
    const A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y); if (L < 110) continue;
    const ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, city = !e.land, town = !!e.town;
    // in the city on the side without the mid-block lamp; elsewhere a side per road, the same all along it
    let sd = city ? (e.a % 2 ? -1 : 1) * (e.h ? 1 : -1) : hash3(Math.round(Math.abs(ux) > 0.7 ? A.y : A.x), 5, 9) % 2 ? 1 : -1;
    const at = [], step = city ? 76 : town ? 90 : 150, s0 = city ? 60 : h + 30, n = Math.max(1, Math.round((L - 2 * s0) / step));
    let prev = null;
    for (let k = 0; k <= n; k++) {
      const s = s0 + (L - 2 * s0) * k / n; let p = null;
      for (const o of city ? [CRW + 5.5] : [h + 5.5, h + 9, h + 14, h + 24]) {
        const x = A.x + ux * s - uy * sd * o, y = A.y + uy * s + ux * sd * o;
        if (pvFree(x, y, 6) && (city ? !blocked(x, y) : !onAsphalt(x, y))) { p = { x, y, a: Math.atan2(uy, ux), sd, h: city || town ? 58 : 64, k: city ? 0 : town ? 1 : 2, i: PV.poles.length }; break; }
      }
      if (!p) { prev = null; continue; }
      PV.poles.push(p); addCirc(p.x, p.y, 1.8, 'post').thin = true;
      if (prev && dist(prev.x, prev.y, p.x, p.y) < 230) PV.spans.push([prev, p]);
      prev = p; at.push([s, p]);
    }
    for (const [id, q] of [[e.a, at[0]], [e.b, at[at.length - 1]]]) { if (!q || (id === e.a ? q[0] : L - q[0]) > s0 + 5) continue; const l = atNode.get(id) || []; l.push(q[1]); atNode.set(id, l); }
  }
  // across the junctions: neighbours round the corner are joined, so the tangle hangs over the crossroads
  for (const [id, l] of atNode) {
    const n = nodes[id]; l.sort((p, q) => Math.atan2(p.y - n.y, p.x - n.x) - Math.atan2(q.y - n.y, q.x - n.x));
    for (let k = 0; k < l.length; k++) { const p = l[k], q = l[(k + 1) % l.length]; if (p !== q && (l.length > 2 || k === 0) && dist(p.x, p.y, q.x, q.y) < 260) PV.spans.push([p, q]); }
  }
  // flags: from the fronts of the houses
  for (const b of buildings) {
    if (b.kind !== 'house' || rnd() > 0.34) continue;
    const f = b.front, nx = f === 'E' ? 1 : f === 'W' ? -1 : 0, ny = f === 'S' ? 1 : f === 'N' ? -1 : 0; if (!nx && !ny) continue;
    const w = nx ? b.y1 - b.y0 : b.x1 - b.x0, t = (rnd() < 0.5 ? 0.14 : 0.86);
    PV.flags.push({ x: nx > 0 ? b.x1 : nx < 0 ? b.x0 : lerp(b.x0, b.x1, t), y: ny > 0 ? b.y1 : ny < 0 ? b.y0 : lerp(b.y0, b.y1, t), nx, ny, z: 27 + rnd() * 4 });
    if (rnd() < 0.3 && w > 30) { const t2 = t < 0.5 ? 0.88 : 0.12; PV.flags[PV.flags.length - 1].tem = [nx ? (nx > 0 ? b.x1 : b.x0) : lerp(b.x0, b.x1, t2), ny ? (ny > 0 ? b.y1 : b.y0) : lerp(b.y0, b.y1, t2), Math.floor(rnd() * 8)]; }
  }
  for (const b of TBLD) {
    if (!b.street || rnd() > 0.4) continue;
    const c = Math.cos(b.a), s = Math.sin(b.a), q = [[b.hx, 0, 1, 0], [-b.hx, 0, -1, 0], [0, b.hy, 0, 1], [0, -b.hy, 0, -1]][b.front], hw = (b.front < 2 ? b.hy : b.hx) * 0.7 * (rnd() < 0.5 ? 1 : -1);
    const u = q[0] + (b.front < 2 ? 0 : hw), v = q[1] + (b.front < 2 ? hw : 0);
    PV.flags.push({ x: b.x + u * c - v * s, y: b.y + u * s + v * c, nx: q[2] * c - q[3] * s, ny: q[2] * s + q[3] * c, z: Math.min(26, b.h - 8) });
  }
  // flag poles: village yards, the sights of the south and the north, both town entrances
  const mast = (x, y, h) => { for (const [dx, dy] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14], [24, 24], [-24, -24]]) if (pvFree(x + dx, y + dy, 4)) { PV.masts.push({ x: x + dx, y: y + dy, h, a: rnd() * 0.5 - 0.25 }); addCirc(x + dx, y + dy, 1.5, 'post'); return; } };
  for (const b of LHOUSES) if (rnd() < 0.75) mast(b.x1 + 9, b.y1 + 9, 30);
  for (const r of [...SOUTH_REGIONS, ...NORTH_REGIONS]) mast(r.loop.x0 + 6, r.loop.y1 - 6, 46);
  // loudspeakers: spread out over every place where people live
  const far = (x, y, d) => PV.loa.every(l => dist(l.x, l.y, x, y) > d), cand = PV.poles.filter(p => p.k < 2);
  for (let t = 0; t < 5000 && cand.length; t++) { const p = cand[Math.floor(rnd() * cand.length)]; if (far(p.x, p.y, p.k ? 520 : 760)) { p.loa = true; PV.loa.push(p); } }
  for (const m of PV.masts) if (far(m.x, m.y, 600)) { m.loa = true; PV.loa.push(m); }
  // red banners across the street
  for (const e of edges) { if (e.land && !e.town || pvHalf(e) < 30 || rnd() > (e.town ? 0.35 : 0.06)) continue; const A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y); if (L < 160 || PV.banners.some(b => dist(b.x, b.y, (A.x + B.x) / 2, (A.y + B.y) / 2) < 500)) continue; PV.banners.push({ x: lerp(A.x, B.x, 0.36), y: lerp(A.y, B.y, 0.36), a: Math.atan2(B.y - A.y, B.x - A.x), w: pvHalf(e) + 6, t: Math.floor(rnd() * 4) }); }

  // trà đá: a stall on the pavement, clear of everything else. dx,dy along the street, nx,ny toward the road
  const keep = [...GANG_HQ, ...SHOPS, ...CONTACTS, ...paintZones, ...BIZ];
  const stall = (x, y, dx, dy, reg, lim) => {
    // (clBox: n must be a right-hand turn of d, like the other venues)
    const V = { k: 'cafe', tra: true, K: CL_KINDS.tra, name: 'TRÀ ĐÁ VỈA HÈ', title: 'TRÀ ĐÁ', x, y, dx, dy, nx: dy, ny: -dx, len: 34, reg, peds: [], live: false, tables: [{ u: -5, w: -5.5, toastT: 1e9 }], grill: 11, gw: -7 };
    if (keep.some(o => dist(o.x, o.y, x, y) < 70) || CL.V.some(o => dist(o.x, o.y, x, y) < (o.tra ? lim : (o.len || 60) / 2 + 40))) return false;
    for (let u = -14; u <= 17; u += 4) for (const w of [-12, -8, -4, 0]) { const [px, py] = clPt(V, u, w); if (!pvFree(px, py, 2.5)) return false; }
    V.face = CL_FACE(V.nx, V.ny); CL.V.push(V); PV.tra++; return true;
  };
  const sides = L => [[L.x0, L.y0, 1, 0, L.x1 - L.x0], [L.x1, L.y0, 0, 1, L.y1 - L.y0], [L.x1, L.y1, -1, 0, L.x1 - L.x0], [L.x0, L.y1, 0, -1, L.y1 - L.y0]];
  const regs = landRegions.filter(r => r.loop && ['block', 'downtown', 'tower', 'park', 'pagoda', 'hospital', 'market'].includes(r.type) && r.loop.x0 > 40 && r.loop.x1 < EAST.x1 - 40 && r.loop.y0 > 40 && r.loop.y1 < SPAN - 40);
  for (let t = 0, m = 0; t < 1500 && m < 34 && regs.length; t++) { const r = regs[Math.floor(rnd() * regs.length)], S = sides(r.loop)[Math.floor(rnd() * 4)]; if (S[4] < 120) continue; const d = 40 + rnd() * (S[4] - 80); if (stall(S[0] + S[2] * d, S[1] + S[3] * d, S[2], S[3], r, 420)) m++; }
  const te = edges.filter(e => e.town && e.w >= 24);
  for (let t = 0, m = 0; t < 1200 && m < 12 && te.length; t++) {
    const e = te[Math.floor(rnd() * te.length)], A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y), s = rnd() < 0.5 ? 1 : -1, ux = (B.x - A.x) / L * s, uy = (B.y - A.y) / L * s, d = 0.15 + rnd() * 0.7, o = e.w + 4 + rnd() * 6;
    // n = (dy, -dx) points at the road, so the stall sits on the other side of it
    if (stall(lerp(A.x, B.x, d) - uy * o, lerp(A.y, B.y, d) + ux * o, ux, uy, regionAtPoint(A.x, A.y) || VILLAGE_REGIONS[0], 330)) m++;
  }
  for (const r of [...VILLAGE_REGIONS, ...SOUTH_REGIONS, ...NORTH_REGIONS]) tour: for (const S of sides(r.loop)) for (const f of [0.5, 0.25, 0.75]) { const d = S[4] * f; if (stall(S[0] + S[2] * d, S[1] + S[3] * d, S[2], S[3], r, 380)) break tour; }
})();

/* ---------- static meshes ---------- */
// one hanging wire: a thin ribbon seen from both sides
function pvWire(g, a, b, sag, n, w, col) {
  let p = a;
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, ox = nx * w * 0.6, oz = nz * w * 0.6;
  for (let k = 1; k <= n; k++) {
    const t = k / n, q = [a[0] + dx * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + dz * t];
    const P = [[p[0] - ox, p[1] + w, p[2] - oz], [q[0] - ox, q[1] + w, q[2] - oz], [q[0] + ox, q[1] - w, q[2] + oz], [p[0] + ox, p[1] - w, p[2] + oz]];
    g.quad(P[0], P[1], P[2], P[3], [nx, 0.6, nz], col); g.quad(P[0], P[1], P[2], P[3], [-nx, -0.6, -nz], col); p = q;
  }
}
// the yellow star on both faces of a flag: centre c, e1 along the cloth, e2 up, n its normal
const PV_STAR = Array.from({ length: 10 }, (_, k) => { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.382 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
function pvStar(g, c, e1, n, r, col) {
  for (const s of [-1, 1]) {
    const o = [c[0] + n[0] * 0.12 * s, c[1], c[2] + n[2] * 0.12 * s], P = q => [o[0] + e1[0] * q[0] * r, o[1] + e1[1] * q[0] * r + q[1] * r, o[2] + e1[2] * q[0] * r], N = [n[0] * s, 0, n[2] * s];
    for (let k = 1; k < 10; k += 2) g.tri(P(PV_STAR[k]), P(PV_STAR[(k + 1) % 10]), P(PV_STAR[(k + 2) % 10]), col, N);
    for (const [a, b] of [[1, 3], [3, 5], [5, 7], [7, 9], [9, 1]]) g.tri(o, P(PV_STAR[a]), P(PV_STAR[b]), col, N);
  }
}
const PV_RED = rgb01('#ee1c22'), PV_YEL = rgb01('#ffe11a');
function pvHorn(g, x, y, z, a, col, dark) {
  const c = Math.cos(a), s = Math.sin(a), R = [[0, 0.7], [2.2, 1], [4.4, 1.9], [5.6, 3.2]], P = (i, k) => { const t = k / 8 * TAU, r = R[i][1]; return [x + c * R[i][0] - s * Math.cos(t) * r, y + Math.sin(t) * r, z + s * R[i][0] + c * Math.cos(t) * r]; };
  for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8 * TAU, n = [-s * Math.cos(t), Math.sin(t), c * Math.cos(t)]; g.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), n, col); if (i === 2) g.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), [-n[0], -n[1], -n[2]], dark); }
  for (let k = 0; k < 8; k++) g.tri([x + c * 4.4, y, z + s * 4.4], P(2, k), P(2, k + 1), dark, [c, 0, s]);
}
// a board with text at any angle: centre, the direction of reading (ex, ez), width, height
function pvText(ch, text, color, kind, x, y, z, ex, ez, w, h) {
  const s = signSlot(text, color, kind), X = [ex * w / 2, ez * w / 2];
  ch.g.sign.quad([x - X[0], y - h / 2, z - X[1]], [x + X[0], y - h / 2, z + X[1]], [x + X[0], y + h / 2, z + X[1]], [x - X[0], y + h / 2, z - X[1]], [-ez, 0, ex], [1, 1, 1], [s.u0, s.v1, s.u1, s.v1, s.u1, s.v0, s.u0, s.v0]);
}
function buildPhoViet() {
  const rnd = mulberry32(5512), conc = mat(rgb01('#a8a498'), 7), steel = rgb01('#6d7278'), wire = rgb01('#1c1d20'), wire2 = rgb01('#2c2a2c'), box = rgb01('#8d958f'), paper = ['#f0ead8', '#f5e27a', '#dfe9f2'].map(rgb01), porc = rgb01('#7a4a34'), horn = rgb01('#d3d6d0'), hd = rgb01('#55585a');
  const seg = LOWEND ? 3 : 4, few = LOWEND ? 0.5 : 1;
  for (const p of PV.poles) {
    const ch = chunkAt(p.x, p.y), g = ch.g.thin, c = Math.cos(p.a), s = Math.sin(p.a), h = p.h, in_ = [s * -p.sd, c * p.sd];   // in_: away from the road (toward the houses)
    const P = (u, w) => [p.x + c * u + in_[0] * w, p.y + s * u + in_[1] * w];
    // the pole: concrete, thinner at the top
    const r0 = 1.55, r1 = 0.95, K = (k, r, y) => { const t = k * Math.PI / 2 + Math.PI / 4 + p.a; return [p.x + Math.cos(t) * r * 1.35, y, p.y + Math.sin(t) * r * 1.35]; };
    for (let k = 0; k < 4; k++) { const t = (k + 1) * Math.PI / 2 + p.a; g.quad(K(k, r0, 0), K(k + 1, r0, 0), K(k + 1, r1, h), K(k, r1, h), [Math.cos(t), 0, Math.sin(t)], conc); }
    g.quad(K(0, r1, h), K(1, r1, h), K(2, r1, h), K(3, r1, h), [0, 1, 0], conc);
    for (const y of p.k === 2 ? [h - 3] : [h - 3, h - 10]) { g.rbox(p.x, p.y, p.a, 1, 13, y, y + 0.9, steel); for (const w of [-5.6, -2.8, 2.8, 5.6]) { const q = P(0, w); g.rbox(q[0], q[1], p.a, 0.8, 0.8, y + 0.9, y + 2.4, porc); } }
    if (p.k === 2) continue;
    // a roll of spare cable, meter boxes, a transformer now and then
    if (rnd() < 0.55 * few) {
      const q = P(0, -1.9), rr0 = 3 + rnd() * 1.6, y = h - 17 - rnd() * 5;
      for (let m = 0; m < 2; m++) for (let k = 0; k < 10; k++) {
        const a0 = k / 10 * TAU, a1 = (k + 1) / 10 * TAU, R = (t, r) => [q[0] + c * Math.cos(t) * r, y + Math.sin(t) * r * 1.25 - m, q[1] + s * Math.cos(t) * r];
        for (const sg of [-1, 1]) g.quad(R(a0, rr0 - m * 0.7), R(a1, rr0 - m * 0.7), R(a1, rr0 + 0.6 - m * 0.7), R(a0, rr0 + 0.6 - m * 0.7), [-s * sg, 0, c * sg], wire);
      }
    }
    if (rnd() < 0.5) for (let k = 0; k < 3; k++) { const q = P(0, 2.2), y = 18 + k * 4.4; g.rbox(q[0], q[1], p.a, 3, 1.6, y, y + 3.8, box); }
    if (rnd() < 0.05) { const q = P(4.4, 0); g.rbox(q[0], q[1], p.a, 7, 6, h - 22, h - 12, box); for (const u of [2.4, 4.4, 6.4]) { const t = P(u, 0); g.cyl(t[0], t[1], h - 12, h - 9, 0.5, 6, porc); } }
    // paper stuck on it, on the pavement side and along the pavement
    if (rnd() < 0.75) for (const [nx, nz] of [[in_[0], in_[1]], [c, s], [-c, -s]]) {
      if (rnd() < 0.35) continue;
      const m = PV_TEM[Math.floor(rnd() * 8)], y = 8.5 + rnd() * 5, w = 2.7, o = 1.62, ex = nz, ez = -nx, x = p.x + nx * o, z = p.y + nz * o, hh = 1.05;   // ex: left to right for somebody reading it
      const pc = paper[Math.floor(rnd() * 3)], Q = (a, b, d) => [x + ex * a + nx * d, y + b, z + ez * a + nz * d];
      g.quad(Q(-w / 2, -hh, -0.05), Q(w / 2, -hh, -0.05), Q(w / 2, hh, -0.05), Q(-w / 2, hh, -0.05), [nx, 0, nz], pc);
      pvText(ch, m[0] + '|' + m[1], m[2], 'tem', x + nx * 0.04, y, z + nz * 0.04, ex, ez, w * 0.94, hh * 1.8);
    }
    // slack wires into the houses, and a grey switch box by the kerb
    if (p.k === 0) for (let k = 0; k < (LOWEND ? 1 : 3); k++) { const t = P(rnd() * 44 - 22, 20.2); if (heightAt(t[0] + in_[0] * 4, t[1] + in_[1] * 4) < 30) continue; pvWire(g, [p.x, h - 12 - k, p.y], [t[0], 25 + rnd() * 9, t[1]], 2 + rnd() * 2.5, 2, 0.11, wire2); }
    if (p.k === 0 && rnd() < 0.1) {
      const q = P(9, 1); g.rbox(q[0], q[1], p.a, 7, 3.4, 0, 9, box, steel); const m = PV_TEM[Math.floor(rnd() * 8)];
      pvText(ch, m[0] + '|' + m[1], m[2], 'tem', q[0] + in_[0] * 1.76, 5.4, q[1] + in_[1] * 1.76, in_[1], -in_[0], 6, 2.2);
    }
  }
  // the wires themselves: a tangle in town, three neat lines in the country
  for (const [p, q] of PV.spans) {
    const d = dist(p.x, p.y, q.x, q.y), g = chunkAt((p.x + q.x) / 2, (p.y + q.y) / 2).g.thin, town = p.k < 2 && q.k < 2, n = town ? Math.round((6 + rnd() * 5) * few) : 3;
    for (let k = 0; k < n; k++) {
      const w = town ? (rnd() - 0.5) * 11 : (k - 1) * 5.4, y = town ? (k < 4 ? -0.6 - (k % 2) * 7 : -9 - rnd() * 9) : -0.6, sag = town ? 1.5 + rnd() * rnd() * 11 : 7;
      const A = [p.x - Math.sin(p.a) * w * 0.9, p.h + y, p.y + Math.cos(p.a) * w * 0.9], B = [q.x - Math.sin(q.a) * w * 0.9, q.h + y, q.y + Math.cos(q.a) * w * 0.9];
      pvWire(g, A, B, sag * d / 90, d > 150 ? seg + 2 : seg, k < 4 ? 0.13 : 0.2, k % 3 ? wire : wire2);
    }
  }
  // flags on the houses: a slanting pole, the cloth hanging from it
  const pole = rgb01('#c9a45a');
  for (const f of PV.flags) {
    const ch = chunkAt(f.x, f.y), g = ch.g.thin, a = Math.atan2(f.ny, f.nx);
    plank(g, f.x, f.z, f.y, a, 0.62, 13.5, 0.4, 0.4, pole);
    const cp = Math.cos(0.62), sp = Math.sin(0.62), P = (d, dn, o) => [f.x + f.nx * cp * d - f.ny * o, f.z + sp * d - dn, f.y + f.ny * cp * d + f.nx * o], n = [-f.ny, 0, f.nx], H = 6.6, w = (rnd() - 0.5) * 1.2;
    for (const [d0, d1, o0, o1] of [[3.6, 8.4, 0, w], [8.4, 13.3, w, 0]]) for (const sg of [-1, 1]) g.quad(P(d0, 0, 0), P(d1, 0, 0), P(d1, H, o1), P(d0, H, o0), [n[0] * sg, 0, n[2] * sg], PV_RED);
    pvStar(g, P(8.4, H * 0.5, w * 0.5), [f.nx * cp, sp, f.ny * cp], n, 2, PV_YEL);
    if (f.tem) { const m = PV_TEM[f.tem[2]]; pvText(ch, m[0] + '|' + m[1], m[2], 'tem', f.tem[0] + f.nx * 1.25, 12, f.tem[1] + f.ny * 1.25, f.ny, -f.nx, 9, 3.4); }
  }
  for (const m of PV.masts) {
    const g = chunkAt(m.x, m.y).g.thin, c = Math.cos(m.a), s = Math.sin(m.a), W = m.h * 0.4, H = W / 1.5, y1 = m.h - 0.6, n = [-s, 0, c];
    g.cyl(m.x, m.y, 0, 1.6, 2.4, 8, conc, conc); g.cyl(m.x, m.y, 1.6, m.h, 0.45, 6, rgb01('#d9d6cc')); g.ico(m.x, m.h + 0.5, m.y, 0.8, PV_YEL);
    const P = (t, y) => { const o = Math.sin(t * 5.2) * W * 0.07 * t; return [m.x + c * t * W - s * o, y - t * t * 1.4, m.y + s * t * W + c * o]; };
    for (let k = 0; k < 6; k++) for (const sg of [-1, 1]) g.quad(P(k / 6, y1 - H), P((k + 1) / 6, y1 - H), P((k + 1) / 6, y1), P(k / 6, y1), [n[0] * sg, 0, n[2] * sg], PV_RED);
    const o = P(0.5, y1 - H / 2); pvStar(g, o, [c, 0, s], n, H * 0.3, PV_YEL);
  }
  for (const l of PV.loa) { const g = chunkAt(l.x, l.y).g.thin, y = l.h - (l.k === undefined ? 14 : 20), a0 = rnd() * TAU; for (let k = 0; k < 3; k++) { const a = a0 + k * 2.1; pvHorn(g, l.x + Math.cos(a) * 1.4, y - k * 0.8, l.y + Math.sin(a) * 1.4, a, horn, hd); } g.rbox(l.x, l.y, 0, 2, 2, y - 6, y - 3.4, box); }
  // red banners
  for (const b of PV.banners) {
    const ch = chunkAt(b.x, b.y), g = ch.g.solid, ex = -Math.sin(b.a), ez = Math.cos(b.a), W = 30, y = 45, H = 7;
    const P = (o, yy) => [b.x + ex * o, yy, b.y + ez * o];
    for (const s of [-1, 1]) { const a = P(s * (b.w + 0.5), 0); g.cyl(a[0], a[2], 0, 52, 0.7, 6, steel); pvWire(g, P(s * W, y + H / 2), [a[0], 50, a[2]], 0.4, 1, 0.12, wire); pvWire(g, P(s * W, y - H / 2), [a[0], 41, a[2]], 0.4, 1, 0.12, wire); }
    for (const s of [-1, 1]) { const n = [Math.cos(b.a) * s, 0, Math.sin(b.a) * s]; g.quad(P(-W, y - H / 2), P(W, y - H / 2), P(W, y + H / 2), P(-W, y + H / 2), n, PV_RED); pvText(ch, PV_BANNER[b.t], '#ffe11a', 'label', b.x + n[0] * 0.15, y, b.y + n[2] * 0.15, n[2], -n[0], W * 1.8, W * 1.8 * 96 / 512); }
  }
  for (const V of CL.V) if (V.tra) pvStall(V, rnd);
}
// a pavement tea stall: a small counter with jars and glasses, an umbrella, a low table, plastic stools
function pvStall(V, rnd) {
  const ch = chunkAt(V.x, V.y), g = ch.g.solid, a = Math.atan2(V.dy, V.dx), wood = rgb01('#8a5a34'), glass = rgb01('#cfe3e0'), tea = rgb01('#c98a2e'), white = rgb01('#efece2');
  const B = (u0, u1, w0, w1, y0, y1, c, top) => { const [x, z] = clPt(V, (u0 + u1) / 2, (w0 + w1) / 2); g.rbox(x, z, a, u1 - u0, w1 - w0, y0, y1, c, top); }, C = (u, w, y0, y1, r, n, c, t) => { const [x, z] = clPt(V, u, w); g.cyl(x, z, y0, y1, r, n, c, t || c); };
  const cols = ['#2f6fd6', '#d63a2f', '#2e8b57'].map(rgb01), sc = cols[Math.floor(rnd() * 3)], U = V.grill, W = V.gw;
  B(U - 4.5, U + 4.5, W - 2, W + 2, 0, 5.4, wood, rgb01('#b98a58'));
  for (let k = 0; k < 4; k++) { C(U - 3.4 + k * 1.7, W + 0.9, 5.4, 7.6, 0.75, 7, k % 2 ? rgb01('#d9b36a') : rgb01('#e8d9a8'), cols[1]); }   // jars of peanut candy and sunflower seeds
  for (let k = 0; k < 5; k++) C(U - 3 + k * 1.3, W - 0.9, 5.4, 6.7, 0.4, 6, glass, tea);
  B(U + 5.2, U + 8.2, W - 1.6, W + 1.6, 0, 4.2, cols[1], white);   // the ice box
  C(U + 1.5, W - 3.6, 0, 23, 0.32, 6, rgb01('#7c8288'));
  { const [x, z] = clPt(V, U - 1, W + 0.5); g.cone(x, z, 20.5, 24.5, 11.5, 10, sc); for (let k = 0; k < 10; k += 2) { const t = (k + 0.5) / 10 * TAU; g.tri([x, 24.6, z], [x + Math.cos(t - 0.3) * 11.6, 20.6, z + Math.sin(t - 0.3) * 11.6], [x + Math.cos(t + 0.3) * 11.6, 20.6, z + Math.sin(t + 0.3) * 11.6], white, [0, 1, 0]); } g.cone(x, z, 20.45, 20.5, 11.5, 10, sc); }
  for (const T of V.tables) {
    const tc = cols[Math.floor(rnd() * 3)];
    B(T.u - 2.8, T.u + 2.8, T.w - 2.2, T.w + 2.2, 2.9, 3.3, tc); for (const su of [-2.2, 2.2]) for (const sw of [-1.6, 1.6]) B(T.u + su - 0.25, T.u + su + 0.25, T.w + sw - 0.25, T.w + sw + 0.25, 0, 2.9, tc);
    for (let k = 0; k < 4; k++) C(T.u - 1.8 + k * 1.2, T.w + (rnd() - 0.5) * 2.6, 3.3, 4.6, 0.4, 6, glass, tea);
    for (const [su, sw] of [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]]) { const c = cols[rnd() < 0.55 ? 0 : 1], u = T.u + su, w = T.w + sw; B(u - 1.5, u + 1.5, w - 1.5, w + 1.5, 1.7, 2.1, c); for (const p of [-1.1, 1.1]) for (const q of [-1.1, 1.1]) B(u + p - 0.25, u + p + 0.25, w + q - 0.25, w + q + 0.25, 0, 1.7, c); }
  }
  { const m = CL_KINDS.tra.col, [x, z] = clPt(V, U, W + 2.1); pvText(ch, 'TRÀ ĐÁ', m, 'shop', x, 3, z, V.ny, -V.nx, 8, 2); }
}

/* ---------- the tea sellers and their guests ---------- */
function pvStaff(V) {
  const outA = Math.atan2(V.ny, V.nx), T = V.tables[0];
  clAdd(V, 'tra', V.grill + 1, V.gw - 4.6, outA, { sit: true, sy: CL_SIT_LOW });
  for (const [su, sw] of [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]]) if (Math.random() < 0.5) clAdd(V, 'drink', T.u + su, T.w + sw, clFaceTo(V, T.u + su, T.w + sw, T.u, T.w), { sit: true, T, sy: CL_SIT_LOW });
}
function pvJob(p, J, dt) {
  if (J.role !== 'tra') return false;
  if (J.t <= 0) { J.t = rr(5, 11); p.act = Math.random() < 0.5 ? 'talk' : null; p.actT = 2; if (clNearPlayer(p, 60) || Math.random() < 0.15) pedSay(p,pedWithLine(p,'pvTra','Ngồi đây cho mát, có cả trà đá đấy!')); }
  return true;
}
function pvTraMenu(V) {
  storyChoice('TRÀ ĐÁ VỈA HÈ', 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '% · ngồi hóng chuyện phố phường', ['Ngồi làm cốc trà đá (' + fmtMoney(CL_TEA) + ')', 'Gói kẹo lạc mang đi (' + fmtMoney(10000) + ', hồi 15% máu)', 'Thôi'], i => {
    if (i === 0) clSitDown(V); else if (i === 1 && clPay(10000)) { clHeal(0.15); CLP.meals++; }
  });
}

/* ---------- loa phường ---------- */
// 6 giờ sáng và 5 giờ chiều: tiếng chuông rồi từng câu, nghe rè như qua loa sắt; đứng gần loa thì có phụ đề
const PV_LOA_H = [[6, 7], [17, 17.6]];
function pvLoaChime(x, y) {
  const c = AU.ctx; if (!c || !AU.on) return;
  const out = spat(x, y), t0 = c.currentTime + 0.05, d = Math.min(1, dist(x, y, cam.x, cam.y) / 420);
  [659.3, 523.3, 587.3, 392].forEach((f, k) => { const o = c.createOscillator(), g = c.createGain(), t = t0 + k * 0.42; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * (1 - d) + 0.001, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.8); });
}
function pvLoaTick(dt) {
  const h = G.clock / 60, on = PV.on && !ZG.on && !G.over && G.state === 'play' && PV_LOA_H.some(([a, b]) => h >= a && h < b);
  if (!on) { PV.say = null; return; }
  if (!PV.say) PV.say = { t: 1, k: 0, L: null };
  const S = PV.say; if ((S.t -= dt) > 0) return;
  let best = null, bd = 420; for (const l of PV.loa) { const d = dist(l.x, l.y, cam.x, cam.y); if (d < bd) { bd = d; best = l; } }
  if (!best) { S.t = 1.5; return; }
  if (!S.L) { const L = PSAY.pvLoa, m = L.slice(1, -1); for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } S.L = [L[0], ...m.slice(0, 4), L[L.length - 1]]; pvLoaChime(best.x, best.y); S.t = 2.2; return; }
  if (S.k >= S.L.length) { S.t = 1e9; return; }
  const text = S.L[S.k++], len = voxPlay('T|' + text, best.x, best.y, { lop: 'loa', force: true, range: 560, gain: 1.5, horn: true });
  if (bd < 300) { toast('📢 Loa phường: ' + text, 5); PV.heard++; }
  PV.played++; S.t = Math.max(4.5, len + 1.4);
}
// the sound of a tin horn: the middle of the voice only, a bit of crackle, an echo off the houses
function pvHornFx(c, node, out) {
  const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), ws = c.createWaveShaper(), dl = c.createDelay(0.5), fb = c.createGain(), wet = c.createGain();
  hp.type = 'highpass'; hp.frequency.value = 620; lp.type = 'lowpass'; lp.frequency.value = 2900; dl.delayTime.value = 0.19; fb.gain.value = 0.28; wet.gain.value = 0.4;
  const cv_ = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv_[i] = Math.tanh(x * 3.2) * 0.8; } ws.curve = cv_;
  node.connect(hp); hp.connect(ws); ws.connect(lp); lp.connect(out); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(out);
}
function phoVietUpdate(dt) { pvLoaTick(dt); }
