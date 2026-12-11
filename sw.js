// node tools/webapp.js 가 만든 파일 — 직접 고치지 말 것
const CACHE = 'petsticker-202612110404';
const FILES = ["./","js/behavior.js","js/data.js","js/main.js","js/needs.js","js/pet-builder.js","js/play.js","js/room.js","js/sample-pets.js","js/shapes.js","js/stage.js","samples/hanok.js","samples/girl.js","samples/fp-play.js","vendor/three/three.module.js","vendor/three/addons/controls/OrbitControls.js","vendor/three/addons/utils/BufferGeometryUtils.js","vendor/pretendard/Pretendard-Regular.woff2","vendor/pretendard/Pretendard-Bold.woff2","index.html","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch:true }).then(hit => hit || fetch(e.request)));
});
