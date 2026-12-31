// Aiming test: the gun fires at the point under the mouse (the centre crosshair with a locked
// pointer or on touch) in manual mode. Also exercise the two assisted modes without moving the view.
// Run: npm run build && node test/aim.js
const { openGame, checker, near } = require('./lib');

(async () => {
  const c = checker('aim');
  const { browser, page, errors } = await openGame({ width: 640, height: 400, simulationOnly:true });
  const N = -Math.PI / 2; // facing north

  const initial=await page.evaluate(()=>{
    const mode=GUN_AIM.mode;
    setGunAim('off');
    return mode;
  });
  c.check('máy tính mặc định hỗ trợ', initial==='assist', initial);

  // 1. looking around (not aiming) leaves the aim and the facing alone
  let r = await page.evaluate((N) => {
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    peds.length = 0; LOCK_OK = false; IN.mouse.seen = false; HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999;
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N; CAM.yaw = N; P.weapon = 'pistol'; P.ammo.pistol = 30; P.fireCD = 0;
    for (let i = 0; i < 5; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    camLook(1.2, 0);
    for (let i = 0; i < 30; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    return { camYaw: CAM.yaw, facing: P.a, aim: P.aim, aiming: P.aiming };
  }, N);
  c.check('nhìn quanh: camera xoay', near(r.camYaw, N + 1.2, 0.05), r);
  c.check('nhìn quanh: nhân vật giữ hướng, tâm ngắm đi theo camera', near(r.facing, N, 0.01) && near(r.aim, N + 1.2, 0.2) && !r.aiming, r);

  // 2. a shot goes to the crosshair: the character turns to it, the camera stays put
  r = await page.evaluate((N) => {
    camLook(-1.2, 0); for (let i = 0; i < 5; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    P.a = N + 2.2;   // facing well away from where the camera looks
    const low = P.gunUp;
    tracers.length = 0; IN.fire = true; update(1 / 60, 1 / 60); IN.fire = false;
    const first = tracers.length;
    let n = 1; while (!tracers.length && n < 30) { update(1 / 60, 1 / 60); n++; }
    const t = tracers.find(q => dist(q.x0, q.y0, P.x, P.y) < 30), dir = t ? Math.atan2(t.y1 - t.y0, t.x1 - t.x0) : null;
    const faced = P.aiming ? P.aim : P.a;
    for (let i = 0; i < 20; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    return { shotDir: dir, ammo: P.ammo.pistol, camYaw: CAM.yaw, low, first, frames: n, up: P.gunUp, faced };
  }, N);
  c.check('cầm súng: lúc đi thường súng hạ xuống, bấm bắn thì giơ lên rồi mới nổ', r.low === 0 && r.first === 0 && r.frames >= 5 && r.frames <= 14, r);
  c.check('bắn: đạn bay về tâm ngắm (hướng camera), không theo hướng mặt cũ', r.shotDir !== null && near(r.shotDir, N, 0.15), r);
  c.check('bắn: nhân vật quay về hướng bắn, camera đứng yên', near(r.faced, r.shotDir, 0.06) && near(r.camYaw, N, 0.02) && r.ammo === 29, r);

  // 3. aiming: the view turns the character; letting go keeps the new facing
  r = await page.evaluate(() => {
    for (let i = 0; i < 60; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    P.downT = 0; IN.mouse.aim = true; update(1 / 60, 1 / 60); updateCamera(1 / 60);
    const y0 = P.aimYaw;
    for (let i = 0; i < 10; i++) { camLook(0.05, 0); update(1 / 60, 1 / 60); updateCamera(1 / 60); }
    const out = { turned: wrapAng(P.aimYaw - y0), camMinusAim: wrapAng(CAM.yaw - P.aimYaw), aim: P.aim };
    IN.mouse.aim = false; update(1 / 60, 1 / 60);
    out.facingAfter = P.a;
    return out;
  });
  c.check('ngắm (chuột phải, khóa chuột): rê chuột xoay camera, tâm ngắm và nhân vật xoay theo', near(r.turned, 0.5, 0.06) && Math.abs(r.camMinusAim) < 0.15, r);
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

  // 5. a cop under the crosshair is shot even though the character faces the other way
  r = await page.evaluate((N) => {
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N + Math.PI; CAM.yaw = N; CAM.pitch = 0.12; CAM.userT = 9;
    for (let i = 0; i < 20; i++) updateCamera(1 / 60); P.fireCD = 0; P.ammo.pistol = 30; P.aiming = false; P.downT = 0;
    setStars(2);
    const car = makeVehicle('police', P.x + 300, P.y + 300, 0, { driver: 'ai', role: 'police' }); const n = nearestNode(car.x, car.y); makePoliceAI(car, n, nodes[n].nb[0], true);
    spawnOfficer(car); const o = cops[cops.length - 1]; o.x = P.x + 6; o.y = P.y - 130; o.fireCD = 99;
    const hp0 = o.hp; update(1 / 60, 1 / 60); const red = P.lock === o; IN.fire = true;
    for (let i = 0; i < 40; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); o.fireCD = 99; }
    IN.fire = false;
    const res = { hp0, hp1: o.hp, state: o.state, red };
    setStars(0); clearCops();
    return res;
  }, N);
  c.check('cảnh sát dưới tâm ngắm bị bắn trúng dù nhân vật quay lưng lại (tâm ngắm đỏ)', r.hp1 < r.hp0 && r.red, r);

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

  // 7. the mouse cursor (no locked pointer): a click hits the zombie under the cursor, off to one side
  r = await page.evaluate((N) => {
    P.weapon = 'pistol'; P.ammo.pistol = 30; P.fireCD = 0; P.fireQ = 0; P.aiming = false; IN.mouse.aim = false;
    sungReset();   // the kick of the burst before is not this check's business (6zzq-dasung.js)
    for (let i = vehicles.length; i--;) if (vehicles[i] !== P.car && Math.hypot(vehicles[i].x - START.x, vehicles[i].y - START.y) < 420) vehicles.splice(i, 1);   // passing traffic stops the bullet
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N; CAM.yaw = N; CAM.pitch = 0.2; CAM.userT = 9;
    for (let i = 0; i < 20; i++) updateCamera(1 / 60);
    const z = spawnZombie(P.x + 70, P.y - 150, 'walker'); z.spd = 0; z.hp = 9999;
    setupMatrices();
    const sp = project(z.x, 9, z.y);
    const o = { clientX: sp.x, clientY: sp.y, bubbles: true };
    window.dispatchEvent(new MouseEvent('mousemove', o));
    cv.dispatchEvent(new MouseEvent('mousedown', Object.assign({ button: 0 }, o)));
    window.dispatchEvent(new MouseEvent('mouseup', Object.assign({ button: 0 }, o)));
    let hit = false; const hp0 = z.hp, want = Math.atan2(z.y - P.y, z.x - P.x);
    for (let i = 0; i < 30; i++) { if (!zombies.includes(z)) zombies.push(z); update(1 / 60, 1 / 60); z.x = START.x + 70; z.y = START.y - 150; if (z.hp < hp0) hit = true; }
    const res = { hit, aimOff: wrapAng(P.aim - want), sx: sp.x, sy: sp.y, ammo: P.ammo.pistol, camOff: wrapAng(CAM.yaw - N) };
    zombies.length = 0;
    return res;
  }, N);
  c.check('chuột: bấm vào zombie lệch sang bên thì đạn bay tới đó', r.hit && Math.abs(r.aimOff) < 0.08 && Math.abs(r.camOff) < 0.01, r);

  // 8. touch in manual mode: the shot goes to the crosshair in the middle, not to a zombie behind
  r = await page.evaluate((N) => {
    IN.touch = true; P.weapon = 'pistol'; P.ammo.pistol = 30; P.fireCD = 0; P.aiming = false;
    P.x = START.x; P.y = START.y; P.vx = P.vy = 0; P.a = N; CAM.yaw = N;
    const z = spawnZombie(P.x + 10, P.y + 150, 'walker'); z.spd = 0; z.hp = 9999;
    IN.fire = true;
    for (let i = 0; i < 40; i++) {
      if (!zombies.includes(z)) zombies.push(z);
      update(1 / 60, 1 / 60); updateCamera(1 / 60); z.x = P.x + 10; z.y = P.y + 150;
    }
    IN.fire = false;
    const res = { locked: P.lock === z, aimOff: wrapAng(P.aim - N), camOff: wrapAng(CAM.yaw - N) };
    zombies.length = 0; IN.touch = false;
    return res;
  }, N);
  c.check('điện thoại khi tắt tự ngắm, bắn về tâm màn hình', !r.locked && Math.abs(r.aimOff) < 0.15 && Math.abs(r.camOff) < 0.05, r);

  // 9. Same empty firing lane in all three modes. The first walker sits
  // just outside the manual ray. Keep the camera fixed to isolate aim correction.
  r = await page.evaluate(N=>{
    for(let i=vehicles.length;i--;) removeVehicle(i);
    clearCops(); clearAllies(); peds.length=zombies.length=0;
    Object.assign(P,{x:START.x,y:START.y,a:N,ez:0,weapon:'pistol',gunUp:1,fireQ:0,
      fireCD:0,fireHeld:false,aiming:true,downT:0,cover:null});
    P.ammo.pistol=30; sungReset(); IN.mouse.seen=false;
    CAM.yaw=N; CAM.eye=[P.x,12,P.y+35]; CAM.tgt=[P.x,11,P.y-145]; CAM.fovY=1;
    setupMatrices();
    const z=spawnZombie(P.x+10,P.y-145,'walker');
    const aim=()=>computeAim({fire:true});
    const manual=aim(), out={manual:!GUN_AIM.target && Math.abs(wrapAng(manual-N))<0.001};
    const button=document.getElementById('pGunAim');
    button.click();
    out.assistButton=GUN_AIM.mode==='assist' && button.textContent.includes('HỖ TRỢ');
    const assisted=aim(), want=Math.atan2(z.y-P.y,z.x-P.x);
    out.assist=GUN_AIM.target===z && Math.abs(wrapAng(assisted-want))<Math.abs(wrapAng(manual-want));
    button.click(); IN.touch=true;
    out.autoButton=GUN_AIM.mode==='auto' && button.textContent.includes('TỰ ĐỘNG');
    z.x=P.x+22;
    const a=aim();
    z.x=P.x+29;
    const b=aim();
    out.tracks=GUN_AIM.target===z && b>a && CAM.yaw===N && localStorage.getItem('pkn-gun-aim')==='auto';
    makeVehicle('van',P.x+14,P.y-72,0);
    aim(); out.blocked=!GUN_AIM.target;
    removeVehicle(vehicles.length-1);
    aim(); out.reacquired=GUN_AIM.target===z;
    z.y=P.y+145;
    aim(); out.behind=!GUN_AIM.target;
    spawnPedFree(P.x+10,P.y-100);
    mates.push(makeAlly('mate',P.x-12,P.y-85,makeLook()));
    aim(); out.friendly=!GUN_AIM.target;
    peds.length=mates.length=0;
    z.y=P.y-145; z.x=P.x+16;
    aim();
    const next=spawnZombie(P.x-18,P.y-120,'walker');
    z.state='dead'; z.hp=0;
    aim(); out.switches=GUN_AIM.target===next;
    P.aiming=false; computeAim({fire:false});
    out.released=!GUN_AIM.target;
    const hp=next.hp;
    combatUpdate(1/60,{fire:true});
    out.shot=next.hp<hp && P.ammo.pistol===29;
    button.click();
    out.off=GUN_AIM.mode==='off' && button.textContent.includes('TẮT') && !GUN_AIM.target && localStorage.getItem('pkn-gun-aim')==='off';
    return out;
  },N);
  c.check('nút ngắm súng chuyển qua đủ ba mức',r.assistButton && r.autoButton && r.off,r);
  c.check('tắt và hỗ trợ có hướng ngắm khác nhau',r.manual && r.assist,r);
  c.check('cảm ứng bám mục tiêu đang di chuyển, đổi địch khi hạ gục và bắn trúng',r.tracks && r.switches && r.shot,r);
  c.check('xe cản đường đạn, không khóa người phía sau, dân thường hay đồng đội',r.blocked && r.reacquired && r.behind && r.friendly,r);
  c.check('thả ngắm hoặc tắt chế độ đều nhả khóa',r.released && r.off,r);

  // 10. State 'run' means opposite things: an officer closes in to cuff, a ganger flees.
  // Officers stop to shoot between 24 and 300 units; farther out, and up close, they are in 'run'.
  // An open crossing, looking east: in front of START there is a house 210 units away.
  r = await page.evaluate(()=>{
    const at=nodes[nearestNode(START.x,START.y)];
    const put=(e,ahead,side)=>{ e.x=P.x+ahead; e.y=P.y+side; };
    for(let i=vehicles.length;i--;) removeVehicle(i);
    clearCops(); clearAllies(); clearGangs(); peds.length=zombies.length=0;
    Object.assign(P,{x:at.x,y:at.y,a:0,ez:0,weapon:'pistol',gunUp:1,fireQ:0,
      fireCD:0,fireHeld:false,aiming:true,downT:0,cover:null});
    P.ammo.pistol=30; sungReset(); IN.mouse.seen=false; IN.touch=true;
    CAM.yaw=0; CAM.eye=[P.x-35,12,P.y]; CAM.tgt=[P.x+145,11,P.y]; CAM.fovY=1;
    setupMatrices(); setStars(1);
    const car=makeVehicle('police',P.x-300,P.y,0,{driver:'ai',role:'police'}), n=nearestNode(car.x,car.y);
    makePoliceAI(car,n,nodes[n].nb[0],true); spawnOfficer(car);
    const o=cops[cops.length-1], aim=()=>computeAim({fire:true}), out={};
    put(o,385,24); o.losT=0;
    const d0=dist(o.x,o.y,P.x,P.y);
    for(let i=0;i<40;i++) officerUpdate(o,1/60);
    out.state=o.state; out.closing=dist(o.x,o.y,P.x,P.y)<d0;
    for(const mode of ['assist','auto']) {
      setGunAim(mode); put(o,330,mode==='auto'?36:16);
      aim(); out[mode]=GUN_AIM.target===o;
    }
    put(o,18,2); o.losT=0; officerUpdate(o,1/60);
    aim(); out.close=o.state==='run' && GUN_AIM.target===o;
    put(o,150,16); o.state='run';
    setStars(0); aim(); out.calm=!GUN_AIM.target;
    clearCops();
    const e=spawnCrew(P.x+150,P.y+16,GANG_DEFS[0],1).members[0];
    gangers.forEach(g=>{ if(g!==e) g.x=P.x+3000; });
    put(e,150,16); e.inCar=null; e.tgt=P;
    aim(); out.ganger=GUN_AIM.target===e;
    e.state='run'; aim(); out.fleeing=!GUN_AIM.target;
    e.state='surrender'; aim(); out.surrender=!GUN_AIM.target;
    clearGangs(); setGunAim('off'); IN.touch=false; P.aiming=false;
    return out;
  });
  c.check('công an đang đuổi: hỗ trợ và tự động đều bắt được',r.state==='run' && r.closing && r.assist && r.auto && r.close,r);
  c.check('hết truy nã thì không khóa công an',r.calm,r);
  c.check('băng đảng: khóa khi đang đánh, bỏ qua khi chạy trốn hoặc đầu hàng',r.ganger && r.fleeing && r.surrender,r);

  await browser.close();
  c.done(errors);
})().catch(e => { console.error(e); process.exitCode = 1; });
