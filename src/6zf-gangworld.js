/* ---------- THẾ GIỚI BĂNG TỰ SỐNG (người dùng yêu cầu: nâng cấp băng đảng) ----------
   Every few minutes one gang moves on a zone (6j-turf.js) held by another gang. Far from the camera the
   fight is settled by the odds (zones held, home turf); near it the two gangs really fight it out in the
   zone and the player can join in. Each result is news: a toast, the list on the HQ screen, a pulse on
   the big map. The player's own zones are left to turfAttackStart. */
const GWAR = { t: 240, news: [], fights: [], on: true, n: 0 };
const GWAR_GAP = [170, 280], GWAR_LIVE_R = 1250, GWAR_MAX = 2;
const gwarHeld = gi => ZONES.filter(z => z.own === gi).length;
const gwarHot = z => GWAR.fights.some(F => F.z === z);
// (người dùng yêu cầu: băng riêng của anh cũng tự đi chiếm khu) side SIDE_ME = the player's own gang (G.own)
const gwOwn = () => !!(G.own && OWN.def && OWN.hq);
const gwDef = i => i === SIDE_ME ? OWN.def : GANG_DEFS[i];
const gwHQ = i => i === SIDE_ME ? OWN.hq : GANG_HQ.find(H => H.idx === i);
const gwMine = i => i === SIDE_ME ? gwOwn() : G.gang === i;
const gwName = i => i === SIDE_ME ? OWN.def.name + ' (băng anh)' : GANG_DEFS[i].name;
function gwarNews(text, big, far) {   // far: other gangs' business, away from the player: only into the list of news
  GWAR.news.unshift(text); if (GWAR.news.length > 8) GWAR.news.length = 8;
  if (big || !far) toast('📰 ' + text, big ? 4.5 : 3.5);
}
// who moves on whom: weighted by zones held; a gang wants its own home zones back most
function gwarStart(force) {
  const busy = new Set(GWAR.fights.map(F => F.z));
  const opts = [];
  const sides = GANG_DEFS.map((d, i) => i); if (gwOwn()) sides.push(SIDE_ME);
  for (const a of sides) {
    const Ha = gwHQ(a); if (!Ha) continue;
    const pa = (gwarHeld(a) + 1) * (a === SIDE_ME ? 1.6 : 1);
    for (const z of ZONES) {
      if (z.own === a || z.own === SIDE_ME || busy.has(z) || (TURF.fight && TURF.fight.z === z) || (TURF.atk && TURF.atk.z === z)) continue;
      const near = 1 / (1 + dist(Ha.x, Ha.y, z.cx, z.cy) / 2500);
      opts.push({ a, z, w: pa * near * (z.home === a ? 4 : 1) });
    }
  }
  if (!opts.length) return null;
  let r = Math.random() * opts.reduce((s, o) => s + o.w, 0), o = opts[0];
  for (const q of opts) { if ((r -= q.w) <= 0) { o = q; break; } }
  const F = { z: o.z, a: o.a, d: o.z.own, t: rr(45, 80), live: false, A: [], D: [], told: false, id: ++GWAR.n };
  GWAR.fights.push(F);
  const A = gwDef(F.a), D = GANG_DEFS[F.d];
  // the player's gang is in it: word comes at once, with the spot on the map
  if (G.gang === F.d) gwarNews('Băng ' + A.name + ' đang đánh ' + F.z.name + ' của băng mình! Tới giúp anh em giữ khu', true);
  else if (F.a === SIDE_ME) gwarNews('Đàn em ' + A.name + ' tự kéo quân đi chiếm ' + F.z.name + ' của băng ' + D.name + '. Tới góp sức, đại ca!', true);
  else if (G.gang === F.a) gwarNews('Anh em băng mình đang đánh chiếm ' + F.z.name + ' của băng ' + D.name + '. Tới góp sức!', true);
  else if (force || dist(cam.x, cam.y, F.z.cx, F.z.cy) < GWAR_LIVE_R * 1.6) gwarNews('Băng ' + A.name + ' kéo quân tới ' + F.z.name + ' (băng ' + D.name + ')', false, dist(P.x, P.y, F.z.cx, F.z.cy) > 450);
  return F;
}
// near the camera: both gangs turn up in the zone, two crews a side, each crew paired with one of the other side
function gwarSpawn(F) {
  const z = F.z, Ha = gwHQ(F.a);
  const ang = Ha ? Math.atan2(Ha.y - z.cy, Ha.x - z.cx) : 0;
  for (const c of GANG.crews) if (c.zg === z && !c.atk && c.def === GANG_DEFS[F.d]) F.D.push(c);
  for (let k = F.D.length; k < 2; k++) {
    const s = gangSpot(z.cx + (k ? 30 : -30), z.cy, 0, 50, false) || freeSpotNear(z.cx, z.cy, 10, 60, false); if (!s) continue;
    const c = spawnCrew(s.x, s.y, GANG_DEFS[F.d]); Object.assign(c, { zg: z, moveT: 1e9, home: null, called: true }); F.D.push(c);
  }
  for (let k = 0; k < 2; k++) {
    const a = ang + (k ? 0.35 : -0.35), s = gangSpot(z.cx + Math.cos(a) * 150, z.cy + Math.sin(a) * 150, 0, 60, false) || freeSpotNear(z.cx, z.cy, 120, 200, false); if (!s) continue;
    const c = spawnCrew(s.x, s.y, gwDef(F.a), 4); Object.assign(c, { moveT: 1e9, home: null, called: true, gw: F }); F.A.push(c);
  }
  if (!F.A.length || !F.D.length) return false;
  F.live = true; F.t = Math.max(F.t, 120);
  gwarPair(F);
  gsay(F.A[0].members[0], 'gangWar', true); gsay(F.D[0].members[0], 'gangWar', true);
  if (!F.told && dist(P.x, P.y, z.cx, z.cy) < 450) { F.told = true; toast('Băng ' + gwDef(F.a).name + ' và băng ' + GANG_DEFS[F.d].name + ' đang đánh nhau ở ' + z.name + '!', 3.2); }
  return true;
}
const gwarLive = c => c && GANG.crews.includes(c) && gangAlive(c.members).length > 0;
function gwarPair(F) {
  for (const [mine, other] of [[F.A, F.D], [F.D, F.A]]) for (const c of mine) {
    if (!gwarLive(c) || gwarLive(c.war)) continue;
    const o = other.find(gwarLive); c.war = o || null; if (o) c.moveT = 1e9;
  }
}
function gwarEnd(F, won) {
  GWAR.fights.splice(GWAR.fights.indexOf(F), 1);
  for (const c of F.A.concat(F.D)) if (GANG.crews.includes(c)) { c.war = null; if (c.gw) c.gw = null; }
  const z = F.z, A = gwDef(F.a), D = GANG_DEFS[F.d];
  if (z.own !== F.d || !A) return;   // the player took it meanwhile, or it changed hands another way
  const near = dist(P.x, P.y, z.cx, z.cy) < 700 && P.active;
  if (won) {
    z.own = F.a; z.rest = true;
    for (const c of F.D) if (GANG.crews.includes(c) && c.zg === z) c.zg = null;
    for (const c of F.A) if (GANG.crews.includes(c)) { c.zg = z; const e = gangAlive(c.members)[0]; if (e) say(e, 'gangWin', true); }
    gwarNews('Băng ' + gwName(F.a) + ' đã chiếm ' + z.name + ' từ tay băng ' + D.name + (gwarHeld(F.d) === 0 ? '. Băng ' + D.name + ' mất sạch địa bàn!' : ''), gwMine(F.a) || G.gang === F.d, dist(P.x, P.y, z.cx, z.cy) > 450);
    if (gwMine(F.a) && near) { G.money += ZONE_KEEP; sfxCash(); repGain(8, true); }
    if (F.a === SIDE_ME) G.ownZones = (G.ownZones || 0) + 1;
    if (G.gang === F.d) sfxFail();
  } else {
    for (const c of F.D) if (GANG.crews.includes(c)) { const e = gangAlive(c.members)[0]; if (e) say(e, 'gangWin', true); }
    gwarNews('Băng ' + D.name + ' đẩy lui băng ' + gwName(F.a) + ' ở ' + z.name, gwMine(F.a) || G.gang === F.d, dist(P.x, P.y, z.cx, z.cy) > 450);
    if (G.gang === F.d && near) { G.money += ZONE_KEEP; sfxCash(); repGain(8, true); }
  }
  save();
}
// the odds when nobody watches: zones held, a gang taking back its home zone fights harder
function gwarOdds(F) {
  return clamp(0.42 + 0.06 * (gwarHeld(F.a) - gwarHeld(F.d)) + (F.z.home === F.a ? 0.18 : 0) - (F.z.home === F.d ? 0.08 : 0), 0.15, 0.8);
}
function gwarUpdate(dt) {
  if (!GWAR.on || ZG.on || BRAWL.on || HORDE.on || TC.on || DP.on) return;
  for (const F of GWAR.fights.slice()) {
    if (F.a === SIDE_ME && !gwOwn()) { GWAR.fights.splice(GWAR.fights.indexOf(F), 1); for (const c of F.A.concat(F.D)) c.war = null; continue; }   // the gang was disbanded
    F.t -= dt;
    const dc = dist(cam.x, cam.y, F.z.cx, F.z.cy);
    if (!F.live) {
      if (dc < GWAR_LIVE_R && dc > 200 && !STORY.live && !(G.mission && G.mission.id !== 'boss')) gwarSpawn(F);
      else if (F.t <= 0) gwarEnd(F, Math.random() < gwarOdds(F));
      continue;
    }
    gwarPair(F);
    // the camera went far away (before the crews are cleared at 2000), jumped off, or it dragged on: settled by who is still standing
    const gone = F.A.concat(F.D).every(c => !GANG.crews.includes(c));
    if (dc > 1700 || gone || F.t <= 0) {
      const na = F.A.reduce((n, c) => n + (GANG.crews.includes(c) ? gangAlive(c.members).length : 0), 0), nd = F.D.reduce((n, c) => n + (GANG.crews.includes(c) ? gangAlive(c.members).length : 0), 0);
      gwarEnd(F, na > nd || (na === nd && Math.random() < gwarOdds(F)));
      continue;
    }
    if (!F.D.some(gwarLive)) gwarEnd(F, true);
    else if (!F.A.some(gwarLive)) gwarEnd(F, false);
  }
  if (G.state !== 'play' || GWAR.fights.length >= GWAR_MAX) return;
  if ((GWAR.t -= dt) <= 0) { GWAR.t = rr(GWAR_GAP[0], GWAR_GAP[1]); gwarStart(); }
}
// the HQ screen: who holds how many zones, and the latest news
function gwarBoard() {
  const held = GANG_DEFS.map((d, i) => '<b style="color:' + d.tag + '">' + d.name + '</b> ' + gwarHeld(i)).join(' · ');
  const mine = ZONES.filter(z => z.own === SIDE_ME).length;
  return 'ĐỊA BÀN (khu): ' + held + (gwOwn() ? ' · <b style="color:' + OWN.def.tag + '">' + OWN.def.name + '</b> ' + mine : mine ? ' · <b>Anh</b> ' + mine : '') + (GWAR.news.length ? '<br>TIN BĂNG ĐẢNG:<br>' + GWAR.news.slice(0, 4).map(t => '· ' + t).join('<br>') : '');
}
function gwarSaveData() { return { n: GWAR.news.slice(0, 8) }; }
function gwarRestore(d) {
  GWAR.fights.length = 0; GWAR.t = rr(GWAR_GAP[0], GWAR_GAP[1]);
  GWAR.news = d && Array.isArray(d.n) ? d.n.filter(t => typeof t === 'string').slice(0, 8) : [];
}
