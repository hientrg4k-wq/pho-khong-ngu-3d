// Việc từ đại ca (6v-bossjobs.js): the 4 jobs given at the gang's HQ, money and uy tín
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('bossjob');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    G.money = 1000000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0; HQ.guard = false;
    G.gang = -1; G.tt = false; G.rep = 0; G.bossJobN = 0;
    const H = GANG_HQ[0];
    const atHQ = () => { if (P.car) exitCar(true); P.x = H.x; P.y = H.y; P.vx = P.vy = 0; step(2); openHQ(H); };
    const btn = () => document.getElementById('hqJob');
    atHQ(); res.noMember = btn().hidden && !!bossJobWhy(H); closeHQ();
    G.gang = 0;
    const take = () => { atHQ(); const t = btn().textContent, ok = !btn().hidden && !btn().disabled; btn().click(); return { t, ok, m: G.mission }; };
    const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    // 1. chở hàng
    let money = G.money, j = take(), m = j.m;
    res.cho = { btn: j.ok && /CHỞ HÀNG/.test(j.t), started: !!m && m.kind === 'cho' && G.state === 'play' && !!m.car };
    enterCar(m.car); step(5); res.cho.go = m.stage === 'go';
    const s0 = { x: m.car.x, y: m.car.y }, p4 = lerp(s0, m.dest, 0.45); m.car.x = p4.x; m.car.y = p4.y; step(3); res.cho.amb = m.amb.length;
    m.car.x = m.dest.x + 10; m.car.y = m.dest.y + 10; m.car.vx = m.car.vy = 0; m.car.vf = 0; step(10);
    res.cho.win = !G.mission && G.rep === 10 && G.money === money + BOSSJOB.cho.pay;
    // 2. đánh úp
    money = G.money; j = take(); m = j.m;
    res.up = { btn: /ĐÁNH ÚP/.test(j.t), started: !!m && m.kind === 'up' && m.crew.members.length === 5 && m.crew.def !== GANG_DEFS[0] };
    exitCar(true); P.x = m.crew.x + 150; P.y = m.crew.y; step(10);
    res.up.fight = m.stage === 'fight' && m.crew.hate > 0;
    for (const e of m.crew.members) gangHurt(e, 1e5, 1, 0, 'player');
    step(10); res.up.win = !G.mission && G.rep === 22 && G.money === money + BOSSJOB.up.pay;
    // 3. hộ tống
    money = G.money; j = take(); m = j.m;
    res.ho = { btn: /HỘ TỐNG/.test(j.t), started: !!m && m.kind === 'ho' && !!m.vip && m.vip.vip === GANG_DEFS[0] };
    const mine = makeVehicle('sedan', m.vip.x - Math.cos(m.vip.a) * 70, m.vip.y - Math.sin(m.vip.a) * 70, m.vip.a, { role: 'player' }); enterCar(mine);
    step(5); res.ho.go = m.stage === 'go';
    const v0 = { x: m.vip.x, y: m.vip.y }; step(60 * 8); res.ho.moved = Math.round(dist(v0.x, v0.y, m.vip.x, m.vip.y));
    const h4 = lerp(v0, m.dest, 0.5); m.vip.x = h4.x; m.vip.y = h4.y; mine.x = h4.x - 60; mine.y = h4.y; step(3); res.ho.amb = m.amb.length;
    m.vip.x = m.dest.x + 5; m.vip.y = m.dest.y; mine.x = m.vip.x - 80; mine.y = m.vip.y; step(5);
    res.ho.win = !G.mission && G.rep === 34 && G.money === money + BOSSJOB.ho.pay;
    // 4. thu bảo kê
    money = G.money; j = take(); m = j.m;
    res.thu = { btn: /THU BẢO KÊ/.test(j.t), started: !!m && m.kind === 'thu' && m.shops.length === 3 };
    for (let k = 0; k < 3; k++) {
      const s = m.shops[k]; P.x = s.x; P.y = s.y; P.vx = P.vy = 0; step(10);
      if (k === m.held) {
        res.thu.guard = !!s.guard && s.guard.members.length === 4;
        step(30); const got0 = m.got; P.x = s.x; P.y = s.y; step(60 * 3); res.thu.blocked = m.got === got0;
        for (const e of s.guard.members) gangHurt(e, 1e5, 1, 0, 'player');
      }
      for (let t = 0; t < 60 * 4 && !s.done; t++) { P.x = s.x; P.y = s.y; P.vx = P.vy = 0; step(1); }
    }
    res.thu.back = m.stage === 'back' && m.got === 3;
    P.x = H.x; P.y = H.y; step(5);
    res.thu.win = !G.mission && G.rep === 44 && G.money >= money + BOSSJOB.thu.pay;   // (a job of the day may pay on top)
    // a lost job: the van blown up
    j = take(); m = j.m; res.again = m && m.kind === 'cho';
    m.car.dead = true; step(3); res.fail = !G.mission && G.rep === 44;
    res.save = hqSaveData().rep === 44 && hqSaveData().bj === 5;
    // no job while wanted
    setStars(2); atHQ(); res.wanted = btn().disabled && /CÔNG AN/.test(btn().textContent); closeHQ(); setStars(0);
    render(); drawMini(); res.gl = gl.getError();
    return res;
  });
  c.check('chưa vào băng thì không có việc', r.noMember);
  c.check('chở hàng: nhận việc, lên xe hàng, băng khác cho xe đuổi, giao xong được tiền + uy tín', r.cho.btn && r.cho.started && r.cho.go && r.cho.amb >= 1 && r.cho.win, r.cho);
  c.check('đánh úp: nhóm băng khác 5 người, tới gần là đánh, hạ hết là xong', r.up.btn && r.up.started && r.up.fight && r.up.win, r.up);
  c.check('hộ tống: xe anh em chờ anh rồi lái đi, có xe băng khác tới chặn, tới nơi là xong', r.ho.btn && r.ho.started && r.ho.go && r.ho.moved > 150 && r.ho.amb >= 1 && r.ho.win, r.ho);
  c.check('thu bảo kê: 3 tiệm, một tiệm có băng khác giữ, mang tiền về trụ sở', r.thu.btn && r.thu.started && r.thu.guard && r.thu.blocked && r.thu.back && r.thu.win, r.thu);
  c.check('xe hàng nổ là thất bại, không có uy tín', r.again && r.fail);
  c.check('lưu uy tín và việc tiếp theo', r.save);
  c.check('đang bị truy nã thì đại ca không giao việc', r.wanted);
  c.check('WebGL không lỗi', r.gl === 0);
  // Trẻ Trâu (HQ = the bike lot in Gia Lâm): every job can be taken there and the van job can be finished
  const t = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    if (G.mission) G.mission = null;
    leaveGang(); G.money = 1e8; G.stars = 0; joinTT(); const H = TT_HQ; P.x = H.x; P.y = H.y + 30; step(3);
    const res = { member: hqMember(H), kinds: {} };
    for (let i = 0; i < 4; i++) { G.bossJobN = i; G.mission = null; HQ.open = H; res.kinds[BOSSJOB_KINDS[i]] = bossJobStart(H); if (i < 3) G.mission = null; }
    const m = G.mission; res.thuFar = m && m.shops.every(s => dist(s.x, s.y, H.x, H.y) > 300);
    G.mission = null; G.bossJobN = 0; HQ.open = H; bossJobStart(H); const c = G.mission;
    enterCar(c.car); step(5); c.car.x = c.dest.x; c.car.y = c.dest.y; c.car.vf = c.car.vx = c.car.vy = 0; P.x = c.car.x; P.y = c.car.y; const rep = G.rep; step(5);
    res.choWin = !G.mission && G.rep > rep;
    return res;
  });
  c.check('Trẻ Trâu: nhận được cả 4 việc ở bãi xe, chở hàng xong được uy tín', t.member && Object.values(t.kinds).every(x => x) && t.thuFar && t.choWin, t);
  c.done(g.errors);
  await g.browser.close();
})();
