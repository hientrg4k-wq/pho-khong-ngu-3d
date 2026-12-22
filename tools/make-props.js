// Street things from photo scans (CC0, Poly Haven, polyhaven.com) for src/3y-propdata.js: rubbish bin, bags, boxes, crates,
// air-conditioner units, switch boxes, hydrant, flower pots, plastic chair, tyre, bench, planter, barrier...
// One picture (2048x2048, squares of 512 or 256) and light meshes: position int16 (1/100 game unit), normal, uv.
//   NODE_PATH=<sharp, meshoptimizer> node tools/make-props.js <folder with <asset>/m.gltf, 1k> [preview.webp]
const fs = require('fs'), path = require('path'), sharp = require('sharp'), src = process.argv[2];
// name: [asset, triangles, node name filter, { material name part: [column, row, squares of 256] }]
const L = {
  ac: ['exterior_aircon_unit', 560, /^(?!.*rust)/, { '': [0, 0, 2] }],
  bin: ['metal_trash_can', 460, /^(?!.*rust)/, { '': [2, 0, 2] }],
  bag: ['trashbag', 420, null, { '': [4, 0, 2] }],
  box: ['cardboard_box_01', 160, null, { '': [6, 0, 2] }],
  money: ['pachira_aquatica_01', 1000, /_b$/, { leaves: [0, 2, 2], bark: [3, 5, 1] }],
  cab: ['utility_box_02', 420, null, { '': [2, 2, 2] }],
  cabB: ['utility_box_01', 380, null, { '': [4, 2, 2] }],
  chair: ['plastic_monobloc_chair_01', 520, null, { '': [6, 2, 2] }],
  hydrant: ['fire_hydrant', 520, /^(?!.*aged)/, { '': [0, 4, 2] }],
  pot1: ['potted_plant_01', 900, null, { leaves: [4, 4, 2], pot: [2, 4, 1] }],
  pot2: ['potted_plant_02', 640, null, { leaves: [6, 4, 2], pot: [2, 5, 1] }],
  tyre: ['old_tyre', 260, null, { '': [3, 4, 1] }],
  wood: ['wooden_crate_01', 300, null, { '': [0, 6, 2] }],
  bench: ['painted_wooden_bench', 360, null, { '': [2, 6, 2] }],
  planter: ['planter_box_01', 360, null, { '': [4, 6, 2] }],
  barrier: ['concrete_road_barrier', 300, null, { '': [6, 6, 2] }],
};
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const trs = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
(async () => {
  const { MeshoptSimplifier: MS } = require('meshoptimizer'); await MS.ready;
  const lay = [], out = {}, T = 256;
  for (const name in L) {
    const [asset, want, filt, tiles] = L[name], dir = path.join(src, asset), g = JSON.parse(fs.readFileSync(path.join(dir, 'm.gltf'))), bufs = g.buffers.map(b => fs.readFileSync(path.join(dir, b.uri)));
    const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], A = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType], sz = A.BYTES_PER_ELEMENT, st = v.byteStride || n * sz, b = bufs[v.buffer], o0 = (v.byteOffset || 0) + (a.byteOffset || 0), o = new A(a.count * n);
      for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) { const q = o0 + k * st + j * sz; o[k * n + j] = A === Float32Array ? b.readFloatLE(q) : sz === 4 ? b.readUInt32LE(q) : sz === 2 ? b.readUInt16LE(q) : b[q]; } return o; };
    const parts = {}; let first = null;
    const walk = (i, M) => { const n = g.nodes[i], W = mul(M, trs(n));
      if (n.mesh !== undefined && (!filt || filt.test(n.name))) {
        for (const p of g.meshes[n.mesh].primitives) {
          const mn = g.materials[p.material].name; if (filt && /rust|aged/.test(mn)) continue;
          const key = Object.keys(tiles).find(k => mn.includes(k)); if (key === undefined) continue;
          const o = parts[key] || (parts[key] = { P: [], N: [], U: [], I: [], mat: g.materials[p.material] }), b = o.P.length / 3, P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), U = acc(p.attributes.TEXCOORD_0), I = acc(p.indices);
          for (let k = 0; k < P.length; k += 3) { for (let r = 0; r < 3; r++) { o.P.push(W[r] * P[k] + W[4 + r] * P[k + 1] + W[8 + r] * P[k + 2] + W[12 + r]); } const v = [0, 1, 2].map(r => W[r] * N[k] + W[4 + r] * N[k + 1] + W[8 + r] * N[k + 2]), l = Math.hypot(...v) || 1; o.N.push(...v.map(q => q / l)); }
          for (const q of U) o.U.push(q); for (const q of I) o.I.push(q + b); first = first || n.name;
        }
      }
      for (const c of n.children || []) walk(c, W); };
    for (const r of g.scenes[0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const tot = Object.values(parts).reduce((s, o) => s + o.I.length / 3, 0), V = [], X = []; let nv = 0, err = 0; const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], keep = [];
    for (const key in parts) {
      const o = parts[key], leaf = key === 'leaves', share = Object.keys(parts).length > 1 ? (leaf ? 0.75 : 0.25) : 1, P = Float32Array.from(o.P), AT = new Float32Array(P.length / 3 * 5);
      for (let k = 0; k < P.length / 3; k++) { AT.set(o.N.slice(k * 3, k * 3 + 3), k * 5); AT.set(o.U.slice(k * 2, k * 2 + 2), k * 5 + 3); }
      let I = Uint32Array.from(o.I), n = Math.round(want * share) * 3;
      let r = MS.simplifyWithAttributes(I, P, 3, AT, 5, leaf ? [0.05, 0.05, 0.05, 0.3, 0.3] : [0.1, 0.1, 0.1, 0.4, 0.4], null, n, 1, leaf ? [] : ['Prune', 'Permissive']); I = r[0]; err = Math.max(err, r[1]);
      if (I.length > n * 1.25) { r = MS.simplify(I, P, 3, n, 1, ['Prune', 'Permissive']); I = r[0]; err = Math.max(err, r[1]); }
      if (I.length > n * 1.4 && leaf) { const tri = I.length / 3, st = tri / (n / 3), J = []; for (let k = 0; k < n / 3; k++) { const t = Math.floor(k * st) * 3; J.push(I[t], I[t + 1], I[t + 2]); } I = Uint32Array.from(J); }
      keep.push([o, I, tiles[key]]);
      const im = g.images[g.textures[o.mat.pbrMetallicRoughness.baseColorTexture.index].source].uri, S = tiles[key][2] * T - 8, al = fs.readdirSync(path.join(dir, 'textures')).find(f => leaf && /leaves_alpha|leaves_opacity/i.test(f));
      let pic = sharp(path.join(dir, im)).resize(S, S).removeAlpha(); if (al) pic = pic.joinChannel(await sharp(path.join(dir, 'textures', al)).resize(S, S).greyscale().raw().toBuffer(), { raw: { width: S, height: S, channels: 1 } });
      lay.push({ input: await pic.png().extend({ top: 4, bottom: 4, left: 4, right: 4, extendWith: 'copy' }).toBuffer(), left: tiles[key][0] * T, top: tiles[key][1] * T }); if (leaf) console.log('  alpha', al);
    }
    for (const [o, I] of keep) for (const i of I) for (let c = 0; c < 3; c++) { bb[c] = Math.min(bb[c], o.P[i * 3 + c]); bb[3 + c] = Math.max(bb[3 + c], o.P[i * 3 + c]); }
    const mx = (bb[0] + bb[3]) / 2, mz = (bb[2] + bb[5]) / 2;
    for (const [o, I, t] of keep) { const map = new Map(), S = (t[2] * T - 8) / 2048;
      for (const i of I) { if (!map.has(i)) { map.set(i, nv++); const p = [o.P[i * 3] - mx, o.P[i * 3 + 1] - bb[1], o.P[i * 3 + 2] - mz], fr = v => v < 0 || v > 1 ? v - Math.floor(v) : v;
        const b = Buffer.alloc(16); p.forEach((v, c) => b.writeInt16LE(Math.round(v * 1000), c * 2)); for (let c = 0; c < 3; c++) b.writeInt8(Math.round(o.N[i * 3 + c] * 127), 8 + c);
        b.writeUInt16LE(Math.round((t[0] / 8 + 4 / 2048 + fr(o.U[i * 2]) * S) * 65535), 12); b.writeUInt16LE(Math.round((t[1] / 8 + 4 / 2048 + fr(o.U[i * 2 + 1]) * S) * 65535), 14); V.push(b); } X.push(map.get(i)); } }
    out[name] = { s: [0, 1, 2].map(c => +(bb[3 + c] - bb[c]).toFixed(3)), v: Buffer.concat(V).toString('base64'), i: Buffer.from(Uint16Array.from(X).buffer).toString('base64') };
    console.log(name, tot, '->', X.length / 3, 'tris', nv, 'verts', 'err', err.toFixed(3), out[name].s.join(' x '), first);
  }
  const img = await sharp({ create: { width: 2048, height: 2048, channels: 4, background: { r: 90, g: 90, b: 85, alpha: 1 } } }).composite(lay.map(l => ({ ...l, blend: 'over' }))).png().toBuffer();
  // leaves: alpha must replace, not blend
  const raw = await sharp(img).raw().toBuffer(); for (const l of lay) { const { data, info } = await sharp(l.input).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) { const s = (y * info.width + x) * 4, d = ((l.top + y) * 2048 + l.left + x) * 4; for (let c = 0; c < 4; c++) raw[d + c] = data[s + c]; } }
  const w = await sharp(raw, { raw: { width: 2048, height: 2048, channels: 4 } }).webp({ quality: 74, alphaQuality: 60, effort: 6 }).toBuffer(); if (process.argv[3]) fs.writeFileSync(process.argv[3], w);
  const js = `/* ---------- street things from photo scans (CC0, Poly Haven), made by tools/make-props.js: do not edit by hand ---------- */\nconst PRD = ${JSON.stringify({ tex: 'data:image/webp;base64,' + w.toString('base64'), m: out })};\n`;
  fs.writeFileSync(path.join(__dirname, '..', 'src', '3y-propdata.js'), js); console.log(js.length >> 10, 'KB, picture', w.length >> 10);
})();
