# SONNESTRA — Web (Netlify)

Phần giao diện và API của SONNESTRA. Deploy trên Netlify.
Worker tạo video và media server chạy riêng trên VPS (xem thư mục `sonnestra-vps`).

## Kiến trúc
- Web + API routes: Netlify (repo này)
- Đăng nhập và database: Supabase (migrations trong `supabase/migrations`)
- Worker + lưu video + phát video có chữ ký: VPS (repo `sonnestra-vps`)

## Chạy local
```bash
cp .env.example .env.local   # điền giá trị thật
npm install
npm run dev
```

## Deploy lên Netlify
1. Import repo vào Netlify (netlify.toml đã có sẵn lệnh build).
2. Site settings → Environment variables: khai báo TOÀN BỘ biến trong `.env.example` TRƯỚC khi build.
   Thiếu biến sẽ làm build hoặc server dừng với thông báo rõ ràng.
3. `MEDIA_BASE_URL` là URL media server trên VPS (ví dụ `https://media.ten-mien.com`).
4. `STORAGE_SECRET` phải GIỐNG HỆT giá trị đặt trên VPS.

Nếu build báo `supabaseUrl is required`, nghĩa là một trang đang gọi Supabase lúc build
và biến `NEXT_PUBLIC_SUPABASE_URL` chưa được cấu hình trên Netlify.

## Khóa Supabase (đã chuyển sang publishable / secret key)
Supabase sẽ ngừng hỗ trợ khóa `anon` và `service_role` cũ vào đầu năm 2027. Dự án này dùng khóa mới:

| Biến môi trường | Giá trị | Dùng ở đâu |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | Trình duyệt và server, có thể công khai |
| `SUPABASE_SECRET_KEY` | `sb_secret_...` | Chỉ server. Tuyệt đối không đưa ra trình duyệt |

Lấy khóa: Supabase Dashboard > Project Settings > API Keys.

**Nếu đã có biến cũ trên Netlify:** đổi tên `NEXT_PUBLIC_SUPABASE_ANON_KEY` thành `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` và `SUPABASE_SERVICE_ROLE_KEY` thành `SUPABASE_SECRET_KEY`, rồi deploy lại. Biến `NEXT_PUBLIC_*` được nhúng lúc build, nên phải build lại sau khi đổi.

Trên VPS, cập nhật `/etc/sonnestra/worker.env` theo tên mới, rồi `sudo systemctl restart sonnestra-worker`.

## Cấu hình Supabase Auth (bắt buộc để đăng nhập hoạt động)
Trong Supabase Dashboard:

1. **Authentication → URL Configuration**
   - Site URL: `https://ten-mien.com`
   - Redirect URLs: thêm `https://ten-mien.com/auth/confirm`
2. **Authentication → Email Templates → Magic Link**: đổi nội dung link thành
   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard">Đăng nhập vào SONNESTRA</a>
   ```
   Sửa phần chữ sang tiếng Việt và đúng tên thương hiệu.
3. **Authentication → SMTP Settings**: dùng SMTP riêng (ví dụ Resend) trước khi mở bán. SMTP mặc định của Supabase giới hạn số email rất thấp.
4. Migration `003_security_and_triggers.sql` có trigger `handle_new_user`, tự tạo dòng trong `profiles` khi có tài khoản mới.

Luồng: nhập email → Supabase gửi email → bấm link → `/auth/confirm` xác thực token và đặt cookie → chuyển tới `/dashboard`.

## Kiểm tra sau khi deploy
1. Đăng nhập bằng email mới: nhận email, bấm link, vào được `/dashboard`.
2. Gọi `/api/jobs` khi chưa đăng nhập phải trả 401.
3. Tài khoản có `role = 'admin'` trong `profiles`, hoặc email nằm trong `ADMIN_EMAILS`, vào được `/admin`.

## Lưu ý trước khi mở bán
- Video mẫu của Google còn trong `config/gallery.ts`, `app/page.tsx`, `app/jobs/[id]/page.tsx`. Thay bằng video thật.
