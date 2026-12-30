// Run with node test/ben-life.js. Simulate the real pedestrian state machine,
// movement, collision map and parking bays, without a renderer or audio device.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..','src',n+'.js'),'utf8');
const life=read('6zj-citylife'),combat=read('6-combat');
const sources=[read('0-config'), read('1-core'), read('1m-tocdo'), read('3y6-ben'),
  life.slice(0,life.indexOf('/* ---------- placement')),
  life.slice(life.indexOf('function clDress')),
  combat.slice(combat.indexOf('function panicAround'),combat.indexOf('// a cut or thrust'))];
function verify() {
  const [cafe,gate,rice,garage,noodles]=BEN_CREWS;
  const slot=(v,i=0)=>v.peds.find(p=>p.job.slot===i);
  const frames=(n,inspect=()=>{})=>{
    for(let f=0;f<n;f++) {
      const dt=1/30;
      G.t+=dt;
      for(const p of peds) if (p.state==='job') {
        pedUpdate(p,dt); pedMind(p,dt); inspect(p);
        assert.ok(!solidAt(p.x,p.y) && !circAt(p.x,p.y,2.1),'obstacle '+[p.job.V.k,p.x,p.y]);
        for(const q of peds) if(q!==p && q.state==='job') assert.ok(dist2(q.x,q.y,p.x,p.y)>=5.8**2);
      }
      clTick(dt);
    }
  };
  for(const b of regAt(6,8).bays)
    vehicles.push({x:b.x+15,y:b.y+27,d:{W:20,L:48},a:Math.PI/2});
  const history=new Set();
  const collect=p=>history.add([p.job.V.k,p.job.slot,p.job.stage].join('/'));
  const stages=(k,i,list)=>{for(const stage of list.split(' ')) {
    const name=[k,i,stage].join('/'); assert.ok(history.has(name),name);
  }};
  frames(30*40,collect);
  assert.equal(CL.n,LOWEND?5:7);
  assert.ok(slot(gate).job.sit);
  for(let i=1;i<=(LOWEND?1:2);i++) stages('coffee',i,'browse approach order pay collect carry break leave');
  stages('coffee',0,'prep listen receive pour');
  stages('gate',0,'watch'); stages('garage',0,'walk sweep');
  stages('rice',0,'kitchen');
  if(!LOWEND) stages('rice',1,'visit pay meal return');
  assert.ok(lines.includes('Cà phê của em đây!'));
  const staff=slot(cafe);
  assert.equal(staff.look.shirt,'#f4e2be');
  benCrash(88,cafe.x,cafe.y);
  assert.equal(cafe.alarm,0);
  benCrash(140,cafe.x,cafe.y);
  assert.equal(staff.emo,'surprised'); assert.equal(cafe.order,null);
  assert.equal(slot(gate).job.sit,false); assert.equal(rice.alarm,0);
  frames(90,collect);
  assert.equal(staff.job.stage,'hide');
  assert.ok(staff.y>3700);
  panicAround(cafe.x,cafe.y,130);
  assert.equal(staff.job.stage,'hide');
  frames(240,collect); assert.equal(staff.job.stage,'hide');
  frames(240,collect);
  assert.equal(staff.job.stage,'prep');
  stages('coffee',0,'startle flee hide return');
  assert.ok(slot(gate).job.sit);
  P.aiming=true; frames(18); P.aiming=false;
  assert.ok(cafe.alarm>G.t && !cafe.order);
  G.clock=8*60; frames(30*20,collect);
  assert.equal(rice.peds.length,0); stages('noodles',0,'visit pay meal return');
  assert.equal(garage.peds.length,1);
  G.clock=1; frames(20); assert.deepEqual(peds,[slot(gate)]);
  G.clock=17*60;
  const blocking={x:2936,y:3666,d:{W:18,L:46},a:0};
  vehicles.push(blocking); frames(20);
  assert.equal(slot(cafe,1),undefined); vehicles.pop();
  frames(90);
  const customer=slot(cafe,1);
  assert.equal(cafe.order,customer);
  clQuit(customer);
  assert.equal(cafe.order,null);
  peds.splice(peds.indexOf(customer),1);
  frames(30*50); assert.ok(slot(cafe,1));
  cafe.order={}; frames(20);
  assert.ok(!cafe.order || cafe.peds.includes(cafe.order));
  assert.ok(PSAY.scared && PSAY.surprised);
  knockPed(slot(cafe),null,1,0,80); frames(20);
  assert.equal(slot(cafe),undefined); assert.ok(cafe.alarm>G.t);
  peds.length=0; G.t=0; frames(20);
  assert.ok(slot(cafe)); assert.equal(cafe.alarm,0);
  VO.mv={}; frames(20); VO.mv=null;
  assert.ok(cafe.alarm>G.t);
  ZG.on=true; frames(20); assert.equal(peds.length,0);
  ZG.on=false; G.t=0; frames(20); assert.ok(slot(cafe));
  P.x=1650; frames(20); assert.equal(peds.length,0);
  P.x=2899; frames(20); assert.ok(slot(gate));
  CL.on=false; frames(1); assert.equal(CL.n,0); assert.equal(peds.length,0);
  console.log('PASS Bến 07 life, low-end',LOWEND,history.size,'stages');
}
const mocks=`
const P={x:2899,y:3667,hp:100,active:true,aim:0},cam=P,G={t:0,state:'play',clock:17*60,rain:0};
const VO={},CUT={},ZG={},HORDE={},lines=[];
const wkPed=()=>{},inView=()=>false,gunAiming=()=>P.aiming,voxPick=a=>a[0],voxEnt=(p,s)=>{lines.push(s);return 0};
`;
const run=Function('assert','LOWEND','document','window',sources.join('\n')+mocks+'\n('+verify.toString()+')()');
for(const mobile of [false,true])run(assert,mobile,{body:{classList:{add(){}}}},{});
