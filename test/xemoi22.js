// The 36 real vehicle models: built, drawn, sold, seats and eyes of every place (3z2-xethat.js)
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('xemoi22'), g = await openGame({ width: 480, height: 320 });
  await g.page.waitForFunction(() => typeof XED !== 'undefined' || (xeTick(), false), null, { timeout: 30000 });
  await g.page.evaluate(() => { G.state = 'play'; for (const k in XED) if (k !== 'noithat') xeGet(k); for (let i = 0; i < 80; i++) xeTick(); });
  await g.page.waitForTimeout(1500);
  const r = await g.page.evaluate(() => {
    const o = { bad: [], cab: [], draw: [], shop: [] }, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    setStars(0); clearGangs(); BIKERS.on = false; CHEAT.god = true; G.clockLock = 700; WEATHER.lock = 'clear'; if (P.car) exitCar(true); spawnerTick = () => {}; peds.length = vehicles.length = 0;
    const T = k => /^moto/.test(k) ? 'moto' : /^sport/.test(k) ? 'sport' : /^hatch/.test(k) ? 'hatch' : /^truck|^van/.test(k) ? 'van' : /^bus/.test(k) ? 'bus' : /^police/.test(k) ? 'police' : /^taxi/.test(k) ? 'taxi' : 'sedan';
    const X = ARENA.x0 + 700, Y = ARENA.y0 + 1050, ks = Object.keys(XED).filter(k => k !== 'noithat'); o.n = ks.length;
    for (const k of ks) {
      const M = xeGet(k); if (!M || !M.ok) { o.bad.push(k); continue; } vehicles.length = 0; const v = makeVehicle(T(k), X, Y, 0, { model: k }); v.keep = true; P.x = X; P.y = Y - 30; const n0 = XE.drawn; cam.x = X; cam.y = Y;
      enterCar(v); CAM.mode = 3; step(3); render(); if (gl.getError()) o.draw.push(k);
      if (T(k) !== 'moto') { const C = xeCab(v), L = v.d.L / 2, W = v.d.W / 2; if (!C) o.cab.push(k); else for (let s = 0; s <= seatMax(v); s++) { const e = xeEye(v, s); if (Math.abs(e[0]) > L || Math.abs(e[2]) > W || e[1] < 8 || e[1] > C.roof || (s === 0 && e[2] > 0) || (s === 1 && e[2] < 0) || (s > 1 && e[0] > C.eye[0] - 4)) o.cab.push([k, s, e]); } }
      exitCar(true); P.alight = null;
    }
    CAM.mode = 0; for (const q of CAR_SHOP) { if (!(VMODELS[q.type] || []).includes(q.model) && !VDEF[q.model] && !(VM[q.model] || xeGet(q.model))) o.shop.push(q.model); }
    o.sold = CAR_SHOP.filter(q => XED[q.model]).length; o.street = {}; for (let i = 0; i < 1500; i++) for (const t of ['moto', 'sedan', 'hatch', 'sport']) { const m = vehModel(t, i); if (XED[m]) o.street[m] = 1; } o.street = Object.keys(o.street).length;
    return o;
  });
  c.check('all 36 are built', r.n === 36 && r.bad.length === 0, [r.n, r.bad]);
  c.check('drawn from the driver\'s seat without errors', r.draw.length === 0, r.draw);
  c.check('eyes of every seat inside the cabin', r.cab.length === 0, r.cab);
  const w = await g.page.evaluate(() => { const o = []; for (const t of ['hatch', 'sedan', 'taxi', 'sport', 'police']) for (const m of VMODELS[t] || [t]) { const X = xeGet(XE.alias[m] || m), v = makeVehicle(t, 0, 0, 0, { model: m }); removeVehicle(vehicles.indexOf(v)); if (X) o.push([m, v.d.W, +(X.bb[5] - X.bb[2]).toFixed(1), v.d.L, +(X.bb[3] - X.bb[0]).toFixed(1), v.d.tw]); } return o; });
  c.check('what is bumped into is the car that is seen (mirrors stick out a little), not a wider box', w.length > 12 && w.every(q => q[2] - q[1] > -0.8 && q[2] - q[1] < 2.6 && Math.abs(q[4] - q[3]) < 0.6 && q[5] >= 20), w.filter(q => !(q[2] - q[1] > -0.8 && q[2] - q[1] < 2.6 && Math.abs(q[4] - q[3]) < 0.6)));
  c.check('in the shop and in the streets', r.shop.length === 0 && r.sold >= 16 && r.street >= 14, [r.shop, r.sold, r.street]);
  await g.browser.close(); c.done(g.errors);
})();
