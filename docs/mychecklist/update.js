import {VERSION,BUILD} from './model.js';
import {call,native,busy,flush} from './store.js';
export function updates(ui){
 const {panel,esc,tell,action,local,canShow,persistSession}=ui;
 let reg,checkTask,shown=null,state={phase:'idle'},timer,launch,sessionInstall=false;
 let background=false;
 const available=s=>s.phase==='offer'||s.phase==='ready';
 const last=()=>local.get('lastCheck');
 const captions={idle:'Semak sekarang',checking:'Sedang menyemak…',current:'Versi terkini',offer:'Kemas kini tersedia',downloading:'Sedang memuat turun…',ready:'Sedia dipasang',offline:'Tiada internet',failed:'Semakan tidak berjaya',waiting:'Menunggu pengesahan',unsupported:'Semakan tidak tersedia'};
 const status=()=>captions[state.phase]||captions.idle;
 const inPanel=()=>document.querySelector('dialog.update[open]');
 function show(){
  const s=state;
  let title='Kemas kini',msg=s.message||status(),buttons='',progress='';
  const btn=(id,title)=>action(id,title,null);
  if(available(s)){
   shown=s.code;
   title=s.phase==='offer'?'Kemas kini MyChecklist tersedia':'Versi baharu sudah sedia';
   msg=s.notes||'Simpan perubahan anda sebelum meneruskan.';
   buttons=btn('apply',native?(s.phase==='offer'?'Kemas kini sekarang':'Pasang sekarang'):'Muat semula sekarang');
  }else if(s.phase==='downloading'){
   title='Memuat turun';
   progress=Number.isFinite(s.percent)?`<span class="progress" role="progressbar" aria-label="Muat turun" aria-valuenow="${s.percent}"><i style="width:${s.percent}%"></i></span><strong>${s.percent}%</strong>`:'<progress aria-label="Muat turun"></progress>';
   msg='Anda boleh terus menggunakan senarai.';
  }else if(s.phase==='waiting')buttons=btn('resume','Semak status');
  else if(!['checking','unsupported'].includes(s.phase))buttons=btn('retry',s.phase==='current'?'Semak semula':'Cuba lagi');
  const extra=last()?'Semakan terakhir '+new Date(last()).toLocaleString('ms-MY'):'';
  const version=s.version?VERSION+' → '+s.version+(s.size?' · '+(s.size/1048576).toFixed(2)+' MB':''):'MyChecklist '+VERSION;
  panel(title,`<div class="updateArt"><img class="logo" src="art/icon.png" alt=""><div class="version">${esc(version)}</div></div><p>${esc(msg)}</p>${progress}<p class="hint">${esc(extra)}</p>${buttons}${action('dismiss',s.phase==='downloading'?'Teruskan di latar':available(s)?'Nanti':'Kembali',null,'mutedBtn')}`,async a=>{
   if(a==='retry')check(true);
   if(a==='resume')resume(true);
   if(a==='apply'){
    if(sessionInstall)return;
    sessionInstall=true;
    try{
     await flush();if(busy())throw Error('Tunggu sehingga semua perubahan disimpan.');
     persistSession();
     if(native){
      if(s.phase==='offer'){update({phase:'downloading'});await call('download')}
      else{update({phase:'waiting'});await call('install')}
     }else{
      if(!reg?.waiting||reg.waiting!==s.worker)throw Error('Semak semula untuk mengesahkan versi yang tersedia.');
      reg.waiting.postMessage({type:'USE'});
      update({phase:'waiting',message:'Menyediakan aplikasi…'});
     }
    }catch(e){update({phase:'failed',message:e.message})}finally{sessionInstall=false}
   }
  },'update');
 }
 function update(s,force=false){
  if(available(s)&&(!Number.isSafeInteger(s.code)||s.code<=BUILD))s={phase:'current'};
  const old=state;state=s;
  if(s.phase==='current'||s.phase==='offer'||s.phase==='ready')local.set('lastCheck',Date.now());
  if(inPanel()&&s.phase==='downloading'&&old.phase===s.phase&&inPanel().querySelector('.progress')&&Number.isFinite(s.percent)){
   inPanel().querySelector('.progress').setAttribute('aria-valuenow',s.percent);
   inPanel().querySelector('.progress i').style.width=s.percent+'%';
   inPanel().querySelector('strong').textContent=s.percent+'%';return;
  }
  if(!force&&inPanel()&&available(s)&&old.phase===s.phase&&old.code===s.code&&old.worker===s.worker)return;
  clearTimeout(timer);
  if(force||inPanel())return show();
  if(available(s)&&shown!==s.code&&!background){
   const prompt=()=>{
    if(background||shown===state.code||!available(state))return;
    if(canShow())show();else timer=setTimeout(prompt,650);
   };
   timer=setTimeout(prompt,420);
  }else if(s.phase==='ready'&&old.phase==='downloading')tell('Kemas kini sedia dipasang.','Lihat',show);
  else if(s.phase==='failed'&&old.phase==='downloading')tell('Muat turun terhenti.','Cuba lagi',()=>check(true));
 }
 function watch(w){
  if(!w)return;
  w.onstatechange=()=>{
   if(w.state==='installed'&&navigator.serviceWorker.controller)w.postMessage({type:'INFO'});
   if(w.state==='redundant'&&state.phase==='checking')update({phase:'failed',message:'Fail versi baharu belum lengkap. Cuba semula nanti.'});
   if(w.state==='activated'&&state.phase==='checking')update({phase:'current'});
  };
 }
 async function setup(){
  if(!('serviceWorker' in navigator))throw Error('Pelayar ini tidak menyokong kemas kini luar talian.');
  navigator.serviceWorker.addEventListener('message',e=>{
   if(e.data?.type==='INFO'&&e.source===reg?.waiting){
    update({phase:'ready',code:e.data.build,version:e.data.version,notes:e.data.notes,worker:e.source});
   }
   if(e.data?.type==='OPEN_TABS')update({phase:'failed',message:'Tutup tetingkap MyChecklist lain dan cuba lagi.'});
  });
  let reload=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(!reload&&state.phase==='waiting'){reload=true;location.reload()}
  });
  reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  reg.onupdatefound=()=>watch(reg.installing);watch(reg.installing);
 }
 async function check(manual=false){
  clearTimeout(launch);
  if(!manual&&background)return;
  if(checkTask||['downloading','waiting'].includes(state.phase)){
   if(manual)show();return;
  }
  if(manual&&['offer','ready'].includes(state.phase)){show();return}
  update({phase:'checking'},manual);
  checkTask=(async()=>{
   try{
    if(native){
     update(await call('check'));return;
    }
    if(!reg)await setup();
    if(reg.waiting&&!navigator.onLine){reg.waiting.postMessage({type:'INFO'});return}
    if(!navigator.onLine){update({phase:'offline'});return}
    if(!reg.installing){
     try{await reg.update()}catch(e){if(!reg.waiting)throw e}
    }
    if(reg.waiting)reg.waiting.postMessage({type:'INFO'});
    else if(!reg.installing&&state.phase==='checking')update({phase:'current'});
   }catch(e){update({phase:navigator.onLine?'failed':'offline',message:navigator.onLine?'Versi baharu tidak dapat disemak sekarang. Cuba lagi nanti.':'Tiada internet. Senarai anda masih boleh digunakan.'})}
  })();
  try{await checkTask}finally{checkTask=null}
 }
 function pause(){
  background=true;clearTimeout(timer);clearTimeout(launch);
 }
 async function resume(force=false){
  if(!force&&(!background||document.hidden))return;
  background=false;
  if(native&&state.phase==='waiting'){
   try{update(await call('status'),force)}catch{update({phase:'failed'},force)}
   return;
  }
  if(force&&state.phase==='waiting')update({phase:'idle'});
  if(inPanel()&&available(state))return;
  // Native and browser lifecycle notifications can arrive for the same foreground.
  if(!force)shown=null;
  await check(force);
 }
 return {manual:()=>check(true),pause,start(){
  window.mcUpdate=update;
  if(local.get('version',BUILD)<BUILD)tell('MyChecklist '+VERSION+' berjaya dikemas kini.');
  local.set('version',BUILD);
  if(document.hidden)pause();else launch=setTimeout(()=>check(),250);
  window.addEventListener('online',()=>{if(['idle','offline','failed','current'].includes(state.phase))check()});
 },resume,status};
}
