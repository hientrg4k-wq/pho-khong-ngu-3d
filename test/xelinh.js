// The army's troop carrier: never rolls over, carries and unloads soldiers, used in the gang war, the zombie attack and the soldiers' task
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('xelinh');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, clear = () => { for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k); };
    G.state = 'play'; CHEAT.god = true; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 600; G.mission = null; resetWeapons(); if (P.car) exitCar(true); G.gang = -1; G.own = null; G.tt = false;
    // hard turns on the "real" setting, a blast, a hit from the side: the van goes over, the carrier does not
    const old = DRIVE.pick, R = roadSpot(P.x, P.y, 0, 3000, 'van', false); DRIVE.pick = 'real';
    res.roll = ['van', 'apc'].map(m => { clear(); const v = m === 'apc' ? armyCar(R.x, R.y, R.a, {}) : makeVehicle('van', R.x, R.y, R.a, {}); flipCar(v, 1, 1.2); const f1 = !!v.flip; v.flip = null; let up = 0; for (const w of [0.5, 1, 1.6]) { flipCar(v, -1, w); if (v.flip) up++; v.flip = null; } return [f1, up]; });
    res.tip = [VDEF.van.W / HD.van.cg, MODEL_DEF.apc.W / HD.apc.cg]; clear(); { const v = armyCar(R.x, R.y, R.a, { role: 'player' }); P.x = R.x; P.y = R.y; enterCar(v); let mx = 0, r0 = 0; IN.keys.clear(); IN.codes.clear(); for (let i = 0; i < 540; i++) { IN.keys.clear(); IN.keys.add('w'); if (i > 90) IN.keys.add(i % 180 < 90 ? 'a' : 'd'); step(1); mx = Math.max(mx, v.speed); r0 = Math.max(r0, Math.abs(v.sus ? v.sus.r : 0)); if (v.flip || v.upside) res.over = true; } IN.keys.clear(); res.drive = [Math.round(mx), +r0.toFixed(2), P.car === v]; exitCar(true); } DRIVE.pick = old;
    // drawn with its crew and doors
    clear(); { const v = armyCar(P.x + 60, P.y, 0, { driver: 'ai', role: 'convoy' }); v.troop = 8; v.army = true; step(1); render(); res.vm = [!!VM.apc.paint, VM.apc.wl.length, VM.apc.doors.length, VM.apc.paint.count]; res.riders = vanRiders(v).length; removeVehicle(vehicles.indexOf(v)); } res.label = vehLabel({ type: 'van', model: 'apc' }); res.keep = garageClean({ type: 'van', model: 'apc', color: '#4b5a32' }).model;
    // the zombie attack: the army's car
    clear(); HORDE.troops = 0; const h = hordeTroops(); res.horde = h && [h.model, h.troop]; if (h) { HORDE.cars.length = 0; removeVehicle(vehicles.indexOf(h)); } 
    // the task: a squad in the carrier at the gate, driven there it gets out and fights; over: they leave
    NN.on = true; NN.p = 60; nnDress(); P.x = NN.at.x; P.y = NN.at.y; step(3); nnJobStart(); let J = NN.job; res.gate = J && [J.apc.model, J.apc.troop, Math.round(dist(J.apc.x, J.apc.y, -3230, 4934))]; const v = J.apc; enterCar(v); v.x = J.x + 150; v.y = J.y; v.vx = v.vy = 0; step(30); res.out = [soldiers.filter(s => s.nnSq).length, v.troop]; J.met = true; if (J.crew) gangProvoke(J.crew); const hp = J.crew.members.reduce((s, m) => s + Math.max(0, m.hp), 0); P.x = J.x + 900; exitCar(true); P.x = J.x + 150; P.y = J.y + 30; step(60 * 8); res.fight = hp - (J.crew ? J.crew.members.reduce((s, m) => s + Math.max(0, m.hp), 0) : 0); nnJobEnd(); step(5); res.leave = soldiers.filter(s => s.nnSq).length;
    // gone there without it: it comes by itself
    clearGangs(); clear(); P.x = NN.at.x; P.y = NN.at.y; step(3); nnJobStart(); J = NN.job; P.x = J.x + 300; P.y = J.y; step(4); res.sent = [J.sent, J.apc && J.apc.driver, J.apc && J.apc.model]; let n = 0; while (NN.job && J.apc && J.apc.troop && n++ < 60 * 40) step(1); res.came = [n, soldiers.filter(s => s.nnSq).length]; nnJobEnd();
    // the convoy of the gang war
    res.conv = (() => { clear(); BRAWL.convoy = []; const q = depotSpots('army', 2); q.forEach((p, k) => troopCar('army', p, k)); const o = BRAWL.convoy.map(z => [z.model, z.troop]); BRAWL.convoy = []; return o; })();
    render(); res.gl = gl.getError(); return res;
  });
  console.log(JSON.stringify(r));
  c.check('it never rolls over (the van does)', r.roll[0][0] && r.roll[0][1] === 3 && !r.roll[1][0] && r.roll[1][1] === 0 && !r.over && r.tip[1] > r.tip[0] * 1.8 && r.drive[0] > 120, JSON.stringify([r.roll, r.tip, r.over, r.drive]));
  c.check('drawn: six wheels, three doors, the crew', r.vm[0] && r.vm[1] === 6 && r.vm[2] === 3 && r.vm[3] >= 1 && r.riders === 9 && /bọc thép/.test(r.label) && r.keep === 'apc', JSON.stringify([r.vm, r.riders, r.label, r.keep]));
  c.check('zombie attack and gang war: the army comes in it', r.horde && r.horde[0] === 'apc' && r.conv.length > 0 && r.conv.every(q => q[0] === 'apc' && q[1] >= 8), JSON.stringify([r.horde, r.conv]));
  c.check('the task: a squad at the gate, out at the place, fighting, then gone', r.gate && r.gate[0] === 'apc' && r.gate[1] === 6 && r.gate[2] < 5 && r.out[0] === 6 && r.out[1] === 0 && r.fight > 0 && r.leave === 0, JSON.stringify([r.gate, r.out, r.fight, r.leave]));
  c.check('gone there without it: it comes by itself', r.sent[0] && r.sent[1] === 'ai' && r.sent[2] === 'apc' && r.came[1] === 6, JSON.stringify([r.sent, r.came]));
  c.check('no drawing error', r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
