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
  await tap('use:0');await check('0/6');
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
  await form.locator('[name=cat]').fill('Keperluan');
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
 }finally{if(!dev.killed)dev.kill();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
