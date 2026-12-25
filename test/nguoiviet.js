// Người Việt, xe Việt, Tết, việc làm thêm (6zo-nguoiviet.js, 6zp-tet.js, 6zq-vieclam.js)
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame({ width: 480, height: 270 });
  const c = checker('nguoiviet');
  const r = await page.evaluate(() => {
    const out = {}, step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } }, choose = i => { if (G.state !== 'choice') return false; storyChoose(i); return true; };
    HQ.guard = false; GANG.wars = false; clearGangs(); GANG.spawnT = 9999; CHEAT.god = true; G.state = 'play'; P.inv = 1e9; tetSet('off');
    const at = k => NV.stands.filter(V => V.nv === k), go = (V, u, w, h) => { G.clockLock = h * 60; P.car = null; [P.x, P.y] = clPt(V, u, w); step(70); };
    out.n = {}; for (const V of NV.stands) out.n[V.nv] = (out.n[V.nv] || 0) + 1;
    out.bad = NV.stands.filter(V => { for (let u = -V.len / 2; u <= V.len / 2; u += 6) { const [x, y] = clPt(V, u, 0); if (solidAt(x, y) || pvPaved(x, y)) return true; } return false; }).length;
    // quần áo
    const L = {}; for (let i = 0; i < 2000; i++) { const k = makeLook(); const n = k.fit === 'nu_ao_dai' ? 'aodai' : k.fit === 'nam_xe_om' ? 'xeom' : k.hat ? 'nonla' : 'thuong'; L[n] = (L[n] || 0) + 1; } out.looks = L;
    // cờ, đá cầu, bánh mì
    go(at('co')[0], 0, 6, 10); out.co = [at('co')[0].peds.length, clHint()];
    const K = at('cau')[0], k0 = NV.kicks; go(K, 0, 8, 17); step(400); out.cau = [NV.kicks - k0, clHint()];
    const M = at('banhmi')[0]; go(M, 0, 3, 9); out.miHint = clHint(); G.money = 100000; P.hp = PLAYER_HP / 2; clAction(); choose(0); out.miBuy = [100000 - G.money, P.hp > PLAYER_HP / 2];
    clAction(); choose(1); const m0 = G.money; let rounds = 0; while (G.state === 'choice' && rounds < 9) { const q = VL_MI.find(q => document.getElementById('choiceS').textContent.includes(q[0])), b = [...document.querySelectorAll('#choiceList button')].findIndex(e => e.textContent.slice(4) === q[1]); storyChoose(b); rounds++; } out.miSell = [rounds, G.money - m0, VIEC.mi];
    // hàng rong
    go(at('xeom')[0], 0, 3, 10); NV.rongT = 0; const R0 = spawnPedFree(P.x + 14, P.y); R0.state = 'walk'; R0.rong = { c: 0 }; R0.rongT = 0; NV.rong.push(R0); R0.spd = 0; step(3); R0.x = P.x + 12; R0.y = P.y; out.rong = [clHint(), NV.cries]; clAction(); const m1 = G.money; choose(0); out.rongBuy = [m1 - G.money, NV.bought];
    NV.rong.length = 0; R0.rong = null; removePedSafe(R0);
    function removePedSafe(p) { const i = peds.indexOf(p); if (i >= 0) peds.splice(i, 1); }
    // xe ôm
    const X = at('xeom')[0]; go(X, 0, 3, 10); out.omHint = clHint(); clAction(); choose(0); out.om = [G.mission && G.mission.id, G.mission && G.mission.bike && !solidAt(G.mission.bike.x, G.mission.bike.y)]; if (G.mission) endMission(false, '', 0, true);
    // xe Việt chạy thật
    const T = {}; for (let i = 0; i < 400; i++) { const v = spawnTraffic(2640, 2640, 100, 1500, true); if (!v) { for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k].role === 'traffic') removeVehicle(k); continue; } if (v.type === 'moto') { const k = MODEL_DEF[v.model] ? v.model : v.cargo ? 'cargo' : 'moto'; T[k] = (T[k] || 0) + 1; } } out.traf = T;
    for (let k = vehicles.length - 1; k >= 0; k--) removeVehicle(k);
    const xl = makeVehicle('moto', 2660, 2350, -Math.PI / 2, { driver: 'ai', model: 'moto_xl' }); out.xl = [xl.d.max, xl.d.W];
    // việc theo điểm
    out.jobs = {}; for (const id in VIEC_DEFS) { const ct = CONTACTS.find(q => q.id === id), J = { clear: !solidAt(ct.x, ct.y), info: !!MINFO[id] }, m00 = G.money; P.x = ct.x; P.y = ct.y; startMission(ct); const m = G.mission; J.stops = m.stops.length; J.ok = m.stops.every(s => !solidAt(s.x, s.y));
      for (let g = 0; g < 400 && G.mission === m; g++) { const s = m.stops[m.k]; P.x = s.x; P.y = s.y; cam.x = s.x; cam.y = s.y; regJobUpdate(m, 0.3); if (G.state === 'choice') { J.asked = (J.asked || 0) + 1; choose(0); } } J.done = !G.mission; J.paid = G.money - m00; if (G.mission) endMission(false, '', 0, true); out.jobs[id] = J; }
    // Tết
    const H = at('hoa')[0]; go(H, 0, 6, 10); out.off = [H.live, clHint()]; tetSet('on'); go(H, 0, 6, 10); step(60); out.hoa = [H.live, H.peds.length, clHint()]; G.money = 500000; clAction(); choose(0); out.tree = TET.tree;
    const N = at('lan')[0]; go(N, 0, 6, 10); step(60); out.lan = [N.live, !!N.lan, clHint()]; clAction(); render(); out.lanJump = N.lan && N.lan.jump > 0; out.glLan = gl.getError();
    mates.length = 0; setStars(0); G.money = 0; for (let i = 0; i < 30; i++) { P.x = 2470; P.y = 2253; const p = spawnPedFree(P.x + 6, P.y); p.state = 'walk'; p.x = P.x + 6; p.y = P.y; tetAction(); removePedSafe(p); } out.wish = [TET.wish, G.money];
    TET_FW.prev = 23.9; G.clockLock = 0.1 * 60; step(240); render(); out.fw = [TET_FW.t > 0, TET_FW.shells.length, TET_FW.n]; out.gl = gl.getError(); out.draw = [R3.calls, Math.round(R3.tris / 1000)];
    out.real = [tetReal(new Date(2027, 1, 5)), tetReal(new Date(2026, 6, 1))]; tetSet('off');
    const all = ['nvRong', 'nvCo', 'nvCau', 'nvXeom', 'nvMi', 'nvThanks', 'tetWish', 'tetLixi', 'tetNo', 'tetHoa', 'tetLan'].flatMap(k => PSAY[k]); out.mute = all.filter(t => [...'MNOFDB'].some(k => !VOX_DATA[voxKey(k, t)])).slice(0, 3);
    return out;
  });
  const n = r.n;
  c.check('đủ chỗ: cờ tướng, đá cầu, xe ôm, bánh mì, chợ hoa, múa lân; không lấn đường, không xuyên nhà', n.co > 6 && n.cau > 6 && n.xeom > 8 && n.banhmi > 10 && n.hoa >= 4 && n.lan >= 4 && !r.bad, [n, r.bad]);
  c.check('người đi đường có áo dài, nón lá, áo xe ôm', r.looks.aodai > 60 && r.looks.nonla > 150 && r.looks.xeom > 20, r.looks);
  c.check('cờ tướng và đá cầu: có người, cầu bay, bấm G được', r.co[0] >= 3 && /CỜ/.test(r.co[1]) && r.cau[0] > 2 && /CẦU/.test(r.cau[1]), [r.co, r.cau]);
  c.check('bánh mì: mua hồi máu; đứng bán hộ 6 khách được tiền', r.miBuy[0] === 20000 && r.miBuy[1] && r.miSell[0] === 6 && r.miSell[1] >= 180000 && r.miSell[2] === 1, [r.miHint, r.miBuy, r.miSell]);
  c.check('hàng rong: có tiếng rao, bấm G mua được', /RONG/.test(r.rong[0]) && r.rong[1] > 0 && r.rongBuy[0] === 15000 && r.rongBuy[1] === 1, [r.rong, r.rongBuy]);
  c.check('bãi xe ôm: nhận việc chạy xe ôm', /XE ÔM/.test(r.omHint) && r.om[0] === 'xeom' && r.om[1], [r.omHint, r.om]);
  c.check('xích lô, ba gác, xe chở hàng cao chạy trên phố', r.traf.moto_xl > 0 && r.traf.moto_bg > 0 && r.traf.cargo > 5 && r.xl[0] === 170, [r.traf, r.xl]);
  for (const k in r.jobs) { const J = r.jobs[k]; c.check('việc ' + k + ' làm trọn được, có tiền', J.clear && J.info && J.stops >= 3 && J.ok && J.done && J.paid >= 100000 && (k !== 'vl_no' || J.asked === 3), J); }
  c.check('Tết tắt thì không có chợ hoa; bật thì có chợ hoa, múa lân', !r.off[0] && r.hoa[0] && r.hoa[1] >= 3 && /ĐÀO/.test(r.hoa[2]) && r.tree === 'dao' && r.lan[0] && r.lanJump && !r.glLan, [r.off, r.hoa, r.tree, r.lan, r.glLan]);
  c.check('chúc Tết được lì xì; đúng nửa đêm bắn pháo hoa; Tết theo lịch thật', r.wish[0] === 30 && r.wish[1] > 0 && r.fw[0] && r.fw[2] > 0 && r.real[0] && !r.real[1], [r.wish, r.fw, r.real]);
  c.check('câu nói mới có giọng', !r.mute.length, r.mute);
  c.check('vẽ không lỗi', r.gl === 0, r.draw);
  await browser.close();
  c.done(errors);
})();
