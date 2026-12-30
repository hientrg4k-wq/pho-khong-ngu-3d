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
