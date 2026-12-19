import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFolder,template,stats,filtered,validate,groups} from '../../docs/mychecklist/model.js';

test('An empty, partial and completed checklist show different readiness',()=>{
 const f=template(0);
 assert.deepEqual(stats({...f,items:[]}),{n:0,ready:0,left:0,pct:0,complete:false});
 for(const [k,item] of f.items.entries()){
  item.done=true;
  assert.equal(stats(f).n,6);
  assert.equal(stats(f).left,5-k);
  assert.equal(stats(f).complete,k===5);
  assert.equal(filtered(f,1).length,5-k);
  assert.equal(filtered(f,2).length,k+1);
 }
 assert.equal(stats(f).pct,100);
 f.items[1].done=false;
 assert.equal(stats(f).complete,false);
 assert.equal(stats(f).pct,83);
});

test('Copied templates keep contents but never share IDs, checks, pins or category state',()=>{
 const folders=Array.from({length:4},(_,i)=>template(i));
 for(const f of folders){
  f.items[0].done=true;
  f.closed.push(f.items[0].cat);
  f.pin=true;
  const other=copyFolder(f);
  assert.equal(other.pin,false);
  assert.deepEqual(other.closed,[]);
  assert.equal(stats(other).ready,0);
  assert.equal(other.items.length,f.items.length);
  assert.deepEqual(other.items.map(i=>[i.name,i.cat,i.icon,i.q]),f.items.map(i=>[i.name,i.cat,i.icon,i.q]));
  validate({format:1,folders:[...folders,other]});
  other.items[0].name='Suntingan';
  assert.notEqual(f.items[0].name,other.items[0].name);
 }
});

test('Unusual names and quantities survive valid backup and grouping',()=>{
 const f=template(0);
 f.name='Kursus 📌';
 f.items[2].name='Baju <putih> & tuala';
 f.items[2].q=9999;
 f.items[2].cat='__proto__';
 const obj=JSON.parse(JSON.stringify({format:1,folders:[f]}));
 assert.deepEqual(validate(obj),[f]);
 assert.equal(groups(f,0).find(([k])=>k==='__proto__')[1][0],f.items[2]);
 for(const invalid of [{q:0},{q:10000},{q:1.5},{done:1},{cat:3},{id:f.id},{id:'bad/id'},{name:' '},{icon:'other'}]){
  const bad=structuredClone(obj);
  Object.assign(bad.folders[0].items[2],invalid);
  assert.throws(()=>validate(bad));
 }
});
