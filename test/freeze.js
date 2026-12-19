// The game does not freeze (người dùng báo: chơi trên laptop thì game bị đứng màn hình):
// a fault inside one frame does not stop the frames after it; a lost WebGL context (an overloaded
// laptop card) saves, reloads at lower graphics and carries on in the game where the player stood.
// Run: npm run build && node test/freeze.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('freeze');
  const g = await openGame({ width: 640, height: 400 });
  const { page } = g;
  // a fault in one frame: the loop goes on
  const a = await page.evaluate(() => {
    const uc = updateCamera; let thrown = 0;
    updateCamera = dt => { if (thrown < 1) { thrown++; throw new Error('thử lỗi'); } return uc(dt); };
    // (the test page stops the browser's own frames: drive the game's loop by hand)
    const t0 = G.t; let now = performance.now();
    for (let i = 0; i < 40; i++) { now += 1000 / 60; loop(now); }
    updateCamera = uc;
    return { ran: G.t - t0, errs: ERRS.n, last: ERRS.last };
  });
  g.errors.length = 0;   // the fault above was put there on purpose
  c.check('lỗi trong một khung hình: game vẫn chạy tiếp', a.ran > 0.3 && a.errs >= 1, a);
  // the card loses the context: saved, reloaded, back in the game at the same spot
  const b0 = await page.evaluate(() => { P.x = START.x + 300; P.y = START.y; GFX.pick = 'high'; gfxApply(); return { x: P.x, y: P.y }; });
  await page.evaluate(() => { gl.getExtension('WEBGL_lose_context').loseContext(); });
  await page.waitForTimeout(1800);
  await page.waitForFunction(() => typeof G !== 'undefined' && G.state === 'play' && typeof R3 !== 'undefined' && R3.ready, null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(500);
  const b = await page.evaluate(() => ({ state: G.state, x: P.x, y: P.y, pick: GFX.pick, resumed: !!GPU_LOST.resumed }));
  c.check('mất card đồ họa: tự lưu, tải lại, vào lại game đúng chỗ', b.state === 'play' && b.resumed && Math.hypot(b.x - b0.x, b.y - b0.y) < 40, { b0, b });
  c.check('tải lại với đồ họa nhẹ hơn', b.pick === 'mid', b.pick);
  c.done(g.errors);
  await g.browser.close();
})();
