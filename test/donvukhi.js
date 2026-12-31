// Đòn riêng của vũ khí cận chiến (6zzs3-donvukhi.js): tầm ngắn lại, đi hết chuỗi, vung tới nơi mới trúng, đòn cuối mạnh,
// choáng, rung đất, xoay người, băng đảng cũng có dáng đòn, đổi vũ khí hay ngã giữa đòn thì thôi.
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('donvukhi'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); HQ.guard = false; clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; G.clockLock = 22 * 60; NZ.nextT = 1e9; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; CAM.locked = true;
    let best = null; for (const r of regions.filter(r => r.in && (r.type === 'stadium' || r.type === 'park' || r.type === 'parking'))) for (let i = 0; i < 30; i++) { const x = r.in.x0 + 40 + Math.random() * (r.in.x1 - r.in.x0 - 80), y = r.in.y0 + 40 + Math.random() * (r.in.y1 - r.in.y0 - 80); let ok = !best; for (let a = 0; a < TAU && ok; a += 0.5) for (let d = 0; d <= 90 && ok; d += 10) if (solidAt(x + Math.cos(a) * d, y + Math.sin(a) * d) || circAt(x + Math.cos(a) * d, y + Math.sin(a) * d, 8)) ok = false; if (ok) best = [x, y]; }
    const [X, Y] = best || [2831, 3672]; o.at = [Math.round(X), Math.round(Y), !!best]; const clean = () => { peds.length = zombies.length = cops.length = gangers.length = raiders.length = mates.length = 0; vehicles.length = 0; setStars(0); P.x = cam.x = X; P.y = cam.y = Y; P.vx = P.vy = 0; P.hp = PLAYER_HP; P.downT = P.fpT = 0; P.fireCD = 0; P.a = P.aim = 0; DV.b = null; DV.last = -9; VO.ctr = null; FIGHTPHYS.falls = 0; };
    const ca = computeAim; computeAim = () => 0;
    const hold = (n, f) => { IN.codes.add('Numpad0'); const k = step(n, f); IN.codes.delete('Numpad0'); return k; };
    const foe = (d, a = 0) => { const z = spawnZombie(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 'walker'); z.hp = z.max = 90000; return z; };
    for (const k of BLADES) P.ammo[k] = Infinity;
    o.sets = BLADES.filter(k => !DV_SET[k] || DV_SET[k].length < 3); o.reach = BLADES.map(k => WEAP[k].reach);
    // the whole chain by holding the button; the time between the press and the first hit; damage per second
    o.chain = {}; o.delay = {}; o.dps = {};
    for (const k of BLADES) {
      clean(); P.weapon = k; step(2); const z = foe(15), seen = []; let last = null, first = -1; const h0 = z.hp;
      hold(240, i => { z.x = P.x + 15; z.y = P.y; z.vx = z.vy = 0; z.state = 'stun'; z.stunT = 9; if (DV.b && DV.b !== last) { last = DV.b; seen.push(DV_SET[k].indexOf(last.m)); } if (first < 0 && z.hp < h0) first = i; P.hp = PLAYER_HP; });
      o.chain[k] = seen; o.delay[k] = first; o.dps[k] = Math.round((h0 - z.hp) / 4);
    }
    // how far a blow reaches: someone just inside, someone well outside (as far as it went before)
    o.far = {}; for (const k of BLADES) { const at = d => { clean(); P.weapon = k; step(2); const z = foe(d), h = z.hp; hold(4); step(60, () => { z.x = X + d; z.y = Y; z.vx = z.vy = 0; z.state = 'stun'; z.stunT = 9; }); return z.hp < h; }; o.far[k] = [at(WEAP[k].reach + 3), at({ sword: 55, spear: 72, pigknife: 82 }[k] || 55)]; }
    // the last blows: stun, quake, all round
    const one = (k, n, put) => { clean(); P.weapon = k; step(2); const L = put(); DV.step = n; DV.k = k; DV.last = G.t; L.forEach(z => { z.state = 'chase'; }); const h = L.map(z => z.hp); hold(3); let st = 0; step(90, () => { st = Math.max(st, ...L.map(z => z.state === 'stun' ? z.stunT : 0)); }); return { hit: L.map((z, i) => z.hp < h[i]), st: +st.toFixed(2), moved: L.map(z => Math.round(Math.hypot(z.x - P.x, z.y - P.y))) }; };
    o.pan = one('pan', 2, () => [foe(14)]); o.pipe = one('pipe', 2, () => [foe(14)]);
    o.spin = one('hammer', 2, () => [foe(14), foe(14, Math.PI), foe(14, 1.6)]); o.twirl = one('nunchaku', 3, () => [foe(14), foe(14, Math.PI)]);
    { let n = 0; const f = fpPush; fpPush = (e, x, y) => { if (e !== P) n++; return f(e, x, y); }; o.quake = one('hammer', 1, () => [foe(14), foe(26, 1.2), foe(26, -1.2)]); fpPush = f; o.quake.push = n; }
    // a passer-by: the light blow does not floor them, the last blow of the bat does
    const ped = (k, n) => { clean(); P.weapon = k; step(2); const p = spawnPedFree(X + 15, Y); p.x = X + 15; p.y = Y; p.pers = 'calm'; DV.step = n; DV.k = k; DV.last = G.t; hold(3); step(40); const s = p.state; setStars(0); return s; }; o.ped = [ped('nunchaku', 0), ped('bat', 2)];
    // broken off by a change of weapon and by falling
    clean(); P.weapon = 'hammer'; step(2); const z = foe(14), h = z.hp; hold(2); P.weapon = 'fist'; step(60); o.cut = [z.hp === h, DV.b === null, P.swingT <= 0];
    clean(); P.weapon = 'hammer'; step(2); const z2 = foe(14), h2 = z2.hp; hold(2); P.downT = 1; step(30); o.cut2 = [z2.hp === h2, DV.b === null]; P.downT = 0;
    // a gang member with a blade shows a blow of that weapon and hurts the player at the new distance
    clean(); setStars(0); const crew = spawnCrew(X + 60, Y, GANG_DEFS[0], 1), e = crew && crew.members[0]; if (e) { while (gangers.length > 1) gangers.pop(); crew.members.length = 1; e.weapon = 'sword'; crew.hate = 99; e.state = 'fight'; e.tgt = P; let mv = null, d = 0, hurt = 0; step(500, () => { P.x = X; P.y = Y; e.tgt = P; e.state = 'fight'; crew.hate = 99; const q = dvOf(e); if (q.mv && q.swing > 0) mv = DV_SET.sword.indexOf(q.mv); if (P.hp < PLAYER_HP) { hurt = 1; d = Math.round(dist(e.x, e.y, P.x, P.y)); P.hp = PLAYER_HP; return true; } }); o.gang = [mv, hurt, d]; } else o.gang = null;
    // every blow draws, in both views
    clean(); o.err = []; for (const mode of [0, 3]) { CAM.mode = mode; for (const k of BLADES) { P.weapon = k; for (const m of DV_SET[k]) for (const t of [0.1, 0.3, 0.5]) { DV.b = { m, w: WEAP[k], k, T: 0.6, h: 0.25, i: 9, t, M: { h: 0.25 } }; try { updateCamera(D); render(); } catch (x) { o.err.push(k + ' ' + x.message); } } } } CAM.mode = 0; DV.b = null; o.gl = gl.getError();
    computeAim = ca; o.nan = [P.x, P.y, P.hp].every(Number.isFinite); return o;
  }).catch(e => ({ fail: String(e.stack || e).slice(0, 800) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  c.check('11 vũ khí, loại nào cũng có từ ba đòn riêng', !r.sets.length && r.reach.length === 11, r.sets);
  c.check('tầm đánh ngắn lại: 15 đến 32 (trước 24 đến 56)', Math.max(...r.reach) <= 32 && Math.min(...r.reach) >= 14, r.reach);
  c.check('giữ nút đánh thì đi hết chuỗi theo thứ tự', Object.values(r.chain).every(a => a.length >= 3 && a.every((v, i) => v === (i ? (a[i - 1] + 1) % (Math.max(...a) + 1) : 0)) && Math.max(...a) >= 2), r.chain);
  c.check('vung tới nơi mới trúng: 4 đến 24 khung sau khi bấm', Object.values(r.delay).every(v => v >= 4 && v <= 24), r.delay);
  c.check('đứng trong tầm thì trúng, đứng xa thì hụt', Object.values(r.far).every(a => a[0] && !a[1]), r.far);
  c.check('chảo úp đầu, tuýp bổ đầu làm choáng', r.pan.st > 0.9 && r.pipe.st > 0.7, [r.pan, r.pipe]);
  c.check('búa xoay vòng trúng cả người đứng sau, côn múa cũng vậy', r.spin.hit.every(Boolean) && r.twirl.hit.every(Boolean), [r.spin, r.twirl]);
  c.check('búa nện rung đất, người đứng cạnh mất thăng bằng', r.quake.hit[0] && r.quake.push >= 3, r.quake);
  c.check('người đi đường: đòn nhẹ chưa ngã, gậy vụt hết sức thì ngã', r.ped[0] !== 'down' && r.ped[1] === 'down', r.ped);
  c.check('đổi vũ khí hoặc ngã giữa đòn thì đòn dừng', r.cut.every(Boolean) && r.cut2.every(Boolean), [r.cut, r.cut2]);
  c.check('người của băng cầm kiếm có dáng đòn riêng và đánh trúng ở tầm mới', r.gang && r.gang[0] !== null && r.gang[1] === 1 && r.gang[2] <= 26, r.gang);
  c.check('vẽ đủ mọi đòn ở hai góc nhìn, không lỗi', !r.err.length && r.gl === 0 && r.nan, r.err);
  console.log('sát thương mỗi giây:', JSON.stringify(r.dps));
  c.done(g.errors); await g.browser.close();
})();
