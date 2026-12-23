// The two streets and the open-air bar (6zze-phochoi.js): houses set back, the wide pavement, the people, eating, the clubs
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('phochoi'), g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; CHEAT.god = true; clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; WEATHER.lock = 'clear'; if (P.car) exitCar(true); dlyAdd = () => {}; G.stars = 0; skPrice = n => n;
    const go = (V, u, w) => { const [x, y] = clPt(V, u, w); P.x = x; P.y = y; P.vx = P.vy = 0; if (CLP.sit) clStand(); step(70); };
    res.n = PC_ST.map(S => PC.V.filter(V => V.st === S).length); res.dem = CL.V.filter(V => V.k === 'dem').length;
    // the houses stand back on both sides; the pavement in front of them is free to walk, the houses are solid
    let near = 0, back = 0, blocked = 0, open = 0, inHouse = 0, tot = 0, low = 0;
    for (const S of PC_ST) for (const b of buildings) if (b.x1 > S.x0 && b.x0 < S.x1 && b.kind === 'house') { if (b.front === 'S' && Math.abs(b.y1 - S.y0) < 60) b.y1 === S.y0 ? near++ : back++; if (b.front === 'N' && Math.abs(b.y0 - S.y1) < 60) b.y0 === S.y1 ? near++ : back++; if (b.y1 - b.y0 < 12) low++; }
    for (const V of PC.V) for (let u = -V.len / 2 + 6; u < V.len / 2 - 5; u += 6) { for (const w of [-48, -40, -28, -14, 0]) { tot++; if (solidAt(...clPt(V, u, w))) blocked++; else open++; } if (solidAt(...clPt(V, u, V.fw - 6))) inHouse++; }
    res.back = [near, back, low]; res.free = [blocked, open]; res.house = inHouse / (PC.V.length * 50);
    res.tables = PC.V.map(V => V.tables.length); res.tblRoad = PC.V.some(V => V.tables.some(T => onRoadway(...clPt(V, T.u, T.w)) || solidAt(...clPt(V, T.u, T.w))));
    // an evening in the food street
    const A = PC.V.find(V => V.k === 'nhau'), D = PC.V.find(V => V.k === 'dem'), role = (V, k) => V.peds.filter(p => p.job && p.job.role === k);
    G.clockLock = 20 * 60; go(A, A.shops[1].u, -8); render(); res.gl = [gl.getError()]; res.food = [A.live, A.peds.filter(p => p.job.sit).length, role(A, 'cook').length, role(A, 'waiter').length]; res.hintA = clHint();
    const pick0 = storyChoice; let ch = null; storyChoice = (t, s, o, cb) => { ch = { t, o, cb }; };
    G.money = 5000000; P.hp = 60; const F = pcShopAt(A, A.shops[1].u); clAction(); res.menu = [ch.t, ch.o.length]; ch.cb(1); res.eat = [5000000 - G.money, P.hp > 60]; clAction(); const m1 = G.money; ch.cb(0); res.sit = [!!CLP.sit, m1 - G.money - F.p - CL_BEER]; if (CLP.sit) clStand();
    // day: the kitchens are open, the clubs are shut
    G.clockLock = 11 * 60; go(A, 0, -8); res.noon = A.live; go(D, D.clubs[1].u, -8); res.demDay = D.live;
    // night in the street of clubs: doormen, people inviting guests in (adults in long dress or a neat suit), guests at the tables
    G.clockLock = 22 * 60; go(D, D.clubs[1].u, -8); render(); res.gl.push(gl.getError()); res.night = [D.live, role(D, 'bounce').length, role(D, 'greet').length, D.peds.filter(p => p.job.sit).length, role(D, 'party').length]; res.host = role(D, 'greet').every(p => (p.look.fit === 'nu_ao_dai' || p.look.pants === '#1b1b1f') && !p.look.kid);
    res.hintD = clHint(); clAction(); res.demMenu = ch.o.length; const m2 = G.money; ch.cb(2); res.demSit = [!!CLP.sit, m2 - G.money]; clStand(); clAction(); ch.cb(3); res.tip = PC.t; clAction(); ch.cb(0); res.dance = KARA.on; karaEnd && karaEnd(true); KARA.on = false; res.lights = (gatherLights(), R3.lights.filter(l => l.p === 1).length);
    G.stars = 2; ch = null; clAction(); res.refuse = ch === null; G.stars = 0;
    // walk away: everybody goes home
    P.x = 2831; P.y = 3672; step(70); res.left = PC.V.reduce((s, V) => s + V.peds.length, 0);
    // the bar in the park
    const B = PC.bar; go(B, 0, B.hw - 6); render(); res.gl.push(gl.getError()); res.bar = [B.live, B.peds.some(p => p.job.lua), IM.pcBox.count]; G.money = 3000000; clAction(); ch.cb(3); res.round = [3000000 - G.money, B.peds.filter(p => p.act === 'wave').length]; storyChoice = pick0;
    const hits = []; { const c = document.createElement('canvas').getContext('2d'); drawCityLifeMap(c, (x, y) => [x, y], 0, 1, false, (x, y, r, t) => hits.push(t)); } res.map = [hits.filter(t => /PHỐ ĐÈN ĐỎ/.test(t)).length, hits.filter(t => /PHỐ ẨM THỰC/.test(t)).length];
    return res;
  });
  console.log(JSON.stringify(r));
  c.check('two streets, both sides of two blocks each', r.n.join() === '4,4' && r.dem === 4, [r.n, r.dem]);
  c.check('the houses stand back, none left at the old line', r.back[0] === 0 && r.back[1] > 40 && !r.back[2], r.back);
  c.check('the wide pavement is free, the houses are solid', r.free[0] < r.free[1] * 0.02 && r.house > 0.8, [r.free, r.house]);
  c.check('tables outside, none in the road or in a wall', r.tables.every(n => n >= 8) && !r.tblRoad, r.tables);
  c.check('food street in the evening: guests, cooks, waiters', r.food[0] && r.food[1] >= 6 && r.food[2] >= 2 && r.food[3] >= 1 && /GỌI MÓN/.test(r.hintA), [r.food, r.hintA]);
  c.check('eating: pays, gives health, one can sit down', r.menu[1] === 4 && r.eat[0] > 0 && r.eat[1] && r.sit[0] && r.sit[1] === 0, [r.menu, r.eat, r.sit]);
  c.check('open hours', r.noon && !r.demDay, [r.noon, r.demDay]);
  c.check('street of clubs at night: doormen, hosts, guests', r.night[0] && r.night[1] >= 3 && r.night[2] >= 4 && r.night[3] >= 2 && r.host, [r.night, r.host]);
  c.check('clubs: sit outside, ask the host, dance; wanted people are refused', r.demMenu === 5 && r.demSit[0] && r.demSit[1] > 0 && r.tip > 0 && r.dance && r.refuse, [r.hintD, r.demMenu, r.demSit, r.tip, r.dance, r.refuse]);
  c.check('coloured light on the street', r.lights >= 2, r.lights);
  c.check('everybody goes home when nobody is there', r.left === 0, r.left);
  c.check('the bar: fire dancer, floor of light, a round for everybody', r.bar[0] && r.bar[1] && r.bar[2] >= 30 && r.round[0] === 1000000 && r.round[1] > 5, [r.bar, r.round]);
  c.check('one mark on the map for each street; drawn without an error', r.map.join() === '1,1' && r.gl.every(e => e === 0), [r.map, r.gl]);
  c.done(g.errors); await g.browser.close();
})();
