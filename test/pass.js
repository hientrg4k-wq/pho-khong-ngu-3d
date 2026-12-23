// Riding as a passenger: a teammate drives the player's car (2 in the car, T on foot). Getting in
// by the passenger door, waiting for a destination, driving to the map marker and parking there, taking the wheel back, getting out
// on the passenger side, the van's seats, and no teammate = no ride.
// Run: npm run build && node test/pass.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('pass');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; TURF.on = false; GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; CHEAT.god = true; clearGangs();
    if (P.car) exitCar(true);
    const clear = R => { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car && dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    // a car parked in the lane of a city street, the player on foot beside it
    const n0 = nearestNode(P.x, P.y), A = nodes[n0], B = nodes[A.nb.find(i => !nodes[i].land && !nodes[i].xg) ?? A.nb[0]];
    const ea = Math.atan2(B.y - A.y, B.x - A.x), cx = (A.x + B.x) / 2 - Math.sin(ea) * LANE, cy = (A.y + B.y) / 2 + Math.cos(ea) * LANE;
    P.x = cx + Math.sin(ea) * 40; P.y = cy - Math.cos(ea) * 40; clear(400);
    const car = makeVehicle('sedan', cx, cy, ea, { role: 'parked', sleep: true });
    // ---- no teammate: no ride ----
    passKey(); res.noMate = !P.board && !P.car;
    // ---- a teammate close by: T walks to the passenger door, the teammate takes the wheel ----
    const m = makeAlly('mate', car.x + Math.cos(ea) * 40, car.y + Math.sin(ea) * 40, { shirt: '#3a7bd5', pants: '#222', skin: '#e2b48c', hair: '#111', hat: false }, { name: 'Tuấn', spd: 132 });
    mates.push(m); step(2);
    res.ok = passOk();
    passKey(); res.door = P.board && P.board.pass ? P.board.i : -1;
    for (let k = 0; k < 220 && !P.car; k++) step(1);
    res.in = P.car === car && P.pass && car.driver === 'mate' && m.inCar === car && PASS.m === m;
    // ---- no marker: the teammate waits for one ----
    G.waypoint = null; const x0 = car.x, y0 = car.y, st0 = G.stars;
    step(60 * 3);
    res.wait = Math.round(dist(car.x, car.y, x0, y0)); res.waitHint = computeHint()[0];
    res.follow = dist(P.x, P.y, car.x, car.y) < 1;
    // shooting from the passenger seat still works
    P.ammo.pistol = 30; P.weapon = 'pistol'; res.shoot = canCarAttack();
    // ---- a marker: the driver goes there and parks ----
    let tgt = null;
    for (const nd of nodes) { if (nd.land || nd.xg) continue; const d = dist(nd.x, nd.y, car.x, car.y); if (d > 600 && d < 900) { tgt = nd; break; } }
    G.waypoint = { x: tgt.x, y: tgt.y }; G.gps = null;
    let t = 0; for (; t < 60 * 60 && !PASS.arr; t++) step(1);
    res.noCrime = G.stars === st0;
    res.arrT = Math.round(t / 60); res.arr = PASS.arr; res.arrD = Math.round(dist(car.x, car.y, tgt.x, tgt.y));
    step(60 * 3); res.parked = car.speed < 8;
    // ---- 2 again: the player takes the wheel ----
    const key2 = () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', code: 'Digit2' })); window.dispatchEvent(new KeyboardEvent('keyup', { key: '2', code: 'Digit2' })); };
    key2(); res.swap = !P.pass && car.driver === 'player' && P.car === car && m.inCar === car;
    // ---- 2 at the wheel: the teammate drives again; F while moving: they pull up first, then out ----
    key2(); res.again = P.pass && car.driver === 'mate';
    for (const nd of nodes) { if (nd.land || nd.xg) continue; const d = dist(nd.x, nd.y, car.x, car.y); if (d > 900 && d < 1400) { G.waypoint = { x: nd.x, y: nd.y }; break; } }
    step(60 * 3);
    const moving = car.speed;
    tryAction(); res.stopAsk = PASS.stop === 'out';
    for (let k = 0; k < 60 * 6 && P.car; k++) step(1);
    step(60);
    const ca = Math.cos(car.a), sa = Math.sin(car.a), side = -(P.x - car.x) * sa + (P.y - car.y) * ca;
    res.out = !P.car && !P.pass && !car.driver && m.inCar === null; res.moving = Math.round(moving);
    res.side = Math.round(side);   // > 0: the passenger side (the right), the driver's door is on the left
    // ---- the van: the teammate in the driver's seat, the player in the right front seat ----
    const van = makeVehicle('van', car.x + Math.cos(ea) * 0, car.y, car.a, { role: 'parked', sleep: true });
    van.x = P.x + 60; van.y = P.y; P.car = null; enterCar(van); step(2);
    m.x = van.x + 20; m.y = van.y; m.inCar = null; step(1);
    passKey(); const vr = vanRiders(van);
    res.vanDbg = [!!P.pass, !!P.car, vr.map(q => q.seat), vr[0] && vr[0].look === m.look, !!P.board, !!P.alight, !!m.inCar];
    res.van = P.pass && vr[0].look === m.look && vr[1] && vr[1].look === P.look && vr[1].seat === 2;
    R3.frame++; render(); res.gl = gl.getError();
    // ---- the teammate is gone: the player slides over to the wheel ----
    mates.length = 0; m.inCar = null; step(2);
    res.gone = !P.pass && van.driver === 'player';
    exitCar(true);
    // ---- a motorbike: the teammate rides in front, the player on the back ----
    mates.push(m); m.state = 'idle'; m.hp = m.max; m.inCar = null;
    clear(300);   // (the van just left, or a parked car, must not be the nearer one)
    const bk = makeVehicle('moto', P.x + 30, P.y, van.a, { role: 'parked', sleep: true }); m.x = bk.x + 20; m.y = bk.y; step(1);
    P.x = bk.x + 6; P.y = bk.y; step(1);
    const pv = nearestEnterable(); passKey();
    res.bike = { near: pv === bk, pass: P.pass, car: P.car === bk, drv: bk.driver, back: !!(bk.passenger && bk.passenger.me), rider: bk.rider && bk.rider.look === m.look };
    for (const nd of nodes) { if (nd.land || nd.xg) continue; const d = dist(nd.x, nd.y, bk.x, bk.y); if (d > 500 && d < 900) { G.waypoint = { x: nd.x, y: nd.y }; break; } }
    const bx0 = bk.x, by0 = bk.y; step(60 * 5); res.bike.moved = Math.round(dist(bk.x, bk.y, bx0, by0));
    R3.frame++; render(); res.bike.gl = gl.getError();
    CAM.mode = 3; const fs = fpSeat(bk); res.bike.fpBack = fs[0] < motoRide(bk).x; CAM.mode = 0;
    key2(); for (let k = 0; k < 60 * 6 && P.pass; k++) step(1);
    res.bike.swap = !P.pass && bk.driver === 'player' && !!(bk.passenger && bk.passenger.mate === m);
    exitCar(true); step(2); res.bike.out = !P.car && !bk.passenger && m.inCar === null && peds.every(q => q.look !== m.look);
    return res;
  });
  c.check('không có đàn em: không ngồi ghế phụ được', r.noMate);
  c.check('có đàn em: T đi tới cửa phụ (bên phải), đàn em cầm lái', r.ok && r.door === 1 && r.in, { ok: r.ok, door: r.door, in: r.in });
  c.check('chưa có điểm đến: đàn em đỗ chờ, nhắc chọn điểm đến trên bản đồ', r.wait < 20 && r.follow && /ĐIỂM ĐẾN/.test(r.waitHint), { moved: r.wait, hint: r.waitHint });
  c.check('đàn em lái không tính tội cho anh', r.noCrime);
  c.check('ngồi ghế phụ vẫn bắn được', r.shoot);
  c.check('có điểm đánh dấu: đàn em chở tới nơi rồi đỗ', r.arr && r.arrD < 160 && r.parked, { arr: r.arr, d: r.arrD, giây: r.arrT, parked: r.parked });
  c.check('bấm 2 lần nữa: anh cầm lái lại', r.swap);
  c.check('bấm 2 khi đang lái: sang ghế phụ, đàn em lái tiếp', r.again);
  c.check('F khi xe chạy: đàn em dừng xe rồi anh xuống bên cửa phụ', r.stopAsk && r.out && r.side > 0 && r.moving > 40, { stop: r.stopAsk, out: r.out, side: r.side, sp: r.moving });
  c.check('xe van: đàn em ghế lái, anh ghế phụ bên phải', r.van, r.vanDbg);
  c.check('đàn em không còn: anh tự cầm lái', r.gone);
  c.check('vẽ không lỗi WebGL', r.gl === 0, r.gl);
  const B = r.bike;
  c.check('xe máy: T thì đàn em cầm lái, anh ngồi sau', B.near && B.pass && B.car && B.drv === 'mate' && B.back && B.rider, B);
  c.check('xe máy: đàn em chở anh đi', B.moved > 60, B.moved);
  c.check('xe máy: vẽ không lỗi, góc nhìn thứ nhất ở yên sau', B.gl === 0 && B.fpBack, B);
  c.check('xe máy: 2 thì anh lái, đàn em ra yên sau', B.swap, B);
  c.check('xe máy: xuống xe không sinh người lạ', B.out, B);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
