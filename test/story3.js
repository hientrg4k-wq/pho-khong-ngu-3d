// Cốt truyện Hồi 4 (6zh-story3.js): NV13–NV16, the choices, the ending of Hồi 4
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('story3');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => { try { return (() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = window._res = {};
    const park = (v, x, y) => { v.x = x; v.y = y; v.vx = v.vy = 0; v.vf = 0; v.speed = 0; if (P.car === v) { P.x = x; P.y = y; } };
    const foot = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; };
    const drive = (x, y) => { let v = P.car; if (!v) { v = storyCar('sedan', x, y, 0, {}); enterCar(v); } park(v, x, y); };
    const kill = cs => { for (const cr of cs) if (cr) for (const e of cr.members) if (!e.story && e.state !== 'down') { e.hp = 0; e.state = 'down'; } };
    const next = () => { step(60 * 8); return G.mission; };
    G.money = 500000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0; HQ.guard = false; TURF.atkT = 1e9; BIZR.t = 1e9;
    NZ.enabled = false; HORDE.autoT = 1e9; CHEAT.god = true;
    STORY.noLead = true;
    STORY.done = 12; STORY.f = { ally: 1, spared: true, na: true, saved: 9 };
    res.n = STORY_NV.length; res.act = storyAct(13) === 4 && STORY_ACTS.length >= 4;

    // NV13: the ally's HQ, 3 waves of Bạch Ưng
    storyStart(13); const m13 = G.mission;
    res.nv13 = !!m13 && m13.nv === 13 && m13.H.def === GANG_DEFS[1] && !!m13.friend && G.clockLock === 21 * 60;
    foot(m13.H.x, m13.H.y); step(60 * 6);
    res.wave1 = m13.wave === 0 && m13.foes.length >= 2 && m13.foes.every(cr => cr.def === GANG_DEFS[3] && cr.hate > 0);
    let waves = 0;
    for (let k = 0; k < 12 && G.mission === m13; k++) { if (m13.wolf) res.wolf = m13.wolf.name === 'Sói Bạc'; waves = Math.max(waves, m13.wave + 1); kill(m13.foes); if (m13.wolf) { m13.wolf.hp = 0; m13.wolf.state = 'down'; } step(60 * 7); }
    res.win13 = STORY.done === 13 && waves === 3;

    // NV14: three vans on the north ring road
    const m14 = next();
    res.nv14 = !!m14 && m14.nv === 14 && !!m14.Q && dist(m14.end.x, m14.end.y, m14.Q.x, m14.Q.y) > 1500;
    drive(m14.Q.x, m14.Q.y + 200); step(30);
    res.vans = m14.stage === 'chase' && m14.vans.length === 3 && m14.vans.every(v => v.type === 'van' && v.hunting && v.driver === 'ai');
    const v0 = m14.vans[0], x0 = { x: v0.x, y: v0.y }; step(60 * 4);
    res.vanMoves = dist(v0.x, v0.y, x0.x, x0.y) > 60;
    for (const v of m14.vans) damageVehicle(v, 1e5); step(10);
    res.win14 = STORY.done === 14 && !G.mission;

    // NV15: up the pass, Khải's betrayal, spare him, down to the foot
    const m15 = next();
    res.nv15 = !!m15 && m15.nv === 15 && m15.stage === 'up';
    drive(m15.Z.x, m15.Z.y + 30); step(10);
    res.meet = m15.stage === 'meet' && !!m15.khai && m15.khai.name === 'Khải Râu';
    step(60 * 4);
    res.ambush = m15.stage === 'fight' && m15.crews.length === 3 && m15.crews.every(cr => cr.hate > 0);
    m15.khai.hp = m15.khai.max * 0.2; step(5);
    res.surr = m15.surr && m15.khai.state === 'surrender';
    kill(m15.crews); step(10);
    res.choice15 = G.state === 'choice'; storyChoose(0); step(5);
    res.spare = STORY.f.khai === true && m15.stage === 'down';
    drive(m15.foot.x, m15.foot.y); step(10);
    res.win15 = STORY.done === 15 && !G.mission;

    // NV16: Vinh Bạc on the bay bridge, hand him to the police
    const m16 = next();
    res.nv16 = !!m16 && m16.nv === 16 && Math.abs(m16.M.y - RING_BR.y) < 1;
    drive(m16.M.x - 800, m16.M.y); step(20);
    res.boss = !!m16.vinh && m16.vinh.name === 'Vinh Bạc' && m16.vinh.max === 1100 && m16.crews.length === 1;
    res.deck = m16.crews[0].members.filter(e => (e.ez || 0) > 30).length;
    drive(m16.M.x - 200, m16.M.y); step(20);
    res.fight16 = m16.stage === 'fight' && m16.crews[0].hate > 0;
    m16.vinh.hp = m16.vinh.max * 0.15; step(5); kill(m16.crews); step(10);
    res.choice16 = G.state === 'choice'; storyChoose(0); step(5);
    res.win16 = STORY.done === 16 && STORY.f.boss === 'jail' && !G.mission && STORY.next && STORY.next.nv === 17;
    { const said = []; let cutS = 0; for (let q = 0; q < 120 && !CUT.on; q++) { step(60); if (STORY.sub) said.push(STORY.sub.text); } cutS = STORY.subs.concat(STORY.sub || []).filter(q => /HỒI 4|Về nhà/.test(q.text)).length; res.end = said.some(q => /KẾT THÚC HỒI 4/.test(q)) && CUT.on && G.mission.nv === 17 && !cutS; cutEnd(); }
    res.saved = localStorage.getItem('pkn-story') === '16' && JSON.parse(localStorage.getItem('pkn-story2')).boss === 'jail';
    render(); drawMini(); openMap(); drawBigMap(); closeMap(); res.gl = gl.getError();
    return res;
  })(); } catch (e) { return { err: e.stack + ' ' + JSON.stringify(window._res) }; } });
  if (r.err) console.log('Error', r.err.slice(0, 900));
  c.check('20 nhiệm vụ, Hồi 4 có tên', r.n === 20 && r.act, r.n);
  c.check('NV13: trụ sở băng đồng minh, đợt Bạch Ưng thù địch', r.nv13 && r.wave1);
  c.check('NV13: 3 đợt (đợt cuối có Sói Bạc) rồi thắng', r.wolf && r.win13);
  c.check('NV14: 3 xe van trên đường vành đai, xe chạy', r.nv14 && r.vans && r.vanMoves);
  c.check('NV14: phá hết xe van là thắng', r.win14);
  c.check('NV15: lên đỉnh đèo gặp Khải, bị phục kích', r.nv15 && r.meet && r.ambush);
  c.check('NV15: Khải đầu hàng, chọn tha, xuống chân đèo', r.surr && r.choice15 && r.spare && r.win15);
  c.check('NV16: Vinh Bạc trên mặt cầu vịnh (ít người hơn vì tha Khải)', r.nv16 && r.boss && r.deck >= 3, r.deck);
  c.check('NV16: đánh, giao cho công an, hết Hồi 4', r.fight16 && r.choice16 && r.win16 && r.end && r.saved, [r.fight16, r.choice16, r.win16, r.end, r.saved]);
  c.check('vẽ không lỗi WebGL', r.gl === 0, r.gl);
  c.done(g.errors);
  await g.browser.close();
})();
