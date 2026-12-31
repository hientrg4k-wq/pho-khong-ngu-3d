'use strict';
/* =====================================================================
   3n-kitmesh.js: cars and buildings from the CC0 Low Poly City Kit (KIT, 3m-kit.js)
   (người dùng yêu cầu: xe và nhà bằng mô hình 3D, dùng bộ mô hình CC0 có sẵn).
   Kit models: front toward -Z, +Y up, +X to the right of the front. Ground plate removed.
   ===================================================================== */
let KIT_ON = true;      // false: the old hand-built cars and buildings. Every house model is stored once and drawn many times (KH below), so phones can afford it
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
    name: kitPickBuilding(b, Math.sqrt(w * d), h), tower: b.kind === 'tower', seed: b.seed, wall: rgb01(b.wall), roof: rgb01(b.roof), vn: VN_ON && b.kind === 'house', quiet: b.quiet }, ch);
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
  khPut(o.name, cx + r[0] * -mx * sR + f[0] * mz * sF, Y - D.mn[1] * sY, cz + r[1] * -mx * sR + f[1] * mz * sF, r, f, sR, sY, sF, o.wall, o.roof, o);
  const top = D.size[1] * sY;
  // camera / aim heights: the lot itself (a turned town house: 0.8 of its larger half, as before)
  if (o.box) hgMark(o.box[0], o.box[1], o.box[2], o.box[3], top);
  else { const R = Math.max(o.along, o.across) / 2 * 0.8; hgMark(cx - R, cz - R, cx + R, cz + R, top); }
  return top;
}
// a row of Vietnamese tube houses side by side along the lot's front (người dùng yêu cầu: nhà phố kiểu Việt Nam):
// each about 4.5 m wide (45 units), the lot's depth, real height (×10) nudged toward o.h; front walls painted
// in the lot's colour for some of them, side walls stay plain like real tube houses
const VN_W = 46, NM_LIST = ['vn_kinh', 'vn_tapthe', 'vn_phap', 'vn_cap4', 'vn_khachsan', 'vn_gachmoc', 'vn_tancodien'];
function kitRowVN(o, ch) {
  const f = o.f, r = [-f[1], f[0]], n = Math.max(1, Math.round(o.across / VN_W)), sw = o.across / n;
  const white = [0.95, 0.95, 0.93];
  let top = 0;
  for (let k = 0; k < n; k++) {
    const sd = (o.seed * 7 + k * 131) >>> 0, rr = ((sd * 2654435761) >>> 0) / 4294967296;
    // the house whose height is near the wanted one (3 nearest, then by seed)
    const sc = VN_HOUSES.map(nm => [nm, Math.abs(kitData(nm).size[1] * 10 - o.h)]).sort((a, b) => a[1] - b[1]);
    // the eight kinds built in code (3p2-nhamoi.js) stand among them, one lot in twenty-odd is still being built
    const nw = ((sd * 40503) >>> 7) % 100, own = NM_LIST.filter(q => Math.abs(kitData(q).size[1] * 10 - o.h) < o.h * 0.38), nm0 = nw < 3 && o.h > 60 && o.h < 130 ? 'vn_dangxay' : nw < 42 && own.length ? own[(sd >>> 9) % own.length] : sc[(sd >>> 3) % 4][0], nm = tvModel(o, sd, k) || nm0, D = kitData(nm);
    const sR = sw / D.size[0], sF = o.along / D.size[2], sY = 10 * clamp(o.h / (D.size[1] * 10), 0.85, 1.2) * (0.94 + rr * 0.12);
    const off = -o.across / 2 + sw * (k + 0.5), cx = o.cx + r[0] * off, cz = o.cz + r[1] * off, mz = (D.mn[2] + D.mx[2]) / 2, Y = o.y;
    const paint = tvPaintWall(o, sd, rr < 0.8 ? mix3(o.wall, white, rr < 0.5 ? 0.35 : 0.6) : white);
    khPut(nm, cx + f[0] * mz * sF, Y - D.mn[1] * sY, cz + f[1] * mz * sF, r, f, sR, sY, sF, paint, o.roof, Object.assign({ vn: true, k, n, sd }, o));
    top = Math.max(top, D.size[1] * sY);
  }
  if (o.box) hgMark(o.box[0], o.box[1], o.box[2], o.box[3], top);
  else { const R = Math.max(o.along, o.across) / 2 * 0.8; hgMark(o.cx - R, o.cz - R, o.cx + R, o.cz + R, top); }
  return top;
}

/* ---------- houses drawn from one stored model each (instances) ----------
   KH.by[name] = { m: glInst, list: [placed houses] }. The vertex alpha holds the photo material (DET_MATS in 3a-gl.js)
   + 64 where the house's own wall colour goes, + 128 where its roof colour goes; the uv's x is a random number per window. */
const KH = { by: {}, n: 0, P: null, all: [] };
const KH_MAT = [   // material name → photo material
  [/glass|vidro|^vn_glass/, 17], [/shutter/, 11], [/light$/, 19], [/curtain/, 20], [/wood|rattan|madeira|marrom/, 10], [/white_door|metal|charcoal|cano|dourado/, 18],
  [/white_frame|grey_wall|parede|creme|tinta|salmao|amarelo|laranja|roxo|vermelho/, 6], [/telha/, 9], [/pastilha/, 15], [/tijolo/, 13], [/granite|marble|terrazzo|slate|stone|tile|cobble/, 16],
  [/concreto|piso|pedra/, 7], [/grama|folha|verde/, 4], [/asfalto/, 1], [/terra/, 5]];
const khMat = nm => { for (const [r, m] of KH_MAT) if (r.test(nm)) return m; return 20; };   // 20: plain colour
const KH_WALL = { parede: 1, vn_white_frame: 1, vn_grey_wall: 1 };
function khPut(name, x, y, z, r, f, sR, sY, sF, wall, roof, o) {
  const B = KH.by[name] || (KH.by[name] = { list: [], m: null }), D = kitData(name), w = D.size[0] * sR / 2, d = D.size[2] * sF / 2;
  const R = roof || [0.6, 0.6, 0.58], q = v => Math.round(clamp(v, 0, 1) * 31);
  // columns: the model's +x (right of the front), +y, +z (the back)
  const h = { name, x: o.vn ? x : o.cx, z: o.vn ? z : o.cz, r: Math.hypot(w, d), top: y + D.mx[1] * sY, M: [r[0] * sR, 0, -f[0] * sF, x, 0, sY, 0, y, r[1] * sR, 0, -f[1] * sF, z], c: [wall[0], wall[1], wall[2], q(R[0]) * 1024 + q(R[1]) * 32 + q(R[2])], ux: r, f, sR, sY, sF, o, D };
  B.list.push(h); KH.all.push(h); KH.n++;
}
const VS_HOUSE = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec2 aUV;
layout(location=4) in vec4 iR0; layout(location=5) in vec4 iR1; layout(location=6) in vec4 iR2; layout(location=7) in vec4 iCol;
uniform mat4 uVP; uniform float uNite; uniform vec2 uHalf;
out vec3 vPos; out vec3 vNor; out vec3 vCol; out vec2 vUV; out float vEm; out float vMat;
void main() {
  vec4 p = vec4(aPos, 1.0); vPos = vec3(dot(iR0, p), dot(iR1, p), dot(iR2, p));
  vec3 s2 = vec3(dot(vec3(iR0.x, iR1.x, iR2.x), vec3(iR0.x, iR1.x, iR2.x)), dot(vec3(iR0.y, iR1.y, iR2.y), vec3(iR0.y, iR1.y, iR2.y)), dot(vec3(iR0.z, iR1.z, iR2.z), vec3(iR0.z, iR1.z, iR2.z))), n = aNor / s2;
  vNor = normalize(vec3(dot(iR0.xyz, n), dot(iR1.xyz, n), dot(iR2.xyz, n)));
  float a = floor(aCol.a * 255.0 + 0.5), fl = floor(a / 64.0), m = a - fl * 64.0, rnd = fract(sin(iR0.w * 0.713 + iR2.w * 1.371) * 4375.85);
  vCol = aCol.rgb; vEm = 0.0;
  if (fl > 1.5) vCol = vec3(floor(iCol.a / 1024.0), mod(floor(iCol.a / 32.0), 32.0), mod(iCol.a, 32.0)) / 31.0;
  else if (fl > 0.5) {
    vCol = iCol.rgb;
    // the side and back walls of a tube house are seldom painted: bare brick, damp cement, or the same paint
    if (uHalf.x > 0.0 && ((abs(aNor.x) > 0.7 && abs(aPos.x) > uHalf.x * 0.95) || (aNor.z > 0.7 && aPos.z > uHalf.y * 0.9))) { if (rnd < 0.2) { m = 13.0; vCol = vec3(0.56, 0.36, 0.27); } else if (rnd < 0.6) { m = 14.0; vCol = vec3(0.6, 0.59, 0.55); } }
  }
  vUV = aUV;
  if (m == 17.0) { float q = fract(aCol.r + rnd); vCol.r = q; vEm = uNite > 0.05 && aCol.b > 0.25 && fract(q * 13.7 + rnd) < 0.45 * fract(rnd * 7.7) + 0.14 ? uNite * 1.1 : 0.0; }
  // roller shutters: each house its own colour
  if (m == 11.0 && uHalf.x > 0.0) { float q = fract(rnd * 5.3); vCol = q < 0.4 ? vec3(0.66, 0.68, 0.69) : q < 0.6 ? vec3(0.3, 0.44, 0.56) : q < 0.75 ? vec3(0.33, 0.47, 0.4) : q < 0.9 ? vec3(0.52, 0.42, 0.33) : vec3(0.42, 0.44, 0.46); }
  if (m == 19.0) vEm = uNite * 1.5;
  // the bare side of a tube house: floors, small windows and vents are drawn on it in FS_LIT (the .3 marks it)
  if (uHalf.x > 0.0 && abs(aNor.x) > 0.7 && abs(aPos.x) > uHalf.x * 0.95 && m > 5.5 && m < 16.5) { vUV = vec2(aPos.z, aPos.y); vEm = uNite; m += 0.3; }
  vMat = m; gl_Position = uVP * vec4(vPos, 1.0);
}`;
// the kit's trees and bushes are balls of twenty flat triangles: they are left out and real leaves grow in their place
const KH_LV = {};
function khBalls(name) {
  if (KH_LV[name]) return KH_LV[name]; const D = kitData(name), R = { list: [], skip: new Set() }; if (/^vn_/.test(name) || !LEAF.on) return (KH_LV[name] = R);
  const { P, M, I } = D, up = new Map(), f = a => { while (up.get(a) !== a) a = up.get(a); return a; }, T = [], ok = KIT.mats.map(m => /^(folha|verde|verde_escuro)$/.test(m[0]));
  for (let t = 0; t < I.length; t += 3) { if (!ok[M[I[t]]]) continue; const k = [0, 1, 2].map(j => { const i = I[t + j] * 3; return [P[i], P[i + 1], P[i + 2]].map(v => Math.round(v * 200)).join() + '/' + M[I[t]]; }); for (const q of k) if (!up.has(q)) up.set(q, q); up.set(f(k[1]), f(k[0])); up.set(f(k[2]), f(k[0])); T.push([k[0], t]); }
  const C = new Map(); for (const [k, t] of T) { const r = f(k); if (!C.has(r)) C.set(r, []); C.get(r).push(t); }
  for (const ts of C.values()) { if (ts.length !== 20) continue; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of ts) for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) { const v = P[I[t + j] * 3 + a]; lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); } if (hi[0] - lo[0] < 0.08) continue; ts.forEach(t => R.skip.add(t)); R.list.push([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, (hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2]); }
  return (KH_LV[name] = R);
}
function khLeaves() {
  if (!LEAF.on) return; const col = ['#4c7a37', '#5a8440', '#426d38', '#6a8a42'].map(rgb01);
  for (const h of KH.all) for (const [x, y, z, rx, ry] of khBalls(h.name).list) {
    const M = h.M, X = M[0] * x + M[2] * z + M[3], Y = M[5] * y + M[7], Z = M[8] * x + M[10] * z + M[11], r = rx * (h.sR + h.sF) / 2, sd = hash3(X | 0, Z | 0, 41) >>> 0, bush = ry < rx * 1.05;
    crown(chunkAt(X, Z).g.thin, X, Y + (bush ? 0 : r * 0.1), Z, r * (bush ? 1.1 : 1.16), clamp(ry * h.sY / r, 0.6, 1.3), col[sd % 4], sd % 9973, undefined, bush ? 'bush' : sd & 1 ? 'broad' : 'heart');
  }
}
// one Geo per house model used on the map (metres, flat normals). far: without the pieces too small to see from afar
// Reuse the geometry of the aperture, not the whole house's bounding box.
// Hardware is in the shared near mesh. It casts shadows, without extra draws.
function khJoinery(g, panels) {
  const steel = [0.24,0.26,0.26,18], chrome = [0.68,0.66,0.57,18], black = [0.105,0.119,0.136,18];
  for (const [lo, hi, shutter] of panels.values()) {
    const [x,y,z] = lo, w = hi[0]-x, h = hi[1]-y, mid = x+w/2;
    const q = Math.abs(Math.sin(x*17.36+y*7.39+z*3.14));
    const frame = q > .75 ? [0.36,0.25,0.17,10] : steel;
    const bar = (a,b,c,d,depth,k) => g.box(a,b,z-depth,c,d,z-.008,k,undefined,true);
    // Recess the pane behind a projecting drip edge and two slim aluminium jambs.
    for (const u of [x,hi[0]]) bar(u-.023,y,u+.023,hi[1],.087,frame);
    bar(x-.045,hi[1]-.01,hi[0]+.045,hi[1]+.056,.144,frame);
    bar(x-.04,y-.012,hi[0]+.04,y+.047,.125,chrome);
    if (shutter) {
      // Bottom rail, cast shadows between folded sections, two locking clasps.
      bar(x,y+.048,hi[0],y+.145,.059,steel);
      for (const u of [x+.24,hi[0]-.24]) bar(u-.057,y+.085,u+.057,y+.17,.084,chrome);
      for (let j=y+.36;j<hi[1];j+=.33)
        g.quad([x,j,z-.024],[hi[0],j,z-.024],[hi[0],j+.019,z-.009],[x,j+.019,z-.009],[0,-.62,-.78],frame);
    } else if (y<.7 && h>1.65) {
      // Shop doors with a glazed transom and paired handles.
      bar(mid-.023,y,mid+.023,hi[1],.075,black);
      bar(x,hi[1]-.35,hi[0],hi[1]-.31,.092,black);
      for (const u of [mid-.102,mid+.102]) {
        bar(u-.018,y+.79,u+.018,y+1.24,.135,chrome);
      }
      bar(x,y+.02,hi[0],y+.102,.19,steel);
    } else if (h>1 && w>1.2 && q<.6) {
      // Sun screens high on the glass. Each strip has an angled outer face.
      for(let j=0;j<4;j++){
        const a=hi[1]-.13-j*.093;
        g.quad([x,a,z-.12],[hi[0],a,z-.12],[hi[0],a+.062,z-.05],[x,a+.062,z-.05],[0,.75,-.66],chrome);
      }
    }
  }
}

function khGeo(name, far) {
  const D = kitData(name), g = new Geo(true), skip = khBalls(name).skip;
  kitAdd(name, (x, y, z, out) => { out[0] = x; out[1] = y; out[2] = z; }, (mi, t) => {
    if (skip.has(t)) return null; const nm = kitMatName(mi), m = khMat(nm), c = kitMatCol(mi), k = m === 9 && KIT_ROOF[nm] ? 128 : KH_WALL[nm] ? 64 : 0;
    return [g, [c[0], c[1], c[2], nm === 'vn_dark_metal' ? 63 : m + k]];
  });
  const panels = !LOWEND && !far && /^vn_/.test(name) ? new Map() : null;
  // windows: the box of each pane (both its triangles share it) gives the place inside it (uv), its size and a number per window.
  // The Vietnamese houses' wide dark metal panels are windows upstairs and roller shutters at street level
  for (let v = 0; v < g.vc; v += 3) {
    let mt = g.C[v * 4 + 3]; if (mt !== 17 && mt !== 63 && !(panels && mt === 11)) continue;
    const lo = [0, 0, 0], hi = [0, 0, 0]; for (let a = 0; a < 3; a++) { const p = [0, 1, 2].map(k => g.P[(v + k) * 3 + a]); lo[a] = Math.min(...p); hi[a] = Math.max(...p); }
    const X = hi[0] - lo[0] > hi[2] - lo[2] ? 0 : 2, w = hi[X] - lo[X], h = hi[1] - lo[1];
    if (panels && X===0 && w>.68 && h>.65 && hi[2]-lo[2]<.01 && g.N[v*4+2]<-115 && lo[2]<0) {
      const key=[...lo,...hi].map(v=>Math.round(v*100)).join('/');
      if (panels.size<14) panels.set(key,[lo,hi,mt===11 || (mt===63 && lo[1]<=2.3)]);
    }
    if(mt===11) continue;
    if (mt === 63) { mt = w > 0.45 && h > 0.45 && Math.abs(g.N[v * 4 + 1]) < 40 ? (lo[1] > 2.3 ? 17 : g.N[v * 4 + 2] < -90 ? 11 : 18) : 18; for (let k = 0; k < 3; k++) g.C[(v + k) * 4 + 3] = mt; if (mt !== 17) continue; }
    const q = Math.abs(Math.sin((lo[0] + hi[0]) * 12.9 + (lo[1] + hi[1]) * 78.2 + (lo[2] + hi[2]) * 37.7) * 4375.5) % 1;
    for (let k = 0; k < 3; k++) { const i = v + k; g.U[i * 2] = w > 0.01 ? (g.P[i * 3 + X] - lo[X]) / w : 0; g.U[i * 2 + 1] = h > 0.01 ? (g.P[i * 3 + 1] - lo[1]) / h : 0; g.C[i * 4] = q * 255; g.C[i * 4 + 1] = clamp(w / 5, 0, 1) * 255; g.C[i * 4 + 2] = clamp(h / 5, 0, 1) * 255; }
  }
  if (panels) khJoinery(g,panels);
  if (far) {
    let k = 0; const p = g.P;
    for (let t = 0; t < g.ic; t += 3) { const a = g.I[t] * 3, b = g.I[t + 1] * 3, c = g.I[t + 2] * 3, e = i => [p[i] - p[a], p[i + 1] - p[a + 1], p[i + 2] - p[a + 2]], [u, v] = [e(b), e(c)]; if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 0.32) continue; g.I[k++] = g.I[t]; g.I[k++] = g.I[t + 1]; g.I[k++] = g.I[t + 2]; }
    g.ic = k;
  }
  return g;
}
function khInit() {
  if (KH.P || !KH.n) return;
  KH.P = glProgram(VS_HOUSE, FS_LIT(false)); KH.P.lit = true;
  for (const n in KH.by) { const B = KH.by[n], D = kitData(n); B.m = glInst(khGeo(n), B.list.length); B.f = glInst(khGeo(n, true), B.list.length); B.half = /^vn_/.test(n) ? [D.size[0] / 2, D.mx[2]] : [0, 0]; }
}
// fills the instance lists with the houses that pass `see`; those further than `far` from (ex, ez) go to the light copies
function khFill(see, ex, ez, far) {
  for (const n in KH.by) {
    const B = KH.by[n]; B.m.count = B.f.count = 0; B.m.upF = B.f.upF = -1;   // (filled twice a frame: shadows, then the view)
    for (const h of B.list) { if (h.off || !see(h)) continue; const m = (h.x - ex) * (h.x - ex) + (h.z - ez) * (h.z - ez) > far * far ? B.f : B.m, k = m.count++ * 16; m.data.set(h.M, k); m.data.set(h.c, k + 12); }
  }
}
// the ball round a house against the view's planes; beyond the fog nothing is drawn
function khSee(h) {
  const cy = h.top / 2, r = Math.hypot(h.r, cy), dx = h.x - R3.eye[0], dz = h.z - R3.eye[2];
  if (dx * dx + dz * dz > (R3.fog[1] + h.r) * (R3.fog[1] + h.r)) return false;
  for (const p of R3.planes) if (p[0] * h.x + p[1] * cy + p[2] * h.z + p[3] < -r) return false;
  return true;
}
function khDraw() {
  if (!KH.P) return;
  khFill(khSee, R3.eye[0], R3.eye[2], GFX.level === 'low' ? 240 : GFX.level === 'mid' ? 420 : GFX.ultra && !LOWEND ? 825 : 620); useProg(KH.P);
  const u = KH.P.u; gl.uniform1i(u.uTex, 0); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uDetK, DET.k); gl.uniform1f(u.uNite, R3.night);
  for (const n in KH.by) for (const m of [KH.by[n].m, KH.by[n].f]) { if (!m.count) continue; gl.uniform2f(u.uHalf, KH.by[n].half[0], KH.by[n].half[1]); instUpload(m); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.count); R3.calls++; R3.tris += m.tris * m.count; }
}
function khDepth(cx, cz, reach) { if (!KH.P) return; khFill(h => Math.abs(h.x - cx) < reach + h.r && Math.abs(h.z - cz) < reach + h.r, cx, cz, 0); for (const n in KH.by) depthInst(KH.by[n].f); }
