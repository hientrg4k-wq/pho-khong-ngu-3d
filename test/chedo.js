// crafting (6zzw-chedo.js): sacks, recipes, levels, bandage, trap, noise maker, saves
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('chedo'), g = await openGame({ width: 900, height: 420 }), pg = g.page;
  const a = await pg.evaluate(() => {
    const o = {}; G.state = 'play'; CUT.on = null; P.active = true; P.car = null; zombies.length = 0; peds.length = 0; cops.length = 0; G.stars = 0; P.x = 2820; P.y = 2760; const f = freeSpotNear(P.x, P.y, 20, 200); if (f) { P.x = f.x === undefined ? f[0] : f.x; P.y = f.y === undefined ? f[1] : f.y; } P.ez = 0; P.z = 0;
    CHE.m = [0, 0, 0, 0]; ITEMS.length = 0; const rnd = Math.random; Math.random = () => 0.1; dropWeapon({ x: P.x + 60, y: P.y, weapon: 'fist' }, 'fist'); Math.random = rnd; o.drop = ITEMS.filter(i => i.kind === 'doche').length; cheTake(); o.take = CHE.m.reduce((x, y) => x + y, 0) >= 2;
    CHE.m = [9, 12, 9, 9]; SKL.lv = 1; cheOpen(); o.open = G.state === 'shop' && !document.getElementById('shopScreen').hidden && document.querySelectorAll('#shopList button').length === CHE_R.length; return o;
  });
  await pg.click('#shopList button[data-id=bang]');
  const b = await pg.evaluate(() => { const o = {}; o.bang = CHE.bang === 1 && CHE.m[0] === 7 && CHE.m[2] === 8; const m = CHE.m.slice(); cheMake('loa'); o.lock = CHE.put.length === 0 && m.join() === CHE.m.join(); return o; });
  await pg.keyboard.press('i');
  const d = await pg.evaluate(() => {
    const o = {}; o.shut = G.state === 'play' && document.getElementById('shopScreen').hidden && !CHE.open; P.hp = 60; o.heal = cheHeal() && P.hp === 60 + PLAYER_HP * 0.5 && CHE.bang === 0; o.none = cheHeal() === false; SKL.lv = 20;
    const am = P.ammo.dart || 0; cheMake('tieu'); o.dart = P.ammo.dart === am + 6; P.armor = 20; cheMake('giap'); o.arm = P.armor === 70; CHE.m = [9, 12, 9, 9]; const k0 = gymK(); cheMake('mai'); o.sharp = Math.abs(gymK() - k0 * 1.5) < 1e-6;
    CHE.m = [0, 0, 0, 0]; const n = CHE.n; cheMake('xang'); o.poor = CHE.n === n;
    // the nail trap hurts a zombie that walks over it, the noise maker draws one near and blows up
    CHE.m = [9, 20, 9, 20]; P.a = 0; let ok = false; for (let t = 0; t < 8 && !ok; t++) { P.a = t * 0.8; ok = cheMake('bay'); } const T = CHE.put[0]; o.trap = !!T; 
    const z = spawnZombie(T.x, T.y, 'walker'); if (!zombies.includes(z)) zombies.push(z); const h = z.hp; cheTick(0.2); o.nail = z.hp < h && z.state === 'stun' && T.n === 7; 
    ok = false; for (let t = 0; t < 8 && !ok; t++) { P.a = t * 0.8 + 0.4; ok = cheMake('loa'); } const L = CHE.put.find(q => q.k === 'loa'); zombies.length = 1; z.x = L.x + 300; z.y = L.y; z.state = 'walk'; z.heardT = 0; z.hp = 30; cheTick(0.1); o.heard = z.heardT > 0 && Math.abs(z.hx - L.x) < 40; z.x = L.x + 20; P.x += 400; const bo = VK.booms; for (let i = 0; i < 700; i++) cheTick(1 / 60); o.boom = VK.booms === bo + 1 && (z.state === 'dead' || z.hp <= 0) && !CHE.put.some(q => q.k === 'loa'); P.x -= 400;
    CHE.bang = 3; const s = JSON.parse(JSON.stringify(cheSaveData())); cheRestore(s); o.load = CHE.bang === 3 && CHE.m[0] === s.m[0]; cheRestore(undefined); cheRestore({ m: ['x', 1e9], b: -4 }); o.old = CHE.m[0] === 0 && CHE.m[1] === CHE_CAP && CHE.bang === 0;
    return o;
  }).catch(e => ({ err: String(e).slice(0, 400) }));
  const j = JSON.stringify([a, b, d]);
  c.check('kẻ địch gục rơi túi đồ, nhặt được', a.drop === 1 && a.take, j);
  c.check('mở túi đồ nghề thấy đủ công thức, phím I đóng lại', a.open && d.shut, j);
  c.check('chế băng gạc trừ đúng nguyên liệu, món khóa cấp thì không làm được', b.bang && b.lock, j);
  c.check('băng gạc hồi nửa cây máu, hết thì báo', d.heal && d.none, j);
  c.check('phi tiêu, giáp vá, mài vũ khí có tác dụng, thiếu đồ thì không chế', d.dart && d.arm && d.sharp && d.poor, j);
  c.check('bẫy đinh đâm zombie', d.trap && d.nail, j);
  c.check('loa nhử dụ zombie rồi nổ', d.heard && d.boom, j);
  c.check('lưu và tải lại đúng, file cũ và file lạ vẫn chạy', d.load && d.old, j);
  c.done(g.errors); await g.browser.close();
})();
