'use strict';
/* ---------- real-looking vehicles (the user's request: 36 models; `XE.alias` gives a real body to an old name) ----------
   3z-xedata.js holds them (XED, loaded after the game has started). XE.M[key] is one model ready to draw:
   the parts with one photo (atlas) for all of them, wheels, doors cut out of the body, and `far`, the light
   version for a distance. Until the data is here, the game draws the older hand-built body of the same type.
   XE.alias: vehicle models of the game drawn with a real-looking one. The cabin seen from inside (nt1 in the
   tool, XE.M.noithat) is fitted into every ordinary car (xeFit). */
const XE = { on: true, M: {}, wait: [], ready: false, n: 0, alias: { bus: 'bus_ph', police: 'police_su', taxi: 'taxi_gd', hatch: 'hatch_ac', moto_rr: 'moto_sb', moto_r15: 'moto_yz', moto_cs: 'moto_yz', moto: 'moto_di', moto_sh2: 'moto_ma', moto_tg: 'moto_ga', moto_vi: 'moto_co', moto_ex: 'moto_ct' }, farD: LOWEND ? 110 : 270, drawn: 0, far: 0, own: [], liner: null };
/* per car: fit = [windscreen foot x, floor, roof, inner half width] for the shared cabin; own = the model's own cabin
   is used from inside; eye = the driver's eyes; rear = the eyes' x on the back seat (none: two seats); lf/lr = lamps */
const XE_CAR = {
  sedan_ki: { fit: [12.2, 2.6, 14.5, 7.2], rear: 1 },
  hatch_ac: { fit: [10.2, 2.4, 14.0, 7.15], rear: 1 },
  mpv_gd: { fit: [11.6, 2.6, 16.9, 7.5], rear: 1, cab: 1 },
  taxi_gd: { fit: [11.6, 2.6, 16.9, 7.5], rear: 1, cab: 1 },
  sport_az: { fit: [10.6, 2.0, 13.3, 7.6] },
  sport_v12: { fit: [13.6, 1.5, 11.5, 8.6], cab: 1, lf: [19.5, 5.2, 8.2], lr: [-22.3, 6.6, 7.2] },
  pickup_lb: { own: 1, eye: [0.2, 14.1, -3.8], roof: 16.4 },
  police_su: { fit: [12, 2.9, 15.9, 7.75], rear: 1, sir: 3 },
  truck_lc: { own: 1, eye: [18.4, 18.4, -5.3], roof: 22.4 },
  bus_ph: { own: 1, eye: [38.6, 19.4, -6.4], roof: 25.6, lf: [45.3, 6.2, 9.6], lr: [-45.6, 8, 10.5] },
  van_amb: { own: 1, eye: [9.6, 16.4, -4.5], roof: 19.9 },
  hatch_mi: { own: 1, eye: [-1.5, 11.7, -3.1], roof: 13.6, rear: 1 },
  // the bodies that took the place of the first, code-built ones (same names: shops, stories and saves know them)
  sport: { fit: [11.0, 2.0, 11.3, 7.4] },
  sport_gt: { fit: [8.8, 2.4, 12.8, 7.8] },
  sport_r35: { fit: [9.0, 2.3, 12.6, 7.5] },
  sport_f8: { fit: [10.0, 2.4, 11.3, 7.2] },
  sport_sv: { fit: [12.6, 2.4, 12.8, 8.2] },
  sport_hy: { fit: [11.6, 1.4, 9.9, 8.0], lf: [19.4, 4.9, 6.6] },
  sedan: { fit: [10.4, 2.6, 13.3, 7.1], rear: 1 },
  sedan_rs: { fit: [10.1, 1.9, 12.9, 7.2], rear: 1 },
  sedan_lux: { fit: [11.4, 2.1, 13.8, 8.0], rear: 1 },
  suv: { fit: [11.7, 2.7, 15.2, 7.5], rear: 1 },
  suv_lx: { fit: [10.7, 3.4, 16.4, 8.3], rear: 1, lf: [21.8, 8.6, 7.4], lr: [-22.4, 10.4, 7.6] },
  pickup: { fit: [11.4, 4.2, 16.3, 7.1] },
  // bikes: where the lamps are (z not 0: a pair); the glass of the mirrors: [x, y, z, width, height, how much nearer the outer edge is] left and right, 0 none, one entry: both sides
  moto_su: { mir: [[2.46, 11.55, 2.55, 1.05, 0.8, 0]], lf: [4.7, 10.3, 0], lr: [-8.7, 7.5, 0] }, moto_ga: { mir: [[2.0, 11.45, -3.2, 1.15, 0.8, -0.1], [2.72, 12.15, 2.8, 1.15, 0.95, 0]], lf: [6.0, 10.1, 0], lr: [-8.7, 7.7, 0] }, moto_co: { mir: [[2.12, 12.05, 3.15, 1.0, 1.0, 0]], lf: [5.9, 8.7, 0], lr: [-7.5, 5.6, 0] },
  moto_ve: { mir: [[2.14, 13.15, -3.2, 1.15, 1.2, 0], [2.06, 12.3, 4.05, 1.1, 1.1, 0]], lf: [5.1, 11.0, 0], lr: [-8.6, 5.6, 0] }, moto_di: { mir: [[3.2, 12.6, 3.66, 1.66, 0.86, -0.1]], lf: [4.9, 11, 0], lr: [-8.8, 4.6, 0] }, moto_ct: { mir: [[2.4, 11.95, 2.78, 1.55, 0.8, 0]], lf: [6.0, 9.0, 0], lr: [-9.1, 7.9, 0] },
  moto_cf: { mir: 0, lf: [6.7, 9.9, 0], lr: [-8.7, 6.7, 0] }, moto_ph: { mir: [[2.48, 13.45, 3.5, 1.2, 0.76, -0.39]], lf: [7.2, 9.9, 0], lr: [-9.8, 7.5, 0] }, moto_pk: { mir: [[2.66, 9.84, -3.18, 0.92, 0.92, -0.09], 0], lf: [7.2, 8, 0.7], lr: [-9.5, 9.3, 0] },
  moto_ma: { mir: [[3.18, 11.05, 3.28, 1.2, 0.7, -0.31]], lf: [8.4, 7.9, 1.5], lr: [-10.3, 7.9, 1.8] }, moto_yz: { mir: [[5.8, 10.6, 2.9, 1.16, 0.74, -0.42]], lf: [8.2, 7.7, 1], lr: [-8.6, 9.3, 0] }, moto_sb: { mir: 0, lf: [8.4, 7.5, 1.1], lr: [-9.2, 8.5, 0] },
};
{ // into the traffic, the shops, the garage (VMODELS is also the list a save may name)
  VMODELS.sedan.push('sedan_ki', 'sedan_ki', 'sedan_ki', 'mpv_gd', 'mpv_gd', 'mpv_gd', 'pickup_lb');
  VMODELS.hatch = ['hatch', 'hatch_mi'];
  VMODELS.sport.push('sport_az', 'sport_az', 'sport_az', 'sport_v12', 'sport_v12', 'sport_v12');
  const B = ['moto_su', 'moto_ga', 'moto_co', 'moto_ve', 'moto_di', 'moto_ct', 'moto_cf', 'moto_ph', 'moto_pk', 'moto_ma'];
  VMODELS.moto.push(...B, ...B);
  MODEL_DEF.truck_lc = Object.assign({}, MODEL_DEF.truck);
  Object.assign(MODEL_COLOR, { van_amb: '#f3f3f0', moto_pk: '#22304e', moto_ph: '#2b3a40' });
  Object.assign(TWO_SEATS, { sport_az: 1, sport_v12: 1, pickup_lb: 1, pickup: 1 });
  Object.assign(HD, { sport_v12: Object.assign({}, HD.sport_sv), hatch_mi: { cg: 5.3, wf: 0.63, drv: 'F', g: 2.15, hz: 2, z: 0.45, drift: 0.9 }, mpv_gd: { cg: 7.4, wf: 0.56, drv: 'F', g: 2, hz: 1.35, z: 0.38, drift: 0.75 }, pickup_lb: { cg: 7.6, wf: 0.57, drv: 'R', g: 1.95, hz: 1.4, z: 0.36, drift: 0.8 } });
  // seat height over the ground → the hips; bars, foot rests as in MOTO_RIDE
  const G1 = (m, x, h, px, ph, lean, bar, ft, pf) => { MOTO_RIDE[m] = { x, y: h - 8.25, px, py: ph - 8.25, lean, bar, ft, pf: pf || [-4.6, 4.0, 2.6] }; };
  G1('moto_su', -1.6, 7.5, -5.8, 8.2, 0, [2.6, 10.2, 3.3], [0.4, 3.4, 2.2], [-4, 4, 2.3]);
  G1('moto_ga', -1.3, 8.1, -5.4, 8.8, 0, [3.7, 9.9, 2.8], [2.4, 4.2, 1.5]);
  G1('moto_co', -1.2, 7.5, -4.6, 7.9, 0, [2.5, 10.1, 2.9], [2.2, 3.7, 1.5], [-3.6, 3.8, 2.6]);
  G1('moto_ve', -1.6, 8.7, -4.9, 8.8, 0, [2.75, 10.5, 3.15], [2.4, 4.2, 1.7]);
  G1('moto_di', -1.3, 8.1, -5.2, 8.6, 0, [2.7, 10.8, 3.3], [2.0, 4.1, 1.5]);
  G1('moto_ct', -2.4, 7.5, -6.0, 8.3, 0.08, [2.4, 10.7, 2.8], [-1.3, 3.8, 2.4], [-4.2, 4.2, 2.4]);
  G1('moto_cf', -2.6, 8.4, -5.6, 8.5, 0.16, [3.6, 11.2, 2.9], [-1.4, 3.7, 2.5], [-3.8, 4.4, 2.5]);
  G1('moto_ph', -2.4, 8.9, -6.4, 9.7, 0.04, [4.2, 11.4, 3.0], [-1.6, 4.2, 2.6], [-4.2, 5, 2.7]);
  G1('moto_pk', -2.8, 8.2, -6.2, 9.7, 0.3, [3.1, 10.2, 3.0], [-2.8, 4.4, 2.4], [-4.8, 5.4, 2.4]);
  G1('moto_yz', -2.6, 8.0, -5.8, 9.2, 0.36, [3.4, 9.4, 2.9], [-2.6, 4.4, 2.4], [-4.6, 5.4, 2.4]);
  G1('moto_sb', -2.8, 8.4, -6.4, 9.8, 0.42, [4.2, 9.1, 2.6], [-3, 4.6, 2.3], [-5, 5.6, 2.3]);
  G1('moto_ma', -1.8, 7.3, -6.0, 8.7, 0, [3.6, 9.8, 3.0], [2.6, 4.0, 2.3], [-3.6, 4.2, 3]);
}
/* ---------- the data into the graphics card, one model a frame ---------- */
function xeBytes(s) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
// one part: position, normal, place in the photo; the instance rows as in glInst (3a-gl.js)
function xeMesh(V, I, tex, max) {
  const m = { n: I.length, tris: I.length / 3, tex, max, data: new Float32Array(max * 16), count: 0 };
  m.vao = gl.createVertexArray(); gl.bindVertexArray(m.vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 20, 12); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 20, 16);
  gl.vertexAttrib4f(2, 1, 1, 1, 1);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  m.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, m.data.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(4 + k, 1); }
  gl.bindVertexArray(null);
  return m;
}
// packed by tools/nen-xe.js without loss: columns of differences, zigzag, 7 bits a byte; triangles count back from the newest vertex
function xeUnpack(q) {
  const n = q.N, V = new ArrayBuffer(n * 20), F = new Float32Array(V), B = new Uint8Array(V), U = new Uint16Array(V), I = new Uint32Array(q.M); let b = xeBytes(q.v), p = 0;
  const get = () => { let v = 0, s = 0, c; do { c = b[p++]; v |= (c & 127) << s; s += 7; } while (c > 127); return v; }, dif = () => { const v = get(); return v & 1 ? -(v + 1 >> 1) : v >> 1; };
  for (let k = 0; k < 3; k++) for (let i = 0, a = 0; i < n; i++) F[i * 5 + k] = (a += dif()) * q.k;
  for (let k = 12; k < 15; k++) for (let i = 0, a = 0; i < n; i++) B[i * 20 + k] = a += dif();
  for (let k = 8; k < 10; k++) for (let i = 0, a = 0; i < n; i++) U[i * 10 + k] = a += dif();
  b = xeBytes(q.i); p = 0; for (let i = 0, top = 0; i < I.length; i++) { const d = get(); I[i] = top - d; if (!d) top++; }
  return { V, F, n, I };
}
function xePart(q) {
  if (q.z) return xeUnpack(q);
  const b = xeBytes(q.v), dv = new DataView(b.buffer), n = b.length / 14 | 0, V = new ArrayBuffer(n * 20), F = new Float32Array(V), B = new Uint8Array(V), U = new Uint16Array(V);
  for (let i = 0; i < n; i++) {
    const o = i * 14, f = i * 5; F[f] = dv.getInt16(o, true) * q.k; F[f + 1] = dv.getInt16(o + 2, true) * q.k; F[f + 2] = dv.getInt16(o + 4, true) * q.k;
    B[i * 20 + 12] = b[o + 6]; B[i * 20 + 13] = b[o + 7]; B[i * 20 + 14] = b[o + 8]; U[i * 10 + 8] = dv.getUint16(o + 10, true); U[i * 10 + 9] = dv.getUint16(o + 12, true);
  }
  const c = xeBytes(q.i); return { V, F, n, I: new Uint32Array(q.w === 2 ? new Uint16Array(c.buffer) : new Uint32Array(c.buffer)) };
}
// lamps: the middle of the lamp glass on the right side (the left one is its mirror)
function xeLampAt(P) { let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < P.n; i++) if (P.F[i * 5 + 2] > 0) { x += P.F[i * 5]; y += P.F[i * 5 + 1]; z += P.F[i * 5 + 2]; n++; } return n ? [x / n, y / n, z / n] : null; }
function xeBuild(k) {
  const D = XED[k], C = XE_CAR[k] || {}, moto = k.startsWith('moto'), X = { k, C, D, moto, p: {}, wl: D.wl, dr: {}, bb: D.bb, st: D.st, tex: null, ok: false, lamp: [C.lf || null, C.lr || null], near: 0 }, T = { tex: null };
  const mx = k === 'noithat' ? 6 : 24;
  for (const n in D.p) {
    const P = xePart(D.p[n]);
    if (n === 'lf' && !C.lf) X.lamp[0] = xeLampAt(P); if (n === 'lr' && !C.lr) X.lamp[1] = xeLampAt(P);
    if (n === 'paint' || n === 'far' || k === 'noithat' && n === 'trim') X.raw = P; if (n === 'inner' && C.own) X.rawIn = P;   // the far shape also makes the dents
    X.p[n] = xeMesh(P.V, P.I, T, n === 'far' ? 90 : n.startsWith('wheel') ? mx * 4 : mx);
    if (!moto && n.startsWith('wheel') && X.wl) {
      const axle = X.wl.find(q => 'wheel' + (q[5] || 0) === n);
      if (axle && axle[3] > 0) X.p[n].face = xeRimFace(P, axle[3]);
    }
    if (n === 'far') X.sh = xeMesh(P.V, P.I, T, 90);
  }
  for (const d of D.dr || []) X.dr[d[0]] = { s: d[1], x1: d[2], z: d[3], x0: d[4], y0: d[5], y1: d[6] };
  if (moto && !X.lamp[0]) X.lamp[0] = [D.bb[3] - 2.4, D.bb[4] * 0.7, 0]; if (moto && !X.lamp[1]) X.lamp[1] = [D.bb[0] + 1, 7.4, 0];
  if (!moto && k !== 'noithat') {
    if (C.fit) { const F = X.fit = xeFitOf(C.fit); X.eye = xeAt(F, [-0.2, 11.7, -3.6]); X.rearX = C.rear ? xeAt(F, [-8.5, 0, 0])[0] : null; X.roof = C.fit[2]; } else { X.eye = C.eye; X.roof = C.roof; X.rearX = C.rear ? C.eye[0] - 8.2 : null; }
    const s = D.st, F = X.fit, sh = F && [...xeAt(F, XE_ST).slice(0, 2), XE_ST[5] * F[2]]; X.floor = C.fit ? C.fit[1] : X.eye[1] - 9; if (sh) { xeSeatsOf(X, sh); X.mrF = X.mr; }   // looked out of: the hands on the wheel of the shared cabin
    xeSeatsOf(X, s ? [s[0], s[1], s[5]] : sh || [X.eye[0] + 5.4, X.eye[1] - 3.6, 4]);
  }
  const im = new Image(); im.onload = () => {
    let src = im; if (LOWEND && im.width > (k === 'noithat' ? 1024 : 512)) { src = document.createElement('canvas'); src.width = im.width >> 1; src.height = im.height >> 1; src.getContext('2d').drawImage(im, 0, 0, src.width, src.height); }
    T.tex = X.tex = glTex(src, false, true); X.ok = true; XE.n++;
    if (src !== im) src.width = src.height = 1;
  }; im.src = D.tex.startsWith('data:') ? D.tex : 'data:image/webp;base64,' + D.tex;
  D.p = D.tex = null;   // the text is no longer needed
  return X;
}
// the shared cabin into a car: [scale x, y, z, move x, y]; the cabin: windscreen foot x 12.4, floor 2, roof 13.4, half width 7.9
function xeFitOf(f) { const sy = (f[2] - f[1]) / 11.4, sz = f[3] / 7.9, sx = clamp((sy + sz) / 2, 0.9, 1.12); return [sx, sy, sz, f[0] - 12.4 * sx, f[2] - 13.4 * sy]; }
const xeAt = (F, p) => [p[0] * F[0] + F[3], p[1] * F[1] + F[4], p[2] * F[2]];
const xeKey = v => typeof XED === 'undefined' ? null : XE.alias[v.model] || v.model;
// the model a vehicle is drawn with (null: the older body); asks for it when it is not in the graphics card yet
function xeGet(k) {
  if (!XE.on || typeof XED === 'undefined' || !XED[k]) return null;
  const X = XE.M[k]; if (X) return X.ok ? X : null;
  if (XE.wait.indexOf(k) < 0) XE.wait.push(k); return null;
}
function xeOf(v) { return typeof XED === 'undefined' || v.boat ? null : xeGet(XE.alias[v.model] || v.model); }
// The Bến 07 menu offers the car immediately. Start its existing lazy bundle
// here, even when the title render is paused. A cached script can be a blob
// URL, so look for the data itself on load. xeTick can win this race safely.
function xeBenWarmup() {
  if (!BEN_DEMO || !gl || !XE.on || XE.warming || XE.M.sedan_lux) return;
  const stop = () => {
    document.removeEventListener('load', prime, true);
    clearTimeout(XE.warming); XE.warming = 0;
  };
  function prime() {
    if (typeof XED === 'undefined') return;
    stop();
    if (XE.on && XED.sedan_lux && !XE.M.sedan_lux && !gl.isContextLost())
      XE.M.sedan_lux = xeBuild('sedan_lux');
  }
  if (typeof XED !== 'undefined') { prime(); return; }
  document.addEventListener('load', prime, true);
  XE.warming = setTimeout(stop, 30000);
  if (!XE.asked) { XE.asked = true; BOOT.more('xedata'); }
}
// Limit work to one upload per frame. Get the car we just entered first,
// the cockpit next and then the closest requested mesh. This avoids assigning
// expensive decodes to distant, off-screen traffic at a busy intersection.
function xeNext() {
  const own=P.car && !P.car.boat ? xeKey(P.car) : null;
  const take=k=>{const i=XE.wait.indexOf(k);if(i>=0) XE.wait.splice(i,1);return k};
  if (own && XED[own] && !XE.M[own]) return take(own);
  if (own && XED.noithat && !XE.M.noithat && CAM.mode===3) return take('noithat');
  if (XE.wait.length<2) return XE.wait.shift();
  let nearest=320*320, next=null;
  for(const v of vehicles) {
    const dx=v.x-CAM.eye[0], dz=v.y-CAM.eye[2], d=dx*dx+dz*dz;
    if (v.boat || !(d<nearest)) continue;
    const k=xeKey(v); if(XE.M[k] || !XE.wait.includes(k)) continue;
    nearest=d; next=k;
  }
  return next ? take(next) : XE.wait.shift();
}
function xeTick() {
  if (!XE.on || typeof gl === 'undefined' || !gl) return;
  if (typeof XED === 'undefined') { if (!XE.asked && typeof BOOT !== 'undefined' && G.state !== 'title') { XE.asked = true; BOOT.more('xedata'); } return; }
  if (!XE.ready) { XE.ready = true; for (const k of ['sedan_ki', 'mpv_gd', 'hatch_ac', 'taxi_gd', 'moto_su', 'moto_ga', 'noithat']) if (XE.wait.indexOf(k) < 0) XE.wait.push(k); }
  const k = xeNext(); if (k && !XE.M[k]) XE.M[k] = xeBuild(k);
}
/* ---------- one vehicle ---------- */
const _XB = new Float32Array(12), _XL = new Float32Array(12), _XO = new Float32Array(12), _XI = new Float32Array(12);
// is the player inside this car, looking out of it?
const xeInside = v => v === P.car && v.type !== 'moto' && cockpitShown();
// the fit of the shared cabin into any ordinary car, the older bodies too (null: vans, trucks, buses keep their own)
function xeFit(v) {
  const X = xeOf(v); if (X) return X.fit || null;
  if (!xeGet('noithat') || v.type === 'van' || v.type === 'bus' || v.type === 'moto') return null;
  const M = VM[v.model] || VM[v.type], bb = M && M.cab; if (!bb) return null;
  return M._fit || (M._fit = xeFitOf([bb[2] + 0.4, 2.4, bb[3] - 0.2, Math.max(6.6, bb[4] - 0.3)]));
}
function xeDoorM(o, D, e, slide) {
  if (slide) return m34(o, -(D.x1 - D.x0) * 0.97 * Math.max(0, (e - 0.25) / 0.75), 0, D.s * 0.9 * Math.min(1, e * 4), 0, 0, 0, 1);
  const hx = D.back ? D.x0 : D.x1, hz = D.s * D.z, a = (D.back ? 1 : -1) * D.s * 1.12 * e, c = Math.cos(a), s = Math.sin(a);
  return m34(o, hx - (hx * c - hz * s), 0, hz - (hx * s + hz * c), a, 0, 0, 1);
}
// Rear panel anchors in scan coordinates. Measured at the centre and at
// both edges of the plate, so it clears the curved body without floating.
const XE_PLATE = {
  sport:[-21.61,5.83],sport_gt:[-23.3,5.42],sport_r35:[-22.52,5.65],sport_f8:[-21.68,7.21],
  sport_sv:[-22.3,6.23],sport_hy:[-20.02,5.15],sport_az:[-22.73,6.02],sport_v12:[-22.67,5.42],
  sedan:[-20.85,7.25],sedan_ki:[-21.21,8.27],sedan_rs:[-21.09,7.38],sedan_lux:[-23.15,8.45],
  hatch_ac:[-18.52,7.12],hatch_mi:[-15.86,5.16],suv:[-21.23,8.42],suv_lx:[-23.61,7.8],
  mpv_gd:[-20.84,8.19],taxi_gd:[-20.99,8.19],pickup:[-23.15,8.13],pickup_lb:[-23.45,9.25]
};
// The lens contours and front mounting point fit this body only.
function xeDetailedSedan(v,X) {
  return X.k==='sedan_lux' && GFX.level!=='low' && (v===P.car || v.benSedan);
}
function xePlates(v,X,L) {
  const anchor=XE_PLATE[X.k];
  if (!anchor || v.wreck) return;
  const x=CAM.eye[0]-v.x,z=CAM.eye[2]-v.y;
  if (x*x+z*z>(LOWEND?110*110:180*180)) return;
  if (LOWEND && v!==P.car) return;
  const forward=x*_XB[0]+z*_XB[8], front=forward>=0;
  if (xeDetailedSedan(v,X)) {
    // At oblique angles the wraparound tips of both lenses can be visible.
    if (forward>-35 && !(v.dmgZ && v.dmgZ[0]>.5)) {
      if (!XE.daylight) XE.daylight=glInst(xeBenLens(true),2);
      instPushM(XE.daylight,_XB,L.c[0],L.c[1],L.c[2],v.driver ? L.f : 0);
    }
    if (forward<35 && !(v.dmgZ && v.dmgZ[1]>.5)) {
      if (!XE.stoplight) XE.stoplight=glInst(xeBenLens(false),2);
      instPushM(XE.stoplight,_XB,1,1,1,v.driver ? L.r : 0);
    }
  } else if (front) return;
  if (v.dmgZ && v.dmgZ[front?0:1]>.5) return;
  const slot=((v.id || 0)>>>0)%4, plates=XE.plates || (XE.plates=[]);
  if (!plates[slot]) {
    const mesh=new Geo();
    xePlateGeometry(mesh,0,0,['30A26791','29A40732','30A15926','29A30587'][slot]);
    plates[slot]=glInst(mesh,20);
  }
  // Rotate the whole stamping so the front number reads left to right.
  if (front) m34(_XL,24.16,4.25,0,Math.PI,0,0,1);
  else m34(_XL,anchor[0],anchor[1],0,0,0,0,1);
  m34mul(_XO,_XB,_XL);
  const vang = X.k === 'taxi_gd' || X.k === 'mpv_gd';   // a yellow plate: a car for hire
  instPushM(plates[slot],_XO,1,vang?.78:1,vang?.12:1,!front && v.driver?R3.night*.37:0);
}
// Motorbikes carry the square plate of two lines under the tail lamp.
const XE_BIKE_NO = [['29-H1', '268.15'], ['30-F7', '091.42'], ['59-P2', '357.80'], ['29-E2', '514.63'], ['15-C1', '702.96'], ['65-L1', '183.07']];
function xeBikePlates(v, X) {
  if (v.wreck || X.k === 'moto_ct' || LOWEND && v !== P.car) return; const x = CAM.eye[0] - v.x, z = CAM.eye[2] - v.y, q = X.lamp[1];
  if (!q || x * x + z * z > 130 * 130 || x * _XB[0] + z * _XB[8] > 2) return;
  const slot = ((v.id || 0) >>> 0) % XE_BIKE_NO.length, plates = XE.bikeNo || (XE.bikeNo = []);
  if (!plates[slot]) { const g = new Geo(); xeBikePlate(g, ...XE_BIKE_NO[slot]); plates[slot] = glInst(g, 24); }
  const o = XE_BIKE_AT[X.k] || [0, 0]; m34(_XL, q[0] - 0.5 + o[0], q[1] - 1.9 + o[1], 0, 0, 0.16, 0, 1); m34mul(_XO, _XB, _XL); instPushM(plates[slot], _XO, 1, 1, 1, v.driver ? R3.night * 0.37 : 0);
}
const XE_BIKE_AT = { moto_co: [-1.5, 0.3], moto_ga: [-1.3, 0.6] };   // clear of the mudguard (moto_ct has a plate in its own model)
// Profiles sampled along the sedan_lux lamp housings in model space.
// The two sides share the same cross sections, including the curved tail.
function xeBenLens(front) {
  const g=new Geo(), white=[.84,.93,1], red=[1,.065,.038];
  for (const s of [-1,1]) {
    let a,b;
    function strip(p,q,n,c) {
      if (a) g.quad(a,b,q,p,n,c);
      a=p; b=q;
    }
    if (front) {
      for (let i=0;i<=20;i++) {
        const t=i*TAU/20,u=Math.cos(t),v=Math.sin(t);
        const at=r=>[20.68-.08*r*u-.18*r*v,7.43+r*v,s*(6.97+r*u)];
        strip(at(.21),at(.334),[1,.18,.08*s],white);
      }
      a=null;
      for (const [z,x] of [[6.08,22.5],[6.3,22.31],[6.65,22.09],[7,21.98],[7.22,22.05]])
        strip([x,3.81,s*z],[x,4.02,s*z],[1,0,.4*s],white);
    } else {
      // Outer and inner edges of a single continuous light guide.
      for (const [x,y,z,dy,dz] of [
        [22.73,9.27,3.06,.105,0],[22.43,9.24,4.5,.105,0],[22.15,9.25,5.6,.105,0],
        [22.02,9.24,6,.105,0],[21.76,9.19,6.5,.105,0],[21.58,9.05,6.92,.095,.04],
        [21.49,8.75,7.15,.05,.085],[21.55,8.26,7.23,0,.095],[21.63,7.84,7.22,-.055,.08],
        [21.75,7.6,7,-.08,.035],[22.15,7.57,6.2,-.075,0],[22.26,7.57,5.95,-.05,0]
      ]) {
        const dx=.2*dy+.64*dz;
        strip([-x+dx,y+dy,s*(z+dz)],[-x-dx,y-dy,s*(z-dz)],[-1,.2,s*(z<6?.24:.6)],red);
      }
    }
  }
  return g;
}
function xeDraw(v, X, lift, roll, col, L) {
  m34(_XB, v.x, lift, v.y, v.a, v._pitch, roll, 1);
  const p = X.p, w = v.wreck, r = X.D.mask && !(X.D.keep) ? col : w ? [0.3, 0.29, 0.28] : W1, em = w ? -0.68 : 0, r0 = r[0], r1 = r[1], r2 = r[2];
  const inside = xeInside(v), open = v.dr && (v.dr.o[0] > 0.01 || v.dr.o[1] > 0.01 || v.dr.o[2] > 0.01 || v.dr.o[3] > 0.01);
  const range = LOWEND ? XE.farD : GFX.ultra ? 445 : GFX.level === 'high' ? 355 : XE.farD;
  const near = inside || open || ((v===P.car || dist(v.x, v.y, CAM.eye[0], CAM.eye[2]) < range) && p.trim !== null && p.paint.count < p.paint.max);
  X.near = near; XE.drawn++; instPushM(X.sh, _XB, 1, 1, 1, 0);
  if (!near) { XE.far++; instPushM(p.far, _XB, r0, r1, r2, em); xeLamps(v, X, L); if (X.k === 'bus_ph') xeBusWheels(v, X, lift, roll, w); return; }
  if (!inside && GFX.level !== 'low') X.moto ? xeBikePlates(v, X) : xePlates(v,X,L);
  const put = inside && X.fit ? xeOwn : instPushM;   // looked out of: cut away where the cabin is
  put(p.paint, _XB, r0, r1, r2, em); if (p.trim) put(p.trim, _XB, r0, r1, r2, em);
  if (p.pan) instPushM(p.pan, _XB, 0, 0, 0, -0.95);
  const own = !X.fit || !inside, li = w ? 0.3 : X.C.own ? 1.5 : 1.25;
  if (p.inner && own) instPushM(p.inner, _XB, li, li, li, em);
  if (p.steer && own) xeSteer(p.steer, X.st, v, _XB, li, em);
  if (X.C.cab && !inside && !w) { const N = xeGet('noithat'); if (N && N.p.mid.count < N.p.mid.max) { xeFitM(X.fit); instPushM(N.p.mid, _XI, 1.7, 1.7, 1.7, 0); } }
  if (p.lf) instPushM(p.lf, _XB, L.lfk * L.c[0], L.lfk * L.c[1], L.lfk * L.c[2], w ? em : L.f);
  if (p.lr) instPushM(p.lr, _XB, 1, 1, 1, w ? em : L.r);
  if (p.glass && !w) instPushM(p.glass, _XB, 1, 1, 1, 0);
  for (const i in X.dr) {
    const D = X.dr[i], o = v.dr ? v.dr.o[i] || 0 : 0, d = p['d' + i], g = p['g' + i]; let M = _XB;
    if (o > 0.005) { const e = o * o * (3 - 2 * o); D.back = i === '3'; m34mul(_XO, _XB, xeDoorM(_XL, D, e, i === '2')); M = _XO; }
    if (d) put(d, M, r0, r1, r2, em); if (g && !w) instPushM(g, M, 1, 1, 1, 0);
  }
  if (X.k === 'bus_ph') xeBusWheels(v, X, lift, roll, w); else xeWheels(v, X, lift, roll, w);
  const Dz = v.dmgZ; if (Dz && !X.moto) for (let z = 0; z < 4; z++) if (Dz[z] > 0.22) { const q = xeDent(X, z), k = 1 - 0.3 * Dz[z]; if (q) instPushM(q, _XB, r0 * k, r1 * k, r2 * k, em); }
  xeLamps(v, X, L);
}
function xeSteer(m, st, v, B, li, em) {
  // the wheel turns about its own axis: the column points back and up at the driver
  const A = clamp(v.steer || 0, -1, 1) * 2.4, t = Math.atan2(st[5] === undefined ? 0 : 0.42, 1);
  m34(_XL, st[0], st[1], st[2], 0, -t, 0, 1); m34(_XO, 0, 0, 0, 0, 0, A, 1); m34mul(_XI, _XL, _XO); m34(_XL, 0, 0, 0, 0, t, 0, 1); m34mul(_XO, _XI, _XL);
  // ... and back from its place in the car
  const o = _XO, x = st[0], y = st[1], z = st[2]; o[3] -= o[0] * x + o[1] * y + o[2] * z; o[7] -= o[4] * x + o[5] * y + o[6] * z; o[11] -= o[8] * x + o[9] * y + o[10] * z;
  m34mul(_XI, B, o); instPushM(m, _XI, li, li, li, em);
}
function xeFitM(F) { const o = _XI, B = _XB; for (let i = 0; i < 12; i += 4) { o[i] = B[i] * F[0]; o[i + 1] = B[i + 1] * F[1]; o[i + 2] = B[i + 2] * F[2]; o[i + 3] = B[i] * F[3] + B[i + 1] * F[4] + B[i + 3]; } return o; }
// Wheels in the atlas use different offsets along their axle. Find the outer faces while
// the vertex data is still on the CPU. This also handles different front and rear wheels.
function xeRimFace(P, radius) {
  let outer = -Infinity, hub = -Infinity, lip = -Infinity;
  for (let i = 0; i < P.n; i++) {
    const o = i * 5, x = P.F[o], y = P.F[o + 1], z = P.F[o + 2], r = (x * x + y * y) / (radius * radius);
    outer = Math.max(outer, z);
    if (r < 0.09) hub = Math.max(hub, z);
    if (r > 0.35 && r < 0.62) lip = Math.max(lip, z);
  }
  return { hub: isFinite(hub) ? hub : outer * 0.92, lip: isFinite(lip) ? lip : outer * 0.95 };
}
// Two instanced batches for all nearby cars. Flat spoke caps, a bevel with alternating
// facets, five recessed bolts and a turned rim lip follow both steering and wheel spin.
function xeRimBuild() {
  const hub = new Geo(), lip = new Geo(), dark = [0.105, 0.117, 0.146], black = [0.042, 0.045, 0.053];
  const silver = [0.75, 0.78, 0.83], steel = [0.4, 0.42, 0.49], front = [0, 0, 1];
  function ring(g, cx, cy, r0, z0, r1, z1, count, color) {
    const pos = (a, r, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count, b = TAU * (i + 1) / count, t = (a + b) * 0.5;
      if (!r0) g.tri([cx, cy, z0], pos(a, r1, z1), pos(b, r1, z1), color, front);
      else g.quad(pos(a, r0, z0), pos(a, r1, z1), pos(b, r1, z1), pos(b, r0, z0),
        [(z0 - z1) * Math.cos(t), (z0 - z1) * Math.sin(t), r1 - r0], color);
    }
  }
  ring(hub, 0, 0, 0, 0.014, 0.214, 0.014, 20, dark);
  ring(hub, 0, 0, 0.214, 0.014, 0.234, -0.064, 20, steel);
  ring(hub, 0, 0, 0, 0.044, 0.076, 0.044, 12, black);
  ring(hub, 0, 0, 0.076, 0.044, 0.096, 0.014, 12, silver);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5, x = Math.cos(a) * 0.158, y = Math.sin(a) * 0.158;
    ring(hub, x, y, 0, 0.018, 0.043, 0.018, 8, black);
    ring(hub, x, y, 0, 0.031, 0.026, 0.031, 6, silver);
  }
  ring(lip, 0, 0, 0.642, -0.055, 0.657, 0.015, 36, steel);
  ring(lip, 0, 0, 0.657, 0.015, 0.68, 0.012, 36, silver);
  ring(lip, 0, 0, 0.68, 0.012, 0.697, -0.044, 36, dark);
  XE.rimHub = glInst(hub, 64); XE.rimLip = glInst(lip, 64);
}
// A thin turned edge on each fork of sedan_lux's ten spokes. Coordinates
// follow the original wheel0 mesh in axle space so the caps spin with it.
function xeBenSpokes() {
  const g=new Geo(), metal=[.60,.63,.66];
  for (let i=0;i<10;i++) for (const side of [-1,1]) {
    const angle=i*TAU/10, tilt=side*.32;
    const normal=[-Math.sin(angle)*tilt,Math.cos(angle)*tilt,1];
    let a,b;
    for (const [r,offset,width,z] of [[.88,.084,.047,.841],[1.06,.092,.04,.855],[1.60,.138,.032,.944],[2.04,.189,.028,1.035]]) {
      const point=d=>[r*Math.cos(angle+side*d),r*Math.sin(angle+side*d),z];
      const p=point(offset-width),q=point(offset+width);
      if (a) g.quad(a,b,q,p,normal,metal);
      a=p; b=q;
    }
  }
  return g;
}
function xeRimDraw(face, radius, rim, ben) {
  if (!XE.rimHub) xeRimBuild();
  // _XO maps wheel-local space to the rolling tyre. Both sides use outward-facing +Z.
  m34(_XL, 0, 0, face.hub, 0, 0, 0, radius); m34mul(_XI, _XO, _XL);
  instPushM(XE.rimHub, _XI, 1, 1, 1, 0);
  m34(_XL, 0, 0, face.lip, 0, 0, 0, radius); m34mul(_XI, _XO, _XL);
  instPushM(XE.rimLip, _XI, rim[0], rim[1], rim[2], 0);
  if (ben) {
    if (!XE.spokes) XE.spokes=glInst(xeBenSpokes(),8);
    instPushM(XE.spokes,_XO,rim[0],rim[1],rim[2],0);
  }
}
function xeWheels(v, X, lift, roll, w) {
  const free = v.flip || v.upside || w || X.moto;
  m34(_Wb, v.x, free ? lift : (v.ez || 0) + (v._el || 0), v.y, v.a, free ? v._pitch : v._ep || 0, free ? roll : v._er || 0, 1);
  const st = w || X.moto ? 0 : clamp(v.steer || 0, -1, 1) * 0.5, odo = v.odo || 0, rim = v.rim ? (v._rk === v.rim ? v._r3 : (v._rk = v.rim, v._r3 = rgb01(v.rim).map(c => clamp(c / 0.55, 0.25, 1.8)))) : W1;
  const ben = xeDetailedSedan(v,X);
  const near = !free && !v.fallen && GFX.level !== 'low' && !xeInside(v) &&
    dist(v.x, v.y, CAM.eye[0], CAM.eye[2]) < (GFX.ultra ? 165 : GFX.level === 'high' ? 115 : LOWEND && !ben ? 78 : 102);
  for (const q of X.wl) {
    const m = X.p['wheel' + (q[5] || 0)]; if (!m) continue;
    m34(_XL, q[0], q[1], q[2], (q[0] > 0 ? st : 0) + (q[4] ? Math.PI : 0), (q[4] ? odo : -odo) / q[3], 0, 1);
    if (v.tyreWear) tyrePose(v,_XL);
    m34mul(_XO, _Wb, _XL);
    if (X.D.mask) instPushM(m, _XO, 1, 1, 1, w ? -0.6 : 0); else instPushM(m, _XO, rim[0], rim[1], rim[2], w ? -0.6 : 0);
    if (near) {
      const x = _XO[3], y = _XO[11], r = q[3];
      qPush(QB.decN, x, slopeZ(v, x, y) + 0.31, y, v.a + (q[0] > 0 ? st : 0), 2.4 * r, 1.65 * r, ...atCell(AT.soft), 0.01, 0.008, 0.01, 0.79);
      if (m.face && (GFX.level === 'high' || ((!LOWEND || ben) && v===P.car)) && (_XO[2] * (CAM.eye[0] - x) + _XO[10] * (CAM.eye[2] - y)) > -r) xeRimDraw(m.face, r, rim, ben);
    }
  }
}
// the bus came without wheels: it rolls on the truck's
function xeBusWheels(v, X, lift, roll, w) {
  const T = xeGet('truck_lc'); if (!T) return; const m = T.p.wheel0, free = v.flip || v.upside || w, r0 = T.wl[0][3];
  m34(_Wb, v.x, free ? lift : (v.ez || 0) + (v._el || 0), v.y, v.a, free ? v._pitch : v._ep || 0, free ? roll : v._er || 0, 1);
  const st = w ? 0 : clamp(v.steer || 0, -1, 1) * 0.5, odo = v.odo || 0;
  for (const q of X.wl) if (m.count < m.max) { m34(_XL, q[0], q[1], q[2], (q[0] > 0 ? st : 0) + (q[2] < 0 ? Math.PI : 0), (q[2] < 0 ? odo : -odo) / q[3], 0, q[3] / r0); if (v.tyreWear) tyrePose(v,_XL); m34mul(_XO, _Wb, _XL); instPushM(m, _XO, 1, 1, 1, w ? -0.6 : 0); }
}
// the lamps shine: a glow at each lamp (head lamps seen from the front, tail lamps from behind)
function xeLamps(v, X, L) {
  if (v.wreck || !v.driver) return;
  const ca = Math.cos(v.a), sa = Math.sin(v.a), ex = CAM.eye[0] - v.x, ey = CAM.eye[2] - v.y, d = Math.hypot(ex, ey) || 1, f = (ex * ca + ey * sa) / d, night = R3.night;
  // Two thin pools from the actual taillights on wet asphalt. Use the road plane so
  // they stay under the tyres on bridges and follow pitch, without inheriting body roll.
  const rear = X.lamp[1], wet = G.wet || 0;
  if (rear && GFX.level !== 'low' && d < 240 && wet > 0.1 && night > 0.1 && L.r > 0 && !v.flip && !v.fallen && !xeInside(v)) {
    const len = (10 + 18 * wet) * (X.moto ? 0.65 : 1);
    const strength = Math.min(0.58, L.r * 0.33) * wet * night * (1 - smooth01(d, 165, 240));
    for (const side of Math.abs(rear[2]) > 0.5 ? [-1, 1] : [0]) {
      const dx = rear[0] - len * 0.33, dz = rear[2] * side;
      const x = v.x + ca * dx - sa * dz, y = v.y + sa * dx + ca * dz;
      qPush(QB.decA, x, slopeZ(v, x, y) + 0.43, y, v.a, len, X.moto ? 3.6 : 6.5, ...atCell(AT.soft), 1, 0.045, 0.022, strength);
    }
  }
  for (const k of [0, 1]) {
    const q = X.lamp[k]; if (!q) continue; const face = k ? -f : f; if (face < 0.05) continue;
    const e = (k ? L.r * 0.34 : L.f * 0.42) * Math.min(1, face * 1.6) * (0.35 + night * 0.65), sz = X.moto ? 0.68 : 1; if (e < 0.03) continue;
    for (const s of Math.abs(q[2]) > 0.5 ? [-1, 1] : [0]) { const x = q[0] + (k ? -0.4 : 0.4), z = q[2] * s, y = q[1]; qPush(QB.billA, _XB[0] * x + _XB[1] * y + _XB[2] * z + _XB[3], _XB[4] * x + _XB[5] * y + _XB[6] * z + _XB[7], _XB[8] * x + _XB[9] * y + _XB[10] * z + _XB[11], (k ? 5 + L.r * 1.6 : 7 + L.f * 2) * (X.moto && Math.abs(q[2]) > 0.5 ? 0.5 : sz), ...atCell(AT.soft), 0, 1, k ? 1 : L.c[0], k ? 0.1 : L.c[1] * 0.96, k ? 0.06 : L.c[2] * 0.85, Math.min(0.9, e)); }
  }
}
// dents: the crushed skin of one zone (0 front, 1 back, 2 left, 3 right) with its photo, a little outside the body
function xeDent(X, z) {
  if (!X.dz) X.dz = []; if (X.dz[z] !== undefined) return X.dz[z];
  const P = X.raw, F = P.F, hl = X.bb[3], hw = X.bb[5], U = new Uint16Array(P.V), out = [];
  const inZ = (x, q) => z === 0 ? x > hl * 0.6 : z === 1 ? x < -hl * 0.6 : z === 2 ? q < -hw * 0.5 && Math.abs(x) < hl * 0.72 : q > hw * 0.5 && Math.abs(x) < hl * 0.72;
  const N = new Int8Array(P.V), pos = i => { const x = F[i * 5], y = F[i * 5 + 1], q = F[i * 5 + 2], d = (dentNoise(x + 31 + z, y, q) - 0.3) * 1.1; return [x + N[i * 20 + 12] / 127 * d, y + N[i * 20 + 13] / 127 * d * 0.5, q + N[i * 20 + 14] / 127 * d]; };
  for (let t = 0; t < P.I.length; t += 3) { const a = P.I[t], b = P.I[t + 1], c = P.I[t + 2]; if (F[a * 5 + 1] < 1 || !inZ((F[a * 5] + F[b * 5] + F[c * 5]) / 3, (F[a * 5 + 2] + F[b * 5 + 2] + F[c * 5 + 2]) / 3)) continue; out.push([a, b, c]); }
  if (!out.length) return (X.dz[z] = null);
  const V = new ArrayBuffer(out.length * 60), VF = new Float32Array(V), VB = new Int8Array(V), VU = new Uint16Array(V), I = new Uint32Array(out.length * 3); let k = 0;
  for (const T of out) {
    const q = T.map(pos), u = [0, 1, 2].map(i => q[1][i] - q[0][i]), w = [0, 1, 2].map(i => q[2][i] - q[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    for (let j = 0; j < 3; j++, k++) { VF.set(q[j], k * 5); for (let i = 0; i < 3; i++) VB[k * 20 + 12 + i] = Math.round(n[i] / l * 127); VU[k * 10 + 8] = U[T[j] * 10 + 8]; VU[k * 10 + 9] = U[T[j] * 10 + 9]; I[k] = k; }
  }
  return (X.dz[z] = xeMesh(V, I, X.p.paint.tex, 16));
}
/* ---------- drawing them all ---------- */
function xeReset() {
  if (XE.spokes) XE.spokes.count=0;
  if (XE.daylight) XE.daylight.count=0;
  if (XE.stoplight) XE.stoplight.count=0;
  for (const L of [XE.plates, XE.bikeNo]) if (L) for (const plate of L) if (plate) plate.count = 0;
  if (XE.rimHub) XE.rimHub.count = XE.rimLip.count = 0; XE.drawn = XE.far = 0; for (const k in XE.M) { const X = XE.M[k]; for (const n in X.p) X.p[n].count = 0; if (X.sh) X.sh.count = 0; if (X.dz) for (const q of X.dz) if (q) q.count = 0; } }
const _XG = { gloss: 0.5 }, _XG2 = { gloss: 0.12 }, _XCoat = { gloss: 0.66 }, _XAlloy = { gloss: 0.35 }, _XGlass = { gloss: 0.8 }, _XGlassBase = { gloss: 0.6 };
// the body of the car the player looks out of: drawn on its own, without what would stick into the cabin
function xeOwn(m, M, r, g, b, e) { if (!m) return; const n = m.count; if (n >= m.max) return; instPushM(m, M, r, g, b, e); m.count = n; XE.own.push([m, m.data.slice(n * 16, n * 16 + 16)]); }
const _CABU = new Float32Array(16);
function xeOwnDraw(keep) {
  const v = P.car, F = v && XE.own.length && xeFit(v); if (!F) { if (!keep) XE.own.length = 0; return; }
  const R = m34(_XB, v.x, (v.ez || 0) + (v._el || 0), v.y, v.a, v._ep || 0, v._er || 0, 1), u = useProg(P_LITA).u;
  for (let i = 0; i < 3; i++) { const f = 1 / F[i], a = R[i], b = R[i + 4], c = R[i + 8]; _CABU[i * 4] = a * f; _CABU[i * 4 + 1] = b * f; _CABU[i * 4 + 2] = c * f; _CABU[i * 4 + 3] = -(a * R[3] + b * R[7] + c * R[11] + (i < 2 ? F[3 + i] : 0)) * f; }
  _CABU[12] = 1; _CABU[13] = -13; _CABU[14] = 12.3; _CABU[15] = 7.6; gl.uniform4fv(u.uCab, _CABU);
  gl.uniform1i(u.uInst, 1); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, GLOSS.paint.gloss > 0 ? 0.5 : 0); gl.uniform1f(u.uDetK, 0); if (u.uLeaf) gl.uniform1f(u.uLeaf, 0);
  for (const [m, d] of XE.own) {
    gl.uniform1i(u.uTex, m.tex ? 3 : 0); if (m.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex.tex); }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); m.upF = -1;
    gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, 1); R3.calls++;
  }
  gl.uniform4f(u.uCab, 0, 0, 0, 0); _CABU[12] = 0; gl.uniform4fv(u.uCab, _CABU); gl.bindVertexArray(null); if (!keep) XE.own.length = 0;
}
// the ceiling, the pillars and the rails over the doors of the shared cabin (its photo model has none)
function xeLiner() {
  if (XE.liner) return XE.liner; const g = new Geo(), c = [0.6, 0.58, 0.54], d = [0.5, 0.48, 0.45], k = [0.16, 0.16, 0.17];
  const X = [4.6, 2.5, -4, -9.5, -13], Y = [12.95, 13.25, 13.35, 13.2, 12.6], W = [6.1, 6.35, 6.45, 6.3, 5.9];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    g.quad([X[i], Y[i], 0], [X[i], Y[i] - 0.18, s * W[i]], [X[i + 1], Y[i + 1] - 0.18, s * W[i + 1]], [X[i + 1], Y[i + 1], 0], [0, -1, 0], c);
    g.quad([X[i], Y[i] - 0.18, s * W[i]], [X[i], Y[i] - 1, s * (W[i] + 0.55)], [X[i + 1], Y[i + 1] - 1, s * (W[i + 1] + 0.55)], [X[i + 1], Y[i + 1] - 0.18, s * W[i + 1]], [0, -0.5, -s * 0.8], d);
  }
  g.quad([4.6, 12.95, -6.1], [4.6, 12.95, 6.1], [5.2, 12.55, 6.2], [5.2, 12.55, -6.2], [0, -1, 0], k);
  for (const s of [-1, 1]) {
    const bar = (a, b, w, t, col) => {   // a flat post from a to b, w wide along the car, t deep
      const q = (p, x, z) => [p[0] + x, p[1], s * (p[2] + z)];
      g.quad(q(a, -w, 0), q(a, w, 0), q(b, w * 0.85, 0), q(b, -w * 0.85, 0), [0, 0, -s], col);
      g.quad(q(a, -w, 0), q(a, -w, t), q(b, -w * 0.85, t), q(b, -w * 0.85, 0), [-1, 0, 0], col); g.quad(q(a, w, 0), q(a, w, t), q(b, w * 0.85, t), q(b, w * 0.85, 0), [1, 0, 0], col);
    };
    bar([11.9, 8.7, 7.1], [4.7, 12.8, 6.2], 0.42, 0.5, d); bar([-4.6, 8.4, 7.35], [-4.2, 12.6, 6.75], 0.62, 0.5, d); bar([-13.6, 8.4, 7.2], [-11.2, 12.7, 6.4], 1.3, 0.5, d);
  }
  return (XE.liner = glInst(g, 2));
}
function xeRender() {
  const on = GLOSS.paint.gloss > 0, hd = GFX.level === 'high';
  for (const k in XE.M) {
    const X = XE.M[k]; if (!X.ok) continue;
    for (const n in X.p) {
      const m = X.p[n]; if (!m.count || n[0] === 'g') continue;
      const paint = n === 'paint' || n === 'far' || n[0] === 'd';
      const finish = paint ? (hd ? _XCoat : _XG) : hd && n.startsWith('wheel') ? _XAlloy : _XG2;
      drawInst(m, on ? finish : null);
    }
    if (X.dz) for (const q of X.dz) if (q) drawInst(q);
  }
  if (XE.spokes && XE.spokes.count) drawInst(XE.spokes, _XAlloy);
  if (XE.daylight && XE.daylight.count) drawInst(XE.daylight, _XG2);
  if (XE.stoplight && XE.stoplight.count) drawInst(XE.stoplight, _XG2);
  for (const L of [XE.plates, XE.bikeNo]) if (L) for (const plate of L) if (plate && plate.count) drawInst(plate);
  if (XE.rimHub) { drawInst(XE.rimHub, _XAlloy); drawInst(XE.rimLip, _XAlloy); }
}
function xeDepth() { for (const k in XE.M) if (XE.M[k].ok && XE.M[k].sh) depthInst(XE.M[k].sh); }
const xeGlassAny = () => { for (const k in XE.M) { const g = XE.M[k].p.glass; if (g && g.count) return true; } return false; };
function xeGlass() { for (const k in XE.M) { const X = XE.M[k]; if (X.ok) for (const n in X.p) if (n[0] === 'g') drawInst(X.p[n], GFX.level === 'high' ? _XGlass : _XGlassBase); } }
/* ---------- the cabin: who sits where, and what the eyes see (first person) ----------
   Seats: 0 driver, 1 beside, 2 behind the driver, 3 behind on the right (PASS.seat while someone else drives;
   seatNext moves over). The eyes, the bodies and the hands on the wheel all come from the same place. */
function xeSeatsOf(o, st) {
  const e = o.eye, sx = e[0] - 0.9, f = o.roof;
  o.seats = [[sx, e[2]], [sx, -e[2]]]; if (o.rearX !== null) o.seats.push([o.rearX - 0.9, e[2]], [o.rearX - 0.9, -e[2]]);
  o.seatS = 0.96; o.seatY = Math.min(e[1] - 15.9 * 0.96, f - 17.2 * 0.96);
  // hands at quarter to three, feet on the pedals; the others: feet on the floor
  o.mr = st ? { x: sx, y: o.seatY, px: sx, py: o.seatY, lean: 0, sw: 0, bar: [st[0] - 0.25, st[1] + 0.2, st[2] / 2 - 0.34], rim: [st[0], st[1], st[2] / 2 - 0.17], ft: [st[0] + 2.1, o.floor + 1.1, 0.95], pf: [sx + 5.6, o.floor + 1, 0.9] } : null;
  return o;
}
const XE_ST = [5.53, 8.39, -3.59, 1.19, 3.75, 3.97];
// the cabin of a car that can be looked out of (null: the older vans, trucks, buses, bikes)
function xeCab(v) {
  const X = xeOf(v); if (X) return X.eye ? X : null;
  const F = xeFit(v); if (!F) return null; const M = VM[v.model] || VM[v.type];
  if (!M._cab) { const bb = M.cab, s = xeAt(F, XE_ST); M._cab = xeSeatsOf({ fit: F, eye: xeAt(F, [-0.2, 11.7, -3.6]), rearX: TWO_SEATS[v.model] || TWO_SEATS[v.type] ? null : xeAt(F, [-8.5, 0, 0])[0], roof: bb[3], floor: 2.4 }, [s[0], s[1], XE_ST[5] * F[2]]); }
  return M._cab;
}
function xeEye(v, seat) {
  const c = xeCab(v); if (!c) return null; const e = c.eye.slice();
  if (seat >= 2 && c.rearX !== null) e[0] = c.rearX; if (seat === 1 || seat === 3 || (seat === 2 && c.rearX === null)) e[2] = -e[2];
  return e;
}
const seatMax = v => { const c = xeCab(v); return c && c.rearX !== null ? 3 : 1; };
const SEAT_VN = ['ghế lái', 'ghế cạnh tài xế', 'ghế sau, sau lưng tài xế', 'ghế sau bên phải'];
// the passenger moves to another seat (C, or the lamp button on a phone)
function seatNext() {
  const v = P.car; if (!P.pass || !v || v.type === 'moto') return;
  const n = seatMax(v); if (n < 2) { toast('Xe này chỉ có hai ghế trước', 1.6); return; }
  const taken = mates.filter(m => m.inCar === v && m !== PASS.m).length;
  let s = PASS.seat || 1; for (let i = 0; i < 3; i++) { s = s === 1 ? 3 : s === 3 ? 2 : v.taxi ? 3 : 1; if (s !== 1 || !v.taxi) break; }
  PASS.seat = s; toast('Chuyển sang ' + SEAT_VN[s], 1.4); sfxClick(); return taken;
}
// drawn round the player's eyes (drawCockpit3): the shared cabin, its wheel and the needles; own cabins draw themselves
const _XC = new Float32Array(12), _XN = new Float32Array(12);
function xeCabin(v, C, night) {
  const F = xeFit(v), N = F && xeGet('noithat'); if (!N) return false;
  xeFitM(F); _XC.set(_XI); const L = 1.75, em = night * 0.05;
  instPushM(N.p.trim, _XC, L, L, L, em); xeSteer(N.p.steer, XE_ST, v, _XC, L, em);
  const A = CK.A0, S = CK.A1 - CK.A0, k = 0.62 / C.L.dr;
  for (const [z, q] of [[-4.54, CK.rev], [-2.64, CK.spd]]) { m34(_CKl, 7.98, 8.95, z, 0, -0.12, A + S * q, k); m34mul(_XN, _XC, _CKl); instPushM(C.needle, _XN, 1, 1, 1, 0.5 + night); }
  ckPanel(v, _XC, night);
  instPushM(xeLiner(), _XC, 1, 1, 1, em); XE.liner.on = 1;
  return true;
}
