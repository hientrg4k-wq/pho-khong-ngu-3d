/* ---------- BĂNG RIÊNG (người dùng yêu cầu: nâng cấp băng đảng, lập băng riêng) ----------
   A Phó đại ca (6w-ranks.js) can break away and found a gang of their own: pick a name and a colour,
   pay OWN_COST. The gang (OWN.def, declared in 6f-hq.js) is the player's (myGang()), has its own HQ
   (OWN.hq: guards, the HQ screen with heal/ammo/hire/hide), đàn em in its colours, and walks the player's
   zones (SIDE_ME). The old gang becomes a rival like any other. G.own = { name, col } is saved. */
const OWN_COST = 200000, OWN_RANK = 4, OWN_FREE = 3;
const OWN_NAMES = ['Lôi Phong', 'Kim Báo', 'Thiên Lang'];
const OWN_COLS = [
  { name: 'Tím', shirt: '#4b2470', pants: '#1b1426', cap: '#b57bff', tag: '#c08cff' },
  { name: 'Cam', shirt: '#c4561c', pants: '#24190f', cap: '#2a1d14', tag: '#ff9a3c' },
  { name: 'Xanh dương', shirt: '#1d4e9e', pants: '#131a28', cap: '#0e1626', tag: '#4da3ff' },
  { name: 'Xanh ngọc', shirt: '#0f6f64', pants: '#132220', cap: '#e8f5f2', tag: '#38e0c8' },
];
// the HQ: the middle of a city block's front, as far as can be from the other HQs, the police and the shops
// (no randomness: same every game)
OWN.hq = (() => {
  const away = GANG_HQ.map(H => [H.x, H.y]).concat([[PHQ.x || 0, PHQ.y || 0]], SHOPS.map(S => [S.x, S.y]), BIZ.map(B => [B.x, B.y]), [[STORY_GARA.x, STORY_GARA.y]]);
  let best = null, bs = -1;
  for (let j = 1; j < NL - 1; j++) for (let i = 1; i < NL - 1; i++) {
    const R = regAt(i, j); if (!R || !R.loop) continue;
    const L = R.loop, x = (L.x0 + L.x1) / 2, y = L.y1;
    if (inPHQ && inPHQ(x, y)) continue;
    const s = Math.min(...away.map(([ax, ay]) => dist(x, y, ax, ay)));
    if (s > bs) { bs = s; best = { x, y }; }
  }
  return best && { own: true, idx: 'own', x: best.x, y: best.y, r: 40, def: null };
})();
function ownDefSet(o) {
  const c = OWN_COLS[o.col] || OWN_COLS[0], n = o.name;
  OWN.def = {
    name: n, idx: 'own', own: true, shirt: c.shirt, pants: c.pants, cap: c.cap, tag: c.tag, style: 'swarm', hp: 95, spd: 132, sizes: [4, 5], yieldK: 0.3,
    weap: ['pistol', 'smg', 'machete', 'shotgun', 'rifle'], cars: ['sport', 'sedan', 'van'], boss: null,
    say: { gangYou: ['Anh em ' + n + ', lên!', 'Đụng vào đại ca tao à?', 'Xử nó cho đại ca!'], gangWar: [n + ' đây!', 'Vì đại ca!'], gangRun: ['Rút! Về trụ sở!'] },
  };
  for (const k in OWN.def.say) SAY[k + '_own'] = OWN.def.say[k];
  if (OWN.hq) OWN.hq.def = OWN.def;
}
function ownWhy() {
  if (G.own) return 'anh đã có băng riêng';
  if (!myGang()) return 'chưa vào băng nào';
  if (rank() < OWN_RANK) return 'cần lên cấp ' + RANKS[OWN_RANK].name;
  if (G.stars > 0) return 'đang bị truy nã';
  if (G.mission || BRAWL.on || ZG.on) return 'đang có việc khác';
  if (G.money < OWN_COST) return 'cần ' + fmtMoney(OWN_COST);
  return '';
}
// the HQ screen's button: shown to members of a gang, greyed out with the reason until it can be done
function ownLabel(H) {
  const b = document.getElementById('hqFound'); if (!b) return;
  b.hidden = !hqMember(H) || !!H.own; if (b.hidden) return;
  const why = ownWhy();
  b.disabled = !!why;
  b.textContent = 'TÁCH RA LẬP BĂNG RIÊNG · ' + (why ? why.toUpperCase() : fmtMoney(OWN_COST));
}
function ownAsk() {
  if (ownWhy()) { toast('Chưa lập băng được: ' + ownWhy()); sfxFail(); return; }
  closeHQ();
  storyChoice('LẬP BĂNG RIÊNG', 'Đặt tên cho băng của anh', OWN_NAMES.concat(['Thôi, để sau']), i => {
    if (i >= OWN_NAMES.length) return;
    storyChoice('MÀU ÁO BĂNG ' + OWN_NAMES[i].toUpperCase(), 'Anh em sẽ mặc áo và đội mũ màu này', OWN_COLS.map(c => c.name), j => ownFound(OWN_NAMES[i], j));
  });
}
function ownFound(name, col) {
  if (ownWhy()) { toast('Chưa lập băng được: ' + ownWhy()); sfxFail(); return false; }
  const old = myGang(), rep = G.rep || 0, look = G.ownLook || P.look;
  G.money -= OWN_COST;
  const biz = bizSaveData();
  leaveGang(); G.rep = rep; bizRestore(biz);   // the old gang's đàn em go back to it; the uy tín and the businesses go with the player
  G.own = { name, col: clamp(col | 0, 0, OWN_COLS.length - 1) }; ownDefSet(G.own);
  G.ownLook = look; P.look = gangLookFor('own');
  let n = 0; for (let k = 0; k < OWN_FREE; k++) if (hireGangMate('own')) n++;
  G.ownFounded = (G.ownFounded || 0) + 1;
  fadeFlash(); sfxCash();
  bigMsg('BĂNG ' + name.toUpperCase(), 'Anh là đại ca · ' + n + ' đàn em theo về · trụ sở mới đã có trên bản đồ', 'good', 5);
  if (old) gwarNews('Phó đại ca băng ' + old.name + ' tách ra lập băng ' + name + '!', true);
  if (OWN.hq) { G.waypoint = { x: OWN.hq.x, y: OWN.hq.y }; G.gps = null; }
  save();
  return true;
}
// disband (from leaveGang): the đàn em go home, the old clothes come back
function ownDisband() {
  for (const m of mates) if (m.gang === 'own' && m.state !== 'down') { m.state = 'leave'; m.kind = 'leaver'; soldiers.push(Object.assign(m, { removeT: 0 })); }
  for (let k = mates.length - 1; k >= 0; k--) if (mates[k].gang === 'own') mates.splice(k, 1);
  mates.forEach((m, i) => { m.slot = i; });
  for (const c of GANG.crews) if (c.def === OWN.def) for (const e of c.members) e.gone = true;
  ownRaidEnd(); G.own = null; OWN.def = null; if (OWN.hq) OWN.hq.def = null;
  if (G.ownLook) { P.look = G.ownLook; G.ownLook = null; }
}
function ownRestore(o, look) {
  if (!o || typeof o.name !== 'string' || !OWN_NAMES.includes(o.name)) return false;
  G.own = { name: o.name, col: clamp(o.col | 0, 0, OWN_COLS.length - 1) }; ownDefSet(G.own);
  if (look && typeof look.shirt === 'string') P.look = look;
  G.ownLook = P.look; P.look = gangLookFor('own');
  return true;
}
// the HQs on the maps and in 3D: the four gangs', and the player's own once there is one
const hqList = () => G.own && OWN.hq && OWN.def ? GANG_HQ.concat([OWN.hq]) : GANG_HQ;
document.getElementById('hqFound').addEventListener('click', ownAsk);

/* ---------- "Băng của anh": zones, men, money a day (pause menu, and the HQ screen) ---------- */
function ownStats() {
  const zones = ZONES.filter(z => z.own === SIDE_ME), caps = CAP.pts.filter(p => p.own === 'own'), k = rankZoneK();
  const zPay = Math.round(zones.reduce((n, z) => n + zonePay(z), 0)), cPay = Math.round(caps.length * CAP_PAY * k * ZONE_DAY / CAP_DAY);
  const bPay = Math.round(bizMine().reduce((n, B) => n + (B.shutT ? 0 : B.K.pay * B.lv * ZONE_DAY / BIZ_TICK), 0));
  return { gd: zgdTotal(), zones, caps, men: mates.filter(m => m.gang === 'own').length, zPay, cPay, bPay, day: zPay + cPay + bPay };
}
function ownBoard() {
  if (!G.own || !OWN.def) return '';
  const S = ownStats(), b = s => '<b>' + s + '</b>';
  return '<b style="color:' + OWN.def.tag + '">BĂNG ' + OWN.def.name.toUpperCase() + '</b> · đại ca: anh · uy tín ' + (G.rep || 0)
    + '<br>Khu đang giữ: ' + b(S.zones.length) + (S.zones.length ? ' (' + S.zones.map(z => z.name).join(', ') + ')' : '') + ' · đã chiếm tổng ' + (G.ownZones || 0)
    + '<br>Đàn em giữ khu: ' + b(S.gd) + (S.gd ? ' (' + S.zones.filter(z => z.gd).map(z => z.name + ' ' + z.gd).join(', ') + ') · khu có người giữ thu thêm 25%' : '')
    + '<br>Bãi giữ xe: ' + b(S.caps.length) + ' · cơ sở làm ăn: ' + b(bizMine().length) + ' · đàn em đi theo: ' + b(S.men) + '/' + MATE_MAX
    + '<br>Tiền mỗi ngày: ' + b(fmtMoney(S.day)) + ' (bảo kê khu ' + fmtMoney(S.zPay) + ' · bãi ' + fmtMoney(S.cPay) + ' · cơ sở ' + fmtMoney(S.bPay) + ')'
    + '<br>Lần thu bảo kê tới: sau ' + fmtTime(Math.max(0, TURF.payT))
    + '<br>Giữ trụ sở: thắng ' + (OWNR.won || 0) + ' · thua ' + (OWNR.lost || 0) + (OWNR.on ? ' · <b style="color:#ff6b6b">ĐANG BỊ ĐÁNH</b>' : '');
}
function openOwn() { if (G.state !== 'pause' || !G.own) return; document.getElementById('ownBody').innerHTML = ownBoard(); showScreen('pause', false); showScreen('ownScreen', true); }
function closeOwn() { showScreen('ownScreen', false); if (G.state === 'pause') showScreen('pause', true); }
document.getElementById('pOwn').addEventListener('click', () => { sfxClick(); openOwn(); });
document.getElementById('ownBack').addEventListener('click', () => { sfxClick(); closeOwn(); });

/* ---------- rival gangs come to hit the player's own HQ ---------- */
const OWN_RAID_PAY = 30000, OWN_RAID_LOSS = 25000, OWN_RAID_T = 150;
const OWNR = { t: 480, on: null, n: 0, won: 0, lost: 0 };
function ownRaidStart(def) {
  const O = OWN.hq; if (!gwOwn() || !O) return false;
  // the gang that holds the most zones is the one that comes
  if (!def) { let w = Math.random() * GANG_DEFS.reduce((n, d, i) => n + gwarHeld(i) + 1, 0); def = GANG_DEFS.find((d, i) => (w -= gwarHeld(i) + 1) < 0) || GANG_DEFS[0]; }
  OWNR.on = { def, t: OWN_RAID_T, spawned: false, crews: [] }; OWNR.n++;
  bigMsg('TRỤ SỞ BỊ ĐÁNH', 'Băng ' + def.name + ' kéo quân tới trụ sở băng ' + OWN.def.name + ' · về giữ trong ' + fmtTime(OWN_RAID_T), 'bad', 4);
  G.waypoint = { x: O.x, y: O.y }; G.gps = null; sfxFail();
  gwarNews('Băng ' + def.name + ' kéo quân đánh trụ sở băng ' + OWN.def.name);
  return true;
}
function ownRaidEnd() {
  const R = OWNR.on; if (!R) return;
  if (G.waypoint && OWN.hq && dist(G.waypoint.x, G.waypoint.y, OWN.hq.x, OWN.hq.y) < 5) G.waypoint = null;
  for (const c of R.crews) if (c.members.some(e => !gangBeaten(e))) { c.moveT = 0; c.war = null; }
  OWNR.on = null; OWNR.t = rr(420, 720);
}
function ownRaidSpawn(R) {
  const O = OWN.hq; R.spawned = true; R.t = Math.max(R.t, 75);
  const guard = GANG.crews.find(c => c.hq === O);
  for (let k = 0; k < 2; k++) {
    const a = Math.random() * Math.PI * 2, s = gangSpot(O.x + Math.cos(a) * 170, O.y + Math.sin(a) * 170, 0, 70, false) || { x: O.x + (k ? 60 : -60), y: O.y + 40 };
    const c = spawnCrew(s.x, s.y, R.def, 5);
    Object.assign(c, { moveT: 1e9, home: null, called: true, hate: raidHate(), ownRaid: true, x: O.x, y: O.y });
    if (guard) { c.war = guard; guard.war = c; }
    R.crews.push(c); gsay(c.members[0], 'gangWar', true);
  }
  // and a car of backup on the way
  const bc = callBackup(R.def, O.x, O.y, { hostile: raidHate() > 0, force: true });
  if (bc) { bc.ownRaid = true; R.crews.push(bc); }
}
function ownRaidWin(R) {
  OWNR.won++; G.money += OWN_RAID_PAY; sfxCash();
  bigMsg('GIỮ ĐƯỢC TRỤ SỞ', 'Đánh lui băng ' + R.def.name + ' · +' + fmtMoney(OWN_RAID_PAY), 'good', 3.6);
  repGain(10, true); gwarNews('Băng ' + OWN.def.name + ' đánh lui băng ' + R.def.name + ' khỏi trụ sở');
  ownRaidEnd(); save();
}
function ownRaidLose(R) {
  OWNR.lost++;
  const loss = Math.min(G.money, OWN_RAID_LOSS); G.money -= loss;
  const z = ZONES.filter(z => z.own === SIDE_ME).sort((a, b) => (a.gd || 0) - (b.gd || 0) || dist(a.cx, a.cy, OWN.hq.x, OWN.hq.y) - dist(b.cx, b.cy, OWN.hq.x, OWN.hq.y))[0];
  if (z) { z.own = GANG_DEFS.indexOf(R.def); z.gd = 0; }
  toast('Băng ' + R.def.name + ' phá trụ sở · mất ' + fmtMoney(loss) + (z ? ' và khu ' + z.name : ''), 4.5); sfxFail();
  gwarNews('Băng ' + R.def.name + ' phá trụ sở băng ' + OWN.def.name + (z ? ', lấy luôn khu ' + z.name : ''));
  ownRaidEnd(); save();
}
function ownRaidUpdate(dt) {
  const R = OWNR.on;
  if (!R) {
    if (gwOwn() && G.state === 'play' && !bizBusy() && !BIZR.on && (OWNR.t -= dt) <= 0) { OWNR.t = rr(420, 720); ownRaidStart(); }
    return;
  }
  if (!gwOwn()) return ownRaidEnd();
  const O = OWN.hq; R.t -= dt;
  if (!R.spawned && P.active && !G.over && dist(P.x, P.y, O.x, O.y) < 600) ownRaidSpawn(R);
  if (R.spawned && R.crews.every(c => c.members.every(gangBeaten))) return ownRaidWin(R);
  if (R.t <= 0) {
    // nobody came: the guards hold it alone, sometimes
    if (!R.spawned && Math.random() < 0.4) { OWNR.won++; toast('Anh em ở trụ sở tự đánh lui băng ' + R.def.name, 4); gwarNews('Anh em băng ' + OWN.def.name + ' tự giữ được trụ sở'); ownRaidEnd(); return; }
    ownRaidLose(R);
  }
}
function ownRaidObjective() {
  const R = OWNR.on; if (!R || !OWN.hq) return null;
  const left = R.spawned ? R.crews.reduce((n, c) => n + c.members.filter(e => !gangBeaten(e)).length, 0) : 0, d = dist(P.x, P.y, OWN.hq.x, OWN.hq.y);
  return ['Giữ <b>trụ sở băng ' + OWN.def.name + '</b> · băng ' + R.def.name + (R.spawned ? ' còn <b>' + left + '</b>' : ' đang kéo tới'), (d > 300 ? Math.round(d * 0.1) + ' M · ' : '') + 'CÒN ' + fmtTime(R.t)];
}

/* ---------- đàn em giữ khu: station gang mates in the player's zones ---------- */
// z.gd = how many đàn em stand guard there (up to ZGD_MAX). A guarded zone pays ZGD_PAY more,
// rival attacks pick it less often, and alone (player away) the guards may hold it.
const ZGD_MAX = 3, ZGD_PAY = 0.25;
const zgdIdx = () => { const d = myGang(); return d && !d.biker ? d.idx : null; };
const zgdMates = () => { const i = zgdIdx(); return i === null ? [] : mates.filter(m => m.gang === i && m.state !== 'down'); };
const zgdZones = () => ZONES.filter(z => z.own === SIDE_ME);
const zgdTotal = () => zgdZones().reduce((n, z) => n + (z.gd || 0), 0);
const zonePay = z => ZONE_PAY * skK('loc') * rankZoneK() * (z.gd ? 1 + ZGD_PAY : 1);
function zgdWhy() {
  if (zgdIdx() === null) return 'chưa vào băng';
  const zs = zgdZones(); if (!zs.length) return 'chưa có khu nào';
  if (!zgdMates().length) return 'không có đàn em đi theo';
  if (zs.every(z => (z.gd || 0) >= ZGD_MAX)) return 'mỗi khu đã đủ ' + ZGD_MAX + ' người';
  return '';
}
// send one đàn em to the zone with the fewest guards (nearest the player first)
function zgdPost() {
  if (zgdWhy()) return null;
  const m = zgdMates().sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
  const z = zgdZones().filter(z => (z.gd || 0) < ZGD_MAX).sort((a, b) => (a.gd || 0) - (b.gd || 0) || dist(P.x, P.y, a.cx, a.cy) - dist(P.x, P.y, b.cx, b.cy))[0];
  z.gd = (z.gd || 0) + 1;
  mates.splice(mates.indexOf(m), 1); mates.forEach((q, i) => { q.slot = i; });
  m.state = 'leave'; m.kind = 'leaver'; soldiers.push(Object.assign(m, { removeT: 0 }));
  for (const c of GANG.crews) if (c.zgd === z) for (const e of c.members) e.gone = true;   // the crew there grows
  toast(m.name + ' ra giữ ' + z.name + ' (' + z.gd + ' người)', 3); sfxClick();
  return z;
}
// call them all back to follow the player (as far as the team has room)
function zgdRecall() {
  const i = zgdIdx(); if (i === null) return 0;
  let n = 0;
  for (const z of zgdZones()) {
    while ((z.gd || 0) > 0 && mates.length < MATE_MAX) { if (!hireGangMate(i)) break; z.gd--; n++; }
    if (!z.gd) for (const c of GANG.crews) if (c.zgd === z) for (const e of c.members) e.gone = true;
  }
  if (n) toast(n + ' đàn em giữ khu đã về đi theo anh', 3);
  return n;
}
// each frame (from gangsUpdate): the guards stand in their zone near the camera; the fallen are lost
function zgdUpdate() {
  for (const z of ZONES) if (z.gd && z.own !== SIDE_ME) z.gd = 0;
  const def = myGang();
  if (!def || def.biker || ZG.on || BRAWL.on || !TURF.on) return;
  for (const c of GANG.crews) {
    if (!c.zgd) continue;
    for (const e of c.members) if (!e.zgdLost && e.state === 'down') { e.zgdLost = true; c.zgd.gd = Math.max(0, (c.zgd.gd || 0) - 1); if (!c.zgd.gd) toast('Mất hết đàn em giữ ' + c.zgd.name, 3); }
  }
  for (const z of zgdZones()) {
    if (!z.gd || dist(cam.x, cam.y, z.cx, z.cy) > 650 || GANG.crews.some(c => c.zgd === z)) continue;
    const s = gangSpot(z.cx, z.cy + 30, 0, 50, false) || { x: z.cx, y: z.cy + 30 };
    const c = spawnCrew(s.x, s.y, def, z.gd); Object.assign(c, { zgd: z, moveT: 1e9, home: null, called: true });
  }
}
// a rival attack on a zone: the guards there join in (turfAttackUpdate); unattended, they may hold it
function zgdHold(z) {
  if (!z.gd) return false;
  if (Math.random() < 0.25 * z.gd) { if (Math.random() < 0.5) z.gd--; return true; }
  z.gd = 0; return false;
}
