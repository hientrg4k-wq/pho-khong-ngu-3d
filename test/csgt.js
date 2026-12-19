// Cảnh sát giao thông xe máy trắng ("bồ câu", the user asked): now and then they chase a Trẻ Trâu
// pack that is out cruising, sirens on; the pack runs; a bike they catch up with is pulled over.
// Run: npm run build && node test/csgt.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('csgt');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false;
    BIKERS.spawnT = 9999; G.clockLock = 23 * 60; NZ.enabled = false; G.stars = 0; CSGT.on = true; CSGT.t = 9999; CHEAT.god = true;
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0;
    P.x = 4 * CELL + 30; P.y = 4 * CELL + 200; cam.x = P.x; cam.y = P.y; step(5);
    let p = null; for (let k = 0; k < 20 && !p; k++) p = spawnPack(P.x, P.y, 300, 900, true);
    if (!p) return { pack: false };
    p.harassCD = 9999;
    const nb = p.bikes.length;
    step(60);
    // the police come out
    let ok = false; for (let k = 0; k < 10 && !ok; k++) ok = csgtSpawn(p);
    const u = p.csgt;
    res.spawn = { ok, bikes: u ? u.bikes.length : 0, white: u && u.bikes.every(v => v.type === 'moto' && v.csgt && v.siren && v.rider.helmet === '#f4f5f7' && v.rider.look.shirt === CSGT_LOOK.shirt) };
    if (!u) return res;
    // chase with the camera between them: they close in, the pack runs (taunt/flee)
    let minD = 1e9, ran = false, said = 0, lit = 0;
    for (let i = 0; i < 60 * 30 && CSGT.busts === 0; i++) {
      step(1);
      const L = p.bikes.find(b => b.riders.length);
      if (L && u.bikes.length) { cam.x = (L.x + u.bikes[0].x) / 2; cam.y = (L.y + u.bikes[0].y) / 2; P.x = cam.x; P.y = cam.y; for (const b of p.bikes) minD = Math.min(minD, Math.min(...u.bikes.map(v => dist(v.x, v.y, b.x, b.y)))); }
      if (p.mode === 'taunt' || p.mode === 'flee') ran = true;
      if (u.bikes.some(v => v.sayT > 0 && v.say)) said++;
      if (!CSGT.units.includes(u)) break;
      // the pack gets stuck at a junction now and then: make the last bike slow so a catch can happen

    }
    res.chase = { minD: Math.round(minD), ran, said: said > 0, units: CSGT.n };
    // a pulled-over bike: stopped, hands up, out of the pack, gone later
    // a pack bike slowed down at a junction with a CSGT bike right behind it: pulled over
    for (let tr = 0; tr < 4 && !CSGT.held.length; tr++) {
      if (tr > 0 || !CSGT.units.includes(u) || !BIKERS.packs.includes(p)) { p = null; for (let k = 0; k < 20 && !p; k++) p = spawnPack(P.x, P.y, 300, 900, true); if (p) { p.harassCD = 9999; for (let k = 0; k < 10 && !p.csgt; k++) csgtSpawn(p); } }
      const uu = p && p.csgt, b = p && p.bikes[p.bikes.length - 1], v = uu && uu.bikes[0];
      if (b && v) for (let i = 0; i < 180 && !CSGT.held.length; i++) {
        if (i % 40 === 0) { v.x = b.x - Math.cos(b.a) * 30; v.y = b.y - Math.sin(b.a) * 30; v.a = b.a; v.vx = b.vx; v.vy = b.vy; }
        b.vx *= 0.9; b.vy *= 0.9; b.vf *= 0.9; cam.x = b.x; cam.y = b.y; P.x = b.x + 60; P.y = b.y; step(1);
      }
    }
    const h = CSGT.held[0];
    res.bust = { busts: CSGT.busts, hands: !!(h && h.v.shot && h.v.shot.act === 'hands'), outOfPack: !!(h && !p.bikes.includes(h.v)), packLeft: p.bikes.length, nb };
    if (h) {
      step(240); res.bust.stopped = Math.round(Math.hypot(h.v.vx, h.v.vy));
      cam.x = h.v.x + 3000; cam.y = h.v.y; P.x = cam.x; P.y = cam.y; step(60 * 12);
      res.bust.removed = !vehicles.includes(h.v) && !CSGT.held.includes(h); res.bust.riders = (h.v.riders || []).every(e => e.gone);
    }
    // after the chase they ride off and are removed once out of sight
    CSGT.units.forEach(q => q.t = 0); step(30);
    cam.x += 3000; P.x = cam.x; step(60 * 30);
    res.end = { units: CSGT.units.length, gone: CSGT.gone.length, left: vehicles.filter(v => v.csgt).length };
    return res;
  });
  c.check('tốp Trẻ Trâu và 2 xe CSGT trắng xuất hiện (còi, áo vàng, mũ trắng)', r.spawn && r.spawn.ok && r.spawn.bikes === 2 && r.spawn.white, r.spawn || r);
  c.check('CSGT đuổi sát tốp, tốp bỏ chạy, CSGT hô dừng xe', r.chase && r.chase.minD < 200 && r.chase.ran && r.chase.said, r.chase);
  c.check('bắt được một xe: dừng lại, giơ tay, tách khỏi tốp, sau đó bị đưa đi', r.bust && r.bust.busts >= 1 && r.bust.hands && r.bust.outOfPack && r.bust.stopped < 30 && r.bust.removed, r.bust);
  c.check('hết vụ đuổi: CSGT chạy đi và biến mất khi khuất', r.end && r.end.units === 0 && r.end.left === 0, r.end);
  c.check('không có lỗi JavaScript', g.errors.length === 0, g.errors.slice(0, 3));
  await g.browser.close();
  c.done(g.errors);
})();
