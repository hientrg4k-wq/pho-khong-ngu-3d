// Cars: damage by part (front, rear, sides: dents, cracked glass, lights out, a bumper that
// falls off, less power), the tuning garage (paint, wheels, engine, tyres, nitro, repairs,
// keeping cars), and the night race's records with a ghost of the best run.
// Run: npm run build && node test/cars.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('cars');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const clear = R => { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car && dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    // damage by part: hits on the nose dent the front, then the bumper falls and the engine weakens
    clear(400);
    const v = makeVehicle('sedan', P.x + 80, P.y, 0, {});
    const max0 = v.d.max;
    onVehicleImpact(v, 220, v.x + v.d.L / 2, v.y, null);
    res.front1 = v.dmgZ ? +v.dmgZ[0].toFixed(2) : 0;
    res.otherZones = v.dmgZ ? v.dmgZ.slice(1).every(x => x === 0) : false;
    for (let i = 0; i < 4; i++) onVehicleImpact(v, 240, v.x + v.d.L / 2, v.y + 2, null);
    res.bumper = droppedParts.length;
    res.weaker = v.d.max < max0 && VDEF.sedan.max === max0;
    onVehicleImpact(v, 200, v.x, v.y + v.d.W / 2, null);
    res.side = v.dmgZ[3] > 0;
    render(); res.gl1 = gl.getError();
    // the garage: drive into a paint shop
    const z = paintZones[0];
    P.car = null; P.x = z.x + 200; P.y = z.y; step(1);
    v.x = z.x; v.y = z.y; v.sleep = false; P.x = v.x; P.y = v.y; enterCar(v); z.inside = false;
    G.money = 1000000; G.garage = [];
    paintUpdate();
    res.opened = G.state === 'garage' && !$('garage').hidden;
    $('gFix').click(); res.fixed = !v.dmgZ && v.hp === v.maxHp && v.d.max === max0;
    $('gEng').click(); $('gEng').click(); $('gGrip').click(); $('gNitro').click();
    res.tune = Object.assign({}, v.tune); res.faster = v.d.max > max0 && v.gripK > 1;
    const swatch = $('gColors').children[5]; swatch.click(); res.color = v.color;
    $('gRims').children[2].click(); res.rim = v.rim;
    res.money = G.money;
    // keep the car in the garage, then take it out again with its upgrades
    $('gStore').click();
    res.stored = G.garage.length === 1 && !P.car && !vehicles.includes(v);
    save(); const sv = loadSave(); garageRestore(sv.gar); res.saved = G.garage.length === 1 && G.garage[0].tune.eng === 2;
    garageRender(); $('gStored').children[0].click();
    res.out = !!P.car && P.car.tune && P.car.tune.eng === 2 && P.car.color === res.color && P.car.d.max > max0;
    $('gLeave').click(); res.closed = G.state === 'play';
    render(); res.gl2 = gl.getError();
    // race: each track is the same route every time; a finish sets a record kept as a ghost
    exitCar(true); clear(2000);
    localStorage.removeItem('pkn-race'); RACE.next = 0; RACE.best = [];
    const contact = CONTACTS.find(x => x.id === 'dua');
    const routeOf = () => { startMission(contact); const m = G.mission; const pts = m.cps.map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(';'); const tr = m.track; endMission(false, '', 0, true); if (P.car) exitCar(true); return [tr, pts]; };
    const a = routeOf(); RACE.next = 0; const b = routeOf(); RACE.next = 1; const d = routeOf();
    res.sameRoute = a[0] === 0 && b[0] === 0 && a[1] === b[1];
    res.otherRoute = d[0] === 1 && d[1] !== a[1];
    RACE.next = 0; startMission(contact);
    let m = G.mission; m.stage = 'race'; m.cd = 0; for (const rc of m.racers) rc.ai.hold = false;
    for (let i = 0; i < 120; i++) step(1);
    res.recording = m.rec.length >= 30;
    // one finish far away and nothing to pass before it: the GPS ends there, driving straight up to it wins
    G.gpsT = 0; gpsUpdate(0.01);
    res.track = m.line.length > 8 && m.cps.length === 1 && dist(m.cps[0].x, m.cps[0].y, P.x, P.y) > 2500 && missionTarget() === m.cps[0] && !!G.gps && G.gps[G.gps.length - 2] === m.line[m.line.length - 2];
    drawMini(); openMap(); drawBigMap(); closeMap();
    m.raceT = 95.3; res.finish = raceFinish(m); res.best = RACE.best[0] && RACE.best[0].t;
    endMission(false, '', 0, true); if (P.car) exitCar(true);
    RACE.next = 0; startMission(contact); m = G.mission; m.stage = 'race';
    res.ghost = !!m.ghost; m.raceT = 0.55; const gp = ghostPose(m);
    res.ghostAt = !!gp && Number.isFinite(gp.x) && dist(gp.x, gp.y, m.ghost.g[15], m.ghost.g[16]) < 80;
    render(); res.gl3 = gl.getError();
    endMission(false, '', 0, true);
    return res;
  });
  c.check('đâm đầu xe: chỉ phần trước bị hỏng', r.front1 > 0 && r.otherZones, { front: r.front1 });
  c.check('đâm mạnh nhiều lần: rơi cản xuống đường, máy yếu đi', r.bumper >= 1 && r.weaker, { bumper: r.bumper, weaker: r.weaker });
  c.check('đâm hông: hỏng bên hông', r.side);
  c.check('lái vào tiệm sơn: mở GARA ĐỘ XE', r.opened);
  c.check('sửa xe: hết hỏng, máy về như cũ', r.fixed);
  c.check('nâng máy 2 cấp, lốp, nitro: xe nhanh và bám hơn', r.tune.eng === 2 && r.tune.grip === 1 && r.tune.nitro === 1 && r.faster, r.tune);
  c.check('chọn màu sơn và màu mâm', r.color === '#f4a300' && r.rim === '#e0b13a', { color: r.color, rim: r.rim });
  c.check('độ xe tốn tiền', r.money === 1000000 - 510000, { money: r.money });
  c.check('cất xe vào gara và lưu lại', r.stored && r.saved);
  c.check('lấy xe ra: còn nguyên màu và đồ độ', r.out);
  c.check('rời gara thì chơi tiếp', r.closed);
  c.check('mỗi đường đua luôn cùng một lộ trình, các đường khác nhau', r.sameRoute && r.otherRoute);
  c.check('ghi lại đường chạy trong lúc đua', r.recording);
  c.check('cả đường đua hiện trên bản đồ, GPS theo đường đua, các mốc theo thứ tự', r.track);
  c.check('về đích lần đầu: lưu kỷ lục', r.best === 95.3, { finish: r.finish });
  c.check('đua lại đường đó: có bóng ma chạy theo kỷ lục', r.ghost && r.ghostAt);
  // carjacking: a short scene (walk to the door, drag the driver out, throw them down, get in)
  const j = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    if (P.car) exitCar(true);
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0; setStars(0); P.downT = 0;
    const n = nodes[Math.floor(14 * 14 / 2) - 30];
    const v = makeVehicle('sedan', n.x + 60, n.y + LANE, 0, { driver: 'ai', role: 'traffic' }); aiInitRoute(v, null, null, 'traffic');
    v.vx = v.vy = 0; P.x = v.x - 10; P.y = v.y - 34; P.vx = P.vy = 0;
    tryAction();
    const started = !!P.jack && !P.car;
    step(85);
    const jp = P.jack && P.jack.ped, mid = { car: P.car, ped: jp ? jp.state : null, punch: P.jack && P.jack.opened };
    step(45); const down = !!jp && jp.state === 'down'; step(125);
    const p = jp;
    return { pst: p && p.state, started, midCar: !!mid.car, midPed: mid.ped, inCar: P.car === v, pedDown: down, pedOut: !!p && dist(p.x, p.y, v.x, v.y) > v.d.W / 2 + 4, stars: G.stars >= 0, jack: P.jack };
  });
  c.check('cướp xe: có cảnh lôi tài xế ra, quăng xuống đường rồi mới lên xe', j.started && !j.midCar && j.midPed === 'jacked' && j.inCar && j.pedDown && j.pedOut && !j.jack, j);
  // the 16-seat van (gangs and the army only), car doors, stepping in and out
  const d = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    if (P.car) exitCar(true);
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0; setStars(0); P.downT = 0;
    res.seats = VAN_SEATS.length === 16 && SEATS.van === 16;
    res.model = !!(VM.van.glass && VM.van.doors && VM.van.doors.length === 3 && VM.sedan.doors && VM.sedan.doors.length === 2 && !VM.moto.doors && !VM.bus.doors);
    let vans = 0; for (let k = 0; k < 400; k++) { if (randTrafficType() === 'van') vans++; if (landTrafficType && landTrafficType() === 'van') vans++; }
    res.noTrafficVan = vans === 0;
    // the player walks to an empty car: the door opens, they step in, then the door shuts
    const n = nodes[Math.floor(14 * 14 / 2) - 30];
    const v = makeVehicle('sedan', n.x + 60, n.y + LANE, 0, { driver: null, role: 'parked' });
    v.vx = v.vy = 0; P.x = v.x - 10; P.y = v.y - 34; P.vx = P.vy = 0;
    tryAction();
    res.board = !!P.board && !P.car;
    let open = 0; for (let k = 0; k < 190 && !P.car; k++) { step(1); open = Math.max(open, v.dr ? v.dr.o[0] : 0); }
    res.doorOpened = open > 0.9; res.inCar = P.car === v && !P.board;
    step(80); res.shut = !v.dr || v.dr.o[0] === 0;
    exitCar(false);
    res.alight = !!P.alight; step(16); res.alightDoor = v.dr && v.dr.o[0] > 0.2;
    step(60); res.out = !P.car && !P.alight && dist(P.x, P.y, v.x, v.y) > v.d.W / 2;
    // a gang van: 16 riders inside, they step out one by one
    const def = GANG_DEFS[1], van = makeVehicle('van', n.x + 60, n.y - 200, 0, { driver: 'ai', role: 'gangcar', color: def.shirt });
    van.vx = van.vy = 0; van.riders = [];
    const list = [];
    for (let k = 0; k < 16; k++) { const e = makeAlly('gang', van.x, van.y, gangLook(def), { state: 'hang' }); e.inCar = van; van.riders.push(e); list.push(e); }
    res.vanShows = vanRiders(van).length === 16;
    let placed = 0;
    carUnload(van, list, e => { e.inCar = null; placed++; });
    step(40);
    // out of the slider: they jump down from the van floor (e.hop) and pour out beside it
    res.unloadMid = placed > 1 && placed < 16 && van.dr && van.dr.o[2] > 0.5 && list.some(e => e.hop && e.hopY > 0);
    step(200);
    res.unloadAll = placed === 16 && !van.unq;
    R3.frame++; render(); res.gl = gl.getError();
    return res;
  });
  c.check('xe van 16 chỗ (16 ghế), có kính trong và cửa; ô tô có cửa, xe máy/buýt không', d.seats && d.model, d);
  c.check('xe chạy ngoài đường không còn xe van (chỉ băng đảng, quân đội)', d.noTrafficVan, d);
  c.check('lên xe: đi tới cửa, cửa mở, bước vào rồi cửa đóng', d.board && d.doorOpened && d.inCar && d.shut, d);
  c.check('xuống xe: cửa mở, bước ra ngoài', d.alight && d.alightDoor && d.out, d);
  c.check('xe van băng chở 16 người, thấy hết trong xe, xuống lần lượt qua cửa lùa', d.vanShows && d.unloadMid && d.unloadAll, d);
  c.check('WebGL không lỗi', r.gl1 === 0 && r.gl2 === 0 && r.gl3 === 0 && d.gl === 0, [r.gl1, r.gl2, r.gl3, d.gl]);
  c.done(g.errors);
  await g.browser.close();
})();
