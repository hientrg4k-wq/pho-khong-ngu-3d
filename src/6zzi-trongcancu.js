'use strict';
/* =====================================================================
   VÀO TRONG NHÀ CĂN CỨ BĂNG (người dùng yêu cầu). Tầng trệt của bốn tòa nhà CB.list (6zzf-cancu.js) rỗng, vào được:
   sảnh có ghế đại ca, quầy bar, phòng bài, kho súng, phòng đại ca có két và giường.
   Tọa độ trong nhà: u dọc mặt nhà, e từ cửa đi vào (ciPt). Tường trên CI_CUT và các tầng trên là một mesh riêng
   (C.hm.im), ẩn khi người chơi ở trong và nhìn từ trên xuống; góc nhìn thứ nhất thì vẽ đủ, có trần.
   Người trong nhà: một nhóm riêng (crew.inn) ngồi ở C.inP. Đường đi qua các cửa: ciRoute (cbRoute gọi).
   Người ngoài băng ở trong quá CI_WARN giây thì bị đánh; phá két, lấy đạn, ngồi ghế đại ca thì bị đánh ngay.
   ===================================================================== */
const CI = { once: {}, eatT: 0, robs: 0, plays: 0 }, CI_CUT = 20, CI_WARN = 9;
const CI_BET = [20000, 50000, 100000];
function ciPt(C, u, e) { return cbPt(C, u, C.B[2] + e); }

/* ---------- walls, furniture, places (called while the bases are laid out, 6zzf-cancu.js) ---------- */
// [u0, u1, e0, e1] of the walls between the rooms; the doorways are at e 26..46 and 76..96
function ciWalls(C) {
  const D = C.B[3] - C.B[2], L = [[-112, -12, 0, 2], [12, 112, 0, 2], [-112, 112, D - 2, D], [-112, -110, 2, D - 2], [110, 112, 2, D - 2]];
  for (const s of [-1, 1]) { const a = s < 0 ? -48 : 46, b = a + 2; L.push([a, b, 2, 26], [a, b, 46, 76], [a, b, 96, D - 2], s < 0 ? [-110, -48, 59, 61] : [48, 110, 59, 61]); }
  return L;
}
function ciSetup(C, sol) {
  const D = C.DD = C.B[3] - C.B[2], w = C.B[2], put = (u0, u1, a, b, sight) => sol(u0, u1, w + a, w + b, !!sight), spot = (u, e, tu, te, o) => { const [x, y] = ciPt(C, u, e); return { x, y, a: cbA(C, u, w + e, tu, w + te), ...o }; };
  C.bx = ciWalls(C).map(q => { put(...q, true); const a = ciPt(C, q[0], q[2]), b = ciPt(C, q[1], q[3]); return [a[0], Math.min(a[1], b[1]), b[0], Math.max(a[1], b[1])]; });
  // hall: columns, sofas with low tables, the great chair, the altar
  C.inCol = [[-22, 18], [22, 18], [-31, 74.5], [31, 74.5]]; for (const [u, e] of C.inCol) { const [x, y] = ciPt(C, u, e); addCirc(x, y, 2.8, 'post'); }
  for (const s of [-1, 1]) { put(s < 0 ? -45 : 37, s < 0 ? -37 : 45, 50, 72); put(s < 0 ? -31 : 27, s < 0 ? -27 : 31, 55, 67); }
  put(-6.5, 6.5, 105, 112); put(38, 45.6, 6, 13);
  // bar: the counter with its stools, the shelf; card room: two tables; gun room: racks and crates; the boss's room: desk, bed, safe
  put(-92, -88, 8, 46); put(-110, -105, 6, 50); C.cards = [[70, 18], [94, 42]]; for (const [u, e] of C.cards) { const [x, y] = ciPt(C, u, e); addCirc(x, y, 6, 'post'); }
  put(-108, -58, D - 8, D - 2); put(-110, -100, 66, 82); put(-84, -72, 74, 84);
  put(66, 88, 86, 92); put(88, 110, 98, 114); put(50, 60, D - 11, D - 2, true); put(74, 80, 95, 100);
  C.at = {}; for (const [k, u, e, r] of [['ghe', 0, 98, 13], ['tho', 35, 9.5, 10], ['bar', -81, 27, 14], ['bai', 70, 30, 12], ['bai2', 82, 42, 10], ['sung', -84, D - 14, 16], ['ket', 55, D - 17, 11], ['giuong', 84, 107, 9]]) { const [x, y] = ciPt(C, u, e); C.at[k] = { x, y, r }; }
  { const [x, y] = ciPt(C, 0, 103.6); C.throne = { x, y, a: C.s > 0 ? -Math.PI / 2 : Math.PI / 2 }; }
  // the people's places
  const Q = C.inP = [], sit = { sit: true, sofa: true };
  C.cards.forEach(([u, e], k) => { for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.6; if (k && q === 3) continue; Q.push(spot(u + Math.cos(a) * 10.5, e + Math.sin(a) * 10.5, u, e, { ...sit, act: ['talk', 'drink', 'smoke', 'cheers'][(q + k) % 4] })); } });
  for (const s of [-1, 1]) { Q.push(spot(s * 16, 94, s * 16, 0, { act: s > 0 ? 'cross' : 'back' })); Q.push(spot(s * 40, 56, 0, 56, { ...sit, act: s > 0 ? 'phone' : 'text' }), spot(s * 40, 66, 0, 66, { ...sit, act: s > 0 ? 'smoke' : 'talk' })); }
  Q.push(spot(-98, 26, -70, 26, { act: 'serve' }), spot(-83, 14, -100, 14, { act: 'drink' }), spot(-83, 38, -100, 38, { act: 'cheers' }), spot(-62, 90, -46, 86, { act: 'cross' }));
  for (const [u, e] of [[0, 58], [-76, 30], [80, 30], [-80, 92], [80, 90]]) { const [x, y] = ciPt(C, u, e); lights.push({ x, y, r: 72, warm: true }); }
  const a = cbPt(C, C.B[0], C.B[2]), b = cbPt(C, C.B[1], C.B[3]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), f = ciPt(C, 0, 0);
  C.hm = { k: 'base', K: { open: [[0, 24]] }, base: C, title: 'CĂN CỨ ' + C.st.name, x: f[0], y: f[1], nx: 0, ny: -C.s, b: { x0: a[0], x1: b[0], y0, y1 }, cx: C.cx, cy: (y0 + y1) / 2, peds: [], bs: [], cam: [92, 1.16], r: 230, i: 'cb' + C.i };
  HOMES.list.push(C.hm);
}

/* ---------- the way through the rooms ---------- */
// '' outside, H the hall, L1 the bar, L2 the gun room, R1 the card room, R2 the boss's room
function ciZone(C, x, y) {
  const u = x - C.cx, e = (y - C.y0) * C.s - C.B[2]; if (u < -112 || u > 112 || e < 0 || e > C.DD) return '';
  return Math.abs(u) < 47 ? 'H' : (u < 0 ? 'L' : 'R') + (e < 60 ? 1 : 2);
}
function ciRoute(C, m, tx, ty) {
  const a = ciZone(C, m.x, m.y), b = ciZone(C, tx, ty); if (a === b) return null;
  const u = m.x - C.cx, e = (m.y - C.y0) * C.s - C.B[2], go = (p, q) => { const [x, y] = ciPt(C, p, q); return { x, y }; };
  if (!a) return Math.abs(u) < 8 && e > -16 ? go(0, 9) : Math.abs(u) < 30 && e > -45 ? go(0, -13) : go(0, -44);
  const door = z => [z[0] === 'L' ? -1 : 1, z[1] === '1' ? 36 : 86];
  if (a !== 'H') { const [s, d] = door(a); return Math.abs(e - d) < 7 ? go(s * 40, d) : go(s * 54, d); }
  if (b) { const [s, d] = door(b); return Math.abs(e - d) < 7 && Math.abs(u) > 30 ? go(s * 55, d) : Math.abs(e - d) < 9 ? go(s * 38, d) : Math.abs(u) > 21 ? go(s * 15, e) : go(clamp(u, -15, 15), d); }
  return Math.abs(u) < 8 ? go(0, -14) : e > 24 ? go(0, Math.max(14, e - 20)) : go(0, 9);
}

// how far a shot or a look goes before it meets a wall of a house (they are thinner than the steps of wallDist)
function ciWallT(x, y, dx, dy, max) {
  for (const C of CB.list) {
    if (!C.bx || Math.abs(x - C.cx) > 130 + max || Math.abs(y - C.hm.cy) > 80 + max) continue;
    for (const b of C.bx) {
      let t0 = 0, t1 = max;
      if (Math.abs(dx) < 1e-6) { if (x < b[0] || x > b[2]) continue; } else { const p = (b[0] - x) / dx, q = (b[2] - x) / dx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
      if (Math.abs(dy) < 1e-6) { if (y < b[1] || y > b[3]) continue; } else { const p = (b[1] - y) / dy, q = (b[3] - y) / dy; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
      if (t0 <= t1) max = t0;
    }
  }
  return max;
}
// a gunman with a wall of the house between them and the enemy: goes after them through the doors (allyFight)
function ciChase(e, t) { for (const C of CB.list) if (Math.abs(e.x - C.cx) < 420 && Math.abs(e.y - C.hm.cy) < 420) return ciZone(C, e.x, e.y) !== ciZone(C, t.x, t.y); return false; }

/* ---------- meshes ---------- */
// what is above the cut goes into a mesh of its own: { solid, nglow }, built in world places and moved to the middle
function ciPen() { return { solid: new Geo(), glow: new Geo(), nglow: new Geo() }; }
function ciDone(C, U) {
  const H = C.hm; for (const [g, k] of [[U.solid, 'im'], [U.nglow, 'imN'], [U.glow, 'imG']]) {
    if (!g.ic) continue; for (let j = 0; j < g.vc; j++) { g.P[j * 3] -= H.cx; g.P[j * 3 + 2] -= H.cy; } g.min[0] -= H.cx; g.max[0] -= H.cx; g.min[2] -= H.cy; g.max[2] -= H.cy;
    H[k] = IM[{ im: 'home', imN: 'homeN', imG: 'homeG' }[k] + H.i] = glInst(g, 1);
  }
  if (!IM.ciDoor) { const g = new Geo(), wd = mat(rgb01('#6a3f22'), 10), gd = rgb01('#c9a54a'); g.box(0, 0.4, -0.6, 11.9, 27.8, 0.6, wd, wd, true); for (const y of [4, 15.5]) for (const z of [-0.9, 0.6]) g.box(1.8, y, z, 10.1, y + 9, z + 0.3, rgb01('#7f4d2b')); g.box(10, 12, -1.4, 10.8, 17, 1.4, gd, gd, true); IM.ciDoor = glInst(g, 8); }
}
// the inside; B(kind, u0, u1, w0, w1, y0, y1, colour, top, bottom), cy, ico, flat as in buildCanCu
function ciBuild(C, B, cy, ico, flat, sign) {
  const S = C.st, w = C.B[2], D = C.DD, tag = rgb01(C.H.def.tag), cloth = rgb01(C.H.def.shirt), w2 = rgb01(S.w2), trim = rgb01(S.trim), gold = rgb01('#c9a54a'), dark = rgb01('#1c1b1f'), steel = rgb01('#6f7478'), white = rgb01('#f1ede2'), wood = mat(rgb01('#7a5233'), 10), wood2 = mat(rgb01('#4f3220'), 10), red = rgb01('#a3202c'), warm = rgb01('#ffd79a'), inn = mat(rgb01(['#5a2a2a', '#d5dccb', '#ecd9ae', '#dfe4e9'][C.i]), 14);
  const E = (u0, u1, a, b, y0, y1, c, k, top) => B(k || 'solid', u0, u1, w + a, w + b, y0, y1, c, top), c0 = (u, e, y0, y1, r, c, n, k) => cy(k || 'solid', u, w + e, y0, y1, r, c, n), F = (u0, u1, a, b, y, c) => flat(u0, u1, w + a, w + b, y, c);
  const ceil = 36.4;
  // floors
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) F(-46 + i * 15.33, -46 + (i + 1) * 15.33, 2 + j * 16.5, 2 + (j + 1) * 16.5, 0.4, mat(shade(rgb01(['#4a4448', '#9aa79a', '#b98f5e', '#a9b1b8'][C.i]), (i + j) % 2 ? 0.85 : 1.1), 7));
  F(-110, -48, 2, 59, 0.4, wood2); F(48, 110, 2, 59, 0.4, mat(rgb01('#5b2730'), 2)); F(-110, -48, 61, D - 2, 0.4, mat(rgb01('#6d6a68'), 2)); F(48, 110, 61, D - 2, 0.4, wood);
  for (const s of [-1, 1]) for (const a of [26, 76]) F(s < 0 ? -48.2 : 45.8, s < 0 ? -45.8 : 48.2, a, a + 20, 0.45, wood);
  F(-12, 12, 0, 2, 0.5, trim); F(-10, 10, 2, 90, 0.5, red); for (const s of [-1, 1]) F(s * 10.5 - 0.5, s * 10.5 + 0.5, 2, 90, 0.52, gold);
  // outer walls: the front with barred windows and the doorway
  const wall = rgb01(S.wall), win = [62, 92], fr = (a, b, y0, y1) => { E(a, b, 0, 1, y0, y1, wall); E(a, b, 1, 2, y0, y1, inn); };
  for (const s of [-1, 1]) {
    const cut = [12, win[0] - 7.5, win[0] + 7.5, win[1] - 7.5, win[1] + 7.5, 112]; for (let k = 0; k < 6; k += 2) fr(Math.min(s * cut[k], s * cut[k + 1]), Math.max(s * cut[k], s * cut[k + 1]), 0, ceil);
    for (const u of win) { const a = s * u - 7.5, b = s * u + 7.5; fr(a, b, 0, 12); fr(a, b, 29, ceil); E(a - 1, b + 1, -0.8, 2.4, 11, 12.2, trim); E(a - 1, b + 1, -0.8, 2.4, 29, 30, trim); for (const q of [a - 1, b]) E(q, q + 1, -0.8, 2.4, 12, 29, trim); for (let k = 1; k < 6; k++) E(a + k * 2.5 - 0.25, a + k * 2.5 + 0.25, 0.4, 0.9, 12, 29, dark); }
    E(s < 0 ? -112 : 111, s < 0 ? -111 : 112, 0, D, 0, ceil, wall); E(s < 0 ? -111 : 110, s < 0 ? -110 : 111, 2, D - 2, 0, ceil, inn);
    E(s * 13 - 1, s * 13 + 1, -1.6, 2.6, 0, 30, trim);
  }
  fr(-12, 12, 28, ceil); E(-14, 14, -1.6, 2.6, 28, 30, trim); E(-112, 112, D - 1, D, 0, ceil, wall); E(-111, 111, D - 2, D - 1, 0, ceil, inn);
  // the walls between the rooms, a rail along them, the frames of the doorways
  for (const [u0, u1, a, b] of ciWalls(C).slice(5)) { E(u0, u1, a, b, 0, ceil, inn); E(u0 - 0.3, u1 + 0.3, a, b, 0.4, 2.4, wood2); }
  for (const s of [-1, 1]) for (const a of [26, 76]) { const u = s * 47; E(u - 1, u + 1, a, a + 20, 27, ceil, inn); for (const q of [a, a + 19]) E(u - 1.4, u + 1.4, q, q + 1, 0.4, 27, trim); E(u - 1.4, u + 1.4, a, a + 20, 26, 27.4, trim); }
  // hall: columns, the dais with the great chair, banner and name behind it, lamps
  for (const [u, e] of C.inCol) { E(u - 3.4, u + 3.4, e - 3.4, e + 3.4, 0.4, 3, trim); c0(u, e, 3, 34, 2.4, S.roof === 'chua' ? red : white, 14); E(u - 3.4, u + 3.4, e - 3.4, e + 3.4, 33.4, ceil, trim); }
  F(-28, 28, 90, D - 2, 0.7, mat(shade(w2, 0.9), 7)); for (const s of [-1, 1]) E(s * 28 - 0.5, s * 28 + 0.5, 90, D - 2, 0.3, 1, gold); E(-28, 28, 89.5, 90.3, 0.3, 1, gold);
  E(-6, 6, 104, 111, 0.6, 5, dark); E(-5.4, 5.4, 103.6, 110, 5, 6, red); E(-6, 6, 110, 112, 0.6, 25, dark); E(-4.6, 4.6, 109.6, 110, 8, 22, red); for (const s of [-1, 1]) { E(s * 6.4 - 0.9, s * 6.4 + 0.9, 103, 111, 0.6, 9.4, gold); ico('solid', s * 6.4, 10, w + 103.6, 1.4, gold); ico('solid', s * 5.4, 25.6, w + 111, 1.6, gold); } ico('solid', 0, 26.4, w + 111, 2.4, tag);
  for (const s of [-1, 1]) { E(s * 21 - 5, s * 21 + 5, D - 2.8, D - 2.2, 5, 33, cloth); E(s * 21 - 5, s * 21 + 5, D - 3, D - 2.4, 16, 20, tag); E(s * 21 - 6, s * 21 + 6, D - 3.4, D - 2, 33, 34, gold);
    c0(s * 25, 95, 0.6, 8, 2.2, gold, 12); c0(s * 25, 95, 8, 8.4, 2.9, rgb01('#ff9a3a'), 12, 'nglow'); }
  sign('BĂNG ' + S.name, C.H.def.tag, 0, w + D - 2.4, 28, 29.2);
  for (const s of [-1, 1]) {
    const f = s < 0 ? (a, b) => [-b, -a] : (a, b) => [a, b], X = (a, b, e0, e1, y0, y1, c) => E(...f(a, b), e0, e1, y0, y1, c), so = rgb01(C.i === 2 ? '#7a3b22' : '#3a1c22');
    X(37, 45, 50, 72, 0.4, 5, so); X(43, 45.4, 50, 72, 5, 11, so); X(37, 45, 49, 51, 0.4, 7.6, so); X(37, 45, 71, 73, 0.4, 7.6, so); X(27, 31, 55, 67, 3.6, 4.4, wood); X(28, 30, 56.4, 65.6, 0.4, 3.6, dark); c0(s * 29, 58, 4.4, 6.4, 0.6, rgb01('#d9a441'), 8, 'glow'); c0(s * 29, 63, 4.4, 5, 1.3, dark, 10);
    // pictures on the walls of the hall
    for (const e of [56, 66]) { X(45.4, 45.8, e - 4, e + 4, 14, 19.6, gold); X(45.2, 45.5, e - 3.4, e + 3.4, 14.6, 19, e > 60 ? tag : w2); } }
  // the altar by the door
  E(38, 45.6, 6, 13, 0.4, 7, red); E(44, 45.8, 5.4, 13.6, 7, 17, red); E(39, 45.6, 5.4, 6, 7, 16, gold); E(39, 45.6, 13, 13.6, 7, 16, gold); E(38.6, 45.8, 5, 14, 16, 17.4, gold); ico('solid', 43, 10, w + 9.5, 1.8, gold); ico('solid', 43, 12.4, w + 9.5, 1.1, rgb01('#e8b48a')); for (const e of [7.4, 11.6]) c0(40, e, 7, 9, 0.5, rgb01('#ff4030'), 8, 'nglow'); c0(40, 9.5, 7, 8.2, 0.9, gold, 10); for (const q of [-0.4, 0, 0.4]) E(40 + q - 0.06, 40 + q + 0.06, 9.4, 9.5, 8.2, 11, rgb01('#c0392b'));
  // the bar: the counter, stools, the shelf of bottles, a barrel, a screen
  E(-92, -88, 8, 46, 0.4, 10, wood2); E(-92.8, -86.8, 7.4, 46.6, 10, 11, mat(rgb01('#2e2a28'), 7)); E(-87.9, -87.6, 8, 46, 2, 2.6, tag, 'nglow'); for (const e of [14, 22, 30, 38]) { c0(-83, e, 0.4, 7, 0.5, steel, 8); c0(-83, e, 7, 7.8, 2.2, red, 12); } for (const [e, c] of [[12, '#d9a441'], [20, '#7bd88f'], [27, '#d9a441'], [40, '#c9302c']]) c0(-89.6, e, 11, 13.6, 0.55, rgb01(c), 8, 'glow');
  E(-110, -106, 6, 50, 0.4, 8, wood2); for (const y of [8, 13, 18]) E(-110, -106.4, 6, 50, y, y + 0.6, wood); for (let k = 0; k < 26; k++) c0(-108, 7.4 + (k % 13) * 3.3, k < 13 ? 8.6 : 13.6, (k < 13 ? 8.6 : 13.6) + 3.2, 0.7, rgb01(['#d9a441', '#5e8f3a', '#c9302c', '#d8e8f0', '#8a4a1f'][(k * 7) % 5]), 7);
  E(-70, -54, 57.8, 58.8, 8, 18, dark); E(-69.4, -54.6, 57.5, 57.8, 8.6, 17.4, [0.25, 0.45, 0.7], 'nglow'); c0(-54, 8, 0.4, 9, 4, wood, 14); for (const y of [2, 7]) c0(-54, 8, y, y + 0.7, 4.2, steel, 14);
  // the card room: round tables with green cloth, chairs, cards and stacks of money, a lamp over each
  C.cards.forEach(([u, e], k) => { c0(u, e, 0.4, 7, 1.2, dark, 10); c0(u, e, 7, 7.7, 6.6, wood2, 20); c0(u, e, 7.7, 7.9, 5.8, rgb01('#1f6b3c'), 20); for (let q = 0; q < 9; q++) { const a = q * 1.9, r = 1.4 + (q % 3) * 1.3, x = u + Math.cos(a) * r, z = e + Math.sin(a) * r; E(x - 0.5, x + 0.5, z - 0.7, z + 0.7, 7.9, q % 4 ? 8 : 8.7, q % 4 ? (q % 2 ? white : rgb01('#d04a4a')) : rgb01('#7fae7a')); }
    for (let q = 0; q < 4; q++) { if (k && q === 3) continue; const a = q * Math.PI / 2 + 0.6, x = u + Math.cos(a) * 10.5, z = e + Math.sin(a) * 10.5, bx = Math.cos(a) * 2.6, bz = Math.sin(a) * 2.6; c0(x, z, 0.4, 4.4, 1.6, dark, 8); c0(x, z, 4.4, 5, 2.5, red, 12); E(x + bx - 0.9, x + bx + 0.9, z + bz - 0.9, z + bz + 0.9, 5, 11, wood2); }
    c0(u, e, 30, ceil, 0.15, dark, 5); c0(u, e, 28.4, 30, 4, rgb01('#1f6b3c'), 14); c0(u, e, 27.9, 28.4, 3.4, warm, 14, 'glow'); });
  E(104, 109.6, 6, 14, 0.4, 16, rgb01('#c9302c')); E(103.6, 104, 7, 13, 7, 14.6, [0.9, 0.75, 0.3], 'nglow'); E(104, 109.6, 18, 26, 0.4, 16, rgb01('#2a6fb0')); E(103.6, 104, 19, 25, 7, 14.6, [0.4, 0.8, 0.9], 'nglow');   // slot machines
  // the gun room: racks on the back wall, crates, a bench
  E(-108, -58, D - 3, D - 2, 4, 24, rgb01('#8b7355')); for (let k = 0; k < 9; k++) { const u = -104 + k * 5.2; E(u + 0.2, u + 0.7, D - 3.8, D - 3.2, 14, 21.6, rgb01('#2b2e31')); E(u - 0.2, u + 1.1, D - 4.1, D - 3, 10.6, 15, rgb01('#3a3f43')); E(u + 1.1, u + 1.9, D - 3.9, D - 3.2, 9.6, 12, rgb01('#2b2e31')); E(u - 0.1, u + 1.4, D - 4, D - 3, 6, 10.6, wood); E(u, u + 0.9, D - 4.2, D - 3.1, 15, 17.4, wood); } E(-108, -58, D - 8, D - 3, 0.4, 5, wood2); for (let k = 0; k < 7; k++) E(-106 + k * 7, -101.6 + k * 7, D - 7.4, D - 4.4, 5, 6.6, k % 2 ? rgb01('#56663a') : rgb01('#8a6a3a'));
  for (const [u0, u1, a, b, h] of [[-110, -100, 66, 74, 7], [-110, -101, 74.6, 82, 6], [-109, -101.6, 67, 73, 13], [-84, -72, 74, 84, 7]]) { E(u0, u1, a, b, h > 9 ? 7 : 0.4, h, rgb01('#56663a')); E(u0 - 0.2, u1 + 0.2, a + 1.4, a + 2.2, h > 9 ? 7 : 0.4, h + 0.2, rgb01('#3f4c2a')); E(u0 - 0.2, u1 + 0.2, b - 2.2, b - 1.4, h > 9 ? 7 : 0.4, h + 0.2, rgb01('#3f4c2a')); }
  for (const [q, z] of [[-80, 77], [-76, 81]]) E(q - 1.6, q + 1.6, z - 0.6, z + 0.6, 7, 8.2, steel);
  // the boss's room: a desk, the chair, a wide bed, the safe, a rug, a wardrobe
  F(56, 84, 66, 84, 0.5, w2); E(66, 88, 86, 92, 8, 9, wood2); E(67, 72, 86.6, 91.4, 0.4, 8, wood2); E(82, 87, 86.6, 91.4, 0.4, 8, wood2); E(74, 80, 90, 91, 9, 14, dark); E(74.4, 79.6, 91, 91.2, 9.6, 13.6, [0.4, 0.6, 0.9], 'nglow'); c0(84, 89, 9, 13, 0.4, gold, 8); c0(84, 89, 13, 15, 1.8, warm, 12, 'nglow'); E(74, 80, 95, 100, 4, 5.4, dark); E(74, 80, 99.4, 100.6, 5.4, 15, dark); c0(77, 97.5, 0.4, 4, 0.8, steel, 8);
  E(88, 110, 98, 114, 0.4, 4.6, wood2); E(88.6, 109, 98.6, 113.4, 4.6, 7, white); E(88.6, 102, 98.4, 113.6, 5, 7.6, cloth); E(109, 110, 97, 115, 4, 15, wood2); for (const e of [101, 108]) E(103.6, 108, e - 2.4, e + 2.8, 7, 8.6, white);
  E(50, 60, D - 11, D - 2, 0.4, 14, steel); E(50.8, 59.2, D - 11.6, D - 11, 1.4, 13, rgb01('#565b60')); c0(55, D - 11.9, 6.6, 8.8, 1.3, gold, 12); E(57, 57.8, D - 12.2, D - 11.6, 6, 9.4, gold);
  E(98, 110, 62, 70, 0.4, 19.6, wood2); E(97.7, 98, 63, 65.8, 2, 18.6, wood); E(97.7, 98, 66.2, 69, 2, 18.6, wood);
  // lamps under the ceiling
  for (const [u, e] of [[0, 30], [0, 70], [-76, 28], [-78, 88], [80, 78]]) { E(u - 7, u + 7, e - 1, e + 1, 35.4, 36.2, white); E(u - 6.6, u + 6.6, e - 0.7, e + 0.7, 35, 35.4, warm, 'glow'); }
}
function drawCanCu3() {
  if (!IM.ciDoor) return;
  for (const C of CB.list) {
    const H = C.hm; if (!inView(H.cx, H.cy, 230)) continue;
    const [x, z] = ciPt(C, 0, 0), near = dist2(P.x, P.y, x, z) < 62 * 62 || GANG.crews.some(c => c.inn && c.hq === C.H && c.hate > 0); C.dk = lerp(C.dk || 0, near ? 1 : 0, 0.1);
    for (const s of [-1, 1]) { const shut = s < 0 ? 0 : Math.PI; instPush(IM.ciDoor, x + s * 12, 0, z + C.s, shut + wrapAng(C.s * Math.PI / 2 - shut) * 0.94 * C.dk, 0, 0, 1, 1, 1, 1, 0); }
    if (H.imG && (HOMES.inside !== H || CAM.mode === 3)) instPush(H.imG, H.cx, 0, H.cy, 0, 0, 0, 1, 1, 1, 1, 1);
    if (HOMES.inside === H && !P.car) { const k = ciNear(); for (const q in C.at) { const A = C.at[q]; if (q === 'bai2') continue; qPush(QB.decA, A.x, 0.9, A.y, 0, 16, 16, ...atCell(AT.ring), 1, 0.8, 0.3, q === k ? 0.7 : 0.22); } }
  }
}
// somebody of the group indoors is drawn (and named) only when one can see in
function ciSeen(e) {
  if (!e.crew || !e.crew.inn) return true; const C = e.crew.hq.cb; if (HOMES.inside === C.hm) return true;
  if (!ciZone(C, e.x, e.y)) return true; const [x, y] = ciPt(C, 0, 0); return dist2(cam.x, cam.y, x, y) < 200 * 200;
}

// eyes get used to the light of the lamps: brighter in there by day, seen in first person under the ceiling
function ciExpo(night) { const w = HOMES.inside && HOMES.inside.base && CAM.mode === 3 && !P.car ? 0.65 * (1 - night) + 0.55 : 0; CI.ex = (CI.ex || 0) + (w - (CI.ex || 0)) * 0.06; return CI.ex; }

/* ---------- the group indoors, strangers ---------- */
const ciCrew = C => GANG.crews.find(c => c.inn && c.hq === C.H && gangAlive(c.members).length) || null;
function ciAnger(C, why) { let n = 0; for (const c of GANG.crews) if (c.hq === C.H && c.hate <= 0 && !friendlyCrew(c)) { gangProvoke(c); n++; } if (n && why) toast(why, 2.6); return n; }
function ciTick(dt) {
  if (!CB.on) return;
  // shoulder to shoulder through the doors
  for (const e of gangers) { e.squeeze = false; for (const C of CB.list) if (Math.abs(e.x - C.cx) < 112) { const d = (e.y - C.y0) * C.s - C.B[2]; if (d > -30 && d < C.DD) e.squeeze = true; } }
  for (const C of CB.list) {
    const H = C.hm, d = dist(cam.x, cam.y, H.cx, H.cy), c = ciCrew(C), gone = tcFallen(C.i); if (C.insT > 0) C.insT -= dt;
    if (c) C.had = true; else if (C.had) { C.had = false; C.insT = d < 900 ? 150 : 0; }
    if (!c && d < 520 && HQ.guard && !gone && !(C.insT > 0) && HOMES.inside !== H) {
      const [x, y] = ciPt(C, 0, 60), k = spawnCrew(x, y, C.H.def, LOWEND ? 6 : 10); k.hq = C.H; k.inn = true; k.moveT = 1e9; k.x = x; k.y = y; cbSeat(k, C.inP); C.had = true;
    }
    if (HOMES.inside !== H) { C.outT = 0; continue; }
    if (!c || hqMember(C.H) || friendlyCrew(c) || c.hate > 0) { C.outT = 0; continue; }
    const t0 = C.outT || 0; C.outT = t0 + dt;
    if (t0 === 0) toast('⚠ Người lạ vào nhà băng ' + C.H.def.name + '! Nhìn nhanh rồi ra, không là ăn đòn', 3); else if (t0 < CI_WARN && C.outT >= CI_WARN) ciAnger(C);
  }
}

/* ---------- what one can do (G) ---------- */
function ciNear() {
  const H = HOMES.inside, C = H && H.base; if (!C || P.car || !P.active) return null;
  let b = null, bd = 1; for (const k in C.at) { const A = C.at[k], d = dist(P.x, P.y, A.x, A.y) / A.r; if (d < bd) { bd = d; b = k; } } return b;
}
function ciHint() {
  const k = ciNear(); if (!k) return null; const C = HOMES.inside.base, m = hqMember(C.H);
  const T = m ? { ghe: 'NGỒI THỬ GHẾ ĐẠI CA', tho: 'THẮP HƯƠNG', bar: 'LÀM CHAI BIA', bai: 'ĐÁNH BA CÂY', bai2: 'ĐÁNH BA CÂY', sung: 'KHO SÚNG: NẠP ĐẦY ĐẠN', ket: 'NHẬN PHẦN CHIA HÔM NAY', giuong: 'NGẢ LƯNG MỘT GIẤC' } : { ghe: 'NGỒI LÊN GHẾ ĐẠI CA', tho: 'THẮP HƯƠNG', sung: 'CUỖM ĐẠN TRONG KHO', ket: 'PHÁ KÉT' };
  return T[k] ? clKey() + T[k] : null;
}
function ciDay(k) { const d = 'd' + (G.day || 0); if (CI.once[k] === d) return false; CI.once[k] = d; return true; }
function ciAction() {
  const k = ciNear(); if (!k) return false; const C = HOMES.inside.base, m = hqMember(C.H), crew = ciCrew(C);
  if (k === 'tho') { CLP.act = 'pray'; CLP.actT = 3; toast('Thắp nén hương, xin tổ nghề phù hộ'); return true; }
  if (!m && !['ghe', 'sung', 'ket'].includes(k)) return false;
  if (k === 'ghe') {
    P.aiming = false; P.crouch = false; const T = C.throne; CLP.sit = { V: C.hm, home: true, th: m ? 'NGỒI GHẾ ĐẠI CA · OAI PHẾT' : 'ĐANG NGỒI GHẾ ĐẠI CA', T: null, x: T.x, y: T.y, a: T.a, sy: CL_SIT_SOFA }; P.x = T.x; P.y = T.y; P.vx = P.vy = 0; P.a = T.a;
    if (!m) ciAnger(C, 'Dám ngồi ghế đại ca? Cả nhà xông vào!');
  } else if (k === 'bar') { if (G.t < CI.eatT) toast('Vừa uống xong, lát nữa hẵng làm chai nữa'); else { CI.eatT = G.t + 60; clHeal(0.2); CLP.act = 'cheers'; CLP.actT = 2.5; toast('Dzô! Bia của băng, khỏi trả tiền'); } }
  else if (k === 'sung') { btGuns(); if (!m) ciAnger(C, 'Bị bắt quả tang lấy trộm đạn!'); }
  else if (k === 'giuong') { homeSleep(C.hm); save(); }
  else if (k === 'ket') {
    if (m) { if (!ciDay('luong')) { toast('Hôm nay nhận rồi, mai quay lại'); return true; } const n = 30000 + 25000 * Math.max(0, rank()); G.money += n; sfxCash(); toast('Phần chia hôm nay: +' + fmtMoney(n)); save(); return true; }
    if (!ciDay('ket' + C.i)) { toast('Két rỗng, mai mới có tiền lại'); return true; }
    const n = Math.round(rr(18, 34)) * 10000; G.money += n; CI.robs++; sfxCash(); floatText(P.x, P.y, '+' + fmtMoney(n), '#9be36b'); toast(crew ? 'Phá két được ' + fmtMoney(n) + '! Chạy ngay đi!' : 'Phá két được ' + fmtMoney(n), 3); ciAnger(C); save();
  } else ciCards();
  return true;
}
// ba cây: three cards each from one pack (ace to nine), the units of the sum count, ten is best
function ciDeal(rnd) {
  const D = []; for (let k = 0; k < 36; k++) D.push(k); const hand = () => { const h = []; for (let k = 0; k < 3; k++) h.push(D.splice(Math.floor(rnd() * D.length), 1)[0]); return { h, p: h.reduce((s, c) => s + c % 9 + 1, 0) % 10 || 10, t: h.map(c => (c % 9 ? c % 9 + 1 : 'A') + '♠♣♦♥'[c / 9 | 0]).join(' ') }; };
  return [hand(), hand()];
}
function ciCards(msg) {
  storyChoice('BA CÂY', (msg ? msg + ' · ' : 'Mỗi người 3 lá, cộng lại lấy số lẻ, 10 điểm là to nhất · ') + 'tiền của anh: ' + fmtMoney(G.money), CI_BET.map(b => 'Đặt ' + fmtMoney(b)).concat('Nghỉ chơi'), i => {
    if (i >= CI_BET.length) { if (CI.plays) save(); return; } const b = CI_BET[i]; if (G.money < b) { ciCards('Không đủ tiền đặt'); return; }
    const [a, o] = ciDeal(Math.random), s = Math.sign(a.p - o.p); G.money += s * b; CI.plays++; if (s > 0) sfxCash();
    ciCards('Anh ' + a.t + ' = ' + a.p + ', nhà cái ' + o.t + ' = ' + o.p + (s > 0 ? ' → ĂN ' + fmtMoney(b) : s < 0 ? ' → mất ' + fmtMoney(b) : ' → hòa'));
  });
}
function ciSaveData() { return CI.once; }
function ciRestore(s) { CI.once = {}; if (s && typeof s === 'object') for (const k of ['luong', 'ket0', 'ket1', 'ket2', 'ket3']) if (typeof s[k] === 'string') CI.once[k] = s[k].slice(0, 12); CI.eatT = 0; }
