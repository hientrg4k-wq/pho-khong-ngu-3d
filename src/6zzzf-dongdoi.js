// Phản ứng ngắn hạn của người trong cuộc, không ghi lên trang phục hay bản lưu.
function streetTeamFree(e) {
  return worldActive() && !G.mission && !BRAWL.on && !e.inCar && !e.story &&
    !e.mil && !e.riot && !e.crew?.clash && !e.crew?.brawl && !e.crew?.kt && !e.kt &&
    e.state!=='down' && e.state!=='surrender' && !e.gone;
}
function streetWound(hit,dx,dy) {
  const e=hit.ent,C=GAME_CONFIG.streetTeam;
  if (e.kind!=='gang' || !streetTeamFree(e) || P.car || !isGun(P.weapon) || AIMPT.ent!==e) return;
  // Độ lệch ngang đo vuông góc tia bắn. Đạn trúng giữa ngực không tính là trúng cánh tay.
  const offset=Math.abs((hit.x-e.x)*dy-(hit.y-e.y)*dx);
  if (SUNG.zone==='leg') e.limpUntil=G.t+C.legTime;
  else if (AIMPT.yr>=C.armLow && AIMPT.yr<C.armHigh && offset>=C.armSide && offset<=C.armEdge)
    e.armUntil=G.t+C.armTime;
}
function streetStride(e) {
  if (!(e.limpUntil>G.t) || !streetTeamFree(e)) return 1;
  const C=GAME_CONFIG.streetTeam;
  return lerp(1,C.limp+C.stride*Math.sin(e.phase),Math.min(1,(e.limpUntil-G.t)/C.recover));
}
function streetSpread(e) {
  if (!(e.armUntil>G.t) || !streetTeamFree(e)) return 0;
  const C=GAME_CONFIG.streetTeam;
  return C.armSpread*Math.min(1,(e.armUntil-G.t)/C.recover);
}
// Chỉ đỡ khi nhìn thấy cú liên hoàn từ phía trước. Vẫn có thể bị phá thế bằng đá.
// Phản công phải lấy đà qua voWind như cũ, người chơi có thời gian né.
function streetGuard(e,d,ang,dt) {
  const m=VO.mv,C=GAME_CONFIG.streetTeam;
  if (e.kind!=='gang' || !streetTeamFree(e) || e.fpT>0 || e.voW>0 || e.swingT>0) return false;
  if (e.guardStep>G.t && e.voG>G.t) {
    steer(e,e.x-Math.sin(ang)*e.guardSide,e.y+Math.cos(ang)*e.guardSide,e.spd,dt);
    e.a=ang;
    return true;
  }
  if (!m || m.hit || m.ctr || (m.k!=='cross' && m.k!=='hook') || e.voN>G.t || e.voG>G.t ||
      d>C.parryDistance || Math.cos(e.a-ang)<C.facing || Math.cos(P.aim-ang)>-C.facing ||
      !hasLOS(e.x,e.y,P.x,P.y)) return false;
  e.guardSide=(e.slot%2 ? -1 : 1)*C.stepOut;
  e.guardStep=e.voG=G.t+C.guard;
  e.voN=G.t+C.rest;
  return true;
}
function streetReply(e) {
  if (!(e.guardStep>G.t) || !streetTeamFree(e) || e.tgt!==P) return;
  e.guardStep=e.voG=G.t+GAME_CONFIG.streetTeam.reply;
  e.fireCD=Math.min(e.fireCD,GAME_CONFIG.streetTeam.reply);
}
// Khi đồng đội chắn đường ngắm, dịch sang bên rồi kiểm tra lại trước khi bắn.
function streetYieldShot(e,t,ux,uy) {
  if ((e.kind!=='mate' && e.kind!=='gang') || !(t===P || t.kind==='mate' || t.kind==='gang') ||
      e.cv || !streetTeamFree(e)) return false;
  const C=GAME_CONFIG.streetTeam, line=e.kind==='mate'?mates:e.crew?.members;
  if (!line || line.length<2) return false;
  const distance=dist(e.x,e.y,t.x,t.y);
  for (const m of line) {
    if (m===e || m===t || m.inCar || m.gone || m.state==='down' || !sameLevel(e,m)) continue;
    const x=m.x-e.x,y=m.y-e.y,z=x*ux+y*uy,lateral=y*ux-x*uy;
    if (z<=0 || z>=distance || Math.abs(lateral)>=C.margin) continue;
    e.dodgeDir=lateral>0 ? -1 : 1;
    e.dodgeT=C.sidestep; e.fireCD=C.retry;
    return true;
  }
  return false;
}
// Chỉ cử một người cho mỗi đồng đội bị ngã. Ưu tiên Minh nếu anh ở ngay cạnh.
const STREET_AID = new Map();
function streetCanHelp(e,p) {
  return streetTeamFree(e) && !G.stars && !P.car && !e.hold && !e.boardV && !e.tgt && !e.hop &&
    !(e.knockT>0) && (e.state==='follow' || e.state==='idle') && e.hp>=e.max*GAME_CONFIG.streetTeam.health &&
    p.state==='down' && !p.inCar && !p.gone && sameLevel(e,p) &&
    !(P.downT<=0 && dist2(P.x,P.y,p.x,p.y)<GAME_CONFIG.streetTeam.playerReach**2);
}
function streetAssign() {
  const C=GAME_CONFIG.streetTeam;
  STREET_AID.clear();
  if (mates.length<2 || G.mission || G.stars || P.car) return;
  for (const p of mates) if (p.state==='down') {
    let helper=null,best=C.rescue**2;
    for (const e of mates) {
      const d=dist2(e.x,e.y,p.x,p.y);
      if (d<best && !STREET_AID.has(e) && streetCanHelp(e,p) && hasLOS(e.x,e.y,p.x,p.y)) {
        best=d;helper=e;
      }
    }
    if (!helper) continue;
    const danger=allyFoes(helper).some(o=>
      (dist2(o.x,o.y,p.x,p.y)<C.threat**2 && hasLOS(o.x,o.y,p.x,p.y)) ||
      (dist2(o.x,o.y,helper.x,helper.y)<C.threat**2 && hasLOS(o.x,o.y,helper.x,helper.y)));
    if (!danger) STREET_AID.set(helper,p);
  }
}
function streetHelp(e,dt) {
  const p=STREET_AID.get(e), C=GAME_CONFIG.streetTeam;
  if (!p || !streetCanHelp(e,p) || !mates.includes(p)) return false;
  if (allyGoTo(e,p.x,p.y,dt,C.reach) && hasLOS(e.x,e.y,p.x,p.y)) {
    e.a=Math.atan2(p.y-e.y,p.x-e.x); e.crouch=true;
    if (!p.aidSpoken) { say(e,'Bám vai tôi, đứng lên nào!'); p.aidSpoken=true; }
    // Đỡ dậy sớm hơn qua bộ đếm cũ. Chỉ allyStep được đổi HP và tư thế khi tỉnh.
    p.downT-=dt*C.helpRate;
  }
  return true;
}
worldSystem('team',{tick:streetAssign,reset(){STREET_AID.clear();}});
