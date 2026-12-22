// Houses drawn from one stored model each, their photo materials, and the scanned things on the street (3n-kitmesh.js, 3y-props.js).
const { openGame, checker } = require('./lib');
(async () => {
  const { browser, page, errors } = await openGame(), t = checker('Nhà cửa, đồ vật ngoài phố');
  const r = await page.evaluate(() => {
    const o = {}, names = Object.keys(KH.by);
    o.n = KH.n; o.models = names.length; o.ready = names.every(n => KH.by[n].m && KH.by[n].f && KH.by[n].f.n < KH.by[n].m.n + 1);
    o.stood = KH.all.every(h => Math.abs(h.M[7] + h.D.mn[1] * h.sY - (h.o.y || 0)) < 0.01 && h.top > 10 && h.M.every(Number.isFinite));
    // every material number has a picture or is one of the plain ones
    o.mats = KIT.mats.every(m => { const k = khMat(m[0]); return (k > 0 && k <= DET_MATS.length) || (k >= 17 && k <= 20); });
    const g = khGeo('vn_7'), ms = new Set(); for (let v = 0; v < g.vc; v++) ms.add(g.C[v * 4 + 3] & 63); o.vn7 = [...ms].sort((a, b) => a - b).join(',');
    o.props = PR.n; o.kinds = Object.keys(PR.by).length; o.road = 0;
    for (const k of ['bin', 'bag', 'cab', 'cabB', 'hydrant', 'planter']) for (const h of (PR.by[k] || { list: [] }).list) if (PV.asphalt(h.x, h.z)) o.road++;
    // a house in the city: drawn when looked at, not when it is behind the camera; far ones as light copies
    const h = KH.all.find(q => q.o.vn && q.x > 600 && q.x < SPAN - 600 && q.z > 600 && q.z < SPAN - 600);
    const look = s => { P.x = h.x + h.f[0] * 190; P.y = h.z + h.f[1] * 190; CAM.yaw = P.a = Math.atan2(-h.f[1] * s, -h.f[0] * s); CAM.pitch = 0.05; CAM.userT = 0; updateCamera(1); render(); return khSee(h); };
    G.clockLock = 600; o.front = look(1); o.near = Object.values(KH.by).reduce((s, B) => s + B.m.count, 0); o.far = Object.values(KH.by).reduce((s, B) => s + B.f.count, 0); o.gl = gl.getError();
    o.back = look(-1);
    G.clockLock = 21 * 60; for (let i = 0; i < 5; i++) update(1 / 60, 1 / 60); look(1); o.gl2 = gl.getError();
    for (const lv of ['low', 'high']) { GFX.level = lv; look(1); } o.gl3 = gl.getError(); GFX.level = 'mid';
    KIT_ON = false; o.off = kitBuilding({ x0: 0, x1: 9, y0: 0, y1: 9 }, null, 9); KIT_ON = true;
    return o;
  });
  t.check('hơn 1000 căn nhà, dưới 60 mẫu lưu trong máy', r.n > 1000 && r.models < 60 && r.ready, r.n + ' nhà / ' + r.models + ' mẫu');
  t.check('nhà đứng trên mặt đất, cao hợp lệ', r.stood);
  t.check('mọi vật liệu của mẫu nhà có chất liệu', r.mats);
  t.check('nhà ống có tường, kính, cửa cuốn', /(^|,)6,.*11,.*17/.test(r.vn7), r.vn7);
  t.check('có đồ vật ngoài phố, không món nào nằm giữa đường', r.props > 1500 && r.kinds >= 12 && r.road === 0, `${r.props} món / ${r.kinds} loại / ${r.road} giữa đường`);
  t.check('nhìn thì vẽ, quay lưng thì không', r.front && !r.back);
  t.check('nhà gần vẽ đủ, nhà xa vẽ nhẹ', r.near > 0 && r.far > 0, r.near + ' gần / ' + r.far + ' xa');
  t.check('không lỗi WebGL ngày, đêm, đồ họa THẤP và CAO', !r.gl && !r.gl2 && !r.gl3, [r.gl, r.gl2, r.gl3].join());
  t.check('tắt mẫu nhà vẫn có đường lui', r.off === 0);
  await browser.close(); t.done(errors);
})();
