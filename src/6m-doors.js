/* ---------- car doors: they open, people step in and out ----------
   v.dr = { o: openness 0..1, t: seconds each door stays open } for door 0 (left front, the driver's),
   1 (right front) and 2 (the van's sliding door on the right). carDoor opens one; doorsUpdate
   swings it and shuts it again (a slam when it closes near the camera), and closes every door once
   the car moves. The meshes are VM[...].doors in 3c-dyn.js.
   - The player: tryAction on an empty car → startBoard: walk to the door, it opens, step in
     (boardUpdate), then enterCar. exitCar (not forced, slow) → P.alight: the door opens and the
     player steps out from the seat (alightUpdate).
   - Gangs: carUnload queues the riders (v.unq); one steps out of a door every UNLOAD_GAP seconds
     (the van: driver out of the left door, everyone else out of the sliding door), the rest still
     sit inside (and show through the van's glass) until their turn. */
const DOOR_CARS = new Set();
const UNLOAD_GAP = 0.16;
const hasDoors = v => !!v && v.type !== 'moto' && v.type !== 'bus' && !v.wreck;
function carDoor(v, i, hold) {
  if (!hasDoors(v)) return;
  if (i === 2 && v.type !== 'van') i = 1;
  if (!v.dr) v.dr = { o: [0, 0, 0], t: [0, 0, 0] };
  v.dr.t[i] = Math.max(v.dr.t[i], hold);
  DOOR_CARS.add(v);
}
// a point beside door i, `out` beyond the side of the body (negative: inside, toward the seats)
function doorSpot(v, i, out) {
  const L = v.d.L, W = v.d.W, van = v.type === 'van';
  const lx = van ? (i === 2 ? 10.8 : L / 2 - 9.7) : L * 0.03, s = i === 0 ? -1 : 1, lz = s * (W / 2 + out);
  const ca = Math.cos(v.a), sa = Math.sin(v.a);
  return { x: v.x + ca * lx - sa * lz, y: v.y + sa * lx + ca * lz };
}
const doorNear = v => dist(v.x, v.y, cam.x, cam.y) < 260;
function doorsUpdate(dt) {
  for (const v of DOOR_CARS) {
    const gone = vehicles.indexOf(v) < 0;
    if (v.unq) unloadStep(v, dt, gone);
    if (gone || !v.dr) { DOOR_CARS.delete(v); continue; }
    const fast = v.speed > 45 || v.wreck || v.flip;
    let busy = !!v.unq;
    for (let i = 0; i < 3; i++) {
      v.dr.t[i] -= dt;
      const o0 = v.dr.o[i], want = v.dr.t[i] > 0 && !fast;
      v.dr.o[i] = want ? Math.min(1, o0 + dt * 3.4) : Math.max(0, o0 - dt * 3.8);
      if (o0 > 0.3 && v.dr.o[i] === 0 && doorNear(v)) sfxDoor();
      if (v.dr.o[i] > 0 || v.dr.t[i] > 0) busy = true;
    }
    if (!busy) DOOR_CARS.delete(v);
  }
}
/* ---------- riders getting out one by one ---------- */
// place(e, spot) puts one rider on the ground (clears e.inCar and sets what they do next)
function carUnload(v, list, place) {
  list = list.filter(e => e && !e.gone);
  if (!list.length) return;
  if (!hasDoors(v)) { for (const e of list) place(e, freeSpotNear(v.x, v.y, 12, 40, false) || { x: v.x, y: v.y }); return; }
  for (const e of list) e.inCar = v;
  const fresh = !v.unq;
  v.unq = (v.unq || []).concat(list.map(e => ({ e, place })));
  if (fresh) { v.unT = 0.28; v.unN = 0; }
  const t = 0.5 + v.unq.length * UNLOAD_GAP;
  if (v.type === 'van') { carDoor(v, 0, 0.9); carDoor(v, 2, t); } else { carDoor(v, 0, t); carDoor(v, 1, t); }
}
function unloadStep(v, dt, gone) {
  v.unT -= dt;
  while (v.unq && v.unq.length && (gone || v.unT <= 0)) {
    const it = v.unq.shift(), e = it.e; v.unT += UNLOAD_GAP;
    if (e.gone || e.inCar !== v) continue;
    // the van: the driver through the left front door, the rest through the slider; a car: both sides
    let i = v.type === 'van' ? (v.unN === 0 ? 0 : 2) : v.unN % 2;
    v.unN++;
    let p = doorSpot(v, i, rr(5, 9));
    if (solidAt(p.x, p.y) || circAt(p.x, p.y, 5)) { i = i === 0 ? (v.type === 'van' ? 2 : 1) : 0; p = doorSpot(v, i, rr(5, 9)); }
    if (solidAt(p.x, p.y) || gone) p = freeSpotNear(v.x, v.y, 12, 40, false) || { x: v.x, y: v.y };
    // spread along the doorway a little so they do not stand on each other
    const ca = Math.cos(v.a), sa = Math.sin(v.a), k = rr(-3, 3);
    it.place(e, { x: p.x + ca * k, y: p.y + sa * k });
    if (v.dr && !gone) v.dr.t[i] = Math.max(v.dr.t[i], 0.5);
  }
  if (v.unq && !v.unq.length) { v.unq = null; v.unN = 0; }
}
// everyone still waiting in the queue gets out at once (the car is about to vanish)
function unloadFlush(v) { if (v.unq) unloadStep(v, 0, true); }
/* ---------- the player getting in and out ---------- */
function startBoard(v) {
  let i = 0; const L = doorSpot(v, 0, 7);
  if (solidAt(L.x, L.y) || circAt(L.x, L.y, 5)) i = 1;
  const door = doorSpot(v, i, 5);
  P.board = { v, t: 0, i, x0: P.x, y0: P.y, T0: clamp(dist(P.x, P.y, door.x, door.y) / 95, 0.18, 0.55) };
  P.vx = P.vy = 0; P.aiming = false; P.crouch = false;
  carDoor(v, i, P.board.T0 + 0.45);
}
function boardUpdate(dt) {
  const B = P.board, v = B.v;
  if (vehicles.indexOf(v) < 0 || v.dead || v.wreck || v.speed > 40 || v.driver || P.downT > 0 || G.over || !P.active) { P.board = null; return; }
  B.t += dt;
  const T0 = B.T0, T1 = T0 + 0.32, door = doorSpot(v, B.i, 5), seat = doorSpot(v, B.i, -v.d.W * 0.3);
  if (B.t < T0) {
    // walk up to the door while it swings open
    const k = B.t / T0; P.x = lerp(B.x0, door.x, k); P.y = lerp(B.y0, door.y, k); P.phase += dt * 12;
    P.a = Math.atan2(door.y - B.y0, door.x - B.x0);
  } else {
    // step in, sideways onto the seat
    const k = Math.min(1, (B.t - T0) / (T1 - T0)); P.x = lerp(door.x, seat.x, k); P.y = lerp(door.y, seat.y, k); P.phase += dt * 8;
    P.a = v.a;
  }
  P.vx = P.vy = 0;
  if (B.t >= T1) { P.board = null; enterCar(v); }
}
// called by exitCar: the door opens and the player climbs out from the seat to (x, y)
function startAlight(v, x, y) {
  const i = dist(x, y, doorSpot(v, 0, 10).x, doorSpot(v, 0, 10).y) < dist(x, y, doorSpot(v, 1, 10).x, doorSpot(v, 1, 10).y) ? 0 : 1;
  const seat = doorSpot(v, i, -v.d.W * 0.3), door = doorSpot(v, i, 5);
  if (dist(x, y, door.x, door.y) > 14) return;          // not out of a side door (out the back)
  P.alight = { v, t: 0, sx: seat.x, sy: seat.y, x, y };
  P.x = seat.x; P.y = seat.y; P.vx = P.vy = 0;
  carDoor(v, i, 0.5);
}
function alightUpdate(dt) {
  const A = P.alight; A.t += dt;
  const k = Math.min(1, A.t / 0.38);
  P.x = lerp(A.sx, A.x, k); P.y = lerp(A.sy, A.y, k); P.vx = P.vy = 0; P.phase += dt * 9;
  P.a = Math.atan2(A.y - A.sy, A.x - A.sx);
  if (k >= 1 || P.downT > 0 || !P.active) P.alight = null;
}
// troops sent by truck (gang war, zombie attack): they jump out of the doors in a fan beside it
function troopSpot(v, k) {
  if (k === 0) { if (v.type === 'van') { carDoor(v, 0, 1.2); carDoor(v, 2, 2.2); } else { carDoor(v, 0, 1.4); carDoor(v, 1, 1.4); } }
  const i = v.type === 'van' ? (k === 0 ? 0 : 2) : k % 2, ca = Math.cos(v.a), sa = Math.sin(v.a), along = (Math.floor(k / 3) % 4 - 1.5) * 6;
  let p = doorSpot(v, i, 6 + (k % 3) * 5); p = { x: p.x + ca * along, y: p.y + sa * along };
  if (solidAt(p.x, p.y) || circAt(p.x, p.y, 5)) p = freeSpotNear(v.x, v.y, 14, 50, false) || { x: v.x, y: v.y };
  return p;
}
