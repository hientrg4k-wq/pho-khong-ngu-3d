/* =========================================================
   Combat on foot, police officers, pickups, zombie night
   Cartoon violence: people get knocked down, zombies fade away.
   ========================================================= */
// new kinds go at the end: online play sends a weapon as its index here
const WORDER = ['fist', 'pistol', 'smg', 'shotgun', 'rifle', 'sword', 'spear', 'machete', 'pigknife', 'bottle'];
const GUNS = ['pistol', 'smg', 'shotgun', 'rifle'], BLADES = ['sword', 'spear', 'machete', 'pigknife'], THROWN = ['bottle'];
const isGun = k => GUNS.includes(k);
function gunAmmo() { let n = 0; for (const k of GUNS) n += P.ammo[k]; return n; }
function hasWeapons() { return gunAmmo() > 0 || BLADES.some(k => P.ammo[k] > 0) || THROWN.some(k => P.ammo[k] > 0); }
function noWeapons() { const a = { fist: Infinity }; for (const k of GUNS.concat(BLADES, THROWN)) a[k] = 0; return a; }
// guns hit softer (the user asked): every gun, whoever holds it, does GUN_K of its listed damage
for (const k of GUNS) WEAP[k].dmg = Math.round(WEAP[k].dmg * GUN_K);
// people (teammates, soldiers, gangs, police) take NPC_TOUGH times as many hits as before (hurtAlly, hurtCop)
Object.assign(P, { ammo: noWeapons(), swingT: 0, z: 0, vz: 0, jumpHeld: false, weapon: 'fist', fireCD: 0, aim: 0, aimYaw: 0, aimX: 0, aimY: 0, aimH: 13, aiming: false, armor: 0, punchT: 0, gunUp: 0, fireQ: 0, crouch: false, leanP: 0, leanR: 0 });
const tracers = [], flashes = [], cops = [], zombies = [];
// drawn size: the big ones bigger (the King three times a man)
const ZSCALE = { tank: 1.55, king: 3 };
const zScale = z => ZSCALE[z.kind] || 1;
const zHeavy = z => z.kind === 'tank' || z.kind === 'king';
const ZG = { on: false, wave: 0, kills: 0, score: 0, turned: 0, breakT: 0, toSpawn: 0, spawnT: 0, runnerP: 0, tanks: 0, groanT: 0, panicT: 0, best: { score: 0, wave: 0, kills: 0 } };
try { const b = JSON.parse(gameProgress.getItem('pkn-zbest') || 'null'); if (b && typeof b.score === 'number') ZG.best = b; } catch (e) { /* storage unavailable */ }

/* ---------- pickups: guns, health, armor ---------- */
const ITEMS = [];
(function () {
  const rnd = mulberry32(4242), cands = [];
  for (const r of regions) if (r.alley) { const a = r.alley; cands.push({ x: a.h ? lerp(a.x0 + 60, a.x1 - 60, rnd()) : (a.x0 + a.x1) / 2, y: a.h ? (a.y0 + a.y1) / 2 : lerp(a.y0 + 60, a.y1 - 60, rnd()) }); }
  for (const r of regions) if (['park', 'downtown', 'parking', 'stadium', 'pagoda', 'gas'].includes(r.type)) for (let k = 0; k < 3; k++) { const x = lerp(r.in.x0 + 30, r.in.x1 - 30, rnd()), y = lerp(r.in.y0 + 30, r.in.y1 - 30, rnd()); if (!solidAt(x, y) && !circAt(x, y, 16)) cands.push({ x, y }); }
  const kinds = ['pistol', 'smg', 'shotgun', 'health', 'armor', 'pistol', 'smg', 'health', 'shotgun', 'armor', 'pistol', 'health', 'smg', 'pistol', 'rifle', 'sword', 'spear', 'machete', 'rifle', 'machete', 'sword', 'pigknife', 'bottle', 'bottle', 'pigknife'];
  const chosen = [];
  for (let tries = 0; tries < 600 && chosen.length < kinds.length; tries++) { const c = cands[Math.floor(rnd() * cands.length)]; if (chosen.every(o => dist(o.x, o.y, c.x, c.y) > 650) && !pickups.some(p => dist(p.x, p.y, c.x, c.y) < 40)) chosen.push(c); }
  chosen.forEach((c, i) => ITEMS.push({ kind: kinds[i], x: c.x, y: c.y, t: 0, drop: false }));
  // a starter pistol a few steps from where every game begins
  let sx = START.x + 70, sy = START.y;
  for (let k = 0; k < 48; k++) {
    const a = k * 0.9, d = 60 + (k % 4) * 18, x = START.x + Math.cos(a) * d, y = START.y + Math.sin(a) * d;
    if (!solidAt(x, y) && !circAt(x, y, 14) && spots.every(s => dist(s.x, s.y, x, y) > 42)) { sx = x; sy = y; break; }
  }
  ITEMS.push({ kind: 'pistol', x: sx, y: sy, t: 0, drop: false, starter: true });
})();
function fmtInt(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function takeItem(kind) {
  if (kind === 'doche') return cheTake();   // 6zzw-chedo.js
  if (kind === 'health') { if (P.hp >= PLAYER_HP) return false; P.hp = Math.min(PLAYER_HP, P.hp + 120); toast('Hộp cứu thương · +120 máu'); sfxPickup(); return true; }
  if (kind === 'armor') { if (P.armor >= 100) return false; P.armor = 100; toast('Áo giáp · đỡ bớt sát thương'); sfxPickup(); return true; }
  if (kind === 'ammo') {
    let any = false;
    for (const k of GUNS) if (P.ammo[k] > 0) { P.ammo[k] = Math.min(P.ammo[k] + Math.ceil(WEAP[k].pick * 0.7), WEAP[k].pick * 4); any = true; }
    if (!any) P.ammo.pistol = 16;
    if (!isGun(P.weapon)) equipBest();
    toast('Hộp đạn'); sfxCock(); return true;
  }
  const w = WEAP[kind]; if (!w) return false;
  if (w.melee) {
    if (P.ammo[kind] > 0) return false;
    P.ammo[kind] = Infinity;
    if (P.weapon === 'fist') P.weapon = kind;
    toast('Nhặt được ' + w.name.toLowerCase() + (IN.touch ? ' · chạm ĐỔI để đổi vũ khí' : ' · Tab để đổi vũ khí'));
    sfxSwing(); return true;
  }
  if (P.ammo[kind] >= w.pick * 4) return false;
  const had = P.ammo[kind] > 0;
  P.ammo[kind] = Math.min(P.ammo[kind] + w.pick, w.pick * 4);
  if (!had && (P.weapon === 'fist' || (WEAP[P.weapon].melee && ZG.on))) P.weapon = kind;
  if (w.throw) { toast((had ? 'Thêm ' : 'Nhặt được ') + w.name.toLowerCase() + ' · ' + P.ammo[kind] + ' ' + (w.unit || 'chai') + (had ? '' : IN.touch ? ' · chạm ĐỔI rồi NÉM' : ' · Tab để đổi, chuột trái để ném')); sfxPickup(); return true; }
  toast((had ? 'Thêm đạn ' : 'Nhặt được ') + w.name.toLowerCase() + ' · ' + P.ammo[kind] + ' ' + (w.unit || 'viên') + (had || IN.touch ? '' : ' · Tab để đổi súng'));
  if (!had && !G.gunTip && !ZG.on) { G.gunTip = true; toast(IN.touch ? 'Giữ BẮN: súng bắn vào tâm ngắm giữa màn hình, vuốt để xoay' : 'Súng bắn vào chỗ chuột chỉ · giữ chuột phải để ngắm, chuột trái hoặc Num0 để bắn', 4.5); }
  sfxCock();
  return true;
}
function itemsUpdate(dt) {
  for (let k = ITEMS.length - 1; k >= 0; k--) {
    const it = ITEMS[k];
    if (it.t > 0) { it.t -= dt; continue; }
    if (it.drop) { it.life -= dt; if (it.life <= 0) { ITEMS.splice(k, 1); continue; } }
    if (!P.active || G.over || G.state !== 'play') continue;
    const r = P.car ? 30 : 22;
    if (dist2(P.x, P.y, it.x, it.y) < r * r && takeItem(it.kind)) { if (it.drop) ITEMS.splice(k, 1); else it.t = ZG.on ? 30 : 70; }
  }
}
// saved with the game: owned blades are stored as -1 (JSON has no Infinity)
function weaponSaveData() { const a = {}; for (const k of WORDER) if (k !== 'fist' && P.ammo[k] > 0) a[k] = P.ammo[k] === Infinity ? -1 : P.ammo[k]; return { w: P.weapon, a, armor: Math.round(P.armor) }; }
function weaponRestore(d) {
  if (!d || typeof d !== 'object' || !d.a) return;
  for (const k of WORDER) { const v = d.a[k]; if (k === 'fist' || typeof v !== 'number') continue; P.ammo[k] = WEAP[k].melee || WEAP[k].phep ? (v ? Infinity : 0) : clamp(Math.round(v), 0, WEAP[k].pick * 4); }
  P.weapon = WEAP[d.w] && P.ammo[d.w] > 0 ? d.w : 'fist';
  if (typeof d.armor === 'number') P.armor = clamp(d.armor, 0, 100);
}
function resetWeapons() { GUN_AIM.target=null; P.lock=null; P.ammo = noWeapons(); P.weapon = 'fist'; P.armor = 0; P.fireCD = 0; P.swingT = 0; P.gunUp = 0; P.fireQ = 0; sungReset(); }
function cycleWeapon(dir) {
  if (!P.active || G.state !== 'play') return;
  let i = WORDER.indexOf(P.weapon);
  for (let n = 0; n < WORDER.length; n++) { i = (i + (dir || 1) + WORDER.length) % WORDER.length; if (P.ammo[WORDER[i]] > 0) break; }
  if (WORDER[i] !== P.weapon) { P.weapon = WORDER[i]; sfxCock(); }
}
// (6zzo-vukhi.js adds its own to both)
const WBEST = ['rifle', 'smg', 'shotgun', 'pistol', 'machete', 'pigknife', 'sword', 'spear', 'bottle'], NPC_GUNS = ['rifle', 'smg', 'shotgun', 'pistol'];
function equipBest() { for (const k of WBEST.concat(WORDER)) if (P.ammo[k] > 0) { P.weapon = k; return; } P.weapon = 'fist'; }
function autoSwitch() { if (P.weapon === 'fist' || P.ammo[P.weapon] <= 0) equipBest(); }

/* ---------- aiming and shooting ---------- */
// A saved preference is shared across sessions, independent of the save slots.
const GUN_AIM = {mode:LOWEND ? 'auto' : 'assist', target:null, candidates:[], sight:{}};
const GUN_AIM_MODES = ['off','assist','auto'];
try {
  const mode=localStorage.getItem('pkn-gun-aim');
  if (GUN_AIM_MODES.includes(mode)) GUN_AIM.mode=mode;
} catch (e) { /* storage may be unavailable */ }
function setGunAim(mode) {
  if (!GUN_AIM_MODES.includes(mode)) return;
  GUN_AIM.mode=mode; GUN_AIM.target=null; P.lock=null;
  try { localStorage.setItem('pkn-gun-aim',mode); } catch (e) { /* use the setting this session */ }
}
function clearShot(x, y, t, owner) {
  const dx = t.x - x, dy = t.y - y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, mx = x + ux * 11, my = y + uy * 11;
  if (muzzleOut(x, y, ux, uy) < 10.9) return false;   // the muzzle would be behind the wall
  const maxT = wallDist(mx, my, ux, uy, d + 4);
  if (maxT < d - 20) return false;
  const h = rayHit(mx, my, ux, uy, maxT, owner || 'player');
  return !!h && h.ent === t;
}
// Use the camera ray, not the facing of the avatar. Never move the camera
// or change the point the player actually clicked (used by hit zones).
function gunAimTarget(A,range) {
  const cfg=GAME_CONFIG.gunAim, auto=GUN_AIM.mode==='auto', cone=auto?cfg.auto:cfg.assist;
  const eye=CAM.eye, ray=A.ray, len=Math.hypot(...ray), list=GUN_AIM.candidates;
  list.length=0;
  const offer=(e,attacking,scale=1)=>{
    if (e.state==='down' || e.state==='dead' || e.state==='surrender' ||
        e.knockT>0 || e.gone || e.hp<=0 || (e.inCar && !e.inCar.biker)) return;
    const d=dist(P.x,P.y,e.x,e.y);
    if (d>range || d<cfg.near) return;
    const x=e.x-eye[0], y=(e.ez||0)+cfg.chest*scale-eye[1], z=e.y-eye[2];
    const dot=(ray[0]*x+ray[1]*y+ray[2]*z)/(len*Math.hypot(x,y,z));
    const held=auto && GUN_AIM.target===e, direct=A.ent===e;
    if (dot<=0 || (!direct && dot<Math.cos(cone*(held?cfg.hold:1)))) return;
    const offset=Math.sqrt(Math.max(0,2-2*dot))/cone;
    const score=direct?-1:(offset+cfg.distanceBias*d/range)*(attacking?cfg.attackBias:1)*(held?cfg.heldBias:1);
    if (list.length===cfg.maxRays && score>=list[list.length-1].score) return;
    let i=list.length;
    while (i && score<list[i-1].score) { list[i]=list[i-1]; i--; }
    list[i]={e,score,x,y,z};
    if (list.length>cfg.maxRays) list.pop();
  };
  for (const z of zombies) offer(z,z.tgt===P || z.target===P,zScale(z));
  // 'run' is a ganger fleeing, but an officer closing in: only the first is left alone.
  for (const g of gangers) if (g.state!=='run' && !friendlyCrew(g.crew) && (g.tgt===P || gangHostile(g) || rivalCrew(g.crew))) offer(g,g.tgt===P);
  if (G.stars>0) for (const c of cops) offer(c,true);
  for (const e of raiders) if (e.tgt===P || G.stars>0) offer(e,e.tgt===P);
  if (ARMY.hostile) for (const e of soldiers) if (e.post && !e.riot && !e.nestSq) offer(e,true);
  // Validate both lines every tick, including a retained lock. A bystander,
  // a parked car or a wall can enter either line between two shots.
  for (const {e,x,y,z} of list) {
    if (!clearShot(P.x,P.y,e)) continue;
    if (A.ent===e || aimTrace(Math.hypot(x,z)+cfg.chest,GUN_AIM.sight,[x,y,z]).ent===e) return e;
  }
  return null;
}
// holding a gun up (right mouse, shooting, or the shot still cooling down)
function gunAiming() { return !P.car && P.aiming && !WEAP[P.weapon].melee && P.downT <= 0; }
// Manual reference point used in all three settings: the
// cursor without a locked pointer, else the crosshair at the centre of the screen (touch too)
const AIMPT = { x: 0, y: 0, h: 0, ent: null, kind: null, sx: 0, sy: 0, hx: 1, hy: 0 };
function aimScreen() {
  const M = IN.mouse;
  return !IN.touch && !CAM.locked && M.seen && !vkZoomed() ? [M.x, M.y] : [VW / 2, VH / 2];
}
// the camera ray through a screen point (CSS px), as [dx, dy, dz] (3D: y is up)
function screenRay(sx, sy) {
  const e = CAM.eye, t = CAM.tgt;
  let fx = t[0] - e[0], fy = t[1] - e[1], fz = t[2] - e[2]; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
  let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const ty = Math.tan((CAM.fovY || 1) / 2), tx = ty * VW / VH, nx = (sx / VW * 2 - 1) * tx, ny = (1 - sy / VH * 2) * ty;
  return [fx + rx * nx + ux * ny, fy + uy * ny, fz + rz * nx + uz * ny];
}
function vehTop(v) { const t = v.type; return t === 'bus' ? 32 : t === 'van' ? 27 : t === 'moto' ? 13 : 16; }
// cast the screen point into the world: the first person, car, wall or bit of ground it meets.
// Walls and people between the camera and the player do not count (the camera may sit by a wall).
function aimTrace(range, A=AIMPT, direction=null) {
  const e=CAM.eye;
  if (!direction) {
    const s=aimScreen(); A.sx=s[0]; A.sy=s[1]; direction=screenRay(A.sx,A.sy);
  }
  const d=A.ray=direction;
  A.ent=A.kind=null;
  const hm = Math.hypot(d[0], d[2]);
  if (hm < 1e-4) { A.x = e[0]; A.y = e[2]; A.h = 0; A.hx = Math.cos(CAM.yaw); A.hy = Math.sin(CAM.yaw); return A; }
  const hx = d[0] / hm, hy = d[2] / hm, k = d[1] / hm;   // height change per unit of ground distance
  A.hx = hx; A.hy = hy;
  const pz = P.car ? P.car.ez || 0 : P.ez || 0, gS = k < -1e-4 ? (e[1] - pz) / -k : 1e9;   // the ground the player stands on (a bridge deck)
  let maxS = Math.min(range, HILL.open || LEO.on ? 1e9 : gS), wall = false;
  const s0 = Math.max(2, (P.x - e[0]) * hx + (P.y - e[2]) * hy - 12);
  for (let q = s0; q < maxS; q += 5) { const x = e[0] + hx * q, z = e[2] + hy * q; if (e[1] + k * q < (LEO.on ? leoFloor(x, z) : heightAt(x, z)) - 0.5) { maxS = q; wall = true; break; } }
  // the crosshair just in front of someone's feet still means them
  const pS = wall || maxS < gS - 1 ? maxS : maxS + 10;
  for (let q = s0, n = 0; n < 6 && q < pS; n++) {
    const h = rayHit(e[0] + hx * q, e[2] + hy * q, hx, hy, pS - q, 'player');
    if (!h) break;
    const t = q + h.t, y = e[1] + k * t;
    const yr = y - (h.ent.ez || 0);
    if (yr >= -3 && yr <= (h.kind === 'veh' ? vehTop(h.ent) : 20) + 1.5) { A.ent = h.ent; A.kind = h.kind; A.yr = h.kind === 'zombie' ? yr / zScale(h.ent) : yr; maxS = t; break; }
    if (t > maxS) break;
    q = t + 15;   // the ray passes over this one: look further on
  }
  A.x = e[0] + hx * maxS; A.y = e[2] + hy * maxS; A.h = clamp(e[1] + k * maxS - pz, LEO.on ? -600 : 0, 40);
  return A;
}
function computeAim(c) {
  // the gun (and a blade or a bottle) points at the world point under the mouse, or under the
  // crosshair in the middle of the screen before applying optional gun assistance. On a touch
  // screen a blade simply strikes the way the character faces.
  const w = WEAP[P.weapon], range = Math.min(w.range, w.scope || w.sp === 'rocket' ? 1500 : GAME_CONFIG.gunAim.maxRange);
  let ang;
  const assist=P.aiming && GUN_AIM.mode!=='off' && isGun(P.weapon) && !w.scope && !w.sp && !LEO.on;
  if (!assist) GUN_AIM.target=null;
  if (IN.touch && w.melee) { ang = P.a; P.lock = null; }
  else {
    const A = aimTrace(range + CAM.dist + 120);
    ang = dist(A.x, A.y, P.x, P.y) < 18 ? Math.atan2(A.hy, A.hx) : Math.atan2(A.y - P.y, A.x - P.x);
    if (assist) {
      P.lock=GUN_AIM.target=gunAimTarget(A,range);
      if (P.lock && P.lock!==A.ent) ang=Math.atan2(P.lock.y-P.y,P.lock.x-P.x);
    } else {
      P.lock = A.ent && (A.kind === 'zombie' || A.kind === 'cop' || (A.kind === 'ally' && (raiders.includes(A.ent) || (A.ent.crew && !friendlyCrew(A.ent.crew))))) ? A.ent : null;
    }
  }
  P.aimYaw = ang;
  // where a shot would land now: the laser sight points there (a wall in the way stops it short)
  const ca = Math.cos(ang), sa = Math.sin(ang), ml = LEO.on ? 11 : muzzleOut(P.x, P.y, ca, sa), mx = P.x + ca * ml, my = P.y + sa * ml;
  const LS = LEO.on ? leoShot(mx, my, ca, sa, range, 'player') : null, maxT = LS ? LS[1] : wallDist(mx, my, ca, sa, range), h = LS ? LS[0] : rayHit(mx, my, ca, sa, maxT, 'player'), d = h ? h.t : maxT;
  P.aimX = mx + ca * d; P.aimY = my + sa * d; P.aimH = h ? 11 : 13;
  return ang;
}
function rayCircle(ox, oy, dx, dy, cx, cy, r, maxT) {
  const fx = cx - ox, fy = cy - oy, t = fx * dx + fy * dy;
  if (t < -r || t > maxT + r) return -1;
  const p2 = fx * fx + fy * fy - t * t; if (p2 > r * r) return -1;
  const th = t - Math.sqrt(r * r - p2);
  return th <= maxT ? Math.max(0, th) : -1;
}
function rayHit(ox, oy, dx, dy, maxT, owner) {
  let best = null, bt = maxT;
  const R2 = (maxT + 60) * (maxT + 60);
  const test = (kind, ent, cx, cy, r) => { if (dist2(ox, oy, cx, cy) > R2) return; const t = rayCircle(ox, oy, dx, dy, cx, cy, r, bt); if (t >= 0 && t < bt) { bt = t; best = { kind, ent, t, x: ox + dx * t, y: oy + dy * t }; } };
  for (const p of peds) if (p.state !== 'down') test('ped', p, p.x, p.y, 7);
  for (const z of zombies) if (z.state !== 'dead') test('zombie', z, z.x, z.y, ZK[z.kind].r);
  if (owner !== 'cop') for (const o of cops) if (o.state !== 'down') test('cop', o, o.x, o.y, 7);
  gangRayTargets(owner, test); for (const f of TNF.L) if (f.st !== 'down') test('tien', f, f.x, f.y, 7);
  for (const v of vehicles) {
    if ((owner === 'player' || owner === 'mate') && v === P.car) continue;
    if (owner === 'player' && P.cover && P.cover.v === v) continue;     // shooting over the car the player hides behind
    if (dist2(ox, oy, v.x, v.y) > R2) continue;
    const ca = Math.cos(v.a), sa = Math.sin(v.a);
    for (const o of v.circles.offs) test('veh', v, v.x + ca * o, v.y + sa * o, v.circles.r);
  }
  if ((owner === 'cop' || owner === 'gang' || owner === 'army') && P.active && !P.car && P.downT <= 0) test('player', P, P.x, P.y, 7);
  if (owner === 'player' && NET.room) for (const r of NET.remotes.values()) if (r.mode === 'f' && !r.down) test('remote', r, r.x, r.y, 7);
  return best;
}
// how far in front of the shooter the bullet starts: at the muzzle, or short of a wall closer than that
function muzzleOut(x, y, dx, dy) { return Math.max(0, solidRay(x, y, dx, dy, ciWallT(x, y, dx, dy, 12), true, 12, 0) - 1); }
// a shot from a watchtower (h up) goes over low walls, not through a house
function towerDist(x, y, dx, dy, range, h) { for (let t = 24; t < range; t += 12) if (heightAt(x + dx * t, y + dy * t) > h + GUN_Y) return t; return range; }
function wallDist(x, y, dx, dy, range) {
  range = ciWallT(x, y, dx, dy, range);   // thin walls (6zzi-trongcancu.js)
  range = solidRay(x, y, dx, dy, range, true, 10, 0);   // the exact spot on the wall: a shop's wall is only 1 to 3 thick
  return HILL.open ? hillRay(x, y, dx, dy, range) : range;
}
// h: how high the shooter stands (a soldier on a watchtower fires over the walls)
function shoot(x, y, ang, w, owner, h) {
  const ca = Math.cos(ang), sa = Math.sin(ang), ml = muzzleOut(x, y, ca, sa), mx = x + ca * ml, my = y + sa * ml, mz = muzzleAt(x, y, ang, w.tip);
  h = h || 0;
  const gk = SUNG_N[w.name]; flashes.push({ x: mz.x, y: mz.y, life: 0.06, h, a: ang, s: gk ? gk.fl : 1, q: Math.random() });   // 6zzq-dasung.js
  // the spent case flies out to the right of the gun and bounces on the ground
  if (inView(x, y, 40)) { const s = rr(50, 80), sh = w.sfx ? w.sfx === 'shotgun' : w.name === WEAP.shotgun.name; addPart('shell', mz.x - ca * 4, mz.y - sa * 4, -sa * s + ca * rr(-15, 10), ca * s + sa * rr(-15, 10), rr(0.9, 1.3), 1, { c: sh ? '#b3262a' : '#d9a441', h: GUN_Y + h - 1, vh: rr(40, 70), rot: Math.random() * TAU, vr: rr(-20, 20) }); }
  let whiz = false;
  for (let p = 0; p < (w.pellets || 1); p++) {
    const a = ang + (Math.random() - 0.5) * 2 * (w.spread || 0), dx = Math.cos(a), dy = Math.sin(a);
    const LS = LEO.on && owner === 'player' ? leoShot(mx, my, dx, dy, w.range, owner) : null, maxT = LS ? LS[1] : h > 0 ? towerDist(mx, my, dx, dy, w.range, h) : wallDist(mx, my, dx, dy, w.range), hit = LS ? LS[0] : rayHit(mx, my, dx, dy, maxT, owner), end = hit ? hit.t : maxT;
    tracers.push({ x0: mz.x, y0: mz.y, x1: mx + dx * end, y1: my + dy * end, life: 0.07, h, me: owner === 'player' });
    if (hit) applyHit(hit, w.dmg, dx, dy, owner);
    else if (end < w.range - 1) { const ex = mx + dx * end, ey = my + dy * end; sparks(ex, ey, 3); puff(ex - dx * 2, ey - dy * 2, '#b9b2a4'); sfxRicochet(ex, ey); if (owner === 'player' && !(h > 0)) sungWall(ex, ey, dx, dy, w, AIMPT.h); if (!(h > 0)) honBullet(mx, my, dx, dy, end, owner === 'player' && AIMPT.h ? AIMPT.h : GUN_Y + (elevLow(mx, my) || 0)); }
    // a bullet passing close to the player cracks past the ear
    if (!whiz && owner !== 'player' && P.active && (!hit || hit.ent !== P)) { const t = (P.x - mx) * dx + (P.y - my) * dy; if (t > 20 && t < end && Math.abs((P.x - mx) * dy - (P.y - my) * dx) < 24) { whiz = true; sfxWhiz(mx + dx * t, my + dy * t); } }
  }
  if (w.kick && owner === 'player') camShake(w.kick);
  sfxGun(w.sfx ? w.sfx : w.name === WEAP.shotgun.name ? 'shotgun' : w.name === WEAP.smg.name ? 'smg' : w.name === WEAP.rifle.name ? 'rifle' : 'pistol', x, y);
  panicAround(x, y, 420);
  if (owner === 'player' || owner === 'mate' || dist2(x, y, P.x, P.y) < 260 * 260) G.fightT = G.t + 6;   // keeps the action music going (fights the player is in)
  zombieHear(x, y, w.name === WEAP.shotgun.name || w.name === WEAP.rifle.name ? 1100 : 850);
}
// a hit on a body: a spray of drops thrown away from the shooter and a splash on the ground
function bleed(x, y, dx, dy, n, zomb) {
  const c = zomb ? '#3e1a10' : '#7a0a0c', h = rr(9, 14);
  for (let k = 0; k < (n || 5) + 2; k++) { const s = rr(40, 140); addPart('blood', x, y, dx * s + rr(-30, 30), dy * s + rr(-30, 30), rr(0.35, 0.65), rr(0.9, 1.8), { c }); }
  // a fine mist blown out the far side, and a hot flare where the hit landed
  for (let k = 0; k < 3; k++) { const s = rr(30, 90); addPart('mist', x + dx * 2, y + dy * 2, dx * s + rr(-15, 15), dy * s + rr(-15, 15), rr(0.28, 0.45), rr(1.6, 2.6), { c: zomb ? '#4a2614' : '#8a0e12', h: h + rr(-1, 1), vh: rr(-2, 6) }); }
  addPart('hit', x - dx * 2, y - dy * 2, 0, 0, 0.06, rr(3.5, 5), { h, vh: 0 });
  stain(x + dx * rr(4, 9), y + dy * rr(4, 9), rr(5, 9), zomb ? 'zblood' : 'blood', Math.atan2(dy, dx));
}
// someone goes down for good: a bigger burst of blood and mist, and a pool that spreads out under the
// body over a couple of seconds
function deathFx(x, y, dx, dy, zomb) {
  const c = zomb ? '#4a2614' : '#8a0e12';
  bleed(x, y, dx, dy, 8, zomb);
  for (let k = 0; k < 5; k++) { const s = rr(20, 70), an = Math.atan2(dy, dx) + rr(-0.9, 0.9); addPart('mist', x, y, Math.cos(an) * s, Math.sin(an) * s, rr(0.4, 0.7), rr(2.4, 3.6), { c, h: rr(6, 12), vh: rr(-4, 4) }); }
  stain(x + dx * 6, y + dy * 6, rr(10, 14), zomb ? 'zblood' : 'blood', Math.random() * TAU, rr(2.2, 3.2));
}
// the player's shot or blow landed on someone: a hit marker at the crosshair (red and bigger on a
// kill), checked a moment later so the kill is known
function hitMark(h) {
  if (!h || !(h.kind === 'ped' || h.kind === 'zombie' || h.kind === 'cop' || h.kind === 'ally' || h.kind === 'remote')) return;
  const e = h.ent, kill = !!e && (e.state === 'down' || e.state === 'dead' || e.down);
  G.hitMk = { t: G.t, kill, head: SUNG.zone === 'head' }; sfxHitMark(kill); sungMarkSfx(kill);
}
function puff(x, y, col) { for (let k = 0; k < 4; k++) addPart('puff', x, y, rr(-50, 50), rr(-50, 50), rr(0.25, 0.45), rr(2, 3.5), { c: col }); }
function applyHit(h, dmg, dx, dy, owner) {
  const me = owner === 'player', team = me || owner === 'mate';
  const receiver = h.kind === 'player' ? P : h.ent;
  const before = receiver && receiver.hp;
  if (me) dmg *= sungZone(h, dx, dy);   // head, leg (6zzq-dasung.js)
  switch (h.kind) {
    case 'ped': { const p = h.ent; knockPed(p, null, dx, dy, 150); voxHurt(p, 'down', 'M'); p.downT = rr(6, 9); deathFx(h.x, h.y, dx, dy); if (me) { worldEmit('assault',p.x,p.y,{source:P,target:p,power:dmg}); crime('shootped'); } break; }
    case 'zombie': hurtZombie(h.ent, dmg, dx, dy, team); break;
    case 'cop': hurtCop(h.ent, dmg, dx, dy, me); break;
    case 'tien': tnHurt(h.ent, dmg, dx, dy, owner); deathFx(h.x, h.y, dx, dy); break;
    case 'ally': gangHurt(h.ent, dmg, dx, dy, owner); break;
    case 'veh': {
      const v = h.ent; sparks(h.x, h.y, 4);
      if (v.ghost) { if (me && v.remote) netHit(v.remote.peer, dmg * 0.35); break; }
      v.sleep = false;
      if (me) { v.hitByPlayer = G.t; if (v.role === 'police' && v.driver === 'ai') crime('shootpolice'); if (v.driver === 'ai' && v.ai && v.ai.kind === 'route') v.ai.cruise = Math.min(v.d.max, v.ai.cruise * 1.2); }
      damageVehicle(v, dmg * 0.3, me ? { driver: 'player', d: VDEF.sedan } : null);
      carShotReact(v, h, dx, dy, owner);   // the NPC in it reacts (6za-carshot.js)
      if (v === P.car) flashRed();
      break;
    }
    case 'player': if (!MELEE_NOW && vkSmoked(P.x, P.y) && Math.random() < 0.7) break; hurtPlayer(dmg, Math.atan2(-dy, -dx)); if (FIGHTPHYS.on) fpHitPlayer(dx, dy, Math.min(400, dmg * 1.2)); else { P.vx += dx * 30; P.vy += dy * 30; } bleed(h.x, h.y, dx, dy, 3); break;
    case 'remote': netHit(h.ent.peer, dmg * 0.6); bleed(h.x, h.y, dx, dy, 3); break;
  }
  // Use actual damage after armour, immunity and cover. Read the shot zone
  // before sungAfter clears it. This has no influence on bullet momentum.
  if (!MELEE_NOW && receiver && receiver.look && h.kind !== 'veh') {
    const amount = h.kind === 'ped' ? dmg : before - receiver.hp;
    if (amount > 0) {
      if (me && h.kind==='ally') streetWound(h,dx,dy);
      const cfg = GAME_CONFIG.impact;
      voImpact(receiver, dx, dy, clamp(Math.sqrt(amount / cfg.shotScale), cfg.min, cfg.max), false, me && SUNG.zone || 'body');
    }
  }
  if (!MELEE_NOW && h.ent && h.ent.look && h.kind !== 'veh' && h.kind !== 'zombie') mauHit(h.ent, h.x, h.y, dx, dy, me && !P.car && AIMPT.ent === h.ent ? AIMPT.yr + rr(-0.5, 0.5) : 0, dmg, me && SUNG.zone === 'head');   // blood on the body (6zzr-maunguoi.js)
  if (me) { if (!MELEE_NOW) sungAfter(h, dx, dy); hitMark(h); SUNG.zone = null; }
}
function panicAround(x, y, r) {
  noticeImpact(x,y,r);
  for (const p of peds) if (!(p.job && p.job.role === 'qd') && (p.state === 'walk' || p.state === 'cross' || p.state === 'return' || p.state === 'run' || p.state === 'job') && dist2(p.x, p.y, x, y) < r * r) { if (p.job && p.job.ben) { benAlarm(p.job.V,x,y,true); continue; } if (p.job) clQuit(p); p.state = 'run'; p.runT = rr(3, 5); p.fx = x; p.fy = y; p.panicT = 5; p.cross = null; if (p.act === 'hands') p.act = null; p.holdT = 0; pedFright(p, x, y); }
}
// a cut or thrust with a blade: everything inside the arc in front of the attacker is hit
// owner: 'player' | 'mate' (the player's team: counts as the player's kill) | 'ally' (soldiers)
// MELEE_NOW: set while a blade or fist lands, so cover (coverShield) only stops bullets
let MELEE_NOW = false;
function meleeHit(x, y, ang, w, owner) { if (owner === 'player' && leoHigh()) return; if (owner === 'player') w = Object.assign({}, w, { dmg: w.dmg * skK('don') * gymK() }); MELEE_NOW = true; FP_SRC = FIGHTPHYS.on ? fpSrc(x, y, w, owner) : null; try { return meleeHit0(x, y, ang, w, owner); } finally { MELEE_NOW = false; FP_SRC = null; } }
function meleeHit0(x, y, ang, w, owner) {
  const me = owner === 'player', team = me || owner === 'mate', ca = Math.cos(ang), sa = Math.sin(ang), reach = w.reach;
  const inArc = (tx, ty, r) => {
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
    if (d > reach + r) return false;
    if (d < r + 5) return true;
    return Math.abs(wrapAng(Math.atan2(dy, dx) - ang)) < w.arc + Math.asin(Math.min(1, r / d));
  };
  let hit = false;
  for (const z of zombies) if (z.state !== 'dead' && inArc(z.x, z.y, ZK[z.kind].r)) { hurtZombie(z, w.dmg, ca, sa, team); hit = true; }
  if (me) {
    for (const p of peds) if (p.state !== 'down' && inArc(p.x, p.y, 6)) { voImpact(p, ca, sa, 1, false); pedStruck(p, w.dmg, ca, sa, !!w.floor); hit = true; }
    for (const o of cops) if (o.state !== 'down' && inArc(o.x, o.y, 6)) { hurtCop(o, w.dmg * 0.6, ca, sa, true); hit = true; }
    if (NET.room) for (const r of NET.remotes.values()) if (r.mode === 'f' && !r.down && inArc(r.x, r.y, 6)) { netHit(r.peer, 18); hit = true; }
  } else if (owner === 'mate' && G.stars > 0) for (const o of cops) if (o.state !== 'down' && inArc(o.x, o.y, 6)) { hurtCop(o, w.dmg * 0.6, ca, sa, false); hit = true; }
  if (gangMelee(owner, inArc, ca, sa, w)) hit = true; if (me) for (const f of TNF.L) if (f.st !== 'down' && inArc(f.x, f.y, 6)) { tnHurt(f, w.dmg, ca, sa, 'player'); hit = true; }
  if (hit) { if (w.snd) vkThud(w.snd, x, y); else sfxSlash(x, y); } else sfxSwing(x, y);
  if (hit && me && w.kick) camShake(w.kick);
  if (hit && me) { G.hitMk = { t: G.t, kill: false }; sfxHitMark(false); }
  return hit;
}
/* ---------- thrown beer bottles ----------
   A bottle flies in an arc (speed BOTTLE_V, lands at the distance aimed at, up to its range), spinning,
   and smashes on the first body or car in its way, on a wall, or on the ground where it lands: glass
   and foam fly, whoever it hit takes the blow (applyHit, same rules as a bullet of that owner). */
const BOTTLES = [], BOTTLE_V = 380, BOTTLE_G = 420;
function throwBottle(x, y, ang, w, owner, d, h, from) {
  if (w.sp) { vkThrow(x, y, ang, w, owner, d, h, from); return; }   // 6zzo-vukhi.js
  const D = clamp(d || w.range * 0.6, 40, w.range), T = D / BOTTLE_V, z0 = 14 + (h || 0);
  const ca = Math.cos(ang), sa = Math.sin(ang), r = from ? Math.max(from.d.L, from.d.W) / 2 + 4 : 8;
  BOTTLES.push({ x: x + ca * r, y: y + sa * r, z: z0, vx: ca * BOTTLE_V + (from ? from.vx * 0.5 : 0), vy: sa * BOTTLE_V + (from ? from.vy * 0.5 : 0), vz: (0.5 * BOTTLE_G * T * T - z0) / T, w, owner, rot: Math.random() * TAU, from, col: Math.random() < 0.6 ? '#2f7a3a' : '#7a4a1c', t: 0, by: HITBY });
  sfxSwing(x, y);
  G.bottles = (G.bottles || 0) + 1;
}
function bottleSmash(b, hit, dx, dy) {
  const x = hit ? hit.x : b.x, y = hit ? hit.y : b.y, h = Math.max(1, b.z);
  if (inView(x, y, 40)) {
    for (let k = 0; k < 9; k++) { const s = rr(40, 110), an = Math.random() * TAU; addPart('shell', x, y, Math.cos(an) * s, Math.sin(an) * s, rr(0.6, 1.1), 1, { c: Math.random() < 0.3 ? '#cfe8d0' : b.col, h, vh: rr(30, 80), rot: Math.random() * TAU, vr: rr(-20, 20) }); }
    for (let k = 0; k < 3; k++) addPart('puff', x, y, rr(-30, 30), rr(-30, 30), rr(0.3, 0.5), rr(1.6, 2.6), { c: '#f3ead2' });
  }
  sfxGlass(x, y);
  if (hit) applyHit(hit, b.w.dmg, dx, dy, b.owner);
  G.lastSmash = hit ? hit.kind : 'ground';
  if (b.owner === 'player' || b.owner === 'mate') panicAround(x, y, 120);
  G.smashed = (G.smashed || 0) + 1;
}
function bottlesUpdate(dt) {
  for (let k = BOTTLES.length - 1; k >= 0; k--) {
    const b = BOTTLES[k], px = b.x, py = b.y;
    b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= BOTTLE_G * dt; b.z += b.vz * dt; b.rot += dt * 14;
    const step = Math.hypot(b.x - px, b.y - py), dx = (b.x - px) / (step || 1), dy = (b.y - py) / (step || 1);
    // low enough to strike a body (not the thrower's own bike)
    let hit = null;
    // (the thrower's crew counts as the shooter, for who a gang's bottle can hit)
    if (b.z < 24 && step > 0) { if (b.by && b.by.crew) GANG.shooter = b.by.crew; hit = rayHit(px, py, dx, dy, step, b.owner); if (hit && (hit.ent === b.from || hit.ent === b.by)) hit = null; }
    if (hit) { HITBY = b.by || null; bottleSmash(b, hit, dx, dy); HITBY = null; BOTTLES.splice(k, 1); continue; }
    if (b.z <= 0.5 || b.t > 3 || (b.z < 30 && solidAt(b.x, b.y, true))) { if (b.z < 0.5) b.z = 0.5; bottleSmash(b, null, dx, dy); BOTTLES.splice(k, 1); }
  }
}
function combatUpdate(dt, c) {
  if (P.swingT > 0) P.swingT -= dt;
  if (P.fireCD > 0) P.fireCD -= dt;
  if (P.punchT > 0) P.punchT -= dt;
  if (P.fireQ > 0) P.fireQ -= dt;
  sungTick(dt); voTick(dt); dvTick(dt);
  // in a vehicle: shooting out of the window, or a blade from a bike (6k-ride.js)
  if (P.car || P.downT>0 || G.over || !P.active || !isGun(P.weapon)) GUN_AIM.target=null;
  if (P.car && P.active) { carCombat(dt, c); return; }
  if (P.downT > 0 || G.over || !P.active) { P.aiming = false; P.gunUp = 0; P.fireQ = 0; P.crouch = false; P.cover = null; return; }
  const w = WEAP[P.weapon];
  if (P.weapon === 'fist') c.fire = voInput(c.fire);
  // a gun is carried low and raised to the shoulder only to aim or shoot: a shot asked for while
  // it is still low waits (P.fireQ) until it is up
  const gunny = !w.melee && !w.throw && !w.phep;   // a bottle is thrown at once, no gun to raise
  if (c.fire && !P.fireHeld && gunny) P.fireQ = 0.35;
  const rel = IN.touch && w.scope && P.fireHeld && !c.fire;   // a sniper rifle on a phone: hold to look through the scope, let go to shoot
  P.fireHeld = !!c.fire;
  const aimNow = c.fire || VO.on || ((IN.mouse.aim || IN.codes.has('NumpadDecimal')) && !w.melee) || P.fireCD > 0 || P.fireQ > 0;
  P.gunUp = clamp((P.gunUp || 0) + (aimNow && gunny ? dt / 0.18 : -dt / 0.35), 0, 1);
  const fireNow = IN.touch && w.scope ? rel && P.gunUp >= 0.7 : !gunny ? c.fire : (c.fire || P.fireQ > 0) && P.gunUp >= 0.7;
  // aiming turns the character toward the mouse point; letting go leaves it facing where it shot
  if (!aimNow && P.aiming) P.a = P.aim;
  P.aiming = aimNow;
  if (!VO.mv) P.aim = computeAim(c); voFace();
  if (fireNow && P.fireCD <= 0 && sungCan(w, P.weapon)) {
    P.fireQ = 0;
    if (w.phep) tnFire();   // a spell (6zzz9-tutien.js)
    else if (w.melee && !w.blade) P.fireCD = voPunch();   // 6zzs-vothuat.js
    else if (w.melee) P.fireCD = dvStart(w);   // 6zzs3-donvukhi.js
    else if (w.throw && P.ammo[P.weapon] > 0) {
      // a bottle lobbed at the aim point (or as far as it goes)
      P.ammo[P.weapon]--; P.swingT = 0.3; P.fireCD = w.rate;
      throwBottle(P.x, P.y, P.aim, w, 'player', IN.touch ? dist(P.x, P.y, P.aimX, P.aimY) + 12 : clamp(dist(P.x, P.y, AIMPT.x, AIMPT.y), 30, w.range || 400));
      if (P.ammo[P.weapon] === 0) { toast('Hết ' + w.name.toLowerCase()); autoSwitch(); }
    }
    else if (P.ammo[P.weapon] > 0) {
      // sitting down steadies the aim: half the spread
      P.ammo[P.weapon]--; P.shotT = G.t; if (w.sp) vkFire(P.x, P.y, P.aim, w, 'player'); else shoot(P.x, P.y, P.aim, sungW(skGun(w, P.crouch)), 'player', LEO.on ? P.ez : 0); P.fireCD = w.rate; sungShot(w, P.weapon);
      netShot(P.aim, WORDER.indexOf(P.weapon));
      if (w.sp !== 'bolt') crime('gunfire');
      if (P.ammo[P.weapon] === 0) { toast('Hết đạn ' + w.name.toLowerCase()); autoSwitch(); }
    } else { sfxEmpty(); P.fireCD = 0.3; autoSwitch(); }
  }
  for (const z of zombies) if (z.state !== 'dead') separate(P, z, 7 + ZK[z.kind].r);
  for (const o of cops) if (o.state !== 'down') separate(P, o, 13);
}
function separate(a, b, r) {
  const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
  if (d2 >= r * r || d2 < 1e-6) return;
  const d = Math.sqrt(d2), p = (r - d) / 2, nx = dx / d, ny = dy / d;
  a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
}

/* ---------- walking AI shared by officers, zombies and allies ---------- */
// the road graph only covers the city: off it, walkers head for the sea bridges and the base gate
// zones: 0 the city and its promenade, 1 on a sea bridge, 2 the mainland
function zoneOf(x) { return x > -SHORE - 2 ? 0 : x > LAND.x1 - 6 ? 1 : 2; }
// the disputed ground's fence: in or out through the opening that makes the shortest walk
function arenaRoute(e, tx, ty) {
  if (!ARENA.fenceRuns.length) return null;   // no fence any more: straight in and out
  const eA = inArena(e.x, e.y), tA = inArena(tx, ty); if (eA === tA) return null;
  let g = null, bd = 1e18;
  for (const q of ARENA.gates) { const a = eA ? q.inn : q.out, d = dist(e.x, e.y, a.x, a.y) + dist(a.x, a.y, tx, ty); if (d < bd) { bd = d; g = q; } }
  const atGate = g.v ? Math.abs(e.x - g.x) < g.w / 2 - 8 && Math.abs(e.y - g.y) < 48 : Math.abs(e.y - g.y) < g.w / 2 - 8 && Math.abs(e.x - g.x) < 48;
  return atGate ? (eA ? g.out : g.inn) : (eA ? g.inn : g.out);
}
// does the segment a-b cross the box c (grown by pad)?
function segBox(ax, ay, bx, by, c, pad) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay;
  for (let k = 0; k < 2; k++) {
    const p = k ? ay : ax, d = k ? dy : dx, lo = (k ? c.y0 : c.x0) - pad, hi = (k ? c.y1 : c.x1) + pad;
    if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; }
    let u0 = (lo - p) / d, u1 = (hi - p) / d; if (u0 > u1) { const w = u0; u0 = u1; u1 = w; }
    if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return false;
  }
  return true;
}
// walking inside the arena: round the nearest corner of the first piece of cover in the way
function arenaWalk(e, tx, ty, spd, dt) {
  let hit = null, hd = 1e18;
  for (const c of ARENA.cover) { if (!segBox(e.x, e.y, tx, ty, c, 7)) continue; const d = dist2(e.x, e.y, c.x, c.y); if (d < hd) { hd = d; hit = c; } }
  if (hit && !(e.x > hit.x0 - 7 && e.x < hit.x1 + 7 && e.y > hit.y0 - 7 && e.y < hit.y1 + 7)) {
    let best = null, bs = 1e18;
    for (const [cx, cy] of [[hit.x0 - 13, hit.y0 - 13], [hit.x1 + 13, hit.y0 - 13], [hit.x1 + 13, hit.y1 + 13], [hit.x0 - 13, hit.y1 + 13]]) {
      if (segBox(e.x, e.y, cx, cy, hit, 6) || dist2(e.x, e.y, cx, cy) < 16) continue;
      const sc = dist(e.x, e.y, cx, cy) + dist(cx, cy, tx, ty); if (sc < bs) { bs = sc; best = [cx, cy]; }
    }
    if (best) { tx = best[0]; ty = best[1]; }
  }
  steer(e, tx, ty, spd, dt);
}
function landRoute(e, tx, ty) {
  { const ar = (inArena(e.x, e.y, 300) || inArena(tx, ty, 300)) && arenaRoute(e, tx, ty); if (ar) return ar; }
  { const cb = cbRoute(e, tx, ty); if (cb) return cb; }   // the gangs' walled bases (6zzf-cancu.js)
  // the police HQ in the city is walled: in or out through its gate
  { const eP = inPHQ(e.x, e.y), tP = inPHQ(tx, ty);
    if (eP !== tP) {
      const A = eP ? PHQ.gateIn : PHQ.gateOut, B2 = eP ? PHQ.gateOut : PHQ.gateIn;
      if (Math.abs(e.x - PHQ.gx) < PHQ.gw - 8 && Math.abs(e.y - PHQ.y1) < 50) return { x: B2.x, y: B2.y };
      return eP || dist(e.x, e.y, A.x, A.y) < 110 ? { x: A.x, y: A.y } : { x: A.x, y: A.y, city: true };
    } }
  const ze = zoneOf(e.x), zt = zoneOf(tx), eB = inBase(e.x, e.y), tB = inBase(tx, ty);
  if ((eB && !tB) || (!eB && tB && ze === 2)) {
    const A = eB ? BASE.gateIn : BASE.gateOut, B2 = eB ? BASE.gateOut : BASE.gateIn;
    const atGate = Math.abs(e.x - BASE.gx) < BASE.gw - 10 && Math.abs(e.y - BASE.y1) < 46;
    return atGate ? { x: B2.x, y: B2.y } : { x: A.x, y: A.y };
  }
  if (ze === 0 && zt === 0) return null;
  if (ze === 2 && zt === 2) return { x: tx, y: ty };
  const c = ze === 1 ? (Math.abs(e.y - CAUSE[0]) < Math.abs(e.y - CAUSE[1]) ? CAUSE[0] : CAUSE[1])
    : Math.abs(e.y - CAUSE[0]) + Math.abs(ty - CAUSE[0]) <= Math.abs(e.y - CAUSE[1]) + Math.abs(ty - CAUSE[1]) ? CAUSE[0] : CAUSE[1];
  if (ze === 1) {
    if (zt === 1 && Math.abs(ty - c) < RW) return { x: tx, y: ty };
    return zt === 2 ? { x: LAND.x1 - 70, y: c } : { x: 40, y: c };
  }
  if (ze === 2) {
    const ex = LAND.x1 - 70;
    return dist(e.x, e.y, ex, c) < 45 || (Math.abs(e.y - c) < RW - 10 && e.x > ex) ? { x: LAND.x1 + 40, y: c } : { x: ex, y: c };
  }
  // in the city, bound for a bridge or the mainland: first to the bridge's city end
  if (e.x < 60 && Math.abs(e.y - c) < RW - 10) return { x: -SHORE - 30, y: c };
  return { x: 20, y: c, city: true };
}
function navigate(e, tx, ty, spd, dt) {
  if (e.x > 13600 && tx > 13600) { steer(e, tx, ty, spd, dt); return; }   // the immortals' island: open ground, no street graph
  if (inArena(e.x, e.y) && inArena(tx, ty)) { arenaWalk(e, tx, ty, spd, dt); return; }
  const rt = landRoute(e, tx, ty);
  if (rt) { if (!rt.city) { steer(e, rt.x, rt.y, spd, dt); return; } tx = rt.x; ty = rt.y; }
  const d = dist(e.x, e.y, tx, ty);
  let gx = tx, gy = ty;
  e.pathT -= dt;
  if (d > 110) {
    if (e.pathT <= 0) {
      e.pathT = 1.2 + Math.random() * 0.6;
      e.direct = clearPath(e.x, e.y, tx, ty);
      if (!e.direct) {
        const g = nearestNodeClear(tx, ty);
        if (g !== e.goal || !e.path || e.pi >= e.path.length) {
          const path = astar(nearestNodeClear(e.x, e.y), g);
          // already past the first corner? head straight for the second one
          if (path && path.length >= 2) { const A = nodes[path[0]], B = nodes[path[1]]; if ((A.x - e.x) * (B.x - A.x) + (A.y - e.y) * (B.y - A.y) < 0 && clearPath(e.x, e.y, B.x, B.y)) path.shift(); }
          e.path = path; e.pi = 0; e.goal = g;
        }
      }
    }
    if (!e.direct && e.path && e.path.length) {
      while (e.pi < e.path.length && dist(e.x, e.y, nodes[e.path[e.pi]].x, nodes[e.path[e.pi]].y) < 34) e.pi++;
      if (e.pi < e.path.length) { const n = nodes[e.path[e.pi]]; gx = n.x; gy = n.y; }
    }
  }
  steer(e, gx, gy, spd, dt);
}
function steer(e, gx, gy, spd, dt) {
  if (e.limpUntil>G.t) spd*=streetStride(e);
  spd = tire(e, spd * FOOT_K, dt);   // real speeds, out of breath: 1m-tocdo.js
  if (e.puffT > 0) { const f = Math.exp(-5 * dt); e.vx *= f; e.vy *= f; e.x += e.vx * dt; e.y += e.vy * dt; e.chkT = 1.5; e.lx = undefined; pedCollideStatic(e, 6); return; }
  // no progress for a while: sidestep and plan again
  e.chkT = (e.chkT || 0) - dt;
  if (e.chkT <= 0) {
    e.chkT = 1.5;
    if (e.lx !== undefined && dist(e.x, e.y, e.lx, e.ly) < spd * 0.25) { e.goal = -1; e.pathT = 0; e.wigT = 0.7; e.wigA = (Math.random() < 0.5 ? -1 : 1) * rr(0.8, 1.5); }
    e.lx = e.x; e.ly = e.y;
  }
  let ang = Math.atan2(gy - e.y, gx - e.x);
  if (e.wigT > 0) { e.wigT -= dt; ang += e.wigA; }
  const k = Math.min(1, dt * 6);
  e.vx += (Math.cos(ang) * spd - e.vx) * k; e.vy += (Math.sin(ang) * spd - e.vy) * k;
  e.x += e.vx * dt; e.y += e.vy * dt;
  if (Math.hypot(e.vx, e.vy) > 4) e.a = Math.atan2(e.vy, e.vx);
  e.phase += Math.hypot(e.vx, e.vy) * dt * 0.17;
  pedCollideStatic(e, 6);
}
function bodyHitByCars(e, r, onHit) {
  for (const v of vehicles) {
    const R = v.d.L / 2 + r + 2, dx = e.x - v.x, dy = e.y - v.y;
    if (dx * dx + dy * dy > R * R || !sameLevel(e, v)) continue;
    const ca = Math.cos(v.a), sa = Math.sin(v.a), rs = v.circles.r + r;
    for (const o of v.circles.offs) {
      const cx = v.x + ca * o, cy = v.y + sa * o, ddx = e.x - cx, ddy = e.y - cy, d2 = ddx * ddx + ddy * ddy;
      if (d2 >= rs * rs) continue;
      const d = Math.sqrt(d2) || 0.01, nx = ddx / d, ny = ddy / d, vn = v.vx * nx + v.vy * ny;
      if (vn > 75) onHit(v, vn, nx, ny);
      e.x += nx * (rs - d); e.y += ny * (rs - d);
      break;
    }
  }
}

/* ---------- police officers on foot ---------- */
function releaseCopCar(o) {
  const c = o.car; if (!c) return;
  c.dropped = false; c.dropT = G.t;
  if (c.ai) { c.ai.parked = false; if (G.stars === 0) c.ai.chase = false; }
}
function clearCops() { for (const o of cops) releaseCopCar(o); cops.length = 0; }
function spawnOfficer(v) {
  v.dropped = true; v.ai.parked = true;
  const ca = Math.cos(v.a), sa = Math.sin(v.a), side = v.d.W / 2 + 10;
  let x = v.x + sa * side, y = v.y - ca * side;
  if (solidAt(x, y)) { x = v.x - sa * side; y = v.y + ca * side; }
  cops.push({ x, y, a: v.a, vx: 0, vy: 0, hp: 70, state: 'run', fireCD: rr(0.5, 1.1), phase: 0, downT: 0, los: false, losT: 0, car: v, path: null, pathT: 0, pi: 0, direct: true, look: copLook() });
}
// someone with a weapon goes down: it falls where they fell, to pick up by walking over it (the user
// asked), sometimes with a box of rounds or a first-aid kit; the oldest drops go when there are many
const DROP_MAX = 60;
function dropWeapon(e, w) {
  if (!e || e.kind === 'mate' || e.dropped || e.inCar) return;
  e.dropped = true; w = w || e.weapon;
  const put = (kind, life) => ITEMS.push({ kind, x: e.x + rr(-7, 7), y: e.y + rr(-7, 7), t: 0, drop: true, life, from: true });
  if (w && w !== 'fist' && WEAP[w] && !(ZG.on && Math.random() < 0.5)) put(w, 40);
  const r = Math.random(); if (r < 0.25) put('ammo', 30); else if (r < 0.33) put('health', 30);
  if (!ZG.on) cheDrop(e, 0.3);
  let n = 0; for (const it of ITEMS) if (it.drop) n++;
  for (let k = 0; n > DROP_MAX && k < ITEMS.length; k++) if (ITEMS[k].drop) { ITEMS.splice(k--, 1); n--; }
  G.weapDrops = (G.weapDrops || 0) + 1;
}
function hurtCop(o, dmg, dx, dy, byPlayer) {
  o.hp -= dmg / NPC_TOUGH; if (FIGHTPHYS.on) fpHit(o, dmg, dx, dy); else { o.vx += dx * 50; o.vy += dy * 50; } bleed(o.x, o.y, dx, dy, 4);
  if (o.state !== 'down') voxHurt(o, o.hp <= 0 ? 'down' : 'hit', 'C');
  if (o.hp <= 0 && o.state !== 'down') { deathFx(o.x, o.y, dx, dy); dropWeapon(o, o.weapon || 'pistol'); o.state = 'down'; o.downT = 6; o.vx = dx * 120; o.vy = dy * 120; o.spin = rr(-6, 6); if (byPlayer) crime('killcop'); }
  else if (byPlayer) crime('shootpolice');
}
function officersUpdate(dt) {
  if (ZG.on || HORDE.on) { if (cops.length) clearCops(); return; }
  if (G.stars > 0 && P.active && !P.car && !G.over) {
    const maxO = 2 + Math.ceil(G.stars * 1.5);
    for (const v of vehicles) {
      if (cops.length >= maxO) break;
      if (v.role !== 'police' || v.driver !== 'ai' || !v.ai || !v.ai.chase || v.dropped || v.dead || G.t - (v.dropT || -99) < 6) continue;
      if (v.speed < 110 && dist(v.x, v.y, P.x, P.y) < 240) spawnOfficer(v);
    }
  }
  for (let k = cops.length - 1; k >= 0; k--) {
    const o = cops[k];
    officerUpdate(o, dt);
    if (o.remove || dist2(o.x, o.y, cam.x, cam.y) > 1600 * 1600) { releaseCopCar(o); cops.splice(k, 1); }
  }
}
function officerUpdate(o, dt) {
  if (o.state === 'down') {
    const f = Math.exp(-3 * dt); o.vx *= f; o.vy *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.spin = (o.spin || 0) * f; o.a += o.spin * dt;
    pedCollideStatic(o, 6); o.downT -= dt;
    if (o.downT <= 0 && !inView(o.x, o.y, 60)) o.remove = true;
    return;
  }
  bodyHitByCars(o, 6, (v, vn, nx, ny) => {
    if (FIGHTPHYS.on) {   // mass and speed (6zi-fightphys.js)
      if (o.fpCar === v) return;
      const h = fpCarHit(o, v, nx, ny); FP_NOPUSH = true; try { hurtCop(o, h.dmg, h.nx, h.ny, v.driver === 'player'); } finally { FP_NOPUSH = false; }
      if (o.state === 'down') { o.vx = h.bx; o.vy = h.by; } else { o.fpx = h.bx; o.fpy = h.by; o.fpT = 0.5 + h.u / 150; o.fpSlide = false; }
    } else { hurtCop(o, vn * 0.4, nx, ny, v.driver === 'player'); if (o.state === 'down') { o.vx = v.vx * 0.8; o.vy = v.vy * 0.8; } }
    sfxThud(o.x, o.y);
  });
  if (o.state === 'down') return;
  o.fireCD -= dt; o.losT -= dt;
  const car = o.car && vehicles.indexOf(o.car) >= 0 && !o.car.dead && o.car.driver === 'ai' && o.car.ai ? o.car : null;
  const tx = P.car ? P.car.x : P.x, ty = P.car ? P.car.y : P.y, d = dist(o.x, o.y, tx, ty);
  if (G.stars === 0 || G.over || !P.active || (P.car && d > 260)) {
    // the chase is off (or the suspect drove away): walk back to the patrol car
    o.state = 'run';
    if (!car) { if (!inView(o.x, o.y, 60)) o.remove = true; else navigate(o, o.x + Math.cos(o.a) * 80, o.y + Math.sin(o.a) * 80, 60, dt); return; }
    if (dist(o.x, o.y, car.x, car.y) < car.d.L / 2 + 16) { o.remove = true; return; }
    navigate(o, car.x, car.y, 100, dt); return;
  }
  if (o.losT <= 0) { o.losT = 0.3; o.los = d < 420 && hasLOS(o.x, o.y, tx, ty); }
  if (!canBust() && o.los && d < 300 && d > 24) {
    o.state = 'shoot'; o.a = Math.atan2(ty - o.y, tx - o.x); o.vx *= 0.8; o.vy *= 0.8;
    if (o.fireCD <= 0) { o.fireCD = rr(0.65, 1.05); shoot(o.x, o.y, o.a + rr(-0.05, 0.05), G.stars >= 3 ? WEAP_COP_HI : WEAP_COP, 'cop'); }
  } else {
    // lost sight of the player: search round where they were last seen (6o-wanted.js)
    o.state = 'run'; const sp = !o.los && wantedLook(o, o.x, o.y);
    if (sp) navigate(o, sp.x, sp.y, 90, dt); else navigate(o, tx, ty, d < 40 ? 70 : 108, dt);
  }
}

/* ---------- zombies ---------- */
function zombieLook() { return { shirt: pick(['#5b6b4e', '#6b5b4e', '#4e5b6b', '#7a6a55', '#55606a', '#6a4e4e']), pants: pick(['#2f3a2a', '#3a2f2a', '#2a2f3a']), skin: pick(['#8fbf7a', '#9cc48a', '#7fae6a']), hair: '#2a2a1e' }; }
function spawnZombie(x, y, kind) {
  const d = ZK[kind];
  const z = { x, y, a: rr(0, TAU), vx: 0, vy: 0, kind, hp: d.hp, max: d.hp, spd: rr(d.spd[0], d.spd[1]), state: 'walk', tgt: null, tgtT: 0, atkCD: rr(0, 0.5), phase: Math.random() * 6, deadT: 0, stunT: 0, path: null, pathT: 0, pi: 0, direct: true, look: zombieLook(), born: G.t, heardT: 0, hx: 0, hy: 0, roam: !ZG.on, wave: ZG.on };
  zombies.push(z); return z;
}
function hurtZombie(z, dmg, dx, dy, byPlayer) {
  if (z.state === 'dead') return;
  const kb = z.kind === 'king' ? 4 : z.kind === 'tank' ? 25 : 70;
  z.hp -= dmg; if (FIGHTPHYS.on) fpHit(z, dmg, dx, dy); else { z.vx += dx * kb; z.vy += dy * kb; }
  bleed(z.x, z.y, dx, dy, 4, true);
  if (!zHeavy(z)) { z.state = 'stun'; z.stunT = 0.12; }
  if (z.hp <= 0) {
    z.state = 'dead'; z.deadT = 0; z.a = Math.atan2(dy, dx) + rr(-0.4, 0.4); z.vx = dx * 60; z.vy = dy * 60; deathFx(z.x, z.y, dx, dy, true);
    sfxZDie(z.x, z.y);
    if (byPlayer) {
      nnZombie(z); xpKill(z.king ? XP_RULES.king : z.kind === 'tank' ? XP_RULES.tank : XP_RULES.zombie, true);
      const pay = z.king ? 0 : z.kind === 'tank' ? 20000 : z.horde ? 2000 : 5000; if (pay) { AO.zom++; const m = zdPay(z, pay); G.money += m; floatText(z.x, z.y - 14, '+' + fmtMoney(m), '#9be36b'); } ZD.kills++;
      if (ZG.on) { ZG.kills++; ZG.score += ZK[z.kind].score; }
    }
    if (z.horde || z.king) hordeZombieDown(z, byPlayer);
    if (byPlayer && !ZG.on) cheDrop(z, z.kind === 'king' ? 1 : 0.35);
    if (ZG.on || (z.horde && HORDE.on)) { const r = Math.random(); if (r < (z.horde ? 0.08 : 0.2)) ITEMS.push({ kind: 'ammo', x: z.x, y: z.y, t: 0, drop: true, life: 20 }); else if (r < 0.26) ITEMS.push({ kind: 'health', x: z.x, y: z.y, t: 0, drop: true, life: 20 }); }
  }
}
function zombieValidTarget(t) {
  if (!t) return false;
  if (t === P) return P.active && !G.over && !sheltered(P.x, P.y);
  if (t.ally) return t.state !== 'down' && !t.inCar && !t.gone && (mates.includes(t) || soldiers.includes(t) || gangers.includes(t) || raiders.includes(t));
  return t.state !== 'down' && !t.infected && peds.indexOf(t) >= 0;
}
function pickZombieTarget(z) {
  // the horde knows where the player is when close, after hearing a shot, or once it has been
  // hunting a while; a roamer of the night only goes for what it sees nearby. People close by
  // are a tempting detour.
  let best = null, bd = 450;
  const dp = dist(z.x, z.y, P.x, P.y), knows = z.roam ? dp < 520 * zdSense(z) || z.heardT > 0 : dp < 650 || z.heardT > 0 || G.t - (z.born || 0) > 25;
  if (P.active && !G.over && knows && !sheltered(P.x, P.y)) { bd = Math.min(450 * zdSense(z), dp * 0.55); best = P; }
  for (const p of peds) { if (p.state === 'down' || p.infected || p.role === 'customer') continue; const d = dist(z.x, z.y, p.x, p.y); if (d < bd) { bd = d; best = p; } }
  const a = zombieAllyTarget(z, bd); if (a) best = a.t;
  return best;
}
function zombieAttack(z, t) {
  const d = ZK[z.kind];
  if (t === P) {
    if (P.car) { damageVehicle(P.car, zdDmg(z) * 0.45, null); sparks(z.x, z.y, 2); sfxThud(z.x, z.y); camShake(2); }
    else if (P.z > 2.5) { /* jumped over the bite */ }
    else if (voHurt(zdDmg(z), Math.atan2(z.y - P.y, z.x - P.x), z)) { bleed(P.x, P.y, Math.cos(Math.atan2(P.y - z.y, P.x - z.x)), Math.sin(Math.atan2(P.y - z.y, P.x - z.x)), 2); sfxBite(z.x, z.y); const a = Math.atan2(P.y - z.y, P.x - z.x); if (FIGHTPHYS.on) fpHitPlayer(Math.cos(a), Math.sin(a), FP_ZSTRIKE[z.kind] || 1200); else { P.vx += Math.cos(a) * 60; P.vy += Math.sin(a) * 60; } }
  } else if (t.ally) {
    sfxBite(t.x, t.y); hurtAlly(t, zdDmg(z) * (t.mil ? 0.8 : 1), Math.cos(z.a), Math.sin(z.a));
  } else {
    sfxBite(t.x, t.y);
    knockPed(t, null, Math.cos(z.a), Math.sin(z.a), 40);
    if (zombies.length < (ZG.on ? 60 : 22)) { t.downT = 99; t.infected = 2.4; } else t.downT = rr(4, 6);
    t.cross = null;
    panicAround(t.x, t.y, 260);
  }
}
function zombieUpdate(z, dt) {
  if (z.state === 'dead') { z.deadT += dt; const f = Math.exp(-4 * dt); z.vx *= f; z.vy *= f; z.x += z.vx * dt; z.y += z.vy * dt; if (z.deadT > 3.5) z.remove = true; return; }
  bodyHitByCars(z, ZK[z.kind].r - 2, (v, vn, nx, ny) => {
    if (FIGHTPHYS.on) {   // mass and speed (6zi-fightphys.js): the king stops the car, a walker flies
      if (z.fpCar === v) return;
      const h = fpCarHit(z, v, nx, ny); FP_NOPUSH = true; try { hurtZombie(z, h.dmg, h.nx, h.ny, v.driver === 'player'); } finally { FP_NOPUSH = false; }
      if (z.kind === 'king' && z.state !== 'dead') { z.vx += h.bx * 0.3; z.vy += h.by * 0.3; z.fpSlide = false; }
      else { z.vx = h.bx; z.vy = h.by; if (z.state !== 'dead') { z.state = 'stun'; z.stunT = 0.4 + h.u / 70; } }
      sfxThud(z.x, z.y); return;
    }
    hurtZombie(z, z.kind === 'king' ? vn * 0.08 : z.kind === 'tank' ? vn * 0.25 : vn * 0.6, nx, ny, v.driver === 'player');
    if (z.state !== 'dead' && z.kind !== 'king') { z.state = 'stun'; z.stunT = 0.6; z.vx = v.vx * 0.7; z.vy = v.vy * 0.7; } else { z.vx = v.vx * 0.8; z.vy = v.vy * 0.8; }
    if (z.kind === 'king') { v.vx *= 0.25; v.vy *= 0.25; damageVehicle(v, 30, null); } else if (z.kind === 'tank') { v.vx *= 0.7; v.vy *= 0.7; damageVehicle(v, 8, null); } else { v.vx *= 0.95; v.vy *= 0.95; }
    sfxThud(z.x, z.y);
  });
  if (z.state === 'dead') return;
  if (z.state === 'stun') { z.stunT -= dt; const f = Math.exp(-5 * dt); z.vx *= f; z.vy *= f; z.x += z.vx * dt; z.y += z.vy * dt; pedCollideStatic(z, 6); if (z.stunT <= 0) z.state = 'walk'; return; }
  z.atkCD -= dt; z.tgtT -= dt;
  if (z.tgtT <= 0 || !zombieValidTarget(z.tgt)) { z.tgtT = 0.5; z.tgt = pickZombieTarget(z); }
  if (z.king) kingThink(z, dt);
  const t = z.tgt;
  if (z.heardT > 0) z.heardT -= dt;
  if (!t) {
    if (nestWander(z, dt)) return;
    // nothing in sight: shuffle toward the last gunshot heard, or wander
    if (z.heardT > 0 && dist2(z.x, z.y, z.hx, z.hy) > 40 * 40) navigate(z, z.hx, z.hy, z.spd * 0.8, dt);
    else { navigate(z, z.x + Math.cos(z.a) * 60, z.y + Math.sin(z.a) * 60, z.spd * 0.4, dt); if (Math.random() < dt * 0.5) z.a += rr(-1.2, 1.2); }
    return;
  }
  const tx = t === P && P.car ? P.car.x : t.x, ty = t === P && P.car ? P.car.y : t.y, d = dist(z.x, z.y, tx, ty);
  const reach = (t === P && P.car ? P.car.d.L / 2 + 4 : 10) + ZK[z.kind].r;
  if (zdStep(z, t, tx, ty, d, dt)) return;   // leaping, howling (6zzt-zombiedem.js)
  if (d < reach) {
    z.vx *= 0.5; z.vy *= 0.5; z.a = Math.atan2(ty - z.y, tx - z.x); z.phase += dt * 4;
    if (z.atkCD <= 0 && !(t === P && !P.car && voWind(z, dt))) { z.atkCD = (z.kind === 'runner' ? 0.7 : zHeavy(z) ? 1.3 : 1.0) - (t === P && !P.car ? VO_WIND : 0); zombieAttack(z, t); }
  } else { z.voW = 0; navigate(z, tx, ty, z.march && d > 700 ? z.spd * 2.4 : zdSpd(z), dt); }
}
function zombiesUpdate(dt) {
  if (!zombies.length && !ZG.on) return;
  for (let k = zombies.length - 1; k >= 0; k--) {
    const z = zombies[k];
    zombieUpdate(z, dt);
    if (z.remove || (z.state !== 'dead' && !zombiesAllowed() && !z.nest && !z.horde && !z.story && !z.dp)) zombies.splice(k, 1);
  }
  const n = zombies.length;
  for (let a = 0; a < n; a++) { const A = zombies[a]; if (A.state === 'dead') continue; for (let b = a + 1; b < n; b++) { const B = zombies[b]; if (B.state !== 'dead') separate(A, B, ZK[A.kind].r + ZK[B.kind].r - 2); } }
  ZG.groanT -= dt;
  if (ZG.groanT <= 0) {
    ZG.groanT = rr(1.2, 3);
    let near = null, nd = 700;
    for (const z of zombies) { if (z.state === 'dead') continue; const d = dist(z.x, z.y, cam.x, cam.y); if (d < nd && Math.random() < 0.5) { nd = d; near = z; } }
    if (near) sfxGroan(near.x, near.y, zHeavy(near));
  }
}

/* ---------- zombie night mode ---------- */
function startZombieNight() {
  Object.assign(ZG, { on: true, wave: 0, kills: 0, score: 0, turned: 0, breakT: 5, toSpawn: 0, spawnT: 0, runnerP: 0, tanks: 0, panicT: 0 });
  G.clockLock = 23.5 * 60;
  P.ammo.pistol = Math.max(P.ammo.pistol || 0, 48); if (!isGun(P.weapon)) P.weapon = 'pistol';
  setStars(0);
  bigMsg('ĐÊM ZOMBIE', (CHEAT.endless ? 'Tận thế: không có đợt cuối.' : 'Trụ qua ' + ZEV_WAVES + ' đợt để nhận thưởng lớn.') + ' Người bị cắn sẽ hóa zombie.', 'zom', 3.6);
  toast(IN.touch ? 'Giữ BẮN: súng bắn vào tâm ngắm giữa màn hình, vuốt để xoay' : 'Chuột phải ngắm · chuột trái hoặc Num0 bắn · Tab đổi súng · B đặt rào · hạ zombie được tiền', 4.5);
}
function stopZombieNight() {
  ZG.on = false; G.clockLock = CHEAT.night ? 23.5 * 60 : null; zombies.length = 0; zombieExtrasClear();
  for (let k = ITEMS.length - 1; k >= 0; k--) if (ITEMS[k].drop) ITEMS.splice(k, 1);
  for (let k = peds.length - 1; k >= 0; k--) if (peds[k].infected) peds.splice(k, 1);
}
function startWave() {
  ZG.wave++;
  const n = 6 + ZG.wave * 4;
  ZG.toSpawn = n; ZG.spawnT = 0; ZG.runnerP = Math.min(0.45, (ZG.wave - 1) * 0.1); ZG.tanks = ZG.wave >= 3 ? Math.floor(ZG.wave / 3) : 0;
  bigMsg('ĐỢT ' + ZG.wave, n + ' zombie đang kéo tới', 'zom', 2.4);
  sfxWave();
  sendReinforcements();
}
function spawnWaveZombie() {
  for (let tries = 0; tries < 20; tries++) {
    const p = zoneOf(P.x) === 0 ? randomSidewalkPoint(480, 900, P.x, P.y, null) : freeSpotNear(P.x, P.y, 480, 900, false);
    if (!p || inBase(p.x, p.y, 40)) continue;
    if (inView(p.x, p.y, 40) || solidAt(p.x, p.y)) continue;
    const kind = ZG.tanks > 0 && Math.random() < 0.25 ? 'tank' : Math.random() < ZG.runnerP ? 'runner' : ZG.wave >= 3 && Math.random() < 0.1 ? 'hunter' : 'walker';
    if (kind === 'tank') ZG.tanks--;
    const z = spawnZombie(p.x, p.y, kind);
    z.tgt = P; z.tgtT = rr(3, 6);
    return true;
  }
  return false;
}
// people bitten turn into zombies; people near zombies run (Zombie Night and the night outbreaks)
function zombieCrowdUpdate(dt) {
  for (let k = peds.length - 1; k >= 0; k--) {
    const p = peds[k];
    if (!(p.infected > 0)) continue;
    p.infected -= dt;
    if (p.infected <= 0) { const z = spawnZombie(p.x, p.y, 'walker'); z.look = { shirt: p.look.shirt, pants: p.look.pants, skin: '#8fbf7a', hair: p.look.hair }; z.state = 'stun'; z.stunT = 0.8; z.roam = !ZG.on; peds.splice(k, 1); if (ZG.on) ZG.turned++; }
  }
  ZG.panicT -= dt;
  if (ZG.panicT <= 0) {
    ZG.panicT = 0.3;
    for (const p of peds) { if (p.state !== 'walk' && p.state !== 'cross') continue; for (const z of zombies) if (z.state !== 'dead' && dist2(p.x, p.y, z.x, z.y) < 140 * 140) { p.state = 'run'; p.runT = rr(2.5, 4); p.fx = z.x; p.fy = z.y; p.panicT = 4; p.cross = null; pedFright(p, z.x, z.y); break; } }
  }
}
function zombieModeUpdate(dt) {
  if (!ZG.on) return;
  zombieCrowdUpdate(dt);
  zombieWaveExtras(dt);
  if (G.over) return;
  let alive = 0; for (const z of zombies) if (z.state !== 'dead') alive++;
  if (ZG.breakT > 0) { ZG.breakT -= dt; if (ZG.breakT <= 0) startWave(); }
  else if (ZG.toSpawn > 0) { ZG.spawnT -= dt; if (ZG.spawnT <= 0) { ZG.spawnT = 0.35; if (spawnWaveZombie()) ZG.toSpawn--; } }
  else if (alive === 0) {
    const bonus = WAVE_REWARD.score * ZG.wave, cash = WAVE_REWARD.cash * ZG.wave; ZG.score += bonus; G.money += cash;
    if (ZG.wave >= ZEV_WAVES && !CHEAT.endless) { zevEnd('win'); return; }
    bigMsg('QUA ĐỢT ' + ZG.wave + zevGoal(), 'Thưởng ' + fmtMoney(cash) + ' · đợt sau đông hơn', 'zom', 2.6);
    sfxSuccess();
    for (const k of GUNS) if (P.ammo[k] > 0) P.ammo[k] = Math.min(P.ammo[k] + Math.ceil(WEAP[k].pick * 0.5), WEAP[k].pick * 4);
    if (P.ammo.pistol === 0) P.ammo.pistol = 24;
    if (!isGun(P.weapon)) equipBest();
    P.hp = Math.min(PLAYER_HP, P.hp + WAVE_REWARD.heal);
    ZG.breakT = 7;
  }
  ZG.alive = alive;
}
function zombieHelpTarget() {
  if (!ZG.on || P.car || gunAmmo() > 0) return null;
  let best = null, bd = 1e9;
  for (const it of ITEMS) { if (it.t > 0 || it.kind === 'health' || it.kind === 'armor' || it.kind === 'doche') continue; const d = dist2(P.x, P.y, it.x, it.y); if (d < bd) { bd = d; best = it; } }
  return best;
}
function saveZBest() {
  ZG.newBest = ZG.score > 0 && ZG.score > ZG.best.score;
  if (ZG.newBest) ZG.best = { score: ZG.score, wave: ZG.wave, kills: ZG.kills };
  try { gameProgress.setItem('pkn-zbest', JSON.stringify(ZG.best)); } catch (e) { /* ignore */ }
}
function blastCombat(x, y, v) {
  for (const z of zombies) {
    if (z.state === 'dead') continue;
    const d = dist(x, y, z.x, z.y);
    if (d < 150) hurtZombie(z, 170 * (1 - d / 150) + 30, (z.x - x) / (d || 1), (z.y - y) / (d || 1), ZG.on);
  }
  for (const o of cops) {
    if (o.state === 'down') continue;
    const d = dist(x, y, o.x, o.y);
    if (d < 130) hurtCop(o, 120 * (1 - d / 130) + 20, (o.x - x) / (d || 1), (o.y - y) / (d || 1), false);
  }
  for (const e of gangers.concat(raiders)) { if (e.state === 'down') continue; const d = dist(x, y, e.x, e.y); if (d < 130) hurtAlly(e, 120 * (1 - d / 130) + 20, (e.x - x) / (d || 1), (e.y - y) / (d || 1)); }
}
function combatWorldUpdate(dt) {
  officersUpdate(dt);
  zombiesUpdate(dt);
  zombieModeUpdate(dt);
  nightZombiesUpdate(dt); zdTick(dt); aoTick(); leoTick(dt); cheTick(dt);
  nestUpdate(dt);
  hordeUpdate(dt);
  blastUpdate(dt);
  if (ZG.on) dropsUpdate(dt);
  barsUpdate(dt);
  itemsUpdate(dt);
  alliesUpdate(dt);
  bottlesUpdate(dt); vkTick(dt);
  for (let k = tracers.length - 1; k >= 0; k--) { tracers[k].life -= dt; if (tracers[k].life <= 0) tracers.splice(k, 1); }
  for (let k = flashes.length - 1; k >= 0; k--) { flashes[k].life -= dt; if (flashes[k].life <= 0) flashes.splice(k, 1); }
}

/* ---------- drawing (3D) ---------- */
function drawCombatBodies3() {
  for (const z of zombies) {
    if (!inView(z.x, z.y, 30)) continue;
    const s = zScale(z);
    if (z.zv === undefined) z.zv = Math.floor(Math.random() * 8);   // looks only: limp side, wounds, torn sleeve
    if (z.state === 'dead') { person(z.look, z.x, z.y, z.a, 'zdead', 0, false, { ez: z.ez || 0, fall: fallOf(z, true), scale: s, sink: -Math.max(0, z.deadT - 2.2) * 9, zk: z.kind === 'king' ? 'tank' : z.kind, zv: z.zv }); continue; }
    person(z.look, z.x, z.y, z.a, 'zombie', z.phase, true, zdLook(z, { ez: z.ez || 0, scale: s, eyes: true, roll: Math.sin(z.phase * 0.45) * (zHeavy(z) ? 0.06 : 0.12), zk: z.kind === 'king' ? 'tank' : z.kind, zv: z.zv }));
    qPush(QB.decN, z.x, (z.ez || 0) + 0.5, z.y, 0, 16 * s, 16 * s, ...atCell(AT.shadow), 0, 0, 0, 0.45);
  }
  drawZombieExtras3();
  drawBlast3(); drawHomes3(); drawPlaces3(); drawBoats3();
  drawHQ3();
  for (const o of cops) {
    if (!inView(o.x, o.y, 30)) continue;
    person(o.look, o.x, o.y, o.a, o.state === 'down' ? 'down' : 'walk', o.phase, o.state === 'run' && !puffing(o), { act: puffing(o) ? 'puff' : null, ez: o.ez || 0, fall: fallOf(o, o.state === 'down'), cap: true, gun: o.state === 'shoot' ? 'pistol' : null });
    qPush(QB.decN, o.x, (o.ez || 0) + 0.5, o.y, 0, 15, 15, ...atCell(AT.shadow), 0, 0, 0, 0.45);
    if (o.state !== 'down' && R3.night > 0.2) { const ca = Math.cos(o.a), sa = Math.sin(o.a); qPush(QB.decA, o.x + ca * 64, 0.7, o.y + sa * 64, o.a, 128, 80, ...atCell(AT.cone), 0.95, 0.97, 1, 0.5 * R3.night); }
  }
}
/* ---------- sound ---------- */
function sfxGun(kind, x, y) {
  if (vkGunSfx(kind, x, y)) return;   // 6zzo-vukhi.js
  const v = Math.max(vol(x, y), 0.06), d = spat(x, y, true), t = now0();
  if (kind === 'shotgun') { nz(0.32, 1100, 0.55 * v, 0, 0, d); tone(70, 0.25, 0.4 * v, 'sine', 0, 35, d); }
  else if (kind === 'smg') { nz(0.07, 2600, 0.28 * v, 0, 0, d); tone(140, 0.05, 0.16 * v, 'square', 0, 80, d); }
  else if (kind === 'rifle') { nz(0.18, 1500, 0.5 * v, 0, 0, d); tone(90, 0.16, 0.32 * v, 'sine', 0, 40, d); nz(0.05, 4200, 0.18 * v, 'highpass', 0, d); }
  else { nz(0.13, 2000, 0.4 * v, 0, 0, d); tone(110, 0.1, 0.26 * v, 'sine', 0, 50, d); }
  // far away a shot is mostly a dull thump rolling between the buildings
  if (v < 0.5) nz(0.6, 300, 0.12 * (1 - v), 'lowpass', 0, d, t + 0.03);
  // the brass case tinkles on the ground a moment later (only close by)
  if (v > 0.75 && kind !== 'shotgun' && Math.random() < 0.6) tone(rr(3800, 5200), 0.06, 0.025 * v, 'triangle', t + rr(0.35, 0.55), 0, d);
}
function sfxSwing(x, y) { nz(0.13, 1700, 0.16 * vol(x, y), 'bandpass', 1.2, spat(x, y)); }
function sfxSlash(x, y) { const v = vol(x, y), d = spat(x, y); nz(0.09, 2400, 0.26 * v, 'bandpass', 2, d); tone(260, 0.08, 0.12 * v, 'triangle', 0, 120, d); }
function sfxPunch() { nz(0.06, 700, 0.22); tone(150, 0.06, 0.14, 'sine', 0, 70); }
// a bullet hitting a wall: a short crack and sometimes a whining ricochet
function sfxRicochet(x, y) {
  const v = vol(x, y); if (v < 0.05) return;
  const d = spat(x, y); nz(0.04, 2800, 0.12 * v, 'bandpass', 1.5, d);
  if (Math.random() < 0.35) { const f = rr(1800, 2600); tone(f, 0.22, 0.04 * v, 'sine', 0, f * 0.55, d); }
}
// a bullet passing near the ear: a sharp crack that sweeps across
function sfxWhiz(x, y) { const d = spat(x, y), f = rr(2600, 3400); nz(0.09, 5000, 0.16, 'highpass', 0, d); tone(f, 0.12, 0.05, 'sawtooth', 0, f * 0.5, d); }
function sfxEmpty() { tone(1800, 0.02, 0.07, 'square'); }
function sfxCock() { const t = now0(); nz(0.04, 3000, 0.14, 'highpass', 0, null, t); nz(0.05, 2400, 0.14, 'highpass', 0, null, t + 0.09); }
function sfxBite(x, y) { nz(0.1, 900, 0.28 * vol(x, y), 0, 0, spat(x, y)); }
function sfxZDie(x, y) { tone(160, 0.5, 0.16 * vol(x, y), 'sawtooth', 0, 50, spat(x, y)); }
function sfxWave() { const t = now0(); tone(220, 0.6, 0.11, 'sawtooth', t, 330); tone(110, 0.8, 0.11, 'sawtooth', t + 0.1, 165); }
function sfxGroan(x, y, deep) {
  const c = AU.ctx; if (!c) return;
  const v = vol(x, y) * 0.5; if (v < 0.02) return;
  const t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
  const base = deep ? rr(55, 70) : rr(85, 125);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 0.78, t + 0.9);
  l.frequency.value = rr(5, 8); lg.gain.value = base * 0.08; l.connect(lg); lg.connect(o.frequency);
  f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 6;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * v, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
  o.connect(f); f.connect(g); g.connect(spat(x, y)); o.start(t); l.start(t); o.stop(t + 1.05); l.stop(t + 1.05);
}
