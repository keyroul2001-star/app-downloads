'use strict';

const backupPicker=document.createElement('input');
backupPicker.type='file';
backupPicker.accept='.json,application/json';
backupPicker.hidden=true;
document.body.append(backupPicker);
backupPicker.onchange=async()=>{
 const file=backupPicker.files[0];backupPicker.value='';
 if(!file)return;
 if(file.size>8388608){backupResult(false);return;}
 if(!confirm(tr('Ganti tetapan dan data tempatan dengan fail ini?','Replace local settings and data with this file?')))return;
 try{restoreBackup(await file.text());}catch{backupResult(false);}
};
function downloadOM(){
 const url=URL.createObjectURL(new Blob([exportBackup()],{type:'application/json'}));
 const a=document.createElement('a');a.download='OM-'+today()+'.json';a.href=url;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}

const worker=location.protocol!=='file:'&&navigator.serviceWorker;
let registration,checking,lastCheck=0;
const pcControl=()=>worker?.controller?.scriptURL===new URL('./sw.js',location.href).href;
let controlled=pcControl(),updateReady=false,offered=false,manualPending=false;
function offerWebUpdate(manual=false){
 if(!updateReady||document.hidden)return;
 const panel=$('#update-dialog');
 if(panel.open||globalThis.omNotices?.active())return;
 if(!manual&&(offered||$('dialog[open]')||document.activeElement?.matches('input,textarea,select')))return;
 offered=true;
 $('#update-title').textContent=tr('Kemas kini tersedia','Update available');
 $('#update-text').textContent=tr('Versi OM baharu sedia dibuka pada PC ini.','A new version of OM is ready on this device.');
 $('#update-apply').textContent=tr('Buka versi baharu','Open the new version');
 openPanel('update-dialog');
}
$('#update-apply').onclick=()=>{
 if(syncBusy()){
  $('#update-text').textContent=tr('Tunggu sync pasukan selesai sebelum membuka versi baharu.','Wait for team sync to finish before opening the new version.');
  return;
 }
 if(updateReady)location.reload();
};
async function checkWebUpdate(manual=false){
 if(updateReady){offerWebUpdate(manual);return;}
 if(!registration){
  if(manual)showNotice(tr('Buka pautan web OM Desktop untuk menyemak kemas kini.','Open OM Desktop online to check for updates.'));
  return;
 }
 const now=Date.now();
 if(!manual&&(document.hidden||now-lastCheck<90000))return;
 lastCheck=now;
 try{
  if(!checking){
   checking=registration.then(async reg=>{await reg.update();return reg;})
    .finally(()=>{checking=null;});
  }
  const reg=await checking;
  if(updateReady){offerWebUpdate(manual);return;}
  if(manual&&(reg.installing||reg.waiting)){
   manualPending=true;
   showNotice(tr('Memuat turun kemas kini…','Downloading the update…'));
  }else if(manual)showNotice(tr('Versi terkini sudah dipasang.','Already up to date.'));
 }catch{
  if(manual)showNotice(tr('Semakan kemas kini gagal. Cuba lagi apabila online.','Update check failed. Try again when online.'));
 }
}
if(worker){
 worker.addEventListener('controllerchange',()=>{
  if(controlled&&pcControl()){
   updateReady=true;
   offerWebUpdate(manualPending);
   manualPending=false;
  }
  controlled=pcControl();
 });
 registration=worker.register('./sw.js',{scope:'./',updateViaCache:'none'});
 registration.catch(()=>showNotice(tr('Mod luar talian belum tersedia.','Offline mode is unavailable.')));
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){offerWebUpdate();checkWebUpdate();}
 });
 document.addEventListener('close',()=>offerWebUpdate(),true);
 globalThis.addEventListener('pageshow',()=>checkWebUpdate());
 globalThis.addEventListener('online',()=>checkWebUpdate());
}
document.addEventListener('click',event=>{
 const action=event.target.closest('[data-pc]')?.dataset.pc;
 if(action==='restore')backupPicker.click();
 if(action==='backup')downloadOM();
 if(action==='update')checkWebUpdate(true);
});
