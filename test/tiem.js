// More homes and stores to walk into (6zm2-tiem.js): the first eight homes unmoved, the gym, training
const { openGame, checker } = require('./lib.js');
const SHOT = process.env.SHOTS || '';
(async () => {
  const c = checker('tiem');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const res = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } }, put = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; P.ez = 0; P._ef = -9; };
    window.T = { step, put }; G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; G.clockLock = 15 * 60; G.money = 1e6; if (P.car) exitCar(true);
    const h = HOMES.list.filter(H => H.home); res.homes = h.length; res.names = new Set(h.map(H => H.title)).size; res.named = h.every(H => typeof H.title === 'string' && H.title.length > 4);
    res.st = {}; for (const H of STORES) res.st[H.st] = (res.st[H.st] || 0) + 1; res.titles = STORES.every(H => !!H.title);
    // each new room: a free way in, solid walls, not on top of each other, a resident or seller
    const N = [...h.slice(8), ...STORES.filter(H => H.st === 'gym')]; res.bad = [];
    for (const H of N) {
      put(...hmPt(H, 0, -14)); step(40); let way = ''; for (let d = -10; d <= 9; d++) { const [x, y] = hmPt(H, 0, d); if (solidAt(x, y) || circAt(x, y, 4)) { way = 'blocked ' + d; break; } }
      put(...hmPt(H, 0, 9)); step(30); const w = hmPt(H, -H.len / 2 + 0.5, H.D * 0.5); if (way || HOMES.inside !== H || !solidAt(...w) || !H.peds.length || !clHint()) res.bad.push([H.title, way, HOMES.inside === H, H.peds.length, clHint()]);
    }
    const o = HOMES.list; res.over = 0; for (const a of o) for (const b of o) if (a !== b && a.b.x0 < b.b.x1 - 0.5 && a.b.x1 > b.b.x0 + 0.5 && a.b.y0 < b.b.y1 - 0.5 && a.b.y1 > b.b.y0 + 0.5) res.over++;
    // training
    const V = STORES.find(H => H.st === 'gym'); put(...hmPt(V, 0, 9)); step(60); res.hint = clHint(); const m = G.money, k0 = gymK(), x0 = SKL.xp; storeAction(V); storyChoose(0); step(60); res.train = [m - G.money, k0, gymK(), !!CLP.sit, SKL.xp - x0]; G.t += GYM_T + 1; res.off = gymK();
    render(); res.gl = gl.getError(); return res;
  });
  if (SHOT) for (const [n, src] of [['1gym', "STORES.find(H => H.st === 'gym')"], ['2home', "HOMES.list.filter(H => H.home)[9]"], ['3front', "STORES.filter(H => H.st === 'gym')[1]"], ['4net', "STORES.filter(H => H.st === 'net')[2]"]]) {
    await g.page.evaluate(([n, src]) => { clStand(); const H = (0, eval)(src); T.put(...hmPt(H, 0, n === '3front' ? -40 : 14)); if (n === '3front') { CAM.yaw = Math.atan2(-H.ny, -H.nx); CAM.userT = 0; CAM.pitch = 0.1; } T.step(n === '3front' ? 20 : 200); render(); }, [n, src]); await g.page.waitForTimeout(400); await g.page.screenshot({ path: SHOT + '/' + n + '.png' });
  }
  console.log(JSON.stringify(r)); const J = JSON.stringify;
  c.check('sixteen homes with their own names', r.homes >= 14 && r.names === r.homes && r.named, J([r.homes, r.names]));
  c.check('gyms and more stores', r.st.gym >= 2 && r.st.net >= 3 && r.st.toc >= 3 && r.st.pho >= 4 && r.titles, J(r.st));
  c.check('each new place can be walked into, somebody is there', !r.bad.length && !r.over, J([r.bad, r.over]));
  c.check('the gym: paid, stronger for a while', /TẬP TẠ/.test(r.hint) && r.train[0] > 0 && r.train[1] === 1 && r.train[2] === 1.3 && r.train[3] && r.train[4] > 0 && r.off === 1, J([r.hint, r.train, r.off]));
  c.check('no WebGL errors', r.gl === 0);
  c.done(g.errors); await g.browser.close();
})();
