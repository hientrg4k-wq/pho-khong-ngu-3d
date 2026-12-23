// Things for the villa: pictures, lamps, the aquarium, the billiard table and its game; the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('noithat');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; };
    G.state = 'play'; CHEAT.god = true; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 600; G.mission = null; resetWeapons(); if (P.car) exitCar(true); G.gang = -1; G.own = null; G.tt = false; dlyTick = () => {};   // (the day's small jobs pay for buying things: off, or the sums depend on the date)
    const V = KM.villas[6], menu = L => { const q = L.slice(); storyChoice = (t, s, o, cb) => { res.last = o; const w = q.shift(); if (w === undefined) return; const i = o.findIndex(z => z.startsWith(w)); if (i < 0) { (res.miss = res.miss || []).push(w + ' / ' + o.join('|')); return; } cb(i); }; };
    V.own = true; btDoor(V); G.money = 100; put(V.at.deco.x, V.at.deco.y); step(60);
    menu(['Mua đồ', 'Tranh', 'Vịnh']); clAction(); res.poor = [V.item.join(), G.money]; G.money = 1000000;
    menu(['Mua đồ', 'Tranh', 'Ruộng', 'Bộ đèn', 'Tím', 'Bể cá', 'Bàn bi-a', 'Quay lại', 'Xong']); clAction(); res.buy = [V.item.join(), G.money]; menu(['Tranh', 'Hoa']); bdMenu(V); res.kind = [V.item[0], G.money];
    // solid table and tank; every place to use still reached
    const at = (u, a) => [btX(V, u), btZ(V, V.e0 + a)]; res.solid = [solidAt(...at(88, 30)), solidAt(...at(33, 59)), !!solidAt(...at(66, 30)), !!solidAt(...at(88, 48))].map(q => !!q);
    put(V.at.ca.x, V.at.ca.y); step(3); res.hCa = clHint(); clAction(); step(90); res.fed = BD.fishK; render(); res.gl0 = gl.getError(); res.count = ['bdPic3', 'bdShade', 'bdTank', 'bdFish', 'bdTable', 'bdBall'].map(k => IM[k].count);
    // alone at the table: aim along the row, the bar, the shot; balls stay on the table; energy dies out
    put(...at(88, 48)); step(3); res.hBia = clHint(); menu(['Tập']); clAction(); step(5); res.on = [BI.on, clHint(), biAiming()]; CAM.yaw = 0; res.ray = [biRay(0).b && biRay(0).b.n, biRay(0).t]; const ye = CAM.yaw; camLook(1, 0); res.fine = CAM.yaw - ye; CAM.yaw = 0;
    clAction(); step(60); res.pow = [BI.st, document.getElementById('kq').className, biPow() > 0.9]; clAction(); let n = 0, out = 0; while (BI.st === 'roll' && n++ < 1200) { step(1); for (const b of BI.b) if (!b.in && (Math.abs(b.x) > BI.hx + 0.7 || Math.abs(b.y) > BI.hy + 0.9 || !(b.x === b.x))) out++; } res.break = [n, out, BI.b.filter(b => Math.hypot(b.x - biRack()[b.n].x, b.y - biRack()[b.n].y) > 0.3).length, BI.st];
    let over = 0; for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) if (!BI.b[i].in && !BI.b[j].in && Math.hypot(BI.b[i].x - BI.b[j].x, BI.b[i].y - BI.b[j].y) < 2 * BI.r - 0.02) over++; res.over = over; render();
    // the planner's shots without its error clear the table
    let k = 0; while (BI.on && BI.st !== 'end' && k++ < 60) { const p = biPlan(0); biShoot(p.a, p.v); let m = 0; while (BI.st === 'roll' && m++ < 1200) step(1); } res.solo = [k, BI.st, BI.sc[0]]; step(150); res.best = [BI.best > 0, BI.on, !CLP.sit, !solidAt(P.x, P.y), document.getElementById('kq').hidden];
    // for money: the straight shot wins; the other one plays by himself and walks round the table
    put(...at(88, 48)); step(3); G.gang = 0; G.money = 50000; menu(['Đấu ăn']); clAction(); step(5); let own = 0, his = 0, t = 0, bad = 0; while (BI.on && t++ < 60 * 400) { if (!BI.turn && BI.st === 'aim') { const p = biPlan(0); own++; biShoot(p.a, p.v); } else if (BI.st === 'ai') { const [x, y] = biPerXY(BI.per[1]); if (Math.abs(x) < 15 && Math.abs(y) < 9) bad++; his++; } step(1); }
    res.match = [own > 0, his, bad, BI.on, BI.sc[0] >= 5 ? G.money === 70000 : G.money === 30000, Math.max(...BI.sc)]; step(10);
    // the other one makes some and misses some
    let made = 0; for (let j = 0; j < 200; j++) { biStart(V, false, 0, 'X'); for (const b of BI.b) if (b.n > 3) b.in = true; else if (b.n) { b.x = -2 + b.n * 3; b.y = (b.n - 2) * 3; } BI.shots = 1; const p = biPlan((Math.random() + Math.random() + Math.random() - 1.5) * 0.024); biShoot(p.a, p.v); while (biMoving()) biStep(1 / 420); if (BI.pot.some(q => q > 0)) made++; BI.on = false; CLP.sit = null; } res.ai = made / 200;
    // scratch: the ball comes back, the turn goes; walking off leaves the table, the bet is lost
    G.money = 50000; biStart(V, false, 20000, 'X'); BI.b[0].in = true; BI.pot = [0]; BI.shots = 1; biRest(); res.foul = [BI.b[0].in, BI.turn]; for (let i = 0; i < 40; i++) biWalk(true, 1 / 60); res.stay = BI.on; for (let i = 0; i < 20; i++) biWalk(true, 1 / 60); res.left = [BI.on, G.money, !solidAt(P.x, P.y)];
    const s = JSON.parse(JSON.stringify(btSaveData())); btRestore(null); res.lost = [V.item.join(), !!solidAt(...at(88, 30)), BI.best]; btRestore(s); res.back = [V.item.join(), !!solidAt(...at(88, 30)), BI.best > 0]; btRestore({ o: [6], it: { 6: ['x', 9, -1, 1] }, bi: 'q' }); res.junk = [V.item.join(), BI.best]; btRestore(s);
    G.clockLock = 60 * 21; put(...at(70, 12)); step(30); render(); res.gl = gl.getError(); return res;
  });
  console.log(JSON.stringify(r));
  c.check('bought when there is money, the kind changed for nothing', r.poor[0] === '0,0,0,0' && r.poor[1] === 100 && r.buy[0] === '2,3,1,1' && r.buy[1] === 750000 && r.kind[0] === 3 && r.kind[1] === 750000 && !r.miss, JSON.stringify([r.poor, r.buy, r.kind, r.miss]));
  c.check('the table and the tank are solid, the room is free; all drawn', r.solid[0] && r.solid[1] && !r.solid[2] && !r.solid[3] && r.count.join() === '2,4,1,7,1,10', JSON.stringify([r.solid, r.count]));
  c.check('fish come to be fed', /CÁ/.test(r.hCa) && r.fed > 0.7, r.fed);
  c.check('aiming: the ray meets the first ball, the view turns finely', /BI-A/.test(r.hBia) && r.on[0] && /NGẮM/.test(r.on[1]) && r.on[2] && r.ray[0] === 1 && Math.abs(r.ray[1] - (10.4 - 0.84)) < 0.05 && Math.abs(r.fine - 0.35) < 0.01, JSON.stringify([r.hBia, r.on, r.ray, r.fine]));
  c.check('the shot: the bar, the balls part, stay on the table, come to rest', r.pow[0] === 'pow' && /bia/.test(r.pow[1]) && /luc/.test(r.pow[1]) && r.pow[2] && r.break[0] < 900 && r.break[1] === 0 && r.break[2] >= 7 && r.over === 0, JSON.stringify([r.pow, r.break, r.over]));
  c.check('the table can be cleared alone, a record is kept', r.solo[1] === 'end' && r.solo[2] === 9 && r.best.every((q, i) => q === [true, false, true, true, true][i]), JSON.stringify([r.solo, r.best]));
  c.check('a match for money to the end, he walks round the table', r.match[0] && r.match[2] === 0 && r.match[3] === false && r.match[4] && r.match[5] >= 5, JSON.stringify(r.match));
  c.check('the other one makes some, misses some', r.ai > 0.2 && r.ai < 0.9, r.ai);
  c.check('scratch and leaving', r.foul[0] === false && r.foul[1] === 1 && r.stay && !r.left[0] && r.left[1] === 30000 && r.left[2], JSON.stringify([r.foul, r.stay, r.left]));
  c.check('saved; junk refused', r.lost[0] === '0,0,0,0' && !r.lost[1] && r.lost[2] === 0 && r.back[0] === '3,3,1,1' && r.back[1] && r.back[2] && r.junk[0] === '0,0,0,1' && r.junk[1] === 0, JSON.stringify([r.lost, r.back, r.junk]));
  c.check('no drawing error', r.gl0 === 0 && r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
