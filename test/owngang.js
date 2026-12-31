// Băng riêng (6zg-owngang.js): a Phó đại ca breaks away and founds a gang: name, colour, HQ, đàn em, saving, disbanding.
// Run: npm run build && node test/owngang.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('owngang');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const goTo = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y; };
    GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; GANG.wars = false; G.stars = 0; CHEAT.god = true;
    const O = OWN.hq;
    res.hq = !!O && Math.min(...GANG_HQ.map(H => dist(H.x, H.y, O.x, O.y))) > 900 && !solidAt(O.x, O.y);
    res.noGang = ownWhy();
    // a member of Hắc Long, not yet high enough
    G.gang = 0; G.rep = 100; G.money = 500000;
    res.lowRank = ownWhy();
    const H0 = GANG_HQ[0]; openHQ(H0);
    const fb = document.getElementById('hqFound');
    res.btnLow = !fb.hidden && fb.disabled && /CẦN LÊN CẤP/.test(fb.textContent);
    G.rep = 320; hqRender();
    res.btnOk = !fb.hidden && !fb.disabled && /200\.000/.test(fb.textContent);
    // the button asks for a name, then a colour
    fb.click();
    res.ask1 = G.state === 'choice' && document.querySelectorAll('#choiceList button').length === 4;
    storyChoose(1);
    res.ask2 = G.state === 'choice' && /KIM BÁO/.test(document.getElementById('choiceT').textContent);
    const m0 = G.money;
    storyChoose(2);
    res.own = G.own && G.own.name === 'Kim Báo' && G.own.col === 2 && myGang() === OWN.def && OWN.def.name === 'Kim Báo';
    res.paid = m0 - G.money === OWN_COST;
    res.look = P.look.shirt === OWN_COLS[2].shirt && G.ownLook && G.ownLook.shirt !== P.look.shirt;
    res.mates = mates.filter(m => m.gang === 'own').length;
    res.rep = G.rep === 320 && rank() === OWN_RANK && G.gang === -1;
    res.sides = rivalCrew({ def: GANG_DEFS[0] }) && friendlyCrew({ def: OWN.def }) && !rivalCrew({ def: OWN.def });
    res.news = /tách ra lập băng Kim Báo/.test(GWAR.news[0] || '');
    // the HQ: guards in the gang's colours, the screen
    goTo(O.x, O.y + 20); HQ.guard = true; step(4);
    const guard = GANG.crews.find(cr => cr.hq === O);
    res.guard = !!guard && guard.def === OWN.def && friendlyCrew(guard);
    res.near = hqNear() === O;
    openHQ(O);
    res.screen = /KIM BÁO · CỦA ANH/.test(document.getElementById('hqName').textContent) && document.getElementById('hqJob').hidden && document.getElementById('hqFound').hidden
      && /GIẢI TÁN/.test(document.getElementById('hqQuit').textContent) && /đại ca/.test(document.getElementById('hqInfo').textContent);
    const n0 = mates.length; document.getElementById('hqHire').click();
    res.hire = mates.length === n0 + 1 && mates[mates.length - 1].gang === 'own' && mates[mates.length - 1].capCol === OWN_COLS[2].cap;
    closeHQ();
    res.list = hqList().length === GANG_HQ.length + 1;
    // saving: the gang and its đàn em come back
    const sd = hqSaveData(), ms = mateSaveData();
    hqRestore(null);
    res.cleared = !G.own && myGang() === null;
    hqRestore(sd); mates.length = 0; matesRestore(ms);
    res.restored = G.own && G.own.name === 'Kim Báo' && myGang() === OWN.def && P.look.shirt === OWN_COLS[2].shirt && mates.filter(m => m.gang === 'own').length === ms.length;
    // the gang world: the player's own gang moves on other gangs' zones by itself
    GWAR.on = true; let F = null;
    for (let k = 0; k < 80 && !(F && F.a === SIDE_ME); k++) { GWAR.fights.length = 0; F = gwarStart(true); }
    res.gwStart = !!F && F.a === SIDE_ME && /Kim Báo/.test(GWAR.news[0]);
    const live = !!F && gwarSpawn(F) && F.A.length > 0 && F.A.every(cr => cr.def === OWN.def && friendlyCrew(cr)) && F.A.every(cr => !!cr.war);
    const z0 = F && F.z; if (F) gwarEnd(F, true);
    res.gwWon = live && !!z0 && z0.own === SIDE_ME && /băng anh/.test(GWAR.news[0]) && /Kim Báo/.test(gwarBoard());
    GWAR.on = false; GWAR.fights.length = 0;
    // the "Băng của anh" screen (pause menu) and the HQ screen
    G.state = 'play'; openPause();
    res.pOwn = !document.getElementById('pOwn').hidden; openOwn();
    const ob = document.getElementById('ownBody').innerHTML;
    res.ownScr = !document.getElementById('ownScreen').hidden && /KIM BÁO/.test(ob) && /Khu đang giữ: <b>1<\/b>/.test(ob) && /Tiền mỗi ngày/.test(ob) && /đàn em đi theo/.test(ob);
    res.ownPay = ownStats().zPay === ZONE_PAY * rankZoneK();
    closeOwn(); closePause();
    openHQ(OWN.hq); res.hqBoard = /Tiền mỗi ngày/.test(document.getElementById('hqNews').innerHTML); closeHQ();
    // a rival gang hits the HQ: defend it
    G.state = 'play'; P.x = OWN.hq.x + 40; P.y = OWN.hq.y; cam.x = P.x; cam.y = P.y;
    const rm0 = G.money; ownRaidStart(GANG_DEFS[0]);
    res.raidOn = !!OWNR.on && /trụ sở/.test(GWAR.news[0]) && !!G.waypoint;
    ownRaidUpdate(0.1);
    const R = OWNR.on;
    res.raidSpawn = !!R && R.spawned && R.crews.length >= 2 && R.crews.every(cr => cr.hate === raidHate() && cr.def === GANG_DEFS[0]) && /còn/.test(ownRaidObjective()[0]);
    for (const cr of R.crews) for (const e of cr.members) e.state = 'down';
    ownRaidUpdate(0.1);
    res.raidWon = !OWNR.on && OWNR.won === 1 && G.money === rm0 + OWN_RAID_PAY;
    // and lose it: money and the nearest zone go
    const zn = ZONES.filter(z => z.own === SIDE_ME).length, m1 = G.money;
    ownRaidStart(GANG_DEFS[1]); ownRaidUpdate(0.1); OWNR.on.t = 0.05; ownRaidUpdate(0.1);
    res.raidLost = !OWNR.on && OWNR.lost === 1 && G.money === m1 - Math.min(m1, OWN_RAID_LOSS) && ZONES.filter(z => z.own === SIDE_ME).length === zn - 1;
    // đàn em giữ khu: post them from the HQ, they stand in the zone, pay more, may hold it alone
    const Z = ZONES.find(z => z.own !== SIDE_ME); Z.own = SIDE_ME; Z.gd = 0;
    while (mates.length < 3) hireGangMate('own');
    const mn = mates.length; openHQ(OWN.hq);
    res.gdBtn = !document.getElementById('hqPost').hidden && !document.getElementById('hqPost').disabled;
    document.getElementById('hqPost').click(); document.getElementById('hqPost').click();
    res.gdPost = Z.gd === 2 && mates.length === mn - 2 && /2/.test(document.getElementById('hqRecall').textContent) && /Đàn em giữ khu: <b>2/.test(document.getElementById('hqNews').innerHTML);
    closeHQ();
    res.gdPay = zonePay(Z) === ZONE_PAY * rankZoneK() * 1.25;
    P.x = Z.cx + 300; P.y = Z.cy; cam.x = Z.cx; cam.y = Z.cy; zgdUpdate();
    const gc = GANG.crews.find(c => c.zgd === Z);
    res.gdCrew = !!gc && gc.members.length === 2 && friendlyCrew(gc);
    gc.members[0].state = 'down'; zgdUpdate();
    res.gdLoss = Z.gd === 1;
    let held = 0; const rnd = Math.random; Math.random = () => 0.1;
    Z.gd = 2; held = zgdHold(Z) ? 1 : 0; Math.random = () => 0.99; const lost = !zgdHold(Z) && Z.gd === 0; Math.random = rnd;
    res.gdHold = held === 1 && lost;
    Z.gd = 1; res.gdSave = hqSaveData().zgd[ZONES.indexOf(Z)] === 1;
    const ml = mates.length; zgdRecall(); res.gdBack = Z.gd === 0 && mates.length === ml + 1;
    // the map and 3D draw it
    res.draw = (() => { try { render(); return 'ok'; } catch (e) { return String(e); } })();
    // disbanding
    document.getElementById('hqQuit') && (openHQ(O), document.getElementById('hqQuit').click(), closeHQ());
    res.gone = !G.own && !myGang() && mates.every(m => m.gang !== 'own') && P.look.shirt !== OWN_COLS[2].shirt && hqList().length === GANG_HQ.length;
    return res;
  });
  c.check('có chỗ cho trụ sở băng riêng, xa các trụ sở khác', r.hq, r);
  c.check('chưa vào băng thì không lập được', /chưa vào băng/.test(r.noGang), r.noGang);
  c.check('chưa đủ cấp thì nút báo lý do', /cấp/.test(r.lowRank) && r.btnLow, r.lowRank);
  c.check('Phó đại ca có tiền thì bấm được', r.btnOk);
  c.check('chọn tên rồi chọn màu áo', r.ask1 && r.ask2);
  c.check('lập băng: tên, màu áo, trả tiền, giữ uy tín', r.own && r.paid && r.look && r.rep, r);
  c.check('có đàn em mặc màu băng', r.mates === 3, r.mates);
  c.check('băng cũ thành đối thủ, băng mình là bạn', r.sides);
  c.check('có tin nóng về băng mới', r.news);
  c.check('trụ sở có người canh của băng mình', r.guard && r.near);
  c.check('màn hình trụ sở của anh: thuê đàn em, giải tán, không nhận việc', r.screen && r.hire, r);
  c.check('bản đồ có thêm trụ sở', r.list);
  c.check('băng riêng tự đi chiếm khu (tin nóng, đàn em đánh, khu về tay anh)', r.gwStart && r.gwWon, [r.gwStart, r.gwWon]);
  c.check('màn hình Băng của anh: số khu, đàn em, tiền mỗi ngày (menu và trụ sở)', r.pOwn && r.ownScr && r.ownPay && r.hqBoard, [r.pOwn, r.ownScr, r.ownPay, r.hqBoard]);
  c.check('băng khác kéo tới đánh trụ sở: tin nóng, ghim đường, người tới đánh', r.raidOn && r.raidSpawn, [r.raidOn, r.raidSpawn]);
  c.check('giữ được trụ sở thì có thưởng; thua thì mất tiền và một khu', r.raidWon && r.raidLost, [r.raidWon, r.raidLost]);
  c.check('cử đàn em giữ khu từ trụ sở (nút, số người, bảng Băng của anh)', r.gdBtn && r.gdPost, [r.gdBtn, r.gdPost]);
  c.check('đàn em đứng giữ khu, gục là mất người; khu có người giữ thu thêm 25%', r.gdCrew && r.gdLoss && r.gdPay, [r.gdCrew, r.gdLoss, r.gdPay]);
  c.check('anh vắng mặt: đàn em có khi tự giữ được khu; lưu được; gọi về được', r.gdHold && r.gdSave && r.gdBack, [r.gdHold, r.gdSave, r.gdBack]);
  c.check('lưu và tải lại băng cùng đàn em', r.cleared && r.restored);
  c.check('giải tán băng: đàn em về, mặc lại đồ cũ', r.gone);
  c.check('vẽ không lỗi', r.draw === 'ok' && g.errors.length === 0, [r.draw, g.errors.slice(0, 3)]);
  await g.browser.close();
  c.done();
})();
