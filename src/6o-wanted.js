'use strict';
/* ---------- wanted level, the way the big open-world games do it (the user asked) ----------
   Crimes add heat (CRIME_HEAT) and the stars follow it (WANTED_AT): a cop killed now and then takes
   the stars up one by one. The police know where the player is only while one of them can see them
   (updateWanted in 2-game.js); out of sight they search round the last place seen (WANTED.lx/ly): a
   circle on both maps, the stars blink, police cars drive to points in it (wantedSearchT), the
   helicopter's light sweeps it, officers on foot go there. Out of the circle and unseen for a few
   seconds (longer when hiding inside it): the stars are gone. A crime nobody in uniform saw can be
   reported by people in the street a few seconds later. From 3 stars the officers carry a bigger gun,
   from 4 stars police cars block the road ahead (wantedRoadblocks). */
const WANTED_AT = [0, 1, 60, 160, 340, 620];
const CRIME_HEAT = { carjack: 30, stealpolice: 90, hitped: 35, rampolice: 40, killpolice: 120, gunfire: 20, punch: 12, shootped: 45, shootgang: 45, shootpolice: 70, killcop: 120 };
const REPORTED = { hitped: 1, shootped: 1, carjack: 1 };   // a victim off the street: someone calls it in (gang members and stray shots do not)
const WANTED = { heat: 0, lx: 0, ly: 0, search: false, reportT: 0, reportK: '', rbT: 0, rb: [] };
const WEAP_COP_HI = { dmg: 8, range: 380, spread: 0.08, pellets: 1, len: 9, tip: 12.5 };
function wantedR(s) { return 420 + (s || G.stars) * 160; }
function starsOfHeat(h) { let s = 0; for (let k = 1; k <= 5; k++) if (h >= WANTED_AT[k]) s = k; return s; }
// a crime: heat up, and the stars with it (never below minStars)
function addHeat(kind, minStars, cap) {
  if (CHEAT.ghost) return;
  WANTED.heat = Math.min(900, Math.max(WANTED.heat, WANTED_AT[G.stars]) + (CRIME_HEAT[kind] || 20));
  const top = Math.max(cap || 5, G.stars, minStars || 0); if (top < 5) WANTED.heat = Math.min(WANTED.heat, WANTED_AT[top + 1] - 1);
  const s = Math.max(starsOfHeat(WANTED.heat), minStars || 0, G.stars);
  wantedSeen(); G.crimes = (G.crimes || 0) + 1;
  if (s > G.stars) { setStars(s); toast('Mức truy nã: ' + '★'.repeat(s) + (s >= 4 ? ' · cảnh sát chặn đường!' : s >= 3 ? ' · trực thăng đang tới!' : ''), 2.2); }
}
function wantedSeen() { WANTED.lx = P.car ? P.car.x : P.x; WANTED.ly = P.car ? P.car.y : P.y; G.seenT = 0; }
// nobody in uniform saw it: someone in the street might call it in
function wantedWitnessCall(kind, px, py) {
  if (!REPORTED[kind] || G.stars > 0 || WANTED.reportT > 0 || BRAWL.on) return;
  if (!peds.some(p => p.state !== 'down' && dist(p.x, p.y, px, py) < 320)) return;
  WANTED.reportT = rr(6, 10); WANTED.reportK = kind;
}
function wantedTick(dt) {
  if (WANTED.reportT > 0) {
    WANTED.reportT -= dt;
    if (WANTED.reportT <= 0 && P.active && !G.over && !ZG.on && !HORDE.on && G.stars === 0) { addHeat(WANTED.reportK, 1); toast('Có người đã báo công an!', 2.2); G.reports = (G.reports || 0) + 1; }
  }
  WANTED.search = G.stars > 0 && G.seenT > 1.2;
  wantedRoadblocks(dt);
}
// a police car hunting: straight for the player while seen, to points round the last place seen while not
function wantedSearchT(v) {
  if (!WANTED.search) { v.ai.sp = null; return null; }
  const R = wantedR();
  if (!v.ai.sp || v.ai.arrived || G.t > v.ai.spT) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R * 0.75;
    v.ai.sp = { x: WANTED.lx + Math.cos(a) * r, y: WANTED.ly + Math.sin(a) * r, near: 70 }; v.ai.spT = G.t + rr(7, 11); v.ai.arrived = false; v.ai.cpts = null; v.ai.pathT = 0;
  }
  return v.ai.sp;
}
// where officers on foot and the helicopter's light go: the player, or the search circle
function wantedLook(o, x, y) {
  if (!WANTED.search) return null;
  if (!o.sp || G.t > o.spT || dist(x, y, o.sp.x, o.sp.y) < 30) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * wantedR() * 0.6;
    o.sp = { x: WANTED.lx + Math.cos(a) * r, y: WANTED.ly + Math.sin(a) * r }; o.spT = G.t + rr(4, 7);
  }
  return o.sp;
}
// 4 stars and up: two police cars parked across the road ahead of a player driving fast
function wantedRoadblocks(dt) {
  for (let k = WANTED.rb.length - 1; k >= 0; k--) {
    const v = WANTED.rb[k], gone = vehicles.indexOf(v) < 0;
    if (gone || ((G.stars < 4 || G.t > v.rbEnd) && !inView(v.x, v.y, 60) && dist(v.x, v.y, P.x, P.y) > 500)) { if (!gone) removeVehicle(vehicles.indexOf(v)); WANTED.rb.splice(k, 1); }
  }
  // the player got close: the roadblock joins the chase and is an ordinary police car from then on
  for (let k = WANTED.rb.length - 1; k >= 0; k--) { const v = WANTED.rb[k]; if (v.ai && G.stars > 0 && dist(v.x, v.y, P.x, P.y) < 160) { v.ai.parked = false; v.keep = false; v.roadblock = false; WANTED.rb.splice(k, 1); } }
  if (G.stars < 4 || !P.car || P.car.speed < 90 || G.over || ZG.on || HORDE.on) return;
  WANTED.rbT -= dt; if (WANTED.rbT > 0 || WANTED.rb.length >= 4) return;
  WANTED.rbT = rr(18, 28);
  const v0 = P.car, hx = Math.cos(v0.a), hy = Math.sin(v0.a);
  let best = null, bs = -1e9;
  for (const n of nodes) {
    const dx = n.x - v0.x, dy = n.y - v0.y, d = Math.hypot(dx, dy); if (d < 650 || d > 1100 || !n.nb.length) continue;
    const ahead = (dx * hx + dy * hy) / d; if (ahead < 0.85) continue;
    const s = ahead * 1000 - Math.abs(d - 850);
    if (s > bs) { bs = s; best = n; }
  }
  if (!best) return;
  // across the road the player is on: the road from the node back toward the player
  let nb = best.nb[0], nd = 1e18; for (const k of best.nb) { const q = nodes[k], dd = dist2(q.x, q.y, v0.x, v0.y); if (dd < nd) { nd = dd; nb = k; } }
  const Q = nodes[nb], ra = Math.atan2(Q.y - best.y, Q.x - best.x), cx = best.x + Math.cos(ra) * 70, cy = best.y + Math.sin(ra) * 70;
  const nx = -Math.sin(ra), ny = Math.cos(ra);
  for (const side of [-1, 1]) {
    const x = cx + nx * side * 22, y = cy + ny * side * 22;
    if (solidAt(x, y) || anyVehicleNear(x, y, 24)) continue;
    const v = makeVehicle('police', x, y, ra + Math.PI / 2 + (side > 0 ? 0.25 : -0.25), { driver: 'ai', role: 'police' });
    makePoliceAI(v, best.id, nb, true); v.ai.parked = true; v.ai.chase = true; v.siren = true; v.keep = true; v.roadblock = true; v.rbEnd = G.t + 45;
    v.vx = v.vy = 0; v.vf = v.speed = 0;
    WANTED.rb.push(v);
  }
  if (WANTED.rb.length) G.roadblocks = (G.roadblocks || 0) + 1;
}
function wantedReset() { WANTED.heat = 0; WANTED.search = false; WANTED.reportT = 0; WANTED.outT = 0; }
// the search circle: on the radar and the big map
function drawWantedCircle(c, cx, cy, r, u) {
  if (!WANTED.search) return;
  const k = 0.5 + 0.5 * Math.sin(G.t * 4);
  c.fillStyle = 'rgba(63,140,255,' + (0.1 + 0.08 * k).toFixed(3) + ')'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,59,82,' + (0.5 + 0.4 * k).toFixed(3) + ')'; c.lineWidth = 2 * u; c.setLineDash([6 * u, 4 * u]); c.stroke(); c.setLineDash([]);
}
