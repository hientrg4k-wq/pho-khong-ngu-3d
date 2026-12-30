// The near clothing meshes can be checked without a browser or a GPU.
// Run from any directory with node test/tailor.js.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const scans = JSON.parse(read('3o-people.js').match(/const RPD = (\{.*?\});\n/)[1]);
const patterns = JSON.parse(read('3w0-patterns.js').match(/const RP_PATTERNS = (\{.*?\});\n/)[1]);
const b64Arr = (s, T) => new T(Uint8Array.from(Buffer.from(s, 'base64')).buffer);
const load = Function('RPD', 'RP_PATTERNS', 'b64Arr', 'LOWEND', read('3w1-tailor.js') + '\nreturn rpTailor;');
const stride = 28;

// A seam in the UV chart need not be a garment boundary. Count by position,
// independently of the source vertex numbers that describe those charts.
function checkLevel(source, out, level, encoded, name, sourceVertexCount) {
  const I = out.L[level], parts = out.parts[level], vertices = out.V.length / stride;
  const mask = Buffer.from(encoded, 'base64'), expected = [[], [], []];
  assert.equal(mask.length, Math.ceil(source.length / 12), name);
  for (let i = 0; i < source.length; i += 3) {
    const tri = i / 3, kind = mask[tri >> 2] >> (tri % 4 * 2) & 3;
    assert.ok(kind <= 2, name);
    expected[kind].push(source[i], source[i + 1], source[i + 2]);
  }
  assert.equal(parts.length, 3, name);
  assert.ok(I instanceof Uint16Array && I.every(i => i < vertices), name);
  const buf = Buffer.from(out.V.buffer, out.V.byteOffset, out.V.byteLength);
  const positions = new Map();
  function edge(i, j) {
    function xyz(k) {
      if (!positions.has(k)) positions.set(k, buf.toString('hex', k * stride, k * stride + 6));
      return positions.get(k);
    }
    const a = xyz(i), b = xyz(j);
    return a === b ? null : a < b ? a + b : b + a;
  }
  let offset = 0;
  for (const [kind, part] of parts.entries()) {
    const label = name + ' part ' + kind, original = expected[kind];
    assert.equal(part.start, offset * I.BYTES_PER_ELEMENT, label);
    assert.equal(part.surface, original.length, label);
    assert.ok(part.surface > 0 && part.count >= part.surface, label);
    const base = new Map(), edges = new Map();
    for (let j = 0; j < part.surface; j++) {
      const a = original[j], u = I[offset + j];
      assert.equal(buf[u * stride + 6], kind, label);
      if (!kind) { assert.equal(u, a, label); continue; }
      // Body vertices must stay independent. Cloth copies must retain their
      // bind positions, material IDs, both UV sets, bone indices and weights.
      assert.ok(u >= sourceVertexCount, label);
      if (!base.has(u)) {
        base.set(u, a);
        for (let k = 0; k < stride; k++) if (k < 6 || k >= 11)
          assert.equal(buf[u * stride + k], buf[a * stride + k], label);
      }
      assert.equal(base.get(u), a, label);
      const key = edge(a, original[j % 3 === 2 ? j - 2 : j + 1]);
      if (key) edges.set(key, (edges.get(key) || 0) + 1);
    }
    const boundary = new Set([...edges].filter(([, n]) => n % 2).map(([key]) => key));
    if (kind) assert.ok(boundary.size > 0, label);
    assert.equal(part.count - part.surface, 6 * boundary.size, label);
    // Every open edge needs exactly one pair of triangles back to the body.
    for (let j = part.surface; j < part.count; j += 6) {
      const [v, u, a, v2, a2, b] = I.subarray(offset + j, offset + j + 6);
      assert.ok(v === v2 && a === a2 && base.get(v) === b && base.get(u) === a, label);
      assert.equal(buf[u * stride + 7], 1, label);
      assert.equal(buf[v * stride + 7], 1, label);
      assert.ok(boundary.delete(edge(a, b)), label);
    }
    assert.equal(boundary.size, 0, label);
    offset += part.count;
  }
  assert.equal(offset, I.length, name);
}

assert.equal(scans.m.length, 8);
assert.deepEqual(Object.keys(patterns).sort(), scans.m.map(m => m.name).sort());
let checked = 0;
for (const mobile of [false, true]) {
  const tailor = load(scans, patterns, b64Arr, mobile);
  for (const m of scans.m) {
    const V = b64Arr(m.v, Uint8Array), original = m.l.map(s => b64Arr(s, Uint16Array));
    const name = m.name + (mobile ? ' mobile' : ' desktop');
    assert.equal(V.length, stride * m.nv, name);
    // The first two texels in the unused root bone store garment motion.
    for (let i = 0; i < V.length; i += stride) {
      for (let j = 0; j < 4; j++) if (V[i+20+j]) assert.notEqual(V[i+16+j],0, name+' weighted root');
      assert.equal(V[i+6] | V[i+7], 0, name+' garment byte conflict');
    }
    const out = tailor(m, V.slice(), original.map(I => I.slice()));
    assert.equal(out.V.length % stride, 0, name);
    assert.ok(out.V.length > V.length && out.V.length / stride <= 65536, name);
    assert.deepEqual(out.V.subarray(0, V.length), V, name);
    assert.equal(out.L.length, 4, name);
    for (let l = 0; l < 4; l++) {
      if (l >= 2 || (mobile && l === 0)) {
        assert.equal(out.parts[l], undefined, name);
        assert.deepEqual(out.L[l], original[l], name);
      } else {
        checkLevel(original[l], out, l, patterns[m.name][l], name + ' LOD ' + l, m.nv);
        checked++;
      }
    }
    // A different model with the same name (e.g. a zombie) must not inherit the cuts.
    const other = tailor({ name: m.name }, V, original);
    assert.equal(other.parts, null);
    assert.equal(other.V, V);
    assert.equal(other.L, original);
  }
}
console.log('PASS tailoring on ' + scans.m.length + ' scans, ' + checked + ' split levels across desktop and mobile');
