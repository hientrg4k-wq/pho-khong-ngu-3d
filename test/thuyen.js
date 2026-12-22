// Boats (6zz-thuyen.js): docks, on board, sailing, the shore holds, ashore, the islet chests, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('thuyen');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = 0; P._ef = -9; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 600; G.mission = null; if (P.car) exitCar(true);
    res.docks = BOAT.docks.length; res.names = new Set(BOAT.docks.map(D => D.name)).size; res.isl = BOAT.isl.length;
    // every dock: dry land at its head, its boats on open water
    res.bad = []; for (const D of BOAT.docks) { if (solidAt(D.land.x, D.land.y) || seaD(D.land.x, D.land.y) > 0) res.bad.push(D.name + ' land'); if (!D.beach) for (const B of D.berth) if (seaD(B.x, B.y) < 5) res.bad.push(D.name + ' berth'); }
    res.isBad = BOAT.isl.filter(q => solidAt(q.x, q.y) || seaD(q.x, q.y) > 0).length;
    // on board by F from the pier, straight out to sea, the rudder
    const D = BOAT.docks.find(q => !q.beach); put(D.x, D.y); step(90); res.pier = Math.round(P.ez || 0); const B = vehicles.find(v => v.boat === 'cano' && v.dock === D); res.berth = !!B; put(B.x - D.dx * 4 + D.dy * 16, B.y - D.dy * 4 - D.dx * 16); step(20); res.hint = (computeHint() || [''])[0]; tryAction(); step(120); res.on = P.car === B || !!(P.car && P.car.boat);
    const v = P.car; if (v) { const x0 = v.x, y0 = v.y; v.a = Math.atan2(D.dy, D.dx); IN.keys.add('w'); step(60 * 6); res.sail = [Math.round(dist(v.x, v.y, x0, y0)), Math.round(v.speed), seaD(v.x, v.y) > 100]; const a0 = v.a; IN.keys.add('d'); step(60); res.turn = Math.abs(wrapAng(v.a - a0)) > 0.4; IN.keys.clear(); render(); res.gl = gl.getError();
      // straight at the shore: it stays afloat; ashore there, on dry land
      v.x = D.x1 + D.dx * 160 - D.dy * 150; v.y = D.y1 + D.dy * 160 + D.dx * 150; v.a = Math.atan2(-D.dy, -D.dx); v.vx = v.vy = 0; IN.keys.add('w'); step(60 * 7); IN.keys.clear(); res.shore = seaD(v.x, v.y) > 0; v.vx = v.vy = 0; step(5); tryAction(); step(30); res.off = [!P.car, seaD(P.x, P.y) < 0 || P.ez > 3]; }
    if (P.car) exitCar(true);
    // a chest, once
    const I = BOAT.isl[0], m = G.money; put(I.x + 10, I.y); step(3); res.cHint = boatHint(); boatAction(); res.chest = [G.money - m, BOAT.got.length, boatAction()]; const s = JSON.parse(JSON.stringify(saveData().bo)); boatRestore(null); const e = BOAT.got.length; boatRestore({ g: [1, 1, 99, 'x'] }); const j = BOAT.got.length; boatRestore(s); res.save = [e, j, BOAT.got.length];
    render(); openMap(); drawBigMap(); closeMap(); res.gl2 = gl.getError(); return res;
  });
  console.log(JSON.stringify(r)); const J = JSON.stringify;
  c.check('docks round the island, nine islets, all on good ground', r.docks >= 6 && r.names === r.docks && r.isl === 9 && !r.bad.length && !r.isBad, J([r.docks, r.names, r.isl, r.bad, r.isBad]));
  c.check('on the pier, a boat at the berth, F gets on', r.pier >= 5 && r.berth && /THUYỀN/.test(r.hint) && r.on, J([r.pier, r.berth, r.hint, r.on]));
  c.check('sails out and turns', r.sail && r.sail[0] > 700 && r.sail[1] > 200 && r.sail[2] && r.turn, J([r.sail, r.turn]));
  c.check('never up the shore; ashore on dry land', r.shore && r.off && r.off.every(q => q), J([r.shore, r.off]));
  c.check('a chest pays once; saved, junk refused', /RƯƠNG/.test(r.cHint) && r.chest[0] > 100000 && r.chest[1] === 1 && r.chest[2] === false && r.save.join() === '0,1,1', J([r.cHint, r.chest, r.save]));
  c.check('no WebGL errors', r.gl === 0 && r.gl2 === 0);
  c.done(g.errors); await g.browser.close();
})();
