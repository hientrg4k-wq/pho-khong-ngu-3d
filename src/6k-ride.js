/* =====================================================================
   Fighting from vehicles, and the team riding along.
   - The player shoots out of the window while driving (any gun, aimed by
     itself at the nearest foe in range, else where the camera looks), or
     swings a blade at someone beside a motorbike (carCombat).
   - Teammates (đàn em) ride in the player's car (matesCar in 6b-allies.js):
     on a bike the one on the back shows (v.passenger.mate), and they fire
     (or swing, on a bike) at foes on the way (mateDriveBy).
   - The team rides as a column of three (the user asked): one teammate rides in the player's
     car (an empty car with doors: they drive and the player sits beside, 6m-doors.js), the other
     four split two and two into the team's cars, one out in front (ĐI TRƯỚC), one behind
     (CHẶN HẬU). With a marker on the map the front car leads the way there (DẪN ĐƯỜNG), the
     player's car in its tracks, the back car in the player's tracks; every car keeps a safe gap
     that grows with speed (rideGap). The team's cars are tuned up, and traffic pulls over for the
     column (sirenBehind in 2-game.js). They fire from the windows, get out where the player does.
   - Orders (G while driving, rideCmd): HỘ TỐNG (one in front, one behind), BÁM SAU (both behind),
     TẤN CÔNG (after the nearest foe: cutting in ahead of a foe's car to ram it, or pulling up by
     foes on foot, the riders shooting all the way).
   ===================================================================== */
const RIDE = { cars: [], waitT: 0, cmd: 0, tgt: null, tgtT: 0, trails: new Map(), n: 0 };
const RIDE_CMDS = [
  { k: 'escort', name: 'HỘ TỐNG', say: 'Xe trước mở đường, xe sau chặn hậu!', col: '#5be38a' },
  { k: 'follow', name: 'BÁM SAU', say: 'Bám sau đại ca!', col: '#5bc0ff' },
  { k: 'attack', name: 'TẤN CÔNG', say: 'Lên! Chặn đầu nó!', col: '#ff6b5c' },
];
// what each of the team's cars is doing (the tag over it)
const RIDE_MODES = { lead: ['ĐI TRƯỚC', '#5be38a'], guide: ['DẪN ĐƯỜNG', '#ffd23f'], rear: ['CHẶN HẬU', '#5be38a'], follow: ['BÁM SAU', '#5bc0ff'], attack: ['TẤN CÔNG', '#ff6b5c'], home: ['TỚI ĐÓN', '#e8e4da'] };
const RIDE_SEATS = v => v.type === 'bus' ? 0 : 2;   // two to each car of the column

/* ---------- a spot on a street lane ---------- */
// on a lane r0–r1 from (x, y), out of sight if possible (outOfSight: only out of sight), facing along the road
function roadSpot(x, y, r0, r1, kind, outOfSight) {
  const cand = [];
  for (const e of edges) {
    if (e.land || e.noTraffic || e.bridge) continue;
    const d = dist((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, x, y);
    if (d > r0 && d < r1) cand.push(e);
  }
  for (let pass = 0; pass < (outOfSight ? 1 : 2); pass++) for (let tries = 0; tries < 30 && cand.length; tries++) {
    const e = cand[Math.floor(Math.random() * cand.length)], fwd = Math.random() < 0.5, A = nodes[fwd ? e.a : e.b], B = nodes[fwd ? e.b : e.a];
    const L = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / L, dy = (B.y - A.y) / L, u = rr(0.3, 0.7), off = kind === 'moto' ? 30 : LANE;
    const sx = A.x + (B.x - A.x) * u - dy * off, sy = A.y + (B.y - A.y) * u + dx * off;
    if ((pass === 0 && inView(sx, sy, 90)) || anyVehicleNear(sx, sy, 60) || solidAt(sx, sy)) continue;
    return { x: sx, y: sy, a: Math.atan2(dy, dx) };
  }
  return null;
}

/* ---------- the player fighting from a vehicle ---------- */
// what is worth shooting at from the car: zombies, a gang after the player (or a rival gang of the
// player's), the police when wanted, and the cars bringing gang backup or hunting the player
function carFoes() {
  const out = [];
  for (const z of zombies) if (z.state !== 'dead') out.push(z);
  for (const g of gangers) if (!g.inCar && g.state !== 'down' && g.state !== 'surrender' && g.state !== 'run' && (gangHostile(g) || rivalCrew(g.crew))) out.push(g);
  if (G.stars > 0) { for (const o of cops) if (o.state !== 'down') out.push(o); for (const r of raiders) if (r.state !== 'down') out.push(r); }
  for (const v of TURF.cars) if (!v.dead && v.riders.length && v.backup.hate > 0) out.push(v);
  for (const v of vehicles) if ((v.hunting || (v.biker && v.biker.crew && v.biker.crew.hate > 0 && v.riders.length)) && !v.dead) out.push(v);
  return out;
}
// the nearest foe in range with a clear line, ones ahead of the camera first
function carTarget(v, R) {
  let best = null, bs = Infinity;
  for (const t of carFoes()) {
    if (t === v) continue;
    const d = dist(v.x, v.y, t.x, t.y); if (d > R) continue;
    const off = Math.abs(wrapAng(Math.atan2(t.y - v.y, t.x - v.x) - CAM.yaw));
    const s = d * (1 + off * 0.35);
    if (s < bs && hasLOS(v.x, v.y, t.x, t.y)) { bs = s; best = t; }
  }
  return best;
}
const canCarAttack = () => { const v = P.car, w = WEAP[P.weapon]; return !!v && !v.dead && P.weapon !== 'fist' && (!w.melee || (w.blade && v.type === 'moto')); };
function carCombat(dt, c) {
  P.aiming = false; P.gunUp = 0; P.fireQ = 0; P.crouch = false; P.cover = null;
  const v = P.car, w = WEAP[P.weapon];
  if (!c.fire || P.fireCD > 0 || !canCarAttack() || G.over || P.downT > 0) return;
  if (w.melee) {
    // a swing at whoever is beside the bike
    const t = carTarget(v, w.reach + 22), ang = t ? Math.atan2(t.y - v.y, t.x - v.x) : v.a + Math.PI / 2;
    P.swingT = 0.24; P.fireCD = w.rate * 1.15; P.carAng = ang;
    meleeHit(v.x, v.y, ang, Object.assign({}, w, { reach: w.reach + 10 }), 'player');
    G.carHits = (G.carHits || 0) + 1;
    return;
  }
  if (!(P.ammo[P.weapon] > 0)) { autoSwitch(); return; }
  if (!sungCan(w, P.weapon)) return;
  if (w.throw) {
    // a bottle out of the window (or off the bike) at the nearest foe, or straight out to the side
    const t = carTarget(v, w.range * 0.9), ang = t ? Math.atan2(t.y - v.y, t.x - v.x) : CAM.yaw;
    P.ammo[P.weapon]--; P.swingT = 0.3; P.carAng = ang; P.fireCD = w.rate * 1.2;
    throwBottle(v.x, v.y, ang, w, 'player', t ? dist(v.x, v.y, t.x, t.y) : w.range * 0.7, 0, v);
    G.carShots = (G.carShots || 0) + 1;
    if (P.ammo[P.weapon] === 0) { toast('Hết ' + w.name.toLowerCase()); autoSwitch(); }
    return;
  }
  const t = carTarget(v, Math.min(w.range * 0.85, 360));
  const ang = t ? Math.atan2(t.y - v.y, t.x - v.x) : CAM.yaw, r = Math.max(v.d.L, v.d.W) / 2 + 4;
  // a shaky hand from a moving car: more spread, more on a bike
  const spread = (w.spread || 0.03) * 1.5 + (v.type === 'moto' ? 0.015 : 0) + Math.min(0.03, Math.abs(v.vf) / 20000);
  P.ammo[P.weapon]--; P.shotT = G.t; P.carAng = ang; P.fireCD = w.rate * 1.2;
  if (w.sp) vkFire(v.x + Math.cos(ang) * r, v.y + Math.sin(ang) * r, ang, w, 'player', v); else shoot(v.x + Math.cos(ang) * r, v.y + Math.sin(ang) * r, ang, Object.assign({}, w, { spread }), 'player');
  sungShot(w, P.weapon);
  netShot(ang, WORDER.indexOf(P.weapon)); crime('gunfire');
  G.carShots = (G.carShots || 0) + 1;
  if (P.ammo[P.weapon] === 0) { toast('Hết đạn ' + w.name.toLowerCase()); autoSwitch(); }
}

/* ---------- orders for the team's cars ---------- */
function rideCmd() {
  if (!mates.length) { toast(IN.touch ? 'Chưa có đàn em: đứng sát một người rồi chạm ĐỘI để rủ' : 'Chưa có đàn em: đứng sát một người rồi nhấn G để rủ'); return; }
  RIDE.cmd = (RIDE.cmd + 1) % RIDE_CMDS.length; RIDE.tgt = null; RIDE.tgtT = 0;
  const C = RIDE_CMDS[RIDE.cmd], R = RIDE.cars[0];
  const sp = (R && mates.find(m => m.inCar === R)) || mates.find(m => m.state !== 'down');
  if (sp) say(sp, C.say, true);
  for (const v of RIDE.cars) if (v.ai) { v.ai.cpts = null; v.ai.pathT = 0; }
  toast('Xe đàn em: ' + C.name + (R ? '' : ' (khi đàn em đi xe riêng)') + (IN.touch ? ' · chạm ĐỘI để đổi lệnh' : ' · nhấn G để đổi lệnh'), 3);
  sfxPickup();
}
const rideCmdKey = () => RIDE_CMDS[RIDE.cmd].k;
const foeGone = t => !t || t.dead || t.state === 'dead' || t.state === 'down' || (t.d && vehicles.indexOf(t) < 0);
// what the team's cars go after: the nearest foe round the player, a foe's car first
function rideFoe(R, pv) {
  const t = RIDE.tgt;
  if (!foeGone(t) && dist(t.x, t.y, pv.x, pv.y) < 900 && G.t < RIDE.tgtT) return t;
  RIDE.tgtT = G.t + 1; RIDE.tgt = null;
  let bs = 650;
  for (const f of carFoes()) {
    if (f === pv || RIDE.cars.includes(f) || foeGone(f)) continue;
    const d = dist(f.x, f.y, pv.x, pv.y), s = d * (f.d ? 0.6 : 1);
    if (d < 650 && s < bs) { bs = s; RIDE.tgt = f; }
  }
  return RIDE.tgt;
}
// a point on open ground ahead of the player's car (closer in if the far one is inside a wall)
function rideAhead(pv, R) {
  const ahead = (R ? rideGap(R, pv) * 1.25 : 110) + Math.min(120, Math.abs(pv.vf) * 0.3);
  for (const k of [1, 0.65, 0.4]) {
    const x = pv.x + Math.cos(pv.a) * ahead * k, y = pv.y + Math.sin(pv.a) * ahead * k;
    if (!solidAt(x, y) && clearPath(pv.x, pv.y, x, y)) return { x, y };
  }
  return { x: pv.x + Math.cos(pv.a) * 40, y: pv.y + Math.sin(pv.a) * 40 };
}

/* ---------- the column: tracks, gaps ---------- */
const rideCar = role => RIDE.cars.find(v => v.cvRole === role) || null;
const rideRiders = v => mates.filter(m => m.inCar === v);
// the safe gap kept behind the car in front: half of each length, 40 more, and about 0.55 s of its speed
const rideGap = (f, L) => (f.d.L + L.d.L) / 2 + 40 + Math.max(0, L.vf) * 0.55;
// the tracks a car of the column leaves (a point every 6 along the way it drove)
function rideTrailRec(L) {
  let tr = RIDE.trails.get(L); if (!tr) { tr = []; RIDE.trails.set(L, tr); }
  // backing up: the tracks it takes back are rubbed out (or the car behind would count them as distance and close in)
  if (L.vf < -8) { while (tr.length > 1 && (tr[tr.length - 1].x - L.x) * Math.cos(L.a) + (tr[tr.length - 1].y - L.y) * Math.sin(L.a) > -3 && dist2(tr[tr.length - 1].x, tr[tr.length - 1].y, L.x, L.y) < 90 * 90) tr.pop(); return tr; }
  const last = tr[tr.length - 1];
  if (!last || dist(last.x, last.y, L.x, L.y) > 6) { tr.push({ x: L.x, y: L.y, a: L.a, sp: L.ai && L.speed < 90 && (L.ai._lim === 'vmax' || L.ai._lim === 'pack') ? undefined : L.speed });   /* (no speed where it was only waiting for the others) */ if (tr.length > 260) tr.shift(); }
  return tr;
}
// the point s back along L's tracks (past their start: straight on back the way it faced)
function trailAt(L, tr, s0) {
  let px = L.x, py = L.y, pa = L.a, s = 0;
  for (let i = tr.length - 1; i >= 0; i--) {
    const q = tr[i], dd = dist(px, py, q.x, q.y);
    if (s + dd >= s0 && dd > 0) { const k = (s0 - s) / dd; return { x: px + (q.x - px) * k, y: py + (q.y - py) * k, a: q.a }; }
    s += dd; px = q.x; py = q.y; pa = q.a;
  }
  const x = px - Math.cos(pa) * (s0 - s), y = py - Math.sin(pa) * (s0 - s);
  return solidAt(x, y) ? { x: px, y: py, a: pa } : { x, y, a: pa };
}
// v drives in L's tracks, its place `back` behind L: it steers at a point further up the tracks (further
// when fast, never across a corner) and keeps station on its place (ai.pack, ai.slotD in aiPro); L is
// ai.conv: never passed, only followed at the gap
function rideInTracks(v, L, back) {
  const tr = RIDE.trails.get(L) || rideTrailRec(L), ai = v.ai;
  const slot = trailAt(L, tr, back), la0 = clamp(30 + Math.abs(v.vf) * 0.25, 30, 110);
  let look = null;
  for (const la of [la0, la0 * 0.6, 22]) { const q = trailAt(L, tr, Math.max(0, back - la)); if (bikerClear(v.x, v.y, q.x, q.y)) { look = q; break; } }
  if (!look) look = trailAt(L, tr, Math.max(0, back - 18));
  ai.slotD = (slot.x - v.x) * Math.cos(slot.a) + (slot.y - v.y) * Math.sin(slot.a);
  if (Math.abs(ai.slotD) > 260) ai.slotD = Math.sign(ai.slotD) * dist(v.x, v.y, slot.x, slot.y);
  if (!v.cvT) v.cvT = { x: 0, y: 0, near: 4 };
  if (ai.T !== v.cvT) { ai.T = v.cvT; ai.cpts = null; ai.pathT = 0; }
  v.cvT.x = look.x; v.cvT.y = look.y; ai.arrived = false; ai.pack = L; ai.conv = L;
  // no faster through each bit of the tracks than the car in front went through it (a little more), braking
  // in time for the slow bits: the corners it slowed for
  let cap = Math.sqrt(L.speed * L.speed * 1.2 + 2 * v.d.brake * 0.7 * Math.max(0, back - 10)), sAt = 0, px = L.x, py = L.y;
  const br = v.d.brake * 0.7;
  for (let i = tr.length - 1; i >= 0 && sAt < back; i--) {
    const q = tr[i]; sAt += dist(px, py, q.x, q.y); px = q.x; py = q.y;
    if (q.sp !== undefined) cap = Math.min(cap, Math.sqrt(q.sp * q.sp * 1.2 + 2 * br * Math.max(0, back - sAt - 10)));
  }
  ai.vmax = Math.max(25, cap);
  return slot;
}
// v's own place on L's tracks (the latest bit it is on, facing the same way): drive on along them, a safe gap behind.
// False: not on them (or held up on them), so it has to find its own way to L
function rideOnTracks(v, L, want, dt) {
  const tr = RIDE.trails.get(L), ai = v.ai; if (!tr || tr.length < 3) return false;
  v.cvHeldT = v.speed < 25 && L.speed > 25 ? (v.cvHeldT || 0) + dt : Math.max(0, (v.cvHeldT || 0) - dt * 0.5);
  if (v.cvHeldT > 3) { v.cvOffT = G.t + 6; v.cvHeldT = 0; }
  if (G.t < (v.cvOffT || 0)) return false;
  let i0 = -1, bd = 50 * 50;
  for (let i = tr.length - 1; i >= 0; i--) {
    const q = tr[i], d2 = dist2(q.x, q.y, v.x, v.y);
    if (d2 < bd && Math.cos(q.a - v.a) > 0.2) { bd = d2; i0 = i; } else if (i0 >= 0 && d2 > 90 * 90) break;
  }
  // off them (ran wide in a corner, facing the other way): back on at the nearest bit it can drive straight to
  const off = i0 < 0;
  if (off) { bd = 320 * 320; for (let i = tr.length - 1; i >= 0; i -= 2) { const q = tr[i], d2 = dist2(q.x, q.y, v.x, v.y); if (d2 < bd && bikerClear(v.x, v.y, q.x, q.y)) { bd = d2; i0 = i; } } }
  if (i0 < 0) return false;
  const la = off ? 45 : clamp(30 + Math.abs(v.vf) * 0.25, 30, 110), br = v.d.brake * 0.7;
  let s = 0, px = tr[i0].x, py = tr[i0].y, look = null, near = null, cap = 1e9;
  for (let i = i0 + 1; i < tr.length; i++) {
    const q = tr[i]; s += dist(px, py, q.x, q.y); px = q.x; py = q.y;
    if (s <= 24) near = q; if (s <= la && bikerClear(v.x, v.y, q.x, q.y)) look = q;
    if (q.sp !== undefined && s < 420) cap = Math.min(cap, Math.sqrt(q.sp * q.sp * 1.2 + 2 * br * Math.max(0, s - 10)));
  }
  s += dist(px, py, L.x, L.y); if (s <= la) look = L;
  if (!look) look = off ? tr[i0] : near; if (!look || !bikerClear(v.x, v.y, look.x, look.y)) return false;
  if (!v.cvT) v.cvT = { x: 0, y: 0, near: 4 };
  if (ai.T !== v.cvT) { ai.T = v.cvT; ai.cpts = null; ai.pathT = 0; }
  v.cvT.x = look.x; v.cvT.y = look.y; ai.arrived = false; ai.pack = L; ai.conv = L; ai.slotD = s - want; v.cvS = s; v.cvSt = G.t; v.cvSL = L;
  ai.vmax = clamp(Math.min(cap, Math.max(0, L.vf) + (s - want) * 1.2), 20, off ? 130 : v.d.max);
  return true;
}
// how far v still has to drive to W along the roads (planned again every half second): which car of the
// column is in front, and by how much
function rideLeft(v, W) {
  if (v.cvLW !== W || G.t > v.cvLT || !v.cvLP) {
    v.cvLW = W; v.cvLT = G.t + 0.5;
    const s0 = nearestNodeClear(v.x, v.y, v.ez), p = astar(s0, nearestNodeClear(W.x, W.y)) || [s0], rest = new Array(p.length);
    rest[p.length - 1] = dist(nodes[p[p.length - 1]].x, nodes[p[p.length - 1]].y, W.x, W.y);
    for (let i = p.length - 2; i >= 0; i--) rest[i] = rest[i + 1] + dist(nodes[p[i]].x, nodes[p[i]].y, nodes[p[i + 1]].x, nodes[p[i + 1]].y);
    v.cvLP = p; v.cvLR = rest;
  }
  // (the plan is kept for half a second; where the car is along it, every frame)
  const p = v.cvLP; let i0 = 0;
  if (p.length >= 2) { const A = nodes[p[0]], B = nodes[p[1]]; if ((v.x - A.x) * (B.x - A.x) + (v.y - A.y) * (B.y - A.y) > 0) i0 = 1; }   // already past the first junction
  return dist(v.x, v.y, nodes[p[i0]].x, nodes[p[i0]].y) + v.cvLR[i0];
}
// how far L is in front of v on the way to W (along the roads), or -1: not in front (behind, beside, or on
// a loop away from the marker, so its tracks do not lead there)
function rideFront(L, v, W) {
  const gap = rideLeft(v, W) - rideLeft(L, W);
  return gap > 40 && dist(L.x, L.y, W.x, W.y) < dist(v.x, v.y, W.x, W.y) + 60 ? gap : -1;
}
// the car out in front leads the way to the map marker: on to it (and a little past it, so the
// player's car can pull up on it), no further ahead of the player's car than a gap and a half
function rideGuide(R, pv, W) {
  const key = Math.round(W.x) + ',' + Math.round(W.y), ai = R.ai;
  if (R.cvKey !== key) { R.cvKey = key; R.cvEnd = null; }
  if (!R.cvEnd && dist(R.x, R.y, W.x, W.y) < 300) {
    // (on along the road it is driving, so it is a point in the lane)
    const a = R.a;
    for (const s of [140, 90, 50, 0]) { const x = W.x + Math.cos(a) * s, y = W.y + Math.sin(a) * s; if (!s || (!solidAt(x, y) && onRoadway(x, y) && clearPath(W.x, W.y, x, y))) { R.cvEnd = { x, y }; break; } }
  }
  const g = R.cvEnd || W;
  if (!R.cvG) R.cvG = { x: 0, y: 0, near: 45 };
  if (ai.T !== R.cvG || R.cvG.x !== g.x || R.cvG.y !== g.y) { R.cvG.x = g.x; R.cvG.y = g.y; ai.T = R.cvG; ai.cpts = null; ai.pathT = 0; ai.arrived = false; }
  ai.pack = null; ai.conv = null; ai.slotD = undefined; ai.passBy = [pv, rideCar('rear')];
  // behind the player's car (just formed up): flat out to get in front; in front: waits for it
  // (in its tracks: the true distance along them; else by the road map)
  const d = pv.cvSL === R && G.t - pv.cvSt < 0.3 ? Math.max(1, pv.cvS) : rideFront(R, pv, W);
  if (d > rideGap(pv, R) * 2.2 + 60) { ai.waitT = 0.1; ai.vmax = 0; return; }   // far ahead: stops and waits
  ai.vmax = d < 0 ? 0 : clamp(Math.max(0, pv.vf) + (rideGap(pv, R) * 1.5 - d) * 1.3, 12, R.d.max);
}
// the player's car, driven by a teammate (6m-doors.js passDrive): with a marker, it waits (15 s at most)
// for the car leading the way to get out in front, then follows that car wherever it goes (it leads to
// the marker: rideGuide), a safe gap behind it, never passing it (ai.conv, ai.noPass: aiPro); lost far
// from it, on to the marker by its own way, easy, so the leading car can catch up. True: hold on where it is.
function rideChauffeur(v, dt) {
  const ai = v.ai; if (!ai || ai.kind !== 'goto') return false;
  if (!ai.cvW) ai.cvW = ai.T;   // (the marker, as passPlan set it)
  const W = G.waypoint, L = rideCar('lead');
  // the team still getting into their cars: wait for them (not while wanted)
  if (W && !G.stars && v.speed < 60 && RIDE.cars.some(R => !R.ai && (R.cvStartT || 0) < 7)) return true;
  const key = W ? Math.round(W.x) + ',' + Math.round(W.y) : '';
  if (v.cvKey !== key) { v.cvKey = key; v.cvFormT = 0; v.cvLed = false; }
  const setT = t => { if (ai.T !== t) { ai.T = t; ai.cpts = null; ai.pathT = 0; ai.arrived = false; } };
  ai.conv = null; ai.pack = null; ai.slotD = undefined; ai.vmax = 0; v.cvFollow = false;
  if (!(W && L && L.ai && L.mode === 'guide' && !L.dead)) { setT(ai.cvW); return false; }
  const want = rideGap(v, L);
  // forming up: the leading car has to get past first (it goes flat out while behind: rideGuide)
  if (!v.cvLed) {
    if (rideFront(L, v, W) > want * 0.7) v.cvLed = true;
    else if (!G.stars && (v.cvFormT += dt) < 15) return true;
    else v.cvLed = true;
  }
  const dl = dist(L.x, L.y, v.x, v.y);
  // nearly there: straight on to the marker (the leading car has pulled up just past it)
  // (still not into the back of it, unless it stands on the marker itself)
  if (dist(v.x, v.y, W.x, W.y) < 300) { setT(ai.cvW); if (dist(L.x, L.y, W.x, W.y) > 90) ai.conv = L; return false; }
  if (rideOnTracks(v, L, want, dt)) v.cvFollow = true;   // in the tracks of the leading car: no guessing which way it went
  else if (dl < 900) {
    // after it, wherever it goes: a safe gap behind it (the gap in a straight line is never more than
    // the one along the road, so this keeps it at least that far back)
    if (!v.cvFT) v.cvFT = { x: 0, y: 0, near: 8 };
    v.cvFT.x = L.x; v.cvFT.y = L.y; setT(v.cvFT);
    ai.conv = L; v.cvFollow = true;
    ai.vmax = clamp(Math.max(0, L.vf) + (dl - want) * 1.2, 20, v.d.max);
  } else {
    // lost from it: on to the marker, easy (not while wanted), so it catches up (or waits up ahead)
    setT(ai.cvW);
    if (!G.stars) ai.vmax = v.d.max * 0.5;
  }
  return false;
}

/* ---------- wedged against a wall or a post: way out planned first ---------- */
// would the car's box at (x, y, a) touch a wall, a post or another car? (how many of its outline points), or someone on foot
function rideBoxHits(v, x, y, a, near, folk) {
  const c = Math.cos(a), s = Math.sin(a), hl = v.d.L / 2, hw = v.d.W / 2; let n = 0;
  for (const f of [-hl, -hl / 2, 0, hl / 2, hl]) for (const l of f === -hl || f === hl ? [-hw, 0, hw] : [-hw, hw]) {
    const px = x + c * f - s * l, py = y + s * f + c * l;
    if (solidAt(px, py) || circAt(px, py, 1)) { n++; continue; }
    for (const o of near) { const oc = Math.cos(o.a), os = Math.sin(o.a), dx = px - o.x, dy = py - o.y; if (Math.abs(dx * oc + dy * os) < o.d.L / 2 + 2 && Math.abs(-dx * os + dy * oc) < o.d.W / 2 + 2) { n++; break; } }
  }
  for (const p of folk) { const dx = p.x - x, dy = p.y - y; if (Math.abs(dx * c + dy * s) < hl + 9 && Math.abs(-dx * s + dy * c) < hw + 9) n++; }
  return n;
}
// one leg driven slowly (dir 1 ahead, -1 back) with the wheel held: where it ends, how far it got
function rideLeg(v, q, dir, st, len, near, folk) {
  let { x, y, a } = q, s = 0, h0 = rideBoxHits(v, x, y, a, near, folk); const k = st * v.d.turn / 125;
  while (s < len) {
    const a2 = a + k * 5 * dir, x2 = x + Math.cos(a2) * 5 * dir, y2 = y + Math.sin(a2) * 5 * dir, h = rideBoxHits(v, x2, y2, a2, near, folk);
    if (h > h0) break;   // (touching something already: it may only get better)
    h0 = h; x = x2; y = y2; a = a2; s += 5;
  }
  return { x, y, a, s };
}
// back (or ahead), then the other way: of all the ways tried, the one that ends furthest along, facing (tx, ty)
function rideWayOut(v, tx, ty) {
  const near = vehicles.filter(o => o !== v && !o.ghost && dist2(o.x, o.y, v.x, v.y) < 170 * 170), q0 = { x: v.x, y: v.y, a: v.a };
  const folk = peds.concat(gangers, cops, zombies).filter(p => p.state !== 'dead' && !p.inCar && dist2(p.x, p.y, v.x, v.y) < 150 * 150);
  let best = null, bs = -1e9;
  for (const dir of [-1, 1]) for (const s1 of [0, -0.5, 0.5, -1, 1]) for (const len of [30, 55, 85]) {
    const A = rideLeg(v, q0, dir, s1, len, near, folk); if (A.s < 10) continue;
    for (const s2 of [0, -0.5, 0.5, -1, 1]) {
      const B = rideLeg(v, A, -dir, s2, 80, near, folk), e = Math.abs(wrapAng(Math.atan2(ty - B.y, tx - B.x) - B.a)), fr = rideLeg(v, B, 1, 0, 40, near, folk).s;
      const sc = B.s + fr - e * 45 - A.s * 0.4 + (dist(v.x, v.y, tx, ty) - dist(B.x, B.y, tx, ty)) * 0.3;
      if (sc > bs) { bs = sc; best = [{ dir, st: s1, len: A.s }, { dir: -dir, st: s2, len: B.s }]; }
    }
  }
  return best;
}
// every frame for a car of the column (aiChase): true while it is working its way out
// a passer-by standing right in front of a team car that wants through steps aside
function rideAskPed(v) {
  const ca = Math.cos(v.a), sa = Math.sin(v.a);
  for (const p of peds) {
    if (p.job || (p.state !== 'walk' && p.state !== 'return' && p.state !== 'cross')) continue;
    const dx = p.x - v.x, dy = p.y - v.y, f = dx * ca + dy * sa, l = -dx * sa + dy * ca; if (f < 0 || f > v.d.L / 2 + 40 || Math.abs(l) > v.d.W / 2 + 14) continue;
    let s = l < 0 ? -1 : 1; if (solidAt(p.x - sa * s * 22, p.y + ca * s * 22)) s = -s;
    p.fx = p.x + sa * s * 40; p.fy = p.y - ca * s * 40; p.state = 'run'; p.runT = 0.9; p.flee = 40; p.cross = null;
  }
}
function rideUnwedge(v, dt, tx, ty) {
  const ai = v.ai, C = GAME_CONFIG.convoy, W = ai.wg || (ai.wg = { x: v.x, y: v.y, t: 0, X: v.x, Y: v.y, T: 0, legs: null });
  if (W.legs) {
    const g = W.legs[0]; g.t = (g.t || 0) + dt; g.go = (g.go || 0) + Math.max(0, v.vf * g.dir) * dt;
    g.st0 = v.speed < 6 && g.t > 0.4 ? (g.st0 || 0) + dt : 0;
    if (g.go >= g.len || g.t > 3.5 || g.st0 > 0.5) { W.legs.shift(); if (!W.legs.length) { W.legs = null; W.t = 0; W.x = v.x; W.y = v.y; ai.cpts = null; ai.pathT = 0; ai.stuckT = 0; ai.revT = 0; } }
    else { v.steer = g.st; v.hb = false; v.throttle = v.vf * g.dir < C.wedgeSpeed ? 0.7 * g.dir : 0; }
    return true;
  }
  // (two watches: hardly moved at all, or to and fro on the same spot for longer)
  if (dist2(v.x, v.y, W.X, W.Y) > 100 * 100) { W.X = v.x; W.Y = v.y; W.T = 0; }
  if (dist2(v.x, v.y, W.x, W.y) > 28 * 28) { W.x = v.x; W.y = v.y; W.t = 0; }
  // (only while it is trying to move, or held up by someone standing there or by a car nobody is moving; not in the traffic)
  const o = ai.obV, soft = v.speed < 25 && (ai._lim === 'av:ped' || (ai._lim === 'av:car' && o && o.speed < 15 && (!o.driver || rudeDriver(o)) && o !== ai.conv));
  if (v.throttle > 0.3 || ai.revT > 0 || soft) { W.t += dt; W.T += dt; }
  if (ai._lim === 'av:ped' && v.speed < 25 && W.t > C.wedgeT * 0.5) rideAskPed(v);
  const fro = W.T > C.wedgeT * 2.5;
  if (W.t < C.wedgeT && !fro) return false;
  W.t = W.T = 0;
  const ca = Math.cos(v.a), sa = Math.sin(v.a), hl = v.d.L / 2 + 6, hw = v.d.W / 2 + 5;
  if (!soft && !fro && ![[hl, -hw], [hl, 0], [hl, hw], [0, -hw], [0, hw], [-hl, -hw], [-hl, 0], [-hl, hw]].some(([f, l]) => proHard(v.x + ca * f - sa * l, v.y + sa * f + ca * l, 2))) return false;
  W.legs = rideWayOut(v, tx, ty); if (W.legs) { ai.revT = 0; W.n = (W.n || 0) + 1; }
  return !!W.legs;
}

/* ---------- the team's cars ---------- */
function rideRelease(v, out) {
  // everyone out round the car; the car stays parked there
  for (const m of mates) if (m.inCar === v) {
    const s = freeSpotNear(v.x, v.y, v.d.L / 2 + 8, v.d.L / 2 + 36, false) || { x: v.x, y: v.y };
    m.inCar = null; m.x = s.x; m.y = s.y; m.vx = m.vy = 0; m.path = null; m.state = 'idle'; m.thinkT = 0;
    if (out) hurtAlly(m, m.max * 0.5, rr(-1, 1), rr(-1, 1));
  }
  for (const m of mates) if (m.boardV === v) m.boardV = null;
  v.mateCar = false; v.keep = false; v.passenger = null; v.cvRole = null; v.mode = null;
  if ('cvTune' in v) { v.tune = v.cvTune; delete v.cvTune; applyTune(v); }
  if (v.driver === 'ai') { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; }
  const i = RIDE.cars.indexOf(v); if (i >= 0) RIDE.cars.splice(i, 1);
  RIDE.trails.delete(v);
}
function rideGo(v) {
  const riders = rideRiders(v);
  v.driver = 'ai'; v.sleep = false; v.role = 'matecar'; v.keep = true;
  v.ai = { kind: 'goto', T: { x: P.x, y: P.y, near: 60 }, via: [], aggr: 1, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
  if (v.type === 'moto' && riders[0]) { v.rider = { shirt: riders[0].look.shirt, helmet: riders[0].capCol || '#e8e4da' }; v.passenger = riders[1] ? { shirt: riders[1].look.shirt, helmet: riders[1].capCol || '#e8e4da', mate: riders[1] } : null; }
  if (riders[0]) say(riders[0], v.cvRole === 'lead' ? 'Em đi trước mở đường!' : 'Em chặn hậu cho đại ca!', true);
}
// one of the team's cars, every frame
function rideDrive(R, pv, dt) {
  const riders = rideRiders(R);
  if (!R.ai) {
    // waiting for them to get in (not for ever)
    const boarding = mates.filter(m => m.boardV === R);
    R.cvStartT = (R.cvStartT || 0) + dt;
    if (R.cvStartT > 14) for (const m of boarding) { m.boardV = null; m.inCar = R; m.x = R.x; m.y = R.y; m.hold = null; }
    if (riders.length && (!boarding.length || R.cvStartT > 7)) { for (const m of boarding) m.boardV = null; rideGo(R); }
    else if (!riders.length && !boarding.length) rideRelease(R);
    return;
  }
  if (!riders.length) { rideRelease(R); return; }
  const ai = R.ai, cmd = pv ? rideCmdKey() : 'home';
  ai.ram = null; ai.aggr = 1; ai.passBy = null;
  if (!pv) {
    // the player is on foot: drive up to them (the front car a little ahead of the back one) and get out
    if (ai.T === R.cvT || ai.T === R.cvG) ai.T = { x: P.x, y: P.y, near: 70 };
    ai.T.x = P.x; ai.T.y = P.y; ai.T.near = R.cvRole === 'lead' ? 70 : 130;
    ai.pack = null; ai.conv = null; ai.slotD = undefined; ai.vmax = 0; R.mode = 'home';
    const d = dist(R.x, R.y, P.x, P.y);
    if (ai.arrived || (d < 150 && Math.abs(R.vf) < 30)) { rideRelease(R); return; }
  } else if (cmd === 'attack') {
    const f = rideFoe(R, pv);
    ai.pack = null; ai.conv = null; ai.slotD = undefined; ai.vmax = 0;
    if (!R.cvA) R.cvA = { x: 0, y: 0, near: 60 };
    if (ai.T !== R.cvA) { ai.T = R.cvA; ai.cpts = null; ai.pathT = 0; }
    if (f && f.d) {
      // a foe's car: aim just ahead of it to cut it off and ram it
      const lead = Math.min(0.7, dist(R.x, R.y, f.x, f.y) / 400);
      R.cvA.x = f.x + (f.vx || 0) * lead + Math.cos(f.a) * 25; R.cvA.y = f.y + (f.vy || 0) * lead + Math.sin(f.a) * 25; R.cvA.near = 8;
      ai.ram = f;   // flat out into it: not something to steer round (aiPro)
    } else if (f) { R.cvA.x = f.x; R.cvA.y = f.y; R.cvA.near = 85; }
    else { rideInTracks(R, pv, rideGap(R, pv) + (R.cvRole === 'lead' && rideCar('rear') ? rideGap(R, pv) : 0)); }
    R.mode = f ? 'attack' : 'follow';
    ai.arrived = false;
  } else if (R.cvRole === 'lead' && cmd === 'escort') {
    const W = G.waypoint;
    if (W && dist(pv.x, pv.y, W.x, W.y) > 120) { rideGuide(R, pv, W); R.mode = 'guide'; }
    else {
      // out in front of the player's car: by it on one side first (not into its back), then ahead
      ai.pack = null; ai.conv = null; ai.slotD = undefined; ai.vmax = 0; ai.passBy = [pv, rideCar('rear')];
      if (!R.cvA) R.cvA = { x: 0, y: 0, near: 40 };
      if (ai.T !== R.cvA) { ai.T = R.cvA; ai.cpts = null; ai.pathT = 0; }
      const ca = Math.cos(pv.a), sa = Math.sin(pv.a), f = (R.x - pv.x) * ca + (R.y - pv.y) * sa, side = (R.x - pv.x) * -sa + (R.y - pv.y) * ca;
      if (f < pv.d.L / 2 + R.d.L / 2) {
        let sd = side >= 0 ? 1 : -1;
        const off = (pv.d.W + R.d.W) / 2 + 12, at = Math.max(f + 70, -20);
        if (solidAt(pv.x + ca * at - sa * off * sd, pv.y + sa * at + ca * off * sd)) sd = -sd;
        R.cvA.x = pv.x + ca * at - sa * off * sd; R.cvA.y = pv.y + sa * at + ca * off * sd; R.cvA.near = 12;
      } else { const q = rideAhead(pv, R); R.cvA.x = q.x; R.cvA.y = q.y; R.cvA.near = 40; }
      ai.arrived = false; R.mode = 'lead';
    }
  } else {
    // behind: in the tracks of the player's car (BÁM SAU: the front car behind the back one)
    const rear = rideCar('rear'), L = R.cvRole === 'lead' && rear && rear.ai ? rear : pv;
    rideInTracks(R, L, rideGap(R, L));
    // the car in front stuck or turning round (nose against something) and this one right behind it: back off, give it room
    L.cvStillT = L.speed < 40 && (!L.ai || !L.ai.arrived) ? (L.cvStillT || 0) + dt : 0;
    if (L.cvStillT > 1.5 && dist(R.x, R.y, L.x, L.y) < (R.d.L + L.d.L) / 2 + 50 && !(ai.revT > 0)) { ai.revT = 1.2; ai.revDir = 0; ai.revA = R.a; ai.revAng = 0; }
    R.mode = cmd === 'follow' ? 'follow' : 'rear';
  }
  // fallen far behind out of sight: on to a road nearer the player, out of sight too
  // (the car leading the way waits for the player's car up ahead: only much further, and then on ahead of it)
  const tg = pv || P, d = dist(R.x, R.y, tg.x, tg.y), W = G.waypoint, guide = R.mode === 'guide' && W;
  if (d > (guide ? 1500 : 900) && !inView(R.x, R.y, 60)) {
    let s = null;
    for (let k = 0; k < (guide ? 8 : 1) && !s; k++) { s = roadSpot(tg.x, tg.y, 250, 520, R.type, true); if (s && guide && dist(s.x, s.y, W.x, W.y) > dist(tg.x, tg.y, W.x, W.y) - 150) s = null; }
    if (s) { R.x = s.x; R.y = s.y; R.a = s.a; R.vx = R.vy = R.w = 0; ai.cpts = null; ai.pathT = 0; RIDE.trails.delete(R); for (const m of riders) { m.x = s.x; m.y = s.y; } }
  }
}
// the convoy's cars get the gang's tuning while they ride with the player (put back when released)
function rideTune(v) { if (!('cvTune' in v)) { v.cvTune = v.tune; v.tune = Object.assign({}, v.tune || {}, { eng: Math.max(2, (v.tune && v.tune.eng) || 0), grip: Math.max(2, (v.tune && v.tune.grip) || 0) }); applyTune(v); } }
// the player rides and some of the team have no car yet: the next car of the column (the back one first)
function rideForm(pv, dt) {
  if (!pv) { RIDE.waitT = 0; return; }
  let pool = mates.filter(m => !m.inCar && m.state !== 'down' && !m.hold && !m.boardV && !(m.hei && pv.crew));
  // the one close by still to get into the player's car is not taken for the column
  if (mates.filter(m => m.inCar === pv).length < carSeats(pv) && pool.length && pv.speed < 60) {
    let best = null, bd = 260; for (const m of pool) { const d = dist(m.x, m.y, pv.x, pv.y); if (d < bd) { bd = d; best = m; } }
    if (best) pool = pool.filter(m => m !== best);
  }
  if (!pool.length) { RIDE.waitT = 0; return; }
  RIDE.waitT += dt;
  if (RIDE.waitT < 0.8) return;
  const lead = rideCar('lead'), rear = rideCar('rear'), role = !rear ? 'rear' : !lead ? 'lead' : null;
  if (!role) return;   // both cars out already: anyone else walks (and catches up out of sight)
  pool.sort((a, b) => dist(a.x, a.y, pv.x, pv.y) - dist(b.x, b.y, pv.x, pv.y));
  const n = role === 'rear' && !lead ? (pool.length >= 2 ? Math.ceil(pool.length / 2) : 1) : Math.min(2, pool.length);
  const grp = pool.slice(0, n), g0 = grp[0], gd = g0.gang >= 0 ? GANG_DEFS[g0.gang] : null;
  const bike = pv.type === 'moto', kind = bike ? 'moto' : 'sedan';
  // 1. an empty car parked close by: they walk over and get in
  let car = null, bd = 240;
  for (const v of vehicles) {
    if (v === pv || v.driver || v.dead || v.wreck || v.upside || v.type === 'bus' || v.mission || v.jacked || v.riders || v.mateCar || v.owned || v.story || v.flip) continue;
    const d = dist(v.x, v.y, g0.x, g0.y); if (d < bd) { bd = d; car = v; }
  }
  // 2. none: the gang's car is brought to a lane close by (out of sight if there is one), they walk to it
  let walk = true;
  if (!car) {
    const s = roadSpot(g0.x, g0.y, 30, 280, kind, false);
    if (s) car = makeVehicle(kind, s.x, s.y, s.a, { driver: null, role: 'parked', model: bike ? undefined : 'suv_lx', color: gd ? (bike ? gd.cap : gd.shirt) : (bike ? undefined : '#1d1f24') });
  }
  // 3. no lane close by either: a car of their own turns up out of sight, with them in it
  if (!car) {
    if (RIDE.waitT < 5 && grp.some(m => inView(m.x, m.y, 20))) return;
    const s = roadSpot(pv.x, pv.y, 220, 520, kind, false); if (!s) return;
    car = makeVehicle(kind, s.x, s.y, s.a, { driver: null, role: 'matecar', color: gd ? (bike ? gd.cap : gd.shirt) : undefined }); walk = false;
  }
  if (gd) car.tuned = true;
  car.mateCar = true; car.keep = true; car.sleep = false; car.cvRole = role; car.cvStartT = 0; car.mode = role;
  rideTune(car); RIDE.cars.push(car); RIDE.waitT = 0; RIDE.n++;
  const k = Math.min(grp.length, RIDE_SEATS(car));
  for (let i = 0; i < k; i++) {
    const m = grp[i]; m.hold = null; m.thinkT = 0;
    if (walk) m.boardV = car; else { m.inCar = car; m.x = car.x; m.y = car.y; m.tgt = null; }
  }
  say(g0, role === 'lead' ? 'Lấy xe, em đi trước mở đường!' : 'Lấy xe, em chặn hậu!', true);
  if (!walk) rideGo(car);
}
function rideUpdate(dt) {
  const pv = P.car && !P.car.dead ? P.car : null;
  for (let i = RIDE.cars.length - 1; i >= 0; i--) {
    const R = RIDE.cars[i];
    // the player took one of the team's cars: it is simply the player's car now
    if (R === P.car) { R.mateCar = false; R.keep = false; R.cvRole = null; R.mode = null; RIDE.cars.splice(i, 1); RIDE.trails.delete(R); continue; }
    if (vehicles.indexOf(R) < 0) { for (const m of mates) if (m.inCar === R) { m.inCar = null; m.x = P.x + rr(-30, 30); m.y = P.y + rr(-30, 30); } RIDE.cars.splice(i, 1); RIDE.trails.delete(R); continue; }
    if (R.dead) rideRelease(R, true);
  }
  // everyone's tracks (only the cars of the column, and the player's)
  if (pv) rideTrailRec(pv);
  for (const R of RIDE.cars) if (R.ai) rideTrailRec(R);
  for (const k of RIDE.trails.keys()) if (k !== pv && !RIDE.cars.includes(k)) RIDE.trails.delete(k);
  for (const R of RIDE.cars.slice()) rideDrive(R, pv, dt);
  rideForm(pv, dt);
}
