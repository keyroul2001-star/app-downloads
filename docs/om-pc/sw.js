'use strict';
const base=self.registration.scope;
const prefix='om-pc-'+new URL(base).pathname+'-';
const version=prefix+'e5111bebc244a903';
const assets={
  "amin-merc.webp": "81c7429877aa503028abf651b07d0b94b7a853b2e40f5ab6f4ac3067f52e03f5",
  "app.css": "1aba2904e97194b140cc3f8bc52cc070a6e914e066c4546833da32a312366b95",
  "board.css": "9faa03f4525b26d9fc1cd543011c6ca037d48335c15bce655a1699d65ae2b1bb",
  "board.js": "8c87febac72fa341cb42e49fb98a48be796843d0d6959d798f6603f3c3eb508e",
  "body.woff": "da72b75f495652145ea5cb23686a3d01bac8e9740961278c2081fc35a1bc06be",
  "core.js": "8b393efa28f2c4f53479c63ef24f4dffa9503a2437b6e6e0743dbfa5fd6e8a94",
  "creator.webp": "48b0e2ec1855b3431c592bfeb5cc058097da26ebff9deeaf2a0393725ba033a4",
  "desktop.css": "0f5962b7d7e17607c1b08991b07df8b6d7175c3093d685e8fff6e72655017da7",
  "desktop.js": "c8cf68dfb3b02d682cd633b100a1db6929e7bef3084df8b657019b40c24aeed9",
  "heading.woff": "6b03f16a44d86d7f94315e6cd8a1cf30672967710fc3e6ac36b689ac58bf68b2",
  "icon-512.png": "4626ed67ed994cbce460ed68be80855add48aadfd0a4c8ddedd6ab2ac35a41dc",
  "index.html": "04079711e0e5dc7ad0cc371381184a05de811aea7623eded6981f10af62c23da",
  "launch.js": "4dd73e9c4c1271b5c0e6021a07843f4f8fb75a9cda222670140bc24f5ebe813e",
  "logo.png": "e4b3e9c1f8e4b8e6a1a946190d237660e6a989b247827f658319bb54816162d7",
  "manifest.webmanifest": "3bd312dbc8064044b4fb351fb2dc31df90db9a376fece90881a0ba1261551dc0",
  "mark.png": "9d706da6502739c2a2e2c8c7071bea4380532933e0fa9dc16782a077339f5fb6",
  "notices.css": "cb88a03ab5f3ba48271aea75aa955f38045f681bbf1a83f1bb5322b27e160aa2",
  "notices.js": "494b11919ee0ba5e990d1216db78f26705f1cd8d3e220df0bd81e18897116046",
  "om-27.ics": "ac9f1628e28dfd88418efd564782ef7ef19678c18a17b6c21364dc9203ae0a7d",
  "om-cloud.webp": "b882bd29a6c501f119fe587d0f9897efc6eb92591f0199da9d0fbc655a614739",
  "om-island.webp": "c8df5653d4a3529750b4572c2676bd48178002ca7508a178abd53e42ab4a4c1c",
  "om-mazda.webp": "a2f9bbf6e7bf5ffb4ef9faf456fac6202480ebec868c9ba38ea6ebae21d89135",
  "om-studio.webp": "7889a85d2a8a833d2f013bc1797b240026887f4cf7dfb27b7e119407a147740e",
  "om-title.svg": "fcb2593f03cfb1cd57059776e99b2cc56f1eb96d8efb94270822864f3afc5b04",
  "platform.js": "a3181be0b4a9e235a772de1397af1abb9e0facad88da04d038b10d9395106f45",
  "sky.css": "d531c00f1bb6dd5feba74f484a3ec3140c3c9754a8977bdd04ac56454a8a1b7c",
  "team.js": "6ae3fc071230cf4871976e0b596a7c58fd1652728ced59cff562e96f72a49bce",
  "ui-calendar.webp": "46f8a1f0950930adc25dc478b628ac599e20e29bf99d03dd93552a9328ec3594",
  "ui-home.webp": "a64d52ed01d9384a6ff9a99cb781e40814c636c3179048cc4ca2c2c1700ea862",
  "ui-script.webp": "fcf136f08c0f9a5d90e8435d58f566c49b640620d995bbd8d592c72c9b2dd99f",
  "ui-settings.webp": "48ca755bfd8ba542494c1335459ba0d7c645eb9eec73ca74425618d52756e9c9",
  "ui-video.webp": "40fd28d0c7f5f1d500a18067d43b570b4ee093721a55cf5ad6906113eb33bc57"
};
const allowed=new Map(Object.entries(assets).map(([name,hash])=>[new URL(name,base).href,hash]));
// Verify the entire local shell before switching versions. Never store requests to Sheets or Firebase.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 const results=await Promise.allSettled([...allowed].map(async ([url,expected])=>{
  const response=await fetch(url,{cache:'reload',credentials:'omit'});
  if(!response.ok||response.redirected)throw Error('Asset missing');
  const sum=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
  const actual=Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
  if(actual!==expected)throw Error('Incomplete release');
  await cache.put(url,response);
 }));
 if(results.some(r=>r.status==='rejected')){await caches.delete(version);throw Error('Incomplete OM Desktop update');}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(!url.href.startsWith(base))return;
 url.hash='';url.search='';
 if(url.href===base)url.pathname+='index.html';
 if(!allowed.has(url.href))return;
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(url.href))||fetch(event.request)));
});
self.addEventListener('notificationclick',event=>{
 if(!event.notification.data?.omForms)return;
 event.notification.close();
 event.waitUntil(self.clients.matchAll({type:'window'}).then(pages=>{
  const current=pages.find(p=>p.url.startsWith(base)&&!new URL(p.url).searchParams.has('demo'));
  return current?current.focus():self.clients.openWindow(base);
 }));
});
