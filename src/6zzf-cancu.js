'use strict';
/* =====================================================================
   CĂN CỨ BĂNG ĐẢNG VÀ BÃI XE TRẺ TRÂU MỞ RỘNG (người dùng yêu cầu: mở rộng bãi xe của băng Trẻ Trâu, các băng
   khác có tòa nhà căn cứ to rộng, đàn em tụ tập trong sân nhà).
   CB.list: mỗi trụ sở GANG_HQ chiếm trọn ô phố của nó: tường rào, cổng có biển tên, tòa nhà lớn riêng kiểu của
   băng, sân có bàn bài, chỗ tập, ghế sofa, thùng lửa, gara. Điểm bấm G (H.x, H.y) vẫn ở vỉa hè trước cổng.
   Tọa độ riêng của mỗi căn cứ: u dọc theo cổng, w từ cổng đi vào (cbPt). Đàn em có chỗ của mình e.yd
   (đứng gác, ngồi đánh bài, tập tạ, uống nước...), xem cbStand. File này chạy sau khi mọi thứ đã đặt xong
   (không đụng thứ tự srand của thành phố).
   ===================================================================== */
const CB = { list: [], on: true, cars: 3 };
// style: walls, second colour, trim, roof kind and colour, floors
const CB_ST = [
  { wall: '#2b2a2e', w2: '#7a1420', trim: '#c9a54a', roof: 'chua', rc: '#8e2323', fl: 3, name: 'HẮC LONG', sub: 'long' },
  { wall: '#dfe6dc', w2: '#2f7d32', trim: '#1d2a1e', roof: 'kinh', rc: '#2f5b3a', fl: 4, name: 'RẮN LỤC', sub: 'ran' },
  { wall: '#e3b04a', w2: '#f4ead0', trim: '#5a3b22', roof: 'ngoi', rc: '#a9472f', fl: 3, name: 'HỔ VÀNG', sub: 'ho' },
  { wall: '#eef1f4', w2: '#72869a', trim: '#33414f', roof: 'bang', rc: '#8b98a5', fl: 4, name: 'BẠCH ƯNG', sub: 'ung' },
];
const CB_FH = 34, CB_GATE = 30;
const cbPt = (C, u, w) => [C.cx + u, C.y0 + C.s * w];
const cbA = (C, u, w, tu, tw) => Math.atan2((tw - w) * C.s, tu - u);
function rmSolid(o) {
  const i = solids.indexOf(o); if (i >= 0) solids.splice(i, 1);
  for (let gy = gIdx(o.y0); gy <= gIdx(o.y1); gy++) for (let gx = gIdx(o.x0); gx <= gIdx(o.x1); gx++) { const L = sgrid[gx + gy * SGN], k = L.indexOf(o); if (k >= 0) L.splice(k, 1); }
}
function rmCirc(o) { const i = circs.indexOf(o); if (i >= 0) circs.splice(i, 1); for (let gy = gIdx(o.y) - 1; gy <= gIdx(o.y) + 1; gy++) for (let gx = gIdx(o.x) - 1; gx <= gIdx(o.x) + 1; gx++) { const L = cgrid[gx + gy * SGN], k = L ? L.indexOf(o) : -1; if (k >= 0) L.splice(k, 1); } }
const cbDrop = (a, f) => { for (let k = a.length - 1; k >= 0; k--) if (f(a[k])) a.splice(k, 1); };

/* ---------- placement ---------- */
(() => {
  for (const H of GANG_HQ) {
    const r = regionAtPoint(H.x, H.y); if (!r || r.type !== 'block') continue;
    const I = r.in, inn = (x, y) => x > I.x0 - 1 && x < I.x1 + 1 && y > I.y0 - 1 && y < I.y1 + 1, mid = o => inn((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2) && o.x1 - o.x0 < 330 && o.y1 - o.y0 < 330;
    cbDrop(buildings, mid); cbDrop(BSORT, mid); for (const o of solids.filter(mid)) rmSolid(o);
    cbDrop(PV.flags, f => inn(f.x, f.y)); cbDrop(spots, s => inn(s.x, s.y)); cbDrop(alleyMouths, q => q[0] > I.x0 - 20 && q[0] < I.x1 + 20 && q[1] > I.y0 - 20 && q[1] < I.y1 + 20);
    r.alley = null; r.base = true;
    const top = H.y < (I.y0 + I.y1) / 2, C = { H, r, i: H.idx, st: CB_ST[H.idx], s: top ? 1 : -1, cx: (I.x0 + I.x1) / 2, y0: top ? I.y0 : I.y1, W: (I.x1 - I.x0) / 2, D: I.y1 - I.y0, x0: I.x0, x1: I.x1, ya: I.y0, yb: I.y1 };
    const W = C.W, D = C.D, sol = (u0, u1, w0, w1, sight) => { const a = cbPt(C, u0, w0), b = cbPt(C, u1, w1); return addSolid(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), sight); };
    // the lamp and the trees in front of the gate stand aside
    for (const L of [lamps, trees]) for (const t of L) if (Math.abs(t.x - C.cx) < 40 && Math.abs(t.y - C.y0) < 30) { const nx = C.cx + (t.x < C.cx ? -1 : 1) * (52 + (L === trees ? 12 : 0)); for (const c of circs.filter(c => Math.abs(c.x - t.x) < 2 && Math.abs(c.y - t.y) < 2)) { rmCirc(c); addCirc(nx, c.y, c.r, c.kind); } for (const l of lights) if (Math.abs(l.x - t.x) < 60 && Math.abs(l.y - t.y) < 60 && L === lamps) l.x += nx - t.x; t.x = nx; }
    // the wall with its gate, the building, the garage's back wall
    C.wall = [[-W, -CB_GATE, 0, 4], [CB_GATE, W, 0, 4], [-W, -W + 4, 4, D], [W - 4, W, 4, D], [-W, W, D - 4, D]];
    for (const q of C.wall) sol(...q);
    C.B = [-112, 112, D * 0.56, D - 16]; ciSetup(C, sol);   // hollow: 6zzi-trongcancu.js
    C.G = [W - 46, W - 4, 40, 142];          // open garage along the side wall
    sol(-CB_GATE - 26, -CB_GATE - 8, 8, 24);     // the guard's hut
    // yard: card tables, the corner for lifting weights, the sofas on the porch, the fire drum
    const tw = D * 0.56;
    C.tables = [[-108, 62], [-72, 96], [-116, 116]]; C.gym = [-118, 26]; C.fire = [64, 112]; C.porch = tw - 26;
    for (const [u, w] of [...C.tables, C.fire]) { const [x, y] = cbPt(C, u, w); addCirc(x, y, 4, 'post'); }
    C.boss = cbPt(C, 0, tw - 40); H.bossAt = { x: C.boss[0], y: C.boss[1], a: top ? -Math.PI / 2 : Math.PI / 2 };
    C.carAt = [[W - 26, 62, 0], [W - 26, 92, 0], [W - 26, 122, 0]].map(([u, w]) => { const [x, y] = cbPt(C, u, w); return { x, y, a: Math.PI }; });
    C.gateIn = (q => ({ x: q[0], y: q[1] }))(cbPt(C, 0, 24)); C.gateOut = (q => ({ x: q[0], y: q[1] }))(cbPt(C, 0, -10));
    // the places: [u, w, face u, face w, o]
    const P0 = [], add = (u, w, tu, tw2, o) => { const [x, y] = cbPt(C, u, w); P0.push({ x, y, a: cbA(C, u, w, tu, tw2), ...o }); };
    C.guard = []; for (const s of [-1, 1]) { const [x, y] = cbPt(C, s * 22, -5), [x2, y2] = cbPt(C, s * 20, 14); C.guard.push({ x, y, a: cbA(C, s * 22, -5, s * 22, -40), act: s > 0 ? 'back' : 'cross' }, { x: x2, y: y2, a: cbA(C, s * 20, 14, 0, -20), act: s > 0 ? 'smoke' : 'talk' }); }
    C.tables.forEach(([u, w], k) => { for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.4 * k, U = u + Math.cos(a) * 9.5, V = w + Math.sin(a) * 9.5; add(U, V, u, w, { sit: true, act: ['talk', 'drink', 'smoke', 'cheers', 'text', 'eat'][(q + k * 2) % 6] }); } });
    for (const [u, w] of [[-8, -9], [8, -8], [0, 9]]) add(C.fire[0] + u, C.fire[1] + w, C.fire[0], C.fire[1], { act: w > 0 ? 'smoke' : u < 0 ? 'talk' : 'drink' });
    add(C.gym[0], C.gym[1], 0, 26, { act: 'gym' }); add(C.gym[0] + 20, C.gym[1] + 4, 0, 40, { act: 'gym' }); add(C.gym[0] + 40, C.gym[1], C.gym[0] + 20, C.gym[1], { act: 'hips' });
    for (const u of [-66, -58, 58, 66]) add(u, C.porch + 14, u, 0, { sit: true, sofa: true, act: Math.abs(u) > 60 ? 'phone' : 'talk' });
    for (const [u, w, act] of [[W - 60, 74, 'cross'], [W - 60, 88, 'talk'], [W - 62, 124, 'text']]) add(u, w, W - 30, w - 4, { act });
    C.posts = P0; C.crews = [];
    for (const it of ITEMS) if (it.x !== undefined && inn(it.x, it.y)) { const [x, y] = cbPt(C, -W + 16, D - 14); it.x = x; it.y = y; }
    for (const [u, w] of [[0, 60], [-80, 80], [80, 80]]) { const [x, y] = cbPt(C, u, w); lights.push({ x, y, r: 120, warm: true }); }
    CB.list.push(C); H.cb = C;
  }
  // ---- the Trẻ Trâu bike yard: out to both sides and further back, the two houses and the trees there make room
  const B = BIKE_LOT, old = { x0: B.x0, y0: B.y0, x1: B.x1, y1: B.y1 }, N = { x0: -3070, y0: B.y0, x1: -2560, y1: 2040 }, hit = b => b.x1 > N.x0 - 4 && b.x0 < N.x1 + 4 && b.y1 > N.y0 && b.y0 < N.y1 + 2;
  for (const o of solids.filter(o => hit(o) && o.x1 - o.x0 < 260)) rmSolid(o);
  const gone = LHOUSES.filter(hit); cbDrop(LHOUSES, hit); for (const L of [VILLAGE_REGIONS, landRegions]) cbDrop(L, r => r.type === 'village' && gone.some(b => r.in.x0 === b.x0 && r.in.y0 === b.y0));
  // the town houses of Trâu Quỳ that stood there too: not drawn, and no invisible wall
  cbDrop(TBLD, b => { const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hy, ey = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hy; return hit({ x0: b.x - ex, x1: b.x + ex, y0: b.y - ey, y1: b.y + ey }); });
  const inN = t => t.x > N.x0 - 6 && t.x < N.x1 + 6 && t.y > N.y0 - 2 && t.y < N.y1 + 6; cbDrop(trees, inN); for (const c of circs.filter(c => c.kind === 'tree' && inN(c))) rmCirc(c);
  Object.assign(B, N); B.cx = (B.x0 + B.x1) / 2; B.cy = (B.y0 + B.y1) / 2; B.gate.x = B.cx; B.old = old;
  B.slots.length = 0; for (let r = 0; r < 2; r++) for (let k = 0; k < 12; k++) B.slots.push({ x: -2944 + k * 24, y: B.y0 + 58 + r * 54, a: -Math.PI / 2 });
  B.shed = { x0: -2920, y0: B.y1 - 50, x1: -2720, y1: B.y1 - 6 }; B.back = [-3000, -2960];   // the lane of the town comes in at the back
  B.club = { x0: -3060, y0: B.y0 + 60, x1: -3010, y1: B.y0 + 156 }; B.fix = { x0: -2690, y0: B.y1 - 54, x1: -2570, y1: B.y1 - 6 };
  addSolid(B.x0, B.y1 - 3, B.back[0], B.y1); addSolid(B.back[1], B.y1 - 3, B.x1, B.y1); addSolid(B.x0, B.y0 + 30, B.x0 + 3, B.y1); addSolid(B.x1 - 3, B.y0 + 30, B.x1, B.y1);
  addSolid(B.club.x0, B.club.y0, B.club.x1, B.club.y1); addSolid(B.fix.x0, B.fix.y1 - 6, B.fix.x1, B.fix.y1);
  const Q = [], put = (x, y, tx, ty, o) => Q.push({ x, y, a: Math.atan2(ty - y, tx - x), ...o });
  B.tables = [[-2896, B.y1 - 24], [-2850, B.y1 - 26], [-2744, B.y1 - 24]]; B.fire = [-2990, B.y1 - 42];
  B.tables.forEach(([x, y], k) => { for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.5 * k; put(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x, y, { sit: true, act: ['cheers', 'talk', 'drink', 'eat', 'smoke'][(q + k) % 5] }); } });
  for (let q = 0; q < 5; q++) { const a = q * TAU / 5; put(B.fire[0] + Math.cos(a) * 12, B.fire[1] + Math.sin(a) * 12, ...B.fire, { act: ['fist', 'talk', 'drink', 'smoke', 'wave'][q] }); }
  put(-2650, B.fix.y0 + 8, -2650, B.fix.y1, { act: 'cook' }); put(-2612, B.fix.y0 + 6, -2650, B.fix.y0 + 8, { act: 'hips' });
  for (const x of [-3000, -2996]) put(x, B.y0 + 90 + (x + 3000) * 4, -2950, B.y0 + 90, { act: x === -3000 ? 'cross' : 'text' });
  B.posts = Q; for (const x of [-2930, -2700, -2610]) lights.push({ x, y: B.y0 + 90, r: 130, warm: true });
  for (const [x, y] of B.tables.concat([B.fire])) addCirc(x, y, 3.5, 'post');
})();
const cbIn = (C, x, y, m) => x > C.x0 - (m || 0) && x < C.x1 + (m || 0) && y > C.ya - (m || 0) && y < C.yb + (m || 0);
// in or out of a walled base only through its gate (landRoute, 6-combat.js)
function cbRoute(e, tx, ty) {
  for (const C of CB.list) {
    const a = cbIn(C, e.x, e.y), b = cbIn(C, tx, ty); if (!a && !b) continue;
    if (a) { const r = b ? ciRoute(C, e, tx, ty) : ciRoute(C, e, C.gateIn.x, C.gateIn.y); if (r) return r; if (b) continue; }   // through the rooms
    const A = a ? C.gateIn : C.gateOut, B2 = a ? C.gateOut : C.gateIn;
    if (Math.abs(e.x - C.cx) < CB_GATE - 6 && Math.abs(e.y - C.y0) < 30) return { x: B2.x, y: B2.y };
    return a || dist(e.x, e.y, A.x, A.y) < 110 ? { x: A.x, y: A.y } : { x: A.x, y: A.y, city: true };
  }
  return null;
}

/* ---------- the people ---------- */
// one of a gang at their own place in the yard (gangMove, state 'hang'); true: handled
function cbStand(e, dt) {
  const q = e.yd; if (!q) return false;
  const d = dist(e.x, e.y, q.x, q.y);
  if (d > (q.sit ? 9 : 5)) { e.ydOn = false; allyGoTo(e, q.x, q.y, dt, q.sit ? 8 : 4); const s = Math.hypot(e.vx, e.vy); if (s > 42) { e.vx *= 42 / s; e.vy *= 42 / s; } return true; }
  e.vx = e.vy = 0; e.ydOn = true;
  if (q.sit) { e.x += (q.x - e.x) * Math.min(1, dt * 5); e.y += (q.y - e.y) * Math.min(1, dt * 5); }
  e.a += wrapAng(q.a - e.a) * Math.min(1, dt * 4); return true;
}
// how they are drawn there (drawGangs3)
const cbPose = e => e.yd && e.ydOn && e.state === 'hang' && !e.tgt && !(e.knockT > 0) && !e.crew.war && !e.crew.clash && e.crew.hate <= 0 ? e.yd : null;
function cbSeat(c, posts) { const free = posts.filter(q => !gangers.some(e => e.yd === q && !e.gone && e.state !== 'down')); for (const e of c.members) { const own = free.filter(q => q.bv), q = free.splice(own.length ? free.indexOf(own[0]) : Math.floor(Math.random() * free.length), 1)[0];   /* the gang's own corner (6zzf2) fills first */ if (!q) break; e.yd = q; e.x = q.x; e.y = q.y; e.a = q.a; e.ydOn = true; } }
// the guards and the men in the yard of an HQ the camera is near (hqUpdate, 6f-hq.js): four at the gate, two groups inside
function cbCrews(H) {
  const C = H.cb, have = GANG.crews.filter(c => c.hq === H && !c.inn), want = LOWEND ? 2 : 3;
  for (let k = have.length; k < want; k++) {
    const gate = !have.some(c => c.gate) && k === 0, q = gate ? C.gateIn : C.posts[0], c = spawnCrew(q.x, q.y, H.def, gate ? 4 : LOWEND ? 6 : 8);
    c.hq = H; c.moveT = 1e9; c.gate = gate; c.x = gate ? C.gateIn.x : C.boss[0]; c.y = gate ? C.gateIn.y : C.boss[1]; cbSeat(c, gate ? C.guard : C.posts);
  }
}
function cbUpdate(dt) {
  if (!CB.on || ZG.on) return;
  for (const C of CB.list) {
    const d = dist(cam.x, cam.y, C.cx, C.y0); C.v = C.v || [];
    C.v = C.v.filter(v => { if (vehicles.includes(v) && !v.dead && v.driver !== 'player') return true; if (v.driver === 'player' && dist(P.x, P.y, C.cx, C.y0) < 500) { v.keep = false; const c = GANG.crews.find(c => c.hq === C.H && !friendlyCrew(c) && c.hate <= 0); if (c) gangIrk(c, 'gangLook'); } return false; });
    if (d > 1500) { for (const v of C.v) { const i = vehicles.indexOf(v); if (i >= 0 && !inView(v.x, v.y, 60)) removeVehicle(i); } if (d > 1700) C.v = []; C.filled = false; continue; }
    if (C.filled || d > 1200 || !HQ.guard || tcFallen(C.i)) continue; C.filled = true;
    C.carAt.slice(0, LOWEND ? 1 : CB.cars).forEach((q, k) => { const t = BV_K[C.i].xe[k % 3], v = makeVehicle(t[0], q.x, q.y, q.a, { role: 'parked', sleep: true, model: t[1], color: C.H.def.shirt }); v.keep = true; v.tuned = true; C.v.push(v); });
  }
  // the extra men of the bike yard: two groups at the tables and round the fire, on top of the one that rides out (lotUpdate)
  const B = BIKE_LOT, far = dist(cam.x, cam.y, B.cx, B.cy);
  if (!BLOT.on || far > 1100 || HORDE.on || BRAWL.on || !BLOT.more) return;
  BLOT.side = (BLOT.side || []).filter(lotCrewOk);
  for (const c of BLOT.side) if (BLOT.crew && BLOT.crew.hate > 0 && c.hate <= 0) gangProvoke(c);
  if ((CB.ttT = (CB.ttT || 0) - dt) > 0 || BLOT.side.length >= (LOWEND ? 1 : 2) || inView(B.fire[0], B.fire[1], 40)) return; CB.ttT = 6;
  const c = spawnCrew(B.fire[0], B.fire[1], BIKER_DEF, 6); Object.assign(c, { biker: BLOT, lot: true, side: true, moveT: 1e9, home: null });
  for (const e of c.members) { e.capCol = Math.random() < 0.5 ? pick(BIKER_COLS) : undefined; e.noCap = !e.capCol; } cbSeat(c, B.posts); BLOT.side.push(c);
}

/* ---------- meshes (buildWorld, 3b-scene.js) ---------- */
const FIRES3 = [];
function buildCanCu() {
  const dark = rgb01('#1c1b1f'), glass = [0.16, 0.2, 0.26, 21], wood = mat(rgb01('#7a5233'), 10), steel = rgb01('#6f7478'), white = rgb01('#f1ede2'), warm = rgb01('#ffd79a');
  for (const C of CB.list) {
    const S = C.st, W = C.W, D = C.D, tag = rgb01(C.H.def.tag), wall = rgb01(S.wall), w2 = rgb01(S.w2), trim = rgb01(S.trim), rnd = mulberry32(5100 + C.i), face = C.s > 0 ? 'N' : 'S';
    // the building (bld): what is above CI_CUT goes into the mesh hidden while the player is inside; the back wall stays whole
    const UP = ciPen(); let bld = false; const hi = (w0, y) => bld && y >= CI_CUT - 0.5 && w0 <= C.B[3] - 6;
    const at = (u, w) => chunkAt(...cbPt(C, u, w)), B = (k, u0, u1, w0, w1, y0, y1, c, top, bot) => { if (bld && y0 < CI_CUT - 0.5 && y1 > CI_CUT && w0 <= C.B[3] - 6) { B(k, u0, u1, w0, w1, y0, CI_CUT, c, top); y0 = CI_CUT; }
      const a = cbPt(C, u0, w0), b = cbPt(C, u1, w1); (hi(w0, y0) ? UP[k] : at((u0 + u1) / 2, (w0 + w1) / 2).g[k]).box(Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), c, top, bot); };
    const cy = (k, u, w, y0, y1, r, c, n) => { if (bld && y0 < CI_CUT - 0.5 && y1 > CI_CUT) { cy(k, u, w, y0, CI_CUT, r, c, n); y0 = CI_CUT; } const [x, z] = cbPt(C, u, w); (hi(w, y0) ? UP[k] : at(u, w).g[k]).cyl(x, z, y0, y1, r, n || 10, c, bld && y1 === CI_CUT ? c : undefined); }, ico = (k, u, y, w, r, c, sy) => { const [x, z] = cbPt(C, u, w); (hi(w, y) ? UP[k] : at(u, w).g[k]).ico(x, y, z, r, c, sy || 1); };
    const flat = (u0, u1, w0, w1, y, c) => { const a = cbPt(C, u0, w0), b = cbPt(C, u1, w1); at((u0 + u1) / 2, (w0 + w1) / 2).g.ground.flat(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), y, c); };
    const sign = (t, c, u, w, len, y) => { const [x, z] = cbPt(C, u, w); signBoard(at(u, w), t, c, 'shop', x - len / 2, x + len / 2, z, y, 0, face); };
    // paving in big slabs, the drive to the door
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) flat(-W + i * W / 3, -W + (i + 1) * W / 3, j * D / 6, (j + 1) * D / 6, BASEY + 0.06, mat(shade(rgb01('#857d70'), (i + j) % 2 ? 0.92 : 1.04), 2));
    flat(-26, 26, -14, C.porch, BASEY + 0.1, mat(rgb01('#6d6a68'), 7)); for (const s of [-1, 1]) flat(s * 27 - 1, s * 27 + 1, 0, C.porch, BASEY + 0.14, trim);
    { const [x, z] = cbPt(C, 0, C.porch - 38), g = at(0, C.porch - 38).g.solid; g.cyl(x, z, 0.1, 0.34, 17, 28, trim); g.cyl(x, z, 0.34, 0.4, 15.5, 28, rgb01(C.H.def.shirt)); g.cyl(x, z, 0.4, 0.46, 9, 5, tag); }   // the gang's mark in the floor
    // the wall: a plinth, panels, a coping, spikes
    for (const [u0, u1, w0, w1] of C.wall) { const hz = u1 - u0 > w1 - w0, L = hz ? u1 - u0 : w1 - w0, a0 = hz ? u0 : w0;
      B('solid', u0, u1, w0, w1, 0, 18, wall); B('solid', u0 - 0.6, u1 + 0.6, w0 - 0.6, w1 + 0.6, 0, 4, shade(w2, 0.8)); B('solid', u0 - 0.8, u1 + 0.8, w0 - 0.8, w1 + 0.8, 18, 19.4, trim);
      for (let d = 0; d <= L + 0.1; d += L / Math.max(1, Math.round(L / 44))) { const p = a0 + d; if (hz) B('solid', p - 3, p + 3, w0 - 1.2, w1 + 1.2, 0, 22, w2); else B('solid', u0 - 1.2, u1 + 1.2, p - 3, p + 3, 0, 22, w2); }
      for (let d = 3; d < L; d += LOWEND ? 12 : 5) { const p = a0 + d, m = hz ? (w0 + w1) / 2 : (u0 + u1) / 2; if (hz) B('solid', p - 0.25, p + 0.25, m - 0.25, m + 0.25, 19.4, 24, dark); else B('solid', m - 0.25, m + 0.25, p - 0.25, p + 0.25, 19.4, 24, dark); }
      const a = cbPt(C, u0, w0), b = cbPt(C, u1, w1); hgMark(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 20); }
    // the gate: two towers, a beam with the name, the open leaves, lamps
    for (const s of [-1, 1]) { B('solid', s * (CB_GATE + 5) - 6, s * (CB_GATE + 5) + 6, -2, 8, 0, 44, w2); B('solid', s * (CB_GATE + 5) - 7, s * (CB_GATE + 5) + 7, -3, 9, 44, 47, trim); ico('nglow', s * (CB_GATE + 5), 50, 3, 3, warm); B('solid', s * (CB_GATE + 5) - 4, s * (CB_GATE + 5) + 4, -2.4, -2, 8, 38, wall);
      for (let k = 0; k < 9; k++) B('solid', s * CB_GATE - 0.4, s * CB_GATE + 0.4, 9 + k * 3, 9.8 + k * 3, 1, 22, dark); B('solid', s * CB_GATE - 0.6, s * CB_GATE + 0.6, 9, 34, 21, 22.4, dark); B('solid', s * CB_GATE - 0.6, s * CB_GATE + 0.6, 9, 34, 3, 4, dark); }
    B('solid', -CB_GATE, CB_GATE, 1, 5, 32, 44, wall); B('solid', -CB_GATE, CB_GATE, 0.4, 5.6, 44, 45.4, trim); sign(S.name, C.H.def.tag, 0, 0.8, 46, 32.6);
    B('solid', -CB_GATE - 26, -CB_GATE - 8, 8, 24, 0, 22, white); B('solid', -CB_GATE - 28, -CB_GATE - 6, 6, 26, 22, 24, trim); B('glow', -CB_GATE - 8.2, -CB_GATE - 7.8, 11, 21, 10, 17, glass);
    // the building: a plinth, the body, floors marked by bands, windows, pilasters
    const [b0, b1, d0, d1] = C.B, top = S.fl * CB_FH + 4, kinh = S.roof === 'kinh';
    const pl = shade(w2, 0.75); for (const s of [-1, 1]) { B('solid', s < 0 ? b0 - 2 : 14, s < 0 ? -14 : b1 + 2, d0 - 2, d0, 0, 4, pl); B('solid', s < 0 ? b0 - 2 : b1, s < 0 ? b0 : b1 + 2, d0, d1 + 2, 0, 4, pl); } B('solid', b0, b1, d1, d1 + 2, 0, 4, pl);
    bld = true; ciBuild(C, B, cy, ico, flat, sign); B('solid', b0, b1, d0, d1, 36.2, top, wall, undefined, true);
    { const a = cbPt(C, b0, d0), b = cbPt(C, b1, d1); hgMark(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), top + 10); }
    for (let f = 1; f <= S.fl; f++) B('solid', b0 - 1.6, b1 + 1.6, d0 - 1.6, d1 + 1.6, 2 + f * CB_FH, 4.6 + f * CB_FH, f === S.fl ? trim : w2);
    const win = (u, y, w, h, side) => { const lit = rnd() < 0.55 ? 'nglow' : 0, c = lit ? shade(warm, 0.55 + rnd() * 0.4) : glass;
      if (!side) { B('solid', u - w / 2 - 1, u + w / 2 + 1, d0 - 1, d0 + 1, y - 1, y + h + 1, trim); B('solid', u - w / 2, u + w / 2, d0 - 1.3, d0, y, y + h, glass); if (lit) B(lit, u - w / 2 + 0.4, u + w / 2 - 0.4, d0 - 1.45, d0 - 1.3, y + 0.4, y + h - 0.4, c); B('solid', u - 0.4, u + 0.4, d0 - 1.7, d0 - 1.4, y, y + h, trim); B('solid', u - w / 2 - 2, u + w / 2 + 2, d0 - 2.6, d0, y - 2, y - 1, trim); }
      else { const x = side < 0 ? b0 : b1; B('solid', x - 1, x + 1, u - w / 2 - 1, u + w / 2 + 1, y - 1, y + h + 1, trim); B('solid', x - 1.3, x + 1.3, u - w / 2, u + w / 2, y, y + h, glass); if (lit) { const X = x + side * 1.35; B(lit, X - 0.1, X + 0.1, u - w / 2 + 0.4, u + w / 2 - 0.4, y + 0.4, y + h - 0.4, c); } } };
    for (let f = 0; f < S.fl; f++) { const y = 12 + f * CB_FH;
      if (kinh && f) { B('solid', b0 + 8, b1 - 8, d0 - 1.4, d0, y - 5, y + 21, glass); for (let u = b0 + 8; u <= b1 - 7; u += 16) B('solid', u - 0.6, u + 0.6, d0 - 2.2, d0, y - 5, y + 21, trim); for (let k = 0; k < 6; k++) if (rnd() < 0.6) B('nglow', b0 + 9 + k * 34, b0 + 23 + k * 34, d0 - 1.6, d0 - 1.4, y - 4, y + 20, shade(warm, 0.5)); }
      else for (const u of [-92, -62, -34, 34, 62, 92]) if (f) win(u, y, 15, 17);
      if (f && !kinh) win(0, y - 4, 20, 21);
      for (const s of [-1, 1]) for (let w = d0 + 22; w < d1 - 12; w += 30) win(w, y, 14, 17, s); }
    for (const u of [-108, -77, -48, 48, 77, 108]) B('solid', u - 2.4, u + 2.4, d0 - 2.4, d0, 4, top, w2);
    // the porch: steps, columns, the big doors, the balcony over it with the gang's name
    for (let k = 0; k < 3; k++) B('solid', -46 + k * 2, 46 - k * 2, d0 - 34 + k * 3, d0, 0, 0.16 * (k + 1), mat(rgb01('#c9c2b4'), 3));
    for (const u of [-40, -20, 20, 40]) { cy('solid', u, d0 - 24, 0.4, 33, 2.6, S.roof === 'chua' ? rgb01('#a3202c') : white, 14); B('solid', u - 3.6, u + 3.6, d0 - 27.6, d0 - 20.4, 0.4, 3.4, trim); B('solid', u - 3.6, u + 3.6, d0 - 27.6, d0 - 20.4, 31, 33, trim); }
    B('solid', -46, 46, d0 - 30, d0, 33, 37, w2); B('solid', -46.6, 46.6, d0 - 30.6, d0, 37, 38, trim); for (let u = -45; u <= 45; u += 3) B('solid', u - 0.35, u + 0.35, d0 - 29.5, d0 - 28.8, 38, 47, dark); B('solid', -46, 46, d0 - 30, d0 - 28.4, 47, 48.4, trim);
    for (const u of [-28, 28]) { ico('nglow', u, 24, d0 - 3, 2, warm); }
    for (const s of [-1, 1]) { B('solid', s * 31 - 14, s * 31 + 14, d0 - 0.8, d0, 11, 19.4, dark); sign('BĂNG ' + S.name, C.H.def.tag, s * 31, d0 - 1, 26, 12); } B('nglow', -46, 46, d0 - 31, d0 - 30.6, 32.4, 33, tag);
    // the roof
    const z0 = Math.min(...[d0, d1].map(w => cbPt(C, 0, w)[1])), z1 = Math.max(...[d0, d1].map(w => cbPt(C, 0, w)[1])), g = UP.solid, X0 = C.cx + b0, X1 = C.cx + b1, rc = mat(rgb01(S.rc), 9);
    if (S.roof === 'chua') { g.hip(X0 - 12, z0 - 12, X1 + 12, z1 + 12, top, 16, 30, rc); g.box(X0 + 24, top + 14, z0 + 24, X1 - 24, top + 30, z1 - 24, wall); g.hip(X0 + 12, z0 + 12, X1 - 12, z1 - 12, top + 30, 20, 30, rc);
      for (const [x, z] of [[X0 - 12, z0 - 12], [X1 + 12, z0 - 12], [X0 - 12, z1 + 12], [X1 + 12, z1 + 12]]) { const sx = x < C.cx ? -1 : 1, sz = z < (z0 + z1) / 2 ? -1 : 1; for (let k = 0; k < 4; k++) g.box(x + sx * k * 2 - 1.4, top + k * k * 0.9, z + sz * k * 2 - 1.4, x + sx * k * 2 + 1.4, top + 2.6 + k * k * 0.9, z + sz * k * 2 + 1.4, trim); }
      for (const u of [-30, 30]) for (let k = 0; k < 3; k++) { ico('nglow', u + (k - 1) * 9, 27, d0 - 28, 2.2, rgb01('#ff3030'), 1.3); } }
    else if (S.roof === 'ngoi') { g.hip(X0 - 9, z0 - 9, X1 + 9, z1 + 9, top, 26, 46, rc); for (const u of [-60, 0, 60]) { B('solid', u - 11, u + 11, d0 + 4, d0 + 26, top, top + 20, wall); const [x, z] = cbPt(C, u, d0 + 15); g.gable(x - 13, z - 13, x + 13, z + 13, top + 20, 9, rc, wall); B('nglow', u - 6, u + 6, d0 + 3.6, d0 + 4, top + 5, top + 16, warm); } }
    else { B('solid', b0, b1, d0, d0 + 2, top, top + 10, w2); B('solid', b0, b1, d1 - 2, d1, top, top + 10, w2); B('solid', b0, b0 + 2, d0, d1, top, top + 10, w2); B('solid', b1 - 2, b1, d0, d1, top, top + 10, w2);
      if (kinh) { for (let k = 0; k < 7; k++) ico('solid', b0 + 20 + k * 30, top + 5, d0 + 16 + (k % 2) * 14, 8, rgb01(k % 2 ? '#4a7a36' : '#5f8f3a'), 0.8); B('solid', -40, 40, d0 + 50, d1 - 10, top, top + 26, glass); B('solid', -42, 42, d0 + 48, d1 - 8, top + 26, top + 28, trim); }
      else { const [x, z] = cbPt(C, 0, (d0 + d1) / 2); g.cyl(x, z, top, top + 1.2, 34, 32, rgb01('#59636c')); g.cyl(x, z, top + 1.2, top + 1.4, 26, 32, rgb01('#e8e6dc')); g.cyl(x, z, top + 1.4, top + 1.6, 23.5, 32, rgb01('#59636c')); for (const s of [-1, 1]) g.box(x + s * 9 - 1.6, top + 1.6, z - 12, x + s * 9 + 1.6, top + 1.8, z + 12, rgb01('#e8e6dc')); g.box(x - 9, top + 1.6, z - 1.6, x + 9, top + 1.8, z + 1.6, rgb01('#e8e6dc')); B('solid', b0 + 12, b0 + 46, d1 - 40, d1 - 8, top, top + 24, w2); cy('solid', b0 + 29, d1 - 24, top + 24, top + 56, 0.8, steel, 6); ico('nglow', b0 + 29, top + 57, d1 - 24, 1.6, rgb01('#ff3030')); } }
    bld = false; ciDone(C, UP);
    // the open garage along the side
    { const [u0, u1, w0, w1] = C.G; for (const w of [w0 + 2, (w0 + w1) / 2, w1 - 2]) B('solid', u0, u0 + 2.4, w - 1.2, w + 1.2, 0, 28, steel); B('solid', u0 - 3, u1, w0 - 2, w1 + 2, 28, 30.4, mat(rgb01(S.rc), 12)); for (let k = 0; k <= 3; k++) flat(u0, u1 - 2, w0 + 7 + k * 30 - 0.5, w0 + 7 + k * 30 + 0.5, BASEY + 0.12, white); B('nglow', u0 + 10, u1 - 8, w0 + 20, w0 + 21, 27.4, 28, white); B('nglow', u0 + 10, u1 - 8, w1 - 21, w1 - 20, 27.4, 28, white);
      for (let k = 0; k < 4; k++) cy('solid', u1 - 5, w1 + 8 + (k > 2 ? 8 : 0), (k % 3) * 2.4, (k % 3) * 2.4 + 2.2, 3.6, dark, 14); }
    // the yard: card tables with stools and parasols, weights, the drum of fire, sofas on the porch, flags, trees
    C.tables.forEach(([u, w], k) => { cy('solid', u, w, 0.1, 6.6, 0.7, steel); cy('solid', u, w, 6.6, 7.3, 5.4, wood, 16); for (let q = 0; q < 6; q++) B('solid', u - 3 + q * 1.1, u - 2.2 + q * 1.1, w - 1.6 + (q % 3), w - 0.4 + (q % 3), 7.3, 7.4, q % 2 ? white : rgb01('#c9302c')); cy('glow', u + 2.6, w + 2.4, 7.3, 9, 0.5, rgb01('#d9a441'), 8); cy('glow', u - 2.8, w + 2.8, 7.3, 9, 0.5, rgb01('#7bd88f'), 8);
      cy('solid', u, w, 7.3, 25, 0.5, white, 8); { const [x, z] = cbPt(C, u, w); at(u, w).g.solid.cone(x, z, 24, 29, 15, 12, k % 2 ? w2 : rgb01(C.H.def.shirt === '#17171c' ? '#b3122e' : C.H.def.shirt)); }
      for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.4 * k; cy('solid', u + Math.cos(a) * 9.5, w + Math.sin(a) * 9.5, 0.1, 2.7, 2, rgb01(['#c9302c', '#2a6fb0'][q % 2]), 10); } });
    { const [u, w] = C.gym; flat(u - 14, u + 54, w - 12, w + 14, BASEY + 0.16, rgb01('#2c3138')); B('solid', u + 6, u + 12, w - 10, w + 2, 3, 4.4, dark); for (const q of [-1, 1]) B('solid', u + 9 + q * 4 - 0.4, u + 9 + q * 4 + 0.4, w - 10, w - 9, 0, 11, steel); B('solid', u - 2, u + 20, w - 9.8, w - 9.2, 10.6, 11.2, steel); for (const q of [-1, 0, 19, 20]) B('solid', u + q - 0.4, u + q + 0.4, w - 12, w - 7, 8.4, 13.4, dark);
      B('solid', u + 47, u + 48.4, w - 1, w + 1, 0, 25, steel); B('solid', u + 38, u + 48, w - 0.6, w + 0.6, 24, 25, steel); cy('solid', u + 40, w, 8, 20, 2.6, rgb01('#a3202c'), 14); cy('solid', u + 40, w, 20, 24, 0.2, dark, 5); }
    { const [u, w] = C.fire; cy('solid', u, w, 0.1, 8, 3.2, rgb01('#6b4a34'), 14); cy('nglow', u, w, 8, 8.3, 2.8, rgb01('#ff8a2a'), 12); const q = cbPt(C, u, w); FIRES3.push([q[0], 9, q[1]]); }
    for (const s of [-1, 1]) { const u = s * 62, w = C.porch + 16, c = rgb01(C.i === 2 ? '#7a3b22' : '#3a1c22'); B('solid', u - 10, u + 10, w - 5, w + 4, 0.2, 5, c); B('solid', u - 10, u + 10, w + 2, w + 5, 5, 11, c); for (const q of [-1, 1]) B('solid', u + q * 10 - 1.4, u + q * 10 + 1.4, w - 5, w + 5, 0.2, 7.6, c); B('solid', u - 7, u + 7, w - 17, w - 11, 0.2, 4.4, wood); cy('glow', u + 3, w - 14, 4.4, 6.6, 0.5, rgb01('#d9a441'), 8); }
    for (const s of [-1, 1]) for (const [u, w] of [[44, 34], [44, 74]]) { cy('solid', s * u, w, 0, 26, 0.6, dark, 8); ico('nglow', s * u, 28, w, 2.4, warm); cy('solid', s * u, w, 0, 3, 2, trim, 8); }
    for (const s of [-1, 1]) { cy('solid', s * 56, 16, 0, 60, 0.7, steel, 8); B('solid', s * 56 + (s > 0 ? 0.7 : -20.7), s * 56 + (s > 0 ? 20.7 : -0.7), 15.8, 16.2, 46, 59, rgb01(C.H.def.shirt)); B('solid', s * 56 + (s > 0 ? 0.7 : -20.7), s * 56 + (s > 0 ? 20.7 : -0.7), 15.7, 16.3, 51, 54, tag); }
    for (const [u, w] of [[-W + 14, D * 0.5], [W - 60, 24], [-W + 13, D - 30], [W - 14, D * 0.62]]) { B('solid', u - 6, u + 6, w - 6, w + 6, 0, 4, w2); cy('solid', u, w, 4, 14, 0.9, rgb01('#6a4a30'), 6); ico('solid', u, 20, w, 8, rgb01('#4c7a38'), 1.1); ico('solid', u + 3, 27, w - 2, 5.6, rgb01('#5c8d40'), 1); }
  }
  buildBaiXe(); buildBangViet();
}
// what the wider Trẻ Trâu yard adds to its mesh (buildLand draws the ground, the walls, the slots, the shed and the sign)
function buildBaiXe() {
  const B = BIKE_LOT, G = (x, y) => chunkAt(x, y).g, pink = rgb01('#e04fb0'), lime = rgb01('#9be03a'), cyan = rgb01('#45e0ff'), dark = rgb01('#232127'), steel = rgb01('#6f7478'), wood = mat(rgb01('#7a5233'), 10);
  // a clubhouse of stacked containers, painted all over, with a stair and a lit door
  { const c = B.club, g = G(c.x0 + 20, c.y0 + 40), s = g.solid, my = (c.y0 + c.y1) / 2; s.box(c.x0, 0, c.y0, c.x1, 26, my - 1, mat(rgb01('#2f6fa0'), 12)); s.box(c.x0, 0, my + 1, c.x1, 26, c.y1, mat(rgb01('#b5452f'), 12)); s.box(c.x0, 27, c.y0 + 10, c.x1 - 6, 53, c.y0 + 60, mat(rgb01('#8a3a9a'), 12)); hgMark(c.x0, c.y0, c.x1, c.y1, 54);
    s.box(c.x1 - 0.4, 26, c.y0 + 62, c.x1 + 0.4, 27, c.y1, steel); for (let y = c.y0 + 62; y < c.y1; y += 6) s.box(c.x1 - 0.4, 27, y, c.x1 + 0.4, 35, y + 0.7, steel); s.box(c.x1 - 0.5, 35, c.y0 + 62, c.x1 + 0.5, 36, c.y1, pink);
    for (let k = 0; k < 9; k++) s.box(c.x1 + 1, k * 3, c.y1 - 8 - k * 4, c.x1 + 9, k * 3 + 1, c.y1 - 3 - k * 4, steel);
    s.box(c.x1, 0, c.y0 + 14, c.x1 + 0.5, 21, c.y0 + 26, dark); g.nglow.box(c.x1 + 0.5, 0, c.y0 + 13, c.x1 + 0.9, 22, c.y0 + 13.8, pink); g.nglow.box(c.x1 + 0.5, 0, c.y0 + 26.2, c.x1 + 0.9, 22, c.y0 + 27, pink); g.nglow.box(c.x1 + 0.5, 21.4, c.y0 + 13, c.x1 + 0.9, 22.2, c.y0 + 27, pink); g.nglow.box(c.x1 - 5.9, 34, c.y0 + 18, c.x1 - 5.6, 46, c.y0 + 52, [0.9, 0.7, 0.35]);
    signBoard(chunkAt(c.x1, my), 'TRẺ TRÂU', '#ff4fd8', 'shop', c.y0 + 34, c.y0 + 78, c.x1 + 0.7, 9, 0, 'E');
    const rnd = mulberry32(771); for (let k = 0; k < 26; k++) { const y = c.y0 + 30 + rnd() * 60, h = 2 + rnd() * 20, q = pickR(rnd, [pink, lime, cyan, [1, 0.8, 0.2]]); s.box(c.x1, h, y, c.x1 + 0.3, h + 0.8 + rnd() * 3, y + 1 + rnd() * 6, q); } }
  // the ground of the whole yard over the grass and paths that were there, the rows painted again
  for (let x = B.x0; x < B.x1; x += 85) for (let z = B.y0; z < B.y1; z += 49) G(x + 42, z + 24).ground.flat(x, z, Math.min(B.x1, x + 85), Math.min(B.y1, z + 49), 0.44, mat(rgb01(((x - B.x0) / 85 + (z - B.y0) / 49) % 2 ? '#6f6a62' : '#69645c'), 7));
  for (const q of B.slots) for (const s of [-12, 12]) G(q.x, q.y).ground.flat(q.x + s - 0.5, q.y - 14, q.x + s + 0.5, q.y + 14, 0.5, cc('line'));
  // under the shed: low tables with crates of drinks, a wall of loudspeakers, coloured tubes
  const S = B.shed; for (let x = S.x0 + 52; x < S.x1 - 10; x += 50) for (const z of [S.y0 + 2, S.y1 - 2]) G(x, z).solid.box(x - 1.5, 0, z - 1.5, x + 1.5, 26, z + 1.5, rgb01('#5a5650'));
  for (let x = S.x0; x < S.x1; x += 40) { const q = [pink, cyan, lime][((x - S.x0) / 40) % 3 | 0]; G(x + 20, S.y0).nglow.box(x + 2, 25, S.y0 - 3, x + 38, 25.8, S.y0 - 2.4, q); }
  B.tables.forEach(([x, z], k) => { const g = G(x, z); g.solid.cyl(x, z, 0.2, 5, 0.8, 8, steel); g.solid.cyl(x, z, 5, 5.7, 5, 14, k % 2 ? rgb01('#c9302c') : rgb01('#2a6fb0')); for (let q = 0; q < 5; q++) g.glow.cyl(x + Math.cos(q * 1.4) * 2.8, z + Math.sin(q * 1.4) * 2.8, 5.7, 8, 0.45, 7, rgb01(['#7bd88f', '#d9a441', '#d8e8f0'][q % 3])); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.5 * k; g.solid.cyl(x + Math.cos(a) * 9, z + Math.sin(a) * 9, 0.2, 2.7, 2, 10, rgb01(['#e04fb0', '#9be03a', '#2a6fb0', '#ffd34d'][q])); } });
  { const g = G(-2800, S.y1), x = -2806; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.solid.box(x + i * 11, j * 12, S.y1 - 12, x + 10 + i * 11, j * 12 + 11.4, S.y1 - 3, dark); g.solid.box(x + 1.6 + i * 11, j * 12 + 1.6, S.y1 - 12.5, x + 8.4 + i * 11, j * 12 + 8.4, S.y1 - 12, rgb01('#4a4750')); g.nglow.box(x + 2 + i * 11, j * 12 + 9.4, S.y1 - 12.6, x + 8 + i * 11, j * 12 + 10.2, S.y1 - 12.4, i % 2 ? pink : cyan); } }
  { const [x, z] = B.fire, g = G(x, z); g.solid.cyl(x, z, 0.2, 7.5, 3.4, 14, rgb01('#6b4a34')); g.nglow.cyl(x, z, 7.5, 7.8, 3, 12, rgb01('#ff8a2a')); FIRES3.push([x, 8.6, z]); }
  // the repair bay: a roof on posts, a tool wall, a lift, tyres
  { const f = B.fix, g = G(f.x0 + 50, f.y0 + 20), s = g.solid; for (const x of [f.x0 + 2, (f.x0 + f.x1) / 2, f.x1 - 2]) s.box(x - 1.2, 0, f.y0, x + 1.2, 25, f.y0 + 2.4, steel); s.box(f.x0 - 3, 25, f.y0 - 4, f.x1 + 3, 27, f.y1, mat(rgb01('#3d6fa3'), 12)); s.box(f.x0, 0, f.y1 - 6, f.x1, 25, f.y1 - 3, mat(rgb01('#b9b2a2'), 14)); hgMark(f.x0, f.y0, f.x1, f.y1, 28);
    s.box(f.x0 + 6, 7, f.y1 - 14, f.x0 + 50, 8, f.y1 - 6, wood); for (const x of [f.x0 + 8, f.x0 + 47]) s.box(x, 0, f.y1 - 13, x + 1.4, 7, f.y1 - 7, wood); for (let k = 0; k < 12; k++) s.box(f.x0 + 8 + k * 3.4, 12 + (k % 3) * 2.4, f.y1 - 6.4, f.x0 + 9 + k * 3.4, 17 + (k % 4), f.y1 - 6, k % 4 ? steel : rgb01('#c9302c'));
    for (let k = 0; k < 9; k++) s.cyl(f.x1 - 10 - (k / 3 | 0) * 8, f.y1 - 12, (k % 3) * 2.2, (k % 3) * 2.2 + 2, 3.4, 14, dark); s.box(f.x0 + 34, 0.2, f.y0 + 14, f.x0 + 60, 3, f.y0 + 24, rgb01('#c0392b')); g.nglow.box(f.x0 + 10, 24.2, f.y0 + 10, f.x1 - 10, 24.8, f.y0 + 11, [1, 1, 0.95]);
    signBoard(chunkAt(f.x0 + 60, f.y0), 'SỬA XE · ĐỘ XE', '#9be03a', 'shop', f.x0 + 37, f.x0 + 83, f.y0 - 4.6, 24, 0, 'N'); }
  // lamps with coloured heads over the rows, a stunt ramp by the side wall
  for (const x of [-2930, -2820, -2706]) { const g = G(x, B.y0 + 85); g.solid.cyl(x, B.y0 + 85, 0, 40, 0.7, 8, steel); g.nglow.box(x - 5, 39, B.y0 + 83, x + 5, 40.4, B.y0 + 87, [1, 0.94, 0.8]); addCirc(x, B.y0 + 85, 1.4, 'post'); }
  { const g = G(-2590, B.y0 + 60).solid, a = [-2612, 0.3, B.y0 + 90], b = [-2580, 0.3, B.y0 + 90]; g.quad(a, b, [-2580, 9, B.y0 + 52], [-2612, 9, B.y0 + 52], [0, 0.97, 0.23], wood); g.box(-2612, 0, B.y0 + 50, -2580, 9, B.y0 + 52, dark); }
}
// the drums burn: flames and smoke near the camera (hqUpdate)
function cbFire(dt) { if ((CB.ft = (CB.ft || 0) - dt) > 0) return; CB.ft = LOWEND ? 0.16 : 0.07; for (const [x, h, z] of FIRES3) if (inView(x, z, 40) && dist(cam.x, cam.y, x, z) < 500 && G.rain < 0.4) addPart('fire', x + rr(-1.6, 1.6), z + rr(-1.6, 1.6), rr(-2, 2), rr(-2, 2), rr(0.35, 0.7), rr(2, 3.4), { h, vh: rr(12, 22) }); }
