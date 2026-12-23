/* =====================================================================
   Gang headquarters: each gang has an HQ on the map. Walk into its ring
   and press G (touch: ĐỘI) to join for 50.000₫: the player wears the
   gang's outfit and two đàn em (gang mates) follow. Crews of your own
   gang are friendly and help in a fight; rival gangs attack on sight.
   A member's HQ has services: heal + armor, ammo, hire another đàn em,
   lie low from the police (up to 3 stars), leave the gang.
   ===================================================================== */
const HQ_JOIN = 50000, HQ_HEAL = 10000, HQ_AMMO = 15000, HQ_HIRE = 20000, HQ_HIDE = 30000;
const GANG_HQ = [[2, 6, 'B'], [11, 9, 'T'], [7, 1, 'B'], [4, 12, 'B']].map(([i, j, side], k) => {
  const L = regAt(i, j).loop, mx = (L.x0 + L.x1) / 2;
  return { def: GANG_DEFS[k], idx: k, x: mx, y: side === 'T' ? L.y0 : L.y1, r: 40 };
});
gangWarsInit();
const HQ_SAY = {
  hqHi: ['Chào đại ca!', 'Anh em mình đây!', 'Có việc gì cứ gọi!'],
  hqFoe: ['Người của băng khác kìa!', 'Dám vào khu bọn tao à?', 'Xử nó!'],
  hqJoin: ['Có em đây đại ca!', 'Đi đâu em theo đó!'],
};
Object.assign(SAY, HQ_SAY);
const HQ = { guard: true, open: null, foeSaid: 0 };
// the player's gang: one of GANG_DEFS (G.gang), or Trẻ Trâu (G.tt, 6n-bikers.js; not in GANG_DEFS)
// or the player's own gang (G.own, OWN filled in 6zg-owngang.js)
const OWN = { def: null, hq: null };
function myGang() { return G.own && OWN.def ? OWN.def : G.gang >= 0 ? GANG_DEFS[G.gang] : G.tt ? BIKER_DEF : null; }
// Trẻ Trâu also count as friends once the player helped them keep their bike lot (G.ttFriend)
const friendlyCrew = c => !!c && ((!!myGang() && c.def === myGang()) || (G.ttFriend && c.def === BIKER_DEF));
const rivalCrew = c => !!c && !!myGang() && c.def !== myGang();

/* ---------- at the HQ ---------- */
function hqNear() {
  if (ZG.on || !P.active || P.car || P.downT > 0) return null;
  for (const H of GANG_HQ) if (dist(P.x, P.y, H.x, H.y) < H.r) return H;
  if (G.own && OWN.hq && OWN.def && dist(P.x, P.y, OWN.hq.x, OWN.hq.y) < OWN.hq.r) return OWN.hq;   // 6zg-owngang.js
  // Trẻ Trâu's shed at the bike lot works like an HQ (6n-bikers.js), unless the gang there is after the player
  if (BLOT.on && dist(P.x, P.y, TT_HQ.x, TT_HQ.y) < TT_HQ.r && !(BLOT.crew && BLOT.crew.hate > 0)) return TT_HQ;
  return null;
}
const hqMember = H => H.own ? !!G.own : H.tt ? !!G.tt : G.gang === H.idx;
function openHQ(H) {
  HQ.open = H; G.state = 'hq'; releaseInputs(); showScreen('hqScreen', true); hqRender();
  if (!IN.touch) document.getElementById('hqLeave').focus();
}
function closeHQ() {
  if (G.state !== 'hq') return;
  HQ.open = null; showScreen('hqScreen', false); G.state = 'play'; sfxClick(); relock();
}
function hqRender() {
  const H = HQ.open; if (!H) return;
  const el = id => document.getElementById(id), member = hqMember(H);
  el('hqName').textContent = H.tt ? 'BÃI XE BĂNG TRẺ TRÂU' : 'TRỤ SỞ BĂNG ' + H.def.name.toUpperCase() + (H.own ? ' · CỦA ANH' : '');
  el('hqName').style.color = H.def.tag;
  el('hqInfo').textContent = member
    ? (H.own ? 'Anh là đại ca băng ' + H.def.name + ', anh em ở đây nghe lệnh anh. Uy tín ' + (G.rep || 0) + '. ' : 'Anh là người của băng ' + H.def.name + '. ' + rankLine()) + (H.tt ? 'Tốp đàn em xe máy: ' + ESCORT.n + ' xe · lấy xe độ ở bãi thoải mái' : 'Đàn em: ' + mates.filter(m => m.gang === H.idx).length) + ' · Tiền: ' + fmtMoney(G.money)
    : (myGang() ? 'Anh đang ở băng ' + myGang().name + '. Gia nhập băng này thì phải rời băng cũ, đàn em cũ cũng đi theo băng cũ. ' : '')
      + (H.tt ? 'Rời băng cũ là mất hết uy tín. ' + 'Vào Trẻ Trâu: mặc đồ lòe loẹt, có một tốp đàn em đi xe máy bám theo anh (anh xuống xe thì chúng xuống đánh cùng), lấy xe độ ở bãi miễn phí. Nhưng băng khác gặp là đánh.'
        : (myGang() ? 'Rời băng cũ là mất hết uy tín. ' : '') + 'Vào băng: mặc đồng phục của băng, có 2 đàn em đi theo, anh em trong băng giúp anh đánh nhau. Nhưng băng khác gặp là đánh.');
  el('hqNews').innerHTML = (H.own ? ownBoard() + '<br><br>' : '') + gwarBoard();
  ownLabel(H);   // break away and found a gang (6zg-owngang.js)
  el('hqQuit').textContent = H.own ? 'GIẢI TÁN BĂNG' : 'RỜI BĂNG';
  el('hqJoin').hidden = member;
  const cost = hqJoinCost(H);
  el('hqJoin').textContent = (myGang() ? 'ĐỔI SANG BĂNG NÀY' : 'GIA NHẬP BĂNG') + ' · ' + (cost ? fmtMoney(cost) : 'MIỄN PHÍ (anh em đã nể anh)');
  for (const id of ['hqHeal', 'hqAmmo', 'hqHire', 'hqHide', 'hqQuit']) el(id).hidden = !member;
  el('hqHeal').textContent = 'HỒI MÁU + ÁO GIÁP · ' + fmtMoney(rankCost(HQ_HEAL));
  el('hqAmmo').textContent = 'LẤY ĐẠN CHO SÚNG ĐANG CÓ · ' + fmtMoney(rankCost(HQ_AMMO));
  if (H.tt) {
    el('hqHire').textContent = ESCORT.n >= ESCORT.max ? 'TỐP ĐÃ ĐỦ ' + ESCORT.max + ' XE' : 'THÊM 1 XE ĐÀN EM · ' + fmtMoney(rankCost(HQ_HIRE));
    el('hqHire').disabled = ESCORT.n >= ESCORT.max;
  } else {
    el('hqHire').textContent = mates.length >= MATE_MAX ? 'ĐỘI ĐÃ ĐỦ ' + MATE_MAX + ' NGƯỜI' : 'THUÊ THÊM ĐÀN EM · ' + fmtMoney(rankCost(HQ_HIRE));
    el('hqHire').disabled = mates.length >= MATE_MAX;
  }
  el('hqHide').textContent = G.stars === 0 ? 'LÁNH MẶT CẢNH SÁT (chưa bị truy nã)' : G.stars > 3 ? 'LÁNH MẶT: TRUY NÃ QUÁ GẮT (trên 3 sao)' : 'LÁNH MẶT CẢNH SÁT · ' + fmtMoney(rankCost(HQ_HIDE));
  el('hqHide').disabled = G.stars === 0 || G.stars > 3;
  bossJobLabel(H);   // việc từ đại ca (6v-bossjobs.js)
  // đàn em giữ khu (6zg-owngang.js)
  const why = zgdWhy(), gd = zgdTotal();
  el('hqPost').hidden = !member || H.tt; el('hqRecall').hidden = !member || H.tt || !gd;
  el('hqPost').textContent = why ? 'CỬ ĐÀN EM GIỮ KHU (' + why + ')' : 'CỬ 1 ĐÀN EM GIỮ KHU · đang giữ ' + gd + ' người';
  el('hqPost').disabled = !!why;
  el('hqRecall').textContent = mates.length >= MATE_MAX ? 'GỌI ĐÀN EM GIỮ KHU VỀ (đội đã đủ)' : 'GỌI ' + gd + ' ĐÀN EM GIỮ KHU VỀ';
  el('hqRecall').disabled = mates.length >= MATE_MAX;
}
function gangLookFor(idx) { const d = idx === 'tt' ? BIKER_DEF : idx === 'own' ? OWN.def : GANG_DEFS[idx]; return { ...(idx === 'tt' ? { emo: 1, hair2: '#ff3b6b' } : {}), shirt: d.shirt, pants: d.pants, skin: P.look.skin, hair: idx === 'tt' ? '#ffd400' : P.look.hair, hat: false }; }
// joining Trẻ Trâu costs TT_JOIN, nothing for a friend who helped keep their lot
const TT_JOIN = 25000;
const hqJoinCost = H => H.tt ? (G.ttFriend ? 0 : TT_JOIN) : HQ_JOIN;
// a đàn em: a teammate in the gang's outfit and cap, armed
function hireGangMate(idx) {
  if (mates.length >= MATE_MAX) return null;
  const D = idx === 'own' ? OWN.def : GANG_DEFS[idx]; if (!D) return null;
  const used = mates.map(m => m.name), names = MATE_NAMES.filter(n => !used.includes(n));
  const s = freeSpotNear(P.x, P.y, 20, 60, false) || { x: P.x + 18, y: P.y };
  const m = makeAlly('mate', s.x, s.y, D.look ? D.look() : gangLook(D), { name: pick(names.length ? names : MATE_NAMES), trait: pick(['xathu', 'lieu', 'canchien']), spd: 132, gang: idx, capCol: D.cap });
  allyGive(m, pick(['pistol', 'smg', 'pistol', 'machete']));
  if (rankHpK() > 1) { m.hp0 = m.max; m.max = m.hp = Math.round(m.max * rankHpK()); }   // a high rank's đàn em are tougher (6w-ranks.js)
  m.slot = mates.length; mates.push(m); say(m, 'hqJoin', true);
  return m;
}
function leaveGang() {
  if (myGang()) { repReset(); bizReset(); }   // the uy tín (6w-ranks.js) and the businesses (6x-biz.js) stay with the gang
  if (G.own) { ownDisband(); return; }   // 6zg-owngang.js
  if (G.tt) { G.tt = false; escortDismiss(); if (G.ownLook) { P.look = G.ownLook; G.ownLook = null; } return; }
  if (G.gang < 0) return;
  const old = G.gang;
  for (const m of mates) if (m.gang === old && m.state !== 'down') { m.state = 'leave'; m.kind = 'leaver'; soldiers.push(Object.assign(m, { removeT: 0 })); }
  for (let k = mates.length - 1; k >= 0; k--) if (mates[k].gang === old) mates.splice(k, 1);
  mates.forEach((m, i) => { m.slot = i; });
  G.gang = -1; if (G.ownLook) { P.look = G.ownLook; G.ownLook = null; }
}
function joinGang(H) {
  if (H.tt) { joinTT(); return; }
  if (G.money < HQ_JOIN) { toast('Không đủ tiền · cần ' + fmtMoney(HQ_JOIN)); sfxFail(); return; }
  leaveGang();
  G.money -= HQ_JOIN; G.gang = H.idx;
  G.ownLook = P.look; P.look = gangLookFor(H.idx);
  for (const c of GANG.crews) if (c.def === H.def) c.hate = 0;
  let n = 0; for (let k = 0; k < 2; k++) if (hireGangMate(H.idx)) n++;
  fadeFlash(); sfxPickup();
  toast('Anh đã vào băng ' + H.def.name + (n ? ' · ' + n + ' đàn em đi theo' : ' · đội đã đủ người, chưa có đàn em'), 3.5);
  toast('Băng khác gặp anh là đánh · anh em trong băng sẽ giúp', 3.5);
  save(); hqRender();
}
function joinTT() {
  const cost = hqJoinCost(TT_HQ);
  if (G.money < cost) { toast('Không đủ tiền · cần ' + fmtMoney(cost)); sfxFail(); return; }
  leaveGang();
  G.money -= cost; G.tt = true; G.ttFriend = true;
  G.ownLook = P.look; P.look = gangLookFor('tt');
  for (const c of GANG.crews) if (c.def === BIKER_DEF) c.hate = 0;
  ESCORT.t = 2;
  const e = BLOT.crew && gangAlive(BLOT.crew.members)[0]; if (e) say(e, 'bkJoin', true);
  fadeFlash(); sfxPickup();
  toast('Anh đã vào băng Trẻ Trâu · một tốp ' + ESCORT.n + ' xe máy sẽ bám theo anh', 3.5);
  toast('Lấy xe ở bãi là xe độ · băng khác gặp anh là đánh', 3.5);
  save(); hqRender();
}
document.getElementById('hqJoin').addEventListener('click', () => { if (HQ.open) joinGang(HQ.open); });
document.getElementById('hqHeal').addEventListener('click', () => {
  if (P.hp >= PLAYER_HP && P.armor >= 60) { toast('Anh đang khỏe, không cần hồi'); return; }
  if (!pay(rankCost(HQ_HEAL))) return;
  P.hp = PLAYER_HP; P.armor = Math.max(P.armor || 0, 60);
  for (const m of mates) if (m.state !== 'down') m.hp = m.max;
  sfxPickup(); toast('Đã hồi máu, mặc áo giáp · đàn em cũng được băng bó'); hqRender();
});
document.getElementById('hqAmmo').addEventListener('click', () => {
  if (!pay(rankCost(HQ_AMMO))) return;
  let any = false;
  for (const k of GUNS) if (P.ammo[k] > 0) { P.ammo[k] += WEAP[k].pick * 2; any = true; }
  if (!any) { P.ammo.pistol = (P.ammo.pistol || 0) + WEAP.pistol.pick * 3; if (P.weapon === 'fist') P.weapon = 'pistol'; }
  for (const m of mates) if (!m.inf && !WEAP[m.weapon].melee) m.ammo[m.weapon] = (m.ammo[m.weapon] || 0) + WEAP[m.weapon].pick * 2;
  sfxCock(); toast(any ? 'Đã nạp thêm đạn cho mọi khẩu súng' : 'Được cấp một khẩu súng lục và đạn'); hqRender();
});
document.getElementById('hqPost').addEventListener('click', () => { if (zgdPost()) { hqRender(); save(); } });
document.getElementById('hqRecall').addEventListener('click', () => { if (zgdRecall()) { hqRender(); save(); } });
document.getElementById('hqHire').addEventListener('click', () => {
  if (G.tt && HQ.open && HQ.open.tt) {
    if (ESCORT.n >= ESCORT.max || !pay(rankCost(HQ_HIRE))) return;
    ESCORT.n++; if (ESCORT.p) escortDismiss(); ESCORT.t = 1.5;
    toast('Tốp đàn em giờ có ' + ESCORT.n + ' xe · đang tới', 2.5); save(); hqRender(); return;
  }
  const gi = G.own ? 'own' : G.gang;
  if (mates.length >= MATE_MAX || gi === -1) return;
  if (!pay(rankCost(HQ_HIRE))) return;
  const m = hireGangMate(gi); if (m) toast(m.name + ' vào đội · ' + mates.length + '/' + MATE_MAX);
  save(); hqRender();
});
document.getElementById('hqHide').addEventListener('click', () => {
  if (G.stars === 0 || G.stars > 3) return;
  if (!pay(rankCost(HQ_HIDE))) return;
  setStars(0); fadeFlash(); toast('Anh em giấu anh trong trụ sở · cảnh sát mất dấu'); hqRender();
});
document.getElementById('hqQuit').addEventListener('click', () => {
  const name = myGang() ? myGang().name : '';
  const own = !!G.own;
  leaveGang(); save(); sfxClick(); toast((own ? 'Anh đã giải tán băng ' : 'Anh đã rời băng ') + name); if (own) closeHQ(); else hqRender();   // the own HQ is gone with the gang
});
document.getElementById('hqLeave').addEventListener('click', closeHQ);

/* ---------- each frame: guards at the HQs, friends and enemies on the street ---------- */
function hqUpdate(dt) {
  if (ZG.on || G.state === 'title' || !P.active) return;
  cbUpdate(dt); ciTick(dt); cbFire(dt);   // the bases and the bike yard (6zzf-cancu.js)
  // a few members stand guard at an HQ the camera is near
  for (const H of GANG_HQ) {
    if (!HQ.guard || dist(cam.x, cam.y, H.x, H.y) > 750 || tcFallen(H.idx) || TC.st === 3 && TC.H === H && TC.s3) continue;
    if (H.cb && CB.on) { cbCrews(H); continue; }
    // a busy HQ: two crews of five stand guard on either side
    for (let k = GANG.crews.filter(c => c.hq === H).length; k < 2; k++) {
      const s = gangSpot(H.x + (k ? 40 : -40), H.y, 10, 45, false) || { x: H.x + (k ? 30 : -30), y: H.y - 30 };
      const c = spawnCrew(s.x, s.y, H.def, 5); c.hq = H; c.moveT = 1e9;
    }
  }
  const O = OWN.hq;
  if (G.own && O && OWN.def && HQ.guard && dist(cam.x, cam.y, O.x, O.y) < 750 && !GANG.crews.some(c => c.hq === O)) {
    const s = gangSpot(O.x + 36, O.y, 10, 45, false) || { x: O.x + 30, y: O.y - 30 };
    const c = spawnCrew(s.x, s.y, OWN.def, 4); c.hq = O; c.moveT = 1e9;
  }
  if (HQ.foeSaid > 0) HQ.foeSaid -= dt;
  if (!myGang() || !playerTargetable()) return;
  // rival crews attack on sight
  for (const c of GANG.crews) {
    if (!rivalCrew(c) || c.hate > 0 || c.biker) continue;
    for (const e of gangAlive(c.members)) {
      if (dist(e.x, e.y, P.x, P.y) > 330 || !hasLOS(e.x, e.y, P.x, P.y)) continue;
      say(e, 'hqFoe', true); gangProvoke(c);
      if (HQ.foeSaid <= 0) { HQ.foeSaid = 20; toast('Băng ' + c.def.name + ' nhận ra anh là người của ' + myGang().name + '!', 3); }
      break;
    }
  }
}
// rival gangers a friendly crew fights for the player
function hqFoesFor(e, out) {
  if (!friendlyCrew(e.crew)) {
    // a rival crew that is after the player also goes for the player's gang
    if (e.crew && e.crew.hate > 0 && myGang()) for (const g of gangers) if (g.state !== 'down' && friendlyCrew(g.crew)) out.push(g);
    return;
  }
  for (const g of gangers) if (g.state !== 'down' && g.crew && g.crew.hate > 0 && rivalCrew(g.crew)) out.push(g);
}

/* ---------- drawing: a ring and a star in the gang's colour, the name above ---------- */
function drawHQ3() {
  drawShops3();
  drawBossJob3();
  drawBiz3();
  drawStory3();
  drawCap3();
  if (ZG.on) return;
  drawTurf3();
  const t = G.t;
  for (const H of hqList()) {
    if (!inView(H.x, H.y, 80) || ringIn(H.x, H.y, H.r)) continue;
    const c = rgb01(H.def.tag), k = (t * 0.8) % 1, mine = hqMember(H);
    qPush(QB.decA, H.x, 0.8, H.y, 0, H.r * 2.2, H.r * 2.2, ...atCell(AT.ring), c[0], c[1], c[2], mine ? 0.95 : 0.75);
    qPush(QB.decA, H.x, 0.85, H.y, 0, H.r * 2.2 * (1 + k * 0.5), H.r * 2.2 * (1 + k * 0.5), ...atCell(AT.thin), c[0], c[1], c[2], 0.45 * (1 - k));
    qPush(QB.billA, H.x, 36 + Math.sin(t * 2.5) * 1.5, H.y, 10, ...atCell(AT.star), t * 0.6, 1, c[0], c[1], c[2], 0.95);
  }
}
function drawHQTags(c) {
  drawShopTags(c);
  drawBizTags(c);
  drawStoryTags(c);
  drawCapTags(c);
  if (ZG.on) return;
  for (const H of hqList()) {
    if (!inView(H.x, H.y, 40)) continue;
    const p = project(H.x, 48, H.y, _pp); if (!p || p.w > 1400) continue;
    tagPill((hqMember(H) ? '★ ' : '') + 'TRỤ SỞ BĂNG ' + H.def.name.toUpperCase(), p.x, p.y, H.def.tag, false);
  }
}
// map icon: a shield in the gang's colour (a star inside when it is the player's gang)
function hqIcon(c, x, y, s, H) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = H.def.shirt === '#17171c' ? '#2a2a33' : H.def.shirt; c.strokeStyle = H.def.tag; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.lineTo(8, 1); c.quadraticCurveTo(8, 7, 0, 10); c.quadraticCurveTo(-8, 7, -8, 1); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = H.def.tag;
  if (hqMember(H)) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 5.6; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
  else { c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('B', 0, 0); }
  c.restore();
}

/* ---------- saving ---------- */
function hqSaveData() { return { zgd: zonesGdData(), g: G.gang, tt: !!G.tt, ttf: !!G.ttFriend, ttn: ESCORT.n, look: G.ownLook || null, z: zonesSaveData(), rep: G.rep || 0, bj: G.bossJobN || 0, biz: bizSaveData(), cap: capSaveData(), gw: gwarSaveData(), own: G.own || null }; }
function hqRestore(d) {
  if (G.ownLook) { P.look = G.ownLook; G.ownLook = null; }
  if (G.own) { G.own = null; OWN.def = null; }
  G.gang = -1; G.tt = false; G.ttFriend = !!(d && d.ttf); ESCORT.n = d && d.ttn >= 1 ? clamp(d.ttn | 0, 1, ESCORT.max) : 2;
  zonesRestore(d && d.z);
  if (d && Array.isArray(d.zgd)) ZONES.forEach((z, i) => { const n = d.zgd[i] | 0; if (z.own === SIDE_ME && n > 0) z.gd = Math.min(ZGD_MAX, n); });
  gwarRestore(d && d.gw);   // the news of the gangs' fights (6zf-gangworld.js)
  bizRestore(d && d.biz);
  capRestore(d && d.cap);   // who holds the sights of the south (6z-capture.js)   // the gang's businesses (6x-biz.js)
  G.rep = d && d.rep > 0 ? d.rep | 0 : 0; G.bossJobN = d && d.bj > 0 ? d.bj | 0 : 0;   // uy tín and the next boss's job (6v-bossjobs.js)
  if (d && d.own && ownRestore(d.own, d.look)) return;   // the player's own gang (6zg-owngang.js)
  if (d && d.tt) {
    G.tt = G.ttFriend = true;
    if (d.look && typeof d.look.shirt === 'string') P.look = d.look;
    G.ownLook = P.look; P.look = gangLookFor('tt');
    return;
  }
  if (!d || !(d.g >= 0 && d.g < GANG_DEFS.length)) return;
  G.gang = d.g;
  if (d.look && typeof d.look.shirt === 'string') P.look = d.look;
  G.ownLook = P.look; P.look = gangLookFor(d.g);
}
