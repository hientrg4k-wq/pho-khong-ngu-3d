// Gangs keep off the road and keep the peace among themselves (người dùng yêu cầu: các băng hạn chế
// giao tranh trừ Trẻ Trâu; thành viên các băng hạn chế đứng tràn ra đường).
// Run: npm run build && node test/gangroad.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('gangroad');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; HQ.guard = false; GANG.wars = false;
    const step = n => { for (let i = 0; i < n; i++) update(1 / 60, 1 / 60); };
    const res = {};
    res.wars = { gap: GANG_WAR_GAP, first: GANG_WARS.length ? Math.min(...GANG_WARS.map(w => w.t)) : null };
    // a crew dropped in the middle of a road (the island's land roads and the city's): onto the pavement
    const land = edges.filter(e => e.land && !e.bridge && !e.deo);
    const spots = [];
    for (let i = 0; i < 6; i++) { const e = land[(i * 61) % land.length], A = nodes[e.a], B = nodes[e.b]; spots.push({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }); }
    for (let i = 0; i < 4; i++) spots.push({ x: CELL * (3 + i * 2), y: CELL * 4 + 40 });
    let n = 0, on = 0;
    for (const s of spots) {
      clearGangs(); P.x = s.x + 400; P.y = s.y; cam.x = s.x; cam.y = s.y;
      const cr = spawnCrew(s.x, s.y, GANG_DEFS[0], 5); cr.moveT = 1e9;
      step(60 * 26);   // (they walk off the road at a real walking pace)
      for (const e of cr.members) if (e.state !== 'down') { n++; if (gangOnRoad(e.x, e.y)) on++; }
    }
    res.road = { spots: spots.filter(s => gangOnRoad(s.x, s.y)).length, n, on };
    // the patrol spots are off the road
    let sp = 0, spOn = 0;
    for (const s of spots) for (let k = 0; k < 5; k++) { const q = gangSpot(s.x, s.y, 140, 300, false); if (q) { sp++; if (gangOnRoad(q.x, q.y)) spOn++; } }
    res.spot = { sp, spOn };
    // fights between the gangs: turf borders rarely, the car parks of another gang now and then only
    CAP.on = true; capInit();
    const def = GANG_DEFS[0];
    let rival = 0, tries = 0;
    for (const p of CAP.pts) p.own = GANG_DEFS[1].idx;   // every point held by another gang
    for (let k = 0; k < 300; k++) { const w = capPick(); tries++; if (w) rival++; }
    res.cap = { rival, tries, rivalK: CAP_RIVAL };
    return res;
  });
  c.check('băng đảng đứng trên vỉa hè, không tràn ra lòng đường', r.road.n >= 40 && r.road.on <= r.road.n * 0.1, r.road);
  c.check('chỗ băng đi tuần tới nằm ngoài lòng đường', r.spot.sp >= 40 && r.spot.spOn <= r.spot.sp * 0.1, r.spot);
  c.check('giao tranh ở ranh giới địa bàn hiếm (cách nhau 5–10 phút)', r.wars.gap[0] >= 300 && (r.wars.first === null || r.wars.first >= 140), r.wars);
  c.check('hiếm khi đi chiếm bãi của băng khác', r.cap.rival < r.cap.tries * 0.3, r.cap);
  c.done(g.errors);
  await g.browser.close();
})();
