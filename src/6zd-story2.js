'use strict';
/* Cốt truyện Hồi 2 và Hồi 3 (NV5–NV12, theo COT-TRUYEN.md, trải khắp bản đồ đảo): pushed onto
   STORY_NV of 6y-story.js, so the story screen, the chain (one mission starts the next), the
   subtitles, the people/zombies/cars of the story and the clean-up are the same as Hồi 1.
   Choices kept in STORY.f (localStorage 'pkn-story2'): ally gang, Tùng spared, Bé Na with us. */

const NA_LOOK = CONTACTS.find(c => c.id === 'dua').look;
const KHANH_LOOK = { shirt: '#24406e', pants: '#1a2236', skin: '#d8ab82', hair: '#111', hat: false, fem: false };
const TUNG_LOOK = { shirt: '#ff2fb0', pants: '#1b1b22', skin: '#e0b48c', hair: '#f2cf3a', hair2: '#ff3b6b', emo: 2, rpn: 'tuan', hat: false, fem: false };
const pPos = () => P.car || P;

/* ---------- helpers of Hồi 2–3 ---------- */
// a lane spot on any road of the island near a point (roadSpot leaves out the roads outside the city)
function s2Spot(x, y, kind, r) {
  for (const R of [r || 400, (r || 400) * 3]) {
    const cand = edges.filter(e => { if (e.noTraffic || e.bridge || e.rb) return false; const A = nodes[e.a], B = nodes[e.b]; return A && B && dist((A.x + B.x) / 2, (A.y + B.y) / 2, x, y) < R; });
    for (let t = 0; t < 40 && cand.length; t++) {
      const e = pick(cand), A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / L, dy = (B.y - A.y) / L, u = rr(0.3, 0.7), off = kind === 'moto' ? 30 : LANE;
      const sx = A.x + (B.x - A.x) * u - dy * off, sy = A.y + (B.y - A.y) * u + dx * off;
      if (anyVehicleNear(sx, sy, 50) || solidAt(sx, sy) || (t < 20 && inView(sx, sy, 90) && dist(sx, sy, P.x, P.y) < 120)) continue;
      return { x: sx, y: sy, a: Math.atan2(dy, dx) };
    }
  }
  return null;
}
function s2Car(type, x, y, o, r) { const s = s2Spot(x, y, type, r); return s ? storyCar(type, s.x, s.y, s.a, o || {}) : null; }
// the base (the garage): the player put there when far away
function s2Base() { const g = STORY_GARA, p = pPos(); if (dist(p.x, p.y, g.x, g.y) > 400) storyPlace(g.x + Math.cos(g.a) * 30, g.y + Math.sin(g.a) * 30, g.a); }
// the reinforced SUV of NV5 (any car before it) at the garage
function s2Ride() {
  const g = STORY_GARA, v = s2Car('sedan', g.x, g.y, { model: 'suv_lx', color: '#3b4a3a' }, 300); if (!v) return null;
  v.hp = v.maxHp = STORY.done >= 5 ? 1100 : 600; return v;
}
function s2Sau() {
  const g = STORY_GARA, x = g.x + Math.cos(g.a) * 14, y = g.y + Math.sin(g.a) * 14;
  const e = storyActor('Chú Sáu', SAU_LOOK, x, y, { hp: 420, max: 420, inf: true, post: { x, y, a: g.a } }); allyGive(e, 'shotgun'); e.inf = true; return e;
}
// zombies at a crossing r0–r1 from a point, anywhere on the map, out of sight
function s2Z(cx, cy, r0, r1, kinds, seen) {
  const c = [];
  for (const n of nodes) { if (!n.nb.length) continue; const d = dist(n.x, n.y, cx, cy); if (d > r0 && d < r1 && (seen || !inView(n.x, n.y, 60))) c.push(n); }
  if (!c.length) return 0;
  const n = pick(c); for (const k of kinds) storyZombie(n.x, n.y, k);
  return kinds.length;
}
// a herd standing on the road at a point (seen or not)
function s2Herd(x, y, n, tanks) { for (let k = 0; k < n; k++) { const z = storyZombie(x + rr(-40, 40), y + rr(-40, 40), k < (tanks || 0) ? 'tank' : k % 3 ? 'walker' : 'runner'); z.roam = true; } }
// the big one (the King's body, no roars: kingThink is not run without z.king)
function s2King(x, y, hp) { const z = storyZombie(x, y, 'king'); z.hp = z.max = hp; z.zv = 3; z.look = KING_LOOK(); z.s2king = true; return z; }
function s2Arrive(v, T, r, slow) { const c = P.car; return !!c && (!v || c === v) && dist(c.x, c.y, T.x, T.y) < r && Math.abs(c.vf || 0) < (slow || 60); }
const s2Lost = v => !v || !vehicles.includes(v) || v.dead;
const s2M = (a, b) => Math.round(dist(a.x, a.y, b.x, b.y) * 0.1) + ' M';
// a story person walking along behind the player
function s2Follow(e, k) {
  const p = pPos(), a = (P.car ? P.car.a : P.a) + Math.PI + (k - 1) * 0.7, x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 34;
  if (!e.post) e.post = { x, y, a: 0 };
  if (dist(e.post.x, e.post.y, x, y) > 26 && !solidAt(x, y)) { e.post.x = x; e.post.y = y; e.post.a = P.a; }
}
function s2Crew(c) { if (c) STORY.crews.push(c); return c; }
const s2CrewDown = c => !c || c.members.every(gangBeaten);
// a story car driven by the AI (goto T, through via)
function s2Ai(v, T, via, vmax, wait) { v.driver = 'ai'; v.ai = { kind: 'goto', T: { x: T.x, y: T.y, near: 90 }, via: via || [], aggr: 0.9, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0, waitT: wait || 0, vmax }; }
// a wave fight round a point (like NV2): returns true once the last wave is down
function s2Waves(m, dt, cx, cy, waves, r0, r1, city) {
  const W = m.w || (m.w = { k: -1, q: [], t: 0, br: 4, dir: rr(0, TAU) });
  const alive = storyZAlive();
  if (W.k < 0 || (!W.q.length && alive === 0)) {
    if (W.k >= waves.length - 1) return true;
    W.br -= dt; m.sub = 'ĐỢT ' + (W.k + 2) + '/' + waves.length + ' SAU ' + Math.max(0, Math.ceil(W.br)) + ' GIÂY';
    if (W.br > 0) return false;
    W.k++; W.q = waves[W.k].slice(); W.t = 0; W.dir = rr(0, TAU); W.br = 7;
  }
  W.t -= dt;
  if (W.q.length && W.t <= 0) { W.t = 1.3; const ks = W.q.splice(0, Math.min(3, W.q.length)); if (!(city && storyZGroup(cx, cy, r0, r1, ks, W.dir)) && !s2Z(cx, cy, r0, r1 * 1.6, ks) && !s2Z(cx, cy, r0, r1, ks, true)) W.q.unshift(...ks); }
  m.sub = 'ĐỢT ' + (W.k + 1) + '/' + waves.length + ' · CÒN ' + (alive + W.q.length) + ' ZOMBIE';
  return false;
}

/* ---------- a choice (NV8: the gang, NV9: Tùng) ---------- */
const SCHOICE = { cb: null };
function storyChoice(title, sub, opts, cb) {
  SCHOICE.cb = cb; G.state = 'choice'; releaseInputs();
  document.getElementById('choiceT').textContent = title; document.getElementById('choiceS').textContent = sub;
  const L = document.getElementById('choiceList'); L.innerHTML = '';
  opts.forEach((o, i) => {
    const b = document.createElement('button'); b.className = 'btn' + (i ? '' : ' zom'); b.textContent = (i + 1) + ' · ' + o;
    b.addEventListener('click', () => storyChoose(i)); L.appendChild(b);
  });
  showScreen('choiceScreen', true);
  if (!IN.touch) L.firstChild.focus();
}
function storyChoose(i) {
  if (!SCHOICE.cb) return;
  const cb = SCHOICE.cb; SCHOICE.cb = null;
  showScreen('choiceScreen', false); if (G.state === 'choice') { G.state = 'play'; relock(); }
  sfxClick(); cb(i);
}
document.addEventListener('keydown', e => { if (G.state === 'choice' && /^[1-9]$/.test(e.key) && document.querySelectorAll('#choiceList button')[+e.key - 1]) storyChoose(+e.key - 1); });

/* ---------- NV5 · Nghĩa địa xe ---------- */
function snv5Start(m) {
  const mall = EREGIONS.find(r => r.type === 'mall'); if (!mall) return false;
  s2Base(); s2Sau();
  Object.assign(m, { mall: { x: mall.cx, y: mall.cy }, stage: 'go', car: null, wire: 0, zT: 0 });
  m.obj = 'Tới <b>bãi xe siêu thị</b> khu đông'; m.tgt = m.mall;
  storySay('', 'Ba tuần sau. Trời lạnh, sương mù, mưa phùn. Ban ngày đi lục đồ, ban đêm trốn zombie.', 4.5);
  storySay('Chú Sáu', 'Xe con không chở nổi ai. Bãi xe siêu thị phía đông còn mấy chiếc SUV gầm cao.', 3.6);
  storySay('Chú Sáu', 'Không có chìa thì nối dây. Ngồi yên trong xe chừng tám giây, đừng để tụi nó lôi ra.', 3.8);
  return true;
}
function snv5Update(m, dt) {
  const p = pPos();
  if (m.stage === 'go') {
    m.sub = s2M(p, m.mall);
    if (dist(p.x, p.y, m.mall.x, m.mall.y) < 650) {
      const v = s2Car('sedan', m.mall.x, m.mall.y, { model: 'suv_lx', color: '#3b4a3a' }, 300); if (!v) return;
      v.hp = v.maxHp = 600; m.car = v; m.stage = 'find';
      for (let k = 0; k < 5; k++) { const z = storyZombie(v.x + rr(-110, 110), v.y + rr(-110, 110), k ? 'walker' : 'runner'); z.roam = true; if (solidAt(z.x, z.y)) { z.x = v.x + rr(-30, 30); z.y = v.y + rr(-30, 30); } }
      storySay('Minh', 'Bãi xe thành nghĩa địa rồi… Có một chiếc SUV còn nguyên.', 3);
    }
    return;
  }
  const v = m.car; if (s2Lost(v)) return storyFail(m, 'Chiếc SUV bị phá hỏng');
  if (m.stage === 'find') {
    m.obj = 'Vào <b>chiếc SUV</b> trong bãi'; m.tgt = v; m.sub = '';
    if (P.car === v) { m.stage = 'wire'; m.wx = v.x; m.wy = v.y; storySay('Minh', 'Dây đỏ… dây vàng… nhanh lên nào.', 2.4); }
    return;
  }
  if (m.stage === 'wire') {
    if (P.car !== v) { m.obj = 'Vào lại <b>SUV</b> để nối dây'; m.tgt = v; return; }
    v.x = m.wx; v.y = m.wy; v.vx = v.vy = 0; v.vf = 0; v.speed = 0;   // the engine is dead until the wires meet
    m.wire += dt; m.zT -= dt;
    if (m.zT <= 0) { m.zT = 3.5; s2Z(v.x, v.y, 250, 600, ['walker', 'walker', 'runner']); }
    m.obj = 'Nối dây <b>khởi động</b>, zombie đang đập cửa'; m.sub = 'NỐI DÂY ' + Math.min(100, Math.round(100 * m.wire / 8)) + '%';
    if (m.wire >= 8) { m.stage = 'back'; sfxPickup(); storySay('Minh', 'Nổ máy rồi! Về thôi!', 2); }
    return;
  }
  m.obj = P.car === v ? 'Lái SUV về <b>gara</b>' : 'Quay lại <b>SUV</b>'; m.tgt = P.car === v ? STORY_GARA : v; m.sub = s2M(v, STORY_GARA);
  if (s2Arrive(v, STORY_GARA, 120, 50)) {
    storySay('Chú Sáu', 'Xe tốt. Để chú hàn thêm lưới thép, bọc tôn hai bên. Giờ nó là xe tăng của mình.', 3.8);
    storyWin(m, 'Có SUV gia cố cho căn cứ', 250000);
    v.hp = v.maxHp = 1100; v.keep = true; v.owned = true;
  }
}

/* ---------- NV6 · Bé Na (race on the cross-island road) ---------- */
function snv6Start(m) {
  if (BROAD.length < 30) return false;
  const i0 = 12, i1 = Math.min(BROAD.length - 2, 52), A = BROAD[i0], B = BROAD[i0 + 1], a = Math.atan2(B.y - A.y, B.x - A.x), nx = -Math.sin(a), ny = Math.cos(a);
  { const p = pPos(); if (dist(p.x, p.y, A.x, A.y) > 300) storyPlace(A.x, A.y, a); }   // (no cut when the player drove there)
  const v = storyCar('sport', A.x + nx * 14, A.y + ny * 14, a, { model: 'sport_f8', color: '#c8202a' });
  const n = storyCar('sport', A.x - nx * 14, A.y - ny * 14, a, { model: 'sport_sv', color: '#ff4f8b', role: 'gangcar', driver: 'ai' });
  if (!v || !n) return false;
  if (P.car && P.car !== v) exitCar(true);
  enterCar(v); n.story.push(NA_LOOK); n.hp = n.maxHp = 900;
  const cps = []; for (let k = i0 + 5; k <= i1; k += 5) cps.push({ x: BROAD[k].x, y: BROAD[k].y });
  s2Ai(n, cps[cps.length - 1], cps.slice(), n.d.max * 0.78, 1e9);
  Object.assign(m, { car: v, na: n, cps, k: 0, cd: 4, stage: 'cd', herds: 0, start: { x: A.x, y: A.y, a } });
  m.obj = 'Đua với <b>Bé Na</b> qua cung đường xuyên miền'; m.tgt = cps[0];
  storySay('', 'Đèo tuyết, cung đường xuyên miền. Bé Na, tay đua đêm, hẹn anh ở đây.', 3.6);
  storySay('Bé Na', 'Nghe nói anh lái giỏi? Thắng em thì em theo anh. Thua thì giao xe đây!', 3.6);
  storySay('Bé Na', 'Từ đèo tuyết xuống tới cồn cát. Coi chừng zombie trên đường nha!', 3.2);
  return true;
}
function snv6Update(m, dt) {
  const v = m.car, n = m.na;
  if (s2Lost(n)) return storyFail(m, 'Xe Bé Na nổ tung, cuộc đua hủy');
  if (m.stage === 'cd') {
    m.cd -= dt; m.sub = 'XUẤT PHÁT SAU ' + Math.max(1, Math.ceil(m.cd));
    for (const c of [v, n]) if (!s2Lost(c)) { c.vx = c.vy = 0; c.vf = c.speed = 0; }
    if (m.cd <= 0) { m.stage = 'race'; n.ai.waitT = 0; bigMsg('XUẤT PHÁT!', '', 'good', 1.2); sfxStart(); }
    return;
  }
  const c = P.car;
  if (!c) { m.obj = 'Lên <b>xe</b>, cuộc đua đang chạy'; m.tgt = s2Lost(v) ? m.cps[m.k] : v; } else { m.obj = 'Qua mốc <b>' + (m.k + 1) + '/' + m.cps.length + '</b> trước Bé Na'; m.tgt = m.cps[m.k]; }
  if (c && dist(c.x, c.y, m.cps[m.k].x, m.cps[m.k].y) < 120) {
    m.k++; sfxPickup();
    if (m.k >= m.cps.length) {
      STORY.f.na = true; storySave();
      storySay('Bé Na', 'Được! Em chịu anh. Từ giờ em theo đội anh, lái xe cho cả nhóm.', 3.4);
      return storyWin(m, 'Thắng Bé Na · cô ấy vào đội', 300000);
    }
    if ((m.k === 2 || m.k === 5) && m.cps[m.k + 1]) { const q = m.cps[m.k + 1]; s2Herd(q.x, q.y, 6, m.k === 5 ? 1 : 0); storySay('Bé Na', m.k === 2 ? 'Zombie trên đường kìa! Lách đi!' : 'Con to quá! Đừng đâm thẳng!', 2.2); }
  }
  const naK = m.cps.length - n.ai.via.length;
  if (n.ai.arrived && !n.ai.via.length && dist(n.x, n.y, m.cps[m.cps.length - 1].x, m.cps[m.cps.length - 1].y) < 160) return storyFail(m, 'Bé Na về đích trước');
  const lead = m.k > naK || (m.k === naK && c && dist(c.x, c.y, m.cps[m.k].x, m.cps[m.k].y) < dist(n.x, n.y, m.cps[m.k].x, m.cps[m.k].y));
  m.sub = 'MỐC ' + m.k + '/' + m.cps.length + ' · ' + (lead ? 'ANH DẪN ĐẦU' : 'BÉ NA DẪN ĐẦU');
  m.ring = { x: m.cps[m.k].x, y: m.cps[m.k].y, r: 110 };
}

/* ---------- NV7 · Đoàn xe thuốc (from the snow station in the north) ---------- */
function snv7Start(m) {
  const s = NSPOTS.find(q => q.key === 'snow') || NSPOTS[0]; if (!s) return false;
  s2Base(); const car = s2Ride(); if (!car) return false; s2Sau();
  Object.assign(m, { st: { x: s.cx || s.x, y: s.cy || s.y }, stage: 'go', van: null, thief: null, crate: null, has: false, packN: 0, car });
  m.obj = 'Tới <b>trạm y tế dã chiến</b> trên núi tuyết'; m.tgt = m.st;
  storySay('Bác sĩ Hùng', 'Thảo trở nặng. Trạm y tế dã chiến trên núi tuyết phía bắc còn thuốc kháng virus.', 3.8);
  storySay('Anh Tư (bộ đàm)', 'Tư lấy được thùng thuốc rồi, mà tụi Trẻ Trâu chặn đường! Lên đây gấp!', 3.4);
  return true;
}
function snv7Update(m, dt) {
  const p = pPos();
  if (m.stage === 'go') {
    m.sub = s2M(p, m.st);
    if (dist(p.x, p.y, m.st.x, m.st.y) < 750) {
      const v = s2Car('van', m.st.x, m.st.y, { color: '#e9e2d0' }, 300); if (!v) return;
      v.hp = v.maxHp = 700; v.story.push(TU_LOOK); m.van = v; m.stage = 'van';
      const pk = spawnPack(v.x, v.y, 150, 500, true, 4); if (pk && pk.crew) { gangProvoke(pk.crew); m.packN++; }
      storySay('Anh Tư', 'Minh! Tụi nó vây xe van! Lái van đi, anh ngồi giữ thùng thuốc!', 3.2);
    }
    return;
  }
  const v = m.van;
  if (m.stage === 'van' || m.stage === 'run') {
    if (s2Lost(v)) return storyFail(m, 'Xe van chở thuốc nổ tung');
    if (m.stage === 'van') { m.obj = 'Lên <b>xe van chở thuốc</b>'; m.tgt = v; m.sub = ''; if (P.car === v) { m.stage = 'run'; m.d0 = dist(v.x, v.y, STORY_GARA.x, STORY_GARA.y); } return; }
    const d = dist(v.x, v.y, STORY_GARA.x, STORY_GARA.y), prog = 1 - d / m.d0;
    m.obj = P.car === v ? 'Chở thuốc về <b>gara</b>' : 'Quay lại <b>xe van</b>'; m.tgt = P.car === v ? STORY_GARA : v; m.sub = 'XE VAN ' + Math.round(100 * v.hp / v.maxHp) + '% · ' + s2M(v, STORY_GARA);
    if (m.packN < 2 && prog > 0.3) { const pk = spawnPack(v.x, v.y, 400, 900, false, 5); if (pk && pk.crew) gangProvoke(pk.crew); m.packN = 2; storySay('Anh Tư', 'Thêm một tốp nữa phía sau! Ném chai kìa!', 2.4); }
    if (prog > 0.55 && P.car === v) {
      // a thief on a bike rides up and snatches the crate through the side door
      const s = s2Spot(v.x, v.y, 'moto', 400) || { x: v.x - Math.cos(v.a) * 60, y: v.y - Math.sin(v.a) * 60, a: v.a };
      const t = storyCar('moto', s.x, s.y, s.a, { color: '#ff2fb0', role: 'gangcar', driver: 'ai' });
      t.rider = { shirt: '#ff2fb0', helmet: '#1b1b22' }; t.hp = t.maxHp = 70; t.hunting = true;
      let far = null, fd = 0; for (const q of nodes) { if (!q.nb.length) continue; const dd = dist(q.x, q.y, v.x, v.y); if (dd > 1800 && dd < 2600 && dd > fd && dist(q.x, q.y, STORY_GARA.x, STORY_GARA.y) > d) { fd = dd; far = q; } }
      s2Ai(t, far || { x: v.x + 2000, y: v.y }, [], t.d.max * 0.82, 0);
      m.thief = t; m.stage = 'thief'; carDoor(v, 2, 1.2);
      storySay('Anh Tư', 'Trời ơi! Thằng xe máy giật mất thùng thuốc rồi! Đuổi theo!', 2.8);
    }
    return;
  }
  if (m.stage === 'thief') {
    const t = m.thief;
    if (s2Lost(t) || t.hp <= 0) { m.crate = { x: t.x, y: t.y }; m.stage = 'crate'; storySay('Minh', 'Hạ được rồi. Thùng thuốc rơi bên đường.', 2.4); return; }
    m.obj = 'Đuổi theo <b>tên trộm</b>, bắn hoặc tông ngã nó'; m.tgt = t; m.sub = s2M(p, t) + ' · XE TRỘM ' + Math.max(0, Math.round(100 * t.hp / t.maxHp)) + '%';
    if (dist(p.x, p.y, t.x, t.y) > 2200) return storyFail(m, 'Tên trộm chạy thoát cùng thùng thuốc');
    return;
  }
  if (m.stage === 'crate') {
    m.obj = 'Nhặt lại <b>thùng thuốc</b>'; m.tgt = m.crate; m.sub = s2M(p, m.crate); m.ring = { x: m.crate.x, y: m.crate.y, r: 40 };
    if (dist(p.x, p.y, m.crate.x, m.crate.y) < 45) { m.has = true; m.stage = 'home'; m.ring = null; sfxPickup(); }
    return;
  }
  m.obj = 'Mang thuốc về <b>gara</b>'; m.tgt = STORY_GARA; m.sub = s2M(p, STORY_GARA);
  if (dist(p.x, p.y, STORY_GARA.x, STORY_GARA.y) < 110 && Math.abs((P.car && P.car.vf) || 0) < 60) {
    storySay('Bác sĩ Hùng', 'Đủ thuốc cho Thảo vài tuần. Nhưng muốn chữa hẳn… phải có thứ khác.', 3.4);
    storyWin(m, 'Mang thùng thuốc về căn cứ', 350000);
  }
}

/* ---------- NV8 · Bàn thương lượng (the gang HQs, then a choice) ---------- */
const NV8_PERK = ['đao kiếm, đánh giáp lá cà', 'súng trường, bắn tỉa từ xa', 'đông người, vây kín'];
function snv8Start(m) {
  s2Base(); s2Ride(); s2Sau();
  const hqs = GANG_HQ.slice(0, 3);
  hqs.sort((a, b) => dist(a.x, a.y, STORY_GARA.x, STORY_GARA.y) - dist(b.x, b.y, STORY_GARA.x, STORY_GARA.y));
  Object.assign(m, { hqs, k: 0, hold: 0, stage: 'visit', foes: [], friend: null, t: 0 });
  storySay('Chú Sáu', 'Một mình mình không ra khỏi đây được. Phải bắt tay với mấy băng.', 3.2);
  storySay('Chú Sáu', 'Ghé ba trụ sở: Hắc Long, Rắn Lục, Hổ Vàng. Nghe họ nói gì rồi chọn một băng.', 3.6);
  return true;
}
function snv8Update(m, dt) {
  const p = pPos(), g = STORY_GARA;
  if (m.stage === 'visit') {
    const H = m.hqs[m.k];
    m.obj = 'Gặp đại ca băng <b>' + H.def.name + '</b> · ' + (m.k + 1) + '/3'; m.tgt = H; m.sub = s2M(p, H) + (G.stars ? ' · CẮT ĐUÔI CÔNG AN TRƯỚC' : '');
    if (dist(p.x, p.y, H.x, H.y) < 120 && !G.stars) {
      m.hold += dt; m.sub = 'ĐANG NÓI CHUYỆN…'; m.ring = { x: H.x, y: H.y, r: 120 };
      if (m.hold > 0.1 && m.hold - dt <= 0.1) {
        const lines = ['Hắc Long không sợ chết. Cho tụi tao đao, tụi tao mở đường máu cho mày.', 'Rắn Lục bắn từ xa, không ai lại gần xe mày được. Nhưng tao lấy phần hơn.', 'Hổ Vàng đông nhất phố. Tụi tao đi đâu, cả phố đi theo.'];
        storySay((H.def.boss && H.def.boss.name) || ('Đại ca ' + H.def.name), lines[GANG_DEFS.indexOf(H.def)] || lines[0], 3.6);
      }
      if (m.hold > 4) { m.hold = 0; m.k++; m.ring = null; sfxPickup(); }
    } else m.ring = null;
    if (m.k >= m.hqs.length) {
      m.stage = 'choose';
      storyChoice('CHỌN BĂNG ĐỂ BẮT TAY', 'Băng được chọn sẽ đi cùng anh tới cuối. Hai băng kia sẽ thành kẻ thù.', m.hqs.map(H => H.def.name.toUpperCase() + ' · ' + (NV8_PERK[GANG_DEFS.indexOf(H.def)] || '')), i => {
        const def = m.hqs[i].def; STORY.f.ally = GANG_DEFS.indexOf(def); storySave();
        m.rival = m.hqs.filter(H => H.def !== def).map(H => H.def)[0]; m.stage = 'home';
        storySay('Minh', 'Chọn ' + def.name + '. Về gara thôi.', 2.2);
        storySay('Chú Sáu (bộ đàm)', 'Minh! Băng ' + m.rival.name + ' biết chuyện rồi, đang kéo tới gara!', 3.2);
      });
    }
    return;
  }
  if (m.stage === 'choose') { m.obj = 'Chọn <b>một băng</b>'; m.sub = ''; return; }
  if (m.stage === 'home') {
    m.obj = 'Về <b>gara</b>, băng ' + m.rival.name + ' đang tới'; m.tgt = g; m.sub = s2M(p, g);
    if (dist(p.x, p.y, g.x, g.y) < 700) {
      m.stage = 'defend'; m.t = 0;
      for (let k = 0; k < 2; k++) { const c = s2Crew(callBackup(m.rival, g.x, g.y, { hostile: true, force: true })); if (c) m.foes.push(c); }
      const ally = GANG_DEFS[STORY.f.ally];
      m.friend = s2Crew(ally && callBackup(ally, g.x, g.y, { force: true }));
      if (m.friend && m.foes[0]) { m.friend.war = m.foes[0]; m.foes[0].war = m.friend; }
      if (!m.foes.length) { const c = s2Crew(spawnCrew(g.x + 260, g.y, m.rival, 6)); c.moveT = 1e9; c.home = null; gangProvoke(c); m.foes.push(c); }
    }
    return;
  }
  m.t += dt;
  const left = m.foes.reduce((s, c) => s + c.members.filter(e => !gangBeaten(e)).length, 0);
  m.obj = 'Giữ <b>gara</b> trước băng ' + m.rival.name; m.tgt = g; m.sub = 'CÒN ' + left + ' TÊN' + (m.friend ? ' · ' + m.friend.def.name.toUpperCase() + ' ĐANG TỚI GIÚP' : '');
  if (dist(p.x, p.y, g.x, g.y) > 1400) return storyFail(m, 'Anh bỏ gara, băng ' + m.rival.name + ' đốt căn cứ');
  if (m.foes.every(s2CrewDown) || (m.t > 180 && !m.foes.some(c => c.members.some(e => !gangBeaten(e) && dist(e.x, e.y, g.x, g.y) < 700)))) {
    storySay('Chú Sáu', 'Đuổi được tụi nó rồi. Có đồng minh rồi, giờ tới lượt mình ra tay.', 3);
    storyWin(m, 'Bắt tay với ' + GANG_DEFS[STORY.f.ally].name + ', giữ được gara', 300000);
  }
}

/* ---------- NV9 · Bãi xe Trẻ Trâu (Gia Lâm), Tùng Bốc Đầu ---------- */
function snv9Start(m) {
  s2Base(); s2Ride();
  const L = BIKE_LOT;
  Object.assign(m, { L: { x: L.cx, y: L.cy }, stage: 'go', crew: null, tung: null, friend: null, surr: false });
  m.obj = 'Tới <b>bãi xe Trẻ Trâu</b> ở Gia Lâm'; m.tgt = m.L;
  storySay('Chú Sáu', 'Muốn ra khỏi đây cần xe máy, xăng, người. Bãi xe Trẻ Trâu bên Gia Lâm có đủ.', 3.6);
  storySay('Chú Sáu', 'Thằng cầm đầu tên Tùng, "Bốc Đầu". Nó không nói chuyện bằng miệng đâu.', 3.2);
  return true;
}
function snv9Update(m, dt) {
  const p = pPos();
  if (m.stage === 'go') {
    m.sub = s2M(p, m.L);
    if (dist(p.x, p.y, m.L.x, m.L.y) < 1300) {
      if (BLOT.crew) { for (const e of BLOT.crew.members) e.gone = true; BLOT.crew = null; }
      STORY.blot = BLOT.on; BLOT.on = false;
      const c = s2Crew(spawnCrew(m.L.x, m.L.y, BIKER_DEF, 9)); c.moveT = 1e9; c.home = null;
      const t = c.members[0]; Object.assign(t, { name: 'Tùng Bốc Đầu', story: true, hp: 650, max: 650, boss: true, look: TUNG_LOOK }); allyGive(t, 'pigknife');
      m.crew = c; m.tung = t; m.stage = 'near';
      const ally = GANG_DEFS[STORY.f.ally];
      m.friend = s2Crew(ally && callBackup(ally, m.L.x, m.L.y, { force: true }));
      if (m.friend) { m.friend.war = c; c.war = m.friend; }
    }
    return;
  }
  const c = m.crew, t = m.tung;
  if (m.stage === 'near') {
    m.obj = 'Đánh vào <b>bãi xe</b>'; m.tgt = m.L; m.sub = s2M(p, m.L);
    if (dist(p.x, p.y, m.L.x, m.L.y) < 520) { m.stage = 'fight'; gangProvoke(c); say(t, 'Đứa nào dám vô bãi tao?!', true); storySay('Tùng', 'Mày là thằng taxi đó hả? Anh em, xử nó!', 2.6); }
    return;
  }
  const others = c.members.filter(e => e !== t && !gangBeaten(e)).length;
  if (m.stage === 'fight') {
    if (!m.surr && t.state !== 'down' && !t.gone && t.hp < t.max * 0.35) {
      m.surr = true; t.boss = false; t.state = 'surrender'; t.tgt = null; t.surrT = -1e6; t.vx = t.vy = 0;
      say(t, 'Thôi! Thôi! Tao thua!', true); storySay('Tùng', 'Đủ rồi! Tao chịu! Đừng bắn!', 2.4);
    }
    m.obj = m.surr ? 'Dọn nốt <b>Trẻ Trâu</b>, Tùng đã đầu hàng' : 'Hạ <b>Tùng Bốc Đầu</b> và đàn em'; m.tgt = t.state === 'down' ? m.L : t;
    m.sub = 'CÒN ' + others + ' ĐÀN EM · TÙNG ' + Math.max(0, Math.round(100 * t.hp / t.max)) + '%';
    if (dist(p.x, p.y, m.L.x, m.L.y) > 1600) return storyFail(m, 'Anh bỏ chạy khỏi bãi xe');
    if (others > 0) return;
    if (t.state === 'down' || t.gone || t.state === 'run') {
      STORY.f.spared = t.state === 'run'; storySave();
      return storyWin(m, t.state === 'run' ? 'Chiếm bãi xe · Tùng chạy mất' : 'Chiếm bãi xe Trẻ Trâu', 400000);
    }
    if (m.surr) {
      m.stage = 'choose';
      storyChoice('TÙNG BỐC ĐẦU', 'Tùng quỳ giữa bãi xe, giơ hai tay. Anh làm gì?', ['THA CHO TÙNG · có thể nó trả ơn', 'HẠ TÙNG · không để lại hậu họa'], i => {
        STORY.f.spared = i === 0; storySave();
        if (i === 0) { t.state = 'run'; t.surrT = 0; storySay('Tùng', 'Tao nhớ ơn này. Có ngày tao trả.', 2.6); }
        else { t.hp = 0; t.state = 'down'; deathFx(t.x, t.y, 1, 0, false); }
        storyWin(m, 'Chiếm bãi xe Trẻ Trâu', 400000);
      });
    }
  }
}

/* ---------- NV10 · Bắt tay kẻ thù (the police HQ) ---------- */
const NV10_WAVES = [['walker', 'walker', 'walker', 'runner', 'walker', 'walker'], ['walker', 'runner', 'walker', 'walker', 'tank', 'walker', 'runner', 'walker'], ['walker', 'runner', 'walker', 'tank', 'walker', 'walker', 'runner', 'tank', 'walker', 'walker']];
function snv10Start(m) {
  s2Base(); s2Ride();
  Object.assign(m, { gate: { x: PHQ.gateOut.x, y: PHQ.gateOut.y }, H: { x: PHQ.cx, y: PHQ.cy }, stage: 'go', khanh: null, cops: [], farT: 0 });
  m.obj = 'Tới <b>trụ sở công an</b>, không bị truy nã'; m.tgt = m.gate;
  storySay('', 'HỒI 3. Còn 48 giờ trước khi không quân ném bom cả thành phố. Trời nổi bão.', 4);
  storySay('Bác sĩ Hùng', 'Huyết thanh nằm trong xe thép của công an ở cảng. Mình cần công an mở đường.', 3.4);
  storySay('Chú Sáu', 'Tới trụ sở mà không có sao truy nã. Không thì tụi nó bắn trước hỏi sau.', 3.2);
  return true;
}
function snv10Update(m, dt) {
  const p = pPos();
  if (m.stage === 'go') {
    m.sub = s2M(p, m.gate) + (G.stars ? ' · CẮT ĐUÔI CÔNG AN TRƯỚC' : '');
    if (dist(p.x, p.y, m.gate.x, m.gate.y) < 160 && !G.stars) {
      m.stage = 'hold';
      const k = storyActor('Đại úy Khánh', KHANH_LOOK, m.gate.x, m.gate.y - 20, { hp: 600, max: 600, inf: true, post: { x: m.gate.x, y: m.gate.y - 20, a: Math.PI / 2 } });
      allyGive(k, 'rifle'); k.inf = true; m.khanh = k;
      for (let i = 0; i < 4; i++) { const x = m.gate.x + (i - 1.5) * 34, y = m.gate.y + 18; const e = storyActor('', copLook(), x, y, { hp: 260, max: 260, inf: true, post: { x, y, a: Math.PI / 2 } }); allyGive(e, i % 2 ? 'smg' : 'rifle'); e.inf = true; m.cops.push(e); }
      storySay('Đại úy Khánh', 'Taxi Minh? Tôi nghe rồi. Giúp chúng tôi giữ trụ sở qua đêm nay, tôi mở Cầu Đông cho anh.', 3.8);
    }
    return;
  }
  if (!storyAlive(m.khanh)) return storyFail(m, 'Đại úy Khánh hy sinh, không ai mở được Cầu Đông');
  m.farT = dist(p.x, p.y, m.gate.x, m.gate.y) > 650 ? m.farT + dt : 0;
  if (m.farT > 12) return storyFail(m, 'Anh bỏ trụ sở công an');
  if (G.stars) setStars(0);   // side by side now
  m.obj = 'Giữ <b>trụ sở công an</b> cùng Đại úy Khánh'; m.tgt = m.gate;
  if (s2Waves(m, dt, m.H.x, m.H.y, NV10_WAVES, 420, 760, true)) {
    storySay('Đại úy Khánh', 'Anh giữ lời, tôi cũng giữ lời. Cầu Đông mở lúc anh cần. Xe thép ở bãi container phía đông cảng.', 4);
    storyWin(m, 'Bắt tay công an · Cầu Đông sẽ mở', 400000);
  }
}

/* ---------- NV11 · Cảm tử qua cảng (the armored van, the big one) ---------- */
function snv11Start(m) {
  const port = EREGIONS.find(r => r.type === 'port'); if (!port) return false;
  s2Base();
  const g = STORY_GARA, v = s2Car('sport', g.x, g.y, { model: 'sport_hy', color: '#d9772b' }, 300); if (!v) return false;
  v.hp = v.maxHp = 700; if (STORY.f.na) v.story.push(NA_LOOK);
  Object.assign(m, { port: { x: port.cx, y: port.cy }, stage: 'go', car: v, van: null, hold: 0, zT: 0, king: null, crew: [] });
  m.obj = 'Lái siêu xe tới <b>bãi container</b> ở cảng'; m.tgt = m.port;
  storySay(STORY.f.na ? 'Bé Na' : 'Chú Sáu', STORY.f.na ? 'Siêu xe của em đó. Anh lái, em ngồi bắn!' : 'Lấy siêu xe mà đi, nhanh vào nhanh ra.', 2.8);
  storySay('Đại úy Khánh (bộ đàm)', 'Hai tổ của tôi đã tới cảng. Xe thép khóa điện tử, phải giữ nguyên chỗ 12 giây để mở.', 3.6);
  return true;
}
function snv11Update(m, dt) {
  const p = pPos();
  if (m.stage === 'go') {
    m.sub = s2M(p, m.port);
    if (dist(p.x, p.y, m.port.x, m.port.y) < 750) {
      const v = s2Car('van', m.port.x, m.port.y, { color: '#2f3a46' }, 350); if (!v) return;
      v.hp = v.maxHp = 1400; m.van = v; m.stage = 'find';
      const pts = [[30, 20], [-30, 20], [0, -34]];
      if (STORY.f.na) pts.push([40, -30]);
      pts.forEach(([dx, dy], i) => {
        const x = v.x + dx, y = v.y + dy, na = i === 3;
        const e = storyActor(na ? 'Bé Na' : '', na ? NA_LOOK : copLook(), solidAt(x, y) ? v.x : x, solidAt(x, y) ? v.y : y, { hp: 320, max: 320, inf: true, post: { x, y, a: rr(0, TAU) } });
        allyGive(e, na ? 'smg' : 'rifle'); e.inf = true; m.crew.push(e);
      });
      if (STORY.f.na && m.car && m.car.story) m.car.story.length = 0;
      for (let k = 0; k < 3; k++) s2Z(v.x, v.y, 250, 600, ['walker', 'walker', 'runner']);
    }
    return;
  }
  const v = m.van; if (s2Lost(v)) return storyFail(m, 'Xe thép nổ tung, huyết thanh mất');
  if (m.stage === 'find') {
    m.obj = 'Tới <b>xe thép</b> chở huyết thanh'; m.tgt = v; m.sub = s2M(p, v);
    if (dist(p.x, p.y, v.x, v.y) < 90) {
      m.stage = 'hold';
      let kn = null;   // the King comes from out of sight
      for (const n of nodes) { const d = dist(n.x, n.y, v.x, v.y); if (n.nb.length && d > 500 && d < 900 && !inView(n.x, n.y, 60)) { kn = n; break; } }
      m.king = s2King(kn ? kn.x : v.x + 600, kn ? kn.y : v.y, 2200);
      storySay('Minh', 'Đang mở khóa… Cái gì đang tới kia?!', 2.4);
      storySay('Đại úy Khánh (bộ đàm)', 'Zombie chúa! Giữ vị trí, đừng rời xe!', 2.4);
    }
    return;
  }
  if (m.stage === 'hold') {
    const near = dist(p.x, p.y, v.x, v.y) < 95;
    if (near) m.hold += dt;
    m.zT -= dt; if (m.zT <= 0) { m.zT = 3.2; s2Z(v.x, v.y, 300, 650, m.hold > 6 ? ['walker', 'runner', 'tank'] : ['walker', 'walker', 'runner']); }
    m.ring = { x: v.x, y: v.y, r: 95 };
    m.obj = near ? 'Giữ <b>vòng quanh xe thép</b>' : 'Quay lại <b>vòng quanh xe thép</b>'; m.tgt = v;
    m.sub = 'MỞ KHÓA ' + Math.min(100, Math.round(100 * m.hold / 12)) + '%' + (m.king && m.king.state !== 'dead' ? ' · ZOMBIE CHÚA ' + Math.round(100 * m.king.hp / m.king.max) + '%' : '');
    if (m.hold >= 12) { m.stage = 'drive'; m.ring = null; sfxPickup(); storySay('Minh', 'Mở rồi! Huyết thanh còn nguyên! Lên xe, rút!', 2.4); }
    return;
  }
  m.obj = P.car === v ? 'Chở huyết thanh về <b>gara</b>' : 'Lên <b>xe thép</b>'; m.tgt = P.car === v ? STORY_GARA : v; m.sub = 'XE THÉP ' + Math.round(100 * v.hp / v.maxHp) + '% · ' + s2M(v, STORY_GARA);
  if (s2Arrive(v, STORY_GARA, 130, 50)) {
    storySay('Bác sĩ Hùng', 'Huyết thanh thật rồi… Thảo sẽ sống. Giờ chỉ còn một việc: ra khỏi thành phố.', 3.4);
    storyWin(m, 'Cướp được huyết thanh ở cảng', 500000);
  }
}

/* ---------- NV12 · Chuyến xe cuối cùng (the bus across the whole island) ---------- */
function s2Route() {
  const near = (x, y, list) => { let b = null, bd = 1e18; for (const n of (list || nodes)) { if (!n.nb.length) continue; const d = dist2(n.x, n.y, x, y); if (d < bd) { bd = d; b = n; } } return b; };
  const out = [], add = (n, name) => { if (n && !out.some(q => dist(q.x, q.y, n.x, n.y) < 300)) out.push({ x: n.x, y: n.y, name }); };
  add(near(-250, AVE_Y), 'RA KHỎI THÀNH PHỐ');
  add(near(-3000, AVE_Y), 'ĐẠI LỘ QUA GIA LÂM');
  add(near(AVE_X0, AVE_Y), 'CỘT MỐC CUỐI ĐẠI LỘ');
  if (ISLAND && RCHAIN.length > 10) {
    const iOf = (x, y) => { let b = 0, bd = 1e18; RCHAIN.forEach((n, k) => { const d = dist2(n.x, n.y, x, y); if (d < bd) { bd = d; b = k; } }); return b; };
    const ia = iOf(AVE_X0, AVE_Y), ib = iOf(RING_BR.x0, RING_BR.y), lo = Math.min(ia, ib), hi = Math.max(ia, ib), up = ib >= ia;
    for (const f of [0.33, 0.66]) add(RCHAIN[Math.round(up ? lo + (hi - lo) * f : hi - (hi - lo) * f)], 'ĐƯỜNG VEN BIỂN TÂY');
    add(RCHAIN[ib], 'CẦU VỊNH HẠ LONG');
    add(near(RING_BR.x1 + 200, RING_BR.y), 'CUỐI CẦU');
  }
  const b = SIGHTS.find(s => s.key === 'bay') || SIGHTS[0];
  out.push({ x: b.cx, y: b.cy, name: 'BÃI BIỂN SƠ TÁN', end: true });
  return out;
}
function snv12Start(m) {
  s2Base();
  const g = STORY_GARA, v = s2Car('bus', g.x, g.y, { color: '#c9b37a' }, 300); if (!v) return false;
  v.hp = v.maxHp = 2600; v.story.push(SAU_LOOK, THAO_LOOK, HUNG_LOOK, TU_LOOK, KHANH_LOOK); if (STORY.f.na) v.story.push(NA_LOOK);
  Object.assign(m, { bus: v, cps: s2Route(), k: 0, stage: 'board', ev: {}, outT: 0, air: 46 * 3600 });
  m.obj = 'Lên <b>xe buýt gia cố</b>'; m.tgt = v;
  storySay('Thiếu tá Phong (đài)', 'Không kích bắt đầu lúc 6 giờ sáng. Còn sống thì ra khỏi thành phố ngay.', 3.8);
  storySay('Chú Sáu', 'Mọi người lên xe hết rồi. Minh, lái đi. Chuyến xe cuối cùng.', 3);
  return true;
}
function snv12Event(m, k) {
  const v = m.bus, ally = STORY.f.ally;
  if (m.ev[k]) return; m.ev[k] = true;
  if (k === 0) {
    storySay('Thiếu tá Phong (đài)', 'Căn cứ quân đội đã thất thủ! Không về căn cứ! Đi đường ven biển tây, qua cầu vịnh ra bãi biển phía nam, tàu sẽ đón!', 4.6);
    const foes = GANG_DEFS.filter((d, i) => i !== ally && i < 3);
    if (foes.length) { s2Crew(callBackup(pick(foes), v.x, v.y, { hostile: true, chase: true, force: true })); storySay('Bé Na', 'Xe băng chặn đầu! Tụi nó muốn cướp xe buýt!', 2.6); }
    if (ally >= 0 && GANG_DEFS[ally]) { s2Crew(callBackup(GANG_DEFS[ally], v.x, v.y, { force: true, chase: true })); toast('Băng ' + GANG_DEFS[ally].name + ' hộ tống đoàn xe', 3); }
  } else if (k === 1) {
    const pk = spawnPack(v.x, v.y, 350, 900, false, 5);
    if (STORY.f.spared) { storySay('Tùng (bộ đàm)', 'Thằng taxi! Tao trả ơn đây. Anh em Trẻ Trâu chặn hậu cho xe buýt!', 3.4); }
    else { if (pk && pk.crew) gangProvoke(pk.crew); storySay('Đàn em Trẻ Trâu', 'Nó giết anh Tùng! Phục kích nó!', 2.6); }
  } else if (k === 2 || k === 3) {
    const q = m.cps[k + 1]; if (q) s2Herd(q.x, q.y, 9, k === 3 ? 2 : 1);
    storySay('Bác sĩ Hùng', k === 2 ? 'Cả đàn ở phía trước! Đừng dừng xe!' : 'Thêm một đàn nữa! Tông qua đi Minh!', 2.4);
  } else if (k === 4) {
    m.king = s2King((RING_BR.x0 + RING_BR.x1) / 2, RING_BR.y, 1800);
    storySay('Thảo', 'Anh Minh… trên cầu… nó đứng đó!', 2.4);
    storySay('Đại úy Khánh', 'Zombie chúa! Lách qua nó, bắn từ cửa sổ!', 2.4);
  }
}
function snv12Update(m, dt) {
  const v = m.bus;
  if (s2Lost(v)) return storyFail(m, 'Xe buýt nổ tung, không ai thoát được');
  m.air = Math.max(3600, m.air - dt * 150);
  const air = 'KHÔNG KÍCH SAU ' + Math.floor(m.air / 3600) + ' GIỜ';
  if (m.stage === 'board') { m.sub = air; if (P.car === v) { m.stage = 'go'; snv12Event(m, -1); } return; }
  m.outT = P.car === v ? 0 : m.outT + dt;
  if (m.outT > 40) return storyFail(m, 'Anh bỏ mọi người lại trên xe buýt');
  const q = m.cps[m.k];
  m.obj = P.car === v ? 'Lái xe buýt · <b>' + q.name + '</b> (' + (m.k + 1) + '/' + m.cps.length + ')' : 'Quay lại <b>xe buýt</b>';
  m.tgt = P.car === v ? q : v; m.ring = { x: q.x, y: q.y, r: q.end ? 140 : 170 };
  m.sub = air + ' · XE ' + Math.round(100 * v.hp / v.maxHp) + '% · ' + s2M(v, q);
  if (P.car === v && dist(v.x, v.y, q.x, q.y) < m.ring.r) {
    if (q.end) {
      if (Math.abs(v.vf || 0) > 60) return hintFlash('DỪNG XE Ở BÃI BIỂN');
      return storyWin(m, 'Cả đoàn thoát ra bãi biển sơ tán', 1000000);
    }
    snv12Event(m, m.k); m.k++; sfxPickup();
  }
}

/* ---------- the endings ---------- */
function storyFinale() {
  const F = STORY.f, full = F.na && F.spared && F.saved >= 8;
  STORY.endT = 5;
  STORY.endBig = full ? ['KẾT THÚC TRỌN VẸN · BÌNH MINH', 'Mọi người đều sống. Tàu rời bãi biển khi máy bay vừa bay qua. Thảo khỏi bệnh, Bé Na cầm lái, cả Trẻ Trâu cũng về được.'] : ['KẾT THÚC · CHUYẾN XE CUỐI CÙNG', 'Tàu rời bãi biển khi máy bay vừa bay qua. Có người ở lại phía sau… nhưng Thảo đã sống.'];
  storySay('Thiếu tá Phong (đài)', 'Đã thấy xe buýt ở bãi biển. Tàu cập bến trong một phút. Các anh làm được rồi.', 4);
  storySay('Thảo', 'Anh Minh… cảm ơn anh. Cuốc xe dài nhất đời anh hả?', 3.2);
  storySay('Minh', 'Ừ. Lần này không tính tiền.', 2.6);
  if (!full) storySay('', 'Kết thúc trọn vẹn: cứu ≥ 8 người ở NV4, thắng Bé Na, tha cho Tùng.', 4);
}

STORY_NV.push(
  { name: 'NGHĨA ĐỊA XE', line: 'Lấy SUV ở bãi xe siêu thị khu đông, nối dây giữa đàn zombie.', text: 'Hồi 2. Tới bãi xe siêu thị khu đông, vào SUV, ngồi yên 8 giây nối dây trong khi zombie đập cửa, rồi lái về gara để gia cố.', start: snv5Start, update: snv5Update, clock: 8, rain: 0.25, act: 'HỒI 2 · LUẬT RỪNG ĐƯỜNG PHỐ' },
  { name: 'BÉ NA', line: 'Đua với Bé Na trên cung đường xuyên miền, từ đèo tuyết xuống cồn cát.', text: 'Đua siêu xe với Bé Na trên cung đường xuyên miền phía đông đảo, có zombie trên đường. Về trước thì cô ấy vào đội.', start: snv6Start, update: snv6Update, clock: 15, rain: 0 },
  { name: 'ĐOÀN XE THUỐC', line: 'Lên núi tuyết phía bắc lấy thuốc, Trẻ Trâu và tên trộm chặn đường.', text: 'Lên trạm y tế dã chiến trên núi tuyết phía bắc, lái xe van chở thuốc về gara. Trẻ Trâu đuổi đánh, một tên giật thùng thuốc: đuổi theo lấy lại.', start: snv7Start, update: snv7Update, clock: 22, rain: 0.35 },
  { name: 'BÀN THƯƠNG LƯỢNG', line: 'Gặp đại ca ba băng, chọn một băng làm đồng minh.', text: 'Ghé trụ sở Hắc Long, Rắn Lục, Hổ Vàng. Chọn một băng đi cùng tới cuối, rồi về giữ gara trước băng bị từ chối.', start: snv8Start, update: snv8Update, clock: 17, rain: 0.15 },
  { name: 'BÃI XE TRẺ TRÂU', line: 'Đánh chiếm bãi xe Trẻ Trâu ở Gia Lâm. Tha hay hạ Tùng Bốc Đầu?', text: 'Cùng băng đồng minh đánh vào bãi xe Trẻ Trâu ở Gia Lâm. Tùng Bốc Đầu thua sẽ đầu hàng: tha hay hạ, lựa chọn đi theo tới chuyến xe cuối.', start: snv9Start, update: snv9Update, clock: 23, rain: 0.3 },
  { name: 'BẮT TAY KẺ THÙ', line: 'Tới trụ sở công an, cùng Đại úy Khánh giữ qua 3 đợt zombie.', text: 'Hồi 3, còn 48 giờ. Tới trụ sở công an khi không bị truy nã, giữ trụ sở qua 3 đợt zombie cùng Đại úy Khánh để ông mở Cầu Đông.', start: snv10Start, update: snv10Update, clock: 23, rain: 0.8, act: 'HỒI 3 · PHÁ VÒNG VÂY' },
  { name: 'CẢM TỬ QUA CẢNG', line: 'Siêu xe tới cảng, giữ vòng 12 giây quanh xe thép, zombie chúa kéo tới.', text: 'Lái siêu xe tới bãi container ở cảng, giữ vòng quanh xe thép 12 giây để mở khóa trong khi zombie chúa kéo tới, rồi chở huyết thanh về gara.', start: snv11Start, update: snv11Update, clock: 0, rain: 0.85 },
  { name: 'CHUYẾN XE CUỐI CÙNG', line: 'Xe buýt chở cả đoàn: đại lộ, Gia Lâm, đường ven biển tây, cầu vịnh, bãi biển.', text: 'Lái xe buýt gia cố chở mọi người qua đại lộ Đông Tây, Gia Lâm, đường vành đai ven biển tây, cầu vượt vịnh Hạ Long ra bãi biển sơ tán phía nam. Lựa chọn trước đây quyết định ai giúp, ai phục kích.', start: snv12Start, update: snv12Update, clock: 4, rain: 0.9 },
);
