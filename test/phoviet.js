// Phố Việt (6zn-phoviet.js): dây điện, cờ, giấy dán, băng rôn khắp game; quán trà đá ngồi được; loa phường đúng giờ
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame({ width: 480, height: 270 });
  const c = checker('phoviet');
  const r = await page.evaluate(() => {
    const out = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const zone = p => p.x < -150 ? 'gialam' : p.y > SPAN + 150 ? 'nam' : p.y < -150 ? 'bac' : p.x > SPAN + 150 ? 'dong' : 'tp', cnt = L => L.reduce((o, p) => { const k = zone(p); o[k] = (o[k] || 0) + 1; return o; }, {});
    out.poles = cnt(PV.poles); out.flags = cnt([...PV.flags, ...PV.masts]); out.loa = cnt(PV.loa); out.tra = cnt(CL.V.filter(V => V.tra)); out.ban = PV.banners.length;
    out.onRoad = PV.poles.filter(p => edges.some(e => { const h = pvHalf(e); return h && distToSeg(p.x, p.y, nodes[e.a].x, nodes[e.a].y, nodes[e.b].x, nodes[e.b].y) < h; })).length;
    out.inHouse = PV.poles.filter(p => solidAt(p.x, p.y)).length;
    G.state = 'play'; P.inv = 1e9;
    // ngồi quán trà đá
    const V = CL.V.find(q => q.tra && zone(q) === 'tp'); G.clockLock = 10 * 60; [P.x, P.y] = clPt(V, 0, 6); step(90);
    out.staff = V.peds.map(p => p.job && p.job.role); out.hint = clHint(); G.money = 100000; const m0 = G.money; P.hp = PLAYER_HP * 0.5; clSitDown(V); step(5);
    out.sit = !!(CLP.sit && CLP.sit.V === V); out.paid = m0 - G.money; out.heal = P.hp > PLAYER_HP * 0.5; clStand(); step(5);
    // loa phường: trưa im, 6 giờ sáng kêu
    const l = PV.loa.find(q => zone(q) === 'tp'); P.x = l.x + 12; P.y = l.y + 12; step(60 * 3); out.noon = PV.played;
    G.clockLock = 6 * 60 + 5; step(60 * 14); out.morning = PV.played; out.heard = PV.heard;
    out.voices = PSAY.pvLoa.every(t => VOX_DATA['F|' + t]) && PSAY.pvTra.every(t => VOX_DATA['F|' + t] || VOX_DATA['M|' + t]);
    G.clockLock = 12 * 60; P.x = 6 * CELL; P.y = CELL; step(30); render(); out.draw = [R3.calls, Math.round(R3.tris / 1000)]; out.gl = gl.getError(); return out;
  });
  const all = o => ['tp', 'dong', 'gialam', 'nam', 'bac'].every(k => o[k] > 0);
  c.check('cột điện, cờ, loa phường có ở mọi vùng', all(r.poles) && all(r.flags) && all(r.loa), { p: r.poles, f: r.flags, l: r.loa });
  c.check('quán trà đá ở thành phố, Gia Lâm và ngoài thành phố; có băng rôn', r.tra.tp > 20 && r.tra.gialam > 5 && Object.keys(r.tra).length >= 3 && r.ban > 10, { t: r.tra, b: r.ban });
  c.check('cột điện không đứng giữa đường, không xuyên nhà', !r.onRoad && !r.inHouse, [r.onRoad, r.inHouse]);
  c.check('quán trà đá có người bán, có khách; ngồi uống, trả 5.000đ, hồi máu', r.staff.includes('tra') && r.sit && r.paid === 5000 && r.heal && /TRÀ ĐÁ/.test(r.hint), r);
  c.check('loa phường: trưa im, 6 giờ sáng phát', r.noon === 0 && r.morning >= 2 && r.heard >= 2 && r.voices, [r.noon, r.morning, r.heard, r.voices]);
  c.check('vẽ không lỗi', r.gl === 0, r.draw);
  await browser.close();
  c.done(errors);
})();
