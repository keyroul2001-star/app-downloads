import {VERSION,BUILD} from './model.js';
import {call,native,busy,flush} from './store.js';
export function updates(ui){
 const {panel,art,close,esc,tell,action,local,canShow,persistSession}=ui;
 let reg,checkTask,shown=false,state={phase:'idle'},timer,sessionInstall=false;
 const last=()=>local.get('lastCheck');
 const captions={idle:'Semak sekarang',checking:'Sedang menyemak…',current:'Versi terkini',offer:'Kemas kini tersedia',downloading:'Sedang memuat turun…',ready:'Sedia dipasang',offline:'Tiada internet',failed:'Semakan tidak berjaya',waiting:'Menunggu pengesahan',unsupported:'Semakan tidak tersedia'};
 const status=()=>captions[state.phase]||captions.idle;
 const inPanel=()=>document.querySelector('dialog.update[open]');
 function show(){
  const s=state;
  let title='Kemas kini',msg=s.message||status(),buttons='',progress='';
  const btn=(id,title)=>action(id,title,null);
  if(['offer','ready'].includes(s.phase)){
   shown=true;
   title=s.phase==='offer'?'Kemas kini MyChecklist tersedia':'Versi baharu sudah sedia';
   msg=s.notes||'Simpan perubahan anda sebelum meneruskan.';
   buttons=btn('apply',native?(s.phase==='offer'?'Kemas kini sekarang':'Pasang sekarang'):'Muat semula sekarang');
  }else if(s.phase==='downloading'){
   title='Memuat turun';
   progress=Number.isFinite(s.percent)?`<span class="progress"><i style="width:${s.percent}%"></i></span><strong>${s.percent}%</strong>`:'<progress></progress>';
   msg='Anda boleh terus menggunakan senarai.';
  }else if(s.phase==='waiting')buttons=btn('resume','Semak status');
  else if(!['checking','unsupported'].includes(s.phase))buttons=btn('retry',s.phase==='current'?'Semak semula':'Cuba lagi');
  const extra=last()?'Semakan terakhir '+new Date(last()).toLocaleString('ms-MY'):'';
  const version=s.version?'Versi '+s.version+(s.size?' · '+(s.size/1048576).toFixed(2)+' MB':''):'MyChecklist '+VERSION;
  panel(title,`<div class="updateArt">${art(10)}</div><div class="version">${esc(version)}</div><p>${esc(msg)}</p>${progress}<p class="hint">${esc(extra)}</p>${buttons}${action('dismiss',s.phase==='downloading'?'Teruskan di latar':['offer','ready'].includes(s.phase)?'Nanti':'Kembali',null,'mutedBtn')}`,async a=>{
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
      if(!reg?.waiting)throw Error('Semak semula untuk mengesahkan versi yang tersedia.');
      reg.waiting.postMessage({type:'USE'});
      update({phase:'waiting',message:'Menyediakan aplikasi…'});
     }
    }catch(e){update({phase:'failed',message:e.message})}finally{sessionInstall=false}
   }
  },'update');
 }
 function update(s,force=false){
  const old=state;state=s;
  if(s.phase==='current'||s.phase==='offer'||s.phase==='ready')local.set('lastCheck',Date.now());
  if(inPanel()&&s.phase==='downloading'&&old.phase===s.phase&&inPanel().querySelector('.progress')&&Number.isFinite(s.percent)){
   inPanel().querySelector('.progress i').style.width=s.percent+'%';
   inPanel().querySelector('strong').textContent=s.percent+'%';return;
  }
  if(force||inPanel())return show();
  if(!shown&&['offer','ready'].includes(s.phase)){
   clearTimeout(timer);
   const prompt=()=>{if(shown||!['offer','ready'].includes(state.phase))return;if(canShow())show();else timer=setTimeout(prompt,1400)};
   timer=setTimeout(prompt,1800);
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
    if(e.data.build>=BUILD)update({phase:'ready',version:e.data.version,notes:e.data.notes});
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
    if(reg.waiting){reg.waiting.postMessage({type:'INFO'});return}
    if(!navigator.onLine){update({phase:'offline'});return}
    await reg.update();
    if(reg.waiting)reg.waiting.postMessage({type:'INFO'});
    else if(!reg.installing&&state.phase==='checking')update({phase:'current'});
   }catch(e){update({phase:navigator.onLine?'failed':'offline',message:navigator.onLine?'Versi baharu tidak dapat disemak sekarang. Cuba lagi nanti.':'Tiada internet. Senarai anda masih boleh digunakan.'})}
  })();
  try{await checkTask}finally{checkTask=null}
 }
 async function resume(force=false){
  if(native){
   try{const result=await call('status');if(result.phase!=='idle')update(result,force);else if(state.phase==='waiting')check(true)}catch{}
  }else if(reg?.waiting)reg.waiting.postMessage({type:'INFO'});
 }
 return {manual:()=>check(true),start(){
  window.mcUpdate=update;
  if(local.get('version',BUILD)<BUILD)tell('MyChecklist '+VERSION+' berjaya dikemas kini.');
  local.set('version',BUILD);setTimeout(()=>check(),650);
  window.addEventListener('online',()=>{if(['offline','failed'].includes(state.phase))check()});
 },resume,status};
}
