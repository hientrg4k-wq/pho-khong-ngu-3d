// The key of the map (6zz4-chuthich.js): rows, icons, jump to a place, open and close
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('chuthich'), g = await openGame({ width: 1280, height: 720 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    openMap(); res.open = !$('mapLeg').hidden; const R = [...document.querySelectorAll('#mapLegList button')]; res.n = R.length; res.names = LEG.rows.map(q => q.name);
    res.blank = R.filter(b => { const cv = b.querySelector('canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return false; return true; }).map(b => b.textContent);
    const w = LEG.rows.find(q => q.name === 'Rửa xe'); legendGo(w.name, w.at()); res.ring = LEG.ring && HON.wash.some(q => q.x === LEG.ring.x && q.y === LEG.ring.y); const a = LEG.ring.x; legendGo(w.name, w.at()); res.next = LEG.ring.x !== a || HON.wash.length < 2;
    $('mapLegX').click(); res.shut = $('mapLeg').hidden; $('mapLegBtn').click(); res.again = !$('mapLeg').hidden; window._r = res;`); return window._r; }, PRE);
  c.check('open on a wide screen', r.open); c.check('at least 60 kinds of icon', r.n >= 60, r.n); c.check('every row shows its icon', !r.blank.length, r.blank);
  for (const n of ['Tường sơn', 'Rửa xe', 'Sự kiện trên phố', 'Lễ duyệt binh', 'Bệnh viện']) c.check('row ' + n, r.names.includes(n)); c.check('a press goes to the nearest, again: the next', r.ring && r.next); c.check('close and open', r.shut && r.again);
  await g.browser.close(); c.done(g.errors);
})();
