/* =========================================================================================
   6zs-capdo.js · CẤP ĐỘ VÀ KỸ NĂNG (người dùng yêu cầu: "làm gì cũng được điểm kinh nghiệm, lên cấp thì
   mở kỹ năng lái xe, đánh nhau, buôn bán").
   SKL.xp: tổng điểm kinh nghiệm; cấp tính ra từ đó (lvNeed). Mỗi cấp được 1 điểm kỹ năng, bỏ vào 9 kỹ năng
   của 3 nhánh (SKILLS), mỗi kỹ năng 3 bậc: 27 điểm, đủ dùng ở cấp 28 (LV_MAX).
   Điểm tới từ: tiền kiếm được (nhìn G.money tăng), quãng đường lái và đi bộ, hạ zombie / kẻ địch, việc xong,
   nhiệm vụ truyện, cắt đuôi cảnh sát, tiêu tiền ăn chơi mua sắm. Chỗ khác muốn cho điểm: xpGain(n, 'vì sao').
   Tác dụng: skK(id) = hệ số nhân (chưa học = 1), gọi ở đúng chỗ tính toán: lốp và hư xe 1-core.js, nitro
   2-game.js, máu mất hurtPlayer, đòn tay và súng 6-combat.js, giá mua pay()/clPay, tiền công và thu nhập.
   ========================================================================================= */
const LV_MAX = 28;
const SKILLS = [
  { k: 'lai', name: 'LÁI XE', c: '#5fc8ff', L: [
    { id: 'lop', name: 'Tay lái lụa', what: 'xe bám đường hơn', v: 0.05, u: '%' },
    { id: 'nitro', name: 'Bơm nitro', what: 'nitro tốn ít, nạp nhanh hơn', v: 0.2, u: '%' },
    { id: 'giuxe', name: 'Giữ xe', what: 'va chạm ít hư xe hơn', v: -0.15, u: '%' } ] },
  { k: 'danh', name: 'ĐÁNH NHAU', c: '#ff7a5c', L: [
    { id: 'don', name: 'Đòn nặng', what: 'đấm, chém mạnh hơn', v: 0.15, u: '%' },
    { id: 'da', name: 'Da dày', what: 'trúng đòn mất ít máu hơn', v: -0.1, u: '%' },
    { id: 'sung', name: 'Tay súng vững', what: 'súng đỡ tản, bớt giật, nạp nhanh, đau hơn', v: 0.08, u: '%' } ] },
  { k: 'buon', name: 'BUÔN BÁN', c: '#7bd88f', L: [
    { id: 'gia', name: 'Mặc cả', what: 'mua gì cũng rẻ hơn', v: -0.06, u: '%' },
    { id: 'cong', name: 'Khéo miệng', what: 'tiền công việc nhiều hơn', v: 0.1, u: '%' },
    { id: 'loc', name: 'Có lộc', what: 'cơ sở, bảo kê thu nhiều hơn', v: 0.15, u: '%' } ] },
];
const SKILL = {}; for (const B of SKILLS) for (const q of B.L) SKILL[q.id] = q;
const SK_MAX = 3;
const SKL = { xp: 0, r: {}, lv: 1, money: null, lx: 0, ly: 0, dist: 0, walk: 0, done: null, story: null, esc: null, spendT: 0, upT: 0, el: null, key: '' };

// experience needed to go from level n to n + 1, and the total to have reached level n
const lvStep = n => 60 + 40 * n;
const lvNeed = n => (n - 1) * 60 + 20 * n * (n - 1);
function lvOf(xp) { let n = 1; while (n < LV_MAX && xp >= lvNeed(n + 1)) n++; return n; }
const skRank = id => SKL.r[id] || 0;
const skK = id => 1 + SKILL[id].v * skRank(id);
function skFree() { let u = 0; for (const id in SKILL) u += skRank(id); return Math.max(0, SKL.lv - 1 - u); }

function xpGain(n, why) {
  if (!(n > 0) || G.state === 'title') return;
  if (TRO.rest > 0) n *= 1 + TRO.lv * 0.1;   // well rested at home (6zzz2-phongtro.js)
  SKL.xp = Math.min(lvNeed(LV_MAX), SKL.xp + n);
  if (why && n >= 1) toast('+' + Math.round(n) + ' kinh nghiệm · ' + why, 1.8);
  const lv = lvOf(SKL.xp); if (lv <= SKL.lv) return;
  SKL.lv = lv; SKL.upT = G.t + 6; sfxSuccess();
  const s = 'Có ' + skFree() + ' điểm kỹ năng · ' + (IN.touch ? 'chạm ô CẤP ở góc phải' : 'bấm P') + ' để học';
  if (G.mission) toast('Lên cấp ' + lv + '! ' + s, 4); else bigMsg('LÊN CẤP ' + lv, s, 'good', 3);
  floatText(P.x, P.y - 26, 'LÊN CẤP ' + lv + '!', '#ffd34d');
  save();
}
// a zombie or a gangster beaten by the player
function xpKill(n, zed) { dlyAdd(zed ? 'zed' : 'gang', 1); xpGain(n); SKL.kills = (SKL.kills || 0) + 1; }
// the gun in hand as the player shoots it: steadier sitting down and with practice
function skGun(w, low) {
  const r = skRank('sung'); if (!r && !(low && w.spread)) return w;
  return Object.assign({}, w, { spread: (w.spread || 0) * (low ? 0.5 : 1) * (1 - 0.2 * r), dmg: w.dmg * skK('sung') });
}
// a price after haggling
function skPrice(n) { const k = skK('gia') * (HT.ch >= 4 ? 0.9 : 1); return k === 1 ? n : Math.round(n * k / 100) * 100; }
// money was spent at a shop, a stall, a bar: a little experience, not for buying again and again
function xpSpend(n) { dlyAdd('spend', n); if (G.t < SKL.spendT) return; SKL.spendT = G.t + 20; xpGain(4); }

// once a frame from hudUpdate: what changed since the last look earns experience
function xpTick() {
  if (G.state !== 'play') return;
  if (SKL.money !== null && G.money > SKL.money) { const n = G.money - SKL.money; SKL.money = G.money; dlyAdd('earn', Math.min(n, 500000)); xpGain(Math.min(120, n / 1500)); }
  SKL.money = G.money;
  if (SKL.done !== null && G.done > SKL.done) { dlyAdd('job', G.done - SKL.done); xpGain(25, 'xong việc'); }
  SKL.done = G.done;
  if (SKL.story !== null && STORY.done > SKL.story) xpGain(150, 'xong nhiệm vụ truyện');
  SKL.story = STORY.done;
  const e = G.escapes || 0; if (SKL.esc !== null && e > SKL.esc) { dlyAdd('esc', e - SKL.esc); xpGain(30, 'cắt đuôi cảnh sát'); }
  SKL.esc = e;
  // the way driven and walked (a jump further than 200 units is a teleport)
  const o = P.car || P, d = dist(o.x, o.y, SKL.lx, SKL.ly); SKL.lx = o.x; SKL.ly = o.y;
  if (P.active && !G.over && d < 200) {
    if (P.car && !P.pass && P.car.driver === 'player') { SKL.dist += d; dlyAdd('drive', d); } else if (!P.car) { SKL.walk += d; dlyAdd('walk', d); }
    if (SKL.dist > 1200) { SKL.dist -= 1200; xpGain(1); }
    if (SKL.walk > 500) { SKL.walk -= 500; xpGain(1); }
  }
  xpHud();
}
function xpHud() {
  let el = SKL.el; if (!el) { el = SKL.el = document.getElementById('lv'); if (!el) return; el.addEventListener('click', () => { sfxClick(); skQuick(); }); }
  const a = lvNeed(SKL.lv), f = SKL.lv >= LV_MAX ? 1 : clamp((SKL.xp - a) / lvStep(SKL.lv), 0, 1), n = skFree(), up = G.t < SKL.upT && SKL.upT - G.t < 7;
  const key = SKL.lv + '|' + Math.round(f * 60) + '|' + n + '|' + up; if (key === SKL.key) return; SKL.key = key;
  el.firstElementChild.textContent = 'CẤP ' + SKL.lv; el.children[1].firstChild.style.transform = 'scaleX(' + f.toFixed(3) + ')';
  el.children[2].textContent = n ? '+' + n : ''; el.classList.toggle('up', up);
}

/* ---------- the skills screen ---------- */
function skEffect(q, r) { return (q.v > 0 ? '+' : '−') + Math.round(Math.abs(q.v) * r * 100) + q.u; }
function skRender() {
  const n = skFree(), max = SKL.lv >= LV_MAX, a = lvNeed(SKL.lv), $ = id => document.getElementById(id);
  $('skTop').textContent = 'CẤP ' + SKL.lv + (max ? ' · CAO NHẤT' : ' · còn ' + Math.ceil(lvNeed(SKL.lv + 1) - SKL.xp) + ' điểm nữa lên cấp ' + (SKL.lv + 1));
  $('skBar').style.transform = 'scaleX(' + (max ? 1 : clamp((SKL.xp - a) / lvStep(SKL.lv), 0, 1)).toFixed(3) + ')';
  $('skFree').textContent = n ? 'Anh có ' + n + ' điểm kỹ năng. Bấm vào kỹ năng để học.' : max ? '' : 'Chưa có điểm kỹ năng. Làm việc, lái xe, đánh nhau, ăn chơi… đều được kinh nghiệm.';
  const list = $('skList'); list.textContent = '';
  for (const B of SKILLS) {
    const col = document.createElement('div'); col.className = 'skCol'; col.style.setProperty('--c', B.c);
    const h = document.createElement('h3'); h.textContent = B.name; col.append(h);
    for (const q of B.L) {
      const r = skRank(q.id), full = r >= SK_MAX, b = document.createElement('button');
      b.className = 'skB' + (full ? ' full' : ''); b.dataset.id = q.id; b.disabled = full || !n;
      b.innerHTML = '<b></b><span></span><em></em><i>' + [0, 1, 2].map(i => '<u' + (i < r ? ' class="on"' : '') + '></u>').join('') + '</i>';
      b.children[0].textContent = q.name; b.children[1].textContent = q.what;
      b.children[2].textContent = full ? skEffect(q, r) + ' · đủ bậc' : r ? skEffect(q, r) + ' → ' + skEffect(q, r + 1) : 'học: ' + skEffect(q, 1);
      b.setAttribute('aria-label', q.name + ', ' + q.what + ', bậc ' + r + ' trên ' + SK_MAX);
      b.addEventListener('click', () => { if (skLearn(q.id)) { const again = list.querySelector('[data-id="' + q.id + '"]'); if (again && !again.disabled) again.focus(); } });
      col.append(b);
    }
    list.append(col);
  }
}
function skLearn(id) {
  if (!SKILL[id] || skRank(id) >= SK_MAX || skFree() < 1) { sfxFail(); return false; }
  SKL.r[id] = skRank(id) + 1; sfxCash(); save(); skRender(); xpHud(); return true;
}
function openSkills() { if (G.state !== 'pause') return; skRender(); showScreen('pause', false); showScreen('skScreen', true); }
function closeSkills() { showScreen('skScreen', false); if (SKL.quick) { SKL.quick = false; closePause(); } else if (G.state === 'pause') showScreen('pause', true); }
// straight from the game (P, or a tap on the level box) and straight back to it
function skQuick() { if (G.state !== 'play' || G.over) return; openPause(); SKL.quick = true; openSkills(); }
document.getElementById('pSkill').addEventListener('click', () => { sfxClick(); SKL.quick = false; openSkills(); });
document.getElementById('skBack').addEventListener('click', () => { sfxClick(); closeSkills(); });

/* ---------- save ---------- */
function skSaveData() { return { xp: Math.round(SKL.xp), r: SKL.r }; }
// s: saveData().sk (none in an older save: the jobs already done count for something)
function skRestore(s, done) {
  const d = s && typeof s === 'object' ? s : null;
  SKL.xp = clamp(d ? +d.xp || 0 : Math.min(1500, (done || 0) * 40), 0, lvNeed(LV_MAX)); SKL.lv = lvOf(SKL.xp); SKL.r = {};
  let free = SKL.lv - 1;
  for (const id in SKILL) { const r = Math.min(free, clamp(d && d.r ? d.r[id] | 0 : 0, 0, SK_MAX)); if (r) { SKL.r[id] = r; free -= r; } }
  SKL.money = SKL.done = SKL.story = SKL.esc = null; SKL.dist = SKL.walk = 0; SKL.lx = SKL.ly = 1e9; SKL.spendT = SKL.upT = 0; SKL.key = ''; SKL.quick = false;
}
