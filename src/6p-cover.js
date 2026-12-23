'use strict';
/* ---------- the player taking cover (the user asked: hide behind a wall or a car, lean out, shoot) ----------
   Ctrl (crouch) or NÚP next to a wall or a parked car: the player hugs it, crouched (P.cover: the face's
   outward normal nx/ny, whether it is tall, a car `v`). Hidden, most bullets from the far side miss
   (coverDamage in hurtPlayer). Aiming or shooting pops out (cv.pop): stand up over a low one (a car,
   sandbags), step past the end of a tall one to lean out of the corner (cv.edge, cv.es); let go and duck
   back. A/D (the stick) slide along it, never past its end; walking away, running, jumping or Ctrl again
   leave it. The player's own shots fly over the car they are behind (rayHit). */
const COVER_R = 20, COVER_HUG = 8.5;
function inVeh(v, x, y, m) {
  const dx = x - v.x, dy = y - v.y, ca = Math.cos(v.a), sa = Math.sin(v.a);
  return Math.abs(dx * ca + dy * sa) < v.d.L / 2 + (m || 0) && Math.abs(-dx * sa + dy * ca) < v.d.W / 2 + (m || 0);
}
function coverBlocked(cv, x, y) { return cv.v ? inVeh(cv.v, x, y, 1) : solidAt(x, y); }
// distance from (x, y) back along -n to the cover's face (or -1: nothing there)
function coverGap(cv, x, y) {
  for (let r = 0; r <= 26; r += 1.5) if (coverBlocked(cv, x - cv.nx * r, y - cv.ny * r)) return r;
  return -1;
}
function coverFind(x, y) {
  let best = null, bd = COVER_R;
  // a parked or stopped car (bikes are too small to hide behind)
  for (const v of vehicles) {
    if (v === P.car || v.ghost || v.speed > 25 || v.type === 'moto' || v.flip) continue;
    const dx = x - v.x, dy = y - v.y, R = v.d.L / 2 + COVER_R; if (dx * dx + dy * dy > R * R) continue;
    const ca = Math.cos(v.a), sa = Math.sin(v.a), lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
    const ox = Math.abs(lx) - v.d.L / 2, oy = Math.abs(ly) - v.d.W / 2, d = Math.max(ox, oy);
    if (d > bd || (ox > 2 && oy > 2)) continue;     // too far, or off a corner
    let nlx = 0, nly = 0; if (ox > oy) nlx = Math.sign(lx); else nly = Math.sign(ly);
    bd = d; best = { v, nx: nlx * ca - nly * sa, ny: nlx * sa + nly * ca, tall: v.type === 'bus' || v.type === 'van' };
  }
  // a wall: the nearest solid round the player, its face from two more probes either side
  let bw = 1e9, ba = 0;
  for (let k = 0; k < 16; k++) {
    const a = k * TAU / 16, c = Math.cos(a), s = Math.sin(a);
    for (let r = 3; r <= COVER_R; r += 1.5) if (solidAt(x + c * r, y + s * r)) { if (r < bw) { bw = r; ba = a; } break; }
  }
  if (bw < bd) {
    const hit = a => { const c = Math.cos(a), s = Math.sin(a); for (let r = 3; r <= COVER_R + 10; r += 1) if (solidAt(x + c * r, y + s * r)) return [x + c * r, y + s * r]; return null; };
    const p1 = hit(ba - 0.4), p2 = hit(ba + 0.4);
    let nx = -Math.cos(ba), ny = -Math.sin(ba);
    if (p1 && p2) { const tx = p2[0] - p1[0], ty = p2[1] - p1[1], l = Math.hypot(tx, ty); if (l > 1) { nx = -ty / l; ny = tx / l; if (nx * Math.cos(ba) + ny * Math.sin(ba) > 0) { nx = -nx; ny = -ny; } } }
    const hx = x + Math.cos(ba) * (bw + 2), hy = y + Math.sin(ba) * (bw + 2);
    best = { v: null, nx, ny, tall: typeof heightAt !== 'function' || heightAt(hx, hy) > 14 };
  }
  return best;
}
function coverTry() {
  if (P.car || P.z > 0 || P.downT > 0 || P.jack || !P.active) return false;
  const cv = coverFind(P.x, P.y); if (!cv) return false;
  Object.assign(cv, { pop: false, popK: 0, edge: 0, es: 0, edgeT: 0, hx: P.x, hy: P.y });
  P.cover = cv; P.crouch = true; P.vx = P.vy = 0;
  G.covers = (G.covers || 0) + 1;
  return true;
}
function coverLeave() { if (!P.cover) return; P.cover = null; P.crouch = false; }
// where the cover ends along its face: the side and how far (a tall one is leaned out of there)
function coverEdge(cv) {
  const gap = Math.max(0, coverGap(cv, P.x, P.y)), tx = -cv.ny, ty = cv.nx;
  cv.edge = 0; cv.es = 99;
  for (const side of [-1, 1]) for (let s = 3; s <= 34; s += 3) {
    const qx = P.x - cv.nx * (gap + 3) + tx * side * s, qy = P.y - cv.ny * (gap + 3) + ty * side * s;
    if (!coverBlocked(cv, qx, qy)) { if (s < cv.es) { cv.es = s; cv.edge = side; } break; }
  }
  if (cv.es > 30) cv.edge = 0;
}
// on foot with P.cover: replaces the walking in playerFoot; false = the player left it
function coverMove(dt, mx, my, run, jump, fire) {
  const cv = P.cover;
  if (P.car || P.downT > 0 || P.z > 0 || jump || !P.active || G.over) { coverLeave(); return false; }
  if (cv.v && (vehicles.indexOf(cv.v) < 0 || cv.v.speed > 30 || cv.v === P.car)) { coverLeave(); return false; }
  const tx = -cv.ny, ty = cv.nx, along = mx * tx + my * ty, away = mx * cv.nx + my * cv.ny;
  if ((run && Math.hypot(mx, my) > 0.3) || away > 0.65) { coverLeave(); return false; }
  const w = WEAP[P.weapon], gun = w && !w.melee;
  const pop = gun && (P.aiming || fire || P.fireQ > 0);
  cv.edgeT -= dt; if (cv.edgeT <= 0 && !cv.pop) { cv.edgeT = 0.25; coverEdge(cv); }
  const lean = pop && cv.tall && cv.edge;
  if (pop && !cv.pop) { cv.hx = P.x; cv.hy = P.y; }
  cv.pop = pop; cv.popK = clamp(cv.popK + (pop ? dt / 0.15 : -dt / 0.2), 0, 1);
  P.crouch = !(pop && !cv.tall) && !lean;
  let vx = 0, vy = 0;
  if (lean) {
    // step out past the end of the wall
    const px = cv.hx + tx * cv.edge * (cv.es + 9), py = cv.hy + ty * cv.edge * (cv.es + 9);
    vx = (px - P.x) * 9; vy = (py - P.y) * 9;
  } else if (cv.tall && cv.edge && dist(P.x, P.y, cv.hx, cv.hy) > 2 && !pop && cv.popK > 0) {
    vx = (cv.hx - P.x) * 9; vy = (cv.hy - P.y) * 9;     // duck back behind it
  } else {
    // slide along the face, held at hugging distance
    vx = tx * along * MOVE.cover; vy = ty * along * MOVE.cover;
    const g = coverGap(cv, P.x, P.y);
    if (g >= 0) { vx -= cv.nx * (g - COVER_HUG) * 8; vy -= cv.ny * (g - COVER_HUG) * 8; }
    // never slide off its end
    if (along) { const nx = P.x + vx * dt, ny = P.y + vy * dt; if (coverGap(cv, nx, ny) < 0) { vx = vy = 0; } }
    if (!pop) { cv.hx = P.x; cv.hy = P.y; }
  }
  const sp = Math.hypot(vx, vy); if (sp > 120) { vx *= 120 / sp; vy *= 120 / sp; }
  P.vx = vx; P.vy = vy; P.x += vx * dt; P.y += vy * dt;
  if (!P.aiming && CAM.mode !== 3) P.a = Math.atan2(-cv.ny, -cv.nx);      // facing the cover (and whoever is beyond it)
  else if (CAM.mode === 3) P.a = CAM.yaw;
  P.phase += Math.abs(along) * MOVE.cover * dt * 0.17;
  footCollide();
  return true;
}
// bullets and blows from beyond the cover: mostly stopped while hidden, some while popped out
function coverDamage(d, from) {
  const cv = P.cover; if (!cv || from === undefined || from === null || MELEE_NOW) return d;
  const side = -(Math.cos(from) * cv.nx + Math.sin(from) * cv.ny);
  if (side < 0.25) return d;
  const k = cv.pop ? (cv.tall ? 0.45 : 0.6) : 0.15;
  G.coverSaved = (G.coverSaved || 0) + d * (1 - k);
  if (!cv.pop && Math.random() < 0.5) { sparks(P.x - cv.nx * 9, P.y - cv.ny * 9, 2); puff(P.x - cv.nx * 9, P.y - cv.ny * 9, '#b8a888'); }
  return d * k;
}
