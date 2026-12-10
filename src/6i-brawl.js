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
  riotGo: ['Quân đội đây! Hạ vũ khí!', 'Dẹp loạn! Tiến lên!', 'Vây chặt chúng lại!'],
  riotWin: ['Đã dẹp yên!', 'Khu vực đã an toàn!'],
};
Object.assign(SAY, BRAWL_SAY);
function brawlArena() {
  let cx = 0, cy = 0; for (const H of GANG_HQ) { cx += H.x / GANG_HQ.length; cy += H.y / GANG_HQ.length; }
  const n = nodes[nearestNodeClear(cx, cy)];
  return { x: n.x, y: n.y };
}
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

function startBrawl() {
  if (!brawlCanStart()) return false;
  const A = brawlArena();
  Object.assign(BRAWL, { on: true, x: A.x, y: A.y, crews: [], cars: [], convoy: [], called: false, kills: 0, t: 0, sent: { army: 0, police: 0 } });
  const N = brawlN();
  GANG_DEFS.forEach((def, k) => {
    const H = GANG_HQ[k], a = H ? Math.atan2(H.y - A.y, H.x - A.x) : k / 3 * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const sx = A.x + ca * 230, sy = A.y + sa * 230;
    const crew = spawnCrew(sx, sy, def, N);
    Object.assign(crew, { brawl: true, home: null, moveT: 1e9, x: A.x, y: A.y, hq: false, flee: false, side: { x: sx, y: sy } });
    for (const e of crew.members) {
      const s = freeSpotNear(sx, sy, 0, 110, false) || { x: sx, y: sy };
      e.x = s.x; e.y = s.y; e.hp = e.max = BRAWL_HP; e.state = 'hang'; e.a = a + Math.PI;
      e.weapon = 'fist'; e.ammo = {}; allyGive(e, pick(BRAWL_WEAP));
      if (Math.random() < 0.5) e.ammo.pistol = WEAP.pistol.pick * 4;          // a sidearm for later
    }
    say(crew.members[0], 'brawlGo', true);
    BRAWL.crews.push(crew);
    // the gang's own getaway rides, parked behind its line: 2 cars, 3 motorbikes in its colours
    const bx = A.x + ca * 380, by = A.y + sa * 380;
    let bn = null, bd = 1e9;
    for (const n of cityNodes()) { const da = dist(n.x, n.y, A.x, A.y); if (da < 280) continue; const d = dist(n.x, n.y, bx, by); if (d < bd) { bd = d; bn = n; } }
    const spots = bn ? laneSpots(bn, 60, 220, 48).filter(p => !anyVehicleNear(p.x, p.y, 26) && !solidAt(p.x, p.y)) : [];
    for (let j = 0; j < 5 && spots.length; j++) {
      const moto = j >= 2, s = spots.splice(0, 1)[0];
      const v = makeVehicle(moto ? 'moto' : 'sedan', s.x, s.y, s.a, { role: 'gangcar', color: moto ? def.cap === '#0f0f12' ? def.shirt : def.cap : def.shirt, model: moto ? undefined : j === 0 ? 'suv' : undefined });
      v.sleep = true; v.keep = true; v.gangCar = crew; v.riders = []; v.seats = moto ? 2 : 4;
      if (moto) v.rider = { shirt: def.shirt, helmet: def.cap };
      BRAWL.cars.push(v);
    }
  });
  G.waypoint = { x: A.x, y: A.y }; G.gps = null;
  bigMsg('ĐẠI CHIẾN BĂNG ĐẢNG', '3 băng đang kéo quân tới ngã tư giữa các địa bàn · bấm K gọi quân đội dẹp loạn', 'bad', 4);
  sfxWave();
  updateBrawlLabel();
  return true;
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
      v.ai = { kind: 'goto', T: { x: BRAWL.x + rr(-60, 60), y: BRAWL.y + rr(-60, 60), near: 150 }, via: [{ x: H.gx + (p.x - H.gx) * 0.3, y: H.y1 - 30, near: 22 }, { x: H.gx, y: H.y1 + 46, near: 26 }],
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
// a truck held up far from everyone (jammed, lost) is moved to a road near the fight, out of sight
function convoyHop(v) {
  const cand = cityNodes().filter(n => { const d = dist(n.x, n.y, BRAWL.x, BRAWL.y); return d > 300 && d < 700 && !inView(n.x, n.y, 80); });
  for (const n of cand.sort((a, b) => dist2(a.x, a.y, v.x, v.y) - dist2(b.x, b.y, v.x, v.y))) for (const p of laneSpots(n, 40, 120, 60)) {
    if (inView(p.x, p.y, 60) || anyVehicleNear(p.x, p.y, 60) || solidAt(p.x, p.y)) continue;
    v.x = p.x; v.y = p.y; v.a = Math.atan2(BRAWL.y - p.y, BRAWL.x - p.x); v.vx = v.vy = v.w = 0;
    v.ai.via = null; v.ai.cpts = null; v.ai.pathT = 0; v.ai.revT = 0; v.ai.stuckT = 0;
    return true;
  }
  return false;
}
function unloadTroops(v) {
  const army = v.army;
  for (let k = 0; k < v.troop; k++) {
    const s = freeSpotNear(v.x, v.y, 14, 50, false) || { x: v.x, y: v.y };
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
    e.inCar = v; e.ride = null; v.riders.push(e); e.vx = e.vy = 0;
    if (v.type === 'moto' && v.riders.length === 2) v.passenger = { shirt: e.look.shirt, helmet: e.crew.def.cap };
    v.waitT = v.waitT || 0;
    return;
  }
  navigate(e, v.x, v.y, e.spd * 1.15, dt);
}
function brawlCarsUpdate(dt) {
  for (const v of BRAWL.cars) {
    if (v.left || vehicles.indexOf(v) < 0) { v.left = true; continue; }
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
      v.ai = { kind: 'goto', T: { x: H.x, y: H.y, near: 90 }, aggr: 0.85, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 };
      if (v.type === 'moto') v.rider = { shirt: v.riders[0].look.shirt, helmet: v.gangCar.def.cap };
      v.honk = 0.4;
    }
  }
  // a getaway ride that made it home (or far out of sight) is gone with its gang
  for (const v of BRAWL.cars) {
    if (v.left || v.driver !== 'ai' || !v.ai) continue;
    if (v.ai.arrived || (dist(v.x, v.y, cam.x, cam.y) > 1400 && !inView(v.x, v.y, 60))) {
      for (const e of v.riders) e.gone = true;
      v.riders.length = 0; v.left = true;
      const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k);
    }
  }
}

/* ---------- per-frame update ---------- */
function brawlUpdate(dt) {
  if (!BRAWL.on || G.state === 'title' || !P.active) return;
  BRAWL.t += dt;
  for (const c of BRAWL.crews) {
    // down to a handful: run for the cars
    if (!c.flee && GANG.crews.includes(c) && brawlLive(c).length < BRAWL_FLEE) {
      c.flee = true;
      const e = brawlLive(c)[0]; if (e) say(e, 'brawlFlee', true);
      if (brawlLive(c).length) toast('Băng ' + c.def.name + ' đang tháo chạy lên xe!', 3);
      for (const m of c.members) m.thinkT = 0;
    }
  }
  brawlCarsUpdate(dt);
  for (const v of BRAWL.convoy) {
    if (v.troop > 0) {
      if (vehicles.indexOf(v) < 0) { v.troop = 0; continue; }
      v.callT += dt;
      // no headway for 10 seconds (jammed, lost) and nobody watching: jump ahead
      const dA = dist(v.x, v.y, BRAWL.x, BRAWL.y);
      if (!(v.bestD < dA + 60)) { v.bestD = dA; v.slowT = 0; } else if (!(v.ai && v.ai.waitT > 0)) v.slowT = (v.slowT || 0) + dt;
      if (!v.dead && v.ai && (v.slowT > 7 || v.callT > 100) && !v.hopped && !inView(v.x, v.y, 60) && dA > 500) { v.hopped = convoyHop(v); v.slowT = 0; v.bestD = Infinity; }
      // jammed close to the fight, or jammed for long in plain view: everyone out and on foot
      if (v.dead || !v.ai || v.ai.arrived || v.callT > 150 || dA < 160 || (v.slowT > 7 && dA < 600) || v.slowT > 20) unloadTroops(v);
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
    else bigMsg('ĐẠI CHIẾN KẾT THÚC', 'Các băng đã tan tác hoặc bỏ chạy', 'good', 3);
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
}
// the objective panel while the war is on
// distance of the nearest convoy vehicle still on its way, for the objective line
function convoyEta() {
  let d = Infinity; for (const v of BRAWL.convoy) if (v.troop > 0) d = Math.min(d, dist(v.x, v.y, BRAWL.x, BRAWL.y));
  return d < Infinity && d > 200 ? ' · CÒN ' + Math.round(d * 0.1) + ' M' : '';
}
function brawlObjective() {
  const parts = BRAWL.crews.map(c => '<b style="color:' + c.def.tag + '">' + c.def.name + ' ' + brawlLive(c).length + '</b>');
  const near = dist(P.x, P.y, BRAWL.x, BRAWL.y);
  const sub = !BRAWL.called ? (IN.touch ? 'P → GỌI QUÂN ĐỘI DẸP LOẠN' : 'BẤM K GỌI QUÂN ĐỘI + CÔNG AN DẸP LOẠN')
    : BRAWL.convoy.some(v => v.troop > 0) ? 'XE QUÂN ĐỘI VÀ CÔNG AN ĐANG TỚI' + convoyEta() : 'QUÂN ĐỘI VÀ CÔNG AN ĐANG DẸP LOẠN';
  return ['Đại chiến · ' + parts.join(' · '), (near > 400 ? Math.round(near * 0.1) + ' M · ' : '') + sub];
}
document.getElementById('pBrawl').addEventListener('click', () => {
  sfxClick();
  if (BRAWL.on) endBrawl(false);
  else if (!startBrawl()) { toast(ZG.on ? 'Đang có Đêm Zombie, chưa đánh được' : G.mission ? 'Làm xong việc đang nhận đã' : 'Chưa bắt đầu được', 2.5); return; }
  closePause();
});
document.getElementById('pTroops').addEventListener('click', () => { sfxClick(); callTroops(); closePause(); });
