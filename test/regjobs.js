// Mission givers in every part of the map (6zc-regjobs.js): each stands clear of walls, offers its job,
// the stops are reachable, stopping at each one in turn finishes the job and pays; knocks hurt fragile loads.
// Run: npm run build && node test/regjobs.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('regjobs');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.cars = 0; CHEAT.god = true;
    // how far from the nearest road (any edge of the road graph)
    const roadD = (x, y) => { let b = 1e9; for (const e of edges) { const A = nodes[e.a], B = nodes[e.b], vx = B.x - A.x, vy = B.y - A.y, t = clamp(((x - A.x) * vx + (y - A.y) * vy) / (vx * vx + vy * vy || 1), 0, 1); b = Math.min(b, Math.hypot(x - A.x - vx * t, y - A.y - vy * t)); } return Math.round(b); };
    const ids = Object.keys(REGJOB_DEFS), out = { ids: ids.length, areas: [...new Set(ids.map(k => REGJOB_DEFS[k].area))].length, jobs: {} };
    for (const id of ids) {
      const ct = CONTACTS.find(q => q.id === id), J = { clear: !solidAt(ct.x, ct.y), info: !!MINFO[id] };
      J.near = roadD(ct.x, ct.y);
      // walk up: the dialog opens
      P.x = ct.x + 120; P.y = ct.y;
      ct.inside = false; P.x = ct.x + 10; P.y = ct.y; G.state = 'play'; contactsUpdate();
      J.dialog = G.state === 'dialog'; if (J.dialog) { showScreen('dialog', false); G.state = 'play'; }
      const m0 = G.money; startMission(ct); const m = G.mission;
      J.stops = m.stops.length; J.time = Math.round(m.time); J.stopsClear = m.stops.every(s => !solidAt(s.x, s.y));
      J.gps = missionTarget() === m.stops[0];
      J.reach = Math.max(...m.stops.map(s => roadD(s.x, s.y)));
      if (m.D.care) { missionImpact(120); J.care = Math.round(m.care); }
      for (let k = 0; k < m.stops.length && G.mission === m; k++) {
        const s = m.stops[k]; P.x = s.x; P.y = s.y; cam.x = s.x; cam.y = s.y;
        update(1 / 60, 1 / 60); for (let i = 0; i < 20 && G.mission === m && m.k === k; i++) { P.x = s.x; P.y = s.y; regJobUpdate(m, 0.5); }
      }
      J.done = G.mission === null; J.paid = G.money - m0;
      if (G.mission) endMission(false, 'test', 0, true);
      out.jobs[id] = J;
    }
    out.n = REGJOB.n;
    try { render(1 / 60); out.drawn = true; } catch (e) { out.drawn = String(e); }
    return out;
  });
  c.check('có người giao việc ở mọi miền (nam, bắc, đông, Gia Lâm)', r.ids >= 7 && r.areas === 4, { ids: r.ids, areas: r.areas });
  for (const id in r.jobs) {
    const J = r.jobs[id];
    c.check(id + ': đứng chỗ trống gần đường, tới gần thì mở hộp thoại', J.clear && J.info && J.dialog && J.near < 260, J);
    c.check(id + ': các điểm dừng tới được, GPS chỉ điểm đầu, dừng đủ các điểm là xong và được trả tiền', J.stops >= 1 && J.stopsClear && J.reach < 260 && J.gps && J.done && J.paid > 0, J);
    if (J.care !== undefined) c.check(id + ': va mạnh thì hàng/khách bị ảnh hưởng', J.care < 100, J.care);
  }
  c.check('vẽ không lỗi', r.drawn === true, r.drawn);
  c.done(g.errors);
  await g.browser.close();
})();
