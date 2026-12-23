// The player's own villa: for sale, the door, the rooms, the garage, the guards of the gang, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('bietthu');
  const g = await openGame({ width: 800, height: 450 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; };
    G.state = 'play'; CHEAT.god = true; TET.on = false; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 600; G.mission = null; resetWeapons(); if (P.car) exitCar(true); G.gang = -1; G.own = null; G.tt = false;
    let ans = 0; storyChoice = (t, s, o, cb) => { res.menu = [t, o.length]; cb(ans); };
    const S = KM.villas.filter(V => V.bt); res.n = S.length; const free = (V, u, d) => !solidAt(btX(V, u), btZ(V, d)) && !circAt(btX(V, u), btZ(V, d), 4);
    // shut and full price first
    const V = S.find(q => q.i === 10), e = V.e0; res.shut = S.map(q => !free(q, 110, q.e0 + 0.8)); put(V.gate.x, V.gate.y); step(2); res.h0 = clHint(); G.money = 1000; clAction(); res.poor = [V.own, G.money];
    G.money = 4100000; clAction(); res.buy = [V.own, G.money]; step(60); res.noGang = !V.crew;
    // the way in, room by room, in all three houses
    const way = [[110, -10], [110, 6], [90, 8], [70, 8], [70, 52], [52, 54], [52, 70], [50, 84]], way2 = [[92, 54], [92, 68], [74, 68], [74, 90], [107, 90]];
    res.path = S.map(q => { const o = q.own; q.own = true; btDoor(q); let bad = 0; for (const w of [way, way2]) for (let k = 0; k + 1 < w.length; k++) for (let t = 0; t <= 20; t++) if (!free(q, lerp(w[k][0], w[k + 1][0], t / 20), q.e0 + lerp(w[k][1], w[k + 1][1], t / 20))) bad++; btPosts(q); const pp = [...q.post, ...q.beat, q.gz].map((p, k) => solidAt(p.x, p.y) || circAt(p.x, p.y, 5) ? k + 1 : 0).filter(k => k).join(); q.own = o; btDoor(q); return [bad, pp]; });
    put(btX(V, 110), btZ(V, e - 8)); step(20); for (let i = 0; i < 60; i++) { P.y += V.dir * 0.5; step(1); } res.walkIn = HOMES.inside === V.H;
    // the rooms
    const at = k => { put(V.at[k].x, V.at[k].y); step(2); return clHint(); }; res.hTv = at('tv'); clAction(); step(5); res.sit = [!!CLP.sit, clHint()]; clStand(); step(5); res.up = !CLP.sit && !solidAt(P.x, P.y); if (!res.up) res.upAt = [!!CLP.sit, P.x - btX(V, 0), (P.y - btZ(V, e)) * V.dir];
    P.hp = 20; res.hFr = at('fr'); clAction(); res.eat = P.hp > 20; res.hGun = at('gun'); clAction(); res.gun = gunAmmo() > 0; res.hBed = at('bed'); G.clockLock = null; const c0 = HOMES.sleeps; clAction(); res.bed = [HOMES.sleeps - c0, P.hp === PLAYER_HP]; G.clockLock = 600;
    render(); res.gl1 = gl.getError();
    // the garage: more places, a car away and out again, drawn up by car
    put(V.gz.x, V.gz.y); step(2); res.hGar = clHint(); res.max = garageMax(); clAction(); res.open = G.state; closeGarage(); step(2);
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k); const v = makeVehicle('sedan', V.gz.x, V.gz.y, V.gz.a, { role: 'player' }); enterCar(v); V.gz.inside = false; step(4); res.byCar = G.state; const n0 = G.garage.length; garageStore(); res.store = G.garage.length - n0; garageTakeOut(G.garage.length - 1); closeGarage(); step(30); res.out = [!!P.car, P.car && Math.abs(wrapAng(P.car.a - V.gz.a)) < 0.2]; exitCar(true); for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    // in a gang: guards at their posts, one on his round; they greet, they fight for the player, they go with the gang
    G.gang = 0; put(V.gate.x + 60, V.gate.y); step(120); const C = V.crew; res.guards = C ? C.members.length : 0; res.def = C && C.def === GANG_DEFS[0]; const b0 = C.members[3] ? [C.members[3].x, C.members[3].y] : null; step(60 * 9);
    res.posts = C.members.slice(0, 3).map(m => Math.round(dist(m.x, m.y, m.post.x, m.post.y))); res.beat = b0 && Math.round(dist(b0[0], b0[1], C.members[3].x, C.members[3].y)); res.friend = friendlyCrew(C) && C.hate <= 0;
    const foe = spawnCrew(V.gate.x - 130, V.gate.y - V.dir * 30, GANG_DEFS[1], 2); for (const m of foe.members) { m.hp = m.max = 60; } gangProvoke(foe); const hp0 = foe.members.reduce((s, m) => s + Math.max(0, m.hp), 0); step(60 * 9); res.fight = hp0 - foe.members.reduce((s, m) => s + Math.max(0, m.hp), 0);
    G.gang = -1; step(30); res.left = !V.crew && !gangers.some(m => m.crew === C && m.state !== 'down' && !m.gone); clearGangs(); GANG.spawnT = 9999;
    // the other gangs' colours too: Trẻ Trâu
    G.tt = true; step(60); res.tt = !!V.crew && V.crew.def === BIKER_DEF; G.tt = false; step(20);
    // the save
    G.garage = [1, 2, 3, 4, 5].map(() => ({ type: 'sedan', model: 'sedan', color: '#ffffff', tune: null })); const s = JSON.parse(JSON.stringify(saveData())); btRestore(null); garageRestore(null); res.lost = [V.own, !free(V, 110, e + 0.8)]; btRestore(s.bt); garageRestore(s.gar); res.back = [V.own, free(V, 110, e + 0.8), G.garage.length];
    // decorating: a colour is paid for and drawn; cars from the garage in the yard, driven off, left in a free place; saved
    { step(60); const W = S.find(q => q.i === 6); W.own = true; btDoor(W); G.money = 100000; put(W.at.deco.x, W.at.deco.y); step(30); res.hDeco = clHint(); const seq = [0, 2, 6], q0 = storyChoice; storyChoice = (t, s, o, cb) => { res.dm = (res.dm || []).concat(t + '|' + o.length); cb(seq.shift()); }; clAction(); res.paint = [W.deco[0], G.money, btDecoTint(W, 0)[2] < 0.5, btPaintOn(W, 0, 2)]; G.money = 100; res.broke = btPaintOn(W, 1, 3); storyChoice = q0;
      render(); res.tint = ['w', 'n', 's', 'r'].map(k => IM['bt_' + k + W.i].count); G.garage = ['#ffffff', '#ff0000'].map(k => ({ type: 'sedan', model: 'sedan', color: k, tune: null }));
      let k = 0; storyChoice = (t, s, o, cb) => { if (k++ < 1) cb(0); }; btYardMenu(W); step(30); const v = W.slot[0].v; res.show = [W.slot.length, G.garage.length, !!v && v.color, W.slot.map(q => !solidAt(q.x, q.y) && !circAt(q.x, q.y, 9))]; render();
      const sv = JSON.parse(JSON.stringify(btSaveData())); enterCar(v); step(3); res.gone = [W.yard[0], v.keep]; exitCar(true); v.role = 'player'; put(v.x - 30, v.y); step(5); res.again = [W.yard[0] && W.yard[0].color, W.slot[0].v === v];
      btRestore(null); res.clean = [W.deco[0], W.yard[0]]; btRestore(sv); step(10); res.kept = [W.deco[0], W.yard[0] && W.yard[0].color, !!W.slot[0].v]; btYardIn(W); res.stored = [W.yard[0], G.garage.length]; btRestore({ o: [6], d: { 6: ['x', 99, -1, 2] }, y: { 6: [{ type: 'zz' }, 3] } }); res.junk = [W.deco, W.yard]; btRestore(s.bt); storyChoice = q0; }
    G.clockLock = 60 * 22; put(V.gate.x, V.gate.y); step(20); render(); res.gl2 = gl.getError(); return res;
  });
  console.log(JSON.stringify(r));
  c.check('three villas for sale, shut till they are bought', r.n === 3 && r.shut.every(q => q) && /MUA/.test(r.h0), r.h0);
  c.check('no money no house, then the price is paid', r.poor[0] === false && r.poor[1] === 1000 && r.buy[0] && r.buy[1] === 100000, JSON.stringify([r.poor, r.buy]));
  c.check('every room can be reached, the posts are free', r.path.every(q => !q[0] && !q[1]) && r.walkIn, JSON.stringify(r.path));
  c.check('sofa, fridge, gun cabinet, bed', /SOFA/.test(r.hTv) && r.sit[0] && r.up && /LẠNH/.test(r.hFr) && r.eat && /SÚNG/.test(r.hGun) && r.gun && /NGỦ/.test(r.hBed) && r.bed[0] === 1 && r.bed[1], JSON.stringify([r.hTv, r.sit, r.up, r.hFr, r.eat, r.hGun, r.gun, r.hBed, r.bed]));
  c.check('the garage: six places, by foot and by car', /GARA/.test(r.hGar) && r.max === 6 && r.open === 'garage' && r.byCar === 'garage' && r.store === 1 && r.out[0] && r.out[1], JSON.stringify([r.hGar, r.max, r.open, r.byCar, r.store, r.out]));
  c.check('guards only for a gang member, at their posts, one on his round', r.noGang && r.guards === 4 && r.def && r.friend && r.posts.every(d => d < 14) && r.beat > 20, JSON.stringify([r.noGang, r.guards, r.posts, r.beat]));
  c.check('they fight for the player', r.fight > 0, r.fight); c.check('out of the gang: the guards leave; Trẻ Trâu send theirs', r.left && r.tt);
  c.check('the villa and its cars are saved', !r.lost[0] && r.lost[1] && r.back[0] && r.back[1] && r.back[2] === 5, JSON.stringify([r.lost, r.back])); c.check('no drawing error', r.gl1 === 0 && r.gl2 === 0);
  c.check('decorating: paid, drawn, junk refused', /TRANG TRÍ/.test(r.hDeco) && r.paint[0] === 2 && r.paint[1] === 80000 && r.paint[2] && r.paint[3] === false && r.broke === false && r.tint.every(q => q === 1) && r.junk[0].join() === '0,0,0,2' && r.junk[1].every(q => q === null), JSON.stringify([r.hDeco, r.dm, r.paint, r.broke, r.tint, r.junk]));
  c.check('cars on show: put out, driven off, left again, saved, stored', r.show[0] === 3 && r.show[1] === 1 && r.show[2] === '#ffffff' && r.show[3].every(q => q) && r.gone[0] === null && r.gone[1] === false && r.again[0] === '#ffffff' && r.again[1] && r.clean[0] === 0 && r.clean[1] === null && r.kept[0] === 2 && r.kept[1] === '#ffffff' && r.kept[2] && r.stored[0] === null && r.stored[1] === 2, JSON.stringify([r.show, r.gone, r.again, r.clean, r.kept, r.stored]));
  c.done(g.errors); await g.browser.close();
})();
