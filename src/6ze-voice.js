/* =====================================================================
   Giọng nói: mỗi câu thoại hiện trên đầu NPC (người đi đường, đàn em, băng đảng, công an,
   Trẻ Trâu) và mỗi câu thoại cốt truyện được đọc thành tiếng. Tiếng đọc sẵn nằm trong VOX_DATA
   (src/3t-voicedata.js, tạo bởi tools/make-voices.py từ tools/voice-lines.json; tools/voice-lines.js
   gom câu và chia vai). Khóa: '<giọng>|<câu>', giọng là một chữ trong VOX_T, H tiếng hú hét,
   S:<tên> nhân vật cốt truyện.
   Mỗi người một giọng, giữ suốt đời (voxKind): theo nam nữ, già trẻ và nghề.
   Đông người thì nói theo lượt, không nói chồng lên nhau (VOX_LOP, voxTurn): người gần được
   nghe trước, có người trong truyện nói thì cả phố nhỏ tiếng lại.
   Trẻ Trâu đi lượn: từng đứa thay nhau hú hét (voxTick).
   ===================================================================== */
// the voices are a data file that comes after the game has started (build.js, BOOT.more): until then nobody speaks
const VOX_NONE = {}, voxData = () => typeof VOX_DATA === 'undefined' ? VOX_NONE : VOX_DATA;
// Hai gói tải độc lập. Chỉ dùng giọng phố đã thu cho đúng vai, kể cả khi gói cũ chưa về.
const voxPho = () => typeof VOX_PHO === 'undefined' ? VOX_NONE : VOX_PHO;
const voxClip = key => voxPho()[key] || voxData()[key];
const VOX = { on: true, buf: new Map(), KEEP: 40, live: [], last: new Map(), said: new Map(), next: {}, busy: 0, busyT: 0, duckT: 0, ogg: false, vol: 1.15, lv: 'to', hurts: 0, nSaid: 0, asked: 0, spoke: 0, rnd: mulberry32(20261) };
// mức giọng nói (nút GIỌNG NÓI trong menu tạm dừng, lưu pkn-vox): to → vừa → nhỏ → tắt
const VOX_LV = { to: [1.15, 'TO'], vua: [0.75, 'VỪA'], nho: [0.4, 'NHỎ'], tat: [0, 'TẮT'] }, VOX_LV_ORDER = ['to', 'vua', 'nho', 'tat'];
function voxSetLevel(k) {
  if (!VOX_LV[k]) k = 'to'; VOX.lv = k; VOX.vol = VOX_LV[k][0]; VOX.on = k !== 'tat'; if (!VOX.on) voxHush();
  try { localStorage.setItem('pkn-vox', k); } catch (e) { /* storage unavailable */ }
}
// các giọng: [tên, giọng thay khi câu đó không có tiếng của chính mình]
const VOX_T = {
  M: ['nam thanh niên', 'NCG'], N: ['nam đứng tuổi', 'MOC'], O: ['ông cụ', 'NM'], F: ['nữ trẻ', 'DB'], D: ['cô, chị đứng tuổi', 'FB'], B: ['bà cụ', 'DF'], K: ['trẻ con', 'FD'],
  G: ['dân anh chị', 'ANM'], A: ['dân anh chị', 'GMN'], C: ['công an, bộ đội', 'NM'], Y: ['Trẻ Trâu', 'XAGM'], X: ['Trẻ Trâu', 'YGAM'], U: ['nhà sư', 'ON'], T: ['loa phường', 'DF'], P: ['người chơi', 'NM'],
};
// lượt nói: [mấy người nói cùng lúc, nghỉ bao lâu rồi người khác mới nói (giây), nghe xa tới đâu, hạng]
// truyen nhân vật cốt truyện · gan người đang nói với người chơi · danh đánh nhau · pho người trên phố · hu tiếng hú · dau kêu đau · loa loa phường
const VOX_LOP = { truyen: [1, 0, 0, 3], gan: [1, 0.35, 320, 2], danh: [2, 0.7, 300, 1], pho: [1, 0.6, 260, 0], hu: [1, 1.1, 340, 0], dau: [2, 0.16, 260, 1], loa: [1, 0, 560, 1] };
// tiếng kêu khi trúng đòn (hit), gục (down), bị xe tông / văng khỏi xe (car)
const VOX_PAIN = {
  hit: ['Á!', 'Ối!', 'Hự!', 'Ui da!', 'Ối giời ơi!', 'Đau quá!', 'Á, đau!'],
  down: ['Á á á!', 'Ối mẹ ơi!', 'Chết tôi rồi!', 'Ối giời ơi, chết tôi rồi!'],
  car: ['Ối giời ơi!', 'Á á á!', 'Ối mẹ ơi!', 'Chết tôi rồi!', 'Á!'],
};
// tiếng hú hét của Trẻ Trâu khi đi lượn (nhóm H)
const VOX_HOWL = ['Hú hú hú!', 'Hú! Hú!', 'Hú u u u!', 'Ê ê ê ê!', 'Á à à à!', 'Ô hô hô!', 'Yeee!', 'Đi bão!', 'Đi bão anh em ơi!', 'Tránh ra đê!',
  'Vặn hết ga đê!', 'Hú hú, tránh đường!', 'Trẻ Trâu đây!', 'Bốc đầu đê!', 'Ra đường đê!', 'Anh em ơi, lên!', 'Ê, nhìn gì?', 'Hú hú hú hú!'];

/* ---------- ai giọng gì ---------- */
// nhóm người theo khóa câu của SAY: C công an, Y Trẻ Trâu, G băng đảng, M còn lại
function voxKeyGroup(k) {
  if (/^(cop|riot)|^(soldier|guard)$/.test(k)) return 'C';
  if (/^bk|_tt$/.test(k)) return 'Y';
  if (/^(gang|brawl|hq)/.test(k)) return 'G';
  return 'M';
}
// nhóm người theo loại NPC: băng → G (Trẻ Trâu Y), công an/lính → C, còn lại M
function voxWho(e) {
  if (e.kind === 'gang') return e.crew && e.crew.def && e.crew.def.biker ? 'Y' : 'G';
  if (e.kind === 'police' || e.kind === 'soldier' || e.riot) return 'C';
  return 'M';
}
function voxFem(e) {
  if (!e) return false; if (e.vFem !== undefined) return e.vFem;
  if (RP3.on && e.look) return e.vFem = !!rpFem(e.look);
  const L = e.look; return e.vFem = !!(L && L.fit && typeof FITS !== 'undefined' && FITS[L.fit] && FITS[L.fit].fem);
}
// 'gia' tóc bạc hay tên Ông/Bà/Cụ, 'tre' trẻ con, 'trung' dáng người đứng tuổi, 'thanh' thanh niên
function voxAge(e) {
  const L = e.look || {}, J = e.job;
  if (L.kid || J && J.role === 'kid' || e.scale && e.scale < 0.76) return 'tre';
  if (wkGrey(L.hair) || L.wk === 'gia' || L.wk === 'gay' || /^(Ông|Bà|Cụ)/u.test(e.name || '')) return 'gia';
  const n = RP3.on && e.look ? RPD.m[rpOf(e.look)].name : ''; return n ? (/tuan|eric|carla|claudia/.test(n) ? 'trung' : 'thanh') : VOX.rnd() < 0.45 ? 'trung' : 'thanh';
}
// giọng của một người, chọn một lần rồi giữ mãi (e.vk)
function voxKind(e, grp) {
  if (e === P) return 'P'; if (e.vk) return e.vk;
  const g = grp && 'GCY'.includes(grp) ? grp : voxWho(e), h = VOX.rnd(); if (g === 'Y') return e.vk = h < 0.5 ? 'Y' : 'X';
  const fem = voxFem(e), a = voxAge(e); if (a === 'tre') return e.vk = 'K';
  if (g === 'G') return e.vk = fem ? 'D' : h < 0.5 ? 'G' : 'A'; if (g === 'C') return e.vk = fem ? 'F' : h < 0.7 ? 'C' : 'N';
  return e.vk = a === 'gia' ? (fem ? 'B' : 'O') : a === 'trung' ? (fem ? 'D' : 'N') : fem ? 'F' : 'M';
}
// hai người cùng giọng vẫn khác nhau một chút: cao, nhanh hơn hay trầm, chậm hơn
function voxRate(e) { return e ? e.vRate || (e.vRate = 0.95 + VOX.rnd() * 0.1) : 1; }
// tiếng của câu này theo giọng k; không có thì giọng gần giống, rồi giọng nào cũng được
function voxKey(k, text) {
  const D = voxData(), t = '|' + text; if (voxClip(k + t)) return k + t;
  for (const q of (VOX_T[k] || VOX_T.M)[1] + 'MNFDOBGACYXKUT') if (D[q + t]) return q + t; return null;
}
// chọn một câu lâu chưa nghe trong danh sách (một phần ba lâu nhất, đỡ nói đi nói lại một câu)
function voxPick(L) {
  const n = s => VOX.said.get(s) || 0, t = pick(L.length > 1 ? L.slice().sort((a, b) => n(a) - n(b)).slice(0, Math.ceil(L.length / 3)) : L); VOX.said.set(t, ++VOX.nSaid); return t;
}

/* ---------- mở gói tiếng: Opus → WebM (mọi trình duyệt, iPhone), không được thì Ogg ---------- */
function voxPackets(b64) {
  const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const Z = []; let p = 1; for (let i = 0; i < u[0]; i++) { let l = u[p++]; if (l > 251) l += 4 * u[p++]; Z.push(l); }
  return Z.map(l => u.subarray(p, p += l));
}
const VOX_FR = 2880, VOX_HEAD = [79, 112, 117, 115, 72, 101, 97, 100, 1, 1, 56, 1, 128, 187, 0, 0, 0, 0, 0];   // OpusHead: 1 channel, skip 312, 48 kHz
function voxWebm(P_) {
  const txt = s => [...s].map(c => c.charCodeAt(0)), num = (v, n) => { const o = []; for (let i = n - 1; i >= 0; i--) o.push(Math.floor(v / 2 ** (8 * i)) & 255); return o; };
  const flt = v => [...new Uint8Array(new Float32Array([v]).buffer)].reverse(), E = (id, b) => [...id, ...[16 | b.length >>> 24, b.length >>> 16 & 255, b.length >>> 8 & 255, b.length & 255], ...b];
  const head = E([0x1A, 0x45, 0xDF, 0xA3], [...E([0x42, 0x86], [1]), ...E([0x42, 0xF7], [1]), ...E([0x42, 0xF2], [4]), ...E([0x42, 0xF3], [8]), ...E([0x42, 0x82], txt('webm')), ...E([0x42, 0x87], [4]), ...E([0x42, 0x85], [2])]);
  const info = E([0x15, 0x49, 0xA9, 0x66], [...E([0x2A, 0xD7, 0xB1], num(1e6, 3)), ...E([0x44, 0x89], flt(P_.length * 60)), ...E([0x4D, 0x80], txt('pkn')), ...E([0x57, 0x41], txt('pkn'))]);
  const track = E([0x16, 0x54, 0xAE, 0x6B], E([0xAE], [...E([0xD7], [1]), ...E([0x73, 0xC5], [1]), ...E([0x83], [2]), ...E([0x86], txt('A_OPUS')), ...E([0x63, 0xA2], VOX_HEAD), ...E([0x56, 0xAA], num(6500000, 4)), ...E([0x56, 0xBB], num(80000000, 4)), ...E([0xE1], [...E([0xB5], flt(48000)), ...E([0x9F], [1])])]));
  const bl = [...E([0xE7], [0])]; P_.forEach((p, i) => { const b = [0x81, ...num(i * 60, 2), 0x80, ...p]; for (const x of E([0xA3], b)) bl.push(x); });
  return Uint8Array.from([...head, ...E([0x18, 0x53, 0x80, 0x67], [...info, ...track, ...E([0x1F, 0x43, 0xB6, 0x75], bl)])]);
}
let VOX_CRC = null;
function voxOgg(P_) {
  if (!VOX_CRC) VOX_CRC = Uint32Array.from({ length: 256 }, (_, i) => { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? r << 1 ^ 0x04C11DB7 : r << 1; return r >>> 0; });
  const o = [], page = (type, gran, seq, pk) => {
    const lace = []; for (const p of pk) { let l = p.length; while (l >= 255) { lace.push(255); l -= 255; } lace.push(l); }
    const b = [79, 103, 103, 83, 0, type, gran & 255, gran >>> 8 & 255, gran >>> 16 & 255, gran >>> 24 & 255, 0, 0, 0, 0, 1, 0, 0, 0, seq, 0, 0, 0, 0, 0, 0, 0, lace.length, ...lace]; for (const p of pk) for (const x of p) b.push(x);
    let r = 0; for (const x of b) r = (r << 8 ^ VOX_CRC[(r >>> 24 ^ x) & 255]) >>> 0; b[22] = r & 255; b[23] = r >>> 8 & 255; b[24] = r >>> 16 & 255; b[25] = r >>> 24; for (const x of b) o.push(x);
  };
  page(2, 0, 0, [VOX_HEAD]); page(0, 0, 1, [[79, 112, 117, 115, 84, 97, 103, 115, 3, 0, 0, 0, 112, 107, 110, 0, 0, 0, 0]]);
  for (let i = 0, s = 2; i < P_.length; i += 50) page(i + 50 >= P_.length ? 4 : 0, Math.min(P_.length, i + 50) * VOX_FR, s++, P_.slice(i, i + 50));
  return Uint8Array.from(o);
}
// tiếng của một câu đã giải mã; giữ lại KEEP câu vừa dùng
function voxBuf(key) {
  let b = VOX.buf.get(key); if (b) { VOX.buf.delete(key); VOX.buf.set(key, b); return b; }
  const D = voxClip(key); if (!D || !AU.ctx) return null;
  const dec = f => new Promise((ok, no) => { const p = AU.ctx.decodeAudioData(f(voxPackets(D[1])).buffer, ok, no); if (p && p.catch) p.catch(no); });
  b = (VOX.ogg ? dec(voxOgg) : dec(voxWebm).catch(() => dec(voxOgg).then(r => { VOX.ogg = true; return r; }))).catch(() => null);
  VOX.buf.set(key, b); if (VOX.buf.size > VOX.KEEP) VOX.buf.delete(VOX.buf.keys().next().value); return b;
}

/* ---------- lượt nói ---------- */
// im hết (tắt giọng, dọn lại); fade: giây nhỏ dần
function voxHush(fade) { for (const q of VOX.live) voxCut(q, fade || 0.05); VOX.live.length = 0; VOX.next = {}; VOX.last.clear(); VOX.busy = 0; }
function voxCut(q, fade) {
  const c = AU.ctx; q.cut = true; q.end = Math.min(q.end, c.currentTime + fade); if (!q.s) return;
  q.gn.gain.cancelScheduledValues(c.currentTime); q.gn.gain.setTargetAtTime(0, c.currentTime, fade / 3); try { q.s.stop(c.currentTime + fade * 1.6); } catch (e) { /* already ended */ }
}
const voxFar = (d, R) => Math.pow(clamp(1 - d / R, 0, 1), 1.2);
/* có được nói lúc này không? 0: im (chỉ hiện chữ), 1: nói bình thường, dưới 1: nói nhỏ hơn.
   Càng nhiều người muốn nói (VOX.busy) thì chỉ người càng gần mới được nói. */
function voxTurn(lop, key, d, e, o) {
  const now = AU.ctx.currentTime, L = VOX_LOP[lop], V = VOX.live; for (let i = V.length - 1; i >= 0; i--) if (V[i].end <= now) V.splice(i, 1);
  if (lop === 'truyen') { for (const q of V) if (q.lop === 'truyen') voxCut(q, 0.08); else q.k = 0.3; return 1; }
  const R = o.range || L[2]; if (d > R) return 0; VOX.busy = VOX.busy * Math.exp(-(now - VOX.busyT) / 4) + 1; VOX.busyT = now;
  if (d > (lop === 'gan' || o.force ? R : R * clamp(1.3 - VOX.busy * 0.09, 0.45, 1))) return 0;
  if (o.force) return V.some(q => q.lop === 'truyen' && !q.cut) ? 0.35 : 1; const g = voxFar(d, R); if (g < 0.02) return 0;
  if ((VOX.last.get(key.slice(key.indexOf('|'))) || -99) > now - (lop === 'dau' ? 1.1 : lop === 'hu' ? 5 : 12)) return 0;   // cả phố không nhai lại một câu
  const mine = V.find(q => q.e && q.e === e && !q.cut); if (mine) { if (lop !== 'dau' || mine.lop === 'dau') return 0; voxCut(mine, 0.06); }   // đang nói dở thì thôi; trúng đòn thì kêu, bỏ câu đang nói
  const on = V.filter(q => !q.cut && q.lop !== 'loa'), top = on.reduce((m, q) => q.lop === 'dau' ? m : Math.max(m, VOX_LOP[q.lop][3]), -1), same = on.filter(q => q.lop === lop);
  if (lop === 'dau') return same.length >= L[0] || on.length > 2 || now < (VOX.next.dau || -99) + L[1] ? 0 : top === 3 ? 0.6 : 1;
  if (top === 3 || top > L[3] && L[3] === 0) return 0;   // truyện đang nói thì cả phố im; đang đánh nhau hay có người nói với mình thì người qua đường im
  if (!o.tra && now < (VOX.next[lop] || -99) + (o.gap || L[1]) * (VOX.busy > 5 ? 1.6 : 1)) return 0;   // vừa có người nói xong: nghỉ một nhịp
  if (same.length >= L[0]) { const far = same.reduce((a, q) => q.g < a.g ? q : a); if (far.g > g * 0.4) return 0; voxCut(far, 0.18); }   // người đứng sát mình chen được người ở xa
  const vong = lop === 'danh' && (top > 0 && on.some(q => !q.cut && q.lop !== 'dau')); if (vong && on.length > 1) return 0;
  for (const q of on) if (q.lop !== 'dau' && VOX_LOP[q.lop][3] < L[3]) { if (on.length > 2) voxCut(q, 0.12); else q.k = 0.3; }   // người quan trọng hơn nói thì người kia nhỏ lại, đông quá thì thôi
  return vong ? 0.4 : 1;   // tiếng quát thứ hai chỉ nghe vọng
}
/* phát một câu; x, y: chỗ người nói (bỏ trống: không theo vị trí). Trả về độ dài (giây), 0 là không phát.
   o: lop lượt nói, e người nói, tra đang trả lời (khỏi chờ), gap chờ bao lâu sau người trước, force khỏi xét lượt, rate, gain, range, horn loa */
function voxPlay(key, x, y, o) {
  o = o || {}; const D = voxClip(key), c = AU.ctx, lop = o.lop || 'pho'; if (!D || !c || !AU.on || !VOX.on) return 0;
  const pos = x !== undefined, d = pos ? dist(x, y, cam.x, cam.y) : 0, f = voxTurn(lop, key, d, o.e, o); VOX.asked++; if (!f) return 0;
  const now = c.currentTime, rate = o.rate || 1, len = D[0] / rate, L = VOX_LOP[lop], B = voxBuf(key); if (!B) return 0;
  VOX.last.set(key.slice(key.indexOf('|')), now); VOX.next[lop] = now + (L[0] > 1 ? 0 : len) + L[1] * (VOX.rnd() - 0.4) * 0.6; VOX.spoke++;
  const gn = c.createGain(), lp = c.createBiquadFilter(), sp = pos && c.createStereoPanner ? c.createStereoPanner() : null, out = AU.vox || AU.sfx, q = { key, lop, e: o.e, x, y, pos, g: pos ? voxFar(d, o.range || L[2]) : 1, k: 1, a: (o.gain || 1) * f, R: o.range || L[2], end: now + len + 0.12, st: o.e && o.e.state, gn, lp, sp };
  lp.type = 'lowpass'; lp.frequency.value = 18000; gn.gain.value = 0; gn.connect(lp); if (sp) { lp.connect(sp); sp.connect(out); } else lp.connect(out); VOX.live.push(q); voxPlace(q, true);
  if (AU.duck && L[3] > 1) { VOX.duckT = Math.max(VOX.duckT, now + len); const p = AU.duck.gain; p.cancelScheduledValues(now); p.setTargetAtTime(L[3] > 2 ? 0.5 : 0.75, now, 0.08); p.setTargetAtTime(1, VOX.duckT, 0.4); }   // nhạc, tiếng xe nhỏ lại cho rõ lời
  B.then(buf => {
    if (!buf || q.cut || !AU.ctx) return; const s = q.s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; if (o.horn) pvHornFx(c, s, gn); else s.connect(gn);
    s.onended = () => { gn.disconnect(); lp.disconnect(); if (sp) sp.disconnect(); }; s.start();
  });
  return len;
}
// chỗ của tiếng nói so với máy quay: to nhỏ, trái phải, xa thì đục
function voxPlace(q, now) {
  const c = AU.ctx, set = (p, v) => { if (now) p.value = v; else p.setTargetAtTime(v, c.currentTime, 0.07); };
  let g = 1; if (q.pos) {
    if (q.e && q.e.x !== undefined) { q.x = q.e.x; q.y = q.e.y; } const dx = q.x - cam.x, dy = q.y - cam.y, d = Math.hypot(dx, dy), r = R3.right; g = q.g = voxFar(d, q.R);
    if (q.sp) set(q.sp.pan, d > 1 ? clamp((dx * r[0] + dy * r[2]) / d, -1, 1) * clamp(d / 140, 0, 1) * 0.8 : 0); set(q.lp.frequency, 18000 * Math.pow(0.14, clamp(d / 420, 0, 1)));
  }
  set(q.gn.gain, g * q.k * q.a * VOX.vol);
}
// mỗi khung hình: tiếng đi theo người, người gục thì thôi nói
function voxLive() {
  const c = AU.ctx, V = VOX.live; if (!c) return;
  for (let i = V.length - 1; i >= 0; i--) {
    const q = V[i]; if (q.end <= c.currentTime) { V.splice(i, 1); continue; } if (q.cut) continue;
    if (q.e && q.lop !== 'dau' && (q.e.state === 'down' && q.st !== 'down' || q.e.gone)) { voxCut(q, 0.09); continue; }
    voxPlace(q);
  }
}

/* ---------- ai nói gì ---------- */
// một câu một người nói. grp: nhóm người theo câu (G, C, Y, H, M); o.gan: đang nói thẳng với người chơi
function voxEnt(e, text, grp, o) {
  if (!text || !e) return 0; o = o || {}; const hu = grp === 'H', key = hu ? 'H|' + text : voxKey(voxKind(e, grp), text); if (!key) return 0;
  const w = hu ? 'H' : grp && grp !== 'M' ? grp : voxWho(e), near = o.gan && dist(e.x, e.y, cam.x, cam.y) < 48;
  const em = mates.includes(e), lop = o.lop || (hu ? 'hu' : em || near ? 'gan' : w !== 'M' ? 'danh' : 'pho');
  return voxPlay(key, e.x, e.y, Object.assign({ e, rate: voxRate(e), gap: em && lop === 'gan' ? 1.3 : 0 }, o, { lop }));   // đàn em đông: đứa này nói xong một lúc đứa khác mới nói
}
// kêu đau: mỗi người tối đa một tiếng mỗi 0,7 giây; trúng nhẹ thì không phải lần nào cũng kêu
function voxHurt(e, kind, grp) {
  if (!e || !VOX.on || !AU.ctx) return 0;
  const t = G.t; if (t - (e.vHurtT || -9) < (kind === 'hit' ? 0.7 : 0.25)) return 0;
  if (kind === 'hit' && Math.random() < 0.3) return 0;
  e.vHurtT = t; const d = voxEnt(e, pick(VOX_PAIN[kind] || VOX_PAIN.hit), grp || voxWho(e), { lop: 'dau', gain: 0.9 });
  if (d) VOX.hurts++; return d;
}
// cốt truyện: đọc theo tên người nói ('Minh', 'Chú Sáu (bộ đàm)'…); phần trong ngoặc của câu thì không đọc
function voxStory(who, text) {
  if (!who) return 0; const D = voxData(), k = 'S:' + who + '|', t = D[k + text] ? text : text.replace(/\s*\([^)]*\)/g, ''); return voxPlay(k + t, undefined, undefined, { lop: 'truyen', gain: 1.15 });
}
// mỗi khung hình. Trẻ Trâu đi lượn: từng đứa thay nhau hú hét, đêm hú dày hơn
function voxTick(dt) {
  if (!AU.ctx || !AU.on || !VOX.on) return; voxLive(); if (typeof BIKERS === 'undefined') return;
  for (const p of BIKERS.packs) {
    const L = p.bikes[0]; if (!L || dist(L.x, L.y, cam.x, cam.y) > 360) continue;
    const moving = p.bikes.some(v => Math.abs(v.vf || 0) > 60); if (!moving) continue;
    p.howlT = (p.howlT === undefined ? rr(0.3, 1.2) : p.howlT) - dt; if (p.howlT > 0) continue;
    p.howlT = (isNightClock() ? rr(1.3, 2.8) : rr(2.2, 4.5)) * (p.mode === 'harass' ? 0.75 : 1);
    const riders = []; for (const v of p.bikes) for (const e of (v.riders || [])) if (e && !e.gone && e.state !== 'down') riders.push(e);
    if (!riders.length) continue; const e = pick(riders), t = voxPick(VOX_HOWL);
    if (voxEnt(e, t, 'H', { gain: 1.15 }) && !(e.sayT > 0)) { e.say = t; e.sayT = 1.6; }
  }
}
try { voxSetLevel(localStorage.getItem('pkn-vox') || 'to'); } catch (e) { /* storage unavailable */ }
