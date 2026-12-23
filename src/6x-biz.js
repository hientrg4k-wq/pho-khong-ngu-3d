/* =========================================================================================
   6x-biz.js · Băng đảng phần sáu: CƠ SỞ LÀM ĂN CỦA BĂNG
   Four businesses on city pavements (BIZ: quán karaoke, xưởng độ xe, kho hàng, tiệm cầm đồ), each
   opened at a rank in the gang (6w-ranks.js). G in the ring opens the screen (#bizScreen): buy, collect
   the money that piled up (B.cash, only while in a gang, up to a cap), upgrade (B.lv 1–3). Now and then a
   rival gang comes to smash one (BIZR): get there and beat them, or lose the cash and the business shuts
   for a while. Leaving the gang loses the businesses. Saved with the gang (hqSaveData, key 'biz').
   ========================================================================================= */

/* ---------- cơ sở làm ăn ---------- */
const BIZ_KINDS = [
  { k: 'karaoke', name: 'QUÁN KARAOKE', rank: 0, price: 120000, pay: 2500, col: '#ff4fd8', what: 'hát hò, bán bia' },
  { k: 'xuong', name: 'XƯỞNG ĐỘ XE', rank: 1, price: 200000, pay: 4000, col: '#3fc1ff', what: 'độ xe, sơn xe cho khách' },
  { k: 'kho', name: 'KHO HÀNG', rank: 2, price: 300000, pay: 6000, col: '#ffb23e', what: 'cất hàng cho băng' },
  { k: 'camdo', name: 'TIỆM CẦM ĐỒ', rank: 3, price: 400000, pay: 8000, col: '#7ddf5a', what: 'cầm đồ, cho vay' },
];
const BIZ_TICK = 30;        // seconds: the money one level of a business makes (kind.pay) in that time
const BIZ_CAP = 20;         // the cash waits up to this many ticks (10 minutes) then stops piling up
const BIZ_LV = 3;
const BIZ_SHUT = 300;       // a business lost to a raid is shut this long
const BIZ_DEFEND = 40000;   // a raid beaten off: this × the business's level
// the spots: a pavement of a city block, far from the HQs, shops, contacts and paint shops, and each other.
// Their own random numbers (mulberry32), so the city's srand is not touched.
const BIZ = (() => {
  const rnd = mulberry32(7731), out = [], keep = [];
  for (const H of GANG_HQ) keep.push(H); for (const S of SHOPS) keep.push(S); for (const c of CONTACTS) keep.push(c); for (const z of paintZones) keep.push(z);
  const regs = landRegions.filter(r => DEST_TYPES.includes(r.type) && r.loop.x0 > 200 && r.loop.x1 < SPAN - 200 && r.loop.y0 > 200 && r.loop.y1 < SPAN - 200);
  const p = { x: 0, y: 0, dx: 0, dy: 0 };
  for (const K of BIZ_KINDS) {
    for (let tries = 0; tries < 400; tries++) {
      const r = regs[Math.floor(rnd() * regs.length)], L = r.loop;
      loopPos(L, rnd() * 2 * (L.x1 - L.x0 + L.y1 - L.y0), p);
      const far = tries < 300 ? 300 : 180;
      if (keep.some(o => dist(o.x, o.y, p.x, p.y) < far) || out.some(o => dist(o.x, o.y, p.x, p.y) < (tries < 300 ? 900 : 500))) continue;
      if (onRoadway(p.x, p.y) || solidAt(p.x, p.y)) continue;
      out.push({ K, name: K.name, col: K.col, x: p.x, y: p.y, r: 34, own: false, lv: 1, cash: 0, shutT: 0 });
      break;
    }
  }
  return out;
})();
const BIZR = { t: 420, on: null };      // the next raid on one of the player's businesses, and the raid going on
function bizNear() {
  if (!P.active || P.car || P.downT > 0 || G.over) return null;
  for (const B of BIZ) if (dist(P.x, P.y, B.x, B.y) < B.r) return B;
  return null;
}
const bizCap = B => B.K.pay * B.lv * BIZ_CAP;
const bizUpCost = B => Math.round(B.K.price * 0.6 * B.lv / 1000) * 1000;
const bizMine = () => BIZ.filter(B => B.own);
// why the player can't buy this one ('' = can)
function bizWhy(B) {
  if (!myGang()) return 'Phải vào một băng mới làm ăn được';
  if (rank() < B.K.rank) return 'Cần cấp ' + RANKS[B.K.rank].name;
  if (G.stars > 0) return 'Đang bị truy nã';
  return '';
}
function bizBuy(B) {
  if (!B || B.own) return false;
  const why = bizWhy(B); if (why) { toast(why, 2.5); sfxFail(); return false; }
  if (!pay(B.K.price)) return false;
  B.own = true; B.lv = 1; B.cash = 0; B.shutT = 0;
  G.bizBought = (G.bizBought || 0) + 1;
  bigMsg('ĐÃ MUA ' + B.name, 'Cơ sở của băng ' + myGang().name + ' · mỗi phút làm ra ' + fmtMoney(B.K.pay * 2) + ', quay lại thu tiền', 'good', 3.5);
  repGain(5, true);
  save(); bizRender();
  return true;
}
function bizCollect(B) {
  if (!B || !B.own || B.cash < 1) return 0;
  const n = Math.floor(B.cash * skK('loc')); B.cash -= Math.floor(B.cash); G.money += n; sfxCash();
  G.bizCash = (G.bizCash || 0) + n;
  toast('Thu ' + fmtMoney(n) + ' từ ' + B.name.toLowerCase(), 2.2);
  save(); bizRender();
  return n;
}
function bizUpgrade(B) {
  if (!B || !B.own || B.lv >= BIZ_LV) return false;
  if (!pay(bizUpCost(B))) return false;
  B.lv++; toast(B.name + ' lên cấp ' + B.lv + ' · làm ra nhiều tiền hơn', 2.5);
  save(); bizRender();
  return true;
}
// leaving the gang: the businesses go with it
function bizReset() { for (const B of BIZ) { B.own = false; B.lv = 1; B.cash = 0; B.shutT = 0; } bizRaidEnd(); }
function bizSaveData() { return BIZ.map(B => B.own ? [B.lv, Math.floor(B.cash), Math.ceil(B.shutT)] : 0); }
function bizRestore(d) {
  BIZ.forEach((B, i) => {
    const s = Array.isArray(d) ? d[i] : 0;
    B.own = Array.isArray(s); B.lv = B.own ? clamp(s[0] | 0, 1, BIZ_LV) : 1; B.cash = B.own ? clamp(+s[1] || 0, 0, bizCap(B)) : 0; B.shutT = B.own ? clamp(+s[2] || 0, 0, BIZ_SHUT) : 0;
  });
  BIZR.on = null; BIZR.t = rr(360, 600);
}

/* ---------- the screen (G in the ring) ---------- */
const BIZS = { open: null };
function openBiz(B) {
  BIZS.open = B; G.state = 'biz'; releaseInputs(); showScreen('bizScreen', true); bizRender();
  if (!IN.touch) document.getElementById('bizLeave').focus();
}
function closeBiz() {
  if (G.state !== 'biz') return;
  BIZS.open = null; showScreen('bizScreen', false); G.state = 'play'; sfxClick(); relock();
}
function bizRender() {
  const B = BIZS.open; if (!B) return;
  const el = id => document.getElementById(id), list = el('bizList');
  el('bizName').textContent = B.name; el('bizName').style.color = B.col;
  el('bizWho').textContent = B.own ? 'CƠ SỞ CỦA BĂNG ANH · CẤP ' + B.lv : 'CƠ SỞ LÀM ĂN';
  const perMin = B.K.pay * B.lv * 60 / BIZ_TICK;
  el('bizInfo').textContent = !B.own
    ? 'Chỗ ' + B.K.what + '. Mua về làm cơ sở của băng: mỗi phút làm ra ' + fmtMoney(B.K.pay * 60 / BIZ_TICK) + ' (cấp 1), tiền để trong két, quay lại thu. Băng khác sẽ có lúc tới phá. Rời băng là mất cơ sở. Tiền: ' + fmtMoney(G.money)
    : (B.shutT > 0 ? 'ĐANG ĐÓNG CỬA sau khi bị phá · mở lại sau ' + fmtTime(B.shutT) + '. ' : !myGang() ? 'Chưa trong băng nên không làm ra tiền. ' : 'Mỗi phút làm ra ' + fmtMoney(perMin) + '. ')
      + 'Két: ' + fmtMoney(B.cash) + ' / ' + fmtMoney(bizCap(B)) + ' (đầy thì ngừng). Tiền: ' + fmtMoney(G.money);
  list.textContent = '';
  const add = (t, fn, off, poor) => { const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = t; b.disabled = !!off; if (poor) b.classList.add('poor'); b.addEventListener('click', fn); list.append(b); };
  if (!B.own) { const why = bizWhy(B); add(why ? 'MUA · ' + why.toUpperCase() : 'MUA ' + B.name + ' · ' + fmtMoney(skPrice(B.K.price)), () => bizBuy(B), why, G.money < skPrice(B.K.price)); }
  else {
    add('THU TIỀN · ' + fmtMoney(B.cash), () => bizCollect(B), B.cash < 1);
    if (B.lv < BIZ_LV) add('NÂNG LÊN CẤP ' + (B.lv + 1) + ' · ' + fmtMoney(skPrice(bizUpCost(B))), () => bizUpgrade(B), false, G.money < skPrice(bizUpCost(B)));
    else add('ĐÃ CẤP CAO NHẤT', () => {}, true);
  }
}
document.getElementById('bizLeave').addEventListener('click', closeBiz);

/* ---------- each frame (from gangsUpdate): the money, and the raids ---------- */
function bizUpdate(dt) {
  if (ZG.on || G.state !== 'play') return;
  const inGang = !!myGang();
  for (const B of BIZ) {
    if (!B.own) continue;
    if (B.shutT > 0) { B.shutT = Math.max(0, B.shutT - dt); if (!B.shutT) toast(B.name + ' đã mở cửa lại', 2.5); continue; }
    if (inGang && !(BIZR.on && BIZR.on.B === B)) B.cash = Math.min(bizCap(B), B.cash + B.K.pay * B.lv * dt / BIZ_TICK);
  }
  bizRaidUpdate(dt);
}
const bizBusy = () => !!(TURF.atk || TURF.fight || G.mission || BRAWL.on || ZG.on || HORDE.on);
function bizRaidStart() {
  const open = bizMine().filter(B => !B.shutT); if (!open.length || !myGang()) return false;
  const B = pick(open), def = pick(GANG_DEFS.filter(d => d !== myGang()));
  BIZR.on = { B, def, t: 120, spawned: false, crews: [] };
  bigMsg(B.name + ' BỊ PHÁ', 'Băng ' + def.name + ' kéo tới phá cơ sở của anh · tới giữ trong 2:00', 'bad', 4);
  G.waypoint = { x: B.x, y: B.y }; G.gps = null; sfxFail();
  return true;
}
function bizRaidEnd() {
  const R = BIZR.on; if (!R) return;
  if (G.waypoint && dist(G.waypoint.x, G.waypoint.y, R.B.x, R.B.y) < 5) G.waypoint = null;
  BIZR.on = null; BIZR.t = rr(360, 600);
}
function bizRaidUpdate(dt) {
  const R = BIZR.on;
  if (!R) {
    if (bizMine().some(B => !B.shutT) && myGang() && !bizBusy() && (BIZR.t -= dt) <= 0) { BIZR.t = rr(360, 600); bizRaidStart(); }
    return;
  }
  const B = R.B;
  if (!myGang() || !B.own) return bizRaidEnd();
  R.t -= dt;
  if (!R.spawned && P.active && !G.over && dist(P.x, P.y, B.x, B.y) < 500) {
    // the rival crews are at the door, smashing it
    R.spawned = true; R.t = Math.max(R.t, 60);
    for (let k = 0; k < 2; k++) {
      const s = gangSpot(B.x + (k ? 45 : -45), B.y, 0, 60, false) || { x: B.x + (k ? 30 : -30), y: B.y };
      const c = spawnCrew(s.x, s.y, R.def, 4); Object.assign(c, { moveT: 1e9, home: null, called: true, hate: 60, bizRaid: true });
      R.crews.push(c); gsay(c.members[0], 'gangWar', true);
    }
  }
  if (R.spawned && R.crews.every(c => c.members.every(gangBeaten))) {
    const prize = BIZ_DEFEND * B.lv; G.money += prize; sfxCash(); G.bizDefends = (G.bizDefends || 0) + 1;
    bigMsg('ĐÃ GIỮ ĐƯỢC ' + B.name, 'Đánh lui băng ' + R.def.name + ' · +' + fmtMoney(prize), 'good', 3.6);
    repGain(8, true);
    bizRaidEnd(); save(); return;
  }
  if (R.t <= 0) {
    B.cash = 0; B.shutT = BIZ_SHUT; G.bizLost = (G.bizLost || 0) + 1;
    toast('Băng ' + R.def.name + ' đã phá ' + B.name.toLowerCase() + ' · mất tiền trong két, đóng cửa ' + fmtTime(BIZ_SHUT), 4); sfxFail();
    for (const c of R.crews) c.moveT = 0;   // they walk off
    bizRaidEnd(); save();
  }
}
function bizObjective() {
  const R = BIZR.on; if (!R) return null;
  const left = R.spawned ? R.crews.reduce((n, c) => n + c.members.filter(e => !gangBeaten(e)).length, 0) : 0, d = dist(P.x, P.y, R.B.x, R.B.y);
  return ['Giữ <b>' + R.B.name.toLowerCase() + '</b> · băng ' + R.def.name + (R.spawned ? ' còn <b>' + left + '</b>' : ' đang phá'), (d > 300 ? Math.round(d * 0.1) + ' M · ' : '') + 'CÒN ' + fmtTime(R.t)];
}

/* ---------- drawing: a ring and a star at the door, the name and the cash, icons on both maps ---------- */
function drawBiz3() {
  const t = G.t;
  for (const B of BIZ) {
    if (!inView(B.x, B.y, 80) || ringIn(B.x, B.y, B.r)) continue;
    const raid = BIZR.on && BIZR.on.B === B, c = raid && Math.floor(t * 4) % 2 ? [1, 0.23, 0.32] : rgb01(B.col), a = B.own ? 0.85 : 0.45, k = (t * 0.8) % 1;
    qPush(QB.decA, B.x, 0.8, B.y, 0, B.r * 2.2, B.r * 2.2, ...atCell(AT.ring), c[0], c[1], c[2], a);
    if (B.own) qPush(QB.decA, B.x, 0.85, B.y, 0, B.r * 2.2 * (1 + k * 0.5), B.r * 2.2 * (1 + k * 0.5), ...atCell(AT.thin), c[0], c[1], c[2], 0.45 * (1 - k));
    qPush(QB.billA, B.x, 34 + Math.sin(t * 2.5 + B.x) * 1.5, B.y, 9, ...atCell(AT.star), t * 0.6, 1, c[0], c[1], c[2], 0.95);
  }
}
function drawBizTags(c) {
  for (const B of BIZ) {
    if (!inView(B.x, B.y, 40)) continue;
    const p = project(B.x, 46, B.y, _pp); if (!p || p.w > 1400) continue;
    tagPill(B.name + (B.own ? (B.shutT > 0 ? ' · ĐÓNG CỬA' : ' · ' + fmtMoney(B.cash)) : ''), p.x, p.y, B.col, false);
  }
}
function bizIcon(c, x, y, s, B) {
  const raid = BIZR.on && BIZR.on.B === B && Math.floor(G.t * 4) % 2;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = B.own ? B.col : '#141824'; c.strokeStyle = raid ? '#ff3b52' : B.own ? '#ffd34d' : B.col; c.lineWidth = 2.2;
  c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = B.own ? '#141824' : B.col; c.font = '800 12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 0.5);
  c.restore();
}
function drawBizMap(c, pos, S0, u, mini, mapHit) {
  if (ZG.on) return;
  for (const B of BIZ) {
    let [bx, by] = pos(B.x, B.y);
    const raid = BIZR.on && BIZR.on.B === B;
    if (mini) { if (!raid && (bx < 0 || bx > S0 || by < 0 || by > S0)) continue; bx = clamp(bx, 9 * u, S0 - 9 * u); by = clamp(by, 9 * u, S0 - 9 * u); }
    bizIcon(c, bx, by, (mini ? 0.55 : 0.85) * u, B);
    if (mapHit) mapHit(bx, by, 12 * u, B.name + (B.own ? ' · cơ sở của anh, cấp ' + B.lv + ' · két ' + fmtMoney(B.cash) + (raid ? ' · ĐANG BỊ PHÁ' : '') : ' · mua được từ cấp ' + RANKS[B.K.rank].name + ' (' + fmtMoney(B.K.price) + ', G để vào)'));
  }
}
