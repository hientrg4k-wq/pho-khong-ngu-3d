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
const UNLOAD_GAP = 0.16, VAN_GAP = 0.085, VAN_FLOOR = 4.6;
// a gang member jumping out of the van's slider (e.hop, set by unloadStep): a quick step across the
// floor to the sill, then a hop down and a run out to their spot; allyStep waits until it is done
function hopStep(e, dt) {
  const H = e.hop; H.t += dt;
  const k = Math.min(1, H.t / H.T), k1 = 0.3;
  let x, y;
  if (k < k1) { const u = k / k1; x = lerp(H.x0, H.xs, u); y = lerp(H.y0, H.ys, u); e.hopY = VAN_FLOOR; }
  else { const u = (k - k1) / (1 - k1); x = lerp(H.xs, H.x1, u); y = lerp(H.ys, H.y1, u); e.hopY = Math.max(0, VAN_FLOOR * (1 - u) + 4 * u * (1 - u)); }
  e.vx = (x - e.x) / Math.max(dt, 1e-3); e.vy = (y - e.y) / Math.max(dt, 1e-3);
  e.x = x; e.y = y; e.phase = (e.phase || 0) + dt * 15;
  if (Math.hypot(H.x1 - H.xs, H.y1 - H.ys) > 1) e.a = Math.atan2(H.y1 - H.ys, H.x1 - H.xs);
  if (k >= 1) { e.hop = null; e.hopY = 0; e.vx *= 0.3; e.vy *= 0.3; if (doorNear(e)) sfxStep(e.x, e.y); }
}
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
  const lx = van ? (i === 2 ? 2 : L / 2 - 15.2) : L * 0.03, s = i === 0 ? -1 : 1, lz = s * (W / 2 + out);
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
  // the van waits for the slider to roll right back before the first one jumps out
  if (fresh) { v.unT = v.type === 'van' ? 0.45 : 0.28; v.unN = 0; }
  const t = 0.5 + v.unq.length * UNLOAD_GAP;
  if (v.type === 'van') { carDoor(v, 0, 0.9); carDoor(v, 2, t); } else { carDoor(v, 0, t); carDoor(v, 1, t); }
}
function unloadStep(v, dt, gone) {
  v.unT -= dt;
  while (v.unq && v.unq.length && (gone || v.unT <= 0)) {
    const it = v.unq.shift(), e = it.e; v.unT += v.type === 'van' && v.unN > 0 ? VAN_GAP : UNLOAD_GAP;
    if (e.gone || e.inCar !== v) continue;
    // the van: the driver through the left front door, the rest through the slider; a car: both sides
    let i = v.type === 'van' ? (v.unN === 0 ? 0 : 2) : v.unN % 2;
    v.unN++;
    let p = doorSpot(v, i, rr(5, 9));
    if (solidAt(p.x, p.y) || circAt(p.x, p.y, 5)) { i = i === 0 ? (v.type === 'van' ? 2 : 1) : 0; p = doorSpot(v, i, rr(5, 9)); }
    if (solidAt(p.x, p.y) || gone) p = freeSpotNear(v.x, v.y, 12, 40, false) || { x: v.x, y: v.y };
    // spread along the doorway a little so they do not stand on each other
    const ca = Math.cos(v.a), sa = Math.sin(v.a), k = rr(-3, 3);
    if (i === 2 && !gone) {
      // out of the slider: jump down from the floor and pour out in a fan beside the van
      const q = doorSpot(v, 2, rr(9, 24)), along = rr(-16, 13), T = { x: q.x + ca * along, y: q.y + sa * along };
      const to = solidAt(T.x, T.y) || circAt(T.x, T.y, 5) ? { x: p.x + ca * k, y: p.y + sa * k } : T;
      it.place(e, to);
      const a0 = doorSpot(v, 2, -4), a1 = doorSpot(v, 2, 0.5);
      e.hop = { x0: a0.x + ca * k * 0.6, y0: a0.y + sa * k * 0.6, xs: a1.x + ca * k * 0.6, ys: a1.y + sa * k * 0.6, x1: to.x, y1: to.y, t: 0, T: rr(0.4, 0.52) };
      e.x = e.hop.x0; e.y = e.hop.y0; e.hopY = VAN_FLOOR;
    } else it.place(e, { x: p.x + ca * k, y: p.y + sa * k });
    if (v.dr && !gone) v.dr.t[i] = Math.max(v.dr.t[i], 0.5);
  }
  if (v.unq && !v.unq.length) { v.unq = null; v.unN = 0; }
}
// everyone still waiting in the queue gets out at once (the car is about to vanish)
function unloadFlush(v) { if (v.unq) unloadStep(v, 0, true); }
/* ---------- the player getting in and out ---------- */
function startBoard(v, pass) {
  // the driver's door (left), or the front passenger door (right) when a teammate is to drive
  let i = pass ? 1 : 0; const L = doorSpot(v, i, 7);
  const post = circAt(L.x, L.y, 5);
  if (solidAt(L.x, L.y) || (post && !post.thin)) i = 1 - i;   // (a lamp post or power pole beside the car: squeeze past it)
  const door = doorSpot(v, i, 5);
  P.board = { v, t: 0, i, pass: !!pass, x0: P.x, y0: P.y, T0: clamp(dist(P.x, P.y, door.x, door.y) / 95, 0.18, 0.55) };
  P.vx = P.vy = 0; P.aiming = false; P.crouch = false; P.cover = null;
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
  if (B.t >= T1) { P.board = null; enterCar(v); if (B.pass) { const m = passMate(v); if (m) passStart(v, m); } }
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

/* ---------- riding as a passenger: a teammate drives (the user asked for it) ----------
   2 in a car, T anywhere (or the touch button GHẾ PHỤ / NHỜ LÁI / TỰ LÁI): on foot beside an empty
   car with doors, the player gets in by the front passenger door; already at the wheel, the player
   slides over (the user's flow: press 2, pick a point on the map, the teammate drives there). Either
   way one of the mates takes the wheel: P.pass, PASS.m is the driver, v.driver = 'mate' (so none of
   the player-driver rules, crimes or carjack code applies, and the car uses the AI physics).
   The driver goes to the map marker (G.waypoint) with the goto AI and parks there; with no marker
   they wait parked for one (wanted: they get away along the 'flee' route, through red lights).
   From the seat the player can still shoot (carCombat). F: the driver pulls up, then the player
   steps out (exitCar). T again: the driver pulls up and the player takes the wheel back. */
const PASS = { m: null, stop: '', key: '', arr: false, n: 0 };
// a motorbike too (the user asked for it): the teammate rides in front, the player on the back
const canPass = v => !!v && (hasDoors(v) || (v.type === 'moto' && !v.wreck)) && !v.dead && !v.upside && !v.flip;
const passBikeBusy = v => v.type === 'moto' && v.passenger && !v.passenger.mate && !v.passenger.me;   // a fare on the back
// the teammate who drives: one already in the car first, else the nearest one on foot close by
function passMate(v) {
  let best = null, bd = 420;
  for (const m of mates) {
    if (m.state === 'down' || (m.inCar && m.inCar !== v)) continue;
    const d = m.inCar === v ? 0 : dist(m.x, m.y, v.x, v.y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function passOk() {
  if (!P.active || G.over || P.downT > 0 || P.jack || P.board || P.alight) return false;
  if (P.pass) return true;
  if (P.car) return canPass(P.car) && !!passMate(P.car);
  const v = nearestEnterable();
  return !!v && !v.driver && canPass(v) && v.speed < 40 && !!passMate(v);
}
function passKey() {
  if (!P.active || G.over || G.state !== 'play' || P.downT > 0 || P.jack || P.board || P.alight) return;
  if (P.pass && P.car.taxi) { toast('Tài xế taxi không cho cầm lái đâu', 2); return; }
  if (P.pass) {
    // take the wheel back: the driver pulls up first
    if (P.car.speed < 25) passSwap(P.car); else { PASS.stop = 'swap'; toast('Bảo đàn em tấp vào để anh cầm lái', 2); }
    return;
  }
  if (P.car) {
    const v = P.car;
    if (!canPass(v)) { toast('Xe này không đổi chỗ được', 2); return; }
    if (passBikeBusy(v)) { toast('Yên sau đang có khách', 2); return; }
    const m = passMate(v);
    if (!m) { toast('Cần một đàn em đi cùng mới đổi ghế được (G rủ đồng đội)', 2.6); return; }
    if (v.speed > 40) { toast('Dừng xe lại rồi mới đổi chỗ được', 2); return; }
    passStart(v, m); return;
  }
  const v = nearestEnterable();
  if (!v) { toast('Lại gần một chiếc ô tô trống để ngồi ghế phụ', 2); return; }
  if (v.driver || !canPass(v)) { toast(v.driver ? 'Xe đang có người lái' : 'Xe này không có ghế phụ', 2); return; }
  if (!passMate(v)) { toast('Cần một đàn em đi cùng để lái xe (G rủ đồng đội)', 2.6); return; }
  if (v.speed >= 40) return;
  if (v.type === 'moto') { const m = passMate(v); enterCar(v); if (P.car === v) passStart(v, m); return; }   // a bike: hop on the back
  startBoard(v, true);
}
function passStart(v, m) {
  if (P.car !== v) return;
  P.pass = true; PASS.m = m; PASS.stop = ''; PASS.key = ''; PASS.arr = false; PASS.n++;
  if (m.inCar !== v) { m.inCar = v; m.hold = null; m.boardV = null; m.path = null; m.vx = m.vy = 0; if (v.type !== 'moto') carDoor(v, 0, 0.8); }
  if (v.type === 'moto') {   // the teammate in the saddle, the player on the back
    if (v.passenger && v.passenger.mate && v.passenger.mate !== m) v.passenger.mate.inCar = null;
    v.rider = { look: m.look, shirt: m.look.shirt, helmet: m.capCol || '#e8e4da' }; v.passenger = { me: true, helmet: '#1d1d1f' };
  }
  v.driver = 'mate'; v.role = 'chauffeur'; v.keep = true; v.hb = false; v.boost = false; v.hornOn = false; P.boostOn = false; v.sleep = false;
  passPlan(v, true);
  m.say = G.waypoint ? 'Ngồi yên, em chở đại ca tới!' : 'Đại ca muốn đi đâu? Chỉ trên bản đồ nhé'; m.sayT = 2.6; voxEnt(m, m.say, 'M');
  toast((G.waypoint ? m.name + ' cầm lái, chở anh tới điểm đánh dấu' : m.name + ' cầm lái · chọn điểm đến trên bản đồ (' + (IN.touch ? 'chạm bản đồ nhỏ' : 'M') + '), ' + m.name + ' sẽ lái tới') + (IN.touch ? ' · TỰ LÁI để cầm lái' : ' · 2 để tự lái'), 3.4);
  sfxDoor();
}
// where the driver goes: the marker, else cruising (fast and through red lights while wanted)
function passPlan(v, force) {
  const W = G.waypoint, key = W ? 'w' + Math.round(W.x) + ',' + Math.round(W.y) : G.stars > 0 && !PASS.arr ? 'flee' : 'park';
  if (!force && key === PASS.key) return;
  // the marker is gone (reached, or wiped from the map): pull up and wait
  if (!W && PASS.key[0] === 'w') {
    const [tx, ty] = PASS.key.slice(1).split(',').map(Number), near = dist(v.x, v.y, tx, ty) < 160;
    PASS.arr = true; PASS.key = 'park';
    v.ai = { kind: 'goto', T: { x: v.x, y: v.y, near: 1e9 }, via: [], aggr: 0.6, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, revDir: 1, stuckT: 0 };
    const m = PASS.m; if (m) { m.say = near ? 'Tới nơi rồi đại ca!' : 'Em đỗ đây chờ đại ca nhé'; m.sayT = 2.6; voxEnt(m, m.say, 'M'); }
    toast(near ? (IN.touch ? 'Tới nơi! XE để xuống · TỰ LÁI để cầm lái · chọn điểm mới để đi tiếp' : 'Tới nơi! F xuống xe · 2 tự lái · chọn điểm mới trên bản đồ để đi tiếp') : 'Đàn em đỗ xe chờ · đặt điểm đến trên bản đồ để đi tiếp', 3);
    return;
  }
  PASS.key = key;
  if (W) { PASS.arr = false; v.ai = { kind: 'goto', T: { x: W.x, y: W.y, near: 60 }, via: [], aggr: G.stars > 0 ? 0.88 : 0.62, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, revDir: 1, stuckT: 0 }; }
  else if (key === 'park') v.ai = { kind: 'goto', T: { x: v.x, y: v.y, near: 1e9 }, via: [], aggr: 0.6, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, revDir: 1, stuckT: 0 };
  else { aiInitRoute(v, null, null, 'flee'); v.ai.cruise = v.d.max * 0.8; }
}
// called for every car with driver 'mate' (the vehicles loop in update)
function passDrive(v, dt) {
  if (v.taxi) { taxiDrive(v, dt); return; }   // 6zz2-dienthoai.js
  if (v !== P.car || !P.pass) { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.keep = false; v.role = 'loose'; return; }
  const m = PASS.m;
  if (v.upside || v.dead) { exitCar(true); toast(v.dead ? 'Xe hỏng! Nhảy ra ngoài' : 'Xe lật! Chui ra ngoài', 2); return; }
  if (!m || mates.indexOf(m) < 0 || m.inCar !== v || m.state === 'down') {
    // the driver is gone: the player slides over to the wheel
    passSwap(v); toast('Không còn ai lái · anh tự cầm lái', 2.4); return;
  }
  if (PASS.stop) {
    v.throttle = v.vf > 5 ? -1 : v.vf < -5 ? 0.6 : 0; v.hb = v.speed < 60; v.steer = 0;
    if (v.speed < 25) { const s = PASS.stop; PASS.stop = ''; if (s === 'out') exitCar(false); else passSwap(v); }
    return;
  }
  passPlan(v, false);
  // the team still getting into their cars: wait for them (not while wanted); then in the tracks of the
  // team's car leading the way (6k-ride.js)
  if (rideChauffeur(v, dt)) { v.throttle = v.vf > 5 ? -1 : v.vf < -5 ? 0.6 : 0; v.hb = true; v.steer = 0; return; }
  aiUpdate(v, dt);
}
function passSwap(v) {
  P.pass = false; PASS.stop = ''; PASS.m = null;
  if (P.car !== v) return;
  v.driver = 'player'; v.ai = null; v.role = 'player'; v.keep = false; v.throttle = 0;
  // a bike: the teammate who drove moves to the back
  if (v.type === 'moto' && v.passenger && v.passenger.me) { const m = mates.find(e => e.inCar === v && e.state !== 'down'); v.passenger = m ? { shirt: m.look.shirt, helmet: m.capCol || '#e8e4da', mate: m } : null; }
  toast('Anh cầm lái', 1.6);
}
// F while riding: out at once when slow, else the driver pulls up first
function passOut() {
  if (P.car.speed < 25 && !P.car.taxi) { exitCar(false); return; }
  PASS.stop = 'out'; toast(P.car.taxi ? 'Bác tài, cho xuống đây!' : 'Bảo đàn em dừng xe cho anh xuống', 2);
}
