'use strict';

const release = {
  version: '1.2.1',
  notes: 'Wallpaper tekstur lembut dengan jalur halus mengikut palet warna.',
  notesByLanguage: {
    ms: 'Wallpaper tekstur lembut dengan jalur halus mengikut palet warna.',
    en: 'Soft textured wallpaper with fine stripes that follow the colour palette.',
  },
};
const cacheName = 'mydompet-app-' + release.version + '-web1';
const files = ['index.html', 'style.css', 'core.js', 'strings.js', 'app.js', 'mygf-icon.png',
  'manifest.webmanifest', 'apple-touch-icon.png', 'app-icon.png', 'bank-icons.webp', 'striata-wallpaper.webp'];
const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope);
const cachedUrls = new Set(files.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('mydompet-app-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'activate-update') event.waitUntil(self.skipWaiting());
  if (event.data?.type === 'version') event.ports[0]?.postMessage(release);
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
