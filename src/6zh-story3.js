'use strict';
/* Cốt truyện Hồi 4 · GHẾ TRỐNG (NV13–NV16, người dùng yêu cầu: nâng cấp cốt truyện): pushed onto
   STORY_NV like Hồi 2–3, the same helpers (s2Crew, s2Ai, storyChoice...). Sáu tháng sau chuyến xe cuối:
   dịch đã chữa, thành phố mở lại, nhưng đại ca băng đồng minh bị ám sát và Vinh Bạc (băng Bạch Ưng)
   ôm số huyết thanh còn lại để làm trùm cả đảo. Choices: STORY.f.khai (tha Khải Râu), STORY.f.boss
   ('jail' giao công an / 'dead'). The chain: NV13 ally HQ → NV14 the north ring road at the pass's
   foot → NV15 up the pass and down again → NV16 the bay bridge. */

const KHAI_LOOK = { shirt: '#3a3a40', pants: '#16161a', skin: '#c99a72', hair: '#1a1410', hat: false, fem: false };
const VINH_LOOK = { shirt: '#72869a', pants: '#202a38', skin: '#e2b896', hair: '#b8bcc4', hat: false, fem: false };
const s3Ally = () => { const i = STORY.f.ally; return GANG_DEFS[i >= 0 && i < 3 ? i : 0]; };
const s3BU = () => GANG_DEFS[3];
const s3AllyHQ = () => GANG_HQ.find(H => H.def === s3Ally()) || GANG_HQ[0];
const s3Left = cs => cs.reduce((s, c) => s + (c ? c.members.filter(e => !gangBeaten(e)).length : 0), 0);
// a gang crew of the story standing where it is put (no patrol)
function s3Crew(def, x, y, n) { const c = s2Crew(spawnCrew(x, y, def, n)); c.moveT = 1e9; c.home = null; return c; }
// a backup crew by car, or on foot nearby when no lane is free
function s3Backup(def, x, y, hostile, chase) {
  let c = callBackup(def, x, y, { hostile, force: true, chase });
  if (!c) { const a = rr(0, TAU); c = spawnCrew(x + Math.cos(a) * 280, y + Math.sin(a) * 280, def, 5); c.moveT = 1e9; c.home = null; if (hostile) gangProvoke(c); }
  return s2Crew(c);
}
// a named member: the first one of the crew
function s3Named(c, name, look, hp, weap) {
  const e = c.members[0]; Object.assign(e, { name, story: true, hp, max: hp, boss: true, look: Object.assign({}, look) });
  if (weap) allyGive(e, weap);
  return e;
}
// a named one below a share of health gives up (like Tùng in NV9)
function s3Surrender(e, k, line) {
  if (e.state === 'down' || e.gone || e.state === 'surrender' || e.state === 'run' || e.hp >= e.max * k) return false;
  e.boss = false; e.state = 'surrender'; e.tgt = null; e.surrT = -1e6; e.vx = e.vy = 0;
  say(e, line, true); return true;
}
// along the ring road's main line
const s3ChainAt = (x, y) => { let b = 0, bd = 1e18; RCHAIN.forEach((n, k) => { const d = dist2(n.x, n.y, x, y); if (d < bd) { bd = d; b = k; } }); return b; };
function s3ChainSpot(i) {
  const A = RCHAIN[i], B = RCHAIN[i + 1] || RCHAIN[i - 1]; if (!A || !B) return null;
  const L = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / L, dy = (B.y - A.y) / L, s = RCHAIN[i + 1] ? 1 : -1;
  return { x: A.x - dy * LANE * s, y: A.y + dx * LANE * s, a: Math.atan2(dy * s, dx * s) };
}

/* ---------- NV13 · Ghế trống: giữ trụ sở băng đồng minh qua 3 đợt Bạch Ưng ---------- */
function snv13Start(m) {
  const H = s3AllyHQ(), D = H.def;
  Object.assign(m, { H, wave: -1, foes: [], friend: null, br: 5, t: 0, wolf: null });
  m.friend = s3Crew(D, H.x + 40, H.y + 30, 6);
  storySay('', 'Sáu tháng sau. Huyết thanh đã chữa xong dịch, thành phố mở cửa lại. Đêm nay đại ca băng ' + D.name + ' bị bắn chết trước cửa trụ sở.', 5);
  storySay('Chú Sáu (điện thoại)', 'Minh, ghế đại ca bên đó bỏ trống rồi. Bạch Ưng sắp kéo tới chiếm trụ sở!', 3.6);
  storySay('Đàn em', 'Anh Minh! Anh em mình còn ít lắm, giữ trụ sở giúp tụi em!', 3);
  return true;
}
function snv13Update(m, dt) {
  const p = pPos(), H = m.H, BU = s3BU();
  m.tgt = H; m.ring = { x: H.x, y: H.y, r: 160 };
  if (dist(p.x, p.y, H.x, H.y) > 1000) return storyFail(m, 'Anh bỏ trụ sở, Bạch Ưng chiếm ghế đại ca');
  const left = s3Left(m.foes);
  if (m.wave < 0 || m.foes.every(s2CrewDown) || (m.t > 150 && !m.foes.some(c => c.members.some(e => !gangBeaten(e) && dist(e.x, e.y, H.x, H.y) < 700)))) {
    if (m.wave >= 2) {
      storySay('Đàn em', 'Tụi nó rút rồi! Anh Minh, từ giờ anh em gọi anh là đại ca.', 3.2);
      storySay('Chú Sáu (điện thoại)', 'Vinh Bạc không dừng ở đây đâu. Nó đang chở huyết thanh lậu ra đường vành đai phía bắc.', 3.8);
      return storyWin(m, 'Giữ được trụ sở ' + H.def.name, 350000);
    }
    m.br -= dt; m.obj = 'Giữ <b>trụ sở ' + H.def.name + '</b>'; m.sub = 'ĐỢT ' + (m.wave + 2) + '/3 SAU ' + Math.max(0, Math.ceil(m.br)) + ' GIÂY';
    if (m.br > 0) return;
    m.wave++; m.br = 6; m.t = 0; m.foes = [];
    const n = m.wave === 1 ? 3 : 2;
    for (let k = 0; k < n; k++) m.foes.push(s3Backup(BU, H.x, H.y, true));
    if (m.friend && m.foes[0]) { m.friend.war = m.foes[0]; m.foes[0].war = m.friend; }
    if (m.wave === 2 && m.foes[0]) { m.wolf = s3Named(m.foes[0], 'Sói Bạc', VINH_LOOK, 600, 'shotgun'); storySay('Sói Bạc', 'Ghế đó là của anh Vinh! Đứa nào ngồi thì chết!', 2.8); }
    else if (m.wave) storySay('Đàn em', 'Xe Bạch Ưng lại tới! Đông hơn lần trước!', 2.4);
    else storySay('Đàn em', 'Xe trắng! Bạch Ưng tới rồi!', 2.4);
    return;
  }
  m.t += dt;
  m.obj = 'Giữ <b>trụ sở ' + H.def.name + '</b> trước Bạch Ưng'; m.sub = 'ĐỢT ' + (m.wave + 1) + '/3 · CÒN ' + left + ' TÊN';
}

/* ---------- NV14 · Đoàn xe đêm: chặn 3 xe van chở huyết thanh lậu trên đường vành đai ---------- */
function snv14Start(m) {
  if (!ISLAND || RCHAIN.length < 40 || !DEO.nodes) return false;
  const f = DEO.nodes[0], iq = s3ChainAt(f.x, f.y), ib = s3ChainAt(RING_BR.x0, RING_BR.y), s = ib >= iq ? 1 : -1;
  // the vans' goal: ~3200 along the chain towards the bay bridge
  let ie = iq, run = 0; while (run < 3200 && RCHAIN[ie + s]) { run += dist(RCHAIN[ie].x, RCHAIN[ie].y, RCHAIN[ie + s].x, RCHAIN[ie + s].y); ie += s; }
  Object.assign(m, { Q: { x: RCHAIN[iq].x, y: RCHAIN[iq].y }, iq, ie, s, end: { x: RCHAIN[ie].x, y: RCHAIN[ie].y }, vans: [], stage: 'go', esc: 0 });
  if (!P.car) s2Car('sedan', pPos().x, pPos().y, { model: 'suv_lx', color: '#3b4a3a' }, 300);
  m.obj = 'Tới <b>đường vành đai phía bắc</b>, chân đèo'; m.tgt = m.Q;
  storySay('Chú Sáu (điện thoại)', 'Ba xe van trắng, chở huyết thanh lậu từ phía đông qua chân đèo, đi về phía cầu vịnh.', 3.8);
  storySay('Chú Sáu (điện thoại)', 'Huyết thanh đó là của bệnh viện. Phá xe, đừng để chiếc nào tới được cầu.', 3.2);
  return true;
}
function snv14Spawn(m) {
  const BU = s3BU(), via = [];
  for (let k = m.iq; k !== m.ie; k += m.s) if (Math.abs(k - m.iq) % 6 === 3) via.push({ x: RCHAIN[k].x, y: RCHAIN[k].y });
  // they come from the east, out of sight behind the player, one after another
  let i0 = m.iq - m.s * 5; for (let t = 0; t < 12 && RCHAIN[i0 - m.s * 2]; t++) { const q = RCHAIN[i0]; if (!inView(q.x, q.y, 80)) break; i0 -= m.s; }
  for (let k = 0; k < 3; k++) {
    const sp = s3ChainSpot(Math.max(0, Math.min(RCHAIN.length - 2, i0 - m.s * k * 2))); if (!sp) continue;
    const v = storyCar('van', sp.x, sp.y, sp.a, { color: BU.shirt }); v.hp = v.maxHp = 520; v.hunting = true; v.cargo = true;
    v.story.push(gangLook(BU), gangLook(BU));
    s2Ai(v, m.end, via.slice(), 0.6, k * 1.4); m.vans.push(v);
  }
  m.stage = 'chase';
  s3Backup(BU, m.Q.x, m.Q.y, true, true);
  storySay('Minh', 'Thấy rồi! Ba xe van trắng, có xe hộ tống!', 2.4);
}
function snv14Update(m, dt) {
  const p = pPos();
  if (m.stage === 'go') {
    m.sub = s2M(p, m.Q);
    if (dist(p.x, p.y, m.Q.x, m.Q.y) < 700) snv14Spawn(m);
    return;
  }
  const live = m.vans.filter(v => !s2Lost(v) && v.driver === 'ai');
  for (const v of live) if (dist(v.x, v.y, m.end.x, m.end.y) < 170) return storyFail(m, 'Một xe van chở huyết thanh đã tới cầu vịnh');
  const done = m.vans.length - live.length;
  if (done > m.esc && done < m.vans.length) { m.esc = done; s3Backup(s3BU(), p.x, p.y, true, true); if (done === 1) storySay('Chú Sáu (điện thoại)', 'Được một xe! Tụi nó gọi thêm xe hộ tống rồi!', 2.6); else storySay('Chú Sáu (điện thoại)', 'Còn một xe nữa thôi Minh!', 2.6); }
  m.ring = { x: m.end.x, y: m.end.y, r: 170 };
  const near = live.slice().sort((a, b) => dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y))[0];
  m.obj = 'Phá <b>xe van chở huyết thanh</b> · ' + done + '/' + m.vans.length; m.tgt = near || m.end;
  m.sub = near ? 'XE GẦN NHẤT ' + Math.round(100 * near.hp / near.maxHp) + '% · CÒN ' + s2M(near, m.end) + ' TỚI CẦU' : '';
  if (!live.length) {
    storySay('Minh', 'Xong ba xe. Thùng huyết thanh còn nguyên, gọi bệnh viện tới lấy.', 2.8);
    storySay('Khải Râu (điện thoại)', 'Minh, tao là Khải, tay phải của đại ca cũ. Tao biết ai bắn đại ca. Lên đỉnh đèo, đi một mình.', 4);
    storyWin(m, 'Chặn được đoàn xe huyết thanh lậu', 450000);
  }
}

/* ---------- NV15 · Đỉnh đèo: Khải Râu phản bội, phục kích, chạy xuống chân đèo ---------- */
function snv15Start(m) {
  if (!DEO.plaza || !DEO.nodes) return false;
  const Z = DEO.plaza, f = DEO.nodes[0];
  Object.assign(m, { Z: { x: Z.x, y: Z.y }, foot: { x: f.x, y: f.y }, stage: 'up', t: 0, crews: [], khai: null, surr: false, chased: false });
  if (!P.car) s2Car('sedan', f.x, f.y, { model: 'suv_lx', color: '#3b4a3a' }, 300);
  m.obj = 'Lái lên <b>đài ngắm cảnh đỉnh đèo</b>'; m.tgt = m.Z;
  storySay('Chú Sáu (điện thoại)', 'Một mình lên đỉnh đèo lúc rạng sáng? Mùi bẫy lắm, Minh. Cẩn thận.', 3.2);
  return true;
}
function snv15Update(m, dt) {
  const p = pPos(), Z = m.Z, BU = s3BU();
  if (m.stage === 'up') {
    m.sub = s2M(p, Z); m.ring = { x: Z.x, y: Z.y, r: DEO.plaza.r };
    if (dist(p.x, p.y, Z.x, Z.y) < 130) {
      m.stage = 'meet'; m.t = 0;
      const c = s3Crew(BU, Z.x, Z.y - 50, 1); m.khai = s3Named(c, 'Khải Râu', KHAI_LOOK, 560, 'pistol'); m.crews.push(c);
      storySay('Khải Râu', 'Mày tới thật. Đại ca cũ già rồi, Minh. Vinh Bạc trả giá cao hơn.', 3.2);
    }
    return;
  }
  if (m.stage === 'meet') {
    m.t += dt; m.obj = 'Nói chuyện với <b>Khải Râu</b>'; m.sub = ''; m.tgt = m.khai;
    if (m.t > 3) {
      m.stage = 'fight';
      for (let k = 0; k < 2; k++) m.crews.push(s3Crew(BU, Z.x + (k ? 60 : -60), Z.y + 40, 4));
      for (const c of m.crews) gangProvoke(c);
      storySay('Khải Râu', 'Anh em Bạch Ưng, ra đi! Thằng taxi này phải nằm lại trên đèo!', 2.8);
    }
    return;
  }
  const k = m.khai, others = s3Left(m.crews) - (gangBeaten(k) ? 0 : 1);
  if (m.stage === 'fight') {
    if (!m.surr && s3Surrender(k, 0.35, 'Khoan! Khoan! Tao nói hết!')) { m.surr = true; storySay('Khải Râu', 'Đừng bắn! Tao biết chỗ Vinh Bạc giấu hàng!', 2.6); }
    m.obj = m.surr ? 'Dọn nốt <b>Bạch Ưng</b>, Khải đã đầu hàng' : 'Hạ <b>Khải Râu</b> và Bạch Ưng'; m.tgt = gangBeaten(k) ? Z : k;
    m.sub = 'CÒN ' + Math.max(0, others) + ' TÊN · KHẢI ' + Math.max(0, Math.round(100 * k.hp / k.max)) + '%';
    if (dist(p.x, p.y, Z.x, Z.y) > 900) return storyFail(m, 'Anh bỏ chạy khỏi đỉnh đèo');
    if (others > 0) return;
    if (k.state === 'down' || k.gone || k.state === 'run') { STORY.f.khai = k.state === 'run'; storySave(); return snv15Down(m); }
    if (m.surr) {
      m.stage = 'choose';
      storyChoice('KHẢI RÂU', 'Kẻ phản bội quỳ trên đỉnh đèo. Anh làm gì?', ['THA CHO KHẢI · nó khai chỗ yếu của Vinh Bạc', 'HẠ KHẢI · kẻ phản bội không có lần hai'], i => {
        STORY.f.khai = i === 0; storySave();
        if (i === 0) { k.state = 'run'; k.surrT = 0; storySay('Khải Râu', 'Vinh Bạc tối nay trên cầu vịnh, chờ tàu chở hàng. Nó chỉ mang ít người thôi.', 3.4); }
        else { k.hp = 0; k.state = 'down'; deathFx(k.x, k.y, 1, 0, false); }
        snv15Down(m);
      });
    }
    return;
  }
  if (m.stage === 'choose') { m.obj = 'Quyết định số phận <b>Khải Râu</b>'; m.sub = ''; return; }
  // down the pass to the foot, Bạch Ưng's cars behind
  m.obj = P.car ? 'Lái xuống <b>chân đèo</b>' : 'Lên <b>xe</b> rồi chạy xuống chân đèo'; m.tgt = P.car ? m.foot : (P.lastCar && !P.lastCar.dead ? P.lastCar : m.foot);
  m.ring = { x: m.foot.x, y: m.foot.y, r: 160 }; m.sub = s2M(p, m.foot);
  if (P.car && dist(P.car.x, P.car.y, m.foot.x, m.foot.y) < 160) {
    storySay('Minh', 'Xuống được rồi. Vinh Bạc… mày chờ đó.', 2.4);
    storyWin(m, 'Thoát khỏi ổ phục kích trên đèo', 400000);
  }
}
function snv15Down(m) {
  m.stage = 'down'; m.ring = null;
  const Z = m.Z, cars = vehicles.filter(v => !v.dead && dist(v.x, v.y, Z.x, Z.y) < 260 && (v === P.lastCar || v.mission));
  if (!cars.length) storyCar('sedan', Z.x + 40, Z.y + 30, Math.PI / 2, { model: 'suv_lx', color: '#3b4a3a' });
  s3Backup(s3BU(), Z.x, Z.y, true, true);
  storySay('Chú Sáu (điện thoại)', 'Xe Bạch Ưng đang lên đèo chặn đường! Chạy xuống ngay!', 2.8);
}

/* ---------- NV16 · Trùm đảo: Vinh Bạc trên cầu vịnh ---------- */
function snv16Start(m) {
  if (!ISLAND) return false;
  const y = RING_BR.y, x = BAY.mid;
  Object.assign(m, { M: { x, y }, stage: 'go', crews: [], vinh: null, surr: false, friend: null });
  if (!P.car) s2Car('sedan', pPos().x, pPos().y, { model: 'suv_lx', color: '#3b4a3a' }, 300);
  m.obj = 'Tới <b>giữa cầu vịnh</b>'; m.tgt = m.M;
  storySay('Đại úy Khánh (điện thoại)', 'Minh, tàu chở hàng của Vinh Bạc cập dưới cầu vịnh lúc hoàng hôn. Tôi sẽ có mặt, nhưng anh tới trước.', 4);
  storySay('Chú Sáu (điện thoại)', 'Trận cuối rồi. Ai thắng trên cây cầu đó thì giữ cả hòn đảo.', 3);
  return true;
}
function snv16Update(m, dt) {
  const p = pPos(), M = m.M, BU = s3BU();
  if (m.stage === 'go') {
    m.sub = s2M(p, M); m.ring = { x: M.x, y: M.y, r: 200 };
    if (dist(p.x, p.y, M.x, M.y) < 1000) {
      m.stage = 'near';
      const n = STORY.f.khai ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const c = s3Crew(BU, M.x, M.y, k ? 4 : 6);
        c.members.forEach((e, j) => { e.x = M.x + (j - 2.5) * 26 + k * 70; e.y = M.y + (j % 2 ? 16 : -16); e.vx = e.vy = 0; });
        m.crews.push(c);
      }
      m.vinh = s3Named(m.crews[0], 'Vinh Bạc', VINH_LOOK, STORY.f.khai ? 1100 : 1500, 'smg');
      const ally = s3Ally();
      m.friend = s3Backup(ally, M.x, M.y, false, true);
      if (m.friend) { m.friend.war = m.crews[0]; m.crews[0].war = m.friend; }
      if (STORY.f.khai) storySay('Minh', 'Khải nói đúng, nó chỉ mang ít người.', 2.2);
      if (STORY.f.na) storySay('Bé Na (bộ đàm)', 'Em chặn đầu cầu bên kia rồi, nó không chạy đâu được!', 2.8);
      if (STORY.f.spared) storySay('Tùng (bộ đàm)', 'Thằng taxi! Trẻ Trâu tới đây, lần này tao trả ơn đủ!', 2.8);
    }
    return;
  }
  const V = m.vinh, others = s3Left(m.crews) - (gangBeaten(V) ? 0 : 1);
  if (m.stage === 'near') {
    m.obj = 'Lên <b>giữa cầu vịnh</b>'; m.tgt = M; m.sub = s2M(p, M); m.ring = { x: M.x, y: M.y, r: 200 };
    if (dist(p.x, p.y, M.x, M.y) < 450) {
      m.stage = 'fight'; m.ring = null; for (const c of m.crews) gangProvoke(c);
      say(V, 'Thằng taxi! Cả đảo này là của tao!', true);
      storySay('Vinh Bạc', 'Sáu tháng trước mày chở người chạy trốn. Giờ mày định chở ai, Minh?', 3.2);
    }
    return;
  }
  if (m.stage === 'fight') {
    if (!m.surr && s3Surrender(V, 0.25, 'Đủ rồi… tao thua.')) { m.surr = true; storySay('Vinh Bạc', 'Mày thắng. Giết tao thì mày thành tao thôi, Minh.', 3); }
    m.obj = m.surr ? 'Dọn nốt <b>Bạch Ưng</b>, Vinh Bạc đã đầu hàng' : 'Hạ <b>Vinh Bạc</b> trên cầu'; m.tgt = gangBeaten(V) ? M : V;
    m.sub = 'CÒN ' + Math.max(0, others) + ' TÊN · VINH BẠC ' + Math.max(0, Math.round(100 * V.hp / V.max)) + '%';
    if (dist(p.x, p.y, M.x, M.y) > 2200) return storyFail(m, 'Anh bỏ trận, Vinh Bạc lên tàu trốn mất');
    if (others > 0) return;
    if (V.state === 'down' || V.gone || V.state === 'run') { STORY.f.boss = 'dead'; storySave(); return storyWin(m, 'Hạ Vinh Bạc trên cầu vịnh', 1500000); }
    if (m.surr) {
      m.stage = 'choose';
      storyChoice('VINH BẠC', 'Trùm Bạch Ưng quỳ giữa cầu, xe công an đang tới. Anh làm gì?', ['GIAO CHO ĐẠI ÚY KHÁNH · để luật xử nó', 'HẠ VINH BẠC · tự tay kết thúc'], i => {
        STORY.f.boss = i === 0 ? 'jail' : 'dead'; storySave();
        if (i === 0) { V.gone = true; storySay('Đại úy Khánh', 'Vinh Bạc, anh bị bắt. Minh… cảm ơn. Lần này đứng đúng phía.', 3.2); }
        else { V.hp = 0; V.state = 'down'; deathFx(V.x, V.y, 1, 0, false); }
        storyWin(m, i === 0 ? 'Vinh Bạc bị bắt trên cầu vịnh' : 'Hạ Vinh Bạc trên cầu vịnh', 1500000);
      });
    }
    return;
  }
  m.obj = 'Quyết định số phận <b>Vinh Bạc</b>'; m.sub = '';
}

/* ---------- the end of Hồi 4 ---------- */
function storyFinale4() {
  const F = STORY.f, D = s3Ally(), jail = F.boss === 'jail';
  STORY.endT = 5;
  STORY.endBig = jail
    ? ['KẾT THÚC HỒI 4 · LUẬT CỦA ĐẢO', 'Vinh Bạc ra tòa, huyết thanh về bệnh viện. Ghế đại ca ' + D.name + ' giờ là của anh, và lần này đứng đúng phía.']
    : ['KẾT THÚC HỒI 4 · TRÙM MỚI', 'Vinh Bạc nằm lại trên cầu vịnh. Cả đảo biết tên anh, và cả đảo sợ anh.'];
  if (jail) storySay('Chú Sáu', 'Hết rồi Minh. Đảo này ngủ yên được một đêm rồi đó.', 3.2);
  else storySay('Chú Sáu', 'Hết rồi Minh. Nhưng giờ tới lượt mày bị người khác nhắm.', 3.2);
  storySay('Thảo (điện thoại)', 'Anh Minh, bệnh viện nhận đủ huyết thanh rồi. Về ăn tối đi, cả nhà chờ.', 3.2);
  storySay('Minh', 'Ừ. Bật đèn taxi lên. Về nhà.', 2.4);
  if (!jail || !F.khai) storySay('', 'Kết thúc yên bình: tha cho Khải ở NV15 và giao Vinh Bạc cho công an ở NV16.', 4);
}
STORY_ACT_END[12] = storyFinale;
STORY_ACT_END[16] = storyFinale4;
STORY_ACTS.push('HỒI 4 · GHẾ TRỐNG');
Object.assign(STORY_AT, {
  13: () => { const H = s3AllyHQ(); return { x: H.x, y: H.y, name: 'trụ sở ' + H.def.name }; },
  15: () => { if (!DEO.nodes) return null; const f = DEO.nodes[0]; return { x: f.x, y: f.y, name: 'chân đèo' }; },
});

STORY_NV.push(
  { name: 'GHẾ TRỐNG', line: 'Đại ca băng đồng minh bị ám sát. Giữ trụ sở qua 3 đợt Bạch Ưng.', text: 'Hồi 4, sáu tháng sau. Đại ca băng đồng minh bị bắn chết, Bạch Ưng kéo tới chiếm trụ sở. Cùng đàn em giữ trụ sở qua 3 đợt xe Bạch Ưng.', start: snv13Start, update: snv13Update, clock: 21, rain: 0.1, act: 'HỒI 4 · GHẾ TRỐNG' },
  { name: 'ĐOÀN XE ĐÊM', line: 'Chặn 3 xe van chở huyết thanh lậu trên đường vành đai phía bắc.', text: 'Ra đường vành đai phía bắc ở chân đèo, đuổi theo 3 xe van trắng của Bạch Ưng chở huyết thanh lậu, phá hết trước khi xe nào tới được cầu vịnh.', start: snv14Start, update: snv14Update, clock: 1, rain: 0.4 },
  { name: 'ĐỈNH ĐÈO', line: 'Khải Râu hẹn gặp trên đỉnh đèo. Một cái bẫy.', text: 'Lái lên đài ngắm cảnh đỉnh đèo gặp Khải Râu. Hắn phản bội, Bạch Ưng phục kích: đánh lui, tha hay hạ Khải, rồi lái xuống chân đèo trước xe truy đuổi.', start: snv15Start, update: snv15Update, clock: 5, rain: 0 },
  { name: 'TRÙM ĐẢO', line: 'Trận cuối với Vinh Bạc giữa cầu vịnh lúc hoàng hôn.', text: 'Lái tới giữa cầu vịnh, đánh Vinh Bạc và Bạch Ưng. Những người anh từng giúp sẽ tới giúp lại. Thắng rồi: giao Vinh Bạc cho công an hay tự tay kết thúc.', start: snv16Start, update: snv16Update, clock: 18, rain: 0 },
);
