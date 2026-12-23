'use strict';
/* Clothes and looks (6zzu-quanao.js): the shops, trying on, buying, locked pieces, uniforms, losing the police, saves. */
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('quanao'), g = await openGame({ width: 900, height: 600 }), p = g.page;
  const r = await p.evaluate(() => {
    const o = {}; const step = n => { for (let i = 0; i < n; i++) update(1 / 60, 1 / 60); };
    G.state = 'play'; CHEAT.god = true; clearGangs(); GANG.spawnT = GANG.clashT = 9999; if (P.car) exitCar(true); G.money = 500000; setStars(0); FIT.pick = 'none';
    const L = STORES.filter(H => H.st === 'ao'); o.shops = L.length; o.free = L.every(H => { const [x, y] = hmPt(H, 0, 8); return !solidAt(x, y); });
    const V = L[0]; [P.x, P.y] = hmPt(V, 0, 10); step(30); o.hint = clHint(); const sh0 = P.look.shirt;
    storeAction(V); o.open = !!AO.open && G.state === 'shop' && !document.getElementById('aoTabs').hidden; updateCamera(1 / 60); render();
    o.cam = Math.hypot(CAM.eye[0] - P.x, CAM.eye[2] - P.y) < 60;
    aoPick('ao', 'den'); o.tryS = P.look.shirt; const m1 = G.money; closeShop(); o.back = P.look.shirt === sh0 && G.money === m1 && G.state === 'play';
    storeAction(V); aoPick('ao', 'den'); aoPick('ao', 'den'); aoPick('mu', 'len'); aoPick('mu', 'len'); closeShop(); o.kept = P.look.shirt === '#16171a' && P.look.ao.mu[0] === 'aLen' && G.money < m1 && !!AO.own['ao:den'];
    // a locked piece: no sale until the deed is done
    AO.zom = 0; const m2 = G.money; storeAction(V); aoPick('ao', 'mau'); aoPick('ao', 'mau'); o.locked = !AO.own['ao:mau'] && G.money === m2; AO.zom = 30; aoPick('ao', 'mau'); aoPick('ao', 'mau'); o.unlocked = !!AO.own['ao:mau']; closeShop(); o.red = P.look.shirt;
    // another body and hair
    aoOpen(null, 'toc'); aoPick('dang', 'lan'); aoPick('dang', 'lan'); aoPick('toc', 'dai'); aoPick('toc', 'dai'); closeShop(); o.body = RPD.m[rpOf(P.look)].name; o.hair = P.look.ao.toc; render();
    // the police lose a changed face, once
    const wear = id => { aoOpen(V, 'ao'); aoPick('ao', id); if (AO.on.ao !== id) aoPick('ao', id); closeShop(); };
    setStars(3); G.seenT = 0; G.state = 'play'; wear('trang'); o.seen = G.stars; G.seenT = 3; wear('do'); o.hid = G.stars; G.seenT = 3; wear('trang'); o.again = G.stars; setStars(0);
    // a gang's uniform keeps its colours, the hat stays
    const sv = JSON.parse(JSON.stringify(saveData())); G.ownLook = P.look; P.look = gangLookFor(0); const us = P.look.shirt; step(2); o.gang = P.look.shirt === us && us !== G.ownLook.shirt && !!P.look.ao && P.look.ao.mu[0] === 'aLen'; P.look = G.ownLook; G.ownLook = null; step(2);
    // saves: back as it was; an old save without clothes is plain
    aoRestore(null); o.plain = P.look.ao === undefined && P.look.shirt === sh0 && RPD.m[rpOf(P.look)].name === 'manuel'; aoRestore(sv.ao); o.load = P.look.shirt === '#eceae4' && AO.zom === 30 && RPD.m[rpOf(P.look)].name === 'lan' && Object.keys(AO.own).length >= 6;
    aoRestore({ on: { ao: 'lua' }, own: ['x:y', 'ao:khong'] }); o.cheat = !AO.on.ao && !Object.keys(AO.own).length;
    return o;
  });
  c.check('có 3 tiệm quần áo, cửa vào thoáng', r.shops === 3 && r.free, r);
  c.check('đứng trong tiệm có gợi ý, bấm là mở màn thử đồ', !!r.hint && r.open && r.cam, r);
  c.check('thử áo thấy ngay, không mua thì trả lại và không mất tiền', r.tryS === '#16171a' && r.back, r);
  c.check('mua áo, mũ thì mặc luôn và trừ tiền', r.kept, r);
  c.check('món khóa: chưa làm được việc thì không bán, làm xong thì mua được', r.locked && r.unlocked && r.red === '#6d0c12', r);
  c.check('đổi dáng người và kiểu tóc', r.body === 'lan' && r.hair === 14, r);
  c.check('thay đồ lúc công an mất dấu thì bớt 2 sao, đang bị nhìn thấy thì không', r.seen === 3 && r.hid === 1 && r.again === 1, r);
  c.check('vào băng vẫn mặc đồ của băng nhưng giữ mũ', r.gang, r);
  c.check('lưu và tải lại đúng, file lưu cũ vẫn chạy', r.plain && r.load && r.cheat, r);
  c.done(g.errors); await g.browser.close();
})();
