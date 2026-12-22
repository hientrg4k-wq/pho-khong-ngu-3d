/* =====================================================================
   Giọng nói: mỗi câu thoại hiện trên đầu NPC (người đi đường, đàn em, băng đảng, công an,
   Trẻ Trâu) và mỗi câu thoại cốt truyện được đọc thành tiếng. Tiếng đọc sẵn (giọng miền Bắc,
   đanh, có lực) nằm trong VOX_DATA (src/3t-voicedata.js, tạo bởi tools/make-voices.py từ
   tools/voice-lines.json; tools/voice-lines.js gom câu). Khóa: '<nhóm>|<câu>', nhóm:
   M đàn ông, F đàn bà, G dân anh chị, C công an/quân đội, Y Trẻ Trâu, H tiếng hú hét,
   S:<tên> nhân vật cốt truyện. Giọng nữ cho người dùng mẫu nữ (SFP fem), trẻ con và bà cụ
   thì đổi tốc độ phát. Tiếng có vị trí 3D (spat), xa quá 300 thì không đọc.
   Trẻ Trâu đi lượn: cả bầy hú hét liên tục (voxTick).
   ===================================================================== */
// the voices are a data file that comes after the game has started (build.js, BOOT.more): until then nobody speaks
const VOX_NONE = {}, voxData = () => typeof VOX_DATA === 'undefined' ? VOX_NONE : VOX_DATA;
const VOX = { on: true, buf: new Map(), act: 0, MAX: 5, last: new Map(), vol: 1.15, lv: 'to', hurts: 0 };
// mức giọng nói (nút GIỌNG NÓI trong menu tạm dừng, lưu pkn-vox): to → vừa → nhỏ → tắt
const VOX_LV = { to: [1.15, 'TO'], vua: [0.75, 'VỪA'], nho: [0.4, 'NHỎ'], tat: [0, 'TẮT'] }, VOX_LV_ORDER = ['to', 'vua', 'nho', 'tat'];
function voxSetLevel(k) {
  if (!VOX_LV[k]) k = 'to'; VOX.lv = k; VOX.vol = VOX_LV[k][0]; VOX.on = k !== 'tat';
  try { localStorage.setItem('pkn-vox', k); } catch (e) { /* storage unavailable */ }
}
try { voxSetLevel(localStorage.getItem('pkn-vox') || 'to'); } catch (e) { /* storage unavailable */ }
// tiếng kêu khi trúng đòn (hit), gục (down), bị xe tông / văng khỏi xe (car)
const VOX_PAIN = {
  hit: ['Á!', 'Ối!', 'Hự!', 'Ui da!', 'Ối giời ơi!', 'Đau quá!', 'Á, đau!'],
  down: ['Á á á!', 'Ối mẹ ơi!', 'Chết tôi rồi!', 'Ối giời ơi, chết tôi rồi!'],
  car: ['Ối giời ơi!', 'Á á á!', 'Ối mẹ ơi!', 'Chết tôi rồi!', 'Á!'],
};
const VOX_PAIN_GROUPS = ['M', 'F', 'G', 'C', 'Y'];
// tiếng hú hét của Trẻ Trâu khi đi lượn (nhóm H)
const VOX_HOWL = ['Hú hú hú!', 'Hú! Hú!', 'Hú u u u!', 'Ê ê ê ê!', 'Á à à à!', 'Ô hô hô!', 'Yeee!', 'Đi bão!', 'Đi bão anh em ơi!', 'Tránh ra đê!',
  'Vặn hết ga đê!', 'Hú hú, tránh đường!', 'Trẻ Trâu đây!', 'Bốc đầu đê!', 'Ra đường đê!', 'Anh em ơi, lên!', 'Ê, nhìn gì?', 'Hú hú hú hú!'];
// nhóm giọng theo khóa câu của SAY (giống tools/voice-lines.js)
function voxKeyGroup(k) {
  if (/^(cop|riot)|^(soldier|guard)$/.test(k)) return 'C';
  if (/^bk|_tt$/.test(k)) return 'Y';
  if (/^(gang|brawl|hq)/.test(k)) return 'G';
  return 'M';
}
function voxModel(e) { const L = e && e.look; return L && L.sf !== undefined && typeof SFP !== 'undefined' ? SFP[L.sf] : null; }
function voxFem(e) {
  if (!e) return false; if (e.vFem !== undefined) return e.vFem;
  if (RP3.on && e.look) return e.vFem = !!rpFem(e.look);
  const m = voxModel(e), L = e.look;
  return e.vFem = m ? !!m.fem : !!(L && L.fit && typeof FITS !== 'undefined' && FITS[L.fit] && FITS[L.fit].fem);
}
// tốc độ phát riêng từng người: trẻ con cao giọng, bà cụ chậm, còn lại xê dịch nhẹ cho đỡ giống nhau
function voxRate(e) {
  if (!e) return 1; if (e.vRate) return e.vRate;
  const m = voxModel(e);
  return e.vRate = m && m.cat === 'kid' ? 1.22 : m && m.name === 'ba_cu' ? 0.88 : rr(0.95, 1.07);
}
function voxBuf(key) {
  let b = VOX.buf.get(key); if (b) return b;
  const D = voxData()[key]; if (!D || !AU.ctx) return null;
  const s = atob(D[1]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  b = new Promise((res, rej) => { const p = AU.ctx.decodeAudioData(u.buffer, res, rej); if (p && p.catch) p.catch(rej); }).catch(() => null);
  VOX.buf.set(key, b); return b;
}
// phát một câu; x,y: chỗ người nói (bỏ trống: không theo vị trí, như phụ đề cốt truyện). Trả về độ dài (giây)
function voxPlay(key, x, y, o) {
  o = o || {}; const D = voxData()[key], c = AU.ctx;
  if (!D || !c || !AU.on || !VOX.on) return 0;
  let g = 1; const R = o.range || 300;
  if (x !== undefined) { const d = dist(x, y, cam.x, cam.y); if (d > R) return 0; g = Math.pow(1 - d / R, 1.2); }
  const now = c.currentTime;
  if (!o.force && (VOX.act >= VOX.MAX || (VOX.last.get(key) || -9) > now - 1.5)) return 0;
  VOX.last.set(key, now);
  const rate = o.rate || 1, len = D[0] / rate; VOX.act++; setTimeout(() => { VOX.act--; }, (len + 0.15) * 1000);
  const B = voxBuf(key); if (!B) return 0;
  B.then(buf => {
    if (!buf || !AU.ctx) return;
    const s = c.createBufferSource(), gn = c.createGain(); s.buffer = buf; s.playbackRate.value = rate;
    gn.gain.value = g * (o.gain || 1) * VOX.vol; if (o.horn) pvHornFx(c, s, gn); else s.connect(gn); gn.connect(x !== undefined ? spat(x, y) : AU.sfx); s.start();
  });
  return len;
}
// một câu một người nói: chọn nhóm giọng theo người (nữ → F), có giọng sẵn nhóm khác thì dùng tạm
function voxEnt(e, text, grp) {
  if (!text || !e) return 0;
  let g = grp || 'M'; if (g !== 'Y' && g !== 'H' && voxFem(e)) g = 'F';
  let key = g + '|' + text;
  if (!voxData()[key]) { const alt = ['M', 'F', 'G', 'Y', 'C'].map(k => k + '|' + text).find(k => voxData()[k]); if (!alt) return 0; key = alt; }
  return voxPlay(key, e.x, e.y, { rate: voxRate(e), gain: g === 'H' ? 1.25 : 1 });
}
// nhóm giọng theo loại người: băng → G (Trẻ Trâu Y), công an/lính → C, còn lại M (nữ thì F trong voxEnt)
function voxWho(e) {
  if (e.kind === 'gang') return e.crew && e.crew.def && e.crew.def.biker ? 'Y' : 'G';
  if (e.kind === 'police' || e.kind === 'soldier' || e.riot) return 'C';
  return 'M';
}
// kêu đau: mỗi người tối đa một tiếng mỗi 0,7 giây; trúng nhẹ thì không phải lần nào cũng kêu
function voxHurt(e, kind, grp) {
  if (!e || !VOX.on || !AU.ctx) return 0;
  const t = G.t; if (t - (e.vHurtT || -9) < (kind === 'hit' ? 0.7 : 0.25)) return 0;
  if (kind === 'hit' && Math.random() < 0.3) return 0;
  e.vHurtT = t; const d = voxEnt(e, pick(VOX_PAIN[kind] || VOX_PAIN.hit), grp || voxWho(e));
  if (d) VOX.hurts++; return d;
}
// cốt truyện: đọc theo tên người nói ('Minh', 'Chú Sáu (bộ đàm)'…)
function voxStory(who, text) { return who ? voxPlay('S:' + who + '|' + text, undefined, undefined, { force: true, gain: 1.1 }) : 0; }
// Trẻ Trâu đi lượn: cả bầy thay nhau hú hét, có khi hai đứa cùng lúc; đêm hú dày hơn
function voxTick(dt) {
  if (!AU.ctx || !AU.on || !VOX.on || typeof BIKERS === 'undefined') return;
  for (const p of BIKERS.packs) {
    const L = p.bikes[0]; if (!L || dist(L.x, L.y, cam.x, cam.y) > 360) continue;
    const moving = p.bikes.some(v => Math.abs(v.vf || 0) > 60); if (!moving) continue;
    p.howlT = (p.howlT === undefined ? rr(0.3, 1.2) : p.howlT) - dt; if (p.howlT > 0) continue;
    p.howlT = (isNightClock() ? rr(0.7, 1.8) : rr(1.4, 3)) * (p.mode === 'harass' ? 0.7 : 1);
    const riders = []; for (const v of p.bikes) for (const e of (v.riders || [])) if (e && !e.gone && e.state !== 'down') riders.push(e);
    const n = Math.random() < 0.35 ? 2 : 1;
    for (let k = 0; k < n && riders.length; k++) {
      const e = riders.splice(Math.floor(Math.random() * riders.length), 1)[0], t = pick(VOX_HOWL);
      if (voxEnt(e, t, 'H') && !(e.sayT > 0)) { e.say = t; e.sayT = 1.6; }
    }
  }
}
