// 小说备忘录 Service Worker
// 作用：离线可用 + 静态资源 Stale-While-Revalidate（秒开并后台静默更新）

const CACHE_NAME = 'novel-memo-v3';

const CORE_ASSETS = [
  './',
  './index.html',
  './style.css?v=3',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './js/state.js',
  './js/ui.js',
  './js/storage.js',
  './js/backup.js',
  './js/render.js',
  './js/app.js?v=3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  // 只处理本站资源
  if (url.origin !== self.location.origin) return;

  // 页面导航：网络优先（保证拿到最新 HTML），离线回退缓存
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // 静态资源（CSS / JS / 图标等）：Stale-While-Revalidate
  // 命中缓存立即返回，同时后台绕过 HTTP 磁盘缓存拉取最新版静默更新
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req).then((cached) => {
        const networkFetch = fetch(req, { cache: 'no-cache' })
          .then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
