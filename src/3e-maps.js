const mapCv = document.createElement('canvas'); mapCv.width = mapCv.height = Math.ceil(MW * MAPS);
const REGION_MAP = { block: '#3d4352', park: '#2f6b3b', water: '#1a4f72', downtown: '#4c5363', stadium: '#475063', parking: '#353a46', market: '#5d4a38', police: '#34476e', hospital: '#5e3e4a', paint: '#5e4b2c', gas: '#4b4538', pagoda: '#5e3434', tower: '#4c5363', port: '#3a4048', mall: '#4a3f5e' };
function buildMap() {
  vpPrepare(); mienPrepare();
  const m = mapCv.getContext('2d');
  m.setTransform(MAPS, 0, 0, MAPS, -MX0 * MAPS, -MX0 * MAPS);
  paintMap(m);
}
// the static map in world units: drawn once small (mapCv) and again sharp when the big map is zoomed in
function paintMap(m) {
  m.fillStyle = '#10324a'; m.fillRect(MX0, MX0, MW, MW);
  if (ISLAND) drawIslandMap(m);
  drawLandMap(m);
  drawSouthMap(m);
  if (MERGED) drawBeltMap(m);
  drawNorthMap(m);
  if (MERGED) { if (!ISLAND) { m.fillStyle = '#4f6a37'; m.fillRect(MG.x0, MG.y0, MG.x1 - MG.x0, MG.y1 - MG.y0); } m.fillStyle = '#10324a'; m.fillRect(MG.x0, MRIV.y0, MG.x1 - MG.x0, MRIV.y1 - MRIV.y0); }   // the land in the old straits (1f-merge.js)
  m.fillStyle = '#2b303b'; m.fillRect(-SHORE, -SHORE, SPAN + 2 * SHORE, SPAN + 2 * SHORE);
  m.fillRect(EBOUND.x0, EBOUND.y0, EBOUND.x1 - EBOUND.x0, EBOUND.y1 - EBOUND.y0);
  for (const r of regions) { m.fillStyle = REGION_MAP[r.type] || '#3d4352'; const I = r.in; m.fillRect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0); }
  // the police headquarters in the inner city: its yellow wall round the station yard
  { const Q = PHQ; m.strokeStyle = '#d2a843'; m.lineWidth = 8; m.strokeRect(Q.x0 + 4, Q.y0 + 4, Q.x1 - Q.x0 - 8, Q.y1 - Q.y0 - 8); m.fillStyle = REGION_MAP.police; m.fillRect(Q.gx - Q.gw, Q.y1 - 10, Q.gw * 2, 12); }
  // the gangs' bases: the wall in the gang's colour, the big house (6zzf-cancu.js)
  for (const C of CB.list) { m.strokeStyle = C.H.def.tag; m.lineWidth = 10; m.strokeRect(C.x0 + 5, C.ya + 5, C.x1 - C.x0 - 10, C.yb - C.ya - 10); m.fillStyle = '#1b1f28'; const a = C.y0 + C.s * C.B[2], b = C.y0 + C.s * C.B[3]; m.fillRect(C.cx + C.B[0], Math.min(a, b), C.B[1] - C.B[0], Math.abs(b - a)); m.fillStyle = '#3d4352'; m.fillRect(C.cx - CB_GATE, C.y0 - 11, CB_GATE * 2, 22); }
  m.fillStyle = '#1a4f72'; for (const r of regions) if (r.pond) { m.beginPath(); m.arc(r.pond.x, r.pond.y, r.pond.r, 0, TAU); m.fill(); }
  m.strokeStyle = '#646a78'; m.lineWidth = 16; m.beginPath();
  for (const r of regions) if (r.alley) { const a = r.alley; if (a.h) { m.moveTo(a.x0, (a.y0 + a.y1) / 2); m.lineTo(a.x1, (a.y0 + a.y1) / 2); } else { m.moveTo((a.x0 + a.x1) / 2, a.y0); m.lineTo((a.x0 + a.x1) / 2, a.y1); } }
  m.stroke();
  m.strokeStyle = '#8d93a3'; m.lineWidth = RW * 1.7; m.lineCap = 'square'; m.beginPath();
  for (const e of edges) { if (e.bridge || e.land) continue; m.moveTo(e.x0, e.y0); m.lineTo(e.x1, e.y1); }
  m.stroke();
  m.strokeStyle = '#c3c8d2'; m.beginPath(); for (const e of edges) { if (!e.bridge || e.land) continue; m.moveTo(e.x0, e.y0); m.lineTo(e.x1, e.y1); } m.stroke();
  if (ISLAND) { m.lineWidth = RW * 1.7; m.lineJoin = 'round'; for (const br of [false, true]) { m.strokeStyle = br ? '#c3c8d2' : '#8d93a3'; m.beginPath(); for (const e of REDGES) { if (!!e.rb !== br || e.deo) continue; const A = nodes[e.a], B = nodes[e.b]; m.moveTo(A.x, A.y); m.lineTo(B.x, B.y); } m.stroke(); } if (DEO.E) { m.strokeStyle = '#a7adbb'; m.lineWidth = DEO.w * 1.8; m.beginPath(); for (const Q of [DEO.pts, DEO.down]) Q.forEach((p, i) => i ? m.lineTo(p[0], p[1]) : m.moveTo(p[0], p[1])); m.stroke(); m.fillStyle = '#c9c0ae'; m.beginPath(); m.arc(DEO.plaza.x, DEO.plaza.y, DEO.plaza.r, 0, TAU); m.fill(); } m.lineJoin = 'miter'; }   // the ring road (1h-island.js), the mountain road (1i-elev.js)
  if (MERGED) { m.strokeStyle = '#8d93a3'; m.lineWidth = RW * 1.7; m.lineJoin = 'round'; m.beginPath(); for (const e of BEDGES) { const A = nodes[e.a], B = nodes[e.b]; m.moveTo(A.x, A.y); m.lineTo(B.x, B.y); } m.stroke(); m.lineJoin = 'miter'; }
  if (MERGED) { m.strokeStyle = '#8d93a3'; m.beginPath(); for (const e of edges) { const A = nodes[e.a], B = nodes[e.b]; if (!e.land || !(inMerge(A.x, A.y) || inMerge(B.x, B.y) || inMerge((A.x + B.x) / 2, (A.y + B.y) / 2))) continue; m.moveTo(A.x, A.y); m.lineTo(B.x, B.y); } m.stroke(); }
  if (LM.paths.length) {
    m.save(); m.lineCap = m.lineJoin = 'round'; m.lineWidth = RW * 1.7; m.strokeStyle = '#8d93a3';
    m.beginPath();
    for (const path of LM.paths) path.forEach(([x, y], i) => i ? m.lineTo(x, y) : m.moveTo(x, y));
    m.stroke(); m.restore();
  }
  vpPaint(m);
  trPaint(m); lhPaint(m); cvPaint(m); cnPaint(m); aerPaint(m); ghoPaint(m); tnPaint(m);   // the railway (6zzj-tauhoa.js)
  kqMap(m);   // the training ground (6zv-quandoi.js)
  kmMap(m);   // the villas and the temple (6zu-khumoi.js)
}
// ĐẢO (1h-island.js): the wild land from its height grid, one pixel per cell: beaches, grass, the ranges
// shaded by a light from the north-west (drawn under the parts of the map, which paint over it)
const ISL_IMG = [null, null];
function drawIslandMap(m) {
  m.imageSmoothingEnabled = true;
  m.drawImage(islandImg(false), WG.ox - WG.s / 2, WG.oy - WG.s / 2, WG.nx * WG.s, WG.ny * WG.s);
}
// hills: false = the wild land, true = Gia Lâm's own hills (drawn over its plain in drawLandMap)
// relief of the parts' own mountains for the map's shading: h = height, p = kind and place (peak 0–1 from
// the foot to the top, mesa 2–2.5, the volcano 3)
const REL = { h: null, p: null };
function islRelief() {
  if (REL.h) return;
  REL.h = new Float32Array(WG.nx * WG.ny); REL.p = new Float32Array(WG.nx * WG.ny);
  const stamp = (M, fn) => {
    const i0 = Math.floor((M.x - M.r - WG.ox) / WG.s), i1 = Math.ceil((M.x + M.r - WG.ox) / WG.s), j0 = Math.floor((M.y - M.r - WG.oy) / WG.s), j1 = Math.ceil((M.y + M.r - WG.oy) / WG.s);
    for (let j = Math.max(0, j0); j <= Math.min(WG.ny - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(WG.nx - 1, i1); i++) {
      const t = 1 - Math.hypot(WG.ox + i * WG.s - M.x, WG.oy + j * WG.s - M.y) / M.r; if (t <= 0) continue;
      const k = i + j * WG.nx, [h, p] = fn(t); if (h > REL.h[k]) { REL.h[k] = h; REL.p[k] = p; }
    }
  };
  for (const M of PEAKS_N) stamp(M, t => [M.h * t, Math.max(0.01, t)]);
  for (const M of MESAS) stamp(M, t => [M.h * Math.min(1, t * 4), 2 + Math.min(0.5, t * 2)]);
  stamp(VOLCANO, t => [VOLCANO.h * t * (t > 0.8 ? 0.6 : 1), 3]);
}
function islandImg(hills) {
  if (!ISL_IMG[+hills]) {
    if (!hills) { wgCols(); islRelief(); }
    const c = document.createElement('canvas'); c.width = WG.nx; c.height = WG.ny;
    const x2 = c.getContext('2d'), im = x2.createImageData(WG.nx, WG.ny), px = im.data;
    for (let j = 0; j < WG.ny; j++) for (let i = 0; i < WG.nx; i++) {
      const k = i + j * WG.nx, D = WG.d[k];
      if (D > 0 || (hills ? WG.f[k] !== 2 || WG.h[k] < 4 : WG.f[k] === 2)) continue;
      const h = WG.h[k], mm = WG.m[k], x = WG.ox + i * WG.s, y = WG.oy + j * WG.s;
      if (!hills && WG.f[k] === 1 && !flatPart(x, y)) continue;   // the city, the east district, the river: drawn later
      let col;
      const gc = () => { const c = wgCol(k); return [c[0] * 230, c[1] * 230, c[2] * 230]; };
      if (!hills && WG.f[k] === 1) { col = gc(); const p = REL.p[k]; if (p) col = p > 1.5 ? (p > 2.5 ? [70, 62, 58] : mixRgb([150, 84, 50], [196, 124, 76], p - 2)) : mixRgb([128, 126, 122], [236, 240, 244], sstep(0.35, 0.6, p)); }
      else if (!hills && mm < 4 && (D > -130 || (D > -420 && (boxDist(SOUTH, x, y) < 320 || (x > BELT.x1 - 40 && y > 8500))))) col = D > -35 ? [185, 166, 116] : [200, 178, 122];
      else if (h < 4) col = hills ? [77, 98, 56] : gc();
      else { const t = Math.min(1, h / 650); col = h > 660 ? [228, 232, 236] : mixRgb([62, 90, 52], [128, 118, 100], t); }
      const R = hills ? wgAt : (a, b) => wgAt(a, b) + REL.h[clamp(a, 0, WG.nx - 1) + clamp(b, 0, WG.ny - 1) * WG.nx];
      const sh = clamp(1 + ((R(i - 1, j - 1) - R(i + 1, j + 1)) / 80) * 0.5, 0.55, 1.35);
      px[k * 4] = clamp(col[0] * sh, 0, 255); px[k * 4 + 1] = clamp(col[1] * sh, 0, 255); px[k * 4 + 2] = clamp(col[2] * sh, 0, 255);
      px[k * 4 + 3] = D > -20 ? 255 * clamp(-D / 20, 0, 1) : 255;
    }
    x2.putImageData(im, 0, 0); ISL_IMG[+hills] = c;
  }
  return ISL_IMG[+hills];
}
// CUNG ĐƯỜNG XUYÊN MIỀN (1g-belt.js): each landscape's ground, dunes, lakes (the road is drawn with the others)
function drawBeltMap(m) {
  let y0 = BELT.y0;
  if (!ISLAND) for (const z of BZONES) { m.fillStyle = BZ_GROUND[z.k][0]; for (const [a, b] of [[y0, Math.min(z.y1, MG.y0)], [Math.max(y0, MG.y0), Math.min(z.y1, MG.y1)], [Math.max(y0, MG.y1), z.y1]]) if (b > a) { const x0 = beltX0((a + b) / 2); m.fillRect(x0, a, BELT.x1 - x0, b - a); } y0 = z.y1; }
  m.fillStyle = '#cdb075'; for (const d of BDUNES) { m.beginPath(); m.arc(d.x, d.y, d.r, 0, TAU); m.fill(); }
  m.fillStyle = '#2d6478'; for (const l of BLAKES) { m.beginPath(); m.arc(l.x, l.y, l.r, 0, TAU); m.fill(); }
}
// MIỀN CẢNH ĐẸP (1d-south.js): grass, beaches, the desert, the bay's islands, roads, squares and each sight's shape
function drawSouthMap(m) {
  const S = SOUTH, bw = RW + 10;
  if (!ISLAND) { m.fillStyle = '#4f6a37'; m.fillRect(S.x0, S.y0, S.x1 - S.x0, S.y1 - S.y0); }
  if (!ISLAND) {
    m.fillStyle = '#c8b27a'; m.fillRect(S.x0, S.y0, S.x1 - S.x0, SY[0] - bw - S.y0); m.fillRect(S.x0, SY[2] + bw, S.x1 - S.x0, S.y1 - SY[2] - bw);
    m.fillRect(S.x0, S.y0, SX[0] - bw - S.x0, S.y1 - S.y0); m.fillRect(SX[3] + bw, S.y0, S.x1 - SX[3] - bw, S.y1 - S.y0);
  }
  if (!ISLAND) { m.fillStyle = '#cdb075'; m.fillRect(SX[0] + bw, SY[1] + bw, SX[1] - SX[0] - 2 * bw, SY[2] - SY[1] - 2 * bw); }
  m.fillStyle = '#7d7a6c'; for (const k of KARST) { m.beginPath(); m.arc(k.x, k.y, k.r, 0, TAU); m.fill(); }
  m.fillStyle = '#4d6a36'; for (const k of KARST) { m.beginPath(); m.arc(k.x, k.y, k.r * 0.45, 0, TAU); m.fill(); }
  m.lineCap = 'square';
  for (const r of SROADS) { m.strokeStyle = r.kind === 'bridge' ? '#c3c8d2' : '#8d93a3'; m.lineWidth = r.w * 1.7; m.beginPath(); m.moveTo(r.x0, r.y0); m.lineTo(r.x1, r.y1); m.stroke(); }
  for (const T of SIGHTS) {
    const p = T.plaza; m.fillStyle = '#a89f88'; m.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
    const c = T.circ[0];
    if (T.key === 'terrace') for (let k = 0; k < 6; k++) { m.fillStyle = k % 2 ? '#9fb447' : '#6f9a3a'; m.beginPath(); m.arc(c[0], c[1], c[2] * (1 - k / 6.5), 0, TAU); m.fill(); }
    else if (T.key === 'golden') { m.fillStyle = '#3f5f2e'; m.beginPath(); m.arc(c[0], c[1], c[2], 0, TAU); m.fill(); m.strokeStyle = '#e8c35a'; m.lineWidth = 26; m.beginPath(); m.arc(c[0], c[1], c[2] * 0.89, Math.PI * 1.05, Math.PI * 1.95); m.stroke(); }
    else if (T.key === 'lake') { m.fillStyle = '#2f6f80'; m.beginPath(); m.ellipse(T.x, T.y, 520, 360, 0, 0, TAU); m.fill(); m.fillStyle = '#5d7f3a'; m.beginPath(); m.arc(T.x + 120, T.y + 40, 34, 0, TAU); m.fill(); }
    else if (T.key === 'arena') { m.fillStyle = '#d2c29c'; m.beginPath(); m.ellipse(T.x, T.y, 230, 180, 0, 0, TAU); m.fill(); m.fillStyle = '#c9a96a'; m.beginPath(); m.ellipse(T.x, T.y, 133, 104, 0, 0, TAU); m.fill(); }
    else if (T.key === 'pyramid') { m.fillStyle = '#e0c48a'; for (const [x0, y0, x1, y1] of T.solid.slice(0, 3)) { m.beginPath(); m.moveTo(x0, y1); m.lineTo((x0 + x1) / 2, y0); m.lineTo(x1, y1); m.closePath(); m.fill(); } }
    else if (T.key === 'iron') { m.strokeStyle = '#8a7356'; m.lineWidth = 14; m.strokeRect(T.x - 102, T.y - 102, 204, 204); m.beginPath(); m.moveTo(T.x - 102, T.y - 102); m.lineTo(T.x + 102, T.y + 102); m.moveTo(T.x + 102, T.y - 102); m.lineTo(T.x - 102, T.y + 102); m.stroke(); }
    else { m.fillStyle = T.key === 'statue' ? '#5fa596' : T.key === 'pillar' ? '#3f7a6e' : '#c8ae74'; for (const [x0, y0, x1, y1] of T.solid) m.fillRect(x0, y0, x1 - x0, y1 - y0); }
  }
}
// MIỀN THIÊN NHIÊN (1e-north.js): each landscape's ground, pools, the lake, mesas, peaks, the volcano and its lava, roads, squares
function drawNorthMap(m) {
  const N0 = NORTH, xs = [N0.x0, NX[1], NX[2], N0.x1], ys = [N0.y1, NY[1], N0.y0];
  const COLS = { swamp: '#4a5631', bamboo: '#4b7333', canyon: '#a8643c', pine: '#3a5a30', snow: '#dfe6ee', volcano: '#2e2a28' };
  if (!ISLAND) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { m.fillStyle = COLS[NB_KEYS[r][c]]; m.fillRect(xs[c], ys[r + 1], xs[c + 1] - xs[c], ys[r] - ys[r + 1]); }
  const disc = (x, y, r, col) => { m.fillStyle = col; m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill(); };
  for (const p of NPOOLS) disc(p.x, p.y, p.r, '#3b4e3a');
  for (const [x, y, r] of NLAKE.circ) disc(x, y, r, '#2d6478');
  disc(WATERFALL.pool.x, WATERFALL.pool.y, WATERFALL.pool.r, '#3d7f96');
  { const C = WATERFALL.cliff; m.fillStyle = '#6f6c62'; m.fillRect(C.x0, C.y0, C.x1 - C.x0, C.y1 - C.y0); m.fillStyle = '#7fb6c9'; m.fillRect(C.x0, WATERFALL.y - 36, C.x1 - C.x0 - 40, 72); }
  if (!ISLAND) { for (const M of MESAS) { disc(M.x, M.y, M.r, '#8f4a2c'); disc(M.x, M.y, M.r * 0.8, '#c07a48'); }
    for (const M of PEAKS_N) { disc(M.x, M.y, M.r, '#7d7f84'); disc(M.x, M.y, M.r * 0.55, '#f3f6f9'); } }
  m.fillStyle = '#2f5a32'; for (const T of PINES) if (!T.snow) m.fillRect(T.x - 8, T.y - 8, 16, 16);
  m.fillStyle = '#6f9a3a'; for (const B of BAMBOO) m.fillRect(B.x - 9, B.y - 9, 18, 18);
  const V = VOLCANO; if (!ISLAND) { disc(V.x, V.y, V.r, '#3d3532'); disc(V.x, V.y, V.r * 0.6, '#2b2725'); } disc(V.x, V.y, V.crater * 1.1, '#ff6a1a');
  m.strokeStyle = '#ff6a1a'; m.lineWidth = 22; m.lineCap = 'round';
  for (const F of LAVA_FLOWS) { m.beginPath(); m.moveTo(V.x + Math.cos(F.a) * V.crater, V.y + Math.sin(F.a) * V.crater); m.lineTo(V.x + Math.cos(F.a) * (V.r + 120), V.y + Math.sin(F.a) * (V.r + 120)); m.stroke(); }
  for (const L of LAVA) disc(L.x, L.y, L.r, '#ff7a26');
  m.lineCap = 'square';
  for (const r of NROADS) { m.strokeStyle = r.kind === 'bridge' ? '#c3c8d2' : '#8d93a3'; m.lineWidth = r.w * 1.7; m.beginPath(); m.moveTo(r.x0, r.y0); m.lineTo(r.x1, r.y1); m.stroke(); }
  m.fillStyle = '#a89f88'; for (const T of NSPOTS) { const p = T.plaza; m.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); }
}
// the mainland: plain, rice fields, hills and mountains shaded by height, peaks, villages, roads
function drawLandMap(m) {
  m.fillStyle = '#4d6238'; m.fillRect(LAND.x0, LAND.y0, LAND.x1 - LAND.x0, LAND.y1 - LAND.y0);
  for (const f of PADDIES) { m.fillStyle = { green: '#4f7a34', young: '#66893d', ripe: '#8a7d3a', flood: '#4f716c' }[f.k]; m.fillRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0); }
  for (let j = 0; j < LG.ny - 1; j++) for (let i = 0; i < LG.nx - 1; i++) {
    const h = lgAt(i, j);
    if (h < -0.3) m.fillStyle = h < -6 ? '#1a4f72' : '#6b5f47';                   // Gia Lâm: the Đuống and its banks
    else if (h < 4 || ISLAND) continue;   // (the island draws the hills, shaded like its own: drawIslandMap)
    else { const k = Math.min(1, h / 650); m.fillStyle = rgbStr(mixRgb([62, 90, 52], [128, 118, 100], k)); }
    m.fillRect(LAND.x0 + i * LG.s, LAND.y0 + j * LG.s, LG.s + 1, LG.s + 1);
  }
  if (ISLAND) m.drawImage(islandImg(true), WG.ox - WG.s / 2, WG.oy - WG.s / 2, WG.nx * WG.s, WG.ny * WG.s);
  m.fillStyle = '#8f8a7a'; for (const p of PEAKS) { m.beginPath(); m.arc(p.x, p.y, p.r, 0, TAU); m.fill(); }
  m.fillStyle = '#b98a6a'; for (const b of LHOUSES) m.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  // Trâu Quỳ and Bát Tràng: their streets (lanes paler and thinner) and buildings, as on the real map
  for (const T of TOWNS) { m.fillStyle = '#56603f'; const b = T.box; m.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }
  m.lineCap = 'round'; m.lineJoin = 'round';
  for (const pass of [0, 1]) for (const r of TROADS) {
    if (r.traffic !== !!pass) continue;
    m.strokeStyle = r.traffic ? '#8d93a3' : '#6f7268'; m.lineWidth = r.w * 1.8; m.beginPath(); m.moveTo(r.p[0], r.p[1]);
    for (let i = 2; i < r.p.length; i += 2) m.lineTo(r.p[i], r.p[i + 1]);
    m.stroke();
  }
  for (const b of TBLD) {
    m.fillStyle = b.roof === 1 ? '#a8573f' : b.roof === 2 ? '#7c8790' : '#b9a58c';
    m.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.lineTo(b.x + b.c * u * b.hx - b.s * v * b.hy, b.y + b.s * u * b.hx + b.c * v * b.hy); m.fill();
  }
  m.lineCap = 'square';
  for (const r of LROADS) { m.strokeStyle = r.kind === 'hw' ? '#8d93a3' : r.kind === 'ridge' ? '#d6a957' : r.kind === 'dirt' ? '#8a7050' : '#7d7f86'; m.lineWidth = r.w * 1.7; m.beginPath(); m.moveTo(r.x0, r.y0); m.lineTo(r.x1, r.y1); m.stroke(); }
  m.fillStyle = '#9a9483'; m.fillRect(LOOKOUT.x0, LOOKOUT.y0, LOOKOUT.x1 - LOOKOUT.x0, LOOKOUT.y1 - LOOKOUT.y0);
  m.fillRect(AVE_END.x0, AVE_END.y0, AVE_END.x1 - AVE_END.x0, AVE_END.y1 - AVE_END.y0);
  // the avenue, end to end: a gold line down its middle
  m.strokeStyle = 'rgba(232,190,90,0.85)'; m.lineWidth = 16; m.beginPath(); m.moveTo(AVE_X0, AVE_Y); m.lineTo(EAST.x1, AVE_Y); m.stroke();
  // the Trẻ Trâu motorbike yard
  m.fillStyle = '#6f6a62'; m.fillRect(BIKE_LOT.x0, BIKE_LOT.y0, BIKE_LOT.x1 - BIKE_LOT.x0, BIKE_LOT.y1 - BIKE_LOT.y0);
  m.fillStyle = '#e04fb0'; for (const q of BIKE_LOT.slots) m.fillRect(q.x - 4, q.y - 9, 8, 18);
  // the army base: yard, walls, buildings, helipad
  const B = BASE;
  m.fillStyle = '#7d7c73'; m.fillRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
  m.fillStyle = '#7d7f86'; m.fillRect(B.gx - B.gw, B.y1, B.gw * 2, CAUSE[1] - RW - B.y1 + 2);
  m.strokeStyle = '#4d5a33'; m.lineWidth = 14; m.strokeRect(B.x0 + 7, B.y0 + 7, B.x1 - B.x0 - 14, B.y1 - B.y0 - 14);
  m.fillStyle = '#7d7c73'; m.fillRect(B.gx - B.gw, B.y1 - 16, B.gw * 2, 18);
  m.fillStyle = '#56653a'; for (const b of [...B.barracks, B.hq]) m.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  for (const e of B.tents) m.fillRect(e.x - 26, e.y - 20, 52, 40);
  m.fillStyle = '#5d5f62'; m.beginPath(); m.arc(B.pad.x, B.pad.y, B.pad.r, 0, TAU); m.fill();
  // the disputed ground: dirt yard, its roads and the cover
  const R = ARENA;
  m.fillStyle = '#7a6a52'; for (const r of [R.roadN, R.roadS]) m.fillRect(r.x - r.w, r.y0, r.w * 2, r.y1 - r.y0);
  m.fillStyle = '#8a7a5c'; m.fillRect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
  for (const c of R.cover) { m.fillStyle = c.kind === 'container' ? '#b5452f' : c.kind === 'crates' ? '#9a7448' : c.kind === 'wreck' ? '#2b2622' : c.kind === 'sandbag' ? '#b39b6b' : '#d0ccc0'; m.fillRect(c.x0 - 2, c.y0 - 2, c.x1 - c.x0 + 4, c.y1 - c.y0 + 4); }
  m.fillStyle = '#e8e8e2'; m.fillRect(B.pad.x - 20, B.pad.y - 24, 8, 48); m.fillRect(B.pad.x + 12, B.pad.y - 24, 8, 48); m.fillRect(B.pad.x - 12, B.pad.y - 4, 24, 8);
}
const mini = document.getElementById('mini'), mctx = mini.getContext('2d');
let MINI_SPAN = 1400;
function sizeMini() {
  const r = mini.getBoundingClientRect(), s = Math.max(60, Math.round((r.width || 120) * Math.min(2, window.devicePixelRatio || 1)));
  if (mini.width !== s) { mini.width = s; mini.height = s; }
}
function drawMini() {
  const S = mini.width, c = mctx, u = S / 120;
  const want = 1400 + (P.car ? P.car.speed * 1.4 : 0); MINI_SPAN += (want - MINI_SPAN) * 0.05;
  const span = MINI_SPAN, cx = P.x, cy = P.y, sc = S / span;
  // radar turns with the camera: the camera's forward direction is always up
  const th = -(CAM.yaw + Math.PI / 2), ct = Math.cos(th), st = Math.sin(th);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#10324a'; c.fillRect(0, 0, S, S);
  c.imageSmoothingEnabled = true;
  const big = span * 1.45;
  c.setTransform(ct, st, -st, ct, S / 2, S / 2);
  c.drawImage(mapCv, (cx - big / 2 - MX0) * MAPS, (cy - big / 2 - MX0) * MAPS, big * MAPS, big * MAPS, -big * sc / 2, -big * sc / 2, big * sc, big * sc);
  if (G.gps) {
    c.setTransform(ct * sc, st * sc, -st * sc, ct * sc, S / 2 - (ct * cx - st * cy) * sc, S / 2 - (st * cx + ct * cy) * sc);
    c.strokeStyle = G.mission ? '#ffb23e' : '#ff6ad5'; c.lineWidth = 3.4 * u / sc; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(G.gps[0], G.gps[1]); for (let k = 2; k < G.gps.length; k += 2) c.lineTo(G.gps[k], G.gps[k + 1]); c.stroke();
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const pos = (x, y) => { const dx = (x - cx) * sc, dy = (y - cy) * sc; return [S / 2 + dx * ct - dy * st, S / 2 + dx * st + dy * ct]; };
  drawRaceTrack(c, pos, u, S);
  const circular = P.car && P.car.benSedan && !P.car.dead;
  const blip = (x, y, col, r, edge) => {
    let [bx, by] = pos(x, y); const m = 7 * u, out = bx < m || bx > S - m || by < m || by > S - m;
    if (circular) {
      const dx=bx-S/2, dy=by-S/2, len=Math.hypot(dx,dy);
      if (len>S/2-m) {
        if (!edge) return;
        const k=(S/2-m)/len; bx=S/2+k*dx; by=S/2+k*dy;
      }
    } else {
      if (out && !edge) return; bx = clamp(bx, m, S - m); by = clamp(by, m, S - m);
    }
    c.fillStyle = col; c.beginPath(); c.arc(bx, by, r * u, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = 1.2 * u; c.stroke();
  };
  const zm = ZG.on;
  if (!zm) for (const z of paintZones) { const [bx, by] = pos(z.x, z.y); if (bx > 0 && bx < S && by > 0 && by < S) glyph(c, 'paint', bx, by, 0.55 * u); }
  drawShopsMap(c, pos, S, u, true);
  drawBizMap(c, pos, S, u, true); drawCityLifeMap(c, pos, S, u, true); drawStoryMap(c, pos, S, u, true);
  if (!zm) for (const H of hqList()) { let [bx, by] = pos(H.x, H.y); const mine = hqMember(H); if (!mine && (bx < 0 || bx > S || by < 0 || by > S)) continue; bx = clamp(bx, 9 * u, S - 9 * u); by = clamp(by, 9 * u, S - 9 * u); hqIcon(c, bx, by, 0.62 * u, H); }
  if (!G.mission && !zm) for (const ct2 of CONTACTS) { let [bx, by] = pos(ct2.x, ct2.y); bx = clamp(bx, 9 * u, S - 9 * u); by = clamp(by, 9 * u, S - 9 * u); glyph(c, ct2.g || ct2.id, bx, by, 0.62 * u); }
  if (WANTED.search) { const [wx, wy] = pos(WANTED.lx, WANTED.ly); drawWantedCircle(c, wx, wy, wantedR() * sc, u); }
  const ph = Math.floor(G.t * 5) % 2;
  for (const v of vehicles) { if (v.role === 'police' && v.driver === 'ai' && v.ai && v.ai.chase && G.stars > 0) blip(v.x, v.y, ph ? '#ff3b52' : '#3f8cff', 3, false); }
  for (const d of DROPS) blip(d.x, d.y, '#ffd34d', 3.4, true);
  drawPhoneMinimap(blip); drawBossJobMini(blip); drawHordeMini(blip); drawStoryMini(blip); drawCapMini(blip);
  if (BRAWL.on) { blip(BRAWL.x, BRAWL.y, '#ff3b52', 4.4, true); for (const v of BRAWL.cars) if (v.toArena) { if (v.reinf) blip(v.x, v.y, v.mine ? '#ffd34d' : ph ? '#ff3b52' : '#ff8a8a', 3, true); else blip(v.x, v.y, v.gangCar.def.tag, 2.6, false); } for (const v of BRAWL.convoy) if (v.troop > 0) blip(v.x, v.y, v.army ? '#9bbf5a' : (ph ? '#4dabf7' : '#ff3b52'), 2.8, true); }
  if (zm || zombies.length) for (const z of zombies) if (z.state !== 'dead') blip(z.x, z.y, z.kind === 'tank' ? '#e8ff5a' : '#7ddf5a', z.kind === 'tank' ? 2.8 : 1.9, false);
  if (G.stars > 0) for (const o of cops) if (o.state !== 'down') blip(o.x, o.y, ph ? '#ff3b52' : '#3f8cff', 1.9, false);
  for (const A of ARMORIES) blip(A.x, A.y, '#9fd35a', 3, false);
  for (const s of soldiers) if (s.state !== 'down') blip(s.x, s.y, '#b9c46b', 1.9, false);
  for (const e of gangers) if (e.state !== 'down') blip(e.x, e.y, e.crew.def.tag, e.crew.hate > 0 ? 2.6 : 1.9, false);
  for (const e of raiders) if (e.state !== 'down') blip(e.x, e.y, ph ? '#ff3b52' : '#3f8cff', 1.9, false);
  for (const mt of mates) if (!mt.inCar) blip(mt.x, mt.y, mt.state === 'down' ? '#ff4b5c' : '#5be38a', 2.7, true);
  const m = G.mission;
  if (m && m.id === 'dua' && m.racers) for (const r of m.racers) blip(r.x, r.y, r.color, 2.6, false);
  if (G.heli) blip(G.heli.x, G.heli.y, '#e8eef5', 3.2, false);
  if (NET.room) for (const r of NET.remotes.values()) if (r.mode === 'c' || r.mode === 'f') blip(r.x, r.y, r.col, 3.8, true);
  if (G.waypoint) blip(G.waypoint.x, G.waypoint.y, '#ff6ad5', 4, true);
  if (G.gpsTarget) blip(G.gpsTarget.x, G.gpsTarget.y, m && m.id === 'truy' && m.stage === 'chase' ? '#ff3b52' : '#ffb23e', 4.2, true);
  // north marker on the rim
  { const r = S / 2 - 8 * u, nx = S / 2 + st * r * 1, ny = S / 2 - ct * r; c.font = '700 ' + (9 * u).toFixed(1) + 'px ' + SIGNFONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3 * u; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.strokeText('B', nx, ny); c.fillStyle = '#fff'; c.fillText('B', nx, ny); }
  c.save(); c.translate(S / 2, S / 2); c.rotate((P.car ? P.car.a : P.a) + th);
  c.fillStyle = '#fff'; c.strokeStyle = '#241400'; c.lineWidth = 1.6 * u;
  c.beginPath(); c.moveTo(7 * u, 0); c.lineTo(-5 * u, -5 * u); c.lineTo(-2.5 * u, 0); c.lineTo(-5 * u, 5 * u); c.closePath(); c.fill(); c.stroke();
  c.restore();
  if (G.stars > 0) { c.strokeStyle = ph ? 'rgba(255,59,82,0.9)' : 'rgba(63,140,255,0.9)'; c.lineWidth = 4 * u; c.strokeRect(0, 0, S, S); }
}
const bigmap = document.getElementById('bigmap'), bctx = bigmap.getContext('2d');
let BM = { s: 1, ox: 0, oy: 0, dpr: 1, hits: [] };
// the big map's view: zoom 1 shows the whole world; zoomMap() changes it around a point on the canvas
const MAPV = { z: 1, cx: 0, cy: 0, min: 1, max: 8, cv: document.createElement('canvas'), key: '' };
function zoomMap(f, px, py) {
  const z = clamp(MAPV.z * f, MAPV.min, MAPV.max); if (z === MAPV.z) return;
  // keep the world point under (px, py) where it is
  if (px === undefined) { px = bigmap.width / 2; py = bigmap.height / 2; }
  const wx = (px - BM.ox) / BM.s, wy = (py - BM.oy) / BM.s, s = BM.s * z / MAPV.z;
  MAPV.z = z; MAPV.cx = wx - (px - bigmap.width / 2) / s; MAPV.cy = wy - (py - bigmap.height / 2) / s;
  drawBigMap(); updateZoomLabel();
}
function panMap(dx, dy) { MAPV.cx -= dx / BM.s; MAPV.cy -= dy / BM.s; drawBigMap(); }
function mapCenterOn(x, y) { MAPV.cx = x; MAPV.cy = y; }
function updateZoomLabel() { const l = document.getElementById('mapZoomVal'); if (l) l.textContent = 'x' + (Math.round(MAPV.z * 10) / 10); }
// hover names on the big map: every icon drawn records where it is and what it is called
function mapHit(px, py, r, name) { BM.hits.push({ px, py, r, name }); }
function mapHitAt(px, py) {
  let best = null, bd = 1e9;
  for (const h of BM.hits) { const d = Math.hypot(h.px - px, h.py - py); if (d < Math.max(h.r, 9 * BM.dpr) && d < bd) { bd = d; best = h; } }
  return best;
}
function itemName(k) { return k === 'health' ? 'Hộp cứu thương (+máu)' : k === 'armor' ? 'Áo giáp' : k === 'ammo' ? 'Hộp đạn' : WEAP[k] ? WEAP[k].name : 'Vật phẩm'; }
const MAP_LABELS = [];
for (const r of regions) {
  const n = { park: 'CÔNG VIÊN', downtown: 'TRUNG TÂM', stadium: 'SÂN VẬN ĐỘNG', market: 'CHỢ ĐÊM', pagoda: 'CHÙA', parking: 'BÃI XE', gas: 'CÂY XĂNG' }[r.type];
  if (r.label || n) MAP_LABELS.push({ x: (r.in.x0 + r.in.x1) / 2, y: (r.in.y0 + r.in.y1) / 2, t: r.label || n });
}
MAP_LABELS.push(...LAND_LABELS, ...SOUTH_LABELS, ...NORTH_LABELS);
MAP_LABELS.push({ x: (EAST.x0 + EAST.x1) / 2, y: EBOUND.y0 - 90, t: 'KHU ĐÔ THỊ MỚI' }, { x: (SPAN + EAST.x0) / 2, y: CAUSE[0] - 110, t: 'CẦU ĐÔNG' }, { x: (SPAN + EAST.x0) / 2, y: AVE_Y + 110, t: 'CẦU ĐẠI LỘ' }, { x: SPAN / 2, y: AVE_Y - 60, t: 'ĐẠI LỘ ĐÔNG TÂY', ave: true }, { x: (EAST.x0 + EAST.x1) / 2, y: AVE_Y - 60, t: 'ĐẠI LỘ ĐÔNG TÂY', ave: true }, { x: (SPAN + EAST.x0) / 2, y: (CAUSE[0] + CAUSE[1]) / 2, t: 'EO BIỂN', water: true });
MAP_LABELS.push({ x: SPAN * 0.3, y: (RIVER + 0.5) * CELL, t: 'SÔNG ĐÊM', water: true }, { x: SPAN * 0.78, y: (RIVER + 0.5) * CELL, t: 'SÔNG ĐÊM', water: true });
if (MERGED) for (let k = MAP_LABELS.length - 1; k >= 0; k--) if (inMerge(MAP_LABELS[k].x, MAP_LABELS[k].y)) MAP_LABELS.splice(k, 1);   // no straits or sea bridges any more
/* the names on the big map are drawn last, over the icons, and never on each other ("chữ chồng chữ"): the most important first, each at
   its own place or a little beside it; where nothing is free the name waits until the map is zoomed in. MN.used: what is taken (names,
   the buttons, the key of the map, the player's arrow), MN.ico: the icons; boxes in pixels of the canvas */
const MN = { used: [], ico: [], n: 0, len: 0 }, MN_UI = '"Be Vietnam Pro", system-ui, sans-serif';
const MN_AREA = [[0, 0], [0, -2], [0, 2], [1, 0], [-1, 0], [0, -4], [0, 4], [1, -2], [-1, -2], [1, 2], [-1, 2]], MN_ICON = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const mnRank = l => l.town ? 0 : l.ave ? 2 : l.sight ? 3 : l.water ? 4 : l.poi ? 5 : 1;
function mnFree(b, L) { for (const q of L) if (q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]) return false; return true; }
// a name t for the place (x, y): F = size, font = weight and family, at = the places to try (half widths and half heights away), g = how far from the middle of its icon; over: better on icons than nowhere
function mapName(c, t, x, y, F, font, col, at, g, over) {
  const W = bigmap.width, H = bigmap.height, d = BM.dpr; if (x < 0 || y < 0 || x > W || y > H) return false;
  c.font = font[0] + F.toFixed(1) + 'px ' + font[1]; const m = c.measureText(t), w = m.width / 2 + 2 * d, up = m.actualBoundingBoxAscent + d, dn = m.actualBoundingBoxDescent + d, h = (up + dn) / 2;
  for (let k = 0; k < (over ? 2 : 1); k++) for (const [dx, dy] of at) {
    const px = clamp(x + dx * (w + g), w, W - w), my = clamp(y + dy * (h + g), h, H - h), b = [px - w, my - h, px + w, my + h];
    if (!mnFree(b, MN.used) || !k && !mnFree(b, MN.ico)) continue;
    const py = my - h + up; MN.used.push(b); MN.n++; c.lineJoin = 'round'; c.lineWidth = F * 0.28; c.strokeStyle = 'rgba(4,10,18,0.82)'; c.strokeText(t, px, py); c.fillStyle = col; c.fillText(t, px, py); return true;
  }
  return false;
}
function mapNames(c, X, Y, u) {
  const d = BM.dpr, r = bigmap.getBoundingClientRect(), S = (q, k) => Math.max(q, k * u / d) * d, a = 11 * u; MN.used = [[X(P.x) - a, Y(P.y) - a, X(P.x) + a, Y(P.y) + a]]; MN.ico = []; MN.n = 0;
  for (const id of ['mapZoom', 'mapLeg']) { const q = document.getElementById(id).getBoundingClientRect(); if (q.width) MN.used.push([(q.left - r.left - 4) * d, (q.top - r.top - 4) * d, (q.right - r.left + 4) * d, (q.bottom - r.top + 4) * d]); }
  for (const h of BM.hits) if (h.r < 40 * u) { const k = h.r * 0.7; MN.ico.push([h.px - k, h.py - k, h.px + k, h.py + k]); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (NET.room) for (const q of NET.remotes.values()) if (q.mode === 'c' || q.mode === 'f') mapName(c, q.nick, X(q.x), Y(q.y), S(11, 11), ['600 ', MN_UI], q.col, MN_ICON, 8 * u, true);
  if (MN.len !== MAP_LABELS.length) { MN.len = MAP_LABELS.length; MAP_LABELS.sort((p, q) => mnRank(p) - mnRank(q)); }
  const area = l => { const k = mnRank(l); if (!l.minZ || MAPV.z >= l.minZ) mapName(c, l.t, X(l.x), Y(l.y), [S(12, 11), S(10.5, 10), S(10.5, 10), S(10.5, 9.5), S(10.5, 10), S(9.5, 8)][k], ['', SIGNFONT], ['#ffe296', '#dfe3ea', '#ffd678', '#ffd98a', '#9fd0ea', '#c8f5c8'][k], MN_AREA, 0, !k); };
  for (const l of MAP_LABELS) if (!mnRank(l)) area(l);
  if (!ZG.on) for (const ct of CONTACTS) mapName(c, ct.who, X(ct.x), Y(ct.y), S(11, 11), ['600 ', MN_UI], '#fff', MN_ICON, 10 * u);
  for (const l of MAP_LABELS) if (mnRank(l)) area(l);
}
function drawBigMap() {
  const r = bigmap.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(1, Math.round(r.width * dpr)), Hh = Math.max(1, Math.round(r.height * dpr));
  if (bigmap.width !== W || bigmap.height !== Hh) { bigmap.width = W; bigmap.height = Hh; }
  const c = bctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0b2638'; c.fillRect(0, 0, W, Hh);
  // the whole world: mainland on the left, the city on the right
  const wx0 = WORLD.x0 - 60, wy0 = WORLD.y0 - 60, wsx = WORLD.x1 - WORLD.x0 + 120, wsy = WORLD.y1 - WORLD.y0 + 120;
  // zoom (MAPV.z, 1 = whole world) around the centre MAPV.cx/cy, kept inside the world
  const s0 = Math.min(W / wsx, Hh / wsy), s = s0 * MAPV.z;
  const hw = W / 2 / s, hh = Hh / 2 / s;
  MAPV.cx = wsx * s > W ? clamp(MAPV.cx, wx0 + hw, wx0 + wsx - hw) : wx0 + wsx / 2;
  MAPV.cy = wsy * s > Hh ? clamp(MAPV.cy, wy0 + hh, wy0 + wsy - hh) : wy0 + wsy / 2;
  const ox = W / 2 - MAPV.cx * s, oy = Hh / 2 - MAPV.cy * s;
  BM = { s, ox, oy, dpr, hits: [] };
  c.imageSmoothingEnabled = true;
  if (MAPV.z > 1.3) {
    // zoomed in: the roads and fields drawn again at this scale, so they stay sharp (redrawn only when the view moves)
    const key = [W, Hh, s.toFixed(5), ox.toFixed(1), oy.toFixed(1)].join();
    if (MAPV.key !== key) {
      if (MAPV.cv.width !== W || MAPV.cv.height !== Hh) { MAPV.cv.width = W; MAPV.cv.height = Hh; }
      const m = MAPV.cv.getContext('2d'); m.setTransform(s, 0, 0, s, ox, oy); paintMap(m); MAPV.key = key;
    }
    c.drawImage(MAPV.cv, 0, 0);
  } else c.drawImage(mapCv, (wx0 - MX0) * MAPS, (wy0 - MX0) * MAPS, wsx * MAPS, wsy * MAPS, ox + wx0 * s, oy + wy0 * s, wsx * s, wsy * s);
  const X = x => ox + x * s, Y = y => oy + y * s, u = Math.max(0.8, Math.min(W, Hh) / 700) * dpr / 1.5;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (G.gps) { c.strokeStyle = G.mission ? '#ffb23e' : '#ff6ad5'; c.lineWidth = 3 * u; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(G.gps[0]), Y(G.gps[1])); for (let k = 2; k < G.gps.length; k += 2) c.lineTo(X(G.gps[k]), Y(G.gps[k + 1])); c.stroke(); }
  drawRaceTrack(c, (x, y) => [X(x), Y(y)], u * 1.25, 0, mapHit);
  const dot = (x, y, col, rad, name) => { if (name) mapHit(X(x), Y(y), (rad + 3) * u, name); c.fillStyle = col; c.beginPath(); c.arc(X(x), Y(y), rad * u, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 1.5 * u; c.stroke(); };
  if (RESPAWN.hospital) { dot(RESPAWN.hospital.x, RESPAWN.hospital.y - 60, '#e8eef5', 7, 'BỆNH VIỆN · nơi hồi sức khi bị hạ gục'); c.fillStyle = '#d62839'; c.fillRect(X(RESPAWN.hospital.x) - 1.5 * u, Y(RESPAWN.hospital.y - 60) - 4.5 * u, 3 * u, 9 * u); c.fillRect(X(RESPAWN.hospital.x) - 4.5 * u, Y(RESPAWN.hospital.y - 60) - 1.5 * u, 9 * u, 3 * u); }
  if (RESPAWN.police) dot(RESPAWN.police.x, RESPAWN.police.y - 60, '#3f8cff', 7, 'ĐỒN CẢNH SÁT');
  const zmode = ZG.on;
  for (const it of ITEMS) if (it.t <= 0 && !it.drop) dot(it.x, it.y, it.kind === 'health' ? '#ff6b6b' : it.kind === 'armor' ? '#4dabf7' : '#ffd98a', 4, itemName(it.kind));
  if (zmode) for (const z of zombies) if (z.state !== 'dead') dot(z.x, z.y, '#7ddf5a', z.kind === 'tank' ? 4.5 : 3, z.kind === 'tank' ? 'Zombie to' : z.kind === 'runner' ? 'Zombie chạy nhanh' : z.kind === 'hunter' ? 'Zombie săn đêm' : z.kind === 'howler' ? 'Zombie hú' : 'Zombie');
  for (const d of DROPS) dot(d.x, d.y, '#ffd34d', 5, 'THÙNG TIẾP TẾ · đạn, súng, máu, áo giáp');
  // armories: a green box with a gun mark
  for (const A of ARMORIES) { const ax = X(A.x), ay = Y(A.y), r = 6 * u; mapHit(ax, ay, r * 1.4, 'KHO VŨ KHÍ · lấy súng và đạn miễn phí'); c.fillStyle = '#4b5a32'; c.strokeStyle = '#c9f08a'; c.lineWidth = 1.6 * u; c.fillRect(ax - r, ay - r, r * 2, r * 2); c.strokeRect(ax - r, ay - r, r * 2, r * 2); c.fillStyle = '#e8f7c8'; c.fillRect(ax - r * 0.6, ay - r * 0.25, r * 1.2, r * 0.4); c.fillRect(ax - r * 0.55, ay, r * 0.3, r * 0.5); }
  for (const mt of mates) dot(mt.x, mt.y, '#5be38a', 4.5, mt.gang >= 0 ? 'Đàn em: ' + mt.name : 'Đồng đội: ' + mt.name);
  // gang turfs (a tinted circle round each HQ) and the spots where two gangs fight
  if (!zmode) {
    drawZonesMap(c, X, Y, u, mapHit);
    drawHordeMap(c, X, Y, u);
    if (HORDE.on && HORDE.side) mapHit(X(HORDE.sx), Y(HORDE.sy), 22 * u, 'ZOMBIE TRÀN VÀO TỪ ' + HORDE.side.name.toUpperCase() + ' THÀNH PHỐ');
    drawPhoneMap(c, X, Y, u, mapHit);
    drawCapMap(c, X, Y, u, mapHit);
    for (const w of GANG_WARS) dot(w.x, w.y, '#ff5a3c', 5.5, 'VÙNG GIAO TRANH · băng ' + w.A.def.name + ' đánh nhau với băng ' + w.B.def.name);
  }
  // the big gang war, the gangs' getaway rides and the convoy on its way
  drawWantedCircle(c, X(WANTED.lx), Y(WANTED.ly), wantedR() * s, u);
  if (BRAWL.on) {
    drawCornerHold(c, X, Y, u, mapHit);
    const pulse = 9 + Math.sin(G.t * 6) * 2; c.strokeStyle = '#ff3b52'; c.lineWidth = 2.5 * u; c.beginPath(); c.arc(X(BRAWL.x), Y(BRAWL.y), pulse * u, 0, TAU); c.stroke();
    dot(BRAWL.x, BRAWL.y, '#ff3b52', 5.5, 'BÃI TRANH CHẤP · đại chiến 4 băng' + (BRAWL.called ? '' : ' (K: gọi quân đội dẹp loạn)'));
    for (const v of BRAWL.cars) if (!v.left && !v.dead && !(v.reinf && v.toArena)) dot(v.x, v.y, v.gangCar.def.tag, v.toArena ? 4 : 3, (v.type === 'moto' ? 'Xe máy' : v.type === 'van' ? 'Xe tải nhỏ' : 'Ô tô') + ' của băng ' + v.gangCar.def.name + (v.toArena ? ' · đang chở ' + v.riders.length + ' người tới bãi tranh chấp' : ''));
    // convoy: the road ahead of each vehicle (dashed), the HQs it left from, the vehicle itself
    const going = BRAWL.convoy.filter(v => v.troop > 0 && v.ai);
    c.setLineDash([5 * u, 4 * u]); c.lineWidth = 2 * u;
    for (const v of going.concat(BRAWL.cars.filter(v => v.toArena && v.ai && (v.type !== 'moto' || v.reinf)))) {
      const col = v.reinf ? (v.mine ? '#ffd34d' : '#ff3b52') : v.gangCar ? v.gangCar.def.tag : v.army ? '#b5d86a' : '#6ec0ff', ai = v.ai; c.strokeStyle = col + 'cc'; c.beginPath(); c.moveTo(X(v.x), Y(v.y));
      for (const p of ai.via || []) c.lineTo(X(p.x), Y(p.y));
      if (ai.cpts && !(ai.via && ai.via.length)) for (let k = Math.max(1, ai.k + 1); k < ai.cpts.length >> 1; k++) c.lineTo(X(ai.cpts[k * 2]), Y(ai.cpts[k * 2 + 1]));
      c.lineTo(X(ai.T.x), Y(ai.T.y)); c.stroke();
    }
    c.setLineDash([]);
    if (BRAWL.depart && going.length) for (const [H, col, name] of [[PHQ, '#4dabf7', 'TRỤ SỞ CÔNG AN'], [BASE, '#9bbf5a', 'CĂN CỨ QUÂN ĐỘI']]) {
      if (!going.some(v => v.army === (H === BASE))) continue;
      const k = ((G.t - BRAWL.depart.t) * 0.8) % 1, x = X(H.gx), y = Y(H.y1);
      c.strokeStyle = col; c.globalAlpha = 1 - k; c.lineWidth = 2.5 * u; c.beginPath(); c.arc(x, y, (6 + k * 22) * u, 0, TAU); c.stroke(); c.globalAlpha = 1;
      if (G.t - BRAWL.depart.t < 25) { c.font = '700 ' + (10 * u).toFixed(1) + 'px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3 * u; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.fillStyle = col; c.strokeText('XUẤT PHÁT', x, y + 22 * u); c.fillText('XUẤT PHÁT', x, y + 22 * u); }
    }
    const ph2 = Math.floor(G.t * 5) % 2;
    // reinforcements on their way: a red dot in a pulsing ring (gold: the ones the player called)
    for (const v of BRAWL.cars) if (v.reinf && v.toArena && !v.left && !v.dead) {
      const col = v.mine ? '#ffd34d' : '#ff3b52', k = ((G.t * 1.2) + v.id * 0.37) % 1;
      c.strokeStyle = col; c.globalAlpha = 1 - k; c.lineWidth = 2 * u; c.beginPath(); c.arc(X(v.x), Y(v.y), (4 + k * 10) * u, 0, TAU); c.stroke(); c.globalAlpha = 1;
      const d = Math.round(dist(v.x, v.y, BRAWL.x, BRAWL.y) * 0.1), n = v.riders.length;
      dot(v.x, v.y, col, 4.5, 'TIẾP VIỆN ' + (v.mine ? 'CỦA BĂNG ANH' : 'băng ' + v.gangCar.def.name) + ' · ' + (v.type === 'moto' ? 'xe máy' : v.type === 'van' ? 'xe tải nhỏ' : 'ô tô') + ' chở ' + n + ' người · còn ' + d + ' m');
    }
    for (const v of going) { const d = Math.round(dist(v.x, v.y, BRAWL.x, BRAWL.y) * 0.1); dot(v.x, v.y, v.army ? '#9bbf5a' : (ph2 ? '#4dabf7' : '#ff3b52'), 4.5, (v.army ? 'Xe chở lính quân đội' : 'Xe công an') + ' · từ ' + v.from + ' · còn ' + d + ' m'); }
  }
  mapHit(X(PHQ.cx), Y(PHQ.cy), Math.abs(X(PHQ.x1) - X(PHQ.x0)) / 2, 'TRỤ SỞ CÔNG AN · nơi xe công an xuất phát khi gọi dẹp loạn (K)');
  // the army base: closed by day, a shelter at night
  mapHit(X(BASE.cx), Y(BASE.cy), Math.abs(X(BASE.x1) - X(BASE.x0)) / 2, baseSafe() ? 'CĂN CỨ QUÂN ĐỘI · ban đêm: vào trú ẩn, zombie không vào được' : 'CĂN CỨ QUÂN ĐỘI · ban ngày cấm vào, lính sẽ nổ súng');
  drawShopsMap(c, (x, y) => [X(x), Y(y)], 0, u, false, mapHit);
  drawBizMap(c, (x, y) => [X(x), Y(y)], 0, u, false, mapHit); drawCityLifeMap(c, (x, y) => [X(x), Y(y)], 0, u, false, mapHit); drawStoryMap(c, (x, y) => [X(x), Y(y)], 0, u, false, mapHit);
  if (!zmode) for (const H of hqList()) { hqIcon(c, X(H.x), Y(H.y), 0.95 * u, H); mapHit(X(H.x), Y(H.y), 12 * u, 'TRỤ SỞ BĂNG ' + H.def.name.toUpperCase() + (hqMember(H) ? ' · băng của anh (G để vào)' : ' · đến đây bấm G để gia nhập (' + fmtMoney(HQ_JOIN) + ')')); }
  if (!zmode) for (const z of paintZones) { glyph(c, 'paint', X(z.x), Y(z.y), 0.75 * u); mapHit(X(z.x), Y(z.y), 10 * u, 'TIỆM SƠN · GARA ĐỘ XE (sơn, sửa, nâng cấp, cất xe)'); }
  if (!zmode) for (const ct of CONTACTS) { glyph(c, ct.g || ct.id, X(ct.x), Y(ct.y), 0.95 * u); mapHit(X(ct.x), Y(ct.y), 13 * u, MINFO[ct.id].who + ' · việc: ' + MINFO[ct.id].title + ' (' + MINFO[ct.id].pay + ')'); }
  if (G.gpsTarget && G.mission) dot(G.gpsTarget.x, G.gpsTarget.y, '#ffb23e', 7, 'Điểm đến của nhiệm vụ');
  if (NET.room) for (const r of NET.remotes.values()) {
    if (r.mode !== 'c' && r.mode !== 'f') continue;
    dot(r.x, r.y, r.col, 6.5, 'Người chơi: ' + r.nick);
  }
  if (G.waypoint) { const wx = X(G.waypoint.x), wy = Y(G.waypoint.y); mapHit(wx, wy - 12 * u, 10 * u, 'Điểm đến anh đặt · chạm lại để xoá'); c.fillStyle = '#ff6ad5'; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx - 7 * u, wy - 14 * u); c.arc(wx, wy - 16 * u, 7.3 * u, Math.PI * 0.82, Math.PI * 0.18); c.closePath(); c.fill(); c.stroke(); }
  mapNames(c, X, Y, u); legendMap(c, X, Y, u);
  const pa = P.car ? P.car.a : P.a;
  mapHit(X(P.x), Y(P.y), 10 * u, 'Anh đang ở đây');
  c.save(); c.translate(X(P.x), Y(P.y)); c.rotate(pa); c.fillStyle = '#fff'; c.strokeStyle = '#241400'; c.lineWidth = 2 * u;
  c.beginPath(); c.moveTo(10 * u, 0); c.lineTo(-7 * u, -7 * u); c.lineTo(-3 * u, 0); c.lineTo(-7 * u, 7 * u); c.closePath(); c.fill(); c.stroke(); c.restore();
}

/* ---------- the race track: the whole route, the checkpoints numbered ---------- */
function drawRaceTrack(c, pos, u, S0, mapHit) {
  const m = G.mission; if (!m || !m.line || !m.cps || m.stage === 'lobby' && !m.cps) return;
  const L = m.line, cut = m.pcp > 0 ? m.cpLine[m.pcp - 1] : 0;
  const path = (i0, i1) => { c.beginPath(); for (let i = i0; i <= i1 && i < L.length; i += 2) { const [x, y] = pos(L[i], L[i + 1]); if (i === i0) c.moveTo(x, y); else c.lineTo(x, y); } };
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // passed: faint; still to go: a bright band with a dark edge
  if (cut > 0) { path(0, cut); c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 3 * u; c.stroke(); }
  path(cut, L.length - 2); c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 6.5 * u; c.stroke(); c.strokeStyle = '#3fe0ff'; c.lineWidth = 3.6 * u; c.stroke();
  c.font = '800 ' + (8 * u).toFixed(1) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let k = m.cps.length - 1; k >= 0; k--) {
    const cp = m.cps[k], [x, y] = pos(cp.x, cp.y), last = k === m.cps.length - 1, next = k === m.pcp, done = k < m.pcp;
    if (S0 && (x < -10 || x > S0 + 10 || y < -10 || y > S0 + 10)) continue;
    const r = (next ? 7.5 : 6) * u;
    c.fillStyle = done ? 'rgba(80,90,100,0.85)' : last ? '#ffffff' : next ? '#ffb23e' : '#13202c';
    c.strokeStyle = done ? 'rgba(0,0,0,0.6)' : next ? '#fff' : '#3fe0ff'; c.lineWidth = 1.8 * u;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = last ? '#111' : next ? '#111' : done ? '#cfd6dd' : '#ffffff';
    c.fillText(last ? 'Đ' : String(k + 1), x, y + 0.5 * u);
    if (mapHit) mapHit(x, y, r + 3 * u, last ? 'VỀ ĐÍCH' : 'CỘT MỐC ' + (k + 1) + '/' + m.cps.length + (done ? ' · đã qua' : next ? ' · tiếp theo' : ''));
  }
  c.restore();
}
