'use strict';

const cacheName = 'mydompet-app-1.4.1-web1-238c0c42f3a0';
const files = ['index.html', 'style.css', 'core.js', 'strings.js', 'app.js', 'ui.js',
  'manifest.webmanifest', 'apple-touch-icon.png', 'app-icon.png', 'bank-icons.webp', 'cash-icon.webp', 'sculpted.webp', 'wallet.webp', 'nunito.woff2', 'nunito-license.txt'];
const fingerprints = {"index.html":"91eda3afdddeaaaeed1c2f3c58d4722abd4b8e5f74a83bea98027f65e413fe3a","style.css":"8e04f8d7d83e87ff0779d7a63427de256cf7770bad6f3160a3bbeab3086dcc6b","ui.js":"f52b27add9b427c07d6d06f41a4be1e7359313860696a90d5bcae2e6da1a0c6b","app.js":"11f4b289be18ef575ba8610c625c8eb7ec4a5b3798522e08a35586875aae1285","core.js":"b5a6d863294224b8afd99d85871450151a1e190ce90cb84385dd6ca38c237e2a","strings.js":"195c40b7389a87097f2c060c659d068ac50871e8c5d8f14c5ab1394bdee76fb0","bank-icons.webp":"2d758c6fb2343ef74be5d4c8ac07618c42d062d3b340f486778b7f3aacbf9c17","cash-icon.webp":"72989b099daf0bde2250fc9cbb667cf2bb5c34a86b4316dd9fb540169c79be61","sculpted.webp":"d97090c64484a622cb6acaa552778004700924f751e7905ecb4a154a25129588","wallet.webp":"c8682ec7cf7b59026c09ddbb9b99e2c6bf2f51302ed2b3b1d0a56bf4af28e788","nunito.woff2":"f43d0a4a53392af6fd9aff920b0b66a7e377bb5722e0d099655d219843267db4","nunito-license.txt":"efbb0c9e864cef973982d9a17567e6be5c3d1759695574586f3f18c7ecca064b","apple-touch-icon.png":"856641127b17f9132a2e165aae279ec3e87b58c6d9e6eb7f4f76bfe085268468","app-icon.png":"0292eac089ee1c014c0437f102b4dbd78edf900bfc92b436b194a7a06ad2e2c8","manifest.webmanifest":"dc55188286d24266a76ae4c4ebf98be3e43a45e46b21bdb2cb75fed900e5a16b"}; // Replaced by build-ios-web.sh for the published bundle.
const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope);
const cachedUrls = new Set(files.map(path => new URL(path, scope).href));

async function matches(response, hash) {
  if (!response?.ok) return false;
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('') === hash;
}

async function asset(path, previous) {
  const url = new URL(path, scope).href;
  const hash = fingerprints[path];
  // Reuse local images only after checking the exact content for this build.
  if (previous) {
    try {
      const cached = await previous.match(url);
      if (await matches(cached, hash)) return [url, cached];
    } catch (_) { /* A missing or damaged copy is repaired over the network. */ }
  }
  const response = await fetch(url + '?v=' + hash.slice(0,12), {cache:'no-store'});
  if (!await matches(response, hash)) throw Error('Incomplete release: ' + path);
  return [url, response];
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    if (!fingerprints) {
      const cache = await caches.open(cacheName);
      await cache.addAll(files.map(path => new Request(path, { cache:'reload' })));
    } else {
      const old = (await caches.keys()).filter(k => k.startsWith('mydompet-app-') && k !== cacheName).pop();
      const previous = old ? await caches.open(old) : null;
      // Verify the entire bundle before opening the new cache. The active one remains intact.
      const entries = await Promise.all(files.map(path => asset(path, previous)));
      const cache = await caches.open(cacheName);
      try {
        for (const [url, response] of entries) await cache.put(url, response);
      } catch (error) {
        await caches.delete(cacheName);
        throw error;
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('mydompet-app-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const navigation = event.request.mode === 'navigate' && url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === shell.pathname);
  if (!navigation && !cachedUrls.has(url.href)) return;
  event.respondWith((async () => {
    const key = navigation ? shell.href : url.href;
    const hit = await caches.match(key, {cacheName});
    if (hit) return hit;
    if (!fingerprints) return fetch(event.request);
    const [path, response] = await asset(new URL(key).pathname.split('/').pop(), null);
    try { await (await caches.open(cacheName)).put(path, response.clone()); } catch (_) {}
    return response;
  })());
});
