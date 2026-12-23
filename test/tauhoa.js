// The railway (6zzj-tauhoa.js): the line, the crossings, the timetable, collisions, the café street, riding
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('tauhoa'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); updateCamera(D); if (f) f(i); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = false; G.clockLock = 700; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; SE.wait = 9999; if (P.car) exitCar(true);
    const put = (x, y) => { P.x = x; P.y = y; P._ef = -9; P.vx = P.vy = 0; P.downT = 0; cam.x = x; cam.y = y; }, clean = () => { vehicles.length = 0; peds.length = 0; };
    // the line: place ↔ point, nothing standing on it
    let bad = 0, block = []; for (let s = 0; s < TRK.L; s += 37) { const p = trAt(s); if (Math.abs(trS(p.x, p.y) - s) > 1 || Math.abs(trD(p.x, p.y)) > 0.5) bad++; const hole = s > TR.tun.s0 - 9 && s < TR.tun.s1 + 9 || s > TR.river.s0 - 12 && s < TR.river.s1 + 12; if (!hole) for (const w of [-14, 0, 14]) { const q = trPt(s, w); if (solidAt(q[0], q[1]) || circAt(q[0], q[1], 1)) block.push([Math.round(q[0]), Math.round(q[1])]); } }
    o.line = [bad, block.length, block.slice(0, 5)]; o.n = [TR.X.length, TR.ST.length, TR.cafe.length, !!TR.tun];
    o.path = TR.ST.map(S => { const q = trPt(S.s, 32); return !solidAt(q[0], q[1]) && !circAt(q[0], q[1], 7); });
    // one lap, trains only: every station stopped at on the mark, never closer than a train, barriers down before the train is there
    const T = TR.T, stops = {}, late = []; let near = 1e9; for (let i = 0; i < 60 * 300; i++) { trTick(D); for (const t of T) if (t.dwell > 0) { const e = Math.abs(t.s - TR.ST[t.st].stop); stops[t.id + ':' + t.st] = Math.round(e); } near = Math.min(near, trGap(T[0].s, T[1].s) - T[1].len, trGap(T[1].s, T[0].s) - T[0].len);
      for (const x of TR.X) for (const t of T) { const d = trGap(t.s, x.s); if ((d < x.w || TRK.L - d < t.len) && x.k < 0.95) late.push([x.i, +x.k.toFixed(2), t.v | 0]); } }
    o.stops = stops; o.near = near | 0; o.late = [late.length, late.slice(0, 3)];
    // a car driven by the game stops at the barrier and goes on afterwards
    { clean(); const x = TR.X.find(q => Math.abs(q.x + 560) < 1 && Math.abs(q.y - 1758) < 9); put(x.x + 260, x.y + 60); const t = T[0], u = T[1]; u.s = trS(4020, -1000); u.v = 0; u.dwell = 99; u.st = 0; t.dwell = 0; t.v = 200; t.st = 0; t.s = trMod(x.s - 900); o.cap = []; const v = makeVehicle('sedan', x.x + 190, x.y - 20, Math.PI, {}); v.keep = true; for (let i = 0; i < 60; i++) trTick(D); o.cap = [Math.round(trCap(v)), Math.round(trCap(Object.assign({}, v, { x: x.x + 50 }))), trCap(Object.assign({}, v, { a: 0 })) > 1e8]; for (let i = 0; i < 60 * 9; i++) trTick(D); o.cap.push(trCap(v) > 1e8); clean(); }
    // a car left on the line is thrown off, a person too, the player as well
    { const s = trS(3000, TRK.y1), p = trAt(s); put(p.x, p.y - 90); const t = T[0]; t.dwell = 0; t.st = 3; t.s = trMod(s - 260); t.v = 200; const v = makeVehicle('sedan', p.x, p.y, 0, {}); v.keep = v.sleep = true; const h0 = v.hp; step(150); o.car = [v.hp < h0 || v.dead, Math.abs(trD(v.x, v.y)) > 20]; clean();
      const s2 = trS(2000, TRK.y1), q = trAt(s2); t.s = trMod(s2 - 200); t.v = 200; t.st = 3; put(q.x, q.y); P.hp = PLAYER_HP; step(90); o.hit = [P.hp / PLAYER_HP, Math.abs(trD(P.x, P.y)) > TR_W]; P.hp = PLAYER_HP; P.downT = 0; G.over = null; }
    // the café street: seated, the train comes, the tables go to the wall and the player is not hurt
    { const cf = TR.cafe[8], q = trPt(cf.s, cf.e * 18); T[0].s = trMod(TR.street.s0 - 2600); T[0].v = 200; T[0].dwell = 0; T[0].st = 3; T[1].s = trS(4020, -1000); T[1].dwell = 200; T[1].v = 0; T[1].st = 0; put(q[0], q[1]); G.money = 1e6; step(3); o.cafe = [trHint(), trAction(), !!CLP.sit, 1e6 - G.money]; P.hp = PLAYER_HP; let mx = 0, wd = 0; step(60 * 26, () => { mx = Math.max(mx, cf.k); if (cf.k > 0.98) wd = Math.abs(trD(P.x, P.y)); }); o.cafe2 = [mx, wd > TR_W + 4, P.hp >= PLAYER_HP, !!CLP.sit, cf.k]; clStand(); }
    // riding: a ticket, the seat moves with the train, the roof, off again; the cab
    { const S = TR.ST[3], t = T[0]; t.s = S.stop; t.v = 0; t.dwell = 20; t.st = 3; const q = trPt(S.s - 40, 24); put(q[0], q[1]); G.money = 1e6; CAM.mode = 0; step(2); o.b = [trHint(), clAction(), 1e6 - G.money, CAM.mode, P.ez]; const x0 = P.x, y0 = P.y; t.dwell = 0.1; step(60 * 9); o.ride = [Math.round(dist(P.x, P.y, x0, y0)) > 300, Math.abs(trD(P.x, P.y)) < 14, P.ez, clHint()];
      clAction(); o.menu = G.state; storyChoose(1); step(20); o.roof = [TR.ride && TR.ride.mode, P.ez, CAM.mode]; TR.ride.u = -TR_CARS[TR.ride.i].l / 2 - 5; const i0 = TR.ride.i; step(2); o.next = TR.ride.i - i0 || i0; P.hp = PLAYER_HP; trOff(false); o.jump = [!TR.ride, P.ez, P.hp < PLAYER_HP, P.downT > 0, CAM.mode]; P.downT = 0; P.hp = PLAYER_HP; step(30);
      t.s = S.stop; t.v = 0; t.dwell = 20; t.st = 3; const w = trPt(S.stop - 70, 24); put(w[0], w[1]); step(2); o.cab = [trHint(), clAction(), TR.ride && TR.ride.mode]; IN.keys.add('w'); step(60 * 8); o.cab.push(t.v > 150); IN.keys.clear(); IN.keys.add('s'); step(60 * 5); o.cab.push(t.v < 5); IN.keys.clear(); trOff(true); o.cab.push(t.man); }
    const sv = JSON.parse(JSON.stringify(saveData())); TR.rides = 0; trRestore(sv.tr); o.save = TR.rides > 0; trRestore(null); trRestore({ d: 'x', r: -1 }); o.junk = TR.done;
    put(-540, 5300); render(); drawBigMap(); o.gl = gl.getError(); return o;
  });
  c.check('the line closes on itself and nothing stands on it', r.line[0] === 0 && r.line[1] === 0, r.line);
  c.check('crossings, stations, cafés, tunnel', r.n[0] > 14 && r.n[1] === 4 && r.n[2] > 18 && r.n[3], r.n);
  c.check('platforms are free to walk on', r.path.every(Boolean), r.path);
  c.check('both trains stop at the stations on the mark', Object.keys(r.stops).length >= 7 && Object.values(r.stops).every(v => v <= 3), r.stops);
  c.check('the trains keep apart', r.near > 200, r.near);
  c.check('barriers are down when a train is on the crossing', r.late[0] === 0, r.late);
  c.check('cars stop before a closed crossing, not when driving away, and may go on after', r.cap[0] < 260 && r.cap[1] < 30 && r.cap[2] && r.cap[3], r.cap);
  c.check('a car on the line is hit and thrown off', r.car.every(Boolean), r.car);
  c.check('the player on the line is hurt and thrown off', r.hit[0] < 0.6 && r.hit[1], r.hit);
  c.check('café by the rails: sit down', /CÀ PHÊ/.test(r.cafe[0]) && r.cafe[1] && r.cafe[2] && r.cafe[3] > 0, r.cafe);
  c.check('café: moved to the wall while the train passes, then back', r.cafe2[0] > 0.98 && r.cafe2[1] && r.cafe2[2] && r.cafe2[3] && r.cafe2[4] < 0.05, r.cafe2);
  c.check('ticket and seat', /LÊN TÀU/.test(r.b[0]) && r.b[1] && r.b[2] > 0 && r.b[3] === 3 && r.b[4] === 10, r.b);
  c.check('the seat travels with the train', r.ride[0] && r.ride[1] && r.ride[2] === 10 && /GA TỚI/.test(r.ride[3]), r.ride);
  c.check('up on the roof, over to the next coach', r.menu === 'choice' && r.roof[0] === 'roof' && r.roof[1] === 38 && r.next !== 0, [r.menu, r.roof, r.next]);
  c.check('jumping off a fast train hurts', r.jump[0] && r.jump[1] === 0 && r.jump[2] && r.jump[3] && r.jump[4] === 0, r.jump);
  c.check('driving the train', /BUỒNG LÁI/.test(r.cab[0]) && r.cab[2] === 'cab' && r.cab[3] && r.cab[4] && r.cab[5] === false, r.cab);
  c.check('saved and restored, junk ignored', r.save && r.junk === 0, [r.save, r.junk]);
  c.check('no graphics error', r.gl === 0, r.gl);
  c.done(g.errors); await g.browser.close();
})();
