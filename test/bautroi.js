// The sky (6zzn-bautroi.js): balloon, paraglider, cable car over the bay, album from above
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('bautroi'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = {}, D = 1 / 60, step = (n, f) => { for (let i = 0; i < n; i++) { update(D, D); if (f && f(i) === true) return i; } return n; };
    G.state = 'play'; setStars(0); clearGangs(); GANG.spawnT = GANG.clashT = 9999; BIKERS.on = false; TET.on = false; CHEAT.god = false; G.clockLock = 480; WEATHER.lock = 'clear'; G.mission = null; STORY.noLead = true; G.money = 1e8;
    const put = (x, y, z) => { P.x = x; P.y = y; P.ez = z || 0; P._ef = -9; P.vx = P.vy = 0; P.downT = 0; P.hp = PLAYER_HP; cam.x = x; cam.y = y; }, ok = () => P.ez > 300 ? Math.abs(elevTop(P.x, P.y) - P.ez) < 3 || Math.abs(heightAt(P.x, P.y) - P.ez) < 9 : !solidAt(P.x, P.y) && !circAt(P.x, P.y, 6) && (seaD(P.x, P.y) < 0 || P.ez > 5);
    // steering: the stick is asked for in the camera's frame, so press the wished forward/right directly
    let want = [0, 0]; const fly = (m, f) => { const t0 = m.tick; m.tick = (dt, c) => { want = f(m) || [0, 0]; const a = CAM.yaw; t0(dt, { mx: Math.cos(a) * want[0] - Math.sin(a) * want[1], my: Math.sin(a) * want[0] + Math.cos(a) * want[1] }); }; };
    const D2 = DEO.plaza, spots = [[...AER_PAD, 0], [48, 9334, 0], [58, 9059, 0], [-2566, 9984, AER_TOP], [AER_K[0] - 5, AER_K[1] - 44, AER_TOP], [AER_K[0], AER_K[1] + 44, AER_TOP], [3450, D2.y + 62, D2.h]];
    o.spots = spots.map(s => { put(...s); step(4); return [aerAt(), ok(), Math.round(P.ez)]; });
    // the cable keeps clear of rocks, roofs and boats' masts; the cars follow each other
    o.cable = 1e9; for (let s = 200; s < AER_L - 260; s += 12) for (const w of [15, -15]) { const q = aerCable(s, w); const h = Math.max(0, heightAt(q.x, q.y)); if (Math.hypot(q.x - AER_CAB[1][0], q.y - AER_CAB[1][1]) > 30 && Math.hypot(q.x - AER_CAB[2][0], q.y - AER_CAB[2][1]) > 40) o.cable = Math.min(o.cable, q.z - 46 - h); }
    // up in the balloon, over the bay and down again on land
    put(...AER_PAD); step(3); const m0 = G.money; aerAction(); let b = MGM.on; o.fee = m0 - G.money; o.wait = [b && b.k]; let top = 0; b.a = -0.9; fly(b, m => m.z < 260 && !m._t ? [1, 0] : (m._t = 1, [-1, 0])); step(60 * 90, () => { top = Math.max(top, b.z); return b._t && b.down; }); o.sight = AER.k > 0 || top; b.a = b.a; o.bal = [top | 0, dist(b.x, b.y, ...AER_PAD) | 0, b.down]; mgHit(); step(5); o.balOut = [!MGM.on, ok(), P.ez | 0];
    step(400); o.fog = AER.k;
    // jump out of it with the glider
    put(...AER_PAD); step(3); aerAction(); b = MGM.on; b.z = 300; step(20); mgHit(); const gl0 = MGM.on; o.jump = [gl0 && gl0.k, gl0 && gl0.z > 290];
    // a glide with a pilot that aims at the next gate, then at the target, and brakes at the end
    const pilot = (m, T) => fly(m, q => { const nx = AER.rings.find(R => R.on && (R.x - q.x) * Math.cos(R.a) + (R.y - q.y) * Math.sin(R.a) > -10), t = nx || { x: T[0], y: T[1] }, e = wrapAng(Math.atan2(t.y - q.y, t.x - q.x) - q.a), h = q.z - Math.max(0, heightAt(q.x, q.y)); return [h < 24 && !nx ? -1 : nx ? q.z > nx.z + 18 ? 0.6 : 0 : h > 12 + dist(q.x, q.y, ...T) * 0.1 ? 1 : 0, clamp(e * 2.5, -1, 1)]; });
    if (gl0) { pilot(gl0, AER_TGT); o.t0 = step(60 * 120, () => MGM.on !== gl0); step(3); o.jl = [ok(), P.ez | 0, P.hp > 0]; }
    const run = (x, y, z, T) => { put(x, y, z); step(4); const k = aerAt(); aerAction(); const m = MGM.on; if (!m) return [k]; pilot(m, T); let low = 1e9, sea = 0; const t = step(60 * 150, i => { if (MGM.on !== m) return true; if (i > 60 && AER.rings.some(R => R.on)) low = Math.min(low, m.z - Math.max(0, heightAt(m.x, m.y))); if (i % 60 === 0) (o.log = o.log || []).push([m.x | 0, m.y | 0, m.z | 0, m.got, heightAt(m.x, m.y) | 0]); }); step(3); return [k, m.got, t / 60 | 0, low | 0, Math.round(dist(m.x, m.y, ...T)), ok(), P.hp / PLAYER_HP]; };
    o.fromK = run(AER_K[0] - 5, AER_K[1] - 44, AER_TOP, AER_TGT); o.best = [AER.best, AER.ringAll]; const lg = o.log.slice(-14); o.fromD = run(3450, D2.y + 62, D2.h, [3500, -1500]); o.log = lg;
    // wherever one comes down, one stands somewhere sensible
    let bad = [], rnd = mulberry32(5); for (let i = 0; i < 60; i++) { const x = -8000 + rnd() * 20000, y = -9000 + rnd() * 21000; put(100, 9200); step(1); aerGlide(x, y, 40, rnd() * 6, null); const m = MGM.on; m.z = Math.max(0, heightAt(x, y)) + 1; m.vs = -20; step(1, () => MGM.on !== m); if (MGM.on === m) step(9000, () => MGM.on !== m); step(2); if (MGM.on || !ok()) bad.push([x | 0, y | 0, P.x | 0, P.y | 0, !!MGM.on, solidAt(P.x, P.y), !!circAt(P.x, P.y, 6), seaD(P.x, P.y) | 0, P.ez | 0, heightAt(P.x, P.y) | 0]); if (MGM.on) mgEnd(); } o.bad = bad;
    // by cable to the top, a walk there, and back
    put(48, 9334); step(4); aerAction(); let m = MGM.on; o.up = [m && m.k, step(60 * 110, () => MGM.on !== m) / 60 | 0]; step(10); o.top = [P.ez | 0, ok(), dist(P.x, P.y, ...AER_K) | 0]; let mn = 1e9; for (let k = 0; k < 8; k++) { put(AER_K[0], AER_K[1], AER_TOP); step(1); step(140, () => { P.x += Math.cos(k * 0.785) * 1.2; P.y += Math.sin(k * 0.785) * 1.2; mn = Math.min(mn, P.ez); }); } o.edge = mn;
    put(-2566, 9984, AER_TOP); step(4); aerAction(); m = MGM.on; const t1 = step(60 * 110, () => MGM.on !== m); step(5); o.back = [m && m.k, t1 / 60 | 0, P.ez | 0, ok(), dist(P.x, P.y, 62, 9300) | 0]; mgHit(); put(-2566, 9984, AER_TOP); step(4); aerAction(); m = MGM.on; step(60 * 20); mgEnd(); step(3); o.esc = [ok(), P.ez | 0];
    // leaving a ride by Esc in the open, storm, the album once
    AER.see = {}; AER.all = false; const m1 = G.money; for (const q of AER_SEE) { aerGlide(q[1], q[2], 400 + heightAt(q[1], q[2]), 0, null); step(40); mgEnd(); } o.album = [aerSeen(), AER.all, G.money - m1];
    WEATHER.kind = 'storm'; put(...AER_PAD); const m2 = G.money; aerBalloon(); aerRide('A'); o.storm = [!MGM.on, G.money === m2]; WEATHER.kind = 'clear';
    const sv = JSON.parse(JSON.stringify(saveData())); aerRestore(null); o.s0 = [aerSeen(), AER.all]; aerRestore(sv.aer); o.s1 = [aerSeen(), AER.all, AER.land > 0]; aerRestore({ s: 'x', b: 'q', n: -4 }); o.s2 = [aerSeen(), AER.best, AER.land]; put(AER_K[0], AER_K[1], 0); aerRestore(sv.aer); step(3); o.saved = [ok(), P.ez | 0];
    o.trees = trees.length + palms.length; o.boat = boatHit(AER_CAB[2][0], AER_CAB[2][1], 8).pen > 0; put(0, 9200); step(60); updateCamera(D); render(); drawBigMap(); G.clockLock = 1300; step(3); aerGlide(-600, 9400, 300, 0, null); step(60); render(); o.gl = gl.getError(); const t = performance.now(); for (let i = 0; i < 30; i++) drawBauTroi(); o.ms = (performance.now() - t) / 30; mgEnd(); return o;
  });
  c.check('every place has its key and can be stood on', r.spots.map(s => s[0]).join() === 'bal,capA,ve,capB,duK,ong,duD' && r.spots.every(s => s[1]), r.spots);
  c.check('the cars clear rocks, decks and roofs', r.cable > 8, r.cable);
  c.check('balloon: up, across, down on land', r.fee === 100000 && r.bal[0] > 250 && r.bal[1] > 300 && r.bal[2] && r.balOut.every((v, i) => i === 2 ? v < 3 : v), [r.fee, r.bal, r.balOut]);
  c.check('the far sight goes away on the ground', r.fog === 0, r.fog);
  c.check('jumping out of the balloon with the glider', r.jump[0] === 'du' && r.jump[1] && r.jl[0] && r.jl[2], [r.jump, r.t0, r.jl]);
  c.check('from the summit through all eight gates onto the target', r.fromK[0] === 'duK' && r.fromK[1] === 8 && r.fromK[4] < 46 && r.fromK[5] && r.best[0] > 0 && r.best[1] >= 1, [r.fromK, r.best]);
  c.check('from the pass through all eight gates, clear of the slope', r.fromD[0] === 'duD' && r.fromD[1] === 8 && r.fromD[3] > 5 && r.fromD[5] && r.fromD[6] > 0.7, r.fromD[1] === 8 ? r.fromD : [r.fromD, r.log]);
  c.check('sixty landings anywhere: always a place to stand', r.bad.length === 0, r.bad);
  c.check('cable car up, a walk on the terrace, nobody falls', r.up[0] === 'cap' && r.up[1] < 90 && r.top[0] === 352 && r.top[1] && r.edge > 351, [r.up, r.top, r.edge]);
  c.check('cable car back to the shore, and out by Esc', r.back[0] === 'cap' && r.back[1] < 90 && r.back[2] < 3 && r.back[3] && r.back[4] < 40 && r.esc[0], [r.back, r.esc]);
  c.check('album: ten views, one prize', r.album[0] === 10 && r.album[1] && r.album[2] === 800000, r.album);
  c.check('no flying in a storm, nothing paid', r.storm.every(Boolean), r.storm);
  c.check('saved, old and broken saves load, never left in the sea', r.s0.join() === '0,false' && r.s1.join() === '10,true,true' && r.s2.join() === '0,0,0' && r.saved[0], [r.s0, r.s1, r.s2, r.saved]);
  c.check('trees elsewhere stay, boats keep off the tower', r.trees > 300 && r.boat, [r.trees, r.boat]);
  c.check('drawn without errors, cheaply', r.gl === 0 && r.ms < 6 && !g.errors.length, [r.gl, r.ms, g.errors]);
  c.done(g.errors); await g.browser.close();
})();
