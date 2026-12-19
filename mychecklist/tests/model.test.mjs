import test from 'node:test';
import assert from 'node:assert/strict';
import {stats,filtered,copyFolder,template,validate,groups,swipeTarget} from '../../docs/mychecklist/model.js';
test('Counts use rows even when quantity = 2',()=>{
 const f=template(0);
 [0,1,4].forEach(k=>f.items[k].done=true);
 assert.deepEqual(stats(f),{n:6,ready:3,left:3,pct:50,complete:false});
 assert.deepEqual(filtered(f,1).map(i=>i.name),['Kemeja putih','Seluar slack hitam','Pengecas telefon']);
 assert.equal(groups(f,1).length,2);
 f.items[2].done=true;assert.equal(stats(f).pct,67);
 const c=copyFolder(f);assert.equal(stats(c).ready,0);assert.notEqual(c.items[0].id,f.items[0].id);
 assert.equal(stats({items:[]}).complete,false);
});
test('Import checks identity, quantities and schema',()=>{
 const f=template(0),data={format:1,folders:[f]};
 assert.deepEqual(validate(data),[f]);
 assert.throws(()=>validate({...data,format:2}));assert.throws(()=>validate({format:1,folders:[f,f]}));
 f.items[0].q=-1;assert.throws(()=>validate(data));
});
test('One folder per swipe and reversed direction',()=>{
 for(let i=0;i<100;i++){
  assert.equal(swipeTarget(1,-300,-1,390,4),2);assert.equal(swipeTarget(2,300,.9,390,4),1);
 }
 assert.equal(swipeTarget(0,300,1,390,4),0);assert.equal(swipeTarget(3,-300,-1,390,4),3);
 assert.equal(swipeTarget(1,-45,-.2,390,4),1);assert.equal(swipeTarget(1,-135,.9,390,4),0);
});
