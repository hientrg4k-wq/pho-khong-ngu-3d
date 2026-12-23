/* =====================================================================
   6zzz3-xomlang.js: TÌNH LÀNG NGHĨA XÓM (người dùng chọn: "Cô Mận, Chú Sáu và hàng xóm nhớ anh tốt hay xấu. Giúp họ thì
   được bữa cơm, được báo tin khi có người rình; quậy thì bị đóng cửa không tiếp").
   XOM.N: bốn người quanh phòng trọ (TRO.H) và tiệm Chú Sáu; mỗi người nhớ một điểm s từ -5 tới 5 (XOM.m[id]).
   G cạnh ai thì mở xomMenu(id). Việc nhà là G.mission id 'xom' (xomJobTick): giao đồ, đuổi kẻ thu bảo kê, tìm mèo lạc.
   Quậy trong xóm (crime() gọi xomCrime) thì cả xóm mất điểm; từ -3 trở xuống họ không tiếp, phải biếu quà xin lỗi.
   Quý anh rồi: cơm, trà đá hóng chuyện, băng gạc, sửa xe, báo tin có người rình (kethu), cả xóm ra tay khi anh bị đánh.
   Cả bốn quý anh: bữa cơm xóm một lần. Bài test tắt bằng window.NO_MODAU (XOM.off). Save key `xom`.
   ===================================================================== */
const XOM = { off: !!window.NO_MODAU, N: [], m: {}, feast: 0, done: 0, badT: 0, warn: 0, help: null, cat: null, x: 0, y: 0, R: 330, last: '' };
const XOM_K = {
  man: { who: 'Cô Mận', what: 'chủ nhà trọ', i: '🏠', col: 'rgba(196,72,120,0.96)', look: { shirt: '#b5527a', pants: '#2b2b33', skin: '#dcb08a', hair: '#1f1814', hat: false, fem: true } },
  sau: { who: 'Chú Sáu', what: 'tiệm cầm đồ', i: '🏪', col: 'rgba(150,110,50,0.96)', look: null },
  nu: { who: 'Bà Nụ', what: 'quán trà đá', i: '🍵', col: 'rgba(60,130,80,0.96)', look: { shirt: '#6b4a34', pants: '#1f1c1c', skin: '#cf9f78', hair: '#b9b6b0', hat: true, fem: true, rpn: 'carla' }, sit: 1 },
  tu: { who: 'Bác Tư', what: 'sửa xe vỉa hè', i: '🔧', col: 'rgba(52,96,150,0.96)', look: { shirt: '#41607f', pants: '#33363c', skin: '#b98560', hair: '#5d5a55', hat: false, fem: false, rpn: 'nathan' } },
};
const XOM_IDS = Object.keys(XOM_K), xomNew = () => { for (const id of XOM_IDS) XOM.m[id] = { s: 0, n: 0, t: 0, eat: 0 }; }; xomNew();
const xomS = id => XOM.off ? 0 : XOM.m[id].s;
const xomMood = s => s <= -3 ? 'không thèm nhìn mặt anh' : s < 0 ? 'đang khó chịu với anh' : s < 2 ? 'mới biết mặt anh' : s < 4 ? 'coi anh là chỗ quen' : s < 5 ? 'quý anh lắm' : 'thương anh như người nhà';
const xomHeart = s => s < 0 ? '💔'.repeat(Math.min(3, Math.ceil(-s / 2))) : '❤'.repeat(s) + '♡'.repeat(5 - s);

/* ---------- where they are ---------- */
{
  const H = TRO.H, S = STORY_SHOP(), rnd = mulberry32(6263), used = [];
  // a free piece of pavement against a house wall near (x, y); the set of Bà Nụ and Bác Tư (`len` ahead) lies along the wall
  const kerb = (x, y) => { for (let r = 8; r < 26; r += 3) for (let i = 0; i < 4; i++) { const a = i * TAU / 4; if (onRoadway(x + Math.cos(a) * r, y + Math.sin(a) * r)) return a; } return null; };
  const open = (x, y, pad) => { if (circAt(x, y, pad)) return false; for (let i = 0; i < 8; i++) { const c = x + Math.cos(i * TAU / 8) * pad, d = y + Math.sin(i * TAU / 8) * pad; if (solidAt(c, d) || onRoadway(c, d)) return false; } return true; };
  const spot = (x, y, R, gap, len) => {
    let best = null, bd = 1e9;
    for (let k = 0; k < 2600; k++) {
      const a = rnd() * TAU, r = rnd() * R, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (r > bd || used.some(q => dist(q[0], q[1], px, py) < gap) || dist(px, py, S.x, S.y) < 60 || !open(px, py, 5)) continue;
      const K = kerb(px, py); if (K === null || !solidAt(px - Math.cos(K) * 8, py - Math.sin(K) * 8)) continue;
      if (H && Math.hypot(px - H.gate[0], py - H.gate[1]) < (len ? 30 : 14) || CL.V.some(V => dist(V.x, V.y, px, py) < (V.len || 0) / 2 + 20) || HOMES.list.some(q => q !== H && q.gate && dist(q.gate[0], q.gate[1], px, py) < 24)) continue;
      let fa = K; if (len) { fa = null; for (const e of [1, -1]) { const b = K + e * TAU / 4; let ok = true; for (let u = 4; u <= len && ok; u += 4) ok = open(px + Math.cos(b) * u, py + Math.sin(b) * u, 5); if (ok) { fa = b; break; } } if (fa === null) continue; }
      bd = r; best = [px, py, fa, K];
    }
    return best;
  };
  const put = (id, q) => { if (!q) return; XOM.N.push({ id, K: XOM_K[id], x: q[0], y: q[1], a: q[2], kx: Math.cos(q[3]), ky: Math.sin(q[3]), ph: Math.abs(q[0]) * 0.1 % 6 }); used.push(q); };
  XOM_K.sau.look = SAU_LOOK; used.push([S.x, S.y]);
  if (H) {
    put('man', spot(H.gate[0], H.gate[1], 120, 26, 0)); put('nu', spot(H.x - H.dx * 40, H.y - H.dy * 40, 330, 44, 17)); put('tu', spot((H.x + S.x) / 2, (H.y + S.y) / 2, 330, 60, 16));
    XOM.x = (H.x + S.x) / 2; XOM.y = (H.y + S.y) / 2; XOM.R = dist(H.x, H.y, S.x, S.y) / 2 + 170;
  }
  XOM.N.push({ id: 'sau', K: XOM_K.sau, x: S.x, y: S.y, a: S.a, ph: 0 });
}
const xomOf = id => XOM.N.find(n => n.id === id), xomIn = (x, y) => dist(x, y, XOM.x, XOM.y) < XOM.R;
// Bà Nụ and Bác Tư pack up between midnight and five
const xomHere = n => !(n.id === 'nu' || n.id === 'tu') || XOM.feast > 0 || !(G.clock < 300);
const xomFree = () => !XOM.off && P.active && !P.car && !G.over && G.state === 'play' && !CUT.on && !HOMES.inside && !ZG.on && !HORDE.on;
function xomNear() {
  if (!xomFree()) return null; let b = null, bd = 30;
  for (const n of XOM.N) { if (!xomHere(n) || n.id === 'sau' && STORY.actors.length) continue; const d = dist(n.x, n.y, P.x, P.y); if (d < bd) { bd = d; b = n; } }
  return b;
}
function xomAdd(id, k, quiet) { const M = XOM.m[id], a = M.s; M.s = clamp(M.s + k, -5, 5); if (M.s !== a && !quiet) floatText(P.x, P.y - 18, XOM_K[id].who + (k > 0 ? ' ❤ +' : ' 💔 ') + (M.s - a), k > 0 ? '#ff9ab8' : '#b0b6c4'); return M.s - a; }

/* ---------- talking ---------- */
const xomHint = () => { if (XOM.cat && xomFree() && dist(XOM.cat.x, XOM.cat.y, P.x, P.y) < 24) return clKey() + 'BẾ MÈO LÊN'; const n = xomNear(); return n ? clKey() + 'NÓI CHUYỆN VỚI ' + n.K.who.toUpperCase() : null; };
function xomAction() {
  if (XOM.cat && xomFree() && dist(XOM.cat.x, XOM.cat.y, P.x, P.y) < 24) { xomCatGot(); return true; }
  const n = xomNear(); if (!n) return false; if (G.stars) { toast(n.K.who + ' thấy công an lùng anh nên quay mặt đi', 3); return true; }
  xomMenu(n); return true;
}
function xomMenu(n) {
  const id = n.id, M = XOM.m[id], s = M.s, a = [], add = (t, f) => a.push([t, f]), J = G.mission; n.talk = G.t + 5;
  if (s <= -3) {
    add('Xin lỗi, biếu chút quà (' + fmtMoney(60000) + ')', () => xomSorry(id)); add('Thôi', () => { });
    if (id === 'man') storySay('Cô Mận', 'Về đây làm gì? Phá xóm chưa đủ hay sao!', 0); else if (id === 'sau') storySay('Chú Sáu', 'Tiệm đóng cửa với chú mày rồi. Đi chỗ khác!', 0);
    else if (id === 'nu') storySay('Bà Nụ', 'Trà đá không bán cho quân phá làng phá xóm!', 0); else storySay('Bác Tư', 'Tao không có gì để nói với mày hết.', 0);
  } else {
    if (id === 'man' && XOM_IDS.every(q => XOM.m[q].s >= 4) && !XOM.done) add('Mời cả xóm ăn bữa cơm!', () => xomFeast());
    if (!J) add('Giúp một tay', () => xomJob(id));
    if (id === 'man') add(s < 2 ? 'Xin bữa cơm · khi nào quen hơn đã' : 'Ăn cơm với cô', () => xomEat()); else if (id === 'sau') add(s < 2 ? 'Xin cuộn băng gạc · khi nào quen hơn đã' : 'Xin chú ít băng gạc', () => xomBang());
    else if (id === 'nu') add('Uống trà đá, hóng chuyện (' + (s < 2 ? fmtMoney(5000) : 'bà mời') + ')', () => xomTra()); else add('Nhờ sửa xe (' + (s < 2 ? fmtMoney(20000) : 'bác sửa giúp') + ')', () => xomXe());
    if (s < 0) add('Xin lỗi, biếu chút quà (' + fmtMoney(60000) + ')', () => xomSorry(id)); add('Hỏi thăm', () => xomAsk(id)); add('Thôi', () => { });
  }
  storyChoice(n.K.who.toUpperCase() + ' · ' + n.K.what, xomHeart(s) + ' · ' + xomMood(s), a.map(q => q[0]), i => a[i][1]());
}
function xomAsk(id) {
  const s = XOM.m[id].s, M = XOM.m[id]; if (G.t > (M.ask || 0)) { M.ask = G.t + 240; if (s >= 0 && s < 2 && !M.hi) { M.hi = 1; xomAdd(id, 1); save(); } }
  if (id === 'man') { if (s < 2) storySay('Cô Mận', pick(['Tiền phòng cuối tháng nhớ đóng cho cô đấy nhé!', 'Trẻ trung thế này phải chịu khó làm ăn cháu ạ.']), 0); else storySay('Cô Mận', pick(['Dạo này gầy quá, ăn uống vào cháu ơi!', 'Xóm có cháu cô cũng yên tâm hẳn.']), 0); }
  else if (id === 'sau') { if (s < 2) storySay('Chú Sáu', pick(['Đời này không ai cho không ai cái gì đâu nhóc.', 'Cẩn thận cái mồm, vỉa hè cũng có tai đấy.']), 0); else storySay('Chú Sáu', pick(['Có gì khó thì qua chú, đừng ngại.', 'Mày được đấy. Xóm này lâu lắm mới có đứa tử tế.']), 0); }
  else if (id === 'nu') { if (s < 2) storySay('Bà Nụ', pick(['Cháu ở trọ nhà cái Mận à? Bà nhìn mặt là biết.', 'Ngồi xuống đây, đứng mỏi chân lắm.']), 0); else storySay('Bà Nụ', pick(['Có đứa nào lảng vảng là bà gọi cháu liền!', 'Cháu bà đấy, khách nào hỏi bà cũng khoe.']), 0); }
  else { if (s < 2) storySay('Bác Tư', pick(['Xe cộ dạo này đểu lắm, đi vài bữa là hỏng.', 'Cần gì cứ nói, đừng đứng che nắng của bác.']), 0); else storySay('Bác Tư', pick(['Xe cháu cứ mang ra đây, bác lo hết!', 'Hôm nào rảnh qua làm vài chén với bác.']), 0); }
}
function xomSorry(id) {
  if (!clPay(60000)) return; const M = XOM.m[id]; M.s = Math.max(M.s + 1, Math.min(0, M.s + 3)); sfxPickup(); save();
  if (id === 'man') storySay('Cô Mận', 'Thôi được, cô bỏ qua. Lần sau là cô đuổi thẳng cổ đấy!', 0); else if (id === 'sau') storySay('Chú Sáu', 'Biết điều là tốt. Chuyện cũ coi như xong.', 0);
  else if (id === 'nu') storySay('Bà Nụ', 'Ừ, biết lỗi là còn dạy được. Ngồi xuống đây!', 0); else storySay('Bác Tư', 'Có quà à? Thôi, bác cũng không để bụng lâu.', 0);
}
function xomEat() {
  const M = XOM.m.man; if (M.s < 2) { toast('Cô Mận chưa quen anh lắm. Giúp cô vài việc đã.', 3); return; } if (G.t < M.eat) { toast('Vừa ăn no xong, lát nữa hẵng ăn tiếp', 3); return; }
  M.eat = G.t + 420; fadeFlash(); clHeal(1); P.hp = PLAYER_HP; TRO.rest = Math.max(TRO.rest, 300); htAdd('quan', 1); storySay('Cô Mận', pick(['Cá kho với canh chua đấy, ăn đi cho nóng!', 'Ăn thêm bát nữa đi, cô nấu nhiều lắm!']), 0); toast('Bữa cơm nhà: đầy máu, 5 phút tới thêm kinh nghiệm', 4); save();
}
function xomBang() {
  const M = XOM.m.sau; if (M.s < 2) { toast('Chú Sáu chưa tin anh lắm. Giúp chú vài việc đã.', 3); return; } if (G.t < M.eat) { toast('Chú Sáu vừa cho rồi, lát nữa quay lại', 3); return; }
  const n = Math.min(CHE_BAG - CHE.bang, M.s >= 4 ? 3 : 1); if (n <= 0) { toast('Túi anh đầy băng gạc rồi', 3); return; } M.eat = G.t + 420; CHE.bang += n; sfxPickup(); storySay('Chú Sáu', 'Cầm lấy. Đánh nhau ít thôi, máu mày cũng là máu đấy.', 0); toast('Nhận ' + n + ' cuộn băng gạc', 3); save();
}
function xomTra() {
  const M = XOM.m.nu; if (M.s < 2 && !clPay(5000)) return; clHeal(0.2); htAdd('quan', 1); const id = KT.off ? null : ktNext(), K = id && KT_WHO[id];
  if (K && M.s >= 2) { storySay('Bà Nụ', 'Bà nghe nói có đứa đang hỏi thăm cháu khắp phố đấy.', 0); toast('Người đang tìm anh: ' + K.name + (KT.t < 90 ? ', sắp tới nơi rồi!' : ''), 5); }
  else storySay('Bà Nụ', pick(['Trà đá đây, mát tới tận ruột!', 'Chuyện xóm này bà biết hết, cứ hỏi bà!']), 0);
}
function xomXe() {
  const M = XOM.m.tu, n = xomOf('tu'); let v = null, bd = 170; for (const q of vehicles) if (!q.boat && !q.driver && (q === P.lastCar || q.role === 'loose' || q.role === 'player') && dist(q.x, q.y, n.x, n.y) < bd) { bd = dist(q.x, q.y, n.x, n.y); v = q; }
  if (!v) { storySay('Bác Tư', 'Xe đâu? Dắt lại gần đây bác mới sửa được chứ!', 0); return; }
  if (v.hp >= v.maxHp - 1 && !v.dead) { storySay('Bác Tư', 'Xe còn ngon chán, sửa cái gì mà sửa!', 0); return; } if (M.s < 2 && !clPay(20000)) return;
  Object.assign(v, { hp: v.maxHp, dead: false, wreck: false, fireT: 0, burnT: 0, flip: null, upside: false }); repairParts(v); fadeFlash(); sfxCock(); storySay('Bác Tư', 'Xong! Chạy êm ru, bác bảo hành tới đầu ngõ.', 0);
}

/* ---------- giving a hand ---------- */
const XOM_BOX = { man: ['cặp lồng cơm', 'cho đứa cháu làm ca đêm'], sau: ['gói đồ cầm', 'trả lại cho khách quen'], nu: ['ấm trà nóng', 'cho mấy ông đánh cờ'], tu: ['cái săm xe', 'cho khách đang chết máy'] };
function xomJob(id, kind) {
  const M = XOM.m[id], K = XOM_K[id], n = xomOf(id); if (G.mission) return false; if (G.t < M.t) { toast(K.who + ': giờ chưa có việc gì, lát nữa ghé lại nhé', 3); return false; }
  const L = ['giao', 'duoi', 'meo'].filter(k => k !== XOM.last); kind = kind || pick(L); XOM.last = kind;
  const m = { id: 'xom', c: { id: 'xom', who: K.who, x: n.x, y: n.y }, kind, by: id, stage: 'di', time: 0, obj: '', sub: '', earned: 0, bc: { k: '' }, dest: null };
  if (kind === 'giao') {
    const p = randomSidewalkPoint(260, 640, n.x, n.y), d = dist(p.x, p.y, n.x, n.y); m.dest = { x: p.x, y: p.y }; m.time = Math.round(d / 24 + 45); m.box = XOM_BOX[id];
    const q = spawnPedFree(p.x, p.y); Object.assign(q, { role: 'customer', state: 'wait', x: p.x, y: p.y }); m.ped = q; m.obj = 'Mang <b>' + m.box[0] + '</b> tới điểm đánh dấu';
    toast('Mang ' + m.box[0] + ' ' + m.box[1] + '. Đi nhanh kẻo nguội!', 4);
    if (id === 'man') storySay('Cô Mận', 'Mang giúp cô cái này với, cô đang dở tay!', 0); else if (id === 'sau') storySay('Chú Sáu', 'Đưa tận tay người ta cho chú. Đừng có mở ra xem!', 0); else if (id === 'nu') storySay('Bà Nụ', 'Chân bà đau, cháu mang giúp bà một đoạn nhé!', 0); else storySay('Bác Tư', 'Khách chết máy giữa đường, chạy ra đưa giúp bác!', 0);
  } else if (kind === 'duoi') {
    G.mission = m; const s = gangSpot(n.x, n.y, 46, 120, false) || { x: n.x + 60, y: n.y }, c = spawnCrew(s.x, s.y, BC_DEF, 2); Object.assign(c, { moveT: 1e9, home: null, called: true }); for (const e of c.members) { e.hp = e.max = 60 + HT.ch * 12; e.inf = true; } gangProvoke(c); m.crew = c; m.obj = 'Đuổi <b>hai tên thu tiền bảo kê</b>';
    if (id === 'man') storySay('Cô Mận', 'Lại hai thằng đòi tiền bảo kê kìa! Đuổi chúng nó đi cháu!', 0); else if (id === 'sau') storySay('Chú Sáu', 'Hai thằng nhãi kia tới đòi tiền chú. Dạy chúng nó phép tắc đi!', 0); else if (id === 'nu') storySay('Bà Nụ', 'Ối giời ơi, chúng nó lại tới lật bàn của bà rồi!', 0); else storySay('Bác Tư', 'Hai đứa kia định cuỗm đồ nghề của bác kìa!', 0);
  } else {
    let s = null; for (let k = 0; k < 12 && !s; k++) { const q = freeSpotNear(n.x, n.y, 110, 300, true) || freeSpotNear(n.x, n.y, 90, 300, false); if (q && !onRoadway(q.x, q.y)) s = q; } if (!s) s = randomSidewalkPoint(110, 420, n.x, n.y);
    XOM.cat = petSpawn(true, s.x, s.y); XOM.cat.lost = true; XOM.cat.c = rgb01('#e0964a'); m.time = 150; m.obj = 'Tìm <b>con mèo vàng</b> đi lạc'; toast('Mèo lạc quanh đây thôi. Lại gần thì đi chậm hoặc ngồi xuống kẻo nó chạy.', 5);
    if (id === 'man') storySay('Cô Mận', 'Con Vàng nhà cô đi đâu mất từ sáng, tìm giúp cô với!', 0); else if (id === 'sau') storySay('Chú Sáu', 'Con mèo của chú lại chuồn rồi. Tìm nó về, chú hậu tạ!', 0); else if (id === 'nu') storySay('Bà Nụ', 'Mèo của bà đi lạc rồi, bà lo quá cháu ơi!', 0); else storySay('Bác Tư', 'Con mèo nhà bác nhảy đâu mất, cháu nhanh chân tìm hộ!', 0);
  }
  G.mission = m; sfxStart(); return true;
}
function xomJobTick(m, dt) {
  if (P.downT > 0 && G.over) return;
  if (m.kind === 'giao') {
    m.time -= dt; m.sub = 'CÒN ' + fmtTime(m.time) + ' · ' + Math.round(dist(P.x, P.y, m.dest.x, m.dest.y) / 10) + ' M'; const d = dist(P.x, P.y, m.dest.x, m.dest.y);
    if (d < (P.car ? 46 : 26) && (!P.car || P.car.speed < 60)) { if (m.ped) { m.ped.act = 'wave'; m.ped.actT = 2; } xomDone(m); } else if (m.time <= 0) xomFail(m, 'Tới muộn quá, người ta đi mất rồi');
  } else if (m.kind === 'duoi') {
    const left = m.crew.members.filter(e => !gangBeaten(e)).length; m.sub = 'CÒN ' + left + ' TÊN'; if (!left) xomDone(m); else if (dist(P.x, P.y, m.c.x, m.c.y) > 620) xomFail(m, 'Anh bỏ mặc ' + m.c.who + ' mà đi');
  } else {
    const a = XOM.cat; if (m.stage === 've') { m.sub = 'Bế nhẹ tay thôi'; if (dist(P.x, P.y, m.c.x, m.c.y) < 34) xomDone(m); return; } m.time -= dt;
    if (!a || !HON.pets.includes(a)) { if (a) HON.pets.push(a); else { xomFail(m, 'Không thấy mèo đâu'); return; } } const d = dist(a.x, a.y, P.x, P.y), ho = dist(a.x, a.y, m.c.x, m.c.y);
    if (ho > 460) { a.st = 'idle'; a.t = 3; a.x = lerp(a.x, m.c.x, 0.3); a.y = lerp(a.y, m.c.y, 0.3); }
    m.sub = (d > 260 ? 'LẠNH NGẮT' : d > 170 ? 'HƠI ẤM ẤM' : d > 90 ? 'NÓNG RỒI ĐẤY' : 'NGHE TIẾNG MEO MEO, NÓ Ở NGAY GẦN!') + ' · ' + fmtTime(m.time);
    if (d < 90 && G.t > (a.meo || 0)) { a.meo = G.t + 3; petSound(a); } if (m.time <= 0) xomFail(m, 'Trời ơi, tìm mãi chẳng thấy mèo');
  }
}
function xomCatGot() { const a = XOM.cat, m = G.mission; XOM.cat = null; const i = HON.pets.indexOf(a); if (i >= 0) HON.pets.splice(i, 1); petSound(a); sfxPickup(); if (m && m.id === 'xom') { m.stage = 've'; m.dest = { x: m.c.x, y: m.c.y }; m.obj = 'Mang mèo về cho <b>' + m.c.who + '</b>'; } toast('Bế được mèo rồi, mang về thôi!', 3); }
function xomClean(m) { if (XOM.cat) { const i = HON.pets.indexOf(XOM.cat); if (i >= 0) HON.pets.splice(i, 1); XOM.cat = null; } if (m.crew) for (const e of m.crew.members) if (!gangBeaten(e)) { e.state = 'run'; e.tgt = null; } }
function xomFail(m, t) { xomClean(m); XOM.m[m.by].t = G.t + 60; endMission(false, t); }
function xomDone(m) {
  const id = m.by, M = XOM.m[id]; M.n++; M.t = G.t + 90; xomClean(m); endMission(true, m.c.who + ' cảm ơn anh', { giao: 40000, duoi: 70000, meo: 50000 }[m.kind]); xomAdd(id, m.kind === 'duoi' ? 2 : 1); xpGain(35, 'giúp hàng xóm');
  for (const q of XOM_IDS) if (q !== id && XOM.m[q].s < 1 && XOM.m[q].s > -3) xomAdd(q, 1, true);   // word gets round
  if (id === 'man') storySay('Cô Mận', pick(['Cảm ơn cháu nhé, được việc quá!', 'Có cháu trong xóm đỡ hẳn!']), 0); else if (id === 'sau') storySay('Chú Sáu', pick(['Khá lắm nhóc. Chú ghi nhận.', 'Làm ăn gọn gàng đấy, chú thích.']), 0);
  else if (id === 'nu') storySay('Bà Nụ', pick(['Ngoan quá, bà quý cháu lắm!', 'Trời Phật phù hộ cho cháu!']), 0); else storySay('Bác Tư', pick(['Nhanh thế! Bác nợ cháu một chầu nhé.', 'Được đấy, thanh niên phải thế chứ!']), 0);
  if (M.s === 2) toast({ man: 'Từ giờ anh được ăn cơm ở nhà Cô Mận', sau: 'Từ giờ Chú Sáu cho anh băng gạc', nu: 'Từ giờ Bà Nụ báo tin khi có người rình anh', tu: 'Từ giờ Bác Tư sửa xe giúp anh' }[id], 5);
  else if (M.s >= 4 && XOM_IDS.every(q => XOM.m[q].s >= 4) && !XOM.done) toast('Cả xóm đều quý anh! Sang nói chuyện với Cô Mận nhé', 6); save();
}

/* ---------- making trouble ---------- */
const XOM_BAD = { hitped: 1, punch: 1, shootped: 2, carjack: 1 };
function xomCrime(kind) {   // from crime()
  const k = XOM_BAD[kind]; if (!k || XOM.off || G.t < XOM.badT || !xomIn(P.x, P.y) || G.mission && G.mission.id === 'story') return; XOM.badT = G.t + 7; let n = 0;
  for (const id of XOM_IDS) { const a = xomS(id); xomAdd(id, -k, true); n = Math.max(n, XOM.m[id].s <= -3 && a > -3 ? 2 : 1); }
  toast(n > 1 ? 'Cả xóm nhìn thấy hết. Họ đóng cửa, không tiếp anh nữa!' : 'Hàng xóm nhìn thấy hết rồi đấy! Ai cũng bớt quý anh', 4); if (n > 1) storySay('Cô Mận', 'Bà con ơi, nó lại quậy kìa! Đóng cửa hết lại!', 0); save();
}

/* ---------- each frame ---------- */
// from clDetour: walkers step out toward the kerb past them
function xomDetour(p) {
  if (XOM.off) return; for (const n of XOM.N) { if (n.kx === undefined || !xomHere(n)) continue; const ox = p.x - n.x, oy = p.y - n.y; if (Math.abs(ox) > 40 || Math.abs(oy) > 40 || Math.abs(ox * n.kx + oy * n.ky) > 9) continue;
    const len = n.id === 'man' ? 0 : 8, u = Math.abs((ox - Math.cos(n.a) * len) * -n.ky + (oy - Math.sin(n.a) * len) * n.kx) - len - 4, k = u < 0 ? 1 : u > 12 ? 0 : 1 - u / 12, w = 9.5 - (ox * n.kx + oy * n.ky); if (k > 0 && w > 0) { p.x += n.kx * w * k; p.y += n.ky * w * k; } }
}
function xomTick(dt) {
  if (XOM.off) return; if (XOM.feast > 0) xomFeastTick(dt);
  // Bà Nụ rings before somebody jumps the player
  if (!KT.off && !KT.on && !KT.duel && KT.t > 0 && KT.t < 9 && xomS('nu') >= 2 && ktFree() && G.t > XOM.warn && ktNext()) { XOM.warn = G.t + 90; KT.t = 13; storySay('Bà Nụ', 'Cháu ơi, có đứa lạ mặt đang rình cháu đấy! Cẩn thận!', 0); toast('📞 BÀ NỤ BÁO TIN: sắp có người chặn đường anh. Chuẩn bị đi!', 6); sfxPickup(); }
  // a fight in the lane: slippers, brooms and flower pots come flying
  const O = KT.on || (G.mission && G.mission.crew && G.mission.id !== 'xom' ? G.mission : null);
  if (O && O.crew && XOM.help !== O.crew && P.active && xomIn(P.x, P.y) && XOM_IDS.filter(id => xomS(id) >= 3).length >= 2) {
    const L = O.crew.members.filter(e => !gangBeaten(e) && dist(e.x, e.y, P.x, P.y) < 260); if (L.length && L.some(e => dist(e.x, e.y, P.x, P.y) < 120)) { XOM.help = O.crew; storySay('Bác Tư', 'Bà con ơi, ra đây! Đánh cho chúng nó một trận!', 0); toast('Cả xóm xông ra giúp anh!', 4); for (const e of L) { const l = e === O.e ? 0.2 : 0.6; gangHurt(e, e.max * l, rr(-1, 1), rr(-1, 1), 'mate'); smoke(e.x, e.y, false, false); } sfxThud(P.x, P.y); }
  }
  // nobody walks through the tea table or the tools
  if (!P.car && P.active) for (const n of XOM.N) { if (n.id === 'sau' || !xomHere(n)) continue; const r = n.id === 'man' ? 5 : 9, ox = n.id === 'man' ? n.x : n.x + Math.cos(n.a) * 9, oy = n.id === 'man' ? n.y : n.y + Math.sin(n.a) * 9, d = dist(P.x, P.y, ox, oy); if (d < r && d > 0.01) { P.x = ox + (P.x - ox) / d * r; P.y = oy + (P.y - oy) / d * r; } }
}

/* ---------- the whole lane at one table ---------- */
function xomFeast() {
  const n = xomOf('man'); XOM.done = 1; XOM.feast = 40; XOM.fs = 0; XOM.ft = 0.5; XOM.fx = n.x; XOM.fy = n.y; fadeFlash(); G.money += 300000; xpGain(200, 'tình làng nghĩa xóm'); P.hp = PLAYER_HP; CHE.bang = CHE_BAG; TRO.rest = Math.max(TRO.rest, 600);
  bigMsg('BỮA CƠM XÓM', 'Cả xóm góp gạo thổi cơm chung · +' + fmtMoney(300000), 'good', 5); sfxSuccess(); save();
}
function xomFeastTick(dt) {
  XOM.feast -= dt; if ((XOM.ft -= dt) > 0 || XOM.fs > 4) return; XOM.ft = 6.5; const k = XOM.fs++;
  if (k === 0) storySay('Cô Mận', 'Ngồi xuống đây cháu! Hôm nay cả xóm ăn chung một mâm!', 0); else if (k === 1) storySay('Bác Tư', 'Dzô! Uống mừng thằng cháu quý của xóm!', 0);
  else if (k === 2) storySay('Bà Nụ', 'Bà sống ở đây bốn chục năm, chưa thấy đứa nào được như cháu.', 0); else if (k === 3) storySay('Chú Sáu', 'Phố này không ngủ, nhưng xóm này lúc nào cũng có người chờ mày về.', 0);
}
// where each one sits at the feast
function xomSeat(k) { const n = xomOf('man'), ca = Math.cos(n.a), sa = Math.sin(n.a), cx = n.x + ca * 3, cy = n.y + sa * 3, a = k * TAU / 4 + TAU / 8; return [cx + Math.cos(a) * 8.8, cy + Math.sin(a) * 8.8, a + Math.PI, cx, cy]; }

/* ---------- drawing ---------- */
// the boards of Bà Nụ and Bác Tư stay out all night (called from initScene next to buildPhoViet)
function buildXom() {
  if (XOM.off) return;
  for (const [id, t, c, h] of [['nu', 'TRÀ ĐÁ BÀ NỤ', '#2f7a42', 17], ['tu', 'SỬA XE BÁC TƯ', '#1f4f8a', 20]]) {
    const n = xomOf(id); if (!n) continue; const ch = chunkAt(n.x, n.y), g = ch.g.solid, ca = Math.round(Math.cos(n.a)), sa = Math.round(Math.sin(n.a)), Q = (u, w) => [n.x + ca * u - sa * w, n.y + sa * u + ca * w];
    const B = (u0, u1, w0, w1, y0, y1, col) => { const a = Q(u0, w0), b = Q(u1, w1); g.box(Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), rgb01(col)); };
    for (const w of [-3.4, 3]) B(-5.4, -5, w, w + 0.4, 0, h, '#7a5232'); B(-5.6, -5, -4.6, 4.6, h, h + 4.4, c);
    for (const e of [1, -1]) { const q = Q(e > 0 ? -4.94 : -5.66, 0); pvText(ch, t, '#f4f1ea', 'shop', q[0], h + 2.2, q[1], sa * e, -ca * e, 8.6, 2.6); }
  }
}
function xomMesh() {
  if (IM.xomNu !== undefined) return; const C = rgb01, g = new Geo(), t = new Geo(), f = new Geo(), W = '#7a5232';
  const box = (q, a, c, col) => q.box(a[0], a[1], a[2], c[0], c[1], c[2], C(col));
  const cy = (q, x, z, y0, y1, r, n, c) => { c = C(c); q.cyl(x, z, y0, y1, r, n, c, c); };
  // both sets are 11 wide: they stand between the wall and the walkers
  // Bà Nụ: the low table with the jar, the glasses, the pipe; plastic stools; ahead is +x
  box(g, [5, 0, -5], [12, 0.4, 5], '#5e4028'); for (const x of [5.4, 11.2]) for (const z of [-4.6, 4.2]) box(g, [x, 0, z], [x + 0.5, 4, z + 0.5], W); box(g, [5, 4, -5], [12, 4.5, 5], '#94663e');
  cy(g, 8.6, 0, 4.5, 8.4, 1.5, 12, '#cfe0dc'); cy(g, 8.6, 0, 8.4, 8.9, 1.2, 12, '#c0392b'); cy(g, 6.6, 2.6, 4.5, 6.4, 0.9, 10, '#6d3b22'); for (let k = 0; k < 5; k++) cy(g, 10.4 - (k % 2) * 1.3, -4 + k * 0.95, 4.5, 5.9, 0.36, 8, k % 2 ? '#b98a3a' : '#e6efe9'); box(g, [6, 4.5, -4.4], [8, 5.6, -2.4], '#e9c46a');
  for (const [x, z, c] of [[15, -3, '#c0392b'], [15, 2.6, '#2f6fae']]) { cy(g, x, z, 2.4, 2.8, 1.5, 10, c); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, [x + u - 0.2, 0, z + v - 0.2], [x + u + 0.2, 2.4, z + v + 0.2], c); }
  // Bác Tư: the tool chest, tyres, the pump, the board with a tyre on it
  box(t, [6, 0.3, -4], [11, 3.6, 2.4], '#c2473a'); box(t, [6.3, 3.6, -3.6], [10.7, 4, 2], '#8a8f96'); for (let k = 0; k < 4; k++) box(t, [6.9 + k * 0.9, 4, -3 + k * 0.3], [7.2 + k * 0.9, 4.3, 1.2], '#c9cfd4');
  for (const [x, z, y] of [[14, 1.6, 0], [14.2, 1.8, 1.3], [13.8, 1.5, 2.6]]) { cy(t, x, z, y, y + 1.2, 3, 16, '#1d1e20'); cy(t, x, z, y + 1.2, y + 1.25, 1.7, 14, '#6b7076'); }
  cy(t, 9, 4.4, 0, 1, 1.4, 10, '#33363c'); cy(t, 9, 4.4, 1, 6.4, 0.5, 8, '#e0b53a'); box(t, [7.6, 6.4, 4.2], [10.4, 6.8, 4.6], '#33363c');
  // the feast: a mat, the round tray and what is on it, stools
  cy(f, 0, 0, 0.1, 0.35, 8.6, 20, '#c2a24e'); cy(f, 0, 0, 0.35, 0.6, 7.6, 20, '#a33b32'); cy(f, 0, 0, 0.6, 3.4, 1, 8, W); cy(f, 0, 0, 3.4, 3.8, 5.6, 20, '#c9cfd4');
  for (let k = 0; k < 7; k++) { const a = k * TAU / 7, x = Math.cos(a) * 3.8, z = Math.sin(a) * 3.8; cy(f, x, z, 3.8, 4.4, 1.1, 10, '#f4f1ea'); cy(f, x, z, 4.4, 4.7, 0.85, 8, ['#c9743a', '#3c8a4a', '#d8b04a', '#b8452f', '#e9e2cf', '#6d3b22', '#4f9b4a'][k]); } cy(f, 0, 0, 3.8, 5.6, 1.6, 12, '#9aa0a4'); cy(f, 0, 0, 5.6, 5.9, 1.4, 10, '#f7f4ea');
  IM.xomNu = glInst(g, 1); IM.xomTu = glInst(t, 1); IM.xomF = glInst(f, 1);
}
function xomDraw(dq, shadowA) {   // from drawWorldDynamic
  if (XOM.off || ZG.on) return; const sh = (x, y, r) => qPush(dq, x, 0.5, y, 0, r, r, ...atCell(AT.shadow), 0, 0, 0, shadowA);
  if (XOM.feast > 0) {
    xomMesh(); const s0 = xomSeat(0); if (!inView(s0[3], s0[4], 40)) return; if (IM.xomF) instPush(IM.xomF, s0[3], 0, s0[4], 0, 0, 0, 1, 1, 1, 1, 0.03);
    XOM_IDS.forEach((id, k) => { const [x, y, a] = xomSeat(k); person(XOM_K[id].look, x, y, a, 'pass', G.t + k * 3, false, { ez: 0, y: CL_SIT, job: 'drink', act: k === XOM.fs - 1 ? 'talk' : null, emo: 'happy', tm: G.t + k * 2, see: k < 3 }); sh(x, y, 15); }); return;
  }
  for (const n of XOM.N) {
    if (n.id === 'sau' || !xomHere(n) || !inView(n.x, n.y, 40)) continue; const bad = XOM.m[n.id].s <= -3, busy = n.talk > G.t, sit = n.K.sit && !busy, near = dist(n.x, n.y, P.x, P.y) < 60;
    if (n.id !== 'man') { xomMesh(); const g = n.id === 'nu' ? IM.xomNu : IM.xomTu; if (g) instPush(g, n.x, 0, n.y, -n.a, 0, 0, 1, 1, 1, 1, 0); }
    const a = busy ? Math.atan2(P.y - n.y, P.x - n.x) : bad ? n.a + Math.PI : n.a;   // turned away from the one who made trouble
    person(n.K.look, n.x, n.y, a, sit ? 'pass' : 'walk', G.t + n.ph, false, { ez: 0, y: sit ? CL_SIT : 0, act: busy ? 'talk' : near && !bad && !sit && Math.sin(G.t * 0.7 + n.ph) > 0.5 && XOM.m[n.id].s > 1 ? 'wave' : bad && near ? 'cross' : null, emo: bad ? 'angry' : XOM.m[n.id].s > 1 ? 'happy' : 'calm', tm: G.t + n.ph, see: !bad, job: sit ? 'serve' : undefined, vary: true }); sh(n.x, n.y, 15);
  }
}
function xomTag() {   // the name and the hearts over the head
  if (XOM.off || ZG.on || XOM.feast > 0 || G.state !== 'play') return;
  for (const n of XOM.N) { if (!xomHere(n) || dist(n.x, n.y, P.x, P.y) > 150 || !inView(n.x, n.y, 20) || HOMES.inside) continue; const p = project(n.x, n.K.sit ? 20 : 25, n.y, _pp); if (!p) continue; const s = XOM.m[n.id].s; tagPill(n.K.who + ' ' + (s < 0 ? '💔' : s ? '❤' + s : ''), p.x, p.y - 12, s <= -3 ? '#8a90a0' : s < 0 ? '#c98a5a' : '#ff7aa0', false); }
}
function xomMap(c, pos, S0, u, mini, mapHit) {
  if (XOM.off) return; for (const n of XOM.N) { if (n.id === 'sau' || n.id === 'man' && mini) continue; const [x, y] = pos(n.x, n.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue; trIcon(c, x, y, (mini ? 0.56 : 0.85) * u, n.K.i, n.K.col); if (mapHit) mapHit(x, y, 11 * u, n.K.who + ' · ' + n.K.what + ' · ' + xomMood(XOM.m[n.id].s)); }
}
const xomSaveData = () => ({ s: XOM_IDS.map(id => XOM.m[id].s), n: XOM_IDS.map(id => XOM.m[id].n), d: XOM.done });
function xomRestore(d) { const o = d && typeof d === 'object' ? d : {}; xomNew(); XOM_IDS.forEach((id, k) => { XOM.m[id].s = clamp((o.s || [])[k] | 0, -5, 5); XOM.m[id].n = Math.max(0, (o.n || [])[k] | 0); }); XOM.done = o.d ? 1 : 0; XOM.feast = 0; XOM.cat = null; XOM.help = null; XOM.badT = XOM.warn = 0; }
