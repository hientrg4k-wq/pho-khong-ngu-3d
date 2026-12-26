// Real eyes (3u3-mat.js): the first person view sits in the head that is drawn, the gun and the hands are where a player sees them
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('mat'), g = await openGame({ width: 640, height: 360 });
  await g.page.evaluate(() => { GFX.pick = GFX.level = 'mid'; G.clockLock = 600; CHEAT.god = true; WEATHER.lock = 'clear'; CAM.mode = 3; render(); }); await g.page.waitForTimeout(700);
  const r = await g.page.evaluate(async () => {
    const o = {}, D = 1 / 30, wait = ms => new Promise(q => setTimeout(q, ms)), RS = roadSpot(3300, 2000, 0, 900, 'car', false), clear = () => { setStars(0); for (let i = vehicles.length - 1; i >= 0; i--) if (vehicles[i] !== P.car && dist(vehicles[i].x, vehicles[i].y, RS.x, RS.y) < 260) vehicles.splice(i, 1); peds.length = 0; };
    const see = n => { for (let i = 0; i < (n || 3); i++) { G.t += 0.12; CAM.userT = 0; updateCamera(0.3); render(); } }, step = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); update(D, D); updateCamera(D); } };
    const at = (x, y, z) => { const q = project(x, y, z, {}); return q ? [q.x / VW - 0.5, q.y / VH - 0.5] : null; };
    // on foot
    clear(); P.x = RS.x; P.y = RS.y; P.weapon = 'fist'; CAM.yaw = RS.a || 0; CAM.pitch = 0.05; IN.mouse.x = VW / 2; IN.mouse.y = VH / 2; step(20); see(4); const base = P.z + (P.ez || 0);
    o.eye = CAM.eye[1] - base; o.head = CAM.eye[1] - MT.hy; o.fr = R3.frame - MT.fr; o.fwd = (CAM.eye[0] - P.x) * Math.cos(CAM.yaw) + (CAM.eye[2] - P.y) * Math.sin(CAM.yaw);
    CAM.pitch = 1.2; see(); const chest = at(P.x + Math.cos(CAM.yaw) * 1.4, base + 11, P.y + Math.sin(CAM.yaw) * 1.4); o.down = chest; CAM.pitch = 0.05;
    P.crouch = true; see(9); o.low = CAM.eye[1] - base; P.crouch = false; see(9); o.back = CAM.eye[1] - base;
    // guns: low on the right; aiming, in the middle
    const g0 = gunAiming; for (const k of ['pistol', 'smg', 'rifle']) { P.weapon = k; P.ammo[k] = 60; sungReset(); see(3); const a = at(MT.mz[0], MT.mz[1], MT.mz[2]); gunAiming = () => true; see(4); const b = at(MT.mz[0], MT.mz[1], MT.mz[2]); gunAiming = g0; o[k] = [a, b]; } P.weapon = 'fist';
    // at the wheel: how far each hand ends from the rim it reaches for, and where it is on the screen
    const f0 = rpReach; let rec = null; rpReach = (s, x, y, z, ...q) => { f0(s, x, y, z, ...q); if (rec && s.length === 1 && s === s.toUpperCase()) { const H = RG[RB['hand.' + s]]; rec.push(Math.hypot(H[3] - x, H[7] - y, H[11] - z) * RIG.scale); } };
    o.wheel = {}; for (const [t, m] of [['sedan', 'sedan'], ['sport', 'sport'], ['van', 'van'], ['bus', 'bus'], ['moto', 'moto_ga']]) {
      P.car = null; clear(); const v = makeVehicle(t, RS.x, RS.y, RS.a || 0, { role: 'player', model: m }); v.keep = true; v.driver = 'player'; P.car = v; P.x = v.x; P.y = v.y; CAM.look = 0; step(3); for (let i = 0; i < 4; i++) { render(); await wait(250); } see(8);
      rec = []; const vr = drawVanRiders3; render(); const C = ckFor(v), E = fpSeat0(v); o.wheel[t] = { n: rec.length, miss: Math.min(...rec.map((q, i) => i % 2 ? Math.max(q, rec[i - 1]) : 99)), all: rec.map(q => +q.toFixed(2)).slice(0, 6), seat: C ? Math.abs(C.L.E[0] - E[0]) + Math.abs(C.L.E[1] - E[1]) : 0, eye: CAM.eye.every(Number.isFinite), pitch: CAM.pitch }; rec = null;
      if (t === 'sedan') {   // the head goes forward when braking, outwards in a bend, back when pulling away
        const run = (vf0, dv, w) => { MT.car = null; CAM.userT = 9; for (let i = 0; i < 14; i++) { v.vf = vf0 + dv * i; v.a += w; v.steer = Math.sign(w); fpCamera(D); } return [MT.ex, MT.ez, MT.turn]; };
        const a0 = v.a; o.brake = run(300, -18, 0); o.go = run(0, 18, 0); o.bend = run(200, 0, 0.03); v.a = a0; v.vf = 0; v.steer = 0;
      }
      if (t === 'moto') { MT.car = null; CAM.userT = 9; for (let i = 0; i < 60; i++) fpCamera(D); o.mp = CAM.pitch; v.lean = 0; o.up = MT.up.slice(); }
    }
    rpReach = f0; o.err = gl.getError(); return o;
  }).catch(e => ({ fail: String(e.stack || e).slice(0, 900) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  const J = JSON.stringify;
  c.check('mắt ngang tầm người thật và ở đúng cái đầu đang vẽ', r.eye > 15.6 && r.eye < 17.2 && r.head > 0.4 && r.head < 1.6 && r.fr <= 2 && r.fwd > 0 && r.fwd < 2.5, J([r.eye, r.head, r.fr, r.fwd]));
  c.check('cúi nhìn xuống thấy người mình', r.down && Math.abs(r.down[0]) < 0.2 && r.down[1] > 0.1 && r.down[1] < 0.75, J(r.down));
  c.check('ngồi xuống thì mắt thấp xuống, đứng lên thì về chỗ cũ', r.low < r.eye - 2.5 && Math.abs(r.back - r.eye) < 0.5, J([r.low, r.back]));
  for (const k of ['pistol', 'smg', 'rifle']) { const [a, b] = r[k]; c.check('súng ' + k + ': thường ở góc dưới bên phải, ngắm thì vào giữa', a && b && a[0] > 0.02 && a[0] < 0.4 && a[1] > 0.02 && a[1] < 0.5 && Math.abs(b[0]) < 0.04 && b[1] > -0.02 && b[1] < 0.15, J(r[k])); }
  for (const t in r.wheel) { const w = r.wheel[t]; c.check(t + ': hai tay chạm vô lăng hoặc tay lái', w.n >= 2 && w.miss < (t === 'moto' ? 1.5 : 1.2) && w.seat < 0.7 && w.eye, J(w)); }
  c.check('phanh thì đầu chúi tới, tăng ga thì ngả ra, vào cua thì nhìn vào cua', r.brake[0] > 0.1 && r.go[0] < -0.1 && Math.abs(r.bend[1]) > 0.05 && Math.abs(r.bend[2]) > 0.02, J([r.brake, r.go, r.bend]));
  c.check('đi xe máy: mắt nhìn hơi xuống để thấy tay lái', r.mp > 0.2 && r.mp < 0.45 && r.up[1] > 0.9, J([r.mp, r.up]));
  c.check('không lỗi đồ họa', r.err === 0, r.err);
  c.done(g.errors); await g.browser.close();
})();
