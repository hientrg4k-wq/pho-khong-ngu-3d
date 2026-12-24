/* =====================================================================
   MÁU TRÊN NGƯỜI (người dùng yêu cầu: NPC bị bắn trúng thì đổ máu ngay trên người)
   A bullet leaves a wound on the body itself. The place is found once, on the scan at rest (its own
   space: cm, y up, facing +z), so it stays on the same bit of cloth through every pose. The shader
   (FS_LIT, skin) soaks the cloth round it and lets it run down; the wounds of a person travel in the
   last texels of their bone row (RP_KD + 3 ..). Zombies have a body of their own (3w3-zombie.js).
   ===================================================================== */
const MAU_N = 5;                                    // wounds shown on one person
const MAU = { m: new Map(), V: [], life: 150 };     // look -> { w: [{x,y,z,R,L,t}], e, t, dr, st }

// the points of model mi at rest: [x, y, z, ...] in cm, and its height
function mauPts(mi) {
  if (MAU.V[mi]) return MAU.V[mi];
  const V = b64Arr((RPD.m[mi] || ZMD.m[mi - RPD.m.length]).v, Uint8Array), D = new DataView(V.buffer), n = V.length / 28, p = new Float32Array(n * 3); let H = 0;
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = D.getInt16(i * 28 + k * 2, true) / 150; H = Math.max(H, p[i * 3 + 1]); }
  return MAU.V[mi] = { p, n, H };
}
// where a bullet flying along (bx, bz) meets the body: height y, `off` to the side; side -1: going in, 1: coming out
function mauSpot(mi, y, off, bx, bz, side) {
  const { p, n } = mauPts(mi); let best = -1, bv = 1e9;
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], z = p[i * 3 + 2], dy = p[i * 3 + 1] - y; if (dy > 14 || dy < -14 || x > 34 || x < -34) continue;
    const lat = -x * bz + z * bx - off, v = Math.sqrt(lat * lat + dy * dy) * 2.2 - side * (x * bx + z * bz); if (v < bv) { bv = v; best = i; }
  }
  return best < 0 ? null : [p[best * 3], p[best * 3 + 1], p[best * 3 + 2]];
}
// a bullet (dx, dy) hits person e at (hx, hy); yr: the height it lands at in game units (0: unknown)
function mauHit(e, hx, hy, dx, dy, yr, dmg, head) {
  if (!RP3.on || !e || !e.look) return; const look = e.look, mi = e.kind && ZK[e.kind] && ZM3.on ? ZM3.i0 + zmPick(look, e.zv) : rpOf(look), H = mauPts(mi).H, a = e === P && P.aiming ? P.aim : e.a || 0, c = Math.cos(a), s = Math.sin(a);
  const f = dx * c + dy * s, r = -dx * s + dy * c, bx = -r, bz = f;   // the flight as the body sees it
  if (!yr) { const q = Math.random(); yr = q < 0.68 ? rr(10.8, 14) : q < 0.85 ? rr(9, 10.8) : rr(4, 8.5); }
  const y = clamp(yr / 17.6, 0.12, 0.97) * H, off = clamp((-(hx - e.x) * dy + (hy - e.y) * dx) * 10, -13, 13) * (head ? 0.4 : 1);
  let M = MAU.m.get(look); if (!M) MAU.m.set(look, M = { w: [], e, t: 0, dr: 0, st: 0 }); M.e = e; M.t = G.t;
  const R = clamp(4 + dmg * 0.09, 4.5, 8.5) * (head || yr >= 14.6 ? 0.6 : 1), add = (p, R, L) => {
    if (!p) return; let nr = null, nd = 1e9; for (const w of M.w) { const d = Math.hypot(w.x - p[0], w.y - p[1], w.z - p[2]); if (d < nd) { nd = d; nr = w; } }
    if (nr && (nd < 3 || M.w.length >= MAU_N)) { nr.R = Math.min(15, nr.R + R * 0.35); nr.L = Math.min(60, nr.L + 7); return; }   // the same place, or no room: that one soaks more cloth
    M.w.push({ x: p[0], y: p[1], z: p[2], R, L, t: G.t });
  };
  add(mauSpot(mi, y, off, bx, bz, -1), R, rr(14, 26) + (head ? 8 : 0));
  if (dmg >= 30 && !head && M.w.length < MAU_N - 1) add(mauSpot(mi, y - 2, off, bx, bz, 1), R * 1.25, rr(10, 20));   // a strong one goes through
}
// the wounds of the person in bone row `row` (rpPerson, 3w-people.js)
function mauFill(look, row) {
  const M = MAU.m.get(look); if (!M) return; const D = RP3.data, q = (row * RP3.W + RP_KD + 3) * 4, old = clamp((MAU.life - (G.t - M.t)) / 25, 0, 1);
  M.w.forEach((w, k) => {
    const t = Math.max(0, G.t - w.t), r = w.R * (0.3 + 0.7 * (1 - Math.exp(-t * 1.6)) + 0.45 * (1 - Math.exp(-t * 0.12))) * old, L = w.L * (1 - Math.exp(-Math.max(0, t - 0.25) * 0.45)) * old;
    D[q + k * 4] = w.x; D[q + k * 4 + 1] = w.y; D[q + k * 4 + 2] = w.z; D[q + k * 4 + 3] = Math.floor(L * 10) * 100 + clamp(r, 0.2, 40);
  });
}
function mauTick(dt) {
  for (const [look, M] of MAU.m) {
    const e = M.e, age = G.t - M.t; if (age > MAU.life || age < 0 || e === P && age > 6 && P.hp > PLAYER_HP * 0.95) { MAU.m.delete(look); continue; }
    if (age > 9 || !inView(e.x, e.y, 60)) continue;
    // the first seconds: drops fall from the wound, and a trail on the ground behind whoever walks away
    const w = M.w[M.w.length - 1], lie = e.state === 'down' || e.downT > 0; if (!w) continue;
    if ((M.dr -= dt) <= 0) { M.dr = 0.1 + age * 0.05; if (!lie) addPart('blood', e.x + rr(-1.2, 1.2), e.y + rr(-1.2, 1.2), rr(-5, 5), rr(-5, 5), 0.8, rr(0.45, 0.8), { c: '#7a0a0c', h: Math.max(3, w.y / 10.5), vh: 0 }); }
    if ((M.st -= dt) <= 0) { M.st = rr(0.45, 0.8); if (!lie && Math.hypot(e.x - (M.sx || 0), e.y - (M.sy || 0)) > 7) { M.sx = e.x; M.sy = e.y; stain(e.x + rr(-2, 2), e.y + rr(-2, 2), rr(1.2, 2.6), 'blood'); } }
  }
}
