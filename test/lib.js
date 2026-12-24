// Shared helpers for the browser tests (Playwright + headless Chromium).
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const PAGE = pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href;

// Opens the built game, waits for the 3D renderer, starts a game and then stops the real
// game loop: headless WebGL is software-rendered (a few frames a second), so tests step the
// game themselves with update(dt, rdt) and updateCamera(dt) and get exact, repeatable timing.
async function openGame({ width = 800, height = 480, mode = 'play', modau = false } = {}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message + '\n' + String(e.stack || '').split('\n').slice(1, 4).join('\n')));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  if (!modau) await page.addInitScript(() => { window.NO_MODAU = true; });   // tests start in the street with all shops open; test/modau.js plays the opening
  await page.goto(PAGE);
  await page.waitForFunction(() => typeof R3 !== 'undefined' && (R3.ready || R3.error || !GL_OK), null, { timeout: 60000 });
  const ok = await page.evaluate(() => ({ gl: GL_OK, ready: R3.ready, err: R3.error ? String(R3.error) : null }));
  if (!ok.ready) throw new Error('Renderer không khởi động được (cần WebGL2): ' + JSON.stringify(ok));
  await page.waitForFunction(() => typeof VOX_DATA !== 'undefined', null, { timeout: 60000 });   // the voices come last, in the background
  await page.click(mode === 'zombie' ? '#zomBtn' : '#playBtn');
  await page.waitForTimeout(300);
  // the natural weather follows the real date; tests start from a clear sky so every run is the same
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; WEATHER.lock = 'clear'; SCHED.lock = true; SEASON.lock = 'thu'; if (typeof DLY !== 'undefined') { DLY.ok = [1, 1, 1]; DLY.all = 1; } CAP.on = false; CSGT.on = false; GWAR.on = false; G.clockLock = 12 * 60; G.rain = G.wet = G.cloud = G.fog = G.wind = G.gust = 0; });
  await page.waitForTimeout(1000);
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
