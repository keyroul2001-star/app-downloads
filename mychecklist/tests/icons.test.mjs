import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {autoIcon,copyFolder,template,validate,icons} from '../../docs/mychecklist/model.js';
import {iconGroups,iconLabels,kitIds} from '../../docs/mychecklist/icons.js';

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
 assert.equal(icons.length,42);
 assert.deepEqual(icons.slice(0,14),['bag',0,1,2,3,4,5,6,7,8,9,10,11,'travel']);
 assert.deepEqual(iconGroups.map(([,items])=>items.length),[14,14,14]);
 assert.deepEqual(kitIds,new Set(labels.map(([,id])=>id)));
 for(const [name,id] of labels){
  assert.equal(autoIcon(name),id,name);
  assert.equal(autoIcon(iconLabels.get(id)),id);
 }
 for(const [name,id] of [['MyKad',4],['Pasport',4],['Surat tawaran',5],['Baju',6],['Pengecas telefon',9],['iPad',3],['Minyak masak',3]])assert.equal(autoIcon(name),id);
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
