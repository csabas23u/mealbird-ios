// Mealbird iOS PWA — service worker (VÁZLAT, a Portoló Fejlesztő véglegesíti)
// Szabály: a CACHE_NEV minden kiadásnál a verziójelölővel együtt nő.
// A verziójelölő (mealbird-ios-update.json) SOHA nem kerül gyorsítótárba.
const CACHE_NEV = 'mealbird-ios-v0.1.0';
const MAG_FAJLOK = [
  './',
  './index.html',
  './bg-parliament.jpg',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './frissites-ellenorzes.js',
  './ios-bridge.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NEV).then((c) => c.addAll(MAG_FAJLOK))
  );
  // Az egygombos frissítéshez: az új SW a gombnyomásra aktiválódik (lásd frissites-ellenorzes.js)
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nevek) => Promise.all(nevek.filter((n) => n !== CACHE_NEV).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.tipus === 'AKTIVALAS') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // A verziójelölő mindig hálózatról, friss állapottal
  if (url.pathname.endsWith('mealbird-ios-update.json')) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }
  // Gemini AI-extra: mindig hálózat (offline esetén az app AI nélküli módja lép életbe)
  if (url.hostname.includes('googleapis.com')) {
    e.respondWith(fetch(e.request));
    return;
  }
  // App-mag: gyorsítótár először (offline működés), hálózat tartaléknak
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((talalat) => talalat || fetch(e.request))
  );
});
