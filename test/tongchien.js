// The war for the whole city (6zzb-tongchien.js): three quarters, holding, the HQ; the map changes hands and is saved
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 1350; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; DD.wait = 9999; TAGS.back = 9999; CSGT.on = false; NZ.enabled = false;`;
(async () => {
  const c = checker('tongchien'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    zonesRestore(null); G.gang = 0; HQ.guard = true; TURF.on = true; const foe = 1, own0 = ZONES.filter(z => z.own === foe).length; res.ok = tcStart(foe); res.st = [TC.st, TC.T.length, CHAO.list.length, own0]; res.obj = tcObjective();
    const beat = (L, all) => { for (const c of L) for (const e of c.members) if (!gangBeaten(e) && (all || !e.inCar)) hurtAlly(e, 9999, 1, 0); };
    // near the first one: the crew is there, the guards, the street is in trouble; the guards beaten, it is taken
    const T = TC.T[0], z = T.z; put(z.cx + 60, z.cy); step(90); render(); res.near = [T.A.length, GANG.crews.filter(c => c.zg === z).length, !!(T.C && T.C.made), T.C ? T.C.cars.filter(v => v.wreck && v.burnT > 1000).length : -1]; res.shut = clOpen({ x: z.cx, y: z.cy, K: { open: [[0, 24]] } });
    const D = GANG.crews.filter(c => c.zg === z); res.fight = D.some(c => c.war) || T.A.some(c => c.war); beat(D); for (let k = 0; k < 160 && !zoneMine(z); k++) { step(30); beat(GANG.crews.filter(c => c.zg === z)); } res.took = zoneMine(z);
    // the others are fought over meanwhile
    const p0 = TC.T[1].p; step(120); res.away = zoneMine(TC.T[1].z) || TC.T[1].p > p0; for (const q of TC.T) if (!zoneMine(q.z)) tcTook(q, true); step(5); res.s2 = [TC.st, TC.q.length];
    for (let k = 0; k < 60 * 220 && TC.st === 2; k++) { if (TURF.atk) { const A = TURF.atk; if (!A.spawned) put(A.z.cx + 50, A.z.cy); else if (k % 20 === 0) beat(A.crews, k % 600 === 0); } step(1); } res.s3 = [TC.st, !!TC.HC, TC.T.filter(q => zoneMine(q.z)).length];
    const H = TC.H; put(H.x + 60, H.y + 60); for (let k = 0; k < 60 * 8 && !TC.s3; k++) step(1); render(); res.hq = [TC.s3, GANG.crews.filter(c => c.hq === H).length, !!TC.bossSeen, TC.A.length]; const m = G.money; if (TC.bossSeen) hurtAlly(TC.bossSeen, 1e6, 1, 0);
    for (let k = 0; k < 60 * 20 && TC.on; k++) { if (k % 20 === 0) beat(GANG.crews.filter(c => c.hq === H || c.tcD)); step(1); } render(); res.won = [TC.on, G.money - m >= TC.PRIZE, ZONES.filter(z => z.own === foe).length, tcFallen(foe), CHAO.list.length, ARR.jobs.length]; res.left = vehicles.filter(v => v.burnT > 1000).length;
    step(60 * 6); res.noGuard = GANG.crews.filter(c => c.hq === H && gangAlive(c.members).length).length;
    const s = JSON.parse(JSON.stringify(saveData())); tcRestore(null); const was = !TC.fallen; tcRestore(s.tc); res.save = [was, tcFallen(foe), TC.won]; tcRestore('x'); res.bad = TC.fallen === null;
    res.again = tcStart(2); step(5); tcStop(false); step(5); res.stop = [TC.on, CHAO.list.length, nodes.filter(n => n.noTraffic && !n.land).length]; window._r = res;`); return window._r; }, PRE);
  c.check('three quarters at once', r.ok && r.st[0] === 1 && r.st[1] === 3 && r.st[2] >= 2, [r.st, r.obj]); c.check('a crew with the player, guards, road blocks, burning cars', r.near[0] >= 1 && r.near[1] >= 1 && r.near[2] && r.near[3] >= 1 && r.fight, [r.near, r.fight]); c.check('shops near it are shut', r.shut === false);
  c.check('a quarter is taken', r.took); c.check('the others go on without the player', r.away); c.check('stage 2: holding', r.s2[0] === 2 && r.s2[1] >= 1, r.s2); c.check('stage 3: the HQ', r.s3[0] === 3 && r.hq[0] === 1 && r.hq[1] >= 1 && r.hq[2] && r.hq[3] >= 1, [r.s3, r.hq]);
  c.check('won: paid, every zone changed hands, the police fetch the rest', !r.won[0] && r.won[1] && r.won[2] === 0 && r.won[3] && r.won[4] === 0 && r.won[5] >= 1 && r.left === 0, [r.won, r.left]); c.check('no guards at the fallen HQ', r.noGuard === 0, r.noGuard);
  c.check('saved and loaded, bad data harmless', r.save[0] && r.save[1] && r.save[2] === 1 && r.bad, [r.save, r.bad]); c.check('giving up cleans up', r.again && !r.stop[0] && r.stop[1] === 0, r.stop);
  await g.browser.close(); c.done(g.errors);
})();
