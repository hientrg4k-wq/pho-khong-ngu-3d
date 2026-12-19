'use strict';
/* =====================================================================
   3n-kitmesh.js: cars and buildings from the CC0 Low Poly City Kit (KIT, 3m-kit.js)
   (người dùng yêu cầu: xe và nhà bằng mô hình 3D, dùng bộ mô hình CC0 có sẵn).
   Kit models: front toward -Z, +Y up, +X to the right of the front. Ground plate removed.
   ===================================================================== */
let KIT_ON = !LOWEND;   // false: the old hand-built cars and buildings (phones: the kit models take ~500 MB of GPU memory and iOS kills the page)
let KIT_CAR_ON = false; // false: the everyday cars hand-built (curved bodies) even with KIT_ON

/* ---------- decoding ---------- */
// Vietnamese tube houses (3p-vnhouse.js, rimichama, CC BY 4.0) join the kit: their materials after KIT's own (m.off)
const VN_OFF = KIT.mats.length; KIT.mats.push(...VNH.mats);
for (const k in VNH.models) KIT.models[k] = Object.assign({ off: VN_OFF }, VNH.models[k]);
const VN_HOUSES = Object.keys(VNH.models);
let VN_ON = true;   // false: city/town houses from the old kit models
const KITD = {};
function kitData(name) {
  if (KITD[name]) return KITD[name];
  const m = KIT.models[name]; if (!m) return null;
  const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const q = dec(m.p, Uint16Array), P = new Float32Array(q.length);
  for (let k = 0; k < q.length; k += 3) for (let j = 0; j < 3; j++) P[k + j] = m.mn[j] + q[k + j] / 65535 * (m.mx[j] - m.mn[j]);
  let M = dec(m.m, Uint8Array); if (m.off) M = M.map(v => v + m.off);
  return (KITD[name] = { P, M, I: dec(m.i, Uint16Array), mn: m.mn, mx: m.mx, size: [m.mx[0] - m.mn[0], m.mx[1] - m.mn[1], m.mx[2] - m.mn[2]] });
}
const kitMatName = i => KIT.mats[i][0];
const kitMatCol = i => [KIT.mats[i][1], KIT.mats[i][2], KIT.mats[i][3]];
// add a kit model's triangles to Geo targets. xf(x, y, z, out) writes the game position;
// pick(matIndex, tri) returns [geo, colour] or null to leave the triangle out. Flat normals.
const _ka = [0, 0, 0], _kb = [0, 0, 0], _kc = [0, 0, 0];
function kitAdd(name, xf, pick) {
  const D = kitData(name); if (!D) return;
  const { P, M, I } = D;
  for (let t = 0; t < I.length; t += 3) {
    const ia = I[t], ib = I[t + 1], ic = I[t + 2], r = pick(M[ia], t);
    if (!r) continue;
    const [G, col] = r;
    xf(P[ia * 3], P[ia * 3 + 1], P[ia * 3 + 2], _ka); xf(P[ib * 3], P[ib * 3 + 1], P[ib * 3 + 2], _kb); xf(P[ic * 3], P[ic * 3 + 1], P[ic * 3 + 2], _kc);
    const ux = _kb[0] - _ka[0], uy = _kb[1] - _ka[1], uz = _kb[2] - _ka[2], vx = _kc[0] - _ka[0], vy = _kc[1] - _ka[1], vz = _kc[2] - _ka[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz); if (nl < 1e-9) continue;
    const n = [nx / nl, ny / nl, nz / nl];
    G.grow(3, 3);
    const k0 = G.v(_ka[0], _ka[1], _ka[2], n, col), k1 = G.v(_kb[0], _kb[1], _kb[2], n, col), k2 = G.v(_kc[0], _kc[1], _kc[2], n, col);
    G.I[G.ic++] = k0; G.I[G.ic++] = k1; G.I[G.ic++] = k2;
  }
}

/* ---------- cars ---------- */
// game key → kit model, its body-colour material (tinted per car), height compared to the length scale
const KIT_CARS = {
  sedan: { m: 'carro', paint: 'vermelho', hk: 0.82 }, police: { m: 'carro', paint: 'vermelho', hk: 0.8 },
  suv: { m: 'carro_eletrico', paint: 'parede', hk: 0.95 }, hatch: { m: 'carro_eletrico', paint: 'parede', hk: 0.9 },
  taxi: { m: 'taxi', paint: 'amarelo', hk: 0.82 }, bus: { m: 'onibus', paint: 'parede', hk: 0.95 },
};
const KIT_GLASS = { vidro: 1, vidro_escuro: 1 };
// builds { P (paint, white: tinted), T (trim, own colours; glass in C.glass for seeThroughCabin), LF, LR, roof }
function kitCar(C, d, key) {
  const S = KIT_CARS[key], D = kitData(S.m), g = { P: new Geo(), T: new Geo(), LF: new Geo(), LR: new Geo() };
  const sL = d.L / D.size[2], sW = d.W / D.size[0], sY = sL * S.hk, cz = (D.mn[2] + D.mx[2]) / 2, cx = (D.mn[0] + D.mx[0]) / 2;
  const xf = (x, y, z, o) => { o[0] = -(z - cz) * sL; o[1] = (y - D.mn[1]) * sY; o[2] = (x - cx) * sW; };
  const white = [1, 1, 1], len = D.size[2], wh = kitWheels(D, cx, cz);
  // the wheels become the game's own turning wheels (carWheel → WHL, carWheels in 3c-dyn.js)
  for (const w of wh.list) carWheel(null, -(w.z - cz) * sL, wh.r * sY, w.x * sW, wh.r * sY, wh.w * sW);
  let hasTail = false;
  kitAdd(S.m, xf, (mi, t) => {
    if (wh.tri.has(t)) return null;
    const nm = kitMatName(mi);
    if (nm === S.paint) return [g.P, white];
    if (KIT_GLASS[nm]) return [g.T, C.glass];
    // lights: the amber/yellow at the very front, red at the very back
    const z = D.P[D.I[t] * 3 + 2];
    if (nm === 'flor_amarela' && z < D.mn[2] + len * 0.12) return [g.LF, [1, 0.97, 0.88]];
    if (nm === 'vermelho' && z > D.mx[2] - len * 0.12) { hasTail = true; return [g.LR, [0.85, 0.08, 0.08]]; }
    return [g.T, kitMatCol(mi)];
  });
  const hl = d.L / 2, hw = d.W / 2;
  if (!hasTail) for (const s of [-1, 1]) g.LR.box(-hl - 0.3, 7.5, s * (hw - 4.5) - 2, -hl + 0.3, 9.5, s * (hw - 4.5) + 2, [0.85, 0.08, 0.08]);
  if (!g.LF.ic) for (const s of [-1, 1]) g.LF.box(hl - 0.3, 7.5, s * (hw - 4.5) - 2, hl + 0.3, 9.5, s * (hw - 4.5) + 2, [1, 0.97, 0.88]);
  g.roof = D.size[1] * sY;
  return g;
}

// the kit's wheels: dark/metal triangles low down at the sides. r = radius, w = tyre width,
// list = centres (x across, z along, kit units from the middle); tri = the triangles to leave out of the body
function kitWheels(D, cx, cz) {
  const { P, M, I } = D, hw = D.size[0] / 2, tri = new Set(), pts = [];
  let top = 0;
  for (let t = 0; t < I.length; t += 3) {
    const nm = kitMatName(M[I[t]]); if (nm !== 'escuro' && nm !== 'metal') continue;
    let ymax = -1e9, axmin = 1e9;
    for (let k = 0; k < 3; k++) { const i = I[t + k]; ymax = Math.max(ymax, P[i * 3 + 1] - D.mn[1]); axmin = Math.min(axmin, Math.abs(P[i * 3] - cx)); }
    if (ymax > D.size[1] * 0.5 || axmin < hw * 0.6) continue;
    tri.add(t); top = Math.max(top, ymax);
    for (let k = 0; k < 3; k++) { const i = I[t + k]; pts.push(P[i * 3] - cx, P[i * 3 + 2] - cz); }
  }
  const G = {};
  for (let k = 0; k < pts.length; k += 2) {
    const key = (pts[k] > 0 ? 'R' : 'L') + (pts[k + 1] > 0 ? 'B' : 'F'), g = G[key] || (G[key] = { zs: 0, n: 0, in: 1e9, out: 0 });
    g.zs += pts[k + 1]; g.n++; g.in = Math.min(g.in, Math.abs(pts[k])); g.out = Math.max(g.out, Math.abs(pts[k]));
  }
  const list = [];
  let w = 0;
  for (const key in G) { const g = G[key]; list.push({ x: (key[0] === 'R' ? 1 : -1) * (g.in + g.out) / 2, z: g.zs / g.n }); w = Math.max(w, g.out - g.in); }
  return { r: top / 2, w: w || hw * 0.2, list: list.length === 4 ? list : [], tri: list.length === 4 ? tri : new Set() };
}

/* ---------- buildings ---------- */
// kit models by role; the game picks the one whose height for its lot is closest
const KIT_HOUSES = ['casa_simples', 'casa_simples_b', 'casa_media', 'casas_geminadas', 'casa_sobrado', 'casa_sotao', 'casa_terraco', 'predio_economico', 'predio_apartamentos', 'predio_alto', 'predio_misto'];
const KIT_SHOPS = ['loja_simples', 'loja_esquina', 'mercado', 'restaurante', 'banco', 'galeria_salas', 'predio_misto', 'hotel'];
const KIT_TOWERS = ['escritorio', 'hotel', 'predio_alto', 'centro_tecnologia', 'predio_apartamentos'];
const KIT_WALL = { parede: 1 }, KIT_ROOF = { telhado_vermelho: 1, telhado_verde: 1, telhado_azul: 1, telha_escura: 1 };
function kitPickBuilding(b, foot, h) {
  const list = b.kind === 'tower' ? KIT_TOWERS : b.kind === 'civic' ? (b.label && /CÔNG AN/.test(b.label) ? ['policia'] : b.deco === 'cross' ? ['hospital'] : ['escola', 'centro_tecnologia'])
    : b.sign ? KIT_SHOPS : KIT_HOUSES;
  const want = h / foot;
  const sc = list.filter(n => KIT.models[n]).map(n => { const D = kitData(n); return [n, Math.abs(Math.log((D.size[1] / Math.sqrt(D.size[0] * D.size[2])) / want))]; }).sort((a, c) => a[1] - c[1]);
  const top = sc.slice(0, Math.min(3, sc.length));
  return top[(b.seed >>> 5) % top.length][0];
}
// replaces the box-and-facade building: the model fills the lot, its front toward b.front.
// Returns the top height, or 0 when it did not draw (the caller then draws the old way)
function kitBuilding(b, ch, h) {
  if (!KIT_ON) return 0;
  const w = b.x1 - b.x0, d = b.y1 - b.y0;
  // facing: N = toward -z, S = +z, W = -x, E = +x
  const f = b.front === 'N' ? [0, -1] : b.front === 'W' ? [-1, 0] : b.front === 'E' ? [1, 0] : [0, 1];
  return kitLot({ cx: (b.x0 + b.x1) / 2, cz: (b.y0 + b.y1) / 2, f, along: Math.abs(f[0]) ? w : d, across: Math.abs(f[0]) ? d : w, h, y: BASEY, box: [b.x0, b.y0, b.x1, b.y1],
    name: kitPickBuilding(b, Math.sqrt(w * d), h), tower: b.kind === 'tower', seed: b.seed, wall: rgb01(b.wall), roof: rgb01(b.roof), vn: VN_ON && b.kind === 'house' }, ch);
}
// a Gia Lâm town house (3f-land.js townHouse): a turned box, front 0 +u, 1 -u, 2 +v, 3 -v
function kitTownHouse(b, ch, wall, seed) {
  if (!KIT_ON) return 0;
  const c = b.c, s = b.s, f = b.front === 0 ? [c, s] : b.front === 1 ? [-c, -s] : b.front === 2 ? [-s, c] : [s, -c], uF = b.front < 2;
  const along = (uF ? b.hx : b.hy) * 2, across = (uF ? b.hy : b.hx) * 2;
  const roof = b.roof === 1 ? rgb01(['#a9472f', '#b5533c', '#8c3b2c', '#9a4a32'][seed % 4]) : rgb01(TOWN_METAL[seed % 4]);
  const shop = b.street && b.h > 26;
  return kitLot({ cx: b.x, cz: b.y, f, along, across, h: b.h, y: 0, name: kitPickBuilding({ kind: 'house', sign: shop, seed }, Math.sqrt(along * across), b.h), seed, wall, roof, vn: VN_ON }, ch);
}
// a village house (3f-land.js buildHouses): the front on a long side
function kitVillageHouse(b, ch, seed) {
  if (!KIT_ON) return 0;
  const w = b.x1 - b.x0, d = b.y1 - b.y0, f = w >= d ? [0, (seed & 1) ? 1 : -1] : [(seed & 1) ? 1 : -1, 0];
  const name = ['casa_simples', 'casa_simples_b', 'casa_media', 'casas_geminadas'][(seed >>> 3) % 4];
  return kitLot({ cx: (b.x0 + b.x1) / 2, cz: (b.y0 + b.y1) / 2, f, along: Math.abs(f[0]) ? w : d, across: Math.abs(f[0]) ? d : w, h: b.h + 12, y: 0, box: [b.x0, b.y0, b.x1, b.y1], name, seed, wall: rgb01(b.wall), roof: rgb01(b.roof) }, ch);
}
// o: cx, cz (middle), f (unit, the side the front faces), along/across (lot size along f / across it),
// h (wanted height), y (ground), name, tower (stretch to h), seed, wall/roof colours
function kitLot(o, ch) {
  if (o.vn) return kitRowVN(o, ch);
  const D = kitData(o.name); if (!D) return 0;
  const f = o.f, r = [-f[1], f[0]];
  const sF = o.along / D.size[2], sR = o.across / D.size[0], s = Math.sqrt(sF * sR);
  // keep the model's proportions in height, only a little toward the lot's height (towers: all the way)
  const sY = o.tower ? o.h / D.size[1] : clamp(o.h / D.size[1], s * 0.8, s * 1.6);
  const mx = (D.mn[0] + D.mx[0]) / 2, mz = (D.mn[2] + D.mx[2]) / 2, cx = o.cx, cz = o.cz, Y = o.y;
  const xf = (x, y, z, out) => { const a = -(z - mz) * sF, c = (x - mx) * sR; out[0] = cx + f[0] * a + r[0] * c; out[1] = Y + (y - D.mn[1]) * sY; out[2] = cz + f[1] * a + r[1] * c; };
  const S = ch.g.solid, NG = ch.g.nglow, lit = (o.seed >>> 9) % 10;   // windows in ten lit at night
  kitAdd(o.name, xf, (mi, t) => {
    const nm = kitMatName(mi);
    if (KIT_WALL[nm]) return [S, o.wall];
    if (KIT_ROOF[nm]) return [S, o.roof];
    if (KIT_GLASS[nm] && ((t / 3) * 7 + o.seed) % 10 < lit) kitNightPane(NG, D, xf, t);
    return [S, kitMatCol(mi)];
  });
  const top = D.size[1] * sY;
  // camera / aim heights: the lot itself (a turned town house: 0.8 of its larger half, as before)
  if (o.box) hgMark(o.box[0], o.box[1], o.box[2], o.box[3], top);
  else { const R = Math.max(o.along, o.across) / 2 * 0.8; hgMark(cx - R, cz - R, cx + R, cz + R, top); }
  return top;
}
// a row of Vietnamese tube houses side by side along the lot's front (người dùng yêu cầu: nhà phố kiểu Việt Nam):
// each about 4.5 m wide (45 units), the lot's depth, real height (×10) nudged toward o.h; front walls painted
// in the lot's colour for some of them, side walls stay plain like real tube houses
const VN_PAINT = { vn_white_frame: 1, vn_grey_wall: 1 }, VN_W = 46;
function kitRowVN(o, ch) {
  const f = o.f, r = [-f[1], f[0]], n = Math.max(1, Math.round(o.across / VN_W)), sw = o.across / n;
  const S = ch.g.solid, NG = ch.g.nglow, white = [0.95, 0.95, 0.93];
  let top = 0;
  for (let k = 0; k < n; k++) {
    const sd = (o.seed * 7 + k * 131) >>> 0, rr = ((sd * 2654435761) >>> 0) / 4294967296;
    // the house whose height is near the wanted one (3 nearest, then by seed)
    const sc = VN_HOUSES.map(nm => [nm, Math.abs(kitData(nm).size[1] * 10 - o.h)]).sort((a, b) => a[1] - b[1]);
    const nm = sc[(sd >>> 3) % 4][0], D = kitData(nm);
    const sR = sw / D.size[0], sF = o.along / D.size[2], sY = 10 * clamp(o.h / (D.size[1] * 10), 0.85, 1.2) * (0.94 + rr * 0.12);
    const off = -o.across / 2 + sw * (k + 0.5), cx = o.cx + r[0] * off, cz = o.cz + r[1] * off, mz = (D.mn[2] + D.mx[2]) / 2, Y = o.y;
    const xf = (x, y, z, out) => { const a = -(z - mz) * sF, c = x * sR; out[0] = cx + f[0] * a + r[0] * c; out[1] = Y + (y - D.mn[1]) * sY; out[2] = cz + f[1] * a + r[1] * c; };
    const paint = rr < 0.55 ? mix3(o.wall, white, 0.45) : null, lit = (sd >>> 9) % 10;
    kitAdd(nm, xf, (mi, t) => {
      const mn = kitMatName(mi);
      if (paint && VN_PAINT[mn]) return [S, paint];
      if ((mn === 'vn_glass' || mn === 'vn_light') && ((t / 3) * 7 + sd) % 10 < lit) kitNightPane(NG, D, xf, t);
      return [S, kitMatCol(mi)];
    });
    top = Math.max(top, D.size[1] * sY);
  }
  if (o.box) hgMark(o.box[0], o.box[1], o.box[2], o.box[3], top);
  else { const R = Math.max(o.along, o.across) / 2 * 0.8; hgMark(o.cx - R, o.cz - R, o.cx + R, o.cz + R, top); }
  return top;
}
// a lit window at night: the pane pushed out a little along its normal (drawn only after dark, 3d-view.js)
const _kn = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], KIT_PANE = [1, 0.82, 0.5];
function kitNightPane(G, D, xf, t) {
  for (let k = 0; k < 3; k++) { const i = D.I[t + k]; xf(D.P[i * 3], D.P[i * 3 + 1], D.P[i * 3 + 2], _kn[k]); }
  const [a, b2, c] = _kn, ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz); if (nl < 1e-9) return;
  nx /= nl; ny /= nl; nz /= nl;
  const n = [nx, ny, nz], o = 0.25;
  G.grow(3, 3);
  const k0 = G.v(a[0] + nx * o, a[1] + ny * o, a[2] + nz * o, n, KIT_PANE), k1 = G.v(b2[0] + nx * o, b2[1] + ny * o, b2[2] + nz * o, n, KIT_PANE), k2 = G.v(c[0] + nx * o, c[1] + ny * o, c[2] + nz * o, n, KIT_PANE);
  G.I[G.ic++] = k0; G.I[G.ic++] = k1; G.I[G.ic++] = k2;
}
