/* =====================================================================
   6z-capture.js: the gangs fight over the sights of the south
   (người dùng yêu cầu: các băng xe kéo xe đi chiếm các điểm)
   Every sight of MIỀN CẢNH ĐẸP (1d-south.js) has a capture point on its square. Now and then a gang
   sends a convoy of 2–3 cars from its HQ down the sea bridges to take one. Far from the camera it is
   settled quietly (an empty point is taken, a held one usually falls); near the camera the gang
   really fights whoever guards it. A point of the player's gang under attack: the player has
   CAP_SIEGE seconds to come and hold it. In a gang, the player can take a point by standing on it
   with no rival alive there for CAP_TAKE seconds. Points of the player's gang pay every CAP_DAY seconds.
   ===================================================================== */
const CAP_R = 150, CAP_TAKE = 6, CAP_PAY = 2500, CAP_DAY = 120, CAP_PRIZE = 8000, CAP_SIEGE = 90, CAP_GUARD_N = 4;
const CAP = { on: true, pts: [], convoys: [], t: 100, payT: CAP_DAY, n: 0, taken: 0, mine: 0, lost: 0 };
// owners: a GANG_DEFS idx (0–2), 'tt' (Trẻ Trâu, only through the player) or -1 (nobody)
const capDef = o => o === 'tt' ? BIKER_DEF : o >= 0 ? GANG_DEFS[o] || null : null;
const capMineIdx = () => { const d = myGang(); return d ? d.idx : null; };
const capIsMine = p => capMineIdx() !== null && p.own === capMineIdx();
function capInit() {
  if (CAP.pts.length || !SIGHTS.length) return;
  // to begin with: the three gangs hold some, the rest are free (the same every game)
  const start = [0, -1, 1, 2, -1, 0, 1, -1, 2, -1];
  SIGHTS.forEach((S, i) => CAP.pts.push({ S, name: S.name, x: S.cx, y: S.cy, own: start[i % start.length], guard: null, gT: 0, atk: null, siegeT: 0, hold: 0, holdBy: null, flash: 0 }));
}
function capClear() { CAP.convoys.length = 0; for (const p of CAP.pts) { p.guard = null; p.atk = null; p.siegeT = 0; p.hold = 0; } }
function capSaveData() { return CAP.pts.map(p => p.own); }
function capRestore(d) {
  capInit(); capClear();
  if (Array.isArray(d)) d.forEach((o, i) => { if (CAP.pts[i] && (o === -1 || o === 'tt' || (o >= 0 && o < GANG_DEFS.length))) CAP.pts[i].own = o; });
}
const capCrewOk = c => !!c && GANG.crews.includes(c) && gangAlive(c.members).length > 0;

/* ---------- a spot on a lane (city, east side or the south roads), out of sight ---------- */
function capSpot(x, y, r0, r1, kind) {
  const cand = [];
  for (const e of edges) {
    if (e.noTraffic || e.bridge || e.deck || (e.land && !e.south)) continue;
    // (by the nearest point of the road: the south's roads are long, a middle can be far off)
    const A = nodes[e.a], B = nodes[e.b], d = distToSeg(x, y, A.x, A.y, B.x, B.y);
    if (d < r1 && Math.max(dist(A.x, A.y, x, y), dist(B.x, B.y, x, y)) > r0) cand.push(e);
  }
  for (let tries = 0; tries < 60 && cand.length; tries++) {
    const e = cand[Math.floor(Math.random() * cand.length)], fwd = Math.random() < 0.5, A = nodes[fwd ? e.a : e.b], B = nodes[fwd ? e.b : e.a];
    const L = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / L, dy = (B.y - A.y) / L, off = kind === 'moto' ? 30 : LANE;
    const u = clamp(rr(70, L - 70) / L, 0.05, 0.95);   // clear of the junction boxes
    const sx = A.x + (B.x - A.x) * u - dy * off, sy = A.y + (B.y - A.y) * u + dx * off, sd = dist(sx, sy, x, y);
    if (sd < r0 || sd > r1) continue;
    if (inView(sx, sy, 90) || anyVehicleNear(sx, sy, 60) || solidAt(sx, sy)) continue;
    return { x: sx, y: sy, a: Math.atan2(dy, dx) };
  }
  return null;
}

/* ---------- a convoy: 2–3 cars of one gang driving to a point ---------- */
function capLaunch(def, p, force) {
  if (!def || !p) return null;
  const H = GANG_HQ.find(h => h.def === def) || { x: SBR[0], y: SPAN - CELL };
  const nCars = force ? 3 : Math.random() < 0.5 ? 2 : 3, cars = [];
  for (let k = 0; k < nCars; k++) {
    const kind = k === 1 && nCars === 3 ? 'van' : pick((def.cars || ['sedan']).filter(t => t !== 'moto').concat(['sedan']));
    const s = capSpot(H.x, H.y, 150, 1100, kind) || capSpot(H.x, H.y, 150, 2200, kind); if (!s) continue;
    const v = makeVehicle(kind, s.x, s.y, s.a, { driver: 'ai', role: 'gangcar', color: def.shirt });
    cars.push(v);
  }
  if (!cars.length) return null;
  const seats = v => v.type === 'van' ? 6 : v.type === 'sedan' ? 4 : 2;
  const total = Math.min(12, cars.reduce((n, v) => n + seats(v), 0));
  const crew = spawnCrew(cars[0].x, cars[0].y, def, total);
  Object.assign(crew, { cap: p, capRide: true, moveT: 1e9, home: null, called: true, hate: 0 });
  const riders = crew.members.slice();
  cars.forEach((v, k) => {
    v.keep = true; v.tuned = true; v.backup = crew; v.capCar = true; v.riders = []; v.callT = 0;
    v.ai = { kind: 'goto', T: { x: p.x, y: p.y, near: 90 }, via: [], aggr: 0.85, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0, waitT: k * 1.4 };
    for (let q = 0; q < seats(v) && riders.length; q++) { const e = riders.shift(); e.inCar = v; e.x = v.x; e.y = v.y; v.riders.push(e); }
  });
  for (const e of riders) e.gone = true;
  const C = { def, p, crew, cars, t: 0, chkT: 0, lx: cars[0].x, ly: cars[0].y, stuck: 0, state: 'ride', fightT: 0 };
  CAP.convoys.push(C); p.atk = C; CAP.n++;
  const mine = capIsMine(p);
  if (mine) { p.siegeT = CAP_SIEGE; bigMsg('BĂNG ' + def.name.toUpperCase() + ' KÉO XE ĐI CHIẾM', p.name + ' của băng anh · tới giữ điểm trong ' + CAP_SIEGE + ' giây', 'bad', 3.6); }
  else toast('Băng ' + def.name + ' kéo ' + cars.length + ' xe đi chiếm ' + p.name, 3.2);
  return C;
}
// which gang goes next, and where: a gang picks a point it does not hold (the player's gang more
// often once it holds a few: the others gang up on it)
function capPick() {
  const def = pick(GANG_DEFS); if (!def) return null;
  const busy = new Set(CAP.convoys.map(C => C.p));
  const pts = CAP.pts.filter(p => p.own !== def.idx && !busy.has(p));
  if (!pts.length) return null;
  const mine = pts.filter(p => capIsMine(p));
  const p = mine.length >= 2 && Math.random() < 0.45 ? pick(mine) : pick(pts);
  return [def, p];
}

/* ---------- the point changes hands ---------- */
function capTake(p, def, byPlayer) {
  const was = capDef(p.own), mineBefore = capIsMine(p);
  p.own = def ? def.idx : -1; p.hold = 0; p.siegeT = 0; p.flash = 3; CAP.taken++;
  // the old guards leave; the winners stay on as the new guards
  if (p.guard && GANG.crews.includes(p.guard) && p.guard.def !== def) { p.guard.capGuard = null; for (const e of p.guard.members) if (e.state !== 'down') { e.state = 'hang'; } p.guard.moveT = 2; }
  p.guard = null; p.gT = 20;
  const near = dist(cam.x, cam.y, p.x, p.y) < 2200;
  if (byPlayer) {
    const prize = CAP_PRIZE; G.money += prize; sfxCash(); CAP.mine++;
    bigMsg('ĐÃ CHIẾM ' + p.name, '+' + fmtMoney(prize) + ' · điểm của băng ' + def.name + ' · mỗi ' + (CAP_DAY / 60) + ' phút có tiền', 'good', 3.6);
    repGain(12, true);
  } else if (mineBefore) { CAP.lost++; bigMsg('MẤT ' + p.name, 'Băng ' + (def ? def.name : '?') + ' đã chiếm điểm của băng anh', 'bad', 3.2); }
  else if (def && capMineIdx() === def.idx) toast('Đàn em băng anh đã chiếm ' + p.name, 3);
  else if (near || was) toast('Băng ' + (def ? def.name : '?') + ' đã chiếm ' + p.name + (was ? ' từ tay băng ' + was.name : ''), 3);
}

/* ---------- the guards on a held point (only near the camera) ---------- */
function capGuards(p, dt) {
  const def = capDef(p.own), d = dist(cam.x, cam.y, p.x, p.y);
  if (p.guard && !GANG.crews.includes(p.guard)) p.guard = null;
  if (p.guard && (d > 1800 || !def || p.guard.def !== def) && !p.atk) {
    if (!p.guard.members.some(e => inView(e.x, e.y, 30))) { for (const e of p.guard.members) e.gone = true; GANG.crews.splice(GANG.crews.indexOf(p.guard), 1); p.guard = null; }
    return;
  }
  if ((p.gT -= dt) > 0 || p.guard || !def || d > 1300 || d < 200) return;
  if (inView(p.x, p.y, 60) && d < 700) return;   // never pop up in front of the camera
  const crew = spawnCrew(p.x, p.y, def, CAP_GUARD_N);
  Object.assign(crew, { capGuard: p, moveT: 1e9, home: null });
  p.guard = crew; p.gT = 60;
}

/* ---------- each frame ---------- */
function capUpdate(dt) {
  capInit();
  if (!CAP.on || !CAP.pts.length) return;
  for (const p of CAP.pts) { if (p.flash > 0) p.flash -= dt; capGuards(p, dt); }
  // a new convoy now and then (not on zombie night, the big war or the horde)
  if ((CAP.t -= dt) <= 0) {
    CAP.t = rr(90, 150);
    if (!ZG.on && !BRAWL.on && !HORDE.on && CAP.convoys.length < 2) { const w = capPick(); if (w) capLaunch(w[0], w[1]); }
  }
  for (let i = CAP.convoys.length - 1; i >= 0; i--) if (capConvoy(CAP.convoys[i], dt)) { const C = CAP.convoys[i]; if (C.p.atk === C) C.p.atk = null; CAP.convoys.splice(i, 1); }
  capPlayer(dt);
  // money from the points the player's gang holds
  if ((CAP.payT -= dt) <= 0) {
    CAP.payT = CAP_DAY;
    const n = CAP.pts.filter(capIsMine).length;
    if (n && P.active && !G.over) { const m = n * CAP_PAY * rankZoneK(); G.money += m; sfxCash(); toast('Tiền từ ' + n + ' điểm cảnh đẹp của băng: +' + fmtMoney(m), 3); }
  }
}
// one convoy: riding, then fighting on the point. true: done
function capConvoy(C, dt) {
  const p = C.p, crew = C.crew;
  C.t += dt;
  if (!GANG.crews.includes(crew)) { capDropCars(C); return true; }
  const camD = dist(cam.x, cam.y, p.x, p.y);
  if (C.state === 'ride') {
    let riding = 0;
    for (const v of C.cars) {
      if (!v.riders.length) continue;
      if (vehicles.indexOf(v) < 0) { for (const e of v.riders) e.gone = true; v.riders.length = 0; continue; }
      if (v.dead) { for (const e of v.riders) { e.inCar = null; e.x = v.x + rr(-14, 14); e.y = v.y + rr(-14, 14); e.state = 'hang'; e.thinkT = 0; hurtAlly(e, e.max * 0.6, rr(-1, 1), rr(-1, 1)); } v.riders.length = 0; continue; }
      riding++;
      for (const e of v.riders) { e.x = v.x; e.y = v.y; }
      const dd = dist(v.x, v.y, p.x, p.y);
      // (stuck near the point for 12 s: they get out and walk the rest)
      v.capStill = Math.abs(v.vf) < 15 ? (v.capStill || 0) + dt : 0;
      if (dd < CAP_R + 60 && Math.abs(v.vf) < 45 || (v.ai && v.ai.arrived && dd < 400) || (v.capStill > 12 && dd < 1200)) capUnload(C, v);
    }
    // stuck (no headway in 10 s) and out of sight: a jump along the way, closer to the point
    if ((C.chkT += dt) > 10) {
      const v = C.cars.find(v => v.riders.length && vehicles.includes(v));
      if (v) {
        const moved = dist(v.x, v.y, C.lx, C.ly); C.lx = v.x; C.ly = v.y;
        if (moved < 60 && !inView(v.x, v.y, 60)) {
          const left = dist(v.x, v.y, p.x, p.y), s = capSpot(p.x, p.y, Math.max(200, left * 0.35), Math.max(500, left * 0.7), v.type);
          if (s) for (const w of C.cars) if (w.riders.length && !inView(w.x, w.y, 60)) { w.x = s.x + rr(-30, 30); w.y = s.y + rr(-30, 30); w.a = s.a; w.vx = w.vy = 0; if (w.ai) { w.ai.cpts = null; w.ai.pathT = 0; } }
        }
      }
      C.chkT = 0;
    }
    // far from the camera when they get there (or after 4 minutes): settled without a fight
    const there = C.cars.some(v => v.riders.length && dist(v.x, v.y, p.x, p.y) < 600);
    if ((there || C.t > 240) && camD > 2200 && !capIsMine(p)) { capResolve(C); return true; }
    if (!riding) { C.state = 'fight'; crew.capRide = false; crew.x = p.x; crew.y = p.y; }
  }
  if (C.state === 'fight') {
    C.fightT += dt;
    const att = capCount(p, crew.def), live = gangAlive(crew.members);
    if (!live.length) { capFail(C); return true; }
    // a held point: the guards fight back (and the player's gang: the attackers go for the player too)
    const G0 = p.guard && GANG.crews.includes(p.guard) ? p.guard : null;
    if (G0 && G0.def !== crew.def) { crew.war = G0; G0.war = crew; }
    if (capIsMine(p) && P.active && dist(P.x, P.y, p.x, p.y) < 700 && crew.hate <= 0) crew.hate = 60;
    const def0 = capDef(p.own), held = def0 && def0 !== crew.def ? capCount(p, def0) + (capIsMine(p) && capPlayerOn(p) ? 1 : 0) : 0;
    if (camD > 2400 && !capIsMine(p)) { capResolve(C); return true; }
    if (capIsMine(p) && camD > 1800) { /* the player's point far away: the siege clock below decides */ }
    else if (att > 0 && held === 0) { p.hold += dt; p.holdBy = crew.def; if (p.hold >= CAP_TAKE) { capTake(p, crew.def, false); capSettle(C); return true; } }
    else p.hold = Math.max(0, p.hold - dt * 0.5);
    if (C.fightT > 200) { capFail(C); return true; }
  }
  // the player's own point under siege far away: time runs out
  if (capIsMine(p) && p.siegeT > 0) {
    if (camD > 1800) { p.siegeT -= dt; if (p.siegeT <= 0) { capTake(p, crew.def, false); capSettle(C, true); return true; } }
  }
  return false;
}
function capUnload(C, v) {
  backupUnload(v);
  const p = C.p; v.capCar = false;
  C.crew.x = p.x; C.crew.y = p.y;
  for (const e of C.crew.members) e.a = Math.atan2(p.y - e.y, p.x - e.x);
}
// living members of a gang on the point
function capCount(p, def) {
  let n = 0;
  for (const e of gangers) if (!e.inCar && e.state !== 'down' && !e.gone && e.crew && e.crew.def === def && dist(e.x, e.y, p.x, p.y) < CAP_R + 40) n++;
  return n;
}
const capPlayerOn = p => P.active && !G.over && P.downT <= 0 && !P.car && dist(P.x, P.y, p.x, p.y) < CAP_R;
// out of sight: who wins is a throw of the dice
function capResolve(C) {
  const p = C.p, def = C.crew.def;
  if (p.own === -1 || Math.random() < 0.65) capTake(p, def, false);
  capSettle(C, true);
}
// the attack failed: whoever is left goes home
function capFail(C) {
  const p = C.p; p.hold = 0; p.siegeT = 0;
  if (capIsMine(p)) { bigMsg('GIỮ ĐƯỢC ' + p.name, 'Băng ' + C.def.name + ' phải rút', 'good', 3); repGain(8, true); }
  capSettle(C);
}
// the convoy is over: the winners guard the point; far away everyone and the cars go
function capSettle(C, quiet) {
  const p = C.p, crew = C.crew;
  if (crew.war) { if (crew.war.war === crew) crew.war.war = null; crew.war = null; }
  crew.capRide = false;
  if (!quiet && capDef(p.own) === crew.def && gangAlive(crew.members).length) {
    if (p.guard && p.guard !== crew && GANG.crews.includes(p.guard)) p.guard.capGuard = null;
    crew.cap = null; crew.capGuard = p; crew.hate = 0; p.guard = crew; p.gT = 60;
  } else { crew.cap = null; crew.moveT = 3; crew.hate = Math.min(crew.hate, 0); }
  if (quiet || dist(cam.x, cam.y, p.x, p.y) > 2200) { for (const e of crew.members) if (!inView(e.x, e.y, 30)) e.gone = true; }
  capDropCars(C);
}
function capDropCars(C) {
  for (const v of C.cars) {
    for (const e of v.riders || []) e.gone = true;
    if (v.riders) v.riders.length = 0;
    v.keep = false; v.capCar = false;
    const k = vehicles.indexOf(v);
    if (k >= 0 && v !== P.car && !inView(v.x, v.y, 60)) removeVehicle(k);
    else if (k >= 0 && v.driver === 'ai' && !v.riders.length) { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; }
  }
}

/* ---------- the player takes a point for their gang ---------- */
function capPlayer(dt) {
  CAP.here = null;
  const me = myGang(); if (!me) return;
  for (const p of CAP.pts) {
    if (!capPlayerOn(p)) continue;
    CAP.here = p;
    if (p.own === me.idx) { p.hold = 0; return; }
    // rivals on it: no taking yet, and the guards turn on the player
    let rivals = 0;
    for (const e of gangers) if (!e.inCar && e.state !== 'down' && !e.gone && e.crew && e.crew.def !== me && dist(e.x, e.y, p.x, p.y) < CAP_R + 60) { rivals++; if (e.crew.hate <= 0 && !friendlyCrew(e.crew)) gangProvoke(e.crew); }
    if (rivals) { p.hold = 0; p.holdBy = null; return; }
    p.hold += dt; p.holdBy = me;
    if (p.hold >= CAP_TAKE) capTake(p, me, true);
    return;
  }
}
function capObjective() {
  const me = myGang(), p = CAP.here;
  if (p && me && p.own !== me.idx) {
    const by = p.holdBy === me ? Math.min(CAP_TAKE, p.hold) : 0;
    return by > 0 ? ['Đang chiếm <b>' + p.name + '</b> cho băng ' + me.name, 'ĐỨNG TRONG VÒNG · ' + by.toFixed(1) + ' / ' + CAP_TAKE + ' GIÂY']
      : ['Hạ hết người băng khác ở <b>' + p.name + '</b>', 'RỒI ĐỨNG TRONG VÒNG ' + CAP_TAKE + ' GIÂY ĐỂ CHIẾM'];
  }
  const s = CAP.pts.find(p => capIsMine(p) && p.atk && p.siegeT > 0);
  if (s) { const t = Math.max(0, Math.ceil(s.siegeT)); return ['Băng <b>' + s.atk.def.name + '</b> đang đánh chiếm <b>' + s.name + '</b>', 'TỚI GIỮ ĐIỂM · CÒN ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + ' · ' + Math.round(dist(P.x, P.y, s.x, s.y) * 0.1) + ' M']; }
  return null;
}

/* ---------- drawing ---------- */
function drawCap3() {
  if (ZG.on) return;
  const t = G.t;
  for (const p of CAP.pts) {
    if (!inView(p.x, p.y, CAP_R + 40)) continue;
    const def = capDef(p.own), c = rgb01(def ? def.tag : '#d8d8d8'), hot = p.atk && p.atk.state === 'fight', k = (t * (hot ? 1.6 : 0.6)) % 1;
    qPush(QB.decA, p.x, 0.9, p.y, 0, CAP_R * 2, CAP_R * 2, ...atCell(AT.ring), c[0], c[1], c[2], 0.75);
    qPush(QB.decA, p.x, 0.95, p.y, 0, CAP_R * 2 * (1 - k * 0.3), CAP_R * 2 * (1 - k * 0.3), ...atCell(AT.thin), c[0], c[1], c[2], 0.5 * (1 - k));
    if (p.hold > 0 && p.holdBy) { const h = rgb01(p.holdBy.tag), f = Math.min(1, p.hold / CAP_TAKE); qPush(QB.decA, p.x, 1, p.y, 0, CAP_R * 2 * f, CAP_R * 2 * f, ...atCell(AT.ring), h[0], h[1], h[2], 0.9); }
    qPush(QB.billA, p.x, 40 + Math.sin(t * 2.2) * 1.5, p.y, 11, ...atCell(AT.star), t * 0.5, 1, c[0], c[1], c[2], 0.95);
  }
}
function drawCapTags(c) {
  if (ZG.on) return;
  for (const p of CAP.pts) {
    if (!inView(p.x, p.y, 40)) continue;
    const pr = project(p.x, 52, p.y, _pp); if (!pr || pr.w > 1600) continue;
    const def = capDef(p.own);
    tagPill(p.name + ' · ' + (def ? 'BĂNG ' + def.name.toUpperCase() : 'CHƯA AI GIỮ'), pr.x, pr.y, def ? def.tag : '#d8d8d8', false);
  }
}
function drawCapMini(blip) {
  if (ZG.on) return;
  for (const C of CAP.convoys) for (const v of C.cars) if (v.riders.length) blip(v.x, v.y, C.def.tag, 2.8, capIsMine(C.p));
  for (const p of CAP.pts) if (capIsMine(p) && p.atk) blip(p.x, p.y, '#ff3b52', 3.6, true);
}
function drawCapMap(c, X, Y, u, mapHit) {
  const ph = (G.t * 1.4) % 1;
  for (const p of CAP.pts) {
    const def = capDef(p.own), col = def ? def.tag : '#cfcfcf', x = X(p.x), y = Y(p.y), r = 7 * u;
    if (p.atk) { c.strokeStyle = p.atk.def.tag; c.globalAlpha = 1 - ph; c.lineWidth = 2.2 * u; c.beginPath(); c.arc(x, y, r + ph * 12 * u, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = 1.5 * u;
    c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); c.stroke();
    if (p.atk) {   // contested: the attacker's stripes over the owner's colour
      c.save(); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.clip();
      c.strokeStyle = p.atk.def.tag; c.lineWidth = 2 * u; for (let s = -2; s <= 2; s++) { c.beginPath(); c.moveTo(x - r + s * 5 * u, y + r); c.lineTo(x + r + s * 5 * u, y - r); c.stroke(); }
      c.restore();
    }
    mapHit(x, y, r * 1.5, 'ĐIỂM CHIẾM · ' + p.name + ' · ' + (def ? 'băng ' + def.name + ' giữ' : 'chưa ai giữ') + (p.atk ? ' · băng ' + p.atk.def.name + ' đang kéo tới' : '') + (capIsMine(p) ? ' (băng anh)' : ''));
  }
  // the convoys on the road: dots in the gang's colour, a dashed line to where they go
  for (const C of CAP.convoys) {
    const v = C.cars.find(v => v.riders.length); if (!v) continue;
    c.setLineDash([5 * u, 4 * u]); c.strokeStyle = C.def.tag; c.globalAlpha = 0.7; c.lineWidth = 1.6 * u;
    c.beginPath(); c.moveTo(X(v.x), Y(v.y)); c.lineTo(X(C.p.x), Y(C.p.y)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    for (const w of C.cars) if (w.riders.length) {
      c.fillStyle = C.def.tag; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = 1.3 * u; c.beginPath(); c.arc(X(w.x), Y(w.y), 4 * u, 0, TAU); c.fill(); c.stroke();
      mapHit(X(w.x), Y(w.y), 8 * u, 'ĐOÀN XE BĂNG ' + C.def.name.toUpperCase() + ' · đi chiếm ' + C.p.name + ' · ' + w.riders.length + ' người');
    }
  }
}
