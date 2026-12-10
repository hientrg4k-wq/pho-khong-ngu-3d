// Aiming test: looking around never moves the line of fire; the gun fires the way the character faces.
// Run: npm run build && node test/aim.js
const { openGame, checker, near } = require('./lib');

(async () => {
  const c = checker('aim');
  const { browser, page, errors } = await openGame({ width: 640, height: 400 });
  const N = -Math.PI / 2; // facing north

  // 1. looking around (not aiming) leaves the aim and the facing alone
  let r = await page.evaluate((N) => {
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0; LOCK_OK = false; HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999;
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N; CAM.yaw = N; P.weapon = 'pistol'; P.ammo.pistol = 30; P.fireCD = 0;
    for (let i = 0; i < 5; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    camLook(1.2, 0);
    for (let i = 0; i < 30; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    return { camYaw: CAM.yaw, facing: P.a, aim: P.aim, aiming: P.aiming };
  }, N);
  c.check('nhìn quanh: camera xoay', near(r.camYaw, N + 1.2, 0.05), r);
  c.check('nhìn quanh: hướng nhân vật và hướng bắn giữ nguyên', near(r.facing, N, 0.01) && near(r.aim, N, 0.01) && !r.aiming);

  // 2. a shot goes where the character faces, then the camera swings in behind it
  r = await page.evaluate(() => {
    const low = P.gunUp;
    tracers.length = 0; IN.fire = true; update(1 / 60, 1 / 60); IN.fire = false;
    const first = tracers.length;
    let n = 1; while (!tracers.length && n < 30) { update(1 / 60, 1 / 60); n++; }
    const t = tracers.find(q => dist(q.x0, q.y0, P.x, P.y) < 30), dir = t ? Math.atan2(t.y1 - t.y0, t.x1 - t.x0) : null;
    for (let i = 0; i < 20; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    return { shotDir: dir, ammo: P.ammo.pistol, camYaw: CAM.yaw, low, first, frames: n, up: P.gunUp };
  });
  c.check('cầm súng: lúc đi thường súng hạ xuống, bấm bắn thì giơ lên rồi mới nổ', r.low === 0 && r.first === 0 && r.frames >= 5 && r.frames <= 14, r);
  c.check('bắn: đạn bay theo hướng nhân vật', r.shotDir !== null && near(r.shotDir, N, 0.06), r);
  c.check('bắn: camera vòng ra sau lưng', near(r.camYaw, N, 0.12) && r.ammo === 29);

  // 3. aiming: the view turns the character; letting go keeps the new facing
  r = await page.evaluate(() => {
    for (let i = 0; i < 60; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    P.downT = 0; IN.mouse.aim = true; update(1 / 60, 1 / 60); updateCamera(1 / 60);
    const y0 = P.aimYaw;
    for (let i = 0; i < 10; i++) { camLook(0.05, 0); update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    const out = { turned: P.aimYaw - y0, camMinusAim: wrapAng(CAM.yaw - P.aimYaw), aim: P.aim };
    IN.mouse.aim = false; update(1 / 60, 1 / 60);
    out.facingAfter = P.a;
    return out;
  });
  c.check('ngắm (chuột phải): rê chuột xoay nhân vật, camera bám sau lưng', near(r.turned, 0.5, 0.01) && near(r.camMinusAim, 0, 0.02), r);
  c.check('ngắm: thả ra vẫn giữ hướng mới', near(r.facingAfter, r.aim, 0.01));

  // 4. walking toward the camera or sideways never spins the camera
  r = await page.evaluate((N) => {
    const out = {};
    for (const key of ['s', 'd', 'a']) {
      P.x = START.x; P.y = START.y; P.vx = P.vy = 0; CAM.yaw = N; CAM.userT = 9; IN.mouse.drag = false;
      IN.keys.clear(); IN.keys.add(key);
      for (let i = 0; i < 180; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
      IN.keys.clear(); out[key] = wrapAng(CAM.yaw - N);
    }
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; CAM.yaw = N; CAM.userT = 9; IN.keys.add('w'); IN.keys.add('d');
    for (let i = 0; i < 60; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    IN.keys.clear(); out.diag = wrapAng(CAM.yaw - N);
    return out;
  }, N);
  c.check('đi lùi / đi ngang: camera không quay vòng', Math.abs(r.s) < 0.02 && Math.abs(r.d) < 0.02 && Math.abs(r.a) < 0.02, r);
  c.check('đi chéo lên: camera từ từ bám theo', r.diag > 0.2);

  // 5. a cop in front of the character is shot even though the camera looks the other way
  r = await page.evaluate((N) => {
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N; CAM.yaw = 0; P.fireCD = 0; P.ammo.pistol = 30; P.aiming = false; P.downT = 0;
    setStars(2);
    const car = makeVehicle('police', P.x + 300, P.y + 300, 0, { driver: 'ai', role: 'police' }); const n = nearestNode(car.x, car.y); makePoliceAI(car, n, nodes[n].nb[0], true);
    spawnOfficer(car); const o = cops[cops.length - 1]; o.x = P.x + 6; o.y = P.y - 130; o.fireCD = 99;
    const hp0 = o.hp; IN.fire = true;
    for (let i = 0; i < 40; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); o.fireCD = 99; }
    IN.fire = false;
    const res = { hp0, hp1: o.hp, state: o.state };
    setStars(0); clearCops();
    return res;
  }, N);
  c.check('cảnh sát trước mặt nhân vật bị bắn trúng dù camera nhìn hướng khác', r.hp1 < r.hp0, r);

  // 6. mouse without pointer lock: dragging looks around without shooting; a click shoots once; holding keeps shooting
  await page.evaluate((N) => { P.x = START.x; P.y = START.y; P.a = N; CAM.yaw = N; P.ammo.pistol = 30; P.fireCD = 0; P.fireQ = 0; P.aiming = false; P.downT = 0; IN.mouse.aim = false; LOCK_OK = false; }, N);
  await page.mouse.move(320, 200); await page.mouse.down(); await page.mouse.move(360, 200, { steps: 2 }); await page.mouse.move(420, 200, { steps: 3 }); await page.mouse.up();
  await page.evaluate(() => { for (let i = 0; i < 3; i++) update(1 / 60, 1 / 60); });
  r = await page.evaluate((N) => ({ turned: wrapAng(CAM.yaw - N), ammo: P.ammo.pistol, facing: P.a }), N);
  c.check('kéo chuột: chỉ xoay camera, không bắn', near(r.turned, 0.6, 0.05) && r.ammo === 30 && near(r.facing, N, 0.01), r);
  r = await page.evaluate(() => {
    P.fireCD = 0;
    const o = { clientX: 320, clientY: 200, bubbles: true };
    cv.dispatchEvent(new MouseEvent('mousedown', Object.assign({ button: 0 }, o)));
    window.dispatchEvent(new MouseEvent('mouseup', Object.assign({ button: 0 }, o)));
    for (let i = 0; i < 20; i++) update(1 / 60, 1 / 60);
    return { ammo: P.ammo.pistol };
  });
  c.check('bấm chuột một lần: bắn một viên', r.ammo === 29, r);
  await page.evaluate(() => { P.weapon = 'smg'; P.ammo.smg = 50; P.fireCD = 0; });
  await page.mouse.down(); await page.waitForTimeout(300);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) update(1 / 60, 1 / 60); });
  await page.mouse.up();
  r = await page.evaluate(() => ({ smg: P.ammo.smg, down: IN.mouse.down }));
  c.check('giữ chuột: bắn liên tục, thả ra thì dừng', r.smg < 50 && !r.down, r);

  // 7. touch: auto-aim swings the character and the camera round to a zombie behind
  r = await page.evaluate((N) => {
    IN.touch = true; P.weapon = 'pistol'; P.ammo.pistol = 30; P.fireCD = 0; P.aiming = false;
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N; CAM.yaw = N;
    const z = spawnZombie(P.x + 10, P.y + 150, 'walker'); z.spd = 0; z.hp = 9999;
    IN.fire = true;
    for (let i = 0; i < 70; i++) {
      if (!zombies.includes(z)) zombies.push(z); // outside Zombie Night the game clears zombies each frame
      update(1 / 60, 1 / 60); updateCamera(1 / 60); z.x = P.x + 10; z.y = P.y + 150;
    }
    IN.fire = false;
    const want = Math.atan2(z.y - P.y, z.x - P.x);
    const res = { locked: P.lock === z, aimOff: wrapAng(P.aim - want), camOff: wrapAng(CAM.yaw - want) };
    zombies.length = 0; IN.touch = false;
    return res;
  }, N);
  c.check('điện thoại: tự ngắm zombie sau lưng, camera xoay theo', r.locked && Math.abs(r.aimOff) < 0.05 && Math.abs(r.camOff) < 0.1, r);

  await browser.close();
  c.done(errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
