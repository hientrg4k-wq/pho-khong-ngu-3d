// blood on the body (6zzr-maunguoi.js): a bullet leaves a wound on the person it hits, on the side it came from
const { openGame, checker } = require('./lib.js');
(async () => {
  const g = await openGame({ width: 480, height: 320 }), c = checker('maunguoi'), p = g.page;
  await p.evaluate(() => {
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; SE.wait = 9999; WEATHER.lock = 'clear'; G.clockLock = 700; G.mission = null; STORY.noLead = true; spawnerTick = () => {}; setStars = () => {};
    peds.length = 0; vehicles.length = 0; P.car = null; P.x = 60; P.y = 9130; P.vx = P.vy = 0; CAM.locked = true;
    let A = 0; for (let k = 0; k < 24; k++) { const t = k / 24 * TAU; let ok = true; for (let d = 8; d < 190; d += 6) if (solidAt(P.x + Math.cos(t) * d, P.y + Math.sin(t) * d, true)) ok = false; if (ok) { A = t; break; } }
    window.A = A; window.CA = Math.cos(A); window.SA = Math.sin(A);
    // someone 50 units ahead; turn: 0 looks at the player, PI away from the player
    window.one = (turn, side) => { const q = { x: P.x + CA * 50 - SA * (side || 0), y: P.y + SA * 50 + CA * (side || 0), a: A + Math.PI + turn, vx: 0, vy: 0, phase: 0, spd: 0, path: null, downT: 0, emo: 'calm', job: null, state: 'xx', look: { shirt: '#e8e4da', pants: '#8a8a80', skin: '#d9a07a', hair: '#1a1512', rpn: 'manuel' } }; peds.push(q); return q; };
    window.eye = () => { CAM.eye = [P.x + CA * 18, 13, P.y + SA * 18]; CAM.tgt = [P.x + CA * 50, 10, P.y + SA * 50]; CAM.fovY = 0.7; };
    window.red = () => { eye(); render(); render(); const W = cv.width, H = cv.height, b = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); let n = 0; for (let i = 0; i < b.length; i += 4) if (b[i] > 45 && b[i] > b[i + 1] * 2.4 && b[i] > b[i + 2] * 2.4) n++; return n; };
    window.bullet = (q, o) => applyHit({ kind: 'ped', ent: q, x: q.x - CA * 3, y: q.y - SA * 3 }, 34, CA, SA, o || 'npc');
  });
  await p.waitForFunction(() => { render(); return RP3.ready; }, null, { timeout: 30000, polling: 100 });
  let r = await p.evaluate(() => {
    P.x -= CA * 40; P.y -= SA * 40; const q = one(0), z = one(0, 20); const n0 = red(); knockPed = () => {}; bullet(q); G.t += 3; const M = MAU.m.get(q.look), n1 = red();
    return { n0, n1, w: M && M.w.map(w => [w.x, w.y, w.z].map(v => Math.round(v))), other: MAU.m.has(z.look), gl: gl.getError() };
  });
  c.check('trúng đạn: máu hiện trên người đó, phía viên đạn tới (mặt trước), xuyên ra sau lưng', r.w && r.w.length === 2 && r.w[0][2] > 0 && r.w[1][2] < 0 && r.n1 > r.n0 + 60, r);
  c.check('người đứng cạnh không dính máu, không lỗi đồ họa', !r.other && r.gl === 0, r);
  r = await p.evaluate(() => { peds.length = 0; MAU.m.clear(); const q = one(Math.PI); bullet(q); const s = one(Math.PI / 2, 20); bullet(s); return { back: MAU.m.get(q.look).w[0].z, side: MAU.m.get(s.look).w[0].x }; });
  c.check('bắn từ sau lưng thì máu ở lưng, bắn từ bên hông thì ở hông', r.back < -2 && Math.abs(r.side) > 5, r);
  r = await p.evaluate(() => { peds.length = 0; MAU.m.clear(); const q = one(0); bullet(q); const w = MAU.m.get(q.look).w[0], D = () => { render(); let v = 0; for (let k = 0; k < RP3.rows; k++) v = Math.max(v, RP3.data[(k * RP3.W + RP_KD + 3) * 4 + 3]); return [v % 100, Math.floor(v / 100) / 10]; }; w.t = G.t; eye(); const a = D(); G.t += 1; const b = D(); G.t += 8; return { a, b, c: D() }; });
  c.check('máu loang to dần và chảy thành vệt dài dần', r.a[0] < r.b[0] && r.b[0] < r.c[0] && r.a[1] < 0.5 && r.c[1] > r.b[1] && r.c[1] > 6, r);
  r = await p.evaluate(() => { peds.length = 0; MAU.m.clear(); const q = one(0); for (let k = 0; k < 14; k++) bullet(q); const n = MAU.m.get(q.look).w.length, R = Math.max(...MAU.m.get(q.look).w.map(w => w.R)); const f = one(0, 20); MELEE_NOW = true; bullet(f); MELEE_NOW = false; return { n, R, fist: MAU.m.has(f.look), gl: (eye(), render(), gl.getError()) }; });
  c.check('bắn nhiều viên: tối đa 5 vết, vết cũ thấm rộng ra; đấm thì không có lỗ đạn', r.n <= 5 && r.n >= 2 && r.R > 7 && r.R <= 15 && !r.fist && r.gl === 0, r);
  r = await p.evaluate(() => {
    peds.length = 0; MAU.m.clear(); parts.length = 0; const q = one(0); P.weapon = 'rifle'; P.ammo.rifle = 60; sungReset(); P.a = P.aim = CAM.yaw = A; CAM.pitch = 0.1; for (let k = 0; k < 40; k++) updateCamera(1 / 60); for (const k of ['Numpad0', 'NumpadDecimal']) IN.codes.add(k); P.fireCD = 0; let n = 0; setStars = () => {};
    for (let k = 0; k < 90 && !MAU.m.has(q.look); k++) { q.x = P.x + CA * 50; q.y = P.y + SA * 50; if (!peds.includes(q)) peds.push(q); q.state = 'xx'; update(1 / 60, 1 / 60); updateCamera(1 / 60); n = k; }
    IN.codes.clear(); const hit = MAU.m.has(q.look), M = MAU.m.get(q.look); parts.length = 0; let dr = 0; q.downT = 0; q.state = 'xx'; for (let k = 0; k < 90; k++) { q.x += CA * 0.6; q.y += SA * 0.6; mauTick(1 / 60); dr = Math.max(dr, parts.filter(e => e.k === 'blood').length); }
    const st = stains.filter(s => s.kind === 'blood' && s.r < 2.7).length; G.t += MAU.life + 1; mauTick(1 / 60); return { hit, n, am: P.ammo.rifle, k: AIMPT.kind, at: [AIMPT.x - P.x, AIMPT.y - P.y, CA * 50, SA * 50].map(Math.round), lk: CAM.locked, over: G.over, dn: P.downT, front: M && M.w[0].z, dr, st, left: MAU.m.size };
  });
  c.check('người chơi bắn thật: có vết máu, máu nhỏ giọt và để lại vệt trên đường; lâu sau thì hết', r.hit && r.dr > 1 && r.st > 0 && r.left === 0, r);
  c.check('không có lỗi', g.errors.length === 0, g.errors);
  c.done(g.errors); await g.browser.close();
})();
