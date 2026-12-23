'use strict';
/* =====================================================================
   KHO VŨ KHÍ (người dùng yêu cầu: tạo nhiều loại vũ khí hơn): 24 loại mới, tên đặt theo hình dáng, không hãng nào.
   Bảng WEAP, GUNS, BLADES, THROWN, WORDER ở 6-combat.js; loại mới thêm vào CUỐI WORDER (chơi online gửi theo số thứ tự).
   w.sfx tiếng súng, w.snd tiếng gõ, w.st khối lượng và tốc độ đòn (6zi-fightphys.js), w.scope kính ngắm,
   w.sp = cách bắn riêng (vkFire) hoặc cách bay riêng của đồ ném (vkThrow): đạn bay thật trong VK.fly.
   ===================================================================== */
const VK = { fly: [], fires: [], smoke: [], lost: [], arcs: [], z: 0, holdT: 0, booms: 0, burnt: 0 };
const VK_G = 98 * 1.9;
Object.assign(WEAP, {
  // guns that shoot like the old ones (shoot in 6-combat.js)
  revolver: { name: 'Súng lục ổ quay', short: 'SÚNG LỤC', rate: 0.55, dmg: 60, range: 470, spread: 0.014, pellets: 1, pick: 18, len: 8, tip: 11.4, sfx: 'revolver', kick: 2 },
  autopis: { name: 'Súng ngắn liên thanh', short: 'LIÊN THANH', rate: 0.065, dmg: 11, range: 320, spread: 0.1, pellets: 1, pick: 90, len: 8, tip: 11, sfx: 'autopis' },
  assault: { name: 'Súng trường tự động', short: 'TỰ ĐỘNG', rate: 0.11, dmg: 24, range: 580, spread: 0.04, pellets: 1, pick: 60, len: 16, tip: 14.4, sfx: 'assault', kick: 0.6 },
  lmg: { name: 'Súng máy', short: 'SÚNG MÁY', rate: 0.075, dmg: 20, range: 580, spread: 0.06, pellets: 1, pick: 150, len: 18, tip: 15.6, sfx: 'lmg', kick: 0.9 },
  sniper: { name: 'Súng bắn tỉa', short: 'BẮN TỈA', rate: 1.3, dmg: 240, range: 1700, spread: 0.001, pellets: 1, pick: 10, len: 20, tip: 17.4, sfx: 'sniper', scope: true, kick: 4 },
  sawed: { name: 'Súng hai nòng cưa', short: 'HAI NÒNG', rate: 0.55, dmg: 15, range: 170, spread: 0.5, pellets: 12, pick: 14, len: 9, tip: 11, sfx: 'shotgun', kick: 3 },
  // guns with their own way of shooting (vkFire)
  crossbow: { name: 'Nỏ', short: 'NỎ', rate: 0.95, dmg: 120, range: 520, pick: 14, len: 12, tip: 12, sp: 'bolt', unit: 'mũi tên' },
  taser: { name: 'Súng điện', short: 'SÚNG ĐIỆN', rate: 1.1, dmg: 22, range: 150, pick: 15, len: 8, tip: 10.4, sp: 'zap', unit: 'phát' },
  flamer: { name: 'Súng phun lửa', short: 'PHUN LỬA', rate: 0.06, dmg: 6, range: 125, pick: 200, len: 14, tip: 14, sp: 'flame', unit: 'hơi' },
  launcher: { name: 'Súng phóng lựu', short: 'PHÓNG LỰU', rate: 0.95, dmg: 130, range: 420, pick: 6, len: 13, tip: 12.6, sp: 'nade', unit: 'quả', kick: 3 },
  rocket: { name: 'Ống phóng rốc két', short: 'RỐC KÉT', rate: 2, dmg: 260, range: 1100, pick: 3, len: 20, tip: 15, sp: 'rocket', unit: 'quả', kick: 5 },
  phaohoa: { name: 'Súng pháo hoa', short: 'PHÁO HOA', rate: 0.42, dmg: 45, range: 360, pick: 20, len: 13, tip: 13, sp: 'fw', unit: 'quả', kick: 1 },
  // things to hit with
  bat: { name: 'Gậy bóng chày', short: 'GẬY', verb: 'ĐẬP', rate: 0.48, dmg: 62, range: 70, reach: 31, arc: 1.3, melee: true, blade: true, snd: 'go', st: [8, 330] },
  pipe: { name: 'Tuýp sắt', short: 'TUÝP SẮT', verb: 'ĐẬP', rate: 0.45, dmg: 58, range: 72, reach: 33, arc: 1.2, melee: true, blade: true, snd: 'sat', st: [7, 320] },
  axe: { name: 'Rìu', short: 'RÌU', verb: 'BỔ', rate: 0.68, dmg: 98, range: 64, reach: 26, arc: 1.05, melee: true, blade: true, st: [9, 300] },
  hammer: { name: 'Búa tạ', short: 'BÚA TẠ', verb: 'NỆN', rate: 0.95, dmg: 135, range: 66, reach: 28, arc: 1.2, melee: true, blade: true, snd: 'bua', st: [16, 260], kick: 3 },
  nunchaku: { name: 'Côn nhị khúc', short: 'CÔN', verb: 'QUẤT', rate: 0.24, dmg: 36, range: 60, reach: 26, arc: 1.7, melee: true, blade: true, snd: 'go', st: [3, 420] },
  pan: { name: 'Chảo gang', short: 'CHẢO', verb: 'PHANG', rate: 0.5, dmg: 66, range: 58, reach: 24, arc: 1.3, melee: true, blade: true, snd: 'chao', st: [9, 280] },
  dieucay: { name: 'Điếu cày', short: 'ĐIẾU CÀY', verb: 'VỤT', rate: 0.42, dmg: 52, range: 74, reach: 34, arc: 1.25, melee: true, blade: true, snd: 'tre', st: [5, 330] },
  // things to throw (vkThrow)
  grenade: { name: 'Lựu đạn', short: 'LỰU ĐẠN', verb: 'NÉM', rate: 0.9, dmg: 150, range: 330, pick: 4, throw: true, len: 4, tip: 6, sp: 'gren', unit: 'quả' },
  molotov: { name: 'Bom xăng', short: 'BOM XĂNG', verb: 'NÉM', rate: 0.9, dmg: 20, range: 300, pick: 4, throw: true, len: 4, tip: 6, sp: 'molo', unit: 'chai' },
  smoke: { name: 'Lựu đạn khói', short: 'KHÓI', verb: 'NÉM', rate: 0.9, dmg: 4, range: 320, pick: 4, throw: true, len: 4, tip: 6, sp: 'khoi', unit: 'quả' },
  dart: { name: 'Phi tiêu', short: 'PHI TIÊU', verb: 'PHÓNG', rate: 0.3, dmg: 55, range: 300, pick: 12, throw: true, len: 4, tip: 6, sp: 'tieu', unit: 'chiếc' },
  dep: { name: 'Dép tổ ong', short: 'DÉP', verb: 'PHANG', rate: 0.5, dmg: 24, range: 230, pick: 2, throw: true, len: 4, tip: 6, sp: 'dep', unit: 'chiếc' },
});
const VK_NEW = ['revolver', 'autopis', 'assault', 'lmg', 'sniper', 'sawed', 'crossbow', 'taser', 'flamer', 'launcher', 'rocket', 'phaohoa', 'bat', 'pipe', 'axe', 'hammer', 'nunchaku', 'pan', 'dieucay', 'grenade', 'molotov', 'smoke', 'dart', 'dep'];
const VK_PRICE = { revolver: 11000, autopis: 20000, assault: 42000, lmg: 80000, sniper: 65000, sawed: 19000, crossbow: 15000, taser: 14000, flamer: 90000, launcher: 120000, rocket: 200000, phaohoa: 25000, bat: 4000, pipe: 3000, axe: 9000, hammer: 11000, nunchaku: 7000, pan: 2500, dieucay: 2000, grenade: 9000, molotov: 5000, smoke: 5000, dart: 4000, dep: 500 };
// the shelves of the shop and the pockets of the bag, in this order
const VK_SHELF = [['ĐỒ CẦM TAY', ['fist', 'dieucay', 'pan', 'pipe', 'bat', 'nunchaku', 'pigknife', 'sword', 'spear', 'axe', 'hammer', 'machete']], ['ĐỒ NÉM', ['dep', 'bottle', 'dart', 'smoke', 'molotov', 'grenade']], ['SÚNG NGẮN', ['pistol', 'revolver', 'taser', 'autopis', 'sawed']], ['SÚNG DÀI', ['crossbow', 'smg', 'shotgun', 'rifle', 'assault', 'sniper', 'lmg']], ['HẠNG NẶNG', ['phaohoa', 'flamer', 'launcher', 'rocket']]];
WORDER.push(...VK_NEW); for (const k of VK_NEW) { const w = WEAP[k]; (w.melee ? BLADES : w.throw ? THROWN : GUNS).push(k); P.ammo[k] = 0; }
WBEST.unshift('assault', 'lmg'); WBEST.push('axe', 'bat', 'pipe', 'hammer', 'nunchaku', 'pan', 'dieucay', 'revolver', 'autopis', 'sawed', 'crossbow', 'taser', 'sniper'); NPC_GUNS.unshift('assault', 'lmg'); NPC_GUNS.push('revolver', 'autopis', 'sawed', 'sniper');
{ const old = {}; for (const it of GUN_SHOP) old[it.k] = it; GUN_SHOP.length = 0; for (const [, L] of VK_SHELF) for (const k of L) if (k !== 'fist') GUN_SHOP.push(old[k] || { k, price: VK_PRICE[k] }); GUN_SHOP.push(old.armor); }
Object.assign(GUN_LONG, { assault: 1, lmg: 1, sniper: 1, crossbow: 1, flamer: 1, launcher: 1, rocket: 1, phaohoa: 1 });
// who carries what
{ const D = n => GANG_DEFS[n]; if (D(0)) D(0).weap.push('axe', 'bat', 'sawed'); if (D(1)) D(1).weap.push('assault', 'revolver'); if (D(2)) D(2).weap.push('autopis', 'pipe', 'nunchaku'); }
BRAWL_WEAP.push('assault', 'autopis', 'sawed', 'axe', 'bat', 'pipe');
// lying about where one would expect them
const VK_SPOT = [['bat', 2, 'stadium'], ['pipe', 1, 'parking'], ['pan', -1, [440, 2560]], ['dep', 3, 'park'], ['dieucay', 2, 'pagoda'], ['nunchaku', 3, 'pagoda'], ['axe', -1, [-4700, 520]], ['crossbow', -1, [-4820, 380]], ['hammer', 2, 'gas'], ['dart', 5, 'park'], ['revolver', 1, 'downtown'], ['autopis', 3, 'downtown'], ['molotov', 4, 'gas'], ['smoke', 5, 'parking'], ['assault', -1, [-1490, 2900]], ['sniper', -1, [3560, -6400]], ['flamer', -1, [6950, -5150]], ['lmg', -1, [-2850, 3700]], ['grenade', -1, [-1400, 2650]], ['taser', 4, 'downtown'], ['sawed', 5, 'gas'], ['phaohoa', 7, 'park'], ['launcher', -1, [-5350, 3950]], ['rocket', -1, [8350, 7300]]];
{ const rnd = mulberry32(777); for (const [kind, n, where] of VK_SPOT) { let x, y; if (n < 0) [x, y] = where; else { const L = regions.filter(r => r.type === where && r.in); if (!L.length) continue; const r = L[n % L.length].in; x = lerp(r.x0 + 30, r.x1 - 30, rnd()); y = lerp(r.y0 + 30, r.y1 - 30, rnd()); }
  for (let d = 0, ok = false; d < 400 && !ok; d += 16) for (let k = 0; k < 10 && !ok; k++) { const a = k * 0.63 + d, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (!solidAt(X, Y) && !circAt(X, Y, 14) && !onRoadway(X, Y) && seaD(X, Y) < -10) { ok = true; ITEMS.push({ kind, x: X, y: Y, t: 0, drop: false, vk: true }); } } } }

/* ---------- the shapes: along +X, the grip at 0,0 ----------
   one drawing serves the hand (guns 1:1, the rest hung in the arm's frame) and the thing lying on the ground */
function vkRod(g, x0, x1, y, z, r, c, r2, n) { n = n || 8; r2 = r2 === undefined ? r : r2; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, m = (a + b) / 2, P0 = (x, q, t) => [x, y + Math.sin(t) * q, z + Math.cos(t) * q]; g.quad(P0(x0, r, a), P0(x0, r, b), P0(x1, r2, b), P0(x1, r2, a), [0, Math.sin(m), Math.cos(m)], c); g.tri([x1, y, z], P0(x1, r2, a), P0(x1, r2, b), c, [1, 0, 0]); g.tri([x0, y, z], P0(x0, r, b), P0(x0, r, a), c, [-1, 0, 0]); } }
const VK_SHAPE = (() => {
  const blk = [0.13, 0.14, 0.16], st = [0.62, 0.64, 0.68], dk = [0.26, 0.27, 0.3], wd = [0.45, 0.27, 0.13], wl = [0.72, 0.5, 0.28], ol = [0.3, 0.35, 0.2], red = [0.8, 0.14, 0.12], yel = [0.95, 0.75, 0.15], gold = [0.86, 0.68, 0.26], bam = [0.72, 0.6, 0.32];
  const grip = (g, x, c, h) => { g.box(x - 0.8, -(h || 3.4), -0.5, x + 0.7, 0, 0.5, c); g.box(x + 0.9, -1.5, -0.12, x + 2.7, -1.2, 0.12, blk); g.box(x + 2.5, -1.5, -0.12, x + 2.7, -0.2, 0.12, blk); };
  return {
    revolver: g => { grip(g, 0.8, wd, 3.2); g.box(-0.4, -0.4, -0.45, 3.6, 1.3, 0.45, st); vkRod(g, 1.6, 3.8, 0.3, 0, 0.95, dk); vkRod(g, 3.6, 9, 0.75, 0, 0.42, st); g.box(3.8, -0.1, -0.2, 7.5, 0.4, 0.2, st); g.box(8.5, 1.1, -0.1, 8.9, 1.6, 0.1, blk); g.box(-0.9, 0.9, -0.2, -0.2, 1.8, 0.2, dk); },
    autopis: g => { grip(g, 0.8, blk, 3); g.box(-0.8, -0.5, -0.55, 6.4, 1.1, 0.55, dk); g.box(0.1, -6.4, -0.4, 1.4, -3, 0.4, blk); vkRod(g, 6.4, 8.4, 0.35, 0, 0.38, blk); g.box(3.4, -2.6, -0.4, 4.4, -0.5, 0.4, blk); },
    assault: g => { g.box(-3, -0.9, -0.6, 6, 1.1, 0.6, dk); grip(g, 0.9, wd); vkRod(g, 6, 15.5, 0.5, 0, 0.36, blk); vkRod(g, 6.4, 12, 1.25, 0, 0.26, blk); g.box(6, -0.7, -0.75, 10.6, 0.9, 0.75, wd); for (let k = 0; k < 4; k++) g.box(3 + k * 0.5, -2 - k * 1.1, -0.42, 4.6 + k * 0.5, -0.8 - k * 1.1, 0.42, blk); g.box(-10, -2.1, -0.6, -6, 0.7, 0.6, wd); g.box(-6, -1.1, -0.5, -3, 0.7, 0.5, wd); g.box(13.6, 0.8, -0.1, 14, 2.3, 0.1, blk); g.box(2, 1.1, -0.3, 3.4, 1.6, 0.3, blk); },
    lmg: g => { g.box(-4, -1.1, -0.8, 7, 1.3, 0.8, dk); grip(g, 0.8, blk); vkRod(g, 7, 17, 0.4, 0, 0.55, blk); vkRod(g, 17, 18.6, 0.4, 0, 0.8, dk); g.box(2.2, -4.4, -1.6, 6, -1.1, 1.5, ol); g.box(-10.5, -2, -0.6, -4, 0.9, 0.6, blk); for (const s of [-1, 1]) sBeam(g, [15, 0, 0], [17.6, -4.8, s * 2.6], 0.35, blk); g.box(1, 1.3, -0.25, 1.5, 2.8, 0.25, blk); g.box(1, 2.6, -0.25, 5, 3, 0.25, blk); for (let k = 0; k < 5; k++) vkRod(g, 3 + k * 0.6, 3.4 + k * 0.6, 1.5, 0.9 - k * 0.1, 0.2, gold); },
    sniper: g => { g.box(-3, -0.8, -0.55, 6.5, 0.9, 0.55, ol); grip(g, 0.8, ol); vkRod(g, 6.5, 19, 0.35, 0, 0.36, blk); vkRod(g, 19, 21, 0.35, 0, 0.58, blk); g.box(-10.5, -2, -0.6, -3, 0.5, 0.6, ol); g.box(-8.5, 0.5, -0.5, -4.6, 1.2, 0.5, ol); vkRod(g, -0.6, 5.4, 2.5, 0, 0.6, blk); vkRod(g, 5.4, 7, 2.5, 0, 0.6, blk, 0.95); vkRod(g, 7, 7.05, 2.5, 0, 0.8, [0.3, 0.5, 0.75]); for (const x of [0.8, 3.8]) g.box(x, 0.9, -0.2, x + 0.6, 2.2, 0.2, blk); g.box(1.6, -2, -0.45, 3.6, -0.8, 0.45, blk); for (const s of [-1, 1]) sBeam(g, [10, 0, 0], [12.4, -4.4, s * 2.4], 0.3, blk); },
    sawed: g => { g.box(-3.6, -2.2, -0.6, -0.6, 0.4, 0.6, wd); g.box(-1, -0.7, -0.75, 2.6, 1, 0.75, dk); g.box(2.6, -0.9, -0.8, 6, 0, 0.8, wd); for (const s of [-1, 1]) vkRod(g, 2.6, 9, 0.5, s * 0.52, 0.5, st); g.box(0.3, -1.6, -0.12, 2, -1.3, 0.12, blk); },
    crossbow: g => { g.box(-8, -1.6, -0.5, -4, 0.4, 0.5, wl); g.box(-4, -0.6, -0.45, 11, 0.5, 0.45, wl); grip(g, 0.8, wl, 2.6); for (const s of [-1, 1]) { sBeam(g, [10.5, 0.1, 0], [9, 0.1, s * 5], 0.7, bam); sBeam(g, [9, 0.1, s * 5], [6.4, 0.1, s * 8.4], 0.5, bam); sBeam(g, [6.4, 0.1, s * 8.4], [1.2, 0.7, 0], 0.12, [0.9, 0.88, 0.8]); } vkRod(g, 1.2, 12, 0.85, 0, 0.13, bam); vkRod(g, 12, 13.4, 0.85, 0, 0.32, st, 0.02); },
    taser: g => { grip(g, 0.8, blk, 3); g.box(-0.6, -0.4, -0.65, 5.6, 1.3, 0.65, yel); g.box(5.6, -0.2, -0.6, 7, 1.1, 0.6, blk); for (const s of [-0.3, 0.3]) g.box(7, 0.2, s - 0.08, 7.5, 0.5, s + 0.08, [0.4, 0.8, 1]); g.box(1.6, 1.3, -0.3, 4, 1.7, 0.3, blk); },
    flamer: g => { g.box(-3, -0.7, -0.6, 5, 0.9, 0.6, dk); grip(g, 0.8, blk); vkRod(g, 5, 14, 0.2, 0, 0.45, st); vkRod(g, 14, 16, 0.2, 0, 0.75, blk); vkRod(g, -9, -2.4, -0.4, 1.1, 1.15, red); vkRod(g, -9, -2.4, -0.4, -1.1, 1.15, red); g.box(8, -3, -0.4, 9, -0.2, 0.4, blk); vkRod(g, 12, 15.4, -0.9, 0, 0.2, gold); g.ico(16.2, -0.6, 0, 0.35, [1, 0.6, 0.2], 1); },
    launcher: g => { g.box(-3, -0.7, -0.6, 3, 1, 0.6, dk); grip(g, 0.8, blk); vkRod(g, 2.4, 5.6, -0.3, 0, 1.9, ol, 1.9, 10); vkRod(g, 5.6, 12.4, 0.5, 0, 0.95, dk); g.box(-8.5, -1.9, -0.55, -3, 0.6, 0.55, blk); g.box(8, -3.2, -0.4, 9, -0.4, 0.4, blk); },
    rocket: g => { vkRod(g, -13, 11, 2, 0, 1.05, ol, 1.05, 10); vkRod(g, -16, -13, 2, 0, 1.8, dk, 1.05, 10); g.box(-3, 0.6, -1.2, 5, 3.4, 1.2, wd); grip(g, 0.8, blk, 3); g.box(6, -2.6, -0.4, 7, 1, 0.4, blk); vkRod(g, 11, 12.6, 2, 0, 0.8, dk, 1.7, 10); vkRod(g, 12.6, 17, 2, 0, 1.7, ol, 0.25, 10); g.box(1.4, 3, -0.3, 3.6, 4.8, 0.3, blk); },
    phaohoa: g => { for (const [y, z] of [[1.5, -0.8], [1.5, 0.8], [0, -0.8], [0, 0.8]]) { vkRod(g, -3, 11, y, z, 0.78, red); vkRod(g, 9.4, 11.05, y, z, 0.86, gold); vkRod(g, 11.05, 11.1, y, z, 0.6, blk); } g.box(-1, -0.95, -1.7, 0.4, 2.45, 1.7, gold); grip(g, 1.4, wd, 3.6); g.box(4, -0.95, -1.7, 5, 2.45, 1.7, gold); },
    bat: g => { vkRod(g, -1.6, -1.1, 0, 0, 0.75, wl); vkRod(g, -1.1, 3.5, 0, 0, 0.42, [0.2, 0.18, 0.18]); vkRod(g, 3.5, 9, 0, 0, 0.45, wl, 0.95); vkRod(g, 9, 16, 0, 0, 0.95, wl, 1.05); vkRod(g, 16, 16.6, 0, 0, 1.05, wl, 0.6); },
    pipe: g => { vkRod(g, -2, 16, 0, 0, 0.55, st); vkRod(g, 14.6, 16.4, 0, 0, 0.85, dk); vkRod(g, -2.1, 1.8, 0, 0, 0.62, red); },
    axe: g => { vkRod(g, -2, 13.6, 0, 0, 0.5, wd); g.box(10.2, -1, -0.45, 13, 1, 0.45, dk); g.quad([10.4, -1, 0.35], [12.9, -1, 0.35], [14.4, -4.6, 0.05], [9.2, -4.6, 0.05], [0, 0, 1], st); g.quad([12.9, -1, -0.35], [10.4, -1, -0.35], [9.2, -4.6, -0.05], [14.4, -4.6, -0.05], [0, 0, -1], st); g.box(10.6, 1, -0.4, 12.6, 1.8, 0.4, dk); },
    hammer: g => { vkRod(g, -2, 15, 0, 0, 0.55, wd); g.box(13, -3.6, -1.5, 16.2, 3.6, 1.5, dk); g.box(12.9, -3.9, -1.6, 16.3, -3, 1.6, st); g.box(12.9, 3, -1.6, 16.3, 3.9, 1.6, st); },
    nunchaku: g => { vkRod(g, -3.6, 3.6, 0, 0, 0.5, red); vkRod(g, 2.6, 3.6, 0, 0, 0.56, gold); for (let k = 0; k < 4; k++) g.ico(4.2 + k * 0.7, -0.15 * k, 0, 0.3, st, 1); vkRod(g, 7, 14.2, -0.7, 0, 0.5, red); vkRod(g, 7, 8, -0.7, 0, 0.56, gold); },
    pan: g => { vkRod(g, -1.8, 5.4, 0, 0, 0.42, blk); const n = 16, X = 9.6, R = 4.2; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, Q = (t, r, z) => [X + Math.cos(t) * r, Math.sin(t) * r, z], m = (a + b) / 2, N = [Math.cos(m), Math.sin(m), 0]; g.tri(Q(0, 0, -0.5), Q(b, 3.5, -0.5), Q(a, 3.5, -0.5), blk, [0, 0, -1]); g.tri(Q(0, 0, -0.3), Q(a, 3.5, -0.3), Q(b, 3.5, -0.3), dk, [0, 0, 1]); g.quad(Q(a, 3.5, -0.5), Q(b, 3.5, -0.5), Q(b, R, 1), Q(a, R, 1), N, blk); g.quad(Q(b, 3.5, -0.3), Q(a, 3.5, -0.3), Q(a, R - 0.2, 1), Q(b, R - 0.2, 1), N.map(v => -v), dk); } },
    dieucay: g => { vkRod(g, -3, 17, 0, 0, 0.95, bam); for (const x of [1.4, 6.4, 11.4, 16.4]) vkRod(g, x, x + 0.4, 0, 0, 1.06, [0.55, 0.42, 0.2]); vkRod(g, 17, 17.05, 0, 0, 0.7, blk); vkRod(g, -3.05, -3, 0, 0, 0.7, blk); sBeam(g, [2.6, 0.7, 0], [4, 2.6, 0], 0.7, wd); g.ico(4.2, 2.9, 0, 0.55, blk, 0.7); },
    grenade: g => { g.ico(0.6, 0, 0, 1.35, ol, 1.2); vkRod(g, 1.7, 2.6, 0, 0, 0.5, dk); g.box(1.9, 0.4, -0.25, 2.5, 1.1, 0.25, st); g.box(-0.6, 1.1, -0.2, 2.4, 1.35, 0.2, st); },
    molotov: g => { const gl = [0.35, 0.5, 0.22]; vkRod(g, -3.6, 1.2, 0, 0, 1.05, gl); vkRod(g, 1.2, 2.6, 0, 0, 1.05, gl, 0.4); vkRod(g, 2.6, 4.4, 0, 0, 0.38, gl); g.box(4.2, -0.5, -0.4, 6, 0.5, 0.4, [0.92, 0.88, 0.8]); g.ico(6.4, 0, 0, 0.6, [1, 0.6, 0.15], 1.3); },
    smoke: g => { vkRod(g, -1.8, 1.8, 0, 0, 1, [0.55, 0.58, 0.6]); vkRod(g, -0.4, 0.4, 0, 0, 1.06, [0.3, 0.6, 0.9]); vkRod(g, 1.8, 2.6, 0, 0, 0.45, dk); g.box(-0.6, 1, -0.2, 2.4, 1.3, 0.2, st); },
    dart: g => { vkRod(g, -1.4, 1.4, 0, 0, 0.28, dk); vkRod(g, 1.4, 4.4, 0, 0, 0.28, st, 0.02); for (const s of [-1, 1]) { g.box(-3.2, -0.05, Math.min(0, s * 1), -1.2, 0.05, Math.max(0, s * 1), red); g.box(-3.2, Math.min(0, s * 1), -0.05, -1.2, Math.max(0, s * 1), 0.05, red); } },
    dep: g => { const c = [0.93, 0.86, 0.66], b = [0.8, 0.7, 0.45]; g.box(-3.4, -0.5, -1.35, 3.4, 0.3, 1.35, c); g.box(3.4, -0.45, -1, 4.1, 0.25, 1, c); g.box(-4, -0.45, -1, -3.4, 0.25, 1, c); for (let k = 0; k < 5; k++) for (const z of [-0.7, 0, 0.7]) g.box(-2.6 + k * 0.9, 0.3, z - 0.18, -2.2 + k * 0.9, 0.34, z + 0.18, b); g.box(0.6, 0.3, -1.5, 2.8, 1.5, -1.2, c); g.box(0.6, 0.3, 1.2, 2.8, 1.5, 1.5, c); g.box(0.6, 1.3, -1.5, 2.8, 1.65, 1.5, c); },
  };
})();
// the held meshes and the ones on the ground (end of buildPersonModels in 3c-dyn.js); shifts the drawing by dx, dy
function vkModels() {
  const at = (f, dx, dy) => { const g = new Geo(); f(g); for (let k = 0; k < g.vc; k++) { g.P[k * 3] += dx; g.P[k * 3 + 1] += dy; } g.min[0] += dx; g.max[0] += dx; g.min[1] += dy; g.max[1] += dy; return g; };
  for (const k of VK_NEW) { const w = WEAP[k], f = VK_SHAPE[k]; if (!w.melee && !w.throw) PM.gun[k] = glInst(at(f, 0, 0), 40); else PM.blade[k] = glInst(at(f, w.throw ? 1.4 : 0, -7.3), 40); }
}
function vkItemModels() { for (const k of VK_NEW) { const g = new Geo(); VK_SHAPE[k](g); IM[k] = glInst(g, 40); } }
const VK_GRIP = { revolver: [0.9, -1.8], autopis: [0.9, -1.8], assault: [1, -2], lmg: [0.9, -2], sniper: [0.9, -2], sawed: [-1.4, -0.9], crossbow: [0.9, -1.6], taser: [0.9, -1.8], flamer: [0.9, -2], launcher: [0.9, -2], rocket: [0.9, -1.8], phaohoa: [1.4, -2.2] };

/* ---------- sounds ---------- */
function vkGunSfx(kind, x, y) {
  const v = Math.max(vol(x, y), 0.06), d = spat(x, y, true);
  if (kind === 'revolver') { nz(0.24, 1500, 0.52 * v, 0, 0, d); tone(84, 0.22, 0.36 * v, 'sine', 0, 38, d); nz(0.4, 500, 0.12 * v, 'lowpass', 0, d); }
  else if (kind === 'autopis') { nz(0.055, 3100, 0.26 * v, 0, 0, d); tone(170, 0.04, 0.14 * v, 'square', 0, 90, d); }
  else if (kind === 'assault') { nz(0.11, 1700, 0.42 * v, 0, 0, d); tone(105, 0.09, 0.26 * v, 'sine', 0, 48, d); nz(0.03, 5200, 0.12 * v, 'highpass', 0, d); }
  else if (kind === 'lmg') { nz(0.1, 1300, 0.46 * v, 0, 0, d); tone(78, 0.1, 0.34 * v, 'sine', 0, 40, d); }
  else if (kind === 'sniper') { nz(0.3, 2100, 0.62 * v, 0, 0, d); tone(64, 0.34, 0.46 * v, 'sine', 0, 28, d); nz(1.1, 420, 0.2 * v, 'lowpass', 0, d); }
  else return false; if (v < 0.5) nz(0.6, 300, 0.12 * (1 - v), 'lowpass', 0, d, now0() + 0.03); return true;
}
// a blunt thing landing (meleeHit0)
function vkThud(k, x, y) {
  const v = vol(x, y), d = spat(x, y); if (k === 'chao') { tone(620, 0.7, 0.2 * v, 'triangle', 0, 590, d); tone(1490, 0.5, 0.11 * v, 'sine', 0, 1460, d); nz(0.03, 3000, 0.25 * v, 'bandpass', 2, d); } else if (k === 'sat') { tone(980, 0.3, 0.12 * v, 'triangle', 0, 940, d); nz(0.07, 900, 0.3 * v, 'lowpass', 0, d); } else if (k === 'bua') { tone(62, 0.24, 0.5 * v, 'sine', 0, 30, d); nz(0.12, 500, 0.45 * v, 'lowpass', 0, d); } else if (k === 'tre') { tone(410, 0.09, 0.22 * v, 'square', 0, 300, d); nz(0.05, 1500, 0.3 * v, 'bandpass', 1.5, d); } else if (k === 'bop') { nz(0.05, 1300, 0.5 * v, 'bandpass', 1.2, d); tone(230, 0.05, 0.2 * v, 'triangle', 0, 120, d); } else { tone(210, 0.08, 0.26 * v, 'triangle', 0, 110, d); nz(0.06, 1100, 0.32 * v, 'bandpass', 1.4, d); }
}

/* ---------- shooting ---------- */
const vkZoomed = () => !!WEAP[P.weapon].scope && P.active && !P.car && P.aiming && P.gunUp > 0.6 && P.downT <= 0 && !G.over && G.state === 'play';
const vkFov = f => vkZoomed() ? 0.2 : f * sungFov();
const vkFloor = (x, y, z) => { const g = groundZ(x, y), t = elevTop(x, y); return t > 0 && z > t - 5 ? Math.max(g, t) : g; };
// smoke and fire at a height of the world (z)
function vkPuff(x, y, z, vx, vy, life, r, vh) { const f = vkFloor(x, y, z); addPart('smoke', x, y, vx, vy, life, r, { g: rr(150, 205), grow: r * 2.2, z0: f, h: Math.max(1, z - f), vh: vh === undefined ? 5 : vh }); }
function vkFlame(x, y, z, vx, vy, life, r, vh) { const f = vkFloor(x, y, z); addPart('fire', x, y, vx, vy, life, r, { z0: f, h: Math.max(1, z - f), vh: vh || 0 }); }
function vkProj(k, x, y, z, vx, vy, vz, w, owner, o) { const p = Object.assign({ k, x, y, z, vx, vy, vz, w, owner, t: 0, g: 0, r: Math.random() * TAU, by: HITBY }, o); VK.fly.push(p); if (VK.fly.length > 60) VK.fly.shift(); return p; }
// one pull of the trigger of a w.sp gun. x, y the shooter; from: the car it is shot from
function vkFire(x, y, ang, w, owner, from) {
  const ca = Math.cos(ang), sa = Math.sin(ang), z = (from ? from.ez || 0 : P.ez || 0) + groundZ(x, y) * (P.ez ? 0 : 1) + GUN_Y, m = muzzleAt(x, y, ang, w.tip), ml = ciWallT(x, y, ca, sa, 12), mx = ml < 12 ? x : m.x, my = ml < 12 ? y : m.y, me = owner === 'player', D = me && !from ? Math.max(25, dist(mx, my, AIMPT.x, AIMPT.y)) : w.range * 0.7, tz = me && !from ? (P.ez || groundZ(x, y)) + AIMPT.h : z, sl = clamp((tz - z) / D, -1.2, 1.2), v = Math.max(vol(x, y), 0.06), dd = spat(x, y, true); if (w.kick && me) camShake(w.kick);
  if (w.sp === 'bolt') { vkProj('bolt', mx, my, z, ca * 640, sa * 640, sl * 640 + 4, w, owner, { g: 30, from }); nz(0.07, 900, 0.3 * v, 'bandpass', 1.6, dd); tone(190, 0.12, 0.2 * v, 'triangle', 0, 90, dd); return; }
  G.fightT = G.t + 6;
  if (w.sp === 'rocket') { vkProj('rocket', mx, my, z, ca * 90, sa * 90, sl * 90, w, owner, { from, sp: 90, dx: ca, dy: sa, dz: sl }); nz(0.9, 700, 0.55 * v, 'lowpass', 0, dd); nz(0.5, 3000, 0.2 * v, 'highpass', 0, dd); for (let k = 0; k < 10; k++) vkPuff(x - ca * 14, y - sa * 14, z, -ca * rr(30, 110) + rr(-20, 20), -sa * rr(30, 110) + rr(-20, 20), rr(0.5, 1), rr(3, 6)); }
  else if (w.sp === 'nade') { const d = clamp(D, 40, w.range), T = d / 330; vkProj('nade', mx, my, z, ca * 330, sa * 330, (tz - z) / T + 0.5 * VK_G * T, w, owner, { g: VK_G, from }); tone(95, 0.16, 0.5 * v, 'sine', 0, 45, dd); nz(0.12, 600, 0.35 * v, 'lowpass', 0, dd); }
  else if (w.sp === 'fw') { const d = clamp(D, 60, w.range); vkProj('fw', mx, my, z, ca * 340, sa * 340, sl * 340 + 26, w, owner, { g: 40, from, c: pick(FW_COL), life: d / 340 }); nz(0.5, 2600, 0.18 * v, 'bandpass', 1, dd); tone(900, 0.45, 0.08 * v, 'sine', 0, 2300, dd); }
  else if (w.sp === 'zap') {
    const T = wallDist(x, y, ca, sa, w.range), h = rayHit(x + ca * 9, y + sa * 9, ca, sa, T, owner), t = h ? h.t + 9 : T; VK.arcs.push({ x0: mx, y0: my, x1: x + ca * t, y1: y + sa * t, z, life: 0.3 }); tone(1700, 0.22, 0.12 * v, 'sawtooth', 0, 900, dd); nz(0.25, 4200, 0.2 * v, 'highpass', 0, dd);
    if (h) { const e = h.ent; applyHit(h, w.dmg, ca, sa, owner); if (h.kind === 'zombie' && e.state !== 'dead') { e.state = 'stun'; e.stunT = 2.4; } else if (h.kind === 'ally' && e.state !== 'down') { e.zapT = G.t + 2.6; e.fireCD = Math.max(e.fireCD || 0, 2.6); } else if (h.kind === 'cop' && e.state !== 'down') e.zapT = G.t + 2.6; for (let k = 0; k < 6; k++) addPart('spark', h.x, h.y, rr(-60, 60), rr(-60, 60), rr(0.2, 0.4), 1.5); }
  } else if (w.sp === 'flame') {
    const T = wallDist(x, y, ca, sa, w.range); for (let k = 0; k < (LOWEND ? 2 : 3); k++) { const a = ang + rr(-0.14, 0.14), s = rr(230, 300); vkFlame(mx, my, z, Math.cos(a) * s, Math.sin(a) * s, T / s * rr(0.85, 1.1), rr(5, 8), rr(-10, 12) + sl * 200); } addPart('fglow', mx + ca * T * 0.5, my + sa * T * 0.5, 0, 0, 0.12, 150, { fl: 0.6 });
    if ((VK.hiss = (VK.hiss || 0) - 1) <= 0) { VK.hiss = 5; nz(0.42, 520, 0.3 * v, 'lowpass', 0.5, dd); }
    vkEach(x, y, T, (e, kind, dx, dy, d) => { if (Math.abs(wrapAng(Math.atan2(dy, dx) - ang)) < 0.24 + 6 / Math.max(8, d)) { vkHurt(e, kind, w.dmg, ca, sa, owner); vkIgnite(e, kind, owner); } }); for (const c of vehicles) if (c !== from && dist2(c.x, c.y, x + ca * T * 0.6, y + sa * T * 0.6) < 45 * 45 && !c.wreck) damageVehicle(c, 0.9, null); if (Math.random() < 0.05) vkFireAt(x + ca * T * rr(0.6, 0.95), y + sa * T * rr(0.6, 0.95), 16, 3.5, owner);
  }
  zombieHear(x, y, 850); panicAround(x, y, w.sp === 'zap' ? 160 : 420);
}
function vkThrow(x, y, ang, w, owner, d, h, from) {
  const ca = Math.cos(ang), sa = Math.sin(ang), r = from ? Math.max(from.d.L, from.d.W) / 2 + 4 : 7, z0 = (owner === 'player' && !from ? P.ez || groundZ(x, y) : groundZ(x, y)) + 15 + (h || 0), D = clamp(d || w.range * 0.6, 30, w.range), fast = w.sp === 'tieu' ? 560 : w.sp === 'dep' ? 330 : 270, T = D / fast, gr = w.sp === 'tieu' ? 60 : VK_G, tz = owner === 'player' && !from ? (P.ez || groundZ(x, y)) + (w.sp === 'tieu' || w.sp === 'dep' ? AIMPT.h : 0) : groundZ(x, y);
  vkProj(w.sp, x + ca * r, y + sa * r, z0, ca * fast + (from ? from.vx * 0.5 : 0), sa * fast + (from ? from.vy * 0.5 : 0), (tz - z0) / T + 0.5 * gr * T, w, owner, { g: gr, from }); sfxSwing(x, y);
}
// everybody within R: f(who, kind, dx, dy, d)
function vkEach(x, y, R, f) {
  const go = (L, kind, ok) => { for (const e of L.slice()) { if (!ok(e)) continue; const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy); if (d < R) f(e, kind, dx, dy, d); } };
  go(zombies, 'zombie', e => e.state !== 'dead'); go(cops, 'cop', e => e.state !== 'down'); go(gangers, 'ally', e => e.state !== 'down' && !friendlyCrew(e.crew) && (!e.inCar || e.inCar.biker)); go(raiders, 'ally', e => e.state !== 'down' && !e.inCar); go(peds, 'ped', e => e.state !== 'down'); if (NET.room) go([...NET.remotes.values()], 'remote', e => e.mode === 'f' && !e.down);
}
function vkHurt(e, kind, dmg, dx, dy, owner) {
  const me = owner === 'player'; MELEE_NOW = true; try {
    if (kind === 'zombie') hurtZombie(e, dmg, dx, dy, me); else if (kind === 'cop') hurtCop(e, dmg, dx, dy, me); else if (kind === 'ally') gangHurt(e, dmg, dx, dy, owner); else if (kind === 'ped') { knockPed(e, null, dx, dy, Math.min(240, 60 + dmg)); e.downT = rr(6, 9); if (me) crime('shootped'); } else if (kind === 'remote' && me) netHit(e.peer, Math.min(60, dmg * 0.4));
  } finally { MELEE_NOW = false; }
}
function vkIgnite(e, kind, owner) { if (kind === 'remote' || e.burnT > G.t + 1.5) return; if (!(e.burnT > G.t)) { e.burnN = G.t + 0.4; VK.burnt++; if (!VK.burn) VK.burn = []; VK.burn.push([e, kind, owner]); } e.burnT = G.t + 3; }
function vkBoom(x, y, dmg, R, owner) {
  VK.booms++; const me = owner === 'player'; vkEach(x, y, R, (e, kind, dx, dy, d) => vkHurt(e, kind, dmg * (1 - d / R * 0.7), dx / (d || 1), dy / (d || 1), owner)); blastAt(x, y); if (me) { crime('gunfire'); netExplosion(x, y); } panicAround(x, y, 700); zombieHear(x, y, 1300); G.fightT = G.t + 6;
}
function vkFireAt(x, y, r, t, owner) { const f = VK.fires.find(q => dist2(q.x, q.y, x, y) < 14 * 14); if (f) { f.t = Math.max(f.t, t); f.r = Math.max(f.r, r); return; } VK.fires.push({ x, y, r, t, n: 0, owner, z: vkFloor(x, y, 1e3) }); if (VK.fires.length > 14) VK.fires.shift(); if (r > 20) stain(x, y, r * 1.1, 'scorch'); }
const vkSmoked = (x, y) => VK.smoke.some(s => dist2(s.x, s.y, x, y) < s.r * s.r);
// the end of a flight. hit: rayHit's answer or null
function vkLand(p, hit, dx, dy) {
  const x = hit ? hit.x : p.x, y = hit ? hit.y : p.y, k = p.k; HITBY = p.by || null;
  if (k === 'rocket' || k === 'nade') vkBoom(x, y, p.w.dmg, k === 'rocket' ? 120 : 95, p.owner);
  else if (k === 'gren') vkBoom(x, y, p.w.dmg, 100, p.owner);
  else if (k === 'fw') { TET_FW.shells.push({ x, y, h: 0, H: Math.max(12, p.z), T: 1, t: 0, c: p.c, c2: pick(FW_COL), k: Math.floor(Math.random() * 4), R: rr(48, 70), s: Math.floor(Math.random() * 1e6), on: true }); tetBoom(x, y, false); G.flash = Math.max(G.flash || 0, 0.05); vkEach(x, y, 46, (e, kind, ex, ey, d) => { vkHurt(e, kind, p.w.dmg, ex / (d || 1), ey / (d || 1), p.owner); vkIgnite(e, kind, p.owner); }); }
  else if (k === 'molo') { sfxGlass(x, y); if (hit) applyHit(hit, p.w.dmg, dx, dy, p.owner); vkFireAt(x, y, 42, 8, p.owner); for (let j = 0; j < 14; j++) { const a = Math.random() * TAU, s = rr(40, 130); vkFlame(x, y, p.z + 2, Math.cos(a) * s, Math.sin(a) * s, rr(0.3, 0.6), rr(4, 9), rr(10, 40)); } nz(0.7, 600, 0.35 * vol(x, y), 'lowpass', 0, spat(x, y)); vkEach(x, y, 40, (e, kind) => vkIgnite(e, kind, p.owner)); panicAround(x, y, 320); if (p.owner === 'player') crime('gunfire'); }
  else {   // a bolt, a dart, a slipper: strikes, then lies there to be picked up
    if (hit) { applyHit(hit, p.w.dmg, dx, dy, p.owner); if (k === 'dep') { vkThud('bop', x, y); floatText(x, y, 'BỐP!', '#ffe08a'); } else sfxSlash(x, y); } else { nz(0.04, 1500, 0.16 * vol(x, y), 'bandpass', 2, spat(x, y)); puff(x, y, '#b9b2a4'); }
    if (p.owner === 'player' && (k !== 'bolt' || Math.random() < 0.7) && seaD(x, y) < 2) { const b = hit ? 10 : 3, X = x - dx * b, Y = y - dy * b; VK.lost.push({ k: k === 'bolt' ? 'crossbow' : k === 'tieu' ? 'dart' : 'dep', x: X, y: Y, z: vkFloor(X, Y, p.z + 8), a: Math.atan2(dy, dx), t: 45 }); if (VK.lost.length > 30) VK.lost.shift(); }
  }
  HITBY = null;
}
function vkFlyStep(p, dt) {
  p.t += dt; if (p.k === 'rocket') { p.sp = Math.min(780, p.sp + 900 * dt); p.vx = p.dx * p.sp; p.vy = p.dy * p.sp; p.vz = p.dz * p.sp; }
  const px = p.x, py = p.y; p.vz -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const st = Math.hypot(p.x - px, p.y - py), dx = st ? (p.x - px) / st : 0, dy = st ? (p.y - py) / st : 0, fl = vkFloor(p.x, p.y, p.z), fuse = p.k === 'gren' || p.k === 'khoi', wall = p.z < heightAt(p.x, p.y) - 1 || (p.z - fl < 30 && solidAt(p.x, p.y, true)) || (st && ciWallT(px, py, dx, dy, st) < st);
  if (!fuse) {
    let hit = null; if (st && p.z - fl < 24) { if (p.by && p.by.crew) GANG.shooter = p.by.crew; hit = rayHit(px, py, dx, dy, st, p.owner); if (hit && (hit.ent === p.from || hit.ent === p.by || (hit.kind === 'veh' && p.z - fl > vehTop(hit.ent) + 2))) hit = null; } if (hit) { vkLand(p, hit, dx, dy); return true; }
    if (wall || p.z <= fl + 0.4) { if (wall) { p.x = px; p.y = py; } p.z = Math.max(p.z, fl + 0.4); vkLand(p, null, dx, dy); return true; }
    if (p.k === 'fw' && p.t > p.life || p.t > (p.k === 'rocket' ? 2.2 : 4)) { vkLand(p, null, dx, dy); return true; }
    if (p.k === 'rocket' || p.k === 'fw') { vkPuff(px, py, p.z, rr(-6, 6), rr(-6, 6), rr(0.5, 0.9), p.k === 'fw' ? 1.6 : rr(2.4, 4)); vkFlame(px, py, p.z, 0, 0, 0.12, p.k === 'fw' ? 3 : 6); } return false;
  }
  // a hand grenade bounces and rolls until its fuse is through
  if (wall) { p.x = px; p.y = py; p.vx *= -0.35; p.vy *= -0.35; tone(700, 0.04, 0.1 * vol(px, py), 'triangle', 0, 500, spat(px, py)); } if (p.z <= fl + 1) { p.z = fl + 1; if (p.vz < -30) { tone(620, 0.05, 0.12 * vol(p.x, p.y), 'triangle', 0, 420, spat(p.x, p.y)); p.vz *= -0.34; } else p.vz = 0; p.vx *= 0.62; p.vy *= 0.62; if (Math.hypot(p.vx, p.vy) < 6) p.vx = p.vy = 0; }
  if (p.k === 'gren' && p.t > 2.3) { vkLand(p, null, dx, dy); return true; } if (p.k === 'khoi' && p.t > 1.3) { VK.smoke.push({ x: p.x, y: p.y, r: 10, t: 15 }); nz(1.6, 3200, 0.3 * vol(p.x, p.y), 'highpass', 0, spat(p.x, p.y)); if (VK.smoke.length > 5) VK.smoke.shift(); panicAround(p.x, p.y, 200); return true; } return false;
}
function vkTick(dt) {
  for (let k = VK.fly.length - 1; k >= 0; k--) { const p = VK.fly[k]; if (vkFlyStep(p, dt)) { const i = VK.fly.indexOf(p); if (i >= 0) VK.fly.splice(i, 1); } }
  for (let k = VK.fires.length - 1; k >= 0; k--) { const f = VK.fires[k]; f.t -= dt; if (f.t <= 0) { VK.fires.splice(k, 1); continue; } const K = Math.min(1, f.t / 2), near = inView(f.x, f.y, 80); if (near && Math.random() < dt * (LOWEND ? 22 : 44) * (f.r / 40)) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * f.r * 0.85; vkFlame(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q, f.z + rr(2, 5), rr(-6, 6), rr(-6, 6), rr(0.4, 0.8), rr(5, 10) * (0.5 + K * 0.5), rr(16, 34)); if (Math.random() < 0.18) vkPuff(f.x, f.y, f.z + 12, rr(-8, 8), rr(-8, 8), rr(1, 1.8), rr(4, 7), 22); }
    if ((f.n -= dt) <= 0) { f.n = 0.4; vkEach(f.x, f.y, f.r, (e, kind, dx, dy, d) => { vkHurt(e, kind, 7, dx / (d || 1), dy / (d || 1), f.owner); vkIgnite(e, kind, f.owner); }); if (P.active && !P.car && P.downT <= 0 && dist2(P.x, P.y, f.x, f.y) < f.r * f.r && Math.abs((P.ez || 0) - f.z) < 20) hurtPlayer(7, null); for (const v of vehicles) if (!v.wreck && dist2(v.x, v.y, f.x, f.y) < (f.r + 14) ** 2) damageVehicle(v, 3, null); if (near && Math.random() < 0.4) nz(0.4, 500, 0.08 * vol(f.x, f.y), 'lowpass', 0, spat(f.x, f.y)); } }
  if (VK.burn) for (let k = VK.burn.length - 1; k >= 0; k--) { const [e, kind, owner] = VK.burn[k]; if (!(e.burnT > G.t) || e.gone || e.state === 'dead' || (kind !== 'ped' && e.state === 'down') || surfaceAt(e.x, e.y).k === 'water') { e.burnT = 0; VK.burn.splice(k, 1); continue; } if (inView(e.x, e.y, 30) && Math.random() < dt * 24) addPart('fire', e.x + rr(-3, 3), e.y + rr(-3, 3), rr(-5, 5), rr(-5, 5), rr(0.25, 0.5), rr(3, 5.5), { h: rr(3, 14), vh: rr(14, 28) }); if (G.t > e.burnN && kind !== 'ped') { e.burnN = G.t + 0.5; vkHurt(e, kind, 9, 0, 0, owner); } }
  for (let k = VK.smoke.length - 1; k >= 0; k--) { const s = VK.smoke[k]; s.t -= dt; if (s.t <= 0) { VK.smoke.splice(k, 1); continue; } s.r += (Math.min(78, s.t * 26) - s.r) * Math.min(1, dt * 0.9); }
  for (let k = VK.arcs.length - 1; k >= 0; k--) if ((VK.arcs[k].life -= dt) <= 0) VK.arcs.splice(k, 1);
  for (let k = VK.lost.length - 1; k >= 0; k--) { const q = VK.lost[k]; q.t -= dt; if (q.t <= 0) { VK.lost.splice(k, 1); continue; } if (P.active && !P.car && q.t < 44.4 && dist2(P.x, P.y, q.x, q.y) < 16 * 16 && Math.abs((P.ez || 0) - q.z) < 14) { P.ammo[q.k] = (P.ammo[q.k] || 0) + 1; VK.lost.splice(k, 1); sfxPickup(); } }
  for (const L of [gangers, raiders, cops]) for (const e of L) if (e.zapT > G.t) { e.vx *= 0.6; e.vy *= 0.6; e.fireCD = Math.max(e.fireCD || 0, 0.4); if (Math.random() < dt * 14 && inView(e.x, e.y, 20)) addPart('spark', e.x, e.y, rr(-30, 30), rr(-30, 30), 0.25, 1.2); }
  if (VK.holdT && G.t - VK.holdT > 0.32) { VK.holdT = 0; vkBag(); }
}

/* ---------- drawing ---------- */
function drawVuKhi() {
  const ba = QB.billA, bn = QB.billN;
  for (const p of VK.fly) { if (!inView(p.x, p.y, 30) && dist2(p.x, p.y, cam.x, cam.y) > 200 * 200) continue; const a = Math.atan2(p.vy, p.vx), pi = Math.atan2(p.vz, Math.hypot(p.vx, p.vy)); if (p.k === 'bolt' || p.k === 'tieu') instPush(IM.dart, p.x, p.z, p.y, a, pi, 0, p.k === 'bolt' ? 1.4 : 0.9, 1, 1, 1, 0.1); else if (p.k === 'rocket') { instPush(IM.dart, p.x, p.z, p.y, a, pi, 0, 2.6, 0.7, 0.9, 0.5, 0.2); qPush(ba, p.x, p.z, p.y, 26, ...atCell(AT.soft), 0, 1, 1, 0.6, 0.25, 0.8); } else if (p.k === 'fw') qPush(ba, p.x, p.z, p.y, 14, ...atCell(AT.spark), 0, 1, p.c[0] * 2, p.c[1] * 2, p.c[2] * 2, 1); else { const m = p.k === 'gren' || p.k === 'nade' ? IM.grenade : p.k === 'molo' ? IM.molotov : p.k === 'khoi' ? IM.smoke : IM.dep; instPush(m, p.x, p.z, p.y, a, p.t * (p.vx || p.vy ? 13 : 0) + p.r, 0, 0.7, 1, 1, 1, 0.05); if (p.k === 'molo') qPush(ba, p.x, p.z, p.y, 12, ...atCell(AT.fire), p.t * 9, 1, 1, 0.65, 0.25, 0.9); if (p.k === 'gren' && Math.sin(p.t * p.t * 14) > 0) qPush(ba, p.x, p.z + 1, p.y, 7, ...atCell(AT.soft), 0, 1, 1, 0.2, 0.12, 0.9); } }
  for (const q of VK.lost) if (inView(q.x, q.y, 20)) { instPush(IM[q.k === 'dep' ? 'dep' : 'dart'], q.x, q.z + 1, q.y, q.a, q.k === 'dep' ? 0 : -0.5, 0, 0.75, 1, 1, 1, 0.12); qPush(QB.decA, q.x, q.z + 0.7, q.y, 0, 20, 20, ...atCell(AT.ring), 1, 0.85, 0.5, 0.35 + 0.25 * Math.sin(G.t * 5)); }
  for (const f of VK.fires) if (inView(f.x, f.y, 100)) { const K = Math.min(1, f.t / 1.5), fl = fireFlicker(f.x); qPush(QB.decA, f.x, f.z + 0.9, f.y, 0, f.r * 5, f.r * 5, ...atCell(AT.soft), 1, 0.5, 0.18, (0.25 + R3.night * 0.5) * K * fl); }
  for (const s of VK.smoke) { if (!inView(s.x, s.y, 120)) continue; const n = LOWEND ? 12 : 26, al = clamp(s.t / 3, 0, 1) * 0.6, c = 0.82 * (1 - R3.night * 0.6), z = vkFloor(s.x, s.y, 1e3); for (let k = 0; k < n; k++) { const a = k * 2.4 + G.t * 0.06 * (k % 2 ? 1 : -1), q = Math.sqrt((k + 0.5) / n) * s.r * 0.8; qPush(bn, s.x + Math.cos(a) * q, z + 8 + (k * 7 % 22) + Math.sin(G.t * 0.7 + k) * 3, s.y + Math.sin(a) * q, 34 + (k * 13 % 20), ...atCell(AT.smoke), k + G.t * 0.1, 1, c, c, c * 1.03, al); } }
  for (const r of VK.arcs) { const n = 7, z = r.z; let a = [r.x0, z, r.y0]; for (let k = 1; k <= n; k++) { const u = k / n, w = k === n ? 0 : 5, b = [lerp(r.x0, r.x1, u) + rr(-w, w), z + rr(-w, w) * 0.7, lerp(r.y0, r.y1, u) + rr(-w, w)]; qPush(QB.beam, a[0], a[1], a[2], 1.5, b[0], b[1], b[2], AT.beam, 0.5, 0.8, 1, Math.min(1, r.life * 6)); a = b; } qPush(ba, r.x1, z, r.y1, 24, ...atCell(AT.soft), 0, 1, 0.4, 0.7, 1, r.life * 3); }
  // where a thrown thing will come down
  const w = WEAP[P.weapon]; if (w.sp && w.throw && P.aiming && !P.car && P.active && G.state === 'play') { const d = clamp(dist(P.x, P.y, AIMPT.x, AIMPT.y), 30, w.range), x = P.x + Math.cos(P.aim) * d, y = P.y + Math.sin(P.aim) * d, R = w.sp === 'gren' ? 100 : w.sp === 'molo' ? 42 : w.sp === 'khoi' ? 70 : 10; qPush(QB.decA, x, vkFloor(x, y, (P.ez || 0) + 6) + 1, y, 0, R * 2, R * 2, ...atCell(AT.thin), 1, 0.75, 0.35, 0.55); }
}
// the scope: a round sight in the dark, with thin lines (3d-view.js, before the crosshair)
function vkScope(c) {
  VK.z += ((vkZoomed() ? 1 : 0) - VK.z) * 0.3; if (VK.z < 0.05) return false; const x = AIMPT.sx || VW / 2, y = AIMPT.sy || VH / 2, R = Math.min(VW, VH) * 0.42; c.save(); c.globalAlpha = Math.min(1, VK.z * 1.2); c.fillStyle = 'rgba(4,6,8,0.93)'; c.beginPath(); c.rect(0, 0, VW, VH); c.arc(x, y, R, 0, TAU, true); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.95)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - R, y); c.lineTo(x + R, y); c.moveTo(x, y - R); c.lineTo(x, y + R); for (let k = 1; k < 5; k++) { c.moveTo(x - 6, y + k * R * 0.14); c.lineTo(x + 6, y + k * R * 0.14); } c.stroke(); c.fillStyle = P.lock ? '#ff3b4a' : '#ff6a4a'; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); const d = Math.round(dist(P.x, P.y, AIMPT.x, AIMPT.y) / 10); c.fillStyle = '#d8f0c8'; c.font = '700 13px sans-serif'; c.textAlign = 'left'; c.fillText(d + ' m', x + R * 0.42, y + R * 0.5); c.restore(); return true;
}

/* ---------- the bag: hold Tab (or ĐỔI) to choose by name ---------- */
function vkKeyDown() { cycleWeapon(1); VK.holdT = G.t || 0.001; }
function vkKeyUp() { VK.holdT = 0; }
function vkBag() { if (G.state !== 'play' || !P.active || G.over || CUT.on) return; let n = 0; for (const k of WORDER) if (P.ammo[k] > 0) n++; if (n < 3) return; SHOP.open = { kind: 'bag', name: 'TÚI VŨ KHÍ', col: '#ffd34d' }; G.state = 'shop'; releaseInputs(); showScreen('shopScreen', true); shopRender(); }
// fills #shopList for the bag; true when it did. The gun shop only gets its shelves' names (vkShelves)
function vkBagList(S, list) {
  const el = id => document.getElementById(id), lv = el('shopLeave'); lv.textContent = S.kind === 'bag' ? 'ĐÓNG' : 'RA KHỎI CỬA HÀNG'; list.classList.toggle('vk', S.kind !== 'car'); if (S.kind !== 'bag') return false;
  el('shopWho').textContent = 'CHỌN VŨ KHÍ'; el('shopInfo').textContent = 'Bấm vào món muốn cầm.';
  for (const [t, L] of VK_SHELF) { const own = L.filter(k => k === 'fist' || P.ammo[k] > 0); if (!own.length) continue; vkHead(list, t); for (const k of own) { const b = document.createElement('button'), w = WEAP[k]; b.className = 'btn ghost' + (k === P.weapon ? ' on' : ''); b.textContent = w.name.toUpperCase() + (w.melee ? '' : ' · ' + P.ammo[k]); b.addEventListener('click', () => { P.weapon = k; sfxCock(); closeShop(); }); list.append(b); } } return true;
}
function vkHead(list, t) { const h = document.createElement('div'); h.className = 'vkh'; h.textContent = t; list.append(h); }
function vkShelf(list, k) { const s = k === 'armor' ? ['ĐỒ MẶC'] : VK_SHELF.find(q => q[1].find(j => j !== 'fist') === k); if (s) vkHead(list, s[0]); }
