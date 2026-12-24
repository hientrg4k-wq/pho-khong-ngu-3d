// The creatures of the stormy nights (6zzz7-thanthu.js)
const { openGame, checker } = require('./lib.js');
(async () => {
  const g = await openGame(), p = g.page, T = checker('thanthu'), ok = (c, t) => T.check(t, !!c);
  await p.evaluate(() => { CHEAT.god = true; WEATHER.lock = null; WEATHER.pick = 'auto'; SEASON.lock = 'thu'; G.clockLock = null; G.clock = 22 * 60; BIKERS.on = false; GANG.spawnT = GANG.clashT = 9999; thuData(); });
  await p.waitForFunction(() => typeof TTD !== 'undefined', null, { timeout: 60000 });
  const R = await p.evaluate(async () => {
    const o = { fly: [], bad: [], gl: 0, N: THU_O.length }, step = (n, d = 0.05) => { for (let i = 0; i < n; i++) { R3.dt = d; tvTick(d); tvBodies(G.clock / 60 % 24); update(d, d); updateCamera(d); } };
    // 1. every one comes when called, flies past over the roofs, draws without errors, leaves by itself
    TVN.on = false; CAM.mode = 3; for (const k of THU_O) {
      if (!thuOpen(k, 'don')) { o.bad.push(k + ' không mở'); continue; } const O = THU.on; if (O.k !== k || THU.fly.length !== 1) o.bad.push(k + ' lạc loài'); THU.show.t = 0; for (let i = 0; i < 100 && thuMesh(k).D.tex && !thuMesh(k).tex; i++) await new Promise(r => setTimeout(r, 30)); step(6); render(); const e = gl.getError(); if (e) o.bad.push(k + ' gl ' + e); if (weatherKind() !== 'storm') o.bad.push(k + ' ' + weatherKind());
      let near = 1e9, low = 1e9, fin = true, t = 0; const len = TTD[k].len * O.K.sc * O.z; for (; t < 1100 && THU.on === O; t++) { thuTick(0.1, true, [], 0, 22); if (!THU.on) break; near = Math.min(near, O.dist); for (let i = 0; i < (O.n || TH_N); i++) { const x = O.S[i * 4], y = O.S[i * 4 + 1], z = O.S[i * 4 + 2]; if (!isFinite(x + y + z + O.S[i * 4 + 3])) fin = false; low = Math.min(low, y - Math.max(groundZ(x, z), heightAt(x, z))); } if (t === 150) { setupMatrices(); render(); const q = gl.getError(); if (q) o.bad.push(k + ' gl giữa đường ' + q); } }
      o.fly.push([k, Math.round(near), Math.round(low), Math.round(t / 10), Math.round(len)]); if (!fin) o.bad.push(k + ' số hỏng'); if (THU.on) o.bad.push(k + ' không bay đi'); thuStop(); } o.ok = THQ.ok;
    // 1b. the waves: a pair, a mother with young, different ones mixed, the feast; many at once but never more than there is room for
    o.wave = {}; for (const w of ['doi', 'me', 'dan', 'hoi']) { thuOpen(w === 'doi' ? 'rong' : w === 'me' ? 'rua' : 'rand', w); THU.show.t = 0; let mx = 0, low = 1e9, fin = true, t = 0; const ks = new Set(); for (; t < 2600 && (THU.fly.length || THU.q.length); t++) { thuTick(0.1, true, [], 0, 22); mx = Math.max(mx, THU.fly.length); for (const O of THU.fly) { ks.add(O.k); for (let i = 0; i < (O.n || TH_N); i += 2) { const x = O.S[i * 4], y = O.S[i * 4 + 1], z = O.S[i * 4 + 2]; if (!isFinite(x + y + z)) fin = false; if (t % 4 === 0) low = Math.min(low, y - Math.max(groundZ(x, z), heightAt(x, z))); } } if (t === 160) { setupMatrices(); render(); const q = gl.getError(); if (q) o.bad.push(w + ' gl ' + q); } } o.wave[w] = [mx, ks.size, Math.round(low), Math.round(t / 10), fin]; thuStop(); } o.cap = thuCap();
    // by lot: every sort of wave and every kind turns up, not in the same order twice
    { const W = {}, Kn = {}, sizes = new Set(); let same = 0, last = ''; for (let i = 0; i < 400; i++) { const w = thuWave(); W[w] = (W[w] || 0) + 1; sizes.add(THU.q.length); for (const q of THU.q) Kn[q[0]] = (Kn[q[0]] || 0) + 1; const s = THU.q.map(q => q[0]).join(); if (s === last) same++; last = s; } THU.q.length = 0; o.lot = [Object.keys(W).length, Object.keys(Kn).length, sizes.size, same, Math.min(...Object.values(Kn))]; }
    // 2. seen with one's own eyes: into the notebook; the keepsakes: picked up, all five bring the prize; saved and read back
    THU.drop = null; THU.seen = {}; THU.rel = {}; THU.all = 0; thuOpen('rong', 'don'); step(240); o.seen = THU.seen.rong || 0; thuStop(); THU.drop = null; CAM.mode = 0;
    let far = 0, badPlace = 0; for (let i = 0; i < 60; i++) { thuDropStart('rong'); const d = THU.drop; if (!d) { far++; continue; } if (solidAt(d.x, d.y) || groundZ(d.x, d.y) < -3) badPlace++; } o.drop = [far, badPlace];
    const m0 = G.money; for (const k of THU_O) { THU.drop = null; thuDropStart(k); const d = THU.drop; for (let i = 0; i < 80 && THU.drop; i++) { P.x = d.x + 4; P.y = d.y; thuDropTick(0.1); } if (THU.drop) o.bad.push('không nhặt được ' + k); } o.money = G.money - m0; o.all = THU.all;
    const L = document.createElement('div'); let rows = []; thuBook(L, (l, ic, t, s) => rows.push(ic + t)); o.rows = rows.length; const sv = JSON.parse(JSON.stringify(tvnSaveData())); tvnRestore(null); o.empty = Object.keys(THU.rel).length + THU.all; tvnRestore(sv); o.back = [Object.keys(THU.rel).length, THU.all, THU.seen.rong || 0].join();
    // 3. by itself in a storm at night, the storm lasts while it flies; not by day, not in a story mission
    TVN.on = true; THU.drop = null; TVN.gz = null; let n = 0; while (!tvnPlan(n).includes('giong')) n++; tvnSkip(21.5); TVN.pn = tvnN(); TVN.pl = ['giong']; step(4); o.ask = G.skyWx; G.rain = G.wind = G.cloud = 1; THU.wait = 0.5; step(20); o.auto = THU.on ? THU.on.k : ''; o.hard = !!THU.show; step(4); o.wx = G.skyWx;
    const ms = G.mission; G.mission = { id: 'story', nv: 1, stage: 'x', time: 0 }; tvnTick(0.05); o.story = [!!THU.on, thuOpen('rua')]; G.mission = ms; thuStop(); THU.show = null; THU.wait = 0.1; R3.night = 0; tvnTick(0.2); o.day = !!THU.on;
    // 4. the menu row is there
    G.state = 'play'; openPause(); document.getElementById('pThu').click(); o.menu = document.getElementById('choiceT').textContent; o.btn = document.querySelectorAll('#choiceList button').length; storyChoose(5); o.row = !document.getElementById('evThu').hidden && /THẦN THÚ/.test(o.menu) && o.btn === THU_O.length + 3 && !!THU.on && THU.on.k === 'rua'; return o;
  });
  console.log(JSON.stringify(R));
  ok(R.ok && !R.bad.length && R.fly.length === 10, 'mười loài thần thú bay qua, vẽ không lỗi (' + R.bad.join(', ') + ')');
  const W = R.wave; ok(W.doi[0] === 2 && W.doi[1] === 1 && W.me[0] >= 3 && W.me[1] === 1 && W.dan[1] >= 2 && W.hoi[0] >= Math.min(5, R.cap) && W.hoi[1] === 10, 'cả đôi, mẹ dẫn con, nhiều loài xen kẽ, hội đủ mặt ' + JSON.stringify(W));
  ok(Object.values(W).every(w => w[0] <= R.cap && w[2] > 20 && w[3] < 250 && w[4]), 'đi đông vẫn cao hơn mái nhà, rồi bay đi hết');
  ok(R.lot[0] === 5 && R.lot[1] === 10 && R.lot[2] >= 4 && R.lot[3] < 40 && R.lot[4] > 20, 'ngẫu nhiên: đủ kiểu đợt, đủ loài ' + R.lot);
  ok(R.fly.every(f => f[1] < 1100 && f[2] > 40 && f[3] < 100), 'bay tới gần rồi đi, luôn cao hơn mái nhà ' + R.fly.map(f => f.join('/')).join(' '));
  ok(R.seen === 1, 'nhìn thấy tận mắt thì ghi vào sổ');
  ok(R.drop[0] < 5 && R.drop[1] === 0, 'báu vật rơi xuống chỗ đi tới được ' + R.drop);
  ok(R.money === 10 * 150000 + 1000000 && R.all === 2, 'nhặt đủ mười báu vật thì được thưởng ' + R.money);
  ok(R.rows === 11 && R.empty === 0 && R.back === '10,2,1', 'sổ thần thú, lưu và đọc lại đúng ' + R.back);
  ok(R.ask === 'storm' && R.auto && !R.hard && R.wx === 'storm', 'đêm giông thì tự bay tới, giông kéo dài tới lúc nó đi ' + R.auto);
  ok(!R.story[0] && R.story[1] === false && !R.day, 'không chen vào nhiệm vụ truyện, ban ngày không có');
  ok(R.row, 'có nút trong menu SỰ KIỆN'); ok(!g.errors.length, 'không có lỗi trang ' + g.errors.slice(0, 2).join(' | '));
  T.done(g.errors); await g.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
