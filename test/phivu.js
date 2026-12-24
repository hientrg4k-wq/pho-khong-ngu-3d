// The gold-shop heist, step by step: the shop, scouting, the crew, the robbery, the getaway, the split, and every way it can stop.
const { openGame, checker } = require('./lib.js');
const shot = process.env.SHOT;
(async () => {
  const { browser, page, errors } = await openGame({ width: 960, height: 540 }), { check, done } = checker('phivu'), pic = async n => { if (shot) { await page.evaluate(() => { const V = T.V; if (HOMES.inside === V) { CAM.yaw = Math.atan2(-V.ny, -V.nx) + 0.35; CAM.userT = 9; } for (let k = 0; k < 40; k++) updateCamera(0.05); toastQ.length = 0; hudUpdate(3); hudUpdate(3); render(); render(); }); await page.screenshot({ path: shot + n + '.png' }); } };
  await page.evaluate(() => {
    window.T = { step(s, f) { for (let k = 0; k < s * 30; k++) { cam.x = P.x; cam.y = P.y; update(1 / 30, 1 / 30); if (f && f()) return true; } return false; }, at(u, d) { const [x, y] = hmPt(T.V, u, d); P.x = x; P.y = y; P.vx = P.vy = 0; }, pick(i) { if (G.state === 'choice') storyChoose(i); } };
    CHEAT.god = true; SKL.lv = 1; T.V = heiShops()[0]; T.m = () => G.mission; TURF.on = false;
  });
  const a = await page.evaluate(() => {
    const V = T.V, L = V.L, R = { n: heiShops().length, titles: heiShops().map(q => q.title) }; T.at(0, -14); T.step(2); T.at(0, 14); T.step(1.5); R.in = HOMES.inside === V; R.guard = V.peds.some(p => p.job && p.job.role === 'baove'); R.free = L.eye.concat(L.cases).every(q => { const [x, y] = hmPt(V, q.u, q.d); return !solidAt(x, y); });
    R.low = heiStart(V); SKL.lv = 6; storeAction(V); R.menu = G.state; T.pick(1); R.stage = G.mission && G.mission.stage; R.box = mpState() && mpState().steps.length; return R;
  });
  await pic('1xem');
  const b = await page.evaluate(() => {
    const R = {}, V = T.V, L = V.L; P.weapon = 'fist'; for (const e of L.eye) { T.at(e.u, e.d); T.step(2.4); } R.eye = Object.keys(T.m().eye).length; T.at(0, -90); T.step(0.3); R.ban = T.m().stage; T.step(0.2); T.pick(2); T.step(0.2); T.pick(1); T.step(0.2); T.pick(2); T.step(0.2); R.share = heiShare(T.m()); T.pick(0); R.gap = T.m().stage; const v = T.m().car; R.car = [v.type, v.crew]; P.x = v.x + Math.sin(v.a) * 60; P.y = v.y - Math.cos(v.a) * 60; if (solidAt(P.x, P.y)) { P.x = v.x; P.y = v.y + 30; } T.step(1); R.gang = T.m().gang.length; R.toi = T.m().stage; R.save = mateSaveData().length; return R;
  });
  await pic('2nhom');
  const c = await page.evaluate(() => {
    const R = {}, V = T.V, L = V.L, m = T.m(), v = m.car; const own = makeAlly('mate', v.x + 40, v.y + 10, makeLook(), { name: 'Đàn em' }); mates.unshift(own); enterCar(v); T.step(4); R.ride = m.gang.filter(e => e.inCar === v).length; R.own = own.inCar !== v; mates.splice(mates.indexOf(own), 1); if (own.inCar) own.inCar = null; const s = roadSpot(V.x, V.y, 20, 420, 'sedan', false) || { x: V.x, y: V.y, a: 0 }; v.x = s.x; v.y = s.y; v.a = s.a; v.vx = v.vy = 0; P.x = v.x; P.y = v.y; T.step(0.5); exitCar(true); T.step(0.5); T.at(0, 14); T.step(1); R.wheel = m.gang[0].hei === 'lai' && m.gang[0].inCar === v && m.gang.filter(e => e.inCar).length === 1; for (const e of m.gang) if (!e.inCar) { const [x, y] = hmPt(V, 0, 22); e.x = x; e.y = y; } R.hint = m.sub; G.stars = 0; P.ammo.pistol = 60; Math.random = (f => () => f())(Math.random); storeAction(V); R.st = m.stage; m.fight = 6; const px = P.x, py = P.y; T.step(1.2); R.still = Math.round(dist(P.x, P.y, px, py));  const h0 = m.gang.map(e => !!e.hold).join(); T.at(0, -60); for (const q of peds) if (dist(q.x, q.y, P.x, P.y) < 60) q.x += 300; teamAction(); R.keep = m.gang.map(e => !!e.hold).join() === h0; T.at(0, 14); T.step(0.2); R.hands = V.peds.filter(p => p.act === 'hands' || p.act === 'cower').length; return R;
  });
  await pic('3cuop');
  const d = await page.evaluate(() => {
    const R = {}, V = T.V, L = V.L, m = T.m(); for (const q of L.cases.slice(0, 4)) { T.at(q.u, q.d); T.step(3); } R.cases = Object.keys(m.cases).length; R.bag4 = m.bag; R.fight = m.fight; T.at(0, 20); R.open = T.step(60, () => m.safe >= 1); R.bag = m.bag; R.t = m.t; T.step(80, () => G.stars >= 3); R.cops = G.stars; T.at(0, -40); T.step(3); R.st = m.stage; R.far = Math.round(dist(V.x, V.y, m.tgt.x, m.tgt.y)); R.shut = heiMin(V); return R;
  });
  await pic('4chay');
  const e = await page.evaluate(() => {
    const R = {}, m = T.m(), v = m.car; if (vehicles.includes(v)) { v.x = P.x + 40; v.y = P.y; enterCar(v); } setStars(3); P.car && (P.car.x = m.tgt.x, P.car.y = m.tgt.y); if (!P.car) { P.x = m.tgt.x; P.y = m.tgt.y; } T.step(0.3); R.wait = m.stage; setStars(0); clearCops(); if (P.car) { P.car.x = m.tgt.x; P.car.y = m.tgt.y; } else { P.x = m.tgt.x; P.y = m.tgt.y; } T.step(0.4); R.chia = m.stage; R.here = m.gang.filter(q => mates.includes(q) && q.state !== 'down').length; return R;
  });
  await pic('5chia');
  const f = await page.evaluate(() => {
    const R = {}, m = T.m(), g0 = G.money, bag = m.bag; T.pick(1); R.got = G.money - g0; R.bag = bag; R.over = !G.mission; R.crew = mates.filter(q => q.hei).length; R.loy = HEI.loy; R.n = HEI.n; const s = JSON.parse(JSON.stringify(heiSaveData())); heiRestore(null); R.zero = HEI.n; heiRestore(s); R.back = HEI.n === 1 && HEI.loy === R.loy && heiShut(T.V) > 0; heiRestore({ o: 5, c: 'x', n: 'z' }); R.junk = HEI.n === 0;
    // the other shop; a gun in the hand gets the player thrown out
    HEI.cd = {}; T.V = heiShops()[1] || T.V; if (P.car) exitCar(true); setStars(0); T.at(0, -14); T.step(1); T.at(0, 14); T.step(1); heiStart(T.V); P.ammo.pistol = 30; P.weapon = 'pistol'; T.step(7); R.kick = !G.mission && HOMES.inside !== T.V;
    // keeping everything; then dying in the middle
    HEI.cd = {}; heiStart(T.V); let q = G.mission; q.stage = 'chia'; q.crew = { lai: HEI_ROLE[0].L[0], sung: HEI_ROLE[1].L[0], mo: HEI_ROLE[2].L[0] }; q.gang = []; q.bag = 1e6; q.car = makeVehicle('sedan', P.x + 200, P.y, 0, { role: 'loose' }); heiSpawn(q); const g1 = G.money; heiSplit(q); T.pick(2); R.all = G.money - g1; R.off = Object.keys(HEI.off).length; R.foe = !!q.foe; R.left = mates.filter(z => z.hei).length;
    HEI.cd = {}; heiStart(T.V); G.mission.stage = 'ban'; T.at(0, -90); T.step(0.2); R.quit = G.state === 'choice'; T.pick(document.querySelectorAll('#choiceList button').length - 1); R.quit = R.quit && !G.mission; HEI.cd = {}; heiStart(T.V); heiCall(); T.pick(1); R.quit2 = !G.mission;
    HEI.cd = {}; heiStart(T.V); q = G.mission; q.stage = 'cuop'; q.crew = { lai: HEI_ROLE[0].L[0], sung: HEI_ROLE[1].L[0], mo: HEI_ROLE[2].L[0] }; q.gang = []; q.car = makeVehicle('sedan', P.x + 200, P.y, 0, { role: 'loose' }); heiSpawn(q); wasted(); R.dead = !G.mission && !mates.some(z => z.hei) && heiShut(T.V) > 0; return R;
  });
  check('hai tiệm vàng, vào được, có bảo vệ, chỗ đứng đều trống', a.n === 2 && a.in && a.guard && a.free, a); check('chưa đủ cấp thì chưa nhận', a.low === false); check('nhận phi vụ trong tiệm', a.menu === 'choice' && a.stage === 'xem' && a.box === 7);
  check('do thám đủ ba thứ rồi ra ngoài', b.eye === 3 && b.ban === 'ban', b); check('chọn ba người, cách vào', b.share === 48 && b.gap === 'gap' && b.car[1] === 3); check('gặp nhóm ở xe', b.gang === 3 && b.toi === 'toi' && b.save === 0);
  check('cả nhóm lên một xe, đàn em riêng không chiếm chỗ', c.ride === 3 && c.own, c); check('tài xế ngồi lại xe, người trong nhóm không xô anh ra khỏi tiệm', c.wheel && c.still <= 2, c); check('ra tay, người trong tiệm giơ tay; gọi đội không làm nhóm bỏ việc', c.st === 'cuop' && c.hands >= 1 && c.keep, c); check('vơ tủ kính', d.cases >= 4 && d.bag4 >= 1e6, d); check('mở được két', d.open && d.bag >= 3e6); check('công an tới khi hết giờ', d.cops >= 3); check('ra khỏi tiệm thì chạy trốn, tiệm đóng cửa', d.st === 'chay' && d.shut > 40);
  check('còn sao thì chưa chia, sạch thì chia', e.wait === 'chay' && e.chia === 'chia', e); check('chia tiền, nhóm rời đội, lưu được', f.over && f.got > 0.35 * f.bag && f.got < f.bag && f.crew === 0 && f.n === 1 && f.zero === 0 && f.back && f.junk, f);
  check('cầm súng lúc do thám bị mời ra', f.kick); check('ôm hết: họ quay lại đòi', f.all >= 1e6 && f.off === 3 && f.foe && f.left === 0); check('đổi ý thì bỏ được, ở màn chọn hay qua điện thoại', f.quit && f.quit2); check('gục giữa chừng thì dọn sạch', f.dead);
  await browser.close(); done(errors);
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
