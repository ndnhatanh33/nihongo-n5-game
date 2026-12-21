// POST /api/admin/student { action, ... } — quản lý tài khoản học viên (chỉ admin).
//   create { username, display_name, class_code }       → { id, password }  (mật khẩu tạm)
//   update { user_id, display_name?, username?, role? } → { ok }
//   lock / unlock { user_id }                           → { ok }  (khoá: không đăng nhập được, giữ nguyên tiến độ)
//   delete { user_id }                                  → { ok }  (xoá hẳn tài khoản + hồ sơ + tiến độ)
// Gộp 1 file để Vercel Hobby không tốn thêm nhiều Serverless Function.
import { handler, adminClient, fail, q, requireAdmin, tempPassword, createAccount, emailOf, USERNAME_RE, CODE_RE } from '../_lib.js';

const UUID_RE = /^[0-9a-f-]{36}$/i;
const LOCK_COL = 'Chưa có cột "locked": chạy lại file supabase/schema.sql trong Supabase → SQL Editor rồi thử lại.';
const missingCol = e => e && (e.code === '42703' || e.code === 'PGRST204' || /locked/.test(e.message || ''));

async function target(sb, body, me) {
  const id = String(body.user_id || '');
  if (!UUID_RE.test(id)) throw fail(400, 'Thiếu học viên');
  const p = await q(sb.from('profiles').select('id, username, role').eq('id', id).maybeSingle());
  if (!p) throw fail(404, 'Không tìm thấy tài khoản');
  return { ...p, self: id === me.id };
}
async function adminCount(sb) {
  const { count, error } = await sb.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin');
  if (error) throw fail(500, error.message);
  return count || 0;
}

const actions = {
  async create(sb, body) {
    const username = String(body.username || '').trim().toLowerCase();
    const display_name = String(body.display_name || '').trim().slice(0, 40);
    const class_code = String(body.class_code || '').trim().toUpperCase();
    if (!USERNAME_RE.test(username)) throw fail(400, 'Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, _ hoặc .');
    if (!display_name) throw fail(400, 'Hãy nhập tên hiển thị.');
    if (!CODE_RE.test(class_code)) throw fail(400, 'Hãy chọn lớp.');
    const cls = await q(sb.from('classes').select('code').eq('code', class_code).maybeSingle());
    if (!cls) throw fail(400, 'Không có lớp này');
    const password = tempPassword();
    const id = await createAccount(sb, { username, display_name, password, class_code });
    return { id, username, password };
  },

  async update(sb, body, me) {
    const t = await target(sb, body, me);
    const patch = {};
    if (body.display_name != null) {
      const d = String(body.display_name).trim().slice(0, 40);
      if (!d) throw fail(400, 'Tên hiển thị không được trống.');
      patch.display_name = d;
    }
    if (body.role != null && body.role !== t.role) {
      if (!['student', 'admin'].includes(body.role)) throw fail(400, 'Vai trò không hợp lệ');
      if (t.self) throw fail(400, 'Không tự đổi vai trò của chính mình.');
      if (t.role === 'admin' && await adminCount(sb) <= 1) throw fail(400, 'Phải còn ít nhất 1 quản trị viên.');
      patch.role = body.role;
    }
    let newUser = null;
    if (body.username != null) {
      const u = String(body.username).trim().toLowerCase();
      if (u !== t.username) {
        if (!USERNAME_RE.test(u)) throw fail(400, 'Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, _ hoặc .');
        const taken = await q(sb.from('profiles').select('id').eq('username', u).maybeSingle());
        if (taken) throw fail(409, 'Tên đăng nhập đã có người dùng, hãy chọn tên khác.');
        const { error } = await sb.auth.admin.updateUserById(t.id, { email: emailOf(u), email_confirm: true, user_metadata: { username: u } });
        if (error) throw fail(/already|exists|registered/i.test(error.message) ? 409 : 400, 'Không đổi được tên đăng nhập: ' + error.message);
        patch.username = u; newUser = u;
      }
    }
    if (!Object.keys(patch).length) return { ok: true };
    const { error } = await sb.from('profiles').update(patch).eq('id', t.id);
    if (error) {
      // Hồ sơ không lưu được → trả email đăng nhập về như cũ để tên đăng nhập trong 2 nơi khớp nhau.
      if (newUser) await sb.auth.admin.updateUserById(t.id, { email: emailOf(t.username), email_confirm: true, user_metadata: { username: t.username } });
      throw fail(500, 'Không lưu được: ' + error.message);
    }
    return { ok: true };
  },

  async lock(sb, body, me) { return setLock(sb, await target(sb, body, me), true); },
  async unlock(sb, body, me) { return setLock(sb, await target(sb, body, me), false); },

  async delete(sb, body, me) {
    const t = await target(sb, body, me);
    if (t.self) throw fail(400, 'Không tự xoá tài khoản của chính mình.');
    if (t.role === 'admin' && await adminCount(sb) <= 1) throw fail(400, 'Phải còn ít nhất 1 quản trị viên.');
    const { error } = await sb.auth.admin.deleteUser(t.id);
    if (error) throw fail(400, 'Không xoá được: ' + error.message);
    // profiles (FK auth.users on delete cascade) và progress (FK profiles on delete cascade) tự xoá theo.
    return { ok: true };
  },
};

async function setLock(sb, t, on) {
  if (t.self) throw fail(400, 'Không tự khoá tài khoản của chính mình.');
  const { error } = await sb.from('profiles').update({ locked: on }).eq('id', t.id);
  if (error) throw fail(missingCol(error) ? 400 : 500, missingCol(error) ? LOCK_COL : 'Không lưu được: ' + error.message);
  // ~100 năm = khoá cho tới khi mở lại; 'none' = bỏ khoá.
  const { error: ae } = await sb.auth.admin.updateUserById(t.id, { ban_duration: on ? '876000h' : 'none' });
  if (ae) {
    await sb.from('profiles').update({ locked: !on }).eq('id', t.id);
    throw fail(400, (on ? 'Không khoá được: ' : 'Không mở khoá được: ') + ae.message);
  }
  return { ok: true };
}

export default handler(async (body, req) => {
  const me = await requireAdmin(req);
  const fn = actions[String(body.action || '')];
  if (!fn) throw fail(400, 'Thao tác không hợp lệ');
  return fn(adminClient(), body, me);
});
