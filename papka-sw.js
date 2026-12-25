const KEPT = 'papka-1', FILES = ['papka.html', 'papka.js'];
self.addEventListener('install', event => event.waitUntil(caches.open(KEPT).then(box => box.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('papka-') && name !== KEPT).map(name => caches.delete(name)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const { origin, pathname } = new URL(event.request.url);
  if (origin === self.location.origin && FILES.some(name => pathname.endsWith('/' + name))) event.respondWith(caches.match(event.request, { ignoreSearch: true }).then(kept => kept || fetch(event.request)));
});
