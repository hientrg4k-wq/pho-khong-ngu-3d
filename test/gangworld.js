// Thế giới băng tự sống (6zf-gangworld.js): gangs move on each other's zones by themselves. Far away the
// odds settle it, near the camera both gangs really fight in the zone; news, the HQ board, saving.
// Run: npm run build && node test/gangworld.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('gangworld');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const goTo = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y; };
    GWAR.on = true; GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; G.stars = 0; CHEAT.god = true; HQ.guard = false;
    clearGangs();
    // ---- far away: the fight starts by itself and the odds settle it ----
    const far = { x: NORTH.x0 + 300, y: NORTH.y0 + 300 };
    goTo(far.x, far.y);
    const own0 = ZONES.map(z => z.own);
    GWAR.t = 0.01; step(3);
    res.started = GWAR.fights.length;
    const F0 = GWAR.fights[0];
    res.pickOk = !!F0 && F0.a !== F0.d && F0.z.own === F0.d && F0.d >= 0 && !F0.live;
    let wins = 0, ends = 0;
    for (let k = 0; k < 30; k++) {
      GWAR.fights.length = 0; ZONES.forEach((z, i) => { z.own = own0[i]; });
      const F = gwarStart(true); if (!F) continue;
      F.t = 0; step(1); ends += GWAR.fights.includes(F) ? 0 : 1; if (F.z.own === F.a) wins++;
    }
    res.ends = ends; res.wins = wins;
    res.news = GWAR.news.length;
    ZONES.forEach((z, i) => { z.own = own0[i]; }); GWAR.fights.length = 0; GWAR.t = 9999;
    // ---- near the camera: both gangs turn up and fight ----
    const z = ZONES.find(q => q.own >= 0 && q.own === q.home);
    const a = (z.own + 1) % GANG_DEFS.length;
    const F = { z, a, d: z.own, t: 60, live: false, A: [], D: [], told: false, id: 99 };
    GWAR.fights.push(F);
    TURF.on = false;   // no zone guards of their own: the fight brings the defenders
    goTo(z.cx + 500, z.cy); step(4);
    res.live = F.live; res.aN = F.A.length; res.dN = F.D.length;
    res.paired = F.A.every(cr => cr.war && F.D.includes(cr.war)) && F.D.every(cr => cr.war && F.A.includes(cr.war));
    res.atkGang = F.A.every(cr => cr.def === GANG_DEFS[a]) && F.D.every(cr => cr.def === GANG_DEFS[z.own]);
    // let them fight a while: someone gets hurt
    const hp0 = F.A.concat(F.D).reduce((s, cr) => s + cr.members.reduce((t, e) => t + e.hp, 0), 0);
    step(600);
    const hp1 = F.A.concat(F.D).reduce((s, cr) => s + (GANG.crews.includes(cr) ? cr.members.reduce((t, e) => t + Math.max(0, e.hp), 0) : 0), 0);
    res.hurt = hp1 < hp0;
    // a fresh fight where the defenders all go down: the attackers take the zone
    clearGangs(); GWAR.fights.length = 0; z.own = F.d;
    goTo(z.cx + 2500, z.cy); step(2);
    const F2 = { z, a, d: z.own, t: 60, live: false, A: [], D: [], told: false, id: 98 };
    GWAR.fights.push(F2); goTo(z.cx + 500, z.cy); step(4);
    for (const cr of F2.D) for (const e of cr.members) if (e.state !== 'down') gangHurt(e, 99999, 1, 0, 'mate');
    step(3);
    res.taken = F2.live && !GWAR.fights.includes(F2) && z.own === a;
    res.ownerNews = GWAR.news[0] || '';
    res.hot = GWAR.fights.some(q => q.z === z) === gwarHot(z);
    // the player's gang is attacked: word comes straight away
    clearGangs(); GWAR.fights.length = 0; ZONES.forEach((q, i) => { q.own = own0[i]; });
    goTo(far.x, far.y);
    G.gang = 0; const nNews = GWAR.news.length;
    let mineF = null; for (let k = 0; k < 40 && !mineF; k++) { const q = gwarStart(); if (q && q.d === 0) mineF = q; else GWAR.fights.length = 0; }
    res.mineWord = !!mineF && /băng mình/.test(GWAR.news[0]);
    G.gang = -1; GWAR.fights.length = 0;
    // ---- HQ board and saving ----
    res.board = gwarBoard();
    const sd = hqSaveData();
    res.saved = Array.isArray(sd.gw && sd.gw.n) && sd.gw.n.length === GWAR.news.length;
    GWAR.news = []; hqRestore(sd);
    res.restored = GWAR.news.length === sd.gw.n.length && GWAR.fights.length === 0;
    res.draw = (() => { try { render(); return 'ok'; } catch (e) { return String(e); } })();
    return res;
  });
  c.check('các băng tự đánh chiếm khu của nhau', r.started === 1 && r.pickOk, r);
  c.check('ở xa thì đánh theo tỉ lệ, có thắng có thua', r.ends === 30 && r.wins > 2 && r.wins < 28, { ends: r.ends, wins: r.wins });
  c.check('có tin nóng', r.news > 0);
  c.check('gần camera: hai băng kéo quân tới đánh thật', r.live && r.aN >= 1 && r.dN >= 1 && r.paired && r.atkGang, r);
  c.check('hai bên đánh nhau có người bị thương', r.hurt);
  c.check('bên giữ khu gục hết thì bên đánh chiếm được khu', r.taken && /chiếm/.test(r.ownerNews), r.ownerNews);
  c.check('băng mình bị đánh thì báo ngay', r.mineWord);
  c.check('màn hình trụ sở có bảng địa bàn và tin', /ĐỊA BÀN/.test(r.board) && /TIN BĂNG ĐẢNG/.test(r.board), r.board.slice(0, 120));
  c.check('lưu và tải lại tin', r.saved && r.restored);
  c.check('vẽ không lỗi', r.draw === 'ok' && g.errors.length === 0, [r.draw, g.errors.slice(0, 3)]);
  await g.browser.close();
  c.done();
})();
