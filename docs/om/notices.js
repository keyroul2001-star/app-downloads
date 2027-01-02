'use strict';

// All dates are in Kuala Lumpur. Neither acknowledgement goes into backups or team data.
globalThis.omNotices=(()=>{
 const launch='2027-01-10',letterKey='om.letter.20270110',formKey='om.forms.ack',systemKey='om.forms.notified';
 const memory=new Map();
 const read=key=>{if(memory.has(key))return memory.get(key);try{return localStorage.getItem(key);}catch{return null;}};
 function remember(key,value){
  try{localStorage.setItem(key,value);memory.delete(key);}catch{memory.set(key,value);storageWarning=true;health();}
 }
 const columns=[
  ['Tarikh Rancang','Jenis Konten','Topik / Produk','Nama Host','Content ID'],
  ['Content ID','Tajuk Skrip','Skrip Penuh','Nota']
 ];
 function sheetExample(number){
  const headings=columns[number],title=number?'SKRIP KONTEN':'PLAN KONTEN';
  const example=number?['OM-0001',tr('Promosi susu','Milk offer'),tr('Jom tengok tawaran hari ini!','See today’s offer!'),tr('Pilihan','Optional')]:
   ['27/01/2027','Video',tr('Promosi susu','Milk offer'),'Alya','OM-0001'];
  return `<section class="om-table"><h4>${title}</h4><table aria-label="${title}"><thead><tr><th>${tr('Lajur','Column')}</th><th>${tr('Contoh','Example')}</th></tr></thead><tbody>
    ${headings.map((label,i)=>`<tr><th scope="row">${label}</th><td>${example[i]}</td></tr>`).join('')}
   </tbody></table><button class="om-copy" type="button" data-copy-header="${number}">${icon('content')}${tr('Salin tajuk lajur','Copy column headers')}</button><div role="status"></div></section>`;
 }
 function guide(){
  return `<div class="om-guide">
   <h3>${tr('1. Sediakan dua tab','1. Prepare two tabs')}</h3>
   <p>${tr('Paling mudah, buat salinan fail OM sedia ada. Jika bermula dari kosong, buat dua tab di bawah. Salin tajuk lajur dan tampal di A1 bagi setiap tab.','Make a copy of the current OM workbook, or create the two tabs below. Copy the headers into cell A1 of each new tab.')}</p>
   ${sheetExample(0)}
   <p>${tr('Isi satu baris untuk setiap video. Masukkan tarikh sebenar dan sekurang-kurangnya satu konten. Jika guna templat OM lama, kekalkan tajuk jadual pada baris 5.','Use one row per video, with a valid date and at least one scheduled item. In the existing OM template, keep the schedule headers on row 5.')}</p>
   ${sheetExample(1)}
   <p>${tr('Gunakan baris 1 untuk tajuk skrip. Tulis skrip dari pembukaan hingga ajakan bertindak dalam satu sel Skrip Penuh. Lajur Nota tidak wajib.','Keep script headers in row 1. Put the entire script, from hook to call to action, in a single Skrip Penuh cell. Nota is optional.')}</p>
   <aside><strong>${tr('Padankan Content ID','Match the Content ID')}</strong>
    <p>${tr('Contoh di atas menggunakan OM-0001 pada kedua-dua tab untuk video yang sama. Gunakan ID unik bagi setiap video baharu seperti OM-0002. Kekalkan ID lama walaupun tajuk berubah. Jangan ulang ID dalam tab yang sama.','OM-0001 identifies the same video on both tabs. Give each new video a unique ID such as OM-0002. Keep the ID when renaming a video. Never repeat an ID within a tab.')}</p></aside>
   <h3>${tr('2. Semak akses fail','2. Check access')}</h3>
   <p>${tr('Aplikasi perlu boleh membaca fail tanpa log masuk Google. Untuk fail konten yang dibenarkan berkongsi, pilih Share → General access → Anyone with the link → Viewer. Uji pautan dalam tetingkap peribadi.','OM needs to read the file without signing into Google. For approved workbooks, choose Share → General access → Anyone with the link → Viewer. Test the link in a private window.')}</p>
   <p>${tr('Sesiapa yang menerima pautan boleh membaca seluruh fail. Asingkan maklumat sulit dan rekod peribadi staf.','Anyone with the link can read the whole workbook. Keep confidential information and staff records in a separate file.')}</p>
   <h3>${tr('3. Sambungkan kepada pasukan','3. Connect the team')}</h3>
   <ol>
    <li>${tr('Buka Sheets dalam pelayar. Pilih PLAN KONTEN dan salin alamat tab yang mengandungi','Open Sheets in a browser. Select PLAN KONTEN and copy the tab address containing')} <code>gid=</code>. ${tr('Ulang untuk SKRIP KONTEN. Bagi fail yang sama, nombor gid mesti berbeza.','Repeat for SKRIP KONTEN. The gid values of two tabs in one file must differ.')}</li>
    <li>${tr('Log masuk melalui Sync Pasukan. Pastikan status Pasukan · Bersambung. Buka Sumber Konten.','Sign in through Team Sync and check for Team · Connected. Open Content Sources.')}</li>
    <li>${tr('Tampal pautan PLAN KONTEN di ruang Konten dan SKRIP KONTEN di ruang Skrip. Tekan','Paste PLAN KONTEN into Content and SKRIP KONTEN into Script. Tap')} <b>${tr('Simpan untuk pasukan','Save for team')}</b>. ${tr('Cukup seorang sahaja. Semua peranti ikut pautan baharu apabila bersambung.','Only one person needs to do this. Other devices update when online.')}</li>
    <li>${tr('Pilih tarikh contoh pada tab Konten dan buka skripnya. Jika gagal, semak akses fail, gid, tajuk lajur dan ID yang sepadan.','Select the scheduled date in Content and open its script. If it fails, check sharing, tab IDs, headers and matching Content IDs.')}</li>
   </ol>
   <p>${tr('Status shoot diasingkan mengikut fail dan tab jadual. Tukar pautan skrip sahaja untuk mengekalkan status jadual yang sama. Aplikasi tidak mengubah Google Sheets.','Shoot status is separate for each schedule file and tab. A script-only change keeps the schedule status. OM never edits Sheets.')}</p>
   <button type="button" class="action secondary" data-open-group="sources">${tr('Buka Sumber Konten','Open Content Sources')}</button></div>`;
 }
 const heart='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 21C4 15 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-2 7-10 13Z"/></svg>';
 function calendarChoice(){
  return `<p>${tr('Tambah sekali ke Kalendar supaya peringatan tetap berbunyi walaupun PWA ditutup. Pilih Tambah dan pastikan amaran acara dihidupkan.','Add this recurring event once to Calendar for alerts while the PWA is closed. Choose Add and enable event alerts.')}</p>
    <a class="action secondary" href="./om-27.ics" target="_blank" rel="noopener">${tr('Tambah ke Kalendar','Add to Calendar')}</a>
    <p class="note">${tr('Jika fail dimuat turun, buka om-27.ics dalam Kalendar.','If downloaded, open om-27.ics in Calendar.')}</p>`;
 }
 function reminders(){
  const native=`<p>${tr('Benarkan notifikasi OM untuk menerima peringatan walaupun app ditutup.','Allow OM notifications to receive reminders even when the app is closed.')}</p><a class="action secondary" href="/forms-notifications">${tr('Tetapan notifikasi Android','Android notification settings')}</a>`;
  return `<div class="om-reminders"><div class="om-date"><b>27</b><div><strong>${tr('Setiap bulan','Every month')}</strong><small>${tr('9 pagi · Waktu Malaysia','9 am · Malaysia time')}</small></div></div>
    <p>${tr('Lengkapkan borang OT, borang cuti dan MC bulan ini. Peringatan dalam app muncul pada 27 haribulan.','Complete this month’s OT and leave forms and submit any MCs. An in-app reminder appears on the 27th.')}</p>
    ${webApp?calendarChoice():native}
    ${webApp&&'Notification' in globalThis&&navigator.serviceWorker?`<button type="button" class="om-copy" id="om-web-opt"></button><p id="om-web-state" class="note" role="status"></p>`:''}</div>`;
 }
 function settings(){
  return group('guide',tr('Panduan Google Sheets','Google Sheets guide'),tr('Struktur, contoh dan cara sambung','Columns, examples and setup'),'content',guide())+
   group('forms',tr('Peringatan borang','Form reminders'),tr('27 haribulan · OT, cuti dan MC','27th · OT, leave and MC'),'calendar',reminders());
 }
 async function copyHeader(button){
  const text=columns[Number(button.dataset.copyHeader)].join('\t');
  const output=button.nextElementSibling;
  output.textContent='';
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true;}catch{
   const box=document.createElement('textarea');
   box.readOnly=true;box.value=text;output.append(box);
   box.focus();box.select();box.setSelectionRange(0,text.length);
   try{ok=document.execCommand('copy');}catch{}
  }
  if(ok)output.textContent=tr('Disalin. Tampal di A1.','Copied. Paste into A1.');
  else output.prepend(tr('Pilih dan salin baris ini.','Select and copy this row.'));
 }
 function bind(container){
  for(const btn of container.querySelectorAll('[data-copy-header]'))btn.onclick=()=>copyHeader(btn);
  for(const btn of container.querySelectorAll('[data-open-group]'))btn.onclick=()=>{
   const target=container.querySelector('details[data-group="'+btn.dataset.openGroup+'"]');
   if(!target.open)target.querySelector('summary').click();
   target.querySelector('summary').focus({preventScroll:true});
   target.scrollIntoView({block:'start'});
  };
  const opt=container.querySelector('#om-web-opt');
  if(opt){
   const report=()=>{
    const enabled=read('om.forms.web')==='yes'&&Notification.permission==='granted';
    opt.textContent=enabled?tr('Matikan notifikasi web','Disable web notifications'):tr('Aktifkan notifikasi web','Enable web notifications');
    $('#om-web-state').textContent=Notification.permission==='denied'?tr('Notifikasi disekat dalam tetapan peranti.','Notifications are blocked by this device.'):
     tr('Pilihan tambahan semasa PWA aktif. Pilih satu kaedah untuk elak dua notifikasi.','Optional while the PWA is open. Choose one method to avoid duplicate alerts.');
   };
   opt.onclick=async()=>{
    if(Notification.permission==='granted'&&read('om.forms.web')==='yes')remember('om.forms.web','no');
    else{
     try{if(await Notification.requestPermission()==='granted')remember('om.forms.web','yes');}
     catch{$('#om-web-state').textContent=tr('Gunakan Kalendar pada peranti ini.','Use Calendar on this device.');return;}
    }
    report();evaluate();
   };
   report();
  }
 }
 function letter(){
  return `<div class="om-photo"><img src="amin-merc.webp" alt="Khairul Al Amin melambai sambil duduk di atas bonet Mercedes perak." width="1120" height="701"><div class="om-caption"><div class="om-salute"><i></i> ONE MART <i></i></div><h2 id="om-letter-heading">Untuk korang, <em>daripada Amin</em></h2></div></div>
   <article class="om-page" lang="ms">
   <div id="om-letter-body">
    <p>assalamualaikum &amp; salam sejahtera daripada <strong>khairul al amin</strong>, waktu korang baca ni <span>amin</span> dah tak ada di <span>one mart</span>.</p>
    <p>Amin minta maaf diatas segala kekhilafan sepanjang <span>amin</span> bersama korang, dan terima kasih diatas tunjuk ajar &amp; moment kita sepanjang bersama,</p>
    <p>hanya apps ini sahaja yang <span>amin</span> mampu untuk memudahkan urusan ex-team <span>amin</span>, <span>amin</span> harap korang jaga &amp; gunakan sebaik mungkin yee..</p>
   </div>
   <div class="om-end" aria-hidden="true"><i></i>${heart}<i></i></div>
   <button type="button" id="om-read">${tr('Saya dah baca · Tutup','I’ve read this · Close')}</button>
   </article>`;
 }
 function forms(date){
  const name=new Intl.DateTimeFormat(tr('ms-MY','en-GB'),{month:'long',year:'numeric',timeZone:'Asia/Kuala_Lumpur'}).format(new Date(date+'T04:00:00Z'));
  return `<div class="om-due-content"><div class="om-date"><b>27</b><div><strong>${esc(name)}</strong><small>${tr('Peringatan bulanan','Monthly reminder')}</small></div></div>
    <h2 id="om-forms-heading">${tr('Dah isi borang bulan ini?','Forms ready for this month?')}</h2>
    <p>${tr('Jangan lupa lengkapkan dan serahkan dokumen yang berkenaan.','Remember to complete and submit the applicable documents.')}</p>
    <ul>${[tr('Borang kerja lebih masa (OT)','Overtime form (OT)'),tr('Borang cuti','Leave form'),tr('Sijil cuti sakit (MC)','Medical certificate (MC)')].map(t=>'<li>'+icon('script')+t+'</li>').join('')}</ul>
    <button type="button" class="action" id="om-read">${tr('Baik, saya ingat','Got it')}</button>
   </div>`;
 }
 let panel=null,timer=0,sending=false;
 function due(date=today()){
  if(date>=launch&&read(letterKey)!=='yes')return 'letter';
  if(date.endsWith('-27')&&read(formKey)!==date.slice(0,7))return 'forms';
  return '';
 }
 function show(kind,date){
  const isLetter=kind==='letter',box=document.createElement('dialog');
  box.id='om-'+kind;
  box.className='om-modal';
  box.setAttribute('aria-labelledby',box.id+'-heading');
  box.setAttribute('closedby','none');
  box.setAttribute('aria-modal','true');
  box.innerHTML=isLetter?letter():forms(date);
  box.oncancel=event=>event.preventDefault();
  box.addEventListener('click',event=>event.stopPropagation());
  box.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();}});
  box.querySelector('button').onclick=()=>{
   if(panel!==box)return;
   remember(isLetter?letterKey:formKey,isLetter?'yes':date.slice(0,7));
   panel=null;box.close();box.remove();
   evaluate();
   if(!panel){
    if(page==='Tetapan')openPanel('settings-dialog');
    if(!webApp&&location.origin==='https://appassets.androidplatform.net'){
     const a=document.createElement('a');a.href='/forms-ready';a.click();
    }
   }
  };
  box.tabIndex=-1;
  document.body.append(box);
  panel=box;box.showModal();box.focus({preventScroll:true});box.scrollTop=0;
 }
 async function notify(date){
  if(!webApp||sending||!date.endsWith('-27')||Date.now()<Date.parse(date+'T09:00:00+08:00')||
     read('om.forms.web')!=='yes'||read(systemKey)===date||globalThis.Notification?.permission!=='granted'||!navigator.serviceWorker)return;
  sending=true;
  try{
   const service=await navigator.serviceWorker.getRegistration();
   if(!service?.active||date!==today())return;
   await service.showNotification(tr('Peringatan borang bulanan','Monthly forms reminder'),{
    body:tr('Jangan lupa isi borang OT, borang cuti dan serahkan MC bulan ini.','Complete your OT and leave forms and submit this month’s MCs.'),
    icon:'logo.png',tag:'om-forms-'+date,data:{omForms:true}
   });
   remember(systemKey,date);
  }catch{/* The in-app reminder stays independent of notification permission. */}
  finally{sending=false;}
 }
 function evaluate(){
  clearTimeout(timer);
  if(document.hidden)return;
  const date=today(),kind=due(date);
  const nine=Date.parse(date+'T09:00:00+08:00'),tomorrow=Date.parse(date+'T00:00:00+08:00')+86400000;
  const next=date.endsWith('-27')&&Date.now()<nine?nine:tomorrow;
  timer=setTimeout(evaluate,Math.max(500,next-Date.now()+150));
  notify(date);
  if(!kind||panel||globalThis.omOpening?.active()||$('#update-dialog')?.open)return;
  show(kind,date);
 }
 function start(){
  document.addEventListener('visibilitychange',evaluate);
  globalThis.addEventListener('pageshow',evaluate);
  globalThis.addEventListener('focus',evaluate);
  globalThis.addEventListener('om-opening-done',()=>{
   evaluate();
   if(!panel&&!webApp&&location.origin==='https://appassets.androidplatform.net'){
    const a=document.createElement('a');a.href='/forms-ready';a.click();
   }
  });
  document.addEventListener('close',event=>{if(event.target.id==='update-dialog')evaluate();},true);
  evaluate();
 }
 return {settings,bind,start,active:()=>!!panel,check:evaluate};
})();
