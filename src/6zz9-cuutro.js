/* ============ flood relief ============
   A storm has put the shore villages under water. A mission from SỰ KIỆN (the army also writes when a
   storm comes): drive the relief truck to three places, then take the launch out and fetch the people
   from the roofs of the sunk houses back to the dock. CUU: the places; G.mission.id 'culu'. */
const CUU = { on: false, D: null, homes: [], stops: [], truck: null, boat: null, aboard: [], saved: [], n: 0, told: 0, wx: null };
function cuuInit() {
  if (IM.cuHouse) return; const one = (n, f, k) => { const g = new Geo(); f(g); IM[n] = glInst(g, k); }, wall = [0.86, 0.78, 0.58], roof = [0.6, 0.25, 0.17], W = [1, 1, 1];
  one('cuHouse', g => {
    g.box(-23, -16, -15, 23, 4, 15, wall); g.box(-23.4, -8, -15.4, 23.4, -5.2, 15.4, [0.45, 0.36, 0.24]); g.gable(-27, -19, 27, 19, 4, 11, roof, wall);
    for (const s of [-1, 1]) { g.box(-12, -4, s * 15.1 - 0.2, -4, 2.6, s * 15.1 + 0.2, [0.2, 0.32, 0.36]); g.box(5, -4, s * 15.1 - 0.2, 13, 2.6, s * 15.1 + 0.2, [0.2, 0.32, 0.36]); for (let k = 1; k < 6; k++) g.quad([-27.1, 4 + k * 1.8, s * (19 - k * 3.1)], [27.1, 4 + k * 1.8, s * (19 - k * 3.1)], [27.1, 4.5 + k * 1.8, s * (19.2 - k * 3.1)], [-27.1, 4.5 + k * 1.8, s * (19.2 - k * 3.1)], [0, 0.8, s * 0.6], [0.48, 0.19, 0.13]); }
    sBeam(g, [18, 12, 8], [18, 30, 8], 0.5, [0.5, 0.5, 0.5]); g.box(16.4, 26, 7, 19.6, 29, 9, [0.75, 0.75, 0.72]);
  }, 10);
  one('cuBox', g => { g.box(-3.4, 0, -2.6, 3.4, 4.6, 2.6, [0.74, 0.58, 0.38]); g.box(-3.5, 1.9, -2.7, 3.5, 2.7, 2.7, [0.85, 0.15, 0.15]); g.box(-0.5, 0, -2.7, 0.5, 4.7, 2.7, [0.85, 0.8, 0.65]); }, 40);
  one('cuTent', g => { for (const x of [-24, 24]) for (const z of [-15, 15]) sBeam(g, [x, 0, z], [x, 20, z], 0.8, [0.6, 0.62, 0.62]); g.gable(-27, -18, 27, 18, 20, 9, [0.24, 0.42, 0.3], [0.24, 0.42, 0.3]); g.box(-20, 0, 6, 20, 7, 11, [0.6, 0.45, 0.28]); g.box(-7, 21, -18.6, 7, 27, -18.2, W); g.box(-1.4, 21.6, -18.9, 1.4, 26.4, -18.6, [0.85, 0.1, 0.12]); g.box(-3, 23, -18.9, 3, 25.6, -18.6, [0.85, 0.1, 0.12]); }, 4);
  one('cuRing', g => { const n = 18; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; sBeam(g, [Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(b) * 3, 0, Math.sin(b) * 3], 1.5, Math.floor(k / 3) % 2 ? [0.95, 0.35, 0.12] : W); } }, 12);
}
function cuuPlaces() {
  if (CUU.D) return true; let best = null;
  for (const D of BOAT.docks) {
    if (D.beach) continue; const H = [], r = mulberry32(4471);
    for (let t = 0; t < 900 && H.length < 5; t++) { const a = r() * TAU, R = 190 + r() * 420, x = D.x + Math.cos(a) * R, y = D.y + Math.sin(a) * R, s = seaD(x, y); if (s < 45 || s > 330 || H.some(h => dist(h.x, h.y, x, y) < 125) || BOAT.isl.some(I => dist(I.x, I.y, x, y) < 190)) continue; let ok = true; for (let q = 0.1; q < 1 && ok; q += 0.08) if (seaD(lerp(D.x1, x, q), lerp(D.y1, y, q)) < 18) ok = false; if (ok) H.push({ x, y, a: r() * TAU }); }
    const L = []; for (const [a, R] of [[0, 520], [2.1, 760], [4.2, 1000], [1, 1150], [3.1, 640], [5.2, 850]]) { const q = taxiSpot(D.land.x + Math.cos(a) * R, D.land.y + Math.sin(a) * R); if (q && dist(q.x, q.y, D.land.x, D.land.y) > 260 && !L.some(p => dist(p.x, p.y, q.x, q.y) < 300)) L.push(q); }
    const T = taxiSpot(D.land.x, D.land.y); if (!T || L.length < 3 || H.length < 4) continue; const far = L.slice(0, 3).reduce((s, q) => s + dist(q.x, q.y, D.land.x, D.land.y), 0); if (!best || far < best.far) best = { D, H, L: L.slice(0, 3), T, far };
  }
  if (!best) return false; CUU.D = best.D; CUU.H = best.H; CUU.L = best.L; CUU.T = best.T; return true;
}
const cuuFam = (n, seed) => { const r = mulberry32(seed), F = []; for (let k = 0; k < n; k++) { const L = vnDress(['x', 'old', 'x', 'aodai'][Math.floor(r() * 3)]); L.pk = { h: [], b: null, n: null }; if (k) L.hat = false; F.push({ look: L, kid: k === 2, w: r() * 6 }); } return F; };
function cuuStart() {
  if (CUU.on || G.mission || !cuuPlaces()) return false; cuuInit(); if (SE.on) seStop(); if (DBI.on) prStop(true); const D = CUU.D, T = CUU.T;
  if (P.car) exitCar(true); fadeFlash(); const v = CUU.truck = makeVehicle('van', T.x, T.y, T.a || 0, { model: 'truck_mui', color: '#4b5a32', role: 'loose' }); v.keep = true; for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k] !== v && !vehicles[k].keep && dist2(vehicles[k].x, vehicles[k].y, T.x, T.y) < 90 * 90) removeVehicle(k); 
  if (dist(P.x, P.y, T.x, T.y) > 300) { const a = v.a + Math.PI / 2; let s = null; for (const q of [34, -34, 46, -46]) { const x = T.x + Math.cos(a) * q, y = T.y + Math.sin(a) * q; if (!solidAt(x, y) && seaD(x, y) < -4) { s = { x, y }; break; } } s = s || { x: T.x, y: T.y + 30 }; P.x = s.x; P.y = s.y; P.vx = P.vy = 0; cam.x = P.x; cam.y = P.y; P.a = Math.atan2(T.y - P.y, T.x - P.x); CAM.yaw = P.a; }
  CUU.wx = WEATHER.lock; WEATHER.lock = 'storm'; CUU.on = true; CUU.aboard = []; CUU.saved = []; CUU.boat = null; CUU.hold = 0;
  CUU.stops = CUU.L.map((q, k) => { const a = (q.a || 0) + Math.PI / 2; let s = null; for (const o of [58, -58, 72, -72, 44, -44]) { const x = q.x + Math.cos(a) * o, y = q.y + Math.sin(a) * o; if (!solidAt(x, y) && seaD(x, y) < -5) { s = { x, y }; break; } } s = s || q; return { x: q.x, y: q.y, px: s.x, py: s.y, a: Math.atan2(q.y - s.y, q.x - s.x), fam: cuuFam(5, 80 + k), done: 0 }; });
  CUU.homes = CUU.H.slice(0, 4).map((h, k) => ({ x: h.x, y: h.y, a: h.a, fam: cuuFam(2 + k % 2, 30 + k), done: 0 }));
  const m = G.mission = { id: 'culu', c: { id: 'culu', who: 'Quân đội', x: T.x, y: T.y }, stage: 'xe', k: 0, obj: 'Lên <b>xe tải cứu trợ</b>', sub: '', earned: 0, tgt: v }; sfxStart();
  bigMsg('CỨU TRỢ BÃO LŨ', 'Chở hàng tới 3 điểm, rồi ra thuyền cứu người trên mái nhà', 'good', 3.6); return !!m;
}
function cuuEnd() {
  if (!CUU.on) return; CUU.on = false; WEATHER.lock = CUU.wx; for (const v of [CUU.truck, CUU.boat]) if (v) v.keep = false; CUU.aboard = []; CUU.stops = []; CUU.homes = []; CUU.saved = [];
}
const cuuSpots = () => CUU.on ? CUU.stops.filter(s => !s.done).concat(CUU.homes.filter(h => !h.done)) : [];
function cuuUpdate(m, dt) {
  const D = CUU.D, tr = CUU.truck; if (!CUU.on) return endMission(false, '', 0, true);
  const inV = v => v && P.car === v, stop = (x, y, r, sp, T, text) => { const v = P.car; if (!v || dist(v.x, v.y, x, y) > r) { CUU.hold = 0; return false; } if (v.speed > sp) { hintFlash('GIẢM TỐC LẠI'); CUU.hold = 0; return false; } CUU.hold += dt; hintFlash(text + ' · ' + Math.min(100, Math.round(CUU.hold / T * 100)) + '%'); if (CUU.hold < T) return false; CUU.hold = 0; return true; };
  if (m.stage === 'xe' || m.stage === 'giao') {
    if (!vehicles.includes(tr) || tr.dead) { const T = taxiSpot(P.x, P.y); if (!T) return endMission(false, 'Xe hàng hỏng rồi'); const v = CUU.truck = makeVehicle('van', T.x, T.y, T.a || 0, { model: 'truck_mui', color: '#4b5a32', role: 'loose' }); v.keep = true;  toast('Quân đội đưa xe khác tới cho anh'); return; }
    const S = CUU.stops[m.k]; m.sub = 'ĐIỂM GIAO ' + m.k + '/3'; if (!inV(tr)) { m.stage = 'xe'; m.obj = 'Lên <b>xe tải cứu trợ</b>'; m.tgt = tr; return; }
    m.stage = 'giao'; m.obj = 'Chở hàng tới <b>điểm cứu trợ ' + (m.k + 1) + '</b>'; m.tgt = S;
    if (stop(S.x, S.y, 62, 34, 2.2, 'ĐANG DỠ HÀNG')) { S.done = 1; S.t = G.t; m.k++; sfxPickup(); xpGain(12, 'giao hàng cứu trợ'); toast(pick(['Bà con: Cảm ơn cháu, may quá có cái ăn rồi!', 'Bà con: Quý hoá quá, mưa gió thế này mà vẫn tới!', 'Bà con: Có mì, có nước rồi, đội ơn các chú!']), 3); if (m.k >= 3) { m.stage = 'ben'; toast('Quân đội: Còn người kẹt trên mái nhà ngoài kia. Ra ' + D.name.toLowerCase().replace('bến', 'Bến') + ' lấy ca nô!', 4); } }
    return;
  }
  if (!CUU.boat || !vehicles.includes(CUU.boat) || CUU.boat.dead) { if (CUU.boat) CUU.aboard = []; CUU.boat = s5Boat(D); const k = STORY.cars.indexOf(CUU.boat); if (k >= 0) STORY.cars.splice(k, 1); }
  const bo = CUU.boat, left = CUU.homes.filter(h => !h.done); m.sub = 'ĐÃ CỨU ' + CUU.saved.length + ' NGƯỜI' + (CUU.aboard.length ? ' · TRÊN THUYỀN ' + CUU.aboard.length : '');
  if (!inV(bo)) { m.stage = 'ben'; m.obj = 'Ra bến, lên <b>ca nô</b>'; m.tgt = dist(P.x, P.y, D.land.x, D.land.y) > 130 && dist(P.x, P.y, bo.x, bo.y) > 150 ? D.land : bo; return; }
  for (const h of CUU.homes) { const d = dist(bo.x, bo.y, h.x, h.y); if (d < 36 && d > 0.1) { bo.x = h.x + (bo.x - h.x) / d * 36; bo.y = h.y + (bo.y - h.y) / d * 36; bo.vx *= 0.8; bo.vy *= 0.8; } }
  if (left.length && CUU.aboard.length < 6) {
    left.sort((a, b) => dist2(a.x, a.y, bo.x, bo.y) - dist2(b.x, b.y, bo.x, bo.y)); const h = left[0]; m.stage = 'cuu'; m.obj = 'Cập sát <b>mái nhà</b> có người kẹt · còn ' + left.length + ' nhà'; m.tgt = h;
    if (stop(h.x, h.y, 62, 42, 2, 'ĐANG ĐÓN NGƯỜI XUỐNG')) { h.done = 1; CUU.aboard.push(...h.fam); sfxPickup(); xpGain(15, 'cứu người'); toast(pick(['Bác trai: Cảm ơn cháu, cả nhà tôi ngồi đây từ đêm qua!', 'Bác gái: Bế cháu nhỏ xuống trước giúp bác!', 'Bà cụ: Tôi cứ tưởng không ai tới nữa.']), 3); }
  } else {
    m.stage = 've'; m.obj = 'Đưa bà con về <b>' + D.name.toLowerCase().replace('bến', 'Bến') + '</b>'; m.tgt = { x: D.x, y: D.y };
    if (stop(D.x, D.y, 85, 48, 1.6, 'ĐANG ĐƯA NGƯỜI LÊN BỜ')) { CUU.saved.push(...CUU.aboard); CUU.aboard = []; sfxPickup(); if (!left.length) { const n = CUU.saved.length; CUU.n++; xpGain(120, 'cứu trợ bão lũ'); phAdd('Quân đội', 'Cảm ơn anh đã giúp ' + n + ' người ra khỏi vùng lũ. Bà con gửi lời hỏi thăm anh.', null); G.rep = (G.rep || 0); cuuEnd(); endMission(true, 'Cứu được ' + n + ' người', 350000); } }
  }
}
function cuuTick(dt) {
  if (CUU.on) { if (!G.mission || G.mission.id !== 'culu' || G.over) { if (G.mission && G.mission.id === 'culu') endMission(false, 'Cứu trợ dở dang'); cuuEnd(); } return; }
  if (G.state !== 'play' || ZG.on) return;
  if (WEATHER.kind === 'storm' && !WEATHER.lock) { CUU.st = (CUU.st || 0) + dt; if (CUU.st > 12 && !CUU.told && !G.mission) { CUU.told = 1; phAdd('Quân đội', 'Bão to, nhiều nhà ven biển ngập tới nóc. Đang cần người lái xe tải và ca nô. Anh vào SỰ KIỆN, chọn CỨU TRỢ BÃO LŨ nhé!', null); } } else { CUU.st = 0; CUU.told = 0; }
}
function cuuHint() { return null; }
function cuuAction() { return false; }
function cuuDraw() {
  if (!CUU.on) return; const sway = Math.sin(G.t * 1.1) * 0.02, aq = QB.decA;
  const ring = (x, y, z, r) => { const k = 0.6 + 0.35 * Math.sin(G.t * 4); qPush(aq, x, z, y, 0, r * 2, r * 2, ...atCell(AT.ring), 1, 0.65, 0.2, k); };
  for (const h of CUU.homes) {
    if (!inView(h.x, h.y, 60)) continue; const c = Math.cos(h.a), s = Math.sin(h.a); instPush(IM.cuHouse, h.x, 0, h.y, h.a, sway * 0.4, 0, 1, 1, 1, 1, 0);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + G.t * 0.1; qPush(aq, h.x + c * Math.cos(a) * 25 - s * Math.sin(a) * 17, BOAT_SEA + 0.9, h.y + s * Math.cos(a) * 25 + c * Math.sin(a) * 17, a, 15, 9, ...atCell(AT.soft), 0.8, 0.85, 0.9, 0.22 + 0.1 * Math.sin(G.t * 2 + k)); }
    if (!h.done) { h.fam.forEach((q, i) => { const u = (i - (h.fam.length - 1) / 2) * 11; castP(q.look, h.x + c * u, h.y + s * u, h.a + Math.PI / 2 + Math.sin(q.w) * 0.6, 0, false, { ez: 14.4, act: Math.sin(G.t * 1.4 + q.w) > -0.55 ? 'wave' : null, emo: 'scared', scale: q.kid ? 0.66 : undefined, noSh: true }); }); if (!G.mission || G.mission.tgt !== h) ring(h.x, h.y, BOAT_SEA + 1, 50); if (R3.night > 0.3) qPush(QB.billA, h.x, 26, h.y, 60, ...atCell(AT.soft), 0, 1, 1, 0.75, 0.35, 0.3); }
  }
  for (const S of CUU.stops) {
    if (!inView(S.px, S.py, 60)) continue; const c = Math.cos(S.a), s = Math.sin(S.a); if (!S.done) ring(S.x, S.y, elevLow(S.x, S.y) + 0.9, 32);
    S.fam.forEach((q, i) => { const u = (i - 2) * 9, w = -6 - (i % 2) * 7; castP(q.look, S.px - s * u + c * w, S.py + c * u + s * w, S.a, 0, false, { act: S.done ? (G.t - S.t < 9 ? 'wave' : i % 2 ? 'serve' : null) : i % 3 === 0 && Math.sin(G.t + q.w) > 0 ? 'wave' : null, emo: S.done ? 'happy' : 'sad', scale: q.kid ? 0.66 : undefined, vary: true }); });
    if (S.done) for (let k = 0; k < 7; k++) { const x = S.px + c * 6 - s * ((k % 4) * 7.4 - 11), y = S.py + s * 6 + c * ((k % 4) * 7.4 - 11); instPush(IM.cuBox, x, elevLow(x, y) + (k > 3 ? 4.7 : 0), y, S.a + Math.PI / 2 + (k * 7 % 5) * 0.04, 0, 0, 1, 1, 1, 1, 0); }
  }
  const b = CUU.boat; if (b && CUU.aboard.length && inView(b.x, b.y, 40)) { const c = Math.cos(b.a), s = Math.sin(b.a), at = [[6, -3.6], [6, 3.6], [-9, -3.8], [-9, 3.8], [-1.2, 3.6], [13, 0], [-15, 0], [1, 0]]; CUU.aboard.slice(0, 8).forEach((q, i) => { const [u, w] = at[i]; castP(q.look, b.x + c * u - s * w, b.y + s * u + c * w, b.a, 0, false, { pose: 'pass', ez: 0, y: b.ez - 0.7 + Math.sin(b._ep || 0) * u, scale: q.kid ? 0.66 : undefined, noSh: true }); }); }
  const D = CUU.D; if (inView(D.land.x, D.land.y, 90)) { const T = CUU.tent || (CUU.tent = (() => { for (let r = 40; r < 150; r += 14) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = D.land.x + Math.cos(a) * r, y = D.land.y + Math.sin(a) * r; let ok = true; for (const [i, j] of [[0, 0], [28, 0], [-28, 0], [0, 20], [0, -20], [26, 18], [-26, 18], [26, -18], [-26, -18]]) if (solidAt(x + i, y + j) || seaD(x + i, y + j) > -6 || CUU.T && dist(x + i, y + j, CUU.T.x, CUU.T.y) < 50) { ok = false; break; } if (ok) return { x, y }; } return { x: D.land.x, y: D.land.y, no: true }; })());
    if (!T.no) { instPush(IM.cuTent, T.x, elevLow(T.x, T.y), T.y, 0, 0, 0, 1, 1, 1, 1, 0); for (let k = 0; k < 5; k++) instPush(IM.cuBox, T.x - 16 + k * 8, elevLow(T.x, T.y), T.y + 2, k * 0.1, 0, 0, 1, 1, 1, 1, 0); }
    CUU.saved.slice(0, 10).forEach((q, i) => castP(q.look, T.x - 20 + (i % 5) * 9, T.y - 10 + Math.floor(i / 5) * 9, -Math.PI / 2, 0, false, { act: Math.sin(G.t + q.w) > 0.4 ? 'wave' : null, emo: 'happy', scale: q.kid ? 0.66 : undefined })); }
}
function cuuMap(c, pos, S0, u, mini, mapHit) { for (const s of cuuSpots()) { const [x, y] = pos(s.x, s.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue; cuuIcon(c, x, y, (mini ? 0.7 : 1) * u); if (mapHit) mapHit(x, y, 12 * u, s.px !== undefined ? 'ĐIỂM CỨU TRỢ · chờ hàng' : 'MÁI NHÀ CÓ NGƯỜI KẸT · tới bằng ca nô'); } }
function cuuIcon(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#f7f4ee'; c.strokeStyle = '#d21a22'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#d21a22'; c.fillRect(-1.8, -5.5, 3.6, 11); c.fillRect(-5.5, -1.8, 11, 3.6); c.restore(); }
/* ---------- the rows of SỰ KIỆN ---------- */
function evMore() {
  const $i = id => document.getElementById(id), st = (id, row, on, txt) => { $i(id).textContent = on ? txt : ''; $i(row).classList.toggle('on', !!on); }, busy = !!G.mission || G.stars > 0 || ZG.on || HORDE.on || BRAWL.on || BLAST.on || TC.on || DP.on;
  $i('pParade').textContent = DBI.on ? 'DỪNG LỄ DUYỆT BINH' : 'XEM LỄ DUYỆT BINH'; $i('pParade').disabled = !DBI.on && busy; st('evParadeSt', 'evParade', DBI.on, 'ĐANG DIỄN RA');
  $i('pFlood').textContent = CUU.on ? 'BỎ CỨU TRỢ' : 'ĐI CỨU TRỢ BÃO LŨ'; $i('pFlood').disabled = !CUU.on && busy; st('evFloodSt', 'evFlood', CUU.on, 'ĐANG LÀM · CÒN ' + cuuSpots().length + ' ĐIỂM');
  evBig($i, st, busy); { const k = TVN.live.length && TVN.live[TVN.live.length - 1].k; st('evTroiSt', 'evTroi', !!k, k ? 'ĐANG CÓ ' + TVN_K[k].n.toUpperCase() : ''); thuData(); st('evThuSt', 'evThu', !!THU.on || !!THU.ask, THU.ask ? (thuWhy() ? thuWhy().toUpperCase() + ' · XONG LÀ TỚI NGAY' : 'ĐANG KÉO TỚI') : THU.on ? (THU.fly.length > 1 ? THU.fly.length + ' THẦN THÚ' : THU_K[THU.on.k].n.toUpperCase()) + ' ĐANG BAY QUA' : ''); }
  const E = SE.on; for (const [k, id] of [['cuoi', 'pCuoi'], ['truong', 'pTruong'], ['chay', 'pChay']]) $i(id).disabled = busy || DBI.on || !!E; st('evPhoSt', 'evPho', E, E ? 'ĐANG CÓ ' + SE_NAME[E.kind] : '');
}
function evMoreInit() {
  const on = (id, f) => document.getElementById(id).addEventListener('click', () => { sfxClick(); f(); });
  on('pTroi', () => { closePause(); tvnMenu(); }); on('pThu', () => { closePause(); thuCall('hoi'); }); on('pThu2', () => { closePause(); thuCall('rand'); });
  on('pTien', () => { closePause(); tnGo(); });
  on('pGt1', () => { closePause(); gtCall('pho'); });
  on('pGt2', () => { closePause(); gtCall('dao'); });
  on('pParade', () => { if (DBI.on) { prStop(true); evRefresh(); return; } closePause(); prStart(); });
  on('pFlood', () => { if (CUU.on) { closePause(); endMission(false, 'Cứu trợ dở dang'); return; } closePause(); if (!cuuStart()) toast('Bây giờ chưa đi cứu trợ được'); });
  for (const [k, id] of [['cuoi', 'pCuoi'], ['truong', 'pTruong'], ['chay', 'pChay']]) on(id, () => { closePause(); if (!seStart(k)) toast('Quanh đây không có chỗ. Anh vào phố trong thành phố rồi thử lại nhé!', 3.5); });
}
evMoreInit();
