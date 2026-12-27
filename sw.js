// 離線快取：安裝時預先存下全部檔案；更新檔案後請更改 VERSION
const VERSION = 'time-perspective-a6ffd5f1f7';
const FILES = [
 "./",
 "css/base.css",
 "css/style.css",
 "fonts/LICENSE-font.txt",
 "fonts/display.woff2",
 "icons/icon-180.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon.svg",
 "icons/maskable-512.png",
 "index.html",
 "js/core/app.js",
 "js/core/dom.js",
 "js/core/kit.js",
 "js/core/notebook.js",
 "js/core/pwa.js",
 "js/core/sound.js",
 "js/core/stage.js",
 "js/core/store.js",
 "js/core/tour.js",
 "js/core/ui.js",
 "js/core/voice.js",
 "js/main.js",
 "js/models.js",
 "js/topics/city.js",
 "js/topics/diary.js",
 "js/topics/ghost.js",
 "js/topics/photo.js",
 "js/topics/shared.js",
 "js/topics/walk.js",
 "js/vendor/gsap.js",
 "js/vendor/three.js",
 "js/vendor/tone.js",
 "manifest.webmanifest"
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('time-perspective-') && n !== VERSION).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request).catch(() => (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()))));
});
