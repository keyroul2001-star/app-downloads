const url=path=>new URL(path,self.registration.scope).href;
const hash=async res=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
const assets=new Map(Object.entries(HASHES).map(([key,value])=>[url(key),value]));
async function getFile(path,sum){
 const res=await fetch(path+'?v='+sum.slice(0,14),{cache:'no-store',redirect:'error'});
 if(!res.ok||await hash(res)!==sum)throw Error('Incomplete update');
 return res;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const files=await Promise.all([...assets].map(async ([path,sum])=>[path,await getFile(path,sum)]));
 const cache=await caches.open(KEY);
 try{for(const [path,res] of files)await cache.put(path,res)}catch(err){await caches.delete(KEY);throw err}
})()));
self.addEventListener('message',e=>{
 if(e.data?.type==='INFO')e.source.postMessage({type:'INFO',...META});
 if(e.data?.type==='USE')e.waitUntil((async()=>{
  const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
  if(clients.some(c=>c.id!==e.source.id&&c.url.startsWith(self.registration.scope))){e.source.postMessage({type:'OPEN_TABS'});return}
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('mychecklist-cache-')&&key!==KEY)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 u.search='';u.hash='';
 const path=u.href===url('./')?url('index.html'):u.href;
 if(!assets.has(path))return;
 e.respondWith((async()=>{
  const c=await caches.open(KEY);
  const hit=await c.match(path);if(hit)return hit;
  const res=await getFile(path,assets.get(path));await c.put(path,res.clone());return res;
 })());
});
