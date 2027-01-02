'use strict';
const base=self.registration.scope;
const prefix='om-pc-'+new URL(base).pathname+'-';
const version=prefix+'4bee6193f89371f3';
const assets={
  "amin-merc.webp": "81c7429877aa503028abf651b07d0b94b7a853b2e40f5ab6f4ac3067f52e03f5",
  "app.css": "1aba2904e97194b140cc3f8bc52cc070a6e914e066c4546833da32a312366b95",
  "board.css": "7e4114f4ca624659218d3c500b045dbbb897c5987d3fd0f882cb5268acbe98c2",
  "board.js": "c3618bc838aac6044364d96ecd84a7048a2391de845d7d35b74190e6e53b2eb9",
  "body.woff": "da72b75f495652145ea5cb23686a3d01bac8e9740961278c2081fc35a1bc06be",
  "core.js": "00cbc00197d565f794c1633a6b300768cc8af750915a0ebe27629b8e75d1db02",
  "creator.webp": "48b0e2ec1855b3431c592bfeb5cc058097da26ebff9deeaf2a0393725ba033a4",
  "desktop.css": "e74a6d5f51127e66a06c1b648e114dc4027ac80020bf071a4225b3aa13027c14",
  "desktop.js": "ad62b59c1877299866db0883451b749d3256b7e20f7c7035d712a640d7b82e2d",
  "heading.woff": "6b03f16a44d86d7f94315e6cd8a1cf30672967710fc3e6ac36b689ac58bf68b2",
  "host-amin.webp": "43ba2532ba3a6528be065242a39d11c8ea00f464ba3e29234724669efc999575",
  "host-asraf.webp": "47f31552c842e344902a4001676fc90bfb021b1b2fa3ee43b4d87a8eb44634b2",
  "host-fairuz.webp": "5ffa55424bdcb9a60fe147b619b3b552bed0ee771c10e56e10f96c0f82dc4aa6",
  "host-mimi.webp": "42822c700150135375bb4db8fd1e17614b83f786b6a0dbe00ddb438bad18c465",
  "icon-512.png": "4626ed67ed994cbce460ed68be80855add48aadfd0a4c8ddedd6ab2ac35a41dc",
  "index.html": "85da05eb3ac14b272778eea216e29ec1c3a3c0ee5f1a101f7129cb9cf32c9d97",
  "launch.js": "4dd73e9c4c1271b5c0e6021a07843f4f8fb75a9cda222670140bc24f5ebe813e",
  "logo.png": "e4b3e9c1f8e4b8e6a1a946190d237660e6a989b247827f658319bb54816162d7",
  "manifest.webmanifest": "3bd312dbc8064044b4fb351fb2dc31df90db9a376fece90881a0ba1261551dc0",
  "mark.png": "9d706da6502739c2a2e2c8c7071bea4380532933e0fa9dc16782a077339f5fb6",
  "notices.css": "cb88a03ab5f3ba48271aea75aa955f38045f681bbf1a83f1bb5322b27e160aa2",
  "notices.js": "aae2fdedecd88d8d432c6c14a4e0de9752130cd5ed5f5a2e33121aa2f22dee52",
  "om-27.ics": "ac9f1628e28dfd88418efd564782ef7ef19678c18a17b6c21364dc9203ae0a7d",
  "om-cloud.webp": "b882bd29a6c501f119fe587d0f9897efc6eb92591f0199da9d0fbc655a614739",
  "om-grove.webp": "2e083f067c6632adbd917aa695432d2a8c73f0e0b036c5640c4d1dff0aa4bd23",
  "om-island-1132.webp": "60c619348e58721cfea6825ef2b1509588b273cf988ca7f0c374cc246c27d475",
  "om-open-113.mp4": "bff97cca97c994f1e6330b7e0f4a4a657744203b1111903d827c4ed544823aec",
  "om-open-wide-113.mp4": "d76ff5a55e7b6819c4364bbbf4b860cabcb6d061aa4dcae14de44b27383e2a7e",
  "om-road-1132.mp4": "3faf815442714540decd6439cf302f1593617556fe2eedccc0d07d58b0a73123",
  "om-road-1132.webp": "64ae5eba49fe866006f7b30186b106d7950e26f71d7a49df84a60a8b2652dcc2",
  "om-studio.webp": "7889a85d2a8a833d2f013bc1797b240026887f4cf7dfb27b7e119407a147740e",
  "om-title.svg": "fcb2593f03cfb1cd57059776e99b2cc56f1eb96d8efb94270822864f3afc5b04",
  "opening.js": "4ecb4c17eba23801e72b6c8a95a5bd6181bf2925c6769253fc09a857d20f63b1",
  "platform.js": "a3181be0b4a9e235a772de1397af1abb9e0facad88da04d038b10d9395106f45",
  "sky-team.js": "f4160812dcd820eb6b2f733dbcb374e23c42cd25b1653d00ccafc8d964b7c024",
  "sky.css": "54fe00fa854005906590cbdcb679e84909595092059b941357cb1efb5b086e95",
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
