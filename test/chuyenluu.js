// Moving a save to another device: the code (pack, read, damage), merging two saves, the screens, the way back.
const { openGame, checker } = require('./lib.js');
(async () => {
  const { browser, page, errors } = await openGame({}), { check, done } = checker('chuyenluu');
  const r = await page.evaluate(async () => {
    const R = {}; G.money = 777000; G.lixi = new Set([1, 5]); G.done = 9; SKL.xp = 900; SKL.lv = lvOf(900); G.garage = [garageClean({ type: 'sedan', color: '#fff' })]; STORY.done = 3; storySave(); RACE.best = [{ t: 50, g: [1, 2, 3, 4, 5, 6, 7, 8], s: [] }]; raceSave(); save();
    const A = xfLocal(), code = await xfPack(A); R.len = code.length; R.back = JSON.stringify((await xfRead('Mã nè:\n' + code.replace(/(.{60})/g, '$1\n') + '\ncảm ơn')).s.lixi);
    const bad = async t => { try { await xfRead(t); return ''; } catch (e) { return e.message; } }; R.cut = await bad(code.slice(0, 200) + code.slice(260)); R.none = await bad('xin chào');
    R.evil = JSON.stringify(xfClean(JSON.parse('{"__proto__":{"x":1},"n":"<img src=x>","a":{"constructor":1,"b":2}}')));
    // another device: less far, but richer and with other things
    const B = JSON.parse(JSON.stringify(A)); Object.assign(B.s, { money: 5e6, lixi: [5, 7], done: 4 }); B.s.sk.xp = 100; B.s.gar = [{ type: 'moto', color: '#000' }, { type: 'sedan', model: 'sedan', color: '#111' }]; B.st = 1; B.s.ht.debt = 1e6; B.s.bo.g = [2]; B.s.weap.a = { ak: 50 }; B.race.best = [{ t: 44, g: [], s: [] }];
    const M = xfMerge(A, B), M2 = xfMerge(M, B); R.m = { money: M.s.money, lixi: [...M.s.lixi].sort(), done: M.s.done, xp: M.s.sk.xp, gar: M.s.gar.length, st: M.st, debt: M.s.ht.debt, bo: M.s.bo.g, ak: M.s.weap.a.ak, race: M.race.best[0].t }; R.same = JSON.stringify(M2.s) === JSON.stringify(M.s);
    // through the screen, from the pause menu
    openPause(); $('pSave').click(); $('slotXf').click(); R.open = !$('xfScreen').hidden && $('saveScreen').hidden; $('xfIn').value = await xfPack(B); $('xfBox').querySelectorAll('.xfPart')[1].querySelector('.btn').click(); await new Promise(q => setTimeout(q, 200)); R.cards = $('xfBox').querySelectorAll('.xfCard').length;
    const btn = t => [...$('xfBox').querySelectorAll('.btn')].find(b => b.textContent.startsWith(t)); btn('GỘP').click(); R.play = G.state; R.money = G.money; R.li = G.lixi.size; R.cars = G.garage.length; R.st = STORY.done;
    openPause(); $('pLoad').click(); $('slotXf').click(); btn('LẤY LẠI').click(); R.undo = G.money; R.cars2 = G.garage.length; R.state2 = G.state;
    // from the title, by a link that carries the save
    openPause(); $('pQuit').click(); location.hash = '#luu=' + await xfPack(B); xfBoot(); await new Promise(q => setTimeout(q, 200)); R.link = !$('xfScreen').hidden && !!XF.got && !location.hash; btn('CHỈ DÙNG').click(); R.told = $('xfInfo').textContent; btn('CHƠI TIẾP').click(); R.go = G.state; R.gold = G.money;
    return R;
  });
  check('mã đọc lại được dù bị ngắt dòng, kèm chữ thừa', r.back === '[1,5]', { len: r.len });
  check('mã vừa một tin nhắn', r.len < 4000); check('mã thiếu đoạn bị từ chối', /thiếu/.test(r.cut), r.cut); check('chữ thường không phải mã', /Không thấy/.test(r.none));
  check('dữ liệu lạ bị lọc', r.evil === '{"n":"img src=x","a":{"b":2}}', r.evil);
  const m = r.m; check('gộp: lấy phần hơn của cả hai', m.money === 5e6 && m.lixi.join() === '1,5,7' && m.done === 9 && m.xp === 900 && m.gar === 2 && m.st === 3 && m.debt === 1e6 && m.bo[0] === 2 && m.ak === 50 && m.race === 44, m);
  check('gộp lần nữa không thêm gì', r.same); check('màn hình mở từ LƯU GAME', r.open); check('hai thẻ để so', r.cards === 2);
  check('gộp xong chơi tiếp ngay', r.play === 'play' && r.money === 5e6 && r.li === 3 && r.cars === 2 && r.st === 3, r); check('lấy lại được bản cũ', r.undo === 777000 && r.cars2 === 1 && r.state2 === 'play');
  check('mở bằng link mang bản lưu, chơi ngay từ màn hình chính', r.link && /Đã chuyển/.test(r.told) && r.go === 'play' && r.gold === 5e6, { link: r.link, told: r.told, go: r.go, gold: r.gold });
  await browser.close(); done(errors);
})();
