/* Nén src/3z-xedata.js không mất gì: đỉnh và tam giác của xe ghi theo hiệu số (delta + zigzag + số byte thay đổi), rồi base64.
   Chạy sau tools/make-xe.py: node tools/nen-xe.js. Bên đọc: xePart trong src/3z2-xethat.js. Chạy lại trên file đã nén thì bỏ qua. */
const fs = require('fs'), path = require('path'), vm = require('vm'), F = path.join(__dirname, '..', 'src', '3z-xedata.js');
const text = fs.readFileSync(F, 'utf8'), head = text.slice(0, text.indexOf('const XED')), c = {}; vm.createContext(c); vm.runInContext(text + ';this.X=XED', c);
const X = c.X; let was = text.length, n = 0;
const zz = d => d < 0 ? -2 * d - 1 : 2 * d, push = (o, v) => { while (v > 127) { o.push(v & 127 | 128); v >>>= 7; } o.push(v); };
for (const k in X) for (const q in X[k].p) {
  const P = X[k].p[q]; if (P.z) continue; const b = Buffer.from(P.v, 'base64'), N = b.length / 14 | 0, o = [], ib = Buffer.from(P.i, 'base64'), I = P.w === 2 ? new Uint16Array(ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.length)) : new Uint32Array(ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.length));
  // vertices in the order the triangles use them (neighbours in space come after each other)
  const at = new Int32Array(N).fill(-1), ord = []; for (const i of I) if (at[i] < 0) { at[i] = ord.length; ord.push(i); } for (let i = 0; i < N; i++) if (at[i] < 0) { at[i] = ord.length; ord.push(i); }
  // seven columns, each the difference to the vertex before
  const col = [[0, 2, 1], [2, 2, 1], [4, 2, 1], [6, 1, 0], [7, 1, 0], [8, 1, 0], [10, 2, 0], [12, 2, 0]];
  for (const [off, sz] of col) { let p = 0; for (const i of ord) { const v = sz === 1 ? b.readInt8(i * 14 + off) : off < 6 ? b.readInt16LE(i * 14 + off) : b.readUInt16LE(i * 14 + off); push(o, zz(v - p)); p = v; } }
  // triangles: how far below the newest vertex so far (0 = the next new one)
  let top = 0; const oi = []; for (const i of I) { const j = at[i]; push(oi, top - j); if (j === top) top++; }
  for (let i = 0; i < N; i++) if (b[i * 14 + 9]) throw Error('byte 9 có dữ liệu');
  X[k].p[q] = { ...P, z: 1, N, M: I.length, v: Buffer.from(o).toString('base64'), i: Buffer.from(oi).toString('base64') }; n++;
}
const out = head + 'const XED = ' + JSON.stringify(X) + ';\n'; fs.writeFileSync(F, out); console.log(n, 'phần,', (was / 1e6).toFixed(1), 'MB còn', (out.length / 1e6).toFixed(1), 'MB');
