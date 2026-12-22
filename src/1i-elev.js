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
  if (!o.near) { e.ez = beachZ(e.x, e.y); e.ezv = 0; e._gx = e._gy = 0; e._ex = e.x; e._ey = e.y; return 0; }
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
  const sup = o.sup || beachZ(e.x, e.y);   // the shelving beach (6zm-places.js)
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
  beachVeh(v, dt);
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
    F.E = elevAdd(pts, RW - 2, { kind: 'fly', under: true, clear: FLY_CLEAR });
    // piers beside the avenue, lamps on the parapets over it
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) addCirc(x + sx * 22, AVE_Y + sy * 118, 5, 'post');
    for (const sy of [-1, 1]) lamps.push({ x: x + (sy > 0 ? RW + 1 : -RW - 1), y: AVE_Y + sy * 60, z: F.top + 5, a: sy > 0 ? Math.PI : 0 });
    FLY.push(F);
  }
})();

/* ---------- đường đèo ---------- */
// ĐƯỜNG ĐÈO (người dùng yêu cầu: đường đèo lên núi): a hairpin road leaves the ring road north of the north and
// climbs the northern range in five legs to a lookout on the ridge, the sea to the north and the island below.
// The mountain is reshaped along it (the ground near the road sits at the road, the slope between two legs
// joins them), so it runs in cuts and on shoulders; rails both sides hold everything on it.
const DEO = { w: 36, r: 100, grade: 0.12, pts: [], E: null, plaza: null, top: 0 };
// a polyline with every corner rounded to radius r, points about `step` apart
function filletPath(cp, r, step) {
  const raw = [[cp[0][0], cp[0][1]]];
  for (let i = 1; i < cp.length; i++) {
    const A = cp[i - 1], B = cp[i], C = cp[i + 1];
    if (!C) { raw.push([B[0], B[1]]); break; }
    const l1 = Math.hypot(B[0] - A[0], B[1] - A[1]), l2 = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const ux = (B[0] - A[0]) / l1, uy = (B[1] - A[1]) / l1, vx = (C[0] - B[0]) / l2, vy = (C[1] - B[1]) / l2;
    const th = Math.acos(clamp(ux * vx + uy * vy, -1, 1)), t = r * Math.tan(th / 2), side = ux * vy - uy * vx > 0 ? 1 : -1;
    const tx = B[0] - ux * t, ty = B[1] - uy * t, cx = tx - uy * side * r, cy = ty + ux * side * r;
    raw.push([tx, ty]);
    const a0 = Math.atan2(ty - cy, tx - cx), n = Math.max(2, Math.ceil(th * r / step));
    for (let k = 1; k <= n; k++) { const a = a0 + side * th * k / n; raw.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  }
  const out = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    const A = out[out.length - 1], B = raw[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.ceil(L / step);
    if (L < 2) continue;
    for (let k = 1; k <= n; k++) out.push([A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n]);
  }
  return out;
}
if (ISLAND && RPTS.length) {
  // the foot: the ring road's point nearest above the range's middle
  let foot = RCHAIN[0], sd = 1e9;
  for (const n of RCHAIN) { const d = Math.abs(n.x - 3450) + (n.y < -7000 || n.y > -6000 ? 1e6 : 0); if (d < sd) { sd = d; foot = n; } }
  const S = [foot.x, foot.y];
  const X0 = 2300, X1 = 3500, cp = [[S[0], S[1]], [S[0], -6700], [X0, -6700], [X0, -6900], [X1, -6900], [X1, -7100], [X0, -7100], [X0, -7300], [X1, -7300], [X1, -7470]];
  const P2 = filletPath(cp, DEO.r, 20);
  // height: the climb eases in at the foot and out at the top (the grade integrated along the road)
  let L = 0; const sAt = [0];
  for (let i = 1; i < P2.length; i++) { L += Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); sAt.push(L); }
  let h = 0; DEO.pts = P2.map((p, i) => {
    if (i) { const s = (sAt[i] + sAt[i - 1]) / 2; h += DEO.grade * sstep(10, 90, s) * sstep(L, L - 150, s) * (sAt[i] - sAt[i - 1]); }
    return [p[0], p[1], i === 0 ? 0 : h];
  });
  DEO.top = h; DEO.len = L;
  DEO.E = elevAdd(DEO.pts, DEO.w, { kind: 'pass' });
  // the lookout: a round terrace on the ridge at the road's end
  const Z = { x: X1, y: -7560, r: 95, h };
  Z.E = elevAdd([[Z.x, Z.y + 20, h], [Z.x, Z.y - 20, h]], Z.r, { kind: 'lookout' });
  DEO.plaza = Z;
  // reshape the mountain: near the road the ground is at the road; between legs it joins them (weights falling
  // off steeply with distance), blending back to the mountain within ~240 of the road
  const pts = DEO.pts.concat([[Z.x, Z.y, h], [Z.x - 50, Z.y, h], [Z.x + 50, Z.y, h], [Z.x, Z.y - 50, h], [Z.x, Z.y + 50, h]]);
  const W = DEO.w, M = 300, near = (x, y) => { let d = 1e9; for (const p of pts) { const e = Math.hypot(x - p[0], y - p[1]); if (e < d) d = e; } return d; };
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const p of pts) { bx0 = Math.min(bx0, p[0]); by0 = Math.min(by0, p[1]); bx1 = Math.max(bx1, p[0]); by1 = Math.max(by1, p[1]); }
  const i0 = Math.floor((bx0 - M - WG.ox) / WG.s), i1 = Math.ceil((bx1 + M - WG.ox) / WG.s), j0 = Math.floor((by0 - M - WG.oy) / WG.s), j1 = Math.ceil((by1 + M - WG.oy) / WG.s);
  for (let j = Math.max(0, j0); j <= Math.min(WG.ny - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(WG.nx - 1, i1); i++) {
    const k = i + j * WG.nx; if (WG.f[k]) continue;
    const x = WG.ox + i * WG.s, y = WG.oy + j * WG.s; let sw = 0, sh = 0, dm = 1e9;
    for (const p of pts) {
      const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (d2 > 520 * 520) continue;
      const d = Math.sqrt(d2), wt = 1 / (d2 + 100) ** 3; sw += wt; sh += wt * p[2]; if (d < dm) dm = d;
    }
    if (!sw) continue;
    const pr = Math.hypot(x - Z.x, y - Z.y) - Z.r, d = Math.min(dm - W, pr);
    const kk = 1 - sstep(20, 240, d); if (kk <= 0) continue;
    const nh = lerp(WG.h[k], sh / sw - 1.5, kk);
    WG.m[k] = Math.max(0, WG.m[k] + nh - WG.h[k]); WG.h[k] = nh;
  }
  // pines: none on the road, the rest stand on the new ground
  for (let k = ISL_TREES.length - 1; k >= 0; k--) {
    const T = ISL_TREES[k]; if (!T.pine) continue;
    const d = near(T.x, T.y); if (d > W + 300) continue;
    if (d < W + 40 || Math.hypot(T.x - Z.x, T.y - Z.y) < Z.r + 40) ISL_TREES.splice(k, 1); else T.z = wildAt(T.x, T.y) - 3;
  }
  // lamps on the outer side of the hairpins and round the lookout
  for (let i = 30; i < DEO.pts.length - 5; i += 26) {
    const A = DEO.pts[i - 1], B = DEO.pts[i + 1], p = DEO.pts[i], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, s = (i / 26) % 2 ? 1 : -1;
    lamps.push({ x: p[0] - dy / l * (W + 9) * s, y: p[1] + dx / l * (W + 9) * s, z: p[2], a: Math.atan2(dx / l * s * -1, dy / l * s) });
  }
  for (let a = 0.6; a < TAU - 0.5; a += TAU / 5) lamps.push({ x: Z.x + Math.sin(a) * (Z.r + 6), y: Z.y - Math.cos(a) * (Z.r + 6), z: h, a: Math.atan2(Math.cos(a), -Math.sin(a)) });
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
      if (keep && run === null) run = x; else if (!keep && run !== null) { addSolid(run, o.y0, x, o.y1); run = null; }
    }
  }
  DEO.cut = hit.size;
  // the road graph: a node at the foot (the ring road's), one every few points on the bends and every ~180 on
  // the straights, the last at the middle of the lookout. Its nodes are "town" nodes: narrow lanes (tw), slow
  // and braking for each bend (2-game.js); dead end at the top, so the cars turn round on the lookout
  const Q = DEO.pts, turnAt = i => { if (i < 1 || i > Q.length - 2) return 0; const ax = Q[i][0] - Q[i - 1][0], ay = Q[i][1] - Q[i - 1][1], bx = Q[i + 1][0] - Q[i][0], by = Q[i + 1][1] - Q[i][1]; return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)); };
  const add = (x, y, box) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: 0, lit: false, land: true, xg: true, town: true, tw: 30, box, deo: true }; nodes.push(n); return n; };
  const link = (A, B) => {
    A.nb.push(B.id); B.nb.push(A.id);
    const e = { a: A.id, b: B.id, h: Math.abs(A.y - B.y) < 1, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false, land: true, ring: true, town: true, w: 30, deo: true };
    edges.push(e); REDGES.push(e);
  };
  DEO.nodes = [foot]; let last = 0;
  for (let i = 3; i < Q.length - 1; i++) {
    const bend = turnAt(i) > 0.05 || turnAt(i + 2) > 0.05 || turnAt(i - 2) > 0.05;
    if (i - last >= (bend ? 3 : 9) && Q.length - 1 - i >= 3) { const n = add(Q[i][0], Q[i][1], 0); link(DEO.nodes[DEO.nodes.length - 1], n); DEO.nodes.push(n); last = i; }
  }
  { const n = add(Q[Q.length - 1][0], Q[Q.length - 1][1], 0); link(DEO.nodes[DEO.nodes.length - 1], n); DEO.nodes.push(n); }
  { const n = add(Z.x, Z.y, 60); link(DEO.nodes[DEO.nodes.length - 1], n); DEO.nodes.push(n); DEO.topNode = n; }
  foot.box = undefined;
  // NPC cars come up here too: the road counts in the ring road's distance (spawnTraffic draws from REDGES near it)
  for (let i = 0; i + 1 < Q.length; i += 4) {
    const b = Q[Math.min(Q.length - 1, i + 4)], sg = [Q[i][0], Q[i][1], b[0], b[1]]; RSEG.push(sg);
    for (let gi = Math.floor((Math.min(sg[0], sg[2]) - 400) / RSG_S); gi <= Math.floor((Math.max(sg[0], sg[2]) + 400) / RSG_S); gi++)
      for (let gj = Math.floor((Math.min(sg[1], sg[3]) - 400) / RSG_S); gj <= Math.floor((Math.max(sg[1], sg[3]) + 400) / RSG_S); gj++) { const k = gi * 100003 + gj; let L = RSG.get(k); if (!L) RSG.set(k, L = []); L.push(sg); }
  }
}
