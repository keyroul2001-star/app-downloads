'use strict';
// All three columns use a single signed-in workspace, source revision and status queue.
const deskState={three:true};
const boardVisible=()=>!$('#board').hidden;
iconPaths.panes='<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M9 4v16m6-16v16"/>';
function clearBoard(){
 Object.assign(deskState,{calendar:'Konten',contentDate:'',scriptDate:'',plan:'',daily:'',who:'',type:'',
  term:'',scriptTerm:'',selected:null,focusFrom:null,fold:new Set(),docs:[],limit:60,scriptLimit:60,filters:false});
 for(const el of document.querySelectorAll('#board-top,#board-jump,.pane>div')){el.replaceChildren();el._last=null;}
}
clearBoard();
function boardTop(){
 const account=demo?`<a class="leave" href="./" ${labelAttr(tr('Keluar demo','Exit demo'))}>${icon('exit')}<span>${tr('Keluar demo','Exit demo')}</span></a>`:
  `<button class="board-user" data-open="team" ${labelAttr(staff?.email||tr('Log masuk staf','Staff login'))}>${staff?esc(staff.email?.[0]?.toUpperCase()||'OM'):icon('person')}</button>`;
 const last=get('sheetSync',0),lastSync=last?tr('Sync terakhir','Last synced')+' · '+new Date(last).toLocaleString(lang(),{timeZone:'Asia/Kuala_Lumpur',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}):'';
 putHTML($('#board-top'),`<div class="b-brand"><img src="mark.png" alt="OneMart"><img class="board-title" src="om-title.svg" alt="OM Content Tracker"></div>
  <button id="board-connection" ${demo?'data-cmd="demo"':'data-open="team"'}></button>
  <div class="board-actions"><span id="stamp">${esc(lastSync)}</span>
  <button class="b-sync" data-cmd="refresh" ${labelAttr(tr('Segar semula','Refresh')+(lastSync?' · '+lastSync:''))} ${refreshing?'disabled':''}>${icon('refresh')}<span>${tr('Segar semula','Refresh')}</span></button>
  <button class="square installer" data-cmd="install" ${labelAttr(installLabel())}>${icon('install')}</button>
  ${iconButton('keys',tr('Pintasan papan kekunci','Keyboard shortcuts')+' (?)','keyboard')}
  <button class="square" data-open="" ${labelAttr(tr('Tetapan','Settings'))}>${faceIcon('settings')}</button>
  ${account}</div>`);
 drawConnection();
 const flags=$('#board-flags');
 for(const name of ['#team-banner','#health'])if($(name).parentNode!==flags)flags.append($(name));
 putHTML($('#board-jump'),[['plan','Konten','Content'],['daily','Utama','Home'],['scripts-pane','Skrip','Scripts']].map(([id,ms,en])=>`<button data-jump="${id}">${tr(ms,en)}</button>`).join(''));
}
function paneTitle(target,tab,title,img,date){
 const ctrl=tab==='Utama'?`<span class="b-date">${date}</span>`:
  `<button data-cal="${tab}" class="b-date" aria-haspopup="dialog" ${labelAttr(tr('Pilih tarikh','Choose date')+' · '+title)}>${icon('calendar')}${date}${icon('right')}</button>`;
 putHTML($('#'+target+'-head'),`<div class="pane-top"><img src="ui-${img}.webp" alt=""><h2 id="${target}-title">${title}</h2>${ctrl}
 <button data-enlarge="${tab}" class="square" ${labelAttr(tr('Besarkan','Expand')+' · '+title)}>${icon('expand')}</button></div>`);
}
function statusTabs(key,all){
 const done=all.filter(i=>i.state==='done').length;
 const options=[['',tr('Semua','All'),all.length],['pending',tr('Belum shoot','To shoot'),all.length-done],['done',tr('Siap shoot','Shot'),done]];
 return `<div class="tabs b-tabs" role="group" aria-label="${tr('Status shoot','Shoot status')}">${options.map(([id,label,n])=>`<button data-col="${key}" data-filter="${id}" aria-pressed="${deskState[key]===id}">${label} <span>${n}</span></button>`).join('')}</div>`;
}
function searchBoard(key,label,extra=''){
 return `<div class="b-search"><div class="search-field">${icon('search')}<input id="${key}" type="search" autocomplete="off" ${labelAttr(label)} value="${esc(deskState[key])}" placeholder="${label}">${key==='term'?'<kbd>Ctrl K</kbd>':''}</div>${extra}</div>`;
}
function chooseControl(id,label,all){
 const allOptions=[...new Set([...all,deskState[id]].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 return `<select id="${id}" aria-label="${label}"><option value="">${label}</option>${allOptions.map(x=>`<option ${deskState[id]===x?'selected':''} value="${esc(x)}">${esc(x)}</option>`).join('')}</select>`;
}
function blankBoard(message,cta=''){
 return `<div class="b-empty"><img src="om-studio.webp" alt=""><strong>${message}</strong>${cta}</div>`;
}
function boardLine(item,mode){
 const {row,key,entry}=item;
 const done=item.state==='done',title=mode==='scripts'?entry.title:row[2];
 const meta=mode==='scripts'?[row[4],row[3]]:mode==='daily'?[row[1],row[4]]:[row[1],row[3],row[4]];
 const active=deskState.selected===key;
 const titleButton=`<button class="b-topic" data-b-key="${esc(key)}" data-from="${mode}" aria-pressed="${active}" aria-label="${esc([title,row[4]].filter(Boolean).join(' · '))}">
   ${mode==='daily'?'':hostFaces(row[3])||(mode==='scripts'?`<span class="doc-icon">${icon('script')}</span>`:'')}
   <span class="b-title"><strong>${esc(title)}</strong><small>${meta.filter(Boolean).map(esc).join(' · ')}</small></span>
   ${mode==='scripts'?icon('right'):''}</button>`;
 return `<div class="b-line ${active?'chosen':''}">${titleButton}${mode==='scripts'?'':statusControl(item)}</div>`;
}
function drawPlan(updateInputs=true){
 const s=deskState,start=today(),end=upcomingLimit(start),day=s.contentDate;
 paneTitle('plan','Konten',tr('Konten','Content'),'video',day?shortDate(day):shortDate(start)+' – '+shortDate(end));
 const all=[];
 for(const [d,refs] of scheduleIndex().byDay){
  if(day?d!==day:d<start||d>end)continue;
  all.push(...refs);
 }
 const term=clean(s.term),team=teamSource();
 const list=all.filter(({row})=>(!s.who||s.who===row[3])&&(!s.type||s.type===row[1])&&(!term||clean(row.slice(1,5).join(' ')).includes(term)))
  .sort((a,b)=>a.row[0].localeCompare(b.row[0])).map(i=>resolveItem(i,team));
 const tools=$('#plan-filter');
 if(updateInputs||!$('#term')){
  const on=s.filters||s.who||s.type;
  const box=searchBoard('term',tr('Cari topik, ID atau host','Find topic, ID or host'),`<button data-board="filter" class="square" aria-expanded="${!!on}" ${labelAttr(tr('Tapis host dan jenis','Filter host and type'))}>${icon('filter')}</button>`);
  const choices=on?`<div class="b-choices">${chooseControl('who',tr('Semua host','All hosts'),all.map(i=>i.row[3]))}${chooseControl('type',tr('Semua jenis','All types'),all.map(i=>i.row[1]))}<button class="square" data-board="clear" ${labelAttr(tr('Kosongkan penapis','Clear filters'))}>${icon('close')}</button></div>`:'';
  putHTML(tools,box+choices+'<div id="plan-tabs"></div>');
  if($('#term').value!==s.term)$('#term').value=s.term;
 }
 putHTML($('#plan-tabs'),statusTabs('plan',list));
 const filtered=list.filter(i=>!s.plan||s.plan===i.state);
 let prev='',html='';
 for(const i of filtered.slice(0,s.limit)){
  if(i.row[0]!==prev){
   prev=i.row[0];html+=`<h3 class="b-day">${fmt(prev)}${prev===start?`<span>${tr('Hari ini','Today')}</span>`:''}</h3>`;
  }
  html+=boardLine(i,'plan');
 }
 if(filtered.length>s.limit)html+=`<button class="more" data-board="more">${tr('Papar lagi','Show more')} (${filtered.length-s.limit})</button>`;
 const filteredOut=s.who||s.type||s.term||s.plan;
 putHTML($('#plan-body'),html||blankBoard(filteredOut?tr('Tiada padanan','No matches'):tr('Tiada konten dijadualkan','Nothing scheduled'),filteredOut?`<button data-board="clear">${tr('Set semula','Reset')}</button>`:`<button data-cal="Konten">${tr('Pilih tarikh lain','Choose another date')}</button>`));
}
function drawToday(){
 const all=makeItems(today()),n=all.length,done=all.filter(i=>i.state==='done').length,pct=n?Math.round(done/n*100):0;
 paneTitle('daily','Utama',tr('Utama','Home'),'home',fmt(today()));
 const hero=$('#daily-hero'),id=[n,done,lang()].join('|');
 if(hero.dataset.progress!==id||!hero.firstElementChild){
  hero.dataset.progress=id;
  const copy=`<div class="today-copy"><strong>${tr('Shoot hari ini','Today’s shoot')}</strong>
  <div class="ratio">${done}<small> / ${n}</small></div><p>${tr('konten siap shoot','videos shot')}</p>
  <div class="reading"><div class="track" role="progressbar" aria-label="${tr('Kemajuan shoot','Shoot progress')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div><b>${pct}%</b></div></div>`;
  const previous=hero.querySelector('.today-copy');
  if(previous)previous.outerHTML=copy;
  else hero.innerHTML=`<div class="clouds" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  ${copy}${islandArt('home')}`;
 }
 putHTML($('#daily-filter'),statusTabs('daily',all));
 const groups=new Map();
 for(const item of all){
  const name=item.row[3]||tr('Tanpa host','Unassigned');
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(item);
 }
 let out='';
 for(const [name,group] of groups){
  const visible=group.filter(i=>!deskState.daily||deskState.daily===i.state);
  if(!visible.length)continue;
  const count=group.filter(i=>i.state==='done').length,fold=deskState.fold.has(name);
  out+=`<section class="b-group"><button class="b-host" data-fold="${esc(name)}" aria-expanded="${!fold}">${hostChip(name)}<span>${count}/${group.length} ${tr('siap','done')}</span>${icon('right')}</button>
   ${fold?'':visible.map(i=>boardLine(i,'daily')).join('')}</section>`;
 }
 putHTML($('#daily-body'),out||blankBoard(n?tr('Tiada konten dengan status ini','No matching status'):tr('Tiada konten hari ini','Nothing scheduled today'),n?`<button data-col="daily" data-filter="">${tr('Semua konten','All content')}</button>`:''));
}
function datedScripts(day){
 if(cfg?.doc&&!cfg.scriptSheet)return scriptSections().filter(e=>e.date===day).map((e,i)=>({key:'doc-'+day+'-'+i,row:[day,'',e.title,'',''],entry:e,doc:true}));
 return makeItems(day).map(i=>({...i,entry:scriptFor(i.row)})).filter(i=>i.entry);
}
function drawScripts(updateInputs=true){
 const s=deskState,day=s.scriptDate||today(),body=$('#scripts-body'),tools=$('#scripts-filter');
 paneTitle('scripts','Skrip',tr('Skrip','Scripts'),'script',localeDate(day,{day:'numeric',month:'short',year:'numeric'}));
 const q=clean(s.scriptTerm);
 s.docs=datedScripts(day).filter(i=>!q||clean([i.row[4],i.row[3],i.entry.title,i.entry.text,i.entry.note].join(' ')).includes(q));
 let match=s.selected?itemFor(s.selected):null;
 if(match&&match.row[0]===day)match.entry=scriptFor(match.row);
 else match=s.docs.find(i=>i.key===s.selected)||null;
 if(!match){
  s.selected=null;detailItem=null;
  if(updateInputs||!$('#scriptTerm'))putHTML(tools,searchBoard('scriptTerm',tr('Cari tajuk, ID atau teks skrip','Search title, ID or script'))+'<div id="scripts-counter"></div>');
  if($('#scriptTerm').value!==s.scriptTerm)$('#scriptTerm').value=s.scriptTerm;
  putHTML($('#scripts-counter'),`<h3 class="b-day">${s.docs.length} ${tr('skrip',s.docs.length===1?'script':'scripts')}<span>${shortDate(day,true)}</span></h3>`);
  const hint=q?`<button data-board="reset-scripts">${tr('Set semula','Reset')}</button>`:`<button data-cal="Skrip">${tr('Pilih tarikh lain','Choose another date')}</button>`;
  const next=s.docs.length>s.scriptLimit?`<button class="more" data-board="more-scripts">${tr('Papar lagi','Show more')}</button>`:'';
  putHTML(body,s.docs.slice(0,s.scriptLimit).map(i=>boardLine(i,'scripts')).join('')+next||blankBoard(q?tr('Tiada padanan','No matches'):tr('Tiada skrip untuk tarikh ini','No scripts for this date'),hint));
  return;
 }
 detailItem=match;
 const {entry,row,doc}=match;
 const selected=s.docs.findIndex(i=>i.key===s.selected);
 const step=(offset,txt,dir)=>`<button class="square" data-step="${offset}" ${labelAttr(txt)} ${selected<0||!s.docs[selected+offset]?'disabled':''}>${icon(dir)}</button>`;
 putHTML(tools,`<div class="b-back"><button data-board="back">${icon('left')}${tr('Senarai skrip','Script list')}</button>${selected>=0?`<small>${selected+1} / ${s.docs.length}</small>`:''}
  ${step(-1,tr('Skrip sebelumnya','Previous script'),'left')}${step(1,tr('Skrip seterusnya','Next script'),'right')}</div>`);
 const title=entry?.title||row[2],other=row[5]&&validDoc(row[5])?`<a class="action" target="_blank" rel="noopener noreferrer" href="${esc(row[5])}">${tr('Buka dokumen','Open document')}</a>`:'';
 const text=entry?`<div class="detail-actions"><button data-cmd="copy">${icon('copy')}${tr('Salin','Copy')}</button><button data-cmd="expand">${icon('expand')}${tr('Skrip penuh','Full script')}</button></div>
 <article class="body-text" tabindex="0">${esc(entry.text)}</article>${entry.note?`<section class="remarks"><strong>${tr('Nota','Notes')}</strong><p>${esc(entry.note)}</p></section>`:''}`:blankBoard(row[4]?tr('Skrip belum tersedia untuk ID ini.','No script for this ID yet.'):tr('Semak Content ID pada jadual.','Check the Content ID in your schedule.'),other);
 putHTML(body,`<div class="b-reading"><h3>${esc(title)}</h3><p class="metadata owner-line">${hostFaces(row[3])}<span>${[row[4],row[3],row[1]].filter(Boolean).map(esc).join(' · ')}</span></p>${text}
 ${doc?'':`<div class="detail-foot"><b>${tr('Status shoot','Shoot status')}</b>${statusControl(match)}</div>`}</div>`);
}

function drawBoard(){
 const active=document.activeElement;
 const anchor=active?.closest('.pane')?.id;
 const field=active?.matches('input')?{id:active.id,start:active.selectionStart,end:active.selectionEnd}:null;
 const attr=anchor?['shot','fold','bKey','filter','step'].find(k=>Object.hasOwn(active.dataset,k)):null;
 boardTop();drawScripts();drawPlan();drawToday();
 if($('#calendar-dialog').open)calendar($('#calendar'));
 if(active&&!active.isConnected){
  if(field){
   const el=document.getElementById(field.id);
   if(el){el.focus({preventScroll:true});el.setSelectionRange(field.start,field.end);}
  }else if(attr){
   const el=[...$('#'+anchor).querySelectorAll('button')].find(b=>b.dataset[attr]===active.dataset[attr]);
   el?.focus({preventScroll:true});
  }
 }
}
function boardDate(day){
 const s=deskState,isScript=s.calendar==='Skrip';
 if(isScript){
  s.selected=null;s.scriptDate=day;s.scriptTerm='';s.scriptLimit=60;$('#scripts-body').scrollTop=0;
 }else{
  s.contentDate=day;s.term=s.who=s.type=s.plan='';s.limit=60;$('#plan-body').scrollTop=0;
 }
 drawBoard();
}
function jumpPane(id){
 const col=$('#'+id);
 if($('#columns').scrollWidth>$('#columns').clientWidth+2)col.scrollIntoView({block:'nearest',inline:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function boardPreview(key,from,keyboard=false){
 const s=deskState;
 if(key===s.selected){closeBoardPreview();return;}
 const item=itemFor(key)||s.docs.find(i=>i.key===key);
 if(!item)return;
 if(from!=='scripts')s.scriptTerm='';
 s.selected=key;
 s.scriptDate=item.row[0];
 s.focusFrom=from;drawBoard();
 const el=$('#scripts-body');el.scrollTop=0;
 jumpPane('scripts-pane');
 if(keyboard&&from==='scripts')$('#scripts-filter [data-board="back"]')?.focus({preventScroll:true});
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el.firstElementChild?.animate([{opacity:.05,transform:'perspective(800px) rotateX(-3deg) translateY(8px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
}
function closeBoardPreview(){
 const key=deskState.selected,from=deskState.focusFrom;
 deskState.selected=null;drawBoard();
 const target=[...$('#board').querySelectorAll('[data-b-key]')].find(b=>b.dataset.bKey===key&&b.dataset.from===from);
 target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function enlargePane(tab){
 const s=deskState;
 s.three=false;page=tab;clearHomeFilters();
 selectedDay=tab==='Konten'?s.contentDate:tab==='Skrip'?s.scriptDate:'';
 if(tab==='Konten'){host=s.who;kind=s.type;status=s.plan;query=s.term;}
 if(tab==='Utama')status=s.daily;
 if(tab==='Skrip')query=s.scriptTerm;
 currentKey=s.selected;month=dayHere().slice(0,7);
 render();window.scrollTo(0,0);
}
function allPanes(){
 const s=deskState;
 if(page==='Konten'){s.contentDate=selectedDay;s.who=host;s.type=kind;s.plan=status;s.term=query;}
 if(page==='Utama')s.daily=status;
 if(page==='Skrip'){s.scriptDate=selectedDay;s.scriptTerm=query;}
 if(detailItem){s.selected=detailItem.key;s.scriptDate=detailItem.row[0];}
 else s.selected=null;
 s.three=true;page='Utama';currentKey=null;render();window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 if(globalThis.omNotices?.active())return;
 const button=e.target.closest('button');
 if(!button)return;
 const d=button.dataset,s=deskState;
 if(d.all!==undefined){allPanes();return;}
 if(!boardVisible())return;
 if(d.enlarge){enlargePane(d.enlarge);return;}
 if(d.jump){jumpPane(d.jump);return;}
 if(d.cal){s.calendar=d.cal;drawCalendar();return;}
 if(d.bKey){boardPreview(d.bKey,d.from,!e.detail);return;}
 if(d.step){const i=s.docs.findIndex(v=>v.key===s.selected);const next=s.docs[i+Number(d.step)];if(next)boardPreview(next.key,'scripts');return;}
 if(d.fold!==undefined){
  if(s.fold.has(d.fold))s.fold.delete(d.fold);else s.fold.add(d.fold);
  drawBoard();return;
 }
 if(d.col){s[d.col]=d.filter;s.limit=60;s.fold.clear();drawBoard();$('#'+d.col+'-body').scrollTop=0;return;}
 switch(d.board){
  case 'filter':
   if(s.who||s.type){s.who=s.type='';s.filters=false;}else s.filters=!s.filters;
   drawPlan();break;
  case 'clear':s.limit=60;s.filters=false;s.term=s.who=s.type=s.plan='';drawPlan();break;
  case 'reset-scripts':s.scriptTerm='';drawScripts();break;
  case 'back':closeBoardPreview();break;
  case 'more':s.limit+=60;drawPlan();break;
  case 'more-scripts':s.scriptLimit+=60;drawScripts();break;
 }
});
document.addEventListener('input',e=>{
 if(!boardVisible())return;
 const s=deskState;
 if(e.target.id==='term'){s.term=e.target.value;s.limit=60;drawPlan(false);$('#plan-body').scrollTop=0;}
 if(e.target.id==='scriptTerm'){s.scriptTerm=e.target.value;s.scriptLimit=60;drawScripts(false);$('#scripts-body').scrollTop=0;}
});
document.addEventListener('change',e=>{
 if(!boardVisible()||!['who','type'].includes(e.target.id))return;
 deskState[e.target.id]=e.target.value;deskState.limit=60;drawPlan();$('#plan-body').scrollTop=0;
});
document.addEventListener('keydown',e=>{
 if(!boardVisible()||e.defaultPrevented||e.isComposing||$('dialog[open]'))return;
 const key=e.key.toLowerCase(),s=deskState;
 if((e.ctrlKey||e.metaKey)&&key==='k'){
  e.preventDefault();const el=e.target.closest('#scripts-pane')&&$('#scriptTerm')||$('#term');el.focus();el.select();return;
 }
 if(e.target.closest('input,textarea,select,[contenteditable]')){
  if(key==='escape'&&e.target.matches('input[type=search]')){
   e.preventDefault();e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}));e.target.blur();
  }
  return;
 }
 if(e.altKey&&['1','2','3','j'].includes(key)){
  e.preventDefault();
  if(key==='j'){s.calendar=e.target.closest('#scripts-pane')?'Skrip':'Konten';drawCalendar();}
  else{const id=['plan','daily','scripts-pane'][+key-1];jumpPane(id);$('#'+id+' button')?.focus({preventScroll:true});}
  return;
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(key==='?'){e.preventDefault();shortcuts();}
 if(key==='escape'&&s.selected){e.preventDefault();closeBoardPreview();}
 if(['arrowdown','arrowup'].includes(key)){
  const field=e.target.closest('[data-b-key]');
  if(field){
   const controls=[...field.closest('.pane').querySelectorAll('[data-b-key]')];
   const next=controls[controls.indexOf(field)+(key==='arrowdown'?1:-1)];
   if(next){e.preventDefault();next.focus();if(s.selected)boardPreview(next.dataset.bKey,next.dataset.from);}
  }else if(s.selected&&e.target.closest('#scripts-pane')&&!e.target.closest('article')){
   e.preventDefault();$('#scripts-filter [data-step="'+(key==='arrowdown'?1:-1)+'"]')?.click();
  }
 }
 if(key==='enter'&&s.selected&&e.target.dataset.bKey===s.selected&&detailItem?.entry){e.preventDefault();readSelected();}
});

