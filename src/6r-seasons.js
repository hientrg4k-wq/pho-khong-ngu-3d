'use strict';
/* ---------- seasons (the user asked: weather by season) ----------
   Hà Nội's four: XUÂN (Feb–Apr: drizzle, morning fog, damp "nồm" streets), HẠ (May–Aug: hot, showers and
   storms in the evening), THU (Sep–Oct: clear, cool), ĐÔNG (Nov–Jan: cold, grey, the north-east monsoon
   wind, foggy mornings). By the real month unless picked in the menu (MÙA, saved pkn-season). The
   season sets the odds of each kind of weather (naturalWeather), the wind, a floor for wet roads in
   spring, the tint of the daylight (seasonLight), what people wear (seasonLook) and the temperature
   on the HUD (tempNow). */
const SEASONS = {
  xuan: { name: 'XUÂN', say: 'Mùa xuân: mưa phùn, nồm ẩm', t: [17, 24], fog: 0.45, fogTo: 10, wind: 0, wet: 0.3, w: { clear: 0.22, cloudy: 0.3, drizzle: 0.38, rain: 0.08, storm: 0.02 }, eve: 0, light: [1, 1.02, 0.97], fit: 0.3, warm: 0.4, hat: 0.12 },
  ha: { name: 'HẠ', say: 'Mùa hè: nắng nóng, chiều tối hay giông', t: [27, 36], fog: 0.04, fogTo: 7, wind: 0, wet: 0, w: { clear: 0.46, cloudy: 0.12, drizzle: 0.03, rain: 0.14, storm: 0.05 }, eve: 1, light: [1.07, 1.02, 0.92], fit: 0.3, warm: 0, hat: 0.24 },
  thu: { name: 'THU', say: 'Mùa thu: trời trong, se lạnh', t: [21, 29], fog: 0.15, fogTo: 8, wind: 0.05, wet: 0, w: { clear: 0.62, cloudy: 0.2, drizzle: 0.06, rain: 0.1, storm: 0.02 }, eve: 0.3, light: [1.05, 0.99, 0.88], fit: 0.25, warm: 0.2, hat: 0.12 },
  dong: { name: 'ĐÔNG', say: 'Mùa đông: rét, gió mùa đông bắc', t: [11, 18], fog: 0.35, fogTo: 10, wind: 0.22, wet: 0, w: { clear: 0.34, cloudy: 0.46, drizzle: 0.16, rain: 0.04, storm: 0 }, eve: 0, light: [0.9, 0.95, 1.05], fit: 0.5, warm: 1, hat: 0.04 },
};
const SEASON_ORDER = ['auto', 'xuan', 'ha', 'thu', 'dong'];
const SEASON = { pick: 'auto', lock: null };
try { const s = localStorage.getItem('pkn-season'); if (SEASON_ORDER.includes(s)) SEASON.pick = s; } catch (e) { /* storage unavailable */ }
function seasonOfMonth(m) { return m >= 2 && m <= 4 ? 'xuan' : m >= 5 && m <= 8 ? 'ha' : m >= 9 && m <= 10 ? 'thu' : 'dong'; }
function seasonKey() {
  if (SEASON.lock && SEASONS[SEASON.lock]) return SEASON.lock;
  if (SEASON.pick !== 'auto' && SEASONS[SEASON.pick]) return SEASON.pick;
  return seasonOfMonth(new Date().getMonth() + 1);
}
function season() { return SEASONS[seasonKey()]; }
// the season's odds for one 3-hour slot of the natural weather (called from naturalWeather in 2-game.js)
function seasonWeather(h, day, slot) {
  const S = season(), r = hash3(day, slot, 71) % 1000 / 1000;
  if (h >= 4 && h < S.fogTo && r < S.fog) return 'fog';
  const eve = h >= 15 && h < 23 ? S.eve : 0;
  const table = [['clear', S.w.clear], ['cloudy', S.w.cloudy], ['drizzle', S.w.drizzle], ['rain', S.w.rain * (1 + eve)], ['storm', S.w.storm * (1 + eve * 1.6)]];
  let tot = 0; for (const t of table) tot += t[1];
  let x = (hash3(day, slot, 113) % 1000 / 1000) * tot;
  for (const t of table) { x -= t[1]; if (x < 0) return t[0]; }
  return 'clear';
}
// degrees: the season's low at 5 in the morning, its high at 2 in the afternoon, colder in rain and wind
function tempNow() {
  const S = season(), h = ((G.clock / 60) % 24 + 24) % 24;
  const k = 0.5 - 0.5 * Math.cos(((h - 5 + 24) % 24) / 9 * Math.PI);
  const day = h >= 5 && h <= 14 ? k : 0.5 + 0.5 * Math.cos(((h - 14 + 24) % 24) / 15 * Math.PI);
  return Math.round(S.t[0] + (S.t[1] - S.t[0]) * day - (G.rain || 0) * 4 - (G.wind || 0) * 2 - (G.fog || 0) * 1.5 + (typeof northTempAdj === 'function' ? northTempAdj(cam.x, cam.y) : 0));   // the snow mountains are cold, the volcano hot (1e-north.js)
}
// daylight tinted by the season: golden in autumn, harsh in summer, cold and pale in winter
function seasonLight() {
  const L = season().light, d = 1 - (R3.night || 0);
  if (d <= 0) return;
  const k = c => 1 + (c - 1) * d;
  R3.sunCol = [R3.sunCol[0] * k(L[0]), R3.sunCol[1] * k(L[1]), R3.sunCol[2] * k(L[2])];
  R3.sky = [R3.sky[0] * k((L[0] + 2) / 3), R3.sky[1] * k((L[1] + 2) / 3), R3.sky[2] * k((L[2] + 2) / 3)];
}
// what a passer-by wears: jackets and hoodies in winter, shorts and tops in summer, conical hats in the sun
const WARM_FITS = ['nam_ao_khoac', 'nam_hoodie_trang'], COOL_FITS = ['nam_bong_ro', 'nu_ao_den', 'nu_quan_trang', 'nu_vay_den', 'nam_ao_den', 'nam_ao_polo'];
function seasonLook() {
  const vn = vnLook(); if (vn) return vn;   // áo dài, áo bà ba + nón lá, xe ôm (6zo-nguoiviet.js)
  const S = season();
  if (Math.random() < S.fit) {
    const warm = Math.random() < S.warm;
    return fitLook(pick(warm ? WARM_FITS : S.warm >= 1 ? WARM_FITS : COOL_FITS));
  }
  return { shirt: pick(SHIRTS), pants: pick(PANTS), skin: pick(SKINS), hair: pick(HAIRS), hat: Math.random() < S.hat };
}
let SEASON_SAID = null;
function seasonTick() {
  const k = seasonKey();
  if (SEASON_SAID !== k) { if (SEASON_SAID !== null && G.state === 'play') toast(SEASONS[k].say, 3); SEASON_SAID = k; }
}

/* ---------- the day's rhythm (the user asked: a daily schedule) ----------
   How busy the streets are by the hour (SCHED_HOURS: cars, people, share of motorbikes): the morning
   and evening rush (7–9, 17–19) jams the roads with bikes, the lunch lull, a lively evening, the
   empty streets of the small hours, early risers out walking at dawn. spawnerTick (2-game.js) scales
   how many cars and people it keeps by schedK(); randTrafficType takes more bikes in a rush. Tests lock it
   at 1 (SCHED.lock). The HUD tells when the rush starts and ends. */
const SCHED_HOURS = [
  // [from hour, cars, people, extra bike share, name shown when it starts]
  [0, 0.3, 0.22, 0, 'Đêm khuya, phố vắng'],
  [5, 0.45, 0.6, 0, 'Trời sáng, người ra đường tập thể dục'],
  [7, 1.4, 1.15, 0.25, 'Giờ cao điểm sáng: đường đông xe'],
  [9, 1, 1, 0, ''],
  [11, 0.8, 0.85, 0, 'Giờ nghỉ trưa'],
  [13.5, 1, 1, 0, ''],
  [17, 1.45, 1.2, 0.25, 'Giờ cao điểm chiều: tan tầm, kẹt xe'],
  [19, 1.05, 1.15, 0.1, 'Buổi tối: phố đông người đi chơi'],
  [22.5, 0.6, 0.55, 0, 'Khuya rồi, phố thưa dần'],
];
const SCHED = { lock: false, said: null };
function schedNow() {
  const h = ((G.clock / 60) % 24 + 24) % 24;
  let cur = SCHED_HOURS[0]; for (const r of SCHED_HOURS) if (h >= r[0]) cur = r;
  return cur;
}
function schedK(which) { if (SCHED.lock) return 1; const r = schedNow(); return Math.min(which === 'peds' ? r[2] : r[1], LOWEND ? 1.12 : 1.5); }   // weak phones: a lighter rush
function schedMoto() { return SCHED.lock ? 0 : schedNow()[3]; }
function schedTick() {
  if (SCHED.lock || G.state !== 'play') return;
  const r = schedNow();
  if (SCHED.said !== r) { if (SCHED.said !== null && r[4]) toast(r[4], 3); SCHED.said = r; }
}
SEASON_ON = true;
