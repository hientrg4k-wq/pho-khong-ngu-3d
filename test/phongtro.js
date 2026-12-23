// The rented room (6zzz2-phongtro.js): where it is, walking in, what one does there, putting it right step by step.
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('phongtro'); const g = await openGame(), p = g.page;
  await p.evaluate(() => { window.STEP = n => { for (let i = 0; i < n; i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); } }; });
  const a = await p.evaluate(() => { const H = TRO.H; if (!H) return null; const S = STORY_SHOP(); return { d: Math.round(dist(H.x, H.y, S.x, S.y)), clear: !solidAt(H.at[0], H.at[1]) && !solidAt(H.gate[0], H.gate[1]) && !onRoadway(H.gate[0], H.gate[1]), cl: CL.V.includes(H), ped: H.peds.length }; });
  c.check('phòng ở gần tiệm Chú Sáu, có lối vào', a && a.d < 500 && a.clear && !a.cl && !a.ped, a);
  const w = await p.evaluate(() => { const H = TRO.H; G.stars = 0; P.x = H.gate[0]; P.y = H.gate[1]; const go = d => { const [x, y] = hmPt(H, 0, d); for (let i = 0; i < 200 && dist(P.x, P.y, x, y) > 4; i++) { const l = dist(P.x, P.y, x, y); P.x += (x - P.x) / l * 2; P.y += (y - P.y) / l * 2; pedCollideStatic(P, 6); STEP(1); } return dist(P.x, P.y, x, y); }; const r = { in: go(24) }; r.ins = HOMES.inside === H; r.hint = troHint(); r.out = go(-14); r.left = HOMES.inside === null; go(24); return r; });
  c.check('đi bộ vào ra được, có nút G', w.in < 5 && w.ins && /PHÒNG CỦA ANH/.test(w.hint) && w.out < 5 && w.left, w);
  const m = await p.evaluate(() => { troAction(); const r = { t: document.getElementById('choiceT').textContent, n: document.querySelectorAll('#choiceList button').length }; P.hp = 50; storyChoose(1); r.eat = P.hp; const s = HOMES.sleeps, k = G.clockLock; G.clockLock = null; troSleep(); G.clockLock = k; r.sl = HOMES.sleeps - s; r.hp = P.hp === PLAYER_HP; r.rest = TRO.rest; troAction(); storyChoose(2); r.shop = G.state; r.goods = [...document.querySelectorAll('#shopList button')].length; r.name = document.getElementById('shopName').textContent; document.getElementById('shopLeave').click(); r.back = G.state; troAction(); storyChoose(3); r.che = CHE.open; document.getElementById('shopLeave').click(); r.st = G.state; return r; });
  c.check('ngủ, nấu mì, tủ đồ (chỉ đồ đang có), chế đồ', m.t === 'PHÒNG ỌP ẸP' && m.n === 6 && m.eat > 50 && m.sl === 1 && m.hp && m.rest === 0 && m.shop === 'shop' && m.goods >= 1 && m.goods < 6 && m.name === 'TỦ ĐỒ' && m.back === 'play' && m.che && m.st === 'play', m);
  const f = await p.evaluate(() => { HT.free = false; HT.ch = 0; G.money = 100000; const r = { poor: troFix() }; G.money = 1e7; r.a = troFix(); r.lock = troFix(); r.lv = TRO.lv; HT.ch = 3; r.b = [troFix(), troFix(), troFix(), troFix()]; r.lv2 = TRO.lv; r.money = G.money; const x0 = SKL.xp; TRO.rest = 5; xpGain(100); r.xp = SKL.xp - x0; TRO.rest = 0; return r; });
  c.check('sửa phòng: đủ tiền, đúng chặng, tới bậc 5; ngủ ngon thì thêm kinh nghiệm', !f.poor && f.a && !f.lock && f.lv === 1 && f.b.join() === 'true,true,true,false' && f.lv2 === 4 && Math.abs(f.money - (1e7 - 150000 - 500000 - 1200000 - 3000000)) < 600000 && Math.round(f.xp) === 140, f);
  const dr = await p.evaluate(() => { const r = []; for (let l = 0; l < 5; l++) { TRO.lv = l; const k = troMesh(l); render(); r.push(!!IM[k] && IM[k].count !== undefined && !!IM[k + 'g']); } return r; });
  c.check('năm kiểu phòng đều vẽ được', dr.every(q => q), dr);
  const sv = await p.evaluate(() => { TRO.lv = 3; const s = troSaveData(); troRestore(s); const a = TRO.lv; troRestore({ lv: 77 }); const b = TRO.lv; troRestore(undefined); return [a, b, TRO.lv, troWake(), HOMES.inside === TRO.H || (STEP(2), HOMES.inside === TRO.H)]; });
  c.check('lưu và tải đúng, save cũ có phòng ọp ẹp; tỉnh dậy trong phòng', sv.join() === '3,4,0,true,true', sv);
  c.done(g.errors); await g.browser.close();
})();
