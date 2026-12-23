// The new weapons (6zzo-vukhi.js): tables, shop, bag, flying things, fire, smoke, scope, gangs, pickups
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('vukhi'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; G.clockLock = 720; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; G.money = 1e8; CAM.locked = true;
    const calm = () => { setStars(0); vehicles.filter(v => v !== P.car && dist2(v.x, v.y, P.x, P.y) < 9e4).forEach(v => { v.x += 3000; }); peds.length = 0; zombies.length = 0; VK.fly.length = VK.fires.length = VK.smoke.length = 0; P.hp = PLAYER_HP; P.downT = 0; P.car = null; P.vx = P.vy = 0; };
    const put = (x, y) => { P.x = x; P.y = y; P.ez = 0; P._ef = -9; cam.x = x; cam.y = y; calm(); step(2); calm(); };
    // the tables
    o.n = WORDER.length; o.tab = VK_NEW.filter(k => !WEAP[k] || !WORDER.includes(k) || !IM[k] || !(PM.gun[k] || PM.blade[k]) || !GUN_SHOP.some(i => i.k === k && i.price > 0) || !VK_SHELF.some(s => s[1].includes(k)) || (WEAP[k].tip && !WEAP[k].throw && !VK_GRIP[k])); o.old = WORDER.slice(0, WORDER.indexOf('revolver')).length;
    o.lie = VK_NEW.filter(k => !ITEMS.some(i => i.vk && i.kind === k)); o.stuck = ITEMS.filter(i => i.vk && (solidAt(i.x, i.y) || seaD(i.x, i.y) > -5)).map(i => i.kind);
    // someone 90 in front, hit by each thing
    put(60, 9130); const at = a => { let best = null; for (let k = 0; k < 24 && !best; k++) { const t = k / 24 * TAU; let ok = true; for (let d = 10; d < 190; d += 6) if (solidAt(P.x + Math.cos(t) * d, P.y + Math.sin(t) * d, true)) ok = false; if (ok) best = t; } return best; }; o.dir = at(); const A = o.dir === null ? 0 : o.dir;
    const foe = d => { zombies.length = 0; const z = spawnZombie(P.x + Math.cos(A) * d, P.y + Math.sin(A) * d, 'walker'); z.hp = 5000; return z; };
    o.hit = {}; for (const [k, d, n] of [['crossbow', 90, 40], ['taser', 70, 3], ['flamer', 60, 5], ['launcher', 130, 120], ['rocket', 150, 90], ['phaohoa', 90, 80], ['grenade', 90, 190], ['molotov', 90, 120], ['dart', 90, 40], ['dep', 80, 50]]) {
      calm(); const z = foe(d), w = WEAP[k], hold = () => { z.x = P.x + Math.cos(A) * d; z.y = P.y + Math.sin(A) * d; z.vx = z.vy = 0; if (!zombies.includes(z)) zombies.push(z); }; AIMPT.x = z.x; AIMPT.y = z.y; AIMPT.h = 9; const L0 = VK.lost.length;
      if (w.throw) vkThrow(P.x, P.y, A, w, 'player', d, 0); else vkFire(P.x, P.y, A, w, 'player'); let st = z.stunT > 1.5; for (let i = 0; i < n; i++) { hold(); G.t += D; vkTick(D); updateParts(D); } o.hit[k] = [Math.round(5000 - z.hp), z.burnT > 0 ? 1 : 0, VK.lost.length - L0]; if (k === 'taser') o.stun = st; if (k === 'molotov') o.fire = VK.fires.length; }
    // smoke hides the player and spoils shots
    calm(); vkThrow(P.x, P.y, A, WEAP.smoke, 'player', 30, 0); step(260); o.smoke = [VK.smoke.length, VK.smoke[0] ? Math.round(VK.smoke[0].r) : 0]; if (VK.smoke[0]) { VK.smoke[0].x = P.x; VK.smoke[0].y = P.y; } o.in = vkSmoked(P.x, P.y); { const _r = hurtPlayer; let h = 0; hurtPlayer = () => { h++; }; for (let i = 0; i < 400; i++) applyHit({ kind: 'player', ent: P, x: P.x, y: P.y, t: 1 }, 5, 1, 0, 'gang'); hurtPlayer = _r; o.miss = h; }
    // blunt things land, every one of them
    calm(); o.melee = {}; for (const k of BLADES) { calm(); const z = foe(18), h = z.hp; meleeHit(P.x, P.y, A, WEAP[k], 'player'); o.melee[k] = Math.round(h - z.hp); }
    // a thrown slipper can be picked up again
    calm(); VK.lost.length = 0; P.ammo.dep = 1; VK.lost.push({ k: 'dep', x: P.x, y: P.y, z: 0, a: 0, t: 40 }); step(3); o.back = [P.ammo.dep, VK.lost.length];
    // real shooting: hold fire, the weapon's own path; a quiet crossbow brings no stars
    for (const k of VK_NEW) P.ammo[k] = Infinity; calm(); setStars(0); const fire = (k, n) => { P.weapon = k; P.fireCD = 0; P.gunUp = 1; const f0 = VK.fly.length; let seen = 0; IN.codes.add('NumpadDecimal'); IN.codes.add('Numpad0'); step(n, () => { seen = Math.max(seen, VK.fly.length - f0); }); IN.codes.delete('Numpad0'); IN.codes.delete('NumpadDecimal'); return seen; };
    o.shot = [fire('crossbow', 40), G.stars]; o.arr = fire('phaohoa', 50); o.err = []; for (const k of VK_NEW) { calm(); try { fire(k, 12); P.hp = PLAYER_HP; } catch (e) { o.err.push(k + ' ' + e.message); } }
    // the scope
    calm(); P.weapon = 'sniper'; IN.codes.add('NumpadDecimal'); step(50); o.scope = [vkZoomed(), vkFov(1) < 0.3, fpView()]; IN.codes.delete('NumpadDecimal'); step(30); o.unscope = vkZoomed();
    // from a car
    calm(); { const v = vehicles.find(q => q.type === 'car' && !q.driver) || vehicles[0]; const n0 = VK.fly.length; vkFire(P.x, P.y, A, WEAP.launcher, 'player', v); o.car = VK.fly.length - n0; step(100); }
    // the bag and the shop
    calm(); P.ammo.machete = Infinity; vkKeyDown(); step(30); o.bag = [G.state, document.querySelectorAll('#shopList .btn').length, document.querySelectorAll('#shopList .vkh').length]; [...document.querySelectorAll('#shopList .btn')].find(b => /BÚA TẠ/.test(b.textContent)).click(); o.pick = [G.state, P.weapon]; vkKeyUp();
    vkKeyDown(); step(6); vkKeyUp(); step(40); o.tap = [G.state, P.weapon !== 'hammer'];
    for (const k of VK_NEW) P.ammo[k] = 0; openShop(SHOPS.find(s => s.kind === 'gun')); const i = GUN_SHOP.findIndex(q => q.k === 'launcher'), m = G.money; document.querySelectorAll('#shopList .btn')[i].click(); o.buy = [P.ammo.launcher, m - G.money]; closeShop();
    // saved and loaded by name
    P.ammo.bat = Infinity; const s = JSON.parse(JSON.stringify(saveData())); o.save = JSON.stringify(s.weap).includes('bat');
    // the gangs carry some; friends leave the odd ones alone
    o.gang = GANG_DEFS.map(q => q.weap.filter(k => VK_NEW.includes(k)).length); o.sp = GANG_DEFS.concat([]).every(q => q.weap.every(k => !WEAP[k].sp));
    step(120); o.nan = [P.x, P.y, P.hp].every(Number.isFinite); return o;
  }).catch(e => ({ fail: String(e).slice(0, 600) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  c.check('34 loại vũ khí, loại mới có hình cầm tay, hình nhặt, giá và ngăn', r.n >= 34 && !r.tab.length && r.old === 10, [r.n, r.old, r.tab]);
  c.check('loại nào cũng có một món nằm sẵn trên bản đồ, chỗ đứng tới được', !r.lie.length && !r.stuck.length, [r.lie, r.stuck]);
  c.check('nỏ, súng điện, phun lửa, phóng lựu, rốc két, pháo hoa, đồ ném đều trúng', Object.values(r.hit).every(h => h[0] > 5), r.hit);
  c.check('súng điện làm choáng, lửa làm cháy, bom xăng để lại đám lửa', r.stun && r.hit.flamer[1] && r.hit.molotov[1] && r.fire > 0, [r.stun, r.fire]);
  c.check('phi tiêu, dép rơi lại để nhặt', r.hit.dart[2] === 1 && r.hit.dep[2] === 1 && r.back[0] === 2 && r.back[1] === 0, r.back);
  c.check('khói tỏa ra, đứng trong khói ít trúng đạn', r.smoke[0] === 1 && r.smoke[1] > 30 && r.in && r.miss > 60 && r.miss < 190, [r.smoke, r.miss]);
  c.check('đồ cận chiến nào cũng trúng', Object.values(r.melee).every(v => v > 15), r.melee);
  c.check('bấm bắn ra đạn bay, nỏ không bị truy nã', r.shot[0] > 0 && r.shot[1] === 0 && r.arr > 0 && !r.err.length, [r.shot, r.arr, r.err]);
  c.check('súng bắn tỉa có kính ngắm, thả ra thì hết', r.scope.every(Boolean) && !r.unscope, r.scope);
  c.check('bắn được từ trên xe', r.car === 1, r.car);
  c.check('giữ Tab mở túi, chọn tên là cầm; bấm nhanh thì đổi món', r.bag[0] === 'shop' && r.bag[1] > 25 && r.bag[2] === 5 && r.pick[0] === 'play' && r.pick[1] === 'hammer' && r.tap[0] === 'play' && r.tap[1], [r.bag, r.pick, r.tap]);
  c.check('mua ở tiệm súng', r.buy[0] > 0 && r.buy[1] === 120000, r.buy);
  c.check('có trong bản lưu; băng đảng dùng vài loại mới', r.save && r.gang.some(n => n > 0) && r.sp && r.nan, [r.save, r.gang]);
  c.done(g.errors); await g.browser.close();
})();
