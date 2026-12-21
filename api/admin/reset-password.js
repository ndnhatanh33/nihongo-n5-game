// POST /api/admin/reset-password { user_id } → { password } (mật khẩu tạm, admin chép gửi học viên)
import { handler, adminClient, fail, requireAdmin, tempPassword } from '../_lib.js';

export default handler(async (body, req) => {
  await requireAdmin(req);
  const id = String(body.user_id || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw fail(400, 'Thiếu học viên');
  const password = tempPassword();
  const { error } = await adminClient().auth.admin.updateUserById(id, { password });
  if (error) throw fail(400, 'Không đặt lại được: ' + error.message);
  return { password };
});
