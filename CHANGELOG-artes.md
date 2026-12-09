# Artes: trợ lý 2D bay quanh màn hình (web v106)

- Nhân vật Artes (nữ, chibi, người que 2D có đủ cánh, tay, chân) bay tự do quanh màn hình. Bản hiện tại là khung xương tạm để kiểm thử chuyển động, sẽ thay bằng bản vẽ anime sau.
- Nút "Gọi Artes" ở góc dưới phải. Bấm thì Artes bay về, ngồi trên mép trên khung chat và nhìn xuống hội thoại. Bấm lại thì Artes bay đi và trở về trạng thái bay tự do.
- Màu chủ đạo: xanh lá, đỏ, trắng (chỉ trong widget).
- Chat dùng Qwen3.5-Omni qua Space (`/chat_predict`), chỉ văn bản.
- System prompt và temperature / top-p lấy đúng từ cài đặt của tab Chat. Có thêm một dòng "Tên của bạn là Artes." để giữ tên.
- Bắt buộc đăng nhập. Không ghi Supabase, không lưu hội thoại, không trừ token. Hội thoại chỉ nằm trong bộ nhớ trang, tải lại là mất.
- Giới hạn: 10 lượt mỗi phút mỗi người dùng (bộ nhớ trong tiến trình), tin nhắn tối đa 2.000 ký tự, 10 lượt ngữ cảnh gần nhất.
- Trên điện thoại khung chat là bottom sheet 72% màn hình. Nút gọi ẩn khi đã mở, đóng bằng nút ✕.
- Tôn trọng `prefers-reduced-motion`: tắt đập cánh, đung đưa và bob; bay chậm hơn.
- Chuyển động chạy trong `requestAnimationFrame`, chỉ đổi `transform`, dừng khi tab ẩn.

## Tệp
- `app/api/artes/route.ts`: POST stream SSE, đọc `loadChatSettings` (chỉ select).
- `lib/artes/persona.ts`, `validate.ts`, `rate-limit.ts`, `motion.ts`: logic thuần.
- `components/artes/ArtesWidget.tsx`: máy trạng thái chuyển động và nút gọi.
- `components/artes/ArtesSkeleton.tsx`: khung xương 2D (file riêng, các điểm khớp để thay bằng bản vẽ thật).
- `components/artes/ArtesChat.tsx`: khung chat, stream, trạng thái lỗi.
- `components/artes/artes.module.css`: màu, kích thước, hoạt ảnh.
- `components/shell/AppShell.tsx`: mount `<ArtesWidget/>` khi đã đăng nhập.
- `tests/artes.test.ts`: đăng ký trong `scripts/run-tests.ts`.

## Biến môi trường (tùy chọn)
- `ARTES_SPACE`: Space khác với chat (mặc định dùng `CHAT_SPACE`, sau đó mặc định `Qwen/Qwen3.5-Omni-Offline-Demo`).
- `ARTES_SPACE_HF_TOKEN`: token cho Space riêng (mặc định dùng `CHAT_SPACE_HF_TOKEN`).

## Không có
- Không migration, không bảng mới, không ghi Supabase.
- Chưa có i18n: giao diện Artes hiện là tiếng Việt cố định.

## Đã kiểm tra
- `tests/artes.test.ts` đạt.
- Trình duyệt headless: Artes bay đi, dừng, bay về đúng điểm mông trên mép khung chat khi gọi; khung chat không tràn; mobile hiển thị bottom sheet đúng.
- Typecheck: không phát sinh lỗi mới (3 lỗi có sẵn ở v105 vẫn còn, không thuộc Artes).

## Đã biết
- Bộ test đầy đủ `npm test` dừng ở `validations` ("Short prompt (< 10 chars) should fail"). Lỗi này có sẵn ở v105, không do patch này.
- Space công khai có thể khởi động lại hoặc chậm, không có cam kết dịch vụ.
