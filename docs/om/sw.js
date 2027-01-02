const version='om-ios-1.13.2-53742d229d44';
const root=self.registration.scope;
const shell=["amin-merc.webp","notices.css","notices.js","om-27.ics","app.css","app.js","apple-touch-icon.png","body.woff","om-studio.webp","creator.webp","heading.woff","icon-512.png","index.html","ios.js","logo.png","manifest.webmanifest","mark.png","om-title.svg","om-cloud.webp","sky.css","team.js","ui-box.webp","ui-calendar.webp","ui-filter.webp","ui-home.webp","ui-paper.webp","ui-script.webp","ui-settings.webp","ui-tick.webp","ui-video.webp","sky-team.js","host-amin.webp","host-fairuz.webp","host-mimi.webp","host-asraf.webp","opening.js","om-open-113.mp4","om-open-wide-113.mp4","om-grove.webp","om-island-1132.webp","om-road-1132.mp4","om-road-1132.webp"];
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
