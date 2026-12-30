/* ---------- Separate skinned tops and bottoms ----------
   The original scan has a single surface, with separate UV charts. Give each
   garment its own vertices and index range, retaining original joints and UVs.
   Join exposed hems back to the body. No second opaque torso under the cloth.
   Bytes 6 and 7 of each 28-byte vertex were unused. They store the garment
   (0 body, 1 top, 2 bottom) and distance to its rim (0 inside, 1 at rim).
   The two far levels stay single-surface and use the same dye and weave. */
function rpTailor(m, V, L) {
  const cuts = RP_PATTERNS[m.name];
  if (!cuts || !RPD.m.includes(m)) return { V, L, parts: null };
  const n = V.length / 28, src = new DataView(V.buffer, V.byteOffset, V.byteLength);
  const raw = new Uint8Array(V.length * 3), dst = new DataView(raw.buffer);
  raw.set(V);
  const welded = new Uint16Array(n), byPosition = new Map(), normal = new Float32Array(n * 3);
  const vertex = [null, new Uint16Array(n), new Uint16Array(n)];
  let count = n;
  for (let j=0; j<n; j++) {
    const off = j*28;
    const key = src.getUint32(off,true)*65536 + src.getUint16(off+4,true);
    if (!byPosition.has(key)) byPosition.set(key,j);
    const w = welded[j] = byPosition.get(key);
    for (let k=0;k<3;k++) normal[3*w+k] += src.getInt8(off+8+k);
  }
  function cloth(j, kind) {
    if (vertex[kind][j]) return vertex[kind][j];
    const index = count++, off=index*28, k=3*welded[j];
    raw.set(V.subarray(j*28,j*28+28),off);
    raw[off+6]=kind;
    const mag = Math.hypot(normal[k],normal[k+1],normal[k+2]);
    // UV seams with distinct normals must open by exactly the same amount.
    if (mag>1) for (let a=0;a<3;a++) dst.setInt8(off+8+a,Math.round(normal[k+a]*127/mag));
    return vertex[kind][j]=index;
  }
  const parts=[];
  // Use the same deformation for duplicated vertices on a pattern boundary.
  const border=[null,new Uint8Array(n),new Uint8Array(n)];
  for (let l=LOWEND?1:0; l<2; l++) {
    const labels=b64Arr(cuts[l],Uint8Array), groups=[[],[],[]], edges=[null,new Map(),new Map()];
    const I=L[l];
    if (labels.length!==Math.ceil(I.length/12)) throw Error('Pattern mismatch '+m.name);
    for(let t=0;t<I.length;t+=3) {
      const tri=t/3, kind=(labels[tri>>2]>>((tri&3)*2))&3;
      if (!kind) { groups[0].push(I[t],I[t+1],I[t+2]); continue; }
      const E=edges[kind];
      for(let a=0;a<3;a++) {
        const i=I[t+a], j=I[t+(a+1)%3], u=welded[i], v=welded[j];
        groups[kind].push(cloth(i,kind));
        if (u===v) continue;
        const key = Math.min(u,v)*65536+Math.max(u,v);
        if(!E.delete(key)) E.set(key,i*65536+j);
      }
    }
    const panel = groups.map(g=>g.length);
    for (let k=1;k<=2;k++) for (const e of edges[k].values()) {
      const a=e>>>16,b=e&65535;
      border[k][welded[a]]=border[k][welded[b]]=1;
      const u=cloth(a,k),v=cloth(b,k);
      groups[k].push(v,u,a,v,a,b);
    }
    const total=groups.reduce((sum,g)=>sum+g.length,0), packed=new Uint16Array(total);
    let offset=0;
    parts[l]=groups.map((g,i)=>{
      packed.set(g,offset);
      const section={start:offset*2,count:g.length,surface:panel[i]};
      offset+=g.length;
      return section;
    });
    L[l]=packed;
  }
  for(let j=0;j<n;j++) for(let k=1;k<=2;k++){
    const idx=vertex[k][j];
    if(idx && border[k][welded[j]])raw[idx*28+7]=1;
  }
  return { V:raw.slice(0,count*28), L, parts };
}

// Per person, not per draw. The scan's root is never weighted. The first two
// texels in its bone slot can therefore hold the drape and the wearer palette.
function rpDress(r, look, ex, st, d, dt) {
  const h=ex.h>>>0, o=r*RP3.W*4, D=RP3.data;
  const simple=look.uni || look.role || look.fit || look.tien || look===P.look;
  const pattern=simple ? 0 : (h>>>12)%7;
  const active=d<(LOWEND?62:152);
  const walk=active ? Math.min(1,(st.v||0)/54)*(st.m||0) : 0;
  const phase=st.clothPhase=((st.clothPhase ?? (h%71))+(1.7+walk*4.5)*Math.min(dt||0,0.1))%TAU;
  const turn=clamp((st.ln||0)*4,-1,1);
  const goal=walk*0.72 + turn*0.24 + (G.gust||0)*0.08;
  // An underdamped spring lets the shirt settle after running or a turn.
  let trail=st.drape||0, speed=st.drapeV||0;
  for(let rest=Math.min(dt||0,0.08);rest>0;rest-=1/60){
    const step=Math.min(rest,1/60);
    speed+=((goal-trail)*105-14*speed)*step;
    trail+=speed*step;
  }
  st.drape=trail; st.drapeV=speed;
  D[o]=clamp(trail,-0.45,1); D[o+1]=phase%TAU;
  D[o+2]=simple?0.78:0.58+((h>>>5)%11)*0.069; D[o+3]=pattern;
  D[o+4]=simple?0:((h>>>18)%15-7)/7; D[o+5]=turn;
  D[o+6]=walk; D[o+7]=REDUCED_MOTION?0:1;
}
const RP_CLOTH_VS = `
  vec4 wear=texelFetch(uBones,ivec2(0,r),0), person=texelFetch(uBones,ivec2(1,r),0);
  vTail=vec4(aCloth,wear.w,person.x);
  if(aCloth.x>0.5){
    vec3 bp=p.xyz;
    float shirt=1.0-step(1.5,aCloth.x);
    float waist=1.0-smoothstep(0.0,30.0,abs(bp.y-103.0));
    float knee=1.0-smoothstep(1.0,15.0,abs(bp.y-52.0));
    float ease=mix(0.48+0.42*knee,0.86+0.51*waist,shirt)*wear.z;
    float fold=sin(bp.x*0.58+bp.z*0.27+sin(bp.y*0.22)*0.8);
    float crumple=sin(bp.y*0.96+bp.x*0.28+sin(bp.z*0.37))*(waist+knee);
    float freeEnd=shirt*waist*(1.0-vSl);
    float drift=wear.x*(0.8+0.24*sin(wear.y+bp.x*0.17));
    float gust=freeEnd*drift*person.w;
    float lift=0.24+ease*(0.72+0.23*fold+0.13*crumple)+0.11*aCloth.y;
    p.xyz+=aNor*lift;
    p.z-=gust*1.12; p.y+=abs(gust)*0.76;
    p.x+=person.w*person.y*freeEnd*0.65;
  }
`;
const RP_CLOTH_FS = `
    if (vTail.x>0.02 && dt>0.25 && !hd) {
      // A turned edge and thread just inside the cuff. Filter threads and
      // yarn-dyed checks using the projected centimetres per screen pixel.
      float cm=clamp(length(dpx)*5.0+length(dpy)*5.0,0.02,3.0);
      float focus=1.0-smoothstep(0.45,1.9,cm);
      float rim=smoothstep(0.68,0.99,vTail.y);
      float thread=1.0-smoothstep(0.02,0.07+0.11*cm,abs(vTail.y-0.76));
      base*=1.0-focus*(0.26*rim-0.14*thread);
      if (m.r>0.5 && vTail.z>=0.5 && vTail.z<4.5) {
        vec2 st=vec2(vBP.x+0.66*vBP.z,vBP.y);
        st+=0.27*sin(st.yx*0.43+vBP.z*.25);
        float scale=vTail.z<1.5?5.3:3.8;
        vec2 q=abs(fract(st/scale+0.5)-0.5)*scale;
        vec2 threads=1.0-smoothstep(vec2(0.065),vec2(0.28+cm*.52),q);
        float ln=vTail.z<2.5?max(threads.x,threads.y):vTail.z<3.5?threads.y:threads.x;
        float k=focus*clamp(m.r,0.0,1.0)*smoothstep(0.12,0.96,vTail.x);
        base*=1.0-k*(0.065+0.14*ln);
        base+=vec3(0.108,0.10,0.088)*ln*k;
      }
    }
    if (skn>0.0) {
      float warmth=vTail.w*skn;
      base*=1.0+warmth*vec3(0.102,0.15,0.19);
      float zone=smoothstep(133.0,155.0,vBP.y);
      base=mix(base,base*vec3(1.034,1.002,0.98),skn*zone);
    }
`;
