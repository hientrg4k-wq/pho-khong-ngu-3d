// Joining the army: the tent, the uniform, points and ranks, marching, the night watch, the task, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('nhapngu');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = 0; };
    G.state = 'play'; CHEAT.god = true; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.mission = null; resetWeapons(); if (P.car) exitCar(true); G.gang = -1; G.own = null; G.tt = false; G.money = 0;
    let want = null; storyChoice = (t, s, o, cb) => { res.opts = o; const i = o.findIndex(q => q.startsWith(want)); if (i >= 0) { want = null; cb(i); } }; const desk = w => { want = w; put(NN.at.x, NN.at.y); step(1); return nnAction(); };
    // the tent
    G.clockLock = 9 * 60; put(NN.at.x, NN.at.y); step(60); res.free = !solidAt(NN.at.x, NN.at.y) && !circAt(NN.at.x, NN.at.y, 5) && !solidAt(-3294, 4945); res.man = NN.V.peds.length; res.h0 = clHint(); const shirt = P.look.shirt;
    desk('Đăng ký'); res.join = [NN.on, NN.uni, P.look.shirt !== shirt, nnRank(), nnHint()]; render(); res.gl0 = gl.getError();
    // what a recruit may not do yet; the pay once a day
    desk('Nhiệm vụ'); desk('Xin 2'); desk('Mượn'); res.no = [!!NN.job, mates.length, !!NN.car]; desk('Lĩnh'); const m1 = G.money; desk('Lương'); res.pay = [m1, G.money, P.ammo.rifle > 0];
    // marching with the squad
    put(-3110, 5230); step(80); let s = nnSlot(); put(s.x, s.y); step(1); res.h1 = nnHint(); nnAction(); const p0 = [P.x, P.y]; for (let k = 0; k < 8; k++) { for (let i = 0; i < 300 && NN.mar && (NN.mar.cd > 0 || Math.abs(nnU()) > 0.1); i++) step(1); if (k === 1) { res.mid = [dist(P.x, P.y, nnSlot().x, nnSlot().y), document.getElementById('kq').hidden, document.getElementById('kq').textContent]; } nnAction(); } res.mar = [!!NN.mar, NN.p, dist(p0[0], p0[1], P.x, P.y) | 0];
    s = nnSlot(); put(s.x, s.y); step(1); nnAction(); for (let k = 0; k < 8; k++) { for (let i = 0; i < 40; i++) step(1); nnAction(); } res.once = NN.p; NN.mar = null;
    // the range and the salute count too; out of uniform nothing counts
    KQ.sh = { n: 5, sum: 48, t: 0, cd: 0, x: P.x }; kqEnd(); res.bia = NN.p; nnUndress(); res.off = [P.look.shirt === shirt, nnGain(10, '', 'x'), NN.p]; nnDress();
    // the base by day: open in uniform, shut without
    put(BASE.cx, BASE.cy); step(60 * 6); res.base = ARMY.hostile; nnUndress(); step(60 * 6); res.base2 = ARMY.hostile; put(NN.at.x + 700, NN.at.y - 700); step(60 * 12); res.base3 = ARMY.hostile; nnDress();
    // up the ranks
    nnGain(60, 'x'); res.rank = [nnRank(), NN.p]; nnGain(300, 'x'); res.rank2 = nnRank(); desk('Xin 2'); res.men = [mates.length, mates.every(m => m.mil)]; desk('Mượn'); step(10); res.car = [!!NN.car, NN.car && NN.car.color]; mates.length = 0;
    // the night watch: round by the rings, the thief is caught
    desk('Nhận ca'); res.day = !!NN.duty; G.clockLock = 23 * 60; put(-3230, 4980); step(60); desk('Nhận ca'); res.duty = !!NN.duty; put(-3230, 4985); const q0 = NN.p, mo = G.money; let spy = 0, n = 0;
    while (NN.duty && n++ < 60 * 120) { const D = NN.duty, t = D.spy ? [D.spy.x, D.spy.y] : D.way[D.k], d = dist(P.x, P.y, t[0], t[1]) || 1; if (D.spy) spy++; P.x += (t[0] - P.x) / d * Math.min(d, 2.1); P.y += (t[1] - P.y) / d * Math.min(d, 2.1); P.vx = P.vy = 0; step(1); } res.gac = [NN.p - q0, G.money - mo, spy, n]; step(200); res.gone = NN.V.peds.filter(p => p.job.role === 'nnspy').length; desk('Nhận ca'); res.twice = !!NN.duty;
    // the task: the gang stands there, fights, is beaten; no stars for it
    G.clockLock = 10 * 60; step(5); G.stars = 0; desk('Nhiệm vụ'); const J = NN.job; res.job = J && [Math.round(dist(J.x, J.y, NN.at.x, NN.at.y)), !!G.waypoint]; put(J.x + 60, J.y); step(90); res.crew = [J.crew && J.crew.members.length, J.crew && J.crew.hate > 0, nnText()]; crime('gunfire'); const q1 = NN.p, m2 = G.money; for (const e of J.crew.members.slice()) { gangHurt(e, 9999, 1, 0, 'player'); step(2); } step(30); res.won = [!NN.job, NN.p - q1, G.money - m2, G.stars];
    // the days go on; the save; leaving
    G.clockLock = 1430; step(2); const d0 = G.day || 0; G.clockLock = 10; step(2); res.days = G.day - d0; const sv = JSON.parse(JSON.stringify(saveData().nn)), pt = NN.p; nnRestore(null); res.lost = [NN.on, NN.uni, P.look.shirt === shirt]; nnRestore(sv); res.back = [NN.on, NN.uni, NN.p === pt]; nnRestore({ on: 1, p: 'x' }); res.junk = NN.p; nnRestore(sv);
    // a gang's clothes over the uniform and back
    P.look = Object.assign({}, P.look, { shirt: '#ff0000' }); step(1); res.over = NN.uni; nnRestore(sv); let k = 0; storyChoice = (t, s, o, cb) => { const w = k++ ? 'Xuất' : 'Xuất'; cb(o.findIndex(q => q.startsWith(w))); }; put(NN.at.x, NN.at.y); step(1); ARMY.hostile = false; P.downT = 0; nnAction(); res.quit = [NN.on, NN.p];
    render(); res.gl = gl.getError(); return res;
  });
  console.log(JSON.stringify(r));
  c.check('the tent: a free place, an officer, the way to join', r.free && r.man === 1 && /NHẬP NGŨ/.test(r.h0), r.h0);
  c.check('joined: private, in uniform', r.join[0] && r.join[1] && r.join[2] && r.join[3] === 0 && /BINH NHÌ/.test(r.join[4]), JSON.stringify(r.join));
  c.check('ranks open things one by one; pay once a day', !r.no[0] && !r.no[1] && !r.no[2] && r.pay[0] === 10000 && r.pay[1] === 10000 && r.pay[2], JSON.stringify([r.no, r.pay]));
  c.check('marching in step with the squad, counted once', /ĐI ĐỀU/.test(r.h1) && r.mid[0] < 8 && !r.mid[1] && /ĐI ĐỀU/.test(r.mid[2]) && !r.mar[0] && r.mar[1] === 15 && r.mar[2] > 30 && r.once === 15, JSON.stringify([r.h1, r.mid, r.mar, r.once]));
  c.check('the range counts; out of uniform nothing does', r.bia === 35 && r.off[0] && r.off[1] === false && r.off[2] === 35, JSON.stringify([r.bia, r.off]));
  c.check('the base by day: open in uniform only', !r.base && r.base2 && !r.base3, JSON.stringify([r.base, r.base2, r.base3]));
  c.check('promotions, two soldiers, a lorry', r.rank[0] === 1 && r.rank2 === 3 && r.men[0] === 2 && r.men[1] && r.car[0], JSON.stringify([r.rank, r.rank2, r.men, r.car]));
  c.check('the night watch: at night only, the thief caught, once a night', !r.day && r.duty && r.gac[0] === 30 && r.gac[1] === 40000 && r.gac[2] > 20 && r.gone === 0 && !r.twice, JSON.stringify([r.day, r.duty, r.gac, r.gone, r.twice]));
  c.check('the task: a gang beaten, paid, no stars', r.job && r.job[1] && r.crew[0] >= 4 && r.crew[1] && r.won[0] && r.won[1] === 40 && r.won[2] >= 80000 && r.won[3] === 0, JSON.stringify([r.job, r.crew, r.won]));
  c.check('the days are counted; saved; junk refused; leaving', r.days === 1 && !r.lost[0] && !r.lost[1] && r.lost[2] && r.back.every(q => q) && r.junk === 0 && !r.over && !r.quit[0], JSON.stringify([r.days, r.lost, r.back, r.junk, r.over, r.quit]));
  c.check('no drawing error', r.gl0 === 0 && r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
