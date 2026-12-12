// Cấp bậc trong băng (6w-ranks.js): uy tín → rank → perks; leaving the gang loses it
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('ranks');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    G.money = 1000000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0; HQ.guard = false;
    G.gang = -1; G.tt = false; G.rep = 0;
    res.none = rank() === -1 && repGain(50) === false && G.rep === 0;
    const H = GANG_HQ[0]; G.gang = 0;
    res.r0 = rank() === 0 && rankName() === 'Đàn em';
    // Tay chân: cheaper services at the HQ
    res.up1 = repGain(30) === true && rank() === 1 && /TAY CHÂN/.test(document.getElementById('bigT').textContent);
    P.x = H.x; P.y = H.y; step(2); openHQ(H);
    res.info = /Tay chân/.test(document.getElementById('hqInfo').textContent);
    P.hp = 20; P.armor = 0; let m0 = G.money; document.getElementById('hqHeal').click();
    res.heal = m0 - G.money === rankCost(HQ_HEAL) && rankCost(HQ_HEAL) < HQ_HEAL;
    closeHQ();
    // Đàn anh: two carloads when phoning the gang, more pay for the boss's jobs
    repGain(50); res.r2 = rank() === 2;
    const n = nodes[Math.floor(14 * 14 / 2) - 30]; P.x = n.x + 26; P.y = n.y + 20; step(2);
    m0 = G.money; gangPhone();
    res.phone = { paid: m0 - G.money, want: rankCost(PHONE_COST), cars: TURF.cars.filter(v => v.backup === PHONE.crew).length, men: PHONE.crew.members.length, crews: GANG.crews.length };
    res.pay = bossPay(BOSSJOB.cho) === Math.round(BOSSJOB.cho.pay * 1.2 / 1000) * 1000;
    phoneDismiss(); for (const e of PHONE.crew.members) e.gone = true; step(2); PHONE.cd = 0;
    // Cánh tay phải: half the wait, tougher đàn em
    const mt = hireGangMate(0), hp0 = mt.max;
    repGain(80); res.r3 = rank() === 3;
    res.tough = mt.max === Math.round(hp0 * 1.4);
    gangPhone(); res.cd = Math.round(PHONE.cd) === PHONE_CD / 2;
    res.toughCrew = PHONE.crew.members.every(e => e.max > 100);
    // Phó đại ca: zones pay double
    repGain(140); res.r4 = rank() === 4 && rankName() === 'Phó đại ca';
    for (const z of ZONES) z.own = z.home; ZONES[0].own = SIDE_ME;
    m0 = G.money; TURF.payT = 0.001; step(2); res.zone = G.money - m0 === ZONE_PAY * 2;
    ZONES[0].own = ZONES[0].home;
    // a rival's boss down: uy tín
    const rep0 = G.rep; const B = GANG_DEFS[1]; bossDown({ crew: { def: B }, name: B.boss.name }); res.boss = G.rep === rep0 + 20;
    // saved, and gone when leaving the gang
    res.saved = hqSaveData().rep === G.rep;
    leaveGang(); res.left = G.rep === 0 && rank() === -1;
    render(); drawMini(); res.gl = gl.getError();
    return res;
  });
  c.check('chưa vào băng: không có cấp bậc, không cộng uy tín', r.none);
  c.check('mới vào băng là Đàn em', r.r0);
  c.check('đủ 30 uy tín lên Tay chân, báo lên cấp, trụ sở ghi cấp bậc', r.up1 && r.info);
  c.check('Tay chân: dịch vụ trụ sở rẻ hơn', r.heal);
  c.check('Đàn anh: gọi băng có 2 xe, tiền gọi rẻ hơn, việc đại ca thưởng thêm', r.r2 && r.phone.cars >= 2 && r.phone.paid === r.phone.want && r.phone.men >= 4 && r.pay, r.phone);
  c.check('Cánh tay phải: đàn em trâu hơn, gọi băng chờ một nửa', r.r3 && r.tough && r.cd && r.toughCrew, r);
  c.check('Phó đại ca: tiền bảo kê các khu gấp đôi', r.r4 && r.zone, r);
  c.check('hạ đại ca băng khác được uy tín', r.boss);
  c.check('lưu uy tín; rời băng thì mất hết', r.saved && r.left);
  c.check('WebGL không lỗi', r.gl === 0);
  c.done(g.errors);
  await g.browser.close();
})();
