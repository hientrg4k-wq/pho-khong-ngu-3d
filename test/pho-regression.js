// Chromium, main game. Use a fresh browser storage partition on every run.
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
    const page=await browser.newPage({viewport:{width:1120,height:630}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    page.setDefaultTimeout(360000);
    await page.addInitScript(()=>{
      window.NO_MODAU=true;
      let seed=17;
      Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
      localStorage.setItem('pkn-gfx','mid');
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=f=>{
        if(f.name==='loop'){window.regReady=true;return 1;}
        return raf(f);
      };
    });
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.regReady && DET.ready && RP3.ready && RP3.head.ok);
    await page.click('#playBtn');
    const begin=await page.evaluate(()=>{
      if(BEN_DEMO || $('benDrive') || !P.active) throw Error('Main title or play failed');
      window.tickGame=n=>{for(let i=0;i<n;i++){update(1/30,1/30);updateCamera(1/30);hudUpdate(1/30);}};
      return [P.x,P.y];
    });
    await page.keyboard.down('w');
    const moved=await page.evaluate(([x,y])=>{tickGame(18);return Math.hypot(P.x-x,P.y-y);},begin);
    await page.keyboard.up('w');
    console.log('walk',moved);
    assert.ok(moved>1);
    const game=await page.evaluate(()=>{
      zevStart();
      const xp=SKL.xp, z=spawnZombie(P.x+90,P.y,'walker');
      hurtZombie(z,z.hp+1,1,0,true);
      const score=ZG.score, kills=ZG.kills, gained=SKL.xp-xp;
      hurtPlayer(1e6);
      const lost=G.over==='wasted' && P.hp===0;
      tickGame(115);
      const respawn=!G.over && P.hp===PLAYER_HP && !ZG.on;
      const best=ZG.best.score;
      quitToTitle();
      return {score,kills,gained,lost,respawn,best};
    });
    console.log('game',game);
    assert.deepEqual(game,{score:10,kills:1,gained:4,lost:true,respawn:true,best:10});
    await page.click('#zomBtn');
    const restart=await page.evaluate(()=>G.state==='play' && P.active && ZG.on && ZG.kills===0 &&
      ZG.score===0 && P.hp===PLAYER_HP && ZG.best.score===10);
    assert.ok(restart,'new round has full health and retains best score');
    if(process.env.PHO_SHOTS) {
      // Inspect a different section of the road grid in a regular game.
      await page.evaluate(()=>{
        zevEnd('quit');
        storyPlace(1745,2199,-Math.PI/2);
        G.clockLock=14*60+30; WEATHER.pick='clear';
        tickGame(50);
      });
      await page.waitForFunction(()=>!EL.fade.classList.contains('on') && +getComputedStyle(EL.fade).opacity===0);
      await page.evaluate(()=>{
        render();drawMini();
        const px=new Uint8Array(4);
        gl.readPixels(CW>>1,CH>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
        if (!px[3] || BEN_IR.weight) throw Error('Expected game frame outside Bến 07');
      });
      await page.screenshot({path:path.join(process.env.PHO_SHOTS,'pho-main.png')});
    }
    assert.deepEqual(await page.evaluate(()=>[gl.getError(),ERRS.n]),[0,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS main game movement, score, XP, loss, respawn, replay and console');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
