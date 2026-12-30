/* Bến 07. One contiguous pilot district, parking lot 94 and its western
   neighbours. Geometry is built once in the existing street batches. */
function benWeight(x,y) {
  if (!(x>2230 && x<3120 && y>3400 && y<3980)) return 0;
  const a = Math.min(1,(x-2230)/60,(3120-x)/60,(y-3400)/50,(3980-y)/50);
  return a*a*(3-2*a);
}
const benLamps = [
  {x:2979,y:3657,h:20,r:45,c:[1,.64,.31]}, {x:2979,y:3683,h:20,r:44,c:[1,.66,.36]},
  {x:2990,y:3670,h:22,r:32,c:[.68,.91,.96]}, {x:2964,y:3740,h:22,r:39,c:[1,.58,.33]},
  {x:2562,y:3579,h:22,r:39,c:[1,.71,.42]}, {x:2580,y:3705,h:24,r:36,c:[1,.68,.38]},
  {x:2580,y:3738,h:22,r:39,c:[.62,.83,1]}, {x:2746,y:3740,h:23,r:40,c:[.78,.91,1]}
];
// A low counter stops vehicles and feet, the tiled rear wall stops sight too.
// The lane between the counter and shelving opens to the south.
const BEN_WALLS = [
  [2983,3652,2987,3688,false], [2984,3650,3009,3652,true], [3000,3652,3009,3690,true],
  [2980,3637,2986,3643,false], [2980,3697,2986,3703,false]
];
for (const dims of BEN_WALLS) addSolid(...dims);

// The 77 m waterfront section between the concrete parapets. Everything
// sits on the existing river collider, leaving the tactile paving clear.
function benQuay(S,x0,x1,z,rail) {
  const first=2280, last=3050, bank=z+1.5;
  const iron=[.125,.18,.167,18], trim=[.33,.35,.31,18], brass=[.75,.54,.26,18];
  const stone=[.54,.52,.47,7], cap=[.74,.715,.65,7], dark=[.1,.135,.13,18];
  // The beam reaches below water level. Both ends meet the old walls.
  S.box(x0,.1,z-1.2,first,6,z+1.2,rail);
  S.box(last,.1,z-1.2,x1,6,z+1.2,rail);
  S.box(first,-8,bank-3,last,1.14,bank,stone,cap);
  const h=bank-.72;
  for(const y of [2.1,8.75,10.52]) {
    const r=y===10.52?.37:.19;
    S.box(first,y-r,h-r,last,y+r,h+r,iron,trim,true);
  }
  for(let x=first;x<=last;x+=35) {
    S.box(x-.85,1.14,h-.8,x+.85,2.5,h+.8,trim);
    S.box(x-.53,2.5,h-.5,x+.53,11.1,h+.5,iron);
    S.box(x-.7,11.1,h-.67,x+.7,11.54,h+.67,dark,brass);
    if(x===last) break;
    const steps=LOWEND && !PHONE_HI ? 8 : 12;
    for(let j=1;j<steps;j++) {
      const u=x+j*35/steps;
      tube(S,[u,2.18,h],[u,10.28,h],.24,.24,3,dark);
    }
    if((x-first)/35%4===2) {
      // Planters cantilevered over the water, below the handrail.
      const p=x+17.5;
      S.box(p-8.6,4.4,h-4.7,p+8.6,7,h-.1,iron,[.22,.17,.09,5],true);
      for(let k=-1;k<=1;k++) {
        if(LEAF.on) leafCloud(p+k*5,8.5,h-2.5,3,.75,[.44,.59,.19],p*2+k,k?'bush':'bloom');
        else S.ico(p+k*5,8,h-2.5,3.2,[.25,.37,.14],.63);
      }
    }
  }
  // Cast posts carry three opal globes. Use one light per fixture for the
  // existing halo, night bounce and nearby moving light selection.
  for(const x of [2315,2560,2805,2980]) {
    const {thin:t,glow:l}=chunkAt(x,h).g, warm=[1,.943,.814];
    S.box(x-2,1.14,bank-3,x+2,5.8,bank,stone,cap);
    tube(t,[x,5.8,h],[x,50,h],1.06,.49,8,iron);
    for(const y of [6,12,41,45.7]) {
      const r=y<13?1.29:.86;
      t.cyl(x,h,y,y+.61,r,8,brass,brass);
    }
    for(const d of [-1,1]) {
      tube(t,[x,42.2,h],[x+d*5.55,46.5,h],.51,.28,6,iron);
      t.cyl(x+d*5.55,h,46.4,47.3,1.24,7,iron);
      l.ico(x+d*5.55,49,h,2.48,warm);
    }
    t.cyl(x,h,49.5,50.5,1.47,8,iron);
    l.ico(x,52.6,h,3.1,warm);
    LAMPHALO.push({x,y:52,z:h,s:20});
    // Cant the banners toward westbound traffic. The unfixed hem curls
    // gently along its lower edge, the upper cloth lies flat under the star.
    const a=-.58, c=Math.cos(a), s=Math.sin(a);
    const at=(u,y,w=0)=>[x+c*u-s*w,y,h+s*u+c*w];
    t.rbox(x,h,a,20,.38,39.83,40.25,brass);
    for(const d of [-1,1]) {
      const u=d*5.42, left=u-3.93, right=u+3.93;
      for(const face of [-1,1]) {
        const n=[-s*face,0,c*face];
        t.quad(at(left,30),at(right,30),at(right,40),at(left,40),n,[.79,.076,.075,20]);
        t.quad(at(left,30),at(right,30),at(right,21.8,.23),at(left,21.8,.23),n,[.74,.061,.056,20]);
        t.quad(at(left,21.8,.23),at(right,21.8,.23),at(right,21.42,.26),at(left,21.42,.26),n,brass);
      }
      pvStar(t,at(u,34.4),[c,0,s],[-s,0,c],2.5,PV_YEL);
    }
  }
}

function benEnamel(g,s) {
  const w=s.w,h=s.h, bg=s.color;
  g.fillStyle=bg; g.fillRect(0,0,w,h);
  g.strokeStyle='#d9ac6f'; g.lineWidth=2; g.strokeRect(4,4,w-8,h-8);
  g.textBaseline='middle'; g.textAlign='center';
  g.fillStyle='#ffe6b3'; g.font='bold 36px Arial, sans-serif';
  g.fillText(s.text,w*.5,h*.51,w-22);
  const r=mulberry32(hash3(35,s.text.length,247));
  for(let i=0;i<160;i++) {
    g.fillStyle=i%5?'rgba(33,18,7,.19)':'rgba(252,231,177,.32)';
    g.fillRect(w*r(),i%2?h-r()*6:r()*6,.7+r()*1.8,1+r()*2);
  }
}
function benCounter() {
  const ch=chunkAt(2994,3670), {solid:g,thin:t,glow:l}=ch.g, floor=BASEY;
  const teal=[.072,.285,.264,15], oak=[.51,.275,.13,10], brass=[.78,.55,.26,18];
  const black=[.095,.105,.101,18], pale=[.82,.745,.59,6], stone=[.65,.6,.5,16];
  const cream=[.98,.88,.68], warm=[1,.69,.37], cold=[.65,.83,.86], metal=[.44,.46,.44,18];
  const circ=(x,z,y,H,r,c)=>g.cyl(x,z,y,y+H,r,LOWEND?7:10,c,c);
  // A narrow, open-front Vietnamese kiosk. The recess is real geometry.
  g.box(2982,floor,3649,3010,floor+.32,3691,stone);
  g.box(2984,floor,3650,3009,23,3652,[.51,.285,.19,13]);
  g.box(3004,floor,3652,3009,23,3690,[.59,.52,.42,14]);
  g.box(3000,.5,3652,3004,9,3690,teal);
  g.box(2999.8,8.9,3652,3004,9.5,3690,stone);
  g.box(2983,.54,3652,2987,9.1,3688,teal);
  for(let i=0;i<18;i++) g.box(2982.81,1.1,3652.05+2*i,2983,8.5,3652.31+2*i,oak);
  g.box(2982.4,.45,3651.7,2987.4,1.2,3688.3,black);
  g.box(2982.25,8.55,3651.5,2987.5,9.52,3688.5,oak,stone);
  g.box(2982.16,8.35,3651.6,2982.39,8.63,3688.35,brass);
  // Slatted roof, cantilever trusses and a striped canvas valance.
  t.box(2981,23,3648,3011,24.6,3692,oak,[.22,.28,.27,12],true);
  for(const z of [3651,3689]) {
    g.box(2983,.4,z-.52,2984.1,23,z+.52,oak);
    plank(t,2983,18.7,z,Math.PI,.56,7.8,.38,.45,black);
    g.box(3003,9,z-.48,3004,23,z+.48,oak);
  }
  for(let i=0;i<14;i++){
    const z=3649+i*3, c=i%2?[.83,.76,.56,20]:[.09,.29,.26,20];
    plank(t,2982,23.54,z+1.5,Math.PI,-.18,8.8,3.01,.32,c);
    t.box(2973.15,20.56,z,2973.54,22.05,z+3.01,c);
  }
  t.box(2980,24.42,3649,2982.8,32.45,3691,black);
  t.box(2979.6,32.45,3648.7,2983,32.95,3691.3,brass);
  pvText(ch,'CÀ PHÊ  BẾN 07','#113f3a','ben',2979.87,28.5,3670,0,1,41,7.75);
  pvText(ch,'BÁNH MÌ  •  20K','#743d23','ben',2995.5,21.5,3649.88,-1,0,21,4.5);
  pvText(ch,'BẾN 07','#143a35','ben',2982.4,5.1,3670,0,1,12,3.6);
  pvText(ch,'ĐEN 15K   SỮA 20K','#29372c','ben',3003.72,19.5,3663,0,1,19.4,4.5);
  for(const z of [3657,3670,3683]){
    circ(2979,z,20,3,.078,black); g.cone(2979,z,19.8,21.1,1.65,10,brass);
    l.ico(2979,19.64,z,.63,warm);
  }
  // Back shelves with terracotta coffee jars, enamel tins and bottle caps.
  for(const y of [10,15.2]) {
    g.box(3000,y,3672.5,3004,y+.44,3689,oak);
    l.box(3000.15,y-.16,3672.8,3000.41,y,3688.63,cold);
    for(let i=0;i<7;i++) {
      const z=3673.8+i*2.23, c=[teal,cream,brass,[.48,.18,.09,15]][i%4];
      const h=2.07+(i%3)*.46;
      circ(3001.35,z,y+.44,h,.86,c); circ(3001.35,z,y+.44+h,.28,.81,black);
      if(!LOWEND) circ(3001.35,z,y+1.05,.53,.872,pale);
    }
  }
  // Espresso machine, handles, a drip tray, and the glass-edged bread case.
  g.box(3000,9.5,3655,3003.5,14.6,3664,metal);
  g.box(2999.85,10.25,3655.3,3000.1,13.62,3663.7,black);
  g.box(2998.96,13.2,3655,3000.5,14.6,3664,metal);
  for(const z of [3657,3661]) {
    circ(2999.62,z,12.68,.58,.45,black);
    g.box(2998.18,12.66,z-.18,2999.6,13,z+.18,oak);
  }
  for(const y of [9.62,12.18,15.02]) g.box(2982.68,y,3677.5,2987.15,y+.18,3687.4,metal);
  for(const z of [3677.5,3687.2])for(const x of [2982.83,2986.88])g.box(x,9.54,z,x+.13,15.13,z+.14,metal);
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const z=3678.6+i*1.85, y=10.52+j*2.6;
    g.cyl(2984.81,z,y-.57,y+.52,1.79,8,[.73,.39,.13],warm,.67);
    if(!LOWEND)for(let k=0;k<3;k++)g.rbox(2984+k*.78,z,-.5,.15,1,y+.5,y+.61,[.62,.33,.13]);
  }
  const cup=(x,z,y)=>{
    circ(x,z,y,1.32,.53,cream); circ(x,z,y+.38,.58,.553,teal);
    circ(x,z,y+1.32,.13,.59,black); circ(x+.14,z,y+1.45,.7,.055,pale);
  };
  for(const z of [3664,3665.6,3669,3674])cup(2984,z,9.53);
  for(const z of [3640,3700]){
    circ(2983,z,floor,.46,2.24,black); circ(2983,z,.56,8.63,.5,metal);
    circ(2983,z,9,.52,3.28,oak); cup(2982.22,z,9.52);
    prPut('pot2',2984.58,9.52,z+1,0,.27);
  }
  for (const z of [3654,3686]) {
    prPut('pot1',2984,9.53,z,0,.44);
    if (LEAF.on) leafCloud(2984,13.9,z,1.8,1.04,[.32,.55,.18],z,'heart');
  }
  prPut('ac',3008.9,14.6,3668,0,.77);
  hgMark(3000,3650,3009,3690,25); hgMark(2984,3650,3009,3652,24);
}

// Longitudinal repair lines branch into hairline cracks. Edge widths vary;
// all heights stay below the road paint. No shared world RNG is consumed.
function benWeathering() {
  const rnd=mulberry32(70314), pitch=mat(rgb01('#303034'),1), wet=mat(rgb01('#414142'),1);
  function split(g,x,z,angle,n,w,h) {
    let a=angle;
    for(let i=0;i<n;i++) {
      const d=1.4+rnd()*3.7;
      a=angle+(rnd()-.5)*1.32;
      const dx=Math.cos(a), dz=Math.sin(a), b=x+d*dx,c=z+d*dz;
      const u=w*(1-i/n),v=u*(.44+rnd()*.42);
      g.quad([x-u*dz,h,z+u*dx],[x+u*dz,h,z-u*dx],[b+v*dz,h,c-v*dx],[b-v*dz,h,c+v*dx],[0,1,0],i%4?pitch:wet);
      if(i%5===2 && w>.18) split(g,b,c,a+(rnd()>.45?1:-1),4,.12,h+.003);
      x=b; z=c;
    }
  }
  for(const [x0,z0,W,D,y] of [[2299,3494,244,50,.226],[2720,3494,237,52,.226],[2752,3656,192,146,BASEY+.021]]) {
    for(let n=0;n<(LOWEND?9:20);n++) {
      const x=x0+rnd()*W,z=z0+rnd()*D,g=chunkAt(x,z).g.ground;
      split(g,x,z,n%4?(n%3)*.34:1.59,5+(n%8),.14+.11*rnd(),y);
    }
  }
  // A cast-iron access lid with a segmented outer collar and traction ribs.
  for(const [x,z,h] of [[2453,3535,.202],[2867,3506,.202],[2921,3681,.255],[2782,3797,.255]]) {
    const g=chunkAt(x,z).g.ground;
    for(const [r,k,c] of [[4.55,.021,wet],[4,.038,[.18,.185,.18,18]],[3.5,.058,[.28,.265,.24,18]]])
      g.cyl(x,z,h,h+k,r,LOWEND?12:22,c,c);
    for(let i=-3;i<=3;i++)g.rbox(x+i*.77,z,0,.24,2*Math.sqrt(9-.56*i*i),h+.055,h+.114,[.21,.205,.194,18]);
  }
  // Old gum marks, dusty gutter deposits, fallen yellow leaves.
  for(let i=0;i<(LOWEND?60:155);i++){
    const x=2290+rnd()*745, z=i%2?3557.6+rnd()*1.5:3588+rnd()*3;
    const g=chunkAt(x,z).g.ground, w=.23+rnd()*.48,h=i%2?.273:.329;
    if(x>2572 && x<2706 || (! (i%2) && x<2706))continue;
    const c=i%3?[.25,.225,.18,5]:[.49,.37,.135,5];
    g.tri([x-w,h,z],[x+.17,h+.03,z+.3*w],[x+w,h,z-w*.37],c,[0,1,0]);
  }
}
function benStreet() {
  benCounter(); benWeathering();
  const beam=[.195,.22,.235,18], lime=[.85,.62,.23,18], slat=[.34,.205,.108,10];
  // Replace the blind office glazing with a ticket opening. The antenna, fare
  // panel, intercom and cash tray are visible from the car at the barrier.
  const ch=chunkAt(2980,3740), g=ch.g.solid;
  for (let i=0;i<9;i++)g.box(2970.42,1.46,3729.7+i*2.3,2970.9,9.63,3730.13+i*2.3,slat);
  g.box(2968.7,9.82,3730.5,2972,10.57,3739.75,beam);
  g.box(2969.21,10.57,3733,2970.6,12.55,3735.32,[.14,.155,.16,18]);
  g.box(2969.14,11.5,3733.33,2969.3,12.2,3735.05,[.32,.6,.62,21]);
  g.box(2969.81,11,3741,2971.7,18.66,3750.5,slat);
  for(let j=0;j<2;j++)pvText(ch,j?'XE MÁY  5K':'Ô TÔ  20K','#193938','ben',2969.66,13+j*3.2,3745.73,0,1,8.9,2.92);
  g.cyl(2986,3734,25.4,38,.19,6,beam);
  for(let j=0;j<4;j++)g.box(2984,34+j*.93,3733.83,2988,34.19+j*.93,3734.1,beam);
  for(let i=0;i<2;i++)ch.g.glow.box(2968,22.7,3731+i*11,2968.37,23.18,3738+i*11,[1,.73,.46]);
  // Shaded, planted motorbike shelter and a manually striped clearance rail.
  const m=chunkAt(2744,3740);
  for(const z of [3688,3740,3792]) {
    m.g.glow.box(2731,24.5,z-7,2731.6,25,z+7,[.78,.93,1]);
    for(let i=0;i<8;i++) m.g.thin.box(2743.4,24,z-10+i*2.5,2744,25.5,z-7.5+i*2.5,i%2?lime:beam);
  }
  for(const x of [2768,2952]) {
    const t=chunkAt(x,3740).g.thin;
    for(const side of [-1,1]){
      const px=x+side*11;
      tube(t,[px,1.35,3740],[px+.7*side,9,3740],.75,.37,6,slat);
      for(let j=0;j<3;j++){
        const a=side*(j+1)*.79, p=[px+Math.cos(a)*2.9,9.5+j*2,3740+Math.sin(a)*2.7];
        tube(t,[px+.5*side,6+j,3740],p,.37,.14,5,slat);
        if(LEAF.on)leafCloud(...p,3.5+j*.63,.82,[.28,.49,.155],x+j*72+side,'broad');
        else t.ico(...p,4,[.21,.36,.15],.78);
      }
    }
  }
}
// Extra depth at the shop entrance, attached to the actual facade transform
// rather than assumed block coordinates, clear of the central doorway.
function benWindow(SG,Q,wd,seed) {
  if(wd<10.5)return;
  const d=seed&16?-1:1, p=Q(d*(wd-3),.68,0), q=Q(d*(wd-4),.68,0);
  const a=Math.atan2(q[2]-p[2],q[0]-p[0]), t=SG.thin;
  const box=(w,z,y,h,c)=>{
    const b=Q(d*(wd-3),z,0);
    t.rbox(b[0],b[2],a,w,.23,y,y+h,c);
  };
  box(4.55,.77,4.5,15.6,[.15,.19,.17,21]);
  for(let j=0;j<4;j++){
    const y=4.7+j*3.86;
    box(5,2.03,y,.29,[.42,.27,.155,10]);
    for(let k=-1;k<2;k++){
      const b=Q(d*(wd-3)+k*1.38,1.62,0);
      const c=[[.42,.24,.16,15],[.125,.32,.25,15],[.8,.62,.27,15],[.68,.69,.58,15]][(seed+j*2+k+4)%4];
      const h=y+2.23+(seed+j+k)%3*.35;
      t.cyl(b[0],b[2],y+.29,h,.54,6,c,c);
      t.cyl(b[0],b[2],h,h+.14,.56,6,[.22,.19,.13],c);
    }
  }
  const z=Q(d*(wd-3),1.62,20);
  SG.glow.rbox(z[0],z[2],a,4,.32,20,20.2,[1,.79,.54]);
}
