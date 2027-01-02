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
