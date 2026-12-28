// Disposable mobile contexts share no profile or real checklist data.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {existsSync}=require('node:fs');
const prior='mychecklist/MyChecklist-1.3.0.apk';
const sample=[
 ['Kemeja putih','kemeja-putih',2],['Seluar slack','slack-hitam',2],['Kasut kulit','kasut-kulit'],
 ['Kasut sukan','kasut-sukan'],['Stokin','stokin',4],['Tali pinggang','tali-pinggang'],
 ['Baju batik','batik'],['Seluar trek','seluar-trek',2],['Kemeja-T','polo',3],['Tuala','tuala'],
 ['Songkok','songkok'],['Samping','samping']
];
const folder={id:'sample01',name:'AADK',icon:'aadk-rata',pin:false,closed:[],items:Array.from({length:57},(_,index)=>{
 const [name,icon,q=1]=sample[index]||['Barang '+index,3];
 return {id:'test_'+index,name,icon,q,cat:index<12?'Pakaian':'Keperluan',done:index===32};
})};
module.exports=async function compact(browser,url,engine){
 async function inspect(legacy){
  const page=await browser.newPage({viewport:{width:360,height:736},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'ms-MY',serviceWorkers:'block'});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  try{
   if(legacy){
    // Compare against the bundled previous release under the same screen and font metrics.
    for(const file of ['app.js','model.js','style.css']){
     const body=execFileSync('unzip',['-p',prior,'assets/'+file]);
     await page.route(url+file,route=>route.fulfill({body,contentType:file.endsWith('.js')?'application/javascript':'text/css'}));
    }
   }
   await page.goto(url);
   await page.locator('.hero').waitFor();
   await page.evaluate(async f=>{
    const store=await import('./store.js');
    await store.save([f],null,e=>{throw e});
    await store.flush();
   },folder);
   await page.reload();
   await page.locator('[data-a="open:sample01"]').tap();
   await page.locator('header').waitFor();
   await page.evaluate(()=>document.fonts.ready);
   // Wait only for geometry-changing transitions. An offscreen child layer
   // skipped by content-visibility can keep a finished promise pending.
   const settle=async()=>{
    await page.waitForFunction(()=>{
     const layers=document.querySelectorAll('.page,.list,.slider,.slider>div');
     return [...layers].every(el=>el.getAnimations().every(a=>a.playState!=='running'&&!a.pending))
      &&getComputedStyle(document.querySelector('.page')).transform==='none'
      &&getComputedStyle(document.querySelector('.list')).transform==='none';
    },null,{timeout:5000});
   };
   await settle();
   const geometry=()=>page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const list=rect('.list');
    return {head:rect('header').height,top:list.top,
     full:[...document.querySelectorAll('.item')].filter(el=>{
      const r=el.getBoundingClientRect();return r.top>=list.top&&r.bottom<=list.bottom+.1;
     }).length,box:rect('.tick').width,height:rect('.tick').height};
   });
   const shot=label=>page.screenshot({path:'build/qa/'+engine+'-compact-'+label+'.png'});
   const initial=await geometry();
   console.log('360x736',legacy?'previous':'current',initial);
   await shot(legacy?'old':'new');
   if(legacy)return initial;
   assert.ok(initial.head<=102 && initial.full>=9 && initial.box>=44 && initial.height>=44);
   assert.equal(await page.locator('.percent').textContent(),'2%');
   const retained=await page.evaluate(()=>{
    const head=document.querySelector('header'),strip=document.querySelector('.filters');
    const buttons=strip.querySelectorAll('button');
    for(const n of [1,2,0,2,1])buttons[n].click();
    return [head.isConnected,strip.isConnected,buttons[1].getAttribute('aria-pressed'),document.querySelectorAll('.tick').length];
   });
   assert.deepEqual(retained,[true,true,'true',56]);
   await settle();
   assert.ok(Math.abs((await geometry()).top-initial.top)<.5,'filter shift must stay below half a pixel');
   await shot('pending');
   const tick=page.locator('.tick');
   await tick.nth(2).tap();await page.locator('#toast button').tap();
   assert.equal(await tick.count(),56);
   assert.equal(await page.locator('.catCount').first().getAttribute('data-count'),'12');
   await page.locator('[data-a="filter:0"]').tap();
   await settle();
   const y=()=>page.locator('.list').evaluate(el=>el.scrollTop);
   console.log('Filter scroll after rapid taps',await y());
   const yBefore=await y();
   const target=await tick.nth(1).boundingBox();
   assert.ok(target&&target.y>initial.top&&target.y+target.height<650);
   await page.touchscreen.tap(target.x+target.width/2,target.y+target.height/2);
   assert.equal(await page.locator('.percent').textContent(),'4%');
   assert.equal(await page.locator('.overview .progress').getAttribute('aria-valuenow'),'4');
   await settle();
   console.log('Filter scroll after check',await y());
   assert.equal(await y(),yBefore);
   await shot('checked');
   const pulse=await tick.first().evaluate(el=>{
    el.click();el.click();
    const running=el.nextElementSibling.getAnimations().filter(a=>a.playState==='running'&&a.effect.getKeyframes().some(k=>/rotateX|perspective|matrix3d/.test(k.transform)));
    return [el.checked,running.length];
   });
   assert.deepEqual(pulse,[false,1]);
   await settle();
   const position=await page.evaluate(()=>{
    const list=document.querySelector('.list');
    list.scrollTop=289;
    const before=list.scrollTop;
    for(const n of [2,1,0])document.querySelector('[data-a="filter:'+n+'"]').click();
    return [before,list.scrollTop];
   });
   console.log('Mid-list scroll before and after',position);
   assert.ok(position[0]>200&&Math.abs(position[0]-position[1])<2,'preserve scroll position between filters');
   await settle();
   for(const [width,height] of [[320,568],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>{
     const head=document.querySelector('header'),items=[...head.querySelectorAll('button')];
     return head.scrollWidth<=head.clientWidth+1&&items.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)
      &&document.querySelector('.list').clientHeight>100;
    }));
   }
   assert.deepEqual(errors,[]);
   return initial;
  }finally{await page.close()}
 }
 const before=existsSync(prior)?await inspect(true):null;
 const after=await inspect(false);
 if(before)assert.ok(after.head<before.head*.6&&after.full>=before.full+2);
 console.log('PASS compact header, stable filters, 3D tap interruption, visible rows and touch target sizes');
};
