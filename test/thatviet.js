// "THẬT VIỆT NAM": nhà phố, biển hiệu, quán vỉa hè, sinh hoạt người dân, bảy khu (3y7-nhaviet.js, 3y8-bansac.js, 6zo2-viahe.js)
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame({ width: 480, height: 270 }), c = checker('thatviet');
  const r = await page.evaluate(() => {
    const o = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 30, 1 / 30); updateCamera(1 / 30); } }, S = k => NV.stands.filter(V => V.nv === k);
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; G.state = 'play'; P.inv = 1e9; tetSet('off');
    o.house = VNX.n; o.bikes = VNX.bikes; o.over = Object.entries(TV_USED).filter(([k, n]) => n > TV_SLOT[k][2]); o.sheet = SIGN3.y + SIGN3.row <= 4096;
    o.kind = VHE.n; o.bad = NV.stands.filter(V => VH_KIND[V.nv] && [-0.45, -0.2, 0, 0.2, 0.45].some(t => { const [x, y] = clPt(V, V.len * t, 0); return solidAt(x, y) || pvPaved(x, y); })).length;
    o.zones = [...new Set(NV.stands.filter(V => V.nv === 'anuong').map(V => V.zone))].sort();
    // xe dựng trước nhà: không trong tường, không giữa lòng đường
    const B = spots.filter(s => s.tv); o.nb = B.length; o.bikeBad = B.filter(s => solidAt(s.x, s.y) || pvPaved(s.x, s.y)).length;
    const go = (V, h, u, w, n) => { G.clock = G.clockLock = h * 60; P.car = null; [P.x, P.y] = clPt(V, u, w); cam.x = P.x; cam.y = P.y; step(n); }, roles = V => V.peds.map(p => p.job.role);
    const A = S('anuong')[0]; go(A, 11, 2, 1, 40); o.an = roles(A); o.anHint = clHint(); G.money = 500000; P.hp = PLAYER_HP * 0.4; clAction(); o.anMenu = G.state; storyChoose(0); o.anPaid = 500000 - G.money; o.anHeal = P.hp > PLAYER_HP * 0.6; G.state = 'play';
    const s0 = VHE.served; step(900); o.served = VHE.served - s0; o.eat = A.peds.some(p => ['eat', 'drink', 'talk', 'text'].includes(p.act));
    const D = S('duongsinh')[0]; go(D, 7, 0, 6, 60); o.tap = D.peds.filter(p => p.act === 'gym').length; go(D, 12, 0, 6, 60); o.tapNoon = D.live;
    const M = S('morning')[0]; go(M, 6.5, 0, 6, 200); o.sang = roles(M); o.quet = M.peds.some(p => p.act === 'sweep'); o.sangHint = clHint();
    const H = S('ship')[0]; go(H, 11, 0, 6, 200); o.ship = H.peds.map(p => p.act); const K = S('biahoi')[0]; go(K, 19, 0, 1, 120); o.bia = roles(K).filter(q => q === 'vhngoi').length;
    o.zone = { gates: BS.gates.length, str: BS.strings.length, river: new Set(BS.river.map(q => q.k)).size, fields: PADDIES.length, ponds: BS.ponds.length, trau: BS.trau.length, straw: BS.straw.length, fac: BS.fac.length, trucks: BS.trucks, led: BS.led.length };
    o.gateBad = BS.gates.filter(g => [-1, 0, 1].some(q => solidAt(g.x - g.uy * q * (g.o - 8), g.y + g.ux * q * (g.o - 8)))).length;
    const F = PADDIES.slice(PADDIES.length - BS.fields).filter(f => { for (let x = f.x0 + 4; x < f.x1; x += 12) for (let y = f.y0 + 4; y < f.y1; y += 12) if (solidAt(x, y) || roadDist(x, y) <= 0) return true; return false; }); o.fieldBad = F.length;
    const R = S('ruong')[0]; go(R, 9, 0, 30, 60); o.gat = R.peds.filter(p => p.job.role === 'vhgat').length; const N = S('congnhan')[0]; go(N, 11.5, 0, 6, 60); o.cn = N.peds.length;
    render(); o.gl = gl.getError(); o.draw = [R3.calls, Math.round(R3.tris / 1000)]; return o;
  });
  const n = r.house, k = r.kind;
  c.check('nhà phố: đồ phơi, chuồng cọp, cửa kéo, bình nước nóng, mái tôn, số nhà, biển vẫy, bảng giá', n.ao > 500 && n.cop > 200 && n.keo > 300 && n.nong > 150 && n.ton > 150 && n.so > 1000 && n.bien > 300 && n.gia > 200, n);
  c.check('tên phố, tên ngõ, biển báo giao thông', n.pho > 100 && n.ngo > 50 && n.bao > 100, [n.pho, n.ngo, n.bao]);
  c.check('chữ trên bảng biển không đè nhau', !r.over.length && r.sheet, r.over);
  c.check('đủ mười một loại chỗ vỉa hè, không lấn đường, không xuyên nhà', Object.keys(k).length === 11 && k.anuong > 30 && k.biahoi > 10 && !r.bad, [k, r.bad]);
  c.check('quán ăn có ở cả bảy khu', r.zones.length === 7, r.zones);
  c.check('xe máy dựng trước nhà, không ở lòng đường, không trong tường', r.nb > 150 && !r.bikeBad, [r.nb, r.bikeBad]);
  c.check('quán ăn: có người nấu, người bưng, khách ngồi ăn; bưng ra bàn', r.an.includes('vhban') && r.an.includes('vhbung') && r.an.includes('vhngoi') && r.served > 0 && r.eat, [r.an, r.served]);
  c.check('bấm G gọi món: trả tiền, hồi máu', /GỌI MÓN/.test(r.anHint) && r.anMenu === 'choice' && r.anPaid >= 25000 && r.anHeal, [r.anHint, r.anPaid]);
  c.check('các cụ tập buổi sáng, trưa thì nghỉ', r.tap >= 3 && !r.tapNoon, [r.tap, r.tapNoon]);
  c.check('sáng sớm có người quét sân, tưới cây', r.sang.includes('vhquet') && r.sang.includes('vhtuoi') && r.quet, r.sang);
  c.check('shipper xem điện thoại; bia hơi tối có khách', ['text', 'phone'].includes(r.ship[0]) && r.bia >= 3, [r.ship, r.bia]);
  c.check('bảy khu có nét riêng: cổng, đèn lồng, nhà sàn, ruộng, ao, trâu, xưởng, màn quảng cáo', r.zone.gates >= 9 && r.zone.str > 20 && r.zone.river === 5 && r.zone.fields > 40 && r.zone.ponds >= 3 && r.zone.trau >= 3 && r.zone.straw > 15 && r.zone.fac > 8 && r.zone.trucks > 5 && r.zone.led > 10, r.zone);
  c.check('cổng không chắn đường xe; ruộng không đè nhà, không đè đường', !r.gateBad && !r.fieldBad, [r.gateBad, r.fieldBad]);
  c.check('đồng ruộng có người gặt, cổng xưởng có công nhân nghỉ ca', r.gat >= 2 && r.cn >= 2, [r.gat, r.cn]);
  c.check('vẽ không lỗi', r.gl === 0, r.draw);
  await browser.close(); c.done(errors);
})();
