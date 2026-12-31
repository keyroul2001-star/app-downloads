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
 function stage(home){
  return `<img class="om-poster" src="om-duo.webp" alt="" width="352" height="208" decoding="async" draggable="false">
  <span class="om-road"><img class="island-car" src="om-mazda.webp" width="440" height="220" alt="" decoding="async" draggable="false">
  ${home?'<img class="island-truck" src="om-truck.webp" width="480" height="264" alt="" decoding="async" draggable="false">':''}</span>
  ${home?'<om-take></om-take>':''}`;
 }
 globalThis.omSky=Object.freeze({faces,stage});
 // A static poster and car are always available, even if motion is unsupported.
 if(!globalThis.customElements||!globalThis.IntersectionObserver||!globalThis.matchMedia)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sheets=new Map(),visible=new Set();
 const W=352,H=208,period=10800,interval=period/240;
 let current=null,frameId=0,time=0,prev=null,waiting=null;
 // At most two decoded 1408x1248 sheets (13.4 MiB). Only start the next
 // decode after the first one is usable. Never stall a task list for the film.
 function getSheet(i){
  let data=sheets.get(i);
  if(data)return data;
  const img=new Image();
  img.decoding='async';img.fetchPriority='low';
  data={img,ready:false};
  sheets.set(i,data);
  const success=()=>{
   if(data.ready||sheets.get(i)!==data)return;
   if(img.naturalWidth!==W*4||img.naturalHeight!==H*6){failed();return;}
   data.ready=true;
   if(i===waiting){waiting=null;schedule();}
  };
  const failed=()=>{
   if(sheets.get(i)!==data)return;
   data.failed=true;
   if(i===waiting){waiting=null;pause();current?.reset();}
  };
  img.onerror=failed;
  img.src='om-take-'+i+'.webp';
  if(img.decode)img.decode().then(success,()=>img.complete&&img.naturalWidth?success():failed());
  else if(img.complete)success();else img.onload=success;
  return data;
 }
 function pause(){
  cancelAnimationFrame(frameId);frameId=0;prev=null;waiting=null;
 }
 function schedule(){
  if(current&&!frameId&&waiting===null)frameId=requestAnimationFrame(tick);
 }
 function sync(){
  const still=reduced.matches||document.documentElement.dataset.ambient==='still';
  const next=still||document.hidden||document.querySelector('dialog[open]')?null:
   [...visible].find(el=>el.isConnected&&!el.closest('.page-ghost,[hidden]'))||null;
  if(next!==current){pause();current=next;}
  if(still){
   for(const el of visible)el.reset();
   time=0;
  }
  if(!current){sheets.clear();return;}
  schedule();
 }
 function tick(now){
  frameId=0;
  if(!current)return;
  time=(time+(prev===null?0:Math.min(85,Math.max(0,now-prev))))%period;
  prev=now;
  const index=Math.floor(time/interval);
  const i=Math.floor(index/24),next=(i+1)%10;
  if(index!==current.last){
   const sheet=getSheet(i);
   if(sheet.failed){pause();current.reset();return;}
   if(!sheet.ready){waiting=i;prev=null;return;}
   for(const key of sheets.keys())if(key!==i&&key!==next)sheets.delete(key);
   getSheet(next);
   current.draw(sheet.img,index);
  }
  current.drive(time/interval);
  schedule();
 }
 function accents(c,frame){
  const t=frame%120;
  // Keep the flash small and local to the phone. One pulse per photo.
  const flash=Math.max(0,1-Math.abs(t-24)/4);
  if(flash){
   c.save();c.translate(214,72);c.globalAlpha=flash;
   const glow=c.createRadialGradient(0,0,0,0,0,43);
   glow.addColorStop(0,'white');glow.addColorStop(.26,'#fffbd6ee');glow.addColorStop(1,'#fffbdd00');
   c.fillStyle=glow;c.fillRect(-43,-43,86,86);
   c.beginPath();
   for(let i=0;i<16;i++){
    const r=(i%2?5:i%4?18:32)*(.55+.45*flash);
    c.lineTo(Math.cos(i*Math.PI/8)*r,Math.sin(i*Math.PI/8)*r);
   }
   c.fillStyle='white';c.fill();c.restore();
  }
  if(frame>=6&&frame<40){
   const v=(frame-6)/34;
   c.save();c.translate(39+12*v,84-48*v);c.rotate(-.19);
   const s=Math.min(1,v*5)*(1+.1*Math.sin(v*12));
   c.scale(s,s);c.globalAlpha=Math.min(1,(1-v)*4);
   c.beginPath();c.moveTo(0,10);c.bezierCurveTo(-23,-3,-8,-17,0,-7);c.bezierCurveTo(9,-17,22,-3,0,10);
   c.strokeStyle='#fff9f5';c.lineWidth=2.6;c.stroke();
   const g=c.createLinearGradient(0,-10,0,10);g.addColorStop(0,'#ff7596');g.addColorStop(1,'#e60844');
   c.fillStyle=g;c.fill();c.fillStyle='white';c.beginPath();c.arc(-6,-6,1.8,0,7);c.fill();c.restore();
  }
 }
 // Car heads left, truck heads right. Clear the path for the hand-off.
 function drive(el,t,sign){
  const x=Math.max(-1,Math.min(1,t<56?(t-14)/25:(t-119)/26));
  const dx=t<56?Math.max(0,x):Math.min(0,x);
  const shift=sign*dx*Math.abs(dx);
  const opacity=Math.max(0,Math.min(1,(1-Math.abs(shift))*1.95));
  if(el._shift===shift)return;
  el._shift=shift;
  el.style.opacity=opacity;
  el.style.transform='translate3d('+(shift*190)+'%,0,0)';
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected)visible.add(target);
   else visible.delete(target);
   target.classList.toggle('offscreen',!isIntersecting);
  }
  sync();
 });
 class Take extends HTMLElement{
  connectedCallback(){
   this.last=-1;
   if(!this.canvas){
    this.canvas=document.createElement('canvas');
    this.canvas.width=W;this.canvas.height=H;
    this.ctx=this.canvas.getContext('2d');
    this.append(this.canvas);
   }
   const art=this.parentElement;
   this.car=art.querySelector('.island-car');
   this.truck=art.querySelector('.island-truck');
   if(this.car&&this.truck&&this.ctx)observer.observe(this);
  }
  disconnectedCallback(){
   observer.unobserve(this);visible.delete(this);
   if(current===this){pause();current=null;queueMicrotask(sync);}
  }
  reset(){
   this.parentElement?.classList.remove('om-playing');this.last=-1;
   for(const vehicle of [this.car,this.truck])if(vehicle){
    vehicle.style.removeProperty('transform');vehicle.style.removeProperty('opacity');vehicle._shift=null;
   }
  }
  draw(img,f){
   const c=this.ctx;
   c.clearRect(0,0,W,H);
   c.drawImage(img,(f%4)*W,Math.floor(f%24/4)*H,W,H,0,0,W,H);
   accents(c,f);
   this.last=f;
   this.parentElement.classList.add('om-playing');
  }
  drive(f){
   const first=f<120,t=f%120;
   const active=first?this.car:this.truck,other=first?this.truck:this.car;
   if(t<56){drive(active,t,first?-1:1);drive(other,56,first?1:-1);}
   else{drive(active,56,first?-1:1);drive(other,t,first?1:-1);}
  }
 }
 customElements.define('om-take',Take);
 const watch=new MutationObserver(sync);
 watch.observe(document.documentElement,{attributes:true,attributeFilter:['data-ambient']});
 watch.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
 if(reduced.addEventListener)reduced.addEventListener('change',sync);else reduced.addListener(sync);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pageshow',sync);
 window.addEventListener('pagehide',()=>{pause();current=null;sheets.clear();});
 window.addEventListener('online',()=>{for(const [i,v] of sheets)if(v.failed)sheets.delete(i);sync();});
})();
