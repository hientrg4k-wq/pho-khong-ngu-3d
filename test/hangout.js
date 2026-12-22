// Vào quán: ngồi nhậu, say, chợ hồi máu, karaoke / bar bấm theo nhịp (6zk-hangout.js).
// Run: npm run build && node test/hangout.js [thư mục ảnh]
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('hangout');
  const g = await openGame({ width: 960, height: 540 });
  const dir = process.argv[2];
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = { err: [] };
    const tryR = (k, f) => { try { f(); } catch (e) { res.err.push(k + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
    G.stars = 0; G.money = 2000000;
    const go = (V, u, w) => { const [x, y] = clPt(V, u || 0, w === undefined ? 4 : w); P.x = x; P.y = y; P.vx = P.vy = 0; step(70); };
    const N = CL.V.find(V => V.k === 'nhau'), D = CL.V.find(V => V.k === 'dem'), K = CL.V.find(V => V.k === 'karaoke'), M = CL.V.find(V => V.k === 'cho');
    // quán nhậu: hint, sit down, order, toast, stand up
    G.clockLock = 20 * 60;
    tryR('nhau', () => {
      go(N); res.hint = clHint();
      const m0 = G.money; clSitDown(N); step(30);
      res.sit = { on: !!CLP.sit, paid: m0 - G.money, d: +dist(P.x, P.y, CLP.sit.x, CLP.sit.y).toFixed(1), drunk: +CLP.drunk.toFixed(2) };
      clSitMenu(); res.menu = G.state; storyChoose(0); res.beer = +CLP.drunk.toFixed(2);
      clSitMenu(); storyChoose(2); step(5); res.dzo = CLP.drinks;
      const hp0 = P.hp = PLAYER_HP * 0.4; clSitMenu(); storyChoose(1); res.snack = P.hp > hp0;
      IN.keys.add('w'); step(5); IN.keys.delete('w'); res.stood = !CLP.sit;
      render(); drawOverlay();
    });
    // drunk: walking direction wobbles
    tryR('drunk', () => { CLP.drunk = 1; G.t = 1.2; const cc = { mx: 1, my: 0 }; clDrunkCtl(cc); res.wob = +Math.abs(Math.atan2(cc.my, cc.mx)).toFixed(2); CLP.drunk = 0; });
    // too much: falls down
    tryR('fall', () => { CLP.drunk = 1.35; clDrink(0.2); res.fell = P.downT > 0 && CLP.fell === 1; P.downT = 0; CLP.drunk = 0; step(10); });
    // the market heals
    G.clockLock = 9 * 60;
    tryR('cho', () => { go(M, M.stalls[2], -2); res.choHint = clHint(); P.hp = PLAYER_HP * 0.3; const h0 = P.hp, m0 = G.money; clAction(); res.choMenu = G.state; storyChoose(2); res.cho = { hp: P.hp > h0 + PLAYER_HP * 0.35, paid: m0 - G.money }; });
    // closed at night: the market says so
    G.clockLock = 23 * 60;
    tryR('cho2', () => { go(M, M.stalls[2], -2); res.choShut = clHint(); });
    // karaoke: sing every note on time
    G.clockLock = 21 * 60;
    tryR('kara', () => {
      go(K); res.karaHint = clHint(); const m0 = G.money;
      karaStart(K, CL_SONGS[0]); res.inside = KARA.on && !!CLP.sit;
      let n = 0;
      while (KARA.on && !KARA.res && n++ < 60 * 80) {
        update(1 / 60, 1 / 60); updateCamera(1 / 60);
        const N1 = KARA.notes[KARA.i]; if (N1 && N1.hit === null && Math.abs(N1.t - karaNow()) < 0.02) karaHit();
        if (n === 600) { render(); drawOverlay(); }
      }
      res.kara = { pct: KARA.res && KARA.res.pct, prize: KARA.res && KARA.res.prize, money: G.money - m0, best: CLP.best.pkn };
      step(60 * 5); res.out = !KARA.on && !CLP.sit;
    });
    // the dance floor: miss everything
    G.clockLock = 23 * 60;
    tryR('club', () => {
      go(D, D.clubs[1].u); res.clubHint = clHint();
      karaStart(D, CL_CLUB, D.clubs[1]); step(60 * 50);
      res.club = { on: KARA.on, played: KARA.played };
      // a hit with no note near is "lạc nhịp"
    });
    tryR('quit', () => { karaStart(K, CL_SONGS[2]); step(60); karaEnd(); res.quit = !KARA.on && !CLP.sit; });
    // the open-air bar in the park: cocktail, a stool at the counter, dancing on the floor
    G.clockLock = 22 * 60;
    tryR('bar', () => {
      const B = CL.V.find(V => V.k === 'bar'); go(B, 0, 30); res.barHint = clHint();
      const m0 = G.money, d0 = CLP.drunk; clAction(); res.barMenu = G.state; storyChoose(0); res.cocktail = { paid: m0 - G.money, drunk: CLP.drunk > d0 };
      clAction(); storyChoose(1); step(10); res.stool = { on: !!(CLP.sit && CLP.sit.bar), d: CLP.sit ? +dist(P.x, P.y, CLP.sit.x, CLP.sit.y).toFixed(1) : -1, hint: clHint() };
      clSitMenu(); storyChoose(3); res.stoolUp = !CLP.sit; CLP.drunk = 0;
      go(B, 0, 30); const m1 = G.money; clAction(); storyChoose(2);
      const F = CL_BAR_FLOOR, L0 = clLocal(B, P.x, P.y);
      res.dance = { on: KARA.on && KARA.outdoor, paid: m1 - G.money, floor: L0.u > F.u0 && L0.u < F.u1 && L0.w > F.w0 && L0.w < F.w1 };
      let n = 0; while (KARA.on && !KARA.res && n++ < 60 * 70) { update(1 / 60, 1 / 60); updateCamera(1 / 60); const N1 = KARA.notes[KARA.i]; if (N1 && N1.hit === null && Math.abs(N1.t - karaNow()) < 0.02) karaHit(); if (n === 400) { render(); drawOverlay(); } }
      res.dance.pct = KARA.res && KARA.res.pct; res.dance.prize = KARA.res && KARA.res.prize;
      step(60 * 5); const L1 = clLocal(B, P.x, P.y); res.dance.after = !KARA.on && !CLP.sit && Math.abs(L1.u - L0.u) < 2 && Math.abs(L1.w - L0.w) < 2;
      CLP.drunk = 0;
    });
    // the beer garden in the other park: sit at a table there
    G.clockLock = 20 * 60;
    tryR('garden', () => {
      const Gd = CL.V.find(V => V.garden); go(Gd, 0, 40); res.gardenHint = clHint();
      clSitDown(Gd); step(10); const L = CLP.sit && clLocal(Gd, P.x, P.y);
      res.garden = { on: !!CLP.sit, inGarden: !!L && Math.abs(L.u) < 60 && Math.abs(L.w) < 48 };
      // every seat taken: someone gets up for the player
      if (CLP.sit) clStand(); let nF = 0;
      for (const T of Gd.tables) for (const [su, sw] of CL_SEATS) { const [x, y] = clPt(Gd, T.u + su, T.w + sw); if (!Gd.peds.some(p => p.job && p.job.sit && dist2(p.x, p.y, x, y) < 9)) { const p = clAdd(Gd, 'drink', T.u + su, T.w + sw, 0, { sit: true, T }); p.x = x; p.y = y; nF++; } }
      const y0 = CLP.yields || 0; clSitDown(Gd); res.yield = { on: !!CLP.sit, n: (CLP.yields || 0) - y0, filled: nF };
      clStand(); CLP.drunk = 0;
    });
    // wanted: the bouncer will not let you in
    tryR('wanted', () => { G.stars = 2; go(D, D.clubs[0].u); clAction(); res.refuse = G.state === 'play' && !KARA.on; G.stars = 0; });
    return res;
  });
  console.log(JSON.stringify(r));
  if (dir) {
    await g.page.evaluate(() => { G.clockLock = 21 * 60; const K = CL.V.find(V => V.k === 'karaoke'); karaStart(K, CL_SONGS[1]); for (let i = 0; i < 60 * 9; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); const N1 = KARA.notes[KARA.i]; if (N1 && N1.hit === null && Math.abs(N1.t - karaNow()) < 0.02 && i % 3) karaHit(); } render(); drawOverlay(); });
    await g.page.screenshot({ path: dir + '/kara.png' });
    await g.page.evaluate(() => { karaEnd(); G.clockLock = 20 * 60; const N = CL.V.find(V => V.k === 'nhau'); const [x, y] = clPt(N, 0, 4); P.x = x; P.y = y; for (let i = 0; i < 80; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } clSitDown(N); CLP.drunk = 0.8; for (let i = 0; i < 60; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } render(); drawOverlay(); });
    await g.page.screenshot({ path: dir + '/sit.png' });
    await g.page.evaluate(() => { clStand(); CLP.drunk = 0; G.clockLock = 22 * 60; const B = CL.V.find(V => V.k === 'bar'); const [x, y] = clPt(B, 0, 30); P.x = x; P.y = y; for (let i = 0; i < 80; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } clDance(B); for (let i = 0; i < 60 * 6; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } render(); drawOverlay(); });
    await g.page.screenshot({ path: dir + '/dance.png' });
  }
  c.check('không lỗi', r.err.length === 0 && g.errors.length === 0, r.err.concat(g.errors));
  c.check('gợi ý ở quán nhậu', /NGỒI NHẬU/.test(r.hint || ''), r.hint);
  c.check('ngồi xuống ghế, trả tiền bia, hơi say', r.sit && r.sit.on && r.sit.paid === 20000 && r.sit.d < 1 && r.sit.drunk > 0, r.sit);
  c.check('thực đơn khi ngồi: thêm bia, dzô, đồ nhắm', r.menu === 'choice' && r.beer > r.sit.drunk && r.dzo >= 3 && r.snack, [r.menu, r.beer, r.dzo, r.snack]);
  c.check('đi thì đứng dậy', r.stood, r.stood);
  c.check('say thì đi loạng choạng, quá say thì gục', r.wob > 0.2 && r.fell, [r.wob, r.fell]);
  c.check('chợ: mua hoa quả hồi máu', /CHỢ/.test(r.choHint || '') && r.choMenu === 'choice' && r.cho.hp && r.cho.paid === 30000, [r.choHint, r.cho]);
  c.check('chợ đêm đóng cửa', /ĐÓNG CỬA/.test(r.choShut || ''), r.choShut);
  c.check('karaoke: hát đúng hết được thưởng, kỷ lục, ra lại cửa', /KARAOKE/.test(r.karaHint || '') && r.inside && r.kara.pct >= 95 && r.kara.prize === 50000 && r.kara.money === 50000 && r.kara.best >= 95 && r.out, [r.karaHint, r.kara, r.out]);
  c.check('bar: nhảy xong tự ra', /VÀO/.test(r.clubHint || '') && !r.club.on && r.club.played >= 2, [r.clubHint, r.club]);
  c.check('bỏ dở thì ra về', r.quit, r.quit);
  c.check('bị truy nã: bảo vệ không cho vào', r.refuse, r.refuse);
  c.check('bar ngoài trời: gợi ý, gọi cocktail (trả tiền, say)', /COCKTAIL/.test(r.barHint || '') && r.barMenu === 'choice' && r.cocktail.paid === 70000 && r.cocktail.drunk, [r.barHint, r.cocktail]);
  c.check('bar ngoài trời: ngồi ghế cao ở quầy, đứng dậy', r.stool && r.stool.on && r.stool.d < 1 && /QUẦY BAR/.test(r.stool.hint) && r.stoolUp, [r.stool, r.stoolUp]);
  c.check('bar ngoài trời: nhảy trên sàn, đúng nhịp được thưởng, xong vẫn đứng trên sàn', r.dance && r.dance.on && r.dance.paid === 50000 && r.dance.floor && r.dance.pct >= 95 && r.dance.prize === 80000 && r.dance.after, r.dance);
  c.check('quán kín chỗ: có người nhường ghế', r.yield && r.yield.on && r.yield.n === 1, r.yield);
  c.check('bia hơi ngoài trời trong công viên: ngồi được', /NGỒI NHẬU/.test(r.gardenHint || '') && r.garden.on && r.garden.inGarden, [r.gardenHint, r.garden]);
  await g.browser.close(); c.done();
})();
