/* =====================================================================
   Carrying a save from one device (or one of the two play links) to another.
   The progress is packed into a code, PKN1.<deflated JSON>.<check>, that is
   copied, shared, kept as a small file or put after '#luu=' in a link (that
   part of an address never leaves the browser). On the other side the code is
   read, both saves are shown side by side, and the player takes the new one or
   merges the two (xfMerge: the further one leads, the other adds what it has
   more of; doing it twice changes nothing). The save that was there before is
   kept in XF_BAK, one tap brings it back.
   A code may come from anybody: xfClean cuts it down to plain data, and every
   part goes through the same xxRestore checks as a save of our own.
   ===================================================================== */
const XF_BAK = 'pkn-bak', XF_URL = 'https://hientrg4k-wq.github.io/pho-khong-ngu-3d/', XF_MAX = 3e6;
const XF = { from: 'pause', got: null, busy: false };
const xfGet = k => { try { return gameProgress.getItem(k); } catch (e) { return null; } }, xfJ = k => { try { return JSON.parse(xfGet(k) || 'null'); } catch (e) { return null; } };
/* ---------- packing ---------- */
// everything that makes up the progress of this device
function xfLocal() { const s = loadSave(); return s && { v: 1, t: +xfGet('pkn-luc') || 0, s, st: STORY.done, sf: STORY.f, race: xfRace(), kara: xfJ('pkn-kara'), zb: xfJ('pkn-zbest') }; }
// the lap records without the recorded ghost cars (long, and only for show)
function xfRace() { const r = xfJ('pkn-race'); if (!r || !Array.isArray(r.best)) return null; return { v: 2, next: r.next | 0, best: r.best.map(b => b && { t: b.t, g: [], s: b.s }) }; }
const xfSum = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
async function xfPipe(bytes, S, max) {
  const r = new Blob([bytes]).stream().pipeThrough(S).getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel(); throw new Error('quá lớn'); } out.push(value); }
  return new Uint8Array(await new Blob(out).arrayBuffer());
}
async function xfPack(o) {
  let b = new TextEncoder().encode(JSON.stringify(o)), k = 'PKN0';
  if (typeof CompressionStream !== 'undefined') try { b = await xfPipe(b, new CompressionStream('deflate-raw'), XF_MAX); k = 'PKN1'; } catch (e) { /* an older browser: plain */ }
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  const t = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return k + '.' + t + '.' + xfSum(t);
}
// plain data only: no markup in words, nothing too deep, long or strangely named
function xfClean(v, d = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'string') return v.slice(0, 7000).replace(/[<>&"`]/g, ''); if (typeof v === 'boolean') return v; if (!v || typeof v !== 'object' || d > 9) return null;
  if (Array.isArray(v)) return v.slice(0, 7000).map(q => xfClean(q, d + 1));
  const o = {}; for (const k of Object.keys(v).slice(0, 400)) if (/^[\w-]{1,40}$/.test(k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = xfClean(v[k], d + 1); return o;
}
// the code out of whatever was pasted (a whole message or link, broken into lines)
async function xfRead(text) {
  const m = /PKN([01])\.([\w-]+)\.([a-z0-9]+)/.exec(String(text || '').slice(0, 2 * XF_MAX).replace(/\s+/g, '')); if (!m) throw new Error('Không thấy mã bản lưu nào ở đây');
  if (!m[3].startsWith(xfSum(m[2]))) throw new Error('Mã bị thiếu hoặc sai mất một đoạn, hãy sao chép lại cả mã');
  let o; try { const s = atob(m[2].replace(/-/g, '+').replace(/_/g, '/')); let b = Uint8Array.from(s, c => c.charCodeAt(0)); if (m[1] === '1') b = await xfPipe(b, new DecompressionStream('deflate-raw'), XF_MAX); o = xfClean(JSON.parse(new TextDecoder().decode(b))); } catch (e) { throw new Error('Trình duyệt này không mở được mã'); }
  if (!o || !o.s || typeof o.s.money !== 'number') throw new Error('Mã này không phải bản lưu của game'); if (!Array.isArray(o.s.lixi)) o.s.lixi = [];
  o.st = clamp(Math.floor(+o.st || 0), 0, STORY_N); return o;
}
/* ---------- merging ---------- */
const XF_SET = ['lixi', 'bo.g', 'bt.o', 'km.s', 'ru.s', 'gho.g', 'ao.own', 'tv.s', 'tv.r', 'tv.q', 'ph.s'], XF_LEAD = ['tg', 'cn.f', 'ph.m', 'bg', 'dp', 'tc', 'kt', 'dl', 'ao.on', 'ht.pin', 'ht.md', 'ht.th', 'ht.sg', 'kq.d', 'lh.d', 'lh.v', 'tut', 'pos', 'meta'], XF_LOW = ['bt.bi'], XF_BIT = ['tr.d', 'tr.s'];
function xfMix(a, b, p) {
  if (a === undefined || a === null) return b === undefined ? null : b; if (b === undefined || b === null || XF_LEAD.includes(p)) return a;
  if (p === 'ht.debt') return Math.min(+a, +b); if (XF_BIT.includes(p)) return a | b; if (XF_LOW.includes(p)) return !a ? b : !b ? a : Math.min(a, b);
  if (p === 'sk') return (+b.xp || 0) > (+a.xp || 0) ? b : a;              // level and the skills bought with it go together
  if (p === 'nn') return a.on || !b.on ? a : b; if (p === 'team') return a.length ? a : b;
  if (p === 'gang') { const q = (a.g >= 0 || a.g === 'own' || a.own) || !(b.g >= 0 || b.g === 'own' || b.own) ? a : b, r = Object.assign({}, q); for (const k of ['rep', 'bj', 'ttn']) r[k] = Math.max(+a[k] || 0, +b[k] || 0); r.tt = !!(a.tt || b.tt); r.ttf = !!(a.ttf || b.ttf); return r; }
  // Giữ nguyên sổ của chuyến đã tiến xa hơn. Ghép từng trường có thể làm sống lại đơn đã bán.
  if (p === 'city.market') {
    const total = q => (+q.earned || 0) + (+q.spent || 0);
    if (total(a) !== total(b)) return total(b) > total(a) ? b : a;
    if (!!a.order?.carried !== !!b.order?.carried) return b.order?.carried ? b : a;
    return a.order && b.order && b.order.left < a.order.left ? b : a;
  }
  // Mỗi hàng là ký ức của một người, vị trí của hàng thay đổi theo người đã gặp.
  if (p === 'city.people' && Array.isArray(a) && Array.isArray(b)) {
    const known = new Set(a.map(q => q?.[0]));
    return a.concat(b.filter(q => Array.isArray(q) && !known.has(q[0])));
  }
  if (p === 'gar') { const id = q => q ? q.type + '|' + q.model : '', have = new Set(a.map(id)); return a.concat(b.filter(q => !have.has(id(q)))); }
  if (p === 'weap') { const A = Object.assign({}, a.a), B = b.a || {}; for (const k in B) A[k] = A[k] === -1 || B[k] === -1 ? -1 : Math.max(A[k] || 0, B[k]); return { w: a.w, a: A, armor: Math.max(+a.armor || 0, +b.armor || 0) }; }
  if (XF_SET.includes(p)) return [...new Set([...a, ...b])];
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b); if (typeof a === 'boolean' || typeof b === 'boolean') return !!(a || b);
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length ? a.map((q, i) => xfMix(q, b[i], p + '.' + i)) : a;
  if (typeof a === 'object' && typeof b === 'object') { const r = Object.assign({}, a); for (const k in b) r[k] = xfMix(a[k], b[k], (p ? p + '.' : '') + k); return r; }
  return a || b;
}
const xfFar = o => o.st * 4000 + (o.s.sk ? +o.s.sk.xp || 0 : 0) + (o.s.done || 0) * 20;
function xfMerge(x, y) {
  const [a, b] = xfFar(y) > xfFar(x) ? [y, x] : [x, y], r = { v: 1, t: Date.now(), s: xfMix(a.s, b.s, ''), st: Math.max(a.st, b.st), sf: (a.st >= b.st ? a.sf : b.sf) || {} };
  const R = [a.race, b.race].filter(q => q && Array.isArray(q.best)), n = Math.max(0, ...R.map(q => q.best.length)); if (R.length) r.race = { v: 2, next: Math.max(...R.map(q => q.next | 0)), best: Array.from({ length: n }, (_, i) => R.map(q => q.best[i]).filter(q => q && q.t > 0).sort((p, q) => p.t - q.t)[0] || null) };
  r.kara = xfMix(a.kara, b.kara, ''); r.zb = [a.zb, b.zb].filter(q => q && q.score > 0).sort((p, q) => q.score - p.score)[0] || null; return r;
}
/* ---------- putting a save in place ---------- */
function xfApply(o, noBak) {
  if (BEN_DEMO) return false;
  try {
    const old = xfLocal(); if (old && !noBak) gameProgress.setItem(XF_BAK, JSON.stringify(old));
    gameProgress.setItem(SAVE_KEY, JSON.stringify(o.s)); gameProgress.setItem('pkn-md', '1'); gameProgress.setItem('pkn-luc', String(o.t || Date.now()));
  } catch (e) { toast('Không ghi được (trình duyệt chặn bộ nhớ)'); return false; }
  STORY.done = clamp(o.st | 0, 0, STORY_N); if (o.sf && typeof o.sf === 'object') for (const k in STORY.f) if (o.sf[k] !== undefined && typeof o.sf[k] === typeof STORY.f[k]) STORY.f[k] = o.sf[k]; storySave();
  if (o.race && Array.isArray(o.race.best)) { RACE.next = Math.max(0, o.race.next | 0); const mine = RACE.best; RACE.best = o.race.best.map((q, i) => !q || !(q.t > 0) ? null : mine[i] && mine[i].t === q.t ? mine[i] : { t: q.t, g: [], s: Array.isArray(q.s) ? q.s : [] }); raceSave(); }
  if (o.kara && typeof o.kara === 'object') { CLP.best = o.kara; try { gameProgress.setItem('pkn-kara', JSON.stringify(o.kara)); } catch (e) { /* full */ } }
  if (o.zb && typeof o.zb.score === 'number') { ZG.best = { score: o.zb.score, wave: o.zb.wave | 0, kills: o.zb.kills | 0 }; try { gameProgress.setItem('pkn-zbest', JSON.stringify(ZG.best)); } catch (e) { /* full */ } }
  return true;
}
function xfUse(o, msg, noBak) {
  const play = XF.from === 'pause' && P.active; if (play && G.mission) endMission(false, '', 0, true); if (play && P.car) exitCar(true);
  if (!xfApply(o, noBak)) return; XF.got = null; sfxSuccess();
  if (play) { showScreen('xfScreen', false); showScreen('pause', false); startGame(false); toast(msg, 4); return; }
  $('playBtn').textContent = 'CHƠI TIẾP'; $('newBtn').hidden = false; showZBest(); xfRender(); xfSay(msg + '. Vào phố thôi!'); $('xfScreen').scrollTop = 0;   // (messages of the street are not shown over the title)
  $('xfBox').prepend(xfBtn('CHƠI TIẾP', () => { showScreen('xfScreen', false); $('playBtn').click(); }));
}
/* ---------- the screen ---------- */
function xfWhat(o) {
  const s = o.s, t = o.t ? new Date(o.t) : null, p2 = n => String(n).padStart(2, '0'), g = s.gang && GANG_DEFS[s.gang.g];
  return [['Tiền', fmtMoney(s.money)], ['Cấp', String(lvOf(s.sk ? +s.sk.xp || 0 : 0))], ['Cốt truyện', o.st + '/' + STORY_N], ['Việc đã xong', String(s.done || 0)], ['Xe trong gara', String(Array.isArray(s.gar) ? s.gar.length : 0)], ['Lì xì', s.lixi.length + '/24'], ['Băng', g ? g.name : 'chưa vào'], ['Lần chơi cuối', t ? p2(t.getDate()) + '/' + p2(t.getMonth() + 1) + ' ' + p2(t.getHours()) + ':' + p2(t.getMinutes()) : 'không rõ']];
}
function xfCard(title, o) {
  const d = document.createElement('div'), h = document.createElement('h3'); d.className = 'xfCard'; h.textContent = title; d.append(h);
  if (!o) { const p = document.createElement('p'); p.textContent = 'Chưa có gì'; d.append(p); return d; }
  for (const [k, v] of xfWhat(o)) { const p = document.createElement('p'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = k; b.textContent = v; p.append(a, b); d.append(p); } return d;
}
function xfBtn(t, fn, cls) { const b = document.createElement('button'); b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; b.addEventListener('click', () => { sfxClick(); fn(b); }); return b; }
function xfSay(t, bad) { const p = $('xfInfo'); p.textContent = t; p.classList.toggle('bad', !!bad); }
const xfEl = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
async function xfCopy(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* not allowed: the old way */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* no */ } a.remove(); return ok;
}
function xfRender() {
  const box = $('xfBox'), me = xfLocal(), hosted = window.self !== window.top; box.textContent = '';
  if (XF.got) {
    xfSay('So hai bản rồi chọn. Bản đang có ở máy này luôn được cất lại phòng khi đổi ý.');
    box.append(xfEl('div', 'xfTwo', xfCard('ĐANG CÓ Ở MÁY NÀY', me), xfCard('BẢN MANG SANG', XF.got)));
    if (me) box.append(xfBtn('GỘP HAI BẢN', () => xfUse(xfMerge(xfLocal() || me, XF.got), 'Đã gộp hai bản lưu')), xfEl('p', 'sub', 'Gộp: giữ số tiền lớn hơn, cộng đủ xe, quần áo, biệt thự, lì xì và truyện đã chơi của cả hai.'));
    box.append(xfBtn(me ? 'CHỈ DÙNG BẢN MANG SANG' : 'DÙNG BẢN NÀY', () => xfUse(XF.got, 'Đã chuyển bản lưu sang máy này'), me ? 'ghost' : ''), xfBtn('THÔI', () => { XF.got = null; xfRender(); }, 'ghost')); return;
  }
  xfSay('Mang tiền, xe, truyện… từ máy này sang máy khác, hoặc từ link này sang link kia.');
  const out = xfEl('div', 'xfPart', xfEl('h3', '', '1 · LẤY RA TỪ MÁY NÀY')), row = xfEl('div', 'xfRow');
  if (me) {
    const code = () => xfPack(xfLocal() || me);
    row.append(xfBtn('SAO CHÉP MÃ', async () => { const c = await code(); if (await xfCopy(c)) xfSay('Đã sao chép mã. Gửi cho chính mình qua Zalo, email… rồi dán vào ô số 2 ở máy kia.'); else { $('xfIn').value = c; $('xfIn').select(); xfSay('Mã nằm ở ô bên dưới: chọn hết rồi sao chép.'); } }));
    if (!hosted && navigator.share) row.append(xfBtn('GỬI MÃ', async () => { try { await navigator.share({ title: 'Bản lưu Phố Không Ngủ', text: await code() }); } catch (e) { /* closed */ } }, 'ghost'));
    if (!hosted) row.append(xfBtn('LƯU THÀNH FILE', async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await code()], { type: 'text/plain' })); a.download = 'pho-khong-ngu-ban-luu.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); xfSay('Đã tải file bản lưu. Mở game ở máy kia, bấm CHỌN FILE.'); }, 'ghost'));
    if (location.host !== new URL(XF_URL).host) { const a = xfEl('a', 'btn ghost', 'MỞ Ở LINK GITHUB'); a.target = '_blank'; a.rel = 'noopener'; a.href = XF_URL; row.append(a); code().then(c => { a.href = XF_URL + '#luu=' + c; }); }
    out.append(row);
  } else out.append(xfEl('p', 'sub', 'Máy này chưa có bản lưu nào.'));
  const ta = document.createElement('textarea'), f = document.createElement('input'), into = xfEl('div', 'xfPart', xfEl('h3', '', '2 · ĐƯA VÀO MÁY NÀY')), r2 = xfEl('div', 'xfRow');
  ta.id = 'xfIn'; ta.rows = 2; ta.placeholder = 'Dán mã bản lưu vào đây'; ta.spellcheck = false; ta.setAttribute('aria-label', 'Mã bản lưu'); for (const ev of ['keydown', 'keyup']) ta.addEventListener(ev, e => { if (e.key !== 'Escape') e.stopPropagation(); });
  f.type = 'file'; f.accept = '.txt,text/plain'; f.hidden = true; f.id = 'xfFile'; f.addEventListener('change', async () => { const q = f.files[0]; f.value = ''; if (q && q.size < XF_MAX) xfTake(await q.text()); else if (q) xfSay('File này không phải bản lưu', true); });
  r2.append(xfBtn('ĐỌC MÃ', () => xfTake(ta.value)), xfBtn('CHỌN FILE', () => f.click(), 'ghost')); into.append(ta, f, r2); box.append(out, into);
  const bak = xfJ(XF_BAK); if (bak && bak.s) box.append(xfBtn('LẤY LẠI BẢN TRƯỚC KHI CHUYỂN · ' + fmtMoney(+bak.s.money || 0), () => xfUse(bak, 'Đã lấy lại bản lưu cũ'), 'ghost'));
}
async function xfTake(text) { try { XF.got = await xfRead(text); sfxPickup(); xfRender(); $('xfScreen').scrollTop = 0; } catch (e) { xfSay(e.message, true); sfxFail(); } }
function openXfer(from) { XF.from = from; XF.got = null; if (from === 'pause' && G.state === 'saves') save(); showScreen('saveScreen', false); showScreen('xfScreen', true); xfRender(); }
function closeXfer() { if ($('xfScreen').hidden) return; if (XF.got) { XF.got = null; xfRender(); return; } showScreen('xfScreen', false); if (XF.from === 'pause' && G.state === 'saves') { showScreen('saveScreen', true); slotsRender(); } }
// a link that carries a save (#luu=…): shown over the title, nothing changes until the player chooses
function xfBoot() { const m = /^#luu=(.+)$/.exec(location.hash); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* framed */ } openXfer('title'); xfTake(m[1]); }
{ const el = id => document.getElementById(id); el('slotXf').addEventListener('click', () => { sfxClick(); openXfer(SLOTS.from); }); el('xfBtn').addEventListener('click', () => { sfxClick(); openXfer('title'); }); el('xfBack').addEventListener('click', () => { sfxClick(); closeXfer(); }); }
