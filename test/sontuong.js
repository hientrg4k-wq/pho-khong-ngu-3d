// Painted walls (6zz6-sontuong.js): four walls in every zone, spray, take the zone, rivals, the save
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('sontuong'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    res.per = ZONES.map(z => TAGS.list.filter(q => q.z === z).length); res.bad = TAGS.list.filter(q => solidAt(q.x + Math.cos(q.a) * 9, q.y + Math.sin(q.a) * 9)).length;
    const z = ZONES.find(z => z.own !== SIDE_ME), L = TAGS.list.filter(q => q.z === z), m0 = G.money; res.own0 = z.own;
    for (const q of L) { clearGangs(); cops.length = 0; put(q.x + Math.cos(q.a) * 9, q.y + Math.sin(q.a) * 9); step(2); res.hint = tagHint(); tagAction(); res.busy = !!TAGS.job; const G0 = []; for (let k = 0; k < 24; k++) { step(10); if (TAGS.job) G0.push([+TAGS.job.t.toFixed(1), Math.round(P.x - q.x), Math.round(P.y - q.y), P.downT, !!P.car, CLP.sit ? 1 : 0]); } (res.g0 = res.g0 || []).push([q.i, q.own, G0.slice(-2)]); }
    res.walls = L.map(q => q.own); res.zone = z.own; res.pay = G.money - m0; render(); setStars(0); step(5);
    // leaving halfway changes nothing
    const o = TAGS.list.find(q => q.own !== SIDE_ME); put(o.x + Math.cos(o.a) * 9, o.y + Math.sin(o.a) * 9); step(2); tagAction(); step(40); put(o.x + Math.cos(o.a) * 45, o.y + Math.sin(o.a) * 45); step(5); res.half = o.own !== SIDE_ME && !TAGS.job; res.h = [o.own, TAGS.job && TAGS.job.t, Math.round(dist(P.x, P.y, o.x, o.y))];
    const s = JSON.parse(JSON.stringify(saveData())); TAGS.list.forEach(q => { q.own = q.z.home; }); tagRestore(s.tg); res.saved = L.every(q => q.own === SIDE_ME); tagRestore(undefined); res.old = TAGS.list.every(q => q.own === q.z.own);
    window._r = res;`); return window._r; }, PRE);
  c.check('four walls or more in every zone', r.per.every(n => n >= 4), r.per); c.check('room to stand in front of each', !r.bad, r.bad); c.check('the hint and the spraying', /XỊT TÊN/.test(r.hint) && r.busy, r.hint);
  c.check('all walls sprayed: the zone is taken', r.walls.every(w => w === -1) && r.zone === -1, [r.walls, r.zone, r.g0]); c.check('money for it', r.pay >= 12000, r.pay); c.check('walking off: nothing changes', r.half, r.h); c.check('saved and restored; an old save works', r.saved && r.old);
  await g.browser.close(); c.done(g.errors);
})();
