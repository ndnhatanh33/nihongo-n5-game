// Service worker: cache để chơi offline. Tăng VERSION mỗi khi cập nhật nội dung.
const VERSION = 'n5-v43';
const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "css/admin.css",
  "css/settings.css",
  "icons/favicon-64.png",
  "icons/icon-maskable-512.png",
  "img/mochi/idle.webp",
  "img/mochi/happy.webp",
  "img/mochi/sad.webp",
  "img/mochi/sleep.webp",
  "img/mochi/eat.webp",
  "img/mochi/wave.webp",
  "img/mochi/run.webp",
  "img/mochi/down.webp",
  "img/mochi/paw.webp",
  "img/mochi/back.webp",
  "img/mochi/jump.webp",
  "img/mochi/surprise.webp",
  "js/stats.js",
  "js/loading.js",
  "js/pet.js",
  "js/mochi.js",
  "js/commands.js",
  "js/events.js",
  "js/room.js",
  "js/album.js",
  "js/whisper.js",
  "js/course.js",
  "js/boot.js",
  "js/auth.js",
  "js/sync.js",
  "js/merge.js",
  "js/session.js",
  "js/config.js",
  "js/admin.js",
  "js/settings.js",
  "js/form-dialog.js",
  "vendor/supabase/supabase.js",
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
  "js/games/catch.js",
  "js/speech.js",
  "js/reading.js",
  "js/dialogs.js",
  "js/photo.js",
  "js/lesson.js",
  "js/drill.js",
  "js/cloze.js",
  "data/courses/n5/cloze/index.js",
  "data/courses/n5/cloze/l01.js", "data/courses/n5/cloze/l02.js", "data/courses/n5/cloze/l03.js", "data/courses/n5/cloze/l04.js", "data/courses/n5/cloze/l05.js",
  "data/courses/n5/cloze/l06.js", "data/courses/n5/cloze/l07.js", "data/courses/n5/cloze/l08.js", "data/courses/n5/cloze/l09.js", "data/courses/n5/cloze/l10.js",
  "data/courses/n5/cloze/l11.js", "data/courses/n5/cloze/l12.js", "data/courses/n5/cloze/l13.js", "data/courses/n5/cloze/l14.js", "data/courses/n5/cloze/l15.js",
  "data/courses/n5/cloze/l16.js", "data/courses/n5/cloze/l17.js", "data/courses/n5/cloze/l18.js", "data/courses/n5/cloze/l19.js", "data/courses/n5/cloze/l20.js",
  "data/courses/n5/cloze/l21.js", "data/courses/n5/cloze/l22.js", "data/courses/n5/cloze/l23.js", "data/courses/n5/cloze/l24.js", "data/courses/n5/cloze/l25.js",
  "js/rewards.js",
  "data/photos.js",
  "js/games/kana-fall.js",
  "js/games/listen.js",
  "js/games/memory.js",
  "js/games/particle.js",
  "js/games/sentence.js",
  "data/courses.js",
  "data/courses/n5/index.js",
  "data/courses/n5/l01.js",
  "data/courses/n5/l02.js",
  "data/courses/n5/l03.js",
  "data/courses/n5/l04.js",
  "data/courses/n5/l05.js",
  "data/courses/n5/l06.js",
  "data/courses/n5/l07.js",
  "data/courses/n5/l08.js",
  "data/courses/n5/l09.js",
  "data/courses/n5/l10.js",
  "data/courses/n5/l11.js",
  "data/courses/n5/l12.js",
  "data/courses/n5/l13.js",
  "data/courses/n5/l14.js",
  "data/courses/n5/l15.js",
  "data/courses/n5/l16.js",
  "data/courses/n5/l17.js",
  "data/courses/n5/l18.js",
  "data/courses/n5/l19.js",
  "data/courses/n5/l20.js",
  "data/courses/n5/l21.js",
  "data/courses/n5/l22.js",
  "data/courses/n5/l23.js",
  "data/courses/n5/l24.js",
  "data/courses/n5/l25.js"
];

// Ảnh minh hoạ ít đổi: cache riêng, không xoá khi tăng VERSION. Đổi IMG khi thay bộ ảnh.
const IMG = 'n5-photo-v2';
// Thư viện + mô hình nhận giọng Whisper (lớn, ít đổi): cache riêng, khoá theo pathname, không xoá khi tăng VERSION.
const VENDOR = 'n5-vendor-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== IMG && k !== VENDOR).map(k => caches.delete(k)))).then(() => self.clients.claim()));
  
});
// Gọi từ trang (Cài đặt → Tải ảnh để học offline): postMessage('precache-photos').
self.addEventListener('message', e => { if (e.data === 'precache-photos') e.waitUntil(precacheImages(e.source).then(r => e.source?.postMessage({ type: 'photos-cached', ...r }))); });
async function precacheImages(client) {
  try {
    const c = await caches.open(IMG);
    const list = await (await fetch('img/ph/list.json', { cache: 'no-cache' })).json();
    // Xoá ảnh cũ không còn dùng (tên file có hash nên ảnh đổi là tên đổi)
    const want = new Set(list.map(f => new URL('img/ph/' + f, self.registration.scope).href));
    for (const req of await c.keys()) if (!want.has(req.url)) await c.delete(req);
    let done = 0, fail = 0;
    for (const f of list) {
      const url = 'img/ph/' + f;
      if (!(await c.match(url))) { try { await c.add(url); } catch { fail++; /* mạng chập chờn: lần sau tải tiếp */ } }
      if (++done % 20 === 0) client?.postMessage({ type: 'photos-progress', done, total: list.length });
    }
    return { total: list.length, fail };
  } catch { return { total: 0, fail: 0 }; }
}
// Ưu tiên mạng (để nhận bản mới), mất mạng thì dùng cache.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  if (url.pathname.includes('/vendor/')) {
    e.respondWith(caches.open(VENDOR).then(c => c.match(url.pathname).then(hit => hit || caches.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).then(res => { if (res.ok && res.status === 200) c.put(url.pathname, res.clone()); return res; }))));
    return;
  }
  if (url.pathname.includes('/img/ph/') && !url.pathname.endsWith('.json')) {
    e.respondWith(caches.open(IMG).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
