// Một vụ va chạm có thể phát nhiều xung. Chỉ điều một đội cho cả cụm.
// Danh sách này sống theo lượt chơi, chỉ giữ tham chiếu tới xe dân và nạn nhân.
const RESCUE = [], RESCUE_CFG = GAME_CONFIG.rescue;
function rescueCivil(v) {
  return v && !v.mission && !v.ghost && !v.csgt && !v.biker && !v.boat &&
    !v.mateCar && !v.gangCar && v.type!=='police' && v.gangPatrol===undefined &&
    (v.role==='traffic' || v.role==='player' || v.role==='parked' || v.role==='loose');
}
function rescueImpact(e) {
  const C=RESCUE_CFG, a=e.source, b=e.ped ? null : e.target;
  if (G.mission || !rescueCivil(a) || (b && !rescueCivil(b)) || inTien(e.x,e.y)) return;
  if (e.ped ? e.target.role!=='ped' || e.target.job : e.power<(b ? GAME_CONFIG.world.severe : C.wall)) return;
  const existing=RESCUE.find(s=>sameLevel(a,s) && dist2(e.x,e.y,s.x,s.y)<C.merge**2);
  if (existing) {
    if (e.ped && !existing.patient) existing.patient=e.target;
    return;
  }
  if (RESCUE.length>=C.limit || worldTier(e.x,e.y)>1) return;
  const s={x:e.x,y:e.y,ez:a.ez||0,age:0,job:0,returning:false,patient:e.ped?e.target:null,
    bikes:!!(a.type==='moto'||b && b.type==='moto'),
    cars:[a,b].filter(v=>v && v.role==='traffic' && v.driver==='ai' && !v.keep)};
  RESCUE.push(s);
  // Người ở vỉa hè thấy tận mắt mới gọi cấp cứu.
  for (const p of peds) {
    if (p.role!=='ped' || p.state!=='walk' || p.foe || p.job || !sameLevel(p,s) ||
        dist2(p.x,p.y,s.x,s.y)>C.witness**2 || !hasLOS(p.x,p.y,s.x,s.y)) continue;
    p.next=null;
    pedFeel(p,'scared',C.call,s.patient || s.bikes ? 'Alô, cấp cứu ơi!' : 'Có tai nạn ở đây!','phone');
    pedLookAt(p,s.x,s.y,C.call);
    break;
  }
}
function rescueSend(s) {
  const C=RESCUE_CFG;
  // Chọn làn trống ngoài tầm nhìn. Không đặt xe ngay cạnh người chơi hoặc nạn nhân.
  let spot=null, best=Infinity;
  for (const e of edges) {
    if (e.noTraffic || e.rb || e.bridge) continue;
    let A=nodes[e.a],B=nodes[e.b];
    const x=(A.x+B.x)/2, y=(A.y+B.y)/2, d=dist(x,y,s.x,s.y);
    if (d<C.alert || d>2*C.dispatch || dist2(x,y,P.x,P.y)<C.clear**2) continue;
    if (dist2(A.x,A.y,s.x,s.y)<dist2(B.x,B.y,s.x,s.y)) [A,B]=[B,A];
    const angle=Math.atan2(B.y-A.y,B.x-A.x), lane=laneOff(A.id,B.id,LANE,0);
    const sx=x-Math.sin(angle)*lane, sy=y+Math.cos(angle)*lane;
    const score=Math.abs(d-C.dispatch)+(inView(sx,sy,C.width)?C.dispatch:0);
    if (score>=best || solidAt(sx,sy) || anyVehicleNear(sx,sy,C.width)) continue;
    spot={x:sx,y:sy,a:angle}; best=score;
  }
  if (!spot) return null;
  const aid=!!(s.patient||s.bikes);
  const v=makeVehicle(aid?'van':'sedan',spot.x,spot.y,spot.a,
    {driver:'ai',role:'rescue',model:aid?'van_amb':'pickup',amb:aid,color:aid?'#f7f7f3':'#f5a52d'});
  v.ai=taxiAi(s.x,s.y,C.arrive);
  v.keep=true; v.siren=aid;
  worldNews(aid?'Xe cấp cứu đang tới':'Xe cứu hộ đang tới',s.x,s.y);
  return v;
}
function rescueUnload(s) {
  const v=s.v,C=RESCUE_CFG;
  if (!s.patient && s.bikes) s.patient=peds.find(p=>p.role==='ped' && !p.job && p.state==='down' &&
    sameLevel(p,s) && dist2(s.x,s.y,p.x,p.y)<C.merge**2);
  for (const i of [1,0]) {
    const d=doorSpot(v,i,C.unload);
    if (solidAt(d.x,d.y) || anyVehicleNear(d.x,d.y,C.unload)) continue;
    const p=spawnPedFree(d.x,d.y);
    p.look={...p.look,shirt:v.amb?'#f5f8fd':'#f2852a',pants:'#224660',hat:false};
    p.role='responder'; p.rescue=s; p.ez=v.ez||0;
    s.crew=p; s.side=i;
    carDoor(v,i,C.call);
    break;
  }
}
function rescueWalk(p,dt) {
  const s=p.rescue, C=RESCUE_CFG;
  if (!worldActive() || p.state!=='return' || p.foe || p.panicT>0) return false;
  const patient=s.patient && s.patient.state==='down' ? s.patient : s;
  const to=s.returning ? doorSpot(s.v,s.side,C.unload) : patient;
  const dx=to.x-p.x,dy=to.y-p.y,d=Math.hypot(dx,dy);
  p.a=Math.atan2(dy,dx);
  if (d>C.reach) {
    const step=Math.min(d,C.walk*dt);
    p.x+=step*dx/d; p.y+=step*dy/d; p.phase+=step*0.17; pedCollideStatic(p,6);
  } else if (s.returning) {
    s.board=true;
  } else {
    p.holdT=C.service; p.act='cower'; p.actT=C.service;
    s.job+=dt;
  }
  return true;
}
// Chỉ dọn xe dân đã hỏng và bị bỏ lại. Không đụng xe có người hay xe được nhận giữa chừng.
function rescueClear(s) {
  const C=RESCUE_CFG;
  for (const v of s.cars) {
    const k=vehicles.indexOf(v);
    if (k<0 || !rescueCivil(v) || v.keep || v.driver || v.passenger || v===P.car || v===P.lastCar ||
        v.jacked || P.jack && P.jack.v===v || v.spot || !(v.wreck || v.fallen) ||
        v.speed>C.speed || dist2(v.x,v.y,s.x,s.y)>C.clear**2 || !sameLevel(v,s)) continue;
    removeVehicle(k);
  }
}
function rescueRelease(s) {
  const v=s.v,p=s.crew;
  if (p) {
    p.rescue=null; p.role='ped'; p.holdT=0;
    const k=peds.indexOf(p);
    if (k>=0 && s.board && p.state==='return' && !p.foe) peds.splice(k,1);
  }
  if (!v || v===P.car || v.driver==='player' || v.mission) return;
  v.keep=false;
  if (v.role!=='rescue' || v.driver!=='ai' || !vehicles.includes(v) || v.jacked) return;
  v.siren=false; v.blink=0; v.role='traffic';
  if (!v.dead) aiInitRoute(v,null,null,'traffic');
}
function rescueStep(s,dt) {
  const C=RESCUE_CFG;
  s.age+=dt;
  if (G.mission) return true;
  if (s.age>=C.timeout) { rescueClear(s); return true; }
  if (worldTier(s.x,s.y)>1) {
    if (s.v || s.crew) { rescueRelease(s); s.v=s.crew=null; }
    if (s.age<C.remote) return false;
    rescueClear(s);
    worldNews('Đã kết thúc cứu hộ',s.x,s.y);
    return true;
  }
  if (s.age<C.call) return false;
  if (!s.v) {
    s.v=rescueSend(s);
    if (!s.v) return true;
  }
  const v=s.v;
  if (!vehicles.includes(v) || v.role!=='rescue' || v.driver!=='ai' || v.dead || v.jacked) return true;
  if (s.patient && s.patient.state==='down' && s.age<C.wait && !s.returning)
    s.patient.downT=Math.max(s.patient.downT,C.call);
  if (!s.crew) {
    if (v.speed>C.speed || !sameLevel(s,v) || dist2(v.x,v.y,s.x,s.y)>C.merge**2) return false;
    v.siren=false; v.blink=2;
    rescueUnload(s);
    if (!s.crew) return true;
  }
  v.ai.waitT=C.call;
  const p=s.crew;
  if (p.state!=='return' || p.foe || p.panicT>0 || !peds.includes(p)) return true;
  if (!s.returning && s.job>=C.service) {
    if (s.patient && s.patient.state==='down' && dist2(p.x,p.y,s.patient.x,s.patient.y)<=C.reach**2) {
      s.patient.downT=Math.min(s.patient.downT,dt);
      worldNews('Đã sơ cứu người bị thương',s.x,s.y);
    }
    rescueClear(s);
    s.returning=true;
    p.holdT=0; p.act=null; p.actT=0;
  }
  if (s.board) carDoor(v,s.side,C.call);
  return !!s.board;
}
function rescueTick(dt) {
  for (let k=RESCUE.length-1;k>=0;k--) {
    const s=RESCUE[k];
    if (rescueStep(s,dt)) { rescueRelease(s); RESCUE.splice(k,1); }
  }
}
function rescueTraffic(v,want,along) {
  const ai=v.ai,C=RESCUE_CFG;
  if (v.role!=='traffic' || ai.mode!=='traffic' || !rescueCivil(v) || v.mission || G.mission || !worldActive()) return want;
  want=Math.min(want,ai.cruise*(1-C.rain*G.rain-C.fog*G.fog));
  for (const s of RESCUE) {
    if (dist2(v.x,v.y,s.x,s.y)>C.alert**2 || !sameLevel(s,v)) continue;
    const dx=s.x-v.x,dy=s.y-v.y;
    const front=Math.cos(v.a)*dx+Math.sin(v.a)*dy,side=Math.abs(Math.cos(v.a)*dy-Math.sin(v.a)*dx);
    if (front<0 || side>C.width) continue;
    want=Math.min(want,front<C.merge ? C.slow : C.fast);
    // Sớm nhập làn cùng chiều nếu đường đủ rộng. Đường hai chiều giữ luật vượt cũ.
    if (front<C.detour && side<C.unload && ai.k===0 && along-front>C.merge && !ai.redStop &&
        !(ai.passT>0 || ai.pullT>0) && road4(ai.route[0],ai.route[1]) && laneFree(v,passStep(v),C.space)) {
      ai.offKeep=ai.off; ai.off=-LANE; ai.passT=C.pass; ai.passV=null; rebuildPts(v);
    }
  }
  return want;
}
worldOn('impact',rescueImpact);
worldSystem('rescue',{tick:rescueTick,reset(){for(const s of RESCUE) rescueRelease(s); RESCUE.length=0;}});
