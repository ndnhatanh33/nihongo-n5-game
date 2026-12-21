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

// ----- /api/admin/student: thêm / sửa / khoá / xoá -----
const st = (body, token = ad.token) => post('admin/student', body, token);
assert.equal((await st({ action: 'create', username: 'x' + sfx, display_name: 'X', class_code: code }, a.token)).status, 403, 'học viên gọi student API → 403');
assert.equal((await post('admin/student', { action: 'create' })).status, 401);
assert.equal((await st({ action: 'bogus' })).status, 400);
const NU = 'rn' + sfx;
const cr = await st({ action: 'create', username: NU, display_name: 'Mới', class_code: code });
assert.equal(cr.status, 200, JSON.stringify(cr.body)); assert.ok(cr.body.password.length >= 10);
const nu = await login(NU, cr.body.password);
assert.equal((await st({ action: 'create', username: NU, display_name: 'Trùng', class_code: code })).status, 409, 'tên trùng → 409');
assert.equal((await st({ action: 'create', username: 'Sai Ten', display_name: 'x', class_code: code })).status, 400);
// Sửa tên hiển thị + tên đăng nhập
const NU2 = 'rm' + sfx;
assert.equal((await st({ action: 'update', user_id: nu.user.id, display_name: 'Tên Mới', username: NU2 })).status, 200);
const p2 = (await svc.from('profiles').select('username, display_name').eq('id', nu.user.id).single()).data;
assert.equal(p2.username, NU2); assert.equal(p2.display_name, 'Tên Mới');
await login(NU2, cr.body.password);
await assert.rejects(login(NU, cr.body.password), 'tên đăng nhập cũ không còn dùng được');
assert.equal((await st({ action: 'update', user_id: nu.user.id, username: B })).status, 409, 'đổi sang tên đã có → 409');
// Vai trò
assert.equal((await st({ action: 'update', user_id: nu.user.id, role: 'admin' })).status, 200);
assert.equal((await svc.from('profiles').select('role').eq('id', nu.user.id).single()).data.role, 'admin');
assert.equal((await st({ action: 'update', user_id: nu.user.id, role: 'student' })).status, 200);
assert.equal((await st({ action: 'update', user_id: ad.user.id, role: 'student' })).status, 400, 'không tự hạ quyền');
assert.equal((await st({ action: 'lock', user_id: ad.user.id })).status, 400, 'không tự khoá');
assert.equal((await st({ action: 'delete', user_id: ad.user.id })).status, 400, 'không tự xoá');
// Khoá / mở khoá
assert.equal((await st({ action: 'lock', user_id: nu.user.id })).status, 200);
assert.equal((await svc.from('profiles').select('locked').eq('id', nu.user.id).single()).data.locked, true);
await assert.rejects(login(NU2, cr.body.password), 'tài khoản bị khoá không đăng nhập được');
assert.equal((await st({ action: 'unlock', user_id: nu.user.id })).status, 200);
await login(NU2, cr.body.password);
// Xoá hẳn: hồ sơ + tiến độ biến mất
const nu2 = await login(NU2, cr.body.password);
assert.ok(!(await nu2.c.from('progress').upsert({ user_id: nu.user.id, data: { x: 1 }, xp_total: 5 })).error);
assert.equal((await st({ action: 'delete', user_id: nu.user.id })).status, 200);
assert.equal((await svc.from('profiles').select('id').eq('id', nu.user.id)).data.length, 0, 'hồ sơ đã xoá');
assert.equal((await svc.from('progress').select('user_id').eq('user_id', nu.user.id)).data.length, 0, 'tiến độ đã xoá');
await assert.rejects(login(NU2, cr.body.password), 'tài khoản đã xoá không đăng nhập được');
assert.equal((await st({ action: 'delete', user_id: nu.user.id })).status, 404);
console.log('✓ RLS + API (kể cả thêm/sửa/khoá/xoá học viên): tất cả kiểm tra đều qua');
