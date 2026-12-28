/* ---------- đi trên núi ---------- */
// ĐI TRÊN NÚI (người dùng yêu cầu: xe leo dốc núi thật). Hills used to be walls. Now the player (on foot or at the
// wheel), their men and whoever chases them go up: everything stands on the ground as it is drawn (groundZ, the
// same triangles as the mesh), the slope pulls a car back, tyres lose their hold where it is too steep for that
// kind of car (HILL_LIM: height per unit of way), and at speed a car flies off a crest and lands (elevMove).
// NPC drivers still take a hill for a wall and keep to the roads (HILL in 1-core.js).
const _gnd = { gx: 0, gy: 0 };
// the drawn ground of the hills at a point (0: flat land, water, the streets) and its slope in _gnd
function groundZ(x, y) {
  _gnd.gx = _gnd.gy = 0;
  if (!HILL.on || !ISL_READY || tienFlat(x, y)) return 0;
  let H, nx, ny, s, i, j, u, v, odd, n = 1;
  if (x >= LAND.x0 && x < LAND.x1 && y >= LAND.y0 && y < LAND.y1) {
    H = LG.h; nx = LG.nx; ny = LG.ny; s = LG.s; const fx = (x - LAND.x0) / s, fy = (y - LAND.y0) / s; i = Math.floor(fx); j = Math.floor(fy); u = fx - i; v = fy - j; odd = 5;
  } else {
    if (x > 0 && x < SPAN && y > 0 && y < SPAN) return 0;   // the city: flat
    H = WG.h; nx = WG.nx; ny = WG.ny; s = WG.s; const fx = (x - WG.ox) / s, fy = (y - WG.oy) / s; i = Math.floor(fx); j = Math.floor(fy);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return 0;
    const f = WG.f, k = i + j * nx; if (f[k] && f[k + 1] && f[k + nx] && f[k + nx + 1]) return 0;
    // the mesh has 80-unit cells in the open, 40-unit ones by Gia Lâm and by a road on a slope (3r-island.js)
    const bi = i & ~1, bj = j & ~1;
    if (bi + 2 < nx && bj + 2 < ny) {
      let fine = !!(WG.fine && WG.fine[bi + bj * nx]);
      for (let b = 0; b <= 2 && !fine; b++) for (let a = 0; a <= 2; a++) if (f[bi + a + (bj + b) * nx] === 2) { fine = true; break; }
      if (!fine) { n = 2; i = bi; j = bj; }
    }
    u = (fx - i) / n; v = (fy - j) / n; odd = 17;
  }
  if (i >= nx - 1 || j >= ny - 1) return 0;
  const k = i + j * nx, a = H[k], b = H[k + n], d = H[k + n * nx], c = H[k + n + n * nx];
  if (a <= 0 && b <= 0 && c <= 0 && d <= 0) return 0;
  let h, gu, gv;
  if (hash3(i, j, odd) & 1) { if (u >= v) { gu = b - a; gv = c - b; } else { gu = c - d; gv = d - a; } h = a + gu * u + gv * v; }
  else if (u + v <= 1) { gu = b - a; gv = d - a; h = a + gu * u + gv * v; }
  else { gu = c - d; gv = c - b; h = c - gu * (1 - u) - gv * (1 - v); }
  if (odd === 17) h -= 0.25;
  if (h <= 0) return 0;
  _gnd.gx = gu / (s * n); _gnd.gy = gv / (s * n);
  return h;
}
// what a thing at height ez stands on here: the road or the hill
function supZ(x, y, ez) { const g = groundZ(x, y); return Math.max(elevProbe(x, y, Math.max(ez, g), 0).sup, g); }

// may this one go through the wall of a hill? (sp: solidPush; its centre already inside: it is up there)
function hillPass(e, sp) {
  if (!HILL.on) return false;
  if (e === P || e === P.car || sp.inside) return true;
  return !e.d && HILL.open && dist2(e.x, e.y, P.x, P.y) < 700 * 700;
}
// seeing and shooting while the player is up: the ground itself is in the way or not
function hillClear(ax, ay, bx, by) {
  const L = dist(ax, ay, bx, by), n = Math.ceil(L / 16), za = Math.max(groundZ(ax, ay), elevTop(ax, ay)) + 14, zb = Math.max(groundZ(bx, by), elevTop(bx, by)) + 14;
  for (let k = 1; k < n; k++) { const t = k / n; if (groundZ(ax + (bx - ax) * t, ay + (by - ay) * t) > lerp(za, zb, t)) return false; }
  return true;
}
function hillRay(x, y, dx, dy, range) {
  // the player's shot goes to the aim point, anyone else's to the player
  const mine = dist2(x, y, P.x, P.y) < 400, tx = mine ? AIMPT.x : P.x, ty = mine ? AIMPT.y : P.y, D = Math.max(20, dist(x, y, tx, ty));
  const z0 = Math.max(groundZ(x, y), elevTop(x, y)) + 13, k = (Math.max(groundZ(tx, ty), elevTop(tx, ty)) + 9 - z0) / D;
  for (let t = 10; t < range; t += 10) if (groundZ(x + dx * t, y + dy * t) > z0 + k * t + 2) return t;
  return range;
}

// how steep a slope each kind of car still climbs
const HILL_LIM = { moto: 1, suv: 0.92, suv_lx: 0.92, pickup_lb: 0.92, moto_xl: 0.4, police: 0.74, hatch: 0.7, sedan: 0.68, taxi: 0.68, sport: 0.55, van: 0.55, apc: 0.98, bus: 0.42 };
function hillVeh(v, gx, gy, dt) {
  const s = Math.hypot(gx, gy);
  v._trac = 1;
  if (v._land) {
    const hit = v._land; v._land = 0; HILL.hops++;
    if (hit > 110) { if (v.sus) v.sus.yv -= Math.min(16, hit * 0.05); if (v === P.car) { camShake(Math.min(9, hit * 0.03)); sfxThud(v.x, v.y); } for (let k = 0; k < 6; k++) addPart('puff', v.x + rr(-14, 14), v.y + rr(-14, 14), rr(-40, 40), rr(-40, 40), rr(0.4, 0.8), rr(4, 8)); }
    if (hit > 330) damageVehicle(v, Math.min(30, (hit - 330) * 0.08), null);
  }
  if (s < 0.01) return;
  const slow = Math.hypot(v.vx, v.vy) < 14;
  if (s < 0.8 && !v.driver && !v.dead) { if (slow) v.vx = v.vy = 0; else { const k = Math.exp(-dt * 6); v.vx *= k; v.vy *= k; } return; }   // left there with the handbrake on
  if (slow && s < 0.8 && v.dead) { v.vx = v.vy = 0; return; }
  if (slow && s < 0.3 && Math.abs(v.throttle) < 0.05) { v.vx = v.vy = 0; return; }        // a gentle slope: it stays put
  const lim = (HILL_LIM[v.model] || HILL_LIM[v.type] || 0.68) * (1 - 0.18 * G.wet) * (v.surf === SURF.snow ? 0.75 : 1), over = s - lim;
  v._trac = clamp(1 - over / 0.3, 0, 1);
  const pull = 330 + (over > 0 ? Math.min(420, over * 620) / s : 0);
  v.vx -= pull * gx * dt; v.vy -= pull * gy * dt;
  // stuck with the gas on
  if (v === P.car && over > 0.1 && v.throttle > 0.4 && gx * Math.cos(v.a) + gy * Math.sin(v.a) > 0.3 && v.speed < 60) {
    if (G.t > HILL.tipT) { HILL.tipT = G.t + 25; toast('Dốc quá, bánh trượt! Lái chéo sườn núi, lấy đà hoặc đi xe máy, SUV.'); }
    if (Math.random() < 0.3) addPart('puff', v.x - Math.cos(v.a) * v.d.L * 0.4, v.y - Math.sin(v.a) * v.d.L * 0.4, rr(-30, 30), rr(-30, 30), rr(0.4, 0.8), rr(4, 7));
  }
}

// once a frame, after everyone has moved (elevUpdate)
function hillUpdate(dt) {
  HILL.open = HILL.on && P.active && !!P._hl && P.ez > 3;
  if (P.active && P.car) { P._hl = P.car._hl; HILL.open = HILL.on && !!P._hl && P.ez > 3; if (P.car._air) HILL.air += dt; }
  else if (P.active && P._hl && P.z <= 0) {
    // on foot: slower uphill, and past about 50° the feet slip
    const gx = P._gx || 0, gy = P._gy || 0, s = Math.hypot(gx, gy);
    if (s > 0.05) {
      const up = P.vx * gx + P.vy * gy; if (up > 0) { const k = Math.min(0.55, 0.45 * up / Math.max(20, Math.hypot(P.vx, P.vy))) * dt; P.x -= P.vx * k; P.y -= P.vy * k; }
      if (s > 1.25) { const k = Math.min(170, (s - 1.25) * 190) * dt / s; P.x -= gx * k; P.y -= gy * k; }
    }
  }
  for (const v of vehicles) vehTilt(v, dt);
}
// how a car lies on the road under its wheels: pitch _ep, roll _er, a lift _el over a dip, and its plane's slope
// _tx, _ty (its shadow and the glow of its lamps lie on that plane)
function vehTilt(v, dt) {
  const ez = v.ez || 0;
  if (v._ex === undefined && !v.sleep) return;
  if (v.sleep && v._stx === v.x && v._sty === v.y) return;
  const L = v.d.L * 0.38, W = Math.max(4, v.d.W * 0.42), c = Math.cos(v.a), s = Math.sin(v.a);
  let tp = 0, tr = 0, tl = 0;
  if (v._air) { tp = clamp((v.ezv || 0) / Math.max(150, v.speed || 0), -0.5, 0.5) * 0.7; tr = 0; }
  else if (ez > 0.05 || elevProbe(v.x, v.y, ez, 30).near || groundZ(v.x + c * L, v.y + s * L) > 0 || groundZ(v.x - c * L, v.y - s * L) > 0) {
    if (dist2(v.x, v.y, cam.x, cam.y) > 1600 * 1600) tp = (v._gx || 0) * c + (v._gy || 0) * s;
    else {
      // (a corner over an edge, off the road: the plane under the middle instead)
      const gx = v._gx || 0, gy = v._gy || 0, at = (dx, dy) => { const p = ez + gx * dx + gy * dy, z = supZ(v.x + dx, v.y + dy, ez); return Math.abs(z - p) > 14 ? p : z; };
      const f = at(c * L, s * L), b = at(-c * L, -s * L), r = at(-s * W, c * W), l = at(s * W, -c * W);
      tp = (f - b) / (2 * L); tr = (r - l) / (2 * W); tl = clamp(Math.max((f + b) / 2, (r + l) / 2) - ez, 0, 6);
    }
  }
  const k = v.sleep || !(dt > 0) ? 1 : 1 - Math.exp(-dt * (v._air ? 3 : 14));
  const q = v._tp || 0, w = v._tr || 0;
  v._tp = q + (tp - q) * k; v._tr = w + (tr - w) * k; v._el = (v._el || 0) + (tl - (v._el || 0)) * k;
  if (Math.abs(v._tp) < 1e-4 && !tp) v._tp = 0; if (Math.abs(v._tr) < 1e-4 && !tr) v._tr = 0; if (v._el < 0.01 && !tl) v._el = 0;
  v._ep = Math.atan(v._tp); v._er = -Math.atan(v._tr);
  v._tx = v._tp * c - v._tr * s; v._ty = v._tp * s + v._tr * c;
  if (v.sleep) { v._stx = v.x; v._sty = v.y; }
}
// the height of a car's plane at a point near it, and how well the road ahead of it (len) still lies on it (1..0)
function slopeZ(v, x, y) { return (v.ez || 0) + (v._el || 0) + (v._tx || 0) * (x - v.x) + (v._ty || 0) * (y - v.y); }
function slopeFit(v, len) {
  if (v._air) return 0;
  const c = Math.cos(v.a), s = Math.sin(v.a), ez = v.ez || 0; let bad = 0;
  if (ez < 0.05 && !v._tp && !elevProbe(v.x, v.y, ez, 30).near) return groundZ(v.x + c * len, v.y + s * len) > 1 ? 0.3 : 1;
  for (const q of [0.45, 0.8]) { const d = v.d.L / 2 + len * q, x = v.x + c * d, y = v.y + s * d, z = slopeZ(v, x, y); bad = Math.max(bad, Math.abs(z - supZ(x, y, z + 6))); }
  return 1 - smoothstep(1, 6, bad);
}
// the camera's tilt on a slope, seen along the view (3d-view.js)
function camSlope(yaw, dt) {
  const v = P.car, gx = v ? v._tx || 0 : P._gx || 0, gy = v ? v._ty || 0 : P._gy || 0, t = clamp(Math.atan(gx * Math.cos(yaw) + gy * Math.sin(yaw)) * 0.85, -0.75, 0.6);
  CAM.slope = (CAM.slope || 0) + (t - (CAM.slope || 0)) * (1 - Math.exp(-dt * 4));
  return CAM.slope;
}
// the pines on the slopes are in the way now (only their trunks)
for (const T of ISL_TREES) if (T.pine) addCirc(T.x, T.y, 2.4, 'tree');
