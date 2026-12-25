/* sw.js — Service Worker untuk aset statis saja. API GAS (/exec) TIDAK PERNAH di-cache SW. */
var CACHE_NAME = 'al-muhtarom-static-v6.0.1';
var ASSETS = [
  './',
  './index.html',
  './daftar.html',
  './verifikasi.html',
  './manifest.json',
  './css/tokens.css',
  './css/portal.css',
  './css/app.css',
  './js/config.js',
  './js/ikon.js',
  './js/qr.js',
  './js/core.js',
  './js/app.js',
  './js/pages/portal.js',
  './js/pages/pmb.js',
  './js/pages/dashboards.js',
  './js/pages/akademik.js',
  './js/pages/cbt.js',
  './js/pages/scan.js',
  './js/pages/studio.js',
  './js/pages/akses.js',
  './js/pages/notif-crm.js',
  './js/pages/pengaturan.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.addAll(ASSETS); }).catch(function () {}));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.indexOf('script.google.com') > -1 || req.url.indexOf('script.googleusercontent.com') > -1) return;
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200 && req.url.indexOf(self.location.origin) === 0) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
