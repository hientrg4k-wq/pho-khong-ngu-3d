/* ---------- tầng đường ---------- */
// TẦNG ĐƯỜNG (người dùng yêu cầu: phân tầng đường đi, lên cầu xuống cầu, đường đèo lên núi). The physics stays
// flat (x, y); every moving thing carries the height of the road under it, e.ez. ELEV holds the raised roads:
// a path of points [x, y, h] with a half width w. A thing stands on the highest raised road it can step onto
// (no more than ELEV_STEP above its feet), so a car runs up a ramp from its foot, and one that is under a deck
// stays on the ground. Above ELEV_ON it is on a raised road: walls on the ground no longer touch it and the
// rails at the edge of the road hold it in. On the ground the part of a raised road too high to step onto and
// too low to pass under is a wall (E.under: a deck with room under it from E.clear up, the overpasses).
const ELEV = [], ELG = new Map(), ELG_S = 160, ELEV_ON = 1.5, ELEV_STEP = 6;
let ELEV_F = 1;   // frame count (elevUpdate): a thing not seen last frame finds its height afresh
function elevAdd(pts, w, o) {
  const E = Object.assign({ id: ELEV.length, w, S: [], pts, under: false, clear: 0 }, o || {});
  for (let i = 0; i + 1 < pts.length; i++) {
    const A = pts[i], B = pts[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1;
    const s = { ax: A[0], ay: A[1], dx, dy, l2, l: Math.sqrt(l2), ha: A[2], hb: B[2] };
    E.S.push(s);
    if (A[2] < 0.05 && B[2] < 0.05) continue;
    const m = w + 40;
    for (let gy = Math.floor((Math.min(A[1], B[1]) - m) / ELG_S); gy <= Math.floor((Math.max(A[1], B[1]) + m) / ELG_S); gy++)
      for (let gx = Math.floor((Math.min(A[0], B[0]) - m) / ELG_S); gx <= Math.floor((Math.max(A[0], B[0]) + m) / ELG_S); gx++) {
        const k = gx * 100003 + gy; let L = ELG.get(k); if (!L) ELG.set(k, L = []); L.push(E, s);
      }
  }
  ELEV.push(E);
  return E;
}
// what is around (x, y) for a thing of radius r whose feet are at ez:
//   sup/sS: the highest road it can stand on (0: the ground); inside: within the rails of a road at its level,
//   else lv/lnx/lny: how far past the nearest rail; bl/bnx/bny: a ground thing pushed out from under a ramp
const _ep = { sup: 0, sS: null, inside: false, lv: 1e9, lnx: 0, lny: 0, bl: 0, bnx: 0, bny: 0, near: false };
function elevProbe(x, y, ez, r) {
  const o = _ep; o.sup = 0; o.sS = null; o.inside = false; o.lv = 1e9; o.bl = 0; o.near = false;
  const L = ELG.get(Math.floor(x / ELG_S) * 100003 + Math.floor(y / ELG_S)); if (!L) return o;
  for (let k = 0; k < L.length; k += 2) {
    const E = L[k], s = L[k + 1];
    const t = clamp(((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2, 0, 1), ex = x - s.ax - s.dx * t, ey = y - s.ay - s.dy * t, d = Math.hypot(ex, ey);
    if (d > E.w + r + 30) continue;
    const h = s.ha + (s.hb - s.ha) * t;
    o.near = true;
    if (d <= E.w && h <= ez + ELEV_STEP && h > o.sup) { o.sup = h; o.sS = s; }
    let nx, ny; if (d > 0.01) { nx = ex / d; ny = ey / d; } else { nx = -s.dy / s.l; ny = s.dx / s.l; }
    if (Math.abs(h - ez) < 8) { const xs = d - (E.w - r); if (xs <= 0) o.inside = true; else if (xs < o.lv) { o.lv = xs; o.lnx = nx; o.lny = ny; } }
    if (ez <= ELEV_ON && h > ez + ELEV_STEP && (!E.under || h < E.clear)) { const pen = E.w + r + 4 - d; if (pen > o.bl) { o.bl = pen; o.bnx = nx; o.bny = ny; } }
  }
  return o;
}
// the highest road at a point (a thing that appears there: spawned, out of a car)
function elevTop(x, y) {
  const L = ELG.get(Math.floor(x / ELG_S) * 100003 + Math.floor(y / ELG_S)); if (!L) return 0;
  let best = 0;
  for (let k = 0; k < L.length; k += 2) {
    const E = L[k], s = L[k + 1], t = clamp(((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2, 0, 1);
    if (Math.hypot(x - s.ax - s.dx * t, y - s.ay - s.dy * t) > E.w) continue;
    best = Math.max(best, s.ha + (s.hb - s.ha) * t);
  }
  return best;
}
// for drawing things that carry no height: a raised road with nothing under it (a bridge over the sea, a
// mountain road, a ramp's lower part), else the ground
function elevLow(x, y) {
  const L = ELG.get(Math.floor(x / ELG_S) * 100003 + Math.floor(y / ELG_S)); if (!L) return 0;
  let best = 0;
  for (let k = 0; k < L.length; k += 2) {
    const E = L[k], s = L[k + 1], t = clamp(((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2, 0, 1);
    if (Math.hypot(x - s.ax - s.dx * t, y - s.ay - s.dy * t) > E.w) continue;
    const h = s.ha + (s.hb - s.ha) * t;
    if (h > ELEV_ON && (!E.under || h < E.clear)) best = Math.max(best, h);
  }
  return best;
}
// move one thing by its road: rails, the walls under ramps, standing on the road or falling to it.
// Returns how hard it hit a rail (speed into it), for the sparks and the dents.
function elevMove(e, r, dt) {
  if ((e._ef !== ELEV_F && e._ef !== ELEV_F - 1) || Math.abs(e.x - e._ex) + Math.abs(e.y - e._ey) > 90) { e.ez = elevTop(e.x, e.y); e.ezv = 0; }
  e._ef = ELEV_F;
  let ez = e.ez || 0, o = elevProbe(e.x, e.y, ez, r), hit = 0;
  if (!o.near) { e.ez = 0; e.ezv = 0; e._gx = e._gy = 0; e._ex = e.x; e._ey = e.y; return 0; }
  const vel = e.vx !== undefined;
  if (ez > ELEV_ON && !o.inside && o.lv < 1e9) {
    e.x -= o.lnx * o.lv; e.y -= o.lny * o.lv;
    if (vel) { const vn = e.vx * o.lnx + e.vy * o.lny; if (vn > 0) { e.vx -= vn * o.lnx * 1.15; e.vy -= vn * o.lny * 1.15; hit = vn; } }
    o = elevProbe(e.x, e.y, ez, r);
  }
  if (o.bl > 0) {
    e.x += o.bnx * o.bl; e.y += o.bny * o.bl;
    if (vel) { const vn = e.vx * o.bnx + e.vy * o.bny; if (vn < 0) { e.vx -= vn * o.bnx * 1.15; e.vy -= vn * o.bny * 1.15; hit = Math.max(hit, -vn); } }
    o = elevProbe(e.x, e.y, ez, r);
  }
  const sup = o.sup;
  if (sup >= ez - 3) { ez = sup; e.ezv = 0; }
  else { e.ezv = (e.ezv || 0) - 900 * dt; ez = Math.max(sup, ez + e.ezv * dt); if (ez <= sup) e.ezv = 0; }
  e.ez = ez; e._ex = e.x; e._ey = e.y;
  const s = o.sS; if (s && ez - sup < 0.5) { const g = (s.hb - s.ha) / s.l2; e._gx = g * s.dx; e._gy = g * s.dy; } else e._gx = e._gy = 0;
  return hit;
}
// a car, every physics step (2-game.js): the slope pulls it back uphill, the body pitches with the road,
// a scrape along the rail costs a little speed and throws sparks
function elevVeh(v, dt) {
  if (v.ghost) return;
  const hit = elevMove(v, v.d.W / 2 + 1, dt);
  const gx = v._gx || 0, gy = v._gy || 0;
  if (gx || gy) { v.vx -= 330 * gx * dt; v.vy -= 330 * gy * dt; }
  v._ep = Math.atan(gx * Math.cos(v.a) + gy * Math.sin(v.a));
  if (hit > 40) { v.w *= 0.6; if (hit > 120 && typeof onVehicleImpact === 'function') onVehicleImpact(v, hit * 0.5, v.x, v.y, null); if (typeof sparkAt === 'function') sparkAt(v.x, v.y, v.ez + 4); }
}
// everyone on foot, once a frame (2-game.js): people, the player, zombies, police, gangs, friends
function elevUpdate(dt) {
  if (!ELEV.length) return;
  const lists = [peds, zombies, cops, gangers, raiders, mates, soldiers];
  for (const L of lists) for (const e of L) if (!e.inCar && e.state !== 'dead') elevMove(e, 6, dt);
  if (P.active) { if (P.car) { P.ez = P.car.ez || 0; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; } else elevMove(P, 7, dt); }
  ELEV_F++;
}
// two things are at the same level (they can touch, hit, shoot each other)
const sameLevel = (a, b) => Math.abs((a.ez || 0) - (b.ez || 0)) < 9;

/* ---------- cầu vịnh có dốc ---------- */
// CẦU VỊNH (the bay bridge of the ring road, 1h-island.js): it climbs from the shore to a deck high over the
// water, rises to a crest in the middle between two cable-stayed towers and runs down again onto the south's
// shore. The ring road's nodes there carry the height (n.ez) for the mesh (3r-island.js).
const BAY = { x0: -3700, x1: 120, top: 60, crest: 24, mid: -1700, towers: [-2300, -1100] };
function bayH(x) { return BAY.top * sstep(BAY.x0, BAY.x0 + 800, x) * sstep(BAY.x1, BAY.x1 - 1020, x) + BAY.crest * sstep(BAY.x0 + 800, BAY.mid, x) * sstep(BAY.x1 - 620, BAY.mid, x); }
const onBay = (x, y) => Math.abs(y - RING_BR.y) < 90 && x > BAY.x0 - 400 && x < BAY.x1 + 400;
if (ISLAND && RCHAIN.length) {
  const pts = [];
  for (let k = 0; k < RCHAIN.length; k++) {
    const n = RCHAIN[k]; if (!onBay(n.x, n.y)) continue;
    n.ez = bayH(n.x);
    if (!pts.length && k > 0) pts.push([RCHAIN[k - 1].x, RCHAIN[k - 1].y, 0]);
    pts.push([n.x, n.y, n.ez]);
    if (k + 1 < RCHAIN.length && !onBay(RCHAIN[k + 1].x, RCHAIN[k + 1].y)) pts.push([RCHAIN[k + 1].x, RCHAIN[k + 1].y, 0]);
  }
  if (pts.length > 1) BAY.E = elevAdd(pts, RW + 7, { kind: 'bay' });
  for (const L of lamps) if (onBay(L.x, L.y)) L.z = bayH(L.x);
}

/* ---------- cầu vượt thành phố ---------- */
// CẦU VƯỢT (người dùng yêu cầu: phân tầng đường đi): two streets of the city fly over the Đại lộ Đông Tây. From the
// junction north of the avenue the whole street climbs a walled ramp, crosses the avenue on a deck (the avenue's
// traffic runs on underneath) and comes down to the next junction south. The junction on the avenue no longer
// joins the street: in the graph the street's two ends link straight to each other (a new edge, e.fly), the old
// halves carry no traffic, the signals there go dark. FLY[k]: {x, j (the avenue's node), n, s, y0, y1, top}.
const FLY = [], FLY_TOP = 36, FLY_FLAT = 80, FLY_CLEAR = 33;
function flyH(F, y) { const a = Math.abs(y - AVE_Y); return a <= FLY_FLAT ? F.top : F.top * sstep(CELL - RW - 6, FLY_FLAT, a); }
(function () {
  const at = (x, y) => nodes.find(n => !n.land && Math.abs(n.x - x) < 1 && Math.abs(n.y - y) < 1);
  for (const x of [3 * CELL, 11 * CELL]) {
    const J = at(x, AVE_Y), N = at(x, AVE_Y - CELL), S = at(x, AVE_Y + CELL);
    if (!J || !N || !S || J.nb.length !== 4 || !J.nb.includes(N.id) || !J.nb.includes(S.id)) continue;
    const F = { x, j: J, n: N, s: S, y0: N.y, y1: S.y, top: FLY_TOP };
    // the graph: N and S meet over the avenue, J keeps only the avenue
    N.nb[N.nb.indexOf(J.id)] = S.id; S.nb[S.nb.indexOf(J.id)] = N.id;
    J.nb = J.nb.filter(i => i !== N.id && i !== S.id); J.lit = false; J.fly = F;
    for (const e of edges) if ((e.a === J.id || e.b === J.id) && (e.a === N.id || e.b === N.id || e.a === S.id || e.b === S.id)) { e.noTraffic = true; e.flyOld = true; }
    edges.push({ a: N.id, b: S.id, h: false, x0: x, y0: N.y, x1: x, y1: S.y, bridge: false, deck: true, fly: true });
    for (let k = signals.length - 1; k >= 0; k--) if (signals[k].node === J) signals.splice(k, 1);
    // the road: a point every 20 along the street
    const pts = [];
    for (let y = N.y + RW; y <= S.y - RW + 0.1; y += 20) pts.push([x, y, flyH(F, y)]);
    F.E = elevAdd(pts, RW - 2, { kind: 'fly', under: true, clear: FLY_CLEAR });
    // piers beside the avenue, lamps on the parapets over it
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) addCirc(x + sx * 22, AVE_Y + sy * 118, 5, 'post');
    for (const sy of [-1, 1]) lamps.push({ x: x + (sy > 0 ? RW + 1 : -RW - 1), y: AVE_Y + sy * 60, z: F.top + 5, a: sy > 0 ? Math.PI : 0 });
    FLY.push(F);
  }
})();
