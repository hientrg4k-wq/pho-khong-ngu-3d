/* =====================================================================
   Save slots: 5 separate saves, like the save files of the big open-world
   games. LƯU GAME in the pause menu writes the whole game (money, jobs,
   weapons, team, garage, gang) plus where the player stands into a slot;
   TẢI GAME (pause menu or title screen) starts from a slot. The automatic
   save (SAVE_KEY, used by CHƠI TIẾP) carries on as before.
   ===================================================================== */
const SLOT_N = 5, SLOT_KEY = 'pkn-slot-';
const SLOTS = { mode: 'save', from: 'pause' };
function slotRead(i) {
  try { const s = JSON.parse(gameProgress.getItem(SLOT_KEY + i) || 'null'); return s && typeof s.money === 'number' ? s : null; } catch (e) { return null; }
}
// the name of the place on the big map nearest to a point
function placeName(x, y) {
  let best = null, bd = 1e18;
  for (const l of MAP_LABELS) { if (l.water) continue; const d = dist2(x, y, l.x, l.y); if (d < bd) { bd = d; best = l; } }
  return best ? best.t : 'THÀNH PHỐ';
}
function slotWrite(i) {
  if (BEN_DEMO) return false;
  const d = saveData(), v = P.car;
  d.pos = v ? { x: v.x, y: v.y, a: v.a } : { x: P.x, y: P.y, a: P.a };
  d.meta = { t: Date.now(), place: placeName(d.pos.x, d.pos.y), gang: G.gang };
  try { gameProgress.setItem(SLOT_KEY + i, JSON.stringify(d)); return true; } catch (e) { return false; }
}
function slotText(i, s) {
  if (!s) return 'Ô ' + (i + 1) + ' · trống';
  const m = s.meta || {}, t = new Date(m.t || 0), p2 = n => String(n).padStart(2, '0');
  const when = m.t ? p2(t.getDate()) + '/' + p2(t.getMonth() + 1) + ' ' + p2(t.getHours()) + ':' + p2(t.getMinutes()) : '';
  const gang = m.gang >= 0 && GANG_DEFS[m.gang] ? ' · Băng ' + GANG_DEFS[m.gang].name : '';
  return 'Ô ' + (i + 1) + ' · ' + when + ' · ' + (m.place || '') + ' · ' + fmtMoney(s.money) + ' · ' + (s.done || 0) + ' việc' + gang;
}
function openSaves(mode, from) {
  if (BEN_DEMO) return;
  SLOTS.mode = mode; SLOTS.from = from;
  if (from === 'pause') { showScreen('pause', false); G.state = 'saves'; }
  showScreen('saveScreen', true); slotsRender();
}
function closeSaves() {
  if (document.getElementById('saveScreen').hidden) return;
  showScreen('saveScreen', false);
  if (SLOTS.from === 'pause' && G.state === 'saves') { G.state = 'play'; openPause(); }
}
function slotsRender() {
  const save = SLOTS.mode === 'save', box = document.getElementById('slotList');
  document.getElementById('slotTitle').textContent = save ? 'LƯU GAME' : 'TẢI GAME';
  document.getElementById('slotInfo').textContent = save
    ? (G.mission ? 'Đang làm nhiệm vụ: làm xong hoặc bỏ việc rồi hãy lưu.' : 'Chọn một ô để lưu. Lưu vào ô đã có sẽ ghi đè lên.')
    : 'Chọn một ô để chơi tiếp từ chỗ đã lưu.';
  box.textContent = '';
  for (let i = 0; i < SLOT_N; i++) {
    const s = slotRead(i), row = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button');
    row.className = 'slotrow'; p.textContent = slotText(i, s);
    b.className = 'btn' + (save ? ' ghost' : ''); b.textContent = save ? (s ? 'LƯU ĐÈ' : 'LƯU') : 'TẢI';
    b.disabled = save ? !!G.mission || ZG.on : !s;
    b.addEventListener('click', () => (save ? slotSave(i) : slotLoad(i)));
    row.append(p, b); box.append(row);
  }
}
function slotSave(i) {
  if (G.mission || ZG.on) return;
  if (slotWrite(i)) { save(); toast('Đã lưu vào ô ' + (i + 1)); sfxPickup(); } else { toast('Không lưu được (trình duyệt chặn bộ nhớ)'); sfxFail(); }
  slotsRender();
}
function slotLoad(i) {
  const s = slotRead(i); if (!s) return;
  try { gameProgress.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { toast('Không tải được (trình duyệt chặn bộ nhớ)'); return; }
  showScreen('saveScreen', false); showScreen('pause', false);
  if (G.mission) endMission(false, '', 0, true);
  if (P.car) exitCar(true);
  startGame(false);
  toast('Đã tải ô ' + (i + 1) + ' · ' + ((s.meta && s.meta.place) || ''), 3);
}
document.getElementById('slotBack').addEventListener('click', () => { sfxClick(); closeSaves(); });
document.getElementById('pSave').addEventListener('click', () => { sfxClick(); openSaves('save', 'pause'); });
document.getElementById('pLoad').addEventListener('click', () => { sfxClick(); openSaves('load', 'pause'); });
document.getElementById('loadBtn').addEventListener('click', () => { sfxClick(); openSaves('load', 'title'); });
function hasSlots() { for (let i = 0; i < SLOT_N; i++) if (slotRead(i)) return true; return false; }
