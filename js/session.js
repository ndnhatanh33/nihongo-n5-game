// Thông tin đăng nhập hiện tại (boot.js đặt trước khi nạp app.js).
export const session = { user: null, profile: null, offline: false };
export const isAdmin = () => session.profile?.role === 'admin';

export async function logout({ force = false } = {}) {
  const { flushAndStop } = await import('./sync.js');
  const ok = await flushAndStop();
  if (!ok && !force && !confirm('Chưa gửi được tiến độ mới nhất lên máy chủ (đang mất mạng?). Đăng xuất bây giờ sẽ mất phần chưa gửi. Vẫn đăng xuất?')) return false;
  // Chặn vẽ lại app trong lúc thoát (trước đây xoá dữ liệu xong app tưởng chưa có tên → hiện màn chào).
  session.leaving = true;
  document.body.classList.add('no-tabbar');
  const app = document.getElementById('app');
  if (app) app.innerHTML = '<p class="muted center">Đang đăng xuất…</p>';
  const store = await import('./storage.js');
  const auth = await import('./auth.js');
  store.clearUserData();
  await auth.signOutLocal();
  location.replace(location.pathname + location.search); // tải lại, bỏ #/... (không qua route)
  return true;
}
