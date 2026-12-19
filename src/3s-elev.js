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
