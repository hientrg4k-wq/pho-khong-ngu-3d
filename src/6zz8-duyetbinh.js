/* ============ the parade on the avenue ============
   From SỰ KIỆN: blocks of soldiers in step, the flag, armoured cars, tanks, trucks and helicopters pass
   a stand by the park on the ĐẠI LỘ (y = AVE_Y), people waving on both pavements. Everything is a place
   on one line (DBI.s, the way gone), so the blocks stay in line. The march is played by the game. */
const DBI = { on: false, s: 0, t: 0, cars: [], blocks: [], crowd: [], at: { x: 2330, y: AVE_Y }, x0: 1560, V: 19, done: 0, shut: [], beat: -1, film: false, helis: [] };
const PR_BLOCKS = [
  { n: 'KHỐI LỤC QUÂN', shirt: '#4b5a32', pants: '#3a4428', cap: '#3f4c2b' }, { n: 'KHỐI HẢI QUÂN', shirt: '#f2f4f6', pants: '#f2f4f6', cap: '#f4f6f8' },
  { n: 'KHỐI PHÒNG KHÔNG, KHÔNG QUÂN', shirt: '#2f5f9e', pants: '#23416e', cap: '#26497e' }, { n: 'KHỐI NỮ QUÂN Y', shirt: '#eef2ee', pants: '#4b5a32', cap: '#4b5a32', fem: true },
  { n: 'KHỐI CÔNG AN', shirt: '#3f6b3a', pants: '#2c4a2a', cap: '#35592f' },
];
function dbInit() {
  if (IM.prFlag) return; const W = [1, 1, 1], red = [0.85, 0.07, 0.09], yel = [0.98, 0.82, 0.12], wood = [0.45, 0.3, 0.16], one = (n, f, k) => { const g = new Geo(); f(g); IM[n] = glInst(g, k); };
  const flag = (g, w, h, y, n) => { const p = (u, v) => [-u * w, y + v * h, Math.sin(u * 5.5) * w * 0.07 * u]; for (let i = 0; i < n; i++) for (const s of [1, -1]) g.quad(p(i / n, 0), p((i + 1) / n, 0), p((i + 1) / n, 1), p(i / n, 1), [0, 0, s], red); const cx = w * 0.5, cy = y + h / 2, r = h * 0.3; for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * TAU / 5, q = (t, l) => { const x = cx + Math.cos(t) * l; return [-x, cy + Math.sin(t) * l, Math.sin(x / w * 5.5) * w * 0.07 * x / w + s * 0.12]; }; g.tri(q(a, r), q(a + TAU / 10, r * 0.4), q(a - TAU / 10, r * 0.4), yel, [0, 0, s]); g.tri(q(a + TAU / 10, r * 0.4), q(a - TAU / 10, r * 0.4), [-cx, cy, Math.sin(cx / w * 5.5) * w * 0.07 * cx / w + s * 0.12], yel, [0, 0, s]); } };
  one('prFlag', g => { sBeam(g, [0, 0, 0], [0, 30, 0], 0.55, [0.85, 0.72, 0.4]); flag(g, 17, 11, 18.5, 8); }, 24);
  one('prHand', g => { sBeam(g, [0, -1, 0], [0, 5, 0], 0.18, wood); flag(g, 3.6, 2.4, 2.6, 4); }, 60);
  one('prStage', g => {   // the stand: three steps, a red back wall, an awning, flags
    const c = [0.78, 0.76, 0.72]; for (let k = 0; k < 3; k++) g.box(-46, 0, 4 + k * 9, 46, 3.4 + k * 3.4, 13 + k * 9, k % 2 ? c : [0.72, 0.1, 0.12]); g.box(-47, 0, 31, 47, 42, 32.4, red); for (const x of [-46, -15, 15, 46]) g.box(x - 0.8, 0, 3, x + 0.8, 44, 4.6, [0.9, 0.86, 0.75]); g.box(-49, 43, 0, 49, 45, 33, [0.94, 0.92, 0.86]); g.box(-49, 40.6, -0.4, 49, 45.2, 0.2, red);
    g.box(-46, 7, 3.6, 46, 8, 4.2, yel); const r = 7; for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * TAU / 5, p = (t, l) => [Math.cos(t) * l, 26 + Math.sin(t) * l, 30.8]; g.tri(p(a, r), p(a + TAU / 10, r * 0.4), p(a - TAU / 10, r * 0.4), yel, [0, 0, -1]); g.tri(p(a + TAU / 10, r * 0.4), p(a - TAU / 10, r * 0.4), [0, 26, 30.8], yel, [0, 0, -1]); }
  }, 2);
  one('prRail', g => { for (const x of [-10, 10]) g.box(x - 0.4, 0, -0.4, x + 0.4, 9, 0.4, [0.75, 0.77, 0.8]); for (const y of [4, 8.4]) g.box(-10, y, -0.3, 10, y + 0.7, 0.3, y > 5 ? red : W); }, 60);
}
const PR_L = 760;   // from the first flag to where the last truck is, at the start
function prStart(o) {
  o = o || {}; if (DBI.on) return false; if (SE.on) seStop(); dbInit(); const few = gfx().peds < 30 || LOWEND;
  // where the stand goes: the park side of the avenue
  if (!DBI.ok) { let b = null; for (let x = 2250; x < 2520 && !b; x += 10) { let ok = true; for (let u = -48; u <= 48 && ok; u += 12) for (const w of [72, 84, 98]) if (solidAt(x + u, AVE_Y - w) || circAt(x + u, AVE_Y - w, 6)) { ok = false; break; } if (ok) b = x; } DBI.at = { x: b || 2330, y: AVE_Y }; DBI.ok = true; }
  if (o.move !== false && dist(P.x, P.y, DBI.at.x, DBI.at.y) > 380) { if (P.car) exitCar(true); fadeFlash(); const x = DBI.at.x + 62; let y = AVE_Y - 54; P.x = x; P.y = solidAt(x, y) ? AVE_Y - 44 : y; P.vx = P.vy = 0; P.a = Math.PI / 2; CAM.yaw = Math.PI / 2; cam.x = P.x; cam.y = P.y; }
  DBI.on = true; DBI.t = 0; DBI.s = 0; DBI.beat = -1; DBI.said = {}; DBI.film = false; DBI.x0 = DBI.at.x - 560; DBI.blocks = []; DBI.cars = []; DBI.crowd = []; DBI.clock = G.clockLock; DBI.pay = false;
  const r = mulberry32(290430), lk = (B, k) => ({ shirt: B.shirt, pants: B.pants, skin: SKINS[Math.floor(r() * 3) % SKINS.length], hair: '#111', hat: false, uni: true, fem: !!B.fem, rpn: B.fem ? undefined : r() < 0.5 ? 'nathan' : 'manuel', pk: { h: [], b: null, n: null } });
  // blocks: d = how far behind the first flag. Rows of five
  let d = 0; const row = few ? 3 : 5; DBI.blocks.push({ d: 0, n: 'ĐỘI RƯỚC QUỐC KỲ', M: [-1, 0, 1].map(c => ({ look: lk(PR_BLOCKS[0]), c: c * 15, r: 0, flag: true })), cap: '#3f4c2b' }); d = 34;
  for (const B of PR_BLOCKS.slice(0, few ? 4 : 5)) { const M = [{ look: lk(B), c: 0, r: -16, flag: true }]; for (let i = 0; i < row; i++) for (let k = -2; k <= 2; k++) M.push({ look: lk(B), c: k * 12.5, r: i * 13 }); d += 16; DBI.blocks.push({ d, n: B.n, M, cap: B.cap }); d += row * 13 + 26; }
  d += 40; const car = (type, model, color, c, n) => { const v = makeVehicle(type, 0, 0, 0, { model, color, role: 'show', sleep: true }), i = vehicles.indexOf(v); if (i >= 0) vehicles.splice(i, 1); DBI.cars.push(Object.assign(v, { pd: d, pc: c, pn: n })); };
  for (let k = 0; k < 2; k++) { for (const c of [-21, 21]) car('van', 'apc', '#4b5a32', c, 'XE CHỞ QUÂN CHỐNG LẬT'); d += 78; } d += 14;
  for (let k = 0; k < (few ? 1 : 2); k++) { for (const c of [-22, 22]) car('van', 'tank', '#5a6838', c, 'XE TĂNG'); d += 104; } for (const c of [-21, 21]) car('van', 'truck_mui', '#4b5a32', c, 'XE HẬU CẦN'); DBI.len = d + 40;
  // people along the rails and on the stand
  const N = few ? 16 : 34; for (let k = 0; k < N; k++) { const s = k % 3 === 0 ? -1 : 1, x = DBI.at.x + (s < 0 ? (k % 2 ? 1 : -1) * (74 + (k / 6 | 0) * 19) : -170 + (k / N) * 350) + r() * 6, L = vnDress(r() < 0.3 ? 'aodai' : r() < 0.4 ? 'old' : 'x'); if (r() < 0.6) L.hat = false; const y = AVE_Y + s * (53 + r() * 5); if (!solidAt(x, y) && Math.abs(((x + CELL / 2) % CELL) - CELL / 2) > 60) DBI.crowd.push({ look: L, x, y, a: -s * Math.PI / 2, f: r() < 0.65, w: r() * 6 }); }
  for (let k = 0; k < (few ? 6 : 12); k++) DBI.crowd.push({ look: k % 3 ? lk(PR_BLOCKS[k % 5]) : { shirt: '#1d2230', pants: '#1d2230', skin: SKINS[0], hair: '#222', hat: false, fem: false, pk: { h: [], b: null, n: null } }, x: DBI.at.x - 38 + (k % 6) * 15.2, y: DBI.stageY() - 8 - Math.floor(k / 6) * 9, a: Math.PI / 2, ez: 3.4 + Math.floor(k / 6) * 3.4, st: true, w: k });
  // the avenue is closed: no cars in, the ones there leave
  DBI.shut = []; for (const n of nodes) if (Math.abs(n.y - AVE_Y) < 30 && n.x > DBI.x0 - 300 && n.x < DBI.at.x + 900 && !n.noTraffic) { n.noTraffic = true; DBI.shut.push(n); }
  for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (prStrip(v) && v !== P.car && !v.keep && !v.mission) removeVehicle(k); }
  bigMsg('LỄ DUYỆT BINH', 'Đại lộ Đông Tây · ' + DBI.blocks.length + ' khối bộ binh, xe bọc thép, xe tăng', 'good', 3.4); return true;
}
DBI.stageY = () => AVE_Y - 69;
const prStrip = v => Math.abs(v.y - AVE_Y) < 48 && v.x > DBI.x0 - 140 && v.x < DBI.at.x + 620;
function prStop(quiet) {
  if (!DBI.on) return; DBI.on = false; DBI.cars.length = 0; DBI.blocks.length = 0; DBI.crowd.length = 0; for (const n of DBI.shut) n.noTraffic = false; DBI.shut = []; DBI.helis = []; if (DBI.film && CUT.on) cutEnd(true); DBI.film = false;
  if (quiet) return; DBI.done++; G.money += 100000; xpGain(60, 'xem duyệt binh'); bigMsg('LỄ DUYỆT BINH KẾT THÚC', 'Quà lưu niệm · +100.000₫', 'good', 3); sfxSuccess(); save();
}
/* ---------- the march: four bars of the game's own tune, on the feet ---------- */
const PR_TUNE = [392, 392, 523, 523, 587, 523, 659, 0, 659, 587, 523, 440, 392, 440, 392, 0, 440, 440, 523, 587, 659, 587, 523, 440, 392, 659, 587, 440, 523, 0, 523, 0];
function prMusic(n) {
  const v = Math.max(0.25, vol(DBI.at.x, AVE_Y)) * (dist(P.x, P.y, DBI.at.x, AVE_Y) < 900 ? 1 : 0); if (v < 0.03) return; const sp = spat(DBI.at.x, AVE_Y);
  tone(n % 2 ? 74 : 62, 0.16, 0.2 * v, 'sine', 0, 46, sp); nz(0.05, 2400, 0.05 * v, 'bandpass', 0.8, sp); if (n % 4 === 3) { nz(0.04, 3000, 0.045 * v, 'bandpass', 1, sp, 0.15); nz(0.04, 3000, 0.045 * v, 'bandpass', 1, sp, 0.3); } if (n % 8 === 0) nz(0.5, 6500, 0.03 * v, 'highpass', 0.5, sp);
  const f = PR_TUNE[n % 32], g = 0.034 * v; if (f) { tone(f, 0.42, g, 'sawtooth', 0, f, sp); tone(f * 1.26, 0.42, g * 0.45, 'square', 0, f * 1.26, sp); tone(f / 2, 0.42, g * 0.8, 'triangle', 0, f / 2, sp); }
}
/* ---------- every frame ---------- */
function prTick(dt) {
  if (!DBI.day && G.state === 'play' && G.t > 25) { DBI.day = 1; const d = new Date(), k = (d.getMonth() + 1) + '-' + d.getDate(); if (k === '4-30' || k === '9-2') phAdd('Phường', 'Hôm nay ngày lễ lớn, có duyệt binh trên Đại lộ Đông Tây. Anh vào SỰ KIỆN, chọn LỄ DUYỆT BINH để tới khán đài nhé!', 'dbinh' + d.getFullYear() + k); }
  if (!DBI.on) return; if (G.state !== 'play' || G.over) { if (G.over || G.state === 'title') prStop(true); return; }
  if (ZG.on || HORDE.on) { prStop(true); return; }
  DBI.t += dt; DBI.s += DBI.V * dt; const way = gaitWay(DBI.V, 0.96); DBI.mu = DBI.s / way % 1; const b = Math.floor(DBI.s / way * 2); if (b !== DBI.beat) { DBI.beat = b; prMusic(b); }
  const X = d => DBI.x0 + DBI.s - d;
  for (const B of DBI.blocks) if (!DBI.said[B.n] && X(B.d) > DBI.at.x - 130) { DBI.said[B.n] = 1; toast('📢 ' + B.n + ' tiến vào lễ đài!', 3); }
  for (const v of DBI.cars) { v.x = X(v.pd); v.y = AVE_Y + v.pc; v.a = 0; v.vf = DBI.V; v.speed = DBI.V; v.vx = DBI.V; if (!DBI.said[v.pn] && v.x > DBI.at.x - 150) { DBI.said[v.pn] = 1; toast('📢 ' + v.pn + ' tiến vào lễ đài!', 3); } if (Math.random() < dt * 3 && inView(v.x, v.y, 40)) addPart('smoke', v.x - v.d.L / 2, v.y + rr(-6, 6), -8, rr(-3, 3), 0.9, 3, { g: 90, grow: 7, h: 5, vh: 5 }); if (Math.random() < dt * 0.8) { const q = vol(v.x, v.y); if (q > 0.04) tone(v.model === 'tank' ? 44 : 62, 0.7, 0.07 * q, 'sawtooth', 0, 40, spat(v.x, v.y)); } }
  // the player does not walk through the machines
  if (P.active && !P.car) for (const v of DBI.cars) { const dx = P.x - v.x, dy = P.y - v.y, w = v.d.W / 2 + 6, l = v.d.L / 2 + 6; if (Math.abs(dx) < l && Math.abs(dy) < w) { if (l - Math.abs(dx) < w - Math.abs(dy)) P.x = v.x + Math.sign(dx || 1) * l; else P.y = v.y + Math.sign(dy || 1) * w; } }
  // helicopters over the avenue, twice
  if (!DBI.said.h1 && DBI.s > 520 || !DBI.said.h2 && DBI.said.h1 && DBI.s > 1050) { DBI.said[DBI.said.h1 ? 'h2' : 'h1'] = 1; DBI.helis = [0, 1, 2].map(k => ({ x: DBI.at.x - 900 - (k ? 90 : 0), y: AVE_Y + (k === 1 ? -80 : k === 2 ? 80 : 0), k })); toast('📢 Biên đội trực thăng bay qua lễ đài!', 3); }
  for (const h of DBI.helis) h.x += 150 * dt; if (DBI.helis.length) { if (DBI.helis[0].x > DBI.at.x + 1100) DBI.helis = []; else { const q = vol(DBI.helis[0].x, AVE_Y); if (Math.floor(DBI.t * 11) !== Math.floor((DBI.t - dt) * 11) && q > 0.03) nz(0.06, 140, 0.16 * q, 'lowpass', 0.7, spat(DBI.helis[0].x, AVE_Y)); } }
  // cars that still come are held at the ends of the closed stretch, or taken away unseen
  if ((DBI.cT = (DBI.cT || 0) - dt) <= 0) { DBI.cT = 0.4; for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v === P.car || v.keep || v.mission || v.driver !== 'ai' || !prStrip(v)) continue; if (!inView(v.x, v.y, 40)) removeVehicle(k); } for (const p of peds) if (p.state === 'cross' && Math.abs(p.y - AVE_Y) < 44 && p.x > DBI.x0 && p.x < DBI.at.x + 500 && !inView(p.x, p.y, 10)) p.gone = true; }
  if (DBI.s - DBI.len > DBI.at.x - DBI.x0 + 260) prStop();
  else if (dist(P.x, P.y, DBI.at.x, AVE_Y) > 1600) { toast('Anh đã rời lễ duyệt binh'); prStop(true); }
}
/* ---------- as a film ---------- */
function prFilm() {
  if (!DBI.on || CUT.on) return false; const x = DBI.at.x, y = AVE_Y, L = [], X = d => DBI.x0 + DBI.s - d, B = i => DBI.blocks[Math.min(i, DBI.blocks.length - 1)].d, near = [];
  const lead = () => { let b = DBI.x0 + DBI.s; for (const q of DBI.blocks) if (X(q.d) < x + 90) { b = X(q.d); break; } if (DBI.blocks.every(q => X(q.d) >= x + 90)) for (const v of DBI.cars) if (v.x < x + 90) { b = v.x; break; } return b; };
  const k = [{ e0: () => [x + 150, 70, y - 30], e1: () => [x + 90, 46, y - 10], t0: () => [lead(), 12, y], t1: () => [lead(), 14, y] }, { e0: () => [lead() + 70, 9, y + 47], e1: () => [lead() + 34, 12, y + 47], t0: () => [lead() - 10, 13, y], t1: () => [lead() - 20, 13, y - 6] }, { e0: () => [lead() + 120, 20, y], e1: () => [lead() + 74, 16, y], t0: () => [lead() - 20, 12, y], t1: () => [lead() - 20, 12, y] }, { e0: () => [x - 60, 30, y + 60], e1: () => [x + 40, 34, y + 60], t0: () => [x, 16, y - 70], t1: () => [x, 16, y - 70] }, { e0: () => [lead() - 40, 120, y + 100], e1: () => [lead() + 60, 95, y + 90], t0: () => [lead() - 90, 0, y], t1: () => [lead() - 60, 0, y] }];
  const left = Math.max(1, Math.ceil((DBI.len + x - DBI.x0 + 100 - DBI.s) / DBI.V / 9)); for (let i = 0; i < Math.min(9, left); i++) L.push(Object.assign({ d: 6.5 }, k[i % 5])); DBI.film = true; cutPlay(L, () => { DBI.film = false; }); return true;
}
function prHint() { if (!DBI.on || CUT.on || P.car || Math.abs(P.x - DBI.at.x) > 420 || Math.abs(P.y - AVE_Y) > 170) return null; return clKey() + 'XEM NHƯ PHIM'; }
function prAction() { return DBI.on && prHint() ? (prFilm(), true) : false; }
/* ---------- the picture ---------- */
function dbDraw() {
  if (!DBI.on) return; const X = d => DBI.x0 + DBI.s - d, fw = Math.sin(G.t * 2.4) * 0.12;
  for (const B of DBI.blocks) { const x = X(B.d); if (!inView(x, AVE_Y, 110)) continue; for (const q of B.M) { const px = x - q.r, py = AVE_Y + q.c; if (!inView(px, py, 20)) continue; castP(q.look, px, py, 0, DBI.s * 0.17, true, { mu: DBI.mu, ez: 0, cap: true, capCol: B.cap, act: q.flag ? 'flag' : null }); if (q.flag) instPush(IM.prFlag, px + 4.4, 5, py + 1.2, 0.25 + fw, 0, 0, 1, 1, 1, 1, 0); } }
  for (const q of DBI.crowd) { if (!inView(q.x, q.y, 15)) continue; const wv = q.f && !q.st, up = q.st ? Math.sin(G.t * 0.5 + q.w) > 0.7 : wv; castP(q.look, q.x, q.y, q.a, 0, false, { ez: q.ez || 0, act: up ? 'wave' : null, emo: 'happy', vary: true, noSh: q.st, cap: q.st && q.look.uni, capCol: '#3f4c2b' }); if (wv) { const c = Math.cos(q.a), s = Math.sin(q.a); instPush(IM.prHand, q.x + c * 2.6 - s * 3.4, 18.6, q.y + s * 2.6 + c * 3.4, q.a + Math.sin(G.t * 5 + q.w) * 0.5, 0, Math.sin(G.t * 6 + q.w) * 0.35, 1, 1, 1, 1, 0); } }
  instPush(IM.prStage, DBI.at.x, 0, DBI.stageY(), Math.PI, 0, 0, 1, 1, 1, 1, 0);
  for (let k = -9; k < 9; k++) for (const s of [-1, 1]) { const x = DBI.at.x + k * 24 + 12; if (Math.abs(((x + CELL / 2) % CELL) - CELL / 2) < 62 || s < 0 && Math.abs(x - DBI.at.x) < 56) continue; if (inView(x, AVE_Y + s * 45, 14)) instPush(IM.prRail, x, 0, AVE_Y + s * 44.5, 0, 0, 0, 1, 1, 1, 1, 0); }
  for (let k = 0; k < 10; k++) { const x = DBI.at.x - 58 - k * 0 + (k < 5 ? -k * 34 : 116 + (k - 5) * 34); if (Math.abs(((x + CELL / 2) % CELL) - CELL / 2) > 60 && inView(x, AVE_Y - 62, 20)) instPush(IM.prFlag, x, 0, AVE_Y - 62, Math.PI + fw, 0, 0, 1.15, 1, 1, 1, 0); }
}
// the helicopters: called by 3d-view.js where the police one is drawn
function prHelis() {
  if (!DBI.on || !DBI.helis.length || !IM.heli) return; DBI.hm = DBI.hm || new Float32Array(16); DBI.rm = DBI.rm || new Float32Array(16);
  for (const h of DBI.helis) { const hy = 175 + h.k * 9, t = -0.12, ct = Math.cos(t), st = Math.sin(t), r = G.t * 26 + h.k, rc = Math.cos(r), rs = Math.sin(r); DBI.hm.set([ct, st, 0, 0, -st, ct, 0, 0, 0, 0, 1, 0, h.x, hy, h.y, 1]); DBI.rm.set([rc, 0, rs, 0, 0, 1, 0, 0, -rs, 0, rc, 0, h.x, hy + 10, h.y, 1]); drawLit(IM.heli, { model: DBI.hm }); drawLit(IM.rotor, { model: DBI.rm }); }
}
function prMap(c, pos, S0, u, mini, mapHit) { if (!DBI.on) return; const [x, y] = pos(DBI.at.x, DBI.at.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; prIcon(c, x, y, (mini ? 0.75 : 1.05) * u); if (mapHit) mapHit(x, y, 13 * u, 'LỄ DUYỆT BINH · đang diễn ra'); }
function prIcon(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#d21a22'; c.strokeStyle = '#ffe9a8'; c.lineWidth = 1.6; c.fillRect(-10, -7, 20, 14); c.strokeRect(-10, -7, 20, 14); c.fillStyle = '#ffd92e'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.1 : 5.2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore(); }
