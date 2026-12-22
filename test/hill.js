// ĐI TRÊN NÚI (1j-hill.js) và mặt dốc: leo dốc vừa, trượt dốc đứng, xe NPC vẫn coi núi là tường, đi bộ/xuống xe/bắn trên núi,
// đèn và bóng nằm theo mặt cầu, đầu người lái không thủng nóc xe
const { openGame, checker } = require('./lib');
(async () => {
  const g = await openGame({ width: 480, height: 300 }), T = checker('hill');
  const r = await g.page.evaluate(() => {
    const o = {}; G.state = 'play'; CHEAT.god = true; G.clockLock = 660; if (typeof TET !== 'undefined') TET.on = false;
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const find = (s0, s1, len) => { for (let y = WG.oy + 400; y < WG.oy + WG.ny * 40 - 400; y += 70) for (let x = WG.ox + 400; x < WG.ox + WG.nx * 40 - 400; x += 70) {
      if (!(groundZ(x, y) > 8) || DEO.near(x, y) < 150) continue; const s = Math.hypot(_gnd.gx, _gnd.gy), a = Math.atan2(_gnd.gy, _gnd.gx); if (s < s0 || s > s1) continue;
      let ok = true; for (let d = 0; d <= len && ok; d += 20) { const z = groundZ(x + Math.cos(a) * d, y + Math.sin(a) * d), q = Math.hypot(_gnd.gx, _gnd.gy); if (z < 8 || q < s0 * 0.8 || q > s1 * 1.25) ok = false; }
      if (ok) return { x, y, a }; } return null; };
    const put = (q, a, model) => { if (P.car) exitCar(true); for (let i = vehicles.length - 1; i >= 0; i--) if (dist(vehicles[i].x, vehicles[i].y, q.x, q.y) < 900) removeVehicle(i); P.x = q.x; P.y = q.y; const v = makeVehicle('sedan', q.x, q.y, a, { role: 'player', model }); enterCar(v); IN.keys.clear(); step(3); return v; };
    const climb = (q, model) => { const v = put(q, q.a, model); step(20); const z0 = v.ez; let hi = z0; IN.keys.add('w'); for (let k = 0; k < 150; k++) { step(1); v.a = q.a; hi = Math.max(hi, v.ez); if (dist(v.x, v.y, q.x, q.y) > 120) break; } IN.keys.clear(); return hi - z0; };
    const soft = find(0.4, 0.6, 160), steep = find(1, 1.4, 160);
    o.soft = climb(soft); o.pitch = P.car._ep; o.steep = climb(steep); o.fin = [P.car.x, P.car.y, P.car.ez].every(Number.isFinite);
    // parked on the slope with nobody inside, and the player beside it on the ground
    let v = put(soft, soft.a + 1.57); step(10); exitCar(true); const px = v.x, py = v.y; step(60);
    o.out = !P.car && P.ez > 5 && Math.abs(P.ez - groundZ(P.x, P.y)) < 1; o.stay = dist(v.x, v.y, px, py); o.open = HILL.open;
    o.los = hasLOS(P.x, P.y, P.x + 30, P.y); const w = wallDist(P.x, P.y, Math.cos(soft.a), Math.sin(soft.a), 400); o.ray = w;
    render(); o.seen = [v, P].map(e => { CAM.yaw = soft.a; step(5); render(); return inView(e.x, e.y, 30); });
    // an NPC car pointed at the hill from its foot stays below; the player's goes up
    const foot = (() => { for (const s of solids) if (s.hill && s.y1 - s.y0 < 60 && groundZ((s.x0 + s.x1) / 2, s.y0 - 60) === 0 && !elevProbe((s.x0 + s.x1) / 2, s.y0 - 60, 0, 60).near && s.x1 - s.x0 > 200 && groundZ((s.x0 + s.x1) / 2, s.y1 + 60) > 15) return s; })();
    o.foot = !!foot;
    if (foot) { const x = (foot.x0 + foot.x1) / 2; if (P.car) exitCar(true); P.x = x + 500; P.y = foot.y0 - 60; HILL.open = false; const n = makeVehicle('sedan', x, foot.y0 - 50, Math.PI / 2, { role: 'traffic' }); n.vy = 200; for (let k = 0; k < 60; k++) { n.x = x; n.vy = Math.max(n.vy, 100); n.y += n.vy / 60; collideStatic(n); } o.npc = n.y < foot.y1; }
    // on the bridge ramp: the plane of the decals follows the deck, the cone still lies on it
    const e = ELEV.map(p => p.pts ? p : null).filter(Boolean);
    let S = null; for (let y = 8800; y < 9000 && !S; y += 20) for (let x = -3600; x < -2600; x += 40) { const z = elevTop(x, y); if (z > 20 && z < 45) { S = { x, y }; break; } }
    if (S) { v = put(S, 0); v.a = 0; step(40); o.ramp = [v._ep, v._tx, v._ty, v._gx, v._gy, slopeFit(v, 60)]; CAM.mode = 3; step(10); render(); o.fpUp = CAM.tgt[1] - CAM.eye[1]; CAM.mode = 0; }
    QT.x = 9; render(); o.qt = [QT.x, QT.y]; o.gl = gl.getError();
    person(P.look, R3.eye[0] + 20, R3.eye[2], 0, 'ride', 0, false, { ez: 0, y: 0 }); const m = VM.sedan; o.head = m.seatY + (_HB[7] + 2.75) * m.seatS - m.cab[3];   // near the camera: far people have no head frame
    return o;
  });
  T.check('xe con leo được dốc vừa', r.soft > 30, r.soft); T.check('thân xe nghiêng theo dốc', Math.abs(r.pitch) > 0.1, r.pitch);
  T.check('dốc đứng thì xe không leo nổi', r.steep < 12 && r.fin, r.steep);
  T.check('xuống xe trên núi, đứng đúng mặt đất', r.out && r.open, r); T.check('xe đỗ trên dốc không tự trôi', r.stay < 8, r.stay);
  T.check('trên núi nhìn và bắn không vướng tường ẩn', r.los && r.ray > 20, [r.los, r.ray]); T.check('xe và người trên núi được vẽ', r.seen.every(Boolean), r.seen);
  T.check('xe NPC vẫn không lên núi', r.foot && r.npc, [r.foot, r.npc]);
  T.check('đèn và bóng nằm theo mặt cầu', r.ramp && Math.hypot(r.ramp[1] - r.ramp[3], r.ramp[2] - r.ramp[4]) < 0.05 && Math.hypot(r.ramp[1], r.ramp[2]) > 0.03 && r.ramp[5] > 0.5, r.ramp);
  T.check('vẽ xong trả lại mặt phẳng', r.qt[0] === 0 && r.qt[1] === 0 && r.gl === 0, [r.qt, r.gl]); T.check('đầu người lái dưới nóc xe', r.head < 0.2, r.head);
  await g.browser.close(); T.done(g.errors);
})();
