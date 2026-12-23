/* ============ LEO TRÈO: climbing (user request) ============
   SPACE facing a house wall climbs it (up to LEO_MAX high); on the roofs one walks, runs, jumps the gaps, climbs
   the next wall, falls (and hurts oneself), and CTRL at the edge climbs back down. SPACE at a low fence goes over it.
   The roofs' heights come from the drawn models themselves: leoGrid() rasters every house model once from above,
   leoTop(x, y) = the height of whatever is built at that point (0 = nothing).
   While LEO.on the player ignores the 2D walls (sgrid): leoMove() alone says where one can step.
   Rooftop crates (LEO.cr): 26 seeded ones with a beam of light, refilled every real day. Save key `leo`. */
const LEO = { on: false, cl: null, hi: 0, got: {}, n: 0, ups: 0, cr: null, map: null, bs: null, msgT: 0, dir: null };
const LEO_MAX = 116, LEO_STEP = 5.5, LEO_NX = 16, LEO_NZ = 32, LGR = {}, LEO_C = 128;
const leoToday = () => Math.floor((Date.now() + 7 * 36e5) / 864e5);
// a model from above: the top of its triangles in 16 × 32 cells (model units; -1 = nothing there)
function leoGrid(name) {
  if (LGR[name]) return LGR[name];
  const D = kitData(name), { P: p, I } = D, W = LEO_NX, H = LEO_NZ, G1 = new Float32Array(W * H).fill(-1e6), sx = D.size[0] / W, sz = D.size[2] / H;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = (p[a] - D.mn[0]) / sx, az = (p[a + 2] - D.mn[2]) / sz, bx = (p[b] - D.mn[0]) / sx, bz = (p[b + 2] - D.mn[2]) / sz, cx = (p[c] - D.mn[0]) / sx, cz = (p[c + 2] - D.mn[2]) / sz;
    const ar = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(ar) < 1e-4) continue;
    const i1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx))), j1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz)));
    for (let j = Math.max(0, Math.floor(Math.min(az, bz, cz))); j <= j1; j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i <= i1; i++) {
      const x = i + 0.5, z = j + 0.5, u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / ar, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / ar;
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
      const y = p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1]); if (y > G1[i + j * W]) G1[i + j * W] = y;
    }
  }
  // a hole with roof on all four sides is filled (a light well would swallow the player inside the walls)
  const F = G1.slice(), ok = v => v > D.mn[1] + D.size[1] * 0.12;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (ok(G1[i + j * W])) continue; let lo = 1e9, n = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let q = i + di, r = j + dj; q >= 0 && q < W && r >= 0 && r < H; q += di, r += dj) if (ok(G1[q + r * W])) { n++; lo = Math.min(lo, G1[q + r * W]); break; }
    F[i + j * W] = n === 4 ? lo : -1e6;
  }
  return (LGR[name] = F);
}
function leoInit() {
  if (LEO.map) return; const M = LEO.map = new Map(), put = (x0, y0, x1, y1, e) => { for (let j = Math.floor(y0 / LEO_C); j <= Math.floor(y1 / LEO_C); j++) for (let i = Math.floor(x0 / LEO_C); i <= Math.floor(x1 / LEO_C); i++) { const k = i * 4096 + j, L = M.get(k); if (L) L.push(e); else M.set(k, [e]); } };
  for (const h of KH.all) put(h.M[3] - h.r * 1.5, h.M[11] - h.r * 1.5, h.M[3] + h.r * 1.5, h.M[11] + h.r * 1.5, { h, G: null });
  for (const b of buildings) {
    if (b.kind === 'stall' || (!b.open && (b.kind === 'house' || b.kind === 'civic' || b.kind === 'tower') && KIT_ON)) continue;
    const z = b.kind === 'container' ? b.lv * 26 : b.kind === 'canopy' ? 52 : b.open || b.kind === 'house' ? Math.max(b.open ? HOME_H + 14 : 0, b.z * HSCALE) + (b.roofType === 'flat' ? 2.5 : 0) : 400;
    put(b.x0, b.y0, b.x1, b.y1, { b, z, rh: b.roofType === 'tile' || b.roofType === 'tin' ? Math.min(b.x1 - b.x0, b.y1 - b.y0) * (b.roofType === 'tile' ? 0.34 : 0.2) : 0 });
  }
}
function leoTop(x, y) {
  if (!LEO.map) leoInit(); const L = LEO.map.get(Math.floor(x / LEO_C) * 4096 + Math.floor(y / LEO_C)); let t = 0; if (!L) return 0;
  for (const e of L) {
    if (e.h) {
      const h = e.h, dx = x - h.M[3], dz = y - h.M[11], D = h.D, i = Math.floor(((dx * h.ux[0] + dz * h.ux[1]) / h.sR - D.mn[0]) / D.size[0] * LEO_NX), j = Math.floor((-(dx * h.f[0] + dz * h.f[1]) / h.sF - D.mn[2]) / D.size[2] * LEO_NZ);
      if (i < 0 || j < 0 || i >= LEO_NX || j >= LEO_NZ) continue;
      t = Math.max(t, h.M[7] + h.sY * (e.G || (e.G = leoGrid(h.name)))[i + j * LEO_NX]);
    } else {
      const b = e.b; if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue; let z = e.z;
      if (e.rh) { const w = b.x1 - b.x0, d = b.y1 - b.y0, q = w >= d ? Math.abs(y - (b.y0 + b.y1) / 2) / (d / 2) : Math.abs(x - (b.x0 + b.x1) / 2) / (w / 2); z += e.rh * (1 - q); }
      t = Math.max(t, z);
    }
  }
  return t;
}
const leoFloor = (x, y) => Math.max(leoTop(x, y), groundZ(x, y));
const leoHigh = () => LEO.on && (P.ez || 0) + P.z > (LEO.cl ? 14 : 12);   // out of reach from the street
function leoCan() { return P.active && !P.car && !G.over && !P.jack && !P.board && !P.alight && P.downT <= 0 && !HOMES.inside && !MK.inside && !CV.k && !TR.ride && !AER.fly && !KARA.on && !CLP.sit && !(MGM.on && MGM.on.ez !== undefined) && (LEO.on || !((P.ez || 0) > 14 && Math.abs(P.ez - groundZ(P.x, P.y)) > 6)); }
function leoOff() { LEO.on = false; LEO.cl = null; P.z = 0; P.vz = 0; P._ef = ELEV_F; P._ex = P.x; P._ey = P.y; if ((P.ez || 0) < groundZ(P.x, P.y) + 14) P.ez = groundZ(P.x, P.y); }
function leoWay(c) { const dx = c.joy ? c.jx : c.mx, dy = c.joy ? c.jy : c.my, l = Math.hypot(dx || 0, dy || 0); return l > 0.1 ? [dx / l, dy / l] : [Math.cos(P.a), Math.sin(P.a)]; }
// the wall ahead: [distance, height above the feet] or null
function leoWall(dx, dy) { const z = P.ez || 0; for (let q = 4; q <= 18; q += 2) { const t = leoTop(P.x + dx * q, P.y + dy * q); if (t > z + 9) return [q, t - z]; } return null; }
function leoTry(c) {
  if (!leoCan() || P.crouch && P.cover) return false;
  const [dx, dy] = leoWay(c), W = leoWall(dx, dy); if (!W) return leoFence(dx, dy);
  const z0 = P.ez || 0, q = W[0]; let top = W[1] + z0, x1 = P.x + dx * (q + 4), y1 = P.y + dy * (q + 4); const t1 = leoTop(x1, y1);
  if (t1 > top + LEO_STEP) { x1 = P.x + dx * (q + 1); y1 = P.y + dy * (q + 1); } else top = Math.max(top, t1);
  if (top - z0 > LEO_MAX) { if (G.t > LEO.msgT) { LEO.msgT = G.t + 8; toast('Tường cao quá, tìm nhà thấp hơn mà leo'); } return false; }
  LEO.on = true; LEO.ups++; LEO.cl = { t: 0, T: Math.max(0.15, (top - z0 - 9) / 27), M: 0.55, x0: P.x, y0: P.y, wx: P.x + dx * Math.max(0, q - 5), wy: P.y + dy * Math.max(0, q - 5), x1, y1, z0, z1: top, a: Math.atan2(dy, dx) };
  P.z = P.vz = 0; P.vx = P.vy = 0; P.crouch = false; P.aiming = false; if (P.cover) coverLeave(); sfxJump(); return true;
}
// CTRL at the edge of a roof: over it and down the wall
function leoDown() {
  if (!LEO.on || LEO.cl || P.z > 0) return false; const z = P.ez;
  for (const o of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.3, -2.3, 3.14]) {
    const a = P.a + o, dx = Math.cos(a), dy = Math.sin(a);
    for (let q = 4; q <= 16; q += 2) {
      if (leoTop(P.x + dx * q, P.y + dy * q) > z - 9) continue;
      let x1 = P.x + dx * (q + 7), y1 = P.y + dy * (q + 7), f = leoFloor(x1, y1); if (f > z - 9) break;
      if (f < 4 && solidAt(x1, y1)) break;
      LEO.cl = { down: true, t: 0, M: 0.5, T: Math.max(0.15, (z - f - 9) / 40), x0: P.x, y0: P.y, x1, y1, z0: z, z1: f, a: a + Math.PI }; P.vx = P.vy = 0; P.crouch = false; return true;
    }
  }
  return false;
}
function leoClimb(dt) {
  const B = LEO.cl; if (P.downT > 0 || !P.active) { leoSlip(); return; } B.t += dt; P.vx = P.vy = 0; P.a = B.a; P.z = P.vz = 0;
  if (B.down) {
    const k = smooth01(B.t, 0, B.M), v = clamp((B.t - B.M) / B.T, 0, 1); P.x = lerp(B.x0, B.x1, k); P.y = lerp(B.y0, B.y1, k); P.ez = B.t < B.M ? B.z0 - 9 * k * k : lerp(B.z0 - 9, B.z1, v);
    if (B.t >= B.M + B.T) { LEO.cl = null; P.ez = B.z1; LEO.hi = P.ez; if (P.ez <= groundZ(P.x, P.y) + 0.6) leoOff(); }
  } else {
    const v = clamp(B.t / B.T, 0, 1), k = smooth01(B.t, B.T, B.T + B.M), u = smooth01(B.t, 0, 0.2); P.ez = B.t < B.T ? lerp(B.z0, B.z1 - 9, v) : lerp(B.z1 - 9, B.z1, smooth01(k, 0, 0.7));
    P.x = lerp(lerp(B.x0, B.wx, u), B.x1, smooth01(k, 0.35, 1)); P.y = lerp(lerp(B.y0, B.wy, u), B.y1, smooth01(k, 0.35, 1));
    if (B.t >= B.T + B.M) { LEO.cl = null; P.ez = B.z1; LEO.hi = P.ez; P.landT = 0.2; P.landK = 0.3; if (LEO.ups <= 2) toast(IN.touch ? 'Lên mái rồi · NHẢY để qua nhà bên, NÚP ở mép mái để leo xuống' : 'Lên mái rồi · SPACE nhảy qua nhà bên, CTRL ở mép mái để leo xuống', 4); }
  }
  if ((B.s = (B.s || 0) - dt) < 0) { B.s = 0.28; sfxStepLeo(); }
}
function sfxStepLeo() { if (AU.ctx) nz(0.07, 620 + Math.random() * 300, 0.09, 'bandpass', 1.1); }
// knocked off the wall: from here on one falls
function leoSlip() { const f = leoFloor(P.x, P.y), h = P.ez; LEO.cl = null; P.ez = f; P.z = Math.max(0, h - f); P.vz = 0; LEO.hi = h; }
// a step on the roofs, instead of footCollide(): (ox, oy) = where the player stood before
function leoMove(ox, oy) {
  if (LEO.cl) return; const h = (P.ez || 0) + P.z; let dx = P.x - ox, dy = P.y - oy; const l = Math.hypot(dx, dy);
  if (l > 60) { leoOff(); return; }   // moved by something else (a mission, a taxi)
  const ok = (ax, ay) => { const m = Math.hypot(ax, ay); if (m < 1e-6) return true; const x = ox + ax, y = oy + ay; return leoTop(x, y) <= h + LEO_STEP && leoTop(x + ax / m * 4, y + ay / m * 4) <= h + LEO_STEP; };
  if (!ok(dx, dy)) { if (ok(dx, 0)) { dy = 0; P.vy = 0; } else if (ok(0, dy)) { dx = 0; P.vx = 0; } else { dx = dy = 0; P.vx = P.vy = 0; } P.x = ox + dx; P.y = oy + dy; }
  const F = leoFloor(P.x, P.y), drop = h - F;
  if (drop <= 0 || (P.z <= 0 && P.vz <= 0 && drop < 7)) { P.ez = F; P.z = 0; } else { P.ez = F; P.z = drop; }
  if (P.z <= 0) { LEO.hi = P.ez; if (P.ez <= groundZ(P.x, P.y) + 0.6) { leoOff(); footCollide(); } } else LEO.hi = Math.max(LEO.hi, h);
}
// feet on something again (jumpStep): a long fall hurts, a very long one knocks down
function leoLand() {
  if (!LEO.on) return; const d = LEO.hi - P.ez; LEO.hi = P.ez; if (d < 34) return;
  const k = clamp((d - 34) / 95, 0.04, 1); sfxThud(P.x, P.y); camShake(4 + 8 * k); hurtPlayer(PLAYER_HP * 0.95 * k * (P.armor > 0 ? 1.1 : 1)); if (d > 55 && P.hp > 0) P.downT = 0.9 + 1.4 * k;
}
// a low fence (one can see over it) in the way: over it
function leoFence(dx, dy) {
  if (LEO.on || P.vault) return false; const qs = querySolids(P.x, P.y, 22);
  for (const o of qs) {
    if (o.sight || o.hill) continue; const w = o.x1 - o.x0, d = o.y1 - o.y0; if (!o.ob && (Math.min(w, d) > 14 || Math.max(w, d) > 320)) continue;
    let q0 = 0, q1 = 0; for (let q = 2; q < 34; q += 1) { const i = solidPush(o, P.x + dx * q, P.y + dy * q, 0.5).pen > 0; if (i && !q0) q0 = q; if (!i && q0) { q1 = q; break; } }
    if (!q0 || !q1 || q0 > 14) continue; const x1 = P.x + dx * (q1 + 8), y1 = P.y + dy * (q1 + 8);
    if (solidAt(x1, y1) || circAt(x1, y1, 7) || anyVehicleNear(x1, y1, 9) || buildings.some(b => b.open && P.x > b.x0 && P.x < b.x1 && P.y > b.y0 && P.y < b.y1)) continue;
    P.vault = { t: 0, T: 0.8, x0: P.x, y0: P.y, x1, y1, h: 9.5, a: Math.atan2(dy, dx) }; P.crouch = false; sfxJump(); return true;
  }
  return false;
}
/* ---------- shooting from a roof ---------- */
// how far a bullet from height h0 falling k per unit goes before a house or the ground stops it
function leoRay(x, y, dx, dy, range, h0, k) { for (let t = 8; t < range; t += 8) { const f = leoFloor(x + dx * t, y + dy * t); if (h0 + k * t < f) return t; } return range; }
function leoShot(x, y, dx, dy, range, own) {   // [first point where it is low enough to hit somebody, range]
  const h0 = (P.ez || 0) + 13, D = Math.max(12, dist(x, y, AIMPT.x, AIMPT.y)), k = ((P.ez || 0) + AIMPT.h - h0) / D, R = leoRay(x, y, dx, dy, range, h0, k);
  let t = 0; if (k < 0) t = Math.max(0, (h0 - 24) / -k); else if (h0 > 24) t = R; const h = t < R ? rayHit(x + dx * t, y + dy * t, dx, dy, R - t, own) : null; if (h) h.t += t; return [h, R];
}
/* ---------- the crates up there ---------- */
function leoCrates() {
  if (LEO.cr) return LEO.cr; LEO.cr = []; if (!KH.all.length) { LEO.cr = null; return []; }
  const rnd = mulberry32(9177), L = KH.all.filter(h => h.o.vn && h.x > 200 && h.x < SPAN - 200 && h.z > 200 && h.z < SPAN - 200 && h.top > 48 && h.top < 108);
  for (let n = 0; n < 4000 && LEO.cr.length < 26; n++) {
    const h = L[Math.floor(rnd() * L.length)], a = (rnd() - 0.5) * 0.6, b = (rnd() - 0.5) * 0.6, x = h.x + h.ux[0] * a * h.r + h.f[0] * b * h.r, y = h.z + h.ux[1] * a * h.r + h.f[1] * b * h.r, z = leoTop(x, y);
    if (z < 40 || z > LEO_MAX - 6 || LEO.cr.some(c => dist2(c.x, c.y, x, y) < 520 * 520)) continue;
    if ([[7, 0], [-7, 0], [0, 7], [0, -7], [12, 0], [0, 12]].some(q => Math.abs(leoTop(x + q[0], y + q[1]) - z) > 1.5)) continue;
    if (!leoWays(x, y, z)) continue;
    LEO.cr.push({ id: LEO.cr.length, x, y, z });
  }
  return LEO.cr;
}
// can one get up there from the street: some straight way out on which every wall is low enough
function leoWays(x, y, z) {
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; let p = z, ok = true; for (let q = 5; q < 260; q += 5) { const f = leoTop(x + Math.cos(a) * q, y + Math.sin(a) * q); if (p - f > LEO_MAX || f - p > LEO_MAX) { ok = false; break; } p = f; if (f < 1 && !solidAt(x + Math.cos(a) * (q + 8), y + Math.sin(a) * (q + 8))) return ok; } }
  return false;
}
const leoFull = c => LEO.got[c.id] !== leoToday();
function leoTake(c) {
  const first = LEO.got[c.id] === undefined; LEO.got[c.id] = leoToday(); LEO.n++; const n = 1500 + 500 * (c.id % 6); G.money += n; xpGain(first ? 30 : 12, 'Thùng trên mái');
  const m = typeof cheRoof === 'function' ? cheRoof(c.id) : ''; sfxPickup(); const k = Object.keys(LEO.got).length;
  floatText(P.x, P.y, '+' + fmtMoney(n)); toast('Thùng trên mái ' + k + '/' + LEO.cr.length + m, 3.4);
  if (first && k === LEO.cr.length) { G.money += 60000; bigMsg('CHÚA TỂ MÁI NHÀ', 'Tìm đủ ' + k + ' thùng · thưởng 60.000₫, mở khăn bịt mặt bóng đêm ở tiệm quần áo', 'good', 5); }
  save();
}
function leoTick(dt) {
  if (LEO.on && (P.car || !P.active || G.over)) leoOff();
  if (G.state !== 'play' || ZG.on) return;
  if (LEO.on && !LEO.cl) for (const c of leoCrates()) if (leoFull(c) && dist2(c.x, c.y, P.x, P.y) < 13 * 13 && Math.abs((P.ez || 0) + P.z - c.z) < 14) leoTake(c);
}
function leoHint() {
  if (!P.active || P.car) return null; const j = IN.touch ? 'CHẠM NHẢY' : 'NHẤN SPACE', d = IN.touch ? 'CHẠM NÚP' : 'NHẤN CTRL';
  if (LEO.on) { if (LEO.cl || LEO.ups > 6 || P.z > 0) return null; const W = leoWall(Math.cos(P.a), Math.sin(P.a)); return W && W[1] <= LEO_MAX ? [j + ': LEO TIẾP', false] : [d + ' Ở MÉP MÁI: LEO XUỐNG', false]; }
  if (!LEO.cr || !leoCan()) return null; const near = LEO.cr.some(c => leoFull(c) && dist2(c.x, c.y, P.x, P.y) < 170 * 170); if (!near && LEO.ups > 2) return null;
  const W = leoWall(Math.cos(P.a), Math.sin(P.a)); return W && W[1] <= LEO_MAX ? [j + ': LEO LÊN MÁI' + (near ? ' · TRÊN KIA CÓ THÙNG ĐỒ' : ''), false] : null;
}
function leoDraw() {
  if (ZG.on) return; if (!PM.leoBox) { const q = new Geo(), w = rgb01('#8a5a2c'), e = rgb01('#caa04a'); q.box(-4, 0, -4, 4, 6.5, 4, w, rgb01('#a06c38')); for (const s of [-1, 1]) { q.box(s * 3.2 - 0.5, -0.1, -4.2, s * 3.2 + 0.5, 6.8, 4.2, e); } q.box(-0.9, 3, 4, 0.9, 5, 4.5, e); PM.leoBox = glInst(q, 30); }
  const f = 0.75 + 0.25 * Math.sin(G.t * 2.4);
  for (const c of leoCrates()) {
    if (!leoFull(c) || dist2(c.x, c.y, P.x, P.y) > 1500 * 1500 || !inViewAt(c.x, c.y, 40, c.z + 120)) continue;
    instPush(PM.leoBox, c.x, c.z, c.y, c.id, 0, 0, 1, 1, 1, 1, 0.12); qPush(QB.beam, c.x, c.z + 6, c.y, 4.5, c.x, c.z + 150, c.y, AT.beam, 1, 0.78, 0.3, 0.5 * f);
  }
}
/* ---------- the climber's body (rpPerson) ----------
   o.leo = [phase, mantle 0..1]: hands and feet take turns on the wall; over the edge the hands press down */
const _leoP = [0, 0];
function leoPoseK() { const B = LEO.cl; if (!B) return undefined; _leoP[0] = P.ez * 0.26; _leoP[1] = B.down ? 1 - smooth01(B.t, 0, B.M) : smooth01(B.t, B.T, B.T + B.M * 0.8); return _leoP; }
function leoPose(st, o) {
  const s = Math.sin(o[0]), m = o[1], N = RG[RB.neck][7], hp = RG[RB.hips][7], up = 1 - m;
  rpReach('R', -0.2, lerp(N + 0.16 + 0.17 * s, hp + 0.02, m), 0.34, -1, -0.3, -0.2, 1); rpReach('L', 0.2, lerp(N + 0.16 - 0.17 * s, hp + 0.02, m), 0.34, 1, -0.3, -0.2, 1);
  if (up > 0.05 || m < 0.95) { voLeg('l', 0.13, hp - 0.6 + 0.17 * s, 0.24, 0.5, 0, 1, up); voLeg('r', -0.13, hp - 0.6 - 0.17 * s + 0.35 * m * up * 4, 0.24, -0.5, 0, 1, Math.max(up, Math.sin(m * Math.PI))); }
}
function leoSaveData() { return { got: LEO.got, n: LEO.n, u: LEO.ups }; }
function leoRestore(d) { LEO.on = false; LEO.cl = null; LEO.got = {}; LEO.n = LEO.ups = 0; if (!d || typeof d !== 'object') return; if (d.got && typeof d.got === 'object') for (const k in d.got) if (+k >= 0 && +k < 26 && Number.isFinite(d.got[k])) LEO.got[+k] = d.got[k]; LEO.n = Math.max(0, d.n | 0); LEO.ups = Math.max(0, d.u | 0); }
