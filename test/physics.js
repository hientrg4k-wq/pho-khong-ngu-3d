// Kiểm tra: lưu/tải đồng đội + vũ khí, nhảy, lật xe khi bị tông ngang và xe nằm ngửa thì cháy.
const { openGame, checker } = require('./lib.js');

(async () => {
  const { browser, page, errors } = await openGame();
  const t = checker('physics');
  // the real car bodies (XED) load after the game has started
  await page.evaluate(() => { if (typeof XED === 'undefined' && !XE.asked) { XE.asked = true; BOOT.more('xedata'); } });
  await page.waitForFunction(() => typeof XED !== 'undefined', null, { timeout: 60000 });
  const r = await page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const out = {};
    // ---- lưu và tải lại ----
    P.ammo.rifle = 45; P.ammo.sword = Infinity; P.weapon = 'rifle';
    const p = spawnPedFree(P.x + 20, P.y); recruit(p);
    const name = mates[0] && mates[0].name;
    save();
    quitToTitle(); startGame(false);
    out.save = { rifle: P.ammo.rifle, sword: P.ammo.sword === Infinity, weapon: P.weapon, mates: mates.length, name: mates[0] && mates[0].name === name };
    clearAllies(); peds.length = 0;
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    // ---- nhảy ----
    IN.keys.add(' '); step(1); IN.keys.clear();
    let peak = 0; for (let i = 0; i < 60; i++) { step(1); peak = Math.max(peak, P.z); }
    out.jump = { peak, landed: P.z === 0 };
    // ---- xe tải tông ngang hông xe con ----
    const n0 = nodes[Math.floor(nodes.length / 2)], x = n0.x, y = n0.y; P.x = x + 300; P.y = y;
    const a = makeVehicle('sedan', x, y, 0, { role: 'parked' }), b = makeVehicle('van', x, y + 160, -Math.PI / 2, { role: 'parked' });
    a.sleep = b.sleep = false;
    let maxLift = 0;
    for (let i = 0; i < 90; i++) { if (b.y - a.y > 25) { b.vx = 0; b.vy = -420; b.a = -Math.PI / 2; } step(1); maxLift = Math.max(maxLift, flipLift(a)); }
    out.flip = { upside: !!a.upside, maxLift, canEnter: typeof canEnter === 'function' ? !!canEnter(a) : null };
    render(); out.glErr = gl.getError();
    for (let i = 0; i < 60 * 8; i++) step(1);
    out.burn = { dead: a.dead, hp: Math.round(a.hp) };
    // ---- bóng đổ + mưa ----
    G.clockLock = 15 * 60; G.rainLock = 0; G.rain = G.wet = G.cloud = G.fog = 0; WEATHER.lock = 'clear';
    GFX.pick = 'mid'; gfxApply(); step(2); render(); out.shadowMid = { k: SHADOW.k, size: SHADOW.size, post: POST.active, err: gl.getError() };
    GFX.pick = 'low'; gfxApply(); step(2); render(); out.shadowLow = SHADOW.k; out.postLow = POST.active;
    GFX.pick = 'high'; gfxApply();
    G.clockLock = 22 * 60; G.rainLock = null; G.wet = 0;
    WEATHER.lock = 'storm'; let flash = 0; G.rain = 0.7; G.boltT = 2;
    for (let i = 0; i < 60 * 28; i++) { step(1); flash = Math.max(flash, G.flash); }
    render(); out.rain = { rain: G.rain, wet: G.wet, flash, err: gl.getError() };
    out.storm = { wind: G.wind, gust: G.gust };
    WEATHER.lock = 'clear'; step(60 * 10); out.dry = { rain: G.rain, wet: G.wet };
    WEATHER.lock = 'fog'; G.clockLock = 7 * 60; step(60 * 40); render();
    out.fog = { fog: G.fog, view: R3.fog[1], err: gl.getError() };
    WEATHER.lock = null;
    const kinds = new Set(); let badFog = 0, bad = 0;
    for (let m = 0; m < 1440; m += 30) { const k = naturalWeather(m); if (!WX[k]) bad++; kinds.add(k); const h = m / 60; if (k === 'fog' && !(h >= 4 && h < 9)) badFog++; }
    out.natural = { bad, badFog, kinds: [...kinds], names: WX_ORDER.slice(1).every(k => WX[k] && WX[k].name) };
    // ---- góc nhìn thứ nhất ----
    G.rainLock = 0; WEATHER.lock = 'clear'; P.downT = 0; P.hp = 100;
    if (P.car) exitCar && exitCar();
    const nn = nodes[Math.floor(N * N / 2) + 3]; P.x = nn.x + 26; P.y = nn.y + 120; P.vx = P.vy = 0;
    CAM.mode = 2; cycleCamera(); step(10);
    const y0 = CAM.yaw; IN.keys.add('d'); step(30); IN.keys.clear();
    render();
    out.fp = { mode: CAM.mode, on: fpView(), yawKept: Math.abs(wrapAng(CAM.yaw - y0)) < 0.01, faces: Math.abs(wrapAng(P.a - CAM.yaw)) < 0.01, moved: Math.hypot(P.vx, P.vy) > 10, eyeH: CAM.eye[1], eyeD: Math.hypot(CAM.eye[0] - P.x, CAM.eye[2] - P.y), err: gl.getError() };
    const car = makeVehicle('sedan', P.x + 40, P.y, 0, { role: 'parked' }); enterCar(car); step(20); render();
    out.fpCar = { inCar: P.car === car, eyeD: Math.hypot(CAM.eye[0] - car.x, CAM.eye[2] - car.y), eyeH: CAM.eye[1], err: gl.getError() };
    cycleCamera(); out.back = CAM.mode;
    // ---- mẫu xe ----
    const seen = new Set(); for (let i = 0; i < 480; i++) { const v = makeVehicle(['moto', 'sport', 'sedan'][i % 3], P.x + 300, P.y + (i % 60) * 40, 0, { role: 'parked' }); seen.add(v.model); if (i >= 60) vehicles.splice(vehicles.indexOf(v), 1); }
    render();
    out.models = { all: Object.keys(VMODELS).every(t => VMODELS[t].every(m => (VM[m] && VM[m].paint) || XED[m])), seen: [...seen].sort(), err: gl.getError() };
    return out;
  });
  t.check('lưu súng trường + đạn', r.save.rifle === 45 && r.save.weapon === 'rifle', r.save);
  t.check('lưu kiếm', r.save.sword, r.save);
  t.check('lưu đồng đội', r.save.mates === 1 && r.save.name, r.save);
  t.check('nhảy lên rồi đáp xuống', r.jump.peak > 3.5 && r.jump.peak < 6 && r.jump.landed, r.jump);
  t.check('bị tông ngang thì xe lật ngửa', r.flip.upside && r.flip.maxLift > 5, r.flip);
  t.check('xe lật không lên được', r.flip.canEnter !== true, r.flip);
  t.check('vẽ xe lật không lỗi WebGL', r.glErr === 0, r.glErr);
  t.check('xe nằm ngửa lâu thì cháy', r.burn.dead, r.burn);
  t.check('ban ngày mức VỪA có bóng đổ', r.shadowMid.k > 0.9 && r.shadowMid.size === 1024, r.shadowMid);
  t.check('mức VỪA bật hậu kỳ (bloom, chỉnh màu) không lỗi WebGL', r.shadowMid.post === true && r.shadowMid.err === 0, r.shadowMid);
  t.check('mức THẤP tắt bóng đổ và hậu kỳ', r.shadowLow === 0 && r.postLow === false, { k: r.shadowLow, post: r.postLow });
  t.check('giông bão: trời mưa, đường ướt, có sấm chớp', r.rain.rain > 0.99 && r.rain.wet > 0.9 && r.rain.flash > 0.3, r.rain);
  t.check('vẽ mưa không lỗi WebGL', r.rain.err === 0, r.rain.err);
  t.check('tắt mưa thì tạnh dần, đường khô chậm', r.dry.rain < 0.7 && r.dry.wet > r.dry.rain, r.dry);
  t.check('giông bão có gió mạnh', r.storm.wind > 0.9 && r.storm.gust > 0.3, r.storm);
  t.check('sương mù dày làm tầm nhìn ngắn lại, vẽ không lỗi', r.fog.fog > 0.95 && r.fog.view < 700 && r.fog.err === 0, r.fog);
  t.check('thời tiết tự nhiên hợp lệ, sương mù chỉ vào sáng sớm', r.natural.bad === 0 && r.natural.badFog === 0 && r.natural.names, r.natural);
  t.check('V chuyển sang góc nhìn thứ nhất', r.fp.mode === 3 && r.fp.on, r.fp);
  t.check('góc nhìn thứ nhất: mắt ở đầu nhân vật', r.fp.eyeH > 14.5 && r.fp.eyeH < 23 && r.fp.eyeD < 4, r.fp);
  t.check('đi ngang không xoay camera, nhân vật luôn nhìn theo camera (súng bắn thẳng)', r.fp.yawKept && r.fp.faces && r.fp.moved, r.fp);
  t.check('góc nhìn thứ nhất trong xe: mắt ở ghế lái', r.fpCar.inCar && r.fpCar.eyeD < 12 && r.fpCar.eyeH > 8 && r.fpCar.eyeH < 16, r.fpCar);
  t.check('vẽ góc nhìn thứ nhất không lỗi WebGL', r.fp.err === 0 && r.fpCar.err === 0, [r.fp.err, r.fpCar.err]);
  t.check('bấm V tiếp thì quay về góc GẦN', r.back === 0, r.back);
  t.check('có đủ mẫu xe: siêu xe, GT, SUV, xe tay ga', r.models.all && ['moto', 'sport', 'sport_gt', 'suv'].every(m => r.models.seen.includes(m)) && r.models.err === 0, r.models);
  // ---- ảnh bề mặt thật (texture) và bầu trời có mây ----
  await page.waitForFunction(() => DET.ready, null, { timeout: 20000 }).catch(() => {});
  const det = await page.evaluate(() => {
    const out = {};
    GFX.pick = 'high'; gfxApply(); render(); out.ready = DET.ready; out.k = DET.k; out.err = gl.getError();
    GFX.pick = 'low'; gfxApply(); render(); out.low = DET.k; out.err2 = gl.getError();
    out.layers = DET_DATA.length === DET_MATS.length; out.tagged = cc('asphalt')[3] === 1 && cc('walk')[3] === 2;
    GFX.pick = 'auto'; gfxApply();
    return out;
  });
  t.check('ảnh bề mặt thật nạp xong và được vẽ ở mức CAO', det.ready && det.k === 1 && det.layers && det.tagged && det.err === 0, det);
  t.check('mức THẤP tắt ảnh bề mặt cho máy yếu', det.low === 0 && det.err2 === 0, det);
  t.done(errors);
  await browser.close();
})();
