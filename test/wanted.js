// Wanted level the way the big open-world games do it: heat and stars, people calling the police,
// the search circle when the police lose sight, escaping out of it, roadblocks at 4 stars
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('wanted');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const clearCops = () => { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k].role === 'police') removeVehicle(k); cops.length = 0; };
    setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; BIKERS.on = false; CHEAT.god = true; G.clockLock = 12 * 60;
    const n = nodes[Math.floor(14 * 14 / 2) - 30]; P.x = n.x + 26; P.y = n.y + 20; P.vx = P.vy = 0; step(10);
    // heat: a cop killed takes it to 2 stars at once, more crimes raise it one star at a time
    clearCops(); crime('killcop'); res.kill1 = G.stars;
    WANTED.cd = {}; crime('killcop'); res.kill2 = G.stars;
    for (let k = 0; k < 4; k++) crime('killcop'); res.kill5 = G.stars;
    res.heat = Math.round(WANTED.heat);
    setStars(0); res.reset = WANTED.heat === 0 && G.stars === 0;
    // a punch the police saw: 1 star and never more than that from punching alone
    clearCops(); step(5);
    const v0 = makeVehicle('police', n.x, n.y, 0, { driver: 'ai', role: 'police' }); makePoliceAI(v0, n.id, n.nb[0], false);
    res.copHere = !!v0 && policeWitness(P.x, P.y, 300);
    for (let k = 0; k < 6; k++) { WANTED.cd = {}; crime('punch'); }
    res.punch = G.stars;
    setStars(0); clearCops();
    // nobody in uniform saw it: someone on the street calls it in a few seconds later
    for (const p of peds.slice(0, 4)) { p.x = P.x + rr(-60, 60); p.y = P.y + rr(-60, 60); p.state = 'walk'; }
    res.peds = peds.filter(p => dist(p.x, p.y, P.x, P.y) < 320).length;
    WANTED.cd = {}; crime('shootped'); res.noStarYet = G.stars === 0 && WANTED.reportT > 0;
    const rep0 = G.reports || 0; step(60 * 11); res.reported = G.stars >= 1 && (G.reports || 0) > rep0;
    // out of sight: the stars blink, a search circle on the maps round the last place seen,
    // police cars drive to points inside it
    setStars(0); clearCops(); setStars(3);
    const lx = WANTED.lx, ly = WANTED.ly;
    for (let k = 0; k < 3; k++) spawnCop(P.x, P.y);
    for (const v of vehicles) if (v.role === 'police') { v.ai.see = false; v.ai.seeT = 99; }
    G.heli = null;
    // hide where nobody sees: the player stays put, every police car looks elsewhere
    const hide = () => { for (const v of vehicles) if (v.role === 'police' && v.ai) { v.ai.see = false; v.ai.seeT = 99; } for (const o of cops) { o.los = false; o.losT = 99; } if (G.heli) { G.heli.sx = P.x + 2000; } };
    for (let k = 0; k < 120; k++) { hide(); step(1); }
    res.search = WANTED.search;
    const sp = vehicles.filter(v => v.role === 'police' && v.ai && v.ai.sp);
    res.searchPts = sp.length;
    res.ptsIn = sp.every(v => dist(v.ai.sp.x, v.ai.sp.y, lx, ly) <= wantedR());
    // hiding inside the circle a while: still wanted
    for (let k = 0; k < 60 * 10; k++) { hide(); step(1); }
    res.stillWanted = G.stars === 3;
    // out of the circle and out of sight for a few seconds: the police give up
    P.x = lx + wantedR() + 300; P.y = ly; step(1);
    let t = 0; while (G.stars > 0 && t < 60 * 20) { P.x = lx + wantedR() + 300; P.y = ly; P.vx = P.vy = 0; hide(); step(1); t++; }
    res.escaped = G.stars === 0; res.escT = +(t / 60).toFixed(1);
    // 4 stars, the player driving fast: police cars across the road ahead
    clearCops(); P.x = n.x + 26; P.y = n.y + 20; step(2);
    const car = makeVehicle('sport', P.x, P.y, 0); enterCar(car);
    setStars(4); WANTED.rbT = 0;
    res.rbTries = 0;
    for (let k = 0; k < 40 && !WANTED.rb.length; k++) {
      const A = nodes[Math.floor(Math.random() * 196)]; if (!A || !A.nb.length) continue;
      const B = nodes[A.nb[Math.floor(Math.random() * A.nb.length)]]; const a = Math.atan2(B.y - A.y, B.x - A.x);
      car.x = A.x; car.y = A.y; car.a = a; car.vx = Math.cos(a) * 200; car.vy = Math.sin(a) * 200; car.vf = car.speed = 200; P.x = car.x; P.y = car.y;
      WANTED.rbT = 0; wantedRoadblocks(1 / 60); res.rbTries++;
    }
    res.roadblock = WANTED.rb.length; res.rbAhead = WANTED.rb.every(v => { const dx = v.x - car.x, dy = v.y - car.y; return (dx * Math.cos(car.a) + dy * Math.sin(car.a)) > 500; });
    res.rbParked = WANTED.rb.every(v => v.ai.parked && v.roadblock);
    const rb = WANTED.rb[0];
    if (rb) { car.x = rb.x - 100; car.y = rb.y; car.vx = car.vy = 0; car.vf = car.speed = 0; P.x = car.x; P.y = car.y; step(2); res.rbJoin = !rb.ai.parked && !rb.roadblock; }
    // officers on foot carry a bigger gun from 3 stars
    res.bigGun = WEAP_COP_HI.dmg > WEAP_COP.dmg;
    // drawing the circle on both maps does not throw
    setStars(2); G.seenT = 5; WANTED.search = true;
    try { drawMini(); res.mini = true; } catch (e) { res.mini = String(e); }
    setStars(0); CHEAT.god = false;
    return res;
  });
  c.check('giết công an lên 2 sao, phạm tội thêm thì lên dần tới 5 sao', r.kill1 === 2 && r.kill2 === 3 && r.kill5 === 5, r);
  c.check('hết truy nã thì mức nhiệt về 0', r.reset);
  c.check('đấm người trước mặt công an chỉ lên 1 sao', r.copHere && r.punch === 1, { copHere: r.copHere, punch: r.punch });
  c.check('không có công an thấy: người đi đường gọi báo, vài giây sau lên sao', r.peds > 0 && r.noStarYet && r.reported, { peds: r.peds, noStarYet: r.noStarYet, reported: r.reported });
  c.check('mất dấu: sao nhấp nháy, vòng tìm kiếm, xe công an lùng trong vòng', r.search && r.searchPts >= 1 && r.ptsIn, { search: r.search, pts: r.searchPts, ptsIn: r.ptsIn });
  c.check('núp trong vòng tìm kiếm một lúc vẫn còn bị truy nã', r.stillWanted);
  c.check('ra khỏi vòng, không ai thấy vài giây thì cắt đuôi', r.escaped && r.escT < 12, { escaped: r.escaped, t: r.escT });
  c.check('4 sao, lái nhanh: công an chặn đường phía trước, tới gần thì đuổi theo', r.roadblock >= 1 && r.rbAhead && r.rbParked && r.rbJoin, { n: r.roadblock, ahead: r.rbAhead, parked: r.rbParked, join: r.rbJoin, tries: r.rbTries });
  c.check('từ 3 sao công an mang súng mạnh hơn', r.bigGun);
  c.check('bản đồ nhỏ vẽ vòng tìm kiếm', r.mini === true, r.mini);
  c.done(g.errors);
  await g.browser.close();
})();
