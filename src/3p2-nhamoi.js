/* =====================================================================
   3p2-nhamoi.js: tám kiểu nhà phố Việt dựng bằng code (giai đoạn đồ họa), cùng dạng với bộ nhà 3p-vnhouse.js:
   nhà kính hiện đại, nhà tập thể cũ có chuồng cọp, nhà kiểu Pháp, nhà cấp bốn, khách sạn mini, nhà gạch mộc,
   nhà tân cổ điển, nhà đang xây. Mét, mặt tiền phía -Z, đất y 0, rộng 4,5 m, sâu 10 m. 3n-kitmesh.js xếp chúng vào dãy phố.
   ===================================================================== */
const NM_W = 2.25, NM_D = 5;
const NM_MAT = {};   // our name -> place in KIT.mats
function nmMat(k) {
  if (NM_MAT[k] !== undefined) return NM_MAT[k];
  if (k === 'wall') return (NM_MAT[k] = KIT.mats.findIndex(m => m[0] === 'parede'));   // the house's own colour
  const c = { white_frame: [0.93, 0.92, 0.88], glass: [0.3, 0.4, 0.5], metal: [0.17, 0.18, 0.2], steel: [0.62, 0.64, 0.66], rust_metal: [0.45, 0.3, 0.2], shutter: [0.55, 0.57, 0.6], wood: [0.45, 0.29, 0.16], tijolo: [0.6, 0.34, 0.24], concreto: [0.6, 0.59, 0.56],
    telha: [0.62, 0.27, 0.18], folha: [0.2, 0.42, 0.14], amarelo: [0.88, 0.7, 0.34], stone: [0.5, 0.49, 0.47], net: [0.1, 0.42, 0.24], green_wood: [0.13, 0.33, 0.25], gold_metal: [0.75, 0.58, 0.26], red: [0.72, 0.1, 0.08], blue: [0.1, 0.28, 0.6], tin_metal: [0.35, 0.47, 0.58], light: [1, 0.86, 0.6], mail: [0.85, 0.86, 0.84] }[k];
  KIT.mats.push(['nm_' + k, c[0], c[1], c[2]]); return (NM_MAT[k] = KIT.mats.length - 1);
}
class NMB {
  constructor() { this.P = []; this.M = []; this.I = []; }
  // corners a-b-c-d in a turn, facing n
  q(a, b, c, d, n, k) {
    const i = this.P.length / 3, m = nmMat(k), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    this.P.push(...a, ...b, ...c, ...d); this.M.push(m, m, m, m); if (s > 0) this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); else this.I.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }
  // a box; no: letters of the sides to leave out (l r b t f k = left right bottom top front back)
  box(x0, y0, z0, x1, y1, z1, k, no = 'b') {
    const h = c => !no.includes(c);
    if (h('f')) this.q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], k); if (h('k')) this.q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], k);
    if (h('l')) this.q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], k); if (h('r')) this.q([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], k);
    if (h('t')) this.q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], k); if (h('b')) this.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], k);
  }
  pane(x0, y0, x1, y1, z, k = 'glass') { this.q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, -1], k); }
  // a front window: the pane a little in, a frame round it, a sill
  win(x0, y0, x1, y1, z, fr = 'white_frame', shut) {
    this.pane(x0, y0, x1, y1, z - 0.02); const t = 0.07, o = z - 0.1;
    this.box(x0 - t, y0 - t, o, x0, y1 + t, z, fr); this.box(x1, y0 - t, o, x1 + t, y1 + t, z, fr); this.box(x0, y1, o, x1, y1 + t, z, fr, ''); this.box(x0 - t * 2, y0 - t * 1.6, o - 0.08, x1 + t * 2, y0, z, fr, '');
    if (shut) { const w = (x1 - x0) * 0.5; this.box(x0 - t - w, y0, z - 0.07, x0 - t, y1, z - 0.01, shut); this.box(x1 + t, y0, z - 0.07, x1 + t + w, y1, z - 0.01, shut); }
  }
  rail(x0, x1, y, z, k, step = 0.16, h = 0.95) { this.box(x0, y + h, z - 0.03, x1, y + h + 0.06, z + 0.03, k, ''); this.box(x0, y + 0.08, z - 0.02, x1, y + 0.12, z + 0.02, k, ''); for (let x = x0 + step / 2; x < x1; x += step) this.box(x - 0.012, y + 0.1, z - 0.012, x + 0.012, y + h, z + 0.012, k, 'bt'); }
  plant(x, y, z, s = 0.3) { this.box(x - s * 0.55, y, z - s * 0.55, x + s * 0.55, y + s * 0.8, z + s * 0.55, 'telha'); for (let i = 0; i < 7; i++) { const a = i * 0.9, c = Math.cos(a), d = Math.sin(a), r = s * (1 + (i % 3) * 0.35), h = y + s * (1.5 + (i % 2) * 0.8); this.q([x - d * 0.07, y + s * 0.8, z + c * 0.07], [x + d * 0.07, y + s * 0.8, z - c * 0.07], [x + c * r + d * 0.12, h, z + d * r - c * 0.12], [x + c * r - d * 0.12, h, z + d * r + c * 0.12], [0, 1, 0], 'folha'); } }
  ac(x, y, z) { this.box(x, y, z - 0.35, x + 0.8, y + 0.55, z, 'mail', ''); this.box(x + 0.1, y + 0.06, z - 0.36, x + 0.55, y + 0.49, z - 0.35, 'metal', 'k'); }
  tank(x, y, z) { this.box(x - 0.5, y, z - 0.5, x + 0.5, y + 0.9, z + 0.5, 'metal', ''); const N = 10; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, r = 0.55, y0 = y + 0.9, y1 = y + 2.1, p = (t, h, s = r) => [x + Math.cos(t) * s, h, z + Math.sin(t) * s]; this.q(p(a, y0), p(b, y0), p(b, y1), p(a, y1), [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], 'steel'); this.q(p(a, y1), p(b, y1), [x, y1 + 0.18, z], [x, y1 + 0.18, z], [0, 1, 0], 'steel'); } }
  // two sloping roof halves over x0..x1 (ridge along x), eaves at y
  gable(x0, x1, z0, z1, y, h, k, ends) { const m = (z0 + z1) / 2; this.q([x0, y, z0], [x1, y, z0], [x1, y + h, m], [x0, y + h, m], [0, 1, -0.6], k); this.q([x0, y, z1], [x1, y, z1], [x1, y + h, m], [x0, y + h, m], [0, 1, 0.6], k); if (ends) for (const [x, s] of [[x0 + 0.12, -1], [x1 - 0.12, 1]]) this.q([x, y, z0 + 0.3], [x, y, z1 - 0.3], [x, y + h, m], [x, y + h, m], [s, 0, 0], ends); }
  shutter(x0, x1, h, z) { this.pane(x0, 0.05, x1, h, z, 'shutter'); this.box(x0 - 0.12, 0, z - 0.12, x0, h + 0.1, z, 'metal'); this.box(x1, 0, z - 0.12, x1 + 0.12, h + 0.1, z, 'metal'); this.box(x0 - 0.12, h, z - 0.28, x1 + 0.12, h + 0.38, z, 'metal', ''); }
  done(name) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < this.P.length; i++) { mn[i % 3] = Math.min(mn[i % 3], this.P[i]); mx[i % 3] = Math.max(mx[i % 3], this.P[i]); }
    KIT.models[name] = { nm: 1 }; KITD[name] = { P: new Float32Array(this.P), M: new Uint8Array(this.M), I: new Uint16Array(this.I), mn, mx, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]] }; }
}
// A recessed shop, seen from the pavement through an open serving window.
// The solid counter stays on the collision boundary of the existing lot.
// Interior, pendant lamps and shelves are part of the instanced house mesh.
function nmCounter(b, z, width, coffee) {
  const W = NM_W, x = -1.95, end = x + width, back = z + 1.94;
  const wood = coffee ? 'wood' : 'green_wood', body = coffee ? 'tijolo' : 'wall';
  b.box(-W, 0, z, x, 2.9, back, body, 'bkt');
  b.box(end, 0, z, W, 2.9, back, body, 'bkt');
  b.box(-W, 2.9, z, W, 3.05, back, body, 'kt');
  b.box(x, 0, z, end, 0.94, z + 0.61, wood);
  b.box(x - 0.06, 0.94, z - 0.16, end + 0.06, 1.02, z + 0.72, 'stone', '');
  for (let u = x + 0.07; u < end - 0.07; u += 0.19)
    b.box(u, 0.1, z - 0.055, u + 0.045, 0.92, z, 'gold_metal', 'bkt');
  b.pane(x, 0.1, end, 2.89, back - 0.015, coffee ? 'green_wood' : 'wood');
  b.box(x, 0.9, back - 0.52, end, 1.01, back, 'wood');
  for (const y of [1.44, 1.94]) {
    b.box(x + 0.05, y, back - 0.27, end - 0.05, y + 0.06, back, 'wood', '');
    b.box(x + 0.08, y - 0.035, back - 0.23, end - 0.08, y, back - 0.15, 'light', 't');
    for (let i = 0; i < 9; i++) {
      const u = x + 0.13 + (width - 0.26) * i / 9, v = y + 0.22 + (i % 3) * 0.07;
      b.box(u, y + 0.06, back - 0.2, u + 0.14, v, back - 0.06, ['white_frame', 'amarelo', 'tijolo', 'gold_metal'][i % 4], 'bk');
    }
  }
  for (const u of [x + 0.57, end - 0.57]) {
    b.box(u - 0.012, 2.4, z + 0.57, u + 0.012, 2.9, z + 0.6, 'metal', 'bt');
    b.box(u - 0.15, 2.25, z + 0.43, u + 0.15, 2.42, z + 0.74, 'gold_metal', '');
    b.box(u - 0.13, 2.19, z + 0.45, u + 0.13, 2.25, z + 0.72, 'light', 't');
    b.box(u - 0.06, 1.02, z + 0.14, u + 0.06, 1.17, z + 0.26, 'mail');
  }
  b.box(x + 0.95, 1.02, z + 0.16, x + 1.53, 1.4, z + 0.58, 'steel');
  b.pane(x + 0.97, 1.06, x + 1.51, 1.26, z + 0.15, 'metal');
  b.pane(x + 1.03, 1.29, x + 1.2, 1.33, z + 0.15, 'light');
}

const NM_MAKE = {
  // four floors of glass, slats of wood beside it, glass balconies with plants
  vn_kinh(b) {
    const W = NM_W, z = -NM_D + 0.5, H = 13;
    b.box(-W, 0, z + 1.94, W, 3.05, NM_D, 'wall', 'bt');
    b.box(-W, 3.05, z, W, H, NM_D, 'wall', 'b');
    nmCounter(b, z, 3.15, false); b.pane(1.4, 0.05, 2.1, 2.7, z - 0.02, 'wood');
    for (let f = 1; f < 4; f++) { const y = 0.3 + f * 3.3; b.box(-W, y - 0.3, z - 0.95, W, y, z, 'white_frame', ''); b.win(-1.1, y + 0.05, 2.05, y + 2.6, z, 'metal'); for (let i = 0; i < 6; i++) b.box(-2.15 + i * 0.16, y, z - 0.16, -2.09 + i * 0.16, y + 2.95, z, 'wood'); b.pane(-W, y, W, y + 0.95, z - 0.92, 'glass'); b.box(-W, y + 0.95, z - 0.95, W, y + 1, z - 0.89, 'steel', ''); if (f & 1) b.plant(-1.7, y, z - 0.6, 0.34); else b.plant(1.75, y, z - 0.6, 0.38); }
    b.box(-W, H, z - 0.95, W, H + 0.35, z + 0.2, 'white_frame', ''); b.box(-W, H, z + 0.2, W, H + 0.9, z + 0.35, 'wall'); b.box(-1.2, H, 1, 1.2, H + 2.4, 3.8, 'wall'); b.tank(1.2, H, -1.6); for (let i = 0; i < 4; i++) b.plant(-1.8 + i * 1.1, H + 0.35, z - 0.4, 0.4);
  },
  // an old collective block: five low floors, iron cages hung out over the street, washing, air conditioners
  vn_tapthe(b) {
    const W = NM_W, z = -NM_D + 1.1, H = 16.2; b.box(-W, 0, z, W, H, NM_D, 'amarelo', 'b'); b.shutter(-2, 0.4, 2.7, z - 0.01); b.pane(0.8, 0.05, 1.7, 2.3, z - 0.02, 'green_wood'); b.box(-W, 2.95, z - 1, W, 3.05, z, 'tin_metal', '');
    for (let f = 1; f < 5; f++) {
      const y = f * 3.2; b.box(-W, y - 0.22, z - 0.12, W, y, z, 'concreto', ''); for (const s of [-1, 1]) { const x = s * 1.12, e = (f * 7 + s) % 3; b.win(x - 0.75, y + 0.9, x + 0.75, y + 2.3, z, 'green_wood');
        if (e !== 0) { const d = z - 0.95, x0 = x - 1, x1 = x + 1, y0 = y + 0.05, y1 = y + 2.6; b.box(x0, y0, d, x1, y0 + 0.08, z, 'rust_metal', ''); b.box(x0, y1, d - 0.15, x1, y1 + 0.05, z, 'tin_metal', ''); for (let i = 0; i <= 9; i++) { const q = x0 + i * 0.222; b.box(q - 0.014, y0, d - 0.014, q + 0.014, y1, d + 0.014, 'rust_metal', 'bt'); } for (const h of [0.9, 1.8]) b.box(x0, y0 + h, d - 0.02, x1, y0 + h + 0.03, d + 0.02, 'rust_metal', '');
          for (const q of [x0, x1]) for (let i = 1; i < 4; i++) b.box(q - 0.014, y0, d + i * 0.24 - 0.014, q + 0.014, y1, d + i * 0.24 + 0.014, 'rust_metal', 'bt');
          if (e === 1) for (let i = 0; i < 4; i++) b.box(x0 + 0.2 + i * 0.42, y + 1, d + 0.3, x0 + 0.5 + i * 0.42, y + 1.9, d + 0.32, ['red', 'white_frame', 'blue', 'mail'][i], ''); else b.plant(x, y + 0.13, d + 0.35, 0.3); }
        else b.ac(x - 0.4, y + 0.1, z); }
    }
    b.box(-W, H, z, W, H + 0.7, z + 0.15, 'concreto'); b.tank(-1, H, 0); b.tank(1, H, 1.4); b.gable(-W, W, 1.5, NM_D, H + 1.6, 0.4, 'tin_metal');
  },
  // a two-storey villa of the French years: yellow lime wash, green louvres, a tiled roof, arches below
  vn_phap(b) {
    const W = NM_W, z = -NM_D + 0.9, H = 7.4; b.box(-W, 0, z, W, H, NM_D, 'amarelo', 'b'); for (const y of [0.5, 3.75, 7.1]) b.box(-W - 0.02, y, z - 0.14, W + 0.02, y + 0.16, z, 'white_frame', '');
    b.pane(-0.6, 0.05, 0.6, 2.6, z - 0.03, 'green_wood'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, c = (i + 1) / 6 * Math.PI; b.q([Math.cos(a) * 0.6, 2.6 + Math.sin(a) * 0.55, z - 0.03], [Math.cos(c) * 0.6, 2.6 + Math.sin(c) * 0.55, z - 0.03], [0, 2.6, z - 0.03], [0, 2.6, z - 0.03], [0, 0, -1], 'green_wood'); b.q([Math.cos(a) * 0.62, 2.6 + Math.sin(a) * 0.57, z - 0.09], [Math.cos(c) * 0.62, 2.6 + Math.sin(c) * 0.57, z - 0.09], [Math.cos(c) * 0.78, 2.6 + Math.sin(c) * 0.73, z - 0.09], [Math.cos(a) * 0.78, 2.6 + Math.sin(a) * 0.73, z - 0.09], [0, 0, -1], 'white_frame'); }
    for (const x of [-1.5, 1.5]) { b.win(x - 0.3, 0.95, x + 0.3, 2.7, z, 'white_frame', 'green_wood'); b.win(x - 0.32, 4.7, x + 0.32, 6.5, z, 'white_frame', 'green_wood'); }
    b.box(-0.95, 3.8, z - 0.9, 0.95, 3.95, z, 'white_frame', ''); b.pane(-0.5, 3.95, 0.5, 6.4, z - 0.02, 'glass'); for (const s of [-1, 1]) b.box(s * 0.75 - 0.25, 3.95, z - 0.08, s * 0.75 + 0.25, 6.4, z - 0.01, 'green_wood'); b.rail(-0.95, 0.95, 3.95, z - 0.86, 'metal', 0.13); for (const s of [-1, 1]) b.box(s * 0.8 - 0.07, 3.45, z - 0.7, s * 0.8 + 0.07, 3.8, z, 'white_frame', '');
    b.gable(-W - 0.1, W + 0.1, z - 0.6, NM_D + 0.2, H, 2, 'telha', 'amarelo'); b.box(-W - 0.1, H - 0.12, z - 0.6, W + 0.1, H, z, 'wood', ''); b.plant(-1.5, 0, z - 0.45, 0.4); b.plant(1.5, 0, z - 0.45, 0.45);
  },
  // a one-storey house: tiled or tin roof, a porch, a folding iron gate, a motorbike's worth of clutter
  vn_cap4(b) {
    const W = NM_W, z = -NM_D + 1.6, H = 3.5; b.box(-W, 0, z, W, H, NM_D, 'wall', 'b'); b.pane(-0.75, 0.05, 0.75, 2.35, z - 0.03, 'wood'); b.box(-0.02, 0.05, z - 0.06, 0.02, 2.35, z - 0.03, 'metal'); b.win(-1.95, 1, -1.05, 2.2, z, 'green_wood'); b.win(1.05, 1, 1.95, 2.2, z, 'green_wood');
    b.gable(-W - 0.1, W + 0.1, z - 0.4, NM_D + 0.2, H, 1.7, 'telha', 'wall'); b.q([-W, 2.95, z - 1.5], [W, 2.95, z - 1.5], [W, 3.4, z], [-W, 3.4, z], [0, 1, -0.3], 'tin_metal'); b.q([-W, 2.94, z - 1.5], [W, 2.94, z - 1.5], [W, 3.39, z], [-W, 3.39, z], [0, -1, 0.3], 'tin_metal'); for (const x of [-W + 0.08, W - 0.08]) b.box(x - 0.05, 0, z - 1.45, x + 0.05, 2.95, z - 1.35, 'white_frame', 'bt');
    b.box(-W, 0, z - 1.5, W, 0.15, z, 'telha', 'bk'); for (const x of [-1.8, 1.7, 1.3]) b.plant(x, 0.15, z - 1.1, 0.28); b.box(-1.7, 0.15, z - 0.55, -0.9, 0.6, z - 0.15, 'wood'); b.tank(1.2, H + 0.2, 4);
  },
  // a mini hotel: six floors, a grid of windows, a lit lobby and a canopy, a sign down the side
  vn_khachsan(b) {
    const W = NM_W, z = -NM_D + 0.6, H = 19.6; b.box(-W, 0, z, W, H, NM_D, 'wall', 'b'); b.pane(-2, 0.05, 2, 3, z - 0.02, 'glass'); b.box(-W, 0, z - 0.25, -2, 3.3, z, 'stone'); b.box(2, 0, z - 0.25, W, 3.3, z, 'stone'); b.box(-W, 3.25, z - 1.1, W, 3.6, z, 'gold_metal', ''); for (const x of [-1.2, 0, 1.2]) b.box(x - 0.15, 3.2, z - 0.7, x + 0.15, 3.25, z - 0.4, 'light', 't');
    for (let f = 1; f < 6; f++) { const y = 0.7 + f * 3.15; b.box(-W, y - 0.35, z - 0.12, W, y - 0.15, z, 'white_frame', ''); for (const x of [-1.15, 1.15]) { b.win(x - 0.62, y + 0.35, x + 0.62, y + 2.1, z, 'white_frame'); if ((f + (x > 0)) % 2) b.ac(x - 0.4, y - 0.3, z - 0.1); } }
    b.box(-0.22, 4.2, z - 0.75, 0.22, H - 1.4, z, 'blue', ''); for (let y = 5; y < H - 2; y += 1.5) b.box(-0.24, y, z - 0.65, 0.24, y + 0.9, z - 0.15, 'light', ''); b.box(-W - 0.05, H, z - 0.3, W + 0.05, H + 0.5, z + 0.3, 'white_frame', ''); b.box(-1.3, H, 0.5, 1.3, H + 2.6, 3.6, 'wall'); b.tank(1, H + 2.6, 2); b.tank(-1.2, H, -2);
  },
  // bare brick and breeze blocks, a tree in the front bay: the kind of house cafes like
  vn_gachmoc(b) {
    const W = NM_W, z = -NM_D + 0.9, H = 10;
    b.box(-W, 0, z + 1.94, W, 3.05, NM_D, 'tijolo', 'bt');
    b.box(-W, 3.05, z, W, H, NM_D, 'tijolo', 'b');
    nmCounter(b, z, 2.65, true); b.pane(0.95, 0.05, 1.9, 2.6, z - 0.03, 'wood'); b.box(-W, 2.95, z - 0.9, W, 3.2, z, 'concreto', '');
    const y0 = 3.5; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = -2.05 + c * 0.32, y = y0 + r * 0.32; b.box(x, y, z - 0.75, x + 0.32, y + 0.05, z - 0.6, 'telha', ''); b.box(x, y + 0.05, z - 0.75, x + 0.05, y + 0.32, z - 0.6, 'telha', 'bt'); } b.pane(-2, y0, 0.5, y0 + 2.6, z - 0.02, 'glass'); b.win(1, 3.6, 1.95, 5.8, z, 'metal');
    b.box(-W, 6.5, z - 0.9, W, 6.72, z, 'concreto', ''); b.win(-1.9, 7, 1.9, 9.3, z, 'metal'); b.rail(-W, W, 6.72, z - 0.86, 'metal', 0.2); for (const x of [-1.9, -1, 1.8]) b.plant(x, 6.72, z - 0.5, 0.4); b.plant(1.5, 3.2, z - 0.5, 0.42);
    b.box(-W, H, z - 0.2, W, H + 0.25, z + 0.3, 'concreto', ''); for (let i = 0; i < 5; i++) b.plant(-1.8 + i * 0.9, H + 0.25, z + 0.2, 0.5); b.box(-W, H + 2.3, z + 1, W, H + 2.4, 1, 'wood', ''); for (const x of [-2.1, 2.1]) for (const q of [z + 1.1, 0.9]) b.box(x - 0.05, H, q - 0.05, x + 0.05, H + 2.3, q + 0.05, 'metal', 'bt');
  },
  // the new-rich style: columns two floors high, cornices, stone balusters, gold on the gate, a little pediment
  vn_tancodien(b) {
    const W = NM_W, z = -NM_D + 0.9, H = 13.6; b.box(-W, 0, z, W, H, NM_D, 'white_frame', 'b'); b.box(-W, 0, z - 0.08, W, 0.9, z, 'stone'); b.pane(-1.35, 0.05, 1.35, 2.9, z - 0.1, 'metal'); for (let i = 0; i < 9; i++) b.box(-1.25 + i * 0.3, 0.4, z - 0.14, -1.2 + i * 0.3, 2.6, z - 0.1, 'gold_metal');
    for (let f = 1; f < 4; f++) { const y = 0.3 + f * 3.3, d = z - 0.85; b.box(-W - 0.03, y - 0.32, d, W + 0.03, y - 0.1, z, 'white_frame', ''); b.box(-W - 0.08, y - 0.1, d - 0.08, W + 0.08, y, z, 'white_frame', ''); b.win(-1.3, y + 0.05, -0.12, y + 2.5, z, 'wood'); b.win(0.12, y + 0.05, 1.3, y + 2.5, z, 'wood'); b.box(-1.5, y + 2.62, z - 0.16, 1.5, y + 2.76, z, 'gold_metal', '');
      b.box(-W, y + 0.8, d - 0.06, W, y + 0.95, d + 0.12, 'white_frame', ''); for (let i = 0; i < 13; i++) { const x = -2.05 + i * 0.342; b.box(x - 0.05, y, d - 0.02, x + 0.05, y + 0.8, d + 0.08, 'white_frame', 'bt'); b.box(x - 0.085, y + 0.22, d - 0.055, x + 0.085, y + 0.5, d + 0.115, 'white_frame', ''); } }
    for (const x of [-1.95, 1.95]) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = (i + 1) / 8 * TAU, r = 0.2, q = z - 0.5; b.q([x + Math.cos(a) * r, 0.9, q + Math.sin(a) * r], [x + Math.cos(c) * r, 0.9, q + Math.sin(c) * r], [x + Math.cos(c) * r, H - 0.3, q + Math.sin(c) * r], [x + Math.cos(a) * r, H - 0.3, q + Math.sin(a) * r], [Math.cos((a + c) / 2), 0, Math.sin((a + c) / 2)], 'white_frame'); } b.box(x - 0.28, 0, z - 0.78, x + 0.28, 0.9, z - 0.22, 'stone'); for (const y of [6.5, 9.8, 13]) b.box(x - 0.27, y, z - 0.77, x + 0.27, y + 0.3, z - 0.23, 'gold_metal', ''); }
    b.box(-W - 0.1, H, z - 0.9, W + 0.1, H + 0.4, z + 0.4, 'white_frame', ''); b.q([-1.7, H + 0.4, z - 0.7], [1.7, H + 0.4, z - 0.7], [0, H + 1.5, z - 0.7], [0, H + 1.5, z - 0.7], [0, 0, -1], 'white_frame'); b.q([-1.7, H + 0.4, z - 0.6], [1.7, H + 0.4, z - 0.6], [0, H + 1.5, z - 0.6], [0, H + 1.5, z - 0.6], [0, 0, 1], 'white_frame'); b.box(-0.28, H + 0.65, z - 0.76, 0.28, H + 1.05, z - 0.7, 'gold_metal', ''); b.box(-1.3, H, 1, 1.3, H + 2.4, 4, 'white_frame'); b.tank(1.3, H, -1);
  },
  // being built: slabs and columns, half the bricks up, scaffolding with green net, a pile of sand
  vn_dangxay(b) {
    const W = NM_W, z = -NM_D + 1.2; for (let f = 0; f < 4; f++) { const y = f * 3.3; if (f) b.box(-W, y - 0.25, z, W, y, NM_D, 'concreto', ''); if (f < 3) { for (const x of [-W + 0.15, W - 0.15]) for (const q of [z + 0.15, 0.4, NM_D - 0.15]) b.box(x - 0.15, y, q - 0.15, x + 0.15, y + 3.05, q + 0.15, 'concreto', 'bt'); } }
    for (const s of [-1, 1]) { const x = s * (W - 0.06), a = Math.min(x, x - s * 0.12), c = Math.max(x, x - s * 0.12); b.box(a, 0, z + 0.3, c, 3.05, NM_D, 'tijolo'); b.box(a, 3.3, z + 0.3, c, s > 0 ? 6.35 : 5, NM_D, 'tijolo'); b.box(a, 6.6, 1, c, s > 0 ? 7.6 : 8.4, NM_D, 'tijolo'); } b.box(-W, 0, NM_D - 0.12, W, 6.35, NM_D, 'tijolo'); b.box(-W + 0.3, 3.3, z + 0.05, -0.3, 4.3, z + 0.2, 'tijolo');
    for (let i = 0; i < 4; i++) for (const q of [z - 0.35, z - 1.1]) { const x = -2.1 + i * 1.4; b.box(x - 0.03, 0, q - 0.03, x + 0.03, 10.6, q + 0.03, 'steel', 'b'); } for (let f = 1; f < 6; f++) { const y = f * 1.85; for (const q of [z - 0.35, z - 1.1]) b.box(-2.2, y, q - 0.025, 2.2, y + 0.05, q + 0.025, 'steel', ''); b.box(-2.2, y + 0.05, z - 1.05, 2.2, y + 0.1, z - 0.4, 'wood', ''); }
    b.pane(-2.2, 3.8, 0.7, 10.2, z - 1.14, 'net'); b.q([-2.2, 3.8, z - 1.13], [0.7, 3.8, z - 1.13], [0.7, 10.2, z - 1.13], [-2.2, 10.2, z - 1.13], [0, 0, 1], 'net'); for (const x of [-2, -1.2, 1.2, 2]) for (const q of [z + 0.15, 0.4, 4.8]) b.box(x - 0.015, 9.9, q - 0.015, x + 0.015, 10.7, q + 0.015, 'rust_metal');
    b.q([-0.2, 0.02, z + 0.6], [1.9, 0.02, z + 0.6], [0.9, 0.8, z + 1.4], [0.7, 0.8, z + 1.4], [0, 1, -1], 'amarelo'); b.q([-0.2, 0.02, z + 2.2], [1.9, 0.02, z + 2.2], [0.9, 0.8, z + 1.4], [0.7, 0.8, z + 1.4], [0, 1, 1], 'amarelo'); b.box(-1.9, 0, z + 0.7, -0.9, 0.7, z + 1.4, 'tijolo');
  },
};
for (const k in NM_MAKE) { const b = new NMB(); NM_MAKE[k](b); b.done(k); }
