// The game kept on the device (GitHub Pages; see src/6g3-luumay.js). Data files carry a hash of their content in the
// name, so a kept one is always right. The page itself is asked from the network first; the kept page is used when there is
// no network or it is very slow, and is only replaced once every file it needs is here too.
const C = 'pkn-kho', NEW = 'moi', PAGE = 'trang';
const key = k => new URL(k, self.registration.scope + 'kho/').href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function data(req) {
  const c = await caches.open(C), hit = await c.match(req.url); if (hit) return hit;
  const r = await fetch(req); if (r.ok && r.status === 200) c.put(req.url, r.clone()).catch(() => {}); return r;
}
async function page(e) {
  const c = await caches.open(C), old = await c.match(key(PAGE)), home = self.registration.scope;
  const net = fetch(home, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(key(NEW), r.clone()).catch(() => {}); return r; });
  if (!old) return net;
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(ok => setTimeout(() => ok(null), 4000)), r = await Promise.race([net.catch(() => null), slow]);
  return r && r.ok ? r : old;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), S = new URL(self.registration.scope); if (e.request.method !== 'GET' || u.origin !== S.origin || !u.pathname.startsWith(S.pathname)) return;
  const p = u.pathname.slice(S.pathname.length);
  if (p.startsWith('data/') || p === 'icon.png') e.respondWith(data(e.request)); else if (e.request.mode === 'navigate' && (p === '' || p === 'index.html')) e.respondWith(page(e));
});
async function keep(m, from) {
  const c = await caches.open(C), all = [...m.now, ...m.late], have = new Set((await c.keys()).map(q => q.url)), url = f => new URL(f, self.registration.scope).href; let neu = false, off = !!await c.match(key(PAGE));   // off: opens without a network
  const n = () => [...m.now, ...m.all].filter(f => have.has(url(f))).length, tell = end => from && from.postMessage({ t: 'kho', n: n(), end, neu, off: off && m.now.every(f => have.has(url(f))) });
  tell(false);
  for (const f of all) if (!have.has(url(f))) { try { const r = await fetch(url(f)); if (r.ok) { await c.put(url(f), r); have.add(url(f)); neu = true; } } catch (e) { /* later */ } tell(false); }
  // the page that goes with these files
  if (m.now.every(f => have.has(url(f)))) {
    let r = await c.match(key(NEW)); const fits = async q => { const t = await q.clone().text(); return m.now.every(f => t.includes(f)); };
    if (!r || !await fits(r)) { try { r = await fetch(self.registration.scope, { cache: 'no-cache' }); } catch (e) { r = null; } }
    if (r && r.ok && await fits(r)) { await c.put(key(PAGE), r.clone()); off = true; const good = new Set([...m.now, ...m.all].map(url)); for (const q of await c.keys()) if (q.url.includes('/data/') && !good.has(q.url)) await c.delete(q); }
  }
  tell(true);
}
self.addEventListener('message', e => { const m = e.data; if (m && m.t === 'giu' && Array.isArray(m.now) && Array.isArray(m.late) && Array.isArray(m.all)) e.waitUntil(keep(m, e.source)); });
