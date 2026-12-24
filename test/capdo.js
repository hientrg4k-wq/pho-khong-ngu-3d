// Levels and skills: experience from everything, level up, skills with real effects, the screen, the save
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('capdo');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const $ = id => document.getElementById(id), hud = n => { for (let i = 0; i < n; i++) hudUpdate(1 / 60); };
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); hudUpdate(1 / 60); } };
    const res = {};
    setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; BIKERS.on = false; G.clockLock = 12 * 60;
    skRestore(null, 0); resetWeapons(); DLY.L = []; hud(2);   // (no prizes of the day in between)
    res.start = [SKL.xp, SKL.lv, skFree(), $('lv').textContent.trim()];
    res.curve = [lvNeed(1), lvNeed(2), lvOf(lvNeed(5)), lvOf(lvNeed(5) - 1), lvOf(1e9)];
    // every way to earn
    const earn = f => { const x = SKL.xp; f(); hud(1); return +(SKL.xp - x).toFixed(1); };
    res.money = earn(() => { G.money += 15000; });
    res.cheat = earn(() => { G.money += 1e9; }); G.money = 1e6; hud(1);
    res.job = earn(() => { G.done++; });
    res.spend = earn(() => pay(1000)); res.spend2 = earn(() => pay(1000));
    res.zed = earn(() => { const z = spawnZombie(P.x + 200, P.y, 'walker'); hurtZombie(z, 1e6, 1, 0, true); });
    res.tele = earn(() => { P.x += 5000; hud(1); P.x -= 5000; hud(1); });
    res.walk = earn(() => { for (let i = 0; i < 60; i++) { P.x += (i < 30 ? 20 : -20); hud(1); } });
    // level up
    skRestore({ xp: lvNeed(3) - 2, r: {} }); hud(1); const lv0 = SKL.lv; xpGain(5);
    res.up = [lv0, SKL.lv, skFree(), toastCur.concat(toastQ.map(t => t.msg).join()).includes('Lên cấp')]; hud(1); res.chip = $('lv').textContent.replace(/\s+/g, ' ').trim();
    // the screen: P opens it, a tap learns, Escape goes straight back to the game
    const key = k => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
    key('p'); res.open = [G.state, $('skScreen').hidden, $('skList').querySelectorAll('button').length];
    const b = id => $('skList').querySelector('[data-id="' + id + '"]');
    b('gia').click(); b('gia').click(); res.learn = [skRank('gia'), skFree(), b('gia').disabled, skLearn('gia')];
    key('Escape'); res.back = [G.state, $('skScreen').hidden, $('pause').hidden];
    openPause(); $('pSkill').click(); res.menu = [$('skScreen').hidden, $('pause').hidden]; $('skBack').click(); res.menu2 = [$('skScreen').hidden, $('pause').hidden, G.state]; closePause();
    // saved and loaded, an over-spent save is cut down, an old save starts from the jobs done
    const sv = JSON.parse(JSON.stringify(saveData().sk)); skRestore(null, 0); skRestore(sv); res.save = [SKL.lv, skRank('gia'), skFree()];
    skRestore({ xp: 90, r: { gia: 3, lop: 99, xxx: 5 } }); res.bad = [SKL.lv, Object.values(SKL.r).reduce((a, q) => a + q, 0)];
    skRestore({ xp: 'NaN', r: null }); res.bad2 = [SKL.xp, SKL.lv]; skRestore(null, 10); res.old = SKL.lv;
    // effects
    const set = (id, n) => { skRestore({ xp: lvNeed(LV_MAX), r: { [id]: n } }); hud(1); };
    const spent = n => { const m = G.money; pay(n); return m - G.money; };
    set('gia', 0); const p0 = spent(100000); set('gia', 3); res.gia = [p0, spent(100000)];
    const hurt = () => { P.hp = PLAYER_HP; P.armor = 0; hurtPlayer(50); const d = PLAYER_HP - P.hp; P.hp = PLAYER_HP; return +d.toFixed(1); };
    set('da', 0); const h0 = hurt(); set('da', 3); res.da = [h0, hurt()];
    const zed = f => { const z = spawnZombie(P.x + 14, P.y, 'walker'); z.hp = 1e5; P.aim = 0; f(); const d = 1e5 - z.hp; z.remove = true; zombies.splice(zombies.indexOf(z), 1); return +d.toFixed(1); };
    set('don', 0); const blow = () => voLand({ M: VO_MV.cross, k: 'cross' }), f0 = zed(blow); set('don', 3); res.don = [f0, zed(blow)];
    set('don', 0); const s0 = zed(() => meleeHit(P.x, P.y, 0, WEAP.sword, 'player')); set('don', 3); res.chem = [s0, zed(() => meleeHit(P.x, P.y, 0, WEAP.sword, 'player'))];
    set('sung', 3); const w = skGun(WEAP.rifle, false); res.sung = [w.dmg / WEAP.rifle.dmg, w.spread / WEAP.rifle.spread, WEAP.rifle.dmg]; set('sung', 0); res.sung0 = skGun(WEAP.rifle, false) === WEAP.rifle;
    const v = vehicles.find(q => q.type === 'sedan' || q.type === 'hatch') || vehicles[0], drv = v.driver; v.driver = 'player';
    const dmg = () => { v.hp = v.maxHp; damageVehicle(v, 20); const d = v.maxHp - v.hp; v.hp = v.maxHp; return +d.toFixed(1); };
    set('giuxe', 0); const c0 = dmg(); set('giuxe', 3); res.giuxe = [c0, dmg()]; v.driver = drv;
    set('loc', 0); const z0 = zonePay({ gd: 0 }); set('loc', 3); res.loc = +(zonePay({ gd: 0 }) / z0).toFixed(3);
    const job = () => { G.mission = { id: 'giao' }; const m = G.money; endMission(true, '', 100000); return G.money - m; };
    set('cong', 0); const j0 = job(); set('cong', 3); res.cong = [j0, job()];
    // driving: a tight turn holds more with the skill, and the way driven gives experience
    skRestore(null, 0); step(1);
    return res;
  });
  c.check('bắt đầu: cấp 1, chưa có điểm', r.start[0] < 2 && r.start[1] === 1 && r.start[2] === 0 && /CẤP 1/.test(r.start[3]), r.start);
  c.check('bảng cấp đúng, tối đa 28', r.curve[0] === 0 && r.curve[1] === 100 && r.curve[2] === 5 && r.curve[3] === 4 && r.curve[4] === 28, r.curve);
  c.check('kiếm tiền, xong việc, tiêu tiền, hạ zombie, đi bộ đều được kinh nghiệm', r.money === 10 && r.job >= 25 && r.spend >= 4 && r.zed >= 4 && r.walk >= 2, r);
  c.check('không lạm dụng được: tiền to có trần, mua liên tục không cộng, dịch chuyển không tính', r.cheat <= 120 && r.spend2 === 0 && r.tele <= 1, [r.cheat, r.spend2, r.tele]);
  c.check('lên cấp được 1 điểm kỹ năng, ô CẤP hiện +điểm', r.up[1] === r.up[0] + 1 && r.up[2] === 2 && r.up[3] && /CẤP 3.*\+2/.test(r.chip), [r.up, r.chip]);
  c.check('phím P mở bảng 9 kỹ năng, học được, hết điểm thì khóa', r.open[0] === 'pause' && r.open[1] === false && r.open[2] === 9 && r.learn[0] === 2 && r.learn[1] === 0 && r.learn[2] && r.learn[3] === false, [r.open, r.learn]);
  c.check('ESC về thẳng game; mở từ menu thì về menu', r.back[0] === 'play' && r.back[1] && r.back[2] && !r.menu[0] && r.menu[1] && r.menu2[0] && !r.menu2[1] && r.menu2[2] === 'pause', [r.back, r.menu, r.menu2]);
  c.check('lưu và tải lại đúng', r.save[0] === 3 && r.save[1] === 2 && r.save[2] === 0, r.save);
  c.check('bản lưu lạ không làm hỏng, bản lưu cũ được tính theo việc đã xong', r.bad[1] <= r.bad[0] - 1 && r.bad2[0] === 0 && r.bad2[1] === 1 && r.old > 1, [r.bad, r.bad2, r.old]);
  c.check('buôn bán: mua rẻ hơn 18%, công +30%, bảo kê +45%', r.gia[0] === 100000 && r.gia[1] === 82000 && r.cong[0] === 100000 && r.cong[1] === 130000 && r.loc === 1.45, [r.gia, r.cong, r.loc]);
  c.check('đánh nhau: đòn mạnh hơn 45%, mất ít máu hơn 30%, súng đau và chụm hơn', Math.abs(r.don[1] / r.don[0] - 1.45) < 0.02 && Math.abs(r.chem[1] / r.chem[0] - 1.45) < 0.02 && Math.abs(r.da[1] / r.da[0] - 0.7) < 0.02 && Math.abs(r.sung[0] - 1.24) < 0.01 && Math.abs(r.sung[1] - 0.4) < 0.01 && r.sung0, [r.don, r.chem, r.da, r.sung]);
  c.check('lái xe: va chạm ít hư hơn 45%', Math.abs(r.giuxe[1] / r.giuxe[0] - 0.55) < 0.02, r.giuxe);
  // on the open plain: the same full-lock turn with and without the skill, and what driving earns
  const d = await g.page.evaluate(() => {
    const run = n => {
      skRestore({ xp: lvNeed(LV_MAX) - 500, r: { lop: n } });
      for (let k = vehicles.length - 1; k >= 0; k--) if (!vehicles[k].spot && vehicles[k] !== P.car) removeVehicle(k);
      const v = P.car || makeVehicle('sport', START.x, 1760, 0); v.driver = 'player'; P.car = v; applyTune(v);
      v.x = START.x; v.y = 1760; v.a = 0; v.vx = 380; v.vy = 0; v.w = 0; v.hb = false; v.speed = 380;
      let a = 0; for (let i = 0; i < 60; i++) { v.steer = 1; v.throttle = 0.5; const p = v.a; vehStep(v, 1 / 120); a += Math.abs(wrapAng(v.a - p)); }
      return +a.toFixed(3);
    };
    try { return [run(0), run(3)]; } catch (e) { return String(e); }
  });
  c.check('lái xe: lốp bám hơn khi có kỹ năng', Array.isArray(d) && d[1] > d[0], d);
  c.done(g.errors); await g.browser.close();
})();
