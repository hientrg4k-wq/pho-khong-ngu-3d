/* =========================================================================================
   6zt-hangngay.js · NHIỆM VỤ HẰNG NGÀY (người dùng chọn: "mỗi ngày 3 việc nhỏ, thưởng tiền và kinh nghiệm").
   Mỗi ngày thật (giờ máy người chơi) 3 việc: dễ, vừa, khó, rút từ DLY_POOL theo số ngày (ai cũng giống nhau).
   DLY = { day, L: 3 việc, p: đã làm được, ok, all, streak: số ngày liền làm đủ 3, last }.
   Việc tính bằng dlyAdd(kind, n), gọi ở chỗ sự việc xảy ra (6zs-capdo.js, endMission, clPay...); trôi lệch, tốc độ,
   ghé cảnh đẹp thì dlyTick() tự nhìn. Xong là thưởng ngay, không phải đi nhận. Màn hình #dlyScreen (phím N).
   ========================================================================================= */
const DLY_PAY = [{ m: 40000, x: 30, n: 'DỄ' }, { m: 80000, x: 50, n: 'VỪA' }, { m: 150000, x: 80, n: 'KHÓ' }];
const DLY_ALL = 100000, DLY_DAY = 50000, DLY_XP = 100;   // all three: DLY_ALL + DLY_DAY for each day in a row before (7 at most)
const dKm = n => (n / 10000).toFixed(1).replace('.', ',') + ' km', dM = n => Math.round(n / 10) + ' m', dN = n => String(Math.floor(n)), dVnd = n => fmtMoney(Math.floor(n / 1000) * 1000);
// k: what is counted, n: how much (one of these), t: the words, f: how the count is written, w: where or how
const DLY_POOL = [
  [ { k: 'drive', n: [30000, 40000, 50000], t: n => 'Lái xe ' + n / 10000 + ' km', f: dKm, w: 'Xe nào cũng được, miễn là anh cầm lái' },
    { k: 'walk', n: [4000, 5000, 6000], t: n => 'Đi bộ ' + n / 10 + ' m', f: dM, w: 'Đi hay chạy đều tính' },
    { k: 'quan', n: [2, 3], t: n => 'Mua ở quán, chợ, hàng rong ' + n + ' lần', f: dN, w: 'Trà đá, phở, bánh mì, chợ, hàng rong…' },
    { k: 'spend', n: [50000, 80000, 100000], t: n => 'Tiêu ' + fmtMoney(n), f: dVnd, w: 'Cửa hàng, gara, quán xá' } ],
  [ { k: 'job', n: [1, 2], t: n => 'Làm xong ' + n + ' việc', f: dN, w: 'Người giao việc hiện trên bản đồ (M)' },
    { k: 'earn', n: [200000, 300000], t: n => 'Kiếm ' + fmtMoney(n), f: dVnd, w: 'Việc làm, lì xì, bảo kê, đánh zombie…' },
    { k: 'sight', n: [1], t: (n, S) => 'Ghé ' + (S ? SIGHT_VN[S.key] : 'một cảnh đẹp'), f: dN, w: 'Bấm CHỈ ĐƯỜNG rồi đi theo mũi tên' },
    { k: 'drift', n: [1500, 2500], t: n => 'Trôi lệch (drift) ' + n / 10 + ' m', f: dM, w: 'Chạy nhanh, phanh tay rồi bẻ lái' },
    { k: 'speed', n: [170, 190], t: n => 'Chạy tới ' + n + ' km/h', f: dN, w: 'Xe thể thao, thêm nitro (Shift)' } ],
  [ { k: 'zed', n: [10, 15, 20], t: n => 'Hạ ' + n + ' zombie', f: dN, w: 'Ban đêm, hoặc ở Núi Xác Sống' },
    { k: 'gang', n: [5, 8], t: n => 'Hạ ' + n + ' người của băng khác', f: dN, w: 'Địa bàn các băng có màu trên bản đồ' },
    { k: 'esc', n: [1, 2], t: n => 'Cắt đuôi cảnh sát ' + n + ' lần', f: dN, w: 'Có sao truy nã rồi trốn cho hết sao' },
    { k: 'race', n: [1], t: () => 'Về nhất một cuộc đua', f: dN, w: 'Bé Na ở bờ sông tổ chức đua' },
    { k: 'job', n: [3, 4], t: n => 'Làm xong ' + n + ' việc', f: dN, w: 'Người giao việc hiện trên bản đồ (M)' } ],
];
const DLY = { day: 0, L: [], p: [0, 0, 0], ok: [0, 0, 0], all: 0, streak: 0, last: 0, seen: false, chk: 0, el: null, key: '', quick: false, ox: null, oy: 0 };

function dlyToday() { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
// the three tasks of a day: the same for everyone, never the same thing two days running nor twice in one day
function dlyPick(day) {
  const r = mulberry32(day * 7919 + 13), L = [], at = [day, day, day * 2 + 1];   // (this way "việc" never comes up as both the middling and the hard one)
  for (let s = 0; s < 3; s++) {
    const P = DLY_POOL[s], D = P[at[s] % P.length], n = D.n[Math.floor(r() * D.n.length)], b = r(), S = D.k === 'sight' && SIGHTS.length ? SIGHTS[Math.floor(b * SIGHTS.length)] : null;
    L.push({ k: D.k, n, D, S, t: D.t(n, S) });
  }
  return L;
}
function dlyNew(day) {
  if (DLY.last && day - DLY.last > 1) DLY.streak = 0;   // a day was missed
  DLY.day = day; DLY.L = dlyPick(day); DLY.p = [0, 0, 0]; DLY.ok = [0, 0, 0]; DLY.all = 0; DLY.seen = false; DLY.key = '';
}
const dlyBonus = () => DLY_ALL + DLY_DAY * Math.min(6, Math.max(0, DLY.streak - 1));
const dlyLeft = () => 3 - DLY.ok.reduce((a, q) => a + q, 0);

function dlyAdd(k, n) {
  if (n > 0) tinDo(k, n);   // the town talks (6zz2b-bangtin.js)
  if (n > 0) htAdd(k, n);   // the journey counts everything too (6zzy-hanhtrinh.js)
  if (!(n > 0) || !DLY.day || ZG.on || G.state === 'title') return;
  for (let s = 0; s < DLY.L.length; s++) { const T = DLY.L[s]; if (T.k === k && !DLY.ok[s]) { DLY.p[s] = Math.min(T.n, k === 'speed' ? Math.max(DLY.p[s], n) : DLY.p[s] + n); if (DLY.p[s] >= T.n - 1e-6) dlyDone(s); } }
}
// (the prize does not count for the "earn" and "level" watchers of the same frame twice: SKL.money moves with it)
function dlyMoney(n) { G.money += n; if (SKL.money !== null) SKL.money += n; }
function dlyDone(s) {
  const W = DLY_PAY[s], T = DLY.L[s]; DLY.ok[s] = 1; DLY.key = '';
  dlyMoney(W.m); xpGain(W.x); floatText(P.x, P.y - 24, '+' + fmtMoney(W.m)); sfxSuccess();
  if (dlyLeft()) toast('Xong việc hôm nay: ' + T.t + ' · +' + fmtMoney(W.m) + ', +' + W.x + ' kinh nghiệm', 3.5);
  else {
    if (!DLY.all) {
      DLY.all = 1; DLY.streak = DLY.last === DLY.day - 1 ? DLY.streak + 1 : 1; DLY.last = DLY.day;
      const b = dlyBonus(); dlyMoney(b); xpGain(DLY_XP);
      const tx = 'Thưởng thêm ' + fmtMoney(b) + ' · ' + DLY.streak + ' ngày liền';
      if (G.mission) toast('Xong cả 3 việc hôm nay! ' + tx, 4); else bigMsg('XONG 3 VIỆC HÔM NAY!', tx, 'good', 3.4);
    }
  }
  save();
}

// once a frame, after xpTick
function dlyTick(dt) {
  if ((DLY.chk -= dt) <= 0) { DLY.chk = 5; const d = dlyToday(); if (d !== DLY.day) { const old = DLY.day; dlyNew(d); if (old) toast('Sang ngày mới · có 3 việc hằng ngày mới', 3); } }
  const v = P.car;
  if (v && !P.pass && v.driver === 'player' && !G.over) {
    if (v.speed > 100) dlyAdd('speed', Math.round(v.speed * 0.36));
    if (DLY.ox !== null && v.dst && v.dst.s === 'drift') { const d = dist(v.x, v.y, DLY.ox, DLY.oy); if (d < 200) dlyAdd('drift', d); }
    DLY.ox = v.x; DLY.oy = v.y;
  } else DLY.ox = null;
  if (P.active && !G.over) for (let s = 0; s < DLY.L.length; s++) { const S = DLY.L[s].S; if (S && !DLY.ok[s] && dist(P.x, P.y, S.cx, S.cy) < 150 + Math.max(S.plaza.x1 - S.plaza.x0, S.plaza.y1 - S.plaza.y0) / 2) dlyAdd('sight', 1); }
  dlyHud();
}
function dlyHud() {
  let el = DLY.el; if (!el) { el = DLY.el = document.getElementById('dly'); if (!el) return; el.addEventListener('click', () => { sfxClick(); dlyQuick(); }); }
  const n = 3 - dlyLeft(), key = n + '|' + DLY.seen + '|' + ZG.on; if (key === DLY.key) return; DLY.key = key;
  el.hidden = ZG.on; el.textContent = n === 3 ? 'HÔM NAY ✓' : 'HÔM NAY ' + n + '/3'; el.classList.toggle('new', !DLY.seen && n < 3); el.classList.toggle('ok', n === 3);
}

/* ---------- the screen ---------- */
function dlyRender() {
  const $ = id => document.getElementById(id), now = new Date(), left = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000));
  $('dlyInfo').textContent = 'Việc mới sau ' + (left >= 60 ? Math.floor(left / 60) + ' giờ ' : '') + left % 60 + ' phút · làm đủ 3 việc ' + (DLY.streak && DLY.last >= DLY.day - 1 ? 'được ' + DLY.streak + ' ngày liền' : 'mỗi ngày để có chuỗi thưởng');
  const box = $('dlyList'); box.textContent = '';
  DLY.L.forEach((T, s) => {
    const W = DLY_PAY[s], ok = DLY.ok[s], d = document.createElement('div'); d.className = 'dlR' + (ok ? ' ok' : '');
    d.innerHTML = '<div class="dlT"><b></b><em></em></div><div class="dlW"></div><div class="dlB"><i></i></div><div class="dlP"><span></span><span></span></div>';
    const [A, w, B, C] = d.children; A.children[0].textContent = (ok ? '✓ ' : '') + T.t; A.children[1].textContent = W.n; w.textContent = T.D.w;
    B.firstChild.style.transform = 'scaleX(' + clamp(DLY.p[s] / T.n, 0, 1).toFixed(3) + ')';
    C.children[0].textContent = ok ? 'Đã xong' : T.D.f(DLY.p[s]) + ' / ' + T.D.f(T.n); C.children[1].textContent = '+' + fmtMoney(W.m) + ' · +' + W.x + ' KN';
    if (T.S && !ok) { const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'CHỈ ĐƯỜNG'; b.addEventListener('click', () => { sfxClick(); G.waypoint = { x: T.S.cx, y: T.S.cy }; G.gps = null; DLY.quick = true; closeDaily(); toast('Đi theo mũi tên tới ' + SIGHT_VN[T.S.key], 3); }); d.append(b); }
    box.append(d);
  });
  const st = DLY.all ? DLY.streak : DLY.last === DLY.day - 1 ? DLY.streak + 1 : 1, b = DLY_ALL + DLY_DAY * Math.min(6, st - 1);
  $('dlyAll').textContent = DLY.all ? 'Đã nhận thưởng đủ 3 việc: ' + fmtMoney(b) + '. Mai quay lại, thưởng ' + fmtMoney(DLY_ALL + DLY_DAY * Math.min(6, st)) + '.' : 'Làm đủ cả 3: thưởng thêm ' + fmtMoney(b) + ' và ' + DLY_XP + ' kinh nghiệm. Càng nhiều ngày liền thưởng càng cao (tối đa ngày thứ 7).';
}
function openDaily() { if (G.state !== 'pause' || !DLY.L.length) return; DLY.seen = true; DLY.key = ''; dlyRender(); showScreen('pause', false); showScreen('dlyScreen', true); }
function closeDaily() { showScreen('dlyScreen', false); if (DLY.quick) { DLY.quick = false; closePause(); } else if (G.state === 'pause') showScreen('pause', true); }
function dlyQuick() { if (G.state !== 'play' || G.over || ZG.on) return; openPause(); DLY.quick = true; openDaily(); }
document.getElementById('pDaily').addEventListener('click', () => { sfxClick(); DLY.quick = false; openDaily(); });
document.getElementById('dlyBack').addEventListener('click', () => { sfxClick(); closeDaily(); });

/* ---------- save ---------- */
function dlySaveData() { return { d: DLY.day, p: DLY.p.map(q => Math.round(q)), ok: DLY.ok, all: DLY.all, st: DLY.streak, last: DLY.last }; }
function dlyRestore(s) {
  const d = s && typeof s === 'object' ? s : {}, today = dlyToday(), num = q => Number.isFinite(+q) ? Math.max(0, +q) : 0;
  DLY.last = num(d.last); if (DLY.last > today) DLY.last = 0; DLY.streak = DLY.last ? Math.floor(num(d.st)) : 0; DLY.chk = 5; DLY.ox = null; DLY.quick = false;
  dlyNew(today);
  if (d.d === today && Array.isArray(d.p) && Array.isArray(d.ok)) { DLY.p = [0, 1, 2].map(i => Math.min(DLY.L[i].n, num(d.p[i]))); DLY.ok = [0, 1, 2].map(i => d.ok[i] ? 1 : 0); DLY.all = d.all && !dlyLeft() ? 1 : 0; }
}
