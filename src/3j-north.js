/* =========================================================
   MIỀN THIÊN NHIÊN: meshes (data and collision: 1e-north.js). The land slab coloured by landscape, the
   roads and the two sea bridges, the lookout squares with their name boards, then each landscape:
   swamp pools with mangroves, reeds and stilt houses; bamboo, a cliff with a waterfall into a pool;
   red mesas, a stone arch, cacti; pines round a lake with a pier and a cabin; snow peaks, snowy pines
   and a lodge; the volcano with its lava lake, lava rivers, a black rock field and lava pools.
   buildNorth is called from buildCity (3b-scene.js) after buildSouth, and uses its helpers (sRing...).
   Snowfall, the volcano's smoke and the waterfall's spray: northFx (called each frame from update).
   ========================================================= */
const NB_GROUND = { swamp: ['#4d5a33', 4], bamboo: ['#4c7834', 4], canyon: ['#b4673d', 5], pine: ['#3d5c32', 4], snow: ['#e9eef3', 7], volcano: ['#2e2a28', 8] };
function buildNorth(gl0) {
  const N0 = NORTH, L = gl0.land, asph = cc('asphalt'), line = cc('line'), bw = RW + 10;
  // the land: one slab per landscape, a muddy shore sloping into the sea all round
  const xs = [N0.x0, NX[1], NX[2], N0.x1], ys = [N0.y1, NY[1], N0.y0];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const G = NB_GROUND[NB_KEYS[r][c]]; L.flat(xs[c], ys[r + 1], xs[c + 1], ys[r], 0, mat(rgb01(G[0]), G[1])); }
  const wet = mat(rgb01('#6e6450'), 5), out = 60;
  L.quad([N0.x0, 0, N0.y0], [N0.x1, 0, N0.y0], [N0.x1 + out, -9, N0.y0 - out], [N0.x0 - out, -9, N0.y0 - out], [0, 0.98, -0.15], wet);
  L.quad([N0.x0, 0, N0.y1], [N0.x1, 0, N0.y1], [N0.x1 + out, -9, N0.y1 + out], [N0.x0 - out, -9, N0.y1 + out], [0, 0.98, 0.15], wet);
  L.quad([N0.x0, 0, N0.y0], [N0.x0, 0, N0.y1], [N0.x0 - out, -9, N0.y1 + out], [N0.x0 - out, -9, N0.y0 - out], [-0.15, 0.98, 0], wet);
  L.quad([N0.x1, 0, N0.y0], [N0.x1, 0, N0.y1], [N0.x1 + out, -9, N0.y1 + out], [N0.x1 + out, -9, N0.y0 - out], [0.15, 0.98, 0], wet);

  // roads (asphalt, centre dashes, edge lines; the snow roads have snowbanks along them)
  const SEG = 600, bank = mat(rgb01('#f4f7fa'), 7);
  for (const r of NROADS) {
    const len = r.h ? r.x1 - r.x0 : r.y1 - r.y0;
    for (let s = 0; s < len; s += SEG) {
      const e = Math.min(len, s + SEG), m = (s + e) / 2, mx = r.h ? r.x0 + m : r.x0, my = r.h ? r.y0 : r.y0 + m, g = chunkAt(mx, my).g.ground;
      if (r.h) g.flat(r.x0 + s - (s ? 0 : r.w), r.y0 - r.w, r.x0 + e + (e === len ? r.w : 0), r.y0 + r.w, 0.2, asph);
      else g.flat(r.x0 - r.w, r.y0 + s - (s ? 0 : r.w), r.x0 + r.w, r.y0 + e + (e === len && r.kind !== 'bridge' ? r.w : 0), 0.2, asph);
      for (let d = s + 40; d + 18 <= e - 20; d += 34) { if (r.h) g.flat(r.x0 + d, r.y0 - 1.1, r.x0 + d + 18, r.y0 + 1.1, 0.24, line); else g.flat(r.x0 - 1.1, r.y0 + d, r.x0 + 1.1, r.y0 + d + 18, 0.24, line); }
      for (const side of [-1, 1]) { const o = side * (r.w - 4); if (r.h) g.flat(r.x0 + s, r.y0 + o - 1, r.x0 + e, r.y0 + o + 1, 0.24, line); else g.flat(r.x0 + o - 1, r.y0 + s, r.x0 + o + 1, r.y0 + e, 0.24, line); }
      if (r.kind !== 'bridge') for (const side of [-1, 1]) {   // snowbanks on the snow side of the road
        const o = side * (r.w + 6);
        for (let d = s; d < e; d += 40) { const x = r.h ? r.x0 + d + 20 : r.x0 + o, z = r.h ? r.y0 + o : r.y0 + d + 20; if (nBiome(x, z) !== 'snow' || northRoadDist(x, z) < 2) continue; chunkAt(x, z).g.ground.ico(x, 0, z, 12, bank, 0.3); }
      }
    }
  }
  for (const n of NNODES) chunkAt(n.x, n.y).g.ground.flat(n.x - RW, n.y - RW, n.x + RW, n.y + RW, 0.21, asph);
  // the two sea bridges: deck, railings, pillars, an H pylon pair with white stays (like the south's)
  const BW = SEA_BRIDGE_W, rail = rgb01('#e6e0d2'), pier = rgb01('#7d7a72'), steel = rgb01('#e9eef2'), cab = rgb01('#f6f4ee');
  for (const [x, z1] of [[NBR[0], -SHORE], [NBR[1], EAST.y0 - SHORE]]) {
    const z0 = N0.y1;
    for (let z = z0 - 10; z < z1 + 10; z += SEG) {
      const ze = Math.min(z1 + 10, z + SEG), g = chunkAt(x, (z + ze) / 2).g;
      g.ground.box(x - BW, -3, z, x + BW, 0.1, ze, cc('walk'), cc('walk'), true);
      for (const s of [-1, 1]) g.solid.box(x + s * (BW - 2) - 1.5, 0.1, z, x + s * (BW - 2) + 1.5, 9, ze, rail);
      for (let q = z + 60; q < ze - 20; q += 120) g.solid.box(x - BW + 12, -16, q - 6, x + BW - 12, -3, q + 6, pier);
    }
    const Lz = z1 - z0, top = 150, half = BW + 6;
    for (const pz of Lz > 1200 ? [z0 + Lz * 0.3, z0 + Lz * 0.7] : [z0 + Lz * 0.5]) {
      const g = chunkAt(x, pz).g.solid;
      for (const s of [-1, 1]) g.box(x + s * half - 5, -16, pz - 5, x + s * half + 5, top, pz + 5, steel);
      for (const y of [top - 14, 56]) g.box(x - half, y, pz - 4, x + half, y + 8, pz + 4, steel);
      for (const s of [-1, 1]) for (const dir of [-1, 1]) for (let k = 1; k <= 6; k++) {
        const ax = x + s * half, ay = top - 8 - k * 9, bz = pz + dir * k * Math.min(Lz, 1500) * 0.045, bx = x + s * (BW - 4);
        g.quad([ax, ay + 0.7, pz], [bx, 6.7, bz], [bx, 5.3, bz], [ax, ay - 0.7, pz], [s, 0, 0], cab);
        g.quad([ax, ay - 0.7, pz], [bx, 5.3, bz], [bx, 6.7, bz], [ax, ay + 0.7, pz], [-s, 0, 0], cab);
      }
      chunkAt(x, pz).g.glow.box(x - 2, top + 1, pz - 2, x + 2, top + 4, pz + 2, rgb01('#ff4040'));
      hgMark(x - half - 6, pz - 6, x + half + 6, pz + 6, top);
    }
  }
  // the city's and the east district's promenade: the road runs on to the bridge
  chunkAt(NBR[0], -100).g.ground.flat(NBR[0] - RW, -SHORE - 1, NBR[0] + RW, -SEA_BRIDGE_W, 0.2, asph);
  chunkAt(NBR[1], EAST.y0 - 100).g.ground.flat(NBR[1] - RW, EAST.y0 - SHORE - 1, NBR[1] + RW, EAST.y0 - SEA_BRIDGE_W, 0.2, asph);

  // the lookout squares: paving, a name board facing the road
  for (const T of NSPOTS) {
    const p = T.plaza, ch = chunkAt(T.cx, T.cy), g = ch.g;
    g.ground.flat(p.x0, p.y0, p.x1, p.y1, 0.18, mat(rgb01(T.key === 'snow' ? '#c9ccd0' : '#b3a68c'), 3));
    for (let x = p.x0 + 20; x < p.x1 - 10; x += 40) for (let z = p.y0 + 20; z < p.y1 - 10; z += 40) g.ground.flat(x - 0.6, z - 14, x + 0.6, z + 14, 0.2, rgb01('#958a74'));
    const stone = rgb01('#8a8272'), dark = rgb01('#2a2620');
    if (T.face === 'W') {
      const c = p.x0 + 8; for (const z of [T.cy - 52, T.cy + 48]) g.solid.box(c - 2, 0, z, c + 2, 30, z + 4, stone);
      g.solid.box(c - 2, 12, T.cy - 52, c + 2, 30, T.cy + 52, dark);
      signBoard(ch, T.name, '#ffd98a', 'label', T.cy - 50, T.cy + 50, c - 2.2, 13, 29, 'W');
    } else {
      const c = T.face === 'N' ? p.y0 + 8 : p.y1 - 8, sx0 = T.cx - 55, sx1 = T.cx + 55;
      for (const x of [sx0 - 2, sx1 - 2]) g.solid.box(x, 0, c - 2, x + 4, 30, c + 2, stone);
      g.solid.box(sx0 - 2, 12, c - 2, sx1 + 2, 30, c + 2, dark);
      signBoard(ch, T.name, '#ffd98a', 'label', sx0, sx1, T.face === 'N' ? c - 2.2 : c + 2.2, 13, 29, T.face);
    }
    // binoculars on a post at the far edge of the square
    const bx = T.face === 'W' ? p.x1 - 14 : T.cx + 70, bz = T.face === 'W' ? T.cy + 70 : T.face === 'N' ? p.y1 - 14 : p.y0 + 14;
    g.solid.cyl(bx, bz, 0, 10, 0.9, 6, rgb01('#555')); g.solid.box(bx - 3, 10, bz - 2, bx + 3, 14, bz + 2, rgb01('#2f6f8a'));
  }
  northSwamp(); northBamboo(); northCanyon(); northPine(); northSnow(); northVolcano();
}

/* ---------- each landscape ---------- */
function northRock(r) { const c = r.c === 'red' ? '#a65435' : r.c === 'black' ? '#262321' : '#7c7a72'; chunkAt(r.x, r.y).g.solid.ico(r.x, r.r * 0.25, r.y, r.r, mat(rgb01(c), 8), 0.7); }
// a ring of water (pool or lake) just above the ground, with a muddy (or stony) bank
function northWater(g, x, z, r, s, col, bankCol) {
  const w = swob(s % 97, 0.08, 0.05);
  sDisc(g, x, z, 0.26, r * 0.98, r * 1.12, 16, mat(rgb01(bankCol), 5), w, 1, w);
  sDisc(g, x, z, 0.32, 0, r, 16, rgb01(col), w);
}
function northSwamp() {
  for (const p of NPOOLS) northWater(chunkAt(p.x, p.y).g.ground, p.x, p.y, p.r, p.s, '#3f4f36', '#5a4a33');
  const bark = rgb01('#5a4632'), leaf = rgb01('#3f6a33');
  for (const m of MANGROVES) {   // mangroves: a trunk standing on arching stilt roots, a low round crown
    const g = chunkAt(m.x, m.y).g.solid;
    g.cyl(m.x, m.y, 9, 26, 1.8, 5, bark);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + m.s % 7, c = Math.cos(a), s = Math.sin(a); sBeam(g, [m.x + c * 1.5, 12, m.y + s * 1.5], [m.x + c * 6, 9, m.y + s * 6], 1.1, bark); sBeam(g, [m.x + c * 6, 9, m.y + s * 6], [m.x + c * 10, 0, m.y + s * 10], 1.1, bark); }
    crown(g, m.x, 30, m.y, m.r, 0.55, leaf, m.s, 0);
  }
  const reed = rgb01('#8a8f4a'), reedT = rgb01('#6b5236');
  for (const R of REEDS) {   // reeds: a few thin blades with brown heads
    const g = chunkAt(R.x, R.y).g.solid;
    for (let k = 0; k < 4; k++) {
      const a = (R.s % 360) / 57 + k * 1.6, tx = R.x + Math.cos(a) * 3, tz = R.y + Math.sin(a) * 3, h = R.h * (0.8 + 0.1 * k);
      g.tri([R.x - 0.6, 0, R.y], [R.x + 0.6, 0, R.y], [tx, h, tz], reed, [Math.cos(a + 1.57), 0.3, Math.sin(a + 1.57)]);
      g.tri([R.x + 0.6, 0, R.y], [R.x - 0.6, 0, R.y], [tx, h, tz], reed, [-Math.cos(a + 1.57), 0.3, -Math.sin(a + 1.57)]);
      if (k % 2) g.box(tx - 0.6, h - 3, tz - 0.6, tx + 0.6, h + 1, tz + 0.6, reedT);
    }
  }
  const wood = rgb01('#7a5a3a'), thatch = rgb01('#a88a55'), wall = rgb01('#b7935f');
  for (const H of STILTS) {   // a house on stilts: posts, a floor, plank walls, a thatched roof, a ladder
    const g = chunkAt(H.x, H.y).g.solid, x = H.x, z = H.y;
    for (const dx of [-26, 0, 26]) for (const dz of [-26, 26]) g.box(x + dx - 1.5, 0, z + dz - 1.5, x + dx + 1.5, 15, z + dz + 1.5, wood);
    g.box(x - 30, 15, z - 30, x + 30, 17, z + 30, wood);
    g.box(x - 24, 17, z - 22, x + 24, 34, z + 22, wall);
    g.box(x - 6, 17, z + 22, x + 6, 30, z + 22.4, rgb01('#3a2a1c'));
    g.gable(x - 30, z - 28, x + 30, z + 28, 34, 18, thatch, wall);
    for (let k = 0; k < 5; k++) g.box(x - 5, k * 3, z + 30 + (5 - k) * 1.6, x + 5, k * 3 + 1, z + 32 + (5 - k) * 1.6, wood);
    hgMark(x - 30, z - 30, x + 30, z + 30, 52);
  }
}
function northBamboo() {
  const W = WATERFALL, C = W.cliff, rock = mat(rgb01('#6f6c62'), 8), rockD = mat(rgb01('#58564e'), 8), moss = mat(rgb01('#4f7a36'), 4);
  // the cliff: a tall rock plateau, mossy on top, lumps of rock along the foot
  for (let z = C.y0; z < C.y1; z += 220) {
    const ze = Math.min(C.y1, z + 220), g = chunkAt((C.x0 + C.x1) / 2, (z + ze) / 2).g.solid;
    g.box(C.x0, 0, z, C.x1, W.h, ze, rock, moss);
    for (let q = z + 30; q < ze; q += 55) g.ico(C.x0 + 2, 18 + (q % 7) * 6, q, 30, rockD, 1.2);
  }
  { const g = chunkAt(C.x0, C.y0).g.solid; for (let x = C.x0 + 40; x < C.x1; x += 60) for (const z of [C.y0, C.y1]) g.ico(x, 30, z, 34, rockD, 1.4); }
  hgMark(C.x0, C.y0, C.x1, C.y1, W.h + 10);
  // the stream on top and the fall down the west face: white streaks over blue water, foam at the bottom
  const ch = chunkAt(C.x0, W.y), g = ch.g.solid, fw = 36;
  g.flat(C.x0, W.y - fw, C.x1 - 40, W.y + fw, W.h + 0.3, rgb01('#3d7f96'));
  g.quad([C.x0 - 1, 0, W.y + fw], [C.x0 - 1, 0, W.y - fw], [C.x0 - 1, W.h + 0.3, W.y - fw], [C.x0 - 1, W.h + 0.3, W.y + fw], [-1, 0, 0], rgb01('#7fb6c9'));
  for (let k = 0; k < 9; k++) { const z = W.y - fw + 4 + k * (2 * fw - 8) / 8; g.quad([C.x0 - 1.4, 0, z + 2], [C.x0 - 1.4, 0, z - 2], [C.x0 - 1.4, W.h, z - 2], [C.x0 - 1.4, W.h, z + 2], [-1, 0, 0], rgb01('#e8f4f8')); }
  for (let k = 0; k < 8; k++) g.ico(C.x0 - 14 - (k % 3) * 10, 2, W.y - fw + k * fw / 3.5, 12, rgb01('#f2f8fa'), 0.5);
  northWater(chunkAt(W.pool.x, W.pool.y).g.ground, W.pool.x, W.pool.y, W.pool.r, 7, '#3d7f96', '#7c7a72');
  // bamboo: clumps of tall thin stalks leaning out, feathery leaves high up
  const stalk = rgb01('#7f9a3c'), stalkD = rgb01('#5f7a2c'), leaf = rgb01('#6f9a3a');
  for (const B of BAMBOO) {
    const g2 = chunkAt(B.x, B.y).g.solid;
    for (let k = 0; k < B.n; k++) {
      const a = (hash3(B.s, k, 3) % 628) / 100, d = (hash3(B.s, k, 5) % 100) / 100 * B.r * 0.5, h = 55 + (hash3(B.s, k, 7) % 40), lean = 0.12 + (hash3(B.s, k, 9) % 10) / 60;
      const x = B.x + Math.cos(a) * d, z = B.y + Math.sin(a) * d, tx = x + Math.cos(a) * h * lean, tz = z + Math.sin(a) * h * lean;
      sBeam(g2, [x, 0, z], [tx, h, tz], 2, k % 3 ? stalk : stalkD);
      if (k % 2 === 0) crown(g2, tx, h - 4, tz, 7 + (k % 3) * 2, 0.45, leaf, B.s + k, 0);
    }
  }
}
function northCanyon() {
  const bands = ['#9c4429', '#b65a34', '#c56f3f', '#a64c2e', '#c98552'].map(c => mat(rgb01(c), 8)), topC = mat(rgb01('#c07a48'), 5);
  for (const M of MESAS) {   // a mesa: layered red rock, sheer sides, a flat top
    const g = chunkAt(M.x, M.y).g.solid, w = swob(M.s % 97, 0.12, 0.06), K = 5;
    for (let k = 0; k < K; k++) { const y0 = M.h * k / K, y1 = M.h * (k + 1) / K, r0 = M.r * (1 - k * 0.025), r1 = M.r * (1 - (k + 1) * 0.025); sRing(g, M.x, M.y, y0, y1, r0, r1, 14, bands[(k + M.s) % bands.length], w); }
    sDisc(g, M.x, M.y, M.h, 0, M.r * (1 - K * 0.025), 14, topC, w);
    sRing(g, M.x, M.y, 0, M.h * 0.18, M.r * 1.18, M.r * 0.98, 14, mat(rgb01('#a95e38'), 5), w);   // scree round the foot
    hgMark(M.x - M.r * 0.7, M.y - M.r * 0.7, M.x + M.r * 0.7, M.y + M.r * 0.7, M.h);
  }
  // the arch: two legs and a curved span
  { const g = chunkAt(ARCH.x, ARCH.y).g.solid, c = mat(rgb01('#b4603a'), 8), A = ARCH, H = 90;
    for (const s of [-1, 1]) sRing(g, A.x + s * A.w, A.y, 0, H * 0.55, 22, 17, 8, c);
    let prev = null;
    for (let k = 0; k <= 12; k++) { const t = Math.PI * k / 12, p = [A.x - Math.cos(t) * A.w, H * 0.55 + Math.sin(t) * H * 0.45, A.y]; if (prev) sBeam(g, prev, p, 26, c); prev = p; }
    hgMark(A.x - A.w - 20, A.y - 15, A.x + A.w + 20, A.y + 15, H + 10);
  }
  const cg = rgb01('#4f7a3a');
  for (const C of CACTI) {   // tall cacti with one or two arms
    const g = chunkAt(C.x, C.y).g.solid, c = Math.cos(C.a), s = Math.sin(C.a);
    g.cyl(C.x, C.y, 0, C.h, 2.4, 6, cg, cg);
    for (const f of C.h > 25 ? [1, -1] : [1]) { const y = C.h * (f > 0 ? 0.45 : 0.6), ex = C.x + c * f * 7, ez = C.y + s * f * 7; sBeam(g, [C.x, y, C.y], [ex, y, ez], 3, cg); sBeam(g, [ex, y - 1, ez], [ex, y + C.h * 0.35, ez], 3.6, cg); }
  }
  for (const r of NROCKS) if (r.c === 'red') northRock(r);
}
function northPine() {
  const P = NLAKE, ch = chunkAt(P.x, P.y), w = ch.g.ground;
  for (const [x, z, r] of P.circ) sDisc(w, x, z, 0.26, 0, r * 1.08, 20, mat(rgb01('#6b6650'), 5));
  for (const [x, z, r] of P.circ) sDisc(w, x, z, 0.32, 0, r, 20, rgb01('#2d6478'));
  // a wooden pier from the square to the water, a rowing boat, a log cabin
  const S = NSPOTS.find(s => s.key === 'pine'), wood = rgb01('#8a6a44'), dark = rgb01('#5e4630');
  { const g = chunkAt(S.cx, S.plaza.y0).g.solid, z0 = S.plaza.y0, z1 = P.circ[3][1] + P.circ[3][2] - 60;
    g.box(S.cx - 9, 0.5, z1, S.cx + 9, 2.4, z0, wood);
    for (let z = z1 + 10; z < z0; z += 40) for (const s of [-1, 1]) g.box(S.cx + s * 9 - 1, -6, z - 1, S.cx + s * 9 + 1, 6, z + 1, dark);
    g.rbox(S.cx + 30, z1 + 20, 0.4, 26, 9, 0.2, 3.4, dark); }
  { const C = CABIN, g = chunkAt(C.x, C.y).g.solid;
    for (let y = 0; y < 26; y += 4) { g.box(C.x - 30, y, C.y - 22, C.x + 30, y + 4, C.y + 22, y % 8 ? wood : dark); }
    g.box(C.x - 6, 0, C.y - 22.4, C.x + 6, 16, C.y - 22, dark);
    for (const s of [-1, 1]) chunkAt(C.x, C.y).g.glow.box(C.x + s * 18 - 5, 9, C.y - 22.6, C.x + s * 18 + 5, 17, C.y - 22.2, rgb01('#ffcf7a'));
    g.gable(C.x - 34, C.y - 26, C.x + 34, C.y + 26, 26, 16, rgb01('#5d4a3a'), wood);
    g.box(C.x + 16, 26, C.y - 4, C.x + 22, 42, C.y + 2, rgb01('#7c7a72'));
    hgMark(C.x - 34, C.y - 26, C.x + 34, C.y + 26, 44); }
  northPines(false);
}
function northPines(snow) {
  const bark = rgb01('#5a4632'), green = snow ? rgb01('#2f4d3a') : rgb01('#2f5a32'), white = rgb01('#f2f5f8');
  for (const T of PINES) {
    if (T.snow !== snow) continue;
    const g = chunkAt(T.x, T.y).g.solid, h = T.h, r = T.r;
    g.cyl(T.x, T.y, 0, h * 0.3, 1.8, 5, bark);
    for (const [a, b, k] of [[0.18, 0.58, 1], [0.4, 0.8, 0.74], [0.6, 1, 0.48]]) {
      g.cone(T.x, T.y, h * a, h * b, r * k, 7, green);
      if (snow) g.cone(T.x, T.y, h * (a + (b - a) * 0.45), h * b + 0.4, r * k * 0.58, 7, white);
    }
  }
}
function northSnow() {
  const rockC = mat(rgb01('#6e6f72'), 8), rockL = mat(rgb01('#8d8f93'), 8), snow = mat(rgb01('#f3f6f9'), 7);
  for (const M of PEAKS_N) {   // a mountain: grey rock at the foot, snow from halfway up, a sharp top
    const g = chunkAt(M.x, M.y).g.solid, w = swob(M.s % 97, 0.14, 0.08), h = M.h, r = M.r;
    const lv = [[0, r], [h * 0.3, r * 0.7], [h * 0.55, r * 0.46], [h * 0.78, r * 0.24], [h * 0.93, r * 0.08]];
    for (let i = 0; i + 1 < lv.length; i++) sRing(g, M.x, M.y, lv[i][0], lv[i + 1][0], lv[i][1], lv[i + 1][1], 14, i === 0 ? rockC : i === 1 ? rockL : snow, w);
    for (let k = 0; k < 14; k++) { const a0 = k / 14 * TAU, a1 = (k + 1) / 14 * TAU, rr0 = r * 0.08; g.tri([M.x + Math.cos(a0) * rr0 * w(a0), h * 0.93, M.y + Math.sin(a0) * rr0 * w(a0)], [M.x + Math.cos(a1) * rr0 * w(a1), h * 0.93, M.y + Math.sin(a1) * rr0 * w(a1)], [M.x, h, M.y], snow, [Math.cos((a0 + a1) / 2), 0.5, Math.sin((a0 + a1) / 2)]); }
    // snow tongues running down the rock
    for (let k = 0; k < 5; k++) { const a = (M.s % 50) / 8 + k * 1.3, c = Math.cos(a), s = Math.sin(a); g.quad([M.x + c * r * 0.7 * w(a) * 1.01, h * 0.3, M.y + s * r * 0.7 * w(a) * 1.01], [M.x + c * r * 0.46 * w(a) * 1.01, h * 0.55, M.y + s * r * 0.46 * w(a) * 1.01], [M.x + c * r * 0.46 * w(a) * 1.01 - s * 20, h * 0.55, M.y + s * r * 0.46 * w(a) * 1.01 + c * 20], [M.x + c * r * 0.84 * w(a) * 1.01 - s * 12, h * 0.15, M.y + s * r * 0.84 * w(a) * 1.01 + c * 12], [c, 0.6, s], snow); }
    hgMark(M.x - r * 0.6, M.y - r * 0.6, M.x + r * 0.6, M.y + r * 0.6, h * 0.7);
  }
  // the lodge: a wooden chalet with a steep snowy roof and warm windows
  { const C = LODGE, g = chunkAt(C.x, C.y).g.solid, wood = rgb01('#7a5232');
    g.box(C.x - 50, 0, C.y - 30, C.x + 50, 34, C.y + 30, wood);
    g.gable(C.x - 56, C.y - 36, C.x + 56, C.y + 36, 34, 30, snow, wood);
    for (const s of [-36, -12, 12, 36]) chunkAt(C.x, C.y).g.glow.box(C.x + s - 6, 12, C.y + 30.2, C.x + s + 6, 24, C.y + 30.6, rgb01('#ffcf7a'));
    g.box(C.x - 34, 50, C.y - 4, C.x - 26, 70, C.y + 4, rgb01('#6b6b6b'));
    hgMark(C.x - 56, C.y - 36, C.x + 56, C.y + 36, 66); }
  northPines(true);
}
function northVolcano() {
  const V = VOLCANO, g = chunkAt(V.x, V.y).g, basalt = mat(rgb01('#2b2725'), 8), ash = mat(rgb01('#3d3532'), 8), lava = rgb01('#ff6a1a'), lavaH = rgb01('#ffc24a');
  const lv = [[0, V.r], [V.h * 0.35, V.r * 0.62], [V.h * 0.75, V.r * 0.32], [V.h, V.crater * 1.2]];
  const w = swob(13, 0.05, 0.03);
  for (let i = 0; i + 1 < lv.length; i++) sRing(g.solid, V.x, V.y, lv[i][0], lv[i + 1][0], lv[i][1], lv[i + 1][1], 24, i === 2 ? ash : basalt, w);
  sRing(g.solid, V.x, V.y, V.h, V.h + 14, V.crater * 1.2, V.crater * 1.05, 24, ash, w);   // the crater's lip
  sDisc(g.glow, V.x, V.y, V.h + 6, 0, V.crater * 1.1, 20, lava, w);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, d = V.crater * (0.2 + (k % 3) * 0.25); g.glow.ico(V.x + Math.cos(a) * d, V.h + 7, V.y + Math.sin(a) * d, 10 + (k % 2) * 6, lavaH, 0.3); }
  hgMark(V.x - V.r * 0.55, V.y - V.r * 0.55, V.x + V.r * 0.55, V.y + V.r * 0.55, V.h);
  // lava rivers: glowing strips down the side, on to the field below
  const hAt = rad => { for (let i = 0; i + 1 < lv.length; i++) { const [y0, r0] = lv[i], [y1, r1] = lv[i + 1]; if (rad <= r0 && rad >= r1) return y0 + (y1 - y0) * (r0 - rad) / (r0 - r1); } return 0; };
  for (const F of LAVA_FLOWS) {
    let prev = null;
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, rad = lerp(V.crater * 1.1, V.r + 140, t), a = F.a + Math.sin(t * 6 + F.s) * 0.06, c = Math.cos(a), s = Math.sin(a), ww = F.w * (0.6 + t * 0.6) * (rad > V.r ? (V.r + 140 - rad) / 140 : 1) + 1;
      const y = (rad > V.r ? 0.4 : hAt(rad) * w(a) / w(a) + 2.2) + 0.4, P = [V.x + c * rad, y, V.y + s * rad], side = [-s * ww, 0, c * ww];
      if (prev) { const ch = chunkAt(P[0], P[2]).g.glow; ch.quad([prev[0][0] - prev[1][0], prev[0][1], prev[0][2] - prev[1][2]], [prev[0][0] + prev[1][0], prev[0][1], prev[0][2] + prev[1][2]], [P[0] + side[0], P[1], P[2] + side[2]], [P[0] - side[0], P[1], P[2] - side[2]], [0, 1, 0], k % 4 === 1 ? lavaH : lava); }
      prev = [P, side];
    }
  }
  // the lava pools on the black field, a dark crust round each
  for (const P of LAVA) {
    const ch = chunkAt(P.x, P.y), ww = swob(P.s % 97, 0.12, 0.06);
    sDisc(ch.g.ground, P.x, P.y, 0.3, P.r * 0.95, P.r * 1.25, 14, mat(rgb01('#1c1918'), 8), ww, 1, ww);
    sDisc(ch.g.glow, P.x, P.y, 0.36, 0, P.r, 14, lava, ww);
    sDisc(ch.g.glow, P.x, P.y, 0.4, 0, P.r * 0.45, 10, lavaH, ww);
  }
  for (const r of NROCKS) if (r.c !== 'red') northRock(r);
}

/* ---------- live effects: snowfall amount, the volcano's smoke, spray at the waterfall ---------- */
const NFX = { t: 0, snow: 0 };
function northFx(dt) {
  if (!NORTH_READY) return;
  NFX.snow += (snowK(cam.x, cam.y) - NFX.snow) * Math.min(1, dt * 0.8);
  if (cam.y > NORTH.y1 + 600) return;
  NFX.t -= dt; if (NFX.t > 0) return;
  NFX.t = 0.3;
  const V = VOLCANO, dV = dist(cam.x, cam.y, V.x, V.y);
  if (dV < 4200) {   // a thick column of smoke from the crater, lit red from below at night
    for (let k = 0; k < 2; k++) addPart('plume', V.x + rr(-40, 40), V.y + rr(-40, 40), rr(-10, 10), rr(-10, 10), rr(7, 10), rr(26, 40), { h: V.h + 20, vh: rr(30, 55), grow: rr(10, 18), g: rr(40, 80), wind: 1, lit: 1, spin: rr(-0.5, 0.5) });
    if (dV < 1600) for (const P of LAVA) if (Math.random() < 0.3) addPart('ember', P.x + rr(-P.r, P.r) * 0.6, P.y + rr(-P.r, P.r) * 0.6, rr(-10, 10), rr(-10, 10), rr(1, 2), rr(1, 1.8), { h: 2, vh: rr(20, 50), wind: 0.8, ph: Math.random() * TAU });
  }
  const W = WATERFALL;
  if (dist(cam.x, cam.y, W.x, W.y) < 1500) for (let k = 0; k < 3; k++) addPart('plume', W.x - rr(5, 40), W.y + rr(-30, 30), rr(-20, -4), rr(-8, 8), rr(1.6, 2.6), rr(8, 13), { h: rr(2, 10), vh: rr(8, 18), grow: rr(6, 10), g: 235, wind: 0.6, lit: 0, spin: rr(-0.8, 0.8) });
}
