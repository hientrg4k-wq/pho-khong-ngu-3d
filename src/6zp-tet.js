'use strict';
/* =====================================================================
   TẾT (người dùng yêu cầu): hoa đào, quất, chợ hoa, múa lân, lì xì, pháo hoa giao thừa.
   TET.pick: 'auto' (10 ngày trước tới 8 ngày sau mùng Một ngoài đời) | 'on' | 'off', lưu ở pkn-tet;
   bật/tắt trong menu tạm dừng → SỰ KIỆN. TET.on khai báo ở 1-core.js vì clOpen, vnLook dùng tới.
   Chậu đào, quất trước cửa nhà, đèn lồng trên cột điện vẽ bằng instance quanh người chơi nên tắt Tết là hết.
   ===================================================================== */
const TET_DAYS = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };   // mùng Một
const TET_FW = { t: 0, site: null, shells: [], next: 0, n: 0, prev: null };
try { const s = localStorage.getItem('pkn-tet'); if (['auto', 'on', 'off'].includes(s)) TET.pick = s; } catch (e) { /* storage unavailable */ }
function tetReal(now) { const d = TET_DAYS[now.getFullYear()]; if (!d) return false; const k = (now - new Date(now.getFullYear(), d[0] - 1, d[1])) / 864e5; return k > -10 && k < 8; }
function tetSet(p) { TET.pick = p; try { localStorage.setItem('pkn-tet', p); } catch (e) { /* storage unavailable */ } TET.on = p === 'on' || p === 'auto' && tetReal(new Date()); }
tetSet(TET.pick);
Object.assign(PSAY, {
  tetWish: ['Chúc mừng năm mới!', 'Năm mới an khang thịnh vượng nhé!', 'Chúc cháu năm mới tiền vào như nước!', 'Năm mới phát tài, phát lộc nhé!', 'Chúc sức khỏe dồi dào, vạn sự như ý!'],
  tetLixi: ['Lì xì cho cháu lấy may này!', 'Mừng tuổi cháu, hay ăn chóng lớn nhé!', 'Lấy cái phong bao đỏ cho may!'],
  tetNo: ['Năm nay làm ăn khó khăn, chúc suông thôi nhé!', 'Lớn thế này rồi còn đòi lì xì à!', 'Bao giờ lấy vợ thì bác lì xì cho!'],
  tetHoa: ['Đào Nhật Tân đẹp nhất chợ đây!', 'Quất sai quả đây, mua về chơi Tết!', 'Ba mươi rồi, bán rẻ cho về ăn Tết!', 'Mua cành đào đi em ơi!'],
  tetLan: ['Tùng tùng tùng, cắc cắc tùng!', 'Lân vào nhà, lộc vào cửa!'],
});

/* ---------- who works there ---------- */
function tetStaff(V, D, outA) {
  if (V.nv === 'hoa') { for (const u of [-32, 0, 32]) D('hoa', u, -10, outA, {}, 'baba'); for (let k = 0; k < 4; k++) if (Math.random() < 0.8) { const u = -36 + k * 22 + rr(-4, 4); D('hoakhach', u, 2, outA + Math.PI, {}, Math.random() < 0.5 ? 'aodai' : null); } }
  else { V.lan = { t: Math.random() * 9, jump: 0, beat: 0 }; D('trong', -30, -8, outA, {}, null); D('trong', -24, -9.5, outA, {}, null); for (const [u, w] of [[30, -8], [22, -10], [-12, -10.5], [6, -10.5], [35, -2]]) if (Math.random() < 0.85) D('lankhach', u, w, clFaceTo(V, u, w, 0, 4), {}, Math.random() < 0.4 ? 'aodai' : null); }
}
function tetJob(p, J, near) {
  if (J.role === 'hoa') { J.t = rr(6, 13); p.act = 'wave'; p.actT = 1.5; if (near) pedSay(p, 'tetHoa'); }
  else if (J.role === 'hoakhach') { J.t = rr(4, 9); p.act = pick(['talk', 'text', null]); p.actT = 3; p.emo = 'happy'; p.emoT = 5; }
  else if (J.role === 'trong') { J.t = rr(0.5, 0.9); p.act = 'wave'; p.actT = 0.4; if (near && Math.random() < 0.05) pedSay(p, 'tetLan'); }
  else { J.t = rr(2, 6); p.act = 'wave'; p.actT = 1.2; p.emo = 'happy'; p.emoT = 5; if (Math.random() < 0.4) J.hop = 0.35; }
}

/* ---------- key G ---------- */
function tetVHint(V) { return V.nv === 'hoa' ? clKey() + 'MUA ĐÀO, QUẤT CHƠI TẾT' : clKey() + 'LÌ XÌ CHO LÂN (20.000₫)'; }
function tetVAction(V) {
  if (V.nv === 'hoa') {
    storyChoice('CHỢ HOA TẾT', 'Mua về chở sau xe máy chạy khắp phố · cây to thì may to', ['Cành đào (80.000₫)', 'Cây quất sai quả (120.000₫)', 'Mặc cả', 'Đi xem thôi'], i => {
      const buy = (k, n) => { if (!clPay(n)) return; TET.tree = k; TET.luck = 3; clHeal(0.2); toast('Mua ' + (k === 'dao' ? 'cành đào' : 'cây quất') + ' rồi! Lên xe máy là chở theo, đi chúc Tết dễ được lì xì hơn', 6); };
      if (i === 0) buy('dao', 80000); else if (i === 1) buy('quat', 120000);
      else if (i === 2) { if (Math.random() < 0.5) storyChoice('CHỢ HOA TẾT', '"Thôi bán rẻ cho em, lấy lộc đầu ngày!"', ['Lấy cành đào (45.000₫)', 'Thôi'], j => { if (j === 0) buy('dao', 45000); }); else toast('Người bán: "Trả thế thì chị để ở nhà cắm còn hơn!"', 4); }
    });
  } else if (clPay(20000)) { TET.luck = Math.max(TET.luck, 2); if (V.lan) V.lan.jump = 1.6; TET.lan++; clHeal(0.1); for (let k = 0; k < 26; k++) addPart('spark', P.x + rr(-10, 10), P.y + rr(-10, 10), rr(-60, 60), rr(-60, 60), rr(0.6, 1.4), 1, { h: rr(8, 20), vh: rr(30, 90) }); bigMsg('LÂN MÚA MỪNG!', 'Năm mới lộc đầy nhà', 'good', 2.4); }
}
function tetNear() {
  if (!TET.on || !P.active || P.car || P.downT > 0 || G.over || ZG.on || HORDE.on || G.stars > 0 || CLP.sit || mates.length) return null;
  let b = null, bd = 14 * 14; for (const p of peds) { if (p.lx || p.role !== 'ped' || p.state !== 'walk' && p.state !== 'cross') continue; const d = dist2(p.x, p.y, P.x, P.y); if (d < bd) { bd = d; b = p; } } return b;
}
function tetHint() { return tetNear() ? clKey() + 'CHÚC TẾT' : null; }
function tetAction() {
  const p = tetNear(); if (!p) return false;
  p.lx = true; p.holdT = 2.5; p.a = Math.atan2(P.y - p.y, P.x - p.x); p.emo = 'happy'; p.emoT = 5; p.act = 'wave'; p.actT = 1.5; CLP.act = 'wave'; CLP.actT = 1.2; TET.wish++;
  const luck = TET.luck > 0, r = Math.random(); if (luck) TET.luck--;
  if (r < (luck ? 0.75 : 0.42)) { const n = pick([10000, 20000, 20000, 50000]) * (luck && Math.random() < 0.3 ? 2 : 1); G.money += n; sfxCash(); floatText(P.x, P.y - 20, '🧧 +' + fmtMoney(n), '#ff5a3c'); pedSay(p, 'tetLixi', true); TET.got += n; }
  else pedSay(p, r < 0.85 ? 'tetWish' : 'tetNo', true);
  return true;
}

/* ---------- fireworks ---------- */
const FW_COL = [[1, 0.35, 0.3], [1, 0.82, 0.3], [0.4, 0.85, 1], [0.55, 1, 0.5], [1, 0.5, 0.9], [0.8, 0.6, 1], [1, 1, 0.9]];
function tetFireworks(sec) { const a = CAM.yaw !== undefined ? CAM.yaw : P.a, d = Math.hypot(CAM.tgt[0] - CAM.eye[0], CAM.tgt[2] - CAM.eye[2]) || 1; TET_FW.t = sec; TET_FW.next = 0; TET_FW.site = [cam.x + (CAM.tgt[0] - CAM.eye[0]) / d * 520, cam.y + (CAM.tgt[2] - CAM.eye[2]) / d * 520]; bigMsg('CHÚC MỪNG NĂM MỚI!', 'Pháo hoa giao thừa', 'good', 4); }
function tetBoom(x, y, big) { const c = AU.ctx; if (!c || !AU.on) return; const d = dist(x, y, cam.x, cam.y), v = 0.5 * Math.max(0.15, 1 - d / 1500), t = now0() + d / 3400; nz(big ? 1.1 : 0.7, 420, v, 'lowpass', 0, spat(x, y, true), t); tone(70, 0.5, v * 0.5, 'sine', t, 34); nz(0.9, 5200, v * 0.14, 'highpass', 0, spat(x, y, true), t + 0.35); }
function tetFwTick(dt) {
  const F = TET_FW, h = G.clock / 60;
  if (F.prev !== null && F.prev > 23 && h < 1 && TET.on && !ZG.on && !HORDE.on && G.state === 'play' && F.t <= 0) tetFireworks(60);
  F.prev = h;
  if (F.t > 0) {
    F.t -= dt;
    if ((F.next -= dt) <= 0) {
      F.next = F.t < 9 ? rr(0.12, 0.3) : rr(0.35, 0.95);
      const T = rr(1.2, 1.7), H = rr(230, 380); F.shells.push({ x: F.site[0] + rr(-230, 230), y: F.site[1] + rr(-230, 230), h: 0, H, T, t: 0, c: pick(FW_COL), c2: pick(FW_COL), k: Math.floor(Math.random() * 4), R: rr(95, 165), s: Math.floor(Math.random() * 1e6), on: false });
    }
  }
  for (let k = F.shells.length - 1; k >= 0; k--) { const s = F.shells[k]; s.t += dt; if (!s.on && s.t >= s.T) { s.on = true; s.t = 0; F.n++; tetBoom(s.x, s.y, s.R > 135); G.flash = Math.max(G.flash || 0, 0.05); } if (s.on && s.t > 2.6) F.shells.splice(k, 1); }
}
function tetFwDraw() {
  const ba = QB.billA, n = LOWEND ? 34 : 62;
  for (const s of TET_FW.shells) {
    if (!s.on) { const q = s.t / s.T, h = s.H * (1 - (1 - q) * (1 - q)); for (let k = 0; k < 4; k++) qPush(ba, s.x, Math.max(2, h - k * 7), s.y, 14 - k * 2.5, ...atCell(AT.spark), 0, 1, 1.8, 1.4, 0.9, 0.9 - k * 0.2); continue; }
    if (ba.count > ba.max - n * 2) break;
    const t = s.t, r = s.R * (1 - Math.exp(-2.6 * t)), fall = 16 * t * t, a = clamp((2.6 - t) / 1.6, 0, 1);
    if (t < 0.14) qPush(ba, s.x, s.H, s.y, 200, ...atCell(AT.soft), 0, 1, s.c[0], s.c[1], s.c[2], 0.8 * (1 - t / 0.14));
    for (let k = 0; k < n; k++) {   // evenly spread over a ball; kind 1: a ring, 2: two colours, 3: a drooping willow
      const z = s.k === 1 ? 0.12 * Math.sin(k * 7) : 1 - 2 * (k + 0.5) / n, w = Math.sqrt(1 - z * z), p = k * 2.39996 + s.s, rr_ = r * (0.9 + 0.1 * Math.sin(k * 5.3)) * (s.k === 3 ? 0.8 : 1), c = s.k === 2 && k % 2 ? s.c2 : s.k === 3 ? FW_COL[1] : s.c, tw = t > 1.3 ? 0.55 + 0.45 * Math.sin(G.t * 30 + k * 3) : 1;
      qPush(ba, s.x + Math.cos(p) * w * rr_, s.H + z * rr_ - fall * (s.k === 3 ? 2 : 1), s.y + Math.sin(p) * w * rr_, 19 - t * 3.6, ...atCell(AT.spark), 0, 1, c[0] * 2.2, c[1] * 2.2, c[2] * 2.2, a * tw);
      if (s.k === 3 && ba.count < ba.max - 200) qPush(ba, s.x + Math.cos(p) * w * rr_ * 0.92, s.H + z * rr_ * 0.92 - fall * 1.6, s.y + Math.sin(p) * w * rr_ * 0.92, 11, ...atCell(AT.spark), 0, 1, c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, a * 0.6);
    }
  }
}

/* ---------- meshes ---------- */
function tetModels(add) {
  const r = rgb01, bark = r('#5b4030'), pot = r('#a5432d'), blue = r('#e9eef2'), pinks = ['#ff7fae', '#ffa3c4', '#f45a92'].map(r), leaf = r('#2f7a34'), orange = r('#ff9d1e'), red = r('#d62221'), gold = r('#ffcf3a'), white = r('#fbf6ea');
  const dao = (g, y0, s, cx) => { let q = 7; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647; sBeam(g, [cx, y0, 0], [cx + 0.8 * s, y0 + 7 * s, 0.4 * s], 1 * s, bark); for (let k = 0; k < 9; k++) { const t = k * 2.4, b = [cx + 0.6 * s, y0 + (3.5 + k * 0.45) * s, 0.2 * s], e = [cx + Math.cos(t) * (3 + rn() * 2.4) * s, y0 + (8 + rn() * 6) * s, Math.sin(t) * (3 + rn() * 2.4) * s]; sBeam(g, b, e, 0.4 * s, bark); for (let i = 0; i < 5; i++) { const f = 0.45 + i * 0.14; g.ico(lerp(b[0], e[0], f) + (rn() - 0.5) * s, lerp(b[1], e[1], f) + (rn() - 0.5) * s, lerp(b[2], e[2], f) + (rn() - 0.5) * s, (0.6 + rn() * 0.5) * s, pinks[(k + i) % 3], 0.9); } } };
  const quat = (g, y0, s, cx) => { for (let k = 0; k < 4; k++) g.ico(cx, y0 + (2.6 + k * 2.4) * s, 0, (3.9 - k * 0.8) * s, leaf, 0.85); for (let k = 0; k < 34; k++) { const y = (1 + k * 0.29) * s, w = (3.9 - k * 0.075) * s, t = k * 2.4; g.ico(cx + Math.cos(t) * w, y0 + y, Math.sin(t) * w, 0.5 * s, orange, 1); } };
  const Pot = (g, c) => { g.cyl(0, 0, 0, 3.4, 2.5, 10, c, bark); g.cyl(0, 0, 3, 3.6, 2.8, 10, c, bark); };
  add('pdao', g => { Pot(g, blue); dao(g, 3.4, 1, 0); g.box(-1.2, 6, -1.6, 1.2, 8, -1.4, red, undefined, true); }, 200); add('pquat', g => { Pot(g, pot); quat(g, 3.4, 1, 0); }, 200);
  add('dao', g => dao(g, 8.6, 1.35, -8), 40); add('quat', g => { g.cyl(-8, 0, 8.4, 11, 2.6, 9, pot); quat(g, 11, 1.05, -8); }, 40);
  add('den', g => { g.ico(0, 0, 0, 2.3, red, 0.85); g.cyl(0, 0, 1.7, 2.3, 1, 8, gold); g.cyl(0, 0, -2.3, -1.7, 1, 8, gold); g.cyl(0, 0, -5, -2.3, 0.25, 5, gold); g.cyl(0, 0, 2.3, 4, 0.1, 4, gold); }, 260);
  add('cong', g => { for (const z of [-30, 30]) { g.box(-0.8, 0, z - 0.8, 0.8, 25, z + 0.8, red); g.ico(0, 26, z, 1.6, gold, 1); } g.box(-0.6, 21, -30, 0.6, 25, 30, red); for (let k = 0; k < 9; k++) g.ico(0, 20, -24 + k * 6, 1.3, k % 2 ? gold : red, 0.9); }, 8);
  add('hoaluong', g => { for (let k = 0; k < 7; k++) { const x = -9 + k * 3; g.cyl(x, 0, 0, 1.6, 1.1, 7, pot); g.ico(x, 2.8, 0, 1.6, [gold, r('#e23b3b'), r('#f7f2e4'), r('#c44fd0')][k % 4], 0.75); } }, 60);
  add('landau', g => {   // the lion's head: big eyes, a horn, a jaw, a beard and tassels
    g.box(-3, -2.6, -3.6, 3.4, 3, 3.6, red, gold, true); g.box(3.4, -0.6, -3, 5.4, 1.6, 3, gold, undefined, true); g.box(2.8, -3.6, -2.8, 5.2, -2.4, 2.8, red, undefined, true); g.box(3.2, -2.4, -2.6, 5, -1.9, 2.6, white, undefined, true);
    for (const z of [-1.9, 1.9]) { g.ico(3.3, 2.7, z, 1.5, white, 1); g.ico(4.5, 2.8, z, 0.75, r('#101014'), 1); g.box(-1.5, 3, z * 1.9 - 0.4, 0.8, 5.2, z * 1.9 + 0.4, gold); } g.cone(0.6, 0, 3, 7, 1, 7, gold);
    for (let k = 0; k < 9; k++) g.ico(-1.5 + (k % 3) * 1.6, -3.4, -3 + (k % 5) * 1.5, 0.8, white, 1); for (const z of [-3.8, 3.8]) for (let k = 0; k < 4; k++) g.ico(-2.4 + k * 1.7, 0.6, z, 0.75, k % 2 ? white : gold, 1);
  }, 8);
  add('lanminh', g => { const N = 9; for (let k = 0; k < N; k++) { const x0 = -13 + k * 1.5, y = 13.4 + Math.sin(k / N * Math.PI) * 1.8, c = k % 2 ? red : gold; g.box(x0, y - 5.2, -3.1, x0 + 1.5, y - 4.6, -2.7, white, undefined, true); g.box(x0, y - 4.8, -3.2, x0 + 1.5, y, 3.2, c, undefined, true); g.box(x0, y, -0.4, x0 + 1.5, y + 0.8, 0.4, white, undefined, true); } sBeam(g, [-13, 13, 0], [-16, 17, 0], 0.9, gold); g.ico(-16.4, 17.6, 0, 1.3, white, 1); }, 8);
  add('trong', g => { g.cyl(0, 0, 2.4, 8, 3.6, 12, red, r('#f1e3c0')); g.cyl(0, 0, 7.6, 8.05, 3.75, 12, gold, r('#f1e3c0')); for (const t of [0, 2.1, 4.2]) sBeam(g, [Math.cos(t) * 3, 0, Math.sin(t) * 3], [Math.cos(t) * 2.4, 3, Math.sin(t) * 2.4], 0.4, bark); }, 8);
}
let TET_POTS = null;
function tetPots() {
  if (TET_POTS) return TET_POTS; TET_POTS = { p: [], d: [] };
  PV.flags.forEach((f, i) => { const r = hash3(i, 17, 3) % 100; if (r > 62) return; const s = r % 2 ? 5.5 : -5.5, x = f.x + f.nx * 3.4 - f.ny * s, y = f.y + f.ny * 3.4 + f.nx * s; if (!solidAt(x, y) && Math.abs(landHeight(x, y)) < 1.5) TET_POTS.p.push([x, y, r < 34 ? 'pdao' : 'pquat', r]); });
  for (const p of PV.poles) if (p.k < 2 || p.i % 2) TET_POTS.d.push([p.x - Math.sin(p.a) * 3 * p.sd, p.y + Math.cos(p.a) * 3 * p.sd, 21]);
  return TET_POTS;
}
function tetDraw(push) {
  tetFwDraw(); if (!TET.on) return;
  const T = tetPots(), far = LOWEND ? 330 : 560, near = (x, y, r) => dist2(x, y, cam.x, cam.y) < r * r && inView(x, y, 30);
  for (const q of T.p) if (near(q[0], q[1], far)) push(q[2], q[0], 0, q[1], q[3], 0, 0, 0.9 + (q[3] % 5) * 0.08);
  for (const q of T.d) if (near(q[0], q[1], far)) instPush(NVM.den, q[0], q[2], q[1], 0, 0, Math.sin(G.t * 1.3 + q[0]) * 0.08, 1, 1, 1, 1, R3.night > 0.3 ? 0.7 : 0.12);
  for (const V of NV.stands) {
    if (!V.K.tet || !near(V.x, V.y, 750)) continue; const a = Math.atan2(V.dy, V.dx);
    if (V.nv === 'hoa') {
      if (!clOpen(V)) continue;
      { const [x, y] = clPt(V, 0, -11.6); push('cong', x, 0, y, a + Math.PI / 2, 0, 0, 1.2); }
      for (let k = 0; k < 12; k++) { const [x, y] = clPt(V, -42 + k * 7.6, k % 3 === 1 ? -7.5 : -5); push(k % 2 ? 'pquat' : 'pdao', x, 0, y, k * 1.7, 0, 0, 1 + (k * 7 % 4) * 0.12); }
      for (const u of [-30, 0, 30]) { const [x, y] = clPt(V, u, 8.4); push('hoaluong', x, 0, y, a); }
    } else if (V.live && V.lan) {
      const L = V.lan, t = L.t, hop = L.jump > 0 ? Math.abs(Math.sin(L.jump * 6)) * 5 : 0, at = q => clPt(V, Math.sin(q * 0.55) * 16, 1.5 + Math.sin(q * 1.1) * 4.5), A = at(t), B = at(t - 0.09), dir = Math.atan2(A[1] - B[1], A[0] - B[0]) + Math.sin(t * 2.3) * 0.25, back = [A[0] - Math.cos(dir) * 10, A[1] - Math.sin(dir) * 10], red = { shirt: '#d62221', pants: '#f4c542', skin: '#d9a77f', hair: '#141110', hat: false };
      person(red, A[0], A[1], dir, 'walk', t * 7, true, { y: hop }); person(red, back[0], back[1], dir, 'walk', t * 7 + 1.5, true, { y: hop * 0.5, fp: true });
      push('lanminh', A[0], hop * 0.7, A[1], dir, hop * 0.02); push('landau', A[0] + Math.cos(dir) * 3.4, 16 + hop + Math.sin(t * 5) * 1.3, A[1] + Math.sin(dir) * 3.4, dir + Math.sin(t * 3.1) * 0.3, Math.sin(t * 5) * 0.25, Math.sin(t * 2.7) * 0.2, 1.25);
      { const [x, y] = clPt(V, -27, -4.5); push('trong', x, 0, y, a); }
    }
  }
}
function tetUpdate(dt) {
  if ((TET.chk = (TET.chk || 0) - dt) <= 0) { TET.chk = 20; if (TET.pick === 'auto') TET.on = tetReal(new Date()); }
  tetFwTick(dt); if (!TET.on) return;
  if (TET.tree && P.car && P.car.type === 'moto' && !P.car.cargo && MODEL_DEF[P.car.model] === undefined && !P.car.passenger) { P.car.cargo = TET.tree; TET.tree = null; toast('Cây chơi Tết đã buộc sau xe'); }
  for (const V of NV.stands) if (V.nv === 'lan' && V.live && V.lan) {
    const L = V.lan; L.t += dt * (L.jump > 0 ? 1.6 : 1); if (L.jump > 0) L.jump -= dt;
    // tùng tùng tùng cắc: the drum heard from the pavement
    if ((L.beat -= dt) <= 0) { L.k = ((L.k || 0) + 1) % 8; L.beat = [0.34, 0.34, 0.34, 0.17, 0.17, 0.34, 0.17, 0.51][L.k]; const v = vol(V.x, V.y); if (v > 0.03 && AU.ctx) { const o = spat(V.x, V.y); if (L.k === 3 || L.k === 6) nz(0.05, 2600, 0.12 * v, 'bandpass', 2, o); else { tone(118, 0.22, 0.32 * v, 'sine', 0, 62, o); nz(0.05, 500, 0.12 * v, 0, 0, o); } if (L.k % 4 === 0) nz(0.35, 6400, 0.05 * v, 'bandpass', 3, o); } }
  }
}
// menu SỰ KIỆN
function tetRefresh() {
  document.getElementById('evTetSt').textContent = TET.on ? 'ĐANG LÀ TẾT' + (TET.pick === 'auto' ? ' (THEO LỊCH THẬT)' : '') : ''; document.getElementById('evTet').classList.toggle('on', TET.on);
  document.getElementById('pTet').textContent = TET.on ? 'HẾT TẾT, ĐI LÀM LẠI' : 'ĂN TẾT NGAY';
}
document.getElementById('pTet').addEventListener('click', () => { sfxClick(); tetSet(TET.on ? 'off' : 'on'); for (const V of NV.stands) if (V.K.tet && V.live && !TET.on) clDismiss(V); tetRefresh(); toast(TET.on ? 'Tết đến rồi! Hoa đào, chợ hoa, múa lân khắp phố' : 'Đã cất Tết đi'); });
document.getElementById('pTetFw').addEventListener('click', () => { sfxClick(); closePause(); tetFireworks(60); });
