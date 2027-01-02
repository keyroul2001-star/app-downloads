'use strict';
// Local silent bumper. The schedule can load while the film is on screen.
(()=>{
 const root=document.documentElement,platform=root.dataset.platform;
 const native=platform==='android',desktop=platform==='desktop';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 const settings=()=>{
  try{return JSON.parse(localStorage.getItem(desktop?'om.pc.preferences':'om.preferences'))||{};}
  catch{return {};}
 };
 let current=null,pending=document.hidden;
 function play(){
  if(document.hidden){pending=true;return;}
  pending=false;
  const prefs=settings();
  if(current||reduced.matches||prefs.skyStill===true||root.dataset.ambient==='still'||
     document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select,[contenteditable]'))return;
  const dialog=document.createElement('dialog');
  if(!dialog.showModal||!globalThis.AbortController||!URL.createObjectURL)return;
  const wide=innerWidth>=innerHeight,english=prefs.lang==='en';
  const request=new AbortController();
  const video=document.createElement('video');
  if(!video.canPlayType('video/mp4'))return;
  let src=null,closing=false,disposed=false,timer,exit;
  const first=document.createElement('div');
  first.className='om-first';
  first.setAttribute('aria-hidden','true');
  first.innerHTML='<i></i><i></i><i></i>';
  const skip=document.createElement('button');
  skip.type='button';
  skip.textContent=english?'Skip ›':'Langkau ›';
  dialog.id='om-opening';
  dialog.setAttribute('aria-label','OneMart Content Tracker');
  dialog.className=wide?'om-wide':'om-tall';
  video.muted=video.defaultMuted=video.playsInline=true;
  video.disablePictureInPicture=true;
  video.disableRemotePlayback=true;
  video.tabIndex=-1;
  video.setAttribute('muted','');
  video.setAttribute('playsinline','');
  video.setAttribute('webkit-playsinline','');
  video.setAttribute('aria-hidden','true');
  dialog.append(first,video,skip);
  function dispose(){
   if(disposed)return;
   disposed=true;
   clearTimeout(timer);clearTimeout(exit);
   request.abort();
   video.onended=video.onerror=video.onplaying=null;
   video.pause();
   video.removeAttribute('src');
   if(src){video.load();URL.revokeObjectURL(src);}
   if(dialog.open)dialog.close();
   dialog.remove();
   if(current?.dialog===dialog)current=null;
   if(!document.hidden)window.dispatchEvent(new Event('om-opening-done'));
  }
  function finish(immediate=false){
   if(immediate||document.hidden||reduced.matches){dispose();return;}
   if(closing||disposed)return;
   closing=true;
   clearTimeout(timer);request.abort();
   dialog.classList.add('om-exit');
   exit=setTimeout(dispose,175);
  }
  dialog.onclick=e=>{e.stopPropagation();finish();};
  dialog.oncancel=e=>{e.preventDefault();finish();};
  dialog.onclose=dispose;
  dialog.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.stopPropagation();e.preventDefault();finish();}
  });
  document.body.append(dialog);
  try{dialog.showModal();}catch{dialog.remove();return;}
  current={dialog,finish};
  // Never hold the application for a slow download, a stalled decoder or
  // a device that requires a gesture for inline video playback.
  timer=setTimeout(finish,1500);
  const fallback=()=>{
   if(closing||disposed)return;
   if(dialog.classList.contains('om-ready')){finish();return;}
   dialog.classList.add('om-fallback');
   clearTimeout(timer);timer=setTimeout(finish,900);
  };
  video.onerror=fallback;
  video.onended=()=>finish();
  video.onplaying=()=>{
   if(closing||disposed||dialog.classList.contains('om-ready'))return;
   dialog.classList.add('om-ready');
   clearTimeout(timer);timer=setTimeout(finish,5050);
  };
  (async()=>{
   const response=await fetch(wide?'./om-open-wide-113.mp4':'./om-open-113.mp4',
    {signal:request.signal,credentials:'same-origin'});
   if(response.status!==200)throw Error('Incomplete opening');
   const blob=await response.blob();
   if(!blob.size||closing||disposed){finish();return;}
   src=URL.createObjectURL(blob.type==='video/mp4'?blob:blob.slice(0,blob.size,'video/mp4'));
   video.src=src;
   await video.play();
  })().catch(fallback);
 }
 globalThis.omOpening=Object.freeze({
  active:()=>!!current,
  skip:()=>{if(!current)return false;current.finish();return true;},
  reopen:play
 });
 // Native restarts are reported by Activity.onRestart. In browser mode, changing
 // tabs is not a launch. A restored installed PWA becomes visible without a reload.
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   current?.finish(true);
   if(!native&&installed())pending=true;
  }else if(pending)play();
 });
 window.addEventListener('pagehide',()=>current?.finish(true));
 window.addEventListener('pageshow',e=>{if(e.persisted)play();});
 const changed=()=>{if(reduced.matches)current?.finish(true);};
 if(reduced.addEventListener)reduced.addEventListener('change',changed);else reduced.addListener(changed);
 play();
})();
