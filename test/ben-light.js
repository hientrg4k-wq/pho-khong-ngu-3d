// Test the static light field and link all affected WebGL programs without
// starting a game or downloading assets. Needs Playwright and Chromium.
'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8');
function between(file,start,stop) {
  const s=read(file), i=s.indexOf(start), j=s.indexOf(stop,i+start.length);
  assert.ok(i>=0 && j>i, file+' '+start);
  return s.slice(i,j);
}
const precipitation=Function('CV','HOMES','nhaCam','R3','NFX',
  between('3d-view','function rainOutside','function drawRain')+';return rainOutside();');
for (const [snow,inside,cave,amount] of [[0,false,false,1],[0.75,false,false,0.25],
    [1,false,false,0],[0,true,false,0],[0,false,true,0]]) {
  assert.equal(precipitation({in:cave},{inside},()=>true,{rain:1},{snow}),amount);
}
console.log('PASS open road, sleet, snow, house and cave precipitation');
const bake=Function('rgb01',between('3d-view','function benBakeIrradiance','function benLightingState')+'; return benBakeIrradiance;')(()=>[1,0.1,0.02]);
const pixels=bake([{x0:2360,x1:2400,y0:3600,y1:3630,z:80,wall:'#f81703'}],[],[],[],
  [{x:2850,y:3690,r:50,h:12,c:[0.4,0.65,1]}],(x,y)=>Number(x>2300 && x<3050 && y>3510 && y<3930));
const at=(x,y,top=0)=>{
  const i=4*(Math.floor((x-2160)/4)+256*(top*160+Math.floor((y-3400)/4)));
  return pixels.subarray(i,i+4);
};
assert.equal(pixels.length,256*320*4);
assert.ok(at(2402,3610)[0]>at(2402,3610)[1]);
assert.ok(at(2402,3610)[3]>at(2420,3610)[3]);
assert.equal(at(2190,3650,1)[3],0);
assert.equal(at(2850,3690,1)[3],255);
assert.ok(at(2850,3690,1)[2]>at(2880,3690,1)[2]);
assert.equal(at(2902,3690,1)[2],0);
console.log('PASS local occlusion, wall colour, lamp falloff and boundary mask');
const source=[
  "const RP_KD=87, RP_SL='k==7 || k==8 || k==9 || k==11 || k==12 || k==13';",
  between('3w3-zombie','const FS_ZOM =','function zmInit()'),
  read('3w1-tailor'),
  between('3w-people','const RP_SURFACE_GLSL =','function rpDang('),
  read('3a7-den').slice(read('3a7-den').indexOf('const LAMP_GLSL =')),
  between('3a-gl','const FOG_GLSL =','// ground decals:'),
  between('3a-gl','const VS_SKY =','const FS_SKY ='),
  between('3a-gl','const VS_POST =','// downsample:'),
  between('3a2-hieuung','const FS_AO =','const FS_BLUR ='),
  between('3a3-troi','const DOME_GLSL =','const FS_NOI ='),
  between('3a3-troi','const FS_TROI =','const VS_SAO ='),
  'return [[VS_LIT,FS_LIT(false)],[VS_LIT,FS_LIT(true)],[VS_SKIN,FS_LIT(false,true)],'+
    '[VS_SKIN,FS_LIT(false,true,true)],[VS_POST,FS_AO],[VS_SKY,FS_TROI]];'
].join('\n');
const pairs=Function(source)();
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.evaluate(data=>{
      const gl=document.createElement('canvas').getContext('webgl2');
      for (const [v,f] of data) {
        const p=gl.createProgram();
        for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]) {
          const shader=gl.createShader(type);
          gl.shaderSource(shader,src);gl.compileShader(shader);
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
          gl.attachShader(p,shader);
        }
        gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
        if(f.includes('uBenMap') && !gl.getUniformLocation(p,'uBenMap')) throw Error('Missing district light map');
      }
    },pairs);
    console.log('PASS WebGL2 compile and link on all '+pairs.length+' lighting variants');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
