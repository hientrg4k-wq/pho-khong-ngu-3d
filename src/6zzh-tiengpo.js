/* ---------- the sound of each kind of engine ----------
   Everything is made in code (no recordings). A petrol engine is a row of explosions: how many cylinders
   and how fast it turns give the pitch, few cylinders give a beat one can count (a single thumps, a twelve
   sings). Each profile: n cylinders, r0/r1 revs per minute at rest and flat out, str strokes (2 or 4),
   d how deep each beat is cut (0..1), m the three waves [saw, square, sub], ns noise in the pipe,
   c/ck how bright (Hz at rest, more with revs), r rasp, g loudness, e [loudness, octave] of the engine itself,
   w whine [from Hz, to Hz, loudness], cvt no gears (scooters), el electric, die diesel, air brakes, nopop. */
const EN_P = {
  so:     { vn: 'xe số', n: 1, r0: 1500, r1: 8500, d: 0.85, m: [0.3, 0.2, 0.3], ns: 0.2, c: 420, ck: 1000, r: 0.35, g: 0.7, e: [0.5, 2] },
  ga:     { vn: 'xe tay ga', n: 1, r0: 1700, r1: 7600, d: 0.6, m: [0.12, 0.28, 0.5], ns: 0.1, c: 300, ck: 620, r: 0.12, g: 0.62, e: [0.45, 2], w: [240, 980, 0.012], cvt: 1 },
  gaLon:  { vn: 'tay ga cỡ lớn', n: 1, r0: 1500, r1: 7800, d: 0.75, m: [0.2, 0.28, 0.6], ns: 0.12, c: 300, ck: 800, r: 0.2, g: 0.85, e: [0.5, 1], w: [200, 820, 0.01], cvt: 1 },
  haiKy:  { vn: 'scooter cổ hai kỳ', n: 1, r0: 1500, r1: 6800, str: 2, d: 0.95, m: [0.4, 0.1, 0.1], ns: 0.42, c: 900, ck: 1500, r: 0.75, g: 0.72, e: [0.25, 2] },
  dien:   { vn: 'xe điện', n: 1, r0: 0, r1: 6000, d: 0, m: [0, 0, 0], ns: 0, c: 300, ck: 0, r: 0, g: 0, e: [0, 1], w: [160, 1650, 0.034], cvt: 1, el: 1, nopop: 1 },
  tay:    { vn: 'xe côn tay', n: 1, r0: 1700, r1: 11000, d: 0.7, m: [0.42, 0.2, 0.2], ns: 0.2, c: 520, ck: 1750, r: 0.6, g: 0.92, e: [0.6, 2] },
  cafe:   { vn: 'cafe racer hai máy', n: 2, r0: 1100, r1: 8000, d: 0.88, m: [0.32, 0.3, 0.6], ns: 0.16, c: 330, ck: 1050, r: 0.45, g: 1.05, e: [0.5, 1] },
  phuot:  { vn: 'mô tô đường dài một máy', n: 1, r0: 1300, r1: 7200, d: 0.95, m: [0.28, 0.32, 0.7], ns: 0.16, c: 300, ck: 850, r: 0.3, g: 1, e: [0.45, 1] },
  pkl:    { vn: 'phân khối lớn bốn máy', n: 4, r0: 1300, r1: 13000, d: 0.28, m: [0.5, 0.16, 0.22], ns: 0.12, c: 520, ck: 2700, r: 0.75, g: 1.1, e: [0.85, 1], w: [700, 3400, 0.007] },
  mo:     { vn: 'mô tô thể thao', n: 2, r0: 1400, r1: 11000, d: 0.5, m: [0.45, 0.2, 0.25], ns: 0.14, c: 520, ck: 2200, r: 0.65, g: 1, e: [0.7, 1] },
  bagac:  { vn: 'ba gác máy', n: 1, r0: 900, r1: 3000, d: 1, m: [0.3, 0.3, 0.55], ns: 0.5, c: 520, ck: 500, r: 0.55, g: 0.9, e: [0.5, 1], die: 1 },
  con:    { vn: 'xe con', n: 4, r0: 800, r1: 6200, d: 0.22, m: [0.12, 0.2, 0.5], ns: 0.05, c: 210, ck: 640, r: 0.08, g: 0.5, e: [0.62, 1] },
  nho:    { vn: 'xe cỡ nhỏ', n: 3, r0: 850, r1: 6300, d: 0.42, m: [0.16, 0.26, 0.4], ns: 0.08, c: 250, ck: 760, r: 0.14, g: 0.5, e: [0.7, 1] },
  sang:   { vn: 'sedan sang sáu máy', n: 6, r0: 650, r1: 6400, d: 0.1, m: [0.12, 0.16, 0.6], ns: 0.03, c: 180, ck: 700, r: 0.08, g: 0.46, e: [0.45, 1] },
  suv:    { vn: 'xe gầm cao sáu máy', n: 6, r0: 650, r1: 5800, d: 0.28, m: [0.16, 0.24, 0.65], ns: 0.05, c: 210, ck: 720, r: 0.12, g: 0.6, e: [0.5, 1] },
  doPo:   { vn: 'sedan độ pô', n: 4, r0: 950, r1: 7400, d: 0.45, m: [0.4, 0.3, 0.35], ns: 0.14, c: 360, ck: 1700, r: 0.6, g: 0.95, e: [0.6, 1], w: [1500, 5200, 0.006] },
  coupe:  { vn: 'coupe thể thao', n: 6, r0: 850, r1: 7600, d: 0.3, m: [0.42, 0.22, 0.4], ns: 0.09, c: 360, ck: 2000, r: 0.55, g: 1, e: [0.8, 0.5], w: [1700, 6200, 0.006] },
  v8:     { vn: 'siêu xe tám máy', n: 8, r0: 900, r1: 8600, d: 0.42, m: [0.5, 0.2, 0.42], ns: 0.1, c: 420, ck: 2500, r: 0.75, g: 1.15, e: [0.9, 0.5] },
  v12:    { vn: 'siêu xe mười hai máy', n: 12, r0: 950, r1: 8800, d: 0.12, m: [0.55, 0.14, 0.4], ns: 0.07, c: 620, ck: 3400, r: 0.7, g: 1.15, e: [1, 0.5], w: [900, 4200, 0.006] },
  bantai: { vn: 'bán tải máy dầu', n: 4, r0: 750, r1: 4000, d: 0.6, m: [0.18, 0.3, 0.6], ns: 0.3, c: 420, ck: 620, r: 0.35, g: 0.72, e: [0.6, 1], w: [1500, 5200, 0.008], die: 1, nopop: 1 },
  tai:    { vn: 'xe tải máy dầu', n: 4, r0: 620, r1: 2900, d: 0.78, m: [0.2, 0.34, 0.75], ns: 0.42, c: 430, ck: 620, r: 0.45, g: 0.95, e: [0.75, 1], w: [1100, 4300, 0.01], die: 1, air: 1, nopop: 1 },
  buyt:   { vn: 'xe buýt', n: 6, r0: 550, r1: 2500, d: 0.5, m: [0.14, 0.32, 0.8], ns: 0.3, c: 330, ck: 520, r: 0.28, g: 0.85, e: [0.8, 1], w: [900, 3600, 0.009], die: 1, air: 1, nopop: 1 },
  van:    { vn: 'xe khách máy dầu', n: 4, r0: 720, r1: 3900, d: 0.55, m: [0.16, 0.28, 0.6], ns: 0.26, c: 360, ck: 560, r: 0.28, g: 0.66, e: [0.6, 1], w: [1400, 4600, 0.007], die: 1, nopop: 1 },
  tuan:   { vn: 'xe tuần tra', n: 6, r0: 750, r1: 6600, d: 0.25, m: [0.26, 0.22, 0.5], ns: 0.07, c: 260, ck: 1150, r: 0.25, g: 0.75, e: [0.7, 1] },
  tang:   { vn: 'xe tăng', n: 12, r0: 450, r1: 2000, d: 0.7, m: [0.3, 0.36, 0.9], ns: 0.6, c: 420, ck: 520, r: 0.6, g: 1.4, e: [1, 1], w: [500, 1900, 0.014], die: 1, nopop: 1 },
  boc:    { vn: 'xe bọc thép', n: 8, r0: 560, r1: 2400, d: 0.62, m: [0.24, 0.34, 0.85], ns: 0.45, c: 420, ck: 560, r: 0.5, g: 1.15, e: [0.9, 1], w: [800, 3200, 0.012], die: 1, air: 1, nopop: 1 },
  cano:   { vn: 'ca nô', n: 4, r0: 700, r1: 5600, d: 0.5, m: [0.3, 0.26, 0.5], ns: 0.32, c: 420, ck: 900, r: 0.3, g: 0.8, e: [0.7, 1], cvt: 1, nopop: 1 },
  ghe:    { vn: 'thuyền máy', n: 1, r0: 500, r1: 1500, d: 1, m: [0.3, 0.4, 0.6], ns: 0.4, c: 460, ck: 300, r: 0.5, g: 0.9, e: [0.4, 1], cvt: 1, nopop: 1 },
  dap:    { vn: 'xích lô', n: 1, r0: 0, r1: 1, d: 0, m: [0, 0, 0], ns: 0, c: 200, ck: 0, r: 0, g: 0, e: [0, 1], el: 1, cvt: 1, nopop: 1 },
};
const EN_OF = { moto_su: 'so', moto: 'ga', moto_ga: 'ga', moto_co: 'ga', moto_vi: 'ga', moto_sh2: 'gaLon', moto_tg: 'gaLon', moto_ma: 'gaLon', moto_ve: 'haiKy', moto_di: 'dien', moto_ex: 'tay', moto_ct: 'tay', moto_cf: 'cafe', moto_ph: 'phuot',
  moto_pk: 'pkl', moto_rr: 'pkl', moto_r15: 'mo', moto_cs: 'mo', moto_bg: 'bagac', moto_xl: 'dap', hatch_mi: 'nho', hatch: 'nho', sedan_lux: 'sang', sedan_rs: 'doPo', suv: 'suv', suv_lx: 'suv', pickup: 'bantai', pickup_lb: 'bantai', mpv_gd: 'con', sport_az: 'coupe', sport_r35: 'coupe', sport_gt: 'coupe', sedan_ki: 'con', sport_f8: 'v8',
  sport_sv: 'v12', sport_v12: 'v12', sport_hy: 'v12', truck: 'tai', truck_lc: 'tai', truck_mui: 'tai', truck_ben: 'tai', truck_fire: 'tai', van_amb: 'van', tank: 'tang', apc: 'boc', cano: 'cano', thuyencau: 'ghe', moto2: 'ga' };
const EN_TYPE = { moto: 'ga', hatch: 'nho', sedan: 'con', taxi: 'con', sport: 'coupe', van: 'van', bus: 'buyt', police: 'tuan', boat: 'cano' };
const enOf = v => EN_P[EN_OF[v.model] || EN_TYPE[v.type] || 'con'];
// revs 0..1: gears for most; a scooter's belt keeps the engine at one speed while the bike gathers way; electric: with the speed
function enRevs(v, thr) {
  const E = enOf(v), r = clamp(Math.abs(v.vf) / v.d.max, 0, 1.15);
  if (E.el) return r;
  if (E.cvt) return clamp((0.1 + 0.5 * clamp(r / 0.12, 0, 1)) * (0.72 + 0.28 * clamp(thr, 0, 1)) + 0.38 * r * r, 0, 1.05);
  const g = gearOf(r); return clamp((r - GEARS[g]) / (GEARS[g + 1] - GEARS[g]), 0, 1.05) * (g ? 0.62 : 0.86) + (g ? 0.38 : 0.1);
}
// explosions a second
const enHz = (E, q) => (E.r0 + (E.r1 - E.r0) * q) / 60 * E.n / (E.str === 2 ? 1 : 2);
// one pipe set to a profile: q revs 0..1, th throttle 0..1, gn loudness, far 0..1 (dull at a distance)
function enPipe(p, E, q, th, gn, far, t) {
  const f = enHz(E, q);
  // few cylinders: the beat itself is slow, the waves above it are the ring of the pipe; many: the beat is the note
  const beat = Math.min(f, 95), note = f < 60 ? f * (E.n === 1 ? 4 : 3) : f < 120 ? f * 2 : f, cut = (E.c + E.ck * q + th * E.ck * 0.35) * (1 - (far || 0) * 0.6);
  const S = (a, v, k) => a.setTargetAtTime(v, t, k || 0.05);
  if (p.E !== E) {
    p.E = E; for (let i = 0; i < 3; i++) S(p.og[i].gain, E.m[i]); S(p.ng.gain, E.ns * 1.4); S(p.lg.gain, E.d / 2); S(p.am.gain, 1 - E.d / 2);
    const lt = E.die ? 'sawtooth' : E.n > 2 ? 'sine' : 'square'; if (p.lfo.type !== lt) p.lfo.type = lt;
  }
  S(p.o1.frequency, Math.max(20, note)); S(p.o2.frequency, Math.max(20, note * 0.5)); S(p.o3.frequency, Math.max(28, note * 0.25)); S(p.lfo.frequency, Math.max(4, E.n > 5 ? beat / 2 : beat));
  S(p.lp.frequency, Math.max(120, cut), 0.06); S(p.rb.frequency, 1100 + cut * 0.9, 0.08); S(p.rg.gain, E.r * (0.15 + q * 0.5 + th * 0.35), 0.08); S(p.g.gain, gn * E.g, 0.07);
}
/* the player's engine, from audioUpdate: v, th throttle, q revs, sh true while the gear changes */
const ENG = { E: null, n: 0, air: 0, th: 0 };
function enPlayer(v, th, q, sh, t) {
  const E = enOf(v), e = AU.eng, S = (a, x, k) => a.setTargetAtTime(x, t, k || 0.05), idle = E.el ? 0 : 1;
  if (ENG.E !== E) { ENG.E = E; ENG.n++; e.o1.type = E.el ? 'sine' : E.die ? 'square' : 'sawtooth'; e.o2.type = E.el ? 'triangle' : 'square'; }
  if (E.el) { S(e.o1.frequency, 120); S(e.o2.frequency, 60); S(e.g.gain, 0, 0.08); }
  else {
    const f = enHz(E, q), note = clamp((f < 60 ? f * 3 : f) * E.e[1], 26, 900); S(e.o1.frequency, note); S(e.o2.frequency, note * 0.5); S(e.f.frequency, 240 + q * 900 + th * 500, 0.06);
    S(e.g.gain, (0.03 + th * 0.035 + q * 0.028) * E.e[0] * (sh ? 0.45 : 1) + (v.boost ? 0.03 : 0), 0.08);
  }
  enPipe(AU.pipeP, E, q, th, (0.03 * idle + th * 0.062 + q * 0.034) * (sh ? 0.4 : 1), 0, t);
  // the whine: a motor, a belt, a turbo
  const w = E.w, W = AU.whine; if (W) { S(W.o.frequency, w ? w[0] + (w[1] - w[0]) * Math.min(1, q) : 200, 0.08); S(W.g.gain, w ? w[2] * (E.el ? Math.min(1, q * 9) * (0.35 + 0.65 * th) : q * (0.25 + 0.75 * th)) : 0, 0.1); }
  // lorries and buses: air let out when the throttle is dropped, and when standing still at last
  if (E.air) { const go = Math.abs(v.vf) > 30 ? 1 : 0; if (ENG.air && !go && G.t > 1) { nz(0.55, 3600, 0.16, 'highpass'); nz(0.25, 1500, 0.08, 'bandpass', 1); } else if (ENG.th > 0.5 && th < 0.1 && q > 0.5) nz(0.18, 4200, 0.06, 'highpass'); ENG.air = go; }
  ENG.th = th;
}
// starting it: a starter motor, then the engine catches; electric: two soft notes; a kick for the old two-stroke
function enStart(v) {
  const E = enOf(v), t = now0(); if (!AU.ctx) return;
  if (E === EN_P.dap) return;
  if (E.el) { tone(660, 0.12, 0.05, 'sine', t); tone(990, 0.18, 0.05, 'sine', t + 0.1); return; }
  const n = E.die ? 7 : v.type === 'moto' ? 3 : 4, f = E.die ? 95 : v.type === 'moto' ? 210 : 150;
  if (E.str === 2) { nz(0.16, 700, 0.12, 'bandpass', 1); return; }
  for (let k = 0; k < n; k++) { tone(f, 0.05, 0.05, 'sawtooth', t + k * 0.07, f * 0.8); nz(0.04, 900, 0.05, 'bandpass', 1, null, t + k * 0.07); }
}
