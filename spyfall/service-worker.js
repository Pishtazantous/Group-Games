/* ============================================================
   SPYFALL service worker
   Caches the app shell only. It never sees or stores game secrets:
   roles and words live exclusively in the page's JavaScript memory.
   ============================================================ */
'use strict';

const CACHE_VERSION = 'spyfall-v2';
const CACHE_NAME = `spyfall-${CACHE_VERSION}`;
const BASE = new URL('./', self.location).href;

const APP_SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/tokens.css',
  'css/base.css',
  'css/components.css',
  'css/screens.css',
  'data/word-bank.js',
  'js/app.js',
  'js/format.js',
  'js/game-config.js',
  'js/game-engine.js',
  'js/random-engine.js',
  'js/timer.js',
  'js/ui.js',
  'js/word-history.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('spyfall-') && key !== CACHE_NAME).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function put(request, response) {
  if (!response || !response.ok) return;
  const copy = response.clone();
  caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          put(request, response);
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(request))
            || (await cache.match(new URL('index.html', BASE).href))
            || new Response('آفلاین هستید و این صفحه در حافظه ذخیره نشده است.', {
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
        .then(response => {
          put(request, response);
          return response;
        })
        .catch(() => hit || new Response('', { status: 504 }));
      return hit || network;
    })
  );
});
