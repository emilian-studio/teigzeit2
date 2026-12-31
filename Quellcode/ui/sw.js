// Hält Teigzeit 2 offline verfügbar. Die Veröffentlichung ersetzt VERSION durch den Commit, damit Updates ankommen.
const CACHE = 'teigzeit2-VERSION';
const DATEIEN = ['./', 'style.css', 'teig.js', 'back.js', 'planer.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Andere Seiten unter derselben Adresse teilen sich den Speicher, deshalb nur eigene Caches löschen
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('teigzeit2-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
