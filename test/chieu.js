// The effects of Eteru VFX (3z4-chieudata.js, 3z5-chieu.js): loaded when asked, drawn, freed; names and prices of all of them; uses in the city
const { openGame, checker } = require('./lib.js');
(async () => {
  const g = await openGame(), p = g.page, T = checker('chieu'), ok = (c, t) => T.check(t, !!c);
  await p.evaluate(() => { CHEAT.god = true; G.mission = null; chvWarm([953, 705]); });
  await p.waitForFunction(() => { G.t += 0.03; render(); return CHV.ok && [953, 705].every(k => (CHV.pool.get(k) || []).some(m => m.ready)); }, null, { timeout: 60000, polling: 100 });
  const R = await p.evaluate(() => {
    const o = {}, step = n => { for (let i = 0; i < n; i++) { update(0.05, 0.05); render(); } }; o.n = ETERU.effects.length;
    let bad = [], names = new Set(); for (const e of ETERU.effects) { const q = phepOf(e.id); if (!q || !q.n || /undefined|Dị Thuật/.test(q.n) || !(q.price > 0) || !(q.m > 0) || q.m > 100 || !(q.R > 0)) bad.push(e.id + ' ' + e.kind); names.add(q.n); } o.bad = bad; o.names = names.size;
    const q = chvPlay(953, P.x + 60, P.y, { k: 1 }); step(6); o.live = CHV.L.includes(q) && q.t > 0.1; step(70); o.end = q.end && !CHV.L.includes(q);
    for (let i = 0; i < 40; i++) chvPlay(705, P.x + i * 5, P.y, {}); step(1); o.max = CHV.L.length <= chvMax(); step(90); o.left = CHV.L.filter(q => q.id === 705 && q.m.ready).length; o.err = CHV.err || null;
    TNC_FX.warm = true; const w = window.LOWEND; TNC_FX.cd = {}; const n0 = TNC_FX.n; phoHeal(705); o.city = TNC_FX.n - n0; phoHeal(705); o.wait = TNC_FX.n - n0; return o;
  });
  ok(R.n === 5064, 'đủ 5.064 hiệu ứng: ' + R.n); ok(!R.bad.length && R.names === 5064, 'cái nào cũng có tên tiếng Việt, giá, linh lực: ' + R.bad.slice(0, 5)); ok(R.live && R.end, 'hiện ra rồi tự hết'); ok(R.max && !R.left, 'không quá số chỗ, hết thì trả chỗ: ' + R.left); ok(!R.err, 'không lỗi khi vẽ: ' + R.err); ok(R.city === 1 && R.wait === 1, 'hiệu ứng ngoài phố không dồn dập');
  ok(!g.errors.length, 'không lỗi: ' + g.errors.slice(0, 2)); await g.browser.close(); T.done();
})().catch(e => { console.log('LỖI', e.message.slice(0, 600)); process.exit(1); });
