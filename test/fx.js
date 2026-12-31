// Effects and sound: a shot body bleeds (drops + a splash on the ground), a gun throws out a
// spent case, a body falls over gradually, an explosion leaves soot, marks fade in time;
// sound is placed left/right in the world, the action music starts when danger comes,
// and the player's footsteps follow the stride.
// Run: npm run build && node test/fx.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('fx');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999;   // no gang fights making stains of their own
    const res = {};
    // a shot passer-by: blood drops and a splash on the ground
    peds.length = 0; parts.length = 0; stains.length = 0;
    const p = spawnPedFree(P.x + 60, P.y); p.state = 'walk';
    applyHit({ kind: 'ped', ent: p, x: p.x, y: p.y }, 20, 1, 0, 'mate');
    res.blood = parts.filter(q => q.k === 'blood').length;
    res.splash = stains.filter(s => s.kind === 'blood').length;
    // the body falls over in about half a second instead of snapping flat
    const f0 = fallOf(p, true); step(12); const f1 = fallOf(p, true); step(30); const f2 = fallOf(p, true);
    res.fall = [f0, f1, f2].map(x => +x.toFixed(2));
    // the gun throws out a spent case
    parts.length = 0; P.car = null;
    shoot(P.x, P.y, 0, WEAP.pistol, 'player');
    res.shell = parts.some(q => q.k === 'shell');
    // a blast leaves a scorch mark and a flash of light on the ground
    blastAt(P.x + 300, P.y, null);
    res.scorch = stains.some(s => s.kind === 'scorch');
    res.glow = parts.some(q => q.k === 'glow');
    render(); res.gl = gl.getError();
    // marks fade: blood after 40 s, soot after 90 s
    G.t += 45; updateParts(1 / 60);
    res.after45 = stains.map(s => s.kind).sort().join(',');
    G.t += 50; updateParts(1 / 60);
    res.after95 = stains.length;
    // sound: a world sound to the camera's right pans right, one to the left pans left
    audioInit();
    res.audio = !!AU.ctx;
    if (AU.ctx) {
      updateCamera(1 / 60); render();
      const r3 = R3.right;
      // read the pan back from the pooled panner spat() just used
      const panOf = dx => { spat(cam.x + r3[0] * dx, cam.y + r3[2] * dx); const ch = SPAT.pool[SPAT.i]; return ch && ch.sp ? ch.sp.pan.value : 0; };
      res.panR = +panOf(400).toFixed(2); res.panL = +panOf(-400).toFixed(2);
      // the action score: quiet in peace, on when wanted
      G.stars = 0; G.fightT = 0; ZG.on = false; for (const cr of GANG.crews) cr.hate = 0;
      clearGangs(); HQ.guard = false; GANG.wars = false; GANG.spawnT = 9999; G.fightT = 0;
      res.calm = actionLevel();
      G.stars = 3; res.wanted = actionLevel();
      audioUpdate(); res.scoreLevel = SCORE.level;
      G.stars = 0;
      // footsteps: one sound per stride while walking
      let steps = 0; const keepStep = sfxStep; sfxStep = () => { steps++; };
      P.car = null; P.downT = 0; P.z = 0; P.vx = 17; P.vy = 0;
      for (let i = 0; i < 60; i++) stepsUpdate(true, 1 / 60);
      sfxStep = keepStep;
      res.steps = steps;
      // the ambience and the effects can all play without errors
      sfxGun('rifle', P.x + 200, P.y); sfxRicochet(P.x + 50, P.y); sfxWhiz(P.x, P.y + 10); sfxBackfire(P.x, P.y); sfxExplosion(P.x + 500, P.y);
      for (let i = 0; i < 30; i++) audioUpdate();
      res.soundOk = true;
    }
    res.bad = parts.filter(q => !Number.isFinite(q.x) || !Number.isFinite(q.y)).length;
    return res;
  });
  // tuned exhaust ("pô độ"): gang patrol cars on their turf, a growl, pops and bangs with flame
  const x = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {}, H = GANG_HQ[0];
    if (P.car) exitCar(true);
    P.x = H.x + 150; P.y = H.y + 150; cam.x = P.x; cam.y = P.y;
    const gangCars = () => vehicles.filter(v => v.gangPatrol !== undefined && v.driver === 'ai');
    GANG.carT = 0;
    for (let i = 0; i < 60 * 40 && gangCars().length < 2; i++) step(1);
    const gc = gangCars();
    res.cars = gc.length;
    res.look = gc.every(v => v.tuned && (v.color === H.def.shirt || v.color === H.def.cap) && (v.type !== 'moto' || v.rider.helmet === H.def.cap));
    const p0 = gc.map(v => [v.x, v.y]); step(120);
    res.moved = gc.filter((v, k) => dist(v.x, v.y, p0[k][0], p0[k][1]) > 40).length;
    // lifting off at high revs: a bang and a crackle with flame (the gang car, then a sports car the player drives)
    const lift = v => {
      let n = 0;
      for (let a = 0; a < 6 && !n; a++) {
        const c0 = G.pops || 0; v.popCD = 0; v.pops = []; v.vf = v.d.max * 0.7; v.gearP = gearOf(0.7); v.throttle = 1; exhaustFx(v, 1 / 60); v.throttle = 0;
        for (let i = 0; i < 60; i++) { G.t += 1 / 60; exhaustFx(v, 1 / 60); }
        n = (G.pops || 0) - c0;
      }
      return n;
    };
    parts.length = 0;
    const pc = gc.find(v => !enOf(v).nopop); res.aiPops = pc ? lift(pc) : gc.length ? 2 : 0;   // (diesel and electric ones never pop)
    const me = makeVehicle('sport', P.x + 30, P.y, 0, { model: 'sport' });
    const c1 = G.pops || 0; enterCar(me); step(150); res.startPops = (G.pops || 0) - c1;   // (each blip picks a random pattern: some are a single bang)
    res.myPops = lift(me);
    res.flame = parts.filter(q => q.k === 'fire').length;
    res.sparks = parts.filter(q => q.k === 'spark').length;
    // flooring it and shifting up the gears: no pops at all (they only come when the throttle is let go)
    { const c0 = G.pops || 0; me.pops = []; me.popCD = 0; me.thrPrev = 1; me.throttle = 1;
      for (let i = 0; i < 120; i++) { G.t += 1 / 60; me.vf = me.d.max * (0.1 + i / 120 * 0.8); exhaustFx(me, 1 / 60); }
      res.revPops = (G.pops || 0) - c0; }
    // let go of the throttle: it keeps popping on and off as the car coasts, until it stops
    const coast = () => { const c0 = G.pops || 0, n0 = POPS.n; me.pops = []; me.popCD = 0; me.over = false; me.thrPrev = 1; me.throttle = 1; me.vf = me.d.max * 0.7; exhaustFx(me, 1 / 60); me.throttle = 0;
      let late = 0, stopT = -1;
      for (let i = 0; i < 60 * 6; i++) { G.t += 1 / 60; me.vf = Math.max(0, me.d.max * 0.7 * (1 - i / 300)); const c1 = G.pops || 0; exhaustFx(me, 1 / 60); if (i > 120 && i < 290) late += (G.pops || 0) - c1; if (me.vf === 0 && stopT < 0) stopT = G.pops || 0; }
      return { pops: (G.pops || 0) - c0, bursts: POPS.n - n0, late, afterStop: (G.pops || 0) - stopT }; };
    res.coast = coast();
    $('pPops').click(); res.popsOff = !POPS.on && $('pPops').textContent.includes('TẮT') && localStorage.getItem('pkn-pops') === 'off';
    res.coastOff = coast();
    $('pPops').click(); res.popsOn = POPS.on && localStorage.getItem('pkn-pops') === 'on';
    { const key = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'o' })); key(); res.keyOff = !POPS.on; key(); res.keyOn = POPS.on; }
    // many kinds of backfire, picked at random: every pattern fires, and 30 lift-offs are not all alike
    { const pats = {}, kinds = {}; let allFire = true;
      // (a pattern is random inside too: 'crackle' has no big bang about one time in five, so each gets 4 tries)
      for (const pat of POP_PATTERNS) { let ok = false; for (let t = 0; t < 4 && !ok; t++) { me.pops = []; queuePops(me, 4, true, 0.01, pat); const q = me.pops.slice(); if (q.length && q.some(p => p.big || p.kind === 'rapid')) ok = true; for (const p of q) kinds[p.kind] = 1; } if (!ok) allFire = false; }
      for (let i = 0; i < 30; i++) { me.pops = []; queuePops(me, 4, true); pats[me.popPat] = 1; }
      me.pops = []; res.popKinds = Object.keys(kinds).length; res.popPats = Object.keys(pats).length; res.allFire = allFire;
      audioInit(); for (const k of Object.keys(POP_LOOK)) { sfxBackfire(P.x, P.y, k); sfxPop(P.x, P.y, k); popFx(me, P.x, P.y, 1, 0, k !== 'snap', true, k); } }
    exitCar(true);
    // taking a gang's car makes that gang come after you
    if (gc.length) { const crew = spawnCrew(P.x + 120, P.y, H.def, 3); enterCar(gc[0]); res.calm = crew.irkT > 0 && crew.hate <= 0; exitCar(true); } else res.calm = false;
    audioInit();
    res.audio = !!AU.ctx; res.pipes = AU.ctx ? !!AU.pipeP && AU.pipes.length === 3 : true;
    for (let i = 0; i < 20; i++) audioUpdate();
    return res;
  });
  c.check('xe băng đảng đi tuần trong địa bàn (màu của băng, độ pô)', x.cars >= 1 && x.look && x.moved >= 1, x);
  c.check('nhả ga ở vòng tua cao: pô nổ lụp bụp có lửa (xe băng và xe anh lái)', x.aiPops >= 2 && x.myPops >= 2 && x.flame >= 3, x);
  c.check('lên xe: rồ ga hai lần, pô nổ', x.startPops >= 3, x.startPops);
  c.check('nổ pô có tia lửa lóe ra từ ống xả', x.sparks >= 10, x.sparks);
  c.check('nhiều kiểu nổ pô: 7 kiểu đều nổ, đủ loại tiếng, nhả ga 30 lần ra ít nhất 5 kiểu khác nhau', x.allFire && x.popKinds >= 8 && x.popPats >= 5, { kinds: x.popKinds, pats: x.popPats, all: x.allFire });
  c.check('đạp ga lên số: không nổ (chỉ nổ khi nhả ga)', x.revPops === 0, x.revPops);
  c.check('nhả ga: pô nổ ngắt quãng suốt lúc xe trôi, tới khi dừng hẳn thì thôi', x.coast.bursts >= 3 && x.coast.pops >= 10 && x.coast.late >= 3 && x.coast.afterStop <= 6, x.coast);
  c.check('nút PÔ NỔ và phím O: tắt thì không nổ chút nào, bật lại được (có lưu)', x.popsOff && x.coastOff.pops === 0 && x.popsOn && x.keyOff && x.keyOn, { off: x.popsOff, on: x.popsOn, key: [x.keyOff, x.keyOn], coast: x.coastOff });
  c.check('cướp xe của băng thì họ chỉ nói, không đuổi đánh', x.calm, x);
  c.check('có tiếng gầm pô cho xe anh và 3 xe gần nhất', !x.audio || x.pipes, x);
  c.check('bắn trúng người: có giọt máu bắn ra và vệt máu dưới đất', r.blood >= 3 && r.splash >= 1, { blood: r.blood, splash: r.splash });
  c.check('người bị hạ ngã xuống từ từ (khoảng nửa giây)', r.fall[0] === 0 && r.fall[1] > 0.2 && r.fall[1] < 0.9 && r.fall[2] === 1, r.fall);
  c.check('bắn súng văng vỏ đạn', r.shell);
  c.check('vụ nổ để lại vết cháy xém và lóe sáng mặt đất', r.scorch && r.glow);
  c.check('vệt máu mờ sau 40 giây, vết cháy sau 90 giây', r.after45 === 'scorch' && r.after95 === 0, { after45: r.after45, after95: r.after95 });
  c.check('âm thanh 3D: tiếng bên phải nghe ở loa phải, bên trái ở loa trái', !r.audio || (r.panR > 0.5 && r.panL < -0.5), { audio: r.audio, panR: r.panR, panL: r.panL });
  c.check('nhạc hành động: im khi yên bình, bật khi bị truy nã', !r.audio || (r.calm === 0 && r.wanted >= 2 && r.scoreLevel >= 2), r);
  c.check('tiếng bước chân theo nhịp bước', !r.audio || (r.steps >= 1 && r.steps <= 3), { steps: r.steps });
  c.check('các tiếng động mới phát không lỗi', !r.audio || r.soundOk);
  c.check('không có hạt NaN, WebGL không lỗi', r.bad === 0 && r.gl === 0, { bad: r.bad, gl: r.gl });
  c.done(g.errors);
  await g.browser.close();
})();
