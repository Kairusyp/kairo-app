/**
 * sw.js — Service Worker для «Kairo — задачи, календарь» (PWA).
 *
 * Стратегия:
 * - Запросы к supabase.co (авторизация, БД, Realtime) НИКОГДА не кэшируются —
 *   всегда идут напрямую в сеть.
 * - Статические ресурсы приложения (HTML, CSS, JS, манифест, иконки)
 *   обслуживаются по стратегии Network First: сначала запрашивается свежая
 *   версия с сервера (и обновляется кэш), а при отсутствии сети отдаётся кэш.
 * - При обновлении CACHE_NAME старые версии кэша автоматически удаляются.
 */

const CACHE_NAME = 'kairo-v47';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './storage.js',
  './app.js',
  './manifest.json',
  './privacy.html',
  './offer.html',
  './support.html',
  './favicon.ico',
  './favicon-32x32.png',
  './apple-touch-icon.png',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;

  // Перехватываем только GET-запросы
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (err) {
    return;
  }

  // НИКОГДА не кэшируем запросы к Supabase (REST, Auth, Realtime)
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) {
    return;
  }

  // Обрабатываем только http/https
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // Стратегия Network First для локальных файлов приложения (и CDN-библиотек)
  const isSameOrigin = url.origin === self.location.origin;
  const isSupabaseCdn = url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('supabase');

  if (!isSameOrigin && !isSupabaseCdn) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then(function (networkResponse) {
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(function () {
        return caches.match(request).then(function (cached) {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
