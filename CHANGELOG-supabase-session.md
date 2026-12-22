# v131 — Sửa lỗi refresh_token_already_used và siết bảo mật phiên đăng nhập

## Nguyên nhân
- Route API và `isPageAdmin` gọi `getUser()` với cookie không ghi lại (`setAll` rỗng). Khi access token hết hạn,
  Supabase cấp refresh token mới nhưng cookie không được cập nhật, nên token cũ bị dùng lại.
- Middleware làm mới token trên mọi request, kể cả prefetch và RSC, nên nhiều request đua nhau.
- Nhiều instance browser client cùng tự làm mới.

## Thay đổi
- `lib/supabase/session.ts` (mới): đọc access token từ cookie (hỗ trợ chia nhỏ, base64url) và xác thực không làm mới.
  `isDocumentNavigation` phân loại điều hướng trang thật, prefetch, RSC.
- `middleware.ts`: chỉ điều hướng trang thật được làm mới và ghi cookie. Yêu cầu nền chỉ kiểm tra, không có phiên hợp lệ thì trả 401.
  Trang cần đăng nhập có `Cache-Control: private, no-store`. Cookie luôn có `Secure`, `SameSite=Lax`, `Path=/`.
- `lib/supabase/server.ts`: `getServerAuthUser` và `isPageAdmin` dùng xác thực chỉ đọc.
- `lib/supabase/browser.ts`: một browser client duy nhất. Thêm `hasAuthCookie()`.
- `hooks/use-session.ts`: khi nhận `SIGNED_OUT` mà cookie vẫn còn, đọc lại session một lần. Nếu vẫn không có thì xóa cookie cục bộ.
- `app/auth/login/page.tsx`: chặn dấu `\` trong tham số `next` (phòng chuyển hướng lạ).
- Test: `tests/supabase-session.test.ts`, đã đăng ký trong `scripts/run-tests.ts`.

## v132 — Hiệu chỉnh sau khi triển khai
- Yêu cầu nền (RSC) không còn trả 401 khi access token hết hạn mà cookie vẫn còn. Chỉ trả 401 khi không có cookie phiên.
  Lý do: trước đây mỗi lần chuyển trang đều phải tải lại toàn bộ trang.
- Khi tab được mở lại, hook đồng bộ session từ cookie để tránh dùng refresh token cũ.

## v133 — Một tên miền làm mới token duy nhất
- `sonnestra.io.vn` là nơi duy nhất làm mới refresh token và ghi cookie.
- `chat.sonnestra.io.vn` và `platform.sonnestra.io.vn` chỉ đọc phiên (middleware không làm mới, browser client không tự làm mới, không đồng bộ khi mở lại tab).
  Lý do: ba tên miền dùng chung cookie, nên nếu cùng làm mới sẽ đua nhau và gây lỗi refresh_token_already_used.
- Hệ quả: khi chỉ mở chat/platform mà phiên đã hết hạn, người dùng sẽ được chuyển sang đăng nhập lại.
- Test: `tests/supabase-session.test.ts` kiểm tra nhận diện tên miền phụ.

## v134 — Bỏ lượt làm mới trùng lúc khởi động
- Nguyên nhân (từ stack trace trong console): khi tải trang, hook gọi `getSession()` và `onAuthStateChange` cùng làm mới một refresh token trong một tab. Lượt thứ hai luôn lỗi `Already Used`.
- Sửa: bỏ `getSession()` lúc khởi động, dùng sự kiện `INITIAL_SESSION` làm nguồn duy nhất. Nếu `INITIAL_SESSION` không có session nhưng cookie còn, hook đọc lại cookie một lần.

## v135 — Sửa lỗi build khiến deploy không lên
- `app/free-ai-video/page.tsx` import `@/components/seo/KeywordLanding` và `@/config/seo-keywords` nhưng hai module này không có trong repo, làm `next build` thất bại, nên bản deploy không được cập nhật.
- Tạm đổi thư mục thành `app/_free-ai-video` để Next.js bỏ qua khi build. Khi hoàn thiện trang này, đổi lại tên và thêm hai module còn thiếu.
