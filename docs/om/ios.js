'use strict';
const backupPicker=document.createElement('input');
backupPicker.type='file';backupPicker.accept='.json,application/json';backupPicker.hidden=true;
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
let registration,canRefresh=!!navigator.serviceWorker?.controller?.scriptURL?.endsWith('/om/sw.js');
let needsReload=false;
function applyNewVersion(){
 if(!needsReload||document.hidden||waiting||page==='Tetapan'||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea'))return;
 location.reload();
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(canRefresh){needsReload=true;applyNewVersion();}
  canRefresh=true;
 });
 registration=navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
 registration.catch(()=>showNotice(tr('Mod luar talian belum tersedia.','Offline mode is unavailable.')));
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){applyNewVersion();registration.then(r=>r.update()).catch(()=>{});}
 });
}
async function checkVersion(){
 if(waiting){showNotice(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));return;}
 if(needsReload){location.reload();return;}
 try{
  const reg=await registration;
  await reg.update();
  if(reg.installing||reg.waiting||needsReload){
   showNotice(tr('Kemas kini tersedia. Buka semula app selepas muat turun.','Update available. Reopen after download.'));
  }else showNotice(tr('Versi terkini sudah dipasang.','Already up to date.'));
 }catch{showNotice(tr('Tidak dapat menyemak kemas kini. Semak internet.','Unable to check for updates. Check your connection.'));}
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-ios]')?.dataset.ios;
 if(action==='restore')backupPicker.click();
 if(action==='backup')downloadOM();
 if(action==='update')checkVersion();
});
window.addEventListener('online',()=>{if(cfg.sheet)refresh('sheet',true);});
