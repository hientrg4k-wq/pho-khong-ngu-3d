// Chỗ vào được (6zm-places.js): shops, salon and stores you walk into, the beach with its bar, pier and
// sea to swim in, the market hall whose people talk to each other
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame({ width: 800, height: 600 });
  const c = checker('places');
  const r = await page.evaluate(() => {
    const out = {};
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const put = (x, y, ez) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = ez || 0; P.ezv = 0; P._ef = ELEV_F; P._ex = x; P._ey = y; };
    const walk = (tx, ty, s) => { IN.keys.clear(); IN.codes.clear(); IN.keys.add('w'); for (let i = 0; i < s * 60; i++) { CAM.yaw = Math.atan2(ty - P.y, tx - P.x); CAM.userT = 0; step(1); if (Math.hypot(tx - P.x, ty - P.y) < 3) break; } IN.keys.clear(); step(5); };
    setStars(0); HQ.guard = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; BIKERS.on = false;
    G.money = 1e6; G.clockLock = 15 * 60; P.hp = PLAYER_HP;
    out.kinds = {}; for (const H of STORES) out.kinds[H.st] = (out.kinds[H.st] || 0) + 1;
    out.shops = SHOPS.every(S => S.H && S.H.shop === S);
    // walk into one of each kind through the door; the walls hold; somebody is there to sell
    out.enter = {}; out.bad = [];
    for (const st in STORE_K) {
      const H = STORES.find(q => q.st === st); clearGangs(); GANG.spawnT = 9999; put(...hmPt(H, 0, -13)); step(35); walk(...hmPt(H, 0, 13), 5);
      const e = out.enter[st] = { in: HOMES.inside === H, hint: computeHint()[0], sell: H.peds.some(p => p.job && p.job.role === 'seller') };
      walk(...hmPt(H, H.len, 13), 2.5); e.hold = homeAt(P.x, P.y) === H;
      if (!e.in || !e.sell || !e.hold || !/NHẤN G/.test(e.hint)) out.bad.push([st, e]);
      put(...hmPt(H, 0, 12)); step(3);
      if (st === 'gun') { teamAction(); out.gunOpen = G.state === 'shop'; const m = G.money; buyGun(GUN_SHOP.findIndex(q => q.k === 'rifle')); out.gunBuy = G.money < m && P.ammo.rifle > 0; closeShop(); }
      if (st === 'car') { render(); out.show = SALON.cars && SALON.cars.length; out.notTraffic = SALON.cars && !SALON.cars.some(v => vehicles.includes(v)); }
      if (st === 'pho') { P.hp = PLAYER_HP * 0.3; storeAction(H); storyChoose(0); out.pho = P.hp > PLAYER_HP * 0.6 && !!CLP.sit; step(30); out.phoSit = !!CLP.sit; clStand(); }
      if (st === 'toc') { storeAction(H); aoPick("nhuom", "vang"); aoPick("nhuom", "vang"); aoPick("toc", "vuot"); aoPick("toc", "vuot"); closeShop(); out.hair = !!P.look.ao && P.look.ao.col === "#d9b04a" && P.look.ao.toc === 12; }
      if (st === 'thu') { P.hp = 10; storeAction(H); storyChoose(0); out.heal = P.hp === PLAYER_HP; }
      if (st === 'net') { storeAction(H); storyChoose(0); out.net = !!CLP.sit; clStand(); }
    }
    // customers come in by themselves, buy and leave
    const S1 = STORES.find(q => q.st === 'pho'); put(...hmPt(S1, 0, -30)); const a0 = CLG.arrived, l0 = CLG.left; let sat = 0;
    for (let k = 0; k < 90 || k < 240 && CLG.left === l0; k++) { step(60); if (S1.peds.some(p => p.job && p.job.role === 'guest' && p.job.sit)) sat++; }
    out.guest = { came: CLG.arrived - a0, left: CLG.left - l0, sat, stuck: CLG.stuck || 0 };
    // drawing it all does not throw
    try { put(...hmPt(SALON.H, 0, 10)); step(5); render(); out.draw = true; } catch (e) { out.draw = String(e); }
    return out;
  });
  const b = await page.evaluate(() => {
    const out = {}, B = BEACH;
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const put = (x, y, ez) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = ez || 0; P.ezv = 0; P._ef = ELEV_F; P._ex = x; P._ey = y; };
    const walk = (tx, ty, s) => { IN.keys.clear(); IN.codes.clear(); IN.keys.add('w'); for (let i = 0; i < s * 60; i++) { CAM.yaw = Math.atan2(ty - P.y, tx - P.x); CAM.userT = 0; step(1); if (Math.hypot(tx - P.x, ty - P.y) < 3) break; } IN.keys.clear(); step(5); };
    if (CLP.sit) clStand(); P.hp = PLAYER_HP;
    // from the road down the sand into the sea, out to the buoys and no further, and back
    put(300, 9960); step(60); out.people = B.V.peds.length; out.roles = [...new Set(B.V.peds.map(p => p.job && p.job.role))];
    put(-40, 9900); step(5); const z0 = P.ez; walk(-150, 9900, 20); out.wade = +P.ez.toFixed(1); walk(-250, 9900, 20); out.swim = +P.ez.toFixed(1); out.swims = B.swims;
    walk(-420, 9900, 18); out.out = Math.round(P.x); walk(30, 9900, 60); out.back = Math.round(P.x); out.dry = +P.ez.toFixed(1); out.z0 = +z0.toFixed(1);
    // the pier: up on it, all the way to the end, the rail holds
    const p = B.pier; put(p.x0 + 24, p.y); step(3); walk(-60, p.y, 26); out.pier = +P.ez.toFixed(1); walk(p.x1 + 6, p.y, 26); out.pierEnd = [Math.round(P.x), +P.ez.toFixed(1)]; walk(-280, p.y + 60, 7); out.rail = Math.round(Math.abs(P.y - p.y));
    // a car driven at the sea does not get away over the water
    const v = makeVehicle('sedan', -20, 9700, Math.PI, { role: 'player' }); v.keep = true; put(v.x, v.y + 14); enterCar(v); for (let i = 0; i < 60 * 7; i++) { IN.keys.add('w'); step(1); } IN.keys.clear(); out.carX = Math.round(v.x); exitCar(true); vehicles.splice(vehicles.indexOf(v), 1);
    // a lounger: lie down, health comes back slowly
    const L = B.loungers.find(L => !B.V.peds.some(p => p.job && p.job.sit && dist(p.x, p.y, L.x, L.y) < 20)); put(L.x - 11, L.y); step(2); out.loHint = placeHint(); P.hp = PLAYER_HP * 0.5; placeAction(); out.lie = !!(CLP.sit && CLP.sit.lounge); const h0 = P.hp; step(120); out.rest = P.hp > h0; clStand();
    put(B.kem[0] - 22, B.kem[1]); step(2); out.kem = placeHint(); { const h = P.hp; placeAction(); storyChoose(0); out.kemBuy = P.hp > h; }
    // the bar on the sand, open in the daytime: staff, a stool, a dance
    const W = B.bar; put(...clPt(W, 0, 20)); step(60); out.barHint = clHint(); out.barRoles = ['tend', 'dj', 'dance'].every(k => W.peds.some(p => p.job && p.job.role === k)); clSitBar(W); out.stool = !!(CLP.sit && CLP.sit.bar); step(20); clStand();
    out.ball = B.hits || 0; try { render(); out.draw = true; } catch (e) { out.draw = String(e); }
    G.clockLock = 23 * 60; step(120); out.night = [B.V.peds.length, W.peds.length > 5]; G.clockLock = 15 * 60;
    return out;
  });
  const m = await page.evaluate(() => {
    const out = {};
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = 0; P._ef = ELEV_F; P._ex = x; P._ey = y; };
    const walk = (tx, ty, s) => { IN.keys.clear(); IN.codes.clear(); IN.keys.add('w'); for (let i = 0; i < s * 60; i++) { CAM.yaw = Math.atan2(ty - P.y, tx - P.x); CAM.userT = 0; step(1); if (Math.hypot(tx - P.x, ty - P.y) < 3) break; } IN.keys.clear(); step(5); };
    const cx = MK.r.cx, I = MK.r.in; put(cx, I.y0 - 30); step(60); out.before = MK.inside;   // the north gate (Cô Ba stands at the south one)
    walk(cx, MK.r.cy - 80, 25); out.inside = MK.inside; { const m0 = CAM.mode; CAM.mode = 2; out.cam = homeCamOn(); CAM.mode = m0; } out.stalls = MK.stalls.length; out.types = new Set(MK.stalls.map(S => S.type)).size;
    // straight through and out of the far gate
    walk(cx, MK.r.cy - 16, 15); walk(I.x0 - 20, MK.r.cy - 16, 35); out.through = !MK.inside && P.x < I.x0;
    put(cx - 60, MK.y0 + 93); let worst = 0, inSt = 0; for (let k = 0; k < 90; k++) { step(60); worst = Math.max(worst, MK.V.peds.length); for (const p of MK.V.peds) if (p.job && (p.job.role === 'ms' || p.job.role === 'porter') && solidAt(p.x, p.y)) inSt++; }
    out.talk = Object.assign({}, MK.n), out.done = MK.done; out.deals = MK.deals; out.bags = MK.V.peds.filter(p => p.job && p.job.bag).length; out.side = MK.side || 0; out.peds = worst; out.inSt = inSt;
    const near = MK.stalls.filter(S => dist(S.x, S.vy, P.x, P.y) < 100); out.manned = near.filter(S => S.p).length / near.length;
    out.hint = clHint(); try { render(); out.draw = true; } catch (e) { out.draw = String(e); }
    // a shot in the hall: the talking stops, people run
    panicAround(P.x, P.y, 300); step(30); out.panic = MK.V.peds.length; step(60 * 3); out.talksAfter = MK.talks.every(T => T.a.job && T.b.job);
    return out;
  });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(b)); console.log(JSON.stringify(m));
  c.check('có tiệm súng, salon, phở, cắt tóc, tạp hoá, nhà thuốc, quán net, phòng gym, quần áo, tiệm vàng', r.shops && Object.keys(r.kinds).length === 10 && Object.values(r.kinds).reduce((a, q) => a + q, 0) >= 13, JSON.stringify(r.kinds));
  c.check('đi bộ vào từng loại cửa hàng qua cửa, tường chắn, có người bán, có lời nhắc G', !r.bad.length, JSON.stringify(r.bad));
  c.check('mua súng ở trong tiệm', r.gunOpen && r.gunBuy);
  c.check('salon có xe trưng bày (không phải xe chạy ngoài đường)', r.show >= 5 && r.notTraffic, r.show);
  c.check('ăn phở, làm tóc, mua thuốc, chơi net', r.pho && r.phoSit && r.hair && r.heal && r.net);
  c.check('khách NPC tự vào ăn phở rồi về', r.guest.came >= 2 && r.guest.sat > 0 && r.guest.left >= 1 && !r.guest.stuck, JSON.stringify(r.guest));
  c.check('bãi biển có người tắm, nằm, đi dạo, chơi bóng, cứu hộ', b.people >= 20 && ['sun', 'swim', 'stroll', 'ball', 'guard', 'kem', 'kid'].every(k => b.roles.includes(k)), b.people);
  c.check('lội xuống biển, bơi tới phao rồi quay vào bờ', b.wade < -6 && b.swim < -12 && b.out > -345 && b.out < -250 && b.back > 10 && b.dry === 0 && b.swims >= 1, JSON.stringify([b.z0, b.wade, b.swim, b.out, b.back, b.dry]));
  c.check('đi ra cuối cầu cảng, lan can giữ', b.pier >= 6 && b.pierEnd[0] < -270 && b.pierEnd[1] >= 6 && b.rail < 12, JSON.stringify([b.pier, b.pierEnd, b.rail]));
  c.check('ô tô không chạy được ra biển', b.carX > -230, b.carX);
  c.check('nằm ghế hồi máu, mua dừa', /NẰM GHẾ/.test(b.loHint || '') && b.lie && b.rest && /DỪA/.test(b.kem || '') && b.kemBuy);
  c.check('bar bãi biển mở ban ngày, có người pha chế, DJ, người nhảy, ngồi quầy được', b.barRoles && b.stool && /COCKTAIL/.test(b.barHint || ''), b.barHint);
  c.check('đánh bóng chuyền', b.ball > 5, b.ball);
  c.check('đêm: bãi vắng, bar vẫn đông', b.night[0] === 0 && b.night[1], JSON.stringify(b.night));
  c.check('đi bộ vào chợ và ra bằng cổng khác', !m.before && m.inside && m.cam && m.through && m.stalls === 96 && m.types >= 8);
  c.check('sạp quanh người chơi có người bán', m.manned > 0.7, m.manned);
  c.check('NPC trong chợ nói chuyện với nhau: mặc cả, buôn chuyện, gặp nhau', m.talk.haggle >= 3 && m.talk.gossip >= 2 && m.done >= 4 && m.deals >= 1, JSON.stringify([m.talk, m.done, m.deals, m.side]));
  c.check('người đi chợ không đi xuyên sạp', m.inSt < 12, m.inSt);
  c.check('chợ không có thêm chức năng, có súng nổ thì bỏ chạy', !m.hint && m.panic < 12 && m.talksAfter, JSON.stringify([m.hint, m.panic]));
  c.check('vẽ không lỗi', r.draw === true && b.draw === true && m.draw === true, JSON.stringify([r.draw, b.draw, m.draw]));
  c.check('không lỗi', !errors.length, errors.slice(0, 3).join(' | '));
  await browser.close();
  c.done();
})();
