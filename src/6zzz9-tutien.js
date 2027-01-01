/* =====================================================================
   6zzz9-tutien.js: life in CÕI TU TIÊN (the place itself: 1g2-tutien.js, pictures: 3z6-tutien.js, effects: 3z5-chieu.js).
   1. PHÉP: weapon `phep` (last in WORDER). The fire button casts the chosen spell where the mouse points (no auto-aim), costs linh lực
      (TNP.mana, comes back by itself); Y / the reload button = next spell. PHEP_S: the named ones; any of the 5064 effects can be learnt too.
   2. TÔNG MÔN (người dùng yêu cầu: "bên tu tiên cũng có vài thế lực tranh đấu với nhau"): three sects TTM, four linh mạch (spirit veins)
      TNV. Sects raid each other's veins (TNW); fighters are TNF.L (own list: hit through rayHit kind 'tien', vkEach, meleeHit).
      The player joins one at its leader (G), earns công trạng, rises in rank; veins of the sect give linh lực faster.
   3. The folk of the island (TNA: not simulated, only drawn), robes (look.tien, drawn by tnWear in 3z6), the six houses, SỰ KIỆN row.
   Saved as `tn`. Nothing here depends on the renderer.
   ===================================================================== */
const TNP = { eq: [], own: [], k: 0, mana: 100, max: 100, cd: 0, castT: 0, hits: [], sh: 0, robe: 0, robes: [0], al: false, on: false, me: -1, pt: 0, n: { cast: 0, kill: 0, cap: 0, win: 0 }, bao: [], gift: false, open: null, seen: false, warm: false };
/* ---------- robes: [name, cloth, trim, price] ---------- */
const TNR = [['Bạch Vân bào', '#e9eef2', '#3f78c4', 0], ['Thanh Trúc y', '#7fb59a', '#e9e2c8', 25000], ['Huyền Mặc bào', '#23262e', '#c9a24a', 30000], ['Hồng Liên y', '#c23a48', '#f3d9a0', 30000], ['Tử Hà bào', '#6a4a9c', '#e6d7ff', 45000], ['Đào Hoa y', '#f2b3c8', '#7f3a56', 45000], ['Kim Long bào', '#d8a83a', '#7a1f1a', 90000], ['Băng Phách y', '#a9d6ee', '#ffffff', 60000]];
const tnLook = i => ({ c: rgb01(TNR[i][1]), t: rgb01(TNR[i][2]), h: null });
/* ---------- spells ----------
   k, id of the effect, name, linh lực, damage, radius, size, how (dat = at the point, minh = round oneself, khien, hoi), price,
   when it strikes (parts of its take), wait, element for the sound, what it does */
const PHEP_S = [
  ['kiem', 953, 'Vạn Kiếm Quy Tông', 26, 46, 78, 2.1, 'dat', 0, [0.38, 0.5, 0.6, 0.7], 0.9, 'kim', 'mưa kiếm rơi xuống chỗ chỉ'],
  ['bang', 454, 'Hàn Băng Phách', 20, 70, 95, 2, 'dat', 0, [0.3], 0.8, 'bang', 'đóng băng cả đám, đứng yên 3 giây'],
  ['hoi', 2584, 'Hồi Xuân Thuật', 34, 0, 0, 1.6, 'hoi', 0, [0.3], 1.6, 'moc', 'hồi nửa cây máu'],
  ['thien', 731, 'Thiên Ngoại Phi Kiếm', 32, 230, 62, 2, 'dat', 40000, [0.45], 1.1, 'kim', 'một thanh cự kiếm giáng thẳng'],
  ['long', 446, 'Hỏa Long Quyết', 34, 80, 90, 2, 'dat', 60000, [0.3, 0.5, 0.7], 1.2, 'hoa', 'rồng lửa cuộn quanh kẻ địch'],
  ['khien', 4764, 'Kim Liên Hộ Thể', 30, 0, 0, 1.5, 'khien', 60000, [], 2, 'quang', 'sen vàng che chở, không mất máu trong 6 giây'],
  ['gio', 4693, 'Cuồng Phong Trận', 26, 60, 120, 2.2, 'dat', 50000, [0.25, 0.45, 0.65], 1, 'gio', 'lốc xoáy hất văng cả đám'],
  ['loi', 1683, 'Thiên Lôi Phán Quyết', 42, 260, 95, 2.4, 'dat', 120000, [0.55], 1.5, 'loi', 'sét trời đánh xuống, tê liệt'],
  ['thach', 411, 'Thiên Thạch Giáng Thế', 60, 420, 150, 2.6, 'dat', 200000, [0.5], 2.5, 'hoa', 'thiên thạch san bằng một vùng, hỏng cả xe'],
  ['song', 2151, 'Song Long Xuất Hải', 40, 95, 100, 2.2, 'dat', 150000, [0.3, 0.5, 0.7], 1.4, 'thuy', 'hai con rồng cuốn lên từ mặt đất'],
  ['phuong', 419, 'Phượng Hoàng Niết Bàn', 80, 150, 160, 2.6, 'dat', 300000, [0.15, 0.25, 0.35, 0.45], 4, 'hoa', 'triệu hồi phượng hoàng lửa'],
  ['thang', 2645, 'Phi Thăng', 25, 0, 0, 1.6, 'hoi', 100000, [0.3], 3, 'quang', 'ánh sáng nâng bước, hồi đầy linh lực trong 6 giây'],
];
const PHEP = new Map(PHEP_S.map(q => [q[0], { k: q[0], id: q[1], n: q[2], m: q[3], dmg: q[4], R: q[5], s: q[6], how: q[7], price: q[8], hit: q[9], cd: q[10], el: q[11], tip: q[12] }]));
/* the other 5000: a name made of its kind and its element, strength from how grand it is */
const TN_EL = { Fire: ['Hỏa', 'hoa'], Arcane: ['Huyền', 'quang'], Light: ['Quang', 'quang'], Water: ['Thủy', 'thuy'], Ice: ['Băng', 'bang'], Shadow: ['Ảnh', 'gio'], Lightning: ['Lôi', 'loi'], Earth: ['Thổ', 'tho'], Nature: ['Mộc', 'moc'], Metal: ['Kim', 'kim'], Air: ['Phong', 'gio'], Cosmos: ['Tinh', 'quang'], Blood: ['Huyết', 'hoa'], Poison: ['Độc', 'moc'], Void: ['Hư', 'gio'] };
const TN_KIND = { dust: 'Trần Bụi', splash: 'Thủy Bắn', ripple: 'Gợn Sóng', steps: 'Túc Ấn', shards: 'Toái Phiến', leaves: 'Lạc Diệp', sparks: 'Hoa Lửa', motes: 'Vi Quang', quake: 'Địa Chấn', trail: 'Lưu Vết', wind: 'Ngự Phong', wave: 'Ba Đào', waterfall: 'Thác Đổ', mist: 'Mê Vụ', burst: 'Bạo Liệt', rain: 'Vũ Lạc', snow: 'Tuyết Lạc', smoke: 'Yên Vân', vortex: 'Toàn Phong', bolt: 'Thiên Lôi', beam: 'Quang Trụ', rainbow: 'Thải Hồng', aurora: 'Cực Quang', meteor: 'Lưu Tinh', projectile: 'Phi Đạn', eclipse: 'Nhật Thực', stars: 'Tinh Thần', crack: 'Liệt Không', fireflies: 'Huỳnh Hỏa', web: 'Thiên La', fountain: 'Dũng Tuyền', flame: 'Liệt Diễm', flag: 'Chiến Kỳ', crystals: 'Tinh Thạch', slash: 'Trảm Kích', aura: 'Hộ Thể', runes: 'Phù Văn', orb: 'Linh Châu', vines: 'Linh Đằng', implosion: 'Quy Nguyên', nova: 'Tân Tinh', shield: 'Thần Thuẫn', laser: 'Xạ Quang', wall: 'Linh Bích', heal: 'Hồi Xuân', portal: 'Truyền Tống', volley: 'Liên Châu', plumes: 'Khói Trụ', cataclysm: 'Tận Thế', elemental: 'Ngũ Hành', blade: 'Kiếm Khí', tracks: 'Hành Tích', rift: 'Phá Giới', empower: 'Gia Trì', vault: 'Phong Ấn', spirit: 'Linh Hồn', biome: 'Vạn Vật', frontier: 'Biên Cương', celestia: 'Thiên Tượng', mythos: 'Thần Thoại', gesture: 'Thủ Ấn', grimoire: 'Bí Thư', curse: 'Chú Thuật', pyre: 'Hỏa Đàn', prism: 'Lăng Quang', breath: 'Thổ Tức', tempest: 'Bão Tố', psyche: 'Tâm Thần', umbra: 'Ám Dạ', ritual: 'Tế Đàn', duel: 'Đối Kiếm', babylon: 'Cổ Thành', bastion: 'Kiên Thành', tide: 'Triều Dâng', judgment: 'Phán Quyết', bolide: 'Hỏa Tinh', siege: 'Công Thành', conflux: 'Hợp Lưu', fracture: 'Toái Vực', aureole: 'Kim Quang', current: 'Hải Lưu', kiln: 'Lò Luyện', electric: 'Điện Quang', breaker: 'Phá Lãng', atelier: 'Linh Công', legends: 'Truyền Thuyết', atlas: 'Địa Đồ', ultimates: 'Tuyệt Kỹ', grove: 'Linh Mộc', archmage: 'Đại Pháp', wonder: 'Kỳ Quan', gift: 'Tặng Lễ', midnight: 'Giao Thừa', wish: 'Ước Nguyện', yearfire: 'Niên Hỏa', countryflag: 'Quốc Kỳ', spacefield: 'Tinh Vực', spaceweapon: 'Tinh Binh', firewords: 'Hỏa Tự' };
const TN_SELF = new Set(['aura', 'shield', 'empower', 'heal', 'aureole', 'bastion']);
function phepOf(k) {
  let q = PHEP.get(k); if (q) return q; const e = typeof ETERU !== 'undefined' && ETERU.byId.get(+k); if (!e) return +k > 0 && +k <= 5064 ? { k: +k, id: +k, n: 'Bí kíp số ' + k, m: 24, dmg: 90, R: 80, s: 1.9, how: 'dat', price: 20000, hit: [0.4], cd: 0.9, el: 'quang', tip: '' } : null;
  const g = { epic: 3, large: 2, big: 2, medium: 1.4, small: 0.8 }[e.scaleTag] || 1.4, E = TN_EL[e.element] || TN_EL.Arcane, self = TN_SELF.has(e.kind);
  q = { k: e.id, id: e.id, n: (TN_KIND[e.kind] || 'Dị Thuật') + ' ' + E[0] + ' ' + e.id, m: Math.round(12 + g * 9), dmg: self ? 0 : Math.round(60 + g * 45), R: 55 + g * 20, s: 1.9, how: e.kind === 'heal' || e.kind === 'empower' ? 'hoi' : self ? 'khien' : 'dat', price: Math.round(10 + g * 10) * 1000, hit: [0.4], cd: 0.7 + g * 0.25, el: E[1], tip: '' };
  PHEP.set(k, q); return q;
}
WEAP.phep = { name: 'Pháp thuật', short: 'PHÁP THUẬT', verb: 'THI PHÁP', rate: 0.5, dmg: 60, range: 620, pick: 1, len: 6, tip: 8, phep: true, unit: 'chiêu' };
WORDER.push('phep'); P.ammo.phep = 0; VK_SHELF.push(['PHÁP THUẬT', ['phep']]);
const tnHas = k => TNP.own.includes(k), tnMax = () => TNP.bao.includes('tui') ? 12 : 8;
function tnLearn(k, quiet) { if (!tnHas(k)) TNP.own.push(k); if (!TNP.eq.includes(k)) { if (TNP.eq.length >= tnMax()) TNP.eq.shift(); TNP.eq.push(k); } P.ammo.phep = Infinity; if (!quiet) { TNP.k = TNP.eq.indexOf(k); sfxSuccess(); } chvWarm([phepOf(k).id]); }
const tnCur = () => phepOf(TNP.eq[TNP.k % Math.max(1, TNP.eq.length)]);
function tnNext() { if (TNP.eq.length < 2) { toast('Mới biết một chiêu · tới Tàng Kinh Các học thêm', 2); return; } TNP.k = (TNP.k + 1) % TNP.eq.length; sfxClick(); const q = tnCur(); chvWarm([q.id]); floatText(P.x, P.y - 18, q.n.toUpperCase(), '#bfe9ff'); }
const tnHud = () => tnCur() ? String(Math.floor(TNP.mana)) : '';   // the box of the weapon: the spell's first two words, then linh lực
Object.defineProperty(WEAP.phep, 'short', { get: () => { const q = tnCur(); return q ? q.n.split(' ').slice(0, 2).join(' ').toUpperCase() : 'PHÁP THUẬT'; } });
function tnSfx(el, x, y, big) {
  const v = Math.max(0.05, vol(x, y)) * (big ? 1 : 0.6), d = spat(x, y, true);
  if (el === 'kim') { for (let k = 0; k < (big ? 4 : 2); k++) tone(1900 + k * 420, 0.5, 0.07 * v, 'triangle', now0() + k * 0.05, 900, d); nz(0.3, 5200, 0.16 * v, 'highpass', 0, d); }
  else if (el === 'bang') { nz(0.5, 6200, 0.2 * v, 'highpass', 0, d); tone(1400, 0.6, 0.08 * v, 'sine', 0, 2600, d); }
  else if (el === 'loi') { nz(0.12, 4200, 0.5 * v, 0, 0, d); nz(1.4, 260, 0.5 * v, 'lowpass', 0, d); tone(60, 0.7, 0.4 * v, 'sine', 0, 28, d); }
  else if (el === 'hoa' || el === 'tho') { nz(0.9, 520, 0.5 * v, 'lowpass', 0, d); tone(80, 0.5, 0.35 * v, 'sine', 0, 34, d); }
  else if (el === 'gio' || el === 'thuy') { nz(1.1, 900, 0.32 * v, 'bandpass', 0.6, d); }
  else { tone(660, 0.8, 0.1 * v, 'sine', 0, 990, d); tone(990, 1, 0.07 * v, 'sine', now0() + 0.12, 1320, d); }
}
// the little show that never needs the big library (its first load, weak phones)
function tnSpark(x, y, el, n, R) { const c = el === 'hoa' ? 'fire' : 'spark'; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = rr(20, 90) * (R || 1); addPart(c, x, y, Math.cos(a) * s, Math.sin(a) * s, rr(0.3, 0.7), rr(2, 5), { h: rr(2, 16), vh: rr(10, 60) }); } }
/* a cast. who: 'player' or a fighter of the sects; the blows come later (TNP.hits) */
function tnCast(q, x, y, a, who, o = {}) {
  const me = who === 'player', D = (o.dur || (typeof ETERU !== 'undefined' && ETERU.byId.get(q.id) || {}).duration || 2), fl = me ? P.ez || 0 : elevTop(x, y);
  const rec = chvPlay(q.id, x, y, { a, s: q.s * (o.s || 1), h: Math.max(0, fl - groundZ(x, y)), k: me ? 1 : 0, follow: q.how === 'dat' ? null : me ? P : who }); if (!CHV.ok || !rec || !rec.m || !rec.m.ready) tnSpark(x, y, q.el, 16, 1.4);
  tnSfx(q.el, x, y, me);
  for (const f of q.hit) TNP.hits.push({ t: G.t + Math.min(3.2, Math.max(0.12, f * D)), x, y, R: q.R * (o.s || 1), dmg: q.dmg * (o.k || 1), el: q.el, who, q }); if (TNP.hits.length > 80) TNP.hits.splice(0, 20); return rec;
}
// the player pulls the trigger with a spell in hand (6-combat.js)
function tnFire() {
  const q = tnCur(); if (!q) { autoSwitch(); return; } P.fireCD = 0.25; if (G.t < TNP.cd) return;
  if (TNP.mana < q.m) { sfxEmpty(); P.fireCD = 0.5; if (!(G.t < TNP.noT)) { TNP.noT = G.t + 4; toast('Hết linh lực · đợi một chút cho hồi lại', 1.6); } return; }
  let x = P.x, y = P.y; if (q.how === 'dat') { const d = dist(P.x, P.y, AIMPT.x, AIMPT.y), m = Math.min(1, WEAP.phep.range / (d || 1)); x = lerp(P.x, AIMPT.x, m); y = lerp(P.y, AIMPT.y, m); if (IN.touch && d < 30) { x = P.x + Math.cos(P.aim) * 130; y = P.y + Math.sin(P.aim) * 130; } }
  TNP.mana -= q.m; TNP.cd = G.t + q.cd; P.fireCD = Math.min(q.cd, 0.6); TNP.castT = G.t + 0.55; TNP.n.cast++;
  tnCast(q, x, y, P.aim, 'player', { k: (TNP.bao.includes('chau') ? 1.25 : 1) * (1 + Math.min(5, tnRank()) * 0.06) });
  if (q.how === 'khien') { TNP.sh = G.t + 6; if (q.k !== 'khien') P.armor = Math.min(100, P.armor + 20); }
  else if (q.how === 'hoi') { if (q.k === 'thang') TNP.reg = G.t + 6; else P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * (q.k === 'hoi' ? 0.5 : 0.25)); }
  if (q.how === 'dat') { G.fightT = G.t + 6; if (!TNP.on) { crime('gunfire'); panicAround(x, y, 420); zombieHear(x, y, 850); } }
}
function tnHitTick() {
  for (let i = TNP.hits.length - 1; i >= 0; i--) {
    const h = TNP.hits[i]; if (G.t < h.t) continue; TNP.hits.splice(i, 1); const me = h.who === 'player';
    if (h.el === 'hoa' || h.el === 'loi' || h.el === 'tho' || h.dmg > 200) { tnSfx(h.el, h.x, h.y, true); if (dist2(h.x, h.y, P.x, P.y) < 260 * 260) camShake(h.dmg > 200 ? 5 : 2); }
    if (!me) { tnFoeBlow(h); continue; } if (!h.dmg) continue;
    const cold = h.el === 'bang' || h.el === 'loi', wind = h.el === 'gio';
    vkEach(h.x, h.y, h.R, (e, kind, dx, dy, d) => { const l = d || 1; vkHurt(e, kind, h.dmg * (1 - d / h.R * 0.45), dx / l, dy / l, 'player'); if (h.el === 'hoa' && kind !== 'tien') vkIgnite(e, kind, 'player'); if (cold) { if (kind === 'zombie' && e.state !== 'dead') { e.state = 'stun'; e.stunT = 3; } else if (kind !== 'ped') e.zapT = G.t + 3; } if (wind && e.vx !== undefined) { e.vx += dx / l * 130; e.vy += dy / l * 130; } });
    for (const v of vehicles) if (v !== P.car && !v.ghost && dist2(v.x, v.y, h.x, h.y) < (h.R + 14) ** 2) { v.sleep = false; const d = dist(v.x, v.y, h.x, h.y) || 1; v.vx += (v.x - h.x) / d * h.dmg * 0.3; v.vy += (v.y - h.y) / d * h.dmg * 0.3; damageVehicle(v, h.dmg * (h.q.k === 'thach' ? 0.9 : 0.22), 'player'); }
  }
}
/* ============ the three sects ============ */
const TTM = [
  { id: 'kiem', n: 'THANH VÂN KIẾM TÔNG', s: 'Thanh Vân', col: '#6cc0ff', c: '#e8eef6', t: '#3f78c4', x: 16880, y: TIEN.y - 560, lead: 'Thanh Vân Tử', fem: false, tip: 'chính phái, ngự kiếm trừ ma', sp: [953, 443, 4340], el: 'kim', bolt: [0.45, 0.8, 1] },
  { id: 'ma', n: 'HUYẾT MA GIÁO', s: 'Huyết Ma', col: '#ff5a55', c: '#2b1418', t: '#b3202e', x: 16010, y: TIEN.y - 640, lead: 'Huyết Ma Lão Tổ', fem: false, tip: 'ma đạo, luyện huyết công', sp: [446, 731, 1683], el: 'hoa', bolt: [1, 0.22, 0.16] },
  { id: 'hoa', n: 'BÁCH HOA CUNG', s: 'Bách Hoa', col: '#ff9ccf', c: '#f6c3d8', t: '#4f9c72', x: 15860, y: TIEN.y + 670, lead: 'Bách Hoa Tiên Tử', fem: true, tip: 'trung lập, dùng hoa làm trận', sp: [574, 4515, 454], el: 'moc', bolt: [1, 0.55, 0.85] },
];
const TN_RANK = [['Ngoại môn đệ tử', 0], ['Nội môn đệ tử', 60], ['Chân truyền đệ tử', 180], ['Hộ pháp', 400], ['Trưởng lão', 800], ['Phó chưởng môn', 1500]];
const tnRank = () => { if (TNP.me < 0) return 0; let r = 0; TN_RANK.forEach((q, k) => { if (TNP.pt >= q[1]) r = k; }); return r; };
// the spirit veins: own = which sect holds it (saved), p = how firmly (0..1)
const TNV = [['Thái Cực Đồ', TIEN.tran.x, TIEN.tran.y, 2], ['Luận Kiếm Đài', TIEN.dai.x, TIEN.dai.y, 0], ['Vườn Đào', 17080, TIEN.y + 500, 2], ['Trấn Ma Lộ', 16285, TIEN.y - 560, 1]].map(([n, x, y, own]) => ({ n, x, y, own, p: 1, q: -1 }));
const TNF = { L: [], bolts: [], N: LOWEND ? 9 : 15 }, TNW = { on: false, t: 45, a: 0, V: null, end: 0, n: 0 };
const tnFoes = (a, b) => a !== b;
function tnFighter(k, x, y, lead) {
  const S = TTM[k], fem = S.fem ? Math.random() < 0.8 : Math.random() < 0.3, hp = lead ? 1500 : 210;
  const look = { shirt: S.c, pants: S.t, skin: pick(SKINS), hair: k === 1 && Math.random() < 0.35 ? '#e8e8ea' : '#15110f', fem: lead ? S.fem : fem, hat: false, tien: { c: rgb01(S.c), t: rgb01(S.t), h: 1 } };
  const f = { sect: k, lead: !!lead, look, x, y, vx: 0, vy: 0, a: rr(0, TAU), hp, max: hp, st: 'go', cd: rr(0.5, 2), ph: Math.random() * 6, sp: rr(46, 58), tx: x, ty: y, downT: 0, th: 0, id: ++TNW.n, swing: 0, hitT: -9, big: rr(5, 12), side: Math.random() < 0.5 ? 1 : -1, pathT: 0, get state() { return this.st === 'down' ? 'down' : 'walk'; } }; TNF.L.push(f); return f;
}
// a free place near the hall of a sect
function tnSpot(S) { for (let i = 0; i < 30; i++) { const x = S.x + rr(-60, 60), y = S.y + rr(-40, 40); if (!solidAt(x, y) && !circAt(x, y, 6)) return [x, y]; } return [S.x, S.y]; }
function tnHurt(f, dmg, dx, dy, owner) {
  if (f.st === 'down') return; f.hp -= dmg; f.hitT = G.t; if (owner === 'player') gtHelp(f.R, 0, dmg); f.x += dx * 2; f.y += dy * 2; if (owner === 'player') { f.mad = G.t + 30; for (const o of TNF.L) if (o.sect === f.sect && dist2(o.x, o.y, f.x, f.y) < 260 * 260) o.mad = G.t + 20; }
  if (f.hp > 0) return; f.st = 'down'; f.downT = f.lead ? 40 : rr(9, 14); f.fa = Math.atan2(dy, dx); tnSpark(f.x, f.y, 'quang', 10, 0.7);
  if (owner === 'player') { gtStones(f.lead ? 15 : 1); TNP.n.kill++; tnMerit(f.lead ? 80 : f.sect === TNP.me ? -30 : 10, f.lead ? 'Hạ ' + TTM[f.sect].lead : ''); xpGain(f.lead ? 60 : 8, 'Tỉ thí'); if (f.lead) { earn(60000); toast('Hạ được ' + TTM[f.sect].lead + ' · +' + fmtMoney(60000), 3); } }
}
function tnMerit(n, why) {
  if (TNP.me < 0) return; const r = tnRank(); TNP.pt = Math.max(0, TNP.pt + n); const q = tnRank(); if (n > 0) floatText(P.x, P.y - 14, '+' + n + ' công trạng', TTM[TNP.me].col);
  if (q > r) { bigMsg(TN_RANK[q][0].toUpperCase(), TTM[TNP.me].n + ' phong chức cho anh', '', 3); sfxSuccess(); const g = 20000 * q; earn(g); toast('Quà tông môn · +' + fmtMoney(g), 3); chvPlay(2645, P.x, P.y, { s: 1.6, follow: P, k: 1 }); save(); }
}
const earn = n => { G.money += n; sfxCash(); };
const tnEnemyOfP = f => (TNP.on || f.gt && f.mad > G.t) && P.active && P.downT <= 0 && !G.over && (TNP.me >= 0 ? f.sect !== TNP.me && (f.mad > G.t || TNW.on && (f.sect === TNW.a || TNW.V && f.sect === TNW.V.own) || dist2(P.x, P.y, f.x, f.y) < 110 * 110) : f.mad > G.t);
function tnStepTo(f, tx, ty, sp, dt) {
  if (f.x < 13600) { const d = dist(f.x, f.y, tx, ty); if (d < 5) { f.vx = f.vy = 0; f.mv = false; return true; } const x = f.x, y = f.y; navigate(f, tx, ty, sp > 60 ? 128 : 85, dt); const s = Math.hypot(f.x - x, f.y - y); f.ph += s * 0.17; f.mv = s > dt * 6; return false; }   // in the city: round the houses like everybody
  const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy); if (d < 4) { f.mv = false; return true; } let a = Math.atan2(dy, dx) + (f.turnT > G.t ? f.turn : 0); const ok = b => { const x = f.x + Math.cos(b) * 9, y = f.y + Math.sin(b) * 9; return !solidAt(x, y) && !circAt(x, y, 4) && tienD(x, y) < -30; };
  if (!ok(a)) { let g = null; for (const o of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const b = a + o * f.side; if (ok(b)) { g = b; f.turn = o * f.side; f.turnT = G.t + 0.7; break; } } if (g === null) { f.mv = false; return false; } a = g; }
  const s = Math.min(d, sp * dt); f.x += Math.cos(a) * s; f.y += Math.sin(a) * s; f.vx = Math.cos(a) * sp; f.vy = Math.sin(a) * sp; f.a += wrapAng(a - f.a) * Math.min(1, dt * 9); f.ph += s * 0.17; f.mv = true; return false;
}
function tnFoeBlow(h) {
  const k = h.who.sect; for (const f of TNF.L) if (f.st !== 'down' && f.sect !== k && dist2(f.x, f.y, h.x, h.y) < h.R * h.R) { const d = dist(f.x, f.y, h.x, h.y) || 1; tnHurt(f, h.dmg * (1 - d / h.R * 0.5), (f.x - h.x) / d, (f.y - h.y) / d, 'tien'); if (h.el === 'bang') f.zapT = G.t + 2; }
  if (h.who.R) for (const e of gtFoes(h.who.R)) { const d = dist(e.x, e.y, h.x, h.y); if (d < h.R) gtHit(e, h.dmg * (1 - d / h.R * 0.5), (e.x - h.x) / (d || 1), (e.y - h.y) / (d || 1)); }
  if (tnEnemyOfP(h.who) && !P.car && dist2(P.x, P.y, h.x, h.y) < h.R * h.R) tnHurtP(Math.min(26, h.dmg * 0.2), h);
}
function tnHurtP(d, from) { hurtPlayer(d, from); }   // the golden lotus stops it (hurtPlayer in 2-game.js)
function tnFightTick(f, dt) {
  f.swing = Math.max(0, f.swing - dt * 2.4); if (f.goneT && G.t > f.goneT && (f.st === 'down' || !inView(f.x, f.y, 20) || G.t > f.goneT + 30)) { f.gone = true; return; } if (f.st === 'down') { f.downT -= dt; f.mv = false; if (f.downT <= 0 && !f.R && !f.gt) { const S = TTM[f.sect]; [f.x, f.y] = tnSpot(S); f.hp = f.max; f.st = 'go'; f.mad = 0; } return; }
  if (f.zapT > G.t) { f.mv = false; return; } if (f.hp < f.max && G.t - f.hitT > 6) f.hp = Math.min(f.max, f.hp + dt * 14);
  if ((f.th -= dt) <= 0) {   // whom to fight, where to go
    f.th = rr(0.3, 0.6); let b = null, bd = f.R ? 430 * 430 : 230 * 230; for (const o of TNF.L) if (o.st !== 'down' && o.sect !== f.sect) { const war = TNW.on && (f.sect === TNW.a || TNW.V && f.sect === TNW.V.own), d = dist2(o.x, o.y, f.x, f.y); if (d < (war ? bd : Math.min(bd, 120 * 120))) { bd = d; b = o; } }
    if (f.R) for (const o of gtFoes(f.R)) { const d = dist2(o.x, o.y, f.x, f.y); if (d < bd) { bd = d; b = o; } } if (tnEnemyOfP(f)) { const d = dist2(P.x, P.y, f.x, f.y); if (d < bd * 1.2) b = P; } f.foe = b;
    const S = TTM[f.sect]; let gx = S.x, gy = S.y; if (f.R || f.guard) { gx = (f.R || f.guard).x; gy = (f.R || f.guard).y; } else if (f.leave) { gx = f.x + 200; gy = f.y; } if (f.V) { gx = f.V.x; gy = f.V.y; } if (dist2(gx, gy, f.gx || 0, f.gy || 0) > 100 || Math.random() < 0.08) { f.gx = gx; f.gy = gy; const a = rr(0, TAU), r = rr(20, f.V ? 95 : 60); f.tx = gx + Math.cos(a) * r; f.ty = gy + Math.sin(a) * r; }
  }
  const e = f.foe; if (e && (e === P ? !tnEnemyOfP(f) : e.state === 'down' || e.gone)) f.foe = null;
  if (!f.foe) { tnStepTo(f, f.tx, f.ty, f.V ? f.sp * 1.35 : f.sp * 0.55, dt); return; }
  const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), w = f.lead ? 130 : 95 + f.id % 4 * 14;
  if (d > w + 25) tnStepTo(f, e.x, e.y, f.sp * 1.35, dt); else { const s = f.side * (Math.sin(G.t * 0.7 + f.id) > 0 ? 1 : -1); tnStepTo(f, f.x - dy / d * 40 * s - dx / d * (d < w - 30 ? 40 : 0), f.y + dx / d * 40 * s - dy / d * (d < w - 30 ? 40 : 0), f.sp * 0.6, dt); f.a += wrapAng(a - f.a) * Math.min(1, dt * 14); }
  if ((f.cd -= dt) > 0 || d > 230 || !hasLOS(f.x, f.y, e.x, e.y)) return; const S = TTM[f.sect]; f.cd = rr(1.3, 2.6) * (f.lead ? 0.7 : 1); f.swing = 1;
  // now and then a great spell, mostly a bolt of light
  if ((f.big -= 1) <= 0 && CHV.L.length < chvMax() - 2 && dist2(f.x, f.y, P.x, P.y) < 700 * 700) { f.big = f.lead ? rr(2, 4) : rr(5, 11); const id = pick(S.sp), q = { id, s: 1.6, how: 'dat', hit: [0.45], R: 62, dmg: f.lead ? 130 : 80, el: S.el }; tnCast(q, e.x, e.y, a, f, { s: f.lead ? 1.3 : 1 }); return; }
  TNF.bolts.push({ x: f.x + Math.cos(a) * 8, y: f.y + Math.sin(a) * 8, z: 13, a: a + rr(-0.05, 0.05), v: 300, t: 0, life: Math.min(1, (d + 70) / 300), f, dmg: f.lead ? 60 : 30, c: S.bolt }); if (TNF.bolts.length > 60) TNF.bolts.shift(); if (dist2(f.x, f.y, P.x, P.y) < 420 * 420) nz(0.16, 2600, 0.07 * vol(f.x, f.y), 'bandpass', 1.5, spat(f.x, f.y));
}
function tnBoltTick(dt) {
  for (let i = TNF.bolts.length - 1; i >= 0; i--) {
    const b = TNF.bolts[i]; b.t += dt; b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; let end = b.t > b.life || solidAt(b.x, b.y);
    if (!end) for (const o of TNF.L) if (o.st !== 'down' && o.sect !== b.f.sect && dist2(o.x, o.y, b.x, b.y) < 81) { tnHurt(o, b.dmg, Math.cos(b.a), Math.sin(b.a), 'tien'); end = true; break; }
    if (!end && !P.car && tnEnemyOfP(b.f) && dist2(P.x, P.y, b.x, b.y) < 81) { tnHurtP(b.f.lead ? 12 : 6, b.f); end = true; }
    if (!end && b.f.R) for (const o of gtFoes(b.f.R)) if (dist2(o.x, o.y, b.x, b.y) < 90) { gtHit(o, b.dmg, Math.cos(b.a), Math.sin(b.a)); end = true; break; }
    if (end) { for (let k = 0; k < 4; k++) addPart('spark', b.x, b.y, rr(-60, 60), rr(-60, 60), rr(0.15, 0.35), rr(1.5, 3), { h: b.z, vh: rr(-10, 40) }); TNF.bolts.splice(i, 1); }
  }
}
// raids: one sect on a vein of another; whoever stands there alone takes it
function tnWarStart(a, V) {
  TNW.on = true; TNW.a = a; TNW.V = V; TNW.end = G.t + 110; const D = V.own;
  for (const f of TNF.L) f.V = f.sect === a || f.sect === D && !f.lead ? V : null; for (const f of TNF.L) if (f.lead) f.V = f.sect === a && Math.random() < 0.35 ? V : null;
  if (TNP.me >= 0 && (TNP.me === a || TNP.me === D)) { toast(TNP.me === D ? '⚔️ ' + TTM[a].s + ' đang đánh ' + V.n + ' · về giữ!' : '⚔️ Tông môn đang đánh chiếm ' + V.n + ' của ' + TTM[D].s, 4); if (dist(P.x, P.y, V.x, V.y) > 200) { TNW.pin = true; } }
}
function tnWarEnd() { const V = TNW.V; TNW.on = false; TNW.V = null; TNW.pin = false; TNW.t = rr(40, 80); for (const f of TNF.L) f.V = null; if (V) V.q = -1; }
function tnVeinTick(dt) {
  if (GTH.R && GTH.R.kind === 'dao') return;   // a gang is here: the sects leave each other alone (6zzza-giaothoa.js)
  if (!TNW.on) { if ((TNW.t -= dt) <= 0) { const L = TNV.slice().sort(() => Math.random() - 0.5), V = L[0], c = [0, 1, 2].filter(k => k !== V.own), a = TNP.me >= 0 && c.includes(TNP.me) && Math.random() < 0.55 ? TNP.me : pick(c); tnWarStart(a, V); } return; }
  const V = TNW.V, n = [0, 0, 0]; for (const f of TNF.L) if (f.st !== 'down' && dist2(f.x, f.y, V.x, V.y) < 135 * 135) n[f.sect] += f.lead ? 3 : 1; const here = TNP.me >= 0 && TNP.on && !P.car && P.downT <= 0 && dist2(P.x, P.y, V.x, V.y) < 135 * 135; if (here) n[TNP.me] += 3;
  const d = n[TNW.a] - n[V.own]; if (d) V.p = clamp(V.p - Math.sign(d) * Math.min(3, Math.abs(d)) * dt * 0.022, 0, 1);
  if (V.p <= 0) { const old = V.own; V.own = TNW.a; V.p = 1; V.fl = G.t; if (TNP.on) { chvPlay(4945, V.x, V.y, { s: 3, light: 1 }); if (TNP.me >= 0) toast(TTM[V.own].s + ' chiếm ' + V.n + (TNP.me === old ? ' của tông môn ta' : ''), 3); } if (here && TNP.me === V.own) { TNP.n.cap++; tnMerit(40); earn(15000); gtStones(10); toast('Chiếm được ' + V.n + ' · +' + fmtMoney(15000), 3); } tnWarEnd(); save(); }
  else if (G.t > TNW.end) { if (here && TNP.me === V.own) { tnMerit(25); earn(8000); gtStones(6); toast('Giữ vững ' + V.n + ' · +' + fmtMoney(8000), 3); } V.p = 1; tnWarEnd(); }
}
/* ============ the folk of the island: only drawn ============ */
const TNA = { L: null };
function tnFolk() {
  const Y = TIEN.y, rnd = mulberry32(4471), L = TNA.L = [], R = a => a[Math.floor(rnd() * a.length)], add = (r, x, y, a, o) => { const i = Math.floor(rnd() * TNR.length), fem = rnd() < 0.45, q = Object.assign({ r, x, y, a, ph: rnd() * 6, look: { shirt: TNR[i][1], pants: TNR[i][2], skin: R(SKINS), hair: rnd() < 0.12 ? '#e4e4e6' : '#15110f', fem, hat: false, tien: Object.assign(tnLook(i), { h: 1 }) } }, o); L.push(q); return q; };
  for (const b of TIEN_B) if (b.t === 'shop') add('chu', b.x + 22, Y + b.s * 142, b.face, { b, act: R(['back', 'cross', 'hips']) });
  const n = LOWEND ? 6 : 14; for (let k = 0; k < n; k++) { const x = lerp(TIEN.path.x0 + 80, TIEN.path.x1 - 60, rnd()); const o = { sp: 12 + rnd() * 5, tx: x, ty: Y, w: rnd() * 5 }; if (k % 4 === 1) o.look = makeLook(); add('di', x, Y + (rnd() - 0.5) * 110, 0, o); }   // one in four: a visitor from the city
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add('thien', TIEN.tran.x + Math.cos(a) * 128, Y + Math.sin(a) * 128, a + Math.PI, { act: 'pray', z: 3 + k % 3 * 2 }); }
  for (let k = 0; k < 3; k++) add('thien', TIEN.ho.x + Math.cos(k * 2.1 + 1) * 24, TIEN.ho.y + Math.sin(k * 2.1 + 1) * 24, k * 2.1 + 1, { act: k ? 'talk' : 'back' });
  for (let k = 0; k < (LOWEND ? 4 : 9); k++) add('bay', 0, 0, 0, { d: 260 + rnd() * 900, h: 130 + rnd() * 230, w: (rnd() < 0.5 ? -1 : 1) * (0.05 + rnd() * 0.05), p0: rnd() * TAU, ox: (rnd() - 0.5) * 700, oy: (rnd() - 0.5) * 700 });
}
function tnFolkTick(dt) {
  if (!TNA.L) tnFolk(); const T = TIEN;
  for (const q of TNA.L) {
    if (q.r === 'di') { const V = TNW.V; if (V && Math.abs(q.x - V.x) < 210 && Math.abs(V.y - T.y) < 200) { const s = q.x < V.x ? -1 : 1; q.w = 0; q.tx = clamp(V.x + s * 260, T.path.x0 + 80, T.path.x1 - 60); q.sp = Math.max(q.sp, 42); } else if (q.sp > 20) q.sp = 14;   // away from the fighting
      if (q.w > 0) { q.w -= dt; q.mv = false; continue; } if (castGo(q, q.tx, q.ty, q.sp, dt)) { q.w = Math.random() < 0.4 ? rr(2, 7) : 0; q.tx = clamp(q.x + rr(-380, 380), T.path.x0 + 80, T.path.x1 - 60); q.ty = T.y + rr(-62, 62); } }
    else if (q.r === 'bay') { const a = q.p0 + G.t * q.w; q.x = T.x + q.ox + Math.cos(a) * q.d; q.y = T.y + q.oy + Math.sin(a) * q.d; q.a = a + Math.PI / 2 * Math.sign(q.w); q.z = q.h + Math.sin(G.t * 0.5 + q.ph) * 16; }
  }
}
/* ============ every step ============ */
if (TIEN.sx) { const S = TIEN.the, Y = TIEN.y; TIEN.E = elevAdd([[S.x0, Y, 0], [S.x1, Y, S.h], [S.x1 + 12, Y, S.h]], S.w - 5, { kind: 'tien' }); TIEN.E2 = elevAdd([[S.x1 + 4, Y, S.h], [S.x2 + 30, Y, S.h]], 224, { kind: 'tien' });
  // walls: beside the stair, round the terrace, the main hall
  for (const s of [-1, 1]) { const y = (a, b) => [Math.min(Y + s * a, Y + s * b), Math.max(Y + s * a, Y + s * b)], [a, b] = y(S.w - 3, S.w + 9), [c, d] = y(S.w + 9, 232), [e, f] = y(226, 400); addSolid(S.x0 + 26, a, S.x1, b, false); addSolid(S.x1 - 8, c, S.x1 + 4, d, false); addSolid(S.x1 - 120, e, S.x2 + 330, f, false); addCirc(S.x2 - 60, Y + s * 175, 16, 'pole'); }
  addSolid(S.x2 + 22, Y - 230, S.x2 + 330, Y + 230, false); }
function tnTick(dt) {
  phoTick(dt); gtTick(dt);
  const near = P.active && P.x > 13600, on = near && inTien(P.x, P.y, 30); TNP.max = 100 + tnRank() * 12 + GTH.dp * 10 + (TNP.bao.includes('ngoc') ? 40 : 0);
  if (TNP.mana < TNP.max) { let v = 0; if (TNP.me >= 0) for (const q of TNV) if (q.own === TNP.me && !(q.rob > G.t)) v++; TNP.mana = Math.min(TNP.max, TNP.mana + dt * (TNP.reg > G.t ? 18 : 5 + v * 0.9 + (TNP.bao.includes('ngoc') ? 3 : 0) + (on ? 2 : 0))); }
  if (TNP.hits.length) tnHitTick(); if (G.t < TNP.sh && TNP.sh - G.t > 6.5) TNP.sh = 0;
  const robe = TNP.al || on; if (robe !== !!(P.look && P.look.tien) || TNP.rl !== TNP.robe) { TNP.rl = TNP.robe; if (robe) P.look.tien = tnLook(TNP.robe); else if (P.look) delete P.look.tien; }
  if (P.x > 11800 && !TNP.warm && P.active) { TNP.warm = true; chvWarm([953]); }
  if (on !== TNP.on) { TNP.on = on; if (on) tnArrive(); else if (TNW.pin) TNW.pin = false; }
  if (!near) {   // away from the island: only those who came to the city for a raid
    if (TNF.L.some(f => !f.gt)) { TNF.L = TNF.L.filter(f => f.gt && f.x < 13600); TNF.bolts.length = 0; tnWarEnd(); } if (TNF.L.length) { for (const f of TNF.L) tnFightTick(f, dt); for (let i = 0; i < TNF.L.length; i++) for (let j = i + 1; j < TNF.L.length; j++) separate(TNF.L[i], TNF.L[j], 12); tnBoltTick(dt); } return;
  }
  tnFolkTick(dt); if (!TNF.L.some(f => !f.gt)) { for (let k = 0; k < TNF.N; k++) { const S = TTM[k % 3]; tnFighter(k % 3, ...tnSpot(S)); } for (let k = 0; k < 3; k++) { const f = tnFighter(k, TTM[k].x, TTM[k].y, true); f.a = Math.atan2(TIEN.y - f.y, TIEN.tran.x - f.x); } }
  for (const f of TNF.L) tnFightTick(f, dt); for (let i = 0; i < TNF.L.length; i++) for (let j = i + 1; j < TNF.L.length; j++) separate(TNF.L[i], TNF.L[j], 12);
  for (const f of TNF.L) if (solidAt(f.x, f.y) || tienD(f.x, f.y) > -20) { if (f.ox !== undefined && !solidAt(f.ox, f.oy)) { f.x = f.ox; f.y = f.oy; } else [f.x, f.y] = tnSpot(TTM[f.sect]); } else { f.ox = f.x; f.oy = f.y; }   // pushed into a wall: back to where he stood
  tnBoltTick(dt); tnVeinTick(dt); tnShow(dt);
}
function tnArrive() {
  chvAsk(); if (!TNP.gift) { TNP.gift = true; for (const k of ['kiem', 'bang', 'hoi']) tnLearn(k, true); TNP.k = 0; P.weapon = 'phep'; bigMsg('CÕI TU TIÊN', 'Tiên nhân tặng anh ba chiêu: ' + (IN.touch ? 'nút bắn để thi pháp, NẠP để đổi chiêu' : 'chuột trái thi pháp, phím Y đổi chiêu'), '', 6); save(); }
  else if (!TNP.seen) toast('Cõi Tu Tiên', 2); TNP.seen = true; chvWarm(TNP.eq.slice(0, 4).map(k => phepOf(k).id));
}
// what goes on by itself: petals in the peach wood, two masters on the terrace trading great spells, a circle over the great sign at night
function tnShow(dt) {
  if (!CHV.ok || !TNP.on) return; const T = TIEN; for (const [k, id, x, y, s, R] of [['a', 104, T.dao.x, T.dao.y, 7, 620]]) { const near = dist2(P.x, P.y, x, y) < R * R; let q = T['fx' + k]; if (near && (!q || q.end) && CHV.L.length < chvMax() - 3) T['fx' + k] = chvPlay(id, x, y, { s, loop: true, light: 0, k: -1 }); else if (!near && q && !q.end) { chvStop(q); T['fx' + k] = null; } }
  if ((T.showT = (T.showT || 6) - dt) <= 0) { T.showT = rr(9, 16); const x = T.the.x2 - 150, a = rr(0, TAU); if (dist2(P.x, P.y, x, T.y) < 900 * 900) { chvPlay(pick([2151, 4515, 749, 656, 3199]), x + Math.cos(a) * 60, T.y + Math.sin(a) * 90, { s: 2.6, h: T.the.h }); } }
}
/* ============ G: houses and leaders ============ */
const tnShopNear = () => { if (!TNP.on || P.car) return null; for (const b of TIEN_B) if (b.t === 'shop' && Math.abs(P.x - b.x) < 60 && Math.abs(P.y - (TIEN.y + b.s * 140)) < 26) return b; return null; };
const tnLeadNear = () => { if (!TNP.on || P.car) return null; for (const f of TNF.L) if (f.lead && f.st !== 'down' && !(f.mad > G.t) && dist2(f.x, f.y, P.x, P.y) < 30 * 30) return f; return null; };
function tnHint() { const b = tnShopNear(); if (b) return clKey() + 'VÀO ' + b.name; const f = tnLeadNear(); if (f) return clKey() + (TNP.me === f.sect ? 'BÁI KIẾN ' : TNP.me < 0 ? 'XIN GIA NHẬP ' : 'GẶP ') + (TNP.me === f.sect ? TTM[f.sect].lead.toUpperCase() : TTM[f.sect].n); return null; }
function tnAction() { const b = tnShopNear(), f = b ? null : tnLeadNear(); if (!b && !f) return false; tnOpen(b ? b.k : 'mon', f); return true; }
const TN_BAO = [['ngoc', 'Tụ Linh Ngọc', 'linh lực nhiều thêm 40, hồi nhanh hơn', 80000], ['chau', 'Hỏa Thần Châu', 'chiêu đánh mạnh thêm một phần tư', 120000], ['tui', 'Túi Càn Khôn', 'mang được 12 chiêu thay vì 8', 60000], ['kinh', 'Hộ Tâm Kính', 'giảm một phần ba sát thương phải chịu ở Cõi Tu Tiên', 100000]];
function tnOpen(kind, f) {
  if (G.state !== 'play' && !TNP.open) return; TNP.open = { kind, f, tab: 'ten', n: 40, sel: null }; G.state = 'shop'; releaseInputs(); P.aiming = false; P.vx = P.vy = 0; showScreen('shopScreen', true); const el = document.getElementById('shopScreen'); el.classList.toggle('ao', kind === 'phap'); chvAsk(); tnRender();
}
function tnClose() { if (!TNP.open) return; if (TNP.pv) chvStop(TNP.pv); TNP.pv = null; TNP.open = null; document.getElementById('shopScreen').classList.remove('ao'); document.getElementById('aoTabs').hidden = true; save(); }
function tnRender() {
  const S = TNP.open; if (!S) return; const $ = id => document.getElementById(id), L = $('shopList'), T = $('aoTabs'), top = L.dataset.t === 'tn' + S.kind + S.tab ? L.scrollTop : 0; L.dataset.t = 'tn' + S.kind + S.tab; L.textContent = ''; L.classList.add('vk'); T.hidden = S.kind !== 'phap'; T.textContent = '';
  const b = TIEN_B.find(q => q.k === S.kind), row = (t, sub, f, on, poor) => { const e = document.createElement('button'); e.className = 'btn ghost' + (on ? ' on' : '') + (poor ? ' poor' : ''); e.textContent = t; if (sub) { const s = document.createElement('small'); s.style.cssText = 'display:block;opacity:.75;text-transform:none;letter-spacing:0;margin-top:3px'; s.textContent = sub; e.append(s); } e.addEventListener('click', f); L.append(e); return e; };
  $('shopName').textContent = b ? b.name : S.kind === 'cho' ? 'CHỢ HAI CÕI' : TTM[S.f.sect].n; $('shopName').style.color = b || S.kind === 'cho' ? '#f7d77c' : TTM[S.f.sect].col; $('shopLeave').textContent = 'XONG'; const info = t => { $('shopInfo').textContent = t; }, buy = (n, f) => { if (!pay(n)) return; f(); sfxSuccess(); tnRender(); }, fm = n => fmtMoney(skPrice(n));
  if (S.kind === 'phap') {
    $('shopWho').textContent = 'KHO BÍ KÍP · 5.064 CHIÊU'; const tabs = [['ten', 'Bí kíp'], ['co', 'Đang mang'], ...Object.entries(TN_EL).map(([k, v]) => [k, v[0]])]; for (const [k, n] of tabs) { const e = document.createElement('button'); e.className = 'btn ghost' + (S.tab === k ? ' on' : ''); e.textContent = n; e.dataset.k = k; e.addEventListener('click', () => { S.tab = k; S.n = 40; sfxClick(); tnRender(); }); T.append(e); }
    info('Tiền: ' + fmtMoney(G.money) + ' · mang ' + TNP.eq.length + '/' + tnMax() + ' chiêu. Bấm để xem thử, bấm lần nữa để học.');
    if (S.tab.length > 3 && typeof ETERU === 'undefined') { info('Đang mở kho bí kíp, đợi một chút…'); setTimeout(() => { if (TNP.open === S) tnRender(); }, 700); return; }
    const ids = S.tab === 'ten' ? PHEP_S.map(q => q[0]) : S.tab === 'co' ? TNP.own : ETERU.effects.filter(e => e.element === S.tab).map(e => e.id);
    for (const k of ids.slice(0, S.n)) { const q = phepOf(k), own = tnHas(k), eq = TNP.eq.includes(k), pr = Math.round(q.price * (1 - tnRank() * 0.05)); const e = row(q.n.toUpperCase() + (own ? eq ? ' · ĐANG MANG' : ' · ĐÃ HỌC' : pr ? ' · ' + fm(pr) : ''), (q.tip ? q.tip + ' · ' : '') + 'linh lực ' + q.m + (q.dmg ? ' · sức mạnh ' + q.dmg * q.hit.length : ''), () => { if (S.sel !== k) { S.sel = k; tnTry(q); tnRender(); return; } if (!own) buy(pr, () => { tnLearn(k); toast('Học được: ' + q.n, 2); }); else if (eq) { if (TNP.eq.length > 1) { TNP.eq.splice(TNP.eq.indexOf(k), 1); TNP.k = 0; } sfxClick(); tnRender(); } else { tnLearn(k); tnRender(); } }, S.sel === k, !own && G.money < pr); e.dataset.id = k; }
    if (ids.length > S.n) row('XEM THÊM ' + Math.min(40, ids.length - S.n) + ' CHIÊU', 'còn ' + (ids.length - S.n), () => { S.n += 40; tnRender(); });
  } else if (S.kind === 'ao') {
    $('shopWho').textContent = 'MAY Y PHỤC TU TIÊN'; info('Tiền: ' + fmtMoney(G.money) + '. Vào Cõi Tu Tiên là tự khoác áo này.'); TNR.forEach((q, i) => { const own = TNP.robes.includes(i); const e = row(q[0].toUpperCase() + (own ? TNP.robe === i ? ' · ĐANG MẶC' : '' : ' · ' + fm(q[3])), '', () => own ? (TNP.robe = i, sfxClick(), tnRender()) : buy(q[3], () => { TNP.robes.push(i); TNP.robe = i; }), TNP.robe === i, !own && G.money < q[3]); const c = document.createElement('i'); c.style.background = `linear-gradient(90deg,${q[1]} 60%,${q[2]} 60%)`; e.prepend(c); });
    row(TNP.al ? 'MẶC CẢ Ở THÀNH PHỐ: CÓ' : 'MẶC CẢ Ở THÀNH PHỐ: KHÔNG', 'bấm để đổi', () => { TNP.al = !TNP.al; sfxClick(); tnRender(); }, TNP.al);
  } else if (S.kind === 'dan') {
    $('shopWho').textContent = 'ĐAN DƯỢC'; info('Tiền: ' + fmtMoney(G.money)); row('HỒI XUÂN ĐAN · ' + fm(5000), 'đầy máu', () => buy(5000, () => { P.hp = PLAYER_HP; chvPlay(2584, P.x, P.y, { s: 1.5, follow: P, k: 1 }); })); row('TỤ LINH ĐAN · ' + fm(3000), 'đầy linh lực', () => buy(3000, () => { TNP.mana = TNP.max; })); row('KIM CANG ĐAN · ' + fm(8000), 'mình đồng da sắt: đầy giáp', () => buy(8000, () => { P.armor = 100; })); gtBreak(row);
  } else if (S.kind === 'kiem') {
    $('shopWho').textContent = 'BINH KHÍ'; info('Tiền: ' + fmtMoney(G.money)); for (const [k, p] of [['sword', 9000], ['spear', 11000], ['machete', 12000], ['dart', 4000]]) { const w = WEAP[k], own = w.melee && P.ammo[k] > 0; row(w.name.toUpperCase() + (own ? ' · ĐÃ CÓ' : ' · ' + fm(p)), w.melee ? 'sức mạnh ' + w.dmg : '12 chiếc', () => { if (own) { P.weapon = k; closeShop(); return; } buy(p, () => { P.ammo[k] = w.melee ? Infinity : Math.min(w.pick * 4, (P.ammo[k] || 0) + 12); P.weapon = k; }); }, own, !own && G.money < p); }
  } else if (S.kind === 'tuu') {
    $('shopWho').textContent = 'TỬU LÂU'; info('Ngồi nghỉ chân, nghe chuyện giang hồ.'); row('NGỒI UỐNG TRÀ TIÊN · ' + fm(2000), 'đầy máu, đầy linh lực', () => buy(2000, () => { P.hp = PLAYER_HP; TNP.mana = TNP.max; })); for (const V of TNV) row(V.n.toUpperCase(), 'linh mạch do ' + TTM[V.own].n + ' giữ' + (TNW.V === V ? ' · ' + TTM[TNW.a].s + ' đang đánh' : ''), () => { G.waypoint = { x: V.x, y: V.y }; toast('Đã chỉ đường tới ' + V.n, 2); closeShop(); });
  } else if (S.kind === 'cho') { $('shopWho').textContent = TNP.on ? 'BUÔN VỚI THÀNH PHỐ' : 'BUÔN VỚI CÕI TU TIÊN'; gtRender(row, buy, info, fm);
  } else if (S.kind === 'bao') { row('CHỢ HAI CÕI · BUÔN HÀNG, ĐỔI LINH THẠCH', 'đang có ' + GTH.lt + ' linh thạch', () => tnOpen('cho'));
    $('shopWho').textContent = 'BÁU VẬT'; info('Tiền: ' + fmtMoney(G.money) + '. Mua một lần, dùng mãi.'); for (const [k, n, t, p] of TN_BAO) { const own = TNP.bao.includes(k); row(n.toUpperCase() + (own ? ' · ĐÃ CÓ' : ' · ' + fm(p)), t, () => { if (!own) buy(p, () => TNP.bao.push(k)); }, own, !own && G.money < p); }
  } else {
    const M = TTM[S.f.sect], me = TNP.me === S.f.sect; $('shopWho').textContent = M.lead.toUpperCase() + ' · CHƯỞNG MÔN'; info(M.tip.replace(/^./, c => c.toUpperCase()) + '. ' + (me ? 'Anh là ' + TN_RANK[tnRank()][0].toLowerCase() + ', công trạng ' + TNP.pt + (TN_RANK[tnRank() + 1] ? '/' + TN_RANK[tnRank() + 1][1] : '') + '.' : TNP.me >= 0 ? 'Anh đang là người của ' + TTM[TNP.me].s + '.' : 'Anh chưa theo tông môn nào.'));
    if (!me) row((TNP.me < 0 ? 'BÁI NHẬP ' : 'PHẢN MÔN, THEO ') + M.n, TNP.me < 0 ? 'cùng tông môn giành linh mạch' : 'mất hết công trạng ở ' + TTM[TNP.me].s, () => { TNP.me = S.f.sect; TNP.pt = 0; const i = [0, 2, 5][TNP.me]; if (!TNP.robes.includes(i)) TNP.robes.push(i); TNP.robe = i; for (const f of TNF.L) if (f.sect === TNP.me) f.mad = 0; bigMsg('GIA NHẬP ' + M.n, 'Được tặng ' + TNR[i][0], '', 4); sfxSuccess(); closeShop(); save(); });
    else { row(TNW.on && (TNW.a === TNP.me || TNW.V.own === TNP.me) ? 'RA TRẬN Ở ' + TNW.V.n.toUpperCase() : 'XIN ĐÁNH CHIẾM LINH MẠCH', 'chiếm được: +40 công trạng, ' + fmtMoney(15000), () => { if (!(TNW.on && (TNW.a === TNP.me || TNW.V.own === TNP.me))) { const V = TNV.filter(q => q.own !== TNP.me).sort((a, c) => dist2(a.x, a.y, P.x, P.y) - dist2(c.x, c.y, P.x, P.y))[0]; if (!V) { toast('Cả bốn linh mạch đã về tay tông môn ta!', 3); return; } if (TNW.on) tnWarEnd(); closeShop(); tnWarStart(TNP.me, V); } else closeShop(); if (TNW.V) G.waypoint = { x: TNW.V.x, y: TNW.V.y }; }); row('RỜI TÔNG MÔN', 'làm tán tu, không theo ai', () => { TNP.me = -1; TNP.pt = 0; closeShop(); toast('Anh đã rời tông môn', 2); save(); }); }
    for (const V of TNV) row(V.n.toUpperCase(), TTM[V.own].n + ' đang giữ', () => { G.waypoint = { x: V.x, y: V.y }; closeShop(); }, V.own === S.f.sect);
  }
  L.scrollTop = top;
}
/* trying a spell in the library: on the path before the house, seen from the side (tnCam) */
const TN_PV = [16060, TIEN.y + 6];
function tnTry(q) { if (TNP.pv) chvStop(TNP.pv); TNP.pv = chvPlay(q.id, TN_PV[0], TN_PV[1], { s: Math.min(2, q.s), k: 2, a: -0.7 }); tnSfx(q.el, P.x, P.y, true); }
function tnCam(dt) { TNP.camT = (TNP.camT || 0) + dt; const a = Math.sin(TNP.camT * 0.12) * 0.25 + 2.2, wide = VW > VH * 1.05, [x, y] = TN_PV, r = 128, off = wide ? -34 : 0, sx = Math.sin(a), sy = -Math.cos(a); cam.x = x; cam.y = y; CAM.eye = [x + Math.cos(a) * r + sx * -off, 34, y + Math.sin(a) * r * 0.55 - sy * off]; CAM.tgt = [x - sx * off, 24, y - sy * off]; CAM.near = 1; CAM.fovY = 0.95; CAM.dist = r; CAM.hide = true; }
/* ============ map, names, travelling there, saving ============ */
function tnMap(c, pos, S0, u, mini, mapHit) {
  const put = (X, Y, ic, col, tip) => { const [x, y] = pos(X, Y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, u * (mini ? 0.8 : 1), ic, col); if (mapHit) mapHit(x, y, 13 * u, tip); };
  if (!mini || P.x > 13000) { for (const V of TNV) put(V.x, V.y, TNW.V === V ? '⚔️' : '💠', TTM[V.own].col, 'Linh mạch ' + V.n + ' · ' + TTM[V.own].n); for (const b of TIEN_B) if (b.t === 'shop' && (mini || MAPV.z > 2)) put(b.x, b.y, { phap: '📜', ao: '👘', dan: '⚗️', kiem: '🗡️', tuu: '🍵', bao: '💎' }[b.k], 'rgba(40,70,66,0.95)', b.name); }
  if (!mini) { put(TIEN.gate.x, TIEN.y, '⛩️', 'rgba(140,40,34,0.95)', 'Cõi Tu Tiên · đi theo đại lộ Thông Thiên'); }
}
// Extend the island's cached satellite image east, without widening the main grid on phones.
let tnMapLand = null;
function tnPaint(m) {
  const T = TIEN, S = WG.s;
  if (!T.sx) return;
  const start = WG.ox + (WG.nx - 1) * S;
  if (!tnMapLand) {
    tnMapLand = document.createElement('canvas');
    tnMapLand.width = Math.ceil((T.x1 - start) / S) + 1;
    tnMapLand.height = Math.ceil((T.y1 - T.y0) / S) + 1;
    const ctx = tnMapLand.getContext('2d');
    for (let j = 0; j < tnMapLand.height; j++) for (let i = 0; i < tnMapLand.width; i++) {
      const x = start + i * S, y = T.y0 + j * S, d = tienCoastD(x, y);
      if (d > 0) continue;
      ctx.fillStyle = d > -35 ? '#b9a674' : d > -130 ? '#c8b27a' : rgbStr(mixRgb([86, 118, 59], [106, 154, 88], sstep(start, T.x0, x)));
      ctx.fillRect(i, j, 1, 1);
    }
  }
  m.drawImage(tnMapLand, start - S / 2, T.y0 - S / 2, tnMapLand.width * S, tnMapLand.height * S);
  const disc = (x, y, r, c) => { m.fillStyle = c; m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill(); };
  for (const o of T.groves) disc(o.x, o.y, o.s * 22, o.k === 'dao' ? '#c79c86' : '#44663b');
  m.fillStyle = '#8d93a3'; m.fillRect(T.sx, T.y - T.hw, T.loop.x - T.loop.r - T.sx, T.hw * 2); m.fillStyle = '#e8c547'; m.fillRect(T.sx, T.y - 8, T.loop.x - T.loop.r - T.sx, 16);
  m.strokeStyle = '#8d93a3'; m.lineWidth = 92; m.strokeRect(T.loop.x - T.loop.r, T.y - T.loop.r, T.loop.r * 2, T.loop.r * 2); disc(T.loop.x, T.y, 90, '#cfd8dc'); m.strokeStyle = '#d3d0c4'; m.lineCap = 'round'; for (const p of T.PATHS) { m.lineWidth = p[4] * 2; m.beginPath(); m.moveTo(p[0], p[1]); m.lineTo(p[2], p[3]); m.stroke(); }
  m.fillStyle = '#4f93a8'; m.beginPath(); m.ellipse(T.ho.x, T.ho.y, T.ho.rx, T.ho.ry, 0, 0, TAU); m.fill(); disc(T.ho.x, T.ho.y, T.ho.isle, '#d3d0c4'); disc(T.dai.x, T.dai.y, T.dai.r, '#c9b9a0'); disc(T.dao.x, T.dao.y + 60, 210, 'rgba(243,166,189,0.6)'); disc(T.tran.x, T.tran.y, T.tran.r, '#8fd6c0'); for (const o of T.NUI) disc(o.x, o.y, o.r * 0.8, '#7f8a86');
  m.fillStyle = '#d3d0c4'; m.fillRect(T.the.x0, T.y - T.the.w, T.the.x2 + 250 - T.the.x0, T.the.w * 2); m.fillRect(T.the.x1, T.y - 230, T.the.x2 + 250 - T.the.x1, 460); m.fillStyle = '#2c7f78'; for (const b of TIEN_B) m.fillRect(b.x - b.hx, b.y - b.hy, b.hx * 2, b.hy * 2); m.fillRect(T.the.x2 + 30, T.y - 196, 190, 392);
}
MAP_LABELS.push({ x: TIEN.x, y: TIEN.y - 1200, t: 'CÕI TU TIÊN', town: true }, { x: 12600, y: TIEN.y - 260, t: 'ĐẠI LỘ THÔNG THIÊN' });
// at once from SỰ KIỆN: a flash of the sword and he stands at the gate
function tnGo() { if (G.mission || G.stars > 0 || G.over || P.downT > 0) { toast('Xong việc đang làm đã rồi mới đi được', 3); return false; } if (gtHas()) { toast('Đang xách hàng, kiếm không chở nổi · đi theo Đại lộ Thông Thiên', 3); return false; } if (P.car) exitCar(true); P.car = null; P.x = TIEN.gate.x + 46; P.y = TIEN.y; P.ez = 0; P.z = 0; P.vx = P.vy = 0; P.a = 0; cam.x = P.x; cam.y = P.y; CAM.yaw = 0; CAM.pitch = CAM.pitch || 0; fadeFlash(); chvPlay(710, P.x, P.y, { s: 1.4, k: 1 }); return true; }
function tnSaveData() { return { e: TNP.eq, o: TNP.own, k: TNP.k, r: TNP.robe, rs: TNP.robes, al: TNP.al ? 1 : 0, me: TNP.me, pt: TNP.pt, n: TNP.n, b: TNP.bao, g: TNP.gift ? 1 : 0, v: TNV.map(q => q.own) }; }
function tnRestore(d) {
  Object.assign(TNP, { eq: [], own: [], k: 0, mana: 100, cd: 0, castT: 0, hits: [], sh: 0, robe: 0, robes: [0], al: false, me: -1, pt: 0, n: { cast: 0, kill: 0, cap: 0, win: 0 }, bao: [], gift: false, seen: false }); TNF.L.length = 0; TNF.bolts.length = 0; TNW.on = false; TNW.V = null; TNW.t = 45; [2, 0, 2, 1].forEach((k, i) => { TNV[i].own = k; TNV[i].p = 1; }); P.ammo.phep = 0;
  if (!d || typeof d !== 'object') { if (P.weapon === 'phep') P.weapon = 'fist'; return; } const ok = k => PHEP.has(k) || Number.isInteger(k) && k > 0 && k <= 5064, A = (a, f) => Array.isArray(a) ? a.filter(f) : []; TNP.own = A(d.o, ok); TNP.eq = A(d.e, k => TNP.own.includes(k)).slice(0, 12); TNP.k = clamp(d.k | 0, 0, Math.max(0, TNP.eq.length - 1)); TNP.robes = A(d.rs, i => !!TNR[i]); if (!TNP.robes.includes(0)) TNP.robes.unshift(0); TNP.robe = TNP.robes.includes(d.r) ? d.r : 0; TNP.al = !!d.al; TNP.me = TTM[d.me] ? d.me : -1; TNP.pt = Math.max(0, d.pt | 0); for (const k in TNP.n) TNP.n[k] = Math.max(0, d.n && d.n[k] | 0 || 0); TNP.bao = A(d.b, k => TN_BAO.some(q => q[0] === k)); TNP.gift = !!d.g; A(d.v, k => !!TTM[k]).forEach((k, i) => { if (TNV[i]) TNV[i].own = k; }); if (TNP.eq.length) P.ammo.phep = Infinity;
}
/* ============ effects of the library in the city (người dùng yêu cầu: "những gì hợp với thành phố hiện tại thì cũng thêm vào") ============ */
const TNC_FX = { n: 0, cd: {} };
function phoFx(k, id, x, y, o, wait) { if (CHV.bad || G.t < (TNC_FX.cd[k] || 0) && TNC_FX.cd[k] - G.t < 60) return null; TNC_FX.cd[k] = G.t + (wait || 0.5); if (dist2(x, y, cam.x, cam.y) > 1400 * 1400) return null; TNC_FX.n++; return chvPlay(id, x, y, o); }
const phoCo = (x, y) => Math.atan2(y - cam.y, x - cam.x) + Math.PI / 2;   // the flag turns its face to whoever looks
// each step (from tnTick): get the library ready when nothing is going on, flags of fire in the sky at the parade and at Tết
function phoTick(dt) {
  if (LOWEND || !P.active || NET.room && NET.room.lite) return; const X = TNC_FX; if (!X.ask && G.t > 30 && G.state === 'play') { X.ask = true; chvWarm([402, 705, 2581]); } X.warm = CHV.ok;
  if (DBI.on) phoFx('co', 5054, DBI.at.x + rr(-120, 160), DBI.at.y + pick([-1, 1]) * rr(150, 260), { h: rr(90, 120), s: 3.2, a: phoCo(DBI.at.x, DBI.at.y), light: 1 }, 11);
  else if (TET_FW.t > 0 && TET_FW.site) phoFx('co', 5054, TET_FW.site[0] + rr(-140, 140), TET_FW.site[1] + rr(-140, 140), { h: rr(100, 130), s: 3.2, a: phoCo(...TET_FW.site), light: 1 }, 10);
}
// a bolt really strikes somewhere in sight (2-game.js, storms)
function phoBolt() { if (LOWEND || !TNC_FX.warm) return; const a = Math.atan2(CAM.tgt[2] - CAM.eye[2], CAM.tgt[0] - CAM.eye[0]) + rr(-0.7, 0.7), d = rr(450, 1000); phoFx('set', 73, cam.x + Math.cos(a) * d, cam.y + Math.sin(a) * d, { s: 9, light: 1 }, 2); }
const phoHeal = id => { if (TNC_FX.warm) phoFx('hoi', id, P.x, P.y, { s: 0.8, light: 0.4, follow: P, k: 1 }, 1.5); };
