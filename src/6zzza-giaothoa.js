/* =====================================================================
   6zzza-giaothoa.js: the two worlds meet (người dùng yêu cầu: "anh muốn 2 bên có tương tác với nhau": đối đầu và giao thương).
   1. ĐỐI ĐẦU, GTH.R (one at a time): 'pho' a sect comes to the city for a gang's zone, the gang shoots back, the police come late;
      'dao' a gang drives over the avenue to rob a spirit vein of the sect that holds it. The sect's people are fighters of TNF.L with f.R = R;
      the gang's are ordinary crews whose c.war is R.crew (a crew-like thing around those fighters), the police raiders with clash = R.crew.
      Whom the player hits decides whose friend he is: GTH.rep = [the city's side, the sects' side], -50..100.
   2. GIAO THƯƠNG: linh thạch (GTH.lt), six goods GT_H bought on one side and sold on the other (prices change by the day and with the
      fighting), the stall CHỢ HAI CÕI in the city (GTH.spot) and Vạn Bảo Các on the island; đột phá: linh thạch for more linh lực.
   3. A few of the immortals' disciples walk among the city's people, city people visit the island (6zzz9-tutien.js tnFolk).
   Saved as `gt`. Nothing here depends on the renderer.
   ===================================================================== */
const GTH = { on: true, R: null, t: 200, hold: null, rep: [0, 0], lt: 0, dp: 0, hang: {}, n: { war: 0, win: 0, ban: 0 }, spot: null, walkT: 3, sayT: 20, hot: 0, last: '' };
// goods: [key, name, icon, whose (0 the city's, 1 the island's), price]
const GT_H = [['cafe', 'Cà phê rang', '☕', 0, 6000], ['dt', 'Điện thoại cũ', '📱', 0, 25000], ['sung', 'Thùng súng đạn', '🔫', 0, 60000], ['thao', 'Linh thảo', '🌿', 1, 8000], ['dan', 'Đan dược', '⚗️', 1, 28000], ['khi', 'Pháp khí', '🗡️', 1, 70000]];
const GT_SAY = ['Phàm nhân xây tháp cao thật!', 'Linh khí nơi này loãng quá.', 'Thần binh hai bánh kia chạy bằng gì nhỉ?', 'Đạo hữu, đường về Đại lộ Thông Thiên ở đâu?', 'Trà sữa? Đây là linh dược gì?'];
const gtDay = () => Math.floor(G.t / 420);
const gtHas = () => Object.values(GTH.hang).reduce((a, b) => a + b, 0), gtCap = () => { const v = P.lastCar; return v && !v.dead && v.type !== 'moto' && dist2(v.x, v.y, P.x, P.y) < 260 * 260 ? 14 : 6; };
// what one costs on a side (0 city, 1 island); sell: what the merchant pays
function gtPrice(q, side, sell) {
  let p = q[4] * (q[3] === side ? 1 : 1.6) * (0.86 + hash3(q[4], gtDay(), side + 11) % 1000 / 1000 * 0.32); if (G.t < GTH.hot && (q[0] === 'sung' || q[0] === 'khi' || q[0] === 'dan')) p *= 1.35;
  const r = GTH.rep[side]; p *= sell ? (q[3] === side ? 0.85 : 1) * (1 + r * 0.0015) : 1 - r * 0.0015; return Math.round(p / 100) * 100;
}
const gtLtPrice = () => Math.round(2500 * (0.8 + hash3(77, gtDay(), 5) % 1000 / 1000 * 0.5) / 100) * 100;
function gtStones(n, why) { if (!(n > 0)) return; GTH.lt += n; floatText(P.x, P.y - 20, '+' + n + ' linh thạch', '#8fe8ff'); }
function gtRep(k, n) { GTH.rep[k] = clamp(GTH.rep[k] + n, -50, 100); }
/* ---------- the stall in the city: a free piece of pavement near the start, looked for once ---------- */
function gtSpot() {
  if (GTH.spot) return GTH.spot; const X = 3010, Y = 3700; for (let r = 0; r < 900; r += 14) for (let k = 0; k < Math.max(1, r / 9); k++) { const a = k / Math.max(1, r / 9) * TAU, x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r; let ok = true; for (const [dx, dy] of [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22], [16, 16], [-16, 16], [16, -16], [-16, -16]]) if (solidAt(x + dx, y + dy) || circAt(x + dx, y + dy, 5) || surfaceAt(x + dx, y + dy) === SURF.water) { ok = false; break; } if (ok && !gangOnRoad(x, y) && !gangOnRoad(x + 18, y) && !gangOnRoad(x - 18, y) && !gangOnRoad(x, y + 18) && !gangOnRoad(x, y - 18)) return GTH.spot = { x, y, a: Math.PI / 2, look: { shirt: '#6a4a9c', pants: '#e6d7ff', skin: SKINS[1], hair: '#d8d8dc', fem: false, hat: false, tien: Object.assign(tnLook(4), { h: 1 }) } }; }
  return GTH.spot = { x: X, y: Y, a: 0, none: true };
}
const gtNear = () => { const S = GTH.spot; return S && !S.none && !P.car && dist2(P.x, P.y, S.x, S.y) < 34 * 34; };
function gtHint() { return gtNear() ? clKey() + 'CHỢ HAI CÕI' : null; }
function gtAction() { if (!gtNear()) return false; tnOpen('cho'); return true; }
/* the list of the market (called by tnRender). side: where he stands */
function gtRender(row, buy, info, fm) {
  const side = TNP.on ? 1 : 0, cap = gtCap(), n = gtHas(); info('Tiền: ' + fmtMoney(G.money) + ' · linh thạch: ' + GTH.lt + ' · hàng: ' + n + '/' + cap + (cap > 6 ? ' (có cốp xe)' : '') + '. Mua bên này, bán bên kia' + (G.t < GTH.hot ? '. Đang giao tranh: súng, pháp khí, đan dược tăng giá!' : '.'));
  for (const q of GT_H) { const k = q[0], h = GTH.hang[k] || 0, p = gtPrice(q, side, true); if (h) row('BÁN ' + q[1].toUpperCase() + ' · ' + fmtMoney(p), 'đang có ' + h + (q[3] === side ? ' · hàng bên này, bán rẻ lắm' : ' · bán được giá'), () => { GTH.hang[k]--; G.money += p; GTH.n.ban += q[3] !== side ? 1 : 0; if (q[3] !== side && GTH.n.ban % 5 === 0) { gtRep(side, 2); xpGain(10, 'Buôn hai cõi'); } sfxCash(); tnRender(); }, q[3] !== side); }
  for (const q of GT_H) if (q[3] === side) { const p = gtPrice(q, side); row('MUA ' + q[1].toUpperCase() + ' · ' + fm(p), 'bên kia trả khoảng ' + fmtMoney(gtPrice(q, 1 - side, true)), () => { if (gtHas() >= gtCap()) { toast(cap > 6 ? 'Cốp xe đầy rồi' : 'Tay xách đầy rồi · đỗ ô tô gần đây thì chở được nhiều hơn', 2.5); sfxEmpty(); return; } buy(p, () => { GTH.hang[q[0]] = (GTH.hang[q[0]] || 0) + 1; }); }, false, G.money < p); }
  const lp = gtLtPrice(); if (GTH.lt > 0) { const m = Math.min(10, GTH.lt); row('ĐỔI ' + m + ' LINH THẠCH · ' + fmtMoney(lp * m), 'hôm nay ' + fmtMoney(lp) + ' một viên', () => { GTH.lt -= m; G.money += lp * m; sfxCash(); tnRender(); }); }
  row('MUA 5 LINH THẠCH · ' + fm(Math.round(lp * 6.5)), 'dùng để đột phá', () => buy(Math.round(lp * 6.5), () => { GTH.lt += 5; }), false, G.money < lp * 6.5); gtBreak(row);
}
function gtBreak(row) { const c = 20 + GTH.dp * 10; row(GTH.dp >= 10 ? 'ĐỘT PHÁ · ĐÃ VIÊN MÃN' : 'ĐỘT PHÁ TẦNG ' + (GTH.dp + 1) + ' · ' + c + ' LINH THẠCH', 'linh lực nhiều thêm 10 mãi mãi', () => { if (GTH.dp >= 10) return; if (GTH.lt < c) { toast('Cần ' + c + ' linh thạch · đang có ' + GTH.lt, 2); sfxEmpty(); return; } GTH.lt -= c; GTH.dp++; sfxSuccess(); chvPlay(2645, P.x, P.y, { s: 1.4, k: 1 }); tnRender(); }, false, GTH.lt < c); }
/* ---------- the raids ---------- */
const gtFree = () => GTH.on && !ZG.on && !BRAWL.on && !HORDE.on && !TC.on && !DP.on && !DBI.on && !G.mission && !G.over && P.active && P.downT <= 0;
function gtCrew(k, F) { const S = TTM[k]; return { gt: true, members: F, x: 0, y: 0, war: null, clash: null, hate: 0, def: { name: S.n, shirt: S.c, pants: S.t, tag: S.col, idx: -1, weap: [] } }; }
function gtStart(kind, quiet) {
  if (GTH.R || !gtFree()) return false; const few = LOWEND; let R;
  if (kind === 'pho') {   // the nearest zone of a gang, not under the player's feet
    let z = null, bd = 1e9; for (const q of ZONES) if (q.own !== SIDE_ME && GANG_DEFS[q.own]) { const d = Math.abs(dist(P.x, P.y, q.cx, q.cy) - 420); if (d < bd) { bd = d; z = q; } } if (!z || bd > 2600) return false;
    const k = TNP.me >= 0 && Math.random() < 0.4 ? TNP.me : Math.random() < 0.65 ? 1 : pick([0, 2]), s = gangSpot(z.cx, z.cy, 0, 60, false) || freeSpotNear(z.cx, z.cy, 0, 90, false); if (!s) return false; R = { kind, z, g: z.own, k, x: s.x, y: s.y };
  } else { const V = TNV.filter(q => !(q.rob > G.t)).sort((a, b) => dist2(a.x, a.y, TIEN.gate.x, TIEN.y) - dist2(b.x, b.y, TIEN.gate.x, TIEN.y))[Math.random() < 0.7 ? 0 : 1]; if (!V) return false; R = { kind, V, g: G.gang >= 0 && Math.random() < 0.4 ? G.gang : Math.floor(Math.random() * GANG_DEFS.length), k: V.own, x: V.x, y: V.y }; if (!GANG_DEFS[R.g]) R.g = 0; if (TNW.on) tnWarEnd(); TNW.t = 160; }
  R.F = []; R.C = []; R.U = []; R.cars = []; R.dmg = [0, 0]; R.t = 0; R.cop = kind === 'pho' ? rr(22, 34) : 1e9; const D = GANG_DEFS[R.g], S = TTM[R.k];
  const crew = (x, y, n) => { const c = spawnCrew(x, y, D, n); Object.assign(c, { moveT: 1e9, home: null, called: true, gtR: R }); R.C.push(c); return c; };
  if (kind === 'pho') {
    const a = rr(0, TAU); for (let i = 0; i < (few ? 1 : 2); i++) crew(R.x + (i ? 40 : -20), R.y + (i ? 24 : 0), 4);
    for (let i = 0; i < (few ? 4 : 6); i++) { const s = freeSpotNear(R.x + Math.cos(a) * 190, R.y + Math.sin(a) * 190, 0, 90, false) || freeSpotNear(R.x, R.y, 90, 220, false); if (s) gtFighter(R, s.x, s.y); }
  } else {
    const gx = TIEN.gate.x + 70; for (let i = 0; i < (few ? 1 : 2); i++) { const c = crew(gx, TIEN.y, 4); c.members.forEach((e, j) => { e.x = gx + i * 34 + j * 6; e.y = TIEN.y + (j - 1.5) * 26 + i * 8; }); }
    for (let i = 0; i < 2; i++) { const v = makeVehicle(i ? 'sedan' : 'van', TIEN.gate.x - 40, TIEN.y + (i ? 34 : -34), 0, { role: 'parked', sleep: true, color: D.shirt }); R.cars.push(v); }
    for (const f of TNF.L) if (f.sect === R.k && !f.lead) { f.R = R; f.V = R.V; R.F.push(f); } while (R.F.length < (few ? 4 : 6)) gtFighter(R, R.x + rr(-60, 60), R.y + rr(-60, 60)).back = true;
  }
  if (!R.F.length || !R.C.some(c => c.members.length)) { gtClear(R); return false; }
  R.crew = gtCrew(R.k, R.F); R.crew.x = R.x; R.crew.y = R.y; for (const c of R.C) { c.war = R.crew; c.x = R.x; c.y = R.y; }
  GTH.R = R; GTH.n.war++; GTH.hot = G.t + 500; const far = dist(P.x, P.y, R.x, R.y); R.say = kind === 'pho' ? S.s + ' kéo sang đánh băng ' + D.name + ' ở ' + R.z.name : 'Băng ' + D.name + ' sang cướp linh mạch ' + R.V.n; if (!quiet && far < 1500) toast('⚔️ ' + R.say, 4);
  const e = R.C[0].members[0]; if (e) say(e, 'gangTien', true); return true;
}
function gtFighter(R, x, y) { const f = tnFighter(R.k, x, y); f.R = R; f.gt = true; f.hp = f.max = 420; f.big = rr(1, 5); R.F.push(f); return f; }
// whom a fighter of the raid can go for besides the other sects (tnFightTick, tnBoltTick, tnFoeBlow)
function gtFoes(R) { const o = []; for (const c of R.C) for (const e of c.members) if (e.state !== 'down' && !e.gone && !e.inCar) o.push(e); for (const u of R.U) if (u.state !== 'down' && !u.gone) o.push(u); return o; }
function gtHit(e, dmg, dx, dy) { if (e.kind === 'gang' || e.kind === 'police' || e.kind === 'leaver') gangHurt(e, dmg, dx, dy, 'tien'); }
function gtHelp(R, side, dmg) { if (R && R === GTH.R) R.dmg[side] += dmg; }   // side: whom he helped, 0 the gang, 1 the sect
function gtTick(dt) {
  if (P.active && !GTH.spot && G.t > 8) gtSpot(); gtWalkers(dt);
  if (GTH.hold && (G.t > GTH.hold.t || GTH.hold.z.own === SIDE_ME)) { for (const f of GTH.hold.F) f.gone = true; GTH.hold = null; }
  for (let i = TNF.L.length - 1; i >= 0; i--) if (TNF.L[i].gone) TNF.L.splice(i, 1);
  const R = GTH.R; if (!R) { if (!TNP.gift || G.stars > 1 || !gtFree() || G.state !== 'play') return; if ((GTH.t -= dt) <= 0) { GTH.t = rr(420, 760); if (!gtStart(TNP.on ? 'dao' : 'pho')) GTH.t = 60; } return; }
  R.t += dt; const g = gtFoes(R).filter(e => e.kind === 'gang').length, s = R.F.filter(f => f.st !== 'down').length, d = dist(P.x, P.y, R.x, R.y);
  if (R.kind === 'pho' && R.t > R.cop && !R.U.length && g && s) gtCops(R);
  if (d > 3200 || G.over || ZG.on || BRAWL.on || HORDE.on) { gtClear(R); return; }
  if (R.t > 2 && (!s || !g || R.t > 130)) gtEnd(R, !s ? 0 : !g ? 1 : s * 2 >= g * 1.4 ? 1 : 0);
}
function gtCops(R) {
  R.cop = 1e9; for (let i = 0; i < (LOWEND ? 2 : 4); i++) { const s = freeSpotNear(R.x, R.y, 200, 330, true) || freeSpotNear(R.x, R.y, 260, 400, false); if (!s) continue; const e = makeAlly('police', s.x, s.y, copLook(), { hp: 110, max: 110, inf: true, spd: 124, state: 'raid', clash: R.crew }); allyGive(e, pick(['pistol', 'smg', 'rifle'])); R.U.push(e); raiders.push(e); }
  if (R.U.length) say(R.U[0], 'copGo', true);
}
function gtEnd(R, won) {   // won: 0 the gang, 1 the sect
  const S = TTM[R.k], D = GANG_DEFS[R.g], near = dist(P.x, P.y, R.x, R.y) < 1300, side = R.dmg[1] > R.dmg[0] ? 1 : 0, mine = R.dmg[side] >= 80 && R.dmg[side] > R.dmg[1 - side] * 1.5;
  let t = won ? S.s + (R.kind === 'pho' ? ' đánh bật băng ' + D.name + ' ở ' + R.z.name : ' giữ được linh mạch ' + R.V.n) : 'Băng ' + D.name + (R.kind === 'pho' ? ' đẩy lui ' + S.s : ' cướp sạch linh mạch ' + R.V.n);
  if (mine) { gtRep(side, won === side ? 12 : 4); gtRep(1 - side, -8); if (won === side) { GTH.n.win++; xpGain(30, 'Giao tranh hai cõi'); if (side) { gtStones(18); if (R.k === TNP.me) tnMerit(35); t += ' · +18 linh thạch'; } else { G.money += 45000; sfxCash(); if (G.gang === R.g) repGain(10); t += ' · băng trả công ' + fmtMoney(45000); } } }
  if (near || mine) toast(t, 4); GTH.last = t; if (won && R.kind === 'pho') { const F = R.F.filter(f => f.gt && f.st !== 'down').slice(0, 3); GTH.hold = { z: R.z, k: R.k, x: R.x, y: R.y, t: G.t + 200, F }; if (R.k === TNP.me) gtStones(6); chvPlay(4945, R.x, R.y, { s: 2.4, light: 1 }); }
  if (!won && R.kind === 'dao') R.V.rob = G.t + 200; if (won && R.kind === 'pho') { const e = R.F.find(f => f.st !== 'down'); if (e) R.w = e; } gtClear(R); save();
}
function gtClear(R) {
  const keep = GTH.hold ? GTH.hold.F : []; for (const c of R.C) { if (c.war === R.crew) c.war = null; c.gtR = null; c.moveT = R.kind === 'dao' ? 1e9 : rr(5, 12); if (R.kind === 'dao') { c.x = TIEN.gate.x + 60; c.y = TIEN.y; } }
  for (const u of R.U) { u.clash = null; if (u.state !== 'down') { u.kind = 'leaver'; u.state = 'leave'; } }
  for (const f of R.F) { f.R = null; f.foe = null; if (f.gt && !keep.includes(f)) { if (f.st === 'down') f.goneT = G.t + 6; else { f.leave = true; f.goneT = G.t + 9; } } else if (f.gt) { f.guard = { x: R.x, y: R.y }; } else f.V = null; } if (GTH.R === R) GTH.R = null;
}
// disciples among the people of the city: two or three walkers near him wear the robe; a word when he comes by
function gtWalkers(dt) {
  if ((GTH.walkT -= dt) > 0 || TNP.on || !P.active) return; GTH.walkT = 4; let n = 0; for (const p of peds) if (p.look && p.look.tien) n++;
  if (n < (LOWEND ? 1 : 3) && TNP.gift) for (let i = 0; i < 12; i++) { const p = peds[Math.floor(Math.random() * peds.length)]; if (!p || p.job || p.role !== 'ped' || p.state !== 'walk' || p.kid || p.look.nv || p.look.ao || inView(p.x, p.y, 30)) continue; const k = Math.floor(Math.random() * TNR.length); p.look = Object.assign({}, p.look, { shirt: TNR[k][1], pants: TNR[k][2], hair: '#15110f', hat: false, tien: Object.assign(tnLook(k), { h: 1 }) }); break; }
  if (G.t > GTH.sayT) for (const p of peds) if (p.look && p.look.tien && p.state === 'walk' && dist2(p.x, p.y, P.x, P.y) < 80 * 80) { GTH.sayT = G.t + 45; pedSay(p, pick(GT_SAY)); break; }
}
/* ---------- map, saving ---------- */
function gtMap(c, pos, S0, u, mini, mapHit) {
  const put = (X, Y, ic, col, tip) => { const [x, y] = pos(X, Y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; trIcon(c, x, y, u * (mini ? 0.8 : 1), ic, col); if (mapHit) mapHit(x, y, 13 * u, tip); };
  const S = GTH.spot, R = GTH.R; if (S && !S.none) put(S.x, S.y, '🏮', 'rgba(106,74,156,0.95)', 'Chợ hai cõi · mua bán với Cõi Tu Tiên'); if (R) put(R.x, R.y, '⚔️', TTM[R.k].col, R.say); else if (GTH.hold) put(GTH.hold.x, GTH.hold.y, '💠', TTM[GTH.hold.k].col, TTM[GTH.hold.k].s + ' đang giữ chỗ này');
}
// from SỰ KIỆN
function gtCall(kind) { if (GTH.R) { G.waypoint = { x: GTH.R.x, y: GTH.R.y }; toast('⚔️ ' + GTH.R.say, 3); return; } if (!gtFree()) { toast('Xong việc đang làm đã', 2); return; } if (kind === 'dao' && !TNP.on && !tnGo()) return; if (kind === 'dao') tnTick(0.02); if (gtStart(kind)) { if (dist(P.x, P.y, GTH.R.x, GTH.R.y) > 250) G.waypoint = { x: GTH.R.x, y: GTH.R.y }; } else toast(kind === 'pho' ? 'Quanh đây không có khu nào của băng · vào thành phố đã' : 'Chưa kéo quân được, thử lại sau', 3); }
function gtSaveData() { return { l: GTH.lt, d: GTH.dp, r: GTH.rep.map(Math.round), h: GTH.hang, n: GTH.n }; }
function gtRestore(d) {
  if (GTH.R) gtClear(GTH.R); Object.assign(GTH, { R: null, hold: null, t: 200, lt: 0, dp: 0, rep: [0, 0], hang: {}, n: { war: 0, win: 0, ban: 0 }, hot: 0 }); for (const V of TNV) V.rob = 0; if (!d || typeof d !== 'object') return; const I = (v, a, b) => clamp(Number.isFinite(+v) ? Math.floor(+v) : 0, a, b);
  GTH.lt = I(d.l, 0, 1e6); GTH.dp = I(d.d, 0, 10); if (Array.isArray(d.r)) GTH.rep = [I(d.r[0], -50, 100), I(d.r[1], -50, 100)]; for (const q of GT_H) { const n = I(d.h && d.h[q[0]], 0, 14); if (n) GTH.hang[q[0]] = n; } for (const k in GTH.n) GTH.n[k] = I(d.n && d.n[k], 0, 1e6);
}
