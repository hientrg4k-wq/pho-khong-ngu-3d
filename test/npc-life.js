// node test/npc-life.js — real job updates and pose selection, no GPU or audio.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..','src',n+'.js'),'utf8');
const life=read('6zj-citylife'),dyn=read('3c-dyn');
const sources=[read('0-config'),read('1-core'),read('1m-tocdo'),read('3y6-ben'),
  life.slice(0,life.indexOf('/* ---------- placement')),
  life.slice(life.indexOf('function clDress')),
  read('3l-body').split('\n').find(l=>l.startsWith('const smooth01 =')),
  dyn.slice(dyn.indexOf('function streetPose('),dyn.indexOf('function drawWorldDynamic('))];
const mocks=`
const P={x:1000,y:1600,hp:100,active:true},cam=P,G={t:0,state:'play',clock:17*60,rain:0,money:200};
const VO={},CUT={},ZG={},HORDE={};
const wkPed=()=>{},inView=()=>false,voxPick=a=>a[0],voxEnt=()=>0;
const tcShut=()=>false,clGuestTick=()=>{},hmJob=tcShut,plJob=tcShut,pvJob=tcShut,
  nvJob=tcShut,kmJob=tcShut,kqJob=tcShut,nnJob=tcShut;
`;
function verify() {
  const dt=1/30,player={...P},balance=G.money;
  function check(k,interrupt) {
    // One pavement venue in range. Let the game spawn, seat and schedule its own staff.
    const cafe=k==='cafe', market=k==='cho';
    const V={k,K:CL_KINDS[k],x:1000,y:1500,dx:1,dy:0,nx:0,ny:-1,peds:[],live:false,
      grill:cafe?-33:-60,gw:-8,stalls:[-50,-30,-10,10,30,50],
      tables:(cafe?[-20,4,28]:[-48,-16,16,48]).map(u=>({u,w:cafe?-6:-5.5,toastT:8}))};
    Math.random=mulberry32(17);
    CL.V=[V]; CL.t=G.t=peds.length=0;
    clTick(dt);
    const count=V.peds.length,stages=[];
    let S;
    for(let f=0;f<90/dt;f++) {
      G.t+=dt;
      for(const p of V.peds) { pedUpdate(p,dt); pedMind(p,dt); }
      clTick(dt);
      assert.equal(V.peds.length,count);
      if (!S) S=V.peds.find(p=>p.job.service)?.job.service;
      if (!S) continue;
      const {leader,guest,cook,stage}=S;
      if (!leader.job.service) break;
      for(const p of S.people) assert.ok(p.job.service===S);
      if (stages.at(-1)===stage) continue;
      stages.push(stage);
      if (stage==='prep') assert.equal(cook.act,cafe?'pour':'cook');
      if (stage==='deliver') assert.equal(leader.act,cafe?'carryCup':'serve');
      if (stage==='pay') {
        assert.deepEqual([leader.act,guest.act],market?['give','take']:['take','give']);
        assert.ok(leader.job.attend===guest && guest.job.attend===leader);
        if (interrupt==='quit') {
          clQuit(guest);
          assert.equal(guest.job,null); assert.equal(guest.state,'return');
          assert.ok(!V.peds.includes(guest) && peds.includes(guest));
          break;
        }
        if (interrupt==='close') {
          G.clock=3*60; CL.t=0; clTick(dt); G.clock=17*60;
          assert.ok(!V.live && !V.peds.length && S.people.every(p=>!peds.includes(p)));
          break;
        }
      }
    }
    assert.ok(S,k+' service never started, LOWEND='+LOWEND+' roles='+V.peds.map(p=>p.job.role));
    assert.ok(S.people.every(p=>!p.job || (!p.job.service && !p.job.attend)),k+' stale order');
    if (interrupt) assert.equal(stages.at(-1),'pay');
    else {
      assert.equal(stages.join(' '),market?'ask reply pay collect':
        'approach order confirm pickup prep load deliver serve pay return');
      if (!market) {
        assert.equal(S.guest.act,cafe?'drink':'eat');
        assert.ok(S.guest.job.servedUntil>G.t);
      }
    }
    assert.deepEqual(P,player); assert.equal(G.money,balance);
    clDismiss(V);
  }
  for(const kind of ['cafe','nhau','cho']) check(kind);
  check('cafe','quit'); check('cho','close');

  // Trigger the real two-person encounter, then observe poses without moving either actor.
  peds.length=G.t=0;
  const a=spawnPedFree(10,0),b=spawnPedFree(10,12);
  a.state=b.state='walk'; a.a=a.idleT=0;
  Math.random=()=>0.45;
  pedMind(a,dt);
  assert.ok(a.exchange && a.exchange===b.exchange);
  const pose=p=>streetPose(p,{act:p.act,see:true});
  const simulation=p=>[p.state,p.act,p.holdT,p.actT,p.x,p.y,p.a,p.lx,p.ly,p.panicT];
  const before=peds.map(simulation);
  assert.deepEqual([pose(a).act,pose(b).act],['talk','listen']);
  assert.equal(pose(a).look,Math.PI/2);
  G.t=a.exchange.switchAt;
  assert.deepEqual([pose(a).act,pose(b).act],['listen','talk']);
  const cfg=GAME_CONFIG.streetLife;
  noticeImpact(10,4,6);
  assert.ok(a.exchange.stopped && !b.notice);
  assert.equal(pose(a).act,'flinch'); assert.ok(pose(a).flinch>0);
  assert.equal(pose(a).see,false);
  noticeImpact(8,0,6);
  assert.equal(a.notice.x,10);
  assert.equal(streetPose(a,{act:'hands'}).act,'hands');
  G.t=a.notice.t+(cfg.glance+cfg.recoil)/2;
  assert.equal(pose(a).act,'watch');
  assert.ok(pose(a).look>0 && pose(a).look<Math.PI/2);
  G.t=a.notice.t+cfg.glance+dt;
  assert.equal(pose(a).act,'listen');
  assert.deepEqual(peds.map(simulation),before);
  pedMind(b,dt);
  assert.equal(b.later,null); assert.equal(b.exchange,null);
  console.log('PASS cafe, nhau, market, interrupts, street poses, LOWEND',LOWEND);
}
const run=Function('assert','LOWEND','document','window','Math',sources.join('\n')+mocks+'\n('+verify.toString()+')()');
for(const mobile of [false,true])run(assert,mobile,{body:{classList:{add(){}}}},{},Object.create(Math));
