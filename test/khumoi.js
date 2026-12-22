// The villas and the temple: walls, roads, people, what one can do there, first visits, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('khumoi');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y, z) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = z || 0; P._ef = 0; };
    G.state = 'play'; CHEAT.god = true; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 600; G.mission = null; resetWeapons(); G.money = 50000; if (P.car) exitCar(true);
    // walls and the ways through
    res.villas = KM.villas.length; res.road = [surfaceAt(3300, 6840) === SURF.road, surfaceAt(3812, 6600) === SURF.road, surfaceAt(3300, 6700) === SURF.road];
    const walk = (x0, y0, x1, y1) => { for (let k = 0; k <= 60; k++) { const x = lerp(x0, x1, k / 60), y = lerp(y0, y1, k / 60); if (solidAt(x, y) || circAt(x, y, 4)) return [x | 0, y | 0]; } return true; };
    res.ways = [walk(3812, 6420, 3812, 6840), walk(2700, 6840, 5000, 6840), walk(-996, 2380, kmX(300), 2380), walk(kmX(388), 2380 - 60, kmX(388), 2380 + 60)]; res.wall = [!!solidAt(3300, 6500), !!solidAt(kmX(2), kmY(200)), !!solidAt(KM.villas[0].x + 100, KM.villas[0].y - 200)];
    const bad = a => a.filter(([x, y]) => solidAt(x, y)).length; res.waybad = [bad(KM.way.T.p), bad(KM.way.L.p)];
    // the villas: people, a lounger, the bar
    put(3820, 6870); step(90); res.vp = KM.VL.peds.length; res.seenV = KM.seen.v; const L = KM.loung.find(q => !KM.VL.peds.some(p => p.job && p.job.role === 'kmsun' && dist(p.x, p.y, q.x, q.y) < 20)); put(L.x, L.y); res.h1 = clHint(); clAction(); step(20); res.sit = !!CLP.sit; clStand(); step(5);
    put(3890, 6946); res.h2 = clHint();
    // the temple: people who pray, the stair up to the Buddha, the bell, the incense
    put(kmX(200), kmY(0)); step(90); res.tp = KM.VT.peds.length; res.seenT = KM.seen.t; res.pray = KM.VT.peds.filter(p => p.act === 'pray').length;
    put(kmX(556), kmY(0)); CAM.yaw = Math.PI; for (let i = 0; i < 90; i++) { P.x -= 0.75; step(1); } res.up = +(P.ez || 0).toFixed(1); put(kmX(650), kmY(0), 24); step(3); res.h3 = kmHint(); kmAction(); res.day = KM.day; res.act = CLP.act;
    put(kmX(332), kmY(-116)); res.h4 = kmHint(); const b0 = KM.bells; KM.bellT = 0; kmAction(); res.bell = KM.bells - b0; put(kmX(330), kmY(0) + 20); res.h5 = kmHint(); put(kmX(-22), kmY(74)); res.h6 = kmHint();
    // night: the temple closes, the save
    const s = JSON.parse(JSON.stringify(saveData().km)); kmRestore(null); const e = Object.keys(KM.seen).length; kmRestore(s); res.save = [e, Object.keys(KM.seen).length, KM.day === s.d]; G.clockLock = 60 * 23; put(kmX(200), kmY(0)); step(60); res.night = KM.VT.peds.length;
    render(); res.gl = gl.getError(); return res;
  });
  console.log(JSON.stringify(r));
  c.check('eleven villas, the avenue is asphalt, the lawns are not', r.villas === 11 && r.road[0] && r.road[1] && !r.road[2]);
  c.check('the ways in are open, the walls stand', r.ways.every(q => q === true) && r.wall.every(q => q) && r.waybad.every(q => !q), JSON.stringify([r.ways, r.wall, r.waybad]));
  c.check('people live in both places', r.vp > 8 && r.tp > 8 && r.pray > 2, r.vp + ' ' + r.tp + ' ' + r.pray);
  c.check('a lounger by the pool, the bar', /GHẾ/.test(r.h1) && r.sit && !!r.h2, r.h1 + ' ' + r.h2);
  c.check('the stair leads up to the Buddha', r.up > 20, r.up); c.check('praying counts once a day', /KHẤN/.test(r.h3) && r.act === 'pray' && r.day > 0, r.h3);
  c.check('the bell, the incense, the flowers', /CHUÔNG/.test(r.h4) && r.bell === 1 && /HƯƠNG/.test(r.h5) && /HOA/.test(r.h6), [r.h4, r.h5, r.h6].join(' '));
  c.check('first visits are remembered and saved', r.seenV === 1 && r.seenT === 1 && r.save[0] === 0 && r.save[1] === 2 && r.save[2]); c.check('the temple is quiet at night', r.night === 0, r.night); c.check('no drawing error', r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
