// Băng đảng chất Việt (6zzf2-bangviet.js): góc chơi trong sân, cách ăn mặc, câu nói, xe, biển nghề; bị đánh thì bỏ chơi mà đánh lại
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('bangviet'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(() => {
    const o = { b: [], hit: [] }, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    G.state = 'play'; setStars(0); clearGangs(); GANG.clashT = 9999; TET.on = false; CHEAT.god = true; G.clockLock = 700; WEATHER.lock = 'clear'; if (P.car) exitCar(true); spawnerTick = () => {}; peds.length = vehicles.length = 0;
    for (const C of CB.list) {
      const q = C.gateIn; P.x = q.x; P.y = q.y; P._ef = -9; cam.x = P.x; cam.y = P.y; const s0 = BV.said; step(60 * 14); render();
      const M = gangers.filter(e => !e.gone && e.state !== 'down' && e.crew.hq === C.H && !e.crew.inn), at = M.filter(e => cbPose(e) && e.yd.bv), kinds = new Set(M.filter(e => !e.boss).map(e => JSON.stringify([e.look.ao && e.look.ao.toc, e.look.ao && e.look.ao.mu, e.look.ao && e.look.ao.kinh, e.look.ao && e.look.ao.mat, !!e.look.bare]))).size;
      o.b.push({ n: C.st.name, at: at.length, want: C.posts.filter(q => q.bv).length, kinds, said: BV.said - s0, uni: M.every(e => e.look.shirt === C.H.def.shirt || e.boss), wall: at.filter(e => !e.yd.sit && solidAt(e.x, e.y)).length, xe: C.v.map(v => v.model) });
    }
    // one of them is hit: nobody goes on playing
    const C = CB.list[2]; P.x = C.gateIn.x; P.y = C.gateIn.y; cam.x = P.x; cam.y = P.y; step(120); const e = gangers.find(e => e.yd && e.yd.bv && e.crew.hq === C.H); gangProvoke(e.crew); step(30);
    o.fight = [e.crew.hate > 0, e.crew.members.some(m => cbPose(m) || bvIdle(m))];
    // a crew on the street stands smoking, talking; a hired hand has a nickname of the gang
    clearGangs(); const s = offRoadNear(4 * CELL + 30, 4 * CELL + 60, 200, 16); P.x = s.x + 90; P.y = s.y; cam.x = P.x; cam.y = P.y; const k = spawnCrew(s.x, s.y, GANG_DEFS[1], 5); k.moveT = 1e9; o.idle = new Set(k.members.map(bvIdle)).size; k.hate = 5; o.idle2 = k.members.filter(m => bvIdle(m)).length;
    o.nick = BV_K.map((K, i) => new Set(K.nick).size === 8 && K.nghe.every(t => t.length <= 20)); o.over = VNX.over; step(5); render(); o.gl = gl.getError(); return o;
  });
  c.check('sân nào cũng có người ở góc chơi riêng, không ai kẹt', r.b.length === 4 && r.b.every(b => b.at >= Math.min(3, b.want) && !b.wall), r.b);
  c.check('cùng màu áo băng nhưng mỗi người mặc một kiểu', r.b.every(b => b.uni && b.kinds >= 2), r.b.map(b => [b.uni, b.kinds]));
  c.check('họ nói chuyện với nhau', r.b.every(b => b.said >= 1), r.b.map(b => b.said));
  c.check('xe trong sân đúng nghề: ba gác ở Hổ Vàng', r.b[2].xe.includes('moto_bg') && r.b.every(b => b.xe.length === 3), r.b.map(b => b.xe));
  c.check('bị đánh thì bỏ chơi, đánh lại', r.fight[0] && !r.fight[1], r.fight);
  c.check('nhóm đứng ngoài phố có việc làm, lúc căng thì thôi', r.idle >= 4 && !r.idle2, [r.idle, r.idle2]);
  c.check('biệt danh, biển nghề đủ và vừa chỗ', r.nick.every(Boolean) && !(r.over && r.over.length), [r.nick, r.over]);
  c.check('vẽ không lỗi', r.gl === 0, r.gl);
  await g.browser.close(); c.done(g.errors);
})();
