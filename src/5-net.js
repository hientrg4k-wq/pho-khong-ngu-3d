/* =========================================================
   Online play: everyone who has the page open shares one city.
   Uses the artifact `room` capability; presence only, so every
   admitted viewer can take part. Traffic and people stay local.
   ========================================================= */
const PCOLS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2', '#ff922b', '#3bc9db', '#f783ac'];
const EMOTES = ['Chào cả nhà!', 'Đua không?', 'Theo tui nè!', 'Ha ha ha', 'Cứu với!'];
const VNAME = { moto: 'xe máy', hatch: 'ô tô', sedan: 'ô tô', taxi: 'taxi', sport: 'xe thể thao', van: 'xe tải', bus: 'xe buýt', police: 'xe cảnh sát' };
const NET = { room: null, live: false, myPeer: null, remotes: new Map(), sendT: 0, lastSent: '', nick: '', col: 0, exN: 0, exX: 0, exY: 0, emN: 0, emK: 0, myEm: null, myEmT: 0, keep: null, lobbyMs: 25000, shN: 0, shA: 0, shW: 0, hitN: 0, hits: [], lastHitBy: '', lastHitT: 0 };
function cleanNick(s) {
  let out = '';
  for (const ch of String(s || '')) {
    const c = ch.codePointAt(0);
    if (c < 32 || (c >= 127 && c <= 159) || c === 173 || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2060 && c <= 0x206f) || c === 0xfeff) continue;
    out += ch;
  }
  return out.replace(/\s+/g, ' ').trim().slice(0, 16);
}
(function () {
  let nick = '', col = -1;
  try { nick = localStorage.getItem('pkn-nick') || ''; col = parseInt(localStorage.getItem('pkn-col') || '-1', 10); } catch (e) { /* storage unavailable */ }
  NET.nick = cleanNick(nick) || ('Tay lái ' + (10 + Math.floor(Math.random() * 90)));
  NET.col = col >= 0 && col < PCOLS.length ? col : Math.floor(Math.random() * PCOLS.length);
  try { localStorage.setItem('pkn-col', String(NET.col)); } catch (e) { /* ignore */ }
})();
const fnum = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

async function netInit() {
  const C = window.claude;
  if (!C || typeof C.use !== 'function') return;
  let room = null;
  try { room = await C.use('room'); } catch (e) { room = null; }
  if (!room) return;
  NET.room = room;
  try {
    room.onConnection(c => { NET.live = !!c; onlineUI(); }, () => netShutdown());
    room.onPeers(ch => netPeers(ch), () => netShutdown());
  } catch (e) { netShutdown(); return; }
  onlineUI(); fillKeys();
}
function netShutdown() {
  NET.room = null; NET.live = false;
  for (const k of [...NET.remotes.keys()]) removeRemote(k);
  onlineUI();
}
function netPeers(ch) {
  const now = performance.now(), seen = new Set();
  for (const p of ch.peers) {
    if (p.isMe && p.sameTab) { NET.myPeer = p.peer; continue; }
    if (p.isMe || p.kind !== 'viewer') continue;
    seen.add(p.peer);
    let r = NET.remotes.get(p.peer);
    if (!r) {
      r = { peer: p.peer, nick: 'Người chơi', col: PCOLS[0], mode: 't', raw: 't', zm: false, w: 0, shN: undefined, hitSeq: undefined, dmgT: -9, dmgW: 0, x: 0, y: 0, a: 0, vx: 0, vy: 0, sx: 0, sy: 0, sa: 0, svx: 0, svy: 0, st: now, init: false, pres: null, ghost: null, phase: 0, hkT: 0, em: null, emT: 0, emId: undefined, exN: undefined, race: null, rc: null, stars: 0, money: 0, vt: 'sedan', vc: '#888888', down: false, pass: false, hitT: -9 };
      NET.remotes.set(p.peer, r);
    }
    if (r.pres !== p.presence) { r.pres = p.presence; applyPresence(r, p.presence, now); }
  }
  for (const k of [...NET.remotes.keys()]) if (!seen.has(k)) removeRemote(k);
  onlineUI();
}
function netMode(r) { return r.raw === 't' ? 't' : (r.zm || ZG.on) ? 'z' : r.raw; }
function removeRemote(k) { const r = NET.remotes.get(k); if (!r) return; removeGhost(r); NET.remotes.delete(k); }
function parseRace(a) {
  if (!Array.isArray(a) || a.length !== 7) return null;
  const v = a.map(x => fnum(x, NaN));
  if (!v.slice(0, 6).every(isFinite)) return null;
  const [i, s, n0, n1, t, j, h] = v;
  if ((n0 | 0) !== n0 || n0 < 0 || n0 >= nodes.length || !nodes[n0].nb.includes(n1)) return null;
  return { i: i | 0, s: s | 0, n0, n1, t, j, h: h === 1 ? 1 : 0 };
}
function applyPresence(r, pr, now) {
  if (!pr || pr.v !== 1) { r.raw = r.mode = 't'; return; }
  r.nick = (typeof pr.n === 'string' && cleanNick(pr.n)) || 'Người chơi';
  r.col = PCOLS[clamp(fnum(pr.c, 0) | 0, 0, PCOLS.length - 1)];
  r.raw = ['c', 'f', 'x', 't'].includes(pr.m) ? pr.m : 't'; r.zm = pr.zm === 1; r.mode = netMode(r);
  r.vt = typeof pr.vt === 'string' && VDEF[pr.vt] ? pr.vt : 'sedan';
  r.vc = typeof pr.vc === 'string' && /^#[0-9a-f]{6}$/i.test(pr.vc) ? pr.vc : '#888888';
  if (r.raw === 'c' || r.raw === 'f') {
    r.sx = clamp(fnum(pr.x, r.sx), WORLD.x0 - 60, WORLD.x1 + 60); r.sy = clamp(fnum(pr.y, r.sy), WORLD.y0 - 60, WORLD.y1 + 60);
    r.sa = fnum(pr.a, r.sa); r.svx = clamp(fnum(pr.vx, 0), -900, 900); r.svy = clamp(fnum(pr.vy, 0), -900, 900); r.st = now;
    if (!r.init || dist(r.x, r.y, r.sx, r.sy) > 400) { r.x = r.sx; r.y = r.sy; r.a = r.sa; r.init = true; }
  } else r.init = false;
  r.stars = clamp(fnum(pr.s, 0) | 0, 0, 5);
  r.money = Math.max(0, fnum(pr.mo, 0));
  r.hk = pr.hk === 1; r.down = pr.dn === 1; r.pass = pr.ps === 1;
  r.w = clamp(fnum(pr.w, 0) | 0, 0, WORDER.length - 1);
  if (Array.isArray(pr.ex) && pr.ex.length === 3) {
    const n = fnum(pr.ex[0], 0);
    if (r.exN === undefined) r.exN = n;
    else if (n !== r.exN) { r.exN = n; const x = fnum(pr.ex[1], NaN), y = fnum(pr.ex[2], NaN); if (isFinite(x) && isFinite(y) && r.mode !== 'z' && dist(x, y, cam.x, cam.y) < 1600) blastAt(clamp(x, WORLD.x0, WORLD.x1), clamp(y, WORLD.y0, WORLD.y1), null); }
  }
  if (Array.isArray(pr.em) && pr.em.length === 2) {
    const id = fnum(pr.em[0], 0), k = fnum(pr.em[1], -1) | 0;
    if (r.emId === undefined) r.emId = id;
    else if (id !== r.emId) { r.emId = id; if (EMOTES[k]) { r.em = EMOTES[k]; r.emT = 3.5; if (r.init && dist(r.x, r.y, cam.x, cam.y) < 900) sfxClick(); } }
  }
  if (Array.isArray(pr.sh) && pr.sh.length === 3) {
    const n = fnum(pr.sh[0], 0);
    if (r.shN === undefined) r.shN = n;
    else if (n !== r.shN) { const cnt = clamp(n - r.shN, 1, 3); r.shN = n; if (r.mode === 'f' && r.init) remoteShot(r, fnum(pr.sh[1], r.a), clamp(fnum(pr.sh[2], 1) | 0, 1, WORDER.length - 1), cnt); }
  }
  if (Array.isArray(pr.hit)) {
    const first = r.hitSeq === undefined, prev = first ? -1 : r.hitSeq;
    let top = prev;
    for (const h of pr.hit.slice(0, 8)) {
      if (!Array.isArray(h) || h.length !== 3) continue;
      const seq = fnum(h[0], -1);
      if (seq > top) top = seq;
      if (!first && seq > prev && h[1] === NET.myPeer && r.mode !== 'z') netTakeHit(r, clamp(fnum(h[2], 0), 0, 40));
    }
    r.hitSeq = top;
  }
  r.race = parseRace(pr.r);
  r.rc = Array.isArray(pr.rc) && pr.rc.length === 2 ? [fnum(pr.rc[0], 0) | 0, fnum(pr.rc[1], 0)] : null;
}
function syncGhost(r) {
  let g = r.ghost;
  if (g && (g.type !== r.vt || vehicles.indexOf(g) < 0)) { removeGhost(r); g = null; }
  if (!g) { g = makeVehicle(r.vt, r.x, r.y, r.a, { driver: 'remote', role: 'remote', color: r.vc }); g.ghost = true; g.remote = r; r.ghost = g; }
  if (g.color !== r.vc) repaint(g, r.vc);
  g.x = r.x; g.y = r.y; g.a = r.a; g.vx = r.vx; g.vy = r.vy; g.w = 0;
  g.speed = Math.hypot(r.vx, r.vy); g.vf = r.vx * Math.cos(r.a) + r.vy * Math.sin(r.a);
  g.rider.shirt = r.col; g.rider.helmet = '#1d1d1f';
  g.passenger = r.pass ? (g.passenger || { shirt: '#e9e4d8', helmet: '#e8e4da' }) : null;
  g.hornOn = r.hk; g.throttle = 0.3; g.siren = false;
}
function removeGhost(r) { const g = r.ghost; if (!g) return; const k = vehicles.indexOf(g); if (k >= 0) vehicles.splice(k, 1); r.ghost = null; }
function netUpdate(dt) {
  if (!NET.room) return;
  const now = performance.now();
  for (const r of NET.remotes.values()) {
    r.mode = netMode(r);
    if (r.emT > 0) r.emT -= dt;
    if (r.mode !== 'c' && r.mode !== 'f') { removeGhost(r); continue; }
    const age = Math.min(0.35, (now - r.st) / 1000), px = r.sx + r.svx * age, py = r.sy + r.svy * age, k = 1 - Math.exp(-dt * 12);
    r.x += (px - r.x) * k; r.y += (py - r.y) * k; r.a += wrapAng(r.sa - r.a) * k; r.vx = r.svx; r.vy = r.svy;
    r.phase += Math.hypot(r.vx, r.vy) * dt * 0.17;
    if (r.mode === 'c') {
      syncGhost(r);
      if (r.hk) { r.hkT -= dt; if (r.hkT <= 0) { r.hkT = 0.26; sfxHonk(r.ghost); } } else r.hkT = 0;
    } else {
      removeGhost(r);
      const v = P.car;
      if (v && v.speed > 85 && !r.down && dist2(v.x, v.y, r.x, r.y) < (v.d.L / 2 + 8) ** 2 && G.t - r.hitT > 1.5) { r.hitT = G.t; sfxThud(r.x, r.y); }
    }
  }
  if (NET.myEmT > 0) NET.myEmT -= dt;
  if (NET.keep && Date.now() > NET.keep.until) NET.keep = null;
  netSend(dt);
}
function netSend(dt) {
  NET.sendT -= dt; if (NET.sendT > 0) return; NET.sendT = 1 / 15;
  const inWorld = G.state !== 'title' && P.active, v = P.car;
  const now = performance.now();
  if (NET.hits.length && now - NET.hits[0].t > 1500) NET.hits = NET.hits.filter(h => now - h.t < 1500);
  const pr = { v: 1, n: NET.nick, c: NET.col, m: !inWorld ? 't' : (G.over ? 'x' : v ? 'c' : 'f'), zm: ZG.on ? 1 : 0, w: Math.max(0, WORDER.indexOf(P.weapon)), sh: [NET.shN, NET.shA, NET.shW], hit: NET.hits.filter(h => now - h.t < 1200).slice(-6).map(h => { h.sent = true; return [h.seq, h.peer, Math.round(h.dmg)]; }), x: null, y: null, a: null, vx: null, vy: null, vt: null, vc: null, hk: null, ps: null, dn: null, s: G.stars, mo: ZG.on ? ZG.score : Math.round(G.money / 1000) * 1000, ex: [NET.exN, NET.exX, NET.exY], em: [NET.emN, NET.emK], r: null, rc: null };
  if (pr.m === 'c' || pr.m === 'f') { pr.x = Math.round(P.x); pr.y = Math.round(P.y); pr.a = Math.round((pr.m === 'f' && P.aiming ? P.aim : P.a) * 100) / 100; pr.vx = Math.round(P.vx); pr.vy = Math.round(P.vy); }
  if (pr.m === 'c') { pr.vt = v.type; pr.vc = v.color; pr.hk = v.hornOn ? 1 : 0; pr.ps = v.passenger ? 1 : 0; }
  if (pr.m === 'f') pr.dn = P.downT > 0 ? 1 : 0;
  const m = G.mission;
  if (m && m.id === 'duaon') { const R = m.R; pr.r = [R.i, R.s, R.n0, R.n1, R.t, R.j, R.h]; pr.rc = [m.pcp, m.fin || 0]; }
  else if (NET.keep) { pr.r = NET.keep.r; pr.rc = NET.keep.rc; }
  const key = JSON.stringify(pr);
  if (key === NET.lastSent) return;
  NET.lastSent = key;
  NET.room.presence(pr).catch(() => { NET.lastSent = ''; });
}
function netExplosion(x, y) { NET.exN++; NET.exX = Math.round(x); NET.exY = Math.round(y); }
function netEmote(k) {
  if (!NET.room || !EMOTES[k] || G.state !== 'play' || !P.active) return;
  NET.emN++; NET.emK = k; NET.myEm = EMOTES[k]; NET.myEmT = 3.5;
  sfxClick(); showEmoteMenu(false);
}
function netShot(ang, wi) { NET.shN++; NET.shA = Math.round(ang * 100) / 100; NET.shW = wi; }
function netHit(peer, dmg) {
  if (!NET.room || !peer || ZG.on || !(dmg > 0)) return;
  const last = NET.hits[NET.hits.length - 1];
  if (last && !last.sent && last.peer === peer) { last.dmg = Math.min(40, last.dmg + dmg); return; }
  NET.hits.push({ seq: ++NET.hitN, peer, dmg: Math.min(40, dmg), t: performance.now(), sent: false });
  if (NET.hits.length > 12) NET.hits.splice(0, NET.hits.length - 12);
}
function netTakeHit(r, dmg) {
  if (G.state !== 'play' || !P.active || G.over || ZG.on || !(dmg > 0)) return;
  if (G.t - r.dmgT > 1) { r.dmgT = G.t; r.dmgW = 0; }
  dmg = Math.min(dmg, 90 - r.dmgW); if (dmg <= 0) return;
  r.dmgW += dmg; NET.lastHitBy = r.nick; NET.lastHitT = G.t;
  if (P.car) { damageVehicle(P.car, dmg, null); flashRed(); sparks(P.x, P.y, 3); }
  else { hurtPlayer(dmg, Math.atan2(r.y - P.y, r.x - P.x)); puff(P.x, P.y, '#d8d2c4'); const a = Math.atan2(P.y - r.y, P.x - r.x); P.vx += Math.cos(a) * 40; P.vy += Math.sin(a) * 40; }
}
function remoteShot(r, ang, wi, cnt) {
  const key = WORDER[wi], w = WEAP[key]; if (!w || w.melee || !isFinite(ang)) return;
  if (dist(r.x, r.y, cam.x, cam.y) > 1300) return;
  const ca = Math.cos(ang), sa = Math.sin(ang), mx = r.x + ca * 11, my = r.y + sa * 11, mz = muzzleAt(r.x, r.y, ang, w.tip);
  for (let s = 0; s < cnt; s++) {
    flashes.push({ x: mz.x, y: mz.y, life: 0.06 });
    for (let p = 0; p < (w.pellets || 1); p++) {
      const a = ang + (Math.random() - 0.5) * 2 * (w.spread || 0), dx = Math.cos(a), dy = Math.sin(a), t = wallDist(mx, my, dx, dy, w.range);
      tracers.push({ x0: mz.x, y0: mz.y, x1: mx + dx * t, y1: my + dy * t, life: 0.07 });
    }
  }
  sfxGun(key, r.x, r.y);
  panicAround(r.x, r.y, 420);
}
function playersInWorld() { let n = 0; for (const r of NET.remotes.values()) if (r.mode === 'c' || r.mode === 'f') n++; return n; }

/* ---------- online race between friends ---------- */
const RACE_ROWS = [250, 180, 110];
function raceParticipants(m) {
  const list = [{ me: true, peer: NET.myPeer || '~', j: m.R.j, r: null }];
  for (const r of NET.remotes.values()) if (r.race && r.race.i === m.R.i && (r.mode === 'c' || r.mode === 'f' || r.mode === 'x')) list.push({ me: false, peer: r.peer, j: r.race.j, r });
  list.sort((a, b) => (a.j - b.j) || (a.peer < b.peer ? -1 : a.peer > b.peer ? 1 : 0));
  return list;
}
function raceSlotPos(R, slot) {
  const A = nodes[R.n0], B = nodes[R.n1], dx = Math.sign(B.x - A.x), dy = Math.sign(B.y - A.y);
  const al = RACE_ROWS[slot >> 1], lat = (slot & 1) ? -22 : 22;
  return { x: A.x + dx * al - dy * lat, y: A.y + dy * al + dx * lat, a: Math.atan2(dy, dx) };
}
function openOnlineRace(c) {
  const n0 = nearestNode(c.x, c.y), A = nodes[n0];
  let nb = A.nb[0];
  for (const q of A.nb) { const B = nodes[q]; if (!(B.j !== A.j && Math.min(B.j, A.j) === RIVER)) { nb = q; break; } }
  const now = Date.now();
  startOnlineRace({ i: (Math.random() * 1e9) | 0, s: (Math.random() * 1e9) | 0, n0, n1: nb, t: now + NET.lobbyMs, j: now, h: 1 });
  toast('Đã mở cuộc đua. Bạn bè có ' + Math.round(NET.lobbyMs / 1000) + ' giây để vào', 3.5);
}
function openRaceHost() {
  for (const r of NET.remotes.values()) if (r.race && r.race.h && (r.mode === 'c' || r.mode === 'f') && r.race.t - Date.now() > 1500) return r;
  return null;
}
function raceCount(i) { let n = 0; for (const r of NET.remotes.values()) if (r.race && r.race.i === i && r.mode !== 't') n++; return n; }
function joinOnlineRace() {
  const host = openRaceHost();
  if (!host || G.mission || G.over || G.state !== 'play' || !P.active) return;
  if (raceCount(host.race.i) >= 6) { toast('Cuộc đua đã đủ 6 người'); return; }
  const h = host.race;
  startOnlineRace({ i: h.i, s: h.s, n0: h.n0, n1: h.n1, t: h.t, j: Date.now(), h: 0 });
  toast('Đã vào đường đua của ' + host.nick, 2.5);
}
function startOnlineRace(R) {
  NET.keep = null;
  const m = { id: 'duaon', c: CONTACTS.find(c => c.id === 'dua'), stage: 'lobby', R, obj: '', sub: '', earned: 0, pcp: 0, fin: 0, slot: -1, car: null, lastN: 99, racers: null };
  const route = raceRoute(R.n0, R.n1, mulberry32(R.s));
  m.cps = [];
  for (let k = 4; k < route.length - 1; k += 4) m.cps.push({ x: nodes[route[k]].x, y: nodes[route[k]].y });
  const fin = nodes[route[route.length - 1]]; m.cps.push({ x: fin.x, y: fin.y });
  raceLineSet(m, nodes[R.n0], route);
  G.mission = m;
  raceSeat(m);
  sfxStart();
}
function raceSeat(m) {
  const slot = raceParticipants(m).findIndex(p => p.me);
  if (slot === m.slot && m.car && vehicles.indexOf(m.car) >= 0) return;
  if (slot >= 6) { endMission(false, 'Cuộc đua đã đủ 6 người'); return; }
  m.slot = slot;
  const p = raceSlotPos(m.R, slot);
  if (!m.car || vehicles.indexOf(m.car) < 0) {
    for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (v === P.car || v.mission || v.ghost) continue; if (dist(v.x, v.y, p.x, p.y) < 170) removeVehicle(k); }
    fadeFlash();
    if (P.car) exitCar(true);
    const pc = makeVehicle('sport', p.x, p.y, p.a, { color: PCOLS[NET.col], mission: true });
    pc.hp = pc.maxHp = 150;
    P.x = p.x; P.y = p.y; enterCar(pc); pc.mission = true; m.car = pc;
    cam.x = p.x; cam.y = p.y;
  } else { const v = m.car; v.x = p.x; v.y = p.y; v.a = p.a; v.vx = v.vy = v.w = 0; }
}
function mDuaOnUpdate(m, dt) {
  const now = Date.now(), list = raceParticipants(m);
  if (m.stage === 'lobby') {
    raceSeat(m); if (G.mission !== m) return;
    const left = m.R.t - now, n = Math.ceil(left / 1000);
    m.sub = 'XUẤT PHÁT SAU ' + Math.max(0, n) + ' GIÂY · ' + list.length + ' TAY ĐUA';
    m.obj = list.length > 1 ? 'Chờ xuất phát, đua với <b>bạn bè</b>' : 'Đang chờ <b>bạn bè</b> vào đường đua';
    if (n <= 3 && n > 0 && n !== m.lastN) { m.lastN = n; bigMsg(String(n), '', 'good', 0.8); sfxBeep(false); }
    if (left <= 0) {
      if (list.length < 2) return endMission(false, 'Không ai vào đua, cuộc đua bị huỷ');
      m.stage = 'race'; bigMsg('ĐUA!', '', 'good', 0.9); sfxBeep(true);
    }
    return;
  }
  const v = P.car, cp = m.cps[m.pcp];
  if (cp && v && v.mission && dist(P.x, P.y, cp.x, cp.y) < 85) {
    m.pcp++; sfxBeep(true);
    if (m.pcp >= m.cps.length) {
      m.fin = now;
      let before = 0;
      for (const p of list) if (!p.me && p.r.rc && p.r.rc[1] > 0 && p.r.rc[1] < now) before++;
      const rank = before + 1, R = m.R;
      NET.keep = { r: [R.i, R.s, R.n0, R.n1, R.t, R.j, R.h], rc: [m.cps.length, m.fin], until: now + 60000 };
      const pay = [300000, 150000, 80000][rank - 1] || 0;
      if (pay) return endMission(true, 'Về hạng ' + rank + ' trong ' + list.length + ' tay đua', pay);
      return endMission(false, 'Về hạng ' + rank + ' trong ' + list.length + ' tay đua');
    }
  }
  const prog = (i, x, y) => i * 1e5 - (m.cps[i] ? dist(x, y, m.cps[i].x, m.cps[i].y) : 0);
  const me = prog(m.pcp, P.x, P.y);
  let rank = 1;
  for (const p of list) { if (p.me || !p.r.rc) continue; if (p.r.rc[1] > 0 || prog(p.r.rc[0], p.r.x, p.r.y) > me) rank++; }
  m.sub = 'MỐC ' + m.pcp + '/' + m.cps.length + ' · HẠNG ' + rank + '/' + list.length;
  if (!v || !v.mission) { m.offT = (m.offT || 0) + dt; m.obj = 'Quay lại <b>xe đua</b>!'; if (m.offT > 12) return endMission(false, 'Bỏ cuộc giữa đường đua'); }
  else { m.offT = 0; m.obj = 'Về nhất qua <b>' + m.cps.length + ' cột mốc</b>'; if (v.dead) return endMission(false, 'Xe đua hỏng nặng'); }
}

/* ---------- drawing other players (3D) ---------- */
function drawRemotePeds3() {
  if (!NET.room) return;
  for (const r of NET.remotes.values()) {
    if (r.mode !== 'f' || !inView(r.x, r.y, 30)) continue;
    const c = rgb01(r.col);
    person({ shirt: r.col, pants: '#1d2533', skin: '#e2b48c', hair: '#141110', hat: false }, r.x, r.y, r.a, r.down ? 'down' : 'walk', r.phase, Math.hypot(r.vx, r.vy) > 8, heldWeapon(r.w > 0 && !r.down ? WORDER[r.w] : null, 0));
    qPush(QB.decN, r.x, 0.5, r.y, 0, 16, 16, ...atCell(AT.shadow), 0, 0, 0, 0.45);
    qPush(QB.decA, r.x, 0.7, r.y, 0, 26, 26, ...atCell(AT.ring), c[0], c[1], c[2], 0.6);
    if (r.stars > 0) { const ph = Math.floor(G.t * 6) % 2; qPush(QB.decA, r.x, 0.75, r.y, 0, 110, 110, ...atCell(AT.soft), ph ? 1 : 0.25, ph ? 0.2 : 0.45, ph ? 0.25 : 1, 0.45); }
  }
  for (const r of NET.remotes.values()) if (r.mode === 'c' && r.stars > 0 && inView(r.x, r.y, 60)) { const ph = Math.floor(G.t * 6) % 2; qPush(QB.decA, r.x, 0.75, r.y, 0, 130, 130, ...atCell(AT.soft), ph ? 1 : 0.25, ph ? 0.2 : 0.45, ph ? 0.25 : 1, 0.45); }
}
/* ---------- online HUD ---------- */
function onlineUI() {
  const on = !!NET.room;
  const box = document.getElementById('onlineBox'); if (box) box.hidden = !on;
  const n = 1 + NET.remotes.size;
  const cnt = document.getElementById('onlineCount');
  if (cnt) cnt.textContent = n > 1 ? n + ' người đang ở trong phố' : 'Chỉ có bạn trong phố lúc này';
  const pill = document.getElementById('onPill');
  if (pill) { pill.hidden = !on; pill.textContent = 'ONLINE · ' + n; }
  const talk = document.getElementById('bTalk'); if (talk) talk.hidden = !on;
}
function showEmoteMenu(show) {
  const m = document.getElementById('emoteMenu'); if (!m) return;
  m.hidden = !show;
}
function netHud() {
  const inv = document.getElementById('invite');
  if (!NET.room) { if (!inv.hidden) inv.hidden = true; return; }
  const host = (G.state === 'play' && P.active && !G.mission && !G.over) ? openRaceHost() : null;
  if (host && raceCount(host.race.i) < 6) {
    const secs = Math.max(0, Math.ceil((host.race.t - Date.now() - 1500) / 1000));
    setText(document.getElementById('invText'), 'invT', host.nick + ' mở cuộc đua · còn ' + secs + ' giây');
    if (inv.hidden) inv.hidden = false;
  } else if (!inv.hidden) inv.hidden = true;
}
function fillPlayerList() {
  const box = document.getElementById('pOnline'), ul = document.getElementById('pList');
  box.hidden = !NET.room; if (!NET.room) return;
  ul.textContent = '';
  const rows = [{ nick: NET.nick + ' (bạn)', col: PCOLS[NET.col], st: ZG.on ? 'đang trụ Đêm Zombie · đợt ' + Math.max(1, ZG.wave) : P.car ? 'đang lái ' + (VNAME[P.car.type] || 'xe') : 'đang đi bộ', mo: ZG.on ? ZG.score : G.money, zm: ZG.on }];
  for (const r of NET.remotes.values()) {
    const st = r.raw !== 't' && r.zm ? 'đang trụ Đêm Zombie' : r.mode === 'z' ? 'đang dạo phố' : r.race && r.mode !== 't' ? (r.rc && r.rc[1] > 0 ? 'vừa đua xong' : 'đang đua') : r.mode === 'c' ? 'đang lái ' + (VNAME[r.vt] || 'xe') : r.mode === 'f' ? 'đang đi bộ' : r.mode === 'x' ? 'đang hồi sức' : 'ở màn hình chính';
    rows.push({ nick: r.nick, col: r.col, st, mo: r.money, zm: r.zm && r.raw !== 't' });
  }
  for (const row of rows) {
    const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'), s = document.createElement('span'), mo = document.createElement('em');
    i.style.background = row.col; b.textContent = row.nick; s.textContent = row.st; mo.textContent = row.zm ? fmtInt(row.mo) + ' điểm' : fmtMoney(row.mo);
    const mid = document.createElement('div'); mid.append(b, s);
    li.append(i, mid, mo); ul.append(li);
  }
}
