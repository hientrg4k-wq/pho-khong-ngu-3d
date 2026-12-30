'use strict';
/* ---------- phố như thật (người dùng yêu cầu: đường trong thành phố giống đường thật, vỉa hè rộng hơn) ---------- */
// Phố trong thành phố và khu đông (e không land, không deck). Nửa lòng đường CRW = 40 tính từ tim đường:
//   0..28 làn ô tô (vệt bánh xe sẫm), 28 vạch đứt, 28..37 làn xe máy, 37..40 rãnh nước bê tông có nắp ga,
//   40..42 bó vỉa đổ bê tông, 42..46 dải gạch dốc thoải (gốc cây, cột đèn), 46..66 vỉa hè lát gạch.
// Góc phố bo tròn bán kính ST_R; gần ngã tư: vạch vàng liền, mũi tên, vạch dừng, vạch sang đường.
const ST_R = 12, ST_MOTO = 28, ST_KERB = 2.2;
const WALK_TINTS = ['#9b978d', '#a08b7f', '#a39a83', '#8f958f', '#a59389'];   // gạch xám, đỏ nhạt, vàng, ghi xanh, hồng đất
const walkTint = r => mat(rgb01(WALK_TINTS[hash3(r.id === undefined ? r.cx | 0 : r.id, r.cy | 0, 77) % 5]), 2);
const stWhite = t => Math.min(Math.abs(t.x - Math.round(t.x / CELL) * CELL), Math.abs(t.y - Math.round(t.y / CELL) * CELL));

function buildStreets() {
  const rnd = mulberry32(60217), asph = cc('asphalt'), line = mat(LOWEND ? cc('line') : rgb01('#c8c6b8'), 1), yel = mat(rgb01(LOWEND ? '#d9b13b' : '#c1994a'), 1);
  const A = k => mat(shade(asph, k), 1), moto = A(1.07), patch = [A(0.74), A(0.82), A(1.2)], gut = mat(rgb01('#77756e'), 7);
  const kerb = mat(rgb01('#c9c4b6'), 7), kside = mat(rgb01('#a8a497'), 7), band = mat(rgb01('#a4614c'), 2), iron = rgb01('#26272a'), iron2 = rgb01('#4b4d50'), soil = mat(rgb01('#5a4632'), 5), lime = rgb01('#ece9df');
  // Distances across half a street in the city.
  const PROF = [0, 9, 15, 21, 24.5, ST_MOTO, 37];
  // which ways a street leaves each node (0 E, 1 S, 2 W, 3 N): from the edges, so the streets under the overpasses count
  const ways = new Map(), way = (id, d) => { const w = ways.get(id) || [0, 0, 0, 0]; w[d] = 1; ways.set(id, w); };
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b]; if (e.fly) continue;
    for (const [p, q] of [[a, b], [b, a]]) { if (p.land) continue; const dx = q.x - p.x, dy = q.y - p.y; way(p.id, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3); }
  }
  for (const e of edges) {
    if (e.land || e.deck) continue;
    const L = CELL, ox = e.x0, oy = e.y0, ch = chunkAt((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2), g = ch.g.ground, S = ch.g.solid;
    // s along the street from its first node, w across it
    const R = (s0, s1, w0, w1, y, c, G) => e.h ? (G || g).flat(ox + s0, oy + Math.min(w0, w1), ox + s1, oy + Math.max(w0, w1), y, c) : (G || g).flat(ox + Math.min(w0, w1), oy + s0, ox + Math.max(w0, w1), oy + s1, y, c);
    const P = (s, w, y) => e.h ? [ox + s, y, oy + w] : [ox + w, y, oy + s];
    const n3 = (w, y) => e.h ? [0, y, w] : [w, y, 0];
    // The road is laid in batches. Blend wheel wear across the whole lane,
    // keeping the same vertex count as strips with a hard colour boundary.
    const seed = hash3(ox | 0, oy | 0, 182), wear = mulberry32(seed);
    const edge = A(0.91 + wear() * 0.16), wheel = A(0.79 + wear() * 0.13);
    const profile = [edge, wheel, asph, wheel, asph, edge, moto];
    for (const sd of [-1, 1]) {
      for (let k = 0; k + 1 < profile.length; k++) {
        const a = sd * PROF[k], b = sd * PROF[k + 1], c = profile[k], d = profile[k + 1];
        g.quadC(P(CRW, a, 0.2), P(L - CRW, a, 0.2), P(L - CRW, b, 0.2), P(CRW, b, 0.2),
          [0, 1, 0], c, c, d, d);
      }
      R(CRW, L - CRW, sd * 37, sd * CRW, 0.2, gut);
    }
    if (e.flyOld) continue;   // the ramp of an overpass stands on it (3s-elev.js)
    // Irregular tar repairs. Separate seed keeps drains and patch locations
    // stable. End before crossings and keep the manholes above the seam.
    if ((!LOWEND || PHONE_HI) && seed % 3 !== 0) {
      const start = 116 + wear() * (L - 275), dir = seed & 1 ? 1 : -1;
      const tar = A(0.58);
      let a = start, w = 5 + wear() * 4;
      for (let j = 0; j < 8; j++) {
        const b = a + wear() * 8 - 3, q = w + 1.7 + wear() * 1.55;
        g.quad(P(a, dir * w, 0.218), P(a + 0.38, dir * w, 0.218),
          P(b + 0.38, dir * q, 0.218), P(b, dir * q, 0.218), [0, 1, 0], tar);
        a = b; w = q;
      }
    }
    // Retroreflectors are small enough for a single raised cap and a lens.
    if (!LOWEND || PHONE_HI) {
      for (let k = 80; k + 10 < L / 2; k += 32) for (const d of [k, L - k]) {
        R(d - 0.66, d + 0.66, -0.63, 0.63, 0.34, iron2, S);
        R(d - 0.44, d + 0.44, -0.48, 0.48, 0.39, yel, ch.g.glow);
      }
    }
    // centre line: yellow, dashed; two solid lines coming up to the junction
    const s0 = CRW + 26, s1 = L - s0, solid = 56;
    for (const [a, b] of [[s0, s0 + solid], [s1 - solid, s1]]) for (const w of [-1.7, 0.7]) R(a, b, w, w + 1, 0.25, yel);
    for (let s = s0 + solid + 8; s + 14 < s1 - solid; s += 26) R(s, s + 14, -0.6, 0.6, 0.25, yel);
    // the motorbike lane's line: dashed, solid before the stop line on the side that stops there
    for (const sd of [-1, 1]) {
      for (let s = s0 + 2; s + 8 < s1; s += 18) R(s, s + 9, sd * ST_MOTO - 0.45, sd * ST_MOTO + 0.45, 0.25, line);
      const end = sd > 0 === e.h ? 1 : -1;   // the lane on this side runs toward the edge's end (right-hand traffic)
      const node = nodes[(end > 0) === (nodes[e.a].x <= nodes[e.b].x && nodes[e.a].y <= nodes[e.b].y) ? e.b : e.a];
      const at = d => end > 0 ? L - d : d, RR = (d0, d1, w0, w1, y, c) => R(Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), w0, w1, y, c);
      const W = ways.get(node.id) || [1, 1, 1, 1], live = W[0] + W[1] + W[2] + W[3];
      if (live > 2 && node.lit) {
        RR(63, 65.6, sd * 2.4, sd * 36.5, 0.25, line);   // stop line
        // arrows: straight on in the car lane, and a turn bar where the street has one
        for (const d of [86, 150]) { arrow(d, sd * 14, 1); if (d === 86) arrow(d + 4, sd * 32.5, 0.62); }
      }
      function arrow(d, w, k) {
        const t = (dd, ww) => P(at(d + dd * k), w + ww * k, 0.25);
        RR(d, d + 16 * k, w - 0.8 * k, w + 0.8 * k, 0.25, line);
        g.tri(t(-8, 0), t(1, -3.4), t(1, 3.4), line, [0, 1, 0]);
      }
      // kerb: concrete stones with a joint every so often, a brick strip sloping back down to the pavement
      const cuts = [];
      for (const [mx, my] of alleyMouths) { const s = e.h ? mx - ox : my - oy, w = e.h ? my - oy : mx - ox; if (s > 30 && s < L - 30 && Math.abs(w - sd * 52) < 6) cuts.push(s); }
      for (let a = CRW + ST_R; a < L - CRW - ST_R - 0.1;) {
        const b = Math.min(a + 21, L - CRW - ST_R), low = cuts.some(c => c > a - 9 && c < b + 9), h = low ? 0.32 : 1.15, k = 0.93 + rnd() * 0.12, w0 = sd * CRW, w1 = sd * (CRW + ST_KERB), w2 = sd * (CRW + 6.5);
        const lower = mat(shade(kside, k * 0.53), 7), upper = mat(shade(kside, k), 7);
        S.quadC(P(a, w0, 0.1), P(b, w0, 0.1), P(b, w0, h), P(a, w0, h), n3(-sd, 0), lower, lower, upper, upper);
        S.quad(P(a + 0.15, w0, h), P(b - 0.15, w0, h), P(b - 0.15, w1, h), P(a + 0.15, w1, h), [0, 1, 0], mat(shade(kerb, k), 7));
        g.quad(P(a, w1, h), P(b, w1, h), P(b, w2, 0.16), P(a, w2, 0.16), n3(sd * 0.2, 1), low ? kerb : band);
        a = b;
      }
      // guide paving for the blind along the pavement, where the houses' steps end
      if (LOWEND) R(CRW + ST_R, L - CRW - ST_R, sd * 60.2, sd * 61.8, 0.16, mat(rgb01('#c7a53f'), 2));
      else {
        // Cast ochre guidance tiles with two raised ribs. Dark recesses catch
        // grit at the edges of the concrete gutter. No extra render pass.
        const a=CRW+ST_R, b=L-a, ochre=mat(rgb01('#b48a3d'),7), rib=mat(rgb01('#dab864'),7);
        R(a,b,sd*59.8,sd*62.2,.165,ochre);
        for (const u of [60.24,61.42]) R(a,b,sd*u,sd*(u+.34),.207,rib);
        const slime=mat(rgb01('#484539'),7), stone=mat(rgb01('#716f65'),7);
        g.quadC(P(a,sd*38.6,.212),P(b,sd*38.6,.212),P(b,sd*40,.212),P(a,sd*40,.212),[0,1,0],stone,stone,slime,slime);
        // Warning blocks where the guide path meets the curb ramp.
        for (const u of [a,b-4]) {
          R(u,u+4,sd*57,sd*65,.22,ochre);
          for(let j=0;j<5;j++) R(u+.3,u+3.7,sd*(57.4+1.5*j),sd*(58+1.5*j),.26,rib);
        }
      }
      // drains in the gutter, manholes, patches where the street was dug up
      for (let s = 92 + rnd() * 20; s < L - 90; s += 84) { R(s, s + 7, sd * 37.3, sd * 39.7, 0.23, iron); for (let q = 0; q < 4; q++) R(s + 0.7 + q * 1.6, s + 1.3 + q * 1.6, sd * 37.3, sd * 39.7, 0.25, iron2); }
      if (rnd() < 0.7) { const s = 90 + rnd() * (L - 180), w = sd * (8 + rnd() * 14), [x, , z] = P(s, w, 0); disc(g, x, z, 3.4, 0.22, iron2); disc(g, x, z, 2.7, 0.24, iron); disc(g, x, z, 0.8, 0.26, iron2); }
      if (rnd() < 0.55) { const s = 80 + rnd() * (L - 230), w = 4 + rnd() * 16, l = 14 + rnd() * 60; R(s, s + l, sd * w, sd * (w + 5 + rnd() * 9), 0.215, patch[Math.floor(rnd() * 3)]); }
      if (rnd() < 0.3) { const s = 80 + rnd() * (L - 170); R(s, s + 3.5, 0, sd * 39, 0.215, patch[1]); }   // a trench across, filled in again
    }
  }
  function disc(g, x, z, r, y, c) { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU; g.tri([x, y, z], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], c, [0, 1, 0]); } }
  for (const n of nodes) {
    const W = ways.get(n.id); if (!W || n.land) continue;
    const ch = chunkAt(n.x, n.y), g = ch.g.ground, S = ch.g.solid, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    g.flat(n.x - CRW, n.y - CRW, n.x + CRW, n.y + CRW, 0.2, asph);
    if (W[0] + W[1] + W[2] + W[3] > 2) disc(g, n.x + 9, n.y - 7, 3.2, 0.24, iron);
    // the four corners: a rounded kerb where two streets meet, straight on where there is only one
    for (let k = 0; k < 4; k++) {
      const a = D[k], b = D[(k + 1) % 4], P = (u, v, y) => [n.x + a[0] * u + b[0] * v, y, n.y + a[1] * u + b[1] * v];
      const stone = (p, q, r2, s2, h, nx) => { S.quad([p[0], 0.1, p[2]], [q[0], 0.1, q[2]], [q[0], h, q[2]], [p[0], h, p[2]], nx, kside); S.quad([p[0], h, p[2]], [q[0], h, q[2]], [s2[0], h, s2[2]], [r2[0], h, r2[2]], [0, 1, 0], kerb); };
      if (W[k] && W[(k + 1) % 4]) {
        const C = CRW + ST_R, seg = 6, corner = P(CRW, CRW, 0.2);
        for (let q = 0; q < seg; q++) {
          const t0 = Math.PI + q / seg * Math.PI / 2, t1 = Math.PI + (q + 1) / seg * Math.PI / 2, at = (t, r, y) => P(C + Math.cos(t) * r, C + Math.sin(t) * r, y);
          const p = at(t0, ST_R, 0.2), r = at(t1, ST_R, 0.2);
          g.tri(corner, p, r, asph, [0, 1, 0]);
          const tm = (t0 + t1) / 2, o = P(Math.cos(tm), Math.sin(tm), 0), nx = [o[0] - n.x, 0, o[2] - n.y];
          stone(p, r, at(t0, ST_R - ST_KERB, 0), at(t1, ST_R - ST_KERB, 0), 0.7, nx);   // low at the crossings
          const i0 = at(t0, ST_R - ST_KERB, 0.7), i1 = at(t1, ST_R - ST_KERB, 0.7), j0 = at(t0, ST_R - 6.5, 0.16), j1 = at(t1, ST_R - 6.5, 0.16);
          g.quad(i0, i1, j1, j0, [0, 1, 0], band);
        }
      } else for (const [on, f] of [[W[k], (u, v, y) => P(u, v, y)], [W[(k + 1) % 4], (u, v, y) => P(v, u, y)]]) if (on) {
        // the street carries on: its kerb runs up to the junction
        const o = f(0, -1, 0); stone(f(CRW, CRW, 0), f(CRW + ST_R, CRW, 0), f(CRW, CRW + ST_KERB, 0), f(CRW + ST_R, CRW + ST_KERB, 0), 1.15, [o[0] - n.x, 0, o[2] - n.y]);
        g.quad(f(CRW, CRW + ST_KERB, 1.15), f(CRW + ST_R, CRW + ST_KERB, 1.15), f(CRW + ST_R, CRW + 6.5, 0.16), f(CRW, CRW + 6.5, 0.16), [0, 1, 0], band);
      }
      // the side with no street: kerb straight across
      if (!W[k]) {
        stone(P(CRW, -CRW, 0), P(CRW, CRW, 0), P(CRW + ST_KERB, -CRW, 0), P(CRW + ST_KERB, CRW, 0), 1.15, [-a[0], 0, -a[1]]);
        g.quad(P(CRW + ST_KERB, -CRW, 1.15), P(CRW + ST_KERB, CRW, 1.15), P(CRW + 6.5, CRW, 0.16), P(CRW + 6.5, -CRW, 0.16), [0, 1, 0], band);
      } else if (n.lit) {
        // zebra crossing over this street
        for (let v = -CRW + 4; v < CRW - 5; v += 8.2) { const p = P(46, v, 0), q = P(59, v + 4.2, 0); g.flat(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2]), 0.25, line); }
      }
    }
  }
  // street trees: a pit in the pavement, the foot of the trunk whitewashed
  for (const t of trees) {
    if (t.x < 0 || Math.abs(stWhite(t) - (CRW + 5.5)) > 0.01) continue;
    const g = chunkAt(t.x, t.y).g, s = 3.6;
    g.solid.box(t.x - s, 0.1, t.y - s, t.x + s, 1.1, t.y + s, kside, kerb); g.solid.flat(t.x - s + 0.7, t.y - s + 0.7, t.x + s - 0.7, t.y + s - 0.7, 1.16, soil);
    g.solid.cyl(t.x, t.y, 1.1, 9.5, 2.65, 7, lime);
    // A few shoots catch light along the sunny edge of each tree pit.
    if (LEAF.on) for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1, x = t.x + side * 2.18, z = t.y + 2.24, h = 1.6 + leafRnd(t.x | 0, t.y | 0, k) * 1.75;
      leafCard(g.leaf, x, 1.12 + h / 2, z, side * 1.8, 0, -1.03, side * 0.42, h / 2, 0.37,
        'grass', 0, () => [0, 1, 0], (_, Y, Z, q) => q > 1 ? [0.58, 0.76, 0.34] : [0.2, 0.33, 0.09], q => q > 1 ? 0.08 : 0);
    }
  }
}
