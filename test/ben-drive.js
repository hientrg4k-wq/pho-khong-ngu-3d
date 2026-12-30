// node test/ben-drive.js [URL] after node build.js. Set BEN_PHONE=1 for touch,
// BEN_SHOTS to an existing folder for PNGs, BEN_VIEWS=1 for two extra renders.
// BEN_FAST=1 skips only the asynchronous wait for the local reflection atlas.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = new URL(process.argv[2] || pathToFileURL(path.join(__dirname,'..','dist','index.html')));
url.searchParams.set('ben','1');
const shots = process.env.BEN_SHOTS, phone = process.env.BEN_PHONE==='1', views = process.env.BEN_VIEWS==='1';
(async()=>{
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page = await browser.newPage(phone ? {
      viewport:{width:956,height:440}, screen:{width:440,height:956}, deviceScaleFactor:3,
      isMobile:true, hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
    } : {viewport:{width:1280,height:720}});
    const errors = [];
    page.on('pageerror', e=>{ errors.push(e.message); console.error(e.message); });
    page.on('console', m=>{ if (m.type()==='error') { errors.push(m.text()); console.error(m.text()); } });
    page.setDefaultTimeout(360000);
    await page.addInitScript(phone=>{
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = fn=>{
        if (fn.name==='loop') { window.readyForTest=true; return 1; }
        return raf(fn);
      };
      let seed=17;
      Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
      if (!phone) localStorage.setItem('pkn-gfx','mid');
    },phone);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.readyForTest && typeof VOX_DATA!=='undefined' && DET.ready && RP3.ready && RP3.head.ok);
    await page.evaluate(()=>{
      window.stepDrive = n=>{
        for (let i=0;i<n;i++) { update(1/30,1/30); updateCamera(1/30); hudUpdate(1/30); }
      };
    });
    const choose = async id=>{
      const b=page.locator('#'+id);
      if (phone) await b.tap(); else await b.click();
      await page.waitForFunction(()=>!EL.fade.classList.contains('on') && +getComputedStyle(EL.fade).opacity===0);
    };
    const drive = async ()=>{
      await choose('benDrive');
      await page.waitForFunction(()=>XE.M.sedan_lux?.ok);
      if (process.env.BEN_FAST!=='1') await page.waitForFunction(()=>!!BEN_IR.photo);
      const info = await page.evaluate(()=>{
        stepDrive(32);
        const clock=EL.clock.getBoundingClientRect(), speed=EL.speed.getBoundingClientRect();
        const overlap=[...document.querySelectorAll('#tr button')].filter(b=>{
          const a=b.getBoundingClientRect();
          return a.width>0 && a.left<clock.right && a.right>clock.left && a.top<clock.bottom && a.bottom>clock.top;
        }).map(b=>b.id);
        return {phone:PHONE_HI, state:G.state, mode:BEN_DEMO, model:P.car?.model, driver:P.car?.driver,
          cars:vehicles.filter(v=>v.benSedan).length, clock:G.clock, mission:!!(G.mission || STORY.live || STORY.cars.length),
          visible:clock.width>0 && speed.width>0 && speed.height>0 && speed.bottom<=innerHeight &&
            getComputedStyle(EL.speed).visibility==='visible' && EL.speed.textContent.includes('KM/H'),
          residue:HURT.splats.length+HURT.dirs.length, overlap, orbit:!!P.car?.benOrbit, look:CAM.look, x:P.car?.x};
      });
      console.log('drive',info);
      assert.ok(info.mode && info.phone===phone && info.state==='play' && info.orbit);
      assert.equal(info.model,'sedan_lux'); assert.equal(info.driver,'player');
      assert.equal(info.cars,1); assert.equal(info.mission,false); assert.equal(info.clock,15*60+40);
      assert.equal(info.residue,0); assert.ok(info.visible); assert.deepEqual(info.overlap,[]);
      return info;
    };
    const frame = async name=>{
      const report=await page.evaluate(()=>{
        render(); drawMini();
        const px=new Uint8Array(4);
        gl.readPixels(CW>>1, CH>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
        return {eye:CAM.eye,look:CAM.look,alpha:px[3],gl:gl.getError(),errors:ERRS.n,quality:GFX.level,
          photo:!!BEN_IR.photo};
      });
      console.log(name,report);
      assert.ok(report.alpha>0); assert.equal(report.gl+report.errors,0);
      if (shots) await page.screenshot({path:path.join(shots,'ben-drive-'+name+(phone?'-mobile':'')+'.png'),scale:'css'});
    };

    await choose('benFight');
    assert.equal(await page.evaluate(()=>{stepDrive(34);return mdOn() && mdLeft(G.mission);}),3);
    await page.evaluate(()=>quitToTitle());
    const first=await drive();
    await frame('front');
    const side = await page.evaluate(()=>{stepDrive(128); return {look:CAM.look,orbit:!!P.car?.benOrbit};});
    assert.ok(side.orbit && side.look<first.look-0.2,'orbit follows a stationary car');
    if (views) await frame('side');
    if (phone) {
      const gas=await page.locator('#bGas').boundingBox();
      assert.ok(gas && gas.width>0);
      await page.mouse.move(gas.x+gas.width/2,gas.y+gas.height/2);
      await page.mouse.down();
    } else await page.keyboard.down('w');
    const moving = await page.evaluate(()=>{
      stepDrive(42);
      return {x:P.car?.x,speed:P.car?.speed,orbit:!!P.car?.benOrbit,look:CAM.look};
    });
    if (phone) await page.mouse.up(); else await page.keyboard.up('w');
    console.log('accelerate',moving);
    assert.ok(moving.x<first.x-1 && moving.speed>0 && !moving.orbit && Math.abs(moving.look)<0.2);
    if (views) await frame('rear');
    await page.evaluate(()=>quitToTitle());
    await drive();
    const board=await page.evaluate(()=>{
      const v=P.car;
      tryAction(); stepDrive(85);
      const left=!P.car && !P.alight && !v.benOrbit && !EL.hud.classList.contains('quay');
      tryAction(); stepDrive(140);
      const entered=P.car===v && !P.board && !v.benOrbit;
      quitToTitle();
      return {left,entered,title:G.state==='title',buttons:document.querySelectorAll('#benDrive').length,
        gl:gl.getError(),errors:ERRS.n};
    });
    console.log('reboard',board);
    assert.ok(board.left && board.entered && board.title && board.buttons===1);
    assert.equal(board.gl+board.errors,0);
    assert.deepEqual(errors,[]);
    console.log('PASS Bến 07 encounter cleanup, driving, orbit, HUD and reboarding');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
