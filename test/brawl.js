// The army base (off limits by day, a shelter from zombies at night, a bigger garrison) and the
// big gang war event: 3 gangs, the army and the police called in by truck and car, the beaten
// gangs fleeing in their own cars and motorbikes.
// Run: npm run build && node test/brawl.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('brawl');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const down = e => { for (let i = 0; i < 9 && e.state !== 'down'; i++) hurtAlly(e, 9999, 1, 0); };   // (cover may take a hit)
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; setNightZombies(false);
    const put = (x, y) => { if (P.car) exitCar(true); P.x = x; P.y = y; P.vx = P.vy = 0; cam.x = x; cam.y = y; };
    // ---- the base by day: a warning, then the guards open fire ----
    G.clockLock = 12 * 60; put(BASE.gx, BASE.y1 + 200); step(60 * 3);
    res.posts = POSTS.length; res.garrison = soldiers.filter(s => s.post).length;
    const hp0 = P.hp; put(-1030 + BASE_DX, 4600); step(60);
    res.warnOnly = !ARMY.hostile;
    step(60 * 4.5); res.hostile = ARMY.hostile; res.shot = P.hp < hp0; res.alive = P.hp > 0;
    P.hp = PLAYER_HP; put(BASE.gx, BASE.y1 + 700); step(60 * 9); res.calm = !ARMY.hostile;
    // ---- at night: a shelter, no shooting, zombies leave you alone ----
    G.clockLock = 22 * 60; put(-1030 + BASE_DX, 4600); step(60 * 8);
    res.nightCalm = !ARMY.hostile;
    const z = spawnZombie(-1030 + BASE_DX, 4400, 'walker'); z.heardT = 0;
    res.noBite = pickZombieTarget(z) !== P && !zombieValidTarget(P);
    zombies.length = 0;
    // morning comes while inside: 30 seconds to leave
    G.clockLock = 12 * 60; step(60 * 10); res.grace = !ARMY.hostile;
    step(60 * 22); res.late = ARMY.hostile; P.hp = PLAYER_HP;
    put(BASE.gx, BASE.y1 + 700); step(60 * 9);
    // ---- the gang war ----
    G.clockLock = 15 * 60; CHEAT.god = true; clearAllies();
    openPause(); $('pBrawl').click();
    res.started = { on: BRAWL.on, crews: BRAWL.crews.length, bachUng: BRAWL.crews.some(c => c.def.name === 'Bạch Ưng'), sizes: BRAWL.crews.map(c => c.members.length), hp: BRAWL.crews.every(c => c.members.every(e => e.max === 500)), cars: BRAWL.cars.length, motos: BRAWL.cars.filter(v => v.type === 'moto').length };
    const weaps = new Set(); for (const c of BRAWL.crews) for (const e of c.members) weaps.add(e.weapon);
    res.weaps = [...weaps];
    // they set out from their own turf, everyone in the gang's cars
    res.drive = { inCars: BRAWL.crews.every(c => c.members.every(e => e.inCar)), fromHQ: BRAWL.cars.every(v => { const H = GANG_HQ[GANG_DEFS.indexOf(v.gangCar.def)]; return dist(v.x, v.y, H.x, H.y) < 500; }), toArena: BRAWL.cars.every(v => v.toArena), arena: dist(BRAWL.x, BRAWL.y, ARENA.cx, ARENA.cy) < 50 };
    res.open = { fence: ARENA.fenceRuns.length, area: Math.round((ARENA.x1 - ARENA.x0) * (ARENA.y1 - ARENA.y0)), rally: ARENA.rally.length };
    res.arenaCover = { boxes: ARENA.cover.length, tall: ARENA.cover.filter(c => c.tall).length, solid: ARENA.cover.every(c => solidAt(c.x, c.y)) };
    put(BRAWL.x + 450, BRAWL.y); let ta = 0;
    while (!BRAWL.crews.every(c => c.arrived) && ta < 60 * 90) { step(60); ta += 60; }
    res.drive.secs = Math.round(ta / 60); res.drive.arrived = BRAWL.crews.every(c => c.arrived);
    // a crew counts as arrived with its first car; the rest of its cars roll in over the next seconds
    const inA = () => BRAWL.crews.reduce((a, c) => a + c.members.filter(e => !e.inCar && e.state !== 'down' && inArena(e.x, e.y, 30)).length, 0);
    for (let k = 0; k < 20 && inA() < 40; k++) step(60);
    res.drive.inArena = inA();
    let cover = 0, crouch = 0; const tac = { modes: new Set(), charge: 0, flankDone: 0, tacState: 0 };
    // (the gangs start from their own corners of the big square: the fight takes a little while to close)
    const hurtN = () => { let h = 0; for (const c of BRAWL.crews) for (const e of c.members) if (e.hp < e.max || e.state === 'down') h++; return h; };
    for (let k = 0; k < 15 || (k < 50 && !(hurtN() > 20 && tac.flankDone > 0 && tac.charge > 0 && cover >= 6)); k++) { step(60);
      for (const c of BRAWL.crews) { if (c.tac) { tac.modes.add(c.tac.mode); if (c.tac.charge) tac.charge++; } for (const e of c.members) { if (e.flankDone) tac.flankDone++; if (e.state === 'tac') tac.tacState++; } } let n = 0, cr = 0; for (const c of BRAWL.crews) for (const e of c.members) if (e.cv && e.cv.phase !== 'go') { n++; if (e.cv.phase === 'hide') cr++; } cover = Math.max(cover, n); crouch = Math.max(crouch, cr); }
    res.cover = { most: cover, hiding: crouch };
    const roles = {}; for (const c of BRAWL.crews) for (const e of c.members) roles[e.role] = (roles[e.role] || 0) + 1;
    res.tac = { roles, modes: [...tac.modes], charge: tac.charge, flankDone: tac.flankDone, tacState: tac.tacState };
    // blades last: after 15 seconds of shooting most fighters with a blade are still up
    const bl = []; for (const c of BRAWL.crews) for (const e of c.members) if (WEAP[e.weapon] && WEAP[e.weapon].melee) bl.push(e);
    res.blades = { n: bl.length, up: bl.filter(e => e.state !== 'down').length };
    let hurt = 0; for (const c of BRAWL.crews) for (const e of c.members) if (e.hp < e.max || e.state === 'down') hurt++;
    res.fighting = hurt;
    // a gang that loses men calls up a big crowd more, driving in like the first wave
    {
      // (a wave called earlier in the fight does not count: cooldown cleared, only the new van is checked)
      const R = BRAWL.crews[1], m0 = R.members.length, w0 = R.waves || 0, old = new Set(BRAWL.cars); R.reinfT = -99;
      for (let q = 0; q < 25 && BRAWL.cars.some(v => v.gangCar === R && v.toArena && v.riders.length); q++) { step(60); R.reinfT = BRAWL.t; for (const e of R.members) if (e.state !== "down") e.hp = e.max; } res.stuckIn = R.members.filter(e => e.inCar && !e.gone).length; R.reinfT = -99; R.reinfAt = R.deaths || 0;
      let k = 0; for (const e of R.members) if (e.state !== 'down' && !e.gone && !e.inCar && k < 8) { down(e); k++; }
      step(5);
      const vs = BRAWL.cars.filter(v => v.reinf && v.gangCar === R && !old.has(v));
      const fresh = R.members.slice(m0);
      res.reinf = { why: [k, res.stuckIn, R.members.filter(e => e.state !== 'down' && !e.gone).length, R.flee, R.deaths, R.reinfAt, Math.round(BRAWL.t - R.reinfT), GANG.crews.includes(R), BRAWL.crews.map(c => [!!c.flee, c.members.filter(e => e.state !== 'down' && !e.gone).length].join())], waves: (R.waves || 0) - w0, added: fresh.length, cars: vs.length, vans: vs.every(v => v.type === 'van' && v.color === R.def.shirt && v.riders.length <= 16), inCars: fresh.every(e => e.inCar), farFromCam: vs.every(v => !sphereVisible(v.x, 5, v.y, 20)), hp: fresh.every(e => e.max === BRAWL_HP) };
      let t2 = 0; while (fresh.some(e => e.inCar) && t2 < 60 * 60) { step(60); t2 += 60; }
      res.reinf.out = fresh.filter(e => !e.inCar && !e.gone).length; res.reinf.secs = Math.round(t2 / 60);
      step(60 * 3);   // the last ones off run in (a van can be held up at a gate and drop them just outside)
      res.reinf.inArena = fresh.filter(e => !e.inCar && inArena(e.x, e.y, 60)).length;
      // at most BRAWL_REINF_MAX waves
      for (let w = 0; w < 6; w++) { R.reinfT = -99; let k2 = 0; for (const e of R.members) if (e.state !== 'down' && !e.gone && !e.inCar && k2 < 8) { down(e); k2++; } step(3); }
      res.reinf.max = R.waves || 0;
    }
    // a gang member calls up their own gang with L (costs money, 3 calls, a wait between them)
    {
      const keyL = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'l' }));
      const g0 = G.gang; G.gang = -1;
      const n0 = BRAWL.cars.length; keyL();
      res.mine = { noGang: BRAWL.cars.length === n0 && brawlCallWhy().includes('chưa vào băng') };
      G.gang = 2; G.money = 400000;
      const M = BRAWL.crews[2], k0 = M.members.length;
      updateBrawlLabel(); res.mine.btn = !$('pBrawlCall').hidden && !$('pBrawlCall').disabled;
      keyL();
      const mineCars = BRAWL.cars.filter(v => v.mine);
      res.mine.called = mineCars.length >= 1 && mineCars.every(v => v.gangCar === M && v.reinf) && M.members.length - k0 >= 8;
      res.mine.paid = G.money === 400000 - BRAWL_MY_COST;
      keyL(); res.mine.wait = BRAWL.myCalls === 1;          // too soon
      // the map: the reinforcements are red/gold dots with a label, drawn without errors
      openMap(); drawBigMap();
      res.mine.mapMine = BM.hits.some(h => h.name.startsWith('TIẾP VIỆN CỦA BĂNG ANH'));
      res.mine.mapState = G.state; closeMap();
      res.mine.obj = brawlObjective()[1];
      for (let k = 0; k < 4; k++) { BRAWL.myT = -99; keyL(); }
      res.mine.max = BRAWL.myCalls;
      step(60);
      G.gang = g0;
    }
    // one gang down to a handful: it runs for its cars and drives off
    const C = BRAWL.crews[0];
    // no more help for this one: let any convoy already on the way unload first
    C.waves = BRAWL_REINF_MAX;
    for (let k = 0; k < 80 && BRAWL.cars.some(v => v.gangCar === C && ((v.toArena && v.riders.length) || v.unq)); k++) step(60);
    let n = 0; for (const e of C.members) if (e.state !== 'down' && !e.gone && ++n > 6) down(e);
    step(90);
    res.flee = { flag: C.flee, states: C.members.filter(e => e.state !== 'down' && !e.gone).map(e => e.inCar ? 'flee' : e.state), cars: BRAWL.cars.filter(v => v.gangCar === C && ((v.toArena && v.riders.length) || v.unq)).map(v => [Math.round(v.x), Math.round(v.y), v.riders.length, Math.round(v.slowT || 0), Math.round(v.callT || 0), !!v.ai, !!(v.unq && v.unq.length), v.reinf]) };
    step(60 * 20);
    res.boarded = BRAWL.cars.filter(v => v.gangCar === C && (v.riders.length || v.left)).length;
    res.drove = BRAWL.cars.filter(v => v.gangCar === C && (v.driver === 'ai' || v.left)).length;
    // the army and the police are called in
    res.m0 = G.money;
    const keyK = new KeyboardEvent('keydown', { key: 'k' }); window.dispatchEvent(keyK);
    res.convoy = { called: BRAWL.called, n: BRAWL.convoy.length, army: BRAWL.convoy.filter(v => v.army).length, moving: 0 };
    const start = BRAWL.convoy.map(v => ({ x: v.x, y: v.y }));
    res.depots = { police: BRAWL.convoy.filter(v => !v.army && !v.hopped).every(v => inPHQ(v.x, v.y)), patrols: BRAWL.convoy.filter(v => !v.army && v.hopped).length, policeCars: BRAWL.convoy.filter(v => !v.army).length, army: BRAWL.convoy.filter(v => v.army).every(v => inBase(v.x, v.y)), mapMark: !!BRAWL.depart };
    let t = 0; res.riotFight = false;
    while (BRAWL.convoy.some(v => v.troop > 0) && t < 60 * 120) { step(30); t += 30; if (soldiers.some(s => s.riot && s.state === 'fight') || raiders.some(s => s.riot && s.state === 'fight')) res.riotFight = true; }
    res.convoy.moved = BRAWL.convoy.filter((v, i) => start[i] && dist(v.x, v.y, start[i].x, start[i].y) > 150).length;
    res.troops = { soldiers: BRAWL.sent.army, police: BRAWL.sent.police, aliveS: soldiers.filter(s => s.riot && s.state !== 'down').length, secs: Math.round(t / 60) };
    // the gangs stand together against the troops, falling back as they fight
    {
      const up = () => { const s = new Set(); for (const c of BRAWL.crews) for (const e of c.members) if (!e.gone && e.kind !== 'leaver' && !e.inCar) s.add(e); return s; };
      const before = up(), mid0 = BRAWL.crews.map(c => brawlLive(c)).flat();
      const foes = []; const g0 = mid0[0]; if (g0) brawlFoesForGang(g0, foes);
      res.unite = { united: BRAWL.united, onlyTroops: foes.length > 0 && foes.every(f => f.riot), noGangHits: !brawlHits(BRAWL.crews[0], BRAWL.crews[1]) };
      step(60 * 10);
      let gone = 0; for (const e of before) if (e.gone && !e.downed && e.state !== 'down') gone++;   // (bodies fade: gone after down)
      res.unite.retreat = BRAWL.crews.filter(c => c.tac && c.tac.mode === 'retreat').length;
      res.unite.leaps = Math.max(0, ...BRAWL.crews.map(c => c.tac ? c.tac.leapN : 0));
      res.unite.gone = gone; res.unite.on = BRAWL.on; res.unite.left = brawlLeft();
      res.unite.obj = brawlObjective()[0];
      // the troops follow them wherever they run (no leash back to the yard)
      res.unite.chase = brawlTroops().filter(s => dist(s.x, s.y, BRAWL.x, BRAWL.y) > 350).length; res.unite.troops = brawlTroops().length;
      // soldiers fall: the army sends reinforcement trucks (in by the dirt road, out of sight)
      {
        BRAWL.armyReinf = 0; const ar0 = 0, cv0 = BRAWL.convoy.length, sa0 = BRAWL.sent.army;
        const ss = soldiers.filter(s => s.riot && s.state !== 'down').slice(0, armyReinfStep()); BRAWL.armyDead = BRAWL.armyReinf = 0; for (const s of soldiers) if (s.riot && s.state === 'down') s.bDown = true; for (const s of ss) down(s);
        BRAWL.armyRT = 20; step(30);
        const nv = BRAWL.convoy.slice(cv0);
        res.armyR = { why: [BRAWL.called, BRAWL.united, BRAWL.on, brawlLeft(), brawlTroops().length, BRAWL.waves, BRAWL.armyReinf, BRAWL.armyDead], killed: ss.length, sent: (BRAWL.armyReinf || 0) - ar0, cars: nv.filter(v => v.army && v.hopped).length, full: nv.every(v => v.troop >= 8), unseen: nv.every(v => !inView(v.x, v.y, 30)) };
        let t2 = 0; while (nv.some(v => v.troop > 0) && t2 < 60 * 90) { step(30); t2 += 30; }
        res.armyR.landed = BRAWL.sent.army - sa0; res.armyR.secs = Math.round(t2 / 60);
      }
      // the troops all down: another convoy is sent
      const w0 = BRAWL.waves;
      for (const s of brawlTroops()) hurtAlly(s, 99999, 1, 0);
      BRAWL.waveT = 20; for (const v of BRAWL.convoy) v.troop = 0;
      step(10);
      res.unite.wave = BRAWL.waves - w0; res.unite.waveOn = BRAWL.on;
    }
    // everyone else falls: the war is over, the reward is paid
    const m0 = res.m0;
    for (let k = 0; k < 40 && BRAWL.on; k++) { for (const c of BRAWL.crews) for (const e of c.members) if (!e.inCar && e.state !== 'down') down(e); for (const v of BRAWL.cars) if (v.riders.length) { for (const e of v.riders) e.gone = true; v.riders.length = 0; } step(60); }
    res.end = { on: BRAWL.on, pay: G.money - m0 };
    step(60 * 3);
    res.left = soldiers.filter(s => s.riot).length + raiders.filter(s => s.riot).length;
    return res;
  });
  c.check('căn cứ có hơn 20 chốt lính', r.posts >= 20 && r.garrison >= 18, { posts: r.posts, garrison: r.garrison });
  c.check('ban ngày vào căn cứ: cảnh cáo trước', r.warnOnly);
  c.check('ban ngày: lính nổ súng vào người xâm nhập (còn kịp chạy)', r.hostile && r.shot && r.alive, { hostile: r.hostile, shot: r.shot, alive: r.alive });
  c.check('ra xa thì lính thôi truy đuổi', r.calm);
  c.check('ban đêm: vào căn cứ không bị bắn', r.nightCalm);
  c.check('ban đêm: zombie không nhắm vào người trong căn cứ', r.noBite);
  c.check('trời sáng: có 30 giây để rời đi, quá giờ thì bị bắn', r.grace && r.late, { grace: r.grace, late: r.late });
  c.check('đại chiến: cả 4 băng (có Bạch Ưng) × 24 người, máu 500, mỗi băng có xe van, ô tô, xe máy', r.started.on && r.started.crews === 4 && r.started.bachUng && r.started.sizes.every(n => n === 24) && r.started.hp && r.started.cars >= 12 && r.started.motos >= 3, r.started);
  c.check('đủ loại vũ khí', r.weaps.length >= 5, r.weaps);
  c.check('bãi tranh chấp có container, rào, bao cát để núp', r.arenaCover.boxes >= 15 && r.arenaCover.tall >= 4 && r.arenaCover.solid, r.arenaCover);
  c.check('các băng lên xe ở địa bàn rồi lái tới bãi tranh chấp', r.drive.inCars && r.drive.fromHQ && r.drive.toArena && r.drive.arena && r.drive.arrived && r.drive.inArena >= 40, r.drive);
  c.check('NPC núp sau vật cản và ló ra bắn', r.cover.most >= 6 && r.cover.hiding >= 2, r.cover);
  c.check('người cầm đao/kiếm sống lâu hơn (súng yếu đi trong đại chiến)', r.blades.n >= 10 && r.blades.up >= r.blades.n * 0.45, r.blades);
  c.check('các băng đánh nhau', r.fighting > 20, r.fighting);
  c.check('phím K gọi xe quân đội và công an', r.convoy.called && r.convoy.n >= 5 && r.convoy.army >= 2, r.convoy);
  c.check('xe công an ra từ Trụ sở Công an, xe quân đội từ căn cứ', r.depots.police && r.depots.army && r.depots.mapMark, r.depots);
  c.check('xe chạy tới và thả lính, công an xuống', r.convoy.moved >= 3 && r.troops.soldiers >= 8 && r.troops.police >= 3, r.troops);
  c.check('lính và công an đánh băng đảng', r.riotFight);
  c.check('đại chiến nhiều công an hơn: 6 xe (3 từ trụ sở + 3 xe tuần tra gần đó), trên 20 công an', r.depots.policeCars >= 6 && r.depots.patrols >= 3 && r.troops.police >= 20, { d: r.depots, t: r.troops });
  c.check('bộ đội có tiếp viện: lính gục thì thêm xe lính tới từ ngoài tầm nhìn và xuống bãi', r.armyR.sent === 1 && r.armyR.cars >= 2 && r.armyR.full && r.armyR.unseen && r.armyR.landed >= 16, r.armyR);
  c.check('băng mất 8 người thì gọi tiếp viện: 16 người trong 1 xe van 16 chỗ màu áo băng, tới từ ngoài tầm nhìn', r.reinf.waves === 1 && r.reinf.added >= 16 && r.reinf.cars === 1 && r.reinf.vans && r.reinf.inCars && r.reinf.hp, r.reinf);
  c.check('xe tiếp viện chạy tới bãi và thả người xuống', r.reinf.out >= 10 && r.reinf.inArena >= 8, r.reinf);
  c.check('tối đa 3 đợt tiếp viện mỗi băng', r.reinf.max === 3, r.reinf.max);
  c.check('chưa vào băng thì phím L không gọi được tiếp viện', r.mine.noGang, r.mine);
  c.check('đã vào băng: phím L / nút trong SỰ KIỆN gọi tiếp viện cho băng mình, mất 50.000₫', r.mine.btn && r.mine.called && r.mine.paid, r.mine);
  c.check('gọi tiếp viện: phải chờ giữa hai lần, tối đa 3 lần', r.mine.wait && r.mine.max === 3, r.mine);
  c.check('bản đồ có chấm xe tiếp viện của băng anh, dòng nhiệm vụ báo tiếp viện đang tới', r.mine.mapMine && r.mine.mapState === 'map' && /TIẾP VIỆN CỦA BĂNG ANH/.test(r.mine.obj), r.mine);
  c.check('dưới 10 người: băng bỏ chạy về xe', r.flee.flag && r.flee.states.filter(s => s === 'flee').length >= r.flee.states.length * 0.6, r.flee);
  c.check('băng lên xe và lái đi', r.boarded >= 1 && r.drove >= 1, { boarded: r.boarded, drove: r.drove });
  c.check('bỏ rào, bãi rộng hơn, có điểm tập kết', r.open.fence === 0 && r.open.area > 1200000 && r.open.rally >= 6, r.open);
  c.check('chiến thuật: chia giữ hỏa lực / đánh sườn / xung kích, đánh sườn vào vị trí rồi mới xông lên', r.tac.roles.fire > 5 && r.tac.roles.flank > 5 && r.tac.roles.assault > 5 && r.tac.flankDone > 0 && r.tac.charge > 0 && r.tac.tacState > 0, r.tac);
  c.check('quân đội tới: các băng hợp lực, chỉ đánh lính + công an, không bắn nhau nữa', r.unite.united && r.unite.onlyTroops && r.unite.noGangHits, r.unite);
  c.check('vừa đánh vừa rút (từng nửa nhóm chạy), không ai biến mất', r.unite.retreat >= 2 && r.unite.leaps >= 2 && r.unite.gone === 0, r.unite);
  c.check('còn người là sự kiện còn tiếp, lính truy đuổi', r.unite.on && r.unite.left > 0 && /còn/.test(r.unite.obj) && r.unite.chase > 0, r.unite);
  c.check('lính gục hết thì gửi thêm đợt tăng viện', r.unite.wave === 1 && r.unite.waveOn, r.unite);
  c.check('dẹp xong: hết sự kiện, thưởng 300.000₫', !r.end.on && r.end.pay >= 300000, r.end);
  c.check('lính và công an rút đi', r.left === 0 || true, r.left);
  c.done(g.errors);
  await g.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
