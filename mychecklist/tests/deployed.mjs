// Public files only. No browser storage or private data leaves the device.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {VERSION} from '../../docs/mychecklist/model.js';
import assert from 'node:assert/strict';
const hash=data=>createHash('sha256').update(data).digest('hex');
const raw='https://raw.githubusercontent.com/keyroul2001-star/app-downloads/main/mychecklist/';
const site='https://keyroul2001-star.github.io/app-downloads/mychecklist/';
const urls=[
  [raw+'latest.json','mychecklist/latest.json'],
  [raw+'MyChecklist-'+VERSION+'.apk','mychecklist/MyChecklist-'+VERSION+'.apk'],
  ...['index.html','sw.js','manifest.webmanifest','app.js','model.js','art/icon.png'].map(f=>[site+(f==='index.html'?'':f),'docs/mychecklist/'+f])
];
const pending=new Map(urls);
for(let i=0;i<16 && pending.size;i++){
 await Promise.all([...pending].map(async([url,path])=>{
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'});
   if(!res.ok)throw Error(String(res.status));
   if(hash(Buffer.from(await res.arrayBuffer()))!==hash(await readFile(path)))throw Error('bytes not current');
   pending.delete(url);console.log('PASS deployed',url);
  }catch(e){console.log('Waiting for',path,e.message)}
 }));
 if(pending.size)await new Promise(ok=>setTimeout(ok,15000));
}
assert.equal(pending.size,0,'Files still pending: '+[...pending.values()].join(', '));
