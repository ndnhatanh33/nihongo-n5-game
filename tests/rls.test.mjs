// Kiểm RLS + API trên Supabase chạy thử (GoTrue + PostgREST qua cổng 54321) và dev-server :8090.
//   HANA_TEST_ANON=... HANA_TEST_SERVICE=... node tests/rls.test.mjs
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
const URL = process.env.SB_URL || 'http://localhost:54321', APP = process.env.APP || 'http://localhost:8090';
const ANON = process.env.HANA_TEST_ANON || process.env.ANON_KEY;
const DOMAIN = 'users.hana-jlpt.invalid';
const post = async (p, body, token) => { const r = await fetch(`${APP}/api/${p}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const login = async (u, pw) => { const c = createClient(URL, ANON, { auth: { persistSession: false } }); const { data, error } = await c.auth.signInWithPassword({ email: `${u}@${DOMAIN}`, password: pw }); if (error) throw error; return { c, user: data.user, token: data.session.access_token }; };
const sfx = Date.now().toString(36).slice(-5);
const A = 'ra' + sfx, B = 'rb' + sfx, AD = 'rad' + sfx;
for (const u of [A, B, AD]) assert.equal((await post('signup', { username: u, display_name: u, password: 'matkhau123', class_code: 'N5-TEST' })).status, 200);
// Đăng ký thẳng qua Supabase (bỏ qua mã lớp) phải bị chặn
{ const c = createClient(URL, ANON, { auth: { persistSession: false } }); const { error } = await c.auth.signUp({ email: `hack${sfx}@${DOMAIN}`, password: 'matkhau123' }); assert.ok(error, 'signUp công khai phải bị tắt'); }
const a = await login(A, 'matkhau123'), b = await login(B, 'matkhau123');
assert.equal((await a.c.from('progress').upsert({ user_id: a.user.id, data: { xp: { total: 5 } }, xp_total: 5 })).error, null);
assert.ok((await a.c.from('progress').upsert({ user_id: b.user.id, data: {}, xp_total: 999 })).error, 'A không được ghi tiến độ của B');
assert.equal((await b.c.from('progress').select('*').eq('user_id', a.user.id)).data.length, 0, 'B không đọc được tiến độ A');
assert.equal((await b.c.from('profiles').select('*')).data.length, 1, 'học viên chỉ thấy hồ sơ của mình');
{ const r = await a.c.from('profiles').update({ role: 'admin' }).eq('id', a.user.id).select(); assert.ok(r.error || !r.data?.length, 'không tự nâng role'); }
{ const r = await a.c.from('classes').insert({ code: 'HACK-' + sfx.toUpperCase(), name: 'x' }); assert.ok(r.error, 'học viên không tạo lớp'); }
assert.equal((await post('admin/reset-password', { user_id: b.user.id }, a.token)).status, 403, 'học viên gọi reset-pw → 403');
assert.equal((await post('admin/reset-password', { user_id: b.user.id })).status, 401);
// Cấp admin (giả lập bước SQL trong hướng dẫn) rồi kiểm quyền admin
const svc = createClient(URL, process.env.HANA_TEST_SERVICE || process.env.SERVICE_KEY, { auth: { persistSession: false } });
await svc.from('profiles').update({ role: 'admin' }).eq('username', AD);
const ad = await login(AD, 'matkhau123');
assert.ok((await ad.c.from('progress').select('user_id')).data.some(r => r.user_id === a.user.id), 'admin đọc được tiến độ học viên');
assert.ok((await ad.c.from('profiles').select('id')).data.length >= 3, 'admin thấy mọi hồ sơ');
assert.ok((await ad.c.from('progress').update({ xp_total: 1 }).eq('user_id', a.user.id).select()).data?.length !== 1, 'admin không sửa tiến độ học viên');
const code = 'N5-R' + sfx.toUpperCase();
assert.equal((await ad.c.from('classes').insert({ code, name: 'Lớp R', course: 'n5' })).error, null, 'admin tạo lớp');
const rp = await post('admin/reset-password', { user_id: b.user.id }, ad.token);
assert.equal(rp.status, 200); assert.ok(rp.body.password.length >= 10);
await login(B, rp.body.password);
await assert.rejects(login(B, 'matkhau123'), 'mật khẩu cũ không còn dùng được');
assert.equal((await post('admin/move-student', { user_id: b.user.id, class_code: code }, ad.token)).status, 200);
assert.equal((await svc.from('profiles').select('class_code').eq('id', b.user.id).single()).data.class_code, code);
console.log('✓ RLS + API: tất cả kiểm tra đều qua');
