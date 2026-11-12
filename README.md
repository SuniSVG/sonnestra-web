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

## Đăng nhập Google (Supabase Auth)
Không dùng NextAuth. Đăng nhập Google chạy qua Supabase:

1. Google Cloud Console → APIs & Services → OAuth consent screen: cấu hình màn hình đồng ý, thêm email hỗ trợ.
2. Credentials → Create credentials → OAuth client ID → loại **Web application**.
3. **Authorized redirect URIs**: thêm đúng một địa chỉ
   `https://<project-ref>.supabase.co/auth/v1/callback`
   (lấy `project-ref` trong URL Supabase). KHÔNG dùng địa chỉ của site.
4. Copy Client ID và Client secret, dán vào Supabase → Authentication → Sign In / Providers → Google, bật lên.
5. Supabase → Authentication → URL Configuration: đảm bảo Redirect URLs có `https://<domain>/auth/confirm`.

## Biến Netlify: scope
Trong Netlify → Environment variables, mỗi biến có mục Scopes. Các biến `NEXT_PUBLIC_*` phải bật scope **Builds** (và nên bật **Functions** cho biến server). Nếu chỉ bật Functions, trang sẽ thiếu giá trị và báo lỗi Supabase trong trình duyệt.

## Khóa Hugging Face và engine
`HF_API_TOKEN` và `SONNESTRA_ENGINE_URL` chỉ đặt trên VPS, trong `/etc/sonnestra/worker.env`. KHÔNG đặt trên Netlify, vì chỉ worker gọi engine.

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

## Ảnh tham chiếu (migration 006)
Chạy `supabase/migrations/006_reference_images.sql` trong Supabase SQL Editor.
Bucket `reference-images` riêng tư, tối đa 10MB, chỉ PNG/JPEG/WebP. Người dùng tải ảnh thẳng lên bằng signed URL do `/api/uploads/reference` cấp. Worker tải ảnh bằng service role và kiểm tra chữ ký định dạng.

## v5.2: đăng nhập, hồ sơ, cài đặt, sản phẩm
- Chạy migration `supabase/migrations/010_profile_settings.sql` trước khi deploy. Migration thêm `display_name`, `settings` vào `profiles` và cập nhật trigger để lưu họ tên khi đăng ký.
- `middleware.ts` chuyển khách chưa đăng nhập từ `/create`, `/profile`, `/settings`, `/dashboard`, `/jobs` sang trang đăng nhập. API vẫn trả 401 như trước.
- Trang mới: `/profile`, `/settings`, `/products`, `/updates`. `/auth/register` chuyển sang chế độ đăng ký của `/auth/login`.
- Nội dung trang Cập nhật nằm trong `config/updates.ts`. Thêm bản mới vào đầu mảng khi phát hành.
- Không cần đổi gì trên VPS.

## v5.3: bảo mật và quyền riêng tư
- `next.config.ts`: Content-Security-Policy đang ở chế độ **Report-Only**. Mở console trên các trang chính, xử lý cảnh báo nếu có, rồi đổi key `Content-Security-Policy-Report-Only` thành `Content-Security-Policy`. Script hiện cho phép `unsafe-inline` vì Next.js và mã GTM cần; có thể siết lại bằng nonce sau này.
- HSTS, tắt header `X-Powered-By`.
- Giới hạn tần suất: đặt đơn 5 lần/phút, cập nhật hồ sơ 20 lần/phút mỗi người dùng. Bộ đếm lưu trong bộ nhớ từng instance, nên chỉ là lớp bảo vệ cơ bản.
- Banner cookie (`components/CookieConsent.tsx`) dùng Google Consent Mode v2. Mặc định từ chối cookie phân tích cho đến khi người dùng chấp nhận.
- `/.well-known/security.txt` công bố kênh báo lỗ hổng.
