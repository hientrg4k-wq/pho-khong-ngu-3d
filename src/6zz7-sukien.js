/* ============ things that happen in the street ============
   Every few minutes one of three, near the player in the city: a wedding procession, a school letting
   out, a house on fire with a fire engine. Their people are a cast of their own (castP: drawn, not
   simulated as passers-by). G takes part: congratulate, lead the children over the road, hold a hose. */
const SE = { on: null, wait: 70, last: '', done: { cuoi: 0, truong: 0, chay: 0 } };
const SE_NAME = { cuoi: 'ĐÁM CƯỚI', truong: 'TAN TRƯỜNG', chay: 'CHÁY NHÀ' };
const angDiff = (a, b) => wrapAng(a - b);
/* ---------- the cast: people and cars that only play a part ---------- */
function castP(look, x, y, a, phase, moving, o) {
  if (!inView(x, y, 22)) return; const z = o && o.ez !== undefined ? o.ez : elevLow(x, y);
  person(look, x, y, a, o && o.pose || 'walk', phase, !!moving, Object.assign({ see: !o || o.mu === undefined, tm: G.t + (look._tm || (look._tm = Math.random() * 9)), ez: z }, o));
  if (!o || !o.noSh) qPush(QB.decN, x, z + 0.5, y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, 0.26);
}
// someone who walks through points: {look, x, y, a, sp, ph, mv}; true when there
function castGo(q, x, y, sp, dt) {
  const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); if (d < 1.5) { q.mv = false; return true; }
  sp = manPace(sp);
  const s = Math.min(d, sp * dt); q.x += dx / d * s; q.y += dy / d * s; q.a += angDiff(Math.atan2(dy, dx), q.a) * Math.min(1, dt * 8); q.ph += s * 0.17; q.mv = true; return false;
}
function castBar(x, y, S, text, col) { floatText(x, y, text, col || '#ffe08a'); }
/* ---------- a stretch of street near the player ---------- */
function seSpot(r0, r1, len) {
  const C = [];
  for (const e of edges) {
    if (e.land || e.noTraffic || e.bridge || e.deck) continue; const mx = (e.x0 + e.x1) / 2, my = (e.y0 + e.y1) / 2, d = dist(mx, my, P.x, P.y); if (d < r0 || d > r1) continue;
    const l = dist(e.x0, e.y0, e.x1, e.y1); if (l < 380 || l > 520 || elevTop(mx, my) > 1) continue; const dx = (e.x1 - e.x0) / l, dy = (e.y1 - e.y0) / l;
    for (const s of [-1, 1]) {
      const nx = -dy * s, ny = dx * s, r = regionAtPoint(mx + nx * 80, my + ny * 80), q = regionAtPoint(mx - nx * 80, my - ny * 80); if (!r || r.type !== 'block' || !q || q.type === 'water') continue;
      let ok = true; for (let u = -len; u <= len && ok; u += 12) for (const o of [48, 56]) if (solidAt(mx + dx * u + nx * o, my + dy * u + ny * o)) { ok = false; break; }
      if (!ok || CL.V.some(V => dist2(V.x, V.y, mx + nx * 60, my + ny * 60) < (len + 40) * (len + 40)) || SHOPS.some(V => dist2(V.x, V.y, mx + nx * 60, my + ny * 60) < 150 * 150) || TAGS.list.some(V => dist2(V.x, V.y, mx + nx * 60, my + ny * 60) < 60 * 60)) continue;
      C.push({ x: mx, y: my, dx, dy, nx, ny, d: Math.abs(d - 260) + Math.random() * 90, e });
    }
  }
  C.sort((a, b) => a.d - b.d); return C[0] || null;
}
const seAt = (S, u, o) => [S.x + S.dx * u + S.nx * o, S.y + S.dy * u + S.ny * o];
/* ---------- the props ---------- */
function seInit() {
  if (IM.seGate) return; const W = [1, 1, 1], pink = [0.95, 0.5, 0.62], red = [0.82, 0.1, 0.12], gold = [0.95, 0.76, 0.25], rnd = mulberry32(77), one = (n, f, k) => { const g = new Geo(); f(g); IM[n] = glInst(g, k || 8); };
  const flower = (g, x, y, z, r, c) => { g.ico ? g.ico(x, y, z, r, c, 0.8) : g.box(x - r, y - r, z - r, x + r, y + r, z + r, c); };
  // the wedding gate: an arch of flowers over the pavement (x along the walk, z across)
  one('seGate', g => { for (const s of [-1, 1]) g.box(-0.8, 0, s * 9.4 - 0.8, 0.8, 21, s * 9.4 + 0.8, [0.96, 0.94, 0.9]); for (let k = 0; k <= 44; k++) { const t = k / 44, a = Math.PI * t; let y, z; if (t < 0.28) { y = t / 0.28 * 20; z = -9.4; } else if (t > 0.72) { y = (1 - t) / 0.28 * 20; z = 9.4; } else { const b = Math.PI * (t - 0.28) / 0.44; y = 20 + Math.sin(b) * 5.5; z = -9.4 * Math.cos(b); } flower(g, (rnd() - 0.5) * 1.6, y + 0.6, z, 1.1 + rnd() * 0.7, [pink, W, red, [0.98, 0.85, 0.4], [0.35, 0.6, 0.3]][Math.floor(rnd() * 5)]); } g.box(-0.4, 21.6, -6.6, 0.4, 24.4, 6.6, red); });
  one('seTray', g => { g.cyl(0, 0, 0, 0.5, 2.1, 12, red, gold); g.cone ? g.cone(0, 0, 0.5, 3, 1.9, 12, red) : g.box(-1.6, 0.5, -1.6, 1.6, 2.6, 1.6, red); g.box(-0.3, 2.8, -0.3, 0.3, 3.6, 0.3, gold); }, 16);
  one('seBouq', g => { for (let k = 0; k < 9; k++) flower(g, (rnd() - 0.5) * 1.2, 0.6 + rnd() * 0.7, (rnd() - 0.5) * 1.3, 0.5, k % 3 ? pink : W); g.box(-0.2, -0.9, -0.2, 0.2, 0.5, 0.2, [0.3, 0.55, 0.3]); }, 8);
  one('seCarFl', g => { for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, x = Math.cos(a) * 3.4, z = Math.sin(a) * 2.6; flower(g, x, 0.6, z, 0.95, k % 4 === 0 ? red : k % 2 ? pink : W); } flower(g, 0, 0.8, 0, 1.6, red); }, 6);
  one('seSkirt', g => { const n = 14, R = [[9.4, 1.35], [7, 2.2], [3, 3.5], [0.3, 4.7]]; for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, p = (t, q) => [Math.cos(t) * q[1], q[0], Math.sin(t) * q[1]]; g.quad(p(a, R[i]), p(b, R[i]), p(b, R[i + 1]), p(a, R[i + 1]), [Math.cos((a + b) / 2), 0.25, Math.sin((a + b) / 2)], k % 2 ? W : [0.95, 0.95, 0.97]); } }, 4);
  one('seScarf', g => { g.tri([0.95, 14.2, -0.9], [0.95, 14.2, 0.9], [1.35, 12.2, 0], [0.86, 0.08, 0.1], [1, 0.1, 0]); g.box(-1.1, 14, -1.15, 0.95, 14.7, 1.15, [0.86, 0.08, 0.1]); }, 30);
  one('seSchool', g => { for (const s of [-1, 1]) { g.box(-1.6, 0, s * 13 - 1.6, 1.6, 24, s * 13 + 1.6, [0.93, 0.8, 0.45]); g.box(-2, 24, s * 13 - 2, 2, 25.4, s * 13 + 2, [0.75, 0.25, 0.18]); } g.box(-0.9, 21, -11.6, 0.9, 27.5, 11.6, [0.16, 0.36, 0.62]); for (let k = -10; k <= 10; k += 1.6) for (const s of [-1, 1]) if (Math.abs(k) > 5.4) g.box(-0.25, 0, k - 0.2, 0.25, 13, k + 0.2, [0.25, 0.42, 0.55]); }, 2);
  one('seHose', g => { g.cyl(0, 0, 0, 0.35, 3.2, 14, [0.8, 0.7, 0.3], [0.7, 0.2, 0.15]); }, 4);
}
/* ---------- start and stop ---------- */
function seBusy() { return TC.on || DP.on || ZG.on || HORDE.on || BRAWL.on || !!G.mission || G.stars > 0 || G.over || CUT.on || (typeof DBI !== 'undefined' && DBI.on) || KARA.on || !P.active; }
function seStart(kind, spot) {
  if (SE.on) seStop(); const S = spot || seSpot(120, 700, kind === 'cuoi' ? 120 : 70); if (!S) return false; seInit();
  const E = SE.on = { kind, S, t: 0, st: 0, folk: [], cars: [], joined: 0, x: S.x + S.nx * 54, y: S.y + S.ny * 54 }, lk = (o) => Object.assign({ skin: pick(SKINS), hair: pick(HAIRS), hat: false }, o), A = Math.atan2(S.dy, S.dx), add = (look, u, o, x) => { const [px, py] = seAt(S, u, o), q = Object.assign({ look, x: px, y: py, a: A, ph: 0, mv: false }, x); E.folk.push(q); return q; };
  E.A = A; E.F = Math.atan2(-S.ny, -S.nx);   // along the street; towards the road
  if (kind === 'cuoi') {
    add(lk({ shirt: '#1b2030', pants: '#1b2030', fem: false, rpn: 'eric' }), -96, 50.5, { r: 'groom', o: 50.5 }); add(lk({ shirt: '#fbfaf6', pants: '#fbfaf6', fem: true }), -96, 56.5, { r: 'bride', o: 56.5 });
    for (let k = 0; k < 6; k++) { const L = k % 2 ? Object.assign(vnDress('aodai'), { hat: false, shirt: '#c8203a', pants: '#f6f4ee' }) : lk({ shirt: '#f2efe6', pants: '#20242e', fem: false }); add(L, -112 - Math.floor(k / 2) * 14, k % 2 ? 57 : 50, { r: 'tray', o: k % 2 ? 57 : 50 }); }
    for (let k = 0; k < 6; k++) add(vnDress(k % 3 === 0 ? 'old' : k % 3 === 1 ? 'aodai' : 'x'), 34 + k * 7, k % 2 ? 60.5 : 45.5, { r: 'guest', o: k % 2 ? 60.5 : 45.5, a: A + Math.PI });
    for (const q of E.folk) q.look.pk = { h: [], b: null, n: null };
    for (let k = 0; k < 2; k++) { const [x, y] = seAt(S, 86 + k * 52, 38); const v = makeVehicle(k ? 'sedan' : 'sedan', x, y, A, { model: k ? undefined : 'sedan_lux', color: k ? '#c9ced6' : '#f4f1ea', role: 'parked' }); v.wed = k ? 1 : 2; v.keep = true; E.cars.push(v); }
  } else if (kind === 'truong') {
    for (let k = 0; k < 14; k++) { const b = k % 2; add(lk({ shirt: '#f7f7f4', pants: b ? '#1f2c4d' : '#26304a', fem: !!b, pk: { h: [], b: ['kPack', PK_COL[k % 8]], n: null } }), rr(-9, 9), 74, { r: 'kid', k, t0: k * 0.9 + rr(0, 0.8), st: 0 }); }
    for (let k = 0; k < 7; k++) { const L = vnDress(['x', 'old', 'xeom', 'aodai'][k % 4]); L.hat = k % 3 === 0; add(L, (k % 2 ? 1 : -1) * (26 + Math.floor(k / 2) * 14), 46, { r: 'par', a: E.F + Math.PI }); }
  } else {
    // the wall that burns: straight behind the pavement
    let w = null; for (const u of [0, 20, -20, 40, -40]) { const [x, y] = seAt(S, u, 56); for (let t = 6; t < 60; t += 4) if (solidAt(x + S.nx * t, y + S.ny * t, true)) { w = wallHit(x, y, S.nx, S.ny, t); if (w) { E.u = u; break; } } if (w) break; }
    if (!w) { SE.on = null; return false; } E.wx = w.x - S.nx * 1.5; E.wy = w.y - S.ny * 1.5; E.hp = 100; E.wat = 0; E.mine = 0;
    for (let k = 0; k < 5; k++) add(vnDress(k % 2 ? 'x' : 'old'), E.u - 62 + k * 7, 48 + (k % 2) * 8, { r: 'watch', a: A });
    // the fire engine comes by road
    const R = roadSpot(S.x, S.y, 330, 800, 'van', true) || roadSpot(S.x, S.y, 250, 1100, 'van', false), T = seAt(S, E.u + 52, 24);
    const v = makeVehicle('van', R ? R.x : T[0], R ? R.y : T[1], R ? R.a : A, { model: 'truck_fire', role: 'cuuhoa', driver: R ? 'ai' : null, color: '#c8161d' }); v.keep = true; v.siren = true; v.rider = { shirt: '#c98a1d', helmet: '#c8161d' }; if (R) v.ai = { kind: 'goto', T: { x: T[0], y: T[1], near: 60 }, via: [], aggr: 0.8, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, revDir: 1, stuckT: 0 }; E.cars.push(v); E.truck = v; E.T = T;
  }
  SE.last = kind; toast(kind === 'cuoi' ? '💒 Đám cưới rước dâu gần đây, ra chung vui nhé!' : kind === 'truong' ? '🏫 Tan trường rồi, đi đường nhớ nhường các cháu!' : '🔥 Cháy nhà gần đây! Xe cứu hỏa đang tới', 4); return true;
}
function seStop() {
  const E = SE.on; if (!E) return; SE.on = null; SE.wait = rr(110, 210);
  for (const v of E.cars) { if (v === P.car || !vehicles.includes(v)) { v.keep = false; continue; } v.keep = false; v.siren = false; v.hb = false; if (!v.dead) { v.driver = 'ai'; v.role = 'traffic'; aiInitRoute(v, null, null, 'traffic'); } }
}
/* ---------- every frame ---------- */
function seTick(dt) {
  if (G.state !== 'play') return; const E = SE.on;
  if (!E) {
    if (seBusy()) { SE.wait = Math.max(SE.wait, 25); return; } if ((SE.wait -= dt) > 0) return; SE.wait = 20; const h = (G.clock / 60) % 24; if (onMainland(P.x) || G.rain > 0.5) return;
    const L = []; if (h >= 10.6 && h < 11.8 || h >= 16.2 && h < 17.6) L.push('truong', 'truong', 'truong'); if (h >= 7 && h < 18) L.push('cuoi'); if (h >= 6 && h < 23) L.push('chay'); const K = L.filter(k => k !== SE.last); if (K.length) seStart(pick(K)); return;
  }
  const S = E.S, d = dist(P.x, P.y, E.x, E.y); E.t += dt; if (d > 1300 || E.t > 240 || ZG.on || HORDE.on) { seStop(); return; }
  ({ cuoi: seWed, truong: seSchool, chay: seFire })[E.kind](E, S, dt, d);
}
const seFold = (E, r) => E.folk.filter(q => q.r === r);
function seWed(E, S, dt, d) {
  const near = d < 420;
  if (E.st === 0) {   // the procession walks to the gate, once someone is there to see it
    if (!near && E.t < 60) { E.t = Math.min(E.t, 50); return; } const go = 15 * dt; let lead = 0;
    for (const q of E.folk) { if (q.r === 'guest') continue; const u = (q.x - S.x) * S.dx + (q.y - S.y) * S.dy, goal = q.r === 'tray' ? 6 - (112 - 96) - Math.floor(seFold(E, 'tray').indexOf(q) / 2) * 14 : 16; if (u < goal) { const [x, y] = seAt(S, Math.min(goal, u + 6), q.o); castGo(q, x, y, 15, dt); } else q.mv = false; if (q.r === 'bride') lead = u; }
    if (near && Math.floor(E.t * 1.6) !== Math.floor((E.t - dt) * 1.6)) { const v = vol(E.x, E.y); if (v > 0.03) { const M = [523, 659, 784, 659, 698, 880, 784, 0, 587, 698, 784, 698, 659, 587, 523, 0], f = M[Math.floor(E.t * 1.6) % 16]; if (f) tone(f, 0.42, 0.05 * v, 'triangle', 0, f, spat(E.x, E.y)); tone(131, 0.12, 0.06 * v, 'sine', 0, 80, spat(E.x, E.y)); } }
    if (lead > 13) { E.st = 1; E.t1 = 0; sfxSuccess(); }
  } else if (E.st === 1) {   // photographs under the gate, confetti
    E.t1 += dt; for (const q of E.folk) { q.mv = false; const f = q.r === 'groom' ? Math.PI / 2 * 0.5 : 0; q.a += angDiff(q.r === 'guest' ? E.A + Math.PI : E.A, q.a) * Math.min(1, dt * 4); q.act = q.r === 'guest' && Math.sin(G.t * 1.3 + q.x) > -0.2 ? 'wave' : q.r === 'groom' && Math.sin(G.t) > 0.5 ? 'wave' : null; q.emo = 'happy'; }
    if (Math.random() < dt * 26) { const [x, y] = seAt(S, rr(-6, 32), rr(44, 62)); addPart('conf', x, y, rr(-8, 8), rr(-8, 8), 2.6, 1, { h: rr(22, 30), vh: -8, c: pick(['#ff5a7a', '#ffd34d', '#fff', '#7ad0ff']) }); }
    if (E.t1 > 26) { E.st = 2; E.t1 = 0; }
  } else {   // into the car and off
    E.t1 += dt; const v = E.cars[0]; for (const q of E.folk) if (q.r === 'groom' || q.r === 'bride') { if (!q.in && v) { if (castGo(q, v.x - S.nx * (q.r === 'bride' ? -12 : 14), v.y - S.ny * (q.r === 'bride' ? -12 : 14), 17, dt) || E.t1 > 12) q.in = true; } } else { q.mv = false; q.act = 'wave'; }
    if (E.t1 > 13 && !E.left) { E.left = true; for (const w of E.cars) if (vehicles.includes(w) && w !== P.car && !w.dead) { w.driver = 'ai'; w.role = 'traffic'; aiInitRoute(w, null, null, 'traffic'); } }
    if (E.t1 > 34) seStop();
  }
}
function seSchool(E, S, dt, d) {
  const par = seFold(E, 'par'), kids = seFold(E, 'kid'); if (E.t < 0.1 && d < 420) kqBell(); let left = 0;
  for (const q of kids) {
    if (E.t < q.t0) { left++; continue; } if (q.st === 9) continue; left++;
    if (q.st === 0) { const [x, y] = seAt(S, (q.k % 5 - 2) * 3, 60); if (castGo(q, x, y, 24, dt)) q.st = E.cross ? 5 : 1; }
    else if (q.st === 1) {   // most have someone waiting; five wait to be led over the road
      if (q.k >= 9) { const [x, y] = seAt(S, (q.k - 11) * 6, 45); if (castGo(q, x, y, 20, dt)) q.a = E.F; if (E.lead) q.st = 5; }
      else { const p = par[q.k % par.length], o = q.k < 7 ? 4 : -5; if (castGo(q, p.x - Math.cos(p.a) * 0 + S.dx * o, p.y + S.dy * o + S.ny * 5, 28, dt)) { q.st = 2; q.t2 = rr(2, 5); p.act = 'wave'; } }
    } else if (q.st === 2) { if ((q.t2 -= dt) < 0) { q.st = 3; const p = par[q.k % par.length]; q.par = q.k < 7 ? p : null; p.act = null; p.go = p.go || (q.x - S.x) * S.dx + (q.y - S.y) * S.dy > 0 ? 1 : -1; } }
    else if (q.st === 3) { const p = q.par || par[q.k % par.length], u = (q.x - S.x) * S.dx + (q.y - S.y) * S.dy, g = p.go || 1; const [x, y] = seAt(S, u + g * 10, q.par ? 52 : 57); castGo(q, x, y, 17, dt); if (q.par) { const [a, b] = seAt(S, u + g * 10, 45.5); castGo(p, a, b, 17.5, dt); } if (Math.abs(u) > 175) { q.st = 9; if (q.par) p.gone = true; } }
    else if (q.st === 5) { const n = q.k - 9, lx = P.x - Math.cos(P.a) * (10 + n * 7), ly = P.y - Math.sin(P.a) * (10 + n * 7); if (dist(q.x, q.y, lx, ly) > 5) castGo(q, lx, ly, 40, dt); else q.mv = false; }
    else if (q.st === 6) { const [x, y] = seAt(S, (q.k - 11) * 9 + (q.k < 11 ? -120 : 120), -56); if (castGo(q, x, y, 20, dt)) q.st = 9; }
  }
  if (E.lead && !E.over) {   // traffic waits while they are on the road
    const o = (P.x - S.x) * S.nx + (P.y - S.y) * S.ny; for (const v of vehicles) if (v.driver === 'ai' && !v.siren) { const u = (v.x - S.x) * S.dx + (v.y - S.y) * S.dy, w = (v.x - S.x) * S.nx + (v.y - S.y) * S.ny; if (Math.abs(w) < 46 && Math.abs(u) < 130 && u * (v.vx * S.dx + v.vy * S.dy) < 0) { v.vx *= Math.exp(-dt * 6); v.vy *= Math.exp(-dt * 6); } }
    if (o < -47) { E.over = true; for (const q of kids) if (q.st === 5) q.st = 6; SE.done.truong++; G.money += 30000; xpGain(30, 'dắt các cháu qua đường'); floatText(P.x, P.y, '+30.000₫', '#8fe08a'); toast('Các cháu: Chúng cháu cảm ơn anh ạ!', 3); sfxSuccess(); save(); }
    if (P.car || dist(P.x, P.y, E.x, E.y) > 260) { E.lead = false; for (const q of kids) if (q.st === 5) q.st = 1; }
  }
  if (!left || E.t > 100 && !E.lead) seStop();
}
function kqBell() { const v = vol(SE.on.x, SE.on.y); for (let k = 0; k < 9; k++) tone(1760, 0.09, 0.07 * v, 'square', k * 0.11, 1700, spat(SE.on.x, SE.on.y)); }
function seFire(E, S, dt, d) {
  const v = E.truck, near = d < 700, pow = E.hp / 100;
  if (near && E.hp > 0) {
    if (Math.random() < dt * 20 * (0.3 + pow)) { const u = rr(-9, 9); addPart('fire', E.wx + S.dx * u, E.wy + S.dy * u, -S.nx * 6 + rr(-4, 4), -S.ny * 6 + rr(-4, 4), rr(0.35, 0.75), rr(5, 10) * (0.45 + pow * 0.7), { h: pick([24, 26, 40]) + rr(0, 5), vh: rr(18, 34) }); }
    if (Math.random() < dt * 11) smoke2(E.wx + S.dx * rr(-9, 9) - S.nx * 4, E.wy + S.dy * rr(-9, 9) - S.ny * 4, 38 + rr(0, 10), pow);
  }
  if (!E.fm) {
    // the engine is here (or could not get through: it stands there when nobody looks)
    const there = !vehicles.includes(v) || v.dead ? 'gone' : dist(v.x, v.y, E.T[0], E.T[1]) < 95 ? 'yes' : null;
    if (there === 'gone') { seStop(); return; }
    if (there || E.t > 38 && !inView(v.x, v.y, 60) && !inView(E.T[0], E.T[1], 60) || E.t > 60) {
      if (!there) { v.x = E.T[0]; v.y = E.T[1]; v.a = E.A; } v.vx = v.vy = v.w = 0; v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; E.fm = [];
      for (let k = 0; k < 3; k++) { const q = { look: { shirt: '#c98a1d', pants: '#8a6420', uni: true, skin: pick(SKINS), hair: '#111', hat: false, fem: false, pk: { h: [], b: null, n: null } }, x: v.x + S.nx * 16 - S.dx * k * 9, y: v.y + S.ny * 16 - S.dy * k * 9, a: E.A, ph: 0, mv: false, r: 'fm', k }; E.folk.push(q); E.fm.push(q); }
      toast('Lính cứu hỏa đã tới! Lại gần xe bấm ' + clKey().replace(' · ', '') + ' để cầm vòi giúp', 4);
    }
    if (near && Math.floor(E.t * 1.7) !== Math.floor((E.t - dt) * 1.7)) { const w = vol(v.x, v.y); if (w > 0.02) tone(Math.floor(E.t * 1.7) % 2 ? 640 : 880, 0.5, 0.07 * w, 'sawtooth', 0, Math.floor(E.t * 1.7) % 2 ? 620 : 900, spat(v.x, v.y)); }
    return;
  }
  let hoses = 0; for (const q of E.fm) { const [x, y] = seAt(S, E.u + (q.k - 1) * 16, 34 + (q.k === 1 ? 0 : 5)); if (E.hp <= 0) { if (E.t1 > 5) castGo(q, v.x + S.nx * 14, v.y + S.ny * 14, 15, dt); else { q.mv = false; q.act = 'wave'; } continue; } if (castGo(q, x, y, 34, dt)) { q.a += angDiff(Math.atan2(E.wy - q.y, E.wx - q.x), q.a) * Math.min(1, dt * 6); q.act = 'spray'; hoses++; seWater(E, q.x, q.y, q.a, dt); } }
  if (E.hose) { if (P.car || P.downT > 0 || dist(P.x, P.y, E.wx, E.wy) > 120) { E.hose = false; toast('Buông vòi nước'); } else { hoses += 3; E.mine += dt; P.a += angDiff(Math.atan2(E.wy - P.y, E.wx - P.x), P.a) * Math.min(1, dt * 8); CLP.act = 'spray'; CLP.actT = 0.2; seWater(E, P.x, P.y, P.a, dt, 1); } }
  if (hoses && E.hp > 0) { E.hp -= dt * hoses * 0.62; const w = vol(E.x, E.y); if (Math.random() < dt * 5 && w > 0.03) nz(0.35, 1800, 0.05 * w, 'bandpass', 0.6, spat(E.x, E.y)); if (E.hp <= 0) { E.hp = 0; E.t1 = 0; v.siren = false; E.hose = false; if (E.mine > 1) { const pay = 40000 + Math.min(80000, Math.round(E.mine / 20 * 8) * 10000); SE.done.chay++; G.money += pay; xpGain(50, 'chữa cháy'); floatText(P.x, P.y, '+' + fmtMoney(pay), '#8fe08a'); bigMsg('DẬP XONG LỬA', 'Cả phố cảm ơn anh · +' + fmtMoney(pay), 'good', 3); sfxSuccess(); save(); } else if (d < 500) toast('Lửa đã tắt, không ai bị thương'); } }
  if (E.hp <= 0) { E.t1 += dt; for (const q of E.folk) if (q.r === 'watch') { q.act = E.t1 < 8 ? 'wave' : null; q.emo = 'happy'; } if (E.t1 > 16) seStop(); }
}
function smoke2(x, y, h, k) { addPart('smoke', x, y, rr(-5, 5) + (G.wind || 0) * 7, rr(-5, 5), rr(1.6, 2.6), rr(5, 9), { g: 40 + (1 - k) * 80, grow: 14, h, vh: 16 }); }
function seWater(E, x, y, a, dt, big) { const n = Math.random() < dt * (big ? 70 : 34) ? 1 : 0; if (!n) return; const d = dist(x, y, E.wx, E.wy), T = Math.max(0.35, d / 105), u = rr(-7, 7); addPart('jet', x + Math.cos(a) * 8, y + Math.sin(a) * 8, (E.wx + E.S.dx * u - x - Math.cos(a) * 8) / T, (E.wy + E.S.dy * u - y - Math.sin(a) * 8) / T, T, big ? 3 : 2.2, { h: 12, vh: (18 + 0.5 * 60 * T * T) / T }); }
/* ---------- G ---------- */
function seHint() {
  const E = SE.on; if (!E || P.car || P.downT > 0) return null;
  if (E.kind === 'cuoi' && E.st < 2 && !E.joined && dist(P.x, P.y, ...seAt(E.S, 10, 54)) < 75) return clKey() + 'CHÚC MỪNG CÔ DÂU CHÚ RỂ · MỪNG 50.000₫';
  if (E.kind === 'truong' && !E.over && !E.lead && E.t > 13 && dist(P.x, P.y, ...seAt(E.S, 0, 48)) < 45) return clKey() + 'DẮT CÁC CHÁU QUA ĐƯỜNG';
  if (E.kind === 'truong' && E.lead && !E.over) return 'ĐI CHẬM SANG VỈA HÈ BÊN KIA';
  if (E.kind === 'chay' && E.fm && E.hp > 0) { if (E.hose) return 'ĐANG CHỮA CHÁY · CÒN ' + Math.ceil(E.hp) + '%'; if (dist(P.x, P.y, E.truck.x, E.truck.y) < 70 || dist(P.x, P.y, E.wx, E.wy) < 80) return clKey() + 'CẦM VÒI NƯỚC CHỮA CHÁY'; }
  return null;
}
function seAction() {
  const E = SE.on; if (!E || !seHint()) return false;
  if (E.kind === 'cuoi') { if (G.money < 50000) { toast('Anh chưa đủ 50.000₫ mừng cưới'); return true; } G.money -= 50000; E.joined = 1; SE.done.cuoi++; CLP.act = 'wave'; CLP.actT = 2; xpGain(25, 'chung vui đám cưới'); sfxCash(); toast('Cô dâu chú rể: Cảm ơn anh nhiều! Biếu anh hộp bánh cưới, hồi máu.', 3.5); P.hp = Math.min(PLAYER_HP, P.hp + PLAYER_HP * 0.4); for (let k = 0; k < 24; k++) addPart('conf', P.x + rr(-9, 9), P.y + rr(-9, 9), rr(-14, 14), rr(-14, 14), 2.4, 1, { h: rr(18, 30), vh: rr(0, 10), c: pick(['#ff5a7a', '#ffd34d', '#fff', '#7ad0ff']) }); save(); }
  else if (E.kind === 'truong') { if (!E.lead) { E.lead = true; toast('Các cháu bám theo anh. Xe hai bên đã dừng lại.', 3); } }
  else E.hose = !E.hose;
  return true;
}
/* ---------- the picture ---------- */
function seDraw() {
  const E = SE.on; for (const v of vehicles) if (v.wed && inView(v.x, v.y, 60)) { const c = Math.cos(v.a), s = Math.sin(v.a), x = v.wed === 2 ? 15 : 14; instPush(seIM('seCarFl'), v.x + c * x, (v.ez || 0) + (v._el || 0) + 9.6, v.y + s * x, v.a, 0, 0, v.wed === 2 ? 1 : 0.7, 1, 1, 1, 0); }
  if (!E) return; const S = E.S;
  const at = (q, f, h, m, k, r, g, b) => { const c = Math.cos(q.a), s = Math.sin(q.a); instPush(m, q.x + c * f, elevLow(q.x, q.y) + h, q.y + s * f, q.a, 0, 0, k || 1, r || 1, g || 1, b || 1, 0); };
  for (const q of E.folk) {
    if (q.in || q.gone || q.st === 9 || q.r === 'kid' && E.t < q.t0) continue; const o = { act: q.act && !q.mv ? q.act : null, emo: q.emo || 'calm' };
    if (q.r === 'kid') { o.scale = 0.68 + (q.k % 3) * 0.02; castP(q.look, q.x, q.y, q.a, q.ph, q.mv, o); if (inView(q.x, q.y, 12)) at(q, 0.1, -0.9 * o.scale - (q.mv ? 0.5 : 0), IM.seScarf, o.scale * 1.02); continue; }
    if (q.r === 'tray') o.act = 'serve'; if (q.r === 'fm') { o.helmet = '#c8161d'; o.vary = true; } else if (q.r === 'guest' || q.r === 'par' || q.r === 'watch') o.vary = true;
    castP(q.look, q.x, q.y, q.a, q.ph, q.mv, o); if (!inView(q.x, q.y, 20)) continue;
    if (q.r === 'tray') at(q, 4.6, 11.2, IM.seTray, 0.95); else if (q.r === 'bride') { at(q, 0, 0, IM.seSkirt, 1); at(q, 3.2, 9.8, IM.seBouq, 0.9); }
  }
  if (E.kind === 'cuoi') { const [x, y] = seAt(S, 24, 53); instPush(IM.seGate, x, 0, y, E.A, 0, 0, 1, 1, 1, 1, 0); }
  if (E.kind === 'truong') { const [x, y] = seAt(S, 0, 65.5); instPush(IM.seSchool, x, 0, y, E.F, 0, 0, 1, 1, 1, 1, 0); }
  if (E.kind === 'chay') {
    const f = 0.75 + Math.random() * 0.3, k = E.hp / 100; if (k > 0) { qPush(QB.decA, E.wx - S.nx * 20, 0.8, E.wy - S.ny * 20, 0, 190, 190, ...atCell(AT.pool), 1, 0.5, 0.18, 0.55 * f * k); qPush(QB.billA, E.wx - S.nx * 3, 34, E.wy - S.ny * 3, 70, ...atCell(AT.soft), 0, 1, 1, 0.45, 0.15, 0.4 * f * k); }
    const v = E.truck; if (E.fm) for (const [x, y] of [E.fm[1], E.hose ? P : null].filter(Boolean).map(q => [q.x, q.y])) { const l = dist(v.x, v.y, x, y); qPush(QB.decN, (v.x + x) / 2, 0.6, (v.y + y) / 2, Math.atan2(y - v.y, x - v.x), l, 1.6, ...atCell(AT.skid), 0.75, 0.68, 0.35, 0.95); }
  }
}
function seIM(n) { seInit(); return IM[n]; }
function fireLamps(v, lift) { if (!v.siren) return; const p = Math.floor(G.t * 7) % 2, c = Math.cos(v.a), s = Math.sin(v.a); for (const k of [-1, 1]) qPush(QB.billA, v.x + c * 20 - s * 6 * k, lift + 28, v.y + s * 20 + c * 6 * k, (p === (k > 0 ? 1 : 0)) ? 26 : 8, ...atCell(AT.soft), 0, 1, k > 0 ? 1 : 0.25, 0.2, k > 0 ? 0.15 : 1, 0.9); }
function seMap(c, pos, S0, u, mini, mapHit) {
  const E = SE.on; if (!E) return; const [x, y] = pos(E.x, E.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) return; seIcon(c, x, y, (mini ? 0.75 : 1) * u, E.kind); if (mapHit) mapHit(x, y, 13 * u, SE_NAME[E.kind] + ' · đang diễn ra');
}
function seIcon(c, x, y, s, k) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = k === 'chay' ? '#d62d1f' : k === 'cuoi' ? '#e85d8a' : '#1f7fc4'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.7; c.stroke(); c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k === 'chay' ? '🔥' : k === 'cuoi' ? '💒' : '🏫', 0, 0.8); c.restore(); }
