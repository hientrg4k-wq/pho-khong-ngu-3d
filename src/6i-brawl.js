/* =====================================================================
   ĐẠI CHIẾN BĂNG ĐẢNG: a big event started from the pause menu.
   The three gangs (BRAWL_N members each, BRAWL_HP health, every kind of weapon)
   meet at one crossroads between their turfs and fight each other.
   The player can call in the army and the police (K, or the pause menu): army
   trucks and police cars drive in, unload and put the riot down; the gangs
   fight back. A gang down to fewer than BRAWL_FLEE runs for its own cars and
   motorbikes (in the gang's colours) and drives off home.
   ===================================================================== */
const BRAWL = { on: false, x: 0, y: 0, crews: [], cars: [], convoy: [], called: false, kills: 0, t: 0, round: 0, roster: [] };
const BRAWL_HP = 500, BRAWL_FLEE = 10;
// per gang: all four gangs now (người dùng yêu cầu: thêm Bạch Ưng vào đại chiến), about as many in all as
// three gangs of 30 were
const brawlN = () => (LOWEND ? 14 : 24);
const BRAWL_WEAP = ['pistol', 'pistol', 'smg', 'smg', 'shotgun', 'rifle', 'rifle', 'machete', 'sword', 'spear'];
const BRAWL_SAY = {
  brawlGo: ['Hôm nay phân thắng bại!', 'Anh em, xông lên!', 'Không chừa đứa nào!', 'Khu này là của bọn tao!'],
  brawlFlee: ['Rút! Rút mau!', 'Lên xe! Chạy thôi!', 'Không trụ nổi nữa, rút!'],
  brawlWin: ['Thắng rồi! Về thôi anh em!', 'Bãi này là của bọn tao!', 'Hết đứa nào dám đánh!'],
  riotGo: ['Quân đội đây! Hạ vũ khí!', 'Dẹp loạn! Tiến lên!', 'Vây chặt chúng lại!'],
  riotWin: ['Đã dẹp yên!', 'Khu vực đã an toàn!'],
  brawlBack: ['Lùi lại! Về chỗ xe!', 'Rút về núp đã!', 'Đông quá, lùi lại!'],
  brawlCharge: ['Xông lên! Chém hết!', 'Anh em, lao vào!', 'Bọc sườn xong rồi, lên!'],
  brawlUnite: ['Công an tới! Thôi đánh nhau, cùng chống!', 'Tạm hòa! Đánh bọn lính trước!', 'Ba băng hợp lại, vừa đánh vừa rút!'],
};
Object.assign(SAY, BRAWL_SAY);
// the fight is at the disputed ground (ARENA in 1b-land.js)
function brawlArena() { return { x: ARENA.cx, y: ARENA.cy }; }
const brawlLive = c => c.members.filter(e => e.state !== 'down' && !e.gone && !e.inCar);
// spots in a lane along the roads out of a crossroads (n): for parked getaway rides and the convoy
function laneSpots(n, from, to, step) {
  const out = [];
  for (const nb of n.nb) {
    const B = nodes[nb], len = dist(n.x, n.y, B.x, B.y), dx = (B.x - n.x) / len, dy = (B.y - n.y) / len;
    for (let d = from; d <= Math.min(to, len - 40); d += step) out.push({ x: n.x + dx * d - dy * LANE, y: n.y + dy * d + dx * LANE, a: Math.atan2(dy, dx), n, nb });
  }
  return out;
}
const cityNodes = () => nodes.filter(n => !n.xg && !n.land && n.nb && n.nb.length);
const brawlCrewOf = e => e && e.crew && e.crew.brawl ? e.crew : null;
function brawlCanStart() { return !BRAWL.on && !ZG.on && !G.mission && P.active && !G.over; }

// each gang's rides to the war: vans, cars and motorbikes in its colours, enough seats for everyone
function brawlFleet(N) { return N >= 24 ? ['van', 'van', 'sedan', 'moto', 'moto'] : ['van', 'sedan', 'moto', 'moto']; }
const SEATS = { van: 16, sedan: 4, suv: 4, moto: 2 };
// spots in the lanes round the crossroads nearest a point (the gang's HQ), nearest first
function streetSpots(x, y, n) {
  const ns = cityNodes().sort((a, b) => dist2(a.x, a.y, x, y) - dist2(b.x, b.y, x, y)).slice(0, 6), out = [];
  for (const nd of ns) for (const p of laneSpots(nd, 50, 330, 56)) {
    if (out.length >= n) return out;
    if (solidAt(p.x, p.y) || anyVehicleNear(p.x, p.y, 34) || out.some(q => dist2(q.x, q.y, p.x, p.y) < 40 * 40)) continue;
    out.push(p);
  }
  return out;
}
// which corner lot each gang drives to: the gang from the south takes the south lot (via the
// southern road), the other two share the northern road (east lot, west lot)
// every gang in the war, Bạch Ưng (GANG_DEFS[3]) too (người dùng yêu cầu); BRAWL.round counts the wars
function nextBrawlRoster() {
  BRAWL.round++;
  return GANG_DEFS.slice();
}
// the three corners by where the gangs' HQs are (the southern one to the south-west corner); a gang
// past the third (Bạch Ưng) gets the lot inside the south gate (ARENA.lots[3])
function brawlLots(roster) {
  const hqs = roster.map(def => GANG_HQ.find(H => H.def === def));
  const k = hqs.map((_, i) => i).filter(i => i < 3), s = k.slice().sort((a, b) => hqs[b].y - hqs[a].y)[0];
  const north = k.filter(i => i !== s).sort((a, b) => hqs[b].x - hqs[a].x);
  const lot = []; lot[north[0]] = 0; lot[north[1]] = 1; lot[s] = 2;
  for (let i = 3; i < roster.length; i++) lot[i] = 3;
  return lot;
}
// the way into the arena to a lot: the road, the gate, inside, round the ring
function lotRoute(L, k) {
  const g = ARENA.gates[L.gate];
  // the spots: rows of three, 50 apart, the second row further into the corner (vans need the room)
  const q = ARENA.corners[L.corner] || { sx: 1, sy: L.gate ? -1 : 1 };
  return { T: { x: L.x + q.sx * ((k % 3) * 50 - 50), y: L.y + q.sy * (Math.floor(k / 3) % 2) * 46, near: 24 },
    via: [{ x: g.out.x, y: g.out.y, near: 60 }, { x: g.inn.x, y: g.inn.y, near: 30 }, ...L.via.map(p => ({ x: p.x, y: p.y, near: 30 }))] };
}
// a held-up car goes on to its own lot: the first free spot near it, unseen (false: no room, or in view)
function lotHop(v) {
  const L = v.lot, q = ARENA.corners[L.corner] || { sx: 1, sy: L.gate ? -1 : 1 };
  for (let k = 0; k < 12; k++) {
    const x = L.x + q.sx * ((k % 3) * 50 - 50), y = L.y + q.sy * (Math.floor(k / 3) - 1) * 46;
    if (inView(x, y, 60) || solidAt(x, y) || vehicles.some(o => o !== v && dist(o.x, o.y, x, y) < 46) || gangers.some(e => !e.inCar && !e.gone && dist(e.x, e.y, x, y) < 26)) continue;
    v.x = x; v.y = y; v.a = L.gate ? -Math.PI / 2 : Math.PI / 2; v.vx = v.vy = v.w = 0; v.moved = true; v.slowT = 0; v.bestD = Infinity; v.ai.via = []; v.ai.cpts = null; v.ai.arrived = true;
    return true;
  }
  return false;
}
function startBrawl() {
  if (!brawlCanStart()) return false;
  const A = brawlArena();
  Object.assign(BRAWL, { on: true, x: A.x, y: A.y, crews: [], cars: [], convoy: [], called: false, kills: 0, t: 0, sent: { army: 0, police: 0 }, depart: null, winner: null, winT: 0, myCalls: 0, myT: -99, united: false, waves: 0, waveT: 0, armyDead: 0, armyReinf: 0, armyRT: 0, tx: undefined, ty: undefined });
  const roster = nextBrawlRoster(), N = brawlN(), lots = brawlLots(roster);
  BRAWL.roster = roster;
  roster.forEach((def, k) => {
    const H = GANG_HQ.find(H => H.def === def), L = ARENA.lots[lots[k]];
    const crew = spawnCrew(H.x, H.y, def, N);
    Object.assign(crew, { brawl: true, home: null, moveT: 1e9, x: A.x, y: A.y, hq: false, flee: false, lot: L, arrived: false, side: { x: L.x, y: L.y } });
    for (const e of crew.members) {
      e.hp = e.max = BRAWL_HP; e.state = 'hang';
      e.weapon = 'fist'; e.ammo = {}; allyGive(e, pick(BRAWL_WEAP));
      if (Math.random() < 0.5) e.ammo.pistol = WEAP.pistol.pick * 4;          // a sidearm for later
      e.role = brawlRole(e);
    }
    BRAWL.crews.push(crew);
    // everyone gets in at the HQ and the convoy drives off, one after another
    const fleet = brawlFleet(N), spots = streetSpots(H.x, H.y, fleet.length);
    const riders = crew.members.slice();
    fleet.forEach((kind, j) => {
      const p = spots[j]; if (!p || !riders.length) return;
      const moto = kind === 'moto', type = kind === 'suv' ? 'sedan' : kind;
      const v = makeVehicle(type, p.x, p.y, p.a, { driver: 'ai', role: 'gangcar', color: moto ? def.cap === '#0f0f12' ? def.shirt : def.cap : def.shirt, model: kind === 'suv' ? 'suv' : undefined });
      v.keep = true; v.tuned = true; v.gangCar = crew; v.riders = []; v.seats = SEATS[kind]; v.toArena = true; v.callT = 0; v.lot = L;
      if (moto) v.rider = { shirt: def.shirt, helmet: def.cap };
      const r = lotRoute(L, j);
      v.ai = { kind: 'goto', T: r.T, via: r.via, waitT: j * 1.1, aggr: moto ? 0.8 : 0.78, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
      BRAWL.cars.push(v);
    });
    // everyone gets a seat in turn, so every car and bike of the convoy carries someone (a van takes 16)
    const mine = BRAWL.cars.filter(v => v.gangCar === crew);
    for (let pass = 0; riders.length && pass < 20; pass++) for (const v of mine) if (riders.length && v.riders.length < v.seats) { const e = riders.shift(); e.inCar = v; e.x = v.x; e.y = v.y; v.riders.push(e); }
    for (const v of mine) if (v.type === 'moto' && v.riders.length > 1) v.passenger = { shirt: def.shirt, helmet: def.cap };
    // not enough room in the street for every car: the rest squeeze into the vans and cars
    for (let j = 0; riders.length; j++) {
      const cars = BRAWL.cars.filter(v => v.gangCar === crew && v.type !== 'moto'); if (!cars.length) break;
      const v = cars[j % cars.length], e = riders.shift(); e.inCar = v; e.x = v.x; e.y = v.y; v.riders.push(e); v.seats = Math.max(v.seats, v.riders.length);
    }
    for (const e of riders) { e.gone = true; }
  });
  G.waypoint = { x: A.x, y: A.y }; G.gps = null;
  bigMsg('ĐẠI CHIẾN BĂNG ĐẢNG', 'Cả 4 băng (có Bạch Ưng) lái xe tới BÃI TRANH CHẤP · bấm K gọi quân đội dẹp loạn', 'bad', 4);
  toast('Xem đoàn xe các băng trên bản đồ (M)', 3);
  sfxWave();
  updateBrawlLabel();
  return true;
}
// a gang's ride that reached its lot (or got as close as it could): everyone out and into the fight
function unloadGang(v) {
  const c = v.gangCar;
  // one by one out of the doors (6m-doors.js); the others wait in their seats
  carUnload(v, v.riders.slice(), (e, s) => { e.inCar = null; e.x = s.x; e.y = s.y; e.vx = e.vy = 0; e.state = 'hang'; e.thinkT = rr(0, 0.4); e.a = Math.atan2(BRAWL.y - s.y, BRAWL.x - s.x); });
  if (v.riders.length && !c.arrived) { say(v.riders[0], 'brawlGo', true); if (dist(cam.x, cam.y, v.x, v.y) < 900) toast('Băng ' + c.def.name + ' đã tới bãi tranh chấp!', 2.5); }
  c.arrived = true;
  v.riders.length = 0; v.passenger = null; v.toArena = false;
  v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'gangcar'; v.sleep = false;
}
// out of the arena from a lot: round the ring, line up with the gate well inside, then straight out
function exitRoute(L) {
  const g = ARENA.gates[L.gate], s = L.gate ? 1 : -1;
  return [...L.via.slice(1).reverse().map(p => ({ x: p.x, y: p.y, near: 34 })), { x: g.x, y: g.y - s * 110, near: 26 }, { x: g.x, y: g.inn.y, near: 16 }, { x: g.out.x, y: g.out.y + s * 30, near: 40 }];
}
// a car stuck far away and out of sight: put it on the dirt road to its gate, out of sight too
function arenaHop(v, gi) {
  const g = ARENA.gates[gi], r = gi ? ARENA.roadS : ARENA.roadN, dir = gi ? 1 : -1;
  for (let d = 260; d < Math.abs(r.y1 - r.y0) - 40; d += 60) {
    const x = r.x + (Math.random() < 0.5 ? -8 : 8), y = g.out.y + dir * d;
    if (inView(x, y, 60) || anyVehicleNear(x, y, 50)) continue;
    v.x = x; v.y = y; v.a = -dir * Math.PI / 2; v.vx = v.vy = v.w = 0;
    if (v.ai) { v.ai.cpts = null; v.ai.pathT = 0; v.ai.revT = 0; v.ai.stuckT = 0; }
    return true;
  }
  // no room out of sight on the dirt road (a short one, or all of it in view): on the bridge road it
  // comes off instead, driving towards it
  {
    const yR = gi ? CAUSE[1] : CAUSE[0];
    for (let d = 300; d < 1500; d += 60) for (const s of [1, -1]) {
      const x = r.x + s * d, y = yR + s * -12;       // keep to the right-hand lane heading for the dirt road
      if (inView(x, y, 60) || anyVehicleNear(x, y, 50) || solidAt(x, y) || circAt(x, y, 12)) continue;
      v.x = x; v.y = y; v.a = s > 0 ? Math.PI : 0; v.vx = v.vy = v.w = 0;
      if (v.ai) { v.ai.cpts = null; v.ai.pathT = 0; v.ai.revT = 0; v.ai.stuckT = 0; }
      return true;
    }
  }
  return false;
}
// the army and the police roll in: trucks full of soldiers, patrol cars with officers
// the convoy sets out from home: army trucks from the army base, patrol cars from the police
// headquarters, lined up in the yard nose to the gate, leaving one after another
const DEPOTS = {
  army: { name: 'Căn cứ Quân đội', H: BASE, a: Math.PI / 2, gap: 75 },
  police: { name: 'Trụ sở Công an', H: PHQ, a: Math.PI / 2, gap: 60 }
};
function depotSpots(kind, n) {
  const D = DEPOTS[kind], H = D.H, out = [];
  const lane = kind === 'police' ? PHQ.lineup : [0, 1, 2, 3].map(k => ({ x: H.gx, y: H.y1 - 70 - k * D.gap }));
  for (const p of lane) { if (out.length >= n) break; if (!solidAt(p.x, p.y) && !circAt(p.x, p.y, 14) && !anyVehicleNear(p.x, p.y, 30)) out.push(p); }
  return out;
}
// one army truck or patrol car of the convoy. p: its spot at home (null: hop = it comes on the dirt
// road out of sight, a patrol car nearby or a reinforcement truck); k: its turn to leave home
function troopCar(kind, p, k, hop) {
  const D = DEPOTS[kind], H = D.H, army = kind === 'army';
  if (!p) p = { x: H.gx, y: H.y1 - 70 };
  const v = (army ? armyCar : (x, y, a, o) => makeVehicle('police', x, y, a, o))(p.x, p.y, D.a, { driver: 'ai', role: 'convoy' });
  // everyone to the fourth corner (ARENA.troopLot), in by the south gate along the edge lane
  const r = troopRoute(BRAWL.convoy.length);
  v.ai = { kind: 'goto', T: r.T, via: [{ x: H.gx + (p.x - H.gx) * 0.3, y: H.y1 - 30, near: 22 }, { x: H.gx, y: H.y1 + 46, near: 26 }, ...r.via],
    waitT: k * 1.4 + (army ? 0.6 : 0), aggr: 0.8, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
  v.keep = true; v.siren = true; v.troop = army ? (LOWEND ? 8 : 10) : 4; v.army = army; v.callT = 0; v.from = D.name;
  if (hop) {
    if (!arenaHop(v, ARENA.troopLot.gate)) { const i = vehicles.indexOf(v); if (i >= 0) removeVehicle(i); return null; }
    v.hopped = true; v.ai.via = r.via; v.ai.waitT = k * 0.8; v.from = army ? 'Quân đội tiếp viện' : 'Xe tuần tra gần đó';
  }
  BRAWL.convoy.push(v);
  return v;
}
// (người dùng yêu cầu: đại chiến nhiều cảnh sát hơn) patrol cars per call: the ones from the
// headquarters yard, and more patrols from around town that come straight in by the dirt road
const BRAWL_POLICE_PATROL = () => (LOWEND ? 1 : 3);
function callTroops(again) {
  if (!BRAWL.on || (BRAWL.called && !again)) return false;
  BRAWL.called = true; BRAWL.waves = (BRAWL.waves || 0) + 1;
  const n = LOWEND ? 2 : 3;
  BRAWL.depart = { t: G.t };
  for (const kind of ['army', 'police']) depotSpots(kind, n).forEach((p, k) => troopCar(kind, p, k));
  for (let k = 0; k < BRAWL_POLICE_PATROL(); k++) troopCar('police', null, k, true);
  if (again) { bigMsg('TĂNG VIỆN DẸP LOẠN', 'Đợt ' + BRAWL.waves + ': thêm xe quân đội và công an đang tới · còn ' + brawlLeft() + ' tên', 'good', 3); }
  else { bigMsg('HUY ĐỘNG LỰC LƯỢNG', 'Xe xuất phát từ Trụ sở Công an và Căn cứ Quân đội, vào góc Đông Nam của bãi · xem bản đồ (M)', 'good', 3.6); toast('Đoàn xe đã rời trụ sở, theo dõi trên bản đồ', 3.5); }
  sfxWanted();
  updateBrawlLabel();
  return true;
}
// (người dùng yêu cầu: bộ đội có tiếp viện) like the gangs' vans: every ARMY_REINF_STEP soldiers
// down, more trucks of soldiers come in by the dirt road (out of sight), up to ARMY_REINF_MAX times
const ARMY_REINF_MAX = 4;
const armyReinfStep = () => (LOWEND ? 4 : 6);
const armyReinfCars = () => (LOWEND ? 1 : 2);
function brawlArmyReinf(dt) {
  if (!BRAWL.called || !BRAWL.united) return;
  for (const s of soldiers) if (s.riot && s.state === 'down' && !s.bDown) { s.bDown = true; BRAWL.armyDead = (BRAWL.armyDead || 0) + 1; }
  BRAWL.armyRT = (BRAWL.armyRT || 0) + dt;
  const sent = BRAWL.armyReinf || 0, owed = Math.floor((BRAWL.armyDead || 0) / armyReinfStep());
  if (sent >= ARMY_REINF_MAX || owed <= sent || BRAWL.armyRT < 12 || brawlLeft() === 0) return;
  BRAWL.armyRT = 0; BRAWL.armyReinf = sent + 1;
  let n = 0; for (let k = 0; k < armyReinfCars(); k++) if (troopCar('army', null, k, true)) n++;
  if (!n) return;
  bigMsg('QUÂN ĐỘI TIẾP VIỆN', n + ' xe lính đang tới bãi (đợt ' + BRAWL.armyReinf + '/' + ARMY_REINF_MAX + ') · còn ' + brawlLeft() + ' tên', 'good', 2.8);
  sfxWanted();
}
// the way in for the army and the police: the south gate, then east along the edge lane to the
// fourth corner, each vehicle its own spot (they are big)
function troopRoute(k) {
  const L = ARENA.troopLot, g = ARENA.gates[L.gate];
  const q = ARENA.corners[L.corner];
  return { T: { x: q.x + q.sx * (70 + (k % 3) * 95), y: q.y + q.sy * (70 + (Math.floor(k / 3) % 3) * 75), near: 30 },
    via: [{ x: g.out.x, y: g.out.y, near: 60 }, { x: g.inn.x, y: g.inn.y, near: 34 }, ...L.via.map(q => ({ x: q.x, y: q.y, near: 34 }))] };
}
function unloadTroops(v) {
  const army = v.army, q = ARENA.corners[ARENA.troopLot.corner];
  for (let k = 0; k < v.troop; k++) {
    const s = troopSpot(v, k);
    // they hold their corner (behind its fort) and fight from there; with nobody to shoot they push on
    const post = { x: q.x + q.sx * rr(170, 330), y: q.y + q.sy * rr(170, 330), a: 0 };
    let e;
    if (army) e = spawnSoldier(s.x, s.y, { riot: true, post, state: 'guard', weapon: pick(['rifle', 'rifle', 'smg', 'shotgun']), hp: 650, max: 650 });
    else { e = makeAlly('police', s.x, s.y, copLook(), { hp: 480, max: 480, inf: true, spd: 124, state: 'raid', riot: true }); allyGive(e, pick(['pistol', 'smg', 'shotgun', 'rifle'])); raiders.push(e); }
    e.a = Math.atan2(BRAWL.y - s.y, BRAWL.x - s.x);
    if (k === 0) say(e, army ? 'riotGo' : 'copGo', true);
    BRAWL.sent[army ? 'army' : 'police']++;
  }
  v.troop = 0; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; v.sleep = false;
  brawlUnite();
}
/* ---------- who fights whom in the gang war ---------- */
// a gang member: the other gangs, and the troops and officers sent in
function brawlFoesForGang(e, out) {
  const c = brawlCrewOf(e); if (!c || c.flee) return;
  // (once the troops are on the ground the gangs stand together: only the troops)
  if (!BRAWL.united) for (const o of BRAWL.crews) if (o !== c) for (const g of o.members) if (g.state !== 'down' && !g.gone && !g.inCar) out.push(g);
  for (const s of soldiers) if (s.riot && s.state !== 'down') out.push(s);
  for (const r of raiders) if (r.riot && r.state !== 'down') out.push(r);
  if (!BRAWL.united) bkAnnoyFoe(e, out);
}
// a soldier or an officer sent in: every gang member still on foot (running ones too)
function brawlFoesForAlly(e, out) {
  if (!e.riot || !BRAWL.on) return;
  for (const c of BRAWL.crews) for (const g of c.members) if (g.state !== 'down' && !g.gone && !g.inCar) out.push(g);
  bkAnnoyFoe(e, out);
}
// bullets and blades: a gang's shots hit the other gangs (GANG.shooter: set by allyFight)
const brawlHits = (shooter, crew) => !!(shooter && shooter.brawl && crew && crew.brawl && crew !== shooter && !BRAWL.united);

/* ---------- running for the cars ---------- */
function brawlFleeMove(e, dt) {
  let v = e.ride;
  // could not reach a ride for long: give up on it and run off on foot
  e.fleeT = (e.fleeT || 0) + dt;
  if (e.fleeT > 40) { if (v) v.coming = Math.max(0, (v.coming || 0) - 1); e.ride = null; e.kind = 'leaver'; e.state = 'leave'; e.a = Math.atan2(e.y - BRAWL.y, e.x - BRAWL.x); return; }
  if (!v || v.dead || v.gone || v.left || v.riders.length >= v.seats || vehicles.indexOf(v) < 0) {
    // the nearest of the gang's rides with a free seat
    v = null; let bd = 1e9;
    for (const c of BRAWL.cars) { if (c.gangCar !== e.crew || c.dead || c.left || c.riders.length + (c.coming || 0) >= c.seats || vehicles.indexOf(c) < 0) continue; const d = dist(e.x, e.y, c.x, c.y); if (d < bd) { bd = d; v = c; } }
    if (e.ride) e.ride.coming = Math.max(0, (e.ride.coming || 0) - 1);
    e.ride = v; if (v) v.coming = (v.coming || 0) + 1;
    if (!v) { e.kind = 'leaver'; e.state = 'leave'; e.a = Math.atan2(e.y - BRAWL.y, e.x - BRAWL.x); return; }
  }
  if (dist(e.x, e.y, v.x, v.y) < 20) {
    v.coming = Math.max(0, (v.coming || 0) - 1);
    e.inCar = v; e.ride = null; v.riders.push(e); e.vx = e.vy = 0; carDoor(v, v.type === 'van' ? 2 : 1, 0.6);
    if (v.type === 'moto' && v.riders.length === 2) v.passenger = { shirt: e.look.shirt, helmet: e.crew.def.cap };
    v.waitT = v.waitT || 0;
    return;
  }
  navigate(e, v.x, v.y, e.spd * 1.15, dt);
}
/* ---------- tactics (the user asked: the gangs fight with a plan, not just a charge) ----------
   Every crew at the yard has a plan (c.tac), looked at again each second (brawlTac):
   - advance: on the nearest rival crew. The gunmen split into a FIRE team that takes a line about
     240 short of the rivals and pins them down from cover, and a FLANK team that swings wide round
     one side (the side away from the third gang) and only opens up once it is there; the men with
     blades (ASSAULT) wait behind the fire line and charge once the flank is in place, the fire team
     has been at it a while, or the rivals come close.
   - fallback: losing men fast, or badly outnumbered: back to cover by the crew's own lot, firing
     at whatever comes close, until the reinforcements are in or the odds even out.
   - retreat: once the army and the police are on the ground (BRAWL.united) the gangs stop fighting
     each other and fight them together, falling back by halves (leapfrog: one half holds and fires,
     the other runs about 170 on towards a rally point away from the troops, then they swap), to a
     last stand at the rally point (ARENA.rally) farthest from the troops.
   gangThink hands brawl members to brawlTacThink (who to fight, how far to look); the 'tac' state
   (gangMove) walks to brawlTacSpot. */
const BRAWL_ROLES = { fire: 'GIỮ HỎA LỰC', flank: 'ĐÁNH SƯỜN', assault: 'XUNG KÍCH' };
function brawlRole(e) {
  const w = WEAP[e.weapon];
  if (!w || w.melee) return 'assault';
  // the close-range guns go round the side more often
  return Math.random() < (e.weapon === 'smg' || e.weapon === 'shotgun' ? 0.55 : 0.25) ? 'flank' : 'fire';
}
const brawlMid = list => { let x = 0, y = 0; for (const e of list) { x += e.x; y += e.y; } return list.length ? { x: x / list.length, y: y / list.length } : null; };
const brawlTroops = () => soldiers.filter(s => s.riot && s.state !== 'down').concat(raiders.filter(r => r.riot && r.state !== 'down'));
function brawlClampIn(x, y, m) { return { x: clamp(x, ARENA.x0 + m, ARENA.x1 - m), y: clamp(y, ARENA.y0 + m, ARENA.y1 - m) }; }
function brawlTac(c, dt) {
  const T = c.tac || (c.tac = { mode: 'advance', t: 0, side: 1, engT: 0, charge: false, moveGroup: 0, leapT: 0, leapN: 0, goalN: 0, deaths: [] });
  T.t -= dt;
  if (T.mode === 'advance' && T.engT >= 0) T.engT += c.members.some(e => e.role === 'fire' && e.state === 'fight') ? dt : 0;
  if (T.t > 0) return;
  T.t = 1;
  const live = brawlLive(c); if (!live.length) return;
  const me = brawlMid(live);
  T.mx = me.x; T.my = me.y;
  if (BRAWL.united) {
    // together against the troops: fall back by halves to a rally point away from them
    T.mode = 'retreat'; T.charge = false;
    const tr = brawlTroops(), tc = brawlMid(tr) || { x: BRAWL.tx || BRAWL.x, y: BRAWL.ty || BRAWL.y };
    BRAWL.tx = tc.x; BRAWL.ty = tc.y;
    const close = tr.length && tr.some(o => dist(o.x, o.y, me.x, me.y) < 160);
    if (!T.goal || (!T.stand && T.goalN < 3 && (dist(tc.x, tc.y, T.goal.x, T.goal.y) < 300 || (T.atGoal && close)))) {
      // the rally point farthest from the troops (not one right behind them), not too far to get to
      let best = null, bs = -1e9;
      for (const q of ARENA.rally) { const sc = dist(q.x, q.y, tc.x, tc.y) - dist(q.x, q.y, me.x, me.y) * 0.35 - (T.goal === q ? 400 : 0); if (sc > bs) { bs = sc; best = q; } }
      T.goal = best; T.goalN++; T.atGoal = false;
    }
    T.atGoal = dist(me.x, me.y, T.goal.x, T.goal.y) < 150;
    if (T.atGoal && T.goalN >= 3) T.stand = true;     // nowhere left to go: the last stand
    // leapfrog: one half runs while the other holds and fires
    T.leapT -= 1;
    if (T.leapT <= 0) { T.moveGroup = 1 - T.moveGroup; T.leapT = rr(4, 6); T.leapN++; }
    return;
  }
  // the rival to go for: the nearest crew still in the fight (stick with it unless another is much nearer)
  let foe = null, fd = 1e9;
  for (const o of BRAWL.crews) {
    if (o === c || o.flee || !GANG.crews.includes(o)) continue;
    const ol = brawlLive(o); if (!ol.length) continue;
    const m = brawlMid(ol), d = dist(m.x, m.y, me.x, me.y) * (o === T.enemy ? 0.7 : 1);
    if (d < fd) { fd = d; foe = o; T.ex = m.x; T.ey = m.y; T.en = ol.length; }
  }
  if (!foe) { T.mode = 'hold'; T.enemy = null; return; }
  if (foe !== T.enemy) { T.enemy = foe; T.charge = false; T.engT = 0; T.sideT = 0; }
  // the axis: from our lot to the rivals; the flank side: away from the third gang (and inside the yard)
  const L = c.lot || me; let ux = T.ex - L.x, uy = T.ey - L.y; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
  T.ux = ux; T.uy = uy;
  T.sideT = (T.sideT || 0) - 1;
  if (T.sideT <= 0) {
    T.sideT = 12;
    const third = BRAWL.crews.find(o => o !== c && o !== foe && brawlLive(o).length), tm = third ? brawlMid(brawlLive(third)) : null;
    const sc = s => { const fx = T.ex - uy * s * 250, fy = T.ey + ux * s * 250, q = brawlClampIn(fx, fy, 40); return -dist(fx, fy, q.x, q.y) * 3 + (tm ? dist(fx, fy, tm.x, tm.y) : 0); };
    const side = sc(1) >= sc(-1) ? 1 : -1;
    if (side !== T.side) { T.side = side; for (const e of c.members) e.flankDone = false; }
  }
  // losses: the fallen in the last 15 seconds
  const down = c.members.filter(e => e.state === 'down').length;
  T.deaths.push([BRAWL.t, down]); while (T.deaths.length && BRAWL.t - T.deaths[0][0] > 15) T.deaths.shift();
  const lost = down - (T.deaths.length ? T.deaths[0][1] : down), ratio = live.length / Math.max(1, T.en);
  const inbound = BRAWL.cars.some(v => v.gangCar === c && v.toArena && v.riders.length);
  if (T.mode !== 'fallback' && (lost >= Math.max(4, live.length * 0.3) || ratio < 0.5)) { T.mode = 'fallback'; T.fbT = 0; T.charge = false; const e = live[0]; if (e) say(e, 'brawlBack', true); }
  else if (T.mode === 'fallback') { T.fbT += 1; if ((ratio >= 0.8 && !inbound && T.fbT > 12) || T.fbT > 30) { T.mode = 'advance'; T.engT = 0; } }
  else T.mode = 'advance';
  if (T.mode === 'advance' && !T.charge) {
    const fl = c.members.filter(e => e.role === 'flank' && e.state !== 'down' && !e.inCar);
    const placed = fl.filter(e => e.flankDone).length;
    const aB = { x: T.ex - ux * 330, y: T.ey - uy * 330 };
    if ((fl.length && placed >= fl.length * 0.5) || T.engT > 10 || (T.en && brawlLive(foe).some(o => dist(o.x, o.y, aB.x, aB.y) < 200))) {
      T.charge = true; const e = c.members.find(m => m.role === 'assault' && m.state !== 'down' && !m.inCar); if (e) say(e, 'brawlCharge', true);
    }
  }
}
// where this member should be under its crew's plan
function brawlTacSpot(e) {
  const c = e.crew, T = c.tac; if (!T) return { x: c.x, y: c.y };
  const lat = ((e.slot % 7) - 3) * 28;
  let p;
  if (T.mode === 'retreat') {
    if (!T.goal) return { x: e.x, y: e.y };
    const G0 = T.goal;
    if (T.stand) p = { x: G0.x + Math.cos(e.slot * 2.4) * (40 + (e.slot % 4) * 22), y: G0.y + Math.sin(e.slot * 2.4) * (40 + (e.slot % 4) * 22) };
    else if ((e.slot % 2) === T.moveGroup) {
      // this half's turn to run: a bound of about 170 towards the rally point, picked once per bound
      if (e.rN !== T.leapN || !e.rP) {
        const dx = G0.x - e.x, dy = G0.y - e.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, 170 / d);
        e.rN = T.leapN; e.rP = { x: e.x + dx * k + rr(-25, 25), y: e.y + dy * k + rr(-25, 25) };
      }
      p = e.rP;
    } else p = e.rP || { x: e.x, y: e.y };
    return brawlClampIn(p.x, p.y, -260);
  }
  if (T.mode === 'hold' || T.ex === undefined) return e.rP || { x: e.x, y: e.y };
  const ux = T.ux, uy = T.uy, px = -uy, py = ux;
  if (T.mode === 'fallback') {
    const L = c.lot || { x: T.mx, y: T.my };
    p = e.role === 'assault' ? { x: L.x + px * lat * 0.6, y: L.y + py * lat * 0.6 } : { x: L.x + ux * 90 + px * lat * 1.3, y: L.y + uy * 90 + py * lat * 1.3 };
  } else if (e.role === 'flank') {
    const s = T.side, k = e.slot % 4;
    p = { x: T.ex + px * s * (240 + k * 16) - ux * (30 + (e.slot % 3) * 26), y: T.ey + py * s * (240 + k * 16) - uy * (30 + (e.slot % 3) * 26) };
  } else if (e.role === 'assault') {
    p = { x: T.ex - ux * 330 + px * lat * 0.7, y: T.ey - uy * 330 + py * lat * 0.7 };
  } else p = { x: T.ex - ux * 240 + px * lat, y: T.ey - uy * 240 + py * lat };
  p = brawlClampIn(p.x, p.y, 30);
  if (solidAt(p.x, p.y) || circAt(p.x, p.y, 6)) for (const [ox, oy] of [[18, 0], [-18, 0], [0, 18], [0, -18], [30, 30], [-30, -30]]) if (!solidAt(p.x + ox, p.y + oy) && !circAt(p.x + ox, p.y + oy, 6)) { p = { x: p.x + ox, y: p.y + oy }; break; }
  return p;
}
// the brain for a member of a crew in the war: who to fight and how far to look, by its role and
// the crew's plan; nothing in reach: off to its place in the plan ('tac'). False: not handled here
function brawlTacThink(e) {
  const c = e.crew, T = c && c.tac;
  if (!T || !c.brawl || c.flee || e.kind !== 'gang') return false;
  const role = e.role || (e.role = brawlRole(e));
  let R = 460;
  if (T.mode === 'advance') {
    if (role === 'flank' && !e.flankDone) { const sp = brawlTacSpot(e); if (dist(e.x, e.y, sp.x, sp.y) < 80) e.flankDone = true; else R = 150; }
    if (role === 'assault' && !T.charge) R = 120;
  } else if (T.mode === 'fallback') R = role === 'assault' ? 140 : 320;
  else if (T.mode === 'retreat') R = T.stand ? 460 : (e.slot % 2) === T.moveGroup ? 110 : 420;
  let best = null, bs = 1e9;
  for (const t of gangFoes(e)) {
    const d = dist(e.x, e.y, t.x, t.y); if (d > R) continue;
    let s = d; if (t.tgt === e) s *= 0.6;
    if (s < bs) { bs = s; best = t; }
  }
  if (best && bs > 140 && !hasLOS(e.x, e.y, best.x, best.y)) best = bs < 260 ? best : null;
  const prev = e.state;
  e.tgt = best;
  e.state = best ? 'fight' : 'tac';
  if (!best && e.cv) releaseCover(e);
  if (best && prev !== 'fight') gsay(e, best.riot ? 'gangCop' : 'gangWar');
  return true;
}
// walking to the place in the plan; the ones running in a retreat fire back over their shoulder
function brawlTacMove(e, dt) {
  const c = e.crew, T = c.tac, sp = brawlTacSpot(e), d = dist(e.x, e.y, sp.x, sp.y);
  const run = T && T.mode === 'retreat' ? 1.08 : e.role === 'flank' ? 1.05 : e.role === 'assault' ? 0.8 : 0.85;
  if (d > 14) { if (inArena(e.x, e.y) && inArena(sp.x, sp.y)) arenaWalk(e, sp.x, sp.y, e.spd * run, dt); else navigate(e, sp.x, sp.y, e.spd * run, dt); e.crouch = false; }
  else {
    e.vx *= 0.6; e.vy *= 0.6; e.x += e.vx * dt; e.y += e.vy * dt;
    const fx = T && T.mode === 'retreat' ? BRAWL.tx : T && T.ex, fy = T && T.mode === 'retreat' ? BRAWL.ty : T && T.ey;
    if (fx !== undefined) e.a += wrapAng(Math.atan2(fy - e.y, fx - e.x) - e.a) * Math.min(1, dt * 3);
    e.crouch = e.role !== 'assault';
  }
  // falling back with a gun: a shot now and then at the nearest trooper in sight
  const w = WEAP[e.weapon];
  if (T && T.mode === 'retreat' && w && !w.melee && e.fireCD <= 0 && Math.random() < 0.05) {
    let t = null, td = 320; for (const o of brawlTroops()) { const dd = dist(e.x, e.y, o.x, o.y); if (dd < td) { td = dd; t = o; } }
    if (t && clearShot(e.x, e.y, t, 'gang')) { GANG.shooter = c; const ang = Math.atan2(t.y - e.y, t.x - e.x); allyShoot(e, t, w, 'gang', ang, 0.08); }
  }
}
// the army and the police are on the ground: the gangs stop fighting each other and stand together
function brawlUnite() {
  if (BRAWL.united) return;
  BRAWL.united = true; BRAWL.unitedT = BRAWL.t; BRAWL.goneAt = 0;
  for (const c of BRAWL.crews) {
    c.flee = false;
    for (const e of c.members) {
      if (e.gone || e.state === 'down') continue;
      // the ones already running off (not yet out of sight) come back to the fight
      if (e.kind === 'leaver' && dist(e.x, e.y, BRAWL.x, BRAWL.y) < 1400) { e.kind = 'gang'; e.state = 'hang'; e.removeT = 0; }
      if (e.ride) { e.ride.coming = 0; e.ride = null; }
      e.thinkT = 0; e.tgt = null;
    }
    if (c.tac) { c.tac.t = 0; c.tac.goal = null; c.tac.goalN = 0; c.tac.stand = false; }
  }
  // getaway rides still close: they stop and everyone gets out
  for (const v of BRAWL.cars) {
    if (v.toArena || v.left || !v.riders.length || vehicles.indexOf(v) < 0) continue;
    if (dist(v.x, v.y, BRAWL.x, BRAWL.y) > 1600) continue;
    for (const e of v.riders) { e.inCar = null; e.x = v.x + rr(-16, 16); e.y = v.y + rr(-16, 16); e.vx = e.vy = 0; e.state = 'hang'; e.thinkT = 0; }
    v.riders.length = 0; v.passenger = null; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true;
  }
  const e = BRAWL.crews.map(c => brawlLive(c)[0]).find(Boolean); if (e) say(e, 'brawlUnite', true);
  bigMsg('CÁC BĂNG HỢP LỰC', 'Ba băng ngừng đánh nhau, cùng chống quân đội và công an · vừa đánh vừa rút', 'bad', 3.6);
  updateBrawlLabel();
}
// the nearest of the war's gangsters still up and on foot (for the troops chasing them)
function brawlNearestGangster(e) {
  let best = null, bd = 1e18;
  for (const c of BRAWL.crews) for (const g of c.members) { if (g.gone || g.state === 'down' || g.inCar) continue; const d = dist2(g.x, g.y, e.x, e.y); if (d < bd) { bd = d; best = g; } }
  return best;
}
// how many of the war's gangsters are still up (on foot, in a car, on the way)
function brawlLeft() { let n = 0; for (const c of BRAWL.crews) for (const e of c.members) if (!e.gone && e.state !== 'down') n++; return n; }
// troops running low with gangsters still up: another convoy is sent (BRAWL_TROOP_WAVES at most)
const BRAWL_TROOP_WAVES = 4;
function brawlTroopWaves(dt) {
  if (!BRAWL.called || !BRAWL.united) return;
  const onFoot = brawlTroops().length, coming = BRAWL.convoy.some(v => v.troop > 0 && vehicles.indexOf(v) >= 0);
  if (coming || brawlLeft() === 0) return;
  BRAWL.waveT = (BRAWL.waveT || 0) + dt;
  if ((BRAWL.waves || 1) < BRAWL_TROOP_WAVES && onFoot < Math.max(5, brawlLeft() * 0.25) && BRAWL.waveT > 15) { BRAWL.waveT = 0; callTroops(true); }
  // every wave sent and every trooper down: the gangs have won the day
  if ((BRAWL.waves || 1) >= BRAWL_TROOP_WAVES && onFoot === 0 && BRAWL.waveT > 12) endBrawl('fail');
}
function brawlCarsUpdate(dt) {
  // on the way to the war
  for (const v of BRAWL.cars) {
    if (!v.toArena) continue;
    if (vehicles.indexOf(v) < 0) { for (const e of v.riders) e.gone = true; v.riders.length = 0; v.toArena = false; v.left = true; continue; }
    if (v.dead) {
      // shot up on the way: they tumble out hurt and go on foot
      for (const e of v.riders) { e.inCar = null; e.x = v.x + rr(-14, 14); e.y = v.y + rr(-14, 14); e.state = 'hang'; e.thinkT = 0; hurtAlly(e, 120, rr(-1, 1), rr(-1, 1)); }
      v.riders.length = 0; v.toArena = false; v.gangCar.arrived = true; continue;
    }
    v.callT += dt;
    const dL = dist(v.x, v.y, v.lot.x, v.lot.y);
    if (!(v.bestD < dL + 50)) { v.bestD = dL; v.slowT = 0; } else if (!(v.ai && v.ai.waitT > 0)) v.slowT = (v.slowT || 0) + dt;
    // stuck far away and nobody watching: on to the dirt road
    if (v.ai && v.slowT > 7 && dL > 700 && !inView(v.x, v.y, 60) && !v.hopped) { v.hopped = arenaHop(v, v.lot.gate); v.slowT = 0; v.bestD = Infinity; if (v.hopped) { const r = lotRoute(v.lot, 0); v.ai.via = r.via; } }
    // held up on the lane past another gang's corner, nobody watching: on to its own corner
    if (v.ai && v.slowT > 3 && dL > 420 && !v.moved && inArena(v.x, v.y, 40) && !inView(v.x, v.y, 60)) lotHop(v);
    // (not in a gateway, where a car let out would block the ones behind it for the other corner)
    const inGate = ARENA.gates.some(g0 => dist(v.x, v.y, g0.inn.x, g0.inn.y) < 130);
    if (!v.ai || v.ai.arrived || (!inGate && ((dL < 200 && v.slowT > 3) || (dL < 400 && v.slowT > 8) ||
      // held up by the fight between the gate and the lot: they jump out here, not to sit through the war in the van
      (inArena(v.x, v.y, -20) && (v.slowT > 4 || (v.gangCar.arrived && (v.warT = (v.warT || 0) + dt) > 12))))) || v.slowT > (v.gangCar.arrived ? 9 : 15) || v.callT > 160) unloadGang(v);
  }
  for (const v of BRAWL.cars) {
    if (v.toArena) continue;
    if (v.left || vehicles.indexOf(v) < 0) { if (!v.left) { for (const e of v.riders) e.gone = true; v.riders.length = 0; } v.left = true; continue; }
    if (v.dead && v.riders.length) {
      // shot to pieces with the gang inside: they tumble out
      for (const e of v.riders) { e.inCar = null; e.x = v.x + rr(-12, 12); e.y = v.y + rr(-12, 12); hurtAlly(e, 9999, rr(-1, 1), rr(-1, 1)); }
      v.riders.length = 0; continue;
    }
    if (!v.riders.length || v.driver === 'ai') continue;
    v.waitT += dt;
    // off they go: full, nobody else on the way, or waited long enough
    if (v.riders.length >= v.seats || !(v.coming > 0) || v.waitT > 9) {
      const H = GANG_HQ[GANG_DEFS.indexOf(v.gangCar.def)] || { x: v.x + 900, y: v.y };
      v.driver = 'ai'; v.sleep = false; v.role = 'gangcar';
      const out = v.lot && inArena(v.x, v.y) ? exitRoute(v.lot) : [];
      v.ai = { kind: 'goto', T: { x: H.x, y: H.y, near: 90 }, via: out, aggr: 0.85, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
      if (v.type === 'moto') v.rider = { shirt: v.riders[0].look.shirt, helmet: v.gangCar.def.cap };
      v.honk = 0.4;
    }
  }
  // a getaway ride that made it home (or far out of sight) is gone with its gang
  for (const v of BRAWL.cars) {
    if (v.left || v.toArena || v.driver !== 'ai' || !v.ai) continue;
    // jammed on the way out: unseen, it slips out of the gate; seen for long, they get out and walk off
    // headway, not speed: a car shunting back and forth against the fence is stuck too
    v.chkT = (v.chkT || 0) + dt;
    if (v.chkT > 2) { v.slowT = v.chk && dist(v.x, v.y, v.chk.x, v.chk.y) < 40 ? (v.slowT || 0) + v.chkT : 0; v.chk = { x: v.x, y: v.y }; v.chkT = 0; }
    if (v.slowT > 6 && v.lot && inArena(v.x, v.y, 20) && !inView(v.x, v.y, 40)) {
      const g = ARENA.gates[v.lot.gate], sg = v.lot.gate ? 1 : -1;
      v.x = g.out.x; v.y = g.out.y + sg * 60; v.a = sg * Math.PI / 2; v.vx = v.vy = v.w = 0; v.ai.via = []; v.ai.cpts = null; v.slowT = 0;
    } else if (v.slowT > 15 || v.depT > 90) {
      for (const e of v.riders) { e.inCar = null; e.x = v.x + rr(-14, 14); e.y = v.y + rr(-14, 14); e.kind = 'leaver'; e.state = 'leave'; e.a = Math.atan2(e.y - BRAWL.y, e.x - BRAWL.x); }
      v.riders.length = 0; v.driver = null; v.ai = null; v.left = true; continue;
    }
    v.depT = (v.depT || 0) + dt;
    if (v.ai.arrived || (dist(v.x, v.y, cam.x, cam.y) > 1400 && !inView(v.x, v.y, 60)) || (v.depT > 45 && !inView(v.x, v.y, 60))) {
      for (const e of v.riders) e.gone = true;
      v.riders.length = 0; v.left = true;
      const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k);
    }
  }
}

/* ---------- reinforcements: a gang losing men calls up a big crowd more ----------
   Every brawlReinfStep() of its men down, a gang (still fighting, at most BRAWL_REINF_MAX times)
   sends a convoy of brawlReinfN() fresh men in its colours: vans, a car and motorbikes that turn up out
   of sight on the dirt road to its gate and drive to its lot like the first wave (toArena → unloadGang). */
const BRAWL_REINF_MAX = 3;
const brawlReinfStep = () => (LOWEND ? 5 : 8);
const brawlReinfN = () => (LOWEND ? 8 : 16);
function brawlReinf(c, mine) {
  const L = c.lot, def = c.def, N = brawlReinfN();
  const fleet = ['van'];          // one 16-seat van in the gang's colours, packed full
  const cars = [];
  for (const kind of fleet) {
    const g = ARENA.gates[L.gate];
    const moto = kind === 'moto';
    const v = makeVehicle(kind, g.out.x, g.out.y, 0, { driver: 'ai', role: 'gangcar', color: moto ? def.cap === '#0f0f12' ? def.shirt : def.cap : def.shirt });
    if (!arenaHop(v, L.gate)) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); continue; }
    v.keep = true; v.tuned = true; v.gangCar = c; v.riders = []; v.seats = SEATS[kind]; v.toArena = true; v.callT = 0; v.lot = L; v.reinf = true; v.mine = !!mine;
    const r = lotRoute(L, cars.length);
    v.ai = { kind: 'goto', T: r.T, via: r.via, waitT: cars.length * 0.6, aggr: moto ? 0.8 : 0.78, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
    if (moto) v.rider = { shirt: def.shirt, helmet: def.cap };
    cars.push(v);
  }
  if (!cars.length) return 0;          // the whole road in plain view: try again in a moment
  let made = 0;
  for (let k = 0; k < N; k++) {
    const v = cars.find(o => o.riders.length < o.seats) || cars.filter(o => o.type !== 'moto')[k % Math.max(1, cars.filter(o => o.type !== 'moto').length)];
    if (!v) break;
    const e = makeAlly('gang', v.x, v.y, gangLook(def), { hp: BRAWL_HP, max: BRAWL_HP, inf: true, spd: (def.spd || 120) * rr(0.95, 1.05), state: 'hang', crew: c, slot: c.members.length, yields: Math.random() < (def.yieldK || 0.4) });
    allyGive(e, pick(BRAWL_WEAP)); if (Math.random() < 0.5) e.ammo.pistol = WEAP.pistol.pick * 4;
    e.role = brawlRole(e);
    e.inCar = v; v.riders.push(e); v.seats = Math.max(v.seats, v.riders.length);
    c.members.push(e); gangers.push(e); made++;
  }
  for (const v of cars) if (v.type === 'moto' && v.riders.length > 1) v.passenger = { shirt: def.shirt, helmet: def.cap };
  BRAWL.cars.push(...cars);
  c.arrived = true;
  if (mine) toast('Tiếp viện của băng anh: ' + made + ' người đang lái xe tới! Xem trên bản đồ (M)', 3.5);
  else if (dist(cam.x, cam.y, BRAWL.x, BRAWL.y) < 1800) toast('Băng ' + def.name + ' gọi tiếp viện: ' + made + ' người đang lái xe tới!', 3);
  return made;
}
function brawlReinfUpdate(c) {
  // count the fallen once each
  for (const e of c.members) if (e.state === 'down' && !e.downed) { e.downed = true; c.deaths = (c.deaths || 0) + 1; }
  if (!c.arrived || c.flee || !GANG.crews.includes(c) || (c.waves || 0) >= BRAWL_REINF_MAX || BRAWL.winner || BRAWL.united) return;
  // a gang already broken (fewer than BRAWL_FLEE still standing) runs instead of calling for more
  if (c.members.filter(e => e.state !== 'down' && !e.gone).length < BRAWL_FLEE) return;
  if (BRAWL.t - (c.reinfT === undefined ? -99 : c.reinfT) < 12) return;
  if ((c.deaths || 0) - (c.reinfAt || 0) < brawlReinfStep()) return;
  c.reinfT = BRAWL.t;
  if (brawlReinf(c)) { c.reinfAt = c.deaths; c.waves = (c.waves || 0) + 1; }
}

/* ---------- the player calls up their own gang ----------
   A member of a gang (G.gang) can phone in a convoy for their own crew in the war: L, or
   P → SỰ KIỆN → GỌI TIẾP VIỆN. It costs BRAWL_MY_COST, at most BRAWL_MY_CALLS a war, one every
   BRAWL_MY_CD seconds, and only once the crew is at the lot and still fighting. These calls are on
   top of the gang's own BRAWL_REINF_MAX waves. */
const BRAWL_MY_CALLS = 3, BRAWL_MY_COST = 50000, BRAWL_MY_CD = 20;
function brawlMyCrew() { return BRAWL.on && G.gang >= 0 ? BRAWL.crews.find(c => c.def === GANG_DEFS[G.gang]) || null : null; }
// why the call can't go out right now ('' = it can)
function brawlCallWhy() {
  if (!BRAWL.on) return 'Chỉ gọi được trong Đại chiến băng đảng';
  const c = brawlMyCrew();
  if (!c) return 'Anh chưa vào băng nào · đến trụ sở băng bấm G để gia nhập';
  if (!GANG.crews.includes(c) || c.flee || !brawlLive(c).length && !BRAWL.cars.some(v => v.gangCar === c && v.toArena)) return 'Băng ' + c.def.name + ' đã tan rã, không gọi được nữa';
  if (!c.arrived) return 'Băng ' + c.def.name + ' còn đang lái xe tới bãi';
  if (BRAWL.myCalls >= BRAWL_MY_CALLS) return 'Anh đã gọi đủ ' + BRAWL_MY_CALLS + ' lần tiếp viện';
  const w = BRAWL_MY_CD - (BRAWL.t - BRAWL.myT); if (w > 0) return 'Chờ ' + Math.ceil(w) + ' giây nữa mới gọi tiếp được';
  if (G.money < BRAWL_MY_COST) return 'Cần ' + fmtMoney(BRAWL_MY_COST) + ' để gọi tiếp viện';
  return '';
}
function brawlCallMine() {
  const why = brawlCallWhy(); if (why) { toast(why, 2.5); return false; }
  const c = brawlMyCrew();
  if (!brawlReinf(c, true)) { toast('Đường vào bãi đang bị nhìn thấy hết, thử lại sau ít giây', 2.5); return false; }
  G.money -= BRAWL_MY_COST; BRAWL.myCalls++; BRAWL.myT = BRAWL.t;
  floatText(P.x, P.y - 14, '-' + fmtMoney(BRAWL_MY_COST), '#ff8a8a');
  sfxClick(); updateBrawlLabel();
  return true;
}

/* ---------- per-frame update ---------- */
function brawlUpdate(dt) {
  if (!BRAWL.on || G.state === 'title' || !P.active) return;
  BRAWL.t += dt;
  for (const c of BRAWL.crews) {
    brawlReinfUpdate(c);
    if (c.arrived && !c.flee) brawlTac(c, dt);
    // down to a handful: run for the cars (not once the army and the police are called: nobody gets away then)
    if (!c.flee && c.arrived && !BRAWL.called && !BRAWL.cars.some(v => v.gangCar === c && (v.unq || v.toArena && v.riders.some(e => e.state !== 'down' && !e.gone))) && GANG.crews.includes(c) && brawlLive(c).length < BRAWL_FLEE) {
      c.flee = true;
      const e = brawlLive(c)[0]; if (e) say(e, 'brawlFlee', true);
      if (brawlLive(c).length) toast('Băng ' + c.def.name + ' đang tháo chạy lên xe!', 3);
      for (const m of c.members) m.thinkT = 0;
    }
  }
  // one gang left standing (and nobody called in): it cheers, gets back in its cars and goes home
  const alive = c => c.members.some(e => !e.gone && e.state !== 'down');
  const standing = BRAWL.crews.filter(c => GANG.crews.includes(c) && !c.flee && alive(c));
  if (!BRAWL.called && standing.length === 1 && standing[0].arrived && !BRAWL.cars.some(v => v.toArena) && BRAWL.t > 10) {
    BRAWL.winT = (BRAWL.winT || 0) + dt;
    if (BRAWL.winT > 6) {
      const c = standing[0]; c.flee = true; BRAWL.winner = c;
      const e = brawlLive(c)[0]; if (e) say(e, 'brawlWin', true);
      bigMsg('BĂNG ' + c.def.name.toUpperCase() + ' THẮNG', 'Các băng kia đã tan tác · băng thắng đang lên xe về địa bàn', 'bad', 3.4);
      for (const m of c.members) m.thinkT = 0;
    }
  } else BRAWL.winT = 0;
  brawlCarsUpdate(dt);
  brawlTroopWaves(dt);
  brawlArmyReinf(dt);
  bkBrawlTick(dt);
  for (const v of BRAWL.convoy) {
    if (v.troop > 0) {
      if (vehicles.indexOf(v) < 0) { v.troop = 0; continue; }
      v.callT += dt;
      // no headway for 10 seconds (jammed, lost) and nobody watching: jump ahead
      const TL = ARENA.troopLot, dA = dist(v.x, v.y, TL.x, TL.y);
      if (!(v.bestD < dA + 60)) { v.bestD = dA; v.slowT = 0; } else if (!(v.ai && v.ai.waitT > 0)) v.slowT = (v.slowT || 0) + dt;
      if (!v.dead && v.ai && (v.slowT > 7 || v.callT > 100) && !v.hopped && !inView(v.x, v.y, 60) && dA > 800) { v.hopped = arenaHop(v, TL.gate); v.slowT = 0; v.bestD = Infinity; if (v.hopped) v.ai.via = troopRoute(0).via; }
      // at the corner, jammed close to it, or jammed for long in plain view: everyone out and on foot
      if (v.dead || !v.ai || v.ai.arrived || v.callT > 150 || dA < 90 || (v.ai && v.ai.T && dist(v.x, v.y, v.ai.T.x, v.ai.T.y) < 50) || (v.slowT > 8 && dA < 260) || (v.slowT > 12 && inArena(v.x, v.y)) || v.slowT > 20) unloadTroops(v);
    }
  }
  // over: every gang member down, gone or driven off
  const left = BRAWL.crews.some(c => GANG.crews.includes(c) && c.members.some(e => !e.gone && e.state !== 'down'));
  if (!left && BRAWL.t > 2) endBrawl(true);
}
function endBrawl(natural) {
  if (!BRAWL.on) return;
  BRAWL.on = false;
  if (natural === 'fail') {
    // the troops are beaten: the gangs walk off with the day
    bigMsg('DẸP LOẠN THẤT BẠI', 'Quân đội và công an đã bị đánh bật · ' + brawlLeft() + ' tên băng đảng rút đi', 'bad', 3.6);
    for (const c of BRAWL.crews) for (const e of c.members) if (!e.gone && e.state !== 'down') { if (e.inCar) { e.gone = true; continue; } e.kind = 'leaver'; e.state = 'leave'; e.tgt = null; e.a = Math.atan2(e.y - BRAWL.y, e.x - BRAWL.x); }
  } else if (natural) {
    if (BRAWL.called) { const pay = 300000; G.money += pay; bigMsg('ĐÃ DẸP LOẠN', 'Đại chiến băng đảng đã bị dập tắt · thưởng ' + fmtMoney(pay), 'good', 3.6); sfxSuccess(); }
    else bigMsg('ĐẠI CHIẾN KẾT THÚC', BRAWL.winner ? 'Băng ' + BRAWL.winner.def.name + ' thắng trận và đã rút về' : 'Các băng đã tan tác hoặc bỏ chạy', 'good', 3);
    const s = soldiers.find(e => e.riot && e.state !== 'down') || raiders.find(e => e.riot && e.state !== 'down'); if (s) say(s, 'riotWin', true);
  } else {
    // stopped from the menu: everyone simply goes home
    for (const c of BRAWL.crews) for (const e of c.members) e.gone = true;
    for (const v of BRAWL.cars.concat(BRAWL.convoy)) { const k = vehicles.indexOf(v); if (k >= 0 && v !== P.car) removeVehicle(k); }
    toast('Đã dừng đại chiến băng đảng', 2.5);
  }
  // the troops head off; the cars left behind become ordinary cars
  for (const e of soldiers) if (e.riot) { e.riot = false; e.kind = 'leaver'; e.post = null; e.state = 'leave'; e.thinkT = 0; }
  for (const e of raiders) if (e.riot) { e.riot = false; e.kind = 'leaver'; e.state = 'leave'; }
  for (const v of BRAWL.cars.concat(BRAWL.convoy)) { v.keep = false; if (v.driver !== 'player') { v.siren = false; if (v.role !== 'player') v.role = 'loose'; } }
  BRAWL.crews.length = 0; BRAWL.cars.length = 0; BRAWL.convoy.length = 0;
  if (G.waypoint && G.waypoint.x === BRAWL.x && G.waypoint.y === BRAWL.y) G.waypoint = null;
  updateBrawlLabel();
}
function clearBrawl() {
  BRAWL.on = false; BRAWL.crews.length = 0; BRAWL.cars.length = 0; BRAWL.convoy.length = 0; BRAWL.called = false; BRAWL.depart = null;
  updateBrawlLabel();
}
function brawlPlayerKill(e) {
  BRAWL.kills++;
  G.money += 10000; floatText(e.x, e.y - 14, '+' + fmtMoney(10000), '#ffd34d');
}
function updateBrawlLabel() {
  const b = document.getElementById('pBrawl'), c = document.getElementById('pTroops');
  if (b) b.textContent = BRAWL.on ? 'DỪNG ĐẠI CHIẾN BĂNG ĐẢNG' : 'ĐẠI CHIẾN BĂNG ĐẢNG';
  if (c) { c.hidden = !BRAWL.on || BRAWL.called; }
  const m = document.getElementById('pBrawlCall');
  if (m) {
    m.hidden = !BRAWL.on || G.gang < 0;
    m.textContent = 'GỌI TIẾP VIỆN CHO BĂNG ANH · ' + fmtMoney(BRAWL_MY_COST) + ' (' + Math.max(0, BRAWL_MY_CALLS - (BRAWL.myCalls || 0)) + ' LẦN)';
    m.disabled = !!(BRAWL.on && brawlCallWhy());
  }
}
// the objective panel while the war is on
// distance of the nearest convoy vehicle still on its way, for the objective line
function convoyEta() {
  let d = Infinity; for (const v of BRAWL.convoy) if (v.troop > 0) d = Math.min(d, dist(v.x, v.y, BRAWL.x, BRAWL.y));
  return d < Infinity && d > 200 ? ' · CÒN ' + Math.round(d * 0.1) + ' M' : '';
}
function brawlObjective() {
  const parts = BRAWL.crews.map(c => '<b style="color:' + c.def.tag + '">' + c.def.name + ' ' + c.members.filter(e => e.state !== 'down' && !e.gone).length + '</b>');
  const near = dist(P.x, P.y, BRAWL.x, BRAWL.y);
  const riding = BRAWL.cars.filter(v => v.toArena && !v.reinf).length;
  const reinf = BRAWL.cars.filter(v => v.toArena && v.reinf), mineN = reinf.filter(v => v.mine).length;
  // only until every gang is there: a car or two rolling in late does not hide what is going on
  if (riding && !BRAWL.called && !BRAWL.crews.every(c => c.arrived)) return ['Đại chiến · ' + parts.join(' · '), (near > 400 ? Math.round(near * 0.1) + ' M · ' : '') + 'CÁC BĂNG ĐANG LÁI XE TỚI BÃI TRANH CHẤP (' + riding + ' XE)'];
  if (BRAWL.united) {
    const tr = brawlTroops().length, coming = BRAWL.convoy.some(v => v.troop > 0);
    return ['Dẹp loạn · còn <b style="color:#ff6b5a">' + brawlLeft() + ' tên</b> băng đảng · ' + tr + ' lính + công an', (near > 400 ? Math.round(near * 0.1) + ' M · ' : '') + 'CÁC BĂNG HỢP LỰC, VỪA ĐÁNH VỪA RÚT · TRUY ĐUỔI ĐẾN KHI HẠ HẾT' + (coming ? ' · TĂNG VIỆN ĐANG TỚI' + convoyEta() : '')];
  }
  const sub = !BRAWL.called ? (IN.touch ? 'P → SỰ KIỆN → GỌI QUÂN ĐỘI' : 'BẤM K GỌI QUÂN ĐỘI + CÔNG AN DẸP LOẠN')
    : BRAWL.convoy.some(v => v.troop > 0) ? 'XE QUÂN ĐỘI VÀ CÔNG AN ĐANG TỚI' + convoyEta() : 'QUÂN ĐỘI VÀ CÔNG AN ĐANG DẸP LOẠN';
  const extra = reinf.length ? (mineN ? 'TIẾP VIỆN CỦA BĂNG ANH ĐANG TỚI (' + mineN + ' XE) · ' : '') + (reinf.length > mineN ? 'TIẾP VIỆN ĐỊCH ĐANG TỚI (' + (reinf.length - mineN) + ' XE) · ' : '')
    : brawlMyCrew() && !brawlCallWhy() ? (IN.touch ? 'P → SỰ KIỆN: GỌI TIẾP VIỆN · ' : 'L: GỌI TIẾP VIỆN CHO BĂNG ANH · ') : '';
  return ['Đại chiến · ' + parts.join(' · '), (near > 400 ? Math.round(near * 0.1) + ' M · ' : '') + extra + sub];
}
document.getElementById('pBrawl').addEventListener('click', () => {
  sfxClick();
  if (BRAWL.on) endBrawl(false);
  else if (!startBrawl()) { toast(ZG.on ? 'Đang có Đêm Zombie, chưa đánh được' : G.mission ? 'Làm xong việc đang nhận đã' : 'Chưa bắt đầu được', 2.5); return; }
  closePause();
});
document.getElementById('pTroops').addEventListener('click', () => { sfxClick(); callTroops(); closePause(); });
document.getElementById('pBrawlCall').addEventListener('click', () => { closePause(); brawlCallMine(); });

/* ---------- who holds each corner of the yard (for the big map) ---------- */
// a corner's quarter (the square cut in four): the side with the most people standing in it holds it;
// two sides near level is a fight for it; nobody: empty
const CORNER_Q = 560;
function brawlCornerHold() {
  if (BRAWL.holdT > G.t && BRAWL.hold) return BRAWL.hold;
  BRAWL.holdT = G.t + 0.5;
  const A = ARENA, sides = [];
  for (const c of BRAWL.crews) sides.push({ name: 'băng ' + c.def.name, col: c.def.tag, list: c.members.filter(e => e.state !== 'down' && !e.gone && !e.inCar) });
  const tr = brawlTroops(), army = tr.filter(e => e.kind !== 'police').length;
  sides.push({ name: army >= tr.length - army ? 'quân đội + công an' : 'công an + quân đội', col: army >= tr.length - army ? '#9bbf5a' : '#4dabf7', list: tr, troop: true });
  BRAWL.hold = A.corners.map(q => {
    const inQ = e => Math.abs(e.x - q.x) < CORNER_Q && Math.abs(e.y - q.y) < CORNER_Q && inArena(e.x, e.y, 60);
    const n = sides.map(s => s.list.filter(inQ).length), order = n.map((v, i) => i).sort((a, b) => n[b] - n[a]);
    const top = order[0], second = order[1];
    if (!n[top]) return { q, side: null, n: 0 };
    return { q, side: sides[top], n: n[top], vs: n[second] >= Math.max(2, n[top] * 0.6) ? sides[second] : null, vsN: n[second] };
  });
  return BRAWL.hold;
}
// the big map: each corner's quarter tinted in the colours of whoever holds it
function drawCornerHold(c, X, Y, u, mapHit) {
  if (!BRAWL.on) return;
  const A = ARENA, hold = brawlCornerHold();
  for (const h of hold) {
    const q = h.q, x0 = Math.min(q.x, q.x + q.sx * CORNER_Q), y0 = Math.min(q.y, q.y + q.sy * CORNER_Q);
    const px = X(x0), py = Y(y0), w = X(x0 + CORNER_Q) - px, hh = Y(y0 + CORNER_Q) - py;
    const col = h.side ? h.side.col : '#8b8b8b';
    c.globalAlpha = h.side ? (h.vs ? 0.25 + 0.15 * Math.sin(G.t * 8) : 0.38) : 0.15; c.fillStyle = col; c.fillRect(px, py, w, hh);
    // fought over: stripes in the other side's colour
    if (h.vs) { c.save(); c.beginPath(); c.rect(px, py, w, hh); c.clip(); c.strokeStyle = h.vs.col; c.lineWidth = 4 * u; c.globalAlpha = 0.5; for (let k = -hh; k < w; k += 12 * u) { c.beginPath(); c.moveTo(px + k, py); c.lineTo(px + k + hh, py + hh); c.stroke(); } c.restore(); }
    c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 2 * u; c.strokeRect(px, py, w, hh);
    // the label in the corner
    const lx = X(q.x + q.sx * 150), ly = Y(q.y + q.sy * 120);
    const txt = h.side ? (h.side.troop ? 'QĐ' : h.side.name.replace('băng ', '').split(' ').map(s => s[0]).join('').toUpperCase()) : '—';
    c.font = '800 ' + (9 * u).toFixed(1) + 'px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3 * u; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.fillStyle = col; c.strokeText(txt, lx, ly); c.fillText(txt, lx, ly); c.textBaseline = 'alphabetic';
    mapHit((px + px + w) / 2, (py + py + hh) / 2, Math.min(Math.abs(w), Math.abs(hh)) / 2,
      'GÓC ' + q.name + ' · ' + (h.side ? h.side.name + ' đang giữ (' + h.n + ' người)' + (h.vs ? ' · ' + h.vs.name + ' đang giành (' + h.vsN + ' người)' : '') : 'bỏ trống'));
  }
}
