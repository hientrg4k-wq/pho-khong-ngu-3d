// Minimal binary FBX 7.4 writer (no libraries): meshes with normals, vertex colours and one
// material per colour, under a named root. Reads in Blender, Unity, Unreal and three.js.
// Units: centimetres (UnitScaleFactor 1), Y up, the model's front toward +Z.
'use strict';
const zlib = require('zlib');

// ---- node tree ----
// N(name, props, children); N('Properties70', [P(..), ..]) takes a list of nodes as its children
const N = (name, props = [], children = []) => (props.length && props[0].name !== undefined ? { name, props: [], children: props } : { name, props, children });
const I = v => ({ t: 'I', v }), L = v => ({ t: 'L', v }), D = v => ({ t: 'D', v }), S = v => ({ t: 'S', v }), C = v => ({ t: 'C', v });
const Ad = v => ({ t: 'd', v }), Ai = v => ({ t: 'i', v });
// Properties70 entry: P name type label flags values...
const P = (name, type, label, flags, ...vals) => N('P', [S(name), S(type), S(label), S(flags), ...vals]);

function encProp(p) {
  switch (p.t) {
    case 'I': { const b = Buffer.alloc(5); b.write('I', 0); b.writeInt32LE(p.v, 1); return b; }
    case 'L': { const b = Buffer.alloc(9); b.write('L', 0); b.writeBigInt64LE(BigInt(p.v), 1); return b; }
    case 'D': { const b = Buffer.alloc(9); b.write('D', 0); b.writeDoubleLE(p.v, 1); return b; }
    case 'C': { const b = Buffer.alloc(2); b.write('C', 0); b.writeUInt8(p.v ? 1 : 0, 1); return b; }
    case 'S': { const s = Buffer.from(p.v, 'binary'); const b = Buffer.alloc(5); b.write('S', 0); b.writeUInt32LE(s.length, 1); return Buffer.concat([b, s]); }
    case 'd': case 'i': {
      const n = p.v.length, raw = Buffer.alloc(n * (p.t === 'd' ? 8 : 4));
      for (let k = 0; k < n; k++) p.t === 'd' ? raw.writeDoubleLE(p.v[k], k * 8) : raw.writeInt32LE(p.v[k], k * 4);
      const big = raw.length > 128, data = big ? zlib.deflateSync(raw) : raw, h = Buffer.alloc(13);
      h.write(p.t, 0); h.writeUInt32LE(n, 1); h.writeUInt32LE(big ? 1 : 0, 5); h.writeUInt32LE(data.length, 9);
      return Buffer.concat([h, data]);
    }
  }
  throw new Error('prop type ' + JSON.stringify(p).slice(0, 200));
}
const SENTINEL = Buffer.alloc(13);
function encNode(n, off) {
  const props = Buffer.concat(n.props.map(encProp)), name = Buffer.from(n.name, 'binary');
  let pos = off + 13 + name.length + props.length; const kids = [];
  for (const c of n.children) { const b = encNode(c, pos); kids.push(b); pos += b.length; }
  const sent = n.children.length || !n.props.length;
  if (sent) pos += 13;
  const h = Buffer.alloc(13); h.writeUInt32LE(pos, 0); h.writeUInt32LE(n.props.length, 4); h.writeUInt32LE(props.length, 8); h.writeUInt8(name.length, 12);
  return Buffer.concat([h, name, props, ...kids, ...(sent ? [SENTINEL] : [])]);
}
function encFile(nodes) {
  const head = Buffer.concat([Buffer.from('Kaydara FBX Binary  \0', 'binary'), Buffer.from([0x1a, 0x00]), (() => { const b = Buffer.alloc(4); b.writeUInt32LE(7400); return b; })()]);
  const parts = [head]; let off = head.length;
  for (const n of nodes) { const b = encNode(n, off); parts.push(b); off += b.length; }
  parts.push(SENTINEL); off += 13;
  const foot = [Buffer.from('fabcab09d0c8d466b176fb831cf7267e', 'hex'), Buffer.alloc(4)]; off += 20;
  let pad = ((off + 15) & ~15) - off; if (pad === 0) pad = 16;
  const ver = Buffer.alloc(4); ver.writeUInt32LE(7400);
  foot.push(Buffer.alloc(pad), ver, Buffer.alloc(120), Buffer.from('f85a8c6adef5d97eece90ce3758f290b', 'hex'));
  return Buffer.concat([...parts, ...foot]);
}

// ---- scene ----
// meshes: [{ name, parent (index or -1), pos [x,y,z] cm, mesh?: { v: [x,y,z..] cm, n: [..], c: [r,g,b..] 0-1,
//   tri: [a,b,c..], mat: [index per triangle] }, mats?: [{ name, col [r,g,b], emit?, gloss? }] }]
function writeFBX(rootName, objects) {
  let nextId = 1000000;
  const id = () => nextId++;
  const conn = [], objs = [];
  const rootId = id();
  objs.push(N('Model', [L(rootId), S(rootName + '\0\x01Model'), S('Null')], [N('Version', [I(232)]), N('Properties70', [P('Lcl Translation', 'Lcl Translation', '', 'A', D(0), D(0), D(0))]), N('Shading', [C(true)]), N('Culling', [S('CullingOff')])]));
  conn.push(N('C', [S('OO'), L(rootId), L(0)]));
  const ids = [];
  let nModel = 1, nGeo = 0, nMat = 0;
  for (const o of objects) {
    const mid = id(); ids.push(mid); nModel++;
    objs.push(N('Model', [L(mid), S(o.name + '\0\x01Model'), S(o.mesh ? 'Mesh' : 'Null')], [
      N('Version', [I(232)]),
      N('Properties70', [P('Lcl Translation', 'Lcl Translation', '', 'A', D(o.pos[0]), D(o.pos[1]), D(o.pos[2])), P('DefaultAttributeIndex', 'int', 'Integer', '', I(0)), P('InheritType', 'enum', '', '', I(1))]),
      N('Shading', [C(true)]), N('Culling', [S('CullingOff')])]));
    conn.push(N('C', [S('OO'), L(mid), L(o.parent >= 0 ? ids[o.parent] : rootId)]));
    if (!o.mesh) continue;
    const m = o.mesh, gid = id(); nGeo++;
    const pvi = [], nrm = [], colIdx = [];
    for (let t = 0; t < m.tri.length; t += 3) {
      const a = m.tri[t], b = m.tri[t + 1], c = m.tri[t + 2];
      pvi.push(a, b, -c - 1);
      for (const k of [a, b, c]) { nrm.push(m.n[k * 3], m.n[k * 3 + 1], m.n[k * 3 + 2]); colIdx.push(k); }
    }
    const cols = []; for (let k = 0; k < m.c.length / 3; k++) cols.push(m.c[k * 3], m.c[k * 3 + 1], m.c[k * 3 + 2], 1);
    objs.push(N('Geometry', [L(gid), S(o.name + '\0\x01Geometry'), S('Mesh')], [
      N('Properties70'),
      N('GeometryVersion', [I(124)]),
      N('Vertices', [Ad(m.v)]),
      N('PolygonVertexIndex', [Ai(pvi)]),
      N('LayerElementNormal', [I(0)], [N('Version', [I(101)]), N('Name', [S('')]), N('MappingInformationType', [S('ByPolygonVertex')]), N('ReferenceInformationType', [S('Direct')]), N('Normals', [Ad(nrm)])]),
      N('LayerElementColor', [I(0)], [N('Version', [I(101)]), N('Name', [S('Mau')]), N('MappingInformationType', [S('ByPolygonVertex')]), N('ReferenceInformationType', [S('IndexToDirect')]), N('Colors', [Ad(cols)]), N('ColorIndex', [Ai(colIdx)])]),
      N('LayerElementMaterial', [I(0)], [N('Version', [I(101)]), N('Name', [S('')]), N('MappingInformationType', [S('ByPolygon')]), N('ReferenceInformationType', [S('IndexToDirect')]), N('Materials', [Ai(m.mat)])]),
      N('Layer', [I(0)], [N('Version', [I(100)]),
        N('LayerElement', [], [N('Type', [S('LayerElementNormal')]), N('TypedIndex', [I(0)])]),
        N('LayerElement', [], [N('Type', [S('LayerElementColor')]), N('TypedIndex', [I(0)])]),
        N('LayerElement', [], [N('Type', [S('LayerElementMaterial')]), N('TypedIndex', [I(0)])])]),
    ]));
    conn.push(N('C', [S('OO'), L(gid), L(mid)]));
    for (const mt of o.mats) {
      const tid = id(); nMat++;
      const e = mt.emit || 0, sp = mt.gloss ? 0.6 : 0.15;
      objs.push(N('Material', [L(tid), S(mt.name + '\0\x01Material'), S('')], [
        N('Version', [I(102)]), N('ShadingModel', [S('phong')]), N('MultiLayer', [I(0)]),
        N('Properties70', [
          P('DiffuseColor', 'Color', '', 'A', D(mt.col[0]), D(mt.col[1]), D(mt.col[2])), P('DiffuseFactor', 'Number', '', 'A', D(1)),
          P('EmissiveColor', 'Color', '', 'A', D(mt.col[0] * e), D(mt.col[1] * e), D(mt.col[2] * e)), P('EmissiveFactor', 'Number', '', 'A', D(e ? 1 : 0)),
          P('SpecularColor', 'Color', '', 'A', D(sp), D(sp), D(sp)), P('SpecularFactor', 'Number', '', 'A', D(1)), P('Shininess', 'Number', '', 'A', D(mt.gloss ? 60 : 12)),
          P('Opacity', 'Number', '', 'A', D(1))])]));
      conn.push(N('C', [S('OO'), L(tid), L(mid)]));
    }
  }
  const now = new Date();
  const nodes = [
    N('FBXHeaderExtension', [], [N('FBXHeaderVersion', [I(1003)]), N('FBXVersion', [I(7400)]), N('EncryptionType', [I(0)]),
      N('CreationTimeStamp', [], [N('Version', [I(1000)]), N('Year', [I(now.getUTCFullYear())]), N('Month', [I(now.getUTCMonth() + 1)]), N('Day', [I(now.getUTCDate())]), N('Hour', [I(0)]), N('Minute', [I(0)]), N('Second', [I(0)]), N('Millisecond', [I(0)])]),
      N('Creator', [S('Pho Khong Ngu 3D exporter')])]),
    N('FileId', [{ t: 'S', v: Buffer.from('28b32ae4e20a1ae1a4c8df3d1d6e8c47', 'hex').toString('binary') }]),
    N('CreationTime', [S('1970-01-01 10:00:00:000')]),
    N('Creator', [S('Pho Khong Ngu 3D exporter')]),
    N('GlobalSettings', [], [N('Version', [I(1000)]), N('Properties70', [
      P('UpAxis', 'int', 'Integer', '', I(1)), P('UpAxisSign', 'int', 'Integer', '', I(1)), P('FrontAxis', 'int', 'Integer', '', I(2)), P('FrontAxisSign', 'int', 'Integer', '', I(1)),
      P('CoordAxis', 'int', 'Integer', '', I(0)), P('CoordAxisSign', 'int', 'Integer', '', I(1)), P('OriginalUpAxis', 'int', 'Integer', '', I(1)), P('OriginalUpAxisSign', 'int', 'Integer', '', I(1)),
      P('UnitScaleFactor', 'double', 'Number', '', D(1)), P('OriginalUnitScaleFactor', 'double', 'Number', '', D(1)),
      P('AmbientColor', 'ColorRGB', 'Color', '', D(0), D(0), D(0)), P('DefaultCamera', 'KString', '', '', S('Producer Perspective')),
      P('TimeMode', 'enum', '', '', I(11)), P('TimeSpanStart', 'KTime', 'Time', '', L(0)), P('TimeSpanStop', 'KTime', 'Time', '', L(46186158000)), P('CustomFrameRate', 'double', 'Number', '', D(24))])]),
    N('Documents', [], [N('Count', [I(1)]), N('Document', [L(999999), S(''), S('Scene')], [N('Properties70'), N('RootNode', [L(0)])])]),
    N('References'),
    N('Definitions', [], [N('Version', [I(100)]), N('Count', [I(1 + nModel + nGeo + nMat)]),
      N('ObjectType', [S('GlobalSettings')], [N('Count', [I(1)])]), N('ObjectType', [S('Model')], [N('Count', [I(nModel)])]),
      N('ObjectType', [S('Geometry')], [N('Count', [I(nGeo)])]), N('ObjectType', [S('Material')], [N('Count', [I(nMat)])])]),
    N('Objects', [], objs),
    N('Connections', [], conn),
  ];
  return encFile(nodes);
}

// a game mesh (x forward, y up, z right; 1 unit = 10 cm) to FBX space (Y up, front +Z, cm),
// one material per distinct colour. parts: [{ P, N, C (from Geo), ic, tint [r,g,b], kind }]
// kind names the material group: 'son' (paint), 'kinh' (glass), 'den_truoc', 'den_sau', ...
function gameToMesh(parts, glass) {
  const v = [], n = [], c = [], tri = [], mat = [], mats = [], key = {};
  for (const p of parts) {
    const base = v.length / 3, vc = p.P.length / 3;
    for (let k = 0; k < vc; k++) {
      const x = p.P[k * 3], y = p.P[k * 3 + 1], z = p.P[k * 3 + 2];
      v.push(-z * 10, y * 10, x * 10);
      let nx = p.N[k * 4] / 127, ny = p.N[k * 4 + 1] / 127, nz = p.N[k * 4 + 2] / 127; const l = Math.hypot(nx, ny, nz) || 1;
      n.push(-nz / l, ny / l, nx / l);
      const t = p.tint || [1, 1, 1];
      c.push(Math.min(1, p.C[k * 4] / 255 * t[0]), Math.min(1, p.C[k * 4 + 1] / 255 * t[1]), Math.min(1, p.C[k * 4 + 2] / 255 * t[2]));
    }
    for (let t = 0; t < p.ic; t += 3) {
      const a = p.I[t], col = [c[(base + a) * 3], c[(base + a) * 3 + 1], c[(base + a) * 3 + 2]];
      const isGlass = glass && p.kind === 'chi_tiet' && Math.abs(p.C[a * 4] - glass[0]) < 2 && Math.abs(p.C[a * 4 + 1] - glass[1]) < 2 && Math.abs(p.C[a * 4 + 2] - glass[2]) < 2;
      const baked = p.bakedDetail && (p.C[a * 4] < 245 || p.C[a * 4 + 1] < 245 || p.C[a * 4 + 2] < 245);   // a colour built into the mesh (eyes, lips, soles)
      const kind = isGlass ? 'kinh' : baked ? 'chi_tiet' : p.kind, q = col.map(x => Math.round(x * 50) / 50), k = kind + ':' + q.join(',');
      if (!(k in key)) { key[k] = mats.length; mats.push({ name: kind + '_' + String(mats.filter(m => m.kind === kind).length + 1).padStart(2, '0'), kind, col: q, emit: kind.startsWith('den') ? 0.6 : 0, gloss: kind === 'son' || kind === 'kinh' }); }
      tri.push(base + p.I[t], base + p.I[t + 1], base + p.I[t + 2]); mat.push(key[k]);
    }
  }
  // the materials by kind: paint first, then glass, lights, the rest
  const order = ['son', 'kinh', 'den_truoc', 'den_sau'];
  const rank = m => { const i = order.indexOf(m.kind); return i < 0 ? order.length : i; };
  const sorted = mats.map((m, i) => [m, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]);
  const remap = []; sorted.forEach(([m, i], j) => { remap[i] = j; });
  for (const m of sorted.map(s => s[0])) if (mats.filter(x => x.kind === m.kind).length === 1) m.name = m.kind;
  return { mesh: { v, n, c, tri, mat: mat.map(i => remap[i]) }, mats: sorted.map(s => s[0]) };
}

module.exports = { writeFBX, gameToMesh };
