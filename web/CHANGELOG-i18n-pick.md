# Changelog: chuyển mẫu `en ? A : B` sang `pick(locale, …)` (bước 1 i18n)

## Mục tiêu
Tiếng Trung (`zh`) không còn rơi vào nhánh tiếng Việt hoặc tiếng Anh một cách ngẫu nhiên khi component chỉ có cờ nhị phân `en`. Lựa chọn giữa vi / en / zh giờ đi qua một chỗ duy nhất.

## Thay đổi
- Thêm `lib/i18n/pick.ts`: `pick(locale, { vi, en, zh? })`. Thiếu `zh` thì rơi về `en` (cùng quy tắc với `translate()`).
- ~340 phép `en ? A : B` trong `app/` và `components/` chuyển thành `pick(locale, { en: A, vi: B })`.
- Component nhận prop `en: boolean` (nhóm `components/pixel/*`, `minimal-ads`, `public-videos`, `tokens`…) nay nhận `locale: Locale`. Các nơi gọi đã cập nhật theo.
- Khai báo `const en = useLocale() !== 'vi'` được thay bằng `const locale = useLocale()`. Chỉ giữ `const en` ở những nơi còn truyền cờ cho hàm helper ngoài component.
- `create/free` và `create/free/image`: `pick<string[]>` với bản sao mảng để giữ kiểu.
- Test `tests/seo-i18n.test.ts` có thêm kiểm tra cho `pick`.

## Hành vi
- `vi` và `en`: không đổi.
- `zh`: vẫn dùng bản tiếng Anh cho đến khi có bản dịch. Ở `free-ai-video` và `contact/layout`, trước đây `zh` nhận tiếng Việt, nay nhận tiếng Anh.

## Chưa làm (bước 2 và 3)
- ~36 chỗ vẫn truyền cờ nhị phân vào helper ngoài component (`packName`, `formatDate`, `jobStatusView`, `formatCount`…). Cần đổi chữ ký sang `Locale`.
- `ApiKeysSection` vẫn chọn locale ngày tháng theo `en-US` / `vi-VN`, chưa có `zh-CN`.
- Bổ sung bản `zh` cho 90 khóa còn thiếu, FAQ, release notes, tên gói, gallery.
- Chuỗi tiếng Việt viết cứng trong JSX chưa chuyển sang khóa i18n.
