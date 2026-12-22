// Màn chờ có Hana. Nạp riêng, trước boot.js: mạng nghẽn, boot.js chưa tải được thì Hana vẫn nói và vẫn có nút Tải lại.
// Khung đầu tiên nằm sẵn trong index.html (hiện trước khi có JavaScript); sửa ở đây thì sửa cả bên đó.
const EVERY = 2500, SLOW = 8000, STUCK = 20000;
const FIRST = {
  boot: ['ちょっと まってね！', 'Chờ Hana một chút nha 🐾'],
  progress: ['おかえり！', 'Hana đang lấy tiến độ của bạn nè 📒'],
  logout: ['またね！', 'Hẹn gặp lại bạn nha 👋'],
  admin: ['おまたせ！', 'Hana đang mở sổ lớp 📋'],
};
const LINES = [
  ['いま いくよ！', 'Hana đang chạy đi lấy sách 📖'],
  ['もぐもぐ…', 'Hana gặm nốt cục xương đã 🦴'],
  ['よいしょ！', 'Hana đang xếp lại thẻ từ vựng 🃏'],
  ['がんばるよ！', 'Xong là mình học liền 💪'],
  ['もうすぐだよ！', 'Sắp xong rồi, xíu nữa thôi ✨'],
];
const TPL = `<div class="mochi-bubble load-say" aria-hidden="true"><b lang="ja"></b><span></span></div>
<div class="load-dog"><img alt="" width="150" height="150"></div>
<div class="load-paws" aria-hidden="true"><i>🐾</i><i>🐾</i><i>🐾</i></div>
<span class="load-sr" role="status">Đang tải…</span>
<p class="load-slow muted small" hidden>Mạng hơi chậm, chờ Hana thêm xíu nha 🐢</p>
<button class="btn load-retry" type="button" hidden>🔄 Tải lại</button>`;

const say = (el, [jp, vi]) => { el.querySelector('.load-say b').textContent = jp; el.querySelector('.load-say span').textContent = vi; };

// Đổi lời thoại và báo khi chờ lâu; tự dừng khi màn chờ đã bị nội dung khác thay.
function run(el) {
  let left = [];
  el.querySelector('.load-retry').onclick = () => location.reload();
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    if (!left.length) left = LINES.map(l => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    say(el, left.pop());
  }, EVERY);
  setTimeout(() => { el.querySelector('.load-slow').hidden = false; }, SLOW);
  setTimeout(() => { el.querySelector('.load-retry').hidden = false; }, STUCK);
}

export function loadingEl(kind = 'boot') {
  const el = document.createElement('div');
  el.className = 'loading'; el.innerHTML = TPL;
  el.querySelector('img').src = `img/mochi/${kind === 'logout' ? 'wave' : 'run'}.webp`;
  say(el, FIRST[kind]); run(el);
  return el;
}
// Màn chờ đang hiện sẵn (lúc mở app) thì chỉ đổi lời, Hana không bị giật lại từ đầu.
export function showLoading(root, kind) {
  const cur = root.querySelector(':scope > .loading');
  if (cur) return say(cur, FIRST[kind]);
  root.replaceChildren(loadingEl(kind));
}

const first = document.querySelector('#app > .loading');
if (first) run(first);
