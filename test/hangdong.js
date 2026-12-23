// The cave of the golden turtle (6zzl-hangdong.js): walls and floor, the riddle, the traps, the treasure and the stone ball
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('hangdong'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = false; G.clockLock = 700; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; o.trees = [trees.length > 300, CACTI.length > 5, PINES.length > 20, !CACTI.some(q => cvClear(q.x, q.y))];
    const put = (x, y) => { P.x = x; P.y = y; P._ef = -9; P.vx = P.vy = 0; P.downT = 0; P.hp = PLAYER_HP; CV.hurt = 0; cam.x = x; cam.y = y; }, F = D * 60;
    // every room can be reached on foot, round the closed doors; rock cannot be entered
    const S = 8, key = (i, j) => i * 1000 + j, seen = new Set(), q = [[Math.round((8350 - 7960) / S), 0]], free = (x, y) => (cvD(x, y) > 7 || y < 7430) && !circAt(x, y, 6) && !solidAt(x, y) && !CV_DOOR.some(d => { const a = x - d[0], b = y - d[1]; return Math.abs(a * 0.189 + b * 0.982) < 10 && Math.abs(a * 0.982 - b * 0.189) < 44; });
    while (q.length) { const [i, j] = q.pop(), k = key(i, j); if (seen.has(k)) continue; const x = 7960 + i * S, y = 7424 + j * S; if (x < 7960 || x > 9340 || y < 7424 || y > 8640 || !free(x, y) || y < 7430 && Math.abs(x - 8350) > 24) continue; seen.add(k); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    const reach = p => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (seen.has(key(Math.round((p[0] - 7960) / S) + i, Math.round((p[1] - 7424) / S) + j))) return true; return false; };
    o.reach = [...CV_BIA, ...CV_GEM, CV_CHEST, [8700, 8362], ...CV_ST.map(s => [s[3], s[4]])].map(reach); o.rock = [solidAt(8800, 7650), solidAt(8400, 8080), solidAt(8350, 7600)].map(Boolean);
    put(8350, 7560); step(40); o.in = [CV.in, CV.seen, P.ez]; P.x = 8300; step(30); o.wall = cvD(P.x, P.y); put(8612, 7950); step(3, () => { P.y += 2; }); step(30, () => { P.y += 1.5; }); o.door = P.y; put(8350, 7300); step(10); o.out = [CV.in, P.ez];
    // the light inside, no camera in the rock
    put(8550, 7900); step(90, () => { updateCamera(1 / 60); }); render(); o.k = CV.k; o.eye = cvD(CAM.eye[0], CAM.eye[2]);
    // the river pushes, the stones carry
    put(8150, 8090); step(20); o.riv = [P.ez, dist(P.x, P.y, 8150, 8090)]; put(...CV_STONE[1]); step(5); o.stone = P.ez;
    // traps
    put(8385, 8268); const h0 = P.hp; step(90); o.drop = h0 - P.hp; put(8545, 8322); const h1 = P.hp; step(60); o.dart = h1 - P.hp; put(CV_LOG[0][0], CV_LOG[0][1]); const h2 = P.hp; step(240, () => { P.x = CV_LOG[0][0]; P.y = CV_LOG[0][1]; P.downT = 0; return P.hp < h2; }); o.log = h2 - P.hp;
    // steles, then the statues: a wrong one starts over, the right order opens the altar
    o.bia = CV_BIA.map(p => { put(p[0], p[1] - 9); step(2); const a = cvAt(); cvAction(); return a && a.k; }); o.read = CV.read.length; const turn = i => { const s = CV_ST[i]; put(s[3], s[4] + 14); step(2); const a = cvAt(); cvAction(); return a && a.k === 'linh' && a.i === i; };
    o.t = [turn(CV.ord[0]), CV.seq.length]; const m0 = P.hp; turn(CV.ord[3]); o.bad = [CV.seq.length, m0 - P.hp > 0, CV.open]; CV.ord.forEach(i => turn(i)); o.open = CV.open;
    // the treasure: the ball rolls, running out through the opened passage pays
    put(8700, 8364); step(2); o.an = cvAt() && cvAt().k; cvAction(); o.run = !!CV.run; const m1 = G.money, way = [[8655, 8215], [8635, 8080], [8612, 7965], [8590, 7900]]; let w = 0, gap = 1e9; step(60 * 14, () => { const t = way[w]; if (!CV.run || !t) return true; const d = dist(P.x, P.y, t[0], t[1]); if (d < 8) w++; else { P.x += (t[0] - P.x) / d * 1.05; P.y += (t[1] - P.y) / d * 1.05; } if (CV.run && CV.run.t > 2.3) gap = Math.min(gap, dist(P.x, P.y, CV.run.x, CV.run.y)); }); o.won = [G.money - m1, CV.found, Math.round(gap)];
    // standing in its way costs a piece of it
    CV.run = { t: 3, x: 8655, y: 8215, a: 0, r: 0, v: 20, i: 1 }; put(8640, 8110); const m2 = G.money; step(60 * 9, () => { P.vx = P.vy = 0; return !CV.run; }); o.lost = [G.money - m2, PLAYER_HP - P.hp > 0];
    // chest, crystals
    const m3 = G.money; put(CV_CHEST[0], CV_CHEST[1] + 11); step(2); cvAction(); o.chest = G.money - m3; const m4 = G.money; CV_GEM.forEach(p => { put(p[0], p[1]); step(1); cvAction(); }); o.gem = [G.money - m4, CV.gems, cvAt()];
    // saving; a new day sets it again
    const sv = JSON.parse(JSON.stringify(saveData())); cvRestore(null); o.s0 = [CV.found, CV.seen]; cvRestore(sv.cv); o.s1 = [CV.found, CV.seen, CV.gems]; cvRestore({ s: 'x', f: -3, g: null }); o.s2 = [CV.found, CV.seen, CV.gems]; put(8350, 7300); LH.day++; step(3); o.day = [CV.open, CV.tk, CV.gem.every(q => q)];
    put(8300, 8080); step(60); render(); drawBigMap(); o.gl = gl.getError(); let t = performance.now(); for (let i = 0; i < 40; i++) drawHangDong(); o.ms = (performance.now() - t) / 40; return o;
  });
  c.check('all steles, statues, crystals and the altar can be reached on foot', r.reach.every(Boolean), r.reach);
  c.check('solid rock outside the passages, the mouth is open', r.rock.join() === 'true,true,false', r.rock);
  c.check('walking in: found once, standing on the cave floor, out again on the ground', r.in[0] && r.in[1] === 1 && Math.abs(r.in[2] - 8) < 0.2 && !r.out[0] && r.out[1] < 1, [r.in, r.out]);
  c.check('walls and stone doors hold the player', r.wall > 5 && r.door < 7958, [r.wall, r.door]);
  c.check('dark inside at noon, camera not in the rock', r.k > 0.9 && r.eye > 0, [r.k, r.eye]);
  c.check('the river pushes along, stepping stones stand above it', r.riv[0] < 4 && r.riv[1] > 3 && r.stone > 8, [r.riv, r.stone]);
  c.check('falling stone, arrows and swinging log hurt', r.drop > 0 && r.dart > 0 && r.log > 0, [r.drop, r.dart, r.log]);
  c.check('four steles tell the order', r.bia.join() === 'bia,bia,bia,bia' && r.read === 4, r.bia);
  c.check('wrong statue starts over, the right order opens the altar', r.t[0] && r.t[1] === 1 && r.bad[0] === 0 && r.bad[1] && !r.bad[2] && r.open, [r.t, r.bad, r.open]);
  c.check('taking the seal sets the ball rolling, running out pays', r.an === 'an' && r.run && r.won[0] === 500000 && r.won[1] === 1 && r.won[2] > 21, [r.an, r.run, r.won]);
  c.check('the ball knocks down whoever waits', r.lost[0] === 60000 && r.lost[1], r.lost);
  c.check('chest and eight crystals', r.chest >= 60000 && r.gem[0] === 200000 && r.gem[1] === 8, [r.chest, r.gem]);
  c.check('saved, old and broken saves accepted, set again on a new day', r.s0.join() === '0,0' && r.s1.join() === '1,1,8' && r.s2.join() === '0,0,0' && r.day.join() === 'false,false,true', [r.s0, r.s1, r.s2, r.day]);
  c.check('no graphics error, drawing is cheap', r.gl === 0 && r.ms < 3, [r.gl, r.ms]);
  c.check('trees kept elsewhere, none in the mountain', r.trees.every(Boolean), r.trees);
  c.done(g.errors); await g.browser.close();
})();
