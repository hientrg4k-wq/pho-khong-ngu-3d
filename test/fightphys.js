// Vật lý khi đánh nhau (6zi-fightphys.js): xung lượng, khối lượng, ngã, ma sát, va tường, va người, nổ.
// Run: npm run build && node test/fightphys.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('fightphys');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; G.stars = 0; CHEAT.god = true;
    const ox = P.x, oy = P.y;
    const blow = (w, a, fn) => { MELEE_NOW = true; FP_SRC = { w: WEAP[w], a }; try { fn(); } finally { MELEE_NOW = false; FP_SRC = null; } };
    // light vs heavy: the same punch moves a runner zombie further than a tank, the king not at all
    const zr = spawnZombie(ox + 40, oy, 'runner'), zt = spawnZombie(ox + 40, oy + 20, 'tank'), zk = spawnZombie(ox + 40, oy - 20, 'king');
    for (const z of [zr, zt, zk]) { z.vx = z.vy = 0; blow('fist', null, () => fpHit(z, 1, 1, 0)); }
    res.mass = [zr.vx, zt.vx, zk.vx].map(v => +v.toFixed(1));
    res.massOk = zr.vx > zt.vx * 2 && zt.vx > zk.vx * 2 && Math.abs(zr.vx * 55 - zt.vx * 140) < 1;
    zombies.length = 0;
    // a running punch carries the body's momentum
    P.vx = 0; const j0 = (FP_SRC = { w: WEAP.fist, a: P }, fpBlowJ(1, 0)); P.vx = 130; const j1 = fpBlowJ(1, 0); FP_SRC = null; P.vx = 0;
    res.run = [Math.round(j0), Math.round(j1)]; res.runOk = j1 > j0 * 1.5;
    // gang members to hit
    const cr = spawnCrew(ox + 60, oy, GANG_DEFS[0], 3), [A, B, C] = cr.members;
    for (const e of cr.members) { e.fpx = e.fpy = 0; e.vx = e.vy = 0; e.knockT = 0; e.hp = e.max = 9999; }
    // a bullet hardly moves anyone
    fpHit(A, 20, 1, 0); res.bullet = Math.hypot(A.fpx, A.fpy); res.bulletOk = res.bullet < 1;
    A.fpx = A.fpy = 0;
    // a standing punch staggers, it doesn't throw
    blow('fist', null, () => fpHit(A, 34, 1, 0)); res.stag = [+A.fpx.toFixed(1), +(A.fpT || 0).toFixed(2), A.knockT || 0];
    res.stagOk = A.fpx > FP_STAG && A.fpx < FP_FALL && A.fpT > 0 && !(A.knockT > 0);
    A.fpx = A.fpy = 0; A.fpT = 0;
    // a spear thrust on the run knocks down
    const run = { x: 0, y: 0, vx: 140, vy: 0 };
    blow('spear', run, () => fpHit(B, 58, 1, 0)); res.fall = [+(B.knockT || 0).toFixed(2), +B.vx.toFixed(1)]; res.fallOk = B.knockT > 0 && B.vx > FP_FALL;
    // friction: the stagger dies away at μ·g, in about v/(μg) seconds
    B.knockT = 0; B.vx = B.vy = B.fpx = B.fpy = 0; B.x = ox - 300;   // (not rolling into A)
    A.fpx = 20; A.fpy = 0; A.fpT = 0.3; const x0 = A.x; for (let i = 0; i < 90; i++) fpUpdate(1 / 60);
    res.fric = [+(A.x - x0).toFixed(1), A.fpx]; res.fricOk = A.fpx === 0 && A.x - x0 > 3 && A.x - x0 < 12;
    // momentum shared body to body: equal masses, e = 0.3
    B.knockT = 1.5; B.x = ox + 300; B.y = oy; B.vx = 100; B.vy = 0; C.x = B.x + 9; C.y = oy; C.fpx = C.fpy = 0; C.knockT = 0; C.vx = C.vy = 0; C.fpBump = null;
    fpStep(B, 0, [gangers]);
    const pc = C.knockT > 0 ? C.vx : C.fpx;
    res.bump = [+B.vx.toFixed(1), +pc.toFixed(1)]; res.bumpOk = Math.abs(B.vx + pc - 100) < 0.5 && pc > B.vx && FIGHTPHYS.bumps > 0;
    // a wall: find one, throw a man at it
    let wall = null;
    for (let k = 0; k < 4000 && !wall; k++) { const x = ox + (Math.random() - 0.5) * 1600, y = oy + (Math.random() - 0.5) * 1600; if (!solidAt(x, y) && !solidAt(x + 6, y) && solidAt(x + 7.5, y) && solidAt(x + 9, y)) wall = { x, y }; }
    res.wallFound = !!wall;
    if (wall) {
      const s0 = FIGHTPHYS.slams; A.x = wall.x; A.y = wall.y; A.knockT = 1.5; A.vx = 90; A.vy = 0; A.fpWall = 0; A.hp = 500; A.max = 9999;
      fpUpdate(1 / 60); res.slam = [FIGHTPHYS.slams - s0, +(500 - A.hp).toFixed(1), +A.vx.toFixed(1)];
      res.slamOk = FIGHTPHYS.slams > s0 && A.hp < 500 && A.vx < 0;
    }
    // a blast: the push falls off with distance
    for (const e of cr.members) { e.knockT = 0; e.vx = e.vy = 0; e.fpx = e.fpy = 0; e.x = ox + 600; }
    A.y = oy + 30; B.y = oy + 150; const bx = ox + 600, by = oy;
    fpBlast(bx, by); const sp = e => Math.hypot(e.knockT > 0 ? e.vx : e.fpx, e.knockT > 0 ? e.vy : e.fpy);
    res.blast = [+sp(A).toFixed(1), +sp(B).toFixed(1)]; res.blastOk = sp(A) > sp(B) * 3 && A.knockT > 0;
    // the player: a gang punch staggers, hitting a tank pushes the player back (Newton 3)
    P.x = ox; P.y = oy; P.fpx = P.fpy = 0; P.downT = 0; CHEAT.god = false; P.hp = 1e6;
    blow('fist', null, () => hurtPlayer(5, Math.PI)); res.pStag = +P.fpx.toFixed(1); CHEAT.god = true; P.hp = PLAYER_HP;
    const px0 = P.x; step(20); res.pMoved = +(P.x - px0).toFixed(1);
    P.fpx = P.fpy = 0;
    const zt2 = spawnZombie(ox + 20, oy, 'tank'); blow('fist', P, () => fpHit(zt2, 34, 1, 0)); res.recoil = +P.fpx.toFixed(1);
    zombies.length = 0; P.fpx = P.fpy = 0;
    // cars: momentum by real masses
    const fake = (type, vx) => ({ type, vx, vy: 0, d: VDEF[type], sleep: false });
    const man = () => ({ x: 0, y: 0, vx: 0, vy: 0 });
    const cS = fake('sedan', 200), hS = fpCarHit(man(), cS, 1, 0);
    const cB = fake('bus', 200), hB = fpCarHit(man(), cB, 1, 0);
    const cM = fake('moto', 200), hM = fpCarHit(man(), cM, 1, 0);
    res.car = { sedan: [Math.round(hS.u), Math.round(cS.vx)], bus: [Math.round(hB.u), Math.round(cB.vx)], moto: [Math.round(hM.u), Math.round(cM.vx)] };
    // momentum kept: m·u + M·ΔV = 0
    res.carMom = Math.abs(70 * hS.u - 1400 * (200 - cS.vx)) < 1;
    res.carOk = hB.u > hS.u && hS.u > hM.u && cB.vx > cS.vx && cS.vx > cM.vx && hS.u > 200 && cM.vx < 160 && res.carMom;
    res.dmgOk = fpCarHit(man(), fake('sedan', 250), 1, 0).dmg > fpCarHit(man(), fake('sedan', 100), 1, 0).dmg * 5;
    // the king stops a car
    const cK = fake('sedan', 200); fpCarHit({ kind: 'king', x: 0, y: 0 }, cK, 1, 0); res.king = Math.round(cK.vx); res.kingOk = cK.vx < 60;
    // a real car into a gang member on an open road: thrown, slides by friction, the car slows
    const lane = (() => { for (const e of edges) { const a = nodes[e.a], b = nodes[e.b]; if (!a || !b || e.land || a.x !== b.x || Math.abs(a.y - b.y) < 500) continue; return { x: a.x + 8, y: Math.min(a.y, b.y) + 80 }; } })();
    res.lane = !!lane;
    if (lane) {
      for (const v of vehicles.slice()) if (dist(v.x, v.y, lane.x, lane.y + 200) < 400) v.remove = true;
      vehicles.length = 0;
      const car = makeVehicle('sedan', lane.x, lane.y, Math.PI / 2, { role: 'test' }); car.vx = 0; car.vy = 200; car.speed = 200; car.keep = true; car.ai = null; car.driver = null; vehicles.push(car);
      const D = cr.members[0]; D.x = lane.x; D.y = lane.y + 40; D.vx = D.vy = 0; D.knockT = 0; D.fpx = D.fpy = 0; D.hp = 9999; D.max = 9999; D.state = 'hang'; D.inCar = null; D.z = 0;
      const h0 = FIGHTPHYS.carHits, y0 = D.y; let maxV = 0;
      for (let i = 0; i < 240; i++) { car.vx = 0; if (i > 12) car.vy = 0; step(1); maxV = Math.max(maxV, Math.hypot(D.vx, D.vy)); if (i === 12) { res.carV = Math.round(car.vy); } }
      res.hitReal = [FIGHTPHYS.carHits - h0, Math.round(maxV), Math.round(D.y - y0), +(D.knockT || 0).toFixed(1), Math.round(9999 - D.hp)];
      res.hitRealOk = FIGHTPHYS.carHits > h0 && maxV > 150 && D.y - y0 > 60 && 9999 - D.hp > 20;
      // thrown into a parked car: the parked car is shoved, the body hurt
      const pk = makeVehicle('sedan', lane.x, lane.y + 260, Math.PI / 2, { role: 'test' }); pk.vx = pk.vy = 0; pk.keep = true; pk.ai = null; pk.driver = null; vehicles.length = 0; vehicles.push(pk);
      const E = cr.members[1]; E.x = lane.x; E.y = lane.y + 160; E.state = 'hang'; E.hp = 5000; E.max = 9999; E.knockT = 2; E.vx = 0; E.vy = 160; E.fpSlide = true; E.fpAir = 0; E.fpSv = null; E.fpCar = null; E.fpWall = 0;
      const i0 = FIGHTPHYS.intoCars;
      for (let i = 0; i < 60 && FIGHTPHYS.intoCars === i0; i++) { step(1); }
      res.into = [FIGHTPHYS.intoCars - i0, +Math.hypot(pk.vx, pk.vy).toFixed(1), Math.round(5000 - E.hp), Math.round(E.vy)];
      res.intoOk = FIGHTPHYS.intoCars > i0 && Math.hypot(pk.vx, pk.vy) > 2 && E.hp < 5000 && E.vy < 60;
      // a car hits a bike from the side: the rider is struck as a 70 kg body and keeps the bike's own speed (Newton 1)
      const lp = () => peds.filter(p => p.fpSlide && p.state === 'down').pop();
      const bk = makeVehicle('moto', lane.x, lane.y + 400, 0, { role: 'traffic' }); bk.driver = 'ai'; bk.keep = true; vehicles.push(bk);
      const cc = makeVehicle('sedan', lane.x, lane.y + 370, Math.PI / 2, { role: 'test' }); cc.keep = true; vehicles.push(cc);
      bk.pvx = 150; bk.pvy = 0; bk.vx = 60; bk.vy = 60; cc.pvx = 0; cc.pvy = 200; cc.vx = 0; cc.vy = 170;
      const n0 = peds.length; motoThrow(bk, cc, 200); const rp = peds.length > n0 ? peds[peds.length - 1] : null;
      res.side = rp ? [Math.round(rp.vx), Math.round(rp.vy), !!rp.fpSlide, bk.fallen] : null;
      res.sideOk = rp && rp.vx > 40 && rp.vx < 150 && rp.vy > 150 && rp.fpSlide && bk.fallen;
      vehicles.length = 0;
      // the bike hits someone: the bike jolts, its rider flies on over the bars
      const bk2 = makeVehicle('moto', lane.x, lane.y + 400, Math.PI / 2, { role: 'traffic' }); bk2.driver = 'ai'; bk2.keep = true; bk2.vx = 0; bk2.vy = 200; vehicles.push(bk2);
      const vic = spawnPedFree(lane.x, lane.y + 420); const s0 = FIGHTPHYS.spills || 0, n1 = peds.length;
      fpCarHit(vic, bk2, 0, 1); fpUpdate(1 / 60);
      const rider = peds.length > n1 ? peds[peds.length - 1] : null;
      res.spill = [(FIGHTPHYS.spills || 0) - s0, bk2.fallen, rider ? Math.round(rider.vy) : null, Math.round(bk2.vy)];
      res.spillOk = FIGHTPHYS.spills > s0 && bk2.fallen && rider && rider.vy > 150 && bk2.vy < 200;
      // the player on a bike hits someone: over the bars too
      vehicles.length = 0;
      const bk3 = makeVehicle('moto', lane.x, lane.y + 400, Math.PI / 2, { role: 'player' }); bk3.keep = true; vehicles.push(bk3); enterCar(bk3); bk3.vx = 0; bk3.vy = 180;
      const vic2 = spawnPedFree(lane.x, lane.y + 420); fpCarHit(vic2, bk3, 0, 1); fpUpdate(1 / 60);
      res.pSpill = [!P.car, +P.downT.toFixed(1), Math.round(P.vy)]; res.pSpillOk = !P.car && P.downT > 1 && P.vy > 120;
      // the player's bike into a wall: the rider keeps the bike's speed
      P.downT = 0; P.vx = P.vy = 0; vehicles.length = 0;
      const bk4 = makeVehicle('moto', lane.x, lane.y + 400, Math.PI / 2, { role: 'player' }); bk4.keep = true; vehicles.push(bk4); enterCar(bk4); bk4.speed = 240; bk4.vx = 0; bk4.vy = 20;
      throwOffBike(bk4, 260, null); res.wallRide = [!P.car, Math.round(Math.hypot(P.vx, P.vy))]; res.wallRideOk = !P.car && Math.hypot(P.vx, P.vy) > 200;
      P.downT = 0; P.vx = P.vy = 0; P.fpSlide = false;
      vehicles.length = 0;
    }
    // switched off: the old pushes
    FIGHTPHYS.on = false; C.vx = 0; C.knockT = 0; C.fpx = 0; hurtAlly(C, 10, 1, 0); res.off = [C.vx, C.fpx]; FIGHTPHYS.on = true;
    // a real brawl for a while: no errors
    cr.hate = 50; for (const e of cr.members) { e.x = ox + 50 + Math.random() * 30; e.y = oy + Math.random() * 30; e.hp = 200; e.knockT = 0; }
    P.weapon = 'fist'; step(240);
    try { render(); res.draw = 'ok'; } catch (e) { res.draw = String(e); }
    return res;
  });
  c.check('cùng một cú đấm: người nhẹ văng xa, zombie to nhích ít, zombie chúa đứng yên (Δv = J/m)', r.massOk, r.mass);
  c.check('vừa chạy vừa đấm thì mạnh hơn (động lượng của người đánh)', r.runOk, r.run);
  c.check('trúng đạn không văng người (động lượng đạn nhỏ)', r.bulletOk, r.bullet);
  c.check('đấm đứng thì loạng choạng, không ngã', r.stagOk, r.stag);
  c.check('đâm thương khi đang chạy thì ngã', r.fallOk, r.fall);
  c.check('ma sát làm chậm dần rồi dừng', r.fricOk, r.fric);
  c.check('người văng va người: bảo toàn động lượng', r.bumpOk, r.bump);
  c.check('văng vào tường: mất máu, bật ngược lại', r.wallFound && r.slamOk, r.slam);
  c.check('vụ nổ: gần đẩy mạnh, xa đẩy yếu', r.blastOk, r.blast);
  c.check('người chơi bị đấm thì lùi lại, đấm zombie to thì bị bật lại', r.pStag > 9 && r.pMoved > 2 && r.recoil < 0, [r.pStag, r.pMoved, r.recoil]);
  c.check('xe tông: xe buýt hất mạnh nhất và gần như không chậm, xe máy chậm hẳn (bảo toàn động lượng)', r.carOk, r.car);
  c.check('xe càng nhanh càng nặng (chấn thương theo bình phương tốc độ)', r.dmgOk);
  c.check('tông zombie chúa: xe khựng lại', r.kingOk, r.king);
  c.check('xe thật tông người: văng xa, trượt rồi dừng, mất máu', r.lane && r.hitRealOk, [r.hitReal, r.carV]);
  c.check('người văng vào xe đỗ: xe bị đẩy, người mất máu và dừng lại', r.lane && r.intoOk, r.into);
  c.check('ô tô đụng ngang xe máy: người lái giữ một phần đà xe máy (ma sát với nắp xe kéo bớt), cộng cú tông', r.lane && r.sideOk, r.side);
  c.check('xe máy tông người: xe khựng lại, người lái văng qua tay lái, xe đổ', r.lane && r.spillOk, r.spill);
  c.check('anh lái xe máy tông người: anh cũng văng khỏi xe', r.lane && r.pSpillOk, r.pSpill);
  c.check('xe máy đâm tường: người văng đi với tốc độ của xe', r.lane && r.wallRideOk, r.wallRide);
  c.check('tắt vật lý thì về cách đẩy cũ', r.off[0] === 50 && !r.off[1], r.off);
  c.check('đánh nhau không lỗi', r.draw === 'ok' && g.errors.length === 0, [r.draw, g.errors.slice(0, 3)]);
  await g.browser.close();
  c.done();
})();
