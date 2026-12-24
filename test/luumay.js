// The game kept on the device: served like GitHub Pages, visited once, then opened again with the server gone;
// and in a frame (as on claude.ai) the late files come out of IndexedDB.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { checker } = require('./lib.js');
const D = path.join(__dirname, '..', 'dist');
(async () => {
  const { check, done } = checker('luumay'), hits = {}; let up = true;
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]).replace(/^\/game\//, '/'); if (!up) { q.socket.destroy(); return; }
    if (u === '/khung') { r.setHeader('content-type', 'text/html'); return r.end('<iframe id="f" src="/game/index.html" sandbox="allow-scripts allow-same-origin" style="width:800px;height:480px"></iframe>'); }
    const f = path.join(D, u === '/' ? 'index.html' : u); if (!f.startsWith(D) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    hits[u] = (hits[u] || 0) + 1; r.setHeader('content-type', /\.js$/.test(f) ? 'text/javascript' : /\.png$/.test(f) ? 'image/png' : 'text/html; charset=utf-8'); r.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch(), errors = [];
  const ready = p => p.waitForFunction(() => typeof R3 !== 'undefined' && (R3.ready || R3.error), null, { timeout: 90000 });
  try {
    const own = async () => { const c = await b.newContext({ viewport: { width: 800, height: 480 } }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(base + '/game/'); await ready(p);
      await p.waitForFunction(() => KHO.reg, null, { timeout: 30000 }); const some = await p.evaluate(async () => { window.requestAnimationFrame = () => 0; const end = () => new Promise(ok => { const w = () => KHO.st === '' && KHO.off ? ok() : setTimeout(w, 50); setTimeout(ok, 40000); w(); }); khoSend(false); await end(); return { n: KHO.n, all: KHO.all, off: KHO.off, t: khoText() }; });
      await p.evaluate(() => khoSend(true)); await p.waitForFunction(() => KHO.st === '' && KHO.n >= KHO.all, null, { timeout: 60000 }).catch(() => {});
      return { c, p, some, k: await p.evaluate(async () => ({ mode: KHO.mode, n: KHO.n, all: KHO.all, t: khoText(), page: !!await (await caches.open('pkn-kho')).match(new URL('kho/trang', location.href).href) })) }; };
    const fr = async () => { const c = await b.newContext({ viewport: { width: 820, height: 500 } }), p = await c.newPage(); p.on('pageerror', e => errors.push('khung: ' + e.message)); const go = async () => { await p.goto(base + '/khung'); const f = await (await p.$('#f')).contentFrame(); await ready(f); await f.waitForFunction(() => typeof VOX_DATA !== 'undefined', null, { timeout: 30000 }); return f; };
      let f = await go(); await f.waitForFunction(() => khoHas(BOOT.lazy.find(q => q.includes('voice'))), null, { timeout: 40000, polling: 300 }).catch(() => {});   // (written to the device, not only downloaded)
      const k = await f.evaluate(async () => ({ mode: KHO.mode, n: KHO.n, all: KHO.all, giong: await khoHas(BOOT.lazy.find(q => q.includes('voice'))) })), v = Object.keys(hits).find(q => q.includes('voice')), h0 = hits[v]; f = await go(); return { k, again: hits[v] - h0, voice: await f.evaluate(() => Object.keys(VOX_DATA).length), c }; };
    const F = await fr(); check('trong khung: file lớn cất vào máy', F.k.mode === 'idb' && F.k.giong, F.k); check('mở lại không tải lại giọng nói', F.again === 0 && F.voice > 0, { again: F.again, voice: F.voice }); await F.c.close();
    const A = await own(); check('điện thoại dùng 4G: chỉ cất phần đã tải, đã mở được khi mất mạng', A.some.off && A.some.n < A.some.all && /RỒI/.test(A.some.t), A.some); check('trang riêng: cất đủ mọi file và trang', A.k.mode === 'sw' && A.k.n === A.k.all && A.k.page, A.k); await A.p.close(); up = false; srv.closeAllConnections();
    const p = await A.c.newPage(); p.on('pageerror', e => errors.push('mất mạng: ' + e.message)); const t0 = Date.now(); await p.goto(base + '/game/'); await ready(p); await p.waitForFunction(() => typeof VOX_DATA !== 'undefined', null, { timeout: 30000 });
    check('mất mạng vẫn mở và chơi được', await p.evaluate(() => { startGame(true); return G.state === 'play'; }), { giay: ((Date.now() - t0) / 1000).toFixed(1) });
  } catch (e) { check('chạy hết bài', false, e.message.slice(0, 300)); }
  await b.close(); srv.close(); done(errors);
})();
