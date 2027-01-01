// Các dải tiếp giáp và địa hình sau khi tất cả mô-đun đã nạp.
const {openGame,checker}=require('./lib');
(async()=>{
  const t=checker('chuyen-mien'), {page,browser,errors}=await openGame({simulationOnly:true});
  try {
    const r=await page.evaluate(()=>{
      const {homes,fields}=VENPHO, plots=homes.concat(fields);
      const zones=['north','south','east','west'].map(z=>[z,homes.filter(b=>b.zone===z).length,fields.filter(b=>b.zone===z).length]);
      const bad=plots.filter(b=>!vpGarden(b.x,b.y)||!inMerge(b.x,b.y)||inMRiver(b.x,b.y)||kmIn(b.x,b.y)||trClear(b.x,b.y)||
        mergeRoadDist(b.x,b.y)<Math.hypot(b.hx,b.hy)||homes.includes(b)&&!solidAt(b.x,b.y));
      const old=[homes.length,fields.length,MIEN.groves.length,solids.length];
      vpPrepare();mienPrepare();
      const repeat=[homes.length,fields.length,MIEN.groves.length,solids.length];
      const roads=[],blocked=[];let count=0,slope=0,band=0,step=0;
      for(const e of edges)if(e.land&&!e.deo){
        const a=nodes[e.a], b=nodes[e.b], L=dist(a.x,a.y,b.x,b.y);
        for(let d=0;d<L;d+=16){
          const x=lerp(a.x,b.x,d/L),y=lerp(a.y,b.y,d/L);
          if(!flatPart(x,y))continue;
          if(groundZ(x,y)>0.25&&roads.length<5)roads.push([x,y]);
          if(vpGarden(x,y)&&blocked.length<5)blocked.push([x,y]);
          count++;
        }
      }
      for(let k=0;k<WG.f.length;k++)if(WG.f[k]===1&&WG.h[k]>0){
        const i=k%WG.nx,j=Math.floor(k/WG.nx);
        if(i%2===0&&j%2===0) {
          const x=WG.ox+i*WG.s,y=WG.oy+j*WG.s;
          const z=groundZ(x,y); if(Math.abs(z-Math.max(0,WG.h[k]-0.25))>0.26)band++;
          slope=Math.max(slope,Math.hypot(_gnd.gx,_gnd.gy));
        }
      }
      for(let y=-6700;y<10800;y+=63)for(const x of [3600,4950,7710,8400,9700]){
        const a=mienAt(x,y),b=mienAt(x,y+4);
        for(const key of MIEN.keys)step=Math.max(step,Math.abs(a[key]-b[key]));
      }
      return {zones,bad:bad.map(o=>[o.x,o.y]).slice(0,4),old,repeat,roads,count,blocked,band,slope,step,
        changed:MIEN.relief,high:MIEN.highest,gl:gl.getError(),err:ERRS.n};
    });
    t.check('Nhà và vườn phân bố quanh phố, không lấn đường',r.zones.every(z=>z[1]>0)&&r.old[1]>0&&!r.bad.length,[r.zones,r.bad]);
    t.check('Không nhân đôi khi lập lại bản đồ',JSON.stringify(r.old)===JSON.stringify(r.repeat),r.old);
    t.check('Gò thấp không lấn mặt đường và giao lộ',r.count>200&&!r.roads.length&&!r.blocked.length,[r.count,r.roads,r.blocked]);
    t.check('Địa hình có cao độ, khớp với vị trí chân',r.changed>100&&r.high>8&&r.slope<0.4&&!r.band,[r.changed,r.high,r.slope,r.band]);
    t.check('Chuyển liên tục qua các miền',r.step<0.04,r.step);
    t.check('Không lỗi khi dựng cảnh',!r.gl&&!r.err,[r.gl,r.err]);
    t.done(errors);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
