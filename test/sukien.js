// Things that happen in the street (6zz7-sukien.js): wedding, school, house on fire
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('sukien'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    G.money = 200000; const X = START.x, Y = START.y; put(X, Y); res.w0 = seStart('cuoi'); let E = SE.on; { const [x, y] = seAt(E.S, 20, 42); put(x, y); step(20); res.wHint = seHint(); seAction(); res.wMoney = G.money; for (let k = 0; k < 60 * 60 && E.st < 2; k++) update(1 / 60, 1 / 60); res.wSt = E.st; render(); for (let k = 0; k < 60 * 50 && SE.on === E; k++) update(1 / 60, 1 / 60); res.wEnd = SE.on !== E; SE.on && seStop(); SE.wait = 9999; }
    put(X, Y); step(5); res.st = [G.over, P.car && P.car.type, P.downT, G.state, P.active, G.stars, G.mission && G.mission.id, !!CLP.sit]; res.s0 = seStart('truong'); E = SE.on; { const [x, y] = seAt(E.S, 0, 44); put(x, y); step(60 * 15); res.sHint = seHint(); seAction(); const m = G.money; for (let k = 0; k < 60 * 12 && !E.over; k++) { const [a, b] = seAt(E.S, 0, 44 - k * 0.16); P.x = a; P.y = b; P.a = Math.atan2(-E.S.ny, -E.S.nx); update(1 / 60, 1 / 60); } res.sOver = !!E.over; res.sPay = G.money - m; render(); seStop(); SE.wait = 9999; }
    put(X, Y); res.f0 = seStart('chay'); E = SE.on; { const [x, y] = seAt(E.S, E.u + 20, 40); put(x, y); for (let k = 0; k < 60 * 70 && !E.fm; k++) { update(1 / 60, 1 / 60); P.x = x; P.y = y; } res.fm = E.fm && E.fm.length; step(120); res.fHint = seHint(); seAction(); const m = G.money, t = E.t; for (let k = 0; k < 60 * 90 && E.hp > 0; k++) update(1 / 60, 1 / 60); res.fHp = E.hp; res.fT = Math.round(E.t - t); res.fPay = G.money - m; render(); for (let k = 0; k < 60 * 30 && SE.on; k++) update(1 / 60, 1 / 60); res.fEnd = !SE.on; }
    // by themselves
    SE.last = ''; SE.wait = 0.5; put(X, Y); step(60 * 3); res.auto = SE.on && SE.on.kind; seStop(); window._r = res;`); return window._r; }, PRE);
  c.check('the wedding: hint, money for the couple', r.w0 && /CHÚC MỪNG/.test(r.wHint || '') && r.wMoney === 150000, [r.wHint, r.wMoney]); c.check('the procession gets to the gate, then leaves', r.wSt === 2 && r.wEnd, [r.wSt, r.wEnd]);
  c.check('school: the children are led over the road', r.s0 && /DẮT/.test(r.sHint || '') && r.sOver && r.sPay === 30000, [r.sHint, r.sOver, r.sPay, r.s0, r.st]); c.check('fire: the engine comes, three firefighters', r.f0 && r.fm === 3, r.fm); c.check('fire: put out with the player, paid', r.fHp === 0 && r.fPay >= 40000 && r.fEnd, [r.fHint, r.fHp, r.fT, r.fPay]); c.check('they start by themselves', !!r.auto, r.auto);
  await g.browser.close(); c.done(g.errors);
})();
