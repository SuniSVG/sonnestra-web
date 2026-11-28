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
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/">Đăng nhập vào SONNESTRA</a>
   ```
   Sửa phần chữ sang tiếng Việt và đúng tên thương hiệu.
3. **Authentication → SMTP Settings**: dùng SMTP riêng (ví dụ Resend) trước khi mở bán. SMTP mặc định của Supabase giới hạn số email rất thấp.
4. Migration `003_security_and_triggers.sql` có trigger `handle_new_user`, tự tạo dòng trong `profiles` khi có tài khoản mới.

Luồng: nhập email → Supabase gửi email → bấm link → `/auth/confirm` xác thực token và đặt cookie → chuyển tới `/dashboard`.

## Kiểm tra sau khi deploy
1. Đăng nhập bằng email mới: nhận email, bấm link, vào được `/dashboard`.
2. Gọi `/api/jobs` khi chưa đăng nhập phải trả 401.
3. Tài khoản có `role = 'admin'` trong `profiles`, hoặc email nằm trong `ADMIN_EMAILS`, vào được `/admin` (đăng nhập trước, rồi mở `/admin`). Người chưa đăng nhập và tài khoản thường nhận **404**, không phải trang đăng nhập.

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
- Content-Security-Policy đã được **áp dụng thật** (không còn Report-Only), dựng ở `lib/security/csp.ts` và gắn trong `next.config.ts`. Origin của Supabase và các biến `NEXT_PUBLIC_VIENEU_*` được tự thêm vào `connect-src`. Nếu một tính năng bị chặn, mở console, tìm dòng `Refused to ...` rồi thêm đúng origin đó vào `lib/security/csp.ts` (nhớ cập nhật `tests/security-headers.test.ts` nếu cần). Script vẫn cho phép `unsafe-inline` vì Next.js và mã GTM cần; muốn siết thêm thì chuyển sang nonce (cần render động toàn site, nên làm riêng và test kỹ). Nếu thêm thẻ của bên thứ ba trong GTM (Google Ads, Meta Pixel...), phải thêm domain của chúng vào CSP.
- HSTS, tắt header `X-Powered-By`.
- Giới hạn tần suất: đặt đơn 5 lần/phút, cập nhật hồ sơ 20 lần/phút mỗi người dùng. Bộ đếm lưu trong bộ nhớ từng instance, nên chỉ là lớp bảo vệ cơ bản.
- Banner cookie (`components/CookieConsent.tsx`) dùng Google Consent Mode v2. Mặc định từ chối cookie phân tích cho đến khi người dùng chấp nhận.
- `/.well-known/security.txt` công bố kênh báo lỗ hổng.

## v5.4: đơn chờ thanh toán, token, dựng phim n8n
- Chạy migration `020_pending_order_guard.sql` và `021_film_studio.sql` theo thứ tự. Đơn pending quá 30 phút tự bị xóa. Mỗi người dùng chỉ tạo tối đa 5 đơn trong 1 phút (đếm trong DB). Nếu bật extension `pg_cron`, lịch dọn chạy mỗi 5 phút.
- Số dư token hiện ngay từ bộ nhớ tạm trên trình duyệt (khóa theo tài khoản, xóa khi đăng xuất). Phản hồi cũ đến muộn không ghi đè số mới.
- Dựng phim lookbook qua n8n: thêm `N8N_FILM_WEBHOOK_URL` và `N8N_WEBHOOK_SECRET` (≥32 ký tự) trên Netlify, đặt cùng khóa trong n8n. Chi tiết hợp đồng và các node: `docs/n8n-film-pipeline.md`.
- Test: `npm test` (cần biến Supabase/SePay, xem `.env.example`). Test chữ ký n8n nằm trong `tests/n8n-signature.test.ts`.

## v5.5: lookbook đồng bộ với worker VPS v12
- Không cần migration. Không cần đổi gì trên VPS để dùng các thay đổi này.
- Job bị worker đưa về hàng đợi khi hết quota Hugging Face (status `queued` kèm `error`) giờ có thông báo rõ: tự chạy tiếp, ảnh đã tạo được giữ lại từ cache VPS. `GET /api/lookbooks/:id` trả thêm `requeued` và `attempts`, và chỉ trả `error` khi job đã kết thúc.
- Thanh tiến độ tính đúng: có tính bảng tổng, không chờ mục video khi video do n8n dựng (`LOOKBOOK_VIDEO_ENGINE=n8n`), và luôn về 100% khi job xong.
- Khi xong có dòng tóm tắt số mục thành công, lỗi, bỏ qua.
- Poll không báo lỗi âm thầm khi mất mạng, tạm dừng khi tab ẩn và cập nhật ngay khi quay lại tab.
- Logic nằm trong `lib/lookbook-progress.ts`, test trong `tests/lookbook-progress.test.ts`.

## v5.6: node Bối cảnh, kết quả trên canvas (cần VPS v13)
- Cần cập nhật VPS lên v13 để ảnh bối cảnh có tác dụng và để kết quả hiện dần. Web cũ với VPS cũ vẫn chạy được, chỉ thiếu hai tính năng này.
- Node **Bối cảnh**: chữ (tối đa 160 ký tự) đi vào `tryon.params.scene`, ảnh địa điểm đi vào `tryon.params.sceneRef` (đường dẫn trong bucket tham chiếu, tải lên cùng đợt với ảnh trang phục). `outfitRefs` của job gồm cả đường dẫn ảnh bối cảnh để VPS kiểm tra quyền.
- Kết quả hiện thành bảng trên canvas (Nhân vật, Flat-lay, Look, Bảng tổng, Video) nối từ node Lookbook. Nút "Xem kết quả trên canvas" đưa khung nhìn tới đó. Logic gom và xếp bảng ở `lib/lookbook-progress.ts`.
- Ảnh địa điểm không được lưu cùng bố cục (như ảnh khuôn mặt): sau khi tải lại trang chỉ còn phần chữ.

## v5.7: Giọng VieNeu chạy trên trình duyệt (trang /voice và node trong Lookbook)
- Không qua VPS, không tính credit. Model ONNX (VieNeu-TTS v3 Turbo) và codec chạy bằng onnxruntime-web ngay trong trình duyệt. Văn bản không rời máy người dùng.
- 25 giọng preset lấy từ `public/vieneu/voices.json` (SDK vieneu 3.8.3). Xuất file WAV 48 kHz 16-bit mono.
- Lookbook: thêm node **Giọng VieNeu** (menu "Thêm node"). Node này đứng độc lập, không nối vào node Lookbook, nên không ảnh hưởng luồng dựng video. Lời đọc và giọng được lưu vào bố cục; file âm thanh chỉ có trong tab hiện tại.
- Bước bắt buộc một lần: phonemizer sea-g2p (tiếng Việt) phải được build thành WASM trên máy có Rust:
  ```bash
  cd vieneu-g2p-wasm && ./build_wasm.sh
  ```
  Script tạo `public/vieneu/sea_g2p.wasm` và `public/vieneu/sea_g2p.bin` (62 MB). Hai file này không đưa lên git (đã có trong .gitignore). Nếu thiếu, trang hiện thông báo và nút tạo giọng bị khoá.
- Biến tuỳ chọn (build lại khi đổi, vì là `NEXT_PUBLIC_*`):
  - `NEXT_PUBLIC_VIENEU_MODEL_BASE`: thư mục chứa `vieneu_prefill.onnx`, `vieneu_decode_step.onnx`, `vieneu_acoustic_cached.onnx`, `vieneu_backbone_shared.data`, `vieneu_v3_heads.npz`, `config.json`, `tokenizer.json`. Mặc định là Hugging Face `pnnbao-ump/VieNeu-TTS-v3-Turbo/resolve/main/onnx_update`.
  - `NEXT_PUBLIC_VIENEU_CODEC_BASE`: thư mục codec MOSS ONNX. Mặc định là `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX`.
- CSP đã mở `wasm-unsafe-eval`, `worker-src blob:`, cdn.jsdelivr.net và huggingface.co (kể cả `*.hf.co` cho file LFS).
- Giới hạn cần biết:
  - Model nặng: mỗi lần mở tab phải tải backbone ONNX (dung lượng chưa đo, cần kiểm tra với bản đang dùng). Lần đầu chậm, các lần sau lấy từ Cache API. Bản int8 (`onnx_int8`) nhẹ hơn nếu cần.
  - Chỉ có COOP (`same-origin-allow-popups`), không có COEP, nên chưa bật cross-origin isolation và onnxruntime vẫn chạy một luồng. Tốc độ phụ thuộc máy.
  - Chưa port: nhân bản giọng từ file mẫu (speaker encoder, denoiser), streaming, và kiểm tra babble (thử lại khi sinh hỏng). Với văn bản dài, mỗi đoạn được sinh riêng rồi ghép.
- Giấy phép: model và giọng VieNeu-TTS theo CC BY-NC 4.0 của pnnbao-ump. Cần ghi nguồn khi dùng. Nếu sản phẩm thương mại, phải có quyền thương mại từ tác giả.
- Test: `tests/vieneu.test.ts` (đối chiếu với Python bằng `tests/fixtures/vieneu-parity.json`, binding WASM với bộ nhớ giả, luồng engine với model giả).

## Đăng nhập không lộ Supabase
- Trình duyệt gọi Auth qua `/_sb/...` trên cùng domain. `next.config.ts` chuyển tiếp sang `NEXT_PUBLIC_SUPABASE_URL`. Không cần biến mới, nhưng phải deploy lại sau khi cập nhật code.
- Cookie phiên đặt tên cố định `sn-auth` (`lib/supabase/config.ts`), không chứa tên dự án. Người dùng cũ cần đăng nhập lại một lần.
- Email Magic Link phải dùng template `token_hash` ở mục "Cấu hình Supabase Auth" phía trên, để link trong thư trỏ về domain của site.
- Hạn chế: đăng nhập Google vẫn chuyển qua `<project-ref>.supabase.co/auth/v1/callback` và màn hình Google có thể hiện tên Supabase. Muốn ẩn hoàn toàn cần Custom Domain của Supabase (gói trả phí).
- Tải file ảnh tham chiếu đi thẳng tới Supabase (`createSupabaseStorageClient`), không qua proxy của Netlify.

## API riêng của web (`/api/v1`)
- Xác thực bằng API key (`Authorization: Bearer snk_...`), tách khỏi API nội bộ dùng cookie phiên.
- Cần chạy migration `supabase/migrations/024_api_keys.sql` trước khi deploy.
- Không cần đổi gì trên VPS. Chi tiết endpoint, cách tạo khóa và mã lỗi: `docs/API-V1.md`.
- Test: `tests/api-v1-keys.test.ts`.

## Mã quà tặng token (nhập mã nhận token)
- Chạy migration `supabase/migrations/026_redeem_codes.sql` trước khi deploy. Không cần đổi gì trên VPS, không cần biến môi trường mới.
- Người dùng nhập mã ở ô **Nhập mã nhận token** trên trang `/profile`. Token cộng qua `grant_tokens` (kind `redeem`), ghi sổ cái với lý do `redeem_code`, nên hiện đúng trong "Biến động token" và Navbar.
- Toàn bộ kiểm tra và cấp token nằm trong hàm SQL `redeem_code`, một giao dịch duy nhất, khóa theo người dùng và khóa dòng mã. Bấm nhiều lần, nhiều tab hay nhiều người tranh lượt cuối đều không nhận quá hạn mức (đã thử đồng thời trên Postgres thật).
- Mỗi mã tự cấu hình **quy cách nhập** (kết hợp được): `require_purchase` (từng có đơn đã thanh toán, mặc định BẬT), `min_paid_orders`, `min_paid_vnd`, `allowed_pack_ids` (đã mua gói cụ thể), `require_active_plan`, `min_account_age_hours`. "Đã từng mua" tính theo đơn `status = 'paid'`; đơn hoàn tiền hay chưa thanh toán không tính.
- Mỗi mã cũng có: `tokens`, `token_valid_days` (token tặng hết hạn sau N ngày, trống = không hết hạn), `starts_at`, `expires_at`, `max_redemptions` (tổng lượt), `active`. Mỗi tài khoản chỉ nhập mỗi mã 1 lần.
- **Giới hạn nhập** nằm ở bảng `redeem_settings` (sửa trong SQL Editor, có hiệu lực ngay, không cần deploy): nhập sai 5 lần/15 phút/tài khoản thì khóa tạm, 20 lần sai/15 phút/IP, 20 lần thử/giờ, 3 mã nhận/ngày, 20 mã trọn đời. Giới hạn chạy TRƯỚC khi tra mã nên không dò được mã nào tồn tại. Thêm lớp nhanh 10 lần/phút trong API.
- Tài khoản phải xác nhận email mới nhập được mã (giống bản miễn phí).
- Tạo mã: tab **Mã quà tặng** trong `/admin` (một mã tự đặt, hoặc sinh hàng loạt mã ngẫu nhiên 8 ký tự, mỗi mã mặc định 1 lượt), hoặc `INSERT` trực tiếp trong SQL Editor (ví dụ ở cuối file migration). Thu hồi: nút "Thu hồi" hoặc `UPDATE redeem_codes SET active = false`. Thu hồi chỉ chặn lượt nhập mới, token đã tặng không bị trừ lại.
- Dữ liệu: `redeem_codes`, `redeem_code_uses` (ai nhận mã nào), `redeem_attempts` (nhật ký mọi lần thử, tự dọn sau 30 ngày), mọi hành động cũng ghi `audit_log`. Các bảng chỉ service role truy cập được.
- Mã lưu dạng chuẩn hóa (chữ HOA + số); khi nhập, chữ thường, dấu gạch và khoảng trắng đều được bỏ qua. Quy tắc chuẩn hóa ở `lib/redeem/format.ts` PHẢI khớp hàm SQL `normalize_redeem_code`.
- Test: `tests/redeem.test.ts` (logic thuần, chạy trong `npm test`) và `supabase/tests/026_redeem_codes_test.sql` (chạy trên Postgres có áp migration 001..026 và `000_local_auth_storage_stub.sql`).

## v5.4: xử lý kết quả quét bảo mật bên ngoài
- CSP chuyển từ Report-Only sang áp dụng thật; thêm `worker-src`, `manifest-src`, `upgrade-insecure-requests`; thêm header `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- `/admin`: layout kiểm tra phía server, chỉ quản trị viên đã xác thực mới thấy giao diện, còn lại nhận 404. Các API `/api/admin/*` vẫn tự kiểm tra quyền như trước.
- `robots.txt` không còn liệt kê `/admin`, `/api/`, `/auth/`, `/_sb/`. Việc chặn lập chỉ mục dùng header `X-Robots-Tag` (admin, api, _sb) và metadata `noindex` (auth, khu vực sau đăng nhập).
- Test mới: `tests/security-headers.test.ts` (chạy trong `npm test`).
- SPF, DMARC, DKIM, CAA, MTA-STS nằm ở DNS, không sửa được trong code: xem `docs/DNS-EMAIL-SECURITY.md`.
- Cookie phiên `sn-auth` có cờ `Secure` khi chạy trên HTTPS (`authCookieOptions` trong `lib/supabase/config.ts`, dùng ở trình duyệt, server và `/auth/confirm`). Trên `http://localhost` cờ này tự tắt để vẫn đăng nhập được. Cookie vẫn không HttpOnly vì Supabase browser client cần đọc bằng JavaScript. Sau khi deploy, người dùng cũ sẽ được gắn Secure vào lần phiên được làm mới tiếp theo, không cần đăng nhập lại.
