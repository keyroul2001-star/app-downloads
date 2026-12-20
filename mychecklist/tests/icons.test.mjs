import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {autoIcon,copyFolder,template,validate,icons} from '../../docs/mychecklist/model.js';
import {iconGroups,iconLabels,kitIds,searchIcons} from '../../docs/mychecklist/icons.js';
import {badges,slots} from '../../docs/mychecklist/library.js';

const labels=[
 ['Gambar Passport (4)','foto-pasport'],['sign pengetua','pengetua'],['sign copy doc','sah-salinan'],
 ['Kemeja Putih Lengan Panjang','kemeja-putih'],['Slack Hitam','slack-hitam'],['Kasut Kulit','kasut-kulit'],
 ['Stokin Hitam','stokin'],['Tali Pinggang Hitam','tali-pinggang'],['Baju Batik','batik'],
 ['Seluar Track','seluar-trek'],['Kasut Sukan','kasut-sukan'],['Tshirt Berkolar','polo'],
 ['Pakaian Solat','pakaian-solat'],['Boxer','boxer'],['Ubat ubatan','ubat'],['Tuala','tuala'],
 ['Alat Tulis','alat-tulis'],['Selipar','selipar'],['Baldi & dll','baldi'],['Klip Kertas','klip-kertas'],
 ['Cash Rm110','tunai'],['pad','pad-nota'],['jarum benang','jahitan'],['sokok','songkok'],['samping','samping'],
 ['marker','marker'],['minyak angin','minyak-angin'],['minyak luka','minyak-luka']
];
test('All 28 item names suggest the corresponding icon without changing generic fallback IDs',()=>{
 assert.equal(icons.length,219);
 assert.deepEqual(icons.slice(0,14),['bag',0,1,2,3,4,5,6,7,8,9,10,11,'travel']);
 assert.deepEqual(iconGroups.map(([,items])=>items.length),[14,14,14,14,14,14,12,11,...Array(7).fill(16)]);
 assert.deepEqual(kitIds,new Set(labels.map(([,id])=>id)));
 for(const [name,id] of labels){
  assert.equal(autoIcon(name),id,name);
  assert.equal(autoIcon(iconLabels.get(id)),id);
 }
 for(const [name,id] of [['MyKad',4],['Pasport',4],['Surat tawaran',5],['Baju',6],['Pengecas telefon',9],['iPad','tablet'],['Minyak masak','minyak-masak']])assert.equal(autoIcon(name),id);
});
test('Two selectable badges and all 63 new items use distinct labels and verified offline sheets',()=>{
 assert.equal(slots.size,63);
 assert.deepEqual([...slots.values()],Array.from({length:63},(_,i)=>i));
 assert.deepEqual(icons.slice(42,107),[...badges,...slots.keys()]);
 assert.deepEqual(searchIcons('AaDK'),badges);
 for(const id of icons.slice(42)){
  const name=iconLabels.get(id);
  assert.equal(autoIcon(name),id,name);
  assert.ok(searchIcons(name).has(id),name);
 }
 for(const [name,id] of [['Kursus PLAK','aadk-3d'],['logo aadk','aadk-3d'],['bantal travel','bantal-leher'],['kabel telefon','kabel-usb'],['tuala wanita','pad-wanita'],['ubat gigi','ubat-gigi'],['Salinan sijil',5],['airpods','fon-telinga']])assert.equal(autoIcon(name),id,name);
 assert.equal(searchIcons('zzzzxy').size,0);
 assert.ok(searchIcons('laptop').has('komputer-riba'));
 const root=new URL('../../docs/mychecklist/',import.meta.url);
 const sw=readFileSync(new URL('sw.js',root),'utf8');
 const hashes=JSON.parse(sw.match(/^const HASHES=(.*?), META=/)[1]);
 const files=new Set();
 for(const n of [1,2,3,4,5,6,7,...badges]){
  const file='art/plus/'+n+'.webp',bytes=readFileSync(new URL(file,root));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
  files.add(hashes[file]);
 }
 assert.equal(files.size,9);
});
test('Each new ID resolves to a distinct WebP in the verified offline cache',()=>{
 const art=new URL('../../docs/mychecklist/art/kit/',import.meta.url);
 const sw=readFileSync(new URL('../../docs/mychecklist/sw.js',import.meta.url),'utf8');
 const hashes=JSON.parse(sw.match(/^const HASHES=(.*?), META=/)[1]);
 const seen=new Set();
 assert.equal(readdirSync(art).length,28);
 for(const id of kitIds){
  const bytes=readFileSync(new URL(id+'.webp',art));
  const hash=createHash('sha256').update(bytes).digest('hex');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(hashes['art/kit/'+id+'.webp'],hash);
  seen.add(hash);
 }
 assert.equal(seen.size,28);
});
test('Mixed old and new folder and item icons round-trip with quantities and check state intact',()=>{
 const folders=icons.map((icon,i)=>{
  const f=template(0);f.icon=icon;
  f.items[0].icon=icon;f.items[0].done=i%2===1;
  f.items[1].icon=0;
  assert.equal(copyFolder(f).icon,icon);
  return f;
 });
 assert.deepEqual(validate(JSON.parse(JSON.stringify({format:1,folders}))),folders);
 for(const invalid of ['../icon','kit/marker','0',12,null]){
  folders[0].items[0].icon=invalid;
  assert.throws(()=>validate({format:1,folders}));
 }
});

import {collectionSlots,collection} from '../../docs/mychecklist/collection.js';
test('112 extra choices are searchable, uniquely mapped and available offline',()=>{
 const assets=new URL('../../docs/mychecklist/',import.meta.url);
 const worker=readFileSync(new URL('sw.js',assets),'utf8');
 const hashes=JSON.parse(worker.match(/^const HASHES=(.*?), META=/)[1]);
 assert.deepEqual([...collectionSlots.keys()],icons.slice(107));
 assert.equal(collectionSlots.size,112);
 assert.deepEqual([...collectionSlots.values()],Array.from({length:112},(_,i)=>i));
 assert.equal(new Set(iconLabels.values()).size,219);
 for(const id of icons){
  const label=iconLabels.get(id);
  assert.equal(autoIcon(label),id,label);
  assert.equal(autoIcon('2x '+label+' (1)'),id,label);
  assert.ok(searchIcons(label).has(id),label);
 }
 const unique=new Set();
 for(const [i,[,items]] of collection.entries()){
  const file='art/more/'+(i+1)+'.webp',data=readFileSync(new URL(file,assets));
  assert.equal(data.toString('ascii',8,12),'WEBP');
  const hash=createHash('sha256').update(data).digest('hex');
  assert.equal(hashes[file],hash);unique.add(hash);
  for(const [id,,words] of items)for(const name of words.split('|')){
   assert.equal(autoIcon(name),id,name);
   assert.equal(autoIcon('2x '+name+' (1)'),id,name);
   assert.ok(searchIcons(name).has(id),name);
  }
 }
 assert.equal(unique.size,7);
});
test('Specific Malay and English phrases outrank generic items and partial words',()=>{
 for(const [name,icon] of [['Charger Phone',9],['CHARGER iPhone 18 Pro Max',9],['Phone Charger 65W',9],['Phone Case','sarung-telefon'],['kabel charger phone','kabel-usb'],['Casing HP','sarung-telefon'],['ubat gigi','ubat-gigi'],['ubat mata','ubat-mata'],['ubat','ubat'],['2x Tisu Basah','tisu-basah'],['bawang putih 1kg','bawang-putih'],['ring-light untuk live','lampu-cincin'],['Pencil Case','bekas-pensel'],['Pen Drive','pemacu-usb'],['set pen penanda','marker'],['kasut sukan hitam','kasut-sukan'],['T-shirt berkolar','polo'],['Gambar PASSPORT 4 keping','foto-pasport'],['tempera',3],['Kerja',0],['salinan MyKad',4],['Pensel (3)','pensel'],['1 x kopiah','kopiah'],['walkie talkie',3]]){
  assert.equal(autoIcon(name),icon,name);
 }
});
