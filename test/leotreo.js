// climbing (6zzv-leotreo.js): up a house wall, over the roofs, the crate, down again, falls, fences, shots
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('leotreo'), g = await openGame({ width: 640, height: 360 }), pg = g.page;
  const r = await pg.evaluate(() => {
    const o = {}, run = (n, inp) => { for (let i = 0; i < n; i++) { Object.assign(IN, inp || {}); G.t += 1 / 60; if (P.active && !P.car) playerFoot(1 / 60, Object.assign({ mx: 0, my: 0 }, window.ctl || {})); elevUpdate(1 / 60); leoTick(1 / 60); } };
    G.state = 'play'; CUT.on = null; P.active = true; peds.length = 0; zombies.length = 0; cops.length = 0; for (const v of vehicles) if (v !== P.car) { v.x += 1e5; } P.hp = PLAYER_HP;
    const cr = leoCrates(); o.n = cr.length;
    // whole: roofs all the way, no gap between two houses to fall into
    const street = (k, whole) => { const q = cr[k]; for (let a = 0; a < 6.2; a += Math.PI / 4) { let p = q.z, bad = false; const ca = Math.cos(a), sa = Math.sin(a); for (let d = 4; d < 260; d += 2) { const f = leoTop(q.x + ca * d, q.y + sa * d); if (Math.abs(p - f) > LEO_MAX) { bad = true; break; } p = f; const x = q.x + ca * (d + 9), y = q.y + sa * (d + 9); if (whole && f < 1 && leoTop(x, y) >= 1) { bad = true; break; } if (f < 1 && !solidAt(x, y) && !solidAt(x + ca * 6, y + sa * 6) && leoTop(x, y) < 1) return [x, y, a + Math.PI]; } } return null; };
    o.reach = cr.filter((q, k) => street(k)).length;
    // ---- up to a crate
    let k = -1, st = null; for (let i = 0; i < cr.length && k < 0; i++) { st = street(i, true); if (st) k = i; } const q = cr[k];
    const face = () => { P.a = Math.atan2(q.y - P.y, q.x - P.x); };
    P.x = st[0]; P.y = st[1]; P.ez = 0; P.z = 0; P.vx = P.vy = 0; face(); window.ctl = {}; const m0 = G.money, v0 = CHE.m.reduce((a, b) => a + b, 0); let most = 0, up = 0;
    for (let s = 0; s < 70 && LEO.got[q.id] === undefined; s++) {
      face(); const d = [Math.cos(P.a), Math.sin(P.a)]; window.ctl = { mx: d[0], my: d[1], jump: false }; run(14); const w = LEO.on ? leoWall(d[0], d[1]) : leoWall(d[0], d[1]);
      if (w && w[1] <= LEO_MAX) { P.jumpHeld = false; window.ctl.jump = true; run(1); window.ctl.jump = false; if (LEO.cl) up++; for (let i = 0; i < 600 && LEO.cl; i++) run(1); } most = Math.max(most, P.ez);
    }
    o.up = up; o.most = Math.round(most); o.z = Math.round(q.z); o.on = LEO.on; o.got = LEO.got[q.id] === leoToday(); o.cash = G.money > m0; o.mat = CHE.m.reduce((a, b) => a + b, 0) > v0; o.again = leoFull(q);
    // ---- up there: out of reach of a zombie, shots go down to the street
    window.ctl = {}; run(20); const hp = P.hp; o.safe = leoHigh() && voHurt(40, 0, { x: P.x, y: P.y }) === false && P.hp === hp;
    // ---- a wall too high stops, the roof's edge lets go
    let hi = null; for (const h of KH.all) { if (hi || !h.o.vn || h.top < LEO_MAX + 40) continue; for (let d = 8; d < 90; d += 2) { const x = h.x + h.f[0] * d, y = h.z + h.f[1] * d; if (!solidAt(x, y) && leoTop(x, y) < 1) { for (let e = 2; e < 16; e += 2) if (leoTop(x - h.f[0] * e, y - h.f[1] * e) > LEO_MAX + 10) { hi = [x, y, -h.f[0], -h.f[1]]; break; } break; } } }
    const keep = [P.x, P.y, P.ez]; leoOff(); P.x = hi[0]; P.y = hi[1]; P.ez = 0; P.a = 0; o.tall = leoTry({ mx: hi[2], my: hi[3] }) === false && !LEO.on;
    // ---- climbing down
    P.x = keep[0]; P.y = keep[1]; P.ez = keep[2]; LEO.on = true; LEO.hi = P.ez; P.z = 0; let dn = 0;
    for (let s = 0; s < 60 && LEO.on; s++) { P.a = st[2] + Math.PI; if (leoDown()) { dn++; for (let i = 0; i < 900 && LEO.cl; i++) run(1); } else { window.ctl = { mx: Math.cos(P.a), my: Math.sin(P.a) }; run(8); if (P.z > 0) break; } }
    o.dn = dn; o.ground = !LEO.on && Math.abs(P.ez) < 1; o.free = !solidAt(P.x, P.y); o.hpDown = P.hp === hp;
    // ---- a fall from a roof hurts, and ends on the street
    window.ctl = {}; P.x = keep[0]; P.y = keep[1]; P.ez = keep[2]; LEO.on = true; LEO.hi = P.ez; P.armor = 0; P.hp = PLAYER_HP; P.x = st[0]; P.y = st[1]; const h0 = keep[2]; P.ez = 0; P.z = h0; LEO.hi = h0; run(200); o.fall = P.hp < PLAYER_HP - 10 && P.hp > 0 && !LEO.on; o.fell = Math.round(PLAYER_HP - P.hp); P.hp = PLAYER_HP; P.downT = 0;
    // ---- no walking into the air of a neighbour that stands higher
    let blk = true; for (let i = 0; i < cr.length; i++) { const e = cr[i]; for (let a = 0; a < 6.2; a += 0.8) { let w = 0; for (let d = 5; d < 90; d += 3) if (leoTop(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d) > e.z + 30) { w = d; break; } if (!w) continue; P.x = e.x; P.y = e.y; P.ez = e.z; P.z = P.vz = 0; P.vx = P.vy = 0; LEO.on = true; LEO.cl = null; LEO.hi = e.z; window.ctl = { mx: Math.cos(a), my: Math.sin(a) }; for (let s = 0; s < 260; s++) { run(1); if (leoTop(P.x, P.y) > P.ez + P.z + LEO_STEP + 1) blk = false; } P.hp = PLAYER_HP; P.downT = 0; } if (i > 5) break; } o.blk = blk; window.ctl = {}; leoOff();
    // ---- a fence
    let fen = null; for (const s of solids) { if (s.sight || s.hill || s.ob) continue; const w = s.x1 - s.x0, d = s.y1 - s.y0; if (d > 10 || w < 30 || w > 100) continue; const x = (s.x0 + s.x1) / 2; if ([-9, -16, 9, 16].every(e => { const y = e < 0 ? s.y0 + e : s.y1 + e; return !solidAt(x, y) && !circAt(x, y, 8) && leoTop(x, y) < 1; })) { fen = [x, s.y0 - 9, s.y1]; break; } }
    if (fen) { P.x = fen[0]; P.y = fen[1]; P.ez = 0; P.z = 0; P.a = Math.PI / 2; P.jumpHeld = false; window.ctl = { jump: true }; run(1); window.ctl = {}; run(90); o.fence = P.y > fen[2]; } else o.fence = 'không thấy rào';
    // ---- shooting from up there reaches the street below, not through the house
    P.x = keep[0]; P.y = keep[1]; P.ez = keep[2]; P.z = 0; LEO.on = true; LEO.hi = P.ez; const a = st[2] + Math.PI, tx = P.x + Math.cos(a) * 220, ty = P.y + Math.sin(a) * 220; AIMPT.x = tx; AIMPT.y = ty; AIMPT.h = -P.ez; const L = leoShot(P.x, P.y, Math.cos(a), Math.sin(a), 440, 'player'); o.ray = Math.round(L[1]);
    // ---- saves
    LEO.got = { 3: leoToday(), 5: 1 }; const sv = JSON.parse(JSON.stringify(leoSaveData())); leoRestore(sv); o.load = leoFull({ id: 5 }) && !leoFull({ id: 3 }) && !LEO.on; leoRestore(undefined); leoRestore({ got: { a: 1, 99: 5 } }); o.old = Object.keys(LEO.got).length === 0; P.ez = 0;
    return o;
  });
  const j = JSON.stringify(r);
  c.check('26 thùng trên mái, đều có đường leo lên', r.n === 26 && r.reach >= 24, j);
  c.check('leo tường lên mái tới thùng, nhận tiền và đồ chế', r.up > 0 && r.on && r.got && r.cash && r.mat && !r.again, r.up + ' lần leo · cao ' + r.most);
  c.check('trên mái zombie không với tới', r.safe);
  c.check('tường quá cao thì không leo được', r.tall);
  c.check('leo xuống tới đất, không mất máu, không kẹt trong nhà', r.dn > 0 && r.ground && r.free && r.hpDown, j);
  c.check('rơi từ mái xuống thì đau', r.fall, 'mất ' + r.fell);
  c.check('không đi xuyên vào nhà cao hơn', r.blk);
  c.check('nhảy qua rào thấp', r.fence === true, String(r.fence));
  c.check('đạn bắn từ mái xuống tới đường', r.ray > 20 && r.ray < 440, String(r.ray));
  c.check('lưu và tải lại đúng, file cũ và file lạ vẫn chạy', r.load && r.old);
  c.done(g.errors); await g.browser.close();
})();
