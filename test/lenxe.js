// Getting in, getting out, taking a vehicle step by step; the helmet (6zzg-lenxe.js)
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('lenxe'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = 'clear'; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999; spawnerTick = () => {};
    const X = ARENA.x0 + 700, Y = ARENA.y0 + 1050, clean = () => { if (P.car) exitCar(true); P.board = P.alight = P.jack = P.sc = null; P.downT = 0; peds.length = vehicles.length = 0; setStars(0); G.fightT = 0; P.vx = P.vy = 0; };
    const put = (t, m, ai) => { clean(); const v = makeVehicle(t, X, Y, 0.4, { model: m }); v.keep = true; if (ai) { v.driver = 'ai'; v.role = 'traffic'; aiInitRoute(v, null, null, 'traffic'); } P.x = X - 4; P.y = Y - 20; step(2); v.vx = v.vy = 0; return v; };
    // a car: hand on the handle, the door, down onto the seat, the door shut
    let v = put('sedan', 'sedan_ki'); tryAction(); let n = 0, open = 0, ride = 0, walk = 0, ik = 0; while (P.board && n++ < 300) { step(1); if (v.dr) open = Math.max(open, v.dr.o[0]); if (P.sc) { if (P.sc.pose === 'ride') ride++; else walk++; ik = Math.max(ik, (P.sc.o.ik || []).filter(q => q.w > 0.3).length); if (!isFinite(P.x + P.sc.y)) o.nan = 1; } }
    o.car = [P.car === v, n / 60, open, ride, walk, ik]; step(60); o.shut = v.dr.o[0]; exitCar(false); n = 0; open = 0; while (P.alight && n++ < 200) { step(1); open = Math.max(open, v.dr.o[0]); } o.out = [n / 60, open, !solidAt(P.x, P.y), !P.car]; render();
    // a motorbike: the leg over, the helmet; off again
    v = put('moto', 'moto_ga'); tryAction(); n = 0; let act = 0; while (P.board && n++ < 300) { step(1); if (P.sc && P.sc.o.act === 'helm') act++; if (n % 30 === 0) render(); } o.bike = [P.car === v, n / 60, act, !!P.helmOn]; exitCar(false); n = 0; while (P.alight && n++ < 200) step(1); o.boff = [n / 60, !!P.helmOn, !P.car];
    // riding off without it: the gas while the helmet is still in the hands
    v = put('moto', 'moto_su'); tryAction(); n = 0; while (P.board && n++ < 300) { if (P.sc && P.sc.o.act === 'helm') { if (P.board.zz) IN.keys.add('w'); P.board.zz = 1; } step(1); } IN.keys.delete('w'); o.bare = [P.car === v, !!P.helmOn, LX.bare]; 
    // the harm of the same fall with and without it
    const fall = h => { clean(); CHEAT.god = false; P.hp = P.maxHp || 100; const h0 = P.hp; P.helmOn = h; P.downT = 1; fpInjure(P, 95); const d = h0 - P.hp; P.hp = h0; P.helmOn = false; P.downT = 0; CHEAT.god = true; return d; }; o.fall = [fall(false), fall(true)];
    // taking a car and a bike from the driver
    const jack = (t, m) => { const v = put(t, m, true); tryAction(); let n = 0, seen = 0, far = 0, thrown = 0; while ((P.jack || P.board) && n++ < 500) { step(1); v.vx = v.vy = 0; const p = P.jack && P.jack.ped; if (p && p.jk) { seen++; far = Math.max(far, dist(p.x, p.y, v.x, v.y)); } if (P.jack && P.jack.thrown) thrown = 1; if (n % 40 === 0) render(); } return [P.car === v, n / 60, seen, far, thrown, v.jacked]; };
    o.jc = jack('sedan', 'mpv_gd'); o.jb = jack('moto', 'moto_su');
    // every kind of vehicle can be boarded and left
    o.all = []; for (const [t, m] of [['hatch', 'hatch_mi'], ['sport', 'sport_v12'], ['sedan', 'pickup_lb'], ['taxi'], ['police'], ['van', 'truck_lc'], ['van', 'van'], ['van', 'truck'], ['bus'], ['moto', 'moto_pk'], ['moto', 'moto_ex'], ['sedan', 'suv_lx']]) { v = put(t, m); if (t === 'bus') { const q = doorSpot(v, 3, 8); P.x = q.x; P.y = q.y; } tryAction(); n = 0; while (P.board && n++ < 300) step(1); const ok = P.car === v; v.vx = v.vy = 0; exitCar(false); n = 0; while (P.alight && n++ < 300) step(1); if (!ok || P.car || P.alight || solidAt(P.x, P.y)) o.all.push([t, m, ok]); }
    clean(); render(); o.gl = gl.getError(); return o;
  });
  const b = (v, lo, hi) => v >= lo && v <= hi;
  c.check('into a car: 1.8–3 s, door open, walking then sitting, hands and feet placed', r.car[0] && b(r.car[1], 1.8, 3) && r.car[2] > 0.9 && r.car[3] > 20 && r.car[4] > 30 && r.car[5] >= 3 && !r.nan, r.car);
  c.check('the door is shut after; out again', r.shut < 0.05 && b(r.out[0], 0.8, 1.6) && r.out[1] > 0.8 && r.out[2] && r.out[3], [r.shut, r.out]);
  c.check('onto a bike with the helmet put on', r.bike[0] && b(r.bike[1], 2.2, 3.3) && r.bike[2] > 50 && r.bike[3], r.bike);
  c.check('off the bike, the helmet taken off', b(r.boff[0], 1.4, 2.2) && !r.boff[1] && r.boff[2], r.boff);
  c.check('riding off at once: no helmet', r.bare[0] && !r.bare[1] && r.bare[2] === 1, r.bare);
  c.check('the helmet takes more than half of the harm of a fall', r.fall[0] > 5 && b(r.fall[1] / r.fall[0], 0.35, 0.55), r.fall);
  c.check('a driver is dragged out of the car and thrown aside', r.jc[0] && b(r.jc[1], 2.4, 4.5) && r.jc[2] > 25 && r.jc[3] > 14 && r.jc[4] && !r.jc[5], r.jc);
  c.check('a rider is pulled off the motorbike', r.jb[0] && b(r.jb[1], 2.8, 5) && r.jb[2] > 20 && r.jb[4], r.jb);
  c.check('every kind of vehicle: in and out', r.all.length === 0, r.all);
  c.check('draws without errors', r.gl === 0, r.gl);
  await g.browser.close(); c.done(g.errors);
})();
