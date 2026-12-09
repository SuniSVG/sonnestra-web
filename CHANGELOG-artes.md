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

## Kéo, nói chuyện và dẫn trang (cập nhật)
- Kéo thân Artes để đưa đi chỗ khác. Thả ra thì Artes bay tự do tiếp. Nếu khung chat đang mở, Artes ở yên chỗ thả và không tự bay về mép khung cho tới khi bấm "Gọi Artes" lần nữa.
- Bấm nhanh (không kéo) vào Artes thì mở/đóng khung chat. Có thể dùng bàn phím (Enter hoặc Space).
- Artes thỉnh thoảng nói một câu trong bong bóng (22 đến 40 giây một lần, chỉ khi không mở khung chat và không đang kéo). Câu nói lấy từ danh sách cố định, không gọi model nên không tốn Space.
- Dẫn trang: khi tin nhắn có động từ chuyển trang ("dẫn tôi đến", "mở trang", "chuyển sang"...) và tên một trang có sẵn (bảng giá, lồng tiếng, cài đặt...), khung chat hiện nút "Đi tới ... →" trỏ tới trang đó. Artes không tự chuyển trang thay người dùng.
- Chỉ dẫn tới các trang đã có. Bảng giá, tính năng và các trang khác không được làm lại.
- System prompt vẫn giống chat, không thêm danh sách trang vào prompt.
- Kiểm thử: `tests/artes.test.ts` thêm các ca cho nhận diện dẫn trang, câu nói ngẫu nhiên và giới hạn vùng nhìn.

## Sửa lỗi gọi Space và đính kèm tệp (cập nhật)
- Lỗi "Không lấy được câu trả lời" do cách gọi cứng vào tên endpoint và tham số. Giờ Artes đọc `view_api()` của Space lúc chạy để lấy tên endpoint (ưu tiên `/chat_predict`, sau đó tên có chữ "chat") và tên tham số. Lịch sử được gửi theo đúng dạng Space mô tả trong ví dụ.
- Đọc câu trả lời theo nhiều dạng: chuỗi, danh sách cặp (lấy phần trả lời cuối), danh sách {role, content}.
- Khi lỗi, log ghi tên endpoint và tên lỗi (không ghi nội dung tin nhắn) để chẩn đoán.
- Đính kèm tệp: nút "Đính kèm" nhận ảnh (png, jpeg, webp, gif), âm thanh (mp3, wav, ogg, m4a, webm) và video (mp4, webm, mov). Tối đa 4 MB mỗi tệp, vì dữ liệu đi qua JSON. Tệp không có chữ vẫn gửi được, Artes sẽ mô tả nội dung.
- Tự tiếp tục: khi câu trả lời dài và có vẻ bị cắt (kết thúc giữa câu hoặc khối code chưa đóng), Artes tự gửi "Continue." tối đa 2 lần. Phần nối tiếp được ghép vào cùng một bong bóng và không hiện tin "Continue.".
- Test: `tests/artes.test.ts` thêm ca cho việc gọi Space, đọc câu trả lời, tự tiếp tục và tệp đính kèm.
- Chưa kiểm chứng được với Space thật từ sandbox (không truy cập được Hugging Face). Việc gọi đúng tham số phụ thuộc vào `view_api()` của Space lúc chạy.

## Xử lý lỗi HTTP 502 (cập nhật)
- Netlify trả 502 khi function bị dừng vì chạy quá lâu, lúc đó không có JSON. Nguyên nhân thường gặp là Space trả lời chậm (khi khởi động lại hoặc sinh câu dài).
- Server đặt ngân sách 22 giây cho lượt gọi Space. Quá hạn thì trả thông điệp rõ ràng trong luồng SSE, không để Netlify cắt.
- Cache client và schema endpoint trong 5 phút trên mỗi instance. Lỗi thì xóa cache để kết nối lại.
- Giao diện đọc mã trạng thái khi server không trả JSON: 502, 503, 504 hiện thông điệp "máy chủ đang bận"; 401 yêu cầu đăng nhập.
- Test: `tests/artes.test.ts` thêm ca phân loại lỗi và ngân sách thời gian. Runner `await` các test bất đồng bộ.
- Giới hạn còn lại: câu trả lời dài hơn 22 giây sẽ bị ngắt. Muốn trả lời dài hơn cần chuyển sang background function của Netlify hoặc Space riêng nhanh hơn.

## Báo lỗi tải video vào hàng chờ dịch (cập nhật)
- `TranslatePublishPanel`: thay thông điệp chung "Lỗi kết nối khi tải lên" bằng thông điệp theo từng bước (đọc file, xin vé, tải lên VPS, tạo job). Lỗi chi tiết được ghi vào console với tiền tố `[translate-upload]`.
- Lỗi ở bước tải lên VPS thường do VPS chặn request khác nguồn (CORS). Trang admin tải thẳng lên `INGEST_PUBLIC_URL` và gửi header `x-sonnestra-upload-ticket`, nên VPS phải trả lời OPTIONS và cho phép header đó.

## CSP cho dịch vụ ingest (cập nhật)
- `next.config.ts`: thêm origin của `INGEST_PUBLIC_URL` vào `connect-src` lúc build, để trang admin tải video lên VPS không còn bị báo vi phạm CSP. Nếu biến không được đặt thì không thêm gì.
- Lưu ý: lỗi `ERR_CONNECTION_TIMED_OUT` khi tải lên là lỗi kết nối tới VPS (không kết nối được TCP), không do CSP hay CORS.
