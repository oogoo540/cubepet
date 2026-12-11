// node tools/webapp.js 가 만든 파일 — 직접 고치지 말 것
const CACHE = 'cubepet-202612110411';
const FILES = ["./","js/behavior.js","js/data.js","js/main.js","js/needs.js","js/pet-builder.js","js/play.js","js/room.js","js/sample-pets.js","js/shapes.js","js/stage.js","samples/hanok.js","samples/girl.js","samples/fp-play.js","vendor/three/three.module.js","vendor/three/addons/controls/OrbitControls.js","vendor/three/addons/utils/BufferGeometryUtils.js","vendor/pretendard/Pretendard-Regular.woff2","vendor/pretendard/Pretendard-Bold.woff2","index.html","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // 인터넷이 되면 늘 새 파일을 받아 저장본도 바꾸고, 안 되면(3초 안에 답이 없으면) 저장본으로 연다
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await Promise.race([fetch(e.request, { cache:'no-cache' }), new Promise((_, no) => setTimeout(no, 3000))]);
      if (res.ok && new URL(e.request.url).origin === location.origin) cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch:true })) || (await caches.match(e.request, { ignoreSearch:true })) || Response.error();
    }
  })());
});
