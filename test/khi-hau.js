// Khí hậu tự động, hướng lan và các khóa của nhiệm vụ trên bản build thật.
const {openGame,checker}=require('./lib');
(async()=>{
  const t=checker('khi-hau'),{page,browser,errors}=await openGame({simulationOnly:true});
  try {
    const r=await page.evaluate(()=>{
      const C=GAME_CONFIG.climate, base=JSON.stringify(WX), fields=['rain','cloud','fog','wind'];
      const at=(x,y,s)=>mienWeather(x,y,s,WX.rain);
      let offset=0,lo=1,hi=0,step=0,coldStep=0,snowStep=0,valid=true;
      for(let s=0;s<=300;s++){
        const x=3000,y=2000,sec=23,d=C.speed*sec;
        const a=at(x,y,s),b=at(x+d,y+C.drift*d,s+sec);
        lo=Math.min(lo,a.rain);hi=Math.max(hi,a.rain);
        offset=Math.max(offset,Math.abs(a.rain-b.rain));
      }
      const mean=(x,y)=>{
        const out={rain:0,fog:0,wind:0};
        for(let s=0;s<300;s++){
          const w=at(x,y,s);
          for(const k in out) out[k]+=w[k]/300;
        }
        return out;
      };
      // Đi từng 5 đơn vị qua đèo, đầm, rừng và cát ở hai trục bắc – nam.
      for(const x of [1610,4560,6550,9670]){
        let last=null;
        for(let y=-6200;y<=10550;y+=5){
          const w=at(x,y,141),temp=northTempAdj(x,y),snow=snowK(x,y);
          for(const k of fields){
            valid=valid && w[k]>=0 && w[k]<=1;
            if(last) step=Math.max(step,Math.abs(w[k]-last.w[k]));
          }
          if(last){
            coldStep=Math.max(coldStep,Math.abs(temp-last.temp));
            snowStep=Math.max(snowStep,Math.abs(snow-last.snow));
          }
          last={w,temp,snow};
        }
      }
      const swamp=mean(1610,-2190),desert=mean(9670,7160),shore=mean(9720,10090),city=mean(3000,2000);
      const snow=[snowK(4560,-4300),snowK(9550,-5060),snowK(3000,2000),snowK(VOLCANO.x,VOLCANO.y+VOLCANO.r+100)];
      WEATHER.lock=null;WEATHER.pick='auto';G.rainLock=null;G.skyWx=null;G.skyHard=false;SEASON.lock='ha';
      cam.x=1610;cam.y=-2190;
      const auto=mienAuto()&&weatherTarget('rain',50).fog===at(cam.x,cam.y,50).fog;
      const old=G.fog;weatherUpdate(1/60);
      const smooth=Math.abs(G.fog-old)<=C.mistRate/60+1e-9;
      const locked=kind=>!mienAuto()&&weatherKind()===kind&&weatherTarget(kind,30)===WX[kind];
      const manual=Object.keys(WX).every(k=>{WEATHER.pick=k;return locked(k);});
      WEATHER.pick='auto';WEATHER.lock='fog';const preset=locked('fog');WEATHER.lock=null;
      G.skyWx='storm';const sky=locked('storm');G.skyHard=true;WEATHER.pick='clear';const hard=locked('storm');
      G.skyWx=null;G.skyHard=false;WEATHER.pick='auto';
      const story=[0,0.45,1].every(n=>{G.rainLock=n;return !mienAuto()&&rainTarget()===n;});
      G.rainLock=null;SEASON.lock='xuan';G.wet=0;weatherUpdate(1/60);
      const spring=G.wet>=SEASONS.xuan.wet;
      // Bật hiệu ứng mây ở chân trời, sau đó chọn trời quang để kiểm tra khóa tay.
      G.cloud=0.8;G.rain=0.45;G.fog=0.25;G.clockLock=G.clock=12*60;
      P.x=cam.x;P.y=cam.y;updateCamera(1/30);render();
      const active=TV.ok && !!P_TROI.u.uRainBank;
      WEATHER.pick='clear';render();
      const bank=active && Array.from(gl.getUniform(P_TROI.p,P_TROI.u.uRainBank));
      return {offset,lo,hi,step,coldStep,snowStep,valid,swamp,desert,shore,city,snow,auto,smooth,manual,preset,sky,hard,story,spring,
        stable:JSON.stringify(WX)===base,active,bank,gl:gl.getError(),err:ERRS.n};
    });
    t.check('Cùng dải mưa tới điểm xuôi gió sau 23 giây',r.offset<1e-7&&r.hi-r.lo>0.35,[r.offset,r.lo,r.hi]);
    t.check('Mưa, mây, gió, sương, nhiệt độ và tuyết chuyển êm',r.valid&&r.step<0.06&&r.coldStep<0.45&&r.snowStep<0.05,[r.step,r.coldStep,r.snowStep]);
    t.check('Đầm ẩm, cát khô, ven biển gió mạnh',r.swamp.rain>2*r.desert.rain&&r.swamp.fog>r.city.fog+0.1&&r.shore.wind>r.city.wind+0.1,[r.swamp,r.desert,r.shore,r.city]);
    t.check('Tuyết ở hai đèo, tạnh ở phố và núi lửa',r.snow[0]>0.8&&r.snow[1]>0.8&&!r.snow[2]&&!r.snow[3],r.snow);
    t.check('Chế độ tự động và nồm xuân',r.auto&&r.smooth&&r.spring,[r.auto,r.smooth,r.spring]);
    t.check('Khóa tay, nhiệm vụ và sự kiện',r.manual&&r.preset&&r.sky&&r.hard&&r.story&&r.stable,[r.manual,r.preset,r.sky,r.hard,r.story,r.stable]);
    t.check('Dựng trời tự động và trả lại bầu trời chọn tay',r.active&&r.bank.every(n=>n===0)&&!r.gl&&!r.err,[r.active,r.bank,r.gl,r.err]);
    t.done(errors);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
