/* =====================================================================
   6zzy-hanhtrinh.js: HÀNH TRÌNH (người dùng chọn: "luôn hiện mục tiêu kế tiếp, có mốc mở khóa, cân lại tiền").
   HT_CH: 5 chặng, mỗi chặng các mục tiêu { id, t: chữ, w: cách làm, n: bao nhiêu, v: () => đã được, at: () => chỗ,
   go: [nút, việc] }. Xong hết mục tiêu của chặng → cảnh chúc mừng, thưởng, mở khóa, sang chặng sau. Mỗi chặng (trừ
   chặng cuối) trả một đợt nợ bà Tám (HT.debt). Ô #htBox ở góc phải luôn hiện việc kế tiếp (phím H mở #htScreen).
   HT.c: đếm việc (htAdd, gọi trong dlyAdd). ECO: giá cả của cả game nằm ở đây, chỉnh một chỗ.
   Khóa: HT.free = true (save cũ, bài test) thì cửa hàng mở hết như trước. Save key `ht`.
   ===================================================================== */
/* ---------- the money of the game: one place ---------- */
const ECO = { start: 200000, xe: 10, sung: 5, ao: 5, nha: 10, coso: 8, thu: 5, do: 3, bang: 10 };
{
  for (const it of CAR_SHOP) it.price *= ECO.xe;
  for (const it of GUN_SHOP) it.price *= it.k === 'armor' ? 3 : ECO.sung;
  for (const c in AO_CAT) for (const q of AO_CAT[c][2]) q[2] *= ECO.ao;
  for (const V of KM.villas) if (V.bt) V.bt.price *= ECO.nha;
  for (const K of BIZ_KINDS) { K.price *= ECO.coso; K.pay *= ECO.thu; }
  for (const k in TUNE) TUNE[k].cost = TUNE[k].cost.map(n => n * ECO.do);
}
const HT = { ch: 0, ok: {}, c: {}, pin: '', debt: 5000000, md: 0, thug: 0, thugT: 0, free: true, el: null, key: '', quick: false, chk: 0, next: null, flash: 0, quiet: false, crew: null, sg: {}, gps: '' };
const HT_DEBT = [300000, 800000, 1500000, 2400000];
const htStore = k => () => { let b = null, bd = 1e9; for (const V of STORES) if (V.st === k) { const d = dist(V.x, V.y, P.x, P.y); if (d < bd) { bd = d; b = V; } } return b && { x: b.x, y: b.y }; };
const htNear = f => () => { let b = null, bd = 1e9; for (const o of f()) { const d = dist(o.x, o.y, P.x, P.y); if (d < bd) { bd = d; b = o; } } return b && { x: b.x, y: b.y }; };
const htC = k => () => HT.c[k] || 0, htStory = n => ['CHƠI TIẾP TRUYỆN', () => storyPlayNext(), () => STORY.done < n && !storyOn()];
const storyPlayNext = () => storyPlayAll();
const htPay = k => ({ id: 'no' + k, t: 'Trả nợ đợt ' + (k + 1) + ': ' + fmtMoney(HT_DEBT[k]), w: 'Có đủ tiền thì trả ngay trong màn này', n: 1, v: () => HT.debt <= HT_LEFT[k] ? 1 : 0, go: ['TRẢ NỢ', () => htPayDebt(), () => HT.debt > HT_LEFT[k]] });
const HT_LEFT = HT_DEBT.map((_, i) => HT_DEBT.slice(i + 1).reduce((a, b) => a + b, 0));
const htGang = htNear(() => GANG_HQ), htJob = htNear(() => CONTACTS.filter(c => c.id !== 'truy')), htCar = htNear(() => SHOPS.filter(s => s.kind === 'car')), htGunS = htNear(() => SHOPS.filter(s => s.kind === 'gun'));
const HT_CH = [
  { name: 'KẺ NỢ NẦN', gift: ['+150.000₫', 'Salon bán ô tô, mô tô lớn', 'Tiệm súng bán súng tự động', 'Áo Thợ Đêm (tiệm quần áo)'], money: 150000, L: [
    { id: 'modau', t: 'Thoát khỏi người đòi nợ', w: 'Đêm đầu tiên ở phố', n: 1, v: htC('modau') },
    { id: 'viec1', t: 'Làm xong việc đầu tiên', w: 'Người có vòng sáng vàng dưới chân sẽ giao việc: đứng gần rồi nhận', n: 1, v: () => G.done, at: htJob },
    { id: 'an', t: 'Ăn uống ở một quán', w: 'Quán phở, trà đá, chợ… ăn uống thì hồi máu', n: 1, v: htC('quan'), at: htNear(() => CL.V.filter(V => V.st ? V.st === 'pho' : ['nhau', 'cafe', 'cho', 'bar'].includes(V.k))) },
    { id: 'ao', t: 'Mua một món quần áo', w: 'Bấm một món để mặc thử, bấm lần nữa để mua', n: 1, v: () => AO.bought + Object.keys(AO.own).length, at: htStore('ao') },
    { id: 'kn', t: 'Học một kỹ năng', w: 'Lên cấp được điểm kỹ năng', n: 1, v: () => Object.values(SKL.r).reduce((a, b) => a + b, 0), go: ['MỞ KỸ NĂNG', () => skQuick(), () => skFree() > 0] },
    { id: 'nv1', t: 'Truyện: Cuốc xe cuối ca', w: 'Đêm có người lạ bắt taxi ở cổng cảng', n: 1, v: () => STORY.done, go: htStory(1) }, htPay(0) ] },
  { name: 'TAY LÁI ĐÊM', gift: ['+200.000₫', 'Một chiếc coupe độ sẵn', 'Salon bán xe thể thao', 'Kính Đêm Đua (tiệm quần áo)'], money: 200000, car: { type: 'sport', model: 'sport_az', color: '#20242e', tune: { eng: 2, grip: 2, nitro: 1 } }, L: [
    { id: 'xe1', t: 'Mua chiếc xe đầu tiên', w: 'Salon xe có vòng sáng trên bản đồ', n: 1, v: () => Math.max(G.carsBought || 0, G.garage.length), at: htCar },
    { id: 'dua', t: 'Về nhất một cuộc đua', w: 'Bé Na ở bờ sông tổ chức đua', n: 1, v: htC('race'), at: () => CONTACTS.find(c => c.id === 'dua') },
    { id: 'duoi', t: 'Cắt đuôi công an 1 lần', w: 'Có sao truy nã thì chạy khuất tầm mắt, chờ sao tắt', n: 1, v: htC('esc') },
    { id: 'viec5', t: 'Làm xong 5 việc', w: 'Mỗi miền trên bản đồ có người giao việc riêng', n: 5, v: () => G.done, at: htJob },
    { id: 'che', t: 'Chế 2 món đồ', w: 'Nhặt vải, sắt vụn, cồn rồi bấm I', n: 2, v: () => CHE.n },
    { id: 'mai', t: 'Mở 3 thùng đồ trên mái nhà', w: 'Quay mặt vào tường, bấm SPACE để leo. Cột sáng chỉ chỗ thùng', n: 3, v: () => Object.keys(LEO.got).length, at: htNear(() => (LEO.cr || []).filter(c => LEO.got[c.id] === undefined)) },
    { id: 'h1', t: 'Truyện: xong Hồi 1', w: 'Chú Sáu, Thảo và gara căn cứ', n: 4, v: () => STORY.done, go: htStory(4) }, htPay(1) ] },
  { name: 'CÓ SỐ CÓ MÁ', gift: ['+500.000₫', 'Khu biệt thự Vườn Sao mở bán', 'Salon bán siêu xe', 'Tiệm súng bán đồ hạng nặng'], money: 500000, L: [
    { id: 'bang', t: 'Vào một băng (hoặc lập băng riêng)', w: 'Tới trụ sở băng, đứng ở cửa bấm G', n: 1, v: () => myGang() ? 1 : 0, at: htGang },
    { id: 'ha', t: 'Hạ 20 người của băng khác', w: 'Địa bàn các băng có màu trên bản đồ', n: 20, v: htC('gang') },
    { id: 'khu', t: 'Chiếm một khu phố', w: 'Vào khu của băng khác, đánh hết người giữ', n: 1, v: () => Math.max(G.zonesTaken || 0, ZONES.filter(z => z.own === SIDE_ME).length), at: htNear(() => ZONES.filter(z => z.own !== SIDE_ME).map(z => ({ x: z.cx, y: z.cy }))) },
    { id: 'canh', t: 'Ghé 4 cảnh đẹp', w: 'Hồ Tháp Rùa, cầu vàng, ruộng bậc thang…', n: 4, v: () => Object.keys(HT.sg).length, at: htNear(() => SIGHTS.filter(S => !HT.sg[S.key]).map(S => ({ x: S.cx, y: S.cy }))) },
    { id: 'lv8', t: 'Lên cấp 8', w: 'Làm gì cũng được kinh nghiệm', n: 8, v: () => SKL.lv },
    { id: 'h2', t: 'Truyện: xong Hồi 2', w: 'Ba đại ca và Tùng Bốc Đầu', n: 9, v: () => STORY.done, go: htStory(9) }, htPay(2) ] },
  { name: 'ÔNG CHỦ', gift: ['Hết nợ!', '+1.000.000₫', 'Mua gì cũng rẻ hơn 10%', 'Dây chuyền Ông Chủ (tiệm quần áo)'], money: 1000000, L: [
    { id: 'coso', t: 'Mua một cơ sở làm ăn', w: 'Quán karaoke, xưởng độ xe… tự đẻ ra tiền', n: 1, v: () => bizMine().length, at: htNear(() => BIZ.filter(B => !B.own)) },
    { id: 'xe3', t: 'Cất 3 xe trong gara', w: 'Lái xe vào tiệm sơn, bấm CẤT XE', n: 3, v: () => G.garage.length, at: htNear(() => paintZones) },
    { id: 'zom', t: 'Hạ 80 zombie', w: 'Ban đêm, hoặc ở Núi Xác Sống', n: 80, v: htC('zed') },
    { id: 'hang', t: 'Lấy báu vật trong hang Rùa Vàng', w: 'Núi đá vôi phía đông nam', n: 1, v: () => CV.found, at: () => ({ x: 8350, y: 7430 }) },
    { id: 'lv12', t: 'Lên cấp 12', w: 'Làm gì cũng được kinh nghiệm', n: 12, v: () => SKL.lv },
    { id: 'h3', t: 'Truyện: xong Hồi 3', w: 'Huyết thanh và chuyến xe cuối cùng', n: 12, v: () => STORY.done, go: htStory(12) }, htPay(3) ] },
  { name: 'VUA PHỐ ĐÊM', gift: ['Siêu xe vàng độc nhất', '+3.000.000₫', 'Danh hiệu VUA PHỐ ĐÊM'], money: 3000000, car: { type: 'sport', model: 'sport_v12', color: '#e8b52e', tune: { eng: 3, grip: 3, nitro: 2 } }, L: [
    { id: 'nha', t: 'Mua một căn biệt thự', w: 'Khu Vườn Sao, đứng ở cổng bấm G', n: 1, v: () => btOwned().length, at: htNear(() => KM.villas.filter(V => V.bt && !V.own).map(V => V.gate)) },
    { id: 'khu5', t: 'Giữ 5 khu phố cùng lúc', w: 'Khu của anh tự nộp tiền bảo kê', n: 5, v: () => ZONES.filter(z => z.own === SIDE_ME).length },
    { id: 'chua', t: 'Trụ 5 đợt Đêm Zombie', w: 'Menu tạm dừng → SỰ KIỆN', n: 1, v: htC('zev') },
    { id: 'lixi', t: 'Nhặt đủ bao lì xì', w: '24 bao đỏ giấu khắp thành phố', n: 24, v: () => G.lixi.size, at: htNear(() => pickups.filter(p => !p.taken)) },
    { id: 'lv16', t: 'Lên cấp 16', w: 'Làm gì cũng được kinh nghiệm', n: 16, v: () => SKL.lv },
    { id: 'h5', t: 'Truyện: đi hết 5 hồi', w: 'Tới tận bình minh trên biển', n: 20, v: () => STORY.done, go: htStory(20) } ] },
];
const htCh = () => HT_CH[HT.ch] || null, htVal = q => { let n = 0; try { n = +q.v() || 0; } catch (e) { n = 0; } return Math.min(q.n, n); };
const htLeftL = () => { const C = htCh(); return C ? C.L.filter(q => !HT.ok[q.id]) : []; };
function htNow() { const L = htLeftL(); return L.find(q => q.id === HT.pin) || L.find(q => !q.go || q.go[2]()) || L[0] || null; }
const htTitle = () => HT.ch ? HT_CH[HT.ch - 1].name : 'NGƯỜI MỚI';
function htAdd(k, n) { if (G.state !== 'title') HT.c[k] = (HT.c[k] || 0) + n; }

/* ---------- what opens when ---------- */
// the chapter that opens it (0 = open from the start)
const HT_BIG = ['sport_v12', 'sport_hy', 'sport_sv', 'sport_f8'], HT_BIKE2 = ['moto_cf', 'moto_ma', 'moto_ph', 'moto_pk', 'moto_rr', 'moto_r15'];
const htCarCh = it => HT_BIG.includes(it.model) ? 3 : it.type === 'sport' ? 2 : it.type !== 'moto' || HT_BIKE2.includes(it.model) ? 1 : 0;
const HT_GUN = { smg: 1, rifle: 1, assault: 1, autopis: 1, sniper: 2, lmg: 2, flamer: 3, launcher: 3, rocket: 3 };
const htLock = n => !HT.free && HT.ch < n ? '🔒 XONG CHẶNG ' + n : '';
const htShopLock = (kind, it) => htLock(kind === 'gun' ? HT_GUN[it.k] || 0 : htCarCh(it));
Object.assign(AO_NEED, { ht1: ['Xong chặng 1 của Hành trình', () => HT.ch >= 1], ht2: ['Xong chặng 2 của Hành trình', () => HT.ch >= 2], ht4: ['Xong chặng 4 của Hành trình', () => HT.ch >= 4] });
AO_CAT.ao[2].push(['tho', 'Áo Thợ Đêm', 20000, '#1f4e4a', 'ht1']); AO_CAT.kinh[2].push(['dua', 'Kính Đêm Đua', 30000, 'shades', [1, 0.35, 0.1], 'ht2']); AO_CAT.lung[2].push(['chu', 'Dây chuyền Ông Chủ', 250000, 'aXich', [1, 0.86, 0.5], 'ht4']);

/* ---------- the debt ---------- */
const htDue = () => { const k = HT_LEFT.findIndex(q => HT.debt > q); return k < 0 ? 0 : HT.debt - HT_LEFT[k]; };
function htPayDebt() {
  const n = htDue(); if (!n) return false;
  if (G.money < n) { toast('Còn thiếu ' + fmtMoney(n - G.money) + ' mới đủ trả đợt này', 3); sfxFail(); return false; }
  G.money -= n; HT.debt -= n; sfxCash(); HT.thugT = 0; htEval(); htRender(); save();
  if (HT.crew) { toast('Người của bà Tám nhận tiền rồi bỏ đi', 3); for (const e of HT.crew.members) if (!gangBeaten(e)) e.gone = true; if (KT.on && KT.on.crew === HT.crew) KT.on = null; HT.crew = null; }
  toast(HT.debt ? 'Đã trả ' + fmtMoney(n) + ' · còn nợ ' + fmtMoney(HT.debt) : 'HẾT NỢ RỒI! Từ nay làm được đồng nào là của mình đồng đó', 4.5); return true;
}
// money for the next part in the pocket for long and not paid: her people come round
function htThugs(dt) {
  const c = HT.crew;
  if (c) {
    if (c.members.every(e => gangBeaten(e) || e.gone) || !GANG.crews.includes(c)) { HT.crew = null; HT.thugT = -900; if (P.active && !G.over) { G.money += 30000; toast('Lục túi bọn đòi nợ được 30.000₫. Bà Tám sẽ chưa gửi người ngay đâu.', 4); } }
    else if (dist(c.x, c.y, P.x, P.y) > 1400) { for (const e of c.members) e.gone = true; HT.crew = null; HT.thugT = -500; }
    return;
  }
  if (HT.thug !== 1 || KT.on || KT.duel || BC.rev || !htDue() || G.money < htDue() * 1.15 || G.mission || G.stars || P.car || G.over || HORDE.on || BRAWL.on || ZG.on || CUT.on || MGM.on || HOMES.inside || LEO.on) return;
  HT.thugT += dt; if (HT.thugT < 480) return;
  const s = gangSpot(P.x, P.y, 130, 240, true); if (!s) return;
  const k = HT.crew = spawnCrew(s.x, s.y, TAM_DEF, 3); Object.assign(k, { moveT: 1e9, home: null, called: true }); for (const e of k.members) { e.weapon = 'fist'; e.hp = e.max = 90 + HT.ch * 40; } if (KT.m.dat.s < 2 && !KT.off) { const l = ktLine('dat'); ktLead(k, 'dat'); storySay('Đạt Lùn', l, 0); } else { k.members[0].name = KT.off ? 'Đạt Lùn' : 'Đàn em bà Tám'; k.members[0].look = Object.assign({}, KT.off ? DAT_LOOK : TAM_DEF.look()); storySay('Đàn em', 'Đạt Lùn bỏ nghề rồi, giờ tụi này đi đòi. Nôn tiền ra!', 3); }
  gangProvoke(k); toast('Trả nợ trong ô HÀNH TRÌNH thì chúng bỏ đi, hoặc cho chúng một trận', 5);
}

/* ---------- progress ---------- */
function htEval(quiet) {
  const C = htCh(); if (!C) return; let last = null;
  for (const q of C.L) if (!HT.ok[q.id] && htVal(q) >= q.n) { HT.ok[q.id] = 1; last = q; if (!quiet) { xpGain(20 + HT.ch * 10); HT.flash = G.t + 5; } }
  if (last) { HT.key = ''; HT.gps = ''; if (HT.pin === last.id) HT.pin = ''; if (!quiet) { sfxSuccess(); const n = htNow(); toast('✓ ' + last.t + (n ? ' · Tiếp theo: ' + n.t.toLowerCase().replace(/^truyện/, 'truyện') : ''), 4); save(); } }
  if (!htLeftL().length) { if (quiet === 2) { HT.ch++; htEval(2); } else HT.next = HT.next || { t: 2.5 }; }
}
function htWin() {
  const C = htCh(); if (!C) return; HT.next = null; HT.ch++; HT.pin = ''; HT.key = ''; HT.gps = '';
  G.money += C.money; if (SKL.money !== null) SKL.money += C.money; xpGain(120 + HT.ch * 60); sfxSuccess(); if (C.car) htGiveCar(C.car);
  const N = htCh(), done = () => { if (G.mission) toast('XONG CHẶNG ' + HT.ch + '! Mở khóa: ' + C.gift.join(' · '), 6); else bigMsg('XONG CHẶNG ' + HT.ch, 'Mở khóa: ' + C.gift.join(' · '), 'good', 6); if (N) toast('Chặng ' + (HT.ch + 1) + ': ' + N.name + ' · ' + N.L.length + ' mục tiêu mới', 5); else toast('Cả phố gọi anh là VUA PHỐ ĐÊM. Phố là của anh.', 7); }; save();
  if (!P.car && !G.stars && !LEO.on && !HOMES.inside && !G.mission && !HT.noFilm) { const a = P.a, r = 40, f = k => { const e = cutEye(P.x, P.y, r, 15 + k * 3, a + k); return e.slice(0, 3); }; P.taunt = 3; cutPlay([{ e0: f(-0.5), e1: f(0.6), t0: cutAt(P.x, P.y, 14), d: 5.5, on: () => mdTitle('XONG CHẶNG ' + HT.ch + ' · ' + C.name, C.gift.join('  ·  '), 5.4) }], done); } else done();
}
function htGiveCar(c) {
  const s = roadSpot(P.x, P.y, 30, 260, c.type, false) || s2Spot(P.x, P.y, c.type, 500); if (!s) { const g = garageClean(c); if (g && G.garage.length < garageMax()) G.garage.push(g); return; }
  const v = makeVehicle(c.type, s.x, s.y, s.a, { model: c.model, color: c.color, role: 'player' }); v.keep = v.owned = true; v.tune = c.tune; applyTune(v); HT.car = v; G.waypoint = { x: v.x, y: v.y }; G.gps = null; toast('Xe thưởng đậu gần đây, theo mũi tên mà lấy. Cất vào gara ở tiệm sơn để giữ.', 6);
}
// once a frame while playing
function htTick(dt) {
  mdTick(dt);
  if (HT.late) { HT.late = 0; htEval(2); HT.key = ''; toast('Mới: HÀNH TRÌNH · ' + (htCh() ? 'anh đang ở chặng ' + (HT.ch + 1) + ', ' + htCh().name : 'anh đã là VUA PHỐ ĐÊM') + (IN.touch ? '' : ' · bấm H để xem'), 6); }
  if (HT.next && !CUT.on && !G.over && (HT.next.t -= dt) <= 0) htWin();
  if ((HT.chk -= dt) <= 0) {
    HT.chk = 0.5; if (!mdOn()) { htEval(); htThugs(0.5); }
    if (P.active) for (const S of SIGHTS) if (!HT.sg[S.key] && dist(P.x, P.y, S.cx, S.cy) < 150 + Math.max(S.plaza.x1 - S.plaza.x0, S.plaza.y1 - S.plaza.y0) / 2) HT.sg[S.key] = 1;
    // the first chapter leads by the hand: the way to the next thing is always on
    const q = htNow(); if (HT.ch === 0 && HT.md === 2 && q && q.at && !G.mission && HT.gps !== q.id && !G.waypoint) { HT.gps = q.id; htGo(q, true); }
  }
  htHud();
}
function htGo(q, quiet) { const a = q.at && q.at(); if (!a) return false; G.waypoint = { x: a.x, y: a.y, t: q.t }; G.gps = null; if (!quiet) toast('Theo mũi tên tới: ' + q.t.toLowerCase(), 2.5); return true; }
const htNum = q => q.n > 1 ? htVal(q) + '/' + q.n : '';

/* ---------- the box on the screen ---------- */
function htHud() {
  let el = HT.el; if (!el) { const tr = document.getElementById('tr'); if (!tr) return; el = HT.el = document.createElement('button'); el.id = 'htBox'; el.type = 'button'; el.innerHTML = '<span><i></i><b></b></span><strong></strong><u><em></em></u><small></small>'; el.addEventListener('click', () => { sfxClick(); if (!gonOpen(el)) htQuick(); }); tr.appendChild(el); }
  const q = !BEN_DEMO && !G.mission && !ZG.on && G.state !== 'title' && HT.md !== 1 ? htNow() : null; if (el.hidden === !!q) el.hidden = !q; if (!q) { HT.key = ''; return; }
  const C = htCh(), pay = q.id.startsWith('no'), f = pay ? clamp(G.money / htDue(), 0, 1) : htVal(q) / q.n, n = C.L.length - htLeftL().length, fl = HT.flash > G.t, key = [q.id, Math.round(f * 40), n, fl, HT.ch, htNum(q)].join('|'); if (key === HT.key) return; HT.key = key;
  const [T, N, B, W] = el.children; T.children[0].textContent = 'CHẶNG ' + (HT.ch + 1) + ' · ' + C.name; T.children[1].textContent = n + '/' + C.L.length; N.textContent = q.t + (htNum(q) ? ' · ' + htNum(q) : ''); B.firstChild.style.transform = 'scaleX(' + f.toFixed(3) + ')';
  W.textContent = pay && f >= 1 ? 'Đủ tiền rồi! ' + (IN.touch ? 'Chạm vào đây để trả' : 'Bấm H để trả') : q.w; el.classList.toggle('new', fl);
}
/* ---------- the screen ---------- */
function htRender() {
  const $ = id => document.getElementById(id), L = $('htList'); if (!L) return; L.textContent = '';
  const due = htDue(); $('htTop').textContent = 'Danh hiệu: ' + htTitle(); $('htDebt').hidden = !HT.debt; $('htDebtT').textContent = 'Còn nợ bà Tám ' + fmtMoney(HT.debt) + ' · đợt này ' + fmtMoney(due); $('htPay').textContent = 'TRẢ ' + fmtMoney(due); $('htPay').disabled = G.money < due;
  HT_CH.forEach((C, i) => {
    const d = document.createElement('div'); d.className = 'htC' + (i < HT.ch ? ' ok' : i > HT.ch ? ' far' : ''); const h = document.createElement('h3'); h.textContent = (i < HT.ch ? '✓ ' : i > HT.ch ? '🔒 ' : '') + 'CHẶNG ' + (i + 1) + ' · ' + C.name; d.append(h);
    const g = document.createElement('p'); g.className = 'htG'; g.textContent = (i < HT.ch ? 'Đã nhận: ' : 'Phần thưởng: ') + C.gift.join(' · '); d.append(g);
    if (i === HT.ch) for (const q of C.L) {
      const ok = !!HT.ok[q.id], r = document.createElement('div'), now = q === htNow(); r.className = 'dlR' + (ok ? ' ok' : '') + (now ? ' now' : '');
      r.innerHTML = '<div class="dlT"><b></b><em></em></div><div class="dlW"></div><div class="dlB"><i></i></div>'; r.children[0].children[0].textContent = (ok ? '✓ ' : '') + q.t; r.children[0].children[1].textContent = ok ? 'XONG' : now ? 'ĐANG LÀM ' + htNum(q) : htNum(q); r.children[1].textContent = q.w; r.children[2].firstChild.style.transform = 'scaleX(' + (ok ? 1 : htVal(q) / q.n).toFixed(3) + ')';
      if (!ok) {
        const add = (t, f) => { const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = t; b.addEventListener('click', () => { sfxClick(); f(); }); r.append(b); };
        if (q.go && q.go[2]()) add(q.go[0], () => { if (q.id.startsWith('no')) return q.go[1](); closeHt(true); q.go[1](); }); else if (q.at) add('CHỈ ĐƯỜNG', () => { HT.pin = q.id; HT.key = ''; closeHt(true); htGo(q); }); else if (!now) add('GHIM MỤC NÀY', () => { HT.pin = q.id; HT.key = ''; htRender(); });
      }
      d.append(r);
    }
    L.append(d);
  });
  ktRender(L);   // the ones who remember the player's face (6zzz-kethu.js)
}
function openHt() { if (G.state !== 'pause') return; htRender(); showScreen('pause', false); showScreen('htScreen', true); }
function closeHt(play) { showScreen('htScreen', false); if (HT.quick || play) { HT.quick = false; closePause(); } else if (G.state === 'pause') showScreen('pause', true); }
function htQuick() { if (G.state !== 'play' || G.over || ZG.on || CUT.on || mdOn()) return; openPause(); HT.quick = true; openHt(); }
document.getElementById('pHt').addEventListener('click', () => { sfxClick(); HT.quick = false; openHt(); });
document.getElementById('htBack').addEventListener('click', () => { sfxClick(); closeHt(); });
document.getElementById('htPay').addEventListener('click', () => { htPayDebt(); });

/* ---------- save ---------- */
function htSaveData() { return { ch: HT.ch, ok: HT.ok, c: Object.fromEntries(Object.entries(HT.c).map(([k, n]) => [k, Math.round(n)])), pin: HT.pin, debt: HT.debt, md: HT.md, th: HT.thug, free: HT.free ? 1 : 0, sg: HT.sg }; }
// d: the save's `ht`; old: the save is from before the journey (its shops stay open, what was done counts); neither: a new game
function htRestore(d, old) {
  const o = d && typeof d === 'object' ? d : null, num = (v, a, b) => clamp(Math.round(+v || 0), a, b), obj = q => { const r = {}; if (q && typeof q === 'object') for (const k of Object.keys(q).slice(0, 80)) if (Number.isFinite(+q[k])) r[k] = +q[k]; return r; };
  HT.ch = o ? num(o.ch, 0, HT_CH.length) : 0; HT.ok = o ? obj(o.ok) : {}; HT.c = o ? obj(o.c) : {}; HT.sg = o ? obj(o.sg) : {}; HT.pin = o && typeof o.pin === 'string' ? o.pin : ''; HT.debt = o ? num(o.debt, 0, 5000000) : 5000000;
  HT.md = o ? num(o.md, 0, 2) : old ? 2 : 0; HT.thug = o ? num(o.th, 0, 1) : 0; HT.free = o ? !!o.free : !!old || !!window.NO_MODAU; HT.thugT = 0; HT.next = null; HT.crew = null; HT.key = ''; HT.gps = ''; HT.quick = false; HT.flash = 0; HT.chk = 1; MD.t = 0; if (MD.el) MD.el.hidden = true;
  if (old && !o) { HT.c.modau = 1; HT.late = 1; } 
}
