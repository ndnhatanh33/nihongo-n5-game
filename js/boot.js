// Điểm vào của app: bắt buộc đăng nhập rồi mới nạp nội dung học (app.js + giáo trình).
import { CONFIG } from './config.js';
import * as auth from './auth.js';
import * as store from './storage.js';
import { session } from './session.js';
import { merge } from './merge.js';
import { showLoading } from './loading.js';

const root = document.getElementById('app');

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});

// Bản cũ trên GitHub Pages: chỉ sang địa chỉ mới.
if (CONFIG.APP_URL && location.hostname.endsWith('github.io')) {
  root.innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card auth-card';
  card.innerHTML = '<img src="img/mochi/jump.webp" alt="" class="auth-hana" width="110" height="110"><h2>App đã chuyển nhà!</h2><p class="muted">Học JLPT cùng Hana giờ ở địa chỉ mới, có đăng nhập và đồng bộ tiến độ.</p>';
  const a = document.createElement('a');
  a.className = 'btn primary big'; a.href = CONFIG.APP_URL; a.textContent = 'Mở app mới ▶';
  card.append(a); root.append(card);
} else {
  start();
}

async function start() {
  let s = null;
  try { s = await auth.restore(); } catch (e) { console.warn(e); }
  if (s && s.profile) await enter(s);
  else auth.renderAuth(root, enter);
}

// Máy này có tiến độ từ trước khi có tài khoản → hỏi gộp vào tài khoản (một lần cho mỗi tài khoản).
async function maybeMigrateLegacy(uid) {
  const legacy = store.legacyData();
  const askedKey = `hana.legacyAsked.${uid}`;
  if (!legacy || localStorage.getItem(askedKey)) return;
  const xp = legacy.xp?.total || 0, n = legacy.sessions?.length || 0;
  const asked = () => localStorage.setItem(askedKey, '1');
  if (!xp && !n) return asked();
  const { ask } = await import('./form-dialog.js');
  const yes = await ask({ title: 'Gộp tiến độ cũ?', text: `Máy này có tiến độ học từ trước khi có tài khoản: ${xp} XP, ${n} lượt chơi. Gộp vào tài khoản đang đăng nhập?`, ok: 'Gộp', cancel: 'Không gộp' });
  asked(); // chỉ ghi sau khi người học đã trả lời
  if (yes) {
    store.replaceState(merge(store.snapshot(), { ...legacy, meta: { ...legacy.meta, resetT: store.snapshot().meta?.resetT } }));
    store.dropLegacy();
    return true;
  }
}

async function enter(s) {
  session.user = s.user; session.profile = s.profile; session.offline = !!s.offline;
  store.useUser(s.user.id);
  const fresh = !store.hasLocal();
  const migrated = await maybeMigrateLegacy(s.user.id);
  const { startSync, onStatus } = await import('./sync.js');
  if (fresh && !s.offline) {
    showLoading(root, 'progress');
    await startSync(s.user.id);
  } else startSync(s.user.id);
  if (migrated) store.setSetting('migratedAt', Date.now()); // kích hoạt gửi lên
  // Tên + giới tính: app.js hỏi ở màn chào lần đầu (viewWelcome), điền sẵn tên hiển thị của tài khoản.
  const dot = document.getElementById('sync-dot');
  if (dot) {
    dot.hidden = false;
    const TXT = { ok: ['☁️', 'Đã đồng bộ'], syncing: ['🔄', 'Đang đồng bộ…'], pending: ['⏳', 'Có thay đổi chưa gửi — sẽ tự gửi'], offline: ['📴', 'Mất mạng — sẽ tự đồng bộ khi có mạng'], error: ['⚠️', 'Đồng bộ lỗi — sẽ thử lại'], idle: ['☁️', 'Đồng bộ'] };
    onStatus((st, at) => {
      const [i, t] = TXT[st] || TXT.idle;
      dot.textContent = i; dot.dataset.st = st;
      dot.title = t + (at ? ` (lần cuối ${new Date(at).toLocaleTimeString('vi-VN')})` : '');
      dot.setAttribute('aria-label', dot.title);
    });
  }
  await import('./app.js');
}
