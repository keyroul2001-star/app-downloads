const version='om-ios-1.6.5-2';
const root=self.registration.scope;
const shell=['index.html','app.css','app.js','team.js','ios.js','logo.png','mark.png',
 'apple-touch-icon.png','icon-512.png','manifest.webmanifest','mart-front.jpg','mart-truck.jpg','mart-delivery.jpg'];
const urls=new Set(shell.map(file=>new URL(file,root).href));

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 try{
  await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
 }catch(error){
  await caches.delete(version);
  throw error;
 }
 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())
  if(name.startsWith('om-ios-')&&name!==version)await caches.delete(name);
 await self.clients.claim();
})()));

self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin)return;
 url.search='';url.hash='';
 if(url.href===root)url.pathname+='index.html';
 if(!urls.has(url.href))return;
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(url.href))||fetch(event.request)));
});
