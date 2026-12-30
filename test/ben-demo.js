// After node build.js, run node test/ben-demo.js [URL of a local build].
// Set BEN_SHOTS to an existing folder for a screenshot of each playable view.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = new URL(process.argv[2] || pathToFileURL(path.join(__dirname,'..','dist','index.html')));
url.searchParams.set('ben','1');
const shots = process.env.BEN_SHOTS;
const phone = process.env.BEN_PHONE === '1';
(async () => {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page = await browser.newPage(phone ? {
      viewport:{width:956,height:440}, screen:{width:440,height:956}, deviceScaleFactor:3,
      isMobile:true, hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
    } : {viewport:{width:1280,height:720}});
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.setDefaultTimeout(360000);
    await page.addInitScript(phone => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = fn => {
        if (fn.name === 'loop') { window.readyForTest=true; return 1; }
        return raf(fn);
      };
      let seed = 17;
      Math.random = () => (seed=seed*16807%2147483647)/2147483647;
      if (!phone) localStorage.setItem('pkn-gfx','mid');
      window.progressBefore = {'pho-khong-ngu-v1':'{"money":1234567}','pkn-story':'7',
        'pkn-slot-0':'{"money":123}','pkn-md':'1','pkn-resume':'{}','pkn-luc':'8'};
      for (const k in progressBefore) localStorage.setItem(k,progressBefore[k]);
    },phone);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.readyForTest && typeof VOX_DATA!=='undefined' && DET.ready && RP3.ready && RP3.head.ok);
    await page.evaluate(() => {
      window.advanceBen = n => {
        for (let i=0;i<n;i++) { update(1/30,1/30); updateCamera(1/30); hudUpdate(1/30); }
      };
    });
    const shot = async name => {
      if (shots) await page.screenshot({path:path.join(shots,'ben-'+name+(phone?'-mobile':'')+'.png'),scale:'css'});
    };
    const visit = async (id,name,n) => {
      const b = page.locator('#'+id);
      if (phone) await b.tap(); else await b.click();
      // CSS transitions run on the compositor's clock, separately from update().
      if (shots) await page.waitForFunction(()=>!EL.fade.classList.contains('on') && +getComputedStyle(EL.fade).opacity === 0);
      const frame = await page.evaluate(({n,draw}) => {
        advanceBen(n);
        if (draw) {
          render(); drawMini();
          const data=new Uint8Array(4);
          gl.readPixels(CW>>1, CH>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
          if (!data[3]) throw Error('Empty WebGL frame');
        }
        return {state:G.state, errors:ERRS.n, gl:gl.getError(), mode:BEN_DEMO, phone:PHONE_HI,
          clock:G.clock, rain:G.rain, pos:[P.x,P.y], crew:BEN_CREWS[0].peds.map(p=>p.job.stage),
          enemies:mdOn() ? mdLeft(G.mission) : 0, ammo:P.ammo.pistol, shells:P.ammo.shotgun,
          light:BEN_IR.weight, car:!!P.lastCar && canEnter(P.lastCar)};
      },{n,draw:!!shots});
      console.log(name,frame);
      assert.ok(frame.mode && frame.phone===phone && frame.state==='play');
      assert.equal(frame.errors+frame.gl,0);
      assert.ok(frame.ammo>0 && frame.shells>0);
      await shot(name);
      return frame;
    };
    await shot('title');
    const walk = await visit('playBtn','walk',90);
    assert.ok(walk.car && walk.crew.length>=2 && !walk.rain && !walk.enemies);
    const coffee = await page.evaluate(() => {
      storyPlace(2971,3683,0);
      for (let i=0;i<450 && benCounterStatus();i++) advanceBen(1);
      const before = G.money, cost = skPrice(15000);
      const hint = clHint(); teamAction();
      if (G.state!=='choice') return {hint,state:G.state};
      const title = $('choiceT').textContent;
      $('choiceList').firstChild.click();
      return {hint,title,expected:cost,paid:before-G.money,drinks:CLP.coffees};
    });
    console.log('order',coffee);
    assert.equal(coffee.title,'CÀ PHÊ BẾN 07');
    assert.equal(coffee.paid,coffee.expected);
    assert.ok(coffee.drinks>0);
    const drove = await page.evaluate(() => {
      const v=P.lastCar;
      // Stand between the hatch and a longer sedan, just closer to the hatch.
      storyPlace(v.x+14,v.y,Math.PI);
      const near=nearestEnterable();
      tryAction(); advanceBen(140);
      const result = {entered:P.car===v, near:near?.type, type:P.car?.type, target:v.type, board:!!P.board};
      BEN_CREWS[0].coolT = 45; BEN_CREWS[0].alarm = G.t+10;
      quitToTitle(); return result;
    });
    console.log('car',drove);
    const rain = await visit('benRain','rain',105);
    assert.ok(rain.rain>0.7 && rain.clock>19*60 && rain.crew.length>=2);
    await page.evaluate(() => quitToTitle());
    const fight = await visit('benFight','fight',34);
    assert.equal(fight.enemies,3);
    assert.ok(drove.entered,'get in the car and return to title');
    assert.ok(await page.evaluate(() => {
      save(); storySave();
      return !slotWrite(0) && !loadSave() && !slotRead(0) && Object.entries(progressBefore)
        .every(([k,v])=>localStorage.getItem(k)===v);
    }),'progress and manual slots remain intact');
    assert.deepEqual(errors,[]);
    console.log('PASS Bến 07 tour, counter, car, rain, encounter and save isolation');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
