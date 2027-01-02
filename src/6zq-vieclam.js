'use strict';
/* =====================================================================
   VIỆC LÀM THÊM (người dùng yêu cầu): chạy xe ôm (nhận ở bãi xe ôm), giao phở (cô Hằng),
   đứng bán bánh mì (trò chọn đúng bánh khách gọi), đòi nợ thuê hài hước (anh Long Còi).
   Giao phở và đòi nợ dùng khung việc của 6zc-regjobs.js: VIEC_DEFS cùng dạng với REGJOB_DEFS, thêm
   careName, knock (câu khi bị xóc), spill (hỏng hết thì thua), ask(m, s, done) (hỏi chuyện ở mỗi điểm).
   ===================================================================== */
const VIEC = { mi: 0, no: 0, pho: 0, om: 0 };
const vlRegs = () => regions.filter(r => r.loop && (r.type === 'block' || r.type === 'downtown'));
const vlStops = (c, n, lo, hi, names) => { const L = vlRegs().map(r => stopOf(regLoopSpot(r), '')).filter(s => { const d = dist(s.x, s.y, c.x, c.y); return d > lo && d < hi && !solidAt(s.x, s.y); }).sort(() => Math.random() - 0.5).slice(0, n), nm = names.slice().sort(() => Math.random() - 0.5); return regChain(L, c.x, c.y, n).map((s, k) => Object.assign(s, { name: nm[k % nm.length] })); };
// a corner of the pavement for a giver: clear of the other givers, walls and stalls
function vlSpot(tx, ty) {
  const L = vlRegs().map(regLoopSpot).filter(s => !solidAt(s.x, s.y) && !circAt(s.x, s.y, 5) && !CONTACTS.some(c => dist(c.x, c.y, s.x, s.y) < 160) && !CL.V.some(V => dist(V.x, V.y, s.x, s.y) < V.len / 2 + 30) && !SHOPS.concat(BIZ, GANG_HQ).some(o => dist(o.x, o.y, s.x, s.y) < 120));
  return L.sort((a, b) => dist2(a.x, a.y, tx, ty) - dist2(b.x, b.y, tx, ty))[0] || { x: tx, y: ty, a: 0 };
}
// each debtor: who, the excuse, and what each way of asking brings (share of the debt, reaction)
const VL_DEBT = [
  { who: 'ANH TUẤN CÒI', n: 300000, say: '"Ơ hôm nay ngày chẵn, nhà em kiêng trả tiền ngày chẵn!"', o: [['Mai ngày lẻ em ngủ luôn trước cửa nhà anh', 1, 'Tuấn Còi tái mặt, vét sạch ví trả đủ'], ['Hát karaoke trước cửa nhà anh ta', 0.7, 'Hàng xóm góp tiền trả hộ cho đỡ ồn'], ['Xin lỗi vì đã làm phiền', 0, 'Tuấn Còi còn vay thêm anh cốc trà đá']] },
  { who: 'CHỊ HOA LÔ ĐỀ', n: 400000, say: '"Tối nay chị về bờ, mai trả gấp đôi, chị nằm mơ thấy số rồi!"', o: [['Chị cho em xin số, em mách chồng chị', 1, 'Chị Hoa trả ngay, dặn đừng để chồng biết'], ['Chờ tới 6 rưỡi tối xem kết quả', 0.2, 'Trượt. Chị Hoa trả được mỗi tiền lẻ'], ['Tính lại nợ bằng bàn tính cho chị xem', 0.6, 'Chị Hoa chóng mặt quá, trả hơn nửa']] },
  { who: 'ÔNG PHÚC CÁ CẢNH', n: 250000, say: '"Tiền tôi đổ hết vào con cá rồng này rồi, cậu nhìn nó mà xem!"', o: [['Thế em bế cá về nuôi trừ nợ', 1, 'Ông Phúc ôm bể cá, móc tiền trả đủ'], ['Khen cá đẹp rồi ngồi ngắm cùng', 0.5, 'Ông Phúc cảm động, trả một nửa'], ['Rủ ông ấy đi ăn gỏi cá', 0.8, 'Ông Phúc run quá, trả gần hết']] },
  { who: 'CẬU BÔ STREAMER', n: 350000, say: '"Anh ơi em đang live, donate về là em trả liền!"', o: [['Vào live đọc to số nợ cho cả nhà nghe', 1, 'Người xem donate rần rần, trả đủ nợ'], ['Rút dây mạng', 0.8, 'Cậu Bô khóc thét, chuyển khoản luôn'], ['Bấm theo dõi kênh rồi về', 0.1, 'Được cậu ấy tặng một cái tim']] },
  { who: 'BÁC NĂM NGỦ TRƯA', n: 280000, say: '"Suỵt, bác đang ngủ. Người đang ngủ không nợ ai cả."', o: [['Ngồi cạnh nhai kẹo lạc thật to', 1, 'Bác Năm chịu hết nổi, dậy trả tiền'], ['Hát ru cho bác ngủ tiếp', 0.3, 'Bác Năm cho ít tiền công hát'], ['Đặt năm cái đồng hồ báo thức', 0.9, 'Bác Năm trả nợ và mua lại năm cái đồng hồ']] },
];
const VIEC_DEFS = {
  vl_pho: { area: 'THÀNH PHỐ', g: 'giao', at: () => vlSpot(2200, 2650), who: 'Cô Hằng Phở', look: { shirt: '#d9485f', pants: '#2b2b33', skin: '#e4b896', hair: '#1a1410', hat: true }, careName: 'NƯỚC PHỞ', spill: 'Phở đổ hết ra đường rồi',
    knock: ['Cô Hằng gọi: Đổ nước của tôi rồi!', 'Bánh phở văng lên yên xe...', 'Khách nhắn: Ơ sao phở thành phở trộn?'],
    info: { who: 'CÔ HẰNG · PHỞ GIA TRUYỀN', title: 'Giao Phở Nóng', text: 'Bốn khách gọi phở cùng lúc. Chạy nhanh kẻo phở nguội, nhưng phanh gấp với đâm đụng là sánh hết nước. Phở còn đầy, còn nóng thì được boa nhiều.', pay: '180.000 – 380.000₫' },
    stops: c => vlStops(c, 4, 280, 1500, ['bác sĩ trực đêm', 'cậu sinh viên thức khuya', 'tiệm sửa xe', 'cô bán vải', 'chú bảo vệ', 'hội đánh cờ', 'chị gội đầu']),
    perStop: 13, perU: 1 / 235, hold: 1.2, care: true, holdText: 'ĐANG BƯNG PHỞ VÀO', pay: m => Math.min(380000, 120000 + Math.round(m.care) * 1400 + Math.round(m.time) * 2000), obj: s => 'Giao phở cho <b>' + s.name + '</b>', done: () => VIEC.pho++ },
  vl_no: { area: 'THÀNH PHỐ', g: 'truy', at: () => vlSpot(3500, 2100), who: 'Anh Long Còi', look: { shirt: '#f4f1e6', pants: '#c9b28a', skin: '#c99a6e', hair: '#141110', hat: false },
    info: { who: 'ANH LONG CÒI · CẦM ĐỒ', title: 'Đòi Nợ Bằng Mồm', text: 'Ba con nợ chây ì. Anh Long cấm động tay động chân, chỉ được dùng cái miệng. Chọn đúng câu thì họ trả đủ, chọn sai là về tay không.', pay: 'Một phần tiền đòi được, tối đa 420.000₫' },
    stops: c => { const D = VL_DEBT.slice().sort(() => Math.random() - 0.5); return vlStops(c, 3, 300, 1700, ['x']).map((s, k) => Object.assign(s, { name: D[k].who.toLowerCase().replace(/(^|\s)\S/g, q => q.toUpperCase()), debt: D[k] })); },
    perStop: 45, perU: 1 / 200, hold: 0.8, holdText: 'ĐANG GÕ CỬA', pay: m => 60000 + Math.round((m.got || 0) * 0.35), obj: s => 'Tới nhà <b>' + s.name + '</b> đòi nợ', done: () => VIEC.no++,
    ask: (m, s, next) => {
      const D = s.debt, o = D.o.slice().sort(() => Math.random() - 0.5);
      storyChoice(D.who + ' · NỢ ' + fmtMoney(D.n), D.say, o.map(q => q[0]), i => { const q = o[i], n = Math.round(D.n * q[1] / 1000) * 1000; m.got = (m.got || 0) + n; toast(q[2] + (n ? ' · đòi được ' + fmtMoney(n) : ''), 5); if (s.ped) { s.ped.emo = n ? 'sad' : 'happy'; s.ped.emoT = 6; } if (n) sfxCash(); else sfxFail(); next(); });
    } },
};
for (const id in VIEC_DEFS) {
  const D = VIEC_DEFS[id], p = D.at();
  CONTACTS.push({ id, g: D.g, who: D.who, x: p.x, y: p.y, a: p.a || 0, color: '#8fe08a', look: D.look, inside: false, area: D.area });
  MINFO[id] = Object.assign({}, D.info, { who: D.info.who + ' · VIỆC LÀM THÊM' });
}
// the person waiting at the next door (called each step from regJobUpdate)
function vlStopPed(m, s) {
  if (!VIEC_DEFS[m.c.id] || s.ped || dist2(P.x, P.y, s.x, s.y) > 520 * 520) return;
  const p = spawnPedFree(s.x, s.y); p.role = 'customer'; p.state = 'wait'; p.x = s.x; p.y = s.y; p.a = Math.PI / 2; if (s.debt) p.look = vnDress(/BÁC|ÔNG/.test(s.debt.who) ? 'old' : /CHỊ/.test(s.debt.who) ? 'baba' : 'xeom'); s.ped = p;
}

/* ---------- xe ôm: from any stand ---------- */
function xeomMenu(V) {
  if (G.mission) { toast('Đang có việc rồi, làm xong đã'); return; }
  storyChoice('BÃI XE ÔM', 'Chạy 3 cuốc, chạy êm được boa · khách chỉ đi xe máy', ['Nhận khách, chạy luôn', 'Ngồi tán gẫu'], i => {
    if (i === 0) { VIEC.om++; const c = CONTACTS.find(q => q.id === 'xeom'), [x, y] = clPt(V, 0, 0), [bx, by] = clPt(V, 2, 9); startMission(Object.assign({}, c, { x, y, bx, by, ba: Math.atan2(V.dy, V.dx) })); }
    else { const p = V.peds[0]; residentFriendly(V); if (p) pedSay(p, 'nvXeom', true); toast('Bác xe ôm: "' + CL_GOSSIP[Math.floor(Math.random() * CL_GOSSIP.length)] + '"', 6); }
  });
}

/* ---------- bánh mì: buy one, or stand in for the seller ---------- */
const VL_MI = [
  ['Cho anh cái trứng pa tê, đừng ớt nhé, anh đang nhiệt miệng!', 'Trứng + pa tê, không ớt', 'Trứng + pa tê, nhiều ớt', 'Chả + dưa góp, không ớt'],
  ['Em ăn chay cô ơi, mà cho em thêm rau thơm với!', 'Đậu + rau thơm', 'Chả lụa + rau thơm', 'Trứng + rau thơm'],
  ['Cho bác cái mềm mềm, bác rụng hết răng rồi!', 'Bánh mì hấp, xíu mại', 'Bánh mì nướng thật giòn', 'Bánh mì không để từ hôm qua'],
  ['Đầy đủ nhé, cái gì cũng cho, tối qua tôi chưa ăn gì!', 'Đủ nhân: trứng, chả, pa tê, dưa góp', 'Bánh mì không', 'Mỗi dưa góp'],
  ['Cho con cái bánh mì chấm sữa ạ!', 'Bánh mì + sữa đặc', 'Bánh mì + tương ớt', 'Bánh mì + pa tê'],
  ['Cay vào! Cay nữa! Cay khóc thì thôi!', 'Chả + ba thìa ớt', 'Chả, không ớt', 'Sữa đặc'],
  ['Hai cái giống hệt nhau, sai một cọng hành là vợ anh giận đấy!', 'Hai cái trứng, cùng nhiều hành', 'Một trứng, một chả', 'Hai cái, một cái bỏ hành'],
  ['Cho tôi như mọi khi!', 'Hỏi lại: mọi khi bác ăn gì ạ?', 'Làm đại cái trứng', 'Bảo hôm nay hết bánh'],
];
function miMenu(V) {
  storyChoice('XE BÁNH MÌ', 'Máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', ['Mua bánh mì trứng (20.000₫, hồi 25% máu)', 'Đứng bán hộ một lúc (kiếm tiền)', 'Thôi'], i => {
    if (i === 0 && clPay(20000)) { clHeal(0.25); CLP.meals++; const p = V.peds[0]; residentFriendly(V); if (p) pedSay(p, 'nvThanks', true); }
    else if (i === 1) { if (G.stars > 0) { toast('Đang bị truy nã, đứng bán kiểu gì!'); return; } miRound({ q: VL_MI.slice().sort(() => Math.random() - 0.5).slice(0, 6), k: 0, ok: 0, sum: 0 }); }
  });
}
function miRound(M) {
  if (M.k >= M.q.length) { const b = M.ok === M.q.length ? 60000 : 0; G.money += b; VIEC.mi++; G.done++; bigMsg(b ? 'BÁN ĐẮT NHƯ TÔM TƯƠI!' : 'HẾT KHÁCH', 'Đúng ' + M.ok + '/' + M.q.length + ' bánh · kiếm ' + fmtMoney(M.sum + b), M.ok > 2 ? 'good' : 'bad', 3.2); if (M.ok > 2) sfxSuccess(); else sfxFail(); save(); return; }
  const Q = M.q[M.k], o = Q.slice(1).sort(() => Math.random() - 0.5), t0 = performance.now();
  storyChoice('KHÁCH ' + (M.k + 1) + '/' + M.q.length + ' · ĐÃ KIẾM ' + fmtMoney(M.sum), '"' + Q[0] + '"', o, i => {
    if (o[i] === Q[1]) { const fast = performance.now() - t0 < 6000, n = fast ? 30000 : 20000; M.ok++; M.sum += n; G.money += n; sfxCash(); toast(fast ? 'Nhanh tay! +' + fmtMoney(n) : 'Đúng ý khách! +' + fmtMoney(n), 2); }
    else { sfxFail(); toast(pick(['Khách trả lại bánh rồi bỏ đi', 'Khách: "Thôi để tôi ra hàng phở!"', 'Khách ăn thử, mặt nhăn như khỉ']), 3); }
    M.k++; miRound(M);
  });
}
