/* =====================================================================
   BẢNG TIN: a tab of the phone (6zz2-dienthoai.js) where the people of the town post about what the player has
   just done (người dùng chọn 24/12/2026). tinPost(kind, vars, by) writes one: the words come from TIN_K, the writer
   from TIN_WHO, comments and likes keep coming for a few minutes. What happened is noticed in three ways: crime()
   (tinCrime, only when somebody was near enough to see), dlyAdd() (tinDo) and a look at the game once a second
   (tinLook: stars, gang, territory, story, level, villas, weather). In between people talk about themselves.
   TIN.love (-100…100): what the town thinks of the player, moved by the kinds' mood and by the player's answers.
   Saved as 'bg'. Nothing here changes money or stars.
   ===================================================================== */
const TIN = { L: [], un: 0, love: 0, cd: {}, gap: 0, t: 1, idle: 150, was: null, open: -1, n: 0, told: 0, wait: [] }, TIN_MAX = 24, TIN_ONCE = ['story', 'villa', 'gang', 'zone', 'level', 'zev', 'race', 'heistx'];
const TIN_WHO = [['🍜', 'Cô Ba phở gia truyền'], ['🛵', 'Shipper Tuấn'], ['👵', 'Bà Tư tổ 5'], ['📸', 'Tèo Vlog'], ['🧋', 'Trân trà sữa'], ['👴', 'Bác Năm cờ tướng'], ['🎧', 'DJ Kem'], ['🚕', 'Tài xế Dũng'], ['💇', 'Tiệm tóc Hương'], ['🏍️', 'Hội Mê Xe Phố'], ['🏘️', 'Cư dân Phố Không Ngủ'], ['🐶', 'Mẹ của Bơ'], ['🧑‍🎓', 'Sinh viên năm nhất'], ['🔧', 'Thợ máy Lực'], ['🥖', 'Bánh mì Sáu Ngon']];
// mood: +1 the town likes it, -1 it does not, 0 neither. t: the post ({cho} the place, {n} a number, {ten} a name), cd: seconds before another of this kind
const TIN_K = {
  gunfire: { m: -1, cd: 420, t: ['Vừa nghe tiếng súng ở {cho}!! Ai ở gần đóng cửa lại đi mọi người.', 'Tưởng pháo Tết, hoá ra súng thật. {cho} dạo này ghê quá.', 'Đang ăn phở thì nghe đoàng đoàng, bỏ cả tô chạy. Ở {cho} nha.'] },
  shootped: { m: -1.6, cd: 500, t: ['Có người bị bắn ở {cho}. Người đi đường có làm gì đâu trời ơi.', 'Tôi tận mắt thấy ở {cho}. Tay vẫn còn run khi gõ mấy dòng này.'] },
  carjack: { m: -1, cd: 420, t: ['XE TÔI ĐÂU??? Đang chờ đèn đỏ ở {cho} thì có người mở cửa kéo tôi ra!', 'Cảnh báo: {cho} có người cướp xe giữa ban ngày. Nhớ khoá cửa nha cả nhà.', 'Ai thấy xe tôi chạy ngang thì nhắn giùm. Mất ở {cho}. Còn hộp cơm trên xe nữa.'] },
  hitped: { m: -1.2, cd: 420, t: ['Chạy xe kiểu gì tông cả người đi bộ ở {cho} vậy? Bằng lái mua ở chợ hả?', 'Xin chia buồn với cái chân của tôi. {cho}, chiều nay, một ông lái xe như phim.'] },
  punch: { m: -0.4, cd: 600, t: ['Đánh nhau ở {cho}, đông người xem hơn cả đá banh.', 'Có gì từ từ nói, sao cứ phải đấm nhau ở {cho}?'] },
  police: { m: -0.8, cd: 500, t: ['Có người dám đụng cả công an ở {cho}. Gan to hơn trời.', 'Còi hụ inh ỏi ở {cho}, xe công an móp cả đầu. Chuyện gì vậy mọi người?'] },
  stars: { m: -0.5, cd: 600, t: ['Cả đoàn xe công an vừa phóng qua {cho}! Đang rượt ai mà ghê vậy?', 'Trực thăng quét đèn khắp {cho}, con tôi tưởng người ngoài hành tinh.', 'Kẹt cứng ở {cho} vì công an chặn đường bắt người.'] },
  esc: { m: 0.3, cd: 500, t: ['Nghe nói người bị rượt lúc nãy thoát rồi. Chạy kiểu gì hay vậy trời?', 'Mất dấu luôn! Công an quay về tay không, tôi đứng ở {cho} thấy hết.', 'Đua với công an mà thắng, ai quay lại clip không cho xin với.'] },
  busted: { m: 0.2, cd: 300, t: ['Bắt được rồi nha mọi người, vừa thấy còng tay ở {cho}.', 'Lưới trời lồng lộng. {cho} tối nay ngủ ngon.'] },
  wasted: { m: 0.5, cd: 300, t: ['Xe cấp cứu vừa chở một người từ {cho} đi. Mong là không sao.', 'Có người gục ở {cho}. Ai rành sơ cứu thì chỉ mọi người với.'] },
  race: { m: 0.8, cd: 300, t: ['CÓ VÔ ĐỊCH MỚI! Đua đêm nay xem mà nổi da gà.', 'Vừa coi đua xe về, người thắng ôm cua sát sạt luôn. Đỉnh!', 'Ai chụp được xe về nhất đêm nay không? Xin làm hình nền.'] },
  zev: { m: 2.5, cd: 200, t: ['Đêm qua có người đứng chặn zombie cho cả khu phố. Cảm ơn anh, người lạ!', 'Con tôi hỏi siêu nhân có thật không. Tôi bảo: có, đêm qua ảnh đứng ở {cho}.', 'Còn sống để đăng bài này là nhờ một người. Ly trà đá của anh, quán tôi mời suốt đời.'] },
  sight: { m: 0.4, cd: 900, t: ['Hôm nay thấy có người đứng ngắm cảnh ở {cho} cả buổi. Phố mình đẹp mà ha.', 'Đi {cho} chưa cả nhà? Cuối tuần này rủ nhau đi.'] },
  job: { m: 0.7, cd: 700, t: ['Mới gặp anh kia làm việc nhanh gọn lẹ, dễ thương nữa. Phố cần thêm người như vậy.', 'Chấm 5 sao cho anh chạy việc hôm nay. Không lấy thêm đồng nào luôn.', 'Ai cần người làm việc uy tín thì tôi giới thiệu một anh, làm {n} việc rồi chưa hỏng việc nào to.'] },
  quan: { m: 0.5, cd: 1200, t: ['Hôm nay có khách quen ghé, ăn sạch tô còn khen ngon. Vui cả ngày!', 'Quán đông mà ai cũng vui vẻ. {cho} lúc này là đẹp nhất.'] },
  gang: { m: -0.3, cd: 60, t: ['Nghe đồn băng {ten} vừa có thêm người, mà người này không phải dạng vừa.', 'Băng {ten} dạo này đi đâu cũng thấy. Tôi né trước cho lành.'] },
  zone: { m: 0, cd: 400, t: ['Tường khu này sáng nay đổi màu sơn hết. Giờ nơi đây là của băng {ten} à?', '{cho} đổi chủ rồi. Được cái chủ mới giữ trật tự, xe để ngoài không mất.'] },
  story: { m: 0.9, cd: 60, t: ['Chuyện ở phố mình ngày càng giống phim. Có một anh tài xế cứ xuất hiện đúng lúc.', 'Ai biết anh Minh taxi không? Nghe kể mà tôi không tin nổi.', 'Tôi nợ anh tài xế đó một lời cảm ơn. Nếu anh đọc được: cảm ơn anh nhiều lắm.'] },
  level: { m: 0.4, cd: 60, t: ['Hồi mới tới phố ảnh còn đi bộ, giờ ai cũng nhớ mặt. Lên cấp {n} rồi đó!', 'Bảng xếp hạng dân chơi phố: có một cái tên leo nhanh thấy sợ.'] },
  villa: { m: 0.3, cd: 60, t: ['Biệt thự ở {cho} có chủ mới rồi! Dọn vô bằng xe gì mà êm ru.', 'Hàng xóm mới giàu quá, tôi mang bánh qua làm quen được không ta?'] },
  car: { m: 0.5, cd: 1500, t: ['Vừa thấy một chiếc xe thể thao xé gió qua {cho}, tiếng máy nghe mà nổi da gà.', 'Xe đẹp quá trời ở {cho}! Chủ xe là ai cho xin chụp ké một tấm.'] },
  heist: { m: -0.7, cd: 60, t: ['NÓNG: {ten} vừa bị cướp! Nghe nói mất tới {n}.', 'Tiệm vàng mà bị dọn sạch trong mấy phút, đúng như phim luôn. Mất {n} lận!', 'Sáng nay tính ghé {ten} mua nhẫn cưới, tới nơi thấy căng dây kín mít.'] },
  heistx: { m: 0.1, cd: 60, t: ['Có nhóm định cướp {ten} mà hụt. Bảo vệ kể lại tay còn run.', 'Cướp tiệm vàng thất bại, chạy trối chết. {ten} mai vẫn mở cửa nha.'] },
  // about nobody in particular
  bao: { m: 0, own: 1, cd: 900, t: ['Giông to quá, mái tôn nhà tôi vừa bay qua nhà hàng xóm. Ai thấy cho xin lại.', 'Trời này chỉ có nằm nhà ăn mì gói. Ai ngoài đường chạy chậm thôi nha.'] },
  mua: { m: 0, own: 1, cd: 1200, t: ['Mưa rồi, quần áo tôi đang phơi ở sân thượng…', 'Mưa ở {cho}, trú tạm mái hiên với năm người lạ. Tự nhiên thấy phố ấm.'] },
  dem: { m: 0, own: 1, cd: 1500, t: ['Hai giờ sáng rồi mà phố vẫn sáng đèn. Đúng là phố không ngủ.', 'Ai còn thức điểm danh. Tôi đang ăn bánh mì ở {cho}.'] },
  sang: { m: 0, own: 1, cd: 1500, t: ['Sáng nay nồi nước dùng ninh từ ba giờ, ghé quán sớm kẻo hết nha cả nhà.', 'Chào buổi sáng từ {cho}. Cà phê chưa mọi người?'] },
  doi: { m: 0, own: 1, cd: 500, t: ['Bơ nhà mình lại trốn đi chơi, lông vàng, hay cười. Ai gặp nhắn mình với.', 'Kẹt xe ở {cho}, tôi đã nghe hết ba tập truyện ma.', 'Bán lại nồi chiên không dầu, dùng đúng một lần rồi lên cân quá nên sợ.', 'Bác Năm vừa thắng 6 ván cờ liên tiếp. Mời cao thủ tới sạp báo.', 'Hôm nay được khách tip gấp đôi, đời đẹp ghê!', 'Có ai thấy đèn đường ở {cho} cứ chớp chớp không? Hay tại tôi thiếu ngủ.'] },
};
const TIN_CM = {
  up: ['Quá đỉnh!', 'Xin chữ ký với!', 'Phố mình có người tốt vậy mừng ghê.', 'Tôi cũng thấy nè, xác nhận là thật.', 'Người như vậy mới đáng nể.', 'Thả tim cho anh.', 'Ước gì gặp được ảnh ngoài đời.'],
  down: ['Sợ quá, tối nay khỏi ra đường.', 'Công an đâu hết rồi?', 'Biết mặt người này nha, né trước.', 'Hết nói nổi luôn.', 'Mẹ tôi dặn ở nhà là đúng.', 'Làm vậy mà coi được hả?', 'Phố mình trước giờ yên bình lắm mà…'],
  mid: ['Hóng.', 'Có clip không bạn?', 'Chấm một cái hóng tiếp.', 'Thiệt hay giỡn vậy?', 'Đọc mà cười xỉu.', 'Tôi ở gần đó mà không biết gì luôn.', 'Ai kể rõ hơn đi.'],
};
// the player's two answers and what the writer says to them
const TIN_RE = { up: [['Cảm ơn mọi người nha!', 3, ['Khiêm tốn dễ thương ghê!', 'Lần sau ghé quán tôi mời nước.']], ['Chuyện nhỏ thôi mà.', 1, ['Ngầu dữ vậy trời.', 'Nói câu này là tôi mê luôn.']]], down: [['Xin lỗi mọi người, là tôi…', 5, ['Biết nhận lỗi là tốt rồi, lần sau nhớ nhẹ tay.', 'Thôi bỏ qua, mà đừng có lần nữa nha.']], ['Rồi sao?', -5, ['Trời đất, gặp thứ dữ rồi.', 'Tôi chụp màn hình gửi công an nha.']]], mid: [['Hay quá, kể tiếp đi!', 1, ['Để tối tôi kể tiếp nha.', 'Haha có dịp trà đá kể cho nghe.']], ['Thả nhẹ cái like.', 1, ['Cảm ơn bạn hiền!', 'Like lại liền.']]] };
const tinMood = q => q.m > 0.25 ? 'up' : q.m < -0.25 ? 'down' : 'mid';
function tinCho() { const o = P.car || P; return placeName(o.x, o.y).toLowerCase().split(' ').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' '); }
function tinPost(kind, vars, by) {
  const K = TIN_K[kind]; if (!K || ZG.on || G.state === 'title' || TIN.cd[kind] > G.t) return false;
  if (!K.own && kind !== 'heist' && G.t < TIN.gap) { if (TIN_ONCE.includes(kind) && TIN.wait.length < 3) TIN.wait.push([kind, Object.assign({ cho: tinCho() }, vars), by]); return false; }
  TIN.cd[kind] = G.t + K.cd; TIN.gap = G.t + 22; const v = Object.assign({ cho: tinCho(), n: '', ten: '' }, vars), used = TIN.L.slice(0, 5).map(q => q.w), old = new Set(TIN.L.map(q => q.k)), T = K.t.map((_, i) => i).filter(i => !old.has(kind + i));
  const i = pick(T.length ? T : K.t.map((_, j) => j)), W = by || pick(TIN_WHO.filter(q => !used.includes(q[1]))), love = K.own ? 0 : K.m;
  TIN.L.unshift({ k: kind + i, a: W[0], w: W[1], t: K.t[i].replace(/\{(\w+)\}/g, (_, k) => v[k]), h: Math.floor(G.clock) % 1440, m: K.m, me: K.own ? 0 : 1, l: 1, to: Math.round(K.own ? rr(4, 60) : rr(40, 260) * (1 + Math.abs(K.m))), c: [], cn: 2 + Math.floor(Math.random() * 3), ct: rr(6, 16), lk: 0, re: 0, n: 1 }); if (TIN.L.length > TIN_MAX) TIN.L.length = TIN_MAX;
  if (TIN.open >= 0) TIN.open++; TIN.love = clamp(TIN.love + love * 4, -100, 100); TIN.n++; tinCount();
  if (!K.own && TIN.told < 3) { TIN.told++; toast('📰 ' + W[1] + ' vừa đăng bài về anh · ' + (IN.touch ? 'chạm nút điện thoại' : 'bấm U') + ', mục BẢNG TIN', 3.5); }
  return true;
}
function tinCount() { TIN.un = TIN.L.filter(q => q.n && q.me).length; }
/* ---------- noticing ---------- */
const TIN_CRIME = { gunfire: 'gunfire', shootped: 'shootped', shootgang: 'gunfire', carjack: 'carjack', hitped: 'hitped', punch: 'punch', stealpolice: 'police', rampolice: 'police', killpolice: 'police', shootpolice: 'police', killcop: 'police' };
function tinCrime(kind) { const k = TIN_CRIME[kind]; if (!k || TIN.cd[k] > G.t || G.t < TIN.gap) return; const o = P.car || P; let n = 0; for (const p of peds) if (dist2(p.x, p.y, o.x, o.y) < 90000 && ++n >= 2) break; if (n >= 2) tinPost(k); }
function tinDo(k, n) { if (k === 'race' || k === 'esc' || k === 'sight' || k === 'zev') tinPost(k); else if (k === 'quan' && Math.random() < 0.4) tinPost('quan'); else if (k === 'job' && Math.random() < 0.6) tinPost('job', { n: G.done }); }
function tinState() { return { st: G.stars, over: G.over, g: G.gang, z: ZONES.filter(zoneMine).length, s: STORY.done, lv: SKL.lv, v: btOwned().length }; }
function tinLook() {
  const a = TIN.was, b = TIN.was = tinState(); if (!a) return; const g = myGang(), ten = g ? g.name : 'mới';
  if (b.over && b.over !== a.over) tinPost(b.over); if (b.st >= 3 && a.st < 3) tinPost('stars');
  if (b.g !== a.g && g) tinPost('gang', { ten }); else if (b.z > a.z && g) tinPost('zone', { ten });
  if (b.s > a.s) tinPost('story'); if (b.v > a.v) tinPost('villa'); if (b.lv > a.lv && b.lv % 4 === 0) tinPost('level', { n: b.lv });
  if (P.car && P.car.type === 'sport' && P.car.speed > 380) tinPost('car');
}
function tinTick(dt) {
  if (G.state !== 'play' || !P.active || ZG.on) return;
  for (const q of TIN.L) { if (q.l < q.to) q.l = Math.min(q.to, q.l + dt * q.to / 200); if (q.cn > 0 && (q.ct -= dt) <= 0) { q.cn--; q.ct = rr(14, 50); tinSays(q, pick(TIN_CM[tinMood(q)])); } }
  if ((TIN.t -= dt) > 0) return; TIN.t = 1; tinLook(); if (TIN.wait.length && G.t >= TIN.gap) tinPost(...TIN.wait.shift());
  if ((TIN.idle -= 1) <= 0) { TIN.idle = rr(200, 380); const h = G.clock / 60 % 24, w = weatherKind(); tinPost(w === 'storm' ? 'bao' : w === 'rain' && Math.random() < 0.6 ? 'mua' : h < 4 && Math.random() < 0.6 ? 'dem' : h > 5 && h < 9 && Math.random() < 0.6 ? 'sang' : 'doi'); }
}
function tinSays(q, t, w) { if (q.c.some(c => c[1] === t)) return; q.c.push([w || pick(TIN_WHO.filter(x => x[1] !== q.w))[1], t]); if (q.c.length > 8) q.c.shift(); }
/* ---------- the tab ---------- */
const tinLove = () => TIN.love > 45 ? '🥰 Cả phố quý anh' : TIN.love > 12 ? '🙂 Phố có thiện cảm với anh' : TIN.love > -12 ? '😶 Phố chưa biết nghĩ gì về anh' : TIN.love > -45 ? '😠 Phố bắt đầu ngại anh' : '😱 Cả phố sợ anh';
function tinRender(L) {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  L.append(el('p', 'phNo tinLove', tinLove())); if (!TIN.L.length) L.append(el('p', 'phNo', 'Chưa có bài nào. Ra phố làm gì đó đi, thế nào cũng có người kể.'));
  TIN.L.forEach((q, i) => {
    const d = el('div', 'phMsg tin' + (q.n ? ' new' : '')), h = el('div', 'tinH'), b = el('b', '', q.w), t = el('em', '', String(Math.floor(q.h / 60)).padStart(2, '0') + ':' + String(q.h % 60).padStart(2, '0')); h.append(el('i', '', q.a), b, t);
    const row = el('div', 'tinR'), like = el('button', q.lk ? 'on' : '', (q.lk ? '❤️ ' : '🤍 ') + fmtInt(Math.floor(q.l) + q.lk)), cm = el('button', '', '💬 ' + q.c.length + (TIN.open === i ? ' ▴' : ' ▾'));
    like.setAttribute('aria-label', 'Thích bài này'); like.addEventListener('click', () => { sfxClick(); q.lk ^= 1; tinAgain(); }); cm.addEventListener('click', () => { sfxClick(); TIN.open = TIN.open === i ? -1 : i; tinAgain(); }); cm.setAttribute('aria-expanded', String(TIN.open === i)); row.append(like, cm); d.append(h, el('p', '', q.t), row);
    if (TIN.open === i) {
      for (const c of q.c) { const p = el('p', 'tinC' + (c[0] === 'Anh' ? ' me' : '')); p.append(el('b', '', c[0]), ' ' + c[1]); d.append(p); }
      if (!q.re) { const r = el('div', 'tinR'); TIN_RE[tinMood(q)].forEach(R => { const x = el('button', '', R[0]); x.addEventListener('click', () => { sfxClick(); q.re = 1; q.c.push(['Anh', R[0]]); tinSays(q, pick(R[2]), q.w); if (q.me) TIN.love = clamp(TIN.love + R[1], -100, 100); tinAgain(); }); r.append(x); }); d.append(r); }
    }
    q.n = 0; L.append(d);
  });
  tinCount();
}
function tinAgain() { const L = document.getElementById('phList'), y = L.scrollTop; phRender(); L.scrollTop = y; }
/* ---------- save ---------- */
const tinSaveData = () => ({ v: Math.round(TIN.love), t: TIN.told, l: TIN.L.slice(0, 12).map(q => [q.k, q.a, q.w, q.t, q.h, q.m, q.me, Math.floor(q.l), q.to, q.c.slice(-4), q.lk, q.re, q.n]) });
function tinRestore(s) {
  const n = (v, a, b) => Number.isFinite(+v) ? clamp(+v, a, b) : a, t = (v, m) => typeof v === 'string' ? v.slice(0, m) : ''; TIN.love = s ? n(s.v, -100, 100) : 0; TIN.told = s ? n(s.t, 0, 3) : 0; TIN.cd = {}; TIN.wait = []; TIN.gap = 0; TIN.was = null; TIN.open = -1; TIN.idle = 150;
  TIN.L = s && Array.isArray(s.l) ? s.l.filter(q => Array.isArray(q) && t(q[3], 9)).slice(0, TIN_MAX).map(q => ({ k: t(q[0], 20), a: t(q[1], 8), w: t(q[2], 40), t: t(q[3], 240), h: n(q[4], 0, 1439) | 0, m: n(q[5], -3, 3), me: q[6] ? 1 : 0, l: n(q[7], 0, 9999), to: n(q[8], 0, 9999), c: Array.isArray(q[9]) ? q[9].filter(c => Array.isArray(c)).slice(0, 8).map(c => [t(c[0], 40), t(c[1], 120)]) : [], cn: 0, ct: 9, lk: q[10] ? 1 : 0, re: q[11] ? 1 : 0, n: q[12] ? 1 : 0 })) : []; tinCount();
}
