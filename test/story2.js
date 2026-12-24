// Cốt truyện Hồi 2–3 (6zd-story2.js): NV5–NV12 across the island, the choices, the ending, the story played through by itself
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('story2');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => { try { return (() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = window._res = {};
    const park = (v, x, y) => { v.x = x; v.y = y; v.vx = v.vy = 0; v.vf = 0; v.speed = 0; if (P.car === v) { P.x = x; P.y = y; } };
    const foot = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; };
    const killZ = () => { for (const z of zombies) if (z.story && z.state !== 'dead') { z.state = 'dead'; z.deadT = 0; } };
    const gara = () => ({ x: STORY_GARA.x + Math.cos(STORY_GARA.a) * 40, y: STORY_GARA.y + Math.sin(STORY_GARA.a) * 40 });
    const next = () => { step(80); return G.mission; };   // the next one starts within a second
    G.money = 500000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0; HQ.guard = false; TURF.atkT = 1e9; BIZR.t = 1e9;
    NZ.enabled = false; HORDE.autoT = 1e9; CHEAT.god = true;
    STORY.noLead = true;   // jump straight into each mission (the drive there: test/story.js)
    STORY.done = 4; STORY.f = { ally: -1, spared: false, na: false, saved: 0 };
    res.n = STORY_NV.length;

    // NV5: the mall car park in the east, hotwire the SUV among zombies, drive it home
    storyStart(5); const m5 = G.mission;
    res.nv5 = !!m5 && m5.nv === 5 && G.clockLock === 8 * 60 && G.rainLock === 0.25 && m5.mall.x > SPAN;
    foot(m5.mall.x, m5.mall.y); step(3);
    res.find = m5.stage === 'find' && !!m5.car && m5.car.model === 'suv_lx' && zombies.some(z => z.story);
    enterCar(m5.car); step(2); const wx = m5.car.x;
    step(60 * 4); res.wireHeld = m5.stage === 'wire' && Math.abs(m5.car.x - wx) < 1;
    step(60 * 5); res.wired = m5.stage === 'back';
    const p5 = gara(); park(m5.car, p5.x, p5.y); step(3);
    res.win5 = STORY.done === 5 && !!STORY.next && m5.car.maxHp === 1100;

    // NV6: Bé Na's race on the cross-island road
    const m6 = next();
    res.nv6 = !!m6 && m6.nv === 6 && P.car === m6.car && m6.na.story.includes(NA_LOOK) && m6.end.x > 7700 && m6.d0 > 5000;
    step(60 * 5); res.go = m6.stage === 'race';
    const n0 = { x: m6.na.x, y: m6.na.y }; step(60 * 3); res.naMoves = dist(n0.x, n0.y, m6.na.x, m6.na.y) > 40;
    // one finish: the GPS leads there, zombies come on the way, and driving straight up to it wins
    const zs = []; for (const f of [0.3, 0.65]) { park(P.car, lerp(m6.start.x, m6.end.x, f), lerp(m6.start.y, m6.end.y, f)); G.gpsT = 0; step(4); zs.push(m6.herds); } res.dir6 = [zs, missionTarget() === m6.end, G.mission === m6];
    park(P.car, m6.end.x, m6.end.y); step(2);
    res.win6 = STORY.done === 6 && STORY.f.na && zs[0] === 1 && zs[1] === 2 && res.dir6[1] && res.dir6[2];

    // NV7: medicine from the snow station in the north, the thief, back to base
    const m7 = next();
    res.nv7 = !!m7 && m7.nv === 7 && m7.st.y < -3000;
    foot(m7.st.x, m7.st.y); step(3);
    res.van = m7.stage === 'van' && !!m7.van && m7.van.story.includes(TU_LOOK);
    enterCar(m7.van); step(2);
    const h = { x: lerp(m7.van.x, STORY_GARA.x, 0.6), y: lerp(m7.van.y, STORY_GARA.y, 0.6) }; park(m7.van, h.x, h.y); step(3);
    res.thief = m7.stage === 'thief' && !!m7.thief && m7.thief.type === 'moto';
    damageVehicle(m7.thief, 999, null); step(3);
    res.crate = m7.stage === 'crate';
    if (m7.crate) { foot(m7.crate.x, m7.crate.y); step(2); }
    foot(STORY_GARA.x, STORY_GARA.y); step(3);
    res.win7 = STORY.done === 7;

    // NV8: the three gang HQs, the choice, the rival gang at the garage
    const m8 = next();
    res.nv8 = !!m8 && m8.nv === 8 && m8.hqs.length === 3;
    for (const H of m8.hqs) { foot(H.x + 50, H.y); step(60 * 5); }
    res.choice = G.state === 'choice' && !document.getElementById('choiceScreen').hidden && document.querySelectorAll('#choiceList button').length === 3;
    storyChoose(1);
    res.chose = G.state === 'play' && STORY.f.ally === GANG_DEFS.indexOf(m8.hqs[1].def) && m8.stage === 'home';
    foot(STORY_GARA.x, STORY_GARA.y); step(2);
    res.defend = m8.stage === 'defend' && m8.foes.length >= 1;
    for (const cr of m8.foes) for (const e of cr.members) { e.state = 'down'; e.hp = 0; }
    step(3); res.win8 = STORY.done === 8;

    // NV9: the Trẻ Trâu lot in Gia Lâm, Tùng gives up, spared
    const m9 = next();
    res.nv9 = !!m9 && m9.nv === 9;
    foot(m9.L.x + 900, m9.L.y); step(2);
    res.lot = m9.stage === 'near' && !!m9.tung && m9.tung.name === 'Tùng Bốc Đầu' && BLOT.on === false;
    foot(m9.L.x + 200, m9.L.y); step(2);
    res.fight = m9.stage === 'fight' && m9.crew.hate > 0;
    m9.tung.hp = m9.tung.max * 0.2; step(2);
    res.surr = m9.surr && m9.tung.state === 'surrender';
    for (const e of m9.crew.members) if (e !== m9.tung) { e.state = 'down'; e.hp = 0; }
    step(2);
    res.choice9 = G.state === 'choice' && document.querySelectorAll('#choiceList button').length === 2;
    storyChoose(0); step(2);
    res.win9 = STORY.done === 9 && STORY.f.spared === true && BLOT.on === true && STORY.next && STORY.next.act && /HỒI 3/.test(STORY.next.act) && STORY.next.t < 1;
    res.act2 = STORY.subs.concat(STORY.sub || []).some(q => /HẾT HỒI 2/.test(q.text));

    // NV10: the police HQ, no stars, three waves with Đại úy Khánh
    const m10 = next();
    res.nv10 = !!m10 && m10.nv === 10 && G.rainLock === 0.8;
    foot(m10.gate.x, m10.gate.y + 30); step(2);
    res.khanh = m10.stage === 'hold' && storyAlive(m10.khanh) && m10.cops.length === 4;
    for (let k = 0; k < 150 && STORY.done < 10; k++) { killZ(); foot(m10.gate.x, m10.gate.y + 30); step(60); }
    res.win10 = STORY.done === 10; res.w10 = [m10.stage, JSON.stringify(m10.w), G.mission && G.mission.nv, storyAlive(m10.khanh), storyZAlive(), m10.farT];

    // NV11: the port, hold the ring round the armored van, the big one, back home
    const m11 = next();
    res.nv11 = !!m11 && m11.nv === 11 && m11.car && m11.car.model === 'sport_hy';
    foot(m11.port.x, m11.port.y); step(3);
    res.port = m11.stage === 'find' && !!m11.van && m11.crew.length === 4;
    foot(m11.van.x + 40, m11.van.y); step(2);
    res.king = m11.stage === 'hold' && !!m11.king && m11.king.kind === 'king';
    for (let k = 0; k < 14; k++) { foot(m11.van.x + 40, m11.van.y); step(60); }
    res.open = m11.stage === 'drive';
    enterCar(m11.van); const p11 = gara(); park(m11.van, p11.x, p11.y); step(3);
    res.win11 = STORY.done === 11;

    // NV12: the bus straight to the beach in the south; what happens on the way comes by the way covered
    const m12 = next();
    res.nv12 = !!m12 && m12.nv === 12 && m12.bus.type === 'bus' && m12.end.y > 8500;
    res.route = [Math.round(m12.end.x), Math.round(m12.end.y), Math.round(m12.d0)]; const b0 = { x: m12.bus.x, y: m12.bus.y };
    enterCar(m12.bus); step(2);
    res.dir12 = missionTarget() === m12.end; const evs = [];
    for (let k = 1; k < 19 && G.mission === m12; k++) { const f = k / 20, n = nodes[nearestNodeClear(lerp(b0.x, m12.end.x, f), lerp(b0.y, m12.end.y, f))]; m12.bus.hp = 2600; park(m12.bus, n.x, n.y); G.gpsT = 0; step(2); evs.push(m12.k); }
    res.kingB = !!m12.king && res.dir12 && m12.k === 5; res.evs = evs; park(m12.bus, m12.end.x, m12.end.y); step(2);
    res.win12 = STORY.done === 12 && !G.mission;  STORY.noLead = false;
    res.end = STORY.subs.concat(STORY.sub || []).some(q => /KẾT THÚC/.test(q.text)); step(60 * 2); res.end13 = [res.end, G.mission && G.mission.nv, STORY.next, G.state, G.over]; res.end = res.end && !!G.mission && G.mission.nv === 13;
    STORY.noLead = true;
    res.saved = localStorage.getItem('pkn-story') === '12' && JSON.parse(localStorage.getItem('pkn-story2')).na === true;

    // played through from the button: a failed mission comes back by itself
    if (G.mission) endMission(false, '', 0, true); step(5); storyClean(false); STORY.retry = STORY.next = null;
    STORY.done = 4; CHEAT.god = false;
    openPause(); document.getElementById('pStory').click();
    const b = document.getElementById('storyAll'); res.btn = !!b && /NV5/.test(b.textContent);
    b.click(); step(2);
    res.auto = STORY.auto && G.mission && G.mission.nv === 5;
    wasted(); step(5); G.overT = 0; respawn(); step(60 * 8);
    res.retry = !!G.mission && G.mission.nv === 5 && STORY.auto;
    STORY.auto = false; endMission(false, ''); step(2);
    render(); drawMini(); openMap(); drawBigMap(); closeMap(); res.gl = gl.getError();
    return res;
  })(); } catch (e) { return { err: e.stack + ' ' + JSON.stringify(window._res) }; } });
  if (r.err) console.log("Error", r.err.slice(0, 900));
  c.check('20 nhiệm vụ cốt truyện', r.n === 20, r.n);
  c.check('NV5: bãi xe siêu thị khu đông, ban ngày, mưa phùn', r.nv5 && r.find);
  c.check('NV5: nối dây trong xe (xe đứng yên) rồi lái về, xe được gia cố', r.wireHeld && r.wired && r.win5);
  c.check('NV6: đua Bé Na trên cung đường xuyên miền, Bé Na chạy', r.nv6 && r.go && r.naMoves);
  c.check('NV6: qua hết mốc trước là thắng, Bé Na vào đội', r.win6);
  c.check('NV7: trạm núi tuyết miền bắc, xe van có Anh Tư', r.nv7 && r.van);
  c.check('NV7: tên trộm xe máy, hạ nó, nhặt thùng thuốc, về gara', r.thief && r.crate && r.win7);
  c.check('NV8: gặp 3 trụ sở, màn chọn băng', r.nv8 && r.choice && r.chose);
  c.check('NV8: băng đối thủ tới gara, đánh lui là xong', r.defend && r.win8);
  c.check('NV9: bãi xe Trẻ Trâu, Tùng Bốc Đầu, đánh nhau', r.nv9 && r.lot && r.fight);
  c.check('NV9: Tùng đầu hàng, chọn tha, hết Hồi 2', r.surr && r.choice9 && r.win9 && r.act2);
  c.check('NV10: trụ sở công an, Đại úy Khánh, bão, 3 đợt', r.nv10 && r.khanh && r.win10);
  c.check('NV11: cảng, xe thép, zombie chúa, giữ vòng rồi chở về', r.nv11 && r.port && r.king && r.open && r.win11);
  c.check('NV12: xe buýt qua đại lộ, ven biển tây, cầu vịnh, bãi biển', r.nv12 && r.kingB && r.win12, JSON.stringify(r.route));
  c.check('kết thúc cốt truyện, lưu tiến độ và lựa chọn, Hồi 4 vào luôn', r.end && r.saved, r.end13);
  c.check('nút chơi liền mạch: tự chạy, thua thì tự chơi lại', r.btn && r.auto && r.retry);
  c.check('vẽ không lỗi WebGL', r.gl === 0, r.gl);
  c.done(g.errors);
  await g.browser.close();
})();
