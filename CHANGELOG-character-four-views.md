# Tạo nhân vật bốn góc (trang /character)

## Có gì mới
- Trang mới `/character` (mục menu "Tạo nhân vật", nhóm Tạo). Mô tả một nhân vật, nhận về bốn ảnh toàn thân: chính diện, nghiêng trái, sau lưng, nghiêng phải.
- Nền xám trơn, mặt bình thản, ánh sáng đều. Mỗi góc là một job ảnh FLUX riêng, tỉ lệ 9:16, mỗi ảnh tốn 1 credit (tổng 4 credit cho bộ bốn góc).
- Nhắc nhở ngay trên ô mô tả: không nên thêm biểu cảm. Nếu mô tả có từ biểu cảm (cười, khóc, giận, smiling, angry...) hiện cảnh báo và vẫn cho tạo, nhưng biểu cảm đó sẽ không xuất hiện.
- Ảnh mẫu (không bắt buộc) dùng cho cả bốn góc. Không có ảnh mẫu thì góc chính diện được tạo trước, rồi dùng nó làm mẫu cho ba góc còn lại.
- Mỗi góc có trạng thái riêng (chờ, đang xếp hàng, đang vẽ, xong, lỗi). Góc lỗi có nút "Làm lại", góc phụ chỉ làm lại được khi đã có ảnh chính diện.
- Khi bốn góc xong: nút "Tải cả 4 góc" và nút tải về từng góc.

## Vì sao nhất quán bằng ảnh tham chiếu
Job ảnh không có seed (seed chỉ có ở nhạc và lookbook), nên không cố định được hạt ngẫu nhiên giữa các góc. Thay vào đó:
- Góc chính diện làm mẫu cho ba góc còn lại. Ảnh đó được tải về trình duyệt rồi tải lại qua đúng luồng tải tham chiếu của trang Tạo ảnh.
- Khi có prompt tham chiếu, câu khoá nhận dạng được thêm vào: cùng khuôn mặt, kiểu tóc, màu trang phục và tỉ lệ cơ thể.

## Module mới
- `lib/character/four-views.ts`: bốn góc, prompt cho từng góc, cảnh báo biểu cảm. Dùng lại khối ràng buộc nền và biểu cảm của `neutral-prompt.ts`.
- `lib/character/references.ts`: tải ảnh tham chiếu lên bucket `reference-images` và đọc ảnh kết quả làm File.
- `components/character/CharacterStudio.tsx`: giao diện và điều phối job.
- `app/(app)/character/page.tsx`: bọc bằng `AuthGate`, cần đăng nhập.

## Thay đổi nhỏ ở module có sẵn
- `lib/character/neutral-prompt.ts`: thêm `export` cho các khối ràng buộc dùng chung (LIGHT, ANATOMY, IDENTITY_LOCK, FINISH, BLOCK_RE, cleanDescription, LETTER, wordRe). Nội dung không đổi.
- `components/shell/AppShell.tsx`: thêm mục menu.
- `lib/i18n/messages.ts`: thêm khoá `nav.character` (vi: Tạo nhân vật, en: Character sheet).

## Không đổi
- API, schema job, bucket, VPS, cách tính credit. Trang chỉ gọi các API sẵn có: `POST /api/jobs`, `GET /api/jobs/{id}`, `GET /api/videos/{id}`, `POST /api/uploads/reference`, `POST /api/character/enhance`.
- Chế độ "3 góc" trên trang Tạo ảnh vẫn giữ nguyên, là một ảnh tờ thiết kế. Trang mới là bốn ảnh riêng.

## Kiểm thử
- `tests/character-four-views.test.ts` (đăng ký trong `scripts/run-tests.ts`): đủ bốn góc theo đúng thứ tự, tỉ lệ 9:16, nền xám và mặt bình thản trong mọi prompt, góc sau lưng không mô tả khuôn mặt, khoá nhận dạng chỉ khi có tham chiếu, giới hạn độ dài kể cả mô tả đã làm giàu (520 ký tự), chặn nội dung gợi dục, cảnh báo biểu cảm tiếng Việt và tiếng Anh, không cảnh báo nhầm trang phục.
- Trình duyệt, với API được mock (không có VPS thật):
  - Không có ảnh mẫu: góc chính diện gửi trước không có tham chiếu; ba góc còn lại gửi sau với đúng một ảnh tham chiếu; góc sau lưng lỗi hiện nút Làm lại và làm lại thành công. 17/17 bước đạt.
  - Có ảnh mẫu: gửi đủ bốn job cùng lúc, mỗi job có ảnh tham chiếu, không tải ảnh kết quả. 6/6 bước đạt.
- Bộ test prompt tạo nhân vật có sẵn và bộ test làm giàu mô tả vẫn đạt.

## Hạn chế đã biết
- Chưa kiểm chứng với FLUX thật trên VPS. Các kiểm thử trình duyệt dùng API mock. Cần chạy một lần với VPS thật để xem chất lượng và độ khớp giữa các góc.
- Nhất quán nhân vật dựa vào ảnh tham chiếu, không đảm bảo tuyệt đối. Góc nghiêng và góc sau lưng có thể khác đôi chút về chi tiết nhỏ.
- Mô tả tiếng Việt vẫn đưa nguyên vào prompt tiếng Anh, kết quả tốt hơn khi viết tiếng Anh (như chế độ trung tính hiện có).
- Làm giàu mô tả cần `GEMINI_API_KEY` trên máy chủ. Thiếu khoá thì dùng mô tả gốc và giao diện báo rõ.
- Ảnh tham chiếu của người dùng và ảnh kết quả đều đi qua bucket `reference-images` như luồng sẵn có.
