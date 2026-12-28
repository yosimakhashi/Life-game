// Offline copy of Gita Daily: use the network when there is one, the saved copy when there is not.
const CACHE = 'gita-daily-v1';
const FILES = ['./', 'style.css', 'daily.js', 'app.js', 'verses.json', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('gita-daily') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    e.respondWith(fetch(e.request).then(r => {
        if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
        return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
