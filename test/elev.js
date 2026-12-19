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
    // overpass in the city: the cross street goes over the avenue, the avenue goes under
    out.fly = FLY.length;
    const F = FLY[0];
    out.link = F.n.nb.includes(F.s.id) && F.s.nb.includes(F.n.id) && !F.j.nb.includes(F.n.id);
    out.sig = signals.filter(s => s.node === F.j).length;
    for (const o of vehicles.slice()) if (o !== v && Math.hypot(o.x - F.x, o.y - AVE_Y) < 700) vehicles.splice(vehicles.indexOf(o), 1);
    const u = makeVehicle('sedan', F.x + 10, F.y0 + 10, Math.PI / 2, { role: 'player' }); enterCar(u);
    u.ez = 0; u._ef = ELEV_F; u._ex = u.x; u._ey = u.y;
    IN.keys.add('w');
    let flyZ = 0, midZ = -1;
    for (let i = 0; i < 60 * 15 && u.y < F.y1 - 30; i++) {
      step(1); flyZ = Math.max(flyZ, u.ez || 0);
      if (Math.abs(u.y - AVE_Y) < 30) midZ = u.ez || 0;
      if (i % 20 === 0) { u.a += (Math.PI / 2 - u.a) * 0.5; u.x += (F.x + 10 - u.x) * 0.3; }
    }
    out.flyZ = Math.round(flyZ); out.midZ = Math.round(midZ); out.flyEnd = Math.round(u.ez || 0); out.flyY = Math.round(u.y - F.y1);
    IN.keys.clear();
    const w2 = makeVehicle('sedan', F.x - 300, AVE_Y + 12, 0, { role: 'player' }); enterCar(w2);
    w2.ez = 0; w2._ef = ELEV_F; w2._ex = w2.x; w2._ey = w2.y;
    IN.keys.add('w'); let underZ = 0;
    for (let i = 0; i < 60 * 8 && w2.x < F.x + 250; i++) { step(1); underZ = Math.max(underZ, w2.ez || 0); if (i % 20 === 0) w2.a *= 0.5; }
    out.underZ = Math.round(underZ); out.underX = Math.round(w2.x - F.x);
    IN.keys.clear();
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
  c.check('có 2 cầu vượt trong thành phố', r.fly === 2);
  c.check('đường ngang nối thẳng qua cầu, không còn đèn ở ngã tư dưới', r.link && r.sig === 0);
  c.check('xe chạy lên cầu vượt rồi xuống', r.flyZ >= 34 && r.midZ >= 34 && r.flyEnd < 3 && r.flyY > -60);
  c.check('xe đại lộ chui dưới cầu, vẫn ở mặt đất', r.underZ === 0 && r.underX > 150);
  c.check('vẽ được', r.draw === 'ok');
  c.done(errors);
  await browser.close();
})();
