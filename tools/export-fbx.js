// Exports the models made from the user's pictures as FBX files, one per model, into
// assets/fbx/. Builds dist/index.html first if needed, then reads the meshes straight out of
// the game (the same builders the game draws with), so the files match the game 1:1.
//   node tools/export-fbx.js            (needs Playwright, like the tests)
'use strict';
const fs = require('fs'), path = require('path');
const { openGame } = require('../test/lib');
const { writeFBX, gameToMesh } = require('./fbx-writer');
const OUT = path.join(__dirname, '..', 'assets', 'fbx');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const g = await openGame({ width: 320, height: 200 });
  const data = await g.page.evaluate(() => {
    const geo = gm => ({ P: Array.from(gm.P.subarray(0, gm.vc * 3)), N: Array.from(gm.N.subarray(0, gm.vc * 4)), C: Array.from(gm.C.subarray(0, gm.vc * 4)), I: Array.from(gm.I.subarray(0, gm.ic)), ic: gm.ic });
    const C = { glass: rgb01('#1d2833'), tire: rgb01('#141414'), hub: rgb01('#8d9096'), trim: rgb01('#2a2c30') };
    const B = vehicleBuilders(C), out = [];
    for (const [key, file] of PICTURE_MODELS) {
      WHL = []; const m = B[key](), wl = WHL; WHL = null;
      let wheel = null;
      if (wl.length) { const W = new Geo(); if (m.wheel) m.wheel(W); else wheel2(W, 0, 0, 0, wl[0].r, wl[0].w, 14, C.tire, C.hub); wheel = geo(W); }
      out.push({ key, file, paint: rgb01(MODEL_COLOR[key] || '#ffffff'), glass: C.glass.map(x => Math.floor(x * 255)), P: geo(m.P), T: geo(m.T), LF: geo(m.LF), LR: geo(m.LR), wl, wheel });
    }
    return out;
  });
  // people: the outfits (FITS) drawn by person() itself, standing, facing +X in the game (+Z in
  // the file). Every part the game would draw is caught as it is pushed (instPushM), moved by its
  // matrix and kept in its colour, so the file is the very figure the game shows.
  const people = await g.page.evaluate(() => {
    const out = [], hex = c => c.map(x => Math.round(x * 255));
    for (const key of FIT_KEYS) {
      const look = fitLook(key), F = FITS[key], parts = [], keep = instPushM;
      const named = [['da', rgb01(look.skin)], ['ao', rgb01(look.shirt)], ['quan', rgb01(look.pants)], ['toc', rgb01(look.hair)]];
      if (F.jacket) named.push(['ao_khoac', rgb01(F.jacket)]);
      for (const k of ['shoe', 'boots', 'heels']) if (F[k]) named.push(['giay', rgb01(F[k])]);
      if (F.sock) named.push(['tat', rgb01(F.sock)]);
      instPushM = (m, M, r, gg, b) => {
        const src = m.src; if (!src) return;
        const P = [], N = [];
        for (let k = 0; k < src.vc; k++) {
          const x = src.P[k * 3], y = src.P[k * 3 + 1], z = src.P[k * 3 + 2];
          P.push(M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]);
          const nx = src.N[k * 4], ny = src.N[k * 4 + 1], nz = src.N[k * 4 + 2];
          N.push(M[0] * nx + M[1] * ny + M[2] * nz, M[4] * nx + M[5] * ny + M[6] * nz, M[8] * nx + M[9] * ny + M[10] * nz, 0);
        }
        const col = [r, gg, b], hit = named.find(n => Math.abs(n[1][0] - r) + Math.abs(n[1][1] - gg) + Math.abs(n[1][2] - b) < 0.01);
        parts.push({ P, N, C: Array.from(src.C.subarray(0, src.vc * 4)), I: Array.from(src.I.subarray(0, src.ic)), ic: src.ic, tint: col, kind: hit ? hit[0] : 'chi_tiet', bakedDetail: true });
      };
      try { person(look, 0, 0, 0, 'walk', 0, false, { emo: 'calm' }); } finally { instPushM = keep; }
      for (const k in PM) { if (PM[k] && PM[k].count !== undefined) PM[k].count = 0; } for (const k in PM.face) PM.face[k].count = 0;
      out.push({ key, file: 'nhan_vat_' + key, parts });
    }
    return out;
  });
  await g.browser.close();
  for (const d of people) {
    // normals came out as floats: scale them to the writer's Int8 range
    for (const p of d.parts) { for (let k = 0; k < p.N.length; k += 4) { const l = Math.hypot(p.N[k], p.N[k + 1], p.N[k + 2]) || 1; p.N[k] = p.N[k] / l * 127; p.N[k + 1] = p.N[k + 1] / l * 127; p.N[k + 2] = p.N[k + 2] / l * 127; } }
    const body = gameToMesh(d.parts);
    const buf = writeFBX(d.file, [{ name: d.file, parent: -1, pos: [0, 0, 0], mesh: body.mesh, mats: body.mats }]), f = path.join(OUT, d.file + '.fbx');
    fs.writeFileSync(f, buf);
    const v = body.mesh.v, ext = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let k = a; k < v.length; k += 3) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); } return Math.round(hi - lo); });
    console.log(d.file + '.fbx', (buf.length / 1024).toFixed(0) + ' KB', 'rộng×cao×dày (cm):', ext.join(' × '), 'vật liệu:', body.mats.map(m => m.name).join(' '));
  }
  const names = { FL: 'banh_truoc_trai', FR: 'banh_truoc_phai', RL: 'banh_sau_trai', RR: 'banh_sau_phai' };
  for (const d of data) {
    const body = gameToMesh([{ ...d.P, tint: d.paint, kind: 'son' }, { ...d.T, kind: 'chi_tiet' }, { ...d.LF, kind: 'den_truoc' }, { ...d.LR, kind: 'den_sau' }], d.glass);
    const objs = [{ name: d.file + '_than', parent: -1, pos: [0, 0, 0], mesh: body.mesh, mats: body.mats }];
    for (const w of d.wl) {
      // each wheel is its own object, its pivot on the axle, so it can spin and steer
      const wm = gameToMesh([{ ...d.wheel, kind: 'banh' }]);
      const side = w.z < 0 ? 'L' : 'R', end = w.x > 0 ? 'F' : 'R';
      objs.push({ name: d.file + '_' + names[end + side], parent: -1, pos: [-w.z * 10, w.y * 10, w.x * 10], mesh: wm.mesh, mats: wm.mats });
    }
    const buf = writeFBX(d.file, objs), f = path.join(OUT, d.file + '.fbx');
    fs.writeFileSync(f, buf);
    const v = body.mesh.v, ext = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let k = a; k < v.length; k += 3) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); } return Math.round(hi - lo); });
    console.log(d.file + '.fbx', (buf.length / 1024).toFixed(0) + ' KB', 'rộng×cao×dài (cm):', ext.join(' × '), 'vật liệu:', body.mats.length);
  }
})().catch(e => { console.error(e); process.exit(1); });
