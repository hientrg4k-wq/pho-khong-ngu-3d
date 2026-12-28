// Rooms (3y3-noithat.js, 6zzz5-noithatnha.js), the camera in them (3u4-camnha.js), the looking glasses
// (3u5-guongnha.js), and that nothing drawn is lost to two functions of one name.
const { openGame, checker } = require('./lib.js'), fs = require('fs'), path = require('path');
(async () => {
  const c = checker('camnha');
  { const D = path.join(__dirname, '..', 'src'), seen = new Map(), bad = []; for (const f of fs.readdirSync(D)) if (/\.js$/.test(f) && f !== '3z4-chieudata.js') for (const m of fs.readFileSync(path.join(D, f), 'utf8').matchAll(/^(?:async )?function\*? ([\w$]+)/gm)) { if (seen.has(m[1])) bad.push(m[1]); seen.set(m[1], f); } c.check('không có hai hàm trùng tên', !bad.length && seen.size > 1500, [seen.size, bad]); }
  const g = await openGame({ width: 640, height: 360 }), p = g.page;
  await p.evaluate(() => { GFX.pick = GFX.level = 'high'; G.clockLock = G.clock = 600; WEATHER.lock = 'clear'; window.FR = k => { for (let i = 0; i < k; i++) { update(1 / 30, 1 / 30); updateCamera(1 / 30); } render(); }; });
  const st = await p.evaluate(async () => { FR(2); for (let i = 0; i < 60 && !PR.ready; i++) await new Promise(r => setTimeout(r, 50)); FR(1); let n = 0; for (const k in PR.by) n += PR.by[k].m.count; return { ready: PR.ready, n, kinds: Object.keys(PR.by).length, err: gl.getError() }; });
  c.check('đồ vật ngoài phố (chậu cây, thùng rác, ghế...) có được vẽ', st.ready && st.n > 10 && st.kinds > 10 && !st.err, st);
  // every room of every house can be built, is full of things, and gives its memory back
  const rm = await p.evaluate(() => { const r = { n: 0, bad: [], ms: 0, tri: [1e9, 0] }; for (const o of NT.L) { const t = performance.now(); o.was = undefined; ntBuild(o); r.ms = Math.max(r.ms, Math.round(performance.now() - t)); const tri = o.mesh.reduce((s, q) => s + ['m', 'gl', 'ng', 'mk', 'kn'].reduce((a, k) => a + (q[k] ? q[k].n / 3 : 0), 0), 0); r.n++; r.tri = [Math.min(r.tri[0], tri), Math.max(r.tri[1], tri)]; if (tri < 3000 || !o.mesh.every(q => q.put.every(v => ntModel(v.n, v.pr)))) r.bad.push(o.H.st || o.H.i); ntFree(o); o.mesh = null; } r.err = gl.getError(); return r; });
  c.check('phòng nào cũng dựng được, đủ đồ', rm.n > 40 && !rm.bad.length && !rm.err && rm.ms < 1500, rm);
  // the camera: behind the player and near, in the room, not looking down from the ceiling
  const cam = await p.evaluate(() => {
    const out = [], seen = {}; for (const H of HOMES.list) {
      const k = H.tro ? 'tro' : H.cafe ? 'cafe' : H.store ? H.st : H.base ? 'base' : H.bt ? 'bt' : 'home'; if (seen[k]) continue; seen[k] = 1; const b = H.b; let q = null, bs = 0;
      for (let x = b.x0 + 5; x < b.x1; x += 4) for (let y = b.y0 + 5; y < b.y1; y += 4) { if (solidAt(x, y)) continue; let m = 99; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; let r = 4; while (r < 30 && !solidAt(x + Math.cos(a) * r, y + Math.sin(a) * r)) r += 2; m = Math.min(m, r); } if (m > bs) { bs = m; q = [x, y]; } }
      P.x = q[0]; P.y = q[1]; P.ez = 0; P.vx = P.vy = 0; CAM.mode = 0; CAM.coll = 1;
      for (let i = 0; i < 4; i++) { CAM.yaw = P.a = i * TAU / 4; CAM.pitch = 0.22; FR(24); const e = CAM.eye, d = Math.hypot(e[0] - P.x, e[2] - P.y), y = e[1] - (P.ez || 0), t = Math.atan2(y - 14, d); out.push([k, i, +d.toFixed(1), +y.toFixed(1), +t.toFixed(2), HOMES.inside === H, e[0] > b.x0 - 1 && e[0] < b.x1 + 1 && e[2] > b.y0 - 1 && e[2] < b.y1 + 1]); }
    } return out; });
  const badc = cam.filter(q => !q[5] || !q[6] || q[2] > 31 || q[3] > 38 || q[4] > 1.05);
  c.check('camera trong nhà: ở trong phòng, sau lưng, không chúi từ trần xuống', cam.length > 40 && badc.length <= 2, { n: cam.length, badc });
  // first person: at the height of the eyes in every room
  const fp = await p.evaluate(() => { CAM.mode = 3; const o = []; for (const H of [TRO.H, HOMES.list.find(h => h.cafe), HOMES.list.find(h => h.st === 'net')]) { P.x = H.cx; P.y = H.cy; P.ez = 0; for (let i = 0; i < 12; i++) FR(1); o.push(+(R3.eye[1] - (P.ez || 0)).toFixed(1), +Math.hypot(R3.eye[0] - P.x, R3.eye[2] - P.y).toFixed(1)); } return o; });
  c.check('góc nhìn thứ nhất: đúng tầm mắt', fp.every((v, i) => i % 2 ? v < 4 : v > 14 && v < 18.5), fp);
  // the looking glass of the rented room shows the player (a red shirt) in first person too
  const mi = await p.evaluate(() => {
    const H = TRO.H; P.look.shirt = '#ff0000'; delete P.look.rp; P.look.rpn = 'manuel'; P.x = H.cx; P.y = H.cy; P.ez = 0; FR(3); const q = H.nt.mir[0], r = { n: H.nt.mir.length }, S = 768;
    const look = (d, sd) => { P.x = q.c[0] + q.n[0] * d + q.r[0] * sd; P.y = q.c[2] + q.n[2] * d + q.r[2] * sd; CAM.mode = 3; CAM.yaw = P.a = Math.atan2(q.c[2] - P.y, q.c[0] - P.x); CAM.pitch = 0; const n = GN.n; FR(12); const px = new Uint8Array(GN.W * GN.W * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, GN.fbo); gl.readPixels(0, 0, GN.W, GN.W, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let red = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 90 && px[i] > px[i + 1] * 2.2 && px[i] > px[i + 2] * 2.2) red++; return [GN.n - n, +(red / (GN.W * GN.W)).toFixed(3)]; };
    r.front = look(9, 0); r.side = look(9, 7); GN.on = false; const n = GN.n; FR(3); r.off = GN.n - n; GN.on = true; r.err = gl.getError(); r.far = MIR.far; return r; });
  c.check('gương trong phòng soi thấy mình; đứng lệch thì không', mi.front[0] > 0 && mi.front[1] > 0.12 && mi.side[1] < 0.08 && !mi.off && !mi.err && mi.far === 760, mi);
  const tg = await p.evaluate(() => { const H = TRO.H; P.x = H.cx; P.y = H.cy; CAM.mode = 0; FR(8); const a = [H.cx, H.cy], b = [H.b.x0 - 60, H.cy]; project(a[0], 12, a[1], _pp); const r = [tagOut()]; project(b[0], 12, b[1], _pp); r.push(tagOut()); r.push(ringIn(H.x, H.y, 24)); return r; });
  c.check('bảng tên ngoài phố không lọt qua tường vào nhà', tg.join() === 'false,true,true', tg);
  c.done(g.errors); await g.browser.close();
})();
