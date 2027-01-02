/* =========================================================
   AI drivers, player, police, missions, spawning
   ========================================================= */
// which in-game day the wall clock is in (all online players share it, so they share the weather too)
function dayFromWall(ms) {
  const segs = [[540, 2.4], [120, 2.4], [600, 7], [180, 2.4]];
  let T = 0; for (const s of segs) T += s[0] / s[1];
  return Math.floor(ms / 1000 / T);
}
function clockFromWall(ms) {
  // one in-game day = ~7 real minutes; nights run slower than days
  const segs = [[20 * 60, 540, 2.4], [5 * 60, 120, 2.4], [7 * 60, 600, 7], [17 * 60, 180, 2.4]];
  let T = 0; for (const s of segs) T += s[1] / s[2];
  let t = ((ms / 1000) % T + T) % T;
  for (const [start, len, sp] of segs) { const d = len / sp; if (t < d) return (start + t * sp) % 1440; t -= d; }
  return 20 * 60;
}
const G = { state: 'title', mode: null, garage: [], gang: -1, ownLook: null, t: 0, clock: 21 * 60, clockLock: null, rain: 0, wet: 0, cloud: 0, fog: 0, wind: 0, gust: 0, rainLock: null, flash: 0, boltT: 10, thunderT: 0, money: 200000, dispMoney: 200000, stars: 0, seenT: 0, crimeCD: 0, bustT: 0, mission: null, lixi: new Set(), done: 0, waypoint: null, gps: null, gpsT: 0, gpsTarget: null, over: null, overT: 0, spawnT: 0, attract: null, attractT: 0, tut: 0, tutT: 0, heli: null, saveT: 0 };
const P = { x: 0, y: 0, a: 0, vx: 0, vy: 0, hp: 100, nitro: 1, boostOn: false, car: null, downT: 0, phase: 0, active: false, lastCar: null, hurtT: 0, look: { shirt: '#d7263d', pants: '#1d2533', skin: '#e2b48c', hair: '#141110', hat: false } };
const LOWEND = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || false;
// graphics level: picked automatically from the GPU (3a-gl.js), or by the player in the pause menu.
// It also sets how busy the streets are: a strong machine gets denser traffic and more people.
// strong phones (big iPhone Pro Max class: 3x screen, 430+ px wide; or 8+ cores with 8+ GB) start at VỪA
const PHONE_HI = LOWEND && (((window.devicePixelRatio || 1) >= 3 && /iPhone|iPad|Mac/.test(navigator.userAgent) && Math.min(screen.width, screen.height) >= 428) || ((navigator.hardwareConcurrency || 0) >= 8 && (navigator.deviceMemory || 0) >= 8));
const GFX = { pick: 'auto', auto: LOWEND && !PHONE_HI ? 'low' : 'mid', level: 'mid', gpu: '', trim: 0 };
const GFX_LV = {
  // shadow: shadow-map size (0 = off), shadowR: half width of the shadowed area; rain: drops drawn
  low: { name: 'THẤP', traffic: 24, peds: 30, view: 1, q0: 0.75, qmax: 1, shadow: 0, shadowR: 0, rain: 500, ripples: 0, wetRefl: 0, post: 0, msaa: 0, detail: 0, sharp: 0 },
  mid: { name: 'VỪA', traffic: 32, peds: 42, view: 1, q0: 1, qmax: 1, shadow: 1024, shadowR: 480, rain: 1100, ripples: 140, wetRefl: 1, post: 1, msaa: 4, detail: 1, sharp: 0.45, fx: 1 },
  high: { name: 'CAO', traffic: 54, peds: 66, view: 1.3, q0: 1, qmax: 1.25, shadow: 2048, shadowR: 720, rain: 1800, ripples: 320, wetRefl: 1, post: 1, msaa: 4, detail: 1, sharp: 0.6, fx: 2, hd: 1 },
};
// Ultra shares high-detail models. The optional renderer works on local assets only.
// The touch budget is independent of the screen's hardware DPR (3 on Pro Max).
GFX_LV.ultra = { ...GFX_LV.high, name: 'ULTRA', view: 1.48, shadow: 3072, shadowR: 760, qmax: 1.35, sharp: 0.52, ripples: 420 };
GFX_LV.laptop = { ...GFX_LV.high, ...GAME_CONFIG.laptop, name:'LAPTOP FHD', laptop:true };
const MOBILE_GFX = {
  low: { ...GFX_LV.low, pixels: 650000, q0: 0.61, qmax: 0.64, view: 0.83 },
  mid: { ...GFX_LV.mid, ...GAME_CONFIG.phone.mid, pixels: 965000, q0: 0.72, qmax: 0.78, traffic: 30, peds: 36, rain: 780, view: 0.96, sharp: 0.54 },
  high: { ...GFX_LV.high, ...GAME_CONFIG.phone.high, pixels: 1180000, q0: 0.8, qmax: 0.86, traffic: 38, peds: 46, view: 1.08, shadow: 1536, shadowR: 520, hd: 0, rain: 1150, fx: 1 },
  ultra: { ...GFX_LV.ultra, ...GAME_CONFIG.phone.ultra, pixels: 1350000, q0: 0.88, qmax: 0.92, traffic: 42, peds: 52, view: 1.15, shadow: 2048, shadowR: 610, hd: 0, rain: 1350 }
};
try { const g = localStorage.getItem('pkn-gfx'); if (g === 'auto' || Object.hasOwn(LOWEND ? MOBILE_GFX : GFX_LV, g)) GFX.pick = g; } catch (e) { /* storage unavailable */ }
function gfx() { if (GFX.laptop) return GFX_LV.laptop; return (LOWEND ? MOBILE_GFX : GFX_LV)[GFX.ultra ? 'ultra' : GFX.level]; }
function gfxApply() {
  GFX.ultra = GFX.pick === 'ultra';
  // Keep high-detail meshes without changing the existing high and ultra profiles.
  const target = GFX.pick === 'auto' ? GFX.auto : GFX.pick;
  GFX.laptop = !LOWEND && target === 'laptop';
  GFX.level = GFX.ultra || GFX.laptop ? 'high' : target === 'laptop' ? 'mid' : target;
}
gfxApply();
// The small cuts in force now (adaptTrim in 4-ui.js): how much of a setting is kept, 1 = all of it.
const eased = key => GAME_CONFIG.ease[key][GFX.trim];

/* ---------------- route-following drivers ---------------- */
function signalState(n, axis) { const T = 11, t = (((G.t + n.off) % T) + T) % T; if (axis === 'h') return t < 4.5 ? 'g' : t < 5.5 ? 'y' : 'r'; return t < 5.5 ? 'r' : t < 10 ? 'g' : 'y'; }
function chooseNext(prev, cur, mode) {
  const nb = nodes[cur].nb; let opts = nb.filter(n => n !== prev && !nodes[n].noTraffic); if (!opts.length) opts = nb.filter(n => !nodes[n].noTraffic); if (!opts.length) opts = nb.slice();
  if (mode === 'flee') {
    const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y; let best = opts[0], bs = -1e9;
    for (const n of opts) { const s = dist(nodes[n].x, nodes[n].y, px, py) + Math.random() * 280; if (s > bs) { bs = s; best = n; } }
    return best;
  }
  const A = nodes[prev], B = nodes[cur]; unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y;
  const st = opts.find(n => { unitDir(B, nodes[n], _ud); return _ud.x * dx + _ud.y * dy > 0.9; });
  if (st !== undefined && Math.random() < 0.55) return st;
  return pick(opts);
}
// the direction from node A to node B as a unit vector (exactly the old sign() steps on the city grid;
// the streets of the towns run in any direction)
const _ud = { x: 0, y: 0 };
function unitDir(A, B, out) { const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1; out.x = dx / L; out.y = dy / L; return out; }
// how far short of node n a car stops (the size of the junction); 0 where a town street only bends
const nodeBox = n => n.box !== undefined ? n.box : RW + 6;
// narrow mainland roads (village roads): the lanes move in so cars and bikes keep off the bridge rails
const TOWN_CRUISE = 120;   // top speed of NPC cars in the towns
function landLaneMax(A, B) {
  if (A.town && B.town) return Math.min(A.tw || 24, B.tw || 24) - 12;   // town streets: by their width
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
  for (const r of LROADS) if (mx >= r.x0 - 2 && mx <= r.x1 + 2 && my >= r.y0 - 2 && my <= r.y1 + 2) return r.w - 14;
  return 99;
}
/* Four-lane roads (Gia Lâm): road4 gives the half width of the road between two joined nodes, 0 when it is not
   one. ai.off keeps its old meaning (LANE our side, -LANE passing, LANE + 12 pulled over); laneOff turns it into
   the real lane: ai.l4 1 = the inner lane, 0 = the outer one (motorbikes, buses); passing uses the other lane on
   our own side, not the oncoming one. */
const ROAD4 = new Map();
function road4(a, b) {
  const A = nodes[a], B = nodes[b]; if (!A.land || !B.land) return 0;
  const key = Math.min(a, b) * 65536 + Math.max(a, b); let w = TIEN.W.get(key) || ROAD4.get(key); if (w !== undefined) return w;
  w = 0;
  if (A.town && B.town) { const e = edges.find(q => (q.a === a && q.b === b) || (q.a === b && q.b === a)); if (e && e.w >= GT) w = e.w; }
  else { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, h = Math.abs(A.y - B.y) < 1; for (const r of LROADS) if (r.w >= GT && r.h === h && mx >= r.x0 - 2 && mx <= r.x1 + 2 && my >= r.y0 - 2 && my <= r.y1 + 2) w = r.w; }
  ROAD4.set(key, w); return w;
}
// a street of the city or the east side (CRW, 3v-streets.js): cars keep to the car lane, motorbikes to their own by the kerb
const CITY_CAR = 15, CITY_MOTO = 33;
const cityRoad = (a, b) => !nodes[a].land && !nodes[b].land;
function laneOff(a, b, off, l4) {
  const w = road4(a, b);
  if (!w) {
    if (!cityRoad(a, b)) return off;
    const m = Math.abs(off);
    return Math.sign(off) * (off === LANE + 12 ? 30 : m > 26 ? clamp(CITY_MOTO + (m - 32) * 0.5, 30, 35.5) : m > 20 ? CITY_CAR : m);
  }
  if (w === TIEN.hw) {   // five lanes a side: motorbikes outside, buses and slow cars next, the inner three by l4 (1, 1.1, 1.2); passing = the lane beside
    if (off === LANE + 12) return w - 9; const k = l4 ? Math.round((l4 - 1) * 10) : Math.abs(off) > 26 ? 4 : 3; return tienLane(off < 0 ? (k ? k - 1 : 1) : k);
  }
  if (off === LANE + 12) return w - 13;   // pulled over for a siren or a flash
  const inner = off < 0 ? !l4 : l4; return inner ? w * 0.25 : w * 0.72 + clamp(off > 26 ? (off - 32) * 0.8 : 0, -4, 4);
}
// the sideways step to the lane used for passing
function passStep(v) {
  const ai = v.ai, w = road4(ai.route[0], ai.route[1]); return w === TIEN.hw ? laneOff(ai.route[0], ai.route[1], -Math.abs(ai.off), ai.l4) - laneOff(ai.route[0], ai.route[1], Math.abs(ai.off), ai.l4) : w ? (ai.l4 ? 1 : -1) * w * 0.47 : cityRoad(ai.route[0], ai.route[1]) ? -laneOff(ai.route[0], ai.route[1], ai.off) - CITY_CAR : -2 * ai.off;
}
function edgeLane(a, b, off, out, l4) {
  off = laneOff(a, b, off, l4);
  const A = nodes[a], B = nodes[b]; unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y, rx = -dy, ry = dx;
  let mA = nodeBox(A), mB = nodeBox(B);
  if (A.town || B.town) { const L = dist(A.x, A.y, B.x, B.y), k = Math.min(1, L * 0.8 / (mA + mB || 1)); mA *= k; mB *= k; }
  if (A.land || B.land) { const mo = landLaneMax(A, B); if (Math.abs(off) > mo) off = Math.sign(off) * mo; }
  out.push(A.x + dx * mA + rx * off, A.y + dy * mA + ry * off, B.x - dx * mB + rx * off, B.y - dy * mB + ry * off);
}
function rebuildPts(v) {
  const ai = v.ai, r = ai.route, P = ai.pts; P.length = 0;
  for (let k = 0; k < r.length - 1; k++) edgeLane(r[k], r[k + 1], ai.off, P, ai.l4);
  // a town street bending (no junction box): the two lanes meet where their lines cross, so the car
  // is not sent back to the start of the next lane on the inside of a sharp bend
  for (let k = 1; k < r.length - 1; k++) {
    const n = nodes[r[k]]; if (!(n.town || n.lm) || nodeBox(n) > 0) continue;
    const i = 4 * (k - 1), ax = P[i], ay = P[i + 1], ux = P[i + 2] - ax, uy = P[i + 3] - ay, bx = P[i + 4], by = P[i + 5], wx = P[i + 6] - bx, wy = P[i + 7] - by;
    const den = ux * wy - uy * wx; if (Math.abs(den) < 1e-6) continue;
    const t = ((bx - ax) * wy - (by - ay) * wx) / den, s = ((bx - ax) * uy - (by - ay) * ux) / den;
    if (t < 0.15 || s > 0.85) continue;   // too sharp to meet on both lanes: keep the gap
    if ((t - 1) * Math.hypot(ux, uy) > 12 && road4(r[k - 1], r[k])) continue;   // the outside of a sharp bend: cut across the corner, the lines meet off the road
    const qx = ax + ux * t, qy = ay + uy * t; if (dist(qx, qy, n.x, n.y) > Math.max(Math.abs(ai.off), Math.abs(laneOff(r[k - 1], r[k], ai.off, ai.l4))) * 3 + 10) continue;
    P[i + 2] = qx; P[i + 3] = qy; P[i + 4] = qx; P[i + 5] = qy;
  }
}
function extendRoute(v) { const r = v.ai.route; while (r.length < 4) r.push(chooseNext(r[r.length - 2], r[r.length - 1], v.ai.mode)); }
function aiInitRoute(v, a, b, mode) {
  v.sleep = false; v.restT = 0;   // a car that stood parked is asleep and would never move off
  v.ai = { kind: 'route', mode: mode || 'traffic', route: null, pts: [], k: 0, off: v.type === 'moto' ? rr(27, 37) : LANE, l4: v.type === 'moto' || v.type === 'bus' ? 0 : v.id % 2 && 1 + (v.id >> 1) % 3 / 10, cruise: rr(v.d.cruise[0], v.d.cruise[1]), lights: mode !== 'flee', blockT: 0, revT: 0, revDir: 1, stuckT: 0, ignoreT: 0, annoyT: 0, redStop: false, queued: false };
  if (a === null || a === undefined) routeFromHere(v);
  else { v.ai.route = [a, b]; extendRoute(v); rebuildPts(v); }
}
function makePoliceAI(v, a, b, chase) {
  aiInitRoute(v, a, b, 'traffic');
  Object.assign(v.ai, { kind: 'police', chase: !!chase, los: false, losT: 0, pathT: 0, cpts: null, aggr: rr(0.88, 0.98), off: LANE, wasChasing: false });
  rebuildPts(v);
}
function routeFromHere(v) {
  const n0 = nearestNode(v.x, v.y, v.ez), ca = Math.cos(v.a), sa = Math.sin(v.a);
  let best = null, bs = -1e9;
  for (const nb of nodes[n0].nb) {
    for (const [p, q] of [[n0, nb], [nb, n0]]) {
      const P0 = nodes[p], P1 = nodes[q]; unitDir(P0, P1, _ud); const dx = _ud.x, dy = _ud.y;
      const s = (dx * ca + dy * sa) * 100 - distToSeg(v.x, v.y, P0.x, P0.y, P1.x, P1.y);
      if (s > bs) { bs = s; best = [p, q]; }
    }
  }
  v.ai.route = best || [n0, nodes[n0].nb[0]];
  v.ai.k = 0; if (!v.ai.pts) v.ai.pts = [];
  extendRoute(v); rebuildPts(v);
}
const _tg = { x: 0, y: 0 };
function pursue(v, pts, Ld) {
  const ai = v.ai, np = pts.length >> 1;
  if (np < 2) { _tg.x = v.x + Math.cos(v.a) * 50; _tg.y = v.y + Math.sin(v.a) * 50; return _tg; }
  let k = Math.min(ai.k, np - 2);
  while (k < np - 2) {
    const ax = pts[2 * k], ay = pts[2 * k + 1], sx = pts[2 * k + 2] - ax, sy = pts[2 * k + 3] - ay, l2 = sx * sx + sy * sy;
    if (l2 < 1 || ((v.x - ax) * sx + (v.y - ay) * sy) / l2 >= 1) k++; else break;
  }
  ai.k = k;
  let ax = pts[2 * k], ay = pts[2 * k + 1], sx = pts[2 * k + 2] - ax, sy = pts[2 * k + 3] - ay, L = Math.hypot(sx, sy) || 1;
  const t = clamp(((v.x - ax) * sx + (v.y - ay) * sy) / (L * L), 0, 1);
  let px = ax + sx * t, py = ay + sy * t, rem = Ld, seg = L * (1 - t);
  while (rem > seg && k < np - 2) { rem -= seg; k++; ax = pts[2 * k]; ay = pts[2 * k + 1]; sx = pts[2 * k + 2] - ax; sy = pts[2 * k + 3] - ay; L = Math.hypot(sx, sy) || 1; px = ax; py = ay; seg = L; }
  const adv = Math.min(rem, seg);
  _tg.x = px + sx / L * adv; _tg.y = py + sy / L * adv;
  return _tg;
}
const _ob = { gap: 1e9, who: null, v: null };
let walkerList = null;
// how fast someone on foot is going, from where they were a moment ago (works for every kind of walker)
function walkerVel(o) {
  if (o._wt === undefined || G.t - o._wt > 0.25 || G.t < o._wt) {
    if (o._wt !== undefined && G.t > o._wt && G.t - o._wt < 1) { const k = 1 / (G.t - o._wt); o._wvx = clamp((o.x - o._wx) * k, -160, 160); o._wvy = clamp((o.y - o._wy) * k, -160, 160); }
    else { o._wvx = 0; o._wvy = 0; }
    o._wx = o.x; o._wy = o.y; o._wt = G.t;
  }
}
// two bikes of one Trẻ Trâu pack riding side by side (staggered, not in each other's line) do not hold each other up
const packMate = (v, o) => !!v.biker && o.biker === v.biker && o.speed > 35 && Math.cos(o.a - v.a) > 0.6 && Math.abs(-(o.x - v.x) * Math.sin(v.a) + (o.y - v.y) * Math.cos(v.a)) > 10;
function obstacleAhead(v, range) {
  const ca = Math.cos(v.a), sa = Math.sin(v.a), hw = v.d.W / 2, hl = v.d.L / 2;
  const r4 = v.ai && v.ai.route && v.ai.route.length > 1 && road4(v.ai.route[0], v.ai.route[1]) > 0;   // four lanes: the car in the next lane does not hold us up
  let best = 1e9, who = null, ov = null;
  for (let k = 0; k < vehicles.length; k++) {
    const o = vehicles[k]; if (o === v) continue;
    const dx = o.x - v.x, dy = o.y - v.y, al = dx * ca + dy * sa;
    if (al <= 0 || al > range + 50) continue;
    // the other car's half width across our way (a car standing at an angle is wider)
    const ra = o.a - v.a, lat = -dx * sa + dy * ca, wl = hw + Math.abs(Math.sin(ra)) * o.d.L / 2 + Math.abs(Math.cos(ra)) * o.d.W / 2 + (r4 && Math.cos(ra) > 0.95 ? 1 : 4);
    // a car cutting across counts before it reaches the lane: where it will be in 0.9 s
    let g = 1e9;
    if (Math.abs(lat) <= wl) g = al - hl - o.d.L / 2;
    else if (!o.sleep && o.speed > 25) {
      const lat2 = lat + (-o.vx * sa + o.vy * ca) * 0.9, al2 = al + (o.vx * ca + o.vy * sa) * 0.9;
      if ((Math.abs(lat2) <= wl || Math.sign(lat2) !== Math.sign(lat)) && al2 > 0) g = Math.min(al, al2) - hl - o.d.L / 2;
    }
    if (g < best) { best = g; who = 'car'; ov = o; }
  }
  // people on foot: where they are now and where they will be in about a second (someone stepping
  // off the kerb to cross counts before reaching the lane); the corridor widens a little ahead
  if (!walkerList) walkerList = [peds, gangers, raiders, mates, soldiers, cops];
  for (const list of walkerList) for (let k = 0; k < list.length; k++) {
    const o = list[k];
    if (o.gone || o.inCar || o.dead || (list !== peds && (o.state === 'down' || o.state === 'dead')) || o.z > 2) continue;
    const dx = o.x - v.x, dy = o.y - v.y, al = dx * ca + dy * sa;
    if (al < -hl || al > range + 140) continue;
    walkerVel(o);
    // a good metre of room; people sitting or working at a stall on the pavement stay where they are, so less
    const lat = -dx * sa + dy * ca, wl = o.state === 'job' && Math.abs(o._wvx) + Math.abs(o._wvy) < 6 ? hw + 6 : hw + 11 + Math.max(0, al) * 0.03;
    const al2 = al + (o._wvx * ca + o._wvy * sa) * 1.1, lat2 = lat + (-o._wvx * sa + o._wvy * ca) * 1.1;
    const inNow = al > 0 && al <= range + 20 && Math.abs(lat) <= wl, inSoon = al2 > 0 && al2 <= range + 20 && Math.abs(lat2) <= wl;
    if (!inNow && !inSoon) continue;
    const g = Math.max(0, Math.min(inNow ? al : 1e9, inSoon ? al2 : 1e9)) - hl - 5; if (g < best) { best = g; who = 'ped'; ov = null; }
  }
  if (P.active && !P.car) {
    const dx = P.x - v.x, dy = P.y - v.y, al = dx * ca + dy * sa, lat = -dx * sa + dy * ca;
    if (al > 0 && al < range + 20 && Math.abs(lat) < hw + 8) { const g = al - hl - 6; if (g < best) { best = g; who = 'player'; ov = null; } }
  }
  _ob.gap = best; _ob.who = who; _ob.v = ov; return _ob;
}
/* ---------- smarter NPC drivers (the user asked for the cleverest drivers we can make) ----------
   followSpeed: brake in time to the speed of the car ahead, then keep a gap that grows with speed.
   pathAhead: cars on the road the route takes (round the corner, not only straight ahead).
   junctionWait: at a junction, wait for a car already in it, give way to the one that gets there
   first (to the one on the right when it is a tie), turning left gives way to oncoming traffic,
   and never drive into a junction when the road out of it is backed up. Waiting too long: go.
   sirenBehind: pull over to the kerb and slow down for a police car with its siren on.
   Overtaking: a stopped car that is not just queueing is passed in the other lane when that lane
   is clear. v.blink: the turn signal (-1 left, 1 right). */
function followSpeed(gap, vL) {
  vL = Math.max(0, vL || 0);
  const wB = Math.sqrt(vL * vL + 2 * 400 * Math.max(0, gap - 10));
  const wH = vL + (gap - (12 + vL * 0.45)) * 1.6;
  return Math.max(0, Math.min(wB, wH));
}
const _pa = { gap: 1e9, v: null };
function pathAhead(v, pts, k0, range) {
  _pa.gap = 1e9; _pa.v = null;
  const np = pts.length >> 1; if (np < 2) return _pa;
  const near = [];
  for (let q = 0; q < vehicles.length; q++) { const o = vehicles[q]; if (o !== v && !o.ghost && !packMate(v, o) && dist2(o.x, o.y, v.x, v.y) < (range + 60) * (range + 60)) near.push(o); }
  if (!near.length) return _pa;
  let k = Math.min(k0, np - 2), px = v.x, py = v.y, s = 0, guard = 0;
  // start from the point on the path level with the car
  { const ax = pts[2 * k], ay = pts[2 * k + 1], sx = pts[2 * k + 2] - ax, sy = pts[2 * k + 3] - ay, l2 = sx * sx + sy * sy || 1, t = clamp(((v.x - ax) * sx + (v.y - ay) * sy) / l2, 0, 1); px = ax + sx * t; py = ay + sy * t; }
  const hw = v.d.W / 2, hl = v.d.L / 2;
  while (s < range && k < np - 1 && guard++ < 60) {
    const bx = pts[2 * k + 2], by = pts[2 * k + 3], L = dist(px, py, bx, by);
    if (L < 1) { k++; continue; }
    const st = Math.min(14, L), ux = (bx - px) / L, uy = (by - py) / L;
    px += ux * st; py += uy * st; s += st;
    if (st >= L - 0.01) k++;
    if (s < hl) continue;
    for (const o of near) {
      const dx = o.x - px, dy = o.y - py, oc = Math.cos(o.a), os = Math.sin(o.a);
      // distance from the sample to the other car's box
      const ol = Math.abs(dx * oc + dy * os) - o.d.L / 2, ow = Math.abs(-dx * os + dy * oc) - o.d.W / 2;
      if (Math.max(ol, 0) ** 2 + Math.max(ow, 0) ** 2 < (hw + 2) * (hw + 2)) {
        const g = s - hl - 4; if (g < _pa.gap) { _pa.gap = g; _pa.v = o; }
      }
    }
    if (_pa.v) break;
  }
  return _pa;
}
// how long until o reaches node n (Infinity: not heading for it)
function etaTo(o, n) {
  const dx = n.x - o.x, dy = n.y - o.y, d = Math.hypot(dx, dy);
  if (d < 1) return 0;
  const sp = o.vx * dx / d + o.vy * dy / d; if (sp < 15) return Infinity;
  return Math.max(0, d - RW) / sp;
}
function junctionWait(v, ai, n0, n1, n2, ex, ey, bold) {
  unitDir(n1, n2, _ud);
  const box = nodeBox(n1), me = etaTo(v, n1), tx2 = _ud.x, ty2 = _ud.y, left = ex * ty2 - ey * tx2 < -0.3;
  let wait = false;
  for (let q = 0; q < vehicles.length && !wait; q++) {
    const o = vehicles[q]; if (o === v || o.ghost || o.dead || o.sleep) continue;
    const dx = o.x - n1.x, dy = o.y - n1.y; if (dx * dx + dy * dy > 700 * 700) continue;   // far enough to see a fast car coming
    const oc = Math.cos(o.a), os = Math.sin(o.a), same = oc * ex + os * ey > 0.7, opp = oc * ex + os * ey < -0.7;
    // already in the junction, crossing or coming the other way (the car in front is followed anyway)
    if (Math.abs(dx) < box && Math.abs(dy) < box) { if (!same && o.speed > 5) wait = true; continue; }
    if (same) continue;
    const t = etaTo(o, n1); if (t > 3.2) continue;
    if (opp) { if (left && t < 2.4) wait = true; continue; }
    if (bold) { if (t < 2.8) wait = true; continue; }   // going through on red: anything coming across waits us
    if (n1.lit) continue;   // lights decide for the crossing roads
    // crossing road: first come first served, a tie goes to the one on the right
    const side = ex * dy - ey * dx;   // > 0: o is on our right
    if (t < me - 0.25 || (Math.abs(t - me) <= 0.25 && side > 0)) wait = true;
  }
  if (!wait) {
    // the road out is backed up: stay out of the junction
    const ox = n1.x + tx2 * (box + 6), oy = n1.y + ty2 * (box + 6), rx = -ty2, ry = tx2, off = laneOff(ai.route[1], ai.route[2], ai.offKeep !== undefined && ai.passT > 0 ? ai.offKeep : ai.off, ai.l4);
    for (let q = 0; q < vehicles.length; q++) {
      const o = vehicles[q]; if (o === v || o.ghost) continue;
      const dx = o.x - ox, dy = o.y - oy, al = dx * tx2 + dy * ty2, lat = dx * rx + dy * ry - off;
      if (al > -6 && al < v.d.L + 8 && Math.abs(lat) < 16 && o.speed < 30) { wait = true; break; }
    }
  }
  return wait;
}
function sirenBehind(v) {
  const ca = Math.cos(v.a), sa = Math.sin(v.a);
  for (const o of vehicles) {
    // (the player's column too: the team's cars and the player's car with a teammate at the wheel, 6k-ride.js)
    if (!(o.siren || (o.mateCar && o.cvRole) || o.driver === 'mate') || o === v || o.dead) continue;
    const dx = o.x - v.x, dy = o.y - v.y, al = dx * ca + dy * sa, lat = -dx * sa + dy * ca;
    if (al < -10 && al > -320 && Math.abs(lat) < 70 && Math.cos(o.a - v.a) > 0.5 && o.speed > 40) return o;
  }
  return null;
}
// nobody in the other lane from a bit behind to range ahead (for overtaking)
function laneFree(v, latOff, range) {
  const ca = Math.cos(v.a), sa = Math.sin(v.a);
  for (const o of vehicles) {
    if (o === v || o.ghost) continue;
    const dx = o.x - v.x, dy = o.y - v.y, al = dx * ca + dy * sa, lat = -dx * sa + dy * ca;
    if (al > -40 && al < range && Math.abs(lat - latOff) < 26) return false;
  }
  if (P.active && !P.car) { const dx = P.x - v.x, dy = P.y - v.y, al = dx * ca + dy * sa, lat = -dx * sa + dy * ca; if (al > -10 && al < range && Math.abs(lat - latOff) < 22) return false; }
  return true;
}
// backing up: stop when something is close behind, and never fast
function reverseSafe(v) {
  if (v.vf < -50) return false;
  const ca = Math.cos(v.a), sa = Math.sin(v.a), hw = v.d.W / 2, hl = v.d.L / 2;
  for (const o of vehicles) {
    if (o === v || o.ghost) continue;
    const dx = o.x - v.x, dy = o.y - v.y, al = dx * ca + dy * sa; if (al > 0 || al < -(hl + o.d.L / 2 + 26)) continue;
    if (Math.abs(-dx * sa + dy * ca) < hw + o.d.W / 2 + 4) return false;
  }
  if (P.active && !P.car) { const dx = P.x - v.x, dy = P.y - v.y, al = dx * ca + dy * sa; if (al < 0 && al > -(hl + 24) && Math.abs(-dx * sa + dy * ca) < hw + 8) return false; }
  if (solidAt(v.x - ca * (hl + 8), v.y - sa * (hl + 8))) return false;
  return true;
}
function honk(v) { if (v.honkT > 0) return; if ((v.id + Math.floor(G.t)) % 2) lampBlink(v, 2); v.honkT = rr(1.6, 3.2); if (dist(v.x, v.y, cam.x, cam.y) < 650) sfxHonk(v); }
function aiRoute(v, dt) {
  const ai = v.ai, vf = v.vf;
  if (!ai.route || ai.route.length < 2) routeFromHere(v);
  const tg = pursue(v, ai.pts, 26 + Math.abs(vf) * 0.2), tx = tg.x, ty = tg.y;
  if (ai.k >= 2) { ai.route.shift(); extendRoute(v); rebuildPts(v); ai.k -= 2; }
  if (ai.annoyT > 0) ai.annoyT -= dt;
  if (ai.revT > 0) { ai.revT -= dt; v.throttle = reverseSafe(v) ? -0.7 : v.vf < -5 ? 0.6 : 0; v.steer = -ai.revDir; v.hb = false; v.blink = 0; return; }
  // going round someone who stays in the lane (or a stopped car): over in the other lane for a few seconds
  if (ai.passT > 0) {
    ai.passT -= dt;
    // back into our own lane as soon as the car being passed is well behind
    const pv = ai.passV; if (pv && ((pv.x - v.x) * Math.cos(v.a) + (pv.y - v.y) * Math.sin(v.a)) < -(v.d.L + pv.d.L) * 0.5 - 14) ai.passT = 0;
    if (ai.passT <= 0) { ai.passT = 0; ai.off = ai.offKeep; ai.offKeep = undefined; ai.passV = null; rebuildPts(v); }
  }
  const diff = wrapAng(Math.atan2(ty - v.y, tx - v.x) - v.a), ca = Math.cos(v.a), sa = Math.sin(v.a);
  if (v.throttle > 0.3 && Math.abs(vf) < 12) ai.stuckT += dt; else ai.stuckT = Math.max(0, ai.stuckT - dt);
  if ((Math.abs(diff) > 1.75 && Math.abs(vf) < 45) || ai.stuckT > 1.3) { ai.revT = 0.9; ai.revDir = Math.sign(diff) || 1; ai.stuckT = 0; return; }
  const bold = v.gangPatrol !== undefined && ai.mode !== 'flee';   // gang patrol: fast, passes, runs red lights when clear
  let want = ai.passT > 0 ? (bold || road4(ai.route[0], ai.route[1]) ? ai.cruise : Math.min(ai.cruise, 80)) : ai.cruise;
  const n0 = nodes[ai.route[0]], n1 = nodes[ai.route[1]], n2 = nodes[ai.route[2]];
  unitDir(n0, n1, _ud); const ex = _ud.x, ey = _ud.y;
  const along = (n1.x - v.x) * ex + (n1.y - v.y) * ey;
  unitDir(n1, n2, _ud); const tx2 = _ud.x, ty2 = _ud.y, cosT = ex * tx2 + ey * ty2, turning = cosT < 0.97;
  // a junction (or a town street bending): slower the sharper the turn
  const junc = !n1.town || n1.nb.length > 2;
  if (turning && ai.k <= 1 && along < 190) {
    const base = ai.mode === 'flee' || bold ? 200 : v.type === 'moto' ? 150 : 125, th = Math.acos(clamp(cosT, -1, 1));
    want = Math.min(want, base + Math.max(0, ai.cruise - base) * clamp((1.25 - th) / 1.0, 0, 1));
  }
  // town streets: narrow and winding, so slower, and braking early for each bend of the next few edges
  if ((n0.town || n1.town) && ai.mode !== 'flee') {
    want = Math.min(want, TOWN_CRUISE);
    if (Math.abs(diff) > 0.35 && road4(ai.route[0], ai.route[1])) want = Math.min(want, Math.max(34, 130 - Math.abs(diff) * 85));   // still coming round the bend: no speeding up yet
    let d = along;
    for (let i = 1; i + 1 < ai.route.length && d < 280; i++) {
      const A = nodes[ai.route[i - 1]], B = nodes[ai.route[i]], C = nodes[ai.route[i + 1]];
      if (i > 1) d += dist(A.x, A.y, B.x, B.y);
      unitDir(A, B, _ud); const ax = _ud.x, ay = _ud.y; unitDir(B, C, _ud);
      const th = Math.acos(clamp(ax * _ud.x + ay * _ud.y, -1, 1));
      if (th > 0.15) want = Math.min(want, Math.sqrt(Math.max(28, 125 - th * 70) ** 2 + 2 * 260 * Math.max(0, d - 14)));
    }
  }
  // turn signal a few seconds before the corner, and while changing lanes
  v.blink = turning && junc && cosT < 0.8 && ai.k <= 1 && along < 240 && along > -RW ? (ex * ty2 - ey * tx2 > 0 ? 1 : -1) : ai.passT > 3 ? -1 : ai.passT > 0 && ai.passT < 0.8 ? 1 : 0;
  const toStop = along - v.d.L / 2 - nodeBox(n1) + 2;
  ai.redStop = false;
  if (ai.lights && n1.lit && ai.k === 0 && !bold) {
    const st = signalState(n1, ey === 0 ? 'h' : 'v'), toLine = along - v.d.L / 2 - (n0.land || n1.land ? 70 : 68);
    if (st !== 'g' && toLine > (st === 'r' ? -9 : -4) && !(st === 'y' && toLine < 26 && vf > 110)) { const w2 = Math.sqrt(Math.max(0, toLine - 8) * 2 * 240); if (w2 < want) { want = w2; if (want < 20) ai.redStop = true; } }
  }
  { const w2 = trCap(v); if (w2 < want) { want = w2; if (want < 20) ai.redStop = true; } }   // a level crossing with its barriers down (6zzj-tauhoa.js)
  // junction manners (not when fleeing): checked a few times a second
  if (ai.mode !== 'flee' && junc && ai.k === 0 && toStop > -3 && toStop < (bold ? 230 : 150) && !ai.redStop) {
    ai.jT = (ai.jT || 0) - dt;
    if (ai.jT <= 0) { ai.jT = 0.12; ai.jWait = (ai.goT || 0) > 0 ? false : junctionWait(v, ai, n0, n1, n2, ex, ey, bold && n1.lit && signalState(n1, ey === 0 ? 'h' : 'v') !== 'g'); }
    if (ai.jWait) {
      const w2 = Math.sqrt(Math.max(0, toStop - 2) * 2 * 420); if (w2 < want) want = w2;
      if (Math.abs(vf) < 20) { ai.yT = (ai.yT || 0) + dt; if (ai.yT > 3.5 + (v.id % 7) * 0.25) { ai.goT = 1.6; ai.yT = 0; ai.jWait = false; } }
    } else ai.yT = 0;
  } else { ai.jWait = false; ai.yT = 0; }
  if (ai.goT > 0) ai.goT -= dt;
  // a police car with its siren on coming up behind: over to the kerb and slow down
  if (ai.mode !== 'flee') {
    ai.sT = (ai.sT || 0) - dt;
    if (ai.sT <= 0) { ai.sT = 0.3; const fl = flashSeen(v), sv = sirenBehind(v) || fl; if (fl && !(ai.pullT > 0)) { LAMPK.yields++; ai.flashY = true; } else if (!fl && sv) ai.flashY = false; if (sv && !(ai.passT > 0)) { if (!(ai.pullT > 0)) { ai.offPull = ai.off; ai.off = LANE + 12; rebuildPts(v); } ai.pullT = 1.8; } }
    if (ai.pullT > 0) { ai.pullT -= dt; want = Math.min(want, ai.flashY ? 80 : 55); v.blink = 1; if (ai.pullT <= 0) { ai.off = ai.offPull; rebuildPts(v); } }
  }
  ai.queued = false;
  // nudging on after a long hold-up: only at a crawl, so nobody gets rammed
  if (ai.ignoreT > 0) { ai.ignoreT -= dt; want = Math.min(want, 38); }
  else {
    const range = Math.max(150, Math.abs(vf) * 0.75 + 60);
    let ob = obstacleAhead(v, range);
    // overtaking: the car being passed no longer counts (the road ahead in the other lane does)
    if (ai.passT > 0 && ai.passV && ob.v === ai.passV) { ob.gap = 1e9; ob.who = null; ob.v = null; }
    // cars on the road ahead round a corner (the straight look only sees along the bonnet)
    ai.pT = (ai.pT || 0) - dt;
    if (ai.pT <= 0) { ai.pT = 0.1; const pa = pathAhead(v, ai.pts, ai.k, range); ai.pGap = pa.gap; ai.pV = pa.v; }
    else if (ai.pV) ai.pGap -= (vf - Math.max(0, ai.pV.vx * ca + ai.pV.vy * sa)) * dt;
    if (ai.mode === 'flee') { if (ob.gap < 34) want = Math.min(want, 150); }
    else if (ob.who === 'ped' || (ob.who === 'player' && !ob.v)) {
      // someone on foot in the road (or about to step into it): brake smoothly and stop short of them
      want = Math.min(want, Math.sqrt(2 * 420 * Math.max(0, ob.gap - 14)));
      if (ob.gap < 70 && Math.abs(vf) > 60 && v.honkT <= 0 && Math.random() < 0.02) honk(v);
    }
    else if (ob.v) {
      const vL = ob.v.vx * ca + ob.v.vy * sa;
      want = Math.min(want, followSpeed(ob.gap, vL));
      // a gang patrol stuck behind a slower car: out into the other lane and past it, when that lane is clear
      if ((bold || road4(ai.route[0], ai.route[1])) && ob.who === 'car' && vL > -20 && vL < ai.cruise - 50 && ob.gap < 150 && !(ai.passT > 0) && !(ai.pullT > 0) && along - v.d.L > 170 && laneFree(v, passStep(v), 420 + Math.abs(vf) * 0.4)) {
        ai.offKeep = ai.off; ai.off = -LANE; ai.passT = 3.6; ai.passV = ob.v; rebuildPts(v); if (Math.random() < 0.3) honk(v);
      }
    }
    if (ai.mode !== 'flee' && ai.pV && ai.pV !== ob.v && ai.pGap < range) { const o = ai.pV, oc = Math.cos(o.a - v.a); want = Math.min(want, followSpeed(ai.pGap, oc > 0.5 ? o.speed * oc : 0)); }
    // what holds us up: the car straight ahead or the one on the road round the corner
    const pG = ai.pV && ai.mode !== 'flee' ? ai.pGap : 1e9, bGap = Math.min(ob.gap, pG), bV = ob.gap <= pG ? ob.v : ai.pV;
    if (want < 8 && bGap < 40) {
      const ov = bV; ai.blkV = ov;
      if (ov && ov.ai && (ov.ai.redStop || ov.ai.queued || ov.ai.jWait) && ov.ai.blkV !== v) ai.queued = true;
      else {
        ai.blockT += dt;
        // two cars holding each other up (nose to nose in a junction): the one with the higher number
        // backs off a little, the other goes first
        if (ov && ov.ai && ov.ai.blkV === v && ai.blockT > 1.5 && v.id > ov.id && !(ai.revT > 0)) { ai.revT = 0.9; ai.revDir = 0; ai.blockT = 0; ai.goT = 0; }
        if ((ob.who === 'player' || ob.who === 'ped') && ai.blockT > 1.5) honk(v);
        // a stopped car that is not queueing (parked in the lane, broken down, left by its driver):
        // round it in the other lane once that lane is clear and the junction is not too close
        if (ov && ob.who === 'car' && ai.blockT > 1.2 && ov.speed < 8 && !(ai.passT > 0) && !(ai.pullT > 0) && ai.mode !== 'flee' && along - v.d.L > 150 && laneFree(v, passStep(v), 330)) {
          ai.offKeep = ai.off; ai.off = -LANE; ai.passT = 4.2; ai.passV = ov; ai.blockT = 0; rebuildPts(v); if (Math.random() < 0.4) honk(v);
          if (ob.gap < 32) { ai.revT = 0.7; ai.revDir = 0; }   // room to pull out first
        }
        // still stuck after a long while: push on (never through someone on foot)
        if (ai.blockT > 9 && ob.who === 'car') { ai.ignoreT = 1.6; ai.blockT = 0; }
        if (ai.blockT > 8 && ob.who === 'ped' && !(ai.passT > 0) && ai.mode !== 'flee') { ai.offKeep = ai.off; ai.off = -LANE; ai.passT = 4.5; ai.passV = null; ai.blockT = 0; rebuildPts(v); }
      }
    } else { ai.blockT = Math.max(0, ai.blockT - dt); if (ai.blockT === 0) ai.blkV = null; }
  }
  want=rescueTraffic(v,want,along);
  v.steer = clamp(diff * 2.6, -1, 1); v.hb = false;
  if (vf < want - 8) v.throttle = clamp((want - vf) / 70, 0.25, 1);
  else if (vf > want + 12) v.throttle = -clamp((vf - want) / 90, 0.2, 1);
  else v.throttle = want < 5 ? 0 : 0.05;
}
// shift the inner points of a path to the right of the way it runs (drive on the right, not on the centre line)
function keepRight(c, off) {
  const n = c.length >> 1; if (n < 3) return;
  const o = c.slice();
  for (let i = 1; i < n - 1; i++) {
    let ax = o[2 * i] - o[2 * i - 2], ay = o[2 * i + 1] - o[2 * i - 1], bx = o[2 * i + 2] - o[2 * i], by = o[2 * i + 3] - o[2 * i + 1];
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
    let nx = -(ay + by), ny = ax + bx; const ln = Math.hypot(nx, ny); if (ln < 0.3) continue;
    const k = off / Math.max(0.6, ln / 2) / ln;   // mitre at the corner
    const x = o[2 * i] + nx * k, y = o[2 * i + 1] + ny * k;
    if (!solidAt(x, y)) { c[2 * i] = x; c[2 * i + 1] = y; }
  }
}
// the fastest speed for the corners coming up on pts (brake in time for each)
function cornerCap(v, pts, k0, want, grip) {
  const np = pts.length >> 1; if (k0 + 1 >= np) return want;
  let acc = dist(v.x, v.y, pts[2 * (k0 + 1)], pts[2 * (k0 + 1) + 1]);
  for (let q = k0 + 1; q < np - 1 && q <= k0 + 5 && acc < 900; q++) {
    const ax = pts[2 * q - 2], ay = pts[2 * q - 1], bx = pts[2 * q], by = pts[2 * q + 1], cx = pts[2 * q + 2], cy = pts[2 * q + 3];
    const turn = Math.abs(wrapAng(Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax)));
    if (turn > 0.3) { const vt = clamp((330 - turn * 130) * grip, 120, 340); const ok = Math.sqrt(vt * vt + 2 * v.d.brake * 0.8 * Math.max(0, acc - 20)); if (ok < want) want = ok; }
    acc += dist(bx, by, cx, cy);
  }
  return want;
}
/* expert drivers (the user asked: the gang's cars and the player's mates drive at the car's top
   speed, weave and corner smoothly, overtake boldly, dodge everything, never crash).
   proCornerCap: the speed each coming corner allows from the car's own turning (radius of the
   widest line through it, narrow in the towns), braking late with the car's real brakes. */
// a wall, a house, a lamp post or a tree at (x, y), with m of room
function proHard(x, y, m) {
  if (solidAt(x, y)) return true;
  const qc = queryCircs(x, y, m + 12);
  for (let k = 0; k < qc.length; k++) { const o = qc[k]; if (!o.thin && dist2(x, y, o.x, o.y) < (o.r + m) ** 2) return true; }
  return false;
}
// the player's own men at the wheel (user asked: drive rude, not afraid of a knock, pass anything in the
// way, and with no gap squeeze through between the cars to get to the front)
function rudeDriver(v) { return !!(v.mateCar || v.driver === 'mate' || v.cvRole); }
function proDriver(v) { return !!(v.vip || v.mateCar || v.driver === 'mate' || v.gangCar || v.backup || v.gangPatrol !== undefined || v.biker); }
function proNarrow(x, y) { return x < -SHORE ? (townIn(x, y, 30) ? 2 : 1) : 0; }   // 2: town street, 1: mainland road
const PRO = { gt: 0.78, w: 30, r: 24, br: 0.8 };
function proCornerCap(v, pts, k0, want) {
  const np = pts.length >> 1; if (k0 + 1 >= np) return want;
  const d = v.d, gt = d.turn * PRO.gt, br = d.brake * PRO.br;
  let acc = dist(v.x, v.y, pts[2 * (k0 + 1)], pts[2 * (k0 + 1) + 1]);
  for (let q = k0 + 1; q < np - 1 && q <= k0 + 7 && acc < 1200; q++) {
    const ax = pts[2 * q - 2], ay = pts[2 * q - 1], bx = pts[2 * q], by = pts[2 * q + 1], cx = pts[2 * q + 2], cy = pts[2 * q + 3];
    const turn = Math.abs(wrapAng(Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax)));
    if (turn > 0.12) {
      const nar = proNarrow(bx, by), wU = nar === 2 ? 9 : nar ? 16 : PRO.w;
      const R = Math.min(3000, wU / Math.max(0.001, 1 - Math.cos(turn / 2)) + (nar ? 10 : PRO.r));
      const k = R * gt, vt = clamp(k / (1 + 0.42 * k / d.max), 50, d.max);
      const ok = Math.sqrt(vt * vt + 2 * br * Math.max(0, acc - d.L * 0.5 - 8));
      if (ok < want) want = ok;
    }
    acc += dist(bx, by, cx, cy);
  }
  return want;
}
/* dodging while chasing or racing: steer round a slower car ahead (to the side with room), slow for
   people on foot, and feel for walls with three whiskers. Returns the speed cap; v.steer is changed. */
const _av = { cap: 1e9 };
function avoidSteer(v, ai, target, dt, pro) {
  const vf = v.vf, ca = Math.cos(v.a), sa = Math.sin(v.a), rude = pro && rudeDriver(v);
  let cap = 1e9, push = 0;
  const range = pro ? 90 + Math.abs(vf) * 0.8 : 70 + Math.abs(vf) * 0.55, ob = obstacleAhead(v, range);
  ai.passing = null;
  ai.obV = ob.v; ai.obGap = ob.gap;
  let carCap = 1e9;
  // held up for good by a car that has stopped (parked, wrecked, a column at the gate): squeeze past
  // slowly on the side with room, backing up first when nose to tail; still stuck: back right off
  const blocked = !(ai.turnT > G.t) && ((ob.v && ob.v !== target && ob.gap < 30 && ob.v.speed < 10) || (ai.pV && ai.pGap < 30 && ai.pV.speed < 10 && ai.pV !== target));
  if (blocked && Math.abs(vf) < 15) ai.cblkT = (ai.cblkT || 0) + dt; else ai.cblkT = Math.max(0, (ai.cblkT || 0) - dt * 0.5);
  if (blocked && ai.cblkT > (rude ? 0.5 : 1.5) && !(ai.sqT > 0)) {
    const o = ob.v || ai.pV, lat = -(o.x - v.x) * sa + (o.y - v.y) * ca;
    const freeL = !solidAt(v.x + sa * 34 + ca * 40, v.y - ca * 34 + sa * 40) && laneFree(v, -32, 90), freeR = !solidAt(v.x - sa * 34 + ca * 40, v.y + ca * 34 + sa * 40) && laneFree(v, 32, 90);
    ai.sqSide = freeR && (!freeL || lat < 0) ? 1 : freeL ? -1 : (lat > 0 ? -1 : 1);
    ai.sqT = 2.4; ai.sqN = (ai.sqN || 0) + 1;
    if (pro) {
      // expert: too close to steer round it: back up turning the nose towards the side with room, just as
      // far as needed to clear it (the angle that gets the car past it in the room in front)
      const g = Math.max(4, Math.min(ob.v ? ob.gap : 1e9, ai.pV ? ai.pGap : 1e9)), e = (v.d.W + o.d.W) / 2 + 10 - lat * ai.sqSide;
      const ang = clamp(Math.atan2(Math.max(0, e), g + o.d.L * 0.5), 0.15, 0.75);
      if (g < 34 && !(ai.revT > 0)) { ai.revT = 1.6; ai.revDir = ai.sqSide; ai.revA = v.a; ai.revAng = ang; }
      if (ai.sqN > 2) { ai.sqN = 0; ai.cblkT = 0; ai.sqFail = (ai.sqFail || 0) + 1; ai.revT = 1.2; ai.revDir = -ai.sqSide; ai.revA = v.a; ai.revAng = 0.6; }
    } else {
      if ((ob.gap < 16 || ai.pGap < 16) && !(ai.revT > 0)) { ai.revT = 0.6; ai.revDir = 0; }
      if (ai.sqN > 2) { ai.revT = 1.0; ai.revDir = -ai.sqSide; ai.sqN = 0; ai.cblkT = 0; }
    }
  }
  if (!blocked && ai.cblkT === 0) ai.sqN = 0;
  if (ai.sqT > 0) { ai.sqT -= dt; push += ai.sqSide * 0.9; }
  else if (pro && ob.v && ob.v !== target && ob.gap < range) {
    // expert: any slower car is passed early on whichever side has room (the far lane included),
    // with a smooth push that grows as the gap closes; no room either side: brake hard behind it
    // only as far sideways as needed to clear it, and only as fast as still lets the car stop
    // behind it until it is clear sideways
    const o = ob.v, vL = o.vx * ca + o.vy * sa, rc = Math.cos(o.a - v.a), rs = Math.sin(o.a - v.a);
    const lat = -(o.x - v.x) * sa + (o.y - v.y) * ca, br = v.d.brake * 0.8;
    // coming towards us: only our share of the gap is ours to stop in
    // (a car ahead may brake hard too: only half its speed counts)
    const gapE = vL < 0 ? ob.gap * Math.max(0, vf) / Math.max(1, vf - vL) : ob.gap, stop = Math.sqrt(Math.max(0, vL) ** 2 * 0.5 + 2 * br * Math.max(0, gapE - 10));
    const need = v.d.W / 2 + Math.abs(rs) * o.d.L / 2 + Math.abs(rc) * o.d.W / 2 + 13, look = Math.min(range * 1.5, ob.gap + 160);
    // a side with room: no car there (never the side it is signalling to: it may turn across), no
    // house, post or tree, and not into a column that has stopped at the goal
    const sideOk = s => (rude || o.blink !== s) && !(ai.noPass && o.speed < 40 && o !== P.car) && laneFree(v, s * 32, rude ? Math.min(look, ob.gap + 60) : look) && !proHard(v.x - sa * s * 30 + ca * 50, v.y + ca * s * 30 + sa * 50, 8) && !proHard(v.x - sa * s * (need - lat * s) + ca * Math.min(130, ob.gap + 30), v.y + ca * s * (need - lat * s) + sa * Math.min(130, ob.gap + 30), v.d.W / 2 + 4);
    const close = 1 - Math.max(0, ob.gap) / range;
    // rude: arrive at it no faster than a shove (closing speed `k`), braking only as much as that needs
    const soft = k => Math.sqrt((Math.max(0, vL) + k) ** 2 + 2 * br * Math.max(0, ob.gap - 6));
    const swerve = (side, fast) => {
      const e = need + lat * side, short = clamp(e / need, 0, 1);   // sideways room still missing (< 0: more than enough)
      // close to it, hold the line beside it rather than follow the road back into it
      const hold = clamp(1 - ob.gap / 90, 0, 1) * 0.8;
      v.steer *= 1 - hold;
      push += side * (clamp(e / 12, -0.3, 1) * (0.45 + 0.9 * close) + (short > 0 ? 0.15 : 0)); ai.passing = o;
      carCap = short < 0.12 ? 1e9 : stop + fast * (1 - short) * Math.min(1, Math.max(0, ob.gap) / 50);
      // round a car standing still close in front: creep, the nose has to swing out first
      if (o.speed < 10 && short > 0.12) carCap = Math.min(carCap, 30 + Math.max(0, ob.gap - 8) * 1.4);
      // rude: on through, a knock on its corner is fine
      if (rude) carCap = short < 0.45 ? 1e9 : Math.max(carCap, soft(55));
    };
    if (Math.abs(rc) < 0.55 && o.speed > 25) {
      // crossing our road: carry on if we get past before it gets into our way or it is gone before
      // we get there; otherwise brake (never try to dodge round a car going across)
      const vlat = -o.vx * sa + o.vy * ca, wl = v.d.W / 2 + o.d.L / 2 + 8, tUs = Math.max(0, ob.gap) / Math.max(30, vf), tOut = v.d.L / Math.max(30, vf);
      const toward = vlat * lat < 0, sp2 = Math.max(1, Math.abs(vlat)), tIn = toward ? (Math.abs(lat) - wl) / sp2 : 1e9, tGone = (Math.abs(lat) * (toward ? 1 : -1) + wl) / sp2;
      if (!(tUs + tOut < tIn - 0.35) && !(tUs > tGone + 0.3)) carCap = rude ? Math.max(stop, Math.sqrt(1600 + 2 * br * Math.max(0, ob.gap - 8))) : stop;
    } else if (rc < -0.55) {
      // oncoming: back over to our own (right-hand) side, braking for the closing speed
      const side = sideOk(1) ? 1 : sideOk(-1) && lat > 3 ? -1 : 0;
      if (side) swerve(side, 120); else carCap = stop;
    } else if (rc > 0.7 && (vL < vf - 10 || ob.gap < 40)) {
      // the same way and slower: pass early on whichever side has room (the far lane included)
      let side = lat > 3 ? -1 : lat < -3 ? 1 : (ai.dodge || 1);
      if (!sideOk(side)) side = sideOk(-side) ? -side : 0;
      if (side) swerve(side, 160);
      else if (rude) {
        // no gap either side: squeeze in between on the side it leaves more room, shoving through
        const s2 = lat > 1 ? -1 : lat < -1 ? 1 : (ai.dodge || 1), hardS = proHard(v.x - sa * s2 * 26 + ca * 40, v.y + ca * s2 * 26 + sa * 40, v.d.W / 2);
        const sq = hardS ? -s2 : s2;
        push += sq * clamp((need * 0.6 + lat * sq) / 12, 0.15, 0.8); ai.passing = o; ai.squeeze = (ai.squeeze || 0) + dt;
        carCap = soft(45);
      } else carCap = Math.min(followSpeed(ob.gap, vL), stop);
    } else if (rc <= 0.7) carCap = stop;   // at an angle (turning, spun round): be able to stop
  } else if (ob.v && ob.v !== target && ob.gap < range) {
    const o = ob.v, vL = o.vx * ca + o.vy * sa;
    if (vL < vf - 30 || ob.gap < 30) {
      const lat = -(o.x - v.x) * sa + (o.y - v.y) * ca;
      // go round on the side the other car is not on (if that side is clear); otherwise follow it
      let side = lat > 4 ? -1 : lat < -4 ? 1 : 0;
      if (!side) side = solidAt(v.x - sa * 40 + ca * 40, v.y + ca * 40 + sa * 40) ? -1 : 1;
      const room = laneFree(v, side * 30, Math.min(range, ob.gap + 70)) && !solidAt(v.x - sa * side * 30 + ca * 50, v.y + ca * side * 30 + sa * 50);
      if (room) { push += side * (1 - Math.max(0, ob.gap) / range) * 1.1; carCap = Math.max(followSpeed(ob.gap, vL), vL + 90 * Math.min(1, ob.gap / 70)); }
      else carCap = followSpeed(ob.gap, vL);
    }
  } else if ((ob.who === 'ped' || (pro && ob.who === 'player')) && ob.gap < range) {
    // expert: swerve round, and brake to stop short of them if needed (never runs anyone over)
    cap = Math.min(cap, pro ? Math.sqrt(2 * v.d.brake * 0.75 * Math.max(0, ob.gap - 10)) : Math.max(70, Math.sqrt(2 * 520 * Math.max(0, ob.gap - 6))));
    if (pro) {
      // swerve only to a side with room (no house, post or tree there); none: just brake
      const fr = s => !proHard(v.x - sa * s * 30 + ca * 45, v.y + ca * s * 30 + sa * 45, v.d.W / 2 + 3);
      if (!fr(ai.dodge || 1)) ai.dodge = fr(-(ai.dodge || 1)) ? -(ai.dodge || 1) : 0;
      push += (ai.dodge || 0) * (vf > 160 ? 0.25 : 0.55);   // fast: mostly brakes, a hard swerve would end in a wall
    } else push += (ai.dodge || 1) * 0.5;
  } else ai.dodge = Math.random() < 0.5 ? -1 : 1;
  if (pro) {
    // expert whiskers: longer, five of them, each pushing a little away from the wall it touches
    // (side ones keep a fixed sideways reach, so a gap between houses or a side street does not jerk the wheel)
    const L = 30 + Math.abs(vf) * 0.4, hw = v.d.W / 2, hl = v.d.L / 2, hit = (f, lat) => proHard(v.x + ca * f - sa * lat, v.y + sa * f + ca * lat, 2);
    const c0 = hit(L, 0), w1 = hw + 16, w0 = hw + 9;
    const sL = (hit(hl + 10, -w0) ? 0.5 : 0) + (hit(hl + L * 0.5, -w1) ? 0.35 : 0) + (hit(hl + L, -w1) ? 0.2 : 0);
    const sR = (hit(hl + 10, w0) ? 0.5 : 0) + (hit(hl + L * 0.5, w1) ? 0.35 : 0) + (hit(hl + L, w1) ? 0.2 : 0);
    if (sL !== sR) push += sL - sR;
    if (c0) {
      let fd = L; for (let f = 0.25; f < 1; f += 0.25) if (proHard(v.x + ca * L * f, v.y + sa * L * f, 2)) { fd = L * f; break; }
      cap = Math.min(cap, Math.sqrt(2 * v.d.brake * 0.7 * Math.max(0, fd - v.d.L * 0.5)) + 40);
      if (sL === sR) push += (ai.dodge || 1) * 0.6;
    }
    if (push) v.steer = clamp(v.steer + push, -1, 1);
    _av.cap = Math.min(cap, ai.sqT > 0 ? 45 : carCap); return _av;
  }
  // walls: whiskers ahead and to each side
  const L = 26 + Math.abs(vf) * 0.3, wl = (an) => solidAt(v.x + Math.cos(v.a + an) * L, v.y + Math.sin(v.a + an) * L);
  const c = wl(0), l = wl(-0.42), r = wl(0.42);
  if (l && !r) push += 0.7; else if (r && !l) push -= 0.7;
  if (c) { cap = Math.min(cap, 110); if (!l && r) push -= 0.6; else if (l && !r) push += 0.6; else if (!l && !r) push += (ai.dodge || 1) * 0.6; }
  if (push) v.steer = clamp(v.steer + push, -1, 1);
  _av.cap = Math.min(cap, ai.sqT > 0 ? 45 : carCap); return _av;
}
// T: drive to a point instead ({ x, y, near }: the gang-war convoys and getaway cars)
function aiChase(v, dt, T) {
  // (threading the gates and lots of the fenced gang-war ground is left to the careful driver)
  const ai = v.ai, vf = v.vf, pro = proDriver(v) && !(v.lot && inArena(v.x, v.y, 450)), st0 = v.steer;
  const px = T ? T.x : P.car ? P.car.x : P.x, py = T ? T.y : P.car ? P.car.y : P.y, pvx = T ? 0 : P.car ? P.car.vx : P.vx, pvy = T ? 0 : P.car ? P.car.vy : P.vy;
  const d = dist(v.x, v.y, px, py);
  if (T && d < T.near) { v.throttle = vf > 5 ? -0.8 : vf < -5 ? 0.5 : 0; v.hb = true; v.steer = 0; ai.arrived = true; return; }
  ai.losT -= dt;
  if (ai.losT <= 0) { ai.losT = 0.25 + Math.random() * 0.1; ai.los = d < 560 && hasLOS(v.x, v.y, px, py); }
  let tx, ty, direct = false;
  if (ai.los && d < 430) { const lead = Math.min(0.9, d / Math.max(220, v.speed + 60)); tx = px + pvx * lead; ty = py + pvy * lead; direct = true; }
  else {
    ai.pathT -= dt;
    // expert: keep the plan while the target stays put and the car is on it (a plan that flips at
    // the last moment between two equal routes is what makes a car miss its corner)
    if (pro && ai.pathT <= 0 && ai.cpts && G.t - (ai.planT || 0) < 5 && dist(ai.planX, ai.planY, px, py) < 150) {
      const c = ai.cpts, k = Math.min(ai.k, (c.length >> 1) - 2);
      if (k >= 0 && distToSeg(v.x, v.y, c[2 * k], c[2 * k + 1], c[2 * k + 2], c[2 * k + 3]) < 90) ai.pathT = 0.7;
    }
    if (ai.pathT <= 0 || !ai.cpts) {
      ai.pathT = 0.7 + Math.random() * 0.3; ai.planT = G.t; ai.planX = px; ai.planY = py;
      // a jammed road ahead (proReroute): start back at the junction behind, and keep off the jammed one for a while
      const jam = pro && ai.ban && G.t < ai.banT, back = jam && ai.jamFrom >= 0 && G.t < ai.jamFromT && dist(v.x, v.y, nodes[ai.jamFrom].x, nodes[ai.jamFrom].y) > 70;
      if (jam && !back) ai.jamFrom = -1;
      const s = back ? ai.jamFrom : nearestNodeClear(v.x, v.y, v.ez), g = nearestNodeClear(px, py);
      // (the player's column standing still, the goal close by: no cost for turning round first, so it does
      // not go round the block; further away it goes on the way it faces, like the other cars of the column)
      const hx = v.speed < 150 && (v.cvRole || v.driver === 'mate') && dist(v.x, v.y, px, py) < 500 ? undefined : Math.cos(v.a), hy = hx === undefined ? undefined : Math.sin(v.a);
      const path = (pro ? (jam && astar(s, g, ai.ban, CELL * 0.8, hx, hy)) || astar(s, g, undefined, CELL * 0.8, hx, hy) : astar(s, g)) || [s];
      // the first junction already behind (the car is past it, on the road to the next one): skip it
      if (path.length >= 2 && !back) { const A = nodes[path[0]], B = nodes[path[1]]; if ((A.x - v.x) * (B.x - A.x) + (A.y - v.y) * (B.y - A.y) < 0 && (hasLOS(v.x, v.y, B.x, B.y) || (pro && distToSeg(v.x, v.y, A.x, A.y, B.x, B.y) < 45))) path.shift(); }
      ai.cnodes = path;
      const c = [v.x, v.y]; for (const id of path) c.push(nodes[id].x, nodes[id].y); c.push(px, py);
      keepRight(c, 14);
      ai.cpts = c; ai.k = 0;
    }
    // expert: a lookahead that grows with speed (smooth lines), shorter in narrow streets
    const nar = pro ? proNarrow(v.x, v.y) : 0;
    const tg = pursue(v, ai.cpts, pro ? Math.min(nar ? 90 : 170, (nar ? 30 : 40) + Math.abs(vf) * (nar ? 0.2 : 0.3)) : 50 + Math.abs(vf) * 0.25); tx = tg.x; ty = tg.y;
  }
  // the player's own men wedged against a wall: a way out worked out first (6k-ride.js)
  if (T && rudeDriver(v) && rideUnwedge(v, dt, tx, ty)) return;
  if (ai.revT > 0) {
    ai.revT -= dt;
    // expert: never backs into a wall, a post or a tree either; stops once the nose points far enough to get by
    const ok = reverseSafe(v) && !(pro && proHard(v.x - Math.cos(v.a) * (v.d.L / 2 + 10), v.y - Math.sin(v.a) * (v.d.L / 2 + 10), v.d.W / 2 + 2));
    if (pro && ai.revAng && Math.abs(wrapAng(v.a - ai.revA)) > ai.revAng) { ai.revT = 0; ai.revAng = 0; }
    if (pro && !ok && Math.abs(v.vf) < 8) ai.revT = Math.min(ai.revT, 0.05);   // no room behind: give up backing
    v.throttle = ok ? -0.85 : v.vf < -5 ? 0.6 : 0; v.steer = -ai.revDir; v.hb = false; ai.revN = (ai.revN || 0) + dt; return;
  }
  if (pro && !(ai.revT > 0)) ai.revAng = 0;
  const diff = wrapAng(Math.atan2(ty - v.y, tx - v.x) - v.a), ad = Math.abs(diff);
  if (pro) { aiPro(v, dt, T, tx, ty, diff, d, direct, px, py, pvx, pvy, st0); return; }
  if (v.throttle > 0.3 && Math.abs(vf) < 20) ai.stuckT += dt; else ai.stuckT = Math.max(0, ai.stuckT - dt * 0.5);
  if (ai.stuckT > 0.9 || (ad > 2.3 && Math.abs(vf) < 40 && !direct)) { ai.revT = 0.8; ai.revDir = Math.sign(diff) || 1; ai.stuckT = 0; return; }
  v.steer = clamp(diff * 2.8, -1, 1);
  let want = v.d.max * ai.aggr;
  if (!direct && ad > 0.5) want = Math.max(120, want * (1 - (ad - 0.5) / 1.6));
  if (direct && d < 110 && !T) want = Math.max(90, Math.hypot(pvx, pvy) + 70);
  if (T) want = Math.min(want, 70 + d * 0.8);
  if (!direct && ai.cpts) {
    want = cornerCap(v, ai.cpts, ai.k, want, 1);
    // cars on the planned road round the next corner (crossing traffic, the column in front)
    ai.pT = (ai.pT || 0) - dt;
    if (ai.pT <= 0) { ai.pT = 0.1; const pa = pathAhead(v, ai.cpts, ai.k, 60 + Math.abs(vf) * 0.6); ai.pGap = pa.gap; ai.pV = pa.v === P.car && !T ? null : pa.v; }
    if (ai.pV && !(ai.sqT > 0)) { const o = ai.pV, oc = Math.cos(o.a - v.a); want = Math.min(want, followSpeed(ai.pGap, oc > 0.5 ? o.speed * oc : 0)); }
  }
  const av = avoidSteer(v, ai, T ? null : P.car, dt); want = Math.min(want, av.cap);
  // nearly there and held up by a car that has stopped (the column ahead already at the gate): this is the spot
  if (T && T.near && d < T.near + 160 && ai.obV && ai.obV.speed < 12 && ai.obGap < 40 && Math.abs(vf) < 25) { ai.nearT = (ai.nearT || 0) + dt; if (ai.nearT > 1.2) { ai.nearT = 0; ai.arrived = true; v.hb = true; v.throttle = 0; return; } }
  else ai.nearT = 0;
  v.hb = ad > 1.15 && vf > 220;
  v.throttle = vf < want ? 1 : vf > want + 40 ? -0.9 : -0.4;
}
// the speed allowed by the next junction on the planned road: a car crossing near it (not going our way) means
// arriving at most fast enough to stop short of the junction
function proJunction(v, ai) {
  const c = ai.cpts, np = c.length >> 1, D = v.d;
  let acc = 0, px = v.x, py = v.y, cap = 1e9;
  for (let q = Math.min(ai.k + 1, np - 1); q < np && acc < 420; q++) {
    const nx = c[2 * q], ny = c[2 * q + 1]; acc += dist(px, py, nx, ny); px = nx; py = ny;
    if (acc < 30) continue;
    const ux = Math.cos(v.a), uy = Math.sin(v.a);
    for (const o of vehicles) {
      if (o === v || o.ghost || o.dead) continue;
      const dx = o.x - nx, dy = o.y - ny; if (dx * dx + dy * dy > 190 * 190) continue;
      // waiting to turn across (signalling, in or at the junction) counts even standing still
      if (o.speed < 20) { if (o.blink && o.ai && dx * dx + dy * dy < 130 * 130 && Math.cos(o.a - v.a) < 0.3) cap = Math.min(cap, 200 + Math.sqrt(2 * D.brake * 0.7 * Math.max(0, acc - 60))); continue; }
      const oc = (o.vx * ux + o.vy * uy) / o.speed; if (oc > 0.8) continue;   // going our way
      // coming towards the junction (or in it)
      if ((dx * o.vx + dy * o.vy) > 0 && dx * dx + dy * dy > 60 * 60) continue;
      cap = Math.min(cap, 150 + Math.sqrt(2 * D.brake * 0.7 * Math.max(0, acc - 60)));
    }
  }
  return cap;
}
// is the road ahead stood full of cars across its whole width? 0: no, 1: yes (traffic), 2: yes, and
// only parked or wrecked cars (nobody is going to move them)
// the stretch of road the car is on along its plan: [the junction behind, the junction ahead] (node ids), or null
function jamEdge(v, ai) {
  const c = ai.cnodes; if (!c || !c.length) return null;
  const ca = Math.cos(v.a), sa = Math.sin(v.a);
  let bi = -1;
  for (let i = 0; i < c.length; i++) { const n = nodes[c[i]]; if ((n.x - v.x) * ca + (n.y - v.y) * sa > 10) { bi = i; break; } }
  if (bi < 0) return null;
  const B = c[bi];
  let A = bi > 0 ? c[bi - 1] : -1;
  if (A < 0 || (nodes[A].x - v.x) * ca + (nodes[A].y - v.y) * sa > 0) {
    // the plan started past it: the neighbour of B the car is coming from
    let best = 1e9; A = -1;
    for (const nb of nodes[B].nb) { const n = nodes[nb]; if ((n.x - v.x) * ca + (n.y - v.y) * sa > 0) continue; const dd = distToSeg(v.x, v.y, n.x, n.y, nodes[B].x, nodes[B].y); if (dd < best) { best = dd; A = nb; } }
    if (A < 0) return null;
  }
  return [A, B];
}
function roadShut(v, ai) {
  const je = jamEdge(v, ai); if (!je) return 0;
  const A = nodes[je[0]], B = nodes[je[1]];
  let ux = B.x - A.x, uy = B.y - A.y; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
  const hwR = road4(je[0], je[1]) || (A.xg || B.xg ? Math.min(RW, landLaneMax(A, B) + 12) : cityRoad(je[0], je[1]) ? CRW + 4 : RW);
  const al0 = (v.x - A.x) * ux + (v.y - A.y) * uy;   // the car's place along the road
  const near = vehicles.filter(o => o !== v && !o.ghost && o.speed < 10 && dist2(o.x, o.y, v.x, v.y) < 200 * 200);
  if (!near.length) return 0;
  let parkedOnly = true;
  for (let lat = -hwR + 8; lat <= hwR - 8; lat += 6) {
    let hit = null;
    for (let f = 20; f <= 130 && !hit; f += 10) {
      const px = A.x + ux * (al0 + f) - uy * lat, py = A.y + uy * (al0 + f) + ux * lat;
      for (const o of near) {
        const oc = Math.cos(o.a), os = Math.sin(o.a), dx = px - o.x, dy = py - o.y;
        if (Math.abs(dx * oc + dy * os) < o.d.L / 2 + 3 && Math.abs(-dx * os + dy * oc) < o.d.W / 2 + v.d.W / 2 + 2) { hit = o; break; }
      }
    }
    if (!hit) return 0;
    if (hit.driver === 'ai' && hit.ai && !hit.ai.parked && !hit.dead && !hit.wreck) parkedOnly = false;
  }
  return parkedOnly ? 2 : 1;
}
// a jam on the planned road (or the road shut): the junction ahead is kept off for 25 seconds and the
// road is planned again from the junction behind (the car turns round to get there)
function proReroute(v, ai) {
  ai.jamT = 0; ai.sqFail = 0; ai.jamCD = G.t + 10;
  const je = jamEdge(v, ai); if (!je) return;
  const A = je[0], B = je[1];
  const ban = ai.ban && G.t < ai.banT ? ai.ban : new Set();   // (jams found a moment ago still count)
  for (const nb of nodes[B].nb) ban.add(nb * BANK + B);   // no way into the jammed junction
  ai.ban = ban; ai.banT = G.t + 25; ai.jamFrom = A; ai.jamFromT = G.t + 12;
  // turning round now: no squeezing past the jam meanwhile
  ai.sqT = 0; ai.cblkT = 0; ai.sqN = 0; ai.shutT = 0; ai.turnT = G.t + 5;
  ai.cpts = null; ai.pathT = 0; ai.planT = 0; ai.jamN = (ai.jamN || 0) + 1; G.jamReroutes = (G.jamReroutes || 0) + 1;
  // facing the jam with no room: back up and swing round straight away
  if (ai.obV && ai.obGap < 40 && !(ai.revT > 0)) { ai.revT = 1.3; ai.revDir = (ai.sqSide || 1); ai.revA = v.a; ai.revAng = 1.2; }
}
// the rest of aiChase for expert drivers: steering by the curve to the target point (pure pursuit,
// turned into the steering the car needs at this speed), flat out wherever the road allows
function aiPro(v, dt, T, tx, ty, diff, d, direct, px, py, pvx, pvy, st0) {
  const ai = v.ai, vf = v.vf, ad = Math.abs(diff), sp = Math.abs(vf), D = v.d;
  if (v.throttle > 0.3 && sp < 20) ai.stuckT += dt; else ai.stuckT = Math.max(0, ai.stuckT - dt * 0.5);
  if (ad > 1.9 && sp < 45 && !direct && !(ai.stuckT > 0.9) && !(reverseSafe(v) && !proHard(v.x - Math.cos(v.a) * (v.d.L / 2 + 14), v.y - Math.sin(v.a) * (v.d.L / 2 + 14), v.d.W / 2 + 2)) && !proHard(v.x + Math.cos(v.a) * (v.d.L / 2 + 16), v.y + Math.sin(v.a) * (v.d.L / 2 + 16), v.d.W / 2)) {
    // facing the wrong way with no room to back up (a car close behind): turn round going forwards, slowly
    v.steer = Math.sign(diff) || 1; v.throttle = sp < 35 ? 0.55 : -0.3; v.hb = false; ai._lim = 'uturn'; return;
  }
  if (ai.stuckT > 0.9 || (ad > 1.9 && sp < 45 && !direct)) {
    // nose against something straight ahead: back up turning towards the side with more room
    const ca = Math.cos(v.a), sa = Math.sin(v.a), room = s => [30, 55].reduce((n, f) => n + (proHard(v.x + ca * f - sa * s * 28, v.y + sa * f + ca * s * 28, 6) ? 0 : 1) + (laneFree(v, s * 30, 70) ? 1 : 0), 0);
    ai.revT = ad > 1.9 ? 1.2 : 0.9; ai.revDir = ad > 0.25 ? Math.sign(diff) : (room(1) >= room(-1) ? 1 : -1); ai.stuckT = 0; return;
  }
  // no headway for 4 seconds (bouncing off the same wall, wedged at a kerb): back off turning towards
  // the way to go, and plan the road again
  ai.wdT = (ai.wdT || 0) + dt;
  if (ai.wdT > 4) {
    // (headway is distance driven, not distance to the goal: a way round a jam goes away from it at first)
    if (ai.wdX !== undefined && dist(v.x, v.y, ai.wdX, ai.wdY) < 50 && !(T && d < (T.near || 0) + 120) && !(ai.sqT > 0) && !(ai.obV && ai.obGap < 50)) { ai.revT = 1.1; ai.revDir = Math.sign(diff) || 1; ai.cpts = null; ai.pathT = 0; ai.wdN = (ai.wdN || 0) + 1; }
    ai.wdT = 0; ai.wdX = v.x; ai.wdY = v.y;
  }
  const Ld = Math.max(20, dist(v.x, v.y, tx, ty)), tf = Math.min(1, sp / 120) * (1 - 0.42 * Math.min(1, sp / D.max));
  if (ad > 1.1 || sp < 40) v.steer = clamp(diff * 2.8, -1, 1);
  else v.steer = clamp(2 * vf * Math.sin(diff) / Ld / (D.turn * Math.max(0.15, tf)) * 1.15, -1, 1);
  let want = D.max; const LIM = (w, n) => { if (w < want) { want = w; ai._lim = n; } };
  ai._lim = 'max';
  // the curve to the target point itself: no faster than the car can turn it
  const kap = 2 * Math.sin(Math.min(ad, 1.5)) / Ld, gt = D.turn * 0.8;
  if (ad > 0.8) LIM(Math.max(70, gt / (kap + 0.42 * gt / D.max)), 'kap');
  if (ad > 0.45 && !direct) LIM(Math.max(55, 200 - (ad - 0.45) * 190), 'turn');   // facing well off the way (pulling out, a hairpin): turn first
  if (direct && d < 110 && !T) want = Math.max(90, Math.hypot(pvx, pvy) + 70);
  // a waypoint on the way (out through a gate): slow, it has to be threaded; the goal: late, hard braking
  // a cap set from outside (a biker pack's cruising pace), and keeping station behind a pack leader
  if (ai.vmax) LIM(ai.vmax, 'vmax');
  if (ai.pack) { const o = ai.pack, oc = Math.cos(o.a - v.a); LIM(Math.max(ai.conv ? 0 : 30, Math.max(0, o.vf) * Math.max(0, oc) + (ai.slotD === undefined ? d - 10 : ai.slotD) * 1.6), 'pack'); }
  // a car of the player's column (6k-ride.js): the car it follows, never passed, never closer than a safe gap
  if (ai.conv && !ai.conv.dead) {
    const o = ai.conv, ca = Math.cos(v.a), sa = Math.sin(v.a), dx = o.x - v.x, dy = o.y - v.y, al = dx * ca + dy * sa;
    if (al > 0 && Math.abs(-dx * sa + dy * ca) < (v.d.W + o.d.W) / 2 + 14) LIM(followSpeed(al - (v.d.L + o.d.L) / 2 - 22, Math.max(0, o.vx * ca + o.vy * sa)), 'conv');
    // (on the same road further on: kept a safe gap behind it, the gap growing with its speed)
    else if (!ai.pack && dist(v.x, v.y, o.x, o.y) < 260 + o.speed * 0.6 && ai.pV === o) LIM(followSpeed(ai.pGap - 22, Math.max(0, o.speed)), 'conv');
  }
  if (T && !ai.ram && !ai.pack) LIM(T !== ai.T ? 70 + d * 0.8 : 55 + Math.sqrt(2 * D.brake * 0.5 * Math.max(0, d - (T.near || 0) * 0.6)), 'T');
  { const w2 = trCap(v); if (w2 < 900) LIM(w2, 'tau'); }
  if (proNarrow(v.x, v.y) === 2) want = Math.min(want, 260);
  if (!direct && ai.cpts) LIM(proCornerCap(v, ai.cpts, ai.k, want), 'corner');
  // cars on the road ahead (round the corner, or on the straight line to the goal when it is in sight)
  ai.pT = (ai.pT || 0) - dt;
  if (ai.pT <= 0 && (direct || ai.cpts)) {
    ai.pT = 0.08;
    const pa = direct ? pathAhead(v, [v.x, v.y, px, py], 0, 80 + sp * 0.8) : pathAhead(v, ai.cpts, ai.k, 80 + sp * 0.8);
    ai.pGap = pa.gap; ai.pV = (pa.v === P.car && !T) || (ai.ram && pa.v === ai.ram) || (ai.passBy && ai.passBy.includes(pa.v)) ? null : pa.v;   // (passBy: the column's own cars a car going out in front passes)
  }
  ai.noPass = !!(T && T === ai.T && T.near && d < T.near + 220 && !ai.pack);   // (a bike keeping station in a pack still passes)   // the goal itself (not a gate on the way)
  // a busy junction coming up (cars about to cross it): arrive slow enough to stop if one pulls out
  if (!direct && ai.cpts) {
    ai.jsT = (ai.jsT || 0) - dt;
    if (ai.jsT <= 0) { ai.jsT = 0.15; ai.jsCap = proJunction(v, ai); }
    if (ai.jsCap < want && !rudeDriver(v)) LIM(ai.jsCap, 'junc');
  }
  const av = avoidSteer(v, ai, T ? ai.ram || ai.conv || null : P.car, dt, true); LIM(av.cap, 'av:' + (ai.obV ? 'car' : ai.obGap < 1e8 ? 'ped' : 'wall'));
  // a car on the road round the corner: follow it unless already going past it
  if (ai.pV && !(ai.sqT > 0) && ai.pV !== ai.passing) {
    const o = ai.pV, oc = Math.cos(o.a - v.a), vL = oc > 0.5 ? o.speed * oc : 0;
    // rude: only so as not to plough into it; the car in front gets passed once it is in reach (avoidSteer)
    if (rudeDriver(v) && o !== ai.conv) LIM(Math.sqrt(vL * vL + 2 * D.brake * 1.1 * Math.max(0, ai.pGap - 6)) + 60, 'pV');
    else LIM(Math.min(followSpeed(ai.pGap, vL) + 25, Math.sqrt(vL * vL * 0.5 + 2 * D.brake * 0.8 * Math.max(0, ai.pGap - 14))), 'pV');
  }
  // stuck in traffic (crawling behind cars that hardly move, well short of the goal), or the way is shut
  // (squeezing past failed twice): take another road, turning round if it is behind
  const held = (ai.obV && ai.obGap < 90 && ai.obV.speed < 40) || (ai.pV && ai.pGap < 90 && ai.pV.speed < 40);
  const mayJam = T && !ai.pack && !ai.ram && !direct && d > 300 && ai.cnodes && !(ai.turnT > G.t);
  if (mayJam && held && sp < 40) ai.jamT = (ai.jamT || 0) + dt; else ai.jamT = Math.max(0, (ai.jamT || 0) - dt * 0.7);
  // the whole width of the road ahead stood full of cars: shut (parked or wrecked ones: at once; a queue of
  // traffic across both lanes: after a few seconds)
  ai.shT = (ai.shT || 0) - dt;
  if (mayJam && held && sp < 25 && ai.shT <= 0) { ai.shT = 0.3; const sh = roadShut(v, ai); ai.shutK = sh; ai.shutT = sh ? (ai.shutT || 0) + 0.3 * (sh === 2 ? 3 : 1) : 0; }
  else if (!held) ai.shutT = 0;
  if ((ai.jamT > 9 || ai.sqFail >= 1 || ai.shutT > (rudeDriver(v) ? (ai.shutK === 2 ? 1.2 : 9) : 3)) && G.t > (ai.jamCD || 0) && mayJam) proReroute(v, ai);
  if (T && T.near && !ai.pack && d < T.near + 160 && ai.obV && ai.obV.speed < 12 && ai.obGap < 40 && sp < 25) { ai.nearT = (ai.nearT || 0) + dt; if (ai.nearT > 1.2) { ai.nearT = 0; ai.arrived = true; v.hb = true; v.throttle = 0; return; } }
  else ai.nearT = 0;
  // smooth hands: the wheel turns at most about full lock in a fifth of a second
  const rate = 6 * dt; v.steer = st0 + clamp(v.steer - st0, -rate, rate);
  v.hb = false;
  v.throttle = vf < want - 4 ? 1 : vf > want + 25 ? -1 : vf > want + 6 ? -0.4 : 0.15;
}
function aiRacer(v, dt) {
  const ai = v.ai, vf = v.vf;
  if (ai.hold) { v.throttle = 0; v.hb = true; v.steer = 0; return; }
  if (ai.finished) { v.throttle = vf > 6 ? -0.6 : 0; v.hb = vf < 60; v.steer = 0; return; }
  const tg = pursue(v, ai.pts, 34 + Math.abs(vf) * 0.24);
  if (ai.revT > 0) { ai.revT -= dt; v.throttle = reverseSafe(v) ? -0.85 : v.vf < -5 ? 0.6 : 0; v.steer = -ai.revDir; v.hb = false; return; }
  const diff = wrapAng(Math.atan2(tg.y - v.y, tg.x - v.x) - v.a);
  if (v.throttle > 0.3 && Math.abs(vf) < 18) ai.stuckT += dt; else ai.stuckT = Math.max(0, ai.stuckT - dt);
  if (ai.stuckT > 0.9 || (Math.abs(diff) > 2.2 && Math.abs(vf) < 40)) { ai.revT = 0.8; ai.revDir = Math.sign(diff) || 1; ai.stuckT = 0; return; }
  v.steer = clamp(diff * 2.7, -1, 1);
  let want = v.d.max * ai.skill;
  const pts = ai.pts, np = pts.length >> 1;
  if (ai.k + 1 < np) {
    let acc = dist(v.x, v.y, pts[2 * (ai.k + 1)], pts[2 * (ai.k + 1) + 1]);
    for (let q = ai.k + 1; q < np - 1 && q <= ai.k + 4; q++) {
      const ax = pts[2 * q - 2], ay = pts[2 * q - 1], bx = pts[2 * q], by = pts[2 * q + 1], cx = pts[2 * q + 2], cy = pts[2 * q + 3];
      const turn = Math.abs(wrapAng(Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax)));
      if (turn > 0.35) { const vt = clamp(330 - turn * 130, 150, 330); const allowed = Math.sqrt(vt * vt + 2 * 560 * Math.max(0, acc - 25)); if (allowed < want) want = allowed; }
      acc += dist(bx, by, cx, cy);
    }
  }
  const av = avoidSteer(v, ai, null, dt); want = Math.min(want, av.cap);
  v.hb = false;
  v.throttle = vf < want - 5 ? 1 : vf > want + 20 ? -1 : 0.1;
}
function aiUpdate(v, dt) {
  if (v.dead) { v.throttle = 0; v.steer = 0; v.siren = false; return; }
  const ai = v.ai; if (!ai) return;
  if (v.shot && carShotDrive(v, dt)) return;   // shot at: ducking, hands up, getting out (6za-carshot.js)
  if (ai.kind === 'police') {
    if (ai.parked) { v.throttle = v.vf > 5 ? -0.7 : v.vf < -5 ? 0.7 : 0; v.hb = true; v.steer = 0; v.siren = G.stars > 0; return; }
    const chasing = ai.chase && G.stars > 0 && P.active && !G.over;
    if (chasing) { if (!ai.wasChasing) { ai.cpts = null; ai.k = 0; ai.wasChasing = true; } v.siren = true; aiChase(v, dt, wantedSearchT(v) || undefined); }
    else { if (ai.wasChasing) { ai.wasChasing = false; ai.chase = false; routeFromHere(v); } v.siren = false; aiRoute(v, dt); }
  } else if (ai.kind === 'racer') aiRacer(v, dt);
  else if (ai.kind === 'goto') {
    // a short wait (so a column leaves one by one), then the via points (out through a gate), then the target
    if (ai.waitT > 0) { ai.waitT -= dt; v.throttle = v.vf > 5 ? -0.7 : 0; v.hb = true; v.steer = 0; return; }
    const T = ai.via && ai.via.length ? ai.via[0] : ai.T;
    aiChase(v, dt, T);
    // a Trẻ Trâu weaving across the lane for show (6n-bikers.js)
    if (v.weaveT > 0 && !ai.arrived) v.steer = clamp(v.steer + Math.sin(G.t * 5.5 + v.weaveP) * 0.32, -1, 1);
    if (T !== ai.T && ai.arrived) { ai.arrived = false; ai.via.shift(); ai.cpts = null; ai.pathT = 0; }
  }
  else aiRoute(v, dt);
}

/* ---------------- the player ---------------- */
function playerUpdate(dt) {
  const c = readControls();
  clDrunkCtl(c);   // drunk: wobbly walking and steering (6zk-hangout.js)
  if (P.hurtT > 0) P.hurtT -= dt;
  if (G.over) { if (P.car) { P.car.throttle = 0; P.car.hb = true; P.car.hornOn = false; } return; }
  if (CLP.sit && !P.car) { clSitUpdate(dt, c); return; }   // sitting at a quán nhậu, or inside singing / dancing
  const v = P.car;
  if (v && P.pass) {
    // riding as a passenger (6m-doors.js): a teammate drives, the player can still shoot
    P.boostOn = false; P.x = v.x; P.y = v.y; P.a = v.a; P.vx = v.vx; P.vy = v.vy;
  } else if (v) {
    if (c.joy) joyDrive3(v, c, dt);
    else {
      // keys are on/off: ease the wheel in (about 0.2 s) and back to centre a little faster,
      // so the car does not twitch at speed
      v.throttle = c.thr;
      // the touch pad: a little less lock at speed, so holding TRÁI/PHẢI does not throw the car around
      const want = c.tsteer ? c.steer * (1 - 0.35 * clamp((Math.abs(v.vf) - 140) / 360, 0, 1)) : c.steer;
      const k = (want === 0 || want * v.steer < 0 ? 9 : 5.5) * dt;
      v.steer += clamp(want - v.steer, -k, k);
    }
    v.hb = c.hb; v.hornOn = c.horn; LAMPK.flash = c.flash;
    if (G.mission && (G.mission.stage === 'count' || G.mission.stage === 'lobby')) { v.throttle = 0; v.hb = true; }
    // nitro: hold Shift (or NITRO) with the gas on; it refills slowly, faster while drifting
    v.boost = !!c.boost && v.throttle > 0.2 && P.nitro > 0.02 && !v.dead;
    if (v.boost) {
      P.nitro = Math.max(0, P.nitro - dt / (3.2 * skK('nitro') * (1 + 0.4 * ((v.tune && v.tune.nitro) || 0))));
      const ca = Math.cos(v.a), sa = Math.sin(v.a), bx = v.x - ca * v.d.L * 0.5, by = v.y - sa * v.d.L * 0.5;
      for (let i = 0; i < 2; i++) addPart('flame', bx + rr(-1.5, 1.5), by + rr(-1.5, 1.5), v.vx - ca * rr(60, 110), v.vy - sa * rr(60, 110), rr(0.1, 0.18), rr(1.8, 2.8));
      if (!P.boostOn) camShake(3);
    } else P.nitro = Math.min(1, P.nitro + dt * (v.slip > 90 && v.speed > 150 ? 0.22 : 0.06) * skK('nitro') * (1 + 0.35 * ((v.tune && v.tune.nitro) || 0)));
    P.boostOn = v.boost;
    exhaustFx(v, dt);
    P.x = v.x; P.y = v.y; P.a = v.a; P.vx = v.vx; P.vy = v.vy;
    lxTick();
  } else if (P.jack) { jackUpdate(dt); P.aiming = false; P.gunUp = 0; return; }
  else if (P.board) { boardUpdate(dt); P.aiming = false; P.gunUp = 0; return; }
  else if (P.alight) { alightUpdate(dt); P.aiming = false; P.gunUp = 0; return; }
  else { playerFoot(dt, c); lxTick(); }
  combatUpdate(dt, c);
}
// 3D touch stick (tuned on a big phone held sideways):
// - left/right steers: small dead zone, soft near the centre, full lock a bit before the edge,
//   less lock at high speed, and the wheel eases toward the stick so a thumb twitch does not jerk the car
// - gas anywhere in the top and side part of the circle (steering hard keeps the gas on);
//   pull down to brake, then reverse
function joyDrive3(v, c, dt) {
  const R = c.jr || 56, sx = clamp(c.sjx / R, -1, 1), sy = clamp(-c.sjy / R, -1, 1), mag = Math.min(1, Math.hypot(sx, sy));
  const ax = Math.max(0, Math.abs(sx) - 0.1) / 0.76;
  let st = Math.sign(sx) * Math.min(1, ax * (0.4 + 0.6 * ax));
  st *= 1 - 0.38 * clamp((Math.abs(v.vf || 0) - 140) / 360, 0, 1);
  const k = (st === 0 || st * v.steer < 0 ? 11 : 7) * (dt || 1 / 60);
  v.steer += clamp(st - v.steer, -k, k);
  const push = Math.min(1, Math.max(0, mag - 0.15) / 0.6);
  v.throttle = push === 0 ? 0 : sy < -0.42 * mag ? -push : push;
}
function joyDrive(v, jx, jy, mag, dt) {
  const vf = v.vf;
  if (mag < 0.18) { v.steer = 0; v.throttle = Math.abs(vf) > 30 ? (vf > 0 ? -0.25 : 0.25) : 0; v.joyStuck = 0; return; }
  const desired = Math.atan2(jy, jx), diff = wrapAng(desired - v.a), ad = Math.abs(diff);
  if (v.joyRev > 0) { v.joyRev -= dt; v.throttle = -0.85; v.steer = -clamp(diff * 2.5, -1, 1); return; }
  if (ad < 1.75) { v.steer = clamp(diff * 2.3, -1, 1); v.throttle = mag * (ad > 1.1 ? 0.55 : 1); }
  else if (vf > 70) { v.throttle = -1; v.steer = Math.sign(diff); }
  else { v.throttle = 0.65 * mag; v.steer = Math.sign(diff); }
  if (v.throttle > 0.3 && Math.abs(vf) < 14) v.joyStuck += dt; else v.joyStuck = Math.max(0, v.joyStuck - dt);
  if (v.joyStuck > 0.35) { v.joyRev = 0.75; v.joyStuck = 0; }
}
function playerFoot(dt, c) {
  const ox = P.x, oy = P.y;
  jumpStep(dt, c);   // jumping, vaulting over a car (1m-tocdo.js)
  // leaning (Num8/5 forward/back, Num4/6 sideways) and glancing aside (Q/E): eased so they look smooth
  const kl = 1 - Math.exp(-dt * 10);
  P.leanP += ((c.leanF ? 0.32 : c.leanB ? -0.22 : 0) - P.leanP) * kl;
  P.leanR += ((c.leanR ? 0.26 : c.leanL ? -0.26 : 0) - P.leanR) * kl;
  CAM.glance = c.lookL ? -1 : c.lookR ? 1 : 0;
  // with the gun up, Num4/6 turn the view (and so the crosshair) like a turret
  if (P.aiming && (c.leanL || c.leanR)) camLook((c.leanR ? 1 : -1) * 1.6 * dt, 0);
  P.jumpHeld = c.jump;
  if (P.downT > 0) { P.downT -= dt; const f = Math.exp(-4 * dt); P.vx *= f; P.vy *= f; P.x += P.vx * dt; P.y += P.vy * dt; if (LEO.on) leoMove(ox, oy); else footCollide(); return; }
  let mx = 0, my = 0, run = false;
  if (c.joy) { if (c.mag > 0.12) { const l = Math.hypot(c.jx, c.jy) || 1; mx = c.jx / l * c.mag; my = c.jy / l * c.mag; run = c.mag > 0.9; } }
  else { mx = c.mx; my = c.my; const l = Math.hypot(mx, my); if (l > 0) { mx /= l; my /= l; } run = c.sprint; }
  if (P.cover && coverMove(dt, mx, my, run, c.jump, c.fire)) return;   // hugging a wall or a car (6p-cover.js)
  if (run && P.crouch && Math.hypot(mx, my) > 0) P.crouch = false;
  if (P.vault || LEO.cl) return;
  const mag = Math.hypot(mx, my), spd = moveGoal(c, mag, run) / (mag || 1);
  moveStep(mx * spd, my * spd, dt);
  P.x += P.vx * dt; P.y += P.vy * dt;
  const sp = Math.hypot(P.vx, P.vy);
  // first person (CAM.mode 3): the character faces where the view looks, even walking sideways
  if (CAM.mode === 3) P.a = CAM.yaw; else if (sp > 3 && P.z <= 0) P.a += wrapAng(Math.atan2(P.vy, P.vx) - P.a) * Math.min(1, 14 * dt);
  P.phase += sp * dt * 0.17;
  if (LEO.on) leoMove(ox, oy); else footCollide();   // on the roofs (6zzv-leotreo.js)
}
function footCollide() {
  pedCollideStatic(P, 7);
  for (let k = 0; k < vehicles.length; k++) {
    const v = vehicles[k], R = v.d.L / 2 + 9, dx = P.x - v.x, dy = P.y - v.y;
    if (dx * dx + dy * dy > R * R || !sameLevel(P, v)) continue;
    const ca = Math.cos(v.a), sa = Math.sin(v.a), rs = v.circles.r + 7;
    for (const o of v.circles.offs) {
      const cx = v.x + ca * o, cy = v.y + sa * o, ddx = P.x - cx, ddy = P.y - cy, d2 = ddx * ddx + ddy * ddy;
      if (d2 >= rs * rs) continue;
      const d = Math.sqrt(d2) || 0.01, nx = ddx / d, ny = ddy / d, vn = v.vx * nx + v.vy * ny;
      if (P.z > 9 || P.vault) break;
      if (vn > 110 && P.downT <= 0) {
        if (FIGHTPHYS.on) { const h = fpCarHit(P, v, nx, ny); FP_NOPUSH = true; try { hurtPlayer(h.dmg * 0.5); } finally { FP_NOPUSH = false; } knockPlayer(h.nx, h.ny, h.u); P.downT = clamp(0.8 + h.u / 110, 1.2, 3.5); P.fpSlide = true; P.fpSv = null; }
        else { hurtPlayer((vn - 90) * 0.2); knockPlayer(nx, ny, 0, v); }
        sfxThud(P.x, P.y);
      }
      P.x += nx * (rs - d); P.y += ny * (rs - d);
      break;
    }
  }
}
function knockPlayer(nx, ny, force, v) {
  P.downT = 1.2;
  if (v) { P.vx = v.vx * 0.8 + nx * 60; P.vy = v.vy * 0.8 + ny * 60; } else { P.vx = nx * force; P.vy = ny * force; }
  missionImpact(95);
}
function puffLand(x, y) { for (let k = 0; k < 3; k++) addPart('puff', x, y, rr(-30, 30), rr(-30, 30), rr(0.2, 0.35), rr(2, 3), { c: '#cfc8b8' }); }
// exhaust ("pô độ"): a puff of smoke when flooring it from slow; pops and bangs only when the throttle
// is let go: at high revs (a bang, then a crackle of smaller pops), and as the revs fall after each
// blip of the engine on getting in (startupRev in 4-ui.js). Each pop throws flame and sparks. For the player's
// car (every kind but the bus) and for tuned cars driven by the AI: gang cars (v.tuned) and sports
// cars (vehiclesAfter calls this for those near the camera). The growl itself: audioUpdate.
// POPS.on: the PÔ NỔ button in the pause menu (saved as pkn-pops) turns every pop and bang off.
// The player's car keeps popping on and off after the throttle is let go (v.over), until it stops
// or the throttle goes back down: a crackle every 0.2-0.7 s, now and then a bang, fewer as it slows.
const POPS = { on: true, n: 0 };
try { if (localStorage.getItem('pkn-pops') === 'off') POPS.on = false; } catch (e) { /* storage unavailable */ }
function isTuned(v) { return v.driver === 'player' || !!v.tuned || v.type === 'sport'; }
function gearOf(r) { let g = 0; while (g < 4 && r >= GEARS[g + 1]) g++; return g; }
function exhaustFx(v, dt) {
  if (v.dead || v.type === 'bus' || v.boat) return;
  const thr = Math.max(0, v.throttle), prev = v.thrPrev || 0, ca = Math.cos(v.a), sa = Math.sin(v.a), me = v.driver === 'player';
  const moto = v.type === 'moto', back = v.d.L * 0.5 + (moto ? -1 : 1), bx = v.x - ca * back, by = v.y - sa * back;
  const see = me || inView(v.x, v.y, 40), sporty = moto || v.type === 'sport' || !!v.tuned, r = Math.abs(v.vf) / v.d.max;
  v.thrPrev = thr;
  if (see && thr > 0.6 && Math.abs(v.vf) < 120 && Math.random() < dt * 9) addPart('smoke', bx, by, v.vx * 0.3 - ca * 25 + rr(-6, 6), v.vy * 0.3 - sa * 25 + rr(-6, 6), rr(0.6, 1.1), rr(2.5, 4), { g: rr(150, 185), grow: 9, h: rr(2.5, 3.5), vh: rr(5, 9) });
  if (!POPS.on) { v.pops = null; v.over = false; return; }
  if (v.popCD > 0) v.popCD -= dt;
  const ready = !(v.popCD > 0), loud = me || v.tuned;
  // lift off at high revs: bang + crackle (gang cars and the player's car pop most)
  if (ready && prev > 0.7 && thr < 0.15 && r > (me ? (sporty ? 0.32 : 0.45) : 0.3) && Math.random() < (loud ? (sporty ? 0.9 : 0.6) : 0.3)) {
    v.popCD = me ? 0.5 : loud ? rr(1.6, 4) : rr(4, 9);
    queuePops(v, sporty ? 3 + Math.floor(Math.random() * 5) : 2 + Math.floor(Math.random() * 2), true);
    if (me) { v.over = true; v.overT = rr(0.5, 0.8); }
  }
  // the player's car: off the throttle it keeps popping on and off until it has stopped
  if (me) {
    const sp = Math.abs(v.vf);
    if (thr > 0.15 || sp < 6 || v.wreck) v.over = false;
    else if (!v.over && prev > 0.4 && thr < 0.15 && sp > 40) { v.over = true; v.overT = rr(0.15, 0.35); }
    if (v.over && !(v.pops && v.pops.length)) {
      v.overT -= dt;
      if (v.overT <= 0) {
        const k = Math.min(1, sp / (v.d.max * 0.6));          // fewer and smaller pops as it slows
        if (Math.random() < 0.18 + k * 0.3) queuePops(v, 1 + Math.floor(Math.random() * 3), true, 0.01, pickOne(['single', 'lazy', 'whoosh', 'bumbum']));
        else queuePops(v, 2 + Math.floor(Math.random() * (2 + k * 4)), false, 0.01);
        v.overT = rr(0.22, 0.5) + (1 - k) * rr(0.2, 0.6);
        POPS.n++;
      }
    }
  }
  if (v.pops && v.pops.length && G.t >= v.pops[0].t) { const p = v.pops.shift(); popFx(v, bx, by, ca, sa, p.big, see, p.kind); }
}
// lift-off patterns, one picked at random each time (so it never sounds the same twice in a row):
//  bumbum  two big booms, then crackle        single  one huge boom with a long flame
//  triple  three booms in a row               machine a fast "pa-pa-pa-pa" burst ending in a crack
//  crackle a long irregular crackle           lazy    boom ... pause ... a deep thud
//  whoosh  a fireball, then gurgling pops
const POP_PATTERNS = ['bumbum', 'single', 'triple', 'machine', 'crackle', 'lazy', 'whoosh'];
const BANG_KINDS = ['boom', 'crack', 'thud', 'double'];
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function queuePops(v, n, bang, delay, pat) { if (enOf(v).nopop) return;
  v.pops = v.pops || []; let t = G.t + (delay || rr(0.02, 0.08));
  const add = (big, kind, gap) => { v.pops.push({ t, big, kind }); t += gap; };
  const crackle = (m, kinds) => { for (let k = 0; k < m; k++) add(false, pickOne(kinds || ['snap', 'snap', 'gurgle', 'mid']), rr(0.05, 0.17)); };
  if (!bang) { crackle(n); return; }
  pat = pat || pickOne(POP_PATTERNS); v.popPat = pat;
  switch (pat) {
    case 'single': add(true, 'flame', rr(0.35, 0.5)); crackle(Math.max(0, n - 2), ['gurgle', 'snap']); break;
    case 'triple': for (let k = 0; k < 3; k++) add(true, pickOne(BANG_KINDS), rr(0.12, 0.2)); crackle(Math.max(0, n - 3)); break;
    case 'machine': { const m = n + 4 + Math.floor(Math.random() * 5); for (let k = 0; k < m; k++) add(false, 'rapid', rr(0.035, 0.06)); t += 0.05; add(true, 'crack', 0.1); break; }
    case 'crackle': add(false, 'mid', rr(0.08, 0.14)); for (let k = 0; k < n + 5; k++) add(false, pickOne(['snap', 'snap', 'gurgle', 'rapid', 'mid']), Math.random() < 0.25 ? rr(0.18, 0.32) : rr(0.04, 0.12)); break;
    case 'lazy': add(true, 'boom', rr(0.45, 0.7)); add(true, 'thud', rr(0.15, 0.25)); crackle(Math.max(0, n - 2), ['gurgle']); break;
    case 'whoosh': add(true, 'flame', rr(0.22, 0.32)); crackle(2 + Math.floor(Math.random() * 3), ['gurgle', 'gurgle', 'snap']); break;
    default: add(true, pickOne(BANG_KINDS), rr(0.15, 0.24)); add(true, pickOne(BANG_KINDS), rr(0.15, 0.24)); crackle(Math.max(0, n - 2));
  }
}
// how each kind looks: [flames, flame size, sparks, spark size]
const POP_LOOK = { boom: [4, 1, 20, 1], crack: [3, 0.9, 26, 1.1], thud: [3, 1.15, 10, 0.9], double: [5, 1.1, 24, 1.05], flame: [9, 1.6, 18, 1], snap: [2, 1, 9, 1], rapid: [1, 0.8, 5, 0.85], gurgle: [2, 1.1, 6, 0.9], mid: [3, 1.1, 14, 1] };
function popFx(v, bx, by, ca, sa, big, see, kind) {
  kind = kind || (big ? 'boom' : 'snap'); const L = POP_LOOK[kind] || POP_LOOK.boom;
  if (see) {
    const h = v.type === 'moto' ? 3.2 : 2.6;   // the pipe's height
    for (let k = 0; k < L[0]; k++) { const fl = kind === 'flame' ? rr(0.5, 1.6) : 1; addPart('fire', bx + rr(-0.8, 0.8), by + rr(-0.8, 0.8), v.vx - ca * rr(40, 90) * fl, v.vy - sa * rr(40, 90) * fl, rr(0.06, big ? 0.16 : 0.1) * (kind === 'flame' ? 2 : 1), (big ? rr(2.4, 3.8) : rr(1.5, 2.4)) * L[1], { h, vh: 3 }); }
    // big, bright sparks thrown out behind the pipe (sz = drawn size, shrinks as they cool)
    for (let k = 0; k < L[2]; k++) { const an = v.a + Math.PI + rr(-0.5, 0.5), sp = rr(120, big ? 380 : 260); addPart('spark', bx, by, v.vx + Math.cos(an) * sp, v.vy + Math.sin(an) * sp, rr(0.2, big ? 0.5 : 0.36), 1, { h: h + rr(-0.3, 0.5), vh: rr(8, 42), sz: (big ? rr(4.5, 7) : rr(3.5, 5.2)) * L[3] }); }
    addPart('glow', bx - ca * 3, by - sa * 3, v.vx * 0.5, v.vy * 0.5, big ? 0.14 : 0.08, (big ? 30 : 16) * (kind === 'flame' ? 1.5 : 1));
  }
  if (big) { sfxBackfire(bx, by, kind); if (v === P.car) camShake(kind === 'thud' || kind === 'flame' ? 2.8 : 2.2); } else sfxPop(bx, by, kind);
  G.pops = (G.pops || 0) + 1;   // counted for the tests
}
// Full health and core balance values live in 0-config.js.
// from: the world angle the hit came from (for the red marker on the screen edge), if known
function hurtPlayer(d, from) {
  if (G.over || !P.active || CHEAT.god || KARA.on || CUT.on) return;
  if (G.t < TNP.sh) { floatText(P.x, P.y - 14, 'KIM LIÊN HỘ THỂ', '#ffe08a'); return; } if (TNP.on && TNP.bao.includes('kinh')) d *= 0.67;
  if (CLP.sit && !CLP.sit.tr) clStand();
  d = coverDamage(d, from) * skK('da');   // behind cover (6p-cover.js)
  if (P.armor > 0) { const a = Math.min(P.armor, d * 0.7); P.armor -= a; d -= a; }
  P.hp -= d; P.hurtT = 0.5; P.hitAt = G.t; flashRed();
  if (d > 4) voxHurt(P, P.hp <= 0 ? 'down' : 'hit', 'M');
  hurtFx(d, from);
  if (MELEE_NOW && from !== undefined && P.hp > 0) fpHitPlayer(-Math.cos(from), -Math.sin(from));   // the blow pushes (6zi-fightphys.js)
  if (P.hp <= 0) { P.hp = 0; wasted(); }
}
function canEnter(v) {
  if (v.ghost || v.upside || v.flip) return false;
  if (v.wreck || (v.dead && v.type !== 'moto') || v.role === 'racer' || v.role === 'target') return false;
  if (v.type === 'moto' && v.dead) return false;
  return v.speed < 130;
}
function nearestEnterable() {
  let best = null, bd = 1e9;
  const atBen = P.x>=2706 && P.x<=3014 && P.y>=3586 && P.y<=3894;
  for (const v of vehicles) {
    if (!canEnter(v)) continue;
    let d = dist(P.x,P.y,v.x,v.y)-v.d.L*0.5;
    if (!(d<34)) continue;
    if (atBen) {
      // Parallel bays: the next SUV's nose can be longer than our hatch.
      // Rank by the nearest point on each oriented body, keeping the reach.
      const c=Math.cos(v.a), s=Math.sin(v.a), dx=P.x-v.x, dy=P.y-v.y;
      const u=Math.max(0,Math.abs(dx*c+dy*s)-v.d.L*0.5);
      const w=Math.max(0,Math.abs(dy*c-dx*s)-v.d.W*0.5);
      d=u*u+w*w;
    }
    if (d<bd) { bd=d; best=v; }
  }
  return best;
}
function tryAction() {
  if (!P.active || G.over || G.state !== 'play') return;
  if (P.car) { if (G.mission && (G.mission.stage === 'count' || G.mission.stage === 'lobby')) return; if (P.pass) passOut(); else if (P.car.boat) boatLeave(); else exitCar(false); return; }
  if (P.downT > 0 || LEO.on) return;
  if (P.jack || P.board || P.alight) return;
  if (taxiBoard()) return;
  // an empty car: walk to its door, it opens, step in (6m-doors.js); a scooter: straight on
  const v = nearestEnterable(); if (v) { if (v.driver === 'ai') startJack(v); else if (lxCan(v) && !v.dead && v.speed < 40) startBoard(v, !G.mission && hasDoors(v) && canPass(v) && !!passMate(v)); else enterCar(v); }   // with a teammate: they drive, the player sits beside (6m-doors.js)
}
// carjacking, getting in and out: 6zzg-lenxe.js
// Ctrl: sit down / stand up (a toggle, so Ctrl is never held while W is pressed: Ctrl+W closes the tab)
// Ctrl / NÚP: next to a wall or a parked car it is taking cover (6p-cover.js), elsewhere just crouching
function toggleCrouch() { if (P.car || P.downT > 0 || P.jack || P.z > 0 || leoDown() || LEO.cl) return; if (P.cover) { coverLeave(); return; } if (!P.crouch && coverTry()) return; P.crouch = !P.crouch; }
function enterCar(v, jacked) {
  if (v.gangPatrol !== undefined) gangCarJacked(v);
  if (v.driver === 'ai') {
    const cop = v.role === 'police';
    ejectDriver(v, true);
    crime(cop ? 'stealpolice' : 'carjack');
    toast(cop ? 'Cướp xe cảnh sát! Liều thật đấy.' : 'Cướp xe thành công');
  } else if (v.type === 'police' && !jacked) crime('stealpolice');
  if (v.spot) { v.spot.v = null; v.spot.cool = 90; v.spot = null; }
  v.driver = 'player'; v.ai = null; v.role = 'player'; v.sleep = false; v.siren = false; v.restT = 0;
  startupRev(v);   // the engine blipped twice, with pops (4-ui.js)
  P.car = v; P.lastCar = v; P.vx = P.vy = 0; P.downT = 0; P.alight = P.sc = null; P.helmOn = v.type === 'moto' && !P._bare;   // the helmet (6zzg-lenxe.js)
  sfxDoor();
  if (!v.boat && tipLeft('car', 5)) tipUse('car');   // after a few cars the player knows how to get in
  if (G.tut === 1) { G.tut = 2; G.tutT = 10; tipToast('drive', IN.touch ? 'Đẩy cần lái lên để chạy, nghiêng để rẽ, giữ DRIFT để ôm cua' : 'W A S D để lái, Space để drift ôm cua, chuột để nhìn quanh', 4); tipToast('map', IN.touch ? 'Chạm bản đồ nhỏ để tìm người giao việc' : 'Nhấn M mở bản đồ, tìm người giao việc', 4); }
}
function exitCar(forced) {
  const v = P.car; if (!v) return;
  if (v.benOrbit) v.benOrbit=null;
  const sp = v.speed, wasPass = P.pass;
  if (wasPass) { P.pass = false; PASS.m = null; PASS.stop = ''; v.keep = false; v.ai = null; }
  v.driver = null; v.throttle = 0; v.steer = 0; v.hb = false; v.hornOn = false; v.boost = false; v.role = 'loose'; P.boostOn = false;
  P.car = null; P.z = 0; P.vz = 0; P.vault = null; P.preT = P.landT = 0;
  if (v.passenger && (v.passenger.me || v.passenger.mate)) v.passenger = null;   // the player on the back (6m-doors.js) / a teammate on the back: no stranger appears
  if (v.passenger && !(G.mission && G.mission.bc && G.mission.bc.wait === v)) { const pp = spawnPedFree(v.x - Math.sin(v.a) * 14, v.y + Math.cos(v.a) * 14); pp.look = v.passenger.look || pp.look; if (sp > 120) knockPed(pp, v, -Math.sin(v.a), Math.cos(v.a)); v.passenger = null; missionPassengerLost(); }
  // out of the driver's side (left), or the passenger's side after riding
  const ca = Math.cos(v.a), sa = Math.sin(v.a), side = (v.d.W / 2 + 10) * (wasPass ? -1 : 1);
  let x = v.x + sa * side, y = v.y - ca * side;
  if (solidAt(x, y) || circAt(x, y, 6)) { x = v.x - sa * side; y = v.y + ca * side; }
  if (solidAt(x, y)) { x = v.x - ca * (v.d.L / 2 + 10); y = v.y - sa * (v.d.L / 2 + 10); }
  if (lxBus(v) && !wasPass) { const q = doorSpot(v, 3, 6); if (!solidAt(q.x, q.y)) { x = q.x; y = q.y; } }
  if (v.boat) { const s = boatOut(v); x = s.x; y = s.y; v.vx *= 0.2; v.vy *= 0.2; }   // ashore (6zz-thuyen.js)
  P.x = x; P.y = y; P.a = v.a; P.vx = v.vx * 0.6; P.vy = v.vy * 0.6;
  if (sp > 140 && !forced) { P.downT = 1.1; hurtPlayer((sp - 140) * 0.1); }
  else if (!forced && sp < 60 && lxCan(v)) startAlight(v, x, y);   // the door opens, step out (6zzg-lenxe.js)
  if (!forced && v.type !== 'moto') sfxDoor();
}
function throwOffBike(v, impact, car) {
  if (P.car !== v) return;
  let a = Math.atan2(v.vy, v.vx), sp = Math.hypot(v.vx, v.vy) + 60;
  if (FIGHTPHYS.on) {   // Newton 1: the rider keeps going (6zi-fightphys.js); a car's hit on top
    let vx = Math.cos(v.a) * v.speed, vy = Math.sin(v.a) * v.speed, dmg = 0;   // into a wall: on at the bike's speed (it will hit the wall itself)
    if (car) { const T = fpMotoFly(v, car); vx = T.ux * T.F; vy = T.uy * T.F; dmg = T.dmg; }
    exitCar(true); const u = fpThrown(P, vx, vy); P.downT = clamp(0.8 + u / 110, 1.2, 3.5);
    if (dmg) { FP_NOPUSH = true; try { hurtPlayer(dmg * 0.5 * helmK()); } finally { FP_NOPUSH = false; } }
    if (car) { v.fallen = true; if (typeof CARSHOT !== 'undefined') CARSHOT.fallen.push(v); }
    toast(P.helmOn ? 'Văng khỏi xe máy! May có mũ bảo hiểm.' : 'Văng khỏi xe máy! Không đội mũ, đau điếng.'); return;
  }
  if (car) { const T = motoFly(v, car, impact); a = Math.atan2(T.uy, T.ux); sp = Math.max(sp * 0.6, T.F); }
  exitCar(true);
  P.vx = Math.cos(a) * sp * 0.9; P.vy = Math.sin(a) * sp * 0.9; P.downT = 1.4;
  hurtPlayer(clamp((impact - 160) * 0.12, 4, 40) * helmK());
  if (car) { v.fallen = true; if (typeof CARSHOT !== 'undefined') CARSHOT.fallen.push(v); }
  toast('Văng khỏi xe máy!');
}
// a car hits a motorbike (onVehicleImpact): the rider (and the one behind) fly off away from the car,
// carried on by its speed, land and slide; the bike falls over on its side (v.fallen, 6za-carshot.js)
// until someone rides it again. NPC riders, Trẻ Trâu (they go down for a moment, e.knockT, then get
// angry at the player if the player drove the car), the player too (impact > MOTO_THROW).
const MOTO_THROW = 120, MOTO_THROW_CAR = 110;
function motoFly(v, car, impact) {
  let nx = v.x - car.x, ny = v.y - car.y; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
  const f = clamp(impact * 0.8, 120, 360), fx = nx * f + car.vx * 0.5, fy = ny * f + car.vy * 0.5, fl = Math.hypot(fx, fy) || 1;
  return { ux: fx / fl, uy: fy / fl, F: Math.min(420, fl) };
}
function motoThrow(v, car, impact) {
  // only when the car itself drives into the bike (not a bike running into a parked or slow car)
  { const nx = v.x - car.x, ny = v.y - car.y, d = Math.hypot(nx, ny) || 1; if ((car.vx * nx + car.vy * ny) / d < MOTO_THROW_CAR) return; }
  if (v.driver === 'player') return throwOffBike(v, impact, car);
  if (v.fallen || v.csgt || v.role === 'csgt' || v.ghost) return;
  const phys = FIGHTPHYS.on, T = phys ? fpMotoFly(v, car) : motoFly(v, car, impact), { ux, uy, F } = T;   // 6zi-fightphys.js
  if (v.biker) {
    const riders = v.riders.slice(), c = v.biker.crew; if (!riders.length) return;
    bikerOff(v, 0);
    riders.forEach((e, k) => {
      const s = k ? 0.8 : 1, sx = k ? -uy * 0.3 : 0, sy = k ? ux * 0.3 : 0;
      e.x = v.x + ux * 6; e.y = v.y + uy * 6;
      if (phys) {
        FP_NOPUSH = true; try { hurtAlly(e, T.dmg * s * s, ux, uy); } finally { FP_NOPUSH = false; }
        fpThrown(e, (ux + sx) * F * s, (uy + sy) * F * s); if (e.state !== 'down') { e.knockT = clamp(0.8 + F / 90, 1.2, 5); voxHurt(e, 'car'); }
        return;
      }
      hurtAlly(e, e.max * clamp(impact / 900, 0.12, 0.45), ux, uy);
      e.vx = (ux + sx) * F * s; e.vy = (uy + sy) * F * s;
      if (e.state !== 'down') { e.knockT = rr(1.6, 2.4); voxHurt(e, 'car'); }
    });
    if (car.driver === 'player' && c && !v.biker.escort && typeof gangProvoke === 'function') gangProvoke(c);
  } else if (v.driver === 'ai' && v.role !== 'police') {
    const pass = v.passenger, look = typeof carShotLook === 'function' ? carShotLook(v) : null, p = ejectDriver(v, true);
    if (!p) return;
    if (look) p.look = look;
    knockPed(p, null, ux, uy, F); p.downT = rr(2.5, 4); p.emoT = 0; pedFeel(p, 'scared', 6, 'hit'); voxHurt(p, 'car', 'M');
    if (pass) { const pp = spawnPedFree(v.x, v.y); pp.look = pass.look || pp.look; v.passenger = null; knockPed(pp, null, ux * 0.9 - uy * 0.3, uy * 0.9 + ux * 0.3, F * 0.85); pp.downT = rr(2.5, 4); if (phys) fpThrown(pp, pp.vx, pp.vy); }
    if (phys) { p.x = v.x + ux * 6; p.y = v.y + uy * 6; fpThrown(p, ux * F, uy * F); p.downT = clamp(2 + F / 60, 3.5, 9); }
  } else return;
  v.fallen = true; v.throttle = 0; if (!phys) { v.vx = v.vx * 0.5 + ux * F * 0.25; v.vy = v.vy * 0.5 + uy * F * 0.25; }
  if (typeof CARSHOT !== 'undefined') CARSHOT.fallen.push(v);
  sfxThud(v.x, v.y);
  if (car.driver === 'player') { crime('hitped'); missionImpact(70); }
  G.motoThrows = (G.motoThrows || 0) + 1;
}

/* ---------------- wanted level ---------------- */
function policeWitness(x, y, range) {
  for (const v of vehicles) { if (v.role !== 'police' || v.driver !== 'ai' || v.dead) continue; if (dist(v.x, v.y, x, y) < range && hasLOS(v.x, v.y, x, y)) return true; }
  for (const o of cops) if (o.state !== 'down' && dist(o.x, o.y, x, y) < range && hasLOS(o.x, o.y, x, y)) return true;
  return false;
}
// a crime: the police add heat and the stars follow it (6o-wanted.js). Only what someone in uniform
// sees counts (or anything at all while they are on the player's tail); the rest people may call in.
const CRIME_R = { carjack: 480, hitped: 480, gunfire: 520, punch: 300, shootped: 520, shootgang: 520 };
const CRIME_CD = { hitped: 2.5, rampolice: 3, gunfire: 2, punch: 2.5, shootped: 2.5, shootgang: 2.5, shootpolice: 4 };
const CRIME_CAP = { punch: 1, gunfire: 2, carjack: 2, hitped: 3 };
const CRIME_MIN = { stealpolice: 2, shootpolice: 2, killcop: 2, killpolice: 2 };
function crime(kind) {
  if (GTH.R && (kind === 'gunfire' || kind === 'shootgang') && dist2(P.x, P.y, GTH.R.x, GTH.R.y) < 700 * 700) return;   // in the middle of a raid of the two worlds nobody counts his shots
  xomCrime(kind);   // the neighbours remember (6zzz3-xomlang.js)
  if (!P.active || G.over || ZG.on || HORDE.on) return;
  tinCrime(kind);   // somebody posts it (6zz2b-bangtin.js)
  if (nnCrime(kind)) return;   // the army's task (6zx-nhapngu.js)
  if (kqCrime(kind)) return;   // at the targets of the army's range (6zv-quandoi.js)
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y, R = CRIME_R[kind];
  const cd = WANTED.cd || (WANTED.cd = {});
  if (CRIME_CD[kind] && cd[kind] > G.t) return;
  const seen = !R || (G.stars > 0 && G.seenT < 1.5) || policeWitness(px, py, R);
  if (!seen) { wantedWitnessCall(kind, px, py); return; }
  if (CRIME_CD[kind]) cd[kind] = G.t + CRIME_CD[kind];
  addHeat(kind, CRIME_MIN[kind] || 1, CRIME_CAP[kind]);
}
function setStars(s) {
  s = clamp(CHEAT.ghost ? 0 : s, 0, 5);
  if (s > G.stars) { wantedSeen(); sfxWanted(); for (const v of vehicles) if (v.role === 'police' && v.driver === 'ai' && v.ai && dist(v.x, v.y, P.x, P.y) < 1400) v.ai.chase = true; }
  if (s === 0) { for (const v of vehicles) if (v.role === 'police' && v.ai) v.ai.chase = false; G.bustT = 0; wantedReset(); }
  else WANTED.heat = clamp(WANTED.heat, WANTED_AT[s], s < 5 ? WANTED_AT[s + 1] - 1 : 900);
  G.stars = s;
}
// the police would rather take a criminal down than cuff them: only a 1-star suspect with no
// weapon in hand is arrested; anyone else gets shot at (see copUpdate)
function canBust() { return G.stars <= 1 && (!!P.car || P.weapon === 'fist'); }
function updateWanted(dt) {
  if (G.crimeCD > 0) G.crimeCD -= dt;
  wantedTick(dt);
  if (G.stars === 0 || G.over) { G.bustT = 0; return; }
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y;
  let seen = false, near = false;
  for (const v of vehicles) {
    if (v.role !== 'police' || v.driver !== 'ai' || v.dead || !v.ai) continue;
    const d = dist(v.x, v.y, px, py);
    if (!v.ai.chase) { if (d < 900) v.ai.chase = true; else continue; }
    // its own look at the player (ai.los points wherever the car is driving: a search point, maybe)
    v.ai.seeT = (v.ai.seeT || 0) - dt;
    if (v.ai.seeT <= 0) { v.ai.seeT = rr(0.25, 0.35); v.ai.see = d < 520 && hasLOS(v.x, v.y, px, py); }
    if (v.ai.see) seen = true;
    if (d < (P.car ? 78 : 62) && v.speed < 170) near = true;
  }
  for (const o of cops) {
    if (o.state === 'down') continue;
    const d = dist(o.x, o.y, px, py);
    if (o.los && d < 420) seen = true;
    if (!P.car && d < 30) near = true;
  }
  const h = G.heli; if (h && !h.leave && dist(h.sx, h.sy, px, py) < 150) seen = true;
  if (seen && !vkSmoked(P.x, P.y)) wantedSeen(); else G.seenT += dt;
  // out of sight: out of the search circle for a few seconds, or lying low inside it for long, and they give up
  const inR = dist(px, py, WANTED.lx, WANTED.ly) < wantedR();
  WANTED.outT = seen || inR ? 0 : (WANTED.outT || 0) + dt;
  if (WANTED.outT > 5 + G.stars * 1.5 || G.seenT > 18 + G.stars * 5) { setStars(0); WANTED.outT = 0; toast('Đã cắt đuôi cảnh sát'); sfxCash(); G.escapes = (G.escapes || 0) + 1; return; }
  const psp = P.car ? P.car.speed : Math.hypot(P.vx, P.vy);
  if (canBust() && near && psp < (P.car ? 38 : 70)) G.bustT += dt; else G.bustT = Math.max(0, G.bustT - dt * 1.5);
  if (G.bustT > (P.car ? 2.2 : 1.1)) busted();
}
function heliUpdate(dt) {
  if (G.stars >= 3 && !G.heli && !G.over) G.heli = { x: P.x + rr(-900, 900), y: P.y - 1000, vx: 0, vy: 0, sx: P.x + 220, sy: P.y + 220, rot: 0, leave: false };
  const h = G.heli; if (!h) return;
  h.leave = G.stars < 3 || !!G.over;
  const lk = !h.leave && wantedLook(h, h.sx, h.sy), fx = lk ? lk.x : P.x, fy = lk ? lk.y : P.y;
  const tx = h.leave ? h.x + 900 : fx + 40, ty = h.leave ? h.y - 900 : fy - 60;
  const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy) || 1, want = Math.min(300, d * 1.1), k = Math.min(1, dt * 1.4);
  h.vx += (dx / d * want - h.vx) * k; h.vy += (dy / d * want - h.vy) * k;
  h.x += h.vx * dt; h.y += h.vy * dt; h.rot += dt * 32;
  const sdx = fx - h.sx, sdy = fy - h.sy, sd = Math.hypot(sdx, sdy) || 1, ss = h.leave ? 0 : Math.min(sd * 2.4, 330);
  h.sx += sdx / sd * ss * dt; h.sy += sdy / sd * ss * dt;
  if (h.leave && dist(h.x, h.y, P.x, P.y) > 1900) G.heli = null;
}
function wasted() {
  if (G.over) return;
  G.over = 'wasted'; G.overT = 3.6; G.deathT = G.t;
  // going down: blood pooling under the body, the world muffled and slowed (the loop runs at 0.35 while
  // G.over), the camera circling slowly (updateCamera), a last heartbeat
  if (!P.car) deathFx(P.x, P.y, Math.cos(P.a + Math.PI), Math.sin(P.a + Math.PI));
  audioMuffle(true); sfxHeart(true);
  if (G.mission) endMission(false, '', 0, true);
  const by = NET.lastHitT && G.t - NET.lastHitT < 3 ? NET.lastHitBy : '';
  if (ZG.on) bigMsg('BỊ CẮN RỒI!', 'Gục ở đợt ' + Math.max(1, ZG.wave) + zevGoal() + '. Xe cấp cứu đang tới.', 'bad', 3.4);
  else bigMsg('TOANG!', (by ? by + ' đã hạ gục bạn. ' : 'Xe cấp cứu đang tới. ') + 'Viện phí trừ thẳng vào ví.', 'bad', 3.4);
  sfxFail(); document.getElementById('game').classList.add('gray');
}
function busted() {
  if (G.over) return;
  G.over = 'busted'; G.overT = 3.6;
  if (G.mission) endMission(false, '', 0, true);
  bigMsg('BỊ TÓM!', 'Nộp phạt rồi về đồn viết bản tường trình.', 'bad', 3.4);
  sfxFail(); document.getElementById('game').classList.add('gray');
}
function respawn() {
  if (ZG.on) zevEnd('dead');
  P.board = P.alight = null;
  const w = G.over === 'wasted';
  G.over = null; document.getElementById('game').classList.remove('gray'); audioMuffle(false); HURT.dirs.length = 0; HURT.splats.length = 0;
  const fee = Math.min(G.money, w ? 100000 : 150000); G.money -= fee;
  if (P.car) exitCar(true);
  const r = w ? RESPAWN.hospital : RESPAWN.police;
  P.x = r.x; P.y = r.y; P.a = r.a; P.aimYaw = r.a; P.vx = P.vy = 0; P.hp = PLAYER_HP; P.downT = 0; CAM.yaw = r.a; CAM.userT = 0;
  const hadGuns = hasWeapons(); resetWeapons();
  setStars(0); G.bustT = 0; G.seenT = 0;
  if (G.heli) G.heli.leave = true;
  cam.x = P.x; cam.y = P.y;
  toast(fee > 0 ? (w ? 'Viện phí ' : 'Tiền phạt ') + '-' + fmtMoney(fee) : (w ? 'Ví rỗng, bệnh viện cho nợ lần này' : 'Ví rỗng, cảnh sát cảnh cáo rồi thả'));
  if (hadGuns) toast(w ? 'Vũ khí rơi mất lúc bị hạ gục' : 'Vũ khí bị cảnh sát tịch thu');
  if (mates.length) { alliesRegroup(); toast('Đồng đội đã tìm tới chỗ anh'); }
  fadeFlash(); save();
}

/* ---------------- spawning ---------------- */
function anyVehicleNear(x, y, r) { for (const v of vehicles) if (dist2(x, y, v.x, v.y) < r * r) return true; return false; }
// no vans in ordinary traffic: the 16-seat van belongs to the gangs and the army (in their colours)
function randTrafficType() { if (SEASON_ON && schedMoto() > 0 && Math.random() < schedMoto()) return 'moto'; const t = Math.random(); return t < 0.46 ? 'moto' : t < 0.65 ? 'sedan' : t < 0.8 ? 'hatch' : t < 0.91 ? 'taxi' : t < 0.95 ? 'bus' : t < 0.975 ? 'sport' : 'police'; }
const onMainland = (x) => x < LAND.x1 + 250;
function landTrafficType() { if (SEASON_ON && schedMoto() > 0 && Math.random() < schedMoto()) return 'moto'; const t = Math.random(); return t < 0.5 ? 'moto' : t < 0.7 ? 'hatch' : t < 0.93 ? 'sedan' : t < 0.97 ? 'sport' : 'police'; }
// o (optional): { type, role, color } for a particular car, e.g. a gang's patrol car (6c-gangs.js)
function spawnTraffic(cx, cy, minD, maxD, allowView, o) {
  const land = onMainland(cx);
  for (let tries = 0; tries < (o ? 40 : 16); tries++) {
    // out on the mainland most cars come from its own (long) roads; a spot along the road is checked, not its middle
    const pool = cx > 10600 && tienFlat(cx, cy) && Math.random() < 0.95 ? TIEN.EDGES : ISLAND && REDGES.length && ringDist(cx, cy) < 900 && !inContent(cx, cy) && Math.random() < 0.85 ? REDGES : land && Math.random() < 0.85 ? LEDGES : inSouth(cx, cy, 700) && Math.random() < 0.85 ? SEDGES : inNorth(cx, cy, 700) && Math.random() < 0.85 ? NEDGES : MERGED && inMerge(cx, cy) && Math.random() < 0.7 ? MEDGES : MERGED && inBelt(cx, cy) && Math.random() < 0.85 ? BEDGES : edges, e = pool[Math.floor(Math.random() * pool.length)];
    if (e.noTraffic) continue;
    const u = e.land ? rr(0.06, 0.94) : rr(0.25, 0.7);
    const d = e.land ? dist(lerp(e.x0, e.x1, u), lerp(e.y0, e.y1, u), cx, cy) : dist((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, cx, cy);
    if (d < minD || d > maxD) continue;
    const fwd = Math.random() < 0.5, a = fwd ? e.a : e.b, b = fwd ? e.b : e.a, A = nodes[a], B = nodes[b];
    unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y;
    let type = o && o.type || (e.land ? landTrafficType() : randTrafficType()); if (type === 'bus' && e.bridge) type = 'sedan'; const nt = o ? null : newTraffic(type); if (nt) type = nt.type;
    let off = type === 'moto' ? rr(27, 37) : LANE; const ua = fwd ? u : 1 - u;
    if (e.town) off = Math.min(off, e.w - 12);
    const l4 = type === 'moto' || type === 'bus' ? 0 : Math.random() < 0.5 ? 1 + (VID >> 1) % 3 / 10 : 0, lo = laneOff(a, b, off, l4);
    const x = lerp(A.x, B.x, ua) - dy * lo, y = lerp(A.y, B.y, ua) + dx * lo;
    if (!allowView && inView(x, y, 90)) continue;
    if (anyVehicleNear(x, y, 75)) continue;
    const cop = !o && type === 'police';
    const v = makeVehicle(type, x, y, Math.atan2(dy, dx), { driver: 'ai', role: o ? o.role : cop ? 'police' : 'traffic', color: o ? o.color : nt ? nt.color : undefined, model: nt ? nt.model : !o && type === 'moto' ? nvMoto() : undefined, amb: !!(nt && nt.amb) });
    if (!o && type === 'moto') nvLoad(v);
    if (cop) makePoliceAI(v, a, b, false); else aiInitRoute(v, a, b, 'traffic');
    v.ai.l4 = l4; if (type === 'moto') v.ai.off = off; rebuildPts(v);
    const sp = v.ai.cruise * 0.85; v.vx = dx * sp; v.vy = dy * sp; v.vf = sp; v.speed = sp;
    return v;
  }
  return null;
}
function spawnCop(px, py) {
  for (let tries = 0; tries < 20; tries++) {
    const n = nodes[Math.floor(Math.random() * nodes.length)]; if (!n.nb.length) continue;
    const d = dist(n.x, n.y, px, py); if (d < 650 || d > 1250) continue;
    let best = n.nb[0], bd = 1e18; for (const nb of n.nb) { const dd = dist2(nodes[nb].x, nodes[nb].y, px, py); if (dd < bd) { bd = dd; best = nb; } }
    const B = nodes[best]; unitDir(n, B, _ud); const dx = _ud.x, dy = _ud.y;
    const x = n.x + dx * 90 - dy * LANE, y = n.y + dy * 90 + dx * LANE;
    if (inView(x, y, 60) || anyVehicleNear(x, y, 80)) continue;
    const v = makeVehicle('police', x, y, Math.atan2(dy, dx), { driver: 'ai', role: 'police' });
    makePoliceAI(v, n.id, best, true);
    v.vx = dx * 200; v.vy = dy * 200;
    return v;
  }
  return null;
}
function instantiateSpot(s) { s.v = makeVehicle(s.type, s.x, s.y, s.a, { sleep: true, role: 'parked', spot: s, color: s.color || undefined, amb: s.amb, model: s.model }); }
function spawnPedNear(cx, cy, minD, maxD, allowView) {
  for (let tries = 0; tries < 12; tries++) {
    const pool = onMainland(cx) && VILLAGE_REGIONS.length && Math.random() < 0.9 ? VILLAGE_REGIONS : inSouth(cx, cy, 700) && Math.random() < 0.9 ? SOUTH_REGIONS : inNorth(cx, cy, 700) && Math.random() < 0.9 ? NORTH_REGIONS : landRegions;
    const r = pool[Math.floor(Math.random() * pool.length)];
    if (dist(r.cx, r.cy, cx, cy) > maxD + 450) continue;
    const L = r.loop, t = Math.random() * 2 * (L.x1 - L.x0 + L.y1 - L.y0);
    loopPos(L, t, _lp);
    const d = dist(_lp.x, _lp.y, cx, cy); if (d < minD || d > maxD) continue;
    if (!allowView && inView(_lp.x, _lp.y, 40)) continue;
    const p = spawnPed(r, t);
    if (r.type === 'village') { p.look.hat = Math.random() < 0.7; p.spd = rr(10.5, 14.5) * (p.pace || 1); }   // villagers: conical hats, unhurried
    return p;
  }
  return null;
}
function removeVehicle(k) {
  const v = vehicles[k];
  if (v.spot) v.spot.v = null;
  if (P.lastCar === v) P.lastCar = null;
  if (G.attract === v) G.attract = null;
  vehicles.splice(k, 1);
}
function spawnerTick(boot) {
  const cx = cam.x, cy = cam.y;
  for (let k = vehicles.length - 1; k >= 0; k--) {
    const v = vehicles[k];
    if (v === P.car || v.mission || v.ghost || v.keep || (P.jack && P.jack.v === v)) continue;   // (nor the car whose driver is being pulled out)
    const d = dist(v.x, v.y, cx, cy);
    let lim = 1500;
    if (v === P.lastCar) lim = 2600; else if (v.role === 'police' && v.ai && v.ai.chase && G.stars > 0) lim = 2200;
    if (d > lim && (d > lim * 1.6 || !inView(v.x, v.y, 60))) { removeVehicle(k); continue; }
    if ((v.wreck || v.role === 'loose') && d > 1100 && !inView(v.x, v.y, 100) && v !== P.lastCar) { removeVehicle(k); continue; }
    // an NPC car stuck for a long while where nobody sees it (a jam in a narrow town street): it goes, a new one comes
    if (v.driver === 'ai' && v.ai && v.ai.kind === 'route' && v.role === 'traffic' && !boot) {
      v.jamT = Math.abs(v.vf || 0) < 5 && !v.ai.redStop ? (v.jamT || 0) + 0.3 : 0;
      if (v.jamT > 8 && d > 250 && !inView(v.x, v.y, 60) && v !== P.lastCar) removeVehicle(k);
    }
  }
  let nT = 0, nC = 0;
  for (const v of vehicles) {
    if (v.driver !== 'ai' || !v.ai) continue;
    if (v.role === 'traffic' || (v.role === 'police' && !v.ai.chase)) nT++;
    if (v.role === 'police' && v.ai.chase && !v.roadblock) nC++;
  }
  const TRAFFIC_N = gfx().traffic, PEDS_N = gfx().peds;
  const land = onMainland(cx), wantT = Math.ceil(TRAFFIC_N * (ZG.on ? 0.5 : 1) * (land ? 0.75 : SOUTH_READY && inSouth(cx, cy, 300) ? 0.4 : NORTH_READY && inNorth(cx, cy, 300) ? 0.35 : 1) * (SEASON_ON ? schedK('cars') : 1));   // busier in the rush hour (6r-seasons.js)   // Gia Lâm busier than it was (the user asked: 0.45 before)
  if (nT < wantT) spawnTraffic(cx, cy, boot ? 0 : 480, 1250, boot);
  if (P.active && G.stars > 0 && !G.over && nC < [0, 2, 3, 4, 6, 8][G.stars]) spawnCop(P.x, P.y);
  for (const s of spots) {
    if (s.v) continue;
    if (s.cool > 0) { s.cool -= 0.3; continue; }
    if (dist2(s.x, s.y, cx, cy) < 1100 * 1100 && (boot || !inView(s.x, s.y, 40))) instantiateSpot(s);
  }
  for (let k = peds.length - 1; k >= 0; k--) { const p = peds[k]; if (p.role === 'customer') continue; if (dist2(p.x, p.y, cx, cy) > 1350 * 1350) peds.splice(k, 1); }
  if (SEASON_ON) schedTick();
  if (peds.length - CL.n < Math.ceil(PEDS_N * (ZG.on ? 0.55 : 1) * (land ? 0.85 : 1) * (SEASON_ON ? schedK('peds') : 1))) spawnPedNear(cx, cy, boot ? 0 : 380, 1100, boot);
}
function vehiclesAfter(dt) {
  for (let k = 0; k < vehicles.length; k++) {
    const v = vehicles[k];
    if (v.sleep || v.ghost) continue;
    if (v.honkT > 0) v.honkT -= dt;
    skidUpdate(v);
    if (v.dead && !v.wreck) {
      v.fireT -= dt;
      carBurn(v, dt);   // 6s-fire.js
      if (v.fireT <= 0) explode(v);
    } else if (v.upside && !v.wreck) {
      // on its roof: smokes for a while, then catches fire
      v.upT += dt; if (Math.random() < 0.25) smoke(v.x, v.y, true, false);
      if (v.upT > 6) damageVehicle(v, v.hp + 1, null);
    } else if (!v.wreck && v.hp < v.maxHp * 0.35) {
      v.smokeT -= dt;
      if (v.smokeT <= 0) { v.smokeT = 0.12; smoke(v.x + Math.cos(v.a) * v.d.L * 0.35, v.y + Math.sin(v.a) * v.d.L * 0.35, v.hp < v.maxHp * 0.2, false); }
    } else if (v.wreck && v.type !== 'moto') wreckBurn(v, dt);   // burns for a while, then smoulders
    // a smashed nose steams from under the bonnet
    if (v.dmgZ && v.dmgZ[0] > 0.55 && !v.dead && Math.random() < dt * 6 && inView(v.x, v.y, 60)) { const ca = Math.cos(v.a), sa = Math.sin(v.a); addPart('smoke', v.x + ca * v.d.L * 0.38 + rr(-3, 3), v.y + sa * v.d.L * 0.38 + rr(-3, 3), v.vx * 0.5 + rr(-8, 8), v.vy * 0.5 + rr(-8, 8), rr(0.7, 1.2), rr(3, 5), { g: 215, grow: 10, h: 8, vh: 14 }); }
    // tuned cars driven by the AI near the camera pop and bang too
    if (v.driver === 'ai' && !v.dead && isTuned(v) && dist2(v.x, v.y, cam.x, cam.y) < 700 * 700) exhaustFx(v, dt);
    if (v.spot && dist2(v.x, v.y, v.spot.x, v.spot.y) > 900) { v.spot.v = null; v.spot.cool = 60; v.spot = null; v.role = 'loose'; }
    if (!v.driver && !v.dead && !v.mission && !(v.upside && !v.wreck) && v.speed < 2 && v !== P.lastCar) { v.restT = (v.restT || 0) + dt; if (v.restT > 1.5) { v.sleep = true; v.vx = v.vy = v.w = 0; v.restT = 0; } } else v.restT = 0;
  }
}
function pedPanicCheck(dt) {
  for (const p of peds) {
    p.chk -= dt; if (p.chk > 0) continue; p.chk = 0.18;
    if (p.state !== 'walk' && p.state !== 'cross' && !(p.state === 'return' && p.act === 'hands')) continue;
    for (const v of vehicles) {
      if (v.sleep || v.speed < 150) continue;
      const dx = p.x - v.x, dy = p.y - v.y, d2 = dx * dx + dy * dy; if (d2 > 110 * 110) continue;
      const d = Math.sqrt(d2) || 1;
      if ((v.vx * dx + v.vy * dy) / (v.speed * d) > 0.75) {
        p.panicT = rr(2.5, 4);
        // a start, then (once it has passed) anger at the driver or fright
        if (pedFeel(p, 'surprised', 0.7, 'surprised')) { p.next = p.pers === 'timid' ? 'scared' : p.pers === 'grumpy' || p.pers === 'brave' || Math.random() < 0.4 ? 'angry' : 'scared'; p.nx = v.x; p.ny = v.y; }
        break;
      }
    }
    // the player's horn close by
    const pc = P.car;
    if (pc && pc.hornOn && dist2(p.x, p.y, pc.x, pc.y) < 100 * 100 && p.emoT <= 0) {
      if (p.pers === 'grumpy' || p.pers === 'brave') { pedFeel(p, 'angry', 2.5, 'horn', 'fist', 1.8); p.lx = pc.x; p.ly = pc.y; }
      else pedFeel(p, 'surprised', 1.2, 'surprised');
    }
    // a gun pointed at them: hands up
    if (typeof gunAiming === 'function' && gunAiming() && P.hp > 0) {
      const dx = p.x - P.x, dy = p.y - P.y, d2 = dx * dx + dy * dy;
      if (d2 < 260 * 260 && d2 > 1) {
        let da = Math.atan2(dy, dx) - P.aim; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 0.16 + 12 / Math.sqrt(d2)) {
          if (p.act !== 'hands') pedFeel(p, 'scared', 3, 'hands');
          p.act = 'hands'; p.actT = 1.6; p.emo = 'scared'; p.emoT = Math.max(p.emoT, 2); p.next = null; p.panicT = 0; p.cross = null;
          if (p.state === 'cross' || p.state === 'run') p.state = 'return';
          pedLookAt(p, P.x, P.y, 1.6);
        }
      }
    }
  }
}

/* ---------------- missions ---------------- */
const MINFO = {
  giao: { who: 'CÔ BA · CHỢ ĐÊM', title: 'Giao Gốm Gấp', text: 'Khách bên kia thành phố đặt một bình gốm Bát Tràng. Chạy cho kịp giờ nhưng đừng đâm đụng, bình mẻ là bị trừ tiền.', pay: '150.000 – 450.000₫' },
  xeom: { who: 'ANH TƯ · XE ÔM', title: 'Chạy Xe Ôm', text: 'Anh Tư bận nhậu, nhờ bạn chạy giùm 3 cuốc. Khách chỉ lên xe máy, chạy êm thì được thêm tiền boa.', pay: '3 cuốc + thưởng 80.000₫' },
  dua: { who: 'BÉ NA · BỜ SÔNG', title: 'Đua Đêm Qua Cầu', text: 'Bé Na rủ ba tay đua khác chạy thẳng một mạch qua thành phố. Đi đường nào cũng được, về đích trước ăn trọn tiền cược.', pay: 'Nhất 450.000₫ · Nhì 150.000₫' },
  truy: { who: 'CHÚ SÁU · KHU TRUNG TÂM', title: 'Truy Đuổi Tên Trộm', text: 'Một tên trộm vừa cuỗm két tiền của chú Sáu rồi phóng xe bỏ chạy. Đâm hỏng xe hắn, nhặt lại két tiền.', pay: '380.000₫' },
};
const DEST_TYPES = ['block', 'market', 'park', 'downtown', 'pagoda', 'gas', 'hospital', 'parking', 'stadium'];
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function startMission(c) {
  const m = { id: c.id, c, stage: '', time: 0, obj: '', sub: '', earned: 0 };
  G.mission = m;
  (({ giao: mGiaoStart, xeom: mXeomStart, dua: mDuaStart, truy: mTruyStart })[c.id] || regJobStart)(m);   // regJobStart: a giver elsewhere on the map (6zc-regjobs.js)
  sfxStart();
}
function missionUpdate(dt) {
  const m = G.mission; if (!m || G.over) return;
  (({ giao: mGiaoUpdate, xeom: mXeomUpdate, dua: mDuaUpdate, truy: mTruyUpdate, duaon: mDuaOnUpdate, boss: bossJobUpdate, story: storyUpdate, culu: cuuUpdate, xom: xomJobTick, cuop: heiTick })[m.id] || regJobUpdate)(m, dt);
  bcTick(m, dt);   // something may happen on the way (6zzz1-bienco.js)
}
function endMission(ok, text, reward, silent) {
  const m = G.mission; if (!m) return;
  G.mission = null; if (m.id === 'cuop') heiEnd(m); bcDone(m, ok && !silent);
  for (const v of vehicles) {
    if (!v.mission) continue;
    v.mission = false;
    if (v === P.car) continue;
    if (v.driver === 'ai' && !v.dead) { v.role = 'traffic'; aiInitRoute(v, null, null, 'traffic'); }
    else if (v.role !== 'player') v.role = 'loose';
  }
  for (const p of peds) if (p.role === 'customer') { p.role = 'ped'; p.state = 'return'; }
  for (const c of CONTACTS) c.inside = true;
  if (silent) return;
  if (ok) { reward = Math.round(bcPay(m, reward || 0) * skK('cong')); G.money += reward; G.done++; bigMsg('XONG VIỆC!', text + ' · +' + fmtMoney(reward), 'good', 3.2); sfxSuccess(); floatText(P.x, P.y - 24, '+' + fmtMoney(reward)); save(); }
  else { bigMsg('THẤT BẠI', text, 'bad', 2.8); sfxFail(); }
}
function missionImpact(impact) {
  const m = G.mission; if (!m || impact < 55) return;
  if (m.reg) return regJobImpact(m, impact);
  if (m.id === 'giao' && m.stage === 'go') { m.vase -= (impact - 50) * 0.2; if (m.vase <= 0) { m.vase = 0; endMission(false, 'Bình gốm vỡ tan tành'); } }
  if (m.id === 'xeom' && m.stage === 'drop' && impact > 80 && G.t - (m.lastHit || 0) > 1) { m.lastHit = G.t; m.rating = Math.max(1, m.rating - 1); toast(pick(['Khách: Chạy từ từ thôi anh ơi!', 'Khách: Trời ơi hú hồn!', 'Khách: Em còn muốn sống nha!', 'Khách: Bớt bớt lại giùm cái!'])); }
}
function missionPassengerLost() {
  const m = G.mission;
  if (m && m.id === 'xeom' && m.stage === 'drop') endMission(false, 'Khách xuống xe bỏ đi giữa đường');
}
function mGiaoStart(m) {
  const p = randomSidewalkPoint(1700, 3300, m.c.x, m.c.y, DEST_TYPES);
  m.dest = { x: p.x, y: p.y }; m.d0 = dist(m.c.x, m.c.y, p.x, p.y);
  m.time = Math.round(m.d0 / 280 + 30); m.vase = 100; m.stage = 'go';
  m.obj = 'Giao <b>bình gốm</b> đến điểm đánh dấu';
  toast('Đã nhận bình gốm. Lên xe và chạy cẩn thận!');
}
function mGiaoUpdate(m, dt) {
  m.time -= dt;
  m.sub = 'BÌNH GỐM ' + Math.max(0, Math.round(m.vase)) + '% · ' + fmtTime(m.time);
  if (m.time <= 0) return endMission(false, 'Hết giờ, khách đã huỷ đơn');
  const d = dist(P.x, P.y, m.dest.x, m.dest.y), sp = P.car ? P.car.speed : 0;
  if (d < 64) {
    if (sp < 150) { const pay = Math.round((140000 + m.d0 * 55) * (0.35 + 0.65 * m.vase / 100) / 1000) * 1000; endMission(true, m.vase > 90 ? 'Bình gốm còn nguyên, khách khen nức nở' : 'Bình hơi mẻ nhưng khách vẫn nhận', pay); }
    else hintFlash('CHẠY CHẬM LẠI ĐỂ GIAO HÀNG');
  }
}
function mXeomStart(m) {
  m.fares = 0; m.stage = 'bike';
  if (P.car && P.car.type === 'moto') { m.bike = P.car; P.car.mission = true; mXeomNext(m); }
  else { const v = makeVehicle('moto', m.c.bx || m.c.x + 34, m.c.by || m.c.y, m.c.ba || 0, { role: 'loose', mission: true, color: '#1f7a4d' }); v.sleep = true; m.bike = v; m.obj = 'Lên <b>xe máy</b> của Anh Tư'; }
}
function mXeomNext(m) {
  const p = randomSidewalkPoint(500, 1300, P.x, P.y, DEST_TYPES);
  const cu = spawnPed(p.reg, p.t); cu.role = 'customer'; cu.state = 'wait';
  loopPos(p.reg.loop, p.t, _lp); cu.a = Math.atan2(-_lp.dx, _lp.dy);
  m.cust = cu; m.stage = 'pickup';
  m.obj = 'Đón <b>khách</b> đang vẫy xe';
}
function mXeomUpdate(m, dt) {
  const v = P.car, onBike = !!(v && v.type === 'moto');
  if (m.stage === 'bike') {
    if (onBike) { m.bike = v; v.mission = true; mXeomNext(m); }
    return;
  }
  if (m.stage === 'pickup') {
    if (!m.cust || peds.indexOf(m.cust) < 0) { mXeomNext(m); return; }
    m.sub = 'CUỐC ' + (m.fares + 1) + '/3';
    m.obj = onBike ? 'Đón <b>khách</b> đang vẫy xe' : 'Quay lại <b>xe máy</b>, khách chỉ đi xe máy';
    if (onBike && m.cust.state === 'wait' && dist(v.x, v.y, m.cust.x, m.cust.y) < 52 && v.speed < 85) {
      v.passenger = { shirt: m.cust.look.shirt, helmet: pick(HELMETS), look: m.cust.look };
      peds.splice(peds.indexOf(m.cust), 1); m.cust = null;
      const p = randomSidewalkPoint(1100, 2500, v.x, v.y, DEST_TYPES);
      m.dest = { x: p.x, y: p.y }; m.d0 = dist(v.x, v.y, p.x, p.y); m.time = Math.round(m.d0 / 240 + 22); m.rating = 5; m.stage = 'drop';
      m.obj = 'Chở khách tới <b>điểm đánh dấu</b>';
      sfxDoor();
      toast(pick(['Khách: Cho em ra chỗ kia nha anh!', 'Khách: Chạy lẹ giùm, trễ giờ làm rồi!', 'Khách: Đi đường nào cũng được, miễn tới nơi.', 'Khách: Nhớ chạy êm êm nha.']));
    }
    return;
  }
  if (m.stage === 'drop') {
    if (bcWait(m)) return;   // off the bike for a fight, the passenger waits on it (6zzz1-bienco.js)
    m.time -= dt;
    m.sub = 'CUỐC ' + (m.fares + 1) + '/3 · ' + '★'.repeat(m.rating) + '☆'.repeat(5 - m.rating) + ' · ' + fmtTime(m.time);
    if (!v || !v.passenger) return endMission(false, 'Khách bị bỏ lại giữa đường');
    if (m.time <= 0) { v.passenger = null; return endMission(false, 'Trễ quá, khách xuống xe bỏ đi'); }
    if (dist(v.x, v.y, m.dest.x, m.dest.y) < 60 && v.speed < 100) {
      const fare = bcPay(m, Math.round((25000 + m.d0 * 22) * skK('cong') / 1000) * 1000), tip = m.rating * 8000;
      G.money += fare + tip; floatText(v.x, v.y - 20, '+' + fmtMoney(fare + tip)); sfxCash();
      const pp = spawnPedFree(v.x + Math.sin(v.a) * 16, v.y - Math.cos(v.a) * 16); pp.look = v.passenger.look || pp.look; v.passenger = null;
      m.fares++; m.earned += fare + tip;
      if (m.fares >= 3) return endMission(true, 'Ba cuốc trót lọt, Anh Tư thưởng nóng', 80000);
      toast('Cước ' + fmtMoney(fare) + ' + boa ' + fmtMoney(tip));
      mXeomNext(m);
    }
  }
}
// from the start straight to one finish on the far side of the city; any way there counts, there is nothing to pass
// on the way (người dùng yêu cầu: dẫn thẳng tới điểm cuối, không phải đi qua từng cột mốc)
function raceRoute(n0, n1, rnd) {
  rnd = rnd || Math.random; const A = nodes[n0]; let best = [n0, n1], bd = 0;
  for (let t = 0; t < 80 && bd < 3300; t++) {
    const n = nodes[Math.floor(rnd() * N * N)], d = n.nb.length ? dist(n.x, n.y, A.x, A.y) : 0; if (d <= bd) continue;
    const path = astar(n1, n.id, n0); if (path && path.length > 2) { best = [n0].concat(path); bd = d; }
  }
  return best;
}
function racePolyline(s, route, lat) {
  const pts = [s.x, s.y];
  for (let k = 1; k < route.length; k++) {
    const A = nodes[route[k - 1]], B = nodes[route[k]]; unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y;
    const px = B.x - dy * lat, py = B.y + dx * lat, lx = pts[pts.length - 2], ly = pts[pts.length - 1];
    if (Math.abs(px - lx) + Math.abs(py - ly) > 2) pts.push(px, py);
  }
  return pts;
}
// the whole track as a line (the map draws all of it), and where each checkpoint falls on it
function raceLineSet(m, s, route) {
  const L = racePolyline(s, route, 0); m.line = L; m.cpLine = [];
  let from = 0;   // in order along the line: a track can cross itself
  for (const cp of m.cps) { let bi = from, bd = 1e18; for (let i = from; i < L.length; i += 2) { const d = (L[i] - cp.x) ** 2 + (L[i + 1] - cp.y) ** 2; if (d < bd - 1) { bd = d; bi = i; } if (bd < 4) break; } m.cpLine.push(bi); from = bi; }
}
function mDuaStart(m) {
  const n0 = nearestNode(m.c.x, m.c.y), A = nodes[n0];
  let nb = A.nb[0]; for (const q of A.nb) { const B = nodes[q]; if (!(B.j !== A.j && Math.min(B.j, A.j) === RIVER)) { nb = q; break; } }
  const B = nodes[nb]; unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y, ang = Math.atan2(dy, dx);
  const slot = (al, lat) => ({ x: A.x + dx * al - dy * lat, y: A.y + dy * al + dx * lat });
  for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v === P.car || v.mission) continue; if (distToSeg(v.x, v.y, A.x, A.y, B.x, B.y) < 130) removeVehicle(k); }
  fadeFlash();
  if (P.car) exitCar(true);
  const s0 = slot(250, 22), pc = makeVehicle('sport', s0.x, s0.y, ang, { color: '#f4a300', mission: true });
  pc.hp = pc.maxHp = 150;
  P.x = pc.x; P.y = pc.y; enterCar(pc); pc.mission = true;
  cam.x = pc.x; cam.y = pc.y;
  const route = raceRoute(n0, nb, raceRand());
  raceBegin(m);
  const fin = nodes[route[route.length - 1]]; m.cps = [{ x: fin.x, y: fin.y }];   // the finish, nothing else
  raceLineSet(m, A, route);
  m.racers = [];
  const slots = [[250, -22], [180, 22], [180, -22]], skills = [0.96, 0.91, 0.86], cols = ['#d62828', '#1d4ed8', '#e5e5e5'];
  for (let k = 0; k < 3; k++) {
    const s = slot(slots[k][0], slots[k][1]);
    const v = makeVehicle('sport', s.x, s.y, ang, { driver: 'ai', role: 'racer', mission: true, color: cols[k] });
    v.ai = { kind: 'racer', pts: racePolyline(s, route, (k - 1) * 12), k: 0, skill: skills[k], cp: 0, hold: true, revT: 0, stuckT: 0, revDir: 1, done: false, finished: false };
    v.hp = v.maxHp = 170;
    m.racers.push(v);
  }
  m.pcp = 0; m.stage = 'count'; m.cd = 3.6; m.finishers = 0; m.finishT = -1; m.lastN = 99;
  m.obj = 'Về <b>đích</b> trước ba tay đua kia';
}
const raceLeft = m => { const f = m.cps[m.cps.length - 1]; return ' · ĐÍCH ' + Math.round(dist(P.x, P.y, f.x, f.y) * 0.1) + ' M'; };
function mDuaUpdate(m, dt) {
  if (m.stage === 'count') {
    m.cd -= dt; const n = Math.ceil(m.cd - 0.6);
    if (n !== m.lastN) { m.lastN = n; if (n > 0) { bigMsg(String(n), '', 'good', 0.8); sfxBeep(false); } else { bigMsg('ĐUA!', '', 'good', 0.9); sfxBeep(true); } }
    if (m.cd <= 0.6) { m.stage = 'race'; for (const r of m.racers) r.ai.hold = false; }
    m.sub = RACE_TRACKS[m.track].name.toUpperCase() + raceLeft(m) + raceSub(m);
    return;
  }
  for (const r of m.racers) {
    if (!r.ai || r.ai.done || r.dead) continue;
    const cp = m.cps[r.ai.cp];
    if (cp && dist(r.x, r.y, cp.x, cp.y) < 100) { r.ai.cp++; if (r.ai.cp >= m.cps.length) { r.ai.done = true; r.ai.finished = true; m.finishers++; if (m.finishT < 0) m.finishT = G.t; } }
  }
  const cp = m.cps[m.pcp], v = P.car;
  raceTick(m, dt);
  if (cp && v && v.mission && dist(P.x, P.y, cp.x, cp.y) < 85) {
    m.pcp++; sfxBeep(true); raceSplit(m);
    if (m.pcp >= m.cps.length) {
      const rank = 1 + m.finishers, rec = raceFinish(m);
      if (rank === 1) dlyAdd('race', 1);
      if (rank === 1) return endMission(true, 'Về nhất! ' + rec, 450000);
      if (rank === 2) return endMission(true, 'Về nhì · ' + rec, 150000);
      return endMission(false, 'Về hạng ' + rank + ' · ' + rec);
    }
  }
  const prog = (i, x, y) => i * 1e5 - (m.cps[i] ? dist(x, y, m.cps[i].x, m.cps[i].y) : 0);
  const me = prog(m.pcp, P.x, P.y);
  let rank = 1; for (const r of m.racers) { if (!r.ai) continue; if (r.ai.done || prog(r.ai.cp, r.x, r.y) > me) rank++; }
  m.sub = 'HẠNG ' + rank + '/4' + raceLeft(m) + raceSub(m);
  if (!v || !v.mission) { m.offT = (m.offT || 0) + dt; m.obj = 'Quay lại <b>xe đua</b>!'; if (m.offT > 12) return endMission(false, 'Bỏ cuộc giữa đường đua'); }
  else { m.offT = 0; m.obj = 'Về <b>đích</b> trước ba tay đua kia'; if (v.dead) return endMission(false, 'Xe đua hỏng nặng'); }
  if (m.finishT > 0 && G.t - m.finishT > 45) endMission(false, 'Đối thủ về đích từ lâu rồi');
}
function mTruyStart(m) {
  let v = null;
  for (let tries = 0; tries < 80 && !v; tries++) {
    const e = edges[Math.floor(Math.random() * edges.length)];
    const d = dist((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, P.x, P.y);
    if (d < 420 || d > 820) continue;
    const fwd = Math.random() < 0.5, a = fwd ? e.a : e.b, b = fwd ? e.b : e.a, A = nodes[a], B = nodes[b]; unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y;
    const x = (A.x + B.x) / 2 - dy * LANE, y = (A.y + B.y) / 2 + dx * LANE;
    if (anyVehicleNear(x, y, 70)) continue;
    v = makeVehicle('sport', x, y, Math.atan2(dy, dx), { driver: 'ai', role: 'target', mission: true, color: '#5b1a24' });
    aiInitRoute(v, a, b, 'flee'); v.ai.cruise = v.d.max * 0.86; v.ai.lights = false;
    v.hp = v.maxHp = 170;
  }
  m.target = v; m.time = 110; m.stage = 'chase'; m.lost = 0;
  m.obj = 'Đâm hỏng <b>xe tên trộm</b>';
  toast('Tên trộm chạy hướng mũi tên đỏ, đuổi theo!');
}
function mTruyUpdate(m, dt) {
  m.time -= dt;
  const t = m.target;
  if (m.stage === 'chase') {
    if (!t || vehicles.indexOf(t) < 0) return endMission(false, 'Mất dấu tên trộm');
    m.sub = 'XE TÊN TRỘM ' + Math.round(100 * t.hp / t.maxHp) + '% · ' + fmtTime(m.time);
    const d = dist(P.x, P.y, t.x, t.y);
    if (d > 1700) { m.lost += dt; m.sub = 'SẮP MẤT DẤU · ' + Math.ceil(10 - m.lost) + ' GIÂY'; if (m.lost > 10) return endMission(false, 'Mất dấu tên trộm'); } else m.lost = 0;
    if (t.dead) {
      m.stage = 'box';
      const sa = Math.sin(t.a), ca = Math.cos(t.a);
      m.box = { x: t.x - sa * 48, y: t.y + ca * 48 };
      if (solidAt(m.box.x, m.box.y)) m.box = { x: t.x + sa * 48, y: t.y - ca * 48 };
      m.obj = 'Nhặt lại <b>két tiền</b>';
      toast('Tên trộm bỏ xe chạy mất, két tiền rơi ra đường!');
    } else if (m.time <= 0) return endMission(false, 'Tên trộm đã trốn thoát');
  } else if (m.stage === 'box') {
    m.sub = fmtTime(m.time);
    if (dist(P.x, P.y, m.box.x, m.box.y) < 34) { sfxCash(); return endMission(true, 'Lấy lại két tiền cho chú Sáu', 380000); }
    if (m.time <= 0) return endMission(false, 'Có người khác nhặt mất két tiền');
  }
}
function missionTarget() {
  const m = G.mission; if (!m) return null;
  switch (m.id) {
    case 'giao': case 'xom': return m.dest;
    case 'xeom':
      if (m.stage === 'bike') return m.bike && vehicles.indexOf(m.bike) >= 0 ? m.bike : null;
      if (m.stage === 'pickup') return (P.car && P.car.type === 'moto') ? m.cust : (m.bike && vehicles.indexOf(m.bike) >= 0 ? m.bike : null);
      return m.bc && m.bc.wait && !m.bc.crew && P.car !== m.bc.wait ? m.bc.wait : m.dest;
    case 'dua': case 'duaon': return (P.car && P.car.mission) ? m.cps[m.pcp] : (P.lastCar && P.lastCar.mission ? P.lastCar : m.cps[m.pcp]);
    case 'truy': return m.stage === 'chase' ? m.target : m.box;
    case 'boss': return bossJobTarget(m);   // việc từ đại ca (6v-bossjobs.js)
    case 'culu': return m.tgt;               // cứu trợ bão lũ (6zz9-cuutro.js)
    case 'cuop': return m.tgt;               // phi vụ tiệm vàng (6zzz8-phivu.js)
    case 'story': return storyTarget(m);    // cốt truyện (6y-story.js)
  }
  if (m.reg) return m.stops[m.k];          // việc ở các miền (6zc-regjobs.js)
  return null;
}

/* ---------------- world interactions ---------------- */
function contactsUpdate() {
  if (G.mission || G.over) return;
  for (const c of CONTACTS) {
    const d = dist(P.x, P.y, c.x, c.y);
    if (d < 40) {
      if (c.inside) continue;
      if (P.car && P.car.speed > 140) continue;
      if (P.pass && G.waypoint && dist(G.waypoint.x, G.waypoint.y, c.x, c.y) > 120) continue;   // riding along to a marker further on: no job offer on the way past
      c.inside = true;
      if (TC.on || DP.on || DD.on || (SE.on && dist(P.x, P.y, SE.on.x, SE.on.y) < 260)) continue;   // no job offers popping up in the middle of a big event
      if (G.stars > 0) toast('Cắt đuôi cảnh sát trước rồi hãy nhận việc');
      else openDialog(c);
    } else if (d > 80) c.inside = false;
  }
}
// the paint shops are tuning garages: driving (or walking) in opens the garage screen (6d-cars.js)
function paintUpdate() {
  for (const z of paintZones) {
    const d = dist(P.x, P.y, z.x, z.y);
    if (d < z.r && (!P.car || P.car.speed < 160) && P.downT <= 0) { if (!z.inside) { z.inside = true; if (!P.car || !P.car.mission) openGarage(z); } }
    else if (d > z.r + 30) z.inside = false;
  }
}
function doPaint(v) {
  if (G.stars === 0 && v.hp >= v.maxHp - 1 && !v.dead) { toast('Xe còn ngon, chưa cần sơn'); return; }
  if (G.money < 40000) { toast('Cần 40.000₫ để sơn xe'); return; }
  G.money -= 40000; v.hp = v.maxHp; v.dead = false; v.wreck = false; v.fireT = 0; v.burnT = 0; v.flip = null; v.upside = false;
  repaint(v, pick(v.type === 'moto' ? MOTO_COLORS : CAR_COLORS.concat(['#f4a300', '#0e9f6e', '#7c3aed'])));
  const had = G.stars > 0; setStars(0);
  fadeFlash(); sfxSpray();
  toast(had ? 'Xe đổi màu, cảnh sát mất dấu · -40.000₫' : 'Xe sửa xong như mới · -40.000₫');
}
function pickupsUpdate() {
  for (const p of pickups) {
    if (p.taken || dist2(P.x, P.y, p.x, p.y) > 30 * 30) continue;
    p.taken = true; G.lixi.add(p.id); G.money += 50000;
    sfxPickup(); floatText(p.x, p.y, '+50.000₫', '#ff6b6b');
    toast('Lì xì! Đã nhặt ' + G.lixi.size + '/' + pickups.length + ' bao');
    if (G.lixi.size === pickups.length) { G.money += 500000; bigMsg('ĐỦ 24 BAO LÌ XÌ', 'Thưởng thêm 500.000₫', 'good', 3.2); }
    save();
  }
}
function gpsUpdate(dt) {
  const tgt = missionTarget() || ddTarget() || G.waypoint || zombieHelpTarget();
  G.gpsTarget = tgt;
  if (!tgt) { G.gps = null; return; }
  if (!G.mission && G.waypoint && dist(P.x, P.y, tgt.x, tgt.y) < 70) { G.waypoint = null; G.gps = null; toast('Đã tới điểm đánh dấu'); return; }
  G.gpsT -= dt; if (G.gpsT > 0 && G.gps) return; G.gpsT = 0.5;
  // a race: the GPS is the track itself, from where the player is on it to the finish
  const m = G.mission;
  if (m && m.line && m.cps && P.car && P.car.mission) {
    const L = m.line, i0 = m.pcp > 0 ? m.cpLine[m.pcp - 1] : 0, i1 = m.cpLine[m.pcp] === undefined ? L.length - 2 : m.cpLine[m.pcp];
    let bi = i0, bd = 1e18;
    for (let i = i0; i <= i1; i += 2) { const d = (L[i] - P.x) ** 2 + (L[i + 1] - P.y) ** 2; if (d < bd) { bd = d; bi = i; } }
    // the nearest point is behind the player when it is the last one passed: start at the next
    if (bi + 2 <= i1 && ((L[bi + 2] - L[bi]) * (P.x - L[bi]) + (L[bi + 3] - L[bi + 1]) * (P.y - L[bi + 1])) > 0) bi += 2;
    if (bd < 260 * 260) { G.gps = [P.x, P.y].concat(L.slice(bi)); return; }
  }
  const path = astar(nearestNodeClear(P.x, P.y, P.ez), nearestNodeClear(tgt.x, tgt.y));
  if (!path) { G.gps = null; return; }
  const pts = [P.x, P.y]; for (const id of path) pts.push(nodes[id].x, nodes[id].y); pts.push(tgt.x, tgt.y);
  G.gps = pts;
}
// the place d units ahead on the way the GPS shows
function gpsAhead(d) {
  const g = G.gps; if (!g || g.length < 4) return null;
  for (let i = 2; i < g.length; i += 2) { const l = Math.hypot(g[i] - g[i - 2], g[i + 1] - g[i - 1]); if (l >= d && l > 0) return { x: lerp(g[i - 2], g[i], d / l), y: lerp(g[i - 1], g[i + 1], d / l) }; d -= l; }
  return { x: g[g.length - 2], y: g[g.length - 1] };
}
function attractUpdate(dt) {
  G.attractT -= dt;
  const a = G.attract;
  if (!a || vehicles.indexOf(a) < 0 || a.dead || a.driver !== 'ai' || G.attractT <= 0) {
    let best = null, bd = 1e18;
    for (const v of vehicles) { if (v.driver !== 'ai' || v.role !== 'traffic' || v.type === 'bus' || v.type === 'van') continue; const d = dist2(v.x, v.y, cam.x, cam.y) + (v.type === 'moto' ? 0 : 1e5) * Math.random(); if (d < bd) { bd = d; best = v; } }
    if (best) { G.attract = best; G.attractT = 16; }
  }
}

/* ---------------- save ---------------- */
// A visit to Bến 07 runs independently of regular progression and records.
// Settings such as the player's chosen quality level are still available.
// Access localStorage inside the callers' try/catch (private browsing).
const BEN_DEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ben') === '1';
const gameProgress = {
  getItem(k) { return BEN_DEMO ? null : localStorage.getItem(k); },
  setItem(k,v) { if (!BEN_DEMO) localStorage.setItem(k,v); },
  removeItem(k) { if (!BEN_DEMO) localStorage.removeItem(k); }
};
const SAVE_KEY = 'pho-khong-ngu-v1';
function saveData() { return { money: G.money, lixi: [...G.lixi], done: G.done, tut: G.tut >= 2 ? 3 : 0, weap: weaponSaveData(), team: mateSaveData(), gar: garageSaveData(), gang: hqSaveData(), sk: skSaveData(), dl: dlySaveData(), ao: aoSaveData(), leo: leoSaveData(), che: cheSaveData(), km: kmSaveData(), bt: btSaveData(), ci: ciSaveData(), tr: trSaveData(), lh: lhSaveData(), cv: cvSaveData(), cn: cnSaveData(), aer: aerSaveData(), gho: ghoSaveData(), tn: tnSaveData(), gt: gtSaveData(), bo: boatSaveData(), ph: phSaveData(), tg: tagSaveData(), nn: nnSaveData(), kq: kqSaveData(), tc: tcSaveData(), dp: dpSaveData(), ru: ruSaveData(), ht: htSaveData(), kt: ktSaveData(), bc: bcSaveData(), tro: troSaveData(), xom: xomSaveData(), tv: tvnSaveData(), bg: tinSaveData(), pv: heiSaveData(), city: worldSave() }; }
function save() {
  if (BEN_DEMO || ZG.on) return false;
  try {
    const data = saveData();
    // Restore on foot. Scenes, rides and missions have their own temporary state.
    // Keep the last safe street position while their lasting rewards still save.
    if (P.active && !G.over && !G.mission && !P.jack && !P.board && !P.alight && !P.car?.boat &&
        !HOMES.inside && !MK.inside && !CV.k && !TR.ride && !AER.fly && !KARA.on && !CLP.sit &&
        !LEO.on && !MGM.on && !CUT.on && validSavePosition(P) && !circAt(P.x,P.y,0)) {
      G.savePos = {x:P.x, y:P.y, a:P.a};
    }
    if (G.savePos) data.pos = G.savePos;
    gameProgress.setItem(SAVE_KEY, JSON.stringify(data));
    G.saveT = 0; G.saveAt = performance.now();
    try { gameProgress.setItem('pkn-luc', String(Date.now())); } catch (e) { /* optional timestamp */ }
    return true;
  } catch (e) { return false; }
}
function validSavePosition(pos) {
  return pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) &&
    pos.x > WORLD.x0 && pos.x < WORLD.x1 && pos.y > WORLD.y0 && pos.y < WORLD.y1 && !solidAt(pos.x,pos.y);
}
function saveCheckpoint() {
  if (!P.active || G.state==='title' || G.over || ZG.on || BEN_DEMO) return false;
  return save();
}
function autoSaveTick(rdt) {
  if (BEN_DEMO || ZG.on || G.over) return;
  G.saveT += rdt;
  const now=performance.now(), every=GAME_CONFIG.autoSave.interval;
  if (G.saveT<every && now-G.saveAt<every*1000) return;
  // A failing storage write must not trigger another attempt every frame.
  G.saveT=0; G.saveAt=now;
  saveCheckpoint();
}
function loadSave() { try { const s = JSON.parse(gameProgress.getItem(SAVE_KEY) || 'null'); return s && typeof s.money === 'number' ? s : null; } catch (e) { return null; } }

/* ---------------- main simulation step ---------------- */
/* ---------- Thời tiết theo mùa và theo miền ---------- */
// Each kind sets targets that the live values ease toward: rain (0-1), cloud (grey sky, weak sun),
// fog (short view) and wind (slanted rain, gusts, storm lightning).
const WX = {
  clear:   { name: 'QUANG ĐÃNG', say: 'Trời quang đãng',      rain: 0,    cloud: 0,    fog: 0,    wind: 0.1 },
  cloudy:  { name: 'ÂM U',       say: 'Trời chuyển âm u',     rain: 0,    cloud: 0.75, fog: 0.08, wind: 0.3 },
  drizzle: { name: 'MƯA PHÙN',   say: 'Bắt đầu mưa phùn',     rain: 0.32, cloud: 0.8,  fog: 0.35, wind: 0.15 },
  rain:    { name: 'MƯA RÀO',    say: 'Trời đổ mưa rào',      rain: 0.8,  cloud: 0.85, fog: 0.15, wind: 0.35 },
  storm:   { name: 'GIÔNG BÃO',  say: 'Giông bão kéo đến!',   rain: 1,    cloud: 1,    fog: 0.2,  wind: 1 },
  fog:     { name: 'SƯƠNG MÙ',   say: 'Sương mù dày đặc',     rain: 0,    cloud: 0.45, fog: 1,    wind: 0 },
};
const WX_ORDER = ['auto', 'clear', 'cloudy', 'drizzle', 'rain', 'storm', 'fog'];
const WEATHER = { pick: 'auto', kind: 'clear', lock: null };
try {
  let w = localStorage.getItem('pkn-weather');
  if (w === 'dry') w = 'clear';                  // older saves
  if (WX_ORDER.includes(w)) WEATHER.pick = w;
} catch (e) { /* storage unavailable */ }
// the natural weather: a new roll every 3 in-game hours (the same for everyone on the same real day);
// fog only in the early morning, storms and showers more often in the evening
function naturalWeather(clock) {
  const h = ((clock / 60) % 24 + 24) % 24, slot = Math.floor(h / 3), day = dayFromWall(Date.now());
  if (SEASON_ON) return seasonWeather(h, day, slot);   // the season's odds (6r-seasons.js)
  const r = hash3(day, slot, 71) % 1000 / 1000;
  if (h >= 4 && h < 9 && r < 0.3) return 'fog';
  const eve = h >= 15 && h < 23;
  const table = [['clear', 0.42], ['cloudy', 0.2], ['drizzle', 0.1], ['rain', eve ? 0.17 : 0.11], ['storm', eve ? 0.08 : 0.04]];
  let tot = 0; for (const t of table) tot += t[1];
  let x = (hash3(day, slot, 113) % 1000 / 1000) * tot;
  for (const t of table) { x -= t[1]; if (x < 0) return t[0]; }
  return 'clear';
}
function weatherKind() {
  if (WEATHER.lock && WX[WEATHER.lock]) return WEATHER.lock;      // tests
  if (G.skyWx && (G.skyHard || WEATHER.pick === 'auto')) return G.skyWx;   // a rare night or a storm of the creatures (6zzz6-thienvan.js)
  if (WEATHER.pick !== 'auto' && WX[WEATHER.pick]) return WEATHER.pick;
  return naturalWeather(G.clock);
}
// Hai lớp mây trôi trên tọa độ thế giới. Không gieo lại khi qua ranh giới,
// qua nửa đêm hay đổi FPS. Hai máy cùng giờ, cùng vị trí thấy cùng dải mưa.
function mienFront(x, y, seconds) {
  const C = GAME_CONFIG.climate, s = C.speed * seconds;
  const u = x - s, v = y - C.drift * s;
  const n = vnoise(u / C.radius, v / C.radius, 97) * 0.72 +
            vnoise(u / C.detail, v / C.detail, 98) * 0.28;
  return sstep(0.24, 0.78, n);
}
function mienWeather(x, y, seconds, base) {
  const C = GAME_CONFIG.climate, front = mienFront(x, y, seconds);
  const here = mienAt(x, y), reach = C.carry * front;
  const upwind = mienAt(x - reach, y - C.drift * reach);
  // Gió mang ẩm từ đầm, rừng tre và bờ biển sang vùng bên cạnh.
  const mix = k => lerp(here[k], upwind[k], 0.48 * front);
  const damp = mix('swamp') + mix('bamboo') * 0.8 + mix('coast') * 0.62 + mix('pine') * 0.45;
  const dry = mix('desert') + mix('canyon') * 0.73 + mix('volcano') * 0.46;
  const cold = mix('snow'), exposed = mix('coast') + cold * 0.68 + mix('hills') * 0.36;
  const sat = k => clamp(k, 0, 1);
  const rain = base === WX.cloudy ? damp * front * 0.33 :
    base.rain * (0.51 + 0.62 * front + 0.24 * damp) * (1 - 0.67 * dry);
  const cloud = base.cloud * (0.72 + 0.36 * front) * (1 - 0.33 * dry) +
    (0.08 + 0.18 * damp + 0.21 * cold) * front;
  const fog = base.fog * (0.78 + 0.32 * front) * (1 - 0.65 * dry) +
    (0.42 * damp + 0.36 * cold) * (0.27 + 0.73 * front);
  const wind = base.wind + exposed * (0.18 + 0.21 * front) + front * 0.09;
  return { rain:sat(rain), cloud:sat(Math.max(cloud, rain * 0.85)), fog:sat(fog), wind:sat(wind) };
}
function mienAuto() {
  return WEATHER.pick === 'auto' && !WEATHER.lock && G.rainLock == null && !G.skyWx && !BEN_DEMO;
}
function mienTime() { return (Date.now() + (typeof HOMES !== 'undefined' ? HOMES.skip : 0)) / 1000; }
function weatherTarget(kind, seconds) {
  return mienAuto() ? mienWeather(cam.x, cam.y, seconds, WX[kind]) : WX[kind];
}
function rainTarget(W = weatherTarget(weatherKind(), mienTime())) {
  return G.rainLock != null ? G.rainLock : W.rain;
}
function weatherUpdate(dt) {
  const kind = weatherKind(), W = weatherTarget(kind, mienTime());
  WEATHER.kind = kind;  // Giữ loại thời tiết chung cho sự kiện, hàng không và thuyền.
  const local = mienAuto() && GAME_CONFIG.climate;
  const ease = (v, to, r) => v + clamp(to - v, -dt * r, dt * r);
  G.rain = ease(G.rain, rainTarget(W), local ? local.rainRate : 1 / 25);
  G.cloud = ease(G.cloud, Math.max(W.cloud, G.rainLock ? G.rainLock * 0.85 : 0), local ? local.cloudRate : 1 / 30);
  G.fog = ease(G.fog, W.fog, local ? local.mistRate : 1 / 30);
  const natural = WEATHER.pick === 'auto' && !WEATHER.lock, S = SEASON_ON ? season() : null;
  if (S) seasonTick();
  G.wind = ease(G.wind, Math.min(1, W.wind + (natural && S ? S.wind : 0)), local ? local.windRate : 1 / 20);
  // gusts: the wind comes and goes
  G.gust = G.wind * (0.65 + 0.35 * Math.sin(G.t * 0.7) * Math.sin(G.t * 0.23 + 1.3));
  G.wet = G.rain > G.wet ? Math.min(G.rain * 1.1, G.wet + dt / 12) : Math.max(0, G.wet - dt / 120);
  G.wet = Math.min(1, G.wet);
  if (natural && S && S.wet) G.wet = Math.max(G.wet, S.wet);   // spring: the damp 'nồm' keeps the streets slick
  G.flash = Math.max(0, G.flash - dt * 5);
  if (G.thunderT > 0) { G.thunderT -= dt; if (G.thunderT <= 0) G.thunderT = -1; }
  // lightning: often in a storm, now and then in a hard shower
  const storm = G.rain > 0.6 && G.wind > 0.6, shower = G.rain > 0.75;
  if (storm || shower) {
    G.boltT -= dt;
    if (G.boltT <= 0) { G.boltT = storm ? rr(5, 16) : rr(20, 50); G.flash = 1; phoBolt(); G.thunderT = rr(0.6, 2.6); }
  } else G.boltT = rr(5, 20);
}
function update(dt, rdt) {
  G.t += dt;
  G.clock = G.clockLock != null ? G.clockLock : clockFromWall(Date.now() + (typeof HOMES !== 'undefined' ? HOMES.skip : 0));
  weatherUpdate(dt);
  const playing = G.state === 'play' && P.active;
  if (playing) playerUpdate(dt);
  for (let k = 0; k < vehicles.length; k++) { const v = vehicles[k]; if (v.driver === 'ai') { if (v.jacked) { v.throttle = 0; v.hb = true; v.steer = 0; } else aiUpdate(v, dt); } else if (v.driver === 'mate') passDrive(v, dt); }
  // physics in equal small steps (at most 1/120 s), so the car handles the same at 60, 144 or 240 fps
  const n = Math.min(6, Math.max(1, Math.ceil(dt * 120 - 1e-6))), h = dt / n;
  for (let s = 0; s < n; s++) {
    for (let k = 0; k < vehicles.length; k++) vehStep(vehicles[k], h);
    collideVehicles();
    for (let k = 0; k < vehicles.length; k++) { const v = vehicles[k]; if (!v.sleep && !v.ghost && !v.boat) { elevVeh(v, h); collideStatic(v); } }
  }
  if (playing && P.car) { P.x = P.car.x; P.y = P.car.y; P.vx = P.car.vx; P.vy = P.car.vy; P.a = P.car.a; }
  for (let k = 0; k < peds.length; k++) { pedUpdate(peds[k], dt); pedMind(peds[k], dt); }
  pedPanicCheck(dt);
  cityLifeUpdate(dt, rdt);
  pedVehicleCollisions();
  combatWorldUpdate(dt);
  fpUpdate(dt);   // stumbling, sliding, walls, bodies (6zi-fightphys.js)
  elevUpdate(dt);   // tầng đường (1i-elev.js)
  doorsUpdate(dt);
  lampUpdate(dt);   // flashing, turn signals (6t-lamps.js)
  vehiclesAfter(dt);
  if (playing) {
    updateWanted(dt); heliUpdate(dt); missionUpdate(dt);
    if (!G.over && !ZG.on) { contactsUpdate(); paintUpdate(); pickupsUpdate(); }
    gpsUpdate(dt);
    if (G.tut === 2) { G.tutT -= dt; if (G.tutT <= 0) { G.tut = 3; save(); } }
    worldTick(dt);
    autoSaveTick(rdt);
  }
  if (G.over && G.state === 'play') { G.overT -= rdt; if (G.overT <= 0) respawn(); }
  netUpdate(dt);
  G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnT = 0.3; spawnerTick(false); }
  updateParts(dt);
  northFx(dt);
  if (G.state === 'title') attractUpdate(dt);
}
