// The phone: contacts, messages, the taxi (called, boarded, ridden, skipped, paid), the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('dienthoai');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } };
    G.state = 'play'; CHEAT.god = true; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 600; G.mission = null; if (P.car) exitCar(true); G.gang = -1; G.own = null; G.tt = false; G.money = 5000000;
    const vis = () => !document.getElementById('phScreen').hidden, rows = () => [...document.querySelectorAll('#phList > *')].map(e => e.textContent);
    // open, the tabs, close
    PH.tab = 'db'; phQuick(); res.open = [vis(), G.state, rows().length]; PH.tab = 'taxi'; phRender(); res.taxi = rows(); closePhone(); res.shut = [vis(), G.state];
    // messages: added once, unread, read when opened
    G.t = 100; PH.t = 0; step(200); const a = PH.un; res.msg = [a >= 1, phAdd('A', 'b', 'k1'), phAdd('A', 'b', 'k1'), PH.un - a]; PH.tab = 'tn'; phQuick(); res.read = [rows().length >= 2, PH.un]; closePhone();
    const sv = JSON.parse(JSON.stringify(saveData().ph)); phRestore(null); const e0 = PH.msg.length; phRestore({ m: [3, { w: 1 }], s: 'x' }); const e1 = PH.msg.length; phRestore(sv); res.save = [e0, e1, PH.msg.length === sv.m.length, phAdd('A', 'b', 'k1')];
    // food, doctor, lawyer, the car
    CHEAT.god = false; P.hp = 30; let m = G.money; phCall('com'); step(8 * 60); res.food = [P.hp > 30, m - G.money]; P.hp = 30; phCall('bs'); step(6 * 60); res.doc = P.hp === PLAYER_HP; CHEAT.god = true;
    const q0 = storyChoice; storyChoice = (t, s, o, cb) => { res.ask = t; cb(0); }; setStars(2); m = G.money; phCall('luat'); res.law = [G.stars, m - G.money]; storyChoice = q0;
    G.garage = [{ type: 'sedan', model: 'sedan', color: '#ff0000', tune: null }]; P.lastCar = null; m = G.money; phCall('xe'); res.tow = [G.garage.length, !!P.lastCar, P.lastCar && dist(P.lastCar.x, P.lastCar.y, P.x, P.y) < 500, m - G.money];
    if (P.lastCar) { const k = vehicles.indexOf(P.lastCar); if (k >= 0) removeVehicle(k); }
    // the taxi: called, comes, boarded, drives, skipped, paid
    const L = taxiPlaces(), D = L.slice().sort((x, y) => y.d - x.d)[0]; res.places = L.length; m = G.money; res.call = taxiCall(D); const v = TAXI.v; res.v = [!!v, v && Math.round(dist(v.x, v.y, P.x, P.y))];
    let n = 0; while (TAXI.v && !TAXI.here && n++ < 60 * 60) step(1); res.came = [n, TAXI.v && Math.round(dist(v.x, v.y, P.x, P.y))];
    for (let i = 0; i < 400 && v.speed > 40; i++) step(1); P.x = v.x + 28; P.y = v.y; step(2); res.hint = taxiHint(); taxiBoard(); res.in = [P.car === v, P.pass, v.driver]; render(); res.gl = gl.getError();
    const x0 = v.x, y0 = v.y; step(60 * 12); res.rode = Math.round(dist(v.x, v.y, x0, y0)); res.goHint = taxiHint(); render();
    taxiSkip(); step(20); res.out = [!P.car, !P.pass, Math.round(dist(P.x, P.y, D.x, D.y)), m - G.money, taxiFare(D.d), TAXI.v]; res.solid = solidAt(P.x, P.y);
    // out half way: less to pay
    const D2 = taxiPlaces().sort((x, y) => y.d - x.d)[0]; res.call2 = taxiCall(D2); const w = TAXI.v; if (w) { w.vx = w.vy = 0; P.x = w.x + 28; P.y = w.y; step(1); w.vx = w.vy = 0; w.vf = 0; w.speed = 0; taxiBoard(); step(60 * 8); m = G.money; PASS.stop = 'out'; let k = 0; while (P.car && k++ < 600) step(1); res.half = [!P.car, m - G.money < taxiFare(D2.d), m - G.money > 0]; }
    G.state = 'play'; setStars(3); res.wanted = taxiCall(D); setStars(0); res.gl2 = gl.getError(); return res;
  });
  console.log(JSON.stringify(r));
  c.check('opens with contacts, closes back to the game', r.open[0] && r.open[1] === 'pause' && r.open[2] === 6 && !r.shut[0] && r.shut[1] === 'play', JSON.stringify([r.open, r.shut]));
  c.check('messages: once each, unread, read; saved; junk refused', r.msg.join() === 'true,true,false,1' && r.read.join() === 'true,0' && r.save.join() === '0,0,true,false', JSON.stringify([r.msg, r.read, r.save]));
  c.check('food, doctor, lawyer, the towed car', r.food[0] && r.food[1] === 35000 && r.doc && r.law[0] === 0 && r.law[1] === 300000 && r.tow[0] === 0 && r.tow[1] && r.tow[2] && r.tow[3] === 60000, JSON.stringify([r.food, r.doc, r.law, r.tow]));
  c.check('a taxi with many places to go, comes to the player', r.places >= 6 && r.call && r.v[0] && r.came[1] !== null && r.came[1] < 130, JSON.stringify([r.places, r.v, r.came]));
  c.check('boarded, drives off by itself', /TAXI/.test(r.hint) && r.in.join() === 'true,true,mate' && r.rode > 300, JSON.stringify([r.hint, r.in, r.rode]));
  c.check('skipped: near the place, the fare paid', r.out[0] && r.out[1] && r.out[2] < 700 && r.out[3] === r.out[4] && r.out[5] === null && !r.solid, JSON.stringify([r.out, r.solid]));
  c.check('out half way costs less; not when wanted', r.call2 && r.half && r.half.every(q => q) && r.wanted === false, JSON.stringify([r.call2, r.half, r.wanted]));
  c.check('no WebGL errors', r.gl === 0 && r.gl2 === 0);
  c.done(g.errors); await g.browser.close();
})();
