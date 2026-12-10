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
      P.car = null; P.downT = 0; P.z = 0; P.vx = 90; P.vy = 0;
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
  c.check('bắn trúng người: có giọt máu bắn ra và vệt máu dưới đất', r.blood >= 3 && r.splash >= 1, { blood: r.blood, splash: r.splash });
  c.check('người bị hạ ngã xuống từ từ (khoảng nửa giây)', r.fall[0] === 0 && r.fall[1] > 0.2 && r.fall[1] < 0.9 && r.fall[2] === 1, r.fall);
  c.check('bắn súng văng vỏ đạn', r.shell);
  c.check('vụ nổ để lại vết cháy xém và lóe sáng mặt đất', r.scorch && r.glow);
  c.check('vệt máu mờ sau 40 giây, vết cháy sau 90 giây', r.after45 === 'scorch' && r.after95 === 0, { after45: r.after45, after95: r.after95 });
  c.check('âm thanh 3D: tiếng bên phải nghe ở loa phải, bên trái ở loa trái', !r.audio || (r.panR > 0.5 && r.panL < -0.5), { audio: r.audio, panR: r.panR, panL: r.panL });
  c.check('nhạc hành động: im khi yên bình, bật khi bị truy nã', !r.audio || (r.calm === 0 && r.wanted >= 2 && r.scoreLevel >= 2), r);
  c.check('tiếng bước chân theo nhịp bước', !r.audio || (r.steps >= 2 && r.steps <= 4), { steps: r.steps });
  c.check('các tiếng động mới phát không lỗi', !r.audio || r.soundOk);
  c.check('không có hạt NaN, WebGL không lỗi', r.bad === 0 && r.gl === 0, { bad: r.bad, gl: r.gl });
  c.done(g.errors);
  await g.browser.close();
})();
