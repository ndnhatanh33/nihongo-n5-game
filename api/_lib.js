// Dùng chung cho các hàm /api (Vercel Serverless, Node). File bắt đầu bằng "_" không thành route.
// SUPABASE_SERVICE_ROLE_KEY chỉ có ở Environment Variables của Vercel — không bao giờ gửi xuống trình duyệt.
import { createClient } from '@supabase/supabase-js';
import { CONFIG } from '../js/config.js';

export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
export const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,23}$/;
export const emailOf = u => `${u}@${CONFIG.USER_DOMAIN}`;

let admin = null;
export function adminClient() {
  // Chấp nhận cả URL dán kèm /rest/v1/ hoặc dấu / cuối.
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/(rest|auth)\/v1\/?$/, '').replace(/\/+$/, '');
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (key.startsWith('sb_publishable_')) throw Object.assign(new Error('SUPABASE_SERVICE_ROLE_KEY trên Vercel đang là publishable key — cần Secret key (sb_secret_…) hoặc service_role.'), { status: 500 });
  if (!url || !key) throw Object.assign(new Error('Máy chủ chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY'), { status: 500 });
  if (!admin) admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

export const fail = (status, error) => Object.assign(new Error(error), { status });
// Đọc DB qua service key: lỗi (sai URL/khoá, thiếu quyền) phải báo rõ, không được coi như "không tìm thấy".
export async function q(query) {
  const { data, error } = await query;
  if (error) {
    console.error('Supabase lỗi:', error);
    throw fail(500, `Máy chủ không đọc được dữ liệu (${error.code || ''} ${error.message || error}). Kiểm tra SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY trên Vercel rồi Redeploy.`);
  }
  return data;
}

export function handler(fn) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).json({ error: 'Chỉ nhận POST' });
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      res.status(200).json(await fn(body, req));
    } catch (e) {
      if (!e.status) console.error(e);
      res.status(e.status || 500).json({ error: e.status ? e.message : 'Lỗi máy chủ, thử lại sau.' });
    }
  };
}

// Người gọi phải đăng nhập và có role admin.
export async function requireAdmin(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) throw fail(401, 'Chưa đăng nhập');
  const sb = adminClient();
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) throw fail(401, 'Phiên đăng nhập không hợp lệ');
  const p = await q(sb.from('profiles').select('role').eq('id', data.user.id).maybeSingle());
  if (p?.role !== 'admin') throw fail(403, 'Chỉ quản trị viên được làm việc này');
  return data.user;
}

// Mật khẩu tạm dễ đọc (bỏ ký tự dễ nhầm 0/O, 1/l/I).
export function tempPassword(n = 10) {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = new Uint32Array(n); crypto.getRandomValues(buf);
  return Array.from(buf, x => a[x % a.length]).join('');
}

// Tạo tài khoản (Auth + hồ sơ). Hồ sơ lỗi thì xoá user vừa tạo để không còn tài khoản "mồ côi".
export async function createAccount(sb, { username, display_name, password, class_code, role = 'student' }) {
  const taken = await q(sb.from('profiles').select('id').eq('username', username).maybeSingle());
  if (taken) throw fail(409, 'Tên đăng nhập đã có người dùng, hãy chọn tên khác.');
  const { data, error } = await sb.auth.admin.createUser({ email: emailOf(username), password, email_confirm: true, user_metadata: { username, display_name } });
  if (error) {
    if (/already|registered|exists/i.test(error.message)) throw fail(409, 'Tên đăng nhập đã có người dùng, hãy chọn tên khác.');
    if (/password/i.test(error.message)) throw fail(400, 'Mật khẩu chưa đạt yêu cầu: ' + error.message);
    console.error('createUser lỗi:', error);
    throw fail(500, 'Không tạo được tài khoản: ' + error.message + ' (kiểm tra SUPABASE_SERVICE_ROLE_KEY trên Vercel).');
  }
  const { error: pe } = await sb.from('profiles').insert({ id: data.user.id, username, display_name, class_code, role });
  if (pe) { await sb.auth.admin.deleteUser(data.user.id); throw fail(500, 'Không tạo được hồ sơ: ' + pe.message); }
  return data.user.id;
}
