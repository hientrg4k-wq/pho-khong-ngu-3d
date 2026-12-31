// Passers-by take a few punches before they fall, and hit back (6zzs2-danhlai.js)
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('danhlai'), g = await openGame({ width: 480, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; G.clockLock = 660; WEATHER.lock = 'clear'; G.mission = null; if (P.car) exitCar(true); SE.wait = 9999; TAGS.back = 9999;
    P.x = 200; P.y = 9990; P.weapon = 'fist'; P.vx = P.vy = 0; const X = P.x, Y = P.y; step(3);
    const mk = pers => { peds.length = 0; vehicles.length = 0; P.x = X; P.y = Y; P.vx = P.vy = P.fpx = P.fpy = 0; P.hp = PLAYER_HP; P.aim = P.a = 0; P.downT = 0; const p = spawnPedFree(X + 13, Y); p.x = X + 13; p.y = Y; p.pers = pers; p.state = 'walk'; p.pace = 1; return p; };
    const hit = (p, k) => { P.aim = Math.atan2(p.y - P.y, p.x - P.x); voLand({ k, M: VO_MV[k] }); }, chain = ['jab', 'cross', 'hook', 'kick'];
    // one punch: nobody falls. How many until they do
    o.falls = {}; for (const pers of ['timid', 'calm', 'cheerful', 'grumpy', 'brave']) { const p = mk(pers); let n = 0; while (p.state !== 'down' && n < 12) { p.x = P.x + 13; p.y = P.y; hit(p, chain[n % 4]); n++; if (n === 1) o['one_' + pers] = p.state; } o.falls[pers] = n; }
    // the brave one hits back and the player loses health; the player's guard still works on them
    let p = mk('brave'); hit(p, 'jab'); o.foe = !!p.foe; const h0 = P.hp; let anim = 0, wind = 0; for (let i = 0; i < 300; i++) { step(1); if (p.voW > 0) wind++; const v = voOf(p); if (v && v.k) anim++; if (P.downT > 0) break; } o.back = [h0 - P.hp, anim, wind]; o.near = dist(p.x, p.y, P.x, P.y);
    // walks up to the player who steps away, gives up on one who runs off
    p = mk('grumpy'); hit(p, 'jab'); P.x -= 90; step(150); o.follow = dist(p.x, p.y, P.x, P.y); P.x -= 400; step(5); o.gaveUp = !p.foe && p.state !== 'down';
    // the timid runs away
    p = mk('timid'); hit(p, 'jab'); o.timid = [p.state, !!p.foe]; step(90); o.timidFar = dist(p.x, p.y, P.x, P.y);
    // a gun turned on them ends it; a passenger waiting for the taxi stays
    p = mk('brave'); hit(p, 'jab'); p.act = 'hands'; p.actT = 2; step(1); o.gun = !p.foe;
    p = mk('brave'); p.role = 'customer'; p.state = 'wait'; hit(p, 'jab'); step(60); o.cust = [p.state, !!p.foe, dist(p.x, p.y, P.x, P.y)];
    // never more than max at once
    p = mk('brave'); for (let i = 0; i < 8; i++) { const q = spawnPedFree(P.x + 12, P.y + (i - 4)); q.x = P.x + 12; q.y = P.y + (i - 4); q.pers = 'brave'; q.state = 'walk'; } hit(p, 'jab'); o.many = peds.filter(q => q.foe).length; o.max = GAME_CONFIG.pedFight.max;
    // a blade: down in a few cuts; a parry throws them
    p = mk('brave'); let n = 0; while (p.state !== 'down' && n < 9) { p.x = P.x + 13; p.y = P.y; meleeHit(P.x, P.y, 0, WEAP.sword || WEAP.machete, 'player'); n++; } o.blade = n;
    p = mk('brave'); VO.on = true; VO.t0 = G.t; P.aim = 0; const k = voTake(8, 0, p); VO.on = false; o.parry = [k, VO.ctr === p]; hit(p, 'jab'); voLand({ k: 'throw', M: VO_MV.throw, ctr: p }); o.thrown = p.state;
    step(5); render(); o.gl = gl.getError(); return o;
  });
  c.check('một cú đấm không làm ai ngã', ['timid', 'calm', 'cheerful', 'grumpy', 'brave'].every(k => r['one_' + k] !== 'down'), r);
  c.check('3–7 đòn mới ngã, người gan lì hơn người nhát', Object.values(r.falls).every(n => n >= 3 && n <= 7) && r.falls.brave > r.falls.timid, r.falls);
  c.check('người gan đánh lại, có vung tay, mình mất máu', r.foe && r.back[0] > 0 && r.back[1] > 5 && r.back[2] > 5, r.back);
  c.check('bám theo khi mình lùi, bỏ cuộc khi mình chạy xa', r.follow < 40 && r.gaveUp, [r.follow, r.gaveUp]);
  c.check('người nhát thì chạy', r.timid[0] === 'run' && !r.timid[1] && r.timidFar > 40, [r.timid, r.timidFar]);
  c.check('chĩa súng thì thôi; khách chờ xe đứng yên', r.gun && r.cust[0] === 'wait' && !r.cust[1] && r.cust[2] < 40, [r.gun, r.cust]);
  c.check('không quá đông người đánh cùng lúc', r.many === r.max, [r.many, r.max]);
  c.check('đao vài nhát là ngã; đỡ đẹp rồi quật ngã được', r.blade >= 1 && r.blade <= 5 && r.parry[0] === -1 && r.parry[1] && r.thrown === 'down', [r.blade, r.parry, r.thrown]);
  c.check('vẽ không lỗi', r.gl === 0, r.gl);
  await g.browser.close(); c.done(g.errors);
})();
