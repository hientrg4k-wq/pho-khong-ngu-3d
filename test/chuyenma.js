// Ghost stories of Xóm Cũ (6zzp-chuyenma.js): the house's candles, the wisp, the banyan, the girl on the road, the last bus, the end
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('chuyenma'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; G.money = 0; CAM.locked = true; ghoRestore(null);
    const give = ghoGive, later = []; const st = window.setTimeout; window.setTimeout = (f, t) => { if (t > 900) { later.push(f); return 0; } return st(f, t); }; const flush = () => { while (later.length) later.shift()(); };
    const put = (x, y) => { P.x = x; P.y = y; P.ez = 0; P._ef = -9; P.vx = P.vy = 0; P.car = null; P.hp = PLAYER_HP; P.downT = 0; cam.x = x; cam.y = y; }, at = (x, y) => { put(x, y); step(2); return ghoAt(); };
    // the ground: nothing on a road, one can stand at every place
    o.road = []; for (const [x, y] of [...GHO_TOMB, GHO_WELL, GHO_TREE, [4634, 5950], [4766, 6048], [4456, 6014], [4592, 6128]]) if (surfaceAt(x, y).k === 'road' || onRoadway(x, y)) o.road.push([x, y]);
    o.free = GHO_CAN.concat([[4700, 5956], [4668, 5997], [4731, 5997], [4598, 6070], [4700, 5792], [4590, 5790]]).filter(q => { let ok = false; for (let k = 0; k < 12 && !ok; k++) if (!solidAt(q[0] + Math.cos(k) * 7, q[1] + Math.sin(k) * 7)) ok = true; return !ok; });
    // rooms can be walked to from the gate (a flood fill over the solids)
    { const S = 4, x0 = 4440, y0 = 5780, W = 100, H = 90, seen = new Uint8Array(W * H), Q = [[Math.round((4700 - x0) / S), 5]], ok = (i, j) => !solidAt(x0 + i * S, y0 + j * S) && !circAt(x0 + i * S, y0 + j * S, 4); seen[Q[0][0] + Q[0][1] * W] = 1; while (Q.length) { const [i, j] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || seen[u + v * W] || !ok(u, v)) continue; seen[u + v * W] = 1; Q.push([u, v]); } } const can = (x, y, d) => { for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (seen[i + j * W] && dist(x0 + i * S, y0 + j * S, x, y) < d) return true; return false; }; o.reach = [...GHO_CAN.map(q => can(q[0], q[1], 14)), can(...GHO_TOMB[GHO_LAM], 18), can(...GHO_WELL, 20), can(...GHO_TREE, 28), can(...GHO_STOP, 18)]; }
    // by day nothing happens
    G.clockLock = 720; o.day = [at(...GHO_CAN[1]), at(GHO_TREE[0] + 18, GHO_TREE[1]), at(...GHO_STOP), at(GHO_WELL[0], GHO_WELL[1] + 16)]; G.clockLock = null; put(...GHO_STOP); step(2); ghoAction(); o.wait = [ghoNight(), Math.floor(G.clock % 1440)];
    // the house: a gust puts one out, all four end it
    G.clockLock = 1260; at(...GHO_CAN[1]); ghoAction(); step(60 * 14, () => !GHO.lit.some(Boolean)); o.gust = GHO.lit.filter(Boolean).length; for (let i = 0; i < 4; i++) { const p = GHO_CAN[i]; put(p[0] + (p[0] > 4700 ? -8 : 8), p[1]); step(2); if (ghoAt() === 'nen' + i) ghoAction(); } o.lit = GHO.lit.join(''); flush(); o.anh = [GHO.got.anh, G.money];
    // the wisp: running scares it, walking gets there
    put(4606, 6070); step(3); o.w0 = !!GHO.w; P.vx = 70; GHO_T = 0; ghoWisp(D); o.scare = GHO.w.fl > 0; P.vx = 0; const w = () => GHO.w; step(150); step(60 * 90, () => { if (!w() || w().done) return true; P.x = w().x + 10; P.y = w().y; P.vx = P.vy = 0; }); o.done = w() && w().done; o.bia0 = at(GHO_TOMB[GHO_LAM][0] + 13, GHO_TOMB[GHO_LAM][1]); GHO.w || (GHO.w = { done: true }); GHO.w.done = true; ghoAction(); flush(); o.bia = GHO.got.bia;
    // the banyan: looking back fails, walking on wins
    o.da = at(GHO_TREE[0] + 20, GHO_TREE[1]); ghoAction(); const y0 = CAM.yaw; for (let k = 0; k < 120; k++) { P.x += 0.8; update(D, D); } CAM.yaw = Math.PI; step(3); o.back = [!!GHO.tree, dist(P.x, P.y, ...GHO_TREE) < 40, !!GHO.got.hen]; put(GHO_TREE[0] + 20, GHO_TREE[1]); step(2); ghoAction(); for (let k = 0; k < 260 && GHO.tree; k++) { P.x += 0.8; CAM.yaw = 0; update(D, D); } o.hen = GHO.got.hen;
    // the girl on the road
    { const p = ghoGirlAt(); o.gp = [Math.round(p[0]), Math.round(p[1]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].some(q => surfaceAt(p[0] + Math.cos(q / 2) * 22, p[1] + Math.sin(q / 2) * 22).k === 'road') && surfaceAt(p[0], p[1]).k !== 'road', !!solidAt(p[0], p[1])]; const v = vehicles.find(q => q.type === 'car' && !q.boat && q.role !== 'police') || vehicles[0]; put(p[0], p[1]); v.x = p[0] + 30; v.y = p[1]; v.vx = v.vy = 0; v.driver = 'player'; P.car = v; step(3); o.di = ghoAt(); ghoAction(); o.ride = !!GHO.ride && !!G.waypoint; step(60 * 9, () => { v.vx = v.vy = 0; }); o.line = GHO.ride && GHO.ride.n; v.x = GHO_X; v.y = 5742; v.vx = v.vy = 0; step(3); o.gone = !GHO.ride; flush(); o.khan = GHO.got.khan; v.driver = null; P.car = null; }
    // the last bus: a wrong answer throws one off, the right ones give the ticket
    G.clockLock = 1400; put(...GHO_STOP); GHO.bus = null; step(60 * 40, () => { P.hp = PLAYER_HP; vehicles.forEach(v => { if (dist2(v.x, v.y, P.x, P.y) < 3600) v.x += 900; }); return GHO.bus && GHO.bus.st === 'wait'; }); o.bus = GHO.bus && GHO.bus.st; o.xe = ghoAt(); const ask = a => { step(60 * 9, () => G.state === 'choice'); if (G.state === 'choice') { storyChoose(a); return 1; } return 0; };
    ghoAction(); o.on = !!(MGM.on && MGM.on.bus); ask(0); step(4); o.off = [!MGM.on, dist(P.x, P.y, ...GHO_STOP) < 60, !!GHO.got.ve]; GHO.bus = { x: GHO_STOP[0], v: 0, st: 'wait', w: 20 }; put(...GHO_STOP); step(2); ghoAction(); o.asked = ask(1) + ask(0) + ask(2); step(60 * 6, () => !MGM.on); flush(); o.ve = GHO.got.ve; o.n = ghoN();
    // the book, saving, the end
    phQuick(); PH.tab = 'bi'; phRender(); o.book = [document.querySelectorAll('#phList .phRow').length, /5\/5/.test(document.getElementById('phList').textContent)]; closePhone(true); const s = JSON.parse(JSON.stringify(ghoSaveData())); ghoRestore(s); o.save = ghoN(); G.state = 'play'; o.g2 = at(GHO_WELL[0], GHO_WELL[1] + 16); const m0 = G.money; ghoAction(); step(60 * 28, () => GHO.end && !MGM.on); flush(); o.end = [GHO.end, G.money - m0]; o.g3 = at(GHO_WELL[0], GHO_WELL[1] + 16); ghoRestore(JSON.parse(JSON.stringify(ghoSaveData()))); o.end2 = GHO.end; ghoRestore({ g: 'x', e: 1 }); o.bad = [ghoN(), GHO.end]; o.nan = [P.x, P.y, P.hp].every(Number.isFinite); window.setTimeout = st; return o;
  }).catch(e => ({ fail: String(e).slice(0, 700) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  c.check('Xóm Cũ không đè lên đường, chỗ nào cũng đi bộ tới được', !r.road.length && !r.free.length && r.reach.every(Boolean), [r.road, r.free, r.reach]);
  c.check('ban ngày không có chuyện gì, ngồi ở bến chờ được đến tối', !r.day[0] && !r.day[1] && r.day[2] === 'doi1' && r.day[3] === 'gieng1' && r.wait[0], [r.day, r.wait]);
  c.check('nhà hoang: gió thổi tắt nến, thắp đủ bốn cây được tấm ảnh', r.gust === 0 && r.lit === '1111' && r.anh[0] === 1 && r.anh[1] >= 200000, [r.gust, r.lit, r.anh]);
  c.check('đốm lửa: chạy thì tắt, đi chậm tới mộ không tên', r.w0 && r.scare && r.done && r.bia === 1, [r.w0, r.scare, r.done, r.bia0, r.bia]);
  c.check('cây đa: quay đầu là về chỗ cũ, đi thẳng thì được lời hẹn', r.da === 'da' && !r.back[0] && r.back[1] && !r.back[2] && r.hen === 1, [r.da, r.back, r.hen]);
  c.check('người xin đi nhờ: đứng ven đường, lên xe, tới Xóm Cũ thì biến mất', r.gp[2] && !r.gp[3] && r.di === 'di' && r.ride && r.line >= 1 && r.gone && r.khan === 1, [r.gp, r.di, r.ride, r.line, r.gone, r.khan]);
  c.check('chuyến xe số 0: sai thì về bến, đúng ba câu được vé', r.bus === 'wait' && r.xe === 'xe' && r.on && r.off[0] && r.off[1] && !r.off[2] && r.asked === 3 && r.ve === 1, [r.bus, r.xe, r.on, r.off, r.asked, r.ve]);
  c.check('sổ tay trong điện thoại, lưu và tải lại', r.n === 5 && r.book[0] >= 7 && r.book[1] && r.save === 5, [r.n, r.book, r.save]);
  c.check('đoạn kết ở giếng: thưởng một lần, nhớ sau khi tải lại', r.g2 === 'gieng2' && r.end[0] && r.end[1] === 2000000 && r.g3 === 'gieng3' && r.end2, [r.g2, r.end, r.g3, r.end2]);
  c.check('bản lưu hỏng vẫn chạy', r.bad[0] === 0 && !r.bad[1] && r.nan, r.bad);
  c.done(g.errors); await g.browser.close();
})();
