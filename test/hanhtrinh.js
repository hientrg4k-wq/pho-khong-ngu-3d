// The journey (6zzy-hanhtrinh.js): the next goal always shown, the debt, what is locked, the end of a chapter, saves.
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('hanhtrinh'); const g = await openGame(), p = g.page;
  const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); } }, n);
  const all = await p.evaluate(() => { const bad = [], ids = new Set(); for (const C of HT_CH) for (const q of C.L) { if (ids.has(q.id)) bad.push('trùng ' + q.id); ids.add(q.id); const v = q.v(); if (!Number.isFinite(+v)) bad.push(q.id + ' v=' + v); if (q.at) { const a = q.at(); if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) bad.push(q.id + ' at'); } if (!q.at && !q.go && !q.w) bad.push(q.id + ' w'); } return { bad, n: ids.size, debt: HT_DEBT.reduce((a, b) => a + b, 0) }; });
  c.check('mọi mục tiêu đều đo được và chỉ được đường', !all.bad.length && all.n > 25 && all.debt === 5000000, all);
  const lk = await p.evaluate(() => { const f = HT.free, r = { open: CAR_SHOP.filter(i => htShopLock('car', i)).length }; HT.free = false; HT.ch = 0; r.bike0 = CAR_SHOP.filter(i => !htShopLock('car', i)).map(i => i.type); r.gun0 = GUN_SHOP.filter(i => htShopLock('gun', i)).length; const it = CAR_SHOP.find(i => i.type === 'sport'); G.money = 1e8; const m0 = G.money, S = SHOPS.find(s => s.kind === 'car'); r.no = buyCar(S, CAR_SHOP.indexOf(it)) === null && G.money === m0; HT.ch = 3; r.left3 = CAR_SHOP.filter(i => htShopLock('car', i)).length + GUN_SHOP.filter(i => htShopLock('gun', i)).length; HT.ch = 0; HT.free = f; return r; });
  c.check('khóa: đầu game chỉ bán xe máy, xong chặng 3 mở hết', lk.open === 0 && lk.bike0.length > 0 && lk.bike0.every(t => t === 'moto') && lk.gun0 > 0 && lk.left3 === 0 && lk.no, lk);
  const eco = await p.evaluate(() => ({ car: Math.min(...CAR_SHOP.map(i => i.price)), max: Math.max(...CAR_SHOP.map(i => i.price)), villa: Math.min(...KM.villas.filter(V => V.bt).map(V => V.bt.price)) }));
  c.check('giá: xe rẻ nhất vài việc là đủ, biệt thự là việc lớn', eco.car >= 100000 && eco.car <= 400000 && eco.max >= 2000000 && eco.villa >= 3000000, eco);
  // the debt
  const d = await p.evaluate(() => { HT.free = false; HT.md = 2; HT.thug = 1; G.money = 100000; const r = { a: htPayDebt() }; G.money = 400000; r.b = htPayDebt(); r.m = G.money; r.debt = HT.debt; r.ok = HT.ok.no0; return r; });
  c.check('trả nợ: thiếu tiền thì không, đủ thì trừ đúng đợt', d.a === false && d.b === true && d.m === 100000 && d.debt === 4700000 && d.ok === 1, d);
  const th = await p.evaluate(() => { G.money = 1000000; HT.thugT = 479.8; HT.quiet = false; P.x = START.x; P.y = START.y + 26; for (let i = 0; i < 90 && !HT.crew; i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); } const n = HT.crew ? HT.crew.members.length : 0; htPayDebt(); return { n, gone: HT.crew === null, debt: HT.debt }; });
  c.check('có tiền mà không trả lâu: người đòi nợ tới; trả thì đi', th.n === 3 && th.gone && th.debt === 3900000, th);
  // the box and the screen
  await step(20); const ui = await p.evaluate(() => { const b = HT.el; const r = { vis: !b.hidden, t: b.textContent }; b.click(); r.st = G.state; r.scr = !document.getElementById('htScreen').hidden; r.rows = document.querySelectorAll('#htList .dlR').length; r.ch = document.querySelectorAll('#htList .htC').length; return r; });
  c.check('ô ở góc màn hình, bấm vào mở HÀNH TRÌNH', ui.vis && ui.st === 'pause' && ui.scr && ui.rows === 7 && ui.ch === 5, ui);
  await p.evaluate(() => closeHt()); await p.keyboard.press('h'); const k1 = await p.evaluate(() => !document.getElementById('htScreen').hidden); await p.keyboard.press('h'); const k2 = await p.evaluate(() => [document.getElementById('htScreen').hidden, G.state]);
  c.check('phím H mở và đóng', k1 && k2[0] && k2[1] === 'play', { k1, k2 });
  // the horn: B held while driving; on foot B does not honk
  const horn = await p.evaluate(() => { const v = makeVehicle('sedan', P.x + 20, P.y, 0, { role: 'player' }); IN.keys.clear(); IN.keys.add('b'); const foot = readControls().horn; enterCar(v); const car = readControls().horn; update(1 / 30, 1 / 30); const on = v.hornOn; IN.keys.clear(); update(1 / 30, 1 / 30); const off = v.hornOn; exitCar(true); removeVehicle(vehicles.indexOf(v)); return { foot, car, on, off }; });
  c.check('phím B khi lái là bóp còi', !horn.foot && horn.car && horn.on && !horn.off, horn);
  // prices are in đồng, not in thousands
  const low = await p.evaluate(() => Math.min(...Object.values(STORE_PRICE))); c.check('giá ở cửa hàng tính bằng đồng', low >= 5000, low);
  // a chapter ends
  const w = await p.evaluate(() => { HT.ch = 0; HT.noFilm = true; G.stars = 0; for (const q of HT_CH[0].L) HT.ok[q.id] = 1; const m0 = G.money; for (let i = 0; i < 120 && HT.ch === 0; i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); } return { ch: HT.ch, d: G.money - m0, id: htNow().id, t: htTitle(), aut: htLock(1) }; });
  c.check('xong hết mục tiêu: sang chặng 2, có thưởng, mở khóa', w.ch === 1 && w.d >= 150000 && w.t === 'KẺ NỢ NẦN' && w.aut === '', w);
  const w2 = await p.evaluate(() => { for (const q of HT_CH[1].L) HT.ok[q.id] = 1; const n0 = vehicles.filter(v => v.owned).length; HT.noFilm = false; for (let i = 0; i < 400 && (HT.ch === 1 || CUT.on); i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); } return { ch: HT.ch, car: vehicles.filter(v => v.owned).length - n0, cut: CUT.on, st: G.state }; });
  c.check('xong chặng 2: cảnh mừng, được tặng xe', w2.ch === 2 && w2.car === 1 && !w2.cut && w2.st === 'play', w2);
  const pr = await p.evaluate(() => { const a = skPrice(100000); HT.ch = 4; const b = skPrice(100000); HT.ch = 2; return [a, b]; }); c.check('Ông Chủ mua rẻ hơn 10%', pr[1] < pr[0] && Math.abs(pr[1] / pr[0] - 0.9) < 0.01, pr);
  // saves
  const sv = await p.evaluate(() => { const a = JSON.stringify(htSaveData()); htRestore(JSON.parse(a), true); const b = JSON.stringify(htSaveData()); htRestore({ ch: 99, ok: 'x', c: { a: 'NaN', b: 3 }, debt: -5, sg: null, pin: 7 }, true); const bad = [HT.ch, HT.debt, Object.keys(HT.c).length, HT.pin]; htRestore(null, true); const old = { free: HT.free, md: HT.md, thug: HT.thug, late: HT.late }; for (let i = 0; i < 40; i++) hudUpdate(1 / 30); old.after = HT.late; htRestore(null, false); return { same: a === b, bad, old }; });
  c.check('lưu và tải đúng; save cũ: cửa hàng mở hết, không bị đòi nợ', sv.same && sv.bad[0] === 5 && sv.bad[1] === 0 && sv.bad[2] === 1 && sv.bad[3] === '' && sv.old.free && sv.old.md === 2 && sv.old.thug === 0 && sv.old.late === 1 && sv.old.after === 0, sv);
  c.done(g.errors); await g.browser.close();
})();
