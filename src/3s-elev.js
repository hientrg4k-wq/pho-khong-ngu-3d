/* ---------- cầu vượt: mesh ---------- */
// CẦU VƯỢT (1i-elev.js): the ramps are walled embankments up from the street, the span over the avenue a slab on
// four piers; asphalt with edge lines and a dashed centre, concrete parapets both sides
function buildFlyovers() {
  const asph = cc('asphalt'), line = cc('line'), yel = rgb01('#e8c547'), conc = mat(rgb01('#c3bdb1'), 7), wall = mat(rgb01('#a9a295'), 7), dark = rgb01('#6f6a62');
  for (const F of FLY) {
    const P = F.E.pts, x = F.x, w = CRW - 1;
    for (let i = 0; i + 1 < P.length; i++) {
      const ya = P[i][1], yb = P[i + 1][1], ha = P[i][2], hb = P[i + 1][2], g = chunkAt(x, (ya + yb) / 2).g, G = g.solid;
      const top = (x0, x1, dy, col) => g.ground.quad([x0, ha + dy, ya], [x0, hb + dy, yb], [x1, hb + dy, yb], [x1, ha + dy, ya], [0, 1, 0], col);
      top(x - w, x + w, 0.3, asph);
      for (const s of [-1, 1]) top(x + s * (w - 6), x + s * (w - 4), 0.36, line);
      if (i % 2 === 0) { top(x - 2.4, x - 0.8, 0.36, yel); top(x + 0.8, x + 2.4, 0.36, yel); }
      for (const s of [-1, 1]) {
        const xi = x + s * w, xo = x + s * (w + 3), n = [s, 0, 0];
        // parapet: inner face, top, outer face
        G.quad([xi, ha, ya], [xi, ha + 6, ya], [xi, hb + 6, yb], [xi, hb, yb], [-s, 0, 0], conc);
        G.quad([xi, ha + 6, ya], [xo, ha + 6, ya], [xo, hb + 6, yb], [xi, hb + 6, yb], [0, 1, 0], conc);
        // outer face: down to the ground along the ramp (the embankment's wall), only the slab's edge over the avenue
        const low = Math.min(ha, hb) >= FLY_CLEAR ? Math.min(ha, hb) - 4 : 0, la = low ? ha - 4 : 0, lb = low ? hb - 4 : 0;
        G.quad([xo, la, ya], [xo, lb, yb], [xo, hb + 6, yb], [xo, ha + 6, ya], n, Math.max(ha, hb) > 8 ? wall : conc);
      }
      // the slab's underside where there is room below
      if (Math.min(ha, hb) >= FLY_CLEAR) G.quad([x - w - 3, ha - 4, ya], [x + w + 3, ha - 4, ya], [x + w + 3, hb - 4, yb], [x - w - 3, hb - 4, yb], [0, -1, 0], dark);
      // the end of each embankment, where the deck lifts off it
      if ((ha < FLY_CLEAR) !== (hb < FLY_CLEAR)) { const yy = ha < FLY_CLEAR ? yb : ya, hh = Math.max(ha, hb) - 4, s = ha < FLY_CLEAR ? 1 : -1; G.quad([x - w - 3, 0, yy], [x + w + 3, 0, yy], [x + w + 3, hh, yy], [x - w - 3, hh, yy], [0, 0, s], wall); }
    }
    // piers and cap beams beside the avenue
    for (const sy of [-1, 1]) {
      const py = AVE_Y + sy * 118, G = chunkAt(x, py).g.solid;
      for (const sx of [-1, 1]) G.box(x + sx * 22 - 5, 0, py - 5, x + sx * 22 + 5, F.top - 4, py + 5, wall);
      G.box(x - RW, F.top - 9, py - 6, x + RW, F.top - 4, py + 6, conc);
    }
  }
}

/* ---------- đường đèo: mesh ---------- */
// ĐÈO SÓNG MÂY (1i-elev.js): asphalt with edge lines and a dashed centre, a concrete shoulder whose outer face goes
// down to the ground there, steel guardrails on posts both sides; bridges (DEO.br) as a deck on piers; yellow
// chevron boards on the outside of the tight bends; a gate with the pass's name at each foot; the lookout a paved
// round terrace with a stone parapet, a pavilion, benches and coin binoculars facing the sea
function buildDeo() {
  if (!DEO.E) return;
  const W = DEO.w, asph = cc('asphalt'), line = cc('line'), yel = rgb01('#e8c547'), steel = rgb01('#b9bec6'), post = rgb01('#6d727a'), conc = mat(rgb01('#a39b8c'), 7), dark = rgb01('#5f5b54');
  const board = rgb01('#f2b21b'), black = rgb01('#1d1f24');
  for (const P of [DEO.pts, DEO.down]) {
    const up = P === DEO.pts;
    // per point: the left/right unit normal (averaged across the corner, so the strip has no gaps on curves)
    const N = P.map((p, i) => { const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    const at = (i, o, dh) => [P[i][0] + N[i][0] * o, P[i][2] + dh, P[i][1] + N[i][1] * o];
    // how far below the road the ground lies at the edge
    const gap = (i, s) => { let g = 1e9; for (const o of [W + 3, W + 12, W + 24]) g = Math.min(g, wildAt(P[i][0] + N[i][0] * o * s, P[i][1] + N[i][1] * o * s)); return P[i][2] - g; };
    const G0 = P.map((p, i) => [gap(i, -1), gap(i, 1)]);
    // how sharply it bends here (radians per point, signed), over five points
    const turn = i => { const a = Math.max(1, i - 2), b = Math.min(P.length - 2, i + 2); const x0 = P[a][0] - P[a - 1][0], y0 = P[a][1] - P[a - 1][1], x1 = P[b + 1][0] - P[b][0], y1 = P[b + 1][1] - P[b][1]; return Math.atan2(x0 * y1 - y0 * x1, x0 * x1 + y0 * y1) / Math.max(1, b - a + 1); };
    for (let i = 0; i + 1 < P.length; i++) {
      const ch = chunkAt((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2), g = ch.g.ground, S = ch.g.solid, br = up && DEO.brAt(i) && DEO.brAt(i + 1);
      const strip = (G, o0, o1, dh, col, nrm) => G.quad(at(i, o0, dh), at(i + 1, o0, dh), at(i + 1, o1, dh), at(i, o1, dh), nrm || [0, 1, 0], col);
      strip(g, -W, W, 0.3, asph);
      for (const s of [-1, 1]) strip(g, s * (W - 5), s * (W - 3), 0.36, line);
      // the centre: solid through the tight bends, dashed elsewhere
      const tn = turn(i);
      if (i > 2 && (i % 2 === 0 || Math.abs(tn) > 0.09)) { strip(g, -1.6, -0.4, 0.36, yel); strip(g, 0.4, 1.6, 0.36, yel); }
      for (const s of [-1, 1]) {
        const e = s < 0 ? 0 : 1, da = br ? 7 : Math.max(8, Math.min(90, G0[i][e] + 5)), db = br ? 7 : Math.max(8, Math.min(90, G0[i + 1][e] + 5));
        // shoulder: top strip and its outer face down into the cut / bank
        strip(S, s * W, s * (W + 4), 0.6, conc);
        S.quad(at(i, s * (W + 4), -da), at(i + 1, s * (W + 4), -db), at(i + 1, s * (W + 4), 0.6), at(i, s * (W + 4), 0.6), [N[i][0] * s, 0, N[i][1] * s], conc);
        if (P[i][2] < 2) continue;
        // guardrail: the beam (two faces) and a post every third point
        const o = s * (W + 1.6);
        S.quad(at(i, o, 2.6), at(i + 1, o, 2.6), at(i + 1, o, 4.6), at(i, o, 4.6), [-N[i][0] * s, 0, -N[i][1] * s], steel);
        S.quad(at(i, o + s * 0.5, 4.6), at(i + 1, o + s * 0.5, 4.6), at(i + 1, o + s * 0.5, 2.6), at(i, o + s * 0.5, 2.6), [N[i][0] * s, 0, N[i][1] * s], steel);
        if (i % 3 === 0) { const [x, y, z] = at(i, o + s * 0.9, 0); S.rbox(x, z, Math.atan2(N[i][1], N[i][0]), 1.2, 1.2, y, y + 4.8, post); }
      }
      if (br) {
        // a bridge: the underside, and piers down to the ground where no road runs below
        S.quad(at(i, -W - 4, -7), at(i + 1, -W - 4, -7), at(i + 1, W + 4, -7), at(i, W + 4, -7), [0, -1, 0], dark);
        const [x, y, z] = at(i, 0, -7), a = Math.atan2(N[i][1], N[i][0]);
        const low = DEO.pts.some((q, k) => Math.abs(k - i) > 12 && q[2] < P[i][2] - 20 && Math.hypot(q[0] - x, q[1] - z) < W + 16);
        if (i % 6 === 0 && !low) { const b = Math.min(wildAt(x, z), wildAt(x + 14, z), wildAt(x - 14, z), wildAt(x, z + 14), wildAt(x, z - 14)) - 6; if (b < y - 4) { S.rbox(x, z, a, W * 1.9, 9, y - 6, y, conc); for (const s of [-1, 1]) S.rbox(x + N[i][0] * s * W * 0.55, z + N[i][1] * s * W * 0.55, a, 9, 9, b, y - 5, conc); } }
      }
      // chevrons on the outside of a tight bend
      if (Math.abs(tn) > 0.09 && i % 3 === 1 && P[i][2] > 4) {
        const s = tn > 0 ? -1 : 1, [x, y, z] = at(i, s * (W + 6.5), 0), nx = -N[i][0] * s, nz = -N[i][1] * s, tx = N[i][1], tz = -N[i][0];
        const q = (a, b, off) => [x + tx * a + nx * off, y + b, z + tz * a + nz * off];
        S.rbox(x, z, Math.atan2(N[i][1], N[i][0]), 0.8, 0.8, y - 6, y + 9, post);
        S.quad(q(-5, 6.5, 0.6), q(5, 6.5, 0.6), q(5, 14.5, 0.6), q(-5, 14.5, 0.6), [nx, 0, nz], board); S.quad(q(-5, 6.5, 0.3), q(5, 6.5, 0.3), q(5, 14.5, 0.3), q(-5, 14.5, 0.3), [-nx, 0, -nz], post);
        for (const d of [-1, 1]) S.quad(q(-1.6 * d - 1.2, 10.5, 0.75), q(-1.6 * d + 1.4, 10.5, 0.75), q(1.8 * d + 1.4 - (d > 0 ? 0 : 0), d > 0 ? 13.6 : 7.4, 0.75), q(1.8 * d - 1.2, d > 0 ? 13.6 : 7.4, 0.75), [nx, 0, nz], black);
      }
    }
    // the gate at the foot: a beam over the road with the name, on both faces (the feet run north to south)
    const k = up ? 9 : P.length - 10, [gx, gz] = P[k], gy = P[k][2], ch = chunkAt(gx, gz), S = ch.g.solid, wood = rgb01('#7a4a2a'), tile = rgb01('#a8432f');
    for (const s of [-1, 1]) S.box(gx + s * (W + 10) - 3, gy - 14, gz - 3, gx + s * (W + 10) + 3, gy + 44, gz + 3, conc);
    S.box(gx - W - 16, gy + 38, gz - 3.4, gx + W + 16, gy + 54, gz + 3.4, wood); S.box(gx - W - 20, gy + 54, gz - 7, gx + W + 20, gy + 57, gz + 7, tile);
    signBoard(ch, DEO.name, '#ffd34d', 'shop', gx - 26, gx + 26, gz + 3.8, gy + 40.4, 0, 'S'); signBoard(ch, DEO.name, '#ffd34d', 'shop', gx - 26, gx + 26, gz - 3.8, gy + 40.4, 0, 'N');
  }
  // the lookout
  const Z = DEO.plaza, h = Z.h, ch = chunkAt(Z.x, Z.y), g = ch.g.ground, S = ch.g.solid;
  const pave = mat(rgb01('#c9c0ae'), 7), stone = mat(rgb01('#8f8676'), 7), tile = rgb01('#a8432f'), wood = rgb01('#7a4a2a');
  const n = 36, open = Math.asin(Math.min(1, (W + 6) / Z.r));
  for (let k = 0; k < n; k++) {
    const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, p0 = [Z.x + Math.cos(a0) * Z.r, h + 0.32, Z.y + Math.sin(a0) * Z.r], p1 = [Z.x + Math.cos(a1) * Z.r, h + 0.32, Z.y + Math.sin(a1) * Z.r];
    g.quad([Z.x, h + 0.32, Z.y], p1, p0, [Z.x, h + 0.32, Z.y], [0, 1, 0], k % 2 ? pave : mat(rgb01('#bdb4a2'), 7));
    // parapet, open where the road comes in from the south (+y)
    // and where the other one goes on to the east (+x)
    const am = (a0 + a1) / 2; if (Math.abs(Math.atan2(Math.sin(am - Math.PI / 2), Math.cos(am - Math.PI / 2))) < open || Math.abs(Math.atan2(Math.sin(am), Math.cos(am))) < open) continue;
    const r = Z.r + 2, x = Z.x + Math.cos(am) * r, y = Z.y + Math.sin(am) * r;
    S.rbox(x, y, am + Math.PI / 2, TAU * r / n + 1, 4, h - 10, h + 7, stone);
  }
  // a pavilion on the north side, benches under it, binoculars at the parapet looking out to sea
  const cx = Z.x, cy = Z.y - 22;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) S.rbox(cx + sx * 26, cy + sy * 20, 0, 3, 3, h, h + 34, wood);
  S.rbox(cx, cy, 0, 64, 52, h + 34, h + 37, wood);
  S.rbox(cx, cy, 0, 72, 60, h + 37, h + 40, tile);
  S.rbox(cx, cy, 0, 50, 38, h + 40, h + 44, tile);
  S.rbox(cx, cy, 0, 26, 16, h + 44, h + 48, tile);
  for (const sx of [-1, 1]) bench(S, cx + sx * 12, cy + 4, 0);
  for (const sx of [-1, 1]) {
    const bx = Z.x + sx * 30, by = Z.y - Z.r + 12;
    S.rbox(bx, by, 0, 1.6, 1.6, h, h + 11, post);
    S.rbox(bx, by, 0, 5, 3, h + 11, h + 14, rgb01('#3d6f9e'));
  }
  hgMark(cx - 36, cy - 30, cx + 36, cy + 30, h + 48);
}
