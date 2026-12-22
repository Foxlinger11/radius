/* 半径 · service worker — 网络优先，离线兜底 */
var CACHE = 'radius-v4';
var ASSETS = [
  './', './index.html', './styles-1.css', './styles-2.css', './styles-3.css',
  './core.js', './backup.js', './ui.js', './checkin.js', './radius.js', './insights.js', './advice.js',
  './pattern.js', './sample.js', './settings.js', './search.js', './trash.js', './map.js', './places.js', './app.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', function (ev) {
  // 逐个缓存，任何一个失败都不让整个安装失败（少一个文件也能装上）
  ev.waitUntil((function () {
    return caches.open(CACHE).then(function (c) {
      return Promise.all(ASSETS.map(function (u) {
        return fetch(u).then(function (r) { return r.ok ? c.put(u, r) : null; }).catch(function () { return null; });
      }));
    }).catch(function () { return null; }).then(function () {
      return self.skipWaiting();
    });
  })());
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  ev.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
