// Mainland test: the sea bridges lead out of the city, the strait and the mountains are walls,
// the pass road is open, the camera knows how tall the hills are, and it all draws without errors.
// Run: npm run build && node test/land.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('land');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    // drive west over the northern sea bridge
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    const v = makeVehicle('sport', 120, CAUSE[0], Math.PI, { sleep: true, role: 'parked' }); enterCar(v);
    // other traffic is cleared every frame so a random head-on crash cannot fail the test
    IN.keys.clear(); IN.keys.add('w'); for (let i = 0; i < 60 * 9; i++) { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== v) removeVehicle(k); step(1); } IN.keys.clear();
    res.bridgeX = v.x; res.bridgeHp = v.hp / v.maxHp;
    HILL.open = false;   // (the player may be up on a hill here: then its walls do not count, 1j-hill.js)
    // walls: the strait beside the bridges, the mountain range, the river, the edge of the world
    // merged map (1f-merge.js): the old strait is land; only the city river is water, crossed by the frame road
    res.strait = MERGED ? !solidAt(-400, CAUSE[0] + 300) && !solidAt(-400, 2600) && !!solidAt(-550, MRIV.y0 + 100) && !solidAt(-400, MRIV.y0 + 100) : !!solidAt(-400, CAUSE[0] + 300) && !!solidAt(-400, 2600) && !solidAt(-400, CAUSE[0]) && !solidAt(-400, CAUSE[1]);
    res.range = !!solidAt(-5000, 1000) && !!solidAt(-2000, -1300) && !!solidAt(-2000, 7100);
    // Gia Lâm: the Đuống is water you cannot walk into, the roads cross it on bridges, dykes along it
    const R = GL_RIVER_LABEL; res.river = terrainAt(R.x, R.y) < -7 && !!solidAt(R.x, R.y) && LBRIDGES.length >= 2;
    res.dyke = LG.h.some(h => h > 8) && PEAKS.length === 0;
    res.edge = !!solidAt(LAND.x0 - 50, 3000) && !!solidAt(-3000, LAND.y0 - 50);
    // the pass and the highways are open all the way
    let blocked = 0;
    for (let x = LX_NS; x > -5880; x -= 20) if (solidAt(x, LY_PASS) || circAt(x, LY_PASS, 4)) blocked++;
    for (let y = LY_N; y < LY_S; y += 20) if (solidAt(LX_NS, y) || circAt(LX_NS, y, 4)) blocked++;
    for (const cy of CAUSE) for (let x = -60; x > LX_NS; x -= 20) if (solidAt(x, cy) || circAt(x, cy, 4)) blocked++;
    res.blocked = blocked;
    // camera height over the hills, none over the plain
    res.hill = heightAt(-5000, 1000) > 100 && heightAt(-2000, 3600) < 5;
    // houses and trees stay off the roads
    res.housesOnRoad = LHOUSES.filter(b => roadDist((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) < 10).length;
    // drive into the mountains from the pass: the car goes up the slope and stays on the ground (test/hill.js), an NPC's
    // car stops at the foot
    if (P.car) exitCar(true);
    const w = makeVehicle('sport', LX_NS - 300, LY_PASS, -Math.PI / 2, { sleep: true, role: 'parked' }); enterCar(w);
    IN.keys.add('w'); step(60 * 6); IN.keys.clear();
    res.wallY = w.y; res.wallOk = Number.isFinite(w.x) && Number.isFinite(w.ez) && w.ez >= groundZ(w.x, w.y) - 0.5;
    { const n = makeVehicle('sedan', LX_NS - 300, LY_PASS, -Math.PI / 2, { sleep: false, role: 'traffic' }); for (let k = 0; k < 360; k++) { n.vy = -220; n.x = LX_NS - 300; n.y += n.vy / 60; collideStatic(n); } res.npcWall = n.y > LY_PASS - 420; removeVehicle(vehicles.indexOf(n)); }
    // draw a few views on the mainland
    for (const [x, y, hr] of [[-1500, CAUSE[0], 12], [LX_NS - 400, LY_PASS, 9], [TOWNS[0].cx, TOWNS[0].cy, 22]]) {
      G.clockLock = hr * 60; P.car.x = x; P.car.y = y; P.x = x; P.y = y; step(30); render();
    }
    res.glErr = gl.getError();
    return res;
  });
  c.check('cầu vượt biển: lái từ thành phố sang đất liền', r.bridgeX < -1500, { x: Math.round(r.bridgeX), hp: r.bridgeHp });
  c.check('eo biển cũ là đất liền, sông có cầu (hoặc chỉ qua cầu khi chưa gộp)', r.strait);
  c.check('núi và đồi chắn xe', r.range);
  c.check('Gia Lâm: Sông Đuống là nước (không lội được), đường qua sông bằng cầu, có đê', r.river && r.dyke, { bridges: r.river });
  c.check('rìa thế giới có tường', r.edge);
  c.check('đường đèo, cao tốc, cầu thông suốt', r.blocked === 0, { blocked: r.blocked });
  c.check('camera biết độ cao đồi núi', r.hill);
  c.check('nhà không nằm trên đường', r.housesOnRoad === 0, { n: r.housesOnRoad });
  c.check('xe NPC gặp chân núi thì dừng lại', r.npcWall);
  c.check('xe người chơi lao lên núi vẫn bám mặt đất', r.wallOk, { y: Math.round(r.wallY) });
  c.check('WebGL không lỗi', r.glErr === 0);
  await g.browser.close();
  c.done(g.errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
