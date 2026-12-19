// Tầng đường (1i-elev.js): the bay bridge climbs and falls, cars and people stand on it, rails hold them,
// a thing under a raised road stays on the ground and is pushed out from under a ramp
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame();
  const c = checker('elev');
  const r = await page.evaluate(() => {
    const out = {};
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    out.paths = ELEV.length; out.top = Math.round(bayH(BAY.mid)); out.foot = Math.round(bayH(BAY.x0 - 50));
    // drive across from the west shore
    const y = RING_BR.y;
    for (const v of vehicles.slice()) if (Math.abs(v.y - y) < 400) vehicles.splice(vehicles.indexOf(v), 1);
    P.x = -4000; P.y = y + 15;
    const v = makeVehicle('sedan', -4000, y + 15, 0, { role: 'player' }); enterCar(v);
    IN.keys.clear(); IN.codes.clear(); IN.keys.add('w');
    let maxZ = 0, onDeck = 0, minDeck = 1e9;
    for (let i = 0; i < 60 * 40 && v.x < 150; i++) {
      step(1);
      maxZ = Math.max(maxZ, v.ez || 0);
      if (v.x > BAY.x0 + 900 && v.x < BAY.x1 - 1100) { onDeck++; minDeck = Math.min(minDeck, v.ez || 0); }
      if (i % 30 === 0) { const want = Math.atan2(y + 15 - v.y, 200); v.a += (want - v.a) * 0.2; }
    }
    out.maxZ = Math.round(maxZ); out.onDeck = onDeck; out.minDeck = Math.round(minDeck); out.endX = Math.round(v.x); out.endZ = Math.round(v.ez || 0);
    out.camY = Math.round(CAM.tgt[1]);
    out.aiUp = vehicles.filter(o => o !== v && o.driver === 'ai' && (o.ez || 0) > 20).length;
    out.aiSea = vehicles.filter(o => o !== v && onBay(o.x, o.y) && islandD(o.x, o.y) > 30 && (o.ez || 0) < 20).length;
    IN.keys.clear();
    // rails: a car on the deck pushed sideways stays on the deck
    v.x = BAY.mid; v.y = y; v.vx = 0; v.vy = 600; v.a = Math.PI / 2; v.ez = bayH(v.x); v._ef = ELEV_F; v._ex = v.x; v._ey = v.y;
    step(60);
    out.railY = Math.round(v.y - y); out.railZ = Math.round(v.ez);
    // a man on foot out of the car is on the deck too
    exitCar(true); step(20);
    out.footZ = Math.round(P.ez || 0); out.pDeck = Math.round(bayH(P.x));
    // under the ramp on the shore: a walker at ground level is pushed out to the side
    const x = BAY.x0 + 500, h = bayH(x);
    P.car = null; P.x = x; P.y = y; P.ez = 0; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; P.vx = 0; P.vy = 0;
    step(10);
    out.rampH = Math.round(h); out.pushed = Math.round(Math.abs(P.y - y)); out.groundZ = Math.round(P.ez || 0);
    out.draw = (() => { try { render(); return 'ok'; } catch (e) { return String(e); } })();
    return out;
  });
  c.check('có đường trên cao', r.paths >= 1, r);
  c.check('cầu cao ở giữa, chân dốc ở mặt đất', r.top > 70 && r.foot === 0);
  c.check('xe leo lên cầu', r.maxZ > 70);
  c.check('xe ở trên mặt cầu suốt đoạn giữa', r.onDeck > 100 && r.minDeck > 50);
  c.check('xe xuống hết dốc ở bờ bên kia', r.endX >= 100 && r.endZ < 3);
  c.check('xe NPC cũng chạy trên cầu, không xe nào ở mặt biển', r.aiUp > 0 && r.aiSea === 0);
  c.check('lan can giữ xe trên cầu', r.railY < 60 && r.railZ > 60);
  c.check('xuống xe vẫn đứng trên cầu', Math.abs(r.footZ - r.pDeck) < 3 && r.footZ > 50);
  c.check('người dưới chân dốc bị đẩy ra, vẫn ở mặt đất', r.pushed > 40 && r.groundZ === 0);
  c.check('vẽ được', r.draw === 'ok');
  c.done(errors);
  await browser.close();
})();
