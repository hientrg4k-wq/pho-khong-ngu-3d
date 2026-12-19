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
  await g.browser.close(); c.done(g.errors);
})();
