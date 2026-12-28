/* ============ CHẾ ĐỒ: crafting (user request) ============
   Bits and pieces CHE.m = [vải, sắt vụn, cồn, linh kiện] come from zombies, from people knocked down and from the crates
   on the roofs (6zzv-leotreo.js), as a sack on the ground (item kind 'doche'). The key I (phone: ĐỒ) opens the workbench on
   #shopScreen; recipes open with the level (CHE_R: lv). Bandages are kept and used with X. The nail trap and the noise maker
   are put down in front at once: CHE.put. Sharpening: cheK() × bare hands and blades for 3 minutes. Save key `che`. */
const CHE_M = [['VẢI', '#d8cdb8'], ['SẮT VỤN', '#9fb0bf'], ['CỒN', '#8fd3ff'], ['LINH KIỆN', '#ffcf5a']], CHE_CAP = 60, CHE_BAG = 6;
const CHE = { m: [0, 0, 0, 0], bang: 0, mai: 0, n: 0, open: false, put: [], useT: 0, tip: 0, t: 0 };
const cheK = () => G.t < CHE.mai ? 1.5 : 1;
const cheAmmo = (k, n) => () => { const w = WEAP[k], c = w.pick * 4; if ((P.ammo[k] || 0) >= c) return w.name + ' đầy túi rồi'; P.ammo[k] = Math.min(c, (P.ammo[k] || 0) + n); return ''; };
// [id, name, what it does, needs, level, make() → '' or why not]
const CHE_R = [
  ['bang', 'Băng gạc', () => 'hồi nửa cây máu · ' + (IN.touch ? 'chạm BĂNG' : 'phím X') + ' để dùng · đang có ' + CHE.bang, [2, 0, 1, 0], 1, () => { if (CHE.bang >= CHE_BAG) return 'Mang tối đa ' + CHE_BAG + ' cuộn băng'; CHE.bang++; return ''; }],
  ['tieu', 'Phi tiêu ×6', () => 'phóng xa, không gây tiếng động', [0, 2, 0, 0], 1, cheAmmo('dart', 6)],
  ['xang', 'Bom xăng ×2', () => 'đốt cháy cả đám', [1, 0, 2, 0], 1, cheAmmo('molotov', 2)],
  ['giap', 'Áo giáp vá', () => 'thêm 50 giáp', [4, 3, 0, 0], 2, () => { if (P.armor >= 100) return 'Áo giáp còn nguyên'; P.armor = Math.min(100, P.armor + 50); return ''; }],
  ['khoi', 'Lựu đạn khói ×2', () => 'che mắt công an, chạy trốn', [1, 1, 1, 0], 3, cheAmmo('smoke', 2)],
  ['bay', 'Bẫy đinh', () => 'đặt ngay trước mặt, đâm chân 8 lần', [0, 4, 0, 0], 4, () => chePut('bay')],
  ['mai', 'Mài dao, quấn tay', () => 'đánh gần mạnh gấp rưỡi trong 3 phút', [1, 2, 0, 0], 5, () => { if (CHE.mai > G.t + 150) return 'Vừa mài xong, còn bén lắm'; CHE.mai = G.t + 180; return ''; }],
  ['dan', 'Hộp đạn', () => 'thêm đạn cho mọi khẩu đang có', [0, 2, 0, 1], 6, () => { takeItem('ammo'); return ''; }],
  ['luu', 'Lựu đạn ×2', () => 'nổ mạnh', [0, 2, 1, 1], 8, cheAmmo('grenade', 2)],
  ['loa', 'Loa nhử', () => 'kêu 10 giây dụ zombie lại gần rồi nổ', [0, 1, 1, 3], 10, () => chePut('loa')],
];
const cheHas = q => q[3].every((n, k) => CHE.m[k] >= n), cheText = a => a.map((n, k) => n ? n + ' ' + CHE_M[k][0].toLowerCase() : '').filter(Boolean).join(', ');
function cheAdd(a) { for (let k = 0; k < 4; k++) CHE.m[k] = clamp(CHE.m[k] + (a[k] || 0), 0, CHE_CAP); }
function cheMake(id) {
  const q = CHE_R.find(r => r[0] === id); if (!q) return false;
  if (SKL.lv < q[4]) { toast('🔒 Lên cấp ' + q[4] + ' mới biết chế món này'); sfxClick(); return false; }
  if (!cheHas(q)) { toast('Thiếu đồ: cần ' + cheText(q[3])); sfxClick(); return false; }
  const why = q[5](); if (why) { toast(why); sfxClick(); return false; }
  for (let k = 0; k < 4; k++) CHE.m[k] -= q[3][k]; CHE.n++; xpGain(8, 'Chế đồ'); sfxCock(); toast('Chế xong: ' + q[1].toLowerCase(), 2); if (CHE.open) cheRender(); save(); return true;
}
/* ---------- the workbench ---------- */
function cheOpen() {
  if (G.state !== 'play' || !P.active || G.over || CUT.on || P.downT > 0 || ZG.on) return; if (P.car) { toast('Xuống xe đã rồi mới chế đồ được'); return; } if (LEO.cl || P.z > 0) return;
  CHE.open = true; G.state = 'shop'; releaseInputs(); P.aiming = false; P.vx = P.vy = 0; showScreen('shopScreen', true); cheRender();
}
function cheClose() { CHE.open = false; }
function cheRender() {
  const el = id => document.getElementById(id), L = el('shopList'); el('shopName').textContent = 'CHẾ ĐỒ'; el('shopName').style.color = '#ffcf5a'; el('shopWho').textContent = 'TÚI ĐỒ NGHỀ'; el('shopLeave').textContent = 'XONG';
  el('shopInfo').textContent = CHE_M.map((m, k) => m[0] + ': ' + CHE.m[k]).join(' · ') + '. Nhặt túi đồ rơi ra từ zombie, kẻ địch và thùng trên mái nhà.';
  const top = L.scrollTop; L.textContent = ''; L.classList.add('vk');
  if (CHE.bang > 0) { const b = document.createElement('button'); b.className = 'btn'; b.dataset.id = 'dung'; b.textContent = 'DÙNG BĂNG GẠC (' + CHE.bang + ')'; b.addEventListener('click', () => { cheHeal(); cheRender(); }); L.append(b); }
  for (const q of CHE_R) {
    const b = document.createElement('button'), ok = SKL.lv >= q[4], can = ok && cheHas(q); b.className = 'btn ghost' + (can ? '' : ' poor'); b.dataset.id = q[0];
    b.textContent = q[1].toUpperCase() + (ok ? ' · ' + cheText(q[3]) : ' · 🔒 CẤP ' + q[4]); const s = document.createElement('small'); s.style.cssText = 'display:block;opacity:.75;text-transform:none;letter-spacing:0;margin-top:3px'; s.textContent = q[2](); b.append(s);
    b.addEventListener('click', () => cheMake(q[0])); L.append(b);
  }
  L.scrollTop = top;
}
function cheHeal() {
  if (!P.active || G.over || P.car) return false; if (CHE.bang <= 0) { toast('Hết băng gạc · mở CHẾ ĐỒ (' + (IN.touch ? 'nút ĐỒ' : 'phím I') + ') để làm'); return false; } if (P.hp >= PLAYER_HP - 5) { toast('Máu còn đầy'); return false; } if (G.t < CHE.useT) return false;
  CHE.useT = G.t + 2.5; CHE.bang--; P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * 0.5); phoHeal(705); nz(0.35, 2400, 0.12, 'bandpass', 0.8); toast('Băng bó xong · còn ' + CHE.bang + ' cuộn'); return true;
}
/* ---------- picking things up ---------- */
function cheSack(n) { const a = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const r = Math.random(); a[r < 0.32 ? 0 : r < 0.64 ? 1 : r < 0.86 ? 2 : 3]++; } return a; }
function cheTake(a) {
  a = a || cheSack(2 + Math.floor(Math.random() * 2)); if (CHE.m.every(n => n >= CHE_CAP)) return false; cheAdd(a); sfxPickup(); toast('Nhặt được ' + cheText(a) + (CHE.tip++ < 3 ? ' · ' + (IN.touch ? 'chạm ĐỒ' : 'phím I') + ' để chế đồ' : ''), 2.4); return true;
}
function cheRoof(id) { const a = [2 + id % 2, 2 + (id >> 1) % 2, 2, 1 + id % 3 % 2 + (id % 4 === 0 ? 1 : 0)]; cheAdd(a); return ' · ' + cheText(a); }   // a crate on a roof
function cheDrop(e, p) { if (Math.random() < p) ITEMS.push({ kind: 'doche', x: e.x + rr(-8, 8), y: e.y + rr(-8, 8), t: 0, drop: true, life: 45 }); }
/* ---------- what stands on the ground: nails, the noise maker ---------- */
function chePut(k) {
  const ca = Math.cos(P.a), sa = Math.sin(P.a), x = P.x + ca * 20, y = P.y + sa * 20; if (LEO.on || solidAt(x, y)) return 'Chỗ này không đặt được, ra chỗ trống'; if (CHE.put.length >= 6) CHE.put.shift();
  CHE.put.push({ k, x, y, a: P.a, z: groundZ(x, y), n: 8, t: k === 'loa' ? 10 : 300, b: 0, hit: new Map() }); return '';
}
function cheTick(dt) {
  for (let i = CHE.put.length - 1; i >= 0; i--) {
    const q = CHE.put[i]; q.t -= dt;
    if (q.k === 'loa') {
      if ((q.b -= dt) <= 0) { q.b = 1; zombieHear(q.x, q.y, 1300); const v = vol3(q.x, q.y); if (v > 0) { tone(880, 0.18, 0.25 * v, 'square', 0, 1200); tone(660, 0.2, 0.2 * v, 'square', 0.25, 900); } }
      if (q.t <= 0) { CHE.put.splice(i, 1); vkBoom(q.x, q.y, 220, 110, 'player'); } continue;
    }
    if (q.t <= 0 || q.n <= 0) { CHE.put.splice(i, 1); continue; }
    if ((q.b -= dt) > 0) continue; q.b = 0.15;
    vkEach(q.x, q.y, 15, (e, kind) => { if (kind === 'ped' || kind === 'remote' || q.n <= 0 || (e.ez || 0) > q.z + 9 || q.hit.get(e) > G.t) return; q.hit.set(e, G.t + 1.6); q.n--; e.vx = (e.vx || 0) * 0.1; e.vy = (e.vy || 0) * 0.1; vkHurt(e, kind, 55, 0, 0, 'player'); if (kind === 'zombie' && e.state !== 'dead') { e.state = 'stun'; e.stunT = 1.1; } });
  }
}
const vol3 = (x, y) => clamp(1 - dist(x, y, P.x, P.y) / 900, 0, 1);
function cheDraw() {
  if (!IM.doche) {
    const s = new Geo(), c = rgb01('#b08a55'); s.ico(0, -0.6, 0, 3, c, 0.85); s.cyl(0, 0, 1.6, 3.4, 0.9, 8, rgb01('#7a5a30'), rgb01('#7a5a30')); s.ico(0, 3.6, 0, 1.3, c, 0.6); IM.doche = glInst(s, 70);
    const n = new Geo(), m = rgb01('#8b939c'), w = rgb01('#6b4a2a'); n.box(-9, 0, -7, 9, 0.8, -5.6, w); n.box(-9, 0, 5.6, 9, 0.8, 7, w); n.box(-0.8, 0, -7, 0.8, 0.8, 7, w); for (let a = -8; a <= 8; a += 2.6) for (let b = -6; b <= 6; b += 2.4) n.cone(a, b, 0.4, 3.2, 0.42, 5, m); PM.cheBay = glInst(n, 8);
    const l = new Geo(), d = rgb01('#23262c'), r = rgb01('#c22a22'); l.box(-3, 0, -2, 3, 7, 2, d); l.box(-2.2, 1, 2, 2.2, 6, 2.5, rgb01('#5a616b')); for (const x of [-4.2, 4.2]) l.box(x - 0.9, 0, -0.9, x + 0.9, 5.5, 0.9, r); PM.cheLoa = glInst(l, 8);
  }
  for (const q of CHE.put) if (inView(q.x, q.y, 40)) { instPush(q.k === 'loa' ? PM.cheLoa : PM.cheBay, q.x, q.z + 0.3, q.y, -q.a, 0, 0, 1, 1, 1, 1, q.k === 'loa' && q.b > 0.7 ? 0.8 : 0.05); if (q.k === 'loa') qPush(QB.decA, q.x, 0.8, q.y, 0, 60 + 60 * (1 - q.b), 60 + 60 * (1 - q.b), ...atCell(AT.ring), 1, 0.35, 0.2, q.b); }
}
function cheSaveData() { return { m: CHE.m, b: CHE.bang, n: CHE.n, tip: Math.min(3, CHE.tip) }; }
function cheRestore(d) {
  CHE.m = [0, 0, 0, 0]; CHE.bang = CHE.n = CHE.tip = CHE.mai = 0; CHE.put.length = 0; if (!d || typeof d !== 'object') return;
  if (Array.isArray(d.m)) for (let k = 0; k < 4; k++) CHE.m[k] = clamp(d.m[k] | 0, 0, CHE_CAP); CHE.bang = clamp(d.b | 0, 0, CHE_BAG); CHE.n = Math.max(0, d.n | 0); CHE.tip = clamp(d.tip | 0, 0, 3);
}
