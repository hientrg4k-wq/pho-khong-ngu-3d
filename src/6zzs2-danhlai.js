/* =====================================================================
   NGƯỜI ĐI ĐƯỜNG BIẾT ĐÁNH LẠI (người dùng yêu cầu: bị đấm không ngã luôn, biết phản kháng)
   - Mỗi đòn chỉ làm họ loạng choạng và trừ sức (p.fhp). Hết sức mới ngã.
   - Người gan và người cáu thì đánh lại, người nhát thì chạy, còn lại tùy lúc (pedFight.dare).
   - Họ vung tay trước khi đấm (voWind) nên người chơi đỡ và phản đòn được như với băng đảng.
   - Người chơi ngã, lên xe, chạy xa hoặc chĩa súng thì họ thôi.
   Thông số: GAME_CONFIG.pedFight trong 0-config.js.
   ===================================================================== */
// one blow of the player on a passer-by; floor: a throw, down whatever is left
function pedStruck(p, dmg, dx, dy, floor) {
  worldEmit('assault',p.x,p.y,{source:P,target:p,power:dmg});
  moodInit(p);
  const cfg = GAME_CONFIG.pedFight, first = p.hitT === undefined || G.t - p.hitT > cfg.rest;
  if (first && !(p.fhp > 0 && p.foe)) p.fhp = cfg.hp * cfg.tough[p.pers];
  p.hitT = G.t; p.fhp -= dmg;
  if (p.fhp <= 0 || floor || p.state === 'jacked') {
    pedCalm(p); p.fhp = cfg.hp * cfg.tough[p.pers] * cfg.getUp;
    knockPed(p, null, dx, dy, cfg.fall); crime('punch'); return;
  }
  p.fpx = (p.fpx || 0) + dx * cfg.push; p.fpy = (p.fpy || 0) + dy * cfg.push; p.fpT = Math.max(p.fpT || 0, cfg.stagger); p.voW = 0;
  if (first) {
    crime('punch'); noticeImpact(p.x, p.y, GAME_CONFIG.streetLife.witness);
    for (const o of peds) if (o !== p && !o.foe && (o.state === 'walk' || o.state === 'cross') && dist2(o.x, o.y, p.x, p.y) < 160 * 160) pedWitness(o, p.x, p.y);
  }
  if (p.role !== 'ped') { pedFeel(p, 'angry', 3, 'pedHit'); return; }   // a passenger waiting for the taxi stays where they are
  if (p.foe) { p.foe.until = G.t + cfg.time; return; }
  let n = 0; for (const o of peds) if (o.foe) n++;
  if (first) p.dares = fpMass(p) > 50 && Math.random() < cfg.dare[p.pers] * (P.weapon === 'fist' ? 1 : cfg.armed);
  const dare = p.dares && n < cfg.max;
  p.next = null; p.act = null; p.actT = 0; p.holdT = 0; p.cross = null; p.emoT = 0;
  if (dare) {
    p.foe = { until: G.t + cfg.time, cd: rr(0.25, 0.6), mv: false };
    p.state = 'return'; p.tgt = P; p.weapon = 'fist'; pedFeel(p, 'angry', cfg.time, 'pedHit');
  } else {
    p.state = 'run'; p.runT = rr(4, 7); p.fx = P.x; p.fy = P.y; pedFeel(p, 'scared', 5, 'scared', 'run', 1.4);
  }
}
function pedCalm(p) { p.foe = null; p.tgt = null; p.voW = 0; p.voH = undefined; p.voG = 0; }
// a passer-by after the player: true while the fight is on (instead of the walk, from pedUpdate)
function pedFightStep(p, dt) {
  const f = p.foe, cfg = GAME_CONFIG.pedFight;
  if (p.state !== 'return' || p.act === 'hands' || p.act === 'cower' || ZG.on) { pedCalm(p); return false; }   // frightened by something worse
  const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy) || 1;
  if (G.t > f.until || !playerTargetable() || d > cfg.lose || Math.abs((P.ez || 0) - (p.ez || 0)) > 12) { pedCalm(p); p.emoT = 0; pedFeel(p, 'angry', 3, 'pedHit'); return false; }
  p.act = null; p.actT = 0; p.holdT = 0; p.panicT = 0; p.next = null; p.emo = 'angry'; p.emoT = 1; f.mv = false;
  p.a = Math.atan2(dy, dx); f.cd -= dt;
  if (p.fpT > 0) { if (!p.fpx && !p.fpy) p.fpT -= dt; p.voW = 0; return true; }   // still staggering
  if (d > cfg.reach && !(p.voW > 0)) {
    const sp = tirePed(p, cfg.speed, dt), st = Math.min(d - cfg.reach + 1, sp * dt);
    p.x += dx / d * st; p.y += dy / d * st; p.phase += sp * dt * 0.17; f.mv = true; pedCollideStatic(p, 6); return true;
  }
  separate(p, P, 10);
  if (f.cd > 0 || voWind(p, dt)) return true;
  f.cd = rr(cfg.rateMin, cfg.rateMax); p.voH = G.t; sfxSwing(p.x, p.y);
  if (d < cfg.reach + 6 && P.z < 9 && !leoHigh()) {
    MELEE_NOW = true; FP_SRC = FIGHTPHYS.on ? { w: WEAP.fist, a: p } : null;
    try { if (voHurt(cfg.dmg, Math.atan2(-dy, -dx), p)) voThud(P.x, P.y, false); } finally { MELEE_NOW = false; FP_SRC = null; }
  }
  return true;
}
