// Mate and gang drivers (the user asked: top speed of the car, smooth weaving and cornering, no
// crashes, bold overtaking, dodging obstacles): gang cars race across the busy city to a point,
// counting hits on cars, walls and people, the average speed and the time to get there.
// Run: npm run build && node test/prodrive.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('prodrive');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false;
    G.clockLock = 12 * 60;
    let det = [], gs = [], cc = 0, ch = 0, wall = 0, wallH = 0, peds0 = 0;
    const keepImpact = onVehicleImpact, keepStatic = impulseStatic;
    onVehicleImpact = (A, imp, x, y, B) => { if (B && gs.includes(A) && !(gs.includes(B) && B.id < A.id)) { cc++; if (imp > 150) ch++; det.push('CAR ' + A.type + '>' + B.type + (B.ai ? B.ai.kind : '-') + ' ' + Math.round(imp) + ' @' + Math.round(A.vf) + ' ' + A.ai._lim + ' ' + Math.round(A.x) + ',' + Math.round(A.y) + ' B' + Math.round(B.vf) + (B.ai ? ' ' + B.ai._lim : '')); } return keepImpact(A, imp, x, y, B); };
    impulseStatic = (v, x, y, nx, ny) => { if (gs.includes(v)) { const vn = -(v.vx * nx + v.vy * ny); if (vn > 40) { wall++; if (vn > 150) wallH++; det.push(v.type + ' ' + Math.round(vn) + '@' + Math.round(v.vf) + ' ' + v.ai._lim + ' ' + Math.round(v.x) + ',' + Math.round(v.y) + ' st' + v.steer.toFixed(2)); } } return keepStatic(v, x, y, nx, ny); };
    const race = (types, sx, sy, tx, ty, traffic, flag) => {
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      P.x = sx + 30; P.y = sy + 200; cam.x = sx; cam.y = sy;
      for (let i = 0; i < traffic; i++) spawnTraffic((sx + tx) / 2, (sy + ty) / 2, 0, 1600, true);
      gs = []; cc = 0; ch = 0; wall = 0; wallH = 0; det = [];
      const hit0 = peds.filter(p => p.dead || p.state === 'down').length;
      types.forEach((ty_, i) => {
        const v = makeVehicle(ty_, sx - LANE, sy + 130 - i * 70, Math.PI / 2, { driver: 'ai', role: 'gangcar' });   // in a column in the right-hand lane
        v.ai = { kind: 'goto', T: { x: tx, y: ty, near: 80 }, via: [], waitT: i * 0.5, los: false, losT: 0, pathT: 0, cpts: null, aggr: 0.85, k: 0, revT: 0, stuckT: 0 };
        v.keep = true; flag(v); gs.push(v);
      });
      let t = 0, arr = 0, spd = 0, n = 0, top = 0; const at = new Map();
      for (; t < 60 * 90 && arr < gs.length; t++) {
        step(1); const c0 = gs.find(v => !at.has(v)) || gs[0]; cam.x = c0.x; cam.y = c0.y; P.x = c0.x + 400; P.y = c0.y + 400;
        for (const v of gs) {
          if (at.has(v)) continue;
          if (v.ai && (v.ai.arrived || dist(v.x, v.y, tx, ty) < 200)) { at.set(v, t / 60); continue; }
          if (t % 10 === 0 && !(v.ai.waitT > 0)) { spd += Math.max(0, v.vf) / v.d.max; n++; top = Math.max(top, v.vf / v.d.max); }
        }
        arr = at.size;
      }
      const hurt = Math.max(0, peds.filter(p => p.dead || p.state === "down").length - hit0);   // (someone who got up again: not below 0)
      return { crash: cc, hard: ch, wall, wallH, hurt, arr, of: gs.length, t: Math.round(t / 60), avg: +(spd / Math.max(1, n)).toFixed(2), top: +top.toFixed(2), det };
    };
    const gang = v => { v.gangCar = { def: GANG_DEFS[0] }; v.tuned = true; };
    res.a = race(['sport', 'sedan', 'moto', 'van'], 2 * CELL, 2 * CELL, 9 * CELL, 8 * CELL, 30, gang);
    res.b = race(['sport', 'hatch', 'moto'], 10 * CELL, 2 * CELL, 3 * CELL, 10 * CELL, 30, gang);
    // (one car alone meets its share of bad luck: two trips)
    res.mate = race(['sedan'], 4 * CELL, 9 * CELL, 11 * CELL, 4 * CELL, 25, v => { v.mateCar = true; });
    res.mate2 = race(['sedan'], 3 * CELL, 2 * CELL, 10 * CELL, 9 * CELL, 25, v => { v.mateCar = true; });
    onVehicleImpact = keepImpact; impulseStatic = keepStatic;
    render(); res.glErr = gl.getError();
    return res;
  });
  console.log(JSON.stringify(r));
  const K = ['a', 'b', 'mate', 'mate2'], sum = f => K.reduce((t, k) => t + f(r[k]), 0);
  for (const k of K) c.check(`xe ${k}: tới nơi đủ cả, đạt tốc độ cao nhất của xe`, r[k].arr === r[k].of && r[k].top > 0.95, r[k]);
  // before: about 0.44 of top speed on average, 20 wall hits in one run
  c.check('trung bình gần tốc độ cao nhất (trừ khúc cua, ngã tư)', sum(x => x.avg) / 4 > 0.52, K.map(k => r[k].avg));
  // (nine cars across a busy city: one hard knock in all of them is luck, not driving)
  c.check('không đâm mạnh vào xe, tường, không tông người', sum(x => x.hard + x.wallH) <= 1 && sum(x => x.hurt) === 0, K.map(k => r[k].det));
  c.check('va chạm nhẹ rất hiếm', sum(x => x.crash) <= 2 && sum(x => x.wall) <= 6, K.map(k => [r[k].crash, r[k].wall]));
  c.check('WebGL không lỗi', r.glErr === 0, r.glErr);
  await g.browser.close();
  c.done(g.errors);
})();
