// Inside the gangs' bases (6zzi-trongcancu.js): rooms one can walk through, people indoors, what the player can do there
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('nhabang'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = { walk: [], in: [], stuck: [], out: [], chase: [] }, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; TET.on = false; CHEAT.god = true; G.clockLock = 700; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; if (P.car) exitCar(true); spawnerTick = () => {}; peds.length = vehicles.length = 0; SE.wait = TAGS.back = 9999;
    const put = (C, u, e) => { const q = ciPt(C, u, e); P.x = q[0]; P.y = q[1]; P._ef = -9; P.vx = P.vy = 0; cam.x = P.x; cam.y = P.y; }, at = (C, k) => { P.x = C.at[k].x; P.y = C.at[k].y; P._ef = -9; P.vx = P.vy = 0; };
    // somebody walks from the gate through every room and out again
    const rooms = [[0, 60], [-60, 36], [-70, 90], [62, 36], [70, 78]], go = (C, m, tx, ty) => { for (let i = 0; i < 1500; i++) { if (dist(m.x, m.y, tx, ty) < 12) return true; const t = cbRoute(m, tx, ty) || { x: tx, y: ty }, d = dist(m.x, m.y, t.x, t.y) || 1; m.x += (t.x - m.x) / d; m.y += (t.y - m.y) / d; pedCollideStatic(m, 6); } return false; };
    for (const C of CB.list) { let ok = 0; const m = { x: C.gateOut.x, y: C.gateOut.y }; for (const a of rooms) { ok += go(C, m, ...ciPt(C, ...a)); ok += go(C, m, C.gateOut.x, C.gateOut.y); } for (const a of rooms) for (const b of rooms) { [m.x, m.y] = ciPt(C, ...a); ok += go(C, m, ...ciPt(C, ...b)); } o.walk.push(ok); }
    // people indoors, none of them in a wall; everything within reach
    for (const C of CB.list) { put(C, 0, -150); step(60); const k = ciCrew(C); o.in.push(k ? k.members.filter(e => ciZone(C, e.x, e.y)).length : 0); o.stuck.push(k ? k.members.filter(e => { const s = cbPose(e); return !(s && s.sit) && solidAt(e.x, e.y); }).length : 9, Object.values(C.at).filter(a => solidAt(a.x, a.y)).length); }
    // a stranger: a warning and no more; hit one of them and the whole house is after them
    const C = CB.list[1], C2 = CB.list[2]; put(C, 0, -150); step(60); put(C, 0, 30); step(30); o.inside = HOMES.inside === C.hm; const k = ciCrew(C); o.warn = [k.hate > 0]; step(60 * 10); o.warn.push(k.hate > 0); gangHurt(k.members[0], 1, 1, 0, 'player'); step(2); o.warn.push(k.hate > 0);
    put(C, 0, -120); step(60 * 9); o.out.push(k.members.filter(e => !ciZone(C, e.x, e.y)).length);
    // the safe: money once a day, and trouble
    put(C2, 0, -150); step(60); at(C2, 'ket'); step(5); const m0 = G.money; o.hint = ciHint(); const k2 = ciCrew(C2); clAction(); o.rob = [G.money - m0, k2.hate > 0]; const m1 = G.money; clAction(); o.rob.push(G.money - m1);
    // a stranger cannot sleep there or play cards
    at(C2, 'giuong'); step(2); o.no = ciHint();
    // a member: everything is free
    clearGangs(); const C3 = CB.list[3]; joinGang(C3.H); put(C3, 0, -150); step(60); const h = {}; for (const q of Object.keys(C3.at)) { at(C3, q); step(3); h[q] = ciHint(); } o.mem = h; o.friend = (() => { put(C3, 0, 40); step(60 * 12); const k = ciCrew(C3); return k ? k.hate > 0 : 'none'; })();
    const s0 = G.money; at(C3, 'ket'); step(3); clAction(); o.pay = [G.money - s0]; clAction(); o.pay.push(G.money - s0); at(C3, 'ghe'); step(3); clAction(); step(3); o.sit = [!!CLP.sit, dist(P.x, P.y, C3.throne.x, C3.throne.y) < 1]; clAction(); o.sit.push(!CLP.sit);
    // cards: 36 different ones, points 1–10, even odds
    let win = 0, bad = 0; const rnd = mulberry32(5); for (let i = 0; i < 4000; i++) { const [a, b] = ciDeal(rnd); if (new Set([...a.h, ...b.h]).size !== 6 || a.p < 1 || a.p > 10 || b.p < 1 || b.p > 10) bad++; win += Math.sign(a.p - b.p); } o.cards = [bad, Math.abs(win) / 4000];
    const sv = JSON.parse(JSON.stringify(saveData())); ciRestore(null); const e0 = ciDay('luong'); ciRestore(sv.ci); o.save = [e0, ciDay('luong')]; ciRestore({ luong: 5, x: 'a' }); o.junk = Object.keys(CI.once).length;
    // in the house the upper floors are away, in first person the ceiling is there
    put(C3, 0, 40); CAM.mode = 0; step(30); render(); const n0 = C3.hm.im.n; CAM.mode = 3; step(10); render(); o.gl = gl.getError(); o.mesh = [!!C3.hm.im, !!C3.hm.imN, n0]; return o;
  });
  c.check('from the gate into every room, from room to room and out', r.walk.every(v => v === 35), r.walk);
  c.check('people sit and stand in all four houses, nobody in a wall', r.in.every(v => v >= 5) && r.stuck.every(v => v === 0), [r.in, r.stuck]);
  c.check('a stranger is left alone, attacked once one of them is hit', r.inside && !r.warn[0] && !r.warn[1] && r.warn[2], [r.inside, r.warn]);
  c.check('those inside run out after the player', r.out[0] >= 2, r.out);
  c.check('the safe: money once a day, the gang only swears', /KÉT/.test(r.hint || '') && r.rob[0] >= 100000 && !r.rob[1] && r.rob[2] === 0, [r.hint, r.rob]);
  c.check('no bed for strangers', !r.no, r.no);
  c.check('a member may use everything, and is left in peace', Object.values(r.mem).every(Boolean) && r.friend !== true, [r.mem, r.friend]);
  c.check('the daily share once', r.pay[0] > 0 && r.pay[1] === r.pay[0], r.pay);
  c.check('the great chair: sit down, get up', r.sit.every(Boolean), r.sit);
  c.check('cards: a fair pack', r.cards[0] === 0 && r.cards[1] < 0.05, r.cards);
  c.check('saved, junk ignored', r.save[0] === true && r.save[1] === false && r.junk === 0, [r.save, r.junk]);
  c.check('draws without errors', r.gl === 0 && r.mesh[0] && r.mesh[1], [r.gl, r.mesh]);
  await g.browser.close(); c.done(g.errors);
})();
