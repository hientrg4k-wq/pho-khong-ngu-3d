/* =====================================================================
   The game kept on the device, so that it opens fast the next time.
   GitHub Pages: a service worker (sw.js) keeps the page and all data files;
   the game then opens from the device and even without a network.
   In a frame (the claude.ai link, where a service worker is not allowed): the
   big files that come after the start (BOOT.late) are kept in IndexedDB and
   given to BOOT.more as local addresses; the browser's own cache does the rest.
   A file opened from the disk needs none of this.
   ===================================================================== */
const KHO = { mode: '', n: 0, all: 0, st: '', db: null, reg: null };
const KHO_SW = location.protocol.startsWith('http') && window.self === window.top && 'serviceWorker' in navigator && window.isSecureContext;
const khoSaver = () => { const c = navigator.connection; return !!(c && (c.saveData || c.type === 'cellular')); };
/* ---------- in a frame: IndexedDB ---------- */
const khoReq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function khoDb() { return KHO.db || (KHO.db = new Promise((ok, no) => { const r = indexedDB.open('pkn-kho', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); })); }
const khoDo = async (m, fn) => khoReq(fn((await khoDb()).transaction('f', m).objectStore('f')));
async function khoGet(f) { try { const b = await khoDo('readonly', s => s.get(f)); return b instanceof Blob ? URL.createObjectURL(b) : ''; } catch (e) { return ''; } }
async function khoKeep(f) { try { const r = await fetch(f); if (!r.ok) return; const b = new Blob([await r.blob()], { type: 'text/javascript' }); await khoDo('readwrite', s => s.put(b, f)); khoCount(); } catch (e) { /* full or not allowed: it comes over the network again */ } }
async function khoCount() { try { const k = await khoDo('readonly', s => s.getAllKeys()), L = BOOT.lazy || []; KHO.all = L.length; KHO.n = k.filter(q => L.includes(q)).length; for (const q of k) if (!L.includes(q)) await khoDo('readwrite', s => s.delete(q)); khoShow(); } catch (e) { /* nothing kept */ } }
function khoIdb() { if (KHO.mode === 'idb' || typeof indexedDB === 'undefined') return; KHO.mode = 'idb'; BOOT.kho = khoGet; BOOT.came = khoKeep; khoCount(); }
/* ---------- on a page of our own: the service worker ---------- */
function khoSend(full) { const w = KHO.reg && KHO.reg.active; if (w) { KHO.st = 'dang'; w.postMessage({ t: 'giu', now: BOOT.now, late: full ? BOOT.lazy : [], all: BOOT.lazy }); khoShow(); } }
async function khoSw() {
  KHO.mode = 'sw'; KHO.all = BOOT.now.length + BOOT.lazy.length;
  try {
    navigator.serviceWorker.addEventListener('message', e => { const d = e.data; if (!d || d.t !== 'kho') return; KHO.n = d.n; if (d.end) { KHO.st = ''; if (d.n >= KHO.all && d.neu) toast('Đã lưu game trong máy: lần sau mở nhanh, mất mạng vẫn chơi được', 4); } khoShow(); });
    await navigator.serviceWorker.register('sw.js'); KHO.reg = await navigator.serviceWorker.ready;
    setTimeout(() => khoSend(!khoSaver()), 25000);   // after the start, when the network and the machine are quiet
  } catch (e) { KHO.st = 'loi'; khoIdb(); }
}
/* ---------- what the player sees ---------- */
function khoText() {
  if (KHO.mode === 'sw') return KHO.n >= KHO.all ? 'ĐÃ ĐỦ, CHƠI ĐƯỢC KHI MẤT MẠNG' : KHO.st === 'dang' ? 'ĐANG LƯU ' + KHO.n + '/' + KHO.all : KHO.n ? 'MỘT PHẦN ' + KHO.n + '/' + KHO.all + ' · BẤM ĐỂ LƯU ĐỦ' : 'CHƯA · BẤM ĐỂ LƯU';
  return KHO.mode === 'idb' ? KHO.n >= KHO.all && KHO.all ? 'ĐÃ ĐỦ' : 'MỘT PHẦN ' + KHO.n + '/' + KHO.all + ' · BẤM ĐỂ LƯU ĐỦ' : '';
}
function khoShow() { const b = document.getElementById('pKho'); b.hidden = !KHO.mode; b.textContent = 'LƯU TRONG MÁY: ' + khoText(); }
async function khoFull() {
  if (KHO.n >= KHO.all) { toast('Game đã nằm sẵn trong máy, lần sau mở nhanh'); return; } if (KHO.st === 'dang') return;
  if (KHO.mode === 'sw') khoSend(true); else { KHO.st = 'dang'; for (const f of BOOT.lazy) if (!await khoHas(f)) await khoKeep(f); KHO.st = ''; khoShow(); toast(KHO.n >= KHO.all ? 'Đã lưu xong trong máy' : 'Trình duyệt không cho lưu thêm', 3); }
}
async function khoHas(f) { try { return !!await khoDo('readonly', s => s.getKey(f)); } catch (e) { return false; } }
if (typeof BOOT !== 'undefined' && BOOT.now && location.protocol.startsWith('http')) { if (KHO_SW) khoSw(); else khoIdb(); }
document.getElementById('pKho').addEventListener('click', () => { sfxClick(); khoFull(); });
