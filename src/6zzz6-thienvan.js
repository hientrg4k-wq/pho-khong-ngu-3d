'use strict';
/* =====================================================================
   THIÊN VĂN (người dùng yêu cầu: "sao chổi sáng & mưa sao băng lớn, nhật thực / nguyệt thực & siêu trăng đặc biệt, cực quang,
   các hiện tượng hiếm trên bầu trời"): lịch và diễn biến. Phần vẽ ở 3a3-troi.js, sinh vật đêm giông ở 6zzz7-thanthu.js.

   tvnPlan(n) = what evening, night and morning number n bring: the same for everyone online (hash3 of the day). A lunar
   month is 8 game days (TV_MONTH), so a super moon or an eclipse falls on the right moon. TVN.live = what is going on now:
   each runs T seconds of play; if its hours would be over sooner the clock is slowed (HOMES.skip) meanwhile.
   tvnOpen(k) opens one now (menu SỰ KIỆN → BẦU TRỜI). TVN.wx = the weather it needs (asked by weatherKind).
   Whoever really looks at it gets it into the notebook (TVN.seen, phone → SỔ TAY); G turns the eyes to it (tvnGaze).
   ===================================================================== */
const TVN = { on: true, live: [], seen: {}, all: 0, gz: null, gzN: 0, lone: 5, sayT: 0, seeT: {}, hits: 0, past: {}, rad: null, bT: 5, bN: 0, wx: null, hard: false, book: 0, n: 0 };
const tvnStar = v => { const M = TV.rot; return [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]]; };   // star frame → sky
const tvnFix = w => { const M = TV.rot; return [M[0] * w[0] + M[1] * w[1] + M[2] * w[2], M[3] * w[0] + M[4] * w[1] + M[5] * w[2], M[6] * w[0] + M[7] * w[1] + M[8] * w[2]]; };   // sky → star frame
const tvnAE = (az, el) => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
const tvnHour = () => ((G.clock / 60) % 24 + 24) % 24;
// the hours w run on after midnight (25 = 1 at night)
const tvnIn = (w, h = tvnHour(), lead = 0) => { const q = w[1] > 24 && h < 12 ? h + 24 : h; return q >= w[0] - lead && q <= w[1]; };
/* ic, n: icon and name; w: its hours; at: where the clock goes when it is opened by hand; T: seconds it lasts;
   dir(): where to look; run(L, u, e): u 0..1 how far it is, e fades it in and out; off(): puts the sky back */
const TVN_K = {
  saobang: {
    ic: '🌠', n: 'Mưa sao băng', w: [21, 28.4], at: 21.4, T: 165, xp: 40, tip: 'Sao băng rơi dày khắp trời, ngẩng lên mà ước', dir: () => TVN.rad ? tvnStar(TVN.rad) : null, many: 5,
    run(L, u, e, dt) {
      if (!TVN.rad) TVN.rad = tvnFix(tvnAE(-0.95, 0.8)); const pk = 1.8 + 3.4 * Math.sin(Math.PI * u) ** 2; L.a = (L.a || 0) + dt * e * pk * (LOWEND ? 0.6 : 1);
      TVN.bT -= dt; if (TVN.bT <= 0) { TVN.bT = rr(7, 13); TVN.bN = 6 + (Math.random() * 8 | 0); } if (TVN.bN > 0) { L.a += dt * 7; if (L.a >= 1) TVN.bN--; }   // now and then a whole burst
      while (L.a >= 1) { L.a--; tvnMeteor(tvnStar(TVN.rad)); }
    }, off() { TVN.rad = null; }
  },
  saochoi: {
    ic: '☄️', n: 'Sao chổi', w: [19.3, 28.6], at: 19.8, T: 175, xp: 40, tip: 'Nhìn về hướng bắc: cái đuôi dài vắt ngang trời', dir: () => TV.comD,
    run(L, u, e) { if (!L.v) { const h = 19.6, a = Math.atan2(TV.rot[3], -TV.rot[0]) + (h - tvnHour()) / 24 * TAU, d = 1.24 + (L.p || 0) * 0.05; L.v = [Math.cos(d) * Math.sin(a), Math.cos(d) * Math.cos(a), Math.sin(d)]; } TV.comD = tvnStar(L.v); TV.com = e * smoothstep(0.02, 0.12, TV.comD[1]); }, off() { TV.com = 0; }
  },
  nguyetthuc: {
    ic: '🌑', n: 'Nguyệt thực toàn phần', w: [19.7, 22.4], at: 19.75, T: 108, xp: 50, tip: 'Bóng trái đất nuốt dần mặt trăng rồi trăng đỏ như máu', dir: () => TV.moon, full: 1,
    run(L, u) { const x = lerp(-6.2, 6.2, u < 0.36 ? u / 0.36 * 0.38 : u < 0.68 ? 0.38 + (u - 0.36) / 0.32 * 0.24 : 0.62 + (u - 0.68) / 0.32 * 0.38), y = 0.75 - x * 0.1; TV.lunO = [x, y]; TV.lunOn = 1; TV.near = 1 + 1.25 * smoothstep(0, 0.14, u) * smoothstep(1, 0.88, u); TV.lun = clamp((3.65 - Math.hypot(x, y)) / 2, 0, 1); }, off() { TV.lun = TV.lunOn = 0; TV.lunO = [9, 9]; TV.near = 1; }
  },
  sieutrang: { ic: '🌕', n: 'Siêu trăng', w: [18.9, 23], at: 19.35, T: 112, xp: 40, tip: 'Trăng rằm to gấp đôi, treo ngay trên mái nhà phía đông', dir: () => TV.moon, full: 1, run(L, u, e) { TV.sup = Math.max(0.001, e); }, off() { TV.sup = 0; } },
  nhatthuc: {
    ic: '🌘', n: 'Nhật thực toàn phần', w: [8, 9.7], at: 8.05, T: 86, xp: 70, tip: 'Mặt trăng che dần mặt trời, giữa ban ngày sẽ tối sầm', dir: () => TV.sun, big: 1,
    run(L, u) {   // 36% in, 28% total, 36% out
      TV.near = 1 + 1.1 * smoothstep(0, 0.2, u) * smoothstep(1, 0.8, u); const SR = TV.sunR * TV.near;
      const x = u < 0.36 ? lerp(-2.06, -0.03, u / 0.36) : u < 0.64 ? lerp(-0.03, 0.03, (u - 0.36) / 0.28) : lerp(0.03, 2.06, (u - 0.64) / 0.36), s = TV.sun, X = v3n(v3c([0, 1, 0], s)), Y = v3c(s, X), q = Math.abs(x), at = k => v3n([s[0] + (X[0] * 0.87 + Y[0] * 0.5) * k, s[1] + (X[1] * 0.87 + Y[1] * 0.5) * k, s[2] + (X[2] * 0.87 + Y[2] * 0.5) * k]);
      TV.ecOn = 1; TV.ecM = at(SR * x); TV.ec = q < 0.036 ? 1 : Math.max(1e-4, (2 * Math.acos(Math.min(1, q / 2)) - q / 2 * Math.sqrt(Math.max(0, 4 - q * q))) / Math.PI);
      const b = smoothstep(0.03, 0.04, q) * smoothstep(0.16, 0.05, q); if (b > 0) TV.dots.push({ d: at(-SR * Math.sign(x)), r: 0.13, c: [1, 0.98, 0.92], k: 2.6 * b, now: 1, tmp: 1 });   // the diamond ring: the last spot of the sun
      if (TV.ec === 1 && !L.dark) { L.dark = 1; bigMsg('TRỜI TỐI SẦM', 'Vành nhật hoa trắng bạc quanh mặt trời đen', '', 3.4); if (typeof pedSay === 'function') TVN.sayT = 0; }
    }, off() { TV.ec = TV.ecOn = 0; TV.near = 1; }
  },
  cucquang: { ic: '🌌', n: 'Cực quang', w: [21.8, 27.5], at: 22, T: 140, xp: 50, tip: 'Dải lụa xanh tím bay trên trời phía bắc', dir: () => tvnAE(-Math.PI / 2, 0.62), run(L, u, e) { TV.aur = e * (0.5 + 0.5 * Math.max(0, Math.sin(L.t * 0.13 - 0.4)) + 0.15 * Math.sin(L.t * 0.7)); }, off() { TV.aur = 0; } },
  hanhtinh: {
    ic: '🪐', n: 'Năm hành tinh thẳng hàng', w: [19.3, 20.5], at: 19.35, T: 84, xp: 40, tip: 'Hướng tây, từ thấp lên cao: Thủy, Kim, Hỏa, Mộc, Thổ', dir: () => tvArc(tvnHour() - 3.1, 0.42),
    run(L, u, e) { const h = tvnHour(); for (const [d, r, c, k] of [[1.3, 0.011, [1, 0.86, 0.66], 0.9], [2.2, 0.021, [1, 1, 0.94], 1.7], [3.15, 0.013, [1, 0.45, 0.25], 1.1], [4.2, 0.018, [1, 0.92, 0.78], 1.4], [5.2, 0.013, [1, 0.84, 0.56], 1]]) TV.dots.push({ d: tvArc(h - d, 0.42), r, c, k: k * e, now: 1, tmp: 1 }); }, off() { }
  },
  haoquang: { ic: '🌞', n: 'Hào quang và mặt trời giả', w: [7.2, 9.2], at: 7.35, T: 80, xp: 35, tip: 'Một vòng sáng quanh mặt trời, hai bên có hai mặt trời giả', dir: () => TV.sun, run(L, u, e) { TV.halo = e; }, off() { TV.halo = 0; } },
  ngusac: { ic: '🌈', n: 'Mây ngũ sắc', w: [7.9, 9.9], at: 8.05, T: 80, xp: 35, tip: 'Mây quanh mặt trời óng ánh như xà cừ', dir: () => TV.sun, cov: 0.52, run(L, u, e) { TV.iri = e; }, off() { TV.iri = 0; } },
  caulua: {
    ic: '💥', n: 'Cầu lửa', w: [21, 28.4], at: 22.5, T: 13, xp: 45, tip: 'Một quả cầu lửa xanh lao qua, sáng rực cả thành phố', dir: () => TVN.ball, now: 1,
    run(L) {
      if (!L.st) { L.st = 1; const w = R3.fwd || [1, 0, 0], a = Math.atan2(w[2], w[0]) + rr(-0.25, 0.25), s = Math.random() < 0.5 ? -1 : 1, A = tvnAE(a - s * 0.55, 0.86), B = tvnAE(a + s * 0.4, 0.3); L.m = { a: A, b: B, t: 0, T: 2.5, l: 0.3, w: 0.007, c: [0.7, 1, 0.82], k: 1.9, big: true, tr: 9 }; TV.met.push(L.m); TVN.ball = slerpD(A, B, 0.6); nz(2.6, 900, 0.05, 'bandpass', 0.6); }
      const u = L.m.t / 2.5; if (u < 1) { TVN.ball = slerpD(L.m.a, L.m.b, u); G.flash = Math.max(G.flash, 0.34 * smoothstep(0.1, 0.8, u)); } else if (!L.fl) { L.fl = 1; G.flash = 0.75; TVN.hits += 9; }
      if (L.t > 5.4 && !L.bm) { L.bm = 1; const t = now0(); nz(3.2, 130, 0.5, 'lowpass', 0, null, t); tone(42, 2.6, 0.34, 'sine', t, 28); cam.shake = Math.max(cam.shake || 0, 3); }
    }, off() { TVN.ball = null; }
  },
};
const TVN_O = Object.keys(TVN_K);

/* ---------- the calendar ---------- */
function tvnPlan(n) {
  const c = Math.floor(n / TV_MONTH), p = n - c * TV_MONTH, R = (a, m) => hash3(c, a, 9) % m, L = [], full = R(71, 3), com = p < 3 && R(72, 3) === 0;
  if (p === 4 && full < 2) L.push(full ? 'sieutrang' : 'nguyetthuc');
  if (com) L.push('saochoi'); if (p === 7 || p === 1 && R(73, 2)) L.push('saobang');
  if (p === (R(74, 2) ? 6 : 2)) L.push('cucquang'); if (p === (R(76, 2) ? 3 : 6)) L.push('hanhtinh');
  if (p === 5 || p === 0 && !com || !L.length && hash3(n, 77, 9) % 3 === 0) L.push('giong');   // a night of thunder: the creatures come (6zzz7-thanthu.js); some more of them by chance
  if (p === 7 && R(78, 2)) L.push('nhatthuc'); if (p === 1) L.push('haoquang'); if (p === 3) L.push('ngusac');
  if (p !== 5 && hash3(n, 79, 7) % 3 === 0) L.push('caulua'); return L;
}
const tvnBall = n => { const h = 21.2 + hash3(n, 81, 7) % 60 / 10; return [h, h + 0.8]; };
const TVN_STORM = [20.6, 26];
// the number of this evening (17:00 already belongs to the night that comes)
const tvnN = () => { const h = tvnHour(); return Math.floor(tvNow()) + (h >= 17 && h < 20 ? 1 : 0); };
// is the player free to look up? (no story mission, no zombie night, not the opening)
const tvnCalm = () => TVN.on && G.state === 'play' && P.active && !G.over && !ZG.on && !HORDE.on && !CUT.on && !MGM.on && !AO.open && !(typeof HT !== 'undefined' && HT.md === 1) && G.clockLock == null && !(G.mission && G.mission.id === 'story');
const tvnOut = () => !CV.in && !(typeof HOMES !== 'undefined' && HOMES.inside) && !TR.dark;

/* ---------- running ---------- */
function tvnStart(k, hard) {
  const K = TVN_K[k]; if (!K || TVN.live.some(L => L.k === k)) return null; const n = tvnN(), L = { k, t: 0, T: K.T, hard: !!hard, n, p: n % 3 }; TVN.live.push(L); TVN.past[k] = n; TVN.hits = 0; TVN.seeT[k] = 0; TVN.gzN = 0; TVN.n++;
  if (hard || K.big) bigMsg(K.n.toUpperCase(), K.tip, '', 4); else if (!K.now) toast(K.ic + ' ' + K.n + ' · ' + K.tip, 6); if (!K.now) tvnChime(); return L;
}
function tvnStop(L) { TVN.live = TVN.live.filter(q => q !== L); TVN_K[L.k].off(); if (TVN.gz && TVN.gz.k === L.k) TVN.gz = null; }
function tvnStopAll() { G.skyWx = null; G.skyHard = false; for (const L of TVN.live.slice()) tvnStop(L); TV.met.length = 0; TV.dots = TV.dots.filter(d => !d.tmp); TVN.tick0 = 0; tvnFlags(0); }
function tvnFlags(dt) {   // what several of them share: a full moon, a clear sky, enough clouds
  TV.full = TVN.live.some(L => TVN_K[L.k].full) ? 1 : 0; const c = TVN.live.length && !TVN.live.every(L => TVN_K[L.k].cov) ? 1 : 0; TV.clr = dt > 0 ? TV.clr + clamp(c - TV.clr, -dt / 5, dt / 5) : c; TV.covL = 0; for (const L of TVN.live) TV.covL = Math.max(TV.covL, TVN_K[L.k].cov || 0);
}
// by day the clock runs 7 minutes a second, by night 2.4
function tvnSlow(dt) {
  if (G.clockLock != null) return; let k = 1; const h = tvnHour(), rate = h >= 7 && h < 17 ? 7 : 2.4;
  for (const L of TVN.live) { const w = TVN_K[L.k].w, q = w[1] > 24 && h < 12 ? h + 24 : h; k = Math.min(k, clamp((w[1] - q) * 60 / Math.max(1, L.T - L.t) / rate, 0.04, 1)); } if (k < 0.99) HOMES.skip -= dt * 1000 * (1 - k);
}
function tvnTick(dt) {
  if (TV.dots.length) TV.dots = TV.dots.filter(d => !d.tmp); if (G.state !== 'play') { if (G.state === 'title') G.skyWx = null; return; } const calm = tvnCalm(), h = tvnHour(), n = tvnN(), plan = TVN.pn === n && TVN.pl ? TVN.pl : (TVN.pn = n, TVN.pl = tvnPlan(n)), auto = WEATHER.pick === 'auto' && !WEATHER.lock;
  TVN.wx = null; TVN.hard = false;
  if (calm && auto && !THU.on && !TVN.live.some(L => L.hard)) for (const k of plan) { if (k === 'giong') { if (tvnIn(TVN_STORM, h)) TVN.wx = 'storm'; continue; } const w = k === 'caulua' ? tvnBall(n) : TVN_K[k].w; if (TVN.past[k] === n) continue; if (tvnIn(w, h, 1.2)) TVN.wx = 'clear'; if (tvnIn(w, h) && (G.cloud || 0) < 0.25 && (G.fog || 0) < 0.4) tvnStart(k); }
  for (const L of TVN.live.slice()) {
    const K = TVN_K[L.k]; L.t += dt; const u = L.t / L.T, e = Math.min(1, L.t / (L.hard ? 2 : 6)) * smoothstep(1, 0.92, u); if (!L.hard) { if (!calm || !auto) { tvnStop(L); continue; } } else TVN.hard = true; TVN.wx = 'clear';
    if (u >= 1 || !L.hard && !K.now && !tvnIn([K.w[0] - 0.5, K.w[1] + 0.3], h)) { tvnStop(L); continue; } K.run(L, u, e, dt); tvnLook(L, K, dt);
  }
  if (TVN.live.length) { tvnSlow(dt); tvnPeds(dt, TVN.live[TVN.live.length - 1].k); } tvnFlags(dt); thuTick(dt, calm, plan, n, h);
  // a single one now and then, on any starry night
  if (R3.stars > 0.35 && (G.cloud || 0) < 0.4 && !TVN.live.length) { TVN.lone -= dt; if (TVN.lone <= 0) { TVN.lone = rr(12, 34); tvnMeteor(null, 0.8); } }
  tvnGazing(dt); G.skyWx = TVN.wx; G.skyHard = TVN.hard;
}
// one meteor, mostly somewhere in view, flying away from the radiant r
function tvnMeteor(r, dim = 1) {
  const w = R3.fwd || [1, 0, 0], R = Math.random, near = R() < 0.72, a = near ? tvnAE(Math.atan2(w[2], w[0]) + (R() - 0.5) * 1.7, clamp(Math.asin(clamp(w[1], -1, 1)) + (R() - 0.3) * 1.1, 0.2, 1.35)) : tvnAE(R() * TAU, 0.25 + R() * 1.05), g = R() ** 3, L = 0.12 + R() * 0.2 + g * 0.3;
  let q = r ? [a[0] - r[0], a[1] - r[1], a[2] - r[2]] : [R() - 0.5, -0.4 - R() * 0.5, R() - 0.5]; const d = v3d(q, a); q = v3n([q[0] - a[0] * d, q[1] - a[1] * d, q[2] - a[2] * d]); const b = v3n([a[0] + q[0] * L, a[1] + q[1] * L, a[2] + q[2] * L]); if (b[1] < 0.04) return;
  const c = [[0.82, 0.93, 1], [0.62, 1, 0.78], [1, 0.86, 0.6], [0.8, 0.9, 1]][R() * 4 | 0], k = (0.75 + g * 1.7) * dim; TV.met.push({ a, b, t: 0, T: L / rr(0.24, 0.5), l: rr(0.55, 0.85), w: 0.0036 + g * 0.0042, c, k, big: false, tr: g > 0.25 ? rr(1.8, 4.5) : 0.9 });
  if (near && tvnOut()) { TVN.hits++; if (g > 0.3) tone(rr(1900, 2700), 0.9, 0.012, 'sine', 0, 1200); }
}
// has the player really looked at it (outdoors, turned to it for a moment)?
function tvnLook(L, K, dt) {
  if (TVN.seen[L.k] || !tvnOut()) return; const d = K.dir(), w = R3.fwd; if (K.many) { if (TVN.hits >= K.many) tvnSeen(L.k); return; } if (!d || !w || d[1] < 0.02) return;
  if (v3d(d, w) > 0.8) { TVN.seeT[L.k] = (TVN.seeT[L.k] || 0) + dt; if (TVN.seeT[L.k] > (K.now ? 0.4 : 1.6)) tvnSeen(L.k); }
}
function tvnSeen(k) {
  if (TVN.seen[k]) return; TVN.seen[k] = 1; const K = TVN_K[k], n = TVN_O.filter(q => TVN.seen[q]).length; xpGain(K.xp, 'ngắm ' + K.n.toLowerCase()); toast(K.ic + ' Ghi vào Sổ ngắm trời: ' + K.n + ' (' + n + '/' + TVN_O.length + ')', 4.5);
  if (n === TVN_O.length && !TVN.all) { TVN.all = 1; G.money += 500000; sfxCash(); xpGain(200, 'ngắm đủ bầu trời'); bigMsg('NGƯỜI GÁC BẦU TRỜI', 'Ngắm đủ ' + n + ' hiện tượng · thưởng ' + fmtMoney(500000), '', 5); }
}
function tvnChime() { const t = now0(); [523, 784, 988, 1318, 1568].forEach((f, i) => tone(f, 2.2, 0.03, 'sine', t + i * 0.16, f * 1.002)); }

/* ---------- opened by hand ---------- */
function tvnSkip(at) { if (G.clockLock != null) return; const now = Date.now(), c = (at % 24) * 60; let add = 0; while (add < 900000) { const q = (clockFromWall(now + HOMES.skip + add) - c + 1440) % 1440; if (q < 5) break; add += 400; } HOMES.skip += add; G.clock = clockFromWall(now + HOMES.skip); }
function tvnFree() { if (G.clockLock != null || G.mission && G.mission.id === 'story') return 'Đang làm nhiệm vụ, xong rồi hẵng ngắm trời nhé'; if (ZG.on || HORDE.on) return 'Zombie đang tới, chưa ngắm trời được đâu'; if (HT.md === 1) return 'Xong đoạn mở màn đã nhé'; return ''; }
function tvnOpen(k) {
  const w = tvnFree(); if (w) { toast(w, 3.5); return false; } tvnStopAll(); thuStop(); fadeFlash(); tvnSkip(TVN_K[k].at); G.rain = G.cloud = G.fog = G.flash = 0; G.wet *= 0.4; TV.first = true; TVN.wx = 'clear'; TVN.hard = true;
  const L = tvnStart(k, true); tvnFlags(0); TVN.gz = P.car ? null : { k, t: 5 }; return !!L;
}
function tvnMenu() {
  const n = TVN_O.filter(q => TVN.seen[q]).length; storyChoice('BẦU TRỜI', 'Đã ngắm ' + n + '/' + TVN_O.length + ' · chọn là hiện ngay, đồng hồ tự nhảy tới giờ đó', TVN_O.map(k => TVN_K[k].ic + ' ' + TVN_K[k].n + (TVN.seen[k] ? ' ✓' : '')).concat(['Thôi']), i => { if (TVN_O[i]) tvnOpen(TVN_O[i]); });
}

/* ---------- looking up: G turns the eyes to it ---------- */
function tvnDir(k) { const K = TVN_K[k]; if (K) return K.dir(); return thuDir(); }
const tvnNow = () => THU.on ? THU.on.k : TVN.live.length ? TVN.live[TVN.live.length - 1].k : null;
function tvnCan() { const k = tvnNow(); if (!k || P.car || TVN.gz || TVN.gzN > 0 || !tvnOut() || gunAiming() || G.stars > 0) return null; const d = tvnDir(k); return d && d[1] > 0.05 ? k : null; }
function tvnHint() { const k = tvnCan(); return k ? clKey() + 'NGẮM ' + (THU.hoi ? 'HỘI THẦN THÚ' : (TVN_K[k] || THU_K[k]).n.toUpperCase()) : null; }
function tvnGaze() { const k = tvnCan(); if (!k) return false; TVN.gz = { k, t: 7 }; TVN.gzN = 1; return true; }
function tvnGazing(dt) {
  const g = TVN.gz; if (!g) return; const d = tvnDir(g.k); g.t -= dt; if (!d || g.t <= 0 || P.car || !P.active) { TVN.gz = null; return; }
  const q = 1 - Math.exp(-dt * 3.4); CAM.yaw = wrapAng(CAM.yaw + wrapAng(Math.atan2(d[2], d[0]) - CAM.yaw) * q); CAM.pitch += (clamp(-Math.asin(clamp(d[1], -1, 1)), camUp(), 0.2) - CAM.pitch) * q; CAM.userT = 0;
}
// how far up one may look (rad, negative): to the top of the sky with one's own eyes, less from behind the shoulder
function camUp() { return fpView() ? -1.3 : -1.0; }

/* ---------- people in the street stop and look ---------- */
function tvnPeds(dt, k) {
  TVN.sayT -= dt; if (TVN.sayT > 0) return; TVN.sayT = rr(0.7, 1.8); const d = tvnDir(k); if (!d || d[1] < 0.03) return; const th = !!THU_K[k];
  const L = peds.filter(p => p.role === 'ped' && (p.state === 'walk' || p.state === 'chat') && !(p.panicT > 0) && !(p.holdT > 0) && !p.act && dist2(p.x, p.y, P.x, P.y) < 190 * 190); if (!L.length) return; const p = L[Math.random() * L.length | 0];
  p.holdT = rr(3.5, 7); p.act = th && Math.random() < 0.3 ? 'pray' : 'sky'; p.actT = p.holdT; p.lx = p.x + d[0] * 500; p.ly = p.y + d[2] * 500; if (Math.random() < 0.45) pedSay(p, k === 'nhatthuc' ? 'troiToi' : th ? 'troiThu' : k === 'saobang' || k === 'caulua' ? 'troiSao' : 'troiDep');
}

/* ---------- the notebook, saving ---------- */
function tvnBook(L, row) {
  const n = TVN_O.filter(q => TVN.seen[q]).length; row(L, '🔭', 'SỔ NGẮM TRỜI · ' + n + '/' + TVN_O.length, 'Nhìn tận mắt thì được ghi vào sổ · muốn xem ngay: SỰ KIỆN → BẦU TRỜI', null);
  for (const k of TVN_O) { const K = TVN_K[k], s = TVN.seen[k]; row(L, s ? K.ic : '❔', K.n + (s ? ' · ĐÃ NGẮM' : ''), s ? K.tip : 'Hay gặp lúc ' + tvnTime(K.w), null); } thuBook(L, row);
}
const tvnTime = w => Math.floor(w[0]) + 'h–' + Math.floor(w[1] % 24) + 'h';
const tvnSaveData = () => ({ s: Object.keys(TVN.seen), a: TVN.all, r: Object.keys(THU.rel), q: Object.keys(THU.seen), b: THU.all });
function tvnRestore(s) {
  tvnStopAll(); thuStop(); TVN.seen = {}; THU.rel = {}; THU.seen = {}; TVN.past = {}; TVN.all = s && s.a ? 1 : 0; THU.all = s && s.b ? +s.b : 0; if (!s) return;
  for (const k of TVN_O) if (Array.isArray(s.s) && s.s.includes(k)) TVN.seen[k] = 1; for (const k of THU_O) { if (Array.isArray(s.q) && s.q.includes(k)) THU.seen[k] = 1; if (Array.isArray(s.r) && s.r.includes(k)) THU.rel[k] = 1; }
}
