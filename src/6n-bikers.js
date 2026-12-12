/* =====================================================================
   Băng Quái Xế: a big gang that rides motorbikes only (the user asked).
   Packs of 3–5 tuned bikes in loud colours roam the whole map (city, east
   side, Gia Lâm and its towns) in a staggered column, pipes popping all the
   time. Riders wear flashy clothes (neon shirts, dyed hair), some carry a
   pillion with a dao phóng lợn; they throw beer bottles. They harass:
   circle the player (or ride beside the player's car) shouting and smashing
   bottles nearby, scare people on the pavement. Hit one and the whole pack
   turns on the player: from the bikes at a car, off the bikes on foot.
   Police on foot or a patrol car nearby: they slow down to jeer, then floor
   it and run (a patrol car may give chase for a while).
   The riders are gang members (gangers, crew.def = BIKER_DEF) sitting on
   their bikes (e.inCar = bike, bike.riders); the bikes drive with the
   expert driver (proDriver: v.biker), the others keep station behind the
   leader (ai.pack, aiPro).
   ===================================================================== */
const BIKER_COLS = ['#ff2d95', '#39ff14', '#ff7a00', '#00e5ff', '#b14dff', '#ffe600', '#ff3b3b', '#00ffa3', '#ff5edb'];
const BIKER_PANTS = ['#16161a', '#f4f1ea', '#2b2bff', '#ff2d95', '#16161a', '#39ff14', '#c9a227'];
const BIKER_HAIR = ['#ffd400', '#ff3b3b', '#2f8cff', '#f4f1ea', '#ff7ac8', '#1a1410', '#39ff14'];
const BIKER_MODELS = ['moto_ex', 'moto_rr', 'moto_r15', 'moto_sh2', 'moto_ex', 'moto_rr'];
function bikerLook() { return { shirt: pick(BIKER_COLS), pants: pick(BIKER_PANTS), skin: pick(SKINS), hair: pick(BIKER_HAIR), hat: false }; }
const BIKER_DEF = {
  name: 'Quái Xế', idx: 'qx', biker: true, look: bikerLook, shirt: '#ff2d95', pants: '#16161a', cap: '#39ff14', tag: '#ff4fd8', style: 'melee',
  hp: 85, spd: 140, sizes: [4, 6], yieldK: 0.35, weap: ['pigknife', 'pigknife', 'bottle', 'bottle', 'machete'], cars: ['moto'],
  say: { gangYou: ['Quái Xế không tha ai!', 'Phóng lợn nó!', 'Ăn chai bia này!', 'Anh em, xử nó!'], gangWar: ['Quái Xế đây!'], gangRun: ['Lên xe! Té thôi!', 'Rút! Rút!'] },
};
for (const key in BIKER_DEF.say) SAY[key + '_qx'] = BIKER_DEF.say[key];
Object.assign(SAY, {
  bkHarass: ['Ê! Nhìn gì đấy?', 'Đua không anh zai?', 'Né ra cho anh em đi!', 'Pô kêu có hay không?', 'Quái Xế đây!', 'Tránh đường!', 'Hú hú hú!', 'Có giỏi thì đuổi theo!'],
  bkPed: ['Tránh ra!', 'Hú hú!', 'Né ra!', 'Đi bộ chậm thế!'],
  bkCop: ['Công an kìa anh em ơi!', 'Bắt được thì bắt đi!', 'Các anh đuổi kịp không?', 'Chào các chú nhé!', 'Pô to quá nghe không rõ!'],
  bkFlee: ['Té! Té!', 'Chạy anh em ơi!', 'Vặn hết ga!', 'Bám đuôi tao!'],
  bkMount: ['Lên xe anh em!', 'Đi thôi!'],
});
// packs: at most BIKERS.max round the camera (tests set it); on: tests switch them off
const BIKERS = { packs: [], spawnT: 10, max: 2, on: true, n: 0, chases: 0 };
const BIKER_GAP = 30;   // metres... units between bikes in the column
const bikerAI = T => ({ kind: 'goto', T, via: [], aggr: 1, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 });
const bikerWant = () => ZG.on || HORDE.on || BRAWL.on ? 0 : BIKERS.max;

// a spot on a road lane (city, east side or the mainland and its towns) with room for the column behind it
function bikerSpot(cx, cy, r0, r1, allowView) {
  for (let tries = 0; tries < 80; tries++) {
    const e = edges[Math.floor(Math.random() * edges.length)];
    if (e.noTraffic || e.bridge) continue;
    const fwd = Math.random() < 0.5, A = nodes[fwd ? e.a : e.b], B = nodes[fwd ? e.b : e.a], L = dist(A.x, A.y, B.x, B.y);
    if (L < 220) continue;
    unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y, u = rr(0.55, 0.8);
    const off = e.town ? Math.max(4, Math.min(10, (e.w || 24) - 14)) : e.land ? 12 : 30;
    const x = lerp(A.x, B.x, u) - dy * off, y = lerp(A.y, B.y, u) + dx * off;
    const d = dist(x, y, cx, cy); if (d < r0 || d > r1) continue;
    if ((!allowView && inView(x, y, 90)) || anyVehicleNear(x, y, 90) || solidAt(x, y)) continue;
    if (dist(x, y, BASE.cx, BASE.cy) < 1000 || inArena(x, y, 300)) continue;
    return { x, y, a: Math.atan2(dy, dx), dx, dy };
  }
  return null;
}
// somewhere new to ride to: a road junction 900–2600 away (away from a point: the farthest of a few that way)
function bikerDest(p, from) {
  const L = p.bikes[0]; if (!L) return;
  let best = null, bs = -1e9;
  for (let k = 0; k < (from ? 50 : 30); k++) {
    const n = nodes[Math.floor(Math.random() * nodes.length)]; if (!n.nb.length) continue;
    const d = dist(n.x, n.y, L.x, L.y); if (d < (from ? 700 : 900) || d > 2600) continue;
    if (dist(n.x, n.y, BASE.cx, BASE.cy) < 1000 || inArena(n.x, n.y, 300) || (typeof NEST !== 'undefined' && dist(n.x, n.y, NEST.x, NEST.y) < 1200)) continue;
    const s = from ? dist(n.x, n.y, from.x, from.y) - d * 0.3 : Math.random();
    if (s > bs) { bs = s; best = n; }
  }
  if (!best) return;
  p.dest.x = best.x; p.dest.y = best.y; p.dest.near = 90;
  if (L.ai) { L.ai.T = p.dest; L.ai.cpts = null; L.ai.pathT = 0; L.ai.arrived = false; }
}
function bikerLooks(v) {
  const a = v.riders[0], b = v.riders[1];
  if (a) v.rider = { shirt: a.look.shirt, helmet: a.capCol, look: a.look, e: a };
  v.passenger = b ? { shirt: b.look.shirt, helmet: b.capCol, look: b.look, e: b } : null;
}
function bikerMount(e, v) {
  e.inCar = v; e.bike = v; e.x = v.x; e.y = v.y; e.vx = e.vy = 0; e.tgt = null; e.state = 'hang';
  if (v.riders.indexOf(e) < 0) v.riders.push(e);
  bikerLooks(v);
}
// a pack of n bikes (3–5) in a staggered column on a lane near (cx, cy), out of sight unless allowView
function spawnPack(cx, cy, r0, r1, allowView, n) {
  const s = bikerSpot(cx, cy, r0 === undefined ? 700 : r0, r1 || 1400, allowView); if (!s) return null;
  n = n || 3 + Math.floor(Math.random() * 3);
  const p = { id: ++BIKERS.n, bikes: [], mode: 'cruise', modeT: 0, harassCD: rr(6, 16), copCD: 0, copScan: 0, sayT: rr(2, 4), throwT: rr(2, 4), dest: { x: s.x, y: s.y, near: 90 }, crew: null };
  for (let k = 0; k < n; k++) {
    const back = k * BIKER_GAP, lat = k ? (k % 2 ? 8 : -8) : 0;
    let x = s.x - s.dx * back - s.dy * lat, y = s.y - s.dy * back + s.dx * lat;
    if (solidAt(x, y)) { x = s.x - s.dx * back; y = s.y - s.dy * back; if (solidAt(x, y)) break; }
    const v = makeVehicle('moto', x, y, s.a, { driver: 'ai', role: 'biker', color: pick(BIKER_COLS), model: pick(BIKER_MODELS) });
    v.biker = p; v.tuned = true; v.keep = true; v.riders = []; v.bkPop = rr(0.2, 1.5);
    const sp = 160; v.vx = s.dx * sp; v.vy = s.dy * sp; v.vf = sp; v.speed = sp;
    p.bikes.push(v);
  }
  if (p.bikes.length < 3) { for (const v of p.bikes) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); } return null; }
  const pill = p.bikes.map((v, k) => k > 0 && Math.random() < 0.45);
  const crew = spawnCrew(s.x, s.y, BIKER_DEF, p.bikes.length + pill.filter(Boolean).length);
  Object.assign(crew, { biker: p, moveT: 1e9, home: null });
  p.crew = crew;
  const q = crew.members.slice();
  p.bikes.forEach((v, k) => {
    const drv = q.shift(); if (drv) { if (Math.random() < 0.7) allyGive(drv, 'bottle'); bikerMount(drv, v); }
    if (pill[k] && q.length) { const e = q.shift(); allyGive(e, 'pigknife'); bikerMount(e, v); }
  });
  for (const e of crew.members) { e.capCol = Math.random() < 0.5 ? pick(BIKER_COLS) : undefined; e.noCap = !e.capCol; if (e.bike) bikerLooks(e.bike); }
  // the leader rides somewhere far; the others keep station behind it
  const L = p.bikes[0]; L.ai = bikerAI(p.dest);
  p.bikes.forEach((v, k) => { if (k) { v.ai = bikerAI({ x: v.x, y: v.y, near: 4 }); v.ai.pack = L; } });
  bikerDest(p);
  BIKERS.packs.push(p);
  return p;
}
// nothing solid (a wall, a lamp post, a tree) on the straight line between two points
function bikerClear(x0, y0, x1, y1) {
  const L = dist(x0, y0, x1, y1), n = Math.ceil(L / 9);
  for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; if (solidAt(x, y) || circAt(x, y, 5)) return false; }
  return true;
}
// riders off (the bike stops where it is): to fight, because it is wrecked, or the rider fell
function bikerOff(v, hurt) {
  const ca = Math.cos(v.a), sa = Math.sin(v.a);
  v.riders.forEach((e, k) => {
    e.inCar = null; const side = (k ? -1 : 1) * 12;
    let x = v.x - sa * side, y = v.y + ca * side; if (solidAt(x, y)) { x = v.x + sa * side; y = v.y - ca * side; }
    e.x = x; e.y = y; e.vx = e.vy = 0; e.state = 'hang'; e.thinkT = rr(0, 0.3); e.a = Math.atan2(P.y - y, P.x - x);
    if (hurt) hurtAlly(e, e.max * hurt, rr(-1, 1), rr(-1, 1));
  });
  v.riders.length = 0; v.passenger = null;
  if (v.driver === 'ai') { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; }
}
// the bike's AI back on (after a fight): the leader to a new place, the rest behind it
function bikerGo(p) {
  const live = p.bikes.filter(v => v.riders.length && !v.dead);
  p.bikes = live.concat(p.bikes.filter(v => !live.includes(v)));
  const L = live[0]; if (!L) return;
  for (const v of live) { v.driver = 'ai'; v.hb = false; v.sleep = false; v.role = 'biker'; }
  L.ai = bikerAI(p.dest); L.ai.pack = null;
  live.forEach((v, k) => { if (k) { v.ai = bikerAI({ x: v.x, y: v.y, near: 4 }); v.ai.pack = L; } });
  bikerDest(p);
}
// a short burst of the pipes on every bike (and a horn now and then)
function bikerRev(p, big) {
  if (!POPS.on) return;
  for (const v of p.bikes) if (v.riders.length && dist(v.x, v.y, cam.x, cam.y) < 800) { queuePops(v, 3 + Math.floor(Math.random() * 4), big || Math.random() < 0.5, rr(0.01, 0.3)); if (Math.random() < 0.4) honk(v); }
}
const bikerRiders = p => p.crew ? p.crew.members.filter(e => e.inCar && e.state !== 'down' && !e.gone) : [];
// any police near the pack: officers on foot (or raiding), or a patrol car
function bikerCopNear(L) {
  for (const o of cops) if (o.state !== 'down' && dist(o.x, o.y, L.x, L.y) < 300) return o;
  for (const r of raiders) if (r.state !== 'down' && dist(r.x, r.y, L.x, L.y) < 300) return r;
  for (const v of vehicles) if ((v.role === 'police' || v.type === 'police') && !v.dead && v.driver === 'ai' && dist(v.x, v.y, L.x, L.y) < 380) return v;
  return null;
}
// a patrol car that saw them jeering gives chase for a while (siren on), then goes back to its rounds
function bikerCopChase(pv, p) {
  if (!pv.d || !pv.ai || pv.ai.kind !== 'police' || pv.ai.chase || pv.bkChase || G.stars > 0) return;
  pv.bkSave = pv.ai; pv.bkChase = p; pv.bkT = rr(10, 16);
  pv.ai = bikerAI({ x: p.bikes[0].x, y: p.bikes[0].y, near: 20 }); pv.siren = true;
  BIKERS.chases++;
}
function bikerCopsUpdate(dt) {
  for (const v of vehicles) {
    if (!v.bkChase) continue;
    const p = v.bkChase, L = p.bikes.find(b => b.riders.length);
    v.bkT -= dt;
    if (v.bkT <= 0 || !L || G.stars > 0 || v.dead || v.driver !== 'ai' || !BIKERS.packs.includes(p) || dist(v.x, v.y, L.x, L.y) > 1100) {
      v.bkChase = null; v.siren = false;
      if (v.driver === 'ai' && v.bkSave) { v.ai = v.bkSave; v.ai.cpts = null; if (typeof routeFromHere === 'function') routeFromHere(v); }
      v.bkSave = null; continue;
    }
    v.ai.T.x = L.x; v.ai.T.y = L.y; v.ai.arrived = false; v.siren = true;
  }
}
// the pack gives itself away to the player: around the player on foot, beside the player's car
function bikerHarassPoint(p, L) {
  const pv = P.car;
  if (pv) {
    // beside the car, a little ahead, on the side the pack is on
    const ca = Math.cos(pv.a), sa = Math.sin(pv.a), side = ((L.x - pv.x) * -sa + (L.y - pv.y) * ca) >= 0 ? 1 : -1, off = pv.d.W / 2 + 18;
    return { x: pv.x + ca * (pv.d.L / 2 + 10) - sa * off * side, y: pv.y + sa * (pv.d.L / 2 + 10) + ca * off * side };
  }
  // round the player in a ring, always a bit further round the way the pack is going
  const R = 85, a = Math.atan2(L.y - P.y, L.x - P.x) + 0.85 * p.dir;
  for (const k of [1, 0.75, 1.3]) { const x = P.x + Math.cos(a) * R * k, y = P.y + Math.sin(a) * R * k; if (!solidAt(x, y) && !circAt(x, y, 10)) return { x, y }; }
  return { x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R };
}
// a bottle from a rider at (tx, ty): on purpose just off target when only showing off (miss)
function bikerThrow(e, tx, ty, miss) {
  const v = e.inCar, a0 = Math.atan2(ty - e.y, tx - e.x), w = WEAP.bottle;
  let x = tx, y = ty;
  if (miss) { const s = Math.random() < 0.5 ? 1 : -1, m = rr(26, 40); x += -Math.sin(a0) * m * s; y += Math.cos(a0) * m * s; }
  const ang = Math.atan2(y - e.y, x - e.x);
  e.swingT = 0.3; GANG.shooter = e.crew;
  throwBottle(e.x, e.y, ang, Object.assign({}, w, { dmg: w.dmg * (miss ? 0 : 0.35) }), 'gang', dist(e.x, e.y, x, y), 2, v);
}
function packUpdate(p, dt) {
  const crew = p.crew;
  // bikes that are gone, burning, upside down, taken or without their rider
  for (let k = p.bikes.length - 1; k >= 0; k--) {
    const v = p.bikes[k];
    if (vehicles.indexOf(v) < 0) { for (const e of v.riders) e.gone = true; v.riders.length = 0; p.bikes.splice(k, 1); continue; }
    if (v.riders.length && (v.dead || v.upside || v.flip || v.driver === 'player')) bikerOff(v, v.dead || v.upside ? 0.5 : 0);
    // a rider knocked down on the bike falls off; the pillion takes the handlebars
    for (let i = v.riders.length - 1; i >= 0; i--) {
      const e = v.riders[i];
      if (e.state === 'down' || e.gone) {
        v.riders.splice(i, 1); e.inCar = null; e.x = v.x + rr(-10, 10); e.y = v.y + rr(-10, 10);
        if (!v.riders.length && v.driver === 'ai') { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; }
        bikerLooks(v);
      }
    }
    if (v.driver === 'player') { v.biker = null; v.keep = false; p.bikes.splice(k, 1); }
  }
  const riding = p.bikes.filter(v => v.riders.length && v.ai), L = riding[0];
  for (const v of p.bikes) for (const e of v.riders) { e.x = v.x; e.y = v.y; e.a = v.a; if (e.sayT > 0) e.sayT -= dt; if (e.sayCD > 0) e.sayCD -= dt; if (e.fireCD > 0) e.fireCD -= dt; if (e.swingT > 0) e.swingT -= dt; }
  const hostile = crew.hate > 0;
  // the leader went down or off: the next bike leads
  if (L && L.ai && L.ai.pack && p.mode !== 'fight') { L.ai.pack = null; L.ai.T = p.dest; L.ai.cpts = null; for (const v of riding) if (v !== L && v.ai) v.ai.pack = L; }
  // in a fight every bike goes straight for the player (no column)
  if (p.mode === 'fight' && crew.hate > 0) for (const v of riding) {
    if (!v.fT) v.fT = { x: v.x, y: v.y, near: 30 };
    const tg = P.car || P; v.fT.x = tg.x; v.fT.y = tg.y; v.ai.T = v.fT; v.ai.pack = null; v.ai.slotD = undefined; v.ai.vmax = 0; v.ai.arrived = false;
  }
  // the column: each bike rides in the leader's tracks (its trail of points), its place k gaps back,
  // staggered left and right (less in narrow streets); so the others take the corners the leader took
  if (L && p.mode !== 'fight') {
    const tr = p.trail || (p.trail = []), last = tr[tr.length - 1];
    if (p.trailL !== L) { tr.length = 0; p.trailL = L; }
    if (!last || dist(last.x, last.y, L.x, L.y) > 6) { tr.push({ x: L.x, y: L.y, a: L.a }); if (tr.length > 160) tr.shift(); }
    riding.forEach((v, k) => {
      if (!k || !v.ai) return;
      // its place in the column (k gaps back along the leader's tracks), and the point it steers at: further
      // up the tracks by a look-ahead that grows with speed (a target right under the nose makes it weave)
      const back = k * BIKER_GAP + 6, nar = proNarrow(L.x, L.y) ? 0.4 : 1, lat = (k % 2 ? 4 : -4) * nar;
      const at = s0 => {
        let px = L.x, py = L.y, pa = L.a, s = 0;
        for (let i = tr.length - 1; i >= 0 && s < s0; i--) { const q = tr[i]; s += dist(px, py, q.x, q.y); px = q.x; py = q.y; pa = q.a; }
        if (s < s0) { px -= Math.cos(pa) * (s0 - s); py -= Math.sin(pa) * (s0 - s); }
        let x = px - Math.sin(pa) * lat, y = py + Math.cos(pa) * lat;
        if (solidAt(x, y) || circAt(x, y, 4)) { x = px; y = py; }
        return { x, y, a: pa };
      };
      // (not across a corner: the straight line to it must be clear of walls, posts and trees)
      const slot = at(back), la0 = clamp(30 + Math.abs(v.vf) * 0.2, 30, 90);
      let look = null;
      for (const la of [la0, la0 * 0.6, 22]) { const q = at(Math.max(0, back - la)); if (bikerClear(v.x, v.y, q.x, q.y)) { look = q; break; } }
      if (!look) look = at(Math.max(0, back - 18));
      const tx = slot.x, ty = slot.y, pa = slot.a;
      v.ai.slotD = (slot.x - v.x) * Math.cos(slot.a) + (slot.y - v.y) * Math.sin(slot.a);
      if (Math.abs(v.ai.slotD) > 260) v.ai.slotD = Math.sign(v.ai.slotD) * dist(v.x, v.y, slot.x, slot.y);
      v.ai.T.x = look.x; v.ai.T.y = look.y; v.ai.T.near = 4; v.ai.arrived = false; v.ai.pack = L;
      // fell far behind where nobody sees: catches up (put back in its place)
      v.lagT = dist(v.x, v.y, L.x, L.y) > 650 && !inView(v.x, v.y, 60) && !inView(tx, ty, 60) ? (v.lagT || 0) + dt : 0;
      if (v.lagT > 3 && !solidAt(tx, ty) && !anyVehicleNear(tx, ty, 14)) {
        v.x = tx; v.y = ty; v.a = pa; const sp = Math.max(0, L.vf); v.vx = Math.cos(pa) * sp; v.vy = Math.sin(pa) * sp; v.vf = v.speed = sp; v.w = 0; v.lagT = 0; v.ai.cpts = null; v.ai.revT = 0;
        for (const e of v.riders) { e.x = v.x; e.y = v.y; }
      }
    });
  }
  // the leader eases off when the column strings out (the last bike far behind), so the pack stays together
  if (L && L.ai) {
    let lag = 0; for (const v of riding) { const d = dist(v.x, v.y, L.x, L.y); if (v !== L && d < 600) lag = Math.max(lag, d - riding.indexOf(v) * BIKER_GAP); }
    p.wait = clamp(1 - (lag - 60) / 420, 0.55, 1);
  }
  // the pipes never stop
  if (POPS.on) for (const v of riding) {
    if (dist(v.x, v.y, cam.x, cam.y) > 700) continue;
    v.bkPop -= dt;
    if (v.bkPop <= 0 && !(v.pops && v.pops.length)) { v.bkPop = p.mode === 'taunt' ? rr(0.15, 0.45) : rr(0.5, 1.6); queuePops(v, 2 + Math.floor(Math.random() * 4), Math.random() < 0.55, 0.01); }
  }
  const riders = bikerRiders(p);
  // the pack after the player
  if (hostile && p.mode !== 'fight') { p.mode = 'fight'; p.modeT = 0; if (L) { L.ai.T = { x: P.x, y: P.y, near: 30 }; L.ai.cpts = null; } }
  if (p.mode === 'fight') {
    if (!hostile) {
      // the fight is over: everyone back on a bike, then off again
      p.mode = 'regroup'; p.modeT = 30;
    } else {
      const tg = P.car || P, onFoot = !P.car && playerTargetable();
      if (L) { L.ai.T.x = tg.x; L.ai.T.y = tg.y; L.ai.T.near = 30; L.ai.arrived = false; L.ai.vmax = 0; }
      for (const v of riding) {
        const d = dist(v.x, v.y, tg.x, tg.y);
        // close to the player on foot (or held up on the way, not far off): off the bikes, into the fight
        v.fStuckT = Math.abs(v.vf) < 25 && d < 320 ? (v.fStuckT || 0) + dt : 0;
        if (onFoot && (d < 130 || v.fStuckT > 1.5)) { bikerOff(v, 0); continue; }
        // at a car: bottles from the saddle, the pillion's long knife when alongside
        for (const e of v.riders) {
          if (e.fireCD > 0) continue;
          if (P.car && d < 34 && v.riders.indexOf(e) === 1) { e.fireCD = rr(0.9, 1.4); e.swingT = 0.3; damageVehicle(P.car, 6, null); sfxSlash(v.x, v.y); if (P.car.type === 'moto') hurtPlayer(9, Math.atan2(v.y - P.y, v.x - P.x)); flashRed(); }
          else if (d < 230 && d > 30 && hasLOS(v.x, v.y, tg.x, tg.y)) { e.fireCD = rr(1.6, 2.8); bikerThrow(e, tg.x + (tg.vx || 0) * 0.3, tg.y + (tg.vy || 0) * 0.3, false); }
        }
      }
      // the ones on foot: gang crew logic (gangThink / allyFight); keep the crew's centre on them
    }
  }
  if (p.mode === 'regroup') {
    p.modeT -= dt;
    const free = p.bikes.filter(v => !v.dead && !v.upside && v.driver !== 'player' && v.riders.length < 2);
    const walkers = crew.members.filter(e => !e.inCar && !e.gone && e.state !== 'down' && e.state !== 'run' && e.state !== 'surrender');
    if (free.length) { let sx = 0, sy = 0; for (const v of free) { sx += v.x; sy += v.y; } crew.x = sx / free.length; crew.y = sy / free.length; }
    for (const e of walkers) {
      // to the nearest bike with a seat; on it once there
      let b = e.bike && free.includes(e.bike) ? e.bike : null, bd = b ? dist(e.x, e.y, b.x, b.y) : 1e9;
      if (!b) for (const v of free) { const d = dist(e.x, e.y, v.x, v.y); if (d < bd) { bd = d; b = v; } }
      if (!b) continue;
      if (bd < 18) { bikerMount(e, b); if (Math.random() < 0.3) say(e, 'bkMount', true); continue; }
      if (e.state === 'hang') { navigate(e, b.x, b.y, e.spd, dt); e._regroup = true; }
    }
    if (!walkers.length || p.modeT <= 0) {
      for (const e of walkers) if (!inView(e.x, e.y, 40)) e.gone = true;   // left behind
      for (const v of p.bikes) if (!v.riders.length && !v.dead) { v.biker = null; v.keep = false; v.role = 'loose'; v.driver = null; }
      p.bikes = p.bikes.filter(v => v.riders.length);
      bikerGo(p); p.mode = 'cruise'; p.harassCD = rr(40, 80);
    }
    return;
  }
  if (!L) return;
  if (p.mode === 'fight') return;
  // police near: jeer and pop the pipes, then floor it the other way
  p.copScan -= dt; if (p.copCD > 0) p.copCD -= dt;
  if (p.copScan <= 0 && (p.mode === 'cruise' || p.mode === 'harass') && p.copCD <= 0) {
    p.copScan = 0.4;
    const c = bikerCopNear(L);
    if (c) {
      p.mode = 'taunt'; p.modeT = 2.2; p.cop = c; p.copCD = 30; L.ai.vmax = 90;
      const e = riders[Math.floor(Math.random() * riders.length)]; if (e) say(e, 'bkCop', true);
      bikerRev(p, true); G.bikerTaunts = (G.bikerTaunts || 0) + 1;
      let pc = c.d ? c : null;
      if (!pc) for (const v of vehicles) if (v.ai && v.ai.kind === 'police' && !v.dead && dist(v.x, v.y, L.x, L.y) < 500) { pc = v; break; }
      if (pc) bikerCopChase(pc, p);
    }
  }
  if (p.mode === 'taunt') {
    p.modeT -= dt; p.sayT -= dt;
    if (p.sayT <= 0) { p.sayT = rr(0.5, 0.9); const e = riders[Math.floor(Math.random() * riders.length)]; if (e) say(e, 'bkCop', true); }
    if (p.modeT <= 0) {
      p.mode = 'flee'; p.modeT = 14;
      bikerDest(p, p.cop || L); bikerRev(p, true);
      const e = riders[0]; if (e) say(e, 'bkFlee', true);
      G.bikerFlees = (G.bikerFlees || 0) + 1;
    }
    return;
  }
  if (p.mode === 'flee') {
    p.modeT -= dt;
    if (p.modeT <= 0 || L.ai.arrived) { p.mode = 'cruise'; bikerDest(p); }
    L.ai.vmax = L.d.max * 0.93 * p.wait;
    return;
  }
  // cruising: on to the next place; now and then they come to show off to the player
  p.harassCD -= dt;
  if (p.mode === 'cruise') {
    L.ai.vmax = L.d.max * 0.82 * p.wait;
    if (L.ai.arrived || dist(L.x, L.y, p.dest.x, p.dest.y) < 120) bikerDest(p);
    const dP = dist(L.x, L.y, P.x, P.y);
    if (p.harassCD <= 0 && P.active && !G.over && P.downT <= 0 && dP < 320 && !friendlyCrew(crew)) {
      p.mode = 'harass'; p.modeT = rr(9, 14); p.dir = Math.random() < 0.5 ? 1 : -1; p.throwT = rr(1.5, 3); p.harassT = { x: P.x, y: P.y, near: 6 };
      L.ai.T = p.harassT; L.ai.cpts = null; L.ai.pathT = 0;
      const e = riders[0]; if (e) say(e, 'bkHarass', true);
      bikerRev(p, true); G.bikerHarass = (G.bikerHarass || 0) + 1;
    }
    // people on the pavement as they ride by: a shout, a scare, sometimes a bottle
    p.sayT -= dt;
    if (p.sayT <= 0) {
      p.sayT = rr(1.5, 3);
      for (const v of riding) {
        let near = null, nd = 50;
        for (const q of peds) if (q.state !== 'down' && q.state !== 'jacked') { const d = dist(q.x, q.y, v.x, v.y); if (d < nd) { nd = d; near = q; } }
        if (!near) continue;
        const e = v.riders[v.riders.length - 1]; say(e, 'bkPed', true);
        if (typeof pedFright === 'function') pedFright(near, v.x, v.y);
        near.state = 'run'; near.runT = rr(2, 4); near.fx = v.x; near.fy = v.y; near.panicT = 4; near.cross = null; near.holdT = 0;
        if (Math.random() < 0.2 && WEAP[e.weapon] && WEAP[e.weapon].throw) bikerThrow(e, near.x, near.y, Math.random() < 0.5);
        G.bikerScares = (G.bikerScares || 0) + 1;
        break;
      }
    }
    return;
  }
  if (p.mode === 'harass') {
    p.modeT -= dt;
    const far = dist(L.x, L.y, P.x, P.y) > 600;
    if (p.modeT <= 0 || far || !P.active || G.over || P.downT > 0) { p.mode = 'cruise'; p.harassCD = rr(45, 90); L.ai.T = p.dest; L.ai.cpts = null; bikerDest(p); return; }
    const h = bikerHarassPoint(p, L); p.harassT.x = h.x; p.harassT.y = h.y; L.ai.arrived = false; L.ai.vmax = P.car ? 0 : 175;
    p.sayT -= dt;
    if (p.sayT <= 0) { p.sayT = rr(1.2, 2.4); const e = riders[Math.floor(Math.random() * riders.length)]; if (e) say(e, 'bkHarass', true); if (Math.random() < 0.5) bikerRev(p, false); }
    // bottles smashed close by (on the car itself, if the player is driving), only to show off
    p.throwT -= dt;
    if (p.throwT <= 0) {
      p.throwT = rr(2.2, 3.8);
      const e = riders.find(r => WEAP[r.weapon] && WEAP[r.weapon].throw && dist(r.x, r.y, P.x, P.y) < 220);
      if (e) { const tg = P.car || P; bikerThrow(e, tg.x, tg.y, !P.car); if (P.car) say(e, 'bkHarass', true); }
    }
  }
}
function bikersUpdate(dt) {
  bikerCopsUpdate(dt);
  if (!BIKERS.on) return;
  BIKERS.spawnT -= dt;
  if (BIKERS.spawnT <= 0) {
    BIKERS.spawnT = rr(12, 24);
    if (BIKERS.packs.length < bikerWant()) spawnPack(cam.x, cam.y, 700, 1400, false);
  }
  for (let i = BIKERS.packs.length - 1; i >= 0; i--) {
    const p = BIKERS.packs[i], c = p.crew;
    if (c && GANG.crews.includes(c)) packUpdate(p, dt);
    // gone: the crew is gone (everyone down or far), or every bike far off and out of sight with nobody fighting
    const crewGone = !c || !GANG.crews.includes(c);
    const farAll = p.bikes.every(v => dist(v.x, v.y, cam.x, cam.y) > 2300 && !inView(v.x, v.y, 80)) && (!c || c.members.every(e => e.inCar || e.gone || e.state === 'down' || dist(e.x, e.y, cam.x, cam.y) > 2300));
    if (crewGone || farAll) {
      for (const v of p.bikes) { const k = vehicles.indexOf(v); if (k >= 0 && v !== P.car && (v.riders.length || crewGone || farAll)) removeVehicle(k); v.biker = null; v.keep = false; }
      if (c) for (const e of c.members) if (e.inCar || farAll) e.gone = true;
      BIKERS.packs.splice(i, 1);
    }
  }
}
function clearBikers() {
  for (const p of BIKERS.packs) for (const v of p.bikes) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); }
  for (const v of vehicles) if (v.bkChase) { v.bkChase = null; v.siren = false; if (v.bkSave) v.ai = v.bkSave; v.bkSave = null; }
  BIKERS.packs.length = 0; BIKERS.spawnT = 10;
}
