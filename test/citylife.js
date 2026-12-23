// Phố sống: quán nhậu, karaoke, phố đèn đỏ, chợ, người làm việc theo giờ (6zj-citylife.js).
// Run: npm run build && node test/citylife.js [thư mục ảnh]
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('citylife');
  const g = await openGame({ width: 960, height: 540 });
  const dir = process.argv[2];
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = { err: [] };
    const tryR = (k, f) => { try { f(); } catch (e) { res.err.push(k + ': ' + e.message); } };
    G.stars = 0; CHEAT.god = true;
    const go = V => { const [x, y] = clPt(V, 0, 18); P.x = x; P.y = y; P.vx = P.vy = 0; step(70); };
    res.kinds = {}; for (const V of CL.V) if (!V.tra && V.k !== 'nv') res.kinds[V.k] = (res.kinds[V.k] || 0) + 1;
    res.spots = CL.V.every(V => !onRoadway(V.x, V.y) && !solidAt(V.x, V.y));
    const N = CL.V.find(V => V.k === 'nhau'), D = CL.V.find(V => V.k === 'dem'), K = CL.V.find(V => V.k === 'karaoke'), M = CL.V.find(V => V.k === 'cho');
    // evening: the quán nhậu is full
    G.clockLock = 20 * 60;
    tryR('nhau', () => { go(N); res.nhau = { live: N.live, n: N.peds.length, sit: N.peds.filter(p => p.job && p.job.sit).length, waiter: N.peds.some(p => p.job && p.job.role === 'waiter') }; });
    tryR('nhau2', () => { const W = N.peds.find(p => p.job.role === 'waiter'), x0 = W.x, y0 = W.y; let mx = 0; for (let k = 0; k < 30; k++) { step(30); mx = Math.max(mx, Math.hypot(W.x - x0, W.y - y0)); } res.waiterMoved = mx > 3; res.toasts = CL.toasts; render(); drawOverlay(); });
    // the market is shut at night: nobody
    tryR('cho0', () => { go(M); res.choNight = M.live; });
    // walk away: the staff go home
    tryR('far', () => { const [x, y] = clPt(N, 0, 2000); P.x = x; P.y = y; step(60); res.farN = N.live || N.peds.length; });
    // late night: phố đèn đỏ and karaoke
    G.clockLock = 23 * 60;
    tryR('dem', () => { go(D); res.dem = { live: D.live, bounce: D.peds.filter(p => p.job.role === 'bounce').length, party: D.peds.filter(p => p.job.role === 'party').length }; render(); drawOverlay(); });
    tryR('bar', () => {
      const B = CL.V.find(V => V.k === 'bar'); go(B); const R = k => B.peds.filter(p => p.job.role === k).length;
      res.bar = { park: B.reg.type === 'park', live: B.live, tend: R('tend'), dj: R('dj'), dance: B.peds.filter(p => p.job.dance).length, bounce: R('bounce'), stool: B.peds.filter(p => p.job.hi && p.job.sit).length,
        trees: trees.filter(t => Math.abs(t.x - B.x) < B.len / 2 && Math.abs(t.y - B.y) < B.hw).length, solid: solidAt(...clPt(B, -28, -32)) };
      render(); drawOverlay();
    });
    tryR('kara', () => { go(K); res.kara = { live: K.live, greet: K.peds.filter(p => p.job.role === 'greet').length }; });
    // morning: the market sells, the bars are shut
    G.clockLock = 9 * 60;
    tryR('cho', () => { go(M); const Ms = CL.V.filter(V => V.k === 'cho' && V.reg === M.reg); res.cho = { live: Ms.filter(V => V.live).length, vendor: Ms.reduce((s, V) => s + V.peds.filter(p => p.job.role === 'vendor').length, 0), shop: Ms.reduce((s, V) => s + V.peds.filter(p => p.job.role === 'shop').length, 0) }; step(300); render(); drawOverlay(); });
    tryR('dem9', () => { go(D); res.dem9 = D.live; });
    // gunfire: everybody at work runs, and they are ordinary passers-by now
    G.clockLock = 20 * 60;
    tryR('panic', () => {
      go(N); const ps = N.peds.slice(); panicAround(N.x, N.y, 300); step(3);
      res.panic = { n: ps.length, run: ps.filter(p => p.state === 'run' && p.role === 'ped' && !p.job).length, left: N.peds.length };
    });
    // the beer garden in the other park: open sky, tables full in the evening
    tryR('garden', () => {
      const Gd = CL.V.find(V => V.garden); go(Gd);
      res.garden = { park: Gd.reg.type === 'park', reg: Gd.reg !== CL.V.find(V => V.k === 'bar').reg, live: Gd.live, tables: Gd.tables.length, sit: Gd.peds.filter(p => p.job.sit).length, waiter: Gd.peds.filter(p => p.job.role === 'waiter').length, cook: Gd.peds.some(p => p.job.role === 'cook') };
    });
    // the walkers' count does not include the workers
    res.cl = CL.n;
    return res;
  });
  console.log(JSON.stringify(r));
  if (dir) {
    const shots = [['nhau', 20], ['dem', 22.5], ['karaoke', 21], ['cho', 9]];
    for (const [k, h] of shots) {
      await g.page.evaluate(([k, h]) => {
        G.clockLock = h * 60; const V = CL.V.find(V => V.k === k); CAM.mode = 0;
        const [x, y] = clPt(V, -10, 30); P.x = x; P.y = y; P.a = Math.atan2(V.y - y, V.x - x) + 0.5; CAM.yaw = P.a;
        for (let i = 0; i < 90; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
        render(); drawOverlay();
      }, [k, h]);
      await g.page.screenshot({ path: dir + '/cl-' + k + '.png' });
    }
  }
  c.check('không lỗi', r.err.length === 0 && g.errors.length === 0, r.err.concat(g.errors));
  c.check('đủ chỗ: 3 quán nhậu vỉa hè + 1 bia hơi công viên + phố ẩm thực (4), bar công viên + bar bãi biển, 2 karaoke, phố đèn đỏ (4), chợ, 3 cà phê vỉa hè + cà phê kính', r.kinds.nhau === 8 && r.kinds.bar === 2 && r.kinds.karaoke === 2 && r.kinds.dem === 4 && r.kinds.cho >= 4 && r.kinds.cafe === 4 && r.spots, r.kinds);
  c.check('tối: quán nhậu có người ngồi uống + người chạy bàn', r.nhau && r.nhau.live && r.nhau.sit >= 4 && r.nhau.waiter, r.nhau);
  c.check('người chạy bàn đi lại, bàn dzô', r.waiterMoved && r.toasts > 0, [r.waiterMoved, r.toasts]);
  c.check('đêm chợ đóng cửa', r.choNight === false, r.choNight);
  c.check('đi xa: người làm về', r.farN === 0 || r.farN === false, r.farN);
  c.check('phố đèn đỏ: bảo vệ + nhóm ăn chơi', r.dem && r.dem.live && r.dem.bounce === 4 && r.dem.party >= 4, r.dem);
  c.check('bar ngoài trời trong công viên: pha chế, DJ, người nhảy, bảo vệ, khách ngồi quầy; bỏ cây, quầy là vật cản', r.bar && r.bar.park && r.bar.live && r.bar.tend === 1 && r.bar.dj === 1 && r.bar.dance >= 3 && r.bar.bounce >= 1 && r.bar.stool >= 1 && r.bar.trees === 0 && r.bar.solid, r.bar);
  c.check('bia hơi ngoài trời ở công viên kia: 9 bàn, đông khách, chạy bàn, đầu bếp', r.garden && r.garden.park && r.garden.reg && r.garden.live && r.garden.tables === 9 && r.garden.sit >= 12 && r.garden.waiter >= 1 && r.garden.cook, r.garden);
  c.check('karaoke: người đón khách', r.kara && r.kara.live && r.kara.greet === 2, r.kara);
  c.check('sáng: chợ có người bán + người mua', r.cho && r.cho.live >= 1 && r.cho.vendor >= 4 && r.cho.shop >= 1, r.cho);
  c.check('sáng: phố đèn đỏ đóng cửa', r.dem9 === false, r.dem9);
  c.check('nổ súng: người làm bỏ chạy, thành người đi đường', r.panic && r.panic.n > 0 && r.panic.run === r.panic.n && r.panic.left === 0, r.panic);
  await g.browser.close(); c.done();
})();
