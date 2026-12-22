// Nhà mở cửa + CÀ PHÊ KÍNH (6zl-homes.js): houses you walk into on the main map, a two-floor café whose
// stairs and balcony you really climb, and NPC guests who come in, climb, sit and go home again
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame({ width: 800, height: 600 });
  const c = checker('homes');
  const r = await page.evaluate(() => {
    const out = {};
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const put = (x, y, ez) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = ez || 0; P.ezv = 0; P._ef = ELEV_F; P._ex = x; P._ey = y; };
    // walk toward a point with W, the camera behind
    const walk = (tx, ty, s) => { IN.keys.clear(); IN.codes.clear(); IN.keys.add('w'); for (let i = 0; i < s * 60; i++) { CAM.yaw = Math.atan2(ty - P.y, tx - P.x); CAM.userT = 0; step(1); if (Math.hypot(tx - P.x, ty - P.y) < 3) break; } IN.keys.clear(); step(10); };
    G.money = 1e6; G.clockLock = 15 * 60; P.hp = PLAYER_HP;
    const homes = HOMES.list.filter(H => H.home), C = HOMES.cafe;
    out.homes = homes.length; out.cafe = !!C; out.cafeW = C && Math.round(C.len);
    // a house: the middle is open, the walls are solid; walk in through the door
    const H = homes[0], [mx, my] = hmPt(H, 0, 8), [wx, wy] = hmPt(H, -H.len / 2 + 0.5, H.D * 0.5);
    out.homeOpen = !solidAt(mx, my); out.homeWall = !!solidAt(wx, wy);
    put(...hmPt(H, 0, -14)); step(30);
    walk(...hmPt(H, 0, 12), 6);
    out.inHome = HOMES.inside === H; out.homeHint = clHint();
    step(60 * 6); out.residents = H.peds.length;
    // sideways into the wall: stays inside
    walk(...hmPt(H, -H.len, 12), 3); out.homeKeep = !!homeAt(P.x, P.y);
    const hp0 = P.hp = PLAYER_HP * 0.5; homeAction(H); storyChoose(0); out.water = P.hp > hp0;
    homeAction(H); storyChoose(1); out.tv = !!(CLP.sit && CLP.sit.home); clStand();
    // the café: walk in, the upper floor is hidden from downstairs, climb the stairs, out on the balcony
    put(...hmPt(C, 0, -14)); step(30);
    walk(...hmPt(C, 0, 10), 6);
    out.inCafe = HOMES.inside === C; out.cafeHint = clHint(); out.groundEz = Math.round(P.ez || 0);
    const st = C.L.st;
    walk(...hmPt(C, st.us, st.d0 - 6), 8);
    walk(...hmPt(C, st.us, st.d1 - 1), 8); out.stairTop = Math.round(P.ez || 0);
    walk(...hmPt(C, st.u1 + 8, st.d1 - 3), 4);
    walk(...hmPt(C, st.u1 + 8, 8), 8);
    walk(...hmPt(C, 0, 3), 6);
    out.balc = { ez: Math.round(P.ez || 0), d: Math.round(-clLocal(C, P.x, P.y).w) };
    walk(...hmPt(C, 0, -30), 3); out.railHold = { ez: Math.round(P.ez || 0), d: Math.round(-clLocal(C, P.x, P.y).w) };
    // sit upstairs and have a coffee
    C.peds.forEach(p => { if (p.job && p.job.sit && p.ez > 20) clQuit(p); });
    const dr = CLP.drunk = 0.8; clSitDown(C); out.sitUp = !!CLP.sit && (P.ez || 0) > 20 && CLP.drunk < dr; clStand();
    // NPC guests come, climb, sit, leave
    step(60 * 120);
    out.CLG = Object.assign({}, CLG); out.guestsUp = C.peds.filter(p => p.job && p.job.role === 'guest' && (p.ez || 0) > 20).length;
    return out;
  });
  console.log(JSON.stringify(r));
  c.check('8 nhà mở cửa + quán cà phê kính', r.homes >= 6 && r.cafe && r.cafeW >= 70, r.homes + ' nhà, quán rộng ' + r.cafeW);
  c.check('trong nhà trống, tường chắn', r.homeOpen && r.homeWall);
  c.check('đi vào nhà qua cửa', r.inHome && /CHÀO CHỦ NHÀ/.test(r.homeHint || ''), r.homeHint);
  c.check('có người nhà', r.residents >= 2, r.residents);
  c.check('tường giữ trong nhà', r.homeKeep);
  c.check('xin nước hồi máu, ngồi xem TV', r.water && r.tv);
  c.check('vào quán cà phê kính', r.inCafe && r.groundEz === 0 && /TẦNG 2/.test(r.cafeHint || ''), r.cafeHint);
  c.check('leo cầu thang lên tầng 2', r.stairTop >= 26, r.stairTop);
  c.check('ra ban công', r.balc.ez >= 26 && r.balc.d < 10, JSON.stringify(r.balc));
  c.check('lan can giữ trên ban công', r.railHold.ez >= 26 && r.railHold.d >= 0, JSON.stringify(r.railHold));
  c.check('ngồi uống cà phê tầng 2', r.sitUp);
  c.check('khách NPC tự đến, leo lên, ra về', r.CLG.arrived >= 4 && r.CLG.climbs >= 1 && r.CLG.left >= 1, JSON.stringify(r.CLG));
  c.check('không lỗi', !errors.length, errors.slice(0, 3).join(' | '));
  await browser.close();
  c.done();
})();
