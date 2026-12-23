// Joining Trẻ Trâu: the shed at the bike lot is their HQ; members wear their colours, take tuned
// bikes from the lot, and a pack of đàn em on motorbikes rides along, gets off to fight beside
// the player on foot, and back on when the player drives off.
// Run: npm run build && node test/ttjoin.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('ttjoin');
  const g = await openGame({ width: 640, height: 400 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); cam.x = (P.car || P).x; cam.y = (P.car || P).y; } };
    const res = {};
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; GANG.clashT = 9999; GANG.cars = 0; TURF.on = false;
    G.clockLock = 12 * 60; CHEAT.god = true; RUMBLE.on = false; BIKERS.spawnT = 1e9; BLOT.goT = 1e9; BLOT.hangT = 0; setStars(0);
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    // ---- at the shed: the HQ screen, join ----
    const sh = lotShed(); P.x = sh.x; P.y = sh.y + 20; P.vx = P.vy = 0; cam.x = P.x; cam.y = P.y;
    step(60 * 4);
    res.near = hqNear() === TT_HQ; res.crew = !!BLOT.crew;
    G.money = 100000; G.ttFriend = false; G.gang = -1; G.tt = false;
    G.state = 'play'; teamAction();
    res.screen = G.state === 'hq' && HQ.open === TT_HQ;
    res.joinText = document.getElementById('hqJoin').textContent;
    document.getElementById('hqJoin').click();
    res.joined = { tt: G.tt, paid: 100000 - G.money, gang: myGang() === BIKER_DEF, friendly: friendlyCrew(BLOT.crew), shirt: P.look.shirt === BIKER_DEF.shirt, hire: document.getElementById('hqHire').textContent };
    closeHQ();
    // ---- a tuned bike from the lot, nobody minds ----
    const lb = BLOT.bikes[0]; res.lot = { had: !!lb };
    if (lb) { enterCar(lb); step(30); res.lot.tune = lb.tune && lb.tune.eng === 3 && lb.tune.nitro === 2; res.lot.calm = !BLOT.crew || BLOT.crew.hate <= 0; exitCar(true); step(10); const k = vehicles.indexOf(lb); if (k >= 0) removeVehicle(k); }
    // ---- the escort turns up ----
    ESCORT.t = 0; let n = 0; while (!ESCORT.p && n < 60 * 15) { step(1); n++; }
    const p = ESCORT.p;
    res.esc = { came: !!p, bikes: p ? p.bikes.length : 0, riders: p ? bikerRiders(p).length : 0, friendly: p ? friendlyCrew(p.crew) : false };
    if (!p) return res;
    // ---- the player drives along the avenue: the bikes keep up behind ----
    const car = makeVehicle('sedan', BIKE_LOT.cx + 150, AVE_Y + 12, 0, { role: 'parked', sleep: true }); enterCar(car);
    const follow = [];
    for (const dx of [-500, -1000]) {
      car.x = BIKE_LOT.cx + 150 + dx; car.y = AVE_Y + 12; car.a = Math.PI; car.vx = car.vy = 0;
      step(60 * 25);
      const L = p.bikes.find(v => v.riders.length);
      follow.push(L ? Math.round(dist(L.x, L.y, car.x, car.y)) : -1);
    }
    res.esc.follow = follow; res.esc.modeCar = p.mode;
    // ---- out of the car: they get off and stay round the player ----
    exitCar(true); P.vx = P.vy = 0;
    n = 0; while (p.mode !== 'escortFoot' && n < 60 * 12) { step(1); n++; }
    res.esc.foot = p.mode === 'escortFoot';
    step(60 * 6);
    const walk = p.crew.members.filter(e => !e.inCar && !e.gone && e.state !== 'down');
    res.esc.walkers = walk.length; res.esc.close = walk.filter(e => dist(e.x, e.y, P.x, P.y) < 110).length;
    // a rival crew comes for the player: the đàn em fight it
    const rv = spawnCrew(P.x + 120, P.y + 40, GANG_DEFS[1], 3); gangProvoke(rv);
    const hp0 = rv.members.reduce((s, e) => s + e.hp, 0);
    step(60 * 8);
    res.esc.fight = rv.members.reduce((s, e) => s + e.hp, 0) < hp0;
    for (const e of rv.members) e.gone = true;
    // ---- back in the car: everyone back on the bikes ----
    enterCar(car);
    n = 0; while (p.mode !== 'escort' && n < 60 * 50) { step(1); n++; }
    res.esc.remount = p.mode === 'escort' && bikerRiders(p).length >= 2;
    // ---- saved and loaded: still a member ----
    const sd = JSON.parse(JSON.stringify(hqSaveData()));
    G.tt = false; hqRestore(sd); res.saved = G.tt && G.ttFriend && myGang() === BIKER_DEF;
    // ---- leaving the gang: the escort goes its own way ----
    exitCar(true); leaveGang();
    res.left = !G.tt && !ESCORT.p && !p.escort && P.look.shirt !== BIKER_DEF.shirt;
    res.glErr = R3.gl ? R3.gl.getError() : 0;
    return res;
  });
  c.check('đứng ở lán bãi xe: G mở màn hình băng Trẻ Trâu', r.near && r.screen, r);
  c.check('gia nhập Trẻ Trâu: trả 25.000 đ, mặc đồ của băng, băng là phe mình', r.joined && r.joined.tt && r.joined.paid === 25000 && r.joined.gang && r.joined.friendly && r.joined.shirt, r.joined);
  c.check('lấy xe trong bãi: xe độ hết cỡ, băng không giận', r.lot.had && r.lot.tune && r.lot.calm, r.lot);
  c.check('tốp đàn em xe máy tới (từ 2 xe), là phe mình', r.esc.came && r.esc.bikes >= 2 && r.esc.riders >= 2 && r.esc.friendly, r.esc);
  c.check('anh lái xe: tốp xe máy bám theo sau', r.esc.follow && r.esc.follow.every(d => d >= 0 && d < 220) && r.esc.modeCar === 'escort', r.esc);
  c.check('anh xuống xe: đàn em xuống xe, đứng quanh anh', r.esc.foot && r.esc.walkers >= 2 && r.esc.close >= 2, r.esc);
  c.check('băng khác đánh anh: đàn em đánh lại', r.esc.fight, r.esc);
  c.check('anh lên xe lại: đàn em lên xe máy chạy theo', r.esc.remount, r.esc);
  c.check('lưu game rồi tải lại: vẫn là người Trẻ Trâu', r.saved, r);
  c.check('rời băng: tốp đàn em đi chỗ khác, mặc lại đồ cũ', r.left, r);
  c.check('vẽ không lỗi WebGL', r.glErr === 0, r.glErr);
  c.done(g.errors);
  await g.browser.close();
})();
