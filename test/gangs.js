// Gangs: crews in one outfit appear around the player, the police raid them (a gunfight),
// they shoot zombies on zombie night, and they turn on the player when shot at or held at gunpoint.
// Run: npm run build && node test/gangs.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('gangs');
  let g = await openGame({ width: 960, height: 540 });
  let r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const clear = R => { for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, P.x, P.y) < R) peds.splice(k, 1); for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car && dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    // crews show up by themselves inside a gang's turf, each crew of that gang, 3 or 5 strong
    const X0 = P.x, Y0 = P.y; HQ.guard = false; clearGangs(); const H1 = GANG_HQ[1]; P.x = H1.x; P.y = H1.y + 120; cam.x = P.x; cam.y = P.y;
    GANG.clashT = 9999; for (let i = 0; i < 12 && GANG.crews.length < 3; i++) { GANG.spawnT = 0; step(2); }
    res.crews = GANG.crews.length;
    res.sizes = GANG.crews.map(c => c.members.length); res.sizeOk = GANG.crews.every(c => c.def.sizes.includes(c.members.length));
    // a crew that appears inside a turf belongs to that turf's gang (outside, any gang may pass)
    res.turf = GANG.crews.some(c => gangTurf(c.x, c.y) === H1) && GANG.crews.every(c => { const T = gangTurf(c.x, c.y); return !T || T.def === c.def; });
    res.outfit = GANG.crews.every(c => c.members.every(e => e.look.shirt === c.def.shirt && e.look.pants === c.def.pants));
    res.differ = new Set(GANG_DEFS.map(d => d.shirt)).size === GANG_DEFS.length;
    // patrol: the crew walks to another spot of its turf, never leaving it
    const pc = GANG.crews.find(c => c.home === H1) || GANG.crews[0], px0 = pc.x, py0 = pc.y; let moved = 0, outside = 0;
    for (let k = 0; k < 6; k++) { pc.moveT = 0; step(2); if (dist(pc.x, pc.y, px0, py0) > 50) moved++; if (dist(pc.x, pc.y, H1.x, H1.y) > TURF_R + 300) outside++; }
    res.patrol = moved > 0 && outside === 0;
    // the HQ is busier: two crews of five on guard
    clearGangs(); HQ.guard = true; step(3);
    res.guards = GANG.crews.filter(c => c.hq === H1 && !c.inn).map(c => c.members.length);
    HQ.guard = false; clearGangs();
    // bumping into a member: they swear, nobody fights
    // (up to 3 tries: a member can stand where the player cannot walk straight up to them)
    for (let tryN = 0; tryN < 3 && !res.bumpSay; tryN++) { let sb = null; for (let k = 0; k < 10 && !sb; k++) sb = freeSpotNear(P.x, P.y, 50, 120, false); const cb = spawnCrew(sb.x, sb.y, GANG_DEFS[1], 3); cb.moveT = 1e9; step(40);
      const e = gangAlive(cb.members)[0]; P.x = e.x - 30; P.y = e.y; P.car = null; let k = 0;
      for (; k < 90 && !(cb.irkT > 0); k++) { const a = Math.atan2(e.y - P.y, e.x - P.x); P.vx = Math.cos(a) * 90; P.vy = Math.sin(a) * 90; P.x += P.vx / 60; P.y += P.vy / 60; step(1); }
      res.bump = cb.hate > 0; res.bumpSay = cb.members.some(m => m.sayT > 0 && SAY.gangBump.includes(m.say)); P.vx = P.vy = 0; clearGangs(); }
    // where two turfs meet, two gangs fight each other
    { const w = GANG_WARS[0]; w.t = 0; P.x = w.x + 420; P.y = w.y; cam.x = P.x; cam.y = P.y; step(20);
      for (let k = 0; k < 8 && !(w.a && w.b); k++) step(20);
      res.war = !!(w.a && w.b && w.a.def !== w.b.def);
      const tot = () => (w.a ? w.a.members : []).concat(w.b ? w.b.members : []).reduce((a, e) => a + Math.max(0, e.hp), 0), h0 = tot();
      let fought = 0; for (let i = 0; i < 60 * 12; i++) { step(1); if (w.a && w.a.members.some(e => e.state === 'fight' && e.tgt && e.tgt.crew === w.b)) fought++; }
      res.warFight = fought > 20 && (!w.a || tot() < h0); res.wars = GANG_WARS.length;
      P.hp = PLAYER_HP; GANG.wars = false; clearGangs(); }
    // the player has more health, and the police shoot an armed suspect instead of cuffing them
    res.hpMax = PLAYER_HP;
    P.weapon = 'fist'; G.stars = 1; res.bustFist = canBust(); P.weapon = 'pistol'; res.bustGun = canBust(); G.stars = 3; P.weapon = 'fist'; res.bust3 = canBust(); setStars(0);
    P.x = X0; P.y = Y0; cam.x = P.x; cam.y = P.y; step(5); clearGangs();
    res.armed = gangers.every(e => e.weapon !== 'fist');
    // a police raid: officers arrive, both sides shoot, somebody falls
    clearGangs(); clear(500);
    const s = freeSpotNear(P.x, P.y, 260, 320, false);
    const crew = spawnCrew(s.x, s.y, GANG_DEFS[0]); GANG.spawnT = 9999;
    res.raid = startRaid(crew); res.raiders = raiders.length; const rs = raiders.slice(); res.siren = !!(crew.clash && crew.clash.car && crew.clash.car.siren);
    const hp0 = crew.members.concat(rs).reduce((a, e) => a + e.hp, 0);
    let fights = 0; for (let i = 0; i < 60 * 30; i++) { step(1); if (i > 60 * 12 && crew.members.concat(rs).some(e => e.state === 'down' || e.gone)) break; if (crew.members.some(e => e.state === 'fight') && rs.some(e => e.state === 'fight')) fights++; }
    res.fought = fights > 30; res.fights = fights;
    res.hurt = crew.members.concat(rs).reduce((a, e) => a + Math.max(0, e.hp), 0) < hp0 - 50;
    res.down = crew.members.concat(rs).some(e => e.state === 'down' || e.gone);
    res.playerSafe = P.hp > 0 && !G.over; res.raidOver = { over: G.over, hp: Math.round(P.hp), stars: G.stars, d: Math.round(dist(crew.x, crew.y, P.x, P.y)) };
    // the player shoots one of a crew: the crew turns on the player and shoots back
    clearGangs(); clear(500); P.hp = PLAYER_HP; P.armor = 0; G.stars = 0;
    const s2 = freeSpotNear(P.x, P.y, 150, 200, false);
    const c2 = spawnCrew(s2.x, s2.y, GANG_DEFS[1]);
    for (const e of c2.members) allyGive(e, 'pistol');
    step(30);
    const t = c2.members[0];
    applyHit({ kind: 'ally', ent: t, x: t.x, y: t.y }, 30, 1, 0, 'player');
    res.hate = c2.hate > 0;
    const hpP = P.hp; let minHp = P.hp, wasted = false; for (let i = 0; i < 60 * 6; i++) { step(1); minHp = Math.min(minHp, P.hp); if (G.over) wasted = true; }
    res.attack = { hp0: hpP, minHp: Math.round(minHp), wasted, states: c2.members.map(e => e.state).join(',') };
    // a gun pointed at a crew: a warning, no fight until somebody is hit
    clearGangs(); clear(500); P.hp = PLAYER_HP; G.over = null; P.downT = 0;
    const s3 = freeSpotNear(P.x, P.y, 120, 160, false);
    const c3 = spawnCrew(s3.x, s3.y, GANG_DEFS[2]); step(20);
    P.weapon = 'pistol'; P.ammo.pistol = 50; P.aiming = true; P.car = null;
    const aimAt = () => { P.aim = Math.atan2(c3.members[0].y - P.y, c3.members[0].x - P.x); P.a = P.aim; };
    let warned = '';
    for (let i = 0; i < 40; i++) { aimAt(); gangsUpdate(1 / 60); if (!warned) warned = c3.members.map(e => e.sayT > 0 ? e.say : '').find(x => x) || ''; }
    res.warn = warned; res.warnHate = c3.hate > 0;
    for (let i = 0; i < 70; i++) { aimAt(); gangsUpdate(1 / 60); }
    res.aimHate = c3.hate > 0;
    P.aiming = false;
    // one of them goes down: their weapon falls where they fell; walking over it picks it up
    { const e = c3.members.find(m => m.state !== 'down' && m.weapon !== 'fist') || c3.members[0]; e.weapon = 'shotgun'; const had = P.ammo.shotgun || 0; P.ammo.shotgun = 0;
      hurtAlly(e, 99999, 1, 0);
      const it = ITEMS.find(q => q.drop && q.kind === 'shotgun' && dist(q.x, q.y, e.x, e.y) < 20);
      res.drop = { dropped: !!it, picked: false };
      if (it) { P.x = it.x; P.y = it.y; itemsUpdate(1 / 60); res.drop.picked = P.ammo.shotgun > 0 && !ITEMS.includes(it); }
      P.ammo.shotgun = Math.max(had, P.ammo.shotgun); }
    render(); res.gl = gl.getError();
    res.bad = gangers.concat(raiders).filter(e => !Number.isFinite(e.x) || !Number.isFinite(e.y)).length;
    return res;
  });
  c.check('băng đảng tự xuất hiện trong địa bàn của băng, cỡ nhóm theo từng băng', r.crews >= 2 && r.turf && r.sizeOk, { crews: r.crews, sizes: r.sizes, turf: r.turf });
  c.check('cùng băng mặc cùng một bộ đồ, băng khác mặc khác', r.outfit && r.differ);
  c.check('nhóm đi tuần quanh địa bàn, không đi ra ngoài', r.patrol);
  c.check('trụ sở đông người: tổ gác cổng 4 và 2 nhóm 8 người trong sân', r.guards.join() === '4,8,8', r.guards);
  c.check('va vào thành viên băng: họ chửi, không đánh', !r.bump && r.bumpSay, { bump: r.bump, say: r.bumpSay });
  c.check('vùng giáp ranh: 4 băng có các điểm giao tranh', r.wars === 4 && r.war && r.warFight, { wars: r.wars, war: r.war, fight: r.warFight });
  c.check('người chơi có 300 máu', r.hpMax === 300);
  c.check('NPC gục rơi vũ khí đang cầm, đi qua là nhặt được', r.drop && r.drop.dropped && r.drop.picked, r.drop);
  c.check('cảnh sát chỉ còng tay khi 1 sao và tay không; cầm súng hoặc nhiều sao thì bắn hạ', r.bustFist && !r.bustGun && !r.bust3, { fist: r.bustFist, gun: r.bustGun, s3: r.bust3 });
  c.check('thành viên băng có vũ khí', r.armed);
  c.check('cảnh sát tới đột kích, xe cảnh sát nháy đèn', r.raid && r.raiders >= 2 && r.siren, { raiders: r.raiders, siren: r.siren });
  c.check('băng đảng và cảnh sát đấu súng, có người bị thương, có người ngã', r.fought && r.hurt && r.down, { fought: r.fought, hurt: r.hurt, down: r.down, fights: r.fights });
  c.check('người chơi đứng ngoài không bị kéo vào', r.playerSafe, r.raidOver);
  c.check('bắn vào băng đảng: cả băng quay sang đánh người chơi', r.hate && r.attack.minHp < r.attack.hp0 && /fight|hunt/.test(r.attack.states), r.attack);
  c.check('bị cả băng bắn vẫn chống trả được vài giây (không gục ngay)', !r.attack.wasted, r.attack);
  c.check('chĩa súng vào băng: bị cảnh cáo trước', !!r.warn && !r.warnHate, { warn: r.warn });
  c.check('cứ chĩa súng mãi mà không bắn: băng vẫn không đánh', !r.aimHate);
  c.check('không có vị trí NaN, WebGL không lỗi', r.bad === 0 && r.gl === 0, { bad: r.bad, gl: r.gl });
  c.done(g.errors); const e1 = g.errors.length;
  await g.browser.close();

  // ---------- zombie night: a crew fights the dead ----------
  g = await openGame({ width: 960, height: 540, mode: 'zombie' });
  r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    ZG.breakT = 9999; ZG.toSpawn = 0; zombies.length = 0; clearGangs(); GANG.spawnT = 9999;
    const s = freeSpotNear(P.x, P.y, 250, 300, false);
    const crew = spawnCrew(s.x, s.y, GANG_DEFS[0]); for (const e of crew.members) allyGive(e, 'smg');
    const zs = freeSpotNear(crew.x, crew.y, 150, 200, false);
    const z = spawnZombie(zs.x, zs.y, 'walker'); z.tgt = crew.members[0]; z.tgtT = 99;
    step(60 * 8);
    res.zdead = z.state === 'dead' || zombies.indexOf(z) < 0;
    res.said = crew.members.map(e => e.say).filter(x => x).join(' | ');
    res.neutral = crew.hate <= 0;
    render(); res.gl = gl.getError();
    return res;
  });
  c.check('Đêm Zombie: băng đảng bắn hạ zombie', r.zdead, { said: r.said });
  c.check('Đêm Zombie: băng đảng không đánh người chơi khi không bị chọc', r.neutral);
  c.check('Đêm Zombie: WebGL không lỗi', r.gl === 0);
  c.done(g.errors);
  await g.browser.close();
})();
