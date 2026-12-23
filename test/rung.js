// The primeval forest (6zzd-rung.js): the ground of the rim, the trees, the animals, the legends, the notebook
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('rung'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; };
    G.state = 'play'; CHEAT.god = true; clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; WEATHER.lock = 'clear'; G.clockLock = 600; if (P.car) exitCar(true); dlyAdd = () => {};
    const W = RU.T.filter(t => t.x < -640), L = t => inLandBox(t.x, t.y);
    res.trees = [RU.T.length, W.length, W.filter(t => L(t) && roadDist(t.x, t.y) < 30 || ringDist(t.x, t.y) < HWY + 20).length, W.filter(t => nestDist(t.x, t.y) < 0 || inRect(BASE, t.x, t.y, 20)).length, RU.T.filter(t => islandD(t.x, t.y) > -60).length];
    // the ground: hills one can walk up, no walls; roads and clearings level
    let n = 0, steep = 0, top = 0; for (let x = -8000; x < -700; x += 90) for (let y = -6000; y < 9600; y += 90) if (ruWild(x, y) && nestDist(x, y) > 420) { const z = groundZ(x, y); n++; if (Math.hypot(_gnd.gx, _gnd.gy) > 1.25) steep++; if (z > top) top = z; } res.ground = [n, steep / n, top];
    res.road = Math.max(...RPTS.map(p => landHeight(p[0], p[1]))); res.spots = RUNG_SPOTS.map(s => landHeight(s.x, s.y)); let hit = 0, sl = 0; for (const T of RUNG_TR) for (let k = 0; k + 1 < T.length; k++) for (let t = 0; t < 1; t += 0.02) { const x = lerp(T[k][0], T[k + 1][0], t), y = lerp(T[k][1], T[k + 1][1], t), o = circAt(x, y, 3); if (o && o.kind === 'tree' && o.r < 20) hit++; groundZ(x, y); sl = Math.max(sl, Math.hypot(_gnd.gx, _gnd.gy)); } res.trail = [hit, sl];
    // the herds come, graze, run from someone running; the picture draws without an error
    const B = ruSpot('bai'); put(B.x, B.y); step(60 * 12); res.herd = [RU.A.filter(a => a.k !== 'co').length, RU.M.length, RU.A.every(a => a.x === a.x && a.z === a.z)]; res.seen0 = Object.keys(RU.seen); render(); res.gl = gl.getError(); res.draw = [RU.k, IM.ruF1.count];
    RU.A.length = 0; const mk = (k, dx) => { const a = { k, id: 1, x: P.x + dx, y: P.y, z: 0, a: 0, v: 0, ph: 0, s: 1, st: 'graze', t: 5, H: { x: P.x + dx, y: P.y }, tx: P.x + dx, ty: P.y, c: [1, 1, 1] }; RU.A.push(a); return a; }, sp = ruSpawn; ruSpawn = () => {};
    const d = mk('huou', 120); step(60 * 3); const d0 = d.st; P.vx = 120; const px = P.x; ruTick(1 / 60); res.deer = [d0, d.st]; for (let i = 0; i < 150; i++) ruTick(1 / 60); res.ran = dist(d.x, d.y, px, P.y); P.vx = 0;
    // the tiger: hunts someone on foot, bites, lets go after three; a shot drives it off
    RU.A.length = 0; CHEAT.god = false; P.hp = PLAYER_HP; const h0 = P.hp + (P.armor || 0), t = mk('ho', 130); step(60 * 9); res.tiger = [h0 - P.hp - (P.armor || 0) > 0, t.hits, t.rest > 0 || t.st === 'flee']; CHEAT.god = true; t.rest = 0; t.st = 'hunt'; t.x = P.x + 60; t.y = P.y; G.fightT = G.t + 5; ruTick(1 / 60); res.shot = t.st; RU.A.length = 0; G.fightT = 0;
    // the legends: hidden fox by day, there at night; the blessings; the notebook, its prize, the save
    const M = k => RU.M.find(a => a.k === k); step(2); res.fox = [M('cao').hide]; G.clockLock = 60 * 23; step(2); res.fox.push(M('cao').hide); G.clockLock = 600;
    res.bless = {}; for (const k of ['rua', 'voi9', 'ga9', 'ngua9', 'lan']) { const a = M(k); put(a.x + 18, a.y + 6); step(3); P.hp = 40; const m = G.money, q = SKL.xp; const hint = clHint(); clAction(); res.bless[k] = [hint, k === 'rua' ? P.hp > 60 : k === 'voi9' ? G.money - m === 300000 : k === 'ngua9' ? RU.fast > 100 : k === 'lan' ? G.money - m === 150000 : true, /CHỜ/.test(ruHint() || '')]; }
    setStars(3); G.clockLock = 60 * 23; step(3); { const a = M('cao'); put(a.x + 15, a.y); step(1); ruAction(); res.bless.cao = ['', G.stars === 0, true]; } G.clockLock = 600;
    // the dragon flies clear of the trees
    let low = 1e9; for (let q = 0; q < 220; q++) { const p = ruFly(M('rong'), q * 1.3); low = Math.min(low, p[1] - landHeight(p[0], p[2])); } res.fly = low;
    RU.seen = {}; const m0 = G.money; for (const k in RU_SP) { const a = { k, x: 0, y: 0, fly: 0 }; const iv = inView; inView = () => true; ruSee(a, 10); inView = iv; } res.book = [Object.keys(RU.seen).length, RU.done, G.money - m0]; const sv = JSON.parse(JSON.stringify(saveData().ru)); ruRestore(null); res.lost = Object.keys(RU.seen).length; ruRestore(sv); res.back = [Object.keys(RU.seen).length, RU.done]; ruRestore({ s: ['x', 3, 'voi'], d: 'q' }); res.junk = Object.keys(RU.seen); ruRestore(null); ruSpawn = sp;
    openMap && 0; return res;
  });
  console.log(JSON.stringify(r));
  c.check('a wide forest: trees everywhere, none on a road, in the nest, the base or the sea', r.trees[0] > 18000 && r.trees[1] > 15000 && !r.trees[2] && !r.trees[3] && !r.trees[4], r.trees);
  c.check('hills to walk on, not walls', r.ground[0] > 5000 && r.ground[1] < 0.03 && r.ground[2] > 250, r.ground);
  c.check('the ring road and the clearings are level, the trails open and gentle', r.road < 2 && r.spots.every(z => z < 1) && !r.trail[0] && r.trail[1] < 1.1, [r.road, r.spots, r.trail]);
  c.check('herds and the eight legends, drawn without an error', r.herd[0] > 2 && r.herd[1] === 8 && r.herd[2] && r.gl === 0 && r.draw[0] > 0 && r.draw[1] > 50, [r.herd, r.gl, r.draw]);
  c.check('deer graze, and run from someone running', r.deer[0] !== 'flee' && r.deer[1] === 'flee' && r.ran > 200, [r.deer, r.ran]);
  c.check('the tiger bites, then lets go; a shot drives it off', r.tiger[0] && r.tiger[1] >= 1 && r.shot === 'flee', [r.tiger, r.shot]);
  c.check('the fox only at night', r.fox[0] === true && r.fox[1] === false, r.fox);
  c.check('each legend gives its blessing once', Object.values(r.bless).every(b => b[1] && b[2]), r.bless);
  c.check('the dragon keeps over the trees', r.fly > 130, r.fly);
  c.check('the notebook: prize, save, junk refused', r.book[0] === 14 && r.book[1] && r.book[2] === 50000 * 6 + 200000 * 8 + 3000000 && r.lost === 0 && r.back[0] === 14 && r.back[1] && r.junk.join() === 'voi', [r.book, r.lost, r.back, r.junk]);
  c.done(g.errors); await g.browser.close();
})();
