// The real towns from OpenStreetMap (Trâu Quỳ, Bát Tràng): data loaded, streets clear of houses,
// houses block cars and walkers (turned boxes), GPS finds a way in from the city, NPC cars drive
// the diagonal town streets without getting stuck or crashing into houses, and the views draw.
// Run: npm run build && node test/towns.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('towns');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false;
    G.clockLock = 12 * 60;
    res.towns = TOWNS.map(T => ({ key: T.key, bld: TBLD.filter(b => b.town === T).length, roads: TROADS.filter(r => r.town === T).length, nodes: (T.nodeIds || []).length }));
    // the main streets are clear of houses
    let onRoad = 0;
    for (const s of TSEGS) {
      if (!s.r.traffic) continue;
      const L = Math.hypot(s.bx - s.ax, s.by - s.ay);
      for (let d = 0; d <= L; d += 10) { const x = s.ax + (s.bx - s.ax) * d / (L || 1), y = s.ay + (s.by - s.ay) * d / (L || 1); if (solidAt(x, y)) onRoad++; }
    }
    res.onRoad = onRoad;
    // every house is solid at its middle, and the town ground is flat
    res.solid = TBLD.every(b => solidAt(b.x, b.y));
    res.flat = TBLD.every(b => Math.abs(terrainAt(b.x, b.y)) < 0.5);
    // the GPS: from the city to a junction in each town
    const from = nearestNode(2 * CELL, 2 * CELL);
    res.gps = TOWNS.map(T => { const p = astar(from, T.nodeIds[Math.floor(T.nodeIds.length / 2)]); return p ? p.length : 0; });
    // a big turned house: walk into it and drive into it, both stop outside
    const B = TBLD.filter(b => b.hx > 8 && b.hy > 8 && Math.abs(Math.sin(2 * b.a)) > 0.5)[0] || TBLD.find(b => b.hx > 8 && b.hy > 8);
    res.bigA = B && Math.round(B.a * 100) / 100;
    if (P.car) exitCar(true);
    const ax = B.x - B.c * (B.hx + 60), ay = B.y - B.s * (B.hx + 60);
    P.x = ax; P.y = ay; P.vx = P.vy = 0; P.a = B.a; CAM.yaw = B.a; cam.x = P.x; cam.y = P.y;
    IN.keys.add('w'); step(60 * 4); IN.keys.clear();
    res.walkIn = solidAt(P.x, P.y); res.walkGot = Math.round(Math.hypot(P.x - ax, P.y - ay));
    const car = makeVehicle('sedan', ax, ay, B.a, { sleep: true, role: 'parked' }); enterCar(car);
    IN.keys.add('w'); step(60 * 4); IN.keys.clear();
    res.carIn = solidAt(car.x, car.y); res.carD = Math.round(Math.hypot(car.x - B.x, car.y - B.y));
    exitCar(true); removeVehicle(vehicles.indexOf(car));
    // NPC cars on the town streets for 60 seconds
    const tq = TOWNS[0];
    P.x = tq.cx; P.y = tq.cy; cam.x = P.x; cam.y = P.y;
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    const cars = [];
    for (const T of TOWNS) {
      const es = edges.filter(e => e.town === T && dist(nodes[e.a].x, nodes[e.a].y, nodes[e.b].x, nodes[e.b].y) > 120);
      for (let i = 0; i < 5 && i < es.length; i++) {
        const e = es[Math.floor(i * es.length / 5)], A = nodes[e.a], Bn = nodes[e.b], L = dist(A.x, A.y, Bn.x, Bn.y), ux = (Bn.x - A.x) / L, uy = (Bn.y - A.y) / L, off = Math.min(LANE, e.w - 12);
        const v = makeVehicle(i % 2 ? 'hatch' : 'sedan', A.x + ux * L * 0.4 - uy * off, A.y + uy * L * 0.4 + ux * off, Math.atan2(uy, ux), { driver: 'ai', role: 'traffic' });
        aiInitRoute(v, A.id, Bn.id, 'traffic'); v.keep = true; v.sx = v.x; v.sy = v.y; v.odoT = 0; cars.push(v);
      }
    }
    let hitHouse = 0; const keep = onVehicleImpact;
    onVehicleImpact = (A, imp, x, y, Bv) => { if (A.driver === 'ai' && !Bv && imp > 60) { hitHouse++; if ((window._hl = window._hl || []).length < 14) { let bo = null, bd = 1e9; for (const b of TBLD) { const dx = x - b.x, dy = y - b.y, u = Math.abs(dx * b.c + dy * b.s) - b.hx, w = Math.abs(-dx * b.s + dy * b.c) - b.hy, d = Math.max(u, w); if (d < bd) { bd = d; bo = b; } } let cd = 1e9, ck = ''; for (const o of circs) { const d = dist(x, y, o.x, o.y) - o.r; if (d < cd) { cd = d; ck = o.kind; } } const nn = nodes[nearestNode(A.x, A.y)]; _hl.push([A.id, Math.round(x), Math.round(y), Math.round(imp), 'B' + Math.round(bd), ck + Math.round(cd), 'rd' + Math.round(roadDist(A.x, A.y)), 'n' + Math.round(dist(A.x, A.y, nn.x, nn.y)) + '/' + nn.nb.length, A.ai.kind, Math.round(A.vf), A.ai.revT > 0 ? 'R' : '', A.ai.passT > 0 ? 'P' : '', (A.ai.route && A.ai.route.length > 1 ? Math.round(wrapAng(A.a - Math.atan2(nodes[A.ai.route[1]].y - nodes[A.ai.route[0]].y, nodes[A.ai.route[1]].x - nodes[A.ai.route[0]].x)) * 100) / 100 : '-'), A.ai.ignoreT > 0 ? 'I' : '']); } } return keep(A, imp, x, y, Bv); };
    const moved = new Map(cars.map(v => [v, 0])), last = new Map(cars.map(v => [v, [v.x, v.y]]));
    for (let t = 0; t < 60 * 60; t++) {
      // the camera follows the town so the cars are not put to sleep or removed
      if (t % 600 === 0) { const T = TOWNS[(t / 600) % 2 | 0]; P.x = T.cx; P.y = T.cy; cam.x = P.x; cam.y = P.y; }
      step(1);
      if (t % 30) continue;
      for (const v of cars) { const l = last.get(v); moved.set(v, moved.get(v) + Math.hypot(v.x - l[0], v.y - l[1])); last.set(v, [v.x, v.y]); }
    }
    onVehicleImpact = keep;
    const alive = cars.filter(v => vehicles.includes(v));
    res.cars = cars.length; res.alive = alive.length;
    res.slow = alive.filter(v => moved.get(v) < 600).map(v => [Math.round(v.x), Math.round(v.y), Math.round(moved.get(v))]);
    res.inside = alive.filter(v => solidAt(v.x, v.y)).length;
    res.hitHouse = hitHouse; res.hl = window._hl;
    // draw both towns at day and night
    for (const T of TOWNS) for (const hr of [11, 21]) { G.clockLock = hr * 60; P.x = T.cx; P.y = T.cy + 30; cam.x = P.x; cam.y = P.y; step(20); render(); }
    res.glErr = gl.getError();
    return res;
  });
  c.check('có 2 thị trấn thật: Trâu Quỳ và Bát Tràng (nhà, đường, ngã rẽ)', r.towns.length === 2 && r.towns.every(t => t.bld > 500 && t.roads > 50 && t.nodes > 15), r.towns);
  c.check('đường chính không có nhà đè lên', r.onRoad === 0, { n: r.onRoad });
  c.check('nhà là vật cản, nền thị trấn phẳng', r.solid && r.flat);
  c.check('GPS tìm được đường từ thành phố vào cả hai thị trấn', r.gps.every(n => n > 2), r.gps);
  c.check('đi bộ vào nhà xoay xiên thì bị chặn ngoài', !r.walkIn && r.walkGot > 10, { a: r.bigA, got: r.walkGot });
  c.check('lái xe vào nhà thì dừng ngoài', !r.carIn, { d: r.carD });
  c.check('xe NPC chạy được trên phố thị trấn (không kẹt)', r.slow.length <= 1, { cars: r.cars, alive: r.alive, slow: r.slow });
  c.check('xe NPC không lao vào nhà/cây (chỉ thỉnh thoảng cạ nhẹ ở khúc cua)', r.inside === 0 && r.hitHouse <= 20, { inside: r.inside, hits: r.hitHouse, hl: r.hl });
  c.check('WebGL không lỗi', r.glErr === 0);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
