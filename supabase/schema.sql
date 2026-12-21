-- Học JLPT cùng Hana — schema Supabase (Postgres).
-- Chạy một lần trong Supabase Dashboard → SQL Editor → New query → dán toàn bộ → Run.
-- Chạy lại nhiều lần cũng được (dùng IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS).

-- ===== Bảng =====
create table if not exists public.classes (
  code        text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{2,23}$'),
  name        text not null default '',
  course      text not null default 'n5',
  active      boolean not null default true,      -- false = đóng đăng ký bằng mã này
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name  text not null default '' check (char_length(display_name) <= 40),
  class_code    text references public.classes(code) on update cascade on delete set null,
  role          text not null default 'student' check (role in ('student', 'admin')),
  created_at    timestamptz not null default now()
);
create index if not exists profiles_class_idx on public.profiles(class_code);
-- Khoá tài khoản (trang quản trị → Khoá): app không cho vào, tiến độ vẫn giữ. Thêm sau → dùng ALTER để chạy lại an toàn.
alter table public.profiles add column if not exists locked boolean not null default false;

create table if not exists public.progress (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  data         jsonb not null default '{}'::jsonb,
  xp_total     integer not null default 0,
  lessons_done integer not null default 0,
  streak       integer not null default 0,
  last_active  timestamptz,
  updated_at   timestamptz not null default now(),
  check (pg_column_size(data) < 2000000)            -- chặn bản ghi bất thường (> ~2 MB)
);

-- ===== Hàm kiểm quyền admin (security definer để không vướng RLS của chính profiles) =====
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ===== Row Level Security =====
alter table public.classes  enable row level security;
alter table public.profiles enable row level security;
alter table public.progress enable row level security;

-- classes: học viên đọc lớp của mình; admin đọc/tạo/sửa tất cả. (Đăng ký kiểm mã qua API bằng service_role.)
drop policy if exists classes_read on public.classes;
create policy classes_read on public.classes for select to authenticated
  using (public.is_admin() or code = (select class_code from public.profiles where id = auth.uid()));
drop policy if exists classes_admin_ins on public.classes;
create policy classes_admin_ins on public.classes for insert to authenticated with check (public.is_admin());
drop policy if exists classes_admin_upd on public.classes;
create policy classes_admin_upd on public.classes for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- profiles: tự đọc mình, admin đọc tất cả. Không có policy insert/update/delete cho client:
-- tạo hồ sơ, đổi lớp, đổi role chỉ làm qua API (service_role) → học viên không tự nâng quyền được.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- progress: tự đọc/ghi của mình; admin chỉ đọc.
drop policy if exists progress_read on public.progress;
create policy progress_read on public.progress for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists progress_ins on public.progress;
create policy progress_ins on public.progress for insert to authenticated with check (user_id = auth.uid());
drop policy if exists progress_upd on public.progress;
create policy progress_upd on public.progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== Quyền cho Data API (bắt buộc với dự án mới từ 2026) =====
revoke all on public.classes, public.profiles, public.progress from anon;
grant select, insert, update on public.classes to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.progress to authenticated;
grant all on public.classes, public.profiles, public.progress to service_role;

-- ===== Dữ liệu ban đầu (sửa tên lớp/mã theo ý) =====
-- insert into public.classes (code, name, course) values ('N5-2026', 'Lớp N5 của cô Hân', 'n5') on conflict do nothing;
-- Sau khi đăng ký tài khoản của bạn trong app, cấp quyền admin:
-- update public.profiles set role = 'admin' where username = 'ten_dang_nhap_cua_ban';
