/* =========================================================================================
   6y-story.js · CỐT TRUYỆN · HỒI 1 "ĐÊM ĐẦU TIÊN" (COT-TRUYEN.md)
   Four story missions played in turn from the pause menu (CỐT TRUYỆN, #storyScreen):
   NV1 Cuốc xe cuối ca (taxi with Thảo from the port to Chú Sáu's shop, police roadblocks, keep her calm),
   NV2 Tiếng gõ cửa kính (Thảo is bitten; hold the shop with Chú Sáu for 3 waves, barricades),
   NV3 Gara của Chú Sáu (drive to an empty garage at the city edge, clear it, barricade it: the base),
   NV4 Chuyến van cứu người (van to the hospital, 12 survivors board, back to the base; the act ends).
   A story mission is a G.mission with id 'story' (missionUpdate/missionTarget in 2-game.js know it).
   Its own people are allies in `soldiers` with e.story (never removed by the base garrison, never shot
   at by the base), its zombies have z.story (kept by night or day), its cars carry the people inside in
   v.story (drawn by vanRiders). The night is held at 23:00 while it runs. Lines of dialogue go through
   storySay into the subtitle box #subs. Progress (STORY.done) is kept in localStorage 'pkn-story'.
   ========================================================================================= */

/* ---------- state, people, places ---------- */
const STORY_KEY = 'pkn-story';
const STORY = { done: 0, live: null, next: null, endT: 0, endBig: null, actors: [], cars: [], crews: [], bars: 0, barsOn: false, subs: [], sub: null, subT: 0, clock: undefined, rain: undefined, blot: undefined, fails: 0, auto: false, retry: null,
  f: { ally: -1, spared: false, na: false, saved: 0 } };   // f: the choices of the story (6zd-story2.js), kept in 'pkn-story2'
const STORY_N = 20, STORY_GAP = 0.6;   // seconds between two story missions
try { STORY.done = clamp(parseInt(localStorage.getItem(STORY_KEY), 10) || 0, 0, STORY_N); Object.assign(STORY.f, JSON.parse(localStorage.getItem('pkn-story2') || '{}')); } catch (e) { /* ignore */ }
function storySave() { try { localStorage.setItem(STORY_KEY, String(STORY.done)); localStorage.setItem('pkn-story2', JSON.stringify(STORY.f)); } catch (e) { /* ignore */ } }
const STORY_SHOP = () => CONTACTS.find(c => c.id === 'truy');            // Chú Sáu's shop in the centre
const THAO_LOOK = { shirt: '#e88fb0', pants: '#2b2b33', skin: '#efcfae', hair: '#2a1a12', hat: false, fem: true };
for (const c of CONTACTS) if (c.who && !c.look.who) c.look.who = c.who;   // the body goes by the name (rpOf)
const SAU_LOOK = CONTACTS.find(c => c.id === 'truy').look;
const TU_LOOK = CONTACTS.find(c => c.id === 'xeom').look;
const HUNG_LOOK = { shirt: '#f2f4f5', pants: '#5a6b7a', skin: '#d8ab82', hair: '#2b2b2b', hat: false, fem: false };
// the garage at the city edge: a one-lot block on the rim, 1.8–3.4 km from the shop, on its pavement
// facing the city (picked with its own random numbers, so nothing else in the city moves)
const STORY_GARA = (() => {
  const R = mulberry32(4417), shop = STORY_SHOP(), keep = [...GANG_HQ, ...SHOPS, ...CONTACTS, ...paintZones, ...BIZ];
  const find = (d0, d1, rimOnly) => {
    const out = [];
    for (const r of regions) {
      if (r.type !== 'block' || !r.loop || r.east || r.i0 !== r.i1 || r.j0 !== r.j1) continue;
      if (rimOnly && !(r.i0 === 0 || r.j0 === 0 || r.i1 === NL - 1 || r.j1 === NL - 1)) continue;
      const L = r.loop, cx = (L.x0 + L.x1) / 2, cy = (L.y0 + L.y1) / 2, mx = SPAN / 2 - cx, my = SPAN / 2 - cy;
      let x, y, a;
      if (Math.abs(mx) > Math.abs(my)) { x = mx > 0 ? L.x1 : L.x0; y = cy; a = mx > 0 ? 0 : Math.PI; }
      else { x = cx; y = my > 0 ? L.y1 : L.y0; a = my > 0 ? Math.PI / 2 : -Math.PI / 2; }
      const d = dist(x, y, shop.x, shop.y);
      if (d < d0 || d > d1 || solidAt(x, y) || keep.some(o => dist(o.x, o.y, x, y) < 350)) continue;
      out.push({ x, y, a, r: 60, reg: r });
    }
    return out;
  };
  let c = find(1800, 3400, true); if (!c.length) c = find(1500, 4200, false);
  const g = c[Math.floor(R() * c.length)] || { x: shop.x + 1500, y: shop.y, a: 0, r: 60, reg: null };
  g.name = 'GARA CHÚ SÁU';
  return g;
})();
const storyOn = () => !!(G.mission && G.mission.id === 'story');
const storyBarsOn = () => storyOn() && STORY.barsOn;
const storyBase = () => STORY.done >= 3;
// the base: G at the garage opens the garage screen (paint, repair, tune, stored cars)
function storyBaseNear() {
  if (!storyBase() || ZG.on || !P.active) return null;
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y;
  return dist(px, py, STORY_GARA.x, STORY_GARA.y) < STORY_GARA.r + 20 ? STORY_GARA : null;
}

/* ---------- the subtitle box ---------- */
function storySay(who, text, dur) { STORY.subs.push({ who, text, dur: dur || clamp(text.length * 0.065, 2.6, 6) }); }
function storySubsTick(dt) {
  const el = document.getElementById('subs'); if (!el) return;
  if (STORY.sub) { STORY.subT -= dt; if (STORY.subT <= 0) STORY.sub = null; }
  if (!STORY.sub && STORY.subs.length) {
    STORY.sub = STORY.subs.shift(); STORY.subT = STORY.sub.dur; { const d = voxStory(STORY.sub.who, STORY.sub.text); if (d) STORY.subT = Math.max(STORY.subT, d + 0.35); }
    el.innerHTML = ''; if (STORY.sub.who) { const b = document.createElement('b'); b.textContent = STORY.sub.who + ': '; el.appendChild(b); }
    el.appendChild(document.createTextNode(STORY.sub.text));
  }
  const show = !!STORY.sub && G.state === 'play';
  if (el.hidden === show) el.hidden = !show;
}

/* ---------- people and zombies of the story ---------- */
function storyActor(name, look, x, y, o) {
  if (look && !look.pk) look.pk = { h: [], b: null, n: null };   // no random bags or masks on people of the story
  const e = makeAlly('soldier', x, y, look, Object.assign({ story: true, name, hp: 200, max: 200, spd: 122, state: 'guard' }, o));
  soldiers.push(e); STORY.actors.push(e); return e;
}
const storyAlive = e => e && soldiers.includes(e) && e.state !== 'down' && !e.gone;
function storyZombie(x, y, kind) {
  const z = spawnZombie(x + rr(-14, 14), y + rr(-14, 14), kind || 'walker');
  Object.assign(z, { story: true, roam: false, wave: false, born: G.t - 30, march: true });
  return z;
}
const storyZAlive = () => { let n = 0; for (const z of zombies) if (z.story && z.state !== 'dead') n++; return n; };
// a crossing in town r0–r1 from (cx, cy), out of sight (and toward angle `dir` if given)
function storyZNode(cx, cy, r0, r1, dir) {
  const ok = (n, cone, far, seen) => {
    if (n.land || n.town || n.east || n.x < 0 || n.x > SPAN || n.y < 0 || n.y > SPAN) return false;
    const d = dist(n.x, n.y, cx, cy); if (d < r0 || d > (far || r1) || (!seen && inView(n.x, n.y, 60))) return false;
    return !cone || Math.abs(wrapAng(Math.atan2(n.y - cy, n.x - cx) - dir)) < 1.1;
  };
  let c = dir === undefined ? [] : nodes.filter(n => ok(n, true));
  if (!c.length) c = nodes.filter(n => ok(n, false));
  if (!c.length) c = nodes.filter(n => ok(n, false, r1 * 1.6));
  // every junction in sight (the long view of the HIGH level): the farthest one, or the wave would never come
  if (!c.length) c = nodes.filter(n => ok(n, false, 0, true)).sort((q, w) => dist2(w.x, w.y, cx, cy) - dist2(q.x, q.y, cx, cy)).slice(0, 2);
  return c.length ? pick(c) : null;
}
function storyZGroup(cx, cy, r0, r1, kinds, dir) {
  const n = storyZNode(cx, cy, r0, r1, dir); if (!n) return 0;
  for (const k of kinds) storyZombie(n.x, n.y, k);
  return kinds.length;
}
function storyCar(type, x, y, a, o) {
  for (let k = vehicles.length - 1; k >= 0; k--) { const q = vehicles[k]; if (q !== P.car && !q.keep && !q.mission && !(q.riders && q.riders.length) && q.driver !== 'player' && dist(q.x, q.y, x, y) < 70) removeVehicle(k); }
  const v = makeVehicle(type, x, y, a, Object.assign({ role: 'player', mission: true }, o));
  v.keep = true; v.story = []; STORY.cars.push(v);
  return v;
}
// put the player somewhere (out of any car), with a short fade
function storyPlace(x, y, a) {
  if (P.car) exitCar(true);
  P.board = P.alight = null; P.x = x; P.y = y; P.a = a; P.aimYaw = a; P.vx = P.vy = 0; P.downT = 0;
  CAM.yaw = a; CAM.userT = 0; cam.x = x; cam.y = y; fadeFlash();
  for (const m of mates) if (!m.inCar) { const s = freeSpotNear(x, y, 30, 80, false); if (s) { m.x = s.x; m.y = s.y; m.path = null; } }
}
// a story mission over (won, failed or dropped): its people, zombies, barricades and cars go
function storyClean(keepNight) {
  for (const e of STORY.actors) { const k = soldiers.indexOf(e); if (k >= 0) soldiers.splice(k, 1); }
  STORY.actors.length = 0;
  for (const z of zombies) if (z.story) z.remove = true;
  for (const v of STORY.cars) {
    v.story = null; v.keep = false;
    if (v.storyRB && v.ai) { v.ai.parked = false; v.storyRB = false; }
  }
  STORY.cars.length = 0;
  for (const c of STORY.crews) { for (const e of c.members) if (!e.inCar) e.gone = true; const k = GANG.crews.indexOf(c); if (k >= 0 && c.members.every(e => e.gone || e.state === 'down')) GANG.crews.splice(k, 1); c.hate = 0; }
  STORY.crews.length = 0;
  if (STORY.blot !== undefined) { BLOT.on = STORY.blot; STORY.blot = undefined; }
  if (typeof SCHOICE !== 'undefined' && SCHOICE.cb) { SCHOICE.cb = null; showScreen('choiceScreen', false); if (G.state === 'choice') G.state = 'play'; }
  STORY.barsOn = false; STORY.bars = 0;
  if (!ZG.on) BARS.length = 0;
  if (!keepNight && STORY.clock !== undefined) { G.clockLock = STORY.clock; STORY.clock = undefined; }
  if (!keepNight && STORY.rain !== undefined) { G.rainLock = STORY.rain; STORY.rain = undefined; }
}

/* ---------- start, update, win ---------- */
function storyWhy(k) {
  if (k > STORY.done + 1) return 'Xong NV' + (k - 1) + ' trước đã';
  if (G.mission && G.mission.id !== 'story') return 'Anh đang làm việc khác';
  if (ZG.on || HORDE.on || BRAWL.on) return 'Đang có sự kiện, kết thúc sự kiện trước';
  if (G.over || !P.active) return 'Chưa chơi được lúc này';
  return '';
}
// (người dùng yêu cầu: nhiệm vụ đi thành một đường thẳng, nối đuôi nhau, không cắt ghép cảnh) a mission
// that starts somewhere else is not jumped to: first the player drives there (the GPS shows the way,
// STORY_LEAD_R), and the mission begins on arrival, where the last one left off. STORY_AT[k]: where
// mission k begins ({ x, y, name }), or nothing (it begins where the player is).
const STORY_LEAD_R = 220;
const storyPos = () => (P.car ? { x: P.car.x, y: P.car.y } : { x: P.x, y: P.y });
const storyGara = () => ({ x: STORY_GARA.x, y: STORY_GARA.y, name: 'gara căn cứ' });
const STORY_AT = {
  1: () => { const port = EREGIONS.find(r => r.type === 'port'); if (!port) return null;
    const s = roadSpot(port.cx, port.cy, 0, 700, 'taxi', false) || roadSpot(port.cx, port.cy, 0, 1500, 'taxi', false);
    return s ? { x: s.x, y: s.y, a: s.a, name: 'cổng cảng (đón khách)', spot: s } : null; },
  2: () => { const S = STORY_SHOP(); return { x: S.x, y: S.y, name: 'tiệm Chú Sáu' }; },
  3: () => { const S = STORY_SHOP(); return { x: S.x, y: S.y, name: 'tiệm Chú Sáu' }; },
  4: storyGara, 5: storyGara, 7: storyGara, 8: storyGara, 9: storyGara, 10: storyGara, 11: storyGara, 12: storyGara,
  6: () => { if (typeof BROAD === 'undefined' || BROAD.length < 30) return null; const A = BROAD[12]; return { x: A.x, y: A.y, name: 'vạch xuất phát đường đua' }; },
};
function storyStart(k, chained) {
  const why = storyWhy(k); if (why) { toast(why, 2.5); sfxFail(); return false; }
  if (G.mission) { STORY.live = null; endMission(false, '', 0, true); }
  storyClean(true);
  STORY.next = null; STORY.endT = 0;
  if (!chained) { STORY.subs.length = 0; STORY.sub = null; STORY.subT = 0; }   // the lines of a mission left behind
  if (STORY.clock === undefined) STORY.clock = G.clockLock;
  const N = STORY_NV[k - 1], ck0 = G.clockLock, ck1 = (N.clock != null ? N.clock : 23) * 60;
  // one mission runs into the next: the hours slide by in a few seconds instead of a jump
  G.clockLock = ck1; STORY.ck = chained && typeof ck0 === 'number' && ck0 !== ck1 ? { a: ck0, d: (ck1 - ck0 + 1440) % 1440, t: 0, b: ck1 } : null;
  if (N.rain != null) { if (STORY.rain === undefined) STORY.rain = G.rainLock; G.rainLock = N.rain; }
  setStars(0); P.jack = null; STORY.retry = null;
  const m = { id: 'story', nv: k, c: null, stage: '', time: 0, obj: '', sub: '', earned: 0, tgt: null };
  // somewhere else: drive there first (no cut)
  const at = STORY_AT[k] ? STORY_AT[k]() : null, p = storyPos();
  if (at && !STORY.noLead && dist(p.x, p.y, at.x, at.y) > STORY_LEAD_R) {   // (noLead: tests that jump straight in)
    Object.assign(m, { lead: at, stage: 'lead', obj: 'Tới <b>' + at.name + '</b> để bắt đầu NV' + k, tgt: { x: at.x, y: at.y } });
    G.mission = m; STORY.live = m; STORY.leadAt = at;
    mprogNew(N.act && !m.led ? N.act : '', 'Đi tới ' + at.name + ' (theo GPS) để bắt đầu');
    sfxStart();
    return true;
  }
  STORY.leadAt = at;
  return storyBegin(m, chained);
}
// the mission itself, with the player where it begins
function storyBegin(m, chained) {
  const k = m.nv, N = storyDef(k);
  if (!N.start(m)) { STORY.leadAt = null; storyClean(false); toast('Chưa bắt đầu được, thử lại sau', 2.5); return false; }
  STORY.leadAt = null;
  G.mission = m; STORY.live = m;
  mprogNew(N.act && !m.led ? N.act : '', N.line);
  sfxStart();
  return true;
}
function storyUpdate(m, dt) {
  if (m.lead) {
    const p = storyPos();
    if (dist(p.x, p.y, m.lead.x, m.lead.y) < STORY_LEAD_R) {
      Object.assign(m, { lead: null, led: true, stage: '', obj: '', tgt: null });
      if (!storyBegin(m, true)) { STORY.live = null; endMission(false, 'Chưa bắt đầu được nhiệm vụ, thử lại sau'); }
    }
    return;
  }
  storyDef(m.nv).update(m, dt);
}
function storyTarget(m) { return m.tgt; }
function storyWin(m, text, pay) {
  STORY.live = null;
  STORY.done = Math.max(STORY.done, m.nv); storySave();
  G.storyWins = (G.storyWins || 0) + 1;
  const last = m.nv >= STORY_NV.length;
  endMission(true, text, pay);
  storyClean(!last);
  if (last) { (STORY_ACT_END[m.nv] || storyFinale)(); return; }
  // (người dùng yêu cầu: nhiệm vụ chính nối thành một chuỗi liền, không nghỉ giữa các hồi) the next mission starts
  // at once; the end of an act is told in the subtitles while the player is already on the way
  if (STORY_ACT_END[m.nv]) { STORY_ACT_END[m.nv](); STORY.endT = 0; if (STORY.endBig) storySay('', STORY.endBig[0] + '. ' + STORY.endBig[1], 6); STORY.endBig = null; }
  STORY.next = { nv: m.nv + 1, t: STORY_GAP, act: STORY_NV[m.nv].act };
  toast('✓ Xong NV' + m.nv + ' · +' + fmtMoney(pay || 0), 3.5);
}
function storyFail(m, text) { STORY.live = null; endMission(false, text); }
// every frame: subtitles, a story mission that ended without a win (down, quit), the next one in turn
function storyTick(dt) {
  if (STORY.ck) { const c = STORY.ck; c.t = Math.min(1, c.t + dt / 7); if (!STORY.live) STORY.ck = null; else if (c.t >= 1) { G.clockLock = c.b; STORY.ck = null; } else G.clockLock = (c.a + c.d * c.t * c.t * (3 - 2 * c.t)) % 1440; }
  storySubsTick(dt);
  const bb = storyBarsOn(); if (document.body.classList.contains('sbar') !== bb) document.body.classList.toggle('sbar', bb);
  if (STORY.live && G.mission !== STORY.live) {
    const k = STORY.live.nv; STORY.live = null;
    if (k === 0) { storyClean(false); STORY.subs.length = 0; if (HT.md === 1) mdDone(true); return; }   // the opening left (6zzx-modau.js)
    STORY.fails++;
    storyClean(false); STORY.next = null; STORY.subs.length = 0;
    // played through from the start button: the same mission again by itself (once the player is back on their feet)
    if (STORY.auto) { STORY.retry = { nv: k, t: 2.5 }; toast('Chơi lại NV' + k + ' sau ít giây…', 4); }
    else toast('Nhiệm vụ truyện thất bại · Esc → CỐT TRUYỆN để chơi lại NV' + k, 4.5);
  }
  if (STORY.retry) {
    if (G.mission || ZG.on || HORDE.on || BRAWL.on) STORY.retry = null;
    else if (G.state === 'play' && !G.over && P.active) { STORY.retry.t -= dt; if (STORY.retry.t <= 0) { const k = STORY.retry.nv; STORY.retry = null; if (!storyStart(k, true)) STORY.retry = { nv: k, t: 8 }; } }
  }
  if (STORY.next) {
    if (G.mission || ZG.on || HORDE.on || BRAWL.on) { STORY.next = null; storyClean(false); return; }
    if (G.state === 'play' && !G.over) {
      STORY.next.t -= dt;
      // Hồi 5 opens with a film scene: the last words of Hồi 4 are heard first, not over its pictures
      if (STORY.next.t <= 0 && !(STORY.next.nv >= 17 && (STORY.sub || STORY.subs.length))) { const k = STORY.next.nv; STORY.next = null; if (!storyStart(k, true)) storyClean(false); }
    }
  }
  if (STORY.endT > 0) { STORY.endT -= dt; if (STORY.endT <= 0 && STORY.endBig) bigMsg(STORY.endBig[0], STORY.endBig[1], 'zom', 7); }
}
// the end of Hồi 1 (after NV4) and of Hồi 2 (after NV9): the lines, then the act's title, then the next act
const STORY_ACT_END = { 4: storyEnding, 9: storyAct2End };
function storyAct2End() {
  STORY.endT = 4; STORY.endBig = ['HẾT HỒI 2 · CUỐN SỔ CỦA THẢO', 'Huyết thanh nằm trong xe thép ở cảng. 48 giờ nữa không quân ném bom cả thành phố.'];
  storySay('Thảo', 'Anh Minh… cuốn sổ của ba em. Ba làm ở phòng thí nghiệm, có ghi chỗ cất huyết thanh.', 4);
  storySay('Bác sĩ Hùng', 'Xe thép của công an, ở bãi container ngoài cảng. Có nó thì chữa được người bị cắn.', 3.8);
  storySay('Thiếu tá Phong (đài)', 'Thông báo toàn vùng cách ly: sau 48 giờ, không quân sẽ ném bom làm sạch thành phố.', 4.2);
  storySay('Chú Sáu', 'Bốn mươi tám giờ. Muốn sống thì phải bắt tay với cả công an.', 3.2);
}
function storyEnding() {
  STORY.endT = 4; STORY.endBig = ['HẾT HỒI 1 · VÀNH ĐAI ĐỎ', 'Mọi cây cầu ra khỏi thành phố đã bị phong tỏa. Gara Chú Sáu là nhà của anh từ đêm nay.'];
  storySay('Đài', 'Đây là Thiếu tá Phong, Bộ chỉ huy Vành Đai Đỏ. Toàn bộ cầu ra khỏi thành phố đã bị phong tỏa.', 5);
  storySay('Đài', 'Không ai được rời khỏi vùng cách ly. Nhắc lại: không ai được rời đi.', 4.5);
  storySay('Chú Sáu', 'Vậy là mình bị nhốt trong này rồi…', 3.2);
  storySay('Bác sĩ Hùng', 'Thảo còn sốt, nhưng chưa biến. Tôi cần thuốc ở kho bệnh viện quân y… (HẾT HỒI 1)', 5);
}

/* ---------- NV1 · Cuốc xe cuối ca ---------- */
function snv1Start(m) {
  const port = EREGIONS.find(r => r.type === 'port'), shop = STORY_SHOP(); if (!port) return false;
  // (no cut) the taxi stops by the player at the port: the spot driven to, or one close by
  const p0 = storyPos(), at = STORY.leadAt && STORY.leadAt.spot;
  const s = (dist(p0.x, p0.y, port.cx, port.cy) < 1600 && (roadSpot(p0.x, p0.y, 20, 160, 'taxi', false) || at))
    || roadSpot(port.cx, port.cy, 0, 700, 'taxi', false) || roadSpot(port.cx, port.cy, 0, 1500, 'taxi', false); if (!s) return false;
  const old = P.car;
  const v = storyCar('taxi', s.x, s.y, s.a, {});
  v.story.push(THAO_LOOK); v.hp = v.maxHp = Math.max(v.maxHp, 320);
  if (dist(p0.x, p0.y, s.x, s.y) > 300) storyPlace(s.x, s.y, s.a); else if (old) exitCar(true);
  enterCar(v);
  Object.assign(m, { car: v, dest: { x: shop.x, y: shop.y }, d0: dist(s.x, s.y, shop.x, shop.y), stage: 'go', time: 480, calm: 100, lastHp: v.hp, rbs: [], zN: 0, saidN: 0, outT: 0 });
  // two police roadblocks across roads on the way (at ~40% and ~70% of the straight line)
  for (const f of [0.42, 0.72]) {
    const px = lerp(s.x, shop.x, f), py = lerp(s.y, shop.y, f);
    let best = null, bd = 1e9;
    for (const n of nodes) { if (n.land || n.town || n.east || !n.nb.length || n.x < 0 || n.x > SPAN) continue; const d = dist(n.x, n.y, px, py); if (d < bd) { bd = d; best = n; } }
    if (!best || bd > 600) continue;
    let nb = best.nb[0], nd = 1e18; for (const k of best.nb) { const q = nodes[k], dd = dist2(q.x, q.y, s.x, s.y); if (dd < nd) { nd = dd; nb = k; } }
    const Q = nodes[nb], ra = Math.atan2(Q.y - best.y, Q.x - best.x), cx = best.x + Math.cos(ra) * 70, cy = best.y + Math.sin(ra) * 70, nx = -Math.sin(ra), ny = Math.cos(ra);
    const rb = { x: cx, y: cy, cars: [], hit: false };
    for (const side of [-1, 1]) {
      const x = cx + nx * side * 22, y = cy + ny * side * 22;
      if (solidAt(x, y) || anyVehicleNear(x, y, 24)) continue;
      const pv = makeVehicle('police', x, y, ra + Math.PI / 2 + (side > 0 ? 0.25 : -0.25), { driver: 'ai', role: 'police' });
      makePoliceAI(pv, best.id, nb, false); pv.ai.parked = true; pv.siren = true; pv.keep = true; pv.storyRB = true;
      pv.vx = pv.vy = 0; pv.vf = pv.speed = 0; STORY.cars.push(pv); rb.cars.push(pv);
    }
    if (rb.cars.length) m.rbs.push(rb);
  }
  m.obj = 'Chở <b>Thảo</b> về tiệm Chú Sáu'; m.tgt = m.dest;
  storySay('Đài', '…khuyến cáo người dân không ra đường sau 22 giờ. Một số khu vực đang bị phong tỏa vì dịch bệnh lạ…', 4.5);
  storySay('Thảo', 'Anh chở em về tiệm Chú Sáu ở trung tâm nha. Chú em đang chờ.', 3.4);
  storySay('Minh', 'Ngồi yên nhé. Đêm nay phố lạ thật.', 2.6);
  storySay('', 'Lái êm để Thảo bình tĩnh. Thấy chốt công an thì đi đường khác.', 3.6);
  return true;
}
function snv1Update(m, dt) {
  const v = m.car;
  if (!vehicles.includes(v) || v.dead) return storyFail(m, 'Xe taxi hỏng nặng, Thảo hoảng loạn bỏ chạy');
  m.time -= dt;
  if (m.time <= 0) return storyFail(m, 'Đi lâu quá, Thảo gọi người nhà tới đón');
  // calm: knocks and sirens scare her, a smooth ride brings her round
  const dh = m.lastHp - v.hp; m.lastHp = v.hp;
  if (dh > 0) { m.calm -= dh * 0.9; if (dh > 6 && G.t - (m.yellT || 0) > 3) { m.yellT = G.t; storySay('Thảo', pick(['Anh ơi chạy từ từ thôi!', 'Trời ơi! Em sợ quá…', 'Đâm vào cái gì vậy anh?!']), 2.2); } }
  if (G.stars > 0) m.calm -= 1.6 * dt;
  else if (P.car === v && v.speed < 260) m.calm = Math.min(100, m.calm + 1.5 * dt);
  if (m.calm <= 0) return storyFail(m, 'Thảo hoảng loạn mở cửa nhảy khỏi xe');
  // out of the taxi: back in, or she leaves
  m.outT = P.car === v ? 0 : m.outT + dt;
  if (m.outT > 25) return storyFail(m, 'Anh bỏ Thảo lại một mình trong xe');
  const d = dist(v.x, v.y, m.dest.x, m.dest.y), prog = 1 - d / m.d0;
  // the roadblocks: too close and the police want a word
  for (const rb of m.rbs) {
    if (rb.hit || dist(v.x, v.y, rb.x, rb.y) > 150) continue;
    rb.hit = true; if (G.stars < 2) setStars(2);
    for (const pv of rb.cars) if (pv.ai) { pv.ai.parked = false; pv.ai.chase = true; pv.storyRB = false; }
    storySay('Loa công an', 'Xe taxi kia! Dừng lại kiểm tra! Khu vực đang phong tỏa!', 3);
    storySay('Thảo', 'Đừng dừng anh ơi, chú em đang chờ!', 2.4);
  }
  // on the way: the radio, then the first of them in the street
  if (m.saidN === 0 && prog > 0.2) { m.saidN = 1; storySay('Đài', '…bệnh nhân có biểu hiện hung hãn, cắn người. Đề nghị tránh xa đám đông…', 4); storySay('Thảo', 'Cắn người? Đài nói gì kỳ vậy anh…', 2.6); }
  if (m.zN === 0 && prog > 0.5) {
    m.zN = 1;
    const ang = Math.atan2(m.dest.y - v.y, m.dest.x - v.x);
    storyZGroup(v.x, v.y, 380, 750, ['walker', 'walker', 'walker', 'runner'], ang);
    storySay('Thảo', 'Anh ơi… người kia sao vậy? Họ… họ đang cắn nhau kìa!', 3.2);
    storySay('Minh', 'Đừng nhìn. Bám chặt vào.', 2.2);
  }
  if (m.saidN === 1 && prog > 0.8) { m.saidN = 2; storySay('Thảo', 'Gần tới rồi, tiệm có biển vàng đó anh!', 2.4); }
  m.obj = P.car !== v ? 'Quay lại <b>xe taxi</b>, Thảo đang chờ' : G.stars > 0 ? 'Cắt đuôi <b>công an</b> rồi mới về tiệm' : 'Chở <b>Thảo</b> về tiệm Chú Sáu';
  m.tgt = P.car !== v ? v : m.dest;
  m.sub = 'THẢO BÌNH TĨNH ' + Math.max(0, Math.round(m.calm)) + '% · ' + Math.round(d * 0.1) + ' M · ' + fmtTime(m.time);
  if (P.car === v && d < 90 && G.stars === 0) {
    if (Math.abs(v.vf || 0) < 40) return storyWin(m, 'Đưa Thảo về tới tiệm Chú Sáu', 100000);
    hintFlash('CHẠY CHẬM LẠI, DỪNG TRƯỚC TIỆM');
  }
}

/* ---------- NV2 · Tiếng gõ cửa kính ---------- */
const NV2_WAVES = [['walker', 'walker', 'walker', 'walker', 'walker'], ['walker', 'walker', 'walker', 'runner', 'walker', 'runner', 'walker'], ['walker', 'runner', 'walker', 'walker', 'tank', 'walker', 'runner', 'walker', 'walker']];
function snv2Start(m) {
  const S = STORY_SHOP(), fx = Math.cos(S.a), fy = Math.sin(S.a);
  const px = S.x + fx * 30, py = S.y + fy * 30;
  if (dist(P.car ? P.car.x : P.x, P.car ? P.car.y : P.y, S.x, S.y) > 300) storyPlace(px, py, S.a + Math.PI);
  else if (P.car) { const v = P.car; exitCar(true); if (v.story) v.story.length = 0; }
  for (const v of vehicles) if (v.story) v.story = null;
  const sau = storyActor('Chú Sáu', SAU_LOOK, S.x, S.y, { hp: 420, max: 420, inf: true, post: { x: S.x + fx * 6, y: S.y + fy * 6, a: S.a }, a: S.a });
  allyGive(sau, 'shotgun'); sau.inf = true;
  const tx = S.x - fy * 22, ty = S.y + fx * 22;
  const thao = storyActor('Thảo', THAO_LOOK, solidAt(tx, ty) ? S.x + fy * 22 : tx, solidAt(tx, ty) ? S.y - fx * 22 : ty, { state: 'down', downT: 1e9, hp: 1, thinkT: 1e9 });
  P.ammo.machete = Infinity; P.weapon = 'machete';
  STORY.barsOn = true; STORY.bars = 4;
  Object.assign(m, { sau, thao, S, stage: 'prep', time: 35, wave: -1, toSpawn: [], spawnT: 0, breakT: 0, dir: 0, farT: 0 });
  m.obj = 'Dựng <b>rào chắn</b> quanh tiệm'; m.tgt = { x: S.x, y: S.y };
  storySay('Thảo', 'Lúc nãy… có người túm tay em… cắn một cái…', 3.2);
  storySay('Chú Sáu', 'Trời đất! Để nó nằm đó. Minh, cầm cây đao này!', 3);
  storySay('Chú Sáu', 'Lấy ván chặn mấy lối vào (' + (IN.touch ? 'nút RÀO' : 'phím B') + '). Tụi nó sắp tới!', 3.4);
  return true;
}
function snv2Update(m, dt) {
  if (!storyAlive(m.sau)) return storyFail(m, 'Chú Sáu gục ngã trước cửa tiệm');
  const dS = dist(P.x, P.y, m.S.x, m.S.y);
  m.farT = dS > 600 ? m.farT + dt : 0;
  if (m.farT > 12) return storyFail(m, 'Anh bỏ tiệm lại, Chú Sáu không trụ nổi');
  if (m.stage === 'prep') {
    m.time -= dt;
    const placed = 4 - STORY.bars;
    m.obj = 'Dựng <b>rào chắn</b> quanh tiệm · ' + placed + '/4';
    m.sub = (IN.touch ? 'NÚT RÀO' : 'PHÍM B') + ' · ZOMBIE TỚI SAU ' + Math.max(0, Math.ceil(m.time)) + ' GIÂY';
    if (placed >= 4 || m.time <= 0) { m.stage = 'wave'; m.breakT = placed >= 4 ? 3 : 0; }
    return;
  }
  const alive = storyZAlive();
  if (m.wave < 0 || (!m.toSpawn.length && alive === 0)) {
    if (m.wave >= NV2_WAVES.length - 1) {
      storySay('Chú Sáu', 'Hết rồi… tạm thời. Ở đây không trụ nổi tới sáng đâu.', 3);
      return storyWin(m, 'Giữ được tiệm Chú Sáu qua 3 đợt', 150000);
    }
    m.breakT -= dt;
    m.obj = 'Đợt <b>' + (m.wave + 2) + '/3</b> sắp tới'; m.sub = 'CÒN ' + Math.max(0, Math.ceil(m.breakT)) + ' GIÂY · ĐỨNG GẦN TIỆM';
    if (m.breakT > 0) return;
    m.wave++; m.toSpawn = NV2_WAVES[m.wave].slice(); m.spawnT = 0; m.dir = rr(0, TAU); m.breakT = 8;
    if (m.wave === 0) storySay('Chú Sáu', 'Tới rồi kìa! Đứng sau rào mà chém!', 2.6);
    if (m.wave === 1) storySay('Thảo', 'Chú ơi… tay con nóng quá…', 2.6);
    if (m.wave === 2) { storySay('Chú Sáu', 'Con to kia! Coi chừng nó phá rào!', 2.8); }
  }
  // the wave walks in from one side, a few at a time
  m.spawnT -= dt;
  if (m.toSpawn.length && m.spawnT <= 0) { m.spawnT = 1.4; const kinds = m.toSpawn.splice(0, Math.min(2, m.toSpawn.length)); if (!storyZGroup(m.S.x, m.S.y, 380, 700, kinds, m.dir)) m.toSpawn.unshift(...kinds); }
  m.obj = 'Giữ tiệm · đợt <b>' + (m.wave + 1) + '/3</b>';
  m.sub = 'CÒN ' + (alive + m.toSpawn.length) + ' ZOMBIE · CHÚ SÁU ' + Math.round(100 * m.sau.hp / m.sau.max) + '%';
}

/* ---------- NV3 · Gara của Chú Sáu ---------- */
function snv3Spots() {
  const g = STORY_GARA, fx = Math.cos(g.a), fy = Math.sin(g.a), sx = -fy, sy = fx, out = [];
  for (const [f, s] of [[40, -70], [40, 70], [0, -140], [0, 140]]) {
    let x = g.x + fx * f + sx * s, y = g.y + fy * f + sy * s;
    if (solidAt(x, y)) { x = g.x + fx * (f + 30) + sx * s * 0.7; y = g.y + fy * (f + 30) + sy * s * 0.7; }
    out.push({ x, y, ok: false });
  }
  return out;
}
function snv3Start(m) {
  const S = STORY_SHOP();
  if (dist(P.car ? P.car.x : P.x, P.car ? P.car.y : P.y, S.x, S.y) > 400) storyPlace(S.x + Math.cos(S.a) * 30, S.y + Math.sin(S.a) * 30, S.a);
  const s = roadSpot(P.x, P.y, 30, 400, 'hatch', false) || roadSpot(P.x, P.y, 30, 900, 'hatch', false); if (!s) return false;
  const v = storyCar('hatch', s.x, s.y, s.a, { color: '#6b6f75' });
  v.story.push(SAU_LOOK, THAO_LOOK);
  Object.assign(m, { car: v, stage: 'car', zs: false, spots: snv3Spots(), sau: null, trickle: 0, t: 0 });
  m.obj = 'Lên <b>xe của Chú Sáu</b>'; m.tgt = v;
  storySay('Chú Sáu', 'Ngoài rìa thành phố có cái gara cũ của chú, tường dày, cửa sắt. Mình qua đó.', 3.8);
  storySay('Chú Sáu', 'Chú bế con Thảo ra xe rồi. Con lái đi!', 2.6);
  return true;
}
function snv3Update(m, dt) {
  const v = m.car, g = STORY_GARA;
  m.t += dt;
  if (m.stage === 'car' || m.stage === 'go') {
    if (!vehicles.includes(v) || v.dead) return storyFail(m, 'Xe Chú Sáu nổ tung');
    if (m.stage === 'car' && P.car === v) { m.stage = 'go'; storySay('Chú Sáu', 'Rẽ ra đường lớn, đi về phía rìa thành phố.', 2.6); }
    const d = dist(v.x, v.y, g.x, g.y);
    if (m.stage === 'go') {
      m.obj = P.car === v ? 'Lái tới <b>gara Chú Sáu</b>' : 'Quay lại <b>xe của Chú Sáu</b>'; m.tgt = P.car === v ? g : v;
      m.sub = Math.round(d * 0.1) + ' M TỚI GARA';
      // they are already in the yard before the car comes round the corner
      if (!m.zs && d < 750) { m.zs = true; for (let k = 0; k < 6; k++) { const z = storyZombie(g.x + rr(-120, 120), g.y + rr(-120, 120), k === 5 ? 'runner' : 'walker'); if (solidAt(z.x, z.y)) { z.x = g.x + Math.cos(g.a) * rr(40, 90); z.y = g.y + Math.sin(g.a) * rr(40, 90); } z.roam = true; z.born = G.t; } storySay('Chú Sáu', 'Có mấy đứa lảng vảng trước gara. Dọn tụi nó đi!', 2.8); }
      if (P.car === v && d < 110 && Math.abs(v.vf || 0) < 50) {
        m.stage = 'clear'; v.story.length = 0; v.story.push(THAO_LOOK);
        const sp = freeSpotNear(v.x, v.y, 20, 50, false) || { x: v.x + 20, y: v.y };
        m.sau = storyActor('Chú Sáu', SAU_LOOK, sp.x, sp.y, { hp: 420, max: 420, inf: true, post: { x: g.x + Math.cos(g.a) * 20, y: g.y + Math.sin(g.a) * 20, a: g.a } });
        allyGive(m.sau, 'shotgun'); m.sau.inf = true;
        if (!m.zs) { m.zs = true; storyZGroup(g.x, g.y, 300, 600, ['walker', 'walker', 'walker', 'walker']); }
      }
    }
    if (m.stage !== 'clear') return;
  }
  if (m.sau && !storyAlive(m.sau)) return storyFail(m, 'Chú Sáu gục ngã trước gara');
  if (m.stage === 'clear') {
    const n = storyZAlive();
    m.obj = 'Dọn sạch <b>zombie</b> quanh gara'; m.sub = 'CÒN ' + n + ' ZOMBIE'; m.tgt = g;
    if (n === 0) {
      m.stage = 'bars'; STORY.barsOn = true; STORY.bars = 6; m.t = 0;
      storySay('Chú Sáu', 'Giờ chặn 4 lối vào gara. Đặt rào ở mấy chỗ chú đánh dấu.', 3.2);
    }
    return;
  }
  // barricades in the four marked spots; a few more come sniffing round meanwhile
  let ok = 0;
  for (const s of m.spots) { if (!s.ok && BARS.some(b => dist(b.x, b.y, s.x, s.y) < 48)) { s.ok = true; sfxPickup(); } if (s.ok) ok++; }
  if (m.trickle === 0 && m.t > 18) { m.trickle = 1; storyZGroup(g.x, g.y, 380, 700, ['walker', 'walker', 'runner']); }
  if (ok < 4 && !(STORY.bars > 0) && !BARS.length) STORY.bars = 4 - ok;   // smashed before all were up: more planks
  const next = m.spots.find(s => !s.ok);
  m.obj = 'Dựng rào ở <b>chỗ đánh dấu</b> · ' + ok + '/4'; m.tgt = next || g;
  m.sub = (IN.touch ? 'NÚT RÀO' : 'PHÍM B') + ' · CÒN ' + (STORY.bars || 0) + ' TẤM VÁN' + (storyZAlive() ? ' · ' + storyZAlive() + ' ZOMBIE' : '');
  if (ok >= 4) {
    storySay('Chú Sáu', 'Được rồi. Từ giờ đây là nhà của mình.', 2.8);
    storySay('', 'Gara Chú Sáu thành căn cứ: tới đó nhấn ' + (IN.touch ? 'ĐỘI' : 'G') + ' để vào gara (sơn, sửa, độ, cất xe).', 4);
    storyWin(m, 'Gara Chú Sáu thành căn cứ', 200000);
  }
}

/* ---------- NV4 · Chuyến van cứu người ---------- */
function snv4Start(m) {
  const g = STORY_GARA, H = RESPAWN.hospital;
  if (dist(P.car ? P.car.x : P.x, P.car ? P.car.y : P.y, g.x, g.y) > 400) storyPlace(g.x + Math.cos(g.a) * 30, g.y + Math.sin(g.a) * 30, g.a);
  const s = roadSpot(g.x, g.y, 30, 400, 'van', false) || roadSpot(g.x, g.y, 30, 900, 'van', false); if (!s) return false;
  const v = storyCar('van', s.x, s.y, s.a, { color: '#d8c08a' });
  v.hp = v.maxHp = Math.max(v.maxHp, 420);
  const sau = storyActor('Chú Sáu', SAU_LOOK, g.x + Math.cos(g.a) * 14, g.y + Math.sin(g.a) * 14, { hp: 420, max: 420, inf: true, post: { x: g.x + Math.cos(g.a) * 14, y: g.y + Math.sin(g.a) * 14, a: g.a } });
  allyGive(sau, 'shotgun'); sau.inf = true;
  Object.assign(m, { car: v, H: { x: H.x, y: H.y }, stage: 'van', surv: [], hung: null, saved: 0, lost: 0, zT: 0, zN: 0, spawned: false, time: 0 });
  m.obj = 'Lên <b>xe van</b>'; m.tgt = v;
  storySay('Anh Tư (bộ đàm)', 'Minh! Minh nghe không? Tư đây. Tụi anh kẹt ở bệnh viện, mười mấy người!', 3.6);
  storySay('Anh Tư (bộ đàm)', 'Bác sĩ Hùng ở đây. Ổng nói chữa được cho người bị cắn nếu kịp!', 3.4);
  storySay('Chú Sáu', 'Lấy xe van mà đi. Chú ở lại giữ gara với con Thảo.', 3);
  return true;
}
function snv4Spawn(m) {
  m.spawned = true;
  const looks = [['Anh Tư', TU_LOOK], ['Bác sĩ Hùng', HUNG_LOOK]];
  for (let k = 0; k < 10; k++) looks.push(['', makeLook()]);
  for (const [name, look] of looks) {
    const s = freeSpotNear(m.H.x, m.H.y, 50, 150, false) || freeSpotNear(m.H.x, m.H.y, 12, 90, false) || { x: m.H.x + rr(-30, 30), y: m.H.y + rr(-10, 10) };
    const e = storyActor(name, look, s.x, s.y, { hp: 90, max: 90, thinkT: 1e9, post: { x: s.x, y: s.y, a: rr(0, TAU) }, spd: 104 });
    e.a = e.post.a; m.surv.push(e);
    if (name === 'Bác sĩ Hùng') m.hung = e;
  }
  storyZGroup(m.H.x, m.H.y, 380, 700, ['walker', 'walker', 'walker', 'runner']);
}
function snv4Update(m, dt) {
  const v = m.car;
  if (!vehicles.includes(v) || v.dead) return storyFail(m, 'Xe van nổ tung giữa đường');
  m.time += dt;
  const dH = dist(v.x, v.y, m.H.x, m.H.y);
  // the ones still waiting: down = lost; the doctor has to make it
  for (const e of m.surv) if (!e.counted && (e.state === 'down' || !soldiers.includes(e))) { e.counted = true; if (!e.boarded) { m.lost++; if (e === m.hung) return storyFail(m, 'Bác sĩ Hùng bị zombie cắn chết'); floatText(e.x, e.y - 14, 'MẤT 1 NGƯỜI', '#ff4b5c'); } }
  const waiting = m.surv.filter(e => !e.counted && !e.boarded);
  if (m.spawned && m.saved + waiting.length < 6) return storyFail(m, 'Quá nhiều người đã chết, chuyến cứu người thất bại');
  if (m.stage === 'van') {
    if (P.car === v) { m.stage = 'go'; storySay('Minh', 'Tư, giữ mọi người trong sảnh. Tôi tới ngay.', 2.4); }
    m.obj = 'Lên <b>xe van</b>'; m.tgt = v; m.sub = ''; return;
  }
  if (m.stage === 'go') {
    if (!m.spawned && dH < 750) snv4Spawn(m);
    m.obj = P.car === v ? 'Lái van tới <b>bệnh viện</b>' : 'Quay lại <b>xe van</b>'; m.tgt = P.car === v ? m.H : v;
    m.sub = Math.round(dH * 0.1) + ' M TỚI BỆNH VIỆN';
    if (P.car === v && dH < 130 && Math.abs(v.vf || 0) < 30) {
      if (!m.spawned) snv4Spawn(m);
      m.stage = 'board'; m.zT = 6;
      storySay('Anh Tư', 'Xe tới rồi! Lên xe, lên xe! Bác sĩ đi trước!', 2.6);
      storySay('', 'Dừng xe chờ mọi người lên. Bắn zombie từ trong xe được.', 3.2);
    }
    return;
  }
  if (m.stage === 'board') {
    const stopped = P.car === v && v.speed < 30;
    const door = doorSpot(v, 2, 10);
    m.boardT = (m.boardT || 0) - dt;
    for (const e of waiting) {
      if (stopped) { e.post.x = door.x; e.post.y = door.y; e.state = 'guard'; }
      else { e.post.x = e.x; e.post.y = e.y; }
      if (stopped && m.boardT <= 0 && dist(e.x, e.y, door.x, door.y) < 18) {
        m.boardT = 0.7;   // one at a time through the sliding door
        e.boarded = true; e.counted = true; e.gone = true; m.saved++; v.story.push(e.look); carDoor(v, 2, 1.2);
        if (e.name) say(e, e === m.hung ? 'Cảm ơn cậu!' : 'Đi thôi!', true);
      }
    }
    // the dead keep coming while they climb in
    m.zT -= dt;
    if (m.zT <= 0 && m.zN < 7) { m.zT = 9; m.zN++; storyZGroup(m.H.x, m.H.y, 350, 650, m.zN > 4 ? ['walker', 'runner', 'walker', 'tank'] : ['walker', 'walker', 'runner']); }
    const left = waiting.filter(e => !e.boarded).length;
    m.obj = stopped ? 'Chờ mọi người <b>lên xe</b>' : 'Dừng xe van để mọi người <b>lên xe</b>'; m.tgt = m.H;
    m.sub = 'ĐÃ LÊN ' + m.saved + '/12 · CÒN ĐỢI ' + left + (m.lost ? ' · MẤT ' + m.lost : '');
    const leaving = dH > 320 && m.saved >= 6;
    if (!left || leaving) {
      for (const e of waiting) if (!e.boarded) { e.state = 'leave'; e.counted = true; m.lost++; }
      m.stage = 'back';
      storySay('Bác sĩ Hùng', 'Về chỗ cô gái bị cắn ngay. Tôi cần xem vết thương.', 3);
      storySay('Anh Tư', 'Chạy đi Minh! Tụi nó đuổi theo kìa!', 2.4);
    }
    return;
  }
  // back to the base
  const dG = dist(v.x, v.y, STORY_GARA.x, STORY_GARA.y);
  m.obj = P.car === v ? 'Chở mọi người về <b>gara</b>' : 'Quay lại <b>xe van</b>'; m.tgt = P.car === v ? STORY_GARA : v;
  m.sub = 'TRÊN XE ' + m.saved + ' NGƯỜI · ' + Math.round(dG * 0.1) + ' M';
  if (P.car === v && dG < 120 && Math.abs(v.vf || 0) < 40) {
    G.storySaved = (G.storySaved || 0) + m.saved;
    STORY.f.saved = Math.max(STORY.f.saved || 0, m.saved);
    storyWin(m, 'Cứu ' + m.saved + ' người về gara', 300000 + m.saved * 20000);
  }
}

const STORY_NV = [
  { name: 'CUỐC XE CUỐI CA', line: 'Chở Thảo từ cảng về tiệm Chú Sáu. Thành phố đang bị phong tỏa.', text: 'Cuốc taxi cuối ca: chở Thảo từ cảng container về tiệm Chú Sáu ở trung tâm. Lái êm cho Thảo bình tĩnh, tránh chốt công an.', start: snv1Start, update: snv1Update },
  { name: 'TIẾNG GÕ CỬA KÍNH', line: 'Thảo bị cắn. Giữ tiệm cùng Chú Sáu qua 3 đợt.', text: 'Thảo bị cắn. Cầm đao của Chú Sáu, dựng rào chắn và giữ tiệm qua 3 đợt zombie kéo tới.', start: snv2Start, update: snv2Update },
  { name: 'GARA CỦA CHÚ SÁU', line: 'Lái tới gara cũ ở rìa thành phố, dọn sạch, chặn cửa.', text: 'Chở Chú Sáu và Thảo tới gara cũ ở rìa thành phố. Dọn zombie, dựng rào 4 lối vào: gara thành căn cứ.', start: snv3Start, update: snv3Update },
  { name: 'CHUYẾN VAN CỨU NGƯỜI', line: 'Lái van tới bệnh viện, đón người sống sót về gara.', text: 'Anh Tư gọi bộ đàm: mười mấy người kẹt ở bệnh viện, có Bác sĩ Hùng. Lái van tới, chờ mọi người lên rồi về gara.', start: snv4Start, update: snv4Update },
];

/* ---------- the story screen (pause menu → CỐT TRUYỆN) ---------- */
function storyLabel() {
  const b = document.getElementById('pStory'); if (!b) return;
  b.textContent = storyOn() ? mdOn() ? 'CỐT TRUYỆN · BỎ QUA MỞ ĐẦU' : 'CỐT TRUYỆN · ĐANG CHƠI NV' + G.mission.nv : 'CỐT TRUYỆN · HỒI ' + storyAct(Math.min(STORY.done + 1, STORY_NV.length)) + ' (' + STORY.done + '/' + STORY_NV.length + ')';
}
const storyAct = k => k <= 4 ? 1 : k <= 9 ? 2 : k <= 12 ? 3 : k <= 16 ? 4 : 5;
const STORY_ACTS = ['HỒI 1 · ĐÊM ĐẦU TIÊN', 'HỒI 2 · LUẬT RỪNG ĐƯỜNG PHỐ', 'HỒI 3 · PHÁ VÒNG VÂY'];
// the whole story from the first mission not done (or from NV1 once all are): it goes on by itself to the end
function storyPlayAll() {
  const all = STORY.done >= STORY_NV.length, k = all ? 1 : STORY.done + 1;
  if (all) { STORY.done = 0; storySave(); }
  STORY.auto = true;
  if (!storyStart(k)) STORY.auto = false;
}
function storyRender() {
  const L = document.getElementById('storyList'); if (!L) return;
  L.innerHTML = '';
  const top = document.createElement('div'); top.className = 'evrow on';
  const all = STORY.done >= STORY_NV.length, why = storyOn() ? '' : storyWhy(all ? 1 : STORY.done + 1);
  const th = document.createElement('h3'); th.textContent = storyOn() ? 'ĐANG CHƠI NV' + G.mission.nv + (STORY.auto ? ' · TỰ CHẠY TỚI HẾT' : '') : all ? 'ĐÃ XONG CẢ CỐT TRUYỆN ✓' : 'CỐT TRUYỆN CHÍNH · ' + STORY.done + '/' + STORY_NV.length; top.appendChild(th);
  const tp = document.createElement('p'); tp.textContent = 'Bấm một lần, cốt truyện tự chạy từ nhiệm vụ đang dở tới kết thúc: xong nhiệm vụ này thì nhiệm vụ sau tự bắt đầu, thất bại thì tự chơi lại.'; top.appendChild(tp);
  if (mdOn()) { th.textContent = 'MỞ ĐẦU · HẠN CHÓT'; const b = document.createElement('button'); b.className = 'btn zom'; b.id = 'mdSkip'; b.textContent = 'BỎ QUA MỞ ĐẦU'; b.addEventListener('click', () => { sfxClick(); closePause(); endMission(false, '', 0, true); }); top.appendChild(b); }
  if (!storyOn()) {
    const tb = document.createElement('button'); tb.className = 'btn zom'; tb.id = 'storyAll';
    tb.textContent = all ? 'CHƠI LẠI TỪ ĐẦU (NV1 → NV' + STORY_NV.length + ')' : STORY.done ? 'CHƠI TIẾP CỐT TRUYỆN TỪ NV' + (STORY.done + 1) : 'BẮT ĐẦU CỐT TRUYỆN';
    tb.disabled = !!why;
    tb.addEventListener('click', () => { sfxClick(); closePause(); storyPlayAll(); });
    top.appendChild(tb);
  }
  L.appendChild(top);
  STORY_NV.forEach((N, i) => {
    const k = i + 1;
    if (k === 1 || storyAct(k) !== storyAct(k - 1)) { const ah = document.createElement('h2'); ah.className = 'actH'; ah.textContent = STORY_ACTS[storyAct(k) - 1]; L.appendChild(ah); }
    const done = STORY.done >= k, open = k <= STORY.done + 1, now = storyOn() && G.mission.nv === k;
    const row = document.createElement('div'); row.className = 'evrow' + (now ? ' on' : '');
    const h = document.createElement('h3'); h.textContent = 'NV' + k + ' · ' + N.name; row.appendChild(h);
    const p = document.createElement('p'); p.textContent = N.text; row.appendChild(p);
    const st = document.createElement('p'); st.className = 'evst'; st.textContent = now ? 'ĐANG CHƠI' : done ? 'ĐÃ XONG ✓' : open ? 'CHƯA CHƠI' : 'KHÓA · xong NV' + (k - 1) + ' trước'; row.appendChild(st);
    const b = document.createElement('button'); b.className = 'btn' + (open ? ' zom' : ' ghost');
    const why = now ? '' : storyWhy(k);
    b.textContent = now ? 'BỎ NHIỆM VỤ NÀY' : done ? 'CHƠI LẠI NV' + k : 'CHƠI NV' + k;
    b.disabled = !now && !!why;
    b.addEventListener('click', () => {
      sfxClick(); closePause();
      if (now) { STORY.auto = false; if (G.mission && G.mission.id === 'story') endMission(false, 'Đã bỏ nhiệm vụ truyện'); }
      else { STORY.auto = false; storyStart(k); }
    });
    row.appendChild(b);
    L.appendChild(row);
  });
}
function openStory() { if (G.state !== 'pause') return; storyRender(); showScreen('pause', false); showScreen('storyScreen', true); document.getElementById('storyScreen').scrollTop = 0; }
function closeStory() { showScreen('storyScreen', false); if (G.state === 'pause') { showScreen('pause', true); if (!IN.touch) document.getElementById('pStory').focus(); } }
document.getElementById('pStory').addEventListener('click', () => { sfxClick(); openStory(); });
document.getElementById('storyBack').addEventListener('click', () => { sfxClick(); closeStory(); });

/* ---------- drawing: the garage / base, the barricade spots, map icons ---------- */
function drawStory3() {
  const m = G.mission, t = G.t, g = STORY_GARA;
  if (m && m.id === 'story' && m.nv === 3 && m.stage === 'bars') {
    const c = rgb01('#7ddf5a');
    for (const s of m.spots) if (inView(s.x, s.y, 40)) qPush(QB.decA, s.x, 0.85, s.y, 0, 70, 70, ...atCell(AT.ring), s.ok ? 0.4 : c[0], s.ok ? 0.4 : c[1], s.ok ? 0.4 : c[2], s.ok ? 0.35 : 0.65 + 0.3 * Math.sin(t * 5));
  }
  if (m && m.id === 'story' && m.ring && inView(m.ring.x, m.ring.y, m.ring.r)) {
    const c = rgb01('#ffd34d'), R = m.ring.r * 2;
    qPush(QB.decA, m.ring.x, 0.9, m.ring.y, 0, R, R, ...atCell(AT.ring), c[0], c[1], c[2], 0.55 + 0.3 * Math.sin(t * 4));
    qPush(QB.billA, m.ring.x, 40 + Math.sin(t * 2.6) * 2, m.ring.y, 10, ...atCell(AT.star), t * 0.6, 1, c[0], c[1], c[2], 0.9);
  }
  if (!storyBase() || ZG.on || !inView(g.x, g.y, 80)) return;
  const c = rgb01('#7ddf5a');
  qPush(QB.decA, g.x, 0.8, g.y, 0, g.r * 2.2, g.r * 2.2, ...atCell(AT.ring), c[0], c[1], c[2], 0.7);
  qPush(QB.billA, g.x, 36 + Math.sin(t * 2.2) * 1.5, g.y, 9, ...atCell(AT.star), t * 0.5, 1, c[0], c[1], c[2], 0.95);
}
function drawStoryTags(c) {
  const g = STORY_GARA;
  if (!storyBase() || ZG.on || !inView(g.x, g.y, 40)) return;
  const p = project(g.x, 48, g.y, _pp); if (!p || p.w > 1400) return;
  tagPill('CĂN CỨ · ' + g.name, p.x, p.y, '#7ddf5a', false);
}
function storyIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#7ddf5a'; c.strokeStyle = '#10131f'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-9, 1); c.lineTo(0, -8); c.lineTo(9, 1); c.lineTo(9, 8); c.lineTo(-9, 8); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#10131f'; c.fillRect(-4, 2, 8, 6);
  c.restore();
}
function drawStoryMap(c, pos, S0, u, mini, mapHit) {
  if (ZG.on || !storyBase()) return;
  const g = STORY_GARA;
  let [x, y] = pos(g.x, g.y);
  if (mini) { if (x < 0 || x > S0 || y < 0 || y > S0) return; }
  storyIcon(c, x, y, (mini ? 0.6 : 0.9) * u);
  if (mapHit) mapHit(x, y, 12 * u, 'CĂN CỨ · ' + g.name + ' (G để vào gara: sơn, sửa, độ, cất xe)');
}
// the people waiting at the hospital and the van on the minimap
function drawStoryMini(blip) {
  const m = G.mission; if (!m || m.id !== 'story') return;
  if (m.car && vehicles.includes(m.car) && P.car !== m.car) blip(m.car.x, m.car.y, '#ffd34d', 3.4, true);
  if (m.surv) for (const e of m.surv) if (!e.boarded && !e.counted) blip(e.x, e.y, '#7ddf5a', 2.2, false);
}
