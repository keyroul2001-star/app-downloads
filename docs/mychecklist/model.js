export const VERSION='1.1.0', BUILD=5;
export const id=()=>crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
import {icons,suggestKitIcon} from './icons.js';
export {icons};
export const templates=[
 ['Barang perlu dibawa ke kursus','bag',[['MyKad','Dokumen',4],['Surat tawaran','Dokumen',5],['Kemeja putih','Pakaian','kemeja-putih',2],['Seluar slack hitam','Pakaian','slack-hitam'],['Kasut hitam','Pakaian','kasut-kulit'],['Pengecas telefon','Elektronik',9]]],
 ['Kerja',0,[['Kad pekerja','Dokumen',4],['Buku nota','Alat tulis','pad-nota'],['Pen','Alat tulis','alat-tulis'],['Pengecas telefon','Peralatan',9],['Kamera','Peralatan',11]]],
 ['Balik kampung',1,[['MyKad','Dokumen',4],['Tiket perjalanan','Dokumen',5],['Baju','Pakaian',6,3],['Seluar','Pakaian',7,2],['Kasut','Pakaian',8],['Pengecas telefon','Keperluan',9],['Tuala','Keperluan','tuala'],['Beg pakaian','Keperluan',1]]],
 ['Barang dapur',2,[['Beras','',2],['Telur','',2],['Roti','',2],['Susu','',2],['Minyak masak','',2]]]
];
export function template(n){
 const [name,icon,raw]=templates[n];
 return {id:id(),name,icon,pin:false,closed:[],items:raw.map(([name,cat,icon,q=1])=>({id:id(),name,cat,icon,q,done:false}))};
}
export function copyFolder(f){
 return {...f,id:id(),name:(f.name.slice(0,89)+' (salinan)'),pin:false,closed:[],items:f.items.map(i=>({...i,id:id(),done:false}))};
}
export function stats(f){
 const n=f.items.length, ready=f.items.reduce((a,i)=>a+Number(i.done),0);
 return {n,ready,left:n-ready,pct:n?Math.round(100*ready/n):0,complete:n>0&&n===ready};
}
export function filtered(f,filter){
 return f.items.filter(i=>filter===0||i.done===(filter===2));
}
export function groups(f,filter){
 const cats=new Map();
 for(const item of filtered(f,filter)){
  if(!cats.has(item.cat))cats.set(item.cat,[]);
  cats.get(item.cat).push(item);
 }
 return [...cats];
}
export const autoIcon=s=>{
 const match=suggestKitIcon(s);if(match)return match;
 const hints=[/kerja|briefcase/,/beg|bagasi/,/dapur|roti|beras|telur|susu|makanan|air minum/,/buku|fail|folder/,/kad|lesen|passport|pasport|mykad/,/tiket|resit|dokumen|sijil|surat|salinan|borang/,/baju|kemeja|tuala|shirt/,/seluar|slack|jean/,/kasut|stokin|selipar/,/caj|cas|pengecas|powerbank|kabel|charger|telefon/,/kotak|parcel/,/kamera|camera/];
 const i=hints.findIndex(r=>r.test(s.toLowerCase()));
 return i<0?3:i;
};
export function validate(data){
 const fail=()=>{throw new Error('Fail sandaran MyChecklist tidak sah.')};
 if(!data||data.format!==1||!Array.isArray(data.folders))fail();
 const used=new Set();
 const identity=v=>{if(typeof v!=='string'||!/^[-a-zA-Z0-9_]{5,80}$/.test(v)||used.has(v))fail();used.add(v);return v};
 const str=(v,len,empty=false)=>{if(typeof v!=='string'||v.length>len||(!empty&&!v.trim()))fail();return v};
 const bool=v=>typeof v==='boolean'?v:fail(), photo=v=>icons.includes(v)?v:fail();
 return data.folders.map(f=>{
  if(!Array.isArray(f.items)||!Array.isArray(f.closed))fail();
  return {id:identity(f.id),name:str(f.name,100),pin:bool(f.pin),icon:photo(f.icon),closed:f.closed.map(c=>str(c,50,true)),items:f.items.map(i=>{
   if(!Number.isInteger(i.q)||i.q<1||i.q>9999)fail();
   return {id:identity(i.id),name:str(i.name,140),cat:str(i.cat,50,true),done:bool(i.done),icon:photo(i.icon),q:i.q};
  })};
 });
}
export function swipeTarget(current,delta,speed,width,total){
 const dir=Math.abs(speed)>.5?Math.sign(speed):Math.abs(delta)>width*.23?Math.sign(delta):0;
 return Math.max(0,Math.min(total-1,current-dir));
}
