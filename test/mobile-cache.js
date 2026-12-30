// Run with node test/mobile-cache.js. No browser, no large allocations.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..','src',n+'.js'),'utf8');
const scene=read('3a5-pho');
const check=Function('assert','LOWEND',[
  'const R3={frame:0,eye:[0,0,0],fog:[1,125]}, glMesh=()=>({bufs:[1]}), gl={deleteBuffer(){},deleteVertexArray(){}};',
  read('0-config'),scene.slice(scene.indexOf('const CITY_CACHE =')),
  '('+verify.toString()+')()'
].join('\n'));
function verify(){
  const cfg=GAME_CONFIG.mobile;
  const chunk=()=>({min:[0,0,0],max:[10,10,10],m:{},packed:{road:{
    P:{byteLength:20*1024*1024},N:{byteLength:8},C:{byteLength:8},I:{byteLength:8}
  }}});
  const a=chunk(),b=chunk(),c=chunk();
  cityUse(a);cityUse(b);
  const start=CITY_CACHE.bytes;
  assert.equal(start,2*(20*1024*1024+24));
  R3.frame=cfg.trimFrames;
  cityUse(b);cityUse(c);cityTrim();
  assert.equal(CITY_CACHE.live.has(a),!LOWEND);
  assert.ok(CITY_CACHE.live.has(b) && CITY_CACHE.live.has(c));
  cityUse(a);cityTrim();
  assert.equal(CITY_CACHE.live.size,3,'no visible chunk evicted, even over budget');
  R3.eye=[9999,0,9999]; R3.frame=600;
  cityTrim();assert.equal(CITY_CACHE.bytes,0);
  assert.equal(CITY_CACHE.live.size,0);
  cityUse(c);assert.equal(CITY_CACHE.bytes,start/2);
  console.log('PASS mobile cache budget, visible geometry, eviction and reload, LOWEND',LOWEND);
}
check(assert,false);check(assert,true);
