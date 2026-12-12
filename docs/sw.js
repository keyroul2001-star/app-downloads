'use strict';

const cacheName = 'mydompet-app-1.3.1-web1-0ee45d10482b';
const files = ['index.html', 'style.css', 'core.js', 'strings.js', 'app.js', 'ui.js',
  'manifest.webmanifest', 'apple-touch-icon.png', 'app-icon.png', 'bank-icons.webp'];
const fingerprints = {"index.html":"e93823dbd094fb8e9cdee550c5fdd8b76860e8b94b7dff6f9d218a6f2fbd6d65","style.css":"43258a28ace312bc29f6d2090e3ca3156762aa293d9569ae2e9d69a210f55662","ui.js":"7038812ccf7583c007fe67dd16ff3fd5d31c1af4a3da6189c67b422a46a1ba30","app.js":"3709f78a9d5edca2bd5083df806ab61a534cb39f05e142fcd2f2c27ea2683034","core.js":"98d0ad7d26edbd52c3217b538c2a3b4b02ab1c1ac1f2960148384134dc55400d","strings.js":"0568bd3a18306230370c26933054f776a274109e867f7c4ca7d1d23302136d66","bank-icons.webp":"2d758c6fb2343ef74be5d4c8ac07618c42d062d3b340f486778b7f3aacbf9c17","apple-touch-icon.png":"856641127b17f9132a2e165aae279ec3e87b58c6d9e6eb7f4f76bfe085268468","app-icon.png":"0292eac089ee1c014c0437f102b4dbd78edf900bfc92b436b194a7a06ad2e2c8","manifest.webmanifest":"24b3c73100dc2df28c5611d49ac5d16471dff28e461af7cbb1d6eb54aec7e91c"}; // Replaced by build-ios-web.sh for the published bundle.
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
