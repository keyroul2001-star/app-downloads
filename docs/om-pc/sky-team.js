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
  return `<img class="om-poster" src="om-duo.webp" alt="" width="360" height="198" decoding="async" draggable="false">
  <span class="om-road"><img class="island-car" src="om-mazda.webp" width="440" height="220" alt="" decoding="async" draggable="false">
  ${home?'<img class="island-truck" src="om-truck.webp" width="480" height="264" alt="" decoding="async" draggable="false">':''}</span>
  ${home?'<om-take></om-take>':''}`;
 }
 globalThis.omSky=Object.freeze({faces,stage});
 // A static poster and car are always available, even if motion is unsupported.
 if(!globalThis.customElements||!globalThis.IntersectionObserver||!globalThis.matchMedia)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sheets=new Map(),visible=new Set();
 const W=360,H=198,period=10800,interval=period/240;
 let current=null,frameId=0,time=0,prev=null,waiting=null;
 // At most two decoded 1440x1188 sheets (13.1 MiB). Only start the next
 // decode after the first one is usable. Never stall a task list for the film.
 function getSheet(i){
  let data=sheets.get(i);
  if(data)return data;
  const img=new Image();
  img.decoding='async';img.fetchPriority='low';
  data={img,ready:false};
  sheets.set(i,data);
  const success=()=>{
   if(data.failed||data.ready||sheets.get(i)!==data)return;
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
   c.save();c.translate(231,86);c.globalAlpha=flash;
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
   c.save();c.translate(26+12*v,90-54*v);c.rotate(-.19);
   const s=Math.min(1,v*5)*(1+.1*Math.sin(v*12));
   c.scale(s,s);c.globalAlpha=Math.min(1,(1-v)*4);
   c.beginPath();c.moveTo(0,10);c.bezierCurveTo(-23,-3,-8,-17,0,-7);c.bezierCurveTo(9,-17,22,-3,0,10);
   c.strokeStyle='#fff9f5';c.lineWidth=2.6;c.stroke();
   const g=c.createLinearGradient(0,-10,0,10);g.addColorStop(0,'#ff7596');g.addColorStop(1,'#e60844');
   c.fillStyle=g;c.fill();c.fillStyle='white';c.beginPath();c.arc(-6,-6,1.8,0,7);c.fill();c.restore();
  }
 }
 // All distances use the 1402 x 1122 island artwork. The canvas only spans
 // the 240 units containing the roadway. Clip at the front lip of each tunnel.
 function roadPose(frame){
  const phase=(frame+38)%240,truck=phase>=120,u=(phase%120)/120;
  const direction=truck?1:-1,angle=2*Math.PI*u;
  // Integrate a positive speed curve. Slow near the storefront without
  // reversing, then pull away. Both end points lie behind the tunnel walls.
  const progress=u+.92*Math.sin(angle)/(2*Math.PI);
  const x=701+direction*1550*(progress-.5);
  const verge=Math.min(1,Math.max(0,(Math.abs(x-701)-360)/225));
  const entry=verge*verge*(3-2*verge);
  const w=(truck?259:252)*(1-(truck?.204:.116)*entry);
  const height=w*(truck?264/480:.5);
  const y=truck?838+16*entry:876-12*entry;
  const brake=Math.max(0,Math.sin(angle));
  const speed=1+.92*Math.cos(angle);
  return {x,y,w,height,truck,brake,speed,
   pitch:direction*(.008*Math.sin(angle)+.002*speed*Math.sin(.036*x)),
   distance:direction*1550*progress};
 }
 function wheel(c,img,x,y,rx,ry,r,distance){
  // Spin the rim about its axle in the wheel's perspective ellipse.
  c.save();c.translate(x,y);c.scale(rx,ry);c.beginPath();
  c.arc(0,0,1,0,2*Math.PI);c.clip();c.rotate(distance/r);
  c.drawImage(img,x-rx,y-ry,2*rx,2*ry,-1,-1,2,2);
  c.restore();
 }
 function cab(c,truck){
  // A small, tinted profile and hands behind the side window.
  c.save();
  if(truck){
   c.beginPath();c.moveTo(315,75);c.lineTo(359,73);c.lineTo(376,116);c.lineTo(315,111);c.closePath();
   c.clip();c.translate(335,91);
  }else{
   c.beginPath();c.moveTo(254,80);c.lineTo(284,45);c.lineTo(299,39);c.lineTo(313,75);c.closePath();
   c.clip();c.translate(296,57);c.scale(-.84,.84);
  }
  c.globalAlpha=truck?.70:.52;
  c.fillStyle='#12233d';c.beginPath();c.ellipse(-2,1,11,13,0,0,7);c.fill();
  c.beginPath();c.ellipse(-6,22,17,14,-.1,0,7);c.fill();
  c.fillStyle='#af8e82';c.beginPath();c.ellipse(2,3,7.5,9,-.12,0,7);c.fill();
  c.fillStyle='#192338';c.beginPath();c.ellipse(-1,-5,11,6,-.12,0,7);c.fill();
  c.strokeStyle='#13233d';c.lineWidth=4;c.beginPath();c.moveTo(15,27);c.lineTo(24,12);c.stroke();
  c.strokeStyle='#46668c';c.lineWidth=6;c.beginPath();c.moveTo(-2,16);c.lineTo(18,15);c.stroke();
  c.fillStyle='#d9ae90';c.beginPath();c.arc(20,15,3.2,0,7);c.fill();c.restore();
 }
 function lamp(c,x,y,r,level,red){
  c.save();c.translate(x,y);c.scale(1,.76);c.globalAlpha=level;
  const light=c.createRadialGradient(0,0,0,0,0,r);
  light.addColorStop(0,red?'#ffdc81':'white');
  light.addColorStop(.28,red?'#ff3021':'#fffbd1d9');
  light.addColorStop(1,red?'#ff110000':'#ffecac00');
  c.fillStyle=light;c.fillRect(-r,-r,r*2,r*2);c.restore();
 }
 function paintRoad(c,car,van,f){
  const p=roadPose(f),img=p.truck?van:car;
  const {width,height}=c.canvas;
  c.clearRect(0,0,width,height);
  if(!img?.naturalWidth)return;
  c.save();
  c.scale(width/1402,height/240);c.translate(0,-664);
  c.beginPath();
  c.moveTo(89,879);c.bezierCurveTo(84,771,99,738,140,732);
  c.lineTo(179,666);c.lineTo(1223,666);c.lineTo(1262,732);
  c.bezierCurveTo(1303,738,1318,771,1313,879);
  c.quadraticCurveTo(700,904,89,879);c.closePath();c.clip();
  c.save();c.translate(p.x,p.y-8);c.scale(p.w*.56,15);
  const shadow=c.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(9,10,24,.68)');shadow.addColorStop(.64,'rgba(9,10,24,.45)');
  shadow.addColorStop(1,'rgba(9,10,24,0)');c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
  c.translate(p.x,p.y);c.rotate(p.pitch);
  const scale=p.w/img.naturalWidth;
  c.scale(scale,scale);c.translate(-img.naturalWidth/2,-img.naturalHeight);
  c.drawImage(img,0,0);cab(c,p.truck);
  // Measure travel in the same units as the tyre radius. The angle is not
  // accumulated across frames, so the wheels stay in sync after a pause.
  const distance=p.distance*img.naturalWidth/(p.truck?259:252);
  if(p.truck){
   wheel(c,img,87,219,19,23,40,distance);
   wheel(c,img,320,224,21,24,40,distance);
   lamp(c,407,182,25,.66,false);lamp(c,22,181,20,.16+.83*p.brake,true);
  }else{
   wheel(c,img,230,161,20,33,45,distance);
   wheel(c,img,404,144,15,28,38,distance);
   lamp(c,169,120,31,.65,false);lamp(c,28,117,16,.44,false);
   lamp(c,406,82,23,.08+.92*p.brake,true);
  }
  c.restore();
  // Ambient shade at the two mouths applies to the vehicle only.
  if(p.x<362||p.x>1040){
   c.save();c.globalCompositeOperation='source-atop';
   const shade=c.createLinearGradient(0,0,width,0);
   for(const [s,a] of [[0,.95],[.065,.86],[.117,.38],[.17,0],[.83,0],[.883,.38],[.935,.86],[1,.95]])
    shade.addColorStop(s,'rgba(24,17,25,'+a+')');
   c.fillStyle=shade;c.fillRect(0,0,width,height);c.restore();
  }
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
   const strip=art.querySelector('.om-road');
   if(!strip||!this.car||!this.truck||!this.ctx)return;
   this.road=strip.querySelector('canvas')||document.createElement('canvas');
   this.road.width=1120;this.road.height=192;
   this.lane=this.road.getContext('2d');
   if(!this.lane)return;
   if(!this.road.parentElement)strip.append(this.road);
   observer.observe(this);
  }
  disconnectedCallback(){
   observer.unobserve(this);visible.delete(this);
   if(current===this){pause();current=null;queueMicrotask(sync);}
  }
  reset(){
   this.parentElement?.classList.remove('om-playing');this.last=-1;
   this.lane?.clearRect(0,0,this.road.width,this.road.height);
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
   paintRoad(this.lane,this.car,this.truck,f);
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
