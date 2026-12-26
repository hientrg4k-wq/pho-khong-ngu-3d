// Tầng đường (1i-elev.js): the bay bridge climbs and falls, cars and people stand on it, rails hold them,
// a thing under a raised road stays on the ground and is pushed out from under a ramp
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame();
  const c = checker('elev');
  const r = await page.evaluate(() => {
    const out = {};
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    out.paths = ELEV.length; out.top = Math.round(bayH(BAY.mid)); out.foot = Math.round(bayH(BAY.x0 - 50));
    // drive across from the west shore
    const y = RING_BR.y;
    for (const v of vehicles.slice()) if (Math.abs(v.y - y) < 400) vehicles.splice(vehicles.indexOf(v), 1);
    P.x = -4000; P.y = y + 15;
    const v = makeVehicle('sedan', -4000, y + 15, 0, { role: 'player' }); enterCar(v);
    IN.keys.clear(); IN.codes.clear(); IN.keys.add('w');
    let maxZ = 0, onDeck = 0, minDeck = 1e9;
    for (let i = 0; i < 60 * 40 && v.x < 150; i++) {
      step(1);
      maxZ = Math.max(maxZ, v.ez || 0);
      if (v.x > BAY.x0 + 900 && v.x < BAY.x1 - 1100) { onDeck++; minDeck = Math.min(minDeck, v.ez || 0); }
      if (i % 30 === 0) { const want = Math.atan2(y + 15 - v.y, 200); v.a += (want - v.a) * 0.2; }
    }
    out.maxZ = Math.round(maxZ); out.onDeck = onDeck; out.minDeck = Math.round(minDeck); out.endX = Math.round(v.x); out.endZ = Math.round(v.ez || 0);
    out.camY = Math.round(CAM.tgt[1]);
    // cars come onto the bridge by themselves; how many are up there at one moment is chance, so more of them are sent around its middle
    for (let i = 0; i < 80; i++) spawnTraffic(BAY.mid, y, 0, 1300, true); for (const o of vehicles) if (o !== v && o.ai) o.keep = true; step(90); for (const o of vehicles) if (o !== v) o.keep = false;
    out.aiUp = vehicles.filter(o => o !== v && o.driver === 'ai' && (o.ez || 0) > 20).length;
    out.aiSea = vehicles.filter(o => o !== v && onBay(o.x, o.y) && islandD(o.x, o.y) > 30 && (o.ez || 0) < Math.min(20, bayH(o.x) - 4)).length;
    IN.keys.clear();
    // rails: a car on the deck pushed sideways stays on the deck
    v.x = BAY.mid; v.y = y; v.vx = 0; v.vy = 600; v.a = Math.PI / 2; v.ez = bayH(v.x); v._ef = ELEV_F; v._ex = v.x; v._ey = v.y;
    step(60);
    out.railY = Math.round(v.y - y); out.railZ = Math.round(v.ez);
    // a man on foot out of the car is on the deck too
    exitCar(true); step(20);
    out.footZ = Math.round(P.ez || 0); out.pDeck = Math.round(bayH(P.x));
    // under the ramp on the shore: a walker at ground level is pushed out to the side
    const x = BAY.x0 + 500, h = bayH(x);
    P.car = null; P.x = x; P.y = y; P.ez = 0; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; P.vx = 0; P.vy = 0;
    step(10);
    out.rampH = Math.round(h); out.pushed = Math.round(Math.abs(P.y - y)); out.groundZ = Math.round(P.ez || 0);
    // overpass in the city: the cross street goes over the avenue, the avenue goes under
    out.fly = FLY.length;
    const F = FLY[0];
    out.link = F.n.nb.includes(F.s.id) && F.s.nb.includes(F.n.id) && !F.j.nb.includes(F.n.id);
    out.sig = signals.filter(s => s.node === F.j).length;
    for (const o of vehicles.slice()) if (o !== v && Math.hypot(o.x - F.x, o.y - AVE_Y) < 700) vehicles.splice(vehicles.indexOf(o), 1);
    const u = makeVehicle('sedan', F.x + 10, F.y0 + 10, Math.PI / 2, { role: 'player' }); enterCar(u);
    u.ez = 0; u._ef = ELEV_F; u._ex = u.x; u._ey = u.y;
    IN.keys.add('w');
    let flyZ = 0, midZ = -1;
    for (let i = 0; i < 60 * 15 && u.y < F.y1 - 30; i++) {
      step(1); flyZ = Math.max(flyZ, u.ez || 0);
      if (Math.abs(u.y - AVE_Y) < 30) midZ = u.ez || 0;
      if (i % 20 === 0) { u.a += (Math.PI / 2 - u.a) * 0.5; u.x += (F.x + 10 - u.x) * 0.3; }
    }
    out.flyZ = Math.round(flyZ); out.midZ = Math.round(midZ); out.flyEnd = Math.round(u.ez || 0); out.flyY = Math.round(u.y - F.y1);
    IN.keys.clear();
    const w2 = makeVehicle('sedan', F.x - 300, AVE_Y + 12, 0, { role: 'player' }); enterCar(w2);
    w2.ez = 0; w2._ef = ELEV_F; w2._ex = w2.x; w2._ey = w2.y;
    IN.keys.add('w'); let underZ = 0;
    for (let i = 0; i < 60 * 8 && w2.x < F.x + 250; i++) { step(1); underZ = Math.max(underZ, w2.ez || 0); if (i % 20 === 0) w2.a *= 0.5; }
    out.underZ = Math.round(underZ); out.underX = Math.round(w2.x - F.x);
    IN.keys.clear();
    // the mountain road: a car follows it from the ring road to the lookout
    out.deoTop = Math.round(DEO.top); out.deoLen = Math.round(DEO.len + DEO.len2); out.deoPlazaG = Math.round(wildAt(DEO.plaza.x, DEO.plaza.y) - DEO.top);
    out.deoGround = Math.max(...[60, 120, 180, 240].map(i => Math.abs(wildAt(DEO.pts[i][0], DEO.pts[i][1]) - DEO.pts[i][2] + 1.5)));
    out.deoSurf = surfaceAt(DEO.pts[150][0], DEO.pts[150][1]).k;
    {
      const Q = DEO.pts;
      for (const o of vehicles.slice()) if (Math.hypot(o.x - Q[0][0], o.y - Q[0][1]) < 900) vehicles.splice(vehicles.indexOf(o), 1);
      const d = makeVehicle('sedan', Q[0][0], Q[0][1] + 20, -Math.PI / 2, { role: 'player' }); enterCar(d);
      d.ez = 0; d._ef = ELEV_F; d._ex = d.x; d._ey = d.y;
      let k = 0, maxZ = 0, drop = 0, t = 0, off = 0; const noCars = spawnTraffic; spawnTraffic = () => {};   // the road and the wheel are tested here, not a crash with an oncoming car (it threw the car off its line now and then)
      for (; t < 60 * 170 && k < Q.length - 3; t++) {
        while (k < Q.length - 1 && Math.hypot(Q[k + 1][0] - d.x, Q[k + 1][1] - d.y) < Math.hypot(Q[k][0] - d.x, Q[k][1] - d.y) + 2) k++;
        const T = Q[Math.min(Q.length - 1, k + 3)], want = Math.atan2(T[1] - d.y, T[0] - d.x);
        d.a += Math.atan2(Math.sin(want - d.a), Math.cos(want - d.a)) * 0.2;
        IN.keys.clear(); if (Math.hypot(d.vx, d.vy) < 150) IN.keys.add('w');
        step(1);
        maxZ = Math.max(maxZ, d.ez || 0); drop = Math.max(drop, maxZ - (d.ez || 0));
        off = Math.max(off, Math.hypot(Q[k][0] - d.x, Q[k][1] - d.y));
      }
      IN.keys.clear(); spawnTraffic = noCars;
      out.deoK = k; out.deoN = Q.length; out.deoZ = Math.round(d.ez || 0); out.deoDrop = Math.round(drop); out.deoT = Math.round(t / 60); out.deoOff = Math.round(off);
      // rails on a leg: pushed hard sideways, the car stays on the road at its level
      const L = Q[70], A = Q[69], B = Q[71], ll = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / ll, ny = (B[0] - A[0]) / ll;
      d.x = L[0]; d.y = L[1]; d.ez = L[2]; d._ef = ELEV_F; d._ex = d.x; d._ey = d.y; d.vx = nx * 700; d.vy = ny * 700; d.a = Math.atan2(ny, nx);
      step(60); out.deoRail = Math.round(Math.abs((d.x - L[0]) * nx + (d.y - L[1]) * ny)); out.deoRailZ = Math.round(d.ez - L[2]);
    }
    // NPC cars on the mountain road: the graph reaches the lookout, a traffic car goes up and back down, a
    // gang driver heading for the lookout gets there, cars appear on it when the camera is up there
    {
      const Ns = DEO.nodes, top = DEO.topNode;
      const path = astar(nearestNodeClear(Ns[0].x, Ns[0].y + 60), top.id); out.dgN = Ns.length; out.dgPath = !!path && path[path.length - 1] === top.id;
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      let hard = 0; const keep = onVehicleImpact; onVehicleImpact = (A, i, x, y, B) => { if (A.deoT && i > 150) hard++; return keep(A, i, x, y, B); };
      const A = Ns[1], B = Ns[2]; unitDir(A, B, _ud);
      const v = makeVehicle('sedan', A.x - _ud.y * 18, A.y + _ud.x * 18, Math.atan2(_ud.y, _ud.x), { driver: 'ai', role: 'traffic' }); aiInitRoute(v, A.id, B.id, 'traffic'); v.keep = true; v.deoT = 1;
      const m = makeVehicle('sport', Ns[0].x + 40, Ns[0].y + 30, -1.57, { driver: 'ai', role: 'traffic' }); m.mateCar = true; m.keep = true; m.deoT = 1;
      m.ai = { kind: 'goto', T: { x: top.x, y: top.y, near: 60 }, waitT: 0, los: false, losT: 0, pathT: 0, cpts: null, aggr: 0.9, k: 0, revT: 0, stuckT: 0 };
      let vz = 0, mArr = -1; const others = spawnTraffic; spawnTraffic = () => {};   // these two alone: a jam behind a crash is for test/jam.js
      for (let t = 0; t < 60 * 290 && !(vz > 600 && mArr >= 0 && (v.ez || 0) < 80); t++) {
        step(1); P.x = v.x; P.y = v.y + 300; P.ez = 0; vz = Math.max(vz, v.ez || 0);
        if (mArr < 0 && dist(m.x, m.y, top.x, top.y) < 120) mArr = Math.round(t / 60);
      }
      onVehicleImpact = keep; spawnTraffic = others;
      out.dgV = Math.round(vz); out.dgBack = Math.round(v.ez || 0); out.dgM = mArr; out.dgHard = hard;
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      const mid = Ns[Math.floor(Ns.length / 2)]; P.x = mid.x; P.y = mid.y;
      for (let i = 0; i < 160; i++) spawnTraffic(mid.x, mid.y, 0, 1200, true);
      step(60); out.dgSpawn = vehicles.filter(o => (o.ez || 0) > 50).length;
    }
    // both feet: a car coming down turns onto the ring road and is gone from the foot in no time
    {
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k); const keep = spawnTraffic; spawnTraffic = () => {}; out.feet = [];
      for (const N of [DEO.nodes, DEO.nodes2.slice().reverse()]) for (const type of ['sedan', 'bus']) {
        const A = N[5], B = N[4]; unitDir(A, B, _ud); const v = makeVehicle(type, A.x - _ud.y * 15, A.y + _ud.x * 15, Math.atan2(_ud.y, _ud.x), { driver: 'ai', role: 'traffic' }); aiInitRoute(v, A.id, B.id, 'traffic'); v.keep = true;
        let t = 0; for (; t < 60 * 30 && dist(v.x, v.y, N[0].x, N[0].y) > 60; t++) { P.x = N[0].x + 200; P.y = N[0].y + 500; P.ez = 0; step(1); }
        let q = 0; for (; q < 60 * 30 && dist(v.x, v.y, N[0].x, N[0].y) < 260; q++) { P.x = N[0].x + 200; P.y = N[0].y + 500; step(1); }
        out.feet.push([Math.round(t / 60), Math.round(q / 60), Math.round(v.ez || 0)]); removeVehicle(vehicles.indexOf(v));
      }
      spawnTraffic = keep;
    }
    // nothing stands over the roads: the drawn ground (the mesh's own two triangles per 40-unit cell) against the road
    {
      const top = (G, ox, oy, seed, x, y) => { const fx = (x - ox) / G.s, fy = (y - oy) / G.s, i = Math.floor(fx), j = Math.floor(fy); triCorners(hash3(i, j, seed) & 1, fx - i, fy - j, G.nx); let h = 0; for (let a = 0; a < 3; a++) h += _tw[a] * G.h[i + j * G.nx + _tc[a]]; return h; };
      let over = 0, n = 0, coarse = 0;
      for (const Q of [DEO.pts, DEO.down]) for (let i = 1; i < Q.length; i++) { const A = Q[i - 1], B = Q[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; for (const u of [-40, -20, 0, 20, 40]) { const x = B[0] - (B[1] - A[1]) / l * u, y = B[1] + (B[0] - A[0]) / l * u; n++; if (top(WG, WG.ox, WG.oy, 17, x, y) > B[2]) over++; if (!WG.fine[Math.floor((x - WG.ox) / 80) * 2 + Math.floor((y - WG.oy) / 80) * 2 * WG.nx]) coarse++; } }
      for (let i = 1; i < RPTS.length; i++) { const A = RPTS[i - 1], B = RPTS[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; for (const u of [-80, -40, 0, 40, 80]) { const x = B[0] - (B[1] - A[1]) / l * u, y = B[1] + (B[0] - A[0]) / l * u; n++; if (top(WG, WG.ox, WG.oy, 17, x, y) > 0.2) over++; } }
      for (const [ax, ay] of RIDGE_ROUTE) for (const u of [-20, 0, 20]) { n++; if (top(LG, LAND.x0, LAND.y0, 5, ax + u, ay) > 0.2) over++; }
      out.over = [over, n, coarse];
      // the kinds of bend: gentle and tight, both ways, and the road over itself
      const rad = cp => { const s = new Set(); for (let i = 2; i + 2 < cp.length; i++) { const a = Math.atan2(cp[i][1] - cp[i - 2][1], cp[i][0] - cp[i - 2][0]), b = Math.atan2(cp[i + 2][1] - cp[i][1], cp[i + 2][0] - cp[i][0]), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(d) > 0.04) s.add(Math.round(40 / d / 60)); } return s; };
      out.bends = new Set([...rad(DEO.pts), ...rad(DEO.down)]).size;
      const c = (DEO.br[0][0] + DEO.br[0][1]) / 2, C = DEO.pts[c]; out.cross = Math.max(...DEO.pts.filter((p, i) => Math.abs(i - c) > 15 && Math.hypot(p[0] - C[0], p[1] - C[1]) < 14).map(p => C[2] - p[2]));
      let gr = 0; for (const Q of [DEO.pts, DEO.down]) for (let i = 1; i < Q.length; i++) gr = Math.max(gr, Math.abs(Q[i][2] - Q[i - 1][2]) / Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); out.grade = +gr.toFixed(3);
      // a car up here is in the picture (it was left out: only the ground level was looked at)
      if (P.car) exitCar(true); const q = DEO.pts[340], v = makeVehicle('sedan', q[0], q[1], Math.atan2(DEO.pts[342][1] - q[1], DEO.pts[342][0] - q[0]), { role: 'player' }); v.ez = q[2]; v._ef = ELEV_F; v._ex = v.x; v._ey = v.y; P.x = v.x; P.y = v.y; enterCar(v); CAM.yaw = v.a; step(60); render(); out.seen = inView(v.x, v.y, 30);
    }
    out.draw = (() => { try { render(); return 'ok'; } catch (e) { return String(e); } })();
    return out;
  });
  c.check('có đường trên cao', r.paths >= 1, r);
  c.check('cầu cao ở giữa, chân dốc ở mặt đất', r.top > 70 && r.foot === 0);
  c.check('xe leo lên cầu', r.maxZ > 70);
  c.check('xe ở trên mặt cầu suốt đoạn giữa', r.onDeck > 100 && r.minDeck > 50);
  c.check('xe xuống hết dốc ở bờ bên kia', r.endX >= 100 && r.endZ < 3);
  c.check('xe NPC cũng chạy trên cầu, không xe nào ở mặt biển', r.aiUp > 0 && r.aiSea === 0);
  c.check('lan can giữ xe trên cầu', r.railY < 60 && r.railZ > 60);
  c.check('xuống xe vẫn đứng trên cầu', Math.abs(r.footZ - r.pDeck) < 3 && r.footZ > 50);
  c.check('người dưới chân dốc bị đẩy ra, vẫn ở mặt đất', r.pushed > 40 && r.groundZ === 0);
  c.check('có 2 cầu vượt trong thành phố', r.fly === 2);
  c.check('đường ngang nối thẳng qua cầu, không còn đèn ở ngã tư dưới', r.link && r.sig === 0);
  c.check('xe chạy lên cầu vượt rồi xuống', r.flyZ >= 34 && r.midZ >= 34 && r.flyEnd < 3 && r.flyY > -60);
  c.check('xe đại lộ chui dưới cầu, vẫn ở mặt đất', r.underZ === 0 && r.underX > 150);
  c.check('đường đèo lên cao, đài ngắm cảnh nằm trên mặt núi', r.deoTop > 600 && r.deoLen > 18000 && Math.abs(r.deoPlazaG) < 25 && r.deoGround < 6, { top: r.deoTop, g: r.deoPlazaG, gr: r.deoGround });
  c.check('đường đèo là mặt đường nhựa', r.deoSurf === 'road');
  c.check('xe chạy hết đường đèo lên đỉnh, không rơi', r.deoK >= r.deoN - 4 && r.deoZ > 500 && r.deoDrop < 15 && r.deoOff < 40, { k: r.deoK, n: r.deoN, z: r.deoZ, drop: r.deoDrop, t: r.deoT, off: r.deoOff });
  c.check('lan can đường đèo giữ xe', r.deoRail < 40 && Math.abs(r.deoRailZ) < 4, { y: r.deoRail, z: r.deoRailZ });
  c.check('đường đèo có trong mạng đường, GPS dẫn tới đài ngắm cảnh', r.dgN > 20 && r.dgPath, { n: r.dgN });
  c.check('xe NPC chạy qua đỉnh đèo rồi xuống chân bên kia, đàn em lái tới đài ngắm cảnh, không đâm mạnh', r.dgV > 600 && r.dgBack < 100 && r.dgM >= 0 && r.dgHard <= 2, { up: r.dgV, back: r.dgBack, mate: r.dgM, hard: r.dgHard });
  c.check('camera trên đèo: xe NPC xuất hiện trên đường đèo', r.dgSpawn > 3, r.dgSpawn);
  c.check('không chỗ nào núi đè lên đường (đèo, vành đai, đường lên đài phía tây)', r.over[0] === 0 && r.over[1] > 5000 && r.over[2] === 0, r.over);
  c.check('đèo nhiều kiểu cua, có vòng xoắn bắc cầu qua chính nó, dốc không quá gắt', r.bends >= 8 && r.cross > 50 && r.grade < 0.13, { bends: r.bends, cross: r.cross, grade: r.grade });
  c.check('xuống tới chân đèo thì rẽ ra đường vành đai được ngay, không kẹt lan can', r.feet.every(f => f[0] < 25 && f[1] < 12 && f[2] < 2), r.feet);
  c.check('xe trên đèo hiện trong khung hình', r.seen);
  c.check('vẽ được', r.draw === 'ok');
  c.done(errors);
  await browser.close();
})();
