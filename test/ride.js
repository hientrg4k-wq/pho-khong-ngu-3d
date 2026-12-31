// Fighting from vehicles: the player shoots out of the window (or swings a blade from a bike),
// teammates ride along (the one on the back of a bike shows) and fire from the car, and teammates
// left behind take a car of their own and follow the player in it.
// Run: npm run build && node test/ride.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('ride');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; TURF.on = false; GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; CHEAT.god = true; clearGangs();
    const clear = R => { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car && dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    if (P.car) exitCar(true);
    // a hostile crew close by
    const foeAt = (x, y, n) => { const cr = spawnCrew(x, y, GANG_DEFS[0], n || 3); for (const e of cr.members) { e.x = x + rr(-8, 8); e.y = y + rr(-8, 8); allyGive(e, 'pistol'); } cr.hate = 60; return cr; };
    // ---- the player shoots from a car ----
    clear(500);
    const sp = freeSpotNear(P.x, P.y, 0, 10, false) || { x: P.x, y: P.y };
    const car = makeVehicle('sedan', sp.x, sp.y, 0, { role: 'parked', sleep: true }); enterCar(car);
    P.weapon = 'pistol'; P.ammo.pistol = 60; IN.keys.clear();
    const fs = freeSpotNear(car.x, car.y, 110, 150, false), cr = foeAt(fs.x, fs.y);
    res.button = canCarAttack();
    const hp0 = cr.members.reduce((a, e) => a + e.hp, 0), sh0 = G.carShots || 0, am0 = P.ammo.pistol;
    IN.fire = true; step(90); IN.fire = false; step(2);
    res.carShots = (G.carShots || 0) - sh0; res.ammoUsed = am0 - P.ammo.pistol;
    res.hit = cr.members.reduce((a, e) => a + Math.max(0, e.hp), 0) < hp0;
    // fists in a car: nothing
    P.weapon = 'fist'; res.fist = !canCarAttack();
    exitCar(true); clearGangs(); clear(500);
    // ---- a blade from a bike ----
    const bs = freeSpotNear(P.x, P.y, 0, 10, false) || { x: P.x, y: P.y };
    const bike = makeVehicle('moto', bs.x, bs.y, 0, { role: 'parked', sleep: true }); enterCar(bike);
    P.ammo.machete = Infinity; P.weapon = 'machete';
    const cr2 = foeAt(bike.x, bike.y + 16, 1), e2 = cr2.members[0]; e2.x = bike.x; e2.y = bike.y + 16; const h2 = e2.hp;
    res.bladeOk = canCarAttack();
    IN.fire = true; step(20); IN.fire = false;
    res.blade = e2.hp < h2 || e2.state === 'down';
    clearGangs();
    // ---- a teammate on the back of the bike, firing at foes ----
    const m1 = makeAlly('mate', bike.x + 12, bike.y, { shirt: '#3a7bd5', pants: '#222', skin: '#e2b48c', hair: '#111', hat: false }, { name: 'Tuấn', spd: 132 });
    allyGive(m1, 'pistol'); m1.inf = true; mates.push(m1); step(3);
    res.onBike = m1.inCar === bike && !!bike.passenger && bike.passenger.mate === m1;
    clear(500);   // (no parked bikes in the line of fire)
    const fs3 = freeSpotNear(bike.x, bike.y, 120, 160, false), cr3 = foeAt(fs3.x, fs3.y);
    const ms0 = G.mateCarShots || 0; step(60 * 3);
    res.mateShots = (G.mateCarShots || 0) - ms0;
    clearGangs(); mates.length = 0; bike.passenger = null; exitCar(true); clear(500);
    // ---- teammates left behind take a parked car and follow ----
    const b2s = freeSpotNear(P.x, P.y, 0, 10, false) || { x: P.x, y: P.y };
    const bike2 = makeVehicle('moto', b2s.x, b2s.y, 0, { role: 'parked', sleep: true });
    const team = [];
    for (let k = 0; k < 3; k++) { const m = makeAlly('mate', P.x + 30 + k * 12, P.y + 20, { shirt: '#3a7bd5', pants: '#222', skin: '#e2b48c', hair: '#111', hat: false }, { name: 'Đệ ' + k, spd: 132, slot: k }); allyGive(m, 'pistol'); mates.push(m); team.push(m); }
    const ps = freeSpotNear(P.x + 30, P.y + 20, 40, 90, false);
    const parked = makeVehicle('sedan', ps.x, ps.y, 0, { role: 'parked', sleep: true });
    team[0].x = bike2.x + 6; team[0].y = bike2.y + 6; for (let k = 1; k < 3; k++) { team[k].x = ps.x + 20 + k * 8; team[k].y = ps.y + 30; }
    enterCar(bike2); step(2);
    // the player rides off: one on the back, the others go for the parked car
    const had = new Set(vehicles); bike2.x += 600; bike2.vx = bike2.vy = 0; step(60 * 2);
    res.onBack = team.filter(m => m.inCar === bike2).length;
    res.borrowed = RIDE.cars.some(v => (had.has(v) || v.spot) && v !== bike2);
    const rv = () => RIDE.cars.find(v => v.ai) || null;
    for (let i = 0; i < 60 * 12 && !rv(); i++) step(1);
    res.rideGo = !!(rv() && rv().driver === 'ai' && mates.filter(m => m.inCar === rv()).length >= 1);
    // it follows the player's bike
    const R = rv(), d0 = R ? dist(R.x, R.y, bike2.x, bike2.y) : 0; step(60 * 6);
    res.follow = !!R && dist(R.x, R.y, bike2.x, bike2.y) < Math.max(d0 - 40, 140);
    res.followD = [Math.round(d0), R ? Math.round(dist(R.x, R.y, bike2.x, bike2.y)) : -1];
    // drawing everyone in and around the cars
    render(); drawOverlay();
    // the player gets off: the team's car pulls up and they get out
    exitCar(true); if (R) { const s = freeSpotNear(P.x, P.y, 60, 90, false); R.x = s.x; R.y = s.y; R.vx = R.vy = 0; }
    for (const v of RIDE.cars) if (v !== R) { const s = freeSpotNear(P.x, P.y, 60, 110, false); v.x = s.x; v.y = s.y; v.vx = v.vy = 0; }
    for (let i = 0; i < 60 * 12 && RIDE.cars.length; i++) step(1);
    res.out = !RIDE.cars.length && mates.every(m => !m.inCar);
    // ---- nobody parked near: a car of their own turns up for them out of sight ----
    for (const m of mates) { m.x = P.x + 20; m.y = P.y + 20; }
    clear(600); const b3s = freeSpotNear(P.x, P.y, 0, 10, false) || { x: P.x, y: P.y };
    const bike3 = makeVehicle('moto', b3s.x, b3s.y, 0, { role: 'parked', sleep: true }); enterCar(bike3);
    bike3.x += 900; bike3.vx = bike3.vy = 0;
    const noParked = () => { for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v !== P.car && !v.driver && !v.mateCar && dist(v.x, v.y, mates[0].x, mates[0].y) < 400) removeVehicle(k); } };
    for (let i = 0; i < 60 * 9 && !RIDE.cars.length; i++) { if (i % 10 === 0) noParked(); step(1); }
    res.spawned = RIDE.cars.some(v => v.mateCar && mates.some(m => m.inCar === v || m.boardV === v));
    render(); drawOverlay();
    // ---- orders for the team's car: G while driving ----
    if (P.car) exitCar(true); for (const v of RIDE.cars.slice()) rideRelease(v); clearGangs(); clear(800);
    for (const m of mates) { m.inCar = null; m.boardV = null; }
    // a straight open stretch: 450 clear ahead in this lane and the one beside it
    let ls = null;
    for (let k = 0; k < 60 && !ls; k++) {
      const q = roadSpot(P.x, P.y, 0, 1500, 'sedan', false); if (!q) continue;
      const ca = Math.cos(q.a), sa = Math.sin(q.a), ok = [0, 24, -24].filter(o => clearPath(q.x - ca * 120 - sa * o, q.y - sa * 120 + ca * o, q.x + ca * 450 - sa * o, q.y + sa * 450 + ca * o)).length >= 2;
      if (ok) ls = q;
    }
    P.x = ls.x; P.y = ls.y; clear(800);
    const pcar = makeVehicle('sedan', ls.x, ls.y, ls.a, { role: 'parked', sleep: true }); enterCar(pcar); pcar.vx = pcar.vy = 0;
    const fx = ls.x - Math.cos(ls.a) * 90, fy = ls.y - Math.sin(ls.a) * 90;
    const team2 = makeVehicle('sedan', fx, fy, ls.a, { driver: null, role: 'matecar' });
    for (const m of mates) { m.inCar = team2; m.x = team2.x; m.y = team2.y; }
    team2.mateCar = true; team2.cvRole = 'lead'; RIDE.cars.push(team2); RIDE.cmd = 2; rideGo(team2); step(2);
    G.state = 'play'; teamAction(); res.cmd1 = rideCmdKey();
    // HỘ TỐNG (no marker): the front car: the team's car goes past the player's and stays in front
    const fwd = () => (team2.x - pcar.x) * Math.cos(pcar.a) + (team2.y - pcar.y) * Math.sin(pcar.a);
    const f0 = fwd(); for (let i = 0; i < 60 * 10 && fwd() < 20; i++) step(1);
    res.lead = [Math.round(f0), Math.round(fwd()), team2.mode, team2.ai && team2.ai._lim, Math.round(team2.speed), rideCmdKey(), RIDE.cars.length]; res.leadOk = f0 < 0 && fwd() > 20 && team2.mode === 'lead';
    // BÁM SAU, then TẤN CÔNG: after a foe's car, shooting at it
    teamAction(); res.cmd2 = rideCmdKey(); step(30); teamAction(); res.cmd2b = rideCmdKey();
    const es = { x: pcar.x + Math.cos(pcar.a) * 330, y: pcar.y + Math.sin(pcar.a) * 330, a: pcar.a + Math.PI };
    const foe = makeVehicle('sedan', es.x, es.y, es.a, { driver: 'ai', role: 'gangpatrol' });
    foe.hunting = true; foe.keep = true; foe.ai = { kind: 'goto', T: { x: es.x, y: es.y, near: 30 }, via: [], aggr: 0.5, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
    const fh0 = foe.hp, ms1 = G.mateCarShots || 0, ad0 = dist(team2.x, team2.y, foe.x, foe.y);
    let dMin = ad0, seen = false; for (let i = 0; i < 60 * 8; i++) { step(1); dMin = Math.min(dMin, dist(team2.x, team2.y, foe.x, foe.y)); if (RIDE.tgt === foe && team2.mode === 'attack') seen = true; }
    res.atk = { tgt: seen, d0: Math.round(ad0), dMin: Math.round(dMin), shots: (G.mateCarShots || 0) - ms1, hp: [fh0, Math.round(foe.hp)] };
    res.atkOk = seen && dMin < ad0 - 60 && res.atk.shots > 0 && (foe.hp < fh0 || foe.dead);
    // no foe left: back behind the player
    if (vehicles.indexOf(foe) >= 0) removeVehicle(vehicles.indexOf(foe)); step(70); res.noFoe = team2.mode === 'follow';
    // HỘ TỐNG again
    teamAction(); res.cmd3 = rideCmdKey();
    res.gl = R3.gl ? R3.gl.getError() : 0;
    return res;
  });
  c.check('trong xe có súng thì có nút bắn, tay không thì không', r.button && r.fist, { button: r.button, fist: r.fist });
  c.check('anh bắn từ xe: tự nhắm kẻ địch, tốn đạn, trúng người', r.carShots >= 3 && r.ammoUsed >= 3 && r.hit, { shots: r.carShots, ammo: r.ammoUsed, hit: r.hit });
  c.check('anh chém bằng đao từ xe máy', r.bladeOk && r.blade);
  c.check('đàn em ngồi sau xe máy, nhìn thấy được', r.onBike);
  c.check('đàn em bắn từ xe', r.mateShots >= 1, r.mateShots);
  c.check('xe máy hết chỗ: 1 người ngồi sau, số còn lại lấy xe (có xe đỗ gần đó)', r.onBack === 1 && r.borrowed, { onBack: r.onBack, borrowed: r.borrowed });
  c.check('đàn em lên xe rồi tự lái đi', r.rideGo);
  c.check('xe đàn em chạy theo anh', r.follow, r.followD);
  c.check('anh xuống xe: xe đàn em tới, mọi người xuống', r.out);
  c.check('không có xe đỗ gần: xe riêng của đàn em tới đón', r.spawned);
  c.check('G khi lái xe: đổi lệnh xe đàn em (hộ tống → bám sau → tấn công → hộ tống)', r.cmd1 === 'escort' && r.cmd2 === 'follow' && r.cmd2b === 'attack' && r.cmd3 === 'escort', [r.cmd1, r.cmd2, r.cmd2b, r.cmd3]);
  c.check('HỘ TỐNG: xe đi trước vượt lên chạy trước xe anh', r.leadOk, r.lead);
  c.check('TẤN CÔNG: xe đàn em lao vào chặn xe địch, đàn em bắn xe địch', r.atkOk, r.atk);
  c.check('hết địch thì xe đàn em quay về bám sau', r.noFoe);
  c.check('vẽ không lỗi WebGL', !r.gl, r.gl);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
