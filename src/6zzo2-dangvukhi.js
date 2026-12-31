'use strict';
/* =====================================================================
   6zzo2-dangvukhi.js: DÁNG VŨ KHÍ (người dùng: "dị tật", súng là hai cái hộp, giáo dài bốn mét): mọi vũ khí vẽ lại
   đúng cỡ đời thật, không hãng nào, và người cầm bằng hai tay như thật.
   Drawing units: guns 1 = 5 cm, things to hit with and to throw 1 = 6.6 cm, long poles 1 = 10 cm; along +X, y up, the grip
   near 0,0 (VK_GRIP: where the palm is). One drawing serves the hand and the thing lying on the ground (vkModels in 6zzo).
   vkGunHands / vkPole: where the hands go (called by rpHands in 3w-people.js), vkPoleDraw: the pole in them.
   ===================================================================== */
// triangles of a simple outline (counter-clockwise), cutting off one ear after the other
function vkEars(P) {
  const I = P.map((_, i) => i), T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; I.length > 3 && guard < 200; guard++) {
    let cut = -1;
    for (let k = 0; k < I.length && cut < 0; k++) {
      const n = I.length, a = P[I[(k + n - 1) % n]], b = P[I[k]], c = P[I[(k + 1) % n]]; if (cr(a, b, c) <= 1e-9) continue;
      if (!I.some(j => { const p = P[j]; return p !== a && p !== b && p !== c && cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0; })) cut = k;
    }
    if (cut < 0) break; const n = I.length; T.push([I[(cut + n - 1) % n], I[cut], I[(cut + 1) % n]]); I.splice(cut, 1);
  }
  if (I.length === 3) T.push(I.slice()); return T;
}
// a flat piece cut to an outline [[x, y], ...]: hz half as thick, the edges bevelled by b (they catch the light), z its middle
function vkPlate(g, P, hz, c, b, z) {
  b = b === undefined ? Math.min(0.08, hz * 0.4) : b; z = z || 0; const n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar < 0) P = P.slice().reverse();
  const nr = i => { const p = P[i], q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; };
  const In = P.map((p, i) => { const a = nr((i + n - 1) % n), d = nr(i), k = b * Math.min(1.6, 1 / (1 + a[0] * d[0] + a[1] * d[1] + 1e-6)); return [p[0] - (a[0] + d[0]) * k, p[1] - (a[1] + d[1]) * k]; }), li = c.map(v => Math.min(1, v * 1.3 + 0.03)), h = hz - b;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, N = nr(i), p = P[i], q = P[j], u = In[i], w = In[j]; g.quad([p[0], p[1], z - h], [q[0], q[1], z - h], [q[0], q[1], z + h], [p[0], p[1], z + h], [N[0], N[1], 0], c); for (const s of [-1, 1]) g.quad([p[0], p[1], z + s * h], [q[0], q[1], z + s * h], [w[0], w[1], z + s * hz], [u[0], u[1], z + s * hz], [N[0], N[1], s], li); }
  for (const t of vkEars(In)) for (const s of [-1, 1]) g.tri([...In[t[0]], z + s * hz], [...In[t[1]], z + s * hz], [...In[t[2]], z + s * hz], c, [0, 0, s]);
}
const vkBar = (g, x0, x1, y0, y1, hz, c, b, z) => vkPlate(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], hz, c, b, z);
// a turned piece along x: profile [[x, radius, colour?], ...], smooth all round
function vkTurn(g, P, y, z, c, n) {
  n = n || 10;
  for (let k = 0; k < P.length - 1; k++) {
    const [x0, r0, c0] = P[k], [x1, r1] = P[k + 1], col = c0 || c, dx = x1 - x0, dr = r1 - r0, l = Math.hypot(dx, dr); if (l < 1e-6) continue; const nx = -dr / l, ny = dx / l; g.grow((n + 1) * 2, n * 6); const b = g.vc;
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = Math.sin(a), t = Math.cos(a); g.v(x0, y + s * r0, z + t * r0, [nx, s * ny, t * ny], col); g.v(x1, y + s * r1, z + t * r1, [nx, s * ny, t * ny], col); }
    for (let i = 0; i < n; i++) { const q = b + i * 2, I = g.I; I[g.ic++] = q; I[g.ic++] = q + 1; I[g.ic++] = q + 3; I[g.ic++] = q; I[g.ic++] = q + 3; I[g.ic++] = q + 2; }
  }
}
const vkTube = (g, x0, x1, y, z, r, c, n) => vkTurn(g, [[x0, 0], [x0, r], [x1, r], [x1, 0]], y, z, c, n || 8);
const vkBarrel = (g, x0, x1, y, z, r, c, n) => vkTurn(g, [[x0, 0], [x0, r], [x1, r], [x1, r * 0.55, [0.02, 0.02, 0.02]], [x1 - 0.12, r * 0.5, [0.02, 0.02, 0.02]], [x1 - 0.12, 0]], y, z, c, n || 8);   // with its bore
const vkWire = (g, P, w, c) => { for (let i = 0; i < P.length - 1; i++) sBeam(g, P[i].length > 2 ? P[i] : [...P[i], 0], P[i + 1].length > 2 ? P[i + 1] : [...P[i + 1], 0], w, c); };
Object.assign(VK_SHAPE, (() => {
  const po = [0.1, 0.1, 0.115], bl = [0.17, 0.18, 0.205], st = [0.36, 0.37, 0.4], br = [0.68, 0.7, 0.74], wd = [0.27, 0.155, 0.085], wl = [0.5, 0.35, 0.21], ol = [0.27, 0.31, 0.19], red = [0.72, 0.1, 0.09], gold = [0.82, 0.63, 0.24], bam = [0.68, 0.56, 0.3], hole = [0.02, 0.02, 0.02], rust = [0.45, 0.27, 0.17];
  // pistol grip with its lines, trigger and guard
  const grip = (g, c, x, y, h) => { x = x || 0; y = y || 0; h = h || 2; vkPlate(g, [[x - 0.42, y - 0.02], [x + 0.62, y - 0.26], [x + 0.42, y - h * 0.55], [x + 0.32, y - h], [x - 0.7, y - h * 0.97], [x - 0.57, y - h * 0.55], [x - 0.6, y - 0.5], [x - 0.74, y - 0.2]], 0.24, c, 0.09); const d = c.map(v => v * 0.6); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) sBeam(g, [x - 0.46 - k * 0.03, y - 0.62 - k * 0.24, s * 0.236], [x + 0.36 - k * 0.02, y - 0.68 - k * 0.24, s * 0.236], 0.035, d); };
  const guard = (g, x, y, c, w) => { w = w || 1; vkWire(g, [[x, y], [x + 0.08, y - 0.62], [x + 0.75 * w, y - 0.66], [x + 1.02 * w, y]], 0.09, c); vkWire(g, [[x + 0.42 * w, y], [x + 0.36 * w, y - 0.26], [x + 0.44 * w, y - 0.46]], 0.085, st); };
  return {
    pistol: g => {
      vkBar(g, -0.55, 3.15, 0.08, 0.64, 0.26, bl, 0.08); vkBar(g, -0.36, 2.9, -0.28, 0.08, 0.21, po, 0.05); vkTurn(g, [[3.15, 0.17, st], [3.25, 0.17, hole], [3.25, 0.1, hole], [3.18, 0]], 0.36, 0, st, 10);
      g.box(1.15, 0.34, 0.1, 1.95, 0.655, 0.27, br); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) sBeam(g, [-0.42 + k * 0.1, 0.15, s * 0.262], [-0.38 + k * 0.1, 0.56, s * 0.262], 0.03, hole);
      g.box(2.88, 0.62, -0.035, 3.02, 0.75, 0.035, br); for (const s of [-1, 1]) g.box(-0.48, 0.62, s * 0.11 - 0.05, -0.34, 0.75, s * 0.11 + 0.05, st); vkPlate(g, [[-0.6, 0.12], [-0.5, 0.42], [-0.7, 0.52], [-0.82, 0.38]], 0.06, st, 0.02);
      grip(g, po); vkPlate(g, [[-0.76, -1.93], [0.35, -2], [0.33, -2.14], [-0.8, -2.08]], 0.25, bl, 0.04); guard(g, 0.6, -0.27, po); sBeam(g, [0.1, -0.08, 0.22], [0.9, -0.08, 0.22], 0.06, st);
    },
    revolver: g => {
      vkPlate(g, [[-0.35, 0.05], [-0.3, 0.6], [1.55, 0.66], [1.6, -0.28], [0.2, -0.3], [-0.1, -0.22]], 0.17, br, 0.05); vkTurn(g, [[0.26, 0], [0.26, 0.32], [0.34, 0.37], [1.18, 0.37], [1.26, 0.33], [1.26, 0]], 0.2, 0, st, 12); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.3; vkTube(g, 0.62, 1.275, 0.2 + Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.075, bl, 6); }
      vkBarrel(g, 1.5, 3.95, 0.42, 0, 0.19, br, 10); vkBar(g, 1.5, 3.3, -0.02, 0.26, 0.1, br, 0.03); vkBar(g, 1.5, 3.9, 0.56, 0.68, 0.055, st, 0.01); vkPlate(g, [[3.4, 0.66], [3.86, 0.66], [3.82, 0.88], [3.66, 0.86]], 0.04, bl, 0.01);
      vkPlate(g, [[-0.3, 0.08], [0.24, -0.25], [0.18, -0.75], [0.28, -1.3], [0.2, -1.95], [-0.55, -2], [-0.68, -1.5], [-0.38, -0.7], [-0.52, -0.15]], 0.23, wd, 0.1); vkPlate(g, [[-0.36, 0.48], [-0.16, 0.66], [-0.42, 0.94], [-0.64, 0.88], [-0.46, 0.66]], 0.06, st, 0.02); guard(g, 0.3, -0.29, br);
    },
    autopis: g => {
      vkBar(g, -0.7, 3.4, -0.14, 0.7, 0.3, bl, 0.09); vkBar(g, -0.4, 3.1, 0.7, 0.8, 0.12, st, 0.03); g.box(1.5, 0.78, -0.07, 1.8, 0.98, 0.07, st); vkBarrel(g, 3.4, 4.3, 0.3, 0, 0.16, st); g.box(1.2, 0.3, 0.2, 2, 0.6, 0.31, br); grip(g, po, 0, -0.1); vkPlate(g, [[-0.64, -2], [0.14, -2.05], [-0.02, -3.7], [-0.78, -3.62]], 0.15, bl, 0.04);
      vkPlate(g, [[2.3, -0.14], [2.8, -0.14], [2.72, -1.2], [2.36, -1.2]], 0.14, po, 0.06); guard(g, 0.55, -0.12, po); g.box(3, 0.7, -0.035, 3.12, 0.95, 0.035, st); for (const s of [-1, 1]) g.box(-0.5, 0.7, s * 0.11 - 0.04, -0.38, 0.92, s * 0.11 + 0.04, st);
    },
    smg: g => {
      vkBar(g, -2.2, 3.6, -0.42, 0.72, 0.35, bl, 0.1); vkBar(g, 3.6, 6.3, -0.36, 0.66, 0.38, po, 0.12); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.box(3.95 + k * 0.55, 0.12, s * 0.385 - 0.01, 4.3 + k * 0.55, 0.34, s * 0.385 + 0.01, hole);
      vkBarrel(g, 6.3, 7.3, 0.22, 0, 0.14, st); vkBarrel(g, 7.1, 7.8, 0.22, 0, 0.21, bl); vkPlate(g, [[1.7, -0.4], [2.65, -0.4], [2.8, -1.9], [3.12, -3.3], [2.2, -3.5], [1.85, -1.9]], 0.2, st, 0.05); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) sBeam(g, [1.9 + k * 0.1, -1.1 - k * 0.6, s * 0.2], [2.72 + k * 0.12, -1.02 - k * 0.58, s * 0.2], 0.05, bl);
      grip(g, po, 0, -0.4); guard(g, 0.58, -0.42, po, 1.1); vkTube(g, -4.7, -2.1, 0.36, 0, 0.14, st); vkWire(g, [[-4.6, -0.95], [-2.2, -0.2]], 0.15, st); vkPlate(g, [[-4.95, 0.66], [-4.6, 0.62], [-4.55, -1.35], [-4.95, -1.45]], 0.2, po, 0.07);
      vkBar(g, -1.7, 3.4, 0.72, 0.84, 0.13, st, 0.02); for (let k = 0; k < 9; k++) g.box(-1.5 + k * 0.52, 0.84, -0.13, -1.25 + k * 0.52, 0.92, 0.13, st); g.box(5.85, 0.62, -0.05, 6, 1.12, 0.05, bl); for (const s of [-1, 1]) g.box(-1.5, 0.9, s * 0.12 - 0.04, -1.3, 1.14, s * 0.12 + 0.04, bl); g.box(0.4, 0.18, 0.2, 1.6, 0.52, 0.36, br); sBeam(g, [2.6, 0.4, -0.34], [2.6, 0.4, -0.66], 0.13, st);
    },
    shotgun: (g, sleeve = g) => {
      vkPlate(g, [[-1.6, 0.62], [2.6, 0.68], [2.6, -0.48], [-0.9, -0.5], [-1.9, -0.18]], 0.33, bl, 0.1); vkBarrel(g, 2.5, 13.4, 0.42, 0, 0.21, bl, 10); g.ico(13.2, 0.68, 0, 0.07, gold); vkTurn(g, [[2.5, 0.2], [11.4, 0.2], [11.4, 0.25], [11.8, 0.25], [11.95, 0.12], [11.95, 0]], -0.08, 0, st, 10); vkBar(g, 11, 11.25, -0.32, 0.68, 0.1, bl, 0.02);
      { const P = [[5, 0], [5, 0.3], [5.15, 0.38]]; for (let k = 0; k < 7; k++) P.push([5.5 + k * 0.42, 0.38], [5.54 + k * 0.42, 0.33, wd.map(v => v * 0.55)], [5.66 + k * 0.42, 0.33], [5.7 + k * 0.42, 0.38]); P.push([8.7, 0.38], [8.85, 0.3], [8.85, 0]); vkTurn(sleeve, P, -0.08, 0, wd, 12); }
      vkPlate(g, [[-1.45, 0.55], [-1.7, -0.42], [-2.6, -0.98], [-3.6, -1], [-6.4, -1.9], [-6.45, 0.06], [-3.2, 0.46]], 0.29, wd, 0.12); vkPlate(g, [[-6.4, -1.9], [-6.45, 0.06], [-6.74, 0.05], [-6.72, -1.95]], 0.29, po, 0.08); g.box(0.3, 0.05, 0.2, 1.6, 0.42, 0.34, br); guard(g, -0.95, -0.49, bl, 1.4);
    },
    rifle: g => {
      vkPlate(g, [[-6.45, 0.1], [-6.45, -1.85], [-3.5, -1.08], [-2.6, -1.04], [-1.7, -0.56], [7.5, -0.42], [7.65, -0.1], [7.6, 0.2], [-1.4, 0.25], [-2.5, 0.2]], 0.29, wd, 0.12); vkPlate(g, [[-6.45, 0.1], [-6.45, -1.85], [-6.6, -1.87], [-6.6, 0.1]], 0.27, st, 0.04);
      vkBar(g, -1.5, 3.3, 0.18, 0.76, 0.29, bl, 0.1); vkBar(g, -0.9, 1.7, 0.6, 0.88, 0.2, st, 0.08); sBeam(g, [0.9, 0.56, 0.24], [0.95, 0.52, 0.66], 0.13, st); g.ico(0.95, 0.52, 0.7, 0.1, st); vkPlate(g, [[3.3, 0.74], [4.3, 0.8], [3.55, 1.08], [3.3, 1.08]], 0.13, bl, 0.03);
      vkBar(g, 4.4, 7.4, 0.12, 0.98, 0.25, wd, 0.12); vkBarrel(g, 3.2, 13.4, 0.5, 0, 0.16, bl, 10); vkTube(g, 7.3, 8.7, 0.84, 0, 0.12, bl); vkBar(g, 8.5, 8.95, 0.36, 0.96, 0.13, bl, 0.04); vkTube(g, 7.6, 12.9, 0.2, 0, 0.05, st, 6); vkBar(g, 12.4, 12.85, 0.32, 0.7, 0.13, bl, 0.03); g.box(12.55, 0.7, -0.04, 12.7, 1.14, 0.04, bl); for (const s of [-1, 1]) sBeam(g, [12.62, 0.68, s * 0.12], [12.62, 1.2, s * 0.14], 0.06, bl);
      vkPlate(g, [[1, -0.48], [2.75, -0.46], [2.5, -1.12], [1.2, -1.24]], 0.19, bl, 0.05); guard(g, -0.85, -0.54, bl, 1.5);
      vkWire(g, [[-5.4, -1.62], [-3.4, -1.75], [0, -1.62], [4, -1.1], [7, -0.46]], 0.1, [0.3, 0.26, 0.17]);   // the sling
    },
    assault: g => {
      vkPlate(g, [[-2.2, 0.5], [3.4, 0.62], [3.4, -0.4], [-2.2, -0.4]], 0.29, bl, 0.07); vkBar(g, -2, 2.9, 0.46, 0.84, 0.23, bl, 0.13); vkPlate(g, [[1.35, -0.4], [2.5, -0.4], [2.85, -1.6], [3.5, -2.9], [2.55, -3.35], [1.85, -1.85]], 0.18, st, 0.05); for (const s of [-1, 1]) vkWire(g, [[1.95, -0.6, s * 0.185], [2.35, -1.75, s * 0.185], [3, -3, s * 0.185]], 0.07, bl);
      grip(g, wd, -0.62, -0.4, 1.8); guard(g, -0.1, -0.41, bl, 1.4); vkPlate(g, [[-2.1, 0.42], [-2.1, -0.4], [-3.2, -0.55], [-6, -1.62], [-6.05, 0.2], [-3, 0.4]], 0.26, wd, 0.11); vkPlate(g, [[-6, -1.62], [-6.05, 0.2], [-6.22, 0.2], [-6.18, -1.64]], 0.24, st, 0.04);
      vkBar(g, 3.4, 6.6, -0.42, 0.24, 0.33, wd, 0.14); vkBar(g, 3.7, 6.4, 0.42, 0.96, 0.24, wd, 0.12); vkBarrel(g, 3.3, 11.2, 0.25, 0, 0.15, bl); vkTube(g, 6.3, 8.6, 0.72, 0, 0.13, bl); vkBar(g, 8.3, 8.85, 0.1, 0.86, 0.13, bl, 0.03); vkBar(g, 10.1, 10.6, 0.1, 0.5, 0.13, bl, 0.03); g.box(10.25, 0.5, -0.04, 10.4, 1.05, 0.04, bl); for (const s of [-1, 1]) sBeam(g, [10.32, 0.45, s * 0.12], [10.32, 1.1, s * 0.13], 0.06, bl); vkBarrel(g, 11, 11.75, 0.25, 0, 0.2, bl);
      vkPlate(g, [[2.9, 0.62], [4, 0.66], [3.1, 1.02], [2.9, 1.02]], 0.14, bl, 0.03); sBeam(g, [1.2, 0.46, 0.28], [1.2, 0.44, 0.72], 0.12, st); sBeam(g, [-1.1, 0.3, 0.3], [0.5, 0.1, 0.31], 0.08, st);
    },
    lmg: g => {
      vkBar(g, -2.6, 4.2, -0.5, 0.75, 0.41, bl, 0.12); vkBar(g, -1.2, 3.2, 0.75, 0.95, 0.3, bl, 0.08); grip(g, po, -0.62, -0.5, 1.9); guard(g, -0.08, -0.5, bl, 1.3); vkPlate(g, [[-2.5, 0.6], [-2.5, -0.45], [-4, -0.5], [-6.5, -1.6], [-6.5, 0.45]], 0.3, po, 0.12);
      vkTurn(g, [[4.2, 0.2], [14.2, 0.18], [14.3, 0.28], [15.3, 0.28], [15.3, 0.16, hole], [15.1, 0.1, hole], [15.1, 0]], 0.35, 0, bl, 10); vkBar(g, 4.4, 8, -0.36, 0.2, 0.36, po, 0.12); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) g.box(4.7 + k * 0.62, -0.16, s * 0.365 - 0.01, 5.05 + k * 0.62, 0.06, s * 0.365 + 0.01, hole); vkTube(g, 8, 10.6, -0.05, 0, 0.14, st); vkBar(g, 10.4, 10.9, -0.16, 0.56, 0.13, bl, 0.03);
      vkWire(g, [[4.7, 0.5], [4.9, 1.35], [6.8, 1.35]], 0.18, po); vkBar(g, 0.9, 2.9, -2.3, -0.5, 0.6, ol, 0.1, -0.18); for (let k = 0; k < 6; k++) { vkTurn(g, [[1.3, 0], [1.3, 0.09], [2.1, 0.09], [2.4, 0.03], [2.4, 0]], -0.5 + k * 0.21, -0.72 + k * 0.03, gold, 6); }
      for (const s of [-1, 1]) { vkWire(g, [[12.4, 0.15, 0], [13.4, -2.7, s * 1.1]], 0.14, st); g.box(13.15, -2.85, s * 1.1 - 0.14, 13.7, -2.65, s * 1.1 + 0.14, bl, bl, true); } g.box(13.8, 0.5, -0.04, 13.95, 1.05, 0.04, bl); sBeam(g, [1.6, 0.2, 0.4], [1.6, 0.2, 0.78], 0.15, st);
    },
    sniper: g => {
      vkPlate(g, [[-6.4, 0.34], [-6.4, -1.7], [-4, -1.45], [-3, -0.72], [-2.45, -0.9], [-2, -1.95], [-1.1, -2], [-0.95, -0.55], [6.2, -0.42], [6.35, -0.1], [6.3, 0.14], [-1.4, 0.14], [-2.6, 0.02], [-3.1, 0.34]], 0.29, ol, 0.11); vkPlate(g, [[-6.4, 0.34], [-6.4, -1.7], [-6.7, -1.72], [-6.7, 0.34]], 0.28, po, 0.07); vkBar(g, -5.6, -3.4, 0.3, 0.62, 0.22, po, 0.1);
      vkTurn(g, [[-1.3, 0], [-1.3, 0.25], [3.2, 0.25], [3.2, 0.23], [8, 0.17], [13.6, 0.16], [13.6, 0.27, bl], [16.5, 0.27], [16.5, 0.12, hole], [16.3, 0.1, hole], [16.3, 0]], 0.38, 0, bl, 10); vkTube(g, -2.3, -1.2, 0.38, 0, 0.14, st); vkWire(g, [[-1.2, 0.36, 0.2], [-1.35, 0.05, 0.7]], 0.11, st); g.ico(-1.38, 0, 0.75, 0.14, bl);
      vkTurn(g, [[-1.7, 0.25, [0.12, 0.2, 0.3]], [-1.65, 0.3], [-0.9, 0.29], [-0.5, 0.17], [2.4, 0.17], [3, 0.33], [4.1, 0.34], [4.1, 0.29, [0.16, 0.3, 0.46]], [4, 0]], 1.15, 0, po, 12); vkBar(g, 0.65, 1.1, 1.28, 1.6, 0.14, po, 0.05); vkBar(g, 0.65, 1.1, 1.02, 1.3, 0.3, po, 0.05); for (const x of [-0.3, 1.9]) vkBar(g, x, x + 0.32, 0.56, 1.35, 0.2, st, 0.04);
      vkBar(g, 0.7, 1.9, -1.1, -0.5, 0.18, bl, 0.04); guard(g, -0.95, -0.52, bl, 1.4); for (const s of [-1, 1]) { vkWire(g, [[5.8, -0.35, 0], [6.6, -2.7, s * 0.95]], 0.12, st); g.ico(6.65, -2.8, s * 0.97, 0.13, po); }
    },
    sawed: g => {
      vkPlate(g, [[-0.6, 0.55], [-0.7, -0.4], [-1.4, -0.95], [-2.05, -1.9], [-2.85, -1.5], [-2.3, -0.35], [-1.4, 0.42]], 0.25, wd, 0.1); vkPlate(g, [[-0.7, 0.58], [1.6, 0.66], [1.6, -0.34], [-0.6, -0.4]], 0.36, st, 0.09); for (const s of [-1, 1]) { vkBarrel(g, 1.5, 6.6, 0.38, s * 0.21, 0.205, bl, 10); vkPlate(g, [[-0.75, 0.42], [-0.45, 0.6], [-0.7, 0.92], [-0.95, 0.8]], 0.05, bl, 0.02, s * 0.18); vkWire(g, [[0.05 + s * 0.18, -0.38, 0], [0 + s * 0.18, -0.75, 0]], 0.08, br); }
      vkBar(g, 1.6, 6.5, 0.5, 0.62, 0.06, st, 0.02); vkBar(g, 1.7, 4.3, -0.26, 0.24, 0.37, wd, 0.14); vkWire(g, [[-0.5, -0.38], [-0.42, -0.98], [0.6, -0.98], [0.8, -0.36]], 0.09, st); g.ico(6.45, 0.68, 0, 0.06, gold);
    },
    crossbow: g => {
      vkPlate(g, [[-6, 0.15], [-6, -1.5], [-3.2, -0.68], [-2, -0.6], [-1.6, -1.75], [-0.8, -1.8], [-0.7, -0.48], [7.9, -0.36], [8, 0], [7.9, 0.22], [-2.4, 0.24]], 0.27, wd, 0.11); vkBar(g, -0.8, 7.6, 0.2, 0.32, 0.1, st, 0.03); vkBar(g, 6.9, 7.7, -0.28, 0.3, 0.36, bl, 0.08); guard(g, -0.6, -0.46, bl, 1.3);
      for (const s of [-1, 1]) { vkWire(g, [[7.4, 0.06, s * 0.3], [7.25, 0.06, s * 2.2]], 0.3, bl); vkWire(g, [[7.25, 0.06, s * 2.2], [6.6, 0.06, s * 4]], 0.24, bl); vkWire(g, [[6.6, 0.06, s * 4], [5.5, 0.06, s * 5.4]], 0.17, bl); vkWire(g, [[5.5, 0.08, s * 5.4], [1.1, 0.42, 0]], 0.06, [0.85, 0.82, 0.72]); vkWire(g, [[7.9, -0.1, s * 0.3], [9.2, -0.15, s * 0.42]], 0.12, st); } vkWire(g, [[9.2, -0.15, -0.42], [9.2, -0.15, 0.42]], 0.12, st);
      vkTube(g, 1.1, 8.2, 0.44, 0, 0.055, wl, 6); vkTurn(g, [[8.2, 0.1], [8.9, 0]], 0.44, 0, br, 6); for (const a of [0, 2.1, 4.2]) sBeam(g, [1.3, 0.44 + Math.cos(a) * 0.12, Math.sin(a) * 0.12], [2.1, 0.44 + Math.cos(a) * 0.12, Math.sin(a) * 0.12], 0.07, red); vkBar(g, 0.7, 1.2, 0.3, 0.6, 0.14, st, 0.04);
    },
    taser: g => {
      const ye = [0.86, 0.66, 0.08]; vkPlate(g, [[-0.5, 0.6], [2.3, 0.6], [2.5, 0.38], [2.5, -0.22], [0.7, -0.32], [-0.4, -0.2]], 0.29, ye, 0.09); vkBar(g, 2.5, 3.1, -0.16, 0.5, 0.27, po, 0.06); for (const s of [-1, 1]) { g.box(3.1, 0.08, s * 0.13 - 0.03, 3.22, 0.28, s * 0.13 + 0.03, br); g.box(0.2, 0.05, s * 0.29 - 0.01, 1.7, 0.34, s * 0.29 + 0.01, po); } g.box(3.1, -0.02, -0.02, 3.2, 0.36, 0.02, [0.45, 0.8, 1]); grip(g, po); guard(g, 0.6, -0.27, ye); g.box(0.2, 0.6, -0.1, 1.5, 0.74, 0.1, po);
    },
    flamer: g => {
      vkBar(g, -2.2, 2.6, -0.4, 0.6, 0.31, bl, 0.1); grip(g, po, -0.5, -0.38, 1.9); guard(g, 0.04, -0.4, bl, 1.3); for (const s of [-1, 1]) vkTurn(g, [[-6, 0], [-5.95, 0.22], [-5.6, 0.44], [-2.7, 0.44], [-2.35, 0.22], [-2.3, 0]], 0, s * 0.48, red, 12); for (const x of [-5.1, -3.3]) vkBar(g, x, x + 0.22, -0.5, 0.5, 0.98, bl, 0.04);
      vkTurn(g, [[2.5, 0.2], [10.8, 0.18], [10.8, 0.34, bl], [13, 0.34], [13, 0.2, hole], [12.6, 0.16, hole], [12.6, 0]], 0.2, 0, st, 10); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.box(11.05 + k * 0.45, 0.12, s * 0.34 - 0.012, 11.3 + k * 0.45, 0.3, s * 0.34 + 0.012, hole); vkPlate(g, [[5.7, 0.05], [6.4, 0.05], [6.25, -1.5], [5.75, -1.5]], 0.2, po, 0.08); vkWire(g, [[2.2, -0.3], [5, -0.5], [9, -0.32], [12.6, -0.22]], 0.12, gold); g.ico(13.05, -0.2, 0, 0.12, [1, 0.62, 0.2], 1);
    },
    launcher: g => {
      vkBar(g, -2.2, 1.4, -0.3, 0.75, 0.3, bl, 0.09); grip(g, po, -0.5, -0.28, 1.9); guard(g, 0.02, -0.3, bl, 1.1); vkTurn(g, [[1.35, 0], [1.35, 0.86], [1.5, 0.98], [3.5, 0.98], [3.65, 0.86], [3.65, 0]], 0, 0, ol, 14); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; vkTube(g, 3.6, 3.68, Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0.24, hole, 8); }
      vkBarrel(g, 3.6, 9, 0.55, 0, 0.42, bl, 12); vkBar(g, 8.4, 8.6, 0.95, 1.4, 0.05, st, 0.01); vkBar(g, -1.4, 3.4, 0.95, 1.1, 0.12, st, 0.03); vkTube(g, -4.7, -2.1, 0.5, 0, 0.15, st); vkPlate(g, [[-5, 0.8], [-4.6, 0.76], [-4.55, -1.1], [-5, -1.2]], 0.24, po, 0.08); vkWire(g, [[-4.6, -0.8], [-2.1, 0.1]], 0.14, st); vkPlate(g, [[5.1, 0.2], [5.8, 0.2], [5.65, -1.4], [5.15, -1.4]], 0.2, po, 0.08);
    },
    rocket: g => {
      const Y = 1.5; vkTurn(g, [[-9.6, 0.62, hole], [-9.6, 0.9], [-8.4, 0.52], [7.4, 0.52], [7.4, 0.6], [7.9, 0.6], [7.9, 0.4, hole], [7.6, 0]], Y, 0, ol, 12); vkTurn(g, [[-2.4, 0.52], [-2.2, 0.68], [2.4, 0.68], [2.6, 0.52]], Y, 0, wd, 12); vkTurn(g, [[7.7, 0.4], [8.4, 0.42], [9.2, 0.84], [10.2, 0.86], [12.6, 0.12], [12.9, 0]], Y, 0, ol.map(v => v * 0.85), 12);
      vkBar(g, -0.9, 1.4, 0.45, 1, 0.16, bl, 0.05); grip(g, po, -0.1, 0.55, 1.9); vkWire(g, [[0.5, 0.42], [0.6, -0.15], [1.3, -0.15], [1.4, 0.5]], 0.09, bl); vkPlate(g, [[4, 1], [4.6, 1], [4.5, -0.8], [4.05, -0.8]], 0.2, po, 0.08); vkBar(g, 2.9, 3.05, Y + 0.45, Y + 1.3, 0.05, st, 0.01); vkTurn(g, [[1.2, 0.14], [2.4, 0.16]], Y + 1.05, -0.32, po, 8); vkBar(g, 1.6, 2, Y + 0.4, Y + 1, 0.1, po, 0.03, -0.3);
    },
    phaohoa: g => {
      const paper = [0.75, 0.12, 0.12]; for (const [y, z] of [[0.95, -0.44], [0.95, 0.44], [0.07, -0.44], [0.07, 0.44]]) vkTurn(g, [[-2.4, 0], [-2.4, 0.42], [8, 0.42, gold], [8.5, 0.44, gold], [8.5, 0.3, hole], [8.2, 0]], y, z, paper, 10); for (const x of [-1.6, 3, 7.2]) vkBar(g, x, x + 0.34, -0.42, 1.44, 0.92, gold, 0.06); grip(g, wd, 0.2, -0.35, 1.9); vkWire(g, [[0.75, -0.36], [0.85, -1], [1.6, -1], [1.8, -0.36]], 0.1, st); vkPlate(g, [[4.7, -0.35], [5.4, -0.35], [5.3, -1.5], [4.8, -1.5]], 0.22, wd, 0.09);
    },
    // ---------- to hit with (1 = 6.6 cm) ----------
    sword: g => {
      vkTurn(g, [[-2.3, 0], [-2.3, 0.2], [-2.1, 0.27], [-1.8, 0.24], [-1.7, 0.16]], 0, 0, gold, 10); { const P = [[-1.7, 0.17]]; for (let k = 0; k < 9; k++) P.push([-1.55 + k * 0.36, 0.2, [0.12, 0.1, 0.1]], [-1.35 + k * 0.36, 0.17, [0.4, 0.08, 0.07]]); P.push([1.72, 0.18]); vkTurn(g, P, 0, 0, [0.3, 0.07, 0.07], 8); }
      vkPlate(g, [[1.7, -0.55], [1.98, -0.68], [2.1, 0], [1.98, 0.68], [1.7, 0.55]], 0.17, gold, 0.06); const S = [0.78, 0.8, 0.84], e = [0.62, 0.65, 0.7]; for (const s of [-1, 1]) for (const t of [-1, 1]) { g.quad([2, 0, s * 0.075], [11.6, 0, s * 0.055], [11.6, t * 0.2, 0], [2, t * 0.27, 0], [0, t * 0.35, s], t > 0 ? S : e); g.tri([11.6, 0, s * 0.055], [12.7, 0, 0], [11.6, t * 0.2, 0], t > 0 ? S : e, [0, t * 0.35, s]); }
      vkWire(g, [[-2.3, 0], [-2.55, -0.5], [-2.5, -0.9]], 0.07, red); for (const z of [-0.07, 0, 0.07]) vkWire(g, [[-2.5, -0.9, z], [-2.55, -1.9, z * 1.8]], 0.08, red);
    },
    machete: g => {
      vkPlate(g, [[-1.9, 0.18], [-1.9, -0.32], [-1.5, -0.22], [1.6, -0.2], [1.7, 0.2]], 0.16, wd, 0.06); for (const x of [-1.2, 0, 1.1]) g.ico(x, 0, 0.13, 0.09, gold); vkBar(g, 1.6, 1.85, -0.32, 0.3, 0.2, st, 0.05); const S = [0.7, 0.72, 0.76], e = [0.86, 0.88, 0.9], T = [[1.8, 0.24], [5.4, 0.32], [7.9, 0.46], [9.1, 0.34]], B = [[1.8, -0.2], [5.4, -0.44], [7.9, -0.5], [9.1, 0.34]], M = [[1.8, -0.02], [5.4, -0.16], [7.9, -0.14], [9.1, 0.34]];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.quad([...T[i], s * 0.05], [...T[i + 1], s * 0.04], [...M[i + 1], s * 0.04], [...M[i], s * 0.05], [0, 0.05, s], S); g.quad([...M[i], s * 0.05], [...M[i + 1], s * 0.04], [...B[i + 1], 0], [...B[i], 0], [0, -0.3, s], e); } for (let i = 0; i < 3; i++) g.quad([...T[i], -0.05], [...T[i + 1], -0.04], [...T[i + 1], 0.04], [...T[i], 0.05], [0, 1, 0], S);
    },
    bat: g => { vkTurn(g, [[-1.75, 0], [-1.75, 0.3], [-1.6, 0.38], [-1.45, 0.3], [-1.4, 0.19, [0.13, 0.12, 0.12]], [2.2, 0.21], [2.2, 0.2], [6.2, 0.38], [7.6, 0.48], [10.4, 0.5], [10.9, 0.42], [11.05, 0.2], [11.05, 0]], 0, 0, wl, 12); for (let k = 0; k < 9; k++) vkTurn(g, [[-1.25 + k * 0.38, 0.215], [-1.15 + k * 0.38, 0.225], [-1.05 + k * 0.38, 0.215]], 0, 0, [0.22, 0.2, 0.2], 10); },
    pipe: g => { vkTurn(g, [[-1.8, 0.2, hole], [-1.8, 0.3, red], [1.6, 0.31], [1.6, 0.28, st], [6.8, 0.28, rust], [8.1, 0.285, st], [11, 0.28], [11, 0.4, bl], [12.1, 0.4], [12.1, 0.24, hole], [11.8, 0]], 0, 0, st, 10); },
    axe: g => { vkTurn(g, [[-1.9, 0], [-1.9, 0.3], [-1.5, 0.32], [-0.9, 0.24], [8, 0.23], [9.8, 0.25], [9.8, 0]], 0, 0, wl, 10); vkPlate(g, [[8, 0.75], [9.4, 0.75], [9.45, -0.5], [8, -0.5]], 0.32, bl, 0.08); for (const s of [-1, 1]) { g.quad([8, -0.5, s * 0.3], [9.45, -0.5, s * 0.3], [10, -1.8, s * 0.1], [7.5, -1.8, s * 0.1], [0, -0.1, s], bl); g.quad([7.5, -1.8, s * 0.1], [10, -1.8, s * 0.1], [10.3, -2.5, 0], [7.2, -2.5, 0], [0, -0.3, s], br); g.tri([9.45, -0.5, s * 0.3], [10, -1.8, 0.1 * s], [9.9, -1.5, 0], bl, [1, 0, s * 0.3]); } for (const [a, b] of [[8, 7.5], [9.45, 10]]) g.quad([a, -0.5, -0.3], [a, -0.5, 0.3], [b, -1.8, 0.1], [b, -1.8, -0.1], [a < 9 ? -1 : 1, 0.2, 0], bl); },
    hammer: g => { vkTurn(g, [[-1.9, 0], [-1.9, 0.28], [-1.4, 0.3], [-0.8, 0.24], [9.6, 0.26], [11.3, 0.27], [11.3, 0]], 0, 0, wl, 10); vkPlate(g, [[9.9, -1.5], [11, -1.5], [11.1, -1.1], [11, 0], [11.1, 1.1], [11, 1.5], [9.9, 1.5], [9.8, 1.1], [9.9, 0], [9.8, -1.1]], 0.55, bl, 0.16); for (const s of [-1, 1]) vkPlate(g, [[9.95, s * 1.5], [10.95, s * 1.5], [10.9, s * 1.62], [10, s * 1.62]], 0.48, br, 0.06); },
    nunchaku: g => { const wdk = [0.3, 0.1, 0.07]; vkTurn(g, [[-1.9, 0], [-1.9, 0.2], [-1.75, 0.24], [2.3, 0.22, gold], [2.7, 0.22, gold], [2.7, 0]], 0, 0, wdk, 8); { const f = t => [2.68 + t * 1.76, -0.4 * t - Math.sin(t * Math.PI) * 0.28, 0]; for (let k = 0; k < 8; k++) { const a = f(k / 8), b = f((k + 1.15) / 8); if (k & 1) sBeam(g, a, b, 0.13, br); else for (const z of [-0.07, 0.07]) sBeam(g, [a[0], a[1], z], [b[0], b[1], z], 0.055, br); } } vkTurn(g, [[4.4, 0], [4.4, 0.22, gold], [4.8, 0.22], [8.8, 0.24], [9, 0.2], [9, 0]], -0.4, 0, wdk, 8); },
    pan: g => { const c = [0.11, 0.11, 0.12], d = [0.2, 0.2, 0.22], n = 20, X = 5, R = 2; vkBar(g, -1.8, 3.1, -0.13, 0.13, 0.17, c, 0.07); g.ico(-1.55, 0, 0, 0.2, st); const Q = (t, r, z) => [X + Math.cos(t) * r, Math.sin(t) * r, z]; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, m = (a + b) / 2, N = [Math.cos(m), Math.sin(m), 0]; g.tri(Q(0, 0, -0.2), Q(b, 1.65, -0.2), Q(a, 1.65, -0.2), c, [0, 0, -1]); g.tri(Q(0, 0, -0.1), Q(a, 1.65, -0.1), Q(b, 1.65, -0.1), d, [0, 0, 1]); g.quad(Q(a, 1.65, -0.2), Q(b, 1.65, -0.2), Q(b, R, 0.45), Q(a, R, 0.45), [N[0], N[1], -0.4], c); g.quad(Q(b, 1.65, -0.1), Q(a, 1.65, -0.1), Q(a, R - 0.08, 0.45), Q(b, R - 0.08, 0.45), [-N[0], -N[1], 0.5], d); g.quad(Q(a, R, 0.45), Q(b, R, 0.45), Q(b, R - 0.08, 0.45), Q(a, R - 0.08, 0.45), [0, 0, 1], st); } },
    dieucay: g => { const P = [[-1.8, 0.28, hole], [-1.8, 0.38]], nd = bam.map(v => v * 0.68); for (const x of [0.6, 3, 5.4, 7.8]) P.push([x, 0.37], [x + 0.03, 0.42, nd], [x + 0.13, 0.42, nd], [x + 0.16, 0.38]); P.push([8.3, 0.38], [8.3, 0.28, hole], [8.1, 0]); vkTurn(g, P, 0, 0, bam, 12); vkWire(g, [[1.5, 0.3], [1.8, 0.85]], 0.24, wd); vkTurn(g, [[1.6, 0], [1.6, 0.2], [2.1, 0.22], [2.1, 0]], 0.95, 0, wd, 8); vkTurn(g, [[4.3, 0.39], [4.35, 0.4], [4.9, 0.4], [4.95, 0.39]], 0, 0, red, 12); },
    // ---------- to throw (1 = 6.6 cm) ----------
    bottle: g => { const gl = [0.16, 0.4, 0.2], lb = [0.87, 0.8, 0.6]; vkTurn(g, [[-0.6, 0], [-0.6, 0.2, gold], [-0.4, 0.21, gl], [-0.36, 0.18], [0.8, 0.2], [1.5, 0.46], [1.7, 0.49], [1.9, 0.495, lb], [2.9, 0.495, gl], [3.35, 0.48], [3.4, 0.4], [3.4, 0]], 0, 0, gl, 12); },
    grenade: g => { vkTurn(g, [[-0.55, 0], [-0.5, 0.25], [-0.2, 0.47], [0.2, 0.52], [0.6, 0.45], [0.85, 0.22], [0.9, 0.2, st], [1.25, 0.18], [1.25, 0]], 0, 0, ol, 10); for (const x of [-0.12, 0.2, 0.52]) vkTurn(g, [[x, 0.49 - Math.abs(x - 0.2) * 0.12], [x + 0.03, 0.44], [x + 0.08, 0.49 - Math.abs(x - 0.2) * 0.12]], 0, 0, ol.map(v => v * 0.55), 10); vkWire(g, [[1.2, 0.2], [0.95, 0.5], [0.1, 0.62], [-0.4, 0.45]], 0.1, st); vkWire(g, [[1.1, 0.15, 0.15], [1.35, 0.15, 0.4], [1.1, 0.15, 0.6], [0.9, 0.15, 0.4], [1.1, 0.15, 0.15]], 0.05, br); },
    molotov: g => { const gl = [0.4, 0.27, 0.1]; vkTurn(g, [[-1.9, 0], [-1.9, 0.42], [-1.8, 0.5], [0.3, 0.5], [0.6, 0.46], [1.2, 0.2], [2.1, 0.18], [2.1, 0.2], [2.2, 0.2], [2.2, 0]], 0, 0, gl, 12); vkTurn(g, [[-1.3, 0.505], [-0.1, 0.505]], 0, 0, [0.85, 0.82, 0.7], 12); vkWire(g, [[2.1, 0], [2.6, 0.14], [3.1, -0.1]], 0.26, [0.85, 0.8, 0.7]); g.ico(3.25, -0.12, 0, 0.2, [1, 0.6, 0.15], 1.5); },
    smoke: g => { vkTurn(g, [[-1.05, 0], [-1, 0.42], [0.9, 0.42], [1, 0.36], [1.05, 0.2, st], [1.4, 0.18], [1.4, 0]], 0, 0, [0.45, 0.48, 0.44], 12); vkTurn(g, [[-0.3, 0.425], [0.2, 0.425]], 0, 0, [0.24, 0.5, 0.75], 12); vkWire(g, [[1.35, 0.2], [1.1, 0.5], [-0.3, 0.5]], 0.1, st); },
    dart: g => { vkTurn(g, [[-0.9, 0], [-0.9, 0.09], [0.5, 0.1], [0.5, 0.13, st], [1.1, 0.12, br], [2, 0]], 0, 0, bl, 8); for (const a of [0, TAU / 4]) { const y = Math.sin(a) * 0.36, z = Math.cos(a) * 0.36; for (const s of [-1, 1]) for (const f of [-1, 1]) g.tri([-0.3, 0, 0], [-1.1, s * y, s * z], [-0.9, 0, 0], red, [0, f * Math.cos(a), -f * Math.sin(a)]); } },
    dep: g => { const c = [0.9, 0.82, 0.6], d = [0.68, 0.58, 0.36], O = [[-2.1, 0], [-1.9, 0.5], [-1.2, 0.66], [0, 0.56], [1.2, 0.74], [1.9, 0.62], [2.2, 0.2], [2.2, -0.2], [1.9, -0.6], [1.2, -0.7], [0, -0.56], [-1.2, -0.66], [-1.9, -0.5]], q = new Geo(); vkPlate(q, O, 0.16, c, 0.05); for (let k = 0; k < 9; k++) for (const z of [-0.36, 0, 0.36]) q.box(-1.6 + k * 0.38, z - 0.07, 0.15, -1.45 + k * 0.38, z + 0.07, 0.17, d);
      // the sole lies flat: the plate is turned from x-y to x-z
      const I = q.I; for (let i = 0; i < q.ic; i += 3) { const V = [0, 1, 2].map(k => I[i + k]), p = V.map(v => [q.P[v * 3], q.P[v * 3 + 2], -q.P[v * 3 + 1]]), n = [q.N[V[0] * 4], q.N[V[0] * 4 + 2], -q.N[V[0] * 4 + 1]], cc = [0, 1, 2].map(k => q.C[V[0] * 4 + k] / 255); g.tri(p[0], p[1], p[2], cc, n); }
      for (let k = 0; k < 8; k++) { const f = t => [0.5 + 0.35 * Math.sin(t), 0.12 + Math.sin(t) * 0.75, -Math.cos(t) * 0.68], a = f(k / 8 * Math.PI), b = f((k + 1) / 8 * Math.PI), w = 0.5, n = [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; g.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], n, c); g.quad([a[0] - w, a[1] - 0.05, a[2]], [a[0] + w, a[1] - 0.05, a[2]], [b[0] + w, b[1] - 0.05, b[2]], [b[0] - w, b[1] - 0.05, b[2]], n.map(v => -v), d); } },
    // ---------- long poles (1 = 10 cm; x 0 = the rear hand) ----------
    spear: g => { vkTurn(g, [[-7.4, 0], [-7.3, 0.12, st], [-6.9, 0.17, st], [-6.9, 0.155], [12.2, 0.145], [12.2, 0.2, br], [13.1, 0.16], [13.1, 0]], 0, 0, wd, 8); for (let k = 0; k < 10; k++) { const a = k * 0.63; sBeam(g, [12.1, Math.sin(a) * 0.14, Math.cos(a) * 0.14], [11.2 - (k % 3) * 0.12, Math.sin(a) * 0.42 - 0.14, Math.cos(a) * 0.42], 0.09, red); } const S = [0.8, 0.82, 0.86], e = [0.64, 0.67, 0.72], O = [[13, 0.08], [13.4, 0.3], [14.2, 0.24], [15.5, 0]]; for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i < 3; i++) g.quad([O[i][0], 0, s * 0.07], [O[i + 1][0], 0, i === 2 ? 0 : s * 0.06], [O[i + 1][0], t * O[i + 1][1], 0], [O[i][0], t * O[i][1], 0], [0, t * 0.3, s], t > 0 ? S : e); },
    pigknife: g => { const nd = bam.map(v => v * 0.66), P = [[-8.4, 0], [-8.4, 0.19]]; for (let x = -7; x < 12.8; x += 2.6) P.push([x, 0.18], [x + 0.03, 0.22, nd], [x + 0.13, 0.22, nd], [x + 0.16, 0.18]); P.push([13.4, 0.18], [13.4, 0]); vkTurn(g, P, 0, 0, bam, 8); for (let k = 0; k < 7; k++) vkTurn(g, [[12 + k * 0.17, 0.2], [12.05 + k * 0.17, 0.24], [12.1 + k * 0.17, 0.2]], 0, 0, st, 8); vkBar(g, 12, 13.8, -0.13, 0.13, 0.06, [0.2, 0.15, 0.12], 0.02, 0.17);
      const S = [0.66, 0.68, 0.72], e = [0.86, 0.88, 0.9], T = [[13.4, 0.16], [16, 0.26], [17.6, 0.62]], B = [[13.4, -0.2], [16, -0.66], [17.6, 0.62]], M = [[13.4, -0.04], [16, -0.3], [17.6, 0.62]]; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { g.quad([...T[i], s * 0.05], [...T[i + 1], s * 0.03], [...M[i + 1], s * 0.03], [...M[i], s * 0.05], [0, 0.05, s], S); g.quad([...M[i], s * 0.05], [...M[i + 1], s * 0.03], [...B[i + 1], 0], [...B[i], 0], [0, -0.3, s], e); } for (let i = 0; i < 2; i++) g.quad([...T[i], -0.05], [...T[i + 1], -0.03], [...T[i + 1], 0.03], [...T[i], 0.05], [0, 1, 0], S); },
  };
})());
// where the palm of the right hand is, the fore-end for the left hand (long guns)
Object.assign(VK_GRIP, { pistol: [-0.12, -1], revolver: [-0.14, -1], autopis: [-0.12, -1.1], taser: [-0.12, -1], sawed: [-1.75, -0.75], smg: [-0.12, -1.4], shotgun: [-2.3, -0.3], rifle: [-2.4, -0.45], assault: [-0.75, -1.35], lmg: [-0.75, -1.45], sniper: [-1.6, -1.05], crossbow: [-1.3, -1.05], flamer: [-0.62, -1.35], launcher: [-0.62, -1.25], rocket: [-0.22, -0.4], phaohoa: [0.08, -1.3] });
const VK_FORE = { smg: [4.9, -0.4], shotgun: [5.6, -0.48], rifle: [5.4, -0.44], assault: [5, -0.44], lmg: [6.1, -0.38], sniper: [4.4, -0.44], crossbow: [4.4, -0.38], flamer: [6.05, -0.75, 1], launcher: [5.45, -0.65, 1], rocket: [4.25, 0, 1], phaohoa: [5.05, -0.95, 1] };   // [x, y, an upright grip]
/* ---------- the hands ---------- */
const _vkA = new Float32Array(12), _vkB = new Float32Array(12), _vk9 = new Float32Array(9);
// the gun in the right hand: where a point of its drawing is, in body metres (x left, y up, z ahead)
function vkGunPt(gun, p) { rigOut(_vkA, RB['hand.R'], 0); m34mul(_vkB, _vkA, RIGC.gun[gun]); const q = m34pt(_vkB, [p[0], p[1], 0]), k = 1 / RIG.scale; return [-q[2] * k, q[1] * k, q[0] * k]; }
// turn the right hand so that the gun points along (x left, y up, z ahead), w how much
function vkTurnTo(gun, x, y, z, w) {
  const a = vkGunPt(gun, [0, 0]), b = vkGunPt(gun, [10, 0]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], cx = uy * z - uz * y, cy = uz * x - ux * z, cz = ux * y - uy * x, l = Math.hypot(cx, cy, cz), d = ux * x + uy * y + uz * z; if (l < 1e-6) return;
  const H = RG[RB['hand.R']]; rpTurnBones([RB['hand.R']], H[3], H[7], H[11], cx / l, cy / l, cz / l, Math.atan2(l, d) * w);
}
// how far a hand is turned about its own forearm; vkTwist: the forearm follows by half of what changed since t0
function vkTw(s) {
  const E = RG[RB['forearm.' + s]], H = RG[RB['hand.' + s]]; let x = H[3] - E[3], y = H[7] - E[7], z = H[11] - E[11]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  const p = G => { const d = G[0] * x + G[4] * y + G[8] * z; return [G[0] - x * d, G[4] - y * d, G[8] - z * d]; }, e = p(E), h = p(H); return Math.atan2((e[1] * h[2] - e[2] * h[1]) * x + (e[2] * h[0] - e[0] * h[2]) * y + (e[0] * h[1] - e[1] * h[0]) * z, e[0] * h[0] + e[1] * h[1] + e[2] * h[2]);
}
function vkTwist(s, t0) { const k = RB['forearm.' + s], E = RG[k], H = RG[RB['hand.' + s]], x = H[3] - E[3], y = H[7] - E[7], z = H[11] - E[11], l = Math.hypot(x, y, z) || 1; rpTurnBones([k], E[3], E[7], E[11], x / l, y / l, z / l, clamp(wrapAng(vkTw(s) - t0), -1.8, 1.8) * 0.5); }
function vkSupport(o) {
  const f = VK_FORE[o.gun];
  return o.pump > 0 && o.gun === 'shotgun' ? [f[0]-o.pump, f[1]] : f;
}
// Bring a sidearm out of its low carry. Solve the support hand from the actual
// right wrist after kickback, so the palms stay together while moving.
function vkSidearm(st, o, lo) {
  const h = RG[RB.hips], r = RG[RB['hand.R']], g = o.gun;
  const t = vkTw('R'), up = 1-lo, run = gaitRun(st.v)*st.m;
  const draw = (1-smooth01(G.t-st.drawAt, 0.03, GAME_CONFIG.hold.draw))*lo;
  const elbow = Math.sin(Math.PI*draw), sway = REDUCED_MOTION ? 0 : Math.sin(st.gp||0)*st.m;
  const carry = lo*(1-0.6*run*(1-draw));
  if (carry>0.01) {
    rpReach('R', h[3]-0.19-0.065*elbow, h[7]+0.115+0.075*run-0.15*draw+0.018*sway,
      h[11]+0.20-0.19*draw, -1, -0.2, -0.75, carry);
    vkTurnTo(g, -0.11, -1.1-2.2*draw, 0.84+0.18*sway, carry);
  }
  const brace = smooth01(up,0.16,0.96);
  if (brace>0 && !o.re) {
    // Tuck the elbows a little on the kick, bring the palms back together.
    const kick=clamp(o.kb||0,0,1), lift=g==='revolver'?0.185:0.128;
    rpReach('R',r[3]-0.006*kick,r[7]+0.018*kick,r[11]-0.041*kick,-1,-0.83,-0.14,brace*kick);
    vkTurnTo(g, 0, kick*lift, 1, brace);
    rpReach('L', r[3]+0.073, r[7]-0.031, r[11]-0.012, 0.7, -1, -0.22, brace);
    rpHandTo('L', -0.46, 0.23, 0.9, -0.92, 0.35, -0.42, brace*0.72);
  }
  vkTwist('R', t);
}
// Repeated short stroke for each shell. The hand returns to the same place
// at both ends of the cycle, including a partially filled tube.
function vkShell(o) {
  const p = clamp((o.re-0.2)/0.45,0,1), h = RG[RB.hips];
  const out = smooth01(p,0,0.37)*(1-smooth01(p,0.39,0.94));
  rpReach('R', -0.14, h[7]+0.28, 0.215, -1,-0.3,-0.65,1);
  vkTurnTo(o.gun,0.52,0.22,0.83,1);
  const at = vkGunPt(o.gun,[0.9,-0.64]);
  rpReach('L', at[0]+0.07+0.19*out, at[1]-0.06-0.23*out, at[2]-0.05-0.2*out, 0.72,-1,-0.25,1);
  rpHandTo('L',-0.5,0.43,0.7,0.2,1,0,0.86);
}
// One hand still controls the weapon transform. The opposite palm is
// solved from that final grip after the recoil and stride have been applied.
function vkLongPose(st,o,lo) {
  const cfg=GAME_CONFIG.hold, g=o.gun, moving=(st.m||0), run=gaitRun(st.v)*moving;
  const phase=st.gp || st.ph || 0, kick=clamp(o.kb||0,0,1);
  const settle=o.fp || o.re>0 ? 0 : (1-smooth01(G.t-(st.drawAt??G.t),0,cfg.draw))*lo;
  const sw=o.fp || REDUCED_MOTION ? 0 : Math.sin(phase)*moving;
  const profile=cfg[g] || cfg.rifle;
  const up=1-lo, stock=profile[0], recoil=profile[1]*kick;
  const pitch=profile[2], tuck=profile[3];
  const U=RG[RB['upper_arm.R']], hp=RG[RB.hips], H=RG[RB['hand.R']];
  const x=U[3]+0.05, y=U[7]+(g==='rocket'?0.03:-0.085), z=U[11]+stock-recoil;
  const length=clamp((VK_FORE[g][0]-VK_GRIP[g][0])*0.25-1.2,0,1)*(1-run);
  const bx=-0.155-length*0.02-0.075*settle+sw*0.011;
  const by=hp[7]+0.17+run*0.06+sw*0.015+length*0.14-0.10*settle+tuck;
  const bz=0.17+run*0.03-length*0.06-0.07*settle;
  for(let i=0;i<9;i++) _vk9[i]=H[(i/3|0)*4+i%3];
  rpReach('R',lerp(bx,x,up),lerp(by,y,up),lerp(bz,z,up),-1+up*0.15,-0.2-up*0.7,-0.75+up*0.5,1);
  for(let i=0;i<9;i++) H[(i/3|0)*4+i%3]+=(_vk9[i]-H[(i/3|0)*4+i%3])*up;
  vkOrtho(H);
  vkTurnTo(g,lo*(0.5+run*0.35+length*0.2+sw*0.04),
    lerp(pitch+run*0.92+length*0.16-settle*0.33,recoil*1.55,up),
    lerp(0.62-run*0.2+length*0.04,1,up),1);
}
// The edge stays outside the thigh while walking. A bent elbow brings it
// back in front of the torso on guard; the attack clip owns the entire swing.
function vkCarryBlade(st,o,dt) {
  if (o.fp || o.swing>0 || o.held || o.air) return;
  const h=RG[RB.hips], moving=st.m||0;
  const guard=o.rdy || o.vo && o.vo.g>0.1;
  st.readyBlade=lerp(st.readyBlade||0,+!!guard,1-Math.exp(-dt/GAME_CONFIG.hold.grip));
  const brace=st.readyBlade, heavy=o.blade==='hammer' || o.blade==='axe';
  const swing=REDUCED_MOTION ? 0 : Math.sin(st.gp||0)*moving;
  const compact=o.blade==='machete' || o.blade==='knife';
  const x=lerp(-0.282,-0.186,brace), y=h[7]+0.04+0.025*swing+0.2*brace;
  const z=lerp(0.12+(compact?0.04:0)+swing*0.09,0.36,brace);
  rpReach('R',x,y-(heavy?0.035:0),z,-1,-0.65,-0.6,0.7);
  if (brace>0.01) rpReach('L',0.19,h[7]+0.32,0.28,0.83,-1,-0.4,brace*0.68);
}
function vkGunHands(st,o,lo) {
  if (!VK_FORE[o.gun]) return;
  const t=vkTw('R');
  st.lg=o.fp?0:1-lo;
  vkLongPose(st,o,lo);
  vkTwist('R',t);
  // Keep the fore-end in hand through both boundaries of a magazine change.
  const reload=o.re||0;
  const support=1-smooth01(reload,0,0.14)*(1-smooth01(reload,0.88,1));
  if (support>0) {
    rigOut(_vkA,RB['hand.R'],0);
    vkLeftHand(m34mul(_vkB,_vkA,RIGC.gun[o.gun]),vkSupport(o),support,o.fp ? 0.34 : GAME_CONFIG.hold.shoulder);
  }
}
// the left hand under the fore-end (or round its upright grip: F[2]). M: the gun's matrix (ahead, up, right); far: seen through the player's
// own eyes there is extra allowance for the shoulder to follow a distant fore-end
function vkLeftHand(M, F, w, far) {
  const k = 1 / RIG.scale, q = m34pt(M, [F[0], F[1], 0]), ax = c => { const l = Math.hypot(M[c], M[4 + c], M[8 + c]) || 1; return [-M[8 + c] / l, M[4 + c] / l, M[c] / l]; }, X = ax(0), Y = ax(1), Z = ax(2), mix = (a, b, c) => { const v = [0, 1, 2].map(i => X[i] * a + Y[i] * b + Z[i] * c), l = Math.hypot(...v); return v.map(n => n / l); };
  const D = F[2] ? mix(0.8, 0.1, 0.5) : mix(0.62, 0.22, 0.62), n0 = F[2] ? mix(-0.45, 0, 0.9) : mix(0, 1, 0), d = D[0] * n0[0] + D[1] * n0[1] + D[2] * n0[2], N = n0.map((v, i) => v - D[i] * d), l = Math.hypot(...N), t = vkTw('L'), H = RG[RB['hand.L']], S = RG[RB['upper_arm.L']]; for (let i = 0; i < 3; i++) N[i] /= l;
  const p = [-q[2] * k, q[1] * k, q[0] * k].map((v, i) => v - D[i] * 0.088 - N[i] * 0.026);
  if (far) { const v = p.map((c, i) => c - S[i * 4 + 3]), n = Math.hypot(...v), E = RG[RB['forearm.L']], m = (Math.hypot(E[3] - S[3], E[7] - S[7], E[11] - S[11]) + Math.hypot(H[3] - E[3], H[7] - E[7], H[11] - E[11])) * 0.97, u = w*clamp(n-m,0,Math.min(0.34,far))/(n||1); if (u > 0) for (const b of ['shoulder.L', 'upper_arm.L', 'forearm.L', 'hand.L']) { const B = RG[RB[b]]; for (let i = 0; i < 3; i++) B[i * 4 + 3] += v[i] * u; } }
  rpReach('L', p[0], p[1], p[2], 0.7, -1, -0.1, w);
  const C = [N, D, [N[1] * D[2] - N[2] * D[1], N[2] * D[0] - N[0] * D[2], N[0] * D[1] - N[1] * D[0]]]; for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) H[i * 4 + c] += (C[c][i] - H[i * 4 + c]) * w; vkOrtho(H); vkTwist('L', t);
}
// a thing to hit with or to throw, seen through the player's own eyes: u ahead of the eye.. the hand (ahead, up, right in game units) and the way
// the blade points (up, to the left), at rest and through the stroke (sw 1 .. 0)
const VK_FPK = [[0, 4.7, -2.25, 1.75, 0.82, 0.22], [0.22, 3.6, -0.5, 2.7, 1.35, -0.5], [0.52, 5.5, -1.2, 0.1, 0.2, 0.5], [0.8, 4.5, -2.5, -2.3, -0.35, 1.2], [1, 4.7, -2.25, 1.75, 0.82, 0.22]];
function vkFpHold(sw, mv) {
  if (mv && sw > 0) return dvFp(mv, sw, VK_FPK[0]);   // 6zzs3-donvukhi.js
  const u = sw > 0 ? 1 - Math.min(1, sw) : 0;
  let i = 0;
  while (i < 3 && u > VK_FPK[i + 1][0]) i++;
  const a = VK_FPK[i], b = VK_FPK[i + 1];
  const t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1), k = t * t * (3 - 2 * t);
  const pose = a.map((v, j) => v + (b[j] - v) * k);
  return pose;
}
function vkOrtho(H) {   // blended turns: back to a clean rotation (with the size it had)
  const n = (a, b, c) => { const l = Math.hypot(H[a], H[b], H[c]) || 1; H[a] /= l; H[b] /= l; H[c] /= l; }; n(0, 4, 8); const d = H[0] * H[1] + H[4] * H[5] + H[8] * H[9]; H[1] -= H[0] * d; H[5] -= H[4] * d; H[9] -= H[8] * d; n(1, 5, 9); H[2] = H[4] * H[9] - H[8] * H[5]; H[6] = H[8] * H[1] - H[0] * H[9]; H[10] = H[0] * H[5] - H[4] * H[1];
}
// a spear: upright beside the body when at ease, trailed forward when walking, in both hands in a fight
const vkPoleUp = (st, o) => !!o.fp || o.swing > 0 || !!o.rdy || (st.pk || 0) > 0.5;
function vkPole(st, L, o) {
  const dt = L.dt || 0.016, on = o.fp || o.swing > 0 || o.rdy ? 1 : 0; st.pk = clamp((st.pk || 0) + (on ? dt * 5 : -dt * 1.6), 0, 1); const k = st.pk * st.pk * (3 - 2 * st.pk), hy = RG[RB.hips][7] + (o.fp ? 0.12 : 0), m = o.fp ? 0 : st.m || 0, th = o.swing > 0 ? Math.sin(Math.min(1, o.swing) * Math.PI) : 0;
  // the right wrist and the way the pole points: at ease / walking, and in a fight (from the hip, pushed forward through the left hand)
  const trail=REDUCED_MOTION ? 0 : Math.sin(st.gp||0)*m*(1-k);
  const Q=o.mv && o.swing>0 ? dvPose(o.mv,1-clamp(o.swing,0,1),true) : null, ny=RG[RB.neck][7];   // the weapon's own blow (6zzs3-donvukhi.js)
  if (Q && o.fp) { Q.H[1]=Math.max(Q.H[1],-0.33); Q.D[1]=Math.max(Q.D[1],-0.04); }   // a low blow stays in sight of the player's own eyes
  const mix = (a, b) => a + (b - a) * k, A = [-0.33, hy + 0.34 - m * 0.3 + 0.028*trail, 0.13 + m * 0.02 + 0.035*trail], B = [-0.21 + th * 0.03, hy + 0.1 + th * 0.08, -0.06 + th * 0.2], W = [0, 1, 2].map(i => mix(A[i], Q ? B[i] + ((i === 1 ? ny : 0) + Q.H[i] - B[i]) * Q.w : B[i])), d0 = [0.04 * (1 - m), 1 - m * 0.72, 0.05 + m * 0.95], d1 = [0.1, 0.15 - th * 0.07, 1], D = [0, 1, 2].map(i => mix(d0[i], Q ? d1[i] + (Q.D[i] - d1[i]) * Q.w : d1[i])), l = Math.hypot(...D); for (let i = 0; i < 3; i++) D[i] /= l;
  st.pd = [D[0], D[1], D[2], mix((1 - m) * -Math.max(0, W[1] * RIG.scale - 7.6), 0)]; if (!L.near) return;
  rpReach('R', W[0], W[1], W[2], -1, -0.35 - k * 0.3, -0.5, 1); st.gR = Math.max(st.gR || 0, 0.95); if (k < 0.02) return;
  rigOut(_vkA, RB['hand.R'], 0); const p = m34pt(_vkA, RIGC.palmR), s = 1 / RIG.scale, S = RG[RB['upper_arm.L']], f = Q ? 0.4 + (clamp((0.43 - W[2]) / Math.max(0.35, D[2]), 0.14, 0.34) - 0.4) * Q.w : 0.4 - th * 0.12, v = [-p[2] * s + D[0] * f - S[3], p[1] * s + D[1] * f - S[7], p[0] * s + D[2] * f - S[11]], n = 1 - 0.075 / (Math.hypot(...v) || 1);
  rpReach('L', S[3] + v[0] * n, S[7] + v[1] * n - 0.02, S[11] + v[2] * n, 0.9, -0.8, -0.2, k, 0.7); st.gL = Math.max(st.gL || 0, 0.9 * k);
}
function vkPoleDraw(st, o, yo) {
  rigOut(_BM, RB['hand.R'], yo); const p = m34pt(_BM, RIGC.palmR), d = st.pd || [0, 0.13, 1, 0], x = d[2], y = d[1], z = -d[0], f = d[3];
  partAt(PM.blade[o.blade], p[0] + x * f, p[1] + y * f, p[2] + z * f, Math.atan2(z, x), Math.asin(clamp(y, -1, 1)), 0, WHITE3);
}
