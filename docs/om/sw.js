const version='om-ios-1.12.0-47916c618ddd';
const root=self.registration.scope;
const shell=["amin-merc.webp","notices.css","notices.js","om-27.ics","app.css","app.js","apple-touch-icon.png","body.woff","om-studio.webp","creator.webp","heading.woff","icon-512.png","index.html","ios.js","logo.png","manifest.webmanifest","mark.png","om-title.svg","om-island.webp","om-mazda.webp","om-cloud.webp","sky.css","team.js","ui-box.webp","ui-calendar.webp","ui-filter.webp","ui-home.webp","ui-paper.webp","ui-script.webp","ui-settings.webp","ui-tick.webp","ui-video.webp","sky-team.js","om-duo.webp","om-truck.webp","host-amin.webp","host-fairuz.webp","host-mimi.webp","host-asraf.webp","om-take-0.webp","om-take-1.webp","om-take-2.webp","om-take-3.webp","om-take-4.webp","om-take-5.webp","om-take-6.webp","om-take-7.webp","om-take-8.webp","om-take-9.webp"];
const urls=new Set([...shell,'staff.webmanifest'].map(file=>new URL(file,root).href));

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

self.addEventListener('notificationclick',event=>{
 if(!event.notification.data?.omForms)return;
 event.notification.close();
 event.waitUntil((async()=>{
  const pages=await self.clients.matchAll({type:'window'});
  const current=pages.find(p=>p.url.startsWith(root));
  if(current)return current.focus();
  return self.clients.openWindow(root);
 })());
});
