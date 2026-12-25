// Giọng nói NPC: dữ liệu tiếng, giải mã, mỗi loại người một giọng (nam, nữ, già, trẻ…), Trẻ Trâu hú hét, cốt truyện.
// Lượt nói khi đông người: test/luotnoi.js
// Run: npm run build && node test/voice.js
const { openGame, checker } = require('./lib');
(async () => {
  const c = checker('voice');
  const g = await openGame({ width: 800, height: 480 });
  const r = await g.page.evaluate(async () => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {}; if (!AU.ctx) audioInit(); AU.on = true;
    res.n = Object.keys(VOX_DATA).length; res.ctx = !!AU.ctx;
    // mọi câu SAY / PSAY đều có tiếng; câu nói chung trên phố có đủ giọng nam, nữ, già, trẻ
    const miss = []; for (const S of [SAY, PSAY, { c: CSGT_SAY, h: VOX_HOWL, m: [MK_GOSSIP, MK_MEET, Object.values(MK_HAGGLE)].flat(3) }]) for (const k in S) for (const t of S[k]) if (!voxKey('M', t) && !VOX_DATA['H|' + t]) miss.push(t);
    for (const k of ['scared', 'angry', 'hello', 'chatA', 'chatB']) for (const t of PSAY[k]) for (const g of 'MNFDOB') if (!VOX_DATA[g + '|' + t]) miss.push(g + ' ' + t);
    res.miss = miss.slice(0, 5); res.missN = miss.length;
    res.trash = SAY.gangYou.includes('Mày biết bố mày là ai không?') && SAY.gangYou_0.includes('Mày biết bố mày là ai không?');
    // giải mã một câu
    const kk = 'G|Mày biết bố mày là ai không?', b = await voxBuf(kk), og = await AU.ctx.decodeAudioData(voxOgg(voxPackets(VOX_DATA[kk][1])).buffer), rms = B => { const d = B.getChannelData(0); let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / d.length); };
    res.dec = [VOX_DATA[kk][0], b ? +b.duration.toFixed(2) : 0, +og.duration.toFixed(2), b ? +rms(b).toFixed(3) : 0, +rms(og).toFixed(3), VOX.ogg];
    // mỗi loại người một giọng, và giữ nguyên giọng đó
    const vk = (look, o) => { const e = Object.assign({ x: cam.x + 20, y: cam.y, look }, o); return [voxKind(e), voxKind(e), voxRate(e) === voxRate(e)]; };
    res.kinds = { trai: vk({ rpn: 'nathan' }), chu: vk({ rpn: 'tuan' }), gai: vk({ rpn: 'sophia' }), co: vk({ rpn: 'claudia' }), ong: vk({ rpn: 'tuan', hair: '#e6e6e6' }), ba: vk({ rpn: 'claudia', hair: '#cfcfcf' }), be: vk({ rpn: 'nathan', kid: true }),
      bang: vk({ rpn: 'eric' }, { kind: 'gang', crew: { def: {} } }), tt: vk({ rpn: 'nathan' }, { kind: 'gang', crew: { def: { biker: true } } }), ca: vk({ rpn: 'eric' }, { kind: 'police' }), me: [voxKind(P), voxKind(P), true] };
    const ks = new Set(); for (let i = 0; i < 60; i++) ks.add(voxKind({ look: makeLook() })); res.variety = ks.size;
    // người đi đường nói: có tiếng
    voxHush();
    const e = { x: cam.x + 20, y: cam.y, look: { rpn: 'sophia' } };
    res.fem = voxFem(e); res.pedLen = voxEnt(e, 'Cứu với!', 'M'); res.act1 = VOX.live.length; res.key = VOX.live[0] && VOX.live[0].key; voxHush();
    const far = { x: cam.x + 2000, y: cam.y }; res.far = voxEnt(far, 'Cứu với!', 'M');
    // Trẻ Trâu đi lượn hú hét
    voxHush(); G.clockLock = 23 * 60; step(2); clearBikers(); clearGangs(); for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== P.car) removeVehicle(k); peds.length = 0; P.x = 4 * CELL + 30; P.y = 4 * CELL + 200; cam.x = P.x; cam.y = P.y;
    let p = null; for (let k = 0; k < 20 && !p; k++) p = spawnPack(P.x, P.y, 300, 900, true); res.pack = !!p;
    if (p) { for (const v of p.bikes) { v.vf = 150; } cam.x = p.bikes[0].x; cam.y = p.bikes[0].y; let howls = 0; const said = []; for (let i = 0; i < 300; i++) { voxTick(1 / 30); if (VOX.live.some(q => q.lop === 'hu')) { howls++; voxHush(); } } res.howls = howls;
      res.bubble = p.bikes.some(v => v.riders.some(e => VOX_HOWL.includes(e.say))); }
    // cốt truyện
    const sk = Object.keys(VOX_DATA).find(k => k.startsWith('S:Chú Sáu|')); const [who, text] = sk.slice(2).split('|');
    STORY.subs.length = 0; STORY.sub = null; storySay(who, text, 1); storySubsTick(0.01); res.storyT = +STORY.subT.toFixed(2); res.storyLen = VOX_DATA[sk][0];
    await new Promise(r => setTimeout(r, 300)); step(30);
    // kêu đau
    voxHush();
    res.painN = Object.keys(VOX_DATA).filter(k => VOX_PAIN.hit.some(t => k.endsWith('|' + t))).length;
    const ge = { x: cam.x + 10, y: cam.y, kind: 'gang', crew: { def: {} } }; res.hurt1 = voxHurt(ge, 'down'); res.hurt2 = voxHurt(ge, 'down');
    // nút GIỌNG NÓI: to → vừa → nhỏ → tắt → to
    const lv = []; for (let i = 0; i < 4; i++) { document.getElementById('pVox').click(); lv.push(document.getElementById('pVox').textContent + ':' + VOX.vol + ':' + VOX.on); }
    res.lv = lv; res.offPlay = 0; voxSetLevel('tat'); res.offPlay = voxEnt({ x: cam.x, y: cam.y }, 'Cứu với!', 'M'); voxSetLevel('to');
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
  c.check('có dữ liệu tiếng (>2500 câu)', r.n > 2500, 'n=' + r.n);
  c.check('mọi câu thoại NPC đều có tiếng', r.missN === 0, r.miss.join(' / '));
  c.check('câu chửi băng đảng đã trộn vào', r.trash);
  c.check('giải mã được (WebM), đúng độ dài, có tiếng', r.dec[1] > 0.5 && Math.abs(r.dec[1] - r.dec[0]) < 0.1 && r.dec[3] > 0.03 && !r.dec[5], r.dec.join());
  c.check('kiểu dự phòng (Ogg) cũng giải mã được', Math.abs(r.dec[2] - r.dec[0]) < 0.1 && Math.abs(r.dec[4] - r.dec[3]) < 0.01, r.dec.join());
  const K = r.kinds, one = (k, s) => s.includes(K[k][0]) && K[k][0] === K[k][1] && K[k][2];
  c.check('nam trẻ, nam đứng tuổi, nữ trẻ, nữ đứng tuổi: bốn giọng', one('trai', 'M') && one('chu', 'N') && one('gai', 'F') && one('co', 'D'), JSON.stringify(K));
  c.check('ông cụ, bà cụ, trẻ con có giọng riêng', one('ong', 'O') && one('ba', 'B') && one('be', 'K'), JSON.stringify(K));
  c.check('băng đảng, Trẻ Trâu, công an, người chơi có giọng riêng', one('bang', 'GA') && one('tt', 'YX') && one('ca', 'CN') && one('me', 'P'), JSON.stringify(K));
  c.check('người qua đường có nhiều giọng khác nhau', r.variety >= 4, 'n=' + r.variety);
  c.check('người mẫu nữ dùng giọng nữ', r.fem && /^[FD]\|/.test(r.key), r.key);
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
