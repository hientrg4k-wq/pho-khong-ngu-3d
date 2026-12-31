// Run with node test/npc-expression.js. Check the same face and sleeve inputs
// used by VS_SKIN, including the two scans with painted eyes.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..','src',n+'.js'),'utf8');
function section(file,a,b){
  const s=read(file),i=s.indexOf(a),j=s.indexOf(b,i+a.length);
  assert.ok(i>=0 && j>i);
  return s.slice(i,j);
}
const scans=JSON.parse(read('3o-people').match(/const RPD = (\{.*?\});\n/)[1]);
const src=[
  read('0-config'),read('3k-rig'),
  section('1-core','const TAU =','function mulberry32'),
  section('3l-body','const smooth01 =','function rigState'),
  'const RK=RIG.bones.length;',
  section('3w-people','const RP_KD =','const RP_MEN'),
  section('3w-people','const RP_LANDMARKS =','function rpPerson('),
  section('3w1-tailor','function rpSleeve(','function rpDress(')
];
function verify(){
  assert.deepEqual(Object.keys(RP_LANDMARKS).sort(),scans.m.map(m=>m.name).sort());
  assert.equal(RP_KD+8,RP3.W-1);
  const D=RP3.data, r=1, offset=RP3.W*4;
  const ex={blink:3,bo:0}, cfg=GAME_CONFIG.expression;
  for(const {name} of scans.m){
    const mark=RP_LANDMARKS[name], st={at:0};
    D.fill(-1);
    const pose=(act,t,d=18)=>{
      D.fill(0,offset+8,offset+12);
      G.t=t;
      rpExpression(r,name,ex,{act},st,d,1/30);
      return Array.from(D.slice(offset+8,offset+12));
    };
    assert.ok(pose('listen',cfg.close)[0]>0.98);
    assert.ok(Math.abs(pose('listen',1)[0]-cfg.rest)<1e-6 && cfg.rest<0.4);   // between blinks the lids rest a little lower
    assert.deepEqual(Array.from(D.slice(2*offset-4,2*offset)).map(x=>Number(x.toFixed(2))),mark);
    const talk=[];
    for(let i=0;i<60;i++) talk.push(pose('talk',1+i/30)[1]);
    assert.ok(Math.max(...talk)-Math.min(...talk)>0.2);
    for(let i=0;i<30;i++) pose('listen',3+i/30);
    assert.ok(st.jaw<0.001);
    assert.ok(pose('flinch',4)[3]>0.4);
    assert.deepEqual(pose('talk',5,LOWEND?cfg.phone:cfg.range),[0,0,0,0]);
    assert.ok(D.subarray(0,offset+8).every(x=>x===-1));
    assert.ok(D.subarray(offset+12,2*offset-4).every(x=>x===-1));
    assert.ok(D.subarray(2*offset).every(x=>x===-1));
    assert.ok(D.every(Number.isFinite));
  }
  const joint=(x,y)=>[0,0,0,x,0,0,0,y,0,0,0,0];
  const flex=(x,y)=>rpSleeve(joint(0,0),joint(1,0),joint(x,y));
  assert.equal(flex(2,0),0); assert.equal(flex(1,1),1);
  assert.ok(flex(2,1)>0 && flex(2,1)<1);
  console.log('PASS 8 faces, blink, speaking, listening, surprise, sleeve flex, row boundaries, LOWEND',LOWEND);
}
const run=Function('assert','scans','RP3','LOWEND','G','REDUCED_MOTION',[...src,'('+verify.toString()+')()'].join('\n'));
for(const mobile of [false,true]) run(assert,scans,{W:96,data:new Float32Array(96*4*3)},mobile,{},false);
