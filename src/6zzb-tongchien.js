/* ============ ĐẠI CHIẾN TOÀN THÀNH PHỐ: the whole city at war ============
   (người dùng yêu cầu: nâng cấp sự kiện lớn) Three stages against one rival gang, on the real turf zones:
   1 CHIẾM KHU   three quarters at once. The player fights in one with a crew; the other two are fought over by
                 the rest of the gang (their odds run on while the player is away).
   2 GIỮ KHU     the rival comes back for what was taken (TURF.atk, 6j-turf.js), one quarter after the other.
   3 TRỤ SỞ      the rival's HQ: its guards, reinforcements and the boss.
   Won: every zone of that gang changes hands for good and it is gone from its HQ for a while (TC.fallen).
   Lost: what was not taken stays with them. CHAO: the look of a street in trouble (road blocks, tyres and
   cars on fire, people running, shops shut), also used by the epidemic (6zzc-daidich.js). */
const CHAO = { list: [] };
// the straight street nearest to a place, as a frame like seSpot's: middle, along, across
function chaoSpot(x, y, r) {
  let b = null, bd = r || 330; for (const e of edges) { if (e.land || e.bridge || e.deck || e.noTraffic) continue; const l = dist(e.x0, e.y0, e.x1, e.y1); if (l < 340) continue; const mx = (e.x0 + e.x1) / 2, my = (e.y0 + e.y1) / 2, d = dist(mx, my, x, y); if (d < bd && elevTop(mx, my) < 1) { bd = d; b = { x: mx, y: my, dx: (e.x1 - e.x0) / l, dy: (e.y1 - e.y0) / l, e, l }; } }
  if (b) { b.nx = -b.dy; b.ny = b.dx; } return b;
}
function chaoAdd(x, y, o) {
  const S = chaoSpot(x, y, o && o.r); if (!S) return null; const r = mulberry32(Math.round(x * 7 + y * 13) >>> 0), A = Math.atan2(S.dy, S.dx), C = { S, A, x, y, B: [], T: [], cars: [], pT: 0, made: false, wrecks: (o && o.wrecks) !== undefined ? o.wrecks : 2 };
  // road blocks: a line of planks over one half of the road at each end (a way through is left), tyres beside
  for (const s of [-1, 1]) { const u = s * (S.l / 2 - 74); for (const w of [30, -2]) { const [px, py] = seAt(S, u, s * w); C.B.push({ x: px, y: py, a: A + (r() - 0.5) * 0.3, k: 1 }); } for (let k = 0; k < 3; k++) { const [tx, ty] = seAt(S, u + (r() - 0.5) * 8, s * (12 + k * 13) - s * 20); C.T.push({ x: tx, y: ty, n: 1 + Math.floor(r() * 3), f: k === 1, a: r() * 6 }); } }
  C.w = [[-0.22, -22, 0.7 + r()], [0.2, 20, 2.4 + r()]].slice(0, C.wrecks).map(([k, o, a]) => { const [px, py] = seAt(S, k * S.l, o); return { x: px, y: py, a: A + a, t: r() < 0.5 ? 'sedan' : 'hatch' }; });
  C.shut = nodes.filter(n => !n.noTraffic && (n.id === S.e.a || n.id === S.e.b)); for (const n of C.shut) n.noTraffic = true; CHAO.list.push(C); return C;
}
function chaoDel(C) { const i = CHAO.list.indexOf(C); if (i < 0) return; CHAO.list.splice(i, 1); for (const n of C.shut) n.noTraffic = false; for (const v of C.cars) { v.keep = false; v.burnT = Math.min(v.burnT || 0, 4); } }
const chaoNear = (x, y, r) => CHAO.list.some(C => dist2(C.x, C.y, x, y) < r * r || dist2(C.S.x, C.S.y, x, y) < r * r);
function chaoTick(dt) {
  if (!CHAO.list.length) return;
  for (const C of CHAO.list) {
    const S = C.S, d = dist(cam.x, cam.y, S.x, S.y); if (d > 1400) continue;
    if (!C.made && d < 1200 && !C.w.some(w => inView(w.x, w.y, 50) && G.t - (C.t0 || (C.t0 = G.t)) > 0.5)) { C.made = true; for (const w of C.w) { if (anyVehicleNear(w.x, w.y, 34)) continue; const v = makeVehicle(w.t, w.x, w.y, w.a, { role: 'parked' }); v.wreck = v.dead = true; v.hp = 0; repaint(v, '#2a2622'); v.burnT = 1e6; v.keep = true; C.cars.push(v); } }
    if (d < 800) for (const t of C.T) if (t.f && inView(t.x, t.y, 60)) { if (Math.random() < dt * 9) addPart('fire', t.x + rr(-3, 3), t.y + rr(-3, 3), rr(-4, 4), rr(-4, 4), rr(0.3, 0.6), rr(3, 6), { h: 4 + t.n * 1.8, vh: rr(12, 22) }); if (Math.random() < dt * 2.5) addPart('smoke', t.x, t.y, rr(-4, 4) + (G.wind || 0) * 6, rr(-4, 4), rr(1.6, 2.4), rr(5, 8), { g: 45, grow: 13, h: 12, vh: 17 }); }
    // the planks are solid for people, and a car at speed goes through them
    for (const b of C.B) { if (b.k <= 0) continue; if (P.active && !P.car && dist2(P.x, P.y, b.x, b.y) < 1600) pushOutOfBar(P, 6, b); for (const v of vehicles) if (!v.ghost && !v.sleep && v.speed > 60 && dist2(v.x, v.y, b.x, b.y) < (v.d.L / 2 + 9) ** 2) { b.k = 0; v.vx *= 0.8; v.vy *= 0.8; for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, s = rr(60, 160); addPart('debris', b.x, b.y, Math.cos(a) * s, Math.sin(a) * s, rr(0.6, 1), 3, { rot: Math.random() * TAU, vr: rr(-10, 10), c: '#6b4a2b' }); } sfxCrash(260, b.x, b.y); break; } }
    if ((C.pT -= dt) < 0) { C.pT = 1.4; if (d < 700) panicAround(S.x, S.y, 300); for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v.driver === 'ai' && v.role === 'traffic' && !v.keep && !v.mission && v !== P.car && dist2(v.x, v.y, S.x, S.y) < 300 * 300 && !inView(v.x, v.y, 50)) removeVehicle(k); } }
  }
}
function chaoInit() {
  if (IM.chTyre) return; const g = new Geo(), n = 10, k0 = [0.09, 0.09, 0.1], k1 = [0.15, 0.15, 0.16]; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], m = (a + b) / 2, N = [Math.cos(m), 0.2, Math.sin(m)]; g.quad(p(a, 3.2, 0), p(b, 3.2, 0), p(b, 3.2, 1.9), p(a, 3.2, 1.9), N, k1); g.quad(p(a, 3.2, 1.9), p(b, 3.2, 1.9), p(b, 1.7, 1.9), p(a, 1.7, 1.9), [0, 1, 0], k0); g.quad(p(b, 1.7, 0.2), p(a, 1.7, 0.2), p(a, 1.7, 1.9), p(b, 1.7, 1.9), [-N[0], 0.2, -N[2]], k0); } IM.chTyre = glInst(g, 60);
}
function chaoDraw() {
  if (!CHAO.list.length) return; chaoInit();
  for (const C of CHAO.list) {
    if (dist2(cam.x, cam.y, C.S.x, C.S.y) > 1500 * 1500) continue;
    for (const b of C.B) if (b.k > 0 && inView(b.x, b.y, 30)) instPush(IM.barricade, b.x, 0, b.y, b.a, 0, 0, 1, 1, 1, 1, 0);
    for (const t of C.T) if (inView(t.x, t.y, 20)) { for (let k = 0; k < t.n; k++) instPush(IM.chTyre, t.x + Math.sin(k * 2.1 + t.a) * 0.6, k * 1.9, t.y + Math.cos(k * 1.7) * 0.6, t.a + k, 0, 0, 1, 1, 1, 1, 0); if (t.f) { const f = 0.7 + 0.3 * Math.sin(G.t * 9 + t.a) * Math.sin(G.t * 5.3); qPush(QB.decA, t.x, 0.75, t.y, 0, 120, 120, ...atCell(AT.pool), 1, 0.5, 0.16, 0.42 * f); } }
  }
}

/* ---------- the war ---------- */
const TC = { on: false, st: 0, t: 0, foe: -1, T: [], fallen: null, won: 0, PRIZE: 1200000 };
const TC_ST = ['', 'CHIẾM KHU', 'GIỮ KHU', 'ĐÁNH TRỤ SỞ'];
const tcDef = () => myGang() || BIKER_DEF, tcAllyName = () => myGang() ? 'băng ' + myGang().name : 'anh em Trẻ Trâu';
const tcFallen = i => !!TC.fallen && TC.fallen.i === i && TC.fallen.t > 0;
function tcCan() { return !TC.on && P.active && !G.over && !G.mission && !ZG.on && !HORDE.on && !BRAWL.on && !DBI.on && !DP.on && G.stars === 0; }
// the gang to go against: the strongest one that is not the player's
function tcFoe() { let b = -1, bw = -1; GANG_DEFS.forEach((d, i) => { if (i === G.gang || tcFallen(i) || !GANG_HQ.some(H => H.idx === i)) return; const H = GANG_HQ.find(h => h.idx === i), w = gwarHeld(i) * 3 + 2 / (1 + dist(P.x, P.y, H.x, H.y) / 1500) + ZONES.filter(z => z.home === i && !zoneMine(z)).length; if (w > bw) { bw = w; b = i; } }); return b; }
function tcStart(foe) {
  if (!tcCan()) return false; const i = foe !== undefined ? foe : tcFoe(); if (i < 0) return false; if (SE.on) seStop(); if (DD.on) ddStop(true);
  const H = GANG_HQ.find(h => h.idx === i), Z = ZONES.filter(z => !zoneMine(z) && z.own >= 0).sort((a, b) => (a.own === i ? 0 : 3000) + dist(a.cx, a.cy, H.x, H.y) - (b.own === i ? 0 : 3000) - dist(b.cx, b.cy, H.x, H.y)).slice(0, 3); if (!Z.length) return false;
  Object.assign(TC, { on: true, st: 1, t: 330, foe: i, H, t0: G.t, done: false, q: [], A: [], retry: 0 }); GWAR.fights.length = 0; TURF.atk = null; TURF.fight = null;
  TC.T = Z.map((z, k) => ({ z, near: false, A: [], p: 0, sp: rr(0.006, 0.0085), C: chaoAdd(z.cx, z.cy) }));
  const N = Z.slice().sort((a, b) => dist2(a.cx, a.cy, P.x, P.y) - dist2(b.cx, b.cy, P.x, P.y))[0]; tcGo(N.cx, N.cy);
  bigMsg('ĐẠI CHIẾN TOÀN THÀNH PHỐ', tcAllyName().replace(/^./, c => c.toUpperCase()) + ' đánh băng ' + GANG_DEFS[i].name + ' ở ' + Z.length + ' khu cùng lúc · giai đoạn 1: chiếm khu', 'bad', 5); sfxWanted(); updateTcLabel(); return true;
}
function tcGo(x, y) { G.waypoint = { x, y }; G.gps = null; }
function tcAllies(x, y, n, T) {
  const s = gangSpot(x, y, 30, 110, false) || { x, y }, c = spawnCrew(s.x, s.y, tcDef(), n); Object.assign(c, { moveT: 1e9, home: null, called: true, tc: true }); for (const e of c.members) { e.hp = e.max = Math.round(e.max * 1.6); } (T ? T.A : TC.A).push(c); if (c.members[0]) gsay(c.members[0], 'gangWar', true); return c;
}
const tcLive = c => GANG.crews.includes(c) && gangAlive(c.members).length > 0;
function tcPair(A, D) { for (const [M, O] of [[A, D], [D, A]]) for (const c of M) if (tcLive(c) && !(c.war && tcLive(c.war))) { const o = O.filter(tcLive).sort((a, b) => dist2(a.x, a.y, c.x, c.y) - dist2(b.x, b.y, c.x, c.y))[0]; c.war = o || null; if (o) c.moveT = 1e9; } }
function tcStop(won) {
  if (!TC.on) return; TC.on = false; TC.st = 0; for (const T of TC.T) { if (T.C) chaoDel(T.C); for (const c of T.A) { c.war = null; c.moveT = rr(6, 14); } } for (const c of TC.A) { c.war = null; c.moveT = rr(6, 14); } if (TC.HC) { chaoDel(TC.HC); TC.HC = null; } if (TURF.atk && TURF.atk.tc) TURF.atk = null; G.waypoint = null;
  const mine = TC.T.filter(T => zoneMine(T.z)).length; TC.T = []; TC.A = []; updateTcLabel(); TURF.atkT = Math.max(TURF.atkT, 420);
  if (won) return; bigMsg('ĐẠI CHIẾN KẾT THÚC', mine ? 'Chưa hạ được trụ sở, nhưng giữ lại ' + mine + ' khu' : 'Băng ' + GANG_DEFS[TC.foe].name + ' vẫn đứng vững', 'bad', 4); save();
}
function tcTick(dt) {
  chaoTick(dt); if (TC.fallen && (TC.fallen.t -= dt) <= 0) { const n = GANG_DEFS[TC.fallen.i].name; TC.fallen = null; if (G.state === 'play') gwarNews('Băng ' + n + ' gây dựng lại lực lượng ở trụ sở cũ'); }
  if (!TC.on || G.state !== 'play') return; if (ZG.on || HORDE.on || BRAWL.on || G.mission) { tcStop(false); return; }
  if (G.over) { if (!TC.dead) { TC.dead = true; TC.retry++; if (TC.retry >= 3) { tcStop(false); return; } } } else TC.dead = false;
  TC.t -= dt; TC.nT = (TC.nT || 0) - dt; const slow = TC.nT < 0; if (slow) TC.nT = 0.5; SE.wait = Math.max(SE.wait, 40);
  if (TC.st === 1) tcTake(dt, slow); else if (TC.st === 2) tcHold(dt, slow); else tcHQ(dt, slow);
}
function tcTook(T, quiet) { const z = T.z, was = GANG_DEFS[z.own]; if (quiet) { z.own = SIDE_ME; z.rest = true; G.zonesTaken = (G.zonesTaken || 0) + 1; gwarNews('Quân ta đã chiếm ' + z.name + (was ? ' từ băng ' + was.name : ''), true); sfxCash(); } else if (!zoneMine(z)) zoneTaken(z); T.ok = true; if (TURF.fight && TURF.fight.z === z) TURF.fight = null; const N = TC.T.filter(q => !zoneMine(q.z)).sort((a, b) => dist2(a.z.cx, a.z.cy, P.x, P.y) - dist2(b.z.cx, b.z.cy, P.x, P.y))[0]; if (N) tcGo(N.z.cx, N.z.cy); }
function tcTake(dt, slow) {
  for (const T of TC.T) {
    const z = T.z; if (zoneMine(z)) { if (!T.ok) tcTook(T); continue; } const d = dist(P.x, P.y, z.cx, z.cy);
    if (d < 620 && !T.near) { T.near = true; T.A.length = 0; for (let k = 0; k < (LOWEND ? 1 : 2); k++) tcAllies(z.cx + (P.x - z.cx) * 0.35, z.cy + (P.y - z.cy) * 0.35, 4, T); toast('Anh em đã tới ' + z.name + ', cùng đánh nào!', 3); }
    else if (d > 1500 && T.near) T.near = false;   // left it to the others
    if (T.near) {
      if (!slow) continue; const D = GANG.crews.filter(c => c.zg === z && !c.atk); if (D.length) T.seen = true; tcPair(T.A, D); for (const c of D) if (d < 420 && P.active && !P.car) c.hate = Math.max(c.hate, 20);
      T.p = Math.max(T.p, D.length ? 1 - D.reduce((n, c) => n + c.members.filter(e => !gangBeaten(e)).length, 0) / Math.max(1, D.reduce((n, c) => n + c.members.length, 0)) : 0);
      if (T.seen && !D.some(tcLive) && !(TURF.fight && TURF.fight.z === z)) tcTook(T); else if (T.seen && !T.A.some(tcLive) && !T.more) { T.more = true; tcAllies(P.x, P.y, 4, T); toast('Thêm anh em tới tiếp sức!', 2.4); }
    } else { T.p += T.sp * dt * (0.6 + Math.random() * 0.8); if (T.p >= 1) { if (Math.random() < 0.62) tcTook(T, true); else { T.p = 0.35; toast('Quân ta bị đẩy lùi ở ' + z.name + ', anh tới giúp!', 3.5); } } }
  }
  const n = TC.T.filter(T => zoneMine(T.z)).length; if (n < TC.T.length && TC.t > 0) return; if (n < Math.min(2, TC.T.length)) { tcStop(false); return; }
  TC.st = 2; TC.t = 9999; TC.q = TC.T.filter(T => zoneMine(T.z)).sort((a, b) => dist2(a.z.cx, a.z.cy, P.x, P.y) - dist2(b.z.cx, b.z.cy, P.x, P.y)).slice(0, 2).map(T => T.z); TC.w = 6; bigMsg('GIAI ĐOẠN 2: GIỮ KHU', 'Băng ' + GANG_DEFS[TC.foe].name + ' dồn quân phản công. Giữ lấy khu vừa chiếm!', 'bad', 4);
}
function tcHold(dt) {
  if (TURF.atk) { TURF.atk.tc = true; return; } if ((TC.w -= dt) > 0) return;
  const z = TC.q.shift(); if (z) { TC.w = 5; z.gd = z.gd || 0; TURF.fight = null; TURF.atk = { z, gi: TC.foe, t: 130, spawned: false, crews: [], tc: true }; bigMsg(z.name.toUpperCase() + ' BỊ PHẢN CÔNG', 'Tới giữ khu trong 2:10, anh em đang đợi', 'bad', 4); tcGo(z.cx, z.cy); return; }
  if (!TC.T.some(T => zoneMine(T.z))) { tcStop(false); return; }
  const H = TC.H; TC.st = 3; TC.t = 420; TC.s3 = 0; TC.more = false; BOSS[TC.foe].backT = 0; TC.HC = chaoAdd(H.x, H.y, { r: 420, wrecks: 2 }); tcGo(H.x, H.y); bigMsg('GIAI ĐOẠN 3: ĐÁNH TRỤ SỞ', 'Kéo hết quân tới trụ sở băng ' + GANG_DEFS[TC.foe].name + ', hạ đại ca của chúng!', 'bad', 5); sfxWanted();
}
function tcHQ(dt, slow) {
  const H = TC.H, d = dist(P.x, P.y, H.x, H.y), B = BOSS[TC.foe]; if (TC.t <= 0) { tcStop(false); return; } if (!slow) return;
  const D = GANG.crews.filter(c => c.hq === H || c.bossOf === H || c.tcD); if (B.e) TC.bossSeen = B.e;
  if (!TC.s3) { if (d < 640 && D.some(c => c.hq === H)) { TC.s3 = 1; TC.bossSeen = B.e; for (let k = 0; k < (LOWEND ? 1 : 2); k++) tcAllies(H.x + (P.x - H.x) * 0.45, H.y + (P.y - H.y) * 0.45, 5); toast('Tất cả xông lên!', 3); } return; }
  if (d > 1600) return; for (const c of D) if (d < 480 && !P.car && P.active) c.hate = Math.max(c.hate, 30); tcPair(TC.A, D.filter(c => !c.bossOf));
  const left = D.reduce((n, c) => n + (c.bossOf ? 0 : c.members.filter(e => !gangBeaten(e)).length), 0), all = Math.max(1, D.reduce((n, c) => n + (c.bossOf ? 0 : c.members.length), 0)), bd = !!TC.bossSeen && (gangBeaten(TC.bossSeen) || B.backT > 0); TC.left = left; TC.bd = bd;
  if (!TC.more && (left < all * 0.55 || bd)) { TC.more = true; const c = callBackup(GANG_DEFS[TC.foe], H.x, H.y, { hostile: true, force: true }); if (c) c.tcD = true; tcAllies(P.x, P.y, 4); toast('Hai bên đều gọi thêm người!', 3); }
  if (bd && left <= 2) tcWin(D);
}
function tcWin(D) {
  const i = TC.foe, H = TC.H, def = GANG_DEFS[i]; let n = 0; for (const z of ZONES) if (z.own === i || z.home === i && !zoneMine(z)) { z.own = SIDE_ME; z.rest = true; n++; } TC.fallen = { i, t: 900 }; BOSS[i].backT = 900; TC.won++;
  G.money += TC.PRIZE; sfxSuccess(); xpGain(400, 'thắng đại chiến'); repGain(60, true); gwarNews('Băng ' + def.name + ' tan rã. ' + n + ' khu về tay ' + (myGang() ? 'băng ' + myGang().name : 'anh'), true); bigMsg('THÀNH PHỐ ĐỔI CHỦ', 'Trụ sở băng ' + def.name + ' thất thủ · thêm ' + n + ' khu · +' + fmtMoney(TC.PRIZE), 'good', 6);
  // the ones who are left give up; the police come for them (6zza-duadem.js)
  const F = []; for (const c of D) for (const e of c.members) if (!e.gone && e.state !== 'down' && !e.inCar && F.length < 6) { F.push(arrQ(e.look, e.x, e.y, e.a, { o: { cap: !e.boss, capCol: def.cap } })); e.gone = true; }
  while (F.length < 3) { const s = freeSpotNear(H.x, H.y, 20, 70, false) || H; F.push(arrQ(gangLook(def), s.x, s.y, Math.random() * 6, { o: { cap: true, capCol: def.cap } })); } for (let k = 0; k < F.length; k += ARR_SEATS) if (!arrCall(F.slice(k, k + ARR_SEATS))) for (const q of F.slice(k, k + ARR_SEATS)) arrFlee(q);
  for (let k = 0; k < 40; k++) addPart('conf', P.x + rr(-14, 14), P.y + rr(-14, 14), rr(-18, 18), rr(-18, 18), 2.8, 1, { h: rr(22, 34), vh: -7, c: pick(['#ff5a7a', '#ffd34d', '#fff', '#7ad0ff']) }); tcStop(true); save();
}
function tcObjective() {
  if (!TC.on) return null; const mm = t => Math.floor(Math.ceil(t) / 60) + ':' + String(Math.ceil(t) % 60).padStart(2, '0'), h = '<b>Đại chiến ' + TC.st + '/3</b> · ';
  if (TC.st === 1) return [h + 'chiếm khu <b>' + TC.T.filter(T => zoneMine(T.z)).length + '/' + TC.T.length + '</b>', TC.T.map(T => T.z.name.replace('Khu ', '').toUpperCase() + ' ' + (zoneMine(T.z) ? 'XONG' : Math.round(Math.min(0.99, T.p) * 100) + '%')).join(' · ') + ' · ' + mm(TC.t)];
  if (TC.st === 2) { if (TURF.atk) return null; return [h + 'giữ khu vừa chiếm', 'ĐỊCH ĐANG KÉO TỚI']; }
  const d = dist(P.x, P.y, TC.H.x, TC.H.y); return [h + 'đánh trụ sở băng <b>' + GANG_DEFS[TC.foe].name + '</b>', TC.s3 ? (TC.bd ? 'ĐẠI CA ĐÃ GỤC' : 'HẠ ĐẠI CA') + ' · CÒN ' + (TC.left || 0) + ' TÊN · ' + mm(TC.t) : Math.round(d * 0.1) + ' M · ' + mm(TC.t)];
}
const tcShut = V => CHAO.list.length > 0 && chaoNear(V.x, V.y, 420);   // shops near the trouble are shut
function tcMap(c, pos, S0, u, mini, mapHit) {
  const on = TC.on ? TC.T.filter(T => !zoneMine(T.z)).map(T => [T.z.cx, T.z.cy, 'ĐẠI CHIẾN · ' + T.z.name.toUpperCase()]).concat(TC.st === 3 ? [[TC.H.x, TC.H.y, 'ĐẠI CHIẾN · TRỤ SỞ BĂNG ' + GANG_DEFS[TC.foe].name.toUpperCase()]] : []) : [];
  for (const [mx, my, t] of on) { const [x, y] = pos(mx, my); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue; tcIcon(c, x, y, (mini ? 0.75 : 1.05) * u * (1 + 0.1 * Math.sin(G.t * 5))); if (mapHit) mapHit(x, y, 13 * u, t); }
}
function tcIcon(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#b3141f'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.strokeStyle = '#ffd34d'; c.lineWidth = 1.7; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-5, -5); c.lineTo(5, 5); c.moveTo(5, -5); c.lineTo(-5, 5); c.stroke(); c.lineWidth = 1.8; c.beginPath(); c.moveTo(-5.4, 1.6); c.lineTo(-1.6, 5.4); c.moveTo(5.4, 1.6); c.lineTo(1.6, 5.4); c.stroke(); c.restore(); }
function updateTcLabel() { const b = document.getElementById('pWar'); if (b) b.textContent = TC.on ? 'DỪNG ĐẠI CHIẾN TOÀN THÀNH PHỐ' : 'ĐẠI CHIẾN TOÀN THÀNH PHỐ'; }
const tcSaveData = () => ({ w: TC.won, f: TC.fallen ? [TC.fallen.i, Math.round(TC.fallen.t)] : 0 });
function tcRestore(s) { if (TC.on) { TC.on = false; TC.st = 0; TC.T = []; TC.A = []; TC.HC = null; } for (const C of CHAO.list.slice()) chaoDel(C); s = s && typeof s === 'object' ? s : {}; TC.won = +s.w || 0; TC.fallen = Array.isArray(s.f) && s.f[0] >= 0 && s.f[0] < GANG_DEFS.length ? { i: Math.floor(s.f[0]), t: clamp(+s.f[1] || 0, 1, 900) } : null; if (TC.fallen) BOSS[TC.fallen.i].backT = TC.fallen.t; updateTcLabel(); }
