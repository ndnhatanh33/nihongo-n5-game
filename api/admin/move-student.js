// POST /api/admin/move-student { user_id, class_code } — chuyển học viên sang lớp khác.
import { handler, adminClient, fail, requireAdmin, CODE_RE } from '../_lib.js';

export default handler(async (body, req) => {
  await requireAdmin(req);
  const id = String(body.user_id || ''), code = String(body.class_code || '').toUpperCase();
  if (!/^[0-9a-f-]{36}$/i.test(id) || !CODE_RE.test(code)) throw fail(400, 'Thiếu thông tin');
  const sb = adminClient();
  const { data: cls } = await sb.from('classes').select('code').eq('code', code).maybeSingle();
  if (!cls) throw fail(400, 'Không có lớp này');
  const { error } = await sb.from('profiles').update({ class_code: code }).eq('id', id);
  if (error) throw error;
  return { ok: true };
});
