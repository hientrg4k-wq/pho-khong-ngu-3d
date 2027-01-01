/* ---------- cây lá thật ---------- */
// CÂY CỎ NHƯ THẬT (người dùng yêu cầu: đồ họa chân thực). Every crown is a dark heart (crown() in 3b-scene.js, it also
// throws the shadow far away) inside a cloud of cards with photographed leaves (3x-leafdata.js); pines are boughs,
// coconut palms real fronds. They sway in the wind (VS_LIT: uSway, the weight is the vertex alpha), let the sun
// through (FS_LIT: uLeaf) and cast leafy shadows (P_DEPTHA). Round the camera grass and wild plants grow on every
// piece of grassland. LEAF.on is off on weak machines: they keep the plain crowns.
const DET_SOFT = !LOWEND || PHONE_HI;   // hills with soft shading and material 10
const LEAF = { on: !LOWEND || PHONE_HI, tex: null, ready: false, quads: 0, opt: { tex: 2, map: null, leaf: 1 } };
// the squares of the picture: [column, row]
const LEAF_T = { broad: [0, 0], heart: [1, 0], feather: [2, 0], bloom: [3, 0], fir: [0, 1], grass: [1, 1], palm: [2, 1], bush: [3, 1] };
function leafInit() {
  if (!LEAF.on) return;
  const t = LEAF.tex = LEAF.opt.map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([110, 120, 90, 255]));
  const im = new Image();
  im.onload = () => {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 7);   // (smaller levels would mix the squares)
    LEAF.ready = true;
  };
  grassInit();
  im.src = LEAF_DATA;
}
// the game's greens are paint-box greens: pull them toward the olive of real leaves
function leafCol(c, k) { const l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, t = c[1] > c[0] && c[1] > c[2] ? 0.5 : 0.1; k = k || 1; return [Math.min(1, lerp(c[0], l * 0.86, t) * k), Math.min(1, lerp(c[1], l * 1.02, t) * k), Math.min(1, lerp(c[2], l * 0.5, t) * k)]; }
// one card: centre, half-size vectors U and V, a square of the picture turned by `turn` quarter turns; n: one normal or four
const _LU = [[0, 0], [1, 0], [1, 1], [0, 1]];
function leafCard(g, x, y, z, ux, uy, uz, vx, vy, vz, tile, turn, nf, cols, sw) {
  g.grow(4, 6); LEAF.quads++;
  const T = LEAF_T[tile], b = g.vc;
  for (let k = 0; k < 4; k++) {
    const a = _LU[k], p = a[0] * 2 - 1, q = a[1] * 2 - 1, w = _LU[(k + turn) & 3], X = x + ux * p + vx * q, Y = y + uy * p + vy * q, Z = z + uz * p + vz * q, c = cols(X, Y, Z, k);
    g.v(X, Y, Z, nf(X, Y, Z, k), [c[0], c[1], c[2], Math.round(255 * (typeof sw === 'number' ? sw : sw(k)))], (T[0] + 0.004 + w[0] * 0.992) / 4, (T[1] + 0.004 + (1 - w[1]) * 0.992) / 2);
  }
  g.I[g.ic++] = b; g.I[g.ic++] = b + 1; g.I[g.ic++] = b + 2; g.I[g.ic++] = b; g.I[g.ic++] = b + 2; g.I[g.ic++] = b + 3;
}
const leafRnd = (s, i, k) => (hash3(s, i, k) % 1000) / 1000;
// the leaves of one crown (radius r, squashed by sy); phones get fewer, larger cards
function leafCloud(cx, cy, cz, r, sy, col, seed, tile) {
  const g = chunkAt(cx, cz).g.leaf, n = Math.round(clamp(8 + r * 0.75, 9, 24) * (PHONE_HI ? 0.72 : LOWEND ? 0.55 : 1)), big = PHONE_HI ? 1.13 : LOWEND ? 1.28 : 1, c = leafCol(col), ry = r * sy;
  // Cooler, denser heart underneath and younger, warmer growth on the rim.
  const gold = (hash3(seed, 120, 3) % 100) * 0.002, tall = Math.max(1, ry * 2.2);
  tile = tile || (seed & 1 ? 'broad' : 'heart');
  const nf = (X, Y, Z) => { const a = (X - cx) / r, b = (Y - cy) / (ry * 1.1) + 0.25, d = (Z - cz) / r, l = Math.hypot(a, b, d) || 1; return [a / l, b / l, d / l]; };
  for (let i = 0; i < n; i++) {
    // points spread evenly over the ball (golden angle), a few of them deeper inside
    const h = 1 - (i + 0.5) / n * 1.8, a = i * 2.39996 + seed % 63, q = Math.sqrt(Math.max(0, 1 - h * h)), d = 0.59 + leafRnd(seed, i, 1) * 0.43;
    const dx = Math.cos(a) * q, dz = Math.sin(a) * q, x = cx + dx * r * d, y = cy + h * ry * d, z = cz + dz * r * d;
    // the card faces outward, tipped at random
    let nx = dx + leafRnd(seed, i, 2) - 0.5, ny = h * 0.8 + 0.35 + (leafRnd(seed, i, 3) - 0.5) * 0.9, nz = dz + leafRnd(seed, i, 4) - 0.5; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let ux = nz, uz = -nx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux, s = (r * (0.5 + leafRnd(seed, i, 5) * 0.2) + 1.6) * big, t = 0.86 + leafRnd(seed, i, 6) * 0.26;
    const cols = (X, Y, Z) => {
      const top = clamp(0.5 + (Y - cy) / tall, 0, 1), k = t * (0.46 + 0.66 * top);
      return [Math.min(1, c[0] * k * (0.84 + gold + top * 0.36)),
        Math.min(1, c[1] * k), Math.min(1, c[2] * k * (1.22 - top * 0.34))];
    };
    // The root of a twig follows the branch, its free end flutters farther.
    const bend = clamp((y - 8) / 90, 0.09, 0.78), w = s * (0.72 + d * 0.28);
    leafCard(g, x, y, z, ux * w, 0, uz * w, vx * s, vy * s, vz * s, tile,
      hash3(seed, i, 7) & 3, nf, cols, q => bend * (q > 1 ? 1.12 : 0.56));
  }
}
// a pine or fir from height z0: whorls of drooping boughs, shorter toward the tip; snow 0..1 whitens them
function firTree(x, y, z0, h, r, col, seed, snow) {
  const g = chunkAt(x, y).g.leaf, S = chunkAt(x, y).g.thin, bark = rgb01('#54412f'), base = leafCol(col, 1.15), W = Math.round(clamp(h / 9, 5, 9));
  S.cyl(x, y, z0, z0 + h * 0.4, 1.9, 6, bark); S.cyl(x, y, z0 + h * 0.4, z0 + h * 0.93, 0.9, 5, bark);
  S.cone(x, y, z0 + h * 0.2, z0 + h * 0.92, r * 0.42, 6, mul3(base, 0.4));   // the dark heart
  for (let w = 0; w < W; w++) {
    const f = w / (W - 1), yy = z0 + h * (0.17 + f * 0.7), R = r * (1.18 - f * 0.92), m = f > 0.8 ? 4 : 6;
    for (let k = 0; k < m; k++) {
      const a = k / m * TAU + w * 0.7 + leafRnd(seed, w, k) * 0.5, c = Math.cos(a), s = Math.sin(a), L = R * (0.85 + leafRnd(seed, w, k + 9) * 0.3), dr = L * (0.38 - f * 0.55), wd = L * 0.52;
      const t = 0.85 + leafRnd(seed, w, k + 20) * 0.3, sn = snow ? snow * (0.55 + 0.45 * leafRnd(seed, k, w)) : 0;
      // U: across the bough, V: from the trunk (v 0, the stem) out to its tip
      leafCard(g, x + c * L * 0.5, yy - dr * 0.5, y + s * L * 0.5, -s * wd, 0, c * wd, c * L * 0.5, -dr * 0.5, s * L * 0.5, 'fir', 0,
        (X, Y, Z, q) => { const o = q > 1 ? 0.75 : 0.35, l = Math.hypot(o, 0.75); return [c * o / l, 0.75 / l, s * o / l]; },
        (X, Y, Z, q) => { const k2 = t * (q > 1 ? 1.08 : 0.5); return [lerp(base[0] * k2, 0.95, sn), lerp(base[1] * k2, 0.97, sn), lerp(base[2] * k2, 1, sn)]; }, q => q > 1 ? 0.25 + f * 0.35 : f * 0.3);
    }
  }
  const tp = h * 0.2; for (const [ux, uz] of [[1, 0], [0, 1]]) leafCard(g, x, z0 + h * 0.9, y, ux * tp * 0.4, 0, uz * tp * 0.4, 0, tp * 0.55, 0, 'fir', 0, () => [0.2, 0.95, 0.2], () => snow ? [0.9, 0.93, 0.96] : base, 0.6);
}
// a coconut frond: two rows of leaflets hanging from a rib that arches out and down
function palmFrond(g, top, a, len, k, col) {
  const c = Math.cos(a), s = Math.sin(a), N = 5, wd = len * 0.3, T = LEAF_T.palm, up = 5 + (k % 3) * 3.5, down = 25 + (k % 4) * 7;
  const P = f => [top[0] + c * len * f * (1 - 0.12 * f), top[1] + up * Math.sin(Math.min(1, f * 1.6) * Math.PI / 2) - down * f * f, top[2] + s * len * f * (1 - 0.12 * f)];
  for (const sd of [-1, 1]) {
    g.grow((N + 1) * 2, N * 6); const b = g.vc; LEAF.quads += N;
    for (let j = 0; j <= N; j++) {
      const f = j / N, p = P(f), dr = wd * (0.35 + f * 0.35), sh = 0.72 + 0.4 * f, C = [Math.min(1, col[0] * sh), Math.min(1, col[1] * sh), Math.min(1, col[2] * sh), Math.round(40 + 200 * f)], v = (T[1] + 0.996 - f * 0.98) / 2;
      g.v(p[0], p[1], p[2], [0, 1, 0], C, (T[0] + 0.5) / 4, v);
      g.v(p[0] - s * sd * wd * 0.82, p[1] - dr, p[2] + c * sd * wd * 0.82, [-s * sd * 0.5, 0.86, c * sd * 0.5], C, (T[0] + (sd < 0 ? 0.006 : 0.994)) / 4, v);
    }
    for (let j = 0; j < N; j++) { const q = b + j * 2; for (const i of [0, 1, 3, 0, 3, 2]) g.I[g.ic++] = q + i; }
  }
}

/* ---------- cỏ quanh người chơi ---------- */
/* Two carpets of N x N cells of S units round the camera, kept as it moves (người dùng báo: "đi đến đâu cỏ mọc đến đấy"): one thick underfoot and one of
   wide tufts far out, up to 90 m. A tuft appears far away, where it is a few dots high, and each at its own distance, so nothing sprouts before one's feet. */
const GRASS = { mesh: null, far: null, bush: null, R: [] };
const grassRing = (S, N, seed) => ({ S, N, seed, fill: 0, key: new Int32Array(N * N).fill(-2147483648), d: new Float32Array(N * N * 8) });
function grassInit() {
  if (!LEAF.on) return;
  const mk = (tile, w, h, n, max) => {
    const g = new Geo(true);
    for (let k = 0; k < n; k++) { const a = k * Math.PI / n + 0.3, c = Math.cos(a), s = Math.sin(a), o = (k - (n - 1) / 2) * 1.3; leafCard(g, -s * o, h / 2 - 0.35, c * o, c * w, 0, s * w, 0, h / 2, 0, tile, 0, () => [0, 1, 0], (X, Y, Z, q) => { const t = q > 1 ? 1 : 0.55; return [t, t, t]; }, q => q > 1 ? 0.12 : 0); }
    return glInst(g, max);
  };
  GRASS.mesh = mk('grass', 6.2, 7.2, 3, 3600); GRASS.far = mk('grass', 15, 7.6, 2, 5200); GRASS.bush = mk('bush', 8, 8.5, 3, 900);
  GRASS.R = [grassRing(10, 64, 91), LOWEND ? grassRing(20, 72, 57) : grassRing(18, 100, 57)];
}
// what grows here: 0 nothing, 2 meadow, 3 wild (tall, with bushes); its colour in _GC
let _GC = [1, 1, 1];
function grassKind(x, y) {
  if (inMerge(x, y) && vpGarden(x, y)) return 0;
  if (inLandBox(x, y) && mergeRoadDist(x, y) < 7) return 0;
  if (trClear(x, y) || lhClear(x, y) || cvClear(x, y) || aerClear(x, y) || ghoClear(x, y)) return 0;   // the railway (6zzj-tauhoa.js)
  let kind = 0;
  if (kmIn(x, y) || kqIn(x, y, 8) || (Math.abs(x + 3230) < 52 && y > 4890 && y < 4960)) return 0;   // mown gardens (6zu-khumoi.js)
  if (x > -SHORE && x < SPAN + SHORE && y > -SHORE && y < SPAN + SHORE || (EAST_READY && x > EBOUND.x0 && x < EBOUND.x1 && y > EBOUND.y0 && y < EBOUND.y1)) {
    return 0;   // the city parks are mown: the photo lawn is enough
  } else if (x > BEACH.x0 - 10 && x < BEACH.x1 + 10 && y > BEACH.y0 - 10 && y < BEACH.y1 + 10) return 0;   // the bathing beach: sand
  else if (inLandBox(x, y)) {
    if (roadDist(x, y) < 7 || inMRiver(x, y) || landHeight(x, y) < -0.2) return 0;
    for (const p of PADDIES) if (x > p.x0 - 3 && x < p.x1 + 3 && y > p.y0 - 3 && y < p.y1 + 3) return 0;
    const h = groundZ(x, y); if (h > 0 && Math.hypot(_gnd.gx, _gnd.gy) > 0.85) return 0;
    _GC = h > 20 ? [0.25, 0.4, 0.17] : [0.38, 0.5, 0.24]; kind = h > 6 ? 3 : 2;
  } else {
    const i = Math.round((x - WG.ox) / WG.s), j = Math.round((y - WG.oy) / WG.s); if (!WGC || i < 1 || j < 1 || i >= WG.nx - 1 || j >= WG.ny - 1) return 0;
    const k = i + j * WG.nx; if ((WGC.m[k] !== 4 && WG.h[k] < 20) || WG.d[k] > -140) return 0;
    if (surfaceAt(x, y) !== SURF.dirt || !surfaceFar(x, y)) return 0;
    const h = groundZ(x, y); if (h > 0 && Math.hypot(_gnd.gx, _gnd.gy) > 0.85) return 0; if (h > 640) return 0;
    _GC = h > 40 ? [0.26, 0.4, 0.17] : [WGC.c[k * 3], WGC.c[k * 3 + 1], WGC.c[k * 3 + 2]]; kind = 3;
  }
  if (solidAt(x, y) || circAt(x, y, 3) || (ELEV_SURF && elevProbe(x, y, 0, 6).near)) return 0;
  return kind;
}
// (a road a few steps away: tufts are wide, keep them off the tarmac)
function surfaceFar(x, y) { return surfaceAt(x + 7, y) !== SURF.road && surfaceAt(x - 7, y) !== SURF.road && surfaceAt(x, y + 7) !== SURF.road && surfaceAt(x, y - 7) !== SURF.road; }
function grassDraw() {
  if (!LEAF.ready || !GRASS.mesh || !gfx().detail || R3.eye[1] > 900) return;
  GRASS.mesh.count = GRASS.far.count = GRASS.bush.count = 0; grassRun(GRASS.R[0], 60, 0); grassRun(GRASS.R[1], 0, GRASS.R[0].S * GRASS.R[0].N / 2);
  leafInst(GRASS.mesh); leafInst(GRASS.far); leafInst(GRASS.bush);
}
// one carpet: ahead = how far its middle lies before the camera; hole = the thick one's reach (0: this is the thick one)
function grassRun(G0, ahead, hole) {
  const S = G0.S, N = G0.N, ex0 = R3.eye[0], ez0 = R3.eye[2], ex = ex0 + R3.fwd[0] * ahead, ez = ez0 + R3.fwd[2] * ahead, ci = Math.floor(ex / S), cj = Math.floor(ez / S), H = N >> 1, R = H * S - S, D = G0.d, far = hole > 0;
  let budget = G0.fill < 3 ? 1e9 : far ? 420 : 300; G0.fill++;
  const fl = Math.hypot(R3.fwd[0], R3.fwd[2]) || 1, fx = R3.fwd[0] / fl, fz = R3.fwd[2] / fl, steep = Math.abs(R3.fwd[1]) > 0.75, side = R3.tanX * 1.15 / Math.max(0.35, fl);
  for (let j = cj - H; j < cj + H; j++) for (let i = ci - H; i < ci + H; i++) {
    const w = ((i % N) + N) % N + (((j % N) + N) % N) * N, key = i * 65536 + j, o = w * 8;
    if (G0.key[w] !== (key | 0)) {
      if (budget-- <= 0) continue;
      const h = hash3(i, j, G0.seed), x = (i + (h % 97) / 97) * S, y = (j + ((h >>> 7) % 97) / 97) * S, kind = grassKind(x, y), t = 0.8 + ((h >>> 14) % 50) / 120;
      G0.key[w] = key | 0; D[o] = x; D[o + 1] = y; D[o + 2] = kind; D[o + 3] = kind ? groundZ(x, y) || landHeight(x, y) : 0;
      const c = leafCol(_GC, 1.25 * t), dry = ((h >>> 20) % 10) / 34; D[o + 4] = Math.min(1, c[0] * (1 + dry)); D[o + 5] = c[1]; D[o + 6] = c[2]; D[o + 7] = (h >>> 9) % 1000;
    }
    const kind = D[o + 2]; if (!kind) continue;
    const dx = D[o] - ex0, dz = D[o + 1] - ez0; if (!steep) { const f = dx * fx + dz * fz; if (f < -14 || Math.abs(dz * fx - dx * fz) > f * side + 40) continue; }
    const dd = Math.hypot(D[o] - ex, D[o + 1] - ez); if (dd > R) continue;
    // each tuft comes in at a distance of its own, over a long stretch
    const q = D[o + 7], e = R * (far ? 0.72 + (q % 29) / 104 : 0.6 + (q % 29) / 73), grow = 1 - smoothstep(e * 0.62, e, dd), s = (kind === 2 ? 0.8 : 1) * (0.75 + (q % 31) / 60) * grow; if (s < 0.06) continue;
    if (far) { instPush(GRASS.far, D[o], D[o + 3], D[o + 1], q, 0, 0, s, D[o + 4], D[o + 5], D[o + 6], 0, 0.75 + (q % 17) / 45); continue; }
    if (kind === 3 && q % (GFX.ultra ? 12 : 23) === 0 || kind === 2 && q % (GFX.ultra ? 24 : 41) === 0) instPush(GRASS.bush, D[o], D[o + 3], D[o + 1], q, 0, 0, s * 1.35, D[o + 4] * 0.9, D[o + 5] * 0.95, D[o + 6], 0);
    else instPush(GRASS.mesh, D[o], D[o + 3], D[o + 1], q, 0, 0, s, D[o + 4], D[o + 5], D[o + 6], 0, 0.8 + (q % 17) / 40);
  }
}
function leafInst(m) {
  if (!m.count) return;
  leafState(P_LITA); const u = P_LITA.u;
  gl.uniform1i(u.uInst, 1); instUpload(m); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.count); gl.uniform1i(u.uInst, 0);
  R3.calls++; R3.tris += m.count * m.n / 3;
}
// how far things bend: a breeze, more in rain and storms
function windK() { return 1.1 + (R3.rain || 0) * 2.4 + (G.fog ? -0.4 : 0); }
function leafState(P) {
  if (R3.prog !== P) useProg(P);
  const u = P.u; gl.uniform1i(u.uInst, 0); gl.uniform1i(u.uTex, 2); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uDetK, 0);
  gl.uniform1f(u.uLeaf, 1); gl.uniform2f(u.uSway, R3.time, windK());
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, LEAF.tex);
}
function leavesDraw(mir) {
  if (!LEAF.on) return;
  gl.disable(gl.CULL_FACE);
  let any = false;
  for (const c of VIS) if (c.m.leaf) { if (!any) { leafState(P_LITA); any = true; } gl.bindVertexArray(c.m.leaf.vao); gl.drawElements(gl.TRIANGLES, c.m.leaf.n, c.m.leaf.type, 0); R3.calls++; R3.tris += c.m.leaf.tris; }
  ruLeaves();   // the forest (6zzd-rung.js)
  if (GFX.level !== 'low' && !mir) grassDraw();   // LOW (weak phones): leaves, but no grass and no leafy shadows
  if (R3.prog === P_LITA) { gl.uniform1f(P_LITA.u.uLeaf, 0); gl.uniform2f(P_LITA.u.uSway, 0, 0); }
  gl.enable(gl.CULL_FACE);
}
// leafy shadows (shadowPass): the chunks near the camera
function leavesDepth(vp, list) {
  if (!LEAF.on || !LEAF.ready || !list.length || GFX.level === 'low') return;
  gl.useProgram(P_DEPTHA.p); R3.prog = P_DEPTHA; P_DEPTHA.frame = -1;
  gl.uniformMatrix4fv(P_DEPTHA.u.uVP, false, vp); gl.uniformMatrix4fv(P_DEPTHA.u.uModel, false, R3.ident); gl.uniform1i(P_DEPTHA.u.uInst, 0); gl.uniform1i(P_DEPTHA.u.uMap, 0); gl.uniform2f(P_DEPTHA.u.uSway, R3.time, windK());
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, LEAF.tex); gl.disable(gl.CULL_FACE);
  for (const c of list) { gl.bindVertexArray(c.m.leaf.vao); gl.drawElements(gl.TRIANGLES, c.m.leaf.n, c.m.leaf.type, 0); R3.calls++; }
  gl.enable(gl.CULL_FACE);
}
