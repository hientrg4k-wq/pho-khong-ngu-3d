/* =====================================================================
   6zv-quandoi.js: the army base grows (the player asked for it).
   THAO TRƯỜNG, across the road from the base gate: a parade ground with a stage and the flag, a rifle range, an obstacle
   course, armoured vehicles, barracks, a mess hall, a vegetable garden, a volleyball court and pull-up bars.
   A company lives a normal day in it: morning exercise, the salute to the flag, training, meals, sport, singing, sleep.
   The player may visit (unlike the base): shoot at the targets, run the course, salute, eat with the soldiers.
   Hurt or fire at anyone there and the company takes up arms (ARMY.hostile, 6b-allies.js).
   Drawn with the pen of 6zu-khumoi.js: every shape once for the walls (at load), once for the picture.
   ===================================================================== */
const KQ = { A: { x0: -3400, x1: -2850, y0: 4960, y1: 5700, gx: -3230 }, LX: -3075, V: null, t: 0, ph: null, seen: 0, day: {}, best: { bia: 0, bai: 0 }, sh: null, run: null, ball: null, troop: [], shots: 0, laps: 0, s: 0,
  lanes: [-3030, -2996, -2962, -2928, -2894], fire: 5016, tgt: 5300, flag: [-3240, 5194], tables: [-3368, -3332, -3296, -3260],
  // the obstacle course: the way through it, for the soldiers and for the player's run
  way: [[-3020, 5385], [-3033, 5432], [-3007, 5476], [-3033, 5520], [-3007, 5564], [-3033, 5608], [-3015, 5664], [-2960, 5668], [-2977, 5598], [-2977, 5562], [-2943, 5538], [-2943, 5502], [-2977, 5478], [-2977, 5442], [-2955, 5384], [-2900, 5384], [-2900, 5450], [-2900, 5530], [-2900, 5610], [-2900, 5664]],
  lane: { san: 5100, ban: 5004, vc: 5375, xe: 5468, an: 5255, vuon: 5255, nha: 5368, bong: 5478, xa: 5430 } };
const kqIn = (x, y, m) => { m = m || 0; return x > KQ.A.x0 - m && x < KQ.A.x1 + m && y > KQ.A.y0 - m && y < KQ.A.y1 + m; };
const kqShed = (x, y) => x > -3052 && x < -2868 && y > 4984 && y < 5024;
const KQC = { ol: KC('#56653a', 20), od: KC('#3f4a2a', 20), kh: KC('#a89a6c', 20), wall: KC('#c9b98a', 6), roof: KC('#7c3f2c', 9), conc: KC('#b0aea6', 7), dirt: KC('#94775a', 5), sand: KC('#cbb288', 5), red: KC('#b4231d', 20), yel: KC('#f2c230', 20), wh: KC('#efeee6', 20), tire: [0.09, 0.09, 0.1, 20], berm: KC('#7a6a48', 5) };

/* ---------- the ground and the buildings ---------- */
function kqTank(x, y) {   // 7 m of armour, nose to the east
  const C = KQC, B = (a0, b0, a1, b1, y0, y1, c, s) => kBox(x + a0, y0, y + b0, x + a1, y1, y + b1, c, s);
  B(-34, -17, 34, 17, 3, 6, C.od, 1); if (!KM.draw) { addSolid(x - 34, y - 17, x + 34, y + 17, true); return; }
  const g = chunkAt(x, y).g.solid;
  for (const s of [-1, 1]) { B(-33, s * 11, 33, s * 17, 1.2, 10, C.tire); B(-35, s * 10.6, 35, s * 17.6, 10, 11.4, C.ol); for (let k = 0; k < 6; k++) { const px = x - 26 + k * 10.4, n = 12; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, z = y + s * 17.2; g.tri([px, 5, z], [px + Math.cos(a) * 4.4, 5 + Math.sin(a) * 4.4, z], [px + Math.cos(b) * 4.4, 5 + Math.sin(b) * 4.4, z], C.od, [0, 0, s]); g.tri([px, 5, z + s * 0.1], [px + Math.cos(a) * 1.6, 5 + Math.sin(a) * 1.6, z + s * 0.1], [px + Math.cos(b) * 1.6, 5 + Math.sin(b) * 1.6, z + s * 0.1], C.kh, [0, 0, s]); } } }
  B(-32, -11, 24, 11, 6, 15, C.ol); g.quad([x + 24, 15, y - 11], [x + 24, 15, y + 11], [x + 36, 7, y + 11], [x + 36, 7, y - 11], [0.55, 0.83, 0], C.ol); g.quad([x + 36, 7, y - 11], [x + 36, 7, y + 11], [x + 30, 3, y + 11], [x + 30, 3, y - 11], [0.6, -0.8, 0], C.od);
  for (const s of [-1, 1]) g.tri([x + 24, 6, y + s * 11], [x + 24, 15, y + s * 11], [x + 36, 7, y + s * 11], C.ol, [0, 0, s]);
  kEll(g, x - 2, 15.5, y, 15, 8.5, 12.5, C.ol, 16, 8); B(-17, -8, -8, 8, 16, 21, C.od); g.cyl(x - 4, y + 4, 22, 24.6, 4, 12, C.od, C.od); sBeam(g, [x + 9, 18.6, y], [x + 54, 21, y], 2.3, C.ol); sBeam(g, [x + 32, 19.8, y], [x + 38, 20.1, y], 3.4, C.od); sBeam(g, [x - 5, 24, y + 4], [x + 8, 26, y + 4], 0.9, C.tire);
  for (const s of [-1, 1]) { const st = -1; for (let k = 0; k < 5; k++) { const cx = x - 4, cy = 17.4, z = y + s * 12.3, a0 = -Math.PI / 2 + k * TAU / 5, a1 = a0 + TAU / 10, a2 = a0 - TAU / 10; g.tri([cx + Math.cos(a0) * 3, cy + st * Math.sin(a0) * 3, z], [cx + Math.cos(a1) * 1.2, cy + st * Math.sin(a1) * 1.2, z], [cx + Math.cos(a2) * 1.2, cy + st * Math.sin(a2) * 1.2, z], C.yel, [0, 0, s]); } }
  hgMark(x - 36, y - 18, x + 36, y + 18, 24);
}
function kqTruck(x, y) {
  const C = KQC, B = (a0, b0, a1, b1, y0, y1, c) => kBox(x + a0, y0, y + b0, x + a1, y1, y + b1, c); if (!KM.draw) { addSolid(x - 31, y - 12, x + 33, y + 12, true); return; }
  B(-30, -11, 14, 11, 6, 9, C.od); B(-30, -11, 14, 11, 9, 14, C.ol); B(15, -10, 27, 10, 6, 23, C.ol); B(27, -9, 34, 9, 6, 14, C.ol); B(26.8, -8.6, 27.3, 8.6, 15, 21, KMC.glass); for (const s of [-1, 1]) { B(17, s * 10, 25, s * 10.3, 15, 21, KMC.glass); B(33.8, s * 5, 34.4, s * 8, 9, 12, C.wh); }
  for (let k = 0; k < 5; k++) B(-29.6 + k * 10.6, -11.2, -28.6 + k * 10.6, 11.2, 14, 26.4, C.od); const g = chunkAt(x, y).g.solid; g.box(x - 30, 14, y - 10.8, x + 13.6, 24, y + 10.8, C.kh); g.gable(x - 30.4, y - 11.4, x + 14, y + 11.4, 24, 4, C.kh, C.kh);
  for (const wx of [-22, -9, 24]) for (const s of [-1, 1]) { const z = y + s * 9.4, n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (q, r, zz) => [x + wx + Math.cos(q) * r, 5.4 + Math.sin(q) * r, zz]; g.quad(p(a, 5.4, z), p(b, 5.4, z), p(b, 5.4, z + s * 3), p(a, 5.4, z + s * 3), [Math.cos(a), Math.sin(a), 0], C.tire); g.tri(p(0, 0, z + s * 3), p(a, 5.4, z + s * 3), p(b, 5.4, z + s * 3), C.tire, [0, 0, s]); g.tri(p(0, 0, z + s * 3.1), p(a, 2.6, z + s * 3.1), p(b, 2.6, z + s * 3.1), C.ol, [0, 0, s]); } }
  hgMark(x - 31, y - 12, x + 34, y + 12, 28);
}
function kqBuild() {
  const A = KQ.A, C = KQC, gx = A.gx, G = (x, y) => chunkAt(x, y).g, B = kBox, sign = (t, col, a, b, c, y0, y1, f) => { if (KM.draw) signBoard(chunkAt(f === 'N' || f === 'S' ? (a + b) / 2 : c, f === 'N' || f === 'S' ? c : (a + b) / 2), t, col, 'label', a, b, c, y0, y1, f); };
  // the ground: grass, a concrete way from the gate and down the middle, dirt where they train
  kFlat(A.x0, A.y0, A.x1, A.y1, 0.12, KMC.lawn); kFlat(gx - 34, 4912, gx + 34, 4998, 0.22, C.conc); kFlat(-3392, 4978, -3062, 4998, 0.24, C.conc); kFlat(-3087, 4998, -3063, 5692, 0.24, C.conc); kFlat(-3392, 5244, -3087, 5266, 0.24, C.conc); kFlat(-3392, 5358, -3087, 5378, 0.24, C.conc); kFlat(-3392, 5458, -3087, 5690, 0.2, C.conc);
  kFlat(-3052, 5026, -2866, 5312, 0.2, C.dirt); kFlat(-3052, 5362, -2866, 5692, 0.2, C.sand);
  // the wall, the pillars and the gate over the way in
  const wall = (x0, y0, x1, y1) => { B(Math.min(x0, x1) - 2, 0, Math.min(y0, y1) - 2, Math.max(x0, x1) + 2, 13, Math.max(y0, y1) + 2, C.wall, 1); B(Math.min(x0, x1) - 2.8, 13, Math.min(y0, y1) - 2.8, Math.max(x0, x1) + 2.8, 14.4, Math.max(y0, y1) + 2.8, C.ol); const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 62)); if (KM.draw) for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); B(x - 3, 0, y - 3, x + 3, 17, y + 3, C.wall); B(x - 3.6, 17, y - 3.6, x + 3.6, 18.4, y + 3.6, C.ol); } };
  wall(A.x0, A.y0, gx - 40, A.y0); wall(gx + 40, A.y0, A.x1, A.y0); wall(A.x0, A.y1, A.x1, A.y1); wall(A.x0, A.y0, A.x0, A.y1); wall(A.x1, A.y0, A.x1, A.y1);
  for (const s of [-1, 1]) { B(gx + s * 36 - 5, 0, A.y0 - 6, gx + s * 36 + 5, 46, A.y0 + 6, C.wall, 1); B(gx + s * 36 - 5.6, 0, A.y0 - 6.6, gx + s * 36 + 5.6, 6, A.y0 + 6.6, C.conc); }
  B(gx - 46, 46, A.y0 - 8, gx + 46, 60, A.y0 + 8, C.ol); B(gx - 48, 60, A.y0 - 9, gx + 48, 62, A.y0 + 9, C.od); sign('THAO TRƯỜNG QUÂN ĐỘI', '#ffe08a', gx - 42, gx + 42, A.y0 - 8.4, 47, 59, 'N'); sign('KỶ LUẬT LÀ SỨC MẠNH', '#ffe08a', gx - 42, gx + 42, A.y0 + 8.4, 47, 59, 'S');
  B(gx + 50, 0, 4968, gx + 68, 25, 4986, C.ol, 1); B(gx + 48, 25, 4966, gx + 70, 27, 4988, C.od); B(gx + 49.6, 10, 4971, gx + 50, 21, 4983, KMC.glass); if (KM.draw) { const g = G(gx, 4972).solid; g.cyl(gx + 40, 4974, 0, 11, 1.5, 8, C.wh, C.wh); for (let k = 0; k < 7; k++) sBeam(g, [gx + 40 + k * 1.2, 10 + k * 6, 4974], [gx + 41.2 + k * 1.2, 16 + k * 6, 4974], 1.2, k % 2 ? C.red : C.wh); }
  // 1. the parade ground: white lines, the stage under a roof, the flag
  kFlat(-3392, 5000, -3092, 5242, 0.28, C.conc); if (KM.draw) { for (let k = 0; k < 7; k++) kFlat(-3372, 5020 + k * 25, -3112, 5021, 0.33, C.wh), kFlat(-3372, 5020 + k * 25, -3112, 5020.8 + k * 25, 0.33, C.wh); for (const x of [-3372, -3113]) kFlat(x, 5020, x + 1, 5170, 0.33, C.wh); }
  B(-3300, 0, 5208, -3180, 5, 5238, C.wall, 1, C.conc); for (const x of [-3296, -3184]) for (const z of [5212, 5234]) B(x - 1.6, 5, z - 1.6, x + 1.6, 40, z + 1.6, C.wall); B(-3298, 5, 5235, -3182, 40, 5237, C.red); B(-3304, 40, 5200, -3176, 43, 5241, C.ol); sign('SẴN SÀNG CHIẾN ĐẤU', '#ffe08a', -3290, -3190, 5234.6, 17, 33, 'N'); B(-3246, 5, 5214, -3234, 16, 5219, KMC.wood); if (KM.draw) hgMark(-3300, 5206, -3180, 5240, 43);
  { const [fx, fy] = KQ.flag; B(fx - 7, 0, fy - 7, fx + 7, 2.4, fy + 7, C.conc); kCyl(fx, fy, 2, 96, 1.1, 10, KMC.steel, 1); if (KM.draw) { const g = G(fx, fy).solid; kEll(g, fx, 97, fy, 1.8, 1.8, 1.8, C.yel, 8, 6); for (let k = 0; k < 8; k++) { const w = q => Math.sin(q * 1.5) * 1.3 * q / 8, a = [fx + 1 + k * 4.2, fy + w(k)], b = [fx + 5.2 + k * 4.2, fy + w(k + 1)]; for (const s of [-1, 1]) g.quad([a[0], 70, a[1] + s * 0.1], [b[0], 70, b[1] + s * 0.1], [b[0], 94, b[1] + s * 0.1], [a[0], 94, a[1] + s * 0.1], [0, 0, s], C.red); }
      const cx = fx + 17.8, cy = 82; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a0 = Math.PI / 2 + k * TAU / 5, a1 = a0 + TAU / 10, a2 = a0 - TAU / 10, z = fy + 0.3 + s * 1.7; g.tri([cx + Math.cos(a0) * 6.5, cy + Math.sin(a0) * 6.5, z], [cx + Math.cos(a1) * 2.6, cy + Math.sin(a1) * 2.6, z], [cx + Math.cos(a2) * 2.6, cy + Math.sin(a2) * 2.6, z], C.yel, [0, 0, s]); g.tri([cx, cy, z], [cx + Math.cos(a1) * 2.6, cy + Math.sin(a1) * 2.6, z], [cx + Math.cos(a2) * 2.6, cy + Math.sin(a2) * 2.6, z], C.yel, [0, 0, s]); } } }
  // 2. the rifle range: a shed, five lanes, round targets in front of an earth bank
  for (const x of [-3050, -2962, -2871]) for (const z of [4988, 5023]) kCyl(x, z, 0, 31, 1.4, 8, C.ol, 1); B(-3056, 31, 4982, -2865, 33.4, 5030, KC('#6f7a5a', 12)); sign('TRƯỜNG BẮN', '#ffe08a', -2990, -2934, 4981.6, 33, 44, 'N'); B(-2991, 32, 4982, -2933, 45, 4983, C.od); if (KM.draw) hgMark(-3056, 4982, -2865, 5030, 33);
  for (let k = 0; k < 5; k++) { const x = KQ.lanes[k]; if (KM.draw) { const g = G(x, 5030).solid, r = mulberry32(300 + k); for (let j = 0; j < 2; j++) for (let i = 0; i < 3 - j; i++) kEll(g, x - 7 + i * 7 + j * 3.5, 1.6 + j * 2.7, 5030 + r(), 3.8, 1.7, 2.3, C.kh, 9, 6); kFlat(x - 17, 5034, x - 16.4, 5296, 0.26, C.wh); } B(x - 0.6, 0, KQ.tgt - 0.5, x + 0.6, 9, KQ.tgt + 0.5, KMC.wood); B(x - 8, 8, KQ.tgt - 0.4, x + 8, 24, KQ.tgt + 0.4, C.wh);
    if (KM.draw) { const g = G(x, KQ.tgt).solid; [[6.6, '#26282a'], [5, '#f2f0e6'], [3.6, '#26282a'], [2.2, '#f2f0e6'], [1.1, '#c8281e']].forEach(([r, c], j) => { for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU, z = KQ.tgt - 0.5 - j * 0.08; g.tri([x, 16, z], [x + Math.cos(a) * r, 16 + Math.sin(a) * r, z], [x + Math.cos(b) * r, 16 + Math.sin(b) * r, z], KC(c, 20), [0, 0, -1]); } }); } }
  if (!KM.draw) addSolid(-3052, 5314, -2866, 5346, true); else { const g = G(-2960, 5330).solid; for (let k = 0; k < 12; k++) { const x0 = -3056 + k * 16, x1 = x0 + 16, h = q => 27 + Math.sin(q * 1.7) * 2.4, n = [0, 0.6, -0.8]; g.quad([x0, 0, 5312], [x1, 0, 5312], [x1, h(k + 1), 5326], [x0, h(k), 5326], n, C.berm); g.quad([x0, h(k), 5326], [x1, h(k + 1), 5326], [x1, h(k + 1), 5334], [x0, h(k), 5334], [0, 1, 0], KMC.lawn); g.quad([x0, h(k), 5334], [x1, h(k + 1), 5334], [x1, 0, 5350], [x0, 0, 5350], [0, 0.6, 0.8], KMC.lawn); } for (const s of [0, 1]) { const x = s ? -2864 : -3056; g.quad([x, 0, 5312], [x, 27, 5326], [x, 27, 5334], [x, 0, 5350], [s ? 1 : -1, 0, 0], C.berm); } hgMark(-3056, 5316, -2864, 5346, 27); }
  // 3. the obstacle course: poles, walls with a gap, a crawl net, tyres, a ditch with a plank, the finish
  for (let k = 0; k < 5; k++) { const y = 5432 + k * 44; kCyl(-3020, y, 0, 13, 1.3, 8, k % 2 ? C.wh : C.red, 1); }
  for (const x of [-2990, -2930]) { B(x - 1, 0, 5404, x + 1, 6, 5640, KMC.wood, 1); for (let y = 5404; y <= 5640; y += 29.5) B(x - 1.4, 0, y - 1.4, x + 1.4, 8.5, y + 1.4, C.ol); }
  [[5580, 1], [5520, 0], [5460, 1]].forEach(([y, s]) => { const x0 = s ? -2965 : -2989, x1 = s ? -2931 : -2955; B(x0, 0, y - 2, x1, 21, y + 2, KMC.wood, 1); B(x0, 21, y - 2.6, x1, 22.4, y + 2.6, C.ol); for (let k = 0; k < 3; k++) B(x0, 5 + k * 5, y - 2.3, x1, 5.5 + k * 5, y + 2.3, C.od); });
  if (KM.draw) { const g = G(-2900, 5500).solid, ring = (x, y, h) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; sBeam(g, [x + Math.cos(a) * 5, h, y + Math.sin(a) * 5], [x + Math.cos(b) * 5, h, y + Math.sin(b) * 5], 2.6, C.tire); } }; for (let j = 0; j < 6; j++) for (const s of [-1, 1]) ring(-2900 + s * 6.4 + (j % 2) * 3, 5420 + j * 12, 1.4);
    kFlat(-2922, 5506, -2878, 5552, 0.26, KC('#3f3526', 5)); B(-2904, 0.3, 5500, -2896, 1.6, 5558, KMC.wood); for (const s of [-1, 1]) { sBeam(g, [-2900 + s * 20, 0, 5574], [-2900 + s * 20, 27, 5574], 1.8, KMC.wood); sBeam(g, [-2900 + s * 20, 0, 5660], [-2900 + s * 20, 34, 5660], 1.8, C.red); } sBeam(g, [-2920, 27, 5574], [-2880, 27, 5574], 1.6, KMC.wood); for (const x of [-2914, -2886]) { sBeam(g, [x, 26, 5574], [x, 1, 5574], 0.7, C.kh); } B(-2921, 34, 5659, -2879, 44, 5661, C.red); }
  sign('ĐÍCH', '#ffffff', -2918, -2882, 5658.6, 34.6, 43.4, 'N'); B(-3039, 0, 5367, -3037, 26, 5369, KMC.wood); B(-3003, 0, 5367, -3001, 26, 5369, KMC.wood); B(-3041, 24, 5367, -2999, 35, 5369, C.od); sign('VƯỢT VẬT CẢN', '#ffe08a', -3040, -3000, 5366.4, 24.6, 34.4, 'N'); sign('XUẤT PHÁT', '#ffe08a', -3040, -3000, 5369.6, 24.6, 34.4, 'S');
  // 4. the mess hall, open to the north; tables; the counter
  B(-3392, 0, 5352, -3228, 34, 5355, C.wall, 1); for (const x of [-3392, -3231]) B(x, 0, 5272, x + 3, 34, 5355, C.wall, 1); for (let x = -3390; x < -3220; x += 40) B(x - 1.8, 0, 5270, x + 1.8, 34, 5273.6, C.wall); kFlat(-3392, 5270, -3228, 5354, 0.34, KC('#b98a6a', 3)); if (KM.draw) { G(-3310, 5312).solid.gable(-3396, 5264, -3224, 5359, 34, 15, C.roof, C.roof); hgMark(-3394, 5268, -3226, 5357, 40); }
  sign('NHÀ ĂN TẬP THỂ', '#ffe08a', -3340, -3280, 5269.4, 26, 34, 'N'); B(-3380, 0, 5341, -3244, 10, 5346, KMC.steel, 1); if (KM.draw) for (let k = 0; k < 6; k++) G(-3310, 5343).solid.cyl(-3368 + k * 23, 5343.5, 10, 15, 4.4, 12, KMC.steel, KC(['#efeadb', '#6f8f3a', '#b9652f'][k % 3], 20));
  for (const x of KQ.tables) { B(x - 5, 6.6, 5286, x + 5, 7.6, 5330, KMC.steel); if (!KM.draw) addSolid(x - 5, 5286, x + 5, 5330, false); else { for (const z of [5290, 5326]) B(x - 1, 0, z - 1, x + 1, 6.6, z + 1, C.od); for (const s of [-1, 1]) B(x + s * 9.5 - 1.8, 3.4, 5286, x + s * 9.5 + 1.8, 4.2, 5330, KMC.wood); const g = G(x, 5308).solid; for (let k = 0; k < 6; k++) { const z = 5292 + (k >> 1) * 16, X = x + (k % 2 ? 2.8 : -2.8); g.cyl(X, z, 7.6, 8.9, 1.3, 8, C.wh, C.wh); } } }
  kGlow(-3380, 32.6, 5300, -3240, 33.2, 5303, [0.95, 0.9, 0.7]);
  // 5. the garden the soldiers keep
  if (KM.draw) { const r = mulberry32(5151); for (let k = 0; k < 6; k++) { const x = -3214 + k * 19; B(x, 0, 5280, x + 12, 1.6, 5348, C.dirt); const g = G(x, 5310).solid; for (let z = 5284; z < 5347; z += 6.4) crown(g, x + 6 + r() * 2 - 1, 1.4, z, 2 + r() * 0.8, 0.9, rgb01(['#4f8a34', '#7ea83c', '#3f7a3a'][k % 3]), k * 20 + z | 0); } for (let x = -3218; x <= -3096; x += 11) B(x - 0.5, 0, 5270, x + 0.5, 7, 5271, KMC.wood); B(-3218, 5, 5270.2, -3096, 5.8, 5270.8, KMC.wood); }
  sign('VƯỜN RAU TĂNG GIA', '#ffffff', -3180, -3136, 5269.4, 7, 15, 'N'); B(-3181, 0, 5270, -3179.6, 15, 5271, KMC.wood); B(-3136.4, 0, 5270, -3135, 15, 5271, KMC.wood);
  // 6. the barracks: a veranda, doors and windows, warm at night
  B(-3390, 0, 5394, -3190, 34, 5452, C.wall, 1); B(-3390.4, 0, 5393.6, -3189.6, 5, 5452.4, C.od); if (KM.draw) { G(-3290, 5420).solid.gable(-3396, 5376, -3184, 5458, 34, 17, C.roof, C.roof); for (let k = 0; k < 9; k++) { const x = -3378 + k * 22; if (k % 4 === 1) B(x, 0, 5393.2, x + 10, 25, 5393.6, C.od); else { B(x, 11, 5393, x + 11, 24, 5393.6, KMC.glass); B(x - 0.8, 10, 5392.8, x + 11.8, 11, 5393.6, C.wh); kGlow(x + 0.6, 11.6, 5392.7, x + 10.4, 23.4, 5392.9, [0.95, 0.78, 0.45]); } } } for (let x = -3388; x <= -3190; x += 33) kCyl(x, 5379, 0, 34, 1.5, 8, C.wall, 1); sign('ĐẠI ĐỘI 1 · NHÀ Ở', '#ffe08a', -3322, -3258, 5375.6, 26, 34, 'N');
  // 7. the vehicle park: two tanks under a roof, three trucks, a field gun
  kqTank(-3345, 5512); kqTank(-3345, 5558); for (const x of [-3388, -3302]) for (const z of [5488, 5582]) kCyl(x, z, 0, 40, 1.6, 8, C.ol, 1); B(-3394, 40, 5484, -3296, 42.4, 5586, KC('#6f7a5a', 12)); if (KM.draw) hgMark(-3392, 5486, -3298, 5584, 42); kqTruck(-3350, 5616); kqTruck(-3350, 5654); kqTruck(-3240, 5654);
  if (!KM.draw) addSolid(-3262, 5516, -3222, 5548, false); else { const g = G(-3240, 5532).solid; for (const s of [-1, 1]) { const z = 5532 + s * 12; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; sBeam(g, [-3240 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, z], [-3240 + Math.cos(b) * 6, 7 + Math.sin(b) * 6, z], 2.4, C.tire); if (i % 2) sBeam(g, [-3240, 7, z], [-3240 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, z], 0.9, C.ol); } sBeam(g, [-3240, 7, 5532 + s * 3], [-3276, 1, 5532 + s * 13], 2, C.ol); } sBeam(g, [-3240, 7, 5520], [-3240, 7, 5544], 2.4, C.od); sBeam(g, [-3252, 11, 5532], [-3198, 24, 5532], 2.8, C.ol); g.quad([-3234, 3, 5521], [-3234, 3, 5543], [-3237, 21, 5543], [-3237, 21, 5521], [1, 0.15, 0], C.ol); g.quad([-3234, 3, 5543], [-3234, 3, 5521], [-3237, 21, 5521], [-3237, 21, 5543], [-1, -0.15, 0], C.od); }
  // 8. volleyball, pull-up bars, parallel bars
  kFlat(-3172, 5496, -3098, 5676, 0.26, C.dirt); if (KM.draw) { for (const [a, b, c, d] of [[-3170, 5498, -3100, 5499], [-3170, 5673, -3100, 5674], [-3170, 5498, -3169, 5674], [-3101, 5498, -3100, 5674]]) kFlat(a, b, c, d, 0.3, C.wh); const g = G(-3135, 5586).solid; for (let x = -3170; x <= -3100; x += 5) sBeam(g, [x, 16, 5586], [x, 24, 5586], 0.25, C.wh); for (const y of [16, 20, 24]) sBeam(g, [-3172, y, 5586], [-3098, y, 5586], y === 24 ? 0.7 : 0.3, C.wh); } for (const x of [-3172, -3098]) kCyl(x, 5586, 0, 25, 1, 8, C.ol, 1);
  for (let k = 0; k < 3; k++) { const y = 5392 + k * 20; for (const x of [-3165, -3141]) kCyl(x, y, 0, 24, 0.9, 6, C.ol, 1); if (KM.draw) sBeam(G(-3153, y).solid, [-3165, 24, y], [-3141, 24, y], 0.8, KMC.steel); } if (KM.draw) for (const s of [-1, 1]) { const g = G(-3115, 5410).solid; sBeam(g, [-3115 + s * 4, 12, 5394], [-3115 + s * 4, 12, 5426], 0.9, KMC.steel); for (const y of [5396, 5424]) sBeam(g, [-3115 + s * 4, 0, y], [-3115 + s * 4, 12, y], 0.9, C.ol); }
  // red boards along the middle way, trees by the wall, lamps
  B(-3061, 9, 5070, -3060, 23, 5160, C.red); for (const z of [5072, 5158]) B(-3061, 0, z - 1, -3060, 23, z + 1, KMC.wood); sign('THAO TRƯỜNG ĐỔ MỒ HÔI', '#ffe08a', 5072, 5158, -3061.4, 10, 22, 'W');
  if (!KM.draw) { withRng(6161, () => { for (const [x, y] of [[-3384, 4972], [-3330, 4970], [-3140, 4970], [-3385, 5688], [-3208, 5600], [-3205, 5480], [-3100, 5688], [-2860, 5354], [-3212, 5690]]) if (!circAt(x, y, 14) && !solidAt(x, y)) addTree(x, y, 14); }); for (const [x, y, a] of [[-3090, 5030, Math.PI], [-3090, 5230, Math.PI], [-3090, 5440, Math.PI], [-3090, 5640, Math.PI], [-3385, 5010, 0], [-3060, 4984, Math.PI / 2]]) { lamps.push({ x, y, a }); } lights.push({ x: -3240, y: 5110, r: 150 }, { x: -3075, y: 5250, r: 110 }, { x: -3075, y: 5450, r: 110 }, { x: -3230, y: 5000, r: 110 }, { x: -3310, y: 5262, r: 110, warm: true }); }
}
function kqMap(m) {
  const A = KQ.A, R = (c, x0, y0, x1, y1) => { m.fillStyle = c; m.fillRect(x0, y0, x1 - x0, y1 - y0); };
  R('#6b8a4c', A.x0, A.y0, A.x1, A.y1); R('#b0aea6', -3264, 4912, -3196, 4998); R('#b0aea6', -3392, 5000, -3063, 5242); R('#b0aea6', -3087, 4998, -3063, 5692); R('#b0aea6', -3392, 5458, -3087, 5690); R('#94775a', -3052, 5026, -2866, 5312); R('#cbb288', -3052, 5362, -2866, 5692); R('#7a6a48', -3056, 5314, -2864, 5348); R('#8a4a34', -3396, 5268, -3224, 5358); R('#8a4a34', -3396, 5378, -3184, 5458); R('#56653a', -3394, 5486, -3296, 5586); R('#94775a', -3172, 5496, -3098, 5676); R('#b4231d', -3304, 5204, -3176, 5240);
  m.strokeStyle = '#4d5a33'; m.lineWidth = 8; m.strokeRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0); R('#b0aea6', A.gx - 34, A.y0 - 6, A.gx + 34, A.y0 + 8);
}

/* ---------- at load ---------- */
(() => {
  clearTrees((x, y) => kqIn(x, y, 12));
  for (let j = 0; j < LG.ny; j++) for (let i = 0; i < LG.nx; i++) if (kqIn(LAND.x0 + i * LG.s, LAND.y0 + j * LG.s, 24)) { const k = i + j * LG.nx; if (Math.abs(LG.h[k]) < 6) LG.h[k] = 0; }
  KM.draw = false; kqBuild();
  const V = KQ.V = { k: 'qd', K: { name: 'THAO TRƯỜNG QUÂN ĐỘI', open: [[0, 24]], col: '#c9d88a', icon: '🎖️', len: 0 }, name: 'THAO TRƯỜNG QUÂN ĐỘI', x: -3125, y: 5300, dx: 1, dy: 0, nx: 0, ny: 1, len: 400, reg: null, peds: [], live: false, inner: true };
  CL.V.push(V); MAP_LABELS.push({ x: -3125, y: 5330, t: 'THAO TRƯỜNG QUÂN ĐỘI', town: true });
  Object.assign(PSAY, {
    kqLenh: ['Nghiêm! Nghỉ!', 'Một! Hai! Một! Hai!', 'Bên phải, quay!', 'Đằng trước, bước!', 'Đều bước!', 'Hàng ngũ chỉnh tề!'], kqLinh: ['Rõ!', 'Báo cáo, đủ quân số!', 'Có mặt!'], kqBan: ['Trúng vòng mười!', 'Nín thở, bóp cò nhẹ thôi.', 'Bia số ba, tám điểm!', 'Báo bia!'],
    kqVuot: ['Cố lên, sắp tới đích rồi!', 'Phá kỷ lục đại đội đây!', 'Mệt mà vui!'], kqXe: ['Xích này phải căng lại.', 'Đưa tôi cái cờ lê.', 'Dầu máy còn tốt.', 'Xe lúc nào cũng phải sẵn sàng.'], kqAn: ['Hôm nay có thịt kho!', 'Ăn khỏe mới gác khỏe.', 'Cho xin thêm bát canh.', 'Cơm nhà bếp ngon ghê.'],
    kqVuon: ['Rau muống lên xanh tốt quá.', 'Tưới xong luống này rồi nghỉ.', 'Chiều nay nhà bếp có rau tươi.'], kqBong: ['Đỡ này!', 'Đập đi!', 'Bóng ngoài sân!', 'Hay lắm!'], kqToi: ['Hát một bài đi anh em!', 'Nhớ nhà ghê.', 'Mai được về phép rồi!', 'Vỗ tay to lên nào!'], kqGac: ['Mọi thứ bình thường.', 'Đêm nay trời quang.', 'Ai đó? À, khách.']
  });
})();
function buildQuanDoi() { KM.draw = true; kqBuild(); KM.draw = false; }

/* ---------- the day of the company ---------- */
const KQ_DAY = [[5, 'theduc', 'THỂ DỤC SÁNG'], [5.75, 'chaoco', 'CHÀO CỜ'], [6.5, 'an', 'ĂN SÁNG'], [7, 'tap', 'HUẤN LUYỆN'], [11, 'an', 'ĂN TRƯA'], [12.5, 'nghi', 'NGHỈ TRƯA, CHĂM VƯỜN'], [13.5, 'tap2', 'HUẤN LUYỆN'], [16, 'thao', 'THỂ THAO'], [17.5, 'an', 'ĂN TỐI'], [18.5, 'toi', 'SINH HOẠT VĂN NGHỆ'], [21, 'ngu', 'ĐI NGỦ, CÓ LÍNH GÁC']];
function kqPhase(min) { const h = (min === undefined ? G.clock : min) / 60 % 24; let r = KQ_DAY[KQ_DAY.length - 1]; for (const q of KQ_DAY) if (h >= q[0]) r = q; return r; }
const kqForm = i => i === 0 ? { z: 'san', x: -3240, y: 5168, a: -Math.PI / 2 } : { z: 'san', x: -3276 + ((i - 1) % 4) * 24, y: 5060 + ((i - 1) >> 2) * 22, a: Math.PI / 2 };
// a square walked round the parade ground: the place at s along it
function kqLoop(s, side) { const x0 = -3350, x1 = -3130, y0 = 5034, y1 = 5164, W = x1 - x0, H = y1 - y0, L = 2 * (W + H); s = ((s % L) + L) % L; let x, y, a; if (s < W) { x = x0 + s; y = y0; a = 0; } else if (s < W + H) { x = x1; y = y0 + s - W; a = Math.PI / 2; } else if (s < 2 * W + H) { x = x1 - (s - W - H); y = y1; a = Math.PI; } else { x = x0; y = y1 - (s - 2 * W - H); a = -Math.PI / 2; } return { x: x - Math.sin(a) * side, y: y + Math.cos(a) * side, a }; }
// where soldier i is, and what he does, in a part of the day
function kqPlan(ph, i) {
  const gun = 'rifle', S = Math.PI / 2, N = -S;
  if (ph === 'theduc') return Object.assign(kqForm(i), { act: 'gym', cap: true, say: i ? 'kqLinh' : 'kqLenh' });
  if (ph === 'chaoco') return Object.assign(kqForm(i), { a: S, y: i ? kqForm(i).y : 5150, act: 'salute', say: i ? null : 'kqLenh' });
  if (ph === 'an') { if (i === 0) return { z: 'an', x: -3300, y: 5336, a: S, act: 'serve', say: 'kqAn', cap: true }; const k = i - 1, s = k % 2 ? 1 : -1; return { z: 'an', x: KQ.tables[(k >> 1) % 4] + s * 9.5, y: 5292 + (k >> 3) * 16, a: s > 0 ? Math.PI : 0, act: 'eat', sit: true, cap: true, say: 'kqAn' }; }
  if (ph === 'tap' || ph === 'tap2') {
    const j = ph === 'tap' ? i : i === 0 ? 0 : (i + 7) % 16 + 1;
    if (j <= 6) return { z: 'san', kind: 'march', r: j === 0 ? -1 : (j - 1) >> 1, c: j === 0 ? 1.8 : (j - 1) % 2, gun: j ? gun : null, say: j ? 'kqLinh' : 'kqLenh' };
    if (j <= 11) return { z: 'ban', kind: 'fire', x: KQ.lanes[j - 7], y: KQ.fire, a: S, gun, up: 1, crouch: j % 2 === 0, say: 'kqBan' };
    if (j <= 14) return { z: 'vc', kind: 'run', say: 'kqVuot', wait: (j - 12) * 4 };
    return { z: 'xe', x: j === 15 ? -3300 : -3306, y: j === 15 ? 5512 : 5616, a: Math.PI, act: 'cook', cap: true, say: 'kqXe' };
  }
  if (ph === 'nghi') return i % 3 === 0 ? { z: 'vuon', x: -3199 + (i / 3 | 0) * 19, y: 5290 + (i * 7) % 40, a: N, act: 'sweep', cap: true, say: 'kqVuon' } : { z: 'nha', x: -3376 + i * 10.6, y: 5384, a: N, act: i % 2 ? 'talk' : 'text', cap: true, say: 'kqToi' };
  if (ph === 'thao') {
    if (i >= 1 && i <= 8) { const s = i <= 4 ? -1 : 1, k = (i - 1) % 4; return { z: 'bong', kind: 'ball', i: i - 1, x: -3135 + (k % 2 ? 17 : -17), y: 5586 + s * (k < 2 ? 26 : 62), a: -s * S, bare: true, say: 'kqBong' }; }
    if (i <= 11 && i) return { z: 'xa', kind: 'bar', x: -3153, y: 5392 + (i - 9) * 20, a: 0, bare: true, act: 'hands', say: 'kqVuot' };
    return i === 0 ? { z: 'bong', x: -3088, y: 5586, a: Math.PI, act: 'wave', cap: true, say: 'kqBong' } : { z: 'vc', kind: 'run', bare: true, wait: (i - 12) * 3, say: 'kqVuot' };
  }
  if (ph === 'toi') { const q = i / 17 * TAU; return i === 0 ? { z: 'san', x: -3240, y: 5110, a: S, act: 'talk', cap: true, say: 'kqToi' } : { z: 'san', x: -3240 + Math.cos(q) * 34, y: 5110 + Math.sin(q) * 34, a: q + Math.PI, act: i % 3 ? 'cheers' : 'talk', cap: true, say: 'kqToi' }; }
  return i < 4 ? { z: 'gac', kind: 'gac', gun, say: 'kqGac' } : { z: 'nha', kind: 'ngu', x: -3351 + ((i - 4) % 3) * 88, y: 5388, a: S, cap: true };
}
const KQ_GAC = [[-3230, 4990], [-3075, 4990], [-3075, 5240], [-3075, 5450], [-3075, 5682], [-3190, 5682], [-3190, 5470], [-3075, 5468], [-3075, 5255], [-3100, 5130], [-3370, 5130], [-3370, 4990]];
// the way from where he stands to a spot: down the lane of this place, along the middle way, up the lane of the next
function kqPath(p, za, z, x, y) {
  const w = [], L = KQ.lane, X = KQ.LX; if (za !== z) { if (za && L[za] !== undefined) { const l = za === 'vc' && p.y > 5500 ? 5680 : L[za]; w.push([p.x, l], [X, l]); } else w.push([X, p.y]); const l = L[z]; if (l !== undefined) w.push([X, l], [x, l]); } w.push([x, y]); return w;
}
function kqFill(V) {
  const n = LOWEND ? 9 : 17, ph = kqPhase(); KQ.ph = ph[1]; KQ.sq = [];
  for (let i = 0; i < n; i++) {
    const q = kqPlan(ph[1], i); if (q.kind === 'ngu') continue; const g = KQ_GAC[(i * 3) % KQ_GAC.length], at = q.kind === 'march' ? kqLoop(KQ.s, 0) : q.kind === 'run' ? { x: KQ.way[0][0] + i % 3 * 9 - 9, y: 5376 } : q.kind === 'gac' ? { x: g[0], y: g[1] } : q;
    kqAdd(V, i, at.x, at.y, q);
  }
}
function kqAdd(V, i, x, y, q) { const p = hmAdd(V, 'qd', x - V.x, -(y - V.y), q.a || 0, 0, { i, z: q.z, q: null, w: null, k: 0, gi: (i * 3) % KQ_GAC.length }); p.look = Object.assign({}, p.look, SOLDIER_LOOK(), { who: i ? 'Bộ đội' : 'Chỉ huy' }); return p; }
function kqDress(J, q) { J.o = { helmet: q.gun ? '#4f5d35' : undefined, cap: !q.gun && !q.bare, capCol: '#4b5a32', gun: q.gun || undefined, up: q.gun ? 0 : undefined }; }
function kqJob(p, J, dt) {
  if (J.role !== 'qd') return false;
  const ph = KQ.ph, V = J.V;
  // a new part of the day: a runner first ends his lap
  if (J.ph !== ph && !(J.q && J.q.kind === 'run' && J.k > 0)) {
    J.ph = ph; const q = J.q = kqPlan(ph, J.i), first = !J.w && !J.o; J.sit = false; J.y = 0; J.jt = 0; J.k = 0; J.wt = q.wait || 0; p.act = null; kqDress(J, q);
    if (q.kind === 'march') { const s = kqLoop(KQ.s, 0); q.x = s.x; q.y = s.y; } else if (q.kind === 'run') { q.x = KQ.way[0][0]; q.y = KQ.way[0][1]; } else if (q.kind === 'gac') { q.x = KQ_GAC[J.gi][0]; q.y = KQ_GAC[J.gi][1]; }
    J.w = first ? [] : kqPath(p, J.z, q.z, q.x, q.y); J.z = q.z;
  }
  const q = J.q;
  if (J.w.length) { J.sit = false; p.act = null; if (clMoveTo(p, J, J.w[0][0], J.w[0][1], 46, dt)) J.w.shift(); return true; }
  const say = (k, ch) => { if (k && Math.random() < ch && clNearPlayer(p, 260)) pedSay(p, k); };
  switch (q.kind) {
    case 'march': { const s = kqLoop(KQ.s - q.r * 17, q.c * 12), d = dist(p.x, p.y, s.x, s.y); if (d > 16) { clMoveTo(p, J, s.x, s.y, 52, dt); return true; } p.x = s.x; p.y = s.y; p.a = s.a; p.phase = KQ.s * 0.17; J.mv = true; if (J.t <= 0) { J.t = rr(5, 11); say(q.say, J.i ? 0.12 : 0.8); } return true; }
    case 'fire': p.a = q.a + Math.sin(G.t * 0.7 + J.i) * 0.012; J.o.up = 1; J.o.crouch = q.crouch; J.mv = false; if (J.t <= 0) { J.t = rr(1.6, 5); kqShoot(p.x, p.y, Math.PI / 2 + rr(-0.012, 0.012)); say(q.say, 0.1); } return true;
    case 'run': if (J.wt > 0) { J.wt -= dt; J.mv = false; p.act = 'hips'; p.actT = 1; return true; } p.act = null; { const W = KQ.way; if (clMoveTo(p, J, W[J.k][0], W[J.k][1], J.k > 15 && J.k < 18 ? 44 : 58, dt)) { if (++J.k >= W.length) { J.k = 0; KQ.laps++; say(q.say, 0.5); J.wt = 2; J.w = [[-2900, 5680], [KQ.LX, 5680], [KQ.LX, 5375], W[0].slice()]; } } J.y = J.k === 16 || J.k === 17 ? Math.abs(Math.sin(p.phase * 2)) * 1.6 : 0; } return true;
    case 'gac': { const g = KQ_GAC[J.gi]; if (J.wt > 0) { J.wt -= dt; J.mv = false; p.a += Math.sin(G.t * 0.8 + J.i) * dt * 0.5; return true; } if (clMoveTo(p, J, g[0], g[1], 20, dt)) { J.gi = (J.gi + 1) % KQ_GAC.length; J.wt = Math.random() < 0.4 ? rr(2, 6) : 0; say(q.say, 0.3); } return true; }
    case 'ngu': J.gone = true; return true;   // taken off the street by kqTick (this runs inside the loop over everyone)
    case 'ball': { const b = KQ.ball; J.mv = false; if (J.jt > 0) { J.jt -= dt; J.y = Math.max(0, Math.sin((0.45 - J.jt) / 0.45 * Math.PI) * 6); } else J.y = 0; if (b) p.a = Math.atan2(b.y - p.y, b.x - p.x) || q.a; return true; }
    case 'bar': { J.mv = false; p.a = q.a; p.act = 'hands'; p.actT = 1; J.y = 1.6 + (0.5 - 0.5 * Math.cos(G.t * 2.1 + J.i)) * 5.4; if (J.t <= 0) { J.t = rr(6, 12); say(q.say, 0.3); } return true; }
  }
  // standing or sitting at the spot
  if (q.sit && !J.sit) { J.sit = true; J.sy = CL_SY(4.2); J.fl = 0; }
  J.mv = false; p.a = q.a; if (q.act === 'gym' || q.act === 'salute') p.phase = 0; p.act = q.act || null; p.actT = 1; if (!q.sit && nnSalute(p)) { p.act = 'salute'; p.phase = 0; p.a = Math.atan2(P.y - p.y, P.x - p.x); } if (J.t <= 0) { J.t = rr(5, 14); say(q.say, J.i ? 0.2 : 0.8); }
  return true;
}
// someone who went in to sleep: off the street
function clGone(p) { const V = p.job && p.job.V; if (!V) return; let i = V.peds.indexOf(p); if (i >= 0) V.peds.splice(i, 1); i = peds.indexOf(p); if (i >= 0) peds.splice(i, 1); p.job = null; }
// a shot at the targets: seen and heard, nobody is frightened by it
function kqShoot(x, y, a) { const c = Math.cos(a), s = Math.sin(a), l = (KQ.tgt - y) / Math.max(0.2, s); KQ.shots++; if (dist2(cam.x, cam.y, x, y) > 1100 * 1100) return; flashes.push({ x: x + c * 14, y: y + s * 14, life: 0.06, h: 0 }); tracers.push({ x0: x + c * 14, y0: y + s * 14, x1: x + c * l, y1: y + s * l, life: 0.06, h: 0 }); puff(x + c * (l + 14), y + s * (l + 14), '#a08a62'); sfxGun('rifle', x, y); }
function kqBall(dt) {
  const V = KQ.V, ps = V.live && KQ.ph === 'thao' ? V.peds.filter(p => p.job && p.job.q && p.job.q.kind === 'ball' && !p.job.w.length) : []; if (ps.length < 4) { KQ.ball = null; return; }
  let b = KQ.ball; if (!b) b = KQ.ball = { t: 0, T: 1.2, to: ps[0], x0: -3135, y0: 5586, x1: ps[0].x, y1: ps[0].y, x: 0, y: 0, z: 17, n: 0 };
  b.t += dt; const f = Math.min(1, b.t / b.T); b.x = lerp(b.x0, b.x1, f); b.y = lerp(b.y0, b.y1, f); b.z = 18 + Math.sin(f * Math.PI) * 22; if (b.to.job && f > 0.7 && !(b.to.job.jt > 0)) b.to.job.jt = 0.45;
  if (f >= 1) { const s = b.y > 5586, q = ps.filter(p => (p.y > 5586) !== s), to = q.length ? pick(q) : pick(ps); b.n++; if (b.to.job) { b.to.act = 'wave'; b.to.actT = 0.5; if (Math.random() < 0.15 && clNearPlayer(b.to, 260)) pedSay(b.to, 'kqBong'); } b.x0 = b.x; b.y0 = b.y; b.to = to; b.x1 = to.x; b.y1 = to.y; b.t = 0; b.T = rr(1, 1.5); }
}

/* ---------- the company takes up arms ---------- */
function kqAlarm() {
  const V = KQ.V; if (!V.live || !P.active || G.over) return; nnBetray();
  if (!KQ.al || KQ.al < G.t) { bigMsg('BÁO ĐỘNG!', 'Bộ đội cầm súng · chạy khỏi thao trường ngay', 'bad', 3); kqCall([523, 523, 784]); } KQ.al = G.t + 12; ARMY.hostile = true; ARMY.leftT = 0; kqStop();
  let n = 0; for (const p of V.peds.slice()) { if (p.state !== 'job') continue; if (n++ < 8) KQ.troop.push(spawnSoldier(p.x, p.y, { post: { x: p.x, y: p.y, a: p.a }, a: p.a, weapon: 'rifle', state: 'guard' })); clGone(p); } V.coolT = 60;
}
// what the player does there: shots from the shed at the targets are no crime, anything else is an attack
function kqCrime(kind) {
  if (!P.active || G.over) return false; const x = P.car ? P.car.x : P.x, y = P.car ? P.car.y : P.y; if (!kqIn(x, y, 0)) return false;
  if (kind === 'gunfire' && kqShed(x, y) && Math.sin(P.aim) > 0.6) return true;
  if (KQ.V.live && !baseSafe()) kqAlarm(); return false;
}
const kqCall = (n, v) => { if (AU.ctx) n.forEach((f, i) => tone(f, 0.2, v || 0.05, 'square', i * 0.17)); };

/* ---------- what one can do there ---------- */
function kqNear() {
  if (!kmFree() || !kqIn(P.x, P.y, 0) || ARMY.hostile) return null;
  if (KQ.sh) return 'shot'; if (KQ.run) return 'stop';
  if (kqShed(P.x, P.y)) for (const x of KQ.lanes) if (dist2(P.x, P.y, x, KQ.fire) < 15 * 15) { KQ.at = x; return 'bia'; }
  if (dist2(P.x, P.y, KQ.way[0][0], KQ.way[0][1]) < 22 * 22) return 'bai'; if (KQ.ph === 'chaoco' && dist2(P.x, P.y, -3240, 5110) < 110 * 110) return 'co'; if (P.x > -3390 && P.x < -3230 && P.y > 5255 && P.y < 5342) return 'com'; return null;
}
function kqHint() { const k = kqNear(); return k ? clKey() + { bia: 'THI BẮN BIA 5 VIÊN', shot: 'BẮN KHI VẠCH VÀO GIỮA', bai: 'CHẠY VƯỢT VẬT CẢN', stop: 'BỎ CUỘC', co: 'CHÀO CỜ', com: 'ĂN CƠM LÍNH' }[k] : null; }
function kqDaily(k, money, xp, why) { const d = dlyToday(); if (KQ.day[k] === d) return false; KQ.day[k] = d; if (money) { G.money += money; floatText(P.x, P.y, '+' + fmtMoney(money), '#8fe08a'); } xpGain(xp, why); return true; }
const kqU = () => Math.sin(KQ.sh.t * (2.1 + KQ.sh.n * 0.35)) * (0.86 + 0.14 * Math.sin(KQ.sh.t * 5.3));
function kqAction() {
  const k = kqNear(); if (!k) return false;
  if (k === 'bia') { KQ.sh = { n: 0, sum: 0, t: rr(0.5, 3), cd: 0.6, x: KQ.at, last: '' }; P.x = KQ.at; P.y = KQ.fire; P.vx = P.vy = 0; P.a = P.aim = Math.PI / 2; toast('Bấm đúng lúc vạch trắng vào giữa · 5 viên', 3); }
  else if (k === 'shot') { const S = KQ.sh; if (S.cd > 0) return true; const u = kqU(), off = Math.abs(u), pt = off < 0.07 ? 10 : Math.max(0, 9 - Math.floor((off - 0.07) / 0.1)); S.cd = 0.55; S.n++; S.sum += pt; S.last = pt; kqShoot(P.x, P.y, Math.PI / 2 - u * 0.05); floatText(P.x, P.y + 18, pt === 10 ? 'VÒNG 10!' : pt + ' điểm', pt > 7 ? '#8fe08a' : '#ffb23e'); if (S.n >= 5) kqEnd(); }
  else if (k === 'bai') { KQ.run = { k: 1, t: 0 }; toast('Chạy theo vòng sáng tới ĐÍCH!', 2.5); kqCall([784]); }
  else if (k === 'stop') { kqStop(); toast('Bỏ cuộc giữa chừng'); }
  else if (k === 'co') { CLP.act = 'salute'; CLP.actT = 5; nnGain(10, 'Chào cờ', 'co'); if (!kqDaily('co', 0, 40, 'chào cờ cùng bộ đội')) toast('Nghiêm! Chào cờ, chào!'); }
  else if (KQ.ph !== 'an') toast('Chưa tới giờ cơm · nhà bếp mở 6:30, 11:00 và 17:30', 3.5);
  else if (KQ.ate === G.day + '|' + kqPhase()[0]) toast('Anh ăn suất này rồi'); else { KQ.ate = G.day + '|' + kqPhase()[0]; clHeal(0.6); CLP.act = 'eat'; CLP.actT = 4; toast('Cơm lính: thịt kho, rau vườn, canh chua · hồi 60% máu'); }
  return true;
}
function kqEnd() {
  const s = KQ.sh.sum, m = s >= 45 ? 30000 : 15000, t = s >= 45 ? 'XẠ THỦ GIỎI' : s >= 38 ? 'BẮN KHÁ' : 'CẦN TẬP THÊM', rec = s > KQ.best.bia; if (rec) KQ.best.bia = s; KQ.sh = null; nnGain(s >= 45 ? 20 : s >= 38 ? 12 : 4, 'Bắn bia', 'bia'); const w = s >= 38 && kqDaily('bia', m, s >= 45 ? 60 : 35, 'bắn bia'); bigMsg(t, s + '/50 điểm · kỷ lục ' + KQ.best.bia + (w ? ' · thưởng ' + fmtMoney(m) : ''), s >= 38 ? 'good' : '', 3);
}
function kqFinish() {
  const t = KQ.run.t, good = t <= 13, ok = t <= 19, m = good ? 30000 : 15000; KQ.run = null; nnGain(good ? 20 : ok ? 12 : 4, 'Vượt vật cản', 'bai'); if (!KQ.best.bai || t < KQ.best.bai) KQ.best.bai = Math.round(t * 10) / 10; kqCall([659, 784, 1047]); const w = ok && kqDaily('bai', m, good ? 60 : 35, 'vượt vật cản'); bigMsg(good ? 'CHIẾN SĨ GIỎI' : ok ? 'ĐẠT' : 'CHẬM QUÁ', t.toFixed(1) + ' giây · kỷ lục ' + KQ.best.bai.toFixed(1) + (w ? ' · thưởng ' + fmtMoney(m) : ''), ok ? 'good' : '', 3);
}
function kqStop() { KQ.sh = null; KQ.run = null; }
function kqPlay(dt) {
  const S = KQ.sh, R = KQ.run; if (S) { S.t += dt; if (S.cd > 0) S.cd -= dt; P.gunUp = 1; if (!kmFree() || dist2(P.x, P.y, S.x, KQ.fire) > 20 * 20) { KQ.sh = null; toast('Rời bệ bắn: bỏ lượt'); } }
  if (R) { R.t += dt; const w = KQ.way[R.k]; if (!kmFree() || !kqIn(P.x, P.y, 0) || R.t > 90) { KQ.run = null; toast('Bỏ lượt vượt vật cản'); } else if (dist2(P.x, P.y, w[0], w[1]) < 15 * 15) { if (++R.k >= KQ.way.length) kqFinish(); else sfxClick(); } }
  if (BI.on) return;   // the score at billiards is on it (6zy-noithat.js)
  const el = document.getElementById('kq'), nb = !KQ.sh && !KQ.run && nnBusy(), on = KQ.sh || KQ.run || nb; if (el.hidden === !!on) el.hidden = !on; if (!on) return;
  el.classList.toggle('bia', !!KQ.sh || !!(nb && NN.mar)); if (nb) { el.firstElementChild.textContent = nnText(); if (NN.mar) el.querySelector('i').style.left = 50 + nnU() * 48 + '%'; } else if (KQ.sh) { const s = KQ.sh; el.firstElementChild.textContent = 'VIÊN ' + Math.min(5, s.n + 1) + '/5 · ' + s.sum + ' ĐIỂM'; el.querySelector('i').style.left = 50 + kqU() * 48 + '%'; } else el.firstElementChild.textContent = 'VẬT CẢN ' + KQ.run.k + '/' + (KQ.way.length - 1) + ' · ' + KQ.run.t.toFixed(1) + ' GIÂY';
}
function kqTick(dt) {
  const V = KQ.V; if (V.live) KQ.s += dt * 21; kqBall(dt); kqPlay(dt);
  if ((KQ.t -= dt) > 0) return; KQ.t = 0.4; const ph = kqPhase(); for (const p of V.peds.slice()) if (p.job && p.job.gone) clGone(p);
  if (!V.live) V.full = false; else if (!V.full && !(V.coolT > 0) && !ARMY.hostile) { V.full = true; kqFill(V); } if (V.live && V.full && !V.peds.length) V.full = false;
  if (KQ.ph !== ph[1]) { const old = KQ.ph; KQ.ph = ph[1]; if (V.live && old) { const near = dist2(P.x, P.y, V.x, V.y) < 700 * 700; if (near && P.active) { toast('Kẻng báo: ' + ph[2], 3); kqCall([523, 659, 784, 659, 784], 0.04); }
    // those who slept come out of the barracks again
    if (old === 'ngu' && V.full) { const have = new Set(V.peds.map(p => p.job && p.job.i)); for (let i = 0; i < (LOWEND ? 9 : 17); i++) if (!have.has(i)) { const p = kqAdd(V, i, -3351 + (i % 3) * 88, 5386, kqPlan(ph[1], i)); p.job.z = 'nha'; p.job.w = []; p.job.o = {}; } } } }
  // the troop goes back to its work when it is over
  if (KQ.troop.length && !ARMY.hostile) for (let k = KQ.troop.length - 1; k >= 0; k--) { const e = KQ.troop[k]; if (soldiers.indexOf(e) < 0) KQ.troop.splice(k, 1); else if (!inView(e.x, e.y, 60)) { soldiers.splice(soldiers.indexOf(e), 1); KQ.troop.splice(k, 1); } }
  if (P.active && G.state === 'play') { const i = kqIn(P.x, P.y, -8); if (i && !KQ.inn) { KQ.inn = true; toast(V.name + ' · ' + ph[2], 3); if (!KQ.seen) { KQ.seen = 1; xpGain(60, 'lần đầu ghé thao trường'); } } else if (!i) KQ.inn = false;
    if (i && !KQ.sh && V.live && !baseSafe() && !kqShed(P.x, P.y) && gunAiming() && P.hp > 0 && V.peds.some(p => { const dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) - P.aim; a = Math.atan2(Math.sin(a), Math.cos(a)); return d < 160 && Math.abs(a) < 0.12 + 8 / Math.max(8, d); })) kqAlarm(); }
}
function drawQuanDoi() {
  const b = KQ.ball; if (b && b.x) instPush(IM.bhBall, b.x, b.z, b.y, G.t * 5, 0, 0, 0.9, 1, 1, 1, 0);
  if (KQ.run) { const w = KQ.way[KQ.run.k], q = 0.75 + 0.25 * Math.sin(G.t * 7); qPush(QB.decA, w[0], 1, w[1], 0, 30, 30, ...atCell(AT.ring), 0.4, 1, 0.5, q); const n = KQ.way[KQ.run.k + 1]; if (n) qPush(QB.decA, n[0], 1, n[1], 0, 20, 20, ...atCell(AT.ring), 1, 0.85, 0.35, 0.45); }
}
function kqSaveData() { return { s: KQ.seen, d: KQ.day, b: KQ.best }; }
function kqRestore(s) { const n = v => Number.isFinite(+v) ? +v : 0; s = s && typeof s === 'object' ? s : {}; KQ.seen = s.s ? 1 : 0; KQ.day = {}; for (const k of ['bia', 'bai', 'co']) if (s.d && s.d[k]) KQ.day[k] = n(s.d[k]); KQ.best = { bia: clamp(n(s.b && s.b.bia), 0, 50), bai: clamp(n(s.b && s.b.bai), 0, 90) }; kqStop(); KQ.inn = false; }
