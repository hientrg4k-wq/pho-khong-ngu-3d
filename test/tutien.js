// The land of the immortals (1g2-tutien.js, 3z6-tutien.js, 6zzz9-tutien.js): avenue, stair, robes, spells, sects, shops, save
const { openGame, checker } = require('./lib.js');
(async () => {
  const g = await openGame(), p = g.page, T = checker('tutien'), ok = (c, t) => T.check(t, !!c);
  const R = await p.evaluate(() => {
    const o = {}, step = (n, d = 0.05) => { for (let i = 0; i < n; i++) update(d, d); }; CHEAT.god = true; BIKERS.on = false; GANG.spawnT = GANG.clashT = 9999; G.mission = null; G.clockLock = G.clock = 10 * 60;
    // 1. the avenue: five lanes each way, open road from the old map to the gate, on land all the way
    const E = [...TIEN.W.values()].filter(w => w === 150), Y = TIEN.y; o.lanes = [0, 1, 2, 3, 4].map(tienLane); o.edges = E.length; o.block = []; for (let x = TIEN.sx + 200; x < TIEN.loop.x - TIEN.loop.r; x += 20) for (const k of o.lanes) for (const s of [-1, 1]) if (solidAt(x, Y + s * k) || surfaceAt(x, Y + s * k) === 'water') o.block.push([x, s * k]);
    o.far = TIEN.x - TIEN.r - SPAN;
    // 2. there at once from SỰ KIỆN; the robe comes by itself, three spells as a gift
    const lk = JSON.stringify(P.look); o.go = tnGo(); step(4); o.on = TNP.on; o.robe = !!P.look.tien; o.eq = TNP.eq.slice(); o.wp = P.weapon; o.free = !solidAt(P.x, P.y); o.n = [TNF.L.length, TNA.L.length];
    // 3. spells: cost linh lực, strike where the mouse points, cold ones hold them; no stars on the island
    const foe = TNF.L.find(f => f.sect === 1 && !f.lead), put = (f, x, y) => { f.x = x; f.y = y; f.vx = f.vy = 0; }; put(foe, P.x + 160, P.y); const h0 = foe.hp, m0 = TNP.mana; TNP.k = 1; P.aim = 0; AIMPT.x = foe.x; AIMPT.y = foe.y; P.fireCD = 0; tnFire(); o.cost = m0 - TNP.mana; for (let i = 0; i < 40 && TNP.hits.length; i++) { put(foe, P.x + 160, P.y); step(1); } o.ice = [h0 - foe.hp, foe.zapT > G.t || foe.st === 'down']; o.stars = G.stars;
    P.hp = 100; TNP.mana = 100; TNP.cd = 0; TNP.k = 2; tnFire(); o.heal = P.hp; TNP.mana = 3; TNP.cd = 0; const c0 = TNP.n.cast; tnFire(); o.dry = TNP.n.cast === c0; TNP.mana = 100; tnLearn('khien', true); TNP.k = TNP.eq.indexOf('khien'); TNP.cd = 0; tnFire(); const god = CHEAT.god; CHEAT.god = false; const hp = P.hp; hurtPlayer(50); o.sh = P.hp === hp; TNP.sh = 0; hurtPlayer(20); o.sh2 = P.hp < hp; CHEAT.god = god; P.hp = PLAYER_HP;
    const y0 = tnCur().k; sungKey(); o.next = tnCur().k !== y0;
    // a gun and a sword reach them too
    put(foe, P.x + 60, P.y); foe.hp = 210; foe.st = 'go'; const r = rayHit(P.x, P.y, 1, 0, 300, 'player'); o.ray = r && r.kind; 
    // 4. the sects: a raid on a vein, they fight and fall, the vein changes hands; the player joins, helps, gets merit and rank
    P.x = TIEN.gate.x + 60; P.y = Y; TNP.me = -1; tnWarStart(1, TNV[0]); for (const f of TNF.L) if (f.V) { const a = f.id * 1.7; put(f, TNV[0].x + Math.cos(a) * 90, TNV[0].y + Math.sin(a) * 90); } let down = 0; for (let i = 0; i < 700; i++) { step(1); down = Math.max(down, TNF.L.filter(f => f.st === 'down').length); } o.down = down; o.inside = TNF.L.every(f => tienD(f.x, f.y) < 0 && !solidAt(f.x, f.y));
    if (TNW.on) tnWarEnd(); TNP.me = 0; TNP.pt = 0; TNV[0].own = 2; tnWarStart(0, TNV[0]); for (const f of TNF.L) if (f.sect === 2) { f.st = 'down'; f.downT = 99; } P.x = TNV[0].x; P.y = TNV[0].y; for (let i = 0; i < 1500 && TNW.on; i++) step(1); o.cap = [TNV[0].own, TNP.pt, TNP.n.cap]; tnMerit(30); o.rank = tnRank();
    // 5. the six houses and the three leaders open; all 5064 effects have a name, a price and a cost
    o.shop = []; for (const b of TIEN_B) if (b.t === 'shop') { P.x = b.x; P.y = Y + b.s * 140; if (!tnHint() || solidAt(P.x, P.y)) o.shop.push(b.k); tnAction(); if (G.state !== 'shop' || !document.querySelectorAll('#shopList .btn').length) o.shop.push(b.k + '!'); closeShop(); if (G.state !== 'play' || TNP.open) o.shop.push(b.k + '?'); }
    o.lead = 0; for (const f of TNF.L) if (f.lead) { f.st = 'go'; f.mad = 0; P.x = f.x + 14; P.y = f.y; if (tnLeadNear() === f) { tnOpen('mon', f); if (G.state === 'shop') o.lead++; closeShop(); } }
    G.money = 1e6; TNP.robes = [0]; tnOpen('ao'); document.querySelectorAll('#shopList .btn')[3].click(); closeShop(); step(1); o.buy = [TNP.robe, G.money < 1e6, JSON.stringify(P.look.tien.c) === JSON.stringify(tnLook(3).c)];
    // 6. saved and read back; back in the city his own clothes are on again
    const sv = JSON.parse(JSON.stringify(tnSaveData())); tnRestore(null); o.empty = [TNP.eq.length, TNP.me]; tnRestore(sv); o.back = [TNP.eq.length === sv.e.length, TNP.me === sv.me, TNP.pt === sv.pt, TNV[0].own === sv.v[0], P.ammo.phep === Infinity]; tnRestore({ e: ['x', 9e9], me: 7, r: 99, v: ['a'] }); o.junk = [TNP.eq.length, TNP.me, TNP.robe]; tnRestore(sv);
    P.x = 2330; P.y = AVE_Y + 60; step(3); o.home = [!P.look.tien, TNF.L.length, TNP.on];
    return o;
  });
  ok(R.edges > 0 && R.lanes.length === 5 && R.lanes.every((v, i) => !i || v > R.lanes[i - 1] + 20), 'đại lộ có 5 làn mỗi chiều'); ok(!R.block.length, 'suốt đại lộ không có gì chắn: ' + JSON.stringify(R.block.slice(0, 3)));
  ok(R.go && R.on && R.free, 'từ SỰ KIỆN tới thẳng cổng'); ok(R.robe, 'tự khoác áo tu tiên'); ok(R.eq.length === 3 && R.wp === 'phep', 'được tặng ba chiêu'); ok(R.n[0] >= 9 && R.n[1] > 15, 'có môn đồ và dân trên đảo: ' + R.n);
  ok(R.cost === 20 && R.ice[0] > 20 && R.ice[1], 'Hàn Băng Phách trúng chỗ chuột chỉ, đóng băng: ' + R.ice); ok(!R.stars, 'thi pháp trên đảo không bị truy nã'); ok(R.heal >= 250, 'Hồi Xuân Thuật hồi máu: ' + R.heal); ok(R.dry, 'hết linh lực thì không ra chiêu'); ok(R.sh && R.sh2, 'Kim Liên che đòn, hết phép lại mất máu'); ok(R.next, 'phím Y đổi chiêu'); ok(R.ray === 'tien', 'súng bắn trúng môn đồ');
  ok(R.down >= 2, 'hai phái đánh nhau, có người ngã: ' + R.down); ok(R.inside, 'không ai lọt tường, rơi xuống biển'); ok(R.cap[0] === 0 && R.cap[1] >= 40 && R.cap[2] === 1, 'cùng tông môn chiếm linh mạch: ' + R.cap); ok(R.rank === 1, 'đủ công trạng thì lên Nội môn đệ tử');
  ok(!R.shop.length, 'sáu nhà đều vào được: ' + R.shop); ok(R.lead === 3, 'gặp được ba chưởng môn: ' + R.lead); ok(R.buy[0] === 3 && R.buy[1] && R.buy[2], 'mua áo mới, mặc ngay'); ok(R.empty[0] === 0 && R.empty[1] === -1 && R.back.every(Boolean), 'lưu, mở lại đúng: ' + R.back); ok(R.junk.join() === '0,-1,0', 'bản lưu hỏng không làm sập: ' + R.junk); ok(R.home[0] && !R.home[1] && !R.home[2], 'về phố mặc lại áo cũ, đảo nghỉ');
  // the stair on foot, with the keys
  const S = await p.evaluate(() => { P.x = TIEN.the.x0 - 30; P.y = TIEN.y; P.ez = 0; step2(4); function step2(n) { for (let i = 0; i < n; i++) update(0.05, 0.05); } CAM.yaw = 0; let top = 0; for (let i = 0; i < 500; i++) { P.x += 5; step2(1); top = Math.max(top, P.ez || 0); if (P.x > TIEN.the.x1 + 60) break; } return [Math.round(top), Math.round(P.ez)]; });
  ok(S[0] > 165 && S[1] > 165, 'leo hết bậc thang lên chính điện: ' + S);
  ok(!g.errors.length, 'không lỗi: ' + g.errors.slice(0, 2)); await g.browser.close(); T.done();
})().catch(e => { console.log('LỖI', e.message.slice(0, 600)); process.exit(1); });
