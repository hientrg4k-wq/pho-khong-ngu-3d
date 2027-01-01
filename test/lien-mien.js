// Đo toàn tuyến sau khi mọi mô-đun đã đặt nhà, đường sắt, cây và va chạm.
const {openGame,checker} = require('./lib');
(async()=>{
  const t=checker('lien-mien'), {page,browser,errors}=await openGame({simulationOnly:true});
  try {
    const r=await page.evaluate(()=>{
      const seen=new Set([0]), queue=[0];
      for(const i of queue) for(const k of nodes[i].nb) if(!seen.has(k)) {seen.add(k);queue.push(k);}
      const bad=[], blocked=new Set(), missing=[];
      const distance=(a,b)=>Math.round(astar(a.id,b.id).reduce((s,k,i,ids)=>{
        const u=nodes[ids[i-1]],v=nodes[k]; return i?s+dist(u.x,u.y,v.x,v.y):0;
      },0)/10);
      let metres=0, samples=0;
      for(const [j,line] of LM.routes.entries()) for(let i=1;i<line.length;i++) {
        const a=line[i-1], b=line[i], L=dist(a.x,a.y,b.x,b.y);
        if(!a.nb.includes(b.id)||!b.nb.includes(a.id)||a.nb.length<2||b.nb.length<2)missing.push([j,i]);
        metres+=L/10;
        for(let d=0;d<L;d+=8)for(const w of [-LANE,0,LANE]) {
          const x=lerp(a.x,b.x,d/L)-(b.y-a.y)/L*w, y=lerp(a.y,b.y,d/L)+(b.x-a.x)/L*w;
          samples++;
          const o=solidAt(x,y)||circAt(x,y,10);
          if(o)blocked.add(j+' '+(o.kind||'wall')+' '+Math.round(o.x??o.x0)+','+Math.round(o.y??o.y0));
          if((surfaceAt(x,y)!==SURF.road||groundZ(x,y)>0.2)&&bad.length<8)bad.push([j,Math.round(x),Math.round(y)]);
        }
      }
      const old=[[9595,-6002],[-895,2815],[7661,-3500]].map(p=>surfaceAt(...p)===SURF.road);
      const short=[distance(LM.routes[0][0],LM.routes[0].at(-1)),distance(LM.routes[1][0],SNODES.find(n=>n.x===SX[0]&&n.y===SY[0]))];
      const n=nodes.filter(o=>o.nb.length).length;
      const car=(from,to)=>{
        const A=from[0], B=from[1], T=to.at(-1), a=Math.atan2(B.y-A.y,B.x-A.x);
        const v=makeVehicle('sedan',A.x+Math.cos(a)*55-Math.sin(a)*LANE,A.y+Math.sin(a)*55+Math.cos(a)*LANE,a,{driver:'ai',role:'gangcar'});
        v.keep=true; v.ai={kind:'goto',T:{x:T.x,y:T.y,near:90},via:[],aggr:0.8,losT:0,los:false,pathT:0,cpts:null,k:0,revT:0,stuckT:0};
        let d=1e9;
        for(let i=0;i<60*30&&d>130;i++){
          P.x=cam.x=v.x;P.y=cam.y=v.y+95;update(1/30,1/30);updateCamera(1/30);d=dist(v.x,v.y,T.x,T.y);
        }
        return {d:Math.round(d),dead:!!v.dead};
      };
      CHEAT.god=true; BIKERS.on=false; GANG.spawnT=9999; GANG.wars=false;
      const ride=car(LM.routes[0],LM.routes[0]);
      openMap();drawBigMap();closeMap();drawMini();
      return {all:n,seen:seen.size,metres:Math.round(metres),count:LM.routes.length,samples,bad,missing,blocked:[...blocked].slice(0,10),old,short,ride,gl:gl.getError()};
    });
    t.check('Hai chiều và liên thông với phố cũ',r.all===r.seen && r.count>=20&&!r.missing.length,[r.seen,r.all,r.count,r.metres,r.missing]);
    t.check('Mặt đường và độ cao khớp ở hai làn',!r.bad.length&&r.old.every(Boolean),[r.samples,r.bad,r.old]);
    t.check('Không có vật cản trên các tuyến mới',!r.blocked.length,r.blocked);
    t.check('GPS từ Gia Lâm tới miền Bắc, Bát Tràng tới miền Nam dưới 260 m',r.short.every(d=>d<260),r.short);
    t.check('Xe NPC chạy qua đường nối phía bắc',!r.ride.dead && r.ride.d<150,r.ride);
    t.check('Mở bản đồ lớn và nhỏ',!r.gl,r.gl); t.done(errors);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
