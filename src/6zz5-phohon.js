/* ============ the living street, and the traces people leave ============
   Leaves fall from the trees, butterflies by day and fireflies by night, dogs and cats in the lanes, birds and
   crickets, a rainbow after rain. Traces: bullet holes in walls, footprints and tyre tracks on sand, mud and
   snow, cars that get muddy and the places that wash them. */
const HON = { leaf: [], fly: [], bug: [], pets: [], near: [], nearT: 0, foot: [], track: [], hole: [], wash: [], washing: null, bow: 0, bowT: 0, rained: 0, said: false, sndT: 3, petT: 0, pet: null, petted: 0, wall: null };
AT.leaf = 26; AT.wing = 27; AT.foot = 28; AT.hole = 29; AT.bug = 30;
// painted into the shared atlas (3b-scene.js)
function honAtlas(cell) {
  cell(AT.leaf, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(12, 64); g.quadraticCurveTo(58, 14, 118, 64); g.quadraticCurveTo(58, 112, 12, 64); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 64); g.lineTo(112, 64); g.stroke(); });
  cell(AT.wing, g => { g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 28, 46, 28, 32, s * 0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(64 + s * 22, 88, 19, 23, -s * 0.4, 0, TAU); g.fill(); } g.fillStyle = 'rgba(20,14,10,0.9)'; g.beginPath(); g.ellipse(64, 66, 5, 32, 0, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(64 + s * 40, 36, 7, 0, TAU); g.fill(); } });
  cell(AT.foot, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(82, 64, 34, 20, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(28, 64, 19, 15, 0, 0, TAU); g.fill(); g.globalAlpha = 0.5; g.fillRect(28, 54, 46, 20); });
  cell(AT.hole, g => { const r = mulberry32(77); g.fillStyle = 'rgba(214,206,190,0.95)'; g.beginPath(); for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, d = 30 + r() * 26; g.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,36,32,0.8)'; g.lineWidth = 2.5; for (let k = 0; k < 6; k++) { const a = r() * TAU; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.stroke(); } g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(64, 64, 17, 0, TAU); g.fill(); });
  cell(AT.bug, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,255,255,0.9)'); q.addColorStop(0.3, 'rgba(255,255,255,0.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
}
/* ---------- quads on walls (bullet holes here, painted tags in 6zz6-sontuong.js) ---------- */
const VS_WALL = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iC;
uniform mat4 uVP; uniform float uCell; out vec2 vUV; out vec4 vC; out vec3 vP;
void main() {
  vec3 n = vec3(cos(iA.w), 0.0, sin(iA.w)), t = vec3(n.z, 0.0, -n.x);
  vec3 p = iA.xyz + t * aQ.x * iB.x + vec3(0.0, aQ.y * iB.y, 0.0);
  vUV = (iB.zw + 0.5 + vec2(aQ.x, -aQ.y) * 0.98) * uCell; vC = iC; vP = p;
  gl_Position = uVP * vec4(p, 1.0);
}`;
let P_WALL = null;
function honWalls() {   // called by the view after the ground decals
  const k = 1 - R3.night * 0.62 - (R3.cloud || 0) * 0.12, m = [k, k, k, 1];
  if (!P_WALL) { P_WALL = glProgram(VS_WALL, FS_FX); useProg(P_WALL); gl.uniform1i(P_WALL.u.uAtlas, 0); QB.hole = glQuads(180); }
  useProg(P_WALL); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
  tagDraw(m);
  QB.hole.count = 0; for (const h of HON.hole) if (inView(h.x, h.y, 10)) qPush(QB.hole, h.x, h.z, h.y, h.a, h.r, h.r, ...atCell(AT.hole), 1, 1, 1, clamp((h.t + 240 - G.t) / 20, 0, 1));
  if (QB.hole.count) { useProg(P_WALL); gl.uniform1f(P_WALL.u.uCell, 1 / 8); QB.hole.dirty = true; drawQuads(P_WALL, QB.hole, TEX.atlas, false, m); }
  gl.polygonOffset(0, 0); gl.disable(gl.POLYGON_OFFSET_FILL);
}
// the wall a line from (x, y) along (dx, dy) meets at about t: the point on it and the way it faces
function wallHit(x, y, dx, dy, t) {
  let a = Math.max(0, t - 11), b = t; if (!solidAt(x + dx * b, y + dy * b, true)) return null;
  for (let k = 0; k < 9; k++) { const m = (a + b) / 2; if (solidAt(x + dx * m, y + dy * m, true)) b = m; else a = m; }
  const hx = x + dx * a, hy = y + dy * a, s = solidAt(x + dx * b, y + dy * b, true); if (!s || s.hill) return null;
  const O = s.ob, c = O ? O.c : 1, n = O ? O.s : 0, cx = O ? O.cx : (s.x0 + s.x1) / 2, cy = O ? O.cy : (s.y0 + s.y1) / 2, w = O ? O.hx : (s.x1 - s.x0) / 2, h = O ? O.hy : (s.y1 - s.y0) / 2, u = (hx - cx) * c + (hy - cy) * n, v = -(hx - cx) * n + (hy - cy) * c;
  const ang = Math.abs(u) - w > Math.abs(v) - h ? (u > 0 ? 0 : Math.PI) : (v > 0 ? Math.PI / 2 : -Math.PI / 2);
  return { x: hx, y: hy, a: ang + Math.atan2(n, c), s };
}
function honBullet(x, y, dx, dy, t, z) {
  if (!inView(x + dx * t, y + dy * t, 60)) return; const w = wallHit(x, y, dx, dy, t); if (!w) return;
  HON.hole.push({ x: w.x + Math.cos(w.a) * 0.3, y: w.y + Math.sin(w.a) * 0.3, z: Math.max(1.5, z + rr(-1.4, 1.4)), a: w.a, r: rr(1.5, 2.3), t: G.t }); if (HON.hole.length > 170) HON.hole.shift();
}
/* ---------- footprints, tyre tracks, mud ---------- */
function softGround(x, y) {   // what gives way underfoot: 'sand', 'snow', 'mud' or null
  if (x < BEACH.x1 - 8 && x > BEACH.x0 && y > BEACH.y0 && y < BEACH.y1) return seaD(x, y) > 6 ? null : 'sand';
  const s = surfaceAt(x, y); if (s === SURF.snow) return 'snow'; if (s !== SURF.dirt) return null;
  return y > SPAN + SHORE && x > -SHORE ? 'sand' : G.wet > 0.25 ? 'mud' : null;
}
const FOOT_C = { sand: [0.42, 0.33, 0.2, 0.5], snow: [0.36, 0.44, 0.56, 0.6], mud: [0.13, 0.09, 0.05, 0.55] };
function honFoot(p, run) {
  const L = p._fp || (p._fp = { x: p.x, y: p.y, k: 1 }), d = dist(p.x, p.y, L.x, L.y); if (d > 60) { L.x = p.x; L.y = p.y; return; } if (d < (run ? 13 : 7.2)) return;
  const a = Math.atan2(p.y - L.y, p.x - L.x); L.x = p.x; L.y = p.y; L.k = -L.k; const s = softGround(p.x, p.y); if (!s || p.z > 0) return;
  HON.foot.push({ x: p.x - Math.sin(a) * 1 * L.k, y: p.y + Math.cos(a) * 1 * L.k, a, s, z: p.ez || 0, gx: p._gx || 0, gy: p._gy || 0, t: G.t }); if (HON.foot.length > (LOWEND ? 140 : 320)) HON.foot.shift();
}
function honWheels(v, dt) {
  const sp = v.speed || 0, sf = v.boat || v.z > 1 || v.flip ? null : surfaceAt(v.x, v.y);
  if (sf === SURF.dirt && sp > 25) v.mud = Math.min(1, (v.mud || 0) + dt * Math.min(sp, 160) / 100 * (0.02 + G.wet * 0.09));
  else if (v.mud > 0 && G.rain > 0.3) v.mud = Math.max(0, v.mud - dt * 0.012);
  if (!sf || sp < 12) { v._tk = null; return; }
  const s = softGround(v.x, v.y) || (sf === SURF.dirt ? 'mud' : null), T = v._tk; if (!s) { v._tk = null; return; }
  if (T && dist(T.x, T.y, v.x, v.y) < 9) return;
  const w = v.type === 'moto' ? 0 : v.d.W * 0.4;
  if (T && dist(T.x, T.y, v.x, v.y) < 40) { const a = Math.atan2(v.y - T.y, v.x - T.x), l = dist(T.x, T.y, v.x, v.y) + 0.2; for (const k of w ? [-1, 1] : [0]) HON.track.push({ x: (v.x + T.x) / 2 - Math.sin(a) * w * k, y: (v.y + T.y) / 2 + Math.cos(a) * w * k, a, l, s, m: v.type === 'moto', z: (v.ez || 0) + (v._el || 0), gx: v._tx || 0, gy: v._ty || 0, t: G.t, dry: !softGround(v.x, v.y) }); while (HON.track.length > (LOWEND ? 160 : 420)) HON.track.shift(); }
  v._tk = { x: v.x, y: v.y };
}
const _mudC = [0, 0, 0];
function mudPaint(v, col) { const m = Math.min(1, v.mud) * 0.74; _mudC[0] = col[0] + (0.33 - col[0]) * m; _mudC[1] = col[1] + (0.24 - col[1]) * m; _mudC[2] = col[2] + (0.15 - col[2]) * m; return _mudC; }
/* ---------- washing ---------- */
function honWashSpots() {
  HON.wash.length = 0;
  for (const r of regions) {
    if (r.type !== 'parking' && r.type !== 'gas' || HON.wash.length > 3) continue; let best = null, bd = 0;
    for (let x = r.in.x0 + 40; x < r.in.x1 - 40; x += 14) for (let y = r.in.y0 + 46; y < r.in.y1 - 46; y += 14) {
      let d = 60; for (const s of spots) d = Math.min(d, Math.max(Math.abs(s.x - x) - 12, Math.abs(s.y - y) - 24)); if (d <= bd) continue;
      for (const q of [[0, 0], [-19, 0], [19, 0], [0, -34], [0, 34], [-15, -30], [15, 30], [15, -30], [-15, 30]]) if (solidAt(x + q[0], y + q[1]) || circAt(x + q[0], y + q[1], 6)) { d = 0; break; }
      if (d > bd) { bd = d; best = { x, y }; }
    }
    if (best && bd > 4) HON.wash.push(best);
  }
  for (const w of HON.wash) {
    const ch = chunkAt(w.x, w.y), g = ch.g.solid, blue = rgb01('#1f7fc4'), wh = rgb01('#eef2f4'), gr = rgb01('#5d646b');
    ch.g.ground.flat(w.x - 15, w.y - 32, w.x + 15, w.y + 32, 0.34, rgb01('#3f6f8a')); for (const k of [-1, 1]) ch.g.ground.flat(w.x + k * 14 - 0.6, w.y - 32, w.x + k * 14 + 0.6, w.y + 32, 0.4, wh);
    for (const k of [-1, 1]) { g.box(w.x + k * 17 - 1.6, 0, w.y - 3, w.x + k * 17 + 1.6, 31, w.y + 3, blue); g.box(w.x + k * 15 - 0.5, 2, w.y - 1.4, w.x + k * 15 + 0.5, 28, w.y + 1.4, gr); for (let y = 5; y < 28; y += 5) g.box(w.x + k * 14.6 - 0.8, y, w.y - 0.5, w.x + k * 14.6 + 0.4, y + 0.8, w.y + 0.5, wh); addCirc(w.x + k * 17, w.y, 3, 'post'); }
    g.box(w.x - 19, 30, w.y - 3.4, w.x + 19, 36, w.y + 3.4, wh); for (const k of [-1, 1]) pvText(ch, 'RỬA XE', '#1f7fc4', 'shop', w.x, 33, w.y + k * 3.6, k, 0, 22, 5);
  }
}
const honWashAt = () => P.car && !P.car.boat ? HON.wash.find(w => Math.abs(P.car.x - w.x) < 26 && Math.abs(P.car.y - w.y) < 44) : null;
function honHint() {
  if (HON.washing) return 'ĐANG RỬA XE…';
  if (honWashAt()) return clKey() + 'RỬA XE (15.000₫)' + (P.car.mud > 0.08 ? ' · BẨN ' + Math.round(P.car.mud * 100) + '%' : ' · XE ĐANG SẠCH');
  const a = petNear(); return a ? clKey() + (a.cat ? 'VUỐT VE MÈO' : 'VUỐT VE CHÓ') : null;
}
function honAction() {
  if (HON.washing) return true;
  if (honWashAt()) { if (G.money < 15000) { toast('Cần 15.000₫ để rửa xe'); return true; } if (P.car.speed > 25) { toast('Dừng xe trong khung đã anh'); return true; } G.money -= 15000; HON.washing = { v: P.car, t: 0 }; return true; }
  const a = petNear(); if (!a) return false;
  a.st = 'pet'; a.t = 2.2; a.a = Math.atan2(P.y - a.y, P.x - a.x); P.a = a.a + Math.PI; floatText(a.x, a.y - 8, '♥', '#ff6a8a'); petSound(a, true); HON.petted++;
  if (!a.pt) { a.pt = true; xpGain(2, 'vuốt ve ' + (a.cat ? 'mèo' : 'chó')); toast(a.cat ? 'Mèo dụi đầu vào chân anh' : 'Chó vẫy đuôi, chạy theo anh một đoạn'); }
  return true;
}
/* ---------- dogs and cats ---------- */
const PET_C = { dog: ['#c98f4e', '#2b2623', '#e9e2d4', '#8a5a34', '#d9b27a'], cat: ['#e0964a', '#8d8f92', '#24211f', '#f0ece4', '#b08a5e'] };
function petTube(g, S, col, seg) {   // a smooth tube along x through the rings [x, y, half height, half width]
  seg = seg || 9; const base = g.vc; g.grow(S.length * seg + 2, S.length * seg * 6);
  for (let i = 0; i < S.length; i++) { const [x, y, h, w] = S[i], p = S[Math.max(0, i - 1)], n = S[Math.min(S.length - 1, i + 1)], sl = -((n[2] + n[3]) - (p[2] + p[3])) / 2 / (Math.abs(n[0] - p[0]) + 0.01); for (let k = 0; k < seg; k++) { const a = k / seg * TAU, ny = Math.sin(a), nz = Math.cos(a), l = Math.hypot(1, sl * 0.7); g.v(x, y + ny * h, nz * w, [(sl * 0.7) / l * Math.sign(n[0] - p[0] || 1), ny / l, nz / l], typeof col === 'function' ? col(x, ny) : col); } }
  const add = (a, b, c) => { const P0 = g.P, q = i => [P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]], A = q(a), B = q(b), C = q(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], m = [g.N[a * 4], g.N[a * 4 + 1], g.N[a * 4 + 2]], f = N[0] * m[0] + N[1] * m[1] + N[2] * m[2] < 0; g.I[g.ic++] = a; g.I[g.ic++] = f ? c : b; g.I[g.ic++] = f ? b : c; };
  for (let i = 0; i + 1 < S.length; i++) for (let k = 0; k < seg; k++) { const a = base + i * seg + k, b = base + i * seg + (k + 1) % seg; add(a, b, a + seg); add(b, b + seg, a + seg); }
}
function honInit() {
  const W = [1, 1, 1], belly = (x, n) => n < -0.4 ? W : [0.9, 0.88, 0.86], dk = [0.12, 0.1, 0.1], n = 10;
  for (const cat of [0, 1]) {
    const b = new Geo(), h = new Geo(), l = new Geo(), t = new Geo(), K = cat ? 'cat' : 'dog';
    petTube(b, cat ? [[-4.4, 4, 0.2, 0.2], [-3.9, 4, 1.1, 0.95], [-2, 4.1, 1.35, 1.15], [0, 4.1, 1.2, 1.05], [2, 4.1, 1.3, 1.1], [3.2, 4.3, 1.05, 0.9], [4, 4.6, 0.3, 0.3]] : [[-5, 5.4, 0.2, 0.2], [-4.4, 5.3, 1.3, 1.1], [-2.4, 5.2, 1.6, 1.35], [0, 5, 1.55, 1.35], [2.4, 5, 1.95, 1.6], [4, 5.5, 1.6, 1.3], [5, 6, 0.4, 0.4]], belly);
    // the head turns about the neck at the origin
    if (cat) { petTube(h, [[-1, -0.4, 0.8, 0.7], [0.6, 0.9, 1, 1], [1.3, 1.1, 1.15, 1.2], [2.3, 1, 0.85, 0.9], [2.9, 0.75, 0.2, 0.2]], W, 8); for (const s of [-1, 1]) { h.cone(1, s * 0.8, 1.9, 3.1, 0.45, 5, W); h.ico(2.35, 1.25, s * 0.45, 0.2, [0.5, 0.75, 0.2]); } h.ico(2.9, 0.85, 0, 0.16, [0.9, 0.5, 0.5]); }
    else { petTube(h, [[-1.6, -1.4, 1.2, 1], [0.4, 0.6, 1.1, 0.95], [1.4, 1.2, 1.3, 1.2], [2.4, 1, 1, 0.95], [3.4, 0.6, 0.6, 0.6], [4.6, 0.5, 0.5, 0.5], [5, 0.5, 0.2, 0.2]], W, 8); for (const s of [-1, 1]) { h.tri([0.6, 2.2, s * 0.5], [1.5, 2.2, s * 1.1], [0.7, 3.6, s * 1.1], [0.75, 0.75, 0.75]); h.tri([1.5, 2.2, s * 1.1], [0.6, 2.2, s * 0.5], [0.7, 3.6, s * 1.1], [0.75, 0.75, 0.75]); h.ico(2.5, 1.5, s * 0.72, 0.2, dk); } h.ico(4.95, 0.75, 0, 0.32, dk); }
    // a leg hangs from the origin; the tail points back and up
    const L = cat ? 3.4 : 4.4, w = cat ? 0.42 : 0.55; l.cyl(0, 0, -L, 0.5, w, 6, W); l.cyl(0.25, 0, -L, -L + 0.5, w * 1.25, 6, W);
    petTube(t, cat ? [[0, 0, 0.35, 0.35], [-1.6, 0.6, 0.35, 0.35], [-3, 2, 0.32, 0.32], [-3.6, 3.8, 0.25, 0.25], [-3.4, 4.6, 0.08, 0.08]] : [[0, 0, 0.45, 0.45], [-1.6, 1, 0.5, 0.5], [-2.6, 2.6, 0.45, 0.45], [-2.4, 3.8, 0.15, 0.15]], W, 6);
    IM[K + 'B'] = glInst(b, n); IM[K + 'H'] = glInst(h, n); IM[K + 'L'] = glInst(l, n * 4); IM[K + 'T'] = glInst(t, n);
  }
  honWashSpots();
}
const _pB = new Float32Array(12), _pL = new Float32Array(12), _pO = new Float32Array(12);
function drawPet(a) {
  const cat = a.cat, K = cat ? 'cat' : 'dog', c = a.c, run = a.v > 60, sit = a.sit, bob = a.v > 5 ? Math.abs(Math.sin(a.ph)) * (run ? 1 : 0.25) : 0;
  const put = (m, x, y, z, yaw, pitch) => { m34(_pL, x, y, z, yaw, pitch, 0, 1); m34mul(_pO, _pB, _pL); instPushM(m, _pO, c[0], c[1], c[2], 0); };
  m34(_pB, a.x, (a.ez || 0) + bob - sit * (cat ? 0.9 : 1.2), a.y, a.a, sit * 0.62 + (run ? Math.sin(a.ph) * 0.12 : 0), 0, a.s);
  put(IM[K + 'B'], 0, 0, 0, 0, 0);
  put(IM[K + 'H'], cat ? 3.6 : 4.4, cat ? 4.8 : 6.4, 0, a.hd * 0.6, -sit * 0.6 + (a.st === 'pet' ? 0.25 : a.sniff ? -0.7 : Math.sin(G.t * 0.7 + a.ph) * 0.06));
  put(IM[K + 'T'], cat ? -4 : -4.7, cat ? 4.4 : 5.9, 0, Math.sin(G.t * (a.st === 'pet' || a.fo > 0 ? 16 : 3) + a.k) * (cat ? 0.25 : 0.55), run ? 0.7 : 0);
  const A = Math.min(1, a.v / 30) * (run ? 0.75 : 0.45), hx = cat ? 2.6 : 3.2, bx = cat ? -3 : -3.6, z = cat ? 0.75 : 1, y = cat ? 3.4 : 4.4;
  for (const [x, s, o] of run ? [[hx, 1, 0], [hx, -1, 0.5], [bx, 1, 3.2], [bx, -1, 3.6]] : [[hx, 1, 0], [hx, -1, Math.PI], [bx, 1, Math.PI], [bx, -1, 0]]) put(IM[K + 'L'], x, y, s * z, 0, Math.sin(a.ph + o) * A + (sit ? (x > 0 ? -0.62 : 0.75) * sit : 0));
}
function petSound(a, soft) {
  const v = vol(a.x, a.y) * (soft ? 0.7 : 1); if (v < 0.02) return; const d = spat(a.x, a.y), t = AU.ctx ? AU.ctx.currentTime : 0;
  if (a.cat) { tone(520, 0.16, 0.05 * v, 'triangle', t, 780, d); tone(780, 0.3, 0.05 * v, 'triangle', t + 0.15, 430, d); }
  else for (const k of soft ? [0] : [0, 0.24]) { tone(rr(430, 500), 0.11, 0.09 * v, 'sawtooth', t + k, 170, d); nz(0.08, 900, 0.09 * v, 'bandpass', 1.2, d); }
}
function petNear() { if (!P.active || P.car || P.downT > 0 || P.hp <= 0) return null; let b = null, bd = 16 * 16; for (const a of HON.pets) { const d = dist2(a.x, a.y, P.x, P.y); if (d < bd && a.st !== 'flee' && a.st !== 'pet') { bd = d; b = a; } } return b; }
function petSpawn(cat, x, y) { const cs = PET_C[cat ? 'cat' : 'dog'], a = { cat, x, y, a: rr(0, TAU), v: 0, vx: 0, vy: 0, ph: rr(0, 6), c: rgb01(pick(cs)), s: rr(0.85, 1.1), st: 'idle', t: rr(1, 4), sit: 0, hd: 0, k: Math.random() * 6, fo: 0, ez: 0, barkT: rr(6, 20) }; HON.pets.push(a); return a; }
function petTick(a, dt) {
  a.t -= dt; if (a.fo > 0) a.fo -= dt; a.barkT -= dt; const pd = dist(a.x, a.y, P.x, P.y), sneak = P.crouch || Math.hypot(P.vx, P.vy) < 5; let want = 0, tx = a.tx, ty = a.ty;
  if (G.fightT > G.t && pd < 300 || a.cat && a.st !== 'pet' && !P.car && pd < 34 && !sneak) { if (a.st !== 'flee') { a.st = 'flee'; a.t = 3.5; const o = Math.atan2(a.y - P.y, a.x - P.x) + rr(-0.6, 0.6); a.tx = a.x + Math.cos(o) * 260; a.ty = a.y + Math.sin(o) * 260; if (a.cat) petSound(a); } }
  for (const v of vehicles) if (v.speed > 40 && dist2(v.x, v.y, a.x, a.y) < 95 * 95) { const rx = a.x - v.x, ry = a.y - v.y, al = (rx * v.vx + ry * v.vy) / v.speed, sd = (rx * -v.vy + ry * v.vx) / v.speed; if (al > -10 && Math.abs(sd) < 26) { const s = sd < 0 ? -1 : 1; a.st = 'flee'; a.t = 1; a.tx = a.x - v.vy / v.speed * s * 90; a.ty = a.y + v.vx / v.speed * s * 90; break; } }   // always out of the way of a car
  if (a.st === 'pet') { if (a.t <= 0) { a.st = 'idle'; a.t = 1; if (!a.cat) a.fo = 40; } }
  else if (a.st === 'flee') { want = a.cat ? 135 : 120; tx = a.tx; ty = a.ty; if (a.t <= 0) { a.st = 'idle'; a.t = rr(1, 3); } }
  else if (a.fo > 0 && !P.car) { if (pd > 26) { want = pd > 70 ? 135 : 60; tx = P.x; ty = P.y; } }
  else if (a.st === 'walk') { want = a.cat ? 22 : 30; if (a.t <= 0 || dist(a.x, a.y, tx, ty) < 5) { a.st = 'idle'; a.t = rr(2, 8); a.sniff = Math.random() < 0.4; } }
  else if (a.t <= 0) { const o = rr(0, TAU), d = rr(40, 130), x = a.x + Math.cos(o) * d, y = a.y + Math.sin(o) * d; a.t = 1; if (clearPath(a.x, a.y, x, y) && !circAt(x, y, 4) && seaD(x, y) < -10) { a.st = 'walk'; a.tx = x; a.ty = y; a.t = 9; a.sniff = false; } }
  if (!a.cat && a.barkT <= 0) { a.barkT = rr(9, 30); if (pd < 260 && (pd < 80 || Math.random() < 0.4)) petSound(a); }
  const rest = a.st === 'idle' && a.t > 1 && !a.sniff && a.fo <= 0 && want === 0; a.sit += ((rest ? 1 : 0) - a.sit) * Math.min(1, dt * 4); a.v += (want - a.v) * Math.min(1, dt * 6);
  if (a.v > 2 && want) { const o = Math.atan2(ty - a.y, tx - a.x); a.a += wrapAng(o - a.a) * Math.min(1, dt * 7); }
  a.x += Math.cos(a.a) * a.v * dt; a.y += Math.sin(a.a) * a.v * dt; a.ph += a.v * dt * (a.cat ? 0.34 : 0.28); const ox = a.x, oy = a.y; pedCollideStatic(a, 3.5); if (a.st === 'walk' && dist2(ox, oy, a.x, a.y) > 0.5) a.t = 0;
  a.ez = Math.max(elevTop(a.x, a.y) || 0, 0) || groundZ(a.x, a.y);
  a.hd += ((pd < 90 && !P.car ? clamp(wrapAng(Math.atan2(P.y - a.y, P.x - a.x) - a.a), -1.2, 1.2) : 0) - a.hd) * Math.min(1, dt * 4);
}
/* ---------- every frame ---------- */
function honTick(dt) {
  if (G.state !== 'play') return; const o = P.car || P, day = R3.night < 0.35, wet = G.rain > 0.12, lo = LOWEND ? 0.5 : 1;
  if ((HON.nearT -= dt) <= 0) { HON.nearT = 1.2; HON.near = []; for (const t of trees) if (Math.abs(t.x - cam.x) < 260 && Math.abs(t.y - cam.y) < 260 && t.r > 6) { HON.near.push(t); if (HON.near.length > 60) break; } }
  const N = HON.near, w = 0.25 + (G.gust || 0);
  if (N.length && HON.leaf.length < 46 * lo && Math.random() < dt * (0.6 + w * 7) * lo) { const t = pick(N), q = rr(0, TAU), d = Math.random() * t.r * 1.6, x = t.x + Math.cos(q) * d, y = t.y + Math.sin(q) * d, g = groundZ(x, y); HON.leaf.push({ x, y, g, z: g + rr(24, 44), r: rr(0.9, 1.6), p: rr(0, 6), t: 0, c: pick([[0.55, 0.62, 0.2], [0.78, 0.6, 0.18], [0.66, 0.36, 0.14], [0.42, 0.55, 0.2]]) }); }
  for (let k = HON.leaf.length - 1; k >= 0; k--) { const l = HON.leaf[k]; l.t += dt; if (l.z > l.g + 0.5) { l.z -= dt * (9 + Math.sin(l.t * 3 + l.p) * 5); l.x += dt * (w * 26 + Math.sin(l.t * 2.3 + l.p) * 9); l.y += dt * (w * 11 + Math.cos(l.t * 2.7 + l.p) * 9); l.end = l.t; } else if (l.t > l.end + 9 || dist2(l.x, l.y, cam.x, cam.y) > 420 * 420) HON.leaf.splice(k, 1); }
  const green = N.length > 2, nf = day && !wet && green ? 9 * lo : 0, nb = !day && !wet && green ? 26 * lo : 0;
  const near = (r0, r1) => { const t = pick(N), a = rr(0, TAU), d = rr(r0, r1); return [t.x + Math.cos(a) * d, t.y + Math.sin(a) * d]; };
  if (HON.fly.length < nf && Math.random() < dt * 3) { const [x, y] = near(4, 50); HON.fly.push({ x, y, a: rr(0, TAU), z: rr(6, 16), p: rr(0, 6), c: pick([[1, 0.86, 0.2], [1, 1, 1], [1, 0.55, 0.15], [0.45, 0.7, 1], [0.95, 0.4, 0.6]]), s: rr(1.5, 2.4), t: rr(12, 30) }); }
  for (let k = HON.fly.length - 1; k >= 0; k--) { const f = HON.fly[k]; f.t -= dt; f.a += Math.sin(G.t * 1.7 + f.p) * dt * 3; f.x += Math.cos(f.a) * 15 * dt; f.y += Math.sin(f.a) * 15 * dt; f.zz = groundZ(f.x, f.y) + f.z + Math.sin(G.t * 2.4 + f.p) * 3; if (f.t < 0 || !nf || dist2(f.x, f.y, cam.x, cam.y) > 340 * 340 || solidAt(f.x, f.y)) HON.fly.splice(k, 1); }
  if (HON.bug.length < nb && Math.random() < dt * 8) { const [x, y] = near(6, 60); if (!solidAt(x, y)) HON.bug.push({ x, y, z: rr(3, 15), p: rr(0, 6), a: rr(0, TAU), t: rr(10, 24) }); }
  for (let k = HON.bug.length - 1; k >= 0; k--) { const f = HON.bug[k]; f.t -= dt; f.a += Math.sin(G.t + f.p) * dt * 2; f.x += Math.cos(f.a) * 7 * dt; f.y += Math.sin(f.a) * 7 * dt; if (f.t < 0 || !nb && Math.random() < dt || dist2(f.x, f.y, cam.x, cam.y) > 340 * 340) HON.bug.splice(k, 1); }
  // dogs and cats
  if ((HON.petT -= dt) <= 0) { HON.petT = 2.5; if (!ZG.on && !HORDE.on && !CUT.on && HON.pets.length < (LOWEND ? 3 : 5) && !G.inside) { const s = freeSpotNear(o.x, o.y, 170, 420, false); if (s && seaD(s.x, s.y) < -20 && !inView(s.x, s.y, 12)) petSpawn(Math.random() < 0.42, s.x, s.y); } }
  for (let k = HON.pets.length - 1; k >= 0; k--) { const a = HON.pets[k]; petTick(a, dt); if (dist2(a.x, a.y, o.x, o.y) > 620 * 620 || ZG.on) HON.pets.splice(k, 1); }
  // traces
  if (!P.car && P.active) honFoot(P, Math.hypot(P.vx, P.vy) > 100);
  if (!LOWEND) { let n = 0; for (const p of peds) if (p.state !== 'job' && p.state !== 'down' && dist2(p.x, p.y, cam.x, cam.y) < 230 * 230) { honFoot(p, false); if (++n > 14) break; } }
  for (const v of vehicles) if (v === P.car || v.driver && dist2(v.x, v.y, cam.x, cam.y) < 380 * 380) honWheels(v, dt);
  while (HON.foot.length && G.t - HON.foot[0].t > 50) HON.foot.shift(); while (HON.track.length && G.t - HON.track[0].t > 50) HON.track.shift(); while (HON.hole.length && G.t - HON.hole[0].t > 240) HON.hole.shift();
  const W = HON.washing;
  if (W) { const v = W.v; W.t += dt; if (v !== P.car || v.dead) HON.washing = null; else { v.vx *= 0.8; v.vy *= 0.8; v.throttle = 0; v.hb = true; for (let k = 0; k < 3; k++) { const q = rr(-1, 1) * v.d.L * 0.5, s = Math.random() < 0.5 ? -1 : 1; addPart('puff', v.x + Math.cos(v.a) * q - Math.sin(v.a) * s * v.d.W * 0.7, v.y + Math.sin(v.a) * q + Math.cos(v.a) * s * v.d.W * 0.7, rr(-20, 20), rr(-20, 20), rr(0.3, 0.6), rr(1.6, 3.4), { c: W.t < 2.2 ? '#f4fbff' : '#bfe0f4' }); } if (Math.random() < dt * 9) nz(0.25, 2600, 0.05, 'highpass'); if (W.t > 1) v.mud = Math.max(0, (v.mud || 0) - dt * 0.45); if (W.t > 4.2) { v.mud = 0; HON.washing = null; toast('Xe sạch bóng · -15.000₫'); sfxSuccess(); } } }
  // a rainbow when the rain has gone and the sun is out
  if (G.rain > 0.3) { HON.rained = 1; HON.said = false; HON.bowT = 0; } else if (HON.rained && G.rain < 0.12 && day) { HON.rained = 0; HON.bowT = 110; if (!HON.said) { HON.said = true; toast('Tạnh mưa rồi, có cầu vồng kìa anh!'); } }
  if (HON.bowT > 0) HON.bowT -= dt; HON.bow += ((HON.bowT > 0 && day ? 1 : 0) - HON.bow) * Math.min(1, dt * 0.35);
  // birds by day, crickets by night
  if ((HON.sndT -= dt) <= 0) { HON.sndT = day ? rr(2.5, 8) : rr(0.8, 2.4); if (green && !wet && AU.ctx) { const t = pick(N), v = vol(t.x, t.y) * 0.5, d = spat(t.x, t.y), t0 = AU.ctx.currentTime; if (day) for (let k = 0, n = 2 + Math.random() * 3 | 0, f = rr(2500, 3600); k < n; k++) tone(f * rr(0.9, 1.1), 0.09, 0.02 * v, 'sine', t0 + k * 0.13, f * rr(1.1, 1.35), d); else for (let k = 0; k < 4; k++) tone(4300, 0.035, 0.012 * v, 'square', t0 + k * 0.07, 4200, d); } }
}
function honDraw() {
  const dq = QB.decN, bn = QB.billN, ba = QB.billA, L = atCell(AT.leaf), F = atCell(AT.foot), S = atCell(AT.skid);
  for (const l of HON.leaf) { if (!inView(l.x, l.y, 6)) continue; if (l.z > l.g + 0.5) qPush(bn, l.x, l.z, l.y, l.r, ...L, l.t * 3 + l.p, 0.35 + 0.65 * Math.abs(Math.sin(l.t * 4 + l.p)), ...l.c, 1); else qPush(dq, l.x, l.g + 0.5, l.y, l.p, l.r * 1.9, l.r * 1.2, ...L, ...l.c, clamp((l.end + 9 - l.t) / 2, 0, 1)); }
  for (const f of HON.fly) if (inView(f.x, f.y, 6)) qPush(bn, f.x, f.zz || f.z, f.y, f.s, ...atCell(AT.wing), Math.sin(f.a) * 0.4, 0.2 + 0.8 * Math.abs(Math.sin(G.t * 17 + f.p)), ...f.c, 1);
  for (const f of HON.bug) { const k = Math.max(0, Math.sin(G.t * 1.6 + f.p * 3)); if (k > 0.02 && inView(f.x, f.y, 6)) qPush(ba, f.x, groundZ(f.x, f.y) + f.z + Math.sin(G.t + f.p) * 2, f.y, 2.6, ...atCell(AT.bug), 0, 1, 0.75 * k, 1 * k, 0.25 * k, k); }
  for (const f of HON.track) { if (!inView(f.x, f.y, 14)) continue; const c = FOOT_C[f.s]; QT.x = f.gx; QT.y = f.gy; qPush(dq, f.x, f.z + 0.35, f.y, f.a, f.l, f.m ? 1.6 : 3, ...S, c[0], c[1], c[2], c[3] * (f.dry ? 0.45 : 1) * clamp((50 - G.t + f.t) / 12, 0, 1)); }
  for (const f of HON.foot) { if (!inView(f.x, f.y, 4)) continue; const c = FOOT_C[f.s]; QT.x = f.gx; QT.y = f.gy; qPush(dq, f.x, f.z + 0.4, f.y, f.a, 3.6, 2, ...F, c[0], c[1], c[2], c[3] * clamp((50 - G.t + f.t) / 12, 0, 1)); }
  QT.x = QT.y = 0;
  for (const a of HON.pets) if (inView(a.x, a.y, 12)) { drawPet(a); qPush(dq, a.x, (a.ez || 0) + 0.5, a.y, a.a, a.cat ? 9 : 11, a.cat ? 4.5 : 6, ...atCell(AT.shadow), 0, 0, 0, 0.32); }
}
function honMap(c, pos, S0, u, mini, mapHit) {
  for (const w of HON.wash) { const [x, y] = pos(w.x, w.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue; washIcon(c, x, y, (mini ? 0.6 : 0.95) * u); if (mapHit) mapHit(x, y, 12 * u, 'RỬA XE · 15.000₫, xe bẩn thành sạch bóng'); }
}
function washIcon(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#1f7fc4'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.strokeStyle = '#e8f6ff'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(5.5, 1, 0, 5); c.quadraticCurveTo(-5.5, 1, 0, -6); c.fill(); c.restore(); }
