// The gangs' bases with people in the yard, and the bikers' enlarged yard (6zzf-cancu.js)
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('cancu'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = { b: [] }, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.clashT = 9999; TET.on = false; CHEAT.god = true; G.clockLock = 700; WEATHER.lock = 'clear'; if (P.car) exitCar(true); spawnerTick = () => {}; peds.length = vehicles.length = 0;
    for (const C of CB.list) {
      const q = C.gateOut; P.x = q.x; P.y = q.y; P._ef = -9; cam.x = P.x; cam.y = P.y; step(240); const M = gangers.filter(e => !e.gone && e.state !== 'down' && cbIn(C, e.x, e.y, 20)), stuck = M.filter(e => !(cbPose(e) || {}).sit && solidAt(e.x, e.y)).length;
      // a way in: from the gate to the boss
      let ok = true; for (let k = 0; k <= 20; k++) { const x = lerp(C.gateOut.x, C.gateIn.x, k / 20), y = lerp(C.gateOut.y, C.gateIn.y, k / 20); if (solidAt(x, y)) ok = false; }
      render(); o.b.push([C.st.name, M.length, stuck, ok, solidAt(C.boss[0], C.boss[1])]);
    }
    const L = BIKE_LOT; BIKERS.on = true; P.x = (L.x0 + L.x1) / 2; P.y = L.y0 - 60; cam.x = P.x; cam.y = P.y; P._ef = -9; if (BLOT.goT < 500) BLOT.goT = 500; step(300); render();
    o.lot = [(L.slots || []).length, vehicles.filter(v => v.lotSlot).length, gangers.filter(e => e.crew === BLOT.crew && BLOT.crew).length, vehicles.filter(v => v.lotSlot && solidAt(v.x, v.y)).length]; o.gl = gl.getError(); return o;
  });
  c.check('four bases', r.b.length === 4, r.b);
  c.check('people gather in every yard, nobody in a wall', r.b.every(b => b[1] >= 8 && b[2] <= 1), r.b);
  c.check('open gate, the boss stands free', r.b.every(b => b[3] && !b[4]), r.b);
  c.check('the bikers\' yard: more places, bikes and crew', r.lot[0] > 16 && r.lot[1] >= 5 && r.lot[2] >= 3 && !r.lot[3], r.lot);
  c.check('draws without errors', r.gl === 0, r.gl);
  await g.browser.close(); c.done(g.errors);
})();
