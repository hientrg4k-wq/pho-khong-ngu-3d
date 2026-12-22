// Headlights: the player's two lamps and the nearest NPC cars light the road and the walls at night
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('lamps');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const draw = () => { try { render(); } catch (e) { return String(e); } return ''; };
    const res = {};
    const e = edges.find(e => { const a = nodes[e.a], b = nodes[e.b]; return !a.land && !b.land && !a.east && !b.east && Math.abs(a.y - b.y) < 1 && Math.abs(a.x - b.x) > 400; });
    const a = nodes[e.a], b = nodes[e.b], ang = Math.atan2(b.y - a.y, b.x - a.x);
    const v = makeVehicle('sedan', a.x + Math.cos(ang) * 60, a.y + Math.sin(ang) * 60, ang, {});
    for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== v && dist(vehicles[k].x, vehicles[k].y, v.x, v.y) < 600) removeVehicle(k);
    enterCar(v); CAM.yaw = v.a;
    // an NPC car coming the other way, in view
    const o = makeVehicle('sedan', v.x + Math.cos(ang) * 200, v.y + Math.sin(ang) * 200 + 20, ang + Math.PI, { driver: 'ai' });
    o.driver = 'ai';
    const at = h => { G.clockLock = h * 60; G.clock = h * 60; step(20); res['d' + h] = draw(); return R3.spots.map(s => ({ x: Math.round(s.x), z: Math.round(s.z), k: +s.c[0].toFixed(2) })); };
    res.day = at(13); res.night = at(22); res.npc = LAMPS.npc; res.player = LAMPS.player;
    res.decal = v._spotF === R3.frame && o._spotF === R3.frame;
    // the two lamps sit either side of the bonnet
    res.split = res.night.length >= 2 && Math.hypot(res.night[0].x - res.night[1].x, res.night[0].z - res.night[1].z) > 6;
    // smashed front: dark
    v.dmgZ = [0.9, 0, 0, 0]; step(2); draw(); res.smashed = LAMPS.player; v.dmgZ = [0, 0, 0, 0];
    // fog: the beams show as shafts
    G.fog = 0.8; const n0 = QB.beam.count; draw(); res.shafts = QB.beam.count; G.fog = 0;
    // the kinds of light: short / far / wide / none; the keys
    const spot = m => { LAMPK.mode = m; draw(); const s = R3.spots.find(q => dist(q.x, q.z, v.x, v.y) < 60); return s ? [Math.round(s.r), +s.cos.toFixed(2)] : null; };
    res.kinds = { low: spot('low'), high: spot('high'), fog: spot('fog'), off: spot('off') }; LAMPK.mode = 'auto';
    const key = (k, t) => window.dispatchEvent(new KeyboardEvent(t || 'keydown', { key: k }));
    G.state = 'play'; key('e'); key('e', 'keyup'); res.key = LAMPK.mode; LAMPK.mode = 'auto';
    key('z'); key('z', 'keyup'); res.sig = v.sig; v.a += 1.3; step(1); res.sigOff = v.sig; v.a -= 1.3;
    v.lampC = '#8fe6ff'; draw(); const sc = R3.spots.find(q => dist(q.x, q.z, v.x, v.y) < 60); res.tint = sc && sc.c[0] < sc.c[2]; v.lampC = null;
    // flashing: a car ahead in the lane pulls over, one that is not flashed at does not
    const yieldRun = flash => {
      for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== v) removeVehicle(k);
      const keep = spawnTraffic; spawnTraffic = () => {}; G.clockLock = 13 * 60;
      const L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, ln = laneOff(a.id, b.id, LANE), px = -uy * ln, py = ux * ln;
      const n = makeVehicle('sedan', a.x + ux * 110 + px, a.y + uy * 110 + py, ang, { driver: 'ai', role: 'traffic' }); n.id = n.id - n.id % 10 + 1; aiInitRoute(n, a.id, b.id, 'traffic'); n.keep = true;
      v.x = a.x + ux * 20 + px; v.y = a.y + uy * 20 + py; v.a = ang; v.vx = ux * 100; v.vy = uy * 100; v._fl = 0; v.flashT = 0; LAMPK.yields = 0;
      if (flash) key('q'); let hi = 0, lo = 0, far = 0;
      for (let t = 0; t < 110; t++) { v.vx = ux * 100; v.vy = uy * 100; v.a = ang; step(1); const m = lampMode(v, 0); if (m.flash) hi++; else lo++; far = Math.max(far, (n.x - a.x) * -uy + (n.y - a.y) * ux); }
      key('q', 'keyup'); spawnTraffic = keep; return { far: Math.round(far), hi, lo, yields: LAMPK.yields };
    };
    res.fl = yieldRun(true); res.no = yieldRun(false); res.err = draw();
    return res;
  });
  c.check('đèn nhiều kiểu: cốt, pha chiếu xa, sương mù rộng và gần, tắt', r.kinds.low && Math.abs(r.kinds.high[0]) > r.kinds.low[0] * 1.5 && r.kinds.fog[1] < r.kinds.low[1] && !r.kinds.off, r.kinds);
  c.check('phím E đổi kiểu đèn, Z bật xi nhan và tự tắt sau khi rẽ, màu đèn đổi được', r.key === 'low' && r.sig === -1 && r.sigOff === 0 && r.tint, r);
  c.check('nháy pha: đèn nhấp nháy, xe phía trước tấp vào nhường', r.fl.hi > 20 && r.fl.lo > 20 && r.fl.yields >= 1 && r.fl.far > r.no.far + 7, [r.fl, r.no]);
  c.check('không nháy thì xe trước không né', r.no.yields === 0 && r.no.hi === 0 && !r.err, r.no);
  c.check('ban ngày không bật đèn rọi', r.day.length === 0, r.day);
  c.check('ban đêm xe mình có 2 đèn pha chiếu sáng đường và tường', r.player === 1 && r.split, r.night);
  c.check('xe NPC gần cũng chiếu sáng', r.npc >= 1, r);
  c.check('vệt đèn trên đường mờ bớt khi đã có đèn rọi thật', r.decal, r);
  c.check('đầu xe nát thì tắt đèn', r.smashed === 0, r.smashed);
  c.check('sương mù thấy chùm sáng', r.shafts > 0, r.shafts);
  c.check('vẽ không lỗi', !r.d13 && !r.d22, r);
  c.done(g.errors);
  await g.browser.close();
})();
