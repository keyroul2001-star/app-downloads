const version='om-ios-1.6.3-1';
const shell=['index.html','app.js','team.js','ios.js','logo.png','apple-touch-icon.png','icon-512.png','manifest.webmanifest'];
const root=self.registration.scope;
const urls=new Set(shell.map(f=>new URL(f,root).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('om-ios-')&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 url.search='';url.hash='';
 if(url.href===root)url.pathname+='index.html';
 if(!urls.has(url.href))return;
 e.respondWith(caches.open(version).then(async c=>(await c.match(url.href))||fetch(e.request)));
});
