/* Service worker — one cache for the hub and both games.
   Bump VERSION whenever the shipped files change. */
'use strict';

const VERSION = 'v13';
const CACHE = `group-games-${VERSION}`;
const BASE = new URL('./', self.location).href;

const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/platform.css',
  'css/themes.css',
  'js/hub.js',
  'mafia/theme-v2.css',
  'spyfall/css/platform-theme-v2.css',
  'pantomime/',
  'pantomime/index.html',
  'pantomime/manifest.webmanifest',
  'pantomime/css/pantomime.css',
  'pantomime/js/app.js',
  'pantomime/js/ui.js',
  'pantomime/js/engine.js',
  'pantomime/js/data.js',
  'pantomime/js/timer.js',
  'pantomime/js/random.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'mafia/',
  'mafia/index.html',
  'mafia/manifest.webmanifest',
  'mafia/icons/icon-192.png',
  'mafia/icons/icon-512.png',
  'mafia/icons/icon-maskable-512.png',
  'mafia/icons/apple-touch-icon.png',
  'spyfall/',
  'spyfall/index.html',
  'spyfall/manifest.webmanifest',
  'spyfall/service-worker.js',
  'spyfall/css/tokens.css',
  'spyfall/css/base.css',
  'spyfall/css/components.css',
  'spyfall/css/screens.css',
  'spyfall/data/word-bank.js',
  'spyfall/js/app.js',
  'spyfall/js/format.js',
  'spyfall/js/game-config.js',
  'spyfall/js/game-engine.js',
  'spyfall/js/random-engine.js',
  'spyfall/js/timer.js',
  'spyfall/js/ui.js',
  'spyfall/js/word-history.js',
  'spyfall/icons/icon-192.png',
  'spyfall/icons/icon-512.png',
  'spyfall/icons/icon-maskable-512.png',
  'spyfall/icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fallbackFor(url) {
  const path = url.pathname;
  if (path.includes('/mafia/')) return new URL('mafia/index.html', BASE).href;
  if (path.includes('/spyfall/')) return new URL('spyfall/index.html', BASE).href;
  if (path.includes('/pantomime/')) return new URL('pantomime/index.html', BASE).href;
  return new URL('index.html', BASE).href;
}

function cachePut(request, response) {
  if (!response || !response.ok) return;
  const copy = response.clone();
  caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => { cachePut(request, response); return response; })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (await cache.match(request))
            || (await cache.match(fallbackFor(url)))
            || (await cache.match(new URL('index.html', BASE).href))
            || new Response('آفلاین هستید و این صفحه در حافظه‌ی بازی ذخیره نشده است.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(hit => {
      const network = fetch(request)
        .then(response => { cachePut(request, response); return response; })
        .catch(() => hit || new Response('', { status: 504 }));
      return hit || network;
    })
  );
});
