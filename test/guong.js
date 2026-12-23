// Gương chiếu hậu phản chiếu cảnh thật (3u2-guong.js).
// Run: npm run build && node test/guong.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('guong'), g = await openGame({ width: 480, height: 270 }), p = g.page;
  await p.evaluate(() => {
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = true; WEATHER.lock = 'clear'; G.clockLock = 700; G.mission = null; STORY.noLead = true; spawnerTick = () => {};
    GFX.level = 'mid'; peds.length = 0; for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    let bd = 0, bx = 0, by = 0; const A = ARENA, ob = (x, y) => { let d = 1e9; for (const q of A.cover || []) d = Math.min(d, Math.hypot((q.x !== undefined ? q.x : (q.x0 + q.x1) / 2) - x, (q.y !== undefined ? q.y : (q.y0 + q.y1) / 2) - y)); return d; };
    for (let x = A.x0 + 250; x < A.x1 - 250; x += 40) for (let y = A.y0 + 250; y < A.y1 - 250; y += 40) { const d = ob(x, y); if (d > bd) { bd = d; bx = x; by = y; } }
    window.X0 = bx; window.Y0 = by; P.x = bx; P.y = by + 60;
    window.car = (t, m, dx, dy, o) => { const v = makeVehicle(t, X0 + dx, Y0 + dy, 0, Object.assign({ model: m }, o)); v.keep = v.sleep = true; return v; };
    window.run = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } render(); };
    // red pixels in the picture of mirror k: how many, and their middle as the driver sees it (-1 left .. 1 right)
    window.red = k => {
      const W = MIR.W, H = MIR.H, b = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, MIR.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, MIR.tex[k], 0); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      let n = 0, s = 0, e = 0; for (let i = 0; i < W * H; i++) { if (b[i * 4] > 70 && b[i * 4] > b[i * 4 + 1] * 2.6 && b[i * 4] > b[i * 4 + 2] * 2.6) { n++; s += i % W; } if (b[i * 4] + b[i * 4 + 1] + b[i * 4 + 2] > 60) e++; } return { n, at: n ? +(1 - 2 * s / n / W).toFixed(2) : 0, lit: +(e / W / H).toFixed(2) };
    };
    xeTick(); render();
  });
  await p.waitForFunction(() => { xeTick(); for (const k of ['sport_az', 'sedan_ki', 'truck_lc', 'hatch_mi', 'pickup_lb', 'moto_su', 'noithat']) xeGet(k); return ['sport_az', 'sedan_ki', 'truck_lc', 'hatch_mi', 'pickup_lb', 'moto_su', 'noithat'].every(k => XE.M[k] && XE.M[k].ok); }, null, { timeout: 40000, polling: 100 });
  const r = await p.evaluate(() => {
    const res = {}; const v = car('sport', 'sport_az', 0, 0, { color: '#3a4048' }); enterCar(v);   // a colour of its own: a red car would see itself in the mirror
    CAM.mode = 0; run(20); render(); res.tp = [MIR.n, MIR.list.length];
    CAM.mode = 3; run(60); for (let i = 0; i < 8; i++) render();
    const no = { a: red(0), b: red(1) }, f0 = R3.frame; res.no = no; res.keep = [f0 % 1, R3.eye[0] === CAM.eye[0], R3.vp !== MIR.vp, R3.planes !== MIR.planes];
    const o = car('sedan', 'sedan_ki', -90, -14, { color: '#e01010' }); run(1); for (let i = 0; i < 8; i++) render(); res.left = { a: red(0), b: red(1), list: MIR.list.slice(), sees: inView(o.x, o.y, 20) };
    o.y = Y0 + 14; for (let i = 0; i < 8; i++) render(); res.right = red(0);
    // the inside mirror is drawn over its housing in the main picture
    const n0 = MIR.n; for (let i = 0; i < 8; i++) render(); res.rate = MIR.n - n0;
    GFX.level = 'low'; const n1 = MIR.n; gl.getError(); MIR.P = null; MIR.tex = []; const pm = POST.ms; POST.ms = 0; for (let i = 0; i < 9; i++) render(); res.low = [MIR.n - n1, MIR.list.slice()]; GFX.level = 'mid'; POST.ms = pm; res.lowErr = gl.getError();
    MIR.on = false; render(); res.off = MIR.list.length; MIR.on = true;
    res.m = {}; for (const [t, m] of [['sedan', 'sedan_ki'], ['van', 'truck_lc'], ['hatch', 'hatch_mi'], ['sedan', 'pickup_lb'], ['moto', 'moto_su'], ['sedan', 'suv'], ['van', 'van'], ['sport', 'sport_f8']]) { const q = car(t, m, 200, 0); res.m[m] = mirOf(q).map(x => x ? 1 : 0).join(''); removeVehicle(vehicles.indexOf(q)); }
    res.gl = gl.getError(); return res;
  });
  c.check('third person: no mirror pictures', r.tp[0] === 0 && r.tp[1] === 0, JSON.stringify(r.tp));
  c.check('the main view is put back after a mirror', r.keep.join() === '0,true,true,true', JSON.stringify(r.keep));
  c.check('nothing red behind: no red in the mirrors, but a lit scene', r.no.a.n < 500 && r.no.b.n < 500 && r.no.a.lit > 0.8 && r.no.b.lit > 0.8, JSON.stringify(r.no));
  c.check('a red car behind on the left shows in the inside and the left mirror', r.left.a.n > 4000 && r.left.a.at < -0.1 && r.left.b.n > 1500 && !r.left.sees && r.left.list.includes(1), JSON.stringify(r.left));
  c.check('... on the right: on the right side of the mirror', r.right.n > 4000 && r.right.at > 0.1, JSON.stringify(r.right));
  c.check('one mirror every other frame; weak machines: only the inside one, every third', r.rate === 4 && r.low[0] >= 3 && r.low[0] <= 4 && r.low[1].join() === '0' && r.off === 0, JSON.stringify([r.rate, r.low, r.off]));
  c.check('mirrors found in every kind of vehicle', r.m.sedan_ki === '111' && r.m.truck_lc === '011' && r.m.hatch_mi === '111' && r.m.pickup_lb === '111' && r.m.moto_su === '011' && r.m.suv === '111' && r.m.van === '111' && r.m.sport_f8 === '111', JSON.stringify(r.m));
  c.check('no errors', r.gl === 0 && r.lowErr === 0 && !g.errors.length, JSON.stringify([r.gl, r.lowErr, g.errors.slice(0, 3)]));
  await g.browser.close(); c.done();
})().catch(e => { console.error(e); process.exit(1); });
