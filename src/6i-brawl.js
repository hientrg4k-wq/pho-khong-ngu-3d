/* =====================================================================
   ĐẠI CHIẾN BĂNG ĐẢNG: a big event started from the pause menu.
   The three gangs (BRAWL_N members each, BRAWL_HP health, every kind of weapon)
   meet at one crossroads between their turfs and fight each other.
   The player can call in the army and the police (K, or the pause menu): army
   trucks and police cars drive in, unload and put the riot down; the gangs
   fight back. A gang down to fewer than BRAWL_FLEE runs for its own cars and
   motorbikes (in the gang's colours) and drives off home.
   ===================================================================== */
const BRAWL = { on: false, x: 0, y: 0, crews: [], cars: [], convoy: [], called: false, kills: 0, t: 0 };
const BRAWL_HP = 500, BRAWL_FLEE = 10;
const brawlN = () => (LOWEND ? 16 : 30);
const BRAWL_WEAP = ['pistol', 'pistol', 'smg', 'smg', 'shotgun', 'rifle', 'rifle', 'machete', 'sword', 'spear'];
const BRAWL_SAY = {
  brawlGo: ['Hôm nay phân thắng bại!', 'Anh em, xông lên!', 'Không chừa đứa nào!', 'Khu này là của bọn tao!'],
  brawlFlee: ['Rút! Rút mau!', 'Lên xe! Chạy thôi!', 'Không trụ nổi nữa, rút!'],
  brawlWin: ['Thắng rồi! Về thôi anh em!', 'Bãi này là của bọn tao!', 'Hết đứa nào dám đánh!'],
  riotGo: ['Quân đội đây! Hạ vũ khí!', 'Dẹp loạn! Tiến lên!', 'Vây chặt chúng lại!'],
  riotWin: ['Đã dẹp yên!', 'Khu vực đã an toàn!'],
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
function brawlLots() {
  const k = GANG_HQ.map((H, i) => i), s = k.slice().sort((a, b) => GANG_HQ[b].y - GANG_HQ[a].y)[0];
  const north = k.filter(i => i !== s).sort((a, b) => GANG_HQ[b].x - GANG_HQ[a].x);
  const lot = []; lot[north[0]] = 0; lot[north[1]] = 1; lot[s] = 2;
  return lot;
}
// the way into the arena to a lot: the road, the gate, inside, round the ring
function lotRoute(L, k) {
  const g = ARENA.gates[L.gate];
  return { T: { x: L.x + (k % 3 - 1) * 34, y: L.y + (Math.floor(k / 3) % 2 ? 1 : -1) * 22 * (L.gate ? -1 : 1), near: 24 },
    via: [{ x: g.out.x, y: g.out.y, near: 60 }, { x: g.inn.x, y: g.inn.y, near: 30 }, ...L.via.map(p => ({ x: p.x, y: p.y, near: 30 }))] };
}
function startBrawl() {
  if (!brawlCanStart()) return false;
  const A = brawlArena();
  Object.assign(BRAWL, { on: true, x: A.x, y: A.y, crews: [], cars: [], convoy: [], called: false, kills: 0, t: 0, sent: { army: 0, police: 0 }, depart: null, winner: null, winT: 0, myCalls: 0, myT: -99 });
  const N = brawlN(), lots = brawlLots();
  GANG_DEFS.forEach((def, k) => {
    const H = GANG_HQ[k], L = ARENA.lots[lots[k]];
    const crew = spawnCrew(H.x, H.y, def, N);
    Object.assign(crew, { brawl: true, home: null, moveT: 1e9, x: A.x, y: A.y, hq: false, flee: false, lot: L, arrived: false, side: { x: L.x, y: L.y } });
    for (const e of crew.members) {
      e.hp = e.max = BRAWL_HP; e.state = 'hang';
      e.weapon = 'fist'; e.ammo = {}; allyGive(e, pick(BRAWL_WEAP));
      if (Math.random() < 0.5) e.ammo.pistol = WEAP.pistol.pick * 4;          // a sidearm for later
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
  bigMsg('ĐẠI CHIẾN BĂNG ĐẢNG', '3 băng đang lái xe từ địa bàn tới BÃI TRANH CHẤP · bấm K gọi quân đội dẹp loạn', 'bad', 4);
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
function callTroops() {
  if (!BRAWL.on || BRAWL.called) return false;
  BRAWL.called = true;
  const n = LOWEND ? 2 : 3;
  BRAWL.depart = { t: G.t };
  for (const kind of ['army', 'police']) {
    const D = DEPOTS[kind], H = D.H, army = kind === 'army';
    depotSpots(kind, n).forEach((p, k) => {
      const v = makeVehicle(army ? 'van' : 'police', p.x, p.y, D.a, { driver: 'ai', role: 'convoy', color: army ? '#4b5a32' : undefined });
      const gt = ARENA.gates[army ? 1 : 0];
      v.ai = { kind: 'goto', T: { x: gt.out.x + rr(-24, 24), y: gt.out.y + (army ? 1 : -1) * rr(50, 110), near: 50 }, via: [{ x: H.gx + (p.x - H.gx) * 0.3, y: H.y1 - 30, near: 22 }, { x: H.gx, y: H.y1 + 46, near: 26 }],
        waitT: k * 1.4 + (army ? 0.6 : 0), aggr: 0.8, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
      v.keep = true; v.siren = true; v.troop = army ? (LOWEND ? 6 : 8) : 3; v.army = army; v.callT = 0; v.from = D.name;
      BRAWL.convoy.push(v);
    });
  }
  bigMsg('HUY ĐỘNG LỰC LƯỢNG', 'Xe xuất phát từ Trụ sở Công an và Căn cứ Quân đội · xem bản đồ (M)', 'good', 3.6);
  toast('Đoàn xe đã rời trụ sở, theo dõi trên bản đồ', 3.5);
  sfxWanted();
  updateBrawlLabel();
  return true;
}
function unloadTroops(v) {
  const army = v.army;
  for (let k = 0; k < v.troop; k++) {
    const s = troopSpot(v, k);
    const post = { x: BRAWL.x + rr(-70, 70), y: BRAWL.y + rr(-70, 70), a: 0 };
    let e;
    if (army) e = spawnSoldier(s.x, s.y, { riot: true, post, state: 'guard', weapon: pick(['rifle', 'rifle', 'smg', 'shotgun']), hp: 400, max: 400 });
    else { e = makeAlly('police', s.x, s.y, copLook(), { hp: 300, max: 300, inf: true, spd: 124, state: 'raid', riot: true }); allyGive(e, pick(['pistol', 'smg', 'shotgun', 'rifle'])); raiders.push(e); }
    e.a = Math.atan2(BRAWL.y - s.y, BRAWL.x - s.x);
    if (k === 0) say(e, army ? 'riotGo' : 'copGo', true);
    BRAWL.sent[army ? 'army' : 'police']++;
  }
  v.troop = 0; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; v.sleep = false;
}
/* ---------- who fights whom in the gang war ---------- */
// a gang member: the other gangs, and the troops and officers sent in
function brawlFoesForGang(e, out) {
  const c = brawlCrewOf(e); if (!c || c.flee) return;
  for (const o of BRAWL.crews) if (o !== c) for (const g of o.members) if (g.state !== 'down' && !g.gone && !g.inCar) out.push(g);
  for (const s of soldiers) if (s.riot && s.state !== 'down') out.push(s);
  for (const r of raiders) if (r.riot && r.state !== 'down') out.push(r);
}
// a soldier or an officer sent in: every gang member still on foot (running ones too)
function brawlFoesForAlly(e, out) {
  if (!e.riot || !BRAWL.on) return;
  for (const c of BRAWL.crews) for (const g of c.members) if (g.state !== 'down' && !g.gone && !g.inCar) out.push(g);
}
// bullets and blades: a gang's shots hit the other gangs (GANG.shooter: set by allyFight)
const brawlHits = (shooter, crew) => !!(shooter && shooter.brawl && crew && crew.brawl && crew !== shooter);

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
    if (!v.ai || v.ai.arrived || (dL < 400 && v.slowT > 3) || v.slowT > 15 || v.callT > 160) unloadGang(v);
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
  if (!c.arrived || c.flee || !GANG.crews.includes(c) || (c.waves || 0) >= BRAWL_REINF_MAX || BRAWL.winner) return;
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
    // down to a handful: run for the cars
    if (!c.flee && c.arrived && !BRAWL.cars.some(v => v.gangCar === c && (v.unq || v.toArena && v.riders.some(e => e.state !== 'down' && !e.gone))) && GANG.crews.includes(c) && brawlLive(c).length < BRAWL_FLEE) {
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
  for (const v of BRAWL.convoy) {
    if (v.troop > 0) {
      if (vehicles.indexOf(v) < 0) { v.troop = 0; continue; }
      v.callT += dt;
      // no headway for 10 seconds (jammed, lost) and nobody watching: jump ahead
      const dA = dist(v.x, v.y, BRAWL.x, BRAWL.y);
      if (!(v.bestD < dA + 60)) { v.bestD = dA; v.slowT = 0; } else if (!(v.ai && v.ai.waitT > 0)) v.slowT = (v.slowT || 0) + dt;
      if (!v.dead && v.ai && (v.slowT > 7 || v.callT > 100) && !v.hopped && !inView(v.x, v.y, 60) && dA > 800) { v.hopped = arenaHop(v, v.army ? 1 : 0); v.slowT = 0; v.bestD = Infinity; }
      // jammed close to the fight, or jammed for long in plain view: everyone out and on foot
      if (v.dead || !v.ai || v.ai.arrived || v.callT > 150 || dA < 160 || (v.slowT > 7 && dA < 700) || v.slowT > 20) unloadTroops(v);
    }
  }
  // over: every gang member down, gone or driven off
  const left = BRAWL.crews.some(c => GANG.crews.includes(c) && c.members.some(e => !e.gone && e.state !== 'down'));
  if (!left && BRAWL.t > 2) endBrawl(true);
}
function endBrawl(natural) {
  if (!BRAWL.on) return;
  BRAWL.on = false;
  if (natural) {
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
