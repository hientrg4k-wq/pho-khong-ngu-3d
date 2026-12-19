/* ---------- cầu vượt: mesh ---------- */
// CẦU VƯỢT (1i-elev.js): the ramps are walled embankments up from the street, the span over the avenue a slab on
// four piers; asphalt with edge lines and a dashed centre, concrete parapets both sides
function buildFlyovers() {
  const asph = cc('asphalt'), line = cc('line'), yel = rgb01('#e8c547'), conc = mat(rgb01('#c3bdb1'), 7), wall = mat(rgb01('#a9a295'), 7), dark = rgb01('#6f6a62');
  for (const F of FLY) {
    const P = F.E.pts, x = F.x, w = RW - 2;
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
// ĐƯỜNG ĐÈO (1i-elev.js): asphalt with edge lines and a dashed centre, a concrete shoulder down into the cut, steel
// guardrails on posts both sides; the lookout a paved round terrace with a stone parapet, a pavilion, benches and
// coin binoculars facing the sea
function buildDeo() {
  if (!DEO.E) return;
  const P = DEO.pts, W = DEO.w, asph = cc('asphalt'), line = cc('line'), yel = rgb01('#e8c547'), steel = rgb01('#b9bec6'), post = rgb01('#6d727a'), conc = mat(rgb01('#a39b8c'), 7);
  // per point: the left/right unit normal (averaged across the corner, so the strip has no gaps on curves)
  const N = P.map((p, i) => { const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const at = (i, o, dh) => [P[i][0] + N[i][0] * o, P[i][2] + dh, P[i][1] + N[i][1] * o];
  for (let i = 0; i + 1 < P.length; i++) {
    const ch = chunkAt((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2), g = ch.g.ground, S = ch.g.solid;
    const strip = (G, o0, o1, dh, col, nrm) => G.quad(at(i, o0, dh), at(i + 1, o0, dh), at(i + 1, o1, dh), at(i, o1, dh), nrm || [0, 1, 0], col);
    strip(g, -W, W, 0.3, asph);
    for (const s of [-1, 1]) strip(g, s * (W - 5), s * (W - 3), 0.36, line);
    if (i % 2 === 0 && i > 2) { strip(g, -1.6, -0.4, 0.36, yel); strip(g, 0.4, 1.6, 0.36, yel); }
    for (const s of [-1, 1]) {
      // shoulder: top strip and its outer face down into the cut / bank
      strip(S, s * W, s * (W + 4), 0.6, conc);
      S.quad(at(i, s * (W + 4), -18), at(i + 1, s * (W + 4), -18), at(i + 1, s * (W + 4), 0.6), at(i, s * (W + 4), 0.6), [N[i][0] * s, 0, N[i][1] * s], conc);
      if (P[i][2] < 2) continue;
      // guardrail: the beam (two faces) and a post every third point
      const o = s * (W + 1.6);
      S.quad(at(i, o, 2.6), at(i + 1, o, 2.6), at(i + 1, o, 4.6), at(i, o, 4.6), [-N[i][0] * s, 0, -N[i][1] * s], steel);
      S.quad(at(i, o + s * 0.5, 4.6), at(i + 1, o + s * 0.5, 4.6), at(i + 1, o + s * 0.5, 2.6), at(i, o + s * 0.5, 2.6), [N[i][0] * s, 0, N[i][1] * s], steel);
      if (i % 3 === 0) { const [x, y, z] = at(i, o + s * 0.9, 0); S.rbox(x, z, Math.atan2(N[i][1], N[i][0]), 1.2, 1.2, y, y + 4.8, post); }
    }
  }
  // the lookout
  const Z = DEO.plaza, h = Z.h, ch = chunkAt(Z.x, Z.y), g = ch.g.ground, S = ch.g.solid;
  const pave = mat(rgb01('#c9c0ae'), 7), stone = mat(rgb01('#8f8676'), 7), tile = rgb01('#a8432f'), wood = rgb01('#7a4a2a');
  const n = 36, open = Math.asin(Math.min(1, (W + 6) / Z.r));
  for (let k = 0; k < n; k++) {
    const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, p0 = [Z.x + Math.cos(a0) * Z.r, h + 0.32, Z.y + Math.sin(a0) * Z.r], p1 = [Z.x + Math.cos(a1) * Z.r, h + 0.32, Z.y + Math.sin(a1) * Z.r];
    g.quad([Z.x, h + 0.32, Z.y], p1, p0, [Z.x, h + 0.32, Z.y], [0, 1, 0], k % 2 ? pave : mat(rgb01('#bdb4a2'), 7));
    // parapet, open where the road comes in from the south (+y)
    const am = (a0 + a1) / 2; if (Math.abs(Math.atan2(Math.sin(am - Math.PI / 2), Math.cos(am - Math.PI / 2))) < open) continue;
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
