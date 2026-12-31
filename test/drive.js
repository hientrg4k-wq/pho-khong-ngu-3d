// Driving test: nitro (faster, drains, refills), smooth keyboard steering, graphics levels and
// denser traffic on the high level, how long each game step takes while driving fast, and the
// handling: drift state machine, driving aids, centre of gravity, suspension, wheels, fixed steps.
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
      enterCar(v); P.nitro = 1; IN.keys.clear(); IN.codes.clear(); IN.keys.add('w'); if (boost) { IN.keys.add('shift'); IN.codes.add('ShiftLeft'); }
      let top = 0; for (let i = 0; i < secs * 60; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); top = Math.max(top, v.speed); }
      IN.keys.clear(); IN.codes.clear();
      return { top, nitro: P.nitro, boosted: v.boost === true || boost };
    };
    const plain = drive(false, 2.5), nitro = drive(true, 2.5);
    const nitroLeft = nitro.nitro;
    // refill
    IN.keys.clear(); IN.codes.clear(); step(120); const refill = P.nitro;
    // steering eases in with a key held
    IN.keys.add('a'); update(1 / 60, 1 / 60); const s1 = P.car.steer; step(30); const s2 = P.car.steer; IN.keys.clear(); IN.codes.clear(); step(30); const s3 = P.car.steer;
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
      IN.keys.clear(); IN.codes.clear(); IN.keys.add('w'); if (i % 240 < 60) { IN.keys.add('shift'); IN.codes.add('ShiftLeft'); } if (i % 180 < 40) IN.keys.add('d');
      const a = performance.now(); update(1 / 60, 1 / 60); updateCamera(1 / 60); times.push(performance.now() - a);
      if (!Number.isFinite(P.x) || vehicles.some(t => !Number.isFinite(t.x))) bad++;
    }
    IN.keys.clear(); IN.codes.clear(); render();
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

  // handling: drift state machine, driving aids, centre of gravity, suspension, wheels, fixed physics steps
  const h = await g.page.evaluate(() => {
    const out = {};
    for (let i = 0; i < 600; i++) update(1 / 60, 1 / 60);   // a car wrecked in the busy drive above: let the respawn pass first
    // an empty road: traffic and passers-by would get in the way of these checks at random
    const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k); peds.length = 0; update(dt, dt); updateCamera(dt); } };
    // a long road inside the city, away from its edge (off-road there is grass, with less grip)
    const inner = n => n.x > CELL && n.x < SPAN - CELL && n.y > CELL && n.y < SPAN - CELL;
    const e = edges.filter(q => !q.land && !q.bridge && inner(nodes[q.a]) && inner(nodes[q.b]) && [0.1, 0.3, 0.5, 0.7, 0.9].every(t => !elevTop(lerp(nodes[q.a].x, nodes[q.b].x, t), lerp(nodes[q.a].y, nodes[q.b].y, t)))).sort((a, b) => dist(nodes[b.a].x, nodes[b.a].y, nodes[b.b].x, nodes[b.b].y) - dist(nodes[a.a].x, nodes[a.a].y, nodes[a.b].x, nodes[a.b].y))[0];
    const A = nodes[e.a], B = nodes[e.b], ang = Math.atan2(B.y - A.y, B.x - A.x);
    // walls off: these checks are about the tyres, not about hitting buildings
    const qs = querySolids, qc = queryCircs; querySolids = () => []; queryCircs = () => [];
    const fresh = (type, model) => {
      for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k);
      if (P.car) exitCar(true);
      const v = makeVehicle(type, A.x + Math.cos(ang) * 60, A.y + Math.sin(ang) * 60, ang, { sleep: true, role: 'parked', model });
      enterCar(v); IN.keys.clear(); IN.codes.clear(); return v;
    };
    const keys = (...k) => { IN.keys.clear(); IN.codes.clear(); for (const x of k) IN.keys.add(x); };
    const beta = v => Math.abs(wrapAng(v.a - Math.atan2(v.vy, v.vx)));
    // grip: at top speed the turn is limited by the tyres, more on DỄ than on THỰC TẾ
    const turn = {};
    for (const pick of ['easy', 'mid', 'real']) { DRIVE.pick = pick; const v = fresh('sport', 'sport'); keys('w'); step(150); keys('w', 'd'); let w = 0; for (let i = 0; i < 60; i++) { step(1); w = Math.max(w, Math.abs(v.w)); } turn[pick] = +w.toFixed(2); }
    out.turn = turn;
    // handbrake drift: slides at an angle, counter-steering ends it, the points refill nitro
    DRIVE.pick = 'mid';
    let v = fresh('sport', 'sport'); keys('w'); step(150); P.nitro = 0;
    keys('w', 'd', ' '); step(10); keys('w', 'd'); step(50);
    out.drift = { s: v.dst.s, beta: +beta(v).toFixed(2), pts: Math.round(v.dst.pts) };
    keys('w', 'a'); let ended = -1; for (let i = 0; i < 120 && ended < 0; i++) { step(1); if (v.dst.s === 'grip') ended = i; }
    step(30); out.drift.ended = ended; out.drift.after = +beta(v).toFixed(2); out.drift.nitro = +P.nitro.toFixed(2);
    // brake tap while steering starts a drift in a front-drive sedan too
    v = fresh('sedan', 'sedan'); keys('w'); step(150); keys('s', 'a'); step(12); keys('w', 'a'); step(20); out.tap = v.dst.s;
    // THỰC TẾ: too much power in a rear-drive drift spins the car
    DRIVE.pick = 'real'; v = fresh('sport', 'sport'); keys('w'); step(150); keys('w', 'd', ' '); step(10); keys('w', 'd'); let spun = false; for (let i = 0; i < 150; i++) { step(1); if (v.spinT > 0) spun = true; } out.spin = spun;
    // centre of gravity: a tall van thrown into a slide rolls over without stability control, not with it
    const van = pick => { DRIVE.pick = pick; const v = fresh('van'); keys('w'); step(200); keys('w', 'd', ' '); step(8); keys('w', 'd'); let f = false, tip = 0; for (let i = 0; i < 150; i++) { step(1); tip = Math.max(tip, v.tip); if (v.flip || v.upside) f = true; } return { flip: f, tip: +tip.toFixed(2) }; };
    out.vanReal = van('real'); out.vanMid = van('mid');
    DRIVE.pick = 'mid';
    // suspension: squats under power, dives under braking
    v = fresh('sedan', 'sedan'); keys('w'); let sq = 0; for (let i = 0; i < 60; i++) { step(1); sq = Math.max(sq, v.sus.p); } keys('s'); let dv = 0; for (let i = 0; i < 40; i++) { step(1); dv = Math.min(dv, v.sus.p); }
    out.sus = { squat: +sq.toFixed(3), dive: +dv.toFixed(3) };
    // fixed physics steps: the same drive at 60 and at 144 frames a second ends in the same place
    // (other traffic cleared every frame, so nothing gets in the way)
    const solo = (n, dt) => { for (let i = 0; i < n; i++) { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k); update(dt, dt); updateCamera(dt); } };
    const run = fps => { const v = fresh('sedan', 'sedan'); keys('w'); solo(fps * 2, 1 / fps); keys('w', 'd'); solo(fps, 1 / fps); return [v.x, v.y, v.a]; };
    const p60 = run(60), p144 = run(144);
    out.fps = { gap: +Math.hypot(p60[0] - p144[0], p60[1] - p144[1]).toFixed(1), da: +Math.abs(wrapAng(p60[2] - p144[2])).toFixed(3) };
    querySolids = qs; queryCircs = qc;
    // wheels are drawn as their own meshes
    IN.keys.clear(); IN.codes.clear(); render(); { const X = xeOf(P.car); out.wheels = X && X.p.wheel0 ? X.p.wheel0.count + (X.p.wheel1 ? X.p.wheel1.count : 0) : VM[P.car.model].wheel ? VM[P.car.model].wheel.count : -1; }
    return out;
  });
  c.check('bám đường: ở tốc độ cao cua bị giới hạn bởi lốp (DỄ > CÂN BẰNG > THỰC TẾ)', h.turn.easy > h.turn.mid && h.turn.mid > h.turn.real && h.turn.easy < 1.2, h.turn);
  c.check('drift bằng phanh tay: xe trượt nghiêng, có điểm', h.drift.s === 'drift' && h.drift.beta > 0.35 && h.drift.pts > 10, h.drift);
  c.check('drift: bẻ ngược lái thì thoát drift, xe thẳng lại, được nitro', h.drift.ended >= 0 && h.drift.after < 0.1 && h.drift.nitro > 0, h.drift);
  c.check('drift: chạm phanh khi đang bẻ lái (xe dẫn động cầu trước)', h.tap === 'drift', { tap: h.tap });
  c.check('THỰC TẾ: quá ga khi drift xe cầu sau thì xoay vòng', h.spin === true);
  c.check('trọng tâm: xe 16 chỗ ôm cua gắt bị lật khi không có hỗ trợ', h.vanReal.flip && h.vanReal.tip > 0.5, h.vanReal);
  c.check('trọng tâm: có hỗ trợ cân bằng thì không lật', !h.vanMid.flip, h.vanMid);
  c.check('hệ thống treo: đạp ga xe ngóc lên, phanh xe chúi xuống', h.sus.squat > 0.01 && h.sus.dive < -0.02, h.sus);
  c.check('bước vật lý cố định: 60 và 144 khung hình/giây chạy giống nhau', h.fps.gap < 6 && h.fps.da < 0.03, h.fps);
  c.check('bánh xe vẽ riêng (quay, bẻ lái)', h.wheels >= 4, { wheels: h.wheels });
  // touch stick on a big phone held sideways (6.9-inch class: 956 x 440 CSS px)
  await g.page.setViewportSize({ width: 956, height: 440 });
  const t = await g.page.evaluate(() => {
    resize();
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k);
    if (P.car) exitCar(true);
    const e = edges.filter(q => !q.land)[3], A = nodes[e.a], B = nodes[e.b], ang = Math.atan2(B.y - A.y, B.x - A.x);
    const v = makeVehicle('sedan', A.x + Math.cos(ang) * 60, A.y + Math.sin(ang) * 60, ang, { sleep: true, role: 'parked' });
    enterCar(v); IN.keys.clear(); IN.codes.clear();
    const R = joyR(), stick = (dx, dy) => { IN.joy.on = true; IN.joy.ox = 300; IN.joy.oy = 300; IN.joy.x = 300 + dx; IN.joy.y = 300 + dy; };
    stick(5, -3); step(10); const tiny = { st: v.steer, thr: v.throttle };
    stick(R, 0); step(1); const s1 = v.steer; step(40); const side = { st: v.steer, thr: v.throttle, speed: v.speed };
    stick(0, -R); step(60); stick(0, R); step(2); const back = v.throttle;
    IN.joy.on = false; step(30); const free = { st: v.steer, thr: v.throttle };
    // separate touch controls: GA pedal + PHẢI on the steering pad, then PHANH to stop and reverse
    v.x = A.x + Math.cos(ang) * 60; v.y = A.y + Math.sin(ang) * 60; v.a = ang; v.vx = v.vy = v.vf = 0; v.steer = 0;
    // nothing else on the road nearby (a passing car behind would stop the reversing)
    for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== v && dist(vehicles[k].x, vehicles[k].y, v.x, v.y) < 400) removeVehicle(k);
    for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, v.x, v.y) < 400) peds.splice(k, 1);
    clearGangs(); GANG.spawnT = 9999; GANG.cars = 0;
    const v0 = v.speed; IN.gas = true; IN.steerR = true; step(1); const pd1 = v.steer; step(50);
    const ped = { st1: pd1, st: v.steer, thr: v.throttle, v0, speed: v.speed };
    IN.gas = false; IN.steerR = false; IN.rev = true; ped.rev = 0; for (let q = 0; q < 150; q++) { step(1); ped.rev = Math.min(ped.rev, v.vf); } IN.rev = false; step(30); ped.free = v.steer;
    const f = { vf: 520, steer: 0 }; for (let i = 0; i < 60; i++) joyDrive3(f, { jr: R, sjx: R, sjy: 0 }, 1 / 60);
    const fl = { vf: 20, steer: 0 }; for (let i = 0; i < 60; i++) joyDrive3(fl, { jr: R, sjx: R, sjy: 0 }, 1 / 60);
    exitCar(true);
    return { R, tiny, s1, side, back, free, ped, fast: f.steer, slow: fl.steer, gfxPhone: typeof PHONE_HI };
  });
  c.check('cần lái điện thoại 6,9 inch: bán kính lớn hơn (≈66 px)', t.R > 60 && t.R < 72, { R: t.R });
  c.check('cần lái: chạm nhẹ ở giữa không bẻ lái, không ga', t.tiny.st === 0 && t.tiny.thr === 0, t.tiny);
  c.check('cần lái: bẻ lái dần, không giật', t.s1 > 0 && t.s1 < 0.3 && t.side.st > 0.85, { s1: t.s1, st: t.side.st });
  c.check('cần lái: gạt hết sang ngang vẫn giữ ga (xe chạy)', t.side.thr === 1 && t.side.speed > 20, t.side);
  c.check('cần lái: kéo xuống thì phanh/lùi', t.back < -0.9, { back: t.back });
  c.check('cần lái: thả tay thì tay lái về giữa', Math.abs(t.free.st) < 0.05 && t.free.thr === 0, t.free);
  c.check('nút GA + PHẢI: xe chạy, tay lái bẻ dần sang phải', t.ped.st1 > 0 && t.ped.st1 < 0.2 && t.ped.st > 0.6 && t.ped.thr === 1 && t.ped.speed > 60, t.ped);
  c.check('nút PHANH: phanh rồi lùi; thả nút thì tay lái về giữa', t.ped.rev < -5 && Math.abs(t.ped.free) < 0.05, t.ped);
  c.check('cần lái: chạy nhanh thì bẻ lái ít hơn', t.fast < 0.7 && t.slow > 0.95, { fast: t.fast, slow: t.slow });
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
