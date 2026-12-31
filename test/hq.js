// Gang HQs: join a gang, đàn em follow, services at the HQ, friends and rivals on the street
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('hq');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    G.money = 1000000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; mates.length = 0;
    res.hqs = GANG_HQ.length; res.hqOk = GANG_HQ.every(H => !solidAt(H.x, H.y) && H.x > 0 && H.x < SPAN && H.y > 0 && H.y < SPAN);
    const H = GANG_HQ[3];
    P.x = H.x; P.y = H.y; P.vx = P.vy = 0; step(2);
    res.near = hqNear() === H;
    res.guards = GANG.crews.some(cr => cr.hq === H);
    teamAction(); res.opened = G.state === 'hq';
    const shirt0 = P.look.shirt;
    document.getElementById('hqJoin').click();
    res.joined = G.gang === H.idx && P.look.shirt === H.def.shirt && G.money === 1000000 - HQ_JOIN;
    res.dans = mates.filter(m => m.gang === H.idx && m.capCol === H.def.cap).length;
    P.hp = 40; P.armor = 0; document.getElementById('hqHeal').click(); res.heal = P.hp === PLAYER_HP && P.armor >= 60;
    P.ammo.pistol = 5; document.getElementById('hqAmmo').click(); res.ammo = P.ammo.pistol > 5;
    document.getElementById('hqHire').click(); res.hire = mates.length === 3;
    setStars(2); hqRender(); document.getElementById('hqHide').click(); res.hide = G.stars === 0;
    save(); const s = loadSave(); res.saved = s.gang && s.gang.g === H.idx && s.gang.look.shirt === shirt0 && s.team.filter(t => t.cap === H.def.cap).length === 3;
    document.getElementById('hqLeave').click(); res.closed = G.state === 'play';
    // on the street: the own gang greets and helps, a rival gang attacks on sight
    for (const cr of GANG.crews.slice()) for (const e of cr.members) e.gone = true;
    clearGangs(); GANG.spawnT = 9999;
    const n = nodes[Math.floor(14 * 14 / 2) - 30]; P.x = n.x + 26; P.y = n.y + 20; for (const m of mates) { m.x = P.x + 20; m.y = P.y; }
    const own = spawnCrew(P.x + 60, P.y, H.def);
    P.weapon = 'pistol'; P.ammo.pistol = 30; IN.mouse.aim = true; P.a = P.aimYaw = Math.atan2(own.y - P.y, own.x - P.x);
    step(60 * 3); IN.mouse.aim = false; step(5);
    res.ownCalm = own.hate <= 0;
    const rivalDef = GANG_DEFS[(H.idx + 1) % GANG_DEFS.length];
    const rival = spawnCrew(P.x - 120, P.y, rivalDef);
    step(30);
    res.rivalCalm = rival.hate > 0; gangHurt(rival.members[0], 1, 1, 0, 'player'); step(2);
    res.rivalHate = rival.hate > 0;
    const foes = gangFoes(own.members[0]);
    res.ownFights = rival.members.some(e => foes.includes(e));
    G.money = 1000000;
    // leaving the gang: own clothes back, the đàn em go home
    P.x = H.x; P.y = H.y; openHQ(H); document.getElementById('hqQuit').click(); closeHQ();
    res.left = G.gang === -1 && P.look.shirt === shirt0 && mates.filter(m => m.gang >= 0).length === 0;
    // drawn on the maps
    G.state = 'play'; openMap(); drawBigMap(); res.mapHits = BM.hits.filter(h => /TRỤ SỞ BĂNG/.test(h.name)).length; closeMap();
    render(); drawMini(); res.gl = gl.getError();
    return res;
  });
  c.check('có 4 trụ sở băng đảng trong thành phố', r.hqs === 4 && r.hqOk);
  c.check('đứng ở trụ sở: có người canh, bấm G mở trụ sở', r.near && r.guards && r.opened, r);
  c.check('gia nhập: mất 50.000₫, mặc đồ của băng, 2 đàn em đi theo', r.joined && r.dans === 2, { joined: r.joined, dans: r.dans });
  c.check('tiện ích ở trụ sở: hồi máu + áo giáp, đạn, thuê đàn em, lánh mặt cảnh sát', r.heal && r.ammo && r.hire && r.hide, r);
  c.check('lưu băng đảng và đàn em', r.saved);
  c.check('ra khỏi trụ sở thì chơi tiếp', r.closed);
  c.check('anh em cùng băng không nổi giận khi bị chĩa súng', r.ownCalm);
  c.check('băng khác để yên tới khi bị đánh, lúc đó anh em trong băng đánh cùng', !r.rivalCalm && r.rivalHate && r.ownFights, r);
  c.check('rời băng: mặc lại đồ cũ, đàn em về', r.left);
  c.check('4 trụ sở hiện trên bản đồ, rê chuột xem được tên', r.mapHits === 4, { hits: r.mapHits });
  c.check('WebGL không lỗi', r.gl === 0);
  // save slots: save into a slot, load it back (money and position come back)
  const sl = await g.page.evaluate(() => {
    const out = {}; G.state = 'play'; G.mission = null; P.active = true;
    G.money = 777000; const n = nodes[40]; P.x = n.x + 26; P.y = n.y + 20; const x0 = P.x, y0 = P.y;
    openPause(); document.getElementById('pSave').click(); out.rows = document.querySelectorAll('.slotrow').length;
    document.querySelectorAll('.slotrow button')[1].click(); out.saved = !!slotRead(1);
    G.money = 5; P.x = START.x; P.y = START.y;
    document.getElementById('slotBack').click(); out.back = G.state === 'pause';
    document.getElementById('pLoad').click(); document.querySelectorAll('.slotrow button')[1].click();
    out.loaded = G.state === 'play' && G.money === 777000 && dist(P.x, P.y, x0, y0) < 1;
    return out;
  });
  c.check('lưu game vào ô 2 trong 5 ô, tải lại đúng tiền và chỗ đứng', sl.rows === 5 && sl.saved && sl.back && sl.loaded, sl);
  c.done(g.errors);
  await g.browser.close();
})();
