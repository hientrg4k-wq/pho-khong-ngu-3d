// Phố trong thành phố (3v-streets.js): vỉa hè rộng, cây và đèn không đứng dưới lòng đường, ô tô và xe máy đi đúng làn, dừng trước vạch
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame({ width: 480, height: 270 });
  const c = checker('streets');
  const r = await page.evaluate(() => {
    const out = { walk: MARG - CRW };
    const off = (x, y) => Math.min(Math.abs(x - Math.round(x / CELL) * CELL), Math.abs(y - Math.round(y / CELL) * CELL));
    const inCity = o => o.x > 0 && o.x < SPAN && o.y > 0 && o.y < SPAN;
    const onSt = o => inCity(o) && edges.some(e => !e.land && !e.deck && distToSeg(o.x, o.y, e.x0, e.y0, e.x1, e.y1) < CRW + 1);   // (quảng trường, công viên to nằm đè lên vài đường kẻ ô: ở đó không có phố)
    out.badTree = circs.filter(o => o.kind === 'tree' && onSt(o)).length;
    out.badLamp = lamps.filter(o => o.z === undefined && onSt(o)).length;
    out.walkers = regions.filter(q => q.loop && q.type === 'block').every(q => { const L = q.loop; return Math.abs(L.x0 - Math.round(L.x0 / CELL) * CELL) > CRW + 6; });
    G.state = 'play'; P.inv = 1e9; P.x = 6 * CELL + 200; P.y = 3 * CELL + 200;
    const car = [], moto = [], stops = [];
    for (let i = 0; i < 60 * 45; i++) {
      update(1 / 60, 1 / 60); updateCamera(1 / 60);
      if (i % 20) continue;
      for (const v of vehicles) {
        if (v.driver !== 'ai' || !v.ai || v.ai.mode !== 'traffic' || !v.ai.route || v.role !== 'traffic' || !inCity(v) || v.ai.passT > 0 || v.ai.pullT > 0) continue;
        const A = nodes[v.ai.route[0]], B = nodes[v.ai.route[1]]; if (A.land || B.land || A.fly || B.fly) continue;
        const L = dist(A.x, A.y, B.x, B.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, s = (v.x - A.x) * ux + (v.y - A.y) * uy, w = -(v.x - A.x) * uy + (v.y - A.y) * ux;
        if (s < 130 || s > L - 110) continue;
        (v.type === 'moto' ? moto : car).push(w);
      }
    }
    // xe chạy tới các ngã tư đang đèn đỏ quanh đó
    const lit = nodes.filter(n => n.lit && !n.land && n.nb.length === 4 && dist(n.x, n.y, P.x, P.y) < 1300).slice(0, 10), mine = [];
    for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k].driver === 'ai') removeVehicle(k);
    for (const n of lit) for (const i of n.nb) { const A = nodes[i]; if (A.land || signalState(n, A.y === n.y ? 'h' : 'v') !== 'r') continue; const L = dist(A.x, A.y, n.x, n.y), ux = (n.x - A.x) / L, uy = (n.y - A.y) / L, v = makeVehicle('sedan', A.x + ux * 200 - uy * CITY_CAR, A.y + uy * 200 + ux * CITY_CAR, Math.atan2(uy, ux), { driver: 'ai', role: 'traffic' }); aiInitRoute(v, i, n.id, 'traffic'); v.keep = true; mine.push([v, n, ux, uy]); }
    for (let i = 0; i < 60 * 8; i++) { update(1 / 60, 1 / 60); for (const [v, n, ux, uy] of mine) if (v.ai && v.ai.redStop && v.speed < 3 && !v._st && v.ai.route[1] === n.id) { v._st = 1; stops.push((n.x - v.x) * ux + (n.y - v.y) * uy - v.d.L / 2); } }
    const share = (a, lo, hi) => a.length ? +(a.filter(w => w > lo && w < hi).length / a.length).toFixed(2) : 0;
    out.car = [car.length, share(car, 9, 21)]; out.moto = [moto.length, share(moto, 27, 38)];
    out.stops = [stops.length, Math.round(Math.min(...stops))];
    render(); out.gl = gl.getError(); return out;
  });
  c.check('vỉa hè rộng hơn trước (20 → 26)', r.walk === 26, r.walk);
  c.check('cây, đèn đứng trên vỉa hè; lối đi bộ cách lòng đường', !r.badTree && !r.badLamp && r.walkers, r);
  c.check('ô tô đi làn trong', r.car[0] > 40 && r.car[1] > 0.85, r.car);
  c.check('xe máy đi làn riêng sát vỉa hè', r.moto[0] > 20 && r.moto[1] > 0.85, r.moto);
  c.check('đèn đỏ: xe dừng trước vạch, không đè vạch sang đường', r.stops[0] > 3 && r.stops[1] > 60, r.stops);
  c.check('vẽ không lỗi', r.gl === 0, r.gl);
  await browser.close();
  c.done(errors);
})();
