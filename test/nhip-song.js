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
