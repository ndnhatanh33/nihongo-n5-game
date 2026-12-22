// Đăng nhập sẵn cho E2E: tạo tài khoản mới qua /api/signup (mã lớp thử), lấy phiên bằng supabase-js
// rồi bơm vào trang (localStorage 'hana.auth') trước khi app chạy. window.__N5KEY = khoá tiến độ của tài khoản.
// Cần: HANA_TEST_ANON (publishable/anon key), tuỳ chọn HANA_TEST_SB (mặc định http://localhost:54321),
// HANA_TEST_CLASS (mặc định N5-TEST).
const SB = process.env.HANA_TEST_SB || 'http://localhost:54321';
const ANON = process.env.HANA_TEST_ANON;
const CLASS = process.env.HANA_TEST_CLASS || 'N5-TEST';
const DOMAIN = 'users.hana-jlpt.invalid';
let n = 0;

async function createUser(base, { display = 'Test', password = 'matkhau123' } = {}) {
  const username = `t${Date.now().toString(36)}${process.pid.toString(36)}${(n++).toString(36)}`.slice(0, 20);
  const r = await fetch(new URL('api/signup', base), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, display_name: display, password, class_code: CLASS }) });
  if (!r.ok) throw new Error('Tạo tài khoản thử lỗi: ' + (await r.text()));
  return { username, password };
}
async function sessionFor(username, password) {
  const { createClient } = await import('@supabase/supabase-js');
  const c = createClient(SB, ANON, { auth: { persistSession: false } });
  const { data, error } = await c.auth.signInWithPassword({ email: `${username}@${DOMAIN}`, password });
  if (error) throw error;
  const { data: prof } = await c.from('profiles').select('id, username, display_name, class_code, role').eq('id', data.user.id).single();
  return { session: data.session, profile: prof };
}
// Bơm cấu hình (không đăng nhập) — dùng cho màn đăng nhập.
async function configOnly(ctx) {
  if (!ANON) throw new Error('Thiếu HANA_TEST_ANON');
  await ctx.addInitScript(cfg => { window.HANA_CONFIG = cfg; }, { SUPABASE_URL: SB, SUPABASE_KEY: ANON });
}
async function loginContext(ctx, base, opts = {}) {
  await configOnly(ctx);
  const acc = opts.account || await createUser(base, opts);
  const { session, profile } = await sessionFor(acc.username, acc.password);
  // opts.sync === false: tắt tự đồng bộ (cho các bộ test giao diện tự ghi đè tiến độ trong localStorage).
  if (opts.sync === false) await ctx.addInitScript(() => { window.HANA_TEST_NOSYNC = true; });
  await ctx.addInitScript(({ session, profile, seedCall }) => {
    window.__N5KEY = 'n5game.v1.' + profile.id;
    if (!localStorage.getItem('hana.auth')) {
      localStorage.setItem('hana.auth', JSON.stringify(session));
      localStorage.setItem('hana.profile', JSON.stringify(profile));
      localStorage.setItem('hana.legacyAsked.' + profile.id, '1');
    }
    // Đã qua màn chào (tên + giới tính) trên máy này, trừ khi test muốn kiểm tra màn chào.
    if (seedCall && !localStorage.getItem(window.__N5KEY)) localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: profile.display_name, call: 'co' } }));
  }, { session, profile, seedCall: !opts.welcome });
  return { ...acc, profile };
}
module.exports = { loginContext, configOnly, createUser, sessionFor, SB, ANON };
