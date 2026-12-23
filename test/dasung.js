// Gun feel (6zzq-dasung.js): magazines and reloading, the kick of the view, the spread that opens, head and leg shots
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('dasung'), g = await openGame({ width: 500, height: 320 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); updateCamera(D); render(); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; CAM.locked = true; G.clockLock = 600;
    const calm = () => { setStars(0); peds.length = 0; zombies.length = 0; vehicles.filter(v => dist2(v.x, v.y, P.x, P.y) < 1e5).forEach(v => { v.x += 3000; }); P.hp = PLAYER_HP; P.downT = 0; P.car = null; P.vx = P.vy = 0; };
    P.x = 60; P.y = 9130; P._ef = -9; P.ez = 0; cam.x = P.x; cam.y = P.y; calm(); step(3); calm();
    let A = 0; for (let k = 0; k < 24; k++) { const t = k / 24 * TAU; let ok = true; for (let d = 8; d < 190; d += 6) if (solidAt(P.x + Math.cos(t) * d, P.y + Math.sin(t) * d, true)) ok = false; if (ok) { A = t; break; } } CAM.yaw = A; CAM.pitch = 0.1;
    const press = on => { for (const k of ['Numpad0', 'NumpadDecimal']) on ? IN.codes.add(k) : IN.codes.delete(k); }, hold = (k, n) => { P.weapon = k; P.fireCD = 0; sungReset(); press(true); step(n, () => { setStars(0); peds.length = 0; }); press(false); };
    // every gun has its numbers, every gun with a magazine can be emptied and fills again by itself
    o.tab = GUNS.filter(k => !SUNG_K[k] || !SUNG_N[WEAP[k].name]); o.emp = []; o.rel = [];
    for (const k of GUNS) { const K = SUNG_K[k]; if (!K.mag) continue; calm(); P.ammo[k] = K.mag * 3; P.weapon = k; sungReset(); P.fireCD = 0; const m0 = sungMag(k); SUNG.mag[k] = 1; press(true); step(40, () => { setStars(0); peds.length = 0; return P.ammo[k] < K.mag * 3; }); press(false); const re = !!SUNG.re; if (m0 !== K.mag || !re || sungMag(k) !== 0) o.emp.push([k, m0, re, sungMag(k)]); const n = step(400, () => !SUNG.re); if (sungMag(k) !== K.mag || P.ammo[k] !== K.mag * 3 - 1) o.rel.push([k, sungMag(k), P.ammo[k], n]); }
    // while reloading no shot; the key does it by hand; changing weapons stops it; the shotgun may stop early
    calm(); P.ammo.pistol = 40; P.weapon = 'pistol'; sungReset(); SUNG.mag.pistol = 5; sungKey(); const a0 = P.ammo.pistol; press(true); step(30); o.block = [!!SUNG.re, P.ammo.pistol - a0]; press(false); P.weapon = 'smg'; P.ammo.smg = 60; step(2); o.swap = [!SUNG.re, sungMag('pistol')];
    P.ammo.shotgun = 20; P.weapon = 'shotgun'; sungReset(); SUNG.mag.shotgun = 1; sungKey(); step(60); const s0 = P.ammo.shotgun; o.shell = sungMag('shotgun'); press(true); step(26); press(false); o.pump = s0 - P.ammo.shotgun; step(60);
    P.ammo.pistol = 3; sungReset(); o.few = sungMag('pistol'); P.ammo.pistol = 0; o.none = sungMag('pistol');
    // the view climbs and comes back; long bursts open the aim
    calm(); P.ammo.assault = Infinity; P.weapon = 'assault'; sungReset(); step(60); CAM.pitch = 0.1; CAM.yaw = A; const p0 = CAM.pitch; let top = p0, bl = 0; press(true); step(60, () => { peds.length = 0; top = Math.min(top, CAM.pitch); bl = Math.max(bl, SUNG.bloom); }); press(false); o.kick = p0 - top; o.bloom = [bl, sungSpr(WEAP.assault)]; step(110); o.back = [CAM.pitch - p0, wrapAng(CAM.yaw - A), SUNG.bloom]; o.first = sungSpr(WEAP.assault);
    // head, body, leg
    const shot = yr => { calm(); const z = spawnZombie(P.x + Math.cos(A) * 60, P.y + Math.sin(A) * 60, 'walker'); z.hp = 5000; AIMPT.ent = z; AIMPT.kind = 'zombie'; AIMPT.yr = yr; P.weapon = 'rifle'; applyHit({ kind: 'zombie', ent: z, x: z.x - Math.cos(A) * 8, y: z.y - Math.sin(A) * 8, t: 50 }, 40, Math.cos(A), Math.sin(A), 'player'); return [Math.round(5000 - z.hp), +z.stunT.toFixed(2), !!(G.hitMk && G.hitMk.head)]; };
    o.head = shot(16); o.body = shot(10); o.leg = shot(3); { const z = zombies[0]; z.hp = 10; AIMPT.yr = 16; applyHit({ kind: 'zombie', ent: z, x: z.x - Math.cos(A) * 8, y: z.y - Math.sin(A) * 8, t: 50 }, 40, Math.cos(A), Math.sin(A), 'player'); o.kill = [z.state, SUNG.stop > 0, sungSlow(0.01) < 1]; let n = 0; while (sungSlow(0.016) < 1 && n < 50) n++; o.stop = n; }
    // others' bullets know no heads
    { calm(); const z = spawnZombie(P.x + 60, P.y, 'walker'); z.hp = 5000; AIMPT.ent = z; AIMPT.yr = 16; applyHit({ kind: 'zombie', ent: z, x: z.x - 8, y: z.y, t: 50 }, 40, 1, 0, 'mate'); o.mate = Math.round(5000 - z.hp); }
    // from a car, the text, the save, the button
    calm(); P.ammo.pistol = 30; P.weapon = 'pistol'; sungReset(); o.txt = [sungAmmoText('pistol'), sungAmmoText('crossbow')]; hudUpdate(D); o.hud = document.getElementById('weapAmmo').textContent; { const s = JSON.parse(JSON.stringify(saveData())); o.save = s.weap.w === 'pistol' && !JSON.stringify(s).includes('"mag"'); }
    const e0 = SUNG.re; press(true); step(12); press(false); step(200); o.nan = [CAM.pitch, CAM.yaw, P.x, P.y].every(Number.isFinite); return o;
  }).catch(e => ({ fail: String(e).slice(0, 700) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  c.check('súng nào cũng có bảng giật; băng cạn thì tự nạp đầy, tổng đạn không đổi', !r.tab.length && !r.emp.length && !r.rel.length, [r.tab, r.emp, r.rel]);
  c.check('đang nạp thì không bắn, đổi súng thì thôi nạp', r.block[0] && r.block[1] === 0 && r.swap[0] && r.swap[1] === 5, [r.block, r.swap]);
  c.check('súng hoa cải nạp từng viên, bấm bắn là dừng nạp', r.shell >= 2 && r.shell <= 4 && r.pump >= 1, [r.shell, r.pump]);
  c.check('còn ít đạn thì băng chỉ có bấy nhiêu', r.few === 3 && r.none === 0, [r.few, r.none]);
  c.check('bắn liền tay: tâm nảy lên, rồi tự về chỗ cũ', r.kick > 0.012 && r.kick < 0.3 && Math.abs(r.back[0]) < 0.03 && Math.abs(r.back[1]) < 0.06, [r.kick, r.back]);
  c.check('bắn liền tay thì loe ra, nghỉ thì chụm lại', r.bloom[0] > 0.4 && r.bloom[1] > 1 && r.first < 0.62 && r.back[2] === 0, [r.bloom, r.first]);
  c.check('trúng đầu đau hơn gấp đôi, trúng chân thì khựng', r.head[0] === 96 && r.head[2] && r.body[0] === 40 && !r.body[2] && r.leg[0] === 32 && r.leg[1] >= 0.5 && r.mate === 40, [r.head, r.body, r.leg, r.mate]);
  c.check('hạ gục: hình khựng một nhịp rồi chạy tiếp', r.kill[0] === 'dead' && r.kill[1] && r.kill[2] && r.stop < 10, [r.kill, r.stop]);
  c.check('ô vũ khí ghi đạn trong băng / còn lại; bản lưu như cũ', r.txt[0] === '12 / 18' && r.hud === '12 / 18' && r.save && r.nan, [r.txt, r.hud, r.save]);
  c.done(g.errors); await g.browser.close();
})();
