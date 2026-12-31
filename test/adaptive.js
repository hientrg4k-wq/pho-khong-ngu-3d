// Exercise the game's real 90-frame adaptation loop without a GPU.
// Run with node test/adaptive.js.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
function section(file, start, end) {
  const text = fs.readFileSync(path.join(__dirname, '..', 'src', file + '.js'), 'utf8');
  const a = text.indexOf(start), b = text.indexOf(end, a);
  assert.ok(a >= 0 && b > a, file + ' section not found');
  return text.slice(a, b);
}
const config = section('0-config', 'const GAME_CONFIG =', 'const PLAYER_HP =');
const game = section('2-game', 'const G = { state:', '/* ---------------- route-following');
const scale = section('3a-gl', 'function qualMax()', 'const SIGNFONT');
const loop = section('4-ui', 'let lastT = 0,', 'function frameErr(');
const graphics = section('4-ui', "$('pGfx').addEventListener", '// weather:');
const session = Function('pick', 'mode', 'mobile', `
  const GPU_LOST = {on:false}, FX = {on:true}, matchMedia = () => ({matches:mobile});
  const window = {matchMedia, devicePixelRatio:mobile ? 3 : 1}, screen = {width:440, height:956};
  const navigator = {userAgent:mobile ? 'iPhone' : 'Desktop'};
  const localStorage = {getItem: key => key === 'pkn-gfx' ? pick : mode, setItem(){}};
  const noop = () => {}, requestAnimationFrame = noop, update = noop, updateCamera = noop, render = noop;
  const hudUpdate = noop, audioUpdate = noop, resize = noop, updateGfxLabel = noop, sfxClick = noop;
  const frameErr = e => {throw e};
  let change, time = 100;
  const $ = () => ({addEventListener: (type, fn) => {change = fn}});
  ${config}
  ${game}
  ${scale}
  ${loop}
  ${graphics}
  return {change, run(ms, windows=1) {
    for(let i=0; i<windows*90; i++) loop(time += ms);
    return [GFX.level, +QUAL.toFixed(3), FX.on, desktopSkipAA];
  }, trim: () => GFX.trim, eased};
`);
const smooth = 1000 / 60;
for (const [pick, min, max] of [['auto', .68, 1], ['mid', .75, 1], ['high', .84, 1.25], ['laptop', .84, 1], ['ultra', .92, 1.35]]) {
  const {run} = session(pick, 'bal', false);
  const level = pick === 'auto' ? 'mid' : pick === 'ultra' || pick === 'laptop' ? 'high' : pick;
  assert.deepEqual(run(40), [level, 1, true, true], pick + ' should drop MSAA before scale');
  assert.deepEqual(run(40, 22), [level, min, level === 'high', true]);
  assert.equal(run(55, 20)[1], pick === 'auto' ? .55 : min);
  assert.deepEqual(run(smooth, 65), [level, max, true, false]);
}
const desktop = session('mid', 'bal', false);
desktop.run(40, 20);
for (let i = 0; i < 10; i++) { desktop.run(smooth, 2); desktop.run(21); }
assert.deepEqual(desktop.run(smooth, 2), ['mid', 1, false, true]);
assert.deepEqual(desktop.run(smooth), ['mid', 1, true, true]);
assert.deepEqual(desktop.run(smooth, 6), ['mid', 1, true, false]);
desktop.run(40, 20);
desktop.change();
assert.deepEqual(desktop.run(smooth), ['low', .75, true, false]);
assert.equal(desktop.run(40, 20)[1], .5);
assert.equal(session('mid', 'bal', false).run(24)[3], false);
const uncapped = session('mid', 'max', false);
assert.equal(uncapped.run(24)[3], true);
assert.equal(uncapped.run(24, 3)[1], .9);
assert.equal(uncapped.run(8, 10)[1], .9); // temporary cap while testing max FPS
assert.deepEqual(uncapped.run(8, 60), ['mid', 1, true, false]);
const iphone = session('auto', 'bal', true);
assert.deepEqual(iphone.run(50, 22), ['low', .5, false, false]);
assert.deepEqual(iphone.run(smooth, 38), ['mid', .78, true, false]);
// Small cuts come first and leave the picture size alone; they go back when it is calm and do not see-saw.
for (const phone of [false, true]) {
  const s = session('auto', 'bal', phone); s.run(smooth, 2); assert.equal(s.trim(), 0); assert.equal(s.eased('soft'), 1);
  const q = s.run(22, 3); assert.equal(s.trim(), 1); assert.deepEqual(s.run(22), q);
  s.run(26, 1); assert.equal(s.trim(), 2); assert.equal(s.eased('soft'), 0);
  s.run(smooth, 3); assert.equal(s.trim(), 2); s.run(smooth, 1); assert.equal(s.trim(), 1);
  s.run(26, 1); assert.equal(s.trim(), 2); s.run(smooth, 7); assert.equal(s.trim(), 2); s.run(smooth, 1); assert.equal(s.trim(), 1);
}
console.log('PASS adaptive desktop presets, recovery, FPS modes and iPhone');
