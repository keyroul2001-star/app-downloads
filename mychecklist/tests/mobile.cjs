// Synthetic lists only. Never run against a personal browser profile.
const {chromium,webkit}=require('playwright');
const {mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const url='http://127.0.0.1:4342/';
const engine=process.argv[2]||'webkit';
(async()=>{
 const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{}:{executablePath:process.env.CHROMIUM_PATH});
 const dev=spawn(process.execPath,['mychecklist/dev.mjs','--port','4342']);
 try{
  await once(dev.stdout,'data');
  mkdirSync('build/qa',{recursive:true});
  console.log(engine,browser.version(),url);
  await require('./compact.cjs')(browser,url,engine);
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'ms-MY'});
  const errors=[];p.on('pageerror',e=>{console.log(String(e));errors.push(String(e))});
  p.setDefaultTimeout(12000);
  const by=a=>p.locator('[data-a="'+a+'"]').first();
  const tap=async a=>by(a).tap();
  const ticks=p.locator('.tick');
  const status=p.locator('.overview .status');
  const check=async(text)=>assert.ok((await status.textContent()).includes(text),text);
  const shot=async label=>{
   await p.evaluate(()=>document.fonts.ready);
   await p.waitForTimeout(320);
   await p.screenshot({path:'build/qa/'+engine+'-'+label+'.png'});
  };
  const geometry=async()=>{
   const size=await p.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const body=box('#screen'),list=box('.list'),add=box('.foot button'),bottom=box('.filters').bottom;
    return [list.height,list.top-bottom,add.top-list.bottom,body.bottom-add.bottom,document.body.scrollWidth-window.innerWidth];
   });
   console.log('Geometry',p.viewportSize(),size);
   assert.ok(size[0]>=49 && size.slice(1,4).every(n=>n>=-1) && size[4]<=1);
  };
  await p.goto(url);await by('use:0').waitFor();
  await shot('home');
  await p.emulateMedia({reducedMotion:'no-preference'});
  assert.ok(await p.evaluate(()=>{
   const logo=document.querySelector('.brand .logo');
   logo.parentElement.click();logo.parentElement.click();
   return logo.getAnimations().filter(a=>a.playState==='running').length===1;
  }));
  // A separate launch avoids counting a previously cancelled animation while
  // WebKit is still processing a change to the system media preference.
  const quiet=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await quiet.goto(url);await quiet.locator('.brand').waitFor();
  assert.equal(await quiet.evaluate(()=>{
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)throw Error('Media preference not set');
   const logo=document.querySelector('.brand .logo');
   logo.parentElement.click();
   return logo.getAnimations().filter(a=>a.playState==='running').length;
  }),0);
  await quiet.locator('[data-a="use:0"]').tap();
  assert.equal(await quiet.locator('.tick').first().evaluate(el=>{
   el.click();return el.checked&&el.nextElementSibling.getAnimations({subtree:true}).length===0;
  }),true);
  await quiet.close();
  const empty=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await empty.goto(url);
  await empty.locator('[data-a="new"]').tap();
  await empty.locator('form [name=name]').fill('Folder kosong');
  await empty.locator('form button[type=submit]').tap();
  await empty.locator('[data-a="add"]').tap();
  await empty.locator('#categoryButton').tap();
  assert.equal(await empty.locator('.catFilters button').nth(1).evaluate(el=>getComputedStyle(el).textTransform),'uppercase');
  assert.equal(await empty.locator('.catOption').count(),144);
  await empty.locator('#categoryPanel [data-dismiss]').tap();
  await empty.locator('[data-a="cancel"]').tap();
  await empty.close();
  console.log('PASS instant repeat taps and reduced motion on logo and tick');
  await tap('use:0');await check('0/6');
  // Reversals must leave the group and adjacent rows intact and interactive.
  await p.locator('.cat button').first().waitFor();
  assert.equal(await p.locator('.cat button').last().evaluate(el=>getComputedStyle(el).textTransform),'uppercase');
  const motion=await p.evaluate(async()=>{
   const btn=document.querySelector('.cat button'),rows=document.getElementById(btn.getAttribute('aria-controls'));
   const untouched=document.querySelectorAll('.catBody')[1].querySelector('.item');
   btn.click();
   const anim=rows.getAnimations()[0];
   if(!anim)throw Error('No category transition');
   anim.pause();anim.currentTime=anim.effect.getTiming().duration/2;
   const h=rows.offsetHeight,all=rows.firstElementChild.offsetHeight;
   btn.click();await Promise.all(rows.getAnimations().map(a=>a.finished));
   await new Promise(requestAnimationFrame);
   return [h>0&&h<all,btn.getAttribute('aria-expanded'),!rows.inert&&!rows.hidden,untouched.isConnected];
  });
  assert.deepEqual(motion,[true,'true',true,true]);
  const heading=p.locator('.cat button').first();
  await heading.tap();await p.locator('.catBody').first().waitFor({state:'hidden'});
  assert.equal(await heading.getAttribute('aria-expanded'),'false');
  await shot('collapsed');
  await heading.tap();await p.locator('.catBody').first().waitFor();
  console.log('PASS uppercase headings, intermediate height, reversal, collapse and expansion');
  for(const i of [0,1,4])await ticks.nth(i).tap();
  await check('3/6');await check('Baki 3');
  assert.equal(await p.locator('.progress').getAttribute('aria-valuenow'),'50');
  assert.equal(await p.locator('.percent').textContent(),'50%');
  assert.equal(await p.locator('.progress').getAttribute('aria-label'),'Kemajuan 50%');
  await shot('details');
  await ticks.nth(2).tap();await check('4/6');await check('Baki 2');
  assert.equal(await p.locator('.progress').getAttribute('aria-valuenow'),'67');
  assert.equal(await p.locator('.percent').textContent(),'67%');
  assert.equal(await p.locator('.progress').getAttribute('aria-label'),'Kemajuan 67%');
  await ticks.nth(2).tap();await tap('filter:1');await shot('pending');
  assert.equal(await ticks.count(),3);
  await ticks.first().tap();await check('4/6');
  await p.locator('#toast button').tap();await check('3/6');
  assert.equal(await ticks.count(),3);
  for(const [width,height] of [[320,568],[360,740],[430,932],[844,390]]){
   await p.setViewportSize({width,height});
   await geometry();
   if(width===320)await shot('compact');
  }
  await p.setViewportSize({width:390,height:844});
  await tap('more');await tap('copy');await check('0/6');
  await tap('more');await tap('pin');await tap('home');await p.waitForTimeout(280);
  assert.ok((await p.locator('.hero h2').textContent()).includes('salinan'));
  await p.locator('.hero').tap();await tap('add');
  const form=p.locator('form');
  await form.locator('[name=name]').fill('Tuala');
  assert.equal(await form.locator('.iconDetails span').textContent(),'Tuala');
  const openCats=()=>tap('chooseCategory');
  const sheet=p.locator('#categoryPanel'),query=sheet.locator('#categoryQuery');
  await openCats();
  assert.equal(await sheet.locator('.catOption').count(),144);
  assert.equal(await query.evaluate(el=>document.activeElement===el),false);
  await sheet.locator('.catOption[data-value="Keperluan"]').tap();
  assert.equal(await form.locator('[name=cat]').inputValue(),'Keperluan');
  await form.locator('[name=q]').fill('2');
  await form.locator('button[type=submit]').tap();
  await check('0/7');await p.getByText('Tuala × 2').waitFor();
  await p.getByText('Tuala × 2').tap();await tap('remove');
  await check('0/6');await p.locator('#toast button').tap();await check('0/7');
  await tap('more');await tap('remove');await tap('dismiss');await p.waitForTimeout(250);
  await check('0/7');
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.evaluate(async()=>await (await import('./store.js')).flush());
  // Remove the actual network origin. Some automation drivers bypass service
  // workers when simulating offline mode, even for cached top-level documents.
  const exited=once(dev,'exit');
  dev.kill();
  await exited;
  await assert.rejects(fetch(url),/fetch failed/);
  await p.reload();await check('0/7');
  await ticks.first().tap();await check('1/7');
  await p.evaluate(async()=>await (await import('./store.js')).flush());
  await p.reload();await check('1/7');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile touch, filters, undo, copy, pin, quantity, delete/cancel, small screens, offline persistence');
  // The origin is stopped. Every thumbnail, even one never selected before, must be local.
  await tap('add');
  const picker=form.locator('.picker'),name=form.locator('[name=name]');
  const active=picker.locator('.choice[aria-pressed="true"]');
  await name.fill('Kasut sukan');
  assert.equal(await active.getAttribute('aria-label'),'Kasut sukan');
  assert.equal(await picker.locator('.choice').count(),219);
  assert.equal(await picker.locator('.choice .atlas').count(),63);
  assert.equal(await picker.locator('.collection').count(),112);
  await picker.evaluate(async el=>{
   const urls=new Set([...el.querySelectorAll('.choice .collection')].map(n=>n.style.backgroundImage.split('"')[1]));
   if(urls.size!==7)throw Error('Missing 4x4 sheet');
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),checks=new Set();
   for(const url of urls){
    const img=new Image();img.src=url;await img.decode();
    if(img.naturalWidth!==1024||img.naturalHeight!==1024)throw Error('Invalid 4x4 sheet');
    for(let i=0;i<16;i++){
     ctx.clearRect(0,0,64,64);ctx.drawImage(img,i%4*256,Math.floor(i/4)*256,256,256,0,0,64,64);
     const data=ctx.getImageData(0,0,64,64).data;
     if(data.filter((v,n)=>n%4===3&&v>128).length<100)throw Error('Blank icon '+url+' '+i);
     checks.add(canvas.toDataURL());
    }
   }
   if(checks.size!==112)throw Error('Duplicate thumbnail');
  });
  await name.fill('Charger Phone');
  assert.equal(await active.getAttribute('aria-label'),'Pengecas');await shot('charger');
  await name.fill('Ring Light');
  assert.equal(await active.getAttribute('aria-label'),'Lampu cincin');await shot('peranti');
  await picker.getByRole('button',{name:'Gimbal',exact:true}).tap();
  await name.fill('Bawang putih 1kg');
  assert.equal(await active.getAttribute('aria-label'),'Gimbal');
  assert.equal(await picker.locator('.autoPick').getAttribute('aria-pressed'),'false');
  await shot('manual');
  await tap('autoIcon');
  assert.equal(await active.getAttribute('aria-label'),'Bawang putih');
  assert.equal(await picker.locator('.autoPick').getAttribute('aria-pressed'),'true');
  await shot('food');
  await name.fill('Kasut sukan');
  await picker.evaluate(async el=>{
   const urls=new Set([...el.querySelectorAll('.choice .atlas')].map(n=>n.style.backgroundImage.match(/plus\/(\d+)\.webp/)[1]));
   if(urls.size!==7)throw Error('Missing sheet');
   const images=[...el.querySelectorAll('.choice .badge')];
   if(images.length!==2)throw Error('Missing badges');
   for(const n of urls){const img=new Image();img.src='art/plus/'+n+'.webp';images.push(img)}
   await Promise.all(images.map(img=>img.decode()));
   if(images.some(img=>img.naturalWidth!==img.naturalHeight||img.naturalWidth<480))throw Error('Invalid sheet');
  });
  await picker.locator('.choice img.kit').evaluateAll(async imgs=>{
   if(imgs.length!==28)throw Error('Missing icons');
   await Promise.all(imgs.map(img=>img.decode()));
   if(imgs.some(img=>!img.naturalWidth||img.naturalWidth!==img.naturalHeight))throw Error('Invalid icon');
  });
  await shot('clothing');
  for(let group=0;group<15;group++){
   await tap('group:'+group);
   const visible=picker.locator('.choice:visible');
   assert.equal(await visible.count(),[14,14,14,14,14,14,12,11,...Array(7).fill(16)][group]);
   for(const cell of await visible.all()){
    await cell.tap();
    assert.equal(await active.getAttribute('aria-label'),await cell.getAttribute('aria-label'));
   }
  }
  await tap('iconSearch');
  const input=picker.locator('#iconQuery');
  await input.fill('zzzzxy');
  assert.equal(await picker.locator('.iconEmpty').isVisible(),true);
  await input.fill('AaDK');
  assert.equal(await picker.locator('.choice:visible').count(),2);
  await input.press('Enter');
  await picker.getByRole('button',{name:'AADK 3D',exact:true}).tap();
  assert.equal(await active.getAttribute('aria-label'),'AADK 3D');
  assert.equal(await active.isVisible(),true);
  await shot('course');
  await tap('group:2');await shot('essentials');
  for(const [width,height] of [[320,568],[844,390],[390,844]]){
   await p.setViewportSize({width,height});
   assert.ok(await picker.evaluate(el=>{
    const panel=el.closest('dialog');
    return panel.scrollWidth<=panel.clientWidth+1&&[...el.querySelectorAll('.choices:not([hidden]) .choice')].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44);
   }));
  }
  await picker.getByRole('button',{name:'Minyak luka',exact:true}).tap();
  await name.fill('Kemeja putih');
  await tap('group:0');
  assert.equal(await active.getAttribute('aria-label'),'Minyak luka');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mcl:draft')).icon),'minyak-luka');
  await form.locator('button[type=submit]').tap();
  await check('1/8');
  await tap('more');await tap('rename');await tap('group:1');
  await picker.getByRole('button',{name:'Songkok',exact:true}).tap();
  await form.locator('button[type=submit]').tap();
  await p.evaluate(async()=>await (await import('./store.js')).flush());
  await p.reload();await check('1/8');
  assert.equal(await p.locator('.overview img.kit').getAttribute('src'),'art/kit/songkok.webp');
  const custom=p.locator('.itemName:has(img[src="art/kit/minyak-luka.webp"])');
  await custom.tap();
  assert.equal(await active.getAttribute('aria-label'),'Minyak luka');
  assert.equal(await active.isVisible(),true);
  await tap('cancel');
  await p.waitForTimeout(300);
  await tap('more');await tap('rename');await tap('group:3');
  await picker.getByRole('button',{name:'AADK 3D',exact:true}).tap();
  await form.locator('button[type=submit]').tap();
  await tap('add');await name.fill('Bantal leher');
  assert.equal(await active.getAttribute('aria-label'),'Bantal leher');
  await form.locator('button[type=submit]').tap();
  await p.evaluate(async()=>await (await import('./store.js')).flush());
  await p.reload();await check('1/9');
  assert.equal(await p.locator('.overview img.badge').getAttribute('src'),'art/plus/aadk-3d.webp');
  assert.equal(await p.locator('.itemName .atlas').count(),1);
  await shot('aadk');
  assert.deepEqual(errors,[]);
  console.log('PASS 219 offline touch choices, AADK, search, suggestions, draft, manual override, edit and folder after reload');
  // The chooser runs without a network and must not replace the form.
  await tap('add');await name.fill('Kasut Kulit');await form.locator('[name=q]').fill('3');
  await openCats();
  const tiles=sheet.locator('.catOption');
  const labels=await tiles.allTextContents();
  assert.equal(new Set(labels).size,144);
  assert.deepEqual(labels.slice(0,2),['Kasut','Pakaian']);
  await shot('categories');
  for(const [width,height] of [[320,568],[844,390],[390,844]]){
   await p.setViewportSize({width,height});
   assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&
    [...el.querySelectorAll('.catOption')].every(btn=>btn.offsetHeight>=44&&btn.scrollWidth<=btn.clientWidth+1)));
  }
  await sheet.locator('.catFilters button').last().tap();
  assert.equal(await tiles.count(),12);assert.ok((await tiles.allTextContents()).includes('Penternakan'));
  await sheet.locator('.catFilters button').first().tap();
  await tiles.first().tap();
  const cat=form.locator('[name=cat]');
  assert.equal(await cat.inputValue(),'Kasut');
  assert.equal(await name.inputValue(),'Kasut Kulit');
  assert.equal(await form.locator('[name=q]').inputValue(),'3');
  assert.equal(await active.getAttribute('aria-label'),'Kasut kulit');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mcl:draft')).cat),'Kasut');
  await openCats();
  assert.equal(await sheet.locator('[aria-pressed=true].catOption').textContent(),'Kasut');
  await query.fill('DokUMen');assert.equal(await tiles.first().textContent(),'Dokumen');
  assert.equal(await p.evaluate(()=>window.mcBack()),true);
  assert.equal(await cat.inputValue(),'Kasut');assert.equal(await sheet.count(),0);
  await form.locator('button[type=submit]').tap();
  const shoe=p.getByText('Kasut Kulit × 3',{exact:true});
  await shoe.waitFor();
  assert.equal(await shoe.evaluate(n=>n.closest('section').querySelector('.cat').textContent),'Kasut');
  await shoe.tap();
  assert.equal(await name.evaluate(el=>document.activeElement===el),false);
  await openCats();
  await shot('edit-category');
  await sheet.waitFor();
  const special='Kursus & "B" <khas>';
  await query.fill(special);assert.equal(await tiles.count(),0);
  await sheet.locator('.newCat').tap();assert.equal(await cat.inputValue(),special);
  await form.locator('button[type=submit]').tap();
  await p.evaluate(async()=>await (await import('./store.js')).flush());await p.reload();
  await shoe.tap();assert.equal(await cat.inputValue(),special);
  await openCats();await sheet.locator('[data-value=""]').tap();assert.equal(await cat.inputValue(),'');
  await openCats();await sheet.getByRole('button',{name:'Digunakan',exact:true}).tap();
  assert.ok((await tiles.allTextContents()).includes(special));
  await query.fill('kasut');await tiles.first().tap();assert.equal(await cat.inputValue(),'Kasut');
  await openCats();await sheet.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));await p.touchscreen.tap(9,9);await sheet.waitFor({state:'detached'});
  assert.equal(await cat.inputValue(),'Kasut');
  await form.locator('button[type=submit]').tap();
  await p.evaluate(async()=>await (await import('./store.js')).flush());await p.reload();await shoe.waitFor();
  assert.equal(await shoe.evaluate(n=>n.closest('section').querySelector('.cat').textContent),'Kasut');
  assert.deepEqual(errors,[]);
  console.log('PASS 144 offline categories, quick picks, group filters, search, edit, custom labels, clear, cancel, restore and reload');
 }finally{if(!dev.killed)dev.kill();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
