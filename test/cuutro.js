// Flood relief (6zz9-cuutro.js): the truck, three places, the launch, the roofs, the end; giving up
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('cuutro'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    res.ok = cuuStart(); const v = CUU.truck; res.near = Math.round(dist(P.x, P.y, v.x, v.y)); res.storm = WEATHER.lock; res.wet = CUU.homes.every(h => seaD(h.x, h.y) > 20); res.dry = CUU.stops.every(s => !solidAt(s.x, s.y) && seaD(s.x, s.y) < 0); step(10); res.tgt0 = missionTarget() === v; enterCar(v); step(5);
    for (const S of CUU.stops.slice()) { v.x = S.x; v.y = S.y; v.vx = v.vy = 0; step(170); } res.given = G.mission && G.mission.k; exitCar(true); put(CUU.D.land.x, CUU.D.land.y); step(10); const b = CUU.boat; res.boat = !!b; enterCar(b); render(); const m = G.money; res.log = [];
    for (let k = 0; k < 12 && CUU.on; k++) { const t = G.mission.tgt; res.log.push(G.mission.stage); b.x = t.x + 44; b.y = t.y; b.vx = b.vy = 0; step(160); } render(); res.done = !CUU.on && !G.mission; res.pay = G.money - m; res.wx = WEATHER.lock;
    if (P.car) exitCar(true); res.again = cuuStart(); step(20); endMission(false, 'x'); step(3); res.gone = !CUU.on && WEATHER.lock === 'clear'; openPause(); openEvents(); res.row = [$('pFlood').disabled, $('pParade').disabled, $('pCuoi').disabled]; window._r = res;`); return window._r; }, PRE);
  c.check('starts by the truck in a storm', r.ok && r.near < 60 && r.storm === 'storm' && r.tgt0, [r.near, r.storm, r.tgt0]); c.check('houses in the water, places on the road', r.wet && r.dry); c.check('three loads given', r.given === 3, r.given); c.check('a launch at the dock', r.boat);
  c.check('everybody fetched, paid, the storm ends', r.done && r.pay >= 350000 && r.wx === 'clear', [r.log, r.pay, r.wx]); c.check('giving up cleans up', r.again && r.gone); c.check('the rows in SỰ KIỆN can be pressed', !r.row.some(Boolean), r.row);
  await g.browser.close(); c.done(g.errors);
})();
