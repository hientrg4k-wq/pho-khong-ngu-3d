// The living street and the traces (6zz5-phohon.js)
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('phohon'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    const t = trees.find(t => regionAtPoint(t.x, t.y) && regionAtPoint(t.x, t.y).type === 'park'); put(t.x + 40, t.y + 30); step(700); res.day = [HON.leaf.length, HON.fly.length, HON.bug.length]; G.clockLock = 1290; step(3); render(); step(700); res.night = [HON.fly.length, HON.bug.length]; G.clockLock = 660; render();
    HON.pets.length = 0; const a = petSpawn(false, P.x + 14, P.y); res.petHint = honHint(); honAction(); step(30); res.pets = HON.pets.length;
    put(200, 9950); HON.foot.length = 0; P._fp = null; for (let k = 0; k < 40; k++) { P.x += 2.4; P.vx = 40; honFoot(P); } res.foot = HON.foot.length; res.soft = softGround(200, 9950); HON.track.length = 0; const v = makeVehicle('sedan', 180, 9985, 0, {}); if (!vehicles.includes(v)) vehicles.push(v); v.mud = 0; for (let k = 0; k < 90; k++) { v.x += 2; v.speed = 60; v.vf = 60; honWheels(v, 0.02); } res.track = HON.track.length; v.speed = 0;
    const W = HON.wash[0]; put(W.x + 20, W.y); enterCar(v); v.x = W.x; v.y = W.y; v.vx = v.vy = 0; v.mud = 0.9; G.money = 50000; res.wHint = honHint(); honAction(); step(400); res.wash = [v.mud, G.money]; exitCar(true);
    const T = TAGS.list[8]; const nx = Math.cos(T.a), ny = Math.sin(T.a); put(T.x + nx * 40, T.y + ny * 40); CAM.yaw = T.a + Math.PI; step(8); render(); clearGangs(); peds.length = 0; HON.hole.length = 0; for (let k = 0; k < 6; k++) shoot(P.x, P.y, T.a + Math.PI + (k - 3) * 0.04, WEAP.pistol, 'player'); setStars(0); step(5); res.hole = HON.hole.length; render();
    HON.bowT = 0; HON.bow = 0; WEATHER.lock = 'rain'; G.rain = 1; step(700); WEATHER.lock = 'clear'; for (let k = 0; k < 9000 && !(HON.bow > 0.2); k++) update(1 / 20, 1 / 20); res.bow = HON.bow; window._r = res;`); return window._r; }, PRE);
  c.check('leaves and butterflies by day, no fireflies', r.day[0] > 3 && r.day[1] > 1 && !r.day[2], r.day); c.check('fireflies at night', r.night[1] > 5 && r.night[0] <= 2, r.night); c.check('a dog can be stroked', /G: |ĐỘI: /.test(r.petHint || ''), r.petHint);
  c.check('footprints on the sand', r.soft === 'sand' && r.foot > 4, r.foot); c.check('tyre tracks', r.track > 5, r.track); c.check('the car wash: clean, 15.000₫', r.wash[0] < 0.05 && r.wash[1] === 35000, [r.wHint, r.wash]); c.check('bullet holes in the wall', r.hole >= 3, r.hole); c.check('a rainbow after the rain', r.bow > 0.2, r.bow);
  await g.browser.close(); c.done(g.errors);
})();
