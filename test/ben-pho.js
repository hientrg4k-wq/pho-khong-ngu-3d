// Real map, parking geometry, shelf transforms, sight lines and collision grid.
'use strict';
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..','src',n+'.js'),'utf8');
const game=read('2-game'), gl=read('3a-gl'), pv=read('6zn-phoviet');
const sources=[read('0-config'), read('1-core'),'const P={};',game.slice(game.indexOf('function canEnter('),game.indexOf('function tryAction(')),gl.slice(gl.indexOf('const COL ='),gl.indexOf('/* ---------- GL plumbing')),
  gl.split('\n').find(l=>l.startsWith('const mat =')),read('3x-plants'),read('3b-scene'),
  read('3y-props'),read('3y7-nhaviet'),read('3y5-baixe'),read('3y6-ben'),
  pv.slice(pv.indexOf('const PV_STAR'),pv.indexOf('function buildPhoViet'))];
function verify() {
  assert.equal(benWeight(START.x,START.y),1);
  assert.equal(benWeight(2450,3543),1);
  assert.equal(benWeight(2926,3450),1);
  assert.ok(benWeight(2926,3425)>.4 && benWeight(2926,3425)<.6);
  assert.equal(benWeight(2926,3400),0);
  assert.equal(benWeight(5000,3520),0);
  assert.equal(benWeight(NaN,NaN),0);
  assert.ok(benWeight(2260,3586)>.1 && benWeight(2260,3586)<1);
  assert.equal(regAt(6,8).type,'parking');
  const hatch={x:2831,y:3621,a:Math.PI/2,d:{L:33,W:15.6},speed:0};
  const suv={x:2863,y:3621,a:Math.PI/2,d:{L:48.2,W:19.6},speed:0};
  vehicles.push(suv,hatch);
  P.x=hatch.x+14; P.y=hatch.y;
  assert.equal(nearestEnterable(),hatch);
  P.x=suv.x-12;
  assert.equal(nearestEnterable(),suv);
  suv.wreck=true;
  assert.equal(nearestEnterable(),hatch);
  vehicles.length=0;
  assert.ok(solidAt(2985,3664)); assert.ok(!solidAt(2985,3664,true));
  for(let y=3667;y<=3703;y++) {
    for(let x=2988;x<=2999;x++) assert.ok(!solidAt(x,y),'Blocked staff exit '+[x,y]);
  }
  for(const [x,y] of [[2976,3666],[2976,3640],[2976,3700],[2936,3666],[2938,3692],[2966,3746.75],[2861,3702]])
    assert.ok(!solidAt(x,y)&&!circAt(x,y,2.1),'Blocked actor position '+[x,y]);
  for(const b of regAt(6,8).bays) assert.ok(!solidAt(b.x+15,b.y+27));
  benStreet(); benWindow(chunkAt(2445,3586).g,(u,d,h)=>[2445+u,h,3586-d],16,836);
  assert.ok(SIGN3.list.length>=6 && SIGN3.y+SIGN3.row<SIGN_H);
  let total=0;
  for(const ch of CH3.list)for(const m of Object.values(ch.g)){
    assert.ok(m.P.every(Number.isFinite)); assert.ok(m.I.subarray(0,m.ic).every(n=>n<m.vc));
    if(m.U)assert.ok(m.U.every(Number.isFinite)); total+=m.ic/3;
  }
  assert.ok(total>1500 && total<12000);
  const water=regAt(6,7);
  assert.equal(water.type,'water');
  const before=solids.length;
  buildRegion(water);
  assert.equal(solids.length,before);
  assert.deepEqual(LAMPHALO.map(p=>p.x),[2315,2560,2805,2980]);
  assert.ok(LAMPHALO.every(p=>p.z<=water.in.y1 && p.y>50));
  for(let x=2280;x<=3050;x+=5) {
    assert.ok(solidAt(x,3453) && !solidAt(x,3466),'Quay edge and clear footpath at '+x);
    assert.ok(!solidAt(x,3497),'Westbound lane at '+x);
  }
  let quay=-total;
  for(const ch of CH3.list)for(const m of Object.values(ch.g)) {
    assert.ok(m.P.every(Number.isFinite) && m.I.subarray(0,m.ic).every(n=>n<m.vc));
    quay+=m.ic/3;
  }
  assert.ok(quay>1500 && quay<5000);
  buildRegion(regAt(4,7));
  assert.equal(LAMPHALO.length,4,'No duplicate lamps on adjacent banks');
  console.log('PASS Bến 07, triangles',total,'quay',quay,'phone',LOWEND,'detailed',PHONE_HI);
}
const run=Function('assert','LOWEND','PHONE_HI','document','window','PRD',sources.join('\n')+'\n('+verify.toString()+')()');
for(const [mobile,hi] of [[false,false],[true,true],[true,false]])
  run(assert,mobile,hi,{body:{classList:{add(){}}}},{},{});
