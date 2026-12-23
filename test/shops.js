// Shops: a gun shop (guns, ammo, blades, armour) and a car salon (the bought car at the door, the player in it)
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('shops');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; BIKERS.on = false;
    resetWeapons(); G.money = 10000000;
    res.n = SHOPS.length;
    res.placed = SHOPS.every(S => !solidAt(S.x, S.y) && !onRoadway(S.x, S.y) && onRoadway(S.lot.x, S.lot.y) && !solidAt(S.lot.x, S.lot.y));
    const GS = SHOPS.find(S => S.kind === 'gun'), CS = SHOPS.find(S => S.kind === 'car');
    // the gun shop: walk in, G opens it
    P.x = GS.x; P.y = GS.y; P.vx = P.vy = 0; step(2);
    res.near = shopNear() === GS;
    res.hint = computeHint()[0];
    teamAction(); res.opened = G.state === 'shop' && !document.getElementById('shopScreen').hidden;
    res.items = document.querySelectorAll('#shopList .btn').length;
    const m0 = G.money;
    const btn = k => document.querySelectorAll('#shopList .btn')[GUN_SHOP.findIndex(it => it.k === k)];
    btn('rifle').click(); res.rifle = P.ammo.rifle === WEAP.rifle.pick * 2 && G.money === m0 - 175000 && P.weapon === 'rifle';
    const m1 = G.money; btn('rifle').click(); res.ammo = P.ammo.rifle === WEAP.rifle.pick * 3 && G.money === m1 - Math.round(175000 * AMMO_K);
    btn('sword').click(); res.sword = P.ammo.sword === Infinity && btn('sword').disabled;
    P.armor = 0; btn('armor').click(); res.armor = P.armor === 100 && btn('armor').disabled;
    // not enough money: nothing bought
    G.money = 100; const a0 = P.ammo.smg; btn('smg').click(); res.poor = P.ammo.smg === a0 && G.money === 100;
    G.money = 10000000;
    document.getElementById('shopLeave').click(); res.closed = G.state === 'play';
    // wanted: the shop does not sell
    setStars(1); teamAction(); res.wanted = G.state === 'play'; setStars(0);
    // the car salon: buy a car, it waits at the door with the player in it
    P.x = CS.x; P.y = CS.y; step(2);
    res.carNear = shopNear() === CS;
    teamAction(); res.carOpen = G.state === 'shop';
    res.carItems = document.querySelectorAll('#shopList .btn').length; res.carShopN = CAR_SHOP.length;
    const m2 = G.money, k = CAR_SHOP.findIndex(it => it.model === 'sport_f8');
    document.querySelectorAll('#shopList .btn')[k].click();
    const v = P.car;
    res.car = !!v && v.model === 'sport_f8' && v.type === 'sport' && v.owned && v.keep && G.money === m2 - CAR_SHOP[k].price && G.state === 'play';
    res.carAt = v ? Math.round(dist(v.x, v.y, CS.lot.x, CS.lot.y)) : -1;
    // drive off a little: it is a working car
    if (v) { for (let i = 0; i < 90; i++) { IN.keys.add('w'); step(1); } IN.keys.delete('w'); res.drove = Math.round(dist(v.x, v.y, CS.lot.x, CS.lot.y)); }
    // drawing the shops in 3D and on the maps does not throw
    exitCar(true); P.x = GS.x + 60; P.y = GS.y + 40; step(5);
    try { render(); drawMini(); res.draw = true; } catch (e) { res.draw = String(e); }
    return res;
  });
  c.check('có 2 tiệm súng và 1 salon xe trên vỉa hè, chỗ giao xe trên đường', r.n === 3 && r.placed, { n: r.n, placed: r.placed });
  c.check('tới tiệm súng có lời nhắc, bấm G thì vào', r.near && /TIỆM SÚNG/.test(r.hint) && r.opened && r.items === 34, { near: r.near, hint: r.hint, items: r.items });
  c.check('mua súng trường (kèm đạn, cầm luôn), mua thêm đạn rẻ hơn', r.rifle && r.ammo, { rifle: r.rifle, ammo: r.ammo });
  c.check('mua kiếm, áo giáp (mua rồi thì nút tắt)', r.sword && r.armor);
  c.check('không đủ tiền thì không mua được', r.poor);
  c.check('ra khỏi tiệm; đang bị truy nã thì tiệm không bán', r.closed && r.wanted);
  c.check('salon xe: đủ mẫu xe (CAR_SHOP)', r.carNear && r.carOpen && r.carItems === r.carShopN, { near: r.carNear, open: r.carOpen, items: r.carItems, want: r.carShopN });
  c.check('mua siêu xe đỏ: xe đậu trước cửa, anh ngồi lên lái luôn', r.car && r.carAt < 40 && r.drove > 30, { car: r.car, at: r.carAt, drove: r.drove });
  c.check('vẽ cửa hàng không lỗi', r.draw === true, r.draw);
  c.done(g.errors);
  await g.browser.close();
})();
