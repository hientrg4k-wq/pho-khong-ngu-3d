'use strict';
/* =====================================================================
   LỄ HỘI VIỆT THEO LỊCH (người dùng yêu cầu: thế giới đặc sắc hơn)
   Sân đình cạnh phố đường tàu. Mỗi ngày trong game một hội khác nhau: hội làng (quan họ, đập niêu, đánh đu),
   chọi trâu, rước đèn Trung thu, đấu vật, đua thuyền rồng ngoài vịnh. Vào chơi được, thắng có thưởng.
   MGM (mini game) dùng chung cho các phần sau: MGM.on = { t, tick, hit, draw, quit }.
   ===================================================================== */

/* ---------- small games: one shared frame ---------- */
const MGM = { on: null }, MGV = { home: true, k: 'mg', K: { open: [[0, 24]] } };
// o: { x, y, a, seat (sitting height) | none = standing, tick(dt, c), hit(), draw(c, W, H), end() }
function mgStart(o) {
  if (MGM.on) mgEnd(); if (P.cover) coverLeave(); P.aiming = false; P.crouch = false; P.vx = P.vy = 0; o.t = 0; o.cam = CAM.mode; o.x0 = P.x; o.y0 = P.y; MGM.on = o;
  if (o.x === undefined) { o.x = P.x; o.y = P.y; o.a = P.a; } CLP.sit = { V: MGV, mg: true, inside: o.seat === undefined, x: o.x, y: o.y, a: o.a, sy: o.seat === undefined ? 0 : CL_SY(o.seat) }; return o;
}
function mgCtl(dt, c) { const o = MGM.on; if (!o || G.over || P.downT > 0) { mgEnd(); return; } o.t += dt; if (o.tick) o.tick(dt, c); if (MGM.on !== o) return; P.x = o.x; P.y = o.y; P.a = o.a; P.ez = o.ez || 0; if (CLP.sit) CLP.sit.a = o.a; P._ef = -9; }
function mgEnd() { const o = MGM.on; MGM.on = null; if (CLP.sit && CLP.sit.mg) CLP.sit = null; P.ez = 0; if (o) { if (o.keepZ) { P.ez = o.ez; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; } if (o.back) { P.x = o.x0; P.y = o.y0; cam.x = P.x; cam.y = P.y; P._ef = -9; } if (o.end) o.end(); } }
function mgHit() { const o = MGM.on; if (o && o.hit && o.t > 0.25) o.hit(); }
window.addEventListener('keydown', e => { if (!MGM.on || G.state !== 'play') return; const k = e.key.toLowerCase(); if (k === 'escape') mgEnd(); else if (k === ' ' || k === 'enter' || k === 'g') { if (!e.repeat) mgHit(); } else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
window.addEventListener('pointerdown', e => { if (!MGM.on || G.state !== 'play' || MGM.on.free) return; if (e.clientX < 80 && e.clientY < 150 && e.clientY > 70) mgEnd(); else mgHit(); e.preventDefault(); e.stopImmediatePropagation(); }, true);
function mgText(c, t, x, y, size, col, al) { c.font = '800 ' + size + 'px ' + SIGNFONT; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineWidth = size / 5; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.strokeText(t, x, y); c.fillStyle = col || '#fff'; c.fillText(t, x, y); }
function mgBar(c, x, y, w, h, k, col, bg) { c.fillStyle = bg || 'rgba(0,0,0,0.55)'; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = col; c.fillRect(x, y, w * clamp(k, 0, 1), h); }
function drawMg(c) {
  const o = MGM.on; if (!o || !o.draw) return; c.save(); o.draw(c, VW, VH); if (IN.touch && !o.free) { c.fillStyle = 'rgba(0,0,0,0.6)'; c.beginPath(); c.arc(40, 110, 22, 0, TAU); c.fill(); mgText(c, '✕', 40, 110, 20); } c.restore();
}

/* ---------- the calendar ---------- */
const LH_X = -1000, LH_Y = 5350, LH_R = 60, LH_POND = [-1232, 5452, 62], LH_SEA = { x0: -760, x1: -2440, y: 8135, d: 34 }, LH_PIER = [-560, 8060];
const LH_K = {
  hoilang: { name: 'HỘI LÀNG', ic: '🏮', h: [7, 23], tip: 'quan họ trên hồ, đập niêu, đánh đu' },
  choitrau: { name: 'HỘI CHỌI TRÂU', ic: '🐃', h: [7, 23], tip: 'đặt cược trâu đỏ hay trâu xanh' },
  trungthu: { name: 'ĐÊM TRUNG THU', ic: '🌕', h: [17.5, 24.5], tip: 'rước đèn ông sao, múa lân, thả đèn trời' },
  dauvat: { name: 'HỘI ĐẤU VẬT', ic: '🤼', h: [7, 23], tip: 'vật ba keo, thắng cả ba thành đô vật' },
  duathuyen: { name: 'HỘI ĐUA THUYỀN', ic: '🐉', h: [6, 21], tip: 'chèo thuyền rồng ngoài vịnh' },
};
const LH_ORDER = ['hoilang', 'choitrau', 'trungthu', 'dauvat', 'duathuyen'];
const LH = { day: 0, ck: null, on: null, k: null, force: null, fT: 0, ppl: [], win: {}, all: false, near: false, t: 0, B: null, pots: null, sky: [], lamp: false, run: null, told: null, song: 0, drum: 0 };
const lhOf = d => LH_ORDER[((d % 5) + 5) % 5];
const lhOpen = (k, c) => { const h = c / 60, [a, b] = LH_K[k].h; return h >= a && h < b || b > 24 && h < b - 24; };
const lhBusy = () => TC.on || DP.on || ZG.on || HORDE.on || BRAWL.on || !!G.mission || G.stars > 0 || G.over || CUT.on || !P.active;
const lhSpot = k => k === 'duathuyen' ? LH_PIER : [LH_X, LH_Y];
const lhIn = (x, y) => x > -1300 && x < -756 && y > 5096 && y < 5650;
function lhClear(x, y) { return x > -1186 && x < -814 && y > 5164 && y < 5626 || x > -1020 && x < -980 && y > 4888 && y < 5170 || dist2(x, y, LH_POND[0], LH_POND[1]) < 70 * 70; }

/* ---------- the yard ---------- */
function lhYard() {
  const C = KMC, X = LH_X;
  kFlat(X - 180, LH_Y - 180, X + 180, LH_Y + 172, 0.42, KC('#80604f', 3)); kFlat(X - 17, 4892, X + 17, LH_Y - 180, 0.4, C.pave);
  // a low wall, the four pillars of the gate
  const w = (x0, y0, x1, y1) => { kBox(x0, 0, y0, x1, 8, y1, C.och, 1); kBox(x0 - 0.8, 8, y0 - 0.8, x1 + 0.8, 9.2, y1 + 0.8, C.tile); };
  w(-1294, 5106, X - 58, 5110); w(X + 58, 5106, -762, 5110); w(-1296, 5106, -1292, 5400); w(-1296, 5510, -1292, 5642); w(-764, 5106, -760, 5300); w(-764, 5400, -760, 5642); w(-1296, 5640, -760, 5644);
  for (const s of [-1, 1]) for (const [d, h, r] of [[26, 50, 5], [52, 36, 4]]) { const x = X + s * d; kBox(x - r, 0, 5108 - r, x + r, h, 5108 + r, C.och, 1); kBox(x - r - 1, h - 9, 5107 - r, x + r + 1, h - 7, 5109 + r, C.granite); kBox(x - r - 1.4, h, 5106.6 - r, x + r + 1.4, h + 2, 5109.4 + r, C.granite); if (KM.draw) { const g = chunkAt(x, 5108).g.solid; kEll(g, x, h + 6, 5108, r * 0.8, 4.4, r * 0.8, C.red, 8, 6); g.box(x - r * 0.45, 8, 5107.7 - r, x + r * 0.45, h - 12, 5108 - r, C.red); } }
  kBox(X - 24, 38, 5105, X + 24, 47, 5111, C.red); kRoof(X - 34, 5096, X + 34, 5120, 48, 11, 5, C.tile); if (KM.draw) signBoard(chunkAt(X, 5104), 'ĐÌNH LÀNG THƯỢNG', '#ffe08a', 'label', X - 21, X + 21, 5104.6, 39.4, 45.8, 'N');
  // the communal house: a wide open hall under one great roof
  const x0 = X - 92, x1 = X + 92, y0 = 5542, y1 = 5612; kBox(x0 - 6, 0, y0 - 8, x1 + 6, 0.7, y1 + 4, C.granite); kBox(x0, 0.7, y1 - 3, x1, 33, y1, C.och, 1); for (const s of [x0, x1 - 3]) kBox(s, 0.7, y0 + 14, s + 3, 33, y1, C.och, 1);
  for (let k = 0; k < 7; k++) for (const y of [y0, y0 + 24, y0 + 48]) { const x = x0 + 6 + k * (x1 - x0 - 12) / 6; kCyl(x, y, 0.7, 34, y === y0 ? 1.7 : 2.1, 10, C.red, 1); kCyl(x, y, 0.7, 2.6, 2.8, 10, C.granite); }
  kBox(x0, 30, y0 - 1, x1, 34, y0 + 1, C.red); kBox(x0, 30, y0 + 23, x1, 34, y0 + 25, C.red); kBox(x0 + 2, 32.6, y0 + 2, x1 - 2, 33.6, y1 - 3, C.wood);
  kRoof(x0 - 18, y0 - 18, x1 + 18, y1 + 16, 33, 44, 15, C.tile); if (KM.draw) { hgMark(x0 - 18, y0 - 18, x1 + 18, y1 + 16, 76); signBoard(chunkAt(X, y0 - 2), 'HỘI LÀNG', '#ffe08a', 'label', X - 24, X + 24, y0 - 1.4, 25, 31, 'N'); }
  // the altar, the big drum and the bell, lanterns under the eaves
  kBox(X - 24, 0.7, y1 - 18, X + 24, 11, y1 - 6, C.red, 1); kBox(X - 18, 11, y1 - 14, X + 18, 15, y1 - 6, C.gold); kBox(X - 11, 15, y1 - 10, X + 11, 27, y1 - 7, C.gold); for (const s of [-1, 1]) { kCyl(X + s * 20, y1 - 12, 11, 17, 0.7, 6, C.gold); kGlow(X + s * 20 - 0.5, 17, y1 - 12.5, X + s * 20 + 0.5, 18.6, y1 - 11.5, [1, 0.7, 0.3]); }
  { const d = X - 66, y = y0 + 32; if (KM.draw) { const g = chunkAt(d, y).g.solid; kEll(g, d, 13, y, 9, 8, 8, C.red, 14, 8); for (const s of [-1, 1]) { g.box(d - 7, 0.7, y + s * 8 - 0.7, d - 5.6, 13, y + s * 8 + 0.7, C.wood); g.box(d + 5.6, 0.7, y + s * 8 - 0.7, d + 7, 13, y + s * 8 + 0.7, C.wood); } } else addCirc(d, y, 9, 'post'); const b = X + 66; kCyl(b, y, 10, 22, 5, 12, C.bronze, 1); kCyl(b, y, 22, 24, 3, 10, C.bronze); for (const s of [-1, 1]) kBox(b + s * 9 - 0.8, 0.7, y - 0.8, b + s * 9 + 0.8, 28, y + 0.8, C.wood); kBox(b - 11, 27, y - 1, b + 11, 29, y + 1, C.wood); }
  for (let k = 0; k < 6; k++) { const x = x0 + 21 + k * (x1 - x0 - 12) / 6; kGlow(x - 2, 22, y0 - 2, x + 2, 27, y0 + 2, [1, 0.42, 0.2]); }
  // the pond
  const [px, py, pr] = LH_POND; if (KM.draw) { const c = chunkAt(px, py).g.solid; c.cyl(px, py, 0, 1.3, pr + 5, 40, C.granite, C.granite); c.cyl(px, py, 0, 1.45, pr, 40, C.pond, C.pond); withRng(5521, () => { const r = mulberry32(5521); for (let k = 0; k < 26; k++) { const a = r() * TAU, d = pr * (0.62 + r() * 0.34), x = px + Math.cos(a) * d, y = py + Math.sin(a) * d; c.cyl(x, y, 1.4, 1.75, 2.4 + r() * 1.8, 9, KC('#3f7a3c', 4)); if (k % 3 === 0) { c.ico(x, 4, y, 1.3, KC('#e87aa8', 6), 1.1); c.cyl(x, y, 1.6, 3.4, 0.16, 4, KC('#3f7a3c', 4)); } } }); } else addCirc(px, py, pr + 4, 'water');
  // paper lamps on poles round the yard; the landing by the bay
  for (const [x, y] of LH_LP) { kCyl(x, y, 0, 26, 0.7, 6, C.wood, 1); kGlow(x - 1.8, 21, y - 1.8, x + 1.8, 25.4, y + 1.8, [1, 0.72, 0.36]); }
  const [bx, by] = LH_PIER; kBox(bx - 16, 0, by + 42, bx - 13, 30, by + 45, C.wood, 1); kBox(bx + 13, 0, by + 42, bx + 16, 30, by + 45, C.wood, 1); kBox(bx - 18, 23, by + 42.6, bx + 18, 31, by + 44.4, C.red); if (KM.draw) signBoard(chunkAt(bx, by + 41), 'BẾN THUYỀN RỒNG', '#ffe08a', 'label', bx - 16, bx + 16, by + 41.6, 24.2, 30, 'N');
}
const LH_LP = []; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) LH_LP.push([LH_X + s * 150, 5200 + k * 76]);
if (KM_ON) { KM.draw = false; lhYard(); for (const [x, y] of LH_LP) lights.push({ x, y, r: 95, warm: true }); lights.push({ x: LH_X, y: 5530, r: 150, warm: true }, { x: LH_X, y: LH_Y, r: 150, warm: true }, { x: LH_PIER[0], y: LH_PIER[1], r: 100, warm: true });
  withRng(5519, () => { addTree(-812, 5580, 46); addTree(-1190, 5590, 34); for (const [x, y] of [[-1240, 5160], [-1240, 5260], [-800, 5180], [-800, 5270], [-1150, 5140], [-850, 5140], [-1270, 5600]]) addTree(x, y, 20); }); LAND_LABELS.push({ x: LH_X, y: 5670, t: 'ĐÌNH LÀNG THƯỢNG' }); }

/* ---------- models ---------- */
function buildLeHoi() { KM.draw = true; lhYard(); KM.draw = false; lhMeshes(); }
function lhMeshes() {
  const r = rgb01, W = [1, 1, 1], red = r('#c8291c'), gold = r('#f0bd3a'), wood = r('#8a5a34'), bam = r('#c2a45a'), dk = r('#3a2a20'), mk = (k, n, f) => { const g = new Geo(); f(g); IM[k] = glInst(g, n); };
  mk('lhTent', 40, g => { for (const [x, z] of [[-13, -8], [13, -8], [-13, 8], [13, 8]]) g.cyl(x, z, 0, 21, 0.4, 5, bam); g.hip(-15, -10, 15, 10, 21, 6, 8, W); for (let k = 0; k < 10; k++) g.box(-15 + k * 3, 19.4, -10.1, -12.4 + k * 3, 21, -9.9, k % 2 ? W : gold, null, true); });
  mk('lhTable', 40, g => { g.box(-11, 6.6, -4, 11, 7.4, 3, wood, null, true); g.box(-11, 0, -4.1, 11, 6.6, -3.7, red); for (let k = 0; k < 9; k++) { const x = -9 + k * 2.3, c = [gold, r('#e2572b'), r('#6fae4a'), r('#f2e6cf')][k % 4]; g.ico(x, 8.3, -1.6 + (k % 2) * 1.8, 0.95, c, 0.8); g.cyl(x + 1, 1.2, 7.4, 8.2, 0.7, 6, r('#efe9dc')); } });
  mk('lhFlag', 60, g => { g.cyl(0, 0, 0, 44, 0.45, 5, bam); ['#2c61b8', '#f0c23c', '#2f8a4a', '#e8e4da', '#c8291c'].forEach((c, k) => { const h = 8.4 - k * 1.7; g.box(0.6 + k * 1.7 * 0.9, 33 - h, -0.12 - k * 0.05, 0.6 + 16.8 - k * 1.7 * 0.9, 33 + h, 0.12 + k * 0.05, r(c), null, true); }); for (let k = 0; k < 5; k++) g.tri([17.2, 25 + k * 3.4, 0], [17.2, 28.2 + k * 3.4, 0], [20.6, 26.6 + k * 3.4, 0], red, [0, 0, 1]); for (let k = 0; k < 5; k++) g.tri([17.2, 28.2 + k * 3.4, 0], [17.2, 25 + k * 3.4, 0], [20.6, 26.6 + k * 3.4, 0], red, [0, 0, -1]); });
  mk('lhStar', 90, g => { const P0 = k => { const a = Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 1.25 : 3; return [0, Math.sin(a) * q, Math.cos(a) * q]; }; for (let k = 0; k < 10; k++) for (const s of [-1, 1]) g.tri(P0(k), P0(k + 1), [s * 0.9, 0, 0], k % 2 ? W : [1, 0.86, 0.8], [s, 0, 0]); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, b = (k + 1) / 16 * TAU; sBeam(g, [0, Math.sin(a) * 3.2, Math.cos(a) * 3.2], [0, Math.sin(b) * 3.2, Math.cos(b) * 3.2], 0.22, gold); } });
  mk('lhStick', 90, g => { g.cyl(0, 0, -10, -1, 0.18, 4, bam); });
  mk('lhLamp', 160, g => { g.ico(0, 0, 0, 1.7, W, 0.9); g.cyl(0, 0, 1.4, 1.9, 0.7, 6, gold); g.cyl(0, 0, -3.4, -1.5, 0.16, 4, gold); });
  mk('lhSky', 120, g => { g.cyl(0, 0, -2.4, 2.6, 2.3, 8, W, W); g.cyl(0, 0, -2.8, -2.4, 1.6, 8, [1, 0.7, 0.3]); });
  mk('lhPost', 60, g => { for (let k = 0; k < 4; k++) g.cyl(0, 0, k * 2.4, k * 2.4 + 2.4, 0.7, 7, k % 2 ? W : red); });
  mk('lhRope', 120, g => { g.box(0, -0.24, -0.24, 21, 0.24, 0.24, gold); });
  mk('lhFrame', 6, g => { for (const x of [-34, 34]) g.cyl(x, 0, 0, 23, 0.7, 6, bam); g.box(-35, 22, -0.5, 35, 23, 0.5, bam, null, true); });
  mk('lhPot', 24, g => { g.box(-0.1, 1.8, -0.1, 0.1, 5.4, 0.1, bam); g.ico(0, 0, 0, 2.2, r('#a4502e'), 0.92); g.cyl(0, 0, 1.4, 2.3, 1.2, 8, r('#8a3f22'), dk); });
  mk('lhDu', 3, g => { for (const x of [-9, 9]) for (const z of [-1, 1]) sBeam(g, [x, 0, z * 17], [x, 62, z * 2], 1.5, bam); sBeam(g, [-12, 61, 0], [12, 61, 0], 1.7, bam); for (const x of [-9, 9]) sBeam(g, [x, 30, -9], [x, 30, 9], 0.9, bam); });
  mk('lhDuS', 3, g => { for (const z of [-2.6, 2.6]) sBeam(g, [0, 0, z], [0, -52, z], 0.7, bam); g.box(-2.6, -53, -3.4, 2.6, -52, 3.4, wood, null, true); });
  mk('lhRong', 10, g => {
    const S = [[-62, 1.6, 0.8, 9, 2.4], [-50, 5, 2.6, 6.4, 0.6], [-25, 7, 4.4, 5.2, 0], [15, 7, 4.4, 5.2, 0], [46, 5.4, 3, 6, 0.4], [60, 1.8, 0.9, 8.4, 2]]; boatHull(g, S, W, wood, 2.2);
    for (let k = 0; k < 9; k++) g.box(-42 + k * 10, 4.2, -6, -39.6 + k * 10, 4.7, 6, wood, null, true); for (const s of [-1, 1]) for (let k = 0; k < 11; k++) g.box(-46 + k * 8.4, 3.2, s * 7.02 - 0.05, -42 + k * 8.4, 4.6, s * 7.02 + 0.05, gold);
    const nk = [[56, 7], [63, 11], [66, 17], [70, 21]]; for (let k = 0; k < 3; k++) sBeam(g, [nk[k][0], nk[k][1], 0], [nk[k + 1][0], nk[k + 1][1], 0], 3.6 - k * 0.3, W); g.ico(72, 22, 0, 3.2, W, 0.9); g.box(73, 20.6, -1.8, 79, 22.6, 1.8, W); g.box(73, 18.4, -1.5, 78, 19.4, 1.5, red); for (const s of [-1, 1]) { g.ico(73.6, 24, s * 2, 0.9, [1, 1, 1], 1); g.ico(74.3, 24.1, s * 2.2, 0.45, dk, 1); sBeam(g, [70, 24, s * 1.6], [63, 29, s * 3.4], 0.7, gold); sBeam(g, [78, 22, s * 1.4], [84, 20, s * 5], 0.35, gold); } for (let k = 0; k < 5; k++) g.tri([57 + k * 2.4, 11 + k * 3, 0], [60 + k * 2.4, 14 + k * 3, 0], [55 + k * 2, 17 + k * 3, 0], gold, [0, 0, 1]), g.tri([60 + k * 2.4, 14 + k * 3, 0], [57 + k * 2.4, 11 + k * 3, 0], [55 + k * 2, 17 + k * 3, 0], gold, [0, 0, -1]);
    sBeam(g, [-60, 8, 0], [-70, 15, 0], 2, W); sBeam(g, [-70, 15, 0], [-68, 23, 0], 1.4, gold); g.cyl(49, 0, 4, 10, 2.6, 10, red, r('#f1e3c0'));
  });
  mk('lhOar', 200, g => { sBeam(g, [0, 0, 0], [0, -6.5, 7.6], 0.3, wood); g.box(-0.9, -9.4, 7.4, 0.9, -5.8, 8.2, gold); });
  mk('lhQh', 4, g => { boatHull(g, [[-24, 1, 0.5, 5, 1.6], [-14, 4.6, 2.6, 3.4, 0.4], [10, 4.6, 2.6, 3.4, 0.4], [24, 0.8, 0.4, 6, 2]], r('#7a4326'), wood, 1.4); for (const x of [-11, 5]) for (const z of [-3.4, 3.4]) g.cyl(x, z, 2, 22, 0.3, 4, wood); g.hip(-14, -5.4, 8, 5.4, 22, 5, 5, red); });
  mk('lhBuoy', 40, g => { g.cyl(0, 0, -1, 2.4, 1.7, 8, red, W); g.cyl(0, 0, 2, 12, 0.2, 4, wood); g.box(0.2, 8.4, -0.08, 5, 12, 0.08, gold, null, true); });
}

/* ---------- people of the day ---------- */
function lhStart(k) {
  LH.on = k; LH.ppl = []; LH.sky = []; LH.pots = null; LH.B = null; LH.run = null; LH.t = 0; const n = LOWEND ? 16 : 34, r = Math.random, add = (x, y, a, o) => LH.ppl.push(Object.assign({ look: makeLook(), x, y, a, ph: r() * 9 }, o)), dai = c => Object.assign(vnDress('aodai'), c ? { shirt: c } : {});
  if (k === 'duathuyen') { const [x, y] = LH_PIER; for (let i = 0; i < n; i++) { const u = i % 2 ? 1 : -1; let X, Y, q = 0; do { X = x + u * rr(28, 190); Y = y + rr(-40, 60); } while (++q < 40 && Math.abs(seaD(X, Y) + 22) > 14); add(X, Y, -Math.PI / 2 - Math.PI * 0.18 + rr(-0.4, 0.4), { act: pick(['wave', 'phone', null, 'talk', 'cheers']) }); } LH.R = null; lhBoats(); }
  else {
    const ring = k === 'choitrau' || k === 'dauvat', rn = ring ? n : n * 0.35 | 0; for (let i = 0; i < rn; i++) { const a = i / rn * TAU + rr(-0.08, 0.08); if (Math.abs(wrapAng(a + Math.PI / 2)) < 0.22) continue; const d = LH_R + rr(10, 24); add(LH_X + Math.cos(a) * d, LH_Y + Math.sin(a) * d, a + Math.PI, { act: pick(['wave', 'talk', 'phone', null, 'cheers']), ex: true }); }
    LH_ST.forEach((s, i) => { add(s[0] - Math.cos(s[2]) * 9, s[1] - Math.sin(s[2]) * 9, s[2], { act: 'serve', look: vnDress('baba') }); if (i % 2 || !LOWEND) add(s[0] + Math.cos(s[2]) * 14 + rr(-4, 4), s[1] + Math.sin(s[2]) * 14 + rr(-4, 4), s[2] + Math.PI, { act: pick(['eat', 'talk', 'text']) }); });
    if (k === 'hoilang') { for (let i = 0; i < (LOWEND ? 5 : 10); i++) { const a = -0.9 + i * 0.2; add(LH_POND[0] + Math.cos(a) * rr(74, 90), LH_POND[1] + Math.sin(a) * rr(74, 90), a + Math.PI, { act: pick(['phone', 'talk', null]) }); } LH.pots = []; lhPots(); }
    if (k === 'choitrau') lhBuff();
    if (k === 'trungthu') { LH.kids = []; for (let i = 0; i < (LOWEND ? 8 : 16); i++) LH.kids.push({ look: makeLook(), c: LH_STC[i % 5], k: 0.66 + (i % 3) * 0.05 }); LH.pr = 0; }
  }
}
const LH_STC = [[1, 0.25, 0.16], [1, 0.75, 0.15], [0.3, 0.85, 0.4], [0.95, 0.4, 0.75], [0.35, 0.65, 1]];
const LH_ST = []; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) LH_ST.push([LH_X + s * 122, 5205 + k * 64, s > 0 ? Math.PI : 0]);
function lhStop() { if (LH.on === null) return; LH.on = null; LH.ppl = []; LH.B = null; LH.run = null; LH.lamp = false; LH.R = null; LH.kids = null; }

/* ---------- each frame ---------- */
function lhTick(dt) {
  if (!KM_ON) return; LH.t += dt; const c = G.clock; if (LH.ck !== null && c < LH.ck - 600) { LH.day++; LH.force = null; } LH.ck = c;
  const k = LH.force || lhOf(LH.day), open = !!LH.force || lhOpen(k, c), s = lhSpot(k); LH.k = k; LH.near = dist2(P.x, P.y, s[0], s[1]) < (k === 'duathuyen' ? 2300 * 2300 : 900 * 900); if (LH.fT > 0 && (LH.fT -= dt) <= 0 && !MGM.on && !LH.run) LH.force = null;
  if (LH.on && LH.on !== k || !open && LH.on && !MGM.on && !LH.run) lhStop();
  if (open && !LH.on && LH.near && !ZG.on && !HORDE.on) lhStart(k);
  if (open && LH.told !== LH.day + k && LH.t > 25 && !lhBusy() && !CLP.sit) { LH.told = LH.day + k; toast('Hôm nay có ' + LH_K[k].name + ' ' + LH_K[k].ic + ' · xem ' + (k === 'duathuyen' ? 'bến thuyền rồng' : 'đình làng Thượng') + ' trên bản đồ', 5); }
  for (const q of LH.sky) { q.h += dt * (9 + q.s * 4); q.x += Math.sin(G.t * 0.3 + q.s * 9) * dt * 3 + dt * 4; } if (LH.sky.length) LH.sky = LH.sky.filter(q => q.h < 620);
  if (!LH.on || !LH.near) return; const V = vol(s[0], s[1]);
  // drums: quick for the fights and the race, slow otherwise
  if (V > 0.02 && !KARA.on && (LH.drum -= dt) <= 0) { const f = LH.B && LH.B.st === 1 || LH.R && LH.R.st === 1 || MGM.on && MGM.on.vat; LH.beat = (LH.beat | 0) + 1; const b = LH.beat % 8; LH.drum = f ? 0.2 : LH.on === 'hoilang' ? 1.4 : 0.42; const g = V * (b % 4 === 0 ? 0.5 : b % 2 ? 0.18 : 0.3); if (AU.ctx) { tone(b % 4 === 0 ? 92 : 128, 0.28, g, 'sine', 0, -46); nz(0.05, 700, g * 0.35, 'lowpass', 0.8); if (LH.on === 'trungthu' && b % 2) nz(0.06, 5200, g * 0.35, 'bandpass', 3); } }
  if (LH.on === 'hoilang') lhSong(dt);
  if (LH.on === 'choitrau') lhBuffTick(dt); if (LH.on === 'trungthu') lhProcession(dt); if (LH.on === 'duathuyen') lhRaceTick(dt);
}
// a singing pair on the pond: long notes with ornaments, on five tones
const LH_SONG = [[392, 1.1], [440, 0.5], [523, 1.4], [440, 0.4], [392, 0.5], [330, 1.6], [294, 0.5], [330, 0.5], [392, 1.2], [440, 0.4], [392, 0.4], [330, 0.6], [294, 1.8], [262, 0.5], [294, 0.6], [330, 1.1], [392, 0.5], [330, 0.4], [294, 0.6], [262, 2.1]];
function lhSong(dt) {
  if ((LH.song -= dt) > 0 || !AU.ctx || !AU.sfx) return; const v = vol(LH_POND[0], LH_POND[1]) * 0.12, n = LH_SONG[LH.sn = ((LH.sn | 0) + 1) % LH_SONG.length]; LH.song = n[1] * 0.92 + (LH.sn === 0 ? 1.6 : 0); if (v < 0.004) return;
  const c = AU.ctx, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.09); g.gain.linearRampToValueAtTime(v * 0.7, t + n[1] * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + n[1] + 0.08); l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(n[0] * 0.016, t + Math.min(0.5, n[1])); l.connect(lg);
  for (const [d, ty] of [[1, 'sawtooth'], [1.004, 'triangle']]) { const o = c.createOscillator(); o.type = ty; o.frequency.setValueAtTime(n[0] * d * 0.94, t); o.frequency.exponentialRampToValueAtTime(n[0] * d, t + 0.1); lg.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + n[1] + 0.12); } f.connect(g); g.connect(AU.sfx); l.start(t); l.stop(t + n[1] + 0.12);
}
function lhWin(k, n, xp, txt) { G.money += n; sfxCash(); floatText(P.x, P.y - 20, '+' + fmtMoney(n), '#ffd34d'); xpGain(xp, LH_K[k].name.toLowerCase()); LH.win[k] = (LH.win[k] || 0) + 1; bigMsg(txt, 'Thưởng ' + fmtMoney(n)); if (!LH.all && LH_ORDER.every(q => LH.win[q])) { LH.all = true; G.money += 500000; setTimeout(() => bigMsg('VUA HỘI LÀNG', 'Thắng cả năm lễ hội · thưởng thêm 500.000₫'), 3600); } save(); }

/* ---------- 1. the village fair: pots and the swing ---------- */
const LH_POT = [LH_X + 52, 5270], LH_DU = [LH_X - 62, 5330];
function lhPots() { LH.pots = []; for (let k = 0; k < 6; k++) LH.pots.push({ x: LH_POT[0] - 27 + k * 11, y: LH_POT[1], k: true, g: [30000, 50000, 0, 80000, 20000, 150000][(k * 5 + LH.day) % 6] }); }
function lhPotGame() {
  if (!clPay(10000)) return; if (!LH.pots || LH.pots.filter(p => p.k).length < 2) lhPots(); const a0 = Math.PI / 2 * 0 - Math.PI / 2 + rr(-0.5, 0.5), o = mgStart({ x: LH_POT[0] + rr(-16, 16), y: LH_POT[1] + 78, a: a0, left: 26, say: 'Đi thẳng tới dây niêu!', sT: 2 }); CAM.mode = 3; CAM.yaw = o.a; CAM.pitch = 0.05; toast('BỊT MẮT ĐẬP NIÊU · đi theo tiếng dân làng · tới gần niêu thì ' + (IN.touch ? 'chạm màn hình' : 'bấm G') + ' đập', 6);
  o.free = false; o.tick = (dt, c) => {
    o.left -= dt; const m = c.joy ? c.mag : Math.hypot(c.mx || 0, c.my || 0); let mx = c.mx || 0, my = c.my || 0; if (m > 0.15) { o.x = clamp(o.x + mx * 17 * dt, LH_POT[0] - 60, LH_POT[0] + 60); o.y = clamp(o.y + my * 17 * dt, LH_POT[1] + 4, LH_POT[1] + 92); o.a = Math.atan2(my, mx); P.phase = (P.phase || 0) + dt * 6; }
    const n = lhPotNear(o); if ((o.sT -= dt) <= 0 && n) { o.sT = 1.1; const dy = o.y - n.y, dx = n.x - o.x, rt = -Math.sin(CAM.yaw) * dx + Math.cos(CAM.yaw) * (n.y - o.y); o.say = dy > 26 ? (Math.abs(dx) < 8 ? 'Đi thẳng! Thẳng nữa!' : rt > 0 ? 'Sang phải một tí!' : 'Sang trái một tí!') : Math.abs(dx) > 4.5 ? (rt > 0 ? 'Phải, phải nữa!' : 'Trái, trái nữa!') : dy > 13 ? 'Tiến thêm bước nữa!' : 'ĐẬP ĐI! ĐẬP!'; if (AU.ctx) tone(320 + Math.random() * 160, 0.1, 0.05, 'triangle'); }
    if (o.left <= 0) { toast('Hết giờ, niêu vẫn còn nguyên!'); CAM.mode = o.cam; mgEnd(); }
  };
  o.hit = () => { CLP.act = 'chop'; CLP.actT = 0.5; const n = lhPotNear(o), ok = n && Math.abs(n.x - o.x) < 5.6 && o.y - n.y < 15; CAM.mode = o.cam; mgEnd(); if (!ok) { nz(0.18, 900, 0.2, 'bandpass', 1); toast('Đập trượt! Cả làng cười ồ · thử lại 10.000₫ một lượt', 3.5); return; }
    n.k = false; nz(0.25, 2600, 0.5, 'highpass', 0.7); for (let k = 0; k < 18; k++) addPart('debris', n.x, n.y, rr(-40, 40), rr(-40, 40), rr(0.5, 1.1), 1, { h: 17, vh: rr(-10, 40) }); if (n.g) lhWin('hoilang', n.g, 25, 'NIÊU VỠ RỒI!'); else { toast('Niêu toàn nước! Ướt hết cả người, dân làng vỗ tay ầm ầm', 4); LH.win.hoilang = LH.win.hoilang || 0; } };
  o.draw = (c, W, H) => { const g = c.createRadialGradient(W / 2, H * 0.62, H * 0.02, W / 2, H * 0.62, H * 0.75); g.addColorStop(0, 'rgba(20,4,4,0.93)'); g.addColorStop(1, 'rgba(10,2,2,0.985)'); c.fillStyle = g; c.fillRect(0, 0, W, H); mgText(c, o.say, W / 2, H * 0.42, 30, '#ffe08a'); mgText(c, 'BỊT MẮT ĐẬP NIÊU · ' + Math.ceil(o.left) + ' giây', W / 2, 60, 20); };
}
function lhPotNear(o) { let b = null, bd = 1e9; for (const p of LH.pots || []) if (p.k) { const d = Math.abs(p.x - o.x); if (d < bd) { bd = d; b = p; } } return b; }
function lhSwing() {
  if (!clPay(10000)) return; const o = mgStart({ x: LH_DU[0], y: LH_DU[1], a: 0, back: true, th: 0.16, w: 0, best: 0, left: 40, flash: 0 }); LH.du = o; toast('ĐÁNH ĐU · ' + (IN.touch ? 'chạm' : 'bấm G') + ' đúng lúc đu ở điểm thấp nhất để nhún · đu bay ngang ngọn là có giải', 6);
  o.tick = dt => { o.left -= dt; o.w += -Math.sin(o.th) * 5.2 * dt; o.w *= 1 - 0.03 * dt; o.th += o.w * dt; o.best = Math.max(o.best, Math.abs(o.th)); o.flash -= dt; o.x = LH_DU[0] + Math.sin(o.th) * 52; o.ez = 62 - Math.cos(o.th) * 52 - 0; o.y = LH_DU[1]; o.a = 0; if (o.best > 1.42) { const n = 120000; mgEnd(); lhWin('hoilang', n, 30, 'ĐU BAY NGANG NGỌN!'); } else if (o.left <= 0) { mgEnd(); toast('Đu cao nhất ' + Math.round(o.best * 57) + '° · cần 81° mới có giải', 4); } };
  o.hit = () => { const k = Math.abs(o.th) < 0.24 ? 1 : Math.abs(o.th) < 0.42 ? 0.3 : -0.5; o.w += Math.sign(o.w || 1) * 0.36 * k; o.good = k; o.flash = 0.4; if (AU.ctx) tone(k > 0 ? 520 : 170, 0.09, 0.1, 'triangle'); }; o.end = () => { LH.du = null; };
  o.draw = (c, W, H) => { mgText(c, 'ĐÁNH ĐU · ' + Math.ceil(o.left) + ' giây', W / 2, 60, 20); mgBar(c, W / 2 - 130, H - 120, 260, 12, o.best / 1.42, '#ffd34d'); mgText(c, 'Cao nhất ' + Math.round(o.best * 57) + '° / 81°', W / 2, H - 140, 16); const near = Math.abs(o.th) < 0.24; c.beginPath(); c.arc(W / 2, H - 74, 17, 0, TAU); c.fillStyle = near ? '#7bd88f' : 'rgba(255,255,255,0.25)'; c.fill(); if (o.flash > 0) mgText(c, o.good > 0.5 ? 'NHÚN ĐẸP!' : o.good > 0 ? 'Tạm được' : 'Lỡ nhịp!', W / 2, H * 0.3, 28, o.good > 0.5 ? '#7bd88f' : '#ff9a7a'); };
}

/* ---------- 2. the buffalo fight ---------- */
function lhBuff() { LH.B = { st: 0, t: 0, bet: null, a: [0, 1].map(k => ({ k: 'bo', id: k * 3 + 1, x: LH_X + (k ? 34 : -34), y: LH_Y, z: 0.5, a: k ? Math.PI : 0, s: 1.05, v: 0, ph: k, hp: 1, c: k ? [0.85, 1, 1.35] : [1.35, 0.92, 0.85], pw: rr(0.85, 1.15) })) }; }
function lhBet(side, n) { if (!clPay(n)) return; const B = LH.B; lhBuff(); LH.B.bet = { side, n }; LH.B.st = 1; LH.B.t = 0; toast('Vào sới! ' + (IN.touch ? 'Chạm ĐỘI' : 'Bấm G') + ' liên tục để hò reo cho ' + (side ? 'trâu XANH' : 'trâu ĐỎ'), 5); if (B) LH.B.a.forEach((q, i) => { q.pw = B.a[i].pw; }); }
function lhBuffTick(dt) {
  const B = LH.B; if (!B) return; B.t += dt; const [a, b] = B.a, go = (q, x, y, v) => { const d = Math.hypot(x - q.x, y - q.y) || 1; q.a += wrapAng(Math.atan2(y - q.y, x - q.x) - q.a) * Math.min(1, dt * 4); q.v = v; if (d > 1) { q.x += (x - q.x) / d * Math.min(d, v * dt); q.y += (y - q.y) / d * Math.min(d, v * dt); } q.ph += v * dt / 6; q.eat = 0; return d < 3; };
  if (B.st === 0) { B.a.forEach((q, k) => { const s = k ? 1 : -1; go(q, LH_X + s * (36 + Math.sin(LH.t * 0.3 + k) * 6), LH_Y + Math.sin(LH.t * 0.24 + k * 2) * 18, 7); if (Math.sin(LH.t * 0.24 + k * 2) > 0.8) { q.v = 0; q.eat = 0.6; } }); if (B.t > 26) { B.st = 1; B.t = 0; } return; }
  if (B.st === 1) {   // charge, lock horns, push, apart again
    const p = B.t % 6.4, cx = B.cx || 0, dx = 12.6 * 1.05 + 5; if (p < 1.7) { go(a, LH_X - 40, LH_Y + (B.oy || 0), 26); go(b, LH_X + 40, LH_Y + (B.oy || 0), 26); a.a = 0; b.a = Math.PI; B.cx = 0; } else if (p < 2.35) { const q = (p - 1.7) / 0.65; a.a = 0; b.a = Math.PI; a.v = b.v = 90; a.ph += dt * 13; b.ph += dt * 13; a.x = lerp(LH_X - 40, LH_X - dx, q * q); b.x = lerp(LH_X + 40, LH_X + dx, q * q); a.y = b.y = LH_Y + (B.oy || 0); B.bang = false; }
    else { if (!B.bang) { B.bang = true; const v = vol(LH_X, LH_Y); nz(0.16, 420, v * 0.9, 'lowpass', 0.8); tone(150, 0.12, v * 0.5, 'square', 0, -60); for (let k = 0; k < 10; k++) addPart('smoke', LH_X + rr(-6, 6), LH_Y + rr(-6, 6), rr(-14, 14), rr(-14, 14), rr(0.6, 1.2), rr(3, 6), { h: 2, c: [0.6, 0.5, 0.36] }); } const f = (a.pw * (0.6 + 0.4 * a.hp) - b.pw * (0.6 + 0.4 * b.hp)) * 9 + Math.sin(B.t * 2.7 + a.pw * 40) * 5; B.cx = clamp(cx + f * dt, -26, 26); a.v = b.v = 14; a.ph += dt * 3; b.ph -= dt * 3; const j = Math.sin(B.t * 17) * 0.4; a.x = LH_X + B.cx - dx + j; b.x = LH_X + B.cx + dx + j; a.look = b.look = -0.7; a.hd = Math.sin(B.t * 6) * 0.3; b.hd = -a.hd; a.hp -= dt * 0.042 * b.pw * (f < 0 ? 1.5 : 0.7); b.hp -= dt * 0.042 * a.pw * (f > 0 ? 1.5 : 0.7); if (B.t % 6.4 + dt >= 6.4) B.oy = rr(-14, 14); }
    if (a.hp <= 0 || b.hp <= 0) { B.st = 2; B.t = 0; B.w = a.hp > b.hp ? 0 : 1; B.a.forEach(q => { q.look = 0; q.hd = 0; }); for (const p of LH.ppl) if (p.ex) p.act = 'wave'; const e = B.bet; if (e) { if (e.side === B.w) lhWin('choitrau', e.n * 2, 30, 'TRÂU ' + (B.w ? 'XANH' : 'ĐỎ') + ' THẮNG!'); else toast('Trâu ' + (B.w ? 'XANH' : 'ĐỎ') + ' thắng · mất ' + fmtMoney(e.n) + ' tiền cược', 4); } B.loose = !!e && LH.near && Math.random() < 0.4; if (B.loose) setTimeout(() => LH.B === B && toast('TRÂU XỔNG CHUỒNG! Chạy ngay!', 3.5), 900); }
    return;
  }
  const L = B.a[1 - B.w], Wn = B.a[B.w]; Wn.v = 0; if (B.t < 1) { L.v = 30; go(L, L.x + (B.w ? -9 : 9), L.y + 4, 26); return; }
  if (B.loose && B.t < 13 && P.active && !P.car && dist2(P.x, P.y, LH_X, LH_Y) < 420 * 420) { go(L, P.x, P.y, 56); if (dist2(L.x, L.y, P.x, P.y) < 15 * 15 && !(B.hitT > B.t)) { B.hitT = B.t + 3; B.loose = false; if (MGM.on) mgEnd(); if (CLP.sit) clStand(); hurtPlayer(PLAYER_HP * 0.16, null); knockPlayer(Math.cos(L.a), Math.sin(L.a), 90); toast('Bị trâu húc!', 2); } }
  else { B.loose = false; if (go(L, LH_X, 5000, 60) || B.t > 20) lhBuff(); }
}
function lhCheer() { const B = LH.B; if (!B || !B.bet || B.st !== 1) return; const q = B.a[B.bet.side]; if (B.t - (B.chT || -9) < 0.22) return; B.chT = B.t; q.hp = Math.min(1, q.hp + 0.0035); CLP.act = 'wave'; CLP.actT = 0.6; if (AU.ctx) { tone(300 + Math.random() * 120, 0.14, 0.07, 'sawtooth', 0, 60); } }

/* ---------- 3. the night of the lanterns ---------- */
const lhLoop = s => { const L = 1160, q = ((s % L) + L) % L, x0 = LH_X - 96, x1 = LH_X + 96, y0 = 5196, y1 = 5196 + 388 - 60, w = 192, h = y1 - y0, p = q / L * 2 * (w + h); return p < w ? [x0 + p, y0, 0] : p < w + h ? [x1, y0 + p - w, Math.PI / 2] : p < 2 * w + h ? [x1 - (p - w - h), y1, Math.PI] : [x0, y1 - (p - 2 * w - h), -Math.PI / 2]; };
function lhProcession(dt) {
  LH.pr = (LH.pr || 0) + dt * 15; const h = lhLoop(LH.pr); if (Math.random() < dt * 0.35 && LH.sky.length < (LOWEND ? 20 : 60) && R3.night > 0.3) LH.sky.push({ x: LH_X + rr(-150, 150), y: LH_Y + rr(-150, 180), h: 12, s: Math.random() });
  const R = LH.run; if (R && R.k === 'ruoc') { const d = dist(P.x, P.y, h[0], h[1]); if (P.car || d > 420) { LH.run = null; LH.lamp = false; toast('Anh rời đoàn rước đèn rồi'); return; } if (d < 95) R.d += dt * 15; if (R.d > R.n) { LH.run = null; clHeal(1); lhWin('trungthu', 100000, 40, 'PHÁ CỖ TRÔNG TRĂNG!'); } }
}

/* ---------- 4. wrestling ---------- */
const LH_VAT = [['ANH CẢ LÀNG BÊN', 60000, 0.17, 1.5], ['ĐÔ VẬT LÒ GỐM', 120000, 0.23, 2], ['TRẠNG VẬT ĐẤT BẮC', 250000, 0.29, 2.5]];
function lhVat(lv) {
  const D = LH_VAT[lv], o = mgStart({ x: LH_X - 6, y: LH_Y, a: 0, back: false, vat: true, bal: 0.5, m: 0, md: 1, lv, g: 0.5, gw: 0.24 - lv * 0.05, foe: { shirt: ['#2c61b8', '#2f8a4a', '#1c1c20'][lv], pants: '#e9e4d6', skin: '#b9855c', hair: '#15110e', hat: false }, fl: 0 }); CAM.yaw = -Math.PI / 2; CAM.pitch = 0.22;
  toast('Vạch chạy vào ô xanh thì ' + (IN.touch ? 'chạm' : 'bấm G') + ' để dồn sức · đẩy thanh về phía đối thủ', 5);
  o.tick = dt => { o.m += o.md * dt * D[3] * 0.62; if (o.m > 1) { o.m = 1; o.md = -1; } if (o.m < 0) { o.m = 0; o.md = 1; } o.fl -= dt; o.bal -= D[2] * dt * 0.42 * (1 + Math.sin(o.t * 1.7) * 0.5); o.x = LH_X - 6 + (o.bal - 0.5) * 50; CLP.act = 'helm'; CLP.actT = 0.2;
    if (o.bal >= 1) { mgEnd(); P.x = LH_X; P.y = LH_Y + 26; LH.vat = Math.max(LH.vat || 0, lv + 1); lhWin('dauvat', D[1], 30 + lv * 15, lv === 2 ? 'TRẠNG VẬT LÀ ANH!' : 'VẬT NGỬA ' + D[0] + '!'); } else if (o.bal <= 0) { mgEnd(); P.y = LH_Y + 26; hurtPlayer(PLAYER_HP * 0.05, null); toast('Bị vật ngửa lấm lưng trắng bụng · thử lại xem', 4); } };
  o.hit = () => { const ok = Math.abs(o.m - o.g) < o.gw / 2; o.ok = ok; o.fl = 0.45; o.bal += ok ? 0.115 : -0.06; if (ok) { o.g = rr(0.2, 0.8); nz(0.1, 380, 0.3, 'lowpass', 0.8); } else if (AU.ctx) tone(150, 0.12, 0.1, 'square'); };
  o.draw = (c, W, H) => { const w = Math.min(420, W * 0.7), x = W / 2 - w / 2, y = H - 100; mgText(c, 'KEO ' + (lv + 1) + ' · ' + D[0], W / 2, 60, 22, '#ffe08a'); mgBar(c, x, 88, w, 12, o.bal, '#e23b2e', 'rgba(44,97,184,0.9)'); mgText(c, 'ANH', x - 4, 94, 14, '#ff9a7a', 'right'); mgText(c, 'ĐỐI THỦ', x + w + 4, 94, 14, '#9ac4ff', 'left'); mgBar(c, x, y, w, 22, 1, 'rgba(255,255,255,0.18)'); c.fillStyle = '#5ecb6b'; c.fillRect(x + (o.g - o.gw / 2) * w, y, o.gw * w, 22); c.fillStyle = '#fff'; c.fillRect(x + o.m * w - 3, y - 8, 6, 38); if (o.fl > 0) mgText(c, o.ok ? 'DỒN!' : 'TRƯỢT!', W / 2, H * 0.32, 34, o.ok ? '#7bd88f' : '#ff7a5c'); };
}

/* ---------- 5. dragon boats on the bay ---------- */
const LH_BC = [[0.85, 0.16, 0.12], [0.95, 0.72, 0.16], [0.16, 0.5, 0.3], [0.2, 0.36, 0.75]], LH_BN = ['Anh', 'Làng Vàng', 'Làng Xanh', 'Làng Lam'];
function lhBoats() { LH.R = { st: 0, t: 0, b: LH_BC.map((c, k) => ({ c, k, s: 0, v: 0, ph: k, sp: [0, 39, 42.5, 45.5][k], look: { shirt: ['#d9281c', '#e8b830', '#2f8a4a', '#2c61b8'][k], pants: '#f2eee2', skin: '#b9855c', hair: '#17120e', hat: false } })) }; }
const lhBoatXY = b => [lerp(LH_SEA.x0, LH_SEA.x1, b.s), LH_SEA.y + b.k * LH_SEA.d];
function lhRace() {
  if (!clPay(20000)) return; lhBoats(); const R = LH.R, me = R.b[0], L = LH_SEA.x0 - LH_SEA.x1, q = lhBoatXY(me), o = mgStart({ x: q[0], y: q[1], a: Math.PI, seat: 5, back: true, cd: 3.4, bt: 0, beat: 0.95, n: 0, combo: 0, fl: 0 }); R.st = 2; R.me = o; CAM.yaw = Math.PI; CAM.pitch = 0.25; me.v = 0;
  toast('ĐUA THUYỀN RỒNG · vòng tròn khép lại vừa khít thì ' + (IN.touch ? 'chạm' : 'bấm G') + ' để cả thuyền cùng chèo', 6);
  o.tick = dt => {
    if (o.cd > 0) { const c0 = Math.ceil(o.cd); o.cd -= dt; if (Math.ceil(o.cd) !== c0 && AU.ctx) tone(o.cd > 0 ? 440 : 880, 0.2, 0.2, 'square'); if (o.cd <= 0) R.st = 1; }
    else { o.bt += dt; if (o.bt > o.beat * 1.22) { o.bt -= o.beat; o.combo = 0; o.fl = 0.35; o.ok = 0; } }
    o.fl -= dt; const p = lhBoatXY(me); o.x = p[0] + 6; o.y = p[1]; o.ez = -4.6 + Math.sin(G.t * 1.6) * 0.5; o.a = Math.PI; me.v = Math.max(0, me.v - me.v * dt * 0.34);
    if (me.s >= 1) { const r = 1 + R.b.filter(b => b.k && b.s >= 1).length; mgEnd(); R.st = 0; R.t = 0; if (r === 1) lhWin('duathuyen', 300000, 60, 'VỀ NHẤT!'); else if (r === 2) { G.money += 100000; sfxCash(); xpGain(25, 'đua thuyền'); bigMsg('VỀ NHÌ', 'Thưởng 100.000₫'); } else toast('Về thứ ' + r + ' · tập chèo thêm rồi quay lại nhé', 4); }
  };
  o.hit = () => { if (o.cd > 0) return; const e = Math.abs(o.bt - o.beat), k = e < 0.09 ? 1 : e < 0.19 ? 0.6 : -0.4; o.ok = k; o.fl = 0.35; if (k > 0) { o.combo++; o.n++; o.bt = o.bt - o.beat; me.v = Math.min(66, me.v + 15 * k + Math.min(o.combo, 10) * 0.35); nz(0.22, 900, 0.22, 'bandpass', 0.8); tone(96, 0.16, 0.3, 'sine', 0, -40); } else { o.combo = 0; me.v *= 0.86; } }; o.end = () => { if (LH.R === R) { R.me = null; if (R.st) lhBoats(); } };
  o.draw = (c, W, H) => { const f = clamp(o.bt / o.beat, 0, 1.2), y = H - 96, r = 30; if (o.cd > 0) mgText(c, String(Math.max(1, Math.ceil(o.cd))), W / 2, H * 0.36, 70, '#ffe08a'); c.lineWidth = 5; c.strokeStyle = '#ffe08a'; c.beginPath(); c.arc(W / 2, y, r, 0, TAU); c.stroke(); c.strokeStyle = Math.abs(o.bt - o.beat) < 0.19 ? '#7bd88f' : '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(W / 2, y, r + (1 - f) * 70, 0, TAU); if (f < 1.2) c.stroke(); if (o.fl > 0) mgText(c, o.ok === 1 ? 'DÔ TA!' : o.ok > 0 ? 'Tốt' : 'Lệch nhịp', W / 2, y - 64, 24, o.ok > 0.5 ? '#7bd88f' : '#ff9a7a');
    const w = Math.min(360, W * 0.6), x = W / 2 - w / 2; R.b.forEach((b, i) => { mgBar(c, x, 56 + i * 17, w, 8, b.s, 'rgb(' + b.c.map(v => v * 255 | 0) + ')'); mgText(c, LH_BN[i], x - 8, 60 + i * 17, 12, '#fff', 'right'); }); };
}
function lhRaceTick(dt) {
  const R = LH.R; if (!R) return; R.t += dt; const L = LH_SEA.x0 - LH_SEA.x1; for (const b of R.b) { if (R.st === 1 && b.k) b.v = lerp(b.v, b.sp * (1 + Math.sin(G.t * 0.5 + b.k * 2) * 0.1), Math.min(1, dt * 0.8)); else if (R.st !== 1) b.v = R.st === 0 && b.s > 0 ? b.v * (1 - dt) : 0; b.s = Math.min(1.03, b.s + b.v * dt / L); b.ph += dt * (2 + b.v * 0.1); }
  if (R.st === 0 && R.t > 12 && R.b[0].s > 0) lhBoats();
}

/* ---------- key G ---------- */
const LH_OLD = [LH_X, 5522];
function lhAt() {   // what stands in front of the player
  if (!P.active || P.car || P.downT > 0 || G.over || ZG.on || HORDE.on || CLP.sit || !KM_ON) return null; const n = (x, y, r) => dist2(P.x, P.y, x, y) < r * r;
  if (LH.on === 'duathuyen') { if (n(LH_PIER[0], LH_PIER[1], 40)) return 'dua'; } if (n(LH_OLD[0], LH_OLD[1], 16)) return 'tu'; if (!LH.on || LH.on === 'duathuyen') return null;
  if (LH.on === 'choitrau' && LH.B && LH.B.bet && LH.B.st === 1 && n(LH_X, LH_Y, 190)) return 'reo';
  if (LH.on === 'hoilang') { if (n(LH_POT[0], LH_POT[1] + 20, 34)) return 'nieu'; if (n(LH_DU[0], LH_DU[1], 26)) return 'du'; }
  if (LH.on === 'choitrau' && LH.B && LH.B.st === 0 && n(LH_X, LH_Y, LH_R + 32)) return 'cuoc'; if (LH.on === 'dauvat' && n(LH_X, LH_Y, LH_R + 6)) return 'vat';
  if (LH.on === 'trungthu') { const h = lhLoop(LH.pr || 0); if (!LH.run && n(h[0], h[1], 46)) return 'ruoc'; }
  for (const s of LH_ST) if (n(s[0] + Math.cos(s[2]) * 12, s[1] + Math.sin(s[2]) * 12, 13)) return 'quan'; return null;
}
function lhHint() {
  if (MGM.on) return MGM.on.hint ? MGM.on.hint() : clKey() + (MGM.on.vat ? 'DỒN SỨC' : LH.R && LH.R.me === MGM.on ? 'CHÈO THEO NHỊP' : 'CHƠI') + ' · ESC: THÔI'; const k = lhAt(); if (!k) return null;
  return clKey() + { dua: 'ĐUA THUYỀN RỒNG (20.000₫)', tu: 'HỎI ÔNG TỪ VỀ LỄ HỘI', reo: 'HÒ REO CHO TRÂU', nieu: 'BỊT MẮT ĐẬP NIÊU (10.000₫)', du: 'ĐÁNH ĐU (10.000₫)', cuoc: 'CƯỢC CHỌI TRÂU', vat: 'LÊN SỚI ĐẤU VẬT', ruoc: 'RƯỚC ĐÈN CÙNG CÁC CHÁU', quan: 'MUA ĐỒ Ở HỘI' }[k];
}
function lhDays() { let s = ''; for (let d = 0; d < 5; d++) s += (d ? ' · ' : '') + (d === 0 ? 'Hôm nay ' : d === 1 ? 'mai ' : 'ngày ' + (d + 1) + ' ') + LH_K[d ? lhOf(LH.day + d) : LH.k || lhOf(LH.day)].ic; return s; }
function lhOpenNow(k) { LH.force = k; LH.fT = 460; lhStop(); LH.told = LH.day + k; if (k === 'trungthu' && !lhOpen(k, G.clock) && G.clockLock == null) { const now = Date.now(); let add = 0; while (add < 900000 && !lhOpen(k, clockFromWall(now + HOMES.skip + add) - 60)) add += 1000; HOMES.skip += add; } bigMsg(LH_K[k].name, LH_K[k].tip); if (k === 'duathuyen') { MAPGOTO(LH_PIER); } }
function MAPGOTO(p) { G.waypoint = { x: p[0], y: p[1] }; G.gpsT = 0; }
function lhMenu() { storyChoice('LỄ HỘI', lhDays(), LH_ORDER.map(k => 'Mở ' + LH_K[k].name.toLowerCase() + ' ' + LH_K[k].ic + ' (' + LH_K[k].tip + ')' + (LH.win[k] ? ' ✓' : '')).concat(['Thôi']), i => { if (i < 5) lhOpenNow(LH_ORDER[i]); }); }
function lhAction() {
  if (MGM.on) { mgHit(); return true; } const k = lhAt(); if (!k) return false;
  if (k === 'tu') { const w = LH_ORDER.filter(q => LH.win[q]).length; storyChoice('ÔNG TỪ GIỮ ĐÌNH', lhDays() + ' · đã thắng ' + w + '/5 hội', ['Xin mở một hội ngay bây giờ (50.000₫)', 'Thắp hương thành hoàng (hồi máu)', 'Thôi'], i => { if (i === 0) setTimeout(() => storyChoice('MỞ HỘI NÀO?', 'Hội mở ngay, chơi hết ngày', LH_ORDER.map(q => LH_K[q].ic + ' ' + LH_K[q].name + (LH.win[q] ? ' ✓' : '')).concat(['Thôi']), j => { if (j < 5 && clPay(50000)) lhOpenNow(LH_ORDER[j]); }), 30); else if (i === 1) { CLP.act = 'pray'; CLP.actT = 3; clHeal(0.5); toast('Thành hoàng phù hộ · hồi máu', 3); } }); }
  else if (k === 'dua') lhRace(); else if (k === 'nieu') lhPotGame(); else if (k === 'du') lhSwing(); else if (k === 'reo') lhCheer();
  else if (k === 'cuoc') storyChoice('CHỌI TRÂU', 'Cược thắng ăn gấp đôi · trâu thua có khi xổng chuồng!', ['Trâu ĐỎ · 50.000₫', 'Trâu XANH · 50.000₫', 'Trâu ĐỎ · 200.000₫', 'Trâu XANH · 200.000₫', 'Đứng xem thôi'], i => { if (i < 4) lhBet(i % 2, i < 2 ? 50000 : 200000); });
  else if (k === 'vat') storyChoice('SỚI VẬT', 'Vật ngửa đối thủ là thắng', LH_VAT.map((D, i) => (i > (LH.vat || 0) ? '🔒 ' : '') + D[0] + ' · thưởng ' + fmtMoney(D[1])).concat(['Thôi']), i => { if (i > 2) return; if (i > (LH.vat || 0)) toast('Phải thắng người trước đã'); else lhVat(i); });
  else if (k === 'ruoc') { LH.run = { k: 'ruoc', d: 0, n: 700 }; LH.lamp = true; toast('Cầm đèn ông sao đi cùng đoàn · đi hết một vòng thì phá cỗ', 5); }
  else { const tt = LH.on === 'trungthu'; storyChoice(tt ? 'HÀNG TRUNG THU' : 'HÀNG QUÀ HỘI', 'Quà quê ngày hội', [tt ? 'Bánh nướng, bánh dẻo (20.000₫, hồi 40% máu)' : 'Bánh rán, kẹo lạc (20.000₫, hồi 40% máu)', tt ? 'Đèn trời để thả (15.000₫)' : 'Tò he (15.000₫)', 'Thôi'], i => { if (i === 0 && clPay(20000)) { clHeal(0.4); CLP.act = 'eat'; CLP.actT = 2; } else if (i === 1 && clPay(15000)) { if (tt) { LH.sky.push({ x: P.x + Math.cos(P.a) * 8, y: P.y + Math.sin(P.a) * 8, h: 14, s: 0.2 }); toast('Đèn trời bay lên mang theo điều ước', 3); xpGain(5, 'thả đèn trời'); } else { xpGain(5, 'mua tò he'); toast('Con tò he hình con rồng, đẹp quá!', 3); } } }); }
  return true;
}

/* ---------- drawing ---------- */
function drawLeHoi() {
  if (!IM.lhTent) return; for (const q of LH.sky) if (inView(q.x, q.y, 60)) { instPush(IM.lhSky, q.x, q.h, q.y, q.s * 6, 0, Math.sin(G.t + q.s * 9) * 0.08, 1.1, 1, 0.62, 0.3, 1); qPush(QB.decA, q.x, 0.8, q.y, 0, 1, 1, ...atCell(AT.pool), 1, 0.5, 0.2, 0); }
  if (dist2(LH_OLD[0], LH_OLD[1], cam.x, cam.y) < 700 * 700) castP(LH_TU, LH_OLD[0], LH_OLD[1], -Math.PI / 2, 0, false, { act: 'talk' });
  if (!LH.on || !LH.near) return; const k = LH.on, N = R3.night, far = LOWEND ? 500 : 900, see = (x, y, r) => inView(x, y, r) && dist2(x, y, cam.x, cam.y) < far * far;
  for (const p of LH.ppl) if (see(p.x, p.y, 20)) castP(p.look, p.x, p.y, p.a, p.ph, false, { act: p.act, y: p.ex && (LH.B && LH.B.st === 1 || MGM.on && MGM.on.vat) ? Math.abs(Math.sin(G.t * 6 + p.ph)) * 1.1 : 0 });
  if (k === 'duathuyen') { lhDrawRace(see); return; }
  // stalls, flags, strings of lamps
  LH_ST.forEach((s, i) => { if (!see(s[0], s[1], 40)) return; const a = -s[2] * 0 + s[2] + Math.PI / 2, c = [[0.85, 0.2, 0.15], [0.95, 0.72, 0.2], [0.2, 0.5, 0.75], [0.25, 0.6, 0.35]][i % 4]; instPush(IM.lhTent, s[0], 0.4, s[1], a, 0, 0, 1, ...c, 0); instPush(IM.lhTable, s[0], 0.4, s[1], a, 0, 0, 1, 1, 1, 1, 0); if (N > 0.2) instPush(IM.lhLamp, s[0], 17.5, s[1], 0, 0, 0, 1, 1, 0.7, 0.35, 1); });
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = LH_X + s * (i < 4 ? 34 : 164), y = i < 4 ? 5000 + (i >> 1) * 70 : 5150 + (i >> 1) * 62; if (see(x, y, 50)) instPush(IM.lhFlag, x, 0.3, y, Math.sin(G.t * 1.1 + i) * 0.24 + (s > 0 ? 0.3 : 2.9), 0, 0, 0.95, 1, 1, 1, 0); }
  if (N > 0.1 || k === 'trungthu') for (let j = 0; j < 5; j++) for (let i = 1; i < 14; i++) { const y = 5200 + j * 76, u = i / 14, x = LH_X - 150 + u * 300; if (!LOWEND || i % 2) if (see(x, y, 10)) { const c = LH_STC[(i + j) % 5]; instPush(IM.lhLamp, x, 26 - Math.sin(u * Math.PI) * 5, y, 0, 0, 0, 1, c[0], c[1] * 0.85 + 0.1, c[2], 1); } }
  if (k === 'choitrau' || k === 'dauvat') { const n = 18; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i + 0.5) / n * TAU, b = a + TAU / n, x = LH_X + Math.cos(a) * LH_R, y = LH_Y + Math.sin(a) * LH_R, X = LH_X + Math.cos(b) * LH_R, Y = LH_Y + Math.sin(b) * LH_R; instPush(IM.lhPost, x, 0.4, y, 0, 0, 0, 1, 1, 1, 1, 0); if (i < n - 1) for (const h of [4.4, 8.6]) instPush(IM.lhRope, x, h, y, Math.atan2(Y - y, X - x), 0, 0, 1, 1, 1, 1, 0); } qPush(QB.decN, LH_X, 0.7, LH_Y, 0, LH_R * 2, LH_R * 2, ...atCell(AT.disc), 0.62, 0.5, 0.33, 0.85); }
  if (k === 'choitrau' && LH.B) { ruInit(); for (const q of LH.B.a) { ruDrawBeast(q, q.c, 0); qPush(QB.decN, q.x, 0.9, q.y, 0, 34, 24, ...atCell(AT.shadow), 0, 0, 0, 0.4); } if (LH.B.st === 1) LH.B.a.forEach((q, i) => { instPush(IM.lhLamp, q.x, 27, q.y, 0, 0, 0, 1.1, i ? 0.3 : 1, 0.35, i ? 1 : 0.2, 0.8); }); }
  if (k === 'dauvat') { const o = MGM.on && MGM.on.vat ? MGM.on : null; if (o) castP(o.foe, o.x + 9.5, o.y, Math.PI, G.t * 5, true, { act: 'helm' }); else { const s = Math.sin(G.t * 0.7) * 9; castP(LH_V1, LH_X + s - 5, LH_Y, 0, G.t * 4, true, { act: 'helm' }); castP(LH_V2, LH_X + s + 5, LH_Y, Math.PI, G.t * 4, true, { act: 'helm' }); } }
  if (k === 'hoilang') {
    instPush(IM.lhFrame, LH_POT[0], 0.4, LH_POT[1], 0, 0, 0, 1, 1, 1, 1, 0); for (const p of LH.pots || []) if (p.k) instPush(IM.lhPot, p.x, 17 + Math.sin(G.t * 1.3 + p.x) * 0.2, p.y, 0, 0, Math.sin(G.t * 1.3 + p.x) * 0.06, 1, 1, 1, 1, 0);
    const D = LH.du, th = D ? D.th : Math.sin(G.t * 1.9) * 0.55; instPush(IM.lhDu, LH_DU[0], 0.4, LH_DU[1], Math.PI / 2 * 0, 0, 0, 1, 1, 1, 1, 0); instPush(IM.lhDuS, LH_DU[0], 61.6, LH_DU[1], 0, th, 0, 1, 1, 1, 1, 0); if (!D) castP(LH_DAI[1], LH_DU[0] + Math.sin(th) * 52, LH_DU[1], 0, 0, false, { ez: 62 - Math.cos(th) * 52, noSh: true, act: 'hands' });
    const a = G.t * 0.05, x = LH_POND[0] + Math.cos(a) * 26, y = LH_POND[1] + Math.sin(a) * 26, h = a + Math.PI / 2, z = 0.2 + Math.sin(G.t * 1.2) * 0.25; instPush(IM.lhQh, x, z, y, h, 0, Math.sin(G.t) * 0.02, 1, 1, 1, 1, 0); const at = (u, w) => [x + Math.cos(h) * u - Math.sin(h) * w, y + Math.sin(h) * u + Math.cos(h) * w]; LH_DAI.forEach((L, i) => { const p = at(-9 + i * 5.4, i % 2 ? 1.5 : -1.5); castP(L, p[0], p[1], Math.atan2(P.y - p[1], P.x - p[0]), 0, false, { ez: z + 1.4, noSh: true, act: i % 2 ? 'talk' : 'hands' }); });
  }
  if (k === 'trungthu') {
    const star = (x, y, z, a, c, s) => { instPush(IM.lhStar, x, z, y, a, 0, Math.sin(G.t * 2 + x) * 0.1, s, ...c, 0.95); instPush(IM.lhStick, x, z, y, a, 0, 0, s, 1, 1, 1, 0); if (N > 0.2) qPush(QB.decA, x, 0.9, y, 0, 30, 30, ...atCell(AT.pool), c[0], c[1], c[2], 0.34 * N); };
    (LH.kids || []).forEach((q, i) => { const p = lhLoop(LH.pr - 34 - i * 9.5), w = i % 2 ? 4 : -4, x = p[0] - Math.sin(p[2]) * w, y = p[1] + Math.cos(p[2]) * w; if (!see(x, y, 20)) return; castP(q.look, x, y, p[2], G.t * 5 + i, true, { scale: q.k, act: 'flag' }); star(x + Math.cos(p[2]) * 3.4, y + Math.sin(p[2]) * 3.4, 17.5, p[2], q.c, 0.95); });
    const A = lhLoop(LH.pr), B = lhLoop(LH.pr - 10), d = Math.atan2(A[1] - B[1], A[0] - B[0]) + Math.sin(G.t * 2.3) * 0.2, bx = A[0] - Math.cos(d) * 10, by = A[1] - Math.sin(d) * 10, im = (k, x, y, z, a, p, r, s) => instPush(NVM[k], x, y, z, a, p, r, s, 1, 1, 1, 0); castP(LH_LAN, A[0], A[1], d, G.t * 7, true, {}); castP(LH_LAN, bx, by, d, G.t * 7 + 1.5, true, { fp: true }); im('lanminh', A[0], 0, A[1], d, 0, 0, 1); im('landau', A[0] + Math.cos(d) * 3.4, 16 + Math.sin(G.t * 5) * 1.3, A[1] + Math.sin(d) * 3.4, d + Math.sin(G.t * 3.1) * 0.3, Math.sin(G.t * 5) * 0.25, Math.sin(G.t * 2.7) * 0.2, 1.25);
    if (LH.lamp && P.active && !P.car) star(P.x + Math.cos(P.a) * 5 - Math.sin(P.a) * 3, P.y + Math.sin(P.a) * 5 + Math.cos(P.a) * 3, 17 + (P.ez || 0), P.a, LH_STC[0], 1.05);
    for (let i = 0; i < 6; i++) star(LH_X - 75 + i * 30, 5538, 29, Math.PI / 2 + 0.2, LH_STC[i % 5], 1.5);
  }
}
const LH_TU = { shirt: '#23324a', pants: '#e9e4d6', skin: '#c79a72', hair: '#d9d6d0', hat: false }, LH_LAN = { shirt: '#d62221', pants: '#f4c542', skin: '#d9a77f', hair: '#141110', hat: false }, LH_V1 = { shirt: '#c8291c', pants: '#e9e4d6', skin: '#b9855c', hair: '#15110e', hat: false }, LH_V2 = { shirt: '#2c61b8', pants: '#e9e4d6', skin: '#c08f66', hair: '#15110e', hat: false };
const LH_DAI = ['#d62839', '#2f8a4a', '#e0a02c'].map(c => Object.assign(fitLook('nu_ao_dai'), { shirt: c, pants: '#f6f4ee' }));
function lhDrawRace(see) {
  const R = LH.R; if (!R) return; for (let i = 0; i <= 14; i++) for (const w of [-0.6, 3.6]) { const x = lerp(LH_SEA.x0, LH_SEA.x1, i / 14), y = LH_SEA.y + w * LH_SEA.d; if (see(x, y, 12)) instPush(IM.lhBuoy, x, BOAT_SEA + Math.sin(G.t * 1.5 + i) * 0.5, y, G.t * 0.1 + i, 0, 0, i === 0 || i === 14 ? 1.8 : 1, 1, 1, 1, 0); }
  for (const b of R.b) { const [x, y] = lhBoatXY(b); if (!see(x, y, 90)) continue; const z = BOAT_SEA + Math.sin(G.t * 1.6 + b.k) * 0.5, st = Math.sin(b.ph * 3), n = LOWEND ? 4 : 7; instPush(IM.lhRong, x, z, y, Math.PI, 0, Math.sin(G.t * 1.2 + b.k) * 0.03, 1, ...b.c, 0); if (b.v > 6) qPush(QB.decA, x + 66, BOAT_SEA + 0.9, y, 0, 90, 26, ...atCell(AT.soft), 0.8, 0.9, 0.95, 0.35 * Math.min(1, b.v / 40));
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = 36 - i * (LOWEND ? 20 : 11.5); if (R.me && !b.k && Math.abs(-u - 6) < 7) continue; const X = x - u, Y = y + s * 3.6; castP(b.look, X, Y, Math.PI, 0, false, { pose: 'pass', y: CL_SY(5), ez: z + 2.2, noSh: true, act: null }); instPush(IM.lhOar, X - 2 + st * 4, z + 9, y + s * 5.4, s > 0 ? 0 : Math.PI, 0, 0, 1, 1, 1, 1, 0); }
    castP(LH_LAN, x - 43, y, 0, 0, false, { ez: z + 2.2, noSh: true, act: b.v > 4 && Math.sin(b.ph * 3) > 0 ? 'wave' : null }); }
}

/* ---------- map, saving ---------- */
function lhMapIcons(c, pos, S0, u, mini, mapHit) {
  if (!KM_ON) return; const k = LH.k || 'hoilang', s = lhSpot(k), put = (X, Y, ic, tip) => { const [x, y] = pos(X, Y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, (mini ? 0.62 : 0.95) * u, ic, 'rgba(176,52,96,0.95)'); if (mapHit) mapHit(x, y, 12 * u, tip); };
  const op = !!LH.force || lhOpen(k, G.clock); put(s[0], s[1], LH_K[k].ic, LH_K[k].name + (op ? ' đang mở · ' : ' chưa tới giờ · ') + LH_K[k].tip); if (k === 'duathuyen') put(LH_X, LH_Y, '⛩️', 'ĐÌNH LÀNG THƯỢNG · hỏi ông từ để mở hội');
}
function lhPaint(m) {
  if (!KM_ON) return; const C = '#b5714f'; m.fillStyle = C; m.fillRect(LH_X - 180, LH_Y - 180, 360, 352); m.fillStyle = '#c9c2b2'; m.fillRect(LH_X - 17, 4892, 34, 278); m.fillStyle = '#7d3b28'; m.fillRect(LH_X - 110, 5524, 220, 104); m.fillStyle = '#2d6478'; m.beginPath(); m.arc(LH_POND[0], LH_POND[1], LH_POND[2], 0, TAU); m.fill();
}
const lhSaveData = () => ({ d: LH.day, w: LH.win, a: LH.all, v: LH.vat || 0 });
function lhRestore(s) { const n = q => Number.isFinite(+q) ? Math.max(0, +q | 0) : 0; LH.day = s ? n(s.d) : 0; LH.win = {}; if (s && s.w && typeof s.w === 'object') for (const k of LH_ORDER) if (n(s.w[k])) LH.win[k] = n(s.w[k]); LH.all = !!(s && s.a); LH.vat = s ? Math.min(3, n(s.v)) : 0; if (MGM.on) mgEnd(); lhStop(); LH.sky = []; LH.force = null; LH.ck = null; LH.told = null; }
document.getElementById('pLeHoi').addEventListener('click', () => { sfxClick(); closePause(); if (lhBusy()) toast('Đang bận việc khác, xong rồi hãy mở hội'); else setTimeout(lhMenu, 30); });
