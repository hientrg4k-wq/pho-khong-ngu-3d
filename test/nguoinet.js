// Sharp people: heads and hands from pictures of their own, cloth weaves, glasses/masks/caps made to fit each head
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('nguoinet'), g = await openGame({ width: 640, height: 360 }), p = g.page;
  await p.waitForFunction(() => RP3.ready && RP3.head.ok, null, { timeout: 30000 });
  const r = await p.evaluate(() => {
    const o = { mat: [], uv: true, lod: [], bt: [] };
    RPD.m.forEach((m, mi) => {
      const V = b64Arr(m.v, Uint8Array), D = new DataView(V.buffer), n = [0, 0, 0, 0, 0]; o.stride = (o.stride === undefined || o.stride) && V.length === m.nv * 28;
      for (let i = 0; i < m.nv; i++) { const k = V[i * 28 + 11]; n[k]++; if (k && k < 4) { const u = D.getUint16(i * 28 + 24, true) / 65535 * 4, v = D.getUint16(i * 28 + 26, true) / 65535 * 2; if (Math.floor(u) !== mi % 4 || Math.floor(v) !== mi >> 2) o.uv = false; } }
      o.mat.push(n); o.lod.push(RP3.B[mi].lod.map(l => l[1] / 3)); o.bt.push(m.bt);
    });
    // fitted things: the glasses in front of the eyes, the mask over nose and mouth, the cap above the brow, on every head
    o.fit = RPD.m.map((m, mi) => { const h = PK_HD[m.name], b = k => { const s = pkFit(mi, k).src; return [s.min, s.max]; }, G = b('kGlass'), M = b('kMask'), C = b('kCap'), H = b('kPhones'); return [m.name, G[0][1] < h[0] && G[1][1] > h[0] && G[1][0] > h[3], M[0][1] < h[1] - 0.3 && M[1][1] < h[0] + 0.05 && M[1][0] > h[3], C[0][1] > h[0] - 0.05 && C[1][1] > h[0] + 0.9 && C[1][0] > 1.5 && H[1][2] > 0.85 && H[1][2] < 1.6 && H[0][2] < -0.85]; });
    o.same = pkFit(0, 'kCap') === pkFit(0, 'kCap');
    return o;
  });
  c.check('mỗi người có mặt, tóc, tay trong tập ảnh nét riêng', r.stride && r.uv && r.mat.every(n => n[1] > 500 && n[3] > 100 && n[0] > 500), r.mat);
  c.check('bốn mức chi tiết: gần 9000 tam giác, xa còn khoảng 400', r.lod.every(l => l.length === 4 && l[0] > 8000 && l[3] < 450), r.lod);
  c.check('kính, khẩu trang, mũ khớp từng khuôn đầu', r.fit.every(f => f[1] && f[2] && f[3]) && r.same, r.fit);
  const d = await p.evaluate(async () => {
    G.state = 'play'; const err = gl.getError(), out = {}; const dr = n => { for (let i = 0; i < n; i++) render(); };
    P.look.pk = null; CAM.locked = true; updateCamera = () => {}; peds.length = 0;
    for (let i = 0; i < 4; i++) { const q = spawnPedFree(P.x + 14 + i * 9, P.y); q.look = Object.assign({}, q.look, { rp: undefined, rpn: ['lan', 'eric', 'nathan', 'sophia'][i], pk: { h: [[['kGlass', 'kMask', 'kCap', 'shades'][i], [1, 1, 1]]], b: ['kPack', [0.2, 0.3, 0.4]], n: null } }); q.state = 'xx'; }
    CAM.eye = [P.x + 14, 15, P.y + 12]; CAM.tgt = [P.x + 14, 14, P.y]; const lv = {};
    for (const l of ['low', 'mid', 'high']) { GFX.pick = GFX.level = l; dr(2); lv[l] = gl.getError(); out[l] = RP3.B.map(M => M.rows.map(q => q.length)).reduce((a, m) => a.map((v, i) => v + m[i]), [0, 0, 0, 0]); }
    return { err, lv, out };
  });
  c.check('vẽ không lỗi ở cả ba mức đồ họa, người sát máy quay dùng lưới nét nhất', Object.values(d.lv).every(e => e === 0) && d.out.high[0] + d.out.high[1] > 0, d);
  // CAO: the clothes at twice the size arrive after the game has started
  await p.waitForFunction(() => { render(); return typeof RPHD !== 'undefined' && Object.keys(RP3.hd).filter(k => RP3.hd[k].ok).length === Object.keys(RPHD).length; }, null, { timeout: 30000, polling: 300 });
  c.check('mức CAO nạp thêm ảnh quần áo nét gấp đôi', await p.evaluate(() => RPD.m.every(m => RP3.hd[m.bt] && RP3.hd[m.bt].ok) && gl.getError() === 0));
  c.done(g.errors); await g.browser.close();
})();
