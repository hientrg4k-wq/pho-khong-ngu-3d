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
    return res;
  });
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
