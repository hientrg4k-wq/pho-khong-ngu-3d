// Giọng nói NPC: dữ liệu tiếng, giải mã, NPC nói thì có tiếng, nữ dùng giọng nữ, Trẻ Trâu hú hét, cốt truyện.
// Run: npm run build && node test/voice.js
const { openGame, checker } = require('./lib');
(async () => {
  const c = checker('voice');
  const g = await openGame({ width: 800, height: 480 });
  const r = await g.page.evaluate(async () => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {}; if (!AU.ctx) audioInit(); AU.on = true;
    res.n = Object.keys(VOX_DATA).length; res.ctx = !!AU.ctx;
    // mọi câu SAY / PSAY đều có tiếng
    const miss = []; for (const k in SAY) for (const t of SAY[k]) if (!['M', 'F', 'G', 'Y', 'C'].some(x => VOX_DATA[x + '|' + t])) miss.push(t);
    for (const k in PSAY) for (const t of PSAY[k]) if (!VOX_DATA['M|' + t] || !VOX_DATA['F|' + t]) miss.push(t);
    res.miss = miss.slice(0, 5); res.missN = miss.length;
    res.trash = SAY.gangYou.includes('Mày biết bố mày là ai không?') && SAY.gangYou_0.includes('Mày biết bố mày là ai không?');
    // giải mã một câu
    const b = await voxBuf('G|Mày biết bố mày là ai không?'); res.dec = b ? +b.duration.toFixed(2) : 0;
    // người đi đường nói: có tiếng
    VOX.act = 0; VOX.last.clear();
    const e = { x: cam.x + 20, y: cam.y, look: { sf: SFP.findIndex(m => m.fem && m.cat === 'civ') } };
    res.fem = voxFem(e); res.pedLen = voxEnt(e, 'Cứu với!', 'M'); res.act1 = VOX.act;
    const far = { x: cam.x + 2000, y: cam.y }; res.far = voxEnt(far, 'Cứu với!', 'M');
    // Trẻ Trâu đi lượn hú hét
    VOX.act = 0; VOX.last.clear(); G.clockLock = 23 * 60; step(2); clearBikers(); clearGangs(); for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k); peds.length = 0; P.x = 4 * CELL + 30; P.y = 4 * CELL + 200; cam.x = P.x; cam.y = P.y;
    let p = null; for (let k = 0; k < 20 && !p; k++) p = spawnPack(P.x, P.y, 300, 900, true); res.pack = !!p;
    if (p) { for (const v of p.bikes) { v.vf = 150; } cam.x = p.bikes[0].x; cam.y = p.bikes[0].y; let howls = 0; const said = []; for (let i = 0; i < 300; i++) { const a0 = VOX.act; voxTick(1 / 30); if (VOX.act > a0) { howls++; } VOX.last.clear(); VOX.act = 0; } res.howls = howls;
      res.bubble = p.bikes.some(v => v.riders.some(e => VOX_HOWL.includes(e.say))); }
    // cốt truyện
    const sk = Object.keys(VOX_DATA).find(k => k.startsWith('S:Chú Sáu|')); const [who, text] = sk.slice(2).split('|');
    STORY.subs.length = 0; STORY.sub = null; storySay(who, text, 1); storySubsTick(0.01); res.storyT = +STORY.subT.toFixed(2); res.storyLen = VOX_DATA[sk][0];
    await new Promise(r => setTimeout(r, 300)); step(30);
    // kêu đau
    VOX.act = 0; VOX.last.clear();
    res.painN = Object.keys(VOX_DATA).filter(k => VOX_PAIN.hit.some(t => k.endsWith('|' + t))).length;
    const ge = { x: cam.x + 10, y: cam.y, kind: 'gang', crew: { def: {} } }; res.hurt1 = voxHurt(ge, 'down'); res.hurt2 = voxHurt(ge, 'down');
    // nút GIỌNG NÓI: to → vừa → nhỏ → tắt → to
    const lv = []; for (let i = 0; i < 4; i++) { document.getElementById('pVox').click(); lv.push(document.getElementById('pVox').textContent + ':' + VOX.vol + ':' + VOX.on); }
    res.lv = lv; res.offPlay = 0; voxSetLevel('tat'); VOX.last.clear(); res.offPlay = voxEnt({ x: cam.x, y: cam.y }, 'Cứu với!', 'M'); voxSetLevel('to');
    // ô tô tông xe máy: người văng ra, xe đổ
    clearBikers(); clearGangs(); for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k); peds.length = 0;
    const R = nodes.find(n => !n.land && !n.xg) || nodes[0], X = R.x + 200, Y = R.y;
    P.x = X; P.y = Y + 120; cam.x = X; cam.y = Y;
    const m = makeVehicle('moto', X, Y, 0, { role: 'traffic' }); m.driver = 'ai'; m.passenger = { look: makeLook() };
    const car = makeVehicle('sedan', X - 50, Y, 0, { role: 'traffic' }); car.vx = 380; car.vf = 380; car.speed = 380;
    const t0 = G.motoThrows || 0; for (let i = 0; i < 40 && !m.fallen; i++) { collideVehicles(); car.x += car.vx / 60; }
    res.thrown = (G.motoThrows || 0) - t0; res.fallen = !!m.fallen; res.drv = m.driver;
    res.downPeds = peds.filter(q => q.state === 'down').length; res.flySp = Math.max(0, ...peds.map(q => Math.hypot(q.vx, q.vy)));
    step(20); res.slid = Math.max(0, ...peds.map(q => q.x - X));
    // Trẻ Trâu bị tông: văng xuống, nằm một lúc
    G.clockLock = 23 * 60; let pk = null; for (let k = 0; k < 20 && !pk; k++) pk = spawnPack(P.x, P.y, 300, 900, true); res.bpack = !!pk;
    if (pk) { const bv = pk.bikes[0], rs = bv.riders.slice(); const c2 = makeVehicle('sedan', bv.x - Math.cos(bv.a) * 50, bv.y - Math.sin(bv.a) * 50, bv.a, { role: 'traffic' });
      c2.vx = Math.cos(bv.a) * 400; c2.vy = Math.sin(bv.a) * 400; bv.vx = bv.vy = 0;
      for (let i = 0; i < 40 && !bv.fallen; i++) { collideVehicles(); c2.x += c2.vx / 60; c2.y += c2.vy / 60; }
      res.bfallen = !!bv.fallen; res.boff = rs.length > 0 && rs.every(e => !e.inCar); res.bknock = rs.some(e => e.knockT > 0 || e.state === 'down'); }
    return res;
  });
  console.log(JSON.stringify(r));
  c.check('có dữ liệu tiếng (>600 câu)', r.n > 600);
  c.check('mọi câu thoại NPC đều có tiếng', r.missN === 0, r.miss.join(' / '));
  c.check('câu chửi băng đảng đã trộn vào', r.trash);
  c.check('giải mã MP3 được', r.dec > 0.5);
  c.check('người mẫu nữ dùng giọng nữ', r.fem);
  c.check('người gần nói có tiếng', r.pedLen > 0 && r.act1 === 1);
  c.check('người ở xa thì im', r.far === 0);
  c.check('Trẻ Trâu đi lượn hú hét nhiều lần', r.pack && r.howls >= 4, 'howls=' + r.howls);
  c.check('tiếng hú hiện bóng thoại', r.bubble);
  c.check('phụ đề cốt truyện đợi đọc xong', r.storyT >= r.storyLen);
  c.check('có tiếng kêu đau cho các giọng', r.painN >= 20, 'n=' + r.painN);
  c.check('trúng đòn thì kêu, không kêu dồn dập', r.hurt1 > 0 && r.hurt2 === 0);
  c.check('nút GIỌNG NÓI đổi mức to/vừa/nhỏ/tắt', r.lv.join() === 'GIỌNG NÓI: VỪA:0.75:true,GIỌNG NÓI: NHỎ:0.4:true,GIỌNG NÓI: TẮT:0:false,GIỌNG NÓI: TO:1.15:true', r.lv.join());
  c.check('tắt giọng thì im', r.offPlay === 0);
  c.check('ô tô tông xe máy: người văng ra, xe đổ', r.thrown === 1 && r.fallen && !r.drv, JSON.stringify([r.thrown, r.fallen, r.drv]));
  c.check('người lái và người ngồi sau ngã văng đi', r.downPeds >= 2 && r.flySp > 150 && r.slid > 30, JSON.stringify([r.downPeds, r.flySp, r.slid]));
  c.check('Trẻ Trâu bị tông văng khỏi xe', r.bpack && r.bfallen && r.boff && r.bknock, JSON.stringify([r.bpack, r.bfallen, r.boff, r.bknock]));
  await g.browser.close(); c.done(g.errors);
})();
