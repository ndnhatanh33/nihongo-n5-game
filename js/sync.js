// Tự đồng bộ tiến độ với Supabase: không cần bấm gì.
// - Kéo về: khi mở app, khi có mạng lại, khi quay lại app.
// - Đẩy lên: 5 giây sau mỗi thay đổi, ngay khi ẩn/đóng app, và mỗi 60 giây nếu còn thay đổi chưa gửi.
// Mỗi lần đẩy đều đọc bản trên server → gộp (merge.js) → ghi, nên học trên 2 máy không mất tiến độ.
import * as store from './storage.js';
import { merge, toServer, summary, sameData } from './merge.js';
import { client } from './auth.js';

let uid = null, lastUid = null, dirty = false, busy = null, timer = 0, tick = 0, status = 'idle', lastAt = 0, unhook = null;
const listeners = new Set();
export const onStatus = f => { listeners.add(f); f(status, lastAt); return () => listeners.delete(f); };
const setStatus = s => { status = s; if (s === 'ok') lastAt = Date.now(); listeners.forEach(f => f(status, lastAt)); };
export const syncInfo = () => ({ status, lastAt, dirty });

async function fetchRemote() {
  const { data, error } = await client().from('progress').select('data, updated_at').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return data?.data || null;
}
async function write(merged) {
  const row = { user_id: uid, data: toServer(merged), updated_at: new Date().toISOString(), ...summary(merged) };
  const { error } = await client().from('progress').upsert(row, { onConflict: 'user_id' });
  if (error) throw error;
}

// Một vòng đồng bộ đầy đủ. changed=true nếu dữ liệu trên máy thay đổi (để app vẽ lại).
async function run(push) {
  if (!uid) return false;
  if (!navigator.onLine) { setStatus(dirty ? 'pending' : 'offline'); return false; }
  setStatus('syncing');
  const wasDirty = dirty; dirty = false;
  try {
    const remote = await fetchRemote();
    const local = store.snapshot();
    const merged = merge(local, remote || {});
    const changedLocal = !sameData(merged, local);
    if (changedLocal) store.replaceState(merged);
    // Chỉ ghi khi nội dung thật sự khác bản trên server (app có lưu định kỳ không đổi gì).
    if (!remote || !sameData(toServer(merged), remote)) await write(merged);
    setStatus(dirty ? 'pending' : 'ok');
    if (changedLocal) window.dispatchEvent(new CustomEvent('hana-sync', { detail: { changed: true } }));
    return changedLocal;
  } catch (e) {
    dirty = dirty || wasDirty;
    console.warn('Đồng bộ lỗi', e);
    setStatus('error');
    return false;
  }
}
export function syncNow(push = false) {
  if (busy) return busy.then(() => run(push));
  busy = run(push).finally(() => { busy = null; });
  return busy;
}

// Chờ 5 giây yên lặng rồi gửi, nhưng không quá 15 giây kể từ thay đổi đầu tiên (app có lưu định kỳ).
let firstDirty = 0;
const schedule = () => {
  if (!dirty || !firstDirty) firstDirty = Date.now();
  dirty = true;
  if (status !== 'syncing') setStatus(navigator.onLine ? 'pending' : 'offline');
  clearTimeout(timer);
  timer = setTimeout(() => { firstDirty = 0; syncNow(true); }, Math.max(0, Math.min(5000, firstDirty + 15000 - Date.now())));
};
const onVis = () => { if (document.visibilityState === 'hidden') { if (dirty) syncNow(true); } else syncNow(false); };
const onOnline = () => syncNow(dirty);
const onOffline = () => setStatus(dirty ? 'pending' : 'offline');

export async function startSync(userId) {
  // Chỉ dùng trong E2E kiểm tra giao diện (ghi đè tiến độ thẳng vào máy, không muốn server gộp lại).
  if (globalThis.HANA_TEST_NOSYNC) return false;
  uid = userId;
  listen();
  window.addEventListener('pagehide', () => { if (dirty) syncNow(true); });
  return syncNow(false);
}
function listen() {
  unhook = store.onPersist(schedule);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  tick = setInterval(() => { if (dirty) syncNow(true); }, 60000);
}
// Người học chọn ở lại sau khi flushAndStop() báo chưa gửi được: đồng bộ tiếp như thường.
export function resume() {
  if (uid || !lastUid) return;
  uid = lastUid; listen(); syncNow(true);
}

// Trước khi đăng xuất: gửi nốt thay đổi. Trả false nếu chưa gửi được (offline/lỗi).
export async function flushAndStop() {
  clearTimeout(timer); clearInterval(tick);
  let ok = true;
  if (dirty || status !== 'ok') { await syncNow(true); ok = status === 'ok'; }
  unhook?.(); lastUid = uid; uid = null;
  document.removeEventListener('visibilitychange', onVis);
  window.removeEventListener('online', onOnline);
  window.removeEventListener('offline', onOffline);
  return ok;
}
