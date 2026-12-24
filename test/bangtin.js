// The news feed on the phone: who posts about what, comments, the player's answers, save, and nothing where nobody saw.
const { openGame, checker } = require('./lib.js');
(async () => {
  const { browser, page, errors } = await openGame({}), { check, done } = checker('bangtin');
  const r = await page.evaluate(async () => {
    const R = {}, step = s => { for (let k = 0; k < s * 10; k++) tinTick(0.1); }; TIN.idle = 1e9;
    R.bad = Object.keys(TIN_K).filter(k => !TIN_K[k].t.length || TIN_K[k].t.some(t => /[{}]/.test(t.replace(/\{(cho|n|ten)\}/g, ''))));
    for (let k = peds.length - 1; k >= 0; k--) if (dist(peds[k].x, peds[k].y, P.x, P.y) < 400) peds.splice(k, 1);
    crime('punch'); R.alone = TIN.L.length; for (let k = 0; k < 3; k++) spawnPedFree(P.x + 20 + k * 6, P.y + 10); crime('gunfire'); R.shot = TIN.L.length; R.love = TIN.love; crime('gunfire'); R.twice = TIN.L.length; setStars(0);
    G.t += 60; dlyAdd('race', 1); R.race = TIN.L[0].k; R.cho = /\{|undefined/.test(TIN.L.map(q => q.t).join()); const l0 = TIN.L[0].l; step(60); R.likes = TIN.L[0].l > l0 + 5; R.cm = TIN.L[0].c.length;
    G.t += 60; tinLook(); STORY.done++; step(1.2); R.story = TIN.L[0].k; STORY.done--; TIN.was = null; R.un = TIN.un;
    TIN.idle = 0.5; G.t += 600; const n = TIN.L.length; step(1.2); R.idle = TIN.L.length === n + 1 && !TIN.L[0].me; TIN.idle = 1e9;
    PH.un = 0; for (const m of PH.msg) m.n = 0; phQuick(); R.tab = PH.tab; const L = $('phList'), posts = () => L.querySelectorAll('.tin'); R.shown = posts().length; R.read = TIN.un;
    const i = TIN.L.findIndex(q => q.k.startsWith('gunfire')); posts()[i].querySelectorAll('.tinR button')[0].click(); R.like = TIN.L[i].lk; posts()[i].querySelectorAll('.tinR button')[1].click(); const v = TIN.love, b = posts()[i].querySelectorAll('.tinR')[1].querySelectorAll('button'); R.opts = b.length; b[0].click(); R.sorry = TIN.love > v; R.me = TIN.L[i].c.some(c => c[0] === 'Anh') && TIN.L[i].c[TIN.L[i].c.length - 1][0] === TIN.L[i].w; R.once = posts()[i].querySelectorAll('.tinR').length;
    closePhone(true); G.t += 700; tinPost('gunfire'); const w0 = TIN.L.length; tinPost('villa'); R.wait = TIN.wait.length === 1 && TIN.L.length === w0; G.t += 30; step(1.2); R.later = TIN.L[0].k.startsWith('villa') && !TIN.wait.length; for (const q of TIN.L) q.n = 0; const s = JSON.parse(JSON.stringify(tinSaveData())), a = TIN.L.map(q => q.t).join(), lv = Math.round(TIN.love); tinRestore(null); R.empty = TIN.L.length; tinRestore(s); R.back = TIN.L.map(q => q.t).join() === a && TIN.love === lv; tinRestore({ l: [1, 'x', [], [0, 0, 0, 'chữ']], v: 'z' }); R.junk = TIN.L.length === 1 && TIN.love === -100 || TIN.love === 0; R.size = JSON.stringify(s).length; return R;
  });
  check('mọi bài có lời đủ chỗ', !r.bad.length, r.bad); check('không ai thấy thì không ai đăng', r.alone === 0); check('nổ súng giữa phố: có bài, phố bớt quý', r.shot === 1 && r.love < 0, r.love); check('không đăng dồn', r.twice === 1);
  check('thắng đua có bài', r.race.startsWith('race')); check('không sót chỗ trống trong bài', !r.cho); check('tim và bình luận tăng dần', r.likes && r.cm >= 2, r.cm); check('xong nhiệm vụ truyện có bài', r.story.startsWith('story')); check('lúc rảnh người dân kể chuyện mình', r.idle);
  check('mở điện thoại thấy ngay bảng tin', r.tab === 'tt' && r.shown >= 4 && r.un > 0 && r.read === 0, r); check('thả tim, trả lời', r.like === 1 && r.opts === 2 && r.sorry && r.me && r.once === 1); check('chuyện lớn xảy ra liền nhau thì đăng sau, không mất', r.wait && r.later); check('lưu và mở lại', r.empty === 0 && r.back, r.size); check('bản lưu hỏng không làm sập', r.junk);
  await browser.close(); done(errors);
})();
