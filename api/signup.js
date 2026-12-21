// POST /api/signup { username, display_name, password, class_code }
// Đăng ký công khai bị TẮT trong Supabase; chỉ hàm này (service_role) tạo được tài khoản, sau khi kiểm mã lớp.
import { handler, adminClient, fail, q, USERNAME_RE, CODE_RE, emailOf } from './_lib.js';

export default handler(async body => {
  const username = String(body.username || '').trim().toLowerCase();
  const display_name = String(body.display_name || '').trim().slice(0, 40);
  const password = String(body.password || '');
  const class_code = String(body.class_code || '').trim().toUpperCase();
  if (!USERNAME_RE.test(username)) throw fail(400, 'Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, _ hoặc .');
  if (!display_name) throw fail(400, 'Hãy nhập tên hiển thị.');
  if (password.length < 8 || password.length > 72) throw fail(400, 'Mật khẩu cần 8–72 ký tự.');
  if (!CODE_RE.test(class_code)) throw fail(400, 'Mã lớp không đúng.');
  const sb = adminClient();
  const cls = await q(sb.from('classes').select('code, active').eq('code', class_code).maybeSingle());
  if (!cls || !cls.active) throw fail(400, 'Mã lớp không đúng hoặc lớp đã đóng đăng ký.');
  const taken = await q(sb.from('profiles').select('id').eq('username', username).maybeSingle());
  if (taken) throw fail(409, 'Tên đăng nhập đã có người dùng, hãy chọn tên khác.');
  const { data, error } = await sb.auth.admin.createUser({ email: emailOf(username), password, email_confirm: true, user_metadata: { username, display_name } });
  if (error) {
    if (/already|registered|exists/i.test(error.message)) throw fail(409, 'Tên đăng nhập đã có người dùng, hãy chọn tên khác.');
    if (/password/i.test(error.message)) throw fail(400, 'Mật khẩu chưa đạt yêu cầu: ' + error.message);
    console.error('createUser lỗi:', error);
    throw fail(500, 'Không tạo được tài khoản: ' + error.message + ' (kiểm tra SUPABASE_SERVICE_ROLE_KEY trên Vercel).');
  }
  const { error: pe } = await sb.from('profiles').insert({ id: data.user.id, username, display_name, class_code, role: 'student' });
  if (pe) { await sb.auth.admin.deleteUser(data.user.id); throw pe; }
  return { ok: true };
});
