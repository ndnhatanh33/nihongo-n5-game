// Đăng nhập bắt buộc bằng tên đăng nhập + mật khẩu (Supabase Auth, không gửi mail).
// Tên đăng nhập được đổi thành email nội bộ <tên>@USER_DOMAIN (đuôi .invalid, không ai nhận được mail).
import { CONFIG, configured } from './config.js';

export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
export const normUser = u => String(u || '').trim().toLowerCase();
export const emailOf = u => `${normUser(u)}@${CONFIG.USER_DOMAIN}`;
const STORAGE_KEY = 'hana.auth';
const PROFILE_KEY = 'hana.profile';

// Nạp thư viện supabase-js (UMD). index.html đã nạp sẵn; nếu trình duyệt còn giữ bản lỗi trong cache
// (vd. từng nhận 404) thì nạp lại bằng URL khác (?v=…) để bỏ qua cache.
const LIB_URL = 'vendor/supabase/supabase.js';
const LIB_VER = '2.120.1';
let libLoading = null;
export function loadLib() {
  if (globalThis.supabase?.createClient) return Promise.resolve();
  return libLoading ||= new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = `${LIB_URL}?v=${LIB_VER}-${Date.now()}`;
    el.onload = () => globalThis.supabase?.createClient ? resolve() : reject(new Error('Chưa nạp được thư viện Supabase'));
    el.onerror = () => reject(new Error('Chưa nạp được thư viện Supabase — kiểm tra mạng rồi tải lại trang.'));
    document.head.append(el);
  }).finally(() => { libLoading = null; });
}

let sb = null;
export function client() {
  if (!sb) {
    if (!globalThis.supabase?.createClient) throw new Error('Chưa nạp được thư viện Supabase');
    sb = globalThis.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: STORAGE_KEY, detectSessionInUrl: false },
    });
  }
  return sb;
}

// Phiên đã lưu trên máy (đọc thẳng localStorage) — dùng khi offline, không cần mạng.
function storedUser() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')?.user || null; } catch { return null; }
}
export function cachedProfile(uid) {
  try { const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); return p && p.id === uid ? p : null; } catch { return null; }
}
function cacheProfile(p) { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* */ } }

export async function loadProfile(uid) {
  const { data, error } = await client().from('profiles').select('*, classes(name, course)').eq('id', uid).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const p = { ...data, class_name: data.classes?.name || '', class_course: data.classes?.course || '' };
  delete p.classes;
  cacheProfile(p);
  return p;
}

// Khôi phục phiên khi mở app. Trả { user, profile, offline } hoặc null (phải đăng nhập).
// Tài khoản bị giáo viên khoá (profiles.locked hoặc Supabase Auth đang cấm đăng nhập).
export const LOCKED_MSG = 'Tài khoản đã bị khoá. Liên hệ giáo viên để mở lại.';
const isLocked = (user, profile) => !!profile?.locked || (user?.banned_until && new Date(user.banned_until) > new Date());

export async function restore() {
  if (!configured()) return null;
  const local = storedUser();
  if (!local) return null;
  if (!navigator.onLine) return { user: local, profile: cachedProfile(local.id), offline: true };
  try { await loadLib(); } catch { return { user: local, profile: cachedProfile(local.id), offline: true }; }
  try {
    const { data, error } = await client().auth.getUser();
    if (error || !data?.user) {
      // Lỗi mạng: vẫn cho vào bằng phiên đã lưu. Lỗi xác thực (tài khoản bị xoá/khoá, phiên hết hạn): bắt đăng nhập lại.
      if (error && /fetch|network|Failed/i.test(error.message || '') ) return { user: local, profile: cachedProfile(local.id), offline: true };
      if (error && (/banned/i.test(error.message || '') || error.code === 'user_banned')) sessionStorage.setItem('hana.notice', LOCKED_MSG);
      await signOutLocal();
      return null;
    }
    let profile = null;
    try { profile = await loadProfile(data.user.id); } catch { profile = cachedProfile(data.user.id); }
    if (!profile) { await signOutLocal(); return null; }
    if (isLocked(data.user, profile)) { await signOutLocal(); sessionStorage.setItem('hana.notice', LOCKED_MSG); return null; }
    return { user: data.user, profile, offline: false };
  } catch {
    return { user: local, profile: cachedProfile(local.id), offline: true };
  }
}

export async function signIn(username, password) {
  await loadLib();
  const { data, error } = await client().auth.signInWithPassword({ email: emailOf(username), password });
  if (error) {
    if (/banned/i.test(error.message) || error.code === 'user_banned') throw new Error(LOCKED_MSG);
    throw new Error(/invalid/i.test(error.message) ? 'Sai tên đăng nhập hoặc mật khẩu.' : 'Không đăng nhập được: ' + error.message);
  }
  const profile = await loadProfile(data.user.id);
  if (!profile) { await signOutLocal(); throw new Error('Tài khoản chưa có hồ sơ. Liên hệ giáo viên.'); }
  if (isLocked(data.user, profile)) { await signOutLocal(); throw new Error(LOCKED_MSG); }
  return { user: data.user, profile };
}

export async function api(path, body, { auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const { data } = await client().auth.getSession();
    if (!data?.session) throw new Error('Phiên đăng nhập đã hết, hãy đăng nhập lại.');
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  let res;
  try { res = await fetch(`${CONFIG.API_BASE}/api/${path}`, { method: 'POST', headers, body: JSON.stringify(body || {}) }); }
  catch { throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
  let out = {};
  try { out = await res.json(); } catch { /* */ }
  if (!res.ok) throw new Error(out.error || `Lỗi máy chủ (${res.status})`);
  return out;
}

export async function signUp({ username, display_name, password, class_code }) {
  await api('signup', { username: normUser(username), display_name, password, class_code });
  return signIn(username, password);
}

// Đổi mật khẩu: phải nhập đúng mật khẩu hiện tại. Kiểm tra bằng một client tạm (không lưu phiên,
// không đụng phiên đang dùng), đúng mới cho đổi.
export async function changePassword(current, password) {
  await loadLib();
  const { data: sd } = await client().auth.getSession();
  const email = sd?.session?.user?.email;
  if (!email) throw new Error('Phiên đăng nhập đã hết, hãy đăng nhập lại.');
  const probe = globalThis.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'hana.verify' },
  });
  const { error: ve } = await probe.auth.signInWithPassword({ email, password: current });
  if (ve) throw new Error(/invalid/i.test(ve.message) ? 'Mật khẩu hiện tại không đúng.' : 'Không kiểm tra được mật khẩu: ' + ve.message);
  try { await probe.auth.signOut({ scope: 'local' }); } catch { /* */ }
  if (current === password) throw new Error('Mật khẩu mới phải khác mật khẩu hiện tại.');
  const { error } = await client().auth.updateUser({ password });
  if (error) throw new Error('Không đổi được mật khẩu: ' + error.message);
}

export async function signOutLocal() {
  try { await client().auth.signOut({ scope: 'local' }); } catch { /* */ }
  try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(PROFILE_KEY); } catch { /* */ }
}

// ---------- Giao diện đăng nhập / đăng ký (không phụ thuộc app.js) ----------
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
  return e;
}
const field = (label, input, hint) => el('label', { class: 'auth-field' }, el('span', {}, label), input, hint ? el('small', { class: 'muted' }, hint) : null);

export function renderAuth(root, onDone, { mode = 'login', notice = '' } = {}) {
  if (!notice) { notice = sessionStorage.getItem('hana.notice') || ''; sessionStorage.removeItem('hana.notice'); }
  document.body.classList.add('no-tabbar');
  const title = document.getElementById('page-title');
  if (title) title.textContent = 'Học JLPT cùng Hana';
  document.getElementById('back-btn')?.setAttribute('hidden', '');
  const err = el('p', { class: 'pill bad auth-err', role: 'alert', hidden: true });
  const show = m => { err.textContent = m; err.hidden = !m; };

  if (!configured()) {
    root.replaceChildren(el('div', { class: 'card auth-card' },
      el('img', { src: 'img/mochi/sad.webp', alt: '', class: 'auth-hana', width: 110, height: 110 }),
      el('h2', {}, 'Chưa kết nối máy chủ'),
      el('p', { class: 'muted' }, 'App chưa được cấu hình Supabase (js/config.js). Liên hệ người quản trị.')));
    return;
  }
  const user = el('input', { class: 'input', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: 20, required: true });
  const pw = el('input', { class: 'input', type: 'password', name: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password', minlength: mode === 'login' ? 1 : 8, required: true });
  const btn = el('button', { class: 'btn primary big', type: 'submit' }, mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản');
  const busy = on => { btn.disabled = on; btn.textContent = on ? 'Đang xử lý…' : (mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'); };
  let extra = [], getExtra = () => ({});
  if (mode === 'register') {
    const name = el('input', { class: 'input', name: 'display_name', autocomplete: 'nickname', maxlength: 40, required: true });
    const pw2 = el('input', { class: 'input', type: 'password', name: 'password2', autocomplete: 'new-password', required: true });
    const code = el('input', { class: 'input', name: 'class_code', autocapitalize: 'characters', spellcheck: 'false', maxlength: 24, required: true });
    extra = [field('Tên hiển thị', name, 'Tên Hana gọi bạn, vd. Lan'), null, field('Nhập lại mật khẩu', pw2), field('Mã lớp', code, 'Giáo viên phát cho bạn, vd. N5-2026')];
    getExtra = () => ({ display_name: name.value.trim(), password2: pw2.value, class_code: code.value.trim().toUpperCase() });
  }
  const submit = async e => {
    e.preventDefault(); show('');
    const u = normUser(user.value);
    if (!USERNAME_RE.test(u)) return show('Tên đăng nhập 3–20 ký tự, chỉ gồm chữ thường không dấu, số, dấu _ hoặc .');
    const x = getExtra();
    if (mode === 'register') {
      if (!x.display_name) return show('Hãy nhập tên hiển thị.');
      if (pw.value.length < 8) return show('Mật khẩu cần ít nhất 8 ký tự.');
      if (pw.value !== x.password2) return show('Hai lần nhập mật khẩu chưa khớp.');
      if (!x.class_code) return show('Hãy nhập mã lớp.');
    }
    busy(true);
    try {
      const r = mode === 'login' ? await signIn(u, pw.value) : await signUp({ username: u, display_name: x.display_name, password: pw.value, class_code: x.class_code });
      await onDone(r, { fresh: mode === 'register' });
    } catch (ex) { show(ex.message || String(ex)); busy(false); }
  };
  const swap = el('button', { class: 'btn ghost', type: 'button', onclick: () => renderAuth(root, onDone, { mode: mode === 'login' ? 'register' : 'login' }) },
    mode === 'login' ? 'Chưa có tài khoản? Đăng ký bằng mã lớp' : 'Đã có tài khoản? Đăng nhập');
  const fields = mode === 'login'
    ? [field('Tên đăng nhập', user), field('Mật khẩu', pw)]
    : [field('Tên đăng nhập', user, '3–20 ký tự: chữ thường không dấu, số, _ hoặc .'), extra[0], field('Mật khẩu', pw, 'Ít nhất 8 ký tự'), extra[2], extra[3]];
  root.replaceChildren(el('form', { class: 'card auth-card', onsubmit: submit, novalidate: true },
    el('img', { src: `img/mochi/${mode === 'login' ? 'wave' : 'happy'}.webp`, alt: '', class: 'auth-hana', width: 110, height: 110 }),
    el('h2', {}, mode === 'login' ? 'Chào mừng trở lại!' : 'Tạo tài khoản học'),
    el('p', { class: 'muted' }, mode === 'login' ? 'Đăng nhập để học tiếp cùng Hana. Tiến độ tự đồng bộ giữa các máy.' : 'Cần mã lớp do giáo viên cung cấp.'),
    notice ? el('p', { class: 'pill' }, notice) : null,
    ...fields, err, btn, swap,
    mode === 'login' ? el('p', { class: 'muted small' }, 'Quên mật khẩu? Nhờ giáo viên đặt lại giúp bạn.') : el('p', { class: 'muted small' }, 'App lưu tên đăng nhập, tên hiển thị, lớp và tiến độ học trên máy chủ Supabase để đồng bộ. Tên và cách Hana gọi bạn được đồng bộ; sinh nhật chỉ lưu trên máy này.')));
  setTimeout(() => user.focus(), 50);
}
