'use strict';
// OneMart Sky · shared by Android, iOS and the desktop board.
(()=>{
 const portraits=new Set(['fairuz','mimi','asraf','amin']);
 function faces(value){
  const people=new Set();
  for(const token of String(value||'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]){
   if(portraits.has(token))people.add(token);
  }
  if(!people.size)return '';
  return `<span class="om-cast" aria-hidden="true">${[...people].map(id=>
   `<img class="om-head" src="host-${id}.webp" alt="" width="40" height="40" decoding="async" draggable="false">`
  ).join('')}</span>`;
 }
 globalThis.omSky=Object.freeze({faces});
 // The transparent island already shows frame zero. It remains visible if the decoder,
 // motion support or autoplay is unavailable.
 if(!globalThis.customElements||!globalThis.IntersectionObserver||!globalThis.matchMedia||
    !globalThis.fetch||!URL.createObjectURL)return;
 // The narrow road film relies on a transparent window. Keep the complete
 // still on engines without CSS masks, even when autoplay is available.
 if(!globalThis.CSS?.supports?.('(mask-image: url("a")) or (-webkit-mask-image: url("a"))'))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const visible=new Set();
 const video=document.createElement('video');
 video.muted=video.defaultMuted=true;
 video.playsInline=video.loop=true;
 video.setAttribute('muted','');
 video.setAttribute('playsinline','');
 video.setAttribute('webkit-playsinline','');
 video.setAttribute('aria-hidden','true');
 video.setAttribute('disablepictureinpicture','');
 video.setAttribute('disableremoteplayback','');
 video.controls=false;
 video.tabIndex=-1;
 let active=null,source=null,loading=null,idle=null,asleep=false,blocked=false;
 function play(){
  if(!active||!source||!video.paused)return;
  video.muted=true;
  // An iPhone in Low Power Mode may require a gesture. Never block navigation.
  video.play()?.catch(()=>{});
 }
 function unload(){
  video.pause();
  video.classList.remove('om-playing');
  video.remove();
  video.removeAttribute('src');
  if(source){video.load();URL.revokeObjectURL(source);source=null;}
 }
 function fallback(){
  blocked=true;
  unload();
 }
 async function openFilm(){
  if(loading||blocked||!active)return;
  if(source){play();return;}
  // Use one complete local response, so MP4 seeking and looping need no
  // remote range requests in WebView or the offline PWA service worker.
  const request=new AbortController();
  loading=request;
  const timeout=setTimeout(()=>request.abort(),30000);
  try{
   const media=await fetch('./om-road-1132.mp4',{signal:request.signal,credentials:'same-origin'});
   if(media.status!==200)throw Error('Incomplete film');
   const file=await media.blob();
   if(!file.size)throw Error('Empty film');
   if(loading!==request||!active)return;
   source=URL.createObjectURL(file.type==='video/mp4'?file:file.slice(0,file.size,'video/mp4'));
   video.src=source;
   play();
  }catch{
   if(loading===request)fallback();
  }finally{
   clearTimeout(timeout);
   if(loading===request)loading=null;
  }
 }
 function release(){
  clearTimeout(idle);idle=null;
  loading?.abort();loading=null;
  unload();
 }
 function sync(){
  const root=document.documentElement.dataset;
  const still=root.ambient==='still'||reduced.matches;
  const pause=asleep||still||document.hidden||root.sleeping==='yes'||document.querySelector('dialog[open]');
  const next=pause?null:[...visible].find(el=>el.isConnected&&!el.closest('.page-ghost,[hidden]'))||null;
  if(!next){
   active=null;
   video.pause();
   if(still)release();
   else if(!idle&&(source||loading))idle=setTimeout(release,45000);
   return;
  }
  clearTimeout(idle);idle=null;
  if(next!==active)blocked=false;
  active=next;
  if(!blocked&&video.parentNode!==next)next.append(video);
  openFilm();
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting,intersectionRatio} of entries){
   const shown=isIntersecting&&intersectionRatio>0&&target.isConnected;
   if(shown)visible.add(target);else visible.delete(target);
   target.classList.toggle('offscreen',!shown);
  }
  sync();
 },{threshold:[0,.01]});
 class Island extends HTMLElement{
  connectedCallback(){observer.observe(this);}
  disconnectedCallback(){
   observer.unobserve(this);visible.delete(this);
   if(this===active){video.pause();active=null;queueMicrotask(sync);}
  }
 }
 video.addEventListener('playing',()=>{
  if(!active||active!==video.parentNode){video.pause();return;}
  video.classList.add('om-playing');
 });
 video.addEventListener('error',()=>{if(source)fallback();});
 customElements.define('om-island',Island);
 const watch=new MutationObserver(sync);
 watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-ambient','data-sleeping']});
 watch.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
 if(reduced.addEventListener)reduced.addEventListener('change',sync);else reduced.addListener(sync);
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('pointerup',play,{passive:true});
 window.addEventListener('pagehide',event=>{asleep=true;sync();if(!event.persisted)release();});
 window.addEventListener('pageshow',()=>{asleep=false;sync();});
 window.addEventListener('online',()=>{if(blocked){blocked=false;sync();}});
})();
