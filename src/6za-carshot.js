'use strict';
/* =====================================================================
   6za-carshot.js: NPC drivers and riders who are shot at while in their car or on their bike
   (người dùng yêu cầu: NPC ngồi trong xe bị bắn thì phản ứng ngẫu nhiên, cả xe máy lẫn ô tô).
   applyHit (6-combat.js) → carShotReact; aiUpdate (2-game.js) → carShotDrive while v.shot is set.
   ===================================================================== */

/* ---------- reactions ---------- */
// k: what the driver does; w: how likely, car / bike
const CARSHOT_KINDS = [
  { k: 'flee', car: 30, moto: 30 },     // floor it and get away
  { k: 'swerve', car: 14, moto: 8 },    // panic: wild swerving, then away
  { k: 'cower', car: 14, moto: 10 },    // stop and duck down in the seat
  { k: 'hands', car: 14, moto: 12 },    // stop, hands up: "đừng bắn!"
  { k: 'out', car: 16, moto: 18 },      // stop, jump out and run
  { k: 'angry', car: 12, moto: 10 },    // stop, get out angry, shake a fist
  { k: 'fall', car: 0, moto: 12 },      // the rider is thrown off, the bike falls over
];
const CARSHOT = { on: true, n: 0, kinds: {}, fallen: [] };
Object.assign(PSAY, {
  carshot: ['Có người bắn!', 'Chạy mau!', 'Bắn xe tôi à?!', 'Trời ơi, đạn!', 'Cứu với!'],
  carhands: ['Đừng bắn! Đừng bắn!', 'Xe đây, lấy đi!', 'Tôi không có gì đâu!', 'Tha cho tôi!'],
  carangry: ['Bắn xe tao hả?!', 'Mày điên à?!', 'Đền xe cho tao!', 'Có giỏi thì xuống đây!'],
  carcower: ['Ối giời ơi!', 'Mẹ ơi!', 'Nằm xuống!'],
});
const carShotOk = v => CARSHOT.on && v && v.driver === 'ai' && v.ai && v.ai.kind === 'route' && v.role === 'traffic' && !v.biker && !v.dead && !v.flip;
function carShotPick(moto) {
  if (CARSHOT.force) return CARSHOT.force;   // tests
  let s = 0; for (const K of CARSHOT_KINDS) s += moto ? K.moto : K.car;
  let r = Math.random() * s;
  for (const K of CARSHOT_KINDS) { r -= moto ? K.moto : K.car; if (r < 0) return K.k; }
  return 'flee';
}
function carShotSay(v, key) { const l = PSAY[key]; v.shot.say = l[Math.floor(Math.random() * l.length)]; v.shot.sayT = 2.4; if (v.vFem === undefined) v.vFem = Math.random() < 0.4; voxEnt(v, v.shot.say, 'M'); }
// a bullet hit v; (dx, dy) is where the bullet flew, so the shooter is behind it
function carShotReact(v, h, dx, dy, owner) {
  if (!carShotOk(v)) return;
  const sx = owner === 'player' && P.active ? (P.car ? P.car.x : P.x) : h.x - dx * 220, sy = owner === 'player' && P.active ? (P.car ? P.car.y : P.y) : h.y - dy * 220;
  const S = v.shot;
  if (S) {
    // shot again: one who stopped (ducking, hands up) gets out and runs; the others just shout
    S.sx = sx; S.sy = sy;
    if ((S.k === 'cower' || S.k === 'hands') && S.t > 0.6) { S.k = 'out'; S.act = null; S.emo = 'scared'; carShotSay(v, 'carshot'); }
    else if (!(S.sayT > 0)) carShotSay(v, S.k === 'angry' ? 'carangry' : 'carshot');
    return;
  }
  const moto = v.type === 'moto', k = carShotPick(moto);
  v.shot = { k, t: 0, sx, sy, act: null, emo: 'scared', say: '', sayT: 0, hold: rr(3, 6) };
  CARSHOT.n++; CARSHOT.kinds[k] = (CARSHOT.kinds[k] || 0) + 1;
  v.sleep = false;
  if (k === 'flee' || k === 'swerve') { carShotFlee(v); carShotSay(v, 'carshot'); }
  else if (k === 'cower') { v.shot.act = 'cower'; carShotSay(v, 'carcower'); }
  else if (k === 'hands') { v.shot.act = 'hands'; carShotSay(v, 'carhands'); }
  else if (k === 'angry') { v.shot.emo = 'angry'; v.shot.act = 'fist'; carShotSay(v, 'carangry'); }
  else if (k === 'out') carShotSay(v, 'carshot');
  else if (k === 'fall') carShotFall(v, dx, dy);
}
function carShotFlee(v) {
  const keep = v.ai.cruise;
  aiInitRoute(v, null, null, 'flee');
  v.ai.cruise = v.d.max * rr(0.82, 0.95); v.ai.lights = false; v.ai.keepCruise = keep;
}
// get out of the car: the door opens, a passer-by takes the driver's place on the pavement
function carShotOut(v, angry) {
  const S = v.shot; carDoor(v, 0, 1.4);
  const pass = v.passenger, look = carShotLook(v), p = ejectDriver(v, true);
  v.shot = null;
  if (!p) return null;
  p.look = look;
  if (angry) {
    p.state = 'return'; p.runT = 0; p.panicT = 0;
    p.pers = 'grumpy'; pedFeel(p, 'angry', 5, null, 'fist', 3); p.lx = S.sx; p.ly = S.sy; p.holdT = 3; pedSay(p, 'carangry', true);
  } else { pedFright(p, S.sx, S.sy); pedSay(p, 'carshot', true); }
  if (pass) carShotPassenger(v, pass, S.sx, S.sy, false);
  return p;
}
// the same person as the one drawn in the seat (3c-dyn.js: drvLook for cars, v.rider for bikes)
function carShotLook(v) {
  if (v.type !== 'moto') return drvLook(v);
  const r = v.rider || {};
  return r.look || { shirt: r.shirt || '#e9e4d8', pants: '#2c3e50', skin: '#d9a77f', hair: '#1a1410', hat: false };
}
function carShotPassenger(v, pass, sx, sy, knock) {
  const pp = spawnPedFree(v.x - Math.sin(v.a) * 14, v.y + Math.cos(v.a) * 14);
  pp.look = pass.look || pp.look; v.passenger = null;
  if (knock) { knockPed(pp, null, -Math.sin(v.a), Math.cos(v.a), 110); pp.downT = rr(2, 3); }
  else { pp.state = 'run'; pp.runT = rr(3, 5); pp.fx = sx; pp.fy = sy; pp.panicT = 6; pedFright(pp, sx, sy); }
}
// the rider is thrown off and the bike goes down on its side
function carShotFall(v, dx, dy) {
  const S = v.shot, pass = v.passenger, nx = -Math.sin(v.a), ny = Math.cos(v.a), side = dx * nx + dy * ny > 0 ? 1 : -1;
  const look = carShotLook(v), p = ejectDriver(v, true);
  v.shot = null; v.fallen = true; v.vx *= 0.55; v.vy *= 0.55; v.throttle = 0; CARSHOT.fallen.push(v);
  if (p) { p.look = look; knockPed(p, null, nx * side, ny * side, 150); p.downT = rr(2, 3.2); p.emoT = 0; pedFeel(p, 'scared', 6, 'carshot'); }
  if (pass) carShotPassenger(v, pass, S.sx, S.sy, true);
  sfxThud(v.x, v.y);
}

/* ---------- driving while reacting ---------- */
// true: this took over the controls this step (aiUpdate returns)
function carShotDrive(v, dt) {
  const S = v.shot; if (!S) return false;
  S.t += dt; if (S.sayT > 0) S.sayT -= dt;
  if (v.driver !== 'ai') { v.shot = null; return false; }
  const brake = () => { v.throttle = v.vf > 4 ? -1 : v.vf < -4 ? 0.6 : 0; v.hb = Math.abs(v.vf) < 6; v.steer = 0; };
  switch (S.k) {
    case 'swerve':
      if (S.t < 1.4) { v.throttle = 1; v.steer = Math.sin(S.t * 8 + v.id) * 0.85; return true; }
      S.k = 'flee'; return false;
    case 'flee':
      if (S.t > 14) { v.shot = null; if (v.ai.kind === 'route') { v.ai.mode = 'traffic'; v.ai.lights = true; v.ai.cruise = v.ai.keepCruise || v.ai.cruise * 0.7; } }
      return false;
    case 'cower': case 'hands':
      brake();
      if (S.t > S.hold) {
        // it seems over: drive off fast, or carry on carefully
        if (Math.random() < 0.6) { S.k = 'flee'; S.act = null; S.t = 0; carShotFlee(v); carShotSay(v, 'carshot'); }
        else { v.shot = null; v.hb = false; }
      }
      return true;
    case 'out': case 'angry':
      brake();
      if (Math.abs(v.vf) < 14 || S.t > 3) carShotOut(v, S.k === 'angry');
      return true;
  }
  return false;
}
/* ---------- held at gunpoint ---------- */
// (người dùng yêu cầu: chĩa súng vào xe NPC thì người lái phản ứng như người đi bộ bị chĩa súng)
// the player on foot aims at a car for CARAIM.wait seconds: the driver stops and puts the hands up
// (mostly), or gets out and runs, or floors it; hands stay up while the gun stays on the car.
const CARAIM_KINDS = [
  { k: 'hands', car: 55, moto: 55 }, { k: 'out', car: 18, moto: 20 }, { k: 'flee', car: 15, moto: 25 },
  { k: 'cower', car: 8, moto: 0 }, { k: 'angry', car: 4, moto: 0 },
];
const CARAIM = { wait: 0.35, n: 0 };
function carAimPick(moto) {
  if (CARAIM.force) return CARAIM.force;   // tests
  let s = 0; for (const K of CARAIM_KINDS) s += moto ? K.moto : K.car;
  let r = Math.random() * s;
  for (const K of CARAIM_KINDS) { r -= moto ? K.moto : K.car; if (r < 0) return K.k; }
  return 'hands';
}
function carAimTick(dt) {
  if (!CARSHOT.on || !dt) return;
  const on = typeof gunAiming === 'function' && gunAiming() && P.hp > 0 && P.active !== false;
  if (!on) { for (const v of vehicles) { if (v.aimT) v.aimT = 0; if (v.shot) v.shot.aim = false; } return; }
  for (const v of vehicles) {
    const dx = v.x - P.x, dy = v.y - P.y, d2 = dx * dx + dy * dy;
    let hit = false;
    if (d2 < 260 * 260 && d2 > 1 && carShotOk(v)) {
      const d = Math.sqrt(d2), da = wrapAng(Math.atan2(dy, dx) - P.aim);
      hit = Math.abs(da) < 0.14 + (v.type === 'moto' ? 12 : 22) / d;
    }
    const S = v.shot;
    if (!hit) { v.aimT = 0; if (S) S.aim = false; continue; }
    if (S) {
      S.aim = true; S.sx = P.x; S.sy = P.y;
      if (S.k === 'hands' || S.k === 'cower') { S.hold = Math.max(S.hold, S.t + 1.5); if (!(S.sayT > 0) && Math.random() < dt * 0.4) carShotSay(v, S.k === 'hands' ? 'carhands' : 'carcower'); }
      continue;
    }
    v.aimT = (v.aimT || 0) + dt;
    if (v.aimT < CARAIM.wait) continue;
    v.aimT = 0;
    const k = carAimPick(v.type === 'moto');
    v.shot = { k, t: 0, sx: P.x, sy: P.y, act: null, emo: 'scared', say: '', sayT: 0, hold: rr(2, 3.5), aim: true, gunpoint: true };
    CARAIM.n++; v.sleep = false;
    if (k === 'hands') { v.shot.act = 'hands'; carShotSay(v, 'carhands'); }
    else if (k === 'cower') { v.shot.act = 'cower'; carShotSay(v, 'carcower'); }
    else if (k === 'flee') { carShotFlee(v); carShotSay(v, 'carshot'); }
    else if (k === 'angry') { v.shot.emo = 'angry'; v.shot.act = 'fist'; carShotSay(v, 'carangry'); }
    else carShotSay(v, 'carhands');
  }
}

// the bikes lying on their side stand back up once somebody rides them
function carShotTick(dt) {
  carAimTick(dt);
  const L = CARSHOT.fallen;
  for (let i = L.length - 1; i >= 0; i--) { const v = L[i]; if (v.driver || v.dead || vehicles.indexOf(v) < 0) { v.fallen = false; L.splice(i, 1); } }
}
// what the driver shouts, over the car (called from drawAllyTags)
function drawCarShotTags(c) {
  for (const v of vehicles) {
    const S = v.shot; if (!S || !(S.sayT > 0) || !S.say || !inView(v.x, v.y, 30)) continue;
    const q = project(v.x, v.type === 'moto' ? 26 : 24, v.y, _pp); if (!q || q.w > 900) continue;
    c.globalAlpha = Math.min(1, S.sayT * 2); tagPill(S.say, q.x, q.y - 10, PED_SAYCOL[S.emo] || '#ffd34d', true); c.globalAlpha = 1;
  }
}
