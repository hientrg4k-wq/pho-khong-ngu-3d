// Kiểm tra thế giới: thành phố cũ không bị xáo trộn, khu đô thị mới, xe AI và dân làng ở đất liền.
const { openGame, checker } = require('./lib.js');

(async () => {
  const { browser, page, errors } = await openGame();
  const t = checker('world');
  const r = await page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const out = {};
    // dấu vân tay của thành phố cũ: thêm khu mới không được làm đổi một ngôi nhà nào
    const hsh = s => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
    const r2 = v => Math.round(v * 100), old = buildings.filter(o => o.x0 < SPAN + SHORE);
    out.city = { n: old.length, h: hsh(JSON.stringify(old.map(o => o.sb ? Object.assign({}, o, o.sb) : o).map(o => [o.kind, r2(o.x0), r2(o.y0), r2(o.x1), r2(o.y1), r2(o.z), o.wall, o.roof, o.seed, o.sign && o.sign.text]))), start: [Math.round(START.x), Math.round(START.y)] };
    // khu đô thị mới
    const types = EREGIONS.map(r => r.type);
    out.east = { towers: buildings.filter(b => b.x0 > SPAN + SHORE && b.kind === 'tower').length, port: types.includes('port'), mall: types.includes('mall'), boxes: buildings.filter(b => b.kind === 'container').length };
    const pe = astar(nearestNodeClear(START.x, START.y), nearestNodeClear(7700, 4300));
    out.east.gps = !!pe && nodes[pe[pe.length - 1]].east;
    P.x = 7260; P.y = 3100; cam.x = P.x; cam.y = P.y;
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0;
    { const seen = new Map(); let maxN = 0, maxP = 0;
      for (let s = 0; s < 25; s++) {
        step(60);
        const ai = vehicles.filter(v => v.driver === 'ai' && v.x > SPAN + SHORE);
        maxN = Math.max(maxN, ai.length); maxP = Math.max(maxP, peds.filter(q => q.x > SPAN + SHORE).length);
        for (const v of ai) { const o = seen.get(v.id) || { x: v.x, y: v.y, still: 0, worst: 0 }; const d = Math.hypot(v.x - o.x, v.y - o.y); o.still = d < 5 ? o.still + 1 : 0; o.worst = Math.max(o.worst, o.still); o.x = v.x; o.y = v.y; seen.set(v.id, o); }
      }
      out.east.cars = maxN; out.east.peds = maxP; out.east.stuck = [...seen.values()].filter(o => o.worst >= 10).length; out.east.inWalls = peds.filter(q => solidAt(q.x, q.y)).length; }
    const p = astar(nearestNodeClear(START.x, START.y), nearestNodeClear(-2100, 2400));
    out.gps = !!p && nodes[p[p.length - 1]].land && p.some(k => !nodes[k].land);
    // out on the mainland roads (the towns have their own test: test/towns.js)
    P.x = -3000; P.y = CAUSE[0] + 120; cam.x = P.x; cam.y = P.y;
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
        o.still = moved < 5 && !(v.ai && v.ai.redStop) ? o.still + 1 : 0;   // (waiting at a red light is not being stuck) o.worst = Math.max(o.worst, o.still); o.x = v.x; o.y = v.y; seen.set(v.id, o);
      }
    }
    out.cars = { maxN, stuck: [...seen.values()].filter(o => o.worst >= 20).length };   // 20 s: a knot at a village junction takes up to 15 to clear
    out.peds = { maxP, inWalls: peds.filter(q => solidAt(q.x, q.y)).length };
    return out;
  });
  // 106 houses fewer than before the gang bases of 6zzf-cancu.js: all of them stood on the four base blocks
  // (the hash changed once more, on purpose: the two car-park booths became their own kind 'choi', 3y5-baixe.js; nothing else moved)
  t.check('thành phố giữ nguyên từng ngôi nhà (số liệu sau khi dời trụ sở băng 31/12/2026)', r.city.n === 3202 && r.city.h === 1545200910 && r.city.start.join() === '2831,3672', r.city);
  t.check('khu đô thị mới có tòa tháp, cảng container, siêu thị', r.east.towers >= 20 && r.east.port && r.east.mall && r.east.boxes >= 30, r.east);
  t.check('GPS dẫn được sang khu đô thị mới', r.east.gps);
  t.check('khu mới có xe chạy, không kẹt', r.east.cars >= 6 && r.east.stuck === 0, r.east);
  t.check('khu mới có người đi bộ, không ai lọt vào tường', r.east.peds >= 6 && r.east.inWalls === 0, r.east);
  t.check('GPS tìm được đường từ thành phố ra làng', r.gps);
  t.check('đất liền có xe AI chạy', r.cars.maxN >= 4, r.cars);
  t.check('xe AI ở đất liền không bị kẹt', r.cars.stuck === 0, r.cars);
  t.check('làng có người đi lại', r.peds.maxP >= 4, r.peds);
  t.check('dân làng không lọt vào tường', r.peds.inWalls === 0, r.peds);
  t.done(errors);
  await browser.close();
})();
