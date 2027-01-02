// Chạy cùng test/pho-regression.js bằng PHO_CITY=1, hoặc chạy riêng bằng node test/nhip-song.js.
'use strict';
const assert=require('node:assert/strict');
const cases={
  world:()=>{
    if(!worldActive())throw Error('Không ở chế độ thường');
    const before=G.stars, C=GAME_CONFIG.world;
    worldRestore(null);
    const x=P.x+600,y=P.y;
    let seen=0;
    worldOn('impact',e=>{if(e.x===x&&e.y===y)seen++;});
    const v=makeVehicle('sedan',x-20,y,0,{driver:null,role:'traffic'});
    v.vx=C.severe+20;v.vy=v.w=0;
    impulseStatic(v,x,y,-1,0);
    if(seen!==1 || !NHIP.news.some(q=>q.x===x))throw Error('Không nhận va chạm');
    worldNews(NHIP.news[0].text,x,y);
    if(NHIP.news.filter(q=>q.x===x).length!==1)throw Error('Tin trùng');
    for(let k=0;k<C.limit+5;k++)worldNews('Tin thử '+k,x+k,y);
    if(NHIP.news.length!==C.limit)throw Error('Không chặn tin tràn');
    PH.tab='city';phRender();
    if(!$('phList').textContent.includes('Tin thử'))throw Error('Thiếu tin điện thoại');
    const tier=[0,600,1700,4100].map(d=>worldTier(P.x+d,P.y));
    if(tier.join()!= '0,1,2,3'||G.stars!==before)throw Error('Sai khoảng cách hoặc truy nã');
    const save=JSON.parse(JSON.stringify(saveData()));
    worldRestore(save.city);
    if(NHIP.news.length)throw Error('Còn tin của lượt cũ');
    return {seen,tier};
  },
  people:()=>(()=>{
    const people=NHIP.systems.get('people'), C=GAME_CONFIG.residents;
    const V=NV.stands.find(v=>v.nv==='xeom' && v.residents && !v.live);
    if (!V || CUDAN.byID.size!==CUDAN.list.length) throw Error('Thiếu hồ sơ cư dân hoặc trùng mã');
    Object.assign(P,{x:V.x,y:V.y,car:null});
    G.clock=G.clockLock=9*60; V.live=true; nvStaff(V);
    const p=V.peds.find(q=>q.resident?.role==='driver'), mate=V.peds.find(q=>q!==p);
    if (!p || !mate?.resident || !p.name) throw Error('Thiếu đôi bạn xe ôm');
    const r=p.resident, friend=mate.resident, start=[p.x,p.y];
    NHIP.rain=true;
    for (let n=0;n<60;n++) clJob(p,1/30);
    if (!p.job.shelter || dist(p.x,p.y,...start)<3) throw Error('Tài xế không trú mưa');
    NHIP.rain=false;
    for (let n=0;n<60;n++) clJob(p,1/30);
    if (p.job.shelter || dist(p.x,p.y,...start)>1.5) throw Error('Không quay về đón khách');
    G.clock=C.lunch*60; p.job.t=0; clJob(p,1/30);
    if (p.act!=='drink') throw Error('Không nghỉ trưa');
    residentFriendly(V);
    if (r.trust<=0) throw Error('Không nhớ đã trò chuyện');
    const stars=G.stars;
    worldEmit('assault',p.x,p.y,{source:P,target:p,power:10});
    if (r.hurt!==1 || friend.saw!==1 || mate.act!=='cower' || stars!==G.stars) throw Error('Sai phản ứng đồng nghiệp');
    const save=JSON.parse(JSON.stringify(saveData()));
    const name=p.name;
    clDismiss(V); people.reset(); people.restore(save.city.people);
    V.live=true;nvStaff(V);
    const q=V.peds.find(a=>a.resident===r);
    if (q?.name!==name || r.trust>=0 || !friend.saw) throw Error('Mất trí nhớ sau khi nạp lại');
    const L=document.createElement('div'); people.book(L);
    if (!L.textContent.includes(name)) throw Error('Thiếu liên hệ');
    clDismiss(V);people.reset();NHIP.rain=null;
    return {residents:CUDAN.list.length,name,friend:friend.name};
  })(),
  response:()=>(()=>{
    const expect=(ok,msg)=>{if(!ok)throw Error(msg);};
    const C=RESCUE_CFG,stars=G.stars,oldLast=P.lastCar;
    const {x,y}=nodes.find(n=>n.x>=CELL*2 && n.x<=CELL*10 && n.y>=CELL*2 && n.y<=CELL*6 &&
      n.nb.length===4 && !anyVehicleNear(n.x,n.y,160) && !solidAt(n.x,n.y));
    Object.assign(P,{x,y,car:null});
    const a=makeVehicle('sedan',x,y,0,{role:'traffic',driver:'ai'});
    const b=makeVehicle('sedan',x+25,y,0,{role:'traffic',driver:'ai'});
    const crash=()=>worldEmit('impact',x,y,{source:a,target:b,power:GAME_CONFIG.world.severe});
    b.role='police'; crash(); b.role='traffic'; b.mission=true; crash(); b.mission=false;
    expect(!RESCUE.length,'Nhận nhầm xe công vụ');
    const patient=spawnPedFree(x,y);
    Object.assign(patient,{state:'down',downT:C.wait});
    worldEmit('impact',x,y,{source:a,target:patient,power:120,ped:true});
    crash();
    expect(RESCUE.length===1,'Gọi trùng cứu hộ');
    const follower={x:x-90,y,a:0,role:'traffic',ai:{mode:'traffic',cruise:145,k:1}};
    expect(rescueTraffic(follower,145,0)<=C.slow,'Xe không chậm lại');
    follower.role='police';
    expect(rescueTraffic(follower,145,0)===145,'Can thiệp xe công vụ');
    rescueTick(C.call);
    const s=RESCUE[0],v=s?.v;
    expect(v?.amb && v.siren && v.ai.kind==='goto' && vehicles.includes(v),'Không điều được xe cứu thương');
    // Đặt xe tại một điểm dừng trống ngay gần hiện trường và cho nhân viên đi bộ.
    Object.assign(v,{x:x-64,y,a:0,speed:0});
    rescueTick(0.25);
    expect(s.crew?.rescue===s && !v.siren,'Không xuống xe');
    for(let k=0;k<480 && RESCUE.length;k++){
      pedUpdate(s.crew,1/30);
      if(k%6===5)rescueTick(0.2);
    }
    expect(patient.downT<=0.25 && s.board && !RESCUE.length && !v.keep,'Chưa sơ cứu và lên xe');
    crash();
    expect(RESCUE.length===1,'Không có vụ mới');
    Object.assign(a,{wreck:true,driver:null});Object.assign(b,{wreck:true,driver:null});
    P.lastCar=b; P.x=x+GAME_CONFIG.world.distances[2]+100;
    rescueTick(C.remote);
    expect(!RESCUE.length && !vehicles.includes(a) && vehicles.includes(b) && G.stars===stars,'Dọn nhầm xe hoặc thay đổi truy nã');
    P.lastCar=oldLast;
    for(const car of [v,b])if(vehicles.includes(car))removeVehicle(vehicles.indexOf(car));
    if(peds.includes(patient))peds.splice(peds.indexOf(patient),1);
    return {ambulance:v.model,board:s.board,cleared:!RESCUE.length};
  })(),
  car:()=>(()=>{
  const expect=(p,t)=>{if(!p)throw Error(t);};
  const C=GAME_CONFIG.wheels, wet=G.wet, assistMode=DRIVE.pick, stars=G.stars;
  const car=(type='sedan')=>({type,model:type,d:carDef(type,type),x:CELL,y:CELL,
    a:0,vx:240,vy:0,w:0,speed:240,vf:240,steer:0,hb:false,throttle:-1,spinT:0,driver:'player'});
  const stop=(v,rain)=>{
    G.wet=rain;
    for(let i=0;i<240 && v.vf>8;i++) playerVehStep(v,1/120);
    return v.x-CELL;
  };
  const dry=stop(car(),0), rain=stop(car(),1), heavy=stop(car('bus'),1);
  expect(heavy>rain && rain>dry,'Quãng phanh không thay đổi theo tải và đường ướt');
  const v=makeVehicle('sedan',P.x+600,P.y,0,{model:'sedan'});
  v.vx=C.onset+C.crush;
  impulseStatic(v,v.x+v.d.L/3,v.y-v.d.W/2,-1,0);
  expect(v.tyreWear && v.tyreWear.join()==='1,0,0,0','Sai bánh bị tông');
  const saved=garageClean(JSON.parse(JSON.stringify(garageSpec(v))));
  const w=car();w.tyreWear=saved.tyreWear;
  const flat=stop(w,1);
  expect(flat>rain && w.y<CELL,'Lốp trước trái hỏng phải kéo xe sang trái');
  const m=m34(new Float32Array(12),10,3,-5,0,0,0,1);
  tyrePose(w,m);
  expect(m[7]<3 && Math.abs(m[7]-m[5]*3)<1e-5,'Bánh xẹp lệch mặt đường');
  repairParts(v);
  expect(!v.tyreWear && saved.tyreWear[0]===1 && !tyreCopy([1,2,3]),'Lỗi sửa xe hoặc khôi phục lốp');
  const other=car();other.mission=true;
  tyreImpact(other,null,{x:other.x+20,y:other.y+7,power:400});
  expect(!other.tyreWear && G.stars===stars,'Tác động tới nhiệm vụ hay truy nã');
  const moto=car('moto');moto.surf=SURF.road;moto.steer=1;moto.hb=true;
  const prev=P.car;P.car=moto;
  try{
    DRIVE.pick='mid';tyreSkid(moto,0.13,true,0);
    expect(!moto.skidHold,'Trượt ngoài chế độ thực tế');
    DRIVE.pick='real';tyreSkid(moto,C.skidTime/2,true,0);
    expect(moto.skidHold>0 && !moto.fallen,'Ngã khi vừa bóp phanh');
    moto.steer=0;tyreSkid(moto,0.01,true,0);
    expect(moto.skidHold===0,'Nhả lái chưa hủy trượt');
  } finally {
    P.car=prev;DRIVE.pick=assistMode;G.wet=wet;
    removeVehicle(vehicles.indexOf(v));
  }
  return {dry,rain,heavy,flat};
})(),
  team:()=>(()=>{
    const C=GAME_CONFIG.streetTeam, team=NHIP.systems.get('team'), stars=G.stars;
    const pos=[P.x,P.y], aim={...AIMPT}, weapon=P.weapon, old=VO.mv, prev=P.aim;
    const base=mates.length, x=1745,y=2199;
    try {
      Object.assign(P,{x,y,weapon:'pistol',aim:0,car:null});
      const e=makeAlly('gang',x+16,y,gangLook(GANG_DEFS[0]),{a:Math.PI,tgt:P,state:'fight'});
      const h={kind:'ally',ent:e,x:e.x,y};
      AIMPT.ent=e; AIMPT.yr=3;
      applyHit(h,4,1,0,'player');
      if (!(streetStride(e)<1) || streetSpread(e)!==0) throw Error('Sai chấn thương chân');
      AIMPT.yr=11;
      applyHit(h,4,1,0,'player');
      if (streetSpread(e)!==0) throw Error('Đạn giữa ngực bị nhận là trúng tay');
      h.y+=2.4;
      applyHit(h,4,1,0,'player');
      if (!(streetSpread(e)>0)) throw Error('Không giảm kiểm soát súng');
      e.limpUntil=e.armUntil=G.t; e.fpT=e.swingT=0;
      if (streetStride(e)!==1 || streetSpread(e)!==0) throw Error('Không hồi sức');
      P.weapon='fist';VO.mv={k:'cross',M:VO_MV.cross,t:0,hit:false};
      if (!streetGuard(e,16,Math.PI,1/60) || !(e.voG>G.t)) throw Error('Không đỡ liên hoàn');
      e.fireCD=1; streetReply(e);
      if (e.fireCD>C.reply || e.voN<=e.voG) throw Error('Thiếu khoảng nghỉ phản đòn');
      const a=makeAlly('mate',x+70,y,e.look,{state:'follow'}),b=makeAlly('mate',x+85,y,e.look,{state:'follow'});
      mates.push(a,b);
      if (!streetYieldShot(b,e,-1,0) || !(b.dodgeT>0)) throw Error('Bắn khi đồng đội chắn giữa');
      a.state='down';a.downT=10;a.hp=0;
      team.tick();
      if (!streetHelp(b,0.1) || !(a.downT<10) || a.hp!==0) throw Error('Không đỡ dậy đúng quy trình');
      b.state='fight';b.tgt=e;
      if (streetHelp(b,0.1)) throw Error('Cố sơ cứu khi đang giao tranh');
      if (G.stars!==stars) throw Error('Thay đổi truy nã');
      return {leg:true,arm:true,reply:true,aid:a.downT};
    } finally {
      mates.splice(base); team.reset();[P.x,P.y]=pos;P.weapon=weapon;P.aim=prev;VO.mv=old;Object.assign(AIMPT,aim);
    }
  })(),
  market:()=>(()=>{
    const S=SO_HANG, sys=NHIP.systems.get('market'), H=TRO.H, B=BIZ[0];
    if (!H || !B || !marketFree()) throw Error('Không có nguồn hàng hoặc nơi bán');
    const prev={x:P.x,y:P.y,money:G.money,h:G.clock,rain:NHIP.rain,stars:G.stars};
    const before=B.cash, old=B.own, oldFight=TURF.fight;
    G.money=0;G.clock=9*60;NHIP.rain=false;
    const cost=marketCost(), off=marketOffer(B).quote;
    if (marketOrder(cost)) throw Error('Đặt khi thiếu tiền');
    G.money=cost;G.clock=12*60;
    if (marketOffer(B).quote<=off || marketOrder(cost)) throw Error('Giá cũ còn hiệu lực');
    G.clock=9*60;
    const L=document.createElement('div');
    marketScreen(L);L.children[1].click();
    if (G.money!==cost || !L.textContent.includes('Xác nhận trả')) throw Error('Trừ tiền trước xác nhận');
    L.children[1].click();
    if (G.money!==0 || !S.order || marketOrder(cost)) throw Error('Đơn thiếu hoặc trùng');
    const e={power:GAME_CONFIG.world.severe};
    worldEmit('impact',H.x,H.y,e);worldEmit('impact',H.x,H.y,e);
    if (S.order.left!==MARKET.delivery+MARKET.disruption) throw Error('Sai thời gian chờ');
    const save=JSON.parse(JSON.stringify(saveData().city.market));
    sys.reset();sys.restore(save);
    P.x=H.x+100;P.y=H.y;
    marketTick(S.order.left-MARKET.arrival);
    const courier=!!S.courier;
    marketTick(MARKET.arrival);
    if (S.order.left || S.order.carried || S.courier) throw Error('Sai giao hàng tại nhà');
    [P.x,P.y]=H.gate;marketTick(0.25);
    if (!S.order.carried || marketSell(B,off)) throw Error('Nhận hàng hoặc bán từ xa');
    P.x=B.x;P.y=B.y;
    const snapshot=()=>({st:0,s:JSON.parse(JSON.stringify(saveData()))});
    const carrying=snapshot();
    const z=marketZone(B);
    TURF.fight={z};const blocked=!marketSell(B,off);TURF.fight=oldFight;
    if (!blocked || !marketSell(B,off) || marketSell(B,off)) throw Error('Bán lúc đánh nhau hoặc bán hai lần');
    if (G.money!==off || S.earned!==off || S.spent!==cost || S.stock[0]!==MARKET.carton) throw Error('Sai sổ hàng');
    const sold=snapshot();
    carrying.s.city.people=[['a',1,0,0,0]];sold.s.city.people=[['b',4,-1,1,0]];
    for(const merged of [xfMerge(carrying,sold),xfMerge(sold,carrying)]) {
      const data=merged.s.city;
      if(data.market.order || data.market.earned!==off || data.market.stock[0]!==MARKET.carton) throw Error('Bán trùng khi gộp hai máy');
      if(data.people.length!==2 || data.people.find(r=>r[0]==='a')[1]!==1) throw Error('Nhầm người khi gộp');
    }
    marketTick(MARKET.interval);
    if (S.stock[0]>=MARKET.carton || B.own!==old || B.cash!==before || G.stars!==prev.stars) throw Error('Sai tồn kho hoặc tác động ngoài ý muốn');
    sys.reset();sys.restore(null);
    G.money=prev.money;G.clock=prev.h;P.x=prev.x;P.y=prev.y;NHIP.rain=prev.rain;
    return {cost,sale:off,courier};
  })(),
};
async function cityTests(page) {
  for(const [name,test] of Object.entries(cases)) {
    await page.evaluate(()=>{
      if(ZG.on)zevEnd('quit');
      startGame(true);
      WEATHER.lock='clear';G.rain=G.cloud=G.wet=0;
    });
    const result=await page.evaluate(test);
    assert.deepEqual(await page.evaluate(()=>[gl.getError(),ERRS.n]),[0,0]);
    console.log('PASS',name,JSON.stringify(result));
  }
}
module.exports=cityTests;
if(require.main===module)(async()=>{
  const g=await require('./lib').openGame({simulationOnly:true});
  try{await cityTests(g.page);assert.deepEqual(g.errors,[]);}
  finally{await g.browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
