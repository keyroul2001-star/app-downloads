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
 try{
  const raw=localStorage.getItem('om.'+k);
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
 const old=[];
 try{
  for(const [key,value] of Object.entries(values)){
   const k='om.'+key,raw=localStorage.getItem(k),next=JSON.stringify(value);
   if(raw===next)continue;
   localStorage.setItem(k,next);old.push([k,raw]);
  }
 }catch{
  for(const [k,v] of old.reverse())try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch{}
  storageWarning=true;health();
  throw Error(tr('Gagal menyimpan. Semak ruang telefon.','Save failed. Check device storage.'));
 }
}
function put(k,v){commit({[k]:v});}
function health(){
 const warnings=[];
 if(storageWarning)warnings.push(tr('Semak ruang dan data telefon. Buat sandaran sebelum memulihkan data.','Check device storage and data. Back up before restoring.'));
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
const version='1.13.2';
const webApp=document.documentElement.dataset.platform==='ios';
const googleOrigin=webApp?'https://docs.google.com':'';
const dateInMalaysia=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kuala_Lumpur'});
const today=()=>dateInMalaysia.format(new Date()),fmt=d=>new Date(d+'T12:00:00').toLocaleDateString(tr('ms-MY','en-MY'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
let cfg=get('settings',{}),rows=cfg.sheet?get('rows',[]):[];
// Only the private staff APK or staff launch link supplies the workbook.
// Persist once on sign-in so ordinary public updates can keep using it.
const staffBook=document.documentElement.dataset.teamBook||
 (webApp?new URLSearchParams(location.hash.slice(1)).get('team'):'');
const staffSetup=/^[A-Za-z0-9_-]{15,150}$/.test(staffBook||'');
function useStaffSource(){
 if(!staffSetup||cfg.sheet)return false;
 const base='https://docs.google.com/spreadsheets/d/'+staffBook+'/edit#gid=';
 const settings={...cfg,sheet:base+'277435911',scriptSheet:base+'907660229',doc:''};
 try{commit({settings,rows:[],sheetScripts:{},sheetSync:0,scriptSheetSync:0});}
 catch{return false;}
 ++refreshId;++scriptRequest;++saveRequest;
 cfg=settings;rows=[];sheetScripts={};
 return true;
}
if(webApp&&!cfg.sheet){
 const setup=new URLSearchParams(location.hash.slice(1)).get('source');
 if(setup&&/^[A-Za-z0-9_-]{15,150}$/.test(setup)){
  const settings={sheet:'https://docs.google.com/spreadsheets/d/'+setup+'/edit#gid=0'};
  try{put('settings',settings);cfg=settings;}catch{}
 }
}
try{localStorage.removeItem('om.syncConfig');}catch{storageWarning=true;}
let page='Utama',settingsGroup='',host='',kind='',status='',query='',message='',refreshId=0;
const dateFilters={Konten:'',Skrip:''};
let scriptDay=today();
const scriptDate=()=>dateFilters.Skrip||today();
function setScriptDate(date=''){
 dateFilters.Skrip=date===today()?'':date;
 scriptQuery='';scriptLimit=36;scrollPositions.Skrip=0;
}
let calendarMonth='',scriptQuery='',listDate='';
let sheetScripts=get('sheetScripts',{});
const scrollPositions={};
const pages=[['Konten','Content'],['Utama','Home'],['Skrip','Scripts']];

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

const cloud=globalThis.omTeam;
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
 if(!staff)return tr('Telefon ini sahaja','This phone only');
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
   ?tr('Buka pautan asal pasukan atau gunakan APK Staf.','Open the original team link or use the Staff APK.')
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
 if(!staff)return tr('Telefon ini sahaja','This phone only');
 if(sourceHub&&!sourceReady())return sourceLabel();
 if(!cfg.sheet)return tr('Pilih sumber konten','Choose a content source');
 if((failed||writesPaused)&&retryable)return tr('Pasukan · Mencuba semula…','Team · Reconnecting…');
 if(failed)return tr('Sync gagal · Semak sumber PLAN KONTEN','Sync failed · Check the PLAN KONTEN source');
 if(writesPaused)return tr('Tanda disimpan · Sync terhenti','Saved on this phone · Sync paused');
 if(waiting)return tr('Pasukan · Menunggu sync','Team · Pending sync');
 if(offline&&!teamReady)return tr('Menunggu sambungan pasukan…','Waiting for a team connection…');
 if(!teamReady)return tr('Menyambung ke pasukan…','Connecting to team…');
 if(offline)return tr('Pasukan · Luar talian','Team · Offline');
 if(queuedTeamMarks())return tr('Pasukan · Menunggu sync','Team · Pending sync');
 return tr('Pasukan · Bersambung','Team · Connected');
}
function renderTeamBanner(){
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
 ${failed||writesPaused?`<p class="note">${tr('Tanda kekal pada telefon. Semak internet dan pautan tab PLAN KONTEN dalam Sumber Konten.','Marks stay on this phone. Check your connection and the PLAN KONTEN link in Content Sources.')}</p>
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
  if(queuedTeamMarks()&&globalThis.confirm&&!confirm(tr('Ada tanda belum dihantar. Tanda kekal di telefon dan akan dihantar apabila akaun ini masuk semula. Log keluar?','Unsent marks will stay on this device until you sign back in. Sign out?')))return;
  out.disabled=true;
  try{await cloud.logout();}catch{out.disabled=false;showNotice(tr('Log keluar gagal.','Sign-out failed.'));}
 };
}
function sessionChanged(user){
 if(!authLoading&&(user?.uid||'')===(staff?.uid||''))return;
 const first=authLoading;
 endSources();
 ++saveRequest;
 staff=user;authLoading=false;showNotice('');
 const initialized=user&&useStaffSource();
 if(first&&!user&&staffSetup&&!cfg.sheet)go('Tetapan','team');
 else if(user&&submitting&&page==='Tetapan'&&settingsGroup==='team'){
  if(cfg.sheet)go('Utama');
  else go('Tetapan','sources');
 }else render();
 if(initialized&&!sourceHub)refreshSources(true);
}
function syncBusy(){return !!sourceHub?.saving||waiting||sending.has(activeSource);}
function renderTeamState(){
 // A disconnect should not erase URLs the user is editing in another panel.
 const body=page==='Tetapan'&&$('details[data-group="team"] .group-body');
 if(!body){render();return;}
 body.innerHTML=teamPanel();
 bindTeam();renderTeamBanner();
}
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
   if(changed&&(page==='Utama'||page==='Konten'))queueSyncRender();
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
   showNotice(tr('Tanda disimpan di telefon. Sync belum selesai.','Mark saved on this phone. Sync is pending.'));
  }
 }finally{
  sending.delete(source);
  if(activeSource===source){
   if(page==='Tetapan'&&writesPaused)renderTeamState();
   else if(page==='Utama'||page==='Konten')queueSyncRender();
   else renderTeamBanner();
  }
 }
 flushTeamQueue();
}

function platformAction(kind,label,secondary=false){
 const name='action'+(secondary?' secondary':'');
 const paths={restore:'restore-backup',backup:'export-backup',update:'install-update'};
 return webApp?`<button class="${name}" type="button" data-ios="${kind}">${label}</button>`
  :`<a class="${name}" href="/${paths[kind]}">${label}</a>`;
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
 const storage=`<p class="note">${tr('Sandaran menyimpan tetapan, salinan jadual dan skrip serta tanda pada telefon.','Backups include settings, saved schedules and scripts, and local shoot marks.')}</p>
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
 ${group('storage',tr('Data pada Telefon','On-device Data'),tr('Sandaran dan pemulihan','Backup and restore'),'storage',storage)}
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
  const draft=[$('#sheet').value,$('#doc').value];
  prefs.lang=language.value;
  try{put('preferences',visualPreferences());}catch{showNotice(tr('Tetapan sementara sahaja.','Temporary settings only.'));}
  render();
  [$('#sheet').value,$('#doc').value]=draft;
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
  catch{showNotice(tr('Tanda gagal disimpan. Semak ruang telefon.','Unable to save. Check device storage.'));return;}
  markFeedback(item,done,!teamReady||offline||writesPaused
   ?tr('Disimpan pada telefon · menunggu sync pasukan','Saved on this phone · awaiting team sync')
   :done?tr('Ditanda siap','Marked as shot'):tr('Tanda siap dibatalkan','Marked as not shot'));
  flushTeamQueue();
  return;
 }
 const next={...checklist};
 if(done===item.original)delete next[key];
 else next[key]=done;
 try{put('checklist',next);}
 catch{showNotice(tr('Tanda gagal disimpan. Semak ruang telefon.','Unable to save. Check device storage.'));return;}
 checklist=next;
 markFeedback(item,done,done?tr('Ditanda siap pada telefon ini','Marked as shot on this device'):tr('Tanda siap dibatalkan pada telefon ini','Mark removed on this device'));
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
 if(!source)return false;
 try{
  const next=await readScripts(source);
  if(ticket!==scriptRequest||source.key!==scriptSource()?.key)return false;
  const changed=JSON.stringify(sheetScripts)!==JSON.stringify(next);
  commit({sheetScripts:next,scriptSheetSync:Date.now()});
  sheetScripts=next;scriptsFailed=false;health();if(changed)refreshOpeningLine();
  return changed?'changed':'same';
 }catch(error){
  if(ticket!==scriptRequest||source.key!==scriptSource()?.key)return false;
  scriptsFailed=true;health();throw error;
 }
}
let readerRequest=0;
async function openSheetScript(row){
 const id=row[4],source=scriptSource()?.key,ticket=++readerRequest;
 if(!id||!source)return;
 if(sheetScripts.sheet!==source||!sheetScripts.items?.[id]){
  try{await loadSheetScripts();}
  catch(error){
   if(ticket===readerRequest)showNotice(error.message);
   return;
  }
 }
 if(ticket!==readerRequest||scriptSource()?.key!==source)return;
 const item=sheetScripts.sheet===source&&sheetScripts.items?.[id];
 if(!item?.body?.trim()){showNotice(tr('Skrip untuk konten ini belum tersedia.','The script for this content is not ready.'));return;}
 showReader({title:item.title||row[2],date:row[0],text:item.body,note:item.note});
}

// Transient UI only. Neither backups nor sync events can select a shot for the user.
let previewKey=null;
let homeStatus=null,homeHost='',homeKind='',homeDay='';
const foldedHosts=new Set();
let cardMotion=null;
let undoMark=null;

function clearHomeFilters(){
 homeStatus=null;
 homeHost=homeKind='';
 foldedHosts.clear();
 previewKey=null;
}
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
function scriptControl({key,row},full=false){
 const label=full?tr('Skrip penuh','Full script'):tr('Skrip','Script');
 const attrs=`class="script-link${full?' full':''}" aria-label="${esc(tr('Buka skrip','Open script')+' · '+rowTitle(row))}"`;
 const inner=(full?icon('script'):faceIcon('paper'))+`<span>${label}</span>`;
 if(row[4])return `<button type="button" ${attrs} data-sheet-script="${esc(key)}">${inner}</button>`;
 if(row[5])return `<a ${attrs} href="${esc(row[5])}">${inner}</a>`;
 if(cfg.doc)return `<button type="button" ${attrs} data-script="${esc(key)}">${inner}</button>`;
 return full?'<span></span>':'<span class="no-script"></span>';
}
function openingLine(row){
 const source=scriptSource()?.key;
 const id=row[4];
 if(id&&source&&sheetScripts.sheet===source&&Object.prototype.hasOwnProperty.call(sheetScripts.items||{},id)){
  // Only use this Content ID's first non-empty line, never a different shot with the same title.
  const body=sheetScripts.items[id].body.trim().replace(/^(?:\*{0,2})(?:hook|ayat pembuka|pembuka|opening)(?:\*{0,2})(?=\s|:|[-–—]|$)\s*[:–—-]?\s*\**\s*/i,'');
  const line=body.split(/\r?\n/,1)[0].trim();
  if(line)return line.length>120?line.slice(0,117)+'…':line;
 }
 if(!id&&row[5])return tr('Buka pautan untuk membaca skrip.','Open the link to read the script.');
 return tr('Skrip belum tersedia.','Script not available yet.');
}
function compactFace(item,grouped){
 const {row,key,state,queued}=item;
 const done=state==='done';
 const extra=!grouped&&row[3]?`<span class="meta owner-line">${hostFaces(row[3])}<span>${esc(row[3])}</span></span>`:'';
 const stateLine=(!row[4]||queued||done||!grouped)?`<span class="card-state ${done?'done':''}">${markLabel(item)}</span>`:'';
 return `<div class="compact face">
  <button type="button" class="item-title" data-detail="${esc(key)}" aria-expanded="false">
   <b>${esc(rowTitle(row))}</b>${extra}${stateLine}</button>
  ${scriptControl(item)}
  <button type="button" class="shoot-status ${done?'is-shot':''}" data-shoot="${esc(key)}" aria-pressed="${done}" aria-label="${esc(markLabel(item)+' · '+rowTitle(row))}">
   ${faceIcon(done?'tick':'box')}</button>
 </div>`;
}
function previewFace(item){
 const {row,key,state}=item,done=state==='done';
 const mark=done?tr('Batal siap','Undo shot'):tr('Tanda siap','Mark as shot');
 const meta=page==='Konten'&&row[3]?`<span class="shot-owner owner-line layer">${hostFaces(row[3])}<span>${esc(row[3])}</span></span>`:'';
 return `<div class="peek face">
  <button class="shot-copy" type="button" aria-expanded="true" data-detail="${esc(key)}">
   <b class="shot-title layer">${esc(rowTitle(row))}</b>${meta}
   <img class="shot-camera layer" src="om-studio.webp" decoding="async" alt="" width="576" height="384" draggable="false">
   <span class="shot-prompt layer">${tr('Ayat pembuka','Opening line')}</span>
   <span class="shot-line layer" aria-live="polite">${esc(openingLine(row))}</span>
  </button>
  <div class="shot-actions">${scriptControl(item,true)}
   <button type="button" data-shoot="${esc(key)}" class="mark-action${done?' undo':''}" aria-pressed="${done}">${icon('check')}<span>${mark}</span></button>
  </div>
 </div>`;
}
function cards(items,grouped=false){
 if(!items.length)return '';
 return `<div class="card-list">${items.map(item=>{
  const selected=previewKey===item.key;
  return `<div class="card${selected?' expanded':''}" data-card="${esc(item.key)}" data-grouped="${grouped}">${selected?previewFace(item):compactFace(item,grouped)}</div>`;
 }).join('')}</div>`;
}

// A switch is one layout change. Measure nearby rows together, install the
// final faces, then move the rows from their previous *visual* positions.
// No per-frame style writes or height animation, even on an interrupted tap.
function motionPositions(changes){
 const positions=new Map(),limit=globalThis.innerHeight+260;
 const remember=node=>{
  if(!positions.has(node))positions.set(node,node.getBoundingClientRect().top);
  return positions.get(node);
 };
 for(const {node} of changes){
  remember(node);
  let cursor=node;
  for(let i=0;i<24;i++){
   while(cursor&&!cursor.nextElementSibling&&cursor.id!=='app')cursor=cursor.parentElement;
   if(!cursor||cursor.id==='app')break;
   cursor=cursor.nextElementSibling;
   while(cursor.firstElementChild&&cursor.matches('.card-list,.host-group,.date-group'))cursor=cursor.firstElementChild;
   if(remember(cursor)>limit)break;
  }
 }
 // Keep the motion of siblings above a second tap continuous too.
 for(const node of cardMotion?.shifted||[])if(node.isConnected)remember(node);
 return positions;
}
function finishCards(batch=cardMotion){
 if(!batch||batch!==cardMotion)return;
 cardMotion=null;
 clearTimeout(batch.timer);
 for(const effect of batch.effects)effect.cancel();
 for(const {leaving,arriving} of batch.changes){
  leaving.remove();
  arriving.classList.remove('arriving');
 }
 if(batch.refreshLine)refreshOpeningLine();
 schedulePendingRender();
}
function revealCard(node,smooth){
 if(!node?.isConnected||!node.closest('#app'))return;
 const rect=node.getBoundingClientRect(),top=$('.masthead').getBoundingClientRect().bottom+8;
 const bottom=$('nav').getBoundingClientRect().top-12;
 const delta=rect.top<top?rect.top-top:Math.max(0,Math.min(rect.bottom-bottom,rect.top-top));
 if(Math.abs(delta)>1)
  globalThis.scrollBy?.({top:delta,behavior:smooth?'smooth':'instant'});
}
function visualPose(face){
 const style=getComputedStyle(face);
 return {transform:style.transform,opacity:Number(style.opacity)};
}
function changeFaces(changes,keyboard){
 if(!changes.length)return;
 const opening=changes.find(c=>c.opening);
 const motion=!reduced()&&changes.every(c=>typeof c.node.animate==='function');
 const before=motion&&motionPositions(changes);
 if(motion)for(const c of changes){
  c.start=c.node.getBoundingClientRect().height;
  // When reversing, resume both faces where the previous tap left them.
  const running=cardMotion?.changes.find(prev=>prev.node===c.node);
  if(running){
   c.outgoing=visualPose(running.arriving);
   c.incoming=visualPose(running.leaving);
  }
 }
 finishCards();
 for(const c of changes){
  const {node,item,opening:expand}=c;
  const old=c.leaving=node.firstElementChild;
  c.focus=keyboard&&(expand||!opening)||old.contains(document.activeElement)&&document.activeElement?.matches?.(':focus-visible');
  node.insertAdjacentHTML('beforeend',expand?previewFace(item):compactFace(item,node.dataset.grouped==='true'));
  c.arriving=node.lastElementChild;
  node.classList.toggle('expanded',expand);
  old.inert=true;
  if(motion)old.classList.add('leaving');
  else old.remove();
 }
 for(const c of changes){
  if(c.focus)c.arriving.querySelector('[data-detail]').focus({preventScroll:true});
  c.leaving.setAttribute('aria-hidden','true');
 }
 if(!motion){revealCard(opening?.node,false);return;}
 const moves=[];
 for(const [node,start] of before){
  const rect=node.getBoundingClientRect(),delta=start-rect.top;
  if(Math.abs(delta)>.5&&Math.max(start,rect.top)+rect.height>=-50)moves.push([node,delta]);
 }
 for(const c of changes)c.end=c.arriving.getBoundingClientRect().height;
 revealCard(opening?.node,true);
 const duration=opening?300:210,easing='cubic-bezier(.22,.72,.24,1)';
 const batch=cardMotion={changes,effects:[],shifted:moves.map(([node])=>node)};
 function play(node,from,to,ms,delay=0){
  const animation=node.animate([from,to],{duration:ms,easing,delay,fill:'both'});
  batch.effects.push(animation);
  return animation;
 }
 const straight='perspective(720px) translateZ(0) rotateX(0deg) scaleY(1)';
 let last;
 for(const {arriving,leaving,opening:expand,start,end,incoming,outgoing} of changes){
  const ratio=Math.max(.12,Math.min(1,expand?start/end:end/start))||1;
  arriving.classList.add('arriving');
  const from='perspective(720px) translateZ(-15px) rotateX(-7deg) scaleY('+(expand?ratio:.94)+')';
  const to='perspective(720px) translateZ(-12px) rotateX(6deg) scaleY('+(expand ? .9 : ratio)+')';
  play(leaving,outgoing||{transform:straight,opacity:1},{transform:to,opacity:0},expand?110:duration);
  const delay=expand||incoming?0:55;
  const show=play(arriving,incoming||{transform:from,opacity:0},{transform:straight,opacity:1},duration-delay,delay);
  if(expand||!opening)last=show;
 }
 for(const [node,delta] of moves){
  play(node,{transform:'translate3d(0,'+delta+'px,0)'},{transform:'translate3d(0,0,0)'},duration);
 }
 const settle=()=>finishCards(batch);
 last.onfinish=settle;
 last.oncancel=settle;
 // Some WebViews suspend the animation timeline when the app loses focus.
 batch.timer=setTimeout(settle,duration+120);
}
function setPreview(node,keyboard){
 const next=node&&itemFor(node.dataset.card);
 if(node&&!next)return;
 const changes=[];
 if(previewKey!==null){
  const current=$('#app .card.expanded'),item=itemFor(previewKey);
  if(current&&!item){
   // The last sync removed the visible row before its deferred repaint.
   ++readerRequest;
   previewKey=next?.key??null;
   render();
   return;
  }
  if(current?.dataset?.card===previewKey&&item)changes.push({node:current,item,opening:false});
 }
 if(next)changes.push({node,item:next,opening:true});
 ++readerRequest;
 previewKey=next?.key??null;
 changeFaces(changes,keyboard);
}
function hidePreview(restoreFocus=false){
 if(previewKey===null)return false;
 setPreview(null,restoreFocus);
 return true;
}
function togglePreview(node,keyboard){
 if(node)setPreview(previewKey===node.dataset.card?null:node,keyboard);
}
function refreshOpeningLine(){
 if(cardMotion){cardMotion.refreshLine=true;return;}
 if(previewKey===null)return;
 const card=$('#app .card.expanded'),line=card?.querySelector?.('.shot-line');
 const item=line&&itemFor(previewKey);
 if(item&&card.dataset.card===item.key)line.textContent=openingLine(item.row);
}
function markFeedback(item,done,text){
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

function empty(text,source=''){
 return `<div class="empty">${icon(source==='doc'?'script':'content')}<p>${text}</p>${source?`<button class="action" data-page="Tetapan" data-open="sources" data-source="${source}">${source==='doc'?tr('Sambung Google Docs','Connect Google Docs'):tr('Sambung Google Sheets','Connect Google Sheets')}</button>`:''}</div>`;
}
function schedule(items){
 const pending=items.filter(i=>i.state!=='done');
 const completed=items.filter(i=>i.state==='done');
 return cards([...pending,...completed]);
}
function refreshControl(type,heading=''){
 const stamp=get(type==='scripts'?'scriptSheetSync':type+'Sync',0);
 return `<div class="sync-bar"><div class="sync-meta">${heading}<span>${stamp?`${tr('Sync terakhir','Last synced')} · ${new Date(stamp).toLocaleString(tr('ms-MY','en-MY'),{hour:'numeric',minute:'2-digit',day:'numeric',month:'short',timeZone:'Asia/Kuala_Lumpur'})}`:''}</span></div>
 <button data-refresh="${type}">${tr('Segar semula','Refresh')}</button></div>`;
}
function upcomingLimit(date){
 const end=new Date(date+'T00:00:00Z');
 end.setUTCDate(end.getUTCDate()+7);
 return end.toISOString().slice(0,10);
}
function monthDate(month,day=1){
 return new Date(month+'-01T00:00:00Z').setUTCDate(day);
}
function moveCalendarMonth(offset){
 const date=new Date(monthDate(calendarMonth));
 date.setUTCMonth(date.getUTCMonth()+offset);
 calendarMonth=date.toISOString().slice(0,7);
 renderCalendar();
}

function renderCalendar(){
 const now=today(),selected=page==='Skrip'?scriptDate():dateFilters[page]||now;
 const monthStart=new Date(monthDate(calendarMonth));
 const intl=new Intl.DateTimeFormat(tr('ms-MY','en-MY'),{month:'long',year:'numeric',timeZone:'UTC'});
 const week=new Intl.DateTimeFormat(tr('ms-MY','en-MY'),{weekday:'short',timeZone:'UTC'});
 const weekdays=Array.from({length:7},(_,i)=>`<span aria-hidden="true">${week.format(Date.UTC(2024,0,i+1))}</span>`);
 const blanks=Array.from({length:(monthStart.getUTCDay()+6)%7},()=>'<span></span>');
 const end=new Date(monthStart);
 end.setUTCMonth(end.getUTCMonth()+1,0);
 const activeDays=new Set(page==='Skrip'?availableScripts().map(entry=>entry.date):rows.map(row=>row[0]));
 const days=Array.from({length:end.getUTCDate()},(_,i)=>{
  const date=calendarMonth+'-'+String(i+1).padStart(2,'0');
  const hasContent=activeDays.has(date);
  const description=fmt(date)+(hasContent?' · '+(page==='Skrip'?tr('Ada skrip','Has scripts'):tr('Ada konten','Has content')):'');
  return `<button type="button" data-day="${date}" aria-label="${esc(description)}" aria-pressed="${date===selected}" class="${hasContent?'has-content':''}">${i+1}</button>`;
 });
 $('#calendar-title').textContent=tr('Pilih tarikh','Choose a date');
 $('#calendar').innerHTML=`<div class="calendar-header">
 <button data-month="-1" aria-label="${tr('Bulan sebelumnya','Previous month')}">‹</button>
 <strong aria-live="polite">${intl.format(monthStart)}</strong>
 <button data-month="1" aria-label="${tr('Bulan seterusnya','Next month')}">›</button>
 </div><div class="calendar-grid">${[...weekdays,...blanks,...days].join('')}</div>
 <div class="calendar-actions"><button class="action" data-day="${now}">${tr('Hari ini','Today')}</button>
 ${page==='Konten'?'<button data-day="">'+tr('Paparan asal','Default view')+'</button>':''}</div>`;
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
function pageHeading(title,date,calendarOnly=false){
 const label=tr('Pilih tarikh','Choose a date');
 return `<div class="screen-heading"><h1>${title}</h1>
 <button id="header-calendar" type="button" class="date-picker" data-calendar aria-label="${esc(label+' · '+fmt(date))}" aria-haspopup="dialog">${faceIcon('calendar')}${calendarOnly?'':shortDate(date)}</button></div>`;
}
function selectDate(date){
 previewKey=null;
 const dialog=$('#calendar-dialog');
 if(dialog.open)dialog.close();
 if(page==='Utama'){go('Konten','',0,date);return;}
 if(page==='Skrip')setScriptDate(date);else dateFilters[page]=date;
 render();
 $('[data-calendar]')?.focus();
 if(page==='Skrip')globalThis.scrollTo?.(0,0);
}
function weekStrip(date){
 const anchor=Date.parse(date+'T00:00:00Z');
 return `<div class="week-strip" aria-label="${tr('Tarikh mengikut minggu','Dates this week')}">${Array.from({length:7},(_,index)=>{
  const day=new Date(anchor+(index-3)*86400000);
  const key=day.toISOString().slice(0,10);
  const label=day.toLocaleDateString(tr('ms-MY','en-MY'),{weekday:'short',timeZone:'UTC'});
  return `<button type="button" data-view-date="${key}" aria-label="${esc(fmt(key))}" ${key===date?'aria-current="date"':''}><span>${label}</span><b>${day.getUTCDate()}</b></button>`;
 }).join('')}</div>`;
}
function homeOptions(daily){
 const select=(id,label,column,value)=>{
  const choices=[...new Set(daily.map(item=>item.row[column]).filter(Boolean))];
  return `<label for="${id}">${label}</label><select id="${id}">
   <option value="">${tr('Semua','All')}</option>${choices.map(v=>
    `<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
 };
 $('#filter-title').textContent=tr('Tapis rakaman hari ini','Filter today’s shoots');
 const form=$('#content-filters');
 form.innerHTML=select('home-host',tr('Host','Host'),3,homeHost)+select('home-kind',tr('Jenis','Type'),1,homeKind)
  +`<button type="submit" class="action">${tr('Guna penapis','Apply filters')}</button>
    <button type="button" data-clear-home class="action secondary">${tr('Kosongkan penapis','Clear filters')}</button>`;
 form.onsubmit=e=>{
  e.preventDefault();
  homeHost=$('#home-host').value;
  homeKind=$('#home-kind').value;
  foldedHosts.clear();previewKey=null;
  $('#filter-dialog').close();
  render();
 };
}
function shotCount(n){
 return tr(n+' video',n+' '+(n===1?'video':'videos'));
}
function hostGroup(name,items){
 const visible=!foldedHosts.has(name);
 const fallback=tr('Tiada host','Unassigned');
 const title=name||fallback;
 const initial=Array.from(title.trim())[0]?.toUpperCase()||'–';
 return `<section class="host-group">
  <button type="button" data-host-group="${esc(name)}" class="host-heading" aria-expanded="${visible}">
   ${hostFaces(name)||`<span class="initial" aria-hidden="true">${esc(initial)}</span>`}
   <span class="host-details"><b>${esc(title)}</b><small>${shotCount(items.length)}</small></span>${icon('chevron')}</button>
  ${visible?cards(items,true):''}</section>`;
}
function renderHome(container,daily,date){
 if(homeDay!==date){clearHomeFilters();homeDay=date;}
 const done=daily.filter(item=>item.state==='done').length,left=daily.length-done;
 const pct=daily.length?Math.round(done*100/daily.length):0;
 const title=daily.length?(left?tr('Baki '+left+' video',left+(left===1?' video left':' videos left')):tr('Semua siap','All done')):tr('Tiada video','No videos');
 const subtitle=daily.length?tr(done+' daripada '+daily.length+' siap',done+' of '+daily.length+' shot'):tr('Jadual hari ini','Today’s schedule');
 const progress=`<div class="shoot-progress"><h2>${title}</h2><p>${subtitle}</p>
 <div class="progress-reading" role="progressbar" aria-label="${tr('Kemajuan shoot','Shooting progress')}" aria-valuenow="${pct}">
  <span class="meter"><span style="transform:scaleX(${pct/100})"></span></span><strong>${pct}%</strong>
 </div></div>`;
 const banner=`<section class="home-card">
 <div class="hero-clouds" aria-hidden="true" style="--drift-phase:-${Math.round((document.timeline?.currentTime||0)%96000)}ms"><i></i><i></i><i></i></div>
 ${islandArt('home')}
 ${progress}</section>`;
 let listing='';
 if(daily.length){
  const matching=daily.filter(({row})=>(!homeHost||row[3]===homeHost)&&(!homeKind||row[1]===homeKind));
  const finished=matching.filter(i=>i.state==='done').length;
  const selected=homeStatus??(matching.length>finished?'pending':'done');
  const filters=[['pending',tr('Belum','To shoot'),matching.length-finished],['done',tr('Siap','Shot'),finished],['all',tr('Semua','All'),matching.length]];
  const shown=matching.filter(i=>selected==='all'||i.state===selected);
  const groups=new Map();
  for(const item of shown){
   const name=item.row[3].trim();
   if(!groups.has(name))groups.set(name,[]);
   groups.get(name).push(item);
  }
  const narrowed=!!(homeHost||homeKind);
  const tabs=filters.map(([key,label,n])=>`<button type="button" data-home-status="${key}" aria-pressed="${key===selected}">${label} (${n})</button>`).join('');
  const groupList=[...groups].map(([name,items])=>hostGroup(name,items)).join('');
  listing=`<section class="home-sheet">
   <div class="home-tabs" role="group" aria-label="${tr('Status shoot','Shooting status')}">${tabs}
   <button type="button" class="filter-gear" data-open-panel="filter-dialog" aria-label="${tr('Tapis konten','Filter content')}" aria-haspopup="dialog">${faceIcon('filter')}</button></div>
   ${narrowed?`<button class="filter-summary" data-clear-home>${esc([homeHost,homeKind].filter(Boolean).join(' · '))} · ${tr('Kosongkan','Clear')}</button>`:''}
   ${groupList||empty(!matching.length?tr('Tiada konten sepadan.','No matching videos.'):selected==='pending'?tr('Semua video sudah dirakam.','All videos have been filmed.'):tr('Belum ada video yang siap.','No videos completed yet.'))}
  </section>`;
  if(previewKey!==null&&!shown.some(i=>i.key===previewKey))previewKey=null;
 }else{
  previewKey=null;
  const loading=cfg.sheet&&!rows.length&&!sheetFailed&&!get('sheetSync',0);
  listing=empty(loading?tr('Memuatkan jadual…','Loading schedule…'):cfg.sheet?tr('Tiada konten hari ini.','No content today.'):tr('Sambungkan sumber jadual.','Connect your schedule source.'),cfg.sheet?'':'sheet');
 }
 const weekId=date+'-'+(prefs.lang==='en'?'en':'ms');
 const week=()=>'<section class="week-panel" data-week="'+weekId+'">'+pageHeading(shortDate(date,true),date,true)+weekStrip(date)+'</section>';
 const content=listing+(cfg.sheet?refreshControl('sheet'):'');
 const hero=container.querySelector?.(':scope > .home-card');
 if(hero){
  // Keep the original video and cloud nodes playing through a live staff update.
  const strip=hero.previousElementSibling;
  if(strip.dataset.week!==weekId)strip.outerHTML=week();
  const meter=hero.querySelector('.progress-reading');
  hero.querySelector('h2').textContent=title;
  hero.querySelector('p').textContent=subtitle;
  meter.setAttribute('aria-label',tr('Kemajuan shoot','Shooting progress'));
  meter.setAttribute('aria-valuenow',String(pct));
  meter.querySelector('.meter span').style.transform='scaleX('+(pct/100)+')';
  meter.querySelector('strong').textContent=pct+'%';
  while(hero.nextSibling)hero.nextSibling.remove();
  hero.insertAdjacentHTML('afterend',content);
 }else container.innerHTML=week()+banner+content;
}

function renderContent(container){
 const date=dateFilters.Konten||listDate;
 const heading=pageHeading(tr('Konten','Content'),date);
 const art=islandArt('end');
 if(!cfg.sheet){
  container.innerHTML=heading+empty(tr('Sumber jadual belum disediakan.','The schedule source has not been set.'),'sheet')+art;
  return;
 }
 const searchLabel=tr('Cari konten','Search content');
 container.innerHTML=heading+`<div class="list-tools">
 <div class="search-row"><form id="find-content" class="search" role="search">${icon('search')}
 <input type="search" id="query" value="${esc(query)}" aria-label="${searchLabel}" placeholder="${searchLabel}"></form>
 <button type="button" id="open-filters" class="icon-button" data-open-panel="filter-dialog" aria-label="${tr('Tapis konten','Filter content')}" aria-haspopup="dialog">${faceIcon('filter')}</button></div>
 <div id="status-filters" class="status-filters" role="group" aria-label="${tr('Status shoot','Shooting status')}"></div></div>
 <div id="content-list"></div>${art}`;
 const select=(id,label,values,value)=>`<label for="${id}">${label}</label><select id="${id}">
 <option value="">${tr('Semua','All')}</option>${values.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
 $('#filter-title').textContent=tr('Tapis konten','Filter content');
 const {hosts,kinds}=scheduleIndex();
 $('#content-filters').innerHTML=select('host',tr('Host','Host'),hosts,host)
  +select('kind',tr('Jenis','Type'),kinds,kind)
  +`<button type="submit" class="action">${tr('Guna penapis','Apply filters')}</button>`;
 $('#content-filters').onsubmit=e=>{
  e.preventDefault();
  previewKey=null;host=$('#host').value;kind=$('#kind').value;
  $('#filter-dialog').close();
  drawContent();
 };
 const input=$('#query');
 let scheduled=false;
 input.oninput=()=>{
  previewKey=null;query=input.value;
  if(scheduled)return;
  scheduled=true;
  (globalThis.requestAnimationFrame||setTimeout)(()=>{
   scheduled=false;
   if(page==='Konten'&&input.isConnected)drawContent();
  });
 };
 $('#find-content').onsubmit=e=>{e.preventDefault();query=input.value.trim();drawContent();};
 drawContent();
}
function drawContent(){
 finishCards();
 const selected=dateFilters.Konten,limit=upcomingLimit(listDate),term=query.trim().toLowerCase();
 const team=teamSource(),visible=[];
 let later='';
 // Ignore archived days before matching text or resolving team status.
 for(const [day,refs] of scheduleIndex().byDay){
  if(selected?day!==selected:day<listDate)continue;
  if(later&&day>=later)continue;
  for(const ref of refs){
   const row=ref.row;
   if(host&&row[3]!==host||kind&&row[1]!==kind||term&&!row.slice(1,5).join(' ').toLowerCase().includes(term))continue;
   if(!selected&&day>limit){later=day;break;}
   visible.push(resolveItem(ref,team));
  }
 }
 const done=visible.filter(item=>item.state==='done').length;
 const options=[['',tr('Semua','All'),visible.length],['pending',tr('Belum shoot','To shoot'),visible.length-done],['done',tr('Siap shoot','Shot'),done]];
 $('#status-filters').innerHTML=options.map(([value,label,count])=>`<button type="button" data-status="${value}" aria-pressed="${status===value}">${label} ${count}</button>`).join('');
 const byDate=new Map();
 for(const item of visible){
  if(status&&item.state!==status)continue;
  const day=item.row[0];
  if(!byDate.has(day))byDate.set(day,[]);
  byDate.get(day).push(item);
 }
 const dates=[...byDate.keys()].sort();
 const list=dates.map((date,index)=>{
  const heading=`<h3><time datetime="${date}">${fmt(date)}</time></h3>`;
  return `<section class="date-group">${index===0?`<div class="content-date-row">${refreshControl('sheet',heading)}</div>`:heading}${schedule(byDate.get(date))}</section>`;
 }).join('');
 if(previewKey!==null&&!visible.some(i=>i.key===previewKey&&(!status||i.state===status)))previewKey=null;
 $('#content-list').innerHTML=(list||refreshControl('sheet')+empty(tr('Tiada konten untuk pilihan ini.','No content matches this selection.')))
  +(later?`<button type="button" class="date-picker more-dates" data-calendar data-calendar-month="${later.slice(0,7)}" aria-haspopup="dialog">${icon('calendar')}${tr('Lihat tarikh seterusnya','See later dates')}</button>`:'');
}
// Cloud callbacks can arrive in bursts (optimistic write, snapshot, ack).
// Apply the data immediately, but let the current gesture finish before paint.
let renderPending=false,renderFrame=0;
function duringMotion(){
 return cardMotion||slide||drag;
}
function queueSyncRender(){
 renderPending=true;
 schedulePendingRender();
}
function schedulePendingRender(){
 if(!renderPending||renderFrame||duringMotion())return;
 if(!globalThis.requestAnimationFrame){render();return;}
 renderFrame=requestAnimationFrame(()=>{
  renderFrame=0;
  if(renderPending&&!duringMotion())render();
 });
}
function render(){
 renderPending=false;
 finishCards();
 scriptObserver?.disconnect();
 health();
 connectTeam();
 renderTeamBanner();
 const lang=prefs.lang||'ms',settings=page==='Tetapan',active=settings?previousPage:page;
 document.documentElement.lang=lang;
 document.documentElement.dataset.theme='one-mart';
 sceneMode();
 document.querySelectorAll?.('.dismiss button').forEach(btn=>btn.setAttribute('aria-label',tr('Tutup','Close')));
 const gear=$('#settings-button');
 if(!gear.firstElementChild)gear.innerHTML=faceIcon('settings');
 gear.setAttribute('aria-label',tr('Tetapan','Settings'));
 gear.setAttribute('aria-expanded',settings);
 const dock=$('nav');
 dock.ariaLabel=tr('Menu utama','Main menu');
 if(!dock.dataset||dock.dataset.state!==active+lang){
  dock.innerHTML=pages.map(([ms,en])=>`<button type="button" class="${active===ms?'on ':''}${ms==='Utama'?'home-tab':''}" data-page="${ms}" ${active===ms?'aria-current="page"':''}><span class="tab-icon">${faceIcon(ms==='Utama'?'home':ms==='Konten'?'video':'script')}</span><span>${tr(ms,en)}</span></button>`).join('');
  if(dock.dataset)dock.dataset.state=active+lang;
 }
 if(settings){
  $('#settings-dialog').setAttribute('aria-label',tr('Tetapan','Settings'));
  renderSettings($('#settings-content'));
  openPanel('settings-dialog');
  return;
 }
 const container=$('#app');
 listDate=today();
 if(page==='Skrip'){renderScripts(container);return;}
 if(page==='Utama'){renderHome(container,makeItems(listDate),listDate);return;}
 renderContent(container);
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
 if(!cfg.scriptSheet&&!cfg.sheet)return scriptSections();
 const source=scriptSource();
 if(!source||sheetScripts.sheet!==source.key)return [];
 return rows.flatMap(row=>{
  const item=row[4]&&sheetScripts.items?.[row[4]];
  return item?[{title:item.title||row[2],date:row[0],text:item.body,note:item.note,id:row[4],host:row[3]}]:[];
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
function scriptEmpty(date,entries,term){
 const next=!term&&entries.map(entry=>entry.date).filter(day=>day>date).sort()[0];
 const title=term?tr('Tiada skrip sepadan','No matching scripts'):tr('Tiada skrip pada ','No scripts on ')+shortDate(date);
 return `<div class="empty empty-illustrated">
 ${islandArt('scripts')}
 <h2>${title}</h2>
 ${next?`<p>${tr('Skrip seterusnya pada ','Next scripts on ')}${shortDate(next,true)}.</p>`:''}
 ${next?`<button class="action" type="button" data-script-date="${next}">${tr('Lihat','View')} ${shortDate(next)}</button>`:''}
 </div>`;
}
let scriptObserver=null,scriptLimit=36;
function displayScripts(box){
 scriptObserver?.disconnect();
 const date=scriptDate(),term=scriptQuery.trim().toLowerCase(),entries=availableScripts();
 const matches=entries.filter(entry=>entry.date===date&&(!term||
  [entry.title,entry.text,entry.note,entry.id].some(value=>String(value||'').toLowerCase().includes(term))));
 const card=(entry,index)=>`<button class="script-entry" type="button" data-reader-index="${index}" aria-haspopup="dialog">${hostFaces(entry.host)||icon('script')}<strong>${esc(entry.title)}</strong></button>`;
 box.innerHTML=matches.slice(0,scriptLimit).map(card).join('')||scriptEmpty(date,entries,term);
 const studio=$('#script-art');
 if(studio)studio.hidden=!matches.length||matches.length>4;
 box.onclick=event=>{
  const button=event.target.closest('[data-reader-index]');
  if(button){
   const entry=matches[Number(button.dataset.readerIndex)];
   if(entry)showReader(entry);
  }
 };
 if(matches.length<=scriptLimit)return;
 const more=document.createElement('button');
 more.className='action secondary';more.textContent=tr('Lagi skrip','More scripts');
 box.append(more);
 const extend=()=>{
  if(!more.isConnected||page!=='Skrip'||box!==$('#scripts'))return;
  more.insertAdjacentHTML('beforebegin',matches.slice(scriptLimit,scriptLimit+36)
   .map((entry,index)=>card(entry,scriptLimit+index)).join(''));
  scriptLimit+=36;
  if(matches.length<=scriptLimit){scriptObserver?.disconnect();more.remove();}
 };
 more.onclick=extend;
 if('IntersectionObserver' in globalThis){
  scriptObserver=new IntersectionObserver(list=>{if(list.some(entry=>entry.isIntersecting))extend();},{rootMargin:'300px'});
  scriptObserver.observe(more);
 }
}
function renderScripts(container){
 scriptDay=today();
 const date=scriptDate();
 const heading=pageHeading(tr('Skrip','Scripts'),date);
 const usingSheet=Boolean(cfg.scriptSheet||cfg.sheet);
 const doc=cfg.doc?.match(/document\/d\/([\w-]+)/);
 if(!usingSheet&&!cfg.doc){
  container.innerHTML=heading+empty(tr('Sumber skrip belum disediakan.','The script source has not been set.'),'doc');
  return;
 }
 const label=tr('Cari skrip','Search scripts');
 const saved=get('scriptTabs',{});
 const imported=doc&&saved.document===doc[1]&&saved.tabs?.length;
 const source=usingSheet?refreshControl('scripts'):`<p class="script-source"><a href="${esc(cfg.doc)}">${doc?'Google Docs':'Google Drive'}</a></p>${doc&&!imported?refreshControl('doc'):''}`;
 container.innerHTML=heading+`<div class="search script-search">${icon('search')}<input id="script-search" type="search" value="${esc(scriptQuery)}" aria-label="${label}" placeholder="${label}"></div>
 <div id="scripts"></div><div class="script-tools">${source}</div>
 <img hidden id="script-art" alt="" width="576" height="384" src="om-studio.webp" decoding="async" draggable="false">`;
 const box=$('#scripts'),input=$('#script-search');
 let scheduled=false;
 input.oninput=()=>{
  scriptQuery=input.value;
  scriptLimit=36;
  if(scheduled)return;
  scheduled=true;
  (globalThis.requestAnimationFrame||setTimeout)(()=>{
   scheduled=false;
   if(box.isConnected&&page==='Skrip')displayScripts(box);
  });
 };
 displayScripts(box);
 if(!usingSheet&&doc&&!imported)showScripts(doc[1]);
}

const tabOrder=()=>pages.map(([id])=>id);
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let slide=null,ghost=null,drag=null,suppressUntil=0,previousPage='Utama',slideTimer;
function stopSlide(){
 const previous=slide;
 slide=null;
 if(slideTimer){clearTimeout(slideTimer);slideTimer=0;}
 previous?.cancel();
 ghost?.remove();ghost=null;
 schedulePendingRender();
}
function trackSlide(effect,duration){
 slide=effect;
 const settle=()=>{if(slide===effect)stopSlide();};
 effect.onfinish=settle;
 effect.oncancel=settle;
 slideTimer=setTimeout(settle,duration+120);
}
function go(target,open='',offset=0,requestedDate=''){
 const main=$('#app'),from=page,order=tabOrder();
 if(target!==from||requestedDate){previewKey=null;finishCards();}
 ++readerRequest;
 if(target==='Tetapan'){
  stopSlide();
  if(from!=='Tetapan')previousPage=from;
  settingsGroup=open;
  page=target;
  render();
  return;
 }
 if(from==='Tetapan'&&$('#settings-dialog').open){
  page=target;
  $('#settings-dialog').close();
 }
 if(target==='Skrip'&&(target!==from||requestedDate))setScriptDate(requestedDate);
 if(target==='Konten'&&requestedDate)dateFilters.Konten=requestedDate;
 if(target===from&&!requestedDate){
  if(main.style)main.style.transform='';
  globalThis.scrollTo?.({top:0,behavior:reduced()?'instant':'smooth'});
  return;
 }
 stopSlide();
 const direction=Math.sign(order.indexOf(target)-order.indexOf(from));
 const motion=from!=='Tetapan'&&direction!==0&&main.animate&&!reduced();
 const timing={duration:offset?218:276,easing:'cubic-bezier(.22,.72,.2,1)'};
 if(from!=='Tetapan')scrollPositions[from]=globalThis.scrollY||0;
 let width=0;
 if(motion){
  const rect=main.getBoundingClientRect();
  width=rect.width;
  // Keep the outgoing page local to its own scroll position during a slide.
  ghost=document.createElement('main');
  ghost.className='page-ghost';
  ghost.inert=true;
  ghost.setAttribute('aria-hidden','true');
  ghost.style.cssText='position:fixed;top:'+rect.top+'px;left:'+(rect.left-offset)+'px;width:'+width+'px';
  const range=document.createRange();
  range.selectNodeContents(main);
  ghost.append(range.extractContents());
  ghost.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'));
  document.body.append(ghost);
 }
 if(main.style)main.style.transform='';
 page=target;
 render();
 if(from!=='Tetapan'||requestedDate)
  globalThis.scrollTo?.(0,requestedDate?0:scrollPositions[target]||0);
 const source=target==='Skrip'&&scriptSource();
 if(source&&sheetScripts.sheet!==source.key)refresh('scripts',true);
 if(motion){
  const outgoing=ghost;
  outgoing.animate([{transform:'translate3d('+offset+'px,0,0)',opacity:1},
   {transform:'translate3d('+(-direction*width*.87)+'px,0,0) scale(.985)',opacity:0}],{...timing,fill:'forwards'});
  trackSlide(main.animate([{transform:'translate3d('+(direction*width+offset)+'px,0,0)',opacity:.9},
   {transform:'translate3d(0,0,0)',opacity:1}],timing),timing.duration);
 }
}
function releaseDrag(animate=true){
 if(!drag)return;
 const main=$('#app');
 if(drag.frame)globalThis.cancelAnimationFrame?.(drag.frame);
 if(animate&&drag.painted&&main.animate&&!reduced())
  trackSlide(main.animate([{transform:main.style.transform},{transform:'translate3d(0,0,0)'}],{duration:155,easing:'ease-out'}),155);
 main.style.transform='';
 drag=null;
 schedulePendingRender();
}
document.addEventListener('touchstart',event=>{
 // Suppress only the synthetic click belonging to the previous swipe.
 suppressUntil=0;
 if(drag)releaseDrag(false);
 if(event.touches.length!==1||page==='Tetapan'||$('dialog[open]')||
    event.target.closest('input,textarea,select,article,nav,header,[contenteditable]'))return;
 const touch=event.touches[0];
 if(touch.clientX<20||touch.clientX>innerWidth-20)return;
 drag={x:touch.clientX,y:touch.clientY,time:event.timeStamp,axis:'',page,atTop:window.scrollY<=0,offset:0,painted:0,frame:0};
},{passive:true});
document.addEventListener('touchmove',event=>{
 if(!drag)return;
 if(event.touches.length!==1||page!==drag.page){releaseDrag(false);return;}
 const dx=event.touches[0].clientX-drag.x,dy=event.touches[0].clientY-drag.y;
 if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>10){
  drag.axis=Math.abs(dx)>1.35*Math.abs(dy)?'x':'y';
  if(drag.axis==='x')stopSlide();
 }
 if(drag.axis!=='x')return;
 if(event.cancelable)event.preventDefault();
 if(reduced())return;
 const order=tabOrder(),valid=order[order.indexOf(page)-Math.sign(dx)];
 drag.offset=Math.sign(dx)*Math.min(Math.abs(dx)*(valid ? .82 : .28),innerWidth*(valid ? .42 : .08));
 const gesture=drag;
 if(!gesture.frame)gesture.frame=requestAnimationFrame(()=>{
  if(drag!==gesture)return;
  gesture.painted=gesture.offset;
  $('#app').style.transform='translate3d('+gesture.painted+'px,0,0)';
  gesture.frame=0;
 });
},{passive:false});
document.addEventListener('touchcancel',()=>releaseDrag(),{passive:true});
document.addEventListener('touchend',event=>{
 if(!drag)return;
 const dx=event.changedTouches[0].clientX-drag.x,dy=event.changedTouches[0].clientY-drag.y;
 const order=tabOrder(),target=order[order.indexOf(page)-Math.sign(dx)];
 if(drag.axis==='x'){
  suppressUntil=performance.now()+260;
  const fast=Math.abs(dx)>34&&Math.abs(dx)/Math.max(1,event.timeStamp-drag.time)>.52;
  if(page===drag.page&&target&&(Math.abs(dx)>innerWidth*.16||fast)){
   const offset=drag.painted;
   if(drag.frame)globalThis.cancelAnimationFrame?.(drag.frame);
   drag=null;
   go(target,'',offset);
   return;
  }
 }else if(drag.atTop&&dy>90&&dy>Math.abs(dx)*1.5){
  refresh(page==='Skrip'?(cfg.scriptSheet||cfg.sheet?'scripts':'doc'):'sheet');
 }
 releaseDrag();
},{passive:true});
document.addEventListener('click',event=>{
 if(event.detail&&performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();}
},true);

function closeTopPanel(){
 if(globalThis.omOpening?.skip())return true;
 if(globalThis.omNotices?.active())return true;
 const panels=document.querySelectorAll('dialog[open]');
 const dialog=panels[panels.length-1];
 if(dialog){dialog.close();return true;}
 return hidePreview(true);
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!$('dialog[open]')&&hidePreview(true))event.preventDefault();
});
document.addEventListener('close',event=>{
 if(event.target.id==='settings-dialog'&&page==='Tetapan')go(previousPage);
},true);
document.onclick=event=>{
 if(globalThis.omNotices?.active())return;
 const target=event.target;
 const dialog=target.closest('dialog[open]');
 if(dialog===target){
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom){
   dialog.close();
   return;
  }
 }
 if(target.closest('.leaving'))return;
 const undo=target.closest('[data-undo-mark]');
 if(undo){undoShot(undo);return;}
 const rowNode=target.closest('[data-card]');
 // Navigation and filter clicks replace the list themselves.
 if(!dialog&&previewKey!==null&&!rowNode&&!target.closest('[data-home-status],[data-host-group],[data-clear-home],[data-status],[data-view-date]')){
  const tab=target.closest('[data-page]');
  if(!tab||tab.dataset.page===page)hidePreview();
 }
 const opener=target.closest('[data-open-panel]');
 if(opener){
  if(page==='Utama'&&opener.dataset.openPanel==='filter-dialog')homeOptions(makeItems(today()));
  openPanel(opener.dataset.openPanel);
  return;
 }
 const homeTab=target.closest('[data-home-status]');
 if(homeTab){
  previewKey=null;
  homeStatus=homeTab.dataset.homeStatus;
  foldedHosts.clear();
  render();
  if(!event.detail)$('[data-home-status="'+homeStatus+'"]')?.focus?.({preventScroll:true});
  return;
 }
 const fold=target.closest('[data-host-group]');
 if(fold){
  const name=fold.dataset.hostGroup;
  if(foldedHosts.has(name))foldedHosts.delete(name);
  else foldedHosts.add(name);
  previewKey=null;
  render();
  if(!event.detail)Array.from($('#app').querySelectorAll('[data-host-group]')).find(n=>n.dataset.hostGroup===name)?.focus({preventScroll:true});
  return;
 }
 if(target.closest('[data-clear-home]')){
  if($('#filter-dialog').open)$('#filter-dialog').close();
  clearHomeFilters();
  render();
  return;
 }
 const dayView=target.closest('[data-view-date]');
 if(dayView){go('Konten','',0,dayView.dataset.viewDate);return;}
 const nextScript=target.closest('[data-script-date]');
 if(nextScript){selectDate(nextScript.dataset.scriptDate);return;}
 const statusButton=target.closest('[data-status]');
 if(statusButton){previewKey=null;status=statusButton.dataset.status;drawContent();return;}
 const shoot=target.closest('[data-shoot]');
 if(shoot){toggleShoot(shoot.dataset.shoot);return;}
 const calendar=target.closest('[data-calendar]');
 if(calendar){
  calendarMonth=calendar.dataset.calendarMonth||(dateFilters[page]||today()).slice(0,7);
  renderCalendar();
  openPanel('calendar-dialog');
  return;
 }
 const month=target.closest('[data-month]');
 if(month){
  moveCalendarMonth(Number(month.dataset.month));
  const next=$('[data-month="'+month.dataset.month+'"]');
  const focusTarget=next.disabled?$('[data-month="-1"]'):next;
  focusTarget.focus();
  return;
 }
 const day=target.closest('[data-day]');
 if(day){selectDate(day.dataset.day);return;}
 const link=target.closest('[data-page]');
 if(link){
  go(link.dataset.page,link.dataset.open);
  if(link.dataset.source)$('#'+link.dataset.source).focus();
  return;
 }
 const refreshButton=target.closest('[data-refresh]');
 if(refreshButton){refresh(refreshButton.dataset.refresh);return;}
 const item=target.closest('[data-script],[data-sheet-script]');
 if(item){
  const match=itemFor(item.dataset.script||item.dataset.sheetScript);
  if(!match)return;
  if(item.dataset.sheetScript)openSheetScript(match.row);
  else go('Skrip','',0,match.row[0]);
  return;
 }
 if(rowNode&&!target.closest('button:not([data-detail]),a'))togglePreview(rowNode,event.detail===0);
};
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
 if(sourceHub)return saveSharedSources(sourceHub,sheet,scriptSheet);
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
 if(type==='doc'){
  const id=cfg.doc?.match(/document\/d\/([\w-]+)/)?.[1];
  if(id)await showScripts(id);
  return;
 }
 if(!cfg.sheet)return;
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
async function showScripts(id){
 const box=$('#scripts'),cached=get('scriptCache',{}),saved=get('scriptTabs',{});
 if(!box||(saved.document===id&&saved.tabs?.length))return;
 const hasCache=cached.id===id&&cached.body;
 if(!hasCache)box.textContent=tr('Memuatkan skrip…','Loading scripts…');
 try{
  const body=await readText(googleOrigin+'/document/d/'+id+'/export?format=txt',{cache:'no-store'});
  const next=body;
  if(/^\s*</.test(next))throw Error();
  if(cfg.doc?.match(/document\/d\/([\w-]+)/)?.[1]!==id)return;
  put('scriptCache',{id,body:next});put('docSync',Date.now());
  if(box.isConnected){
   displayScripts(box);
   $('.sync-bar').outerHTML=refreshControl('doc');
   if($('#calendar-dialog').open)renderCalendar();
  }
 }catch{
  if(box.isConnected&&!hasCache)box.textContent=tr('Buka dokumen asal dengan akaun Google yang ada akses.','Open the original document with an authorized Google account.');
  else if(box.isConnected)showNotice(tr('Memaparkan salinan skrip terakhir.','Showing the most recent saved scripts.'));
 }
}
function refreshListDate(){
 if(document.hidden)return;
 if(page==='Skrip'&&scriptDay!==today()){
  setScriptDate();render();
  if($('#calendar-dialog').open)renderCalendar();
  refreshSources(true);
  return;
 }
 if((page==='Utama'||page==='Konten')&&listDate!==today()){clearHomeFilters();render();refreshSources();}
}
document.addEventListener('visibilitychange',sceneMode);
document.addEventListener('visibilitychange',refreshListDate);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){releaseDrag(false);stopSlide();finishCards();}
});
globalThis.addEventListener?.('pageshow',refreshListDate);
setInterval(refreshListDate,15000);
render();
// Decode the preloaded illustration off the first tap's critical path.
if(typeof Image==='function'){
 const warmCamera=()=>{
  const camera=new Image();
  camera.src='om-studio.webp';
  camera.decode?.().catch(()=>{});
 };
 if(globalThis.requestIdleCallback)requestIdleCallback(warmCamera,{timeout:1200});
 else setTimeout(warmCamera,250);
}
if(cloud)cloud.observe(sessionChanged,()=>{
 sessionChanged(null);
 showNotice(tr('Akaun gagal dimuatkan. Cuba log masuk semula.','Could not load account. Please sign in again.'));
});
let lastAttempt=0;
function refreshSources(force=false){
 if(document.hidden||sourceHub?.loading||(!force&&Date.now()-lastAttempt<300000))return;
 lastAttempt=Date.now();
 if(cfg.sheet)refresh('sheet',true);
 if(scriptSource()&&!cfg.doc)refresh('scripts',true);
}
globalThis.addEventListener?.('online',()=>{retrySources();retryTeam();refreshSources(true);});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&retryable&&!retryTimer)retryTeam();
 if(!document.hidden&&sourceHub?.error&&!sourceHub.timer)retrySources();
 refreshSources();
});
globalThis.addEventListener?.('pageshow',()=>refreshSources());
refreshSources(true);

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

globalThis.omNotices?.start();
