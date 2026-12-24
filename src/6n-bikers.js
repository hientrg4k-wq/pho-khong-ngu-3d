/* =====================================================================
   Băng Trẻ Trâu: a big gang that rides motorbikes only (the user asked).
   Packs of 3–5 tuned bikes in loud colours cruise Gia Lâm by day and roam
   farther at night, in a staggered column with pipes popping all the time.
   Their bike lot (BIKE_LOT, on the avenue) is where a pack walks to its bikes
   and rides out, and comes back to park. Riders wear flashy clothes (neon
   shirts, dyed hair), some carry a pillion with a dao phóng lợn; they throw
   beer bottles. At night they harass: circle the player (or ride beside the
   player's car), shout, smash bottles nearby, and scare people on the
   pavement. Hit one and the whole pack
   turns on the player: from the bikes at a car, off the bikes on foot.
   Police on foot or a patrol car nearby: they slow down to jeer, then floor
   it and run (a patrol car may give chase for a while).
   The riders are gang members (gangers, crew.def = BIKER_DEF) sitting on
   their bikes (e.inCar = bike, bike.riders); the bikes drive with the
   expert driver (proDriver: v.biker), the others keep station behind the
   leader (ai.pack, aiPro).
   ===================================================================== */
const BIKER_COLS = ['#ff2d95', '#39ff14', '#ff7a00', '#00e5ff', '#b14dff', '#ffe600', '#ff3b3b', '#00ffa3', '#ff5edb'];
const BIKER_PANTS = ['#16161a', '#f4f1ea', '#f4f1ea', '#d62839', '#16161a', '#16161a', '#7a2cff'];
const BIKER_HAIR = ['#e2ad2c', '#e2ad2c', '#b23a22', '#d8cdb8', '#7a3f1e', '#17120f', '#17120f'], BIKER_STREAK = ['#ffd23a', '#e8412f', '#2f8cff', '#f0e8d8', '#ff5fa8', '#8a3cff'];
const BIKER_MODELS = ['moto_ct', 'moto_ex', 'moto_pk', 'moto_rr', 'moto_su', 'moto_ct', 'moto_cf', 'moto_r15'];
// dressed like a boy band of the 9X years (3y-toc9x.js): dyed layered hair with streaks, tight bright clothes, scarf, studs
function emoLook(look) {
  look.emo = 1 + Math.floor(Math.random() * 3); look.hair = pick(BIKER_HAIR); look.hair2 = pick(BIKER_STREAK); look.hat = false;
  look.rpn = pick(['tuan', 'tuan', 'eric', 'manuel', 'nathan', 'nathan', 'sophia']); if (/manuel|nathan/.test(look.rpn) && Math.random() < 0.7) look.kh = pick(['#16161a', '#f4f1ea', '#d62839', '#7a2cff']);
  return look;
}
function bikerLook() { return emoLook({ shirt: pick(BIKER_COLS), pants: pick(BIKER_PANTS), skin: pick(SKINS) }); }
const BIKER_DEF = {
  name: 'Trẻ Trâu', idx: 'tt', biker: true, look: bikerLook, shirt: '#ff2d95', pants: '#16161a', cap: '#39ff14', tag: '#ff4fd8', style: 'melee',
  hp: 85, spd: 140, sizes: [4, 6], yieldK: 0.35, weap: ['pigknife', 'pigknife', 'bottle', 'bottle', 'machete'], cars: ['moto'],
  say: { gangYou: ['Trẻ Trâu không tha ai!', 'Phóng lợn nó!', 'Ăn chai bia này!', 'Anh em, xử nó!'], gangWar: ['Trẻ Trâu đây!'], gangRun: ['Lên xe! Té thôi!', 'Rút! Rút!'] },
};
for (const key in BIKER_DEF.say) SAY[key + '_tt'] = BIKER_DEF.say[key];
Object.assign(SAY, {
  bkHarass: ['Ê! Nhìn gì đấy?', 'Đua không anh zai?', 'Né ra cho anh em đi!', 'Pô kêu có hay không?', 'Trẻ Trâu đây!', 'Tránh đường!', 'Hú hú hú!', 'Có giỏi thì đuổi theo!', 'Xe xịn thế, cho anh em mượn tí!', 'Bốc đầu cho mà xem!', 'Chạy chậm như rùa!', 'Ra Gia Lâm mà đua!', 'Bố đời quá ha!', 'Nhường đường cho Trẻ Trâu!', 'Lạng một đường xem nào!'],
  bkPed: ['Tránh ra!', 'Hú hú!', 'Né ra!', 'Đi bộ chậm thế!', 'Giật mình chưa?', 'Hehe, sợ à?', 'Đứng im đấy!', 'Pô nổ đây!'],
  bkCop: ['Công an kìa anh em ơi!', 'Bắt được thì bắt đi!', 'Các anh đuổi kịp không?', 'Chào các chú nhé!', 'Pô to quá nghe không rõ!', 'Bọn em đi chơi thôi mà!', 'Không có biển số đâu chú ơi!', 'Tách ra anh em!'],
  bkFlee: ['Té! Té!', 'Chạy anh em ơi!', 'Vặn hết ga!', 'Bám đuôi tao!', 'Rẽ ngõ kia!', 'Tắt đèn đi!', 'Thoát rồi, haha!'],
  bkMount: ['Lên xe anh em!', 'Đi thôi!', 'Nổ máy!', 'Đi bão nào!'],
  bkJoin: ['Chào mừng đại ca vào Trẻ Trâu!', 'Anh em đi bão cùng đại ca!', 'Lấy xe nào đại ca!'],
  bkFoot: ['Có bọn em đây!', 'Đại ca cứ đi, bọn em lo!', 'Ai động vào đại ca?', 'Xuống xe anh em!'],
  bkThanks: ['Cảm ơn đại ca!', 'Anh là anh em của Trẻ Trâu!', 'Có gì cứ ra bãi gọi bọn em!', 'Đại ca chất quá!'],
  bkLot: ['Ra lấy xe anh em ơi!', 'Đi bão thôi!', 'Nổ máy lên!', 'Đi một vòng Gia Lâm nào!', 'Ai chưa đổ xăng?', 'Hôm nay đi Bát Tràng!', 'Ra đại lộ thả ga!'],
  bkPark: ['Về bãi nghỉ tí!', 'Dựng xe vào!', 'Hết xăng rồi, về thôi!'],
  bkStole: ['Thằng kia lấy xe tao!', 'Trả xe đây!'],
  bkRival: ['Bọn kia kìa anh em!', 'Ném chai vào mặt nó!', 'Đất Trẻ Trâu đấy!', 'Đứa nào ngon ra đây!', 'Xuống xe! Xử nó!', 'Nhìn đểu à?', 'Tưởng mình to à?', 'Hôm nay có trò vui rồi!'],
  gangBeat: ['Chạy đi! Về mà mách đại ca!', 'Lần sau đừng có mò tới!', 'Biết tay chưa?'],
  gangBeat_tt: ['Trẻ Trâu vô đối!', 'Biết tay Trẻ Trâu chưa?'],
  bkDefend: ['Giữ bãi xe!', 'Đứa nào dám động vào xe tao!', 'Anh em ra đây, có đứa phá bãi!'],
  bkBrawl: ['Đánh mạnh lên mấy anh ơi!', 'Trẻ Trâu ngồi xem miễn phí!', 'Haha, đánh nhau dở thế!', 'Ăn chai này!', 'Né đi kìa, haha!', 'Pô to hơn tiếng súng nhé!', 'Ba băng mà đánh như trẻ con!', 'Lính tới kìa, chạy đi!', 'Bắn trượt rồi, haha!', 'Băng nào thua thì khao bia nhé!', 'Quay video lên mạng nào!', 'Xem bốc đầu này!'],
  bkWheelie: ['Bốc đầu nào!', 'Xem này anh em!', 'Hú! Cao chưa?', 'Một bánh thôi!', 'Lạng lách nào!', 'Đánh võng đây!'],
  bkHit: ['Thằng kia dám đánh tao à?', 'Xuống xe! Xử thằng vừa đánh!', 'Động vào Trẻ Trâu là toi!', 'Mày chết với tao!'],
});
// packs: at most BIKERS.max round the camera (tests set it); on: tests switch them off
const BIKERS = { packs: [], spawnT: 10, max: 2, on: true, n: 0, chases: 0 };
const BIKER_GAP = 30;   // metres... units between bikes in the column
const BIKER_TURF_R = 3200;   // Gia Lâm roads around their lot
const bikerInTurf = (x, y) => x < -SHORE && dist(x, y, BIKE_LOT.cx, BIKE_LOT.cy) < BIKER_TURF_R;
const bikerNight = () => isNightClock();
// the player's own escort and the packs teasing a brawl ride at any hour (BIKERS.anyTime while spawning them)
const bkFree = p => !!(p && (p.escort || p.brawlTaunt));
const bikerAI = T => ({ kind: 'goto', T, via: [], aggr: 1, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 });
// Gia Lâm is the gang's home turf: one pack more when the camera is out there
const bikerWant = () => ZG.on || HORDE.on || BRAWL.on || (!bikerNight() && !bikerInTurf(cam.x, cam.y)) ? 0 : BIKERS.max + (cam.x < -SHORE && BIKERS.max ? 1 : 0);
let LAND_NODES_BK = null;   // the mainland junctions (filled on first use)
const landNodesBk = () => LAND_NODES_BK || (LAND_NODES_BK = nodes.filter(n => n.x < -SHORE && n.nb.length));
let TURF_NODES_BK = null;
const turfNodesBk = () => TURF_NODES_BK || (TURF_NODES_BK = nodes.filter(n => n.nb.length && bikerInTurf(n.x, n.y)));

// a spot on a road lane (city, east side or the mainland and its towns) with room for the column behind it
function bikerSpot(cx, cy, r0, r1, allowView, land) {
  // only the roads round the point (the map is far too big to pick from every road at random)
  const R = r1 + 400, near = edges.filter(e => { if (e.noTraffic || e.bridge) return false; const A = nodes[e.a], B = nodes[e.b]; return A && B && Math.min(dist(A.x, A.y, cx, cy), dist(B.x, B.y, cx, cy), dist((A.x + B.x) / 2, (A.y + B.y) / 2, cx, cy)) < R; });
  if (!near.length) return null;
  for (let tries = 0; tries < 80; tries++) {
    const e = near[Math.floor(Math.random() * near.length)];
    const fwd = Math.random() < 0.5, A = nodes[fwd ? e.a : e.b], B = nodes[fwd ? e.b : e.a], L = dist(A.x, A.y, B.x, B.y);
    if (L < 220) continue;
    // round the camera out in Gia Lâm: on its roads (their turf), not across the river
    if (cx < -SHORE && (tries < 60 || land) && (A.x > -SHORE || B.x > -SHORE)) continue;
    unitDir(A, B, _ud); const dx = _ud.x, dy = _ud.y, u = rr(0.55, 0.8);
    const off = e.town ? Math.max(4, Math.min(10, (e.w || 24) - 14)) : e.land ? 12 : 30;
    const x = lerp(A.x, B.x, u) - dy * off, y = lerp(A.y, B.y, u) + dx * off;
    if (!bikerNight() && !BIKERS.anyTime && !bikerInTurf(x, y)) continue;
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
  p.lotBack = false;
  const night = bikerNight() || bkFree(p);
  // now and then a pack near its lot rides home to park (lotParkStart once there)
  if (!from && p.crew && BLOT.on && p.mode === 'cruise' && Math.random() < BLOT.backK) {
    const d = dist(L.x, L.y, BIKE_LOT.cx, BIKE_LOT.cy), n = p.bikes.filter(v => v.riders.length).length;
    if (d > 300 && d < 2600 && n && lotFree().length >= n) {
      p.lotBack = true; p.dest.x = BIKE_LOT.cx; p.dest.y = AVE_Y + 14; p.dest.near = 60;
      if (L.ai) { L.ai.T = p.dest; L.ai.cpts = null; L.ai.pathT = 0; L.ai.arrived = false; }
      return;
    }
  }
  // by day they ride only inside their Gia Lâm turf; at night they roam farther
  if (!night && !bikerInTurf(L.x, L.y)) {
    p.dest.x = BIKE_LOT.cx; p.dest.y = AVE_Y + 14; p.dest.near = 60;
    if (L.ai) { L.ai.T = p.dest; L.ai.cpts = null; L.ai.pathT = 0; L.ai.arrived = false; }
    return;
  }
  const pool = !night ? turfNodesBk() : (L.x < -SHORE && Math.random() < 0.85 ? landNodesBk() : nodes);
  if (!pool.length) {
    if (!night) {
      p.dest.x = BIKE_LOT.cx; p.dest.y = AVE_Y + 14; p.dest.near = 60;
      if (L.ai) { L.ai.T = p.dest; L.ai.cpts = null; L.ai.pathT = 0; L.ai.arrived = false; }
    }
    return;
  }
  let best = null, bs = -1e9;
  for (let k = 0; k < (from ? 50 : 30); k++) {
    const n = pool[Math.floor(Math.random() * pool.length)]; if (!n.nb.length) continue;
    const d = dist(n.x, n.y, L.x, L.y); if (d < (from ? 700 : 900) || d > 2600) continue;
    if (!night && !bikerInTurf(n.x, n.y)) continue;
    if (dist(n.x, n.y, BASE.cx, BASE.cy) < 1000 || inArena(n.x, n.y, 300) || (typeof NEST !== 'undefined' && dist(n.x, n.y, NEST.x, NEST.y) < 1200)) continue;
    const s = from ? dist(n.x, n.y, from.x, from.y) - d * 0.3 : Math.random();
    if (s > bs) { bs = s; best = n; }
  }
  if (!best) {
    if (!night) {
      p.dest.x = BIKE_LOT.cx; p.dest.y = AVE_Y + 14; p.dest.near = 60;
      if (L.ai) { L.ai.T = p.dest; L.ai.cpts = null; L.ai.pathT = 0; L.ai.arrived = false; }
    }
    return;
  }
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
function spawnPack(cx, cy, r0, r1, allowView, n, land) {
  const s = bikerSpot(cx, cy, r0 === undefined ? 700 : r0, r1 || 1400, allowView, land); if (!s) return null;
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
  if (p.bikes.length < Math.min(3, n)) { for (const v of p.bikes) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); } return null; }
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
  const L = dist(x0, y0, x1, y1), n = Math.ceil(L / 9), nx = -(y1 - y0) / (L || 1) * 8, ny = (x1 - x0) / (L || 1) * 8;
  for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; if (bikerTight(x, y) || solidAt(x + nx, y + ny) || solidAt(x - nx, y - ny)) return false; }
  return true;
}
// a wall, or a tree or lamp post (not the thin poles the drivers pass by) within a bike's width
function bikerTight(x, y) { if (solidAt(x, y)) return true; const c = circAt(x, y, 9); return !!c && !c.thin; }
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
  for (const v of live) { v.driver = 'ai'; v.hb = false; v.sleep = false; v.role = 'biker'; v.park = null; }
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
  for (const v of vehicles) if ((v.role === 'police' || v.type === 'police' || v.csgt) && !v.dead && v.driver === 'ai' && dist(v.x, v.y, L.x, L.y) < 380) return v;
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
function bikerThrow(e, tx, ty, miss, owner) {
  const v = e.inCar, a0 = Math.atan2(ty - e.y, tx - e.x), w = WEAP.bottle;
  let x = tx, y = ty;
  if (miss) { const s = Math.random() < 0.5 ? 1 : -1, m = rr(26, 40); x += -Math.sin(a0) * m * s; y += Math.cos(a0) * m * s; }
  const ang = Math.atan2(y - e.y, x - e.x);
  e.swingT = 0.3; GANG.shooter = e.crew;
  throwBottle(e.x, e.y, ang, Object.assign({}, w, { dmg: w.dmg * (miss ? 0 : owner === 'mate' ? 0.6 : 0.35) }), owner || 'gang', dist(e.x, e.y, x, y), 2, v);
}
function packUpdate(p, dt) {
  const crew = p.crew;
  const night = bikerNight() || bkFree(p);
  if (p.night === undefined) p.night = night;
  else if (p.night !== night) { p.night = night; if (!night) bikerDest(p); }
  bikerStunts(p, dt);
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
  if (L && p.mode !== 'fight' && p.mode !== 'park' && p.mode !== 'jeer' && p.mode !== 'rumble') {
    const tr = p.trail || (p.trail = []), last = tr[tr.length - 1];
    if (p.trailL !== L) { tr.length = 0; p.trailL = L; }
    if (!last || dist(last.x, last.y, L.x, L.y) > 6) { tr.push({ x: L.x, y: L.y, a: L.a, sp: L.speed < 60 ? 0 : L.speed }); if (tr.length > 160) tr.shift(); }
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
        // too near the trees at the kerb: the other side of the leader's tracks, else right in them
        if (bikerTight(x, y) || solidAt(x - Math.sin(pa) * lat, y + Math.cos(pa) * lat)) { x = px + Math.sin(pa) * lat; y = py - Math.cos(pa) * lat; if (bikerTight(x, y)) { x = px; y = py; } }
        return { x, y, a: pa };
      };
      // (not across a corner: the straight line to it must be clear of walls, posts and trees)
      const slot = at(back), la0 = clamp(30 + Math.abs(v.vf) * 0.2, 30, 90);
      let look = null;
      for (const la of [la0, la0 * 0.6, 22]) { const q = at(Math.max(0, back - la)); if (bikerClear(v.x, v.y, q.x, q.y)) { look = q; break; } }
      if (!look) look = at(Math.max(0, back - 18));
      const tx = slot.x, ty = slot.y, pa = slot.a;
      // through a bend no faster than the leader took it (a little more, to keep up), braking in time for it
      { let cap = v.d.max, s = 0, qx = L.x, qy = L.y; const br = v.d.brake * 0.6;
        for (let i = tr.length - 1; i >= 0 && s < back; i--) { const q = tr[i]; s += dist(qx, qy, q.x, q.y); qx = q.x; qy = q.y; if (q.sp && Math.abs(wrapAng(q.a - v.a)) > 0.3) cap = Math.min(cap, Math.sqrt(q.sp * q.sp * 1.15 + 2 * br * Math.max(0, back - s - 12))); }
        v.ai.vmax = Math.max(60, cap); }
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
  // the column tied in a knot (the leader stopped with the others round it, e.g. turning back at a dead end):
  // the bike nearest where they are going leads now, the others wait a moment and fall in behind it
  if (L && L.ai && (p.mode === 'cruise' || p.mode === 'flee')) {
    p.stuckT = Math.abs(L.vf) < 20 ? (p.stuckT || 0) + dt : 0;
    if (p.stuckT > 4) {
      p.stuckT = 0; G.bikerUnstuck = (G.bikerUnstuck || 0) + 1;
      const live = riding.slice().sort((a, b) => dist(a.x, a.y, p.dest.x, p.dest.y) - dist(b.x, b.y, p.dest.x, p.dest.y)), N = live[0];
      p.bikes = live.concat(p.bikes.filter(v => !live.includes(v))); p.trail = null; p.trailL = null;
      N.ai = bikerAI(p.dest); N.ai.pack = null;
      live.forEach((v, k) => { if (k) { v.ai = bikerAI({ x: v.x, y: v.y, near: 4 }); v.ai.pack = N; v.ai.waitT = 0.6 + k * 0.6; } });
    }
  }
  // the pipes never stop
  if (POPS.on) for (const v of riding) {
    if (dist(v.x, v.y, cam.x, cam.y) > 700) continue;
    v.bkPop -= dt;
    if (v.bkPop <= 0 && !(v.pops && v.pops.length)) { v.bkPop = p.mode === 'taunt' ? rr(0.15, 0.45) : rr(0.5, 1.6); queuePops(v, 2 + Math.floor(Math.random() * 4), Math.random() < 0.55, 0.01); }
  }
  const riders = bikerRiders(p);
  // jeering at the big war from outside the yard (bkTauntPack): the player turning on them, or the war over, ends it
  if (p.brawlTaunt) {
    if (hostile || !BRAWL.on) { p.brawlTaunt = false; crew.brawlTaunt = false; for (const e of crew.members) { e.bkRev = null; e.lotBike = null; } BKB.packs = BKB.packs.filter(q => q !== p); if (!hostile) { p.mode = 'regroup'; p.modeT = 20; } }
    else { bkTauntPack(p, dt, L, riding); return; }
  }
  // the player's own escort (G.tt): rides along, fights beside the player; turned on, it is an escort no more
  if (p.escort) {
    if (hostile || !G.tt) { p.escort = false; crew.escort = false; if (ESCORT.p === p) ESCORT.p = null; if (!hostile) { p.mode = 'regroup'; p.modeT = 20; } }
    else { escortPack(p, dt, L, riding); return; }
  }
  // the pack after the player
  if (hostile && p.mode !== 'fight') { p.mode = 'fight'; p.modeT = 0; for (const v of p.bikes) v.park = null; if (L) { L.ai.T = { x: P.x, y: P.y, near: 30 }; L.ai.cpts = null; } }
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
      // lost a fight with another gang: off the other way, fast
      if (p.fleeFrom) { p.mode = 'flee'; p.modeT = 12; bikerDest(p, p.fleeFrom); bikerRev(p, true); p.fleeFrom = null; }
    }
    return;
  }
  if (p.mode === 'park') { lotParkUpdate(p, dt); return; }
  if (p.mode === 'jeer' || p.mode === 'rumble') { packRumble(p, dt); return; }
  if (!L) return;
  if (p.mode === 'fight') return;
  if (!night && p.mode === 'harass') {
    p.mode = 'cruise'; p.harassCD = rr(45, 90); bikerDest(p);
  }
  // police near: jeer and pop the pipes, then floor it the other way
  p.copScan -= dt; if (p.copCD > 0) p.copCD -= dt;
  if (night && p.copScan <= 0 && (p.mode === 'cruise' || p.mode === 'harass') && p.copCD <= 0) {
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
    if (p.lotBack && (dist(L.x, L.y, p.dest.x, p.dest.y) < 120 || L.ai.arrived)) { lotParkStart(p); return; }
    if (L.ai.arrived || dist(L.x, L.y, p.dest.x, p.dest.y) < 120) bikerDest(p);
    const dP = dist(L.x, L.y, P.x, P.y);
    if (night && p.harassCD <= 0 && P.active && !G.over && P.downT <= 0 && dP < 320 && !friendlyCrew(crew)) {
      p.mode = 'harass'; p.modeT = rr(9, 14); p.dir = Math.random() < 0.5 ? 1 : -1; p.throwT = rr(1.5, 3); p.harassT = { x: P.x, y: P.y, near: 6 };
      L.ai.T = p.harassT; L.ai.cpts = null; L.ai.pathT = 0;
      const e = riders[0]; if (e) say(e, 'bkHarass', true);
      bikerRev(p, true); G.bikerHarass = (G.bikerHarass || 0) + 1;
    }
    // another gang's crew on the pavement as they ride by: they pick a fight (rumbleStart)
    if (night) {
      p.rivalScan = (p.rivalScan || 0) - dt;
      if (p.rivalScan <= 0) { p.rivalScan = 0.8; const c = bikerRivalNear(p, L); if (c) { packJeer(p, c); return; } }
    }
    // people on the pavement as they ride by: a shout, a scare, sometimes a bottle
    if (night) p.sayT -= dt;
    if (night && p.sayT <= 0) {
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
    if (BIKERS.packs.filter(q => !q.escort && !q.brawlTaunt).length < bikerWant()) spawnPack(cam.x, cam.y, 700, 1400, false);
  }
  escortTick(dt);
  lotUpdate(dt);
  rumbleUpdate(dt);
  for (let i = BIKERS.packs.length - 1; i >= 0; i--) {
    const p = BIKERS.packs[i], c = p.crew;
    if (c && GANG.crews.includes(c)) packUpdate(p, dt);
    if (p.done) { BIKERS.packs.splice(i, 1); continue; }   // parked at the lot: the crew hangs out there now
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
  for (const v of BLOT.bikes) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); }
  BLOT.bikes.length = 0; BLOT.crew = null; BLOT.side = []; BLOT.mount = null; BLOT.goT = rr(15, 30);
  RUMBLE.list.length = 0; RUMBLE.raid = null; RUMBLE.cd = rr(20, 40); RUMBLE.raidT = rr(150, 300);
  ESCORT.p = null; ESCORT.t = 3; BKB.packs.length = 0; BKB.t = 4;
}

/* ---------------- the Trẻ Trâu bike lot (BIKE_LOT, 1b-land.js) ----------------
   The gang's bikes stand parked in the slots and the gang hangs out under the shed
   when the camera is near. Every so often they set off: each one walks to a bike,
   gets on (a pillion behind some), and the pack rides out onto the avenue (a pack
   like any other). Packs riding near the lot sometimes come home: each bike rides
   into a free slot, the riders get off and hang out at the shed again. */
const BLOT = { on: true, bikes: [], crew: null, mount: null, goT: 20, fillT: 0, hangT: 0, max: LOWEND ? 10 : 18, more: true, side: [], backK: 0.3, outs: 0, ins: 0 };
const lotShed = () => ({ x: (BIKE_LOT.shed.x0 + BIKE_LOT.shed.x1) / 2, y: (BIKE_LOT.shed.y0 + BIKE_LOT.shed.y1) / 2 - 14 });
// the slots with no bike (or anything else) in them
function lotFree() {
  return BIKE_LOT.slots.filter(q => !vehicles.some(v => !v.dead && Math.abs(v.x - q.x) < 11 && Math.abs(v.y - q.y) < 16) && !BIKERS.packs.some(p => p.bikes.some(v => v.park === q)));
}
function lotBike(q) {
  const v = makeVehicle('moto', q.x, q.y, q.a, { role: 'lotbike', sleep: true, color: pick(BIKER_COLS), model: pick(BIKER_MODELS) });
  v.tuned = true; v.keep = true; v.riders = []; v.lotSlot = q; v.bkPop = rr(0.2, 1.5);
  BLOT.bikes.push(v);
  return v;
}
function lotCrewOk(c) { return c && GANG.crews.includes(c) && gangAlive(c.members).length > 0; }
function lotUpdate(dt) {
  // bikes that went (wrecked, taken by the player): off the list; the gang sees who took one
  for (let k = BLOT.bikes.length - 1; k >= 0; k--) {
    const v = BLOT.bikes[k];
    if (vehicles.indexOf(v) < 0 || v.dead || v.biker) { BLOT.bikes.splice(k, 1); continue; }
    if (v.driver === 'player') {
      BLOT.bikes.splice(k, 1); v.lotSlot = null; v.keep = false;
      // one of the gang takes a tuned bike: engine, grip and nitro all done up
      if (G.tt) { v.tune = { eng: 3, grip: 3, nitro: 2 }; applyTune(v); G.ttBikes = (G.ttBikes || 0) + 1; toast('Xe độ của Trẻ Trâu: máy, lốp, nitro đều độ hết cỡ', 2.5); }
      const c = BLOT.crew;
      if (lotCrewOk(c) && !friendlyCrew(c) && dist(v.x, v.y, c.x, c.y) < 450) { const e = gangAlive(c.members)[0]; if (e) say(e, 'bkStole', true); gangProvoke(c); }
    }
  }
  const dc = dist(cam.x, cam.y, BIKE_LOT.cx, BIKE_LOT.cy);
  if (!BLOT.on || dc > 2400) {
    // far off: the parked bikes go (they come back when the camera does)
    if (dc > 2600) for (let k = BLOT.bikes.length - 1; k >= 0; k--) { const v = BLOT.bikes[k]; if (v.driver !== 'ai' && !inView(v.x, v.y, 40)) { const i = vehicles.indexOf(v); if (i >= 0) removeVehicle(i); BLOT.bikes.splice(k, 1); } }
    if (!BLOT.on) BLOT.mount = null;
    return;
  }
  // the rows fill up again (a bike at a time, where nobody is looking; all at once on arrival)
  BLOT.fillT -= dt;
  if (BLOT.fillT <= 0) {
    BLOT.fillT = 2.5;
    const free = BLOT.mount ? [] : lotFree().filter(q => !inView(q.x, q.y, 20));
    // (places are kept for the bikes of the lot's packs that are out: they come home to them)
    let left = lotFree().length - BIKERS.packs.reduce((n, p) => n + (p.lot && p.mode !== 'park' ? p.bikes.length : 0), 0);
    for (const q of free) { if (BLOT.bikes.length >= BLOT.max || left-- <= 0) break; lotBike(q); }
  }
  // the gang under the shed
  const sh = lotShed();
  if (!lotCrewOk(BLOT.crew)) {
    BLOT.crew = null;
    if ((BLOT.hangT -= dt) <= 0 && bikerWant() > 0 && !inView(sh.x, sh.y, 60)) {
      BLOT.hangT = 8;
      const c = spawnCrew(sh.x, sh.y, BIKER_DEF, 4 + Math.floor(Math.random() * 3));
      Object.assign(c, { biker: BLOT, lot: true, moveT: 1e9, home: null });
      for (const e of c.members) { e.capCol = Math.random() < 0.5 ? pick(BIKER_COLS) : undefined; e.noCap = !e.capCol; if (Math.random() < 0.6) allyGive(e, 'bottle'); }
      BLOT.crew = c;
    }
  } else { BLOT.crew.x = sh.x; BLOT.crew.y = sh.y; }
  if (BLOT.mount) { lotMountUpdate(dt); return; }
  // off for a ride: when there is room for another pack round the camera
  BLOT.goT -= dt;
  const c = BLOT.crew;
  lotRaidUpdate(dt);
  if (BLOT.goT <= 0 && lotCrewOk(c) && c.hate <= 0 && !c.war && BLOT.bikes.length >= 2 && BIKERS.packs.filter(q => !q.escort && !q.brawlTaunt).length < bikerWant() && dc < 1800) lotMountStart(c);
  else if (BLOT.goT <= 0) BLOT.goT = 5;
}
// each one picks a bike (the front row first; a back-row bike only with nothing in front of it)
function lotMountStart(c) {
  const men = gangAlive(c.members).filter(e => !e.inCar && e.state === 'hang');
  if (men.length < 2) { BLOT.goT = 10; return; }
  const parked = BLOT.bikes.filter(v => v.driver !== 'ai' && !v.riders.length && dist(v.x, v.y, BIKE_LOT.cx, BIKE_LOT.cy) < 320);
  const front = q => q.y < BIKE_LOT.y0 + 80;
  const ok = parked.filter(v => !v.lotSlot || front(v.lotSlot) || !parked.some(o => o !== v && Math.abs(o.x - v.x) < 12 && o.y < v.y));
  ok.sort((a, b) => (a.y - b.y) || (Math.abs(a.x - BIKE_LOT.cx) - Math.abs(b.x - BIKE_LOT.cx)));
  const nb = Math.min(ok.length, Math.max(2, Math.ceil(men.length * 0.7)), 5);
  if (nb < 2) { BLOT.goT = 10; return; }
  const bikes = ok.slice(0, nb), pairs = [];
  men.forEach((e, k) => { if (k < nb * 2 - 1) { const v = k < nb ? bikes[k] : bikes[k - nb + 1]; pairs.push({ e, v }); e.lotBike = v; } });
  BLOT.mount = { t: 0, bikes, pairs, crew: c };
  BLOT.goT = rr(50, 90);
  say(men[0], 'bkLot', true);
}
function lotMountUpdate(dt) {
  const M = BLOT.mount, c = M.crew;
  M.t += dt;
  const quit = () => { for (const q of M.pairs) q.e.lotBike = null; for (const v of M.bikes) if (v.riders.length) { bikerOff(v, 0); v.sleep = true; } BLOT.mount = null; };
  // a fight (or the crew gone): off the bikes again
  if (!lotCrewOk(c) || c.hate > 0 || c.war || ZG.on || HORDE.on || BRAWL.on) { quit(); return; }
  for (const q of M.pairs) {
    const e = q.e, v = q.v;
    if (e.inCar) continue;
    if (e.gone || e.state === 'down' || vehicles.indexOf(v) < 0 || v.dead || v.driver === 'player') { e.lotBike = null; q.drop = true; continue; }
    // the driver gets on first; a pillion waits beside the bike till then
    const drv = M.pairs.find(o => o.v === v && !o.drop) === q;
    if (dist(e.x, e.y, v.x, v.y) < 16 && (drv || v.riders.length)) {
      e.lotBike = null; bikerMount(e, v);
      if (drv) { v.sleep = false; v.driver = 'ai'; v.ai = null; v.hb = true; v.throttle = 0; v.keep = true; v.role = 'biker'; if (POPS.on) queuePops(v, 2, true, 0.1); }
      if (Math.random() < 0.3) say(e, 'bkMount', true);
    }
  }
  const live = M.pairs.filter(q => !q.drop);
  const ready = live.length && live.every(q => q.e.inCar) || M.t > 25;
  if (!ready) return;
  // too long: whoever is not on yet stays behind (or gets on where nobody sees)
  for (const q of live) if (!q.e.inCar) { q.e.lotBike = null; if (!inView(q.e.x, q.e.y, 30) && (q.v.riders.length || M.pairs.find(o => o.v === q.v) === q)) { bikerMount(q.e, q.v); q.v.driver = 'ai'; q.v.sleep = false; } }
  const bikes = M.bikes.filter(v => v.riders.length && vehicles.indexOf(v) >= 0 && !v.dead);
  BLOT.mount = null;
  if (!bikes.length) { for (const v of M.bikes) v.sleep = true; return; }
  // the walkers who stayed: a crew of their own under the shed
  const stay = c.members.filter(e => !e.inCar && !e.gone);
  if (stay.length) {
    const sh = lotShed(), n = { id: ++GANG.n, def: BIKER_DEF, x: sh.x, y: sh.y, members: stay, hate: 0, warn: 0, look: 0, clash: null, war: null, moveT: 1e9, home: null, biker: BLOT, lot: true };
    c.members = c.members.filter(e => !stay.includes(e)); for (const e of stay) e.crew = n; GANG.crews.push(n); BLOT.crew = n;
  } else BLOT.crew = null;
  lotPack(bikes, c);
}
// the mounted bikes become a pack: the front bike leads straight out onto the avenue, the others one by one behind it
function lotPack(bikes, c) {
  bikes.sort((a, b) => a.y - b.y);
  const p = { id: ++BIKERS.n, bikes, mode: 'cruise', modeT: 0, harassCD: rr(20, 40), copCD: 0, copScan: 0, sayT: rr(2, 4), throwT: rr(2, 4), dest: { x: bikes[0].x, y: AVE_Y, near: 90 }, crew: c, lot: true };
  for (const v of bikes) { v.biker = p; v.lotSlot = null; v.driver = 'ai'; v.role = 'biker'; v.hb = false; v.sleep = false; v.keep = true; v.tuned = true; bikerLooks(v); const i = BLOT.bikes.indexOf(v); if (i >= 0) BLOT.bikes.splice(i, 1); }
  Object.assign(c, { biker: p, lot: false, moveT: 1e9, home: null });
  const L = bikes[0];
  L.ai = bikerAI(p.dest); L.ai.via = [{ x: L.x, y: AVE_Y + 14, near: 18 }];
  bikes.forEach((v, k) => { if (k) { v.ai = bikerAI({ x: v.x, y: v.y, near: 4 }); v.ai.pack = L; v.ai.waitT = k * 0.7; } });
  BIKERS.packs.push(p);
  bikerDest(p); L.ai.via = [{ x: L.x, y: AVE_Y + 14, near: 18 }];
  bikerRev(p, true);
  BLOT.outs++;
  return p;
}
// home: each bike to a free slot (in from the avenue side), slowly
function lotParkStart(p) {
  const riding = p.bikes.filter(v => v.riders.length && v.ai && !v.dead), free = lotFree();
  if (!riding.length || free.length < riding.length) { G.lotParkFail = [riding.length, free.length]; bikerDest(p); return; }
  free.sort((a, b) => (a.y - b.y) || (Math.abs(a.x - p.bikes[0].x) - Math.abs(b.x - p.bikes[0].x)));
  // the back row first (the first bikes in go deepest), so nobody has to squeeze past a parked bike
  const order = free.slice(0, riding.length).sort((a, b) => b.y - a.y);
  riding.forEach((v, k) => {
    const q = order[k]; v.park = q; v.parkT = 0; v.parkMax = 18 + dist(v.x, v.y, q.x, q.y) / 110;   // a bike far behind gets longer
    v.ai = bikerAI({ x: q.x, y: q.y, near: 7 }); v.ai.via = [{ x: q.x, y: BIKE_LOT.y0 + 8, near: 12 }]; v.ai.vmax = 70; v.ai.waitT = k * 0.9;
  });
  p.mode = 'park'; p.modeT = Math.max(...riding.map(v => v.parkMax)) + 14;
  const e = bikerRiders(p)[0]; if (e) say(e, 'bkPark', true);
}
function lotParkUpdate(p, dt) {
  p.modeT -= dt;
  for (const v of p.bikes) {
    if (!v.park || !v.riders.length) continue;
    v.parkT += dt;
    const q = v.park, d = dist(v.x, v.y, q.x, q.y);
    if (v.ai) v.ai.vmax = d < 60 ? 35 : 70;
    if (d < 9 || (v.parkT > v.parkMax && inBikeLot(v.x, v.y, 0)) || v.parkT > v.parkMax + 12) {
      // in: stand it, the riders get off
      const men = v.riders.slice(); bikerOff(v, 0); v.throttle = 0; v.hb = true; v.vx = v.vy = v.vf = v.speed = 0;
      v.biker = null; v.park = null; v.role = 'lotbike'; v.lotSlot = d < 20 ? q : null; v.keep = true; v.sleep = true;
      if (!inBikeLot(v.x, v.y, 0)) { v.keep = false; v.role = 'loose'; } else BLOT.bikes.push(v);
      for (const e of men) e.a = v.a;
    }
  }
  if (p.bikes.some(v => v.park && v.riders.length) && p.modeT > 0) return;
  // all in: the crew joins the gang under the shed
  const c = p.crew, sh = lotShed();
  for (const v of p.bikes) if (v.riders.length) { const men = v.riders.slice(); bikerOff(v, 0); v.biker = null; v.park = null; v.keep = false; v.role = 'loose'; for (const e of men) e.a = v.a; }
  p.bikes = []; p.done = true; BLOT.ins++;
  if (!c) return;
  const B = BLOT.crew;
  if (lotCrewOk(B) && B !== c) {
    for (const e of c.members) if (!e.gone) { e.crew = B; e.slot = B.members.length; B.members.push(e); }
    c.members = []; const i = GANG.crews.indexOf(c); if (i >= 0) GANG.crews.splice(i, 1);
  } else { Object.assign(c, { biker: BLOT, lot: true, x: sh.x, y: sh.y, moveT: 1e9, home: null }); BLOT.crew = c; }
  BLOT.goT = Math.max(BLOT.goT, rr(40, 70));
}

/* ---------------- Trẻ Trâu against the other gangs (the user asked) ----------------
   On the street: a pack riding past a crew of another gang slows down, jeers and throws
   bottles at them, then gets off the bikes and the two crews fight (crew.war, so the
   usual gang fighting does the rest). The side that loses most of its men runs: the
   pack gets back on the bikes and floors it away, a street crew walks off. At the lot:
   now and then another gang drives up to smash the Trẻ Trâu lot (callBackup); the
   gang under the shed fights them. Lose and the raiders smash some of the bikes.
   The player can watch, or join in on either side (hitting a side turns it on the player). */
const RUMBLE = { on: true, list: [], cd: 30, raidT: 200, raid: null, n: 0, raids: 0, won: {}, smashed: 0 };
const rumbleCrew = c => !!(c && c.war && (c.def === BIKER_DEF || c.war.def === BIKER_DEF));
const crewLive = c => c && GANG.crews.includes(c) ? gangAlive(c.members).length : 0;
function bikerRivalNear(p, L) {
  if (!bikerNight() || !RUMBLE.on || RUMBLE.cd > 0 || ZG.on || HORDE.on || BRAWL.on || p.lotBack) return null;
  if (dist(L.x, L.y, cam.x, cam.y) > 1100) return null;   // only where it can be seen
  for (const c of GANG.crews) {
    if (!GANG_DEFS.includes(c.def) || c.war || c.brawl || c.clash || c.bossOf || c.hq || c.atk || c.zg || c.biker || c.hate > 0) continue;
    if (crewLive(c) < 2 || dist(c.mx || c.x, c.my || c.y, L.x, L.y) > 200) continue;
    return c;
  }
  return null;
}
function rumbleStart(a, b, kind) {
  a.war = b; b.war = a; a.moveT = b.moveT = 1e9;
  const r = { a, b, kind, t: 0, n0a: crewLive(a), n0b: crewLive(b) };
  RUMBLE.list.push(r); RUMBLE.n++;
  for (const e of a.members.concat(b.members)) e.thinkT = 0;
  const e = gangAlive(b.members)[0]; if (e) gsay(e, 'gangWar', true);
  if (dist(b.mx || b.x, b.my || b.y, P.x, P.y) < 900) toast(kind === 'lot' ? 'Băng ' + b.def.name + ' đang đánh BÃI XE TRẺ TRÂU!' : 'Băng Trẻ Trâu gây sự với băng ' + b.def.name + '!', 3);
  return r;
}
// the pack slows down beside the crew, jeers and throws bottles; then off the bikes
function packJeer(p, c) {
  rumbleStart(p.crew, c, 'street');
  p.mode = 'jeer'; p.modeT = 2.2; p.throwT = 0.3; p.rival = c;
  const L = p.bikes.find(v => v.riders.length && v.ai); if (L) L.ai.vmax = 60;
  const e = bikerRiders(p)[0]; if (e) say(e, 'bkRival', true);
  bikerRev(p, true);
  RUMBLE.cd = rr(45, 90);
}
function packRumble(p, dt) {
  const c = p.rival, r = RUMBLE.list.find(q => q.a === p.crew);
  if (p.mode === 'jeer') {
    if (!bikerNight()) {
      for (const v of p.bikes) if (v.riders.length) bikerOff(v, 0);
      p.mode = 'regroup'; p.modeT = 30; return;
    }
    p.modeT -= dt; p.throwT -= dt;
    for (const v of p.bikes) if (v.ai && v.riders.length) { v.ai.vmax = 60; if (c) { v.ai.T = { x: c.mx || c.x, y: c.my || c.y, near: 40 }; v.ai.pack = null; v.ai.arrived = false; } }
    if (p.throwT <= 0 && c) {
      p.throwT = rr(0.5, 0.9);
      const men = gangAlive(c.members), riders = bikerRiders(p).filter(e => WEAP[e.weapon] && WEAP[e.weapon].throw);
      const e = riders[Math.floor(Math.random() * riders.length)], t = men[Math.floor(Math.random() * men.length)];
      if (e && t && dist(e.x, e.y, t.x, t.y) < 240) { bikerThrow(e, t.x, t.y, false); if (Math.random() < 0.4) say(e, 'bkRival', true); }
    }
    if (p.modeT <= 0 || !r) {
      // off the bikes, into them
      for (const v of p.bikes) if (v.riders.length) bikerOff(v, 0);
      p.mode = 'rumble'; p.modeT = 0;
      if (c) { p.crew.x = c.mx || c.x; p.crew.y = c.my || c.y; }
    }
    return;
  }
  // the fight is over (rumbleUpdate ends it): back on the bikes
  if (!r) { p.mode = 'regroup'; p.modeT = 30; p.rival = null; }
}
// the crew that lost walks (or rides) off; true if it was a pack
function rumbleRetreat(c, from) {
  const live = gangAlive(c.members);
  if (live[0]) gsay(live[0], 'gangRun', true);
  if (c.biker && c.biker.crew === c && BIKERS.packs.includes(c.biker)) { c.biker.fleeFrom = { x: from.x, y: from.y }; return; }
  if (c === BLOT.crew) { BLOT.crew = null; c.lot = false; }
  if (c.biker === BLOT) c.biker = null;
  const a = Math.atan2((c.my || c.y) - from.y, (c.mx || c.x) - from.x);
  let s = null;
  for (let k = 0; k < 6 && !s; k++) s = gangSpot((c.mx || c.x) + Math.cos(a) * 450, (c.my || c.y) + Math.sin(a) * 450, 0, 140, true);
  if (!s) s = { x: (c.mx || c.x) + Math.cos(a) * 450, y: (c.my || c.y) + Math.sin(a) * 450 };   // no pavement there: walk off that way all the same
  c.x = s.x; c.y = s.y;
  c.moveT = rr(25, 40); c.home = null; c.backup = false;
  for (const e of live) { e.thinkT = 0; e.tgt = null; }
}
function rumbleUpdate(dt) {
  if (RUMBLE.cd > 0) RUMBLE.cd -= dt;
  for (let i = RUMBLE.list.length - 1; i >= 0; i--) {
    const r = RUMBLE.list[i], la = crewLive(r.a), lb = crewLive(r.b);
    r.t += dt;
    const beatA = la <= Math.floor(r.n0a * 0.35), beatB = lb <= Math.floor(r.n0b * 0.35);
    const over = beatA || beatB || r.t > 150 || (r.kind === 'street' && !bikerNight()) || ZG.on || HORDE.on || BRAWL.on || r.a.war !== r.b || r.b.war !== r.a;
    if (!over) continue;
    RUMBLE.list.splice(i, 1);
    r.a.war = null; r.b.war = null;
    if (ZG.on || HORDE.on || BRAWL.on) continue;
    // who won: whoever kept more of its men
    const winA = beatB && !beatA ? true : beatA && !beatB ? false : la / Math.max(1, r.n0a) >= lb / Math.max(1, r.n0b);
    const W = winA ? r.a : r.b, Lc = winA ? r.b : r.a;
    const at = { x: W.mx || W.x, y: W.my || W.y };
    const we = gangAlive(W.members)[0]; if (we) gsay(we, 'gangBeat', true);
    if (crewLive(Lc)) rumbleRetreat(Lc, at);
    RUMBLE.won[winA ? 'tt' : 'rival'] = (RUMBLE.won[winA ? 'tt' : 'rival'] || 0) + 1;
    // the winners: back to what they were doing
    if (W.biker === BLOT) { W.moveT = 1e9; }
    else if (!W.biker) { W.moveT = rr(8, 15); }
    const near = dist(at.x, at.y, P.x, P.y) < 900;
    if (r.kind === 'lot') {
      RUMBLE.raid = null;
      lotHelpReward(r, winA);
      if (winA) { if (near) toast('Trẻ Trâu giữ được bãi xe, băng ' + r.b.def.name + ' bỏ chạy!', 3); }
      else {
        // the raiders smash up the lot: a few bikes wrecked
        let k = 0;
        for (const v of BLOT.bikes.slice()) if (!v.riders.length && k < 3 && Math.random() < 0.7) { damageVehicle(v, v.maxHp * 2, null); k++; }
        RUMBLE.smashed += k;
        W.moveT = 6; W.backup = false;
        if (near) toast('Băng ' + W.def.name + ' đập phá BÃI XE TRẺ TRÂU!', 3);
      }
    } else if (near) toast(winA ? 'Trẻ Trâu thắng, băng ' + r.b.def.name + ' bỏ chạy!' : 'Băng ' + r.b.def.name + ' đánh cho Trẻ Trâu chạy mất dép!', 3);
  }
}
// the player helped Trẻ Trâu keep the lot (hit the raiders, never the gang): money, and from then on the
// gang counts the player as one of its friends (G.ttFriend: friendlyCrew, no more harassing, a lot bike
// may be taken); lost anyway: a third of the money, the friendship all the same
const LOT_HELP_PAY = 8000, LOT_HELP_KILL = 2500, LOT_HELP_MAX = 30000;
function lotHelpReward(r, won) {
  const c = r.b, k = c.helpKills || 0, d = c.helpDmg || 0;
  if ((k < 1 && d < 120) || r.a.hate > 0 || !P.active) return false;
  const full = Math.min(LOT_HELP_MAX, LOT_HELP_PAY + k * LOT_HELP_KILL), cash = won ? full : Math.round(full / 3 / 100) * 100;
  G.money += cash; sfxCash();
  const was = G.ttFriend || G.tt; G.ttFriend = true;
  for (const c2 of GANG.crews) if (c2.def === BIKER_DEF) c2.hate = 0;
  const e = gangAlive(r.a.members)[0]; if (e) say(e, 'bkThanks', true);
  bigMsg(won ? 'GIỮ ĐƯỢC BÃI XE TRẺ TRÂU' : 'BÃI XE BỊ PHÁ', '+' + fmtMoney(cash) + (was ? ' · anh em Trẻ Trâu cảm ơn anh' : ' · từ giờ Trẻ Trâu coi anh là anh em: không gây sự với anh, cho lấy xe ở bãi'), 'good', 3.6);
  G.lotHelps = (G.lotHelps || 0) + 1;
  save();
  return true;
}
// another gang comes for the lot: one or two cars of men drive up to the gate (callBackup), then the fight
function lotRaidUpdate(dt) {
  const R = RUMBLE.raid;
  if (R) {
    // waiting for them to get out of the cars; they never came (cars gone): call it off
    if (!GANG.crews.includes(R.crew) || !lotCrewOk(BLOT.crew)) { RUMBLE.raid = null; return; }
    R.t += dt;
    const out = R.crew.members.filter(e => !e.inCar && !e.gone && e.state !== 'down');
    if (!R.fight && (out.length >= 2 || R.t > 80)) {
      // the rest of the gang runs out of the shed: as many as the raiders, give or take
      const L = BLOT.crew, need = crewLive(R.crew) - crewLive(L) + (Math.random() < 0.5 ? 0 : -1), sh = lotShed();
      for (let k = 0; k < need; k++) {
        const t = spawnCrew(sh.x + rr(-30, 30), sh.y + rr(-6, 6), BIKER_DEF, 1), e = t.members[0];
        t.members.length = 0; GANG.crews.splice(GANG.crews.indexOf(t), 1);
        e.crew = L; e.slot = L.members.length; L.members.push(e); e.capCol = Math.random() < 0.5 ? pick(BIKER_COLS) : undefined; e.noCap = !e.capCol;
      }
      R.fight = rumbleStart(L, R.crew, 'lot');
      const e = gangAlive(BLOT.crew.members)[0]; if (e) say(e, 'bkDefend', true);
    }
    return;
  }
  if (!RUMBLE.on || ZG.on || HORDE.on || BRAWL.on || BLOT.mount) return;
  const c = BLOT.crew; if (!lotCrewOk(c) || c.war || c.hate > 0 || crewLive(c) < 3) return;
  if ((RUMBLE.raidT -= dt) > 0) return;
  RUMBLE.raidT = rr(240, 420);
  lotRaid();
}
function lotRaid(def) {
  def = def || pick(GANG_DEFS);
  const tx = BIKE_LOT.gate.x, ty = AVE_Y + 12;
  // the cars turn up on the avenue east of the lot, out of sight, in the westbound lane
  const spawn = (kind, col) => {
    for (let k = 0; k < 40; k++) {
      const x = BIKE_LOT.cx + rr(500, 1100), y = AVE_Y - (kind === 'moto' ? 18 : 12);
      if (inView(x, y, 90) || solidAt(x, y) || terrainAt(x, y) < -3 || anyVehicleNear(x, y, 50) || [-60, 0, 60].some(dx => terrainAt(x + dx, AVE_Y - 80) < -3 || terrainAt(x + dx, AVE_Y + 80) < -3)) continue;
      return makeVehicle(kind, x, y, Math.PI, { driver: 'ai', role: 'gangcar', color: col });
    }
    return null;
  };
  const c1 = callBackup(def, tx, ty, { spawn, force: true }); if (!c1) return null;
  const c2 = callBackup(def, tx, ty, { spawn, force: true });
  if (c2) {
    for (const e of c2.members) { e.crew = c1; e.slot = c1.members.length; c1.members.push(e); }
    for (const v of TURF.cars) if (v.backup === c2) v.backup = c1;
    c2.members = []; const i = GANG.crews.indexOf(c2); if (i >= 0) GANG.crews.splice(i, 1);
  }
  Object.assign(c1, { lotRaid: true, x: BIKE_LOT.cx, y: BIKE_LOT.cy });
  RUMBLE.raid = { crew: c1, t: 0, fight: null }; RUMBLE.raids++;
  if (dist(P.x, P.y, BIKE_LOT.cx, BIKE_LOT.cy) < 1600) toast('Băng ' + def.name + ' đang kéo xe tới đánh BÃI XE TRẺ TRÂU!', 3.5);
  return c1;
}

/* ---------- the player in Trẻ Trâu (G.tt): the shed is the gang's HQ, a pack of đàn em rides along ---------- */
// the shed at the bike lot works as Trẻ Trâu's HQ (hqNear / openHQ in 6f-hq.js: join, heal, ammo, more bikes)
const TT_HQ = { def: BIKER_DEF, idx: 'tt', tt: true, r: 75, get x() { return lotShed().x; }, get y() { return lotShed().y; } };
// the escort: a pack (p.escort) of ESCORT.n bikes that follows the player's car or bike, gets off to fight
// beside the player on foot, and back on when the player drives off (respawns near the player if lost)
const ESCORT = { p: null, n: 2, max: 4, t: 3, on: true, spawns: 0 };
const escortWanted = () => G.tt && ESCORT.on && P.active && !G.over && !ZG.on && !HORDE.on && !BRAWL.on && G.state !== 'title';
function escortDismiss() {
  const p = ESCORT.p; ESCORT.p = null;
  if (!p || !BIKERS.packs.includes(p)) return;
  p.escort = false; p.crew.escort = false;
  // off they go on their own: back on the bikes, then cruising
  p.mode = 'regroup'; p.modeT = 20;
}
function escortTick(dt) {
  if (ESCORT.p && (!BIKERS.packs.includes(ESCORT.p) || !ESCORT.p.escort)) { ESCORT.p = null; ESCORT.t = Math.max(ESCORT.t, 20); }
  if (!escortWanted()) { if (ESCORT.p) escortDismiss(); return; }
  if (ESCORT.p || (ESCORT.t -= dt) > 0) return;
  ESCORT.t = 6;
  BIKERS.anyTime = true; const p = spawnPack(P.x, P.y, 300, 800, false, ESCORT.n); BIKERS.anyTime = false;
  if (!p) return;
  p.escort = true; p.crew.escort = true; p.mode = 'escort'; p.escT = { x: P.x, y: P.y, near: 24 };
  for (const e of p.crew.members) if (WEAP[e.weapon] && WEAP[e.weapon].throw) e.ammo.bottle = Math.max(e.ammo.bottle || 0, 12);
  const L = p.bikes[0]; L.ai = bikerAI(p.escT);
  ESCORT.p = p; ESCORT.spawns++;
  toast('Tốp đàn em Trẻ Trâu đang chạy tới', 2);
}
// someone the escort goes for: a gang after the player, zombies, the police when the player is wanted
function escortFoe(x, y, r) {
  let best = null, bd = r;
  const look = e => { const d = dist(e.x, e.y, x, y); if (d < bd) { bd = d; best = e; } };
  for (const g of gangers) if (g.state !== 'down' && !g.gone && !g.inCar && g.crew && g.crew.hate > 0 && !friendlyCrew(g.crew)) look(g);
  for (const z of zombies) if (z.state !== 'dead') look(z);
  if (G.stars > 0) for (const o of cops) if (o.state !== 'down') look(o);
  return best;
}
// one escort pack, each frame (from packUpdate)
function escortPack(p, dt, L, riding) {
  const crew = p.crew, onFoot = !P.car && P.downT <= 0;
  const walkers = crew.members.filter(e => !e.inCar && !e.gone && e.state !== 'down' && e.state !== 'run' && e.state !== 'surrender');
  if (p.mode === 'escortFoot') {
    // beside the player on foot: the crew's ring sits just behind the player, they fight what comes
    const bx = P.x - Math.cos(P.a) * 34, by = P.y - Math.sin(P.a) * 34;
    crew.x = Math.round(bx / 8) * 8; crew.y = Math.round(by / 8) * 8; crew.moveT = 1e9;
    // the player drove off (or walked far away): back to the bikes
    const far = walkers.length && walkers.every(e => dist(e.x, e.y, P.x, P.y) > 420);
    if (P.car || far || !walkers.length) { p.mode = 'escortMount'; p.modeT = 18; }
    return;
  }
  if (p.mode === 'escortMount') {
    p.modeT -= dt;
    const free = p.bikes.filter(v => !v.dead && !v.upside && v.driver !== 'player' && v.riders.length < 2 && vehicles.includes(v));
    for (const e of walkers) {
      let b = e.bike && free.includes(e.bike) ? e.bike : null, bd = b ? dist(e.x, e.y, b.x, b.y) : 1e9;
      if (!b) for (const v of free) { const d = dist(e.x, e.y, v.x, v.y); if (d < bd) { bd = d; b = v; } }
      if (!b) continue;
      if (bd < 18) { bikerMount(e, b); continue; }
      if (e.state === 'hang') navigate(e, b.x, b.y, e.spd * 1.1, dt);
    }
    const left = crew.members.filter(e => !e.inCar && !e.gone && e.state !== 'down');
    if (!left.length || p.modeT <= 0) {
      for (const e of left) { if (!inView(e.x, e.y, 40)) e.gone = true; }
      for (const v of p.bikes) if (!v.riders.length && !v.dead) { v.biker = null; v.keep = false; v.role = 'loose'; v.driver = null; }
      p.bikes = p.bikes.filter(v => v.riders.length);
      if (!p.bikes.length) { escortDismiss(); return; }
      const live = p.bikes.filter(v => !v.dead);
      for (const v of live) { v.driver = 'ai'; v.hb = false; v.sleep = false; v.role = 'biker'; }
      live[0].ai = bikerAI(p.escT);
      live.forEach((v, k) => { if (k) { v.ai = bikerAI({ x: v.x, y: v.y, near: 4 }); v.ai.pack = live[0]; } });
      p.trail = null; p.trailL = null; p.mode = 'escort';
    }
    return;
  }
  // riding behind the player
  if (!L) { p.mode = 'escortMount'; p.modeT = 18; return; }
  const pv = P.car, tg = pv || P;
  const d = dist(L.x, L.y, tg.x, tg.y);
  // the player on foot close by and not running off: everyone off the bikes
  if (onFoot && d < 170 && Math.hypot(P.vx, P.vy) < 45) {
    for (const v of riding) bikerOff(v, 0);
    for (const e of crew.members) e.thinkT = 0;
    p.mode = 'escortFoot'; const e = walkers[0] || crew.members[0]; if (e) say(e, 'bkFoot', true);
    return;
  }
  const T = p.escT, back = pv ? pv.d.L / 2 + 34 : 40, a = pv ? pv.a : Math.atan2(L.y - P.y, L.x - P.x) + Math.PI;
  let tx = tg.x - Math.cos(a) * back, ty = tg.y - Math.sin(a) * back;
  if (solidAt(tx, ty)) { tx = tg.x; ty = tg.y; }
  T.x = tx; T.y = ty; T.near = pv ? 16 : 40;
  L.ai.T = T; L.ai.pack = null; L.ai.arrived = false;
  const ps = pv ? Math.abs(pv.vf || pv.speed || 0) : 0;
  L.ai.vmax = d > 320 ? 0 : Math.max(1, Math.min(L.d.max * 0.97, ps + (d - 50) * 1.6));
  // lost far behind where nobody sees: they turn up again near the player
  p.lostT = d > 1600 && riding.every(v => !inView(v.x, v.y, 80)) ? (p.lostT || 0) + dt : 0;
  if (p.lostT > 4) { for (const v of p.bikes) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); } for (const e of crew.members) e.gone = true; p.bikes.length = 0; ESCORT.p = null; ESCORT.t = 1; return; }
  // bottles from the saddle at whoever is after the player
  for (const v of riding) for (const e of v.riders) {
    if (e.fireCD > 0 || !WEAP[e.weapon] || !WEAP[e.weapon].throw) continue;
    const f = escortFoe(v.x, v.y, 230);
    if (f && hasLOS(v.x, v.y, f.x, f.y)) { e.fireCD = rr(1.4, 2.4); bikerThrow(e, f.x, f.y, false, 'mate'); G.escortThrows = (G.escortThrows || 0) + 1; }
  }
}

/* ---------------- Trẻ Trâu round the big war (the user asked) ----------------
   Trẻ Trâu never take a side in the war in the disputed ground (6i-brawl.js). While it is on and the
   camera is near, a pack or two (BKB) ride round and round the yard just outside its edges (bkRing),
   pipes popping, jeering (bkBrawl) and lobbing bottles at the war's people near the edge (crew
   brawlTaunt). Only someone who hits them gets a fight: hurtAlly reports who hit whom (HITBY in
   6b-allies.js → bkHitHook). A rider hit by a war NPC: the riders of that bike get off and go for that
   one NPC only (e.bkRev: gangFoes gives nothing else), then back on the bike (or, the bike gone, off
   out of sight). A war NPC hit by a Trẻ Trâu bottle or blow shoots back at that rider for a while
   (e.bkAnnoy, bkAnnoyFoe in brawlFoesForGang / brawlFoesForAlly). Stray shots and blows land both
   ways (gangRayTargets, gangMelee). The player hitting them: a pack like any other (gangProvoke). */
const BKB = { packs: [], t: 4, ring: null, n: 0, max: () => (LOWEND ? 1 : 2) };
// the loop round the yard: just outside its edges (closer on the river side), clockwise, every ~230
function bkRing() {
  if (BKB.ring) return BKB.ring;
  const A = ARENA, x0 = A.x0 - 50, y0 = A.y0 - 50, x1 = A.x1 + 26, y1 = A.y1 + 50, out = [];
  const side = (ax, ay, bx, by) => { const n = Math.max(1, Math.round(dist(ax, ay, bx, by) / 230)); for (let k = 0; k < n; k++) out.push({ x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n }); };
  side(x0, y0, x1, y0); side(x1, y0, x1, y1); side(x1, y1, x0, y1); side(x0, y1, x0, y0);
  return (BKB.ring = out.filter(q => !solidAt(q.x, q.y) && !circAt(q.x, q.y, 10)));
}
function bkBrawlTick(dt) {
  BKB.packs = BKB.packs.filter(p => p.brawlTaunt && BIKERS.packs.includes(p));
  if (!BIKERS.on || !BRAWL.on || BRAWL.t < 12 || dist(cam.x, cam.y, ARENA.cx, ARENA.cy) > 2600) return;
  BKB.t -= dt; if (BKB.t > 0) return;
  BKB.t = rr(8, 14);
  if (BKB.packs.length >= BKB.max()) return;
  // on the roads by the dirt roads (a short ride to the yard), else anywhere round it on this side
  // of the river (from across it the way in is long, through the north gate)
  const R0 = Math.random() < 0.5 ? [ARENA.roadS.x, CAUSE[1]] : [ARENA.roadN.x, AVE_Y];
  let p = null;
  for (let k = 0; k < 4 && !p; k++) {
    BIKERS.anyTime = true; p = spawnPack(R0[0], R0[1], 250, 1000, false, 0, true) || spawnPack(ARENA.cx, ARENA.cy, 1050, 1900, false, 0, true); BIKERS.anyTime = false;
    // (no further than 2000 from the camera: a pack further off is cleared away at once)
    if (p && dist(p.bikes[0].x, p.bikes[0].y, cam.x, cam.y) > 2000) { bkDropPack(p); p = null; }
  }
  if (!p) { BKB.t = 1; return; }   // no spot this time (all in view or taken): soon again
  p.brawlTaunt = true; p.crew.brawlTaunt = true; p.mode = 'btaunt'; p.ringK = undefined; p.ringDir = Math.random() < 0.5 ? 1 : -1; p.revT = rr(1, 3);
  BKB.packs.push(p); BKB.n++;
}
function bkDropPack(p) {
  for (const v of p.bikes) { const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); }
  const c = p.crew; if (c) { for (const e of c.members) e.gone = true; const i = GANG.crews.indexOf(c); if (i >= 0) GANG.crews.splice(i, 1); }
  const i = BIKERS.packs.indexOf(p); if (i >= 0) BIKERS.packs.splice(i, 1);
}
function bkTauntPack(p, dt, L, riding) {
  const crew = p.crew;
  // riders hit on the bike: that bike pulls up, its riders get off and go for whoever hit them
  for (const v of riding) {
    const hit = v.riders.find(e => e.bkRev); if (!hit) continue;
    const t = hit.bkRev; bikerOff(v, 0);
    for (const e of crew.members) if (e.bike === v || dist(e.x, e.y, v.x, v.y) < 20) { e.bkRev = e.bkRev || t; e.thinkT = 0; }
    say(hit, 'bkHit', true); G.bkRevenge = (G.bkRevenge || 0) + 1;
  }
  riding = riding.filter(v => v.riders.length && v.ai);
  if (L && !riding.includes(L)) L = riding[0];
  // the crew's centre goes with the pack (a crew far from its centre and the camera is cleared away)
  { const c0 = L || crew.members.find(e => !e.gone && e.state !== 'down'); if (c0) { crew.x = c0.x; crew.y = c0.y; crew.moveT = 1e9; } }
  // on foot: fighting the one who hit them (gangFoes); once that is over, back on a bike
  const free = p.bikes.filter(v => !v.dead && !v.upside && v.driver !== 'player' && v.riders.length < 2 && vehicles.includes(v));
  for (const e of crew.members) {
    if (e.inCar || e.gone || e.state === 'down' || e.bkRev) continue;
    let b = e.bike && free.includes(e.bike) ? e.bike : null, bd = b ? dist(e.x, e.y, b.x, b.y) : 1e9;
    if (!b) for (const v of free) { const d = dist(e.x, e.y, v.x, v.y); if (d < bd) { bd = d; b = v; } }
    if (!b) { if (!inView(e.x, e.y, 40)) e.gone = true; else if (e.state === 'hang') navigate(e, e.x + (e.x - ARENA.cx), e.y + (e.y - ARENA.cy), e.spd, dt); continue; }
    if (bd < 18) {
      bikerMount(e, b); e.lotBike = null;
      // a bike that stood still: back on the move, behind the leader
      if (b.driver !== 'ai') { b.driver = 'ai'; b.hb = false; b.sleep = false; b.role = 'biker'; b.ai = bikerAI({ x: b.x, y: b.y, near: 4 }); const lead = riding.find(v => v !== b); if (lead) b.ai.pack = lead; }
      continue;
    }
    e.lotBike = b;   // (gangMove walks a 'hang' member to e.lotBike)
  }
  if (!L) {
    // nobody leading: the first bike with riders takes the loop
    const nl = p.bikes.find(v => v.riders.length && v.ai); if (nl) { nl.ai.pack = null; for (const v of p.bikes) if (v !== nl && v.ai) v.ai.pack = nl; }
    return;
  }
  // the leader rides the loop round the yard, the others in its tracks
  const R = bkRing(); if (!R.length) return;
  if (p.ringK === undefined) { let bk = 0, bd = 1e18; R.forEach((q, k) => { const d = dist2(q.x, q.y, L.x, L.y); if (d < bd) { bd = d; bk = k; } }); p.ringK = bk; }
  let T = R[p.ringK];
  // no headway towards the point for 6 seconds (blocked, circling): on to the next one
  const dT = dist(L.x, L.y, T.x, T.y);
  if (!(p.bestD < dT + 25)) { p.bestD = dT; p.slowT = 0; } else p.slowT = (p.slowT || 0) + dt;
  if (dT < 75 || p.slowT > 6) { p.bestD = Infinity; p.ringK = (p.ringK + p.ringDir + R.length) % R.length; T = R[p.ringK]; p.slowT = 0; if (L.ai) L.ai.cpts = null; }
  const tt = p.ringT || (p.ringT = { x: T.x, y: T.y, near: 40 }); tt.x = T.x; tt.y = T.y;
  // pushed or turned into the yard: out over the nearest edge first, the war is not theirs
  if (inArena(L.x, L.y, -6)) {
    const A = ARENA, e = [[L.x - A.x0, A.x0 - 50, L.y], [A.x1 - L.x, A.x1 + 26, L.y], [L.y - A.y0, L.x, A.y0 - 50], [A.y1 - L.y, L.x, A.y1 + 50]].sort((q, w) => q[0] - w[0])[0];
    tt.x = e[1]; tt.y = e[2]; if (!p.inYard && L.ai) L.ai.cpts = null; p.inYard = true;
  } else p.inYard = false;
  L.ai.T = tt; L.ai.pack = null; L.ai.arrived = false; L.ai.vmax = L.d.max * 0.5;
  for (const v of riding) if (v !== L && v.ai && !v.ai.pack) v.ai.pack = L;
  // pipes, jeers and bottles at the war's people near the edge
  p.revT -= dt; if (p.revT <= 0) { p.revT = rr(3, 7); bikerRev(p, Math.random() < 0.4); }
  p.sayT -= dt;
  if (p.sayT <= 0) { p.sayT = rr(3, 6); const v = riding[Math.floor(Math.random() * riding.length)], e = v && v.riders[0]; if (e) say(e, 'bkBrawl', true); }
  for (const v of riding) for (const e of v.riders) {
    if (e.fireCD > 0) continue;
    e.fireCD = rr(0.6, 1.2);
    let t = null, td = 250;
    // (at the war in the yard: not at a van of fresh men still on the road)
    const look = list => { for (const g of list) { if (g.state === 'down' || g.gone || g.inCar || !inArena(g.x, g.y, 120)) continue; const d = dist(g.x, g.y, v.x, v.y); if (d < td) { td = d; t = g; } } };
    for (const c of BRAWL.crews) look(c.members);
    look(brawlTroops());
    if (!t || !hasLOS(v.x, v.y, t.x, t.y)) continue;
    e.fireCD = rr(2.4, 4.4);
    HITBY = e; bikerThrow(e, t.x, t.y, Math.random() < 0.45, 'gang'); HITBY = null;
    G.bkBrawlThrows = (G.bkBrawlThrows || 0) + 1;
  }
}
// who hit whom (from hurtAlly): a Trẻ Trâu rider by the war hit by a war NPC, or the other way round
function bkHitHook(e, by) {
  if (!BRAWL.on || by === P) return;
  const ec = e.crew, bc = by.crew;
  if (ec && ec.brawlTaunt) { if (bc !== ec && !e.bkRev && by.state !== 'down' && inArena(by.x, by.y, 350)) { e.bkRev = by; e.thinkT = 0; } }
  else if (bc && bc.brawlTaunt) { e.bkAnnoy = by; e.bkAnnoyT = G.t + 25; e.thinkT = 0; }
}
// a war NPC hit by a Trẻ Trâu: that rider is a target too, for a while
function bkAnnoyFoe(e, out) {
  const t = e.bkAnnoy; if (!t) return;
  if (G.t > e.bkAnnoyT || t.state === 'down' || t.gone || !t.crew || !t.crew.brawlTaunt || dist(t.x, t.y, e.x, e.y) > 500) { e.bkAnnoy = null; return; }
  out.push(t);
}

/* ---------- showing off: wheelies and weaving (the user asked) ---------- */
// now and then, on a straight at speed and near the camera, a bike pulls up on its back wheel
// (v.whlT, drawn by v.wh in 3c-dyn.js) or weaves across the lane (v.weaveT: aiUpdate rocks the bars)
const STUNT_MODES = { cruise: 1, harass: 1, btaunt: 1, jeer: 1, escort: 1, taunt: 1 };
function bikerStunts(p, dt) {
  const calm = !!STUNT_MODES[p.mode];
  for (const v of p.bikes) {
    if (!v.riders.length || !v.ai || v.dead || v.driver !== 'ai') { v.whlT = v.weaveT = 0; v.wh = Math.max(0, (v.wh || 0) - dt * 4); continue; }
    const sp = Math.abs(v.vf || 0);
    v.stuntCD = (v.stuntCD === undefined ? rr(2, 9) : v.stuntCD) - dt;
    if (calm && v.stuntCD <= 0 && !(v.whlT > 0) && !(v.weaveT > 0) && sp > 90 && Math.abs(v.steer || 0) < 0.25 && dist(v.x, v.y, cam.x, cam.y) < 800) {
      v.stuntCD = rr(3, 8);
      if (Math.random() < 0.75) { v.whlT = rr(1.4, 2.8); G.bkWheelies = (G.bkWheelies || 0) + 1; bikerRev(p, false); }
      else { v.weaveT = rr(2.5, 4.5); v.weaveP = rr(0, TAU); G.bkWeaves = (G.bkWeaves || 0) + 1; }
      if (Math.random() < 0.6) say(v.riders[0], 'bkWheelie', true);
    }
    if (v.whlT > 0) { v.whlT -= dt; if (sp < 55 || Math.abs(v.steer || 0) > 0.55 || !calm) v.whlT = 0; }
    if (v.weaveT > 0) { v.weaveT -= dt; if (sp < 50 || !calm) v.weaveT = 0; }
    const tg = v.whlT > 0 ? 1 : 0; v.wh = (v.wh || 0) + (tg - (v.wh || 0)) * Math.min(1, dt * (tg ? 3 : 6));
  }
}
