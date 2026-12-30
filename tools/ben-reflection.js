// Rebuild the small daytime car reflection atlas from four actual views of
// the static waterfront. Run after node build.js with Playwright installed.
// Usage: node tools/ben-reflection.js [URL of the local build] > /tmp/quay.webp
'use strict';
const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = new URL(process.argv[2] || pathToFileURL(path.join(__dirname,'..','dist','index.html')));
url.searchParams.set('ben','1');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const p=await browser.newPage({viewport:{width:256,height:256}});
    p.setDefaultTimeout(360000);
    p.on('pageerror',e=>console.error(e.message));
    await p.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=f=>{
        if(f.name==='loop'){window.loadedCity=true;return 1;}
        return raf(f);
      };
      let seed=17;
      Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
      localStorage.setItem('pkn-gfx','mid');
    });
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.loadedCity && DET.ready && RP3.ready);
    const result=await p.evaluate(()=>{
      benVisit('walk');
      G.clock=G.clockLock=GAME_CONFIG.quay.hour;
      cam.x=GAME_CONFIG.quay.x;cam.y=GAME_CONFIG.quay.y;CAM.eye=[cam.x,10,cam.y];
      CAM.fovY=Math.PI/2;CAM.up3=null;
      // No transient characters, vehicles or UI in the reflection.
      drawWorldDynamic=()=>{};
      const c=document.createElement('canvas');
      c.width=1024;c.height=256;
      const g=c.getContext('2d');
      for(let i=0;i<4;i++) {
        CAM.tgt=[cam.x+Math.cos(i*Math.PI/2),10,cam.y+Math.sin(i*Math.PI/2)];
        render();
        if(gl.getError() || ERRS.n) throw Error('Failed to render view '+i);
        g.drawImage(gl.canvas,i*256,0,256,256);
      }
      return c.toDataURL('image/webp',.86);
    });
    if(!result.startsWith('data:image/webp;'))throw Error('Missing WebP encoder');
    process.stdout.write(Buffer.from(result.split(',')[1],'base64'));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
