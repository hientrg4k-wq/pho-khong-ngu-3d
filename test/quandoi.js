// The army's training ground: the day of the company, the range, the obstacle course, the alarm, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('quandoi');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = 0; };
    G.state = 'play'; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.mission = null; resetWeapons(); if (P.car) exitCar(true);
    // the way in from the road, the soldiers' spots and ways are free
    const free = (x, y) => !solidAt(x, y); res.gate = [0, 1, 2, 3, 4, 5, 6].every(k => free(-3230, 4900 + k * 20) && !circAt(-3230, 4900 + k * 20, 6)); res.wall = !free(-3300, 4960);
    const bad = []; for (const D of KQ_DAY) for (let i = 0; i < 17; i++) { const q = kqPlan(D[1], i); if (q.x !== undefined && !free(q.x, q.y)) bad.push([D[1], i, q.x | 0, q.y | 0]); } KQ.way.forEach((w, k) => { const n = KQ.way[k + 1]; if (n) for (let j = 0; j <= 20; j++) { const x = lerp(w[0], n[0], j / 20), y = lerp(w[1], n[1], j / 20); if (!free(x, y)) { bad.push(['way', k, x | 0, y | 0]); break; } } }); KQ_GAC.forEach((w, k) => { const n = KQ_GAC[(k + 1) % KQ_GAC.length]; for (let j = 0; j <= 30; j++) if (!free(lerp(w[0], n[0], j / 30), lerp(w[1], n[1], j / 30))) { bad.push(['gac', k]); break; } }); res.bad = bad;
    // a day: every part of it, everyone at his place
    res.day = {}; put(-3110, 5230); const at = { theduc: 5.2, chaoco: 6, an: 11.5, tap: 9, nghi: 13, tap2: 15, thao: 16.8, toi: 19.5, ngu: 23 };
    for (const k of ['theduc', 'chaoco', 'an', 'tap', 'nghi', 'thao', 'toi']) { G.clockLock = at[k] * 60; if (KQ.V.live) { clDismiss(KQ.V); KQ.V.coolT = 0; KQ.V.full = false; } step(70); const ps = KQ.V.peds; res.day[k] = [KQ.ph, ps.length, ps.filter(p => p.act === 'salute').length, ps.filter(p => p.job.sit).length, ps.filter(p => p.job.o && p.job.o.gun).length, new Set(ps.map(p => p.job.q.kind || p.job.q.act)).size]; }
    // in the evening they walk to the barracks; four keep watch; in the morning all are back
    KQ.V.peds.forEach(p => { p.job.t = 99; }); G.clockLock = 23 * 60; step(60 * 32); res.night = KQ.V.peds.length; res.nightG = KQ.V.peds.every(p => p.job.q.kind === 'gac'); G.clockLock = 5.1 * 60; step(40); res.morning = KQ.V.peds.length;
    // training: marching in step, shots at the targets, laps of the course
    G.clockLock = 9 * 60; clDismiss(KQ.V); KQ.V.full = false; KQ.V.coolT = 0; step(80); const s0 = KQ.shots, x0 = KQ.V.peds[1].x, y0 = KQ.V.peds[1].y, hp0 = P.hp; put(-3110, 5230); step(60 * 45); res.train = [KQ.shots - s0, dist(KQ.V.peds[1].x, KQ.V.peds[1].y, x0, y0) | 0, KQ.laps, KQ.V.peds.length, G.stars, P.hp === hp0, ARMY.hostile];
    // the competition at the targets: a perfect round and a poor one
    const D = dlyToday(); G.money = 1000; put(KQ.lanes[2], KQ.fire); step(2); res.h1 = kqHint(); kqAction(); res.bar = !!KQ.sh; for (let k = 0; k < 5; k++) { for (let i = 0; i < 400 && (KQ.sh.cd > 0 || Math.abs(kqU()) > 0.05); i++) step(1); if (!k) res.hud = [document.getElementById('kq').hidden, document.getElementById('kq').textContent]; kqAction(); } res.bia = [KQ.best.bia, G.money, !!KQ.sh, KQ.day.bia === D];
    kqAction(); for (let k = 0; k < 5; k++) { for (let i = 0; i < 400 && (KQ.sh.cd > 0 || Math.abs(kqU()) > 0.05); i++) step(1); kqAction(); } res.bia2 = G.money;
    // his own gun: at the targets no crime
    P.ammo.rifle = 30; P.weapon = 'rifle'; P.aim = Math.PI / 2; res.legal = kqCrime('gunfire'); P.aim = -Math.PI / 2; const live = KQ.V.live;
    // the course: run through every ring, at a real runner's speed
    put(...KQ.way[0]); step(2); res.h2 = kqHint(); kqAction(); let n = 0; while (KQ.run && n++ < 3000) { const w = KQ.way[KQ.run.k], d = dist(P.x, P.y, w[0], w[1]) || 1; P.x += (w[0] - P.x) / d * 1.2; P.y += (w[1] - P.y) / d * 1.2; P.vx = P.vy = 0; step(1); } res.run = [KQ.best.bai, KQ.day.bai === D, G.money];
    put(...KQ.way[0]); step(2); kqAction(); res.r2 = !!KQ.run; kqAction(); res.stop = !!KQ.run; put(-3110, 5230); step(3);
    // a meal, the salute
    G.clockLock = 11.5 * 60; put(-3278, 5300); P.hp = PLAYER_HP * 0.2; step(30); res.h3 = kqHint(); kqAction(); res.meal = P.hp / PLAYER_HP; const m1 = P.hp; kqAction(); res.meal2 = P.hp === m1; G.clockLock = 6 * 60; put(-3300, 5150); step(30); res.h4 = kqHint(); kqAction(); res.co = [CLP.act, KQ.day.co === D];
    // the save
    const s = JSON.parse(JSON.stringify(saveData().kq)); kqRestore(null); const e = KQ.best.bia; kqRestore(s); res.save = [e, KQ.best.bia, KQ.seen]; kqRestore({ b: { bia: 'x' }, d: 5 }); res.junk = KQ.best.bia; kqRestore(s);
    // an attack: they take up arms; it is over when he has been away for a while
    G.clockLock = 9 * 60; CHEAT.god = true; setStars(0); P.weapon = 'rifle'; put(-3240, 5110); step(30); const n0 = soldiers.length; crime('gunfire'); res.alarm = [ARMY.hostile, soldiers.length - n0]; step(60); put(-3230, 6400); step(60 * 9); res.calm = [ARMY.hostile, KQ.troop.length]; setStars(0);
    // the base across the road is as it was
    put(BASE.gx, BASE.y1 + 700); step(30); put(-1030 + BASE_DX, 4600); step(60 * 4); res.base = ARMY.hostile;
    render(); res.gl = gl.getError(); return res;
  });
  console.log(JSON.stringify(r)); const d = r.day;
  c.check('the gate is open, spots and ways are free', r.gate && r.wall && !r.bad.length, JSON.stringify(r.bad.slice(0, 6)));
  c.check('exercise, salute, meals', d.theduc[0] === 'theduc' && d.chaoco[2] >= 15 && d.an[3] >= 15 && d.theduc[1] === 17, JSON.stringify(d)); c.check('training: march, range, course, vehicles', d.tap[4] >= 10 && d.tap[5] >= 4 && r.train[0] > 8 && r.train[1] > 10 && r.train[2] >= 1, JSON.stringify(r.train));
  c.check('visiting is allowed: no stars, no shots at him', r.train[3] === 17 && r.train[4] === 0 && r.train[5] && !r.train[6]); c.check('sport and songs', d.thao[5] >= 3 && d.toi[5] >= 2 && d.nghi[1] === 17);
  c.check('at night four keep watch, in the morning all are back', r.night === 4 && r.nightG && r.morning === 17, r.night + ' ' + r.morning);
  c.check('the shooting competition: points, the bar, paid once a day', /BẮN/.test(r.h1) && r.bar && !r.hud[0] && /VIÊN 1\/5/.test(r.hud[1]) && r.bia[0] === 50 && r.bia[1] === 31000 && !r.bia[2] && r.bia[3] && r.bia2 === 31000, JSON.stringify([r.hud, r.bia, r.bia2]));
  c.check('his own shots at the targets are no crime', r.legal === true); c.check('the obstacle course', /VẬT CẢN/.test(r.h2) && r.run[0] > 8 && r.run[0] < 25 && r.run[1] && [46000, 61000].includes(r.run[2]) && r.r2 && !r.stop, JSON.stringify(r.run));
  c.check('one meal per sitting, the salute', /CƠM/.test(r.h3) && r.meal > 0.7 && r.meal2 && /CHÀO/.test(r.h4) && r.co[0] === 'salute' && r.co[1], JSON.stringify([r.meal, r.co])); c.check('saved; junk is refused', r.save[0] === 0 && r.save[1] === 50 && r.save[2] === 1 && r.junk === 0);
  c.check('an attack raises the alarm, then it calms down', r.alarm[0] && r.alarm[1] === 8 && !r.calm[0] && r.calm[1] === 0, JSON.stringify([r.alarm, r.calm])); c.check('the base stays forbidden by day', r.base); c.check('no drawing error', r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
