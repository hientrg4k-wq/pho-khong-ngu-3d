/* =========================================================
   Allies: teammates the player recruits (đồng đội) and the soldiers of the army
   base (lính, see BASE in 1b-land.js). Both run the same small brain:
   every few tenths of a second each ally looks around and decides for itself what
   matters most right now (patch up, fetch a weapon, fight, keep up with the player,
   guard its post) and says so in a speech bubble.
   Weapons come from the armories (KHO VŨ KHÍ) and from pickups lying around.
   ========================================================= */
const mates = [], soldiers = [];
const MATE_MAX = 5;   // (the user asked: one rides with the player, two and two in the team's cars)
const MATE_NAMES = ['Tuấn', 'Hùng', 'Lan', 'Minh', 'Hoa', 'Dũng', 'Mai', 'Nam', 'Thảo', 'Khoa', 'Linh', 'Phong', 'Trang', 'Bảo', 'Vy', 'Sơn'];
// personalities: which weapon they take at an armory, how far they like to stay from a target,
// and how brave they are (cautious ones go and patch up sooner)
const TRAITS = {
  xathu: { name: 'Xạ thủ', likes: ['rifle', 'pistol'], keep: 230, brave: 0.5 },
  canchien: { name: 'Cận chiến', likes: ['machete', 'sword', 'spear'], keep: 0, brave: 0.9 },
  lieu: { name: 'Liều lĩnh', likes: ['shotgun', 'smg'], keep: 70, brave: 1 },
  thantrong: { name: 'Thận trọng', likes: ['smg', 'rifle'], keep: 190, brave: 0.25 },
};
const TRAIT_KEYS = Object.keys(TRAITS);
const ALLY_FIST = { name: 'Tay không', dmg: 30, rate: 0.55, reach: 15, arc: 0.9, melee: true };
const SOLDIER_LOOK = () => ({ shirt: pick(['#4b5a32', '#56653a', '#4f5d35']), pants: '#3a4428', skin: pick(SKINS), hair: '#111', hat: false, uni: true, fit: undefined, fem: undefined, rp: undefined, rpn: pick(['manuel', 'nathan', 'manuel', 'nathan']) });
const SAY = {
  recruit: ['Được, tôi theo anh!', 'Đi thôi!', 'Có tôi đây!', 'Anh dẫn đường đi!'],
  soldier: ['Rõ! Tôi đi cùng anh.', 'Tuân lệnh!', 'Quân đội hỗ trợ!'],
  fightZ: ['Zombie kìa!', 'Để tôi xử nó!', 'Yểm trợ anh!', 'Bắn!', 'Đừng để nó lại gần!'],
  fightCop: ['Cảnh sát tới!', 'Cầm chân họ lại!'],
  fightGang: ['Bọn côn đồ tới!', 'Coi chừng băng đảng!', 'Bắn trả đi!'],
  melee: ['Lại đây!', 'Xem đường chém này!', 'Áp sát!'],
  arm: ['Tôi đi lấy vũ khí!', 'Hết đạn rồi, ra kho vũ khí!', 'Tay không thì khó lắm, đi lấy súng đã!'],
  pickGun: ['Có súng rồi!', 'Lấy được vũ khí!'],
  heal: ['Tôi bị thương, đi băng bó!', 'Cần hồi máu!'],
  healed: ['Khỏe lại rồi!', 'Ổn rồi, chiến tiếp!'],
  retreat: ['Lùi lại!', 'Nhiều quá, rút về!'],
  clear: ['Khu này sạch rồi.', 'Hết bọn chúng rồi.', 'An toàn.'],
  down: ['Tôi trúng rồi…', 'Cứu với!'],
  up: ['Cảm ơn anh!', 'Tôi dậy được rồi!'],
  car: ['Lên xe!', 'Chờ tôi với!'],
  hold: ['Tôi giữ chỗ này.', 'Đứng đây chờ lệnh.'],
  follow: ['Theo anh!', 'Đi thôi!'],
  guard: ['Khu quân sự, đi đứng cẩn thận!', 'Căn cứ an toàn.'],
};

/* ---------- armories: where allies (and the player) pick up weapons ---------- */
const ARMORIES = [];
(function () {
  ARMORIES.push({ x: BASE.armory.x, y: BASE.armory.y, name: 'KHO VŨ KHÍ QUÂN ĐỘI', base: true, cd: 0 });
  const rnd = mulberry32(777);
  const place = (r, name) => {
    if (!r) return;
    const I = r.in, cx = (I.x0 + I.x1) / 2, cy = (I.y0 + I.y1) / 2;
    for (let k = 0; k < 120; k++) {
      const s = k < 1 ? 0 : 0.15 + 0.35 * rnd(), a = rnd() * TAU;
      const x = clamp(cx + Math.cos(a) * s * (I.x1 - I.x0), I.x0 + 40, I.x1 - 40), y = clamp(cy + Math.sin(a) * s * (I.y1 - I.y0), I.y0 + 40, I.y1 - 40);
      if (solidAt(x, y) || circAt(x, y, 26) || spots.some(o => dist(o.x, o.y, x, y) < 60) || ITEMS.some(o => dist(o.x, o.y, x, y) < 50) || pickups.some(o => dist(o.x, o.y, x, y) < 50)) continue;
      ARMORIES.push({ x, y, name, base: false, cd: 0 });
      return;
    }
  };
  place(regions.find(r => r.type === 'police'), 'KHO VŨ KHÍ');
  const parks = regions.filter(r => r.type === 'park');
  place(parks[parks.length - 1], 'KHO VŨ KHÍ');
  place(regions.find(r => r.type === 'downtown'), 'KHO VŨ KHÍ');
})();
function nearestArmory(x, y, maxD) {
  let best = null, bd = maxD || 1e9;
  for (const A of ARMORIES) { const d = dist(x, y, A.x, A.y); if (d < bd) { bd = d; best = A; } }
  return best;
}
// the player at an armory: guns they own are filled up, and an unarmed player gets a rifle
function armoryPlayer(dt) {
  for (const A of ARMORIES) if (A.cd > 0) A.cd -= dt;
  if (!P.active || P.car || G.over || G.state !== 'play') return;
  const A = nearestArmory(P.x, P.y, 26); if (!A || A.cd > 0) return;
  A.cd = ZG.on ? 40 : 60;
  let got = false;
  for (const k of GUNS) if (P.ammo[k] > 0 && P.ammo[k] < WEAP[k].pick * 3) { P.ammo[k] = WEAP[k].pick * 3; got = true; }
  if (gunAmmo() === 0) { P.ammo.rifle = WEAP.rifle.pick * 2; got = true; }
  if (P.ammo.sword <= 0) { P.ammo.sword = Infinity; got = true; }
  if (!got) { A.cd = 3; return; }
  if (!isGun(P.weapon)) equipBest();
  toast(A.name + ' · nạp đầy đạn' + (IN.touch ? '' : ' · Tab để đổi vũ khí')); sfxCock();
}

/* ---------- making allies ---------- */
function makeAlly(kind, x, y, look, o) {
  return Object.assign({
    ally: true, kind, x, y, a: rr(0, TAU), vx: 0, vy: 0, phase: Math.random() * 6, hp: 100, max: 100, look, weapon: 'fist', ammo: {}, inf: false,
    fireCD: 0, swingT: 0, state: 'idle', tgt: null, thinkT: Math.random() * 0.3, goal: null, losT: 0, clear: false, calmT: 0,
    say: '', sayT: 0, sayCD: 0, downT: 0, inCar: null, path: null, pathT: 0, pi: 0, direct: true, name: '', trait: 'xathu', slot: 0,
    home: null, z: 0, spd: 128, gone: false, removeT: 0,
  }, o);
}
function allyGive(e, k, n) {
  e.weapon = k;
  if (WEAP[k].melee) return;
  e.ammo[k] = (e.ammo[k] || 0) + (n || WEAP[k].pick * 3);
}
function allyHasAmmo(e) { const w = WEAP[e.weapon]; return w.melee || e.inf || (e.ammo[e.weapon] || 0) > 0; }
function allyArmed(e) { return e.weapon !== 'fist' && allyHasAmmo(e); }
function say(e, key, force) {
  if (!force && e.sayCD > 0) return;
  const lines = SAY[key] || [key];
  e.say = voxPick(lines); e.sayCD = force ? 2.5 : rr(4, 7);
  e.sayT = Math.max(2.4, voxEnt(e, e.say, voxKeyGroup(SAY[key] ? key : ''), { tra: !!force && mates.includes(e) }) + 0.4);
}
function freeSpotNear(cx, cy, r0, r1, notInView) {
  for (let k = 0; k < 24; k++) {
    const a = rr(0, TAU), r = rr(r0, r1), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (solidAt(x, y) || circAt(x, y, 8) || !clearPath(cx, cy, x, y)) continue;
    if (notInView && inView(x, y, 30)) continue;
    return { x, y };
  }
  return null;
}

/* ---------- recruiting: G (touch: the ĐỘI button) ---------- */
function recruitCandidate() {
  if (!P.active || P.car || P.downT > 0) return null;
  let best = null, bd = 36;
  for (const p of peds) {
    if (p.state === 'down' || p.infected || p.role !== 'ped' || p.state === 'cross') continue;
    const d = dist(P.x, P.y, p.x, p.y); if (d < bd) { bd = d; best = p; }
  }
  for (const s of soldiers) {
    if (s.state === 'down' || s.z > 0 || s.kind === 'leaver' || s.story) continue;
    const d = dist(P.x, P.y, s.x, s.y); if (d < bd) { bd = d; best = s; }
  }
  return best;
}
function teamAction() {
  if (!P.active || G.over || G.state !== 'play' || LEO.on) return;
  const H = hqNear(); if (H) { openHQ(H); return; }
  const S = shopNear(); if (S) { openShop(S); return; }      // a gun shop or a car salon (6q-shops.js)
  const B = bizNear(); if (B) { openBiz(B); return; }        // a gang business (6x-biz.js)
  const SB = storyBaseNear(); if (SB) { openGarage(SB); return; }   // the story's base: Chú Sáu's garage (6y-story.js)
  if (clAction()) return;   // quán nhậu, karaoke, bar, chợ (6zk-hangout.js)
  // driving: orders for the team's car
  if (taxiSkip()) return;   // 6zz2-dienthoai.js
  if (P.car) { rideCmd(); return; }
  // the cave job: orders for the checkpoint squad (6l-horde.js)
  if (squadOrder()) return;
  const c = recruitCandidate();
  if (c && mates.length >= MATE_MAX) { toast('Đội đã đủ ' + MATE_MAX + ' người'); return; }
  if (c) { recruit(c); return; }
  if (!mates.length) { toast(IN.touch ? 'Đứng sát một người rồi chạm ĐỘI để rủ làm đồng đội' : 'Đứng sát một người rồi nhấn G để rủ làm đồng đội'); return; }
  // no one to recruit nearby: the button orders the team to hold here or follow again
  const free = mates.filter(m => !(m.hei && heiWork())), hold = !free.some(m => m.hold); if (!free.length) { toast('Cả nhóm đang bận trong tiệm'); return; }
  for (const m of free) { m.hold = hold ? { x: m.x, y: m.y } : null; m.thinkT = 0; if (m.state !== 'down') say(m, hold ? 'hold' : 'follow', true); }
  toast(hold ? 'Đồng đội đứng giữ vị trí · nhấn lại để gọi theo' : 'Đồng đội đi theo anh');
}
function recruit(c) {
  const usedNames = mates.map(m => m.name), names = MATE_NAMES.filter(n => !usedNames.includes(n));
  let m;
  if (c.ally) {
    // a soldier from the base: keeps the uniform, the rifle and the endless ammo
    soldiers.splice(soldiers.indexOf(c), 1);
    if (c.post) c.post.refillT = 30;
    m = Object.assign(c, { kind: 'mate', nestSq: false, mil: true, state: 'idle', home: null, post: null, escort: false, name: pick(names), trait: 'xathu', hold: null, max: 140, hp: Math.max(c.hp, 100) });
    say(m, 'soldier', true);
  } else {
    peds.splice(peds.indexOf(c), 1);
    const trait = TRAIT_KEYS[Math.floor(Math.random() * TRAIT_KEYS.length)];
    m = makeAlly('mate', c.x, c.y, c.look, { a: c.a, name: pick(names), trait, spd: 132 });
    say(m, 'recruit', true);
  }
  m.slot = mates.length;
  mates.push(m);
  sfxPickup();
  const T = TRAITS[m.trait];
  toast(m.name + ' (' + (m.mil ? 'Lính' : T.name) + ') vào đội · ' + mates.length + '/' + MATE_MAX + (allyArmed(m) ? '' : ' · sẽ tự đi lấy vũ khí'));
  if (!G.teamTip) { G.teamTip = true; tipToast('team', (IN.touch ? 'Chạm ĐỘI' : 'Nhấn G') + ' khi không đứng cạnh ai: đồng đội đứng giữ chỗ hoặc đi theo', 4.5); }
}
function dismissMates() {
  for (const m of mates) if (m.state !== 'down' && !m.inCar) { m.state = 'leave'; m.kind = 'leaver'; }
  for (let k = mates.length - 1; k >= 0; k--) { const m = mates[k]; if (m.kind === 'leaver') soldiers.push(Object.assign(m, { kind: 'leaver', removeT: 0 })); }
  mates.length = 0;
}

/* ---------- the brain ---------- */
function allyFoes(e) {
  // what this ally may attack: zombies, and for civilian teammates the police chasing the player
  const out = [];
  for (const z of zombies) if (z.state !== 'dead') out.push(z);
  if (e.kind === 'mate' && !e.mil && G.stars > 0) for (const o of cops) if (o.state !== 'down') out.push(o);
  // the base by day: guards go for the intruder (in a car: the car), the team fires back
  if (ARMY.hostile) {
    if (e.post && !e.riot && !e.nestSq && !e.story && P.active && !G.over && P.downT <= 0) out.push(P.car || P);
    if (e.kind === 'mate') for (const s of soldiers) if (s.post && !s.riot && !s.nestSq && !s.story && s.state !== 'down' && !(s.z > 0)) out.push(s);
  }
  brawlFoesForAlly(e, out);
  // a gang that has turned on the player
  for (const g of gangers) if (g.state !== 'down' && g.state !== 'surrender' && g.state !== 'run' && !g.inCar && gangHostile(g)) out.push(g);
  return out;
}
function allyThink(e) {
  if (e.kind === 'gang' || e.kind === 'police') { gangThink(e); return; }
  const mate = e.kind === 'mate', T = TRAITS[e.trait] || TRAITS.xathu;
  const sense = e.z > 0 ? 560 : mate ? 380 : 480;
  // 1. the most pressing threat: close ones first, and ones going for the player or this ally
  let best = null, bs = 1e9;
  for (const t of allyFoes(e)) {
    const d = dist(e.x, e.y, t.x, t.y); if (d > sense) continue;
    let s = d;
    if (t.tgt === e) s *= 0.6; else if (t.tgt === P) s *= 0.75;
    if (mate && dist(t.x, t.y, P.x, P.y) > 520) s *= 1.6;          // teammates stay near the player
    if (s < bs) { bs = s; best = t; }
  }
  if (best && e.z <= 0 && bs > 140 && !hasLOS(e.x, e.y, best.x, best.y)) best = bs < 260 ? best : null;
  const prev = e.state;
  e.tgt = best;
  // 2. needs
  const hurt = !e.inf && e.hp < e.max * (0.25 + 0.3 * (1 - T.brave));
  const armed = allyArmed(e);
  let next;
  if (e.z > 0) next = best ? 'fight' : 'guard';                     // up on a watchtower
  else if (mate && e.boardV) next = 'board';                        // getting into the team's car (6k-ride.js)
  else if (hurt && (e.goal = allyFindHeal(e))) next = 'heal';
  else if (!armed && !e.noArm && (!best || dist(e.x, e.y, best.x, best.y) > 110) && (e.goal = allyFindWeapon(e))) next = 'arm';
  else if (best) next = 'fight';
  else if (mate) next = e.hold ? 'hold' : 'follow';
  else if (e.kind === 'leaver') next = 'leave';
  else next = e.escort ? 'escort' : 'guard';
  // a soldier on guard duty does not chase far from its post
  if (next === 'fight' && e.post && dist(e.x, e.y, e.post.x, e.post.y) > 650 && !e.escort && !e.riot) { next = 'guard'; e.tgt = null; }
  // sent in against the gang war: nothing in reach, after the nearest gangster still up, wherever they ran
  if (e.riot && BRAWL.on && next === 'guard' && e.post) { const g = brawlNearestGangster(e); if (g) { e.post.x = g.x; e.post.y = g.y; } }
  // pushing to a spot (the squad taking the cave mouth): keep moving, only stop for what is close
  if (next === 'fight' && e.sqPush && e.post && dist(e.x, e.y, e.post.x, e.post.y) > 70 && dist(e.x, e.y, best.x, best.y) > 130) { next = 'guard'; e.tgt = null; }
  e.state = next;
  if (next !== prev) {
    if (next === 'fight') say(e, best && best.crew ? 'fightGang' : best && cops.includes(best) ? 'fightCop' : WEAP[e.weapon].melee && e.weapon !== 'fist' ? 'melee' : 'fightZ');
    else if (next === 'arm') say(e, 'arm', true);
    else if (next === 'heal') say(e, 'heal', true);
    else if ((next === 'follow' || next === 'escort' || next === 'guard') && prev === 'fight') { e.calmT = 0; if (Math.random() < 0.5) say(e, 'clear'); }
  }
}
function allyFindHeal(e) {
  let best = null, bd = 480;
  for (const it of ITEMS) { if (it.t > 0 || it.kind !== 'health') continue; const d = dist(e.x, e.y, it.x, it.y); if (d < bd) { bd = d; best = it; } }
  return best;
}
function allyFindWeapon(e) {
  // whichever is closer: a weapon lying around (not too far) or an armory
  let best = nearestArmory(e.x, e.y, e.kind === 'mate' ? 1700 : 3000), bd = best ? dist(e.x, e.y, best.x, best.y) : 1e9;
  for (const it of ITEMS) { if (it.t > 0 || !WEAP[it.kind] || it.kind === 'fist' || WEAP[it.kind].sp) continue; const d = dist(e.x, e.y, it.x, it.y); if (d < Math.min(bd, 420)) { bd = d; best = it; } }
  return best;
}
function allyTake(e, g) {
  if (ARMORIES.includes(g)) {
    const T = TRAITS[e.trait] || TRAITS.xathu, k = e.mil ? 'rifle' : T.likes[Math.floor(Math.random() * T.likes.length)];
    allyGive(e, k); say(e, 'Lấy ' + WEAP[k].name.toLowerCase() + ' rồi!', true);
    if (e.kind === 'mate' && !WEAP[k].melee && !e.ammo.pistol) e.ammo.pistol = WEAP.pistol.pick * 2;   // a sidearm for later
    return;
  }
  if (g.kind === 'health') { e.hp = Math.min(e.max, e.hp + 60); g.t = ZG.on ? 30 : 70; if (g.drop) g.life = 0; say(e, 'healed', true); return; }
  allyGive(e, g.kind, WEAP[g.kind].melee ? 0 : WEAP[g.kind].pick * 2);
  if (g.drop) g.life = 0; else g.t = ZG.on ? 30 : 70;
  say(e, 'Có ' + WEAP[g.kind].name.toLowerCase() + ' rồi!', true);
}

/* ---------- acting on the decision ---------- */
// the NPC whose shot, blow or bottle is landing right now (null otherwise): hurtAlly tells the
// Trẻ Trâu taunting the big war who hit them (bkHitHook in 6n-bikers.js)
let HITBY = null;
// a teammate with something in the line of fire (a parked bike, a post, a car): the nearest spot it can walk
// straight to, not through a car, with a clear shot from there; null: none close by
function mateFireSpot(e, t, maxR, owner) {
  const cars = vehicles.filter(v => !v.ghost && dist2(v.x, v.y, e.x, e.y) < 230 * 230);
  const inCar = (x, y) => cars.some(v => { const c = Math.cos(v.a), s = Math.sin(v.a), dx = x - v.x, dy = y - v.y; return Math.abs(dx * c + dy * s) < v.d.L / 2 + 8 && Math.abs(-dx * s + dy * c) < v.d.W / 2 + 8; });
  const a0 = Math.atan2(t.y - e.y, t.x - e.x);
  for (const r of [30, 55, 85, 120]) for (const k of [2, -2, 3, -3, 1, -1, 4, -4, 5, -5, 6]) {
    const a = a0 + k * Math.PI / 6, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r, d = dist(x, y, t.x, t.y);
    if (d < 45 || d > maxR || solidAt(x, y) || circAt(x, y, 7) || inCar(x, y) || !clearPath(e.x, e.y, x, y)) continue;
    let thru = false; for (let q = 10; q < r && !thru; q += 8) thru = inCar(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q);
    if (!thru && clearShot(x, y, t, owner)) return { x, y };
  }
  return null;
}
function allyFight(e, dt) {
  const t = e.tgt;
  GANG.shooter = e.kind === 'gang' ? e.crew : null;   // whose crew is firing (for gang wars)
  if (!t || t.state === 'dead' || t.state === 'down' || t.gone || t.dead || (t === P && !playerTargetable()) || (t.circles && t !== P.car)) { e.tgt = null; e.thinkT = 0; e.vx *= 0.8; e.vy *= 0.8; return; }
  const w = e.weapon === 'fist' ? ALLY_FIST : WEAP[e.weapon], d = dist(e.x, e.y, t.x, t.y), ang = Math.atan2(t.y - e.y, t.x - e.x);
  const atPlayer = t === P || t === P.car || mates.includes(t);
  const owner = e.kind === 'mate' ? 'mate' : e.kind === 'gang' ? (friendlyCrew(e.crew) ? 'mate' : 'gang') : e.kind === 'police' ? 'cop' : atPlayer ? 'army' : 'ally';
  if (w.melee) {
    if (t===P && streetGuard(e,d,ang,dt)) return;
    const reach = w.reach + (t.kind && ZK[t.kind] ? ZK[t.kind].r : 6) - 3;
    // closing in on someone with a gun: weave, harder to hit
    if (d > reach) { e.voW = 0; const wv = d > 45 && t.weapon && WEAP[t.weapon] && !WEAP[t.weapon].melee ? Math.sin(G.t * 6 + e.phase * 3) * Math.min(26, d * 0.25) : 0; navigate(e, t.x - Math.sin(ang) * wv, t.y + Math.cos(ang) * wv, e.spd * 1.08, dt); }
    else {
      e.vx *= 0.6; e.vy *= 0.6; e.a = ang;
      if (e.fireCD <= 0 && !(t === P && voWind(e, dt))) { e.fireCD = w.rate * rr(1.05, 1.35) - (t === P ? 0.25 : 0); e.swingT = 0.24; if (t !== P) { dvPick(e); e.voK = VO_CHAIN[Math.random() * 4 | 0]; e.voDistance = d; e.voStyle = voStyle(e.voK, d); } e.voH = G.t; HITBY = e; meleeHit(e.x, e.y, ang, w, owner); HITBY = null; }
    }
    return;
  }
  // guns: find a clear line, keep a comfortable distance, then fire with a little spread
  // each gang its own way: Rắn Lục keeps well back with rifles, Hắc Long pushes in close
  const st = e.kind === 'gang' && e.crew && !e.crew.brawl ? e.crew.def.style : null;
  const T = TRAITS[e.trait] || TRAITS.xathu, keep = st === 'range' ? 260 : st === 'melee' ? 110 : st === 'ambush' ? 190 : e.mil || e.kind !== 'mate' ? 170 : T.keep, maxR = st === 'range' ? Math.min(w.range * 0.95, 520) : Math.min(w.range * 0.8, 440);
  e.losT -= dt;
  if (e.losT <= 0) { e.losT = 0.25; e.clear = d < maxR && (e.z > 0 || clearShot(e.x, e.y, t, owner)); }
  // the big war in the disputed ground: take cover, lean out to shoot, back down
  if (useCover(e, t) && coverFight(e, dt, t, w, owner)) return;
  // a teammate: walks to a spot with a clear shot instead of pushing at what is in the way
  if (e.kind === 'mate' && e.z <= 0 && !e.clear && d < maxR) {
    if (e.fsT === undefined || G.t > e.fsT || (e.fs && dist(e.x, e.y, e.fs.x, e.fs.y) < 8)) { e.fs = mateFireSpot(e, t, maxR, owner); e.fsT = G.t + (e.fs ? 1.5 : 0.7); }
    if (e.fs) { steer(e, e.fs.x, e.fs.y, e.spd, dt); return; }
  } else e.fs = null;
  if (e.clear) {
    e.flankT = 0; e.blockT = 0;
    if (e.z <= 0 && d > 30 && ciChase(e, t)) navigate(e, t.x, t.y, e.spd, dt);   // out of the house (or in) after them, firing on the run
    else if (e.dodgeT > 0) { steer(e, e.x - Math.sin(ang) * 60 * e.dodgeDir, e.y + Math.cos(ang) * 60 * e.dodgeDir, e.spd * 1.3, dt); }
    else if (e.z <= 0 && d < keep * (st === 'ambush' ? 0.7 : 0.45)) { const ax = e.x - Math.cos(ang) * 60, ay = e.y - Math.sin(ang) * 60; navigate(e, ax, ay, e.spd * 0.8, dt); }
    else if (st && atPlayer && e.z <= 0 && gangRing(e, t, keep, dt)) { /* spreading round the player, firing on the move */ }
    else { e.vx *= 0.75; e.vy *= 0.75; e.x += e.vx * dt; e.y += e.vy * dt; }
    e.a = ang;
    if (e.fireCD <= 0) allyShoot(e, t, w, owner, ang, 0);
  } else if (e.z <= 0) {
    if (ciChase(e, t)) navigate(e, t.x, t.y, e.spd, dt);   // 6zzi-trongcancu.js
    else if (d < 140) {
      // close but blocked (a tree, a post, a corner): step round it to one side, try the other side if that fails
      // still blocked after both sides: back off for a fresh angle
      e.flankT = (e.flankT || 0) + dt; e.blockT = (e.blockT || 0) + dt;
      if (!e.flank || e.flankT > 1.5) { e.flank = e.flank ? -e.flank : (Math.random() < 0.5 ? 1 : -1); e.flankT = 0; }
      if (e.blockT > 2.5) { navigate(e, e.x - Math.cos(ang) * 80 + Math.sin(ang) * 30 * e.flank, e.y - Math.sin(ang) * 80 - Math.cos(ang) * 30 * e.flank, e.spd * 1.1, dt); if (e.blockT > 4) e.blockT = 0; }
      else navigate(e, t.x - Math.sin(ang) * 55 * e.flank, t.y + Math.cos(ang) * 55 * e.flank, e.spd, dt);
    } else {
      // a gunman of a crew in the war holding the fire line: back to its place in the line, not a charge
      const tp = e.kind === 'gang' && e.crew && e.crew.brawl && e.crew.tac && e.role === 'fire' && e.crew.tac.mode === 'advance' ? brawlTacSpot(e) : null;
      if (tp && dist(e.x, e.y, tp.x, tp.y) > 40) navigate(e, tp.x, tp.y, e.spd * 0.85, dt);
      else { const g = st && atPlayer ? gangRingPoint(e, t, keep) : null; navigate(e, g ? g.x : t.x, g ? g.y : t.y, e.spd, dt); }
    }
  }
}
// one shot (or one shotgun blast) at t; harder to hit a target running across the line of fire
function allyShoot(e, t, w, owner, ang, extra) {
  if (!allyHasAmmo(e)) { e.thinkT = 0; return; }
  const ux = Math.cos(ang), uy = Math.sin(ang), lat = Math.abs(-uy * (t.vx || 0) + ux * (t.vy || 0));
  if (!w.throw && streetYieldShot(e,t,ux,uy)) return;
  const spread = streetSpread(e) + (e.kind === 'mate' ? 0.05 : e.kind === 'gang' ? (e.crew && ['range', 'ambush'].includes(e.crew.def.style) ? 0.045 : 0.07) : 0.035) + Math.min(0.12, lat / 1100) + (extra || 0);
  // gangsters and raiding officers firing at people (not zombies): weaker, slower shots, like
  // the police on foot, so a gunfight lasts a while and the player can fight back
  const street = ((e.kind === 'gang' || e.kind === 'police') && !(t.kind && ZK[t.kind])) || owner === 'army';
  // the big gang war: guns are weak there, so fights last and the ones with blades get to close in
  const brawl = street && (e.crew && e.crew.brawl || e.riot);
  if (w.throw) {
    // a bottle lobbed at the target (soft on the player like any street weapon)
    HITBY = e;
    throwBottle(e.x, e.y, ang + rr(-spread, spread) * 0.6, street ? Object.assign({}, w, { dmg: w.dmg * (t === P ? 0.35 : 0.5) }) : w, owner, dist(e.x, e.y, t.x, t.y) + rr(-8, 8), e.z, e.inCar || null);
    HITBY = null; e.swingT = 0.3; e.fireCD = w.rate * rr(2.2, 3.2);
    if (!e.inf) { e.ammo[e.weapon]--; if (e.ammo[e.weapon] <= 0) { allyNextWeapon(e); e.thinkT = 0; } }
    return;
  }
  // a Trẻ Trâu fight with another gang (6n-bikers.js): guns count for more, so the knives do not always win
  const rum = street && t !== P && rumbleCrew(e.crew);
  HITBY = e;
  shoot(e.x, e.y, ang + rr(-spread, spread), street ? Object.assign({}, w, { dmg: w.dmg * (owner === 'army' ? 0.08 : t === P ? 0.2 : brawl ? (e.riot ? 0.5 : t.riot ? 0.1 : 0.2) : rum ? 0.6 : 0.3) }) : w, owner, e.z);
  HITBY = null;
  e.fireCD = w.rate * (e.kind === 'mate' ? 1.5 : 1.8) * (street ? (brawl || rum ? 1.6 : 2.5) : 1) * rr(1, 1.35);
  if (!e.inf) { e.ammo[e.weapon]--; if (e.ammo[e.weapon] <= 0) { allyNextWeapon(e); e.thinkT = 0; } }
}

/* ---------- cover, dodging, staying alive ----------
   In the disputed ground (ARENA) a gunman picks a spot behind a piece of cover that is between
   it and its foe (findCover; each spot held by one person: COVER_CLAIM), runs there weaving,
   crouches ('hide'), then leans out past the end of a tall one or stands up behind a low one
   ('pop') to fire a burst, and ducks again. Hurt badly, it stays down longer and patches up a
   little. Bullets stop on tall cover by themselves (they are solid to sight); low cover stops
   most of them while crouched behind it (coverShield). Anyone shot in the open sidesteps (dodge). */
const COVER_CLAIM = new Map();
function useCover(e, t) {
  const w = WEAP[e.weapon];
  return !!(w && !w.melee && !e.inCar && !(e.z > 0) && (e.crew && e.crew.brawl || e.riot || e.kind === 'mate') && inArena(e.x, e.y, 60) && inArena(t.x, t.y, 200));
}
function releaseCover(e) { if (e.cv && COVER_CLAIM.get(e.cv.key) === e) COVER_CLAIM.delete(e.cv.key); e.cv = null; e.crouch = false; }
function findCover(e, th) {
  let best = null, bs = 1e18;
  ARENA.cover.forEach((c, ci) => {
    if (dist2(e.x, e.y, c.x, c.y) > 280 * 280) return;
    // the face turned away from the foe
    const ux = th.x - c.x, uy = th.y - c.y;
    let n = null, nd = 1e18; for (const f of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const dd = f[0] * ux + f[1] * uy; if (dd < nd) { nd = dd; n = f; } }
    const hz = n[1] !== 0, L = hz ? c.x1 - c.x0 : c.y1 - c.y0;
    const fx = n[0] ? (n[0] < 0 ? c.x0 : c.x1) + n[0] * 9 : c.x, fy = n[1] ? (n[1] < 0 ? c.y0 : c.y1) + n[1] * 9 : c.y;
    const slots = Math.max(1, Math.floor(L / 13));
    for (let k = 0; k < slots; k++) {
      const off = (k + 0.5) * L / slots - L / 2, sx = hz ? c.x + off : fx, sy = hz ? fy : c.y + off, key = ci + ':' + n + ':' + k;
      const who = COVER_CLAIM.get(key);
      if (who && who !== e && who.state !== 'down' && !who.gone && who.cv && who.cv.key === key) continue;
      if (!inArena(sx, sy, -8) || solidAt(sx, sy) || circAt(sx, sy, 5)) continue;
      if (!segBox(sx, sy, th.x, th.y, c, 1)) continue;          // the cover must be in the way
      const dT = dist(sx, sy, th.x, th.y); if (dT < 70) continue;
      // pushing forward: only spots well closer to the foe than now
      if (e.push && dT > dist(e.x, e.y, th.x, th.y) - 40) continue;
      const sc = dist(e.x, e.y, sx, sy) + Math.abs(dT - (e.push ? 110 : 200)) * 0.3 + Math.random() * 25;
      if (sc < bs) { bs = sc; best = { c, key, x: sx, y: sy, n, hz, off, L }; }
    }
  });
  if (!best) return null;
  // where to shoot from: past the nearer end of a tall one, or the same spot (stand up) behind a low one
  best.px = best.x; best.py = best.y;
  if (best.c.tall) {
    for (const s of [best.off >= 0 ? 1 : -1, best.off >= 0 ? -1 : 1]) {
      const end = best.L / 2 + 11, px = best.hz ? best.c.x + s * end : best.x, py = best.hz ? best.y : best.c.y + s * end;
      if (!solidAt(px, py) && !circAt(px, py, 5) && inArena(px, py, -6)) { best.px = px; best.py = py; break; }
    }
  }
  return best;
}
function coverFight(e, dt, t, w, owner) {
  let cv = e.cv;
  e.cvT = (e.cvT || 0) - dt;
  // every couple of seconds: is the cover still between us? (foes move round it)
  if (cv && e.cvT <= 0) { e.cvT = rr(1.6, 2.6); if (!segBox(cv.x, cv.y, t.x, t.y, cv.c, 1)) { releaseCover(e); cv = null; } }
  if (!cv) {
    if (e.cvWait > 0) { e.cvWait -= dt; e.crouch = false; return false; }
    cv = findCover(e, t);
    if (!cv) { e.cvWait = rr(1, 2); e.push = false; return false; }
    e.cv = cv; cv.phase = 'go'; cv.t = 0; cv.blockT = 0; cv.age = 0; cv.maxAge = rr(12, 20); COVER_CLAIM.set(cv.key, e); e.cvT = rr(1.6, 2.6); e.push = false;
  }
  const ang = Math.atan2(t.y - e.y, t.x - e.x), weak = e.hp < e.max * 0.35;
  cv.age += dt;
  if (cv.phase === 'go') {
    e.crouch = false;
    const d = dist(e.x, e.y, cv.x, cv.y);
    if (d < 8) { cv.phase = 'hide'; cv.t = rr(0.4, 1); e.vx = e.vy = 0; return true; }
    // sprint there weaving from side to side, firing now and then on the way
    const ga = Math.atan2(cv.y - e.y, cv.x - e.x), wv = Math.sin(G.t * 7 + e.phase * 3) * Math.min(1, d / 50) * 18;
    arenaWalk(e, cv.x - Math.sin(ga) * wv, cv.y + Math.cos(ga) * wv, e.spd * 1.2, dt);
    if (e.fireCD <= 0 && d > 40 && Math.random() < 0.02 && clearShot(e.x, e.y, t, owner)) { e.a = ang; allyShoot(e, t, w, owner, ang, 0.06); }
    cv.t += dt; if (cv.t > 6) { releaseCover(e); e.cvWait = 1; }       // could not get there
    return true;
  }
  if (cv.phase === 'hide') {
    e.crouch = true; e.vx *= 0.5; e.vy *= 0.5; e.a = ang;
    if (dist(e.x, e.y, cv.x, cv.y) > 4) steer(e, cv.x, cv.y, 50, dt);
    // badly hurt: stay down and patch up a little (only so much over the whole fight)
    if (weak && (e.healLeft === undefined ? (e.healLeft = e.max * 0.2) : e.healLeft) > 0) { const h = Math.min(e.healLeft, 5 * dt); e.hp += h; e.healLeft -= h; }
    cv.t -= dt;
    if (cv.t <= 0) { cv.phase = 'pop'; cv.t = rr(1.6, 3) * (weak ? 0.6 : 1); cv.blockT = 0; e.losT = 0; }
    return true;
  }
  // pop: lean out / stand up, fire, duck again
  e.crouch = false;
  const dp = dist(e.x, e.y, cv.px, cv.py);
  if (dp > 3) steer(e, cv.px, cv.py, e.spd * 1.1, dt); else { e.vx *= 0.5; e.vy *= 0.5; }
  e.a = ang;
  e.losT -= dt;
  if (e.losT <= 0) { e.losT = 0.2; e.clear = clearShot(e.x, e.y, t, owner); }
  if (e.clear && dp < 6 && e.fireCD <= 0) allyShoot(e, t, w, owner, ang, 0);
  if (!e.clear && dp < 6) cv.blockT += dt;
  cv.t -= dt;
  // no shot from here, or a long stand-off: move up to a spot nearer the foe
  if (cv.blockT > 1.2 || (cv.age > cv.maxAge && !weak)) { releaseCover(e); e.cvWait = 0.3; e.push = true; return true; }
  if (cv.t <= 0) { cv.phase = 'hide'; cv.t = rr(0.7, 1.5) * (weak ? 1.8 : 1); }
  return true;
}
// a bullet stopped by the low cover someone is crouched (or standing) behind
function coverShield(e, dx, dy) {
  const cv = e.cv; if (!cv || MELEE_NOW || cv.c.tall || cv.phase === 'go' || dist(e.x, e.y, cv.x, cv.y) > 12) return false;
  // the bullet came from the far side of the cover
  if (-dx * cv.n[0] - dy * cv.n[1] > -0.25) return false;
  if (Math.random() > (cv.phase === 'hide' ? 0.85 : 0.3)) return false;
  sparks(e.x - cv.n[0] * 10, e.y - cv.n[1] * 10, 2); puff(e.x - cv.n[0] * 10, e.y - cv.n[1] * 10, '#b8a888');
  return true;
}

function allyNextWeapon(e) {
  for (const k of NPC_GUNS) if ((e.ammo[k] || 0) > 0) { e.weapon = k; return; }
  e.weapon = 'fist';
  say(e, 'Hết đạn!', true);
}
function allyGoTo(e, x, y, dt, near) {
  const d = dist(e.x, e.y, x, y);
  if (d < (near || 16)) { e.vx *= 0.7; e.vy *= 0.7; e.x += e.vx * dt; e.y += e.vy * dt; return true; }
  navigate(e, x, y, d > 160 ? e.spd * (e.kind === 'mate' ? MATE_RUSH : 1) : d > 60 ? e.spd * 0.75 : 70, dt);
  return false;
}
function allyFollow(e, dt) {
  // a loose formation behind the player
  const n = Math.max(1, mates.length), k = mates.indexOf(e), side = (k - (n - 1) / 2) * 0.7;
  const back = P.a + Math.PI + side, r = 34 + (k % 2) * 12;
  const fx = P.x + Math.cos(back) * r, fy = P.y + Math.sin(back) * r, dp = dist(e.x, e.y, P.x, P.y);
  if (dp > 900 && !inView(e.x, e.y, 30)) { const s = freeSpotNear(P.x, P.y, 160, 260, true); if (s) { e.x = s.x; e.y = s.y; e.vx = e.vy = 0; e.path = null; return; } }
  if (allyGoTo(e, fx, fy, dt, 14)) e.a += wrapAng(P.a - e.a) * Math.min(1, dt * 3);
}

/* ---------- riding in the player's car ---------- */
// one teammate in the player's ride (the others take the team's cars: 6k-ride.js)
function carSeats(v) { return v.crew ? v.crew : v.type === 'moto' ? (v.passenger ? 0 : 1) : v.type === 'bus' ? 0 : 1; }
function matesCar(dt) {
  const v = P.car;
  for (const m of mates) {
    if (m.inCar && m.inCar !== v && !RIDE.cars.includes(m.inCar) && !(m.hei && heiWheel(m))) {
      // the player got out (or the car is gone): everyone climbs out around it
      const c = m.inCar, s = freeSpotNear(c.x, c.y, c.d.L / 2 + 10, c.d.L / 2 + 40, false) || { x: P.x, y: P.y };
      m.x = s.x; m.y = s.y; m.vx = m.vy = 0; m.inCar = null; m.path = null; m.state = 'idle'; m.thinkT = 0;
      if (c.passenger && c.passenger.mate === m) c.passenger = null;
    }
  }
  if (!v || v.dead) return;
  let used = mates.filter(m => m.inCar === v).length;
  for (const m of mates) {
    if (m.inCar || m.state === 'down' || v.crew && !m.hei) continue;   // (the car of a robbery is for its crew: the player's own people take the next car, 6k-ride.js)
    const d = dist(m.x, m.y, v.x, v.y);
    // close enough and the car is not racing away: climb in; left far behind out of sight: catch up
    if (used < carSeats(v) && ((d < v.d.L / 2 + 22 && v.speed < 60) || (d > 700 && !inView(m.x, m.y, 30)))) {
      m.inCar = v; used++; m.hold = null; m.boardV = null; say(m, 'car', true); carDoor(v, used % 2 ? 1 : 0, 0.7);
      // on the back of the player's bike: there for all to see
      if (v.type === 'moto') v.passenger = { shirt: m.look.shirt, helmet: m.capCol || '#e8e4da', mate: m };
      continue;
    }
  }
}
// shooting out of the window at zombies near the car
function mateDriveBy(m, dt) {
  const v = m.inCar; m.x = v.x; m.y = v.y; m.fireCD -= dt; m.thinkT -= dt; m.sayT -= dt; m.sayCD -= dt; m.swingT -= dt;
  const w = WEAP[m.weapon], bike = v.type === 'moto';
  if (w.melee && !(bike && w.blade)) {
    // a blade is no use from inside a car: the gun, if there is one
    if (m.thinkT <= 0) { m.thinkT = 0.6; if (NPC_GUNS.some(k => (m.ammo[k] || 0) > 0)) allyNextWeapon(m); }
    return;
  }
  if (!w.melee && !allyHasAmmo(m)) { if (m.thinkT <= 0) { m.thinkT = 0.5; allyNextWeapon(m); } return; }
  const R = w.melee ? w.reach + 22 : 320;
  if (m.thinkT <= 0) {
    m.thinkT = rr(0.3, 0.5); m.tgt = null;
    let bd = R;
    for (const t of allyFoes(m)) { const d = dist(v.x, v.y, t.x, t.y); if (d < bd && (w.melee || clearShot(v.x, v.y, t))) { bd = d; m.tgt = t; } }
    // with a gun: the cars of the player's foes too (the one the team's car goes after first)
    if (!w.melee) for (const f of carFoes()) {
      if (!f.d || f === v || f.dead) continue;
      const d = dist(v.x, v.y, f.x, f.y) * (f === RIDE.tgt ? 0.5 : 1);
      if (d < bd && hasLOS(v.x, v.y, f.x, f.y)) { bd = d; m.tgt = f; }
    }
  }
  const t = m.tgt;
  if (!t || t.dead || t.state === 'dead' || t.state === 'down' || m.fireCD > 0) return;
  const ang = Math.atan2(t.y - v.y, t.x - v.x);
  if (w.melee) {
    if (dist(v.x, v.y, t.x, t.y) > R) return;
    m.swingT = 0.24; m.fireCD = w.rate * 1.3; meleeHit(v.x, v.y, ang, Object.assign({}, w, { reach: w.reach + 10 }), 'mate');
    return;
  }
  // from just outside the car, so the shot does not hit the car it comes from
  const r = Math.max(v.d.L, v.d.W) / 2 + 4;
  shoot(v.x + Math.cos(ang) * r, v.y + Math.sin(ang) * r, ang + rr(-0.07, 0.07), w, 'mate', 0);
  m.fireCD = w.rate * 2.2 * rr(1, 1.4); G.mateCarShots = (G.mateCarShots || 0) + 1;
  if (Math.random() < 0.15) say(m, pick(['Ăn đạn này!', 'Bắn từ xe nè!', 'Chạy đi đâu!']));
  if (!m.inf) { m.ammo[m.weapon]--; if (m.ammo[m.weapon] <= 0) allyNextWeapon(m); }
}

/* ---------- getting hurt ---------- */
function hurtAlly(e, dmg, dx, dy) {
  if (e.state === 'down' || (e.inCar && !e.inCar.biker)) return;   // a Trẻ Trâu rider can be hit on the bike
  if (HITBY && HITBY !== e && dmg > 0) bkHitHook(e, HITBY);   // (shot at from behind cover counts too)
  if (!e.inCar && coverShield(e, dx, dy)) return;
  // shot in the open: a quick sidestep, and look for cover sooner
  if (!MELEE_NOW && !e.inCar && dmg > 0 && !(e.z > 0) && !(e.post && !e.riot) && !(e.dodgeT > 0)) { e.dodgeT = rr(0.35, 0.6); e.dodgeDir = Math.random() < 0.5 ? -1 : 1; e.cvWait = 0; }
  if (e.kt && ktHit(e, dmg, dx, dy)) return;   // one with a name does not just die (6zzz-kethu.js)
  e.hp -= dmg / NPC_TOUGH; if (FIGHTPHYS.on) fpHit(e, dmg, dx, dy); else { e.vx += dx * 50; e.vy += dy * 50; } e.calmT = 0;   // vật lý đòn đánh (6zi-fightphys.js)
  if (dmg > 3) bleed(e.x, e.y, dx, dy, 4); else puff(e.x, e.y, '#d8d2c4');
  if (dmg > 2) voxHurt(e, e.hp <= 0 ? 'down' : 'hit');
  if (e.hp <= 0) {
    releaseCover(e); deathFx(e.x, e.y, dx, dy); dropWeapon(e);
    if (e.kind==='mate') e.aidSpoken=false;
    e.hp = 0; e.state = 'down'; e.downT = e.kind === 'mate' ? 14 : 6; e.vx = dx * 90; e.vy = dy * 90; e.tgt = null;
    say(e, 'down', true);
    if (e.kind === 'mate') toast(e.name + ' bị hạ gục · đứng cạnh để đỡ dậy');
  }
}

/* ---------- per-frame update ---------- */
function allyStep(e, dt) {
  e.sayT -= dt; e.sayCD -= dt; e.fireCD -= dt; e.swingT -= dt; if (e.dodgeT > 0) e.dodgeT -= dt;
  if (e.hop) { hopStep(e, dt); return; }
  if (e.knockT > 0 && e.state !== 'down') {   // thrown off a bike: slide, lie a moment, get up
    e.knockT -= dt; const f = Math.exp(-3 * dt); e.vx *= f; e.vy *= f; e.x += e.vx * dt; e.y += e.vy * dt; pedCollideStatic(e, 6); return;
  }
  if (e.state === 'down') {
    const f = Math.exp(-4 * dt); e.vx *= f; e.vy *= f; e.x += e.vx * dt; e.y += e.vy * dt; pedCollideStatic(e, 6);
    // the player standing by helps a teammate up much faster
    const help = e.kind === 'mate' && P.active && !P.car && P.downT <= 0 && dist(P.x, P.y, e.x, e.y) < 40;
    e.downT -= dt * (help ? 5 : 1);
    if (e.downT <= 0) {
      if (e.kind !== 'mate') { e.gone = true; return; }
      e.hp = e.max * 0.6; e.state = 'idle'; e.thinkT = 0; say(e, 'up', true);
    }
    return;
  }
  if (e.z <= 0) bodyHitByCars(e, 6, (v, vn, nx, ny) => { if (e.crew && v.driver === 'player') gangProvoke(e.crew);
    if (FIGHTPHYS.on) {   // mass and speed (6zi-fightphys.js)
      if (e.fpCar === v) return;
      const h = fpCarHit(e, v, nx, ny); FP_NOPUSH = true; try { hurtAlly(e, h.dmg, h.nx, h.ny); } finally { FP_NOPUSH = false; }
      e.vx = h.bx; e.vy = h.by; e.fpx = e.fpy = 0; if (e.state !== 'down') e.knockT = clamp(0.8 + h.u / 90, 1.2, 5);
      sfxThud(e.x, e.y); return;
    }
    hurtAlly(e, Math.min(22, vn * (v.driver === 'player' ? 0.03 : 0.06)), nx, ny); if (e.state !== 'down') { e.vx = v.vx * 0.6 + nx * 60; e.vy = v.vy * 0.6 + ny * 60; } sfxThud(e.x, e.y); });
  if (e.state === 'down') return;
  // patching up slowly while nothing is going on
  e.calmT += dt;
  if (e.calmT > 4 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + 5 * dt);
  e.thinkT -= dt;
  if (e.thinkT <= 0) { e.thinkT = rr(0.25, 0.4); allyThink(e); }
  if (e.state === 'fight') e.calmT = 0; else if (e.cv || e.crouch) releaseCover(e);
  if (e.kind==='mate' && STREET_AID.size && streetHelp(e,dt)) return;
  switch (e.state) {
    case 'fight': allyFight(e, dt); break;
    case 'hang': case 'hunt': case 'raid': case 'flee': case 'boss': case 'run': case 'surrender': case 'tac': gangMove(e, dt); break;
    case 'arm': case 'heal': {
      const g = e.goal;
      if (!g || (g.t > 0 && !ARMORIES.includes(g)) || (g.drop && g.life <= 0) || (!ARMORIES.includes(g) && ITEMS.indexOf(g) < 0)) { e.thinkT = 0; e.goal = null; break; }
      if (allyGoTo(e, g.x, g.y, dt, 18)) { allyTake(e, g); e.goal = null; e.thinkT = 0; }
      break;
    }
    case 'follow': allyFollow(e, dt); break;
    case 'board': {
      // walk to the team's car and get in
      const v = e.boardV;
      if (!v || v.dead || vehicles.indexOf(v) < 0 || v.driver === 'player') { e.boardV = null; e.thinkT = 0; break; }
      if (allyGoTo(e, v.x, v.y, dt, v.d.L / 2 + 12)) { carDoor(v, 1, 0.6); e.inCar = v; e.boardV = null; e.x = v.x; e.y = v.y; e.vx = e.vy = 0; say(e, 'car', true); }
      break;
    }
    case 'hold': if (!e.hold) { e.thinkT = 0; break; } if (allyGoTo(e, e.hold.x, e.hold.y, dt, 12)) e.a += wrapAng(Math.atan2(e.y - P.y, e.x - P.x) - e.a) * Math.min(1, dt * 2); break;
    case 'escort': {
      const dp = dist(e.x, e.y, P.x, P.y);
      if (dp > 1300 && !inView(e.x, e.y, 30)) { const s = freeSpotNear(P.x, P.y, 300, 420, true); if (s) { e.x = s.x; e.y = s.y; e.path = null; } }
      if (dp > 150) navigate(e, P.car ? P.car.x : P.x, P.car ? P.car.y : P.y, e.spd, dt); else { e.vx *= 0.8; e.vy *= 0.8; e.x += e.vx * dt; e.y += e.vy * dt; }
      break;
    }
    case 'guard': {
      const p = e.post;
      if (!p) break;
      if (p.route) {
        // patrol: walk the loop of points around the yard
        const q = p.route[e.ri || 0];
        if (allyGoTo(e, q.x, q.y, dt, 14)) e.ri = ((e.ri || 0) + 1) % p.route.length;
      } else if (e.z > 0 || allyGoTo(e, p.x, p.y, dt, 10)) { e.a += wrapAng(p.a - e.a) * Math.min(1, dt * 2); e.vx = e.vy = 0; }
      break;
    }
    case 'leave': navigate(e, e.x + Math.cos(e.a) * 80, e.y + Math.sin(e.a) * 80, 60, dt); if (!inView(e.x, e.y, 40)) e.removeT += dt; if (e.removeT > 1) e.gone = true; break;
  }
  if (Math.hypot(e.vx, e.vy) > 6 && e.state !== 'fight') e.a = Math.atan2(e.vy, e.vx);
  for (const z of zombies) if (z.state !== 'dead' && dist2(z.x, z.y, e.x, e.y) < 400) separate(e, z, 7 + ZK[z.kind].r);
}

/* ---------- the base garrison and the zombie-night reinforcements ---------- */
const POSTS = [];
{
  const B = BASE;
  for (const T of B.towers) POSTS.push({ x: T.x, y: T.y, z: B.towerH, a: Math.atan2(T.y - B.cy, T.x - B.cx), weapon: 'rifle' });
  POSTS.push({ x: B.gx - B.gw - 14, y: B.y1 - 44, a: Math.PI / 2, weapon: 'rifle' }, { x: B.gx + B.gw + 14, y: B.y1 - 44, a: Math.PI / 2, weapon: 'smg' });
  const k0 = POSTS.length;   // the posts below were laid out before the base moved out by BASE_DX
  POSTS.push({ x: -1150, y: 4420, a: 0, weapon: 'rifle', route: [{ x: -1150, y: 4420 }, { x: -940, y: 4420 }, { x: -940, y: 4680 }, { x: -1100, y: 4680 }] });
  POSTS.push({ x: -820, y: 4600, a: 0, weapon: 'shotgun', route: [{ x: -820, y: 4600 }, { x: -820, y: 4300 }, { x: -1000, y: 4280 }, { x: -1000, y: 4560 }] });
  POSTS.push({ x: -1100, y: 4160, a: 0, weapon: 'smg', route: [{ x: -1100, y: 4160 }, { x: -1100, y: 4385 }, { x: -1272, y: 4390 }, { x: -1272, y: 4270 }] });
  POSTS.push({ x: -790, y: 4180, a: 0, weapon: 'rifle', route: [{ x: -790, y: 4180 }, { x: -790, y: 4640 }, { x: -900, y: 4640 }, { x: -900, y: 4540 }] });
  // sentries: barracks doors, the command post, the helipad, the armory, the trucks, the gate
  const S = (x, y, a, w) => POSTS.push({ x, y, a, weapon: w || 'rifle' });
  S(-1180, 4258, Math.PI / 2); S(-1180, 4378, Math.PI / 2, 'smg'); S(-860, 4268, Math.PI / 2); S(-925, 4268, Math.PI / 2, 'shotgun');
  S(-800, 4450, 0); S(-960, 4450, Math.PI); S(-950, 4560, 0, 'smg'); S(-1150, 4505, 0); S(-1150, 4590, 0, 'shotgun');
  S(-1000, 4375, Math.PI); S(-1270, 4480, Math.PI); S(-800, 4330, 0, 'smg');
  for (let k = k0; k < POSTS.length; k++) { const p = POSTS[k]; p.x += BASE_DX; if (p.route) for (const q of p.route) q.x += BASE_DX; }
  S(B.gx - 22, B.y1 - 84, Math.PI / 2); S(B.gx + 22, B.y1 - 84, Math.PI / 2, 'smg');
  for (let k = POSTS.length - 1; k >= 0; k--) if (!POSTS[k].z && (solidAt(POSTS[k].x, POSTS[k].y) || circAt(POSTS[k].x, POSTS[k].y, 6))) POSTS.splice(k, 1);
  for (const p of POSTS) { p.refillT = 0; p.who = null; }
}
const ARMY = { near: false, reinfT: 0, hostile: false, inT: 0, grace: 3, warned: false, leftT: 0, wasSafe: false, safeSaid: false };
/* The base is its own world. By day it is off limits: walk or drive in and the soldiers warn you,
   then open fire until you are well outside. At night (and on Zombie Night) it is a shelter:
   zombies do not go after anyone inside and the soldiers leave you alone until morning. */
const baseSafe = () => ZG.on || isNightClock();
const sheltered = (x, y) => baseSafe() && inBase(x, y, 30);
function armyUpdate(dt) {
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y;
  const inside = P.active && !G.over && P.downT <= 0 && inBase(px, py, 4);
  if (G.over || !P.active) { ARMY.hostile = false; ARMY.inT = 0; }
  if (nnPass()) { ARMY.inT = 0; ARMY.wasSafe = false; return; }   // a soldier in uniform (6zx-nhapngu.js)
  if (baseSafe()) {
    if (ARMY.hostile) { ARMY.hostile = false; toast('Trời tối: lính thôi truy đuổi, căn cứ mở cửa che chở', 3); }
    ARMY.inT = 0; ARMY.wasSafe = inside;
    if (inside && !ARMY.safeSaid) { ARMY.safeSaid = true; toast('Căn cứ quân đội: anh được che chở khỏi zombie tới sáng', 3.5); }
    if (!inside) ARMY.safeSaid = false;
    return;
  }
  ARMY.safeSaid = false;
  if (inside) {
    // morning came while sheltering: time to leave; walking in by day: one warning
    if (ARMY.inT === 0) {
      ARMY.grace = ARMY.wasSafe ? 30 : 3; ARMY.warned = false;
      if (ARMY.wasSafe) bigMsg('TRỜI SÁNG RỒI', 'Rời căn cứ quân đội trong 30 giây', 'bad', 3);
    }
    ARMY.wasSafe = false;
    ARMY.inT += dt; ARMY.leftT = 0;
    if (!ARMY.hostile && !ARMY.warned) {
      ARMY.warned = true;
      const s = soldiers.find(e => e.post && e.state !== 'down');
      if (s) say(s, 'Khu quân sự! Ra ngoài ngay!', true);
      if (ARMY.grace < 10) toast('Khu quân sự cấm vào ban ngày · ra ngay kẻo bị bắn!', 3);
    }
    if (!ARMY.hostile && ARMY.inT > ARMY.grace) {
      ARMY.hostile = true;
      for (const e of soldiers) if (e.post) { e.thinkT = 0; }
      const s = soldiers.find(e => e.post && e.state !== 'down'); if (s) say(s, 'Kẻ xâm nhập! Bắn!', true);
    }
  } else {
    ARMY.inT = 0; ARMY.wasSafe = false;
    if (ARMY.hostile) {
      ARMY.leftT += dt * (inBase(px, py, 220) ? 0.3 : 1);
      if (ARMY.leftT > 6) { ARMY.hostile = false; toast('Lính quân đội đã thôi truy đuổi', 2.5); for (const e of soldiers) if (e.post) e.thinkT = 0; }
    }
  }
}
function spawnSoldier(x, y, o) {
  const s = makeAlly('soldier', x, y, SOLDIER_LOOK(), Object.assign({ hp: 160, max: 160, inf: true, spd: 118, mil: true }, o));
  allyGive(s, o && o.weapon || 'rifle');
  soldiers.push(s); return s;
}
function garrisonUpdate(dt) {
  const d = dist(cam.x, cam.y, BASE.cx, BASE.cy);
  if (d > 3400 && ARMY.near) {
    // far away: the base goes quiet (the garrison is rebuilt when the player comes back)
    ARMY.near = false;
    for (let k = soldiers.length - 1; k >= 0; k--) if (soldiers[k].post && !soldiers[k].riot && !soldiers[k].nestSq && !soldiers[k].story) soldiers.splice(k, 1);
    for (const p of POSTS) { p.who = null; p.refillT = 0; }
  }
  if (d < 2800) ARMY.near = true;
  if (!ARMY.near) return;
  for (const p of POSTS) {
    if (p.who && !p.who.gone && soldiers.includes(p.who)) continue;
    p.who = null;
    if (p.refillT > 0) { p.refillT -= dt; continue; }
    // a fresh soldier walks out of the barracks (or simply is at the post if nobody is watching)
    const door = BASE.barracks[0], sx = (door.x0 + door.x1) / 2, sy = door.y1 + 12;
    const at = inView(p.x, p.y, 40) && !p.z ? { x: sx, y: sy } : { x: p.x, y: p.y };
    p.who = spawnSoldier(at.x, at.y, { post: p, z: p.z || 0, a: p.a, weapon: p.weapon, state: 'guard' });
    p.refillT = 25;
  }
}
// zombie night: each wave the army sends a squad from the base to fight beside the player
function sendReinforcements() {
  if (!ZG.on) return;
  const have = soldiers.filter(s => s.escort && s.state !== 'down').length, want = Math.min(6, 2 + Math.floor(ZG.wave / 2));
  let n = Math.max(0, want - have), made = 0;
  // they come in a troop carrier when there is a road to come by
  const rs = n && roadSpot(P.x, P.y, 380, 640, 'van', true), car = rs ? armyCar(rs.x, rs.y, rs.a, { role: 'parked' }) : null; if (car) { car.army = true; car.throttle = 0; }
  for (let tries = 0; tries < 40 && made < n; tries++) {
    let s = car && tries < 8 ? troopSpot(car, tries) : null; if (s && (solidAt(s.x, s.y) || circAt(s.x, s.y, 5))) s = null;
    if (!s) s = freeSpotNear(P.x, P.y, 380, 600, true); if (!s) continue;
    const e = spawnSoldier(s.x, s.y, { escort: true, state: 'escort', weapon: pick(['rifle', 'rifle', 'smg', 'shotgun']) });
    e.a = Math.atan2(P.y - s.y, P.x - s.x); made++;
    if (made === 1) say(e, 'Quân đội tới rồi!', true);
  }
  if (made) toast('Quân đội tiếp viện · ' + made + ' lính đang tới yểm trợ');
}
function alliesUpdate(dt) {
  if (G.state === 'title' || !P.active) return;
  armoryPlayer(dt);
  armyUpdate(dt);
  garrisonUpdate(dt);
  matesCar(dt);
  rideUpdate(dt);
  for (let k = mates.length - 1; k >= 0; k--) {
    const m = mates[k];
    if (m.inCar) { if (m.inCar === P.car || RIDE.cars.includes(m.inCar)) mateDriveBy(m, dt); continue; }
    allyStep(m, dt);
  }
  for (let k = soldiers.length - 1; k >= 0; k--) {
    const s = soldiers[k];
    allyStep(s, dt);
    if (s.gone || (s.escort && !ZG.on && !HORDE.on && !s.nestSq && !s.nnSq)) soldiers.splice(k, 1);
  }
  // keep allies from standing inside each other or the player
  const all = mates.concat(soldiers);
  gangsUpdate(dt);
  for (let a = 0; a < all.length; a++) {
    const A = all[a]; if (A.inCar || A.z > 0 || A.state === 'down') continue;
    if (!P.car) { const x = P.x, y = P.y; separate(A, P, 13); if (A.hei) { P.x = x; P.y = y; } }   // the crew of a robbery steps aside, it never shoves the player out of the shop
    for (let b = a + 1; b < all.length; b++) { const B = all[b]; if (!B.inCar && B.z <= 0 && B.state !== 'down') separate(A, B, 13); }
  }
}
// the team is saved with the game and walks in again on the next visit
function mateSaveData() {
  return mates.filter(m => !m.hei).map(m => ({ name: m.name, trait: m.trait, mil: !!m.mil, look: m.look, weapon: m.weapon, ammo: m.ammo, hp: Math.round(m.hp), max: m.max, cap: m.capCol || null, gang: m.gang >= 0 || m.gang === 'own' ? m.gang : -1 }));
}
function matesRestore(list) {
  if (!Array.isArray(list)) return;
  for (const d of list.slice(0, MATE_MAX)) {
    if (!d || typeof d.name !== 'string' || !d.look) continue;
    const s = freeSpotNear(P.x, P.y, 30, 80, false) || { x: P.x + 20, y: P.y };
    const m = makeAlly('mate', s.x, s.y, d.look, { name: d.name.slice(0, 20), trait: TRAITS[d.trait] ? d.trait : 'xathu', mil: !!d.mil, spd: d.mil ? 118 : 132, max: d.max > 0 && d.max <= 200 ? d.max : 100 });
    if (m.mil) { m.inf = true; }
    if (typeof d.cap === 'string') m.capCol = d.cap;
    if ((d.gang >= 0 && d.gang < GANG_DEFS.length) || d.gang === 'own') m.gang = d.gang;
    m.hp = clamp(+d.hp || m.max, 1, m.max);
    for (const k in d.ammo || {}) if (isGun(k) && d.ammo[k] > 0) m.ammo[k] = Math.min(d.ammo[k] | 0, WEAP[k].pick * 6);
    m.weapon = WEAP[d.weapon] && (WEAP[d.weapon].melee || m.inf || m.ammo[d.weapon] > 0) ? d.weapon : 'fist';
    m.slot = mates.length; mates.push(m);
  }
}
function clearAllies() {
  mates.length = 0; soldiers.length = 0; ARMY.near = false; clearGangs(); RIDE.cars.length = 0; RIDE.trails.clear(); RIDE.waitT = 0; RIDE.tgt = null;
  for (const p of POSTS) { p.who = null; p.refillT = 0; }
  for (const A of ARMORIES) A.cd = 0;
}
// after being knocked out or arrested: the team finds the player again
function alliesRegroup() {
  for (const m of mates) {
    m.inCar = null; m.tgt = null; m.hold = null; m.state = 'idle'; m.hp = Math.max(m.hp, m.max * 0.6); m.path = null;
    const s = freeSpotNear(P.x, P.y, 30, 70, false) || { x: P.x, y: P.y }; m.x = s.x; m.y = s.y; m.vx = m.vy = 0;
  }
}
function zombieAllyTarget(z, bd) {
  // the closest ally the zombie would rather bite than its current pick
  let best = null;
  for (const list of [mates, soldiers, gangers, raiders]) for (const e of list) {
    if (e.state === 'down' || e.inCar || e.z > 0 || e.gone || sheltered(e.x, e.y)) continue;
    const d = dist(z.x, z.y, e.x, e.y); if (d < bd) { bd = d; best = e; }
  }
  return best ? { t: best, d: bd } : null;
}

/* ---------- drawing ---------- */
// the gun is up to shoot; running up to somebody it stays low. A blade is held on guard only close to the enemy
const foeNear = e => !!e.tgt && dist2(e.x, e.y, e.tgt.x, e.tgt.y) < 95 * 95;
const gunReady = e => e.fireCD > 0 || !!e.tgt && (Math.hypot(e.vx, e.vy) < 28 || foeNear(e));
function drawAllies3() {
  const dq = QB.decN, aq = QB.decA, shadowA = 0.5 - R3.night * 0.18;
  const one = (e, mate) => {
    if (e.inCar || !inView(e.x, e.y, 30)) return;
    const down = e.state === 'down' || e.knockT > 0, moving = Math.hypot(e.vx, e.vy) > 8;
    const o = Object.assign(heldWeapon(down ? null : e.weapon, e.swingT / 0.24), WEAP[e.weapon].blade ? dvOf(e) : null, { y: e.z || e.hopY || 0, vo: down ? undefined : voOf(e) });
    if (o.gun) o.up = raiseGun(e, gunReady(e)); else if (o.blade) o.rdy = foeNear(e);
    if (e.mil) o.helmet = '#4f5d35';
    if (e.capCol && !e.look.bare) { o.cap = true; o.capCol = e.capCol; }
    o.fall = fallOf(e, down); if (e.crouch && !down) o.crouch = true; if (e.act && !down && !(e.actAt > G.t)) o.act = e.act;
    o.vary = true; o.see = !o.gun && !e.tgt;
    o.ez = e.ez || 0; o.hp = e.hp; if (!down && puffing(e)) { o.act = 'puff'; o.up = 0; }
    person(e.look, e.x, e.y, e.a, down ? 'down' : 'walk', e.phase, moving && !down, o);
    if (!e.z) qPush(dq, e.x, (e.ez || 0) + 0.5, e.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, shadowA);
    if (mate) qPush(aq, e.x, (e.ez || 0) + 0.7, e.y, 0, 24, 24, ...atCell(AT.ring), 0.35, 1, 0.55, down ? 0.4 + 0.4 * Math.sin(G.t * 8) : 0.5);
  };
  for (const m of mates) one(m, true);
  for (const s of soldiers) one(s, false);
  drawGangs3();
  // armories: a weapon rack in a soft green ring
  const t = G.t;
  for (const A of ARMORIES) {
    if (!inView(A.x, A.y, 40)) continue;
    instPush(IM.rack, A.x, 0, A.y, A.base ? Math.PI / 2 : 0, 0, 0, 1, 1, 1, 1, 0.1);
    qPush(aq, A.x, 0.8, A.y, 0, 52, 52, ...atCell(AT.ring), 0.55, 0.85, 0.35, 0.55 + 0.3 * Math.sin(t * 3));
  }
}
// name tags with health for teammates, speech bubbles for everyone
const PED_SAYCOL = { scared: '#ffd34d', angry: '#ff6b5c', happy: '#8fe08a', sad: '#8fb6ff', surprised: '#ffffff', calm: '#e8e4da' };
function drawAllyTags(c) {
  drawCarShotTags(c);   // NPC drivers who were shot at (6za-carshot.js)
  castTags(c); drawCsgtTags(c);      // traffic police shouting (6zb-csgt.js)
  const tag = (e, mate) => {
    if (!inView(e.x, e.y, 20)) return;
    if (e.inCar) {
      // the team's own car: its order over it, by the first one in it
      const R = e.inCar;
      if (mate && RIDE.cars.includes(R) && R.ai && mates.find(m => m.inCar === R) === e && !(e.sayT > 0)) {
        const q = project(e.x, 24, e.y, _pp), C = RIDE_MODES[R.mode] || RIDE_MODES.rear;
        if (q && tagAlpha(R, e.x, e.y, 24, 350) > 0.5) tagPill('ĐÀN EM · ' + C[0], q.x, q.y - 10, C[1], false);
      }
      // riding: only what they shout, over the car
      const bk = !!e.inCar.biker;
      if (!(mate || bk) || !(e.sayT > 0) || !e.say) return;
      const q = project(e.x, 22, e.y, _pp); if (!q || q.w > 900) return;
      c.globalAlpha = Math.min(1, e.sayT * 2); tagPill(e.say, q.x, q.y - 10 - (bk ? e.inCar.riders.indexOf(e) : mates.indexOf(e) % 2) * 18, bk ? '#ff7ad9' : '#5be38a', true); c.globalAlpha = 1;
      return;
    }
    const p = project(e.x, 27 + (e.z || 0), e.y, _pp); if (!p || p.w > 1300) return;
    if (!mate && e.story && e.name && p.w < 1000) tagPill(e.name, p.x, p.y - 12, e.state === 'down' ? '#ff9fb4' : '#ffd34d', false);   // the story's people (6y-story.js)
    if (mate) {
      tagPill(e.name, p.x, p.y - 12, e.state === 'down' ? '#ff4b5c' : '#5be38a', false);
      const w = 30; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(p.x - w / 2, p.y - 1, w, 4); c.fillStyle = e.hp < e.max * 0.3 ? '#ff4b5c' : '#5be38a'; c.fillRect(p.x - w / 2, p.y - 1, w * clamp(e.hp / e.max, 0, 1), 4);
    } else if (e.hp < e.max && e.state !== 'down') { const w = 26; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(p.x - w / 2, p.y, w, 4); c.fillStyle = '#b9d36b'; c.fillRect(p.x - w / 2, p.y, w * clamp(e.hp / e.max, 0, 1), 4); }
    if (e.sayT > 0 && e.say && p.w < 900) { c.globalAlpha = Math.min(1, e.sayT * 2); tagPill(e.say, p.x, p.y - (mate ? 40 : 22), mate ? '#5be38a' : '#b9d36b', true); c.globalAlpha = 1; }
  };
  for (const m of mates) tag(m, true);
  for (const s of soldiers) tag(s, false);
  drawGangTags(c);
  drawHordeTags(c);
  // what passers-by say, coloured by how they feel
  for (const e of peds) {
    if (!(e.sayT > 0) || !e.say || !inView(e.x, e.y, 20)) continue;
    const p = project(e.x, e.state === 'down' ? 10 : 22, e.y, _pp); if (!p || p.w > 700) continue;
    c.globalAlpha = Math.min(1, e.sayT * 2); tagPill(e.say, p.x, p.y, PED_SAYCOL[e.emo] || '#e8e4da', true); c.globalAlpha = 1;
  }
  // a label over armories close by
  for (const A of ARMORIES) {
    if (dist(A.x, A.y, P.x, P.y) > 260 || !inView(A.x, A.y, 20)) continue;
    const p = project(A.x, 40, A.y, _pp); if (p) tagPill(A.name, p.x, p.y, '#9fd35a', false);
  }
}
