import {id,icons,autoIcon,template,templates,stats,groups,validate,copyFolder,swipeTarget,VERSION} from './model.js';
import {iconGroups,iconLabels,kitIds,searchIcons} from './icons.js';
import {categories,categoryOptions} from './categories.js';
import {collectionSlots} from './collection.js';
import {badges,slots} from './library.js';
import {native,call,busy,flush,read,save} from './store.js';
import {updates} from './update.js';

const $=(sel,base=document)=>base.querySelector(sel), $$=(sel,base=document)=>[...base.querySelectorAll(sel)];
const screen=$('#screen'),dialog=$('#panel'),toast=$('#toast'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const svg=name=>`<svg aria-hidden="true" focusable="false"><use href="art/ui.svg#${name}"></use></svg>`;
function art(n){
 if(typeof n==='number')return `<span class="art tile" style="--x:${n%4/3*100}%;--y:${Math.floor(n/4)*50}%" aria-hidden="true"></span>`;
 if(kitIds.has(n))return `<img class="art kit" draggable="false" alt="" src="art/kit/${n}.webp">`;
 if(badges.has(n))return `<img class="art badge" draggable="false" alt="" src="art/plus/${n}.webp">`;
 if(slots.has(n)){
  const slot=slots.get(n),sheet=1+Math.floor(slot/9);
  return `<span class="art tile atlas" aria-hidden="true" style="background-image:url(art/plus/${sheet}.webp);--x:${slot%3*50}%;--y:${Math.floor(slot%9/3)*50}%"></span>`;
 }
 if(collectionSlots.has(n)){
  const pos=collectionSlots.get(n),file=1+Math.floor(pos/16);
  return `<span class="art tile collection" aria-hidden="true" style="background-image:url(art/more/${file}.webp);--x:${pos%4/3*100}%;--y:${Math.floor(pos%16/4)/3*100}%"></span>`;
 }
 if(n!=='travel'&&n!=='bag')return art(3);
 return `<img class="art ${n}" draggable="false" alt="" src="art/${n}.webp">`;
}
const tool=(a,icon,label)=>`<button class="ico" data-a="${a}" aria-label="${esc(label)}" title="${esc(label)}">${svg(icon)}</button>`;
const row=(a,icon,label,hint='',danger=false)=>`<button type="button" class="rowbtn ${danger?'danger':''}" data-a="${a}">${svg(icon)}<b>${esc(label)}${hint?`<span class="soft">${esc(hint)}</span>`:''}</b></button>`;
const action=(a,label,icon='Plus',kind='primary')=>`<button type="button" data-a="${a}" class="${kind}">${icon?svg(icon):''}${esc(label)}</button>`;
const brand='<div class="brand"><img alt="" class="logo" src="art/icon.png">MyChecklist</div>';
const local={get(k,d=null){try{return JSON.parse(localStorage.getItem('mcl:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('mcl:'+k,JSON.stringify(v))}catch{}}};
let editSeq=0;
let folders=[],current=null,homeY=0,states=Object.create(null),toastTimer,endToast,menuAction,editing=false,gesture=null,hold=false,blockUntil=0,lastInput=0,closing,locked=false,dirty=false,booted=false;
const folder=(fid=current)=>folders.find(f=>f.id===fid);
const ordered=()=>folders.slice().sort((a,b)=>Number(b.pin)-Number(a.pin));
const state=fid=>states[fid]??={filter:0,y:0};
const nameClass=f=>f.name.length>32?'long':'';
const status=(f,s=stats(f))=>!s.n?'Belum ada barang':s.ready+'/'+s.n+' siap  ·  '+(s.complete?'Semua siap':'Baki '+s.left);
function progress(f,withPct=false,s=stats(f)){
 const {pct,n}=s;
 const bar=`<span class="progress" role="progressbar" aria-label="Kemajuan ${pct}%" aria-valuetext="${pct}%" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="transform:scaleX(${pct/100})"></i></span>`;
 return withPct&&n?`<span class="meter">${bar}<b aria-hidden="true" class="percent">${pct}%</b></span>`:bar;
}
const motion=(el,frames,ms=180)=>!reduce.matches&&el?.animate?.(frames,{duration:ms,easing:'cubic-bezier(.2,.72,.14,1)'});
// Only the pressed surface moves. Interrupt a previous release on a second tap.
const pulses=new WeakMap();
function pulse(el,from=.90,peak=1.045,angle=14){
 if(!el?.isConnected||reduce.matches||!el.animate)return;
 pulses.get(el)?.cancel();
 const pose=(scale,tilt,y)=>'perspective(520px) translate3d(0,'+y+'px,0) rotateX('+tilt+'deg) scale('+scale+')';
 const a=motion(el,[
  {transform:pose(from,angle,1)},
  {transform:pose(peak,-angle*.22,-.4),offset:.56},
  {transform:pose(1,0,0)}
 ],Math.abs(angle)>10?225:185);
 pulses.set(el,a);
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button:not(:disabled)');
 if(btn){
  // A modal or page change already animates the destination. Never delay the action.
  queueMicrotask(()=>{
   if(!btn.isConnected||btn.closest('dialog:not([open])'))return;
   if(btn.matches('.filters button[aria-pressed=true]')){
    const label=btn.parentElement.querySelectorAll('.slider span')[Number(btn.dataset.a.split(':')[1])];
    pulse(label,.945,1.018,8);
    return;
   }
   const small=btn.matches('.choice,.ico,.iconTabs button,.catFilters button');
   pulse(btn,small ? .93 : .978,small?1.025:1.008,small?9:5);
  });
 }else if(e.target.closest('.brand,.updateArt,.identity')){
  pulse($('.logo,.art',e.target.closest('.brand,.updateArt,.identity')));
 }
},true);
function tell(text,cmd='',fn=null,ms=4700){
 clearTimeout(toastTimer);endToast=fn;
 toast.innerHTML='<span>'+esc(text)+'</span>'+(fn?`<button>${esc(cmd)}</button>`:'');
 toast.classList.add('show');
 toastTimer=setTimeout(()=>{toast.classList.remove('show');endToast=null},ms);
}
toast.onclick=e=>{if(e.target.closest('button')){const fn=endToast;toast.classList.remove('show');endToast=null;fn?.()}};
function close(now=false,discard=true){
 clearTimeout(closing);menuAction=null;
 if(discard&&editing)local.set('draft',null);
 editing=false;
 if(!dialog.open)return;
 if(now||reduce.matches){dialog.close();return}
 const a=motion(dialog,[{transform:'none'},{transform:'perspective(900px) translate3d(0,65%,-48px) rotateX(5deg)',opacity:0}],165);
 if(a)a.onfinish=()=>{if(!menuAction&&dialog.open)dialog.close()};else dialog.close();
}
function panel(title,html,handler,cls=''){
 if(dialog.open)close(true,false);
 dialog.getAnimations().forEach(a=>a.cancel());
 dialog.className=cls;
 dialog.innerHTML=`<div class="grab"><i></i></div><h2 id="panelTitle">${esc(title)}</h2>${html}`;
 menuAction=handler;
 dialog.showModal();dialog.scrollTop=0;
 if(document.activeElement.tagName==='BUTTON')document.activeElement.blur();
 dragToDismiss(dialog,dismiss);
}
function outside(sheet,e){
 const r=sheet.getBoundingClientRect();
 return e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right;
}
function dragToDismiss(sheet,done){
 let start=null;
 const grab=$('.grab',sheet);
 grab.onpointerdown=e=>{start=e.clientY;grab.setPointerCapture(e.pointerId)};
 grab.onpointermove=e=>{if(start!==null)sheet.style.transform='translateY('+Math.max(0,e.clientY-start)+'px)'};
 grab.onpointerup=e=>{sheet.style.transform='';if(start!==null&&e.clientY-start>48)done();start=null};
 grab.onpointercancel=()=>{start=null;sheet.style.transform=''};
}
function dismiss(){if(editing)captureDraft();close(false,false)}
dialog.oncancel=e=>{e.preventDefault();dismiss()};
dialog.onclick=e=>{
 if(e.target===dialog){if(outside(dialog,e))dismiss();return}
 const el=e.target.closest('[data-a]');
 if(el){const a=el.dataset.a;if(a==='dismiss')dismiss();else menuAction?.(a,el)}
};
function confirmAct(title,desc,label,fn,danger=false){
 panel(title,`<p>${esc(desc)}</p>${action('ok',label,null,'primary'+(danger?' danger':''))}${action('dismiss','Batal',null,'mutedBtn')}`,a=>{if(a==='ok'){close(true);fn()}});
}
function remember(){
 if(!current){homeY=$('.home')?.scrollTop||0;return}
 const el=$('.list');if(!el)return;
 const saved=state(current);
 saved.y=el.scrollTop;
 if(!saved.y){saved.anchor=null;saved.offset=0;return}
 const top=el.getBoundingClientRect().top;
 const rows=el.querySelectorAll('.item:not([inert] .item)');
 let lo=0,hi=rows.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(rows[mid].getBoundingClientRect().bottom>top)hi=mid;else lo=mid+1}
 const first=rows[lo];
 saved.anchor=first?.dataset.key;saved.offset=first?first.getBoundingClientRect().top-top:0;
}
function persistSession(){
 remember();local.set('view',{current,homeY,states});
}
function transaction(f,draftId){
 if(locked)return;
 editSeq++;
 save(folders,f,async err=>{
  locked=true;const failed=folders;
  try{
   folders=await read();
   if(!folder())current=null;
   render();
   if(err.message==='CONFLICT')tell('Senarai berubah di tetingkap lain. Semak semula perubahan.');
   else{
    const seq=editSeq,original=folders;
    tell('Gagal menyimpan. Rekod asal dipulihkan.','Cuba lagi',()=>{
     if(seq!==editSeq||folders!==original){tell('Senarai sudah berubah. Semak semula perubahan.');return}
     folders=failed;transaction(null,draftId);render();
    },9000);
   }
  }catch{failPage()}finally{locked=false}
 },()=>{sync?.postMessage('changed');if(dirty)syncRead()},()=>{
  if(draftId&&local.get('draft')?.draftId===draftId)local.set('draft',null);
 });
}
function folderHero(f,example){
 return `<button class="hero" data-a="${example?'use:0':'open:'+f.id}">
 <div class="words"><h2 class="${nameClass(f)}">${esc(f.name)}</h2>${example?'<span class="status">Templat · 6 barang</span><span class="pill">Guna templat</span>':'<span class="status">'+status(f)+'</span>'+progress(f)}</div>
 ${art(f.icon)}<svg class="corner" aria-hidden="true"><use href="art/ui.svg#ArrowUpRight"></use></svg></button>`;
}
function folderRow(f,example=-1){
 return `<button class="folderRow line" ${f.id===current?'aria-current="true"':''} data-a="${example>=0?'use:'+example:'open:'+f.id}">${art(f.icon)}
 <span class="desc"><b>${esc(f.name)}${f.pin?svg('Pin'):''}</b>
 <span class="soft">${example>=0?f.items.length+' barang':status(f)+(stats(f).complete?svg('Check'):'')}</span></span>${svg('ChevronRight')}</button>`;
}
function home(){
 const list=ordered(),first=list[0];
 const examples=templates.map((t,i)=>({f:template(i),i})).filter(({f,i})=>i!==0&&!list.some(x=>x.name===f.name));
 return `<section class="page"><div class="home scroll"><div class="bar">${brand}<div class="actions">${tool('search','Search','Cari')+tool('settings','Settings','Tetapan')}</div></div>
 <h1>Folder saya</h1>${folderHero(first||template(0),!first)}
 ${list.length>1?'<div class="subhead"><h2>Folder lain</h2></div>'+list.slice(1).map(f=>folderRow(f)).join(''):''}
 ${list.length<=1&&examples.length&&!local.get('hideTips')?`<div class="subhead"><h2>${first?'Templat pantas':'Templat lain'}</h2>${first?'<button class="minor" data-a="hideTips">Sembunyi</button>':''}</div>${examples.map(t=>folderRow(t.f,t.i)).join('')}`:''}
 </div><div class="foot">${action('new','Folder baharu')}</div></section>`;
}
const tickLabel=i=>i.name+(i.q>1?', kuantiti '+i.q:'')+(i.done?', sudah siap':', belum siap');
function itemRow(i){
 return `<div data-key="${i.id}" class="item ${i.done?'done':''}"><span class="tickArea"><input type="checkbox" class="tick" data-a="tick:${i.id}" ${i.done?'checked':''} autocomplete="off" aria-label="${esc(tickLabel(i))}"><span class="box">${svg('Check')}</span></span><button class="itemName" data-a="edit:${i.id}" aria-label="Sunting ${esc(i.name)}"><span class="itemLabel">${esc(i.name)}${i.q>1?' <span class="qty">× '+i.q+'</span>':''}</span>${art(i.icon)}</button></div>`;
}
function overview(f){
 const s=stats(f);
 return `<header class="sheethead overview">
 <div class="topline">
 ${tool('home','ChevronLeft','Folder saya')}
 <div class="identity">${art(f.icon)}<h1 class="${f.name.length>16?'long':''}" title="${esc(f.name)}">${esc(f.name)}</h1></div>
 <div class="actions">${tool('tabs','LayoutGrid','Tukar folder')}${tool('more','Ellipsis','Pilihan folder')}</div>
 </div>
 <div class="summary"><span class="status" aria-live="polite" aria-atomic="true">${status(f,s)}</span>${s.n?progress(f,true,s):''}</div>
 </header>`;
}
function updateProgress(f,s){
 const head=$('.overview'),bar=$('.progress',head);
 $('.status',head).textContent=status(f,s);
 if(!bar)return;
 $('i',bar).style.transform='scaleX('+s.pct/100+')';
 bar.setAttribute('aria-valuenow',s.pct);
 bar.setAttribute('aria-valuetext',s.pct+'%');
 bar.setAttribute('aria-label','Kemajuan '+s.pct+'%');
 $('.percent',head).textContent=s.pct+'%';
}
function listHtml(f){
 const filter=state(f.id).filter;
 const cats=groups(f,filter),done=stats(f).complete;
 if(!cats.length){
  const msg=!f.items.length?'Belum ada barang':filter===1?'Semua siap!':'Belum ada barang siap';
  return `<div class="empty">${art(done?10:3)}<strong>${msg}</strong>${!f.items.length?'<p>Tekan “Tambah barang” untuk mulakan senarai.</p>':action('filter:0','Lihat semua',null,'minor')}</div>`;
 }
 return (done?'<div class="success">Semua siap!</div>':'')+cats.map(([cat,items],idx)=>{
  if(!cat&&cats.length===1)return '<section>'+items.map(itemRow).join('')+'</section>';
  const open=!f.closed.includes(cat),key='rows-'+f.id+'-'+idx;
  return `<section><h3 class="cat"><button data-a="cat:${idx}" aria-expanded="${open}" aria-controls="${key}"><span>${esc(cat||'Lain-lain')}</span><span class="catCount" aria-hidden="true" data-count="${items.length}"></span>${svg('ChevronDown')}</button></h3>
  <div class="catBody" id="${key}" ${open?'':'hidden inert'}><div>${open?items.map(itemRow).join(''):''}</div></div></section>`;
 }).join('');
}
// A category owns its animation. Reversing a tap starts at its current height
// and the other categories keep their DOM, scroll positions and checkbox state.
const expanding=new WeakMap();
function toggleCategory(button,index){
 const f=folder(),entry=groups(f,state(current).filter)[index];
 if(!entry)return;
 const [cat,items]=entry,open=f.closed.includes(cat);
 const body=button.parentNode.nextElementSibling,rows=body.firstElementChild;
 const list=button.closest('.list'),y=list.scrollTop;
 const previous=expanding.get(body);
 const currentHeight=body.offsetHeight;
 previous?.cancel();
 f.closed=open?f.closed.filter(c=>c!==cat):[...f.closed,cat];
 button.setAttribute('aria-expanded',open);
 body.toggleAttribute('inert',!open);
 if(open){
  if(!rows.firstElementChild)rows.innerHTML=items.map(itemRow).join('');
  body.hidden=false;
 }
 transaction(f);
 function finish(){
  expanding.delete(body);
  body.hidden=!open;
  if(open&&body.isConnected&&list.scrollTop===y){
   // A low heading can leave even the first row out of view.
   const first=rows.firstElementChild.getBoundingClientRect();
   const overlap=first.bottom-list.getBoundingClientRect().bottom;
   if(overlap>0)list.scrollBy({top:Math.min(overlap+6,list.clientHeight*.6),behavior:reduce.matches?'auto':'smooth'});
  }
 }
 if(reduce.matches||!body.animate){finish();return}
 // Limit the animated distance to the viewport, even for a thousand rows.
 const limit=list.clientHeight+40;
 const from=Math.min(limit,currentHeight),to=open?Math.min(limit,rows.offsetHeight):0;
 if(from===to){finish();return}
 if(open&&!previous){
  // A small cascade at the fold, with a fixed upper bound regardless of list length.
  for(let i=0;i<Math.min(4,rows.childElementCount);i++){
   const icon=$('.art',rows.children[i]);
   icon?.animate?.([{transform:'perspective(340px) rotateX(21deg) scale(.88)',opacity:.55},{}],
    {duration:165,delay:i*16,fill:'backwards',easing:'cubic-bezier(.2,.72,.14,1)'});
  }
 }
 const anim=body.animate([{height:from+'px'},{height:to+'px'}],{
  duration:Math.min(255,(open?170:145)+Math.abs(to-from)*.17),
  easing:'cubic-bezier(.24,.66,.22,1)',fill:'both'
 });
 expanding.set(body,anim);
 anim.onfinish=()=>{if(expanding.get(body)===anim){finish();anim.cancel()}};
}
function details(f,preview=false){
 const filter=state(f.id).filter,labels=['Semua','Belum siap','Siap'];
 return `<section class="page" data-page="${f.id}" ${preview?'aria-hidden="true" inert':''}>
 ${overview(f)}
 <div class="filters" role="group" aria-label="Tapis barang" style="--pos:${filter*100}%">
 <div class="slider" aria-hidden="true"><div>${labels.map(label=>'<span>'+label+'</span>').join('')}</div></div>
 ${labels.map((label,n)=>`<button aria-pressed="${n===filter}" data-a="filter:${n}">${label}</button>`).join('')}</div>
 <div class="list scroll">${listHtml(f)}</div>
 <div class="foot">${action('add','Tambah barang')}</div></section>`;
}
function restoreScroll(el,f){
 const list=$('.list',el),v=state(f.id);
 list.scrollTop=v.y;
 if(v.y&&v.anchor){
  const anchor=$('[data-key="'+CSS.escape(v.anchor)+'"]',list);
  if(anchor&&!anchor.closest('[inert]'))list.scrollTop+=anchor.getBoundingClientRect().top-list.getBoundingClientRect().top-v.offset;
 }
}
function render(why=''){
 const f=folder();
 if(!f)current=null;
 screen.innerHTML=f?'<div class="viewport">'+details(f)+'</div>':home();
 if(f)restoreScroll($('.page'),f);else $('.home').scrollTop=homeY;
 $('meta[name="theme-color"]').content=f?'#ffd21f':'#101010';
 if(why){
  const dir=why==='back'?-1:1;
  motion($('.page'),[{opacity:.68,transform:'perspective(950px) translate3d('+dir*7+'%,0,-18px) rotateY('+(-dir*3)+'deg)'},{opacity:1,transform:'none'}],210);
 }
}
function enter(fid,filter,focus){
 remember();
 const fromHome=!current;
 current=fid;
 if(!folder()){current=null;render();return}
 if(filter!==undefined)Object.assign(state(fid),{filter,y:0,anchor:null});
 if(fromHome&&!native&&history.state?.mcl!=='folder')history.pushState({mcl:'folder'},'',location.href);
 render('in');
 if(focus){const node=$('[data-key="'+focus+'"]');node?.scrollIntoView({block:'center'});motion(node,[{background:'#786311'},{background:'transparent'}],960)}
}
function closeCategory(){
 const button=$('#categoryPanel[open] [data-dismiss]');
 if(!button)return false;
 button.click();return true;
}
function back(){
 if(closeCategory())return true;
 if(dialog.open){dismiss();return true}
 if(!current)return false;
 remember();current=null;render('back');
 if(!native&&history.state?.mcl==='folder')history.back();
 return true;
}
window.mcBack=back;
window.mcPause=()=>{if(booted){persistSession();captureDraft()}};
window.onpopstate=()=>{
 if(closeCategory()){
  if(current&&history.state?.mcl!=='folder')history.pushState({mcl:'folder'},'',location.href);
  return;
 }
 if(dialog.open)dismiss();if(current){remember();current=null;render('back')}
};
function setFilter(n){
 const f=folder(),v=state(current),old=v.filter;
 if(n===old)return;
 const strip=$('.filters'),list=$('.list');
 // Measure in layout coordinates even if the previous transition was interrupted.
 list.getAnimations().forEach(a=>a.cancel());
 remember();
 v.mem??={};
 const width=list.clientWidth;
 v.mem[old]={y:v.y,anchor:v.anchor,offset:v.offset,edit:editSeq,width};
 const target=v.mem[n];
 Object.assign(v,{filter:n,y:target?.y??0,anchor:target?.anchor??null,offset:target?.offset??0});
 // Keep the header, controls and focused filter mounted, even on rapid reversals.
 strip.style.setProperty('--pos',n*100+'%');
 $$('button',strip).forEach((btn,i)=>btn.setAttribute('aria-pressed',n===i));
 list.innerHTML=listHtml(f);
 // Reuse exact pixels within one revision. After edits or a rotation,
 // the saved row is a better anchor because earlier rows may have changed.
 if(target&&target.edit===editSeq&&target.width===width)list.scrollTop=v.y;
 else restoreScroll($('.page'),f);
 const dir=n>old?1:-1;
 motion(list,[{opacity:.68,transform:'perspective(900px) translate3d('+dir*12+'px,0,-9px) rotateY('+(-dir*2)+'deg)'},{opacity:1,transform:'none'}],185);
}
function refresh(f){
 if(current!==f.id){if(!current)render();return}
 const list=$('.list'),y=list.scrollTop;
 list.innerHTML=listHtml(f);list.scrollTop=y;
 $('.overview').outerHTML=overview(f);
}
// While filtering, most ticks can keep all the other rows mounted. Rebuild
// at a group boundary because filtering can also reorder / remove headings.
function removeFilteredRow(f,root,prevY,cat){
 const list=root.closest('.list'),rows=root.parentElement;
 const next=root.nextElementSibling,section=root.closest('section');
 const heading=$('.cat button',section);
 // Only the first visible item of a group can change that group's position.
 const moved=!root.previousElementSibling&&heading&&next&&
  groups(f,state(f.id).filter)[Number(heading.dataset.a.split(':')[1])]?.[0]!==cat;
 if(moved||(!root.previousElementSibling&&!next)){
  const y=list.scrollTop;
  list.innerHTML=listHtml(f);list.scrollTop=y;
  motion(list,[{opacity:.78},{opacity:1}],140);
  return;
 }
 const count=$('.catCount',section);
 const y=list.scrollTop,h=root.offsetHeight;
 root.remove();
 if(count)count.dataset.count=rows.childElementCount;
 if(!next||reduce.matches||y!==list.scrollTop)return;
 // Move only the few rows that can be on screen. No delayed state changes.
 const limit=list.getBoundingClientRect().bottom-prevY;
 for(let row=next,dy=0;row&&dy<limit;row=row.nextElementSibling,dy+=48){
  row.getAnimations().forEach(a=>a.cancel());
  motion(row,[{transform:'translate3d(0,'+h+'px,0)'},{transform:'none'}],170);
 }
}
function tick(key,el){
 const f=folder(),item=f.items.find(i=>i.id===key);
 if(!item)return;
 item.done=el.checked;
 const next=item.done,root=el.closest('.item'),s=stats(f);
 transaction(f);
 if(local.get('haptic',true)&&!reduce.matches){if(native)native.pulse();else navigator.vibrate?.(9)}
 updateProgress(f,s);
 if(!state(current).filter){
  pulse(el.nextElementSibling,.78,next?1.105:1.055,next?29:-17);
  el.setAttribute('aria-label',tickLabel(item));root.classList.toggle('done',next);
  if(s.complete){tell('Semua siap!');pulse($('.overview .art'))}
  if(!s.complete){$('.success')?.remove();if(toast.textContent==='Semua siap!')toast.classList.remove('show')}
 }else{
  const prevY=root.getBoundingClientRect().top;
  $('.success')?.remove();
  removeFilteredRow(f,root,prevY,item.cat);
  tell(item.name+(next?' ditanda siap.':' belum siap.'),'Buat asal',()=>{
   const actual=folder(f.id),i=actual?.items.find(x=>x.id===key);
   if(!i||i.done!==next)return;
   i.done=!next;transaction(actual);refresh(actual);
   const r=$('[data-key="'+key+'"]');
   if(r&&$('.list')){$('.list').scrollTop+=r.getBoundingClientRect().top-prevY;pulse($('.box',r))}
  },5000);
 }
}
function choices(isItem){
 const tabs=iconGroups.map(([name],i)=>`<button type="button" data-a="group:${i}" aria-controls="icons-${i}">${name}</button>`);
 const pages=iconGroups.map(([name,items],i)=>{
  const buttons=items.map(([n,label])=>`<button type="button" aria-label="${esc(label)}" class="choice" aria-pressed="false" data-a="photo:${icons.indexOf(n)}">${art(n)}</button>`);
  return `<div class="choices${items.length===16?' four':''}" id="icons-${i}" role="group" aria-label="${name}" hidden>${buttons.join('')}</div>`;
 });
 return `<div class="picker">
 <div class="iconLabel"><div class="iconDetails"><b>Ikon</b><span aria-live="polite"></span></div>
 <div class="iconPreview" aria-hidden="true"></div>
 ${isItem?'<button type="button" class="autoPick" data-a="autoIcon" aria-pressed="true">Auto</button>':''}
 <button type="button" data-a="iconSearch" aria-expanded="false" aria-controls="iconQuery">${svg('Search')}Cari</button></div>
 <input type="search" id="iconQuery" hidden autocomplete="off" maxlength="60" aria-label="Cari ikon" placeholder="Cari ikon, contohnya AADK" enterkeyhint="search">
 <div class="iconTabs" role="group" aria-label="Kategori ikon">${tabs.join('')}</div>
 <div class="iconGrid">${pages.join('')}</div>
 <p class="iconEmpty hint" role="status" hidden>Tiada ikon dijumpai. Cuba nama lain.</p></div>`;
}
function pickCategory(f,formEl){
 const trigger=$('#categoryButton',formEl),field=formEl.elements.cat;
 const opts=categoryOptions(f,folders,field.value,formEl.elements.name.value);
 const sheet=document.createElement('dialog');
 sheet.id='categoryPanel';
 sheet.setAttribute('aria-labelledby','categoryTitle');
 const filters=[['Semua',null],...(opts.used.length?[['Digunakan',opts.used]]:[]),...opts.groups.map(([title,,labels])=>[title,labels])];
 sheet.innerHTML=`
 <div class="grab"><i></i></div>
 <div class="topline"><h2 id="categoryTitle">Pilih kategori</h2>
  <button type="button" class="ico" autofocus aria-label="Tutup pilihan kategori" data-dismiss>${svg('X')}</button></div>
 <div class="catSearch">${svg('Search')}<input id="categoryQuery" type="search" aria-label="Cari atau taip kategori sendiri"
  enterkeyhint="search" maxlength="50" autocomplete="off" placeholder="Cari atau taip kategori sendiri"></div>
 <div class="catFilters" role="group" aria-label="Kumpulan kategori">${filters.map(([title,labels],i)=>
  `<button type="button" data-filter="${i}" class="${labels&&labels!==opts.used?'catGroup':''}" aria-pressed="${i===0}">${title}${!i?' · '+categories.length:''}</button>`).join('')}</div>
 <div class="catResults scroll"></div>`;
 const input=$('#categoryQuery',sheet),results=$('.catResults',sheet),strip=$('.catFilters',sheet);
 let filter=0;
 function finish(value){
  if(!sheet.open)return;
  if(value!==undefined){
   field.value=value;
   $('span',trigger).textContent=value||'Pilih kategori';
   trigger.classList.toggle('unset',!value);
   captureDraft();
  }
  sheet.close();sheet.remove();
  trigger.setAttribute('aria-expanded','false');
  trigger.focus({preventScroll:true});
 }
 function card(label){
  const checked=field.value===label;
  return `<button type="button" class="catOption" data-value="${esc(label)}" aria-pressed="${checked}">${esc(label)}${checked?svg('Check'):''}</button>`;
 }
 function section(title,labels,icon){
  if(!labels.length)return '';
  return `<section><h3>${icon!==undefined?art(icon):''}${esc(title)}</h3><div class="catGrid">${labels.map(card).join('')}</div></section>`;
 }
 function renderCategories(){
  const text=input.value.trim();
  strip.hidden=!!text;
  if(text){
   const {matches,create}=opts.search(text);
   const custom=create?`<button type="button" data-value="${esc(text)}" class="newCat">${svg('Plus')}<span>Guna “<strong>${esc(text)}</strong>”</span></button>`:'';
   results.innerHTML=(matches.length?section('Hasil carian',matches):'<p class="soft" role="status">Tiada kategori sepadan.</p>')+custom;
  }else if(filter){
   results.innerHTML=section(...filters[filter]);
  }else{
   const rest=labels=>labels.filter(label=>!opts.quick.includes(label));
   results.innerHTML=`<div class="catQuick"><h3>Pilihan pantas</h3><button type="button" class="minor" data-value="">Tanpa kategori</button></div>
    <div class="catGrid">${opts.quick.map(card).join('')}</div>`+
    section('Kategori sendiri',rest(opts.custom))+
    opts.groups.map(([title,icon,labels])=>section(title,rest(labels),icon)).join('');
  }
  results.scrollTop=0;
 }
 sheet.onclick=e=>{
  const btn=e.target.closest('button');
  if(btn?.hasAttribute('data-value'))return finish(btn.dataset.value);
  if(btn?.hasAttribute('data-dismiss'))return finish();
  if(btn?.hasAttribute('data-filter')){
   filter=Number(btn.dataset.filter);
   for(const el of strip.children)el.setAttribute('aria-pressed',el===btn);
   btn.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduce.matches?'auto':'smooth'});
   renderCategories();
   motion(results,[{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}],175);
   return;
  }
  if(e.target===sheet&&outside(sheet,e))finish();
 };
 sheet.oncancel=e=>{e.preventDefault();finish()};
 input.oninput=renderCategories;
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur()}};
 dragToDismiss(sheet,()=>finish());
 trigger.setAttribute('aria-expanded','true');
 $('#app').append(sheet);
 renderCategories();sheet.showModal();
}
function captureDraft(){
 const form=$('form',dialog);if(!form||!editing)return;
 const data=Object.fromEntries(new FormData(form));if(!data.name?.trim())return;
 const draftId=id();
 local.set('draft',{...editing,...data,draftId});
 return draftId;
}
function form(kind,key,draft){
 const isItem=kind==='item',f=folder(),edit=isItem?f.items.find(i=>i.id===key):key?folder(key):null;
 let icon=icons.includes(draft?.icon)?draft.icon:edit?.icon??(isItem?3:'bag'),selected=draft?.manual??!!(draft||edit);
 const title=(edit?'Sunting ':isItem?'Tambah ':'Folder ')+(isItem?'barang':edit?'folder':'baharu');
 const category=draft?.cat??edit?.cat??'';
 const orderButton=(act,txt,ic)=>`<button type="button" data-a="${act}">${svg(ic)}${txt}</button>`;
 panel(title,`<form><label>Nama ${isItem?'barang':'folder'}<input autocomplete="off" required maxlength="${isItem?140:100}" name="name" placeholder="${isItem?'Contoh, Kemeja putih':'Contoh, Balik kampung'}" value="${esc(draft?.name??edit?.name??'')}"></label>
 ${isItem?`<div class="fields"><div class="label"><span id="categoryLabel">Kategori</span>
 <input type="hidden" name="cat" value="${esc(category)}">
 <button type="button" id="categoryButton" ${edit||draft?'autofocus':''} data-a="chooseCategory" aria-haspopup="dialog" aria-expanded="false"
 aria-labelledby="categoryLabel categoryValue" class="catSelect${category?'':' unset'}"><span id="categoryValue">${esc(category||'Pilih kategori')}</span>${svg('ChevronDown')}</button></div><label>Kuantiti<input name="q" type="number" inputmode="numeric" value="${esc(draft?.q??edit?.q??1)}" min="1" max="9999" required></label></div>`:''}
 ${choices(isItem)}
 <button class="primary" type="submit">${edit?'Simpan perubahan':isItem?'Tambah barang':'Cipta folder'}</button>
 ${edit?`<div class="order mini">${orderButton('up','Naik','MoveUp')}${orderButton('down','Turun','MoveDown')}${isItem?orderButton('remove','Padam','Trash2'):''}</div>`:''}
 ${!edit&&!isItem?row('templates','Files','Pilih templat','Mulakan dengan senarai sedia ada'):''}
 ${action('cancel','Batal',null,'mutedBtn')}</form>`,(a,btn)=>{
  if(a==='cancel')return close();
  if(a==='templates')return showTemplates();
  if(a==='chooseCategory')return pickCategory(f,formEl);
  if(a==='iconSearch')return toggleSearch(query.hidden);
  if(a==='autoIcon'){
   if(!query.hidden)toggleSearch(false);
   selected=false;icon=suggestion;highlight();captureDraft();
   pulse(preview,.9,1.04);return;
  }
  if(a.startsWith('group:'))return showGroup(Number(a.slice(6)));
  if(a.startsWith('photo:')){
   selected=true;icon=icons[Number(a.slice(6))];
   if(!query.hidden)toggleSearch(false);
   highlight();pulse($('.art',btn),.82,1.08);captureDraft();return;
  }
  if(a==='up'||a==='down'){
   const all=isItem?f.items:folders;
   const peers=all.filter(x=>isItem?x.cat===edit.cat:x.pin===edit.pin);
   const other=peers[peers.indexOf(edit)+(a==='up'?-1:1)];
   if(!other){$('.formNote',dialog)?.remove();btn.parentNode.insertAdjacentHTML('afterend','<div class="soft formNote">Sudah di hujung kumpulan.</div>');return}
   const u=all.indexOf(edit),v=all.indexOf(other);
   [all[u],all[v]]=[all[v],all[u]];transaction(isItem?f:null);close(true);remember();render();return;
  }
  if(a==='remove'){
   const idx=f.items.indexOf(edit);f.items.splice(idx,1);
   transaction(f);refresh(f);close(true);
   tell('Barang dipadam.','Buat asal',()=>{
    if(folder(f.id)!==f||f.items.includes(edit))return;
    f.items.splice(idx,0,edit);transaction(f);refresh(f)
   },5000);
  }
 });
 editing={kind,key,fid:current,icon,manual:selected};
 const tabs=$$('.iconTabs button',dialog),pages=$$('.choices',dialog);
 const cells=$$('.choice',dialog),label=$('.iconDetails span',dialog);
 const grid=$('.iconGrid',dialog),query=$('#iconQuery',dialog),find=$('[data-a=iconSearch]',dialog);
 const preview=$('.iconPreview',dialog),mode=$('.iconDetails b',dialog),auto=$('.autoPick',dialog);
 const formEl=$('form',dialog),name=formEl.elements.name;
 let activeGroup=-1,activeCell=null,suggestion=autoIcon(name.value);
 function revealTab(index,animate){
  const tab=tabs[index],strip=tab.parentElement;
  const left=tab.offsetLeft-(strip.clientWidth-tab.offsetWidth)/2;
  strip.scrollTo({left,behavior:animate&&!reduce.matches?'smooth':'auto'});
 }
 function showGroup(index){
  if(!query.hidden)return;
  if(index===activeGroup){revealTab(index,true);return}
  tabs.forEach((tab,i)=>{
   tab.setAttribute('aria-pressed',i===index);
   pages[i].hidden=i!==index;
  });
  if(activeGroup!==-1)motion(pages[index],[{opacity:.6,transform:'translateX('+(index>activeGroup?8:-8)+'px)'},{opacity:1,transform:'none'}],170);
  revealTab(index,activeGroup!==-1);activeGroup=index;
 }
 function filterIcons(){
  const matches=searchIcons(query.value);
  cells.forEach((el,i)=>{const hide=!matches.has(icons[i]);if(el.hidden!==hide)el.hidden=hide});
  $('.iconEmpty',dialog).hidden=matches.size>0;
  grid.scrollTop=0;
 }
 function toggleSearch(open){
  query.hidden=!open;query.value='';
  find.setAttribute('aria-expanded',open);
  find.innerHTML=open?'Tutup':svg('Search')+'Cari';
  $('.iconTabs',dialog).hidden=open;
  grid.classList.toggle('finding',open);
  pages.forEach((page,i)=>{page.hidden=!open&&i!==activeGroup});
  filterIcons();
  if(open)query.focus();else{query.blur();revealTab(activeGroup,false)}
 }
 query.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();query.blur()}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();toggleSearch(false);find.focus()}
 };
 function updateMode(){
  if(!isItem)return;
  mode.textContent=selected?'Ikon pilihan':'Cadangan ikon';
  auto.setAttribute('aria-pressed',!selected);
  auto.setAttribute('aria-label','Auto · '+iconLabels.get(suggestion));
  auto.innerHTML=(selected&&icon!==suggestion?art(suggestion):'')+'Auto';
 }
 function highlight(){
  editing.icon=icon;editing.manual=selected;
  label.textContent=iconLabels.get(icon);
  preview.innerHTML=art(icon);
  updateMode();
  activeCell?.setAttribute('aria-pressed',false);
  activeCell=cells[icons.indexOf(icon)];
  activeCell.setAttribute('aria-pressed',true);
  showGroup(pages.indexOf(activeCell.parentElement));
 }
 formEl.oninput=e=>{
  if(e.target===query)return filterIcons();
  if(!query.hidden)toggleSearch(false);
  name.setCustomValidity('');
  if(isItem&&e.target===name){
   const next=autoIcon(name.value);
   if(suggestion!==next){
    suggestion=next;
    if(!selected){icon=next;highlight();pulse(preview,.92,1.03)}
    else updateMode();
   }
  }
  captureDraft();
 };
 formEl.onsubmit=e=>{
  e.preventDefault();if(hold||locked)return;
  const label=name.value.trim();
  if(!label){name.setCustomValidity('Masukkan nama.');name.reportValidity();return}
  const draftId=captureDraft();
  if(isItem){
   const cat=formEl.elements.cat.value.trim(),q=Number(formEl.elements.q.value),data={name:label,cat,q,icon};
   if(edit)Object.assign(edit,data);else f.items.push({...data,id:id(),done:false});
   f.closed=f.closed.filter(c=>c!==cat);transaction(f,draftId);close(true,false);
   if(!edit){
    state(current).filter=0;state(current).anchor=null;render();
    $('[data-key="'+f.items[f.items.length-1].id+'"]')?.scrollIntoView({block:'nearest'});
   }else refresh(f);
  }else if(edit){Object.assign(edit,{name:label,icon});transaction(edit,draftId);close(true,false);render()}
  else{const newF={id:id(),name:label,icon,pin:false,items:[],closed:[]};folders.unshift(newF);transaction(null,draftId);close(true,false);enter(newF.id)}
 };
 highlight();
 if(!edit&&!draft)name.focus({preventScroll:true});
}
function templateAdd(n){
 const f=template(n);folders.push(f);transaction();close(true);enter(f.id);
}
function showTemplates(){
 panel('Pilih templat','<p class="hint">Semua barang bermula tanpa tanda.</p>'+templates.map((t,i)=>folderRow(template(i),i)).join(''),a=>templateAdd(Number(a.split(':')[1])));
}
function more(){
 const f=folder();
 panel(f.name,
 row('rename','Pencil','Sunting folder','Nama, ikon dan kedudukan')+
 row('pin','Pin',f.pin?'Nyahsemat folder':'Semat di atas')+row('copy','Copy','Salin folder','Salinan bermula tanpa tanda')+
 row('clear','RotateCcw','Kosongkan tanda')+row('remove','Trash2','Padam folder','',true)+action('dismiss','Kembali',null,'mutedBtn'),a=>{
  if(a==='rename')return form('folder',current);
  if(a==='pin'){f.pin=!f.pin;transaction(f);close(true);remember();render();tell(f.pin?'Folder disemat.':'Sematan dibuang.')}
  if(a==='copy'){const c=copyFolder(f);folders.unshift(c);transaction();close(true);enter(c.id);tell('Folder disalin.')}
  if(a==='clear')confirmAct('Kosongkan semua tanda?','Nama dan kuantiti barang akan kekal.','Kosongkan tanda',()=>{f.items.forEach(i=>i.done=false);transaction(f);state(current).filter=0;render()},true);
  if(a==='remove')confirmAct('Padam folder?',f.name+' dan '+f.items.length+' barang di dalamnya akan dipadam.','Padam folder',()=>{folders=folders.filter(x=>x!==f);delete states[f.id];transaction();back()},true);
 });
}
function tabs(){
 panel('Tukar folder',ordered().map(f=>folderRow(f)).join('')+action('new','Folder baharu'),a=>{
  close(true);
  if(a==='new')return form('folder');
  const fid=a.split(':')[1];
  if(fid!==current)enter(fid,state(current).filter===1?1:undefined);
 });
}
function search(){
 panel('Cari barang dan folder','<input type="search" aria-label="Carian" autocomplete="off" placeholder="Nama barang, folder atau kategori"><div class="searchResults"></div>',a=>{
  const [,fid,key]=a.split(':');close(true);
  if(key){const f=folder(fid),cat=f.items.find(i=>i.id===key)?.cat;if(f.closed.includes(cat)){f.closed=f.closed.filter(c=>c!==cat);transaction(f)}}
  enter(fid,0,key)
 });
 const input=$('input',dialog),target=$('.searchResults');
 const index=ordered().flatMap(f=>[{id:f.id,label:f.name,tags:'',icon:f.icon},...f.items.map(i=>({id:f.id+':'+i.id,label:i.name,tags:f.name+(i.cat?' · '+i.cat.toUpperCase():''),icon:i.icon}))]);
 function update(){
  const q=input.value.toLowerCase().trim();
  let count=0,html='';
  for(const r of index)if((r.label+' '+r.tags).toLowerCase().includes(q)){
   if(++count>80)break;
   html+=`<button class="rowbtn" data-a="result:${r.id}">${art(r.icon)}<b>${esc(r.label)}<span class="soft">${esc(r.tags||'Folder')}</span></b>${svg('ChevronRight')}</button>`;
  }
  target.innerHTML=html||'<div class="empty">Tiada hasil carian.</div>';
  if(count>80)target.insertAdjacentHTML('beforeend','<p class="hint">Perincikan carian untuk mengecilkan senarai.</p>');
 }
 input.oninput=update;input.focus();update();
}
function settings(){
 const draft=local.get('draft');
 panel('Tetapan',`<div class="mini">${brand}</div><p class="hint">Versi ${VERSION} · ${native?'Android':'Web'} · Simpanan pada peranti ini</p>`+
 row('update','RefreshCw','Kemas kini',updater.status())+
 (draft&&(!draft.fid||folder(draft.fid))?row('draft','SquarePen','Teruskan draf',draft.name):'')+
 row('save','Download','Eksport sandaran',folders.length+' folder · Fail JSON')+row('restore','Upload','Pulihkan sandaran','Semak kandungan sebelum mengganti')+
 row('template','Copy','Gunakan templat')+
 row('vibrate','Smartphone','Getaran ringan',local.get('haptic',true)?'Aktif jika disokong':'Dimatikan')+
 row('show','LayoutGrid','Templat pantas',local.get('hideTips')?'Disembunyikan':'Pada halaman utama jika folder sedikit')+
 row('about','Info','Tentang MyChecklist')+action('dismiss','Kembali',null,'mutedBtn'),async a=>{
  if(a==='update')return updater.manual();
  if(a==='vibrate'){local.set('haptic',!local.get('haptic',true));settings()}
  if(a==='show'){local.set('hideTips',!local.get('hideTips'));render();settings()}
  if(a==='template')showTemplates();
  if(a==='draft'){close(true);if(draft.fid)enter(draft.fid);form(draft.kind,draft.key,draft)}
  if(a==='about')panel('MyChecklist',`<p>Versi ${VERSION}</p><p class="hint">Senarai disimpan pada peranti ini. Eksport sandaran sebelum memadam aplikasi atau data pelayar. Sandaran mengandungi butiran senarai anda.</p><p class="hint">Leret kiri atau kanan untuk menukar folder. Ketik nama barang untuk menyunting atau menyusun semula.</p>${action('dismiss','Faham',null)}`,()=>{});
  if(a==='save'){
   try{
    await flush();
    const txt=JSON.stringify({app:'MyChecklist',format:1,exported:new Date().toISOString(),folders});
    if(native){await call('export',{text:txt});close(true);tell('Sandaran disimpan.')}
    else{const url=URL.createObjectURL(new Blob([txt],{type:'application/json'})),el=document.createElement('a');
     el.href=url;el.download='MyChecklist-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);close(true)}
   }catch(e){close(true);tell('Sandaran tidak disimpan.')}
  }
  if(a==='restore'){$('#restore').value='';$('#restore').click()}
 });
}
$('#restore').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>16*1024*1024)throw Error();
  const data=JSON.parse(await file.text()),replacement=validate(data);
  confirmAct('Pulihkan sandaran?',replacement.length+' folder dan '+replacement.reduce((s,x)=>s+x.items.length,0)+' barang akan menggantikan senarai semasa. Eksport salinan dahulu jika perlu.','Gantikan senarai',async()=>{
   folders=replacement;states=Object.create(null);current=null;homeY=0;local.set('draft',null);transaction();render();
   try{await flush();if(folders===replacement)tell('Sandaran dipulihkan.')}catch{}
  },true);
 }catch{panel('Fail tidak sah','<p>Pilih fail sandaran MyChecklist berformat JSON sehingga 16 MB. Rekod semasa dikekalkan.</p>'+action('dismiss','Faham',null),()=>{})}
};
screen.onclick=e=>{
 const btn=e.target.closest('[data-a]');if(!btn)return;
 if(locked||dialog.open||hold||performance.now()<blockUntil){e.preventDefault();return}
 const [a,k]=btn.dataset.a.split(':');lastInput=Date.now();
 switch(a){
 case 'open':enter(k);break;
 case 'home':back();break;
 case 'use':templateAdd(Number(k));break;
 case 'new':form('folder');break;
 case 'add':form('item');break;
 case 'edit':form('item',k);break;
 case 'more':more();break;
 case 'tabs':tabs();break;
 case 'tick':tick(k,btn);break;
 case 'filter':setFilter(Number(k));break;
 case 'cat':toggleCategory(btn,Number(k));break;
 case 'search':search();break;
 case 'settings':settings();break;
 case 'hideTips':local.set('hideTips',true);render();break;
 case 'retry':location.reload();break;
 }
};

function abortDrag(){
 if(!gesture)return;
 gesture.next?.remove();gesture.page.style.transform='';gesture=null;
}
function shift(g){
 const offset=g.dx,dir=offset<0?1:-1,adj=g.all[g.index+dir];
 if(g.side!==dir){
  g.next?.remove();g.next=null;g.side=dir;
  if(adj){
   g.view.insertAdjacentHTML('beforeend',details(adj,true));g.next=g.view.lastElementChild;
   restoreScroll(g.next,adj);
  }
 }
 const dx=g.next?Math.sign(offset)*Math.min(g.w,Math.abs(offset)):offset*.18;
 g.page.style.transform='translate3d('+dx+'px,0,0)';
 if(g.next)g.next.style.transform='translate3d('+(dx+dir*g.w)+'px,0,0)';
}
screen.addEventListener('pointerdown',e=>{
 lastInput=Date.now();
 if(!current||hold||!e.isPrimary||e.button!==0||dialog.open||e.target.closest('.topline .ico,.foot,.filters'))return;
 const view=$('.viewport'),r=view.getBoundingClientRect();
 if(e.clientX<r.left+19||e.clientX>r.right-19)return;
 abortDrag();
 gesture={pid:e.pointerId,view,page:view.firstElementChild,x:e.clientX,y:e.clientY,t:e.timeStamp,dx:0,speed:0,w:r.width};
},{passive:true});
screen.addEventListener('pointermove',e=>{
 const g=gesture;if(!g||e.pointerId!==g.pid)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.drag){
  if(Math.hypot(dx,dy)<10)return;
  if(Math.abs(dx)<Math.abs(dy)*1.35){gesture=null;return}
  g.all=ordered();g.index=g.all.findIndex(f=>f.id===current);
  g.drag=true;g.view.setPointerCapture(e.pointerId);remember();
  g.page.getAnimations().forEach(a=>a.cancel());
 }
 g.speed=(dx-g.dx)/Math.max(1,e.timeStamp-g.t);g.t=e.timeStamp;g.dx=dx;
 if(!g.frame)g.frame=requestAnimationFrame(()=>{if(gesture===g)shift(g);g.frame=0});
},{passive:true});
function dragEnd(e){
 const g=gesture;if(!g||g.pid!==e.pointerId)return;
 gesture=null;
 if(!g.drag)return;
 blockUntil=performance.now()+90;lastInput=Date.now();
 shift(g);const speed=e.timeStamp-g.t<100?g.speed:0;
 const index=e.type==='pointercancel'?g.index:swipeTarget(g.index,g.dx,speed,g.w,g.all.length);
 const dir=index-g.index,move=!!(g.next&&dir===g.side);
 const finish=()=>{
  if(!g.view.isConnected){hold=false;return}
  if(move){g.page.remove();g.next.removeAttribute('aria-hidden');g.next.inert=false;g.next.style.transform='';current=g.all[index].id;
  }else{g.next?.remove();g.page.style.transform=''}
  hold=false;
 };
 if(reduce.matches){finish();return}
 hold=true;
 const ms=Math.min(250,Math.max(160,235-Math.abs(speed)*45));
 const arr=[g.page,g.next].filter(Boolean).map((el,k)=>el.animate([{transform:el.style.transform},{transform:'translate3d('+((k?g.side:0)-(move?dir:0))*g.w+'px,0,0)'}],{duration:ms,easing:'cubic-bezier(.15,.62,.15,1)',fill:'forwards'}));
 let done=false;
 const settle=()=>{if(done)return;done=true;hold=false;finish();arr.forEach(a=>a.cancel());screen.removeEventListener('pointerdown',settle,true)};
 screen.addEventListener('pointerdown',settle,true);arr[0].onfinish=settle;
}
screen.addEventListener('pointerup',dragEnd);screen.addEventListener('pointercancel',dragEnd);
document.addEventListener('scroll',()=>lastInput=Date.now(),{passive:true,capture:true});
const sync=!native&&window.BroadcastChannel?new BroadcastChannel('mychecklist-v1'):null;
let syncing=false,readTimer,epoch=0;
const canRefresh=()=>booted&&!busy()&&!editing&&!hold&&!gesture&&!dialog.open&&!document.hidden;
async function syncRead(){
 if(!dirty||syncing||!booted||dialog.open||document.hidden)return;
 clearTimeout(readTimer);
 if(!canRefresh()){readTimer=setTimeout(syncRead,300);return}
 const stamp=epoch;
 syncing=true;
 try{
  // A read must never advance the stored revision while the view is stale.
  const data=await read(true,()=>canRefresh()&&stamp===epoch);
  if(!data)return;
  remember();folders=data;dirty=false;render();
 }catch{dirty=false;tell('Senarai tidak dapat disegerakkan. Buka semula aplikasi.')}
 finally{syncing=false;if(dirty)readTimer=setTimeout(syncRead,250)}
}
if(sync)sync.onmessage=()=>{epoch++;dirty=true;syncRead()};
dialog.addEventListener('close',()=>syncRead());
const updater=updates({panel,action,esc,tell,local,canShow:()=>booted&&!busy()&&!gesture&&!hold&&!dialog.open&&!document.hidden&&Date.now()-lastInput>700,persistSession});
function failPage(){
 screen.innerHTML='<section class="page"><div class="empty"><h2>Simpanan tidak dapat dibuka</h2><p>Semak ruang storan dan tutup tetingkap lain. Data asal tidak dipadam.</p>'+action('retry','Cuba lagi','RotateCcw')+'</div></section>';
}
window.mcBackground=()=>{if(booted)updater.pause()};
window.mcForeground=()=>{if(booted)updater.resume()};
window.addEventListener('pagehide',()=>{window.mcPause();window.mcBackground()});
window.addEventListener('pageshow',e=>{if(e.persisted)window.mcForeground()});
document.addEventListener('visibilitychange',()=>{
 if(!booted)return;
 if(document.hidden){window.mcPause();window.mcBackground()}else{syncRead();window.mcForeground()}
});
async function start(){
 try{
  folders=await read();
  const saved=local.get('view');
  if(saved){homeY=saved.homeY||0;states=Object.assign(Object.create(null),saved.states||{});if(folder(saved.current))current=saved.current}
  if(current&&!native&&history.state?.mcl!=='folder')history.pushState({mcl:'folder'},'',location.href);
  render();booted=true;
 }catch(e){console.error('Storan MyChecklist',e);failPage();return}
 updater.start();
}
start();

