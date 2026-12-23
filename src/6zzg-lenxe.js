/* ---------- getting in, getting out and taking a vehicle, step by step as in life ----------
   The user asked for every move: to the handle, the door opens, hand on the door, one leg in, down onto
   the seat, the other leg in, the door pulled shut; on a motorbike: hands on the bars, a leg over the
   saddle, then the helmet from the lap onto the head and the strap. Getting out is the same backwards.
   Taking a car: the door opens, both hands on the driver, dragged out and thrown to the road, then in.
   P.board, P.alight and P.jack hold the scene; each frame it writes P.sc = how the player is drawn:
   { pose, y, s, mv, o } where o.ik are places hands and feet reach for (rpWorld in 3w-people.js).
   Places are given in the vehicle's own frame [x ahead, up, z right] and turned with it.
   In a hurry (wanted, or in a fight) everything is a third faster and the helmet stays on when getting off. */
const LX = { boards: 0, mounts: 0, helms: 0, bare: 0, jacks: 0 };
const lxHurry = () => G.stars > 0 || G.fightT > G.t ? 1.35 : 1;
const lxE = (t, a, b) => { const k = clamp((t - a) / Math.max(1e-4, b - a), 0, 1); return k * k * (3 - 2 * k); };
const lxL = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k);
function lxW(v, p) { const c = Math.cos(v.a), s = Math.sin(v.a); return [v.x + c * p[0] - s * p[2], (v.ez || 0) + p[1], v.y + s * p[0] + c * p[2]]; }
const lxIk = (v, j, p, w) => { const q = lxW(v, p); return { j, x: q[0], y: q[1], z: q[2], w: w === undefined ? 1 : w }; };
const lxBus = v => v.type === 'bus' && !!(xeOf(v) && xeOf(v).dr[3]);
// can this vehicle be boarded with a scene?
const lxCan = v => (hasDoors(v) && !v.boat) || (!v.wreck && !v.boat && (v.type === 'moto' || lxBus(v)));
// the frame of door i: s side (-1 left), x0..x1 along the car, z half width, back = hinged at the rear edge
function lxDoor(v, i) {
  const X = xeOf(v), D = X && X.dr[i]; if (D) return { s: D.s, x0: D.x0, x1: D.x1, z: D.z, h: Math.min(D.y1 - 4.6, D.y0 + 6.2), back: i === 3 };
  const M = typeof VM === 'undefined' ? null : VM[v.model] || VM[v.type], d = M && M.doors && M.doors[i];
  if (d) return { s: d.s, x0: d.x1 - d.len, x1: d.x1, z: d.hz, h: v.type === 'van' ? 10.5 : 8.4, back: false };
  const x = v.type === 'van' ? v.d.L / 2 - 15 : v.d.L * 0.03; return { s: i === 0 ? -1 : 1, x0: x - 5.5, x1: x + 5.5, z: v.d.W / 2 - 0.4, h: v.type === 'van' ? 10.5 : 8.4, back: false };
}
// the handle at openness e
function lxHandle(v, i) {
  const D = lxDoor(v, i), o = v.dr ? v.dr.o[i] || 0 : 0, e = o * o * (3 - 2 * o), l = (D.x1 - D.x0) * 0.86, a = 1.13 * e, k = D.back ? 1 : -1;
  return [(D.back ? D.x0 : D.x1) + k * l * Math.cos(a), D.h, D.s * (D.z + 0.35 + l * Math.sin(a))];
}
// where a seat is: x, z, height and size of the person on it
function lxSeat(v, n) {
  const c = xeCab(v); if (c) { const q = c.seats[Math.min(n, c.seats.length - 1)]; return { x: q[0], z: q[1], y: c.seatY, s: c.seatS }; }
  const M = typeof VM === 'undefined' ? null : VM[v.model] || VM[v.type], S = M && M.seats || (v.type === 'van' && typeof VAN_SEATS !== 'undefined' ? VAN_SEATS : null);
  if (S && S[n]) return { x: S[n][0], z: S[n][1], y: M && M.seats ? M.seatY : -0.3, s: M && M.seats && M.seatS || 1 };
  return { x: v.d.L * 0.02, z: (n % 2 ? 1 : -1) * v.d.W * 0.21, y: v.type === 'van' ? 3 : -3.6, s: 0.94 };
}
// put the player at a place of the vehicle's frame
function lxAt(v, p, a) { const q = lxW(v, p); P.x = q[0]; P.y = q[2]; if (a !== undefined) P.a = v.a + a; P.vx = P.vy = 0; }
const lxGo = B => { const h = IN.keys.has('w') || IN.keys.has('arrowup') || !!IN.gas; if (!h) B.rel = true; return h && B.rel; };
/* ---------- in: P.board = { v, t, i, pass, x0, y0, T0, st: seconds already done after the walk } ---------- */
function startBoard(v, pass, jacked) {
  const moto = v.type === 'moto', bus = lxBus(v);
  let i = bus ? 3 : pass ? 1 : 0;
  if (!bus) { const L = moto ? { x: lxW(v, [0, 0, -5.5])[0], y: lxW(v, [0, 0, -5.5])[2] } : doorSpot(v, i, 7), post = circAt(L.x, L.y, 5); if (solidAt(L.x, L.y) || (post && !post.thin)) i = 1 - i; }   // (a post or a wall there: the other side)
  const s = moto ? i ? 1 : -1 : lxDoor(v, i).s, B = P.board = { v, t: 0, i, s, moto, bus, pass: !!pass, x0: P.x, y0: P.y, a0: P.a, jacked: !!jacked, k: lxHurry(), rel: false, n: 0 };
  const A = lxW(v, lxStand(B)); B.T0 = jacked ? 0.12 : clamp(dist(P.x, P.y, A[0], A[2]) / 60, 0.2, 0.75);
  if (moto) B.seat = 0; else { const D = lxDoor(v, i); B.sn = bus ? 0 : i === 0 ? 0 : D.x1 < 3 ? 3 : 1; }
  P.vx = P.vy = 0; P.aiming = false; P.crouch = false; P.cover = null; P.sc = null;
  if (jacked) carDoor(v, i, 1.2);
  LX.boards++;
}
// the first place: beside the rear edge of the door (cars), beside the saddle (motorbikes), before the door (bus)
function lxStand(B) {
  const v = B.v; if (B.moto) { const R = motoRide(v); return [R.x + 0.8, 0, B.s * 5]; }
  const D = lxDoor(v, B.i); if (B.bus) return [D.x1, 0, D.s * (D.z + 5)];
  return [D.x0 - 1.2, 0, D.s * (D.z + 5)];
}
function boardUpdate(dt) {
  const B = P.board, v = B.v;
  if (vehicles.indexOf(v) < 0 || (v.dead && !B.moto) || v.wreck || v.speed > (B.jacked ? 130 : 40) || (v.driver && !B.done) || P.downT > 0 || G.over || !P.active) { P.board = P.sc = null; if (B.jacked) v.jacked = false; return; }
  B.t += dt; const t = B.t - B.T0;
  if (t < 0) {   // up to it, turning the way it stands
    const A = lxW(v, lxStand(B)), k = B.t / B.T0; P.x = lerp(B.x0, A[0], k); P.y = lerp(B.y0, A[2], k); P.phase += dt * 11; P.vx = P.vy = 0;
    const to = Math.atan2(A[2] - B.y0, A[0] - B.x0); P.a = k < 0.6 && dist(B.x0, B.y0, A[0], A[2]) > 6 ? to : P.a + wrapAng(v.a + (B.moto ? 0 : -B.s * 0.9) - P.a) * Math.min(1, dt * 9);
    P.sc = { pose: 'walk', y: 0, s: 1, mv: true, o: {} }; return;
  }
  const done = B.moto ? lxMount(B, t * B.k, dt) : B.bus ? lxBusIn(B, t * B.k) : lxCarIn(B, t * B.k, dt);
  if (!done) return;
  P.board = P.sc = null; const J = B.jacked; if (J) v.jacked = false; P._bare = B.bare; enterCar(v, J); P._bare = false; if (!B.moto && !B.bus) P.boarded = v;
  if (J) toast(v.role === 'police' || v.type === 'police' ? 'Cướp xe cảnh sát! Liều thật đấy.' : 'Cướp xe thành công');
  else if (B.bare) toast('Chưa kịp đội mũ bảo hiểm: ngã sẽ đau hơn đấy', 2.4);
  if (B.pass) { const m = passMate(v); if (m) passStart(v, m); }
}
// a car, a van, a lorry. 0 hand to the handle, .24 the door opens, .58 round into the opening, .86 down onto the seat, 1.42 the door shut, 1.78 in
function lxCarIn(B, t, dt) {
  const v = B.v, i = B.i, D = lxDoor(v, i), S = lxSeat(v, B.sn), s = D.s, z = D.z, H = lxHandle(v, i), near = s < 0 ? 'L' : 'R', far = s < 0 ? 'R' : 'L', lf = near === 'L' ? 'l' : 'r', rf = near === 'L' ? 'r' : 'l';
  if (B.jacked) t += 0.58;   // the door is open already
  if (t > 0.24 && t < 1.42) carDoor(v, i, 0.08);
  const st = S.y > 3 ? S.y * 0.62 : 0, A = lxStand(B), O = [(D.x0 + D.x1) / 2 - (st ? 2 : 0.6), st, s * (z + (st ? 1.6 : 2.9))], Q = [S.x, S.y, S.z], k1 = lxE(t, 0.5, 0.86), k2 = lxE(t, 0.86, 1.36), fl = Math.max(1.6, S.y + 3.2);
  const p = k2 > 0 ? lxL(O, Q, k2) : lxL(A, O, k1); lxAt(v, p, (1 - k1) * -s * 0.9 - s * 0.35 * k1 * (1 - k2));
  P.phase += dt * 9 * (t > 0.5 && t < 0.86 ? 1 : 0);
  const sit = k2 > 0.38, ik = [], hw = lxE(t, 0, 0.2) * (1 - lxE(t, 0.8, 0.95)), F1 = [D.x1 - 3, fl, S.z + s * 0.6], F2 = [D.x1 - 3, fl, S.z - s * 0.8];
  ik.push(lxIk(v, near, H, hw));                                                        // the hand by the car's side pulls the door
  if (k2 > 0) {
    ik.push(lxIk(v, far, lxL([D.x0 + 1, S.y + 14.5, s * (z - 0.6)], [S.x + 4.2, S.y + 11.4, S.z], lxE(k2, 0.3, 0.9)), lxE(k2, 0, 0.2)));   // the other on the door frame, then on the wheel
    const a = lxE(k2, 0, 0.42), b = lxE(k2, 0.55, 0.98), arc = q => Math.sin(q * Math.PI) * 2.6;
    const g1 = lxL([O[0] + 0.8, st + 0.95, O[2] - s], F2, a), g2 = lxL([O[0], st + 0.95, O[2] + s * 0.4], F1, b); g1[1] += arc(a); g2[1] += arc(b);
    ik.push(lxIk(v, rf, g1, lxE(k2, 0, 0.1)), lxIk(v, lf, g2, 1));                       // the leg next to the car goes in first
    ik.push(lxIk(v, near, lxL([S.x + 3, S.y + 12, s * (z - 1)], H, lxE(t, 1.3, 1.44)), lxE(t, 1.3, 1.42) * (1 - lxE(t, 1.68, 1.8))));   // reaches out and pulls the door shut
  }
  P.sc = { pose: sit ? 'ride' : 'walk', y: p[1], s: 1 + (S.s - 1) * k2, mv: t > 0.5 && t < 0.86, o: { lean: [Math.sin(k2 * Math.PI) * 0.5, 0], ik } };
  return t >= 1.8;
}
// a motorbike: .28 hands on the bars, the leg over the saddle, .9 the helmet, 1.95 strap, 2.2 off
function lxHelm(hk) { return { act: 'helm', hk, helmet: hk > 0.8 ? LX_HELM : undefined }; }
const LX_HELM = '#1d1d1f';
function lxMount(B, t, dt) {
  const v = B.v, R = motoRide(v), s = B.s, bar = R.bar || [3, 10, 3], ft = R.ft || [1, 4, 2], N = s < 0 ? 'L' : 'R', F = s < 0 ? 'R' : 'L', nf = s < 0 ? 'l' : 'r', ff = s < 0 ? 'r' : 'l';
  const k = lxE(t, 0.26, 0.86), A = lxStand(B), p = lxL(A, [R.x, R.y, 0], k); p[1] += Math.sin(k * Math.PI) * 0.7; lxAt(v, p, 0);
  const T1 = 0.94, T2 = 1.9, T3 = 2.2, hk = lxE(t, T1, T2), helm = t > T1 && !B.bare, ik = [], up = lxE(t, T3, T3 + 0.2);
  if (t > T1 && t < T2 - 0.12 && lxGo(B)) { B.bare = true; LX.bare++; return true; }   // rides off at once: no helmet
  const hold = lxE(t, 0, 0.24) * (helm ? 1 - lxE(t, T1 - 0.1, T1 + 0.1) + lxE(t, T3, T3 + 0.2) : 1);
  ik.push(lxIk(v, N, [bar[0], bar[1], s * bar[2]], hold), lxIk(v, F, [bar[0], bar[1], -s * bar[2]], hold * lxE(t, 0.1, 0.4)));
  // the far leg goes back, over the tail and down onto its rest; the near foot stays on the ground until the end
  const q = lxE(t, 0.26, 0.84), P0 = [A[0] - 0.6, 0.95, s * 4.4], P2 = [ft[0], ft[1], -s * ft[2]], M = [R.x - 7, R.y + 14, s * 0.5], C = M.map((m, i) => 2 * m - (P0[i] + P2[i]) / 2);
  ik.push(lxIk(v, ff, P0.map((a, i) => a * (1 - q) * (1 - q) + 2 * C[i] * q * (1 - q) + P2[i] * q * q), lxE(t, 0.24, 0.32)));
  ik.push(lxIk(v, nf, lxL([R.x + 0.9, 0.95, s * (4.4 - k * 0.5)], [ft[0], ft[1], s * ft[2]], up), 1));
  if (t > T1 && !B.hs) { B.hs = true; sfxStep(P.x, P.y); } if (t > T2 && !B.hc) { B.hc = true; LX.helms++; sfxDoor(); }
  P.sc = { pose: k > 0.5 ? 'ride' : 'walk', y: p[1], s: 1, mv: false, o: Object.assign({ lean: [Math.sin(k * Math.PI) * 0.3 + (R.lean || 0) * lxE(t, T3, T3 + 0.2), 0], ik }, helm ? lxHelm(hk + lxE(t, T2, T2 + 0.12)) : null) };
  if (t < T1) LX.mounts += k > 0.5 && !B.m && (B.m = 1) ? 1 : 0;
  return t >= T3 + 0.2;
}
// a bus: both leaves of the front door, up the step, across to the wheel
function lxBusIn(B, t) {
  const v = B.v, D = lxDoor(v, 3), S = lxSeat(v, 0), A = lxStand(B), I = [D.x1, S.y + 1.2, D.z - 5], k1 = lxE(t, 0.4, 0.95), k2 = lxE(t, 0.95, 1.6);
  if (t < 1) { carDoor(v, 3, 0.1); carDoor(v, 4, 0.1); }
  const p = k2 > 0 ? lxL(I, [S.x, S.y, S.z], k2) : lxL(A, I, k1); lxAt(v, p, -Math.PI / 2 * (1 - lxE(k2, 0.4, 1))); P.phase += 0.16;
  P.sc = { pose: k2 > 0.7 ? 'ride' : 'walk', y: p[1], s: 1, mv: k2 < 0.7, o: { ik: [lxIk(v, 'R', [D.x1 + 2.4, 13, D.z - 1], Math.sin(k1 * Math.PI))] } };
  return t >= 1.6;
}
/* ---------- out: P.alight = { v, t, i, s, x, y } ---------- */
function startAlight(v, x, y) {
  const moto = v.type === 'moto', bus = lxBus(v), q = lxW(v, [0, 0, 0]), s = -(x - q[0]) * Math.sin(v.a) + (y - q[2]) * Math.cos(v.a) < 0 ? -1 : 1, i = bus ? 3 : s < 0 ? 0 : 1;
  if (!moto && !bus) { const D = lxDoor(v, i), o = lxW(v, [(D.x0 + D.x1) / 2, 0, D.s * (D.z + 5)]); if (dist(x, y, o[0], o[2]) > 19) return; }   // not out of a side door (out the back)
  P.alight = { v, t: 0, i, s, x, y, moto, bus, k: lxHurry(), helm: moto && P.helmOn && lxHurry() === 1 }; P.vx = P.vy = 0;
  if (moto) { const R = motoRide(v); lxAt(v, [R.x, 0, 0], 0); } else { const S = lxSeat(v, i === 1 ? 1 : 0); lxAt(v, [S.x, 0, S.z], 0); }
  alightUpdate(0);
}
function alightUpdate(dt) {
  const A = P.alight, v = A.v; A.t += dt; const t = A.t * A.k;
  if (vehicles.indexOf(v) < 0 || v.wreck || P.downT > 0 || !P.active) { P.alight = P.sc = null; P.helmOn = P.downT > 0 && P.helmOn; return; }
  let done;
  if (A.moto) {
    const R = motoRide(v), s = A.s, bar = R.bar || [3, 10, 3], ft = R.ft || [1, 4, 2], N = s < 0 ? 'L' : 'R', F = s < 0 ? 'R' : 'L', nf = s < 0 ? 'l' : 'r', ff = s < 0 ? 'r' : 'l', H = A.helm ? 0.85 : 0;
    const k = lxE(t, H + 0.08, H + 0.66), O = [R.x + 0.8, 0, s * 5], p = lxL([R.x, R.y, 0], O, k), e = lxE(t, H + 0.66, H + 0.9); p[1] += Math.sin(k * Math.PI) * 0.7;
    lxAt(v, p, 0); P.x += (A.x - P.x) * e; P.y += (A.y - P.y) * e; P.phase += dt * 9 * (e > 0 ? 1 : 0);
    const q = 1 - lxE(t, H + 0.08, H + 0.62), P0 = [O[0] - 0.6, 0.95, s * 4.4], P2 = [ft[0], ft[1], -s * ft[2]], M = [R.x - 7, R.y + 14, s * 0.5], C = M.map((m, i) => 2 * m - (P0[i] + P2[i]) / 2), g = 1 - e, hold = lxE(t, H - 0.12, H + 0.1) * (1 - e);
    P.sc = { pose: k < 0.5 ? 'ride' : 'walk', y: p[1], s: 1, mv: e > 0 && e < 1, o: Object.assign({ lean: [Math.sin(k * Math.PI) * 0.3, 0], ik: [
      lxIk(v, N, [bar[0], bar[1], s * bar[2]], A.helm ? hold : 1 - e), lxIk(v, F, [bar[0], bar[1], -s * bar[2]], (A.helm ? hold : 1 - e) * (1 - k)),
      lxIk(v, ff, P0.map((a, i) => a * (1 - q) * (1 - q) + 2 * C[i] * q * (1 - q) + P2[i] * q * q), g), lxIk(v, nf, lxL([ft[0], ft[1], s * ft[2]], [R.x + 0.9, 0.95, s * 4], lxE(t, 0, 0.16)), g)] },
    A.helm && t < H ? lxHelm(1 - lxE(t, 0.05, H)) : null) };
    if (t > H) P.helmOn = false;
    done = t >= H + 0.92;
  } else if (A.bus) {
    const D = lxDoor(v, 3), S = lxSeat(v, 0), I = [D.x1, S.y + 1.2, D.z - 5], k1 = lxE(t, 0, 0.6), k2 = lxE(t, 0.6, 1.2), p = k2 > 0 ? lxL(I, [D.x1, 0, D.z + 6], k2) : lxL([S.x, S.y, S.z], I, k1);
    if (t < 1.2) { carDoor(v, 3, 0.4); carDoor(v, 4, 0.4); } lxAt(v, p, Math.PI / 2 * lxE(k1, 0, 0.5)); P.phase += dt * 9;
    P.sc = { pose: k1 < 0.25 ? 'ride' : 'walk', y: p[1], s: 1, mv: k1 > 0.25, o: { ik: [lxIk(v, 'L', [D.x1 + 2.4, 13, D.z - 1], Math.sin(k2 * Math.PI))] } };
    done = t >= 1.2;
  } else {
    const i = A.i, D = lxDoor(v, i), s = D.s, z = D.z, S = lxSeat(v, i === 1 ? 1 : 0), H = lxHandle(v, i), near = s < 0 ? 'L' : 'R', far = s < 0 ? 'R' : 'L', lf = near === 'L' ? 'l' : 'r', rf = near === 'L' ? 'r' : 'l', fl = Math.max(1.6, S.y + 3.2);
    if (t < 0.92) carDoor(v, i, 0.12);
    const O = [(D.x0 + D.x1) / 2 - 0.6, 0, s * (z + 2.9)], k = lxE(t, 0.24, 0.74), e = lxE(t, 0.74, 1.06), p = lxL([S.x, S.y, S.z], O, k), arc = q => Math.sin(q * Math.PI) * 2.4;
    lxAt(v, p, s * (0.5 * k + 0.5 * e)); P.x += (A.x - P.x) * e; P.y += (A.y - P.y) * e; P.phase += dt * 9 * (e > 0 ? 1 : 0);
    const a = lxE(t, 0.18, 0.44), b = lxE(t, 0.46, 0.74), g1 = lxL([D.x1 - 3, fl, S.z + s * 0.6], [O[0] + 0.4, 0.95, O[2] + s * 0.6], a), g2 = lxL([D.x1 - 3, fl, S.z - s * 0.8], [O[0], 0.95, O[2] - s], b); g1[1] += arc(a); g2[1] += arc(b);
    P.sc = { pose: k < 0.55 ? 'ride' : 'walk', y: p[1], s: S.s + (1 - S.s) * k, mv: e > 0 && e < 1, o: { lean: [Math.sin(k * Math.PI) * 0.5, 0], ik: [
      lxIk(v, near, H, lxE(t, 0, 0.12) * (1 - lxE(t, 0.5, 0.6)) + lxE(t, 0.8, 0.9) * (1 - lxE(t, 1, 1.08))), lxIk(v, far, [D.x0 + 1, S.y + 14, s * (z - 0.6)], Math.sin(k * Math.PI)), lxIk(v, lf, g1, 1 - e), lxIk(v, rf, g2, 1 - e)] } };
    done = t >= 1.08;
  }
  P.vx = P.vy = 0; if (done) { P.x = A.x; P.y = A.y; P.alight = P.sc = null; P.helmOn = false; }
}
/* ---------- taking it from the driver ---------- */
function startJack(v) {
  const moto = v.type === 'moto', bus = lxBus(v), L = lxW(v, [0, 0, -(v.d.W / 2 + 10)]), s = bus ? 1 : solidAt(L[0], L[2]) ? 1 : -1;   // the driver's side, unless a wall is there
  const i = bus ? 3 : s < 0 ? 0 : 1, D = moto ? null : lxDoor(v, i);
  P.jack = { v, t: 0, i, s: D ? D.s : s, side: -s, ped: null, moto, bus, cop: v.role === 'police', x0: P.x, y0: P.y, thrown: false, k: lxHurry() };
  v.jacked = true; P.vx = P.vy = 0; P.aiming = false; P.crouch = false; LX.jacks++;
}
function jackEnd(J, ok) {
  P.jack = P.sc = null; const v = J.v, p = J.ped; if (p) p.jk = null;
  if (p && p.state === 'jacked') { p.state = 'run'; p.runT = 3; }
  if (!ok) { v.jacked = false; return; }
  v.vx = v.vy = 0; startBoard(v, false, true);   // then in, with every step (the door is open)
}
function jackUpdate(dt) {
  const J = P.jack, v = J.v;
  if (vehicles.indexOf(v) < 0 || v.dead || v.upside || v.flip || P.downT > 0 || G.over || (!J.ped && v.driver !== 'ai')) { jackEnd(J, false); return; }
  J.t += dt * J.k;
  // T: at the door, the door open, hands on the driver, dragged out, thrown
  const t = J.t, T = J.moto ? [0.4, 0.4, 0.66, 1.25] : J.bus ? [0.45, 0.95, 1.3, 2] : [0.45, 0.95, 1.24, 1.9], s = J.s, moto = J.moto;
  const D = moto ? null : lxDoor(v, J.i), S = moto ? { x: motoRide(v).x, y: motoRide(v).y, z: 0, s: 1 } : lxSeat(v, 0), side = moto ? 3 : D.z;
  const St = moto ? [S.x - 2.4, 0, s * 6.4] : J.bus ? [D.x1 - 3, 0, s * (side + 5)] : [D.x0 - 0.4, 0, s * (side + 4.4)], k0 = lxE(t, 0, T[0]), back = lxE(t, T[2] + 0.1, T[3]);
  const A = lxW(v, [St[0] - back * 1.6, 0, St[2] + s * back * 2.4]);
  P.x = lerp(J.x0, A[0], k0); P.y = lerp(J.y0, A[2], k0); P.vx = P.vy = 0; if (t < T[0]) P.phase += dt * 12;
  const ik = [], C = moto ? [S.x, S.y + 13, 0] : [S.x, S.y + 12.5, S.z], tw = moto ? S.x + 1 : (D.x0 + D.x1) / 2;
  P.a = Math.atan2(lxW(v, [tw, 0, S.z])[2] - P.y, lxW(v, [tw, 0, S.z])[0] - P.x); P.aim = P.a;
  if (!moto) { if (t > T[0] + 0.1) { carDoor(v, J.i, 0.5); if (J.bus) carDoor(v, 4, 0.5); if (!J.opened) { J.opened = true; sfxDoor(); } } ik.push(lxIk(v, s < 0 ? 'L' : 'R', lxHandle(v, J.i), lxE(t, T[0] - 0.12, T[0] + 0.05) * (1 - lxE(t, T[1] - 0.05, T[1] + 0.1)))); }
  else if (t > T[0]) J.opened = true;
  if (!J.ped && t >= T[2]) {
    const R = moto ? null : vanRiders(v)[0], vr = v.rider, look = moto ? vr && (vr.look || { shirt: vr.shirt, pants: '#2c3e50', skin: '#d9a77f', hair: '#1a1410' }) : R && R.look; if (moto && vr) J.helm = vr.helmet; const p = ejectDriver(v, true);
    if (!p) { jackEnd(J, false); return; }
    if (look && look !== P.look) p.look = look;
    J.ped = p; p.state = 'jacked'; p.vx = p.vy = 0; p.act = 'hands'; p.actT = 2; p.emo = 'scared'; p.emoT = 6;
    p.say = J.cop ? 'Này! Dừng lại!' : pick(['Ối! Xe của tôi!', 'Đừng mà!', 'Cướp! Cướp!']); p.sayT = 2.2; voxEnt(p, p.say, J.cop ? 'C' : 'M');
    crime(J.cop ? 'stealpolice' : 'carjack');
  }
  let grab = lxE(t, T[1], T[2] - 0.04), G0 = lxW(v, C);
  if (J.ped && !J.thrown) {
    // off the seat sideways, a stumble past the player, hands up, then down on the road
    const p = J.ped, k = clamp((t - T[2]) / (T[3] - T[2]), 0, 1), a = lxE(k, 0, 0.55), b = lxE(k, 0.45, 1), O = [tw, 0, s * (side + 3.4)], E = [tw + 3.5, 0, s * (side + 13)], q = b > 0 ? lxL(O, E, b) : lxL([S.x, S.y, S.z], O, a), w = lxW(v, q);
    p.x = w[0]; p.y = w[2]; p.a = v.a + s * (0.7 * a + 1.6 * b); p.phase += dt * 10 * (a >= 1 ? 1 : 0.3); p.ez = v.ez || 0;
    p.jk = { pose: a < 0.5 ? 'ride' : 'walk', y: b > 0 ? 0 : q[1], s: S.s + (1 - S.s) * a, mv: b > 0, helm: J.helm, act: b > 0.3 ? 'hands' : null, lean: [Math.sin(k * Math.PI) * 0.55, s * 0.25 * Math.sin(k * Math.PI)] };
    G0 = [p.x, (p.ez || 0) + p.jk.y + 12.6 * p.jk.s, p.y]; grab = 1 - lxE(k, 0.86, 1);
    if (k >= 1) {
      J.thrown = true; p.act = null; p.jk = null; const ca = Math.cos(v.a), sa = Math.sin(v.a);
      knockPed(p, null, -sa * s, ca * s, 90); sfxThud(p.x, p.y); p.next = J.cop ? 'angry' : pick(['angry', 'scared']);
    }
  }
  for (const [j, h] of [['R', 0.7], ['L', -0.7]]) ik.push({ j, x: G0[0] + Math.sin(P.a) * -h * 1.6, y: G0[1] + (h > 0 ? 0.6 : -0.8), z: G0[2] + Math.cos(P.a) * h * 1.6, w: grab });
  P.sc = { pose: 'walk', y: 0, s: 1, mv: t < T[0], o: { lean: [0.42 * lxE(t, T[1], T[2]) * (1 - back) - 0.12 * back, 0], ik } };
  if (J.thrown && t >= T[3] + 0.1) jackEnd(J, true);
}
/* ---------- the helmet: worn on a motorbike, it takes more than half of the harm of a fall ---------- */
const LX_HELM_K = 0.45;
const helmK = () => P.helmOn ? LX_HELM_K : 1;
function lxTick() { if (P.helmOn && !P.car && P.downT <= 0 && !P.board && !P.alight && !(P.fpSlide > 0) && !(P.fpAir > 0)) P.helmOn = false; if (P.sc && !P.board && !P.alight && !P.jack) P.sc = null; }
