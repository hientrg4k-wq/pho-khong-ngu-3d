// NPC drivers and riders shot at in their car or on their bike react at random (6za-carshot.js):
// flee, swerve, duck down, hands up, jump out and run, get out angry, (bikes) thrown off.
// Run: npm run build && node test/carshot.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('carshot');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0;
    const e = edges.filter(q => !q.land && !q.bridge && !nodes[q.a].lit).sort((a, b) => dist(nodes[b.a].x, nodes[b.a].y, nodes[b.b].x, nodes[b.b].y) - dist(nodes[a.a].x, nodes[a.a].y, nodes[a.b].x, nodes[a.b].y))[0];
    const A = nodes[e.a], B = nodes[e.b], dx = Math.sign(B.x - A.x), dy = Math.sign(B.y - A.y), ang = Math.atan2(dy, dx);
    const run = (kind, type, again) => {
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      peds.length = 0;
      P.x = A.x - dy * 160; P.y = A.y + dx * 160; cam.x = P.x; cam.y = P.y;
      const v = makeVehicle(type, A.x + dx * 80 - dy * LANE, A.y + dy * 80 + dx * LANE, ang, { driver: 'ai', role: 'traffic' });
      aiInitRoute(v, e.a, e.b, 'traffic');
      const sp = v.ai.cruise; v.vx = dx * sp; v.vy = dy * sp; v.vf = sp; v.speed = sp;
      CARSHOT.force = kind;
      const n0 = CARSHOT.n;
      applyHit({ kind: 'veh', ent: v, x: v.x, y: v.y }, 20, dy, -dx, 'player');
      const res = { reacted: CARSHOT.n > n0, k: v.shot && v.shot.k, act: v.shot && v.shot.act, say: !!(v.shot && v.shot.say), minSpeed: 1e9, maxSpeed: 0, steers: 0, out: false, ped: null, fallen: !!v.fallen, mode: null };
      let ls = 0;
      for (let i = 0; i < 60 * 5; i++) {
        if (again && i === 60) applyHit({ kind: 'veh', ent: v, x: v.x, y: v.y }, 20, dy, -dx, 'player');
        update(1 / 60, 1 / 60);
        if (i < 80) { if (Math.sign(v.steer) !== Math.sign(ls) && Math.abs(v.steer) > 0.3) res.steers++; if (Math.abs(v.steer) > 0.3) ls = v.steer; }
        if (i > 20) { res.minSpeed = Math.min(res.minSpeed, v.speed); res.maxSpeed = Math.max(res.maxSpeed, v.speed); }
        if (i === 50 && v.shot) res.act50 = v.shot.act;
        if (v.driver !== 'ai' && !res.out) { res.out = true; res.ped = peds.length ? { state: peds[peds.length - 1].state, emo: peds[peds.length - 1].emo, act: peds[peds.length - 1].act, down: peds[peds.length - 1].downT > 0 } : null; }
      }
      res.mode = v.ai && v.ai.mode; res.fallenNow = !!v.fallen; res.cruise = Math.round(sp);
      res.minSpeed = Math.round(res.minSpeed); res.maxSpeed = Math.round(res.maxSpeed);
      try { render(); res.drawn = true; } catch (err) { res.drawn = String(err); }
      return res;
    };
    const out = {};
    for (const k of ['flee', 'swerve', 'cower', 'hands', 'out', 'angry']) out[k] = run(k, 'sedan');
    out.again = run('hands', 'sedan', true);
    out.mflee = run('flee', 'moto');
    out.mhands = run('hands', 'moto');
    out.fall = run('fall', 'moto');
    CARSHOT.force = null;
    // held at gunpoint (no shot): the player on foot aims at the car
    const ca0 = computeAim;
    const aimRun = (kind, type, aimFor, after) => {
      for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
      peds.length = 0;
      P.x = A.x + dx * 260 - dy * 120; P.y = A.y + dy * 260 + dx * 120; cam.x = P.x; cam.y = P.y; P.car = null; P.weapon = 'pistol'; P.ammo.pistol = 30; P.downT = 0;
      const v = makeVehicle(type, A.x + dx * 40 - dy * LANE, A.y + dy * 40 + dx * LANE, ang, { driver: 'ai', role: 'traffic' });
      aiInitRoute(v, e.a, e.b, 'traffic');
      const sp = v.ai.cruise; v.vx = dx * sp; v.vy = dy * sp; v.vf = sp; v.speed = sp;
      CARAIM.force = kind; const n0 = CARAIM.n;
      const res = { k: null, act: null, minSpeed: 1e9, actEnd: null, out: false, ped: null, mode: null };
      for (let i = 0; i < 60 * (aimFor + after); i++) {
        const aimNow = i < 60 * aimFor;
        IN.mouse.aim = aimNow; computeAim = aimNow ? () => Math.atan2(v.y - P.y, v.x - P.x) : ca0;
        P.fireCD = 1;   // aim only, never fire
        update(1 / 60, 1 / 60);
        if (!res.k && v.shot) { res.k = v.shot.k; res.act = v.shot.act; res.say = !!v.shot.say; }
        if (i > 90 && i < 60 * aimFor) res.minSpeed = Math.min(res.minSpeed, v.speed);
        if (i === 60 * aimFor - 1) res.actEnd = v.shot ? v.shot.act : null;
        if (v.driver !== 'ai' && !res.out) { res.out = true; const q = peds[peds.length - 1]; res.ped = q ? { state: q.state, emo: q.emo } : null; }
      }
      IN.mouse.aim = false; computeAim = ca0; P.fireCD = 0;
      res.reacted = CARAIM.n > n0; res.shotAfter = !!v.shot && v.shot.k; res.mode = v.ai && v.ai.mode; res.minSpeed = Math.round(res.minSpeed);
      return res;
    };
    out.gHands = aimRun('hands', 'sedan', 7, 6);
    out.gOut = aimRun('out', 'sedan', 3, 1);
    out.gFlee = aimRun('flee', 'sedan', 2, 1);
    out.gMoto = aimRun('hands', 'moto', 4, 0);
    CARAIM.force = null;
    out.gNone = aimRun(null, 'sedan', 0, 2);
    // left to chance: every kind turns up
    const seen = {};
    for (let i = 0; i < 400; i++) { seen[carShotPick(false)] = 1; seen[carShotPick(true)] = 1; }
    out.kinds = Object.keys(seen).sort();
    // the player's own car, a gang patrol: no reaction here
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    const pv = makeVehicle('sedan', A.x + dx * 80, A.y + dy * 80, ang, { driver: 'ai', role: 'gangpatrol' }); aiInitRoute(pv, e.a, e.b, 'traffic');
    const n1 = CARSHOT.n; applyHit({ kind: 'veh', ent: pv, x: pv.x, y: pv.y }, 20, 1, 0, 'player');
    out.patrolSkip = CARSHOT.n === n1 && !pv.shot;
    return out;
  });
  c.check('bị bắn: phóng xe bỏ chạy', r.flee.reacted && r.flee.mode === 'flee' && r.flee.say && r.flee.maxSpeed > r.flee.cruise, r.flee);
  c.check('bị bắn: hoảng loạn lạng lách rồi bỏ chạy', r.swerve.steers >= 2 && r.swerve.mode === 'flee', r.swerve);
  c.check('bị bắn: dừng lại, cúi rạp trong ghế', r.cower.minSpeed < 5 && r.cower.act === 'cower' && r.cower.act50 === 'cower' && !r.cower.out, r.cower);
  c.check('bị bắn: dừng lại, giơ tay xin tha', r.hands.minSpeed < 5 && r.hands.act === 'hands' && r.hands.say, r.hands);
  c.check('bị bắn: dừng, nhảy ra khỏi xe chạy trốn', r.out.out && r.out.ped && (r.out.ped.state === 'run' || r.out.ped.emo === 'scared'), r.out);
  c.check('bị bắn: xuống xe giận dữ, giơ nắm đấm', r.angry.out && r.angry.ped && r.angry.ped.emo === 'angry' && r.angry.ped.act === 'fist', r.angry);
  c.check('đang giơ tay mà bị bắn tiếp: bỏ xe chạy', r.again.out, r.again);
  c.check('xe máy: phóng đi / giơ tay', r.mflee.mode === 'flee' && r.mhands.minSpeed < 5 && r.mhands.act === 'hands', { f: r.mflee, h: r.mhands });
  c.check('xe máy: người lái văng xuống, xe đổ', r.fall.out && r.fall.ped && r.fall.ped.down && r.fall.fallenNow, r.fall);
  c.check('ngẫu nhiên ra đủ 7 kiểu', r.kinds.length === 7, r.kinds);
  c.check('vẽ được (người trong xe đổi dáng)', [r.flee, r.cower, r.hands, r.fall, r.mhands].every(q => q.drawn === true), [r.cower.drawn, r.fall.drawn]);
  c.check('xe tuần của băng không dùng phản ứng này', r.patrolSkip);
  c.check('chĩa súng vào xe: dừng lại giơ tay, giữ tay suốt lúc còn bị chĩa', r.gHands.reacted && r.gHands.k === 'hands' && r.gHands.say && r.gHands.minSpeed < 5 && r.gHands.actEnd === 'hands', r.gHands);
  c.check('chĩa súng vào xe: thôi chĩa thì chạy đi hoặc đi tiếp', r.gHands.shotAfter !== 'hands', r.gHands);
  c.check('chĩa súng vào xe: bỏ xe chạy trốn', r.gOut.out && r.gOut.ped && (r.gOut.ped.state === 'run' || r.gOut.ped.emo === 'scared'), r.gOut);
  c.check('chĩa súng vào xe: phóng xe bỏ chạy', r.gFlee.k === 'flee' && r.gFlee.mode === 'flee', r.gFlee);
  c.check('chĩa súng vào xe máy: giơ tay', r.gMoto.k === 'hands' && r.gMoto.minSpeed < 5, r.gMoto);
  c.check('không chĩa súng thì không phản ứng', !r.gNone.reacted, r.gNone);
  c.done(g.errors);
  await g.browser.close();
})();
