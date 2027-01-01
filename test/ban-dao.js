// Đất nối với Cõi Tu Tiên, ranh giới thi pháp, đường bộ và đường biển.
const { openGame, checker } = require('./lib.js');

(async () => {
  const t = checker('ban-dao');
  const { page, errors, browser } = await openGame({ simulationOnly: true });
  try {
    const r = await page.evaluate(() => {
      const T = TIEN, Y = T.y, end = T.loop.x - T.loop.r;
      const out = { lanes: 0, blocked: [], verge: 0, water: [], channel: 0 };
      for (let x = BELT.x1 + 60; x <= end - 60; x += 10) for (const sign of [-1, 1]) {
        for (let lane = 0; lane < 5; lane++) {
          const y = Y + sign * tienLane(lane);
          if (surfaceAt(x, y) !== SURF.road || solidAt(x, y) || circAt(x, y, 6)) out.lanes++;
        }
        // Dọc hai bên đại lộ và ngay vị trí lan can cầu cũ.
        for (const r of [T.hw + 17, T.hw + 38]) {
          const y = Y + sign * r;
          out.verge++;
          // Gần mép vỉa hè có trụ cổng chào. Lối dọc phía ngoài phải đủ chỗ tránh trụ.
          const obstacle = circAt(x, y, 5);
          const gate = r === T.hw + 17 && obstacle?.kind === 'pole' && Math.abs(obstacle.y - Y) === T.hw + 7;
          if ((solidAt(x, y) || (obstacle && !gate) || seaD(x, y) > -60 || Math.abs(wildAt(x, y)) > 1) && out.blocked.length < 5)
            out.blocked.push([x, y, !!solidAt(x, y), obstacle?.kind, seaD(x, y), wildAt(x, y)]);
        }
      }
      out.trees = [-1, 1].map(s => T.groves.filter(o => (o.y - Y) * s > 0 && seaD(o.x, o.y) < -65).length);
      // Đường bờ bên trái, tại đường ghép hai lưới và bên phải trên bản đồ thu nhỏ.
      const m = mapCv.getContext('2d');
      const blue = (x, y) => {
        const [, g, b] = m.getImageData(Math.floor((x - MX0) * MAPS), Math.floor((y - MX0) * MAPS), 1, 1).data;
        return b > g;
      };
      for (const x of [12600, 12980, 13000, 13020, 13200, 13800, 14300]) for (const s of [-1, 1]) {
        const v = Y + s * 220, sea = Y + s * 1800;
        if (blue(x, v) || !blue(x, sea) || !solidAt(x, sea) || boatHit(x, v, 8).pen <= 0)
          out.water.push([x, s]);
      }
      // Ca nô đi vòng mũi đất qua phía đông, vượt giới hạn cũ của đảo chính.
      for (let y = T.y0 - 100; y <= T.y1 + 100; y += 25) if (boatHit(WORLD.x1 - 160, y, 11).pen > 0) out.channel++;
      const at = x => {
        P.x = x; P.y = Y + 64; P.vx = P.vy = 0;
        tnTick(1 / 60);
        return [inTien(P.x, P.y, 30), TNP.on, !!P.look.tien];
      };
      out.realm = [at(T.x0 - 300), at(T.gate.x + 60), at(T.x0 - 300)];
      return out;
    });
    t.check('Năm làn mỗi chiều đều đi được', r.lanes === 0, r.lanes);
    t.check('Lề hai bên nối liền, không vướng lan can cũ', !r.blocked.length, [r.verge, r.blocked]);
    t.check('Hai bên đều có cây trên đất khô', r.trees.every(n => n > 0), r.trees);
    t.check('Đất, biển, va chạm và bản đồ khớp quanh đường ghép', !r.water.length, r.water);
    t.check('Ca nô đi vòng mũi bán đảo', !r.channel, r.channel);
    t.check('Luật riêng khi thi pháp và trang phục chỉ bật trong Cõi Tu Tiên', r.realm.every((a, i) => a.every(v => v === (i === 1))), r.realm);
    t.done(errors);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
