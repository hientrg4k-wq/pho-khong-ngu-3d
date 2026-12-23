/* ============ ĐẠI DỊCH ZOMBIE NHIỀU NGÀY: the epidemic ============
   (người dùng yêu cầu: nâng cấp sự kiện lớn) DP.N days and nights round one street of the city, the chốt.
   By day (dpDay): one more quarter has fallen. There are people stuck in it to bring back (walk up to them,
   they follow; a car stopping by takes them) and crates to pick up; a crate pays for two road blocks at the
   chốt (G at a marked place). By night (dpNight): the dead come up the street from both ends, soldiers, gang
   men and the rescued hold the chốt with the player. The camp falling loses the night: another quarter goes
   and the day starts over. The last night the zombie king comes; with it down every quarter is free again.
   The day reached is saved (dp): a game loaded later goes on from that day's morning. */
const DP = { on: false, N: 4, day: 1, ph: '', t: 0, S: null, Q: [], res: 0, sup: 0, hp: 100, fails: 0, folk: [], box: [], fol: [], camp: [], def: [], slots: [], king: null, clock: null, saved: null, won: 0, kills: 0, PRIZE: 1000000, DAYPAY: 150000, ONE: 20000 };
const DP_DAY = 170, dpNightLen = () => 85 + DP.day * 15, dpCap = () => (LOWEND ? 13 : 24) + DP.day * 2;
const dpZAlive = f => { let n = 0; for (const z of zombies) if (z.dp && z.state !== 'dead' && (!f || z.dp === f)) n++; return n; };
function dpCan() { return !DP.on && P.active && !G.over && !G.mission && !ZG.on && !HORDE.on && !BRAWL.on && !DBI.on && !TC.on && G.stars === 0; }
function dpStart() {
  if (!dpCan()) return false; if (SE.on) seStop(); if (DD.on) ddStop(true); cuuInit();
  const s = DP.saved, S = (s && dpSpotAt(s.x, s.y)) || seSpot(60, 900, 118) || seSpot(60, 1900, 118); if (!S) return false;
  Object.assign(DP, { on: true, S, A: Math.atan2(S.dy, S.dx), day: s ? s.d : 1, res: s ? s.r : 0, sup: s ? s.s : 2, fails: s ? s.f : 0, hp: 100, kills: 0, folk: [], box: [], fol: [], camp: [], def: [], king: null, clock: [G.clockLock], wx: WEATHER.lock, saved: null });
  // quarters, the nearest first but not on top of the chốt: one more falls every night
  DP.order = ZONES.map(z => ({ z, d: dist(z.cx, z.cy, S.x, S.y) })).filter(q => q.d > 520).sort((a, b) => a.d - b.d).slice(0, DP.N + 3).map(q => q.z); DP.Q = DP.order.slice(0, Math.min(DP.order.length, DP.day + DP.fails));
  DP.slots = []; for (const u of [-104, 104]) for (const o of [-51, -17, 17, 51]) { const [x, y] = seAt(S, u, o); if (!solidAt(x, y)) DP.slots.push({ x, y, u, o, bar: null }); }
  DP.shut = nodes.filter(n => !n.noTraffic && (n.id === S.e.a || n.id === S.e.b)); for (const n of DP.shut) n.noTraffic = true;
  DP.tent = seAt(S, -34, 56); DP.fire = seAt(S, 6, 14); DP.C = [];
  for (let k = 0; k < Math.min(10, 3 + Math.floor(DP.res / 2)); k++) dpCampAdd(k); dpDay(true); updateDpLabel(); return true;
}
// the same street again after loading
function dpSpotAt(x, y) { for (const e of edges) { if (e.land || e.noTraffic || e.bridge || e.deck) continue; const mx = (e.x0 + e.x1) / 2, my = (e.y0 + e.y1) / 2; if (Math.abs(mx - x) + Math.abs(my - y) > 6) continue; const l = dist(e.x0, e.y0, e.x1, e.y1), dx = (e.x1 - e.x0) / l, dy = (e.y1 - e.y0) / l; return { x: mx, y: my, dx, dy, nx: -dy, ny: dx, e }; } return null; }
function dpCampAdd(k) { const S = DP.S, u = -60 + (k % 5) * 13, o = (k < 5 ? 46 : 60), [x, y] = seAt(S, u, o); DP.camp.push({ look: Object.assign(vnDress(k % 3 ? 'x' : 'old'), { hat: false }), x, y, a: Math.atan2(-S.ny, -S.nx) + Math.sin(k * 7) * 0.7, ph: 0, mv: false, k }); }
function dpEnd(won) {
  if (!DP.on) return; DP.on = false; DP.ph = ''; for (const n of DP.shut) n.noTraffic = false; for (const C of DP.C) chaoDel(C); DP.C = []; G.clockLock = DP.clock[0]; WEATHER.lock = DP.wx; G.waypoint = null;
  for (const z of zombies) if (z.dp && z.state !== 'dead') { if (inView(z.x, z.y, 40)) { z.state = 'dead'; z.deadT = 0; } else z.remove = true; } if (KING.e && KING.e.dp) KING.e = null;
  for (const e of DP.def) { e.story = false; e.post = null; e.state = 'leave'; e.kind = 'leaver'; e.removeT = 0; } for (const b of BARS) if (b.dp) b.hp = 0; DP.def = []; DP.folk = []; DP.box = []; DP.fol = []; DP.camp = []; DP.king = null; updateDpLabel();
  if (won) { DP.saved = null; DP.won++; G.money += DP.PRIZE; xpGain(500, 'dập tắt đại dịch'); repGain(40, true); sfxSuccess(); bigMsg('DẬP TẮT ĐẠI DỊCH', 'Hạ zombie chúa, cứu ' + DP.res + ' người · +' + fmtMoney(DP.PRIZE), 'good', 6); for (let k = 0; k < 40; k++) addPart('conf', P.x + rr(-14, 14), P.y + rr(-14, 14), rr(-18, 18), rr(-18, 18), 2.8, 1, { h: rr(22, 34), vh: -7, c: pick(['#ff5a7a', '#ffd34d', '#fff', '#7ad0ff']) }); }
  save();
}
const dpSave = () => ({ d: DP.day, r: DP.res, s: DP.sup, f: DP.fails, x: Math.round(DP.S.x), y: Math.round(DP.S.y) });
function dpQuit() { DP.saved = dpSave(); const d = DP.day; dpEnd(false); toast('Tạm dừng chống dịch · lần sau tiếp tục từ ngày ' + d, 4); }
/* ---------- the day ---------- */
function dpDay(first) {
  DP.ph = 'day'; DP.t = DP_DAY; DP.hp = 100; DP.said = {}; const Q = DP.zone = DP.order[Math.min(DP.order.length - 1, DP.day - 1 + DP.fails)]; DP.Q = DP.order.slice(0, Math.min(DP.order.length, DP.day + DP.fails));
  for (const z of zombies) if (z.dp && z.state !== 'dead') { z.state = 'dead'; z.deadT = 0; for (let k = 0; k < 4; k++) addPart('fire', z.x + rr(-4, 4), z.y + rr(-4, 4), rr(-10, 10), rr(-10, 10), rr(0.4, 0.8), rr(4, 7)); }
  for (const C of DP.C) chaoDel(C); DP.C = [chaoAdd(Q.cx, Q.cy, { wrecks: 2 })].filter(Boolean);
  // the people stuck there, and the crates
  DP.folk = []; DP.box = []; const at = (r0, r1) => { for (let k = 0; k < 24; k++) { const p = randomSidewalkPoint(r0, r1, Q.cx, Q.cy, null); if (p && !onMainland(p.x) && !solidAt(p.x, p.y) && seaD(p.x, p.y) < -40) return p; } return freeSpotNear(Q.cx, Q.cy, 10, 90, false) || { x: Q.cx, y: Q.cy }; };
  for (let k = 0; k < 4; k++) { const p = at(20 + k * 30, 200 + k * 60); DP.folk.push({ look: Object.assign(vnDress(['x', 'old', 'aodai', 'x'][k]), { hat: false }), x: p.x, y: p.y, a: Math.random() * 6, ph: 0, mv: false, st: 0, k }); }
  for (let k = 0; k < 5; k++) { const p = k < 4 ? at(30, 420) : (([x, y]) => ({ x, y }))(seAt(DP.S, 60, 53)); DP.box.push({ x: p.x, y: p.y }); }
  for (const c of GANG.crews) if (DP.Q.includes(c.zg) && !c.members.some(e => inView(e.x, e.y, 40))) for (const e of c.members) e.gone = true;   // its gang has fled
  DP.zT = 0; tcGo(Q.cx, Q.cy); if (typeof G.clockLock !== 'number') G.clockLock = 390;
  bigMsg('ĐẠI DỊCH · NGÀY ' + DP.day + '/' + DP.N, Q.name + ' đã thất thủ · cứu 4 người kẹt lại, nhặt vật tư, dựng chốt trước khi trời tối', first ? 'zom' : 'good', 5); if (first) sfxWanted(); DP.saved = null; save();
}
function dpDayTick(dt) {
  const Q = DP.zone, d = dist(P.x, P.y, Q.cx, Q.cy); G.clockLock = 390 + (1 - Math.max(0, DP.t) / DP_DAY) * 720; DP.t -= dt;
  // the dead who stay in the fallen quarter, also by day
  if (d < 900 && (DP.zT -= dt) < 0) { DP.zT = 1.6; if (dpZAlive('q') < 5 + DP.day * 2) { const s = freeSpotNear(Q.cx, Q.cy, 60, 330, true); if (s && dist(s.x, s.y, P.x, P.y) > 150) { const z = spawnZombie(s.x, s.y, Math.random() < 0.14 ? 'runner' : 'walker'); z.dp = 'q'; z.roam = true; } } }
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y, slow = !P.car || P.car.speed < 45;
  for (const q of DP.folk) {
    if (q.st === 0) {
      const near = dist(q.x, q.y, px, py); q.act = near < 260 ? 'wave' : 'cower'; q.emo = 'scared'; if (near < 300) q.a += angDiff(Math.atan2(py - q.y, px - q.x), q.a) * Math.min(1, dt * 4);
      if (near < (P.car ? 70 : 32) && slow && P.active && !G.over) { q.st = 1; q.act = null; DP.fol.push(q); sfxBeep(true); toast('Người dân: Cảm ơn anh! Cho tôi theo về chốt với! (' + DP.fol.length + ' người theo anh)', 3); const L = DP.folk.filter(o => o.st === 0).sort((a, b) => dist2(a.x, a.y, px, py) - dist2(b.x, b.y, px, py))[0]; tcGo(L ? L.x : DP.S.x, L ? L.y : DP.S.y); }
    }
  }
  DP.fol.forEach((q, i) => {
    if (P.car) { if (q.in) { q.x = px; q.y = py; return; } if (dist(q.x, q.y, px, py) < 34 && P.car.speed < 60) { q.in = true; sfxDoor(); return; } if (dist(q.x, q.y, px, py) < 420) castGo(q, px, py, dist(q.x, q.y, px, py) > 60 ? 112 : 58, dt); else { q.mv = false; q.act = 'wave'; } return; }
    if (q.in) { q.in = false; const a = P.a + Math.PI / 2 + i; q.x = P.x + Math.cos(a) * 12; q.y = P.y + Math.sin(a) * 12; if (solidAt(q.x, q.y)) { q.x = P.x; q.y = P.y; } }
    q.act = null; const a = P.a + Math.PI + (i % 2 ? 0.4 : -0.4), r = 12 + i * 8, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r, k = dist(q.x, q.y, x, y); if (k > 700) { q.x = x; q.y = y; } else if (k > 7) castGo(q, x, y, k > 60 ? 78 : 40, dt); else q.mv = false;
  });
  // brought back to the chốt
  if (DP.fol.length && dist(px, py, DP.S.x, DP.S.y) < 110) { const n = DP.fol.length, m = n * DP.ONE; for (const q of DP.fol) { q.st = 2; q.in = false; DP.res++; if (DP.camp.length < 14) { dpCampAdd(DP.camp.length); } } DP.fol = []; G.money += m; sfxCash(); floatText(P.x, P.y, '+' + fmtMoney(m), '#8fe08a'); xpGain(20 * n, 'cứu dân'); toast('Đưa ' + n + ' người về chốt an toàn', 3); }
  for (let k = DP.box.length - 1; k >= 0; k--) { const b = DP.box[k]; if (dist(b.x, b.y, px, py) < (P.car ? 38 : 24)) { DP.box.splice(k, 1); DP.sup += 2; for (const g of GUNS) if (P.ammo[g] > 0) P.ammo[g] += Math.round(WEAP[g].pick * 0.6); sfxPickup(); toast('Vật tư: +2 rào chắn và ít đạn · có ' + DP.sup, 2.4); } }
  if (DP.t < 30 && !DP.said.dusk) { DP.said.dusk = 1; tcGo(DP.S.x, DP.S.y); bigMsg('TRỜI SẮP TỐI', 'Về chốt trong 30 giây, dựng nốt rào chắn', 'bad', 3.4); sfxBeep(true); }
  if (DP.t <= 0) dpNight();
}
function dpSlot() { let b = null, bd = 34 * 34; for (const s of DP.slots) { if (s.bar && s.bar.hp > s.bar.max * 0.6 && BARS.includes(s.bar)) continue; const d = dist2(s.x, s.y, P.x, P.y); if (d < bd) { bd = d; b = s; } } return b; }
function dpBuild(s, free) { if (s.bar && BARS.includes(s.bar)) s.bar.hp = s.bar.max; else { s.bar = { x: s.x, y: s.y, a: DP.A, hp: 420, max: 420, hitT: 0, dp: true }; BARS.push(s.bar); } if (!free) DP.sup--; }
/* ---------- the night ---------- */
function dpNight() {
  const S = DP.S, last = DP.day >= DP.N; DP.ph = 'night'; DP.T = dpNightLen(); DP.t = DP.T; DP.hp = 100; DP.zT = 0; DP.sayT = 0; DP.king = null; DP.kT = 0; tcGo(S.x, S.y);
  for (const q of DP.fol) { q.st = 2; DP.res++; } DP.fol = []; DP.box = [];
  // the rescued have put up what they could
  let f = Math.min(4, Math.floor(DP.res / 3)); for (const s of DP.slots) if (f > 0 && !(s.bar && BARS.includes(s.bar))) { dpBuild(s, true); f--; }
  // the defenders: soldiers and gang men in turn, between the two lines
  DP.def = DP.def.filter(e => soldiers.includes(e) && e.state !== 'down'); const n = (LOWEND ? 4 : 6) + Math.min(4, DP.day) - DP.def.length;
  for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, [x, y] = seAt(S, s * (72 - (k >> 2) * 14), ((k >> 1) % 2 ? 1 : -1) * (12 + (k >> 2) * 12)), gang = k % 3 === 2, def = tcDef(), e = spawnSoldier(x, y, { post: { x, y, a: DP.A + (s > 0 ? 0 : Math.PI) }, state: 'guard', story: true, weapon: gang ? 'smg' : pick(['rifle', 'rifle', 'shotgun']), hp: 300, max: 300 }); if (gang) { e.look = gangLook(def); e.mil = false; e.capCol = def.cap; } e.dpDef = true; DP.def.push(e); }
  P.ammo.pistol = Math.max(P.ammo.pistol || 0, 60); if (!isGun(P.weapon)) equipBest();
  bigMsg(last ? 'ĐÊM CUỐI' : 'ĐÊM THỨ ' + DP.day, last ? 'Giữ chốt tới cùng, zombie chúa sẽ tới' : 'Zombie kéo tới chốt từ hai đầu phố. Trụ tới sáng!', 'zom', 4.4); sfxWave();
}
function dpNightSpawn(kind) {
  const S = DP.S, E = nodes.filter(n => !n.land && dist(n.x, n.y, S.x, S.y) > 300 && dist(n.x, n.y, S.x, S.y) < 720 && !inView(n.x, n.y, 40)); let c = E.length ? pick(E) : null;
  if (!c) { const s = pick([-1, 1]), [x, y] = seAt(S, s * rr(420, 560), rr(-20, 20)); c = { x, y }; } if (solidAt(c.x, c.y)) return null;
  const z = kind === 'king' ? spawnKing(c.x, c.y) : spawnZombie(c.x + rr(-14, 14), c.y + rr(-14, 14), kind); z.dp = 'n'; z.roam = false; z.born = G.t; z.march = true; z.heardT = 60; z.hx = S.x + S.dx * rr(-50, 50); z.hy = S.y + S.dy * rr(-50, 50); return z;
}
function dpNightTick(dt) {
  const S = DP.S, last = DP.day >= DP.N, k = 1 - Math.max(0, DP.t) / DP.T; G.clockLock = (1140 + Math.min(1, k) * 590) % 1440; DP.t -= dt; DP.kT -= dt;
  const n = dpZAlive('n'); if (DP.t > 0 || DP.king) if ((DP.zT -= dt) < 0) { DP.zT = rr(0.5, 1.1) * (LOWEND ? 1.7 : 1) * (1.15 - DP.day * 0.07); if (n < dpCap() * (0.55 + k * 0.45)) { const r = Math.random(); dpNightSpawn(r < 0.03 + DP.day * 0.012 ? 'tank' : r < 0.2 + DP.day * 0.05 ? 'runner' : 'walker'); } }
  if (last && k > 0.55 && !DP.king && !DP.kDone) { const z = dpNightSpawn('king'); if (z) { DP.king = z; bigMsg('ZOMBIE CHÚA ĐÃ TỚI', 'Hạ nó là hết đại dịch!', 'zom', 4); sfxGroan(z.x, z.y, true); } }
  // each keeps on towards the chốt; those who get to the tents tear at them
  let hit = 0; for (const z of zombies) { if (z.dp !== 'n' || z.state === 'dead') continue; if (z.heardT < 5) { z.heardT = 40; z.hx = S.x + S.dx * rr(-50, 50); z.hy = S.y + S.dy * rr(-50, 50); } if (dist2(z.x, z.y, S.x, S.y) < 70 * 70) hit += z.king ? 5 : z.kind === 'tank' ? 2.5 : 1; if (dist2(z.x, z.y, S.x, S.y) > 1100 * 1100 && !inView(z.x, z.y, 30)) z.remove = true; }
  if (hit) { DP.hp -= Math.min(6, hit) * 0.62 * dt; if (DP.sayT <= 0) { DP.sayT = 14; toast('Zombie lọt vào chốt! Đẩy chúng ra', 2.6); } } else DP.hp = Math.min(100, DP.hp + dt * 0.35); DP.sayT -= dt;
  if (DP.hp <= 0) { dpFall(); return; } if (DP.t > 0 || DP.king && DP.king.state !== 'dead' && !DP.king.remove) return; if (last && !DP.kDone) { if (!DP.king) { DP.t = 5; return; } DP.kDone = true; }
  if (last) { dpEnd(true); return; } dpDawn();
}
function dpDawn() { const m = DP.DAYPAY + DP.day * 25000; G.money += m; sfxSuccess(); xpGain(120, 'giữ chốt qua đêm'); toast('Trời sáng! Chốt vẫn đứng vững · +' + fmtMoney(m), 4); DP.day++; DP.fails = Math.min(DP.fails, 2); G.clockLock = 390; dpDay(); }
function dpFall() { DP.fails++; for (const b of BARS) if (b.dp) b.hp = 0; for (const z of zombies) if (z.dp === 'n' && z.state !== 'dead' && z !== P) z.remove = !inView(z.x, z.y, 20) || z.remove; sfxFail(); if (DP.fails >= 3) { bigMsg('THÀNH PHỐ THẤT THỦ', 'Chốt vỡ 3 lần. Vào SỰ KIỆN để chống dịch lại từ đầu', 'bad', 5); dpEnd(false); return; } bigMsg('CHỐT BỊ VỠ', 'Mất thêm một khu · làm lại ngày ' + DP.day + ', còn ' + (3 - DP.fails) + ' lần', 'bad', 4.4); DP.sup = Math.max(1, Math.floor(DP.sup / 2)); G.clockLock = 390; dpDay(); }
function dpKing() { DP.kDone = true; dpEnd(true); }   // from kingDown (6l-horde.js)
/* ---------- every frame ---------- */
function dpTick(dt) {
  if (G.state !== 'play') return; if (!DP.on) return; if (ZG.on || HORDE.on || BRAWL.on || G.mission) { dpQuit(); return; }
  NZ.nextT = Math.max(NZ.nextT, 30); SE.wait = Math.max(SE.wait, 40); const S = DP.S, d = dist(P.x, P.y, S.x, S.y); WEATHER.lock = DP.ph === 'night' ? 'cloudy' : 'clear';
  if (d < 900) { if (Math.random() < dt * 12) addPart('fire', DP.fire[0] + rr(-3, 3), DP.fire[1] + rr(-3, 3), rr(-4, 4), rr(-4, 4), rr(0.35, 0.7), rr(3, 6), { h: 4, vh: rr(12, 22) }); for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v !== P.car && v.driver === 'ai' && v.role === 'traffic' && !v.mission && !v.keep && dist2(v.x, v.y, S.x, S.y) < 260 * 260) { if (!inView(v.x, v.y, 50)) removeVehicle(k); else if (((v.x - S.x) * S.dx + (v.y - S.y) * S.dy) * (v.vx * S.dx + v.vy * S.dy) < 0) { v.vx *= Math.exp(-dt * 6); v.vy *= Math.exp(-dt * 6); } } } }
  if (DP.ph === 'day') dpDayTick(dt); else dpNightTick(dt);
}
/* ---------- G, the line at the top ---------- */
function dpHint() {
  if (!DP.on || P.car || P.downT > 0) return null; const s = dpSlot(); if (s) return DP.sup > 0 ? clKey() + (s.bar && BARS.includes(s.bar) ? 'SỬA RÀO CHẮN' : 'DỰNG RÀO CHẮN') + ' · CÒN ' + DP.sup + ' VẬT TƯ' : 'HẾT VẬT TƯ · NHẶT THÙNG HÀNG Ở KHU NHIỄM';
  if (DP.ph === 'day' && !DP.fol.length && dist(P.x, P.y, ...DP.fire) < 34) return clKey() + 'ĐÃ SẴN SÀNG, CHỜ TRỜI TỐI'; return null;
}
function dpAction() { if (!DP.on || !dpHint()) return false; const s = dpSlot(); if (s) { if (DP.sup <= 0) return true; dpBuild(s); sfxThud(s.x, s.y); CLP.act = 'serve'; CLP.actT = 0.8; toast('Đã dựng rào · còn ' + DP.sup + ' vật tư'); return true; } DP.t = Math.min(DP.t, 1); fadeFlash(); return true; }
function dpObjective() {
  if (!DP.on) return null; const mm = t => Math.floor(Math.max(0, Math.ceil(t)) / 60) + ':' + String(Math.max(0, Math.ceil(t)) % 60).padStart(2, '0'), b = DP.slots.filter(s => s.bar && BARS.includes(s.bar)).length;
  if (DP.ph === 'day') { const left = DP.folk.filter(q => q.st === 0).length; return ['<b>Đại dịch · ngày ' + DP.day + '/' + DP.N + '</b> · ' + (DP.fol.length ? 'đưa <b>' + DP.fol.length + '</b> người về chốt' : left ? 'cứu <b>' + left + '</b> người ở ' + DP.zone.name : 'dựng chốt chờ đêm'), 'VẬT TƯ ' + DP.sup + ' · RÀO ' + b + '/' + DP.slots.length + ' · TỐI SAU ' + mm(DP.t)]; }
  return ['<b>Đêm ' + DP.day + '/' + DP.N + '</b> · ' + (DP.king && DP.king.state !== 'dead' ? 'hạ <b>zombie chúa</b>' : 'giữ chốt tới sáng'), 'CHỐT ' + Math.ceil(DP.hp) + '% · RÀO ' + b + ' · CÒN ' + dpZAlive('n') + ' ZOMBIE' + (DP.t > 0 ? ' · SÁNG SAU ' + mm(DP.t) : '')];
}
/* ---------- the picture ---------- */
function dpDraw() {
  if (!DP.on) return; cuuInit(); const S = DP.S;
  for (const q of DP.folk) if (q.st < 2 && !q.in) castP(q.look, q.x, q.y, q.a, q.ph, q.mv, { act: q.mv ? null : q.act, emo: q.emo || 'scared' });
  for (const b of DP.box) if (inView(b.x, b.y, 30)) { instPush(IM.cuBox, b.x, elevLow(b.x, b.y), b.y, b.x % 3, 0, 0, 1.3, 1, 1, 1, 0.12 + 0.1 * Math.sin(G.t * 4)); qPush(QB.decA, b.x, 0.75 + elevLow(b.x, b.y), b.y, 0, 44, 44, ...atCell(AT.ring), 1, 0.8, 0.3, 0.55); }
  if (!inView(S.x, S.y, 200)) return;
  const [tx, ty] = DP.tent; instPush(IM.cuTent, tx, 0, ty, DP.A, 0, 0, 0.62, 1, 1, 1, 0); for (let k = 0; k < 5; k++) { const [x, y] = seAt(S, -48 + k * 7, 62); instPush(IM.cuBox, x, 0, y, k, 0, 0, 1, 1, 1, 1, 0); }
  for (const q of DP.camp) castP(q.look, q.x, q.y, q.a, 0, false, { act: DP.ph === 'night' ? (q.k % 2 ? 'cower' : null) : null, emo: DP.ph === 'night' ? 'scared' : 'calm', vary: true });
  const f = 0.75 + 0.25 * Math.sin(G.t * 8) * Math.sin(G.t * 4.7); qPush(QB.decA, DP.fire[0], 0.8, DP.fire[1], 0, 210, 210, ...atCell(AT.pool), 1, 0.62, 0.28, (DP.ph === 'night' ? 0.55 : 0.12) * f);
  chaoInit(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; instPush(IM.chTyre, DP.fire[0] + Math.cos(a) * 5, 0, DP.fire[1] + Math.sin(a) * 5, a, 0, 0, 0.7, 1, 1, 1, 0); }
  if (!P.car) for (const s of DP.slots) if (!(s.bar && BARS.includes(s.bar))) qPush(QB.decA, s.x, 0.75, s.y, 0, 30, 30, ...atCell(AT.ring), 1, 0.8, 0.3, 0.35 + 0.25 * Math.sin(G.t * 4));
}
function dpMap(c, pos, S0, u, mini, mapHit) {
  if (!DP.on) return; const put = (mx, my, f, t) => { const [x, y] = pos(mx, my); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; f(x, y); if (mapHit && t) mapHit(x, y, 13 * u, t); }, s = (mini ? 0.75 : 1.05) * u;
  for (const z of DP.Q) put(z.cx, z.cy, (x, y) => dpIcon(c, x, y, s, 'zom'), 'KHU NHIỄM · ' + z.name.toUpperCase()); put(DP.S.x, DP.S.y, (x, y) => dpIcon(c, x, y, s, 'chot'), 'CHỐT CHỐNG DỊCH');
  for (const q of DP.folk) if (q.st === 0) put(q.x, q.y, (x, y) => { c.fillStyle = '#4dff9a'; c.strokeStyle = '#04341a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 4.5 * s, 0, TAU); c.fill(); c.stroke(); }, 'NGƯỜI CẦN CỨU'); for (const b of DP.box) put(b.x, b.y, (x, y) => { c.fillStyle = '#ffb23e'; c.strokeStyle = '#3a2400'; c.lineWidth = 1.5; c.fillRect(x - 4 * s, y - 4 * s, 8 * s, 8 * s); c.strokeRect(x - 4 * s, y - 4 * s, 8 * s, 8 * s); }, 'THÙNG VẬT TƯ');
}
function dpIcon(c, x, y, s, k) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = k === 'chot' ? '#1f6f43' : '#5c1f8a'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.strokeStyle = k === 'chot' ? '#dfffe9' : '#b6ff4d'; c.lineWidth = 1.7; c.stroke(); c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k === 'chot' ? '⛺' : '🧟', 0, 0.8); c.restore(); }
function updateDpLabel() { const b = document.getElementById('pDich'); if (b) b.textContent = DP.on ? 'TẠM DỪNG CHỐNG DỊCH' : DP.saved ? 'CHỐNG DỊCH TIẾP · NGÀY ' + DP.saved.d : 'BẮT ĐẦU CHỐNG DỊCH'; }
const dpSaveData = () => DP.on ? dpSave() : DP.saved;
function dpRestore(s) {
  if (DP.on) { const m = DP.day; DP.on = false; for (const n of DP.shut) n.noTraffic = false; DP.C = []; G.clockLock = DP.clock[0]; WEATHER.lock = DP.wx; DP.def = []; DP.day = m; }
  const n = (v, a, b) => Number.isFinite(+v) ? clamp(Math.floor(+v), a, b) : a; DP.saved = s && typeof s === 'object' && s.d ? { d: n(s.d, 1, DP.N), r: n(s.r, 0, 99), s: n(s.s, 0, 60), f: n(s.f, 0, 2), x: +s.x || 0, y: +s.y || 0 } : null; updateDpLabel();
}
/* ---------- the two rows of SỰ KIỆN ---------- */
(() => {
  const on = (id, f) => document.getElementById(id).addEventListener('click', () => { sfxClick(); f(); });
  on('pWar', () => { if (TC.on) { closePause(); tcStop(false); return; } closePause(); if (!tcStart()) toast(TC.fallen ? 'Chưa có băng nào đủ mạnh để đánh lúc này' : 'Bây giờ chưa mở đại chiến được'); });
  on('pDich', () => { closePause(); if (DP.on) dpQuit(); else if (!dpStart()) toast('Quanh đây không lập chốt được. Anh vào phố trong thành phố rồi thử lại nhé!', 3.5); });
})();
