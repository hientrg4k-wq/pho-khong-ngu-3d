// Bare-handed fighting (6zzs-vothuat.js): the chain of blows, the guard, the parry and the throw, enemies winding up and guarding
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('vothuat'), g = await openGame({ width: 420, height: 280 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { setStars(0); peds.length = 0; update(D, D); updateCamera(D); if (i % 6 === 0) render(); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; CAM.locked = true; G.clockLock = 1380; NZ.enabled = true; spawnerTick = nightZombiesUpdate = () => {};
    const calm = () => { zombies.length = 0; gangers.length = 0; vehicles.length = 0; P.hp = PLAYER_HP; P.downT = 0; P.fpT = 0; P.car = null; P.vx = P.vy = P.fpx = P.fpy = 0; P.weapon = 'fist'; P.fireCD = 0; P.x = X; P.y = Y; VO.mv = null; VO.st = 100; VO.brk = 0; VO.step = 0; VO.last = -9; VO.ctr = null; VO.up = -9; key('NumpadDecimal', 0); key('Numpad0', 0); step(8); VO.up = -9; }, key = (k, on) => on ? IN.codes.add(k) : IN.codes.delete(k);
    P.x = 60; P.y = 9130; P._ef = -9; P.ez = 0; cam.x = P.x; cam.y = P.y; let X = P.x, Y = P.y, A = 0; for (let k = 0; k < 24; k++) { const t = k / 24 * TAU; let ok = true; for (let d = 8; d < 120; d += 6) if (solidAt(P.x + Math.cos(t) * d, P.y + Math.sin(t) * d, true)) ok = false; if (ok) { A = t; break; } } CAM.yaw = A; CAM.pitch = 0.1;
    const zom = (kind, hp, d) => { const z = spawnZombie(P.x + Math.cos(A) * d, P.y + Math.sin(A) * d, kind); z.hp = z.max = hp; z.atkCD = 0; return z; };
    // the chain: four different blows, the kick hurts most and throws them back
    calm(); { const z = zom('walker', 9000, 15), seen = [], dm = []; let hp = z.hp; key('Numpad0', 1); step(150, () => { const m = VO.mv; if (m && m !== o._m) { o._m = m; seen.push(m.k); } z.x = P.x + Math.cos(A) * 15; z.y = P.y + Math.sin(A) * 15; z.atkCD = 9; z.vx = z.vy = 0; if (z.hp < hp - 0.5) { dm.push(Math.round(hp - z.hp)); hp = z.hp; } P.hp = PLAYER_HP; return seen.length > 4; }); key('Numpad0', 0); delete o._m; o.chain = [seen.slice(0, 5), dm.slice(0, 4)]; }
    // the enemy's blow: seen coming, blocked, parried
    const fight = mode => { calm(); const z = zom('walker', 9000, 13); let wind = 0, t0 = -1; P.hp = PLAYER_HP; z.atkCD = 0; const h0 = P.hp; let par = 0; if (mode === 'hold') key('NumpadDecimal', 1);
      const n0 = [VO.n.block, VO.n.parry], n = step(110, () => { CAM.yaw = A; z.x = P.x + Math.cos(A) * 13; z.y = P.y + Math.sin(A) * 13; if (z.voW > 0) { wind++; if (mode === 'late' && z.voW < 0.2) key('NumpadDecimal', 1); } if (VO.n.parry > n0[1]) par = 1; return P.hp < h0 - 0.1 || VO.n.block > n0[0] || !!par; });
      return { wind, hurt: +(h0 - P.hp).toFixed(1), block: VO.n.block - n0[0], par, st: Math.round(VO.st), stun: z.state === 'stun', ctr: VO.ctr === z, z }; };
    { const a = fight(''), b = fight('hold'), d = fight('late'); o.open = [a.wind, a.hurt]; o.hold = [b.block, b.hurt, b.st]; o.late = [d.par, d.hurt, d.stun, d.ctr];
      // the punch after a parry throws them
      key('NumpadDecimal', 0); step(2); const h = d.z.hp; key('Numpad0', 1); step(3); key('Numpad0', 0); o.thr = VO.mv && VO.mv.k; step(40); o.thrDmg = Math.round(h - d.z.hp); }
    // tired arms: the guard breaks
    calm(); key('NumpadDecimal', 1); step(30); { let n = 0; while (!(VO.brk > 0) && n < 40) { P.fpx = P.fpy = 0; voTake(12, P.aim, null); n++; } o.brk = [n, VO.on]; step(20); o.off = VO.on; step(90); o.again = VO.on; } key('NumpadDecimal', 0);
    // from behind the guard does nothing; guarding walks slowly
    calm(); key('NumpadDecimal', 1); step(30); o.behind = voTake(12, P.aim + Math.PI, null); o.slow = voSlow(); key('NumpadDecimal', 0); step(20); o.fast = voSlow();
    // a ganger under a chain guards now and then: punches do little, the kick breaks it
    calm(); { P.aim = A; const e = makeAlly('gang', P.x + Math.cos(A) * 14, P.y + Math.sin(A) * 14, { shirt: '#333', pants: '#222', skin: '#d9a07a', hair: '#111' }); e.crew = { gang: 0, members: [e], hostile: true }; e.hp = e.max = 1000; gangers.push(e); e.voG = G.t + 9; const h0 = e.hp; voLand({ k: 'cross', M: VO_MV.cross }); const h1 = e.hp; voLand({ k: 'kick', M: VO_MV.kick }); o.eg = [+(h0 - h1).toFixed(1), +(h1 - e.hp).toFixed(1), e.voG > G.t]; e.voW = 0.2; e.voK = 'hook'; e.tgt = P; e.voG = 0; const v = voOf(e); o.pose = v && v.k; e.voW = 0; }
    calm(); o.btn = !!document.getElementById('bDo'); P.weapon = 'pistol'; P.ammo.pistol = 20; hudUpdate(D); o.hidGun = document.getElementById('bDo').hidden; P.weapon = 'fist'; hudUpdate(D); o.hidFist = document.getElementById('bDo').hidden;
    // a passer-by staggers from one punch, stays up (test/danhlai.js has the rest)
    { const p = spawnPedFree(P.x + Math.cos(A) * 13, P.y + Math.sin(A) * 13); p.x = P.x + Math.cos(A) * 13; p.y = P.y + Math.sin(A) * 13; p.state = 'walk'; P.aim = A; if (!peds.includes(p)) peds.push(p); voLand({ k: 'jab', M: VO_MV.jab }); o.ped = p.state; }
    for (const k of Object.keys(VO_MV)) for (const p of [0, 0.5, 1]) { VO.mv = { k, t: VO_MV[k].T * p, M: VO_MV[k], hit: true }; VO.g = 1; render(); } VO.mv = null; o.nan = [P.x, P.y, P.aim, P.hp].every(Number.isFinite); return o;
  }).catch(e => ({ fail: String(e && e.stack || e).slice(0, 700) }));
  if (r.fail) { c.check('chạy được', false, r.fail); c.done(g.errors); await g.browser.close(); return; }
  c.check('bấm liên tiếp ra chuỗi: đấm thẳng, đấm chéo, móc, đá; đá đau nhất', r.chain[0].slice(0, 5).join() === 'jab,cross,hook,kick,jab' && r.chain[1].length >= 4 && r.chain[1][3] > r.chain[1][0] * 1.7, r.chain);
  c.check('kẻ địch vung tay lấy đà trước khi đánh', r.open[0] >= 15 && r.open[1] > 2, r.open);
  c.check('giơ tay đỡ: gần như không đau, tay mỏi dần', r.hold[0] === 1 && r.hold[1] > 0 && r.hold[1] < r.open[1] * 0.3 && r.hold[2] < 95, r.hold);
  c.check('đỡ đúng nhịp: không mất máu, địch choáng', r.late[0] === 1 && r.late[1] === 0 && r.late[2] && r.late[3], r.late);
  c.check('đánh ngay sau đó là quật ngã, đau gấp mấy lần', r.thr === 'throw' && r.thrDmg > r.chain[1][3], [r.thr, r.thrDmg, r.chain[1]]);
  c.check('đỡ mãi thì vỡ thế, nghỉ một lúc mới đỡ lại được', r.brk[0] > 2 && r.brk[0] < 12 && !r.brk[1] && !r.off && r.again, [r.brk, r.off, r.again]);
  c.check('bị đánh từ sau lưng thì không đỡ được; đang đỡ thì đi chậm', r.behind === 12 && r.slow < 1 && r.fast === 1, [r.behind, r.slow, r.fast]);
  c.check('địch cũng biết đỡ, cú đá phá thế', r.eg[0] < 3 && r.eg[1] > 10 && !r.eg[2] && r.pose === 'hook', [r.eg, r.pose]);
  c.check('nút ĐỠ trên điện thoại chỉ hiện khi không cầm súng', r.btn && r.hidGun && !r.hidFist, [r.btn, r.hidGun, r.hidFist]);
  c.check('người đi đường không ngã ngay sau một đấm', r.ped !== 'down' && r.nan, r.ped);
  c.done(g.errors); await g.browser.close();
})();
