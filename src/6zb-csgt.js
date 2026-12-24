/* =====================================================================
   6zb-csgt.js: traffic police ("bồ câu": white police motorbikes) who now and then chase a
   Trẻ Trâu pack that is out cruising (user request). Two bikes, siren and lights on, ride at the
   nearest bike of the pack; a pack bike that slows down beside them is pulled over: it stops,
   its riders put their hands up, and a while later bike and riders are gone (taken away).
   ===================================================================== */
const CSGT_LOOK = { shirt: '#d2bd5e', pants: '#3e4a2e', skin: '#c99a72', hair: '#111', hat: false };
const CSGT = { on: true, units: [], held: [], gone: [], t: 50, n: 0, busts: 0, force: false };
Object.assign(SAY, {
  bkCsgt: ['Bồ câu kìa anh em!', 'CSGT! Té thôi!', 'Chạy! Không có giấy tờ!', 'Bám đuôi tao, cắt đuôi nó!', 'Rẽ vào ngõ!'],
  bkBust: ['Em xin lỗi anh!', 'Em không dám nữa!', 'Tha cho em lần này!', 'Em đi chơi tí thôi mà!'],
});
const CSGT_SAY = ['Dừng xe! Dừng xe!', 'Tấp vào lề!', 'Kiểm tra giấy tờ!', 'Đứng lại!', 'Xe kia dừng lại!'];
const csgtLive = v => vehicles.includes(v) && !v.dead && v.driver === 'ai';
// a pack worth chasing: out on the road (not the player's escort, not the big fight's, not parking or fighting)
function csgtPack() {
  let best = null, bd = 1600;
  for (const p of BIKERS.packs) {
    if (p.escort || p.brawlTaunt || p.done || p.csgt || !['cruise', 'harass', 'flee', 'taunt'].includes(p.mode)) continue;
    const L = p.bikes.find(b => b.riders.length); if (!L) continue;
    const d = dist(L.x, L.y, cam.x, cam.y); if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function csgtSpawn(p) {
  const L = p.bikes.find(b => b.riders.length); if (!L) return false;
  const bikes = [];
  for (let k = 0; k < 2; k++) {
    let v = null;
    for (let t = 0; t < 3 && !v; t++) v = spawnTraffic(L.x, L.y, 320 + k * 50, 700 + t * 300, false, { type: 'moto', role: 'csgt', color: '#eef1f4' });
    if (!v && bikes.length) {   // the second one rides right behind the first
      const f = bikes[0]; v = makeVehicle('moto', f.x - Math.cos(f.a) * 40, f.y - Math.sin(f.a) * 40, f.a, { driver: 'ai', role: 'csgt', color: '#eef1f4' });
      v.vx = f.vx; v.vy = f.vy; v.vf = f.vf; v.speed = f.speed;
    }
    if (!v) break;
    bikes.push(csgtMake(v, L));
  }
  if (!bikes.length) return false;
  const u = { p, bikes, t: rr(40, 60) };
  p.csgt = u; CSGT.units.push(u); CSGT.n++;
  toast('Cảnh sát giao thông đang đuổi bắt Trẻ Trâu!');
  return true;
}
// a traffic police bike: white, blue stripe, rider in the yellow uniform and white helmet
function csgtMake(v, L) {
  v.model = 'moto_cs'; v.color = '#eef1f4'; v._dl = null; v.keep = true; v.siren = true; v.csgt = true; v.passenger = null;
  v.rider = { look: Object.assign({}, CSGT_LOOK, { skin: pick(SKINS) }), helmet: '#f4f5f7' };
  v.tune = { eng: 3, grip: 3 }; applyTune(v);
  v.ai = bikerAI({ x: L.x, y: L.y, near: 20 }); v.csT = 0; v.farT = 0; v.sayT = rr(1, 3); v.say = '';
  return v;
}
// fallen far behind out of sight: comes back on a road closer to the pack
function csgtHop(u, v, L) {
  const n = spawnTraffic(L.x, L.y, 300, 650, false, { type: 'moto', role: 'csgt', color: '#eef1f4' }); if (!n) return;
  csgtMake(n, L); u.bikes[u.bikes.indexOf(v)] = n;
  const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k);
}
// pulled over: the bike stops, hands up (the hands pose of 6za-carshot.js), the pack rides on without it
function csgtCatch(u, cv, b) {
  const p = u.p;
  b.csCaught = true; b.shot = { k: 'hands', t: 0, hold: 1e9, act: 'hands', emo: 'scared', say: pick(SAY.bkBust), sayT: 3 }; voxEnt(b, b.shot.say, 'Y');
  p.bikes = p.bikes.filter(x => x !== b); b.biker = null;
  if (p.bikes.length) bikerGo(p);
  cv.hold = b; cv.say = pick(CSGT_SAY); cv.sayT = 2.5; cv.vFem = false; voxEnt(cv, cv.say, 'C');
  CSGT.held.push({ v: b, cop: cv, t: 0 }); CSGT.busts++;
}
function csgtEnd(u) {
  if (u.p) u.p.csgt = null;
  for (const v of u.bikes) if (vehicles.includes(v) && v !== P.car) { v.siren = false; v.hold = null; if (csgtLive(v)) v.ai = bikerAI(randomNodeFar(v)); CSGT.gone.push(v); }
}
// somewhere to ride off to, 900-1600 away
function randomNodeFar(v) {
  for (let k = 0; k < 30; k++) { const n = nodes[Math.floor(Math.random() * nodes.length)]; const d = dist(n.x, n.y, v.x, v.y); if (n.nb.length && d > 900 && d < 1600) return { x: n.x, y: n.y, near: 40 }; }
  return { x: v.x + Math.cos(v.a) * 1200, y: v.y + Math.sin(v.a) * 1200, near: 40 };
}
function csgtUpdate(dt) {
  if (!CSGT.on) return;
  CSGT.t -= dt;
  if ((CSGT.t <= 0 || CSGT.force) && !CSGT.units.length && !ZG.on && !HORDE.on && !BRAWL.on && G.stars === 0) {
    CSGT.t = rr(80, 150); const p = csgtPack();
    if (p && csgtSpawn(p)) CSGT.force = false;
  }
  for (let i = CSGT.units.length - 1; i >= 0; i--) {
    const u = CSGT.units[i], p = u.p; u.t -= dt;
    for (const v of u.bikes) if (!csgtLive(v) && vehicles.includes(v) && v !== P.car && !CSGT.gone.includes(v)) { v.siren = false; CSGT.gone.push(v); }
    u.bikes = u.bikes.filter(csgtLive);
    const left = BIKERS.packs.includes(p) ? p.bikes.filter(b => b.riders.length && csgtLive(b)) : [];
    // (they may come out up to 1300 away: until they have been close once, further off is not yet lost)
    const seen = left.filter(b => u.bikes.some(v => dist(v.x, v.y, b.x, b.y) < (u.met ? 1100 : 1700))); u.lostT = seen.length ? 0 : (u.lostT || 0) + dt;
    if (!u.met && left.some(b => u.bikes.some(v => dist(v.x, v.y, b.x, b.y) < 900))) u.met = true;
    const near = seen.length || u.lostT > 5 ? seen : left;   // out of reach for a moment only: keep after them
    if (u.t <= 0 || !u.bikes.length || !near.length || G.stars > 0 || ZG.on || HORDE.on || BRAWL.on) { csgtEnd(u); CSGT.units.splice(i, 1); continue; }
    for (const v of u.bikes) {
      v.siren = true; v.sayT -= dt;
      if (v.hold && csgtLive(v.hold) && CSGT.held.some(h => h.v === v.hold)) {   // writing the ticket: stop beside the bike
        v.ai.T.x = v.hold.x - Math.cos(v.hold.a) * 22; v.ai.T.y = v.hold.y - Math.sin(v.hold.a) * 22; v.ai.T.near = 12; v.ai.arrived = false; continue;
      }
      v.hold = null;
      let tg = null, td = 1e9; for (const b of near) { const d = dist(b.x, b.y, v.x, v.y); if (d < td) { td = d; tg = b; } }
      v.farT = td > 700 && !inView(v.x, v.y, 60) ? v.farT + dt : 0;
      if (v.farT > 3) { csgtHop(u, v, tg); continue; }
      v.ai.T.x = tg.x + Math.cos(tg.a) * 20; v.ai.T.y = tg.y + Math.sin(tg.a) * 20; v.ai.T.near = 6; v.ai.arrived = false;
      if (td < 260 && v.sayT <= 0) { v.say = pick(CSGT_SAY); v.sayT = rr(3, 5); v.vFem = false; voxEnt(v, v.say, 'C'); }
      // pulled over: right behind or beside a bike for a moment (sooner when it is slow)
      if (td < 52) { v.csT += dt * (Math.abs(tg.vf || 0) < 80 ? 1 : 0.45); if (v.csT > 1.1) { v.csT = 0; csgtCatch(u, v, tg); } } else v.csT = Math.max(0, v.csT - dt);
    }
    // the pack sees them coming: jeer, then floor it away
    const L = p.bikes.find(b => b.riders.length);
    if (L && (p.mode === 'cruise' || p.mode === 'harass') && u.bikes.some(v => dist(v.x, v.y, L.x, L.y) < 520)) {
      p.mode = 'taunt'; p.modeT = 1.4; p.cop = u.bikes[0]; p.sayT = 0;
      const e = bikerRiders(p)[0]; if (e) say(e, 'bkCsgt', true);
    }
  }
  // pulled-over bikes: a police car comes, the riders are led to it and driven off (6zza-duadem.js); the bike goes later, out of sight
  for (let i = CSGT.held.length - 1; i >= 0; i--) {
    const h = CSGT.held[i], v = h.v; h.t += dt;
    if (h.t > 3 && v.shot) v.shot.say = '';
    if (h.t > 3.5 && !h.job && vehicles.includes(v) && v !== P.car && !v.dead && dist(v.x, v.y, cam.x, cam.y) < 1200 && ARR.jobs.length < 4) {
      const L = (v.riders || []).filter(e => e.inCar === v && e.state !== 'down').map(e => e.look); for (const e of v.riders || []) e.gone = true; v.riders = [];
      h.job = true; ddPull(v, L.length ? L : null); v.keep = true; h.J = v.pulled;
    }
    const far = dist(v.x, v.y, cam.x, cam.y) > 1500, out = !inView(v.x, v.y, 60);
    if (!vehicles.includes(v) || h.t > 9 && far || h.job && (!h.J || h.J.done) && out || h.t > 130 && out) {
      for (const e of v.riders || []) e.gone = true;
      const k = vehicles.indexOf(v); if (k >= 0 && v !== P.car) removeVehicle(k);
      if (h.cop) h.cop.hold = null;
      CSGT.held.splice(i, 1);
    }
  }
  // done: off out of sight
  for (let i = CSGT.gone.length - 1; i >= 0; i--) {
    const v = CSGT.gone[i];
    if (!vehicles.includes(v) || v === P.car) { CSGT.gone.splice(i, 1); continue; }
    if (dist(v.x, v.y, cam.x, cam.y) > 800 && (!inView(v.x, v.y, 60) || dist(v.x, v.y, cam.x, cam.y) > 2000)) { removeVehicle(vehicles.indexOf(v)); CSGT.gone.splice(i, 1); }
  }
}
function clearCsgt() {
  for (const v of [...CSGT.units.flatMap(u => u.bikes), ...CSGT.gone, ...CSGT.held.map(h => h.v)]) { const k = vehicles.indexOf(v); if (k >= 0 && v !== P.car) removeVehicle(k); }
  for (const u of CSGT.units) if (u.p) u.p.csgt = null;
  CSGT.units.length = CSGT.held.length = CSGT.gone.length = 0; CSGT.t = rr(40, 80);
}
/* ---------- drawing: flashing lights, what they shout ---------- */
function drawCsgt3(aq, ba, night) {
  for (const v of vehicles) {
    if (!v.csgt || !v.siren || v.wreck || !inView(v.x, v.y, 40)) continue;
    const ph = Math.floor(G.t * 7 + v.flash) % 2, c = ph ? [1, 0.18, 0.22] : [0.25, 0.45, 1];
    qPush(aq, v.x, 0.7, v.y, 0, 110, 110, ...atCell(AT.soft), c[0], c[1], c[2], 0.3 + night * 0.45);
    qPush(ba, v.x - Math.cos(v.a) * 9, 14, v.y - Math.sin(v.a) * 9, 8, ...atCell(AT.soft), 0, 1, c[0], c[1], c[2], 0.9);
  }
}
function drawCsgtTags(c) {
  for (const v of vehicles) {
    if (!v.csgt || !(v.sayT > 0) || !v.say || !inView(v.x, v.y, 30)) continue;
    const q = project(v.x, 26, v.y, _pp); if (!q || q.w > 900) continue;
    c.globalAlpha = Math.min(1, v.sayT * 2); tagPill(v.say, q.x, q.y - 10, '#9fd0ff', true); c.globalAlpha = 1;
  }
}
