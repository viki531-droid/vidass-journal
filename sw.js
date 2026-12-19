const CACHE_NAME = 'vidass-field-journal-v13';
const ASSETS = [
  './',
  './VIDASS - יומן שדה דיגיטלי לגיל הרך (2).html',
  './manifest.json',
  './data/theorists/horowitz.js',
  './data/theorists/vygotsky.js',
  './data/theorists/datatheoristspiaget.js',
  './data/theorists/attachment.js',
  './data/topics/play.js',
  './data/topics/motor.js',
  './data/topics/environment.js',
  './data/topics/routines.js',
  './data/rules/camera_check.js',
  './data/assessments/iters_class_dap.js',
  './data/knowledge/hebrew_corrections.js',
  './data/knowledge/education_terms.js',
  './data/knowledge/interpretations.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('vidass-field-journal-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) =>
          cached || caches.match('./VIDASS - יומן שדה דיגיטלי לגיל הרך (2).html')
        ))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
