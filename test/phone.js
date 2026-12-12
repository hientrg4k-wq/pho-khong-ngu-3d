// Gọi điện cho băng (6u-phone.js): L outside the big war brings a carload of the player's own gang
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('phone');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    G.money = 1000000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0;
    G.gang = -1; G.tt = false;
    const n = nodes[Math.floor(14 * 14 / 2) - 30]; P.x = n.x + 26; P.y = n.y + 20; P.vx = P.vy = 0; step(2);
    // not in a gang: no call
    res.noGang = gangPhone() === false && /chưa vào băng/.test(phoneWhy()) && !PHONE.crew;
    // in Hắc Long: the call goes out
    G.gang = 0; const m0 = G.money;
    res.called = gangPhone() === true && !!PHONE.crew && PHONE.crew.def === GANG_DEFS[0] && G.money === m0 - PHONE_COST;
    res.cars = TURF.cars.filter(v => v.backup === PHONE.crew && v.riders.length).length;
    res.carDist = Math.round(Math.min(...TURF.cars.filter(v => v.backup === PHONE.crew).map(v => dist(v.x, v.y, P.x, P.y))));
    res.again = gangPhone() === false && /đang lái xe tới/.test(phoneWhy());
    res.objComing = (phoneObjective() || [''])[0].includes('đang lái xe tới');
    G.state = 'play'; openMap(); drawBigMap(); res.mapHit = BM.hits.some(h => /ĐÀN EM BĂNG/.test(h.name)); closeMap(); G.state = 'play';
    // the car drives in and the crew gets out
    let t = 0; while (!PHONE.here && t < 90) { step(60); t++; }
    res.arriveT = t; res.here = PHONE.here;
    step(60 * 4);
    const crew = PHONE.crew, live = () => gangAlive(crew.members);
    const near = () => live().filter(e => dist(e.x, e.y, P.x, P.y) < 140).length;
    res.n = live().length; res.near = near();
    res.objHere = (phoneObjective() || [''])[0].includes('đi cùng anh');
    // the player walks on: they follow
    const n2 = nodes[Math.floor(14 * 14 / 2) - 29]; P.x = (P.x + n2.x) / 2; P.y = (P.y + n2.y) / 2 + 20; P.vx = P.vy = 0;
    step(60 * 10); res.follow = near(); res.followDist = Math.round(dist(crew.mx, crew.my, P.x, P.y));
    // a rival crew after the player: they fight it; a cop close by while not wanted: left alone
    const rival = spawnCrew(P.x - 120, P.y, GANG_DEFS[1]); gangProvoke(rival);
    const foes = gangFoes(live()[0]);
    res.fightRival = rival.members.some(e => foes.includes(e));
    res.friendly = friendlyCrew(crew) && phoneCrew(crew);
    for (const e of rival.members) e.gone = true;
    // time up: they walk off, and the next call waits
    PHONE.stayT = 0.01; step(3);
    res.leaving = PHONE.leaving && PHONE.cd > 0 && gangPhone() === false && /Chờ/.test(phoneWhy());
    // gone once out of sight
    for (const e of crew.members) { e.x = P.x + 3000; e.y = P.y; }
    step(60); res.gone = PHONE.crew === null;
    // Trẻ Trâu: two bikes of their own
    G.gang = -1; G.tt = true; PHONE.cd = 0; G.money = 1000000;
    res.tt = gangPhone() === true && PHONE.crew.def === BIKER_DEF && TURF.cars.filter(v => v.backup === PHONE.crew).every(v => v.type === 'moto');
    // leaving the gang: they go home
    G.tt = false; step(3); res.dismiss = PHONE.leaving;
    render(); drawMini(); res.gl = gl.getError();
    return res;
  });
  c.check('chưa vào băng thì không gọi được', r.noGang);
  c.check('đã vào băng: gọi được, trừ tiền, xe đàn em xuất hiện ngoài tầm nhìn', r.called && r.cars >= 1 && r.carDist > 300, r);
  c.check('đang có xe tới thì không gọi thêm', r.again);
  c.check('dòng mục tiêu và bản đồ lớn báo xe đang tới', r.objComing && r.mapHit, r);
  c.check('xe lái tới, đàn em xuống xe cạnh anh', r.here && r.n >= 3 && r.near >= 3, r);
  c.check('đàn em đi theo anh', r.objHere && r.follow >= 3, r);
  c.check('đàn em đánh băng khác đang đuổi anh', r.fightRival && r.friendly, r);
  c.check('hết giờ thì về, chờ mới gọi lại được, khuất tầm nhìn thì biến mất', r.leaving && r.gone, r);
  c.check('Trẻ Trâu gọi thì tới bằng xe máy', r.tt, r);
  c.check('rời băng thì đàn em bỏ về', r.dismiss);
  c.check('WebGL không lỗi', r.gl === 0);
  await g.browser.close();
  c.done(g.errors);
})();
