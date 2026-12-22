'use strict';
/* =====================================================================
   Đồ bày trong biệt thự (người dùng yêu cầu): tranh, bộ đèn, bể cá, bàn bi-a đánh được. Mua ở bảng màu (btDecoMenu
   của 6zw-bietthu.js). V.item = [tranh 0..3, màu đèn 0..4, bể cá 0/1, bàn bi-a 0/1]; 0 là chưa có.
   Bi-a (BI): bi trắng và 9 bi màu, xoay góc nhìn để ngắm, G để lấy lực, G lần nữa để đánh. Đấu ai được 5 bi trước
   thì thắng, hoặc tập một mình. Tọa độ trên bàn tính từ tâm bàn, theo trục x, y của thế giới.
   ===================================================================== */
const BD_ITEM = [
  { name: 'Tranh treo tường', cost: 30000, kinds: ['Vịnh biển', 'Ruộng bậc thang', 'Hoa sen'] },
  { name: 'Bộ đèn', cost: 40000, kinds: ['Vàng ấm', 'Trắng', 'Tím', 'Xanh biển'], col: [[1, 0.78, 0.45], [1, 0.97, 0.9], [0.75, 0.42, 1], [0.35, 0.7, 1]] },
  { name: 'Bể cá', cost: 60000 }, { name: 'Bàn bi-a', cost: 120000 },
];
const BD = { fedT: 0, fishK: 0 };
const BI = { on: false, V: null, b: [], turn: 0, sc: [0, 0], st: 'aim', t: 0, solo: false, bet: 0, shots: 0, best: 0, pot: [], rack: 0, look: null, name: '', per: [0, 0], phase: [0, 0], eye: null, tgt: null, wait: 0, walk: 0, day: 0, won: 0, ai: null, hx: 12, hy: 6, r: 0.42, y: 8.2 };
const BI_COL = ['#f6f2e6', '#e8b820', '#2456b8', '#c8281e', '#5a2c86', '#e0701c', '#1c7a46', '#7c1e24', '#1c1c20', '#e88ab0'];
const BI_POT = [[-12, -6], [12, -6], [-12, 6], [12, 6], [0, -6.6], [0, 6.6]];

/* ---------- the meshes (made with those of the doors, btMeshes) ---------- */
function bdMeshes() {
  const C = KMC, mk = (k, n, f) => { const g = new Geo(); f(g); IM[k] = glInst(g, n); }, bx = (g, a, b, c, d, e, f, col) => g.box(a, b, c, d, e, f, col, col, true), felt = KC('#1f7a4a', 20), wood = KC('#5a2f1a', 10), hole = [0.03, 0.03, 0.03, 20];
  mk('bdTable', 3, g => {
    for (const x of [-10.5, 10.5]) for (const z of [-4.6, 4.6]) bx(g, x - 1.1, 0.4, z - 1.1, x + 1.1, 6, z + 1.1, wood); bx(g, -12.4, 5.6, -6.4, 12.4, 7.6, 6.4, wood); bx(g, -12.2, 7.6, -6.2, 12.2, 8.2, 6.2, felt);
    for (const s of [-1, 1]) { for (const k of [-1, 1]) { bx(g, k * 6 - 5.1, 7.6, s * 6.5 - 0.5, k * 6 + 5.1, 8.9, s * 6.5 + 0.5, felt); bx(g, k * 6.5 - 6.5, 7.4, s * 7.2 - 0.4, k * 6.5 + 6.5, 9, s * 7.2 + 0.4, wood); } bx(g, s * 12.5 - 0.5, 7.6, -5.1, s * 12.5 + 0.5, 8.9, 5.1, felt); bx(g, s * 13.2 - 0.4, 7.4, -7.6, s * 13.2 + 0.4, 9, 7.6, wood); }
    for (const [x, z] of BI_POT) { g.cyl(x * 1.02, z * (x ? 1.03 : 1), 8.1, 8.26, 0.95, 12, hole, hole); }
  });
  mk('bdBall', 40, g => kEll(g, 0, 0, 0, BI.r, BI.r, BI.r, C.white, 14, 10)); mk('bdCue', 4, g => { sBeam(g, [-14, 0, 0], [-5, 0, 0], 0.34, KC('#3a1d10', 18)); sBeam(g, [-5, 0, 0], [0, 0, 0], 0.22, KC('#d9b07a', 20)); });
  mk('bdLamp', 6, g => { g.cyl(0, 0, 0.4, 1, 2, 12, C.gold, C.gold); g.cyl(0, 0, 1, 15, 0.25, 6, C.gold, C.gold); }); mk('bdShade', 14, g => { g.cyl(0, 0, -2, 2, 2.3, 14, C.white, C.white); });
  mk('bdPend', 8, g => { g.cyl(0, 0, 22, 33, 0.14, 6, C.black, C.black); });
  mk('bdTank', 3, g => {
    bx(g, -9, 0.4, -2.8, 9, 6, 2.8, wood); bx(g, -9, 6, -2.8, 9, 6.5, 2.8, C.black); bx(g, -8.8, 6.5, -2.6, 8.8, 7.2, 2.6, KC('#d9c08a', 5)); for (const x of [-9, 8.7]) for (const z of [-2.8, 2.5]) bx(g, x, 6.5, z, x + 0.3, 15, z + 0.3, C.steel);
    for (const [a, b, c, d] of [[-9, -2.8, 9, -2.5], [-9, 2.5, 9, 2.8], [-9, -2.8, -8.7, 2.8], [8.7, -2.8, 9, 2.8]]) bx(g, a, 14.7, b, c, 15, d, C.steel); const r = mulberry32(77);
    for (let k = 0; k < 9; k++) { const x = -8 + k * 2, h = 2 + r() * 4, z = -1.6 + r() * 1.6; for (let j = 0; j < 4; j++) bx(g, x + Math.sin(j) * 0.4, 7.2 + h * j / 4, z, x + 0.35 + Math.sin(j) * 0.4, 7.2 + h * (j + 1) / 4, z + 0.3, KC(k % 3 ? '#3f8f4a' : '#b0486a', 4)); } kEll(g, 4.6, 7.6, 0.4, 1.7, 1.1, 1.2, C.gray, 9, 6); kEll(g, -5, 7.4, 0.8, 1.2, 0.8, 0.9, KC('#7a6a5a', 7), 9, 6);
  });
  mk('bdWater', 3, g => { bx(g, -8.7, 7.2, -2.5, 8.7, 14.2, -2.3, [0.16, 0.5, 0.72, 20]); }); mk('bdFish', 24, g => { kEll(g, 0, 0, 0, 0.85, 0.5, 0.28, C.white, 10, 6); for (const s of [1, -1]) g.tri([-0.7, 0, 0.02 * s], [-1.6, 0.55, 0.02 * s], [-1.6, -0.55, 0.02 * s], C.white, [0, 0, s]); });
  // the pictures: 14 x 9, facing +z, drawn with flat shapes
  const pic = f => g => { bx(g, -7.6, -5.1, -0.3, 7.6, 5.1, 0, KC('#6b4423', 10)); const P = (pts, col, z) => { for (let i = 1; i + 1 < pts.length; i++) g.tri([...pts[0], z], [...pts[i], z], [...pts[i + 1], z], col, [0, 0, 1]); }, R = (a, b, c, d, col, z) => P([[a, b], [c, b], [c, d], [a, d]], col, z); f(P, R, c => KC(c, 20)); };
  mk('bdPic1', 9, pic((P, R, c) => { R(-7, -4.5, 7, 4.5, c('#f3b27a'), 0.02); R(-7, 1.8, 7, 4.5, c('#7fb2d8'), 0.03); R(-7, -4.5, 7, -0.6, c('#2d7f96'), 0.04); for (const [x, w, h, k] of [[-5, 2, 3.4, '#5d7f73'], [-1.8, 1.3, 2.4, '#7d9a90'], [1.4, 1.7, 4.2, '#46685c'], [5, 1.8, 2.9, '#6a8a7e']]) P([[x - w, -0.7], [x + w, -0.7], [x + w * 0.8, h * 0.5], [x + w * 0.2, h], [x - w * 0.5, h * 0.8], [x - w * 0.9, h * 0.3]], c(k), 0.06); P([[-1.6, -2.6], [1.2, -2.6], [1.7, -1.9], [-2, -1.9]], c('#4a2a18'), 0.08); P([[-1.2, -1.8], [1, -1.8], [0.4, 0.6], [-0.7, 0.9]], c('#b8321f'), 0.09); }));
  mk('bdPic2', 9, pic((P, R, c) => { R(-7, -4.5, 7, 4.5, c('#a9d0e4'), 0.02); P([[-7, 0], [7, 0], [7, 2], [4, 3.6], [1, 1.6], [-3, 3.9], [-7, 1.4]], c('#5f8a86'), 0.03); for (let k = 0; k < 8; k++) { const y = 1 - k * 0.72, pts = [[-7, -4.5], [7, -4.5]]; for (let j = 0; j <= 10; j++) pts.push([7 - j * 1.4, y + Math.sin(j * 0.7 + k * 0.5) * 0.45]); P(pts, c(['#d9b53c', '#8fae3a', '#e6c95a', '#6f9a34'][k % 4]), 0.04 + k * 0.01); } P([[2.4, -1.9], [4.6, -1.9], [4.6, -0.9], [3.5, 0], [2.4, -0.9]], c('#7a4a28'), 0.14); }));
  mk('bdPic3', 9, pic((P, R, c) => { const E = (x, y, a, b, q, col, z) => { const p = []; for (let i = 0; i < 14; i++) { const t = i / 14 * TAU, u = Math.cos(t) * a, v = Math.sin(t) * b; p.push([x + u * Math.cos(q) - v * Math.sin(q), y + u * Math.sin(q) + v * Math.cos(q)]); } P(p, c(col), z); }; R(-7, -4.5, 7, 4.5, c('#20443c'), 0.02); for (const [x, y, a] of [[-4.6, -2.6, 2.2], [4.4, -2.9, 2.3], [0.4, -3.6, 1.8]]) E(x, y, a, 0.8, 0.05, '#4a8a52', 0.03); for (const [x, y, s] of [[-2.2, 0.6, 1], [3.4, 1.4, 0.75]]) { R(x - 0.1, -4, x + 0.1, y - 0.6, c('#5f9a5a'), 0.04); for (let k = 0; k < 7; k++) { const q = Math.PI * (0.1 + k * 0.8 / 6); E(x + Math.cos(q) * 1.1 * s, y + Math.sin(q) * 1.1 * s, 1.3 * s, 0.48 * s, q, k % 2 ? '#f0a8c0' : '#e27a9e', 0.05 + (k % 2) * 0.02); } E(x, y + 0.2, 0.5 * s, 0.35 * s, 0, '#f2cf5a', 0.09); } }));
}
const biC = V => [btX(V, 88), btZ(V, V.e0 + 30)];
function bdAng(nx, ny) { return Math.atan2(-nx, ny); }   // turns a mesh that faces +z to face (nx, ny)
function drawNoiThat(V) {
  const I = V.item, f = -V.dir, W = 1, su = V.mir ? -1 : 1, near = dist2(cam.x, cam.y, V.H.cx, V.H.cy) < 420 * 420, night = R3.night, lit = I[1] ? night * 0.3 : 0; if (!near) return;
  if (I[0]) { const m = IM['bdPic' + I[0]], n2 = IM['bdPic' + (I[0] % 3 + 1)]; instPush(m, btX(V, 33), 24, btZ(V, V.e0 + 61.6), bdAng(0, f), 0, 0, 1, W, W, W, lit); instPush(n2, btX(V, 65.6), 17, btZ(V, V.e0 + 78), bdAng(-su, 0), 0, 0, 1, W, W, W, lit); instPush(m, btX(V, 67.7), 17, btZ(V, V.e0 + 84), bdAng(su, 0), 0, 0, 1, W, W, W, lit); }
  if (I[1]) {
    const c = BD_ITEM[1].col[I[1] - 1], e = 0.5 + night * 0.7, put = (u, a, y) => { const x = btX(V, u), z = btZ(V, V.e0 + a); instPush(IM.bdShade, x, y, z, 0, 0, 0, 1, c[0], c[1], c[2], e); if (night > 0.03) qPush(QB.decA, x, 0.75, z, 0, 38, 38, ...atCell(AT.pool), c[0], c[1], c[2], 0.16 * night); };
    for (const [u, a] of [[54, 11], [104, 57]]) { instPush(IM.bdLamp, btX(V, u), 0, btZ(V, V.e0 + a), 0, 0, 0, 1, 1, 1, 1, 0); put(u, a, 16); } for (const u of [86, 98]) { instPush(IM.bdPend, btX(V, u), 0, btZ(V, V.e0 + 81), 0, 0, 0, 1, 1, 1, 1, 0); put(u, 81, 21); }
  }
  if (I[2]) {
    const x = btX(V, 33), z = btZ(V, V.e0 + 59), a = bdAng(0, f); instPush(IM.bdTank, x, 0, z, a, 0, 0, 1, 1, 1, 1, night * 0.25); instPush(IM.bdWater, x, 0, z, a, 0, 0, 1, 1, 1, 1, 0.55);
    const fed = BD.fishK, ca = Math.cos(a), sa = Math.sin(a), cols = [[1, 0.45, 0.08], [0.95, 0.85, 0.25], [1, 0.3, 0.2], [0.35, 0.6, 1], [0.95, 0.95, 0.95], [1, 0.55, 0.15], [0.7, 0.4, 0.95]];
    for (let k = 0; k < 7; k++) { const w = 0.28 + k * 0.05, t = G.t * w * (1 + fed) + k * 2.1, lx = Math.sin(t) * lerp(7, 2.4, fed), ly = lerp(9 + (k % 4) * 1.25 + Math.sin(t * 1.7) * 0.4, 13 + Math.sin(t * 5) * 0.4, fed), lz = 0.4 + Math.sin(t * 1.3 + k) * 1.1; instPush(IM.bdFish, x + ca * lx - sa * lz, ly, z + sa * lx + ca * lz, a + (Math.cos(t) > 0 ? 0 : Math.PI), 0, 0, 1, ...cols[k], 0.15 + night * 0.4); }
  }
  if (I[3]) {
    const [cx, cy] = biC(V), on = BI.on && BI.V === V; instPush(IM.bdTable, cx, 0, cy, 0, 0, 0, 1, 1, 1, 1, I[1] ? night * 0.3 : 0);
    const L = on ? BI.b : biRack(); for (const b of L) if (!b.in) { const c = rgb01(BI_COL[b.n]); instPush(IM.bdBall, cx + b.x, BI.y + BI.r, cy + b.y, 0, 0, 0, 1, c[0], c[1], c[2], 0.08); }
    if (on) biDraw(cx, cy);
  }
}
function bdSolids(V) {
  for (const o of V.itemS || []) btUnsolid(o); V.itemS = []; if (!V.own) return;
  const S = (u0, a0, u1, a1) => { const x = [btX(V, u0), btX(V, u1)].sort((p, q) => p - q), y = [btZ(V, V.e0 + a0), btZ(V, V.e0 + a1)].sort((p, q) => p - q); V.itemS.push(addSolid(x[0], y[0], x[1], y[1], false)); };
  if (V.item[2]) S(24, 56.2, 42, 62); if (V.item[3]) S(74.4, 22.4, 101.6, 37.6);
}
function bdMenu(V) {
  storyChoice('MUA ĐỒ BÀY NHÀ', 'Tiền của anh: ' + fmtMoney(G.money), BD_ITEM.map((q, j) => q.name + (V.item[j] ? q.kinds ? ': ' + q.kinds[V.item[j] - 1] + ' · đổi kiểu' : ' · đã có' : ' (' + fmtMoney(q.cost) + ')')).concat('Quay lại'), j => {
    const q = BD_ITEM[j]; if (!q) { btDecoMenu(V); return; }
    if (q.kinds) storyChoice(q.name.toUpperCase(), V.item[j] ? 'Đổi kiểu không mất tiền' : 'Giá ' + fmtMoney(q.cost), q.kinds.concat('Thôi'), k => { if (k < q.kinds.length) bdBuy(V, j, k + 1); bdMenu(V); }); else { bdBuy(V, j, 1); bdMenu(V); }
  });
}
function bdBuy(V, j, k) {
  if (V.item[j] === k) { toast('Nhà anh có rồi'); return false; } if (!V.item[j]) { if (!clPay(BD_ITEM[j].cost)) return false; G.dispMoney = G.money; sfxCash(); xpGain(30, 'sắm đồ cho nhà'); }
  V.item[j] = k; bdSolids(V); toast(BD_ITEM[j].name + (BD_ITEM[j].kinds ? ': ' + BD_ITEM[j].kinds[k - 1].toLowerCase() : ' đã kê trong phòng khách')); save(); return true;
}
function bdFeed() { BD.fedT = 8; toast('Đàn cá tranh nhau ăn'); if (AU.ctx) for (let k = 0; k < 4; k++) tone(500 + k * 130, 0.08, 0.04, 'sine', now0() + k * 0.12, 900); }

/* ---------- billiards ---------- */
function biRack() { if (BI.rackL) return BI.rackL; const L = [{ n: 0, x: -6, y: 0, vx: 0, vy: 0, in: false }]; let n = 1; for (const [c, k] of [[0, 1], [1, 2], [2, 3], [3, 2], [4, 1]]) for (let j = 0; j < k; j++) L.push({ n: n++, x: 4.4 + c * 0.76, y: (j - (k - 1) / 2) * 0.88, vx: 0, vy: 0, in: false }); return BI.rackL = L; }
function biMenu(V) {
  const d = dlyToday(); if (BI.day !== d) { BI.day = d; BI.won = 0; } const bet = 20000, foe = myGang() ? 'Đàn em' : 'Anh hàng xóm';
  storyChoice('BÀN BI-A', 'Ai đưa 5 bi xuống lỗ trước thì thắng' + (BI.best ? ' · kỷ lục dọn bàn: ' + BI.best + ' gậy' : ''), ['Đấu ăn ' + fmtMoney(bet) + ' với ' + foe.toLowerCase(), 'Đấu cho vui', 'Tập một mình: dọn sạch bàn', 'Thôi'], i => {
    if (i > 2) return; if (i === 0) { if (BI.won >= 3) { toast('Hôm nay không ai dám cược với anh nữa'); i = 1; } else if (G.money < bet) { toast('Không đủ tiền cược'); i = 1; } } biStart(V, i === 2, i === 0 ? bet : 0, foe);
  });
}
function biStart(V, solo, bet, name) {
  const [cx, cy] = biC(V), g = myGang(); Object.assign(BI, { on: true, V, b: biRack().map(b => Object.assign({}, b)), turn: 0, sc: [0, 0], st: 'aim', t: 0, solo, bet, shots: 0, pot: [], name: name || '', wait: 0, walk: 0, eye: null, tgt: null, ai: null });
  BI.look = g ? gangLook(g) : { shirt: '#3a6a8a', pants: '#2c2f36', skin: SKINS[1], hair: HAIRS[0], hat: false }; BI.per = [biPer(-1, 0), biPer(1, 0)]; P.aiming = false; P.crouch = false; P.vx = P.vy = 0;
  CLP.sit = { V: V.H, home: true, bi: true, T: null, x: P.x, y: P.y, a: 0 }; CAM.yaw = 0; if (CAM.pitch < 0.3) CAM.pitch = 0.42; toast('Xoay góc nhìn để ngắm · ' + clKey().toLowerCase() + 'lấy lực, bấm lần nữa để đánh', 4.5); biStand(0, 1);
}
function biQuit(msg) {
  if (!BI.on) return; const V = BI.V; BI.on = false; BI.bet = 0; BI.walk = 0; CLP.sit = null; CLP.beer = 0; P.x = btX(V, 66); P.y = btZ(V, V.e0 + 42); P.vx = P.vy = 0; if (msg) toast(msg); CAM.userT = 0;
}
// the way round the table: a rectangle, s runs from 0 to 1 along it; where a ray from the middle meets it
const BI_W = 19.4, BI_H = 13.6, BI_L = 4 * (BI_W + BI_H);
function biPer(dx, dy, x, y) { x = x || 0; y = y || 0; let t = 1e9; if (dx) t = Math.min(t, ((dx > 0 ? BI_W : -BI_W) - x) / dx); if (dy) t = Math.min(t, ((dy > 0 ? BI_H : -BI_H) - y) / dy); const px = clamp(x + dx * t, -BI_W, BI_W), py = clamp(y + dy * t, -BI_H, BI_H); return Math.abs(py + BI_H) < 0.01 ? px + BI_W : Math.abs(px - BI_W) < 0.01 ? 2 * BI_W + py + BI_H : Math.abs(py - BI_H) < 0.01 ? 2 * BI_W + 2 * BI_H + BI_W - px : 4 * BI_W + 2 * BI_H + BI_H - py; }
function biPerXY(s) { s = ((s % BI_L) + BI_L) % BI_L; if (s < 2 * BI_W) return [s - BI_W, -BI_H]; s -= 2 * BI_W; if (s < 2 * BI_H) return [BI_W, s - BI_H]; s -= 2 * BI_H; if (s < 2 * BI_W) return [BI_W - s, BI_H]; return [-BI_W, BI_H - (s - 2 * BI_W)]; }
// player (0) or the other one (1) walks round to the place behind the white ball; a: the way of the shot
function biStand(k, dt, a) {
  const q = BI.b[0], w = a === undefined ? BI.per[k] : biPer(-Math.cos(a), -Math.sin(a), q.x, q.y), d = ((w - BI.per[k]) % BI_L + BI_L * 1.5) % BI_L - BI_L / 2, st = clamp(d, -46 * dt, 46 * dt); BI.per[k] += st; BI.phase[k] += Math.abs(st) * 0.17; BI.mv = BI.mv || [0, 0]; BI.mv[k] = Math.abs(st) > 0.05;
  if (k === 0) { const [x, y] = biPerXY(BI.per[0]), [cx, cy] = biC(BI.V), S = CLP.sit; if (S) { S.x = P.x = cx + x; S.y = P.y = cy + y; S.a = P.a = Math.atan2(q.y - y, q.x - x); } P.phase = BI.phase[0]; }
  return Math.abs(d) < 0.5;
}
const biPow = () => 0.5 - 0.5 * Math.cos(BI.t * 2.6);
function biHint() { return BI.st === 'end' ? clKey() + 'XEM KẾT QUẢ' : BI.turn ? 'LƯỢT CỦA ' + BI.name.toUpperCase() : BI.st === 'aim' ? 'XOAY ĐỂ NGẮM · ' + clKey() + 'LẤY LỰC · GIỮ ĐI ĐỂ THÔI' : BI.st === 'pow' ? clKey() + 'ĐÁNH!' : 'BI ĐANG LĂN'; }
function biAct() {
  if (BI.st === 'end') { biEnd(); return; } if (BI.turn) return; if (BI.st === 'aim') { BI.st = 'pow'; BI.t = 0; } else if (BI.st === 'pow') biShoot(CAM.yaw, 7 + 55 * biPow());
}
function biShoot(a, v) { const q = BI.b[0]; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; BI.st = 'roll'; BI.t = 0; BI.pot = []; BI.shots++; if (AU.ctx) nz(0.05, 1800, 0.12 + v * 0.004, 'bandpass', 2); }
const biMoving = () => BI.b.some(b => !b.in && (b.vx || b.vy));
function biClick(v) { if (AU.ctx && v > 1.5 && G.t - (BI.clk || 0) > 0.02) { BI.clk = G.t; tone(2300 + Math.random() * 300, 0.035, Math.min(0.14, v * 0.006), 'triangle'); } }
// one small step of the balls: rolling, cushions, pockets, balls against balls
function biStep(h) {
  const B = BI.b, r = BI.r, X = BI.hx - r, Y = BI.hy - r;
  for (const b of B) {
    if (b.in || !(b.vx || b.vy)) continue; const v = Math.hypot(b.vx, b.vy), n = v - 8.5 * h; if (n <= 0.12) { b.vx = b.vy = 0; continue; } b.vx *= n / v; b.vy *= n / v; b.x += b.vx * h; b.y += b.vy * h;
    let hole = false; for (let k = 0; k < 6; k++) { const p = BI_POT[k], d = Math.hypot(b.x - p[0], b.y - p[1]); if (d < 0.95) { b.in = true; b.vx = b.vy = 0; BI.pot.push(b.n); if (AU.ctx) nz(0.16, 340, 0.3); break; } if (d < 1.35) hole = true; } if (b.in || (hole && Math.abs(b.x) < BI.hx + 0.6 && Math.abs(b.y) < BI.hy + 0.8 && Math.abs(b.x) < 0.75)) continue;
    if (Math.abs(b.x) > X) { b.x = Math.sign(b.x) * X; if (b.x * b.vx > 0) { b.vx *= -0.78; biClick(Math.abs(b.vx) * 0.4); } } if (Math.abs(b.y) > Y) { b.y = Math.sign(b.y) * Y; if (b.y * b.vy > 0) { b.vy *= -0.78; biClick(Math.abs(b.vy) * 0.4); } }
  }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j]; if (a.in || b.in) continue; const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (2 * r - d) / 2 + 1e-5; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
    const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 0) { const k = v * 0.98; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; biClick(v); }
  }
}
// the balls have come to rest: what was made, whose turn is next, is it over
function biRest() {
  const q = BI.b[0], n = BI.pot.filter(k => k > 0).length, foul = q.in, T = BI.turn; BI.t = 0;
  if (foul) { q.in = false; q.x = -6; q.y = 0; q.vx = q.vy = 0; for (let k = 0; k < 40 && BI.b.some(b => b !== q && !b.in && Math.hypot(b.x - q.x, b.y - q.y) < 2 * BI.r + 0.05); k++) { q.y = (k % 2 ? 1 : -1) * Math.ceil((k + 1) / 2) * 0.45 % 5; q.x = -6 - Math.floor(k / 20); } }
  if (BI.solo) { BI.sc[0] += n; if (BI.sc[0] >= 9) { BI.st = 'end'; return; } if (foul) { BI.shots++; toast('Bi trắng rơi lỗ: phạt thêm 1 gậy'); } BI.st = 'aim'; return; }
  BI.sc[foul ? 1 - T : T] += n; if (BI.sc[0] >= 5 || BI.sc[1] >= 5) { BI.st = 'end'; return; }
  if (foul) toast((T ? BI.name : 'Anh') + ' đánh rơi bi trắng: mất lượt'); if (foul || !n) BI.turn = 1 - T; BI.st = BI.turn ? 'ai' : 'aim'; BI.ai = null;
}
function biEnd() {
  const solo = BI.solo, win = BI.sc[0] >= 5, bet = BI.bet, s = BI.shots; let t, sub;
  if (solo) { const rec = !BI.best || s < BI.best; if (rec) BI.best = s; t = 'SẠCH BÀN!'; sub = s + ' gậy' + (rec ? ' · kỷ lục mới' : ' · kỷ lục ' + BI.best); xpGain(rec ? 40 : 10, 'bi-a'); }
  else { t = win ? 'ANH THẮNG!' : BI.name.toUpperCase() + ' THẮNG'; sub = BI.sc[0] + ' - ' + BI.sc[1]; if (bet) { if (win) { G.money += bet; BI.won++; } else G.money = Math.max(0, G.money - bet); G.dispMoney = G.money; sfxCash(); sub += (win ? ' · +' : ' · −') + fmtMoney(bet); } if (win) xpGain(25, 'thắng bi-a'); }
  bigMsg(t, sub, solo || win ? 'good' : '', 3); biQuit(); save();
}
// the other one's shot: every ball and pocket, the straightest free one; not always true
const biFree = (x0, y0, x1, y1, a, b) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; return !BI.b.some(o => { if (o.in || o === a || o === b) return false; const t = clamp(((o.x - x0) * dx + (o.y - y0) * dy) / (L * L), 0, 1); return Math.hypot(x0 + dx * t - o.x, y0 + dy * t - o.y) < 2 * BI.r; }); };
function biPlan(err) {
  const q = BI.b[0]; let best = null; for (const b of BI.b) { if (b.in || b === q) continue; for (const [px, py] of BI_POT) { const d = Math.hypot(px - b.x, py - b.y) || 1, gx = b.x - (px - b.x) / d * 2 * BI.r, gy = b.y - (py - b.y) / d * 2 * BI.r, D = Math.hypot(gx - q.x, gy - q.y) || 1, cut = ((gx - q.x) * (px - b.x) + (gy - q.y) * (py - b.y)) / (D * d); if (cut < 0.3 || (px === 0 && Math.abs(py - b.y) / d < 0.6) || Math.abs(gx) > BI.hx - BI.r || Math.abs(gy) > BI.hy - BI.r) continue; if (!biFree(q.x, q.y, gx, gy, q, b) || !biFree(b.x, b.y, px, py, b, q)) continue; const s = cut * 2 - (d + D) / 26; if (!best || s > best.s) best = { s, a: Math.atan2(gy - q.y, gx - q.x), v: clamp(15 + (D + d / cut) * 1.35, 16, 48) }; } }
  if (!best) { let m = null; for (const b of BI.b) if (!b.in && b !== q) { const d = Math.hypot(b.x - q.x, b.y - q.y); if (!m || d < m.d) m = { d, b }; } best = { a: Math.atan2(m.b.y - q.y, m.b.x - q.x), v: 34 }; } if (BI.shots === 0) best.v = 60; best.a += err || 0; return best;
}
function biTick(dt) {
  if (BD.fedT > 0) BD.fedT -= dt; BD.fishK += ((BD.fedT > 0 ? 1 : 0) - BD.fishK) * Math.min(1, dt * 1.6); biHud(); if (!BI.on) return;
  if (!P.active || P.car || P.hp <= 0 || P.downT > 0 || G.over || ZG.on || !CLP.sit || !CLP.sit.bi || !BI.V.own) { biQuit(); return; } BI.t += dt;
  if (BI.st === 'roll') { let n = Math.ceil(dt * 420); const h = dt / n; while (n-- > 0) biStep(h); if (!biMoving() || BI.t > 14) { for (const b of BI.b) b.vx = b.vy = 0; if (BI.t > 0.5) biRest(); } }
  else if (BI.st === 'ai') { if (!BI.ai) BI.ai = biPlan((Math.random() + Math.random() + Math.random() - 1.5) * 0.024); if (biStand(1, dt, BI.ai.a) && BI.t > 1.6) biShoot(BI.ai.a, BI.ai.v); }
  if (!BI.turn && (BI.st === 'aim' || BI.st === 'pow')) biStand(0, dt * 3, CAM.yaw); else if (BI.on) { biStand(0, dt); } if (BI.st !== 'ai') biStand(1, dt);
  if (BI.st === 'end' && BI.t > 2.2) biEnd();
}
// walking keys held for a while: he leaves the table (a stray touch does not end the game)
function biWalk(moving, dt) { BI.walk = moving ? BI.walk + dt : 0; if (BI.walk > 0.8) { const b = BI.bet && BI.shots ? BI.bet : 0; if (b) { G.money = Math.max(0, G.money - b); G.dispMoney = G.money; } biQuit(b ? 'Bỏ ván: mất tiền cược ' + fmtMoney(b) : 'Thôi chơi bi-a'); } }
const biAiming = () => BI.on && !BI.turn && (BI.st === 'aim' || BI.st === 'pow');
// the camera: low behind the white ball to aim, from above to watch
function biCam(dt) {
  const [cx, cy] = biC(BI.V), q = BI.b[0], a = CAM.yaw, up = clamp(CAM.pitch, 0.3, 1.15); let e, t;
  if (biAiming()) { const d = 15; e = [cx + q.x - Math.cos(a) * d * Math.cos(up), BI.y + d * Math.sin(up) + 1, cy + q.y - Math.sin(a) * d * Math.cos(up)]; t = [cx + q.x + Math.cos(a) * 4, BI.y, cy + q.y + Math.sin(a) * 4]; const u0 = btX(BI.V, 22), u1 = btX(BI.V, 107); e[0] = clamp(e[0], Math.min(u0, u1), Math.max(u0, u1)); }
  else { e = [cx, 33, cy - BI.V.dir * 13]; t = [cx, 7, cy]; }
  const k = 1 - Math.exp(-dt * 7); if (!BI.eye) { BI.eye = e; BI.tgt = t; } else for (let i = 0; i < 3; i++) { BI.eye[i] += (e[i] - BI.eye[i]) * k; BI.tgt[i] += (t[i] - BI.tgt[i]) * k; }
  CAM.eye = BI.eye.slice(); CAM.tgt = BI.tgt.slice(); CAM.near = 1; CAM.fovY += ((VH > VW * 1.05 ? 1.25 : 0.95) - CAM.fovY) * k; CAM.dist = 40;
}
// where the white ball would go: to the first ball (t: way, b: ball) or the cushion
function biRay(a) {
  const q = BI.b[0], c = Math.cos(a), s = Math.sin(a), R = 2 * BI.r; let t = 60, hit = null; if (c) t = Math.min(t, ((c > 0 ? 1 : -1) * (BI.hx - BI.r) - q.x) / c); if (s) t = Math.min(t, ((s > 0 ? 1 : -1) * (BI.hy - BI.r) - q.y) / s);
  for (const b of BI.b) { if (b.in || b === q) continue; const dx = b.x - q.x, dy = b.y - q.y, p = dx * c + dy * s, o = Math.abs(dx * s - dy * c); if (p <= 0 || o >= R) continue; const w = p - Math.sqrt(R * R - o * o); if (w < t) { t = w; hit = b; } } return { t: Math.max(0, t), b: hit };
}
function biDraw(cx, cy) {
  const q = BI.b[0], y = BI.y + 0.12, dot = (x, z, s, al, r, g, b) => qPush(QB.decA, cx + x, y, cy + z, 0, s, s, ...atCell(AT.soft), r === undefined ? 1 : r, g === undefined ? 1 : g, b === undefined ? 1 : b, al), cue = (a, pull) => { const d = BI.r + 0.35 + pull, c = Math.cos(a), s = Math.sin(a); instPush(IM.bdCue, cx + q.x - c * d, BI.y + 0.75, cy + q.y - s * d, a, -0.09, 0, 1, 1, 1, 1, 0); };
  if (biAiming()) {
    const a = CAM.yaw, h = biRay(a), c = Math.cos(a), s = Math.sin(a); for (let t = 0.9; t < h.t; t += 0.62) dot(q.x + c * t, q.y + s * t, 0.34, 0.8); const gx = q.x + c * h.t, gy = q.y + s * h.t; qPush(QB.decA, cx + gx, y, cy + gy, 0, 0.95, 0.95, ...atCell(AT.ring), 1, 1, 1, 0.9);
    if (h.b) { const nx = (h.b.x - gx) / (2 * BI.r), ny = (h.b.y - gy) / (2 * BI.r); for (let t = 0.8; t < 4.4; t += 0.62) dot(h.b.x + nx * t, h.b.y + ny * t, 0.34, 0.75, 1, 0.8, 0.2); } cue(a, BI.st === 'pow' ? biPow() * 3.4 : 0.2);
  } else if (BI.st === 'ai' && BI.ai && BI.t > 0.7) cue(BI.ai.a, 0.4 + 1.4 * Math.abs(Math.sin(BI.t * 3)));
  if (!BI.solo) { const [x, z] = biPerXY(BI.per[1]), q0 = BI.b[0]; person(BI.look, cx + x, cy + z, Math.atan2(q0.y - z, q0.x - x), 'walk', BI.phase[1], !!(BI.mv && BI.mv[1]), { who: BI.name, tm: G.t, see: true }); }
}
function biHud() {
  const el = document.getElementById('kq'); if (!BI.on) { if (BI.hud) { BI.hud = false; el.classList.remove('luc'); el.classList.remove('bia'); el.hidden = true; } return; }
  BI.hud = true; if (el.hidden) el.hidden = false; const pow = BI.st === 'pow'; el.classList.toggle('bia', pow); el.classList.toggle('luc', pow); if (pow) el.querySelector('i').style.left = biPow() * 100 + '%';
  const t = BI.st === 'end' ? (BI.solo ? 'SẠCH BÀN!' : BI.sc[0] > BI.sc[1] ? 'ANH THẮNG!' : 'ANH THUA') : BI.solo ? 'CÒN ' + (9 - BI.sc[0]) + ' BI · ' + BI.shots + ' GẬY' : 'ANH ' + BI.sc[0] + ' - ' + BI.sc[1] + ' ' + BI.name.toUpperCase(); if (BI.txt !== t || el.firstElementChild.textContent !== t) el.firstElementChild.textContent = BI.txt = t;
}
