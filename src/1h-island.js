/* =========================================================
   ĐẢO (the user asked for the map to be one island like the big open-world games: a natural coast, the
   parts of the map flowing into each other, not boxes in the sea): one coastline wanders round everything.
   - islandD(x, y): signed distance to the coast (< 0 on land). The coast is a smooth union of the parts of
     the map (Gia Lâm and a new mountain corner north-west of it, everything east of the old strait, the
     south, a mountain peninsula south-west) pushed out by a wandering margin (coastMargin): capes, coves,
     the bay of Hạ Long between the peninsula and the south. Where the parts already had beaches (the
     south's coast, the cross-map road's coast) the sea stays close.
   - The new land (wild: not inside any part, inContent) carries Gia Lâm's ranges on past its edges
     (hillsRaw in 1b-land.js), falling away towards the flat parts and down to the beaches.
   - WG: heights sampled once on a 40-unit grid lined up with Gia Lâm's (LG), so the two meet exactly;
     wildAt reads it (landHeight, heightAt, the camera). Walls: the sea and the steep hills, in 40-unit runs.
   Mesh: buildIsland in 3r-island.js; map: drawIslandMap in 3e-maps.js.
   ========================================================= */
var ISL_READY = false;
// the parts of the map that stay land, with a rounding radius per corner [nw, ne, sw, se]
const ISL_RECTS = [
  { x0: LAND.x0, x1: LAND.x1, y0: NORTH.y0, y1: LAND.y1, r: [2600, 0, 0, 0] },          // Gia Lâm + the mountain corner
  { x0: LAND.x1, x1: BELT.x1, y0: NORTH.y0, y1: SOUTH.y0, r: [0, 520, 0, 0] },          // the north, the old straits, the city, the east, the belt
  { x0: SOUTH.x0, x1: BELT.x1, y0: SOUTH.y0, y1: SOUTH.y1, r: [0, 0, 520, 520] },       // the south and the belt's coast
  { x0: LAND.x0, x1: -3900, y0: 6000, y1: 10000, r: [0, 0, 1300, 900] },               // the peninsula
  { x0: -3000, x1: BELT.x1, y0: NORTH.y0 - 1900, y1: NORTH.y0 + 200, r: [1500, 1500, 0, 0] },   // the northern range behind the north
];
// the parts themselves (inside: not wild land); the flat ones pull the hills down near them
const ISL_FLAT = [NORTH, SOUTH, { x0: BELT.x0, x1: BELT.x1, y0: BELT.y0, y1: BELT.y1 }, { x0: LAND.x1, x1: BELT.x0, y0: NORTH.y1, y1: SOUTH.y0 }];
const inBox = (B, x, y) => x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1;
const inLandBox = (x, y) => inBox(LAND, x, y);
const inContent = (x, y) => inLandBox(x, y) || ISL_FLAT.some(B => inBox(B, x, y));
function boxDist(B, x, y) { const dx = Math.max(B.x0 - x, 0, x - B.x1), dy = Math.max(B.y0 - y, 0, y - B.y1); return Math.hypot(dx, dy); }
function sdRB(x, y, R) {
  const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, px = x - cx, py = y - cy;
  const r = px > 0 ? (py > 0 ? R.r[3] : R.r[1]) : (py > 0 ? R.r[2] : R.r[0]);
  const qx = Math.abs(px) - (R.x1 - R.x0) / 2 + r, qy = Math.abs(py) - (R.y1 - R.y0) / 2 + r;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// small islands off the coast (drawn as wild land: beach, grass, trees), kept out of the bay of Hạ Long
const ISL_ISLETS = [[-8000, -3600, 260], [-7900, 2400, 180], [-1600, -8900, 300], [4600, -8750, 220], [11900, -2600, 330], [11800, 4300, 210], [12000, 7600, 260], [5200, 11900, 240], [-7300, 9200, 200]];
function islandCore(x, y) {
  let d = sdRB(x, y, ISL_RECTS[0]); for (let k = 1; k < ISL_RECTS.length; k++) d = smin(d, sdRB(x, y, ISL_RECTS[k]), 1100);
  for (const [ix, iy, r] of ISL_ISLETS) { const e = Math.hypot(x - ix, y - iy) - r * (0.8 + 0.4 * vnoise(Math.atan2(y - iy, x - ix) * 1.3 + 9, r, 75)); if (e < d) d = e; }
  return d;
}
// how far the coast lies out from the parts: wandering capes and coves; close by the old beaches
function coastMargin(x, y) {
  let m = 60 + 900 * Math.pow(vnoise(x / 5200, y / 5200, 71), 1.6) + 170 * vnoise(x / 1400, y / 1400, 72) + 60 * vnoise(x / 420, y / 420, 74);
  const w = Math.max(sstep(SOUTH.y1 - 500, SOUTH.y1 - 40, y) * sstep(SOUTH.x0 + 100, SOUTH.x0 + 700, x), sstep(BELT.x1 - 500, BELT.x1 - 40, x) * sstep(8300, 8900, y));
  if (w > 0) m = lerp(m, 50 + 80 * vnoise(x / 700, y / 700, 73), w);
  return Math.max(35, m);
}
function islandD(x, y) { return islandCore(x, y) - coastMargin(x, y); }
// the ground of the wild land: beach down into the sea, Gia Lâm's ranges carried on west of the old strait
function islandBase(D) { return D < -110 ? 0 : D < 0 ? -6.6 * sstep(-110, 0, D) : Math.max(-24, -6.6 - D * 0.15); }
// (west of the old strait Gia Lâm's ranges run on; elsewhere ranges of their own, highest far from the parts)
function islandHills(x, y, D) {
  if (D > -40) return 0;
  let dF = 1e9; for (const B of ISL_FLAT) dF = Math.min(dF, boxDist(B, x, y));
  const k = sstep(120, 900, dF) * sstep(40, 700, -D);
  if (k <= 0) return 0;
  const w = sstep(200, -650, x), own = w < 1 ? (200 + 700 * ridged(x, y)) * sstep(150, 1000, dF) : 0;
  return k * lerp(own, w > 0 ? hillsRaw(x, y) : 0, w);
}
const WG = { s: 40, ox: LAND.x0 - 40 * Math.ceil((LAND.x0 - ISLE.x0) / 40), oy: LAND.y0 - 40 * Math.ceil((LAND.y0 - ISLE.y0) / 40) };
WG.nx = Math.ceil((ISLE.x1 - WG.ox) / WG.s) + 1; WG.ny = Math.ceil((ISLE.y1 - WG.oy) / WG.s) + 1;
WG.h = new Float32Array(WG.nx * WG.ny); WG.d = new Float32Array(WG.nx * WG.ny); WG.m = new Float32Array(WG.nx * WG.ny); WG.f = new Uint8Array(WG.nx * WG.ny);
if (ISLAND) {
  for (let j = 0; j < WG.ny; j++) for (let i = 0; i < WG.nx; i++) {
    const x = WG.ox + i * WG.s, y = WG.oy + j * WG.s, k = i + j * WG.nx, D = islandD(x, y);
    WG.d[k] = D;
    if (inLandBox(x, y)) { WG.f[k] = 2; WG.h[k] = terrainAt(x, y); continue; }
    if (ISL_FLAT.some(B => inBox(B, x, y))) { WG.f[k] = 1; continue; }
    const m = islandHills(x, y, D); WG.m[k] = m; WG.h[k] = islandBase(D) + m;
  }
  // VỊNH HẠ LONG: the islands and junks that the new land covers are gone
  for (let k = KARST.length - 1; k >= 0; k--) if (islandD(KARST[k].x, KARST[k].y) < KARST[k].r + 50) KARST.splice(k, 1);
  for (let k = BOATS.length - 1; k >= 0; k--) if (islandD(BOATS[k].x, BOATS[k].y) < 60) BOATS.splice(k, 1);
}
const wgAt = (i, j) => WG.h[clamp(i, 0, WG.nx - 1) + clamp(j, 0, WG.ny - 1) * WG.nx];
function wildAt(x, y) {
  const fx = (x - WG.ox) / WG.s, fy = (y - WG.oy) / WG.s, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  return lerp(lerp(wgAt(i, j), wgAt(i + 1, j), u), lerp(wgAt(i, j + 1), wgAt(i + 1, j + 1), u), v);
}
const ISL_TREES = [];
if (ISLAND) {
  // walls: the sea past the coast and the steep hills, in 40-unit runs along each row (the parts keep their own)
  const S = WG.s;
  for (let j = 0; j < WG.ny - 1; j++) {
    let sea = null, hill = null;
    const y = WG.oy + j * S;
    for (let i = 0; i <= WG.nx - 1; i++) {
      const x = WG.ox + i * S, cx = x + S / 2, cy = y + S / 2, k = i + j * WG.nx, last = i === WG.nx - 1;
      const mine = !last && !inContent(cx, cy);
      const isSea = mine && islandD(cx, cy) > 0;
      const isHill = mine && !isSea && (WG.m[k] + WG.m[k + 1] + WG.m[k + WG.nx] + WG.m[k + WG.nx + 1]) / 4 > 6;
      if (isSea && sea === null) sea = x; else if (!isSea && sea !== null) { addSolid(sea, y, x, y + S, false); sea = null; }
      if (isHill && hill === null) hill = x; else if (!isHill && hill !== null) { addSolid(hill, y, x, y + S); hill = null; }
    }
  }
  const B = 4000, X0 = WG.ox, Y0 = WG.oy, X1 = WG.ox + (WG.nx - 1) * S, Y1 = WG.oy + (WG.ny - 1) * S;
  addSolid(X0 - B, Y0 - B, X1 + B, Y0, false); addSolid(X0 - B, Y1, X1 + B, Y1 + B, false);
  addSolid(X0 - B, Y0, X0, Y1, false); addSolid(X1, Y0, X1 + B, Y1, false);
  // pines on the lower slopes, a few broad trees on the flat wild ground
  withRng(6151, () => {
    let pines = 0, broad = 0;
    for (let t = 0; t < 30000 && (pines < 900 || broad < 140); t++) {
      const x = sr(WG.ox, X1), y = sr(WG.oy, Y1);
      if (inContent(x, y)) continue;
      const D = islandD(x, y); if (D > -150) continue;
      const fx = Math.round((x - WG.ox) / S), fy = Math.round((y - WG.oy) / S), m = WG.m[clamp(fx, 0, WG.nx - 1) + clamp(fy, 0, WG.ny - 1) * WG.nx];
      if (m > 14 && m < 330 && pines < 900) {
        if (vnoise(x / 900, y / 900, 77) < 0.42) continue;   // forest in patches
        const h = wildAt(x, y); ISL_TREES.push({ x, y, z: h - 3, pine: true, h: sr(55, 90), r: sr(13, 20) }); pines++;
      } else if (m < 1 && broad < 140 && srand() < 0.12 && !circAt(x, y, 30)) {
        const r = sr(22, 34); addTree(x, y, r); ISL_TREES.push({ x, y, pine: false }); broad++;
      }
    }
  });
  ISL_READY = true;
}
