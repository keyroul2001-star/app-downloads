'use strict';
// OM Desktop. Sheets parsing, source revisions, queues, account controls,
// notices and backup format follow the OM 1.13.2 web client.
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storageWarning=false,sheetFailed=false,scriptsFailed=false,scriptRequest=0,saveRequest=0;
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
function validRows(v){
 return Array.isArray(v)&&v.every(r=>Array.isArray(r)&&r.length>=4&&r.length<=7&&/^\d{4}-\d\d-\d\d$/.test(r[0])&&
  r.every((x,i)=>typeof x==='string'||(i>=4&&x===null))&&(!r[5]||validDoc(r[5])));
}
function validScripts(v){
 return record(v)&&(!Object.keys(v).length||(typeof v.sheet==='string'&&record(v.items)&&
  Object.values(v.items).every(x=>record(x)&&typeof x.title==='string'&&typeof x.body==='string'&&typeof (x.note??'')==='string')));
}
function get(k,d){
 if(demo)return pcMemory.has(k)?pcMemory.get(k):d;
 try{
  const raw=localStorage.getItem('om.pc.'+k);
  if(raw==null)return d;
  const v=JSON.parse(raw);
  if(typeof v!==typeof d||(record(d)&&!record(v))||(k==='rows'&&!validRows(v))||
    (k==='sheetScripts'&&!validScripts(v))||(k==='settings'&&
    ((v.sheet&&!validSheetLink(v.sheet))||(v.scriptSheet&&!validSheetLink(v.scriptSheet))||(v.doc&&!validDoc(v.doc))))||
    (k==='checklist'&&Object.values(v).some(x=>typeof x!=='boolean'))||
    (k==='teamQueue'&&Object.values(v).some(q=>!record(q)||Object.values(q).some(x=>typeof x!=='boolean'))))throw Error();
  return v;
 }catch{storageWarning=true;return d;}
}
function commit(values){
 if(demo){for(const [k,v] of Object.entries(values))pcMemory.set(k,v);return;}
 const old=[];
 try{
  for(const [key,value] of Object.entries(values)){
   const k='om.pc.'+key,raw=localStorage.getItem(k),next=JSON.stringify(value);
   if(raw===next)continue;
   localStorage.setItem(k,next);old.push([k,raw]);
  }
 }catch{
  for(const [k,v] of old.reverse())try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch{}
  storageWarning=true;health();
  throw Error(tr('Gagal menyimpan. Semak ruang PC.','Save failed. Check device storage.'));
 }
}
function put(k,v){commit({[k]:v});}
function health(){
 const warnings=[];
 if(storageWarning)warnings.push(tr('Semak ruang dan data PC. Buat sandaran sebelum memulihkan data.','Check device storage and data. Back up before restoring.'));
 for(const [failed,key,label] of [[sheetFailed,'sheetSync',tr('Jadual','Schedule')],[scriptsFailed,'scriptSheetSync',tr('Skrip','Scripts')]]){
  if(!failed)continue;
  const stamp=get(key,0);
  warnings.push(label+tr(' gagal disegar. ',' refresh failed. ')+(stamp?tr('Salinan terakhir ','Last copy ')+new Date(stamp).toLocaleString('en-MY',{timeZone:'Asia/Kuala_Lumpur'}):tr('Semak internet dan sumber.','Check connection and source.')));
 }
 const node=$('#health');if(node)node.textContent=warnings.join(' · ');
}
async function readText(url,options){
 const ctrl=typeof AbortController==='function'?new AbortController():null;
 const timer=ctrl&&setTimeout(()=>ctrl.abort(),25000);
 try{
  const response=await fetch(url,{...options,signal:ctrl?.signal});
  if(!response.ok)throw Error(tr('Sumber tidak dapat dibaca.','Cannot read source.'));
  return await response.text();
 }finally{if(timer)clearTimeout(timer);}
}
const prefs=get('preferences',{}), tr=(ms,en)=>prefs.lang==='en'?en:ms;
const version='1.13.2 · Desktop 5';
const webApp=true;
const googleOrigin='https://docs.google.com';
const dateInMalaysia=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kuala_Lumpur'});
const today=()=>dateInMalaysia.format(new Date()),fmt=d=>new Date(d+'T12:00:00').toLocaleDateString(tr('ms-MY','en-MY'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
let cfg=get('settings',{}),rows=cfg.sheet?get('rows',[]):[];
// Only the private staff APK or staff launch link supplies the workbook.
// Persist once on sign-in so ordinary public updates can keep using it.

let staffBook=inviteFromLocation()||get('workspace','');
let staffSetup=/^[A-Za-z0-9_-]{15,150}$/.test(staffBook||'');
function useStaffSource(){
 if(!staffSetup||(cfg.sheet&&get('workspace','')===staffBook))return false;
 const base='https://docs.google.com/spreadsheets/d/'+staffBook+'/edit#gid=';
 const settings={sheet:base+'277435911',scriptSheet:base+'907660229',doc:''};
 try{commit({workspace:staffBook,settings,rows:[],sheetScripts:{},sheetSync:0,scriptSheetSync:0});}
 catch{return false;}
 ++refreshId;++scriptRequest;++saveRequest;
 cfg=settings;rows=[];sheetScripts={};
 return true;
}

let page='Utama',settingsGroup='',host='',kind='',status='',query='',message='',refreshId=0;
let sheetScripts=get('sheetScripts',{});

const iconPaths={
 video:'<path d="M4 10h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm0 0-1-4 15.5-4 1 4zm3-5 3 3m3-4 3 2.5"/><path d="m10 13 4 2.5-4 2z"/>',
 content:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8m-8 5h8"/>',
 home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z"/>',
 script:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6M8 14h8m-8 3h6"/>',
 palette:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z"/>',
 storage:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="7"/>',
 calendar:'<rect x="3.5" y="5" width="17" height="16" rx="3.5"/><path d="M7.5 3v4m9-4v4M4 10h16m-12 5h2m4 0h2"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
 chevron:'<path d="m9 6 6 6-6 6"/>',
 filter:'<path d="M4 7h16M4 17h16M8 4v6m8 4v6"/>',
 check:'<path d="m5 12 4 4 10-10"/>'
};
function icon(name){
 return `<svg class="line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
}
function group(id,title,subtitle,glyph,body){
 return `<details class="group" data-group="${id}" ${settingsGroup===id?'open':''}>
 <summary><span class="section-icon">${icon(glyph)}</span><span class="group-label"><strong>${title}</strong><small>${subtitle}</small></span>${icon('chevron')}</summary><div class="group-body">${body}</div></details>`;
}

const cloud=demo?null:globalThis.omTeam;
let staff=null,authLoading=!!cloud,activeSource='',pipe=null,shared=new Map();
let teamReady=false,offline=false,waiting=false,failed=false,epoch=0,snapshot=0;
let teamQueue=get('teamQueue',{}),writesPaused=false;
let submitting=false,retryTimer=0,retryCount=0,retryable=false;
const sending=new Set();
// The workspace is the original team invitation, never a newly selected sheet.
// A source revision contains both tabs. Only confirmed server snapshots can switch them.
const sheetIdPattern=/^[a-zA-Z0-9_-]{15,150}$/;
const tabPattern=/^(?:0|[1-9]\d{0,9})$/;
let sourceHub=null;
function sourceLinks(pair){
 if(!pair||!['bookId','tabId','scriptId','scriptTab'].every(k=>typeof pair[k]==='string')||
    !sheetIdPattern.test(pair.bookId)||!sheetIdPattern.test(pair.scriptId)||!tabPattern.test(pair.tabId)||
    (pair.scriptTab!=='named'&&!tabPattern.test(pair.scriptTab))||
    (pair.bookId===pair.scriptId&&pair.tabId===pair.scriptTab))
  throw Error(tr('Semak fail dan tab Google Sheets.','Check both Google Sheets files and tabs.'));
 const link=(id,tab)=>'https://docs.google.com/spreadsheets/d/'+id+'/edit'+(tab==='named'?'':'#gid='+tab);
 return {sheet:link(pair.bookId,pair.tabId),scriptSheet:link(pair.scriptId,pair.scriptTab)};
}
function parseTeamLink(raw){
 const bad=()=>Error(tr('Gunakan pautan tab Google Sheets yang sah.','Use a valid Google Sheets tab link.'));
 let u;
 try{u=new URL(raw);}catch{throw bad();}
 const id=u.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{15,150})(?:\/(?:edit|view|preview|htmlview)?)?\/?$/)?.[1];
 if(!id||u.origin!=='https://docs.google.com'||u.username||u.password)throw bad();
 const gids=[...u.searchParams.getAll('gid'),...new URLSearchParams(u.hash.slice(1)).getAll('gid')];
 if(gids.some(g=>!tabPattern.test(g)||g!==gids[0]))throw bad();
 return {id,gid:gids[0]};
}
function teamSelection(sheet,scriptSheet){
 const a=parseTeamLink(sheet),b=scriptSheet?parseTeamLink(scriptSheet):a;
 const tabId=a.gid||'0';
 let scriptTab=b.gid;
 if(b.id===a.id&&(scriptTab===tabId||scriptTab===undefined)){
  if(tabId==='277435911')scriptTab='907660229';
  else if(scriptSheet&&scriptTab!==undefined)throw Error(tr('Pilih tab berbeza untuk konten dan skrip.','Select different tabs for content and scripts.'));
  else scriptTab='named';
 }
 return {bookId:a.id,tabId,scriptId:b.id,scriptTab:scriptTab||'0'};
}
function sameSelection(a,b){
 return !!a&&!!b&&['bookId','tabId','scriptId','scriptTab'].every(k=>a[k]===b[k]);
}
function currentSelection(){
 try{return !cfg.doc&&cfg.sheet?teamSelection(cfg.sheet,cfg.scriptSheet):null;}catch{return null;}
}
function defaultSelection(root){
 return {bookId:root,tabId:'277435911',scriptId:root,scriptTab:'907660229',rev:0};
}
function sourceLabel(){
 const h=sourceHub;
 if(!staff)return tr('PC ini sahaja','This PC only');
 if(!h)return tr('Sumber OM diperlukan','OM source required');
 if(h.error)return tr('Sumber belum dikemas kini','Sources not updated');
 if(h.saving)return tr('Menyimpan untuk pasukan…','Saving for the team…');
 if(h.loading)return tr('Memuatkan sumber pasukan…','Loading team sources…');
 if(!h.live)return h.cached?tr('Menunggu internet','Waiting for internet'):tr('Menyemak sumber…','Checking sources…');
 return tr('Diselaraskan dengan pasukan','Synced with team');
}
function sourceReady(h=sourceHub){
 return h&&h.live&&h.active&&!h.error&&!h.loading&&h.active.rev===h.latest?.rev;
}
function sourceUI(){
 if(!cloud)return;
 renderTeamBanner();
 if(page!=='Tetapan')return;
 const label=$('#source-label'),save=$('#save-sources'),retry=$('#retry-sources'),note=$('#msg');
 for(const id of ['#sheet','#doc']){
  const input=$(id);
  if(input)input.readOnly=!!sourceHub?.saving;
 }
 if(label)label.textContent=sourceLabel();
 if(save)save.disabled=!!(authLoading||sourceHub?.saving||(sourceHub&&(!sourceHub.live||sourceHub.loading)));
 if(retry)retry.hidden=!sourceHub?.error;
 if(note)note.textContent=sourceHub?.error||message;
}
function endSources(){
 const h=sourceHub;sourceHub=null;
 if(!h)return;
 h.stop?.();
 if(h.timer)clearTimeout(h.timer);
 ++saveRequest;message='';
}
function connectSources(){
 if(!cloud?.watchSources||!staff?.uid)return;
 if(sourceHub?.uid===staff.uid)return;
 endSources();
 const saved=get('workspace','');
 const root=staffSetup?staffBook:sheetIdPattern.test(saved)?saved:sheetReference(cfg.sheet)?.id;
 if(!root||!sheetIdPattern.test(root))return;
 const h=sourceHub={root,uid:staff.uid,live:false,cached:false,latest:null,active:null,
  loading:null,prepared:null,saving:false,error:'',timer:0,attempt:0,generation:0};
 listenSources(h);
}
function listenSources(h){
 if(h!==sourceHub)return;
 const gen=++h.generation;
 h.stop?.();h.stop=null;
 const fail=err=>{
  if(h!==sourceHub||gen!==h.generation)return;
  h.live=false;h.broken=true;
  sourceFailure(h,err?.code==='permission-denied'
   ?tr('Buka pautan asal pasukan pada PC ini.','Open the original team link on this PC.')
   :tr('Sumber pasukan belum dapat disambungkan.','Could not connect to team sources.'),err?.code!=='permission-denied');
 };
 try{
  h.broken=false;
  h.stop=cloud.watchSources(h.root,(remote,cached)=>{
   if(h!==sourceHub||gen!==h.generation)return;
   h.cached=cached;
   if(cached){h.live=false;sourceUI();return;}
   h.live=true;
   receiveSources(h,remote||defaultSelection(h.root));
  },fail);
 }catch(error){fail(error);}
}
function sourceFailure(h,explanation,retry=true){
 if(h!==sourceHub)return;
 h.error=explanation;h.loading=null;
 sourceUI();
 if(retry&&!h.timer&&typeof setTimeout==='function'){
  h.timer=setTimeout(()=>{
   h.timer=0;
   if(h===sourceHub&&!document.hidden)retrySources();
  },Math.min(90000,3000*2**Math.min(5,h.attempt++)));
 }
}
function retrySources(){
 const h=sourceHub;
 if(!h||!h.error||h.loading)return;
 if(h.timer)clearTimeout(h.timer);
 h.timer=0;h.error='';
 if(h.broken||!h.live||!h.latest)listenSources(h);
 else receiveSources(h,h.latest);
 sourceUI();
}
async function prepareSources(pair){
 const links=sourceLinks(pair);
 const src={id:pair.scriptId,gid:pair.scriptTab==='named'?null:pair.scriptTab,
  key:pair.scriptTab==='named'?pair.scriptId:pair.scriptId+':'+pair.scriptTab};
 const [schedule,scripts]=await Promise.all([loadSheet(links.sheet),readScripts(src)]);
 if(!schedule.length)throw Error(tr('Jadual kosong. Sumber lama dikekalkan.','Empty schedule. Previous source retained.'));
 if(!schedule.some(row=>/^OM-[0-9][0-9A-Za-z._-]{0,62}$/.test(row[4]||'')))
  throw Error(tr('Jadual memerlukan Content ID OM yang unik.','The schedule needs unique OM Content IDs.'));
 return {pair,links,schedule,scripts};
}
function applySources(h,pair,data){
 if(h!==sourceHub||h.latest!==pair)return;
 const different=!sameSelection(currentSelection(),pair);
 const editing=page==='Tetapan'&&settingsGroup==='sources'&&!h.saving&&
  ($('#sheet').value!==(cfg.sheet||'')||$('#doc').value!==(cfg.scriptSheet||cfg.sheet||''));
 const next=sourceLinks(pair),settings={...cfg,...next,doc:''};
 const values={workspace:h.root,settings};
 if(data)Object.assign(values,{rows:data.schedule,sheetScripts:data.scripts,
  sheetSync:Date.now(),scriptSheetSync:Date.now(),scriptTabs:{},scriptCache:{},docSync:0});
 commit(values);
 const switched=different||cfg.sheet!==next.sheet||cfg.scriptSheet!==next.scriptSheet;
 const before=h.active;
 h.active=pair;h.loading=null;h.error='';h.attempt=0;
 if(h.timer)clearTimeout(h.timer);
 h.timer=0;
 cfg=settings;
 if(data){
  ++refreshId;++scriptRequest;++readerRequest;
  rows=data.schedule;sheetScripts=data.scripts;sheetFailed=scriptsFailed=false;
  if(different){
   host=kind=status=query=scriptQuery='';clearHomeFilters();undoMark=null;
   for(const id of ['script-reader','filter-dialog']){const panel=$('#'+id);if(panel?.open)panel.close();}
  }
 }
 const changes=switched||!!(before&&before.rev!==pair.rev)||!!h.prepared;
 if(changes){
  if(h.saving&&h.prepared&&!sameSelection(h.prepared.pair,pair))h.conflict=true;
  message=editing&&before
   ?tr('Staf lain menukar sumber semasa anda menaip. Pautan terkini dipaparkan.','Another staff member changed sources while you were editing. The latest links are shown.')
   :tr('Pautan pasukan dikemas kini.','Team links updated.');
  if(page==='Tetapan'){
   $('#sheet').value=cfg.sheet;$('#doc').value=cfg.scriptSheet;
   $('#msg').textContent=message;
  }else if(before)showNotice(message);
 }
 connectTeam(!!h.retired);h.retired=false;
 sourceUI();
 if(switched&&!data)refreshSources(true);
 if((data||switched)&&page!=='Tetapan')queueSyncRender();
 flushTeamQueue();
}
async function receiveSources(h,pair){
 if(h!==sourceHub||!Number.isSafeInteger(pair.rev)||pair.rev<0||pair.rev<(h.latest?.rev??0))return;
 if(h.loading?.rev===pair.rev){sourceUI();return;}
 if(h.active?.rev===pair.rev&&!h.error){
  sourceUI();flushTeamQueue();return;
 }
 h.latest=pair;
 h.error='';h.loading=pair;sourceUI();
 try{
  const prepared=h.prepared&&sameSelection(h.prepared.pair,pair)?h.prepared:null;
  const data=prepared||(sameSelection(currentSelection(),pair)&&rows.length?null:await prepareSources(pair));
  if(h!==sourceHub||h.latest!==pair)return;
  applySources(h,pair,data);
 }catch(error){
  if(h===sourceHub&&h.latest===pair)
   sourceFailure(h,tr('Gagal memuatkan sumber pasukan. Salinan terakhir dikekalkan.','Could not load team sources. Last copy retained.'));
 }
}
async function saveSharedSources(h,sheet,scriptSheet){
 if(h.saving)return;
 if(!h.live||h.loading||!h.latest||syncBusy()||queuedTeamMarks()){
  message=tr('Tunggu internet dan sync selesai sebelum menyimpan.','Wait for a connection and pending sync before saving.');
  sourceUI();return;
 }
 const baseline=h.latest.rev,conflict=()=>Object.assign(Error(),{code:'source-conflict'});
 h.saving=true;h.conflict=false;
 message=tr('Menyemak kedua-dua pautan…','Checking both links…');sourceUI();
 try{
  const pair=teamSelection(sheet,scriptSheet);
  const data=await prepareSources(pair);
  if(h!==sourceHub)return;
  if(h.latest.rev!==baseline)throw conflict();
  if(!h.live||waiting||sending.has(activeSource)||queuedTeamMarks())
   throw Error(tr('Sambung semula dan tunggu sync selesai.','Reconnect and wait for sync to finish.'));
  h.prepared=data;
  if(sameSelection(h.latest,pair)){
   applySources(h,h.latest,data);
   message=tr('Sumber pasukan disegarkan.','Team sources refreshed.');
  }else{
   const confirmed=await cloud.publishSources(h.root,h.uid,baseline,pair);
   if(h!==sourceHub)return;
   if(h.conflict||h.latest.rev>confirmed.rev)throw conflict();
   await receiveSources(h,confirmed);
   if(h===sourceHub&&h.active?.rev===confirmed.rev)
    message=tr('Kedua-dua pautan disimpan untuk pasukan.','Both links saved for the team.');
  }
 }catch(error){
  if(h!==sourceHub)return;
  if(error?.code==='source-conflict'){
   message=tr('Staf lain sudah menyimpan pautan baharu. Semak versi terkini.','Another staff member saved new links. Review the latest version.');
   h.live=false;listenSources(h);
  }else message=error?.code?tr('Gagal menyimpan untuk pasukan. Semak sambungan dan cuba lagi.','Could not save for the team. Check your connection and try again.'):
    error.message||tr('Semak kedua-dua pautan.','Check both links.');
 }finally{
  h.saving=false;h.prepared=null;
  if(h===sourceHub)sourceUI();
 }
}

function teamSource(){
 const sheet=sheetReference(cfg.sheet);
 if(!cloud||!staff?.uid||!sheet)return null;
 const {id:book,gid:tab='0'}=sheet;
 return {book,tab,key:JSON.stringify([staff.uid,book,tab])};
}
function queuedTeamMarks(){
 return Object.keys(teamQueue[activeSource]||{}).length>0;
}
function teamLabel(){
 if(authLoading)return tr('Menyemak akaun…','Checking account…');
 if(!staff)return tr('PC ini sahaja','This PC only');
 if(sourceHub&&!sourceReady())return sourceLabel();
 if(!cfg.sheet)return tr('Pilih sumber konten','Choose a content source');
 if((failed||writesPaused)&&retryable)return tr('Pasukan · Mencuba semula…','Team · Reconnecting…');
 if(failed)return tr('Sync gagal · Semak sumber PLAN KONTEN','Sync failed · Check the PLAN KONTEN source');
 if(writesPaused)return tr('Tanda disimpan · Sync terhenti','Saved on this PC · Sync paused');
 if(waiting)return tr('Pasukan · Menunggu sync','Team · Pending sync');
 if(offline&&!teamReady)return tr('Menunggu sambungan pasukan…','Waiting for a team connection…');
 if(!teamReady)return tr('Menyambung ke pasukan…','Connecting to team…');
 if(offline)return tr('Pasukan · Luar talian','Team · Offline');
 if(queuedTeamMarks())return tr('Pasukan · Menunggu sync','Team · Pending sync');
 return tr('Pasukan · Bersambung','Team · Connected');
}
function renderTeamBanner(){
 drawConnection();
 if(!cloud)return;
 const banner=$('#team-banner'),message=staff&&((sourceHub&&!sourceReady())||!teamReady||waiting||offline||failed||writesPaused||queuedTeamMarks())?teamLabel():'';
 if(banner.textContent!==message)banner.textContent=message;
 const label=page==='Tetapan'&&$('#team-label');
 if(label&&label.textContent!==teamLabel())label.textContent=teamLabel();
}
function teamPanel(){
 if(!cloud)return '<p>'+tr('Firebase belum dikonfigurasi.','Firebase is not configured.')+'</p>';
 if(authLoading)return '';
 if(staff)return `<p>${esc(staff.email)}</p>
 ${failed||writesPaused?`<p class="note">${tr('Tanda kekal pada PC. Semak internet dan pautan tab PLAN KONTEN dalam Sumber Konten.','Marks stay on this PC. Check your connection and the PLAN KONTEN link in Content Sources.')}</p>
 <button type="button" class="action" id="team-retry">${tr('Cuba sync semula','Retry sync')}</button>`:''}
 <button id="team-out" class="action secondary" type="button">${tr('Log keluar','Sign out')}</button>`;
 return `<form id="team-in"><label for="team-email">${tr('E-mel staf','Staff email')}</label>
 <input type="email" required autocomplete="username" autocapitalize="none" spellcheck="false" id="team-email">
 <label for="team-pass">${tr('Kata laluan','Password')}</label>
 <input type="password" required autocomplete="current-password" id="team-pass">
 <button class="action">${tr('Log masuk','Sign in')}</button>
 <button class="action secondary" type="submit" value="register">${tr('Daftar akaun staf','Register staff account')}</button>
 <button class="action secondary" type="button" id="team-reset">${tr('Lupa kata laluan','Forgot password')}</button>
 <p class="note">${tr('Gunakan e-mel sendiri. Kata laluan baharu perlu sekurang-kurangnya 8 aksara. Sync bermula secara automatik dengan jadual pasukan.','Use your own email. New passwords need at least 8 characters. Sync starts automatically with the team schedule.')}</p></form>`;
}
function bindTeam(){
 const form=$('#team-in'),out=$('#team-out');
 if(form)form.onsubmit=async e=>{
  e.preventDefault();
  if(submitting||authLoading||staff)return;
  const register=e.submitter?.value==='register';
  const email=$('#team-email').value.trim().toLowerCase(),password=$('#team-pass').value;
  if(register&&password.length<8){showNotice(tr('Gunakan sekurang-kurangnya 8 aksara.','Use at least 8 characters.'));return;}
  const buttons=form.querySelectorAll('button');
  submitting=true;
  form.setAttribute('aria-busy','true');
  buttons.forEach(b=>b.disabled=true);
  showNotice(register?tr('Mendaftar…','Signing up…'):tr('Log masuk…','Signing in…'));
  try{
   const session=await (register?cloud.register:cloud.login)(email,password);
   form.reset?.();
   // The Firebase observer may fire before the promise resolves, or just after.
   if(session?.user&&!staff)sessionChanged(session.user);
  }catch(error){
   showNotice(error?.code==='auth/network-request-failed'
    ?tr('Tiada sambungan. Semak internet dan cuba lagi.','Check your connection and try again.')
    :tr('Semak e-mel dan kata laluan. Jika sudah berdaftar, pilih Log masuk.','Check email and password. Sign in if already registered.'));
  }finally{
   submitting=false;
   form.setAttribute('aria-busy','false');
   buttons.forEach(b=>b.disabled=false);
  }
 };
 const action=(selector,fn)=>{
  const btn=$(selector);
  if(btn)btn.onclick=async()=>{
   btn.disabled=true;
   try{await fn();}catch{showNotice(tr('Permintaan gagal. Cuba lagi sebentar nanti.','Request failed. Try again later.'));}
   finally{btn.disabled=false;}
  };
 };
 action('#team-reset',async()=>{
  if(!$('#team-email').reportValidity())return;
  await cloud.reset($('#team-email').value.trim().toLowerCase());
  showNotice(tr('Semak peti masuk jika akaun wujud.','Check your inbox if registered.'));
 });
 action('#team-retry',()=>{showNotice('');retryTeam(true);});
 if(out)out.onclick=async()=>{
  if(syncBusy()){showNotice(tr('Tunggu sync selesai sebelum log keluar.','Wait for sync before signing out.'));return;}
  if(queuedTeamMarks()&&globalThis.confirm&&!confirm(tr('Ada tanda belum dihantar. Tanda kekal di PC dan akan dihantar apabila akaun ini masuk semula. Log keluar?','Unsent marks will stay on this device until you sign back in. Sign out?')))return;
  out.disabled=true;
  try{await cloud.logout();}catch{out.disabled=false;showNotice(tr('Log keluar gagal.','Sign-out failed.'));}
 };
}

function syncBusy(){return !!sourceHub?.saving||waiting||sending.has(activeSource);}

function retryTeam(manual=false){
 if(!staff||!activeSource||(!failed&&!writesPaused)||(!manual&&!retryable))return;
 if(manual)retryCount=0;
 connectTeam(true);renderTeamState();
}
function scheduleTeamRetry(error){
 retryable=['aborted','cancelled','deadline-exceeded','internal','unavailable','unknown','resource-exhausted'].includes(error?.code);
 if(!retryable||retryTimer||typeof setTimeout!=='function')return;
 const ticket=epoch;
 const delay=Math.min(60000,1500*2**Math.min(6,retryCount++));
 retryTimer=setTimeout(()=>{
  retryTimer=0;
  if(ticket===epoch&&!document.hidden)retryTeam();
 },delay);
}
function connectTeam(force=false){
 connectSources();
 const target=sourceHub&&!sourceHub.active?null:teamSource(),source=target?.key||'';
 if(!force&&source===activeSource)return;
 if(retryTimer)clearTimeout(retryTimer);
 if(source!==activeSource)retryCount=0;
 retryTimer=0;retryable=false;
 activeSource=source;
 const ticket=++epoch;
 pipe?.stop();pipe=null;shared=new Map();
 teamReady=offline=waiting=failed=writesPaused=false;
 if(!target)return;
 const denied=error=>{
  if(ticket!==epoch)return;
  // The old stream may lose access during a legitimate schedule switch.
  if(sourceHub?.loading&&(sourceHub.loading.bookId!==target.book||sourceHub.loading.tabId!==target.tab)){
   sourceHub.retired=true;teamReady=waiting=false;return;
  }
  failed=true;teamReady=waiting=false;shared=new Map();
  scheduleTeamRetry(error);renderTeamState();
  if(!retryable)showNotice(tr('Sync gagal. Semak sumber PLAN KONTEN dalam Tetapan.','Sync failed. Check the PLAN KONTEN source in Settings.'));
 };
 try{
  pipe=cloud.open(staff.uid,target.book,target.tab,(values,cached,pending)=>{
   if(ticket!==epoch||failed)return;
   // Require server confirmation for each new login/source before showing cached team data.
   if(cached&&!teamReady){
    waiting=pending;offline=true;
    renderTeamBanner();
    return;
   }
   const changed=values!==shared||!teamReady;
   shared=values;offline=cached;waiting=pending;teamReady=true;snapshot++;
   if(!cached&&!writesPaused&&!queuedTeamMarks())retryCount=0;
   renderTeamBanner();
   if(changed&&page!=='Tetapan')queueSyncRender();
   flushTeamQueue();
  },denied,sourceHub?.root);
  flushTeamQueue();
 }catch(error){denied(error);}
}

function saveTeamQueue(source,marks){
 const next={...teamQueue};
 if(Object.keys(marks).length)next[source]=marks;
 else delete next[source];
 put('teamQueue',next);
 teamQueue=next;
}

async function flushTeamQueue(){
 const source=activeSource,sink=pipe,ticket=epoch;
 if((sourceHub&&!sourceReady())||!sink||!teamReady||offline||failed||writesPaused||sending.has(source))return;
 const entry=Object.entries(teamQueue[source]||{})[0];
 if(!entry)return;
 const [id,done]=entry,seen=snapshot;
 sending.add(source);
 try{
  await sink.write(id,done);
  if(ticket===epoch)retryCount=0;
  if(ticket===epoch&&seen===snapshot)shared=new Map(shared).set(id,done);
  const marks={...teamQueue[source]};
  if(marks[id]===done){delete marks[id];saveTeamQueue(source,marks);}
 }catch(error){
  if(ticket===epoch){
   writesPaused=true;
   scheduleTeamRetry(error);
   showNotice(tr('Tanda disimpan di PC. Sync belum selesai.','Mark saved on this PC. Sync is pending.'));
  }
 }finally{
  sending.delete(source);
  if(activeSource===source){
   if(page==='Tetapan'&&writesPaused)renderTeamState();
   else if(page!=='Tetapan')queueSyncRender();
   else renderTeamBanner();
  }
 }
 flushTeamQueue();
}

function platformAction(kind,label,secondary=false){
 const name='action'+(secondary?' secondary':'');
 return `<button class="${name}" type="button" data-pc="${kind}">${label}</button>`;
}
const hostFaces=name=>globalThis.omSky?.faces(name)||'';
// Keep the same first frame and 1:1 bounds in every view.
function islandArt(variant){
 const home=variant==='home';
 const phase=home?Math.round((document.timeline?.currentTime||0)%8000):0;
 return `<div class="island-art island-${variant}" aria-hidden="true" style="--island-phase:-${phase}ms">
  <img class="island-base" src="om-island-1132.webp" width="1080" height="1080" alt="" draggable="false" decoding="async">
  ${home?'<om-island></om-island>':''}
 </div>`;
}
function sceneMode(){
 const data=document.documentElement.dataset;
 data.scene=page==='Utama'?'home':page==='Tetapan'?'settings':'list';
 data.ambient=prefs.skyStill===true?'still':'calm';
 data.sleeping=document.hidden?'yes':'no';
}
function visualPreferences(){
 return {lang:prefs.lang||'ms',skyStill:prefs.skyStill===true};
}
function renderSettings(container){
 const teamSettings=!!sourceHub;
 const sources=`<button type="button" class="om-copy" data-open-group="guide">${icon('content')}${tr('Lihat panduan Google Sheets','View Google Sheets guide')}</button><form id="sources-form">
 ${teamSettings?`<p class="note">${tr('Perubahan kedua-dua pautan akan digunakan pada semua peranti pasukan.','Changes to both links apply to all team devices.')}</p>`:''}
 <label for="sheet">${tr('Pautan Google Sheets Konten','Content Google Sheets link')}</label>
 <input type="url" id="sheet" autocapitalize="none" spellcheck="false" value="${esc(cfg.sheet||'')}" placeholder="https://docs.google.com/spreadsheets/…">
 <label for="doc">${tr('Pautan Google Sheets Skrip','Script Google Sheets link')}</label>
 <input type="url" id="doc" autocapitalize="none" spellcheck="false" value="${esc(cfg.scriptSheet||cfg.sheet||'')}" placeholder="https://docs.google.com/spreadsheets/…">
 <button type="submit" class="action" id="save-sources">${teamSettings?tr('Simpan untuk pasukan','Save for team'):tr('Simpan dan segarkan','Save and refresh')}</button>
 <p id="msg" role="status">${esc(message)}</p>
 <button type="button" class="action secondary" id="retry-sources" hidden>${tr('Cuba semula','Retry')}</button></form>
 ${platformAction('restore',tr('Import fail Sumber OM','Import OM source file'),true)}`;
 const appearance=`<label for="language">${tr('Bahasa','Language')}</label>
 <select id="language"><option value="ms">Bahasa Melayu</option><option value="en">English</option></select>
 <label for="ambient">${tr('Gerakan intro, awan dan pulau','Intro, cloud and island motion')}</label>
 <select id="ambient"><option value="calm">${tr('Tenang','Gentle')}</option><option value="still">${tr('Statik','Still')}</option></select>
 <p class="motion-note note">${tr('Ketik intro untuk langkau. Pilih Statik atau aktifkan Kurangkan Gerakan pada peranti untuk mematikan intro dan animasi latar.','Tap to skip the intro. Choose Still or enable Reduce Motion on your device to turn off the intro and background motion.')}</p>`;
 const storage=`<p class="note">${tr('Sandaran menyimpan tetapan, salinan jadual dan skrip serta tanda pada PC.','Backups include settings, saved schedules and scripts, and local shoot marks.')}</p>
 ${platformAction('backup',tr('Eksport sandaran','Export backup'))}
 ${platformAction('restore',tr('Pulihkan sandaran','Restore backup'),true)}`;
 const update=platformAction('update',tr('Semak kemas kini','Check for updates'));
 container.innerHTML=`<div class="settings-hero">
 ${islandArt('settings')}
 <h1>${tr('Tetapan','Settings')}</h1></div>
 <div class="settings-groups"><h2>${tr('Ruang kerja','Workspace')}</h2>
 ${cloud?group('team',tr('Sync Pasukan','Team Sync'),'<span id="team-label">'+teamLabel()+'</span>','content',teamPanel()):''}
 ${group('sources',tr('Sumber Konten','Content Sources'),'<span id="source-label">'+(teamSettings?sourceLabel():'Google Sheets')+'</span>','script',sources)}
 ${globalThis.omNotices?.settings()||''}
 <h2>${tr('Tetapan app','App preferences')}</h2>
 ${group('appearance',tr('Paparan','Appearance'),(prefs.lang==='en'?'English':'Bahasa Melayu')+' · OneMart Sky','palette',appearance)}
 ${group('storage',tr('Data pada PC','On-device Data'),tr('Sandaran dan pemulihan','Backup and restore'),'storage',storage)}
 ${group('updates',tr('Tentang & Kemas Kini','About & Updates'),tr('Versi','Version')+' '+version,'info',update)}
 <p class="creator-credit"><img src="creator.webp" width="36" height="36" alt=""><span>${tr('Dicipta oleh','Created by')} Khairul Al Amin</span></p></div>`;
 const groups=[...container.querySelectorAll('details.group')];
 for(const detail of groups){
  detail.querySelector('summary').onclick=e=>{
   e.preventDefault();
   const open=!detail.open;
   for(const other of groups)other.open=false;
   detail.open=open;
   settingsGroup=open?detail.dataset.group:'';
  };
 }
 globalThis.omNotices?.bind(container);
 if(cloud)bindTeam();
 $('#sources-form').onsubmit=save;
 $('#retry-sources').onclick=retrySources;
 if(cloud)sourceUI();
 const ambient=$('#ambient');
 ambient.value=prefs.skyStill===true?'still':'calm';
 ambient.onchange=()=>{
  prefs.skyStill=ambient.value==='still';
  sceneMode();
  try{put('preferences',visualPreferences());}catch{showNotice(tr('Tetapan sementara sahaja.','Temporary settings only.'));}
 };
 const language=$('#language');
 language.value=prefs.lang||'ms';
 language.onchange=()=>{
  const draft=demo?null:[$('#sheet').value,$('#doc').value];
  prefs.lang=language.value;
  try{put('preferences',visualPreferences());}catch{showNotice(tr('Tetapan sementara sahaja.','Temporary settings only.'));}
  render();
  if(draft)[$('#sheet').value,$('#doc').value]=draft;
 };
}

let checklist=get('checklist',{});
// Rows are replaced together by sync/restore. Keep the lookup tied to that
// exact source. Status always comes from the current queue, team or checklist.
let rowCache;
function scheduleIndex(){
 const source=cfg.sheet||'';
 if(rowCache?.rows===rows&&rowCache.source===source&&rowCache.entries.length===rows.length)return rowCache;
 const book=source.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1]||source;
 const gid=source.match(/[?#&]gid=(\d+)/)?.[1]||'0';
 const byKey=new Map(),byDay=new Map(),hosts=new Set(),kinds=new Set();
 const entries=rows.map((row,index)=>{
  const ref={row,key:row[4]?JSON.stringify([book,gid,row[4]]):String(index)};
  if(row[3])hosts.add(row[3]);
  if(row[1])kinds.add(row[1]);
  if(!byKey.has(ref.key))byKey.set(ref.key,ref);
  if(!byDay.has(row[0]))byDay.set(row[0],[]);
  byDay.get(row[0]).push(ref);
  return ref;
 });
 return rowCache={rows,source,entries,byKey,byDay,hosts:[...hosts],kinds:[...kinds]};
}
function resolveItem({row,key},team){
 const original=row[6]==='done',marks=team&&teamQueue[team.key];
 const queued=!!marks&&Object.prototype.hasOwnProperty.call(marks,row[4]);
 const done=team?(queued?marks[row[4]]:shared.get(row[4])??original):(checklist[key]??original);
 return {row,key,original,queued,state:done?'done':'pending'};
}
function itemFor(key){
 const ref=scheduleIndex().byKey.get(key);
 return ref&&resolveItem(ref,teamSource());
}
function makeItems(day){
 const index=scheduleIndex(),team=teamSource();
 const refs=day?index.byDay.get(day)||[]:index.entries;
 return refs.map(ref=>resolveItem(ref,team));
}
function toggleShoot(key){
 if(sourceHub&&(sourceHub.loading||sourceHub.saving||sourceHub.error)){
  showNotice(tr('Semak sync sumber sebelum menanda.','Check source sync before marking.'));return;
 }
 if(authLoading||submitting){showNotice(tr('Sebentar, akaun sedang dimuatkan.','Please wait while your account loads.'));return;}
 const item=itemFor(key);
 if(!item?.row[4]){
  showNotice(tr('Perlu Content ID yang unik dalam Google Sheets.','A unique Content ID is required in Google Sheets.'));
  return;
 }
 const team=teamSource(),done=item.state!=='done';
 if(team){
  const id=item.row[4];
  if(!/^OM-[0-9][0-9A-Za-z._-]{0,62}$/.test(id)){showNotice(tr('Semak format Content ID OM.','Check the OM Content ID format.'));return;}
  try{saveTeamQueue(team.key,{...teamQueue[team.key],[id]:done});}
  catch{showNotice(tr('Tanda gagal disimpan. Semak ruang PC.','Unable to save. Check device storage.'));return;}
  markFeedback(item,done,!teamReady||offline||writesPaused
   ?tr('Disimpan pada PC · menunggu sync pasukan','Saved on this PC · awaiting team sync')
   :done?tr('Ditanda siap','Marked as shot'):tr('Tanda siap dibatalkan','Marked as not shot'));
  flushTeamQueue();
  return;
 }
 const next={...checklist};
 if(done===item.original)delete next[key];
 else next[key]=done;
 try{put('checklist',next);}
 catch{showNotice(tr('Tanda gagal disimpan. Semak ruang PC.','Unable to save. Check device storage.'));return;}
 checklist=next;
 markFeedback(item,done,done?tr('Ditanda siap pada PC ini','Marked as shot on this device'):tr('Tanda siap dibatalkan pada PC ini','Mark removed on this device'));
}

function sheetReference(url){
 const id=url?.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1];
 return id?{id,gid:url.match(/[?#&]gid=(\d+)/)?.[1]}:null;
}
function scriptSource(scriptLink=cfg.scriptSheet,scheduleLink=cfg.sheet){
 const selected=sheetReference(scriptLink||scheduleLink);
 if(!selected)return null;
 const schedule=sheetReference(scheduleLink);
 const sameAsSchedule=selected.id===schedule?.id&&selected.gid===(schedule?.gid??'0');
 const gid=scriptLink&&!sameAsSchedule?selected.gid??null:
  schedule?.gid==='277435911'?'907660229':null;
 return {id:selected.id,gid,key:gid===null?selected.id:selected.id+':'+gid};
}
function parseGviz(text){
 const start=text.indexOf('{'),end=text.lastIndexOf('}');
 if(start<0||end<=start)throw Error(tr('Respons Google Sheets tidak sah.','Invalid Google Sheets response.'));
 const data=JSON.parse(text.slice(start,end+1));
 if(data.status==='error'||!Array.isArray(data.table?.cols)||!Array.isArray(data.table?.rows))
  throw Error(tr('Tab Google Sheets tidak dapat dibaca.','Cannot read the Google Sheets tab.'));
 return data.table;
}
const sheetRequests=new Map();
function readSheetTable(id,query){
 const url=googleOrigin+'/spreadsheets/d/'+id+'/gviz/tq?headers=1&'+query;
 const inFlight=sheetRequests.get(url);
 if(inFlight)return inFlight;
 const request=readText(url,{cache:'no-store',credentials:'omit'})
  .then(parseGviz).finally(()=>sheetRequests.delete(url));
 sheetRequests.set(url,request);
 return request;
}

const sheetHeader=value=>String(value??'').trim().toLowerCase().replace(/\s+/g,' ');
async function readScripts(source){
 const {id,gid,key}=source,byLink=gid!==null;
 const table=await readSheetTable(id,byLink?'gid='+gid:'sheet=Script%20Content');
 const cols=table.cols.map(c=>sheetHeader(c?.label));
 if(byLink&&cols.every((label,i)=>!label||label===sheetHeader(table.cols[i]?.id))&&
  table.rows.every(row=>!(row.c??[]).some(cell=>String(cell?.v??cell?.f??'').trim())))return {sheet:key,items:{}};
 const index=(re,fallback)=>{const n=cols.findIndex(x=>re.test(x));return n<0?fallback:n;};
 const idCol=index(/^(content id|id konten|id kandungan)$/,-1);
 const titleCol=index(/^(tajuk skrip|script title|tajuk)$/,byLink?-1:1);
 const bodyCol=index(/^(skrip penuh|full script|isi skrip|skrip)$/,byLink?-1:2);
 const noteCol=index(/^(nota|notes)$/,byLink?-1:3);
 const required=[idCol,titleCol,bodyCol];
 if(cols.length<3||required.includes(-1)||new Set(required).size!==required.length)
  throw Error(tr('Semak lajur Content ID, Tajuk Skrip dan Skrip Penuh.','Check the Content ID, Script Title and Full Script columns.'));
 const found=Object.create(null);
 for(const row of table.rows){
  const cell=n=>String(row.c?.[n]?.v??row.c?.[n]?.f??'');
  const contentId=cell(idCol).trim();
  if(!contentId||/^(content id|id konten|id kandungan)$/i.test(contentId))continue;
  if(found[contentId])throw Error(tr('Content ID berulang dalam tab skrip','Duplicate Content ID in the script tab')+' ('+contentId+').');
  found[contentId]={title:cell(titleCol),body:cell(bodyCol),note:cell(noteCol)};
 }
 return {sheet:key,items:found};
}
async function loadSheetScripts(){
 const source=scriptSource(),ticket=++scriptRequest;
 if(!source||demo)return false;
 try{
  const next=await readScripts(source);
  if(ticket!==scriptRequest||source.key!==scriptSource()?.key)return false;
  const changed=JSON.stringify(sheetScripts)!==JSON.stringify(next);
  commit({sheetScripts:next,scriptSheetSync:Date.now()});
  sheetScripts=next;scriptsFailed=false;health();if(changed)queueSyncRender();
  return changed?'changed':'same';
 }catch(error){
  if(ticket!==scriptRequest||source.key!==scriptSource()?.key)return false;
  scriptsFailed=true;health();throw error;
 }
}

let readerRequest=0,previewKey=null,undoMark=null,scriptQuery='';
function faceIcon(name){
 return `<img class="sculpt sculpt-${name}" src="ui-${name}.webp" alt="" draggable="false">`;
}
function rowTitle(row){
 return [row[2],row[1]].filter(Boolean).join(' · ');
}
function shootLabel(item){
 return !item.row[4]?tr('Semak ID','Check ID'):item.state==='done'?tr('Siap shoot','Shot'):tr('Belum shoot','To shoot');
}
function markLabel(item){
 return shootLabel(item)+(item.queued?' · '+tr('Menunggu sync','Pending sync'):'');
}

function markFeedback(item,done,text){
 if(demo)text=done?tr('Demo · Ditanda siap','Demo · Marked as shot'):tr('Demo · Tanda siap dibatalkan','Demo · Mark removed');
 previewKey=null;
 render();
 const banner=$('#notice');
 showNotice(text);
 if(!banner?.append||!document.createElement)return;
 const button=document.createElement('button');
 button.type='button';
 button.dataset.undoMark='1';
 button.textContent=tr('Buat asal','Undo');
 undoMark={key:item.key,done,source:teamSource()?.key||'',button};
 banner.append(button);
}
function undoShot(button){
 const undo=undoMark;
 if(!undo||undo.button!==button)return;
 undoMark=null;
 const current=itemFor(undo.key);
 if(!current||(teamSource()?.key||'')!==undo.source||(current.state==='done')!==undo.done){
  showNotice(tr('Status telah berubah. Semak senarai.','Status changed. Check the list.'));
  return;
 }
 toggleShoot(undo.key);
}


function upcomingLimit(date){
 const end=new Date(date+'T00:00:00Z');
 end.setUTCDate(end.getUTCDate()+7);
 return end.toISOString().slice(0,10);
}
function monthDate(month,day=1){
 return new Date(month+'-01T00:00:00Z').setUTCDate(day);
}

function openPanel(id){
 if(globalThis.omNotices?.active())return;
 const dialog=$('#'+id);
 if(dialog&&!dialog.open){
  dialog.showModal?.();
  dialog.scrollTop=0;
 }
}
function shortDate(date,withWeekday=false){
 return new Date(date+'T12:00:00Z').toLocaleDateString(tr('ms-MY','en-MY'),{
  ...(withWeekday?{weekday:'long'}:{}),day:'numeric',month:'short',timeZone:'UTC'
 });
}

const scriptMonths=[
 ['jan','januari','january'],['feb','februari','february'],['mac','mar','march'],
 ['apr','april'],['mei','may'],['jun','june'],['jul','julai','july'],
 ['ogo','ogos','aug','august'],['sep','sept','september'],['okt','oct','oktober','october'],
 ['nov','november'],['dis','dec','disember','december']
];
function scriptTitleDate(title,inferYear=false){
 const clean=title.trim().replace(/^tarikh\s*[:–-]?\s*/i,'');
 const numeric=parseDate(clean);
 if(numeric)return numeric;
 const parts=clean.match(/^(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}))?(?:\s*\([^)]*\))?$/i);
 if(!parts)return '';
 const month=scriptMonths.findIndex(names=>names.includes(parts[2].toLowerCase()));
 if(month<0||(!parts[3]&&!inferYear))return '';
 const suffix='-'+String(month+1).padStart(2,'0')+'-'+parts[1].padStart(2,'0');
 const dates=[...new Set(rows.map(row=>row[0]).filter(date=>date.endsWith(suffix)))];
 const reference=Date.parse(today());
 const year=Number(today().slice(0,4));
 const candidates=parts[3]?[parts[3]+suffix]:dates.length?dates:[year-1,year,year+1].map(y=>y+suffix);
 return candidates.filter(date=>Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date)
  .sort((a,b)=>Math.abs(Date.parse(a)-reference)-Math.abs(Date.parse(b)-reference))[0]||'';
}
function scriptSections(){
 const id=cfg.doc?.match(/document\/d\/([\w-]+)/)?.[1];
 if(!id)return [];
 const saved=get('scriptTabs',{});
 if(saved.document===id&&saved.tabs?.length){
  return saved.tabs.map(tab=>{
   const original=new URL(cfg.doc);
   original.hash='';
   original.searchParams.set('tab',tab.id);
   return {title:tab.title,text:tab.text,date:scriptTitleDate(tab.title,true),link:original.href};
  });
 }
 const cached=get('scriptCache',{});
 if(cached.id!==id||!cached.body)return [];
 const sections=[];
 for(const line of cached.body.split(/\r?\n/)){
  const date=scriptTitleDate(line);
  if(date)sections.push({title:line.trim(),date,lines:[]});
  else{
   if(!sections.length)sections.push({title:tr('Skrip','Scripts'),date:'',lines:[]});
   sections.at(-1).lines.push(line);
  }
 }
 return sections.map(section=>({...section,text:section.lines.join('\n').trim()})).filter(section=>section.text);
}

function availableScripts(){
 if(cfg.doc&&!cfg.scriptSheet)return scriptSections();
 const source=scriptSource();
 if(!source||!sheetScripts.items||sheetScripts.sheet!==source.key)return [];
 return rows.flatMap(row=>{
  const item=row[4]&&Object.hasOwn(sheetScripts.items||{},row[4])&&sheetScripts.items[row[4]];
  return item?[{title:item.title||row[2],date:row[0],text:item.body,note:item.note,id:row[4]}]:[];
 });
}
function showReader(entry){
 $('#reader-title').textContent=entry.title;
 $('#reader-date').textContent=entry.date?fmt(entry.date):'';
 $('#reader-body').textContent=entry.text;
 $('#reader-note').textContent=entry.note||'';
 const link=$('#reader-source');
 link.hidden=!entry.link;
 if(entry.link){
  link.href=entry.link;
  link.textContent=tr('Buka tab asal','Open original tab');
 }else{
  link.removeAttribute?.('href');
 }
 openPanel('script-reader');
}

function parseDate(v){let m=String(v).match(/^Date\((\d+),(\d+),(\d+)/);if(m)return m[1]+'-'+String(+m[2]+1).padStart(2,'0')+'-'+m[3].padStart(2,'0');if(/^\d{4}-\d{2}-\d{2}$/.test(v))return v;m=String(v).match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''}
function validSheetLink(url){try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='docs.google.com'&&/^\/spreadsheets\/d\/[\w-]+/.test(u.pathname);}catch{return false;}}
function validDoc(url){
 try{
  const u=new URL(url);
  return u.protocol==='https:'&&((u.hostname==='docs.google.com'&&/^\/document\/d\/[\w-]+/.test(u.pathname))||
   (u.hostname==='drive.google.com'&&/^\/(?:drive\/(?:u\/\d+\/)?folders\/|folders\/)[\w-]+/.test(u.pathname)));
 }catch{return false;}
}
async function loadSheet(url){
 if(!validSheetLink(url))throw Error(tr('Semak pautan Google Sheets.','Check your Google Sheets link.'));
 const {id,gid='0'}=sheetReference(url),query='gid='+gid;
 let table,cols,indices;
 try{
  table=await readSheetTable(id,query);
  cols=table.cols.map(c=>sheetHeader(c?.label));
  indices=scheduleColumns(cols);
  if(indices.includes(-1)){
   // PLAN KONTEN has a title and instructions before the headers on row 5.
   table=await readSheetTable(id,query+'&range=A5:S');
   cols=table.cols.map(c=>sheetHeader(c?.label));
   indices=scheduleColumns(cols);
  }
 }catch{
  throw Error(tr('Jadual belum dapat dibaca. Semak akses Viewer, tab yang dipilih dan internet.','Could not read the schedule. Check Viewer access, selected tab and internet.'));
 }
 if(indices.includes(-1))throw Error(tr('Lajur jadual tidak lengkap. Semak tab PLAN KONTEN atau Content dan tajuk lajur tarikh, jenis, topik dan host.','Missing schedule columns. Check the PLAN KONTEN or Content tab and its date, type, topic and host headers.'));
 const planLayout=cols.includes('tarikh rancang')&&cols.includes('topik / produk');
 const statusCol=cols.findIndex(x=>/^(status shoot|shoot status|status)$/.test(x));
 const idCol=cols.findIndex(x=>/^(id|id konten|content id)$/.test(x)),scriptCol=cols.findIndex(x=>/^(pautan skrip|script link)$/.test(x));
 let date='';
 const result=table.rows.flatMap(row=>{
  const cell=i=>row.c?.[i]?.v??row.c?.[i]?.f??'';
  const [d,k,t,h]=indices.map(cell);
  if(planLayout&&!d)return [];
  if(d)date=typeof d==='number'&&d>0&&d<100000?new Date(Date.UTC(1899,11,30)+Math.floor(d)*86400000).toISOString().slice(0,10):parseDate(d);
  if(t&&(!date||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error(tr('Semak tarikh dalam jadual.','Check schedule dates.'));
  if(!t)return [];
  const values=[date,k,t,h].map(String);
  if(idCol!==-1||scriptCol!==-1||statusCol!==-1){
   const link=String(cell(scriptCol));
   values.push(String(cell(idCol)).trim(),validDoc(link)?link:'');
  }
  const value=cell(statusCol);
  const label=sheetHeader(value);
  values[6]=value===true||label==='sudah shoot'||label==='siap shoot'||(planLayout&&['edit','uploaded'].includes(label))?'done':'pending';
  return [values];
 });
 const seen=new Set(),duplicates=new Set();
 for(const row of result){if(row[4]){if(seen.has(row[4]))duplicates.add(row[4]);seen.add(row[4]);}}
 for(const row of result){if(duplicates.has(row[4]))row[4]='';}
 return result;
}
function scheduleColumns(cols){
 const plannedDate=cols.indexOf('tarikh rancang');
 return [
  plannedDate<0?cols.findIndex(x=>/tarikh|date|^column 1$/.test(x)):plannedDate,
  cols.findIndex(x=>/jenis konten|jenis kandungan|^jenis video$|kategori|content type|^jenis$/.test(x)),
  cols.findIndex(x=>/topik|topic|tajuk/.test(x)),
  cols.findIndex(x=>/^(?:nama )?(?:host|talent)$/.test(x))
 ];
}
async function save(event){
 event.preventDefault();
 if(authLoading||submitting)return;
 const sheet=$('#sheet').value.trim(),scriptSheet=$('#doc').value.trim(),button=event.target.querySelector('button');
 if(sourceHub){
  if((sheet!==cfg.sheet||scriptSheet!==cfg.scriptSheet)&&!confirm(tr('Tukar pautan konten dan skrip bagi seluruh pasukan?','Change the content and script links for the entire team?')))return;
  return saveSharedSources(sourceHub,sheet,scriptSheet);
 }
 button.disabled=true;
 $('#msg').textContent=tr('Menyemak pautan…','Checking links…');
 try{
  if(syncBusy())throw Error(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));
  if(!validSheetLink(sheet)||(scriptSheet&&!validSheetLink(scriptSheet)))throw Error(tr('Semak pautan Google Sheets.','Check Google Sheets links.'));
  const ticket=++saveRequest;
  const next=await loadSheet(sheet);
  if(!next.length&&rows.length)throw Error(tr('Jadual kosong. Sumber lama dikekalkan.','Empty schedule. Previous source retained.'));
  const source=scriptSource(scriptSheet,sheet);
  const scripts=scriptSheet?await readScripts(source):null;
  if(ticket!==saveRequest)return;
  if(syncBusy())throw Error(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));
  const settings={...cfg,sheet,scriptSheet,doc:''},changes={settings,rows:next,sheetSync:Date.now()};
  if(scripts||source.key!==scriptSource()?.key)Object.assign(changes,{sheetScripts:scripts||{},scriptSheetSync:scripts?Date.now():0});
  commit(changes);
  ++refreshId;++scriptRequest;
  cfg=settings;rows=next;sheetScripts=changes.sheetScripts||sheetScripts;
  sheetFailed=scriptsFailed=false;
  host=kind=status=query='';clearHomeFilters();
  message=tr('Tetapan disimpan.','Settings saved.');
  if(page==='Tetapan')render();
  if(!scripts)refresh('scripts',true);
 }catch(error){
  message=error.message||tr('Jadual gagal dibaca. Semak akses pautan dan internet.','Could not read the sheet. Check its access and your connection.');
  if(page==='Tetapan')$('#msg').textContent=message;
 }finally{button.disabled=false;}
}

async function refresh(type,quiet=false){
 if(type==='scripts'){
  try{if(!quiet&&cfg.sheet)await refresh('sheet',true);const result=await loadSheetScripts();if(!result)return;if(page==='Skrip'&&result==='changed')queueSyncRender();if(!quiet)showNotice('Skrip Google Sheets dikemas kini.');}catch(error){if(!quiet)showNotice('Sync skrip gagal: '+error.message);}
  return;
 }

 if(!cfg.sheet||demo)return;
 const id=++refreshId,source=cfg.sheet;
 try{
  const next=await loadSheet(source);
  if(!next.length&&rows.length)throw Error(tr('Jadual kosong. Semak sumber.','Empty schedule. Check source.'));
  if(id!==refreshId||cfg.sheet!==source)return;
  commit({rows:next,sheetSync:Date.now()});
  const changed=!rows.length||JSON.stringify(rows)!==JSON.stringify(next);
  if(changed)rows=next;
  sheetFailed=false;health();
  if((changed||!quiet)&&['Utama','Konten','Skrip'].includes(page))queueSyncRender();
 }catch(error){
  if(id===refreshId){sheetFailed=true;health();if(!rows.length&&page==='Utama')queueSyncRender();}
  if(id===refreshId&&!quiet)showNotice(error.message);
 }
}
let noticeTimer;
function showNotice(message){
 undoMark=null;
 const banner=$('#notice'),panel=$('#settings-dialog')?.open?$('#settings-dialog .panel-notice'):null;
 const node=panel||banner;
 if(panel)banner.textContent='';
 else if($('#settings-dialog .panel-notice'))$('#settings-dialog .panel-notice').textContent='';
 node.textContent=message;
 if(typeof clearTimeout==='function'){
  clearTimeout(noticeTimer);
  if(message)noticeTimer=setTimeout(()=>{node.textContent='';undoMark=null;},6000);
 }
}

let lastAttempt=0;
function refreshSources(force=false){
 if(demo||authLoading||(!staff&&(staffSetup||get('workspace','')))||document.hidden||sourceHub?.loading||(!force&&Date.now()-lastAttempt<300000))return;
 lastAttempt=Date.now();
 if(cfg.sheet)refresh('sheet',true);
 if(scriptSource()&&!cfg.doc)refresh('scripts',true);
}

function exportBackup(){
 return JSON.stringify({format:1,cache:{rows,sheetScripts,sheetSync:get("sheetSync",0),scriptSheetSync:get("scriptSheetSync",0)},checklist,settings:cfg,preferences:visualPreferences()});
}
function backupResult(ok){
 showNotice(ok?tr('Sandaran disimpan.','Backup saved.'):tr('Sandaran gagal diproses.','Could not process the backup.'));
}
function restoreBackup(raw){
 try{
  if(syncBusy()){showNotice(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));return;}
  const data=JSON.parse(raw);
  if(sourceHub&&data?.format==='om-sources-v1'){
   showNotice(tr('Gunakan dua pautan Google Sheets dalam Sumber Konten untuk mengubah sumber pasukan.','Use the two Google Sheets links in Content Sources to change team sources.'));
   return;
  }
  if(data?.format==='om-sources-v1'){
   const {sheet,doc}=data.settings;
   const source=new URL(sheet);
   if(source.origin!=='https://docs.google.com'||!/^\/spreadsheets\/d\/[\w-]+(?:\/|$)/.test(source.pathname)||!validDoc(doc))throw Error();
   const document=doc.match(/document\/d\/([\w-]+)/)?.[1];
   if(!document||!Array.isArray(data.scripts)||data.scripts.some(tab=>!/^t\.[\w-]+$/.test(tab.id)||typeof tab.title!=='string'||typeof tab.text!=='string'))throw Error();
   const current=cfg.sheet&&new URL(cfg.sheet);
   const key=url=>[url.pathname.match(/^\/spreadsheets\/d\/([\w-]+)/)?.[1],url.href.match(/[?#&]gid=(\d+)/)?.[1]||'0'].join('/');
   const sameSheet=current&&current.origin===source.origin&&key(current)===key(source);
   const settings={sheet:sameSheet?cfg.sheet:sheet,doc};
   commit({settings,scriptTabs:{document,tabs:data.scripts},sheetScripts:{},scriptSheetSync:0,...(sameSheet?{}:{rows:[],sheetSync:0})});
   ++refreshId;++scriptRequest;++saveRequest;
   cfg=settings;sheetScripts={};if(!sameSheet)rows=[];
   sheetFailed=scriptsFailed=false;
   host=kind=status=query='';clearHomeFilters();
   settingsGroup='sources';
   message=tr('Sumber dan tab skrip diimport.','Sources and script tabs imported.');
   render();
   showNotice(message);
   refresh('sheet');
   return;
  }
  if(data?.format!==1||!data.settings||!data.preferences)throw Error();
  const {sheet='',doc='',scriptSheet=''}=data.settings;
  if(typeof sheet!=='string'||typeof doc!=='string')throw Error();
  if(sourceHub&&(sheet!==cfg.sheet||doc!==(cfg.doc||'')||scriptSheet!==(cfg.scriptSheet||''))){
   showNotice(tr('Sumber sandaran berbeza. Log keluar untuk pulihkan sandaran peribadi.','Backup sources differ. Sign out to restore a personal backup.'));
   return;
  }
  if(sheet){
   const url=new URL(sheet);
   if(url.protocol!=='https:'||url.hostname!=='docs.google.com'||!/^\/spreadsheets\/d\/[\w-]+/.test(url.pathname))throw Error();
  }
  if(doc&&!validDoc(doc))throw Error();
  if(typeof scriptSheet!=='string'||(scriptSheet&&!validSheetLink(scriptSheet)))throw Error();
  if(data.checklist!==undefined){
   const saved=data.checklist;
   if(!saved||typeof saved!=='object'||Array.isArray(saved)||Object.entries(saved).some(([k,v])=>!k.startsWith('[')||typeof v!=='boolean'))throw Error();
  }
  const settings={sheet,doc,scriptSheet},preferences={lang:data.preferences.lang==='en'?'en':'ms',skyStill:data.preferences.skyStill===true};
  const changes={settings,preferences,checklist:data.checklist??checklist};
  const changed=sheet!==cfg.sheet||doc!==cfg.doc||scriptSheet!==(cfg.scriptSheet||'');
  if(changed)Object.assign(changes,{rows:[],sheetScripts:{},scriptCache:{},scriptTabs:{},sheetSync:0,scriptSheetSync:0,docSync:0});
  if(data.cache!==undefined){
   const c=data.cache;
   const source=scriptSource(scriptSheet,sheet);
   if(!validRows(c.rows)||!validScripts(c.sheetScripts)||!Number.isFinite(c.sheetSync)||!Number.isFinite(c.scriptSheetSync)||
    (c.sheetScripts.sheet&&c.sheetScripts.sheet!==source?.key&&c.sheetScripts.sheet!==source?.id))throw Error();
   if(changed||!rows.length||c.sheetSync>=get('sheetSync',0))Object.assign(changes,{rows:c.rows,sheetSync:c.sheetSync});
   const sameScriptSource=!c.sheetScripts.sheet||c.sheetScripts.sheet===source?.key;
   if(sameScriptSource&&(changed||!sheetScripts.items||c.scriptSheetSync>=get('scriptSheetSync',0)))
    Object.assign(changes,{sheetScripts:c.sheetScripts,scriptSheetSync:c.scriptSheetSync});
  }
  commit(changes);
  ++refreshId;++scriptRequest;++saveRequest;
  cfg=settings;checklist=changes.checklist;Object.assign(prefs,preferences);
  rows=changes.rows??rows;sheetScripts=changes.sheetScripts??sheetScripts;
  sheetFailed=scriptsFailed=false;host=kind=status=query='';clearHomeFilters();
  render();
  showNotice(tr('Sandaran dipulihkan.','Backup restored.'));
  refreshSources(true);
 }catch{backupResult(false);}
}
