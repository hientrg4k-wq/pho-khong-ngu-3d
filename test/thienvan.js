// The sky's great events (6zzz6-thienvan.js) and the creatures of the stormy nights (6zzz7-thanthu.js)
const { openGame, checker } = require('./lib.js');
(async () => {
  const g = await openGame(), p = g.page, T = checker('thienvan'), ok = (c, t) => T.check(t, !!c);
  const R = await p.evaluate(() => {
    const o = {}, step = (n, d = 0.05) => { for (let i = 0; i < n; i++) { R3.dt = d; tvTick(d); tvBodies(G.clock / 60 % 24); update(d, d); updateCamera(d); } };
    CHEAT.god = true; WEATHER.lock = null; WEATHER.pick = 'auto'; SEASON.lock = 'thu';
    // 1. the calendar: the same twice, everything comes by, moon events on the right moon
    const seen = {}; let same = true, moonOk = true; for (let n = 0; n < 160; n++) { const a = tvnPlan(n); if (a.join() !== tvnPlan(n).join()) same = false; for (const k of a) { seen[k] = (seen[k] || 0) + 1; if ((k === 'sieutrang' || k === 'nguyetthuc') && n % TV_MONTH !== 4) moonOk = false; } } o.same = same; o.moonOk = moonOk; o.miss = TVN_O.filter(k => !seen[k]); o.storm = seen.giong || 0;
    // 2. nothing starts while the clock is locked or a story mission runs
    o.locked = (step(3), TVN.live.length); G.clockLock = null; const m0 = G.mission; G.mission = { id: 'story', nv: 1, stage: 'x', time: 0 }; o.story = tvnOpen('saochoi'); G.mission = m0;
    // 3. every one opened by hand shows, draws without errors and cleans up
    const st = { saobang: () => TV.met.length, saochoi: () => TV.com, nguyetthuc: () => TV.lun, sieutrang: () => TV.sup, nhatthuc: () => TV.ec, cucquang: () => TV.aur, hanhtinh: () => TV.dots.length, haoquang: () => TV.halo, ngusac: () => TV.iri, caulua: () => TV.met.length }; o.bad = []; o.err = []; o.left = []; o.time = [];
    CAM.mode = 3; TVN.on = false; for (const k of TVN_O) {   // (TVN.on = false: nothing else may start by itself meanwhile)
     
      if (!tvnOpen(k)) { o.bad.push(k + ' không mở'); continue; } const h = tvnHour(), w = TVN_K[k].w; if (!tvnIn(w, h)) o.time.push(k + ' ' + h.toFixed(2)); step(20); const L = TVN.live[0]; if (L && !TVN_K[k].now) L.t = L.T * 0.5; step(k === 'caulua' ? 2 : 30); if (!(st[k]() > 0)) o.bad.push(k); render(); const e = gl.getError(); if (e) o.err.push(k + ' ' + e); if (L) L.t = L.T - 0.01; step(3); TV.met.length = 0; if (TVN.live.length || k !== 'saobang' && k !== 'caulua' && st[k]() > 0) o.left.push(k);
    } o.near = TV.near; o.ok = TV.ok; TVN.on = true;
    // 4. looking at it writes it down, all ten bring the prize, saved and read back
    const xp = SKL.xp + SKL.lv * 1e5; tvnOpen('saochoi'); step(120); o.gaze = [+CAM.pitch.toFixed(2), TVN.seen.saochoi || 0]; const d = tvnDir('saochoi'), v = R3.fwd; setupMatrices(); o.dot = +v3d(d, R3.fwd).toFixed(2); const m = G.money; for (const k of TVN_O) tvnSeen(k); o.prize = G.money - m; const s = JSON.parse(JSON.stringify(saveData())); o.save = s.tv.s.length; tvnRestore(null); o.empty = Object.keys(TVN.seen).length; tvnRestore(s.tv); o.back = Object.keys(TVN.seen).length + ' ' + TVN.all;
    // 5. by itself on its night, with a clear sky; the clock slows down meanwhile
    tvnStopAll(); let n = 0; while (!tvnPlan(n).includes('saochoi')) n++; TVN.past = {}; TVN.gz = null; tvnSkip(19.6); TVN.pn = tvnN(); TVN.pl = ['saochoi']; G.cloud = 0; G.fog = 0; step(6); o.auto = TVN.live.map(L => L.k).join(); o.wx = weatherKind();
    tvnStopAll(); TVN.past = {}; TVN.pl = ['nhatthuc']; tvnOpen('nhatthuc'); const c0 = G.clock, s0 = HOMES.skip; step(60); o.slow = HOMES.skip < s0;
    // 6. how far up one can look
    tvnStopAll(); const up = []; for (const q of [0, 1, 3]) { CAM.mode = q; CAM.pitch = -3; camLook(0, 0); updateCamera(0.05); up.push(+CAM.pitch.toFixed(2)); } o.up = up;
    // 7. people in the street stop and look
    CAM.mode = 0; tvnOpen('saobang'); for (let i = 0; i < 6; i++) { const q = spawnPedFree(P.x + 20 + i * 9, P.y + 14); if (q) q.state = 'walk'; } let sky = 0; for (let i = 0; i < 160; i++) { step(1); sky = Math.max(sky, peds.filter(q => q.act === 'sky').length); } o.sky = sky; render(); o.gl = gl.getError(); tvnStopAll(); return o;
  });
  console.log(JSON.stringify(R));
  ok(R.same && R.moonOk && !R.miss.length && R.storm > 5, 'lịch bầu trời: ngày nào cũng tính ra như nhau, đủ 10 hiện tượng, trăng đúng tuần');
  ok(R.locked === 0 && R.story === false, 'không chen vào lúc khóa giờ hay đang làm nhiệm vụ truyện');
  ok(!R.bad.length && !R.time.length && R.ok, 'mở tay: hiện tượng nào cũng hiện, đúng giờ (' + R.bad.concat(R.time).join(', ') + ')');
  ok(!R.err.length && !R.left.length && R.near === 1, 'vẽ không lỗi, xong thì trời trở lại bình thường (' + R.err.concat(R.left).join(', ') + ')');
  ok(R.gaze[0] < -0.4 && R.dot > 0.9 && R.gaze[1] === 1, 'mắt tự ngước lên đúng chỗ và được ghi vào sổ');
  ok(R.prize === 500000 && R.save === 10 && R.empty === 0 && R.back === '10 1', 'ngắm đủ thì có thưởng, lưu và đọc lại đúng');
  ok(R.auto === 'saochoi' && R.wx === 'clear' && R.slow, 'tự hiện theo lịch, trời quang, đồng hồ chạy chậm lại');
  ok(R.up[0] <= -0.95 && R.up[1] <= -0.95 && R.up[2] <= -1.25, 'ngẩng lên nhìn trời được ở mọi góc nhìn ' + R.up);
  ok(R.sky > 0 && R.gl === 0, 'người đi đường dừng lại ngắm (' + R.sky + ')');
  ok(!g.errors.length, 'không có lỗi trang ' + g.errors.slice(0, 2).join(' | '));
  T.done(g.errors); await g.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
