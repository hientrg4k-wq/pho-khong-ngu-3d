// Text and menus that fit the screen (head.html, 4-ui.js), names on the big map (3e-maps.js), and the camera in the
// street (3u4-camnha.js): never in the head, what stands in front of the player opens up.
const { openGame, checker, PAGE } = require('./lib.js');
(async () => {
  const c = checker('chumenu'), g = await openGame({ width: 1366, height: 768 }), p = g.page;
  const box = 'window.BX = e => { const r = (typeof e === "string" ? document.querySelector(e) : e).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; window.INS = b => b[2] > b[0] && b[0] >= 0 && b[1] >= 0 && b[2] <= innerWidth && b[3] <= innerHeight;';
  await p.evaluate(box);
  // menus on a small phone and on a computer: the way out is on the screen, the HUD does not show through, what the menu says does
  for (const [w, h] of [[667, 375], [1366, 768]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const m = await p.evaluate(() => {
      const r = {}, vis = s => getComputedStyle(document.querySelector(s)).visibility; G.money = 1234567; toastT = 0; toastCur = ''; toastQ.length = 0;
      openShop(SHOPS[0]); r.leave = BX('#shopLeave'); r.ok = INS(r.leave); const card = BX('#shopScreen .card'); r.mid = Math.abs((card[0] + card[2]) / 2 - innerWidth / 2) < 12;
      r.hud = vis('#hud'); toast('Chưa đủ tiền'); hudUpdate(0.01); r.toast = [vis('#toast'), document.getElementById('toast').hidden, document.getElementById('toast').textContent, INS(BX('#toast'))];
      closeShop(); r.back = vis('#hud'); return r; });
    c.check(`cửa hàng ${w}x${h}: nút ra nằm trong màn hình, bảng ở giữa`, m.ok && m.mid, m.leave);
    c.check(`cửa hàng ${w}x${h}: chữ ngoài phố ẩn đi, lời nhắn của bảng vẫn hiện`, m.hud === 'hidden' && m.back === 'visible' && m.toast[0] === 'visible' && !m.toast[1] && /đủ tiền/.test(m.toast[2]) && m.toast[3], m);
  }
  const late = await p.evaluate(() => { toastT = 0; toastCur = ''; toastQ.length = 0; toast('Tin ngoài phố', 3); hudUpdate(0.01); const a = document.getElementById('toast').textContent; openPause(); hudUpdate(0.01); const b = document.getElementById('toast').hidden; showScreen('pause', false); G.state = 'play'; hudUpdate(0.01); return [a, b, document.getElementById('toast').hidden, document.getElementById('toast').textContent]; });
  c.check('tin ngoài phố đợi đóng bảng rồi mới hiện lại', late[0] === late[3] && late[1] && !late[2], late);
  // the names on the map: none on another, on the buttons or on the player, and large enough to read
  for (const z of [1, 4]) {
    const m = await p.evaluate(async z => {
      LEG.open = false; openMap(); await new Promise(r => setTimeout(r, 300)); if (z > 1) { zoomMap(z); mapCenterOn(P.x, P.y); }
      const px = [], mn = mapName; mapName = (...a) => { const r = mn(...a); if (r) px.push(a[4] / BM.dpr); return r; }; drawBigMap(); mapName = mn;   // the size of every name drawn (not the signs inside the icons)
      const U = MN.used, bad = []; for (let i = 0; i < U.length; i++) for (let j = 0; j < i; j++) if (U[i][0] < U[j][2] && U[i][2] > U[j][0] && U[i][1] < U[j][3] && U[i][3] > U[j][1]) bad.push([j, i]);
      const r = { names: MN.n, bad: bad.length, small: px.length ? +Math.min(...px).toFixed(1) : 0, z: MAPV.z }; if (z > 1) zoomMap(0.01); closeMap(); return r; }, z);
    c.check(`bản đồ x${z}: tên không chồng lên nhau, đọc được`, m.names > 12 && !m.bad && m.small >= 9, m);
  }
  // the camera with a wall or a trunk right behind
  await p.setViewportSize({ width: 640, height: 360 });
  const cam = await p.evaluate(() => {
    GFX.pick = GFX.level = 'high'; P.weapon = 'fist'; const near = L => L.sort((a, b) => dist2(a.x, a.y, START.x, START.y) - dist2(b.x, b.y, START.x, START.y)), out = { wall: [], tree: [] };
    const go = (x, y, a, mode) => { P.car = null; P.x = x; P.y = y; P.vx = P.vy = 0; CAM.mode = mode; CAM.pitch = 0.2; CAM.coll = 1; CAM.np = 0; update(1 / 30, 1 / 30); P.x = x; P.y = y; P.vx = P.vy = 0; P.a = a; for (let i = 0; i < 60; i++) { CAM.yaw = a; CAM.userT = 0; updateCamera(1 / 30); } const e = CAM.eye; return [+Math.hypot(e[0] - P.x, e[1] - 15.5 - (P.ez || 0), e[2] - P.y).toFixed(1), CAM.hide]; };
    const W = []; for (const b of buildings) { if (b.x0 < 200 || b.y0 < 200 || b.x1 > SPAN - 200 || b.y1 > SPAN - 200 || b.x1 - b.x0 < 30 || b.y1 - b.y0 < 30) continue; const x = b.x1 + 5, y = (b.y0 + b.y1) / 2; let ok = heightAt(b.x1 - 6, y) > 25; for (let r = 0; r < 50 && ok; r += 5) if (solidAt(x + r, y) || circAt(x + r, y, 4)) ok = false; if (ok) W.push({ x, y }); }
    for (const w of near(W).slice(0, 4)) for (const m of [0, 1]) out.wall.push(go(w.x, w.y, 0, m));
    // a trunk between the camera and the player: how much of the red shirt is on the screen, with the opening and without
    const red = on => { if (!on) PEEK.v[3] = 0; render(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, X = Math.round(w * 0.42), wd = Math.round(w * 0.16), px = new Uint8Array(wd * h * 4); gl.readPixels(X, 0, wd, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 70 && px[i] > px[i + 1] * 2.4 && px[i] > px[i + 2] * 2) n++; return n; };
    P.look.shirt = '#ff0000'; delete P.look.rp; P.look.rpn = 'manuel';
    for (const t of near(trees.filter(t => t.x > 200 && t.y > 200 && t.x < SPAN - 200 && t.y < SPAN - 200))) { if (out.tree.length > 3) break; for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const C = Math.cos(a), S = Math.sin(a); let ok = !solidAt(t.x + C * 12, t.y + S * 12); for (let r = 4; r < 60 && ok; r += 4) if (solidAt(t.x - C * r, t.y - S * r)) ok = false; if (!ok) continue; const q = go(t.x + C * 12, t.y + S * 12, a, 0); render(); const open = red(true), w = PEEK.v[3], shut = red(false); out.tree.push([...q, w, open, shut]); break; } }
    out.err = gl.getError(); return out; });
  c.check('lưng sát tường: camera không chui vào đầu', cam.wall.length === 8 && cam.wall.every(q => q[0] > 20 && !q[1]), cam.wall);
  c.check('gốc cây trước camera mở ra, vẫn thấy người', cam.tree.length === 4 && cam.tree.every(q => q[0] > 20 && !q[1] && q[2] > 0 && q[3] > 60) && cam.tree.some(q => q[3] > q[4] * 1.3) && !cam.err, cam.tree);
  // the title: the help panel stays on the screen and scrolls by itself
  const p2 = await g.browser.newPage({ viewport: { width: 1366, height: 768 } }); await p2.goto(PAGE); await p2.waitForFunction(() => typeof R3 !== 'undefined' && (R3.ready || R3.error || !GL_OK), null, { timeout: 60000 }); await p2.evaluate(box);
  const tt = []; for (const [w, h] of [[1366, 768], [667, 375]]) { await p2.setViewportSize({ width: w, height: h }); await p2.waitForTimeout(250); tt.push(await p2.evaluate(() => { const h = document.querySelector('#title .help'), b = BX(h); return [INS(b), h.scrollHeight >= h.clientHeight, INS(BX('#playBtn')), b]; })); }
  c.check('màn hình chính: bảng hướng dẫn và nút CHƠI nằm trong màn hình', tt.every(q => q[0] && q[1] && q[2]), tt);
  c.done(g.errors); await g.browser.close();
})();
