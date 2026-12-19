// Service worker: cache để chơi offline. Tăng VERSION mỗi khi cập nhật nội dung.
const VERSION = 'n5-v9';
const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "icons/icon.svg",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "data/kana.js",
  "js/app.js",
  "js/conjugate.js",
  "js/data.js",
  "js/romaji.js",
  "js/sfx.js",
  "js/storage.js",
  "js/tts.js",
  "js/ui.js",
  "js/games/conjugate.js",
  "js/games/flashcard.js",
  "js/games/kaiwa.js",
  "js/games/roleplay.js",
  "js/speech.js",
  "js/reading.js",
  "js/dialogs.js",
  "js/art.js",
  "js/lesson.js",
  "js/rewards.js",
  "data/emoji.js",
  "js/games/kana-fall.js",
  "js/games/listen.js",
  "js/games/memory.js",
  "js/games/particle.js",
  "js/games/sentence.js",
  "data/lessons/l01.js",
  "data/lessons/l02.js",
  "data/lessons/l03.js",
  "data/lessons/l04.js",
  "data/lessons/l05.js",
  "data/lessons/l06.js",
  "data/lessons/l07.js",
  "data/lessons/l08.js",
  "data/lessons/l09.js",
  "data/lessons/l10.js",
  "data/lessons/l11.js",
  "data/lessons/l12.js",
  "data/lessons/l13.js",
  "data/lessons/l14.js",
  "data/lessons/l15.js",
  "data/lessons/l16.js",
  "data/lessons/l17.js",
  "data/lessons/l18.js",
  "data/lessons/l19.js",
  "data/lessons/l20.js",
  "data/lessons/l21.js",
  "data/lessons/l22.js",
  "data/lessons/l23.js",
  "data/lessons/l24.js",
  "data/lessons/l25.js"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Ưu tiên mạng (để nhận bản mới), mất mạng thì dùng cache.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
