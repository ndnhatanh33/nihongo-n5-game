// Cấu hình máy chủ. SUPABASE_URL và SUPABASE_KEY (publishable / anon key) là thông tin CÔNG KHAI theo thiết kế
// của Supabase: dữ liệu được bảo vệ bằng Row Level Security (supabase/schema.sql), không phải bằng việc giấu khoá.
// TUYỆT ĐỐI không đặt service_role / secret key ở đây — khoá đó chỉ nằm trong Environment Variables của Vercel.
const DEFAULTS = {
  SUPABASE_URL: '',          // vd. https://abcdefgh.supabase.co
  SUPABASE_KEY: '',          // vd. sb_publishable_... (hoặc anon key dạng eyJ...)
  API_BASE: '',              // '' = cùng tên miền (Vercel /api/...)
  USER_DOMAIN: 'users.hana-jlpt.invalid', // email nội bộ <tên đăng nhập>@USER_DOMAIN; đuôi .invalid (RFC 2606) không bao giờ nhận mail
  APP_URL: '',               // địa chỉ chính thức trên Vercel; bản GitHub Pages cũ sẽ chỉ sang đây
};
// Cho phép test ghi đè (Playwright addInitScript đặt window.HANA_CONFIG).
export const CONFIG = { ...DEFAULTS, ...(globalThis.HANA_CONFIG || {}) };
export const configured = () => !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY);
