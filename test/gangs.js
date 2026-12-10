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
    // crews show up by themselves, each in its own outfit
    GANG.clashT = 9999; for (let i = 0; i < 12 && GANG.crews.length < 2; i++) { GANG.spawnT = 0; step(2); }
    res.crews = GANG.crews.length;
    res.sizes = GANG.crews.map(c => c.members.length);
    res.outfit = GANG.crews.every(c => c.members.every(e => e.look.shirt === c.def.shirt && e.look.pants === c.def.pants));
    res.differ = GANG.crews.length >= 2 && GANG.crews[0].def.shirt !== GANG.crews[1].def.shirt;
    res.armed = gangers.every(e => e.weapon !== 'fist');
    // a police raid: officers arrive, both sides shoot, somebody falls
    clearGangs(); clear(500);
    const s = freeSpotNear(P.x, P.y, 260, 320, false);
    const crew = spawnCrew(s.x, s.y, GANG_DEFS[0]); GANG.spawnT = 9999;
    res.raid = startRaid(crew); res.raiders = raiders.length; res.siren = !!(crew.clash && crew.clash.car && crew.clash.car.siren);
    const hp0 = crew.members.concat(raiders).reduce((a, e) => a + e.hp, 0);
    let fights = 0; for (let i = 0; i < 60 * 20; i++) { step(1); if (crew.members.some(e => e.state === 'fight') && raiders.some(e => e.state === 'fight')) fights++; }
    res.fought = fights > 30;
    res.hurt = crew.members.concat(raiders).reduce((a, e) => a + Math.max(0, e.hp), 0) < hp0 - 50;
    res.down = crew.members.concat(raiders).some(e => e.state === 'down' || e.gone);
    res.playerSafe = P.hp > 0 && !G.over; res.raidOver = { over: G.over, hp: Math.round(P.hp), stars: G.stars, d: Math.round(dist(crew.x, crew.y, P.x, P.y)) };
    // the player shoots one of a crew: the crew turns on the player and shoots back
    clearGangs(); clear(500); P.hp = 100; P.armor = 0; G.stars = 0;
    const s2 = freeSpotNear(P.x, P.y, 150, 200, false);
    const c2 = spawnCrew(s2.x, s2.y, GANG_DEFS[1]);
    for (const e of c2.members) allyGive(e, 'pistol');
    step(30);
    const t = c2.members[0];
    applyHit({ kind: 'ally', ent: t, x: t.x, y: t.y }, 30, 1, 0, 'player');
    res.hate = c2.hate > 0;
    const hpP = P.hp; let minHp = P.hp, wasted = false; for (let i = 0; i < 60 * 6; i++) { step(1); minHp = Math.min(minHp, P.hp); if (G.over) wasted = true; }
    res.attack = { hp0: hpP, minHp: Math.round(minHp), wasted, states: c2.members.map(e => e.state).join(',') };
    // a gun pointed at a crew: a warning first, then a fight
    clearGangs(); clear(500); P.hp = 100; G.over = null; P.downT = 0;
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
    render(); res.gl = gl.getError();
    res.bad = gangers.concat(raiders).filter(e => !Number.isFinite(e.x) || !Number.isFinite(e.y)).length;
    return res;
  });
  c.check('băng đảng tự xuất hiện quanh người chơi, mỗi nhóm 3–5 người', r.crews >= 1 && r.sizes.every(n => n >= 3 && n <= 5), { crews: r.crews, sizes: r.sizes });
  c.check('cùng băng mặc cùng một bộ đồ, băng khác mặc khác', r.outfit && r.differ);
  c.check('thành viên băng có vũ khí', r.armed);
  c.check('cảnh sát tới đột kích, xe cảnh sát nháy đèn', r.raid && r.raiders >= 2 && r.siren, { raiders: r.raiders, siren: r.siren });
  c.check('băng đảng và cảnh sát đấu súng, có người bị thương, có người ngã', r.fought && r.hurt && r.down);
  c.check('người chơi đứng ngoài không bị kéo vào', r.playerSafe, r.raidOver);
  c.check('bắn vào băng đảng: cả băng quay sang đánh người chơi', r.hate && r.attack.minHp < r.attack.hp0 && /fight|hunt/.test(r.attack.states), r.attack);
  c.check('bị cả băng bắn vẫn chống trả được vài giây (không gục ngay)', !r.attack.wasted, r.attack);
  c.check('chĩa súng vào băng: bị cảnh cáo trước', !!r.warn && !r.warnHate, { warn: r.warn });
  c.check('cứ chĩa súng mãi: băng lao vào đánh', r.aimHate);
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
