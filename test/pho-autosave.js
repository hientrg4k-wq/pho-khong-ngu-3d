// node test/pho-autosave.js [URL] after node build.js. Fresh Chromium profile,
// iPhone-sized touch viewport. GPU loss is simulated, not an iOS process kill.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(path.join(__dirname,'..','dist','index.html')));
url.searchParams.delete('ben');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page=await browser.newPage({
      viewport:{width:956,height:440},screen:{width:440,height:956},deviceScaleFactor:3,
      isMobile:true,hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
    });
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    page.setDefaultTimeout(360000);
    await page.addInitScript(()=>{
      window.NO_MODAU=true;
      let seed=17;
      Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
      // Only seed the first boot. The game's GPU recovery must choose the next level.
      if(!localStorage.getItem('pkn-gfx')) localStorage.setItem('pkn-gfx','mid');
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>{
        if(fn.name==='loop'){window.testReady=true;return 1;}
        return raf(fn);
      };
    });
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.testReady && DET.ready && RP3.ready && RP3.head.ok);
    await page.locator('#playBtn').tap();
    const checks=await page.evaluate(()=>{
      if(BEN_DEMO || !PHONE_HI || !P.active || G.state!=='play') throw Error('Expected active mobile game');
      if(!slotWrite(1)) throw Error('Manual save not written');
      const slot=localStorage.getItem(SLOT_KEY+1);
      // Disable incidental tutorial completion saves during the timed trial.
      G.tut=3;
      storyPlace(1745,2199,-Math.PI/2);
      G.money+=123;
      const check=event=>{
        const s=loadSave();
        if(s?.money!==G.money || !s.pos || Math.hypot(s.pos.x-P.x,s.pos.y-P.y)>1)
          throw Error(event+' missed checkpoint '+JSON.stringify({saved:s?.money,pos:s?.pos,money:G.money,x:P.x,y:P.y}));
        if(localStorage.getItem(SLOT_KEY+1)!==slot) throw Error(event+' changed manual slot');
      };
      for(let i=0;i<(GAME_CONFIG.autoSave.interval+1)*30;i++){
        update(1/30,1/30); updateCamera(1/30); hudUpdate(1/30);
      }
      check('timer');
      G.money++; window.dispatchEvent(new PageTransitionEvent('pagehide')); check('pagehide');
      G.money++; openPause(); check('pause'); closePause();
      G.money++;
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
      try {document.dispatchEvent(new Event('visibilitychange')); check('hidden');}
      finally {
        delete document.hidden; delete document.visibilityState;
        document.dispatchEvent(new Event('visibilitychange'));
      }
      closePause();
      render();
      const post=!!POST.tex;
      GFX.pick='low'; gfxApply(); postBegin();
      const freed=!POST.tex && !POST.active;
      GFX.pick='mid'; gfxApply();
      return {interval:GAME_CONFIG.autoSave.interval,post,freed,map:MAPS,signs:!SIGN3.c,gl:gl.getError(),errors:ERRS.n};
    });
    console.log('phone checkpoints and graphics',checks);
    assert.deepEqual(checks,{interval:8,post:true,freed:true,map:0.08,signs:true,gl:0,errors:0});
    // Trigger a new save between timer ticks and let the game perform its own reload.
    const [expected]=await Promise.all([page.evaluate(()=>{
      const loss=gl.getExtension('WEBGL_lose_context');
      if(!loss || G.state!=='play' || GFX.level!=='mid') throw Error('Cannot simulate context loss');
      G.money+=7;
      const snapshot={x:P.x,y:P.y,money:G.money,slot:localStorage.getItem(SLOT_KEY+1)};
      loss.loseContext();
      return snapshot;
    }),page.waitForEvent('framenavigated',frame=>frame===page.mainFrame())]);
    await page.waitForFunction(()=>window.testReady && R3.ready);
    const restored=await page.evaluate(()=>({
      x:P.x,y:P.y,money:G.money,slot:localStorage.getItem(SLOT_KEY+1),
      resumed:!!GPU_LOST.resumed && G.state==='play' && P.active,
      level:GFX.level,gl:gl.getError(),errors:ERRS.n
    }));
    assert.ok(restored.slot===expected.slot,'manual slot changed on reload');
    assert.deepEqual(restored,{...expected,resumed:true,level:'low',gl:0,errors:0});
    assert.deepEqual(errors,[]);
    console.log('PASS phone timer, pause, pagehide, hidden, manual slot, GPU loss/reload and console');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
