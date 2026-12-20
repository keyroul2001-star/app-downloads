import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categories,categoryGroups,categoryOptions,suggestions} from '../../docs/mychecklist/categories.js';
import {icons,template,validate,groups} from '../../docs/mychecklist/model.js';

test('144 distinct offline categories in 12 groups fit the existing backup format',()=>{
 assert.equal(categoryGroups.length,12);
 assert.equal(categories.length,144);
 assert.equal(new Set(categories.map(n=>n.toLowerCase().trim())).size,categories.length);
 for(const [,icon,items] of categoryGroups){
  assert.ok(icons.includes(icon));assert.equal(items.length,12);
  for(const label of items)assert.ok(label.trim()===label&&label.length>0&&label.length<=50);
 }
 const folder=template(0);
 folder.items=categories.map((cat,i)=>({...folder.items[0],id:'item_'+i,cat}));
 assert.deepEqual(validate({format:1,folders:[folder]}),[folder]);
 assert.equal(groups(folder,0).length,144);
 const sw=readFileSync(new URL('../../docs/mychecklist/sw.js',import.meta.url),'utf8');
 assert.ok(sw.includes('"categories.js":'));
});
test('Name suggestions are optional and work for clothing, documents and personal items',()=>{
 assert.deepEqual(suggestions(' Kasut KULIT '),['Kasut','Pakaian']);
 for(const [name,first] of [['Kemeja putih','Pakaian formal'],['Salinan sijil','Salinan disahkan'],['Gambar pasport','Gambar pasport'],['ubat gigi','Penjagaan mulut'],['Pengecas telefon','Pengecas dan kabel'],['Baju sukan','Pakaian sukan'],['Buku nota','Buku dan nota'],['AADK','Kursus']])
  assert.equal(suggestions(name)[0],first);
 for(const label of categories)assert.equal(suggestions(label)[0],label);
 const empty={items:[]},options=categoryOptions(empty,[empty],'','');
 assert.equal(options.quick.length,4);assert.equal(options.used.length,0);
 for(const label of categories){
  const {matches,create}=options.search(label.toUpperCase());
  assert.equal(create,false);assert.equal(matches[0],label);
 }
});
test('Existing custom labels and spelling take priority and do not modify folders',()=>{
 const current={items:[{cat:'kaSut'},{cat:'Pasukan A'},{cat:''}]},other={items:[{cat:'Kasut'},{cat:'Kerja & Pejabat'},{cat:'文具'}]};
 const folders=[other,current],before=JSON.stringify(folders);
 const {quick,search,used,custom,groups}=categoryOptions(current,folders,'','kasut kulit');
 assert.deepEqual(quick.slice(0,2),['kaSut','Pakaian']);
 assert.equal(groups[0][2][1],'kaSut');
 assert.equal(used.length,4);assert.equal(custom.length,3);
 assert.equal(search('KASUT').matches[0],'kaSut');
 assert.equal(search('kerja   & pejabat').create,false);
 assert.equal(search('文具').create,false);
 assert.equal(search('pejabat kerja').matches[0],'Kerja & Pejabat');
 assert.equal(search('Baharu').create,true);
 assert.deepEqual(search('Kursus edisi Mei'),{matches:[],create:true});
 assert.deepEqual(search('kasut'),{matches:['kaSut'],create:false});
 assert.equal(search('   ').create,false);
 assert.equal(categoryOptions(current,folders,'Draf','kasut').quick[0],'Draf');
 assert.equal(JSON.stringify(folders),before);
});
