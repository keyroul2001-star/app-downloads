'use strict';

const cacheName = 'mydompet-app-1.3.3-web1-2fba2cae13f5';
const files = ['index.html', 'style.css', 'core.js', 'strings.js', 'app.js', 'ui.js',
  'manifest.webmanifest', 'apple-touch-icon.png', 'app-icon.png', 'bank-icons.webp', 'cash-icon.webp'];
const fingerprints = {"index.html":"e93823dbd094fb8e9cdee550c5fdd8b76860e8b94b7dff6f9d218a6f2fbd6d65","style.css":"79882932c0cf1d5c70975decb0ebc0d43ca5e4e1fc6578acfbea1577626d34c2","ui.js":"7038812ccf7583c007fe67dd16ff3fd5d31c1af4a3da6189c67b422a46a1ba30","app.js":"3bff3427cd5aae111597cb3c098d33352f9893982078d7a901f247c913e944e1","core.js":"7c0e4a4c554b2a5921f12e5d82edcfd8297719fa70eeb7e943b8ec89d124e3ee","strings.js":"0568bd3a18306230370c26933054f776a274109e867f7c4ca7d1d23302136d66","bank-icons.webp":"2d758c6fb2343ef74be5d4c8ac07618c42d062d3b340f486778b7f3aacbf9c17","cash-icon.webp":"72989b099daf0bde2250fc9cbb667cf2bb5c34a86b4316dd9fb540169c79be61","apple-touch-icon.png":"856641127b17f9132a2e165aae279ec3e87b58c6d9e6eb7f4f76bfe085268468","app-icon.png":"0292eac089ee1c014c0437f102b4dbd78edf900bfc92b436b194a7a06ad2e2c8","manifest.webmanifest":"24b3c73100dc2df28c5611d49ac5d16471dff28e461af7cbb1d6eb54aec7e91c"}; // Replaced by build-ios-web.sh for the published bundle.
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
