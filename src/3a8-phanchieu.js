/* ---------- Ảnh toàn cảnh cho phản chiếu (G15 phần 5) ----------
   What car paint, glass and wet streets mirror. CAO and ULTRA render it with a second renderer (3a5-pho.js), which takes a
   second to start and memory of its own. PANO paints a small panorama instead, column by column from the boxes of the houses
   round the camera: walls lit by the sun, windows, shop fronts, trees, and at night the lit windows and street lamps.
   Same layout as the probe: four views of 90° in +X, +Z, -X, -Z order, alpha 0 where the sky shows. `env` in 0-config.js. */
const PANO = { tex: null, w: 0, h: 0, px: null, x: Infinity, z: Infinity, n: -1, t: -10, made: 0, ms: 0 };
const PANO_DIR = [(s) => [1, s], (s) => [-s, 1], (s) => [-1, -s], (s) => [s, -1]];
function panoPaint(cfg, ex, ey, ez) {
  const W = cfg.width, H = cfg.height, N = R3.night, T = PANO;
  if (T.w !== W || T.h !== H) { T.w = W; T.h = H; T.px = new Uint8Array(W * H * 4); T.top = new Float32Array(W); T.rgb = new Map(); }
  const D = T.px, top = T.top, V = W / 4, sky = R3.sky, sun = R3.sunCol, sd = R3.sunDir, fog = R3.fogCol, f0 = R3.fog[0] * 0.35, f1 = R3.fog[1] * 0.8, day = 1 - N;
  const road = [0.2, 0.2, 0.205].map((c, i) => c * (sky[i] * 0.8 + sun[i] * 0.5 * day) + N * [0.13, 0.1, 0.06][i]);
  D.fill(0); top.fill(0);
  const put = (o, r, g, b, a) => { D[o] = r > 1 ? 255 : r * 255; D[o + 1] = g > 1 ? 255 : g * 255; D[o + 2] = b > 1 ? 255 : b * 255; D[o + 3] = a; };
  const row = (Y, t) => ((Y - ey) / t * 0.5 + 0.5) * H;
  // the street below the horizon
  for (let c = 0; c < W; c++) { const h = top[c] = Math.floor(H / 2); for (let j = 0; j < h; j++) put((j * W + c) * 4, road[0], road[1], road[2], 255); }
  // a mirrored colour is paler than the thing itself: `mute` of the way to grey, or paint shows coloured stripes
  const wall = c => { let v = T.rgb.get(c); if (!v) { const q = rgb01(c), y = q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11; T.rgb.set(c, v = q.map(k => lerp(k, y, cfg.mute))); } return v; };
  // near to far: a column only takes what stands above the things already in it
  for (const b of cityBlocks(T, ex, ez)) {
    const bx = b.x - ex, bz = b.z - ez, r = b.tree ? b.r : Math.hypot(b.w, b.d) / 2, dist = Math.hypot(bx, bz) || 1; if (dist > cfg.range + r) continue;
    const fg = clamp((dist - f0) / (f1 - f0), 0, 1), base = b.tree ? [0.17, 0.3, 0.12] : wall(b.color);
    for (let v = 0; v < 4; v++) {
      const [fx, fz] = PANO_DIR[v](0), [rx, rz] = PANO_DIR[v](1).map((q, i) => q - [fx, fz][i]), along = bx * fx + bz * fz, across = bx * rx + bz * rz;
      if (along < -r) continue; const m = Math.max(along - r, 3), lo = clamp((across - r) / (across - r < 0 ? m : along + r), -1, 1), hi = clamp((across + r) / (across + r > 0 ? m : along + r), -1, 1);
      const c0 = Math.floor((lo * 0.5 + 0.5) * V), c1 = Math.min(V - 1, Math.ceil((hi * 0.5 + 0.5) * V));
      for (let c = c0; c <= c1; c++) {
        const s = (c + 0.5) / V * 2 - 1, dx = fx + rx * s, dz = fz + rz * s, col = v * V + c; let t, nx = 0, nz = 0, u;
        if (b.tree) { const q = (across - s * along) / Math.sqrt(1 + s * s), k = 1 - q * q / (r * r); if (k <= 0 || along < 4) continue; t = along; u = Math.sqrt(k); }
        else {   // where the ray of this column enters the box
          const x0 = (bx - b.w / 2) / dx, x1 = (bx + b.w / 2) / dx, z0 = (bz - b.d / 2) / dz, z1 = (bz + b.d / 2) / dz, tx = Math.min(x0, x1), tz = Math.min(z0, z1); t = Math.max(tx, tz);
          if (!(t > 0.5) || t > Math.min(Math.max(x0, x1), Math.max(z0, z1))) continue;
          if (tx > tz) { nx = -Math.sign(dx); u = dz * t + ez; } else { nz = -Math.sign(dz); u = dx * t + ex; }
        }
        const j0 = Math.max(top[col], b.tree ? Math.floor(row(b.h * 0.62 - b.h * 0.3 * u, t)) : 0), j1 = Math.min(H, Math.ceil(row(b.tree ? b.h * 0.62 + b.h * 0.38 * u : b.h, t))); if (j1 <= j0) continue;
        const lit = b.tree ? 0.55 : Math.max(0, nx * sd[0] + nz * sd[2]) * 0.9, L = [0, 1, 2].map(i => sky[i] * 0.72 + sun[i] * lit * (day + 0.3 * N));
        for (let j = Math.floor(j0); j < j1; j++) {
          const Y = ((j + 0.5) / H * 2 - 1) * t + ey, o = (j * W + col) * 4; let R = base[0] * L[0], g = base[1] * L[1], B = base[2] * L[2];
          if (b.tree) { const k = 0.7 + 0.5 * (Y / b.h); R *= k; g *= k; B *= k; }
          else if (dist < 520) {
            const fy = Y / 33, i = Math.floor(fy), k = Math.floor(u / 26), w = fy - i, q = u / 26 - k, id = ((k * 73 + i * 151 + (b.x | 0) * 7) % 97 + 97) % 97 / 97;
            if (i === 0) { const sg = w > 0.72 && b.sign ? wall(b.sign) : null, e = N * 0.95; if (sg) { R = sg[0] * (L[0] * 0.8 + e); g = sg[1] * (L[1] * 0.8 + e); B = sg[2] * (L[2] * 0.8 + e); } else if (w < 0.72 && q > 0.08 && q < 0.92) { R = 0.16 + N * 0.62 * id; g = 0.18 + N * 0.5 * id; B = 0.2 + N * 0.33 * id; } }
            else if (w > 0.28 && w < 0.78 && q > 0.2 && q < 0.8) { const on = N * (id > 0.52 ? 1 : 0.05); R = sky[0] * 0.24 * day + 0.03 + on * 0.95; g = sky[1] * 0.28 * day + 0.035 + on * 0.72; B = sky[2] * 0.33 * day + 0.05 + on * 0.4; }
          }
          put(o, R + (fog[0] - R) * fg, g + (fog[1] - g) * fg, B + (fog[2] - B) * fg, 255);
        }
        if (!b.tree) top[col] = Math.max(top[col], j1);
      }
    }
  }
  // lamps at night: small and bright, with a glow round them
  if (N > 0.2 && LAMPMAP.grid) {
    const a = v => Math.floor(v / LAMP_CELL), R = 420;
    for (let i = a(ex - R); i <= a(ex + R); i++) for (let j = a(ez - R); j <= a(ez + R); j++) for (const h of LAMPMAP.grid.get(i * 4096 + j) || []) {
      const x = h.x - ex, z = h.z - ez, d = Math.max(Math.abs(x), Math.abs(z)); if (d < 14 || d > R) continue;
      const v = Math.abs(x) > Math.abs(z) ? x > 0 ? 0 : 2 : z > 0 ? 1 : 3, [fx, fz] = PANO_DIR[v](0), [gx, gz] = PANO_DIR[v](1), s = (x * (gx - fx) + z * (gz - fz)) / d, c = Math.round(v * V + (s * 0.5 + 0.5) * V), J = Math.round(row(h.y, d)), g = d < 190 ? 2 : 1, k = N * (1 - d / R * 0.6);
      for (let q = -g; q <= g; q++) for (let p = -g; p <= g; p++) { const X = c + p, Y = J + q; if (X < v * V || X >= (v + 1) * V || Y < 0 || Y >= H) continue; const o = (Y * W + X) * 4, w = k * (p || q ? 0.55 / (p * p + q * q) : 1); D[o] = Math.min(255, D[o] + 255 * w); D[o + 1] = Math.min(255, D[o + 1] + 205 * w); D[o + 2] = Math.min(255, D[o + 2] + 135 * w); D[o + 3] = Math.max(D[o + 3], Math.min(255, 300 * w)); }
    }
  }
}
// once a frame: a new picture when the camera has gone some metres or the light has changed, never more often than `every`
function panoTick() {
  const cfg = gfx().env, T = PANO;
  if (!cfg || !FX.on || CV.in || cityEnvWanted()) { if (T.tex) { gl.deleteTexture(T.tex); T.tex = null; T.x = Infinity; } return; }
  const x = R3.eye[0], z = R3.eye[2], n = R3.night + R3.sunCol[0] * 0.2;
  if (R3.time - T.t < cfg.every / eased('env') || (T.tex && dist2(x, z, T.x, T.z) < cfg.step * cfg.step && Math.abs(n - T.n) < 0.04)) return;
  const q = performance.now(); if (N0LAMP()) lampGrid();
  panoPaint(cfg, x, clamp(R3.eye[1], 12, 32), z);
  gl.activeTexture(gl.TEXTURE15);
  if (!T.tex) { T.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, T.w, T.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, T.px); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  T.x = x; T.z = z; T.n = n; T.t = R3.time; T.made++; T.ms = performance.now() - q;
}
const N0LAMP = () => LAMPMAP.count !== LAMPHALO.length;
