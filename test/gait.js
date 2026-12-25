// How people stand, walk and run (3w2-gait.js): upright, the weight on one straight leg and the other knee soft, the foot on the ground stays put
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('gait'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    const f = rpGait, B = k => RG[RB[k]], S = {}; let t = 0;
    rpGait = (st, mi, ex, tb, near) => { f(st, mi, ex, tb, near); if (st.pl > 0.99 && st.m < 0.02) { const al = B('foot.L'), ar = B('foot.R'), n = B('neck'), tl = B('thigh.L'), tr = B('thigh.R'), kl = B('shin.L'), kr = B('shin.R'), q = S[mi] || (S[mi] = { x: 0, z: 0, k: 0, k1: 0, tilt: 0 });
      q.x = Math.max(q.x, Math.abs(n[3] - (al[3] + ar[3]) / 2) / (Math.abs(al[3] - ar[3]) / 2)); q.z = Math.max(q.z, Math.abs(n[11] - (al[11] + ar[11]) / 2)); const a = kl[11] - (tl[11] + al[11]) / 2, b = kr[11] - (tr[11] + ar[11]) / 2; q.k = Math.max(q.k, Math.max(a, b)); q.k1 = Math.max(q.k1, Math.min(a, b)); q.tilt = Math.max(q.tilt, Math.abs(tl[7] - tr[7])); } };
    put(200, 9990); peds.length = 0; for (let k = 0; k < 40; k++) { const q = spawnPedFree(120 + k % 10 * 15, 9880 + Math.floor(k / 10) * 15); q.x = 120 + k % 10 * 15; q.y = 9880 + Math.floor(k / 10) * 15; q.look = { ...q.look, rp: undefined, rpn: RPD.m[k % 8].name, wk: ['', 'voi', 'lu', 'dien', 'anh'][Math.floor(k / 8)] }; q.state = 'job'; q.job = { V: { live: true, peds: [] }, role: 'x', o: {}, mv: false }; }
    updateCamera = () => {}; CAM.eye = [190, 40, 10010]; CAM.tgt = [190, 5, 9900]; cam.x = 190; cam.y = 9900; for (let k = 0; k < 30; k++) { G.t += 0.5; render(); } rpGait = f; res.S = S;
    // the way of a foot on the ground equals the way of the body
    res.slip = [14, 17, 21, 45, 80].map(v => { const r = gaitRun(v), sp = gaitSprint(v), A = gaitLen(v), L = 9, to = GAIT[r > 0.5 ? (sp > 0.5 ? 2 : 1) : 0].to, way = gaitWay(v, 1); let d = 0; const n = 40, a = to * 0.15, b = to * 0.7; for (let i = 0; i < n; i++) { const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n, z0 = gaitAt(u0, r, sp, A)[0], z1 = gaitAt(u1, r, sp, A)[0]; d += (z0 - z1) * L; } return +(d / ((b - a) * way)).toFixed(2); });
    window._r = res;`); return window._r; }, PRE);
  // người dùng: "nhìn hơi lùn": how tall they stand, how long the legs are, how low the camera is on foot
  const h = await g.page.evaluate(() => { const o = RPD.m.map((m, i) => { const M = gaitModel(i), t = RP3.tall[m.fem] * 1; return { fem: m.fem, leg: +(M.L * RIG.scale * t).toFixed(2) }; }); CAM.mode = 3; cycleCamera(); return { o, pitch: CAM.pitch }; }).catch(e => ({ err: String(e) }));
  c.check('long legs (8.1 to 9.2 units from hip to ankle), the camera at the height of the eyes', !h.err && h.pitch === 0.1 && h.o.every(q => q.leg > 8.1 && q.leg < 9.2), h);
  const M = Object.values(r.S); c.check('all eight people measured', M.length === 8, M.length);
  c.check('standing: the neck is between the feet (1 = over one of them), not ahead or behind', M.every(q => q.x < 0.75 && q.z < 0.05), M.map(q => [+q.x.toFixed(3), +q.z.toFixed(3)]));
  c.check('standing: one leg carries and is straight, the other knee is soft, the hips a little aslant (both knees give a little while the weight changes sides)', M.every(q => q.k1 < 0.075 && q.k < 0.13 && q.tilt < 0.03), M.map(q => [+q.k1.toFixed(3), +q.k.toFixed(3), +q.tilt.toFixed(3)]));
  c.check('walking and running: the feet do not slide', r.slip.every(s => s > 0.7 && s < 1.3), r.slip);
  await g.browser.close(); c.done(g.errors);
})();
