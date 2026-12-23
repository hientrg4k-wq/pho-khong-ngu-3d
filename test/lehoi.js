// The village festivals (6zzk-lehoi.js): the calendar, the yard, the five games and their prizes
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('lehoi'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = false; G.clockLock = 700; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; SE.wait = 9999; if (P.car) exitCar(true);
    const put = (x, y) => { P.x = x; P.y = y; P._ef = -9; P.vx = P.vy = 0; P.downT = 0; P.hp = PLAYER_HP; cam.x = x; cam.y = y; }, on = k => { lhOpenNow(k); const s = lhSpot(k); put(s[0], s[1] - 100); step(3); }, hit = () => { MGM.on.t = 1; mgHit(); };
    // the calendar
    o.cal = [0, 1, 2, 3, 4, 5].map(lhOf); o.open = [lhOpen('hoilang', 700), lhOpen('trungthu', 700), lhOpen('trungthu', 1200), lhOpen('trungthu', 10), lhOpen('hoilang', 100)];
    put(LH_X, LH_Y); LH.day = 1; step(3); o.on = [LH.on, LH.ppl.length]; put(4000, 2000); LH.day = 3; step(3); o.off = LH.on; put(LH_X, LH_Y); step(3); o.on2 = LH.on;
    o.walk = [[LH_X, 5000], [LH_X, 5108], [LH_X, 5300], [LH_X, 5522], [LH_PIER[0], LH_PIER[1]]].map(q => !solidAt(q[0], q[1]) && !circAt(q[0], q[1], 7)); o.solid = [solidAt(LH_X - 91, 5580), !!circAt(LH_POND[0], LH_POND[1], 5)];
    // pots: a hit in front of a pot wins, one in the air does not
    G.money = 1e6; on('hoilang'); put(LH_POT[0], LH_POT[1] + 20); step(1); o.pot = [lhAt(), lhAction(), !!MGM.on, 1e6 - G.money]; const p0 = LH.pots.find(p => p.g > 0); MGM.on.x = p0.x; MGM.on.y = p0.y + 40; hit(); o.miss = [MGM.on === null, LH.win.hoilang || 0]; lhPotGame(); MGM.on.x = p0.x; MGM.on.y = p0.y + 9; o.say = (MGM.on.sT = 0, step(1), MGM.on.say); const m0 = G.money; hit(); o.potw = [G.money - m0 === p0.g, p0.k, LH.win.hoilang, CAM.mode];
    // the swing: pushing at the lowest point brings it up
    put(LH_DU[0], LH_DU[1] - 16); step(1); lhAction(); const du = MGM.on; let ez = 0, th = du.th; step(60 * 39, () => { if (MGM.on !== du) return true; if (th * du.th <= 0) hit(); th = du.th; ez = Math.max(ez, P.ez); }); o.du = [LH.win.hoilang, ez > 30, P.ez, !CLP.sit, dist(P.x, P.y, LH_DU[0], LH_DU[1]) < 30];
    // buffaloes: a bet, one of them wins, double paid; the loser may run at the player
    on('choitrau'); put(LH_X, LH_Y - 80); step(1); o.at = lhAt(); LH.B.a[0].pw = 1.4; LH.B.a[1].pw = 0.6; const m1 = G.money; lhBet(0, 50000); o.reo = lhAt(); let near = 99, mv = 0; step(60 * 90, () => { const [a, b] = LH.B.a; near = Math.min(near, dist(a.x, a.y, b.x, b.y)); mv = Math.max(mv, dist(a.x, a.y, LH_X, LH_Y)); lhCheer(); return LH.B.st !== 1; }); o.bet = [LH.B.w, G.money - m1, near > 24 && near < 60, mv < LH_R]; LH.B.loose = true; P.hp = PLAYER_HP; step(60 * 8, () => P.hp < PLAYER_HP); o.gore = [P.hp < PLAYER_HP, P.downT > 0]; step(60 * 22); o.again = LH.B.st < 2; P.downT = 0;
    // wrestling: three men, one after the other
    on('dauvat'); put(LH_X, LH_Y - 40); step(1); o.vat = [lhAt()]; lhVat(0); const v = MGM.on; step(60 * 60, () => { if (MGM.on !== v) return true; if (Math.abs(v.m - v.g) < v.gw * 0.3 && !(v.ht > v.t)) { hit(); v.ht = v.t + 0.3; } }); o.vat.push(LH.win.dauvat, LH.vat); lhVat(1); const v2 = MGM.on; step(60 * 60, () => MGM.on !== v2); o.lose = [LH.vat, MGM.on === null]; P.downT = 0;
    // the lantern walk
    G.clockLock = 1290; on('trungthu'); render(); step(5); const h = lhLoop(LH.pr); put(h[0], h[1] + 8); step(1); o.tt = [lhAt(), lhAction(), LH.lamp]; step(60 * 70, () => { const q = lhLoop(LH.pr - 12); P.x = q[0]; P.y = q[1]; return !LH.run; }); o.tt.push(LH.win.trungthu, LH.sky.length > 0); render();
    // the boat race: rowing on the beat wins, not rowing loses
    G.clockLock = 700; on('duathuyen'); put(LH_PIER[0], LH_PIER[1]); step(2); o.bo = [lhAt(), lhAction()]; const b = MGM.on, q0 = LH.ppl.filter(p => seaD(p.x, p.y) > 0).length; step(60 * 90, () => { if (MGM.on !== b) return true; if (b.cd <= 0 && Math.abs(b.bt - b.beat) < 0.02) hit(); }); o.bo.push(LH.win.duathuyen, dist(P.x, P.y, LH_PIER[0], LH_PIER[1]) < 30, P.ez, q0); lhRace(); const m2 = G.money, b2 = MGM.on; step(60 * 12); o.still = [LH.R.b[0].s < 0.01, LH.R.b[3].s > 0.1]; mgEnd(); o.quit = [MGM.on, CLP.sit]; render();
    o.all = LH.all; { const m = G.money; lhWin('dauvat', 1, 1, 'x'); o.all0 = G.money - m; }
    const sv = JSON.parse(JSON.stringify(saveData())); lhRestore(null); o.sv0 = [LH.all, LH.vat]; lhRestore(sv.lh); o.sv = [LH.all, LH.win.duathuyen >= 1, LH.vat]; lhRestore({ d: 'x', w: 3, v: 99 }); lhRestore({ w: { duathuyen: -2, x: 1 } }); o.junk = [LH.day, Object.keys(LH.win).length, LH.on];
    lhMenu(); o.menu = G.state; storyChoose(0); drawBigMap(); render(); o.gl = gl.getError(); return o;
  });
  c.check('five festivals in turn, each at its hours', new Set(r.cal).size === 5 && r.cal[5] === r.cal[0] && r.open.join() === 'true,false,true,true,false', [r.cal, r.open]);
  c.check('starts when the player is near, stops with the day', r.on[0] === 'choitrau' && r.on[1] > 10 && r.off === null && r.on2 === 'dauvat', [r.on, r.off, r.on2]);
  c.check('the yard can be walked, walls and pond are solid', r.walk.every(Boolean) && r.solid.every(Boolean), [r.walk, r.solid]);
  c.check('pots: paid, a miss wins nothing', r.pot[0] === 'nieu' && r.pot[1] && r.pot[2] && r.pot[3] === 10000 && r.miss[0] && r.miss[1] === 0, [r.pot, r.miss]);
  c.check('pots: a hit pays, back to the old view', /ĐẬP/.test(r.say) && r.potw[0] && r.potw[1] === false && r.potw[2] === 1 && r.potw[3] === 0, [r.say, r.potw]);
  c.check('swing goes up with pushes in time, off at the end', r.du[0] === 2 && r.du[1] && r.du[2] === 0 && r.du[3] && r.du[4], r.du);
  c.check('buffaloes: bet on the stronger, double paid', r.at === 'cuoc' && r.reo === 'reo' && r.bet[0] === 0 && r.bet[1] === 100000 - 50000 && r.bet[2] && r.bet[3], [r.at, r.reo, r.bet]);
  c.check('the loose buffalo gores the player, a new pair later', r.gore.every(Boolean) && r.again, [r.gore, r.again]);
  c.check('wrestling: won with good timing, lost without', r.vat[0] === 'vat' && r.vat[1] === 1 && r.vat[2] === 1 && r.lose[0] === 1 && r.lose[1], [r.vat, r.lose]);
  c.check('lantern walk round the yard wins', r.tt[0] === 'ruoc' && r.tt[1] && r.tt[2] && r.tt[3] === 1 && r.tt[4], r.tt);
  c.check('boat race won on the beat, back on the beach, crowd on the sand', r.bo[0] === 'dua' && r.bo[1] && r.bo[2] === 1 && r.bo[3] && r.bo[4] === 0 && r.bo[5] === 0, r.bo);
  c.check('without rowing the others go ahead; the game can be left', r.still.every(Boolean) && r.quit[0] === null && r.quit[1] === null, [r.still, r.quit]);
  c.check('all five won: the big prize once', r.all0 === 1 && r.all, [r.all0, r.all]);
  c.check('saved and restored, junk ignored', !r.sv0[0] && r.sv0[1] === 0 && r.sv[0] && r.sv[1] && r.sv[2] === 1 && r.junk[0] === 0 && r.junk[1] === 0 && r.junk[2] === null, [r.sv0, r.sv, r.junk]);
  c.check('menu opens, no graphics error', r.menu === 'choice' && r.gl === 0, [r.menu, r.gl]);
  c.done(g.errors); await g.browser.close();
})();
