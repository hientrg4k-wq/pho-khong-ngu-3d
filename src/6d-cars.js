/* =====================================================================
   Cars of the player: the tuning garage (paint, wheels, engine, tyres,
   nitro, repairs), cars kept in the garage between visits, and the
   night race's records with a ghost of the best run.
   The garage opens at the paint shops (paintZones): drive in, or walk
   in to take a stored car out.
   ===================================================================== */
const GARAGE_COLORS = ['#f2f0ea', '#1c1d21', '#b3262e', '#2457a6', '#1f6b5c', '#f4a300', '#7c3aed', '#d6336c', '#7b8794', '#0e9f6e', '#e85d04', '#00b4d8'];
const GARAGE_RIMS = [['Bạc', '#c9ccd2'], ['Đen', '#2a2b2f'], ['Vàng', '#e0b13a'], ['Đỏ', '#c8323a'], ['Xanh', '#3a7bd5']];
const TUNE = {
  eng: { name: 'ĐỘNG CƠ', cost: [30000, 60000, 100000], what: 'chạy nhanh và bốc hơn' },
  grip: { name: 'LỐP', cost: [25000, 50000, 80000], what: 'bám đường hơn khi vào cua' },
  nitro: { name: 'NITRO', cost: [40000, 80000], what: 'bình to hơn, nạp nhanh hơn' },
};
const GARAGE_MAX = 3;   // without a villa of one's own (garageMax, 6zw-bietthu.js)
const GAR = { zone: null, open: false };
const vehLabel = v => v.boat ? BOAT_NAME[v.boat] : v.model === 'apc' ? 'Xe chở quân bọc thép' : /^pickup/.test(v.model) ? 'Xe bán tải' : v.model === 'van_amb' ? 'Xe cứu thương' : v.type === 'moto' && EN_OF[v.model] ? 'Xe máy · ' + enOf(v).vn : v.model === 'mpv_gd' ? 'Xe gia đình 7 chỗ' : /^truck/.test(v.model) ? 'Xe tải' : v.type === 'moto' ? 'Xe máy' : ({ sedan: 'Xe con', hatch: 'Xe nhỏ', taxi: 'Taxi', sport: 'Xe thể thao', van: 'Xe 16 chỗ', bus: 'Xe buýt', police: 'Xe cảnh sát' })[v.type] || 'Xe';

function openGarage(z) {
  GAR.zone = z; GAR.open = true;
  G.state = 'garage'; releaseInputs(); showScreen('garage', true);
  garageRender();
  if (!IN.touch) $('gLeave').focus();
}
function closeGarage() {
  if (G.state !== 'garage') return;
  GAR.open = false; showScreen('garage', false); G.state = 'play'; sfxClick(); relock();
}
function garageCar() { const v = P.car; return v && !v.mission && !v.ghost ? v : null; }
function garageRender() {
  const v = garageCar(), car = $('gCarBox');
  car.hidden = !v;
  $('gName').textContent = v ? vehLabel(v) : 'Gara';
  const dmg = v && (v.hp < v.maxHp - 1 || v.dmgZ || v.tyreWear || v.dead);
  const pct = v ? Math.round(Math.max(100 - v.hp / v.maxHp * 100, v.dmgZ ? Math.max(...v.dmgZ) * 100 : 0, v.tyreWear ? Math.max(...v.tyreWear) * 100 : 0)) : 0;
  $('gInfo').textContent = 'Tiền: ' + fmtMoney(G.money) + (v ? (dmg ? ' · xe bị hỏng ' + Math.max(1, pct) + '%' : ' · xe còn tốt') : ' · lái xe vào đây để độ xe');
  if (v && v.tyreWear) $('gInfo').textContent += ' · '+tyreLabel(v);
  if (v) {
    const sw = (box, list, cur, cost, set) => {
      box.textContent = '';
      for (const it of list) {
        const col = Array.isArray(it) ? it[1] : it, name = Array.isArray(it) ? it[0] : col;
        const b = document.createElement('button'); b.className = 'sw'; b.style.background = col; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(cur === col));
        b.onclick = () => { if (cur === col || !pay(cost)) return; set(col); garageRender(); };
        box.appendChild(b);
      }
    };
    sw($('gColors'), GARAGE_COLORS, v.color, 15000, c => { repaint(v, c); fadeFlash(); sfxSpray(); if (G.stars > 0) { setStars(0); toast('Xe đổi màu, cảnh sát mất dấu'); } });
    const moto = v.type === 'moto';
    $('gRimH').hidden = moto; $('gRims').hidden = moto;
    if (!moto) sw($('gRims'), GARAGE_RIMS, v.rim || GARAGE_RIMS[0][1], 10000, c => { v.rim = c; });
    sw($('gLamps'), LAMP_COLORS, v.lampC || LAMP_COLORS[0][1], 8000, c => { v.lampC = c; });
    $('gFix').textContent = dmg ? 'SỬA XE · 20.000₫' : 'XE KHÔNG CẦN SỬA'; $('gFix').disabled = !dmg;
    const t = v.tune || {};
    for (const [id, k] of [['gEng', 'eng'], ['gGrip', 'grip'], ['gNitro', 'nitro']]) {
      const T = TUNE[k], lv = t[k] || 0, b = $(id);
      b.textContent = lv >= T.cost.length ? T.name + ' · ĐÃ TỐI ĐA (CẤP ' + lv + ')' : T.name + ' CẤP ' + (lv + 1) + ' · ' + fmtMoney(skPrice(T.cost[lv])) + ' · ' + T.what;
      b.disabled = lv >= T.cost.length;
    }
    $('gStore').textContent = G.garage.length >= garageMax() ? 'GARA ĐẦY (' + garageMax() + ' XE)' : 'CẤT XE VÀO GARA (' + G.garage.length + '/' + garageMax() + ')';
    $('gStore').disabled = G.garage.length >= garageMax() || !!v.dead;
  }
  const st = $('gStored'); st.textContent = '';
  $('gStoredBox').hidden = !G.garage.length;
  G.garage.forEach((c, i) => {
    const b = document.createElement('button'); b.className = 'btn ghost';
    const t = c.tune || {};
    b.textContent = 'LẤY ' + vehLabel(c).toUpperCase() + ' · máy ' + (t.eng || 0) + ' · lốp ' + (t.grip || 0) + ' · nitro ' + (t.nitro || 0);
    b.style.borderLeft = '8px solid ' + c.color;
    b.onclick = () => garageTakeOut(i);
    st.appendChild(b);
  });
}
function garageFix() {
  const v = garageCar(); if (!v || !pay(20000)) return;
  v.hp = v.maxHp; v.dead = false; v.wreck = false; v.fireT = 0; v.burnT = 0; v.flip = null; v.upside = false; repairParts(v);
  fadeFlash(); toast('Xe sửa xong như mới'); garageRender();
}
function garageTune(k) {
  const v = garageCar(); if (!v) return;
  const t = v.tune || {}, lv = t[k] || 0, T = TUNE[k];
  if (lv >= T.cost.length || !pay(T.cost[lv])) return;
  v.tune = Object.assign({}, t, { [k]: lv + 1 }); applyTune(v);
  toast(T.name + ' lên cấp ' + (lv + 1) + ': ' + T.what); garageRender();
}
// park the car in the garage: it is kept (and saved) with its paint and upgrades
function garageStore() {
  const v = garageCar(); if (!v || G.garage.length >= garageMax() || v.dead) return;
  G.garage.push(garageSpec(v));
  exitCar(true);
  const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k);
  P.lastCar = null;
  toast('Đã cất ' + vehLabel(v).toLowerCase() + ' vào gara'); save(); garageRender();
}
function garageTakeOut(i) {
  const c = G.garage[i], z = GAR.zone; if (!c || !z) return;
  if (P.car) { if (G.garage.length >= garageMax()) { toast('Cất xe đang đi trước đã'); return; } garageStore(); }
  G.garage.splice(i, 1);
  const s = { x: z.x, y: z.y };
  for (let k = vehicles.length - 1; k >= 0; k--) { const o = vehicles[k]; if (o !== P.car && !o.mission && dist(o.x, o.y, s.x, s.y) < 50) removeVehicle(k); }
  const v = makeVehicle(c.type, s.x, s.y, z.a === undefined ? P.a : z.a, { model: c.model, color: c.color, role: 'player' });
  v.rim = c.rim; v.lampC = c.lampC || null; v.tune = c.tune; v.tyreWear = tyreCopy(c.tyreWear); applyTune(v);
  P.x = v.x; P.y = v.y; enterCar(v);
  z.inside = true;
  toast('Đã lấy ' + vehLabel(v).toLowerCase() + ' ra khỏi gara'); save(); garageRender();
}
const garageSpec = v => ({ type: v.type, model: v.model, color: v.color, rim: v.rim || null, lampC: v.lampC || null, tune: v.tune || null, tyreWear: tyreCopy(v.tyreWear) });
// a kept car read from a save (null: not a car)
function garageClean(c) {
  if (!c || !VDEF[c.type] || typeof c.color !== 'string') return null;
  const t = c.tune || {}, tune = { eng: clamp(t.eng | 0, 0, 3), grip: clamp(t.grip | 0, 0, 3), nitro: clamp(t.nitro | 0, 0, 2) };
  return { type: c.type, model: VMODELS[c.type] && VMODELS[c.type].includes(c.model) ? c.model : c.type === 'van' && MODEL_DEF[c.model] ? c.model : c.type, color: c.color, rim: typeof c.rim === 'string' ? c.rim : null, lampC: LAMP_COLORS.some(q => q[1] === c.lampC) ? c.lampC : null, tune, tyreWear: tyreCopy(c.tyreWear) };
}
function garageSaveData() { return G.garage.slice(0, garageMax()); }
function garageRestore(list) {
  G.garage = [];
  if (!Array.isArray(list)) return;
  for (const c of list.slice(0, garageMax())) { const q = garageClean(c); if (q) G.garage.push(q); }
}
{
  const el = id => document.getElementById(id);   // ($ is defined later, in 4-ui.js)
  el('gFix').onclick = garageFix;
  el('gEng').onclick = () => garageTune('eng');
  el('gGrip').onclick = () => garageTune('grip');
  el('gNitro').onclick = () => garageTune('nitro');
  el('gStore').onclick = garageStore;
  el('gLeave').onclick = closeGarage;
}

/* ---------- night race records and the ghost of the best run ---------- */
const RACE_TRACKS = [{ name: 'Chặng Bờ Sông', seed: 11 }, { name: 'Chặng Phố Đêm', seed: 23 }, { name: 'Chặng Xuyên Thành', seed: 37 }];
const RACE = { next: 0, best: [] };
try { const r = JSON.parse(gameProgress.getItem('pkn-race') || 'null'); if (r && r.v === 2 && Array.isArray(r.best)) { RACE.next = r.next | 0; RACE.best = r.best; } } catch (e) { /* storage unavailable */ }
function raceSave() { try { gameProgress.setItem('pkn-race', JSON.stringify({ v: 2, next: RACE.next, best: RACE.best })); } catch (e) { /* full or unavailable */ } }
const fmtRace = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
function raceTrackInfo() {
  const i = RACE.next % RACE_TRACKS.length, b = RACE.best[i];
  return RACE_TRACKS[i].name + (b ? ' · kỷ lục ' + fmtRace(b.t) : ' · chưa có kỷ lục');
}
// the race starts on the next track in turn (mDuaStart); a fixed seed makes the same route every time
function raceBegin(m) {
  m.track = RACE.next % RACE_TRACKS.length; RACE.next++; raceSave();
  m.raceT = 0; m.rec = []; m.recT = 0; m.splits = [];
  const b = RACE.best[m.track];
  m.ghost = b && Array.isArray(b.g) && b.g.length > 6 ? b : null;
}
function raceRand() { return mulberry32(RACE_TRACKS[RACE.next % RACE_TRACKS.length].seed); }
function raceTick(m, dt) {
  m.raceT += dt; m.recT -= dt;
  const v = P.car;
  if (m.recT <= 0 && v) { m.recT = 0.1; m.rec.push(Math.round(v.x), Math.round(v.y), Math.round(v.a * 100) / 100); }
}
// a checkpoint passed: how far ahead of or behind the record
function raceSplit(m) {
  m.splits.push(Math.round(m.raceT * 10) / 10);
  const b = m.ghost, k = m.splits.length - 1;
  if (b && b.s && b.s[k] !== undefined) { const d = m.raceT - b.s[k]; floatText(P.x, P.y - 30, (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' giây', d > 0 ? '#ff6b6b' : '#5be38a'); }
}
// the finish: a new record keeps the run (positions every 0.1 s) as the next ghost
function raceFinish(m) {
  const b = RACE.best[m.track], t = m.raceT;
  if (!b || t < b.t) {
    RACE.best[m.track] = { t: Math.round(t * 10) / 10, g: m.rec.slice(0, 6000), s: m.splits };
    raceSave();
    return b ? 'KỶ LỤC MỚI ' + fmtRace(t) + ' (cũ ' + fmtRace(b.t) + ')' : 'Kỷ lục đầu tiên: ' + fmtRace(t);
  }
  return 'Thời gian ' + fmtRace(t) + ' · kỷ lục ' + fmtRace(b.t);
}
function raceSub(m) { const b = m.ghost; return ' · ' + fmtRace(m.raceT || 0) + (b ? ' / ' + fmtRace(b.t) : ''); }
// where the ghost is now (between two recorded samples)
function ghostPose(m) {
  const g = m.ghost && m.ghost.g; if (!g || m.stage !== 'race') return null;
  const f = m.raceT / 0.1, i = Math.floor(f), n = g.length / 3;
  if (i >= n - 1) return null;
  const u = f - i, a0 = g[i * 3 + 2], a1 = g[i * 3 + 5];
  return { x: g[i * 3] + (g[i * 3 + 3] - g[i * 3]) * u, y: g[i * 3 + 1] + (g[i * 3 + 4] - g[i * 3 + 1]) * u, a: a0 + wrapAng(a1 - a0) * u };
}
function drawGhost3() {
  const m = G.mission; if (!m || m.id !== 'dua') return;
  const p = ghostPose(m); if (!p || !inView(p.x, p.y, 40)) return;
  const M = VM.sport; if (!M) return;
  // a pale see-through-looking car that glows a little, with a marker over it
  instPush(M.paint, p.x, 0, p.y, p.a, 0, 0, 1, 0.55, 0.85, 1, 0.55);
  instPush(M.trim, p.x, 0, p.y, p.a, 0, 0, 1, 0.5, 0.75, 0.95, 0.4);
  qPush(QB.billA, p.x, 30, p.y, 4, ...atCell(AT.disc), 0, 1, 0.45, 0.85, 1, 0.9);
  qPush(QB.decA, p.x, 0.7, p.y, p.a, 56, 30, ...atCell(AT.soft), 0.4, 0.75, 1, 0.35);
}
