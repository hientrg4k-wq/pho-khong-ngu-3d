// Run with node test/ben-mocap.js. The same rig and IK used at runtime,
// sampled without graphics, network access or frame-clock dependencies.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8');
function section(name, from, to) {
  const text=read(name), i=text.indexOf(from), j=text.indexOf(to,i+from.length);
  assert(i>=0 && j>i);
  return text.slice(i,j);
}
const src = [
  section('1-core','const TAU =','function mulberry32'),
  read('3k-rig'),
  section('3a-gl','function m34mul','function glTex'),
  section('3l-body','function b64Arr','const RIG_SLIM0'),
  section('3l-body','const smooth01 =','function rigState'),
  section('3w-people','const _ik =','const RP_SIT_ACTS'),
  read('3w1-mocap'), read('3w2-gait'), read('3w3-kieudi'), read('6zzs-vothuat')
];
function verify() {
  for (const key of ['walk','jog','run']) {
    const table = BEN_CAPTURE[key];
    assert.equal(table.length%17,0);
    assert(table.length/17>=24);
  }
  for (const table of [BEN_CAPTURE.punch,BEN_CAPTURE.kick]) {
    for(let i=0;i<3;i++) {
      assert.equal(benStrike(table,0,i),0);
      assert.equal(benStrike(table,VO_HIT,i),1);
      assert.equal(benStrike(table,1,i),0);
    }
  }
  let frames = 0;
  function pose(v, u, ben, action, brace=false) {
    const st = {pl:1,pa:brace?0:1, m:v?1:0,v,u, ben, benBrace:brace?ben:0, gu:+brace};
    gaitRest(); rigSolve(); rpGait(st,0,{h:813},1,true);
    if (action) voPose(st,{k:action,p:u,g:0.6,contact:1},{});
    assert(_rgBuf.every(Number.isFinite), action+' at '+u);
    frames++;
    return _rgBuf.slice();
  }
  const delta = (a,b) => Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
  for (const v of [15,35,42,59,78]) {
    const start = pose(v,0,1);
    assert(delta(start,pose(v,1,1))<1e-5,'loop seam');
    const previous = pose(v,0.23,0);
    assert(delta(previous,pose(v,0.23,1))>0.02,'measured pose applied');
    assert.deepEqual(previous,pose(v,0.23,undefined),'outside zone unchanged');
    for(let i=0; i<=128; i++) {
      pose(v,i/128,1);
      pose(v,i/128,0.5);
    }
  }
  for (const key of ['jab','cross','hook','kick']) {
    let deviation = 0;
    for (let i=0; i<=64; i++) {
      const u=i/64;
      deviation=Math.max(deviation,delta(pose(0,u,1,key),pose(0,u,0,key)));
    }
    assert(deviation>0.025, key+' changed');
  }
  const casual = pose(0,0,0,null,true), aiming = pose(0,0,1,null,true);
  const at = (bone, column) => RB[bone]*12+column;
  assert(aiming[at('hips',7)] < casual[at('hips',7)]-0.03);
  assert(aiming[at('foot.L',11)]-aiming[at('foot.R',11)]>0.16);
  console.log('PASS · '+frames+' poses, measured walk/jog/run loops, punches, kick and braced stance');
}
Function('assert','RP3','_RL','CHIBI_HK',['"use strict";',...src,'('+verify.toString()+')();'].join('\n'))(
  assert,{B:[{flat:0}]},{dt:1/60},1
);
