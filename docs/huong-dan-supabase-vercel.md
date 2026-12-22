# Hướng dẫn triển khai "Học JLPT cùng Hana" lên Vercel + Supabase

App gồm 2 phần:

- **Vercel**: phục vụ app (file tĩnh) và 3 hàm `/api`:
  - đăng ký có mã lớp;
  - đặt lại mật khẩu;
  - chuyển lớp.
- **Supabase**: lo đăng nhập (Auth) và lưu tiến độ (Postgres có Row Level Security).

Cả hai đều dùng gói Free/Hobby, không cần thẻ. Toàn bộ mất khoảng 20–30 phút.

> Tên menu ghi theo giao diện dashboard cuối 2026. Nếu không thấy đúng chỗ, xem ghi chú "nếu không thấy" ở từng bước.

---

## 1. Tạo dự án Supabase

1. Vào https://supabase.com → **Start your project**, đăng nhập bằng GitHub.
2. **New project**:
   - Organization: cá nhân (Free).
   - Name: `hana-jlpt`.
   - Database Password: bấm **Generate**, lưu vào trình quản lý mật khẩu. App không dùng mật khẩu này, nhưng giữ lại để quản trị DB.
   - Region: **Southeast Asia (Singapore)**, gần Việt Nam nhất.
   - Bấm **Create new project** và chờ khoảng 2 phút.
3. **Tạo bảng và quyền:**
   1. Menu trái chọn **SQL Editor** → **New query**.
   2. Mở file `supabase/schema.sql` trong repo, chép **toàn bộ** và dán vào.
   3. Bấm **Run**. Kết quả phải là `Success. No rows returned`.
   - Chạy lại nhiều lần cũng không sao, script không xoá dữ liệu.
4. **Tắt đăng ký công khai.** Chỉ `/api/signup` mới tạo được tài khoản, sau khi đã kiểm mã lớp.
   1. Vào **Authentication** → **Sign In / Providers**.
   2. Tắt **Allow new users to sign up** → **Save**.
   - Nếu không thấy: tìm ở **Authentication → Providers → Email**. Một số phiên bản đặt tên là "Enable sign ups".
5. **Tắt xác nhận email.** Tài khoản dùng email nội bộ `…@users.hana-jlpt.invalid`, không có hộp thư thật.
   1. Vào **Authentication → Sign In / Providers → Email**.
   2. Tắt **Confirm email** → **Save**.
   - Thật ra `/api/signup` đã tạo user ở trạng thái "đã xác nhận" sẵn. Tắt bước này chỉ để chắc chắn.
6. **Lấy khoá.** Vào **Project Settings** (bánh răng) → **API Keys**, chép 3 thứ:
   - **Project URL** (dạng `https://abcdxyz.supabase.co`). Nếu không thấy ở trang API Keys thì vào **Project Settings → Data API**.
   - **Publishable key** (`sb_publishable_…`): **công khai**, sẽ nằm trong code app.
   - **Secret key** (`sb_secret_…`, bấm **Reveal**): **BÍ MẬT**.
     - Chỉ dán vào Vercel ở bước 2.
     - Không dán vào chat, không commit, không gửi qua Zalo/mail.
     - Ai có khoá này là có toàn quyền với DB.
   - Nếu dự án chỉ có tab **Legacy API keys**: dùng `anon` thay cho publishable key, và `service_role` thay cho secret key. Code chạy được với cả hai loại.

## 2. Tạo dự án Vercel

1. Vào https://vercel.com → **Sign Up** bằng GitHub (chọn gói **Hobby**).
2. **Add New… → Project** → **Import** repo `nihongo-n5-game`.
   - Nếu không thấy repo: bấm **Adjust GitHub App Permissions** và cho phép repo này.
3. Màn hình cấu hình:
   - **Framework Preset**: `Other`.
   - **Root Directory**: `./`.
   - **Build Command**: để trống hoặc bật override và để rỗng. Output Directory: để mặc định.
   - Vercel tự chạy `npm install` để cài `@supabase/supabase-js` cho thư mục `api/`.
4. Mở **Environment Variables**, thêm 2 biến cho cả Production và Preview:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL ở bước 1.6 |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_…`) hoặc `service_role` ở bước 1.6 |

5. Bấm **Deploy**. Xong sẽ có địa chỉ dạng `https://nihongo-n5-game.vercel.app` (hoặc tên tương tự). Ghi lại.
   - Đổi biến môi trường sau khi deploy: vào **Settings → Environment Variables**, sửa, rồi **Deployments → ⋯ → Redeploy**.

## 3. Nối app với Supabase

Sửa file `js/config.js` (2 dòng đầu):

```js
SUPABASE_URL: 'https://abcdxyz.supabase.co',
SUPABASE_KEY: 'sb_publishable_xxxxxxxx',
APP_URL: 'https://nihongo-n5-game.vercel.app/',
```

Commit và push lên nhánh mà Vercel đang deploy. Vercel tự deploy lại sau khoảng 1 phút.

- Publishable/anon key là thông tin **công khai theo thiết kế**. Dữ liệu được bảo vệ bằng RLS trong `schema.sql`, không phải bằng việc giấu khoá. Hoàn toàn có thể gửi khoá này cho Claude để nối và chạy test.
- `APP_URL` khiến bản cũ trên GitHub Pages hiện thông báo "App đã chuyển sang địa chỉ mới".

## 4. Tạo lớp và tài khoản quản trị

1. **Tạo lớp đầu tiên.** Vào Supabase → **SQL Editor** → New query:

   ```sql
   insert into public.classes (code, name, course)
   values ('N5-2026', 'Lớp N5 của cô Hân', 'n5')
   on conflict do nothing;
   ```

   Quy tắc mã lớp: 3–24 ký tự, chữ IN HOA, số, dấu `-`. Mã này là "chìa khoá" để học viên đăng ký.

2. Mở app trên Vercel → **Đăng ký**:
   - tên đăng nhập của bạn;
   - tên hiển thị;
   - mật khẩu 2 lần;
   - mã lớp `N5-2026`.

   Làm tương tự cho tài khoản của Hân.

3. **Cấp quyền admin** (SQL Editor):

   ```sql
   update public.profiles set role = 'admin'
   where username in ('ten_cua_ban', 'ten_cua_han');
   ```

4. Đăng nhập lại. Vào **Cài đặt → Tài khoản → 🏫 Quản trị lớp** (hoặc `#/admin`). Từ đây, các lớp sau tạo ngay trên giao diện, không cần SQL nữa.

## 5. Dùng hằng ngày

- **Học viên đăng ký:** gửi link app + mã lớp. Học viên tự đăng ký, tiến độ tự đồng bộ khi có mạng.
- **Quên mật khẩu:**
  1. Vào Quản trị → chọn lớp → bấm vào học viên → **Đặt lại mật khẩu**.
  2. Chép mật khẩu tạm gửi cho học viên.
  3. Học viên đăng nhập rồi tự đổi trong **Cài đặt → Tài khoản → Đổi mật khẩu**.
- **Đóng đăng ký:** trong Quản trị, ở khung **Lớp học** bấm **⋯ → Đóng đăng ký**. Mã cũ không dùng để đăng ký được nữa, người đã có tài khoản vẫn học bình thường.
- **Thêm học viên (không cần mã lớp):** Quản trị → chọn lớp → **＋ Thêm học viên** → nhập tên đăng nhập + tên hiển thị → **Thêm**. App hiện mật khẩu tạm, bấm **📋 Chép** rồi gửi riêng cho học viên.
- **Sửa / khoá / xoá học viên:** Quản trị → bấm tên học viên → tab **Tài khoản**:
  - **Sửa thông tin:** tên hiển thị, tên đăng nhập (học viên phải đăng nhập bằng tên mới), vai trò Học viên ↔ Quản trị viên. Không tự đổi vai trò của chính mình; luôn phải còn ít nhất 1 quản trị viên.
  - **🔒 Khoá tài khoản:** học viên không vào được app, tiến độ vẫn giữ. Bấm **🔓 Mở khoá** để cho vào lại.
  - **🗑 Xoá học viên:** xoá hẳn tài khoản và toàn bộ tiến độ, **không khôi phục được**. App tải file sao lưu JSON về máy trước, rồi bắt gõ lại tên đăng nhập để xác nhận.
- **Tài khoản quản trị** hiện ở thẻ riêng **Quản trị viên**, không tính vào danh sách và số liệu học viên.
- **Sao lưu:** Quản trị → **⋯ → Xuất JSON (sao lưu)**. Gói Free **không có sao lưu tự động**, nên xuất định kỳ, ví dụ cuối mỗi tuần.

### Cập nhật 12/2026: chạy lại `schema.sql` một lần

Chức năng **Khoá tài khoản** cần thêm cột `locked` vào bảng `profiles`:
1. Supabase Dashboard → **SQL Editor** → **New query**.
2. Dán **toàn bộ** file `supabase/schema.sql` mới nhất → **Run**.
   - File chạy lại an toàn: chỉ thêm cột còn thiếu (`alter table … add column if not exists`), không xoá dữ liệu.
3. Chưa chạy thì bấm Khoá sẽ báo "Chưa có cột locked: chạy lại file supabase/schema.sql…"; các chức năng khác vẫn dùng bình thường.

## 6. Giới hạn gói miễn phí cần nhớ

- **Supabase Free:**
  - 50.000 người dùng hoạt động/tháng;
  - DB 500 MB (mỗi học viên khoảng 0,1–0,5 MB);
  - 5 GB băng thông/tháng.

  Lớp 30–40 người dùng rất thoải mái.
- **Supabase tự tạm dừng dự án nếu 7 ngày không có ai dùng**, ví dụ nghỉ Tết. Dữ liệu không mất. Vào dashboard bấm **Restore project**, chờ vài phút.
- **Vercel Hobby chỉ dành cho mục đích cá nhân, phi thương mại.** Nếu app gắn với khoá học có thu phí, nên lên Pro hoặc hỏi Vercel Support. Xem https://vercel.com/docs/limits/fair-use-guidelines
- Hai bên thay đổi giới hạn theo thời gian. Kiểm tra lại tại https://supabase.com/pricing và https://vercel.com/pricing

## 7. Kiểm tra nhanh sau khi triển khai

1. Mở app ở cửa sổ ẩn danh: chỉ thấy màn **Đăng nhập**.
2. Đăng ký bằng mã lớp sai: bị từ chối. Mã đúng: vào được app.
3. Học 1 trò chơi. Biểu tượng ☁️ trên thanh tiêu đề chuyển từ ⏳ sang ☁️ (đã đồng bộ).
4. Đăng nhập cùng tài khoản trên máy/trình duyệt khác: thấy đúng XP.
5. Tài khoản học viên mở `#/admin`: thấy "🔒 Không có quyền".

## Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Màn đăng nhập báo "Chưa kết nối máy chủ" | Chưa điền `js/config.js` (bước 3), hoặc chưa deploy lại. |
| Đăng ký báo "Lỗi máy chủ" | Thiếu hoặc sai 2 biến môi trường Vercel. Xem **Vercel → Project → Logs**. Sửa biến xong phải **Redeploy**. Nếu log báo lỗi xác thực khi dùng secret key `sb_secret_…`, thử thay bằng khoá `service_role` (tab Legacy API keys). |
| Đăng ký báo "Mã lớp không đúng hoặc lớp đã đóng" | Mã chưa tạo, sai chữ hoa/thường, hoặc lớp đang đóng. |
| Đăng nhập được nhưng không lưu lên server (⚠️) | Chưa chạy `schema.sql`, hoặc chạy thiếu phần GRANT. Chạy lại toàn bộ file. |
| App mở rất chậm / lỗi sau 1 tuần nghỉ | Dự án Supabase bị tạm dừng. Vào dashboard → **Restore**. |
