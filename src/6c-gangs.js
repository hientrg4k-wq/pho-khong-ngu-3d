/* =====================================================================
   Gangs: crews of 3 or 5 in the same outfit (shirt, trousers and cap of
   their gang) patrolling their gang's turf (a circle round its HQ, TURF_R).
   Bump into one or hit one and the crew fights back. At the border between
   two turfs (GANG_WARS) two gangs fight each other when the player comes by. They shoot zombies, sometimes
   get raided by the police (a gunfight between the two), and turn on
   the player and the team when provoked (shot, rammed or held at gunpoint).
   Members and raiding officers reuse the allies' brain and moves
   (allyStep, allyFight); this file decides who fights whom.
   ===================================================================== */
const gangers = [], raiders = [];
// each gang its own way: weapons, tactics, cars, crew sizes, boss and dialogue
const GANG_DEFS = [
  { name: 'Hắc Long', shirt: '#17171c', pants: '#17171c', cap: '#b3122e', tag: '#ff4b5c', style: 'melee', hp: 100, spd: 134, sizes: [3, 5], yieldK: 0.25,
    weap: ['machete', 'machete', 'sword', 'pistol', 'shotgun'], cars: ['sedan', 'sedan', 'sport', 'moto'],
    boss: { name: 'Long Sẹo', fit: 'nam_ao_khoac', shirt: '#b3122e', pants: '#17171c', weap: 'sword', hp: 450 },
    say: { gangYou: ['Rồng Đen không tha ai!', 'Chém nó!', 'Mày tới số rồi!'], gangWar: ['Rồng Đen đây!', 'Chém hết!'], gangRun: ['Rút! Về báo đại ca!'] } },
  { name: 'Rắn Lục', shirt: '#2f7d32', pants: '#1d2a1e', cap: '#0f0f12', tag: '#5be38a', style: 'range', hp: 85, spd: 118, sizes: [3, 4], yieldK: 0.5,
    weap: ['rifle', 'rifle', 'smg', 'pistol', 'smg'], cars: ['sport', 'sport', 'sedan'],
    boss: { name: 'Tư Rắn', fit: 'nam_ao_polo', shirt: '#2f7d32', pants: '#1d2a1e', weap: 'rifle', hp: 380 },
    say: { gangYou: ['Rắn cắn là chết!', 'Giữ khoảng cách, bắn!', 'Đứng yên đấy!'], gangWar: ['Bắn tỉa chúng nó!', 'Rắn Lục đây!'], gangRun: ['Tản ra! Rút!'] } },
  { name: 'Hổ Vàng', shirt: '#e0ad17', pants: '#2b2b2e', cap: '#2b2b2e', tag: '#ffd34d', style: 'swarm', hp: 80, spd: 128, sizes: [5, 6], yieldK: 0.6,
    weap: ['pistol', 'shotgun', 'smg', 'pistol', 'machete'], cars: ['moto', 'moto', 'moto', 'sport'],
    boss: { name: 'Ba Hổ', fit: 'nam_hoodie_trang', shirt: '#e0ad17', pants: '#2b2b2e', weap: 'shotgun', hp: 420 },
    say: { gangYou: ['Anh em Hổ Vàng, vây nó lại!', 'Đông hơn thì sợ gì!', 'Bao vây!'], gangWar: ['Hổ Vàng đông lắm!', 'Vây chúng nó!'], gangRun: ['Chạy thôi anh em!'] } },
  { name: 'Bạch Ưng', shirt: '#e8edf2', pants: '#202a38', cap: '#72869a', tag: '#8fd3ff', style: 'ambush', hp: 90, spd: 138, sizes: [3, 5], yieldK: 0.35,
    weap: ['smg', 'smg', 'shotgun', 'rifle', 'pistol'], cars: ['sedan', 'sport', 'van'],
    boss: { name: 'Vinh Bạc', fit: 'nam_ao_khoac', shirt: '#72869a', pants: '#202a38', weap: 'smg', hp: 430 },
    say: { gangYou: ['Bạch Ưng áp sát!', 'Tản ra, khóa đường nó!', 'Đừng để nó thoát!'], gangWar: ['Đánh nhanh, rút gọn!', 'Bạch Ưng vào trận!'], gangRun: ['Rút qua ngõ, mau!'] } },
];
GANG_DEFS.forEach((d, k) => { d.idx = k; for (const key in d.say) SAY[key + '_' + k] = d.say[key]; });
// a line in the gang's own voice when it has one, otherwise the common lines
function gsay(e, key, force) { const k = e.crew && e.crew.def ? key + '_' + e.crew.def.idx : ''; say(e, SAY[k] && Math.random() < 0.7 ? k : key, force); }
const GANG = { crews: [], spawnT: 6, clashT: 45, n: 0, shooter: null, wars: true, carT: 4, cars: 3 };   // cars: patrol cars at most (tests may set 0)   // wars: tests switch the turf wars off
const TURF_R = 1300;   // the HQs (gangs.hq in 0-config.js) are 396 m or more apart: turfs never overlap and the war zones stay between them
const GANG_SAY = {
  gangLook: ['Nhìn gì?', 'Đi chỗ khác chơi!', 'Khu này của bọn tao', 'Lượn đi!'],
  gangWarn: ['Chĩa súng vào ai đấy?', 'Bỏ súng xuống!', 'Mày muốn gì?'],
  gangYou: ['Mày chán sống à?', 'Dám đụng vào băng tao!', 'Xử nó!'],
  gangBump: ['Đi đứng kiểu gì đấy?!', 'Mắt để đâu hả?', 'Dám va vào tao à?', 'Muốn ăn đòn à?'],
  gangTien: ['Bọn mặc áo chùng kìa, bắn!', 'Phép với chả thuật, có súng đây!', 'Kiếm bay à? Đạn bay nhanh hơn!'],
  gangWar: ['Khu này của bọn tao!', 'Xử hết bọn nó!', 'Dám mò sang đây à?', 'Anh em, lên!'],
  gangCop: ['Cớm tới! Bắn!', 'Anh em, chơi tụi nó!', 'Không ai bị bắt hết!'],
  gangZ: ['Quái vật! Bắn đi!', 'Cái quái gì thế kia?', 'Giữ khu này!'],
  gangWin: ['Tụi cớm rút rồi!', 'Khu này vẫn là của bọn tao!'],
  copGo: ['Công an đây! Bỏ súng xuống!', 'Không được chạy!', 'Vây chúng lại!'],
  copWin: ['Đã khống chế!', 'Khu vực an toàn!'],
  copFlee: ['Rút lui! Gọi tiếp viện!'],
  gangRun: ['Rút! Rút mau!', 'Chạy đi!', 'Không chơi nữa!'],
  gangGiveUp: ['Đừng bắn! Tôi đầu hàng!', 'Tha cho em!', 'Em xin! Em xin!'],
  gangCall: ['Gọi anh em tới!', 'Alo, mang người tới đây!', 'Cần thêm người!'],
  gangBoss: ['Dám vào đây à?', 'Bọn mày, xử nó cho tao!', 'Tao là đại ca ở đây!'],
};
Object.assign(SAY, GANG_SAY);
// dân anh chị nói tục, chửi bậy cho hài (anh yêu cầu): trộn vào câu chung và câu riêng của từng băng
const GANG_TRASH = {
  You: ['Mày biết bố mày là ai không?', 'Bố mày nói cho mà biết!', 'Tiên sư bố mày!', 'Mẹ kiếp, xử nó!', 'Đờ mờ, đứng lại!', 'Thằng chó này lì đòn thế!',
    'Óc chó à mày?', 'Mày ăn gan hùm à?', 'Hôm nay bố mày cho mày biết tay!', 'Về nhà bú tí mẹ đi!', 'Ngu như bò mà đòi đánh nhau!', 'Cút mẹ mày đi!',
    'Mặt mày nhìn đã thấy ngứa đòn!', 'Bố láo bố toét!', 'Cho mày ăn đấm thay cơm!', 'Đánh cho mẹ mày nhận không ra!', 'Mày tuổi gì mà đòi so với bố mày?'],
  Look: ['Mày biết bố mày là ai không?', 'Nhìn cái đéo gì?', 'Nhìn gì mà nhìn, thằng mặt mẹt!', 'Mắt mày để ở mông à?', 'Đi đứng như thằng say!',
    'Va vào bố mày là toi đấy con!', 'Lượn đi cho nước nó trong!', 'Đờ mờ, đi đứng kiểu gì đấy?', 'Có tin bố mày vả cho phát không?', 'Mặt non choẹt mà vênh váo gớm!'],
  Boss: ['Mày biết bố mày là ai không? Bố mày là đại ca khu này!', 'Đứa nào để thằng này vào đây? Đờ mờ!', 'Lũ ăn hại! Xử nó cho tao!'],
  Beat: ['Biết bố mày là ai chưa?', 'Về mách mẹ đi con!', 'Gọi bố mày bằng cụ đi!', 'Non và xanh lắm con ạ!'],
  Run: ['Đờ mờ, chạy!', 'Thôi chết mẹ rồi, chạy!', 'Chạy mau không bố mày chết!'],
  GiveUp: ['Em lạy anh, em biết anh là ai rồi!', 'Bố ơi tha cho con!'],
};
for (const k in SAY) {
  const m = k.match(/^gang(You|Look|Bump|Boss|Beat|Run|GiveUp|War)(_\w+)?$/); if (!m) continue;
  const T = GANG_TRASH[m[1] === 'Bump' ? 'Look' : m[1] === 'War' ? 'You' : m[1]];
  if (T) SAY[k] = SAY[k].concat(m[1] === 'War' ? T.slice(0, 8) : T);
}

function gangLook(def) { return bvDress(def, { shirt: def.shirt, pants: def.pants, skin: pick(SKINS), hair: pick(HAIRS), hat: false }); }   // (6zzf2-bangviet.js: each gang's own way of dressing)
function copLook() { return sfDress({ shirt: '#24406e', pants: '#1a2236', skin: pick(SKINS), hair: '#111', hat: false }, true); }   // 3l-body.js: Sketchfab body in uniform
const gangAlive = list => list.filter(e => e.state !== 'down' && !e.gone);

// the gang whose turf a point is in (its HQ), or null
function gangTurf(x, y) {
  let best = null, bd = TURF_R;
  for (const H of GANG_HQ) { const d = dist(x, y, H.x, H.y); if (d < bd) { bd = d; best = H; } }
  return best;
}
// is this point on a roadway (not the pavement)? gangs keep to the pavement so traffic can pass
function onRoadway(x, y) {
  if (x >= 0 && y >= 0 && x <= SPAN && y <= SPAN) { const dx = Math.abs(x - Math.round(x / CELL) * CELL), dy = Math.abs(y - Math.round(y / CELL) * CELL); return Math.min(dx, dy) <= RW + 3; }
  for (const e of edges) { if (e.land) continue; const A = nodes[e.a], B = nodes[e.b]; if (distToSeg(x, y, A.x, A.y, B.x, B.y) < RW + 3) return true; }
  return false;
}
// a free spot for a crew to stand, off the road if there is one
// (người dùng yêu cầu: thành viên các băng hạn chế đứng tràn ra đường) any road: the city grid
// (onRoadway) and every other road, the island's land roads and the raised ones included (surfaceAt)
const gangOnRoad = (x, y) => onRoadway(x, y) || surfaceAt(x, y) === SURF.road;
// the nearest spot off the road (pavement, verge, yard) within r, or null; m: room off the road all
// round it (a crew stands in a ring round its spot)
function offRoadNear(x, y, r, m) {
  const ok = (px, py) => !gangOnRoad(px, py) && !homeAt(px, py) && (!m || (!gangOnRoad(px + m, py) && !gangOnRoad(px - m, py) && !gangOnRoad(px, py + m) && !gangOnRoad(px, py - m)));
  if (ok(x, y)) return { x, y };
  for (let d = 16; d <= (r || 140); d += 14) for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU + d * 0.07, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (ok(px, py) && !solidAt(px, py) && !circAt(px, py, 8)) return { x: px, y: py };
  }
  return m ? offRoadNear(x, y, r, m > 12 ? 10 : 0) : null;   // a narrow pavement: less room around
}
// off the road with a step to spare (people stop within 6 of their place)
function offKerb(x, y) { return !gangOnRoad(x, y) && !gangOnRoad(x + 7, y) && !gangOnRoad(x - 7, y) && !gangOnRoad(x, y + 7) && !gangOnRoad(x, y - 7); }
function gangSpot(cx, cy, r0, r1, notInView) {
  let any = null;
  for (let k = 0; k < 14; k++) { const s = freeSpotNear(cx, cy, r0, r1, notInView); if (!s || homeAt(s.x, s.y)) continue; if (!gangOnRoad(s.x, s.y)) return s; any = any || s; }   // (not inside a shop or a house)
  // every try on the road: the pavement next to one of them
  return any ? offRoadNear(any.x, any.y) || any : null;
}
function spawnCrew(x, y, def, n) {
  const crew = { id: ++GANG.n, def, x, y, members: [], hate: 0, warn: 0, look: 0, clash: null, war: null, moveT: rr(4, 10), home: null };
  // a crew inside its own gang's turf keeps to it on patrol; one passing through elsewhere just wanders
  const H = GANG_HQ.find(h => h.def === def); if (H && dist(x, y, H.x, H.y) < TURF_R) crew.home = H;
  n = n || pick(def.sizes || [3, 5]);
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, s = gangSpot(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 0, 12, false) || { x, y };
    const hp = def.hp || 90;
    const e = makeAlly('gang', s.x, s.y, sfDress(def.look ? def.look() : gangLook(def)), { hp, max: hp, inf: true, spd: (def.spd || 120) * rr(0.95, 1.05), state: 'hang', crew, a: a + Math.PI, slot: k, yields: Math.random() < (def.yieldK || 0.4) });
    allyGive(e, pick(def.weap || ['pistol', 'pistol', 'smg', 'shotgun', 'machete']));
    crew.members.push(e); gangers.push(e);
  }
  GANG.crews.push(crew);
  return crew;
}
function clearGangs() {
  clearBikers(); clearCsgt(); arrClear();
  gangers.length = 0; raiders.length = 0; GANG.crews.length = 0; clearBrawl();
  if (OWNR.on) { OWNR.on = null; OWNR.t = rr(420, 720); }
  TURF.cars.length = 0; TURF.fight = null; if (TURF.atk) { TURF.atk = null; TURF.atkT = rr(200, 400); } for (const B of BOSS) B.e = null;
  GANG.spawnT = 6; GANG.clashT = rr(40, 70);
  for (const w of GANG_WARS) { w.a = w.b = null; w.t = GANG_WAR_GAP[0] * 0.5; }   // (a few minutes of peace first)
  capClear();
}
// where two turfs meet: two gangs fight here whenever the player comes by (between HQs 0-1 and 1-2)
const GANG_WARS = [];
// (người dùng yêu cầu: các băng hạn chế giao tranh với nhau, trừ Trẻ Trâu) a fight on a turf border
// now and then only: GANG_WAR_GAP seconds apart (was 50–90); Trẻ Trâu still picks fights (6n-bikers.js)
const GANG_WAR_GAP = [300, 600];
function gangWarsInit() {
  for (let i = 0; i < GANG_HQ.length; i++) {
    const j = (i + 1) % GANG_HQ.length;
    const A = GANG_HQ[i], B = GANG_HQ[j]; if (!A || !B) continue;
    // an open spot near the middle of the line between the two HQs (no randomness: same every game)
    let s = null;
    for (let k = 0; k < 60 && !s; k++) {
      const t = 0.5 + (k % 2 ? 1 : -1) * Math.floor(k / 2) * 0.01, ox = ((k * 37) % 9 - 4) * 12, x = A.x + (B.x - A.x) * t + ox, y = A.y + (B.y - A.y) * t;
      if (!solidAt(x, y) && !circAt(x, y, 10)) s = { x, y };
    }
    if (s) GANG_WARS.push({ x: s.x, y: s.y, A, B, a: null, b: null, t: GANG_WAR_GAP[0] });
  }
}
function warUpdate(dt) {
  if (HORDE.on) return;   // tonight every gang fights the zombies
  for (const w of GANG_WARS) {
    const live = c => c && GANG.crews.includes(c) && gangAlive(c.members).length > 0;
    if (w.a || w.b) {
      if (live(w.a) && live(w.b)) continue;
      // one side is beaten: the winners cheer and go back to patrolling
      const win = live(w.a) ? w.a : live(w.b) ? w.b : null;
      if (win) { say(gangAlive(win.members)[0], 'gangWin', true); win.war = null; }
      if (w.a) w.a.war = null; if (w.b) w.b.war = null;
      w.a = w.b = null; w.t = rr(GANG_WAR_GAP[0], GANG_WAR_GAP[1]); continue;
    }
    if ((w.t -= dt) > 0 || ZG.on || !GANG.wars) continue;
    const d = dist(cam.x, cam.y, w.x, w.y); if (d > 800 || d < 250) continue;
    const sa = freeSpotNear(w.x, w.y, 40, 90, false), sb = freeSpotNear(w.x, w.y, 40, 90, false); if (!sa || !sb) continue;
    const a = spawnCrew(sa.x, sa.y, w.A.def), b = spawnCrew(sb.x, sb.y, w.B.def);
    a.war = b; b.war = a; a.moveT = b.moveT = 1e9; w.a = a; w.b = b;
    gsay(a.members[0], 'gangWar', true); gsay(b.members[0], 'gangWar', true);
    if (d < 350) toast('Băng ' + w.A.def.name + ' và ' + w.B.def.name + ' đang giao tranh gần đây!', 3);
  }
}
// the player hurt one of them, rammed one or kept a gun on them: the whole crew turns on the player
function gangProvoke(crew, why) {
  if (!crew || HORDE.on) return;
  // a friend of Trẻ Trâu who turns on them is a friend no more
  if (crew.def === BIKER_DEF && G.ttFriend && !G.tt) { G.ttFriend = false; toast('Trẻ Trâu không còn coi anh là anh em nữa!', 3); }
  if (crew.hate <= 0) { const e = gangAlive(crew.members)[0]; if (e) gsay(e, 'gangYou', true); if (dist(crew.x, crew.y, P.x, P.y) < 900) toast('Băng ' + crew.def.name + ' đang truy đuổi anh!'); }
  crew.hate = 45;
  for (const e of crew.members) e.thinkT = 0;
  // the boss and the HQ guards stand together
  for (const c2 of GANG.crews) if (c2 !== crew && c2.hate <= 0 && ((c2.bossOf && c2.bossOf === crew.hq) || (crew.bossOf && c2.hq === crew.bossOf) || sameRaid(crew, c2))) gangProvoke(c2);
}
// something they do not like, but nobody was hit: a word, no fight (GAME_CONFIG.gangs.onlyBack). True if they attack
function gangIrk(crew, key, e) {
  const cfg = GAME_CONFIG.gangs;
  if (!cfg.onlyBack) { if (e) say(e, key, true); gangProvoke(crew); return true; }
  if (crew.hate > 0 || crew.irkT > G.t) return false;
  crew.irkT = G.t + cfg.grumble; e = e || gangAlive(crew.members)[0]; if (e) say(e, key, true);
  return false;
}
// crews that came to raid something of the player's: after the player at once, or only once hit
const raidHate = () => GAME_CONFIG.gangs.onlyBack ? 0 : 60;
const sameRaid = (a, b) => a.def === b.def && !!(a.atk && a.atk === b.atk || a.bizRaid && b.bizRaid || a.ownRaid && b.ownRaid);
const gangHostile = e => !!(e.crew && e.crew.hate > 0);
// is the player a target right now?
function playerTargetable() { return P.active && !G.over && P.downT <= 0 && !P.car; }

/* ---------- who fights whom ---------- */
function gangFoes(e) {
  // a Trẻ Trâu rider by the big war who was hit: only the one who hit them (6n-bikers.js)
  // (a Trẻ Trâu rider after the one who hit them: not chased far from the yard and the bikes)
  if (e.bkRev) { const t = e.bkRev; if (t.state !== 'down' && t.state !== 'dead' && !t.gone && !t.inCar && (e.inCar || dist(t.x, t.y, e.x, e.y) < 500) && inArena(t.x, t.y, 350)) return [t]; e.bkRev = null; }
  const out = [];
  for (const z of zombies) if (z.state !== 'dead') out.push(z);
  if (e.kind === 'gang') {
    const c = e.crew;
    if (c.war) for (const g of c.war.members) if (g.state !== 'down' && !g.gone) out.push(g);
    if (c.clash) for (const r of raiders) if (r.state !== 'down' && r.clash === c) out.push(r);
    // officers on foot chasing the player come close: the gang opens fire on them too
    for (const o of cops) if (o.state !== 'down' && (!c.mine || G.stars > 0) && (c.clash || dist(o.x, o.y, e.x, e.y) < 260)) out.push(o);
    hqFoesFor(e, out);
    brawlFoesForGang(e, out);
    if (c.hate > 0) {
      if (playerTargetable()) out.push(P);
      for (const m of mates) if (m.state !== 'down' && !m.inCar) out.push(m);
    }
  } else {
    // a raiding officer: the gang being raided, and the player if wanted
    if (e.clash) for (const g of e.clash.members) if (g.state !== 'down' && !g.gone) out.push(g);
    brawlFoesForAlly(e, out);
    if (G.stars > 0 && playerTargetable()) out.push(P);
  }
  return out;
}
function gangThink(e) {
  const prev = e.state;
  // the big gang war: a beaten gang runs for its cars
  if (e.crew && e.crew.flee) { if (prev !== 'flee') { e.tgt = null; e.state = 'flee'; } return; }
  // in the war: the crew's plan decides (6i-brawl.js)
  if (e.kind === 'gang' && e.crew && e.crew.brawl && brawlTacThink(e)) return;
  // losing a street fight with the player: hands up, or run for it (gangYield)
  if (e.kind === 'gang' && gangYield(e)) return;
  let best = null, bs = 1e9;
  for (const t of gangFoes(e)) {
    const d = dist(e.x, e.y, t.x, t.y); if (d > 460) continue;
    let s = d; if (t.tgt === e) s *= 0.6;
    if (s < bs) { bs = s; best = t; }
  }
  if (best && bs > 140 && !hasLOS(e.x, e.y, best.x, best.y)) best = bs < 260 ? best : null;
  e.tgt = best;
  if (best) e.state = 'fight';
  else if (e.kind === 'gang') e.state = e.crew.hate > 0 && playerTargetable() && dist(e.x, e.y, P.x, P.y) < 700 && !(e.boss && e.crew.bossOf && dist(P.x, P.y, e.crew.bossOf.x, e.crew.bossOf.y) > 420) ? 'hunt' : e.boss && e.crew.bossOf ? 'boss' : 'hang';
  else e.state = (e.clash && gangAlive(e.clash.members).length) || (e.riot && BRAWL.on) ? 'raid' : 'leave';
  if (e.state === 'leave') e.kind = 'leaver';
  if (e.state === 'fight' && prev !== 'fight') {
    if (e.kind === 'gang') gsay(e, best === P || mates.includes(best) ? (e.boss ? 'gangBoss' : 'gangYou') : best.kind && ZK[best.kind] ? 'gangZ' : best.crew ? 'gangWar' : 'gangCop');
    else say(e, best.kind && ZK[best.kind] ? 'fightZ' : 'copGo');
  }
}
// a crew fighting the player spreads out round them instead of bunching up: each member takes its
// own place on a ring (by slot) on the crew's side, Hổ Vàng wider so they come from every side.
// Returns false once in place (then it just stands and fires)
function gangRingPoint(e, t, keep) {
  const c = e.crew, n = Math.max(1, c.members.length), wide = c.def.style === 'swarm' ? 0.8 : c.def.style === 'ambush' ? 1.05 : 0.5;
  // the side the crew comes from is fixed for a few seconds (from where it stood), so the ring
  // does not turn round and round as its members move
  if (c.ringT === undefined || G.t - c.ringT > 7 || G.t < c.ringT) { c.ringT = G.t; c.ringA = Math.atan2((c.my || e.y) - t.y, (c.mx || e.x) - t.x); }
  const a = c.ringA + (e.slot - (n - 1) / 2) * wide, R = Math.max(70, keep * 0.85);
  for (const k of [1, 0.7, 0.45]) { const x = t.x + Math.cos(a) * R * k, y = t.y + Math.sin(a) * R * k; if (!solidAt(x, y) && !circAt(x, y, 6) && !ciChase({ x, y }, t)) return { x, y }; }
  return null;
}
function gangRing(e, t, keep, dt) {
  const g = gangRingPoint(e, t, keep);
  if (!g || dist(e.x, e.y, g.x, g.y) < 22) return false;
  steer(e, g.x, g.y, e.spd * 0.65, dt);
  return true;
}
// a member losing a fight with the player (the crew mostly down, badly hurt): some put their hands
// up (e.yields, more often in some gangs than others) when the player is close, the rest run.
// A boss, a crew in the big war or at war with another gang never gives up.
function gangYield(e) {
  const c = e.crew;
  if (e.state === 'surrender') {
    // after a while, or once the player walks off, the one who gave up runs away
    e.surrT = (e.surrT || 0) + 0.3;
    if (e.surrT > 14 || dist(e.x, e.y, P.x, P.y) > 320) { e.state = 'run'; e.tgt = null; gsay(e, 'gangRun', true); }
    return true;
  }
  if (e.state === 'run') return true;
  if (e.boss || c.brawl || c.war || c.bossOf || c.hate <= 0 || e.hp > e.max * 0.32) return false;
  const live = gangAlive(c.members).length, n = c.members.length, dP = dist(e.x, e.y, P.x, P.y);
  if (live > Math.max(1, n * 0.5) || !P.active || G.over) return false;
  if (e.yields && dP < 220 && !P.car) { e.state = 'surrender'; e.tgt = null; e.surrT = 0; e.vx = e.vy = 0; releaseCover(e); gsay(e, 'gangGiveUp', true); G.surrenders = (G.surrenders || 0) + 1; return true; }
  if (!e.yields || dP >= 220) { e.state = 'run'; e.tgt = null; gsay(e, 'gangRun', true); return true; }
  return false;
}
// someone who gave up and the player walks up: the player takes their money (once)
function gangFrisk() {
  if (!P.active || P.car || G.over) return;
  for (const e of gangers) if (e.state === 'surrender' && !e.frisked && dist(e.x, e.y, P.x, P.y) < 26) {
    e.frisked = true; const m = Math.round(rr(3, 9)) * 1000; G.money += m; sfxCash(); toast('Lục túi kẻ đầu hàng: +' + fmtMoney(m), 2.5); say(e, 'Lấy hết đi, tha cho em!', true);
  }
}
// the moves that are not fighting: hang about the turf (in a loose ring, facing in), go after the player, close in on a raid
function gangMove(e, dt) {
  // a Trẻ Trâu off to the lot's bikes (6n-bikers.js: lotMountStart)
  if (e.state === 'hang' && e.goBike && G.t - e.goT < 0.2) { navigate(e, e.goBike.x, e.goBike.y, e.spd * 1.1, dt); return; }   // back to the bike (6n-bikers.js): the only way the feet go, or the ring around the crew pulls back and they stay behind
  if (e.state === 'hang' && e.lotBike) { navigate(e, e.lotBike.x, e.lotBike.y, e.spd * 0.85, dt); return; }
  if (e.state === 'hang' && e.yd && cbStand(e, dt)) return;   // a place of their own in the yard (6zzf-cancu.js)
  if (e.state === 'hang' && e.post) { btGuardMove(e, dt); return; }   // on guard at the player's villa (6zw-bietthu.js)
  if (e.state === 'hang') {
    const c = e.crew, n = Math.max(1, c.members.length), a = e.slot / n * TAU + 0.4, rad = c.brawl ? 70 + (e.slot % 3) * 55 : 16;
    let hx = c.x + Math.cos(a) * rad, hy = c.y + Math.sin(a) * rad;
    // a place in the ring that falls on the road: stand on the other side of the ring, or at its middle
    if (!c.brawl) {
      const key = c.x + ',' + c.y;
      if (e._hk !== key) {
        e._hk = key; e._hs = offKerb(hx, hy) ? 1 : offKerb(c.x * 2 - hx, c.y * 2 - hy) ? -1 : 0;
        // neither side of the ring is off the road (the middle of a wide road): the nearest pavement
        e._hp = e._hs ? null : offRoadNear(c.x + (hx - c.x) * 0.5, c.y + (hy - c.y) * 0.5, 160, 7);
      }
      if (e._hp) { hx = e._hp.x; hy = e._hp.y; } else { hx = c.x + (hx - c.x) * e._hs; hy = c.y + (hy - c.y) * e._hs; }
    }
    if (allyGoTo(e, hx, hy, dt, 6)) { e.a += wrapAng(Math.atan2(c.y - e.y, c.x - e.x) - e.a) * Math.min(1, dt * 2); e.vx = e.vy = 0; }
  } else if (e.state === 'boss') {
    // the boss stands in the middle of the HQ yard, facing the street
    const H = e.crew.bossOf || e.crew, q = H.bossAt || { x: H.x, y: H.y - 6, a: Math.PI / 2 }; if (allyGoTo(e, q.x, q.y, dt, 8)) { e.a += wrapAng(q.a - e.a) * Math.min(1, dt * 2); e.vx = e.vy = 0; }
  } else if (e.state === 'surrender') {
    // hands up, facing the player, not moving
    e.vx *= 0.7; e.vy *= 0.7; e.x += e.vx * dt; e.y += e.vy * dt; e.a = Math.atan2(P.y - e.y, P.x - e.x);
  } else if (e.state === 'run') {
    // away from the player as fast as the legs go; gone once well out of sight
    const ax = e.x - P.x, ay = e.y - P.y, d = Math.hypot(ax, ay) || 1;
    navigate(e, e.x + ax / d * 120, e.y + ay / d * 120, e.spd * 1.15, dt);
    if (d > 420 && !inView(e.x, e.y, 30)) e.gone = true;
  } else if (e.state === 'hunt') navigate(e, P.x, P.y, e.spd, dt);
  else if (e.state === 'raid' && e.clash) { const g = gangAlive(e.clash.members)[0]; if (g) navigate(e, g.x, g.y, e.spd * 0.9, dt); }
  else if (e.state === 'raid' && e.riot) {
    // after the nearest gangster still up, wherever they ran
    const g = brawlNearestGangster(e);
    if (g) navigate(e, g.x, g.y, e.spd, dt); else allyGoTo(e, BRAWL.x + Math.cos(e.phase) * 50, BRAWL.y + Math.sin(e.phase) * 50, dt, 20);
  }
  else if (e.state === 'flee') brawlFleeMove(e, dt);
  else if (e.state === 'tac') brawlTacMove(e, dt);
}

/* ---------- getting hit (bullets and blades from 6-combat) ---------- */
// bullets: gang members are hit by everyone but their own; raiders by the gang and the player;
// teammates and soldiers by the gang
function gangRayTargets(owner, test) {
  // a friendly crew's shots (owner 'mate') pass its own members; a rival's shots can hit them
  if (owner !== 'gang') for (const e of gangers) if (e.state !== 'down' && (!e.inCar || e.inCar.biker) && !(owner === 'mate' && friendlyCrew(e.crew))) test('ally', e, e.x, e.y, e.inCar ? 6 : 7);   // a biker can be shot off the saddle
  // a gang's shots hit the player's gang, and the crew the shooter is at war with (GANG.shooter: set by allyFight)
  const war = GANG.shooter && GANG.shooter.war;
  if (owner === 'gang') for (const e of gangers) if (e.state !== 'down' && !e.inCar && (friendlyCrew(e.crew) || (war && e.crew === war) || brawlHits(GANG.shooter, e.crew))) test('ally', e, e.x, e.y, 7);
  // the big war and the Trẻ Trâu riding round it: a stray shot can knock one off the bike, their bottles hit the war's gangs
  if (owner === 'gang' && GANG.shooter && (GANG.shooter.brawl || GANG.shooter.brawlTaunt)) for (const e of gangers) {
    if (e.state === 'down' || !e.crew || (e.inCar && !e.inCar.biker)) continue;
    if (GANG.shooter.brawl ? e.crew.brawlTaunt : e.crew.brawl && !e.inCar) test('ally', e, e.x, e.y, e.inCar ? 6 : 7);
  }
  // the player's own gang in the big war fights the troops sent in too
  if (owner === 'mate' && GANG.shooter && GANG.shooter.brawl) for (const list of [soldiers, raiders]) for (const e of list) if (e.riot && e.state !== 'down') test('ally', e, e.x, e.y, 7);
  if (owner === 'gang' || owner === 'player') for (const e of raiders) if (e.state !== 'down') test('ally', e, e.x, e.y, 7);
  if (owner === 'gang') for (const list of [mates, soldiers]) for (const e of list) if (e.state !== 'down' && !e.inCar && !(e.z > 0)) test('ally', e, e.x, e.y, 7);
  // the base by day: the guards shoot the intruder's team, and can be shot back
  if (owner === 'army') for (const e of mates) if (e.state !== 'down' && !e.inCar) test('ally', e, e.x, e.y, 7);
  if (ARMY.hostile && (owner === 'player' || owner === 'mate')) for (const e of soldiers) if (e.post && !e.riot && !e.nestSq && e.state !== 'down') test('ally', e, e.x, e.y, 7);
}
function gangHurt(e, dmg, dx, dy, owner) {
  const was = e.state; if (owner === 'player' && e.crew && e.crew.gtR) gtHelp(e.crew.gtR, 1, dmg);
  if (e.kt) e.ktBy = [owner === 'player' ? (!MELEE_NOW ? 'sung' : P.weapon === 'fist' ? 'dam' : 'dao') : 'dan', G.t];
  hurtAlly(e, dmg, dx, dy);
  // the player's side against a crew raiding the Trẻ Trâu bike lot: counted for the reward (lotHelpReward)
  if ((owner === 'player' || owner === 'mate') && e.crew && e.crew.lotRaid) { e.crew.helpDmg = (e.crew.helpDmg || 0) + dmg; if (e.state === 'down' && was !== 'down') e.crew.helpKills = (e.crew.helpKills || 0) + 1; }
  if (owner === 'player' && e.state === 'down' && was !== 'down' && e.kind !== 'police') xpKill(e.boss ? 40 : 8);
  if (owner === 'player' || owner === 'mate') {
    if (e.crew && e.crew.brawl) { if (e.state === 'down' && was !== 'down') brawlPlayerKill(e); if (!friendlyCrew(e.crew)) gangProvoke(e.crew); }
    else if (e.crew) { gangProvoke(e.crew); if (owner === 'player' && e.state === 'down') crime('shootgang'); if (e.boss && e.state === 'down' && was !== 'down') bossDown(e); }
    if (e.kind === 'police' && owner === 'player') crime('shootpolice');
  }
}
function gangMelee(owner, inArc, ca, sa, w) {
  let hit = false;
  const me = owner === 'player' || owner === 'mate';
  if (owner !== 'gang') for (const e of gangers) if (e.state !== 'down' && (!e.inCar || e.inCar.biker) && !(owner === 'mate' && friendlyCrew(e.crew)) && inArc(e.x, e.y, 6)) { gangHurt(e, w.dmg * 0.7, ca, sa, owner); hit = true; }
  if (me) for (const e of raiders) if (e.state !== 'down' && inArc(e.x, e.y, 6)) { gangHurt(e, w.dmg * 0.6, ca, sa, owner); hit = true; }
  if (owner === 'gang') {
    const war = GANG.shooter && GANG.shooter.war;
    if (war) for (const e of war.members) if (e.state !== 'down' && inArc(e.x, e.y, 6)) if (war.gt) { tnHurt(e, w.dmg * 0.6, ca, sa, 'gang'); hit = true; } else { hurtAlly(e, w.dmg * (rumbleCrew(GANG.shooter) ? 0.3 : 0.6), ca, sa); hit = true; }
    if (GANG.shooter && GANG.shooter.brawl) for (const e of gangers) if (e.state !== 'down' && !e.inCar && brawlHits(GANG.shooter, e.crew) && inArc(e.x, e.y, 6)) { hurtAlly(e, w.dmg * 0.6, ca, sa); hit = true; }
    // the war's gangs and the Trẻ Trâu who came to jeer: blows land both ways
    if (GANG.shooter && (GANG.shooter.brawl || GANG.shooter.brawlTaunt)) for (const e of gangers) if (e.state !== 'down' && e.crew && (GANG.shooter.brawl ? e.crew.brawlTaunt : e.crew.brawl) && (!e.inCar || e.inCar.biker) && inArc(e.x, e.y, 6)) { hurtAlly(e, w.dmg * 0.5, ca, sa); hit = true; }
    if (playerTargetable() && inArc(P.x, P.y, 6)) { if (voHurt(w.dmg * 0.3, Math.atan2(-sa, -ca), HITBY)) bleed(P.x, P.y, ca, sa, 3); hit = true; }
    for (const list of [mates, soldiers, raiders]) for (const e of list) if (e.state !== 'down' && !e.inCar && !(e.z > 0) && inArc(e.x, e.y, 6)) { hurtAlly(e, w.dmg * 0.6, ca, sa); hit = true; }
    for (const o of cops) if (o.state !== 'down' && inArc(o.x, o.y, 6)) { hurtCop(o, w.dmg * 0.6, ca, sa, false); hit = true; }
  }
  return hit;
}

/* ---------- the police raid ---------- */
function startRaid(crew) {
  const units = [];
  for (let tries = 0; tries < 30 && units.length < 3; tries++) {
    // out of sight if possible; otherwise further off, running in
    const s = freeSpotNear(crew.x, crew.y, 200, 320, true) || (tries > 12 && (freeSpotNear(crew.x, crew.y, 280, 400, false) || freeSpotNear(P.x, P.y, 150, 300, false))); if (!s) continue;
    const e = makeAlly('police', s.x, s.y, copLook(), { hp: 110, max: 110, inf: true, spd: 124, state: 'raid', clash: crew });
    allyGive(e, pick(['pistol', 'pistol', 'smg', 'shotgun', 'rifle']));
    e.a = Math.atan2(crew.y - s.y, crew.x - s.x);
    units.push(e); raiders.push(e);
  }
  if (!units.length) return false;
  crew.clash = { units };
  say(units[0], 'copGo', true);
  // the patrol car they came in, lights flashing
  const s = freeSpotNear(units[0].x, units[0].y, 30, 70, false);
  if (s) { const v = makeVehicle('police', s.x, s.y, units[0].a, { role: 'parked', sleep: true }); v.siren = true; crew.clash.car = v; }
  if (dist(crew.x, crew.y, P.x, P.y) < 400) toast('Cảnh sát đột kích băng ' + crew.def.name + '!', 3);
  return true;
}
function raidUpdate(crew) {
  const cl = crew.clash; if (!cl) return;
  const cops2 = gangAlive(cl.units), gang = gangAlive(crew.members);
  if (gang.length && cops2.length) return;
  if (!gang.length && cops2.length) say(cops2[0], 'copWin', true);
  else if (gang.length) { say(gang[0], 'gangWin', true); for (const u of cl.units) if (u.state !== 'down') { u.kind = 'leaver'; u.state = 'leave'; } }
  if (cl.car) cl.car.siren = false;
  for (const u of cl.units) u.clash = null;
  crew.clash = null;
}

/* ---------- per-frame update ---------- */
// a patrol car of the gang whose headquarters is H, somewhere on its turf out of sight
function spawnGangCar(H, def) {
  def = def || H.def; const type = pick(def.cars || ['sport', 'sport', 'sedan', 'moto', 'moto']);
  const col = type === 'moto' ? (def.cap === '#0f0f12' ? def.shirt : def.cap) : def.shirt;
  const v = spawnTraffic(H.x, H.y, 0, TURF_R, false, { type, role: 'gangpatrol', color: col });
  if (!v) return null;
  v.gangPatrol = GANG_DEFS.indexOf(def); v.home = H; v.tuned = true; v.ai.cruise = v.d.max * 0.68;   // fast and bold (passes slower cars, see aiRoute)
  if (type === 'moto') v.rider = { shirt: def.shirt, helmet: def.cap };
  return v;
}
// the player took a gang's car: that gang's crews nearby come after the player (not the player's own gang)
function gangCarJacked(v) {
  const def = GANG_DEFS[v.gangPatrol]; v.gangPatrol = undefined;
  if (!def || GANG_DEFS[G.gang] === def) return;
  toast('Anh vừa cướp xe của băng ' + def.name + '!', 2.5);
  for (const c of GANG.crews) if (c.def === def && !c.brawl && dist(c.x, c.y, P.x, P.y) < 700) gangIrk(c, 'gangLook');
}
function gangsUpdate(dt) {
  if (G.state === 'title' || !P.active) return;
  hqUpdate(dt);
  warUpdate(dt);
  brawlUpdate(dt);
  turfUpdate(dt);
  bikersUpdate(dt); voxTick(dt);
  csgtUpdate(dt);   // traffic police after the Trẻ Trâu packs (6zb-csgt.js)
  phoneUpdate(dt);
  bizUpdate(dt);
  ownRaidUpdate(dt);
  zgdUpdate();         // đàn em giữ khu (6zg-owngang.js)   // rival gangs hit the player's own HQ (6zg-owngang.js)
  capUpdate(dt);   // the gangs' convoys to the sights of the south (6z-capture.js)
  carShotTick(dt);   // gunpoint on cars; bikes knocked over by a shot rider (6za-carshot.js)
  storyTick(dt);   // the story: subtitles, a failed mission, the next one in turn (6y-story.js)
  // patrolling crews come and go around the camera: mostly inside a gang's turf (that gang's
  // crews), now and then one passing through elsewhere; fewer on zombie night
  GANG.spawnT -= dt;
  if (GANG.spawnT <= 0) {
    GANG.spawnT = rr(8, 16);
    const want = ZG.on ? 1 : HORDE.on ? 6 : gangTurf(cam.x, cam.y) ? 6 : 4;   // busier inside a turf
    if (GANG.crews.filter(c => !c.hq && !c.war && !c.brawl && !c.zg && !c.bossOf && !c.backup && !c.atk && !c.biker).length < want) {
      const s = gangSpot(cam.x, cam.y, 450, 850, true), H = s && gangTurf(s.x, s.y);
      // only on the streets of the city or the new east side (never on a bridge or out in the country)
      const town = s && s.x > 0 && (regionAtPoint(s.x, s.y) || (H && s.x < SPAN));
      // inside a turf: the crews of whoever holds that zone (the player's own zone: the player's gang, or nobody)
      const D = s && turfDefAt(s.x, s.y);
      const def = D || (Math.random() < 0.3 ? pick(GANG_DEFS) : null), near = s && def && GANG.crews.some(c => c.def !== def && dist(c.x, c.y, s.x, s.y) < GAME_CONFIG.gangs.gap);   // gangs keep apart
      if (town && dist(s.x, s.y, BASE.cx, BASE.cy) > 1000 && D !== null && def && !near) spawnCrew(s.x, s.y, def);
    }
  }
  // gang cars cruise the turf the camera is in (or near): tuned sports cars, saloons and bikes in
  // the gang's colours with loud pipes (growl: audioUpdate in 4-ui.js; pops and bangs: exhaustFx)
  GANG.carT -= dt;
  if (GANG.carT <= 0) {
    GANG.carT = rr(3, 6);
    // one that has driven off (far and out of sight) goes, so a new one can turn up on the turf
    for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v.gangPatrol !== undefined && v.driver === 'ai' && (dist(v.x, v.y, cam.x, cam.y) > 1000 || (v.home && dist(v.x, v.y, v.home.x, v.home.y) > TURF_R * 1.4)) && !inView(v.x, v.y, 80)) removeVehicle(k); }
    const H = gangTurf(cam.x, cam.y) || GANG_HQ.find(h => dist(h.x, h.y, cam.x, cam.y) < TURF_R + 500);
    const n = vehicles.filter(v => v.gangPatrol !== undefined && v.driver === 'ai' && !v.dead).length;
    const D = turfDefAt(cam.x, cam.y);
    if (H && D !== null && n < (ZG.on ? Math.min(1, GANG.cars) : GANG.cars) && !BRAWL.on) spawnGangCar(H, D);
  }
  // now and then the police raid a crew near the player (not while the player is wanted, not on zombie night)
  GANG.clashT -= dt;
  if (GANG.clashT <= 0) {
    GANG.clashT = rr(70, 140);
    if (!ZG.on && !HORDE.on && G.stars === 0) {
      const c = GANG.crews.find(c => !c.biker && !c.clash && !c.brawl && !c.zg && !c.bossOf && !c.atk && !c.backup && c.hate <= 0 && gangAlive(c.members).length >= 2 && dist(c.x, c.y, P.x, P.y) < 1100);
      if (c) startRaid(c);
    }
  }
  const aimAt = typeof gunAiming === 'function' && gunAiming();
  for (let i = GANG.crews.length - 1; i >= 0; i--) {
    const c = GANG.crews[i], live = gangAlive(c.members);
    if (live.length) { let sx = 0, sy = 0; for (const e of live) { sx += e.x; sy += e.y; } c.mx = sx / live.length; c.my = sy / live.length; }
    if (c.hate > 0) c.hate -= dt * (dist(c.x, c.y, P.x, P.y) > 800 ? 3 : 1);
    raidUpdate(c);
    // a crew standing about in the road: it moves to the pavement (người dùng yêu cầu: không tràn ra đường)
    if (!c.biker && !c.brawl && !c.cap && !c.capRide && !c.hq && !c.bossOf && c.hate <= 0 && !c.war && !c.clash && c._orK !== c.x + ',' + c.y) {
      // (the nearest pavement first: a wide open place further off is often a yard behind the houses, with no way in)
      const q = offRoadNear(c.x, c.y, 120, 30) || offRoadNear(c.x, c.y, 260, 30);
      if (q) { c.x = q.x; c.y = q.y; }
      c._orK = c.x + ',' + c.y;
    }
    // patrol: walk together to another corner of the turf, stop a while, move on
    if (!c.biker && !c.clash && !c.war && c.hate <= 0 && (c.moveT -= dt) <= 0) {
      c.moveT = rr(12, 22);
      let s = gangSpot(c.x, c.y, 140, 300, false);
      if (c.home && s && dist(s.x, s.y, c.home.x, c.home.y) > TURF_R) s = gangSpot(c.home.x, c.home.y, 120, TURF_R * 0.7, false);
      if (s) { c.x = s.x; c.y = s.y; }
    }
    // bumped into: the one walked into turns and swears (and the crew fights, without gangs.onlyBack)
    if (live.length && c.hate <= 0 && !friendlyCrew(c) && !P.car && P.active && !G.over && Math.hypot(P.vx, P.vy) > 24)
      for (const e of live) if (dist(e.x, e.y, P.x, P.y) < 15.5) { e.a = Math.atan2(P.y - e.y, P.x - e.x); gangIrk(c, 'gangBump', e); break; }
    // the player close by: a look and a word; a gun on one of them: a warning, then a fight
    if (live.length && c.hate <= 0 && playerTargetable()) {
      let near = null, nd = 1e9;
      for (const e of live) { const d = dist(e.x, e.y, P.x, P.y); if (d < nd) { nd = d; near = e; } }
      if (nd < 45 && (c.look += dt) > 2.5) { c.look = -6; say(near, friendlyCrew(c) ? rankHi() : 'gangLook', true); }
      if (friendlyCrew(c)) continue;
      let aimed = false;
      if (aimAt) for (const e of live) { const d = dist(e.x, e.y, P.x, P.y); if (d < 220 && Math.abs(wrapAng(Math.atan2(e.y - P.y, e.x - P.x) - P.aim)) < 0.12 + 10 / d) aimed = true; }
      if (aimed) { if (c.warn <= 0) say(near, 'gangWarn', true); c.warn += dt; if (c.warn > 1.3 && !GAME_CONFIG.gangs.onlyBack) gangProvoke(c); } else c.warn = Math.max(0, c.warn - dt);
    }
    // gone: everyone down, or the whole crew far away and out of sight
    const far = !c.brawl && !c.cap && !c.gtR && c.members.every(e => dist(e.x, e.y, cam.x, cam.y) > 2000 && !inView(e.x, e.y, 40));
    if ((!live.length && !c.members.some(e => e.state === 'down')) || far) {
      for (const e of c.members) e.gone = true;
      if (c.clash) { for (const u of c.clash.units) u.clash = null; c.clash = null; }
      if (c.war) { c.war.war = null; c.war = null; }
      GANG.crews.splice(i, 1);
    }
  }
  for (const list of [gangers, raiders]) for (let k = list.length - 1; k >= 0; k--) {
    const e = list[k];
    if (!e.gone && !e.inCar) {
      allyStep(e, dt);   // (a fallen one drops their weapon: dropWeapon in hurtAlly)
    }
    if (e.gone || (e.kind === 'leaver' && dist(e.x, e.y, cam.x, cam.y) > 2000)) list.splice(k, 1);
  }
  // nobody stands inside anybody else
  const all = gangers.concat(raiders).filter(e => e.state !== 'down' && !e.inCar);
  for (let a = 0; a < all.length; a++) {
    const A = all[a];
    if (!P.car) separate(A, P, 13);
    for (let b = a + 1; b < all.length; b++) { const B = all[b]; if (Math.abs(A.x - B.x) < 13 && Math.abs(A.y - B.y) < 13) separate(A, B, A.squeeze && B.squeeze ? 6.5 : 13); }
  }
}

/* ---------- drawing ---------- */
function drawGangs3() {
  const dq = QB.decN, shadowA = 0.5 - R3.night * 0.18;
  for (const list of [gangers, raiders]) for (const e of list) {
    if (e.inCar || !inView(e.x, e.y, 30) || !ciSeen(e)) continue;
    const down = e.state === 'down' || e.knockT > 0, moving = Math.hypot(e.vx, e.vy) > 8;
    const gave = e.state === 'surrender', ran = e.state === 'run';
    const o = Object.assign(heldWeapon(down || gave || ((e.state === 'hang' || e.state === 'boss') && !e.crew.clash) ? null : e.weapon, e.swingT / 0.24), WEAP[e.weapon].blade ? dvOf(e) : null, { cap: !e.boss && !e.noCap && !e.look.bare, capCol: e.capCol || (e.crew ? e.crew.def.cap : '#1b2742'), emo: down ? 'sad' : gave || ran ? 'scared' : e.state === 'fight' || e.state === 'hunt' ? 'angry' : 'calm' });
    if (gave) o.act = 'hands';
    if (e.boss) o.scale = 1.1;
    o.fall = fallOf(e, down); if (e.crouch && !down) o.crouch = true;
    if (o.gun) o.up = raiseGun(e, gunReady(e)); else if (o.blade) o.rdy = foeNear(e);
    o.vary = !e.boss; o.see = !o.gun && !e.tgt;
    if (e.hopY) o.y = e.hopY;
    o.ez = e.ez || 0; o.hp = e.hp;
    if (!down && puffing(e)) { o.act = 'puff'; o.up = 0; }
    const yd = down ? null : cbPose(e); if (yd) { o.act = yd.act; o.job = 'job'; o.tm = G.t + e.phase; if (yd.sit) { o.y = yd.sofa ? CL_SIT_SOFA : CL_SIT; o.fl = 0; o.vary = o.see = false; } }
    else if (!down && !moving && !o.act && !o.gun) { const id = bvIdle(e); if (id) { o.act = id; o.job = 'job'; o.tm = G.t + e.phase; } }   // a crew standing about: smoking, chatting, a drink
    person(e.look, e.x, e.y, e.a, down ? 'down' : yd && yd.sit ? 'pass' : 'walk', e.phase, moving && !down, o);
    qPush(dq, e.x, o.ez + 0.5, e.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, shadowA);
  }
}
function drawGangTags(c) {
  drawHQTags(c);
  drawTurfTags(c); ktTag(); xomTag();
  for (const crew of GANG.crews) {
    // the gang's name over the crew, a health bar over members that are after the player
    const live = gangAlive(crew.members);
    if (!live.length) continue;
    const e0 = live[0]; if (!ciSeen(e0)) continue;
    if (e0.boss) {
      // the boss: name and title, and a health bar always
      const p = tagAt(e0, e0.x, e0.y, 30, '★ ' + e0.name.toUpperCase() + ' · ĐẠI CA ' + crew.def.name.toUpperCase(), crew.def.tag, 400, 16); if (!p) continue;
      const w = 44; c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(p.x - w / 2, p.y - 4, w, 5); c.fillStyle = crew.def.tag; c.fillRect(p.x - w / 2, p.y - 4, w * clamp(e0.hp / e0.max, 0, 1), 5);
      continue;
    }
    if (!e0.kt) tagAt(crew, e0.x, e0.y, 34, (crew.hate > 0 ? '⚠ ' : crew.war ? '⚔ ' : '') + 'Băng ' + crew.def.name, crew.def.tag, 260, 14);
    if (crew.hate > 0) for (const e of live) {
      if (!inView(e.x, e.y, 20)) continue;
      const p = project(e.x, 27, e.y, _pp); if (!p || tagOut() || tagAlpha(e, e.x, e.y, 27, 450) < 0.5) continue;
      const w = 26; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(p.x - w / 2, p.y, w, 4); c.fillStyle = '#ff4b5c'; c.fillRect(p.x - w / 2, p.y, w * clamp(e.hp / e.max, 0, 1), 4);
    }
  }
  for (const list of [gangers, raiders]) for (const e of list) {
    if (!(e.sayT > 0) || !e.say || e.inCar || !inView(e.x, e.y, 20)) continue;
    const p = project(e.x, 27, e.y, _pp), a = p ? tagAlpha(e, e.x, e.y, 27, 450) : 0; if (a < 0.03) continue;
    c.globalAlpha = Math.min(1, e.sayT * 2) * a; tagPill(e.say, p.x, p.y - 24, e.crew ? e.crew.def.tag : '#4dabf7', true); c.globalAlpha = 1;
  }
}
