// Run against the local dev server, with Playwright and Chromium.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const base='http://127.0.0.1:4310/';
(async()=>{
 const executablePath=process.env.USE_LAMBDA_CHROME ? await (await import('@sparticuz/chromium')).default.executablePath() : process.env.CHROMIUM_PATH;
 const browser=await chromium.launch({executablePath});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
  const p=await context.newPage();
  const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});
  p.setDefaultTimeout(7000);
  const click=async a=>p.locator('[data-a="'+a+'"]').first().click();
  const flush=async()=>p.evaluate(async()=>{await (await import('./store.js')).flush()});
  const read=async()=>p.evaluate(async()=>await (await import('./store.js')).read());
  const reopen=async()=>{await flush();await p.reload();await p.waitForSelector('.tick')};
  await p.goto(base);await click('use:0');
  await p.waitForSelector('.tick');await p.evaluate(()=>navigator.serviceWorker.ready);
  for(const n of [100,101]){
   await p.locator('.tick').first().evaluate((b,n)=>{for(let i=0;i<n;i++)b.click()},n);
   await reopen();assert.equal(await p.locator('.tick').first().isChecked(),n!==100);
  }
  console.log('PASS rapid DOM taps 100/101, persisted state');
  await p.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...a){
     const req=put.apply(this,a);
     if(this.name==='meta'){
      IDBObjectStore.prototype.put=put;
      this.transaction.abort();
     }
     return req;
    };
  });
  await p.locator('.tick').first().click();
  await p.locator('#toast button').waitFor();
  assert.equal(await p.locator('.tick').first().isChecked(),true);
  await p.locator('#toast button').click();await reopen();
  assert.equal(await p.locator('.tick').first().isChecked(),false);
  await p.locator('.tick').first().click();await flush();
  console.log('PASS forced transaction abort, restored state and retry');
  await click('add');
  await p.locator('input[name=name]').fill('Draf tidak hilang');
  await p.evaluate(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...a){
    const result=put.apply(this,a);
    if(this.name==='meta'){IDBObjectStore.prototype.put=put;this.transaction.abort()}
    return result;
   };
  });
  await p.locator('form [type=submit]').click();
  await p.getByText('Gagal menyimpan.',{exact:false}).waitFor();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mcl:draft')).name),'Draf tidak hilang');
  await p.locator('#toast button').click();await flush();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mcl:draft'))),null);
  await p.getByText('Draf tidak hilang').click();await click('remove');await flush();
  console.log('PASS draft retained until a successful commit');
  const other=await context.newPage();
  await other.goto(base);
  await other.locator('.hero,.tick').first().waitFor();
  if(await other.locator('.hero').count())await other.locator('.hero').click();
  await other.waitForSelector('.tick',{timeout:6000});
  await click('more');
  await other.locator('.tick').nth(1).click();
  await other.evaluate(async()=>await (await import('./store.js')).flush());
  await click('dismiss');
  await p.waitForFunction(()=>document.querySelectorAll('.tick')[1]?.checked);
  await other.close();
  await p.locator('.tick').nth(1).click();await flush();
  console.log('PASS edits in second window appear after the first window closes its dialog');
  await click('home');await p.waitForTimeout(300);await click('use:1');await flush();
  const folders=await read();assert.equal(folders.length,2);
  const name=async()=>p.locator('.overview h1').textContent();
  await p.waitForTimeout(300);
  const swipe=async points=>{
   const [first,...rest]=points;
   await p.mouse.move(...first);await p.mouse.down();
   for(const pt of rest)await p.mouse.move(...pt);
   await p.mouse.up();
  };
  await swipe([[50,425],[160,423],[305,432]]);await p.waitForTimeout(320);
  assert.equal(await name(),folders[0].name);
  await swipe([[310,450],[90,452],[301,449]]);await p.waitForTimeout(320);
  assert.equal(await name(),folders[0].name);
  await swipe([[310,450],[280,385],[260,315]]);await p.waitForTimeout(320);
  assert.equal(await name(),folders[0].name);
  await p.emulateMedia({reducedMotion:'reduce'});
  for(let i=0;i<200;i++){
   const left=i%2===0;
   await swipe(left?[[302,422],[102,425]]:[[98,450],[288,456]]);
   assert.equal(await name(),folders[left?1:0].name);
  }
  assert.deepEqual(await read(),folders);console.log('PASS 200 swipes, reversal, diagonal scroll, no unintended ticks');
  await p.waitForTimeout(150);await click('home');await p.waitForTimeout(250);
  const backup=async()=>{
   await click('settings');
   const done=p.waitForEvent('download');await click('save');
   return JSON.parse(await fs.readFile(await (await done).path(),'utf8'));
  };
  const original=await backup();assert.deepEqual(original.folders,folders);
  await click('settings');await p.setInputFiles('#restore',{name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{"format":1,"folders":[{}]}')});
  await p.getByText('Fail tidak sah').waitFor();await click('dismiss');await p.waitForTimeout(250);assert.deepEqual(await read(),folders);
  console.log('PASS rejected damaged backup');
  const restore=async obj=>{
   await click('settings');await p.setInputFiles('#restore',{name:'MyChecklist.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
   await p.waitForSelector('#panel [data-a="ok"]');await click('ok');await flush();await p.waitForSelector('.hero');
  };
  const big={format:1,folders:Array.from({length:100},(_,i)=>({
   id:'folder'+i,name:'Folder '+i,icon:i%12,pin:false,closed:[],
   items:Array.from({length:i===0?1000:i<=90?91:90},(_,j)=>({
    id:'item_'+i+'_'+j,name:'Barang '+i+' '+j,cat:'Kategori '+Math.floor(j/100),done:false,q:j%5+1,icon:j%12
   }))
  }))};
  assert.equal(big.folders.reduce((n,f)=>n+f.items.length,0),10000);
  await restore(big);
  await p.locator('.hero').click();await p.waitForSelector('.tick');
  await p.locator('.tick').first().click();await reopen();
  assert.match(await p.locator('.status').textContent(),/1\/1000/);
  // Exercise native wheel scrolling and reverse a large group without
  // recreating the other 900 rows. Use real layout, not a fixed row height.
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.mouse.move(184,460);
  await p.mouse.wheel(0,980);
  await p.waitForFunction(()=>document.querySelector('.list').scrollTop>450);
  assert.equal(await name(),'Folder 0');
  await p.evaluate(()=>document.querySelector('.list').scrollTo(0,0));
  await p.waitForFunction(()=>document.querySelector('.list').scrollTop===0);
  const group=p.locator('.cat button').first();
  const verify=await p.evaluate(async()=>{
   const button=document.querySelector('.cat button'),list=document.querySelector('.list');
   const rows=document.getElementById(button.getAttribute('aria-controls'));
   const other=list.querySelectorAll('.catBody')[1];
   button.click();await Promise.all(rows.getAnimations().map(a=>a.finished));
   await new Promise(requestAnimationFrame);
   const closed=rows.hidden&&rows.inert;
   button.click();await Promise.all(rows.getAnimations().map(a=>a.finished));
   await new Promise(requestAnimationFrame);
   return [closed,other.isConnected,!rows.hidden&&!rows.inert,list.scrollTop,rows.querySelectorAll('.item').length,rows.offsetHeight>list.clientHeight];
  });
  assert.deepEqual(verify,[true,true,true,0,100,true]);
  await p.emulateMedia({reducedMotion:'reduce'});
  await group.evaluate(btn=>btn.click());
  assert.equal(await p.locator('.catBody').first().evaluate(el=>el.hidden&&!el.getAnimations().length),true);
  await group.evaluate(btn=>btn.click());
  await flush();
  console.log('PASS native scroll, long groups, adjacent rows, reduced motion and repeated toggles');
  await click('home');await p.waitForTimeout(170);await click('search');
  await p.locator('[type="search"]').fill('Barang 99 89');await p.locator('.searchResults button').first().click();
  assert.equal(await name(),'Folder 99');await click('home');await p.waitForTimeout(300);
  await restore(original);assert.deepEqual((await backup()).folders,original.folders);
  console.log('PASS 100 folders, 10,000 total, 1,000 in first folder, search, backup round-trip');
  await p.context().setOffline(true);await p.reload();await p.waitForSelector('.hero');await p.locator('.hero').click();
  assert.equal(await p.locator('.tick').first().isChecked(),true);
  await p.locator('.tick').first().click();await reopen();
  assert.equal(await p.locator('.tick').first().isChecked(),false);
  assert.deepEqual(errors,[]);console.log('PASS offline reload / edit / reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
