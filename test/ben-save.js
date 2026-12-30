// Run with node test/ben-save.js. The same browser may have both links open.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const read = file => fs.readFileSync(path.join(__dirname,'..','src',file+'.js'),'utf8');
const game = read('2-game'), slots = read('6g-saves');
const slice = (s,a,b) => {
  const i=s.indexOf(a), j=s.indexOf(b,i+1);
  assert.ok(i>=0 && j>i);
  return s.slice(i,j);
};
const init = Function('location','localStorage','saveData',[
  'const ZG={on:false}, P={x:1,y:2,a:0}, G={gang:-1}, MAP_LABELS=[];',
  slice(game,'const BEN_DEMO =','function saveData()'),
  slice(game,'function save()','/* ---------------- main simulation step'),
  slice(slots,'const SLOT_N =','function slotText'),
  'return {save,loadSave,slotRead,slotWrite,gameProgress};'
].join('\n'));
const data = new Map();
const storage = {
  getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,String(v)), removeItem:k=>data.delete(k)
};
const normal = init({search:''},storage,()=>({money:123}));
const visit = init({search:'?ben=1'},storage,()=>({money:456}));
normal.save();
assert.equal(normal.slotWrite(1),true);
normal.gameProgress.setItem('pkn-story','5');
const before = [...data];
visit.save();
visit.gameProgress.setItem('pkn-story','0');
visit.gameProgress.removeItem('pkn-luc');
assert.equal(visit.slotWrite(1),false);
assert.equal(visit.slotRead(1),null);
assert.equal(visit.loadSave(),null);
assert.deepEqual([...data],before);
assert.equal(normal.loadSave().money,123);
assert.equal(normal.slotRead(1).money,123);
assert.equal(init({search:'?ben=0'},storage).loadSave().money,123);
const blocked = init({search:''},null,()=>({money:0}));
blocked.save();
assert.equal(blocked.loadSave(),null);
console.log('PASS normal saves, isolated visit, slots, blocked storage');
// Continuation keeps the last safe point across temporary scenes, and only
// checkpoints the main playthrough. A failed write is retried on the next tick.
const simulate=Function('localStorage','assert','location',[
  read('0-config'),slice(game,'const BEN_DEMO =','function saveData()'),
  slice(game,'function save()','/* ---------------- main simulation step'),
  `const G={state:'play',saveT:0,saveAt:performance.now()}, P={x:5,y:6,a:1,active:true},
    ZG={on:false}, WORLD={x0:0,x1:100,y0:0,y1:100}, solidAt=(x,y)=>x===30, circAt=()=>false,
    HOMES={},MK={},CV={},TR={},AER={},KARA={},CLP={},LEO={},MGM={},CUT={};
    let money=400;function saveData(){return {money};}
    autoSaveTick(GAME_CONFIG.autoSave.interval);
    const pos=loadSave().pos;
    assert.deepEqual(pos,{x:5,y:6,a:1});
    for (const [o,key] of [[G,'mission'],[HOMES,'inside'],[LEO,'on'],[CUT,'on'],[AER,'fly']]) {
      P.x++; o[key]=true; money++; assert.ok(saveCheckpoint());
      assert.equal(loadSave().money,money); assert.deepEqual(loadSave().pos,pos); o[key]=false;
    }
    for (const x of [30,-1,NaN,Infinity]) {P.x=x; saveCheckpoint(); assert.deepEqual(loadSave().pos,pos);}
    P.x=21; P.car={boat:true}; saveCheckpoint(); assert.deepEqual(loadSave().pos,pos);
    P.car={}; saveCheckpoint(); assert.equal(loadSave().pos.x,21);
    const before=loadSave();money++;
    G.over='wasted'; assert.equal(saveCheckpoint(),false); G.over=null;
    ZG.on=true; autoSaveTick(30); assert.equal(saveCheckpoint(),false); ZG.on=false;
    G.state='title'; assert.equal(saveCheckpoint(),false);
    assert.deepEqual(loadSave(),before);
    G.state='play'; const store=localStorage.setItem; let attempts=0;
    localStorage.setItem=()=>{attempts++;throw Error('quota');};
    autoSaveTick(30); autoSaveTick(0.1); assert.equal(attempts,1);
    localStorage.setItem=store; autoSaveTick(30); assert.equal(loadSave().money,money);`
].join('\n'));
simulate(storage,assert,{search:''});
console.log('PASS safe position, missions, game over, zombie, title, quota and retry');
