// Stronger zombies at night (6zzt-zombiedem.js): the ramp of the night, the hunter's leap, the howler's call, lamps, the blood moon
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('zombiedem'), g = await openGame({ width: 420, height: 280 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { setStars(0); peds.length = 0; update(D, D); updateCamera(D); if (i % 8 === 0) render(); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; CAM.locked = true; G.clockLock = 1380; NZ.enabled = true; NZ.nextT = 1e9; spawnerTick = () => {}; G.day = 1;
    P.x = 60; P.y = 9130; P._ef = -9; P.ez = 0; cam.x = P.x; cam.y = P.y; const X = P.x, Y = P.y; let A = 0; for (let k = 0; k < 24; k++) { const t = k / 24 * TAU; let ok = true; for (let d = 8; d < 150; d += 6) if (solidAt(P.x + Math.cos(t) * d, P.y + Math.sin(t) * d, true)) ok = false; if (ok) { A = t; break; } } CAM.yaw = A; CAM.pitch = 0.1;
    const calm = () => { zombies.length = 0; gangers.length = 0; vehicles.length = 0; P.hp = PLAYER_HP; P.downT = 0; P.fpT = 0; P.car = null; P.vx = P.vy = P.fpx = P.fpy = 0; P.weapon = 'fist'; P.fireCD = 0; P.x = X; P.y = Y; P.a = P.aim = A; CAM.yaw = A; VO.mv = null; VO.st = 100; VO.brk = 0; VO.up = -9; IN.codes.clear(); NZ.nextT = 1e9; };
    const zom = (kind, d) => { const z = spawnZombie(P.x + Math.cos(A) * d, P.y + Math.sin(A) * d, kind); z.roam = true; z.hp = z.max = 9000; return z; };
    o.ramp = [12, 18, 19, 21, 23, 26, 28.5, 29.5].map(h => +zdRamp((h % 24) * 60).toFixed(2)); { const z = { kind: 'walker', spd: 50 }; G.clock = 1380; o.night = [zdSpd(z), zdDmg(z)]; G.clock = 720; o.day = [zdSpd(z), zdDmg(z)]; G.clock = 1380; o.story = zdSpd({ kind: 'walker', spd: 50, story: true }); }
    // an outbreak late at night has the new kinds in it, all with more health
    calm(); { const n = {}; let hp = 0, all = 0; for (let k = 0; k < 40; k++) { zombies.length = 0; if (!nightOutbreak()) continue; for (const z of zombies) { n[z.kind] = (n[z.kind] || 0) + 1; all++; if (z.max > ZK[z.kind].hp * 1.3) hp++; } } o.kinds = n; o.hp = hp === all && all > 100; }
    // the hunter crouches, leaps and throws the player down; the guard turns it aside; stepping away makes it miss
    const leap = mode => { calm(); step(3); const z = zom('hunter', 70); z.leapCD = 0; z.tgt = P; let top = 0, pre = 0, far = 0, down = 0; const n0 = VO.n.parry, h0 = P.hp; step(130, () => { NZ.nextT = 1e9; if (z.lp && !z.lp.go) pre++; top = Math.max(top, z.z || 0); if (z.lp && z.lp.go) far = Math.max(far, 1); if (P.downT > 0) down = 1; if (mode === 'parry' && z.lp && z.voW < 0.2) IN.codes.add('NumpadDecimal'); if (mode === 'side' && z.lp && z.lp.go && z.voW < 0.45) { P.x += -Math.sin(A) * 1.4; P.y += Math.cos(A) * 1.4; } return !!(ZD.leaps && !z.lp && far); }); IN.codes.clear(); return { pre, top: +top.toFixed(1), hurt: +(h0 - P.hp).toFixed(1), down, par: VO.n.parry - n0, st: z.state, stun: z.stunT }; };
    o.hit = leap(''); ZD.leaps = 0; o.parry = leap('parry'); ZD.leaps = 0; o.miss = leap('side');
    // the howler calls the others
    calm(); step(2); { const far = zom('walker', 140), h = zom('howler', 90); h.tgt = P; h.howCD = 0; h.called = false; const n = zombies.length; step(3); o.howl = [h.how > 0, far.rageT > 4, far.tgt === P, zombies.length - n]; const s0 = zdSpd(far); far.rageT = 0; o.rage = s0 / zdSpd(far); }
    // head lamps dazzle
    calm(); { const v = makeVehicle('sedan', P.x, P.y, A, {}); v.driver = 'player'; P.car = v; LAMPK.mode = 'high'; const a = zom('walker', 180), b = zom('walker', 60); b.x = P.x - Math.cos(A) * 60; b.y = P.y - Math.sin(A) * 60; R3.night = 1; zdTick(D); o.lamp = [a.blindT > 0, !(b.blindT > 0)]; LAMPK.mode = 'low'; a.blindT = 0; zdTick(D); o.low = !(a.blindT > 0); LAMPK.mode = 'auto'; P.car = null; }
    // crouching hides; ordinary pay and that of the new kinds
    calm(); { const s = zdSense(); P.crouch = true; o.sneak = zdSense() / s; P.crouch = false; o.pay = [zdPay({ kind: 'walker' }, 5000), zdPay({ kind: 'hunter' }, 5000)]; }
    // the blood moon every fourth night, the reward at dawn
    G.day = 3; G.clock = 1300; ZD.night = -1; zdTick(D); o.blood = ZD.blood; o.pay2 = zdPay({ kind: 'walker' }, 5000); ZD.red = 1; render(); o.sky = R3.zen[0] > R3.zen[2] * 1.5; ZD.kills = 5; { const m = G.money; G.clockLock = 0; G.clock = 360; zdTick(D); o.dawn = G.money - m; } G.day = 4; G.clock = 1300; zdTick(D); o.plain = ZD.blood; G.clockLock = 1380;
    calm(); for (const k of ['hunter', 'howler']) { const z = zom(k, 30); if (k === 'howler') z.how = 1; else z.lp = { p: 0.7, go: true, v: 0 }; } for (let i = 0; i < 3; i++) render(); o.nan = [P.x, P.hp].every(Number.isFinite); return o;
  }).catch(e => ({ fail: String(e && e.stack || e).slice(0, 700) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  c.check('càng khuya càng mạnh, ban ngày và cốt truyện như cũ', r.ramp[0] === 0 && r.ramp[2] < 0.3 && r.ramp[4] === 1 && r.ramp[5] === 1 && r.ramp[7] === 0 && r.night[0] > 60 && r.night[1] > 11 && r.day[0] === 50 && r.day[1] === 9 && r.story === 50, [r.ramp, r.night, r.day, r.story]);
  c.check('đàn zombie khuya có loại săn đêm và loại hú, máu nhiều hơn', r.kinds.hunter > 5 && r.kinds.howler > 2 && r.kinds.walker > 60 && r.hp, r.kinds);
  c.check('săn đêm: thu mình rồi nhảy vồ, quật ngã', r.hit.pre > 20 && r.hit.top > 8 && r.hit.hurt > 10 && r.hit.down === 1, r.hit);
  c.check('đỡ đúng lúc thì hất ra, né sang bên thì nó vồ hụt', r.parry.par === 1 && r.parry.hurt === 0 && r.parry.st === 'stun' && r.miss.hurt === 0 && r.miss.st === 'stun', [r.parry, r.miss]);
  c.check('loại hú gọi bầy: con ở xa chạy tới', r.howl[0] && r.howl[1] && r.howl[2] && r.rage > 1.2, [r.howl, r.rage]);
  c.check('đèn pha làm zombie chói mắt', r.lamp[0] && r.lamp[1] && r.low, [r.lamp, r.low]);
  c.check('ngồi thì khó bị thấy; hạ loại mới được nhiều tiền hơn', r.sneak === 0.5 && r.pay[1] > r.pay[0], [r.sneak, r.pay]);
  c.check('đêm thứ tư là đêm trăng máu: trời đỏ, tiền gấp đôi, sáng có thưởng', r.blood && r.pay2 === 10000 && r.sky && r.dawn > 70000 && !r.plain && r.nan, [r.blood, r.pay2, r.sky, r.dawn, r.plain]);
  c.done(g.errors); await g.browser.close();
})();
