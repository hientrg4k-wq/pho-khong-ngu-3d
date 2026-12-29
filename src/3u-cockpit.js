'use strict';
/* ---------- cockpit (first person in a car) ---------- */
// User's request: a driving view from inside the car like a bus simulator: dashboard, two dials with needles,
// steering wheel that turns with v.steer, pillars, roof liner, mirror, doors, console. The car body is culled
// from inside (back faces), so these meshes are what you see around the windows.
// Built once per model key (lazily, gl ready), drawn only for the player's car in fpDraw() (drawWorldDynamic).
// Local coordinates: the car's model space (x forward, y up, z right), relative to the driver's eye fpSeat0.
const CK = { on: true, built: {}, drawn: 0, spd: 0, rev: 0, A0: -2.36, A1: 2.36, pitch: 0.18 };
const _CKb = new Float32Array(12), _CKl = new Float32Array(12), _CKo = new Float32Array(12);
function ckKey(v) { return VM[v.model] ? v.model : v.type; }
// a flat disc facing -x (towards the driver)
function ckDisc(g, x, y, z, r, seg, col) {
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
    g.tri([x, y, z], [x, y + Math.cos(a0) * r, z + Math.sin(a0) * r], [x, y + Math.cos(a1) * r, z + Math.sin(a1) * r], col, [-1, 0, 0]);
  }
}
// a thin flat bar in the y-z plane facing -x, from angle a at radius r0 to r1 (θ from up, clockwise)
function ckTick(g, x, y, z, a, r0, r1, w, col) {
  const s = Math.sin(a), c = Math.cos(a);   // along the tick: (dy, dz) = (c, s); across: (-s, c)
  g.quad([x, y + c * r0 - s * w, z + s * r0 + c * w], [x, y + c * r1 - s * w, z + s * r1 + c * w], [x, y + c * r1 + s * w, z + s * r1 - c * w], [x, y + c * r0 + s * w, z + s * r0 - c * w], [-1, 0, 0], col);
}
// cockpit layout for a vehicle: the eye, the belt line, the roof, the windscreen base, the inner half width
function ckLayout(v, key) {
  const d = v.d, hl = d.L / 2, hw = d.W / 2, E = fpSeat0(v), M = VM[key], bb = M && M.cab, t = v.type;
  const bus = t === 'bus', van = t === 'van';
  let belt = bb ? bb[1] : E[1] - 3.6, roof = bb ? bb[3] - 0.4 : E[1] + (bus ? 7 : 5), front = bb ? bb[2] : hl - (bus ? 1.5 : 4);
  const W = (bb ? Math.min(bb[4], hw) : hw) - (bus ? 1.2 : 0.9);
  roof = Math.max(roof, E[1] + 2.2); belt = clamp(belt, E[1] - 5.5, E[1] - 2.4);
  front = clamp(front, E[0] + 8, hl - 0.5);
  // low seats (sports cars): the bonnet is close under the eyes, so the dashboard, dials and wheel sit higher
  const lo = t === 'sport' ? 1.1 : 0, yD = E[1] - (bus ? 2.9 : 3.4 - lo);       // top of the dashboard
  return { E, W, belt, roof, front, yD, bus, van, sport: t === 'sport', hl, hw,
    wx: E[0] + (bus ? 4.8 : van || t === 'truck' ? 5.3 : 4.6), wy: E[1] - (bus ? 4.1 : van || t === 'truck' ? 3.9 : 4.3 - lo), wr: bus ? 2.6 : 1.9, wt: bus ? -0.9 : -0.45,   // steering wheel
    dx: E[0] + (bus ? 7.4 : 7.2), dy: E[1] - (bus ? 3.4 : 4.5 - lo), dr: bus ? 1.0 : 0.85, dz: bus ? 1.35 : 1.08 };  // dials (seen through the top of the wheel)
}
function ckBuild(v, key) {
  const L = ckLayout(v, key), { E, W, belt, roof, front, yD } = L, ez = E[2];
  const dash = [0.17, 0.17, 0.18], dashTop = [0.21, 0.2, 0.19], liner = [0.58, 0.56, 0.52], door = [0.27, 0.26, 0.25],
    pillar = [0.22, 0.22, 0.23], chrome = [0.62, 0.63, 0.66], black = [0.03, 0.03, 0.035], rub = [0.07, 0.07, 0.075];
  const B = new Geo(), G2 = new Geo(), WH = new Geo(), N = new Geo();
  // dashboard: a slab from the driver's knees to the windscreen, its face towards the driver carries the dials
  B.box(L.dx, yD - 7, -W, front + 3, yD, W, dash, dashTop);
  // instrument hood over the dials, a visor lip
  B.box(L.dx - 0.9, yD, ez - L.dz - L.dr - 0.7, L.dx + 1.2, yD + 0.75, ez + L.dz + L.dr + 0.7, dash, dashTop);
  B.box(L.dx - 1.05, yD + 0.45, ez - L.dz - L.dr - 0.75, L.dx - 0.75, yD + 0.8, ez + L.dz + L.dr + 0.75, rub);
  // the two dials: chrome rings, black faces; ticks glow (G2)
  for (const s of [-1, 1]) {
    const cz = ez + s * L.dz;
    ckDisc(B, L.dx - 0.02, L.dy, cz, L.dr + 0.14, 24, chrome);
    ckDisc(B, L.dx - 0.05, L.dy, cz, L.dr, 24, black);
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = CK.A0 + (CK.A1 - CK.A0) * i / n, red = s < 0 && i >= n - 2;
      ckTick(G2, L.dx - 0.09, L.dy, cz, a, L.dr * 0.72, L.dr * 0.95, 0.05, red ? [1, 0.2, 0.15] : [0.92, 0.92, 0.88]);
      if (i < n) ckTick(G2, L.dx - 0.09, L.dy, cz, a + (CK.A1 - CK.A0) / n / 2, L.dr * 0.84, L.dr * 0.95, 0.03, [0.7, 0.7, 0.68]);
    }
    // a small lit arc low on each dial (fuel / temperature)
    ckTick(G2, L.dx - 0.09, L.dy - L.dr * 0.45, cz, Math.PI / 2, -L.dr * 0.18, L.dr * 0.18, 0.04, [0.3, 0.85, 1]);
  }
  // centre screen and air vents
  if (!L.bus) {
    B.box(L.dx - 0.35, yD - 3.3, -1.9, L.dx, yD - 0.5, 1.9, black);
    G2.quad([L.dx - 0.37, yD - 3.1, -1.7], [L.dx - 0.37, yD - 3.1, 1.7], [L.dx - 0.37, yD - 0.7, 1.7], [L.dx - 0.37, yD - 0.7, -1.7], [-1, 0, 0], [0.15, 0.32, 0.5]);
    for (const vz of [-W + 2, -2.8, 2.8, W - 2]) B.box(L.dx - 0.3, yD - 1.6, vz - 0.9, L.dx, yD - 0.6, vz + 0.9, rub);
    // centre console and the gear lever
    B.box(E[0] - 5, belt - 9, -1.5, L.dx, yD - 3.3, 1.5, dash, door);
    tube(B, [E[0] + 1.5, yD - 4.3, 0], [E[0] + 1.1, yD - 2.6, 0], 0.18, 0.15, 6, chrome);
    B.box(E[0] + 0.7, yD - 2.8, -0.45, E[0] + 1.5, yD - 2.1, 0.45, black);
  } else {
    // a bus: ticket machine and the door switches beside the driver
    B.box(E[0] - 1, yD - 6, ez + 3.2, E[0] + 3, yD - 1.5, ez + 5.2, dash, dashTop);
    for (let i = 0; i < 4; i++) G2.box(E[0] + 0.2 + i * 0.7, yD - 1.5, ez + 3.6, E[0] + 0.6 + i * 0.7, yD - 1.3, ez + 4.0, i < 2 ? [0.2, 1, 0.3] : [1, 0.6, 0.1]);
  }
  // windscreen frame: A-pillars from the dash corners up to the roof header (cars: the roof starts above the eyes)
  const xR = L.bus ? front - 0.6 : L.van ? E[0] + 6 : E[0] + 3.6, pr = L.bus ? 0.5 : 0.45;
  for (const s of [-1, 1]) {
    tube(B, [front - 0.3, yD + 0.2, s * (W - 0.4)], [xR, roof, s * (W - 0.9)], pr, pr * 0.8, 6, pillar);
    tube(B, [E[0] - 3, belt, s * (W - 0.3)], [E[0] - 3.6, roof, s * (W - 0.6)], pr * 1.2, pr * 1.1, 6, pillar);   // B-pillars
  }
  // roof: header strip, liner (its underside faces the driver)
  B.box(xR - 1.2, roof - 0.5, -W, xR + 0.5, roof + 0.4, W, pillar, pillar, true);
  B.box(E[0] - 14, roof, -W, xR - 1, roof + 0.5, W, liner, liner, true);
  // rear-view mirror (cars, van) / a wide mirror (bus)
  const mw = L.bus ? 3 : 1.5, mz = L.bus ? 0 : 0.6;
  L.mir = [xR - 0.56, roof - 1.8, roof - 1.05, mz - mw + 0.1, mz + mw - 0.1];   // its glass (3u2-guong.js)
  tube(B, [xR - 0.4, roof - 0.1, mz], [xR - 0.2, roof - 1.0, mz], 0.12, 0.12, 5, black);
  B.box(xR - 0.5, roof - 1.9, mz - mw, xR, roof - 0.95, mz + mw, black, null, true);
  G2.quad([xR - 0.52, roof - 1.8, mz - mw + 0.1], [xR - 0.52, roof - 1.8, mz + mw - 0.1], [xR - 0.52, roof - 1.05, mz + mw - 0.1], [xR - 0.52, roof - 1.05, mz - mw + 0.1], [-1, 0, 0], [0.28, 0.32, 0.36]);
  // doors / side walls below the window sill, a sill with an arm rest
  for (const s of [-1, 1]) {
    const z0 = s < 0 ? -W - 0.4 : W - 0.9, z1 = s < 0 ? -W + 0.9 : W + 0.4;
    B.box(E[0] - 16, belt - 9, z0, front, belt, z1, door, dashTop);
    B.box(E[0] - 6, belt - 3.2, s < 0 ? -W + 0.9 : W - 1.9, E[0] + 2, belt - 2.4, s < 0 ? -W + 1.9 : W - 0.9, dash, dashTop);
    if (!L.bus) B.box(E[0] + 1.5, belt - 1.4, s < 0 ? -W + 0.9 : W - 1.3, E[0] + 2.5, belt - 0.6, s < 0 ? -W + 1.3 : W - 0.9, chrome);   // door handle
  }
  // steering wheel (its own mesh; built round its centre, in the y-z plane): rim, three spokes, hub, column
  const R = L.wr, seg = 22;
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
    tube(WH, [0, Math.cos(a0) * R, Math.sin(a0) * R], [0, Math.cos(a1) * R, Math.sin(a1) * R], 0.24, 0.24, 6, rub);
  }
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) tube(WH, [0.15, 0, 0], [0, Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92], 0.2, 0.14, 5, dash);
  WH.box(-0.25, -0.55, -0.55, 0.45, 0.55, 0.55, dash);
  ckDisc(WH, -0.27, 0, 0, 0.32, 10, chrome);
  WH.box(-0.3, R - 0.16, -0.1, 0.1, R + 0.26, 0.1, [0.75, 0.2, 0.15]);   // the top mark, to see it turn
  tube(WH, [0.3, 0, 0], [L.bus ? 3 : 4, 0, 0], 0.32, 0.38, 7, dash);
  // needle: points up (+y) in the y-z plane, a red bar and a cap
  N.quad([-0.1, -0.12, -0.05], [-0.1, -0.12, 0.05], [-0.1, L.dr * 0.86, 0.012], [-0.1, L.dr * 0.86, -0.012], [-1, 0, 0], [1, 0.18, 0.1]);
  ckDisc(N, -0.13, 0, 0, 0.13, 8, [0.2, 0.2, 0.2]);
  return { L, base: glInst(B, 2), glow: glInst(G2, 2), wheel: glInst(WH, 2), needle: glInst(N, 4) };
}
// the cockpit set for this car (or null: bikes, missing models)
function ckFor(v) {
  if (!CK.on || !v || v.type === 'moto') return null;
  const key = ckKey(v); let C = CK.built[key];
  if (C) { const E = fpSeat0(v), o = C.L.E; if (Math.abs(E[0] - o[0]) + Math.abs(E[1] - o[1]) > 0.6) C = undefined; }   // the real model came in since: the driver sits elsewhere
  if (C === undefined) { C = CK.built[key] = (typeof gl !== 'undefined' && gl) ? ckBuild(v, key) : null; }
  return C;
}
function ckGaugeK(v) {
  const max = speedoMax(v), kmh = Math.abs(v.vf || v.speed || 0) * 0.36;
  return { s: clamp(kmh / max, 0, 1.04), r: clamp(revsOf(v) * (v.dead ? 0 : 1), 0, 1) };
}
// drawn from drawWorldDynamic for the player's car while in first person
function drawCockpit3(v) {
  const C = ckFor(v); if (!C || !C.base) return;
  const L = C.L, night = R3.night || 0, g = ckGaugeK(v);
  CK.spd += (g.s - CK.spd) * 0.25; CK.rev += (g.r - CK.rev) * 0.3;
  m34(_CKb, v.x, (v.ez || 0) + (v._el || 0), v.y, v.a, v._ep || 0, v._er || 0, 1);
  CK.drawn++; CK.lastAng = CK.A0 + (CK.A1 - CK.A0) * CK.spd;
  const X = xeOf(v); if ((X && X.C.own && X.k !== 'bus_ph') || xeCabin(v, C, night)) return;   // a real-looking cabin (3z2-xethat.js)
  instPushM(C.base, _CKb, 1, 1, 1, 0);
  instPushM(C.glow, _CKb, 1, 1, 1, 0.55 + night * 0.9);
  // the wheel: tilted towards the driver, turned by the steering (about 1.2 turns lock to lock on a car)
  const st = clamp(v.steer || 0, -1, 1) * (L.bus ? 3.4 : 2.4);
  m34(_CKl, L.wx, L.wy, L.E[2], 0, L.wt, st, 1); m34mul(_CKo, _CKb, _CKl); instPushM(C.wheel, _CKo, 1, 1, 1, night * 0.15);
  // needles: tachometer on the left, speed on the right
  const A = CK.A0, S = CK.A1 - CK.A0;
  m34(_CKl, L.dx, L.dy, L.E[2] - L.dz, 0, 0, A + S * CK.rev, 1); m34mul(_CKo, _CKb, _CKl); instPushM(C.needle, _CKo, 1, 1, 1, 0.6 + night);
  m34(_CKl, L.dx, L.dy, L.E[2] + L.dz, 0, 0, A + S * CK.spd, 1); m34mul(_CKo, _CKb, _CKl); instPushM(C.needle, _CKo, 1, 1, 1, 0.6 + night);
}
// A small centre-console display in the shared cabin, in cabin coordinates, alongside
// the existing analogue dials. The canvas stays resident and uploads only changed readings.
function ckPanel(v, frame, night) {
  if (GFX.level === 'low') return;
  if (!CK.panel) {
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
    const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) return;
    const g = new Geo(true), c = [1, 1, 1];
    g.quad([6.77, 9.45, -1.36], [6.77, 9.45, 1.36], [6.56, 8.09, 1.36], [6.56, 8.09, -1.36],
      [-1, 0.155, 0], c, [0, 0, 1, 0, 1, 1, 0, 1]);
    const m = glInst(g, 1); gl.activeTexture(gl.TEXTURE0);
    m.tex = { tex: glTex(canvas, false, false) };
    CK.panel = { m, canvas, ctx, key: '', t: -1, opt: { unlit: 1 } };
  }
  const D = CK.panel, c = D.ctx;
  if (G.t < D.t || G.t - D.t >= 0.1 || D.car !== v) {
    const kmh = Math.round(Math.abs(v.vf || 0) * 0.36), gear = speedoGear(v);
    const power = Math.round(CK.rev * 20), minute = Math.floor(G.clock || 0) % 1440;
    const key = kmh + ':' + gear + ':' + power + ':' + minute;
    D.t = G.t; D.car = v;
    if (key !== D.key) {
      D.key = key;
      c.fillStyle = '#0d1117'; c.fillRect(0, 0, 256, 128);
      c.strokeStyle = '#516072'; c.lineWidth = 3; c.strokeRect(3, 3, 250, 122);
      c.fillStyle = '#152636'; c.fillRect(8, 8, 240, 28);
      c.fillStyle = '#74deff'; c.font = 'bold 18px sans-serif'; c.textAlign = 'left';
      c.fillText('PHỐ ĐÊM', 15, 29);
      c.textAlign = 'right'; c.fillStyle = '#d0dae9';
      c.fillText(String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0'), 238, 29);
      c.fillStyle = '#effafa'; c.font = 'bold 61px sans-serif'; c.fillText(String(kmh), 135, 91);
      c.textAlign = 'left'; c.font = 'bold 18px sans-serif'; c.fillStyle = '#93aabd'; c.fillText('km/h', 140, 89);
      c.font = 'bold 38px sans-serif'; c.fillStyle = '#ffb05a'; c.fillText(gear, 207, 82);
      for (let i = 0; i < 20; i++) {
        c.fillStyle = i >= power ? '#23394b' : i > 16 ? '#ff5b54' : '#40d6ff'; c.fillRect(13 + i * 11.6, 105, 9.4, 9);
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D.m.tex.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, D.canvas);
    }
  }
  D.opt.unlit = 1 - night * 0.22;
  instPushM(D.m, frame, 1, 1, 1, 0);
}
// reset each frame (drawWorldDynamic) and drawn with the vehicles (render, shadowPass)
function ckReset() { if (CK.panel) CK.panel.m.count = 0; if (XE.liner) XE.liner.count = 0; XE.own.length = 0; for (const k in CK.built) { const C = CK.built[k]; if (C) for (const m of [C.base, C.glow, C.wheel, C.needle]) if (m) m.count = 0; } }
function ckMeshes(out) { for (const k in CK.built) { const C = CK.built[k]; if (C) for (const m of [C.base, C.glow, C.wheel, C.needle]) if (m && m.count) out.push(m); } return out; }
function ckDraw() { if (XE.liner && XE.liner.count) drawInst(XE.liner); xeOwnDraw(); useProg(P_LIT); for (const k in CK.built) { const C = CK.built[k]; if (C) for (const m of [C.base, C.glow, C.wheel, C.needle]) if (m && m.count) drawInst(m); } if (CK.panel && CK.panel.m.count) drawInst(CK.panel.m, CK.panel.opt); }
function cockpitShown() { return CK.on && fpDraw() && !!P.car && P.car.type !== 'moto'; }

/* ---------- speedometer (2D, on the overlay) ---------- */
// User's request: a round gauge with a needle when driving, like the video: km/h ticks, red needle, digital
// speed, gear, a rev arc and the nitro. Bottom right on a computer; bottom centre (smaller) on a phone.
const SPEEDO = { on: true, a: 0, r: 0, drawn: 0 };
function speedoMax(v) { return Math.max(60, Math.ceil(v.d.max * 0.36 * 1.15 / 20) * 20); }
function speedoGear(v) { const vf = v.vf || 0; if (vf < -5) return 'R'; if (Math.abs(vf) < 3 && !(v.throttle > 0.1)) return 'N'; return String(gearOf(Math.abs(vf) / v.d.max) + 1); }
function drawSpeedo(c, v) {
  if (CUT.on) return;
  if (!SPEEDO.on || !v) return;
  // On a wide phone, use the space between the steering pad and the car.
  // Reserve 236px for steering, up to 72px for the safe area and 6px of gap.
  const touch = IN.touch, wide = touch && VW >= 920 && VH <= 520;
  const R = wide ? Math.min(clamp(VH * 0.12, 40, 54), (VW * 0.43 - 314) / 2)
    : touch ? clamp(Math.min(VW, VH) * 0.15, 46, 64) : clamp(Math.min(VW, VH) * 0.11, 62, 86);
  const cx = wide ? VW * 0.43 - R : touch ? VW / 2 : VW - R - 26;
  const cy = wide ? VH - R - 24 : touch ? VH - R * 0.82 - (PHONE_HI && VW >= 880 && VW > VH ? 24 : 10) : VH - R - 30;
  const max = speedoMax(v), kmh = Math.abs(v.vf || 0) * 0.36, A0 = Math.PI * 0.75, SW = Math.PI * 1.5;
  SPEEDO.a += (clamp(kmh / max, 0, 1.03) - SPEEDO.a) * 0.22; SPEEDO.r += (revsOf(v) - SPEEDO.r) * 0.3;
  c.save();
  // bezel
  const gr = c.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R);
  gr.addColorStop(0, 'rgba(34,38,48,0.92)'); gr.addColorStop(1, 'rgba(8,10,16,0.92)');
  c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
  c.lineWidth = 2.5; c.strokeStyle = 'rgba(200,205,215,0.55)'; c.stroke();
  // rev arc (inner) and nitro arc (outer, bottom)
  c.lineCap = 'round';
  c.lineWidth = R * 0.06; c.strokeStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.arc(cx, cy, R * 0.58, A0, A0 + SW); c.stroke();
  const rv = clamp(SPEEDO.r, 0, 1); c.strokeStyle = rv > 0.88 ? '#ff4d4d' : '#ffb347'; c.beginPath(); c.arc(cx, cy, R * 0.58, A0, A0 + SW * rv); c.stroke();
  if (P.nitro > 0.01) { c.lineWidth = R * 0.05; c.strokeStyle = v.boost ? '#6ef0ff' : 'rgba(80,190,255,0.75)'; c.beginPath(); c.arc(cx, cy, R * 0.93, Math.PI * 0.32, Math.PI * 0.32 + Math.PI * 0.36 * clamp(P.nitro, 0, 1)); c.stroke(); }
  c.lineCap = 'butt';
  // red zone, ticks and numbers
  c.lineWidth = R * 0.05; c.strokeStyle = 'rgba(255,60,60,0.85)'; c.beginPath(); c.arc(cx, cy, R * 0.86, A0 + SW * 0.85, A0 + SW); c.stroke();
  const step = max <= 120 ? 20 : max <= 240 ? 40 : 50, minor = step / 2;
  c.font = '600 ' + Math.round(R * 0.14) + 'px ' + SIGNFONT; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let s = 0; s <= max + 0.1; s += minor) {
    const a = A0 + SW * s / max, ca = Math.cos(a), sa = Math.sin(a), big = Math.abs(s % step) < 0.01;
    c.strokeStyle = s / max > 0.85 ? '#ff6b6b' : big ? '#f2f2f2' : 'rgba(230,230,230,0.6)'; c.lineWidth = big ? 2.2 : 1.2;
    c.beginPath(); c.moveTo(cx + ca * R * (big ? 0.74 : 0.8), cy + sa * R * (big ? 0.74 : 0.8)); c.lineTo(cx + ca * R * 0.9, cy + sa * R * 0.9); c.stroke();
    if (big) { c.fillStyle = s / max > 0.85 ? '#ff8a8a' : '#e8e8e8'; c.fillText(String(s), cx + ca * R * 0.6, cy + sa * R * 0.6); }
  }
  // digital speed, unit, gear
  c.fillStyle = '#ffffff'; c.font = '700 ' + Math.round(R * 0.34) + 'px ' + SIGNFONT; c.fillText(String(Math.round(kmh)), cx, cy + R * 0.34);
  c.fillStyle = 'rgba(220,225,235,0.7)'; c.font = '600 ' + Math.round(R * 0.12) + 'px ' + SIGNFONT; c.fillText('KM/H', cx, cy + R * 0.58);
  const gear = speedoGear(v);
  c.fillStyle = gear === 'R' ? '#ff6b6b' : '#ffd166'; c.font = '700 ' + Math.round(R * 0.2) + 'px ' + SIGNFONT; c.fillText(gear, cx, cy - R * 0.3);
  // which lamps are on (blue: high beam or flashing), turn signals (6t-lamps.js)
  const lm = lampMode(v, R3.night), lt = !lampsOn(v) || lm.k < 0.02 ? 'TẮT' : lm.hi ? 'PHA' : lm.fog ? 'SƯƠNG' : 'CỐT';
  c.fillStyle = lt === 'PHA' ? '#5aa8ff' : lt === 'TẮT' ? 'rgba(200,205,215,0.45)' : lt === 'CỐT' ? '#7dffa0' : '#ffd166'; c.font = '700 ' + Math.round(R * 0.12) + 'px ' + SIGNFONT; c.fillText(lt, cx, cy + R * 0.76);
  if (v.sig && (G.t * 1.6 + v.id * 0.13) % 1 < 0.5) for (const s of v.sig === 2 ? [-1, 1] : [v.sig]) { c.fillStyle = '#4dff7a'; c.beginPath(); c.moveTo(cx + s * R * 0.36, cy - R * 0.3); c.lineTo(cx + s * R * 0.2, cy - R * 0.4); c.lineTo(cx + s * R * 0.2, cy - R * 0.2); c.fill(); }
  // needle with a glow, centre cap
  const na = A0 + SW * SPEEDO.a, nx = Math.cos(na), ny = Math.sin(na);
  c.shadowColor = 'rgba(255,40,40,0.8)'; c.shadowBlur = 8;
  c.fillStyle = '#ff2e2e'; c.beginPath();
  c.moveTo(cx + nx * R * 0.88, cy + ny * R * 0.88); c.lineTo(cx - ny * R * 0.045 - nx * R * 0.14, cy + nx * R * 0.045 - ny * R * 0.14); c.lineTo(cx + ny * R * 0.045 - nx * R * 0.14, cy - nx * R * 0.045 - ny * R * 0.14); c.closePath(); c.fill();
  c.shadowBlur = 0;
  c.fillStyle = '#2b2f38'; c.beginPath(); c.arc(cx, cy, R * 0.09, 0, TAU); c.fill(); c.strokeStyle = '#9aa0aa'; c.lineWidth = 1.5; c.stroke();
  c.restore();
  SPEEDO.drawn++; SPEEDO.lastA = na; SPEEDO.cx = cx; SPEEDO.cy = cy; SPEEDO.R = R;
}
