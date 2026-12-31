// Real speeds of people (1m-tocdo.js): walking, jogging, running, stopping, jumping, over a bonnet; everybody else too
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('tocdo'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = 'clear'; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999; G.fightT = 0;
    let M = {}; const f0 = playerFoot; playerFoot = (dt, k) => { Object.assign(k, { joy: 0, jx: 0, jy: 0, mag: 0, mx: 0, my: 0, sprint: false, jump: false }, M); f0(dt, k); };
    const at = () => { P.x = 200; P.y = 9990; P._ef = -9; P.vx = P.vy = 0; P.a = 0; P.z = 0; M = {}; step(3); }, sp = () => Math.hypot(P.vx, P.vy);
    at(); M = { mx: 1 }; step(60); o.walk = sp(); M = { mx: 1, sprint: true }; let n = 0; while (sp() < MOVE.run * 0.9 && n++ < 400) step(1); o.toRun = n / 60; step(60); o.run = sp();
    M = {}; n = 0; while (sp() > 1 && n++ < 400) step(1); o.stop = n / 60;
    at(); G.fightT = G.t + 99; M = { mx: 1 }; step(90); o.danger = sp(); G.fightT = 0; at(); P.crouch = true; M = { mx: 1 }; step(60); o.sneak = sp(); P.crouch = false;
    at(); o.stick = [0.3, 0.7, 1].map(m => { M = { joy: 1, jx: 1, jy: 0, mag: m }; step(120); return sp(); });
    // the jump: half a metre, six tenths of a second; no turning round in the air
    at(); M = { jump: true }; step(2); M = {}; let pk = 0, air = 0; for (let i = 0; i < 90; i++) { step(1); pk = Math.max(pk, P.z); if (P.z > 0) air++; } o.jump = [pk, air / 60];
    at(); M = { mx: 1, sprint: true }; step(150); M = { mx: 1, sprint: true, jump: true }; step(5); M = { mx: -1, sprint: true }; const x0 = P.x; let lo = 99; while (P.z > 0) { lo = Math.min(lo, P.vx); step(1); } o.long = [P.x - x0, lo];
    // over the bonnet of a parked car; a van is too tall
    const V = (type, w) => { at(); const v = makeVehicle(type, P.x + 30, P.y, Math.PI / 2, {}); v.driver = null; v.role = 'parked'; v.vx = v.vy = 0; v.x = P.x + v.d.W / 2 + 12; step(1); M = { mx: 1, jump: true }; step(2); const on = !!P.vault; M = {}; let h = 0; for (let i = 0; i < 80; i++) { step(1); h = Math.max(h, P.z); } const res = [on, P.x > v.x, h]; vehicles.splice(vehicles.indexOf(v), 1); return res; };
    o.car = V('sedan'); o.van = V('van'); playerFoot = f0;
    // the others
    peds.length = 0; const ps = []; for (let i = 0; i < 60; i++) ps.push(spawnPedFree(200 + i, 9900)); o.peds = ps.filter(p => !p.pace || p.pace === 1).map(p => p.spd); peds.length = 0;
    const T = [['mate', 132], ['walker', 0]].map(([k, s]) => { at(); const e = k === 'mate' ? { x: 200, y: 9900, vx: 0, vy: 0, a: 0, phase: 0 } : { x: 200, y: 9900, vx: 0, vy: 0, a: 0, phase: 0 }, v = s || Z_KIND_SPD(k); for (let i = 0; i < 90; i++) steer(e, 2000, 9900, v, 1 / 60); return Math.hypot(e.vx, e.vy); });
    function Z_KIND_SPD(k) { const z = spawnZombie(260, 9900, k), v = z.spd; zombies.length = 0; return v; }
    o.oth = T; o.pace = [14, 20, 28, 34, 58, 88].map(manPace); o.cad = [14, 36, 72, MOVE.run].map(v => v / gaitWay(v, 0.95)); render(); o.gl = gl.getError(); return o;
  });
  const b = (v, lo, hi) => v >= lo && v <= hi;
  c.check('walking 1.7 m/s, running 9 m/s', b(r.walk, 16, 18) && b(r.run, 88, 91), [r.walk, r.run]);
  c.check('about a second to a full run, less to stop', b(r.toRun, 0.6, 2) && b(r.stop, 0.25, 1), [r.toRun, r.stop]);
  c.check('in danger a jog, crouching slow', b(r.danger, 34, 38) && b(r.sneak, 10, 14), [r.danger, r.sneak]);
  c.check('the stick of a phone: stroll, jog, run', b(r.stick[0], 7, 14) && b(r.stick[1], 22, 38) && r.stick[2] > 86, r.stick);
  c.check('a standing jump: about half a metre, 0.6 s', b(r.jump[0], 3.5, 6) && b(r.jump[1], 0.5, 0.75), r.jump);
  c.check('a running jump: 3–5 metres, no turning in the air', b(r.long[0], 28, 52) && r.long[1] > 55, r.long);
  c.check('over the bonnet of a car, not over a van', r.car[0] && r.car[1] && b(r.car[2], 7, 10) && !r.van[0] && !r.van[1], [r.car, r.van]);
  c.check('passers-by walk 1–1.7 m/s', r.peds.length > 5 && r.peds.every(v => b(v, 10, 17)), r.peds.slice(0, 6));
  c.check('mates run 7 m/s, the walking dead 2–3 m/s', b(r.oth[0], 62, 74) && b(r.oth[1], 18, 32), r.oth);
  c.check('jobs and events: errands are walks', r.pace.every((v, i) => !i || v > r.pace[i - 1]) && b(r.pace[0], 10, 14) && r.pace[3] < 21 && r.pace[5] < 65, r.pace);
  c.check('cadence: about 1, 1.4–2, 1.8–2.3 cycles a second, the player at full speed under 3', b(r.cad[0], 0.85, 1.2) && b(r.cad[1], 1.3, 2.1) && b(r.cad[2], 1.7, 2.35) && r.cad[3] < 3, r.cad);
  c.check('draws without errors', r.gl === 0, r.gl);
  await g.browser.close(); c.done(g.errors);
})();
