// The graphics stage: water, corner shade and sun shafts, sharp surface pictures, new houses, vehicles, accessories; the data files
const { openGame, checker } = require('./lib.js'); const fs = require('fs'), path = require('path');
(async () => {
  const c = checker('dohoa'), D = path.join(__dirname, '../dist'), html = fs.readFileSync(path.join(D, 'index.html'), 'utf8'), src = [...html.matchAll(/data\/[\w.-]+\.js/g)].map(m => m[0]), have = fs.readdirSync(path.join(D, 'data')).map(f => 'data/' + f);
  c.check('the page and its data files belong together', src.length >= 10 && have.every(f => src.includes(f)) && src.every(f => have.includes(f)) && html.length < 16e6, have.length + ' files');
  const g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(async () => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, px = (x, y) => { const b = new Uint8Array(4 * 64); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(Math.round(x * CW) - 4, Math.round(y * CH) - 4, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, b); let s = [0, 0, 0]; for (let i = 0; i < 64; i++) for (let k = 0; k < 3; k++) s[k] += b[i * 4 + k] / 64; return s; };
    G.state = 'play'; CHEAT.god = true; TET.on = false; clearGangs(); GANG.spawnT = 9999; BIKERS.on = false; WEATHER.lock = 'clear'; G.clockLock = 15 * 60; if (P.car) exitCar(true);
    GFX.pick = 'high'; gfxApply(); P.x = 100; P.y = 9950; step(20); const look = (e, t) => { CAM.eye = e; CAM.tgt = t; for (let i = 0; i < 3; i++) render(); };
    look([-30, 14, 9990], [-300, -2, 9900]); res.sea = [FX.ok, !!FX.depth, FX.ran, FX.shaded, gl.getError()]; const a = px(0.5, 0.45); res.seaCol = a;
    GFX.pick = 'low'; gfxApply(); look([-30, 14, 9990], [-300, -2, 9900]); res.low = [fxDeep(), gl.getError()]; GFX.pick = 'mid'; gfxApply(); look([-30, 14, 9990], [-300, -2, 9900]); res.mid = [fxDeep(), FX.shaded, gl.getError()];
    // houses
    const n = Object.keys(NM_MAKE); res.houses = n.map(k => (KH.by[k] || { list: [] }).list.length); res.size = n.map(k => { const q = kitData(k); return [q.size[0], q.mn[1], q.I.length / 3]; });
    // vehicles: built, driven, saved to the garage
    P.x = START.x; P.y = START.y; step(5); res.cars = ['pickup', 'truck', 'truck_mui', 'truck_ben'].map((m, i) => { const v = makeVehicle(i ? 'van' : 'sedan', START.x + 40 + i * 40, START.y, 0, { role: 'parked', sleep: true, model: m }), V = VM[m]; const d = [v.model, V && V.doors.length, V && V.wl.length, !!(V && V.seats), vehLabel(v)]; removeVehicle(vehicles.indexOf(v)); return d; });
    let k = 0; for (let i = 0; i < 4000; i++) { const t = newTraffic('sedan'); if (t) k++; } res.traffic = k / 4000; res.moto = newTraffic('moto');
    { const v = makeVehicle('van', START.x, START.y + 20, 0, { model: 'truck_ben', color: '#2457a6' }); v.role = 'player'; v.driver = 'player'; P.car = v; IN.keys.add('w'); const x0 = v.x; step(90); IN.keys.delete('w'); res.drive = [Math.round(v.x - x0), v.d.L]; CAM.mode = 3; step(3); render(); CAM.mode = 0; exitCar(true); }
    // people
    const L = []; for (let i = 0; i < 200; i++) L.push(pkOf({}, 7919 * i + 13, i & 1)); res.pk = [L.filter(o => o.h.length).length, L.filter(o => o.b).length, L.filter(o => o.n).length]; const lk = { shirt: '#fff' }; res.same = pkOf(lk, 5, 0) === pkOf(lk, 99, 0); step(30); render(); res.err = gl.getError();
    // the panels of an áo dài hang from the hips
    res.ao = PM.aoPanel ? 1 : 0;
    // sharp pictures
    GFX.pick = 'high'; gfxApply(); return res;
  });
  const hd = await g.page.waitForFunction(() => { if (typeof DETHD_DATA === 'undefined') BOOT.more('texhd'); detSharp(); return DET.hd === 2 && [gl.getError(), DETHD_DATA.length]; }, null, { timeout: 60000, polling: 300 }).then(h => h.jsonValue(), e => String(e).slice(0, 90));
  c.check('high: depth picture, the new water, corner shade, no GL error', r.sea[0] && r.sea[1] && r.sea[2] && r.sea[3] && r.sea[4] === 0, JSON.stringify([r.sea, r.seaCol.map(Math.round)]));
  c.check('low keeps the light path, mid has the effects', !r.low[0] && r.low[1] === 0 && r.mid[0] && r.mid[1] && r.mid[2] === 0, JSON.stringify([r.low, r.mid]));
  c.check('eight new kinds of house, all of them on the map', r.houses.length === 8 && r.houses.every(q => q > 0) && r.size.every(q => q[0] > 4.3 && q[0] < 5 && q[1] === 0 && q[2] < 2600), JSON.stringify([r.houses, r.size.map(q => q[2])]));
  c.check('pickup and three trucks: doors, wheels, seats, a name', r.cars.every((q, i) => q[1] >= 2 && q[2] === 4 && q[3] && /bán tải|Xe tải/.test(q[4])), JSON.stringify(r.cars));
  c.check('some of the traffic is trucks; motorbikes stay', r.traffic > 0.15 && r.traffic < 0.27 && r.moto === null, r.traffic);
  c.check('a truck drives', r.drive[0] > 40 && r.drive[1] === 62, JSON.stringify(r.drive));
  c.check('people carry different things, always the same for one person', r.pk[0] > 50 && r.pk[0] < 150 && r.pk[1] > 25 && r.pk[2] > 25 && r.same && r.err === 0, JSON.stringify(r.pk));
  c.check('the sharp surface pictures swap in', Array.isArray(hd) && hd[0] === 0 && hd[1] === 16, JSON.stringify(hd));
  c.done(g.errors); await g.browser.close();
})();
