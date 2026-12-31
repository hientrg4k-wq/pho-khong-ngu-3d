// Cơ sở làm ăn của băng (6x-biz.js): buy, money piles up, collect, upgrade, raids, save, leaving the gang
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('biz');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    G.money = 3000000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0; HQ.guard = false; TURF.atkT = 1e9;
    G.gang = -1; G.tt = false; G.rep = 0; bizReset(); BIZR.t = 1e9;
    // four spots on city pavements, apart from each other and from the HQs and shops
    res.sites = BIZ.length === 4 && BIZ.every(B => !onRoadway(B.x, B.y) && !solidAt(B.x, B.y) && B.x > 0 && B.x < SPAN && B.y > 0 && B.y < SPAN)
      && BIZ.every(B => BIZ.every(o => o === B || dist(o.x, o.y, B.x, B.y) > 400)) && BIZ.every(B => GANG_HQ.concat(SHOPS).every(o => dist(o.x, o.y, B.x, B.y) > 150));
    const K = BIZ[0], X = BIZ[1];
    // G in the ring opens the screen
    P.x = K.x; P.y = K.y; step(2);
    res.near = bizNear() === K;
    teamAction(); res.open = G.state === 'biz' && !document.getElementById('bizScreen').hidden && /KARAOKE/.test(document.getElementById('bizName').textContent);
    // not in a gang: can't buy
    let m0 = G.money; res.noGang = bizBuy(K) === false && !K.own && G.money === m0;
    G.gang = 0; bizRender();
    // the xưởng needs Tay chân
    res.lowRank = bizBuy(X) === false && !X.own;
    m0 = G.money; const rep0 = G.rep;
    document.querySelector('#bizList button').click();
    res.buy = K.own && m0 - G.money === K.K.price && G.rep === rep0 + 5;
    closeBiz(); res.closed = G.state === 'play' && document.getElementById('bizScreen').hidden;
    // money piles up (only in a gang), up to the cap
    bizUpdate(BIZ_TICK); res.tick = Math.round(K.cash) === K.K.pay;
    bizUpdate(1e5); res.cap = K.cash === bizCap(K);
    m0 = G.money; const got = bizCollect(K); res.collect = got === bizCap(K) && G.money - m0 === got && K.cash < 1;
    m0 = G.money; const uc = bizUpCost(K); res.up = bizUpgrade(K) && K.lv === 2 && m0 - G.money === uc;
    K.cash = 0; bizUpdate(BIZ_TICK); res.tick2 = Math.round(K.cash) === K.K.pay * 2;
    G.gang = -1; K.cash = 0; bizUpdate(BIZ_TICK); res.noPayOut = K.cash === 0; G.gang = 0;
    // a raid: get there, beat them
    P.x = K.x + 2000 > SPAN ? K.x - 2000 : K.x + 2000; P.y = K.y; step(1);
    BIZR.t = 0.001; bizUpdate(0.01);
    res.raid = !!BIZR.on && BIZR.on.B === K && !!G.waypoint && /BỊ PHÁ/.test(document.getElementById('bigT').textContent);
    step(2); res.obj = /Giữ/.test((bizObjective() || [''])[0]);
    P.x = K.x; P.y = K.y + 20; step(3);
    const R = BIZR.on;
    res.spawned = R.spawned && R.crews.length === 2 && R.crews.every(cr => cr.hate === raidHate() && cr.members.length >= 3);
    for (const cr of R.crews) for (const e of cr.members) e.state = 'down';
    m0 = G.money; const rep1 = G.rep; step(2);
    res.won = !BIZR.on && G.money - m0 === BIZ_DEFEND * K.lv && G.rep === rep1 + 8;
    // a raid lost: the cash is gone, the business shuts for a while
    P.x = K.x + 2000 > SPAN ? K.x - 2000 : K.x + 2000; P.y = K.y; step(1);
    K.cash = 5000; BIZR.t = 0.001; bizUpdate(0.01); BIZR.on.t = 0.001; bizUpdate(0.01);
    res.lost = !BIZR.on && K.cash === 0 && K.shutT > 0;
    bizUpdate(BIZ_TICK); res.shutNoPay = K.cash === 0;
    // saved and loaded again
    K.shutT = 0; K.cash = 1234;
    const sv = hqSaveData().biz; bizReset(); bizRestore(sv);
    res.saved = K.own && K.lv === 2 && K.cash === 1234 && !X.own;
    // the drawing
    render(); drawMini(); openMap(); drawBigMap(); closeMap(); res.gl = gl.getError();
    // leaving the gang: the businesses are gone
    leaveGang(); res.left = BIZ.every(B => !B.own);
    return res;
  });
  c.check('4 cơ sở trên vỉa hè thành phố, cách xa nhau', r.sites);
  c.check('đứng trong vòng bấm G mở màn hình cơ sở', r.near && r.open);
  c.check('chưa vào băng thì không mua được', r.noGang);
  c.check('chưa đủ cấp thì không mua được xưởng độ xe', r.lowRank);
  c.check('mua quán karaoke: trừ tiền, +5 uy tín', r.buy);
  c.check('đóng màn hình quay lại chơi', r.closed);
  c.check('tiền vào két theo thời gian, đầy thì dừng', r.tick && r.cap, r);
  c.check('thu tiền trong két', r.collect);
  c.check('nâng cấp: trừ tiền, làm ra gấp đôi', r.up && r.tick2, r);
  c.check('rời băng (chưa ra) thì không làm ra tiền', r.noPayOut);
  c.check('băng khác tới phá: báo, chỉ đường, dòng mục tiêu', r.raid && r.obj, r);
  c.check('tới nơi thì 2 nhóm băng địch xuất hiện', r.spawned);
  c.check('đánh lui: thưởng tiền và uy tín', r.won, r);
  c.check('không giữ được: mất tiền két, đóng cửa, không làm ra tiền', r.lost && r.shutNoPay);
  c.check('lưu và tải lại cơ sở', r.saved);
  c.check('WebGL không lỗi', r.gl === 0);
  c.check('rời băng thì mất cơ sở', r.left);
  c.done(g.errors);
  await g.browser.close();
})();
