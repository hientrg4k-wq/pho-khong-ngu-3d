/* =========================================================================================
   6zr-tiendo.js · THANH TIẾN ĐỘ NHIỆM VỤ (người dùng yêu cầu: "tạo 1 thanh tiến độ nhiệm vụ ở góc
   màn hình khi vào làm nhiệm vụ"). #mprog dưới cột phải của HUD, chỉ hiện khi có G.mission.
   Cốt truyện: MP_STEPS[nv] = các bước theo m.stage, mỗi bước một đoạn của thanh; dưới cùng là 16 vạch
   cho cả cốt truyện. Việc khác: một đoạn. mpPart(m): phần đã xong của bước đang làm (0–1), lấy từ mốc đua,
   đợt, đồng hồ giữ chỗ…, không có thì theo quãng đường còn lại tới m.tgt; không bao giờ lùi trong một bước.
   ========================================================================================= */
const MP_STEPS = {
  1: [['', 'Chở Thảo về tiệm']], 2: [['prep', 'Dựng rào chắn'], ['wave', 'Giữ tiệm 3 đợt']],
  3: [['car', 'Lên xe Chú Sáu'], ['go', 'Tới gara'], ['clear', 'Dọn zombie'], ['bars', 'Chặn 4 lối vào']],
  4: [['van', 'Lên xe van'], ['go', 'Tới bệnh viện'], ['board', 'Đón người sống sót'], ['back', 'Về gara']],
  5: [['go', 'Tới bãi xe'], ['find', 'Vào chiếc SUV'], ['wire', 'Nối dây'], ['back', 'Về gara']],
  6: [['cd', 'Vào vạch'], ['race', 'Đua với Bé Na']],
  7: [['go', 'Lên trạm y tế'], ['van', 'Lên xe van'], ['run', 'Chở thuốc về'], ['thief', 'Đuổi tên trộm'], ['crate', 'Nhặt thùng thuốc'], ['home', 'Về gara']],
  8: [['visit', 'Gặp ba đại ca'], ['choose', 'Chọn đồng minh'], ['home', 'Về gara'], ['defend', 'Giữ gara']],
  9: [['go', 'Tới Gia Lâm'], ['near', 'Vào bãi xe'], ['fight', 'Hạ Tùng Bốc Đầu'], ['choose', 'Tha hay hạ']],
  10: [['go', 'Tới trụ sở công an'], ['hold', 'Giữ trụ sở 3 đợt']],
  11: [['go', 'Tới cảng'], ['find', 'Tìm xe thép'], ['hold', 'Mở khóa xe thép'], ['drive', 'Chở huyết thanh về']],
  12: [['board', 'Lên xe buýt'], ['go', 'Chuyến xe cuối cùng']], 13: [['', 'Giữ trụ sở 3 đợt']],
  14: [['go', 'Ra đường vành đai'], ['chase', 'Phá 3 xe van']],
  15: [['up', 'Lên đỉnh đèo'], ['meet', 'Gặp Khải Râu'], ['fight', 'Đánh lui phục kích'], ['choose', 'Tha hay hạ'], ['down', 'Xuống chân đèo']],
  16: [['go', 'Ra cầu vịnh'], ['near', 'Lên giữa cầu'], ['fight', 'Hạ Vinh Bạc'], ['choose', 'Quyết định cuối']],
};
const MP_NAME = { giao: 'GIAO HÀNG', xeom: 'CHẠY XE ÔM', dua: 'ĐUA XE', duaon: 'ĐUA ONLINE', truy: 'TRUY ĐUỔI', boss: 'VIỆC ĐẠI CA GIAO' };
// a story mission begins: its name is told in the box itself (người dùng yêu cầu: tên nhiệm vụ đi cùng thanh nhiệm
// vụ, không hiện chữ to giữa màn hình), lit up for a few seconds with the act and what to do
function mprogNew(act, line) { MPROG.act = act; MPROG.say = line || ''; MPROG.newT = G.t + 7; MPROG.key = ''; }
const MPROG = { act: '', say: '', newT: 0, el: null, key: '', m: null, st: null, d0: 0, f: 0 };
function mpFoes(L) { let n = 0, a = 0; for (const c of L) if (c) for (const e of c.members) { n++; if (!gangBeaten(e)) a++; } return n ? 1 - a / n : 0; }
function mpPart(m) {
  const w3 = (w, n, left, all) => clamp((Math.max(0, w) + (w >= 0 && all ? 1 - left / all : 0)) / n, 0, 1);
  if (m.lead) return mpFar(m);
  if (m.id === 'story') {
    const s = m.stage; if (!m.nv) return s === 'danh' ? 1 - mdLeft(m) / 3 : s === 'chay' ? mpFar(m) : 0;
    if (m.nv === 2) return s === 'prep' ? BARS.length / 4 : w3(m.wave, 3, storyZAlive() + (m.toSpawn ? m.toSpawn.length : 0), m.wave >= 0 ? NV2_WAVES[m.wave].length : 0);
    if (m.w && m.w.k !== undefined) return w3(m.w.k, 3, storyZAlive() + m.w.q.length, 9);
    if (m.nv === 13) return w3(m.wave, 3, 1 - mpFoes(m.foes), 1);
    if (s === 'wire') return m.wire / 8;
    if (m.nv === 11 && s === 'hold') return m.hold / 12;
    if (m.nv === 8 && s === 'visit') return m.k / 3;
    if (s === 'defend') return mpFoes(m.foes);
    if (s === 'fight') return mpFoes(STORY.crews.filter(c => c !== m.friend));
    if (s === 'chase' && m.vans) return m.vans.filter(v => s2Lost(v) || v.driver !== 'ai').length / m.vans.length;
    if (s === 'bars' && m.spots) return clamp(BARS.length / m.spots.length, 0, 1);
    if (s === 'board' && m.surv) return m.surv.length ? (m.saved || 0) / m.surv.length : 0;
    if (s === 'choose' || s === 'meet' || s === 'cd') return 0.5;
  }
  return mpFar(m);
}
// how much of the way to the target is behind
function mpFar(m) {
  const t = missionTarget(); if (!t) return 0;
  const p = P.car || P, d = dist(p.x, p.y, t.x, t.y); if (P.car === t) return MPROG.f;
  if (!MPROG.d0 || d > MPROG.d0 && MPROG.f < 0.02) MPROG.d0 = d;
  return MPROG.d0 > 60 ? clamp(1 - (d - 40) / MPROG.d0, 0, 1) : 0;
}
function mpState() {
  const m = G.mission; if (!m) return null;
  const st = m.lead ? 'lead' : m.stage || '', story = m.id === 'story', N = story ? storyDef(m.nv) : null;
  if (MPROG.m !== m || MPROG.st !== st) { MPROG.m = m; MPROG.st = st; MPROG.d0 = 0; MPROG.f = 0; }
  MPROG.f = clamp(Math.max(MPROG.f, mpPart(m) || 0), 0, 1);
  let steps = story ? MP_STEPS[m.nv] || [['', 'Làm nhiệm vụ']] : m.mpS || [['', '']], i = 0;
  if (story && m.lead) i = -1; else if (steps.length > 1) { i = steps.findIndex(q => q[0] === st); if (i < 0) i = MPROG.i > 0 ? Math.min(MPROG.i, steps.length - 1) : 0; }
  MPROG.i = i;
  const pct = Math.round(100 * (i < 0 ? 0 : (i + MPROG.f) / steps.length));
  return { story, m, steps, i, f: MPROG.f, pct,
    top: story && !m.nv ? 'MỞ ĐẦU' : story ? 'HỒI ' + storyAct(m.nv) + ' · NV ' + m.nv + '/' + STORY_NV.length : 'NHIỆM VỤ',
    name: story ? N.name : m.name || (m.reg && m.c && m.c.name ? m.c.name.toUpperCase() : MP_NAME[m.id]) || 'ĐANG LÀM VIỆC',
    line: i < 0 ? 'Đang tới điểm bắt đầu · ' + Math.round(100 * MPROG.f) + '%' : steps.length > 1 ? 'Bước ' + (i + 1) + '/' + steps.length + ' · ' + steps[i][1] : steps[i][1] || 'Đang làm' };
}
function mprogTick() {
  let el = MPROG.el;
  if (!el) {
    const tr = document.getElementById('tr'); if (!tr) return;
    el = MPROG.el = document.createElement('div'); el.id = 'mprog'; el.hidden = true; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Tiến độ nhiệm vụ');
    el.innerHTML = '<div class="mpT"><span></span><b></b></div><div class="mpA"></div><div class="mpN"></div><div class="mpB"></div><div class="mpL"></div><div class="mpS"></div><div class="mpD"></div>'; tr.appendChild(el);
  }
  const s = G.state === 'title' ? null : mpState(); if (el.hidden === !!s) el.hidden = !s; if (!s) { MPROG.key = ''; MPROG.m = null; return; }
  const q = Math.round(s.f * 50), fresh = s.story && G.t < MPROG.newT && MPROG.newT - G.t < 8, key = [fresh, s.m.id, s.m.nv, s.i, q, s.steps.length, s.line, STORY.done].join('|'); if (key === MPROG.key) return; MPROG.key = key;
  el.setAttribute('aria-valuenow', s.pct);
  const [T, A, N, B, L, S, D] = el.children; el.classList.toggle('new', fresh); A.textContent = fresh ? MPROG.act : ''; D.textContent = fresh ? MPROG.say : ''; T.firstChild.textContent = s.top; T.lastChild.textContent = s.pct + '%'; N.textContent = s.name; L.textContent = s.line;
  B.innerHTML = s.steps.map((_, i) => '<i><u style="width:' + (i < s.i ? 100 : i === s.i ? q * 2 : 0) + '%"></u></i>').join('');
  S.innerHTML = s.story && s.m.nv ? STORY_NV.map((_, i) => '<i class="' + (i + 1 === s.m.nv ? 'now' : i < STORY.done ? 'ok' : '') + '"></i>').join('') : '';
}
/* ---------- thu gọn ô nhiệm vụ ---------- */
// người dùng yêu cầu: "thanh tab nhiệm vụ sẽ thu gọn sau vài giây tránh chặn mất màn hình". #obj, #mprog, #htBox fold
// into a thin strip GON.T seconds after they last said something new (numbers do not count); a new step, a tap, or
// coming back from a menu or the map opens them again
const GON = { T: 6, L: [] };
function gonOpen(el) { const q = GON.L.find(o => o.el === el); if (!q || !el.classList.contains('fold')) return false; q.t = GON.T; el.classList.remove('fold'); return true; }
function gonTick(dt) {
  for (const [id, part] of [['obj', '#objText'], ['mprog', '.mpN,.mpL'], ['htBox', 'strong']]) {
    let q = GON.L.find(o => o.id === id);
    if (!q) { const el = document.getElementById(id); if (!el) continue; q = { id, el, say: [...el.querySelectorAll(part)], key: '', t: 0 }; GON.L.push(q); if (id !== 'htBox') el.addEventListener('click', () => { if (gonOpen(el)) sfxClick(); }); }
    if (q.el.hidden) { q.key = ''; continue; }
    const key = q.say.map(e => e.textContent).join('|').replace(/[\d.,:%]+/g, '');
    if (key !== q.key || G.state !== 'play' || q.el.classList.contains('new')) { q.key = key; q.t = GON.T; } else if (q.t > 0) q.t -= dt;
    const fold = q.t <= 0; if (q.el.classList.contains('fold') !== fold) q.el.classList.toggle('fold', fold);
  }
}
