'use strict';
const KEPT = 'v-papku-1813cfeef9', SUM = 'sha256-GBPP7vlz/55jn1xo3/eKrj2h9sS8O9IvyGsoMcaHslE=';
const PAGE = new URL('v-papku', self.location).href, NAMES = [PAGE, PAGE + '.html'], own = NAMES.map(name => new URL(name).pathname);

async function brought() {
  const given = await (await caches.open('v-papku-brought')).match(PAGE), bytes = await given.arrayBuffer();
  const sum = String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
  if ('sha256-' + btoa(sum) !== SUM) throw new Error('another page');
  return bytes;
}

async function asked(cache) {
  return (await fetch(PAGE, { integrity: SUM, cache })).arrayBuffer();
}

async function keep() {
  const bytes = await brought().catch(() => asked('default')).catch(() => asked('reload')), box = await caches.open(KEPT);
  const page = new Response(bytes, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff' } });
  await Promise.all(NAMES.map(name => box.put(name, page.clone())));
  return self.skipWaiting();
}

async function tidy() {
  const old = (await caches.keys()).filter(name => name.startsWith('v-papku-') && name !== KEPT);
  return Promise.all(old.map(name => caches.delete(name)));
}

async function answer(request) {
  return await (await caches.open(KEPT)).match(PAGE, { ignoreVary: true }) || fetch(request);
}

self.addEventListener('install', event => {
  if (event.addRoutes) event.addRoutes(own.map(pathname => ({ condition: { urlPattern: { pathname } }, source: { cacheName: KEPT } }))).catch(() => { });
  event.waitUntil(keep());
});
self.addEventListener('activate', event => event.waitUntil(tidy()));
self.addEventListener('fetch', event => {
  const { origin, pathname } = new URL(event.request.url);
  if (event.request.method === 'GET' && origin === self.location.origin && own.includes(pathname)) event.respondWith(answer(event.request));
});
