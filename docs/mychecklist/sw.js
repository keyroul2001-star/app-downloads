const HASHES={"app.js":"fbca65fe8b30cf16b88f94242fe0f976016dd9ec866290df3479035fd48a5e07","art/apple.png":"41a4c580d8de951517c1b14d915f14363acb071431676a83853b072716cd9616","art/bag.webp":"30b3e7e6d48c9913ea8a8baddeea82200c3494ba3da35317f62549355056c434","art/bold.ttf":"abd239c92372b976d54b24cf999396873e89883275faa19d72504e49b11b0942","art/folder.webp":"c055db4cd77ff8c7e91c4f4077cd86bdcb213bc1f9dbbe0a5f2ddde90b55de1a","art/icon.png":"468837578ad4a97cf1ac083a1d37ab5f522e7125e19a2bdf4c9c9dfbf7e85eee","art/items.webp":"24a2395a0c0b59ef82564815e11cbb7f7e63d43c9ba83a4a79c42a93181b92b9","art/small.png":"35043edc087d1fd7a5b372e42752ba2ed8d7f1881823d4961aa27bc2f4162cd6","art/travel.webp":"e241cebd8ba32760c3b177938e5dfdfabbb07b85b06f939663ca1b37f256e758","art/ui.svg":"7804e21d94b94ae055b3ce7c016c8e8e53caf7fd4bbaf750c78fd44f1b340085","index.html":"c29e45a3feaa99ea8a67f509a675bc77eeec0fd3a0c4fd47f90441553c75b159","manifest.webmanifest":"4b4bd53b5975531cac2bccbb0ad1b50e5cb9a51ac22fe316d79dd344f36cf1ad","model.js":"0d88deb20a3c73972df076ca3f3b56bac7b2cc084a95ee6c2108f53abdba6873","store.js":"14d4bb00946ba7dbf19a726be0da38db9ad963511084960386c97a9cd01ed44e","style.css":"4120b01fc51fb5fadb008feb9c8859dff5012619595937fc0b756107f4de34ac","update.js":"79e3568f8fd27b9128fd1662619ab752c64329317c690ca311ed39fdba42a1a2"}, META={"version":"1.0.1","build":2,"notes":"Peratus siap kini dipaparkan di sebelah bar kemajuan. Draf dan perubahan senarai lebih terjaga apabila simpanan terganggu atau dua tetingkap dibuka."}, KEY="mychecklist-cache-3af07f431878049";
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
