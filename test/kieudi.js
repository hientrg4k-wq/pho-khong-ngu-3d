// Everybody walks in their own way (3w3-kieudi.js): who gets which, the numbers in the pose, feet still do not slide
const { openGame, checker } = require("./lib.js");
const PRE = `const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); CAM.userT = 0; updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P._ef = -9; cam.x = x; cam.y = y; };
G.state = "play"; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 660; WEATHER.lock = "clear"; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;`;
(async () => {
  const c = checker('kieudi'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(PRE => { eval(PRE + `
    const L = (o) => ({ shirt: '#3a6ea5', pants: '#2b2f38', skin: SKINS[1], hair: '#111', hat: false, ...o }), of = o => { const l = L(o); return wkOf(l, {}, lookExtra(l)); };
    res.who = [of({ hair: '#cfcfcf' }), of({ uni: true }), of({ role: 'gang' }), of({ role: 'cop' }), wkOf(P.look, {}, lookExtra(P.look))];
    G.clockLock = 660; peds.length = 0; const N = 400, n = {}; for (let k = 0; k < N; k++) { const p = spawnPedFree(200, 9900); n[p.wk] = (n[p.wk] || 0) + 1; if (p.wk === 'gia' || p.wk === 'gay') res.old = Math.max(res.old || 0, p.spd); } res.day = n; peds.length = 0;
    G.clock = 1320; let d = 0; for (let k = 0; k < N; k++) if (spawnPedFree(200, 9900).wk === 'say') d++; res.night = d; peds.length = 0;
    // the pose: walk each style on the spot and measure the trunk, the arms, the feet
    const f = rpGait, B = k => RG[RB[k]], M = {}; let cur = ''; rpGait = (...a) => { f(...a); if (!cur || a[0].m < 0.98) return; const n = B('neck'), b = B('spine.001'), al = B('foot.L'), ar = B('foot.R'), q = M[cur] || (M[cur] = { lean: 0, n: 0, sx: [9, -9], hx: 0, z: [9, -9], bad: 0 }); q.lean += Math.atan2(n[11] - b[11], n[7] - b[7]); q.n++; q.sx = [Math.min(q.sx[0], n[3]), Math.max(q.sx[1], n[3])]; q.hx = Math.max(q.hx, Math.abs(B('hand.L')[3] - B('hand.R')[3])); q.z = [Math.min(q.z[0], al[11]), Math.max(q.z[1], al[11])]; for (const m of RG) for (let i = 0; i < 12; i++) if (!isFinite(m[i])) q.bad++; };
    const sd = seDraw; let look = null, ph = 0, v = 18, sc = 1; seDraw = () => { sd(); if (look) castP(look, 200, 9900, 1.5, ph, true, { scale: sc }); };
    put(200, 10060); updateCamera = () => {}; CAM.eye = [200, 12, 9960]; CAM.tgt = [200, 8, 9900]; cam.x = 200; cam.y = 9900; G.clockLock = 660;
    for (const k of ['', 'gia', 'gay', 'anh', 'linh', 'say', 'voi', 'lu', 'dien', 'nhay']) { cur = ''; look = L({ wk: k, rpn: 'nathan', fem: false }); v = 18 * (WK_DEF[k] ? WK_DEF[k].spd : 1); sc = k === 'nhay' ? 0.7 : 1; for (let i = 0; i < 100; i++) { if (i === 30) cur = k || 'thuong'; G.t += 1 / 30; ph += v * 0.17 / 30; render(); } } cur = ''; look = null; rpGait = f; seDraw = sd;
    res.M = {}; for (const k in M) { const q = M[k]; res.M[k] = { lean: +(q.lean / q.n).toFixed(3), sway: +(q.sx[1] - q.sx[0]).toFixed(3), arms: +q.hx.toFixed(3), step: +(q.z[1] - q.z[0]).toFixed(3), bad: q.bad }; }
    res.slip = [0.55, 1.1].map(l => +(gaitWay(12, 1, l) / gaitWay(12, 1)).toFixed(2));
    // the frightened old ones are slower than the others
    res.flee = [wkFlee({ pace: 0.45 }), wkFlee({ pace: 1 })];
    // the player: drunk, then sober
    CLP.drunk = 1; P.wkT = 0; for (let i = 0; i < 90; i++) { G.t += 1 / 30; render(); } window._r = res;`); return window._r; }, PRE);
  const M = r.M; c.check('who walks how', /gia|gay/.test(r.who[0]) && r.who[1] === 'linh' && r.who[2] === 'anh' && r.who[3] === 'linh' && r.who[4] === '', r.who);
  c.check('by day: old people, people in a hurry, plain ones; no drunks', (r.day.gia || 0) + (r.day.gay || 0) > 12 && r.day.voi > 10 && r.day[''] > 80 && !r.day.say, r.day); c.check('old people are slow', r.old < 13, r.old); c.check('some drunks at night', r.night > 15 && r.night < 90, r.night);
  c.check('no broken pose', Object.values(M).length === 10 && Object.values(M).every(q => !q.bad), Object.keys(M)); c.check('old: bent, short steps', M.gia.lean > M.thuong.lean + 0.15 && M.gay.step < M.thuong.step * 0.75, [M.thuong, M.gia, M.gay]);
  c.check('gang: arms wide, soldier: upright', M.anh.arms > M.thuong.arms + 0.1 && M.linh.lean <= M.thuong.lean, [M.anh, M.linh]); c.check('drunk: sways far more', M.say.sway > M.thuong.sway * 1.8, [M.say, M.thuong]); c.check('the way of a step follows its length', r.slip[0] === 0.55 && r.slip[1] === 1.1, r.slip); c.check('old people flee slower', r.flee[0] < 0.6 && r.flee[1] === 1, r.flee);
  await g.browser.close(); c.done(g.errors);
})();
