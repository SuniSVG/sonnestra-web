# Changelog: bản tiếng Trung giản thể (bước 2 i18n)

## Thêm
- `lib/i18n/messages.ts`: bổ sung 90 khóa còn thiếu cho `zh` (cài đặt, API key, desktop, pháp lý, điều hướng). Bộ khóa `zh` nay phủ đủ 173/173.
- `config/faq.ts`: `FAQ_ITEMS_ZH` (7 câu hỏi, dịch từ bản tiếng Việt). Trang chủ và `FaqSection` dùng bản này khi locale là `zh`, nên FAQPage JSON-LD khớp nội dung hiển thị.
- `config/pack-i18n.ts`: tên, mô tả và đặc tính gói bằng tiếng Trung cho cả 7 gói. Thiếu thì rơi về tiếng Anh.
- `lib/seo/video.ts`: `inLanguage` và mô tả VideoObject theo đúng ngôn ngữ (`zh-CN`).
- Test `tests/seo-i18n.test.ts`: kiểm tra mọi khóa `vi` đều có bản `zh`, FAQ zh cùng số câu với vi, tên gói zh là chữ Hán. Lỗi thiếu bản dịch sẽ được phát hiện ngay.

## Đổi
- Helper nhận `Locale` thay cho cờ `en: boolean`: `packName`, `packDescription`, `packFeatures`, `jobStatusView`, `formatCount`, `videoObjectJsonLd`, `uploadReferenceFiles`, `greetingFor`, `durationText`, `ledgerLabel`, `tokenMeterModel`, `generateFreeVideo`, `generateFreeImage`.
- Chọn định dạng ngày theo `zh-CN` ở `ApiKeysSection`, `formatCount` dùng `zh-CN`.
- `greetingFor` và `durationText` có câu tiếng Trung.
- Khai báo `const en` không còn dùng đã được xóa.

## Chưa có bản tiếng Trung (còn rơi về tiếng Anh)
- Nhãn trạng thái tác vụ (`jobStatusView`), các chuỗi `v()` / `pick()` rải rác trong component (khoảng 300+ chỗ). Cần thêm bản `zh` từng chỗ.
- Gallery mẫu (`config/gallery.ts`), release notes (`config/updates.ts`).
- Thông báo lỗi API (`installApiErrorTranslation` chỉ có bản tiếng Anh).
- Khoảng 26 chỗ còn khai báo `const en = locale !== 'vi'` cục bộ (dùng trong `useCallback` deps, `if (en)`).

## Lưu ý
- Bản tiếng Trung được viết bằng máy và chưa qua người bản ngữ. Nên rà soát trước khi phát hành, đặc biệt là pháp lý và giá.

## Bước 3: chuỗi giao diện chính có bản tiếng Trung
- Trang chủ (`components/landing/LandingPage.tsx`): 8 chuỗi `pick()` và 23 chuỗi `v()`.
- Trang bảng giá (`app/(app)/pricing/page.tsx`): 3 chuỗi `pick()` và 20 chuỗi `v()`.
- Cookie (`CookieConsent.tsx`) và menu tài khoản (`AuthMenu.tsx`): 17 chuỗi `pick()`.
- Hàm `v(vi, en, zh?)` trong các file trên nhận thêm tham số `zh`, mặc định rơi về `en`.
- Còn lại: trang pháp lý (privacy, terms, security, refund, content-policy, ai-disclosure), Create, Dashboard, Profile, Pixel, Minimal Ads, Voice, Character, SampleGallery và các màn hình khác vẫn chưa có bản `zh`.

## Bước 4: hạ tầng và chất lượng tiếng Trung
- `app/layout.tsx`: nạp Noto Sans SC (subset `chinese-simplified`) qua `next/font`, biến `--font-cjk`. Thêm vào chuỗi font của body và heading trong `globals.css`. Font chỉ tải các ký tự thực sự dùng.
- `scripts/i18n-coverage.mjs` và lệnh `npm run i18n:check`: đếm số lời gọi `pick(locale, {…})` chưa có `zh`. Baseline hiện tại là 386 trên tổng 418. Số này chỉ được giảm, script báo lỗi nếu tăng.
- Dịch `nav.groupStudio` và `nav.pixel` sang tiếng Trung.
- Số đếm ban đầu "148" trong bước 3 là ước tính thiếu, vì bỏ sót các lời gọi viết nhiều dòng.
