'use strict'
const prefix = 'tour-de-main:' + self.registration.scope + ':'
const cacheId = prefix + '1.0.0'
const assets = [
  './',
  'index.html',
  'rules.js',
  'progress.js',
  'sim.js',
  'story.js',
  'art.js',
  'view.js',
  'save.js',
  'boot.js',
]
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(cacheId)
      .then((c) => c.addAll(assets.map((x) => new Request(x, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== cacheId).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope))
    e.respondWith(
      caches
        .open(cacheId)
        .then((c) => c.match(e.request, { ignoreSearch: true }))
        .then((x) => x || fetch(e.request)),
    )
})
