// The disputed ground as one big square (the user asked): a gang in each of three corners, the army
// and the police in the fourth; Trẻ Trâu take no part, they ride round outside jeering and lobbing
// bottles, and only fight back at the one NPC that hit them.
// Run: npm run build && node test/arena.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('arena');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    // (the war is kept going: no gang wins and drives off while Trẻ Trâu are being tested)
    const step = n => { for (let i = 0; i < n; i++) { if (BRAWL.on) BRAWL.winT = 0; update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {}, A = ARENA;
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; setNightZombies(false); TURF.on = false;
    BIKERS.spawnT = 9999; RUMBLE.on = false; G.clockLock = 15 * 60; CHEAT.god = true; clearAllies();
    const put = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y; };
    // ---- the square ----
    const inSq = (x, y, m) => x > A.x0 - m && x < A.x1 + m && y > A.y0 - m && y < A.y1 + m;
    let houses = 0; for (const b of TBLD) if (inSq(b.x, b.y, 20)) houses++;
    // the drives to every corner stay clear
    let blocked = 0;
    for (const L of A.lots.concat([A.troopLot])) {
      const g0 = A.gates[L.gate], pts = [g0.out, g0.inn, ...L.via, L];
      for (let i = 0; i + 1 < pts.length; i++) for (let t = 0; t <= 1; t += 0.05) { const x = pts[i].x + (pts[i + 1].x - pts[i].x) * t, y = pts[i].y + (pts[i + 1].y - pts[i].y) * t; if (solidAt(x, y) || circAt(x, y, 6)) blocked++; }
    }
    res.square = { w: A.x1 - A.x0, h: A.y1 - A.y0, corners: A.corners.length, lots: A.lots.map(L => L.corner), troop: A.troopLot.corner, houses, blocked, cover: A.cover.length, solid: A.cover.every(q => solidAt(q.x, q.y)), ring: bkRing().length };
    // ---- the war: each gang to its own corner ----
    put(A.cx, A.y0 - 300);
    startBrawl();
    // the long drive from the city is tested in brawl.js: here the convoys start on the dirt roads
    for (const v of BRAWL.cars) { if (!arenaHop(v, v.lot.gate)) continue; const rt = lotRoute(v.lot, BRAWL.cars.indexOf(v) % 6); v.ai.via = rt.via; v.ai.waitT = 0; v.callT = 0; v.bestD = Infinity; v.slowT = 0; }
    for (let t = 0; t < 60 * 70 && BRAWL.crews.some(c => !c.arrived); t++) step(1);
    step(60 * 3);
    res.corners = BRAWL.crews.map(c => {
      const q = A.corners[c.lot.corner], on = c.members.filter(e => !e.inCar && !e.gone && e.state !== 'down');
      const cars = BRAWL.cars.filter(v => v.gangCar === c && vehicles.includes(v));
      const near = cars.filter(v => dist(v.x, v.y, c.lot.x, c.lot.y) < 300).length;
      // (a car held up on the way, by people in the lane, lets its crew out there: the middle car decides)
      const mx = cars.map(v => v.x).sort((a, b) => a - b)[cars.length >> 1], my = cars.map(v => v.y).sort((a, b) => a - b)[cars.length >> 1];
      const nearest = A.corners.reduce((b, q) => dist(mx, my, q.x, q.y) < dist(mx, my, b.x, b.y) ? q : b).k;
      return { corner: c.lot.corner, nearest, arrived: c.arrived, on: on.length, cars: cars.length, near, d: cars.map(v => Math.round(v.x) + ',' + Math.round(v.y)) };
    });
    // the big map: each corner tinted for whoever holds it
    G.state = 'play'; openMap(); drawBigMap();
    const hold = brawlCornerHold();
    res.hold = { n: hold.length, own: BRAWL.crews.filter(c => c.lot && hold[c.lot.corner] && hold[c.lot.corner].side && hold[c.lot.corner].side.name === 'băng ' + c.def.name).length, hits: BM.hits.filter(h => /^GÓC /.test(h.name)).length, names: hold.map(h => h.side ? h.side.name : '-') };
    closeMap();
    res.threeCorners = new Set(BRAWL.crews.filter(c => c.lot.corner !== undefined).map(c => c.lot.corner)).size === 3 && !BRAWL.crews.some(c => c.lot.corner === 3);
    // ---- Trẻ Trâu come to jeer: they ride round outside, not in the fight ----
    BIKERS.spawnT = 9999; BRAWL.t = Math.max(BRAWL.t, 20); BKB.t = 0;
    for (let t = 0; t < 60 * 20 && !BKB.packs.length; t++) step(1);
    const p = BKB.packs[0];
    res.taunt = { packs: BKB.packs.length, mode: p && p.mode, crewTaunt: !!(p && p.crew.brawlTaunt) };
    if (p) {
      // the war's gangs do not go for them by themselves
      const gm = BRAWL.crews[0].members.find(e => e.state !== 'down' && !e.inCar && !e.gone);
      const foes = gm ? gangFoes(gm) : [];
      res.taunt.notFoe = !foes.some(t => t.crew && t.crew.brawlTaunt);
      // they ride the loop round the yard, outside it
      const L0 = p.bikes[0], k0 = p.ringK;
      let out = 0, inn = 0, laps = 0, lastK = p.ringK, minD = 1e9; const track = [];
      const th0 = G.bkBrawlThrows || 0, st0 = (G.bkWheelies || 0) + (G.bkWeaves || 0); let whMax = 0;
      for (let t = 0; t < 60 * 50; t++) {
        const L = p.bikes.find(v => v.riders.length && v.ai && !v.ai.pack) || L0;
        cam.x = L.x; cam.y = L.y;   // the camera rides along (the pack stays near)
        step(1);

        if (t % 30 === 0) { if (inArena(L.x, L.y, -10)) inn++; else out++; minD = Math.min(minD, dist(L.x, L.y, A.cx, A.cy)); }
        if (t % 300 === 0) track.push(Math.round(L.x) + ',' + Math.round(L.y) + ':' + p.ringK + ':' + p.bikes.filter(v => v.riders.length).length);
        if (p.ringK !== lastK) { laps++; lastK = p.ringK; }
        for (const v of p.bikes) whMax = Math.max(whMax, v.wh || 0);
      }
      res.taunt.ride = { out, inn, steps: laps, k0, minD: Math.round(minD), track };
      res.taunt.throws = (G.bkBrawlThrows || 0) - th0;
      res.stunts = { n: (G.bkWheelies || 0) + (G.bkWeaves || 0) - st0, wheelies: G.bkWheelies || 0, weaves: G.bkWeaves || 0, whMax: Math.round(whMax * 100) / 100 };
      res.taunt.still = BKB.packs.includes(p) && p.brawlTaunt;
      // ---- hit by a war NPC: the riders of that bike get off and go for that one only ----
      const riding = p.bikes.filter(v => v.riders.length && v.ai);
      const v1 = riding[riding.length - 1], e1 = v1 && v1.riders[0];
      const foe = BRAWL.crews.map(c => c.members.find(e => e.state !== 'down' && !e.inCar && !e.gone)).find(Boolean);
      if (e1 && foe) {
        // bring the NPC to the bike's side of the yard so they can meet
        foe.x = clamp(v1.x, A.x0 + 40, A.x1 - 40); foe.y = clamp(v1.y, A.y0 + 40, A.y1 - 40);
        const pre = { rev: !!e1.bkRev, st: e1.state, hp: Math.round(e1.hp), foeSt: foe.state, war: BRAWL.on, inV: e1.inCar === v1 };
        foe.hp = foe.max;   // (the war must not kill him first)
        HITBY = foe; hurtAlly(e1, 5, 0, 1); HITBY = null;
        const mid1 = { rev: e1.bkRev === foe, revAny: !!e1.bkRev };
        step(10);
        const dbg0 = { pre, mid1, rev: !!e1.bkRev, inPk: BIKERS.packs.includes(p), crew: GANG.crews.includes(p.crew), taunt: p.brawlTaunt, mode: p.mode, v1ai: !!v1.ai, v1r: v1.riders.length, inV: e1.inCar === v1, inCar: !!e1.inCar };
        const off = !e1.inCar, others = p.bikes.filter(v => v !== v1 && v.riders.length).length, rev0 = e1.bkRev === foe, foes0 = gangFoes(e1);
        let fought = false, onlyHim = true;
        for (let t = 0; t < 60 * 12; t++) {
          step(1); cam.x = e1.x; cam.y = e1.y;
          if (e1.tgt === foe) fought = true;
          if (e1.tgt && e1.tgt !== foe) onlyHim = false;
          foe.hp = Math.max(foe.hp, 200); e1.hp = e1.max;   // keep the fight going
        }
        res.revenge = { off, rev: rev0, fought, onlyHim, others, foes: foes0.length === 1 && foes0[0] === foe };
        if (!off) res.revenge.why = dbg0;
        // the war NPC hit back by them: that rider becomes its target too
        foe.x = e1.x + 60; foe.y = e1.y; if (solidAt(foe.x, foe.y)) { foe.x = e1.x; foe.y = e1.y + 60; }
        HITBY = e1; hurtAlly(foe, 5, 0, 1); HITBY = null;
        const ff = []; brawlFoesForGang(foe, ff);
        res.revenge.annoyed = foe.bkAnnoy === e1 && ff.includes(e1);
        // the NPC goes down: back on the bike
        hurtAlly(foe, 99999, 0, 1);
        let back = false;
        // (nobody else hits them meanwhile)
        for (let t = 0; t < 60 * 20 && !back; t++) { if (e1.bkRev && e1.bkRev !== foe) e1.bkRev = null; step(1); cam.x = e1.x; cam.y = e1.y; e1.hp = e1.max; back = !!e1.inCar || e1.gone; }
        res.revenge.back = back; res.revenge.backOnBike = !!e1.inCar;
        if (!back) res.revenge.why = { st: e1.state, rev: !!e1.bkRev, revFoe: e1.bkRev === foe, lb: e1.lotBike ? Math.round(dist(e1.x, e1.y, e1.lotBike.x, e1.lotBike.y)) : -1, inPk: BIKERS.packs.includes(p), taunt: p.brawlTaunt, free: p.bikes.filter(v => vehicles.includes(v) && !v.dead && v.riders.length < 2).map(v => Math.round(dist(v.x, v.y, e1.x, e1.y))), pos: [Math.round(e1.x), Math.round(e1.y)] };
      }
    }
    // ---- the army and the police: into the fourth corner ----
    const drops = [], keepU = unloadTroops; unloadTroops = v => { drops.push({ x: v.x, y: v.y }); keepU(v); };
    callTroops();
    for (const v of BRAWL.convoy) { if (arenaHop(v, ARENA.troopLot.gate)) { v.ai.via = troopRoute(BRAWL.convoy.indexOf(v)).via; v.ai.waitT = 0; v.callT = 0; v.bestD = Infinity; } }
    for (let t = 0; t < 60 * 60 && BRAWL.convoy.some(v => v.troop > 0); t++) { step(1); cam.x = A.cx; cam.y = A.y1 + 300; }
    const tr = brawlTroops(), q4 = A.corners[3];
    const mid = tr.length ? tr.reduce((s, e) => ({ x: s.x + e.x / tr.length, y: s.y + e.y / tr.length }), { x: 0, y: 0 }) : { x: 0, y: 0 };
    unloadTroops = keepU;
    res.troops = { drops: drops.map(q => Math.round(dist(q.x, q.y, ARENA.troopLot.x, ARENA.troopLot.y))), n: tr.length, unloaded: BRAWL.convoy.every(v => !(v.troop > 0)), d: Math.round(dist(mid.x, mid.y, q4.x, q4.y)), nearCorner: tr.filter(e => dist(e.x, e.y, q4.x, q4.y) < 650).length };
    // ---- the war over: Trẻ Trâu ride off like any other pack ----
    endBrawl(false); step(30);
    res.after = { taunting: BIKERS.packs.some(q => q.brawlTaunt), bkb: BKB.packs.length };
    return res;
  });
  console.log(JSON.stringify(r));
  const S = r.square;
  c.check('bãi tranh chấp là một hình vuông to (≥ 1400), không còn nhà nào bên trong', S.w === S.h && S.w >= 1400 && S.houses === 0, S);
  c.check('3 góc cho 3 băng, góc thứ 4 cho quân đội/công an; đường vào các góc không bị chắn', S.corners === 4 && S.lots.slice(0, 3).join() === '0,1,2' && S.troop === 3 && S.blocked === 0 && S.solid && S.ring >= 16, S);
  c.check('mỗi băng tới đúng góc của mình, ba góc khác nhau', r.threeCorners && r.corners.every(q => q.arrived && (q.corner === undefined || q.nearest === q.corner)) && r.corners.filter(q => q.near >= q.cars * 0.6).length >= 2, r.corners);
  c.check('bản đồ lớn tô màu 4 góc theo phe đang giữ (mỗi băng giữ góc của mình)', r.hold.n === 4 && r.hold.hits === 4 && r.hold.own >= 2, r.hold);
  c.check('Trẻ Trâu bốc đầu, lạng lách khi chạy', r.stunts && r.stunts.n >= 1 && (r.stunts.whMax > 0.5 || r.stunts.weaves > 0), r.stunts);
  const T = r.taunt;
  c.check('Trẻ Trâu tới bãi, không phải phe nào (băng không tự đánh họ)', T.packs >= 1 && T.mode === 'btaunt' && T.crewTaunt && T.notFoe, T);
  c.check('Trẻ Trâu phóng xe vòng quanh bên ngoài bãi, ném chai khiêu khích', T.ride && T.ride.out >= T.ride.inn * 4 && T.ride.steps >= 4 && T.throws >= 1 && T.still, T);
  const R = r.revenge || {};
  c.check('bị NPC đánh trúng: xuống xe đánh trả đúng NPC đó, các xe khác vẫn chạy', R.off && R.rev && R.fought && R.onlyHim && R.foes && R.others >= 1, R);
  c.check('NPC bị Trẻ Trâu đánh lại thì quay sang đánh người đó; xong thì Trẻ Trâu lên xe đi tiếp', R.annoyed && R.backOnBike, R);
  c.check('quân đội và công an xuống xe ở góc thứ 4', r.troops.unloaded && r.troops.n >= 6 && r.troops.drops.filter(d => d < 520).length >= r.troops.drops.length * 0.7 && r.troops.nearCorner >= r.troops.n * 0.7, r.troops);
  c.check('hết đại chiến thì Trẻ Trâu thôi lượn quanh bãi', !r.after.taunting && r.after.bkb === 0, r.after);
  await g.browser.close();
  c.done();
})();
