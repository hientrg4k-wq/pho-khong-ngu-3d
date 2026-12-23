/* ============ the arrest, and the night race the police break up ============
   (người dùng yêu cầu: đua xe đêm bị bắt; NPC bị bắt được dẫn lên ô tô công an, xe đi khuất thì biến mất)
   ARR: a police car comes for people who gave up. Two officers get out, walk each of them to the back
   door, everybody gets in, the car drives off with the siren and is gone once out of sight. Used by the
   night race and by the traffic police (6zb-csgt.js: a pulled-over Trẻ Trâu bike).
   DD: at night a stretch of street fills with a crowd, four racers and a bookie. The player can bet (G at a
   racer) or race (stop a vehicle on the painted box). Half way round the police come in from both ends. */
const ARR = { jobs: [], gone: [], run: [], n: 0 }, ARR_SEATS = 3;
const arrAi = (x, y, near) => ({ kind: 'goto', T: { x, y, near }, via: [], aggr: 0.9, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, revDir: 1, stuckT: 0 });
const arrQ = (look, x, y, a, o) => Object.assign({ look, x, y, a: a || 0, ph: 0, mv: false, act: 'hands', emo: 'scared' }, o);
// the lane nearest to a place, clear of the junctions: where a police car can stop and leave again
function arrLane(x, y, ta) {
  let b = null, bd = 1e18; for (const e of edges) { if (e.land || e.bridge || e.deck) continue; const d = distToSeg(x, y, e.x0, e.y0, e.x1, e.y1); if (d < bd) { bd = d; b = e; } } if (!b || bd > 150) return null;
  const l = dist(b.x0, b.y0, b.x1, b.y1); let dx = (b.x1 - b.x0) / l, dy = (b.y1 - b.y0) / l; const s = (x - b.x0) * -dy + (y - b.y0) * dx; if (ta !== undefined ? Math.cos(ta) * dx + Math.sin(ta) * dy < 0 : s < 0) { dx = -dx; dy = -dy; }   // on the side the place is on, driving on the right
  const u = clamp((x - b.x0) * (b.x1 - b.x0) / l + (y - b.y0) * (b.y1 - b.y0) / l, Math.min(95, l / 2), Math.max(l - 95, l / 2)), px = b.x0 + (b.x1 - b.x0) / l * u, py = b.y0 + (b.y1 - b.y0) / l * u; return [px - dy * 24, py + dx * 24, Math.atan2(dy, dx)];
}
// folk: up to ARR_SEATS people with their hands up; park: where the car should stop ([x, y, a] or nothing: beside them)
function arrCall(folk, park, o) {
  o = o || {}; const f = folk[0]; if (!park) { park = arrLane(f.x, f.y); if (park) for (const k of [0, 46, -46, 70, -70]) { const x = park[0] + Math.cos(park[2]) * k, y = park[1] + Math.sin(park[2]) * k; if (!anyVehicleNear(x, y, 42)) { park = [x, y, park[2]]; break; } } } const T = park || [f.x, f.y], R = o.at || roadSpot(T[0], T[1], 260, 760, 'police', true) || roadSpot(T[0], T[1], 200, 1200, 'police', false); if (!R) return null;
  const v = makeVehicle('police', R.x, R.y, R.a, { driver: 'ai', role: 'arrest' }); v.keep = true; v.siren = true; v.ai = arrAi(T[0], T[1], o.near || 60);
  const J = { v, folk: folk.slice(0, ARR_SEATS), T, st: 'come', t: 0, cops: [], in: 0, a: park && park[2] }; ARR.jobs.push(J); return J;
}
const arrSide = (v, q) => (q.x - v.x) * -Math.sin(v.a) + (q.y - v.y) * Math.cos(v.a) < 0 ? -1 : 1;
// beside the car: lx along it, side -1 / 1, out from the door
function arrBy(v, lx, s, out) { const c = Math.cos(v.a), n = Math.sin(v.a), lz = s * (v.d.W / 2 + out); return [v.x + c * lx - n * lz, v.y + n * lx + c * lz]; }
// walk there, round the car if it is in the way
function arrGo(q, v, x, y, sp, dt) {
  const s0 = arrSide(v, q), s1 = arrSide(v, { x, y }), c = Math.cos(v.a), n = Math.sin(v.a), lx = (q.x - v.x) * c + (q.y - v.y) * n, L = v.d.L / 2 + 7, close = Math.abs(lx) < L && Math.abs((q.x - v.x) * -n + (q.y - v.y) * c) < v.d.W / 2 + 16;
  if (s0 !== s1 && dist(q.x, q.y, v.x, v.y) < 60 && (close || Math.abs(lx) < L)) { const g = arrBy(v, (q.end || (q.end = lx < 0 ? -1 : 1)) * (L + 2), s0, close && Math.abs(lx) < L - 1 ? 8 : -v.d.W / 2 - 4); castGo(q, g[0], g[1], sp, dt); return false; }
  q.end = 0; return castGo(q, x, y, sp, dt);
}
function arrTick(dt) {
  for (let i = ARR.jobs.length - 1; i >= 0; i--) {
    const J = ARR.jobs[i], v = J.v; J.t += dt; const lost = !vehicles.includes(v) || v.dead || v === P.car;
    if (lost) {   // the car is wrecked or taken: the ones not yet inside get away, the others too if the player drives off with them
      for (const q of J.folk) { if (q.in) { q.in = false; const [x, y] = arrBy(v, 0, q.sd || 1, 9); q.x = x; q.y = y; } arrFlee(q); } for (const q of J.cops) if (!q.in) arrFlee(q, 1);
      if (J.folk.length) toast('Người bị bắt chạy thoát rồi!', 3); v.keep = false; J.done = true; ARR.jobs.splice(i, 1); continue;
    }
    if (J.st === 'come') {
      const d = dist(v.x, v.y, J.T[0], J.T[1]), seen = inView(v.x, v.y, 50), sees = inView(J.T[0], J.T[1], 40), here = d < (v.ai.T.near || 60) + 34 && Math.abs(v.vf || 0) < 60 || d < 46;
      if (!here && (J.t > 14 && !seen && !sees || J.t > 45 && !seen)) { v.x = J.T[0]; v.y = J.T[1]; if (J.a !== undefined) v.a = J.a; }
      else if (!here && J.t < 70) continue;
      v.vx = v.vy = v.w = 0; v.vf = v.speed = 0; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; J.st = 'work'; J.t = 0; sfxDoor();
      for (const s of [-1, 1]) { const [x, y] = arrBy(v, 3, s, 7); carDoor(v, s < 0 ? 0 : 1, 1.4); J.cops.push({ look: copLook(), x, y, a: v.a, ph: 0, mv: false, s, cop: true, w: s < 0 ? 0.3 : 0.7 }); }
    } else if (J.st === 'work') {
      v.hb = true; v.throttle = 0; for (const c of J.cops) {
        if (c.in) continue; const left = J.folk.filter(q => !q.in); if ((c.w -= dt) > 0) continue;
        if (!c.q) { const q = left.filter(q => !q.by).sort((a, b) => dist2(a.x, a.y, c.x, c.y) - dist2(b.x, b.y, c.x, c.y))[0]; if (q) { c.q = q; q.by = c; } }
        const q = c.q;
        if (!q) {   // nobody left for this one: back in once all are seated
          if (left.length) { c.mv = false; c.act = left.length ? 'cross' : null; continue; } c.act = null; const [x, y] = arrBy(v, 3, c.s, 6); if (arrGo(c, v, x, y, 26, dt) || J.t > 60) { c.in = true; carDoor(v, c.s < 0 ? 0 : 1, 0.7); sfxDoor(); } continue;
        }
        c.act = null;
        if (!q.led) { const d = dist(c.x, c.y, q.x, q.y); if (d < 11) { q.led = true; q.act = 'back'; q.sd = arrSide(v, q); c.w = 0.7; c.act = null; c.mv = false; if (Math.random() < 0.6) { q.say = pick(SAY.bkBust); q.sayT = 2.6; voxEnt(q, q.say, 'Y'); } } else arrGo(c, v, q.x, q.y, 48, dt); continue; }
        const [x, y] = arrBy(v, -4, q.sd, 6), there = arrGo(q, v, x, y, 15.5, dt);
        castGo(c, q.x - Math.cos(q.a) * 7 - Math.sin(q.a) * 3, q.y - Math.sin(q.a) * 7 + Math.cos(q.a) * 3, 22, dt);
        if (there || J.t > 55) { if (!q.at) { q.at = J.t; carDoor(v, q.sd < 0 ? 0 : 1, 1.5); q.mv = false; } if (J.t - q.at > 0.7) { q.in = true; q.by = null; c.q = null; c.w = 0.5; J.in++; ARR.n++; sfxDoor(); } }
      }
      if (J.cops.every(c => c.in) || J.t > 90 && !inView(v.x, v.y, 40)) { for (const q of J.folk) q.in = true; J.st = 'go'; J.t = 0; v.hb = false; v.sleep = false; v.restT = 0; v.driver = 'ai'; v.siren = true; aiInitRoute(v, null, null, 'flee'); }
    } else if (arrOut(J, v, dt), J.t > 2 && !inView(v.x, v.y, 60) && dist(v.x, v.y, cam.x, cam.y) > 160 || J.t > 70) {   // out of sight: gone, with everybody in it
      if (J.t > 70 && inView(v.x, v.y, 60)) { continue; }
      J.done = true; const k = vehicles.indexOf(v); if (k >= 0) removeVehicle(k); ARR.jobs.splice(i, 1);
    }
  }
  for (const J of ARR.jobs) for (const q of J.folk) if (q.sayT > 0) q.sayT -= dt;
  // the ones running off
  for (let i = ARR.run.length - 1; i >= 0; i--) { const q = ARR.run[i]; q.t += dt; arrRunStep(q, dt); if (!inView(q.x, q.y, 24) && q.t > 1 || q.t > 30) ARR.run.splice(i, 1); }
}
// driving off: a car that cannot get away from where it stands is eased back onto its lane
function arrOut(J, v, dt) {
  J.still = Math.abs(v.vf || 0) < 14 ? (J.still || 0) + dt : 0; if (J.still > 3.5 && !J.ease) { J.still = 0; J.ease = arrLane(v.x, v.y, v.a); J.eT = 0; }
  if (!J.ease) return; const [x, y, a] = J.ease, k = Math.min(1, dt * 2.6); J.eT += dt; v.x += (x - v.x) * k; v.y += (y - v.y) * k; v.a += angDiff(a, v.a) * k; v.vx = v.vy = 0; if (J.eT > 1.4) { J.ease = null; if (v.ai) aiInitRoute(v, null, null, 'flee'); }
}
function arrFlee(q, cop) { q.act = null; q.t = 0; q.by = null; q.ra = Math.atan2(q.y - P.y, q.x - P.x) + rr(-0.7, 0.7); q.emo = cop ? 'angry' : 'scared'; q.sp = rr(46, 58); q.cop = !!cop; ARR.run.push(q); }
function arrRunStep(q, dt) {   // straight on until a wall: then the clearest way round
  const free = a => !solidAt(q.x + Math.cos(a) * 16, q.y + Math.sin(a) * 16) && !solidAt(q.x + Math.cos(a) * 8, q.y + Math.sin(a) * 8);
  if (!free(q.ra)) { for (const d of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) if (free(q.ra + d)) { q.ra += d; break; } }
  castGo(q, q.x + Math.cos(q.ra) * 20, q.y + Math.sin(q.ra) * 20, q.sp, dt);
}
function arrDraw() {
  const cap = { cap: true, capCol: '#1a2236' };
  for (const J of ARR.jobs) {
    for (const q of J.folk) if (!q.in) { castP(q.look, q.x, q.y, q.a, q.ph, q.mv, Object.assign({ act: q.act, emo: 'scared' }, q.o)); if (q.sayT > 0 && q.say && inView(q.x, q.y, 10)) castSay.push([q.x, q.y, q.say]); }
    if (inView(J.v.x, J.v.y, 30)) { let k = 0; for (const q of J.folk) if (q.in) arrSeat(J.v, q.look, -5.5, k++ % 2 ? 4.6 : -4.6, q.o); for (const c of J.cops) if (c.in) arrSeat(J.v, c.look, 3.5, c.s * 4.8, cap); }
    for (const c of J.cops) if (!c.in) castP(c.look, c.x, c.y, c.a, c.ph, c.mv, Object.assign({ act: c.mv ? null : c.act, emo: 'angry' }, cap));
  }
  for (const q of ARR.run) castP(q.look, q.x, q.y, q.a, q.ph, q.mv, Object.assign({ emo: q.emo }, q.cop ? cap : q.o));
}
function arrSeat(v, look, lx, lz, o) { const c = Math.cos(v.a), n = Math.sin(v.a); person(look, v.x + c * lx - n * lz, v.y + n * lx + c * lz, v.a, 'pass', 0, false, Object.assign({ ez: v.ez || 0, y: CL_SIT - 2.2, fl: 1.4, emo: 'sad' }, o)); }
const castSay = [];   // what the cast says this frame: [x, y, text], drawn as bubbles by castTags (from 6b-allies.js)
function castTags(c) { for (const [x, y, t] of castSay) { const p = project(x, 27 + elevLow(x, y), y, _pp); if (p && p.w < 700) tagPill(t, p.x, p.y - 12, '#ffd34d', true); } castSay.length = 0; }
function arrClear() { for (const J of ARR.jobs) { const k = vehicles.indexOf(J.v); if (k >= 0 && J.v !== P.car) removeVehicle(k); } ARR.jobs.length = 0; ARR.run.length = 0; }

/* ---------- the night race ---------- */
const DD = { on: null, wait: 260, n: 0, BET: 100000, PRIZE: 300000, OUT: 150000 };
const ddNight = () => G.clock >= 21 * 60 || G.clock < 3 * 60;
const DD_R = [['XE ĐỎ', '#d62828', 'sport', 0.9], ['XE XANH', '#1d6fe0', 'sport', 0.87], ['BA CÀNG TÍM', '#8d3df0', 'moto', 0.97], ['BA CÀNG VÀNG', '#f2b21d', 'moto', 0.93]];
// a loop round some blocks: from the line on, and back to it from behind
function ddRoute(S) {
  const A = nodes[S.e.a], B = nodes[S.e.b], fwd = (B.x - A.x) * S.dx + (B.y - A.y) * S.dy > 0, a = fwd ? S.e.a : S.e.b, b = fwd ? S.e.b : S.e.a, nb = nodes[b], na = nodes[a];
  for (const sd of [1, -1]) for (const [f, w] of [[2, 2], [1, 2], [2, 1], [1, 1]]) {
    const W = [[nb.x + S.dx * CELL * f, nb.y + S.dy * CELL * f], [nb.x + S.dx * CELL * f - S.dy * CELL * w * sd, nb.y + S.dy * CELL * f + S.dx * CELL * w * sd], [na.x - S.dx * CELL * f - S.dy * CELL * w * sd, na.y - S.dy * CELL * f + S.dx * CELL * w * sd], [na.x - S.dx * CELL * f, na.y - S.dy * CELL * f]].map(p => nearestNode(p[0], p[1]));
    const L = [a, b]; let ok = true; for (const t of W.concat([a])) { if (t === L[L.length - 1]) continue; const p = astar(L[L.length - 1], t, L[L.length - 2]); if (!p || p.length < 2) { ok = false; break; } for (let q = 1; q < p.length; q++) L.push(p[q]); }
    if (!ok || L[L.length - 1] !== a) continue; let len = 0; for (let k = 1; k < L.length; k++) { len += dist(nodes[L[k]].x, nodes[L[k]].y, nodes[L[k - 1]].x, nodes[L[k - 1]].y); if (nodes[L[k]].land) len = 1e9; }
    if (len > 3000 && len < 8200 && L.slice(1, -1).filter(n => n === a).length === 0) { L.push(b); return { L, len }; }
  }
  return null;
}
function ddStart(spot) {
  if (DD.on) return false; if (SE.on) seStop();
  let S = null, R = null; for (let k = 0; k < 8 && !R; k++) { S = spot || seSpot(k < 4 ? 150 : 100, k < 4 ? 900 : 1700, 105); if (!S) break; R = ddRoute(S); } if (!R) return false;
  const E = DD.on = { S, L: R.L, len: R.len, t: 0, st: 0, T: 26, folk: [], racers: [], own: [], cars: [], x: S.x + S.nx * 54, y: S.y + S.ny * 54, A: Math.atan2(S.dy, S.dx), caught: 0, bet: null, me: null, clock: null };
  if (!ddNight()) { E.clock = [G.clockLock]; G.clockLock = 22 * 60 + 30; fadeFlash(); }
  for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v !== P.car && !v.keep && !v.mission && ddOn(E, v, 230, 70) && !inView(v.x, v.y, 40)) removeVehicle(k); }
  // the racers on the line, two and two
  DD_R.forEach(([n, col, type, sk], k) => { const u = k < 2 ? -8 : -46, o = (k % 2 ? 1 : -1) * (k < 2 ? 12 : 29), [x, y] = seAt(S, u, o), v = makeVehicle(type, x, y, E.A, { driver: 'ai', role: 'racer', color: col, model: type === 'moto' ? nvMoto() : undefined }); v.keep = true; v.hp = v.maxHp = 200;
    v.ai = { kind: 'racer', pts: ddPts(E, x, y, o), k: 0, skill: sk + rr(-0.03, 0.03), cp: 0, hold: true, revT: 0, stuckT: 0, revDir: 1, done: false, finished: false }; v.tune = { eng: 2, grip: 2 }; applyTune(v); if (type === 'moto') v.rider = { look: bikerLook(), helmet: null }; else v._dl = gangLook(GANG_DEFS[k % GANG_DEFS.length]); E.racers.push({ v, n, i: 1, k }); });
  // the crowd on both sides, the bookie, the starter
  const few = LOWEND || gfx().peds < 30, N = few ? 10 : 18, lk = k => { const L = k % 3 === 0 ? bikerLook() : k % 3 === 1 ? gangLook(GANG_DEFS[k % GANG_DEFS.length]) : vnDress('x'); L.hat = false; return L; };
  for (let k = 0; k < N; k++) { const s = k % 2 ? 1 : -1, u = -70 + Math.floor(k / 2) / (N / 2) * 140 + rr(-5, 5), o = s * rr(45, 53), [x, y] = seAt(S, u, o); if (solidAt(x, y)) continue; E.folk.push(arrQ(lk(k), x, y, Math.atan2(-S.ny * s, -S.nx * s), { act: null, emo: 'happy', r: 'crowd', w: Math.random() * 9, u, o, k })); }
  { const [x, y] = seAt(S, -34, 41); E.bk = arrQ({ shirt: '#e8d9b0', pants: '#23262e', skin: SKINS[1], hair: '#111', hat: false, fem: false, rpn: 'eric', pk: { h: [], b: ['kPack', PK_COL[2]], n: null } }, x, y, Math.atan2(-S.ny, -S.nx), { act: null, emo: 'happy', r: 'bk' }); E.folk.push(E.bk); }
  { const [x, y] = seAt(S, 26, 0); E.fg = arrQ({ shirt: '#e23b52', pants: '#16161a', skin: SKINS[0], hair: '#111', hat: false, fem: true }, x, y, E.A + Math.PI, { act: null, emo: 'happy', r: 'flag' }); E.folk.push(E.fg); }
  // the crowd's own bikes at the kerb
  for (let k = 0; k < (few ? 2 : 4); k++) { const [x, y] = seAt(S, -112 - (k % 2) * 13, k < 2 ? 46 : -46); const v = makeVehicle('moto', x, y, E.A + 0.9 * (k < 2 ? 1 : -1), { role: 'parked', model: nvMoto(), color: pick(['#d9d9de', '#c42a30', '#22262c', '#2d6cc0']) }); v.keep = true; E.own.push(v); }
  DD.n++; bigMsg('ĐUA XE ĐÊM', 'Dân chơi tụ tập gần đây · bấm G cạnh xe để cược, hoặc đỗ xe vào ô vàng để đua', 'good', 4); G.waypoint = { x: S.x, y: S.y }; G.gps = null; return true;
}
const ddPts = (E, x, y, lat) => { const p = racePolyline({ x, y }, E.L, lat); const [a, b] = seAt(E.S, 60, lat); p[p.length - 2] = a; p[p.length - 1] = b; return p; };
const ddOn = (E, v, lu, lo) => { const S = E.S, dx = v.x - S.x, dy = v.y - S.y; return Math.abs(dx * S.dx + dy * S.dy) < lu && Math.abs(dx * S.nx + dy * S.ny) < lo; };
function ddStop(quiet) {
  const E = DD.on; if (!E) return; DD.on = null; DD.wait = rr(480, 800);
  if (E.clock) G.clockLock = E.clock[0]; if (G.waypoint && dist(G.waypoint.x, G.waypoint.y, E.S.x, E.S.y) < 5) G.waypoint = null;
  for (const v of [...E.racers.map(r => r.v), ...E.own]) { v.keep = false; if (vehicles.includes(v) && v !== P.car && !v.dead && v.driver === 'ai' && !v.shot) { v.role = 'traffic'; if (!v.ai || v.ai.kind === 'racer') aiInitRoute(v, null, null, 'traffic'); } }
  for (const q of E.folk) if (!q.job && !q.gone && inView(q.x, q.y, 20)) arrFlee(q);
  if (E.me && !E.me.won && G.stars > 0) DD.fled = { t: 0 };   // still to shake the police off
  if (!quiet) { toast('Công an giải tán đám đua xe: ' + E.caught + ' người bị đưa về đồn', 4); if (dist(P.x, P.y, E.S.x, E.S.y) < 1200) xpGain(30, 'đêm đua xe'); save(); }
}
// how far round: whole points of the line, minus what is left to the next one
function ddProg(E, q, x, y) { const p = E.pts || (E.pts = ddPts(E, ...seAt(E.S, -8, 0), 0)), n = p.length >> 1; while (q.i < n - 1 && dist(x, y, p[2 * q.i], p[2 * q.i + 1]) < 130) q.i++; return q.i * 1e4 - dist(x, y, p[2 * q.i], p[2 * q.i + 1]); }
function ddTick(dt) {
  if (G.state !== 'play') return; const E = DD.on;
  if (DD.fled) { DD.fled.t += dt; if (G.over) DD.fled = null; else if (G.stars === 0) { DD.fled = null; G.money += DD.OUT; sfxSuccess(); bigMsg('THOÁT VÒNG VÂY', 'Cắt đuôi được công an · +' + fmtMoney(DD.OUT), 'good', 3.4); xpGain(60, 'thoát vòng vây'); save(); } }
  if (!E) {
    if (seBusy() || SE.on || DBI.on || CUU.on || TC.on || DP.on) { DD.wait = Math.max(DD.wait, 30); return; }
    if ((DD.wait -= dt) > 0) return; DD.wait = 25; if (ddNight() && !onMainland(P.x) && G.rain < 0.4) ddStart(); return;
  }
  const S = E.S, d = dist(P.x, P.y, S.x, S.y); E.t += dt; NZ.nextT = Math.max(NZ.nextT, 40);
  if (ZG.on || HORDE.on || BRAWL.on || G.over || E.st < 2 && d > 1900 || E.st >= 2 && d > 3400 || E.t > 330) { ddStop(true); return; }
  // other traffic is held before the crowd
  if (E.st < 3) for (const v of vehicles) if (v.driver === 'ai' && !v.siren && v.role !== 'racer' && ddOn(E, v, 200, 46) && ((v.x - S.x) * S.dx + (v.y - S.y) * S.dy) * (v.vx * S.dx + v.vy * S.dy) < 0) { v.vx *= Math.exp(-dt * 6); v.vy *= Math.exp(-dt * 6); if (!inView(v.x, v.y, 40)) { const k = vehicles.indexOf(v); if (!v.keep && !v.mission) { removeVehicle(k); break; } } }
  E.racers = E.racers.filter(r => vehicles.includes(r.v)); for (const r of E.racers) if (!r.out && (r.v.dead || r.v.driver !== 'ai')) r.out = true;
  if (E.st === 0) ddGather(E, S, dt, d); else if (E.st === 1) ddCount(E, S, dt); else if (E.st === 2) ddRace(E, S, dt); else ddRaid(E, S, dt, d);
  if (E.st < 3) for (const q of E.folk) { q.a += angDiff(q.r === 'flag' ? E.A + Math.PI : Math.atan2(S.ny * -(q.o || 1), S.nx * -(q.o || 1)), q.a) * Math.min(1, dt * 3); if (q.r === 'crowd') { const m = (Math.floor((G.t + q.w) / 3.5) + q.k) % 4; q.act = E.st === 0 ? [null, 'phone', 'cross', 'wave'][m] : ['wave', 'fist', 'phone', 'wave'][m]; } }
  // engines and shouting
  if (d < 600 && E.st < 3 && (E.nT = (E.nT || 0) - dt) < 0) { E.nT = rr(0.5, 1.3); const w = vol(S.x, S.y); if (w > 0.03) { nz(0.35, rr(500, 1100), 0.07 * w, 'bandpass', 1.4, spat(S.x, S.y)); if (Math.random() < 0.5) tone(rr(60, 90), 0.5, 0.12 * w, 'sawtooth', 0, rr(120, 200), spat(S.x, S.y)); } }
}
function ddGather(E, S, dt, d) {
  if (d < 420) E.T -= dt; else if (E.t > 150) { ddStop(true); return; }
  // a vehicle stopped on the yellow box: in the race
  const v = P.car, [bx, by] = seAt(S, 48, -24); if (v && v.type !== 'bus' && d < 400 && !E.me && dist(v.x, v.y, bx, by) < 24 && Math.abs(v.vf || 0) < 25) { E.me = { i: 1, v }; E.T = Math.min(E.T, 5); v.x = bx; v.y = by; v.a = E.A; v.vx = v.vy = v.w = 0; toast('Anh đã vào vạch đua! Chờ hiệu lệnh', 3); sfxBeep(true); }
  if (E.T <= 0) { E.st = 1; E.cd = 3.6; E.last = 9; }
}
function ddCount(E, S, dt) {
  E.cd -= dt; const n = Math.ceil(E.cd - 0.6); E.fg.act = 'wave'; if (E.me && P.car === E.me.v) { E.me.v.vx *= 0.5; E.me.v.vy *= 0.5; }
  if (n !== E.last) { E.last = n; if (n > 0) { if (dist(P.x, P.y, S.x, S.y) < 600) bigMsg(String(n), '', 'good', 0.8); sfxBeep(false); } else { bigMsg('ĐUA!', '', 'good', 0.9); sfxBeep(true); } }
  if (E.cd > 0.6) return; E.st = 2; E.r0 = E.t; for (const r of E.racers) r.v.ai.hold = false;
}
function ddOrder(E) { const L = E.racers.filter(r => !r.out).map(r => ({ r, p: ddProg(E, r, r.v.x, r.v.y) })); if (E.me && P.car === E.me.v) L.push({ me: true, p: ddProg(E, E.me, P.car.x, P.car.y) }); L.sort((a, b) => b.p - a.p); return L; }
function ddRace(E, S, dt) {
  { const [x, y] = seAt(S, 26, -46); castGo(E.fg, x, y, 30, dt); }
  const L = ddOrder(E), n = (E.pts.length >> 1) - 1; E.ord = L; E.rank = 1 + L.findIndex(q => q.me); E.pct = L[0] ? Math.min(1, L[0].p / 1e4 / n) : 1;
  if (E.me && E.me.i >= n && P.car && dist(P.car.x, P.car.y, ...seAt(S, 60, 0)) < 90) ddFinish(E);
  if (E.pct > 0.52 || E.t - E.r0 > 45 || !L.length) ddBust(E, S);
}
function ddFinish(E) { if (E.me.won) return; E.me.won = E.rank; const pay = E.rank === 1 ? DD.PRIZE : E.rank === 2 ? DD.PRIZE / 3 : 0; if (pay) { G.money += pay; sfxCash(); bigMsg(E.rank === 1 ? 'VỀ NHẤT GIỮA VÒNG VÂY' : 'VỀ NHÌ', '+' + fmtMoney(pay), 'good', 3); xpGain(80, 'đua xe đêm'); save(); } }
/* ---------- the police ---------- */
function ddBust(E, S) {
  E.st = 3; E.t3 = 0; E.lead = E.ord && E.ord[0] ? E.ord[0] : null; const few = LOWEND || gfx().peds < 30;
  // the cars come from both ends of the street
  E.slots = [[-92, 24, 0], [92, -24, Math.PI], [-8, 26, 0]].slice(0, few ? 2 : 3).map(([u, o, a]) => { const [x, y] = seAt(S, u, o); return { T: [x, y, E.A + a], u, J: null }; });
  for (const q of E.slots) { const R = roadSpot(q.T[0], q.T[1], 330, 800, 'police', true) || roadSpot(q.T[0], q.T[1], 260, 1100, 'police', false); q.at = R; const v = R && makeVehicle('police', R.x, R.y, R.a, { driver: 'ai', role: 'arrest' }); if (!v) continue; v.keep = true; v.siren = true; v.ai = arrAi(q.T[0], q.T[1], 46); q.v = v; E.cars.push(v); }
  bigMsg('CÔNG AN ẬP TỚI!', E.me ? 'Bỏ chạy, cắt đuôi rồi về đích nhận tiền' : 'Đám đông bỏ chạy tán loạn', 'bad', 3.4); sfxWanted();
  if (E.me && P.car === E.me.v) { setStars(Math.max(G.stars, 2)); }
  // the racers scatter; the one at the back is pulled over
  const run = E.racers.filter(r => !r.out); for (const r of run) aiInitRoute(r.v, null, null, 'flee'); E.vic = run.slice().sort((a, b) => dist2(a.v.x, a.v.y, P.x, P.y) - dist2(b.v.x, b.v.y, P.x, P.y))[0] || null; E.vicT = 5;
  if (E.bet) { E.win = E.lead && E.lead.r === E.bet; toast(E.win ? 'Xe anh cược đang dẫn đầu! Nhà cái ôm tiền chạy, đuổi theo bấm G lấy tiền' : 'Xe anh cược không dẫn đầu, mất tiền cược', 4.5); if (!E.win) { E.bet = null; E.betN = ''; } }
}
function ddRaid(E, S, dt, d) {
  E.t3 += dt; const near = Math.min(1e9, ...E.cars.map(v => dist(v.x, v.y, S.x, S.y)));
  if (!E.go && (near < 420 || E.t3 > 5)) { E.go = E.t3 || 0.01; const C = E.folk.filter(q => q.r === 'crowd'), n = Math.min(E.slots.length * 2 + 1, Math.floor(C.length * 0.5)); C.sort(() => Math.random() - 0.5).forEach((q, i) => { q.w = rr(0, 1.1); q.bad = i < n; }); for (const q of E.folk) { if (q.w === undefined) q.w = 0.2; q.act = null; q.emo = 'scared'; q.sp = q.r === 'bk' ? 47 : rr(48, 60); q.ra = Math.atan2(S.dy, S.dx) + (q.k % 2 || q.r === 'bk' ? 0 : Math.PI) + rr(-0.25, 0.25); q.t = 0; } if (d < 700) for (const q of C.slice(0, 2)) { q.say = pick(SAY.bkFlee); q.sayT = 2.5; voxEnt(q, q.say, 'Y'); } }
  if (E.go) for (const q of E.folk) {
    if (q.sayT > 0) q.sayT -= dt; if (q.job || q.gone || q.held || (q.w -= dt) > 0) continue; q.t += dt;
    // cornered: a car close by, or simply out of luck
    if (q.bad && (q.t > 2.4 || q.t > 0.8 && E.cars.some(v => dist2(v.x, v.y, q.x, q.y) < 90 * 90))) { q.held = true; q.act = 'hands'; q.mv = false; continue; }
    arrRunStep(q, dt); if (q.t > 2 && !inView(q.x, q.y, 20) && !(q.r === 'bk' && E.bet && q.t < 25) || q.t > 26) q.gone = true;
  }
  // each car takes the nearest of those with their hands up
  if (E.go) for (const q of E.slots) if (!q.J && q.v) { const v = q.v; if (!vehicles.includes(v)) { q.J = { done: true }; continue; } const L = E.folk.filter(p => p.held && !p.job).sort((a, b) => dist2(a.x, a.y, ...q.T) - dist2(b.x, b.y, ...q.T)).slice(0, ARR_SEATS); if (E.t3 - E.go < 3.2 && L.length < 2) continue; if (!L.length) { if (E.folk.some(p => p.bad && !p.held && !p.gone)) continue; q.J = { done: true }; v.ai = arrAi(0, 0, 40); Object.assign(v.ai.T, randomNodeFar(v)); CSGT.gone.push(v); continue; } for (const p of L) p.job = true; const J = { v, folk: L, T: q.T, st: 'come', t: E.t3 - 1, cops: [], in: 0, a: q.T[2] }; ARR.jobs.push(J); q.J = J; E.caught += L.length; }
  // no seat left for them: they slip away
  if (E.t3 > 9 && E.slots.every(q => !q.v || q.J)) for (const q of E.folk) if (q.held && !q.job) { q.held = q.bad = false; q.act = null; q.t = 0; }
  // the racer who did not get away: hands up beside the car, a police car comes for them too
  if (E.vic && (E.vicT -= dt) < 0) { const v = E.vic.v; if (!vehicles.includes(v) || v.dead || v.driver !== 'ai') E.vic = null; else { v.hb = true; v.throttle = 0; v.ai = null; v.vx *= Math.exp(-dt * 3); v.vy *= Math.exp(-dt * 3); if (Math.hypot(v.vx, v.vy) < 6) { v.vx = v.vy = 0; E.caught += ddPull(v); E.vic = null; } } }
  // the player on foot in the middle of it: an officer writes them up
  if (!P.car && !E.fined && P.active && G.stars === 0) { let c = 0; for (const J of ARR.jobs) for (const o of J.cops) if (!o.in && !o.q && dist2(o.x, o.y, P.x, P.y) < 26 * 26) c = 1; E.fT = c ? (E.fT || 0) + dt : 0; if (E.fT > 1.6) { E.fined = true; const f = Math.min(G.money, 200000); G.money -= f; toast('Công an: Xem đua xe trái phép, phạt anh ' + fmtMoney(f), 4); sfxFail(); } }
  if (E.t3 > 9 && E.slots.every(q => !q.v || q.J && q.J.done) && E.folk.every(q => q.job || q.gone) && !E.vic || E.t3 > 130) ddStop();
}
// a stopped vehicle: its people get off, hands up, and a police car is called; how many
function ddPull(v, looks) {
  looks = looks || (v.type === 'moto' ? [v.rider && v.rider.look || bikerLook(), v.passenger && v.passenger.look].filter(Boolean) : [drvLook(v)]);
  const s = Math.random() < 0.5 ? 1 : -1, F = looks.slice(0, ARR_SEATS).map((L, k) => { let [x, y] = arrBy(v, -k * 11, s, 9); if (solidAt(x, y)) [x, y] = arrBy(v, -k * 11, -s, 9); return arrQ(L, x, y, v.a + s * Math.PI / 2); });
  v.driver = null; v.ai = null; v.passenger = null; v.shot = null; v.hb = true; v.throttle = 0; v.siren = false; v.keep = false; v.role = 'loose'; const J = arrCall(F, null, { near: 50 }); if (!J) { for (const q of F) arrFlee(q); return 0; } v.pulled = J; return F.length;
}
/* ---------- G, the line at the top, the map ---------- */
function ddHint() {
  const E = DD.on; if (!E || P.downT > 0) return null; const S = E.S, d = dist(P.x, P.y, S.x, S.y);
  if (E.st === 0 && P.car && d < 300 && !E.me) return 'ĐỖ XE VÀO Ô VÀNG ĐỂ ĐUA · THƯỞNG ' + fmtMoney(DD.PRIZE);
  if (P.car) return null;
  if (E.st < 2 && !E.bet) { const r = ddNearR(E); if (r) return clKey() + 'CƯỢC ' + fmtMoney(DD.BET) + ' CHO ' + r.n + ' · ĂN GẤP 3'; }
  if (E.st === 3 && E.win && E.bet && !E.bk.gone && !E.bk.job && dist(P.x, P.y, E.bk.x, E.bk.y) < 30) return clKey() + 'GIẬT LẠI TIỀN THẮNG CƯỢC';
  return null;
}
function ddNearR(E) { let b = null, bd = 34 * 34; for (const r of E.racers) { const q = dist2(r.v.x, r.v.y, P.x, P.y); if (!r.out && q < bd) { bd = q; b = r; } } return b; }
function ddAction() {
  const E = DD.on; if (!E || P.car || !ddHint()) return false;
  if (E.st < 2) { const r = ddNearR(E); if (!r) return false; if (G.money < DD.BET) { toast('Anh chưa đủ ' + fmtMoney(DD.BET) + ' để cược'); return true; } G.money -= DD.BET; E.bet = r; E.betN = r.n; sfxCash(); toast('Nhà cái: Nhận ' + fmtMoney(DD.BET) + ' cho ' + r.n + '. Ăn gấp 3!', 3.4); return true; }
  const m = DD.BET * 3; E.bet = null; E.win = false; G.money += m; sfxCash(); floatText(P.x, P.y, '+' + fmtMoney(m), '#8fe08a'); toast('Nhà cái: Thôi, tiền của anh đây, thả em ra!', 3); xpGain(40, 'thắng cược'); save(); return true;
}
function ddObjective() {
  const E = DD.on; if (!E) return DD.fled && G.stars > 0 ? ['Cắt đuôi <b>công an</b>', 'TRỐN KỸ TỚI KHI HẾT SAO · THƯỞNG ' + fmtMoney(DD.OUT)] : null; const d = dist(P.x, P.y, E.S.x, E.S.y), b = E.betN ? ' · CƯỢC ' + E.betN : '';
  if (E.st === 0) return ['<b>Đua xe đêm</b>', (d > 420 ? Math.round(d * 0.1) + ' M · TỚI XEM' : 'XUẤT PHÁT SAU ' + Math.ceil(E.T) + ' GIÂY') + b];
  if (E.st === 1) return ['<b>Đua xe đêm</b>', 'CHUẨN BỊ' + b];
  if (E.st === 2) return ['<b>Đua xe đêm</b>' + (E.me ? ' · hạng <b>' + (E.rank || 1) + '</b>' : ''), (E.ord && E.ord[0] ? 'DẪN ĐẦU: ' + (E.ord[0].me ? 'ANH' : E.ord[0].r.n) : '') + b];
  return ['<b>Công an vây bắt</b>', E.me && !E.me.won ? 'CHẠY VỀ ĐÍCH, CẮT ĐUÔI CÔNG AN' : 'ĐÃ BẮT ' + E.caught + ' NGƯỜI' + (E.win && E.bet ? ' · ĐUỔI THEO NHÀ CÁI' : '')];
}
function ddDraw() {
  const E = DD.on; arrDraw(); if (!E) return; const S = E.S;
  for (const q of E.folk) { if (q.job || q.gone) continue; castP(q.look, q.x, q.y, q.a, q.ph, q.mv, { act: q.mv ? null : q.act, emo: q.emo, vary: q.r === 'crowd' }); if (q.sayT > 0 && q.say) castSay.push([q.x, q.y, q.say]); }
  if (E.st < 3 && inView(S.x, S.y, 120)) {
    for (let k = -5; k <= 5; k++) for (let j = 0; j < 2; j++) { const [x, y] = seAt(S, 60 + j * 5, k * 7 + 3.5 - 3.5); if ((k + j) % 2 === 0) qPush(QB.decN, x, 0.62, y, E.A, 5, 7, ...atCell(AT.box), 0.95, 0.95, 0.95, 0.9); }
    if (E.st === 0) { const [x, y] = seAt(S, 48, -24), p = 0.55 + 0.35 * Math.sin(G.t * 4); qPush(QB.decA, x, 0.75, y, 0, 58, 58, ...atCell(AT.ring), 1, 0.8, 0.15, p); }
  }
  if (E.st < 2) for (const r of E.racers) if (E.betN === r.n && inView(r.v.x, r.v.y, 20)) qPush(QB.decA, r.v.x, 0.7, r.v.y, 0, 60, 60, ...atCell(AT.ring), 0.4, 1, 0.5, 0.8);
}
function ddMap(c, pos, S0, u, mini, mapHit) { const E = DD.on; if (!E) return; const [x, y] = pos(E.S.x, E.S.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; ddIcon(c, x, y, (mini ? 0.75 : 1.05) * u); if (mapHit) mapHit(x, y, 13 * u, 'ĐUA XE ĐÊM · đang diễn ra'); }
function ddIcon(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#16161c'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.strokeStyle = '#ffd34d'; c.lineWidth = 1.7; c.stroke(); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#2a2a32'; c.fillRect(-5.6 + i * 2.8, -4.2 + j * 2.8, 2.8, 2.8); } c.restore(); }
/* ---------- the rows of SỰ KIỆN for this file and the big events ---------- */
function evBig($i, st, busy) {
  $i('pDua').textContent = DD.on ? 'THÔI, KHÔNG XEM NỮA' : 'XEM ĐUA XE ĐÊM'; $i('pDua').disabled = !DD.on && (busy || DBI.on); st('evDuaSt', 'evDua', DD.on, 'ĐANG DIỄN RA');
  $i('pWar').disabled = !TC.on && !tcCan(); st('evWarSt', 'evWar', TC.on || TC.fallen, TC.on ? 'GIAI ĐOẠN ' + TC.st + '/3 · ' + TC_ST[TC.st] : 'BĂNG ' + (TC.fallen ? GANG_DEFS[TC.fallen.i].name.toUpperCase() : '') + ' ĐANG TAN RÃ'); $i('pDich').disabled = !DP.on && !dpCan(); st('evDichSt', 'evDich', DP.on, 'NGÀY ' + DP.day + '/' + DP.N + ' · ĐÃ CỨU ' + DP.res + ' NGƯỜI');
}
(() => {
  document.getElementById('pDua').addEventListener('click', () => { sfxClick(); if (DD.on) { ddStop(true); evRefresh(); return; } closePause(); if (!ddStart()) toast('Quanh đây không có đường đua. Anh vào phố trong thành phố rồi thử lại nhé!', 3.5); });
})();
