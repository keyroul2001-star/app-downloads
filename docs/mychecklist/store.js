import {validate} from './model.js';
export const native=window.MyChecklistNative;
let db, rev=0, queue=Promise.resolve(), pending=0, error=false, serial=0, failedSave=false, edits=0;
const calls=new Map();
window.mcReply=(n,ok,val)=>{
 const promise=calls.get(n);
 if(!promise)return;
 calls.delete(n);
 if(ok)promise.resolve(val);else promise.reject(new Error(val));
};
export function call(method,data={}){
 return new Promise((resolve,reject)=>{
  const key=++serial;
  calls.set(key,{resolve,reject});
  try{native.request(key,method,JSON.stringify(data))}catch(e){calls.delete(key);reject(e)}
 });
}
async function open(){
 if(db)return db;
 return new Promise((ok,fail)=>{
  const req=indexedDB.open('mychecklist-offline-v1',1);
  req.onupgradeneeded=()=>{req.result.createObjectStore('folders');req.result.createObjectStore('meta')};
  req.onblocked=()=>fail(Error('Tutup tetingkap MyChecklist yang lain dan cuba lagi.'));
  req.onerror=()=>fail(req.error);
  req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db.close();db=null};ok(db)};
 });
}
async function readWeb(){
 const conn=await open();
 return new Promise((ok,fail)=>{
  const tx=conn.transaction(['folders','meta']);
  const head=tx.objectStore('meta').get('head'),all=tx.objectStore('folders').getAll();
  tx.onabort=()=>fail(tx.error);
  tx.oncomplete=()=>{
   const {revision=0,order=[]}=head.result||{};
   const byId=new Map(all.result.map(f=>[f.id,f]));
   if(byId.size!==order.length)return fail(Error('Rekod tidak sepadan.'));
   ok({revision,format:1,folders:order.map(id=>byId.get(id))});
  };
 });
}
async function writeWeb(diff){
 const conn=await open();
 return new Promise((ok,fail)=>{
  const tx=conn.transaction(['folders','meta'],'readwrite');
  const meta=tx.objectStore('meta'), store=tx.objectStore('folders'),head=meta.get('head');
  let conflict=false;
  head.onsuccess=()=>{
   if((head.result?.revision||0)!==diff.revision){conflict=true;tx.abort();return}
   if(diff.all)store.clear();
   for(const id of head.result?.order||[])if(!diff.order.includes(id))store.delete(id);
   for(const f of diff.changes)store.put(f,f.id);
   meta.put({revision:diff.revision+1,order:diff.order},'head');
  };
  tx.oncomplete=()=>ok(diff.revision+1);
  tx.onabort=()=>fail(Error(conflict?'CONFLICT':'Simpanan gagal'));
 });
}
export async function read(onlyIfIdle=false,accept=()=>true){
 const start=edits;
 const data=native?await call('read'):await readWeb();
 if(onlyIfIdle&&(edits!==start||busy()||!accept()))return null;
 const result=validate(data);
 rev=data.revision;
 return result;
}
export const busy=()=>pending>0||error;
export const flush=async()=>{await queue;if(error||failedSave)throw Error('Simpanan belum selesai')};
export function save(folders,changed,onError,onSuccess,committed){
 edits++;
 const copy=window.structuredClone||((x)=>JSON.parse(JSON.stringify(x)));
 const diff={changes:copy(changed?[changed]:folders),all:!changed,order:folders.map(f=>f.id)};
 pending++;
 queue=queue.then(async()=>{
  if(error)return;
  diff.revision=rev;
  rev=native?await call('write',diff):await writeWeb(diff);
  failedSave=false;
  committed?.();
 }).catch(e=>{error=e;failedSave=e.message!=='CONFLICT'}).finally(async()=>{
  if(--pending)return;
  if(error){
   const cause=error;
   try{await onError(cause)}finally{error=false}
  }else onSuccess?.();
 });
 return queue;
}
