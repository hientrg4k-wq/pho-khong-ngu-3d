// Zombies in the normal game and Zombie Night extras: no zombies by day, at night a horde now
// and then (switchable in the pause menu), dawn burns them; gunshots draw zombies in;
// on Zombie Night supply crates drop by parachute and barricades hold zombies back.
// Run: npm run build && node test/night.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('night');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const alive = () => zombies.filter(z => z.state !== 'dead').length;
    const keep = Math.random;
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999;
    setNightZombies(true);
    // by day: nothing, even when the timer runs out; a zombie left over burns
    G.clockLock = 12 * 60; NZ.nextT = 0; step(5);
    res.day = alive();
    spawnZombie(P.x + 300, P.y, 'walker'); step(3); res.dayBurn = alive();
    // at night: a horde turns up out of sight
    G.clockLock = 22 * 60; step(2); zombies.length = 0;
    NZ.nextT = 0; { const rnd = mulberry32(5); Math.random = () => 0.36 + rnd() * 0.6; } step(1); Math.random = keep;
    res.night = alive();
    res.away = zombies.every(z => dist(z.x, z.y, P.x, P.y) > 400);
    step(60); res.stay = alive();
    // the pause-menu switch clears them
    $('pZombie').click(); step(1);
    res.off = { n: alive(), label: $('pZombie').textContent };
    $('pZombie').click(); res.on = $('pZombie').textContent;
    // a gunshot: a zombie that did not know about the player comes toward the sound
    zombies.length = 0; NZ.nextT = 999; peds.length = 0; HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; mates.length = 0;
    let s = null; for (let k = 0; k < 20 && !s; k++) s = freeSpotNear(P.x, P.y, 600, 700, false);
    if (!s) s = { x: P.x + 650, y: P.y };
    P.crouch = true;   // (at night they see far: 6zzt-zombiedem.js)
    const z = spawnZombie(s.x, s.y, 'walker'); z.roam = true;
    step(30); const d0 = dist(z.x, z.y, P.x, P.y), noTarget = z.tgt !== P;
    P.car = null; shoot(P.x, P.y, 0, WEAP.pistol, 'player');
    res.heard = z.heardT > 0;
    for (let i = 0; i < 480; i++) { peds.length = 0; step(1); } res.closer = { d0: Math.round(d0), d1: Math.round(dist(z.x, z.y, P.x, P.y)), noTarget, hunts: z.tgt === P, st: z.state, hp: Math.round(z.hp), heard: Math.round(z.heardT * 10) / 10, tgt: z.tgt ? (z.tgt.kind || z.tgt.role || 'x') : null, gone: zombies.indexOf(z) < 0 };
    // killing one pays a little
    const zk = z.state === 'dead' ? spawnZombie(P.x + 200, P.y, 'walker') : z; const m0 = G.money; hurtZombie(zk, 999, 1, 0, true); res.pay = G.money - m0;
    render(); res.gl1 = gl.getError();
    // Zombie Night: a supply crate on a parachute
    zombies.length = 0; G.clockLock = null;
    startZombieNight(); ZG.breakT = 999; ZG.wave = 1;
    const dr = airDrop(); res.drop = !!dr && dr.h > 100;
    for (let i = 0; i < 60 * 12 && !dr.landed; i++) step(1);
    res.landed = dr.landed;
    P.armor = 0; P.hp = 50; P.x = dr.x; P.y = dr.y; step(2);
    res.opened = DROPS.indexOf(dr) < 0 && P.armor >= 60 && P.hp >= 90;
    // a barricade: a zombie walking at it is held back and smashes it in time
    step(1); res.bars0 = ZG.bars;
    P.a = 0; placeBarricade(); res.bars1 = ZG.bars; res.placed = BARS.length;
    const b = BARS[0];
    const zz = spawnZombie(b.x + 60, b.y, 'walker'); zz.tgt = P; zz.tgtT = 99;
    // held: it never gets round to the player standing just behind the planks
    // (no traffic: a car driving through smashes a barricade)
    const noCars = () => { for (let k = vehicles.length - 1; k >= 0; k--) if (dist(vehicles[k].x, vehicles[k].y, b.x, b.y) < 300) removeVehicle(k); };
    let minD = 1e9; for (let i = 0; i < 60 * 4; i++) { noCars(); step(1); P.x = b.x - 30; P.y = b.y; P.hp = 100; minD = Math.min(minD, dist(zz.x, zz.y, P.x, P.y)); }
    res.held = minD > 30; res.minD = Math.round(minD); res.hurt = b.hp < b.max;
    render(); res.gl2 = gl.getError();
    stopZombieNight();
    return res;
  });
  c.check('ban ngày không có zombie, zombie còn sót cháy rụi', r.day === 0 && r.dayBurn === 0, { day: r.day, burn: r.dayBurn });
  c.check('ban đêm thỉnh thoảng có một nhóm zombie, xuất hiện ở xa', r.night >= 4 && r.away, { n: r.night });
  c.check('zombie ban đêm ở lại khi còn tối', r.stay === r.night, { stay: r.stay });
  c.check('nút ZOMBIE BAN ĐÊM tắt được (xóa zombie), bật lại được', r.off.n === 0 && /TẮT/.test(r.off.label) && /BẬT/.test(r.on), r.off);
  c.check('tiếng súng kéo zombie ở xa tới', r.heard && r.closer.noTarget && (r.closer.d1 < r.closer.d0 - 60 || r.closer.hunts), r.closer);
  c.check('hạ zombie ban đêm được thưởng tiền', r.pay >= 5000, { pay: r.pay });
  c.check('Đêm Zombie: thùng tiếp tế thả dù rơi xuống', r.drop && r.landed);
  c.check('nhặt thùng: đạn, máu, áo giáp', r.opened);
  c.check('dựng rào chắn (mỗi đợt 3 cái, thùng tiếp tế cho thêm 1)', r.bars0 === 4 && r.bars1 === 3 && r.placed === 1, { b0: r.bars0, b1: r.bars1 });
  c.check('zombie bị rào chặn lại và đập phá rào', r.held && r.hurt, { held: r.held, hurt: r.hurt, minD: r.minD });
  c.check('WebGL không lỗi', r.gl1 === 0 && r.gl2 === 0);
  c.done(g.errors);
  await g.browser.close();
})();
