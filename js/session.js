// Thông tin đăng nhập hiện tại (boot.js đặt trước khi nạp app.js).
export const session = { user: null, profile: null, offline: false };
export const isAdmin = () => session.profile?.role === 'admin';

export async function logout({ force = false } = {}) {
  const { flushAndStop } = await import('./sync.js');
  const ok = await flushAndStop();
  if (!ok && !force && !confirm('Chưa gửi được tiến độ mới nhất lên máy chủ (đang mất mạng?). Đăng xuất bây giờ sẽ mất phần chưa gửi. Vẫn đăng xuất?')) return false;
  const store = await import('./storage.js');
  const auth = await import('./auth.js');
  store.clearUserData();
  await auth.signOutLocal();
  location.hash = '';
  location.reload();
  return true;
}
