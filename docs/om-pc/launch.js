'use strict';
const demo=new URLSearchParams(location.search).has('demo'),pcMemory=new Map();
let installer=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;});
window.addEventListener('appinstalled',()=>{installer=null;document.documentElement.dataset.installed='yes';});
function parseInvite(value){
 try{
  const raw=value.trim();
  if(!raw.startsWith('#')){
   const u=new URL(raw);
   if(u.protocol!=='https:'||u.username||u.password||u.hostname!=='keyroul2001-star.github.io'||
      !/^\/app-downloads\/om(?:-pc)?(?:\/(?:index\.html)?)?$/.test(u.pathname))return '';
  }
  return raw.match(/#team=([a-zA-Z0-9_-]{15,150})$/)?.[1]||'';
 }catch{return '';}
}
function inviteFromLocation(){
 const invite=demo?'':parseInvite(location.hash);
 if(location.hash.startsWith('#team='))history.replaceState(null,'',location.pathname+location.search);
 return invite;
}
// Load in order. Demo mode never initialises the Firebase client or opens a real workbook.
for(const file of [...(demo?[]:['team.js']),'notices.js','core.js','board.js','desktop.js','platform.js']){
 const s=document.createElement('script');s.async=false;s.src=file;
 s.onerror=()=>{document.querySelector('#start').textContent='OM gagal dimuatkan. Semak sambungan dan muat semula.';};
 document.head.appendChild(s);
}
