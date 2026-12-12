/* =========================================================================================
   6u-phone.js · Băng đảng phần ba: GỌI ĐIỆN CHO BĂNG
   A player in a gang (myGang(): G.gang or Trẻ Trâu) phones the gang (L, or pause menu → GỌI BĂNG)
   outside the big war: one car (or two bikes) of their own gang drives in from a road out of sight
   (callBackup, 6j-turf.js), finds the player, the crew gets out and walks along with the player,
   fighting the rival gangs that are after the player (hqFoesFor), zombies, and the police only
   when the player is wanted. After PHONE_STAY seconds (or once the player drives far away, or leaves
   the gang) they walk off and are gone. It costs PHONE_COST, one call every PHONE_CD seconds.
   In the big war L still calls the war's reinforcements (brawlCallMine, 6i-brawl.js).
   ========================================================================================= */

/* ---------- gọi điện cho băng ---------- */
const PHONE_COST = 30000, PHONE_CD = 90, PHONE_STAY = 150, PHONE_FAR = 900;
const PHONE = { crew: null, cd: 0, stayT: 0, here: false, leaving: false, n: 0, lblT: 0 };
// is this crew the one the player phoned for (and still with the player)?
const phoneCrew = c => !!c && c === PHONE.crew && !PHONE.leaving;
// why the call can't go out right now ('' = it can)
function phoneWhy() {
  const def = myGang();
  if (!def) return 'Anh chưa vào băng nào · đến trụ sở băng bấm G để gia nhập';
  if (ZG.on) return 'Đêm Zombie: đàn em không dám ra đường';
  if (G.over || !P.active) return 'Không gọi được lúc này';
  if (PHONE.crew && !PHONE.leaving) return PHONE.here ? 'Đàn em đang đi cùng anh rồi' : 'Đàn em đang lái xe tới, chờ chút';
  if (PHONE.cd > 0) return 'Chờ ' + Math.ceil(PHONE.cd) + ' giây nữa mới gọi tiếp được';
  if (G.money < rankCost(PHONE_COST)) return 'Cần ' + fmtMoney(rankCost(PHONE_COST)) + ' để gọi đàn em';
  return '';
}
// a ring tone: two short double rings
function sfxPhone() {
  if (typeof tone !== 'function') return;
  const t = now0();
  for (const d of [0, 0.5]) { tone(1320, 0.12, 0.07, 'sine', t + d); tone(1660, 0.12, 0.05, 'sine', t + d); tone(1320, 0.12, 0.07, 'sine', t + d + 0.16); tone(1660, 0.12, 0.05, 'sine', t + d + 0.16); }
}
// L: in the big war the war's reinforcements, otherwise a carload of the player's own gang
function gangPhone() {
  if (BRAWL.on) return brawlCallMine();
  const why = phoneWhy(); if (why) { toast(why, 2.5); sfxFail(); return false; }
  const def = myGang();
  const crew = callBackup(def, P.x, P.y, { chase: true, force: true });
  if (!crew) { toast('Xe đàn em không tìm được đường tới chỗ anh · ra gần đường lớn rồi gọi lại', 2.8); sfxFail(); return false; }
  crew.mine = true;
  // a high rank: a second carload, one crew with the first (6w-ranks.js)
  if (rankCars() > 1) {
    const c2 = callBackup(def, P.x, P.y, { chase: true, force: true });
    if (c2) {
      for (const e of c2.members) { e.crew = crew; e.slot = crew.members.length; crew.members.push(e); }
      for (const v of TURF.cars) if (v.backup === c2) v.backup = crew;
      GANG.crews.splice(GANG.crews.indexOf(c2), 1);
    }
  }
  if (rankHpK() > 1) for (const e of crew.members) { e.max = Math.round(e.max * rankHpK()); e.hp = e.max; }
  for (const v of TURF.cars) if (v.backup === crew) v.phone = true;
  const cost = rankCost(PHONE_COST);
  Object.assign(PHONE, { crew, cd: PHONE_CD * rankCdK(), stayT: PHONE_STAY, here: false, leaving: false });
  PHONE.n++; G.gangPhones = (G.gangPhones || 0) + 1;
  G.money -= cost; P.phoneT = 2.4;
  floatText(P.x, P.y - 14, '-' + fmtMoney(cost), '#ff8a8a');
  sfxPhone();
  toast('Đã gọi băng ' + def.name + ' · ' + crew.members.length + ' đàn em đang lái xe tới', 3);
  return true;
}
// the crew walks off: somewhere away from the player, gone once out of sight
function phoneDismiss(msg) {
  const c = PHONE.crew; if (!c || PHONE.leaving) return;
  PHONE.leaving = true; c.mine = false;
  const a = Math.atan2(c.y - P.y, c.x - P.x) || rr(0, TAU);
  const s = gangSpot(P.x + Math.cos(a) * 520, P.y + Math.sin(a) * 520, 0, 160, false);
  if (s) { c.x = s.x; c.y = s.y; }
  c.moveT = 1e9;
  if (msg) toast(msg, 2.6);
}
function phoneUpdate(dt) {
  if (P.phoneT > 0) P.phoneT -= dt;
  if (PHONE.cd > 0) PHONE.cd -= dt;
  phoneLabel(dt);
  const c = PHONE.crew; if (!c) return;
  if (!GANG.crews.includes(c)) { PHONE.crew = null; return; }
  const live = gangAlive(c.members);
  if (PHONE.leaving) {
    // walking off: each one goes once out of sight and away from the player
    for (const e of c.members) if (!e.inCar && !inView(e.x, e.y, 30) && dist(e.x, e.y, P.x, P.y) > 350) e.gone = true;
    if (c.members.every(e => e.gone)) PHONE.crew = null;
    return;
  }
  // left the gang (or joined another): they go home
  if (myGang() !== c.def) { phoneDismiss('Đàn em băng ' + c.def.name + ' bỏ về'); return; }
  const coming = TURF.cars.filter(v => v.backup === c && v.riders.length);
  if (coming.length) {
    // still on the way: the car keeps after the player even while the player drives around
    for (const v of coming) if (P.car && dist(v.x, v.y, P.x, P.y) > 100) v.callT = 0;
    return;
  }
  if (!PHONE.here) {
    PHONE.here = true;
    const e = live[0]; if (e) say(e, pick(['Đại ca gọi là có mặt!', 'Anh em tới rồi đây!', 'Ai động vào anh, bọn em xử!']), true);
    toast('Đàn em băng ' + c.def.name + ' đã tới · đi cùng anh trong ' + Math.round(PHONE_STAY / 60 * 10) / 10 + ' phút', 2.8);
  }
  if (!live.length) { phoneDismiss(); return; }
  PHONE.stayT -= dt;
  const d = dist(c.mx || c.x, c.my || c.y, P.x, P.y);
  if (PHONE.stayT <= 0) { phoneDismiss('Đàn em băng ' + c.def.name + ' về lại địa bàn'); return; }
  if (d > PHONE_FAR || G.over) { phoneDismiss('Anh đi xa quá, đàn em về lại địa bàn'); return; }
  // walking along: the crew's spot is a little behind the player (moved only once the player has
  // gone a bit, so they do not shuffle about); 'hang' (gangMove) stands them round it
  if (!P.car || Math.hypot(P.car.vx || 0, P.car.vy || 0) < 30) {
    const bx = P.x - Math.cos(P.a) * 30, by = P.y - Math.sin(P.a) * 30;
    if (dist(bx, by, c.x, c.y) > 28) { c.x = bx; c.y = by; }
  }
  // far behind (the player ran off): they hurry
  for (const e of live) e.spd = e.spd0 || (e.spd0 = e.spd), e.spd = dist(e.x, e.y, P.x, P.y) > 140 ? e.spd0 * 1.35 : e.spd0;
}
// the objective line while the crew is coming or walking with the player
function phoneObjective() {
  const c = PHONE.crew; if (!c || PHONE.leaving) return null;
  if (!PHONE.here) {
    const v = TURF.cars.find(v => v.backup === c && v.riders.length);
    const d = v ? Math.round(dist(v.x, v.y, P.x, P.y) * 0.1) : 0;
    return ['Đàn em băng <b>' + c.def.name + '</b> đang lái xe tới', (v ? 'CÒN ' + d + ' M · ' : '') + 'GỌI ĐIỆN CHO BĂNG'];
  }
  const n = gangAlive(c.members).length, t = Math.max(0, Math.ceil(PHONE.stayT));
  return ['<b>' + n + '</b> đàn em băng ' + c.def.name + ' đi cùng anh', 'CÒN ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + ' · HỌ ĐÁNH BĂNG KHÁC ĐANG ĐUỔI ANH'];
}
// the pause menu button: shown when the player is in a gang
function phoneLabel(dt) {
  if ((PHONE.lblT -= dt) > 0) return;
  PHONE.lblT = 0.5;
  const b = document.getElementById('pPhone'); if (!b) return;
  const def = myGang();
  b.hidden = !def || BRAWL.on;
  if (!def) return;
  const why = phoneWhy();
  b.textContent = why && PHONE.crew && !PHONE.leaving ? (PHONE.here ? 'ĐÀN EM ĐANG ĐI CÙNG ANH' : 'ĐÀN EM ĐANG TỚI') : PHONE.cd > 0 ? 'GỌI BĂNG · CHỜ ' + Math.ceil(PHONE.cd) + ' GIÂY' : 'GỌI BĂNG ' + def.name.toUpperCase() + ' (L) · ' + fmtMoney(rankCost(PHONE_COST));
}
// the maps: the called car (gold, pulsing) and, on the big map, a tip
function drawPhoneMinimap(blip) {
  const c = PHONE.crew; if (!c || PHONE.leaving) return;
  for (const v of TURF.cars) if (v.backup === c && v.riders.length) blip(v.x, v.y, '#ffd34d', 3.2, true);
}
function drawPhoneMap(c, X, Y, u, mapHit) {
  const cr = PHONE.crew; if (!cr || PHONE.leaving) return;
  for (const v of TURF.cars) if (v.backup === cr && v.riders.length) {
    const k = ((G.t * 1.2) + v.id * 0.37) % 1, x = X(v.x), y = Y(v.y);
    c.strokeStyle = '#ffd34d'; c.globalAlpha = 1 - k; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, (4 + k * 10) * u, 0, TAU); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = '#ffd34d'; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 1.4 * u; c.beginPath(); c.arc(x, y, 4.5 * u, 0, TAU); c.fill(); c.stroke();
    mapHit(x, y, 8 * u, 'ĐÀN EM BĂNG ' + cr.def.name.toUpperCase() + ' · ' + (v.type === 'moto' ? 'xe máy' : 'ô tô') + ' chở ' + v.riders.length + ' người · còn ' + Math.round(dist(v.x, v.y, P.x, P.y) * 0.1) + ' m');
  }
}
document.getElementById('pPhone').addEventListener('click', () => { closePause(); gangPhone(); });
