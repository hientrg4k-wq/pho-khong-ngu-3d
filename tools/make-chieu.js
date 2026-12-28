/* Đóng gói thư viện hiệu ứng Eteru VFX (SunneV, Apache 2.0) và Three.js (MIT) thành src/3z4-chieudata.js, một file cho game.
   Chạy: node tools/make-chieu.js <thư mục kho Eteru-ThreeJS-VFX> [đường dẫn babelBundle.js của Playwright]
   Không cài thêm gì: Babel có sẵn trong Playwright đọc mã, phần ghép tự viết ở đây: gộp mọi module vào một phạm vi, bỏ thứ không
   dùng, bỏ chú thích, rút ngắn tên biến. Bỏ hẳn: giao diện, bản vẽ phẳng 2D, nhạc, âm thanh, game sinh tồn. Giữ mọi mẫu 3D. */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]), BB = process.argv[3] || require.resolve('playwright/lib/transform/babelBundle.js'), OUT = process.argv[4] || path.join(__dirname, '..', 'src', '3z4-chieudata.js');
const { babelParse, traverse } = require(BB);
const ENTRY = path.join(ROOT, 'src', '__game.js');
const entry = `import './runtime.js'
import {effects,byId} from './catalog/collection.js'
import {createVFX,windAt} from './engine/engine.js'
import {stateFor} from './core/document/state.js'
import {Scene,WebGLRenderer,WebGLRenderTarget,Camera,PerspectiveCamera,Matrix4,Vector3,Group,AmbientLight,HemisphereLight,DirectionalLight,DataTexture,DepthTexture,HalfFloatType,NoToneMapping,LinearSRGBColorSpace,ShaderChunk} from 'three'
globalThis.ETERU={effects,byId,createVFX,windAt,stateFor,T:{Scene,WebGLRenderer,WebGLRenderTarget,Camera,PerspectiveCamera,Matrix4,Vector3,Group,AmbientLight,HemisphereLight,DirectionalLight,DataTexture,DepthTexture,HalfFloatType,NoToneMapping,LinearSRGBColorSpace,ShaderChunk}}
`;
const STUB = [/[\\/]engine[\\/]flat[\\/]/, /[\\/]src[\\/]ui[\\/]/, /[\\/]i18n[\\/]/, /[\\/]src[\\/]survival[\\/]/];
const mods = new Map(), order = [], die = m => { throw Error(m); };
const res = (from, s) => s === 'three' ? path.join(ROOT, 'vendor', 'three.module.min.js') : s.startsWith('.') ? path.resolve(path.dirname(from), s) : die('module lạ ' + s + ' trong ' + from);
// shaders are text in back quotes: drop their comments and the spaces at the line ends
const glsl = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^:"'])\/\/[^\n]*/g, '$1').replace(/[ \t]*\n[ \t\n]*/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/ ?([=+*,;{}()<>]) ?/g, (m, c, o, z) => /#[^\n]*$/.test(z.slice(0, o)) ? m : c);
const isGL = s => /\bgl_|\bvec[234]\b|\bfloat |\buniform |\bvarying /.test(s);

/* ---------- read ---------- */
function load(f) {
  if (mods.has(f)) return mods.get(f);
  const M = { f, id: mods.size, imp: new Map(), exp: new Map(), star: [], st: [], names: new Map() }; mods.set(f, M);
  if (STUB.some(r => r.test(f))) { M.stub = true; return M; }
  let src = f === ENTRY ? entry : fs.readFileSync(f, 'utf8'); if (f.endsWith('.json')) src = 'export default ' + JSON.stringify(JSON.parse(src));
  M.src = src; const ast = M.ast = babelParse(src, f.replace(/\.json$/, '.js'), true), deps = [];
  for (const n of ast.program.body) if (n.source && /^(Import|Export)/.test(n.type)) { n.M = load(res(f, n.source.value)); deps.push(n.M); }
  order.push(M); return M;
}
load(ENTRY);

/* ---------- the top names of all modules, one short name each ---------- */
const AL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', AN = AL + '0123456789_';
const RES = new Set('do if in of as is for let new try var get set NaN'.split(' '));
const top = i => { let s = '$', n = i; do { s += AN[n % 62]; n = Math.floor(n / 62); } while (n); return s; };
const loc = i => { if (i < 52) return AL[i]; i -= 52; return AL[i % 52] + AN[Math.floor(i / 52) % 63] + (i >= 3276 ? die('quá nhiều biến') : ''); };
const E = new Map();   // short name → { M, stmt }: what defines it
let tops = 0, nsN = 0; const nsNeed = new Map();
for (const M of order) {
  traverse(M.ast, { Program(p) { M.scope = p.scope; p.stop(); } });
  for (const [n, b] of Object.entries(M.scope.bindings)) if (b.kind !== 'module') M.names.set(n, top(tops++));
  for (const n of M.ast.program.body) {
    if (n.type === 'ImportDeclaration') for (const s of n.specifiers) M.imp.set(s.local.name, [n.M, s.type === 'ImportNamespaceSpecifier' ? '*' : s.type === 'ImportDefaultSpecifier' ? 'default' : s.imported.name || s.imported.value]);
    else if (n.type === 'ExportAllDeclaration') M.star.push(n.M);
    else if (n.type === 'ExportNamedDeclaration') {
      if (n.declaration) { const d = n.declaration; if (d.id) M.exp.set(d.id.name, [M, d.id.name, 1]); else for (const v of d.declarations) for (const q of idsOf(v.id)) M.exp.set(q, [M, q, 1]); }
      else for (const s of n.specifiers) { const e = s.exported.name || s.exported.value; if (s.type === 'ExportNamespaceSpecifier') M.exp.set(e, [n.M, '*']); else M.exp.set(e, n.source ? [n.M, s.local.name || s.local.value] : [M, s.local.name, 1]); }
    } else if (n.type === 'ExportDefaultDeclaration') { const d = n.declaration; if (d.id && /Declaration$/.test(d.type)) M.exp.set('default', [M, d.id.name, 1]); else { M.names.set('*default', top(tops++)); M.exp.set('default', [M, '*default', 1]); } }
  }
}
function idsOf(p) { return p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(q => idsOf(q.type === 'RestElement' ? q.argument : q.value)) : p.type === 'ArrayPattern' ? p.elements.flatMap(q => q ? idsOf(q) : []) : p.type === 'AssignmentPattern' ? idsOf(p.left) : p.type === 'RestElement' ? idsOf(p.argument) : []; }
// what an exported name of a module is in the end: { n: short name } or { ns: module } or { stub }
function find(M, name, seen = new Set()) {
  if (M.stub) return { stub: true }; if (name === '*') return { ns: M };
  const k = M.id + '|' + name; if (seen.has(k)) return null; seen.add(k);
  const e = M.exp.get(name); if (e) return e[2] ? local(e[0], e[1], seen) : find(e[0], e[1], seen);
  if (name !== 'default') for (const s of M.star) { const r = find(s, name, seen); if (r) return r; }
  return null;
}
function local(M, n, seen) { if (M.names.has(n)) return { n: M.names.get(n) }; const i = M.imp.get(n); return i ? find(i[0], i[1], seen) : null; }
const allExp = (M, S = new Set(), seen = new Set()) => { if (seen.has(M) || M.stub) return S; seen.add(M); for (const k of M.exp.keys()) S.add(k); for (const s of M.star) for (const k of allExp(s, new Set(), seen)) if (k !== 'default') S.add(k); return S; };
const nsName = M => { if (!nsNeed.has(M)) nsNeed.set(M, '$_n' + nsN++); return nsNeed.get(M); };
const KNOWN = { 'Object.freeze': 1, 'Object.assign': 1, 'Object.fromEntries': 1, 'Object.entries': 1, 'Object.keys': 1, 'Object.values': 1, 'Math.sqrt': 1, 'Math.sin': 1, 'Math.cos': 1, 'Math.pow': 1, 'String.raw': 1 };
const pure = n => !n || /Literal$/.test(n.type) && n.type !== 'TemplateLiteral' || /^(Identifier|ArrowFunctionExpression|FunctionExpression)$/.test(n.type) || n.type === 'TemplateLiteral' && n.expressions.every(pure)
  || n.type === 'ArrayExpression' && n.elements.every(pure) || n.type === 'ObjectExpression' && n.properties.every(q => q.type === 'ObjectMethod' || q.type === 'ObjectProperty' && (!q.computed || pure(q.key)) && pure(q.value) || q.type === 'SpreadElement' && pure(q.argument))
  || n.type === 'SpreadElement' && pure(n.argument) || n.type === 'UnaryExpression' && pure(n.argument) || /^(Binary|Logical)Expression$/.test(n.type) && pure(n.left) && pure(n.right) || n.type === 'ConditionalExpression' && pure(n.test) && pure(n.consequent) && pure(n.alternate)
  || n.type === 'MemberExpression' && pure(n.object) && (!n.computed || pure(n.property)) || /^Class/.test(n.type) && pure(n.superClass) && n.body.body.every(b => !b.static || b.type === 'ClassMethod' || pure(b.value)) || n.type === 'ParenthesizedExpression' && pure(n.expression)
  || n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && KNOWN[n.callee.object.name + '.' + n.callee.property.name] && n.arguments.every(pure)
  || n.type === 'NewExpression' && (/^(Set|Map|WeakMap|WeakSet|Float32Array|Uint8Array)$/.test(n.callee.name) || n.callee.type === 'MemberExpression' && n.callee.object.name === 'T' && /^(Vector|Matrix|Color|Quaternion|Euler|Plane|Box|Sphere)/.test(n.callee.property.name)) && n.arguments.every(pure);

/* ---------- rename, cut: a list of [from, to, text] over the text of each module ---------- */
const units = [];   // { M, code, def: [names], use: Set, pure }
for (const M of order) {
  const src = M.src, ed = [], refs = [];   // refs: [position, short name]
  const put = (a, b, s) => ed.push([a, b, s]), at = new Map();
  const say = (id, r, short) => {   // one place where a name stands
    let s; if (!r) die('không thấy tên ' + id.name + ' trong ' + M.f); if (r.stub) s = '$_0'; else if (r.ns) { if (r.ns.stub) s = '$_0'; else { s = nsName(r.ns); refs.push([id.start, s]); } } else { s = r.n; refs.push([id.start, s]); }
    put(id.start, id.end, short ? id.name + ':' + s : s);
  };
  // names that no local variable may take: globals the module uses
  const glob = new Set([...Object.keys(M.scope.globals), ...RES, 'arguments', 'undefined']);
  const nameOf = new Map();   // binding → new name
  const isShort = (path) => path.parentPath && path.parentPath.isObjectProperty() && path.parentPath.node.shorthand;
  const done = new Set();
  traverse(M.ast, {
    Scope(p) {
      const S = p.scope; if (done.has(S)) return; done.add(S); if (S === M.scope) { S._k = 0; return; }
      let k = S.parent._k || 0; for (const n of Object.keys(S.bindings)) { let nn; do nn = loc(k++); while (glob.has(nn)); nameOf.set(S.bindings[n], nn); } S._k = k;
    },
  });
  // `var` in a block belongs to the function above, blocks beside it must not take its names: number the scopes from the top down (done above), a parent always before its children
  const fix = (path, id) => {
    if (done.has(id)) return; done.add(id);
    const par = path.parentPath, b = (/^(Function|Class)Declaration$/.test(par.node.type) && par.node.id === id ? par.scope.parent : path.scope).getBinding(id.name), sh = isShort(path) || par.isAssignmentPattern() && par.node.left === id && isShort(par);
    if (sh && par.isObjectProperty() && par.node.key === id && par.node.value !== id && par.node.value.start === id.start && par.node.value.type === 'Identifier') { done.add(par.node.value); }
    if (!b) return;
    if (b.scope === M.scope) {
      if (b.kind === 'module') {
        const [mm, nn] = M.imp.get(id.name);
        if (nn === '*' && !mm.stub && par.isMemberExpression() && par.node.object === id && !par.node.computed) { const r = find(mm, par.node.property.name); if (r && r.n) { refs.push([id.start, r.n]); put(par.node.start, par.node.end, r.n); return; } }
        say(id, find(mm, nn), sh);
      } else say(id, { n: M.names.get(id.name) }, sh);
    } else { const s = nameOf.get(b); put(id.start, id.end, sh ? id.name + ':' + s : s); }
  };
  traverse(M.ast, {
    Identifier(p) {
      const id = p.node, q = p.parentPath, n = q.node; if (/^(Import|Export)(Default|Namespace)?Specifier$/.test(n.type)) return;
      if (q.isMemberExpression() && n.property === id && !n.computed || q.isOptionalMemberExpression() && n.property === id && !n.computed) return;
      if ((q.isObjectProperty() || q.isObjectMethod() || q.isClassMethod() || q.isClassProperty() || q.isClassPrivateProperty()) && n.key === id && !n.computed && !(q.isObjectProperty() && n.shorthand)) return;
      if (q.isObjectProperty() && n.shorthand && n.key === id && n.value !== id) { if (n.value.type === 'Identifier' && n.value.start === id.start) { fixShort(p, n.value); } return; }
      if (q.isLabeledStatement() || q.isBreakStatement() || q.isContinueStatement() || q.isMetaProperty() || q.isPrivateName()) return;
      fix(p, id);
    },
    TemplateLiteral(p) { const L = p.node.quasis; if (!isGL(L.map(z => z.value.raw).join(' '))) return; for (const z of L) { const v = glsl(z.value.raw); if (v !== z.value.raw) put(z.start, z.end, v); } },
    CallExpression(p) { if (p.node.callee.type === 'Import') put(p.node.start, p.node.end, 'Promise.reject()'); },
    ImportExpression(p) { put(p.node.start, p.node.end, 'Promise.reject()'); },
    MetaProperty(p) { if (p.node.meta.name === 'import') put(p.node.start, p.node.end, '({url:""})'); },
  });
  function fixShort(p, id) { const b = p.scope.getBinding(id.name); if (done.has(id)) return; done.add(id); if (!b) return; const s = b.scope === M.scope ? null : nameOf.get(b); if (s) return put(id.start, id.end, id.name + ':' + s); if (b.kind === 'module') { const [mm, nn] = M.imp.get(id.name); say(id, find(mm, nn), true); } else say(id, { n: M.names.get(id.name) }, true); }
  // text that must stay as it is (strings, templates, regular expressions), comments go
  const keep = []; traverse(M.ast, { StringLiteral(p) { keep.push([p.node.start, p.node.end]); }, DirectiveLiteral(p) { keep.push([p.node.start, p.node.end]); }, RegExpLiteral(p) { keep.push([p.node.start, p.node.end]); }, TemplateElement(p) { keep.push([p.node.start, p.node.end]); } });
  for (const c of M.ast.comments || []) put(c.start, c.end, c.loc.start.line !== c.loc.end.line ? '\n' : ' ');
  const K = keep.map(q => [...q, null]).filter(q => !ed.some(e => e[0] === q[0] && e[1] === q[1])).concat(ed).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const squeeze = s => s.replace(/[ \t\r]*\n\s*/g, '\n').replace(/[ \t]+/g, ' ').replace(/ ?([=*,;{}()<>?:&|[\]!%]|(?<![+] ?)[+](?! ?[+])) ?/g, '$1');
  const cut = (a, b) => { let o = '', i = a; for (const [x, y, s] of K) { if (x < i || y > b) { if (x >= b) break; continue; } if (x >= b) break; o += squeeze(src.slice(i, x)); o += s === null ? src.slice(x, y) : s; i = y; } return o + squeeze(src.slice(i, b)); };
  const uses = (a, b) => new Set(refs.filter(r => r[0] >= a && r[0] < b).map(r => r[1]));
  const unit = (n, code, def, p, a = n.start, b = n.end) => units.push({ M, code, def, use: uses(a, b), pure: p });
  for (const n0 of M.ast.program.body) {
    let n = n0; if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration') continue;
    if (n.type === 'ExportNamedDeclaration') { if (!n.declaration) continue; n = n.declaration; }
    if (n.type === 'ExportDefaultDeclaration') { const d = n.declaration, nn = M.names.get('*default'); if (nn) { unit(d, `const ${nn}=` + cut(d.start, d.end), [nn], pure(d)); continue; } n = d; }
    if (n.type === 'VariableDeclaration') for (const v of n.declarations) unit(v, n.kind + ' ' + cut(v.start, v.end), idsOf(v.id).map(q => M.names.get(q)), v.id.type === 'Identifier' && pure(v.init));
    else if (/^(Function|Class)Declaration$/.test(n.type)) unit(n, cut(n.start, n.end), [M.names.get(n.id.name)], n.type[0] === 'F' || pure(n));
    else unit(n, cut(n.start, n.end), [], false);
  }
  M.src = M.ast = null;
}
/* ---------- keep what is reached ---------- */
for (const [M, s] of nsNeed) { const L = []; const use = new Set(); for (const k of allExp(M)) { const r = find(M, k); if (r && r.n) { L.push(`get ${/^[\w$]+$/.test(k) ? k : JSON.stringify(k)}(){return ${r.n}}`); use.add(r.n); } } units.push({ ns: true, code: `const ${s}={${L.join(',')}}`, def: [s], use, pure: true }); }
const by = new Map(); for (const u of units) for (const d of u.def) by.set(d, u);
const live = new Set(), Q = units.filter(u => !u.pure); for (const u of Q) live.add(u); while (Q.length) for (const d of Q.pop().use) { const u = by.get(d); if (u && !live.has(u)) { live.add(u); Q.push(u); } }
const L = units.filter(u => u.ns && live.has(u)).concat(units.filter(u => !u.ns && live.has(u)));
const js = L.map(u => u.code).join('\n').replace(/\n;/g, ';');
const head = '/* Eteru VFX (c) SunneV, Apache License 2.0, github.com/SunneV/Eteru-ThreeJS-VFX; Three.js (c) three.js authors, MIT; NixieFX (c) Avetis Zakharyan, MIT; Watercolor plants (c) 00GameDevs, MIT.\n   Changed: joined and shortened by tools/make-chieu.js (do not edit by hand); no editor, no 2D painters, no sounds. */\n';
const all = head + '(()=>{const $_0=()=>{};\n' + js + '\n})();\n';
fs.writeFileSync(OUT, all);
console.log(`${mods.size} module, ${[...mods.values()].filter(m => m.stub).length} bỏ, giữ ${L.length}/${units.length} khối, ${(Buffer.byteLength(all) / 1e6).toFixed(2)} MB`);
const S = {}; for (const u of L) if (u.M) { const k = path.relative(ROOT, u.M.f).split(path.sep).slice(0, 3).join('/'); S[k] = (S[k] || 0) + u.code.length; } console.log(Object.entries(S).sort((a, b) => b[1] - a[1]).slice(0, 28).map(q => q[0] + ' ' + (q[1] / 1e3 | 0)).join(' · '));
