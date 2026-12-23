// Gangs, part two: each gang its own way (weapons, crew sizes, boss at the HQ), smarter street fights
// (spreading round the player, calling backup by car that shoots from the windows, running away,
// giving up), and turf zones (take a rival zone, protection money, a gang coming back for it, saving).
// Run: npm run build && node test/turf.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('turf');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const goTo = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y; };
    const killAll = list => { for (const e of list) if (e.state !== 'down' && !e.inCar) gangHurt(e, 9999, 1, 0, 'player'); };
    GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; G.stars = 0; CHEAT.god = true;
    // ---- each gang its own way ----
    res.zones = ZONES.length;
    res.zoneAt = ZONES.every(z => zoneAt(z.cx, z.cy) === z && z.own === z.home);
    HQ.guard = false; clearGangs();
    const styles = GANG_DEFS.map(d => { const cr = spawnCrew(P.x + 300, P.y, d); return { style: d.style, n: cr.members.length, ok: cr.members.every(e => d.weap.includes(e.weapon) && e.max === d.hp) && d.sizes.includes(cr.members.length) }; });
    res.styles = styles; res.styleOk = styles.every(s => s.ok) && new Set(GANG_DEFS.map(d => d.style)).size === GANG_DEFS.length;
    const brawlRound = BRAWL.round, rosters = Array.from({ length: GANG_DEFS.length }, () => nextBrawlRoster().map(d => d.name));
    BRAWL.round = brawlRound;
    res.rosters = rosters;
    res.rosterOk = rosters.every(r => r.length === GANG_DEFS.length && r.includes('Bạch Ưng'));
    res.gangSetup = GANG_DEFS.length === 4 && GANG_HQ.length === 4 && GANG_HQ.every(H => !!H.def);
    // ---- the boss at the HQ ----
    clearGangs(); TURF.on = false; HQ.guard = true; const H = GANG_HQ[0]; goTo(H.x, H.y + 160); step(4);
    const boss = gangers.find(e => e.boss);
    res.boss = !!boss && boss.name === GANG_DEFS[0].boss.name && boss.max >= 400 && dist(boss.x, boss.y, H.bossAt ? H.bossAt.x : H.x, H.bossAt ? H.bossAt.y : H.y) < 60;
    const m0 = G.money; gangHurt(boss, 9999, 1, 0, 'player');
    res.bossKill = boss.state === 'down' && G.money >= m0 + BOSS_PRIZE && BOSS[0].backT > 0 && GANG.crews.filter(c => c.hq === H).every(c => c.hate > 0);
    HQ.guard = false; clearGangs(); G.stars = 0;
    // ---- a street fight: spread round the player, backup by car, drive-by, giving up, running away ----
    const D = GANG_DEFS[2], s1 = freeSpotNear(P.x, P.y, 160, 200, false); P.weapon = 'pistol'; P.ammo.pistol = 99;
    const crew = spawnCrew(s1.x, s1.y, D, 5); for (const e of crew.members) allyGive(e, 'pistol');
    gangProvoke(crew); step(60 * 5);
    const angs = crew.members.filter(e => e.state === 'fight').map(e => Math.atan2(e.y - P.y, e.x - P.x));
    let spread = 0; for (const a of angs) for (const b of angs) spread = Math.max(spread, Math.abs(wrapAng(a - b)));
    res.spread = spread; res.ring = spread > 0.6;
    // two down: the crew calls more men, who come by car and shoot from it
    const t0 = TURF.cars.length; gangHurt(crew.members[0], 9999, 1, 0, 'player'); gangHurt(crew.members[1], 9999, 1, 0, 'player'); step(2);
    res.called = crew.called && TURF.cars.length > t0 && TURF.cars.every(v => v.riders.length > 0 && v.riders.every(e => e.inCar === v));
    const bv = TURF.cars[0];
    if (bv) { const s = freeSpotNear(P.x, P.y, 120, 170, false); bv.x = s.x; bv.y = s.y; bv.vx = bv.vy = 0; }
    const db0 = G.driveBys || 0; const dbg = []; for (let k = 0; k < 16 && (G.driveBys || 0) === db0; k++) { step(15); if (bv) dbg.push([Math.round(dist(bv.x, bv.y, P.x, P.y)), hasLOS(bv.x, bv.y, P.x, P.y) ? 1 : 0, bv.riders.length, bv.backup.hate > 0 ? 1 : 0, vehicles.includes(bv) ? 1 : 0, Math.round(bv.vf)].join('/')); } res.driveBy = (G.driveBys || 0) > db0; res.dbg = dbg.join(' ');
    for (const v of TURF.cars.slice()) backupUnload(v); step(100);   // they step out one by one (6m-doors.js)
    res.unloaded = TURF.cars.length === 0 && gangers.filter(e => e.crew.backup).every(e => !e.inCar);
    // the last of the first crew, hurt and close to the player: hands up (one that would) or run (one that would not)
    const a = crew.members[2], b = crew.members[3]; crew.members[4].hp = 1; gangHurt(crew.members[4], 9999, 1, 0, 'player');
    for (const e of [a, b]) { e.hp = e.max * 0.2; e.x = P.x + 60; e.y = P.y; e.thinkT = 0; }
    a.yields = true; b.yields = false; step(30);
    res.surrender = a.state === 'surrender'; res.run = b.state === 'run';
    // walking up to the one who gave up: the player takes the money
    const m1 = G.money; P.x = a.x - 15; P.y = a.y; step(3); res.frisk = G.money > m1 && a.frisked;
    HQ.guard = false; clearGangs(); G.stars = 0;
    // ---- taking a zone ----
    TURF.on = true; const z = ZONES.find(z => z.home === 1); goTo(z.cx, z.cy + 140); step(4);
    const guards = GANG.crews.filter(c => c.zg === z);
    res.guards = guards.length === 2 && guards.every(c => c.def === GANG_DEFS[1]);
    gangHurt(guards[0].members[0], 10, 1, 0, 'player'); step(2);
    res.fight = !!TURF.fight && TURF.fight.z === z;
    for (const cr of guards) killAll(cr.members); step(10);
    res.wave2 = TURF.fight && TURF.fight.wave === 2 && TURF.cars.some(v => v.backup.zg === z);
    for (const v of TURF.cars.slice()) backupUnload(v); step(100);   // they step out one by one (6m-doors.js)
    const m2 = G.money; killAll(gangers.filter(e => e.crew.zg === z)); step(10);
    res.taken = z.own === SIDE_ME && !TURF.fight && G.money >= m2 + ZONE_TAKE && zoneMine(z);
    // the player's own zone: no rival crews spawn there any more
    res.quiet = turfDefAt(z.cx, z.cy) === null;
    // protection money once a game day
    const m3 = G.money; TURF.payT = 0.01; step(2); res.pay = G.money - m3 === ZONE_PAY * ZONES.filter(z => z.own === SIDE_ME).length;
    // a gang comes back for it: defended, the zone is kept
    clearGangs(); TURF.atkT = 0.01; goTo(z.cx + 2000, z.cy); step(2);
    res.atk = !!TURF.atk && TURF.atk.z === z;
    goTo(z.cx, z.cy + 120); step(3);
    res.atkSpawn = TURF.atk && TURF.atk.spawned && TURF.atk.crews.length >= 2;
    for (const v of TURF.cars.slice()) backupUnload(v); step(100);   // they step out one by one (6m-doors.js)
    const m4 = G.money; for (const cr of TURF.atk.crews) killAll(cr.members); step(3);
    res.kept = !TURF.atk && z.own === SIDE_ME && G.money >= m4 + ZONE_KEEP;
    // ...not defended in time: the zone is lost
    clearGangs(); goTo(z.cx + 2000, z.cy); TURF.atkT = 0.01; step(2); TURF.atk.t = 0.01; step(2);
    res.lost = !TURF.atk && z.own !== SIDE_ME;
    // saved and restored with the game
    z.own = SIDE_ME; const sd = hqSaveData(); zonesRestore(null); const before = z.own; zonesRestore(sd.z);
    res.save = before === z.home && z.own === SIDE_ME;
    // the objective line, the map and the 3D view draw without errors
    TURF.fight = { z: ZONES[0], wave: 1, t: 0, away: 0 }; res.obj = !!turfObjective(); TURF.fight = null;
    openMap(); drawBigMap(); closeMap(); render(); drawOverlay();
    res.gl = R3.gl ? R3.gl.getError() : 0;
    return res;
  });
  c.check('có các khu địa bàn, mỗi khu ban đầu thuộc băng của nó', r.zones >= 9 && r.zoneAt, { zones: r.zones });
  c.check('4 băng có trụ sở và bản sắc chiến đấu riêng', r.styleOk && r.gangSetup, { styles: r.styles, gangSetup: r.gangSetup });
  c.check('đại chiến có đủ cả 4 băng (có Bạch Ưng)', r.rosterOk, r.rosters);
  c.check('đại ca đứng ở trụ sở, máu nhiều', r.boss);
  c.check('hạ đại ca: thưởng lớn, người canh trụ sở nổi giận', r.bossKill);
  c.check('đánh nhau: băng tản ra bao vây người chơi', r.ring, r.spread);
  c.check('mất 2 người: băng gọi thêm người bằng xe', r.called);
  c.check('xe viện binh vừa chạy vừa bắn', r.driveBy, r.dbg);
  c.check('viện binh xuống xe vào đánh', r.unloaded);
  c.check('thua: kẻ yếu giơ tay đầu hàng, kẻ khác bỏ chạy', r.surrender && r.run, { surrender: r.surrender, run: r.run });
  c.check('lại gần kẻ đầu hàng: lục được tiền', r.frisk);
  c.check('khu của băng khác có 2 nhóm canh', r.guards);
  c.check('đánh người canh: bắt đầu trận giành khu', r.fight);
  c.check('hạ hết người canh: băng gọi xe chở người tới giữ khu', r.wave2);
  c.check('hạ hết: khu thành của anh, được thưởng, băng khác không còn đi tuần ở đó', r.taken && r.quiet, { taken: r.taken, quiet: r.quiet });
  c.check('mỗi ngày thu tiền bảo kê các khu của anh', r.pay);
  c.check('băng khác kéo quân tới chiếm lại, tới đánh lui thì giữ được khu', r.atk && r.atkSpawn && r.kept, { atk: r.atk, spawn: r.atkSpawn, kept: r.kept });
  c.check('không tới giữ kịp thì mất khu', r.lost);
  c.check('khu địa bàn được lưu cùng game', r.save);
  c.check('dòng mục tiêu, bản đồ và hình 3D vẽ không lỗi', r.obj && !r.gl, r.gl);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
