'use strict';
/* =====================================================================
   Vào quán (người dùng yêu cầu: vào trong quán: ngồi nhậu cùng bàn, hát karaoke, mua đồ ở chợ
   để hồi máu). Dùng các chỗ của 6zj-citylife.js. G / ĐỘI ở chỗ đang mở cửa mở thực đơn
   (storyChoice). Ngồi nhậu: người chơi ngồi một ghế trống ở bàn (CLP.sit), uống bia thì say
   (CLP.drunk: đi loạng choạng, lái lạng, camera lắc). Karaoke và bar: trò bấm theo nhịp (KARA)
   với nhạc tự tổng hợp, chữ bài hát tự viết.
   ===================================================================== */
const CLP = { sit: null, drunk: 0, act: null, actT: 0, beer: 0, drinks: 0, meals: 0, fell: 0, best: {} };
try { CLP.best = JSON.parse(gameProgress.getItem('pkn-kara') || '{}') || {}; } catch (e) { /* storage unavailable */ }
const CL_BEER = 20000, CL_SNACK = 40000, CL_ROOM = 100000, CL_TICKET = 150000, CL_SHOT = 50000, CL_COCKTAIL = 70000, CL_FLOOR = 50000, CL_COFFEE = 25000, CL_TEA = 5000;
// what people at the café talk about: tips about the city (some filled in from the venues)
const CL_GOSSIP = [
  'Nghe nói tối nào ở công viên phía bắc cũng có bar ngoài trời, DJ chơi tới 3 giờ sáng.',
  'Bia hơi trong công viên phía tây nam rẻ mà vui, ngồi giữa trời mát lắm.',
  'Hát karaoke mà đúng nhịp thì chủ quán còn thưởng tiền đấy.',
  'Ở phố đèn đỏ đừng có gây chuyện, bảo vệ to lắm.',
  'Say rồi thì đừng lái xe, lạng lách là công an tóm.',
  'Có mấy nhà trong phố mở cửa cả ngày, vào xin cốc nước người ta cũng cho.',
  'Chợ sáng nào cũng có hoa quả tươi, ăn vào khỏe hẳn.',
  'Đêm xuống cẩn thận, ngoài đường có zombie đấy.',
  'Trẻ Trâu đóng bãi xe ở Gia Lâm, đêm mới đi lượn khắp nơi.',
  'Muốn có tiền nhanh thì vào băng, làm việc cho đại ca.',
];
const CL_FOODS = [{ n: 'Bánh mì', p: 15000, h: 0.15 }, { n: 'Xôi xéo', p: 20000, h: 0.25 }, { n: 'Hoa quả', p: 30000, h: 0.4 }];
Object.assign(PSAY, {
  clSitHi: ['Ngồi đi em!', 'Làm cốc đã!', 'Ngồi đây, ngồi đây!', 'Ai đây? Ngồi chơi!'],
  clThanks: ['Cảm ơn nhé!', 'Lần sau lại ủng hộ nhé!', 'Ăn ngon nhé em!'],
  clYield: ['Ngồi đây đi, anh về đây!', 'Em xong rồi, anh ngồi đi!'],
  clNoRoom: ['Hết chỗ rồi em ơi!'],
});

/* ---------- where the player is ---------- */
function clLocal(V, x, y) { const ox = x - V.x, oy = y - V.y; return { u: ox * V.dx + oy * V.dy, w: ox * V.nx + oy * V.ny }; }
function clNearV() {
  if (!P.active || P.car || P.downT > 0 || G.over || ZG.on || CLP.sit) return null;
  let best = null, bd = 1e9;
  for (const V of CL.V) {
    const L = clLocal(V, P.x, P.y);
    if (V.inner || (V.k === 'nv' && !clOpen(V))) continue;
    if (V.home || V.big || V.store) { if (L.w > (V.big ? 10 : 0.5) || L.w < -V.D || Math.abs(L.u) > V.len / 2) continue; }
    else if (V.park) { if (Math.abs(L.u) > V.len / 2 + 12 || Math.abs(L.w) > V.hw + 12) continue; }
    else if (L.w < (V.fw || -PW) - 3 || L.w > 24 || Math.abs(L.u) > V.len / 2 + 10) continue;
    let at = null;
    if (V.k === 'dem') { for (const C of V.clubs) if (Math.abs(L.u - C.u) < (V.wide ? 34 : 16)) at = C; if (!at) continue; }
    if (V.k === 'karaoke' && Math.abs(L.u) > 26) continue;
    const d = V.park || V.home || V.big || V.store ? 0 : Math.abs(L.w) + (at ? Math.abs(L.u - at.u) * 0.2 : 0); if (d < bd) { bd = d; best = { V, at, L }; }
  }
  return best;
}
const clKey = () => (IN.touch ? 'CHẠM ĐỘI: ' : 'NHẤN G: ');
function clOpenStr(V) { return V.K.open.map(([a, b]) => Math.floor(a) + 'h–' + Math.floor(b % 24) + 'h').join(', '); }
function clHint() {
  if (benAtCounter() && !KARA.on && !BI.on && !MGM.on) return benCounterStatus() || clKey() + 'GỌI CÀ PHÊ BẾN 07';
  if (KARA.on) return 'ĐANG ' + (KARA.club ? 'NHẢY' : 'HÁT') + ' · ' + (IN.touch ? 'CHẠM' : 'SPACE') + ' ĐÚNG NHỊP · ' + (IN.touch ? 'CHẠM ✕' : 'ESC') + (KARA.outdoor ? ' THÔI NHẢY' : ' RA VỀ');
  if (BI.on) return biHint();
  if (MGM.on) return lhHint();
  if (CLP.sit && CLP.sit.tr) return trRideHint();
  if (CLP.sit && CLP.sit.V && CLP.sit.V.k === 'cafe') return (CLP.sit.V.tra ? 'ĐANG NGỒI TRÀ ĐÁ · ' : 'ĐANG NGỒI CÀ PHÊ · ') + clKey() + 'GỌI ĐỒ, NGHE CHUYỆN · ĐI ĐỂ ĐỨNG DẬY';
  if (CLP.sit && CLP.sit.pl) return CLP.sit.hint + ' · ' + clKey() + 'THÊM · ĐI ĐỂ ĐỨNG DẬY';
  if (CLP.sit && CLP.sit.th) return CLP.sit.th + ' · ĐI ĐỂ ĐỨNG DẬY';
  if (CLP.sit && CLP.sit.home) return 'ĐANG NGỒI XEM TV · ' + clKey() + 'NÓI CHUYỆN · ĐI ĐỂ ĐỨNG DẬY';
  if (CLP.sit) return (CLP.sit.bar ? 'ĐANG NGỒI QUẦY BAR · ' + clKey() + 'GỌI ĐỒ UỐNG' : 'ĐANG NGỒI NHẬU · ' + clKey() + 'GỌI MÓN, DZÔ') + ' · ĐI ĐỂ ĐỨNG DẬY';
  const ph = troHint() || xomHint() || ciHint() || trHint() || lhHint() || cvHint() || cnHint() || aerHint() || ghoHint() || tnHint() || gtHint() || placeHint() || ruHint() || boatHint() || dpHint() || ddHint() || cuuHint() || prHint() || seHint() || tagHint() || honHint() || btHint() || kmHint() || nnHint() || kqHint(); if (ph) return ph;
  if (nvRongNear()) return clKey() + 'MUA HÀNG RONG';
  const N = clNearV(); if (!N) return tetHint() || tvnHint();
  const V = N.V;
  if (V.k === 'nv') return nvHint(V);
  if (!clOpen(V)) return V.name + ' ĐÓNG CỬA · ' + (tcShut(V) ? 'NGOÀI PHỐ ĐANG LOẠN' : 'MỞ ' + clOpenStr(V));
  if (V.k === 'nhau' && V.wide) return clKey() + 'GỌI MÓN · ' + pcShopAt(V, N.L.u).t;
  if (V.k === 'nhau') return clKey() + 'NGỒI NHẬU · ' + (V.title || V.name);
  if (V.k === 'karaoke') return clKey() + 'THUÊ PHÒNG HÁT KARAOKE';
  if (V.k === 'dem') return clKey() + 'VÀO ' + N.at.t + ' · NHẢY, GỌI ĐỒ UỐNG';
  if (V.k === 'cho') return clKey() + 'MUA ĐỒ ĂN Ở CHỢ (HỒI MÁU)';
  if (V.k === 'bar') return clKey() + 'GỌI COCKTAIL, NGỒI QUẦY, RA SÀN NHẢY';
  if (V.big) return clKey() + 'GỌI CÀ PHÊ, NGỒI BÀN · CẦU THANG LÊN TẦNG 2 VÀ BAN CÔNG';
  if (V.tra) return clKey() + 'NGỒI UỐNG TRÀ ĐÁ, HÓNG CHUYỆN';
  if (V.k === 'cafe') return clKey() + 'NGỒI UỐNG CÀ PHÊ · ' + V.title;
  if (V.store) { const h = V.st === 'vang' ? heiHint(V) : V.S.hint; return h ? clKey() + h + ' · ' + V.title : null; }
  if (V.k === 'home') return clKey() + 'CHÀO CHỦ NHÀ · ' + V.title;
  return null;
}
function clPay(n) { n = skPrice(n); if (G.money < n) { toast('Không đủ tiền: cần ' + fmtMoney(n)); return false; } G.money -= n; sfxCash(); xpSpend(n); dlyAdd('quan', 1); return true; }
function clCoffee(why) {
  const d0 = CLP.drunk; CLP.drunk = Math.max(0, CLP.drunk - 0.45); CLP.coffees = (CLP.coffees || 0) + 1;
  P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * 0.05); CLP.act = 'wave'; CLP.actT = 1;
  floatText(P.x, P.y, why || 'Cà phê!', '#c8a27a');
  if (d0 > 0.3 && CLP.drunk <= 0.3) toast('Uống cà phê tỉnh hẳn rượu');
}
function clGossip(V) {
  const p = V.peds.filter(q => q.job && q.job.sit && q.job.role === 'drink').sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y))[0];
  const t = CL_GOSSIP[(CLP.gossip = ((CLP.gossip || 0) + 1 + Math.floor(Math.random() * 3)) % CL_GOSSIP.length)];
  if (p) { p.say = t.length > 40 ? t.slice(0, 38) + '…' : t; p.sayT = 4; p.act = 'talk'; p.actT = 4; p.emo = 'surprised'; p.emoT = 3; }
  toast('☕ Khách bàn bên: "' + t + '"', 6); CLP.heard = (CLP.heard || 0) + 1;
}
function clHeal(k) { P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * k); floatText(P.x, P.y, '+' + Math.round(k * 100) + '% máu', '#8fe08a'); }
function clDrink(k, why) {
  CLP.drunk = Math.min(1.6, CLP.drunk + k); CLP.drinks++;
  CLP.act = 'wave'; CLP.actT = 1.2;
  if (why) floatText(P.x, P.y, why, '#ffd34d');
  if (CLP.drunk > 1.4) { clStand(); P.downT = 3.2; CLP.drunk = 1.05; CLP.fell++; bigMsg('SAY QUÁ!', 'Anh gục tại chỗ', '', 2.4); }
  else if (CLP.drunk > 1) toast('Say khướt rồi · đi đứng, lái xe loạng choạng');
  else if (CLP.drunk > 0.5) toast('Hơi say · cẩn thận khi lái xe');
}

/* ---------- G / ĐỘI ---------- */
function clAction() {
  if (KARA.on) return true;
  if (BI.on) { biAct(); return true; }
  if (MGM.on) { mgHit(); return true; }
  if (CLP.sit && CLP.sit.tr) { trMenu(); return true; }
  if (CLP.sit) { if (CLP.sit.th) clStand(); else clSitMenu(); return true; }
  if (benAtCounter()) { benOrder(); return true; }
  if (troAction() || xomAction() || ciAction() || trAction() || lhAction() || cvAction() || cnAction() || aerAction() || ghoAction() || tnAction() || gtAction() || placeAction() || ruAction() || boatAction() || dpAction() || ddAction() || cuuAction() || prAction() || seAction() || tagAction() || honAction() || btAction() || kmAction() || nnAction() || kqAction()) return true;
  { const p = nvRongNear(); if (p) { nvRongMenu(p); return true; } }
  const N = clNearV(); if (!N) return tetAction() || tvnGaze();
  const V = N.V;
  if (V.k === 'nv') { nvAction(V); return true; }
  if (!clOpen(V)) { toast(V.name + ' đóng cửa · mở ' + clOpenStr(V)); return true; }
  if (V.k === 'nhau' && V.wide) pcFoodAction(V, N.L);
  else if (V.k === 'nhau') {
    storyChoice(V.title || 'QUÁN NHẬU', 'Bia hơi ' + fmtMoney(CL_BEER) + ' một cốc · đồ nhắm hồi máu', ['Ngồi nhậu cùng bàn (gọi bia ' + fmtMoney(CL_BEER) + ')', 'Mua đồ nhắm mang đi (' + fmtMoney(CL_SNACK) + ', hồi 30% máu)', 'Thôi'], i => {
      if (i === 0) clSitDown(V); else if (i === 1 && clPay(CL_SNACK)) { clHeal(0.3); CLP.meals++; }
    });
  } else if (V.k === 'karaoke') {
    if (G.stars > 0) { clRefuse(V, 'greet', 'Đang bị truy nã: quán không cho vào'); return true; }
    storyChoice(V.title || 'KARAOKE', 'Phòng hát ' + fmtMoney(CL_ROOM) + ' một bài · hát đúng nhịp được thưởng', ['Thuê phòng hát (' + fmtMoney(CL_ROOM) + ')', 'Thôi'], i => {
      if (i !== 0) return;
      setTimeout(() => storyChoice('CHỌN BÀI', 'Bấm đúng lúc chữ chạy tới vòng tròn', CL_SONGS.map(s => s.name + ' · ' + s.tag + (CLP.best[s.key] ? ' · kỷ lục ' + CLP.best[s.key] + '%' : '')).concat(['Thôi']), j => { if (j < CL_SONGS.length && clPay(CL_ROOM)) karaStart(V, CL_SONGS[j]); }), 30);
    });
  } else if (V.k === 'dem') {
    if (G.stars > 0) { clRefuse(V, 'bounce', 'Bảo vệ: "Đang bị truy nã thì đi chỗ khác!"'); return true; }
    storyChoice(N.at.t, 'Vé vào ' + fmtMoney(CL_TICKET) + ' · nhảy đúng nhịp nhạc DJ', ['Vào nhảy (' + fmtMoney(CL_TICKET) + ')', 'Gọi một ly ở quầy ngoài (' + fmtMoney(CL_SHOT) + ')', 'Ngồi bàn ngoài vỉa hè (' + fmtMoney(CL_BEER) + ')', 'Hỏi chuyện nhân viên mời khách', 'Thôi'], i => {
      if (i === 0 && clPay(CL_TICKET)) karaStart(V, CL_CLUB, N.at);
      else if (i === 1 && clPay(CL_SHOT)) clDrink(0.32, 'Cạn ly!');
      else if (i === 2) clSitDown(V); else if (i === 3) pcTip(V);
    });
  } else if (V.tra) {
    pvTraMenu(V);
  } else if (V.k === 'cafe') {
    storyChoice(V.title, 'Cà phê ' + fmtMoney(CL_COFFEE) + ' một cốc · tỉnh rượu, nghe khách buôn chuyện', ['Ngồi uống cà phê nâu đá (' + fmtMoney(CL_COFFEE) + ')', 'Cà phê mang đi (' + fmtMoney(CL_COFFEE) + ', tỉnh rượu)', 'Thôi'], i => {
      if (i === 0) clSitDown(V); else if (i === 1 && clPay(CL_COFFEE)) clCoffee('Cà phê mang đi!');
    });
  } else if (V.store) {
    storeAction(V);
  } else if (V.k === 'home') {
    homeAction(V);
  } else if (V.k === 'bar') {
    if (G.stars > 0) { clRefuse(V, 'bounce', 'Bảo vệ: "Đang bị truy nã thì đi chỗ khác!"'); return true; }
    storyChoice(V.name, (V.beach ? 'Nhìn ra vịnh, gió biển lồng lộng' : 'Nhạc DJ dưới trời sao') + ' · nhảy đúng nhịp được thưởng', ['Gọi một ly cocktail (' + fmtMoney(CL_COCKTAIL) + ')', 'Ngồi quầy bar (gọi một ly ' + fmtMoney(CL_COCKTAIL) + ')', 'Ra sàn nhảy (' + fmtMoney(CL_FLOOR) + ')', 'Bao cả quán một chầu (' + fmtMoney(PC_ROUND) + ', có pháo hoa)', 'Thôi'], i => {
      if (i === 0 && clPay(CL_COCKTAIL)) { clDrink(0.28, 'Cocktail!'); clTend(V); }
      else if (i === 1) clSitBar(V);
      else if (i === 2) clDance(V);
      else if (i === 3) pcRound(V);
    });
  } else if (V.k === 'cho') {
    const vend = V.peds.find(p => p.job && p.job.role === 'vendor' && dist(p.x, p.y, P.x, P.y) < 60) || V.peds.find(p => p.job && p.job.role === 'vendor');
    storyChoice('CHỢ', 'Ăn để hồi máu · máu đang ' + Math.round(P.hp / PLAYER_HP * 100) + '%', CL_FOODS.map(f => f.n + ' ' + fmtMoney(f.p) + ' · hồi ' + Math.round(f.h * 100) + '% máu').concat(['Thôi']), i => {
      const F = CL_FOODS[i]; if (!F || !clPay(F.p)) return;
      clHeal(F.h); CLP.meals++; if (vend) pedSay(vend, 'clThanks', true);
    });
  }
  return true;
}
function clRefuse(V, role, msg) { const p = V.peds.find(q => q.job && q.job.role === role); if (p) { pedSay(p, role === 'bounce' ? 'clBounce' : 'clGreet', true); p.emo = 'angry'; p.emoT = 3; } toast(msg); }

/* ---------- the open-air bar: a stool at the counter, the dance floor ---------- */
function clTend(V) { const p = V.peds.find(q => q.job && q.job.role === 'tend'); if (p) { p.job.go = null; p.job.t = 3; p.a = Math.atan2(V.ny, V.nx); p.act = 'wave'; p.actT = 1.5; pedSay(p, 'clThanks', true); } }
// a full house: the seated customer nearest the player gets up, pays and leaves; returns the freed seat's ped
function clYieldSeat(V, hi) {
  let b = null, bd = 1e9;
  for (const p of V.peds) {
    const J = p.job; if (p.state !== 'job' || !J.sit || !!J.hi !== !!hi || (J.role !== 'drink' && J.role !== 'guest') || (V.big && !J.back)) continue;
    const d = dist(p.x, p.y, P.x, P.y) + Math.abs((p.ez || 0) - (P.ez || 0)) * 12; if (d < bd) { bd = d; b = p; }
  }
  if (!b) return null;
  const J = b.job; J.role = 'guest'; J.stage = 'out'; J.sit = false; J.hi = false; J.path = J.back || []; J.k = 0; b.act = null; b.emo = 'happy'; b.emoT = 4;
  pedSay(b, 'clYield', true); toast('Quán kín chỗ, có người nhường ghế cho anh'); CLP.yields = (CLP.yields || 0) + 1;
  return b;
}
function clSitBar(V, again) {
  let best = null, bd = 1e9;
  for (const u of CL_BAR_STOOLS) {
    const [x, y] = clPt(V, u, -24);
    if (V.peds.some(p => p.state === 'job' && p.job.sit && dist2(p.x, p.y, x, y) < 9)) continue;
    const d = dist(x, y, P.x, P.y); if (d < bd) { bd = d; best = { u, x, y }; }
  }
  if (!best) { if (!again && G.money >= CL_COCKTAIL && clYieldSeat(V, true)) { clSitBar(V, true); return; } toast('Quầy bar hết ghế rồi'); return; }
  if (!clPay(CL_COCKTAIL)) return;
  if (P.cover) coverLeave();
  P.aiming = false; P.crouch = false;
  CLP.sit = { V, bar: true, hi: true, T: null, x: best.x, y: best.y, a: Math.atan2(-V.ny, -V.nx), u: best.u };
  P.x = best.x; P.y = best.y; P.vx = P.vy = 0; P.a = CLP.sit.a; CLP.beer = 1;
  const nb = V.peds.find(p => p.job && p.job.hi && Math.abs(p.job.u - best.u) < 9); if (nb) pedSay(nb, 'clSitHi', true);
  clTend(V); clDrink(0.2, 'Cocktail!');
}
function clDance(V) {
  const F = CL_BAR_FLOOR;
  let spot = null;
  for (let k = 0; k < 24 && !spot; k++) {
    const u = rr(F.u0 + 3, F.u1 - 3), w = rr(F.w0 + 3, F.w1 - 3), [x, y] = clPt(V, u, w);
    if (!V.peds.some(p => dist2(p.x, p.y, x, y) < 36)) spot = { x, y };
  }
  if (!spot) { const [x, y] = clPt(V, (F.u0 + F.u1) / 2, F.w1 - 2); spot = { x, y }; }
  if (!clPay(CL_FLOOR)) return;
  karaStart(V, CL_CLUB, null, spot);
  const dj = V.peds.find(p => p.job && p.job.role === 'dj'); if (dj) pedSay(dj, 'clDj', true);
}

/* ---------- sitting down at a quán nhậu ---------- */
const CL_SEATS = [[-6.5, 0], [6.5, 0], [0, -6.2], [0, 6.2]];
function clSitDown(V, again) {
  let best = null, bd = 1e9;
  for (const T of V.tables) for (const [su, sw] of CL_SEATS) {
    const u = T.u + su, w = T.w + sw, [x, y] = clPt(V, u, w);
    if (V.peds.some(p => p.state === 'job' && p.job.sit && dist2(p.x, p.y, x, y) < 9)) continue;
    const d = dist(x, y, P.x, P.y) - (V.peds.some(p => p.job && p.job.T === T) ? 25 : 0) + Math.abs((T.ez || 0) - (P.ez || 0)) * 12;   // a table with people is more fun
    if (d < bd) { bd = d; best = { T, u, w, x, y }; }
  }
  if (!best && !again && G.money >= CL_BEER && clYieldSeat(V)) { clSitDown(V, true); return; }
  if (!best) { toast('Hết chỗ ngồi rồi'); const W = V.peds.find(p => p.job && p.job.role === 'waiter'); if (W) pedSay(W, 'clNoRoom', true); return; }
  const cafe = V.k === 'cafe';
  if (!clPay(V.tra ? CL_TEA : cafe ? CL_COFFEE : CL_BEER)) return;
  if (P.cover) coverLeave();
  P.aiming = false; P.crouch = false;
  CLP.sit = { V, T: best.T, x: best.x, y: best.y, a: clFaceTo(V, best.u, best.w, best.T.u, best.T.w), sy: V.big ? CL_SIT_CH : cafe ? CL_SIT_LOW : undefined };
  P.x = best.x; P.y = best.y; P.vx = P.vy = 0; P.a = CLP.sit.a; CLP.beer = 1;
  if (V.big) { P.ez = best.T.ez || 0; P.ezv = 0; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; }
  const mates = V.peds.filter(p => p.job && p.job.T === best.T);
  if (mates.length) { pedSay(mates[0], 'clSitHi', true); for (const p of mates) { p.emo = 'happy'; p.emoT = 4; } }
  const W = V.peds.find(p => p.job && p.job.role === 'waiter'); if (W) W.job.go = clPt(V, best.T.u + 3, best.T.w + 8.5);
  if (V.tra) { clHeal(0.05); CLP.teas = (CLP.teas || 0) + 1; } else if (cafe) clCoffee('Nâu đá!'); else clDrink(0.12, 'Bia ra!');
}
function clSitMenu() {
  const S = CLP.sit;
  if (S.home) { homeSitMenu(S); return; }
  if (S.pl) { placeSitMenu(S); return; }
  if (S.V.k === 'cafe') {
    storyChoice(S.V.title, 'Say: ' + Math.round(CLP.drunk * 100) + '% · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Gọi thêm cà phê đen (' + fmtMoney(CL_COFFEE) + ')', 'Gọi cốc trà đá (' + fmtMoney(CL_TEA) + ')', 'Nghe khách buôn chuyện', 'Đứng dậy'], i => {
      if (!CLP.sit) return;
      if (i === 0 && clPay(CL_COFFEE)) clCoffee('Cà phê đen!');
      else if (i === 1 && clPay(CL_TEA)) { clHeal(0.05); CLP.teas = (CLP.teas || 0) + 1; }
      else if (i === 2) clGossip(S.V);
      else if (i === 3) clStand();
    });
    return;
  }
  if (S.bar) {
    storyChoice('QUẦY BAR', 'Say: ' + Math.round(CLP.drunk * 100) + '% · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Gọi thêm cocktail (' + fmtMoney(CL_COCKTAIL) + ')', 'Gọi đồ ăn nhẹ (' + fmtMoney(CL_SNACK) + ', hồi 30% máu)', 'Cạn ly với người bên cạnh', 'Đứng dậy'], i => {
      if (!CLP.sit) return;
      if (i === 0 && clPay(CL_COCKTAIL)) { CLP.beer++; clDrink(0.26, 'Thêm ly!'); clTend(S.V); }
      else if (i === 1 && clPay(CL_SNACK)) { clHeal(0.3); CLP.meals++; }
      else if (i === 2) { const nb = S.V.peds.find(p => p.job && p.job.hi && Math.abs(p.job.u - S.u) < 9); if (nb) { nb.act = 'wave'; nb.actT = 1.3; pedSay(nb, 'clDzo', true); } clToast(); }
      else if (i === 3) clStand();
    });
    return;
  }
  storyChoice('NGỒI NHẬU', 'Say: ' + Math.round(CLP.drunk * 100) + '% · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Gọi thêm bia (' + fmtMoney(CL_BEER) + ')', 'Gọi đồ nhắm (' + fmtMoney(CL_SNACK) + ', hồi 30% máu)', 'Dzô cả bàn!', 'Đứng dậy'], i => {
    if (!CLP.sit) return;
    if (i === 0 && clPay(CL_BEER)) { CLP.beer++; clDrink(0.18, 'Thêm bia!'); }
    else if (i === 1 && clPay(CL_SNACK)) { clHeal(0.3); CLP.meals++; }
    else if (i === 2) { S.T.toastT = 0; S.T.lead = null; clToast(); }
    else if (i === 3) clStand();
  });
}
function clToast() { if (!CLP.sit) return; floatText(P.x, P.y, 'DZÔ!', '#ffd34d'); clDrink(CLP.beer > 0 ? 0.1 : 0.04); }
function clStand() {
  const S = CLP.sit; if (!S) return;
  if (S.bi) { biQuit(); return; }
  if (S.mg) { mgEnd(); return; }
  if (S.tr) { trOff(true); return; }
  if (S.V.bt) { btStand(); return; }
  CLP.sit = null; CLP.beer = 0;
  // step out to the walkers' line, away from the table (in a park: a step back from the seat)
  if (S.V.home || S.V.big || S.pl) return;   // inside: just get up where the seat is
  const L = clLocal(S.V, P.x, P.y), [x, y] = S.V.park ? clPt(S.V, L.u, L.w + 7) : clPt(S.V, L.u, 2); P.x = x; P.y = y;
}
// called by playerUpdate while sitting or inside: the player does not walk or fight
function clSitUpdate(dt, c) {
  P.vx = P.vy = 0;
  if (KARA.on) { const K = KARA.at; P.x = K.x; P.y = K.y; if (KARA.outdoor) P.a = Math.atan2(-KARA.V.ny, -KARA.V.nx) + Math.sin(KARA.clk * 0.6) * 0.5; return; }
  const S = CLP.sit;
  if (S.mg) { mgCtl(dt, c); return; }   // a small game (6zzk-lehoi.js)
  if (S.tr) { trRideCtl(dt, c); return; }   // on a train (6zzj-tauhoa.js)
  P.x = S.x; P.y = S.y; P.a = S.a;
  const moving = c.joy ? c.mag > 0.4 : (c.mx || c.my);
  if (S.bi) { biWalk(moving, dt); return; }
  if (moving || P.downT > 0 || !clOpen(S.V)) { clStand(); return; }
  if (!S.T) return;
  if (S.T.toastT <= 0 && !S.dz) { S.dz = true; clToast(); }
  if (S.T.toastT > 0) S.dz = false;
}

/* ---------- being drunk ---------- */
function clDrunkCtl(c) {
  const d = CLP.drunk; if (d < 0.05) return;
  const t = G.t, wob = (Math.sin(t * 1.3) * 0.55 + Math.sin(t * 3.1 + 1) * 0.25) * Math.min(1.2, d);
  if (c.mx || c.my) { const ca = Math.cos(wob), sa = Math.sin(wob), x = c.mx, y = c.my; c.mx = x * ca - y * sa; c.my = x * sa + y * ca; }
  if (c.joy && c.mag > 0.12) { const ca = Math.cos(wob), sa = Math.sin(wob), x = c.jx, y = c.jy; c.jx = x * ca - y * sa; c.jy = x * sa + y * ca; }
  if (P.car && c.steer !== undefined) c.steer = clamp((c.steer || 0) + Math.sin(t * 1.1) * 0.35 * Math.min(1.2, d), -1, 1);
}
function clDrunkTick(dt) {
  if (CLP.actT > 0) CLP.actT -= dt;
  if (CLP.drunk <= 0) return;
  CLP.drunk = Math.max(0, CLP.drunk - dt / (CLP.sit ? 400 : 110));
  if (P.active && !G.over && G.state === 'play') CAM.yaw += Math.cos(G.t * 0.8) * 0.12 * Math.min(1.2, CLP.drunk) * dt;
}
function drawDrunk(c) {
  const d = Math.min(1.2, CLP.drunk); if (d < 0.08 || !P.active || G.over) return;
  const pul = 0.5 + 0.5 * Math.sin(G.t * 1.7), R = Math.max(VW, VH);
  const g = c.createRadialGradient(VW / 2 + Math.sin(G.t * 0.9) * 40 * d, VH / 2, R * 0.25, VW / 2, VH / 2, R * 0.75);
  g.addColorStop(0, 'rgba(255,190,90,0)'); g.addColorStop(1, 'rgba(120,60,20,' + (0.18 + 0.22 * pul) * d + ')');
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  c.font = 'bold 13px ' + SIGNFONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#ffd34d';
  c.fillText((CLP.drunk > 1 ? 'SAY KHƯỚT ' : CLP.drunk > 0.5 ? 'HƠI SAY ' : 'NGÀ NGÀ ') + '🍺'.repeat(Math.max(1, Math.round(CLP.drunk * 3))), 16, VH - 120);
}

/* ---------- karaoke and the dance floor: hit on the beat ---------- */
// made-up songs (words and tunes written here)
const CL_SONGS = [
  { key: 'pkn', name: 'Phố Không Ngủ', tag: 'vừa', bpm: 108, prog: [[110, 130.8, 164.8], [87.3, 110, 130.8], [130.8, 164.8, 196], [98, 123.5, 146.8]],
    lines: ['Đêm nay phố không ngủ', 'Đèn neon sáng khắp nơi', 'Anh em ta cùng hát', 'Quên hết bao lo âu', 'Một hai ba dzô nào', 'Say thì về đi bộ', 'Mai lại đi cày tiếp', 'Phố ơi đừng ngủ nhé'] },
  { key: 'vh', name: 'Tình Đầu Vỉa Hè', tag: 'chậm', bpm: 88, prog: [[130.8, 164.8, 196], [110, 130.8, 164.8], [87.3, 110, 130.8], [98, 123.5, 146.8]],
    lines: ['Em ngồi bên quán nhỏ', 'Cốc trà đá chưa tan', 'Anh nhìn em rất lâu', 'Mà chẳng dám nói gì', 'Mưa rơi trên phố cũ', 'Ướt cả chiếc xe ga', 'Em ơi cho anh hỏi', 'Số điện thoại là gì'] },
  { key: 'll', name: 'Lạng Lách Không Phanh', tag: 'nhanh', bpm: 128, prog: [[110, 130.8, 164.8], [98, 123.5, 146.8], [87.3, 110, 130.8], [82.4, 98, 123.5]],
    lines: ['Vặn ga lên đi em', 'Pô kêu bùm bùm bùm', 'Trẻ trâu đi lượn phố', 'Công an đuổi phía sau', 'Lạng lách chẳng cần phanh', 'Bốc đầu cho thật ngầu', 'Về nhà mẹ hỏi han', 'Con đi đâu giờ này'] },
];
const CL_CLUB = { key: 'club', name: 'Nhạc DJ', club: true, bpm: 126, prog: [[110, 130.8, 164.8], [110, 130.8, 164.8], [87.3, 110, 130.8], [98, 123.5, 146.8]],
  lines: ['Quẩy lên nào', 'Tay giơ cao', 'Nhảy đi nhảy đi', 'Lắc lư theo nhạc', 'Đừng có dừng lại', 'Cả bar cùng nhảy', 'DJ lên nhạc', 'Quẩy tới sáng luôn'] };
const KARA = { on: false, clk: 0, base: 0, notes: [], i: 0, score: 0, combo: 0, maxC: 0, judge: '', jT: 0, endT: 0, res: null, played: 0 };
// the song's clock runs on real frame time; the audio is scheduled against it (re-anchored when they drift apart)
function karaNow() { return KARA.clk; }
function karaStart(V, S, club, spot) {
  const spb = 60 / S.bpm, notes = [], words = [];
  S.lines.forEach((L, li) => {
    const syl = L.split(' '), n = syl.length, t0 = li * 8 * spb;
    syl.forEach((s, k) => {
      const e = S.club ? k * 2 : Math.round(k * 14 / n);   // eighths inside the two bars
      notes.push({ t: t0 + e * spb / 2, li, k, s, hit: null, f: [440, 493.9, 554.4, 659.3, 740, 880][(li * 3 + k * 2 + (k > 2 ? 1 : 0)) % 6] });
    });
    words.push(syl);
  });
  const door = spot ? [spot.x, spot.y] : club ? clPt(V, club.u, -PW + 2) : clPt(V, 0, -PW + 2);
  Object.assign(KARA, { on: true, outdoor: !!spot, V, S, club: !!S.club, spb, notes, words, i: 0, score: 0, combo: 0, maxC: 0, judge: '', jT: 0, endT: notes[notes.length - 1].t + 2.2, res: null, at: { x: door[0], y: door[1] }, base: 0, clk: -2, beat: -4, hits: 0 });
  if (P.cover) coverLeave();
  P.aiming = false; CLP.sit = { inside: true };
  if (spot) { P.x = spot.x; P.y = spot.y; P.vx = P.vy = 0; }
  releaseInputs();
}
function karaJudge(txt, pts) { KARA.judge = txt; KARA.jT = 0.7; if (pts > 0) { KARA.score += pts; KARA.combo++; KARA.maxC = Math.max(KARA.maxC, KARA.combo); KARA.hits++; } else KARA.combo = 0; }
function karaVoice(f, sour) {
  const c = AU.ctx; if (!c || !AU.sfx) return;
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
  o.type = KARA.club ? 'sawtooth' : 'square'; o.frequency.value = sour ? f * 0.94 : f; lp.type = 'lowpass'; lp.frequency.value = KARA.club ? 2400 : 1600;
  o.detune.setValueAtTime(sour ? -60 : -20, t); o.detune.linearRampToValueAtTime(sour ? -110 : 10, t + 0.25);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + KARA.spb * 0.85);
  o.connect(lp); lp.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + KARA.spb);
}
function karaHit() {
  if (!KARA.on || KARA.res) return;
  const t = karaNow(); let best = null, bd = 0.24;
  for (let k = KARA.i; k < KARA.notes.length; k++) { const N = KARA.notes[k]; if (N.t - t > 0.3) break; if (N.hit === null && Math.abs(N.t - t) < bd) { bd = Math.abs(N.t - t); best = N; } }
  if (!best) { karaJudge('LẠC NHỊP', 0); karaVoice(220, true); return; }
  best.hit = bd < 0.07 ? 3 : bd < 0.14 ? 2 : 1;
  karaJudge(['', 'TẠM', 'TỐT', 'TUYỆT!'][best.hit], [0, 30, 60, 100][best.hit]);
  karaVoice(best.f, best.hit === 1);
}
function karaTick(dt) {
  if (!KARA.on) return;
  KARA.clk += dt; if (KARA.jT > 0) KARA.jT -= dt;
  const t = karaNow();
  while (KARA.i < KARA.notes.length && KARA.notes[KARA.i].t < t - 0.25) { const N = KARA.notes[KARA.i]; if (N.hit === null) { N.hit = 0; karaJudge('TRƯỢT', 0); karaVoice(N.f, true); } KARA.i++; }
  if (!KARA.res && t > KARA.endT) karaFinish();
  if (KARA.res && (KARA.res.t -= dt) <= 0) karaEnd();
  if (ZG.on || G.over || P.hp <= 0) karaEnd();
}
function karaFinish() {
  const pct = Math.round(KARA.score / (KARA.notes.length * 100) * 100), S = KARA.S;
  const rank = pct >= 90 ? 'S' : pct >= 75 ? 'A' : pct >= 55 ? 'B' : 'C';
  let prize = 0;
  if (!S.club && pct >= 85) prize = 50000; else if (S.club && pct >= 80) prize = 80000;
  if (prize) { G.money += prize; sfxCash(); }
  const rec = !CLP.best[S.key] || pct > CLP.best[S.key];
  if (rec) { CLP.best[S.key] = pct; try { gameProgress.setItem('pkn-kara', JSON.stringify(CLP.best)); } catch (e) { /* storage unavailable */ } }
  if (S.club) CLP.drunk = Math.min(1.2, CLP.drunk + 0.15);
  KARA.res = { pct, rank, prize, rec, t: 3.6 }; KARA.played++;
}
function karaEnd() {
  if (!KARA.on) return;
  KARA.on = false; CLP.sit = null;
  if (KARA.outdoor) { P.vx = P.vy = 0; if (KARA.res) toast('Nhảy xong: ' + KARA.res.pct + '% · hạng ' + KARA.res.rank + (KARA.res.prize ? ' · được thưởng ' + fmtMoney(KARA.res.prize) : ''), 3.5); return; }
  const [x, y] = clPt(KARA.V, clLocal(KARA.V, KARA.at.x, KARA.at.y).u, 4); P.x = x; P.y = y; P.vx = P.vy = 0; P.a = Math.atan2(KARA.V.ny, KARA.V.nx);
  if (KARA.res) toast((KARA.club ? 'Nhảy' : 'Hát') + ' xong: ' + KARA.res.pct + '% · hạng ' + KARA.res.rank + (KARA.res.prize ? ' · được thưởng ' + fmtMoney(KARA.res.prize) : ''), 3.5);
}
// the backing track on the song's own clock
function karaMusic() {
  const c = AU.ctx; if (!c || !KARA.on || KARA.res) return;
  if (!KARA.base || Math.abs(c.currentTime - KARA.base - KARA.clk) > 0.08) KARA.base = c.currentTime - KARA.clk;
  if (!KARA.bus) { const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; g.gain.value = 0.42; lp.connect(g); g.connect(AU.sfx); KARA.bus = lp; }
  const spb = KARA.spb, S = KARA.S;
  while (KARA.base + KARA.beat * spb < c.currentTime + 0.5) {
    const b = KARA.beat, t = KARA.base + b * spb; KARA.beat++;
    if (t < c.currentTime - 0.05 || b * spb > KARA.endT) continue;
    const ch = S.prog[Math.floor(b / 4) % 4], out = KARA.bus;
    const env = (o, g0, d0) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d0); o.connect(g); g.connect(out); o.start(t); o.stop(t + d0 + 0.05); };
    if (b < 0) continue;
    const k = c.createOscillator(); k.type = 'sine'; k.frequency.setValueAtTime(130, t); k.frequency.exponentialRampToValueAtTime(44, t + 0.14); env(k, S.club ? 1 : 0.7, 0.22);
    const bs = c.createOscillator(); bs.type = S.club ? 'sawtooth' : 'triangle'; bs.frequency.value = ch[0] / 2; env(bs, 0.2, spb * 0.5);
    for (const f of ch) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f * 2; env(o, S.club ? 0.035 : 0.05, spb * 0.9); }
    if (AU.noise) { const n = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain(), th = t + spb / 2; n.buffer = AU.noise; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.setValueAtTime(0.0001, th); g.gain.exponentialRampToValueAtTime(0.08, th + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, th + 0.06); n.connect(hp); hp.connect(g); g.connect(out); n.start(th, Math.random()); n.stop(th + 0.08); }
  }
}
function karaKey(e) {
  if (!KARA.on || G.state !== 'play') return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { karaEnd(); }
  else if ([' ', 'enter', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'd', 'f', 'j', 'k'].includes(k)) { if (!e.repeat) karaHit(); }
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}
window.addEventListener('keydown', karaKey, true);
window.addEventListener('pointerdown', e => {
  if (!KARA.on || G.state !== 'play') return;
  if (e.clientX < 76 && e.clientY > VH - 150 && e.clientY < VH - 60) karaEnd(); else karaHit();
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
function drawKara(c) {
  if (!KARA.on) return;
  const W = VW, H = VH, t = karaNow(), club = KARA.club, beatP = ((t / KARA.spb) % 1 + 1) % 1, out = KARA.outdoor;
  if (out) return drawKaraOut(c, W, H, t, beatP);
  // the screen of the room / the dance floor
  const g = c.createLinearGradient(0, 0, W, H);
  if (club) { const h = Math.floor(t / KARA.spb) % 3; g.addColorStop(0, ['#2a0638', '#04203a', '#3a0618'][h]); g.addColorStop(1, '#05030a'); }
  else { g.addColorStop(0, '#1b0b3a'); g.addColorStop(1, '#3a0b2a'); }
  c.globalAlpha = 0.94; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  for (let k = 0; k < 14; k++) {   // blurry lights
    const x = (Math.sin(k * 7.3 + t * 0.21) * 0.5 + 0.5) * W, y = (Math.cos(k * 3.1 + t * 0.17) * 0.5 + 0.5) * H * 0.7, r = 30 + (k % 4) * 18 + (club ? (1 - beatP) * 20 : 0);
    c.globalAlpha = club ? 0.16 : 0.09; c.fillStyle = ['#ff4fd8', '#45e0ff', '#ffd34d', '#7bd88f'][k % 4]; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = club ? '#45e0ff' : '#ff9ae8'; c.font = 'bold 20px ' + SIGNFONT;
  c.fillText((club ? '🎧 ' : '🎤 ') + KARA.S.name.toUpperCase(), W / 2, 34);
  // progress
  const prog = clamp(t / KARA.endT, 0, 1); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(W * 0.2, 54, W * 0.6, 4); c.fillStyle = '#ffd34d'; c.fillRect(W * 0.2, 54, W * 0.6 * prog, 4);
  // the note lane: notes run right to left onto the ring
  const ly = H * 0.5, hx = W * 0.22, pps = Math.min(340, W * 0.42);
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.08, ly); c.lineTo(W * 0.95, ly); c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(hx, ly, 22 + (1 - beatP) * 4, 0, TAU); c.stroke();
  c.font = 'bold 15px ' + SIGNFONT;
  for (const N of KARA.notes) {
    const x = hx + (N.t - t) * pps; if (x < W * 0.05 || x > W * 1.05) continue;
    if (N.hit > 0) continue;
    c.fillStyle = N.hit === 0 ? 'rgba(255,80,80,0.6)' : club ? '#45e0ff' : '#ff4fd8';
    c.beginPath(); c.arc(x, ly, 17, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.fillText(club ? '♪' : N.s, x, ly - (club ? 0 : 30));
  }
  if (KARA.jT > 0) { c.globalAlpha = Math.min(1, KARA.jT * 2); c.font = 'bold 26px ' + SIGNFONT; c.fillStyle = KARA.judge === 'TUYỆT!' ? '#ffd34d' : KARA.judge === 'TỐT' ? '#8fe08a' : KARA.judge === 'TẠM' ? '#cfd8ff' : '#ff6b5c'; c.fillText(KARA.judge, hx, ly - 64); c.globalAlpha = 1; }
  // lyrics: this line and the next, sung words light up
  const cur = KARA.notes.find(N => N.t > t - 0.25) || KARA.notes[KARA.notes.length - 1], li = cur.li;
  const lineY = H * 0.65;
  for (const [L, y, sz] of [[li, lineY, 28], [li + 1, lineY + 40, 19]]) {
    if (!KARA.words[L]) continue;
    const ws = KARA.words[L], ns = KARA.notes.filter(N => N.li === L);
    c.font = 'bold ' + sz + 'px ' + SIGNFONT;
    const widths = ws.map(w => c.measureText(w + ' ').width), tot = widths.reduce((a, b) => a + b, 0);
    let x = W / 2 - tot / 2; c.textAlign = 'left';
    ws.forEach((w, k) => {
      const N = ns[k]; c.fillStyle = L !== li ? 'rgba(255,255,255,0.45)' : N.hit > 0 ? '#ffd34d' : N.hit === 0 ? '#ff6b5c' : '#ffffff';
      c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.strokeText(w, x, y); c.fillText(w, x, y); x += widths[k];
    });
    c.textAlign = 'center';
  }
  // score
  const pct = Math.round(KARA.score / (KARA.notes.length * 100) * 100);
  c.font = 'bold 16px ' + SIGNFONT; c.fillStyle = '#fff';
  c.fillText('Điểm ' + pct + '% · Chuỗi ' + KARA.combo, W / 2, 78);
  if (t < 0) { c.font = 'bold 54px ' + SIGNFONT; c.fillStyle = '#ffd34d'; c.fillText(String(Math.ceil(-t)), W / 2, H * 0.36); }
  c.font = '13px ' + SIGNFONT; c.fillStyle = 'rgba(255,255,255,0.75)';
  c.fillText((IN.touch ? 'CHẠM màn hình' : 'SPACE / ENTER') + ' khi chấm chạy vào vòng tròn · ' + (IN.touch ? 'chạm ✕ góc dưới trái' : 'ESC') + ' để ra về', W / 2, H - 28);
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(16, VH - 138, 52, 52); c.fillStyle = '#fff'; c.font = 'bold 26px ' + SIGNFONT; c.fillText('✕', 42, VH - 111);
  if (KARA.res) {
    const R = KARA.res; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(W / 2 - 180, H * 0.26, 360, 150);
    c.fillStyle = '#ffd34d'; c.font = 'bold 44px ' + SIGNFONT; c.fillText('HẠNG ' + R.rank, W / 2, H * 0.26 + 44);
    c.fillStyle = '#fff'; c.font = 'bold 18px ' + SIGNFONT; c.fillText(R.pct + '% · chuỗi dài nhất ' + KARA.maxC + (R.rec ? ' · KỶ LỤC MỚI' : ''), W / 2, H * 0.26 + 88);
    c.fillText(R.prize ? (club ? 'Cả bar hò reo! Được thưởng ' : 'Hát hay! Chủ quán tặng ') + fmtMoney(R.prize) : (R.pct >= 55 ? 'Khách vỗ tay lịch sự' : 'Cả phòng bịt tai...'), W / 2, H * 0.26 + 118);
  }
}
// dancing at the open-air bar: the world stays on screen, only a band with the beat lane at the bottom
function drawKaraOut(c, W, H, t, beatP) {
  const top = H * 0.5, bh = H * 0.27, pct = Math.round(KARA.score / (KARA.notes.length * 100) * 100);
  c.fillStyle = 'rgba(6,4,14,0.62)'; c.fillRect(0, top, W, bh);
  c.fillStyle = ['#ff4fd8', '#45e0ff', '#ffd34d'][Math.floor(t / KARA.spb) % 3]; c.globalAlpha = 0.35 + 0.5 * (1 - beatP); c.fillRect(0, top, W, 2); c.globalAlpha = 1;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 16px ' + SIGNFONT; c.fillStyle = '#45e0ff';
  c.fillText('🎧 NHẢY Ở BAR NGOÀI TRỜI · Điểm ' + pct + '% · Chuỗi ' + KARA.combo, W / 2, top + 18);
  const prog = clamp(t / KARA.endT, 0, 1); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(W * 0.2, top + 32, W * 0.6, 3); c.fillStyle = '#ffd34d'; c.fillRect(W * 0.2, top + 32, W * 0.6 * prog, 3);
  const ly = top + bh * 0.45, hx = W * 0.22, pps = Math.min(340, W * 0.42);
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.08, ly); c.lineTo(W * 0.95, ly); c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(hx, ly, 20 + (1 - beatP) * 4, 0, TAU); c.stroke();
  c.font = 'bold 15px ' + SIGNFONT;
  for (const N of KARA.notes) {
    const x = hx + (N.t - t) * pps; if (x < W * 0.05 || x > W * 1.05 || N.hit > 0) continue;
    c.fillStyle = N.hit === 0 ? 'rgba(255,80,80,0.6)' : '#45e0ff'; c.beginPath(); c.arc(x, ly, 15, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.fillText('♪', x, ly);
  }
  if (KARA.jT > 0) { c.globalAlpha = Math.min(1, KARA.jT * 2); c.font = 'bold 24px ' + SIGNFONT; c.fillStyle = KARA.judge === 'TUYỆT!' ? '#ffd34d' : KARA.judge === 'TỐT' ? '#8fe08a' : KARA.judge === 'TẠM' ? '#cfd8ff' : '#ff6b5c'; c.fillText(KARA.judge, hx, ly - 38); c.globalAlpha = 1; }
  const cur = KARA.notes.find(N => N.t > t - 0.25) || KARA.notes[KARA.notes.length - 1];
  c.font = 'bold 22px ' + SIGNFONT; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.fillStyle = '#fff';
  const line = KARA.words[cur.li].join(' '); c.strokeText(line, W / 2, top + bh * 0.78); c.fillText(line, W / 2, top + bh * 0.78);
  if (t < 0) { c.font = 'bold 54px ' + SIGNFONT; c.fillStyle = '#ffd34d'; c.strokeText(String(Math.ceil(-t)), W / 2, H * 0.36); c.fillText(String(Math.ceil(-t)), W / 2, H * 0.36); }
  c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(16, VH - 138, 52, 52); c.fillStyle = '#fff'; c.font = 'bold 26px ' + SIGNFONT; c.fillText('✕', 42, VH - 111);
  if (KARA.res) {
    const R = KARA.res; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(W / 2 - 180, H * 0.2, 360, 130);
    c.fillStyle = '#ffd34d'; c.font = 'bold 40px ' + SIGNFONT; c.fillText('HẠNG ' + R.rank, W / 2, H * 0.2 + 40);
    c.fillStyle = '#fff'; c.font = 'bold 17px ' + SIGNFONT; c.fillText(R.pct + '% · chuỗi dài nhất ' + KARA.maxC + (R.rec ? ' · KỶ LỤC MỚI' : ''), W / 2, H * 0.2 + 80);
    c.fillText(R.prize ? 'Cả sàn hò reo! Được thưởng ' + fmtMoney(R.prize) : R.pct >= 55 ? 'Mọi người vỗ tay theo' : 'Nhảy như say...', W / 2, H * 0.2 + 106);
  }
}
function hangoutUpdate(dt, rdt) { clDrunkTick(dt); karaTick(rdt === undefined ? dt : rdt); karaMusic(); }

// Side of the counter facing the parking lot. Keep the existing shop input
// and price/health rules, and never sell through the rear wall or in a panic.
function benAtCounter() {
  return P.active && !P.car && !P.board && !P.alight && !P.jack && !(P.downT>0) &&
    !G.over && !ZG.on && !HORDE.on && !CLP.sit && P.x >= 2960 && P.x <= 2983 &&
    P.y >= 3651 && P.y <= 3689 && !(P.z > 3);
}
function benCounterStatus() {
  const V = BEN_CREWS[0];
  if (!benShift(V.k,G.clock/60)) return 'Quán mở từ 5 giờ 30 đến 23 giờ';
  if (G.stars || gunAiming() || V.alarm > G.t) return 'Đợi khu phố yên rồi quay lại nhé';
  const worker = V.peds.find(p => p.state === 'job' && p.job && !p.job.slot);
  if (worker && ['listen','receive','pour','serve'].includes(worker.job.stage)) return 'Chờ một chút, quầy đang bận';
  if (!worker || worker.job.stage !== 'prep') return 'Đợi người bán quay lại quầy nhé';
  return '';
}
function benOrder() {
  const status = benCounterStatus();
  if (status) { toast(status); return; }
  const drinks = [['Cà phê đen',15000],['Cà phê sữa đá',20000]];
  storyChoice('CÀ PHÊ BẾN 07','Một ly hồi 5% máu và giúp tỉnh rượu.',
    [...drinks.map(([name,price]) => name + ' · ' + fmtMoney(skPrice(price))), 'Để lần sau'], i => {
      if (!drinks[i] || !benAtCounter() || benCounterStatus()) return;
      const [name,price] = drinks[i];
      if (!clPay(price)) return;
      const worker = BEN_CREWS[0].peds.find(p => p.job && !p.job.slot);
      benPhase(worker,'serve',1.5,'serve');
      benLine(worker,'Cà phê của anh đây!');
      clCoffee(name); CLP.act = 'drink'; CLP.actT = 2.2;
    });
}
