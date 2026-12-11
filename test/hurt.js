// Hit and death effects: the laser sight shows only while shooting, a hit throws blood mist and an
// impact flare, a kill leaves a spreading pool and a red hit marker, getting hurt marks the direction
// on the screen edge and drops blood on the "lens", dying slows and muffles the world and the camera
// circles; respawning clears it all. Everything is drawn without errors.
// Run: npm run build && node test/hurt.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('hurt');
  const g = await openGame({ width: 800, height: 480 });
  const r = await g.page.evaluate(() => {
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0;
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    if (P.car) exitCar(true);
    P.ammo.pistol = 50; P.weapon = 'pistol';
    // gun raised but not shooting: no laser
    IN.mouse.aim = true; step(40); res.laserIdle = laserK();
    // a shot: the laser flashes on, then fades away
    IN.mouse.aim = false; IN.fire = true; step(3); IN.fire = false; res.laserShot = laserK(); res.shotT = P.shotT !== undefined;
    step(30); res.laserAfter = laserK();
    // a hit: blood, mist, impact flare
    parts.length = 0; bleed(P.x + 40, P.y, 1, 0, 4);
    res.mist = parts.filter(p => p.k === 'mist').length; res.flare = parts.filter(p => p.k === 'hit').length; res.drops = parts.filter(p => p.k === 'blood').length;
    // the player kills a gang member: a pool that spreads, and a kill marker
    const crew = spawnCrew(P.x + 80, P.y, GANG_DEFS[0], 3), e = crew.members ? crew.members[0] : gangers[gangers.length - 1];
    e.hp = 1; const s0 = stains.length;
    applyHit({ kind: 'ally', ent: e, x: e.x, y: e.y }, 30, 1, 0, 'player');
    res.down = e.state === 'down'; res.pool = stains.slice(s0).some(s => s.grow > 0); res.mark = G.hitMk && G.hitMk.kill;
    // the player gets hurt from the right side: a direction marker and blood on the lens
    HURT.dirs.length = 0; HURT.splats.length = 0; P.hp = PLAYER_HP;
    hurtPlayer(20, 0); res.dirs = HURT.dirs.length; res.splats = HURT.splats.length;
    // low health: the heartbeat timer runs
    P.hp = PLAYER_HP * 0.2; step(5); hurtUpdate(1 / 60); res.beat = HURT.beatT > 0;
    // draw everything
    render(); drawOverlay();
    // dying: slowed, muffled, camera circles, then respawn clears it
    const y0 = CAM.yaw; P.hp = 5; hurtPlayer(50, Math.PI);
    res.over = G.over; res.deathT = G.deathT !== undefined; step(30); res.circled = Math.abs(wrapAng(CAM.yaw - y0)) > 0.1;
    render(); drawOverlay();
    respawn(); res.cleared = !G.over && HURT.dirs.length === 0 && HURT.splats.length === 0;
    render(); drawOverlay();
    res.gl = R3.gl ? R3.gl.getError() : 0;
    return res;
  });
  c.check('tia laser không hiện khi chỉ giơ súng', r.laserIdle === 0, r.laserIdle);
  c.check('tia laser hiện khi bắn rồi tắt sau 0,3 giây', r.shotT && r.laserShot > 0 && r.laserAfter === 0, { shot: r.laserShot, after: r.laserAfter });
  c.check('trúng đòn: giọt máu, bụi máu, chớp sáng chỗ trúng', r.drops >= 5 && r.mist >= 3 && r.flare >= 1, { drops: r.drops, mist: r.mist, flare: r.flare });
  c.check('hạ gục: vũng máu loang dần, dấu trúng màu đỏ', r.down && r.pool && r.mark, { down: r.down, pool: r.pool, mark: r.mark });
  c.check('bị bắn: vạch đỏ chỉ hướng, máu dính màn hình, tim đập khi yếu', r.dirs === 1 && r.splats >= 1 && r.beat, { dirs: r.dirs, splats: r.splats, beat: r.beat });
  c.check('tử vong: chậm lại, camera xoay quanh, hồi sinh thì xóa hết', r.over === 'wasted' && r.deathT && r.circled && r.cleared, r);
  c.check('vẽ không lỗi WebGL', !r.gl, r.gl);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
