'use strict';
/* =====================================================================
   Biệt thự của anh (người dùng yêu cầu: mua biệt thự Vườn Sao, gara riêng, đàn em gác trước nhà nếu đã vào băng).
   Ba trong 11 biệt thự của 6zu-khumoi.js (BT_SALE) dựng tầng trệt rỗng, vào được: phòng khách, bếp, phòng ngủ.
   Các tầng trên là mesh động (H.im, drawHomes3 của 6zl-homes.js) nên ẩn đi khi người chơi ở trong nhà.
   G ở cổng: mua nhà. Đã mua: cửa mở, giường (ngủ), sofa (TV), tủ lạnh, tủ súng, gara cất thêm xe.
   Đã vào băng (myGang): đàn em mặc đồ băng đứng hai bên cổng, trước cửa và đi tuần trong sân.
   Trang trí (G ở bảng màu trong phòng khách): sơn tường, đổi màu sofa, thảm; bày xe ở ô cạnh lối vào gara (V.slot, V.yard).
   ===================================================================== */
const BT_DECO = [['Tường ngoài', 20000], ['Tường trong nhà', 10000], ['Sofa', 15000], ['Thảm và chăn ga', 5000]];
const BT = { t: 0, near: null, gunT: 0, buys: 0 };
const btOwned = () => KM.villas.filter(V => V.own);
// the villa's own axes (as in kmVilla): u along the street, d from the street inward
// (functions, not const: kmVilla asks while this file has not run yet)
function btX(V, u) { return V.x + (V.mir ? 195 - u : u); }
function btZ(V, d) { return V.y + V.dir * d; }
// how many cars the garage keeps: three, and three more for each villa of one's own
function garageMax() { return GARAGE_MAX + 3 * btOwned().length; }

/* ---------- building: the hollow ground floor (called by kmVilla, with its pen B) ---------- */
function btRooms(V, B, w1, C) {
  const e0 = V.D - 112, E = (u0, u1, a, b, y0, y1, c, s, top) => B(u0, u1, e0 + a, e0 + b, y0, y1, c, s, top), H = 33, inC = C.white;
  E(18, 120, 0, 104, 0, 0.35, C.slab); E(20, 118, 2, 62, 0.35, 0.45, C.deck); E(20, 66, 63, 102, 0.35, 0.45, C.deck);
  // outer walls: the front is glass on a low sill, with the doorway at u 103..116
  // (walls, sofa, rug and bed cover are white meshes of their own, tinted when drawn: btDecoTint)
  w1 = C.white; btPen(V, 'w'); E(18, 19.6, 0, 104, 0, H, w1, 1); E(118.4, 120, 0, 104, 0, H, w1, 1); E(18, 120, 102.4, 104, 0, H, w1, 1);
  E(18, 24, 0, 1.6, 0, H, w1, 1); E(100, 103, 0, 1.6, 0, H, w1, 1); E(116, 120, 0, 1.6, 0, H, w1, 1); E(24, 100, 0, 1.4, 0, 2, w1, 1); E(24, 100, 0, 1.4, 30, H, w1); E(103, 116, 0, 1.6, 25, H, w1);
  // inside: the wall across with two doorways, the wall between bedroom and kitchen
  btPen(V, 'n'); E(18, 44, 62, 63.2, 0, H, inC, 1); E(60, 84, 62, 63.2, 0, H, inC, 1); E(100, 120, 62, 63.2, 0, H, inC, 1); E(44, 60, 62, 63.2, 25, H, inC); E(84, 100, 62, 63.2, 25, H, inC); E(66, 67.2, 62, 104, 0, H, inC, 1);
  E(19.6, 19.9, 1.6, 102.4, 0.4, H, inC); E(118.1, 118.4, 1.6, 102.4, 0.4, H, inC); E(19.6, 118.4, 102.1, 102.4, 0.4, H, inC); E(103, 116, 1.6, 1.9, 25, H, inC); E(24, 100, 1.4, 1.7, 30, H, inC); btPen(V, null);
  // the furniture is drawn by nnVilla (6zzz5-noithatnha.js); here only what one bumps into
  if (KM.draw) return; const c = C.white, so = (u0, u1, a, b, h) => E(u0, u1, a, b, 0, h, c, 1);
  so(50, 58, 16, 44, 4.6); so(32, 38, 23, 37, 4); so(19.6, 24, 14, 46, 5.5); so(108, 118.4, 30, 60, 30); so(68, 107, 96, 102.4, 9.4); so(109, 118, 94, 102.4, 20); so(80, 104, 76, 86, 7.8); so(19.8, 43, 74, 94, 4.2); so(48, 64, 98.4, 102.4, 22);
  so(113.8, 118.4, 13, 27, 22); so(100, 108, 53.4, 61.6, 10); so(59.6, 66, 65.8, 79, 22);   // the glass cupboard, the armchair, the wardrobe
}
// the villa as a house one can walk into (HOMES.list), its door, its garage, the guards' posts
function btSetup(V) {
  const S = BT_SALE[V.i], e0 = V.D - 112, xs = [btX(V, 18), btX(V, 120)].sort((a, b) => a - b), ys = [btZ(V, e0), btZ(V, e0 + 104)].sort((a, b) => a - b);
  V.bt = S; V.own = false; V.e0 = e0;
  const H = V.H = { k: 'bt', K: { open: [[0, 24]] }, bt: V, title: S.name, x: btX(V, 69), y: btZ(V, e0), nx: 0, ny: -V.dir, b: { x0: xs[0], x1: xs[1], y0: ys[0], y1: ys[1] }, cx: (xs[0] + xs[1]) / 2, cy: (ys[0] + ys[1]) / 2, peds: [], bs: [], cam: [84, 1.24], r: 190, i: 'bt' + V.i };
  HOMES.list.push(H);
  V.gate = { x: btX(V, 153), y: btZ(V, -6) }; V.gz = { x: btX(V, 153), y: btZ(V, e0 - 12), a: V.dir > 0 ? -Math.PI / 2 : Math.PI / 2, inside: false };
  V.post = [[125, -5, 1], [181, -5, 1], [122, e0 - 7, 1], [112, 14, 0]].map(([u, d]) => ({ x: btX(V, u), y: btZ(V, d), a: -V.dir * Math.PI / 2 }));
  V.beat = [[112, 14], [112, e0 - 8], [150, e0 - 6], [150, 14]].map(([u, d]) => ({ x: btX(V, u), y: btZ(V, d) }));
  V.at = {}; for (const [k, u, a, r] of [['bed', 48, 80, 12], ['tv', 45, 30, 14], ['fr', 112, 89, 11], ['gun', 56, 92, 11], ['deco', 76, 55, 9], ['ca', 33, 51, 10], ['bia', 88, 30, 25]]) V.at[k] = { x: btX(V, u), y: btZ(V, e0 + a), r };
  for (const [u, a] of [[60, 30], [42, 84], [92, 82]]) lights.push({ x: btX(V, u), y: btZ(V, e0 + a), r: 60, warm: true });
  // places in the yard for cars on show, beside the drive
  V.slot = []; for (let d = 34; d + 24 < e0 + 12; d += 52) V.slot.push({ x: btX(V, 181), y: btZ(V, d), a: -V.dir * Math.PI / 2, v: null });
  V.item = [0, 0, 0, 0]; V.itemS = []; V.yard = V.slot.map(() => null); V.deco = [0, 0, 0, 0]; btDoor(V);
}
// a wall taken away again
function btUnsolid(o) { const k = solids.indexOf(o); if (k >= 0) solids.splice(k, 1); for (let gy = gIdx(o.y0); gy <= gIdx(o.y1); gy++) for (let gx = gIdx(o.x0); gx <= gIdx(o.x1); gx++) { const L = sgrid[gx + gy * SGN], q = L.indexOf(o); if (q >= 0) L.splice(q, 1); } }
// the front door is a wall while the house is somebody else's
function btDoor(V) {
  if (V.own) { const o = V.lock; if (!o) return; V.lock = null; btUnsolid(o); }
  else if (!V.lock) { const x = [btX(V, 103), btX(V, 116)].sort((a, b) => a - b), y = [btZ(V, V.e0), btZ(V, V.e0 + 1.6)].sort((a, b) => a - b); V.lock = addSolid(x[0], y[0], x[1], y[1], true); }
}
function btMeshes() {
  const g = new Geo(), C = KMC; g.box(0, 0.4, -0.5, 13, 25, 0.5, C.wood, C.wood, true); g.box(10.6, 9, -1.1, 11.2, 15, 1.1, C.steel, C.steel, true); IM.btDoor = glInst(g, 3); bdMeshes();
}
// the pen writes into the mesh of one part of the house: w outer walls, u those of the upper floor, n inside walls, s sofa, r rug and bed cover
function btPen(V, k) {
  if (!KM.draw) return; const o = KM.pen; if (o) { const m = 'bt_' + o.k + V.i; if (o.g.ic) IM[m] = glInst(o.g, 1); KM.pen = KM.up = null; }
  if (k) KM.up = KM.pen = { k, x: V.H.cx, z: V.H.cy, g: new Geo(), n: new Geo() };
}
const BT_TINT = {};
// what a colour is multiplied with: the mesh is white (KMC.white)
function btDecoTint(V, j) {
  const was = [0, '#efeee9', '#4a4e52', '#7a2b1c'], st = KM_ST[V.i % KM_ST.length][0], h = BT_PAINT[V.deco[j]][1] || (j ? was[j] : st === 'sand' ? '#d9cdb8' : st === 'dark' ? '#4a4e52' : '#efeee9');
  return BT_TINT[h] || (BT_TINT[h] = rgb01(h).map((c, k) => c / rgb01('#efeee9')[k]));
}
function btDrawDeco(V) {
  const lit = V.own && V.item[1] ? R3.night * 0.3 : 0, H = V.H,   // the lamps light the room (6zy-noithat.js)
    put = (k, j) => { const m = IM['bt_' + k + V.i], t = btDecoTint(V, j); if (m) instPush(m, H.cx, 0, H.cy, 0, 0, 0, 1, t[0], t[1], t[2], j ? lit : 0); };
  put('w', 0); if (H !== HOMES.inside) put('u', 0); put('n', 1); if (V.own) drawNoiThat(V);
}
function drawBietThu() {
  for (const V of KM.villas) {
    if (!V.bt || !inView(V.H.cx, V.H.cy, 200)) continue;
    // the door swings in when one comes near one's own house
    const shut = V.mir ? Math.PI : 0, want = V.own && dist2(P.x, P.y, btX(V, 110), btZ(V, V.e0)) < 46 * 46 ? 1 : 0; btDrawDeco(V);
    V.doorK = lerp(V.doorK || 0, want, 0.12); let q = wrapAng(V.dir * Math.PI / 2 - shut) * 0.96 * V.doorK;
    if (IM.btDoor) instPush(IM.btDoor, btX(V, 103), 0, btZ(V, V.e0 + 0.8), shut + q, 0, 0, 1, 1, 1, 1, 0);
    if (!V.own) qPush(QB.decA, V.gate.x, 1.4, V.gate.y, 0, 30, 30, ...atCell(AT.ring), 1, 0.8, 0.3, 0.45 + 0.2 * Math.sin(G.t * 3));
    if (V.own && P.car) V.slot.forEach((q, j) => { if (!V.yard[j]) qPush(QB.decA, q.x, 1.2, q.y, 0, 30, 30, ...atCell(AT.ring), 0.5, 1, 0.6, 0.35); });
    if (V.own && (!P.car || dist2(P.x, P.y, V.gz.x, V.gz.y) < 160 * 160)) qPush(QB.decA, V.gz.x, 1.2, V.gz.y, 0, 34, 34, ...atCell(AT.ring), 0.4, 0.8, 1, 0.4);
  }
}

/* ---------- the guards ---------- */
// a post with a street tree or a lamp in it moves a little (those stand there only once the whole map is built)
function btPosts(V) {
  if (V.postOk) return; V.postOk = true; const bad = (x, y) => solidAt(x, y) || circAt(x, y, 5);
  for (const p of V.post) if (bad(p.x, p.y)) for (const [dx, dy] of [[6, 0], [-6, 0], [0, 6], [0, -6], [11, 0], [-11, 0], [16, 0], [-16, 0]]) if (!bad(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; break; }
}
function btGuards(V, dt) {
  const def = V.own && !ZG.on && G.state !== 'title' ? myGang() : null, c = V.crew;
  if (c && (!GANG.crews.includes(c) || c.def !== def)) { if (c.def !== def) for (const e of c.members) if (e.state !== 'down') e.gone = true; if (!gangAlive(c.members).length && c.def === def) V.crewT = 90; V.crew = null; }
  if (V.crewT > 0) V.crewT -= dt;
  if (!def || V.crew || V.crewT > 0 || dist(cam.x, cam.y, V.gate.x, V.gate.y) > 1000) return;
  btPosts(V); const n = LOWEND ? 3 : 4, k = V.crew = spawnCrew(V.gate.x, V.gate.y, def, n); k.hq = V; k.moveT = 1e9; k.villa = V;
  k.members.forEach((e, j) => { const p = V.post[n === 3 && j === 2 ? 3 : j]; e.post = p; e.beat = p === V.post[3] ? V.beat : null; e.bk = 0; e.x = p.x; e.y = p.y; e.a = p.a; e.vx = e.vy = 0; });
}
// standing at the post, facing the street; the last one walks round the garden (gangMove, state 'hang')
function btGuardMove(e, dt) {
  const q = e.beat ? e.beat[e.bk % 4] : e.post;
  if (!allyGoTo(e, q.x, q.y, dt, e.beat ? 10 : 5)) { if (e.beat) { const s = Math.hypot(e.vx, e.vy); if (s > 26) { e.vx *= 26 / s; e.vy *= 26 / s; } } return; }
  e.vx = e.vy = 0;
  if (e.beat) { if ((e.bt = (e.bt || 0) + dt) > 3) { e.bt = 0; e.bk++; } }
  const near = P.active && !P.car && dist2(P.x, P.y, e.x, e.y) < 60 * 60, a = near ? Math.atan2(P.y - e.y, P.x - e.x) : e.post.a;
  e.a += wrapAng(a - e.a) * Math.min(1, dt * 3);
}

/* ---------- what one can do ---------- */
function btNear() {
  if (!kmFree() || !kmInV(P.x, P.y, 20)) return null;
  for (const V of KM.villas) {
    if (!V.bt) continue; BT.near = V;
    if (!V.own) { if (dist2(P.x, P.y, V.gate.x, V.gate.y) < 34 * 34) return 'buy'; continue; }
    if (dist2(P.x, P.y, V.gz.x, V.gz.y) < 26 * 26) return 'gara';
    if (HOMES.inside === V.H) { let b = null, bd = 1; for (const k in V.at) { if ((k === 'ca' && !V.item[2]) || (k === 'bia' && !V.item[3])) continue; const A = V.at[k], d = dist(P.x, P.y, A.x, A.y) / A.r; if (d < bd) { bd = d; b = k; } } if (b) return b; }
  }
  return null;
}
function btHint() { const k = btNear(); return k ? clKey() + { buy: 'MUA ' + BT.near.bt.name + ' · ' + fmtMoney(BT.near.bt.price), gara: 'MỞ GARA NHÀ MÌNH', bed: 'NGỦ MỘT GIẤC', tv: 'NGỒI SOFA XEM TV', fr: 'MỞ TỦ LẠNH', gun: 'TỦ SÚNG: NẠP ĐẦY ĐẠN', deco: 'TRANG TRÍ NHÀ', ca: 'CHO CÁ ĂN', bia: 'CHƠI BI-A' }[k] : null; }
function btAction() {
  const k = btNear(); if (!k) return false; const V = BT.near;
  if (k === 'buy' && htLock(3)) { toast('Khu Vườn Sao chưa mở bán · ' + htLock(3), 3); sfxFail(); return true; }
  if (k === 'buy') storyChoice(V.bt.name, V.bt.about + ' · tiền của anh: ' + fmtMoney(G.money), ['Mua luôn (' + fmtMoney(V.bt.price) + ')', 'Để suy nghĩ đã'], i => { if (i === 0) btBuy(V); });
  else if (k === 'gara') openGarage(V.gz);
  else if (k === 'bed') { homeSleep(V.H); save(); }
  else if (k === 'fr') { if (G.t < (BT.eatT || 0)) toast('Vừa ăn no rồi, lát nữa ăn tiếp'); else { BT.eatT = G.t + 60; clHeal(0.3); toast('Cơm nguội, trứng rán, bia lạnh. Nhà mình là nhất!'); } }
  else if (k === 'gun') btGuns();
  else if (k === 'deco') btDecoMenu(V);
  else if (k === 'ca') bdFeed();
  else if (k === 'bia') biMenu(V);
  else {
    const e = V.e0 + 30; P.aiming = false; P.crouch = false;
    CLP.sit = { V: V.H, home: true, T: null, x: btX(V, 53), y: btZ(V, e), a: V.mir ? 0 : Math.PI, sy: CL_SIT_SOFA };
    P.x = CLP.sit.x; P.y = CLP.sit.y; P.vx = P.vy = 0; P.a = CLP.sit.a; toast('📺 Đang chiếu: ' + pick(HOME_TV));
  }
  return true;
}
// decorating: paint for the walls, the sofa, the rug; cars on show in the yard
function btDecoMenu(V) {
  const n = V.yard.filter(q => q).length, O = BT_DECO.map(([t, c], j) => t + ': ' + BT_PAINT[V.deco[j]][0] + ' (' + fmtMoney(c) + ')').concat('Bày xe trong sân (' + n + '/' + V.slot.length + ')', 'Mua đồ bày nhà: tranh, đèn, bể cá, bi-a', 'Xong');
  storyChoice('TRANG TRÍ NHÀ', 'Tiền của anh: ' + fmtMoney(G.money), O, i => {
    if (i === 4) { btYardMenu(V); return; } if (i === 5) { bdMenu(V); return; } if (i > 5) return;
    storyChoice(BT_DECO[i][0].toUpperCase(), 'Mỗi lần sơn, đổi màu: ' + fmtMoney(BT_DECO[i][1]), BT_PAINT.map(q => q[0]).concat('Thôi'), k => { if (k < BT_PAINT.length) btPaintOn(V, i, k); btDecoMenu(V); });
  });
}
function btPaintOn(V, j, k) {
  if (V.deco[j] === k) { toast('Đang là màu này rồi'); return false; } if (!clPay(BT_DECO[j][1])) return false;
  V.deco[j] = k; G.dispMoney = G.money; sfxCash(); toast(BT_DECO[j][0] + ': ' + BT_PAINT[k][0].toLowerCase()); save(); return true;
}
function btYardMenu(V) {
  const free = V.yard.indexOf(null), L = G.garage.slice(0, 7), any = V.yard.some(q => q), O = free < 0 ? [] : L.map((c, i) => [() => { V.yard[free] = c; G.garage.splice(i, 1); toast('Đã bày ' + vehLabel(c).toLowerCase() + ' ra sân'); save(); btYardMenu(V); }, 'Bày ' + vehLabel(c)]);
  if (any) O.push([() => { btYardIn(V); btYardMenu(V); }, 'Cất hết vào gara']); O.push([() => {}, 'Xong']);
  storyChoice('BÀY XE TRONG SÂN', free < 0 ? 'Sân đã kín chỗ' : L.length ? 'Chọn xe trong gara để đem ra sân' : 'Gara trống · lái xe đỗ vào ô sáng trong sân rồi xuống xe cũng được', O.map(q => q[1]), i => O[i][0]());
}
function btSlotClear(q) { const v = q.v; q.v = null; if (v && v !== P.car) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); if (P.lastCar === v) P.lastCar = null; } }
function btYardIn(V) {
  let full = false; V.yard.forEach((c, j) => { if (!c) return; if (G.garage.length >= garageMax()) { full = true; return; } G.garage.push(c); V.yard[j] = null; btSlotClear(V.slot[j]); }); toast(full ? 'Gara đầy, còn xe để ngoài sân' : 'Đã cất xe vào gara'); save();
}
// the cars on show stand there while one is near; driven off, the place is free; a car left in a free place stays
function btYard(V) {
  const d = dist(cam.x, cam.y, V.gate.x, V.gate.y);
  V.slot.forEach((q, j) => {
    let v = q.v; if (v && vehicles.indexOf(v) < 0) v = q.v = null;
    if (v && v === P.car) { V.yard[j] = null; v.keep = false; q.v = null; return; }
    if (v && (d > 1300 || (!v.dead && !v.wreck && d > 500 && dist2(v.x, v.y, q.x, q.y) > 100))) { btSlotClear(q); return; }
    if (V.yard[j]) { if (!v && d < 1100 && !vehicles.some(o => dist2(o.x, o.y, q.x, q.y) < 34 * 34)) btSlotCar(V, j); return; }
    const o = P.lastCar; if (o && !P.car && !o.driver && !o.dead && !o.wreck && !o.mission && !o.ghost && !BT_NOCAR.includes(o.type) && o.speed < 5 && dist2(o.x, o.y, q.x, q.y) < 16 * 16 && vehicles.indexOf(o) >= 0) { V.yard[j] = garageSpec(o); q.v = o; o.keep = true; o.role = 'parked'; toast(vehLabel(o) + ' được bày trong sân nhà anh'); save(); }
  });
}
const BT_NOCAR = ['police', 'bus', 'van'];
function btSlotCar(V, j) {
  const c = V.yard[j], q = V.slot[j], v = q.v = makeVehicle(c.type, q.x, q.y, q.a, { model: c.model, color: c.color, role: 'parked', sleep: true });
  v.rim = c.rim; v.lampC = c.lampC || null; v.tune = c.tune; v.tyreWear = tyreCopy(c.tyreWear); applyTune(v); v.keep = true;
}
function btSitMenu() { storyChoice(CLP.sit.V.title, 'Ngồi xem TV · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Chuyển kênh', 'Đứng dậy'], i => { if (!CLP.sit) return; if (i === 0) toast('📺 Đang chiếu: ' + pick(HOME_TV)); else if (i === 1) btStand(); }); }
// up from the sofa on its open side (the sofa itself is solid)
function btStand() { const V = CLP.sit && CLP.sit.V.bt; if (!V) return; P.x = btX(V, 45); P.y = btZ(V, V.e0 + 30); clStandDone(); }
function clStandDone() { CLP.sit = null; CLP.beer = 0; }
function btGuns() {
  if (G.t < BT.gunT) { toast('Tủ súng đang trống, đợi đàn em tiếp đạn'); return; }
  let got = false;
  for (const k of GUNS) if (P.ammo[k] > 0 && P.ammo[k] < WEAP[k].pick * 3) { P.ammo[k] = WEAP[k].pick * 3; got = true; }
  if (gunAmmo() === 0) { P.ammo.pistol = WEAP.pistol.pick * 3; got = true; }
  if (!got) { toast('Đạn vẫn đầy'); return; }
  BT.gunT = G.t + 120; if (!isGun(P.weapon)) equipBest(); sfxCock(); toast('Tủ súng · nạp đầy đạn');
}
function btBuy(V) {
  if (V.own || !clPay(V.bt.price)) return false;
  V.own = true; BT.buys++; btDoor(V); G.dispMoney = G.money; sfxCash(); xpGain(200, 'mua ' + V.bt.name.toLowerCase());
  bigMsg('TÂN GIA!', V.bt.name + ' là của anh' + (myGang() ? ' · đàn em tới gác cổng ngay' : ' · vào băng để có đàn em gác cổng'), 'good', 4); save(); return true;
}
function btTick(dt) {
  biTick(dt);
  for (const V of KM.villas) {
    if (!V.bt) continue; btGuards(V, dt); if (!V.own) continue; btYard(V);
    // home by car: the garage opens when it stops at the door
    const z = V.gz, d = dist(P.x, P.y, z.x, z.y);
    if (d > 60) z.inside = false; else if (P.car && d < 24 && P.car.speed < 60 && !z.inside && G.state === 'play') { z.inside = true; if (!P.car.mission) openGarage(z); }
  }
}
function btMapIcons(c, pos, S0, u, mini, mapHit) {
  for (const V of KM.villas) {
    if (!V.bt) continue; const [x, y] = pos(V.H.cx, V.H.cy); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue;
    const r = (mini ? 6 : 10) * u; c.fillStyle = V.own ? '#e8b84a' : 'rgba(12,10,16,0.82)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = V.own ? '#fff' : '#e8b84a'; c.lineWidth = 1.5 * u; c.stroke();
    c.font = Math.round(r * 1.15) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('🏡', x, y + 0.5 * u);
    if (mapHit) mapHit(x, y, 12 * u, V.bt.name + (V.own ? ' · NHÀ CỦA ANH' : ' · đang bán ' + fmtMoney(V.bt.price)));
  }
}
function btSaveData() { const d = {}, y = {}, it = {}; for (const V of btOwned()) { d[V.i] = V.deco; y[V.i] = V.yard; it[V.i] = V.item; } return { o: btOwned().map(V => V.i), d, y, it, bi: BI.best }; }
function btRestore(s) { biQuit(); BI.best = s && s.bi > 0 && s.bi < 999 ? s.bi | 0 : 0; const o = s && Array.isArray(s.o) ? s.o : []; for (const V of KM.villas) if (V.bt) { V.own = o.includes(V.i); V.crew = null; V.crewT = 0; V.gz.inside = false; btDoor(V); const D = s && s.d && s.d[V.i], Y = s && s.y && s.y[V.i], IT = s && s.it && s.it[V.i]; V.item = BD_ITEM.map((q, j) => V.own && Array.isArray(IT) && IT[j] > 0 && IT[j] <= (q.kinds ? q.kinds.length : 1) ? IT[j] | 0 : 0); bdSolids(V); V.deco = BT_DECO.map((q, j) => V.own && Array.isArray(D) && BT_PAINT[D[j]] ? D[j] | 0 : 0); V.slot.forEach((q, j) => { btSlotClear(q); V.yard[j] = V.own && Array.isArray(Y) ? garageClean(Y[j]) : null; }); } BT.gunT = BT.eatT = 0; }
