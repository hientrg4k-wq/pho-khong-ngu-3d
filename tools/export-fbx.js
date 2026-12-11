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
  await g.browser.close();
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
