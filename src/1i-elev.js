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
  const o = _ep; o.sup = 0; o.sS = o.sE = o.lE = null; o.inside = false; o.lv = 1e9; o.bl = 0; o.near = false;
  const L = ELG.get(Math.floor(x / ELG_S) * 100003 + Math.floor(y / ELG_S)); if (!L) return o;
  let cH = 0, cS = null, cE = null;   // the best round end of a piece (it only fills the outside of a bend)
  for (let k = 0; k < L.length; k += 2) {
    const E = L[k], s = L[k + 1];
    const t0 = ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2, t = clamp(t0, 0, 1), ex = x - s.ax - s.dx * t, ey = y - s.ay - s.dy * t, d = Math.hypot(ex, ey);
    if (d > E.w + r + 30) continue;
    const h = s.ha + (s.hb - s.ha) * t;
    o.near = true;
    if (d <= E.w && h <= ez + ELEV_STEP) { if (t0 === t) { if (h > o.sup) { o.sup = h; o.sS = s; o.sE = E; } } else if (h > cH) { cH = h; cS = s; cE = E; } }
    let nx, ny; if (d > 0.01) { nx = ex / d; ny = ey / d; } else { nx = -s.dy / s.l; ny = s.dx / s.l; }
    if (Math.abs(h - ez) < 8) { const xs = d - (E.w - r); if (xs <= 0) o.inside = true; else if (xs < o.lv) { o.lv = xs; o.lnx = nx; o.lny = ny; o.lE = E; } }
    if (ez <= ELEV_ON && h > ez + ELEV_STEP && (!E.under || h < E.clear)) { const pen = E.w + r + 4 - d; if (pen > o.bl) { o.bl = pen; o.bnx = nx; o.bny = ny; } }
  }
  // the piece under the wheels counts, not the end of its neighbour (that made stairs of a slope)
  if (cH > o.sup && !(cE === o.sE && cH - o.sup < 20)) { o.sup = cH; o.sS = cS; o.sE = cE; }
  // in the air over its own road (off the crest of a bridge): only the sides hold it, not the piece of road ahead that
  // happens to be at its height (cars at speed used to stop dead at the top of the way down)
  if (!o.inside && o.lE && o.lE === o.sE && ez - o.sup >= 8) {
    const s = o.sS, q = ((x - s.ax) * -s.dy + (y - s.ay) * s.dx) / s.l, xs = Math.abs(q) - (o.sE.w - r);
    if (xs <= 0) o.inside = true; else { const k = Math.sign(q) / s.l; o.lv = xs; o.lnx = -s.dy * k; o.lny = s.dx * k; }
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
  return Math.max(best, groundZ(x, y));
}
// move one thing by its road: rails, the walls under ramps, standing on the road or falling to it.
// Returns how hard it hit a rail (speed into it), for the sparks and the dents.
function elevMove(e, r, dt) {
  if ((e._ef !== ELEV_F && e._ef !== ELEV_F - 1) || Math.abs(e.x - e._ex) + Math.abs(e.y - e._ey) > 90) { e.ez = elevTop(e.x, e.y); e.ezv = 0; e._rd = false; e._air = false; }
  e._ef = ELEV_F;
  const g0 = groundZ(e.x, e.y); let ez = Math.max(e.ez || 0, g0), o = elevProbe(e.x, e.y, ez, r), hit = 0;
  if (!o.near && !(g0 > 0) && !(e._hl && ez > 0.5)) { e._hl = e._rd = e._air = false; e.ez = beachZ(e.x, e.y); e.ezv = 0; e._gx = e._gy = 0; e._ex = e.x; e._ey = e.y; return 0; }
  const vel = e.vx !== undefined;
  // the rails hold what is on the road; a car or a man coming down the hillside gets over them onto it
  if (o.inside) e._rd = true; else if (o.lv > 1e8 || ez <= ELEV_ON) e._rd = false;
  if (ez > ELEV_ON && e._rd && !o.inside && o.lv < 1e9) {
    e.x -= o.lnx * o.lv; e.y -= o.lny * o.lv;
    if (vel) { const vn = e.vx * o.lnx + e.vy * o.lny; if (vn > 0) { e.vx -= vn * o.lnx * 1.15; e.vy -= vn * o.lny * 1.15; hit = vn; } }
    o = elevProbe(e.x, e.y, ez, r);
  }
  if (o.bl > 0) {
    e.x += o.bnx * o.bl; e.y += o.bny * o.bl;
    if (vel) { const vn = e.vx * o.bnx + e.vy * o.bny; if (vn < 0) { e.vx -= vn * o.bnx * 1.15; e.vy -= vn * o.bny * 1.15; hit = Math.max(hit, -vn); } }
    o = elevProbe(e.x, e.y, ez, r);
  }
  // the ground of the hills (1j-hill.js); a road stands a little above it
  const g = groundZ(e.x, e.y), hgx = _gnd.gx, hgy = _gnd.gy, hill = g > 0 && g > o.sup + 1.2;
  const sup = hill ? g : o.sup || beachZ(e.x, e.y);   // the shelving beach (6zm-places.js)
  e._hl = hill || (o.sup === 0 && ez > sup + 0.5 && !!e._hl);
  const sp = vel ? Math.hypot(e.vx, e.vy) : 60;
  if (e.hop && sp > 90) {
    // a car at speed flies off a crest: it keeps the climbing speed it had on the ground, and gravity takes it down
    const g3 = 330, free = ez + (e.ezv || 0) * dt - g3 * dt * dt / 2;
    if (free > sup + 0.02) { e.ezv = (e.ezv || 0) - g3 * dt; ez = free; if (ez - sup > 2.2) e._air = true; }
    else {
      const was = e.ezv || 0, gx = hill ? hgx : o.sS ? (o.sS.hb - o.sS.ha) / o.sS.l2 * o.sS.dx : 0, gy = hill ? hgy : o.sS ? (o.sS.hb - o.sS.ha) / o.sS.l2 * o.sS.dy : 0;
      e.ezv = clamp(gx * e.vx + gy * e.vy, -500, 300);
      if (e._air) { e._land = e.ezv - was; e._air = false; }
      ez = sup;
    }
  }
  else if (sup >= ez - (e._hl ? Math.max(3, sp * dt * 2) : 3)) { ez = sup; e.ezv = 0; e._air = false; }
  else { e.ezv = (e.ezv || 0) - 900 * dt; ez = Math.max(sup, ez + e.ezv * dt); if (ez <= sup) e.ezv = 0; }
  e.ez = ez; e._ex = e.x; e._ey = e.y;
  const s = o.sS; if (hill) { if (ez - sup < 0.5) { e._gx = hgx; e._gy = hgy; } else e._gx = e._gy = 0; }
  else if (s && ez - sup < 0.5) { const g = (s.hb - s.ha) / s.l2; e._gx = g * s.dx; e._gy = g * s.dy; } else e._gx = e._gy = 0;
  return hit;
}
// a car, every physics step (2-game.js): the slope pulls it back uphill, the body pitches with the road,
// a scrape along the rail costs a little speed and throws sparks
function elevVeh(v, dt) {
  if (v.ghost) return;
  v.hop = v.driver === 'player' && !v.dead;
  const hit = elevMove(v, v.d.W / 2 + 1, dt);
  const gx = v._gx || 0, gy = v._gy || 0;
  if (v._hl) hillVeh(v, gx, gy, dt);
  else { v._trac = 1; if (gx || gy) { v.vx -= 330 * gx * dt; v.vy -= 330 * gy * dt; } }
  beachVeh(v, dt);
  if (hit > 40) { v.w *= 0.6; if (hit > 120 && typeof onVehicleImpact === 'function') onVehicleImpact(v, hit * 0.5, v.x, v.y, null); if (typeof sparkAt === 'function') sparkAt(v.x, v.y, v.ez + 4); }
}
// everyone on foot, once a frame (2-game.js): people, the player, zombies, police, gangs, friends
function elevUpdate(dt) {
  if (!ELEV.length) return;
  const lists = [peds, zombies, cops, gangers, raiders, mates, soldiers];
  for (const L of lists) for (const e of L) if (!e.inCar && e.state !== 'dead') elevMove(e, 6, dt);
  if (P.active && !LEO.on && !TR.ride && !(MGM.on && MGM.on.ez !== undefined)) { if (P.car) { P.ez = P.car.ez || 0; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; } else elevMove(P, 7, dt); }
  cvLift();   // the cave (6zzl-hangdong.js)
  ELEV_F++;
  hillUpdate(dt);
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
  if (pts.length > 1) BAY.E = elevAdd(pts, HWY + 7, { kind: 'bay' });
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
    F.E = elevAdd(pts, CRW - 1, { kind: 'fly', under: true, clear: FLY_CLEAR });
    // piers beside the avenue, lamps on the parapets over it
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) addCirc(x + sx * 22, AVE_Y + sy * 118, 5, 'post');
    for (const sy of [-1, 1]) lamps.push({ x: x + (sy > 0 ? CRW + 2 : -CRW - 2), y: AVE_Y + sy * 60, z: F.top + 5, a: sy > 0 ? Math.PI : 0 });
    FLY.push(F);
  }
})();

/* ---------- đường đèo ---------- */
// ĐÈO SÓNG MÂY (người dùng yêu cầu: đường đèo lên núi; đường đèo phải dài, nhiều kiểu đoạn cua). A road over the
// northern range with two feet on the ring road. Up from the west foot (DEO.up): long sweepers, a chicane, a
// horseshoe, stacked hairpins, a spiral that climbs over itself, a viaduct over a ravine, a tightening bend, the
// lookout on the ridge. Down to the east foot (DEO.dn): the ridge run with its crests and dips, blind bends, a
// zigzag of hairpins, a long S. DEO.pts is the way up (its last point is at the lookout), DEO.down the way down.
// The mountain is reshaped along it, so it runs in cuts and on shoulders; rails both sides hold everything on it.
const DEO = { w: 36, name: 'ĐÈO SÓNG MÂY', pts: [], down: [], E: null, E2: null, plaza: null, top: 0, bends: [] };
// a polyline with every corner i rounded to radius cp[i][2] (or r), points about `step` apart; mk gets, for every
// corner, the place in the result where its bend is
function filletPath(cp, r, step, mk) {
  const raw = [[cp[0][0], cp[0][1], 0]];
  for (let i = 1; i < cp.length; i++) {
    const A = cp[i - 1], B = cp[i], C = cp[i + 1];
    if (!C) { raw.push([B[0], B[1], i]); break; }
    const R = B[2] || r, l1 = Math.hypot(B[0] - A[0], B[1] - A[1]), l2 = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const ux = (B[0] - A[0]) / l1, uy = (B[1] - A[1]) / l1, vx = (C[0] - B[0]) / l2, vy = (C[1] - B[1]) / l2;
    const th = Math.acos(clamp(ux * vx + uy * vy, -1, 1)), t = R * Math.tan(th / 2), side = ux * vy - uy * vx > 0 ? 1 : -1;
    const tx = B[0] - ux * t, ty = B[1] - uy * t, cx = tx - uy * side * R, cy = ty + ux * side * R;
    raw.push([tx, ty, i - 0.5]);
    const a0 = Math.atan2(ty - cy, tx - cx), n = Math.max(2, Math.ceil(th * R / step));
    for (let k = 1; k <= n; k++) { const a = a0 + side * th * k / n; raw.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, k * 2 >= n && (k - 1) * 2 < n ? i : -1]); }
  }
  const out = [raw[0].slice(0, 2)]; if (mk) mk[0] = 0;
  for (let i = 1; i < raw.length; i++) {
    const A = out[out.length - 1], B = raw[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.ceil(L / step);
    if (L >= 2) for (let k = 1; k <= n; k++) out.push([A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n]);
    if (mk && B[2] >= 0 && B[2] === Math.floor(B[2])) mk[B[2]] = out.length - 1;
  }
  return out;
}
// the height of the ground as it is drawn in one 40-unit cell (two triangles; which way it is cut: hash h & 1)
// at u, v (0..1 across the cell): the three corners it hangs on (index offsets a, b) and their weights
const _tc = [0, 0, 0], _tw = [0, 0, 0];
function triCorners(odd, u, v, nx) {   // corners as offsets from the cell's first vertex: 0, 1, nx, nx + 1
  if (odd) { if (u >= v) { _tc[0] = 0; _tc[1] = 1; _tc[2] = nx + 1; _tw[0] = 1 - u; _tw[1] = u - v; _tw[2] = v; } else { _tc[0] = 0; _tc[1] = nx + 1; _tc[2] = nx; _tw[0] = 1 - v; _tw[1] = u; _tw[2] = v - u; } }
  else if (u + v <= 1) { _tc[0] = 0; _tc[1] = 1; _tc[2] = nx; _tw[0] = 1 - u - v; _tw[1] = u; _tw[2] = v; }
  else { _tc[0] = 1; _tc[1] = nx + 1; _tc[2] = nx; _tw[0] = 1 - v; _tw[1] = u + v - 1; _tw[2] = 1 - u; }
}
// ĐƯỜNG KHÔNG BỊ NÚI ĐÈ (người dùng báo lỗi: đường bị núi đè). Q: places on roads [x, y, highest the ground may be].
// Where the drawn ground stands higher, the corners of that triangle come down just enough; a few rounds, since
// neighbours share corners. G: the height grid {s, nx, ny, h}, ox/oy its corner, seed its mesh's hash. Returns how many places were wrong.
function clearGround(G, ox, oy, seed, Q) {
  let first = 0;
  for (let round = 0; round < 40; round++) {
    let bad = 0;
    for (const q of Q) {
      const fx = (q[0] - ox) / G.s, fy = (q[1] - oy) / G.s, i = Math.floor(fx), j = Math.floor(fy); if (i < 0 || j < 0 || i >= G.nx - 1 || j >= G.ny - 1) continue;
      triCorners(hash3(i, j, seed) & 1, fx - i, fy - j, G.nx);
      const k = i + j * G.nx, h = _tw[0] * G.h[k + _tc[0]] + _tw[1] * G.h[k + _tc[1]] + _tw[2] * G.h[k + _tc[2]];
      if (h <= q[2] + 0.05) continue;
      bad++; const f = (h - q[2]) / (_tw[0] ** 2 + _tw[1] ** 2 + _tw[2] ** 2);
      for (let a = 0; a < 3; a++) G.h[k + _tc[a]] -= f * _tw[a];
    }
    if (!round) first = bad; if (!bad) break;
  }
  return first;
}
if (ISLAND && RPTS.length) {
  // the feet: the ring road's points nearest above x 3450 and x 7300
  const footAt = fx => { let f = RCHAIN[0], sd = 1e9; for (const n of RCHAIN) { const d = Math.abs(n.x - fx) + (n.y < -7000 || n.y > -6000 ? 1e6 : 0); if (d < sd) { sd = d; f = n; } } return f; };
  const foot = footAt(3450), foot2 = footAt(7300), Z = { x: 3500, y: -7560, r: 95 };
  // corners: [x, y, radius, height there] (a corner without a height lies on the line between its neighbours);
  // br: from this corner to the next the road is a bridge
  const UP = [[foot.x, foot.y, 0, 0], [foot.x, -6790, 150], [2750, -7000, 420, 62], [1950, -6860, 400], [1150, -7070, 300, 165],
    [800, -6940, 130], [450, -7090, 130, 210], [100, -6950, 130], [-250, -7070, 130, 255], [-760, -7000, 145], [-760, -7320, 145, 325],
    [350, -7300, 98, 385], [350, -7500, 98, 402], [-350, -7500, 98, 455], [-350, -7700, 98, 472], [250, -7710, 250], [850, -7540, 300, 505],
    [1470, -7560, 128, 522], [1470, -7822, 128, 545], [1205, -7822, 128, 568], [1205, -7390, 130, 604], [1750, -7400, 260, 630], [2400, -7570, 300, 640],
    [2950, -7420, 230, 655], [3500, -7330, 112, 697], [Z.x, Z.y + 90, 0, 706]];
  const DN = [[Z.x + 90, Z.y, 0, 706], [4200, -7640, 480, 660], [4900, -7460, 480, 690], [5600, -7660, 380, 612], [6300, -7480, 340, 620],
    [6880, -7690, 210, 548], [7480, -7560, 180, 480], [8350, -7560, 104, 385], [8350, -7345, 104, 367], [7600, -7300, 98, 281], [7600, -7100, 98, 263],
    [8300, -7080, 98, 182], [8300, -6880, 98, 164], [7780, -6860, 190, 100], [foot2.x, -6900, 180, 36], [foot2.x, foot2.y, 0, 0]];
  // plan and height: straight between the corners' heights, then smoothed along the road (crests and dips are round)
  const road = cp => {
    const mk = [], P2 = filletPath(cp, 100, 20, mk), sAt = [0]; let L = 0;
    for (let i = 1; i < P2.length; i++) { L += Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); sAt.push(L); }
    const key = []; cp.forEach((c, i) => { if (c[3] !== undefined) key.push([sAt[mk[i]], c[3]]); });
    // flat until it is clear of the ring road: no rail in the way of a car turning there
    if (key[0][1] === 0) key.splice(1, 0, [HWY + 45, 0]); else key.splice(key.length - 1, 0, [L - HWY - 45, 0]);
    const lin = s => { if (s <= 0) return key[0][1]; if (s >= L) return key[key.length - 1][1]; let k = 1; while (k < key.length - 1 && key[k][0] < s) k++; const A = key[k - 1], B = key[k]; return lerp(A[1], B[1], clamp((s - A[0]) / (B[0] - A[0]), 0, 1)); };
    const e0 = key[0][1], e1 = key[key.length - 1][1];
    const pts = P2.map((p, i) => { const w = Math.min(150, sAt[i], L - sAt[i]); let h = 0; for (let k = -6; k <= 6; k++) h += lin(sAt[i] + w * k / 6); return [p[0], p[1], i === 0 ? e0 : i === P2.length - 1 ? e1 : h / 13]; });
    return { pts, mk, L, sAt };
  };
  const U = road(UP), D = road(DN);
  DEO.pts = U.pts; DEO.down = D.pts; DEO.len = U.L; DEO.len2 = D.L; DEO.top = 706; DEO.foot = foot; DEO.foot2 = foot2; DEO.mk = [U.mk, D.mk];
  // bridges: [first point, last point] on the way up: the viaduct, and the spiral where it passes over the road below it
  const X = { x: 1205, y: -7552 }; let c0 = -1; for (let i = U.mk[18]; i < U.mk[20]; i++) if (c0 < 0 || Math.hypot(DEO.pts[i][0] - X.x, DEO.pts[i][1] - X.y) < Math.hypot(DEO.pts[c0][0] - X.x, DEO.pts[c0][1] - X.y)) c0 = i;
  DEO.br = [[c0 - 5, c0 + 5, 'over'], [U.mk[21] + 4, U.mk[22] + 6, 'ravine']];
  const brAt = i => { for (const b of DEO.br) if (i > b[0] && i < b[1]) return b; return null; };
  DEO.brAt = brAt;
  DEO.E = elevAdd(DEO.pts, DEO.w, { kind: 'pass' }); DEO.E2 = elevAdd(DEO.down, DEO.w, { kind: 'pass' });
  // the lookout: a round terrace on the ridge between the two
  Z.h = DEO.top; const h = Z.h;
  Z.E = elevAdd([[Z.x, Z.y + 20, h], [Z.x, Z.y - 20, h]], Z.r, { kind: 'lookout' });
  DEO.plaza = Z;
  // everything that is road up here, in buckets: [x, y, height of the road, height the ground is drawn to (null: none, a bridge over a road)]
  const pts = [], BK = new Map(), BS = 200;
  DEO.pts.forEach((p, i) => { const b = brAt(i); pts.push([p[0], p[1], p[2], !b ? p[2] : b[2] === 'over' ? null : p[2] - 190 * Math.sin(Math.PI * (i - b[0]) / (b[1] - b[0])) ** 0.7]); });
  for (const p of DEO.down) pts.push([p[0], p[1], p[2], p[2]]);
  for (const [ox, oy] of [[0, 0], [-50, 0], [50, 0], [0, -50], [0, 50]]) pts.push([Z.x + ox, Z.y + oy, h, h]);
  for (const p of pts) { const k = Math.floor(p[0] / BS) * 100003 + Math.floor(p[1] / BS); let L = BK.get(k); if (!L) BK.set(k, L = []); L.push(p); }
  const each = (x, y, R, f) => { for (let a = Math.floor((x - R) / BS); a <= Math.floor((x + R) / BS); a++) for (let b = Math.floor((y - R) / BS); b <= Math.floor((y + R) / BS); b++) { const L = BK.get(a * 100003 + b); if (L) for (const p of L) f(p); } };
  const W = DEO.w, M = 300, near = (x, y) => { let d = 1e9; each(x, y, 340, p => { const e = Math.hypot(x - p[0], y - p[1]); if (e < d) d = e; }); return d; };
  DEO.near = near;
  // reshape the mountain: near the road the ground is at the road; between legs it joins them (weights falling
  // off steeply with distance), blending back to the mountain within ~240 of the road. It keeps off the ring road.
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const p of pts) { bx0 = Math.min(bx0, p[0]); by0 = Math.min(by0, p[1]); bx1 = Math.max(bx1, p[0]); by1 = Math.max(by1, p[1]); }
  const i0 = Math.floor((bx0 - M - WG.ox) / WG.s), i1 = Math.ceil((bx1 + M - WG.ox) / WG.s), j0 = Math.floor((by0 - M - WG.oy) / WG.s), j1 = Math.ceil((by1 + M - WG.oy) / WG.s);
  for (let j = Math.max(0, j0); j <= Math.min(WG.ny - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(WG.nx - 1, i1); i++) {
    const k = i + j * WG.nx; if (WG.f[k]) continue;
    const x = WG.ox + i * WG.s, y = WG.oy + j * WG.s; let sw = 0, sh = 0, dm = 1e9;
    each(x, y, 460, p => { if (p[3] === null) return; const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2, wt = 1 / (d2 + 100) ** 3; sw += wt; sh += wt * p[3]; if (d2 < dm) dm = d2; });
    if (!sw) continue;
    const pr = Math.hypot(x - Z.x, y - Z.y) - Z.r, d = Math.min(Math.sqrt(dm) - W, pr), kk = 1 - sstep(20, 240, d); if (kk <= 0) continue;
    const nh = lerp(WG.h[k], (sh / sw - 1.5) * sstep(HWY + 10, HWY + 260, ringDist(x, y)), kk);
    WG.m[k] = Math.max(0, WG.m[k] + nh - WG.h[k]); WG.h[k] = nh;
  }
  // chỗ nào còn trồi lên đường thì hạ xuống: the pass (its full width with the shoulders), the lookout, the ring road and its spurs
  const Q = [], across = (P, w, hh, step) => { for (let i = 0; i + 1 < P.length; i++) { const A = P[i], B = P[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = Math.max(1, Math.ceil(l / step)); for (let k = 0; k <= n; k++) for (let u = -w; u <= w; u += w / 4) Q.push([lerp(A[0], B[0], k / n) - (B[1] - A[1]) / l * u, lerp(A[1], B[1], k / n) + (B[0] - A[0]) / l * u, hh(A, B, k / n)]); } };
  across(DEO.pts, W + 7, (A, B, t) => lerp(A[2], B[2], t) - 0.9, 10); across(DEO.down, W + 7, (A, B, t) => lerp(A[2], B[2], t) - 0.9, 10);
  for (let r = 0; r <= Z.r + 6; r += 12) for (let a = 0; a < TAU; a += 12 / Math.max(12, r)) Q.push([Z.x + Math.cos(a) * r, Z.y + Math.sin(a) * r, h - 0.9]);
  across(RPTS, HWY + 14, () => 0, 14); for (const [i, x, y] of RSPURS) across([RPTS[i], [x, y]], RW + 8, () => 0, 14);
  // fine: which 80-unit blocks of the mesh are drawn in 40-unit cells (3r-island.js): those by a road on a slope and
  // the ones next to them; where a fine block meets a coarse one the corner in between lies on the coarse edge
  const nx = WG.nx; WG.fine = new Uint8Array(nx * WG.ny);
  for (const q of Q) { const i = Math.floor((q[0] - WG.ox) / 80) * 2, j = Math.floor((q[1] - WG.oy) / 80) * 2; for (let b = -2; b <= 2; b += 2) for (let a = -2; a <= 2; a += 2) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii + 2 >= nx || jj + 2 >= WG.ny) continue; WG.fine[ii + jj * nx] = 1; } }
  for (let j = 0; j + 2 < WG.ny; j += 2) for (let i = 0; i + 2 < nx; i += 2) {
    const k = i + j * nx; if (!WG.fine[k]) continue; let any = false;
    for (let b = -2; b <= 4 && !any; b++) for (let a = -2; a <= 4; a++) { const q = clamp(i + a, 0, nx - 1) + clamp(j + b, 0, WG.ny - 1) * nx; if (WG.m[q] > 0.05) { any = true; break; } }
    if (!any) WG.fine[k] = 0;   // flat land by the ring road: no need
  }
  DEO.fixed = clearGround(WG, WG.ox, WG.oy, 17, Q);
  const mid = (k, a, b) => { if (!WG.f[k]) WG.h[k] = (WG.h[a] + WG.h[b]) / 2; };
  for (let j = 2; j + 4 < WG.ny; j += 2) for (let i = 2; i + 4 < nx; i += 2) {
    const k = i + j * nx; if (WG.fine[k]) continue;
    if (WG.fine[k - 2]) mid(k + nx, k, k + 2 * nx); if (WG.fine[k + 2]) mid(k + 2 + nx, k + 2, k + 2 + 2 * nx);
    if (WG.fine[k - 2 * nx]) mid(k + 1, k, k + 2); if (WG.fine[k + 2 * nx]) mid(k + 1 + 2 * nx, k + 2 * nx, k + 2 + 2 * nx);
  }
  for (let k = 0; k < WG.h.length; k++) if (WG.m[k] > 0 && WG.h[k] < WG.m[k]) WG.m[k] = Math.max(0, WG.h[k]);
  // Gia Lâm's ground: its roads (dykes and the foot of the range stood over them in places)
  const QL = []; for (const e of edges) {
    if (!e.land || e.bridge || e.deo || e.ring) continue; const A = nodes[e.a], B = nodes[e.b], l = Math.hypot(B.x - A.x, B.y - A.y), w = (e.w || (e.ridge ? 26 : 44)) + 4; if (l < 1 || !inLandBox((A.x + B.x) / 2, (A.y + B.y) / 2)) continue;
    for (let s = 0; s <= l; s += 10) for (let u = -1; u <= 1; u += 0.25) QL.push([A.x + (B.x - A.x) * s / l - (B.y - A.y) / l * w * u, A.y + (B.y - A.y) * s / l + (B.x - A.x) / l * w * u, 0]);
  }
  DEO.fixedLand = clearGround(LG, LAND.x0, LAND.y0, 5, QL);
  for (let k = 0; k < WG.h.length; k++) if (WG.f[k] === 2) { const i = k % nx, j = (k - i) / nx; WG.h[k] = terrainAt(WG.ox + i * WG.s, WG.oy + j * WG.s); }
  // pines: none on the road, the rest stand on the new ground
  for (let k = ISL_TREES.length - 1; k >= 0; k--) {
    const T = ISL_TREES[k]; if (!T.pine) continue;
    const d = near(T.x, T.y); if (d > W + 300) continue;
    if (d < W + 40 || Math.hypot(T.x - Z.x, T.y - Z.y) < Z.r + 40) ISL_TREES.splice(k, 1); else T.z = wildAt(T.x, T.y) - 3;
  }
  // more of them beside the pass, on the slopes that are not too steep
  withRng(7213, () => { for (let t = 0, n = 0; t < 2600 && n < 420; t++) {
    const p = pts[Math.floor(srand() * pts.length)], a = srand() * TAU, r = sr(W + 46, W + 230), x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r;
    if (near(x, y) < W + 42 || ringDist(x, y) < HWY + 40 || Math.hypot(x - Z.x, y - Z.y) < Z.r + 40) continue;
    const g = wildAt(x, y); if (g < 12 || Math.abs(wildAt(x + 20, y) - g) + Math.abs(wildAt(x, y + 20) - g) > 26) continue;
    ISL_TREES.push({ x, y, z: g - 4, pine: true, h: sr(50, 86), r: sr(12, 19) }); n++;
  } });
  // lamps on alternate sides and round the lookout
  for (const P of [DEO.pts, DEO.down]) for (let i = 30; i < P.length - 5; i += 26) {
    const A = P[i - 1], B = P[i + 1], p = P[i], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, s = (i / 26) % 2 > 1 ? 1 : -1;
    const x = p[0] - dy / l * (W + 9) * s, y = p[1] + dx / l * (W + 9) * s; let ok = true; each(x, y, W + 12, q => { if (Math.hypot(q[0] - x, q[1] - y) < W + 4) ok = false; }); if (!ok) continue;
    lamps.push({ x, y, z: p[2], a: Math.atan2(dx / l * s * -1, dy / l * s) });
  }
  for (let a = 0.6; a < TAU - 0.5; a += TAU / 5) if (Math.abs(a - Math.PI / 2) > 0.5) lamps.push({ x: Z.x + Math.sin(a) * (Z.r + 6), y: Z.y - Math.cos(a) * (Z.r + 6), z: h, a: Math.atan2(Math.cos(a), -Math.sin(a)) });
  ELEV_SURF = true;
  // the hill walls along the road go (cars, people and the drivers' feelers would meet them up on the road);
  // the rows of wall are cut where they cross the road's strip
  const cut = (x, y) => near(x, y) < W + 70 || Math.hypot(x - Z.x, y - Z.y) < Z.r + 70;
  const hit = new Set();
  for (const o of solids) if (o.sight && !o.ob && o.y1 - o.y0 === WG.s && o.x1 > bx0 - M && o.x0 < bx1 + M && o.y1 > by0 - M && o.y0 < by1 + M && !inContent((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2)) {
    for (let x = o.x0; x < o.x1; x += WG.s) if (cut(x + WG.s / 2, o.y0 + WG.s / 2)) { hit.add(o); break; }
  }
  for (const o of hit) {
    solids.splice(solids.indexOf(o), 1);
    for (let gy = gIdx(o.y0); gy <= gIdx(o.y1); gy++) for (let gx = gIdx(o.x0); gx <= gIdx(o.x1); gx++) { const c = sgrid[gx + gy * SGN], q = c.indexOf(o); if (q >= 0) c.splice(q, 1); }
    let run = null;
    for (let x = o.x0; x <= o.x1; x += WG.s) {
      const keep = x < o.x1 && !cut(x + WG.s / 2, o.y0 + WG.s / 2);
      if (keep && run === null) run = x; else if (!keep && run !== null) { addHill(run, o.y0, x, o.y1); run = null; }
    }
  }
  DEO.cut = hit.size;
  // the road graph: from the west foot over the lookout to the east foot; a node every few points on the bends and
  // every ~180 on the straights. Its nodes are "town" nodes: narrow lanes (tw), slow and braking for each bend
  // (2-game.js); n.dz: the road's height there (nearestLandNode, two levels at the spiral)
  const add = (x, y, box, dz) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: 0, lit: false, land: true, xg: true, town: true, tw: 30, box, deo: true, dz }; nodes.push(n); return n; };
  const link = (A, B) => {
    A.nb.push(B.id); B.nb.push(A.id);
    const e = { a: A.id, b: B.id, h: Math.abs(A.y - B.y) < 1, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false, land: true, ring: true, town: true, w: 30, deo: true };
    edges.push(e); REDGES.push(e);
  };
  const chain = (Q, first) => {
    const turnAt = i => { if (i < 1 || i > Q.length - 2) return 0; const ax = Q[i][0] - Q[i - 1][0], ay = Q[i][1] - Q[i - 1][1], bx = Q[i + 1][0] - Q[i][0], by = Q[i + 1][1] - Q[i][1]; return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)); };
    const N = [first]; let last = 0;
    for (let i = 3; i < Q.length - 1; i++) {
      const bend = turnAt(i) > 0.03 || turnAt(i + 2) > 0.03 || turnAt(i - 2) > 0.03;
      if (i - last >= (bend ? 3 : 9) && Q.length - 1 - i >= 3) { const n = add(Q[i][0], Q[i][1], 0, Q[i][2]); link(N[N.length - 1], n); N.push(n); last = i; }
    }
    return N;
  };
  DEO.nodes = chain(DEO.pts, foot);
  { const p = DEO.pts[DEO.pts.length - 1], n = add(p[0], p[1], 0, h); link(DEO.nodes[DEO.nodes.length - 1], n); DEO.nodes.push(n); }
  { const n = add(Z.x, Z.y, 60, h); link(DEO.nodes[DEO.nodes.length - 1], n); DEO.nodes.push(n); DEO.topNode = n; }
  { const p = DEO.down[0], n = add(p[0], p[1], 0, h); link(DEO.topNode, n); DEO.nodes2 = [DEO.topNode, ...chain(DEO.down, n)]; link(DEO.nodes2[DEO.nodes2.length - 1], foot2); DEO.nodes2.push(foot2); }
  foot.box = undefined; foot2.box = undefined;
  LAND_LABELS.push({ x: DEO.plaza.x, y: DEO.plaza.y - 190, t: DEO.name });
  // NPC cars come up here too: the road counts in the ring road's distance (spawnTraffic draws from REDGES near it)
  for (const Q of [DEO.pts, DEO.down]) for (let i = 0; i + 1 < Q.length; i += 4) {
    const b = Q[Math.min(Q.length - 1, i + 4)], sg = [Q[i][0], Q[i][1], b[0], b[1]]; RSEG.push(sg);
    for (let gi = Math.floor((Math.min(sg[0], sg[2]) - 400) / RSG_S); gi <= Math.floor((Math.max(sg[0], sg[2]) + 400) / RSG_S); gi++)
      for (let gj = Math.floor((Math.min(sg[1], sg[3]) - 400) / RSG_S); gj <= Math.floor((Math.max(sg[1], sg[3]) + 400) / RSG_S); gj++) { const k = gi * 100003 + gj; let L = RSG.get(k); if (!L) RSG.set(k, L = []); L.push(sg); }
  }
}

if (ISLAND) lmConnect();
