'use strict';

const cacheName = 'mydompet-app-1.3.0-web1-34495a5eedc2';
const files = ['index.html', 'style.css', 'core.js', 'strings.js', 'app.js', 'ui.js',
  'manifest.webmanifest', 'apple-touch-icon.png', 'app-icon.png', 'bank-icons.webp'];
const fingerprints = {"index.html":"e93823dbd094fb8e9cdee550c5fdd8b76860e8b94b7dff6f9d218a6f2fbd6d65","style.css":"8c206ab07565e80637dca1d56c9d0b09d59a4bb5bd9a924ce45d3379babebee6","ui.js":"7038812ccf7583c007fe67dd16ff3fd5d31c1af4a3da6189c67b422a46a1ba30","app.js":"76fee5e5e2b884db31b6d7f0062d832ee16287e788a28f3b8f7175b66e8b1e0d","core.js":"9dfb2c899b0565a5bde5b47fa13f67ae7a8c6965711f58c18cbf28853d488d12","strings.js":"f281e7d62e619ebe9dbb6fb43ca3fdb42bd3053fdbcfc5c961f083356d1b3c83","bank-icons.webp":"2d758c6fb2343ef74be5d4c8ac07618c42d062d3b340f486778b7f3aacbf9c17","apple-touch-icon.png":"856641127b17f9132a2e165aae279ec3e87b58c6d9e6eb7f4f76bfe085268468","app-icon.png":"0292eac089ee1c014c0437f102b4dbd78edf900bfc92b436b194a7a06ad2e2c8","manifest.webmanifest":"24b3c73100dc2df28c5611d49ac5d16471dff28e461af7cbb1d6eb54aec7e91c"}; // Replaced by build-ios-web.sh for the published bundle.
const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope);
const cachedUrls = new Set(files.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    if (!fingerprints) {
      await cache.addAll(files.map(path => new Request(path, { cache:'reload' })));
    } else {
      // Refuse a mixed release during CDN propagation and keep the installed version.
      const entries = await Promise.all(files.map(async path => {
        const url = new URL(path, scope);
        const response = await fetch(url.href + '?v=' + fingerprints[path].slice(0, 12), {cache:'no-store'});
        if (!response.ok) throw Error('Missing ' + path);
        const bytes = await response.clone().arrayBuffer();
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const token = Array.from(digest, n => n.toString(16).padStart(2,'0')).join('');
        if (token !== fingerprints[path]) throw Error('Incomplete release');
        return [url.href, response];
      }));
      await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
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
    const cache = await caches.open(cacheName);
    return await cache.match(navigation ? shell.href : url.href) || fetch(event.request);
  })());
});
