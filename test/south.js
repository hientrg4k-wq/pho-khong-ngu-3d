// MIỀN CẢNH ĐẸP (the south, 1d-south.js) and the gangs' convoys to its sights (6z-capture.js):
// the roads join the city by two sea bridges, every sight is reachable, sights block, a gang's
// convoy drives from its HQ to a point and takes it, a far one is settled quietly, the player takes
// a point for their gang, a point of the player's gang under siege is lost if nobody comes, saving
// keeps who holds what, and the region draws by day and night with the map open.
// Run: npm run build && node test/south.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('south');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; TURF.on = false; GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; CHEAT.god = true; clearGangs();
    BIKERS.on = false; NZ.on = false; G.clockLock = 12 * 60;
    if (P.car) exitCar(true);
    // ---- the region ----
    res.sights = SIGHTS.length; res.edges = SEDGES.length;
    // car parks all round the map (người dùng yêu cầu), no place names on the map
    const area = a => CAP_LOTS.filter(L => L.area === a).length;
    res.lots = { n: CAP_LOTS.length, nam: area('NAM'), bac: area('BẮC'), dong: area('ĐÔNG'), tay: area('TÂY'), names: SOUTH_LABELS.concat(NORTH_LABELS).filter(l => l.sight).length, onRoad: 0, booth: 0, slots: 0, parked: 0, overlap: 0 };
    for (const L of CAP_LOTS) {
      for (let x = L.x0 + 5; x < L.x1; x += 15) for (let y = L.y0 + 5; y < L.y1; y += 15) if (onRoadway(x, y) || (L.area === 'TÂY' && roadDist(x, y) < 0)) res.lots.onRoad++;
      if (solidAt((L.booth.x0 + L.booth.x1) / 2, (L.booth.y0 + L.booth.y1) / 2)) res.lots.booth++;
      res.lots.slots += L.slots.length; res.lots.parked += spots.filter(q => inRect(L, q.x, q.y, 0)).length;
      for (const M of CAP_LOTS) if (M !== L && !(M.x0 > L.x1 || M.x1 < L.x0 || M.y0 > L.y1 || M.y1 < L.y0)) res.lots.overlap++;
    }
    const from = nearestNode(SBR[0], SPAN - CELL);
    res.paths = SIGHTS.map(S => { const p = astar(from, nearestNode(S.cx, S.cy)); return p ? p.length : 0; });
    res.solid = SIGHTS.filter(S => S.solid.length).every(S => S.solid.every(b => solidAt((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)));
    res.road = SIGHTS.every(S => surfaceAt(S.cx, S.cy) === SURF.road);
    res.world = WORLD.y1 > SOUTH.y1;
    // ---- a convoy drives from Hắc Long's HQ to a free point and takes it ----
    CAP.on = true; capInit(); CAP.t = 1e9;
    for (const p of CAP.pts) p.own = -1;
    const p0 = CAP.pts.find(p => p.name === 'BÃI NAM 2') || CAP.pts[0];
    P.x = p0.x; P.y = p0.y + 60; cam.x = P.x; cam.y = P.y;   // the player waits on the point (in no gang: they leave the player alone)
    const C = capLaunch(GANG_DEFS[0], p0, true);
    res.launched = !!C && C.cars.length >= 2 && C.cars.every(v => v.riders.length > 0);
    res.seats = C ? C.cars.map(v => v.type + ':' + v.riders.length) : [];
    let t = 0, minD = 1e9;
    for (; t < 60 * 180 && p0.own === -1; t++) {
      step(1);
      if (t % 60 === 0) for (const v of C.cars) minD = Math.min(minD, dist(v.x, v.y, p0.x, p0.y));
    }
    res.driveT = Math.round(t / 60); res.minD = Math.round(minD);
    res.taken = p0.own === GANG_DEFS[0].idx; res.state = C.state; res.guard = !!p0.guard && p0.guard.def === GANG_DEFS[0];
    res.convoyGone = !CAP.convoys.includes(C);
    // ---- far from the camera: settled without a fight ----
    const p1 = CAP.pts.find(p => p !== p0 && p.own === -1);
    P.x = SBR[0]; P.y = 2 * CELL; cam.x = P.x; cam.y = P.y;
    const C1 = capLaunch(GANG_DEFS[1], p1, true);
    for (const v of C1.cars) { const s = capSpot(p1.x, p1.y, 150, 450, v.type); if (s) { v.x = s.x; v.y = s.y; v.a = s.a; } }
    step(30);
    res.farTaken = p1.own === GANG_DEFS[1].idx && !CAP.convoys.includes(C1);
    res.farCarsGone = C1.cars.every(v => !vehicles.includes(v));
    // ---- the player in a gang takes a point ----
    G.gang = 2; const money0 = G.money;
    const p2 = CAP.pts.find(p => p.own === -1);
    P.x = p2.x; P.y = p2.y; cam.x = P.x; cam.y = P.y;
    step(60 * 3); res.holding = CAP.here === p2 && p2.hold > 2;
    res.obj = capObjective();
    step(60 * 4);
    res.mine = p2.own === GANG_DEFS[2].idx; res.prize = G.money - money0;
    // ---- a point of the player's gang under siege, the player far away: lost when time runs out ----
    P.x = SBR[0]; P.y = 2 * CELL; cam.x = P.x; cam.y = P.y;
    const C2 = capLaunch(GANG_DEFS[0], p2, true);
    res.siege = p2.siegeT === CAP_SIEGE && p2.atk === C2;
    res.siegeObj = capObjective();
    p2.siegeT = 0.3; step(30);
    res.lost = p2.own === GANG_DEFS[0].idx && !CAP.convoys.includes(C2);
    // ---- income, saving ----
    const p3 = CAP.pts.find(p => p.own === -1); p3.own = 2; const m1 = G.money; CAP.payT = 0.01; step(2); res.pay = G.money - m1;
    const sv = hqSaveData(); res.saved = Array.isArray(sv.cap) && sv.cap.length === CAP_LOTS.length;
    const before = CAP.pts.map(p => p.own).join(); for (const p of CAP.pts) p.own = -1; capRestore(sv.cap); res.restored = CAP.pts.map(p => p.own).join() === before;
    return res;
  });
  // ---- draw: the sights by day and night (one call each), the big map ----
  for (let i = 0; i < r.sights; i++) for (const hr of [11, 21]) { if (process.env.DBG) console.log('draw', i, hr); await g.page.evaluate(([i, hr]) => { const S = SIGHTS[i]; G.clockLock = hr * 60; P.x = S.cx; P.y = S.cy + 40; cam.x = P.x; cam.y = P.y; for (let k = 0; k < 4; k++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } render(); }, [i, hr]); }
  r.glErr = await g.page.evaluate(() => { G.state = 'play'; openMap(); closeMap(); return gl.getError(); });
  c.check('bãi trông coi chia đều 4 phía bản đồ (nam, bắc, đông, tây), không đè lên đường, có chòi gác và xe khách đỗ', r.lots.nam >= 8 && r.lots.bac >= 5 && r.lots.dong >= 2 && r.lots.tay >= 3 && r.lots.onRoad === 0 && r.lots.overlap === 0 && r.lots.booth === r.lots.n && r.lots.parked >= r.lots.n * 2, r.lots);
  c.check('bản đồ không còn tên địa danh', r.lots.names === 0, r.lots.names);
  c.check('có 10 cảnh đẹp và đường miền nam', r.sights === 10 && r.edges > 10, { sights: r.sights, edges: r.edges });
  c.check('GPS tìm được đường từ thành phố qua cầu vượt biển tới mọi cảnh', r.paths.every(n => n > 2), r.paths);
  c.check('công trình cảnh đẹp là vật cản', r.solid);
  c.check('quảng trường là mặt đường, thế giới đủ rộng', r.road && r.world);
  c.check('băng kéo đoàn 2–3 xe chở người đi chiếm điểm', r.launched, r.seats);
  c.check('đoàn xe lái từ trụ sở tới điểm và chiếm được', r.taken && r.convoyGone, { t: r.driveT, minD: r.minD, state: r.state });
  c.check('người thắng ở lại canh điểm', r.guard);
  c.check('ở xa camera: tự phân thắng thua, xe biến mất', r.farTaken && r.farCarsGone);
  c.check('người chơi trong băng đứng giữ điểm 6 giây thì chiếm được, có thưởng', r.holding && r.mine && r.prize >= 8000, { prize: r.prize, obj: r.obj });
  c.check('điểm của băng anh bị đánh: báo, có giờ để tới giữ', r.siege && !!r.siegeObj, r.siegeObj);
  c.check('không tới giữ kịp thì mất điểm', r.lost);
  c.check('điểm của băng anh có tiền định kỳ', r.pay >= 2500, { pay: r.pay });
  c.check('lưu và tải lại ai giữ điểm nào', r.saved && r.restored);
  c.check('WebGL không lỗi', r.glErr === 0);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
