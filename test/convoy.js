// The team's column of three (the user asked): up to 5 teammates; getting into a car with the team,
// one of them drives the player's car (the player beside), the other four take two cars of the gang,
// one out in front and one behind; a marker on the map: the front car leads the way there, the
// player's car in its tracks, the back one behind, all at a safe gap, fast, past the traffic.
// Run: npm run build && node test/convoy.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('convoy');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; TURF.on = false; GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; CHEAT.god = true; clearGangs();
    BIKERS.on = false; NZ.on = false;
    if (P.car) exitCar(true);
    const clear = R => { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car && dist(vehicles[k].x, vehicles[k].y, P.x, P.y) < R) removeVehicle(k); };
    // a car parked in the lane of a city street, the player on foot beside it
    const n0 = nearestNode(P.x, P.y), A = nodes[n0], B = nodes[A.nb.find(i => !nodes[i].land && !nodes[i].xg) ?? A.nb[0]];
    const ea = Math.atan2(B.y - A.y, B.x - A.x), cx = (A.x + B.x) / 2 - Math.sin(ea) * LANE, cy = (A.y + B.y) / 2 + Math.cos(ea) * LANE;
    P.x = cx + Math.sin(ea) * 40; P.y = cy - Math.cos(ea) * 40; clear(400);
    const car = makeVehicle('sedan', cx, cy, ea, { role: 'parked', sleep: true });
    // ---- five teammates (the most there can be now) ----
    res.max = MATE_MAX;
    for (let k = 0; k < 5; k++) { const m = makeAlly('mate', P.x + Math.sin(ea) * (25 + k * 9), P.y - Math.cos(ea) * (25 + k * 9), { shirt: '#3a7bd5', pants: '#222', skin: '#e2b48c', hair: '#111', hat: false }, { name: 'Đệ ' + k, spd: 132, slot: k }); allyGive(m, 'pistol'); m.inf = true; mates.push(m); }
    step(2);
    // ---- F: the player walks to the passenger door, one of them takes the wheel ----
    tryAction(); res.door = P.board ? P.board.pass : null;
    for (let k = 0; k < 120 && !P.car; k++) step(1);
    res.chauffeur = P.car === car && P.pass && car.driver === 'mate' && mates.filter(m => m.inCar === car).length === 1;
    // ---- the other four: two cars, the back one and the front one, two in each ----
    for (let k = 0; k < 60 * 15 && !(RIDE.cars.length === 2 && RIDE.cars.every(v => v.ai)); k++) step(1);
    const lead = rideCar('lead'), rear = rideCar('rear');
    res.cars = RIDE.cars.map(v => ({ role: v.cvRole, n: rideRiders(v).length, ai: !!v.ai, tune: v.tune && v.tune.eng }));
    res.twoCars = !!lead && !!rear && rideRiders(lead).length === 2 && rideRiders(rear).length === 2 && lead.ai && rear.ai;
    // without a marker: the front car pulls out ahead, the back one behind, the player's car waits
    const fw = v => (v.x - car.x) * Math.cos(car.a) + (v.y - car.y) * Math.sin(car.a);
    res.idleLog = [];
    for (let i = 0; i < 12; i++) { step(30); const ai = lead.ai; res.idleLog.push([Math.round(fw(lead)), Math.round(-(lead.x - car.x) * Math.sin(car.a) + (lead.y - car.y) * Math.cos(car.a)), Math.round(lead.speed), ai._lim, Math.round(dist(lead.x, lead.y, ai.T.x, ai.T.y)), ai.T.near, ai.revT > 0 ? 'rev' : '', Math.round(fw(rear))].join(' ')); }
    const fw0 = v => (v.x - car.x) * Math.cos(car.a) + (v.y - car.y) * Math.sin(car.a);
    res.idle = { lead: Math.round(fw(lead)), rear: Math.round(fw(rear)), mode: [lead.mode, rear.mode] };
    // ---- a marker 1.6–2.4 km away: the front car leads the way, the column follows at a safe gap ----
    let tgt = null;
    for (const nd of nodes) { if (nd.land || nd.xg || nd.town) continue; const d = dist(nd.x, nd.y, car.x, car.y); if (d > 1600 && d < 2400) { tgt = nd; break; } }
    G.waypoint = { x: tgt.x, y: tgt.y }; G.gps = null;
    const D0 = dist(car.x, car.y, tgt.x, tgt.y);
    let t = 0, moving = 0, guide = 0, ahead = 0, behind = 0, samples = 0, gapMin = 1e9, gapMinR = 1e9, inTracks = 0, maxSp = 0, odo = 0, px = car.x, py = car.y;
    const hp0 = [car.hp, lead.hp, rear.hp];
    const _imp = onVehicleImpact; res.hits = []; onVehicleImpact = (v, impact, px, py, other) => { if ((v === car || v === lead || v === rear) && impact > 90) res.hits.push([v === car ? 'C' : v === lead ? 'L' : 'R', Math.round(impact), other ? (other === car ? 'C' : other === lead ? 'L' : other === rear ? 'R' : other.role) : 'wall', Math.round(t / 6) / 10]); return _imp(v, impact, px, py, other); };
    const toW = v => dist(v.x, v.y, tgt.x, tgt.y); let t0 = -1, odo0 = 0;
    for (; t < 60 * 120 && G.waypoint; t++) {
      step(1);
      odo += dist(px, py, car.x, car.y); px = car.x; py = car.y;
      if (car.cvLed && t0 < 0) { t0 = t; odo0 = odo; }
      if (t % 120 === 0) { const f = v => [Math.round(toW(v)), Math.round(v.speed), v.mode || (v.cvFollow ? 'trk' : 'own'), v.ai ? v.ai._lim : '-', v.ai && v.ai.vmax ? Math.round(v.ai.vmax) : 0]; (res.log = res.log || []).push(Math.round(t / 60) + 's ' + JSON.stringify([car.cvLed, Math.round(car.cvFormT * 10) / 10, Math.round(dist(lead.x, lead.y, car.x, car.y)), car.ai && car.ai.T === car.cvT, car.ai && car.ai.T && Math.round(dist(car.ai.T.x, car.ai.T.y, tgt.x, tgt.y)), Math.round(dist(car.x, car.y, rear.x, rear.y)), car.ai && car.ai.pV ? (car.ai.pV === rear ? 'REAR' : car.ai.pV === lead ? 'LEAD' : car.ai.pV.role) : '', car.ai && car.ai.obV ? (car.ai.obV === rear ? 'REAR' : car.ai.obV === lead ? 'LEAD' : car.ai.obV.role) : '']) + ' L' + JSON.stringify(f(lead)) + JSON.stringify(lead.ai && [lead.ai.pV && (lead.ai.pV === car ? 'CAR' : lead.ai.pV === rear ? 'REAR' : lead.ai.pV.role + ':' + Math.round(lead.ai.pV.speed) + ':' + (lead.ai.pV.ai && lead.ai.pV.ai.jWait ? 'jw' : '')), Math.round(lead.ai.pGap), lead.ai.obV && (lead.ai.obV.role), Math.round(lead.ai.jamT || 0), lead.ai.sqN, Math.round((lead.ai.cblkT || 0) * 10) / 10, lead.ai.waitT > 0 ? 'W' : '']) + ' C' + JSON.stringify(f(car)) + ' R' + JSON.stringify(f(rear))); }
      if (t % 10) continue;
      samples++;
      if (lead.mode === 'guide') guide++;
      if (car.speed > 60) { moving++; if (toW(lead) < toW(car) - 20) ahead++; if (toW(rear) > toW(car) + 20) behind++; }
      if (car.cvFollow) inTracks++;
      maxSp = Math.max(maxSp, car.speed, lead.speed);
      // (the gaps while all three are on the move)
      if (car.speed > 60) { gapMin = Math.min(gapMin, dist(car.x, car.y, lead.x, lead.y) - (car.d.L + lead.d.L) / 2); gapMinR = Math.min(gapMinR, dist(car.x, car.y, rear.x, rear.y) - (car.d.L + rear.d.L) / 2); }
    }
    res.trip = { giây: Math.round(t / 60), D0: Math.round(D0), odo: Math.round(odo), tb: Math.round((odo - odo0) / Math.max(1, (t - Math.max(0, t0)) / 60)), xếp: Math.round(Math.max(0, t0) / 60), max: Math.round(maxSp), guide: Math.round(100 * guide / samples), ahead: Math.round(100 * ahead / Math.max(1, moving)), behind: Math.round(100 * behind / Math.max(1, moving)), tracks: Math.round(100 * inTracks / samples), gap: Math.round(gapMin), gapR: Math.round(gapMinR), hp: [hp0, [car.hp, lead.hp, rear.hp].map(Math.round)], left: Math.round(toW(car)) };
    res.arrived = !G.waypoint;
    // ---- the player drives: G changes the order (HỘ TỐNG → BÁM SAU → TẤN CÔNG) ----
    passSwap(car); G.state = 'play';
    res.cmd0 = rideCmdKey(); teamAction(); res.cmd1 = rideCmdKey(); step(60 * 3); res.followMode = [lead.mode, rear.mode];
    teamAction(); res.cmd2 = rideCmdKey(); teamAction(); res.cmd3 = rideCmdKey();
    // ---- out of the car: the team's cars pull up and everyone gets out ----
    car.vx = car.vy = 0; exitCar(true);
    for (let k = 0; k < 60 * 20 && RIDE.cars.length; k++) step(1);
    res.out = !RIDE.cars.length && mates.every(m => !m.inCar);
    R3.frame++; render(); drawOverlay(); res.gl = gl.getError();
    return res;
  });
  if (process.env.LOG) console.log((r.idleLog || []).join('\n') + '\n' + (r.log || []).join('\n') + '\n' + JSON.stringify(r.hits));
  c.check('tối đa 5 đàn em', r.max === 5, r.max);
  c.check('F lên xe có đàn em: anh ngồi ghế phụ, 1 đàn em lái hộ', r.door === true && r.chauffeur, { door: r.door, ok: r.chauffeur });
  c.check('4 đứa còn lại chia 2 xe (đi trước, chặn hậu), mỗi xe 2 người, xe được độ', r.twoCars && r.cars.every(x => x.tune >= 2), r.cars);
  c.check('chưa ghim điểm: xe trước chạy lên trước, xe sau ở sau', r.idle.lead > 20 && r.idle.rear < -20, r.idle);
  c.check('ghim điểm: xe trước dẫn đường, cả đoàn tới nơi', r.arrived && r.trip.guide > 60, r.trip);
  c.check('xe trước luôn ở trước, xe sau luôn ở sau xe anh', r.trip.ahead > 70 && r.trip.behind > 70, { ahead: r.trip.ahead, behind: r.trip.behind });
  c.check('xe anh bám sau xe dẫn đường (không vượt)', r.trip.tracks > 50, r.trip.tracks);
  const bumps = (r.hits || []).filter(h => 'CLR'.includes(h[2])).length;
  c.check('3 xe giữ khoảng cách an toàn (không đâm nhau)', r.trip.gap > 0 && r.trip.gapR > 0 && !bumps, { gap: r.trip.gap, gapR: r.trip.gapR, bumps, hp: r.trip.hp });
  c.check('lái nhanh: tốc độ trung bình đủ cao (sau khi xếp đoàn)', r.trip.tb > 130, { tb: r.trip.tb, max: r.trip.max, giây: r.trip.giây, xếp: r.trip.xếp });
  c.check('G khi lái: HỘ TỐNG → BÁM SAU → TẤN CÔNG → HỘ TỐNG', r.cmd0 === 'escort' && r.cmd1 === 'follow' && r.cmd2 === 'attack' && r.cmd3 === 'escort', [r.cmd0, r.cmd1, r.cmd2, r.cmd3, r.followMode]);
  c.check('anh xuống xe: 2 xe đàn em tới, mọi người xuống', r.out);
  c.check('vẽ không lỗi WebGL', !r.gl, r.gl);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
