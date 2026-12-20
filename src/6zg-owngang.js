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
  G.own = null; OWN.def = null; if (OWN.hq) OWN.hq.def = null;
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
