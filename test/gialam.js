/* Gia Lâm's four-lane roads: joined up, clear of houses and hills, and the traffic keeps to the four lanes. */
const { openGame, checker } = require('./lib');
(async () => {
  const c = checker('gialam'), g = await openGame({ width: 480, height: 270 });
  const r = await g.page.evaluate(() => {
    const res = { narrow: [], blocked: [], dead: [], high: 0, n: 0 };
    const mine = edges.filter(e => { const A = nodes[e.a], B = nodes[e.b]; return LEDGES.includes(e) && Math.max(A.x, B.x) <= LX_E + 1 && !e.ridge; });
    for (const e of mine) {
      const A = nodes[e.a], B = nodes[e.b], l = dist(A.x, A.y, B.x, B.y), ux = (B.x - A.x) / l, uy = (B.y - A.y) / l, w = road4(e.a, e.b);
      if (!w) { if (e.w !== 24 && !e.noTraffic) res.narrow.push([A.x | 0, A.y | 0, B.x | 0, B.y | 0]); continue; }
      for (let s = 0; s <= l; s += 9) for (let u = -w + 3; u <= w - 3; u += 7) { const x = A.x + ux * s - uy * u, y = A.y + uy * s + ux * u; res.n++; if (solidAt(x, y) || circAt(x, y, 0)) res.blocked.push([x | 0, y | 0]); if (landHeight(x, y) > 0.3) res.high++; }
    }
    // (the lookout, the ridge top and the square at the end of the avenue are the only ends)
    for (const n of LNODES) if (n.nb.length === 1 && n.x > -5000) res.dead.push([n.x | 0, n.y | 0]);
    // joints closer than a car's turning room
    res.short = mine.filter(e => e.town && e.w >= GT && dist(nodes[e.a].x, nodes[e.a].y, nodes[e.b].x, nodes[e.b].y) < 70).length;
    res.lamps = lamps.filter(q => q.x < LX_E && q.x > LX_NS - 100 && !q.z && roadDist(q.x, q.y) < -3).length;
    // traffic on the avenue: both lanes used, everyone on their own side; a faster car goes round a slow one without crossing the middle
    G.state = 'play'; G.clockLock = 13 * 60; for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k); const keep = spawnTraffic; spawnTraffic = () => {}; const kp = typeof updateGangs === 'function' ? updateGangs : null;
    const e = mine.find(q => Math.abs(q.y0 - LY_MID) < 1 && Math.abs(q.y1 - LY_MID) < 1), A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, w = road4(e.a, e.b);
    P.x = A.x + ux * 700; P.y = A.y + 95; P.inv = 1e9;
    const lat = v => (v.x - A.x) * -uy + (v.y - A.y) * ux, al = v => (v.x - A.x) * ux + (v.y - A.y) * uy;
    const put = (type, s, l4) => { const o = laneOff(e.a, e.b, type === 'moto' ? 32 : LANE, l4), v = makeVehicle(type, A.x + ux * s - uy * o, A.y + uy * s + ux * o, Math.atan2(uy, ux), { driver: 'ai', role: 'traffic' }); aiInitRoute(v, e.a, e.b, 'traffic'); v.ai.l4 = l4; rebuildPts(v); v.keep = true; return v; };
    const a = put('sedan', 200, 0), b = put('sedan', 200, 1), m = put('moto', 320, 0), slow = put('hatch', 560, 0), fast = put('sedan', 420, 0);
    slow.ai.cruise = 70; fast.ai.cruise = 260; a.ai.cruise = b.ai.cruise = 120; m.ai.cruise = 120;
    let sa = 0, sb = 0, n = 0, minF = 1e9, passed = 0;
    for (let i = 0; i < 60 * 6; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); if (al(a) < L - 130 && i > 60) { sa += lat(a); sb += lat(b); n++; } if (al(fast) < L - 110) minF = Math.min(minF, lat(fast)); if (al(fast) > al(slow) + 20 || al(fast) > L - 110) passed = passed || i; }
    res.lanes = { w, a: Math.round(sa / n), b: Math.round(sb / n), minF: Math.round(minF), passed };
    spawnTraffic = keep;
    // ordinary traffic in the town streets for a while: nobody ends up jammed against the houses
    const e2 = mine.filter(q => q.town && q.w >= GT && dist(q.x0, q.y0, q.x1, q.y1) > 250), cars = [];
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    spawnTraffic = () => {};
    const e0 = e2[2]; P.x = (nodes[e0.a].x + nodes[e0.b].x) / 2; P.y = (nodes[e0.a].y + nodes[e0.b].y) / 2; for (let k = 0; k < 400 && (solidAt(P.x, P.y) || roadDist(P.x, P.y) < 6); k++) { P.x += Math.cos(k) * 9; P.y += Math.sin(k) * 9; }
    for (const q of e2.slice().sort((x, y) => dist(x.x0, x.y0, P.x, P.y) - dist(y.x0, y.y0, P.x, P.y)).slice(0, 6)) for (const rev of [0, 1]) { const i = rev ? q.b : q.a, j = rev ? q.a : q.b, N0 = nodes[i], N1 = nodes[j], l = dist(N0.x, N0.y, N1.x, N1.y), dx = (N1.x - N0.x) / l, dy = (N1.y - N0.y) / l, l4 = rev, o = laneOff(i, j, LANE, l4);
      const v = makeVehicle(rev ? 'hatch' : 'sedan', N0.x + dx * l * 0.4 - dy * o, N0.y + dy * l * 0.4 + dx * o, Math.atan2(dy, dx), { driver: 'ai', role: 'traffic' }); aiInitRoute(v, i, j, 'traffic'); v.ai.l4 = l4; rebuildPts(v); v.keep = true; v.odo0 = 0; cars.push(v); }
    let off = 0, tot = 0; const run = cars.map(() => 0);
    for (let i = 0; i < 60 * 14; i++) { const p = cars.map(v => [v.x, v.y]); update(1 / 60, 1 / 60); cars.forEach((v, k) => { run[k] += Math.min(20, dist(v.x, v.y, p[k][0], p[k][1])); }); if (i % 10 === 0) for (const v of cars) if (vehicles.includes(v)) { tot++; if (roadDist(v.x, v.y) > -6) off++; } }
    res.town = { run: run.map(Math.round), off, tot, hp: cars.map(v => Math.round(v.hp)) };
    spawnTraffic = keep;
    try { render(); res.err = ''; } catch (er) { res.err = String(er); }
    return res;
  });
  c.check('đường cho xe chạy đều 4 làn', !r.narrow.length, r.narrow);
  c.check('không có nhà, cây, núi, cột trên mặt đường', !r.blocked.length && r.high === 0 && r.n > 20000, { n: r.n, high: r.high, blocked: r.blocked.slice(0, 5) });
  c.check('không có đường cụt, không có đoạn quá ngắn', !r.dead.length && !r.short, [r.dead, r.short]);
  c.check('đèn đường không đứng giữa đường', r.lamps === 0, r.lamps);
  c.check('xe chạy đúng 2 làn mỗi chiều', Math.abs(r.lanes.a - r.lanes.w * 0.72) < 5 && Math.abs(r.lanes.b - r.lanes.w * 0.25) < 5, r.lanes);
  c.check('xe nhanh vượt bằng làn trong, không lấn sang chiều ngược lại', r.lanes.passed > 0 && r.lanes.minF > 4 && r.lanes.minF < r.lanes.w * 0.4, r.lanes);
  const mv = r.town.run.filter(d => d > 350).length;   // (one may be asleep far off)
  c.check('xe trong thị trấn chạy thông, không lao ra khỏi đường', mv >= r.town.run.length - 2 && r.town.off < r.town.tot * 0.03, r.town);
  c.check('không lỗi', !r.err && !g.errors.length, [r.err, g.errors]);
  await g.browser.close(); c.done();
})();
