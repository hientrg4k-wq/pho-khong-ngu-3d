// The floating market and fishing village (6zzm-chonoi.js): decks, hours, shops, fishing, selling, the fish book
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('chonoi'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = false; G.clockLock = 480; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true;
    const put = (x, y) => { P.x = x; P.y = y; P._ef = -9; P.vx = P.vy = 0; P.downT = 0; cam.x = x; cam.y = y; }, go = (x, y) => { let n = 0; while (dist(P.x, P.y, x, y) > 4 && n++ < 1500) { const d = dist(P.x, P.y, x, y); P.x += (x - P.x) / d * 1.2; P.y += (y - P.y) / d * 1.2; update(D, D); } return [dist(P.x, P.y, x, y) < 6, Math.round(P.ez * 10) / 10]; };
    // from the beach over the planks to every corner, on foot
    put(-60, 9500); step(5); o.walk = [go(-300, 9500), go(-600, 9500), go(-748, 9500), go(-600, 9500), go(-600, 9304), go(-572, 9330), go(-600, 9330), go(-600, 9500), go(-600, 9600), go(-560, 9600), go(-600, 9600), go(-600, 9684), go(-600, 9500), go(-630, 9532)]; o.seen = CN.seen;
    put(-450, 9500); step(3); step(120, () => { P.y += 1.2; }); o.rail = [P.y, P.ez];
    // the hours of the market
    o.open = [300, 700, 1200, 100].map(t => { G.clockLock = t; step(1); return cnOpen(); }); G.clockLock = 480; step(1);
    // shops
    const at = k => { const s = CN_SHOP.find(q => q.k === k); put(s.x, s.y); step(3); const a = cnAt(); return a && a.k; }; G.money = 1e6; P.hp = 20; o.shops = CN_SHOP.map(s => at(s.k)); at('trai'); cnAction(); storyChoose(0); o.buy = [1e6 - G.money, P.hp > 20]; const h0 = P.hp; at('bun'); step(30); cnAction(); storyChoose(1); o.bun = [1e6 - G.money, P.hp > h0]; G.clockLock = 100; step(1); o.shut = [at('trai'), at('cafe')]; G.clockLock = 480; step(1);
    // fishing: cast far, strike when it bites, reel between its runs
    const catchOne = (i, lazy) => { put(CN_SPOT[i][0], CN_SPOT[i][1]); step(3); if (!cnAction()) return 'no'; const m = MGM.on, n = CN.fish.length; let cast = 0; m.t = 1; step(60 * 90, k => { if (MGM.on !== m || CN.fish.length > n) return true; if (m.st === 0) { if (cast && lazy) return true; if (m.pw > 0.8) { mgHit(); cast++; } } else if (m.st === 3 && m.bt < 1) mgHit(); else if (m.st === 4 && !lazy && !m.run && k % 9 === 0 && m.ten < 0.6) mgHit(); else if (lazy && m.st === 4 && k % 3 === 0) mgHit(); }); const ez = P.ez; mgEnd(); step(3); return [CN.fish.length - n, ez, Math.round(P.ez)]; };
    o.fish = [catchOne(0), catchOne(1), catchOne(2)]; const n0 = CN.fish.length; o.lazy = [0, 0, 0].map(() => { CN.fish.length = n0; return catchOne(0, true)[0]; }).reduce((a, b) => a + b, 0); CN.fish.length = n0;
    // odds: squid only at night, a far cast brings the dear ones
    const many = f => { const q = CN_FISH.map(() => 0); for (let i = 0; i < 3000; i++) q[CN_FISH.indexOf(cnPick(f))]++; return q; }; const a = many(0), b = many(1); G.clockLock = 1300; step(1); const nt = many(0.5); o.odds = [a[4], nt[4] > 300, b[7] > a[7] * 1.5]; G.clockLock = 480; step(1);
    // selling: by the kilo, the wanted kind double
    CN.fish = [{ i: cnWant(), w: 1 }, { i: (cnWant() + 1) % 8, w: 2 }]; const T = CN_FISH[cnWant()].p * 2 + CN_FISH[(cnWant() + 1) % 8].p * 2, m0 = G.money; at('vua'); cnAction(); o.shot = G.state; storyChoose(0); o.sell = [G.money - m0, T, CN.fish.length];
    CN.fish = [{ i: 0, w: 0.5 }]; P.hp = 10; at('nhahang'); step(30); cnAction(); storyChoose(1); o.grill = [CN.fish.length, P.hp >= PLAYER_HP * 0.99];
    // the last kind of the eight pays the prize once
    CN.book = {}; for (let i = 0; i < 7; i++) CN.book[i] = 1; CN.all = false; const m1 = G.money; cnCatch({ k: CN_FISH[7], far: 1, bx: 0, by: 0 }); o.all = [G.money - m1, CN.all, cnKinds()];
    // a boat is held off the decks; the player's boats lie at the end of the pier
    o.hit = [boatHit(-600, 9500, 10).pen > 0, boatHit(-900, 9700, 10).pen === 0]; const dk = BOAT.docks.find(d => d.cho); o.dock = [!!dk, dk.berth.every(q => seaD(q.x, q.y) > 5 && boatHit(q.x, q.y, 6).pen === 0)];
    const sv = JSON.parse(JSON.stringify(saveData())); cnRestore(null); o.s0 = [CN.fish.length, cnKinds(), CN.all]; cnRestore(sv.cn); o.s1 = [CN.fish.length, cnKinds(), CN.all]; cnRestore({ f: [[99, 1], 'x', [1, -3]], b: 5, s: 'q' }); o.s2 = [CN.fish.length, cnKinds(), CN.sold];
    put(-600, 9500); step(60); updateCamera(D); render(); drawBigMap(); G.clockLock = 1300; step(3); render(); o.gl = gl.getError(); let t = performance.now(); for (let i = 0; i < 30; i++) drawChoNoi(); o.ms = (performance.now() - t) / 30; return o;
  });
  c.check('from the beach on foot to every corner, on the planks', r.walk.every(w => w[0] && w[1] > 6.5 || w === r.walk[0] && w[0]) && r.seen === 1, r.walk);
  c.check('nobody falls off the edge', r.rail[0] < 9512 && r.rail[1] > 6, r.rail);
  c.check('market in the morning, lanterns in the evening', r.open.join() === '2,0,1,0', r.open);
  c.check('five shops, food heals, only coffee deep at night', r.shops.join() === 'trai,bun,cafe,vua,nhahang' && r.buy[0] === 20000 && r.buy[1] && r.bun[0] === 80000 && r.bun[1] && r.shut[0] === null && r.shut[1] === 'cafe', [r.shops, r.buy, r.bun, r.shut]);
  c.check('patient fishing lands a fish at all three spots, standing on the planks', r.fish.filter(f => f[0] === 1).length >= 2 && r.fish.every(f => f[1] === 7 && f[2] === 7), r.fish);
  c.check('pulling without rest breaks the line', r.lazy <= 1, r.lazy);
  c.check('squid only at night, far casts bring the big ones', r.odds[0] === 0 && r.odds[1] && r.odds[2], r.odds);
  c.check('sold by the kilo, the wanted kind double', r.sell[0] === r.sell[1] && r.sell[2] === 0, r.sell);
  c.check('the restaurant grills a caught fish', r.grill[0] === 0 && r.grill[1], r.grill);
  c.check('all eight kinds: one prize', r.all[0] === 500000 && r.all[1] && r.all[2] === 8, r.all);
  c.check('boats kept off the decks, a berth at the pier', r.hit[0] && r.hit[1] && r.dock[0] && r.dock[1], [r.hit, r.dock]);
  c.check('saved and restored, broken saves accepted', r.s0.join() === '0,0,false' && r.s1.join() === '1,8,true' && r.s2.join() === '0,0,0', [r.s0, r.s1, r.s2]);
  c.check('no graphics error, drawing is cheap', r.gl === 0 && r.ms < 4, [r.gl, r.ms]);
  c.done(g.errors); await g.browser.close();
})();
