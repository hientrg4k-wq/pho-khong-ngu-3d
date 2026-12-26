// Buồng lái góc nhìn thứ nhất + đồng hồ kim tốc độ (3u-cockpit.js).
// Run: npm run build && node test/cockpit.js [ảnh]
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('cockpit');
  const g = await openGame({ width: 960, height: 540 });
  const shot = process.argv[2];
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = { err: [] };
    const tryR = (k, f) => { try { f(); } catch (e) { res.err.push(k + ': ' + e.message); } };
    G.stars = 0; CHEAT.god = true; const xe = XE.on; XE.on = false;   // the drawn cockpit of the older bodies, seen until the real cars have come (theirs: test/xemoi22.js)
    const v = makeVehicle('sedan', P.x, P.y, 0, { role: 'player' }); v.keep = true; enterCar(v);
    step(10);
    // third person: speedometer yes, cockpit no
    CAM.mode = 0; step(2); tryR('r0', () => { render(); drawOverlay(); });
    res.tp = { ck: CK.drawn, sp: SPEEDO.drawn };
    CAM.mode = 3; step(40); CK.drawn = 0; SPEEDO.drawn = 0;
    tryR('r1', () => { render(); drawOverlay(); });
    const C = ckFor(v);
    res.fp = { ck: CK.drawn, sp: SPEEDO.drawn, base: C && C.base.count, wheel: C && C.wheel.count, needle: C && C.needle.count, pitch: +CAM.pitch.toFixed(2) };
    // needle follows speed
    const a0 = CK.lastAng; v.vf = v.speed = v.d.max * 0.8; v.vx = v.vf; for (let i = 0; i < 30; i++) tryR('r2', () => { drawWorldDynamic(); drawOverlay(); });
    res.needle = [+a0.toFixed(2), +CK.lastAng.toFixed(2), +SPEEDO.lastA.toFixed(2)];
    v.vf = v.speed = v.vx = 0;
    // every vehicle type builds a cockpit without errors (bus, van, sport, suv)
    res.types = {};
    for (const [t, m] of [['bus'], ['van'], ['sport'], ['sedan', 'suv_lx'], ['taxi'], ['police'], ['hatch']]) {
      tryR(t, () => {
        const w = makeVehicle(t, P.x + 80, P.y, 0, m ? { model: m } : {}); const K = ckFor(w); res.types[(m || t)] = !!(K && K.base && K.wheel);
      });
    }
    // moto: none
    tryR('moto', () => { const w = makeVehicle('moto', P.x, P.y + 40, 0, {}); res.moto = ckFor(w); });
    // bus drive view renders
    tryR('bus', () => { const b = makeVehicle('bus', P.x, P.y + 60, 0, { role: 'player' }); b.keep = true; exitCar(true); enterCar(b); step(20); CK.drawn = 0; render(); drawOverlay(); res.busDrawn = CK.drawn; exitCar(true); enterCar(v); step(20); render(); });
    return res;
  });
  console.log(JSON.stringify(r));
  if (shot) {
    await g.page.evaluate(() => { const v = P.car; v.vf = v.speed = 160; v.steer = 0.5; G.clock = 18 * 60; for (let i = 0; i < 3; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } render(); drawOverlay(); });
    await g.page.screenshot({ path: shot });
  }
  c.check('không lỗi', r.err.length === 0, r.err);
  c.check('góc thứ ba: có đồng hồ, không buồng lái', r.tp.sp > 0 && r.tp.ck === 0, r.tp);
  c.check('góc thứ nhất: buồng lái + vô-lăng + 2 kim', r.fp.ck > 0 && r.fp.base === 1 && r.fp.wheel === 1 && r.fp.needle === 2 && r.fp.sp > 0, r.fp);
  c.check('kim chạy theo tốc độ', r.needle[1] > r.needle[0] + 1.5, r.needle);
  c.check('mọi loại xe có buồng lái', Object.values(r.types).every(x => x) && Object.keys(r.types).length === 7, r.types);
  c.check('xe máy không có', r.moto === null, r.moto);
  c.check('xe buýt vẽ được', r.busDrawn > 0, r.busDrawn);
  await g.browser.close(); c.done();
})();
