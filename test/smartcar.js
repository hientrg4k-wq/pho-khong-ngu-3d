// NPC drivers (the user asked for the cleverest drivers we can make): a busy city for 90 seconds,
// then a mainland junction with no lights. Counts crashes between NPC cars, cars stuck for good,
// and checks the average speed (nobody gridlocked), the turn signals, giving way to a siren and
// going round a car stopped in the lane.
// Run: npm run build && node test/smartcar.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('smartcar');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false; BIKERS.spawnT = 9999;
    G.clockLock = 12 * 60;
    let crash = 0, hard = 0;
    const keepImpact = onVehicleImpact;
    onVehicleImpact = (A, imp, x, y, B) => { if (A.driver === 'ai' && B && B.driver === 'ai' && A.id < B.id && !A.biker && !B.biker) {   // (Trẻ Trâu ride like that on purpose)
        crash++; if (imp > 150) hard++; } return keepImpact(A, imp, x, y, B); };
    const run = (x, y, secs, extra) => {
      P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y;
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      for (let i = 0; i < extra; i++) spawnTraffic(x, y, 0, 900, true);
      crash = 0; hard = 0; let spd = 0, n = 0, blink = 0; const still = new Map();
      for (let t = 0; t < secs * 60; t++) {
        step(1);
        if (t % 30) continue;
        for (const v of vehicles) {
          if (v.driver !== 'ai' || !v.ai || v.ai.kind !== 'route') continue;
          spd += Math.abs(v.vf); n++; if (v.blink) blink++;
          const s = still.get(v) || 0; still.set(v, v.speed < 4 && dist(v.x, v.y, P.x, P.y) > 45 /* (they wait for the player standing on the crossing) */ && !v.ai.redStop && !v.ai.queued ? s + 0.5 : 0);
        }
      }
      let stuck = 0; for (const [v, s] of still) if (s > 25 && vehicles.includes(v)) stuck++;
      return { crash, hard, avg: Math.round(spd / Math.max(1, n)), stuck, blink, cars: vehicles.filter(v => v.driver === 'ai').length };
    };
    res.city = run(5 * CELL, 5 * CELL, 90, 30);
    const L = LNODES.find(n => n.nb.length >= 3 && !n.nb.some(k => nodes[k].merge)) || LNODES[0];   // a Gia Lâm junction (not one of the branches to the merged land)
    res.land = run(L.x, L.y + 60, 60, 14);
    // a siren coming up behind: the car ahead pulls over to the kerb and slows down
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    const A = nodes[3 * N + 4], B = nodes[A.nb.find(b => nodes[b].y === A.y) ?? A.nb[0]];
    const dx = Math.sign(B.x - A.x), dy = Math.sign(B.y - A.y);
    P.x = A.x - dy * 300; P.y = A.y + dx * 300; cam.x = A.x; cam.y = A.y;
    const v1 = makeVehicle('sedan', A.x + dx * 70 - dy * LANE, A.y + dy * 70 + dx * LANE, Math.atan2(dy, dx), { driver: 'ai', role: 'traffic' });
    aiInitRoute(v1, A.id, B.id, 'traffic'); v1.ai.cruise = 160; v1.vx = dx * 150; v1.vy = dy * 150; v1.vf = 150;
    const cop = makeVehicle('police', A.x - dx * 120 - dy * LANE, A.y - dy * 120 + dx * LANE, Math.atan2(dy, dx), { driver: 'ai', role: 'police' });
    makePoliceAI(cop, A.id, B.id, false); cop.ai.cruise = 330; cop.siren = true; cop.ai.lights = false;
    const keepAI = aiUpdate; aiUpdate = (v, dt) => { keepAI(v, dt); if (v === cop) v.siren = true; };
    let pulled = false, slow = 1e9;
    for (let t = 0; t < 60 * 2.5; t++) { step(1); if (v1.ai.pullT > 0) pulled = true; slow = Math.min(slow, v1.vf); }
    aiUpdate = keepAI;
    const lat = (-(v1.x - A.x) * dy + (v1.y - A.y) * dx);
    res.siren = { pulled, slow: Math.round(slow), lat: Math.round(lat), blink: v1.blink };
    // a car stopped in the lane (not at a light): the one behind goes round it in the other lane
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    const C = nodes[6 * N + 2], D = nodes[C.nb.find(b => nodes[b].x === C.x) ?? C.nb[0]];
    const ux = Math.sign(D.x - C.x), uy = Math.sign(D.y - C.y);
    cam.x = C.x; cam.y = C.y; P.x = C.x + uy * 300; P.y = C.y - ux * 300;
    const park = makeVehicle('sedan', C.x + ux * 200 - uy * LANE, C.y + uy * 200 + ux * LANE, Math.atan2(uy, ux), { driver: 'ai', role: 'traffic' });
    park.driver = null; park.ai = null;
    const v2 = makeVehicle('hatch', C.x + ux * 60 - uy * LANE, C.y + uy * 60 + ux * LANE, Math.atan2(uy, ux), { driver: 'ai', role: 'traffic' });
    aiInitRoute(v2, C.id, D.id, 'traffic'); v2.ai.lights = false;
    const a0 = (park.x - C.x) * ux + (park.y - C.y) * uy;
    let passed = false, hit = false; const hp0 = park.hp;
    for (let t = 0; t < 60 * 14 && !passed; t++) { step(1); if ((v2.x - C.x) * ux + (v2.y - C.y) * uy > a0 + 40) passed = true; }
    hit = park.hp < hp0 - 1;
    res.pass = { passed, hit, mode: v2.ai.passT > 0 };
    // a column of 4 police cars (sirens on) across the city through traffic: no hard crash, all get there
    {
      const gs = []; let cc = 0, ch = 0;
      onVehicleImpact = (A, imp, x, y, B) => { if (B && gs.includes(A) && !(gs.includes(B) && B.id < A.id)) { cc++; if (imp > 150) ch++; } return keepImpact(A, imp, x, y, B); };
      const sx = 2 * CELL, sy = 2 * CELL, tx = 9 * CELL, ty = 8 * CELL;
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      P.x = sx + 30; P.y = sy + 200; cam.x = sx; cam.y = sy;
      for (let i = 0; i < 30; i++) spawnTraffic((sx + tx) / 2, (sy + ty) / 2, 0, 1600, true);
      for (let i = 0; i < 4; i++) { const v = makeVehicle('police', sx, sy - i * 60, Math.PI / 2, { driver: 'ai', role: 'police' }); v.ai = { kind: 'goto', T: { x: tx, y: ty, near: 60 }, waitT: i * 0.6, los: false, losT: 0, pathT: 0, cpts: null, aggr: 0.9, k: 0, revT: 0, stuckT: 0 }; v.keep = true; v.siren = true; gs.push(v); }
      let t = 0, arr = 0;
      for (; t < 60 * 80 && arr < 4; t++) { step(1); const c0 = gs[0]; cam.x = c0.x; cam.y = c0.y; P.x = c0.x + 40; P.y = c0.y + 40; arr = gs.filter(v => v.ai && dist(v.x, v.y, tx, ty) < 220).length; }
      res.convoy = { crash: cc, hard: ch, arr, t: Math.round(t / 60) };
    }
    onVehicleImpact = keepImpact;
    render(); res.glErr = gl.getError();
    return res;
  });
  console.log(JSON.stringify(r));
  c.check('thành phố 90 giây: xe NPC gần như không đâm nhau', r.city.crash <= 2 && r.city.hard === 0, r.city);
  c.check('thành phố: không xe nào kẹt mãi, xe vẫn chạy đều', r.city.stuck === 0 && r.city.avg > 75 /* 82 to 99, by how many cars the dice give */, r.city);
  c.check('xe bật xi nhan khi sắp rẽ', r.city.blink > 0, r.city.blink);
  c.check('ngã tư không đèn ở Gia Lâm: nhường nhau, không đâm', r.land.crash <= 1 && r.land.hard === 0 && r.land.stuck === 0, r.land);
  c.check('xe cảnh sát hú còi phía sau: xe phía trước tấp vào lề, chạy chậm lại', r.siren.pulled && r.siren.slow < 100, r.siren);
  c.check('xe đỗ giữa làn: xe sau vượt qua bằng làn bên kia, không đâm', r.pass.passed && !r.pass.hit, r.pass);
  c.check('đoàn 4 xe công an xuyên thành phố: không đâm mạnh, tới nơi đủ cả', r.convoy.hard === 0 && r.convoy.crash <= 2 && r.convoy.arr === 4, r.convoy);
  c.check('WebGL không lỗi', r.glErr === 0, r.glErr);
  await g.browser.close();
  c.done(g.errors);
})();
