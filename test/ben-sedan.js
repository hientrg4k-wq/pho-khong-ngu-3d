// Exercise the real mesh builder and per-frame batches without a GPU.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'..','src',file+'.js'),'utf8');
const gl=read('3a-gl'), car=read('3z2-xethat');
function part(s,a,b) {
  const start=s.indexOf(a),end=s.indexOf(b,start+1);
  assert.ok(start>=0 && end>start,a);
  return s.slice(start,end);
}
function check() {
  const P={car:null}, GFX={level:'mid'}, GLOSS={paint:{gloss:.5}}, R3={night:0}, LOWEND=false;
  const CAM={eye:[70,20,45]}, XE={M:{}}, X={k:'sedan_lux'}, calls=[];
  const v={id:4,x:0,y:0,driver:'player'}, L={f:.45,r:2.2,c:[1,1,1]};
  const glInst=(src,max)=>({src,max,count:0,data:new Float32Array(max*16)});
  const drawInst=m=>{ if (m.count) calls.push(m); };
  m34(_XB,0,0,0,0,0,0,1);
  xePlates(v,X,L);
  assert.equal(XE.plates,undefined,'other cars have no front batch');
  P.car=v;
  xePlates(v,{k:'sedan'},L);
  assert.equal(XE.plates,undefined,'anchors must match the car');
  xePlates(v,X,L);
  assert.equal(XE.daylight.count,1,'player car outside the demo');
  xeReset(); P.car=null;
  v.benSedan=true;
  xePlates(v,X,L);
  const plate=XE.plates[0];
  assert.ok(plate.data[3]>24 && plate.data[0]===-1,'front face points forwards');
  assert.ok(XE.daylight && !XE.stoplight);
  xeRender();
  assert.ok(calls.includes(XE.daylight) && calls.includes(plate));
  xeReset();
  CAM.eye[0]=-70;
  xePlates(v,X,L);
  assert.ok(plate.data[3]<-23 && plate.data[0]===1,'rear face points backwards');
  assert.ok(XE.stoplight.data[15]>2 && !XE.daylight.count,'braking');
  m34(_XO,13,3,7,Math.PI,.45,0,1);
  xeRimDraw({hub:.897,lip:1.359},3.29,[1,1,1],true);
  assert.deepEqual(XE.spokes.data.slice(0,12),_XO);
  xeRender();
  assert.ok(calls.includes(XE.stoplight) && calls.includes(XE.spokes));
  xeReset(); calls.length=0; v.dmgZ=[1,1];
  xePlates(v,X,L); xeRender();
  assert.equal(calls.length,0,'no stale batches or lights on smashed panels');
  for (const {src:g} of [XE.daylight,XE.stoplight,XE.spokes]) {
    assert.ok(g.ic>0 && g.ic<=360);
    for(let k=0;k<g.ic;k+=3) {
      const [a,b,c]=g.I.slice(k,k+3);
      const delta=j=>[0,1,2].map(i=>g.P[j*3+i]-g.P[a*3+i]);
      const [x,y,z]=delta(b),[u,v,w]=delta(c), n=g.N.slice(a*4,a*4+3);
      assert.ok((y*w-z*v)*n[0]+(z*u-x*w)*n[1]+(x*v-y*u)*n[2]>0,'front-facing triangles');
    }
  }
  console.log('PASS Bến 07 sedan plates, lamp visibility, spoke transforms, winding and reset');
}
Function('assert',[
  'const TAU=Math.PI*2,PLATE=[1,1,1];',
  part(gl,'class Geo','/* ---------- GL plumbing'),
  part(gl,'function instPushM','function glTex('),
  part(read('3h-vehicles2'),'function xePlateGeometry','// Rounded road'),
  part(car,'const _XB =','// is the player inside'),
  part(car,'const XE_PLATE =','function xeDraw('),
  part(car,'function xeRimBuild','function xeWheels('),
  part(car,'function xeReset()','// the body of the car the player'),
  part(car,'function xeRender()','function xeDepth()')
].map((src,i)=>i===0?src+'\nfunction test(){':src).join('\n')+
  check.toString().slice(check.toString().indexOf('{')+1)+'\ntest();')(assert);
