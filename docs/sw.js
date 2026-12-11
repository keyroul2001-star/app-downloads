'use strict';

const cacheName = 'mydompet-app-1.2.4-web1';
const files = ['index.html', 'style.css', 'core.js', 'strings.js', 'app.js', 'mygf-icon.png',
  'manifest.webmanifest', 'apple-touch-icon.png', 'app-icon.png', 'bank-icons.webp'];
const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope);
const cachedUrls = new Set(files.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(path => new Request(path, { cache: 'reload' })));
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
