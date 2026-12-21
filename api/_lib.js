// Dùng chung cho các hàm /api (Vercel Serverless, Node). File bắt đầu bằng "_" không thành route.
// SUPABASE_SERVICE_ROLE_KEY chỉ có ở Environment Variables của Vercel — không bao giờ gửi xuống trình duyệt.
import { createClient } from '@supabase/supabase-js';
import { CONFIG } from '../js/config.js';

export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
export const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,23}$/;
export const emailOf = u => `${u}@${CONFIG.USER_DOMAIN}`;

let admin = null;
export function adminClient() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw Object.assign(new Error('Máy chủ chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY'), { status: 500 });
  if (!admin) admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

export const fail = (status, error) => Object.assign(new Error(error), { status });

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
  const { data: p } = await sb.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (p?.role !== 'admin') throw fail(403, 'Chỉ quản trị viên được làm việc này');
  return data.user;
}

// Mật khẩu tạm dễ đọc (bỏ ký tự dễ nhầm 0/O, 1/l/I).
export function tempPassword(n = 10) {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = new Uint32Array(n); crypto.getRandomValues(buf);
  return Array.from(buf, x => a[x % a.length]).join('');
}
