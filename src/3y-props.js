/* =====================================================================
   3y-props.js: things on the street and on the houses, from photo scans (3y-propdata.js, CC0 Poly Haven):
   air-conditioner units, flower pots, bins, rubbish bags, boxes, switch boxes, hydrants, chairs, tyres, benches...
   plus awnings, drain pipes, water tanks and shop boards built on the houses of 3n-kitmesh.js.
   Everything is placed with its own random numbers, so the old city stays exactly where it was.
   ===================================================================== */
const PR = { on: typeof PRD !== 'undefined', by: {}, n: 0, tex: null, ready: false, far: 0 };
// how big a thing is drawn compared with the scan (1 = real size; the game's metre is 10 units)
const PR_K = { ac: 1, bin: 0.95, bag: 1.15, box: 1.05, money: 1.5, cab: 1.15, cabB: 1.15, chair: 0.95, hydrant: 1, pot1: 1.05, pot2: 1, tyre: 1, wood: 1, bench: 1.2, planter: 1.2, barrier: 1.1 };
// a: which way its front (+z of the scan) looks; roll: lying on its side
function prPut(name, x, y, z, a, k, tint) {
  if (!PR.on) return;
  const s = 10 * (PR_K[name] || 1) * (k || 1), c = Math.cos(a), n = Math.sin(a), t = tint || 1;
  // scan axes → game: +z → (c, n), +x → (n, -c), +y up
  (PR.by[name] || (PR.by[name] = { list: [], m: null })).list.push({ x, z, r: 8 * (k || 1), M: [n * s, 0, c * s, x, 0, s, 0, y, -c * s, 0, n * s, z, t, t, t, 0] }); PR.n++;
}
function prInit() {
  if (!PR.on || !PR.n) return;
  gl.activeTexture(gl.TEXTURE0);
  PR.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, PR.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([120, 118, 112, 255]));
  const im = new Image(); im.onload = () => {
    let s = im; if (LOWEND) { s = cnv(1024, 1024); s.getContext('2d').drawImage(im, 0, 0, 1024, 1024); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, PR.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D);
    if (s !== im) s.width = s.height = 1;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 5);
    PR.ready = true;
  }; im.src = PRD.tex;
  const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  for (const name in PR.by) {
    const B = PR.by[name], D = PRD.m[name]; if (!D) { delete PR.by[name]; continue; }
    const b = bin(D.v), P = new Int16Array(b), N = new Int8Array(b), U = new Uint16Array(b), I = new Uint16Array(bin(D.i)), g = new Geo(true), nv = b.byteLength / 16;
    g.grow(nv, I.length);
    for (let i = 0; i < nv; i++) { g.v(P[i * 8] / 1000, P[i * 8 + 1] / 1000, P[i * 8 + 2] / 1000, [N[i * 16 + 8] / 127, N[i * 16 + 9] / 127, N[i * 16 + 10] / 127], [1, 1, 1, 0]); g.U[i * 2] = U[i * 8 + 6] / 65535; g.U[i * 2 + 1] = U[i * 8 + 7] / 65535; }
    for (const i of I) g.I[g.ic++] = i;
    B.m = glInst(g, Math.min(B.list.length, 700));
    // The objects are static. Index once for the main view, mirrors and shadows.
    B.cells = new Map();
    for (const h of B.list) {
      const id = Math.floor(h.x / 360) * 65536 + Math.floor(h.z / 360);
      if (!B.cells.has(id)) B.cells.set(id, []);
      B.cells.get(id).push(h);
    }
  }
}
function prFill(see, x, z, range) {
  const i0 = Math.floor((x - range) / 360), i1 = Math.floor((x + range) / 360);
  const j0 = Math.floor((z - range) / 360), j1 = Math.floor((z + range) / 360);
  for (const n in PR.by) {
    const B = PR.by[n], m = B.m; m.count = 0; m.upF = -1;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const cell = B.cells.get(i * 65536 + j);
      if (!cell) continue;
      for (const h of cell) {
        if (m.count >= m.max) break;
        if (see(h)) m.data.set(h.M, m.count++ * 16);
      }
    }
  }
}
function prDraw() {
  if (!PR.tex) return;
  const far = GFX.level === 'low' ? 260 : GFX.level === 'mid' ? 460 : GFX.ultra ? 890 : 700, ex = R3.eye[0], ez = R3.eye[2], pl = R3.planes;
  prFill(h => { const dx = h.x - ex, dz = h.z - ez; if (dx * dx + dz * dz > far * far) return false; for (const p of pl) if (p[0] * h.x + p[1] * h.M[7] + p[2] * h.z + p[3] < -h.r * 2) return false; return true; }, ex, ez, far);
  useProg(P_LITA);
  const u = P_LITA.u; gl.uniform1i(u.uInst, 1); gl.uniform1i(u.uTex, 2); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uDetK, 0); gl.uniform1f(u.uLeaf, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, PR.tex); gl.disable(gl.CULL_FACE);
  for (const n in PR.by) { const m = PR.by[n].m; if (!m.count) continue; instUpload(m); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.count); R3.calls++; R3.tris += m.tris * m.count; }
  gl.enable(gl.CULL_FACE); gl.uniform1i(u.uInst, 0);
}
function prDepth(cx, cz, reach) {
  if (!PR.tex || GFX.level === 'low') return;
  reach = Math.min(reach, 420);
  prFill(h => Math.abs(h.x - cx) < reach && Math.abs(h.z - cz) < reach, cx, cz, reach); for (const n in PR.by) depthInst(PR.by[n].m);
}

/* ---------- on the houses ---------- */
// the front of a house model seen from the street: per 10 cm square the nearest surface (metres, smaller = nearer) and its material
const PR_F = {};
function prFront(name) {
  if (PR_F[name]) return PR_F[name];
  const D = kitData(name), W = Math.ceil(D.size[0] * 10), H = Math.ceil(D.size[1] * 10), z = new Float32Array(W * H).fill(1e6), m = new Uint8Array(W * H), { P, M, I } = D;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], X = i => (P[i] - D.mn[0]) * 10, Y = i => (P[i + 1] - D.mn[1]) * 10;
    const ax = X(a), ay = Y(a), bx = X(b), by = Y(b), cx = X(c), cy = Y(c), den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-6) continue;
    for (let j = Math.max(0, Math.floor(Math.min(ay, by, cy))); j < Math.min(H, Math.ceil(Math.max(ay, by, cy))); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i < Math.min(W, Math.ceil(Math.max(ax, bx, cx))); i++) {
      const px = i + 0.5, py = j + 0.5, u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den, w = 1 - u - v;
      if (u < -0.01 || v < -0.01 || w < -0.01) continue;
      const d = u * P[a + 2] + v * P[b + 2] + w * P[c + 2], k = j * W + i; if (d < z[k]) { z[k] = d; m[k] = khMat(kitMatName(M[I[t]])); }
    }
  }
  // flat bits of wall big enough for an air conditioner (0.8 x 0.7 m), above the ground floor
  const spots = [];
  for (let j = 27; j < H - 14; j += 3) for (let i = 1; i < W - 9; i += 2) {
    const d = z[j * W + i]; if (d > 1e5) continue; let ok = true;
    for (let q = 0; q < 8 && ok; q += 1) for (let p = 0; p < 8; p += 1) { const k = (j + q) * W + i + p; if (Math.abs(z[k] - d) > 0.03 || m[k] >= 17) { ok = false; break; } }
    if (ok) spots.push([D.mn[0] + i / 10 + 0.4, j / 10, d]);
  }
  // the edge the awning hangs from: the nearest surface between 2.5 and 3 m up, over the middle of the front
  const row = []; for (let i = Math.floor(W * 0.2); i < W * 0.8; i++) { let d = 1e6; for (let j = 25; j < 31; j++) d = Math.min(d, z[j * W + i]); row.push(d); }
  row.sort((a, b) => a - b);
  // balconies: a front edge (the rail) with the wall well behind it a metre higher up
  const mid = j => { const L = []; for (let i = Math.floor(W * 0.2); i < W * 0.8; i++) L.push(z[j * W + i]); L.sort((a, b) => a - b); return L[L.length >> 1]; }, bal = [];
  for (let j = H - 14; j > 34; j--) { const a = mid(j), b = mid(j + 11); if (a < 1e5 && b < 1e5 && b - a > 0.4 && b - a < 2.2) { bal.push({ y: (j + 1) / 10, d: a, back: b }); j -= 22; } }
  let up = 1e6; for (let j = 37; j < Math.min(62, H); j++) for (let i = 0; i < W; i++) up = Math.min(up, z[j * W + i]);
  return (PR_F[name] = { bal, up, spots, aw: row[row.length >> 1] - row[0] < 0.25 ? row[0] : null, ground: (() => { let d = 1e6; for (let j = 1; j < 12; j++) for (let i = 1; i < W - 1; i++) d = Math.min(d, z[j * W + i]); return d; })() });
}
const PR_AWN = ['#b8352c', '#1f6b3a', '#24518f', '#c9782a', '#7d8a90', '#a3a9ac', '#8a3a2a'];
const PR_TRADE = [['TẠP HÓA', '#d23b2f'], ['CẮT TÓC NAM', '#1f5fb0'], ['SỬA XE MÁY', '#c98a14'], ['CƠM BÌNH DÂN', '#d2552a'], ['PHỞ BÒ', '#c23030'], ['BÚN CHẢ', '#1d7a44'], ['ĐIỆN NƯỚC', '#1f5fb0'], ['MAY ĐO', '#7a3f9a'], ['PHOTOCOPY', '#1f5fb0'], ['NHÀ NGHỈ', '#1d7a44'], ['BIA HƠI', '#c98a14'], ['TRÀ ĐÁ', '#1d7a44'], ['CẦM ĐỒ', '#c23030'], ['KHÓA - CHÌA', '#1f5fb0'], ['RỬA XE', '#1f5fb0'], ['GIẶT LÀ', '#2d7fa8'], ['HOA TƯƠI', '#b83c7a'], ['BÁNH MÌ', '#c98a14'], ['THUỐC TÂY', '#1d7a44'], ['KIM KHÍ', '#4a5058']];
// Project a shallow, lit display case beside a real shop entrance. Unlike a
// flat wall decal its side panels, projecting sill and lamps cast shadows.
// Use the stock painted into the first row of makeWindowTex, no new texture.
function prDisplay(g, h, Q, wd, ln, board) {
  const seed = h.o.sd >>> 0, f = h.f, r = h.ux, a = Math.atan2(r[1], r[0]);
  if (wd < 14 || ['vn_dangxay', 'vn_kinh', 'vn_gachmoc'].includes(h.name) || h.off) return;
  const width = Math.min(wd * 0.65, 14), x = (wd - width / 2 - 1) * (seed & 16 ? 1 : -1);
  const dark = [0.13, 0.16, 0.17, 18], timber = [0.47, 0.29, 0.17, 10], copper = [0.70, 0.47, 0.24, 18];
  const box = (u, d, l, w, y0, y1, c) => {
    const p = Q(u, d, 0);
    g.thin.rbox(p[0], p[2], a, l, w, y0, y1, c);
  };
  // Only the recess directly behind the display case needs to be covered.
  const lo = x - width / 2, hi = x + width / 2;
  box(x, -0.55, width + 1, 6.9, 0.25, 4.6, timber);
  box(x, -0.8, width + 0.65, 6.5, 4.6, 22, dark);
  for (const u of [lo, hi]) box(u, 2.7, 0.44, 0.74, 4.5, 22.3, copper);
  for (const v of [4.5, 22]) box(x, 2.8, width + 1.2, 1.1, v, v + 0.45, timber);
  const u0 = ((seed >> 6 & 7) + 0.06) / 8, u1 = u0 + 0.11;
  const n = [f[0], 0, f[1]];
  g.house.quad(Q(hi, 2.6, 4.8), Q(lo, 2.6, 4.8), Q(lo, 2.6, 22), Q(hi, 2.6, 22),
    n, [0.95, 0.93, 0.86, 20], [u0, 0.003, u1, 0.003, u1, 0.107, u0, 0.107]);
  const lamp = seed & 32 ? [1, 0.76, 0.42] : [0.73, 0.87, 0.91];
  // A continuous strip set just behind the front lip of the awning.
  g.glow.quad(Q(-wd, ln - 0.3, 22.3), Q(wd, ln - 0.3, 22.3),
    Q(wd, ln - 0.3, 22.72), Q(-wd, ln - 0.3, 22.72), n, lamp);
  if (!board || !(seed & 2)) return;
  // Double-sided blade readable while walking along the street.
  const pos = Q(x, 7.4, 37.2), side = [r[0], 0, r[1]], s = signSlot(board[0], board[1], 'shop');
  box(x, 7.4, 1.25, 14.8, 34.4, 39.8, dark);
  box(x, 0.3, 1.5, 2.1, 33.8, 40.4, copper);
  for (const dir of [-1, 1]) {
    const q = (d, y) => Q(x + dir * 0.68, 7.4 + d * dir, y);
    g.sign.quad(q(-6.9, 35), q(6.9, 35), q(6.9, 39.2), q(-6.9, 39.2),
      [side[0] * dir, 0, side[2] * dir], [1, 1, 1],
      [s.u0, s.v1, s.u1, s.v1, s.u1, s.v0, s.u0, s.v0]);
  }
  SIGNGLOW.push({ x: pos[0], y: pos[1], z: pos[2], s: 12, c: rgb01(board[1]) });
}

function prHouses() {
  if (!PR.on) return;
  const white = rgb01('#d8d8d2'), grey = rgb01('#8d9194'), dark = rgb01('#3b3e42'), steel = [0.78, 0.8, 0.82, 18], blue = [0.15, 0.36, 0.62, 18];
  for (const h of KH.all) {
    const o = h.o; if (!o.vn) continue;
    const F = prFront(h.name), rnd = mulberry32((hash3(h.x | 0, h.z | 0, 77) >>> 0) + 1), S = chunkAt(h.x, h.z).g.solid, SG = chunkAt(h.x, h.z).g, T = SG.thin;   // T: opens up between the camera and the player
    const W = (x, y, z) => [h.M[0] * x + h.M[2] * z + h.M[3], h.M[5] * y + h.M[7], h.M[8] * x + h.M[10] * z + h.M[11]], out = Math.atan2(h.f[1], h.f[0]), hw = h.D.size[0] / 2, r = h.ux, f = h.f;
    // air conditioners
    const na = F.spots.length ? (rnd() < 0.72 ? 1 : 0) + (rnd() < 0.35 ? 1 : 0) : 0;
    for (let k = 0, last = -9; k < na; k++) { const s = F.spots[Math.floor(rnd() * F.spots.length)]; if (Math.abs(s[1] - last) < 1) continue; last = s[1]; const p = W(s[0], s[1], s[2]); prPut('ac', p[0] + f[0] * 2, p[1], p[2] + f[1] * 2, out, 1, 0.8 + rnd() * 0.2); }
    // a drain pipe down one edge of the front, joints on it
    if (rnd() < 0.7) { const s = rnd() < 0.5 ? -1 : 1, p = W(s * (hw - 0.09), 0, F.ground), c = rnd() < 0.5 ? white : grey, top = h.top * (0.75 + rnd() * 0.2); S.cyl(p[0] + f[0] * 0.5, p[2] + f[1] * 0.5, h.M[7], top, 0.42, 6, c, c); for (let y = 14; y < top; y += 28) S.cyl(p[0] + f[0] * 0.5, p[2] + f[1] * 0.5, y, y + 1.3, 0.58, 6, c, c); }
    // on the roof: a steel or a blue plastic water tank on a stand
    if (rnd() < 0.75 && hw * h.sR > 13) { const p = W((rnd() - 0.5) * hw, 0, h.D.mx[2] * (0.35 + rnd() * 0.3)), y = roofAt(h, p[0], p[2]); if (y > 20) { const c = rnd() < 0.7 ? steel : blue, t = 5 + rnd() * 1.6; for (const [dx, dz] of [[-3.6, -3.6], [3.6, -3.6], [3.6, 3.6], [-3.6, 3.6]]) S.box(p[0] + dx - 0.35, y - 3, p[2] + dz - 0.35, p[0] + dx + 0.35, y + 5, p[2] + dz + 0.35, dark); S.box(p[0] - 4.2, y + 4.6, p[2] - 4.2, p[0] + 4.2, y + 5.2, p[2] + 4.2, dark); S.cyl(p[0], p[2], y + 5.2, y + 5.2 + t * 2.3, t, 14, c, c); S.cyl(p[0], p[2], y + 5.2 + t * 2.3, y + 6.8 + t * 2.3, t * 0.45, 10, c, c); } }
    const shop = !o.quiet && (rnd() < 0.55), aw = F.aw;
    const cafe = h.name === 'vn_gachmoc' || h.name === 'vn_kinh';
    if (cafe && !o.sign && !o.quiet) {
      const v = W(0, 3.09, h.name === 'vn_kinh' ? -5.5 : -5.03);
      prBoard(SG, h.name === 'vn_kinh' ? 'TRÀ SỮA' : 'CÀ PHÊ PHIN', h.name === 'vn_kinh' ? '#096853' : '#82462c', v, r, f, Math.min(29, hw * h.sR * 1.6));
    }
    if (aw !== null && shop) {
      // awning: striped canvas or a sheet of tin, held by two arms
      const p = W(0, 0, aw), y = 27.5, wd = hw * h.sR * 0.92, ln = 9 + rnd() * 5, c = rgb01(PR_AWN[Math.floor(rnd() * PR_AWN.length)]), tin = rnd() < 0.45, n = tin ? 1 : 8, nn = [f[0] * 0.3, 0.95, f[1] * 0.3], dn = [-nn[0], -0.95, -nn[2]];
      const Q = (u, w, yy) => [p[0] + r[0] * u + f[0] * w, yy, p[2] + r[1] * u + f[1] * w];
      for (let k = 0; k < n; k++) {
        const a = -wd + 2 * wd * k / n, b = -wd + 2 * wd * (k + 1) / n, cc2 = tin ? [c[0] * 0.8 + 0.1, c[1] * 0.8 + 0.1, c[2] * 0.8 + 0.1, 12] : k % 2 ? [0.86, 0.85, 0.8, 20] : [c[0], c[1], c[2], 20];
        T.quad(Q(a, 0, y), Q(b, 0, y), Q(b, ln, y - 3.4), Q(a, ln, y - 3.4), nn, cc2); T.quad(Q(a, 0, y - 0.15), Q(b, 0, y - 0.15), Q(b, ln, y - 3.55), Q(a, ln, y - 3.55), dn, cc2.map((v, i) => i < 3 ? v * 0.6 : v));
        if (!tin) T.quad(Q(a, ln, y - 5), Q(b, ln, y - 5), Q(b, ln, y - 3.4), Q(a, ln, y - 3.4), [f[0], 0, f[1]], cc2);
      }
      for (const s of [-1, 1]) { const q = Q(s * wd * 0.94, 0.3, y - 6); plank(T, q[0], q[1], q[2], out, 0.24, ln, 0.4, 0.4, grey); }
      // the shop's board over it
      let board;
      if (!o.sign && rnd() < 0.85) {
        board = PR_TRADE[Math.floor(rnd() * PR_TRADE.length)]; board = tvTrade(h.x, h.z, mulberry32(o.sd >>> 0)) || board;
        if (!cafe) prBoard(SG, board[0], board[1], Q(0, 0.5, y + 1.2), r, f, Math.min(wd * 1.9, 40));
      }
      if (Math.abs(F.ground - aw) * h.sF <= 3.75 && ((o.sd & 12) === 4 || dist2(h.x, h.z, START.x, START.y) < 640 * 640))
        prDisplay(SG, h, Q, wd, ln, board);
      if (benWeight(h.x,h.z) > .72 && !o.quiet && Math.abs(F.ground-aw)*h.sF <= 2.4)
        benWindow(SG,Q,wd,o.sd>>>0);
    }
    tvHouse(h, { F, W, SG, aw, hw, shop });   // Vietnamese detail and signs (3y7-nhaviet.js)
    // in front of the door: pots, a chair, boxes
    const g = W(0, 0, Math.min(F.ground, aw === null ? 1e6 : F.ground)), at = (u, w) => [g[0] + r[0] * u * h.sR * hw + f[0] * w, g[2] + r[1] * u * h.sR * hw + f[1] * w];
    const put = (nm, u, w, k, a) => { const q = at(u, w); if (!PV.asphalt(q[0], q[1])) prPut(nm, q[0], groundZ(q[0], q[1]), q[1], a === undefined ? rnd() * TAU : a, k); };
    if (rnd() < 0.6) for (const s of rnd() < 0.5 ? [-1, 1] : [rnd() < 0.5 ? -1 : 1]) { const t = rnd(); put(t < 0.34 ? 'pot1' : t < 0.67 ? 'pot2' : 'money', s * 0.84, 4, 0.85 + rnd() * 0.35); if (t >= 0.67) { const q = at(s * 0.84, 4); S.cyl(q[0], q[1], 0, 3.4, 2.4, 10, [0.62, 0.36, 0.26, 20], [0.2, 0.16, 0.12, 5]); } if (rnd() < 0.35) put('pot2', s * 0.6, 4, 0.7); }
    if (shop && rnd() < 0.35) { put('box', 0.45, 4.5, 1, out + rnd() * 0.5); if (rnd() < 0.6) put('box', 0.62, 4.2, 0.85, out + rnd()); if (rnd() < 0.4) put('wood', 0.25, 4, 1, out); }
    if (rnd() < 0.3) put('chair', -0.35 + rnd() * 0.3, 6, 1, out + rnd() - 0.5);
    if (shop && rnd() < 0.06) { put('tyre', 0.1, 1.6, 1, out); const q = at(-0.1, 4); prPut('tyre', q[0], groundZ(q[0], q[1]), q[1], out + 0.3, 1); }
  }
}
// the roof under (x, z): the highest level face of the model there
function roofAt(h, x, z) {
  const lx = ((x - h.M[3]) * h.ux[0] + (z - h.M[11]) * h.ux[1]) / h.sR, lz = -((x - h.M[3]) * h.f[0] + (z - h.M[11]) * h.f[1]) / h.sF, { P, I } = h.D; let best = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(den) < 1e-6) continue;
    const u = ((bz - cz) * (lx - cx) + (cx - bx) * (lz - cz)) / den, v = ((cz - az) * (lx - cx) + (ax - cx) * (lz - cz)) / den; if (u < 0 || v < 0 || u + v > 1) continue;
    best = Math.max(best, u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1]);
  }
  return best * h.sY + h.M[7];
}
// a painted sheet-metal shop board: p the middle of its foot, r along it, f outward
function prBoard(g, text, col, p, r, f, w) {
  const s = signSlot(text, col, TV_TRADES.has(text) ? 'hieu' : 'shop'), h = w / 4, t = 1, B = (u, y, o) => [p[0] + r[0] * u + f[0] * o, p[1] + y, p[2] + r[1] * u + f[1] * o], a = -w / 2, b = w / 2, fr = [0.55, 0.56, 0.58, 18];
  // r points right as seen from inside: from the street it runs right to left
  g.sign.quad(B(b, 0, t + 0.05), B(a, 0, t + 0.05), B(a, h, t + 0.05), B(b, h, t + 0.05), [f[0], 0, f[1]], [1, 1, 1], r[0] * -f[1] + r[1] * f[0] > 0 ? [s.u0, s.v1, s.u1, s.v1, s.u1, s.v0, s.u0, s.v0] : [s.u1, s.v1, s.u0, s.v1, s.u0, s.v0, s.u1, s.v0]);
  for (const [u0, u1, y0, y1] of [[a - 0.4, b + 0.4, -0.4, 0], [a - 0.4, b + 0.4, h, h + 0.4]]) { g.solid.quad(B(u0, y1, 0), B(u1, y1, 0), B(u1, y1, t), B(u0, y1, t), [0, 1, 0], fr); g.solid.quad(B(u0, y0, 0), B(u1, y0, 0), B(u1, y0, t), B(u0, y0, t), [0, -1, 0], fr); g.solid.quad(B(u0, y0, t), B(u1, y0, t), B(u1, y1, t), B(u0, y1, t), [f[0], 0, f[1]], fr); }
  for (const [u, d] of [[a, -1], [b, 1]]) g.solid.quad(B(u, 0, 0), B(u, 0, t), B(u, h, t), B(u, h, 0), [r[0] * d, 0, r[1] * d], fr);
}
/* ---------- along the pavements ---------- */
function prStreets() {
  if (!PR.on) return;
  const free = (x, y) => !PV.asphalt(x, y) && !solidAt(x, y) && !circAt(x, y, 3) && Math.abs(groundZ(x, y)) < 1.5;
  PV.poles.forEach((p, i) => {
    if (p.k === 2) return;
    const rnd = mulberry32(hash3(p.x | 0, p.y | 0, 91) >>> 0), c = Math.cos(p.a), s = Math.sin(p.a), n = [s * -p.sd, c * p.sd], road = Math.atan2(-n[1], -n[0]), at = (u, w) => [p.x + c * u + n[0] * w, p.y + s * u + n[1] * w];
    const put = (nm, u, w, a, k, r) => { const q = at(u, w); if (!free(q[0], q[1])) return false; prPut(nm, q[0], groundZ(q[0], q[1]), q[1], a, k); if (r) addCirc(q[0], q[1], r, 'post').thin = true; return true; };
    const t = rnd();
    if (t < 0.3) { put('bin', 7, 0.5, rnd() * TAU, 1, 2.6); for (let k = 0, m = 1 + Math.floor(rnd() * 3); k < m; k++) put('bag', 11.5 + k * 4.2, (rnd() - 0.5) * 3, rnd() * TAU, 0.8 + rnd() * 0.4); if (rnd() < 0.5) put('box', 9, 4.5, rnd() * TAU, 0.9); }
    else if (t < 0.46) for (let k = 0, m = 2 + Math.floor(rnd() * 3); k < m; k++) put('bag', 5 + k * 3.6, (rnd() - 0.5) * 3.4, rnd() * TAU, 0.75 + rnd() * 0.45);
    else if (t < 0.62) put(rnd() < 0.5 ? 'cab' : 'cabB', -9, 0.5, road + Math.PI, 1, 4);
    else if (t < 0.7) put('hydrant', 9, -1.5, road, 1, 1.8);
    else if (t < 0.8) put('planter', 12, 0, road, 1, 4);
  });
  for (const b of PR.benches || []) prPut('bench', b[0], b[1], b[2], b[3], 1);
}
