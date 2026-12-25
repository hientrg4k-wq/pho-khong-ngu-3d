// Phones: tapping a button twice (or using two fingers) must not zoom the page (người dùng yêu cầu)
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url'), { checker } = require('./lib');
(async () => {
  const c = checker('zoom'), b = await chromium.launch(), x = await b.newContext({ viewport: { width: 741, height: 316 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await x.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(() => { window.NO_MODAU = true; });
  await p.goto(pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href);
  await p.waitForFunction(() => typeof R3 !== 'undefined' && R3.ready, null, { timeout: 60000 });
  const all = () => p.evaluate(() => { const bad = {}; let n = 0; for (const e of document.querySelectorAll('body, body *')) { n++; const t = getComputedStyle(e).touchAction; if (/auto|manipulation|pinch/.test(t)) bad[(e.id || e.className || e.tagName) + ':' + t] = 1; } return { n, bad: Object.keys(bad).slice(0, 12) }; });
  const t0 = await all(); c.check('mọi thứ trên trang đều khóa zoom', t0.n > 300 && !t0.bad.length, t0);
  const i = await p.evaluate(() => [...document.querySelectorAll('input,textarea')].filter(e => !/range|checkbox|file|color/.test(e.type)).map(e => [e.id, parseFloat(getComputedStyle(e).fontSize)])); c.check('ô nhập chữ từ 16 trở lên: iPhone không tự phóng to', i.length > 1 && i.every(q => q[1] >= 16), i);
  await p.tap('#playBtn'); await p.waitForFunction(() => G.state === 'play', null, { timeout: 20000 }); await p.waitForTimeout(400);
  // real touch points, one or two fingers at a time
  const S = await x.newCDPSession(p), scale = () => p.evaluate(() => visualViewport.scale), send = (type, pts) => S.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q[2] === undefined ? i : q[2] })) });
  const at = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, s);
  const taps = async (sel, n) => { const q = await at(sel); if (!q) return null; for (let k = 0; k < n; k++) { await send('touchStart', [q]); await send('touchEnd', []); } await p.waitForTimeout(120); return scale(); };
  await p.evaluate(() => { for (const k of ['pistol', 'smg', 'rifle']) P.ammo[k] = 60; P.weapon = 'pistol'; CHEAT.god = true; window.zd = {}; window.zp = 0; document.addEventListener('touchend', e => { zp += e.defaultPrevented ? 1 : 0; }); }); await p.waitForTimeout(300);
  const r = {}; for (const s of ['#bFire', '#bJump', '#bWeap']) { await p.evaluate(() => { zp = 0; }); r[s] = [await taps(s, 4), await p.evaluate(() => zp)]; } c.check('nút đánh, nhảy, đổi: bấm liên tục 4 lần, cú chạm nào cũng thuộc về game', Object.values(r).every(q => q[0] === 1 && q[1] === 4), r);
  // running: one thumb holds the stick, the other hand changes the weapon with ĐỔI, then with the name in the corner
  const z = await at('#joyzone'), run = async sel => { const q = await at(sel), w = () => p.evaluate(() => [P.weapon, IN.joy.on]); await send('touchStart', [z]); await send('touchMove', [[z[0], z[1] - 50]]); await p.waitForTimeout(150); const a = await w(); if (sel === '#bWeap') await send('touchStart', [[z[0], z[1] - 50], q]);
    else await p.evaluate(([sel, q]) => { const el = document.querySelector(sel), joy = document.getElementById('joyzone'), T = (id, target, x, y) => new Touch({ identifier: id, target, clientX: x, clientY: y }), j = T(900, joy, 9, 9), t = T(901, el, q[0], q[1]);   // DevTools cannot lift one finger of two
      for (const [k, on] of [['touchstart', [j, t]], ['touchend', [j]]]) el.dispatchEvent(new TouchEvent(k, { bubbles: true, cancelable: true, touches: on, changedTouches: [t], targetTouches: [] })); }, [sel, q]); await p.waitForTimeout(150); const e = await w(); await send('touchEnd', []); return [a, e]; };
  for (const s of ['#bWeap', '#weap']) { const q = await run(s).catch(e => String(e)); c.check('đang chạy vẫn đổi được vũ khí: ' + s, Array.isArray(q) && q[0][0] !== q[1][0] && q[0][1] && q[1][1], q); }
  const wh = await p.evaluate(() => { const a = P.weapon; document.getElementById('game').dispatchEvent(new WheelEvent('wheel', { deltaX: 100, deltaY: 0, shiftKey: true, cancelable: true })); return [a, P.weapon]; }); c.check('máy tính: giữ Shift chạy, lăn chuột vẫn đổi vũ khí', wh[0] !== wh[1], wh);
  // driving: the pedals and the steering pad
  await p.evaluate(() => { const v = makeVehicle('sedan', P.x + 30, P.y, 0, {}); enterCar(v); }); await p.waitForTimeout(400);
  const d = {}; for (const s of ['#bGas', '#bRev', '#sLeft', '#bBrake']) { await p.evaluate(() => { zp = 0; }); d[s] = [await taps(s, 4), await p.evaluate(() => zp)]; } c.check('nút lái: bấm liên tục 4 lần, không phóng to', Object.values(d).every(q => q[0] === 1 && q[1] === 4), d);
  // two quick taps in a menu still count as two presses
  await p.evaluate(() => { const b = document.createElement('button'); b.id = 'zT'; b.style.cssText = 'position:fixed;left:300px;top:100px;width:120px;height:60px;z-index:9999;pointer-events:auto'; window.zn = 0; b.onclick = () => { zn++; }; document.body.append(b); });
  const u = [await taps('#zT', 2), await p.evaluate(() => zn)]; c.check('nút trong menu: bấm hai lần tính đúng hai lần', u[0] === 1 && u[1] === 2, u);
  await b.close(); c.done(errors);
})();
