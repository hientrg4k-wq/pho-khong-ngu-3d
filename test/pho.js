// Playwright smoke test for touch, streamed blocks and reflections. Runs against
// the release build with its actual renderer, at deterministic game timestamps.
const { chromium } = require('playwright');
const { PAGE } = require('./lib');
const assert = require('node:assert/strict');
const phone = process.argv.includes('--phone');
const out = require('node:path').join(__dirname,'out');
(async()=>{
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page = await browser.newPage(phone ? {
      viewport:{width:956,height:440},screen:{width:440,height:956},
      deviceScaleFactor:3, isMobile:true, hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
    } : {viewport:{width:900,height:506}});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.stack); errors.push(e.message)});
    page.on('console',m=>{if(m.type()==='error' && !/Failed to load resource/.test(m.text())) { console.error(m.text().slice(0,1200)); errors.push(m.text().slice(0,120)); }});
    page.setDefaultTimeout(180000);
    await page.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=f=>{ if(f.name==='loop'){window.testFrame=f;return 1} return raf(f) };
      let seed=127;
      Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
    });
    await page.goto(process.env.GAME_URL || PAGE,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof R3!=='undefined' && (window.testFrame || R3.error || !GL_OK));
    const boot = await page.evaluate(()=>[R3.ready,String(R3.error),PHONE_HI,GFX.level,CW,CH,CH3.list.length]);
    console.log('boot',boot); assert.ok(boot[0]); assert.equal(boot[2],phone);
    if(phone){ assert.equal(boot[3],'mid'); assert.ok(boot[4]*boot[5]<=970000); }
    await page.waitForFunction(()=>DET.ready && typeof VOX_DATA!=='undefined');
    if (phone) await page.locator('#playBtn').tap();
    else await page.locator('#playBtn').click();
    const shot=async(name,ticks,wet=false)=>{
      const status=await page.evaluate(({ticks,wet})=>{
        for(let i=0;i<ticks;i++){update(1/30,1/30);updateCamera(1/30);hudUpdate(1/30)}
        if(wet){G.clock=G.clockLock=21*60; G.rain=0.68; G.wet=1; G.cloud=0.85;}
        render();drawMini();
        const px=new Uint8Array(4);gl.readPixels(CW>>1,CH>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
        return {level:gfx().name,gl:gl.getError(),active:CITY_CACHE.live.size,total:CH3.list.length,ao:FX.shaded,ms:POST.ms,api:CITY_ENV.api,err:CITY_ENV.error,pixel:Array.from(px),state:G.state};
      },{ticks,wet});
      console.log(name,status);
      assert.equal(status.gl,0); assert.ok(status.active>0 && status.active<status.total);
      assert.ok(status.pixel.slice(0,3).some(v=>v>0));
      if(phone) { assert.equal(status.ms,0); assert.ok(status.ao); }
      await page.screenshot({path:out+'/'+name+'.png',scale:'css'});
    };
    if(!phone) await page.evaluate(()=>{GFX.pick='ultra';gfxApply();resize();cityEnvTick()});
    await shot(phone?'iphone-intro':'ultra-intro',355);
    if(!phone){
      await page.waitForFunction(()=>{cityEnvTick();return !!CITY_ENV.probe||CITY_ENV.failed});
      assert.ok(await page.evaluate(()=>!!CITY_ENV.probe));
    }
    await page.evaluate(()=>{if(CUT.on)cutEnd()});
    await shot(phone?'iphone-play':'ultra-play',21);
    await shot(phone?'iphone-rain':'ultra-rain',4,true);
    if (phone) {
      await page.evaluate(()=>{
        // Stage a sports car on an open road, then drive via the actual touch HUD.
        G.mission=null; mdDone(true); WEATHER.lock='clear'; G.clock=G.clockLock=9*60;
        G.rain=G.wet=G.cloud=G.fog=0;
        const s=roadSpot(P.x,P.y,200,700,'sport',false);
        P.x=s.x; P.y=s.y; CAM.yaw=s.a;
        enterCar(makeVehicle('sport',s.x,s.y,s.a,{role:'parked',sleep:true}));
        for(let i=0;i<45;i++){update(1/30,1/30);updateCamera(1/30);hudUpdate(1/30)}
      });
      const cdp=await page.context().newCDPSession(page);
      const points=await page.evaluate(()=>['bGas','sLeft'].map((id,i)=>{
        const r=document.getElementById(id).getBoundingClientRect();
        return {x:r.x+r.width/2,y:r.y+r.height/2,id:i+1};
      }));
      for (const p of points) assert.ok(p.x>0 && p.y>0 && p.x<956 && p.y<440,JSON.stringify(points));
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      await touch('touchStart',points.slice(0,1));
      assert.ok(await page.evaluate(()=>IN.gas && !!P.car));
      await shot('iphone-drive',22);
      assert.ok(await page.evaluate(()=>{
        const pad=document.getElementById('steer').getBoundingClientRect();
        return SPEEDO.cx-SPEEDO.R>pad.right && SPEEDO.cx+SPEEDO.R<VW*0.44 && SPEEDO.cy+SPEEDO.R<VH-20;
      }));
      await touch('touchStart',points);
      assert.ok(await page.evaluate(()=>IN.gas && IN.steerL && P.car.speed>0));
      await touch('touchEnd',[]);
      assert.ok(await page.evaluate(()=>!IN.gas && !IN.steerL));
      await page.evaluate(()=>{CAM.mode=3});
      await shot('iphone-cockpit',5);
    }
    const cache=await page.evaluate(()=>{
      const start=CITY_CACHE.evicted;
      const c=[...CITY_CACHE.live][0];
      const eye=R3.eye, frame=R3.frame;
      R3.eye=[1e6,22,1e6]; R3.frame=Math.ceil((frame+150)/30)*30;
      cityTrim(); R3.eye=eye; R3.frame=frame; cityUse(c);
      return [CITY_CACHE.evicted>start,CITY_CACHE.live.has(c),gl.getError()];
    });
    assert.deepEqual(cache,[true,true,0]); assert.deepEqual(errors,[]);
    console.log('PASS', phone?'phone':'desktop');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
