// Vùng giao nhau của đồng bằng, đèo và biển. Nhiễu theo tọa độ thế giới nên
// bản đồ, nền 3D và khí hậu không thay đổi theo khung hình hoặc máy người chơi.
const MIEN = { keys:Object.keys(GAME_CONFIG.landscapes.lobes), groves:[], ready:false, relief:0, highest:0 };
function mienAt(x, y, q = {}) {
  const C = GAME_CONFIG.landscapes;
  const X = x + C.warp * (vnoise(x/2300,y/1800,81)-0.5) + C.detail * (vnoise(x/540,y/670,82)-0.5);
  const Y = y + C.warp * (vnoise(x/1700,y/2320,83)-0.5) + C.detail * (vnoise(x/710,y/470,84)-0.5);
  let peak=0, sum=0;
  for (const k of MIEN.keys) {
    let d=Infinity;
    for (const a of C.lobes[k]) {
      const dx=(X-a[0])/a[2], dy=(Y-a[1])/a[3];
      d=Math.min(d,dx*dx+dy*dy);
    }
    const w = d >= C.falloff*C.falloff ? 0 : sstep(C.falloff,C.core,Math.sqrt(d));
    peak=Math.max(peak,w); sum+=w; q[k]=w;
  }
  const den = sum+1-peak;
  q.plain=(1-peak)/den;
  for (const k of MIEN.keys) q[k]/=den;
  return q;
}
const MIEN_COL = { plain:['#647e45',4], ...BZ_GROUND, ...NB_GROUND };
const MIEN_TMP = {};
function groundCol(x,y,D) {
  const C=GAME_CONFIG.landscapes, q=mienAt(x,y,MIEN_TMP);
  const a=MIEN_COL.plain, base=a.c||(a.c=rgb01(a[0]));
  let r=base[0]*q.plain, g=base[1]*q.plain, b=base[2]*q.plain;
  for (const k of MIEN.keys) if (q[k]>0) {
    const ref=MIEN_COL[k], col=ref.c||(ref.c=rgb01(ref[0]));
    r+=col[0]*q[k]; g+=col[1]*q[k]; b+=col[2]*q[k];
  }
  const v=0.78+0.28*vnoise(x/530,y/710,85)+0.12*vnoise(x/173,y/132,86);
  const south=sstep(SY[1],SY[2],y)*sstep(-1500,0,x);
  const w=lerp(C.shore,C.bank,south)*(0.87+0.33*vnoise(x/600,y/430,89));
  const sand=sstep(-w,-50,D), dry=q.canyon+q.desert;
  const material=sand>0.48 || dry>0.55 ? 5 : q.snow>0.52 ? 7 : q.volcano>0.59 ? 8 : 4;
  return [Math.min(1,lerp(r,0.88,sand)*v),Math.min(1,lerp(g,0.79,sand)*v),Math.min(1,lerp(b,0.56,sand)*v),material];
}
// Tạo gò thấp trên lưới địa hình trước khi dựng bản đồ và cảnh 3D.
// Chừa phẳng dưới đường, hồ, nhà, tàu hỏa và các vật đặt sẵn trên mặt đất.
function mienRelief() {
  const C=GAME_CONFIG.landscapes, {s,nx,ny,ox,oy}=WG;
  const allow=new Uint8Array(nx*ny);
  const stamp=(x0,y0,x1,y1,m)=>{
    const i0=Math.max(0,Math.ceil((x0-m-ox)/s)),i1=Math.min(nx-1,Math.floor((x1+m-ox)/s));
    if(i1<i0)return;
    const j0=Math.max(0,Math.ceil((y0-m-oy)/s)),j1=Math.min(ny-1,Math.floor((y1+m-oy)/s));
    for(let j=j0;j<=j1;j++)allow.fill(0,j*nx+i0,j*nx+i1+1);
  };
  for(let j=2;j<ny-2;j++)for(let i=2;i<nx-2;i++){
    const k=j*nx+i;
    if(WG.f[k]!==1||WG.d[k]>-C.bank)continue;
    const x=ox+i*s,y=oy+j*s;
    if(!(inNorth(x,y,-160)||inBelt(x,y)||inSouth(x,y,-160)))continue;
    if(x>BELT.x0 && (x>BELT.x1-160||x<beltX0(y)+160||y<NORTH.y0+160||y>SOUTH.y1-160))continue;
    if(!flatPart(x,y)||Math.abs(trD(x,y))<220||cvClear(x,y)||lhClear(x,y)||aerClear(x,y)||ghoClear(x,y))continue;
    allow[k]=1;
  }
  for(const e of edges) if(e.land) stamp(e.x0,e.y0,e.x1,e.y1,(e.w||RW)+s*3);
  for(const o of solids) if(!o.hill) stamp(o.x0,o.y0,o.x1,o.y1,s*3);
  for(const o of circs) stamp(o.x,o.y,o.x,o.y,o.r+s*3);
  for(const o of [...lamps,...BDUNES,...REEDS])stamp(o.x,o.y,o.x,o.y,(o.r||0)+s*3);
  for(const o of [...SIGHTS,...NSPOTS]) {
    stamp(o.x,o.y,o.x,o.y,380);
    for(const p of [o.plaza,o.lot])if(p)stamp(p.x0,p.y0,p.x1,p.y1,s*3);
  }
  // Giới hạn độ dốc hai chiều, đi bộ và lái xe được trên gò.
  const H=new Float32Array(nx*ny), step=s*C.slope;
  for(let k=0;k<H.length;k++) if(allow[k]){
    const x=ox+(k%nx)*s,y=oy+Math.floor(k/nx)*s;
    const v=vnoise(x/680,y/450,913),w=vnoise(x/310,y/520,914);
    H[k]=Math.min(C.relief*(v*0.8+w*0.2),H[k-1]+step,H[k-nx]+step);
  }
  for(let k=H.length-1;k>=0;k--) if(allow[k]) H[k]=Math.min(H[k],H[k+1]+step,H[k+nx]+step);
  for(let k=0;k<H.length;k++) if(allow[k]){
    const h=H[k]*0.5+(H[k-1]+H[k+1]+H[k-nx]+H[k+nx])*0.125;
    WG.h[k]=h; MIEN.highest=Math.max(MIEN.highest,h); MIEN.relief++;
  }
}
function mienPrepare(){
  if(!ISLAND||MIEN.ready)return;
  MIEN.ready=true;
  mienRelief();
  const C=GAME_CONFIG.landscapes, rnd=mulberry32(C.seed);
  // Gốc cây bám mặt đất kể cả khi mọc ngoài ranh giới cũ.
  const belts=[[0,-5700,7500,-780],[7490,-5790,10600,6100],[280,6940,10540,10600]];
  for(const [x0,y0,x1,y1] of belts) {
    const end=MIEN.groves.length+Math.ceil(C.groves/belts.length);
    for(let i=0;i<C.groves*15&&MIEN.groves.length<end;i++){
      const x=lerp(x0,x1,rnd()),y=lerp(y0,y1,rnd());
      if(!flatPart(x,y)||inMerge(x,y)||solidAt(x,y)||circAt(x,y,40)||surfaceAt(x,y)===SURF.road)continue;
      if(mergeRoadDist(x,y)<46||northRoadDist(x,y)<52||southRoadDist(x,y)<52||Math.abs(trD(x,y))<140)continue;
      if(cvClear(x,y)||lhClear(x,y)||aerClear(x,y)||ghoClear(x,y)||tienRoadD(x,y)<TIEN.hw+90)continue;
      if([...SIGHTS,...NSPOTS].some(o=>dist2(x,y,o.x,o.y)<380*380))continue;
      const q=mienAt(x,y);
      if(q.desert+q.volcano+q.canyon>0.48||vnoise(x/430,y/480,916)<0.4)continue;
      const fir=q.pine+q.snow+q.hills*0.5>rnd()*0.9;
      MIEN.groves.push({x,y,z:groundZ(x,y),h:32+42*rnd(),r:11+10*rnd(),fir,snow:q.snow,seed:hash3(x|0,y|0,927)});
      addCirc(x,y,4,'tree');
    }
  }
}
function mienTrees(){
  const bark=rgb01('#594b38'), green=rgb01('#355e3a');
  for(const t of MIEN.groves) {
    const {x,y,z,h,r,seed}=t, g=chunkAt(x,y).g.thin;
    if(t.fir&&LEAF.on){firTree(x,y,z-1,h,r,green,seed,t.snow);continue;}
    g.cyl(x,y,z-2,z+h*0.74,1.8,6,bark);
    if(t.fir) {
      for(let i=0;i<3;i++)g.cone(x,y,z+h*(0.17+i*0.21),z+h*(0.62+i*0.19),r*(1-i*0.19),7,green);
    }else{
      const rnd=mulberry32(seed);
      for(let i=0;i<5;i++){
        const a=TAU*i/5, l=i?0.65*r:0;
        const col=mixRgb([0.16,0.31,0.09],[0.43,0.57,0.19],rnd()*0.8);
        const u=x+Math.sin(a)*l, v=y+Math.cos(a)*l, top=z+h*(i?0.65+rnd()*0.13:0.86);
        if (i) tube(g,[x,z+h*0.46,y],[u,top,v],1.1,0.45,5,bark);
        crown(g,u,top,v,r*0.94,0.76,col,seed+i,undefined,seed&1?'broad':'heart');
      }
    }
  }
}
