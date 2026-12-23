// Furniture and things for the rooms from photo scans (CC0, Poly Haven, polyhaven.com) for src/3y3-noithatdata.js.
// One picture (4096x2048, squares of 512, 256 or 128) and light meshes, each standing on 0 (or hanging from 0): position int16
// (millimetres), normal, uv. The shade in the folds (AO of the scan) is painted into the picture.
//   NODE_PATH=<sharp, meshoptimizer> node tools/make-noithat.js <folder with <asset>/m.gltf + textures, 1k> [preview.webp]
const fs = require('fs'), path = require('path'), sharp = require('sharp'), src = process.argv[2], AW = 4096, AH = 2048;
// name: [asset, triangles, node filter, { part of the material name: size of its square }, hang = 1: hangs from 0]
const L = {
  sofaA: ['Sofa_01', 1100, null, { '': 512 }], sofaB: ['sofa_02', 1000, null, { '': 512 }], sofaC: ['sofa_03', 1500, null, { '': 512 }], truongky: ['chinese_sofa', 600, null, { '': 512 }],
  ghetau: ['chinese_armchair', 1100, null, { '': 256 }], ghebanh: ['ArmChair_01', 900, null, { '': 256 }], ghego: ['modern_arm_chair_01', 700, null, { legs: 256, pillow: 256 }], ghexoay: ['mid_century_lounge_chair', 900, null, { '': 512 }],
  bantra: ['chinese_tea_table', 420, null, { '': 256 }], bantron: ['round_wooden_table_01', 700, null, { '': 512 }], bankinh: ['coffee_table_round_01', 420, null, { '': 256 }], banthap: ['modern_coffee_table_01', 320, null, { '': 256 }], bandai: ['WoodenTable_01', 420, null, { '': 256 }],
  tutv: ['modern_wooden_cabinet', 700, null, { '': 512 }], tuche: ['chinese_cabinet', 1400, null, { '': 512 }], tusat: ['vintage_wooden_drawer_01', 460, null, { '': 512 }], tubep: ['painted_wooden_cabinet', 420, null, { '': 256 }], tuao: ['GothicCabinet_01', 1100, null, { '': 512 }], taucach: ['ClassicNightstand_01', 420, null, { '': 256 }],
  kesach: ['wooden_bookshelf_worn', 420, null, { '': 512 }], kesat: ['steel_frame_shelves_01', 420, null, { '': 256 }], keto: ['steel_frame_shelves_03', 700, null, { drawers: 256, shelves_03: 256 }], sach: ['book_encyclopedia_set_01', 260, null, { '': 256 }],
  giuongA: ['vintage_day_bed', 800, null, { '': 512 }], giuongB: ['GothicBed_01', 1600, null, { '': 512 }], giuongS: ['old_bed_frame', 900, null, { '': 256 }],
  ghetrang: ['painted_wooden_chair_01', 620, null, { '': 256 }], ghenhua: ['SchoolChair_01', 520, null, { '': 256 }], gheda: ['dining_chair_02', 560, null, { '': 256 }], ghebar: ['bar_chair_round_01', 620, null, { '': 256 }], ghedau: ['wooden_stool_01', 460, null, { '': 256 }], ghecattoc: ['BarberShopChair_01', 1500, null, { '': 512 }],
  maytinhtien: ['CashRegister_01', 900, null, { glass: 0, CashRegister_01: 256 }], bep: ['electric_stove', 700, null, { glass: 0, stove: 256 }], lovisong: ['vintage_microwave', 420, null, { glass: 0, microwave: 256 }], binhga: ['small_lpg_tank', 620, null, { '': 256 }], tvcu: ['Television_01', 420, null, { '': 256 }], banviec: ['metal_office_desk', 460, null, { '': 256 }],
  quattran: ['ceiling_fan', 620, null, { '': 128 }, 1], dentran: ['modern_ceiling_lamp_01', 380, null, { globe: 128, glass: 0, lamp_01: 128 }, 1], dencn: ['hanging_industrial_lamp', 520, null, { glass: 0, lamp: 128 }, 1], denchum: ['Chandelier_03', 2200, null, { glass: 128, Chandelier: 128 }, 1], denlong: ['chinese_chandelier', 760, null, { '': 256 }, 1], denban: ['desk_lamp_arm_01', 460, null, { light: 0, desk: 128 }],
  binhsu: ['antique_ceramic_vase_01', 420, null, { '': 256 }], ngua: ['horse_statue_01', 900, null, { base: 128, horse: 256 }], tuong: ['marble_bust_01', 700, null, { '': 256 }], tranhcu: ['fancy_picture_frame_01', 260, null, { canvas: 256, frame: 128 }], guong: ['ornate_mirror_01', 700, null, { '': 256 }],
  noi: ['pot_enamel_01', 460, null, { '': 128 }], chao: ['brass_pan_01', 300, null, { '': 128 }], phich: ['plastic_thermos', 300, null, { '': 128 }], chuoi: ['bananas', 420, /bunch/, { '': 128 }], ro: ['wicker_basket_01', 420, null, { '': 256 }], ket: ['plastic_crate_02', 700, null, { '': 128 }], hopthuoc: ['medical_box', 220, null, { '': 256 }], dai: ['boombox', 460, null, { speakers: 128, boombox: 256 }],
  am: ['tea_set_01', 420, /teapot/, { '': 256 }], tach: ['tea_set_01', 220, /cup_small_01$/, { '': 256 }], dia: ['tea_set_01', 120, /plate_large_circular/, { '': 256 }], dialot: ['tea_set_01', 90, /saucer_circular_03/, { '': 256 }],
  sua: ['long_life_food', 90, /milk/, { '': 512 }], honA: ['long_life_food', 120, /tomatoes/, { '': 512 }], honB: ['long_life_food', 120, /beans/, { '': 512 }], honC: ['long_life_food', 90, /sardines/, { '': 512 }],
  lauA: ['all_purpose_cleaner', 260, null, { '': 128 }], lauB: ['bleach_bottle', 260, null, { '': 128 }], lauC: ['multi_cleaner_5_litre', 280, null, { '': 128 }], hopson: ['cleaner_tin_01', 220, null, { '': 128 }],
  goiom: ['throw_pillows_01', 420, null, { '': 128 }], vali: ['vintage_suitcase', 420, /_02/, { '': 128 }], camera: ['security_camera_01', 260, null, { glass: 0, camera: 128 }], bia: ['dartboard', 260, null, { '': 256 }], xuongrong: ['potted_plant_04', 700, null, { '': 128 }],
};
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const trs = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
(async () => {
  const { MeshoptSimplifier: MS } = require('meshoptimizer'); await MS.ready;
  // the squares: one per picture (models of one set share theirs), biggest first, each split from a free one
  const want = new Map(), G = {};
  for (const name in L) {
    const [asset, , , tiles] = L[name], g = G[asset] || (G[asset] = JSON.parse(fs.readFileSync(path.join(src, asset, 'm.gltf'))));
    for (const m of g.materials) { const key = Object.keys(tiles).find(k => m.name.includes(k)); if (key === undefined || !tiles[key]) continue; const id = asset + '/' + m.name; want.set(id, { id, asset, m, s: Math.max(tiles[key], (want.get(id) || { s: 0 }).s) }); }
  }
  const free = []; for (let y = 0; y < AH; y += 512) for (let x = 0; x < AW; x += 512) free.push([x, y, 512]);
  for (const q of [...want.values()].sort((a, b) => b.s - a.s)) {
    let k = -1; for (let i = 0; i < free.length; i++) if (free[i][2] >= q.s && (k < 0 || free[i][2] < free[k][2])) k = i; if (k < 0) { console.log('HET CHO', q.id, q.s); continue; }
    let [x, y, s] = free.splice(k, 1)[0]; while (s > q.s) { s /= 2; free.push([x + s, y, s], [x, y + s, s], [x + s, y + s, s]); } q.x = x; q.y = y;
  }
  console.log('con trong', free.reduce((a, f) => a + f[2] * f[2], 0) / AW / AH);
  const lay = [];
  for (const q of want.values()) {
    if (q.x === undefined) continue; const g = G[q.asset], dir = path.join(src, q.asset), S = q.s - 4, pbr = q.m.pbrMetallicRoughness || {}, f = pbr.baseColorFactor || [1, 1, 1, 1]; let pic;
    if (pbr.baseColorTexture) {
      const uri = g.images[g.textures[pbr.baseColorTexture.index].source].uri; pic = sharp(await sharp(path.join(dir, uri)).resize(S, S).removeAlpha().raw().toBuffer(), { raw: { width: S, height: S, channels: 3 } });
      const T = fs.readdirSync(path.join(dir, 'textures')), base = path.basename(uri).replace(/_(diff|col).*$/i, ''), ao = T.find(t => t.startsWith(base + '_arm')) || T.find(t => t.startsWith(base + '_ao'));
      if (ao) { const A = await sharp(path.join(dir, 'textures', ao)).resize(S, S).removeAlpha().raw().toBuffer(), P = await pic.raw().toBuffer(), n = A.length / (S * S); for (let i = 0; i < S * S; i++) { const k = 0.25 + 0.75 * A[i * n] / 255, w = n > 2 ? 1 + 0.35 * A[i * n + 2] / 255 : 1; for (let j = 0; j < 3; j++) P[i * 3 + j] = Math.min(255, P[i * 3 + j] * k * w); } pic = sharp(P, { raw: { width: S, height: S, channels: 3 } }); }
    } else pic = sharp({ create: { width: S, height: S, channels: 3, background: { r: f[0] * 255, g: f[1] * 255, b: f[2] * 255 } } });
    lay.push({ input: await pic.png().extend({ top: 2, bottom: 2, left: 2, right: 2, extendWith: 'copy' }).toBuffer(), left: q.x, top: q.y });
  }
  const out = {}; let bytes = 0;
  for (const name in L) {
    const [asset, tris, filt, tiles, hang] = L[name], g = G[asset], dir = path.join(src, asset), bufs = g.buffers.map(b => fs.readFileSync(path.join(dir, b.uri)));
    const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], A = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType], sz = A.BYTES_PER_ELEMENT, st = v.byteStride || n * sz, b = bufs[v.buffer], o0 = (v.byteOffset || 0) + (a.byteOffset || 0), o = new Float64Array(a.count * n);
      for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) { const q = o0 + k * st + j * sz; o[k * n + j] = A === Float32Array ? b.readFloatLE(q) : sz === 4 ? b.readUInt32LE(q) : sz === 2 ? b.readUInt16LE(q) : b[q]; } return o; };
    const parts = new Map();
    const walk = (i, M) => { const n = g.nodes[i], W = mul(M, trs(n));
      if (n.mesh !== undefined && (!filt || filt.test(n.name))) for (const p of g.meshes[n.mesh].primitives) {
        const m = g.materials[p.material], q = want.get(asset + '/' + m.name), key = Object.keys(tiles).find(k => m.name.includes(k)); if (!q || key === undefined || !tiles[key]) continue;
        const o = parts.get(q) || { P: [], N: [], U: [], I: [] }; parts.set(q, o); const b = o.P.length / 3, P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), U = acc(p.attributes.TEXCOORD_0), I = acc(p.indices);
        for (let k = 0; k < P.length; k += 3) { for (let r = 0; r < 3; r++) o.P.push(W[r] * P[k] + W[4 + r] * P[k + 1] + W[8 + r] * P[k + 2] + W[12 + r]); const v = [0, 1, 2].map(r => W[r] * N[k] + W[4 + r] * N[k + 1] + W[8 + r] * N[k + 2]), l = Math.hypot(...v) || 1; o.N.push(v[0] / l, v[1] / l, v[2] / l); }
        for (const x of U) o.U.push(x); for (const x of I) o.I.push(x + b);
      }
      for (const c of n.children || []) walk(c, W); };
    for (const r of g.scenes[0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const o of parts.values()) for (let k = 0; k < o.P.length; k++) { const j = k % 3; if (o.P[k] < lo[j]) lo[j] = o.P[k]; if (o.P[k] > hi[j]) hi[j] = o.P[k]; }
    const big = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), u = big > 6 ? 0.1 : 1, c = [(lo[0] + hi[0]) / 2, hang ? hi[1] : lo[1], (lo[2] + hi[2]) / 2], tot = [...parts.values()].reduce((s, o) => s + o.I.length / 3, 0), V = [], X = []; let nv = 0, err = 0;
    for (const [q, o] of parts) {
      const P = Float32Array.from(o.P), n0 = P.length / 3, AT = new Float32Array(n0 * 5); for (let k = 0; k < n0; k++) { AT.set(o.N.slice(k * 3, k * 3 + 3), k * 5); AT.set(o.U.slice(k * 2, k * 2 + 2), k * 5 + 3); }
      let I = Uint32Array.from(o.I); const n = Math.max(12, Math.round(tris * o.I.length / 3 / tot)) * 3;
      if (I.length > n) { let r = MS.simplifyWithAttributes(I, P, 3, AT, 5, [0.12, 0.12, 0.12, 0.35, 0.35], null, n, 1, ['Prune', 'Permissive']); I = r[0]; err = Math.max(err, r[1]); if (I.length > n * 1.25) { r = MS.simplify(I, P, 3, n, 1, ['Prune', 'Permissive']); I = r[0]; err = Math.max(err, r[1]); } }
      const map = new Map(); for (const i of I) { let k = map.get(i); if (k === undefined) { k = nv++; map.set(i, k); const b = Buffer.alloc(16); for (let j = 0; j < 3; j++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round((P[i * 3 + j] - c[j]) * u * 1000))), j * 2); for (let j = 0; j < 3; j++) b.writeInt8(Math.max(-127, Math.min(127, Math.round(o.N[i * 3 + j] * 127))), 8 + j);
          const fr = x => { const y = x - Math.floor(x); return y; }, uu = fr(o.U[i * 2]), vv = fr(o.U[i * 2 + 1]); b.writeUInt16LE(Math.round((q.x + 2 + uu * (q.s - 4)) / AW * 65535), 12); b.writeUInt16LE(Math.round((q.y + 2 + vv * (q.s - 4)) / AH * 65535), 14); V.push(b); } X.push(k); }
    }
    const vb = Buffer.concat(V), ib = Buffer.from(Uint16Array.from(X).buffer); bytes += vb.length + ib.length;
    out[name] = { s: [0, 1, 2].map(j => +((hi[j] - lo[j]) * u).toFixed(3)), v: vb.toString('base64'), i: ib.toString('base64') };
    console.log(name.padEnd(12), out[name].s.join(' x '), 'tris', X.length / 3, 'verts', nv, 'err', err.toFixed(4));
  }
  const pic = await sharp({ create: { width: AW, height: AH, channels: 3, background: { r: 120, g: 112, b: 100 } } }).composite(lay).webp({ quality: 80, effort: 5 }).toBuffer(); if (process.argv[3]) fs.writeFileSync(process.argv[3], pic);
  const txt = '/* ---------- furniture from photo scans (CC0, Poly Haven), made by tools/make-noithat.js: do not edit by hand ---------- */\nconst NTD = ' + JSON.stringify({ tex: 'data:image/webp;base64,' + pic.toString('base64'), m: out }) + ';\n';
  fs.writeFileSync(path.join(__dirname, '..', 'src', '3y3-noithatdata.js'), txt); console.log('anh', pic.length >> 10, 'KB, luoi', bytes >> 10, 'KB, file', txt.length >> 10, 'KB');
})();
