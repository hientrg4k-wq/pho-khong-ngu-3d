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
    const phone=process.env.PHO_PHONE==='1';
    const page=await browser.newPage(phone ? {
      viewport:{width:956,height:440},screen:{width:440,height:956},deviceScaleFactor:3,
      isMobile:true,hasTouch:true,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
    } : {viewport:{width:1120,height:630}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    page.setDefaultTimeout(360000);
    const laptop=!!process.env.PHO_LAPTOP;
    await page.addInitScript(laptop=>{
      window.NO_MODAU=true;
      let seed=17;
      Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
      localStorage.setItem('pkn-gfx',laptop?'laptop':'mid');
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=f=>{
        if(f.name==='loop'){window.regReady=true;return 1;}
        return raf(f);
      };
    },laptop);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.regReady && DET.ready && RP3.ready && RP3.head.ok);
    assert.equal(await page.evaluate(()=>GUN_AIM.mode),phone?'auto':'assist');
    if (laptop) {
      const profile=await page.evaluate(()=>{
        const before=GFX.pick;
        const names=[];
        for(let i=0;i<(LOWEND?5:6);i++) { $('pGfx').click(); names.push(GFX.pick); }
        return {before,after:GFX.pick,names,saved:localStorage.getItem('pkn-gfx'),
          high:GFX.level==='high',laptop:!!gfx().laptop,cap:gfx().pixels,actual:CW*CH};
      });
      console.log('profile',profile);
      assert.equal(profile.names.includes('laptop'),!phone);
      assert.equal(profile.laptop,!phone);
      assert.equal(profile.high,!phone);
      assert.equal(profile.before,phone?'auto':'laptop');
      assert.equal(profile.saved,profile.before);
      assert.equal(profile.after,profile.before);
      assert.ok(profile.actual<=profile.cap+2000);
      const sizes=await page.evaluate(()=>{
        const old=GFX.pick, initial=TEX.houseSize;
        GFX.pick='mid'; gfxApply(); facadeRefresh();
        const mid=TEX.houseSize;
        GFX.pick=old; gfxApply(); facadeRefresh();
        return [initial,mid,TEX.houseSize,HOUSEO.map===TEX.house];
      });
      assert.deepEqual(sizes,phone?[512,512,512,true]:[2048,1024,2048,true]);
    }
    const activate=selector=>phone?page.locator(selector).tap():page.click(selector);
    await activate('#playBtn');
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
    await activate('#playBtn');
    await page.evaluate(()=>zevStart());
    const restart=await page.evaluate(()=>G.state==='play' && P.active && ZG.on && ZG.kills===0 &&
      ZG.score===0 && P.hp===PLAYER_HP && ZG.best.score===10);
    assert.ok(restart,'new round has full health and retains best score');
    if (process.env.PHO_COMBAT) {
      // End the throwaway round before placing test subjects in the main city.
      const battle = await page.evaluate(() => {
        zevEnd('quit'); clearGangs(); G.mission = null; STORY.noLead = true;
        WEATHER.pick = WEATHER.kind = 'clear'; G.clock = G.clockLock = 15*60;
        G.cloud = G.rain = G.wet = G.fog = 0;
        storyPlace(1745,2199,0); tickGame(45);
        const x = P.x, y = P.y;
        P.weapon = 'pistol'; P.ammo.pistol = 24; P.aiming = true; P.aim = 0;
        const z = spawnZombie(x+35,y,'walker'); z.hp = 2000;
        const zones = [];
        for (const height of [16,10,3]) {
          G.t += 0.5; AIMPT.ent = z; AIMPT.yr = height;
          applyHit({kind:'zombie',ent:z,x:z.x,y:z.y},10,1,0,'player');
          zones.push(voReaction(z.look)?.zone);
        }
        const immune = CHEAT.god; CHEAT.god = true;
        VO_IMPACT.delete(P.look);
        applyHit({kind:'player',ent:P,x,y},10,-1,0,'cop');
        const protectedPlayer = !voReaction(P.look);
        CHEAT.god = immune;
        zombies.length = 0; clearGangs();
        tickGame(36);
        const crew = spawnCrew(x+16,y,GANG_DEFS[0],1);
        const e = crew.members[0];
        Object.assign(e,{x:x+16.2,y,a:Math.PI,weapon:'fist',state:'fight',hp:500,max:500,tgt:P});
        crew.hate=50;
        Object.assign(P,{weapon:'fist',a:0,aim:0,vx:0,vy:0});
        Object.assign(VO,{mv:null,step:3,last:G.t,tap:false,ctr:null,on:false});
        voPunch();
        const move = voMine().style;
        voTick(VO.mv.M.h);
        const connected = e.hp < 500 && !!voReaction(e.look);
        VO.mv.t += 0.036; G.t += 0.036;
        hudUpdate(1/60);
        CAM.eye = [x+4,12,y+30]; CAM.tgt = [x+8,9,y]; CAM.fovY = 0.91;
        EL.hud.hidden = true;
        render();
        return {zones, protectedPlayer, move, connected};
      });
      console.log('combat', battle);
      assert.deepEqual(battle, {zones:['head','body','leg'],protectedPlayer:true,move:'round',connected:true});
      await page.waitForFunction(()=>!EL.fade.classList.contains('on') && +getComputedStyle(EL.fade).opacity===0);
      await page.screenshot({path:path.join(process.env.PHO_COMBAT,'pho-combat.png')});
      await page.evaluate(()=>{EL.hud.hidden=false;});
    }
    if(process.env.NPC_SHOTS) {
      // Observe the real coffee order sequence from a fixed street-side camera.
      const shot=await page.evaluate(()=>{
        zevEnd('quit');
        WEATHER.pick=WEATHER.kind='clear'; G.clock=G.clockLock=15*60;
        G.cloud=G.rain=G.wet=G.fog=0;
        storyPlace(2899,3667,0);
        const camera=()=>{CAM.eye=[2983.2,17.6,3653.7]; CAM.tgt=[2985,13.1,3667]; CAM.fovY=1.04;};
        const cafe=BEN_CREWS[0];
        for(let i=0;i<900;i++){
          tickGame(1);
          const staff=cafe.peds.find(p=>p.job && p.job.slot===0);
          if(staff?.job.stage!=='pour') continue;
          camera(); updateLighting(); setupMatrices(); R3.frame++; R3.dt=1/30;
          QB.decN.count=QB.decA.count=QB.billN.count=QB.billA.count=QB.beam.count=0;
          drawWorldDynamic();
          if(staff.job.t<0.7) {
            EL.hud.hidden=true; // hide the HUD for a clean capture of both workers' hands
            render(); drawMini();
            return {stage:staff.job.stage,client:cafe.order?.job.stage,pitcher:PM.pPitcher.count,coffee:PM.pOpenCoffee.count,stream:PM.pCoffeeStream.count,distinct:rpOf(staff.look)!==rpOf(cafe.order.look)};
          }
        }
        throw Error('No coffee order observed');
      });
      console.log('coffee',shot);
      await page.waitForFunction(()=>!EL.fade.classList.contains('on') && +getComputedStyle(EL.fade).opacity===0);
      await page.screenshot({path:path.join(process.env.NPC_SHOTS,'npc-cafe.png')});
      await page.evaluate(()=>{EL.hud.hidden=false;});
      assert.equal(shot.client,'collect');
      assert.equal(shot.pitcher,1);
      assert.equal(shot.coffee,1);
      assert.equal(shot.stream,1);
      assert.equal(shot.distinct,true);
    }
    if(process.env.PHO_SHOTS) {
      // Two ordinary streets with perpendicular axes and different weather.
      for (const east of [false,true]) {
        await page.evaluate(east=>{
          if (!east) zevEnd('quit');
          const weather=east?'rain':'clear';
          WEATHER.pick=WEATHER.kind=weather;
          G.clock=G.clockLock=east?20*60+35:14*60+30;
          const w=WX[weather];
          G.rain=w.rain; G.cloud=w.cloud; G.fog=w.fog; G.wet=east?0.88:0;
          if (east) {
            storyPlace(EAST.x0+CELL*1.5,EAST.y0+CELL*6+15,0);
            enterCar(makeVehicle('sedan',P.x,P.y,0,{model:'sedan_lux',role:'player',color:'#526076'}),false);
          } else storyPlace(1745,2199,-Math.PI/2);
          tickGame(170);
        },east);
        await page.waitForFunction(()=>!EL.fade.classList.contains('on') && +getComputedStyle(EL.fade).opacity===0);
        if (east) {
          // The normal render loop is paused. Request the driver's mesh before
          // waiting for the texture decode, as drawWorldDynamic would do.
          await page.waitForFunction(()=>typeof XED!=='undefined');
          await page.evaluate(()=>{
            if (P.car?.model!=='sedan_lux') throw Error('Missing test driver');
            xeTick();
            if (!XE.M.sedan_lux) throw Error('Driver model was not queued');
          });
          await page.waitForFunction(()=>XE.M.sedan_lux.ok);
        }
        const frame=await page.evaluate(east=>{
          if (east) {
            CAM.userT=0; CAM.look=-0.73; CAM.pitch=0.14; CAM.yaw=P.car.a+CAM.look;
            updateCamera(1/30);
          }
          render(); drawMini();
          const row=new Uint8Array(CW*4);
          gl.readPixels(0,CH>>1,CW,1,gl.RGBA,gl.UNSIGNED_BYTE,row);
          const read=name=>gl.getUniform(P_LIT.p,P_LIT.u[name]);
          const grid=Array.from(read('uGrid')), bounds=Array.from(read('uEast'));
          return {
            scene:new Set(row).size>12,
            location:east ? P.x>EAST.x0 && P.x<EAST.x1 && !!P.car && !P.car.benSedan : P.x<SPAN && !P.car,
            roads:grid.every((v,i)=>v===[CELL,CRW,MARG,SPAN][i]) &&
              bounds.every((v,i)=>v===[EAST.x0,EAST.y0,EAST.x1,EAST.y1][i]),
            lighting:!BEN_IR.weight && !BEN_IR.reflection && read('uLocal')>=0 && read('uBen')[0]===0,
            weather:east ? read('uBen')[3]>0.5 && read('uStreetAir')===0 : read('uStreetAir')>0 && read('uBen')[3]===0
          };
        },east);
        const name=east?'pho-east':'pho-main';
        console.log(name,frame);
        assert.ok(Object.values(frame).every(Boolean),name);
        await page.screenshot({path:path.join(process.env.PHO_SHOTS,name+'.png')});
      }
    }
    if (process.env.PHO_CITY) await require('./nhip-song')(page);
    assert.deepEqual(await page.evaluate(()=>[gl.getError(),ERRS.n]),[0,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS main game movement, score, XP, loss, respawn, replay and console');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
