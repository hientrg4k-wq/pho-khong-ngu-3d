// NÚI XÁC SỐNG (the zombie nest in the western range), the Zombie King, and the horde coming for
// the city with the police, the army and the gangs all fighting it together.
// Run: npm run build && node test/horde.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('horde');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const goTo = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y; };
    G.state = 'play'; CHEAT.god = true; HQ.guard = false; TURF.on = false; GANG.wars = false; GANG.clashT = 9999; G.clockLock = 12 * 60;
    const home = { x: P.x, y: P.y };
    // ---- the nest: a flat bowl in the mountains, rock all round, a gorge to the pass road ----
    res.flat = terrainAt(NEST.x, NEST.y) < 1 && !solidAt(NEST.x, NEST.y - 60);
    res.walls = solidAt(NEST.x + NEST.r + 230, NEST.y) && solidAt(NEST.x - NEST.r - 230, NEST.y) && solidAt(NEST.x, NEST.y + NEST.r + 260);
    res.gorge = [LY_PASS + 40, LY_PASS + 250, LY_PASS + 500, NEST.y - NEST.r].every(y => !solidAt(NEST.x, y) && !solidAt(NEST.x + 40, y));
    // ---- by day too: zombies crawl out of the cave and the King waits ----
    goTo(NEST.x, NEST.y - 160); step(60 * 14);
    const nz = () => zombies.filter(z => z.nest && z.state !== 'dead').length;
    res.nestZ = nz(); res.king = !!KING.e && KING.e.kind === 'king' && KING.e.max >= 5000;
    step(60 * 3); res.dayStay = nz() > 0;
    // they go for the player close by
    res.chase = zombies.some(z => z.nest && z.tgt === P);
    // killing the King: the prize, and it is back later
    const m0 = G.money, K0 = KING.e; hurtZombie(K0, 1e6, 0, 1, true); step(2);
    res.kingKill = K0.state === 'dead' && G.money >= m0 + KING_PRIZE && KING.backT > 0 && !KING.e;
    // away from the nest: its zombies go
    goTo(home.x, home.y); step(10); for (const z of zombies) if (z.nest) { z.x = NEST.x; z.y = NEST.y; } step(10);
    res.nestGone = nz() === 0;
    zombies.length = 0; clearGangs();
    // ---- the horde ----
    goTo(home.x, home.y); step(2);
    res.start = hordeStart() && HORDE.on && HORDE.phase === 'warn' && HORDE.total >= 260;
    step(60 * 7); res.fight = HORDE.phase === 'fight';
    step(60 * 6); res.alive = HORDE.alive; res.many = HORDE.alive >= 30;
    // everyone on the same side: no grudges, no wanted stars
    const sp = freeSpotNear(P.x, P.y, 60, 120, false), cr = spawnCrew(sp.x, sp.y, GANG_DEFS[0], 3);
    gangProvoke(cr, 'shot'); crime('gunfire'); crime('killcop');
    res.peace = cr.hate === 0 && G.stars === 0;
    // the army and the police drive in and unload squads by the player
    HORDE.troopT = 0; step(2);
    let tv = HORDE.cars[0]; res.troopCar = !!tv && tv.troop > 0;
    if (tv) { const s = freeSpotNear(P.x, P.y, 80, 120, false); tv.x = s.x; tv.y = s.y; tv.vx = tv.vy = 0; }
    step(3); res.troops = soldiers.filter(s => s.hordeDef && s.state !== 'down').length;
    HORDE.troopT = 0; step(2); tv = HORDE.cars[0]; if (tv) { const s = freeSpotNear(P.x, P.y, 80, 120, false); tv.x = s.x; tv.y = s.y; tv.vx = tv.vy = 0; } step(3);
    res.police = soldiers.some(s => s.hordeDef && s.cop);
    // a gang sends men to help
    HORDE.gangT = 0; step(2);
    const gc = TURF.cars.filter(v => v.backup && v.riders.length);
    res.gangHelp = gc.length > 0 && gc.every(v => v.backup.hate === 0);
    for (const v of gc.slice()) { const s = freeSpotNear(P.x, P.y, 60, 120, false); v.x = s.x; v.y = s.y; backupUnload(v); }
    // the fight: soldiers, police and gangs kill zombies too, and zombies go for them
    const k0 = HORDE.kills - HORDE.pk; let hurt = false;
    for (let i = 0; i < 60 * 12; i++) { step(1); if (soldiers.concat(gangers).some(e => (e.hordeDef || e.crew) && e.hp < e.max)) hurt = true; }
    res.helpKills = HORDE.kills - HORDE.pk - k0; res.allyHurt = hurt;
    // GL with the crowd on screen
    render(); drawOverlay(); res.gl = R3.gl ? R3.gl.getError() : 0;
    // how long one step takes with the crowd
    const t0 = performance.now(); step(60); res.ms = Math.round((performance.now() - t0) / 60 * 10) / 10;
    // ---- the King ----
    HORDE.spawned = Math.max(HORDE.spawned, Math.ceil(HORDE.total * 0.7)); step(3);
    const K = HORDE.king; res.kingCame = !!K && K.kind === 'king' && HORDE.phase === 'king' && KING.e === K;
    if (K) {
      // a roar brings more zombies round it
      const n0 = zombies.filter(z => z.state !== 'dead').length; K.roarT = 0; step(1);
      res.roar = zombies.filter(z => z.state !== 'dead').length > n0;
      // a stomp throws everyone round it back
      const s = soldiers.find(e => e.hordeDef && e.state !== 'down');
      if (s) { s.x = K.x + 30; s.y = K.y; const h = s.hp; K.tgt = s; K.tgtT = 5; K.stompT = 0; kingThink(K, 1 / 60); res.stomp = s.hp < h; }
      render(); drawOverlay();
      const m1 = G.money; hurtZombie(K, 1e6, 1, 0, true); step(2);
      res.win = HORDE.phase === 'win' && G.money >= m1 + HORDE_PRIZE;
      step(60 * 6);
      res.ended = !HORDE.on && zombies.filter(z => z.horde && z.state !== 'dead').length === 0 && soldiers.every(e => !e.hordeDef);
    }
    // stopping from the menu
    hordeStart(); step(60 * 9); hordeEnd('quit'); step(2);
    res.quit = !HORDE.on && zombies.filter(z => z.horde && z.state !== 'dead').length === 0;
    res.gl2 = R3.gl ? R3.gl.getError() : 0;
    return res;
  });
  c.check('Núi Xác Sống: thung lũng phẳng giữa núi, vách đá quanh, hẻm núi thông ra đường đèo', r.flat && r.walls && r.gorge, { flat: r.flat, walls: r.walls, gorge: r.gorge });
  c.check('ổ zombie: ban ngày zombie vẫn bò ra từ hang, có zombie chúa', r.nestZ >= 5 && r.king && r.dayStay, { n: r.nestZ, king: r.king, day: r.dayStay });
  c.check('zombie ở ổ lao vào anh khi anh tới gần', r.chase);
  c.check('hạ zombie chúa ở ổ: được thưởng, nó trở lại sau', r.kingKill);
  c.check('rời xa ổ: zombie ở ổ biến mất', r.nestGone);
  c.check('bắt đầu sự kiện: cảnh báo rồi zombie tràn tới', r.start && r.fight);
  c.check('zombie siêu đông quanh anh', r.many, r.alive);
  c.check('mọi phe hợp sức: băng không nổi giận, không bị truy nã', r.peace);
  c.check('quân đội và công an lái xe tới, thả quân đứng cạnh anh', r.troopCar && r.troops >= 3 && r.police, { car: r.troopCar, troops: r.troops, police: r.police });
  c.check('băng đảng gửi người tới đánh zombie', r.gangHelp);
  c.check('quân đội, công an, băng hạ zombie; zombie tấn công cả họ', r.helpKills > 0 && r.allyHurt, { kills: r.helpKills, hurt: r.allyHurt });
  c.check('zombie chúa xuất hiện khi bầy zombie đã ra gần hết', r.kingCame);
  c.check('zombie chúa gầm gọi thêm zombie, dậm chân hất văng người', r.roar && r.stomp, { roar: r.roar, stomp: r.stomp });
  c.check('hạ zombie chúa: thành phố được giải cứu, thưởng lớn, bầy zombie gục', r.win && r.ended, { win: r.win, ended: r.ended });
  c.check('dừng sự kiện từ menu', r.quit);
  c.check('vẽ không lỗi WebGL (đông zombie)', !r.gl && !r.gl2, [r.gl, r.gl2]);
  console.log('  (một bước cập nhật khi đông zombie: ' + r.ms + ' ms)');
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
