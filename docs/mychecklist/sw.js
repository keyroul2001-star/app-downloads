const HASHES={"app.js":"3f57ac25fa303e7c6bb54541477861d5a6d80230e339bcb3945363b553ebdb07","art/apple.png":"41a4c580d8de951517c1b14d915f14363acb071431676a83853b072716cd9616","art/bag.webp":"30b3e7e6d48c9913ea8a8baddeea82200c3494ba3da35317f62549355056c434","art/bold.ttf":"abd239c92372b976d54b24cf999396873e89883275faa19d72504e49b11b0942","art/folder.webp":"c055db4cd77ff8c7e91c4f4077cd86bdcb213bc1f9dbbe0a5f2ddde90b55de1a","art/icon.png":"468837578ad4a97cf1ac083a1d37ab5f522e7125e19a2bdf4c9c9dfbf7e85eee","art/items.webp":"24a2395a0c0b59ef82564815e11cbb7f7e63d43c9ba83a4a79c42a93181b92b9","art/kit/alat-tulis.webp":"f20ea06d05e9f2284511b8d98ff5d2fc6a43defd535f099422e22da566b3be41","art/kit/baldi.webp":"b26b8d0f02e46fe5528f596bd0b742615ed9cd9aece3c3daa05b6338329b43e6","art/kit/batik.webp":"e61aacc5a2802043917f42fbe355b9777eaa262c463d3aa73afbd5accf982414","art/kit/boxer.webp":"3a70d087b47205dce3fc2b0703851c1abb30d9682ff33b98b676184c19610d16","art/kit/foto-pasport.webp":"2ce0a54129d82c6e6eb558ccadb8880352788e633edc08f9e68d2cd2db2d9796","art/kit/jahitan.webp":"aa508ac4d8a129c6334c23c5957ffdc07fe970d3d40fa3ff8e3fda729aaa650c","art/kit/kasut-kulit.webp":"b1209aa0fe56eb85a4d5d903d2f8204d0c2b0b01786884e9173bf94a26750fae","art/kit/kasut-sukan.webp":"31d94c097b445f9c1e71e5c26f978880b7d9239da544750a93156438c0494b40","art/kit/kemeja-putih.webp":"e7b6e644dc46c132e0898549158885cae2143cc123a327c51fbdcd61994a916a","art/kit/klip-kertas.webp":"265f4650a377d2ee0876da8b9139c72d15483bdf9d05d1b9723518fa45060d6f","art/kit/marker.webp":"c5548e94e55bd3e70b2190a2d52a9d0b51eb45bc6b395877a416e048595b879f","art/kit/minyak-angin.webp":"eddf435c22a9716013dfd65b72c007168d9266bdaa9a9c327400917cce8e1f22","art/kit/minyak-luka.webp":"8f8ee4b7e4927353e4a54e7a28d0c1805d1a4e1226cdc184294ec9ff8e7bf025","art/kit/pad-nota.webp":"9f4084594fb4568034662c82e5fc0d47ef3dffd69196dca840a300638174f125","art/kit/pakaian-solat.webp":"0ac591963dc05afab5d2b93c9214b558939123108dbbbf24d364bca50db257ba","art/kit/pengetua.webp":"213248cb4ef280e9b037375c0d98176e2c0744dde2e2a39ac8f3526c5a58d255","art/kit/polo.webp":"f2ad0cc5a34c9579461dbb25e6f1669a86f282f409f06eace23ab43d7d8a3bca","art/kit/sah-salinan.webp":"416e097511b5bcd6cdb9cb4f344338993d3d467dd76a11daa29fbc8da9306649","art/kit/samping.webp":"a41b6601f2d229722c1ad340efc363d5f7383a3ae59e026d89ddccceb9940e1e","art/kit/selipar.webp":"3688a623bac490ee65136b7d7b175760167341dfe2c571fb53ff1bf897aba952","art/kit/seluar-trek.webp":"50368f19ddc7d4c81c3c6aa54a859c45b3be9eaf800908e5c1b36779ed9c5f8c","art/kit/slack-hitam.webp":"e24a804dd5f159b28be9f773f9274d1d39341613872fdc25e4ef488c7a2c0595","art/kit/songkok.webp":"e4f7e83dc5e737e8f578d768068d61eadcce44466a978143c8f2fa8a926623cf","art/kit/stokin.webp":"7204d13ee7a0cdfbc01c91e620f34eda83483fce09488ad950aea5a479b6eff0","art/kit/tali-pinggang.webp":"c4c39bf23c7ff66fe69d8dbfa5922732ac8a9ca715306e5968394c9a65304fa0","art/kit/tuala.webp":"f930c8cd81f052434c4185927ad8c5f56a82211f199c987a1b297ef7e0a637ce","art/kit/tunai.webp":"60045590d3a126c2c1ed8664f95bd5cce7a16ff864052c704d546476c19800ed","art/kit/ubat.webp":"29335303f96f90a01a83609ac36a1a8da464b7aa533b071a82cc7627e62a4bd1","art/plus/1.webp":"14a62c41492c066d807c050243f23f85427c6bfca895fa61abb88457a3aa4f89","art/plus/2.webp":"5d526c25bd3bbb3d137f7b0b0055f2d2ea2429ab3cac3a52e5eb884a3a624526","art/plus/3.webp":"9136f9bfca54581bc4cb3caf83bd5a6f69be27af2786cd4d8b8e0ed7efc08c8d","art/plus/4.webp":"e453da307adae43cf067c87ba09d616de8a9d6883dfc9a7494f8929e71be07b7","art/plus/5.webp":"e2e5e6cb5a8d226ee3287e9e88a1ffd920e2e7a5928e3473ae7d313787a08ae3","art/plus/6.webp":"76e1865486516c6ff5c3e566dcd0d2eb6e8faaed7cd72196c1ff5250b002a66d","art/plus/7.webp":"5241901a2ee90bc9dd8787c587f882fdf81dd5e462a0d687d0c12c3e1cc22c9b","art/plus/aadk-3d.webp":"04cfc5c4b3f1eae95f6f6902bc27a96065ea3e5d40107b53078a77c6aabe6ae9","art/plus/aadk-rata.webp":"83eee80cffbf14d3b0c611dc87c6c58faab28c3c8934cc8311d6429f17d66df6","art/small.png":"35043edc087d1fd7a5b372e42752ba2ed8d7f1881823d4961aa27bc2f4162cd6","art/travel.webp":"e241cebd8ba32760c3b177938e5dfdfabbb07b85b06f939663ca1b37f256e758","art/ui.svg":"7804e21d94b94ae055b3ce7c016c8e8e53caf7fd4bbaf750c78fd44f1b340085","categories.js":"7858c8401bf7e90c5939e2d1ffb760c866bdcad109dc61dad9294c3e339e696a","icons.js":"7a8efa561c70c086698bf6e875be70a2e796c9e3459b813588daad93c43ed93c","index.html":"c29e45a3feaa99ea8a67f509a675bc77eeec0fd3a0c4fd47f90441553c75b159","library.js":"1cc2cf55749694f2185bb513b8239656c2f8281b5a7332cf47af3d8b151bbb0f","manifest.webmanifest":"4b4bd53b5975531cac2bccbb0ad1b50e5cb9a51ac22fe316d79dd344f36cf1ad","model.js":"7463a31635539cca577bee2db9fb3822e167cd8db2548b7897007826a175b85b","store.js":"14d4bb00946ba7dbf19a726be0da38db9ad963511084960386c97a9cd01ed44e","style.css":"c75e04e1a80959afabc016459ea160c58a6fc900747bc0a85866acee33304ae8","update.js":"3a9bf720babecb926c2d2257557882fda3f41c6482f9dbbe2c2c63de72756886"}, META={"version":"1.2.0","build":6,"notes":"Tekan Kategori semasa menambah atau menyunting barang. Pilih terus daripada 144 kategori dalam 12 kumpulan, guna pilihan pantas atau cari kategori sendiri. Semua pilihan tersedia di luar talian."}, KEY="mychecklist-cache-5ec7f2868aa9dc8";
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
