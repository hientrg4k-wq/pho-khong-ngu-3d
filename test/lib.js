// Shared helpers for the browser tests (Playwright + headless Chromium).
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const SEED = +(process.env.SEED || 1);
const PAGE = pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href;

// Opens the built game, waits for the 3D renderer, starts a game and then stops the real
// game loop: headless WebGL is software-rendered (a few frames a second), so tests step the
// game themselves with update(dt, rdt) and updateCamera(dt) and get exact, repeatable timing.
async function openGame({ width = 800, height = 480, mode = 'play', modau = false, simulationOnly = false } = {}) {
  const browser = await chromium.launch(simulationOnly ? {args:['--enable-unsafe-swiftshader','--mute-audio']} : {});
  const timeout=simulationOnly?360000:60000;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message + '\n' + String(e.stack || '').split('\n').slice(1, 4).join('\n')));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  if (!modau) await page.addInitScript(() => { window.NO_MODAU = true; });   // tests start in the street with all shops open; test/modau.js plays the opening
  // the game's dice are seeded, so two runs are much alike; another set of dice: SEED=7 node test/x.js
  await page.addInitScript(s => { let a = s >>> 0; window.reseed = n => { a = n >>> 0; }; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, SEED);
  // the game's loop is held from the very start and stepped by hand (window.stepFrames), 1/60 s a frame: every run opens in the same street, with the
  // same cars at the same places, however fast the machine is (before, the number of frames before the stop differed, and tests failed now and then)
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window); let held = null, n = 60;
    window.requestAnimationFrame = f => { if (f && f.name === 'loop') { held = f; return 1; } return raf(f); };
    window.stepFrames = k => { for (let i = 0; i < k && held; i++) { const f = held; held = null; f(n++ * 1000 / 60); } };
  });
  page.setDefaultTimeout(timeout);
  await page.goto(process.env.GAME_URL || PAGE,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => typeof R3 !== 'undefined' && (R3.ready || R3.error || !GL_OK), null, { timeout });
  const ok = await page.evaluate(() => ({ gl: GL_OK, ready: R3.ready, err: R3.error ? String(R3.error) : null }));
  if (!ok.ready) throw new Error('Renderer không khởi động được (cần WebGL2): ' + JSON.stringify(ok));
  await page.waitForFunction(() => typeof VOX_DATA !== 'undefined', null, { timeout });   // the voices come last, in the background
  // the tests were written for a machine without a graphics card (level LOW: 24 cars around the player); on a fast card
  // the game picks HIGH by itself, with more than twice the traffic, and the driving tests meet jams they do not expect
  await page.evaluate(() => { GFX.auto = 'low'; gfxApply(); });
  await page.evaluate(s => reseed(s), SEED);
  await page.click('#playBtn');
  if (mode === 'zombie') await page.evaluate(() => { G.tut = 3; zevStart(); });   // as the button in SỰ KIỆN does
  // the real cars' data comes in the background; it is waited for, or doors, seats and hands depend on how busy the machine is
  await page.evaluate(() => { if (typeof XED === 'undefined' && !XE.asked) { XE.asked = true; BOOT.more('xedata'); } });
  await page.waitForFunction(() => typeof XED !== 'undefined', null, { timeout });
  // the natural weather follows the real date; tests start from a clear sky so every run is the same
  await page.evaluate(([SEED_,sim]) => { WEATHER.lock = 'clear'; SCHED.lock = true; SEASON.lock = 'thu'; if (typeof DLY !== 'undefined') { DLY.ok = [1, 1, 1]; DLY.all = 1; } CAP.on = false; CSGT.on = false; GWAR.on = false; G.clockLock = 12 * 60; G.rain = G.wet = G.cloud = G.fog = G.wind = G.gust = 0; reseed(SEED_);
    // Input and aim tests need camera matrices, not 45 full GPU draws.
    if (sim) {
      for (let i=0;i<45;i++) {update(1/60,1/60);updateCamera(1/60);hudUpdate(1/60);}
      setupMatrices();
    } else stepFrames(45);
    window.requestAnimationFrame = () => 0;
  }, [SEED,simulationOnly]);
  await page.waitForTimeout(200);
  // how many frames ran before the loop stopped depends on the machine: from here on every run starts with the same clock and dice
  await page.evaluate(s => { G.t = Math.max(G.t, 5); VID = 5000; GANG.n = 50; reseed(s); }, SEED);
  return { browser, page, errors };
}

// Tiny assertion collector: prints every check, exits non-zero if any failed.
function checker(name) {
  let failed = 0;
  return {
    check(label, cond, info) {
      if (!cond) failed++;
      console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${info !== undefined ? '  ' + JSON.stringify(info) : ''}`);
    },
    done(errors) {
      if (errors && errors.length) { failed++; console.log('FAIL  lỗi trong trang:\n' + errors.join('\n')); }
      console.log(failed ? `${name}: ${failed} lỗi` : `${name}: tất cả đều qua`);
      process.exitCode = failed ? 1 : 0;
    },
  };
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;

module.exports = { openGame, checker, near, PAGE };
