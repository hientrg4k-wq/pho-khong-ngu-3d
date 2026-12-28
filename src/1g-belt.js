// CUNG ĐƯỜNG XUYÊN MIỀN (the user asked for one road right through the map, over every kind of terrain, like
// the driving video they sent): a new strip of land east of everything (BELT in 1-core.js), joined to the north,
// the merged land, the east district and the south. One winding road runs its whole length, north to south,
// through six landscapes: a snowy mountain pass, a pine forest, red-rock canyon, green hills, desert dunes and a
// coast road by the sea. Every road end on that side (the north's and the south's rows, the frame roads, the east
// district's rows) has a branch to it. Generated in withRng(7741, ...) after the rest of the world.
/* ---------- the cross-map road ---------- */
const BZONES = [   // north to south: y where the landscape ends, ground colour, curve size A and length λ, centre x
  { k: 'snow', y1: -3300, A: 520, L: 620, cx: 9650 },
  { k: 'pine', y1: -500, A: 430, L: 560, cx: 9550 },
  { k: 'canyon', y1: 2700, A: 560, L: 640, cx: 9650 },
  { k: 'hills', y1: 5900, A: 380, L: 700, cx: 9550 },
  { k: 'desert', y1: 8700, A: 280, L: 820, cx: 9600 },
  { k: 'coast', y1: BELT.y1, A: 300, L: 620, cx: BELT.x1 - 520 },
];
const BNODES = [], BEDGES = [], BROAD = [], BDUNES = [], BLAKES = [];
const beltX0 = y => (y > MG.y0 && y < MG.y1) ? EBOUND.x1 : NORTH.x1;
const inBelt = (x, y) => MERGED && x < BELT.x1 && y > BELT.y0 && y < BELT.y1 && x > beltX0(y);
const bZoneAt = y => BZONES.find(z => y < z.y1) || BZONES[BZONES.length - 1];
let BELT_READY = false;
// the road's x at a given y: curve size and centre glide from one landscape to the next; the phase is summed
// along y so the wiggle never jumps
function beltParams(y) {
  const i = BZONES.indexOf(bZoneAt(y)), z = BZONES[i], n = BZONES[i + 1], p = BZONES[i - 1], T = 500;
  let w = { A: z.A, L: z.L, cx: z.cx };
  if (n && y > z.y1 - T) { const t = bSmooth((y - (z.y1 - T)) / (2 * T)); w = { A: lerp(z.A, n.A, t), L: lerp(z.L, n.L, t), cx: lerp(z.cx, n.cx, t) }; }
  else if (p && y < p.y1 + T) { const t = bSmooth((y - (p.y1 - T)) / (2 * T)); w = { A: lerp(p.A, z.A, t), L: lerp(p.L, z.L, t), cx: lerp(p.cx, z.cx, t) }; }
  return w;
}
function bSmooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
const BPH = (() => { const o = [], st = 10; let ph = 0; for (let y = BELT.y0; y <= BELT.y1 + st; y += st) { o.push(ph); ph += st / beltParams(y).L; } return o; })();
function beltRoadX(y) {
  const w = beltParams(y), f = (y - BELT.y0) / 10, i = clamp(Math.floor(f), 0, BPH.length - 2), ph = lerp(BPH[i], BPH[i + 1], f - i);
  // calm at both ends so the road meets the coast squarely
  const ends = bSmooth((y - BELT.y0 - 200) / 500) * bSmooth((BELT.y1 - 200 - y) / 500);
  return w.cx + w.A * Math.sin(ph) * ends;
}
if (MERGED) withRng(7741, () => {
  const add = (x, y) => { const n = { id: nodes.length, i: x / CELL, j: y / CELL, x, y, nb: [], off: sr(0, 11), lit: false, land: true, xg: true, belt: true }; nodes.push(n); BNODES.push(n); return n; };
  const link = (A, B, main) => {
    A.nb.push(B.id); B.nb.push(A.id);
    const e = { a: A.x + A.y <= B.x + B.y ? A.id : B.id, b: A.x + A.y <= B.x + B.y ? B.id : A.id, h: A.y === B.y, x0: Math.min(A.x, B.x), y0: Math.min(A.y, B.y), x1: Math.max(A.x, B.x), y1: Math.max(A.y, B.y), bridge: false, land: true, belt: true, main: !!main };
    edges.push(e); BEDGES.push(e); msegAdd({ x0: A.x, y0: A.y, x1: B.x, y1: B.y, w: RW, e });
    return e;
  };
  // the road ends that get a branch: the north's and south's east column, the frame roads, the east district's rows
  const ends = [];
  for (const n of NNODES) if (Math.abs(n.x - NX[3]) < 1 && n.nb.length) ends.push(n);
  for (const n of SNODES) if (Math.abs(n.x - SX[3]) < 1 && n.nb.length) ends.push(n);
  for (const n of MNODES) if (Math.abs(n.x - MFRAME.x1) < 1) ends.push(n);
  for (const n of ENODES) if (Math.abs(n.x - EAST.x1) < 1 && n.nb.length && (Math.round((n.y - EAST.y0) / CELL) % 2 === 0)) ends.push(n);
  // the main road: a node every ~170 along y, plus one at each branch's y
  const ys = []; for (let y = BELT.y0 + 160; y <= BELT.y1 - 160; y += 170) ys.push(y);
  { let b = 0; ys.forEach((y, i) => { if (Math.abs(y - TIEN_Y) < Math.abs(ys[b] - TIEN_Y)) b = i; }); ys[b] = TIEN_Y; }   // the avenue to the immortals' land leaves here
  for (const n of ends) { for (let k = ys.length - 1; k >= 0; k--) if (Math.abs(ys[k] - n.y) < 70) ys.splice(k, 1); ys.push(n.y); }
  ys.sort((a, b) => a - b);
  let prev = null;
  for (const y of ys) { const n = add(beltRoadX(y), y); if (prev) link(prev, n, true); BROAD.push(n); prev = n; }
  for (const n of BROAD) if (n.nb.length === 2) n.box = 0;   // the road only bends here: cars do not stop
  // branches: straight across to the road at the same y
  for (const n of ends) { const B = BROAD.find(b => b.y === n.y); if (B) { link(n, B); B.box = undefined; } }
  // street lamps on the outside of every other bend, a light at each junction
  for (let k = 2; k < BROAD.length - 2; k += 3) { const A = BROAD[k - 1], B = BROAD[k + 1], n = BROAD[k], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, side = n.x > beltParams(n.y).cx ? 1 : -1; lamps.push({ x: n.x - dy / L * (RW + 12) * side, y: n.y + dx / L * (RW + 12) * side }); }
  for (const n of BROAD) if (n.box === undefined) lights.push({ x: n.x, y: n.y, r: 150 });
  // the landscapes: things kept clear of the road (and the branches), mountains further back
  const R = sr, clearOf = (x, y, r) => inBelt(x, y) && !(Math.abs(y - TIEN_Y) < 190 + r && x > 9200) && mergeRoadDist(x, y) > r && !circAt(x, y, r * 0.5) && x > beltX0(y) + r * 0.6 && x < BELT.x1 - 80 - r * 0.6 && y > BELT.y0 + 60 + r * 0.6 && y < BELT.y1 - 60 - r * 0.6;
  const scatter = (z, y0, y1, n, fn) => { for (let t = 0; t < n * 12 && n > 0; t++) { const x = R(beltX0((y0 + y1) / 2), BELT.x1), y = R(y0, y1); if (fn(x, y)) n--; } };
  let y0 = BELT.y0;
  for (const z of BZONES) {
    const y1 = z.y1;
    if (z.k === 'snow') {
      scatter(z, y0, y1, 26, (x, y) => { const r = R(140, 250), h = R(260, 430); if (!clearOf(x, y, r + 60) || PEAKS_N.some(m => dist(m.x, m.y, x, y) < (m.r + r) * 0.75)) return false; PEAKS_N.push({ x, y, r, h, s: Math.floor(srand() * 1e6) }); addCirc(x, y, r * 0.9, 'rock'); return true; });
      scatter(z, y0, y1, 140, (x, y) => { if (!clearOf(x, y, 30) || PEAKS_N.some(m => dist(m.x, m.y, x, y) < m.r * 1.02)) return false; PINES.push({ x, y, h: R(50, 80), r: R(12, 18), snow: true }); addCirc(x, y, 5, 'tree'); return true; });
    } else if (z.k === 'pine') {
      { const x = 10250, y = (y0 + y1) / 2 + 300, r = 260; if (clearOf(x, y, r + 40)) { BLAKES.push({ x, y, r }); addCirc(x, y, r - 6, 'water'); } }
      scatter(z, y0, y1, 420, (x, y) => { if (!clearOf(x, y, 28) || BLAKES.some(l => dist(l.x, l.y, x, y) < l.r + 20)) return false; PINES.push({ x, y, h: R(50, 85), r: R(12, 19), snow: false }); addCirc(x, y, 5, 'tree'); return true; });
      scatter(z, y0, y1, 30, (x, y) => { const r = R(8, 20); if (!clearOf(x, y, r + 20)) return false; NROCKS.push({ x, y, r, c: 'grey' }); addCirc(x, y, r * 0.8, 'rock'); return true; });
    } else if (z.k === 'canyon') {
      for (const y of [460, 700, 1000, 1500, 200, 1900]) if (clearOf(8699, y, 173 + 30)) { MESAS.push({ x: 8699, y, r: 173, h: 158, s: 41277 }); addCirc(8699, y, 166, 'rock'); break; }   // the one the railway's tunnel goes through (6zzj-tauhoa.js); the others stay off the line
      scatter(z, y0, y1, 30, (x, y) => { const r = R(90, 190), h = R(80, 170); if (!clearOf(x, y, r + 55) || Math.abs(x - 8620) < r + 30 || MESAS.some(m => dist(m.x, m.y, x, y) < m.r + r + 20)) return false; MESAS.push({ x, y, r, h, s: Math.floor(srand() * 1e6) }); addCirc(x, y, r * 0.96, 'rock'); return true; });
      scatter(z, y0, y1, 60, (x, y) => { if (!clearOf(x, y, 30)) return false; CACTI.push({ x, y, h: R(18, 34), a: srand() * TAU }); addCirc(x, y, 3, 'post'); return true; });
      scatter(z, y0, y1, 50, (x, y) => { const r = R(8, 22); if (!clearOf(x, y, r + 20)) return false; NROCKS.push({ x, y, r, c: 'red' }); addCirc(x, y, r * 0.8, 'rock'); return true; });
    } else if (z.k === 'hills') {
      { const x = 9050, y = (y0 + y1) / 2 - 200, r = 300; if (clearOf(x, y, r + 40)) { BLAKES.push({ x, y, r }); addCirc(x, y, r - 6, 'water'); } }
      scatter(z, y0, y1, 360, (x, y) => { const r = R(20, 34); if (!clearOf(x, y, r + 14) || BLAKES.some(l => dist(l.x, l.y, x, y) < l.r + 30)) return false; addTree(x, y, r); return true; });
      scatter(z, y0, y1, 40, (x, y) => { if (!clearOf(x, y, 30)) return false; BAMBOO.push({ x, y, r: R(9, 15), n: 6 + Math.floor(srand() * 8), s: Math.floor(srand() * 1e6) }); addCirc(x, y, 8, 'tree'); return true; });
    } else if (z.k === 'desert') {
      scatter(z, y0, y1, 40, (x, y) => { const r = R(40, 90); if (!clearOf(x, y, r + 30)) return false; BDUNES.push({ x, y, r }); return true; });
      scatter(z, y0, y1, 80, (x, y) => { if (!clearOf(x, y, 30) || BDUNES.some(d => dist(d.x, d.y, x, y) < d.r)) return false; CACTI.push({ x, y, h: R(18, 34), a: srand() * TAU }); addCirc(x, y, 3, 'post'); return true; });
      scatter(z, y0, y1, 20, (x, y) => { const r = R(10, 24); if (!clearOf(x, y, r + 20)) return false; NROCKS.push({ x, y, r, c: 'red' }); addCirc(x, y, r * 0.8, 'rock'); return true; });
    } else {
      // the coast: palms between the road and the sea, a few rocks; inland a strip of green
      scatter(z, y0, y1, 120, (x, y) => { if (!clearOf(x, y, 18) || x < beltRoadX(y) + 60) return false; palms.push({ x, y, r: sr(16, 21), rot: srand() * TAU }); addCirc(x, y, 4, 'palm'); return true; });
      scatter(z, y0, y1, 140, (x, y) => { const r = R(20, 30); if (!clearOf(x, y, r + 14) || x > beltRoadX(y) - 60) return false; addTree(x, y, r); return true; });
    }
    y0 = y1;
  }
  BELT_READY = true;
});
