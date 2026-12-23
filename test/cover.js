// The player taking cover: hug a wall or a parked car (Ctrl / NÚP), slide along it, pop out to shoot,
// bullets from beyond it mostly stopped, the own shots fly over the car
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('cover');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const mv = (n, mx, my, fire) => { for (let i = 0; i < n; i++) coverMove(1 / 60, mx, my, false, false, !!fire); };
    const res = {};
    setStars(0); clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; BIKERS.on = false; G.clockLock = 12 * 60;
    P.weapon = 'pistol'; P.ammo.pistol = 50;
    // a spot on the pavement next to a building wall
    let spot = null;
    for (let k = 20; k < 170 && !spot; k++) {
      const n = nodes[k]; if (!n || n.land || n.east) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let d = 30; d < 160; d += 2) {
          const x = n.x + dx * d + dy * 60, y = n.y + dy * d + dx * 60;
          if (solidAt(x, y)) { const sx = x - dx * 12, sy = y - dy * 12; if (!solidAt(sx, sy) && !anyVehicleNear(sx, sy, 60)) spot = { x: sx, y: sy, dx, dy }; break; }
        }
        if (spot) break;
      }
    }
    res.spot = !!spot;
    P.x = spot.x; P.y = spot.y; P.vx = P.vy = 0; step(3);
    P.crouch = false; toggleCrouch();
    const cv = P.cover;
    res.wall = !!cv && !cv.v && P.crouch;
    res.normal = cv ? +(cv.nx * -spot.dx + cv.ny * -spot.dy).toFixed(2) : 0;
    mv(30, 0, 0);
    res.gap = cv ? +coverGap(cv, P.x, P.y).toFixed(1) : -1;
    // slide along the face
    const x0 = P.x, y0 = P.y, tx = -cv.ny, ty = cv.nx;
    mv(75, tx, ty);
    res.slid = +(((P.x - x0) * tx + (P.y - y0) * ty)).toFixed(1);
    res.gap2 = +coverGap(cv, P.x, P.y).toFixed(1);
    // shot at from beyond the wall: most of it stopped; from the open street: all of it
    CHEAT.god = false; P.hp = PLAYER_HP; P.armor = 0;
    const fromWall = Math.atan2(-cv.ny, -cv.nx), fromOpen = Math.atan2(cv.ny, cv.nx);
    hurtPlayer(20, fromWall); res.dmgWall = +(PLAYER_HP - P.hp).toFixed(1);
    P.hp = PLAYER_HP; hurtPlayer(20, fromOpen); res.dmgOpen = +(PLAYER_HP - P.hp).toFixed(1);
    P.hp = PLAYER_HP;
    // aiming pops out (a tall wall: lean out of its corner when there is one), letting go ducks back
    P.aiming = true; mv(30, 0, 0, true);
    res.pop = cv.pop; res.lean = cv.edge ? +dist(P.x, P.y, cv.hx, cv.hy).toFixed(1) : null; res.edge = cv.edge;
    P.aiming = false; mv(40, 0, 0);
    res.duck = !cv.pop && P.crouch && dist(P.x, P.y, cv.hx, cv.hy) < 4;
    // slide to the end of the wall (it stops there), then lean out of the corner to shoot
    mv(1700, tx, ty); cv.edgeT = 0; mv(2, 0, 0);
    res.endGap = +coverGap(cv, P.x, P.y).toFixed(1); res.edge2 = cv.edge;
    P.aiming = true; mv(30, 0, 0, true); res.lean2 = +dist(P.x, P.y, cv.hx, cv.hy).toFixed(1);
    P.aiming = false; mv(40, 0, 0); res.back2 = +dist(P.x, P.y, cv.hx, cv.hy).toFixed(1);
    // walking away leaves it
    mv(1, cv.nx, cv.ny); res.left = !P.cover && !P.crouch;
    // a parked car: low cover, stand up over it to shoot, the own bullets fly over it
    const n = nodes[60];
    for (let k = vehicles.length - 1; k >= 0; k--) if (dist(vehicles[k].x, vehicles[k].y, n.x, n.y) < 200) removeVehicle(k);
    const car = makeVehicle('sedan', n.x, n.y, 0, { sleep: true, role: 'parked' });
    P.x = car.x; P.y = car.y + car.d.W / 2 + 10; P.vx = P.vy = 0; step(2);
    P.crouch = false; toggleCrouch();
    const cc = P.cover;
    res.car = !!cc && cc.v === car && !cc.tall;
    res.carN = cc ? +cc.ny.toFixed(2) : 0; res.carWhy = cc ? (cc.v ? cc.v.type : 'wall') : 'none';
    P.aiming = true; mv(10, 0, 0, true);
    res.carPop = cc && cc.pop && !P.crouch;
    const h = rayHit(P.x, P.y, 0, -1, 200, 'player');
    res.overCar = !h || h.ent !== car;
    P.aiming = false; mv(10, 0, 0); res.carDuck = P.crouch;
    toggleCrouch(); res.ctrlOff = !P.cover && !P.crouch;
    // nothing to hide behind: Ctrl only crouches
    P.x = n.x; P.y = n.y; step(2); car.x = n.x + 2000; P.crouch = false; toggleCrouch();
    res.plain = !P.cover && P.crouch; toggleCrouch();
    // drawing a frame with the player in cover does not throw
    P.x = spot.x; P.y = spot.y; step(2); toggleCrouch();
    try { render(); res.render = true; } catch (e) { res.render = String(e); }
    return res;
  });
  c.check('đứng sát tường bấm Ctrl thì núp (ngồi, áp lưng vào tường)', r.spot && r.wall && r.normal > 0.7, { spot: r.spot, wall: r.wall, normal: r.normal });
  c.check('giữ sát tường khi núp', r.gap > 5 && r.gap < 12, r.gap);
  c.check('A/D trượt dọc chỗ núp mà vẫn sát tường', r.slid > 10 && r.gap2 > 5 && r.gap2 < 12, { slid: r.slid, gap: r.gap2 });
  c.check('đạn từ phía bên kia chỗ núp bị chặn gần hết, từ ngoài đường thì không', r.dmgWall < 5 && r.dmgOpen > 15, { wall: r.dmgWall, open: r.dmgOpen });
  c.check('ngắm thì ló ra (có góc tường thì bước ra khỏi góc), thả ra thì núp lại', r.pop && (r.lean === null || r.lean > 6) && r.duck, { pop: r.pop, lean: r.lean, edge: r.edge, duck: r.duck });
  c.check('trượt tới cuối tường thì dừng, ngắm thì bước ra khỏi góc tường, thả ra thì lùi vào', r.endGap > 0 && r.edge2 !== 0 && r.lean2 > 8 && r.back2 < 4, { gap: r.endGap, edge: r.edge2, lean: r.lean2, back: r.back2 });
  c.check('đi ra xa thì thôi núp', r.left);
  c.check('núp sau xe đỗ: ngồi sau xe, ló ra thì đứng dậy bắn qua nóc xe', r.car && Math.abs(r.carN) > 0.9 && r.carPop && r.overCar && r.carDuck, { car: r.car, n: r.carN, pop: r.carPop, over: r.overCar, duck: r.carDuck });
  c.check('Ctrl lần nữa thì thôi núp', r.ctrlOff);
  c.check('không có chỗ núp thì Ctrl chỉ ngồi xuống', r.plain);
  c.check('vẽ được khi đang núp', r.render === true, r.render);
  c.done(g.errors);
  await g.browser.close();
})();
