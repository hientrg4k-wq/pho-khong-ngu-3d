// Fire, smoke and explosions: fireball, smoke column on the wind, embers, a wreck that burns then smoulders, its light
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('fire');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const draw = () => { try { render(); } catch (e) { return String(e); } return ''; };
    const res = {};
    const count = k => parts.filter(p => p.k === k).length;
    // a car near the camera, set on fire, then left to blow up
    const n = nodes.find(q => !q.land && !q.east && dist(q.x, q.y, P.x, P.y) > 200 && dist(q.x, q.y, P.x, P.y) < 400) || nodes[5];
    const v = makeVehicle('sedan', n.x, n.y, 0, {});
    res.made = !!v;
    damageVehicle(v, v.hp + 1, null);
    step(30);
    res.burnFire = count('fire'); res.burnPlume = count('plume');
    step(60 * 3.6);
    res.wreck = v.wreck; res.burnT = +(v.burnT || 0).toFixed(1);
    // right after the blast
    parts.length = 0; blastAt(n.x + 40, n.y, null);
    res.fball = count('fball'); res.flash = count('flash'); res.ember = count('ember'); res.plume0 = count('plume'); res.burnDebris = parts.filter(p => p.k === 'debris' && p.burn).length;
    res.draw1 = draw();
    // the fireball turns into smoke as it cools
    step(45); res.plumeLater = count('plume');
    // the wreck keeps burning: flames and a flickering light that lights the walls
    step(60 * 2); gatherLights();
    res.wreckFire = parts.filter(p => p.k === 'fire' && dist(p.x, p.y, v.x, v.y) < 40).length;
    res.light = R3.lights.some(L => Math.abs(L.x - v.x) < 1 && Math.abs(L.z - v.y) < 1);
    res.draw2 = draw();
    // smoke leans with the wind
    G.wind = 1; G.gust = 1; parts.length = 0;
    plume(v.x, v.y, 10, true, true); const p0 = parts[parts.length - 1], x0 = p0.x;
    step(60); res.drift = +(p0.x - x0).toFixed(0);
    G.wind = 0; G.gust = 0;
    // after BURN_T seconds it only smoulders: no more flames, no light
    v.burnT = 0.5; step(60 * 2); parts.length = 0; step(60); gatherLights();
    res.burnEnd = v.burnT <= 0; res.fireAfter = parts.filter(p => p.k === 'fire' && dist(p.x, p.y, v.x, v.y) < 40).length;
    res.lightAfter = R3.lights.some(L => Math.abs(L.x - v.x) < 1 && Math.abs(L.z - v.y) < 1);
    // many blasts at once stay under the particle cap
    for (let i = 0; i < 12; i++) blastAt(n.x + i * 10, n.y, null);
    res.cap = parts.length <= PART_MAX + 200;
    res.booms = FIRE.booms; res.burns = FIRE.burns;
    return res;
  });
  c.check('xe cháy trước khi nổ: lửa và khói bốc lên', r.made && r.burnFire >= 5 && r.burnPlume >= 1, r);
  c.check('nổ xong xác xe cháy tiếp khoảng 20 giây', r.wreck && r.burnT > 12, r);
  c.check('vụ nổ: chớp sáng, quả cầu lửa, tàn lửa, cột khói, mảnh vỡ cháy', r.flash >= 1 && r.fball >= 8 && r.ember >= 8 && r.plume0 >= 5 && r.burnDebris >= 1, r);
  c.check('quả cầu lửa nguội thành khói đen', r.plumeLater > r.plume0, r);
  c.check('xác xe đang cháy: có lửa và ánh lửa chiếu sáng', r.wreckFire >= 3 && r.light, r);
  c.check('khói bay theo gió', r.drift > 40, r);
  c.check('hết thời gian thì tắt lửa, chỉ còn âm ỉ', r.burnEnd && r.fireAfter === 0 && !r.lightAfter, r);
  c.check('nhiều vụ nổ cùng lúc không vượt giới hạn hạt', r.cap, r);
  c.check('vẽ không lỗi', !r.draw1 && !r.draw2, r);
  c.done(g.errors);
  await g.browser.close();
})();
