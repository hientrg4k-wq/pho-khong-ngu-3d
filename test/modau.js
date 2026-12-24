// The opening (6zzx-modau.js): film, fight, escape by car, Chú Sáu's shop, then the journey; also skipping and leaving in the middle.
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('modau'); const g = await openGame({ modau: true }), p = g.page;
  const step = (n, f) => p.evaluate(([n, f]) => { const h = f ? new Function('return ' + f)() : null; for (let i = 0; i < n; i++) { if (h && h(i)) break; update(1 / 30, 1 / 30); updateCamera(1 / 30); hudUpdate(1 / 30); } }, [n, f && f.toString()]);
  const st = () => p.evaluate(() => ({ st: G.mission && G.mission.stage, nv: G.mission && G.mission.nv, cut: CUT.on, hp: P.hp | 0, money: G.money, md: HT.md, free: HT.free, left: G.mission ? mdLeft(G.mission) : -1, k: G.mission && G.mission.k, box: !!HT.el && !HT.el.hidden, bar: document.getElementById('mprog') ? !document.getElementById('mprog').hidden : null }));
  let s = await st(); c.check('ván mới mở bằng cảnh phim', s.nv === 0 && s.st === 'phim' && s.cut && s.md === 1 && !s.free, s);
  await p.evaluate(() => cutEnd()); await step(20); s = await st(); c.check('bỏ qua phim: ba người đòi nợ đánh', s.st === 'danh' && s.left === 3 && s.money === 20000 && !s.box && s.bar, s);
  await step(600); s = await st(); c.check('đứng im bị đánh cũng không chết', s.hp > 100 && s.st === 'danh', s);
  // a real fight with the fists
  await step(2400, i => { const m = G.mission; if (m.stage !== 'danh') return true; const t = m.crew.members.filter(e => !gangBeaten(e)).sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0]; if (!t) return; P.weapon = 'fist'; P.aimYaw = P.a = Math.atan2(t.y - P.y, t.x - P.x); if (dist(t.x, t.y, P.x, P.y) > 20) { P.x += Math.cos(P.a) * 3; P.y += Math.sin(P.a) * 3; } else if (i % 14 === 0) voPunch(); });
  s = await st(); c.check('đấm gục hết thì sang bước lên xe', s.st === 'xe', s);
  await p.evaluate(() => { const v = G.mission.car; P.x = v.x + 12; P.y = v.y + 20; tryAction(); }); await step(200, () => G.mission.stage === 'chay'); s = await st();
  const cars = await p.evaluate(() => G.mission.cars.length); c.check('lên xe: hai xe đen đuổi', s.st === 'chay' && cars === 2, { s, cars });
  // led straight to the shop from the first moment; the police stop the black cars once most of the way is behind
  const way = await p.evaluate(() => { for (let i = 0; i < 3; i++) update(1 / 30, 1 / 30); const m = G.mission, S = STORY_SHOP(), v = P.car, a = { x: v.x, y: v.y }, out = [], T = missionTarget(), to = Math.round(dist(T.x, T.y, S.x, S.y)); for (const f of [0.35, 0.7]) { const n = nodes[nearestNodeClear(lerp(a.x, S.x, f), lerp(a.y, S.y, f))]; v.x = n.x; v.y = n.y; v.vx = v.vy = 0; for (let i = 0; i < 12; i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); } out.push(m.k + m.stage); } return { out, to, d0: Math.round(m.d0) }; });
  s = await st(); c.check('dẫn thẳng tới tiệm Chú Sáu, không qua mốc nào', s.st === 'tiem' && way.to === 0 && way.out[0] === '1chay', { way, st: s.st });
  await p.evaluate(() => { const m = G.mission, W = STORY_SHOP(), v = P.car; v.x = W.x + 30; v.y = W.y; v.vx = v.vy = v.vf = v.speed = 0; }); await step(60, () => CUT.on);
  const sau = await p.evaluate(() => ({ on: CUT.on, sau: STORY.actors.map(e => [e.name, dist(e.x, e.y, P.x, P.y) | 0, e.state]) })); c.check('cảnh gặp Chú Sáu, Chú Sáu đứng cạnh', sau.on && sau.sau.length === 1 && sau.sau[0][1] < 40, sau);
  await step(1600, () => !CUT.on); await p.evaluate(() => { window.saved = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => (localStorage.getItem(k) || '').includes('"ht"'))) || 'null'); }); s = await st();
  const e = await p.evaluate(() => ({ clk: G.clock | 0, lock: G.clockLock, own: vehicles.filter(v => v.owned).length, ok: HT.ok.modau, now: htNow() && htNow().id, w: P.weapon, sv: window.saved && window.saved.ht && window.saved.ht.md, mis: !!G.mission }));
  e.mis = !!e.mis; c.check('hết mở đầu: sáng hôm sau, 70.000₫, có xe, hành trình bắt đầu', s.md === 2 && s.money === 70000 && !e.mis && e.lock === null && e.clk > 380 && e.clk < 420 && e.own >= 1 && e.ok === 1 && e.now === 'viec1' && e.sv === 2, { s, e });
  await step(5); c.check('ô hành trình hiện ra', (await st()).box);
  // skipping from the pause menu
  const again = await p.evaluate(() => { mdBoot(true); const b = [...document.querySelectorAll('#choiceScreen button')]; const n = b.length; if (n) b[0].click(); return { n, st: G.state }; }); c.check('chơi từ đầu lần hai: hỏi xem lại hay bỏ qua', again.n === 2 && again.st === 'play', again); await step(5);
  await p.evaluate(() => { if (CUT.on) cutEnd(); update(1 / 30, 1 / 30); openPause(); document.getElementById('pStory').click(); }); const has = await p.evaluate(() => !!document.getElementById('mdSkip'));
  await p.evaluate(() => document.getElementById('mdSkip').click()); await step(10); s = await st(); c.check('nút BỎ QUA MỞ ĐẦU', has && s.md === 2 && s.money === 70000 && s.nv === null, { has, s });
  // leaving in the middle and coming back
  await p.evaluate(() => { localStorage.removeItem('pkn-md'); mdBoot(true); cutEnd(); }); await step(30); await p.evaluate(() => { save(); mdBoot(false); }); await step(10); s = await st(); c.check('thoát giữa chừng rồi CHƠI: vào lại mở đầu', s.nv === 0 && s.md === 1, s);
  c.done(g.errors); await g.browser.close();
})();
