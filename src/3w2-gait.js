/* ============ how people stand, walk and run (the scanned people of 3w-people.js) ============
   The pack's clips walk like someone sneaking: back bent, knees never straight, and the feet slide.
   Here the body stands upright (the rest pose) and the legs follow the measured joint angles of real
   people: hip, knee and foot over one step cycle, for a walk, a run and a sprint. From them come
   tables of where the ankle is, how the foot tilts and how high the hips are; the length of a step
   follows from them, so the foot on the ground stays where it is. Arms swing against the legs,
   hips and shoulders turn against each other; standing, the weight rests on one leg. */
const GAIT_N = 64;
// [percent of the cycle, degrees]: 0 = the foot touches the ground. to: when the toes leave it
const GAIT_SRC = [
  { to: 0.62, hip: [0, 28, 10, 24, 20, 14, 30, 4, 40, -6, 50, -13, 60, -6, 70, 14, 80, 27, 90, 31], knee: [0, 3, 6, 9, 13, 16, 20, 14, 30, 7, 40, 4, 50, 11, 60, 36, 66, 52, 73, 60, 80, 48, 90, 17, 96, 4], foot: [0, 19, 6, 6, 10, 0, 34, 0, 42, -5, 50, -20, 58, -42, 64, -58, 71, -56, 79, -30, 86, -3, 93, 14] },
  { to: 0.36, hip: [0, 36, 10, 32, 20, 18, 30, 0, 38, -13, 45, -12, 55, 6, 65, 28, 75, 43, 85, 47, 94, 41], knee: [0, 14, 8, 30, 15, 38, 22, 34, 30, 21, 38, 15, 45, 32, 55, 72, 65, 96, 72, 95, 80, 72, 90, 32, 96, 15], foot: [0, 9, 5, 0, 18, 0, 26, -22, 36, -58, 46, -84, 56, -98, 66, -86, 76, -52, 86, -14, 95, 8] },
  { to: 0.25, hip: [0, 42, 8, 30, 16, 10, 25, -20, 33, -22, 43, -2, 54, 32, 66, 66, 76, 77, 86, 66, 94, 50], knee: [0, 22, 7, 34, 13, 34, 20, 24, 27, 17, 36, 44, 47, 100, 57, 126, 66, 118, 77, 82, 88, 34, 95, 17], foot: [0, -4, 9, -5, 17, -34, 25, -64, 35, -98, 48, -124, 60, -96, 72, -50, 84, -18, 94, -3] },
];
// every table: Float32Array(4 × N): ankle forward, ankle up, tilt of the foot, hips up (all in leg lengths, tilt in radians); d: the way in one cycle
const GAIT = GAIT_SRC.map(S => {
  const N = GAIT_N, T = new Float32Array(N * 4), th = 0.505, sh = 0.495;
  const at = (K, u) => {   // a smooth closed curve through the points
    const n = K.length / 2, p = ((u % 1) + 1) % 1 * 100; let i = n - 1; while (i > 0 && K[i * 2] > p) i--;
    const X = j => K[((j % n) + n) % n * 2] + Math.floor(j / n) * 100, Y = j => K[((j % n) + n) % n * 2 + 1], x0 = X(i), x1 = X(i + 1), t = (p - x0) / (x1 - x0), h = x1 - x0;
    const m0 = (Y(i + 1) - Y(i - 1)) / (X(i + 1) - X(i - 1)) * h, m1 = (Y(i + 2) - Y(i)) / (X(i + 2) - X(i)) * h, a = t * t, b = a * t;
    return ((2 * b - 3 * a + 1) * Y(i) + (b - 2 * a + t) * m0 + (3 * a - 2 * b) * Y(i + 1) + (b - a) * m1) * Math.PI / 180;
  };
  const leg = u => { const h = at(S.hip, u), k = at(S.knee, u), f = at(S.foot, u), z = th * Math.sin(h) + sh * Math.sin(h - k), y = -th * Math.cos(h) - sh * Math.cos(h - k);   // the ankle under the hip
    const c = Math.cos(f), s = Math.sin(f), P = (a, b) => y + b * c + a * s, low = Math.min(P(-0.055, -0.09), P(0.14, -0.09), P(0.2, -0.085)) + 0.09; return [z, y, f, low]; };   // low: the lowest point of the sole
  const hy = new Float32Array(N), A = [];
  for (let i = 0; i < N; i++) A.push(leg(i / N));
  const down = i => (i % N) / N < S.to;
  for (let i = 0; i < N; i++) { const j = (i + N / 2) % N, a = down(i), b = down(j); hy[i] = a && b ? -Math.min(A[i][3], A[j][3]) : a ? -A[i][3] : b ? -A[j][3] : NaN; }
  for (let i = 0; i < N; i++) if (isNaN(hy[i])) {   // in the air between two steps: a throw
    let a = i, b = i; while (isNaN(hy[(a + N) % N]) || a !== i && T[((a + N) % N) * 4 + 3] === 9) a--; while (isNaN(hy[b % N])) b++;
    const t = (i - a) / (b - a), g = (b - a) / N; T[i * 4 + 3] = 9; A[i].h = hy[(a + N) % N] * (1 - t) + hy[b % N] * t + 4 * t * (1 - t) * g * g * 0.9;
  }
  for (let i = 0; i < N; i++) if (A[i].h !== undefined) hy[i] = A[i].h;
  const sm = new Float32Array(N); for (let i = 0; i < N; i++) sm[i] = (hy[(i + N - 2) % N] + hy[(i + N - 1) % N] * 2 + hy[i] * 3 + hy[(i + 1) % N] * 2 + hy[(i + 2) % N]) / 9;
  let d = 0, n = 0;
  for (let i = 0; i < N; i++) { T[i * 4] = A[i][0]; T[i * 4 + 1] = Math.max(A[i][1] + sm[i], 0); T[i * 4 + 2] = A[i][2]; T[i * 4 + 3] = sm[i]; const u = i / N; if (u > S.to * 0.12 && u < S.to * 0.72) { d += (A[i][0] - A[(i + 1) % N][0]) * N; n++; } }
  return { T, d: d / n, to: S.to };
});
const _gt = new Float32Array(4);
function gaitAt(u, r, sp, A) {   // the leg at u of the cycle: r = how much a run, sp = how much a sprint, A = length of the steps
  u = ((u % 1) + 1) % 1 * GAIT_N; const i = Math.floor(u) % GAIT_N, j = (i + 1) % GAIT_N, f = u - Math.floor(u), w = [1 - r, r * (1 - sp), r * sp];
  _gt.fill(0);
  for (let g = 0; g < 3; g++) { if (w[g] < 0.001) continue; const T = GAIT[g].T, a = g ? 1 : A; for (let k = 0; k < 4; k++) { let v = T[i * 4 + k] * (1 - f) + T[j * 4 + k] * f; if (!g) v = k === 0 ? v * a : k === 1 ? v * (0.4 + 0.6 * a) : k === 2 ? v * (0.3 + 0.7 * a) : 1 - (1 - v) * a * a; _gt[k] += v * w[g]; } }
  return _gt;
}
const gaitRun = v => smooth01(v, 27, 43), gaitSprint = v => smooth01(v, 50, 74), gaitLen = v => clamp(Math.sqrt(v / 14.5), 0.5, 1.28);
// how far one cycle carries a person of size s at speed v (game units)
function gaitWay(v, s, l) { const r = gaitRun(v), sp = gaitSprint(v); return (GAIT[0].d * gaitLen(v) * (l || 1) * (1 - r) + GAIT[1].d * (1 + 0.25 * smooth01(v, 34, 58)) * r * (1 - sp) + GAIT[2].d * r * sp) * 9 * (s || 0.92); }
/* ---------- the body ---------- */
const GAIT_REST = Float32Array.from(RIG.restQ.flat()), GAIT_MOD = [];
const GB = n => RB[n], GAIT_ALL = RIG.bones.map((b, i) => i), GAIT_LEG = new Set(['root', 'hips', 'thigh.L', 'shin.L', 'foot.L', 'toe.L', 'thigh.R', 'shin.R', 'foot.R', 'toe.R'].map(GB));
const GAIT_UP = GAIT_ALL.filter(k => !GAIT_LEG.has(k)), GAIT_HD = [GB('neck'), GB('head')], GAIT_S2 = GAIT_UP.filter(k => k !== GB('spine.001')), GAIT_S3 = GAIT_S2.filter(k => k !== GB('spine.002'));
const GAIT_S = [[1, 'l', 'L'], [-1, 'r', 'R']].map(([k, q, S]) => ({ k, q, S, th: GB('thigh.' + S), sh: GB('shin.' + S), ft: GB('foot.' + S), toe: GB('toe.' + S), cl: GB('shoulder.' + S), sho: [GB('shoulder.' + S), GB('upper_arm.' + S), GB('forearm.' + S), GB('hand.' + S)], arm: [GB('upper_arm.' + S), GB('forearm.' + S), GB('hand.' + S)], fore: [GB('forearm.' + S), GB('hand.' + S)] }));
function gaitRest() { RP.q.set(GAIT_REST); for (let m = 0; m < 2; m++) for (let j = 0; j < 3; j++) RP.t[m * 3 + j] = RIG.restT[RP.mv[m]][j]; }
// a model's own measures: leg length, height of the ankle, the feet at rest
function gaitModel(mi) {
  if (GAIT_MOD[mi]) return GAIT_MOD[mi];
  const q = Float32Array.from(RP.q), t = Float32Array.from(RP.t), n = Array.from(TWN); for (let k = 0; k < RK; k++) TWN[k] = 0;
  gaitRest(); rigSolve();
  const D = (a, b) => Math.hypot(RG[a][3] - RG[b][3], RG[a][7] - RG[b][7], RG[a][11] - RG[b][11]), M = { L: 0, ha: 0, hx: 0, ft: [], toe: [], off: [] };
  for (const S of GAIT_S) { M.L += (D(S.th, S.sh) + D(S.sh, S.ft)) / 2; M.ha += RG[S.ft][7] / 2; M.hx += Math.abs(RG[S.th][3]) / 2; const R = k => { const g = RG[k]; return [g[0], g[1], g[2], g[4], g[5], g[6], g[8], g[9], g[10]]; }; M.ft.push(R(S.ft)); M.toe.push(R(S.toe)); M.off.push([RG[S.toe][3] - RG[S.ft][3], RG[S.toe][7] - RG[S.ft][7], RG[S.toe][11] - RG[S.ft][11]]); }
  M.drop = 0.07 + 0.1 * RP3.B[mi].flat;   // how far the shoulders come down with the arms: scanned with the arms straight out they are drawn up
  { const b = RG[GB('spine.001')], k = RG[GB('neck')]; M.side = Math.atan2(k[3] - b[3], k[7] - b[7]); M.nx = k[3] - Math.sin(M.side) * (k[7] - b[7]) - (RG[GAIT_S[0].th][3] + RG[GAIT_S[1].th][3]) / 2; }   // some of the scanned people leaned to a side
  RP.q.set(q); RP.t.set(t); for (let k = 0; k < RK; k++) TWN[k] = n[k];
  return GAIT_MOD[mi] = M;
}
function gaitAim(list, k, e, dx, dy, dz, w) {   // turn `list` about bone k so that bone e lies in the direction d
  const g = RG[k], E = RG[e], ax = E[3] - g[3], ay = E[7] - g[7], az = E[11] - g[11], cx = ay * dz - az * dy, cy = az * dx - ax * dz, cz = ax * dy - ay * dx, l = Math.hypot(cx, cy, cz);
  if (l > 1e-7) rpTurnBones(list, g[3], g[7], g[11], cx / l, cy / l, cz / l, Math.atan2(l, ax * dx + ay * dy + az * dz) * w);
}
function gaitRoll(S, an) {   // the hand turned about the forearm, the forearm half as much
  const E = RG[S.arm[1]], H = RG[S.arm[2]], x = H[3] - E[3], y = H[7] - E[7], z = H[11] - E[11], l = Math.hypot(x, y, z) || 1;
  rpTurnBones([S.arm[2]], H[3], H[7], H[11], x / l, y / l, z / l, an); rpTurnBones([S.arm[1]], E[3], E[7], E[11], x / l, y / l, z / l, an * 0.5);
}
function gaitFoot(k, M, c, s, cy, sy) {   // bone k = turn by yaw × tilt × the matrix at rest
  const g = RG[k];
  for (let j = 0; j < 3; j++) { const a = M[j], b = M[3 + j], d = M[6 + j], y = b * c + d * s, z = -b * s + d * c; g[j] = a * cy + z * sy; g[4 + j] = y; g[8 + j] = -a * sy + z * cy; }
}
// how much of this pose is wanted for the legs and for the arms (eased); called before the bones are solved
function gaitWant(st, legs, arms, near, dt) {
  if (st.pl === undefined || !near) { st.pl = legs ? 1 : 0; st.pa = arms ? 1 : 0; }
  const k = dt * 4.5; st.pl = legs ? Math.min(1, st.pl + k) : Math.max(0, st.pl - k); st.pa = arms ? Math.min(1, st.pa + k) : Math.max(0, st.pa - k);
}
// Curves of left and right limbs are distinct. Each sample carries the
// pelvis (yaw/roll), chest (yaw/roll/lean), horizontal/vertical root travel,
// two sets of upper arm pitch, elbow flex and lateral arm/forearm direction,
// followed by two ankle heights. Angles in radians, distances in metres.
const BEN_STRIDE = new Float32Array(17);
function benAccumulate(table, phase, weight) {
  if (weight <= 0) return;
  const n = table.length / 17, t = (phase - Math.floor(phase)) * n;
  const i = Math.floor(t), a = i*17, b = ((i+1)%n)*17;
  const right = (t-i)*weight*0.001, left = weight*0.001-right;
  for (let j=0; j<17; ++j) BEN_STRIDE[j] += table[a+j]*left + table[b+j]*right;
}
function benStride(phase, run, sprint) {
  BEN_STRIDE.fill(0);
  benAccumulate(BEN_CAPTURE.walk, phase, 1-run);
  benAccumulate(BEN_CAPTURE.jog, phase, run*(1-sprint));
  benAccumulate(BEN_CAPTURE.run, phase, run*sprint);
  return BEN_STRIDE;
}
function rpGait(st, mi, ex, tb, near) {
  const wl = st.pl, wa = st.pa; if (!(wl > 0.01)) return;
  const M = gaitModel(mi), h = ex.h, fem = st.fem ? 1 : 0, m = st.m, e = 1 - m, v = st.v, r = gaitRun(v), sp = gaitSprint(v), W = st.W || WK_BASE, wk = 1 - r, A = gaitLen(v) * wkLen(W, v), u = st.u, L = M.L, H = RG[RB.hips];
  // the person's own way (3w3-kieudi.js); it fades out when they run
  const stand = m + e * clamp((W[1] - 0.12) * 7, 0.1, 0.8), wLean = W[1] * (1 - r * 0.6) * stand, wHead = W[2] * (1 - r * 0.6) * stand, wDrop = W[3] * wk * stand, wArm = 1 + (W[4] - 1) * wk, wAb = W[5], wRoll = 1 + (W[6] - 1) * wk, wShy = 1 + (W[7] - 1) * wk, wWide = W[8] * wk, wToe = W[9], dr = W[10], bob = W[11] * wk * m, pk = W[12] * wk, cane = W[13] * wk;
  const dSw = dr * (Math.sin(tb * 1.35 + (h % 7)) * 0.6 + Math.sin(tb * 2.3) * 0.4), dFw = dr * Math.sin(tb * 0.95 + 2);
  // the jump (jumpPose in 1m-tocdo.js), eased: J = [knees bent, in the air, going up, running jump, over a car]
  const J = st.J || (st.J = [0, 0, 0, 0, 0]), T0 = st.jp, je = Math.min(1, (_RL.dt || 0) * 17); for (let i = 0; i < 5; i++) J[i] += ((T0 ? T0[i] : 0) - J[i]) * je;
  st.cr = (st.cr || 0) + ((st.cw || 0) - (st.cr || 0)) * je * 0.5; const cr = st.cr, cg = cr * (1 - wa * 0.999) * (st.gu ? 1 : 0);   // crouching; cg: aiming at the same time
  const [jc, ja, ju, jr, jv] = J, jUp = ja * Math.max(0, ju), jDn = ja * Math.max(0, -ju), jTop = ja * (1 - Math.abs(ju));
  const c = Math.cos(TAU * u), s = Math.sin(TAU * u), q1 = (h % 97) / 97, q2 = ((h >> 5) % 89) / 89, q3 = ((h >> 9) % 83) / 83;
  /* standing: the weight on one leg (wt 1: the left, -1: the right), its hip out and up, the other knee soft and that foot a
     little ahead; the shoulders tip the other way. Now and then the legs change over. ct: how much (soldiers little) */
  const w0 = clamp(Math.sin(tb * (0.17 + q3 * 0.08) + q1 * 6) * 5, -1, 1), wt = w0 * (1.5 - 0.5 * w0 * w0) * e, ct = (0.72 + 0.28 * q2) * clamp(0.3 + 0.7 * W[6], 0.45, 1.2) * (1 - cr) * (1 - ja) * (1 - jc) * (st.gu ? 0.5 : 1), wc = wt * ct, swy = Math.sin(tb * 0.63 + q2 * 6) * 0.003 * e, rs = (fem ? 0.1 : 0.084) * wc * wl, sl = e * (1 - cr) * (fem ? 0.03 : 0.05) * wl;
  // Match phase to the existing stride clock. Keep ground contact and all
  // horizontal foot placement on its original solver to avoid skating.
  const preview = (st.ben || 0) * (1-ja) * (1-jc) * (1-cr);
  const mix = preview * m * (1 - 0.8 * Math.max(cane,pk)) * (1-0.62*dr);
  const mocap = mix > 0.001 ? benStride(u,r,sp) : null;
  const brace = (st.benBrace || 0) * (1-ja) * (1-jc) * (1-cr) * wl;
  let roll = ((fem ? 0.075 : 0.042) * wRoll * s * (1 - r * 0.35) * m) * wl, yaw = -(0.075 + 0.05 * r) * A * c * m * wl + 0.08 * wc * wl;
  if (mocap) {
    roll += (mocap[1]*wRoll*m*wl - roll) * mix * 0.52;
    yaw += (mocap[0]*m*wl - yaw) * mix * 0.62;
  }
  const px = H[3], py = H[7], pz = H[11];
  rpTurnBones(GAIT_ALL, px, py, pz, 0, 1, 0, yaw); rpTurnBones(GAIT_ALL, px, py, pz, 0, 0, 1, roll + rs);
  // the chest turns against the hips and stays level; the head looks ahead
  const B = RG[GB('spine.001')];
  let shy = (0.07 + 0.13 * r + 0.05 * sp) * c * m * (0.75 + q3 * 0.5) * wShy * wa * wl, lean = (wLean + dFw * 0.1 + (0.02 + 0.12 * r + 0.13 * sp) * m + (q2 - 0.35) * 0.05 * m - sl * 0.7 + jc * 0.62 + cr * 0.52 - cg * 0.4 + ja * 0.1 + jDn * 0.14 + jv * 0.5) * wl;
  if (mocap) {
    shy = lerp(shy, mocap[2]*wa*wl*m*wShy, mix*0.46);
    lean += mocap[4]*mix*wl*(0.26+0.37*wa);
  }
  // The shooter leads with the left foot and sinks into both knees. Hands
  // are solved afterwards against the weapon, including the shotgun pump.
  lean += brace * (0.085*e + 0.03*m);
  const bank = mocap ? mocap[3]*mix*wl*(0.16+0.44*wa) : 0;
  rpTurnBones(GAIT_UP, B[3], B[7], B[11], 0, 0, 1, bank - roll * 1.12 - rs * 0.55 + (M.side + M.nx * 0.7 + dSw * 0.18) * wl); rpTurnBones(GAIT_UP, B[3], B[7], B[11], 0, 1, 0, shy - yaw); if (lean) rpTurnBones(GAIT_UP, B[3], B[7], B[11], 1, 0, 0, lean);
  if (e > 0.01) {   // the back is a curve, not a ruler: hollow at the loins, round at the shoulders, bent to the side over the leg that carries
    const C = RG[GB('spine.002')], D = RG[GB('spine.003')]; rpTurnBones(GAIT_S2, C[3], C[7], C[11], 0, 0, 1, -rs * 0.4); rpTurnBones(GAIT_S3, D[3], D[7], D[11], 0, 0, 1, -rs * 0.5); rpTurnBones(GAIT_S3, D[3], D[7], D[11], 1, 0, 0, sl * 0.9);
    const K = RG[GB('neck')], Q = RG[GB('head')]; rpTurnBones(GAIT_HD, K[3], K[7], K[11], 0, 0, 1, rs * 0.45); rpTurnBones(GAIT_HD, K[3], K[7], K[11], 1, 0, 0, sl * 0.9); rpTurnBones([GB('head')], Q[3], Q[7], Q[11], 1, 0, 0, -sl * 1.2);
  }
  const N = RG[GB('neck')]; rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 0, 1, -(M.side + M.nx * 0.7 - dSw * 0.1) * wl); rpTurnBones(GAIT_HD, N[3], N[7], N[11], 0, 1, 0, -shy * 0.9); if (lean - wLean * wl > 0.03 || wHead) rpTurnBones(GAIT_HD, N[3], N[7], N[11], 1, 0, 0, -Math.max(0, lean - wLean * wl) * 0.75 - (wHead - dr * (0.14 + 0.1 * Math.sin(tb * 1.1))) * wl);
  // the height of the hips and the shift to the leg that carries
  const g0 = gaitAt(u, r, sp, A), hip = M.ha + L * ((g0[3] * m + 0.9995 * e) - wDrop + bob * 0.035 * Math.max(0, Math.sin(TAU * (u * 2 - 0.12)))) - 0.004 * m - L * (0.27 * jc + cr * (0.36 + 0.05 * e)), sx = (0.018 * s * (1 - r * 0.5) * m + 0.034 * wc + swy + dSw * 0.035) * wl;
  const drop = brace * e * 0.049;
  const bounce = mocap ? clamp(mocap[6],-0.06,0.06) * mix * 0.24 : 0;
  const sway = mocap ? (mocap[5] - 0.018*s*(1-r*0.5))*mix*wl*0.74 : 0;
  const hj = (RG[GAIT_S[0].th][7] + RG[GAIT_S[1].th][7]) / 2, dy = (hip - Math.abs(wc) * (M.hx * 0.09 + 0.004) - hj) * wl, xc = (RG[GAIT_S[0].th][3] + RG[GAIT_S[1].th][3]) / 2 * wl; for (const k of GAIT_ALL) { RG[k][7] += dy + (bounce-drop)*wl; RG[k][3] += sx + sway - xc - M.nx * 0.45 * wl; RG[k][11] -= (jc * 0.13 + cr * 0.1) * wl; }
  const zc = (RG[GAIT_S[0].th][11] + RG[GAIT_S[1].th][11]) / 2 + (jc * 0.13 + cr * 0.1) * wl, out = 0.09 + q1 * 0.16 - fem * 0.05;
  for (let i = 0; i < 2; i++) {
    const S = GAIT_S[i], k = S.k, g = gaitAt(u + (i ? 0.5 : 0), r, sp, A), ug = ((u + (i ? 0.5 : 0)) % 1 + 1) % 1, free = clamp(-wt * k, 0, 1) * ct, step = 4 * clamp(-w0 * k, 0, 1) * (1 - clamp(-w0 * k, 0, 1)) * e * ct;   // free: the leg at rest; step: it is just being moved
    const uf = u + (i ? 0.5 : 0) + i * 31, n0 = Math.floor(uf), miss = dr > 0.02 ? dr * 0.1 * m * wk * lerp(wkMiss(n0), wkMiss(n0 + 1), smooth01(ug, GAIT[0].to, 1)) : 0;
    const wd = (fem ? 0.034 : 0.052) * (1 - r * 0.45), ax = k * ((wd + wWide) * m + (M.hx * (fem ? 0.74 : 0.95) + 0.034 * free + q3 * 0.02 + Math.max(0, wWide) * 0.7) * e) + miss, jb = i === 0 ? 1 : -1, ay = M.ha + L * (g[1] * m + ja * (0.03 + 0.17 * jTop + 0.05 * jDn) * (1 - jr) + jr * (jb > 0 ? 0.24 : 0.3) + jv * 0.2 + cr * e * (jb > 0 ? 0 : 0.09)) + 0.014 * step, az = zc + L * (g[0] * m + jUp * -0.05 + jDn * 0.06 + jTop * 0.03 + jr * (jb > 0 ? 0.36 : -0.38) + cr * e * (jb > 0 ? 0.2 : -0.24)) + e * ((0.05 + q3 * 0.05) * free - 0.028 + k * 0.012 * (q2 - 0.5));
    // Follow the recorded lift only during swing. The planted ankle stays
    // on the ground even if the performer and game character differ in size.
    const lift = mocap ? mix * smooth01(g[1],0.018,0.104) * 0.42 *
      clamp(mocap[15+i] * L/0.831416 - g[1]*L, -0.093, 0.11) : 0;
    const stepOut = brace * e;
    RP_STR = 0.9985 + 0.0011 * e;
    rpReach(S.q, ax + k*stepOut*0.065, ay + lift, az + k*stepOut*0.137,
      k * (0.1 + 0.26 * free), 0.15, 1, wl);
    RP_STR = 0.985;
    if (wl > 0.4) {   // the foot: its tilt over the step, the toes flat while they push
      const tilt = g[2] * m + jUp * -0.75 - jTop * 0.45 - jDn * 0.12 - jr * (jb > 0 ? -0.3 : 0.5) - cr * e * (jb > 0 ? 0 : 0.6), to = k * ((out + wToe) * (m * 0.6 + e) + 0.2 * free), F = RG[S.ft], T = RG[S.toe], f = gaitFoot, a = -tilt, push = ug < GAIT[r > 0.5 ? 1 : 0].to + 0.03 && tilt < 0 ? 0.25 : 1, cy = Math.cos(to), sy = Math.sin(to);
      const ca = Math.cos(a), sa = Math.sin(a), O = M.off[i], y = O[1] * ca - O[2] * sa, z = O[1] * sa + O[2] * ca;
      f(S.ft, M.ft[i], ca, -sa, cy, sy); T[3] = F[3] + O[0] * cy + z * sy; T[7] = F[7] + y; T[11] = F[11] - O[0] * sy + z * cy;
      const b = a * push; f(S.toe, M.toe[i], Math.cos(b), -Math.sin(b), cy, sy);
    }
    if (wa > 0.01) {   // the arm swings against the leg of its side
      const am = (0.75 + q3 * 0.55) * (fem ? 0.9 : 1), cc = -(i ? -c : c), ra = smooth01(v, 20, 34), qa = 0.5 + 0.5 * Math.sin(h % 101 + k * 2.1), qb = 0.5 + 0.5 * Math.sin(h % 67 * 1.7 + k * 1.3);   // ra: how much the arms run (elbows bent); qa, qb: the two arms of a person do not hang alike
      // The forearm lags the shoulder by a small fraction of a stride. At heel strike the
      // clavicle cushions the impact, then relaxes as the arm swings through.
      const swing = near ? m * (1 - jc) * (1 - ja) * (1 - cr) * (1 - pk) * (1 - cane) : 0;
      const lag = k * s * swing * (0.064 + 0.092 * ra);
      const settle = swing * (0.014 + 0.023 * ra) * (c * c - 0.5);
      let sw = (-0.06 + 0.4 * A * am * wArm * cc) * (1 - ra) * m + (-0.75 * jc * (1 - ja) + 1.75 * jUp + 1.0 * jTop + 0.45 * jDn) * (1 - jr * 0.5) + jr * (i ? 0.7 : -0.8) - jv * 0.7 + cr * 0.3 + (-0.26 + cc * (0.5 + 0.4 * sp)) * ra * m + (-0.1 + 0.07 * qa + Math.sin(tb * 0.8 + k) * 0.012) * e;
      let el = lag + ((0.17 + 0.2 * Math.max(0, cc) * A) * (1 - ra) + (1.5 + cc * 0.28) * ra) * m + (0.26 + qb * 0.16 + q1 * 0.08) * e + jc * 0.3 + cr * 0.85 + ja * 0.55 + jr * 0.6, ab = (fem ? 0.1 : 0.13) + q2 * 0.05 + r * 0.05 * m + wAb * (1 - r * 0.7) + dr * 0.12 * (1 + Math.sin(tb * 1.7 + k * 1.3)) * 0.5 + ja * 0.28 + jDn * 0.2, inn = ra * m * (0.3 + 0.22 * Math.max(0, cc)) - ab * 0.3 * (1 - ra) * m + (0.03 + 0.05 * qa) * e;
      if (mocap) {
        const j = 7+i*4, kArm = mix*0.74;
        sw = lerp(sw, mocap[j] * (0.78 + 0.22*wArm), kArm);
        el = lerp(el, mocap[j+1], kArm);
        ab = lerp(ab, clamp(mocap[j+2],0.09,0.52), kArm*0.71);
        inn = lerp(inn, clamp(mocap[j+3],-0.15,0.65), kArm*0.87);
      }
      const U = RG[S.cl]; rpTurnBones(S.sho, U[3], U[7], U[11], 0, 0, 1, -k * (M.drop + settle) * wa);   // the shoulder comes down with the arm
      gaitAim(S.arm, S.arm[0], S.arm[1], k * Math.sin(ab), -Math.cos(sw), Math.sin(sw), wa);
      gaitAim(S.fore, S.arm[1], S.arm[2], -k * inn, -Math.cos(sw + el), Math.sin(sw + el), wa); gaitRoll(S, k * (0.5 * e + 0.38 * m * (1 - ra)) * wa);   // hanging, the backs of the hands look half ahead
      if (pk > 0.02) { const p = RG[RB.hips]; rpReach(S.S, p[3] + k * 0.2, p[7] - 0.03, p[11] + 0.06, k * 0.8, 0, -1, wa * pk); }
      if (cane > 0.02 && k < 0) {   // the stick goes with the left foot: planted, then swung forward
        const g = gaitAt(u, r, sp, A), z1 = zc + 0.3 * e + (L * g[0] * 0.8 + 0.16) * m, z0 = zc + 0.24 + L * g[0] * 0.22 * m, a = Math.atan2(z1 - z0, 0.8); rpReach('R', -0.23, 0.86 * Math.cos(a) + 0.02 + g[1] * L * 0.25 * m, z0, -0.7, -0.5, -0.8, wa * cane); st.cane = a;
      }
    }
  }
}
