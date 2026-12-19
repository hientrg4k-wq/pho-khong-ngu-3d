// ĐẢO (1h-island.js): the wild land round the parts of the map, from the 40-unit grid WG: beaches sloping
// into the sea, grass, and Gia Lâm's ranges carried on (forest, rock, snow on the highest tops); pines
function buildIsland(gl0) {
  if (!ISLAND) return;
  const S = WG.s, nx = WG.nx, OFF = 0.25;
  const grass = rgb01('#5e8a3e'), grass2 = rgb01('#66903f'), forest = rgb01('#3b6a33'), forest2 = rgb01('#45743a'), rock = rgb01('#857f70'), rock2 = rgb01('#9a9383');
  const snow = rgb01('#eef2f5'), sand = rgb01('#dcc792'), wet = rgb01('#b9a674'), bed = rgb01('#9c8a62');
  const nearSandy = (x, y) => boxDist(SOUTH, x, y) < 320 || (x > BELT.x1 - 40 && y > 8500);
  const colFor = (nrm, h, m, D, x, y, k) => {
    const v = 0.94 + (k % 7) * 0.018;
    let c, t;
    if (h < -7.2) { c = bed; t = 5; }
    else if (m < 4 && (D > -130 || (D > -420 && nearSandy(x, y)))) { c = D > -35 ? wet : sand; t = 5; }
    else if (nrm[1] < 0.5) { c = h > 380 ? rock2 : rock; t = 8; }
    else if (h > 660 && nrm[1] > 0.6) { c = snow; t = 7; }
    else if (h < 40) { c = k % 3 ? grass : grass2; t = 4; }
    else if (h < 330) { c = k % 3 ? forest : forest2; t = 4; }
    else { c = nrm[1] < 0.75 ? rock : forest2; t = nrm[1] < 0.75 ? 8 : 4; }
    return mat([c[0] * v, c[1] * v, c[2] * v], t);
  };
  const vy = k => WG.f[k] === 2 ? WG.h[k] : WG.h[k] - OFF;
  // one cell from grid vertex (i, j), n vertices wide: 2 (80 units) in the open, 1 (40) where it meets Gia Lâm
  const cell = (i, j, n) => {
    const k00 = i + j * nx, k10 = k00 + n, k01 = k00 + n * nx, k11 = k01 + n, ks = [k00, k10, k01, k11];
    if (ks.every(k => WG.f[k])) return;                        // inside the parts: their own ground
    if (ks.every(k => WG.d[k] > 140)) return;                  // deep sea: the water plane
    const L = S * n, x0 = WG.ox + i * S, y0 = WG.oy + j * S, x1 = x0 + L, y1 = y0 + L, cx = x0 + L / 2, cy = y0 + L / 2;
    if (ks.every(k => WG.f[k] !== 2 && Math.abs(WG.h[k]) < 0.01 && WG.d[k] < -140) && !nearSandy(cx, cy)) { chunkAt(cx, cy).g.ground.flat(x0, y0, x1, y1, -OFF, mat(hash3(i, j, 19) % 3 ? grass : grass2, 4)); return; }
    const a = [x0, vy(k00), y0], b = [x1, vy(k10), y0], c = [x1, vy(k11), y1], d = [x0, vy(k01), y1];
    const m = Math.max(WG.m[k00], WG.m[k10], WG.m[k01], WG.m[k11]), D = (WG.d[k00] + WG.d[k11]) / 2, kk = hash3(i, j, 17);
    const g = chunkAt(cx, cy).g[m > 6 ? 'solid' : 'ground'];
    const tri = (p, q, r, kh) => {
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
      let ax = uy * wz - uz * wy, ay = uz * wx - ux * wz, az = ux * wy - uy * wx; const l = Math.hypot(ax, ay, az) || 1; if (ay < 0) { ax = -ax; ay = -ay; az = -az; }
      g.tri(p, q, r, colFor([ax / l, ay / l, az / l], (p[1] + q[1] + r[1]) / 3 + OFF, m, D, cx, cy, kh), [ax, ay, az]);
    };
    if (kk & 1) { tri(a, b, c, kk); tri(a, c, d, kk >> 3); } else { tri(a, b, d, kk); tri(b, c, d, kk >> 3); }
  };
  for (let j = 0; j + 2 < WG.ny; j += 2) for (let i = 0; i + 2 < nx; i += 2) {
    let land = false;
    for (let b = 0; b <= 2 && !land; b++) for (let a = 0; a <= 2; a++) if (WG.f[i + a + (j + b) * nx] === 2) { land = true; break; }
    if (!land) { cell(i, j, 2); continue; }
    cell(i, j, 1); cell(i + 1, j, 1); cell(i, j + 1, 1); cell(i + 1, j + 1, 1);
  }
  // trees: pines on the slopes (standing on the ground there), the broad trees are drawn with the others
  const bark = rgb01('#5a4632'), green = rgb01('#2f5a32');
  for (const T of ISL_TREES) {
    if (!T.pine) continue;
    const g = chunkAt(T.x, T.y).g.solid, h = T.h, r = T.r, z = T.z;
    g.cyl(T.x, T.y, z, z + h * 0.3, 1.8, 5, bark);
    for (const [a, b, k] of [[0.18, 0.58, 1], [0.4, 0.8, 0.74], [0.6, 1, 0.48]]) g.cone(T.x, T.y, z + h * a, z + h * b, r * k, 7, green);
  }
}
