// MIỀN THIÊN NHIÊN (the north, 1e-north.js / 3j-north.js): six landscapes joined to the city and the
// east district by two sea bridges. Every lookout is reachable by road, the big shapes block, the
// snow is slippery and cold, the volcano hot, traffic drives over the bridge, the effects run, and
// each landscape draws by day and night with the map open.
// Run: npm run build && node test/north.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('north');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; TURF.on = false; GANG.spawnT = 9999; GANG.cars = 0; GANG.wars = false; CHEAT.god = true; clearGangs();
    BIKERS.on = false; NZ.on = false; G.clockLock = 12 * 60;
    if (P.car) exitCar(true);
    res.spots = NSPOTS.length; res.edges = NEDGES.length;
    res.biomes = [...new Set(NSPOTS.map(S => nBiome(S.x, S.y)))].length;
    res.inside = NSPOTS.every(S => inNorth(S.cx, S.cy) && nBiome(S.x, S.y) === S.key);
    const from = nearestNode(NBR[0], CELL), fromE = nearestNode(NBR[1], EAST.y0 + CELL);
    res.paths = NSPOTS.map(S => { const p = astar(from, nearestNode(S.cx, S.cy)); return p ? p.length : 0; });
    res.pathsE = NSPOTS.map(S => { const p = astar(fromE, nearestNode(S.cx, S.cy)); return p ? p.length : 0; });
    res.road = NSPOTS.every(S => surfaceAt(S.cx, S.cy) === SURF.road);
    res.world = WORLD.y0 < NORTH.y0 && HG.oz < NORTH.y0;
    // the big shapes block; the sea round the land and beside the bridges blocks, the bridges do not
    const C = WATERFALL.cliff;
    res.block = {
      cliff: !!solidAt((C.x0 + C.x1) / 2, (C.y0 + C.y1) / 2), lake: !!circAt(NLAKE.x, NLAKE.y, 0), volcano: !!circAt(VOLCANO.x, VOLCANO.y, 0),
      mesas: MESAS.length > 4 && MESAS.every(M => circAt(M.x, M.y, 0)), peaks: PEAKS_N.length > 2 && PEAKS_N.every(M => circAt(M.x, M.y, 0)),
      pools: NPOOLS.length > 6, lava: LAVA.length > 3, pines: PINES.length > 150, bamboo: BAMBOO.length > 60, mangroves: MANGROVES.length > 30,
    };
    res.sea = { nw: ISLAND ? islandD(NORTH.x0 - 100, -3000) < 0 : !!solidAt(NORTH.x0 - 100, -3000), ne: MERGED ? inBelt(NORTH.x1 + 100, -3000) : !!solidAt(NORTH.x1 + 100, -3000), n: ISLAND ? !!solidAt(3000, NORTH.y0 - 3600) && islandD(3000, NORTH.y0 - 3600) > 0 && !solidAt(3000, NORTH.y0 - 30) : !!solidAt(3000, NORTH.y0 - 100), strait: MERGED ? !solidAt(NBR[0] - 200, -600) : !!solidAt(NBR[0] - 200, -600), bridge: !solidAt(NBR[0], -600), bridgeE: !solidAt(NBR[1], 0), straitE: MERGED ? !solidAt(NBR[1] + 200, 0) : !!solidAt(NBR[1] + 200, 0) };   // merged map (1f-merge.js): the old strait is open land
    // snow: slippery and cold; the volcano hot; the props keep off the roads
    const snowRoad = surfaceAt(4560, NY[1] - 300);
    res.snowSurf = snowRoad === SURF.snow && surfaceAt(NX[1], -4500) === SURF.road;
    cam.x = 4560; cam.y = -4500; const tCold = tempNow(); cam.x = 3000; cam.y = 2000; const tCity = tempNow();
    cam.x = VOLCANO.x; cam.y = VOLCANO.y + VOLCANO.r + 100; const tHot = tempNow();
    res.temp = { cold: tCold, city: tCity, hot: tHot };
    res.clear = [...PINES, ...BAMBOO, ...MANGROVES, ...MESAS, ...CACTI].every(o => northRoadDist(o.x, o.y) > 8);
    // a car driven by the AI from the city over the north bridge to the crossroads by the volcano
    const S = nodes[nearestNode(NX[2], NY[1])], A = nodes[from];
    const v = makeVehicle('sedan', A.x, A.y - 30, -Math.PI / 2, { driver: 'ai', role: 'gangcar' });
    v.keep = true; v.ai = { kind: 'goto', T: { x: S.x, y: S.y, near: 120 }, via: [], aggr: 0.85, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
    let t = 0, minY = 1e9;
    for (; t < 60 * 150; t++) { P.x = v.x; P.y = v.y + 60; cam.x = v.x; cam.y = v.y; step(1); minY = Math.min(minY, v.y); if (dist(v.x, v.y, S.x, S.y) < 200) break; }
    res.drive = { t: Math.round(t / 60), minY: Math.round(minY), d: Math.round(dist(v.x, v.y, S.x, S.y)), dead: !!v.dead };
    // snowfall in the snow mountains, none in the city; smoke from the volcano
    P.x = 4560; P.y = -4300; cam.x = P.x; cam.y = P.y; step(240); res.snowK = +NFX.snow.toFixed(2);
    P.x = VOLCANO.x; P.y = VOLCANO.y + VOLCANO.r + 200; cam.x = P.x; cam.y = P.y; step(120);
    res.smoke = parts.filter(p => p.k === 'plume' && p.h > VOLCANO.h && dist(p.x, p.y, VOLCANO.x, VOLCANO.y) < 400).length;
    P.x = 3000; P.y = 2000; cam.x = P.x; cam.y = P.y; step(300); res.snowCity = +NFX.snow.toFixed(2);
    // traffic and tourists appear up here
    P.x = NX[1]; P.y = NY[1] + 200; cam.x = P.x; cam.y = P.y; step(600);
    res.cars = vehicles.filter(q => !q.dead && inNorth(q.x, q.y)).length;
    res.peds = peds.filter(q => inNorth(q.x, q.y)).length;
    return res;
  });
  // draw each landscape by day and by night, then the map
  for (let i = 0; i < r.spots; i++) for (const hr of [11, 21]) await g.page.evaluate(([i, hr]) => { const S = NSPOTS[i]; G.clockLock = hr * 60; P.x = S.cx; P.y = S.cy; cam.x = P.x; cam.y = P.y; for (let k = 0; k < 4; k++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } render(); }, [i, hr]);
  r.glErr = await g.page.evaluate(() => { G.state = 'play'; openMap(); closeMap(); return gl.getError(); });

  c.check('6 điểm ngắm cảnh, mỗi vùng một kiểu địa hình', r.spots === 6 && r.biomes === 6 && r.inside, r);
  c.check('đường miền bắc nối vào đồ thị, đi tới mọi điểm từ thành phố và khu đông', r.edges > 15 && r.paths.every(n => n > 1) && r.pathsE.every(n => n > 1), { paths: r.paths, e: r.pathsE });
  c.check('quảng trường ngắm cảnh là mặt đường', r.road);
  c.check('thế giới và lưới camera phủ cả miền bắc', r.world);
  c.check('vách thác, hồ, núi lửa, núi đá đỏ, núi tuyết chặn đường đi; có đủ cây, ao, dung nham', Object.values(r.block).every(Boolean), r.block);
  c.check('biển chặn quanh miền bắc, hai cầu thông', Object.values(r.sea).every(Boolean), r.sea);
  c.check('núi tuyết trơn (ngoài đường), đường vẫn bám', r.snowSurf);
  c.check('núi tuyết lạnh, núi lửa nóng hơn thành phố', r.temp.cold < r.temp.city - 10 && r.temp.hot > r.temp.city, r.temp);
  c.check('cây, tre, đá không mọc trên đường', r.clear);
  c.check('xe AI chạy từ thành phố qua cầu bắc tới ngã tư núi lửa', r.drive.d < 300 && !r.drive.dead, r.drive);
  c.check('tuyết rơi ở núi tuyết, không rơi ở thành phố', r.snowK > 0.8 && r.snowCity < 0.1, { snow: r.snowK, city: r.snowCity });
  c.check('núi lửa bốc khói', r.smoke > 5, r.smoke);
  c.check('có xe và khách du lịch ở miền bắc', r.cars > 2 && r.peds > 2, { cars: r.cars, peds: r.peds });
  c.check('WebGL không lỗi', r.glErr === 0);
  await g.browser.close();
  c.done(g.errors);
})();
