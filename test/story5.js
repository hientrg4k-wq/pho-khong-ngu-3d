// Cốt truyện Hồi 5 (6zz3-story5.js): NV17–NV20 with boats, the film scenes, the choices, the end
const { openGame, checker } = require('./lib.js');
const SHOT = process.env.SHOTS || '';
(async () => {
  const c = checker('story5');
  const g = await openGame({ width: 960, height: 540 });
  await g.page.evaluate(() => {
    const T = window.T5 = { step: n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } },
      foot: (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = 0; P._ef = -9; },
      sail: (x, y) => { let v = P.car; if (!v || !v.boat) { v = boatMake('cano', x, y, 0, { role: 'loose' }); v.keep = true; enterCar(v); } v.x = P.x = x; v.y = P.y = y; v.vx = v.vy = 0; },
      kill: cs => { for (const cr of cs) if (cr) for (const e of cr.members) if (e.state !== 'down' && !e.boss) { e.hp = 0; e.state = 'down'; } },
      cut: () => { const a = CUT.on; if (a) cutEnd(); return a; }, next: () => { for (let k = 0; k < 40 && !G.mission; k++) T.step(20); return G.mission; } };
    G.state = 'play'; G.money = 500000; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = GANG.carT = 9999; mates.length = 0; HQ.guard = false; TURF.atkT = 1e9; BIZR.t = 1e9; NZ.enabled = false; HORDE.autoT = 1e9; CHEAT.god = true; BIKERS.on = false; TET.on = false;
    STORY.noLead = true; STORY.done = 16; STORY.f = { ally: 1, spared: true, na: true, saved: 9, boss: 'jail' }; window.R5 = {};
  });
  const run = async (name, fn) => { const e = await g.page.evaluate(src => { try { (0, eval)('(' + src + ')')(R5, T5); render(); return ''; } catch (x) { return x.stack.slice(0, 700); } }, fn.toString()); if (e) console.log('Error ' + name + ': ' + e); if (SHOT) await g.page.waitForTimeout(650); if (SHOT) await g.page.screenshot({ path: SHOT + '/' + name + '.png' }); };
  await run('a17', (r, T) => { r.places = s5Places().map(q => [Math.round(q.d), q.D.name, q.I.k]); T.foot(s5Dock(0).x, s5Dock(0).y); storyStart(17); r.n17 = G.mission && G.mission.nv; r.cut = [CUT.on, document.body.classList.contains('cut')]; T.step(150); });
  await run('b17', (r, T) => { T.step(60 * 12); r.shot2 = [CUT.k, CUT.on]; });
  await run('c17', (r, T) => { const x = P.x; IN.keys.add('w'); T.step(30); r.still = Math.abs(P.x - x) < 1; T.cut(); const m = G.mission; T.step(5); r.board = [m.stage, !!m.boat && m.boat.boat]; T.sail(m.boat.x, m.boat.y); if (P.car !== m.boat) { exitCar(true); enterCar(m.boat); } T.step(5); r.sail = m.stage; const a = Math.atan2(m.D.y1 - m.I.y, m.D.x1 - m.I.x); T.sail(m.I.x + Math.cos(a) * 500, m.I.y + Math.sin(a) * 500); T.step(3); r.isl = [m.stage, CUT.on, m.crew && m.crew.members.length]; T.step(120); });
  await run('d17', (r, T) => { const m = G.mission; T.cut(); r.hate = m.crew.hate > 0; T.foot(m.I.x + 30, m.I.y + 20); T.step(60 * 8); r.dry = m.crew.members.every(e => gangBeaten(e) || seaD(e.x, e.y) < 12); r.onSand = seaD(P.x, P.y) < 0; });
  await run('e17', (r, T) => { const m = G.mission; T.foot(m.crate.x - 50, m.crate.y - 20); T.kill([m.crew]); T.step(3); r.crate = m.stage; CAM.yaw = 0; });
  await run('f18', (r, T) => { const m = G.mission; T.foot(m.crate.x, m.crate.y - 10); T.step(3); r.win17 = STORY.done; const n = T.next(); r.n18 = n && n.nv; T.foot(s5Dock(0).x, s5Dock(0).y); T.step(5); exitCar && T.sail(n.boat.x, n.boat.y); T.step(5); r.chase = [n.stage, !!n.foe]; const b = n.foe, x0 = b.x, y0 = b.y; let minS = 1e9, far = 0; for (let k = 0; k < 60 * 25; k++) { const d = dist(P.car.x, P.car.y, b.x, b.y); T.sail(b.x - Math.cos(b.a) * 300, b.y - Math.sin(b.a) * 300); T.step(1); minS = Math.min(minS, seaD(b.x, b.y)); far = Math.max(far, dist(b.x, b.y, x0, y0)); } r.flee = [Math.round(minS), Math.round(far), n.hold]; });
  await run('g18', (r, T) => { const n = G.mission, b = n.foe; let k = 0; while (G.mission === n && !CUT.on && k++ < 60 * 40) { T.sail(b.x - Math.cos(b.a) * 80 - Math.sin(b.a) * 20, b.y - Math.sin(b.a) * 80 + Math.cos(b.a) * 20); P.car.a = b.a; T.step(1); } r.stop = [n.stage, k]; T.step(100); });
  await run('h19', (r, T) => { T.cut(); r.win18 = STORY.done; T.step(2); { const q = STORY_AT[19](); T.foot(q.x, q.y); } const n = T.next(); r.n19 = n && n.nv; r.port = n.M && solidAt(n.M.x, n.M.y); T.foot(n.M.x + 90, n.M.y); T.step(60 * 3); r.f19 = n.stage; });
  await run('i19', (r, T) => { const n = G.mission; for (let k = 0; k < 14 && n.stage === 'fight'; k++) { for (const cr of n.crews) for (const e of cr.members) { e.hp = 0; e.state = 'down'; } T.step(20); if (n.wave) { for (const v of vehicles) if (v.riders && v.riders.length && v.backup) v.riders.length = 0; } } r.book = [n.stage, n.wave]; T.foot(n.M.x + 4, n.M.y); T.step(60 * 6); r.read = [n.stage, CUT.on, CUT.k]; });
  await run('j20', (r, T) => { T.cut(); r.ch19 = G.state; storyChoose(1); T.step(3); r.win19 = [STORY.done, STORY.f.so]; const n = T.next(); r.n20 = n && n.nv; T.step(120); });
  await run('k20', (r, T) => { const n = G.mission; T.cut(); T.foot(n.D.land.x, n.D.land.y); T.step(3); T.sail(n.boat.x, n.boat.y); T.step(3); const a = Math.atan2(n.D.y1 - n.I.y, n.D.x1 - n.I.x); T.sail(n.I.x + Math.cos(a) * 520, n.I.y + Math.sin(a) * 520); T.step(3); r.isl20 = [n.stage, CUT.on, n.phong && n.phong.name, S5.boats.length]; T.step(100); });
  await run('l20', (r, T) => { const n = G.mission; T.step(60 * 6); r.k20 = CUT.k; });
  await run('m20', (r, T) => { const n = G.mission; T.cut(); T.foot(n.I.x + 40, n.I.y + 10); T.step(60 * 3); r.dry20 = n.crews.every(q => q.members.every(e => seaD(e.x, e.y) < 12)); n.phong.hp = n.phong.max * 0.1; T.step(3); T.kill(n.crews); T.step(5); r.ch20 = [G.state, n.surr]; });
  await run('n20', (r, T) => { storyChoose(0); T.step(5); r.dawn = CUT.on; T.step(60 * 5); r.clock = G.clockLock; });
  await run('o20', (r, T) => { T.step(60 * 7); });
  await run('p20', (r, T) => { T.cut(); T.step(5); r.win20 = [STORY.done, STORY.f.phong, !!G.mission, !!STORY.next, S5.boats.length]; T.step(60 * 6); r.end = document.getElementById('bigT').textContent; r.saved = localStorage.getItem('pkn-story'); r.cutOff = !document.body.classList.contains('cut'); r.gl = gl.getError(); });
  const r = await g.page.evaluate(() => R5); console.log(JSON.stringify(r));
  const J = JSON.stringify;
  c.check('NV17: a film scene opens it, the player stands still', r.n17 === 17 && r.cut.every(q => q) && r.still, J([r.n17, r.cut, r.shot2, r.still]));
  c.check('NV17: a launch at the dock, out to the islet, the second scene', r.board[0] === 'board' && r.board[1] === 'cano' && r.sail === 'sail' && r.isl[0] === 'fight' && r.isl[1] && r.isl[2] === 4, J([r.board, r.sail, r.isl]));
  c.check('NV17: the fight stays on the sand, the crate ends it', r.hate && r.dry && r.onSand && r.crate === 'crate' && r.win17 === 17, J([r.hate, r.dry, r.onSand, r.crate, r.win17]));
  c.check('NV18: the black launch runs along the shore without going aground', r.n18 === 18 && r.chase[0] === 'chase' && r.flee[0] > 10 && r.flee[1] > 1500 && r.flee[2] === 0, J([r.n18, r.chase, r.flee]));
  c.check('NV18: kept close for a while it stops', r.stop[0] === 'stop' && r.win18 === 18, J([r.stop, r.win18]));
  c.check('NV19: the port, a second wave, the ledger, the choice', r.n19 === 19 && r.f19 === 'fight' && !r.port && r.book[0] === 'book' && r.book[1] && r.read[0] === 'read' && r.ch19 === 'choice' && r.win19.join() === '19,dai', J([r.n19, r.f19, r.port, r.book, r.read, r.ch19, r.win19]));
  c.check('NV20: Phong on the islet, friends in boats', r.n20 === 20 && r.isl20[0] === 'fight' && r.isl20[2] === 'Thiếu tá Phong' && r.isl20[3] >= 2 && r.dry20, J([r.n20, r.isl20, r.dry20]));
  c.check('NV20: he gives up, the choice, the dawn, the end of the story', r.ch20.join() === 'choice,true' && r.dawn && r.win20.join() === '20,toa,false,false,0' && /HẾT TRUYỆN/.test(r.end) && r.saved === '20' && r.cutOff, J([r.ch20, r.dawn, r.win20, r.end, r.saved]));
  c.check('no WebGL errors', r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
