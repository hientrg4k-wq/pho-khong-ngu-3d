// The two worlds meet (6zzza-giaothoa.js): raids both ways, whose friend he is, the market of the two worlds, linh thạch, save
const { openGame, checker } = require('./lib.js');
(async () => {
  const g = await openGame(), p = g.page, T = checker('giaothoa'), ok = (c, t) => T.check(t, !!c);
  const R = await p.evaluate(() => {
    const o = { raid: [] }, step = n => { for (let i = 0; i < n; i++) update(0.05, 0.05); }; CHEAT.god = true; BIKERS.on = false; GWAR.on = false; GANG.spawnT = GANG.clashT = 9999; G.mission = null; step(80);
    // 1. nothing by itself before he has ever seen the island; the stall stands on free ground off the road
    GTH.t = 0.1; step(20); o.quiet = !GTH.R; const S = GTH.spot; o.spot = S && !S.none && !solidAt(S.x, S.y) && !gangOnRoad(S.x, S.y); TNP.gift = true;
    // 2. a raid on the city: both sides fight, the police come, one side is left, everything is tidied up
    const run = kind => { const okk = gtStart(kind), R = GTH.R; if (!R) { o.raid.push([kind, 'không mở', okk]); return null; } let bad = 0, hurt = [0, 0], t = 0; for (; t < 3000 && GTH.R === R; t++) { step(1); if (t % 40 === 0) for (const f of R.F) if (f.st !== 'down' && solidAt(f.x, f.y)) bad++; } hurt = [R.F.filter(f => f.hp < f.max).length, R.C.flatMap(c => c.members).filter(e => e.hp < e.max).length]; o.raid.push([kind, Math.round(R.t), hurt, bad, GTH.last, R.C.every(c => !c.war)]); return R; };
    run('pho'); if (GTH.hold) GTH.hold.t = 0; step(500); for (let i = 0; i < 40 && TNF.L.length; i++) { if (GTH.hold) GTH.hold.t = 0; step(60); } o.left = TNF.L.length; run('pho'); if (GTH.hold) GTH.hold.t = 0; step(500);
    // 3. he helps the gang: hits on the sect count for the gang, they pay when it wins; no stars for shooting there
    gtStart('pho'); { const R = GTH.R, m0 = G.money; P.x = R.x; P.y = R.y; crime('gunfire'); o.stars = G.stars; for (const f of R.F) tnHurt(f, 9999, 1, 0, 'player'); o.lt = GTH.lt; step(60); o.gang = [GTH.rep.slice(), G.money > m0, !GTH.R]; }
    step(500); gtStart('pho'); { const R = GTH.R, l0 = GTH.lt; if (R) { P.x = R.x; P.y = R.y; for (const c of R.C) for (const e of c.members) gangHurt(e, 9999, 1, 0, 'player'); step(60); } o.sect = [GTH.rep.slice(), GTH.lt - l0, !!GTH.hold]; } setStars(0);
    // 4. the market: buy here, sell there at a profit, no profit on the same side, a limit to what he can carry, no flying sword with goods
    GTH.rep = [0, 0]; GTH.hot = 0; if (GTH.hold) GTH.hold.t = 0; step(200); o.gain = GT_H.map(q => gtPrice(q, 1 - q[3], true) / gtPrice(q, q[3])); o.same = GT_H.every(q => gtPrice(q, q[3], true) <= gtPrice(q, q[3]));
    P.lastCar = null; P.x = S.x + 20; P.y = S.y; if (P.car) exitCar(true); G.money = 5e6; o.hint = gtHint(); o.act = gtAction() && G.state; const click = t => { const b = [...document.querySelectorAll('#shopList .btn')].find(e => e.textContent.startsWith(t)); if (b) b.click(); return !!b; }; for (let i = 0; i < 9; i++) click('MUA CÀ PHÊ'); o.cap = gtHas(); closeShop(); o.fly = tnGo(); 
    P.x = TIEN.gate.x + 60; P.y = TIEN.y; step(3); const m1 = G.money; tnOpen('cho'); click('BÁN CÀ PHÊ'); o.sold = [G.money - m1, gtHas()]; GTH.lt = 100; click('ĐỘT PHÁ'); o.dp = [GTH.dp, GTH.lt]; closeShop(); step(2); o.max = TNP.max;
    // 5. a gang on the island: goes for a vein, the sect defends it
    GTH.hang = {}; run('dao');
    // 6. disciples among the city's people
    P.x = S.x + 20; P.y = S.y; step(200); for (let i = 0; i < 40; i++) { GTH.walkT = 0; gtWalkers(0.1); } o.walk = peds.filter(q => q.look.tien).length;
    const sv = JSON.parse(JSON.stringify(gtSaveData())); gtRestore(null); o.empty = [GTH.lt, GTH.dp]; gtRestore(sv); o.back = [GTH.lt === sv.l, GTH.dp === sv.d]; gtRestore({ l: 'x', d: 99, r: [1e9], h: { cafe: 1e9, bom: 3 }, n: 5 }); o.junk = [GTH.lt, GTH.dp, gtHas()]; return o;
  });
  ok(R.quiet, 'chưa tới Cõi Tu Tiên thì hai bên chưa đánh nhau'); ok(R.spot, 'chợ hai cõi đứng chỗ trống, không giữa đường');
  for (const q of R.raid) ok(q[1] >= 2 && q[1] <= 131 && q[2] && q[2][0] > 0 && q[2][1] > 0 && !q[3] && q[5], 'trận ' + q[0] + ': hai bên trúng đòn, có kết quả, dọn sạch ' + JSON.stringify(q)); ok(R.left === 0, 'xong trận thì môn đồ rút đi: ' + R.left);
  ok(!R.stars, 'nổ súng giữa trận không bị truy nã'); ok(R.gang[0][0] > 0 && R.gang[0][1] < 0 && R.gang[1] && R.gang[2], 'giúp băng: băng trả tiền, tông môn ghét ' + JSON.stringify(R.gang)); ok(R.sect[1] >= 18, 'giúp tông môn: được linh thạch ' + JSON.stringify(R.sect));
  ok(R.gain.every(v => v > 1.05 && v < 2.6) && R.same, 'mua bên này bán bên kia có lãi: ' + R.gain.map(v => v.toFixed(2))); ok(R.hint && R.act === 'shop', 'tới chợ bấm G'); ok(R.cap === 6, 'tay xách được 6 món: ' + R.cap); ok(R.fly === false, 'xách hàng thì không ngự kiếm được'); ok(R.sold[0] > 6000 && R.sold[1] === 5, 'bán được hàng trên đảo: ' + R.sold); ok(R.dp[0] === 1 && R.dp[1] === 80 && R.max >= 110, 'đột phá thêm linh lực: ' + R.dp + ' ' + R.max);
  ok(R.walk >= 1 && R.walk <= 4, 'vài môn đồ đi dạo trong phố: ' + R.walk); ok(R.empty.join() === '0,0' && R.back.every(Boolean), 'lưu, mở lại đúng'); ok(R.junk.join() === '0,10,14', 'bản lưu hỏng không làm sập: ' + R.junk);
  ok(!g.errors.length, 'không lỗi: ' + g.errors.slice(0, 2)); await g.browser.close(); T.done();
})().catch(e => { console.log('LỖI', e.message.slice(0, 600)); process.exit(1); });
