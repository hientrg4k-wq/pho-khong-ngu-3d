'use strict';
/* =====================================================================
   CẢNH QUAY NHƯ PHIM và cốt truyện Hồi 5 · BIỂN ĐÊM (NV17–NV20, người dùng chọn: giai đoạn 4).
   Cảnh quay: cutPlay([cảnh...], xong): mỗi cảnh { e0, e1: máy quay từ → tới, t0, t1: điểm nhìn, d: giây,
   say: () => storySay(...) }; dải đen trên dưới, người chơi đứng yên và không mất máu, SPACE / chạm để bỏ qua.
   Camera: đầu updateCamera (3d-view.js) gọi cutCam khi CUT.on.
   Hồi 5: đèn lạ ngoài khơi → thùng mầm bệnh trên đảo nhỏ (NV17) → đuổi tàu (NV18) → sổ hàng ở cảng, tên
   Thiếu tá Phong (NV19) → trận cuối lúc bình minh (NV20). Lựa chọn: STORY.f.so ('luat' / 'dai'),
   STORY.f.phong ('toa' / 'dao').
   ===================================================================== */
const CUT = { on: false, L: [], k: 0, t: 0, cb: null, n: 0, el: null, hp: 0 };
function cutPlay(L, cb) {
  if (CUT.on) cutEnd(true);
  CUT.L = L; CUT.k = -1; CUT.cb = cb || null; CUT.on = true; CUT.n++; releaseInputs(); P.aiming = false; if (G.mission) G.mission.ring = G.mission.tgt = null;   // no markers in the picture
  if (!CUT.el) { const d = CUT.el = document.createElement('div'); d.id = 'cutBar'; d.innerHTML = '<i></i><i></i><button type="button"></button>'; document.body.appendChild(d); d.querySelector('button').addEventListener('click', () => cutEnd()); }
  CUT.el.querySelector('button').textContent = IN.touch ? 'BỎ QUA ▸' : 'SPACE: BỎ QUA ▸'; document.body.classList.add('cut'); cutNext();
}
function cutNext() {
  if (++CUT.k >= CUT.L.length) { cutEnd(); return; }
  const S = CUT.L[CUT.k]; CUT.t = 0; if (S.on) S.on(); if (S.say) S.say(); fadeFlash();
}
function cutEnd(silent) {
  if (!CUT.on) return; const L = CUT.L, k0 = CUT.k;
  CUT.on = false; document.body.classList.remove('cut'); fadeFlash(); CAM.userT = 0; CAM.fovY = 0.95; if (P.car) CAM.yaw = P.car.a;
  if (k0 < L.length) { STORY.subs.length = 0; STORY.sub = null; for (let k = Math.max(0, k0 + 1); k < L.length; k++) if (L[k].on) L[k].on(); }   // skipped: what the later shots set up still happens
  const cb = CUT.cb; CUT.cb = null; CUT.L = []; if (cb && !silent) cb();
}
function cutTick(dt) {
  if (!CUT.on) return;
  if (G.over || !P.active || G.state === 'title') { cutEnd(true); return; }
  releaseInputs(); P.vx = P.vy = 0; if (P.car) { P.car.hb = true; P.car.throttle = 0; P.car.vx *= Math.exp(-dt * 3); P.car.vy *= Math.exp(-dt * 3); }
  CUT.t += dt; const S = CUT.L[CUT.k]; if (!S) { cutEnd(); return; }
  // a shot lasts until its lines are said
  if (CUT.t >= S.d && ((!STORY.sub && !STORY.subs.length) || CUT.t > S.d + 14)) cutNext();
}
function cutCam(dt) {
  const S = CUT.L[CUT.k]; if (!S) return; const u = clamp(CUT.t / (S.d + 2.5), 0, 1), k = u * u * (3 - 2 * u), f = q => typeof q === 'function' ? q() : q, a = f(S.e0), b = f(S.e1 || S.e0), c = f(S.t0), d = f(S.t1 || S.t0), mix = (p, q) => p.map((v, i) => lerp(v, q[i], k));
  const e = mix(a, b), t = mix(c, d), g = seaD(e[0], e[2]) > 0 ? 0 : Math.max(0, groundZ(e[0], e[2]), elevTop(e[0], e[2])); if (e[1] < g + 5) e[1] = g + 5;
  cam.x = t[0]; cam.y = t[2]; CAM.eye = e; CAM.tgt = t; CAM.near = 1.5; CAM.fovY = S.fov || (VH > VW * 1.05 ? 1.1 : 0.75); CAM.dist = dist(e[0], e[2], t[0], t[2]);
}
// a place for the camera r away from (x, y), nothing solid between them; the angle nearest to a
function cutEye(x, y, r, h, a) {
  const z = Math.max(0, groundZ(x, y), elevTop(x, y));
  for (let k = 0; k < 16; k++) { const q = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4; let ok = true; for (let s = 10; s <= r + 6 && ok; s += 7) if (solidAt(x + Math.cos(q) * s, y + Math.sin(q) * s) || groundZ(x + Math.cos(q) * s, y + Math.sin(q) * s) > z + h) ok = false; if (ok) return [x + Math.cos(q) * r, z + h, y + Math.sin(q) * r, q]; }
  return [x + Math.cos(a) * r, z + h + 40, y + Math.sin(a) * r, a];
}
const cutAt = (x, y, h) => [x, Math.max(0, groundZ(x, y), elevTop(x, y)) + (h === undefined ? 14 : h), y];

/* ---------- the places of Hồi 5 ---------- */
const PHONG_LOOK = { shirt: '#4a5a3a', pants: '#2f3826', skin: '#c99a72', hair: '#8a8a86', hat: false, fem: false };
const S5 = { V: null, boats: [], fx: null };
// each mission's dock and islet: the shortest crossings, two different ones
function s5Places() {
  if (S5.V) return S5.V; const L = [];
  for (const D of BOAT.docks) if (!D.beach) for (const I of BOAT.isl) { const d = dist(D.x, D.y, I.x, I.y); let land = 0; for (let s = 0.08; s < 0.9; s += 0.04) if (seaD(lerp(D.x1, I.x, s), lerp(D.y1, I.y, s)) < 20) land++; L.push({ D, I, d: d + land * 900 }); }
  L.sort((a, b) => a.d - b.d); if (!L.length) return null;
  const A = L[0], B = L.find(q => q.D !== A.D && q.I !== A.I) || A; return S5.V = [A, B];
}
const s5Dock = k => { const V = s5Places(); return V ? { x: V[k].D.land.x, y: V[k].D.land.y, name: V[k].D.name.toLowerCase().replace('bến', 'bến tàu') } : null; };
// a boat waiting at the dock (the dock's own launch, or a new one)
function s5Boat(D) {
  const B = D.berth[0]; let v = vehicles.find(q => q.boat === 'cano' && !q.dead && dist(q.x, q.y, B.x, B.y) < 90 && q !== P.car);
  if (!v) v = boatMake('cano', B.x, B.y, B.a, { role: 'loose', color: '#f2f2ee' }); v.keep = true; STORY.cars.push(v); v.story = v.story || null; return v;
}
const s5OnBoat = () => !!(P.car && P.car.boat);
function s5Board(m, D) {
  const p = pPos(); m.obj = 'Lên <b>ca nô</b> ở cầu tàu'; const v = m.boat && vehicles.includes(m.boat) ? m.boat : (m.boat = s5Boat(D)); m.tgt = v; m.sub = s2M(p, v) + ' · ' + (IN.touch ? 'NÚT XE' : 'F') + ' ĐỂ LÊN';
  m.ring = null; return s5OnBoat();
}
// the smugglers on an islet's sand round the crate
function s5Crew(I, n) {
  const c = s3Crew(s3BU(), I.x, I.y, n); c.members.forEach((e, j) => { for (let t = 0; t < 30; t++) { const a = rr(0, TAU), r = 18 + t * 2.5, x = I.x + Math.cos(a) * r, y = I.y + Math.sin(a) * r; if (seaD(x, y) < -10 && !solidAt(x, y) && groundZ(x, y) < 40) { e.x = x; e.y = y; break; } } e.vx = e.vy = 0; }); return c;
}
// nobody chases into the sea; one who falls in crawls back
function s5Dry(I, cs) { for (const c of cs) for (const e of c.members) if (!gangBeaten(e) && (seaD(e.x, e.y) > -4 || dist(e.x, e.y, I.x, I.y) > 330)) { const d = dist(e.x, e.y, I.x, I.y) || 1; e.x += (I.x - e.x) / d * 6; e.y += (I.y - e.y) / d * 6; } }
// a boat that is only a picture on the water: { x, y, a, spd }
function s5Ship(kind, x, y, a, look, color) { const b = { boat: kind, d: MODEL_DEF[kind], x, y, a, w: 0, vf: 0, speed: 0, color: color || '#3a3f48', look, ez: BOAT_SEA, story: true }; S5.boats.push(b); return b; }
function s5Tick(dt) {
  cutTick(dt);
  if (S5.boats.length && !storyOn() && !CUT.on) S5.boats.length = 0;
  for (const b of S5.boats) boatSway(b, dt);
}
function drawStory5() {
  for (const b of S5.boats) if (inView(b.x, b.y, 60)) { drawBoat3(b, b.look, true); if (b.lamp) qPush(QB.billA, b.x, 24, b.y, 16 + 5 * Math.sin(G.t * 7), ...atCell(AT.soft), 0, 1, 1, 0.85, 0.45, 0.5 + 0.4 * Math.sin(G.t * 3)); }
  const m = G.mission; if (m && m.id === 'story' && m.crate && inView(m.crate.x, m.crate.y, 20)) for (let k = 0; k < 3; k++) { const x = m.crate.x + [0, 9, 4][k], y = m.crate.y + [0, 3, 9][k]; instPush(IM.btChest, x, groundZ(x, y), y, k * 0.9, 0, 0, 1.2, 1.1, 1.15, 1.2, 0); }
}

/* ---------- NV17 · Đèn lạ ngoài khơi ---------- */
function snv17Start(m) {
  const V = s5Places(); if (!V) return false; const { D, I } = V[0];
  Object.assign(m, { D, I, stage: 'board', crew: null, crate: null, boat: null });
  const lx = lerp(D.x1, I.x, 0.5), ly = lerp(D.y1, I.y, 0.5), out = Math.atan2(I.y - D.y1, I.x - D.x1), sh = s5Ship('thuyencau', lx, ly, out + 1.3, FISHER[0]); sh.lamp = true;
  cutPlay([
    { e0: [D.x1 - Math.cos(out) * 330, 150, D.y1 - Math.sin(out) * 330], e1: [D.x1 - Math.cos(out) * 60, 60, D.y1 - Math.sin(out) * 60], t0: [D.x1, 8, D.y1], t1: [lx, 8, ly], d: 5, say: () => storySay('', 'Một tháng sau trận cầu vịnh. Đảo yên bình. Rồi dân chài bắt đầu thấy đèn lạ ngoài khơi.', 5) },
    { e0: [lx + 120, 22, ly + 60], e1: [lx + 60, 16, ly + 90], t0: () => [sh.x, 6, sh.y], d: 4, say: () => { storySay('Bé Na (điện thoại)', 'Anh Minh! Em coi hải đồ rồi, đèn nhấp nháy ngay hòn đảo nhỏ. Tàu nào lại đậu chỗ đó giữa đêm?', 4.4); storySay('Chú Sáu (điện thoại)', 'Ra bến lấy ca nô đi con. Coi thử thôi, đừng gây sự.', 3); } },
  ], () => { S5.boats.length = 0; });
  return true;
}
function snv17Update(m, dt) {
  if (CUT.on) return; const p = pPos(), I = m.I;
  if (m.stage === 'board') { if (s5Board(m, m.D)) m.stage = 'sail'; return; }
  if (m.stage === 'sail') {
    m.obj = 'Lái ca nô ra <b>hòn đảo nhỏ</b> có đèn lạ'; m.tgt = I; m.sub = s2M(p, I); m.ring = { x: I.x, y: I.y, r: 120 };
    if (dist(p.x, p.y, I.x, I.y) > 520) return;
    m.stage = 'fight'; m.crate = { x: I.x + 12, y: I.y + 8 }; m.crew = s5Crew(I, 4); const e = cutEye(I.x, I.y, 70, 24, Math.atan2(p.y - I.y, p.x - I.x));
    cutPlay([{ e0: e.slice(0, 3), e1: [e[0] + 14, e[1] - 6, e[2] + 14], t0: cutAt(I.x, I.y, 10), d: 4, say: () => { storySay('Tên buôn lậu', 'Nhanh tay lên! Ông lớn dặn xong trước nửa đêm!', 3); storySay('Minh', 'Tàn quân Bạch Ưng. Lại là mấy cái thùng trắng đó.', 2.8); } }], () => gangProvoke(m.crew));
    return;
  }
  s5Dry(I, [m.crew]);
  const left = s3Left([m.crew]);
  if (m.stage === 'fight') { m.obj = 'Cập bờ, hạ <b>bọn buôn lậu</b> trên đảo'; m.sub = 'CÒN ' + left + ' TÊN'; m.tgt = m.crew.members.find(e => !gangBeaten(e)) || I; if (left <= 0) m.stage = 'crate'; else return; }
  m.obj = 'Mở <b>thùng hàng</b> trên bãi cát'; m.tgt = m.crate; m.ring = { x: m.crate.x, y: m.crate.y, r: 26 }; m.sub = s2M(p, m.crate);
  if (!P.car && dist(P.x, P.y, m.crate.x, m.crate.y) < 30) {
    storySay('Minh', 'Ngày đóng thùng… trước đêm đầu tiên cả tháng trời. Dịch này không phải tự nhiên mà có.', 4);
    storyWin(m, 'Tìm thấy thùng hàng bí mật ngoài đảo', 500000);
  }
}

/* ---------- NV18 · Đuổi tàu trong đêm ---------- */
function snv18Start(m) {
  const V = s5Places(); if (!V) return false; const { D } = V[0];
  Object.assign(m, { D, stage: 'board', boat: null, foe: null, hold: 0, lost: 0, need: 14 });
  storySay('Bác sĩ Hùng (điện thoại)', 'Minh, trong thùng là mầm bệnh, không phải thuốc. Có người nuôi nó từ trước khi dịch nổ ra!', 4);
  storySay('Bé Na (điện thoại)', 'Tàu của tụi nó vừa rời đảo, chạy men theo bờ. Đuổi kịp là bắt được!', 3.4);
  return true;
}
// along the shore at a steady distance out, round rocks and piers
function s5Flee(b, dt, spd) {
  const gx = seaD(b.x + 40, b.y) - seaD(b.x - 40, b.y), gy = seaD(b.x, b.y + 40) - seaD(b.x, b.y - 40), l = Math.hypot(gx, gy) || 1, D = seaD(b.x, b.y), want = clamp((380 - D) / 260, -1, 1), s = b.side;
  let a = Math.atan2(gx / l * s + gy / l * want, -gy / l * s + gx / l * want);
  const pr = q => boatHit(b.x + Math.cos(q) * 130, b.y + Math.sin(q) * 130, 34).pen; if (pr(b.a) > 0) a = b.a + (pr(b.a + 0.8) <= pr(b.a - 0.8) ? 0.9 : -0.9);
  b.w += (clamp(wrapAng(a - b.a) * 1.6, -1.1, 1.1) - b.w) * Math.min(1, dt * 3); b.a = wrapAng(b.a + b.w * dt); b.vf += (spd - b.vf) * Math.min(1, dt * 0.8); b.speed = b.vf;
  b.x += Math.cos(b.a) * b.vf * dt; b.y += Math.sin(b.a) * b.vf * dt; const h = boatHit(b.x, b.y, 14); if (h.pen > 0) { b.x += h.nx * h.pen; b.y += h.ny * h.pen; }
  if (b.vf > 80 && Math.random() < dt * 24) addPart('smoke', b.x - Math.cos(b.a) * 24, b.y - Math.sin(b.a) * 24, rr(-20, 20), rr(-20, 20), 0.6, rr(2, 4), { g: 245, grow: 8, z: BOAT_SEA + 2 });
}
function snv18Update(m, dt) {
  if (CUT.on) return; const p = pPos();
  if (m.stage === 'board') {
    if (!s5Board(m, m.D)) return;
    // it comes past out at sea, 700 off the pier's end
    const D = m.D; let x = D.x1 + D.dx * 420, y = D.y1 + D.dy * 420; for (let t = 0; t < 12 && boatHit(x, y, 60).pen > 0; t++) { x += D.dx * 60; y += D.dy * 60; }
    m.foe = s5Ship('cano', x, y, Math.atan2(D.dx, -D.dy), VINH_LOOK, '#22262e'); m.foe.side = 1; m.stage = 'chase'; storySay('Minh', 'Thấy rồi! Ca nô đen, không bật đèn!', 2.4); return;
  }
  const b = m.foe, d = dist(p.x, p.y, b.x, b.y);
  if (m.stage === 'chase') {
    const v = P.car, near = s5OnBoat() && d < 150;
    s5Flee(b, dt, near ? 285 : d < 500 ? 315 : d < 1000 ? 230 : 120);
    if (s5OnBoat() && d < 40) { const nx = (v.x - b.x) / (d || 1), ny = (v.y - b.y) / (d || 1); v.x += nx * (40 - d); v.y += ny * (40 - d); if (!m.bump || G.t > m.bump) { m.bump = G.t + 1; sfxThud(b.x, b.y); camShake(4); m.hold += 1.2; } }
    m.hold = near ? m.hold + dt : Math.max(0, m.hold - dt * 0.25); m.lost = d > 2600 ? m.lost + dt : 0; if (m.lost > 12) return storyFail(m, 'Ca nô đen đã mất dạng ngoài khơi');
    m.obj = s5OnBoat() ? 'Áp sát <b>ca nô đen</b>, giữ thật gần' : 'Lên lại <b>ca nô</b> rồi đuổi theo'; m.tgt = b; m.ring = null; m.sub = near ? 'ĐANG ÉP TÀU ' + Math.min(100, Math.round(m.hold / m.need * 100)) + '%' : 'CÁCH ' + s2M(p, b) + ' · ĐÃ ÉP ' + Math.round(m.hold / m.need * 100) + '%';
    if (m.hold < m.need) return;
    m.stage = 'stop'; const a = Math.atan2(p.y - b.y, p.x - b.x); b.vf = b.speed = 0;
    cutPlay([{ e0: [b.x + Math.cos(a + 0.8) * 70, 24, b.y + Math.sin(a + 0.8) * 70], e1: [b.x + Math.cos(a + 0.3) * 48, 14, b.y + Math.sin(a + 0.3) * 48], t0: [b.x, 4, b.y], d: 5, say: () => { storySay('Tên buôn lậu', 'Đừng đánh! Tụi tui chỉ chở thuê thôi! Sổ hàng để ở kho cảng, ông lớn giữ!', 4); storySay('Minh', 'Ông lớn là ai?', 1.8); storySay('Tên buôn lậu', 'Không ai được nói tên. Anh tự đọc đi.', 2.6); } }], () => storyWin(m, 'Bắt được tàu chở mầm bệnh', 600000));
  }
}

/* ---------- NV19 · Sổ hàng ở cảng ---------- */
function snv19Start(m) {
  const at = STORY.leadAt || STORY_AT[19](); if (!at) return false; const M = { x: at.x, y: at.y };
  const f = freeSpotNear(M.x, M.y, 60, 170, false) || M;
  Object.assign(m, { M: { x: f.x, y: f.y }, stage: 'go', crews: [], wave: false, t: 0 });
  for (let k = 0; k < 2; k++) m.crews.push(s3Crew(s3BU(), f.x + (k ? 50 : -30), f.y + (k ? -30 : 40), k ? 3 : 4));
  s3Named(m.crews[0], 'Sói Bạc', VINH_LOOK, 520, 'shotgun');
  storySay('Đại úy Khánh (điện thoại)', 'Minh, kho cảng đó tôi xin khám ba lần đều bị cấp trên gạt đi. Anh vào trước, tôi tới sau.', 4);
  return true;
}
function snv19Update(m, dt) {
  if (CUT.on) return; const p = pPos(), M = m.M;
  if (dist(p.x, p.y, M.x, M.y) > 1500) return storyFail(m, 'Anh rời khỏi cảng, sổ hàng bị đốt mất');
  const left = s3Left(m.crews);
  if (m.stage === 'go') {
    m.obj = 'Hạ <b>Bạch Ưng</b> canh sổ hàng'; m.tgt = M; m.sub = s2M(p, M); m.ring = { x: M.x, y: M.y, r: 60 };
    if (dist(p.x, p.y, M.x, M.y) < 260) { m.stage = 'fight'; m.ring = null; for (const c of m.crews) gangProvoke(c); storySay('Sói Bạc', 'Lại là thằng taxi! Đốt sổ đi, tao giữ chân nó!', 2.6); }
    return;
  }
  if (m.stage === 'fight') {
    m.t += dt; m.obj = 'Hạ <b>Bạch Ưng</b> canh sổ hàng'; m.sub = 'CÒN ' + left + ' TÊN'; let e = null, ed = 1e18; for (const c of m.crews) for (const q of c.members) if (!gangBeaten(q)) { const d = dist2(q.x, q.y, p.x, p.y); if (d < ed) { ed = d; e = q; } } m.tgt = e || M;
    if (!m.wave && (left <= 3 || m.t > 40)) { m.wave = true; m.crews.push(s3Backup(s3BU(), M.x, M.y, true)); storySay('Minh', 'Còn thêm xe nữa à? Tới luôn đi.', 2.2); return; }
    if (left > 0 && !(m.t > 150 && e && ed > 700 * 700)) return; m.stage = 'book';
  }
  if (m.stage === 'book') {
    m.obj = 'Lấy <b>cuốn sổ hàng</b>'; m.tgt = M; m.ring = { x: M.x, y: M.y, r: 30 }; m.sub = s2M(p, M);
    if (P.car || dist(P.x, P.y, M.x, M.y) > 34) return;
    m.stage = 'read'; const s = freeSpotNear(P.x, P.y, 16, 40, false) || { x: P.x + 20, y: P.y }, K = storyActor('Đại úy Khánh', KHANH5(), s.x, s.y, { hp: 600, max: 600, post: { x: s.x, y: s.y, a: Math.atan2(P.y - s.y, P.x - s.x) } }); K.a = Math.atan2(P.y - s.y, P.x - s.x); P.a = K.a + Math.PI;
    const mx = (P.x + s.x) / 2, my = (P.y + s.y) / 2, a0 = Math.atan2(s.y - P.y, s.x - P.x) + Math.PI / 2, e1 = cutEye(mx, my, 40, 17, a0), e2 = cutEye(P.x, P.y, 26, 16, a0 + 0.7);
    cutPlay([
      { e0: e2.slice(0, 3), t0: cutAt(P.x, P.y, 13), d: 4, say: () => storySay('Minh', 'Người nhận hàng… Phong. Thiếu tá Phong, Vành Đai Đỏ.', 3.6) },
      { e0: e1.slice(0, 3), e1: [e1[0] * 0.8 + mx * 0.2, e1[1] - 2, e1[2] * 0.8 + my * 0.2], t0: cutAt(mx, my, 13), d: 5, say: () => { storySay('Đại úy Khánh', 'Chính ông ta ra lệnh phong tỏa. Rồi suýt ném bom cả thành phố, để xoá dấu vết.', 4); storySay('Minh', 'Ông ta nuôi mầm bệnh. Rồi bắt cả đảo trả giá.', 3); } },
    ], () => storyChoice('CUỐN SỔ HÀNG', 'Bằng chứng nằm trong tay anh. Anh làm gì?', ['ĐƯA CHO ĐẠI ÚY KHÁNH · công an bao vây, Phong ít người hơn', 'ĐỌC LÊN ĐÀI · cả đảo cùng nghe, dân chài kéo ra giúp'], i => {
      STORY.f.so = i === 0 ? 'luat' : 'dai'; storySave();
      if (i === 0) storySay('Đại úy Khánh', 'Tôi ký lệnh bắt ngay trong đêm. Lần này không ai gạt được nữa.', 3.2); else storySay('Minh', 'Đây là Minh, lái taxi. Tôi đọc cho cả đảo nghe cái này.', 3);
      storyWin(m, 'Lấy được cuốn sổ hàng của Phong', 700000);
    }));
  }
}
const KHANH5 = () => ({ shirt: '#5f7a52', pants: '#3a4a34', skin: '#c99a72', hair: '#1c1a18', hat: true, fem: false });

/* ---------- NV20 · Bình minh trên biển ---------- */
function snv20Start(m) {
  const V = s5Places(); if (!V) return false; const { D, I } = V[1];
  Object.assign(m, { D, I, stage: 'board', boat: null, crews: [], phong: null, surr: false, crate: null });
  const out = Math.atan2(I.y - D.y1, I.x - D.x1), sh = s5Ship('cano', D.x1 + Math.cos(out) * 260, D.y1 + Math.sin(out) * 260, out, PHONG_LOOK, '#3d4a34');
  cutPlay([
    { on: () => { sh.go = 1; }, e0: [D.x1 - Math.cos(out) * 50 + 20, 26, D.y1 - Math.sin(out) * 50], e1: [D.x1, 20, D.y1], t0: () => [sh.x, 4, sh.y], d: 6, say: () => { storySay('Bé Na (bộ đàm)', 'Ông Phong cướp ca nô rồi! Ổng chạy ra đảo nhỏ, có tàu ngoài khơi tới đón!', 3.8); storySay('Thiếu tá Phong (đài)', 'Cuốn sổ đó không cứu được ai đâu, Minh. Tôi chỉ dọn dẹp cái thành phố này thôi.', 4.2); } },
  ], () => { S5.boats.length = 0; });
  m.ship = sh; return true;
}
function snv20Update(m, dt) {
  if (CUT.on) { const b = m.ship; if (b && S5.boats.includes(b) && b.go) { b.vf = b.speed = 190; b.x += Math.cos(b.a) * b.vf * dt; b.y += Math.sin(b.a) * b.vf * dt; } return; }
  const p = pPos(), I = m.I, law = STORY.f.so === 'luat';
  if (m.stage === 'board') { if (s5Board(m, m.D)) { m.stage = 'sail'; storySay('Minh', 'Trời sắp sáng rồi. Lần này ông không còn chỗ nào để phong tỏa nữa.', 3.2); } return; }
  if (m.stage === 'sail') {
    m.obj = 'Đuổi <b>Thiếu tá Phong</b> ra đảo nhỏ'; m.tgt = I; m.sub = s2M(p, I); m.ring = { x: I.x, y: I.y, r: 120 };
    if (dist(p.x, p.y, I.x, I.y) > 560) return;
    m.stage = 'fight'; m.ring = null; m.crate = { x: I.x + 14, y: I.y - 6 };
    m.crews.push(s5Crew(I, law ? 4 : 5)); if (!law) m.crews.push(s5Crew(I, 2)); m.phong = s3Named(m.crews[0], 'Thiếu tá Phong', PHONG_LOOK, law ? 1000 : 1200, 'rifle');
    const sgn = Math.atan2(p.y - I.y, p.x - I.x), e = cutEye(m.phong.x, m.phong.y, 44, 17, sgn);
    // the friends the player made come in boats
    for (let k = 0; k < 4; k++) { const a = sgn + 1.2 + k * 0.55; for (let r = 260; r < 900; r += 40) { const x = I.x + Math.cos(a) * r, y = I.y + Math.sin(a) * r; if (boatHit(x, y, 40).pen > 0) continue; const b = s5Ship(law ? 'cano' : 'thuyencau', x, y, a + Math.PI, law ? KHANH5() : FISHER[k % 2], law ? '#1f5fb0' : null); b.lamp = true; break; } }
    cutPlay([
      { e0: e.slice(0, 3), t0: () => cutAt(m.phong.x, m.phong.y, 13), d: 4, say: () => storySay('Thiếu tá Phong', 'Một thằng lái taxi. Cả đời tôi tính mọi thứ, chỉ không tính tới anh.', 3.8) },
      { e0: [I.x + Math.cos(sgn + 1.9) * 210, 90, I.y + Math.sin(sgn + 1.9) * 210], e1: [I.x + Math.cos(sgn + 1.4) * 260, 70, I.y + Math.sin(sgn + 1.4) * 260], t0: [I.x, 6, I.y], d: 4, say: () => { if (law) storySay('Đại úy Khánh (bộ đàm)', 'Công an đã vây quanh đảo. Phong hết đường chạy rồi, Minh!', 3.2); else storySay('Anh Tư (bộ đàm)', 'Dân chài nghe đài kéo ra hết rồi nè Minh! Không tàu nào lọt được đâu!', 3.4); } },
    ], () => { for (const c of m.crews) gangProvoke(c); });
    return;
  }
  const F = m.phong, others = s3Left(m.crews) - (gangBeaten(F) ? 0 : 1); if (m.stage === 'fight') s5Dry(I, m.crews);
  if (m.stage === 'fight') {
    if (!m.surr && s3Surrender(F, 0.25, 'Dừng lại… tôi đầu hàng.')) { m.surr = true; storySay('Thiếu tá Phong', 'Đủ rồi. Bắn tôi thì cũng chỉ là thêm một cái tên trong sổ.', 3.2); }
    m.obj = m.surr ? 'Dọn nốt <b>lính của Phong</b>' : 'Hạ <b>Thiếu tá Phong</b>'; m.tgt = gangBeaten(F) ? I : F; m.sub = 'CÒN ' + Math.max(0, others) + ' TÊN · PHONG ' + Math.max(0, Math.round(100 * F.hp / F.max)) + '%';
    if (dist(p.x, p.y, I.x, I.y) > 2400) return storyFail(m, 'Anh bỏ đi, tàu ngoài khơi đón Phong mất rồi');
    if (others > 0) return;
    if (!m.surr) { STORY.f.phong = 'dao'; storySave(); m.stage = 'end'; return s5Dawn(m); }
    m.stage = 'choose';
    storyChoice('THIẾU TÁ PHONG', 'Người gây ra tất cả quỳ trên bãi cát. Anh làm gì?', ['ĐƯA VỀ ĐẤT LIỀN RA TÒA · cả đảo cần nghe sự thật', 'BỎ LẠI TRÊN ĐẢO · không thuyền, không ai tới đón'], i => {
      STORY.f.phong = i === 0 ? 'toa' : 'dao'; storySave();
      if (i === 0) storySay('Minh', 'Lên thuyền. Ông sẽ kể lại từ đầu, trước mặt mọi người.', 3); else storySay('Minh', 'Ông thích phong tỏa mà. Cả hòn đảo này là của ông đó.', 3);
      m.stage = 'end'; s5Dawn(m);
    });
  }
}
// the last scene: the sun comes up over the sea
function s5Dawn(m) {
  const I = m.I, a = Math.atan2(m.D.y1 - I.y, m.D.x1 - I.x), B = s5Ship('cano', I.x + Math.cos(a) * 420, I.y + Math.sin(a) * 420, a, P.look, '#f2f2ee'); m.tgt = null; m.obj = ''; m.sub = '';
  STORY.ck = { a: G.clockLock, d: 80, t: 0, b: (G.clockLock + 80) % 1440 };
  cutPlay([
    { e0: [I.x, 130, I.y], e1: [I.x + Math.cos(a) * 160, 90, I.y + Math.sin(a) * 160], t0: () => [B.x, 4, B.y], d: 6, say: () => { storySay('Thảo (điện thoại)', 'Anh Minh, trời sáng rồi. Cả bến tàu đang đứng chờ anh kìa.', 3.4); storySay('Bé Na (điện thoại)', 'Lần sau cho em lái ca nô nha!', 2.4); } },
    { e0: () => [B.x + 80, 26, B.y + 60], e1: () => [B.x + 46, 12, B.y + 40], t0: () => [B.x, 6, B.y], d: 5, say: () => { storySay('Chú Sáu (điện thoại)', 'Về đi con. Chú pha trà rồi.', 2.6); storySay('Minh', 'Dạ. Cuốc cuối cùng của đêm nay, về nhà.', 3); } },
  ], () => { S5.boats.length = 0; storyWin(m, STORY.f.phong === 'toa' ? 'Thiếu tá Phong ra tòa' : 'Phong bị bỏ lại trên đảo', 2500000); });
}
function storyFinale5() {
  const F = STORY.f, good = F.phong === 'toa'; STORY.endT = 3;
  STORY.endBig = good ? ['HẾT TRUYỆN · BÌNH MINH TRÊN BIỂN', 'Cả đảo nghe sự thật. Vành Đai Đỏ được gỡ mãi mãi, và chiếc taxi của Minh lại sáng đèn.'] : ['HẾT TRUYỆN · HÒN ĐẢO CỦA PHONG', 'Không ai nhắc lại cái tên đó nữa. Chỉ có một đốm lửa nhỏ ngoài khơi mỗi đêm.'];
}
STORY_ACT_END[20] = storyFinale5;
STORY_ACTS.push('HỒI 5 · BIỂN ĐÊM');
Object.assign(STORY_AT, {
  17: () => s5Dock(0), 18: () => s5Dock(0), 20: () => s5Dock(1),
  19: () => { const port = EREGIONS.find(r => r.type === 'port'); if (!port) return null; const s = roadSpot(port.cx, port.cy, 0, 700, 'taxi', false) || roadSpot(port.cx, port.cy, 0, 1500, 'taxi', false); return s ? { x: s.x, y: s.y, name: 'kho hàng ở cảng' } : null; },
});
STORY_NV.push(
  { name: 'ĐÈN LẠ NGOÀI KHƠI', line: 'Lái ca nô ra hòn đảo nhỏ xem ai đang bốc hàng giữa đêm.', text: 'Hồi 5, một tháng sau trận cầu vịnh. Dân chài thấy đèn lạ ngoài khơi. Ra bến lấy ca nô, tới hòn đảo nhỏ, hạ bọn buôn lậu và mở thùng hàng.', start: snv17Start, update: snv17Update, clock: 20, rain: 0, act: 'HỒI 5 · BIỂN ĐÊM' },
  { name: 'ĐUỔI TÀU TRONG ĐÊM', line: 'Ca nô đen chở mầm bệnh chạy men bờ. Áp sát, ép nó dừng.', text: 'Trong thùng là mầm bệnh. Lái ca nô đuổi theo chiếc ca nô đen chạy vòng quanh đảo, giữ thật gần cho tới khi nó phải dừng máy.', start: snv18Start, update: snv18Update, clock: 23, rain: 0 },
  { name: 'SỔ HÀNG Ở CẢNG', line: 'Đánh vào kho cảng, lấy cuốn sổ ghi tên người đứng sau.', text: 'Sổ hàng nằm ở kho cảng, Sói Bạc canh giữ. Lấy được sổ thì biết ai gây ra dịch: đưa cho Đại úy Khánh hay đọc lên đài cho cả đảo nghe.', start: snv19Start, update: snv19Update, clock: 1, rain: 0.2 },
  { name: 'BÌNH MINH TRÊN BIỂN', line: 'Thiếu tá Phong trốn ra đảo nhỏ. Kết thúc mọi chuyện trước khi trời sáng.', text: 'Phong cướp ca nô trốn ra đảo chờ tàu ngoài khơi. Đuổi theo, đánh trận cuối trên bãi cát. Những người anh chọn ở nhiệm vụ trước sẽ tới giúp.', start: snv20Start, update: snv20Update, clock: 4.5, rain: 0 },
);
