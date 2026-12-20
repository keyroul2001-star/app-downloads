// Public files only. No browser storage or private data leaves the device.
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {VERSION} from '../../docs/mychecklist/model.js';
import assert from 'node:assert/strict';
const hash=data=>createHash('sha256').update(data).digest('hex');
const raw='https://raw.githubusercontent.com/keyroul2001-star/app-downloads/main/mychecklist/';
const site='https://keyroul2001-star.github.io/app-downloads/mychecklist/';
const assets=(await readdir('docs/mychecklist',{recursive:true})).filter(f=>/\.(?:js|ttf|svg|png|webp|webmanifest|html|css)$/.test(f));
const urls=[
  [raw+'latest.json','mychecklist/latest.json'],
  [raw+'latest.json?check='+Math.floor(Date.now()/60000),'mychecklist/latest.json'],
  [raw+'MyChecklist-'+VERSION+'.apk','mychecklist/MyChecklist-'+VERSION+'.apk'],
  ...assets.map(f=>[site+(f==='index.html'?'':f),'docs/mychecklist/'+f])
];
const pending=new Map(urls);
for(let i=0;i<16 && pending.size;i++){
 await Promise.all([...pending].map(async([url,path])=>{
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'});
   if(!res.ok)throw Error(String(res.status));
   if(hash(Buffer.from(await res.arrayBuffer()))!==hash(await readFile(path)))throw Error('bytes not current');
   pending.delete(url);console.log('PASS deployed',url);
  }catch(e){console.log('Waiting for',path,e.message)}
 }));
 if(pending.size)await new Promise(ok=>setTimeout(ok,15000));
}
assert.equal(pending.size,0,'Files still pending: '+[...pending.values()].join(', '));

// A fresh, disposable profile also verifies the service worker scope at the
// real subdirectory, HTTPS, and the actual MIME types returned by Pages.
const {chromium}=await import('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 p.setDefaultTimeout(25000);
 await p.goto(site);
 await p.locator('[data-a="use:0"]').tap();
 await p.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/mychecklist/sw.js'));
 assert.equal(await p.evaluate(async()=>(await import('./model.js')).VERSION),VERSION);
 const check=p.locator('.tick').first();
 await check.tap();
 await p.evaluate(async()=>await (await import('./store.js')).flush());
 await p.context().setOffline(true);
 await p.reload();
 await check.waitFor();
 assert.equal(await check.isChecked(),true);
 assert.match(await p.locator('.overview .status').textContent(),/1\/6/);
 await p.locator('[data-a=add]').tap();
 await p.locator('[name=name]').fill('Kasut Kulit');
 await p.locator('#categoryButton').tap();
 const choices=p.locator('#categoryPanel .catOption');
 assert.equal(await choices.count(),144);
 assert.equal(await choices.first().textContent(),'Kasut');
 await choices.first().tap();
 assert.equal(await p.locator('[name=cat]').inputValue(),'Kasut');
 assert.equal(await p.locator('.iconDetails span').textContent(),'Kasut kulit');
 console.log('PASS 144 offline category choices on the published site');
 assert.equal(await p.locator('.choice').count(),219);
 await p.locator('[data-a=iconSearch]').tap();
 await p.locator('#iconQuery').fill('AADK');
 assert.equal(await p.locator('.choice:visible').count(),2);
 await p.getByRole('button',{name:'AADK 3D',exact:true}).tap();
 await p.locator('.choice[aria-pressed=true] img.badge').evaluate(img=>img.decode());
 console.log('PASS published app has 219 icons and both AADK options available offline');
 console.log('PASS published Pages app opened, saved and reloaded offline');
}finally{await browser.close()}
