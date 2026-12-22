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
  const rnd = mulberry32(60217), asph = cc('asphalt'), line = cc('line'), yel = rgb01('#d9b13b');
  const A = k => mat(shade(asph, k), 1), track = A(0.86), moto = A(1.07), patch = [A(0.74), A(0.82), A(1.2)], gut = mat(rgb01('#77756e'), 7);
  const kerb = mat(rgb01('#c9c4b6'), 7), kside = mat(rgb01('#a8a497'), 7), band = mat(rgb01('#a4614c'), 2), iron = rgb01('#26272a'), iron2 = rgb01('#4b4d50'), soil = mat(rgb01('#5a4632'), 5), lime = rgb01('#ece9df');
  // the profile of half a street: [from, to, colour]
  const PROF = [[0, 6, asph], [6, 11, track], [11, 19, asph], [19, 24, track], [24, ST_MOTO, asph], [ST_MOTO, 37, moto], [37, CRW, gut]];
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
    for (const sd of [-1, 1]) for (const [a, b, c] of PROF) R(CRW, L - CRW, sd * a, sd * b, 0.2, c);
    if (e.flyOld) continue;   // the ramp of an overpass stands on it (3s-elev.js)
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
        S.quad(P(a, w0, 0.1), P(b, w0, 0.1), P(b, w0, h), P(a, w0, h), n3(-sd, 0), mat(shade(kside, k), 7));
        S.quad(P(a + 0.15, w0, h), P(b - 0.15, w0, h), P(b - 0.15, w1, h), P(a + 0.15, w1, h), [0, 1, 0], mat(shade(kerb, k), 7));
        g.quad(P(a, w1, h), P(b, w1, h), P(b, w2, 0.16), P(a, w2, 0.16), n3(sd * 0.2, 1), low ? kerb : band);
        a = b;
      }
      // guide paving for the blind along the pavement, where the houses' steps end
      R(CRW + ST_R, L - CRW - ST_R, sd * 60.2, sd * 61.8, 0.16, mat(rgb01('#c7a53f'), 2));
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
  }
}
