// Băng Trẻ Trâu (the user asked): a big motorbike-only gang roaming the whole map in packs of 3–5,
// flashy clothes, pipes popping all the time, new weapons (dao phóng lợn, beer bottles), harassing
// people, jeering at the police and running away. Gia Lâm is their turf; their bike lot on the avenue.
// Run: npm run build && node test/bikers.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('bikers');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false;
    BIKERS.spawnT = 9999; G.clockLock = 23 * 60; NZ.enabled = false; G.stars = 0;
    const clearCars = () => { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k); };
    // ---- weapons ----
    res.weap = { order: WORDER.slice(8, 10), pk: WEAP.pigknife.reach > WEAP.spear.reach && BLADES.includes('pigknife'), bt: !!WEAP.bottle.throw && THROWN.includes('bottle') };
    P.ammo.bottle = 0; takeItem('bottle'); res.weap.picked = P.ammo.bottle;
    // throw one at a gang member standing 120 ahead: it flies in an arc, smashes on them, they are hurt
    P.x = 5 * CELL + 120; P.y = 5 * CELL + 12; P.a = 0; cam.x = P.x; cam.y = P.y;   // on the road, throwing along it
    const tgt = spawnCrew(P.x + 120, P.y, GANG_DEFS[0], 1).members[0], thp = tgt.hp;
    const s0 = G.smashed || 0;
    throwBottle(P.x, P.y, 0, WEAP.bottle, 'player', 120);
    res.weap.flying = BOTTLES.length;
    let maxZ = 0;
    for (let i = 0; i < 60 && BOTTLES.length; i++) { tgt.x = P.x + 120; tgt.y = P.y; tgt.vx = tgt.vy = 0; maxZ = Math.max(maxZ, BOTTLES[0].z); step(1); }
    res.weap.smashed = (G.smashed || 0) - s0; res.weap.on = G.lastSmash; res.weap.hurt = Math.round(thp - tgt.hp); res.weap.arc = Math.round(maxZ);
    clearGangs();
    // the player throws from the weapon wheel (fire button)
    P.weapon = 'bottle'; P.ammo.bottle = 3; P.fireCD = 0; const b0 = G.bottles || 0;
    combatUpdate(1 / 60, { fire: true, mx: 0, my: 0 }); res.weap.thrown = (G.bottles || 0) - b0; res.weap.left = P.ammo.bottle;
    P.weapon = 'fist';
    // ---- a pack ----
    clearCars(); peds.length = 0; GANG.spawnT = 9999; RUMBLE.on = false;   // clearGangs lets gangs come again: no chance fight in the middle of the ride
    P.x = 4 * CELL + 30; P.y = 4 * CELL + 200; cam.x = P.x; cam.y = P.y;
    let p = null; for (let k = 0; k < 20 && !p; k++) p = spawnPack(P.x, P.y, 300, 900, true);
    res.pack = { ok: !!p };
    if (!p) return res;
    p.harassCD = p.copCD = 9999;   // (the police have their own part below)
    const riders = p.crew.members;
    res.pack.n = p.bikes.length; res.pack.moto = p.bikes.every(v => v.type === 'moto' && v.tuned && v.biker === p);
    res.pack.riders = riders.length; res.pack.mounted = riders.every(e => e.inCar && e.inCar.riders.includes(e));
    res.pack.flashy = riders.every(e => BIKER_COLS.includes(e.look.shirt));
    res.pack.weap = riders.every(e => ['pigknife', 'bottle', 'machete'].includes(e.weapon));
    // ride for 40 seconds with the camera on the leader: far, together, popping, not crashing
    let crash = 0, hard = 0, wall = 0, spread = 0, ns = 0, travel = 0, lx = p.bikes[0].x, ly = p.bikes[0].y;
    const keepImpact = onVehicleImpact, keepStatic = impulseStatic;
    onVehicleImpact = (A, imp, x, y, B) => { if (A.biker && B) { crash++; if (imp > 160) hard++; } return keepImpact(A, imp, x, y, B); };
    impulseStatic = (v, x, y, nx, ny) => { if (v.biker && -(v.vx * nx + v.vy * ny) > 60) wall++; return keepStatic(v, x, y, nx, ny); };
    const pops0 = G.pops || 0;
    for (let t = 0; t < 60 * 40; t++) {
      step(1);
      const L = p.bikes.find(v => v.riders.length) || p.bikes[0];
      cam.x = L.x; cam.y = L.y; P.x = L.x + 600; P.y = L.y + 600;
      travel += dist(L.x, L.y, lx, ly); lx = L.x; ly = L.y;
      if (t % 30 === 0) for (const v of p.bikes) if (v !== L) { spread += dist(v.x, v.y, L.x, L.y); ns++; }
    }
    res.ride = { crash, hard, wall, travel: Math.round(travel), spread: Math.round(spread / Math.max(1, ns)), pops: (G.pops || 0) - pops0, alive: BIKERS.packs.includes(p), mode: p.mode };
    onVehicleImpact = keepImpact; impulseStatic = keepStatic;
    // ---- harassing the player on foot ----
    const L = p.bikes.find(v => v.riders.length && v.ai && !v.dead) || p.bikes[0];   // the bike that leads now
    P.x = L.x + Math.cos(L.a) * 160; P.y = L.y + Math.sin(L.a) * 160;
    if (solidAt(P.x, P.y)) { P.x = L.x; P.y = L.y + 40; }
    P.vx = P.vy = 0; p.harassCD = 0; p.mode = 'cruise'; p.copCD = 60; cam.x = P.x; cam.y = P.y;
    const hp0 = P.hp, th0 = G.bottles || 0;
    let near = 0, nn = 0, sawHarass = false;
    for (let t = 0; t < 60 * 10; t++) {
      step(1); cam.x = P.x; cam.y = P.y;
      if (p.mode === 'harass') sawHarass = true;
      if (t % 20 === 0 && p.mode === 'harass') for (const v of p.bikes) { near += dist(v.x, v.y, P.x, P.y) < 260 ? 1 : 0; nn++; }
    }
    res.harass = { saw: sawHarass, near: Math.round(near / Math.max(1, nn) * 100) / 100, bottles: (G.bottles || 0) - th0, hurt: Math.round(hp0 - P.hp), hate: p.crew.hate > 0, said: riders.some(e => e.say) };
    RUMBLE.on = true;
    // ---- police: a patrol car comes by: jeer, then run, and the car gives chase ----
    p.mode = 'cruise'; p.harassCD = 9999; p.copCD = 0;
    if (!p.bikes.some(v => v.riders.length && !v.dead)) {   // a bottle hit made them get off and fight: back on the bikes
      p.crew.hate = 0; const live = p.crew.members.filter(e => e.hp > 0);
      p.bikes.filter(v => !v.dead).forEach((v, k) => { if (live[k]) bikerMount(live[k], v); });
      bikerGo(p);
    }
    const L2 = p.bikes.find(v => v.riders.length);
    P.x = L2.x + 900; P.y = L2.y + 900;
    const pc = makeVehicle('police', L2.x + Math.cos(L2.a) * 200, L2.y + Math.sin(L2.a) * 200, L2.a + Math.PI, { driver: 'ai', role: 'police' });
    let n0 = nearestNodeClear(pc.x, pc.y), n1 = nodes[n0].nb[0]; makePoliceAI(pc, n0, n1, false);
    const f0 = G.bikerFlees || 0, t0 = G.bikerTaunts || 0, ch0 = BIKERS.chases;
    let sawTaunt = false, sawFlee = false, d0 = dist(L2.x, L2.y, pc.x, pc.y), d1 = 0;
    for (let t = 0; t < 60 * 12; t++) {
      step(1); const Lx = p.bikes.find(v => v.riders.length) || L2; cam.x = Lx.x; cam.y = Lx.y;
      if (p.mode === 'taunt') sawTaunt = true; if (p.mode === 'flee') sawFlee = true;
      d1 = dist(Lx.x, Lx.y, pc.x, pc.y);
    }
    res.cop = { taunt: sawTaunt, flee: sawFlee, taunts: (G.bikerTaunts || 0) - t0, flees: (G.bikerFlees || 0) - f0, chase: BIKERS.chases - ch0, d0: Math.round(d0), d1: Math.round(d1), siren: pc.siren };
    // ---- provoked: off the bikes and into a fight with the player on foot ----
    const k = vehicles.indexOf(pc); if (k >= 0) removeVehicle(k);
    for (const v of vehicles) if (v.bkChase) v.bkT = 0;
    const L3 = p.bikes.find(v => v.riders.length);
    P.x = L3.x + Math.cos(L3.a) * 140; P.y = L3.y + Math.sin(L3.a) * 140;
    if (solidAt(P.x, P.y)) { P.x = L3.x; P.y = L3.y + 40; }
    P.hp = PLAYER_HP; cam.x = P.x; cam.y = P.y; p.mode = 'cruise';
    gangProvoke(p.crew);
    let off = 0, fight = 0;
    for (let t = 0; t < 60 * 12; t++) {
      step(1); cam.x = P.x; cam.y = P.y; P.hp = Math.max(P.hp, 150);
      off = Math.max(off, riders.filter(e => !e.inCar && e.state !== 'down').length);
      fight = Math.max(fight, riders.filter(e => e.state === 'fight').length);
    }
    res.fight = { mode: p.mode, off, fight, st: riders.map(e => (e.inCar ? 'car:' : '') + e.state + ':' + Math.round(dist(e.x, e.y, P.x, P.y))) };
    // ---- a rider shot off the saddle (on a fresh pack) ----
    clearGangs(); clearCars();
    P.x = 6 * CELL + 30; P.y = 6 * CELL + 200; cam.x = P.x; cam.y = P.y;
    let q = null; for (let k2 = 0; k2 < 20 && !q; k2++) q = spawnPack(P.x, P.y, 300, 900, true);
    if (q) {
      q.harassCD = 9999; step(30);
      const v = q.bikes[0], e = v.riders[0];
      gangHurt(e, 9999, 1, 0, 'player'); step(5);
      res.shot = { down: e.state === 'down', off: !e.inCar, bikeRiders: v.riders.length, hate: q.crew.hate > 0 };
    }
    // ---- a pack rides past another gang's crew: jeers, bottles, off the bikes, a fight; the loser runs ----
    clearGangs(); clearCars(); BLOT.on = false;
    P.x = 4 * CELL + 30; P.y = 4 * CELL + 200; cam.x = P.x; cam.y = P.y;
    let rp = null; for (let k = 0; k < 20 && !rp; k++) rp = spawnPack(P.x, P.y, 200, 600, true);
    res.rum = { ok: !!rp };
    if (rp) {
      rp.harassCD = 9999; P.x += 3000;
      for (let t = 0; t < 60; t++) { step(1); cam.x = rp.bikes[0].x; cam.y = rp.bikes[0].y; }
      const L = rp.bikes[0], ah = { x: L.x + Math.cos(L.a) * 150, y: L.y + Math.sin(L.a) * 150 }, sp = gangSpot(ah.x, ah.y, 0, 60, true) || ah;
      const rc = spawnCrew(sp.x, sp.y, GANG_DEFS[1], 4); rc.moveT = 1e9; RUMBLE.cd = 0;
      const n0 = RUMBLE.n, w0 = Object.assign({}, RUMBLE.won), b0 = G.bottles || 0, sm0 = G.smashed || 0;
      let jeer = false, off = 0, end = false;
      for (let t = 0; t < 60 * 90 && !end; t++) {
        step(1); const Lx = rp.bikes.find(v => v.riders.length) || rp.bikes[0]; cam.x = (Lx.x + rc.x) / 2; cam.y = (Lx.y + rc.y) / 2;
        if (rp.mode === 'jeer') jeer = true;
        off = Math.max(off, rp.crew.members.filter(e => !e.inCar && e.state !== 'down').length);
        end = RUMBLE.n > n0 && !RUMBLE.list.length && t > 120;
      }
      const tt = (RUMBLE.won.tt || 0) - (w0.tt || 0), rv = (RUMBLE.won.rival || 0) - (w0.rival || 0);
      res.rum = { ok: true, started: RUMBLE.n - n0, jeer, off, end, tt, rv, noWar: !rp.crew.war && !rc.war, mode: rp.mode, rivalLeft: crewLive(rc) };
      // the loser goes: Trẻ Trâu lost → they ride off (flee after getting back on the bikes); the crew lost → it walks off
      for (let t = 0; t < 60 * 30 && rv && rp.mode !== 'flee'; t++) { step(1); const Lx = rp.bikes.find(v => v.riders.length) || rp.bikes[0]; cam.x = Lx.x; cam.y = Lx.y; }
      res.rum.after = rv ? rp.mode : Math.round(dist(rc.x, rc.y, sp.x, sp.y));
    }
    // ---- another gang drives up to the bike lot and fights the gang there ----
    clearGangs(); clearCars(); BLOT.on = true;
    P.x = BIKE_LOT.cx + 450; P.y = AVE_Y - 250; cam.x = P.x; cam.y = P.y; BLOT.goT = 9999; BLOT.hangT = 0; RUMBLE.raidT = 9999;
    step(60 * 4);
    const rc2 = lotRaid(GANG_DEFS[2]);
    res.raid = { called: !!rc2, men: rc2 ? rc2.members.length : 0, cars: TURF.cars.length, carsFar: TURF.cars.every(v => dist(v.x, v.y, BIKE_LOT.cx, BIKE_LOT.cy) > 400 && Math.abs(v.y - AVE_Y) < RW) };
    if (rc2) {
      const w1 = Object.assign({}, RUMBLE.won); let fight = false, done = false, out = 0;
      for (let t = 0; t < 60 * 150 && !done; t++) {
        step(1); cam.x = P.x; cam.y = P.y;
        out = Math.max(out, rc2.members.filter(e => !e.inCar && inBikeLot(e.x, e.y, 120)).length);
        if (RUMBLE.raid && RUMBLE.raid.fight) fight = true;
        done = fight && !RUMBLE.list.length;
      }
      res.raid.fight = fight; res.raid.done = done; res.raid.out = out;
      res.raid.tt = (RUMBLE.won.tt || 0) - (w1.tt || 0); res.raid.rv = (RUMBLE.won.rival || 0) - (w1.rival || 0); res.raid.smashed = RUMBLE.smashed;
    }
    // ---- the player helps Trẻ Trâu keep the lot: money, and the gang is friendly from then on ----
    clearGangs(); clearCars(); G.ttFriend = false; setStars(0);
    P.x = BIKE_LOT.cx + 450; P.y = AVE_Y - 250; cam.x = P.x; cam.y = P.y; BLOT.goT = 9999; BLOT.hangT = 0; RUMBLE.raidT = 9999;
    step(60 * 4);
    const rc3 = lotRaid(GANG_DEFS[0]), m0 = G.money;
    res.help = { called: !!rc3, fight: false, done: false, kills: 0 };
    if (rc3) {
      for (let t = 0; t < 60 * 150 && !res.help.done; t++) {
        step(1); cam.x = P.x; cam.y = P.y;
        if (RUMBLE.raid && RUMBLE.raid.fight) res.help.fight = true;
        // the player shoots raiders that are out of their cars (one a second)
        if (res.help.fight && t % 60 === 0) { const e = rc3.members.find(q => !q.inCar && q.state !== 'down' && !q.gone); if (e) gangHurt(e, 9999, 0, 0, 'player'); }
        res.help.done = res.help.fight && !RUMBLE.list.length;
      }
      setStars(0);
      res.help.kills = rc3.helpKills || 0; res.help.money = G.money - m0; res.help.friend = G.ttFriend;
      // friends now: a pack near the player does not come to harass
      clearCars(); P.x = START.x; P.y = START.y; cam.x = P.x; cam.y = P.y;
      let hp = null; for (let k = 0; k < 6 && !hp; k++) hp = spawnPack(P.x, P.y, 150, 400 + k * 100, true, 3);
      let harass = false;
      if (hp) { hp.harassCD = 0; for (let t = 0; t < 60 * 5; t++) { step(1); if (hp.mode === 'harass') harass = true; } }
      res.help.pack = !!hp; res.help.noHarass = !harass; res.help.friendly = !!hp && friendlyCrew(hp.crew);
      // turning on them ends the friendship
      if (hp) { gangProvoke(hp.crew); res.help.ended = !G.ttFriend; }
    }
    G.ttFriend = false;
    clearGangs(); clearCars();
    // ---- Gia Lâm, the gang's turf: packs start on its roads when the camera is out there ----
    clearGangs(); clearCars();
    res.turf = { name: BIKER_DEF.name, say: (SAY.gangYou_tt || []).some(t => t.includes('Trẻ Trâu')), want: 0, land: 0, tries: 0 };
    cam.x = -2367; cam.y = 400; res.turf.want = bikerWant() - BIKERS.max;
    for (let k = 0; k < 12; k++) { const s = bikerSpot(cam.x, cam.y, 700, 1400, false); if (s) { res.turf.tries++; if (s.x < -SHORE) res.turf.land++; } }
    // ---- the bike lot: bikes in the slots, the gang under the shed; they walk to the bikes and ride out ----
    P.x = BIKE_LOT.cx + 450; P.y = AVE_Y - 250; cam.x = P.x; cam.y = P.y; BLOT.goT = 9999; BLOT.hangT = 0;
    step(60 * 4);
    res.lot = { bikes: BLOT.bikes.length, inLot: BLOT.bikes.filter(v => inBikeLot(v.x, v.y, 0)).length, crew: BLOT.crew ? BLOT.crew.members.length : 0 };
    res.lot.shed = BLOT.crew ? BLOT.crew.members.filter(e => inBikeLot(e.x, e.y, 5)).length : 0;
    const outs0 = BLOT.outs; BLOT.goT = 0;
    for (let t = 0; t < 60 * 30 && BLOT.outs === outs0; t++) step(1);
    const lp = BIKERS.packs.find(q => q.lot);
    res.lot.out = BLOT.outs - outs0; res.lot.n = lp ? lp.bikes.length : 0; res.lot.riders = lp ? bikerRiders(lp).length : 0;
    if (lp) {
      lp.harassCD = 9999; P.x = 4000; P.y = 4000;
      const onAve = () => Math.abs(lp.bikes[0].y - AVE_Y) < RW + 20 || dist(lp.bikes[0].x, lp.bikes[0].y, BIKE_LOT.cx, BIKE_LOT.cy) > 300;
      for (let t = 0; t < 60 * 16 && !(t > 60 * 8 && onAve() && !lp.bikes.some(v => inBikeLot(v.x, v.y, 0))); t++) { step(1); cam.x = lp.bikes[0].x; cam.y = lp.bikes[0].y; }
      res.lot.left = lp.bikes.filter(v => !inBikeLot(v.x, v.y, 0)).length; res.lot.ave = Math.abs(lp.bikes[0].y - AVE_Y) < RW + 20 || dist(lp.bikes[0].x, lp.bikes[0].y, BIKE_LOT.cx, BIKE_LOT.cy) > 300;
      // home again: each bike into a free slot, the riders off to the shed
      const ins0 = BLOT.ins; lp.mode = 'cruise'; lotParkStart(lp); res.lot.park = lp.mode === 'park';
      for (let t = 0; t < 60 * 90 && !lp.done; t++) { step(1); const L = lp.bikes.find(v => v.riders.length); if (L) { cam.x = L.x; cam.y = L.y; } }
      res.lot.done = !!lp.done; res.lot.ins = BLOT.ins - ins0; res.lot.parked = BLOT.bikes.filter(v => inBikeLot(v.x, v.y, 0)).length;
      res.lot.home = BLOT.crew ? BLOT.crew.members.filter(e => !e.gone && !e.inCar).length : 0;
    }
    // the player takes a parked bike under their noses: the gang comes for them
    const pb = BLOT.bikes.find(v => !v.riders.length);
    if (pb && BLOT.crew) { P.x = pb.x + 20; P.y = pb.y; cam.x = P.x; cam.y = P.y; BLOT.goT = 9999; enterCar(pb); step(30); res.lot.stole = BLOT.crew.irkT > 0 && BLOT.crew.hate <= 0; exitCar(true); step(5); }
    clearGangs(); clearCars();
    // ---- drawing: bikes, riders with weapons, a bottle in the air ----
    if (q) { const v = q.bikes[1] || q.bikes[0]; cam.x = v.x; cam.y = v.y; P.x = v.x + 60; P.y = v.y + 60; if (v.riders[0]) v.riders[0].swingT = 0.2; throwBottle(P.x, P.y, 1, WEAP.bottle, 'player', 100); }
    updateCamera(1 / 60); render(); render();
    res.glErr = gl.getError();
    return res;
  });
  console.log(JSON.stringify(r));
  c.check('thứ tự vũ khí cũ giữ nguyên: dao phóng lợn (tầm xa nhất), vỏ chai bia (ném)', r.weap.order.join() === 'pigknife,bottle' && r.weap.pk && r.weap.bt && r.weap.picked === 6, r.weap);
  c.check('chai bia bay theo đường cong, vỡ khi trúng người, người bị thương', r.weap.flying === 1 && r.weap.smashed === 1 && r.weap.on === 'ally' && r.weap.hurt > 10 && r.weap.arc >= 14, r.weap);
  c.check('người chơi ném chai bằng nút bắn (trừ 1 chai)', r.weap.thrown === 1 && r.weap.left === 2, r.weap);
  c.check('tốp 3–5 xe máy độ, người lái mặc đồ lòe loẹt, cầm phóng lợn / chai bia', r.pack.ok && r.pack.n >= 3 && r.pack.n <= 5 && r.pack.moto && r.pack.mounted && r.pack.flashy && r.pack.weap, r.pack);
  c.check('cả tốp chạy xa theo đội hình, không đâm mạnh', r.ride.travel > 2000 && r.ride.spread < 700 && r.ride.hard <= 2 && r.ride.crash <= 8 && r.ride.wall <= 24 && r.ride.alive, r.ride);
  c.check('pô nổ liên tục khi chạy', r.ride.pops > 60, r.ride.pops);
  c.check('gây hấn: lượn quanh người chơi, la ó, ném chai vỡ gần chân (không trúng)', r.harass.saw && r.harass.near > 0.25 && r.harass.bottles >= 1 && r.harass.hurt < 30 && !r.harass.hate && r.harass.said, r.harass);
  c.check('gặp xe công an: trêu rồi phóng chạy, xe công an hú còi đuổi theo', r.cop.taunt && r.cop.flee && r.cop.taunts >= 1 && r.cop.flees >= 1 && r.cop.chase >= 1, r.cop);
  c.check('bị đánh: cả tốp xuống xe lao vào đánh người chơi', r.fight.off >= 2 && r.fight.fight >= 2, r.fight);
  c.check('người lái bị bắn rơi khỏi xe', r.shot && r.shot.down && r.shot.off && r.shot.hate, r.shot);
  c.check('tên băng là Trẻ Trâu (cả lời thoại)', r.turf.name === 'Trẻ Trâu' && r.turf.say, r.turf);
  c.check('Gia Lâm là địa bàn chính: thêm 1 tốp, tốp sinh trên đường Gia Lâm', r.turf.want === 1 && r.turf.tries >= 6 && r.turf.land === r.turf.tries, r.turf);
  c.check('bãi xe: xe máy đỗ trong ô, băng đứng dưới mái che', r.lot.bikes >= 8 && r.lot.inLot === r.lot.bikes && r.lot.crew >= 4 && r.lot.shed >= 3, r.lot);
  c.check('băng đi bộ ra lấy xe, lên xe, cả tốp chạy ra đại lộ', r.lot.out === 1 && r.lot.n >= 2 && r.lot.riders >= 3 && r.lot.left === r.lot.n && r.lot.ave, r.lot);
  c.check('tốp về bãi: dựng xe vào ô, xuống xe đứng ở bãi', r.lot.park && r.lot.done && r.lot.ins === 1 && r.lot.parked >= r.lot.bikes - 1 && r.lot.home >= 3, r.lot);
  c.check('lấy xe trong bãi trước mặt băng thì bị chửi, không bị đánh', r.lot.stole, r.lot);
  c.check('Trẻ Trâu gặp băng khác: la ó ném chai, xuống xe đánh nhau', r.rum.ok && r.rum.started === 1 && r.rum.jeer && r.rum.off >= 2 && r.rum.end && r.rum.noWar, r.rum);
  c.check('trận trên đường có bên thắng, bên thua bỏ chạy', r.rum.tt + r.rum.rv === 1 && (r.rum.rv ? r.rum.after === 'flee' : r.rum.after > 150), r.rum);
  c.check('băng khác lái xe từ đại lộ tới đánh bãi xe (ngoài tầm nhìn)', r.raid.called && r.raid.men >= 4 && r.raid.cars >= 1 && r.raid.carsFar, r.raid);
  c.check('xuống xe ở bãi, đánh nhau với băng ở bãi tới khi có bên thắng', r.raid.fight && r.raid.done && r.raid.out >= 2 && r.raid.tt + r.raid.rv === 1 && (r.raid.tt || r.raid.smashed >= 1), r.raid);
  c.check('giúp Trẻ Trâu giữ bãi: được thưởng tiền, băng thành bạn', r.help.called && r.help.done && r.help.kills >= 1 && r.help.money > 0 && r.help.friend, r.help);
  c.check('là bạn: tốp Trẻ Trâu không trêu anh nữa; đánh họ thì hết bạn', r.help.pack && r.help.friendly && r.help.noHarass && r.help.ended, r.help);
  c.check('vẽ không lỗi WebGL', r.glErr === 0, r.glErr);
  c.done(g.errors);
  await g.browser.close();
})();
