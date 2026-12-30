/* =====================================================================
   3y3-noithat.js: THE ROOMS FROM NEAR BY (người dùng yêu cầu: vào nhà nhìn gần đồ vật phải như thật).
   Furniture from photo scans (NTD, 3y3-noithatdata.js, CC0 Poly Haven) and a pen (ntPen) that draws everything else in
   a house with round edges, closed rims and pictures from one drawn sheet (3y4-tranhnha.js): boxes, turned things,
   cushions, posters, screens, labels. Each house of HOMES.list hands in a function (ntRoom); its meshes are made when
   one first comes near, and are only drawn near by.
     p = ntPen(H, P): P(u, d) → [x, z] of the house; u along the front, d deep into it, y up.
     p.on(k): what follows belongs to group 0 the room, 1 the upper floor (café), 2 what hangs from the ceiling
     p.box p.cyl p.lathe p.ell p.pill p.beam p.pic p.frame p.flat p.tile p.wrap p.cut p.put p.gun p.wall (blocks the camera)
   A colour is '#rrggbb' or '#rrggbb/name of a texture of the sheet' (go wood, vai cloth, kim steel, da leather, granit)
   or '#rrggbb/m6': one of the photo materials of 3a-gl.js (DET_MATS; 22 clean indoor plaster).
     o.g: 'glow' shines day and night, 'night' a lamp, 'mark' a stain (its picture darkens what it lies on), 'kinh' window glass
     p.sub(u, d, f, y): a pen of its own for one piece of furniture: a along it, b away from its back, front to f; y lifts it.
   ===================================================================== */
const NT = { on: typeof NTD !== 'undefined', q: typeof LOWEND !== 'undefined' && LOWEND ? 0.62 : 1, tex: null, ok: false, m: {}, L: [], near: [], C: {}, F: { det: true, tex: 2, map: null }, G: { tex: 2, map: null, unlit: 1 } };
function ntC(c) {
  if (typeof c !== 'string') return c && c.c ? c : { c: [c[0], c[1], c[2], 0], t: null };
  let q = NT.C[c]; if (q) return q; const [h, t] = c.split('/'), v = rgb01(h), m = t && /^m\d+$/.test(t) ? +t.slice(1) : 0; q = NT.C[c] = { c: [v[0], v[1], v[2], m], t: m ? null : t || null }; return q;
}
// how much of the world one square of a texture covers (units)
const NT_TS = { go: [26, 13], vai: [9, 9], kim: [12, 12], da: [12, 12], granit: [11, 11], xi: [24, 24] };
function ntPen(H, P, own) {
  const o0 = P(0, 0), pu = P(1, 0), pd = P(0, 1), U = [pu[0] - o0[0], pu[1] - o0[1]], V = [pd[0] - o0[0], pd[1] - o0[1]], rnd = own ? own.rnd : mulberry32(5200 + (H.ntSeed || 0)), grp = own ? own.grp : [0, 1, 2].map(() => ({ g: new Geo(true), gl: new Geo(true), ng: new Geo(true), mk: new Geo(true), kn: new Geo(true), put: [], mi: [] })), hand = U[0] * V[1] - U[1] * V[0] > 0, Y0 = own && own.y || 0;
  let ci = own ? own.ci : 0, cur = grp[ci]; const wall = own ? own.wall : [], wh = NTA.uv('trang'), WU = (wh[0] + wh[2]) / 2, WV = (wh[1] + wh[3]) / 2;
  const at = (u, y, d) => [o0[0] + U[0] * u + V[0] * d, y + Y0, o0[1] + U[1] * u + V[1] * d], dir = (u, y, d) => [U[0] * u + V[0] * d, y, U[1] * u + V[1] * d];
  const tri = (g, a, b, c, n) => {   // three vertices of g, wound so that the face looks along n
    const Q = g.P, x = (i, j) => Q[i * 3 + j], ux = x(b, 0) - x(a, 0), uy = x(b, 1) - x(a, 1), uz = x(b, 2) - x(a, 2), vx = x(c, 0) - x(a, 0), vy = x(c, 1) - x(a, 1), vz = x(c, 2) - x(a, 2), s = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (g.ic + 3 > g.I.length) g.grow(0, 3); g.I[g.ic++] = a; if (s < 0) { g.I[g.ic++] = c; g.I[g.ic++] = b; } else { g.I[g.ic++] = b; g.I[g.ic++] = c; }
  };
  const LAY = { glow: 'gl', night: 'ng', mark: 'mk', kinh: 'kn' }, layer = o => cur[o && LAY[o.g] || 'g'];
  // a piece of a texture for a face of a x b units
  const bit = (t, a, b) => { if (!t) return null; const r = NTA.uv(t), S = NT_TS[t] || [16, 16], fx = Math.min(1, a / S[0]), fy = Math.min(1, b / S[1]), x = r[0] + (r[2] - r[0]) * (1 - fx) * rnd(), y = r[1] + (r[3] - r[1]) * (1 - fy) * rnd(); return [x, y, (r[2] - r[0]) * fx, (r[3] - r[1]) * fy]; };
  const p = {
    H, rnd, at, on(k) { ci = k; cur = grp[k]; return p; },
    sub(u, d, f, y) { const b = typeof f === 'number' ? [Math.cos(f), Math.sin(f)] : { '+u': [1, 0], '+d': [0, 1], '-u': [-1, 0], '-d': [0, -1] }[f]; return ntPen(H, (i, j) => P(u + b[1] * i + b[0] * j, d - b[0] * i + b[1] * j), { grp, wall, rnd, ci, y: Y0 + (y || 0) }); }, any: a => a[Math.floor(rnd() * a.length)],
    // a box with rounded edges (o.r their width), o.top another colour for the upper face, o.b: draw the underside
    box(u0, u1, d0, d1, y0, y1, col, o) {
      if (u1 < u0) [u0, u1] = [u1, u0]; if (d1 < d0) [d0, d1] = [d1, d0]; o = o || {}; const g = layer(o), C = ntC(col), T = o.top ? ntC(o.top) : C, B = [[u0, u1], [y0, y1], [d0, d1]], L = [u1 - u0, y1 - y0, d1 - d0], m = Math.min(L[0], L[1], L[2]), r = o.r !== undefined ? Math.min(o.r, m * 0.49) : m < 0.3 ? 0 : Math.min(0.42, m * 0.17), id = [];
      g.grow(24, 132);
      for (let k = 0; k < 3; k++) for (let s = 0; s < 2; s++) {
        const a = (k + 1) % 3, b = (k + 2) % 3, c = k === 1 && s ? T : C, long = L[a] >= L[b], q = bit(c.t, long ? L[a] : L[b], long ? L[b] : L[a]), n = [0, 0, 0]; n[k] = s ? 1 : -1; const N = dir(n[0], n[1], n[2]), f = [];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = [0, 0, 0]; v[k] = B[k][s]; v[a] = B[a][i] + (i ? -r : r); v[b] = B[b][j] + (j ? -r : r); const w = at(v[0], v[1], v[2]), e = long ? i : j, h = long ? j : i; f.push(g.v(w[0], w[1], w[2], N, c.c, q ? q[0] + q[2] * e : WU, q ? q[1] + q[3] * h : WV)); }
        id.push(f); if (k === 1 && !s && !o.b && y0 < 1) continue; tri(g, f[0], f[1], f[3], N); tri(g, f[0], f[3], f[2], N);
      }
      if (r > 0) {
        const F = (k, s, i, j) => id[k * 2 + s][i * 2 + j], sg = s => s ? 1 : -1;
        for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, b = (k + 2) % 3; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const n = [0, 0, 0]; n[a] = sg(i); n[b] = sg(j); const N = dir(n[0], n[1], n[2]), A = c => F(a, i, j, c), D = c => F(b, j, c, i); tri(g, A(0), A(1), D(1), N); tri(g, A(0), D(1), D(0), N); } }
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) tri(g, F(0, i, j, k), F(1, j, k, i), F(2, k, i, j), dir(sg(i), sg(j), sg(k)));
      }
      return p;
    },
    // a turned thing: prof = [[r, y], …] from the foot up the outside, over the rim and down the inside
    lathe(u, d, y, prof, col, o) {
      o = o || {}; const g = layer(o), C = ntC(col), R = Math.max(...prof.map(q => q[0])), n = Math.max(7, Math.round((o.n || clamp(Math.round(R * 8), 10, 28)) * NT.q)), sg = [], q = o.art ? NTA.uv(o.art) : bit(C.t, R * 3, 8), ks = o.sq || 1, S = [];
      for (let i = 0; i + 1 < prof.length; i++) { const a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; sg.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
      const y0 = Math.min(...prof.map(v => v[1])), y1 = Math.max(...prof.map(v => v[1]));
      for (let i = 0; i < sg.length; i++) for (const e of [0, 1]) { const j = e ? i + 1 : i - 1, a = sg[i], b = sg[j]; let N = a; if (b && a[0] * b[0] + a[1] * b[1] > 0.5) { const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; N = [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; } S.push([prof[i + e], N, o.cols && o.cols[i] ? ntC(o.cols[i]).c : C.c]); }
      g.grow(S.length * (n + 1), sg.length * n * 6); const base = g.vc;
      for (const [v, N, c] of S) for (let k = 0; k <= n; k++) { const a = k / n * TAU, ca = Math.cos(a), sa = Math.sin(a), w = at(u + ca * v[0], y + v[1], d + sa * v[0] * ks), m = dir(ca * N[0], N[1], sa * N[0]); g.v(w[0], w[1], w[2], m, c, q ? q[0] + (o.art ? q[2] - q[0] : q[2]) * (hand ? 1 - k / n : k / n) : WU, q ? o.art ? q[3] - (q[3] - q[1]) * (v[1] - y0) / ((y1 - y0) || 1) : q[1] + q[3] * (v[1] - y0) / ((y1 - y0) || 1) : WV); }
      for (let i = 0; i < sg.length; i++) for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, N = dir(Math.cos(a) * sg[i][0], sg[i][1], Math.sin(a) * sg[i][0]), A = base + i * 2 * (n + 1) + k, B = A + n + 1; if (prof[i][0] > 1e-4) tri(g, A, A + 1, B + 1, N); if (prof[i + 1][0] > 1e-4) tri(g, A, B + 1, B, N); }
      return p;
    },
    // a cylinder, closed, its rim a little rounded; o.r1 the radius at the top
    cyl(u, d, y0, y1, r, col, o) { o = o || {}; const r1 = o.r1 === undefined ? r : o.r1, b = Math.min(o.b === undefined ? 0.16 : o.b, r1 * 0.3, (y1 - y0) * 0.3); return p.lathe(u, d, y0, [[Math.max(0.001, y0 > 0.8 ? 0 : r - b), 0], [r - b, 0], [r, b], [r1, y1 - y0 - b], [r1 - b, y1 - y0], [0, y1 - y0]], col, o); },
    ell(u, y, d, ru, ry, rd, col, o) {
      const g = layer(o), C = ntC(col), nu = Math.max(6, Math.round(((o && o.n) || clamp(Math.round(Math.max(ru, rd) * 9), 8, 18)) * NT.q)), nv = Math.max(5, nu >> 1), q = bit(C.t, ru * 4, ry * 3); g.grow((nu + 1) * (nv + 1), nu * nv * 6); const base = g.vc;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, b = (j / nv - 0.5) * Math.PI, c = Math.cos(b), x = [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c], n = [x[0] / ru, x[1] / ry, x[2] / rd], l = Math.hypot(n[0], n[1], n[2]) || 1, w = at(u + x[0] * ru, y + x[1] * ry, d + x[2] * rd); g.v(w[0], w[1], w[2], dir(n[0] / l, n[1] / l, n[2] / l), C.c, q ? q[0] + q[2] * i / nu : WU, q ? q[1] + q[3] * j / nv : WV); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = (i + 0.5) / nu * TAU, b = ((j + 0.5) / nv - 0.5) * Math.PI, c = Math.cos(b), N = dir(Math.cos(a) * c, Math.sin(b), Math.sin(a) * c), A = base + j * (nu + 1) + i, B = A + nu + 1; if (j) tri(g, A, A + 1, B + 1, N); if (j < nv - 1) tri(g, A, B + 1, B, N); } return p;
    },
    // a cushion, a pillow, a mattress, a bag: a box blown up; o.e how square (0.2 a box .. 1 a ball); o.art a picture over the top
    pill(u, y, d, w, h, l, col, o) {
      o = o || {}; const g = layer(o), C = ntC(col), M = NT.q < 1 ? 12 : 20, R = NT.q < 1 ? 6 : 10, e = o.e || 0.4, e2 = o.e2 || 0.35, pw = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k), r = o.art ? NTA.uv(o.art) : null, q = r ? [r[0], r[1], r[2] - r[0], r[3] - r[1]] : bit(C.t, w, l), ca = Math.cos(o.a || 0), sa = Math.sin(o.a || 0), tl = o.tilt || 0, ct = Math.cos(tl), st = Math.sin(tl); g.grow((R + 1) * (M + 1), R * M * 6); const base = g.vc, NN = [];
      for (let i = 0; i <= R; i++) for (let k = 0; k <= M; k++) {
        const t = -Math.PI / 2 + Math.PI * i / R, f = k / M * TAU, c1 = Math.max(0, Math.cos(t)), s1 = Math.sin(t), cf = Math.cos(f), sf = Math.sin(f), x = pw(c1, e) * pw(cf, e2), z = pw(c1, e) * pw(sf, e2), v = pw(s1, e), nx = pw(c1, 2 - e) * pw(cf, 2 - e2) / w, nz = pw(c1, 2 - e) * pw(sf, 2 - e2) / l, ny = pw(s1, 2 - e) / h, L = Math.hypot(nx, ny, nz) || 1;
        // tilt (leaning back) about the u axis first, then turned
        const X = x * w / 2, Y = v * h / 2, Z = z * l / 2, Y1 = Y * ct - Z * st, Z1 = Y * st + Z * ct, n1 = (ny * ct - nz * st) / L, n2 = (ny * st + nz * ct) / L, wd = at(u + X * ca - Z1 * sa, y + Y1, d + X * sa + Z1 * ca), n = dir(nx / L * ca - n2 * sa, n1, nx / L * sa + n2 * ca); NN.push(n);
        g.v(wd[0], wd[1], wd[2], n, C.c, q ? q[0] + q[2] * ((hand ? -x : x) * 0.5 + 0.5) : WU, q ? q[1] + q[3] * (0.5 - z * 0.5) : WV);
      }
      for (let i = 0; i < R; i++) for (let k = 0; k < M; k++) { const A = base + i * (M + 1) + k, B = A + M + 1, N = [0, 1, 2].map(j => NN[A - base][j] + NN[B + 1 - base][j] + NN[A + 1 - base][j]); if (i) tri(g, A, A + 1, B + 1, N); if (i < R - 1) tri(g, A, B + 1, B, N); } return p;
    },
    // a round bar between two points [u, y, d]
    beam(a, b, r, col, o) {
      const g = layer(o), C = ntC(col), n = (o && o.n) || 7, A = at(...a), B = at(...b), D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...D) || 1, t = D.map(v => v / l), f = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let e = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]]; const el = Math.hypot(...e); e = e.map(v => v / el); const h = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], r1 = o && o.r1 !== undefined ? o.r1 : r;
      g.grow(n * 2 + 2 * n, n * 12); const base = g.vc; for (const [Q, q] of [[A, r], [B, r1]]) for (let k = 0; k < n; k++) { const w = k / n * TAU, N = [0, 1, 2].map(j => e[j] * Math.cos(w) + h[j] * Math.sin(w)); g.v(Q[0] + N[0] * q, Q[1] + N[1] * q, Q[2] + N[2] * q, N, C.c, WU, WV); }
      for (let k = 0; k < n; k++) { const j = (k + 1) % n, N = [0, 1, 2].map(i => e[i] * Math.cos((k + 0.5) / n * TAU) + h[i] * Math.sin((k + 0.5) / n * TAU)); tri(g, base + k, base + j, base + n + j, N); tri(g, base + k, base + n + j, base + n + k, N); }
      for (const [Q, q, s] of [[A, r, -1], [B, r1, 1]]) { if (q < 0.12) continue; const b0 = g.vc, N = t.map(v => v * s); for (let k = 0; k < n; k++) { const w = k / n * TAU; g.v(Q[0] + (e[0] * Math.cos(w) + h[0] * Math.sin(w)) * q, Q[1] + (e[1] * Math.cos(w) + h[1] * Math.sin(w)) * q, Q[2] + (e[2] * Math.cos(w) + h[2] * Math.sin(w)) * q, N, C.c, WU, WV); } for (let k = 1; k + 1 < n; k++) tri(g, b0, b0 + k, b0 + k + 1, N); } return p;
    },
    tube(L, r, col, o) { for (let i = 0; i + 1 < L.length; i++) p.beam(L[i], L[i + 1], r, col, o); return p; },
    // four points of the house [u, y, d] with a picture on them, the first at its lower left, seen from the side n looks to
    quad(a, b, c, d, n, art, o) {
      const g = layer(o), r = NTA.uv(art), C = ntC(o && o.col || '#ffffff'), N = dir(...n), L = Math.hypot(...N) || 1, m = N.map(v => v / L); g.grow(4, 6); const A = at(...a), B = at(...b), D = at(...c), E = at(...d), i = g.v(A[0], A[1], A[2], m, C.c, r[0], r[3]); g.v(B[0], B[1], B[2], m, C.c, r[2], r[3]); g.v(D[0], D[1], D[2], m, C.c, r[2], r[1]); g.v(E[0], E[1], E[2], m, C.c, r[0], r[1]); tri(g, i, i + 1, i + 2, m); tri(g, i, i + 2, i + 3, m); return p;
    },
    // a picture on an upright plane: f the way it looks ('+u' '-u' '+d' '-d'), w the place of the plane, a0..a1 along it
    pic(art, f, w, a0, a1, y0, y1, o) {
      const s = f[0] === '+' ? 1 : -1, k = f[1], n = k === 'u' ? [s, 0, 0] : [0, 0, s], N = dir(...n), R = [N[2], -N[0]], ax = k === 'u' ? V : U; /* up x n: to the right as one looks at it */ if (ax[0] * R[0] + ax[1] * R[1] < 0) [a0, a1] = [Math.max(a0, a1), Math.min(a0, a1)]; else [a0, a1] = [Math.min(a0, a1), Math.max(a0, a1)];
      const Q = (a, y) => k === 'u' ? [w, y, a] : [a, y, w]; if (art === 'guongb') cur.mi.push({ p: [Q(a0, y0), Q(a1, y0), Q(a1, y1), Q(a0, y1)].map(q => at(...q)), n: N });   // a looking glass (3u5-guongnha.js)
      return p.quad(Q(a0, y0), Q(a1, y0), Q(a1, y1), Q(a0, y1), n, art, o);
    },
    // the same in a frame that stands off the wall
    frame(art, f, w, a0, a1, y0, y1, col, o) {
      o = o || {}; const s = f[0] === '+' ? 1 : -1, b = o.b || 0.45, t = o.t || 0.45, B = (e0, e1, h0, h1, w0, w1, c, q) => f[1] === 'u' ? p.box(w0, w1, e0, e1, h0, h1, c, q) : p.box(e0, e1, w0, w1, h0, h1, c, q), m0 = Math.min(a0, a1), m1 = Math.max(a0, a1), W = w + s * t;
      for (const [e0, e1, h0, h1] of [[m0 - b, m1 + b, y1, y1 + b], [m0 - b, m1 + b, y0 - b, y0], [m0 - b, m0, y0, y1], [m1, m1 + b, y0, y1]]) B(e0, e1, h0, h1, w, W, col, { r: 0.12, b: 1 }); if (o.back !== 0) B(m0, m1, y0, y1, w, w + s * t * 0.4, o.bc || '#22201e', { r: 0 });
      return p.pic(art, f, w + s * t * 0.5, m0, m1, y0, y1, o);
    },
    // a picture lying down; o.turn: its top toward +u instead of +d; o.up -1: looking down
    flat(art, u0, u1, d0, d1, y, o) { if (hand) [u0, u1] = [u1, u0]; const t = o && o.turn, a = [u0, y, d0], b = [u1, y, d0], c = [u1, y, d1], d = [u0, y, d1]; return t ? p.quad(d, a, b, c, [0, o.up || 1, 0], art, o) : p.quad(a, b, c, d, [0, o && o.up || 1, 0], art, o); },
    // a floor of square tiles
    tile(art, u0, u1, d0, d1, y, s, o) { const nu = Math.max(1, Math.round((u1 - u0) / s)), nd = Math.max(1, Math.round((d1 - d0) / s)), a = (u1 - u0) / nu, b = (d1 - d0) / nd; for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) p.flat(art, u0 + i * a, u0 + (i + 1) * a, d0 + j * b, d0 + (j + 1) * b, y, o); return p; },
    wtile(art, f, w, a0, a1, y0, y1, s, o) { const na = Math.max(1, Math.round((a1 - a0) / s)), ny = Math.max(1, Math.round((y1 - y0) / s)), a = (a1 - a0) / na, b = (y1 - y0) / ny; for (let i = 0; i < na; i++) for (let j = 0; j < ny; j++) p.pic(art, f, w, a0 + i * a, a0 + (i + 1) * a, y0 + j * b, y0 + (j + 1) * b, o); return p; },
    // a label round a can or a bottle
    wrap(art, u, d, y0, y1, r, o) { return p.lathe(u, d, y0, [[r, 0], [(o && o.r1) || r, y1 - y0]], (o && o.col) || '#ffffff', { n: 12, ...o, art }); },
    // a cut-out (clothes, leaves) hanging at one place, both sides, bent by o.bow; f as in pic or an angle
    cut(art, u, d, y0, y1, w, f, o) {
      o = o || {}; const a = typeof f === 'number' ? f : { '+u': 0, '+d': Math.PI / 2, '-u': Math.PI, '-d': -Math.PI / 2 }[f], c = Math.cos(a), s = Math.sin(a), n = o.n || 3, bow = o.bow || 0, r = NTA.uv(art), g = layer(o), C = ntC(o.col || '#ffffff'), th = o.th || 0.03; g.grow((n + 1) * 4, n * 12);
      for (const e of [1, -1]) { const b0 = g.vc; for (let i = 0; i <= n; i++) { const k = i / n, x = (k - 0.5) * w, q = bow * (1 - 4 * (k - 0.5) * (k - 0.5)) + e * th, K = bow * 8 * (k - 0.5) / w, N0 = [(c - s * K) * e, 0, (s + c * K) * e], l = Math.hypot(...N0), N = dir(N0[0] / l, 0, N0[2] / l), pu = u + c * q - s * x, pw = d + s * q + c * x; for (const [y, v] of [[y0, r[3]], [y1, r[1]]]) { const A = at(pu, y, pw); g.v(A[0], A[1], A[2], N, C.c, r[0] + (r[2] - r[0]) * k, v); } } for (let i = 0; i < n; i++) { const A = b0 + i * 2, N = dir(c * e, 0, s * e); tri(g, A, A + 2, A + 3, N); tri(g, A, A + 3, A + 1, N); } } return p;
    },
    // a scanned thing: f the way its front looks; o.w o.h o.l its size (missing ones follow), o.k a scale, o.y, o.c tint
    put(name, u, d, f, o) {
      o = o || {}; const D = NTD.m[name] || (o.pr && PRD.m[name]); if (!D) return p; const s = D.s || [1, 1, 1], a = typeof f === 'number' ? f : { '+u': 0, '+d': Math.PI / 2, '-u': Math.PI, '-d': -Math.PI / 2 }[f], F = dir(Math.cos(a), 0, Math.sin(a)), w = at(u, o.y || 0, d), S = [o.w && o.w / s[0], o.h && o.h / s[1], o.l && o.l / s[2]], k = S.find(v => v) || 10 * (o.k || 1), [sx, sy, sz] = S.map(v => v || k), c = F[0], n = F[2], t = o.c ? ntC(o.c).c : [1, 1, 1];
      cur.put.push({ n: name, pr: !!o.pr, M: [n * sx, 0, c * sz, w[0], 0, sy, 0, w[1], -c * sx, 0, n * sz, w[2], t[0] * (o.t || 1), t[1] * (o.t || 1), t[2] * (o.t || 1), o.e || 0] });
      if (name === 'guong') cur.mi.push({ p: GN_SCAN.map(q => [n * sx * q[0] - c * sz * 0.004 + w[0], sy * q[1] + w[1], -c * sx * q[0] - n * sz * 0.004 + w[2]]), n: [c, 0, n] });
      if (cur === grp[0] && !o.pr && s[1] * sy > 9.5) { const x = s[0] * sx / 2, z = s[2] * sz / 2, hu = Math.abs(Math.cos(a)) * z + Math.abs(Math.sin(a)) * x, hd = Math.abs(Math.sin(a)) * z + Math.abs(Math.cos(a)) * x; p.wall(u - hu, u + hu, d - hd, d + hd, (o.y || 0) + s[1] * sy, o.y || 0); } return p;
    },
    // a mesh made elsewhere (a weapon): its x axis along f, its up turned by o.roll
    copy(src, u, y, d, f, o) {
      o = o || {}; const g = layer(o), a = typeof f === 'number' ? f : { '+u': 0, '+d': Math.PI / 2, '-u': Math.PI, '-d': -Math.PI / 2 }[f], X = dir(Math.cos(a), 0, Math.sin(a)), Z = dir(-Math.sin(a), 0, Math.cos(a)), r = o.roll || 0, e = o.nose || 0, ce = Math.cos(e), se = Math.sin(e), Y1 = [-X[0] * se, ce, -X[2] * se], X1 = [X[0] * ce, se, X[2] * ce], cr = Math.cos(r), sr = Math.sin(r), Y = [0, 1, 2].map(j => Y1[j] * cr + Z[j] * sr), Z1 = [0, 1, 2].map(j => Z[j] * cr - Y1[j] * sr), k = o.k || 1, w = at(u, y, d), base = g.vc; g.grow(src.vc, src.ic);
      for (let i = 0; i < src.vc; i++) { const q = src.P, n = src.N, c = src.C, L = [q[i * 3] * k, q[i * 3 + 1] * k, q[i * 3 + 2] * k], M = [n[i * 4] / 127, n[i * 4 + 1] / 127, n[i * 4 + 2] / 127]; g.v(...[0, 1, 2].map(j => w[j] + X1[j] * L[0] + Y[j] * L[1] + Z1[j] * L[2]), [0, 1, 2].map(j => X1[j] * M[0] + Y[j] * M[1] + Z1[j] * M[2]), [c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, 0], WU, WV); }
      const flip = (X1[1] * Y[2] - X1[2] * Y[1]) * Z1[0] + (X1[2] * Y[0] - X1[0] * Y[2]) * Z1[1] + (X1[0] * Y[1] - X1[1] * Y[0]) * Z1[2] < 0; for (let i = 0; i < src.ic; i += 3) { const I = src.I; g.I[g.ic++] = base + I[i]; g.I[g.ic++] = base + I[i + (flip ? 2 : 1)]; g.I[g.ic++] = base + I[i + (flip ? 1 : 2)]; } return p;
    },
    // something tall the camera may not go into
    wall(u0, u1, d0, d1, y1, y0) { const a = at(u0, 0, d0), b = at(u1, 0, d1); wall.push([Math.min(a[0], b[0]), (y0 || 0) + Y0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y1 + Y0, Math.max(a[2], b[2])]); return p; },
    done() { return { grp, wall }; },
  };
  return p;
}
// a house hands in how its rooms are drawn: f(p) with p = ntPen(H, P). key: what they depend on (drawn anew when it changes)
function ntRoom(H, P, f, key) { if (!NT.on) return; const o = { H, P, f, key: key || null, was: undefined, mesh: null, wall: [] }; H.nt = o; H.ntSeed = NT.L.length; NT.L.push(o); return o; }
function ntBuild(o) {
  const k = o.key ? o.key() : 0; if (o.mesh && o.was === k) return; o.was = k; const p = ntPen(o.H, o.P); o.f(p, k); const { grp, wall } = p.done();
  if (o.mesh) ntFree(o);
  o.mesh = grp.map(q => ({ m: glMesh(q.g), gl: glMesh(q.gl), ng: glMesh(q.ng), mk: glMesh(q.mk), kn: glMesh(q.kn), put: q.put })); o.wall = wall; const mi = []; grp.forEach((q, i) => { for (const v of q.mi) { v.g = i; mi.push(v); } }); o.mir = gnGroups(mi); let x = 0; for (const q of o.mesh) for (const v of q.put) { const m = ntModel(v.n, v.pr); if (m) x++; } NT.puts = (NT.puts || 0) + x;
}
const ntFree = o => { for (const q of o.mesh) for (const m of [q.m, q.gl, q.ng, q.mk, q.kn]) if (m) { gl.deleteVertexArray(m.vao); if (m.bufs) for (const b of m.bufs) gl.deleteBuffer(b); } };
function ntModel(name, pr) {
  const k = (pr ? 'pr:' : '') + name; if (NT.m[k] !== undefined) return NT.m[k]; const D = (pr ? PRD : NTD).m[name]; if (!D) return NT.m[k] = null;
  const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, b = bin(D.v), Q = new Int16Array(b), N = new Int8Array(b), U = new Uint16Array(b), I = new Uint16Array(bin(D.i)), g = new Geo(true), nv = b.byteLength / 16; g.grow(nv, I.length);
  for (let i = 0; i < nv; i++) { g.v(Q[i * 8] / 1000, Q[i * 8 + 1] / 1000, Q[i * 8 + 2] / 1000, [N[i * 16 + 8] / 127, N[i * 16 + 9] / 127, N[i * 16 + 10] / 127], [1, 1, 1, 0]); g.U[i * 2] = U[i * 8 + 6] / 65535; g.U[i * 2 + 1] = U[i * 8 + 7] / 65535; } for (const i of I) g.I[g.ic++] = i;
  const m = NT.m[k] = glInst(g, 220); m.pr = !!pr; return m;
}
// stains (mode 0: the picture times what is there) and window glass (mode 1: a little sky, more at a slant, a glint of sun)
const VS_KINH = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec2 aUV;
uniform mat4 uVP; out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vUV;
void main() { vP = aPos; vN = aNor; vC = aCol.rgb; vUV = aUV; gl_Position = uVP * vec4(aPos, 1.0); gl_Position.z -= 0.0006 * gl_Position.w; }`;
const FS_KINH = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vUV; uniform sampler2D uMap; uniform int uMode; uniform float uIn; uniform vec3 uCam; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uSunD; uniform vec3 uSunC; out vec4 o;
void main() {
  if (uMode == 0) { vec4 t = texture(uMap, vUV); o = vec4(mix(vec3(1.0), t.rgb * vC, t.a), 1.0); return; }
  vec3 V = normalize(uCam - vP), n = normalize(vN); if (dot(n, V) < 0.0) n = -n;
  float fr = 0.06 + 0.7 * pow(1.0 - dot(n, V), 4.0); vec3 R = reflect(-V, n); float a = atan(R.z, R.x) * 9.0, line = 0.14 + 0.08 * sin(a) + 0.05 * sign(sin(a * 5.3));
  vec3 env = mix(uHor * 0.32, mix(uHor, uZen, smoothstep(line, 0.8, R.y)), smoothstep(line - 0.02, line + 0.02, R.y));
  float streak = 0.5 + 0.5 * sin((vP.x + vP.z) * 0.16 + vP.y * 0.22); fr *= 0.85 + 0.3 * streak;
  o = vec4((env * fr + uSunC * pow(max(dot(R, uSunD), 0.0), 240.0) * 1.6) * uIn, fr * uIn + 0.03);
}`;
function ntInit() {
  if (!NT.on || NT.tex) return; NTA.make(); NT.P = glProgram(VS_KINH, FS_KINH); NT.F.map = NT.G.map = NTA.tex; gl.activeTexture(gl.TEXTURE0);
  NT.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, NT.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([120, 104, 88, 255]));
  const im = new Image(); im.onload = () => {
    let s = im; if (LOWEND) { s = cnv(2048, 1024); s.getContext('2d').drawImage(im, 0, 0, 2048, 1024); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, NT.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D);
    if (s !== im) s.width = s.height = 1;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 5); NT.ok = true;
  }; im.src = NTD.tex;
}
// which rooms are near, and which of their parts show: once a frame (one new room a frame)
function ntSee(ex, ez) {
  if (!NT.on || NT.fr === R3.frame) return NT.near; NT.fr = R3.frame; NT.near = []; const fk = GFX.level === 'low' ? 0.6 : GFX.level === 'mid' ? 0.8 : 1, fast = P.car && Math.abs(P.car.speed || 0) > 170; let made = false;
  for (const o of NT.L) {
    const H = o.H, r = o.r || (o.r = Math.max(H.b.x1 - H.b.x0, H.b.y1 - H.b.y0) / 2), d = Math.max(Math.abs(H.cx - ex) - r, Math.abs(H.cy - ez) - r); o.d = d; if (d > (H.cafe || H.st === 'car' ? 330 : H.store ? 230 : H.bt ? 190 : H.base ? 120 : 85) * fk) continue;
    if (!o.mesh || o.key && o.was !== o.key()) { if ((made || fast && !H.store && !H.cafe) && H !== HOMES.inside) continue; ntBuild(o); made = true; }
    const ins = H === HOMES.inside, open = ins && !nhaCam() && !CUT.on, up = (P.ez || 0) > 15; o.show = [true, !open || up, !open]; NT.near.push(o);
  }
  if (made) {   // rooms far behind give their memory back
    const B = NT.L.filter(o => o.mesh), max = NT.q < 1 ? 9 : 26; if (B.length > max) { let w = null; for (const o of B) if (!NT.near.includes(o) && (!w || o.d > w.d)) w = o; if (w) { ntFree(w); w.mesh = null; } }
  }
  for (const k in NT.m) if (NT.m[k]) { NT.m[k].count = 0; NT.m[k].upF = -1; }
  for (const o of NT.near) o.mesh.forEach((q, i) => { if (o.show[i]) for (const v of q.put) { const m = NT.m[(v.pr ? 'pr:' : '') + v.n]; if (m && m.count < m.max) m.data.set(v.M, m.count++ * 16); } });
  return NT.near;
}
function ntDraw(mir) {
  if (!NT.on || mir >= 1) return; const L = mir ? NT.near : ntSee(R3.eye[0], R3.eye[2]); if (!L.length) return; const nk = R3.night;
  gl.disable(gl.CULL_FACE); useProg(P_LITA); gl.uniform1f(P_LITA.u.uLeaf, 0);
  for (const o of L) if (sphereVisible(o.H.cx, 15, o.H.cy, o.r * 1.5 + 20)) o.mesh.forEach((q, i) => { if (!o.show[i]) return; drawLit(q.m, NT.F); if (q.gl) { NT.G.unlit = 0.92 + nk * 0.35; drawLit(q.gl, NT.G); } if (q.ng) { NT.G.unlit = 0.55 + nk * 1.1; drawLit(q.ng, NT.G); } });
  if (NT.ok || PR.ready) {
    const u = P_LITA.u; useProg(P_LITA); gl.uniform1i(u.uInst, 1); gl.uniform1i(u.uTex, 2); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uDetK, 0); gl.uniform1f(u.uLeaf, 0); gl.activeTexture(gl.TEXTURE0); let t = null;
    for (const k in NT.m) { const m = NT.m[k]; if (!m || !m.count || !(m.pr ? PR.ready : NT.ok)) continue; const x = m.pr ? PR.tex : NT.tex; if (x !== t) { gl.bindTexture(gl.TEXTURE_2D, x); t = x; } instUpload(m); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, m.count); R3.calls++; R3.tris += m.tris * m.count; }
    gl.uniform1i(u.uInst, 0);
  }
  // stains, then glass
  const S = L.filter(o => o.mesh.some((q, i) => o.show[i] && (q.mk || q.kn))); if (S.length) {
    const u = useProg(NT.P).u; gl.enable(gl.BLEND); gl.depthMask(false); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, NTA.tex); gl.uniform1i(u.uMap, 0); gl.uniform3fv(u.uZen, R3.zen); gl.uniform3fv(u.uHor, R3.hor); gl.uniform3fv(u.uSunD, R3.sunDir); gl.uniform3fv(u.uSunC, R3.sunCol);
    for (const k of ['mk', 'kn']) { gl.uniform1i(u.uMode, k === 'mk' ? 0 : 1); if (k === 'mk') gl.blendFunc(gl.DST_COLOR, gl.ZERO); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const o of S) o.mesh.forEach((q, i) => { const m = o.show[i] && q[k]; if (!m) return; gl.uniform1f(u.uIn, o.H === HOMES.inside ? 0.45 : 1); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); R3.calls++; }); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  if (!mir) gnDraw(L);
  gl.enable(gl.CULL_FACE);
}
function ntDepth() { if (!NT.on || GFX.level === 'low') return; for (const o of ntSee(R3.eye[0], R3.eye[2])) if (o.d < 60 || o.H === HOMES.inside) o.mesh.forEach((q, i) => { if (o.show[i] && i !== 2) depthMesh(q.m); }); for (const k in NT.m) if (NT.m[k] && NT.m[k].count) depthInst(NT.m[k]); }
// does the camera at (x, y, z) stand inside a tall piece of furniture?
function ntIn(H, x, y, z) { const L = H.nt && H.nt.wall; if (!L) return false; for (const b of L) if (x > b[0] - 1.3 && x < b[3] + 1.3 && z > b[2] - 1.3 && z < b[5] + 1.3 && y < b[4] + 1 && y > b[1] - 1) return true; return false; }
