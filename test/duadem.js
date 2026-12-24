// The night race (6zza-duadem.js): the crowd, a bet, the race, the police; the arrested are led to a police car,
// put in it, and the car is gone once out of sight. The player's own race and getting away
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 1350; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; DD.wait = 9999; TAGS.back = 9999; CSGT.on = false; NZ.enabled = false;`;
(async () => {
  const c = checker('duadem'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    const stay = E => { const [x, y] = seAt(E.S, -30, 52); put(x, y); };
    res.ok = ddStart(); const E = DD.on; G.money = 1e6; stay(E); step(30); render(); res.start = [E.racers.length, E.folk.length, Math.round(E.len), E.racers.every(q => vehicles.filter(v => v === q.v).length === 1)];
    const v0 = E.racers[1].v; put(v0.x + E.S.nx * 14, v0.y + E.S.ny * 14); res.hint = ddHint(); res.act = ddAction(); res.bet = [1e6 - G.money, E.betN]; stay(E); E.T = 0; step(60 * 5); res.race = [E.st, E.racers.filter(q => Math.abs(q.v.vf) > 40).length]; render();
    let k = 0; for (; k < 60 * 45 && DD.on === E && E.st < 3; k++) step(1); res.raid = [E.st, E.cars.length, Math.round(k / 60)]; const arrived = [];
    let led = 0, seated = 0, far = 0, n0 = ARR.n, back = 0; for (k = 0; k < 60 * 95 && (DD.on || ARR.jobs.length); k++) { stay(E); step(1); for (const J of ARR.jobs) { if (J.st === 'work') { led = Math.max(led, J.folk.filter(q => q.led && !q.in).length); if (J.folk.some(q => q.led && !q.in && q.act === 'back')) back = 1; } if (J.st === 'go') { seated = Math.max(seated, J.folk.filter(q => q.in).length); if (!arrived.includes(J.v)) arrived.push(J.v); } } if (k % 300 === 0) render(); }
    res.led = [led, back, seated, ARR.n - n0, E.caught]; res.end = [!!DD.on, ARR.jobs.length, vehicles.filter(v => v.role === 'arrest' && !CSGT.gone.includes(v)).length, Math.round(k / 60)]; res.cars = [arrived.length, arrived.every(v => !vehicles.includes(v))];
    // the player races: on the yellow box, off with the others, chased, prize for getting away
    clearGangs(); for (let i = vehicles.length - 1; i >= 0; i--) if (vehicles[i].keep || vehicles[i].role === 'arrest') removeVehicle(i); res.ok2 = ddStart(E.S); const F = DD.on; const [bx, by] = seAt(F.S, 48, -24), pc = makeVehicle('sport', bx, by, F.A, {}); enterCar(pc); step(20); res.me = [!!F.me, F.T <= 5]; F.T = 0; step(240); res.st2 = F.st; F.r0 = -99; step(5); res.chased = [F.st, G.stars, !!ddObjective()]; res.led2 = [Math.round(F.d0), ddTarget() === F.F]; { const m0 = G.money; pc.x = F.F.x; pc.y = F.F.y; step(3); res.home = [!!F.me.won, G.money - m0, ddTarget() === null]; } const m1 = G.money; ddStop(true); setStars(0); step(5); res.out = G.money - m1; exitCar(true);
    // a stopped bike of the traffic police: the same car comes for its riders
    const b = makeVehicle('moto', F.S.x + F.S.nx * 26, F.S.y + F.S.ny * 26, F.A, { driver: 'ai' }); put(F.S.x + F.S.nx * 54, F.S.y + F.S.ny * 54); res.pull = [ddPull(b), b.driver, ARR.jobs.length]; const J = ARR.jobs[0]; if (J) { put(J.v.x, J.v.y); enterCar(J.v); step(5); res.freed = [ARR.jobs.length, ARR.run.length]; exitCar(true); } arrClear(); clearGangs(); openPause(); openEvents(); res.row = $('pDua').disabled; window._r = res;`); return window._r; }, PRE);
  c.check('crowd, four racers, a finish some streets away', r.ok && r.start[0] === 4 && r.start[1] > 8 && r.start[2] > 1900 && r.start[3], r.start); c.check('a bet with the bookie', r.act && r.bet[0] === 100000 && /CƯỢC/.test(r.hint), [r.hint, r.bet]);
  c.check('the race runs', r.race[0] === 2 && r.race[1] >= 3, r.race); c.check('the police break in midway', r.raid[0] === 3 && r.raid[1] >= 2, r.raid);
  c.check('the arrested are walked to the police car, hands behind, and sit in it', r.led[0] >= 1 && r.led[1] === 1 && r.led[2] >= 1 && r.led[3] >= 2 /* how many run fast enough is luck */, r.led); c.check('the cars drive off and are gone out of sight', !r.end[0] && r.end[1] === 0 && r.end[2] === 0 && r.cars[0] >= 2 && r.cars[1], [r.end, r.cars]);
  c.check('the player can race, is chased, is paid for getting away', r.ok2 && r.me[0] && r.me[1] && r.st2 === 2 && r.chased[0] === 3 && r.chased[1] >= 2 && r.chased[2] && r.out === 150000, [r.me, r.st2, r.chased, r.out]);
  c.check('the player is led straight to the finish and paid there', r.led2[0] >= 1900 && r.led2[1] && r.home[0] && r.home[1] >= 0 && r.home[2], [r.led2, r.home]);
  c.check('taking the police car frees them', r.pull[0] === 1 && r.pull[1] === null && r.pull[2] === 1 && r.freed && r.freed[0] === 0 && r.freed[1] >= 1, [r.pull, r.freed]); c.check('the row in SỰ KIỆN can be pressed', r.row === false, r.row);
  await g.browser.close(); c.done(g.errors);
})();
