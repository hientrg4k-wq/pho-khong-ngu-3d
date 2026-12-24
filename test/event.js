// Zombie Night as an event inside the normal game, the THÔNG TIN GAME screen and the hidden modes.
// Run: npm run build && node test/event.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('event');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999;
    const killAll = () => { for (const z of zombies) if (z.state !== 'dead') hurtZombie(z, 9999, 1, 0, true); };
    // ---- balance: softer guns, more health ----
    { const e = makeAlly('gang', P.x + 300, P.y, P.look, { hp: 100, max: 100 }); hurtAlly(e, 30, 1, 0);
      const o = { x: P.x + 300, y: P.y, hp: 70, vx: 0, vy: 0, state: 'run' }; hurtCop(o, 30, 1, 0, false);
      res.bal = { pistol: WEAP.pistol.dmg, rifle: WEAP.rifle.dmg, php: PLAYER_HP, npcLoss: 100 - e.hp, copLoss: 70 - o.hp }; }
    // ---- the SỰ KIỆN button: every event in one screen ----
    res.ev = { one: !!$('pEvents') && !$('pause').querySelector('#pZomEv, #pHorde, #pBrawl, #pTroops'),
      inScreen: ['pZomEv', 'pHorde', 'pBrawl', 'pTroops', 'pBlast'].every(id => $('evScreen').contains($(id))), rows: $('evScreen').querySelectorAll('.evrow').length };
    openPause(); res.ev.closed0 = $('evScreen').hidden; $('pEvents').click(); res.ev.opened = res.ev.closed0 && !$('evScreen').hidden && G.state === 'pause';
    $('evBack').click(); res.ev.back = $('evScreen').hidden && !$('pause').hidden;
    $('pEvents').click(); $('pBlast').click(); res.ev.way = G.state === 'play' && !!G.waypoint && G.waypoint.x === BLAST_CRATE.x && $('evScreen').hidden; G.waypoint = null;
    openPause(); $('pEvents').click(); $('pHorde').click(); res.ev.btnStart = HORDE.on && G.state === 'play'; step(2);
    openPause(); $('pEvents').click(); res.ev.live = /ĐANG CÓ/.test($('pEvents').textContent) && $('evHorde').classList.contains('on') && /ĐANG DIỄN RA/.test($('evHordeSt').textContent) && !$('evZom').classList.contains('on');
    $('pHorde').click(); res.ev.live = res.ev.live && !HORDE.on && G.state === 'play'; step(2);
    // start from the pause menu: money and weapons are kept
    G.money = 500000; P.ammo.smg = 90; P.weapon = 'smg';
    openPause(); $('pEvents').click(); res.label0 = $('pZomEv').textContent; $('pZomEv').click();
    res.started = { on: ZG.on, mode: G.mode, state: G.state, money: G.money, smg: P.ammo.smg, zmode: document.body.classList.contains('zmode') };
    // a kill pays money
    step(60 * 6);
    let m0 = G.money; const z1 = spawnZombie(P.x + 200, P.y, 'walker'); hurtZombie(z1, 9999, 1, 0, true); res.killPay = G.money - m0; m0 = G.money;
    // clear 5 waves -> prize, event over
    let guard = 0;
    while (ZG.on && guard++ < 60) { ZG.breakT = 0.01; step(2); ZG.toSpawn = 0; killAll(); step(2); }
    res.win = { on: ZG.on, wave: ZG.wave, money: G.money - m0, zmode: document.body.classList.contains('zmode'), clock: G.clockLock };
    // dying ends the event at the hospital, the game goes on
    zevStart(); step(10); P.hp = 1; hurtPlayer(50); res.down = G.over;
    G.overT = 0; step(400); res.dead = { on: ZG.on, over: G.over, hp: P.hp, state: G.state };
    // the info screen from the title menu-less pause
    openPause(); $('pInfo').click();
    res.info = { state: G.state, shown: !$('info').hidden, story: !document.querySelector('[data-panel="story"]').hidden };
    document.querySelector('.itab[data-tab="secret"]').click();
    res.secretList = $('cheatList').children.length;
    const enter = code => { $('cheatIn').value = code; $('cheatForm').requestSubmit(); return $('cheatMsg').textContent; };
    res.bad = enter('abc');
    res.god = enter('battu'); res.godOn = CHEAT.god;
    $('infoBack').click(); res.back = { state: G.state, pause: !$('pause').hidden };
    closePause();
    const hp = P.hp; hurtPlayer(80); res.godHp = P.hp === hp;
    res.ghost = enter('VÔ HÌNH'); setStars(3); res.stars = G.stars;
    res.guns = enter('KHOSUNG'); res.rifle = P.ammo.rifle > 0 && P.armor === 100;
    res.car = enter('SIEUXE'); res.inCar = !!P.car && P.car.type === 'sport';
    // endless: no last wave
    enter('TANTHE'); exitCar(true); zevStart(); ZG.wave = 5; ZG.breakT = 0; ZG.toSpawn = 0; zombies.length = 0; step(2);
    res.endless = { on: ZG.on, wave: ZG.wave };
    zevEnd('quit'); res.quit = ZG.on;
    return res;
  });
  const PLAYER_HP_T = r.bal.php;
  c.check('nút SỰ KIỆN gom hết sự kiện: menu tạm dừng chỉ còn 1 nút, màn hình sự kiện có đủ 4 sự kiện + Tết', r.ev.one && r.ev.inScreen && r.ev.rows === 14, r.ev);
  c.check('mở / quay lại màn hình sự kiện; đang có sự kiện thì ghi ĐANG DIỄN RA', r.ev.opened && r.ev.back && r.ev.live, r.ev);
  c.check('PHÁ HANG: chỉ đường tới thùng thuốc nổ', r.ev.way, r.ev);
  c.check('bấm nút ZOMBIE TẤN CÔNG THÀNH PHỐ trong màn hình sự kiện là bắt đầu (cả trên điện thoại)', r.ev.btnStart, r.ev);
  c.check('súng yếu đi (70%), người chơi 300 máu, NPC chịu đòn gấp 1,5', r.bal.pistol === 27 && r.bal.rifle === 36 && r.bal.php === 300 && Math.abs(r.bal.npcLoss - 20) < 0.01 && Math.abs(r.bal.copLoss - 20) < 0.01, r.bal);
  c.check('nút pause ghi BẮT ĐẦU', r.label0 === 'BẮT ĐẦU ĐÊM ZOMBIE', r.label0);
  c.check('Đêm Zombie bắt đầu trong chế độ thường, giữ tiền và súng', r.started.on && r.started.mode == null && r.started.state === 'play' && r.started.money === 500000 && r.started.smg === 90 && r.started.zmode, r.started);
  c.check('hạ zombie được 5.000₫', r.killPay === 5000, r.killPay);
  c.check('qua 5 đợt: hết sự kiện, nhận thưởng lớn', !r.win.on && r.win.wave === 5 && r.win.money >= 200000 + 20000 * 15 && !r.win.zmode && r.win.clock == null, r.win);
  c.check('bị cắn gục: về bệnh viện, hết sự kiện', r.down === 'wasted' && !r.dead.on && !r.dead.over && r.dead.hp === PLAYER_HP_T, r.dead);
  c.check('màn hình thông tin mở từ menu tạm dừng', r.info.state === 'info' && r.info.shown && r.info.story, r.info);
  c.check('có 8 chế độ ẩn', r.secretList === 8, r.secretList);
  c.check('mã sai báo lỗi', r.bad === 'Mã không đúng', r.bad);
  c.check('BATTU bật bất tử', r.godOn && /BẬT/.test(r.god) && r.godHp, r.god);
  c.check('quay lại về menu tạm dừng', r.back.state === 'pause' && r.back.pause, r.back);
  c.check('VÔ HÌNH (có dấu) chặn truy nã', r.stars === 0, r.ghost);
  c.check('KHOSUNG cho súng và áo giáp', r.rifle, r.guns);
  c.check('SIEUXE gọi siêu xe', r.inCar, r.car);
  c.check('TANTHE: không có đợt cuối', r.endless.on && r.endless.wave === 5, r.endless);
  c.check('dừng sự kiện', r.quit === false);
  // ---- Esc in full screen: once closes the map / menu, twice leaves full screen ----
  {
    const P_ = g.page, ev = f => P_.evaluate(f);
    await ev(() => { if (G.state === 'pause') closePause(); if (G.state !== 'play') G.state = 'play'; $('fsBtn').hidden = false; });
    await P_.click('#fsBtn'); await P_.waitForTimeout(400);
    const e = { fs: await ev(() => !!fsEl()) };
    // Keyboard Lock (the game is the whole page): the browser leaves the Esc key to the game
    await P_.keyboard.press('m'); await P_.waitForTimeout(80);
    await P_.keyboard.press('Escape'); await P_.waitForTimeout(300);
    e.one = await ev(() => ({ st: G.state, fs: !!fsEl() }));
    await P_.keyboard.press('Escape'); await P_.waitForTimeout(150); await P_.keyboard.press('Escape'); await P_.waitForTimeout(300);
    e.two = await ev(() => ({ st: G.state, fs: !!fsEl() }));
    // inside a frame (claude.ai): the browser itself leaves full screen on the first Esc
    await ev(() => { if (G.state === 'pause') closePause(); });
    await P_.click('#fsBtn'); await P_.waitForTimeout(400);
    await P_.keyboard.press('m'); await P_.waitForTimeout(80);
    await ev(() => { FS.kl = false; document.exitFullscreen(); });          // what the browser does on Esc
    await P_.waitForFunction(() => G.state !== 'map', null, { timeout: 4000 }).catch(() => {}); await P_.waitForTimeout(200);   // (a busy machine is late with it)
    e.lost = await ev(() => ({ st: G.state, fs: !!fsEl(), back: FS.back }));
    await P_.mouse.click(480, 300); await P_.waitForTimeout(400);
    e.back = await ev(() => !!fsEl());
    await ev(() => { FS.kl = false; document.exitFullscreen(); }); await P_.waitForTimeout(250);
    await P_.keyboard.press('Escape'); await P_.waitForTimeout(300);     // the second press: stay out
    e.out = await ev(() => ({ fs: !!fsEl(), back: FS.back }));
    await P_.mouse.click(480, 300); await P_.waitForTimeout(300);
    e.stayOut = await ev(() => !!fsEl());
    c.check('toàn màn hình: Esc 1 lần chỉ đóng bản đồ, vẫn toàn màn hình', e.fs && e.one.st === 'play' && e.one.fs, e);
    c.check('toàn màn hình: Esc 2 lần nhanh thì thoát toàn màn hình', !e.two.fs, e.two);
    c.check('trong khung claude.ai: Esc đóng bản đồ, bấm tiếp là vào lại toàn màn hình', e.lost.st !== 'map' && e.lost.back && e.back, e);
    c.check('trong khung claude.ai: Esc 2 lần thì ở ngoài luôn', !e.out.fs && !e.out.back && !e.stayOut, e);
  }
  c.done(g.errors);
  await g.browser.close();
})().catch(e => { console.error(e); process.exitCode = 1; });
