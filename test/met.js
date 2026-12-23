// People get out of breath (1m-tocdo.js): slower after a long run, a stop to pant, fresh again after a rest
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('met'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}; G.state = 'play'; setStars(0); clearGangs(); peds.length = vehicles.length = 0; P.x = 9000; P.y = 9000;
    const run = (e, sec, sp) => { const v = []; let puff = 0; for (let i = 0; i < sec * 60; i++) { G.t += 1 / 60; e.chkT = 1; steer(e, e.x + 500, 9900, sp || 120, 1 / 60); e.x = 200; e.y = 9900; if (e.puffT > 0 && puffing(e)) puff++; if (i % 60 === 0) v.push(Math.hypot(e.vx, e.vy)); } return { v, puff: puff / 60 }; };
    const man = k => ({ x: 200, y: 9900, vx: 0, vy: 0, a: 0, phase: 0, hp: 1, st: 1, fit: 1, ...k });
    const a = man({ kind: 'gang' }), A = run(a, 60); o.early = A.v[8]; o.late = Math.min(...A.v.slice(24, 34).filter(v => v > 25)); o.puff = A.puff;
    G.t += 40; const B = run(a, 6); o.again = B.v[5];
    const m = run(man({ kind: 'mate' }), 60); o.mate = [Math.min(...m.v.slice(5)), m.puff];
    const z = spawnZombie(200, 9900, 'walker'), Z = run(z, 60, 120); o.zom = [Math.min(...Z.v.slice(5)), Z.puff]; zombies.length = 0;
    const s = run(man({ kind: 'army', fit: 2 }), 28); o.army = s.v[25];
    const w = man({ kind: 'gang' }); run(w, 60, 40); o.walk = w.st;
    // with the enemy close by nobody stops to pant; a blow ends the pause
    const f = man({ kind: 'gang', tgt: { x: 260, y: 9900 } }); o.foe = run(f, 60).puff; const h = man({ kind: 'gang', st: 0.001, vx: 62 }); run(h, 1); const was = h.puffT > 0; h.hp = 0.5; run(h, 0.1); o.hit = [was, h.puffT > 0];
    // a frightened passer-by slows down, then stands and breathes
    const p = spawnPedFree(200, 9900); p.st = 1; p.fit = 0.8; const v0 = tirePed(p, 60, 1 / 60); for (let i = 0; i < 60 * 25; i++) { G.t += 1 / 60; tirePed(p, 60, 1 / 60); } o.ped = [v0, tirePed(p, 60, 1 / 60)]; p.act = null; p.holdT = 0; tirePedStop(p); o.stop = [p.act, p.holdT]; peds.length = 0;
    // the pose
    P.x = 200; P.y = 9960; cam.x = 200; cam.y = 9930; const k = spawnCrew(200, 9900, GANG_HQ[0].def, 2); for (let i = 0; i < 30; i++) { G.t += 1 / 60; for (const e of k.members) { e.puffAt = G.t; e.vx = e.vy = 0; } updateCamera(1 / 60); render(); } o.gl = gl.getError(); return o;
  });
  c.check('fresh: full speed; after half a minute clearly slower', r.early > 58 && r.late < 48, [r.early, r.late]);
  c.check('spent: stops to pant for some seconds', r.puff > 2, r.puff);
  c.check('after a rest as fast as before', r.again > 58, r.again);
  c.check('mates keep up and never stop', r.mate[0] > 50 && r.mate[1] === 0, r.mate);
  c.check('the walking dead never tire', r.zom[0] > 58 && r.zom[1] === 0, r.zom);
  c.check('soldiers last longer', r.army > 55, r.army);
  c.check('walking does not tire', r.walk > 0.95, r.walk);
  c.check('no pause next to an enemy, a blow ends it', r.foe === 0 && r.hit[0] && !r.hit[1], [r.foe, r.hit]);
  c.check('passers-by: slower, then a stop to breathe', r.ped[0] > 55 && r.ped[1] < 45 && r.stop[0] === 'puff' && r.stop[1] > 2, [r.ped, r.stop]);
  c.check('draws without errors', r.gl === 0, r.gl);
  await g.browser.close(); c.done(g.errors);
})();
