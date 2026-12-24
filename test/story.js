// Cốt truyện Hồi 1 (6y-story.js): the story screen, NV1–NV4 played through in turn, a failed mission cleaned up
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('story');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const park = (v, x, y) => { v.x = x; v.y = y; v.vx = v.vy = 0; v.vf = 0; v.speed = 0; if (P.car === v) { P.x = x; P.y = y; } };
    const killZ = () => { for (const z of zombies) if (z.story && z.state !== 'dead') { z.state = 'dead'; z.deadT = 0; } };
    G.money = 500000; setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.carT = 9999; mates.length = 0; HQ.guard = false; TURF.atkT = 1e9; BIZR.t = 1e9;
    NZ.enabled = false; HORDE.autoT = 1e9;
    STORY.done = 0;
    // the story screen: NV1 open, the rest locked
    openPause(); document.getElementById('pStory').click();
    const rows = [...document.querySelectorAll('#storyList .evrow')];
    res.screen = !document.getElementById('storyScreen').hidden && rows.length === 21 && !!document.getElementById('storyAll') && !document.getElementById('storyAll').disabled && !rows[1].querySelector('button').disabled && rows.slice(2).every(e => e.querySelector('button').disabled) && document.querySelectorAll('#storyList .actH').length === 5;
    closeStory(); res.back = !document.getElementById('pause').hidden; closePause();
    // the garage at the city edge: on a pavement, inside the city
    res.gara = STORY_GARA.x > 0 && STORY_GARA.x < SPAN && STORY_GARA.y > 0 && STORY_GARA.y < SPAN && !solidAt(STORY_GARA.x, STORY_GARA.y);

    STORY.noLead = true;   // the rest jumps straight in
    // NV1: the taxi from the port, Thảo inside, the night held, roadblocks on the way
    const ok1 = storyStart(1); const m1 = G.mission, v1 = m1 && m1.car;
    res.nv1 = ok1 && m1.id === 'story' && m1.nv === 1 && P.car === v1 && v1.type === 'taxi' && G.clockLock === 23 * 60 && m1.rbs.length >= 1;
    res.riders = vanRiders(v1).some(o => o.look === THAO_LOOK);
    step(30); res.subs = !document.getElementById('subs').hidden && document.getElementById('subs').textContent.length > 10;
    damageVehicle(v1, 40, null); step(2); res.calm = m1.calm < 100;
    const rb = m1.rbs[0]; park(v1, rb.x + 60, rb.y); step(2);
    res.roadblock = rb.hit && G.stars >= 2;
    setStars(0); step(1);
    park(v1, m1.dest.x, m1.dest.y); step(3);
    res.win1 = STORY.done === 1 && !G.mission && !!STORY.next && G.clockLock === 23 * 60;

    // NV2 starts by itself: Chú Sáu with a shotgun at the shop, Thảo down, the đao, barricades
    step(60 * 8);
    const m2 = G.mission;
    res.nv2 = !!m2 && m2.nv === 2 && storyAlive(m2.sau) && m2.sau.weapon === 'shotgun' && m2.thao.state === 'down' && P.weapon === 'machete' && !P.car;
    res.notRecruit = recruitCandidate() !== m2.sau;
    ARMY.hostile = true; res.notShot = !allyFoes(m2.sau).includes(P); ARMY.hostile = false;
    res.sbar = document.body.classList.contains('sbar');
    P.a = 0; placeBarricade(); res.bar = BARS.length === 1 && STORY.bars === 3;
    m2.time = 0.01; step(2);
    res.wave = m2.stage === 'wave';
    step(60 * 3);
    res.zStory = zombies.some(z => z.story && z.state !== 'dead') && !zombiesAllowed();
    for (let k = 0; k < 120 && STORY.done < 2; k++) { killZ(); step(60); }
    res.win2 = STORY.done === 2;

    // NV3: Chú Sáu's car, drive to the garage, clear it, barricade the four spots: the base
    step(60 * 8);
    const m3 = G.mission, v3 = m3 && m3.car;
    res.dbg3 = [STORY.done, G.mission && G.mission.nv, STORY.next, G.over, G.stars, P.hp, document.getElementById('toast').textContent, document.getElementById('bigT').textContent, document.getElementById('bigS').textContent];
    if (!m3) return res;
    // a wave must come even when every junction is in sight (the long view of the HIGH level kept NV2 waiting for ever)
    { const iv = inView, S = STORY_SHOP(); inView = () => true; const n = storyZNode(S.x, S.y, 380, 700, 0); inView = iv; res.seenNode = !!n && dist(n.x, n.y, S.x, S.y) <= 700; }
    res.nv3 = !!m3 && m3.nv === 3 && v3 && v3.story.includes(SAU_LOOK);
    enterCar(v3); step(2);
    park(v3, STORY_GARA.x + Math.cos(STORY_GARA.a) * 40, STORY_GARA.y + Math.sin(STORY_GARA.a) * 40); step(3);
    res.clear = m3.stage === 'clear' && storyAlive(m3.sau) && zombies.some(z => z.story && z.state !== 'dead');
    killZ(); step(10);
    res.bars = m3.stage === 'bars' && STORY.bars === 6;
    exitCar(true); step(1);
    for (const s of m3.spots) { P.a = 0; P.x = s.x - 24; P.y = s.y; P.car = null; placeBarricade(); step(2); }
    step(2);
    res.win3 = STORY.done === 3;
    P.x = STORY_GARA.x; P.y = STORY_GARA.y; step(1);
    res.baseNear = storyBaseNear() === STORY_GARA;
    teamAction(); res.garage = G.state === 'garage'; closeGarage();

    // NV4: the van to the hospital, the survivors climb in, back to the garage, the act ends
    step(60 * 8);
    const m4 = G.mission, v4 = m4 && m4.car;
    res.dbg4 = [STORY.done, G.mission && G.mission.nv, STORY.next, G.over, G.stars, P.hp, G.state, document.getElementById('toast').textContent, document.getElementById('bigT').textContent, document.getElementById('bigS').textContent];
    if (!m4) return res;
    res.nv4 = !!m4 && m4.nv === 4 && v4 && v4.type === 'van';
    enterCar(v4); step(2);
    park(v4, m4.H.x, m4.H.y); step(3);
    res.board = m4.stage === 'board' && m4.surv.length === 12 && !!m4.hung;
    for (let k = 0; k < 30 && m4.stage === 'board'; k++) { killZ(); park(v4, v4.x, v4.y); step(30); }
    res.saved = m4.saved >= 6 && v4.story.length === m4.saved && vanRiders(v4).length >= m4.saved;
    res.savedN = m4.saved;
    park(v4, STORY_GARA.x + Math.cos(STORY_GARA.a) * 40, STORY_GARA.y + Math.sin(STORY_GARA.a) * 40); step(3);
    res.win4 = STORY.done === 4 && !G.mission && !!STORY.next && STORY.next.nv === 5 && STORY.next.t < 1;
    step(60 * 5);
    hudUpdate(1 / 60); const pe = document.getElementById('mprog');
    res.ending = STORY_ACT_END[4] && !!G.mission && G.mission.nv === 5;   // no pause: Hồi 2 is on already
    res.prog = !pe.hidden && /HỒI 2 · NV 5\/20/.test(pe.textContent) && pe.querySelectorAll('.mpB i').length === 4;
    res.said = STORY.subs.concat(STORY.sub || []).some(q => /HẾT HỒI 1/.test(q.text));
    res.saved4 = localStorage.getItem('pkn-story') === '4';

    // a story mission lost: its people and zombies gone, the clock given back
    storyStart(2); step(10);
    const n0 = STORY.actors.length;
    wasted(); step(5);
    res.fail = n0 >= 2 && !STORY.live && !STORY.actors.length && !soldiers.some(e => e.story) && G.clockLock === 12 * 60;
    G.overT = 0; respawn(); step(2);
    // the drawing
    render(); drawMini(); openMap(); drawBigMap(); closeMap(); res.gl = gl.getError();
    // no cut (người dùng yêu cầu: nhiệm vụ nối đuôi nhau, không cắt ghép cảnh): far from the port, NV1
    // first sends the player there; on arrival it begins where they are, nobody is moved
    STORY.noLead = false; setStars(0); if (G.mission) endMission(false, '', 0, true); step(5);
    {
      const port = EREGIONS.find(r => r.type === 'port'), f = roadSpot(port.cx + 2600, port.cy, 0, 900, 'sedan', false) || roadSpot(START.x, START.y, 0, 600, 'sedan', false);
      const car = makeVehicle('sedan', f.x, f.y, f.a, { role: 'player' }); enterCar(car); step(2);
      const okL = storyStart(1), mL = G.mission;
      res.lead = { ok: okL, lead: !!(mL && mL.lead), gps: !!(mL && mL.tgt), obj: mL && mL.obj, noCar: !(mL && mL.car), far: Math.round(dist(P.car.x, P.car.y, port.cx, port.cy)) };
      step(60); res.lead.still = G.mission === mL && !!mL.lead;
      // the drive there (put straight next to the meeting point)
      const at = mL.lead, sp = roadSpot(at.x, at.y, 60, 180, 'sedan', false) || at;
      car.x = sp.x; car.y = sp.y; car.vx = car.vy = 0; P.x = car.x; P.y = car.y; step(3);
      const m = G.mission;
      res.lead.began = m === mL && !m.lead && !!m.car && P.car === m.car && m.car.type === 'taxi';
      res.lead.moved = Math.round(dist(P.x, P.y, sp.x, sp.y));
      endMission(false, '', 0, true); step(5);
      for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] === car) removeVehicle(k);
    }
    return res;
  });
  c.check('màn hình CỐT TRUYỆN: nút chơi liền mạch, 20 nhiệm vụ 5 hồi, NV2–20 khóa lúc đầu', r.screen && r.back);
  c.check('gara Chú Sáu nằm trên vỉa hè trong thành phố', r.gara);
  c.check('nối đuôi không cắt cảnh: ở xa thì nhiệm vụ chỉ đường tới điểm bắt đầu, không dịch chuyển', r.lead.ok && r.lead.lead && r.lead.gps && r.lead.noCar && r.lead.still, r.lead);
  c.check('tới nơi thì nhiệm vụ bắt đầu ngay tại chỗ (taxi đỗ cạnh, không nhảy cảnh)', r.lead.began && r.lead.moved < 190, r.lead);
  c.check('NV1: taxi ở cảng, Thảo ngồi trong xe, khóa đêm, có chốt công an', r.nv1 && r.riders);
  c.check('NV1: phụ đề lời thoại hiện', r.subs);
  c.check('NV1: va chạm làm Thảo bớt bình tĩnh', r.calm);
  c.check('NV1: đi sát chốt công an thì bị truy nã', r.roadblock);
  c.check('NV1: tới tiệm là xong, NV2 xếp hàng chờ', r.win1);
  c.check('NV2: Chú Sáu cầm súng, Thảo nằm gục, cầm đao', r.nv2 && r.notRecruit && r.notShot);
  c.check('NV2: dựng rào chắn được (nút RÀO hiện)', r.sbar && r.bar);
  c.check('NV2: zombie đợt đi vào, không bị xóa ban ngày', r.wave && r.zStory);
  c.check('NV2: qua 3 đợt là xong', r.win2);
  c.check('mọi ngã tư đều trong tầm nhìn thì đợt zombie vẫn tới', r.seenNode);
  c.check('NV3: xe Chú Sáu chở Chú Sáu và Thảo', r.nv3);
  c.check('NV3: tới gara có zombie, Chú Sáu xuống đánh', r.clear);
  c.check('NV3: dọn xong thì dựng rào 4 chỗ', r.bars && r.win3);
  c.check('NV3: gara thành căn cứ, G mở gara', r.baseNear && r.garage);
  c.check('NV4: xe van, tới bệnh viện có 12 người chờ', r.nv4 && r.board);
  c.check('NV4: người sống sót lên xe van, ngồi trong xe', r.saved, r.savedN);
  c.check('NV4: về gara là hết Hồi 1 (Hồi 2 xếp hàng), lưu tiến độ', r.win4 && r.ending && r.said && r.saved4);
  c.check('thanh tiến độ nhiệm vụ ở góc màn hình', r.prog);
  c.check('thất bại thì dọn người, zombie, trả lại giờ', r.fail);
  c.check('vẽ không lỗi WebGL', r.gl === 0, r.gl);
  c.done(g.errors);
  await g.browser.close();
})();
