// Run against the built game. GAME_URL may point at the local Pages mirror.
// Hold two touch buttons at once, then fire and reload through the same HUD.
'use strict';
const { chromium } = require('playwright');
const { PAGE } = require('./lib');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    const page = await browser.newPage({
      viewport: {width:956, height:440}, screen: {width:440,height:956},
      deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0,350));
    });
    page.setDefaultTimeout(420000);
    await page.addInitScript(() => {
      window.NO_MODAU = true;
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = f => {
        if (f.name === 'loop') { window.testFrame = f; return 1; }
        return raf(f);
      };
      let seed = 17;
      Math.random = () => (seed = seed*16807%2147483647)/2147483647;
    });
    await page.goto(process.env.GAME_URL || PAGE, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.testFrame && DET.ready && typeof VOX_DATA !== 'undefined' && RP3.ready);
    assert.deepEqual(errors, []);
    await page.locator('#playBtn').tap();
    const device = await page.evaluate(() => {
      WEATHER.lock='clear'; SCHED.lock=true; SEASON.lock='thu';
      G.clock=G.clockLock=15*60+40; G.rain=G.wet=G.fog=0;
      G.mission=null; STORY.noLead=true;
      if(CUT.on) cutEnd();
      window.advance = n => {
        for(let i=0; i<n; i++) {update(1/60,1/60);updateCamera(1/60);}
        hudUpdate(1/60);
      };
      resetWeapons(); advance(100);
      return [PHONE_HI,IN.touch,FX.ok,RP3.on, G.state];
    });
    console.log('boot',device); assert.deepEqual(device,[true,true,true,true,'play']);
    const press = async (id, down) => {
      const button = page.locator('#'+id);
      if (down) assert.ok(await button.isVisible(), id+' must be visible');
      await button.dispatchEvent(down?'pointerdown':'pointerup', {
        pointerType:'touch',pointerId: id==='bDo'?2:3,buttons:down?1:0,bubbles:true,cancelable:true
      });
    };
    const shot = async name => {
      const info = await page.evaluate(() => {
        render(); drawMini();
        const pixel = new Uint8Array(4);
        gl.readPixels(CW>>1,CH>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return {gl:gl.getError(),ao:FX.shaded,err:ERRS.n,ms:POST.ms,weapon:P.weapon,
          grip:PM.pumpGrip.count,body:PM.pumpBody.count,mag:PM.pMag.count,shell:PM.pShell.count,
          visible:pixel.slice(0,3).some(v=>v>0)};
      });
      console.log(name, info);
      assert.equal(info.gl,0); assert.equal(info.err,0); assert.equal(info.ms,0); assert.ok(info.ao && info.visible);
      assert.deepEqual(errors,[]);
      await page.screenshot({path:path.join(__dirname,'out',name+'.png'),scale:'css'});
      return info;
    };
    await press('bDo',true);
    await page.evaluate(()=>advance(7));
    await press('bFire',true);
    const action = await page.evaluate(()=>{advance(11); return VO.mv && VO.mv.k;});
    assert.equal(action,'upper');
    await shot('iphone-upper');
    await press('bFire',false); await press('bDo',false);
    await page.evaluate(()=>{advance(36); P.weapon='pistol';P.ammo.pistol=24;advance(20);});
    await press('bFire',true);
    assert.equal(await page.evaluate(()=>{advance(11);return P.ammo.pistol;}),23);
    await press('bFire',false);
    await press('bNap',true); await press('bNap',false);
    await page.evaluate(()=>advance(33));
    assert.equal((await shot('iphone-pistol')).mag,1);
    assert.equal(await page.evaluate(()=>{advance(52);return sungMag('pistol');}),12);
    await page.evaluate(()=>{P.weapon='shotgun';P.ammo.shotgun=18;advance(30);});
    await press('bFire',true);
    const pump = await page.evaluate(()=>{
      advance(11);
      for(let i=0;i<60 && sungPump()<1.6;i++) advance(1);
      return [P.ammo.shotgun,sungPump()];
    });
    assert.equal(pump[0],17); assert.ok(pump[1]>1.5);
    await press('bFire',false);
    const grip = await shot('iphone-pump');
    assert.equal(grip.grip,1); assert.equal(grip.body,1);
    await press('bNap',true); await press('bNap',false);
    await page.evaluate(()=>advance(13));
    assert.equal((await shot('iphone-shell')).shell,1);
    assert.equal(await page.evaluate(()=>{advance(20);return sungMag('shotgun');}),6);
    console.log('PASS touch combat');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
