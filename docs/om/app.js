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
    (k==='checklist'&&Object.values(v).some(x=>typeof x!=='boolean')))throw Error();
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
const themes=[['forest','Hijau Hutan','Forest Green'],['ocean','Biru Laut','Ocean Blue'],['plum','Ungu Plum','Plum Purple'],['clay','Jingga Tanah','Terracotta'],['slate','Kelabu Arang','Charcoal']];
const uiStyles=[['prism','Prism Glass'],['indigo','Indigo 3D'],['glass','Liquid Glass'],['silver','Silver 3D']];
if (!get('prismThemeIntroduced',false)) {
 prefs.uiStyle='prism';
 try{commit({preferences:prefs,prismThemeIntroduced:true});}catch{}
}
const activeUiStyle=()=>uiStyles.find(([id])=>id===prefs.uiStyle)||uiStyles[0];
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kuala_Lumpur'}),fmt=d=>new Date(d+'T12:00:00').toLocaleDateString(tr('ms-MY','en-MY'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
// The private setup link is never part of the public build or sent to the host.
const setup=new URLSearchParams(location.hash.slice(1)).get('source');
if(setup&&/^[A-Za-z0-9_-]{15,150}$/.test(setup)&&!get('settings',{}).sheet){
 try{put('settings',{sheet:'https://docs.google.com/spreadsheets/d/'+setup+'/edit#gid=0'});}catch{}
}
let cfg=get('settings',{}),rows=cfg.sheet?get('rows',[]):[];
try{localStorage.removeItem('om.syncConfig');}catch{storageWarning=true;}
let page='Utama',settingsGroup='',host='',kind='',status='',query='',message='',refreshId=0;
const dateFilters={Konten:'',Skrip:''};
let scriptDay=today();
const scriptDate=()=>dateFilters.Skrip||today();
function setScriptDate(date=''){
 dateFilters.Skrip=date===today()?'':date;
 scriptQuery='';focusedScriptId='';scriptLimit=36;scrollPositions.Skrip=0;
}
let calendarMonth='',scriptQuery='',listDate='',focusedScriptId='';
let sheetScripts=get('sheetScripts',{}),scriptLoadError='';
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
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'
};
function icon(name){
 return `<svg class="line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
}
function group(id,title,subtitle,glyph,body){
 return `<details class="group" data-group="${id}" ${settingsGroup===id?'open':''}>
 <summary><span class="section-icon">${icon(glyph)}</span><span class="group-label"><strong>${title}</strong><small>${subtitle}</small></span></summary><div class="group-body">${body}</div></details>`;
}

const cloud=globalThis.omTeam;
let staff=null,authLoading=!!cloud,activeSource='',pipe=null,shared=new Map();
let teamReady=false,offline=false,waiting=false,failed=false,epoch=0;
function teamLabel(){
 if(authLoading)return tr('Menyemak akaun…','Checking account…');
 if(!staff)return tr('Telefon ini sahaja','This phone only');
 if(!staff.emailVerified)return tr('Sahkan e-mel','Verify email');
 if(!cfg.sheet)return tr('Pilih sumber konten','Choose a content source');
 if(failed)return tr('Semak akses pasukan','Check team access');
 if(waiting)return tr('Pasukan · Menunggu sync','Team · Pending sync');
 if(offline&&!teamReady)return tr('Perlu internet untuk sahkan pasukan','Connect to verify team access');
 if(!teamReady)return tr('Menyambung ke pasukan…','Connecting to team…');
 if(offline)return tr('Pasukan · Luar talian','Team · Offline');
 return tr('Pasukan · Bersambung','Team · Connected');
}
function teamPanel(){
 if(!cloud)return '<p>'+tr('Firebase belum dikonfigurasi.','Firebase is not configured.')+'</p>';
 if(authLoading)return '';
 if(staff)return `<p>${esc(staff.email)}</p>
 ${staff.emailVerified?'':`<p>${tr('Buka pautan pengesahan dalam e-mel, kemudian tekan Semak pengesahan.','Open the verification link in your email, then check verification.')}</p>
 <button class="action" id="team-verify">${tr('Semak pengesahan','Check verification')}</button>
 <button class="action secondary" id="team-resend">${tr('Hantar semula e-mel','Resend email')}</button>`}
 ${failed?`<button class="action" id="team-retry">${tr('Cuba lagi','Retry')}</button>`:''}<button id="team-out" class="action secondary" type="button">${tr('Log keluar','Sign out')}</button>`;
 return `<form id="team-in"><label for="team-email">${tr('E-mel staf','Staff email')}</label>
 <input type="email" required autocomplete="username" id="team-email">
 <label for="team-pass">${tr('Kata laluan','Password')}</label>
 <input type="password" required autocomplete="current-password" id="team-pass">
 <button class="action">${tr('Log masuk','Sign in')}</button>
 <button class="action secondary" type="submit" value="register">${tr('Daftar akaun staf','Register staff account')}</button>
 <button class="action secondary" type="button" id="team-reset">${tr('Lupa kata laluan','Forgot password')}</button>
 <p class="note">${tr('Gunakan e-mel yang diluluskan. Pendaftaran menghantar pautan pengesahan.','Use an approved email. Registration sends a verification link.')}</p></form>`;
}
function bindTeam(){
 const form=$('#team-in'),out=$('#team-out');
 if(form)form.onsubmit=async e=>{
  e.preventDefault();
  const register=e.submitter?.value==='register';
  const email=$('#team-email').value.trim().toLowerCase(),password=$('#team-pass').value;
  if(register&&password.length<8){showNotice(tr('Gunakan sekurang-kurangnya 8 aksara.','Use at least 8 characters.'));return;}
  const buttons=form.querySelectorAll('button');
  buttons.forEach(b=>b.disabled=true);
  try{await (register?cloud.register:cloud.login)(email,password);}
  catch{showNotice(tr('Semak e-mel, kata laluan dan internet. Jika sudah berdaftar, pilih Log masuk.','Check email, password and connection. Sign in if already registered.'));}
  finally{buttons.forEach(b=>b.disabled=false);}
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
 action('#team-resend',async()=>{await cloud.resend();showNotice(tr('Semak e-mel anda.','Check your inbox.'));});
 action('#team-verify',async()=>{
  const user=await cloud.verify();
  if(user.uid!==staff?.uid)return;
  staff=user;render();showNotice(staff.emailVerified?'':tr('E-mel belum disahkan.','Email not verified yet.'));
 });
 action('#team-retry',()=>{activeSource='';showNotice('');render();});
 if(out)out.onclick=async()=>{
  if(waiting){showNotice(tr('Tunggu sync selesai sebelum log keluar.','Wait for sync before signing out.'));return;}
  try{await cloud.logout();}catch{showNotice(tr('Log keluar gagal.','Sign-out failed.'));}
 };
}
function connectTeam(){
 const source=staff&&staff.emailVerified&&cfg.sheet?JSON.stringify([staff.uid,cfg.sheet]):'';
 if(source===activeSource)return;
 activeSource=source;
 const ticket=++epoch;
 pipe?.stop();pipe=null;shared=new Map();
 teamReady=offline=waiting=failed=false;
 if(!source)return;
 const book=cfg.sheet.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1];
 const tab=cfg.sheet.match(/[?#&]gid=(\d+)/)?.[1]||'0';
 if(!book){failed=true;return;}
 const denied=()=>{
  if(ticket!==epoch)return;
  failed=true;teamReady=waiting=false;shared=new Map();render();
  showNotice(tr('Akses ditolak. Semak akaun dan pautan Sheets.','Access denied. Check account and Sheets link.'));
 };
 try{
  pipe=cloud.open(staff.uid,book,tab,(values,cached,pending)=>{
   if(ticket!==epoch)return;
   // Require server confirmation for each new login/source before showing cached team data.
   if(cached&&!teamReady){
    waiting=pending;offline=true;
    $('#team-banner').textContent=teamLabel();
    if(page==='Tetapan'&&$('#team-label'))$('#team-label').textContent=teamLabel();
    return;
   }
   shared=values;offline=cached;waiting=pending;teamReady=true;
   $('#team-banner').textContent=teamLabel();
   if(page==='Utama'||page==='Konten')render();
   else if(page==='Tetapan'&&$('#team-label'))$('#team-label').textContent=teamLabel();
  },denied);
 }catch{denied();}
}

function renderSettings(container){
 const sources=`<form id="sources-form">
 <label for="sheet">${tr('Pautan Google Sheets Konten','Content Google Sheets link')}</label>
 <input type="url" id="sheet" value="${esc(cfg.sheet||'')}" placeholder="https://docs.google.com/spreadsheets/…">
 <label for="doc">${tr('Pautan Google Sheets Skrip','Script Google Sheets link')}</label>
 <input type="url" id="doc" value="${esc(cfg.scriptSheet||cfg.sheet||'')}" placeholder="https://docs.google.com/spreadsheets/…">
 <p class="note">${tr('Log masuk untuk berkongsi status. Tanda lama di telefon kekal peribadi.','Sign in to share status. Existing local marks stay private.')}</p>
 <button class="action">${tr('Simpan dan segarkan','Save and refresh')}</button>
 <p id="msg" role="status">${esc(message)}</p></form>
 <button class="action secondary" type="button" data-ios="restore">${tr('Import fail Sumber OM','Import OM source file')}</button>
 <p class="note">${tr('Fail Sumber OM menambah pautan dan salinan tab skrip.','An OM source file adds links and saved script tabs.')}</p>`;
 const appearance=`<label for="language">${tr('Bahasa','Language')}</label>
 <select id="language"><option value="ms">Bahasa Melayu</option><option value="en">English</option></select>
 <label for="ui-style">${tr('Gaya antaramuka','Interface style')}</label>
 <select id="ui-style">${uiStyles.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>
 <div ${activeUiStyle()[0]!=='glass'?'hidden':''}>
 <label for="theme">${tr('Tema warna','Color theme')}</label>
 <select id="theme">${themes.map(([id,ms,en])=>`<option value="${id}">${tr(ms,en)}</option>`).join('')}</select>
 <div class="swatches" aria-hidden="true"><span></span><span></span><span></span></div></div>`;
 const storage=`<p>${tr('Telefon menyimpan salinan jadual terakhir untuk bacaan luar talian.','The last schedule is cached for offline viewing.')}</p>
 <button class="action" type="button" data-ios="backup">${tr('Eksport sandaran','Export backup')}</button>
 <button class="action" type="button" data-ios="restore">${tr('Pulihkan sandaran','Restore backup')}</button>
 <p>${tr('Sandaran mengandungi pautan, jadual, skrip Sheets dan tanda telefon. Simpan secara sulit. Status pasukan kekal di Firebase.','Backups include links, schedule, Sheets scripts and local ticks. Keep private. Team status stays in Firebase.')}</p>
 <h3>${tr('Panduan staf','Staff guide')}</h3>
 <p>${tr('Telefon ini sahaja bermakna tanda tidak dikongsi. Untuk berkongsi, daftar e-mel yang diluluskan, sahkan melalui e-mel dan log masuk dengan sumber yang sama. Tunggu Pasukan · Bersambung sebelum log keluar.','This phone only means your ticks are private. To share, register an approved email, verify it and sign in with the same source. Wait for Team · Connected before signing out.')}</p>
 <p>${tr('Jika jadual gagal disegar, sambung internet dan tekan Segar semula. Semak akses Sheets dan Content ID unik pada kedua-dua tab. Jangan padam data aplikasi.','If refresh fails, reconnect and tap Refresh. Check Sheets access and unique Content IDs on both tabs. Keep app data intact.')}</p>
 <p id="backup-status"  role="status"></p>`;
 const update=`<p class="install-note">${tr('Dalam Safari, tekan Kongsi → Tambah ke Skrin Utama. Buka ikon OM Tracker untuk menyediakan sumber konten.','In Safari, select Share → Add to Home Screen. Open OM Tracker to set up your source.')}</p><button class="action" type="button" data-ios="update">${tr('Semak kemas kini','Check for updates')}</button>`;
 container.innerHTML=`<h1>${tr('Tetapan','Settings')}</h1>
 ${cloud?group('team',tr('Sync Pasukan','Team Sync'),'<span id="team-label">'+teamLabel()+'</span>','content',teamPanel()):''}
 ${group('sources',tr('Sumber Konten','Content Sources'),'Google Sheets · Script Content','content',sources)}
 ${group('appearance',tr('Paparan','Appearance'),(prefs.lang==='en'?'English':'Bahasa Melayu')+' · '+(activeUiStyle()[0]!=='glass'?activeUiStyle()[1]:tr(...(themes.find(([id])=>id===prefs.theme)||themes[0]).slice(1))),'palette',appearance)}
 ${group('storage',tr('Data pada Telefon','On-device Data'),tr('Sandaran dan pemulihan','Backup and restore'),'storage',storage)}
 ${group('updates',tr('Tentang & Kemas Kini','About & Updates'),tr('Versi','Version')+' 1.6.3','info',update)}
 <section class="creator-credit" aria-labelledby="creator-label">
 <span class="section-icon" aria-hidden="true"><svg class="line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v2"/></svg></span>
 <div><h2 id="creator-label">${tr('Pencipta aplikasi','App creator')}</h2><strong>Khairul Al Amin</strong></div>
 </section>`;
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
 if(cloud)bindTeam();
 $('#sources-form').onsubmit=save;
 for(const [id,key,fallback] of [['language','lang','ms'],['ui-style','uiStyle','prism'],['theme','theme','forest']]){
  const field=$('#'+id);
  field.value=prefs[key]||fallback;
  field.onchange=()=>{
   const draft=[$('#sheet').value,$('#doc').value];
   prefs[key]=field.value;
   try{put('preferences',prefs);}catch{showNotice(tr('Tetapan sementara sahaja.','Temporary settings only.'));}
   render();
   [$('#sheet').value,$('#doc').value]=draft;
  };
 }
}

let checklist=get('checklist',{});
function makeItems(){
 const source=cfg.sheet||'';
 const book=source.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1]||source;
 const gid=source.match(/[?#&]gid=(\d+)/)?.[1]||'0';
 return rows.map((row,index)=>{
  const key=row[4]?JSON.stringify([book,gid,row[4]]):String(index);
  const original=row[6]==='done';
  const done=staff?(shared.get(row[4])??original):(checklist[key]??original);
  return {row,key,original,state:done?'done':'pending'};
 });
}
function toggleShoot(key){
 const item=makeItems().find(i=>i.key===key);
 if(!item?.row[4]){
  showNotice(tr('Perlu Content ID yang unik dalam Google Sheets.','A unique Content ID is required in Google Sheets.'));
  return;
 }
 if(authLoading||(staff&&!teamReady)){showNotice(teamLabel());return;}
 if(staff){
  const id=item.row[4],ticket=epoch;
  if(id.includes('/')||id==='.'||id==='..'){showNotice(tr('Content ID tidak sah.','Invalid Content ID.'));return;}
  const rejected=()=>{if(epoch===ticket)showNotice(tr('Gagal menyimpan status pasukan.','Team status could not be saved.'));};
  try{pipe.write(id,item.state!=='done').catch(rejected);}catch{rejected();}
  return;
 }
 const next={...checklist},done=item.state!=='done';
 if(done===item.original)delete next[key];
 else next[key]=done;
 try{put('checklist',next);}
 catch{showNotice(tr('Tanda gagal disimpan. Semak ruang telefon.','Unable to save. Check device storage.'));return;}
 checklist=next;
 render();
 showNotice(tr('Disimpan pada telefon ini sahaja.','Saved on this phone only.'));
}

function sheetId(){return (cfg.scriptSheet||cfg.sheet)?.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1]||'';}
function parseGviz(text){
 const start=text.indexOf('{'),end=text.lastIndexOf('}');
 if(start<0||end<=start)throw Error('Respons Google Sheets tidak sah');
 const data=JSON.parse(text.slice(start,end+1));
 if(data.status==='error'||!data.table)throw Error('Tab Script Content tidak dapat dibaca');
 return data.table;
}
async function readScripts(id){
 if(!id)return;
 const body=await readText('https://docs.google.com/spreadsheets/d/'+id+'/gviz/tq?headers=1&sheet=Script%20Content',{cache:'no-store',credentials:'omit'});
 const table=parseGviz(body);
 const cols=table.cols.map(c=>String(c.label||'').trim().toLowerCase());
 const index=(re,fallback)=>{const n=cols.findIndex(x=>re.test(x));return n<0?fallback:n;};
 const idCol=index(/^(content id|id konten|id kandungan)$/,0);
 const titleCol=index(/^(tajuk skrip|script title|tajuk)$/,1);
 const bodyCol=index(/^(skrip penuh|full script|isi skrip|skrip)$/,2);
 const noteCol=index(/^(nota|notes)$/,3);
 if(!cols.some(c=>/^(content id|id konten|id kandungan)$/.test(c))||cols.length<3||new Set([idCol,titleCol,bodyCol]).size!==3||!Array.isArray(table.rows))throw Error('Semak lajur Script Content.');
 const found=Object.create(null);
 for(const row of table.rows||[]){
  const cell=n=>String(row.c?.[n]?.v??row.c?.[n]?.f??'');
  const key=cell(idCol).trim();
  if(!key||key.toLowerCase()==='content id'||key.toLowerCase()==='id konten')continue;
  if(found[key])throw Error('Content ID berulang dalam Script Content: '+key);
  found[key]={title:cell(titleCol),body:cell(bodyCol),note:cell(noteCol)};
 }
 return {sheet:id,items:found};
}
async function loadSheetScripts(){
 const id=sheetId(),ticket=++scriptRequest;
 if(!id)return false;
 try{
  const next=await readScripts(id);
  if(ticket!==scriptRequest||id!==sheetId())return false;
  const changed=JSON.stringify(sheetScripts)!==JSON.stringify(next);
  commit({sheetScripts:next,scriptSheetSync:Date.now()});
  sheetScripts=next;scriptLoadError='';scriptsFailed=false;health();
  return changed?'changed':'same';
 }catch(error){
  if(ticket!==scriptRequest||id!==sheetId())return false;
  scriptsFailed=true;health();throw error;
 }
}
async function openSheetScript(row){
 const id=String(row[4]||'').trim();
 if(!id){showNotice('Content ID tidak ditemui');return;}
 go('Skrip','',0,row[0],id);
 if(page!=='Skrip'||scriptDate()!==row[0])return;
 if(sheetScripts.sheet!==sheetId()||!sheetScripts.items?.[id]){
  try{await loadSheetScripts();}catch(error){scriptLoadError=error.message;showNotice('Skrip gagal disegar: '+error.message);}
  if(page==='Skrip')render();
 }
 if(focusedScriptId===id&&scriptDate()===row[0])focusScript(id);
}
function focusScript(id){
 if(page!=='Skrip')return;
 const target=Array.from(document.querySelectorAll('[data-script-id]')).find(el=>el.dataset.scriptId===id);
 if(!target){showNotice('Skrip tidak ditemui untuk Content ID: '+id);return;}
 target.open=true;
 target.classList.add('script-focused');
 requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'smooth'}));
}
function cards(items){
 if(!items.length)return '';
 return `<div class="card-list">${items.map(({row,key,state})=>{
  const uncertain=authLoading||(staff&&!teamReady),completed=!uncertain&&state==='done';
  const status=!row[4]?tr('Semak ID','Check ID'):uncertain?tr('Belum disahkan','Unverified'):completed?tr('Sudah shoot','Shot'):tr('Belum shoot','To shoot');
  return `<div class="card">
  ${['prism','indigo'].includes(activeUiStyle()[0])?'<span class="card-mark" aria-hidden="true">'+icon('video')+'</span>':''}
  <button type="button" class="item-title" data-detail="${esc(key)}"><b>${esc(row[2])}</b><span class="meta">${[row[1],row[3]].filter(Boolean).map(esc).join(' · ')}</span></button>
  <button type="button" class="shoot-status ${completed?'is-shot':''}" data-shoot="${esc(key)}" aria-pressed="${completed}" aria-label="${status} · ${esc(row[2])}"><span aria-hidden="true">${completed?'☑':'☐'}</span> ${status}</button>
  ${row[4]?`<button type="button" class="script-link" data-sheet-script="${esc(key)}" aria-label="${tr('Buka skrip penuh','Open full script')}">${icon('script')}</button>`:row[5]?`<a class="script-link" href="${esc(row[5])}" aria-label="${tr('Buka skrip','Open script')}">${icon('script')}</a>`:cfg.doc?`<button type="button" class="script-link" data-script="${esc(key)}" aria-label="${tr('Skrip tarikh ini','Scripts for this date')}">${icon('script')}</button>`:''}
  </div>`;
 }).join('')}</div>`;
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
 const stamp=get(type+'Sync',0);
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
 const now=today(),selected=page==='Skrip'?scriptDate():dateFilters[page],monthStart=new Date(monthDate(calendarMonth));
 const intl=new Intl.DateTimeFormat(tr('ms-MY','en-MY'),{month:'long',year:'numeric',timeZone:'UTC'});
 const week=new Intl.DateTimeFormat(tr('ms-MY','en-MY'),{weekday:'short',timeZone:'UTC'});
 const weekdays=Array.from({length:7},(_,i)=>`<span aria-hidden="true">${week.format(Date.UTC(2024,0,i+1))}</span>`);
 const blanks=Array.from({length:(monthStart.getUTCDay()+6)%7},()=>'<span></span>');
 const end=new Date(monthStart);
 end.setUTCMonth(end.getUTCMonth()+1,0);
 const activeDays=new Set(page==='Skrip'?(cfg.sheet?rows.filter(row=>sheetScripts.items?.[row[4]]).map(row=>row[0]):scriptSections().map(section=>section.date)):rows.map(row=>row[0]));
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
 ${page==='Konten'?'<button data-day="">'+tr('Paparan asal','Default view')+'</button>':''}
 <button data-calendar-close>${tr('Tutup','Close')}</button></div>`;
}
function renderHeader(){
 const calendar=$('#header-calendar');
 calendar.hidden=page!=='Konten'&&page!=='Skrip';
 const selected=dateFilters[page];
 const label=selected?tr('Pilih tarikh','Choose a date')+' · '+fmt(selected):tr('Kalendar','Calendar');
 calendar.innerHTML=icon('calendar');
 calendar.setAttribute('aria-label',label);
 calendar.setAttribute('title',label);
 calendar.classList?.toggle('selected',Boolean(selected));
}
function selectedDate(){
 const date=page==='Skrip'?scriptDate():dateFilters[page];
 return date?`<time class="date selected-date" datetime="${date}">${fmt(date)}</time>`:'';
}
function selectDate(date){
 if(page==='Skrip')setScriptDate(date);else dateFilters[page]=date;
 const dialog=$('#calendar-dialog');
 if(dialog.open)dialog.close();
 render();
 $('[data-calendar]')?.focus();
 if(page==='Skrip')globalThis.scrollTo?.(0,0);
}
function render(){
 scriptObserver?.disconnect();
 health();connectTeam();
 if(cloud){$('#team-banner').textContent=teamLabel();$('#team-banner').classList?.toggle('live',teamReady&&!offline&&!waiting);}
 const container=$('#app');
 document.documentElement.lang=prefs.lang||'ms';
 const [uiStyle]=activeUiStyle();
 const prism=uiStyle==='prism',isIndigo=prism||uiStyle==='indigo';
 document.documentElement.dataset.theme=uiStyle==='glass'?prefs.theme||'forest':uiStyle;
 const themeColor=document.querySelector('meta[name=theme-color]');
 if(themeColor)themeColor.content=prism?'#09111e':isIndigo?'#fbfff1':'#163c31';
 renderHeader();
 $('#settings-button').innerHTML=icon('settings');
 $('#settings-button').setAttribute('aria-label',tr('Tetapan','Settings'));
 $('#settings-button').setAttribute('aria-pressed',page==='Tetapan');
 $('nav').ariaLabel=tr('Menu utama','Main menu');
 const navPages=isIndigo?[pages[1],pages[0],pages[2]]:pages;
 const dock=$('nav');
 if(dock.style){
  dock.style.setProperty('--slot',String(Math.max(0,tabOrder().indexOf(page))));
  dock.classList.toggle('away',page==='Tetapan');
 }
 $('nav').innerHTML=navPages.map(([ms,en])=>`<button class="${page===ms?'on':''}" data-page="${ms}" ${page===ms?'aria-current="page"':''}><span class="tab-icon">${icon(ms==='Utama'?'home':ms==='Konten'?(isIndigo?'video':'content'):'script')}</span><span>${tr(ms,en)}</span></button>`).join('');
 if(page==='Tetapan'){renderSettings(container);return;}
 if(page==='Skrip'){renderScripts(container);return;}
 const all=makeItems();
 const currentDate=listDate=today();
 if(page==='Utama'){
  const daily=all.filter(i=>i.row[0]===currentDate);
  const done=daily.filter(i=>i.state==='done').length;
  const progress=daily.length?100*done/daily.length:0;
  const pct=Math.round(progress);
  const prismHero=`<section class="hero">
   <div class="summary-copy"><time class="home-date" datetime="${currentDate}">${fmt(currentDate)}</time>
   <h2>${daily.length} ${tr('konten','items')}</h2>
   <div class="legend"><span>${tr('Sudah shoot','Shot')}</span><b>${done}</b></div>
   <div class="legend pending"><span>${tr('Belum shoot','To shoot')}</span><b>${daily.length-done}</b></div></div>
   <div class="prism-ring" role="progressbar" aria-label="${tr('Kemajuan shoot','Shoot progress')}" aria-valuenow="${pct}" style="--arc:${progress*3.6}deg"><b>${pct}%</b><small>${tr('Siap','Done')}</small></div>
  </section>`;
  container.innerHTML=(prism?prismHero:`<section class="hero">
  <div class="hero-heading"><h2>${tr('Ringkasan konten','Content summary')}</h2>
  <time class="home-date" datetime="${currentDate}">${fmt(currentDate)}</time></div>
  <div class="metrics"><span><b>${daily.length}</b>${tr('Jumlah','Total')}</span><span><b>${daily.length-done}</b>${tr('Belum shoot','To shoot')}</span><span><b>${done}</b>${tr('Sudah shoot','Shot')}</span></div>
  <div class="progress-row"><div class="progress" role="progressbar" aria-label="${tr('Kemajuan shoot','Shoot progress')}" aria-valuenow="${Math.round(progress)}"><i style="width:${progress}%"></i></div><b>${Math.round(progress)}%</b></div></section>`)+`
  <div class="schedule-heading"><h2>${isIndigo?tr('Hari Ini','Today'):tr('Jadual hari ini',"Today's schedule")}</h2>
  ${cfg.sheet&&!isIndigo?refreshControl('sheet'):''}</div>
  ${daily.length?schedule(daily):empty(cfg.sheet
    ?tr('Tiada konten hari ini.','No content is available today.')
    :tr('Sambungkan pautan tab Content dari Google Sheets.','Connect your schedule source.'),!cfg.sheet?'sheet':'')}
  ${cfg.sheet&&isIndigo?'<div class="home-sync">'+refreshControl('sheet')+'</div>':''}`;
  return;
 }
 function filter(id,label,options,selected){
  return `<select id="${id}" aria-label="${label}"><option value="">${label}</option>${options.map(value=>`<option ${value===selected?'selected':''}>${esc(value)}</option>`).join('')}</select>`;
 }
 const filtered=all.filter(({row,state})=>(!dateFilters.Konten||row[0]===dateFilters.Konten)&&(!host||row[3]===host)&&(!kind||row[1]===kind)&&
  (!status||state===status)&&row.slice(1,4).join(' ').toLowerCase().includes(query.toLowerCase()));
 const byDate=new Map();
 for(const item of filtered){
  if(!byDate.has(item.row[0]))byDate.set(item.row[0],[]);
  byDate.get(item.row[0]).push(item);
 }
 const dates=[...byDate.keys()].sort();
 const limit=upcomingLimit(currentDate);
 const selected=dateFilters.Konten;
 const upcoming=dates.filter(date=>date>currentDate&&(selected||date<=limit));
 const later=!selected&&dates.find(date=>date>limit);
 const firstDate=byDate.has(currentDate)?currentDate:selected||upcoming[0];
 function dateGroup(title,days){
  if(!days.length)return '';
  return (title?`<h2>${title}</h2>`:'')+days.map(date=>{
   const day=`<time datetime="${date}">${fmt(date)}</time>`;
   const heading=`<h3>${day}</h3>`;
   const row=date===firstDate?`<div class="content-date-row">${refreshControl('sheet',heading)}</div>`:heading;
   return `<section class="date-group">${row}${schedule(byDate.get(date))}</section>`;
  }).join('');
 }
 const list=dateGroup(tr('Hari ini','Today'),byDate.has(currentDate)?[currentDate]:[])
  +dateGroup(tr('Akan datang','Upcoming'),upcoming)
  +dateGroup('',selected&&selected<currentDate&&byDate.has(selected)?[selected]:[])
  +(later?`<button type="button" class="date-picker more-dates" data-calendar data-calendar-month="${later.slice(0,7)}" aria-haspopup="dialog"><span class="calendar-icon" aria-hidden="true"></span>${tr('Lihat tarikh seterusnya','See later dates')}</button>`:'');
 container.innerHTML=selectedDate()+(cfg.sheet?`<div class="list-tools">
 <form id="find-content" class="search">${icon('search')}<input type="search" id="query" value="${esc(query)}" aria-label="${tr('Cari konten','Search content')}" placeholder="${tr('Cari konten','Search content')}"><button>${tr('Cari','Search')}</button></form>
 <div class="filters">${filter('host',tr('Host','Host'),[...new Set(rows.map(r=>r[3]).filter(Boolean))],host)}
 ${filter('kind',tr('Jenis','Type'),[...new Set(rows.map(r=>r[1]).filter(Boolean))],kind)}
 <select id="status" aria-label="Status"><option value="">${tr('Status','Status')}</option><option value="pending">${tr('Belum shoot','To shoot')}</option><option value="done">${tr('Sudah shoot','Shot')}</option></select></div></div>
 ${byDate.has(firstDate)?'':`<div class="content-date-row">${refreshControl('sheet')}</div>`}
 ${list||empty(tr('Tiada konten untuk pilihan ini.','No content matches this selection.'))}`:empty(tr('Sumber jadual belum disediakan.','The schedule source has not been set.'),'sheet'));
 if(!cfg.sheet)return;
 $('#status').value=status;
 $('#host').onchange=e=>{host=e.target.value;render();};
 $('#kind').onchange=e=>{kind=e.target.value;render();};
 $('#status').onchange=e=>{status=e.target.value;render();};
 $('#find-content').onsubmit=e=>{e.preventDefault();query=$('#query').value.trim();render();};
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
function displayScripts(box){
 const search=scriptQuery.trim().toLowerCase(), date=scriptDate();
 const sections=scriptSections().filter(section=>section.date===date&&
  [section.title,section.text].some(value=>value.toLowerCase().includes(search)));
 box.innerHTML=sections.map(section=>`<details class="script-entry" ${date?'open':''}><summary>${icon('script')}<strong>${esc(section.title)}</strong></summary>
 <article>${section.link?`<a href="${esc(section.link)}">${tr('Buka tab asal','Open original tab')}</a>\n\n`:''}${esc(section.text)}</article></details>`).join('')
  ||empty(date?tr('Tiada skrip sepadan pada tarikh ini.','No scripts match on this date.'):tr('Tiada skrip sepadan.','No scripts match.'));
}
let scriptObserver=null,scriptLimit=36;
function renderSheetScriptList(container){
 const date=scriptDate();
 const entries=rows.filter(row=>row[4]&&sheetScripts.sheet===sheetId()&&sheetScripts.items?.[row[4]])
  .filter(row=>row[0]===date);
 container.innerHTML=selectedDate()+'<div class="script-tools">'+refreshControl('scripts')+'</div>'
  +'<div class="search script-search">'+icon('search')+'<input id="script-search" type="search" value="'+esc(scriptQuery)+'" aria-label="'+tr('Cari skrip','Search scripts')+'" placeholder="'+tr('Cari skrip','Search scripts')+'"></div>'
  +'<div id="scripts"></div>';
 const box=$('#scripts');
 // Search all rows, but only lay out a window of scripts at a time.
 const entryHTML=row=>{const item=sheetScripts.items[row[4]];
  return '<details class="script-entry" data-script-id="'+esc(row[4])+'" '+(row[4]===focusedScriptId?'open':'')+'><summary>'+icon('script')+'<strong>'+esc(item.title||row[2])+'</strong></summary><article>'+esc(item.body)+(item.note?'\n\nNOTA\n'+esc(item.note):'')+'</article></details>';
 };
 function draw(){
  scriptObserver?.disconnect();
  const term=scriptQuery.trim().toLowerCase();
  const matches=term?entries.filter(row=>{
   const item=sheetScripts.items[row[4]];
   return [row[2],row[4],item.title,item.body,item.note].some(v=>String(v||'').toLowerCase().includes(term));
  }):entries.slice();
  if(focusedScriptId){
   const index=matches.findIndex(r=>r[4]===focusedScriptId);
   if(index>0)matches.unshift(...matches.splice(index,1));
  }
  box.innerHTML=matches.slice(0,scriptLimit).map(entryHTML).join('')||empty(term?tr('Tiada skrip sepadan pada tarikh ini.','No matching scripts on this date.'):tr('Tiada skrip pada tarikh ini. Pilih tarikh lain melalui kalendar.','No scripts for this date. Choose another date in the calendar.'));
  if(matches.length<=scriptLimit)return;
  const more=document.createElement('button');
  more.className='action secondary';more.textContent=tr('Lagi skrip','More scripts');box.append(more);
  const extend=()=>{
   if(!more.isConnected||page!=='Skrip'||box!==$('#scripts'))return;
   more.insertAdjacentHTML('beforebegin',matches.slice(scriptLimit,scriptLimit+36).map(entryHTML).join(''));
   scriptLimit+=36;
   if(matches.length<=scriptLimit){scriptObserver?.disconnect();more.remove();}
  };
  more.onclick=extend;
  if('IntersectionObserver' in globalThis){
   scriptObserver=new IntersectionObserver(list=>{if(list.some(e=>e.isIntersecting))extend();},{rootMargin:'480px'});
   scriptObserver.observe(more);
  }
 }
 $('#script-search').oninput=e=>{scriptQuery=e.target.value;scriptLimit=36;draw();};
 draw();
}
function renderScripts(container){
 scriptDay=today();
 if(cfg.scriptSheet||cfg.sheet){renderSheetScriptList(container);return;}
 container.innerHTML=selectedDate();
 if(!cfg.doc){container.innerHTML+=empty(tr('Sumber skrip belum disediakan.','The script source has not been set.'),'doc');return;}
 const doc=cfg.doc.match(/document\/d\/([\w-]+)/);
 const source=`<p class="script-source">${icon('script')} <a href="${esc(cfg.doc)}">${doc?'Google Docs':'Google Drive'}</a></p>`;
 if(!doc){container.innerHTML+=source;return;}
 const saved=get('scriptTabs',{});
 const imported=saved.document===doc[1]&&saved.tabs?.length;
 container.innerHTML+=`<div class="script-tools">${source}${imported?`<p class="note">${tr('Salinan tab semasa import. Buka tab asal untuk versi terkini.','Tab copies from import. Open the original tab for the latest version.')}</p>`:refreshControl('doc')}</div>`;
 container.innerHTML+=`<div class="search script-search">${icon('search')}<input id="script-search" type="search" value="${esc(scriptQuery)}" aria-label="${tr('Cari skrip','Search scripts')}" placeholder="${tr('Cari skrip','Search scripts')}"></div><div id="scripts"></div>`;
 const box=$('#scripts');
 $('#script-search').oninput=e=>{scriptQuery=e.target.value;displayScripts(box);};
 displayScripts(box);
 if(!imported)showScripts(doc[1]);
}

// One horizontal gesture changes at most one page. Let the WebView own vertical scroll.
function tabOrder(){
 return ['prism','indigo'].includes(activeUiStyle()[0])?['Utama','Konten','Skrip']:['Konten','Utama','Skrip'];
}
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let slide=null,ghost=null,drag=null,suppressUntil=0,previousPage='Utama';
function stopSlide(){
 slide?.cancel();slide=null;ghost?.remove();ghost=null;
}
function go(target,open='',offset=0,requestedDate='',requestedId=''){
 const main=$('#app'),order=tabOrder(),from=page;
 if(from==='Skrip'&&target!==from)scriptObserver?.disconnect();
 if(target===from&&target==='Tetapan')target=previousPage;
 if(target==='Skrip'){
  const chosen=requestedDate&&(requestedDate===today()||dateFilters.Konten===requestedDate);
  setScriptDate(chosen?requestedDate:'');
  if(chosen)focusedScriptId=requestedId;
  if(from==='Skrip')render();
 }
 if(target===from&&!open){main.style.transform='';scrollTo({top:0,behavior:reduced()?'instant':'smooth'});return;}
 stopSlide();
 const dir=target==='Tetapan'?1:from==='Tetapan'?-1:Math.sign(order.indexOf(target)-order.indexOf(from));
 const motion=main.animate&&!reduced();
 const width=Math.min(innerWidth,850);
 const timing={duration:offset?265:330,easing:'cubic-bezier(.2,.78,.2,1)'};
 scrollPositions[from]=window.scrollY;
 if(motion){
  const rect=main.getBoundingClientRect();
  ghost=document.createElement('main');
  ghost.inert=true;ghost.setAttribute('aria-hidden','true');
  ghost.style.cssText='position:fixed;pointer-events:none;margin:0;top:'+rect.top+'px;left:'+(rect.left-offset)+'px;width:'+rect.width+'px';
  while(main.firstChild)ghost.append(main.firstChild);
  ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
  document.body.append(ghost);
 }
 main.style.transform='';
 if(target==='Tetapan'){if(from!=='Tetapan')previousPage=from;settingsGroup=open;}
 page=target;
 render();
 scrollTo(0,open?0:scrollPositions[page]||0);
 if(target==='Skrip'&&requestedDate&&requestedDate!==scriptDate()){
  calendarMonth=requestedDate.slice(0,7);
  renderCalendar();
  $('#calendar-dialog').showModal();
 }
 if(page==='Skrip'&&!focusedScriptId&&sheetId()&&sheetScripts.sheet!==sheetId())refresh('scripts',true);
 if(motion){
  const old=ghost;
  old.animate([{transform:'translate3d('+offset+'px,0,0)',opacity:1},{transform:'translate3d('+(-dir*width)+'px,0,0)',opacity:.12}],timing).onfinish=()=>old.remove();
  slide=main.animate([{transform:'translate3d('+(dir*width+offset)+'px,0,0)',opacity:.6},{transform:'translate3d(0,0,0)',opacity:1}],timing);
 }
}
function releaseDrag(){
 const main=$('#app');
 if(drag?.offset&&main.animate&&!reduced())main.animate([{transform:main.style.transform},{transform:'translate3d(0,0,0)'}],{duration:210,easing:'ease-out'});
 main.style.transform='';drag=null;
}
document.addEventListener('touchstart',e=>{
 if(drag)releaseDrag();
 if(e.touches.length!==1||page==='Tetapan'||e.target.closest('dialog,input,textarea,select,article,nav,header,[contenteditable]'))return;
 const t=e.touches[0];
 if(t.clientX<18||t.clientX>innerWidth-18)return;
 drag={x:t.clientX,y:t.clientY,time:e.timeStamp,axis:'',page,atTop:window.scrollY===0,offset:0};
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!drag)return;
 if(e.touches.length!==1||page!==drag.page){releaseDrag();return;}
 const dx=e.touches[0].clientX-drag.x,dy=e.touches[0].clientY-drag.y;
 if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>9)drag.axis=Math.abs(dx)>1.45*Math.abs(dy)?'x':'y';
 if(drag.axis!=='x')return;
 if(e.cancelable)e.preventDefault();
 if(reduced())return;
 stopSlide();
 const order=tabOrder(),valid=order[order.indexOf(page)-Math.sign(dx)];
 drag.offset=Math.sign(dx)*Math.min(Math.abs(dx)*.68,innerWidth*(valid ? .32 : .06));
 $('#app').style.transform='translate3d('+drag.offset+'px,0,0)';
},{passive:false});
document.addEventListener('touchcancel',()=>{if(drag)releaseDrag();},{passive:true});
document.addEventListener('touchend',e=>{
 if(!drag)return;
 const dx=e.changedTouches[0].clientX-drag.x,dy=e.changedTouches[0].clientY-drag.y;
 const order=tabOrder(),target=order[order.indexOf(page)-Math.sign(dx)];
 if(drag.axis==='x'){
  suppressUntil=performance.now()+320;
  const fast=Math.abs(dx)>32&&Math.abs(dx)/Math.max(1,e.timeStamp-drag.time)>.45;
  if(page===drag.page&&target&&(Math.abs(dx)>innerWidth*.18||fast)){
   const offset=drag.offset;drag=null;focusedScriptId='';go(target,'',offset);return;
  }
 }else if(drag.atTop&&dy>85&&dy>Math.abs(dx)*1.5){
  refresh(page==='Skrip'?(cfg.scriptSheet||cfg.sheet?'scripts':'doc'):'sheet');
 }
 releaseDrag();
},{passive:true});
document.addEventListener('click',e=>{
 if(e.detail&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.onclick=e=>{
 const shoot=e.target.closest('[data-shoot]');
 if(shoot){toggleShoot(shoot.dataset.shoot);return;}
 const calendar=e.target.closest('[data-calendar]');
 if(calendar){
  calendarMonth=calendar.dataset.calendarMonth||(dateFilters[page]||today()).slice(0,7);
  renderCalendar();
  $('#calendar-dialog').showModal();
  return;
 }
 const month=e.target.closest('[data-month]');
 if(month){
  moveCalendarMonth(Number(month.dataset.month));
  const next=$('[data-month="'+month.dataset.month+'"]');
  const focusTarget=next.disabled?$('[data-month="-1"]'):next;
  focusTarget.focus();
  return;
 }
 const day=e.target.closest('[data-day]');
 if(day){selectDate(day.dataset.day);return;}
 if(e.target.closest('[data-calendar-close]')){$('#calendar-dialog').close();return;}
 const link=e.target.closest('[data-page]');
 if(link){
  focusedScriptId='';
  go(link.dataset.page,link.dataset.open);
  if(link.dataset.source)$('#'+link.dataset.source).focus();
  return;
 }
 if(e.target.closest('[data-refresh]')){refresh(e.target.closest('[data-refresh]').dataset.refresh);return;}
 const item=e.target.closest('[data-detail],[data-script],[data-sheet-script]');
 if(!item)return;
 const match=makeItems().find(i=>i.key===(item.dataset.detail||item.dataset.script||item.dataset.sheetScript));
 if(!match)return;
 const [date,type,title,owner]=match.row;
 if(item.dataset.sheetScript){openSheetScript(match.row);return;}
  if(item.dataset.script){go('Skrip','',0,date);return;}
 $('#detail-body').textContent=[title,fmt(date),type,owner].filter(Boolean).join(' · ');
 $('#detail-close').textContent=tr('Tutup','Close');
 $('#detail').showModal();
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
 const u=new URL(url),id=u.pathname.match(/^\/spreadsheets\/d\/([\w-]+)/)?.[1];
 if(u.protocol!=='https:'||u.hostname!=='docs.google.com'||!id)throw Error(tr('Semak pautan Google Sheets.','Check your Google Sheets link.'));
 const gid=u.href.match(/[?#&]gid=(\d+)/)?.[1]||'0';
 let data;
 try{
  const body=await readText('https://docs.google.com/spreadsheets/d/'+id+'/gviz/tq?headers=1&gid='+gid,{credentials:'omit',cache:'no-store'});
  data=JSON.parse(body.slice(body.indexOf('{'),body.lastIndexOf('}')+1));
  if(!data.table)throw Error();
 }catch{
  throw Error(tr('Jadual belum dapat dibaca. Semak akses Viewer, tab yang dipilih dan internet.','Could not read the schedule. Check Viewer access, selected tab and internet.'));
 }
 const cols=data.table.cols.map(c=>(c.label||'').trim().toLowerCase());
 const indices=[/tarikh|date|^column 1$/,/jenis konten|jenis kandungan|^jenis video$|kategori|content type|^jenis$/, /topik|topic|tajuk/,/^(?:nama )?(?:host|talent)$/].map(re=>cols.findIndex(x=>re.test(x)));
 if(indices.includes(-1))throw Error(tr('Lajur jadual tidak lengkap. Semak tab Content dan tajuk lajur tarikh, jenis, topik dan host.','Missing schedule columns. Check the Content tab and the date, type, topic and host headers.'));
 const statusCol=cols.findIndex(x=>/^(status shoot|shoot status|status)$/.test(x.replace(/\s+/g,' ')));
 const idCol=cols.findIndex(x=>/^(id|id konten|content id)$/.test(x)),scriptCol=cols.findIndex(x=>/^(pautan skrip|script link)$/.test(x));
 let date='';
 const result=data.table.rows.flatMap(row=>{
  const cell=i=>row.c[i]?.v??row.c[i]?.f??'';
  const [d,k,t,h]=indices.map(cell);
  if(d)date=typeof d==='number'&&d>0&&d<100000?new Date(Date.UTC(1899,11,30)+Math.floor(d)*86400000).toISOString().slice(0,10):parseDate(d);
  if(t&&(!date||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error(tr('Semak tarikh dalam jadual.','Check schedule dates.'));
  if(!t)return [];
  const values=[date,k,t,h].map(String);
  if(idCol!==-1||scriptCol!==-1||statusCol!==-1){
   const link=String(cell(scriptCol));
   values.push(String(cell(idCol)).trim(),validDoc(link)?link:'');
  }
  const value=cell(statusCol);
  const label=String(value).trim().toLowerCase().replace(/\s+/g,' ');
  values[6]=value===true||label==='sudah shoot'?'done':'pending';
  return [values];
 });
 const seen=new Set(),duplicates=new Set();
 for(const row of result){if(row[4]){if(seen.has(row[4]))duplicates.add(row[4]);seen.add(row[4]);}}
 for(const row of result){if(duplicates.has(row[4]))row[4]='';}
 return result;
}
async function save(event){
 event.preventDefault();
 const sheet=$('#sheet').value.trim(),scriptSheet=$('#doc').value.trim(),button=event.target.querySelector('button');
 button.disabled=true;
 $('#msg').textContent=tr('Menyemak pautan…','Checking links…');
 try{
  if(waiting)throw Error(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));
  if(!validSheetLink(sheet)||(scriptSheet&&!validSheetLink(scriptSheet)))throw Error(tr('Semak pautan Google Sheets.','Check Google Sheets links.'));
  const ticket=++saveRequest;
  const next=await loadSheet(sheet);
  if(!next.length&&rows.length)throw Error(tr('Jadual kosong. Sumber lama dikekalkan.','Empty schedule. Previous source retained.'));
  const sid=(scriptSheet||sheet).match(/\/spreadsheets\/d\/([\w-]+)/)[1];
  const scripts=scriptSheet?await readScripts(sid):null;
  if(ticket!==saveRequest)return;
  if(waiting)throw Error(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));
  const settings={...cfg,sheet,scriptSheet,doc:''},changes={settings,rows:next,sheetSync:Date.now()};
  if(scripts||sid!==sheetId())Object.assign(changes,{sheetScripts:scripts||{},scriptSheetSync:scripts?Date.now():0});
  commit(changes);
  ++refreshId;++scriptRequest;
  cfg=settings;rows=next;sheetScripts=changes.sheetScripts||sheetScripts;
  sheetFailed=scriptsFailed=false;
  host=kind=status=query='';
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
  try{if(!quiet&&cfg.sheet)await refresh('sheet',true);const result=await loadSheetScripts();if(!result)return;if(page==='Skrip'&&result==='changed')render();if(!quiet)showNotice('Skrip Google Sheets dikemas kini.');}catch(error){if(!quiet)showNotice('Sync skrip gagal: '+error.message);}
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
  const changed=JSON.stringify(rows)!==JSON.stringify(next);
  rows=next;sheetFailed=false;health();
  if(page==='Utama'||page==='Konten'||(page==='Skrip'&&changed))render();
 }catch(error){
  if(id===refreshId){sheetFailed=true;health();}
  if(id===refreshId&&!quiet)showNotice(error.message);
 }
}
let noticeTimer;
function showNotice(message){
 const node=$('#notice');
 node.textContent=message;
 if(typeof clearTimeout==='function'){
  clearTimeout(noticeTimer);
  if(message)noticeTimer=setTimeout(()=>{if(node.textContent===message)node.textContent='';},6000);
 }
}
async function showScripts(id){
 const box=$('#scripts'),cached=get('scriptCache',{}),saved=get('scriptTabs',{});
 if(!box||(saved.document===id&&saved.tabs?.length))return;
 const hasCache=cached.id===id&&cached.body;
 if(!hasCache)box.textContent=tr('Memuatkan skrip…','Loading scripts…');
 try{
  const body=await readText('https://docs.google.com/document/d/'+id+'/export?format=txt',{cache:'no-store'});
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
 if(page==='Skrip'&&scriptDay!==today()){
  setScriptDate();render();
  if($('#calendar-dialog').open)renderCalendar();
  refreshSources(true);
  return;
 }
 if((page==='Utama'||page==='Konten')&&listDate!==today()){render();refreshSources();}
}
document.addEventListener('visibilitychange',refreshListDate);
globalThis.addEventListener?.('pageshow',refreshListDate);
setInterval(refreshListDate,15000);
render();
if(cloud)cloud.observe(user=>{
 staff=user;authLoading=false;showNotice('');render();
});
let lastAttempt=0;
function refreshSources(force=false){
 if(document.hidden||(!force&&Date.now()-lastAttempt<300000))return;
 lastAttempt=Date.now();
 if(cfg.sheet)refresh('sheet',true);
 if(sheetId()&&!cfg.doc)refresh('scripts',true);
}
globalThis.addEventListener?.('online',()=>refreshSources(true));
document.addEventListener('visibilitychange',()=>refreshSources());
globalThis.addEventListener?.('pageshow',()=>refreshSources());
refreshSources(true);

function exportBackup(){
 return JSON.stringify({format:1,cache:{rows,sheetScripts,sheetSync:get("sheetSync",0),scriptSheetSync:get("scriptSheetSync",0)},checklist,settings:cfg,preferences:{lang:prefs.lang,theme:prefs.theme,uiStyle:prefs.uiStyle}});
}
function backupResult(ok){
 showNotice(ok?tr('Sandaran disimpan.','Backup saved.'):tr('Sandaran gagal diproses.','Could not process the backup.'));
}
function restoreBackup(raw){
 try{
  if(waiting){showNotice(tr('Tunggu sync selesai dahulu.','Wait for pending sync.'));return;}
  const data=JSON.parse(raw);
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
   host=kind=status=query='';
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
  const settings={sheet,doc,scriptSheet},preferences={
   lang:data.preferences.lang==='en'?'en':'ms',
   theme:themes.some(([id])=>id===data.preferences.theme)?data.preferences.theme:'forest',
   uiStyle:uiStyles.some(([id])=>id===data.preferences.uiStyle)?data.preferences.uiStyle:'prism'
  };
  const changes={settings,preferences,checklist:data.checklist??checklist};
  const changed=sheet!==cfg.sheet||doc!==cfg.doc||scriptSheet!==(cfg.scriptSheet||'');
  if(changed)Object.assign(changes,{rows:[],sheetScripts:{},scriptCache:{},scriptTabs:{},sheetSync:0,scriptSheetSync:0,docSync:0});
  if(data.cache!==undefined){
   const c=data.cache;
   if(!validRows(c.rows)||!validScripts(c.sheetScripts)||!Number.isFinite(c.sheetSync)||!Number.isFinite(c.scriptSheetSync)||
    (c.sheetScripts.sheet&&c.sheetScripts.sheet!==(scriptSheet||sheet).match(/\/spreadsheets\/d\/([\w-]+)/)?.[1]))throw Error();
   if(changed||!rows.length||c.sheetSync>=get('sheetSync',0))Object.assign(changes,{rows:c.rows,sheetSync:c.sheetSync});
   if(changed||!sheetScripts.items||c.scriptSheetSync>=get('scriptSheetSync',0))Object.assign(changes,{sheetScripts:c.sheetScripts,scriptSheetSync:c.scriptSheetSync});
  }
  commit(changes);
  ++refreshId;++scriptRequest;++saveRequest;
  cfg=settings;checklist=changes.checklist;Object.assign(prefs,preferences);
  rows=changes.rows??rows;sheetScripts=changes.sheetScripts??sheetScripts;
  sheetFailed=scriptsFailed=false;host=kind=status=query='';
  render();
  showNotice(tr('Sandaran dipulihkan.','Backup restored.'));
  refreshSources(true);
 }catch{backupResult(false);}
}
