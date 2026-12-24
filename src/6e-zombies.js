/* =====================================================================
   Zombies beyond Zombie Night:
   - night outbreaks in the normal game: none by day; at night a small horde
     turns up now and then (pause menu: ZOMBIE BAN ĐÊM on/off); at dawn they burn
   - gunshots are heard: zombies in earshot shamble toward the sound
   - Zombie Night: supply crates dropped by parachute, and barricades (B key)
   ===================================================================== */
const NZ = { enabled: true, nextT: 30, dawnSaid: false, nightSaid: false };
try { if (localStorage.getItem('pkn-nz') === '0') NZ.enabled = false; } catch (e) { /* storage unavailable */ }
// night: 19:00 to 5:00 on the game clock (minutes)
const isNightClock = () => G.clock >= 19 * 60 || G.clock < 5 * 60;
function zombiesAllowed() { return ZG.on || HORDE.on || (NZ.enabled && isNightClock()); }
/* Zombie Night is an event inside the normal game: money, gang, garage and weapons are kept.
   Survive ZEV_WAVES waves for a big reward; dying or stopping just ends the event. */
const ZEV_WAVES = 5, ZEV_PRIZE = 200000;
function zevStart() {
  if (ZG.on || !P.active) return;
  if (HORDE.on) hordeEnd('quit');
  if (G.mission) endMission(false, '', 0, true);
  if (BRAWL.on) endBrawl(false);
  if (P.jack) P.jack = null;
  P.board = P.alight = null;
  startZombieNight();
  document.body.classList.add('zmode');
  updateZevLabel();
}
function zevEnd(kind) {
  if (!ZG.on) return;
  const waves = kind === 'win' ? ZG.wave : Math.max(0, ZG.wave - 1);
  saveZBest();
  stopZombieNight();
  document.body.classList.remove('zmode');
  if (kind === 'win') {
    G.money += ZEV_PRIZE; htAdd('zev', 1); setTimeout(() => tinDo('zev', 1), 9000);
    bigMsg('SỐNG SÓT ĐÊM ZOMBIE', 'Qua ' + waves + ' đợt · thưởng ' + fmtMoney(ZEV_PRIZE), 'good', 3.6);
    sfxSuccess();
  } else if (kind === 'dead') toast('Đêm Zombie kết thúc · anh trụ được ' + waves + ' đợt', 4);
  else toast('Đã dừng Đêm Zombie · trụ được ' + waves + ' đợt', 3);
  updateZevLabel();
}
function zevGoal() { return CHEAT.endless ? '' : '/' + ZEV_WAVES; }
function updateZevLabel() { const b = document.getElementById('pZomEv'); if (b) b.textContent = ZG.on ? 'KẾT THÚC ĐÊM ZOMBIE' : 'BẮT ĐẦU ĐÊM ZOMBIE'; }
function setNightZombies(on) {
  NZ.enabled = on;
  try { localStorage.setItem('pkn-nz', on ? '1' : '0'); } catch (e) { /* ignore */ }
  if (!on && !ZG.on) { for (const z of zombies) if (z.state !== 'dead') z.remove = true; for (const p of peds) if (p.infected) { p.infected = 0; p.downT = 1; } }
  updateNZLabel();
}
function updateNZLabel() { const b = document.getElementById('pZombie'); if (b) { b.textContent = 'ZOMBIE BAN ĐÊM: ' + (NZ.enabled ? 'BẬT' : 'TẮT'); b.setAttribute('aria-pressed', NZ.enabled ? 'true' : 'false'); } }
// a gunshot: every zombie within earshot that has nothing better to do heads for it
function zombieHear(x, y, r) {
  if (sheltered(x, y)) return;
  for (const z of zombies) if (z.state !== 'dead' && dist2(z.x, z.y, x, y) < r * r) { z.heardT = 9; z.hx = x + rr(-30, 30); z.hy = y + rr(-30, 30); z.tgtT = Math.min(z.tgtT, 0.2); }
}
function nightZombiesUpdate(dt) {
  if (ZG.on || HORDE.on || G.state !== 'play' || !P.active) return;
  const night = isNightClock();
  if (!night || !NZ.enabled) {
    // daylight: the ones still out burn up
    let burnt = 0;
    for (const z of zombies) if (z.state !== 'dead' && !z.nest && !z.horde && !z.story && !z.dp) { z.state = 'dead'; z.deadT = 0; for (let k = 0; k < 4; k++) addPart('fire', z.x + rr(-4, 4), z.y + rr(-4, 4), rr(-10, 10), rr(-10, 10), rr(0.4, 0.8), rr(4, 7)); burnt++; }
    if (burnt && night === false && !NZ.dawnSaid) { NZ.dawnSaid = true; toast('Trời sáng: zombie cháy rụi dưới nắng'); }
    for (const p of peds) if (p.infected) { p.infected = 0; p.downT = 1; }
    NZ.nightSaid = false; NZ.nextT = rr(20, 60);
    return;
  }
  NZ.dawnSaid = false;
  if (!NZ.nightSaid) { NZ.nightSaid = true; toast('Trời tối rồi · cẩn thận, ban đêm thỉnh thoảng có zombie', 3.5); }
  zombieCrowdUpdate(dt);
  // zombies far behind the camera wander off
  for (const z of zombies) if (z.state !== 'dead' && !z.nest && !z.story && dist2(z.x, z.y, cam.x, cam.y) > 1600 * 1600 && !inView(z.x, z.y, 40)) z.remove = true;
  NZ.nextT -= dt;
  if (NZ.nextT > 0) return;
  NZ.nextT = rr(60, 150) * (1 - 0.35 * Math.min(1, zdK())) * (ZD.blood ? 0.45 : 1);
  let alive = 0; for (const z of zombies) if (z.state !== 'dead') alive++;
  if (alive > 10 + 4 * zdK() || GHO.near || GHO.ride || !ZD.blood && Math.random() < 0.35 - 0.15 * zdK() || (G.mission && (G.mission.id === 'dua' || G.mission.id === 'story'))) return;
  nightOutbreak();
}
// a small horde shows up out of sight, 450–800 away (later at night: more runners)
function nightOutbreak() {
  const zk = zdK(), st = {}, n = 4 + Math.floor(Math.random() * 5) + Math.floor(3 * zk), late = G.clock < 4 * 60 && G.clock >= 0;
  let c = null;
  for (let k = 0; k < 20 && !c; k++) { const p = zoneOf(P.x) === 0 ? randomSidewalkPoint(450, 800, P.x, P.y, null) : freeSpotNear(P.x, P.y, 450, 800, true); if (p && dist(p.x, p.y, P.x, P.y) < 900 && !inBase(p.x, p.y, 60) && !inView(p.x, p.y, 40) && !solidAt(p.x, p.y)) c = p; }
  if (!c) return false;
  let made = 0;
  for (let i = 0; i < n; i++) {
    const s = freeSpotNear(c.x, c.y, 0, 40, false) || c;
    const z = zdBoost(spawnZombie(s.x, s.y, zdKind(late, st))); z.roam = true; z.heardT = 0; made++;
  }
  toast('Có ' + made + ' zombie xuất hiện gần đây!', 3);
  sfxGroan(c.x, c.y, true);
  return true;
}

/* ---------- Zombie Night extras: supply drops and barricades ---------- */
const DROPS = [], BARS = [];
const BAR_LEN = 36, BAR_PER_WAVE = 3;
function zombieWaveExtras(dt) {
  if (ZG.dropT === undefined) ZG.dropT = rr(35, 55);
  if (ZG.wave >= 1 && !G.over) { ZG.dropT -= dt; if (ZG.dropT <= 0) { ZG.dropT = rr(55, 85); airDrop(); } }
  if (ZG.barWave !== ZG.wave) { ZG.barWave = ZG.wave; ZG.bars = BAR_PER_WAVE; }
}
// a crate on a parachute: falls from high up near the player (marked on the map), picked up by walking to it
function airDrop() {
  const s = freeSpotNear(P.x, P.y, 220, 480, false); if (!s) return null;
  const d = { x: s.x, y: s.y, h: 320, t: 0, landed: false };
  DROPS.push(d); if (DROPS.length > 4) DROPS.shift();
  toast('Thùng tiếp tế đang thả dù xuống! Xem bản đồ', 3);
  sfxWave();
  return d;
}
function dropsUpdate(dt) {
  for (let k = DROPS.length - 1; k >= 0; k--) {
    const d = DROPS[k]; d.t += dt;
    if (!d.landed) { d.h = Math.max(0, d.h - 34 * dt); if (d.h <= 0) { d.landed = true; for (let i = 0; i < 6; i++) addPart('puff', d.x, d.y, rr(-40, 40), rr(-40, 40), rr(0.4, 0.7), rr(3, 5), { c: '#b9b2a4' }); sfxThud(d.x, d.y); } continue; }
    if (d.t > 120) { DROPS.splice(k, 1); continue; }
    if (P.active && !P.car && dist2(P.x, P.y, d.x, d.y) < 26 * 26) { openDrop(); DROPS.splice(k, 1); }
  }
}
function openDrop() {
  for (const k of GUNS) if (P.ammo[k] > 0) P.ammo[k] = Math.min(P.ammo[k] + WEAP[k].pick * 2, WEAP[k].pick * 5);
  const extra = pick(['rifle', 'shotgun', 'smg']);
  P.ammo[extra] = Math.max(P.ammo[extra] || 0, WEAP[extra].pick * 2);
  P.hp = Math.min(PLAYER_HP, P.hp + 120); P.armor = Math.max(P.armor || 0, 60);
  ZG.bars = (ZG.bars || 0) + 1;
  if (!isGun(P.weapon)) equipBest();
  toast('Thùng tiếp tế: đạn, ' + WEAP[extra].name + ', máu, áo giáp, thêm 1 rào chắn', 3.2); sfxPickup();
}
// barricade: wooden planks across the way; zombies stop and smash at it
function placeBarricade() {
  const sb = !ZG.on && storyBarsOn();   // the story's barricades (6y-story.js)
  if ((!ZG.on && !sb) || !P.active || P.car || G.over) return;
  if (!((sb ? STORY.bars : ZG.bars) > 0)) { toast('Hết rào chắn · đợt sau có thêm, thùng tiếp tế cũng có'); return; }
  const ca = Math.cos(P.a), sa = Math.sin(P.a), x = P.x + ca * 24, y = P.y + sa * 24;
  if (solidAt(x, y)) { toast('Không đặt rào ở đây được'); return; }
  BARS.push({ x, y, a: P.a + Math.PI / 2, hp: 240, max: 240, hitT: 0 });
  if (BARS.length > 12) BARS.shift();
  if (sb) STORY.bars--; else ZG.bars--;
  sfxThud(x, y); toast('Đã dựng rào chắn · còn ' + (sb ? STORY.bars : ZG.bars));
}
// the barricade's three posts as circles (for pushing bodies out)
function barPosts(b) { const ca = Math.cos(b.a), sa = Math.sin(b.a), h = BAR_LEN / 2 - 6; return [[b.x - ca * h, b.y - sa * h], [b.x, b.y], [b.x + ca * h, b.y + sa * h]]; }
function pushOutOfBar(o, r, b) {
  let hit = false;
  for (const [px, py] of barPosts(b)) { const dx = o.x - px, dy = o.y - py, d = Math.hypot(dx, dy), m = r + 8; if (d < m && d > 0.01) { o.x = px + dx / d * m; o.y = py + dy / d * m; hit = true; } }
  return hit;
}
function barsUpdate(dt) {
  if (!BARS.length) return;
  if (!ZG.on && !storyBarsOn() && !DP.on) { BARS.length = 0; return; }
  for (let k = BARS.length - 1; k >= 0; k--) {
    const b = BARS[k]; b.hitT -= dt;
    for (const z of zombies) {
      if (z.state === 'dead' || dist2(z.x, z.y, b.x, b.y) > 40 * 40) continue;
      // once it has touched the planks, a zombie whose prey is on the other side stays put and claws
      // (it does not slide round the end of the barricade)
      const t = z.tgt, nx = -Math.sin(b.a), ny = Math.cos(b.a), across = t && Math.sign((z.x - b.x) * nx + (z.y - b.y) * ny) !== Math.sign((t.x - b.x) * nx + (t.y - b.y) * ny);
      const held = z.barB === b && across;
      if (held) { z.x = z.bx; z.y = z.by; }
      if (pushOutOfBar(z, ZK[z.kind].r, b) || held) {
        if (z.barB !== b) { z.barB = b; z.bx = z.x; z.by = z.y; }
        z.vx *= 0.3; z.vy *= 0.3;
        if (z.atkCD <= 0) { z.atkCD = z.kind === 'tank' ? 1.1 : 1.0; b.hp -= ZK[z.kind].dmg * (z.kind === 'tank' ? 2.5 : 1.2); z.a = Math.atan2(b.y - z.y, b.x - z.x); if (b.hitT <= 0) { b.hitT = 0.4; sfxThud(b.x, b.y); } }
      }
    }
    if (P.active && !P.car) pushOutOfBar(P, 6, b);
    for (const v of vehicles) if (!v.ghost && v.speed > 120 && dist2(v.x, v.y, b.x, b.y) < (v.d.L / 2 + 10) ** 2) b.hp = 0;
    if (b.hp <= 0) {
      for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, s = rr(60, 160); addPart('debris', b.x, b.y, Math.cos(a) * s, Math.sin(a) * s, rr(0.6, 1), 3, { rot: Math.random() * TAU, vr: rr(-10, 10), c: '#6b4a2b' }); }
      sfxCrash(260, b.x, b.y); BARS.splice(k, 1);
    }
  }
}
function zombieExtrasClear() { DROPS.length = 0; BARS.length = 0; ZG.dropT = undefined; ZG.barWave = -1; ZG.bars = 0; }
function drawZombieExtras3() {
  for (const d of DROPS) {
    if (!inView(d.x, d.y, 60)) continue;
    instPush(IM.crate, d.x, d.h, d.y, d.t * 0.3, 0, 0, 1, 1, 1, 1, d.landed ? 0.15 + 0.15 * Math.sin(G.t * 5) : 0);
    if (!d.landed) instPush(IM.chute, d.x, d.h, d.y, d.t * 0.3, Math.sin(d.t * 1.3) * 0.08, Math.cos(d.t * 1.1) * 0.08, 1, 1, 1, 1, 0);
    else qPush(QB.decA, d.x, 0.7, d.y, 0, 60, 60, ...atCell(AT.ring), 1, 0.8, 0.3, 0.6 + 0.3 * Math.sin(G.t * 4));
    qPush(QB.decN, d.x, 0.5, d.y, 0, 22, 22, ...atCell(AT.shadow), 0, 0, 0, 0.45);
  }
  for (const b of BARS) {
    if (!inView(b.x, b.y, 30)) continue;
    const k = 0.55 + 0.45 * b.hp / b.max;
    instPush(IM.barricade, b.x, 0, b.y, b.a, 0, 0, 1, k, k, k, 0);
  }
}
