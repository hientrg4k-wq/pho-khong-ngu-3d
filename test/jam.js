// Mates thinking at the wheel (the user asked: back up to get round an obstacle, take another road
// in a jam): a mate's car nose to tail with a parked car backs up and goes round it; a mate's car
// facing a road shut by stopped vans turns round and takes another road to the goal.
// Run: npm run build && node test/jam.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('jam');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false; BIKERS.on = false;
    G.clockLock = 12 * 60;
    let hard = 0, det = [], me = null;
    const keepImpact = onVehicleImpact, keepStatic = impulseStatic;
    // (counted while getting round or turning round: backing up, squeezing past, or just after a jam was found)
    const busy = v => v.ai && (v.ai.revT > 0 || v.ai.sqT > 0 || v.ai.turnT > G.t);
    onVehicleImpact = (A, imp, x, y, B) => { if ((A === me || B === me) && busy(me)) { if (imp > 150) hard++; det.push('car ' + Math.round(imp)); } return keepImpact(A, imp, x, y, B); };
    impulseStatic = (v, x, y, nx, ny) => { if (v === me && busy(v)) { const vn = -(v.vx * nx + v.vy * ny); if (vn > 150) hard++; if (vn > 40) det.push('wall ' + Math.round(vn)); } return keepStatic(v, x, y, nx, ny); };
    const clear = () => { for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k); };
    const mate = (x, y, a, tx, ty) => {
      const v = makeVehicle('sedan', x, y, a, { driver: 'ai', role: 'matecar' });
      v.mateCar = true; v.keep = true;
      v.ai = { kind: 'goto', T: { x: tx, y: ty, near: 70 }, via: [], aggr: 0.92, los: false, losT: 0, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
      return v;
    };
    const parked = (type, x, y, a) => { const v = makeVehicle(type, x, y, a, { role: 'parked' }); v.keep = true; return v; };
    const run = (v, tx, ty, secs) => {
      let t = 0;
      for (; t < secs * 60; t++) { step(1); cam.x = v.x; cam.y = v.y; P.x = v.x + 500; P.y = v.y + 500; if (v.ai.arrived || dist(v.x, v.y, tx, ty) < 120) break; }
      return t / 60;
    };
    // 1. nose to tail with a car parked in the lane (a hand's width away): back up and go round it
    {
      clear(); hard = 0; det = [];
      const x = 2 * CELL - LANE, y = 2 * CELL + 120, tx = 2 * CELL - LANE, ty = 4 * CELL - 60;
      const blk = parked('sedan', x, y + 52, Math.PI / 2);
      // and one in the next lane further on, so going round means pulling right out
      me = mate(x, y, Math.PI / 2, tx, ty); P.x = x + 500; P.y = y + 500; cam.x = x; cam.y = y;
      const bx = blk.x, by = blk.y, t = run(me, tx, ty, 30);
      res.back = { t: +t.toFixed(1), arrived: !!me.ai.arrived || dist(me.x, me.y, tx, ty) < 120, rev: +(me.ai.revN || 0).toFixed(2), pushed: Math.round(dist(bx, by, blk.x, blk.y)), hard, det: det.slice(0, 12) };
    }
    // 2. the road shut by vans parked across it: turn round and take another road
    {
      clear(); hard = 0; det = [];
      const x = 2 * CELL - LANE, y = 2 * CELL + 110, tx = 2 * CELL - LANE, ty = 5 * CELL - 60, by = 2 * CELL + 290;
      parked('van', 2 * CELL - 31, by, 0); parked('van', 2 * CELL + 31, by, 0); parked('van', 2 * CELL, by + 34, 0.02);
      me = mate(x, y, Math.PI / 2, tx, ty); P.x = x + 500; P.y = y + 500; cam.x = x; cam.y = y;
      const r0 = G.jamReroutes || 0, t = run(me, tx, ty, 70);
      res.jam = { t: +t.toFixed(1), arrived: !!me.ai.arrived || dist(me.x, me.y, tx, ty) < 120, reroutes: (G.jamReroutes || 0) - r0, rev: +(me.ai.revN || 0).toFixed(2), hard, det: det.slice(0, 12), at: [Math.round(me.x), Math.round(me.y)] };
    }
    // 3. a queue of traffic stopped across the road ahead (a jam that is not going to clear): go another way
    {
      clear(); hard = 0; det = [];
      const x = 6 * CELL - LANE, y = 3 * CELL + 90, tx = 6 * CELL - LANE, ty = 6 * CELL - 60;
      for (let i = 0; i < 5; i++) { parked('sedan', 6 * CELL - 19, 3 * CELL + 230 + i * 56, Math.PI / 2); parked('hatch', 6 * CELL + 19, 3 * CELL + 230 + i * 52, -Math.PI / 2); }
      me = mate(x, y, Math.PI / 2, tx, ty); P.x = x + 500; P.y = y + 500; cam.x = x; cam.y = y;
      const r0 = G.jamReroutes || 0, t = run(me, tx, ty, 70);
      res.queue = { t: +t.toFixed(1), arrived: !!me.ai.arrived || dist(me.x, me.y, tx, ty) < 120, reroutes: (G.jamReroutes || 0) - r0, hard, det: det.slice(0, 12), at: [Math.round(me.x), Math.round(me.y)] };
    }
    onVehicleImpact = keepImpact; impulseStatic = keepStatic;
    render(); res.glErr = gl.getError();
    return res;
  });
  console.log(JSON.stringify(r));
  // (the user asked later: the player's men drive rude, a knock is fine, no gap: squeeze through)
  c.check('sát đuôi xe đỗ: lách (huých) qua, tới nơi', r.back.arrived && r.back.t < 25, r.back);
  c.check('chỉ huých nhẹ xe đỗ, không đâm mạnh', r.back.pushed < 80 && r.back.hard === 0, r.back);
  c.check('đường bị chặn: quay đầu, tìm đường khác, tới nơi', r.jam.arrived && r.jam.reroutes >= 1, r.jam);
  c.check('hàng xe kẹt cứng: lách qua hoặc tìm đường khác, tới nơi', r.queue.arrived && (r.queue.reroutes >= 1 || r.queue.t < 20), r.queue);
  c.check('không đâm mạnh khi lùi, lách, quay đầu', r.jam.hard + r.queue.hard === 0, [r.jam.det, r.queue.det]);
  c.check('WebGL không lỗi', r.glErr === 0, r.glErr);
  await g.browser.close();
  c.done(g.errors);
})();
