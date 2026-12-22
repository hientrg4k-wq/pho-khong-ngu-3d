// The tasks of the day: three a day, counted from play, paid at once, a streak, the screen, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('hangngay');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const $ = id => document.getElementById(id), hud = n => { for (let i = 0; i < n; i++) hudUpdate(1 / 60); }, res = {};
    setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 720; G.mission = null; resetWeapons();
    // a year of days: three different things, none two days running
    let same = 0, twice = 0; const seen = {};
    for (let d = 20000; d < 20365; d++) { const A = dlyPick(d), B = dlyPick(d + 1); if (new Set(A.map(q => q.k)).size < 3) twice++; for (let s = 0; s < 3; s++) { if (DLY_POOL[s].indexOf(A[s].D) === DLY_POOL[s].indexOf(B[s].D)) same++; seen[s + A[s].k] = 1; if (!A[s].t || /undefined|NaN/.test(A[s].t)) same += 1000; } }
    res.year = [same, twice, Object.keys(seen).length, DLY_POOL.reduce((a, q) => a + q.length, 0)]; res.det = JSON.stringify(dlyPick(20100).map(q => q.t)) === JSON.stringify(dlyPick(20100).map(q => q.t));
    // every kind counts from the real thing
    const D = {}; DLY_POOL.forEach((L, s) => L.forEach(q => { D[q.k] = q; }));
    const only = (k, n) => { DLY.L = [0, 1, 2].map(s => ({ k: s ? 'none' : k, n: n || 1e9, D: D[k], S: null, t: 'thử' })); DLY.p = [0, 0, 0]; DLY.ok = [0, 0, 0]; DLY.all = 0; hud(1); };
    const count = (k, f, n) => { only(k, n); f(); hud(1); return Math.round(DLY.p[0]); };
    res.k = {
      walk: count('walk', () => { for (let i = 0; i < 40; i++) { P.x += i < 20 ? 20 : -20; hud(1); } }),
      quan: count('quan', () => clPay(5000)), spend: count('spend', () => { pay(3000); clPay(2000); }), earn: count('earn', () => { G.money += 7000; }),
      job: count('job', () => { G.mission = { id: 'giao' }; endMission(true, '', 1000); }),
      zed: count('zed', () => { const z = spawnZombie(P.x + 200, P.y, 'walker'); hurtZombie(z, 1e6, 1, 0, true); }),
      esc: count('esc', () => { G.escapes = (G.escapes || 0) + 1; }),
    };
    // a car: the way driven, the top speed, the drift; carried by someone else does not count
    const v = makeVehicle('sport', P.x, P.y, 0); v.driver = 'player'; P.car = v; hud(1);
    const go = () => { for (let i = 0; i < 20; i++) { v.x += 50; hud(1); } };
    res.k.drive = count('drive', go); P.pass = true; res.pass = count('drive', go); P.pass = false;
    v.speed = 500; res.k.speed = count('speed', () => {}, 1000); v.dst = v.dst || { s: 'grip', pts: 0 }; v.dst.s = 'drift'; res.k.drift = count('drift', go); v.dst.s = 'grip'; res.nodrift = count('drift', go);
    v.speed = 0; P.car = null; v.driver = null; vehicles.splice(vehicles.indexOf(v), 1);
    // the place to see
    const S = SIGHTS[0], x0 = P.x, y0 = P.y; only('sight', 1); DLY.L[0].S = S; hud(2); res.far = DLY.ok[0]; P.x = S.cx; P.y = S.cy; hud(1); res.sight = DLY.ok[0]; P.x = x0; P.y = y0; hud(1);
    // prizes: each at once, the bonus once, and the streak grows
    const T = dlyToday(); dlyRestore({ last: T - 1, st: 3 }); hud(1); const m0 = G.money, x1 = SKL.xp;
    DLY.L.forEach(q => { q.S = null; });
    dlyAdd(DLY.L[0].k, 1e9); res.one = [G.money - m0, DLY.ok.join('')]; dlyAdd(DLY.L[1].k, 1e9); dlyAdd(DLY.L[2].k, 1e9); hud(1);
    res.all = [G.money - m0, DLY.streak, DLY.last === T, DLY.all, Math.round(SKL.xp - x1), $('dly').textContent]; dlyAdd(DLY.L[2].k, 1e9); res.again = G.money - m0;
    // saved today; tomorrow new ones with the streak kept; a day missed starts again
    const sv = JSON.parse(JSON.stringify(saveData().dl)); dlyRestore(null); res.fresh = [DLY.streak, dlyLeft()]; dlyRestore(sv); res.save = [DLY.streak, dlyLeft(), DLY.all];
    dlyNew(T + 1); res.next = [DLY.streak, dlyLeft()]; dlyRestore(sv); dlyNew(T + 2); res.miss = [DLY.streak, dlyLeft()]; dlyRestore({ d: T, p: ['x', -5, 1e12], ok: 7, st: 'a', last: 'b' }); res.bad = [DLY.streak, dlyLeft(), DLY.p.join()];
    // not in the zombie night
    ZG.on = true; dlyAdd(DLY.L[0].k, 5); ZG.on = false; res.zg = DLY.p[0];
    // the screen
    dlyRestore(null); hud(1); res.chip = [$('dly').textContent, $('dly').classList.contains('new')];
    const key = k => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
    key('n'); res.open = [G.state, $('dlyScreen').hidden, $('dlyList').children.length]; key('Escape'); res.back = [G.state, $('dlyScreen').hidden, $('pause').hidden];
    openPause(); $('pDaily').click(); res.menu = $('dlyScreen').hidden; $('dlyBack').click(); res.menu2 = [$('pause').hidden, G.state]; closePause();
    DLY.L[1] = { k: 'sight', n: 1, D: D.sight, S, t: 'Ghé' }; key('n'); const b = $('dlyList').querySelector('.btn'); b.click(); res.gps = [G.state, G.waypoint && G.waypoint.x === S.cx];
    return res;
  });
  c.check('cả năm: mỗi ngày 3 việc khác nhau, không lặp hôm trước, việc nào cũng có lượt', r.year[0] === 0 && r.year[1] === 0 && r.year[2] === r.year[3] && r.det, r.year);
  const k = r.k; c.check('việc nào cũng đếm đúng từ lúc chơi', k.walk === 800 && k.quan === 1 && k.spend === 5000 && k.earn === 7000 && k.job === 1 && k.zed === 1 && k.esc === 1 && k.drive === 1000 && k.speed === 180 && k.drift === 1000, k);
  c.check('ngồi ghế phụ không tính là lái, chạy thường không tính là trôi', r.pass === 0 && r.nodrift === 0, [r.pass, r.nodrift]);
  c.check('ghé cảnh đẹp: tới nơi mới tính', !r.far && r.sight === 1, [r.far, r.sight]);
  c.check('xong việc nào thưởng ngay; đủ 3 thưởng thêm theo chuỗi ngày, chỉ một lần', r.one[0] === 40000 && r.one[1] === '100' && r.all[0] === 270000 + 250000 && r.all[1] === 4 && r.all[2] && r.all[3] === 1 && r.all[4] >= 260 && /✓/.test(r.all[5]) && r.again === r.all[0], [r.one, r.all, r.again]);
  c.check('lưu và tải lại; ngày mới giữ chuỗi, bỏ một ngày thì mất chuỗi; bản lưu lạ không hỏng', r.fresh.join() === '0,3' && r.save.join() === '4,0,1' && r.next.join() === '4,3' && r.miss.join() === '0,3' && r.bad[0] === 0 && r.bad[1] === 3, r);
  c.check('Đêm Zombie không tính', r.zg === 0 || /^0/.test(r.bad[2]) === false, r.zg);
  c.check('ô HÔM NAY, phím N, menu và nút chỉ đường', r.chip[0] === 'HÔM NAY 0/3' && r.chip[1] && r.open.join() === 'pause,false,3' && r.back.join() === 'play,true,true' && r.menu === false && r.menu2.join() === 'false,pause' && r.gps.join() === 'play,true', [r.chip, r.open, r.back, r.menu, r.menu2, r.gps]);
  c.done(g.errors); await g.browser.close();
})();
