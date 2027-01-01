'use strict';
/* =====================================================================
   THUYỀN (người dùng chọn: giai đoạn 4, đi thuyền quanh đảo). Ca nô và thuyền câu neo ở các bến tàu
   quanh đảo (và cầu tàu bãi biển): bước lại gần, F lên thuyền, lái như xe, F để lên bờ khi đã cập bến.
   Thuyền là một vehicle type 'boat' (v.boat): vehStep gọi boatStep, không qua collideStatic/elevVeh;
   chỗ nào là nước lấy từ WG.d (1h-island.js: khoảng cách tới bờ, dương = biển). Trên 9 hòn đảo nhỏ
   ngoài khơi (ISL_ISLETS) mỗi hòn có một rương kho báu. Vài thuyền câu tự chạy ngoài khơi.
   ===================================================================== */
const BOAT = { docks: [], npc: [], isl: [], got: [], t: 0, rides: 0, land: 0, full: false };
const BOAT_SEA = -7, BOAT_CLR = 14;   // the water's face; how far from the shore line a hull may come
VDEF.boat = { L: 54, W: 18, max: 430, acc: 170, brake: 190, turn: 1.75, grip: 2, mass: 1.4, hp: 9999, cruise: [100, 140], noflip: true };
Object.assign(MODEL_DEF, {
  cano: { L: 54, W: 18, max: 430, acc: 170, brake: 190, turn: 1.75, grip: 2, mass: 1.4, hp: 9999, cruise: [100, 140], noflip: true },
  thuyencau: { L: 70, W: 21, max: 210, acc: 80, brake: 90, turn: 1.15, grip: 1.6, mass: 2.6, hp: 9999, cruise: [60, 90], noflip: true },
});
const BOAT_NAME = { cano: 'Ca nô', thuyencau: 'Thuyền câu' };

/* ---------- where the water is ---------- */
// the distance to the shore line: + at sea, − on land (the 40-unit grid of 1h-island.js, blended)
function seaD(x, y) {
  if (x >= ISLE.x1) return tienCoastD(x, y);
  const fx = (x - WG.ox) / WG.s, fy = (y - WG.oy) / WG.s, i = clamp(Math.floor(fx), 0, WG.nx - 2), j = clamp(Math.floor(fy), 0, WG.ny - 2), u = clamp(fx - i, 0, 1), v = clamp(fy - j, 0, 1), k = i + j * WG.nx, d = WG.d;
  return lerp(lerp(d[k], d[k + 1], u), lerp(d[k + WG.nx], d[k + WG.nx + 1], u), v);
}
// how deep a disc of radius r sits in the shore, a rock, a pier or a bridge leg; the way out in nx, ny
const _bh = { pen: 0, nx: 0, ny: 0 };
function boatHit(x, y, r) {
  const o = _bh; o.pen = 0;
  const put = (pen, nx, ny) => { if (pen > o.pen) { o.pen = pen; o.nx = nx; o.ny = ny; } };
  const D = seaD(x, y);
  if (D < BOAT_CLR + r) { const gx = seaD(x + 30, y) - seaD(x - 30, y), gy = seaD(x, y + 30) - seaD(x, y - 30), l = Math.hypot(gx, gy) || 1; put(BOAT_CLR + r - D, gx / l, gy / l); }
  bsHit(x, y, r, put);   // stilt houses along the river (6zo3-bansac.js)
  if (inContent(x, y)) put(20, seaD(x + 60, y) > D ? 1 : -1, 0);
  for (const k of KARST) { const dx = x - k.x, dy = y - k.y, R = k.r * 1.04 + r; if (Math.abs(dx) < R && Math.abs(dy) < R) { const d = Math.hypot(dx, dy) || 1; if (d < R) put(R - d, dx / d, dy / d); } }
  for (const b of BOATS) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 34 + r) put(34 + r - d, dx / d, dy / d); }
  if (Math.abs(y - RING_BR.y) < 46 + r) for (const tx of BAY.towers) { const dx = x - tx; if (Math.abs(dx) < 26 + r) put(26 + r - Math.abs(dx), Math.sign(dx) || 1, 0); }
  // the bathing beach: boats stay outside the buoys, except along the pier's end
  const B = BEACH; if (y > B.y0 - r && y < B.y1 + r && x > -334 - r && Math.abs(y - B.pier.y) > 60) put(x + 334 + r, -1, 0);
  cnHit(x, y, r, put); aerHit(x, y, r, put);
  for (const K of BOAT.piers || []) {
    const t = clamp(((x - K.x0) * K.dx + (y - K.y0) * K.dy) / K.l, 0, K.l), dx = x - K.x0 - K.dx * t, dy = y - K.y0 - K.dy * t, d = Math.hypot(dx, dy) || 1;
    if (d < 9.5 + r) put(9.5 + r - d, dx / d, dy / d);
  }
  const m = 90; if (x < ISLE.x0 + m) put(ISLE.x0 + m - x, 1, 0); else if (x > WORLD.x1 - m) put(x - WORLD.x1 + m, -1, 0);
  if (y < ISLE.y0 + m) put(ISLE.y0 + m - y, 0, 1); else if (y > ISLE.y1 - m) put(y - ISLE.y1 + m, 0, -1);
  return o;
}
// a place to step ashore within R: a pier's planks, or dry open ground
function boatLand(x, y, R) {
  for (let r = 16; r <= R; r += r < 100 ? 9 : 60) for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r;
    if (elevTop(X, Y) > 4 && elevTop(X, Y) < 12) return { x: X, y: Y };
    if (seaD(X, Y) < -6 && !solidAt(X, Y) && !circAt(X, Y, 8)) return { x: X, y: Y };
  }
  return null;
}

/* ---------- sailing ---------- */
function boatStep(v, dt) {
  const d = v.d, ca = Math.cos(v.a), sa = Math.sin(v.a), on = v.driver && !v.dead;
  let vf = v.vx * ca + v.vy * sa, vl = -v.vx * sa + v.vy * ca;
  const thr = on ? v.throttle : 0, vmax = v.boost ? d.max * 1.25 : d.max;
  if (thr > 0) { if (vf < vmax) vf += d.acc * (v.boost ? 1.7 : 1) * thr * dt * (1 - 0.75 * clamp(vf / vmax, 0, 1)); }
  else if (thr < 0) vf += (vf > 0 ? d.brake : d.acc * 0.5 * (vf > -60 ? 1 : 0)) * thr * dt;
  vf *= Math.exp(-(thr > 0 ? 0.06 : v.hb ? 0.9 : 0.42) * dt);   // the water slows it
  vl *= Math.exp(-d.grip * dt);
  // the rudder bites with the flow past it; a little at a standstill from the propeller
  const k = Math.min(1, Math.abs(vf) / 90) * (1 - 0.35 * Math.min(1, Math.abs(vf) / d.max)) + (thr ? 0.22 : 0);
  v.w += ((on ? v.steer : 0) * d.turn * k * (vf < -4 ? -1 : 1) - v.w) * Math.min(1, 2.6 * dt);
  v.a = wrapAng(v.a + v.w * dt);
  v.vx = vf * ca - vl * sa; v.vy = vf * sa + vl * ca;
  v.x += v.vx * dt; v.y += v.vy * dt;
  for (const off of [d.L * 0.34, 0, -d.L * 0.34]) {
    const cx = v.x + Math.cos(v.a) * off, cy = v.y + Math.sin(v.a) * off, h = boatHit(cx, cy, d.W / 2);
    if (h.pen <= 0) continue;
    const nx = h.nx, ny = h.ny, vn = v.vx * nx + v.vy * ny;
    v.x += nx * Math.min(h.pen, 12); v.y += ny * Math.min(h.pen, 12);
    if (vn < 0) { v.vx -= 1.25 * vn * nx; v.vy -= 1.25 * vn * ny; if (off) v.w += clamp((Math.cos(v.a) * ny - Math.sin(v.a) * nx) * -vn * 0.006 * Math.sign(off), -0.8, 0.8); if (vn < -90 && v === P.car) { sfxThud(v.x, v.y); camShake(Math.min(8, -vn * 0.03)); } }
  }
  v.vf = v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a); v.speed = Math.hypot(v.vx, v.vy); v.slip = 0;
}
// riding the waves: height, the bow up with speed, leaning into the turn (once a frame)
function boatSway(v, dt) {
  const w = 0.5 + 1.3 * (WXV_WIND() || 0), t = G.t, r = v.speed / v.d.max;
  v.ez = BOAT_SEA + (Math.sin(t * 1.15 + v.x * 0.013 + v.y * 0.009) * 0.7 + Math.sin(t * 1.9 + v.y * 0.02) * 0.35) * w + r * 1.4;
  v._el = 0; v._tx = v._ty = 0;
  const k = 1 - Math.exp(-dt * 3);
  v._ep = (v._ep || 0) + ((Math.sin(t * 1.3 + v.x * 0.01) * 0.025 * w + (v.boat === 'cano' ? 0.13 : 0.03) * Math.min(1, r * 1.6) * (1 - 0.4 * r)) - (v._ep || 0)) * k;
  v._er = (v._er || 0) + ((Math.sin(t * 0.9 + v.y * 0.012) * 0.035 * w - v.w * 0.22 * Math.min(1, r * 2)) - (v._er || 0)) * k;
}
const WXV_WIND = () => (WX[WEATHER.kind] || WX.clear).wind;

/* ---------- on and off ---------- */
function boatLeave() {
  const v = P.car; if (!v) return;
  if (v.speed > 70) { toast('Giảm tốc rồi mới lên bờ được', 1.8); return; }
  if (!boatLand(v.x, v.y, 62)) { toast('Lái sát bến tàu hoặc bờ cát rồi mới lên bờ được', 2.4); sfxFail(); return; }
  exitCar(true); sfxDoor(); BOAT.land++;
}
// exitCar puts the player here: ashore if there is shore at hand, else (a forced exit) the nearest dry land
function boatOut(v) { const s = boatLand(v.x, v.y, 70) || boatLand(v.x, v.y, 6000) || START; P._ef = -9; return s; }
function boatMake(kind, x, y, a, o) {
  const v = makeVehicle('boat', x, y, a, Object.assign({ role: 'parked', model: kind, color: kind === 'cano' ? pick(['#d8302a', '#1f6fc0', '#f2f2ee', '#e8a21c']) : pick(['#2f7d8c', '#3f7a45', '#3a5fa0', '#a8432e']) }, o));
  v.boat = kind; v.ez = BOAT_SEA; return v;
}

/* ---------- the docks ---------- */
(() => {
  if (!ISLAND) return;
  // the beach's pier: the boats lie across its end
  { const p = BEACH.pier; BOAT.docks.push({ name: 'BẾN BÃI BIỂN', beach: true, x: p.x1 + 6, y: p.y, land: { x: 60, y: p.y }, berth: [{ x: p.x1 - 16, y: p.y + 16, a: Math.PI / 2, k: 'cano' }, { x: p.x1 - 18, y: p.y - 62, a: Math.PI / 2, k: 'thuyencau' }] }); }
  // the others: where a road comes near the open sea, the way from it to the shore clear, far from each other
  const cand = [], sea2 = (x, y) => seaD(x, y) > 0 && !inContent(x, y);
  // Keep existing harbour sites: the new shore must not displace a story dock.
  const near = nodes.filter(n => { if (n.tien) return false; const d = seaD(n.x, n.y); return d < -60 && d > -2400; });
  for (const n of near) for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU, dx = Math.cos(a), dy = Math.sin(a); let s = 0, ok = true;
    for (s = 30; s < 2400; s += 20) { const x = n.x + dx * s, y = n.y + dy * s; if (sea2(x, y)) break; if (solidAt(x, y) || groundZ(x, y) > (seaD(x, y) > -260 ? 6 : 120) || elevTop(x, y) > 2) { ok = false; break; } }
    if (!ok || s >= 2400) continue;
    const x = n.x + dx * s, y = n.y + dy * s;
    // water in front, not a creek, not under the bay bridge, no rocks
    if (seaD(x + dx * 200, y + dy * 200) < 150 || Math.abs(y - RING_BR.y) < 420 && x < 200 || KARST.some(q => dist(q.x, q.y, x + dx * 100, y + dy * 100) < q.r + 170)) continue;
    cand.push({ x, y, dx, dy, s });
  }
  cand.sort((p, q) => p.s - q.s || p.x - q.x);
  const NM = ['BẾN TÂY', 'BẾN BẮC', 'BẾN ĐÔNG', 'BẾN NAM', 'BẾN GIÓ', 'BẾN MŨI ĐÁ', 'BẾN CÁT', 'BẾN SAO']; let n = 0;
  for (const c of cand) {
    if (n >= 7) break; if (BOAT.docks.some(D => dist(D.x, D.y, c.x, c.y) < 2600)) continue;
    const { dx, dy } = c, x1 = c.x + dx * 78, y1 = c.y + dy * 78, H = 7;
    elevAdd([[c.x - dx * 92, c.y - dy * 92, 0], [c.x - dx * 50, c.y - dy * 50, H], [x1, y1, H]], 9, { under: true, clear: 0, cafe: true });
    BOAT.docks.push({ name: '', x: x1 - dx * 14, y: y1 - dy * 14, dx, dy, x0: c.x - dx * 92, y0: c.y - dy * 92, x1, y1, land: { x: c.x - dx * 110, y: c.y - dy * 110 },
      berth: [{ x: c.x + dx * 50 - dy * 21, y: c.y + dy * 50 + dx * 21, a: Math.atan2(dy, dx), k: 'cano' }, { x: c.x + dx * 46 + dy * 23, y: c.y + dy * 46 - dx * 23, a: Math.atan2(dy, dx), k: 'thuyencau' }] });
    n++;
  }
  clearTrees((x, y) => BOAT.docks.some(D => !D.beach && Math.abs((x - D.x0) * -D.dy + (y - D.y0) * D.dx) < 62 && (x - D.x0) * D.dx + (y - D.y0) * D.dy > -90 && dist(x, y, D.x0, D.y0) < 300));
  // named by the side of the island they are on
  const cx = (SPAN + ISLE.x0 + ISLE.x1) / 3, used = {}; let q = 4;
  for (const D of BOAT.docks) if (!D.name) { const ax = (D.x - cx) / (ISLE.x1 - ISLE.x0), ay = (D.y - 2500) / (ISLE.y1 - ISLE.y0), i = Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? 0 : 2) : (ay < 0 ? 1 : 3); D.name = used[i] ? NM[q++] : NM[i]; used[i] = true; }
  BOAT.piers = BOAT.docks.map(D => { const x0 = D.beach ? BEACH.pier.x0 : D.x0, y0 = D.beach ? BEACH.pier.y : D.y0, x1 = D.beach ? BEACH.pier.x1 : D.x1, y1 = D.beach ? BEACH.pier.y : D.y1, l = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, dx: (x1 - x0) / l, dy: (y1 - y0) / l, l }; });
  // the islets: the chest stands on the sand of the side away from the big island
  ISL_ISLETS.forEach(([ix, iy], k) => {
    for (let t = 0; t < 16; t++) { const a = Math.atan2(iy - 1500, ix - 2500) + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 0.39; let s = 0; for (; s < 1800 && seaD(ix + Math.cos(a) * s, iy + Math.sin(a) * s) < -46; s += 10); const x = ix + Math.cos(a) * s, y = iy + Math.sin(a) * s; if (s < 1800 && !solidAt(x, y) && groundZ(x, y) < 12) { BOAT.isl.push({ x, y, k }); return; } }
    BOAT.isl.push({ x: ix, y: iy, k });
  });
})();
function buildDocks() {
  const wood = rgb01('#8a6440'), dark = rgb01('#5a3f28'), rope = rgb01('#d8c59a'), G0 = (x, y) => chunkAt(x, y).g;
  for (const D of BOAT.docks) {
    if (D.beach) continue;
    const { dx, dy, x0, y0, x1, y1 } = D, L = Math.hypot(x1 - x0, y1 - y0), H = 7, h = s => H * clamp(s / 42, 0, 1), a = Math.atan2(dy, dx), at = (s, w) => [x0 + dx * s - dy * w, y0 + dy * s + dx * w];
    for (let s = 0; s < L - 1; s += 17) {
      const e = Math.min(L, s + 17), m = at((s + e) / 2, 0), g = G0(m[0], m[1]).solid, P4 = (s2, w, z) => { const p = at(s2, w); return [p[0], z, p[1]]; };
      g.quad(P4(s, -9, h(s)), P4(e, -9, h(e)), P4(e, 9, h(e)), P4(s, 9, h(s)), [0, 1, 0], wood);
      for (let q = s; q < e; q += 4.25) { const p = at(q, 0); g.rbox(p[0], p[1], a, 0.4, 18, h(q), h(q) + 0.14, dark); }
      for (const w of [-9, 9]) { const p = at(s, w), r = at((s + e) / 2, w); g.cyl(p[0], p[1], -30, h(s) + 6.5, 0.9, 6, dark); if (s > 30 && !(s > L - 80 && s < L - 12)) g.rbox(r[0], r[1], a, e - s, 0.4, (h(s) + h(e)) / 2 + 5.2, (h(s) + h(e)) / 2 + 5.7, rope); }
      { const p = at((s + e) / 2, 0); if (s > 40) g.rbox(p[0], p[1], a, e - s, 18, H - 1.6, H - 0.2, dark); }
    }
    for (const w of [-9, 9]) { const p = at(L, w), g = G0(p[0], p[1]); g.solid.cyl(p[0], p[1], -30, 25, 0.8, 6, dark); g.nglow.ico(p[0], 26, p[1], 1.7, rgb01('#ffd98a'), 1); lights.push({ x: p[0], y: p[1], r: 170, warm: true }); }
    // tyres on the piles, a hut with a red roof at the head of the pier, nets and fish crates
    for (const s of [L - 60, L - 30]) for (const w of [-10, 10]) { const p = at(s, w); G0(p[0], p[1]).solid.cyl(p[0], p[1], 1.5, 4.2, 1.6, 8, rgb01('#26262a')); }
    { const p = at(-34, 34), g = G0(p[0], p[1]).solid, z = Math.max(0, groundZ(p[0], p[1])); g.rbox(p[0], p[1], a, 30, 24, z - 4, z + 22, rgb01('#e9e2cf')); g.rbox(p[0], p[1], a, 36, 30, z + 22, z + 24.5, rgb01('#b5452f')); const q = at(-18.8, 34); g.rbox(q[0], q[1], a, 0.8, 9, z, z + 17, rgb01('#3a6f86')); D.hut = [p[0], p[1]]; }
    for (let k = 0; k < 3; k++) { const p = at(L - 22 + k * 5, 5.6); G0(p[0], p[1]).solid.rbox(p[0], p[1], a + k * 0.2, 4, 4, H, H + 2.6, rgb01(['#2f7fb0', '#d9843a', '#5b9a55'][k])); }
  }
}

/* ---------- models ---------- */
// a hull from cross sections: [x, half width at the rail, half width at the waterline, rail height, keel depth]
function boatHull(g, S, c, cin, deck) {
  for (let i = 0; i + 1 < S.length; i++) {
    const A = S[i], B = S[i + 1];
    for (const s of [-1, 1]) {
      const P0 = [A[0], A[3], A[1] * s], P1 = [B[0], B[3], B[1] * s], Q0 = [A[0], 0.6, A[2] * s], Q1 = [B[0], 0.6, B[2] * s], K0 = [A[0], A[4], 0], K1 = [B[0], B[4], 0];
      const n = [(A[1] - B[1]) / (B[0] - A[0]) * 0.8, -0.25, s], n2 = [0, -0.8, s * 0.6];
      g.quad(P0, P1, Q1, Q0, n, c); g.quad(Q0, Q1, K1, K0, n2, shade(c, 0.55));
      const I0 = [A[0], A[3], A[1] * s * 0.86], I1 = [B[0], B[3], B[1] * s * 0.86], J0 = [A[0], deck, A[1] * s * 0.82], J1 = [B[0], deck, B[1] * s * 0.82];
      g.quad(P0, P1, I1, I0, [0, 1, 0], [0.92, 0.92, 0.9]); g.quad(I0, I1, J1, J0, [0, 0.2, -s], cin);
    }
    g.quad([A[0], deck, -A[1] * 0.82], [B[0], deck, -B[1] * 0.82], [B[0], deck, B[1] * 0.82], [A[0], deck, A[1] * 0.82], [0, 1, 0], cin);
  }
  const T = S[0]; g.quad([T[0], T[3], -T[1]], [T[0], T[3], T[1]], [T[0], 0.6, T[2]], [T[0], 0.6, -T[2]], [-1, 0, 0], c);
}
function boatInit() {
  const W = [1, 1, 1], white = rgb01('#f4f4f0'), dark = rgb01('#23262b'), steel = rgb01('#b9c0c6'), seat = rgb01('#c9a26a'), wood = rgb01('#9a7146');
  // ca nô: a slim fast hull, a windscreen, two rows of seats, an outboard engine (colour: the hull)
  const h = new Geo(), t = new Geo();
  boatHull(h, [[-26, 8.4, 7.6, 5.4, -2.6], [-12, 9, 8.2, 5.4, -2.9], [6, 8.6, 7.2, 6, -2.8], [17, 5.8, 3.8, 7, -1.9], [24, 2.4, 1, 8, -0.4], [27.5, 0.2, 0.1, 8.6, 2]], W, [0.88, 0.88, 0.86], 2.2);
  t.quad([9, 5.6, -7.6], [17, 6.9, -4.9], [17, 6.9, 4.9], [9, 5.6, 7.6], [0, 1, 0], white);
  t.quad([17, 6.9, -4.9], [26.4, 8.3, -0.4], [26.4, 8.3, 0.4], [17, 6.9, 4.9], [0, 1, 0], white);
  for (const s of [-1, 1]) t.quad([8.6, 6, s * 7.4], [12.4, 6.3, s * 0.2], [9.6, 11.2, s * 0.2], [6.2, 10.6, s * 6.8], [0.7, 0.5, s * 0.4], rgb01('#4c6675'));
  for (const s of [-1, 1]) t.quad([8.6, 6, s * 7.4], [12.4, 6.3, s * 0.2], [9.6, 11.2, s * 0.2], [6.2, 10.6, s * 6.8], [-0.7, -0.5, s * -0.4], rgb01('#4c6675'));
  t.box(5.6, 2.2, -6.6, 8.4, 6.4, 6.6, dark); t.cyl(4.6, -3.2, 5.6, 7.4, 1.7, 10, dark);
  for (const [x, z] of [[-1.5, -3.6], [-1.5, 3.6], [-12.5, 0]]) { const w = z ? 2.9 : 6.6; t.box(x - 2.6, 2.2, z - w, x + 2.8, 4.4, z + w, seat); t.box(x - 3.6, 4.2, z - w, x - 2.4, 8.4, z + w, seat); }
  t.box(-29.5, 0.6, -2, -26.4, 9.6, 2, dark); t.box(-30.4, 6.6, -2.4, -25.6, 11.4, 2.4, rgb01('#33383f')); t.box(-29, -4.4, -0.5, -27.2, 1, 0.5, steel);
  for (const s of [-1, 1]) { t.box(12, 7, s * 6.4 - 0.2, 12.5, 9, s * 6.4 + 0.2, steel); t.box(20, 7.6, s * 3 - 0.2, 20.5, 10, s * 3 + 0.2, steel); }
  IM.btCanoH = glInst(h, 24); IM.btCanoT = glInst(t, 24);
  // thuyền câu: the round wooden boat of the coast, a small wheelhouse at the back, lamps, nets, eyes on the bow
  const f = new Geo(), u = new Geo();
  boatHull(f, [[-34, 6.4, 5, 8.4, -1.4], [-22, 9.8, 8.2, 6.6, -3], [0, 10.4, 9, 6, -3.4], [18, 8.4, 5.8, 7.4, -2.6], [29, 4, 2, 10, -0.6], [35.5, 0.3, 0.1, 13, 3]], W, wood, 2);
  u.box(-26, 2, -6.4, -11, 17, 6.4, white); u.box(-28, 17, -8, -8, 18.4, 8, rgb01('#b5452f')); u.box(-11.2, 9.4, -5, -10.8, 14.4, 5, rgb01('#2d3f4a')); for (const s of [-1, 1]) u.box(-23, 9.4, s * 6.5 - 0.15, -14, 14.4, s * 6.5 + 0.15, rgb01('#2d3f4a'));
  u.cyl(10, 0, 2, 34, 0.7, 6, dark); u.box(-10, 28, -0.25, 24, 28.7, 0.25, dark); for (const x of [-4, 4, 16, 22]) u.ico(x, 26.6, 0, 1.2, rgb01('#fff2c4'), 1);
  u.box(-2, 2, -6, 7, 4.6, 1, rgb01('#3c8f7a')); u.box(13, 2, -4, 18, 5, 0, rgb01('#2f7fb0')); u.box(13, 2, 0.6, 18, 4.4, 4.4, rgb01('#d9843a'));
  for (const s of [-1, 1]) { u.ico(28.6, 7.6, s * 3.5, 1.3, white, 1); u.ico(29.1, 7.6, s * 4, 0.7, dark, 1); }
  u.cyl(0.0001, 0, 28.7, 36, 0.12, 4, dark); u.box(-0.1, 32.4, 0, 0.1, 36, 5.6, rgb01('#da251d'));
  IM.btCauH = glInst(f, 24); IM.btCauT = glInst(u, 24);
  // the chest: closed, and open with gold in it
  const c = new Geo(), o = new Geo(), gold = rgb01('#ffcf3a'), W2 = rgb01('#7a4a26');
  for (const [g, op] of [[c, false], [o, true]]) {
    g.box(-5, 0, -3.4, 5, 4, 3.4, W2); for (const x of [-4.4, 0, 4.4]) g.box(x - 0.5, 0, -3.6, x + 0.5, 4.1, 3.6, gold);
    if (!op) { g.box(-5, 4, -3.4, 5, 5.6, 3.4, shade(W2, 1.15)); g.box(-4.4, 5.6, -2.4, 4.4, 6.6, 2.4, shade(W2, 1.2)); g.box(-0.9, 3, 3.4, 0.9, 5, 3.9, gold); }
    else { g.box(-4.4, 4, -2.8, 4.4, 4.3, 2.8, gold); g.box(-5, 4, -4.6, 5, 10, -3.4, W2); }
  }
  IM.btChest = glInst(c, 9); IM.btChestO = glInst(o, 9);
}

/* ---------- drawing ---------- */
function drawBoat3(v, look, npc) {
  const cano = v.boat === 'cano', lift = v.ez, night = R3.night, col = v._c3k === v.color ? v._c3 : (v._c3k = v.color, v._c3 = rgb01(v.color));
  if (!inView(v.x, v.y, 80)) return;
  instPush(cano ? IM.btCanoH : IM.btCauH, v.x, lift, v.y, v.a, v._ep || 0, v._er || 0, 1, col[0], col[1], col[2], 0);
  instPush(cano ? IM.btCanoT : IM.btCauT, v.x, lift, v.y, v.a, v._ep || 0, v._er || 0, 1, 1, 1, 1, npc || v.driver ? night * (cano ? 0 : 0.25) : 0);
  const ca = Math.cos(v.a), sa = Math.sin(v.a), sit = (sx, sz, l, pose, y, o) => person(l, v.x + ca * sx - sa * sz, v.y + sa * sx + ca * sz, v.a, pose, 0, false, Object.assign({ ez: 0, y: lift + y + Math.sin(v._ep || 0) * sx - Math.sin(v._er || 0) * sz, roll: v._er || 0 }, o));
  if (v.driver === 'player') { if (cano) sit(-1.2, -3.6, P.look, 'ride', -0.7, { fp: fpDraw() }); else sit(-6, 0, P.look, 'walk', 2, { fp: fpDraw() }); }
  else if (look) sit(-6, 0, look, 'walk', 2);
  // the wake: foam at the bow, a white trail behind, wider and fainter
  const sp = Math.abs(v.vf || 0), aq = QB.decA;
  if (sp > 25) {
    const k = Math.min(1, sp / 260), day = 1 - 0.75 * night, L = v.d.L, q = (al, lat, l, w, a) => qPush(aq, v.x + ca * al - sa * lat, BOAT_SEA + 0.9, v.y + sa * al + ca * lat, v.a + lat * 0.012, l, w, ...atCell(AT.soft), day, day, day, a * k);
    for (const s of [-1, 1]) q(L * 0.2, s * v.d.W * 0.55, L * 0.9, 9, 0.5);
    for (let i = 0; i < 5; i++) q(-L * 0.55 - i * (16 + sp * 0.07), Math.sin(G.t * 5 + i * 2) * 1.5, 34 + sp * 0.12, 13 + i * 8, 0.55 - i * 0.1);
  }
  if (night > 0.2 && !cano && (v.driver || npc)) qPush(QB.billA, v.x + ca * 10, lift + 26, v.y + sa * 10, 0, 40, 40, ...atCell(AT.soft), 1, 0.85, 0.5, 0.5 * night);
}
function drawBoats3() {
  honDraw(); thuDropDraw(); leoDraw(); cheDraw(); seDraw(); dbDraw(); cuuDraw(); ddDraw(); chaoDraw(); dpDraw(); ruDraw(); pcDraw(); drawStory5();   // the story's boats and crates (6zz3-story5.js)
  for (const b of BOAT.npc) drawBoat3(b, b.look, true);
  BOAT.isl.forEach((c, k) => { if (inView(c.x, c.y, 20)) instPush(BOAT.got.includes(k) ? IM.btChestO : IM.btChest, c.x, groundZ(c.x, c.y), c.y, c.k * 1.3, 0, 0, 1.25, 1, 1, 1, 0); });
}

/* ---------- every frame ---------- */
const FISHER = [{ shirt: '#6f8a5a', pants: '#3a3226', skin: '#b9875f', hair: '#1a1410', hat: true, fem: false }, { shirt: '#8a9aa8', pants: '#2c3440', skin: '#c68c5f', hair: '#1a1410', hat: true, fem: false }];
function boatTick(dt) {
  const v = P.car && P.car.boat ? P.car : null;
  for (const b of vehicles) if (b.boat) boatSway(b, dt);
  if (v) {
    BOAT.on = true; if (v !== BOAT.last) { BOAT.last = v; BOAT.rides++; toast((BOAT_NAME[v.boat] || 'Thuyền') + ' · W S ga, lùi · A D lái · cập bến hoặc bờ cát rồi F để lên bờ', 4.5); }
    if (v.speed > 60 && Math.random() < dt * v.speed * 0.12) { const s = Math.random() < 0.5 ? -1 : 1, ca = Math.cos(v.a), sa = Math.sin(v.a); addPart('smoke', v.x + ca * 14 - sa * 8 * s, v.y + sa * 14 + ca * 8 * s, v.vx * 0.5 - sa * 45 * s, v.vy * 0.5 + ca * 45 * s, rr(0.25, 0.5), rr(1.6, 3), { g: 245, grow: 7, z: BOAT_SEA + 2 }); }
  } else BOAT.last = null;
  // boats of the coast on their way: slow, turning away from land
  for (let k = BOAT.npc.length - 1; k >= 0; k--) {
    const b = BOAT.npc[k]; if (dist(b.x, b.y, cam.x, cam.y) > 1700) { BOAT.npc.splice(k, 1); continue; }
    const probe = a => { const h = boatHit(b.x + Math.cos(a) * 130, b.y + Math.sin(a) * 130, 40); return h.pen; };
    b.th -= dt; if (b.th <= 0) { b.th = 0.4; const f = probe(b.a); b.want = f > 0 ? (probe(b.a + 0.9) <= probe(b.a - 0.9) ? 0.45 : -0.45) : rr(-0.06, 0.06); }
    b.w += (b.want - b.w) * Math.min(1, dt); b.a = wrapAng(b.a + b.w * dt); b.vf += ((b.stop > G.t ? 0 : b.spd) - b.vf) * Math.min(1, 0.5 * dt); b.speed = b.vf;
    b.x += Math.cos(b.a) * b.vf * dt; b.y += Math.sin(b.a) * b.vf * dt; boatSway(b, dt);
    const h = boatHit(b.x, b.y, 14); if (h.pen > 0) { b.x += h.nx * h.pen; b.y += h.ny * h.pen; }
    if (v) { const dx = v.x - b.x, dy = v.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 44) { const nx = dx / d, ny = dy / d, vn = v.vx * nx + v.vy * ny; v.x += nx * (44 - d); v.y += ny * (44 - d); if (vn < 0) { v.vx -= 1.3 * vn * nx; v.vy -= 1.3 * vn * ny; if (vn < -60) { sfxThud(b.x, b.y); b.stop = G.t + 4; } } } }
  }
  if ((BOAT.t -= dt) > 0) return; BOAT.t = 0.5;
  for (const D of BOAT.docks) {
    const d = dist(D.x, D.y, cam.x, cam.y);
    for (const B of D.berth) {
      if (d < 1100 && !vehicles.some(q => q.boat && dist2(q.x, q.y, B.x, B.y) < 3600)) { const b = boatMake(B.k, B.x, B.y, B.a, { sleep: true }); b.keep = true; b.dock = D; }
    }
    if (d > 1500) for (let k = vehicles.length - 1; k >= 0; k--) { const q = vehicles[k]; if (q.dock === D && !q.driver && q !== P.lastCar && dist(q.x, q.y, D.x, D.y) < 200) removeVehicle(k); }
  }
  // boats out at sea near the view
  if (BOAT.npc.length < (LOWEND ? 2 : 4) && seaD(cam.x, cam.y) > -700) for (let k = 0; k < 6; k++) {
    const a = rr(0, TAU), r = rr(500, 1300), x = cam.x + Math.cos(a) * r, y = cam.y + Math.sin(a) * r;
    if (seaD(x, y) < 90 || boatHit(x, y, 60).pen > 0 || (r < 900 && inView(x, y, 40))) continue;
    BOAT.npc.push({ boat: 'thuyencau', d: MODEL_DEF.thuyencau, x, y, a: rr(0, TAU), w: 0, vf: 0, speed: 0, spd: rr(22, 48), th: 0, want: 0, stop: 0, color: pick(['#2f7d8c', '#3f7a45', '#3a5fa0', '#a8432e', '#6b4a2e']), look: pick(FISHER), ez: BOAT_SEA }); break;
  }
}

/* ---------- the chests, hints, map, save ---------- */
const boatChestNear = () => { if (P.car || !P.active) return null; for (const c of BOAT.isl) if (!BOAT.got.includes(c.k) && dist(P.x, P.y, c.x, c.y) < 26) return c; return null; };
function boatHint() {
  if (P.car) return P.car.boat && P.car.speed < 70 && boatLand(P.car.x, P.car.y, 62) ? (IN.touch ? 'CHẠM XE' : 'NHẤN F') + ' ĐỂ LÊN BỜ' : '';
  return boatChestNear() ? clKey() + 'MỞ RƯƠNG KHO BÁU' : '';
}
function boatAction() {
  const c = boatChestNear(); if (!c) return false;
  BOAT.got.push(c.k); const m = 120000 + c.k * 20000; G.money += m; floatText(P.x, P.y - 14, '+' + fmtMoney(m), '#7dff9a'); sfxStart();
  bigMsg('KHO BÁU ' + BOAT.got.length + '/' + BOAT.isl.length, 'Rương trên hòn đảo nhỏ · +' + fmtMoney(m), '', 3.5);
  if (BOAT.got.length === BOAT.isl.length && !BOAT.full) { BOAT.full = true; G.money += 2000000; toast('Đã tìm đủ 9 rương quanh đảo · thưởng thêm ' + fmtMoney(2000000), 5); }
  save(); return true;
}
function boatMap(c, pos, S0, u, mini, mapHit) {
  for (const D of BOAT.docks) {
    const [x, y] = pos(D.land.x, D.land.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue;
    const r = (mini ? 5.5 : 9) * u; c.fillStyle = 'rgba(16,74,104,0.92)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#bfe9ff'; c.lineWidth = 1.4 * u; c.stroke();
    c.font = 'bold ' + Math.round(r * 1.3) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('⚓', x, y + 0.5 * u);
    if (mapHit) mapHit(x, y, 12 * u, D.name + ' · ca nô, thuyền câu');
  }
  for (const k of BOAT.isl) {
    const [x, y] = pos(k.x, k.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue; const got = BOAT.got.includes(k.k), r = (mini ? 4 : 7) * u;
    c.fillStyle = got ? 'rgba(90,90,90,0.8)' : '#ffcf3a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.font = 'bold ' + Math.round(r * 1.4) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1a1410'; c.fillText(got ? '✓' : '?', x, y + 0.5 * u);
    if (mapHit) mapHit(x, y, 11 * u, got ? 'Đảo nhỏ · đã mở rương' : 'Đảo nhỏ · có rương kho báu, đi thuyền tới');
  }
}
const boatSaveData = () => ({ g: BOAT.got, f: BOAT.full });
function boatRestore(s) { BOAT.got = s && Array.isArray(s.g) ? [...new Set(s.g.filter(k => Number.isInteger(k) && k >= 0 && k < 9))] : []; BOAT.full = !!(s && s.f); BOAT.npc.length = 0; }
