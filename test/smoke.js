// Smoke test: the game boots, then plays by itself (walking, shooting, driving, Zombie Night)
// for a few minutes of game time with no errors, no NaN positions and no WebGL errors.
// Run: npm run build && node test/smoke.js
const { openGame, checker } = require('./lib');

async function monkey(page, seconds, opts) {
  return page.evaluate(({ seconds, opts }) => {
    const KEYS = [['w'], ['w', 'a'], ['w', 'd'], ['s'], ['a'], ['d'], [], ['w', 'shift']];
    let bad = 0, shots = 0, drove = 0, rnd = 12345;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    const finite = o => Number.isFinite(o.x) && Number.isFinite(o.y);
    if (opts.gun) { P.ammo.pistol = 999; P.ammo.smg = 999; P.weapon = 'smg'; }
    for (let i = 0; i < seconds * 60; i++) {
      const t = i / 60;
      if (i % 90 === 0) { IN.keys.clear(); for (const k of KEYS[Math.floor(rand() * KEYS.length)]) IN.keys.add(k); IN.fire = opts.gun && rand() < 0.5; }
      if (opts.drive && i >= 20 * 60 && i < 40 * 60 && !drove && !P.car && P.downT <= 0 && !G.over) {   // retry if knocked down at 20 s
        const v = nearestEnterable() || makeVehicle('taxi', P.x + 22, P.y, P.a, { sleep: true, role: 'parked' });
        enterCar(v);
      }
      if (opts.drive && P.car) { drove++; IN.fire = false; IN.keys.add('w'); }
      if (opts.drive && i === 45 * 60 && P.car) exitCar(false);
      if (P.downT > 0 || !P.active) IN.fire = false;
      const before = tracers.length;
      update(1 / 60, 1 / 60); updateCamera(1 / 60);
      if (tracers.length > before) shots++;
      if (!finite(P) || vehicles.some(v => !finite(v)) || peds.some(p => !finite(p))) bad++;
      if (G.over && t % 10 < 1 / 60) { /* game over screens are fine; keep stepping */ }
    }
    IN.keys.clear(); IN.fire = false;
    render();
    return { bad, shots, drove, state: G.state, mode: G.mode, glErr: gl.getError(), veh: vehicles.length, peds: peds.length, zombies: zombies.length, maxWave: ZG.wave || 0 };
  }, { seconds, opts });
}

(async () => {
  const c = checker('smoke');
  let errors = [];
  {
    const g = await openGame();
    // walk around without a gun, then with one, then grab a car and drive
    const r = await monkey(g.page, 90, { gun: true, drive: true });
    c.check('chế độ thường: không có vị trí NaN', r.bad === 0, r);
    c.check('chế độ thường: có bắn', r.shots > 0);
    c.check('chế độ thường: có lên xe và lái', r.drove > 0);
    c.check('chế độ thường: WebGL không lỗi', r.glErr === 0);
    errors = errors.concat(g.errors);
    await g.browser.close();
  }
  {
    const g = await openGame({ mode: 'zombie' });
    const r = await monkey(g.page, 120, { gun: true });
    c.check('Đêm Zombie: không có vị trí NaN', r.bad === 0, r);
    c.check('Đêm Zombie: sự kiện chạy trong chế độ thường', r.mode == null && r.maxWave >= 1, r);
    c.check('Đêm Zombie: WebGL không lỗi', r.glErr === 0);
    errors = errors.concat(g.errors);
    await g.browser.close();
  }
  {
    // the 8 outfits from the user's pictures: every one draws, some passers-by wear them, the
    // pause-menu button dresses the player and keeps the choice
    const g = await openGame();
    const r = await g.page.evaluate(() => {
      const out = { n: FIT_KEYS.length, drawn: 0, peds: 0 };
      const segT = () => RP3.on ? RP3.rows : PM.bk ? PM.bk.torso.count : PM.seg ? PM.seg[RB['spine.002']].count : PM.torso.count + PM.torsoF.count;
      for (const k of FIT_KEYS) { const before = segT(); person(fitLook(k), P.x, P.y, 0, 'walk', 0.3, true, {}); if (segT() > before) out.drawn++; }
      let fit = 0; for (let i = 0; i < 400; i++) { const k = makeLook().fit; if (k && k !== 'nu_ao_dai' && k !== 'nam_xe_om') fit++; } out.share = fit / 400;
      document.getElementById('pFit').click(); out.player = P.look.fit; out.label = document.getElementById('pFit').textContent;
      out.saved = localStorage.getItem('pkn-fit');
      for (let i = 0; i < FIT_KEYS.length; i++) document.getElementById('pFit').click();
      out.back = P.look.fit === undefined;
      // more lifelike people: blinking (eyes shut when lying down), heads turning to the player close
      // by, not all the same height, zombies with their own face (no bright eyes)
      const look = makeLook(), spy = [], real = instPushM;
      instPushM = (m, M, r, g2, b, e) => { spy.push([m, Array.from(M)]); real(m, M, r, g2, b, e); };
      const lids = (pose, o) => { let n = 0; const t0 = G.t; for (let i = 0; i < 500; i++) { G.t = t0 + i * 0.02; spy.length = 0; person(look, P.x + 40, P.y, 0, pose, 0, false, o || {}); if (spy.some(q => q[0] === PM.lid || (PM.bk && q[0] === PM.bk.lid))) n++; } G.t = t0; return n; };
      RP3.on = false;   // blinking and the face pieces belong to the plain people of weak machines; the scans have photo faces
      out.blink = lids('walk'); out.downLids = lids('down', { fall: 1 });
      const P0 = { x: P.x, y: P.y };
      const headM = o => { spy.length = 0; person(look, P0.x + 40, P0.y, 0, 'walk', 0, false, o); const h = spy.find(q => q[0] === PM.head || (PM.bk && q[0] === PM.bk.head)); return h ? h[1] : null; }; P.x = P0.x + 40; P.y = P0.y - 60;       // the player off to one side of the person
      const act0 = P.active; P.active = true; const hA = headM({}), hB = headM({ see: true }); P.x = P0.x; P.y = P0.y; P.active = act0;
      out.turns = !!hA && !!hB && Math.abs(hA[0] - hB[0]) + Math.abs(hA[2] - hB[2]) > 0.1;
      spy.length = 0; person(look, P.x + 40, P.y, 0, 'zombie', 0, true, { zk: 'walker' }); out.zface = PM.bk ? spy.some(q => q[0] === PM.bk.face.zombie) && !spy.some(q => q[0] === PM.bk.lid || q[0] === PM.bk.face.angry) : SFZ.length ? spy.some(q => SFZ.some(m => Object.values(SFM[m]).some(g => g === q[0] || (g && (g.b === q[0] || g.s === q[0] || g.p === q[0]))))) && !spy.some(q => q[0] === PM.lid || q[0] === PM.face.angry) : spy.some(q => q[0] === PM.face.zombie) && !spy.some(q => q[0] === PM.lid || q[0] === PM.face.angry);   // Sketchfab zombies: their own model and face
      RP3.on = true; instPushM = real;
      const hs = new Set(); for (let i = 0; i < 60; i++) hs.add(lookExtra(makeLook()).tall); out.heights = hs.size; out.hRange = Math.min(...hs) >= 0.95 && Math.max(...hs) <= 1.05;
      update(1 / 60, 1 / 60); render();
      return out;
    });
    c.check('8 bộ đồ theo ảnh + áo dài + áo xe ôm đều vẽ được', r.n === 10 && r.drawn === 10, r);
    c.check('người chớp mắt vài giây một lần, nằm gục thì nhắm mắt', r.blink >= 6 && r.blink <= 60 && r.downLids === 500, { blink: r.blink, down: r.downLids });
    c.check('người đi đường quay đầu nhìn anh khi ở gần', r.turns, r.turns);
    c.check('người cao thấp khác nhau, zombie có mặt riêng', r.heights >= 5 && r.hRange && r.zface, { h: r.heights, range: r.hRange, z: r.zface });
    c.check('khoảng 1/5 người đi đường mặc các bộ đồ này', r.share > 0.1 && r.share < 0.34, r.share);
    c.check('nút TRANG PHỤC đổi đồ người chơi và nhớ lựa chọn', r.player === 'nam_ao_den' && r.saved === 'nam_ao_den' && r.label.includes('TRANG PHỤC') && r.back, r);
    errors = errors.concat(g.errors);
    await g.browser.close();
  }
  c.done(errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
