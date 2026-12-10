// Kiểm tra: lưu/tải đồng đội + vũ khí, nhảy, lật xe khi bị tông ngang và xe nằm ngửa thì cháy.
const { openGame, checker } = require('./lib.js');

(async () => {
  const { browser, page, errors } = await openGame();
  const t = checker('physics');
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
    IN.keys.add('x'); step(1); IN.keys.clear();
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
    G.clockLock = 15 * 60; G.rainLock = 0; G.rain = G.wet = 0;
    GFX.pick = 'mid'; gfxApply(); step(2); render(); out.shadowMid = { k: SHADOW.k, size: SHADOW.size, post: POST.active, err: gl.getError() };
    GFX.pick = 'low'; gfxApply(); step(2); render(); out.shadowLow = SHADOW.k; out.postLow = POST.active;
    GFX.pick = 'high'; gfxApply();
    G.clockLock = 22 * 60; G.rainLock = null; G.wet = 0;
    WEATHER.pick = 'rain'; let flash = 0; G.rain = 0.7; G.boltT = 2;
    for (let i = 0; i < 60 * 28; i++) { step(1); flash = Math.max(flash, G.flash); }
    render(); out.rain = { rain: G.rain, wet: G.wet, flash, err: gl.getError() };
    WEATHER.pick = 'dry'; step(60 * 10); out.dry = { rain: G.rain, wet: G.wet };
    WEATHER.pick = 'auto'; G.clockLock = 12 * 60; step(1); out.noonTarget = rainTarget();
    return out;
  });
  t.check('lưu súng trường + đạn', r.save.rifle === 45 && r.save.weapon === 'rifle', r.save);
  t.check('lưu kiếm', r.save.sword, r.save);
  t.check('lưu đồng đội', r.save.mates === 1 && r.save.name, r.save);
  t.check('nhảy lên rồi đáp xuống', r.jump.peak > 10 && r.jump.peak < 30 && r.jump.landed, r.jump);
  t.check('bị tông ngang thì xe lật ngửa', r.flip.upside && r.flip.maxLift > 5, r.flip);
  t.check('xe lật không lên được', r.flip.canEnter !== true, r.flip);
  t.check('vẽ xe lật không lỗi WebGL', r.glErr === 0, r.glErr);
  t.check('xe nằm ngửa lâu thì cháy', r.burn.dead, r.burn);
  t.check('ban ngày mức VỪA có bóng đổ', r.shadowMid.k > 0.9 && r.shadowMid.size === 1024, r.shadowMid);
  t.check('mức VỪA bật hậu kỳ (bloom, chỉnh màu) không lỗi WebGL', r.shadowMid.post === true && r.shadowMid.err === 0, r.shadowMid);
  t.check('mức THẤP tắt bóng đổ và hậu kỳ', r.shadowLow === 0 && r.postLow === false, { k: r.shadowLow, post: r.postLow });
  t.check('bật mưa thì trời mưa, đường ướt, có sấm chớp', r.rain.rain > 0.99 && r.rain.wet > 0.9 && r.rain.flash > 0.3, r.rain);
  t.check('vẽ mưa không lỗi WebGL', r.rain.err === 0, r.rain.err);
  t.check('tắt mưa thì tạnh dần, đường khô chậm', r.dry.rain < 0.7 && r.dry.wet > r.dry.rain, r.dry);
  t.check('ban ngày không mưa (tự động)', r.noonTarget === 0, r.noonTarget);
  t.done(errors);
  await browser.close();
})();
