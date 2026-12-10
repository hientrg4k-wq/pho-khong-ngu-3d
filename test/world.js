// Kiểm tra thế giới: xe AI và dân làng ở đất liền, GPS ra đất liền.
const { openGame, checker } = require('./lib.js');

(async () => {
  const { browser, page, errors } = await openGame();
  const t = checker('world');
  const r = await page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const out = {};
    const p = astar(nearestNodeClear(START.x, START.y), nearestNodeClear(-2100, 2400));
    out.gps = !!p && nodes[p[p.length - 1]].land && p.some(k => !nodes[k].land);
    P.x = -2040; P.y = 2400; cam.x = P.x; cam.y = P.y;
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0;
    const seen = new Map(); let maxN = 0, maxP = 0;
    for (let s = 0; s < 40; s++) {
      step(60);
      const ai = vehicles.filter(v => v.driver === 'ai' && v.x < LAND.x1);
      maxN = Math.max(maxN, ai.length); maxP = Math.max(maxP, peds.filter(q => q.x < LAND.x1).length);
      for (const v of ai) {
        const o = seen.get(v.id) || { x: v.x, y: v.y, still: 0, worst: 0 };
        const moved = Math.hypot(v.x - o.x, v.y - o.y);
        o.still = moved < 5 ? o.still + 1 : 0; o.worst = Math.max(o.worst, o.still); o.x = v.x; o.y = v.y; seen.set(v.id, o);
      }
    }
    out.cars = { maxN, stuck: [...seen.values()].filter(o => o.worst >= 10).length };
    out.peds = { maxP, inWalls: peds.filter(q => solidAt(q.x, q.y)).length };
    return out;
  });
  t.check('GPS tìm được đường từ thành phố ra làng', r.gps);
  t.check('đất liền có xe AI chạy', r.cars.maxN >= 4, r.cars);
  t.check('xe AI ở đất liền không bị kẹt', r.cars.stuck === 0, r.cars);
  t.check('làng có người đi lại', r.peds.maxP >= 4, r.peds);
  t.check('dân làng không lọt vào tường', r.peds.inWalls === 0, r.peds);
  t.done(errors);
  await browser.close();
})();
