// Driving test: nitro (faster, drains, refills), smooth keyboard steering, graphics levels and
// denser traffic on the high level, and how long each game step takes while driving fast.
// Run: npm run build && node test/drive.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('drive');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    // a sports car on a long straight road, away from traffic
    const e = edges.filter(q => !q.land).sort((a, b) => dist(nodes[b.a].x, nodes[b.a].y, nodes[b.b].x, nodes[b.b].y) - dist(nodes[a.a].x, nodes[a.a].y, nodes[a.b].x, nodes[a.b].y))[0];
    const A = nodes[e.a], B = nodes[e.b], ang = Math.atan2(B.y - A.y, B.x - A.x);
    const drive = (boost, secs) => {
      for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k);
      if (P.car) exitCar(true);
      const v = makeVehicle('sport', A.x + Math.cos(ang) * 60, A.y + Math.sin(ang) * 60, ang, { sleep: true, role: 'parked' });
      enterCar(v); P.nitro = 1; IN.keys.clear(); IN.keys.add('w'); if (boost) IN.keys.add('shift');
      let top = 0; for (let i = 0; i < secs * 60; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); top = Math.max(top, v.speed); }
      IN.keys.clear();
      return { top, nitro: P.nitro, boosted: v.boost === true || boost };
    };
    const plain = drive(false, 2.5), nitro = drive(true, 2.5);
    const nitroLeft = nitro.nitro;
    // refill
    IN.keys.clear(); step(120); const refill = P.nitro;
    // steering eases in with a key held
    IN.keys.add('a'); update(1 / 60, 1 / 60); const s1 = P.car.steer; step(30); const s2 = P.car.steer; IN.keys.clear(); step(30); const s3 = P.car.steer;
    // graphics levels
    const levels = {};
    for (const lv of ['low', 'mid', 'high']) { GFX.pick = lv; gfxApply(); levels[lv] = { traffic: gfx().traffic, fog: (updateLighting(), R3.fog[1]) }; }
    // dense traffic on high, timing each step while driving fast
    GFX.pick = 'high'; gfxApply();
    if (P.car) exitCar(true);
    for (let i = 0; i < 400; i++) spawnerTick(true);
    const v = nearestEnterable() || makeVehicle('sport', P.x + 22, P.y, P.a, { sleep: true, role: 'parked' }); enterCar(v);
    let n = 0; for (const t of vehicles) if (t.driver === 'ai' && t.role === 'traffic') n++;
    const times = []; let bad = 0;
    for (let i = 0; i < 60 * 30; i++) {
      IN.keys.clear(); IN.keys.add('w'); if (i % 240 < 60) IN.keys.add('shift'); if (i % 180 < 40) IN.keys.add('d');
      const a = performance.now(); update(1 / 60, 1 / 60); updateCamera(1 / 60); times.push(performance.now() - a);
      if (!Number.isFinite(P.x) || vehicles.some(t => !Number.isFinite(t.x))) bad++;
    }
    IN.keys.clear(); render();
    times.sort((a, b) => a - b);
    return { plain: plain.top, nitro: nitro.top, nitroLeft, refill, s1, s2, s3, levels, traffic: n, bad, p50: times[times.length >> 1], p99: times[Math.floor(times.length * 0.99)], max: times[times.length - 1], glErr: gl.getError() };
  });
  c.check('nitro: chạy nhanh hơn khi không dùng', r.nitro > r.plain * 1.1, { plain: Math.round(r.plain), nitro: Math.round(r.nitro) });
  c.check('nitro: dùng thì hao', r.nitroLeft < 0.5, { left: r.nitroLeft });
  c.check('nitro: thả ra thì nạp lại', r.refill > r.nitroLeft, { refill: r.refill });
  c.check('tay lái bàn phím: bẻ dần, không giật', r.s1 > -0.2 && r.s2 < -0.9 && Math.abs(r.s3) < 0.05, { s1: r.s1, s2: r.s2, s3: r.s3 });
  c.check('đồ họa CAO: đông xe hơn, nhìn xa hơn', r.levels.high.traffic > r.levels.mid.traffic && r.levels.high.fog > r.levels.mid.fog, r.levels);
  c.check('đồ họa CAO: xe trên đường đông hơn mức VỪA', r.traffic > 40, { traffic: r.traffic });
  c.check('lái nhanh giữa đường đông: không có vị trí NaN', r.bad === 0);
  c.check('lái nhanh giữa đường đông: mỗi bước game nhanh', r.p99 < 8, { p50: +r.p50.toFixed(2), p99: +r.p99.toFixed(2), max: +r.max.toFixed(2) });
  c.check('WebGL không lỗi', r.glErr === 0);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
