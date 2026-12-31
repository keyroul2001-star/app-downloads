'use strict';
// State is scoped to this window. Only source data and preferences persist.
let selectedDay='',month=today().slice(0,7),lastDay=today(),prior='Utama',currentKey=null;
let limit=60,items=[],detailItem=null,refreshing=false,frame=0,focusKey='',lastScope='';
let sortBy='',sortDirection=1,joinForm=false;
const lang=()=>tr('ms-MY','en-GB');
const localeDate=(s,opts)=>new Intl.DateTimeFormat(lang(),{...opts,timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'));
const offsetDay=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10);
const glyphs={
 left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',
 refresh:'M20.5 11a8.5 8.5 0 1 0-2 6M20.5 4v7h-7',
 pc:'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM8 21h8m-4-4v4',
 install:'M4 4h6m-6 0q-2 0-2 2v10q0 2 2 2h16q2 0 2-2v-5M8 21h8m-4-3v3m4-19v11m-4-4 4 4 4-4',
 keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
 sheets:'M4 3h16a1 1 0 0 1 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM3 9h18M3 15h18M10 9v12',
 copy:'M9 8h10q2 0 2 2v10q0 2-2 2H9q-2 0-2-2V10q0-2 2-2Zm7-4q0-2-2-2H5Q3 2 3 4v10q0 2 1 2',
 close:'M6 6l12 12M6 18 18 6',expand:'M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5',
 exit:'M10 4H5q-2 0-2 2v12q0 2 2 2h5m6-13 5 5-5 5m5-5H9',
 sort:'M8 4v16M4 8l4-4 4 4m4 12V5m-4 11 4 4 4-4',
 person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 6 0 1 1 16 0',
 link:'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 1 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 1 0 6 6l2-2',
 play:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8.8l5 3.2-5 3.2Z'
};
for(const [k,d] of Object.entries(glyphs))iconPaths[k]=`<path d="${d}"/>`;
const putHTML=(el,html)=>{if(el._last!==html){el.innerHTML=html;el._last=html;}};
const labelAttr=s=>`aria-label="${esc(s)}" title="${esc(s)}"`;
const iconButton=(cmd,s,g)=>`<button type="button" class="square" data-cmd="${cmd}" ${labelAttr(s)}>${icon(g)}</button>`;
const installLabel=()=>tr('Pasang di PC','Install app');
function sample(){
 const examples=[
  ['Kopi ais tiga lapis','Demonstrasi','Fairuz','Macam mana nak bagi kopi nampak tiga lapis?','Tuang gula melaka ke dalam gelas. Masukkan ais, kemudian susu segar. Akhir sekali, tuang kopi perlahan-lahan di atas ais.','Simpan resipi ni untuk minum petang nanti.'],
  ['Cabaran bakul RM20','Interaksi','Asraf','Dengan dua puluh ringgit, apa yang korang akan pilih?','Beri peserta masa seminit untuk isi bakul. Tunjuk setiap pilihan dan semak jumlahnya di kaunter.','Korang pula nak pilih apa?'],
  ['Tip simpan sayur segar','Tip dapur','Mimi','Baru beli semalam, hari ni sayur dah layu?','Tunjuk cara mengasingkan daun yang rosak. Lap lebihan air dan susun sayur dalam bekas beralas tisu.','Cuba masa kemas barang dapur nanti.'],
  ['Pilihan snek waktu petang','Ulasan','Fairuz','Team rangup atau team lembut?','Buka dua jenis biskut. Rakam tekstur setiap satu dari dekat dan buat perbandingan rasa.','Komen snek kegemaran korang.'],
  ['Di sebalik tabir OneMart','Vlog','Amin','Apa yang berlaku sebelum kedai dibuka?','Rakam susunan stok baharu, semak tanda harga dan tunjuk persediaan kaunter.','Ikut kami untuk tengok rutin pasukan seterusnya.'],
  ['Kenali buah tempatan','Temu bual','Mimi','Boleh teka buah ni dengan mata tertutup?','Beri tiga petunjuk dan rakam reaksi peserta sebelum tunjuk jawapannya.','Berapa banyak yang korang teka betul?'],
  ['Menu sarapan lima minit','Demonstrasi','Asraf','Nak sarapan cepat sebelum masuk kerja?','Sapukan mentega kacang pada roti bakar, tambah hirisan pisang dan potong dua.','Simpan idea ni untuk pagi esok.'],
  ['Pilihan barang dapur minggu ini','Vlog','Amin','Apa yang patut kita tambah dalam senarai dapur?','Ambil bakul dan cari tiga bahan yang boleh digunakan untuk beberapa menu.','Kongsi menu pilihan korang.']
 ];
 cfg={sheet:'https://docs.google.com/spreadsheets/d/OM_DEMO_OFFLINE_1/edit#gid=0',scriptSheet:'https://docs.google.com/spreadsheets/d/OM_DEMO_OFFLINE_1/edit#gid=1'};
 rows=[];sheetScripts={sheet:scriptSource().key,items:{}};
 let n=0;
 for(const day of [0,1,2,3,5,7,-1,-2,10]){
  const count=day===0?8:2+(Math.abs(day)%3);
  for(let i=0;i<count;i++){
   const [title,type,person,start,body,end]=examples[(i+Math.abs(day))%examples.length];
   const id='OM-'+String(101+(n++)).padStart(4,'0');
   rows.push([offsetDay(today(),day),type,title,person,id,'',day<0||(!day&&[1,3,6].includes(i))?'done':'pending']);
   if(day===0&&i===7)continue;
   sheetScripts.items[id]={title,body:`Pembukaan\n${start}\n\nIsi\n${body}\n\nPenutup\n${end}`,note:i%2?'Ambil reaksi spontan dan rakam bunyi asal.':'Rakam menegak 9:16. Ambil satu syot dekat untuk setiap langkah.'};
  }
 }
}
function drawConnection(){
 const here=$('#board').hidden?$('#connection'):$('#board-connection');
 if(!here)return;
 const ok=navigator.onLine&&staff&&teamReady&&!offline&&!failed&&!waiting&&!writesPaused&&!queuedTeamMarks()&&(!sourceHub||sourceReady());
 here.className=ok?'linked':'';
 here.textContent=demo?tr('Mod demo','Demo mode'):!navigator.onLine?tr('Luar talian','Offline'):teamLabel();
}
function sessionChanged(user){
 if(!authLoading&&(user?.uid||'')===(staff?.uid||''))return;
 const old=staff?.uid;
 endSources();++saveRequest;
 staff=user;authLoading=false;showNotice('');clearHomeFilters();joinForm=false;
 if(user)useStaffSource();
 if(old&&!user){
  ++refreshId;++scriptRequest;
  staffBook=get('workspace','');staffSetup=sheetIdPattern.test(staffBook);
  for(const dialog of document.querySelectorAll('dialog[open]:not(.om-modal)'))dialog.close();
  $('#reader-body').textContent='';$('#reader-title').textContent='';$('#reader-note').textContent='';
  page='Utama';$('#settings-content').replaceChildren();
 }else if(user&&page==='Tetapan'&&settingsGroup==='team'){
  if(cfg.sheet){page='Utama';$('#settings-dialog').close();}
  else settingsGroup='sources';
 }
 render();
 if(user||!staffSetup)refreshSources(true);
}
function renderTeamState(){
 if(page!=='Tetapan'){render();return;}
 const el=$('details[data-group="team"] .group-body');
 if(el){el.innerHTML=teamPanel();bindTeam();}
 renderTeamBanner();
}
function clearHomeFilters(){
 host=kind=status=query='';currentKey=null;sortBy='';sortDirection=1;limit=60;focusKey='';
}
function queueSyncRender(){
 if(frame||page==='Tetapan')return;
 frame=requestAnimationFrame(()=>{frame=0;if(page!=='Tetapan')render();});
}
function landing(){
 const opening=staffSetup||joinForm;
 const locked=!!get('workspace','')&&!staff;
 const account=opening&&!staff;
 const invite=`<form id="invitation">
   <label for="invite">${tr('Pautan staf','Staff link')}</label>
   <div class="link-input">${icon('link')}<input id="invite" type="text" spellcheck="false" autocomplete="off" required placeholder="${tr('Tampal pautan jemputan OM','Paste your OM invitation link')}"></div>
   <p id="join-error" role="alert"></p>
   <button class="action">${tr('Sambung pasukan','Join team')} ${icon('arrow')}</button>
  </form>`;
 const body=account?teamPanel():invite;
 const sheet=tr('Sambung Google Sheets','Connect Google Sheets');
 $('#welcome').innerHTML=`<div class="sky-back" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
  <header class="landing-top"><span class="word"><img src="mark.png" alt="">OneMart</span>
  <div><button data-cmd="language">${tr('EN','BM')}</button>
   <button class="installer" data-cmd="install">${icon('install')} ${installLabel()}</button></div></header>
  <div class="welcome-grid"><div class="illustration"><img class="title-art" src="om-title.svg" alt="OM Content Tracker">${islandArt('home')}</div>
   <section class="connect">
    <h1>${account?tr('Log masuk staf','Staff login'):tr('Selamat datang','Welcome')}</h1>
    <p>${account?tr('Gunakan akaun yang sama seperti dalam aplikasi OM di telefon.','Use the same account you use in the OM mobile app.'):tr('Sambungkan PC ini untuk melihat jadual konten, skrip dan status shoot pasukan.','Connect this PC to view the team schedule, scripts and shoot status.')}</p>
    ${body}
    ${account?`<button class="quiet" data-cmd="other-invite">${icon('left')} ${tr('Tukar pautan staf','Change staff link')}</button>`:
      `<div class="or"><span>${tr('atau','or')}</span></div>
      <div class="join-actions"><button ${locked?'hidden':''} data-open="sources">${icon('sheets')}${sheet}${icon('right')}</button>
      <a href="?demo">${icon('play')}${tr('Cuba demo','Try demo')}${icon('right')}</a></div>`}
   </section></div>
  <footer>${icon('pc')} OM Desktop &nbsp; · &nbsp; 1.12.0</footer>`;
 if(account&&cloud)bindTeam();
 if(account&&!cloud)$('#welcome .connect').insertAdjacentHTML('beforeend','<p role="alert">'+tr('Sync gagal dimuatkan. Muat semula laman.','Could not load sync. Reload this page.')+'</p>');
 const form=$('#invitation');
 if(form)form.onsubmit=e=>{
  e.preventDefault();
  const book=parseInvite($('#invite').value);
  if(!book){$('#join-error').textContent=tr('Gunakan pautan web staf OM asal yang mengandungi #team=.','Use the original OM staff link containing #team=.');$('#invite').focus();return;}
  if(!cloud){$('#join-error').textContent=tr('Sync pasukan gagal dimuatkan. Segarkan laman.','Could not load Team Sync. Reload the page.');return;}
  staffBook=book;staffSetup=true;
  if(staff){endSources();useStaffSource();render();refreshSources(true);}
  else{joinForm=true;landing();$('#team-email')?.focus();}
 };
}
function nav(){
 const tabs=[['Utama','Home','home'],['Konten','Content','video'],['Skrip','Scripts','script']];
 $('#sections').ariaLabel=tr('Menu utama','Main navigation');
 putHTML($('#sections'),`<button data-all aria-label="${tr('Tiga panel','All panels')}" title="${tr('Tiga panel','All panels')}"><span>${icon('panes')}</span>${tr('Tiga panel','All panels')}</button>`+tabs.map(([id,en,img],i)=>`<button data-tab="${id}" ${page===id?'aria-current="page"':''} title="${tr(id,en)} (Alt+${i+1})"><span>${faceIcon(img)}</span>${tr(id,en)}</button>`).join(''));
 putHTML($('#utilities'),`<button class="installer" data-cmd="install">${icon('install')}${installLabel()}</button>
  <button data-cmd="keys">${icon('keyboard')}${tr('Pintasan','Shortcuts')}<kbd>?</kbd></button>
  <button data-open="">${faceIcon('settings')}${tr('Tetapan','Settings')}</button>`);
 for(const btn of document.querySelectorAll('#rail button:not([aria-label])')){
  btn.setAttribute('aria-label',btn.textContent.replace('?','').trim());if(!btn.title)btn.title=btn.ariaLabel;
 }
 const name=demo?tr('Mod demo','Demo mode'):staff?.email||tr('Mod peribadi','Personal mode');
 putHTML($('#profile'),demo?`<a class="account" href="./" aria-label="${tr('Keluar demo','Exit demo')}" ><span>${icon('exit')}</span><div>${tr('Keluar demo','Exit demo')}<small>${tr('Data contoh sahaja','Sample data only')}</small></div></a>`:
  `<button class="account" data-open="team" title="${esc(name)}"><span>${icon('person')}</span><div>${esc(name)}<small>${staff?tr('Akaun staf','Staff account'):tr('Log masuk staf','Staff login')}</small></div>${icon('right')}</button>`);
}
const dayHere=()=>page==='Utama'?today():selectedDay||today();
function calendar(target){
 const calPage=boardVisible()?deskState.calendar:page;
 const selected=boardVisible()?(calPage==='Skrip'?deskState.scriptDate:deskState.contentDate)||today():dayHere(),now=today(),first=new Date(month+'-01T00:00:00Z');
 const active=new Set(calPage==='Skrip'?availableScripts().filter(e=>e.text.trim()).map(e=>e.date):scheduleIndex().byDay.keys());
 const names=Array.from({length:7},(_,i)=>`<span>${localeDate('2024-01-0'+(i+1),{weekday:'short'}).slice(0,2)}</span>`).join('');
 const blanks='<span></span>'.repeat((first.getUTCDay()+6)%7);
 const end=new Date(first);end.setUTCMonth(end.getUTCMonth()+1,0);
 const cells=Array.from({length:end.getUTCDate()},(_,i)=>{
  const d=month+'-'+String(i+1).padStart(2,'0');
  return `<button data-date="${d}" aria-pressed="${d===selected}" ${d===now?'aria-current="date"':''} class="${active.has(d)?'populated':''}" ${labelAttr(fmt(d)+(active.has(d)?' · '+tr('Ada jadual','Scheduled'):''))}>${i+1}</button>`;
 }).join('');
 putHTML(target,`<div class="month-title"><strong>${localeDate(month+'-01',{month:'long',year:'numeric'})}</strong><div>${iconButton('prev',tr('Bulan sebelumnya','Previous month'),'left')}${iconButton('next',tr('Bulan seterusnya','Next month'),'right')}</div></div>
  <div class="days">${names}${blanks}${cells}</div>
  <div class="today-line"><button data-date="${now}">${tr('Hari ini','Today')}</button>${calPage==='Konten'?`<button data-cmd="range">${tr('7 hari akan datang','Next 7 days')}</button>`:''}</div>`);
}
function drawHeader(){
 const now=today(),day=dayHere(),home=page==='Utama',scripts=page==='Skrip';
 const title=home?tr('Utama','Home'):scripts?tr('Skrip','Scripts'):tr('Konten','Content');
 const stamp=get(scripts?'scriptSheetSync':'sheetSync',0);
 const current=stamp?tr('Sync terakhir','Last synced')+' · '+new Date(stamp).toLocaleString(lang(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kuala_Lumpur'}):'';
 putHTML($('#toolbar'),`<h1>${title}</h1><button id="connection" ${demo?'data-cmd="demo"':'data-open="team"'}></button>
  <div class="top-actions">
   ${!home&&page==='Konten'?`<button class="range" data-cmd="range" aria-pressed="${!selectedDay}">${tr('7 hari akan datang','Next 7 days')}</button>`:''}
   <button id="pick" data-cmd="calendar" aria-haspopup="dialog" ${labelAttr(tr('Pilih tarikh','Choose date'))}>${faceIcon('calendar')}<span>${!home&&!scripts&&!selectedDay?shortDate(now)+' – '+shortDate(upcomingLimit(now)):fmt(day)}</span>${icon('right')}</button>
   <button class="refresh" data-cmd="refresh" ${labelAttr([tr('Segar semula','Refresh'),current].filter(Boolean).join(' · '))} ${refreshing?'disabled':''}>${icon('refresh')}<span>${tr('Segar semula','Refresh')}</span></button>
  </div>`);
 drawConnection();
 const todayItems=makeItems(now),count=todayItems.length,done=todayItems.filter(i=>i.state==='done').length;
 const pct=count?Math.round(100*done/count):0;
 const summary=$('#summary');summary.hidden=!home;
 if(!home)return;
 putHTML(summary,`<div class="clouds" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="summary-text">
  <h2>${tr('Jadual hari ini','Today’s schedule')}</h2>
  <p>${count?tr(`<b>${done}</b> daripada <b>${count}</b> konten siap shoot`,`<b>${done}</b> of <b>${count}</b> videos shot`):tr('Belum ada konten dijadualkan.','No content scheduled yet.')}</p>
  <div class="reading"><div class="track" role="progressbar" aria-label="${tr('Kemajuan shoot','Shoot progress')}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div><b>${pct}%</b></div>
  </div>${islandArt('home')}`);
}

function scriptFor(row){
 if(!row?.[4]||sheetScripts.sheet!==scriptSource()?.key)return null;
 const s=Object.hasOwn(sheetScripts.items||{},row[4])?sheetScripts.items[row[4]]:null;
 return s?.body?.trim()?{id:row[4],date:row[0],title:s.title||row[2],text:s.body,note:s.note||''}:null;
}
function baseItems(){
 const day=dayHere(),scripts=page==='Skrip',idx=scheduleIndex(),team=teamSource();
 if(scripts&&cfg.doc&&!cfg.scriptSheet){
  return scriptSections().filter(e=>e.date===day).map((e,i)=>({key:'doc-'+i,row:[e.date,'',e.title,'',''],entry:e,doc:true}));
 }
 const selected=[];
 for(const [date,refs] of idx.byDay){
  if(page==='Konten'&&!selectedDay?date<day||date>upcomingLimit(day):date!==day)continue;
  for(const ref of refs){
   const entry=scriptFor(ref.row);
   if(scripts&&!entry)continue;
   selected.push({...resolveItem(ref,team),entry});
  }
 }
 return selected;
}
const clean=s=>s.toLocaleLowerCase().trim();
function filters(all){
 const choose=(id,arr,val,label)=>`<select id="${id}" aria-label="${label}"><option value="">${label}</option>${arr.map(v=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
 const options=(index,cur)=>[...new Set(all.map(i=>i.row[index]).concat(cur).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const scripts=page==='Skrip';
 const ph=scripts?tr('Cari tajuk, ID atau teks skrip','Search title, ID or script'):tr('Cari topik, ID atau host','Search topic, ID or host');
 const box=$('#tools');
 putHTML(box,`<div class="find"><h2 id="list-title">${scripts?tr('Senarai skrip','Script list'):tr('Senarai konten','Content list')}</h2>
 <div class="search-field">${icon('search')}<input type="search" id="keyword" autocomplete="off" placeholder="${ph}" aria-label="${ph}" aria-keyshortcuts="Control+k Meta+k"><kbd>Ctrl K</kbd></div>
 ${choose('host',options(3,host),host,tr('Semua host','All hosts'))}
 ${choose('kind',options(1,kind),kind,tr('Semua jenis','All types'))}
 </div><div id="pills"></div>`);
 if($('#keyword').value!==query)$('#keyword').value=query;
}
function hostChip(name){
 if(!name)return '—';
 const v=Array.from(name.trim());
 const idx=v.reduce((n,c)=>n+c.codePointAt(0),0)%6;
 return `<span class="host">${hostFaces(name)||`<i class="color-${idx}">${esc(v[0]?.toUpperCase()||'–')}</i>`}<span>${esc(name)}</span></span>`;
}
function statusControl(item){
 const done=item.state==='done',key=item.key,disabled=!item.row[4];
 const help=disabled?tr('ID tiada atau berulang. Semak jadual.','Missing or duplicate ID. Check the schedule.'):
   (done?tr('Tandakan belum shoot','Mark as to shoot'):tr('Tandakan siap shoot','Mark as shot'))+' · '+item.row[2];
 return `<button type="button" class="state ${disabled?'invalid':item.state}" data-shot="${esc(key)}" aria-pressed="${done}" ${labelAttr(help)} ${disabled?'disabled':''}>${icon(disabled?'info':done?'check':'clock')}<span>${shootLabel(item)}</span>${item.queued?' · …':''}</button>`;
}
const titleOf=i=>page==='Skrip'?i.entry.title:i.row[2];
function gridRow(item,i){
 const {row,key,entry,doc}=item,active=currentKey===key;
 const label=entry?tr('Baca skrip','Read script'):tr('Lihat butiran','View details');
 return `<tr data-row="${i}" class="${active?'selected':''}">
  <td class="topic"><button data-view="${i}" aria-expanded="${active}" aria-controls="detail"><strong>${esc(titleOf(item))}</strong><small>${esc(row[4]||'—')}<span class="inline-type"> · ${esc(row[1])}</span></small></button></td>
  <td class="type-col">${esc(row[1]||'—')}</td><td class="host-col">${hostChip(row[3])}</td>
  <td class="state-col">${doc?'—':statusControl(item)}</td>
  <td class="open-col"><button class="open-script ${entry?'ready':''}" data-view="${i}" ${labelAttr(label+' · '+titleOf(item))}>${icon(entry?'script':'right')}</button></td>
 </tr>`;
}
function renderTable(all,reset=false){
 const scripts=page==='Skrip',q=clean(query),dateGroups=page==='Konten'&&!selectedDay;
 const match=all.filter(({row,entry})=>(!host||host===row[3])&&(!kind||kind===row[1])&&
  (!q||clean([row[2],row[4],row[1],row[3],...(scripts?[entry.title,entry.text,entry.note]:[])].join(' ')).includes(q)));
 const done=match.filter(x=>x.state==='done').length;
 const groups=[['',tr('Semua','All'),match.length],['pending',tr('Belum shoot','To shoot'),match.length-done],['done',tr('Siap shoot','Shot'),done]];
 const stamp=get(scripts?'scriptSheetSync':'sheetSync',0);
 putHTML($('#pills'),`<div class="tabs">${groups.map(([s,l,n])=>`<button data-state="${s}" aria-pressed="${status===s}">${l}<span>${n}</span></button>`).join('')}</div>
 ${(q||host||kind||status)?`<button class="quiet reset" data-cmd="reset">${icon('close')}${tr('Set semula','Reset')}</button>`:demo?`<small>${tr('Data contoh','Sample data')}</small>`:stamp?`<small>${tr('Sync terakhir','Last synced')} · ${new Date(stamp).toLocaleTimeString(lang(),{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kuala_Lumpur'})}</small>`:''}`);
 const compare=(a,b)=>a.localeCompare(b,lang(),{numeric:true,sensitivity:'base'});
 items=match.filter(x=>!status||x.state===status).sort((a,b)=>{
  if(a.row[0]!==b.row[0])return a.row[0].localeCompare(b.row[0]);
  const pick=i=>sortBy==='topic'?titleOf(i):sortBy==='kind'?i.row[1]:sortBy==='host'?i.row[3]:sortBy==='state'?i.state||'':'';
  return sortBy?sortDirection*compare(pick(a),pick(b)):0;
 });
 if(reset){limit=60;currentKey=null;}
 if(!items.slice(0,limit).some(x=>x.key===currentKey))currentKey=null;
 const th=(id,label,cls)=>`<th scope="col" class="${cls}" aria-sort="${sortBy===id?sortDirection>0?'ascending':'descending':'none'}"><button data-sort="${id}">${label}${sortBy===id?sortDirection>0?' ↑':' ↓':icon('sort')}</button></th>`;
 let html='';
 if(items.length){
  let prev='';
  html=`<table aria-labelledby="list-title"><thead><tr>${th('topic',scripts?tr('Tajuk skrip','Script title'):tr('Topik konten','Topic'),'topic')}${th('kind',tr('Jenis','Type'),'type-col')}${th('host','Host','host-col')}${th('state',tr('Status shoot','Shoot status'),'state-col')}<th scope="col" class="open-col">${tr('Skrip','Script')}</th></tr></thead>
  <tbody>${items.slice(0,limit).map((item,i)=>{
   const d=item.row[0],group=dateGroups&&prev!==d?`<tr class="date-line"><th colspan="5"><button data-date="${d}">${fmt(d)}${icon('right')}</button></th></tr>`:'';
   prev=d;
   return group+gridRow(item,i);
  }).join('')}</tbody></table>`;
  if(items.length>limit)html+=`<button class="more" data-cmd="more">${tr('Papar lagi','Show more')} (${items.length-limit})</button>`;
 }else{
  const filtered=host||kind||status||q;
  const title=filtered?tr('Tiada padanan','No matches'):scripts?tr('Tiada skrip pada tarikh ini','No scripts on this date'):tr('Tiada konten untuk tarikh ini','No content on this date');
  html=`<div class="nothing"><img src="om-studio.webp" width="160" height="107" alt=""><h3>${title}</h3>
   ${filtered?`<button data-cmd="reset">${tr('Kosongkan penapis','Clear filters')}</button>`:`<button data-cmd="calendar">${tr('Pilih tarikh lain','Choose another date')}</button>`}</div>`;
 }
 putHTML($('#results'),html);
 detailItem=items.find(x=>x.key===currentKey);
 renderDetail();
}
function renderDetail(){
 const el=$('#detail'),item=detailItem;
 el.hidden=!item;
 if(!item){putHTML(el,'');return;}
 const {entry,row,doc}=item;
 const heading=entry?.title||row[2];
 const jump=!entry&&row[5]&&validDoc(row[5])?`<a class="action" target="_blank" rel="noopener noreferrer" href="${esc(row[5])}">${tr('Buka dokumen','Open document')}</a>`:'';
 const meta=[row[4],shortDate(row[0]),row[3]].filter(Boolean).map(esc).join(' · ');
 const text=entry?`<div class="detail-actions"><button data-cmd="copy">${icon('copy')}${tr('Salin','Copy')}</button><button data-cmd="expand">${icon('expand')}${tr('Skrip penuh','Full script')}</button></div>
  <article class="body-text" tabindex="0">${esc(entry.text)}</article>${entry.note?`<section class="remarks"><strong>${tr('Nota','Notes')}</strong><p>${esc(entry.note)}</p></section>`:''}`:
  `<div class="missing"><img src="om-studio.webp" width="170" height="113" alt=""><p>${row[4]?tr('Skrip belum tersedia untuk ID ini.','No script for this ID yet.'):tr('Semak Content ID pada jadual.','Check the Content ID in your schedule.')}</p>${jump}</div>`;
 const pos=el.scrollTop,changed=focusKey!==item.key;
 putHTML(el,`<div class="detail-head"><span>${faceIcon('script')} ${tr('Pratonton skrip','Script preview')}</span>${iconButton('close',tr('Tutup','Close'),'close')}</div>
  <h2 id="detail-title">${esc(heading)}</h2><p class="metadata owner-line">${hostFaces(row[3])}<span>${meta}</span></p>${text}
  ${doc?'':`<div class="detail-foot"><b>${tr('Status shoot','Shoot status')}</b>${statusControl(item)}</div>`}`);
 el.scrollTop=changed?0:pos;
 if(changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.1,transform:'perspective(900px) translateX(12px) rotateY(-5deg)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
 focusKey=item.key;
}
function backToList(){
 const prev=items.indexOf(detailItem);
 currentKey=null;detailItem=null;focusKey='';
 renderTable(baseItems());
 $('#results [data-view="'+prev+'"]')?.focus({preventScroll:true});
}
function render(){
 if(frame)cancelAnimationFrame(frame);frame=0;
 document.documentElement.lang=prefs.lang||'ms';
 sceneMode();
 health();connectTeam();renderTeamBanner();
 for(const b of document.querySelectorAll('.dismiss button'))b.ariaLabel=tr('Tutup','Close');
 if(page==='Tetapan'){
  $('#settings-dialog').ariaLabel=tr('Tetapan','Settings');
  renderSettings($('#settings-content'));
  if(!demo){
   const updates=$('#settings-content [data-group="updates"] .group-body');
   const ready=navigator.serviceWorker?.controller?.scriptURL===new URL('./sw.js',location.href).href;
   const label=ready?tr('Aplikasi sedia digunakan di luar talian.','App available offline.'):tr('Mod luar talian belum tersedia.','Offline mode is not yet available.');
   const info=document.createElement('p');info.className='note';info.textContent=label;updates.append(info);
  }
  if(demo){
   for(const key of ['sources','storage','updates','forms','guide'])$('#settings-content [data-group="'+key+'"]')?.remove();
   $('.settings-groups h2')?.remove();
  }
  openPanel('settings-dialog');
  return;
 }
 $('#start').hidden=true;
 const onboarding=!demo&&(!cfg.sheet||!staff&&(staffSetup||!!get('workspace','')));
 $('#workspace').hidden=onboarding||deskState.three;
 $('#board').hidden=onboarding||!deskState.three;
 if(onboarding){
  deskState.three=true;clearBoard();
 }
 $('#welcome').hidden=!onboarding;
 if(onboarding){
  for(const id of ['#results','#summary','#tools','#detail','#profile','#toolbar','#mini'])putHTML($(id),'');
  items=[];detailItem=null;
  landing();return;
 }
 $('#welcome').replaceChildren();
 const active=document.activeElement;
 const ref=active?.closest('#workspace')?['view','shot','state','sort','tab','cmd','date'].find(k=>Object.hasOwn(active.dataset,k)):null;
 const scope=JSON.stringify([cfg.sheet,cfg.scriptSheet,staff?.uid]);
 if(lastScope!==scope){clearHomeFilters();clearBoard();lastScope=scope;}
 if(boardVisible()){drawBoard();return;}
 const flags=$('#desk');for(const name of ['#team-banner','#health'])if($(name).parentNode!==flags)flags.insertBefore($(name),$('#summary'));
 nav();calendar($('#mini'));drawHeader();
 const all=baseItems();
 filters(all);renderTable(all);
 if($('#calendar-dialog').open)calendar($('#calendar'));
 if(active&&!active.isConnected){
  const next=active.id?document.getElementById(active.id):ref?[...document.querySelectorAll('#workspace [data-'+ref+']')].find(b=>b.dataset[ref]===active.dataset[ref]):null;
  next?.focus({preventScroll:true});
 }
}


function openSettings(group){
 if(!demo&&!staff&&get('workspace',''))return;
 if(page!=='Tetapan')prior=page;
 page='Tetapan';settingsGroup=demo?'appearance':group;message='';render();
 const node=$('#settings-content details[open]');
 if(node)node.scrollIntoView({block:'nearest'});
}
function switchTo(tab,day=''){
 if(page==='Tetapan'||$('#workspace').hidden)return;
 clearHomeFilters();selectedDay=day;
 page=tab;month=dayHere().slice(0,7);render();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('#panel').animate([{opacity:.65,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
 }
 window.scrollTo(0,0);
}
function drawCalendar(){
 month=(boardVisible()?(deskState.calendar==='Skrip'?deskState.scriptDate:deskState.contentDate)||today():dayHere()).slice(0,7);
 $('#calendar-title').textContent=tr('Pilih tarikh','Choose date');calendar($('#calendar'));openPanel('calendar-dialog');
}
function pickDate(day){
 $('#calendar-dialog').close();
 if(boardVisible()){boardDate(day);return;}
 switchTo(page==='Skrip'?'Skrip':'Konten',day);
}
function help(title,body){
 $('#help-title').textContent=title;$('#help-body').innerHTML=body;openPanel('help');
}
function shortcuts(){
 const keys=[['Ctrl + K',tr('Cari konten atau skrip','Find content or scripts')],['Alt + 1 / 2 / 3',boardVisible()?tr('Konten, Utama atau Skrip','Content, Home or Scripts'):tr('Utama, Konten atau Skrip','Home, Content or Scripts')],['Alt + J',tr('Pilih tarikh','Choose date')],['↑ / ↓',tr('Pilih baris semasa pratonton','Move through previews')],['Enter',tr('Buka skrip pada baris aktif','Open selected script')],['Esc',tr('Tutup panel','Close panel')],['?',tr('Lihat pintasan','Show shortcuts')]];
 help(tr('Pintasan papan kekunci','Keyboard shortcuts'),keys.map(([key,v])=>`<p><kbd>${key}</kbd> ${v}</p>`).join(''));
}
async function install(){
 if(installer){
  const event=installer;installer=null;
  try{await event.prompt();await event.userChoice;return;}catch{}
 }
 help(installLabel(),`<p>${tr('Buka pautan OM Desktop dalam Chrome atau Microsoft Edge dan cari ikon pasang di bar alamat.','Open OM Desktop in Chrome or Microsoft Edge and look for the install icon in the address bar.')}</p><p>${tr('Jika ikon tiada, buka menu pelayar dan cari pilihan untuk memasang laman ini sebagai aplikasi.','You can also check the browser menu for the option to install this site as an app.')}</p>`);
}
async function copyText(){
 if(!detailItem?.entry)return;
 const value=detailItem.entry.text;
 try{await navigator.clipboard.writeText(value);showNotice(tr('Skrip disalin.','Script copied.'));}
 catch{
  const el=boardVisible()?$('#scripts-body .body-text'):$('#detail .body-text');
  if(!el)return;
  el.focus();const r=document.createRange();r.selectNodeContents(el);
  const s=getSelection();s.removeAllRanges();s.addRange(r);
  showNotice(tr('Tekan Ctrl + C untuk menyalin.','Press Ctrl + C to copy.'));
 }
}
function preview(index,keyboard=false){
 const item=items[index];if(!item)return;
 currentKey=item.key;renderTable(baseItems());
 const trigger=$('#results [data-view="'+index+'"]');
 if(keyboard){trigger?.focus({preventScroll:true});trigger?.scrollIntoView({block:'nearest'});}
 if(matchMedia('(max-width: 980px)').matches)$('#detail button')?.focus({preventScroll:true});
}
function readSelected(){
 if(!detailItem?.entry)return;
 showReader(detailItem.entry);
 $('#read-tools').innerHTML=`<button data-cmd="smaller" ${labelAttr(tr('Kecilkan tulisan','Smaller text'))}>A−</button><button data-cmd="larger" ${labelAttr(tr('Besarkan tulisan','Larger text'))}>A+</button>`;
 $('#reader-body').style.fontSize=Math.max(16,Math.min(40,get('readerSize',19)))+'px';
 $('#reader-body').focus({preventScroll:true});
}
async function syncNow(){
 if(refreshing)return;
 if(demo){showNotice(tr('Demo menggunakan data contoh dalam memori.','Demo uses in-memory sample data.'));return;}
 if(!navigator.onLine){showNotice(tr('Luar talian. Salinan terakhir dipaparkan.','Offline. Showing your last saved copy.'));return;}
 refreshing=true;if(boardVisible())boardTop();else drawHeader();
 try{
  if(sourceHub?.error){retrySources();showNotice(tr('Menyambung semula…','Reconnecting…'));return;}
  if(sourceHub?.loading||sourceHub?.saving)return;
  retryTeam(true);
  await Promise.all([refresh('sheet',true),cfg.doc?null:refresh('scripts',true)]);
  if(!sheetFailed&&!scriptsFailed)showNotice(tr('Jadual dan skrip dikemas kini.','Schedule and scripts updated.'));
 }finally{refreshing=false;if(page!=='Tetapan')render();}
}
function handleCmd(cmd){
 switch(cmd){
  case 'calendar':drawCalendar();break;
  case 'prev':case 'next':{
   const anchor=new Date(monthDate(month));
   anchor.setUTCMonth(anchor.getUTCMonth()+(cmd==='next'?1:-1));
   month=anchor.toISOString().slice(0,7);
   const target=$('#calendar-dialog').open?$('#calendar'):$('#mini');
   calendar(target);target.querySelector('[data-cmd="'+cmd+'"]')?.focus({preventScroll:true});break;
  }
  case 'language':prefs.lang=tr('en','ms');try{put('preferences',visualPreferences());}catch{}render();break;
  case 'other-invite':staffBook='';staffSetup=false;joinForm=false;landing();break;
  case 'refresh':syncNow();break;
  case 'install':install();break;
  case 'demo':help(tr('Mod demo','Demo mode'),`<p>${tr('Semua rekod ini contoh. Perubahan hilang apabila halaman dimuat semula.','All records are examples. Changes reset when you reload this page.')}</p><a class="action" href="./">${tr('Keluar demo','Exit demo')}</a>`);break;
  case 'range':$('#calendar-dialog').close();if(boardVisible()){deskState.calendar='Konten';boardDate('');}else switchTo('Konten');break;
  case 'keys':shortcuts();break;
  case 'reset':clearHomeFilters();render();break;
  case 'more':limit+=60;renderTable(baseItems());break;
  case 'close':backToList();break;
  case 'copy':copyText();break;
  case 'expand':readSelected();break;
  case 'larger':case 'smaller':{
   const node=$('#reader-body'),size=Math.min(40,Math.max(16,parseFloat(node.style.fontSize)+(cmd==='larger'?2:-2)));
   node.style.fontSize=size+'px';try{put('readerSize',size);}catch{}break;
  }
 }
}
document.addEventListener('input',e=>{
 if(e.target.id!=='keyword')return;
 query=e.target.value;renderTable(baseItems(),true);
});
document.addEventListener('change',e=>{
 if(!['host','kind'].includes(e.target.id))return;
 host=$('#host').value;kind=$('#kind').value;
 renderTable(baseItems(),true);
});
document.addEventListener('click',e=>{
 if(globalThis.omNotices?.active())return;
 const target=e.target;
 if(currentKey&&matchMedia('(max-width: 980px)').matches&&!target.closest('#detail,dialog,#notice')){
  e.preventDefault();backToList();return;
 }
 if(target.matches('dialog[open]')){
  const r=target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)target.close();
  return;
 }
 const el=target.closest('button'),d=el?.dataset||{};
 if(el?.disabled)return;
 if(d.undoMark){undoShot(el);return;}
 if(d.cmd){handleCmd(d.cmd);return;}
 if(d.tab){switchTo(d.tab);return;}
 if(d.open!==undefined){openSettings(d.open);return;}
 if(d.date){pickDate(d.date);return;}
 if(d.sort){sortDirection=sortBy===d.sort?-sortDirection:1;sortBy=d.sort;renderTable(baseItems());$('#results [data-sort="'+d.sort+'"]')?.focus({preventScroll:true});return;}
 if(d.state!==undefined){status=d.state;renderTable(baseItems(),true);$('#pills [data-state="'+status+'"]')?.focus({preventScroll:true});return;}
 if(d.shot!==undefined){
  if(demo||!staff||!failed)toggleShoot(d.shot);
  else showNotice(tr('Semak sync pasukan dahulu.','Check team sync first.'));
  return;
 }
 const row=target.closest('[data-row]');
 if(row){
  if(!el&&!getSelection().isCollapsed)return;
  const i=Number(row.dataset.row);
  if(items[i]?.key===currentKey){
   if(el?.classList.contains('open-script')&&detailItem?.entry)readSelected();else backToList();
  }else preview(i,e.detail===0);
  return;
 }
 if(currentKey&&!target.closest('#detail,#panel,dialog,#notice,#toolbar,#rail'))backToList();
});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||$('dialog[open]')||$('#workspace').hidden)return;
 const key=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&key==='k'){e.preventDefault();$('#keyword').focus();$('#keyword').select();return;}
 if(e.target.closest('input,select,textarea,[contenteditable]')){
  if(key==='escape'&&e.target.id==='keyword'){e.preventDefault();query='';e.target.value='';renderTable(baseItems(),true);e.target.blur();}
  return;
 }
 if(e.altKey&&['1','2','3','j'].includes(key)){e.preventDefault();if(key==='j')drawCalendar();else switchTo(['Utama','Konten','Skrip'][+key-1]);return;}
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(key==='?'){e.preventDefault();shortcuts();}
 if(key==='escape'&&currentKey){e.preventDefault();backToList();}
 if((key==='arrowup'||key==='arrowdown')&&(currentKey||e.target.closest('tr[data-row]'))&&!e.target.closest('.body-text')){
  const index=currentKey?items.indexOf(detailItem):Number(e.target.closest('tr').dataset.row);
  e.preventDefault();preview(Math.min(Math.min(items.length,limit)-1,Math.max(0,index+(key==='arrowdown'?1:-1))),true);
 }
 if(key==='enter'&&currentKey&&e.target.matches('[data-view]')&&items[+e.target.dataset.view]?.key===currentKey&&detailItem?.entry){
  e.preventDefault();readSelected();
 }
});
document.addEventListener('close',e=>{
 if(e.target.id==='settings-dialog'&&!e.target.open){
  if(page==='Tetapan'){page=prior;rollover();render();}
  $('#settings-content').replaceChildren();
 }
 if(e.target.id==='calendar-dialog'&&!boardVisible())calendar($('#mini'));
},true);
function rollover(){
 if(document.hidden||page==='Tetapan'||lastDay===today())return;
 const follow=selectedDay===''||selectedDay===lastDay;
 lastDay=today();if(follow){selectedDay='';month=lastDay.slice(0,7);}
 if(demo)sample();
 clearHomeFilters();clearBoard();render();refreshSources(true);
}
window.addEventListener('online',()=>{drawConnection();retrySources();retryTeam();refreshSources(true);});
window.addEventListener('offline',drawConnection);
document.addEventListener('visibilitychange',()=>{
 sceneMode();if(document.hidden)return;
 rollover();if(retryable&&!retryTimer)retryTeam();if(sourceHub?.error&&!sourceHub.timer)retrySources();
 refreshSources();drawConnection();
});
window.addEventListener('pageshow',()=>{rollover();refreshSources();});
setInterval(rollover,15000);
// A desktop can remain in the foreground for an entire shoot.
if(!demo)setInterval(()=>{
 if(!document.hidden&&navigator.onLine&&page!=='Tetapan'&&!syncBusy()&&!refreshing)refreshSources();
},60000);
if(demo)sample();
if(cloud)cloud.observe(sessionChanged,()=>{
 sessionChanged(null);showNotice(tr('Akaun gagal dimuatkan. Cuba log masuk semula.','Could not load account. Please sign in again.'));
});
else render();
if(!demo)globalThis.omNotices?.start();
