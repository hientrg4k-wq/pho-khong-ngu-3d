// The parade (6zz8-duyetbinh.js): the avenue is closed, blocks in step, vehicles, the film, the end
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('duyetbinh'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    const n0 = nodes.filter(n => n.noTraffic).length; res.ok = prStart(); res.near = Math.round(dist(P.x, P.y, DBI.at.x, AVE_Y)); res.men = DBI.blocks.reduce((s, B) => s + B.M.length, 0); res.cars = DBI.cars.map(v => v.model); res.shut = DBI.shut.length; res.free = !solidAt(P.x, P.y); res.crowd = DBI.crowd.length;
    step(60 * 12); render(); res.on = DBI.on; res.calls = Object.keys(DBI.said).length; res.hint = prHint(); prAction(); res.film = CUT.on; step(60 * 3); render(); cutEnd(true); DBI.film = false;
    const m = G.money; for (let k = 0; k < 60 * 100 && DBI.on; k++) { update(1 / 60, 1 / 60); if (k % 600 === 0) render(); } res.off = !DBI.on; res.pay = G.money - m; res.said = Object.keys(DBI.said); res.traffic = nodes.filter(n => n.noTraffic).length === n0; res.left = DBI.cars.length; window._r = res;`); return window._r; }, PRE);
  c.check('starts, the player by the stand on free ground', r.ok && r.near < 200 && r.free, [r.near, r.free]); c.check('blocks of soldiers, a crowd', r.men > 60 && r.crowd > 15, [r.men, r.crowd]); c.check('armoured cars, tanks, trucks', ['apc', 'tank', 'truck_mui'].every(m => r.cars.includes(m)), r.cars); c.check('the avenue is closed', r.shut >= 3, r.shut); c.check('as a film', /PHIM/.test(r.hint || '') && r.film);
  c.check('ends by itself: a gift, the road open again', r.off && r.pay === 100000 && r.traffic && !r.left, [r.off, r.pay, r.traffic]); c.check('everything announced', r.said.length >= 9, r.said);
  await g.browser.close(); c.done(g.errors);
})();
