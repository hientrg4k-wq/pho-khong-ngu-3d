// Bullets and walls (người dùng báo: đạn bắn xuyên tường). Shots from both sides across every kind of thin wall
// (shops, homes, the car showroom's glass, block walls), with someone standing right behind it.
// Run: npm run build && node test/dan-tuong.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('dan-tuong');
  const g = await openGame({ width: 640, height: 360 });
  const r = await g.page.evaluate(() => {
    const res = { n: 0, qua: 0, vd: [], kinh: 0, kinhQua: 0, los: 0, losQua: 0 };
    BIKERS.on = false; HQ.guard = false; GANG.spawnT = 9999; clearGangs(); peds.length = 0; zombies.length = 0; for (let k = vehicles.length; k--;) if (vehicles[k] !== P.car) removeVehicle(k);
    const rnd = mulberry32(4242), W = Object.assign({}, WEAP.rifle, { spread: 0, kick: 0 });
    const victim = spawnPedFree(P.x + 40, P.y); const ped = victim; ped.keep = true;
    const fire = (x, y, tx, ty, owner) => { peds.length = 0; peds.push(ped); ped.state = 'walk'; ped.x = tx; ped.y = ty; shoot(x, y, Math.atan2(ty - y, tx - x), W, owner, 0); return ped.state === 'down'; };
    const free = (x, y) => !solidAt(x, y) && !circAt(x, y, 7);
    const walls = solids.filter(o => !o.hill && !o.ob && (o.sight || o.shot) && Math.min(o.x1 - o.x0, o.y1 - o.y0) <= 12 && Math.max(o.x1 - o.x0, o.y1 - o.y0) >= 8);
    res.tuong = walls.length;
    for (let k = walls.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [walls[k], walls[j]] = [walls[j], walls[k]]; }
    for (const o of walls.filter(o => o.shot).concat(walls.slice(0, 900))) for (let k = 0; k < 4; k++) {
      const v = o.x1 - o.x0 < o.y1 - o.y0, s = k % 2 ? 1 : -1, th = v ? o.x1 - o.x0 : o.y1 - o.y0, m = v ? (o.x0 + o.x1) / 2 : (o.y0 + o.y1) / 2, a0 = v ? o.y0 : o.x0, a1 = v ? o.y1 : o.x1;
      const u = a0 + (a1 - a0) * (0.2 + 0.6 * rnd()), dn = th / 2 + 8 + rnd() * 40, df = th / 2 + 9 + rnd() * 25, sl = (rnd() - 0.5) * 0.5;
      const A = v ? [m + s * dn, u - sl * dn] : [u - sl * dn, m + s * dn], B = v ? [m - s * df, u + sl * df] : [u + sl * df, m - s * df];
      if (!free(...A) || !free(...B)) continue;
      const hit = fire(A[0], A[1], B[0], B[1], k < 2 ? 'player' : 'gang');
      if (o.shot) { res.kinh++; if (hit) res.kinhQua++; continue; }
      res.n++; if (hit) { res.qua++; if (res.vd.length < 5) res.vd.push([Math.round(m), Math.round(u), +th.toFixed(1)]); }
      res.los++; if (hasLOS(A[0], A[1], B[0], B[1])) res.losQua++;
    }
    // nothing in between: the shot still lands
    res.trong = 0; res.trongN = 0;
    for (let k = 0; k < 4000 && res.trongN < 200; k++) { const n = nodes[Math.floor(rnd() * nodes.length)], a = rnd() * TAU, x = n.x, y = n.y, tx = x + Math.cos(a) * 60, ty = y + Math.sin(a) * 60; let ok = free(x, y); for (let t = 0; t <= 60 && ok; t += 1) ok = !solidAt(x + Math.cos(a) * t, y + Math.sin(a) * t); if (!ok) continue; res.trongN++; if (fire(x, y, tx, ty, 'player')) res.trong++; }
    // speed: the ray along the streets
    const t0 = performance.now(); let q = 0; for (let k = 0; k < 20000; k++) { const n = nodes[k % nodes.length], a = k * 0.37; q += wallDist(n.x, n.y, Math.cos(a), Math.sin(a), 600); } res.us = +((performance.now() - t0) / 20).toFixed(1);
    render(); res.gl = gl.getError();
    return res;
  });
  c.check('đạn không xuyên tường nhà, tường cửa hàng', r.n > 300 && r.qua === 0, { bắn: r.n, xuyên: r.qua, tường: r.tuong, ví_dụ: r.vd });
  c.check('đạn không xuyên vách kính salon xe', r.kinh > 0 && r.kinhQua === 0, { bắn: r.kinh, xuyên: r.kinhQua });
  c.check('địch không nhìn thấy người qua tường mỏng', r.losQua === 0, { thử: r.los, thấy: r.losQua });
  c.check('đường trống: đạn vẫn trúng người', r.trongN > 100 && r.trong >= r.trongN * 0.98, { bắn: r.trongN, trúng: r.trong });
  c.check('tính một tia đạn dưới 0,02 mili giây', r.us < 20, { micro_giây: r.us });
  c.check('vẽ không lỗi WebGL', !r.gl, r.gl);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
