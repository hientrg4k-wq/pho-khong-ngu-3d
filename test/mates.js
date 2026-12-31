// Teammates, new weapons and the army base: recruit a passer-by, the teammate fetches a weapon
// from an armory by itself, fights zombies, rides in the car, gets helped up; rifle and blades
// hit; soldiers guard the base and come to help on zombie night; walkers find the sea bridges.
// Run: npm run build && node test/mates.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('mates');
  // ---------- normal mode: weapons, recruiting, armory, car, orders ----------
  let g = await openGame({ width: 960, height: 540 });
  let r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    // new weapons in the list, the old pistol renamed
    res.names = ['rifle', 'sword', 'spear', 'machete'].map(k => WEAP[k] && WEAP[k].name).join(',') + ',' + WEAP.pistol.name;
    // a blade, once picked up, is kept for good and cuts what stands in front
    takeItem('sword'); res.sword = P.ammo.sword === Infinity && P.weapon === 'sword';
    const fl = document.getElementById('fireL'); step(2); hudUpdate(1 / 60); res.fireLabel = fl.textContent;
    // recruit: a passer-by standing next to the player, near a city armory
    const A = ARMORIES.find(a => !a.base);
    const s0 = freeSpotNear(A.x, A.y, 220, 320, false); P.x = s0.x; P.y = s0.y; P.vx = P.vy = 0;
    for (let k = vehicles.length - 1; k >= 0; k--) if (dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < 120) removeVehicle(k);
    for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, P.x, P.y) < 60) peds.splice(k, 1);
    clearGangs(); HQ.guard = false; GANG.spawnT = 9999; GANG.cars = 0;
    const ped = spawnPedFree(P.x + 14, P.y); ped.state = 'walk';
    const pedsBefore = peds.length;
    res.cand = recruitCandidate() === ped;
    teamAction();
    res.recruited = mates.length === 1 && peds.length === pedsBefore - 1;
    const m = mates[0]; m.trait = 'xathu';
    res.startArmed = allyArmed(m);
    // unarmed, it decides to fetch a weapon from the armory on its own
    step(30); res.thought = m.state; res.said = m.say;
    step(60 * 14);
    res.armed = m.weapon; res.ammo = m.ammo[m.weapon]; res.armInfo = { weapon: m.weapon, ammo: m.ammo[m.weapon], state: m.state, hp: Math.round(m.hp), said: m.say, d: Math.round(dist(m.x, m.y, A.x, A.y)), goal: m.goal ? (ARMORIES.includes(m.goal) ? 'kho' : m.goal.kind) : null };
    // orders: hold here, then follow again
    // (nobody else close by, or G would recruit them instead of giving an order)
    const clear = R => { for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, P.x, P.y) < R) peds.splice(k, 1); for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car && dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    clear(200); const hx = m.x, hy = m.y;
    teamAction(); step(60 * 2); res.hold = !!m.hold && dist(m.x, m.y, hx, hy) < 40;
    clear(200); teamAction(); res.follow = !m.hold;
    // walk away: the teammate keeps up
    P.vx = P.vy = 0; const tx = P.x, ty = P.y; step(60 * 10); res.followD = Math.round(dist(m.x, m.y, P.x, P.y));
    // riding along: the player gets into a car next to the team
    const v = makeVehicle('sedan', P.x + 30, P.y, 0, { sleep: true, role: 'parked' });
    m.x = v.x - 20; m.y = v.y + 18; enterCar(v); step(30);
    res.inCar = m.inCar === v;
    IN.keys.add('w'); step(60 * 2); IN.keys.clear(); step(60);
    exitCar(true); step(10);
    res.outCar = !m.inCar && Number.isFinite(m.x) && dist(m.x, m.y, P.x, P.y) < 120;
    res.bad = [P, ...mates].filter(e => !Number.isFinite(e.x) || !Number.isFinite(e.y)).length;
    render(); res.glErr = gl.getError();
    return res;
  });
  c.check('vũ khí mới có trong danh sách, súng lục đổi tên', r.names === 'Súng trường,Kiếm,Thương,Đao,Súng ngắn', r.names);
  c.check('nhặt kiếm: giữ luôn, cầm lên tay', r.sword);
  c.check('nút tấn công đổi chữ thành CHÉM', r.fireLabel === 'CHÉM', r.fireLabel);
  c.check('rủ người đứng cạnh làm đồng đội', r.cand && r.recruited);
  c.check('đồng đội mới tay không tự quyết định đi lấy vũ khí', !r.startArmed && r.thought === 'arm', { state: r.thought, said: r.said });
  c.check('đồng đội tự lấy được súng ở kho vũ khí', r.armed !== 'fist' && r.ammo > 0, r.armInfo);
  c.check('lệnh đứng giữ / đi theo', r.hold && r.follow);
  c.check('đồng đội đi theo người chơi', r.followD < 120, { d: r.followD });
  c.check('đồng đội lên xe cùng, xuống xe cùng', r.inCar && r.outCar);
  c.check('không có vị trí NaN, WebGL không lỗi', r.bad === 0 && r.glErr === 0, { bad: r.bad, gl: r.glErr });
  c.done(g.errors); const err1 = g.errors.length;
  await g.browser.close();

  // ---------- zombie night: teammates fight, zombies bite them, the army helps ----------
  g = await openGame({ width: 960, height: 540, mode: 'zombie' });
  r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    ZG.breakT = 9999; ZG.toSpawn = 0; zombies.length = 0; HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999;
    const clear = R => { for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, P.x, P.y) < R) peds.splice(k, 1); for (let k = vehicles.length - 1; k >= 0; k--) if (dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    clear(400);
    // a teammate with a rifle shoots a zombie walking up; the kill counts for the team
    const ped = spawnPedFree(P.x + 14, P.y); ped.state = 'walk'; teamAction();
    const m = mates[0]; allyGive(m, 'rifle'); m.trait = 'xathu';
    const sp = freeSpotNear(P.x, P.y, 200, 260, false);
    const z = spawnZombie(sp.x, sp.y, 'walker'); z.tgt = m; z.tgtT = 99;
    const kills0 = ZG.kills; step(60 * 9);
    res.mateKill = z.state === 'dead' || zombies.indexOf(z) < 0; res.kills = ZG.kills - kills0;
    res.killInfo = { kills: res.kills, z: z.state, zhp: Math.round(z.hp), m: m.state, d: Math.round(dist(m.x, m.y, z.x, z.y)), w: m.weapon, ammo: m.ammo.rifle, mates: mates.length };
    // melee teammate: a machete cuts
    const z2 = spawnZombie(m.x + 20, m.y, 'walker'); m.weapon = 'machete'; m.thinkT = 0; step(60 * 3);
    res.melee = z2.state === 'dead' || z2.hp < 100;
    // zombies go for teammates too, and bite
    m.weapon = 'fist'; m.hold = { x: m.x, y: m.y };
    P.x += 600; const z3 = spawnZombie(m.x + 30, m.y, 'walker');
    const zt = pickZombieTarget(z3); res.zTarget = zt === m; res.ztInfo = zt === P ? 'P' : zt ? (zt.kind || zt.role || 'other') + ' ' + Math.round(dist(zt.x, zt.y, z3.x, z3.y)) : null;
    const hp0 = m.hp; m.inf = false; step(60 * 2); res.bitten = m.hp < hp0 || m.state === 'down';
    zombies.length = 0;
    // knocked down: standing next to them helps them up fast
    hurtAlly(m, 999, 1, 0); res.down = m.state === 'down';
    P.x = m.x + 10; P.y = m.y; P.vx = P.vy = 0; step(60 * 4);
    res.revived = m.state !== 'down';
    // a new blade for the player: a spear reaches further than a fist
    takeItem('spear'); P.weapon = 'spear'; P.a = 0; P.aim = 0;
    const z4 = spawnZombie(P.x + 30, P.y, 'walker'); z4.state = 'stun'; z4.stunT = 5;
    meleeHit(P.x, P.y, 0, WEAP.spear, 'player'); res.spear = z4.hp < 100;
    // rifle from far away
    // (along the northern sea bridge, nothing in the way)
    zombies.length = 0; takeItem('rifle'); P.weapon = 'rifle'; P.x = -60; P.y = CAUSE[0];
    for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k].x < 100 && Math.abs(vehicles[k].y - CAUSE[0]) < 80) removeVehicle(k);
    const z5 = spawnZombie(P.x - 500, P.y, 'walker'); z5.state = 'stun'; z5.stunT = 5;
    let hits = 0; for (let k = 0; k < 4; k++) { shoot(P.x, P.y, Math.PI, WEAP.rifle, 'player'); if (z5.hp < 100) hits++; }
    res.rifle = z5.hp < 100 || z5.state === 'dead';
    zombies.length = 0;
    // the army base: soldiers take their posts when the player comes near
    if (P.car) exitCar(true);
    P.x = BASE.gx; P.y = CAUSE[1]; P.vx = P.vy = 0; step(60);
    const garrison = soldiers.filter(s => s.post);
    res.garrison = garrison.length; res.towers = garrison.filter(s => s.z > 0).length;
    // a zombie outside the west wall: the watchtowers shoot over the wall
    const z6 = spawnZombie(BASE.x0 - 140, BASE.y0 + 200, 'walker'); z6.tgt = null; z6.tgtT = 99; z6.spd = 1;
    step(60 * 6);
    res.towerKill = z6.state === 'dead' || zombies.indexOf(z6) < 0;
    zombies.length = 0;
    // zombie night: each wave a squad comes from the base to help
    startWave(); ZG.toSpawn = 0;
    res.escort = soldiers.filter(s => s.escort).length;
    step(60 * 2);
    res.bad = [P, ...mates, ...soldiers, ...zombies].filter(e => !Number.isFinite(e.x) || !Number.isFinite(e.y)).length;
    // walkers find the sea bridge between the base and the city, both ways
    const walk = (x, y, tx, ty, secs) => { const e = { x, y, a: 0, vx: 0, vy: 0, phase: 0, pathT: 0, pi: 0 }; for (let i = 0; i < 60 * secs; i++) navigate(e, tx, ty, 120, 1 / 60); return e; };
    const bx = BASE.gx, by = BASE.y1 - 120;
    const out = walk(bx, by, CELL, CAUSE[1], 115); res.baseToCity = { x: Math.round(out.x), y: Math.round(out.y), d: Math.round(dist(out.x, out.y, CELL, CAUSE[1])) };
    const inn = walk(400, CAUSE[1] - 300, bx, by, 125); res.cityToBase = { x: Math.round(inn.x), y: Math.round(inn.y), inBase: inBase(inn.x, inn.y) };
    // draw the base
    G.clockLock = 12 * 60; P.x = BASE.gx; P.y = BASE.y1 + 120; P.a = -Math.PI / 2; CAM.yaw = -Math.PI / 2; step(30); render(); res.glErr = gl.getError();
    // a car parked right across the line of fire: the teammate walks to where the shot is clear (no pushing at the car)
    stopZombieNight(); zombies.length = 0; soldiers.length = 0; HQ.guard = false; TURF.on = false; clearGangs(); GANG.spawnT = 9999;
    const n0 = nodes[nearestNode(START.x, START.y)]; P.x = n0.x; P.y = n0.y + 60; cam.x = P.x; cam.y = P.y; clear(500);
    mates.length = 0; const q = makeAlly('mate', n0.x - 50, n0.y, { shirt: '#3a7bd5', pants: '#222', skin: '#e2b48c', hair: '#111', hat: false }, { name: 'Đệ', spd: 132, slot: 0 }); allyGive(q, 'rifle'); q.trait = 'xathu'; q.inf = true; mates.push(q);
    makeVehicle('van', n0.x, n0.y, Math.PI / 2, { role: 'parked', sleep: true });
    const zc = spawnZombie(n0.x + 60, n0.y, 'walker'); zc.spd = 0.1; zc.tgtT = 99; res.shut = !clearShot(q.x, q.y, zc, 'mate');
    let tc = 0; for (; tc < 60 * 8 && zc.state !== 'dead' && zombies.includes(zc); tc++) { step(1); for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k].type !== 'van' || vehicles[k].role !== 'parked') removeVehicle(k); }
    res.carShot = { giây: +(tc / 60).toFixed(1), chết: zc.state === 'dead' || !zombies.includes(zc), hp: Math.round(zc.hp) };
    return res;
  });
  c.check('đồng đội cầm súng trường bắn hạ zombie, tính điểm cho đội', r.mateKill && r.kills >= 1, r.killInfo);
  c.check('có xe chắn giữa: đồng đội đi vòng tới chỗ bắn được', r.shut && r.carShot.chết, { shut: r.shut, ...r.carShot });
  c.check('đồng đội cầm đao chém zombie', r.melee);
  c.check('zombie nhắm vào cả đồng đội và cắn được', r.zTarget && r.bitten, { t: r.zTarget, b: r.bitten, who: r.ztInfo });
  c.check('đồng đội gục, đứng cạnh thì đỡ dậy được', r.down && r.revived);
  c.check('thương đâm tới tầm xa hơn nắm đấm', r.spear);
  c.check('súng trường bắn trúng ở xa 500', r.rifle);
  c.check('căn cứ quân đội có lính gác, có lính trên tháp canh', r.garrison === 24 && r.towers === 4, { garrison: r.garrison, towers: r.towers });
  c.check('lính trên tháp canh bắn zombie bên ngoài tường', r.towerKill);
  c.check('Đêm Zombie: quân đội gửi lính tới yểm trợ mỗi đợt', r.escort >= 2, { escort: r.escort });
  c.check('đi bộ từ căn cứ qua cầu vào thành phố', r.baseToCity.d < 60, r.baseToCity);
  c.check('đi bộ từ thành phố qua cầu, qua cổng vào căn cứ', r.cityToBase.inBase, r.cityToBase);
  c.check('không có vị trí NaN, WebGL không lỗi', r.bad === 0 && r.glErr === 0, { bad: r.bad, gl: r.glErr });
  c.done(g.errors);
  if (err1) process.exitCode = 1;
  await g.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
