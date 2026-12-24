// The mission boxes (#obj, #mprog, #htBox) fold up a few seconds after they last said something new
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('thugon');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const $ = id => document.getElementById(id), hud = s => { for (let i = 0; i < s * 20; i++) { G.t += 0.05; hudUpdate(0.05); } }, res = {};
    const st = id => { const e = $(id), b = e.getBoundingClientRect(); return { hid: e.hidden, fold: e.classList.contains('fold'), h: Math.round(b.height), w: Math.round(b.width) }; };
    setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 720; G.state = 'play'; HT.free = false; HT.md = 2;
    G.mission = { id: 'giao', name: 'GIAO HÀNG', obj: 'Giao thùng hàng tới <b>chợ</b>, còn 900 m', sub: '01:30', stage: '', x: 0, y: 0 };
    missionTarget = () => null;
    hud(1); res.open = [st('obj'), st('mprog')];
    let n = 900; for (let i = 0; i < 8; i++) { G.mission.obj = 'Giao thùng hàng tới <b>chợ</b>, còn ' + (n -= 50) + ' m'; hud(1); }
    res.fold = [st('obj'), st('mprog')]; res.sub = getComputedStyle($('objSub')).display !== 'none' && $('objSub').textContent;
    G.mission.obj = 'Quay về <b>gara</b>'; hud(0.2); res.step = [st('obj').fold, st('mprog').fold];
    hud(8); res.again = st('obj').fold; $('obj').click(); hud(0.2); res.tap = [st('obj').fold, st('mprog').fold]; hud(8); res.tapFold = st('obj').fold;
    G.state = 'pause'; hud(0.2); G.state = 'play'; hud(0.2); res.menu = [st('obj').fold, st('mprog').fold];
    G.mission = null; hud(0.5); res.ht = st('htBox'); hud(8); res.htFold = st('htBox'); $('htBox').click(); hud(0.2); res.htTap = [G.state, st('htBox').fold]; $('htBox').click(); res.htTap2 = G.state;
    return res;
  });
  c.check('có việc mới thì ô mở đủ', !r.open[0].hid && !r.open[1].hid && !r.open[0].fold && !r.open[1].fold, r.open);
  c.check('vài giây sau tự thu gọn (số đổi không làm mở lại), nhỏ hơn nhiều', r.fold.every((q, i) => q.fold && !q.hid && q.h * q.w < r.open[i].h * r.open[i].w * 0.6), r);
  c.check('thu gọn vẫn thấy đồng hồ', r.sub === '01:30', r.sub);
  c.check('sang bước mới thì mở lại, rồi lại thu', !r.step[0] && r.again, r);
  c.check('chạm vào thì ô đó mở lại rồi tự thu', !r.tap[0] && r.tap[1] && r.tapFold, r);
  c.check('đóng menu thì hiện lại đủ', !r.menu[0] && !r.menu[1], r.menu);
  c.check('ô HÀNH TRÌNH: thu gọn; chạm lần đầu mở ô, lần hai mở màn hình', !r.ht.hid && !r.ht.fold && r.htFold.fold && r.htTap[0] === 'play' && !r.htTap[1] && r.htTap2 === 'pause', r);
  c.check('không lỗi trang', !g.errors.length, g.errors.slice(0, 3));
  await g.browser.close(); c.done();
})();
