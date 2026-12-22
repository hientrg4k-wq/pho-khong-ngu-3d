// Traffic AI and people on foot: a car slows down and stops for someone crossing in front of it
// (seen before they reach its lane), never runs them over, and drives on once they have crossed.
// A person standing in the lane holds the car up (it honks, it does not push through).
// Run: npm run build && node test/yield.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('yield');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0;
    // a long straight city road
    const e = edges.filter(q => !q.land && !q.bridge && !nodes[q.a].lit).sort((a, b) => dist(nodes[b.a].x, nodes[b.a].y, nodes[b.b].x, nodes[b.b].y) - dist(nodes[a.a].x, nodes[a.a].y, nodes[a.b].x, nodes[a.b].y))[0];
    const A = nodes[e.a], B = nodes[e.b], dx = Math.sign(B.x - A.x), dy = Math.sign(B.y - A.y), ang = Math.atan2(dy, dx);
    const run = (stand) => {
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      peds.length = 0;
      P.x = A.x - dy * 500; P.y = A.y + dx * 500; cam.x = P.x; cam.y = P.y;
      const v = makeVehicle('sedan', A.x + dx * 80 - dy * CITY_CAR, A.y + dy * 80 + dx * CITY_CAR, ang, { driver: 'ai', role: 'traffic' });
      aiInitRoute(v, e.a, e.b, 'traffic');
      const sp = v.ai.cruise; v.vx = dx * sp; v.vy = dy * sp; v.vf = sp; v.speed = sp;
      // someone 300 ahead: crossing the road from the middle towards the car's side, or standing in its lane
      const mx = A.x + dx * 400, my = A.y + dy * 400;
      let p;
      if (stand) { p = spawnPedFree(mx - dy * CITY_CAR, my + dx * CITY_CAR); p.state = 'cross'; p.cross = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, u: 0, reg: landRegions[0] }; p.spd = 0; }
      else { p = spawnPedFree(mx, my); p.state = 'cross'; p.cross = { x0: mx + dy * CROSS * 0.5, y0: my - dx * CROSS * 0.5, x1: mx - dy * CROSS * 0.5, y1: my + dx * CROSS * 0.5, u: 0.45, reg: landRegions[0] }; p.spd = 34; }
      p.panicT = 0; p.pers = 'calm';
      const hold = p.cross;
      const res = { minGap: 1e9, minSpeed: 1e9, hit: false, resumed: false, crossed: false, honked: false };
      const h0 = v.honkT || 0;
      for (let i = 0; i < 60 * 9; i++) {
        for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== v && distToSeg(vehicles[k].x, vehicles[k].y, A.x, A.y, B.x, B.y) < 120) removeVehicle(k);
        if (stand) { if (p.state === 'down' || p.downT > 0) res.hit = true; p.state = 'cross'; p.cross = hold; hold.u = 0; p.panicT = 0; p.x = hold.x0; p.y = hold.y0; p.act = null; }
        update(1 / 60, 1 / 60);
        const gap = (p.x - v.x) * dx + (p.y - v.y) * dy - v.d.L / 2, lat = Math.abs(-(p.x - v.x) * dy + (p.y - v.y) * dx);
        if (lat < v.d.W / 2 + 6 && gap > -v.d.L) res.minGap = Math.min(res.minGap, gap);
        res.minSpeed = Math.min(res.minSpeed, v.speed);
        if (p.state === 'down' || p.downT > 0) res.hit = true;
        if (v.honkT > 0 && v.honkT !== h0) res.honked = true;
        if (p.state === 'walk') res.crossed = true;
        res.cruise = Math.round(v.ai.cruise);
        if (res.crossed && v.speed > 120) res.resumed = true;
      }
      res.minGap = Math.round(res.minGap); res.minSpeed = Math.round(res.minSpeed);
      return res;
    };
    return { cross: run(false), stand: run(true) };
  });
  c.check('xe thấy người sang đường từ trước, phanh chậm lại, không tông', !r.cross.hit && r.cross.minSpeed < r.cross.cruise * 0.45 && r.cross.minGap > 2, r.cross);
  c.check('người sang xong thì xe chạy tiếp', r.cross.crossed && r.cross.resumed, r.cross);
  c.check('người đứng giữa làn: xe đứng chờ, bấm còi, không húc qua', !r.stand.hit && r.stand.minGap > 2 && r.stand.minSpeed < 5 && r.stand.honked, r.stand);
  c.done(g.errors);
  await g.browser.close();
})();
