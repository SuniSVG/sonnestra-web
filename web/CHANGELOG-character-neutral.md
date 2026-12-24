# v112: nhân vật nền trung tính, biểu cảm bình thản (Tạo ảnh)

## Có gì mới
- Trang `/image`: thêm chế độ **Nhân vật trung tính** ngay trên ô mô tả. Nút **Tạo nhân vật** dùng cùng luồng gửi job cũ (`POST /api/jobs`, `imageService: flux`), nên không đổi API, schema, bucket hay VPS.
- Ba khung: **Chân dung** (1:1, đầu và vai), **Toàn thân** (9:16, tư thế A đứng thẳng), **3 góc** (16:9, chính diện, nghiêng, sau lưng trên một hàng).
- Ô mô tả chỉ nhận đúng phần mô tả nhân vật (tối đa 400 ký tự). Prompt đầy đủ được dựng ở trình duyệt, có thể xem trong **Xem prompt đã tối ưu**.
- Ảnh tham chiếu vẫn dùng được ở chế độ này để khoá nhận diện nhân vật.

## Cách prompt được tối ưu (`lib/character/neutral-prompt.ts`)
- Thứ tự cố định: mô tả nhân vật, khung, biểu cảm bình thản, nền xám, ánh sáng, ống kính, giải phẫu, khoá nhận dạng, hoàn thiện. Mô tả người dùng luôn đứng đầu.
- Ràng buộc viết khẳng định (không dùng "no", "not", "without" ở phần thân), vì API không có trường negative prompt và một số model chặn từ phủ định.
- Nền xám trơn, không cảnh, không sàn, không bóng đổ lên nền. Biểu cảm: miệng khép hờ, mắt nhìn thẳng, mặt bình thản.
- Mỗi khung có tiêu cự riêng (85mm, 70mm, 50mm, f/8) và câu mô tả khung riêng.
- Khoá nhận dạng: cùng khuôn mặt, kiểu tóc, màu trang phục và tỉ lệ cơ thể trong cả ảnh.
- Giải phẫu: năm ngón tay rõ, mắt đối xứng, cơ thể đầy đủ.
- Học từ bộ desktop v4.13: `characterai.js` (nền và biểu cảm trung tính, negative chặn cảnh), `sheet.js` (bố cục 3 góc), `promptenhance.js` (quy tắc giải phẫu và thứ tự prompt).

## Kiểm soát đầu vào
- Chặn mô tả có nội dung gợi dục, tiếng Anh và tiếng Việt (ví dụ "sexy", "khêu gợi", "đùi trần"). Nhân vật tham chiếu luôn mặc đồ và không gợi dục.
- Cảnh báo (không chặn) khi mô tả đòi nền màu, cảnh hoặc biểu cảm mạnh, vì chế độ trung tính sẽ ưu tiên nền xám và mặt bình thản.
- Làm sạch khoảng trắng, xuống dòng và dấu ngoặc kép trước khi dựng prompt.

## Kiểm thử
- `tests/character-neutral-prompt.test.ts`, đăng ký trong `scripts/run-tests.ts`. Kiểm tra tỉ lệ từng khung, có biểu cảm và nền trung tính, mô tả đứng đầu, không có phủ định, làm sạch đầu vào, chặn nội dung gợi dục (kể cả từ có dấu) và không chặn nhầm "hip-hop", cảnh báo xung đột.

## Hạn chế đã biết
- Mô tả tiếng Việt được đưa nguyên vào prompt tiếng Anh. Kết quả tốt hơn khi người dùng viết tiếng Anh (có ghi chú ngay trên giao diện).
- Khung 3 góc là một ảnh FLUX duy nhất, không có 6 biểu cảm như tờ thiết kế của desktop. Chế độ này chỉ cố định biểu cảm bình thản.
- Gemini chỉ làm giàu mô tả nhân vật. Khung, nền, biểu cảm và ánh sáng vẫn cố định trong mã, nên model không đổi được chế độ trung tính.

## v113: tối ưu mô tả bằng Gemini 3.5 Flash
- Khi bấm **Tạo nhân vật**, trình duyệt gọi `POST /api/character/enhance`. Máy chủ gọi `gemini-3.5-flash` để viết lại phần mô tả nhân vật (màu tóc, khuôn mặt, chất liệu và màu trang phục, phụ kiện), giữ đúng các chi tiết người dùng đã nhập. Prompt cuối vẫn dựng bằng khung và ràng buộc cố định.
- Khoá đọc từ biến môi trường **`GEMINI_API_KEY`** (phía server, không `NEXT_PUBLIC_`). Có thể đặt nhiều khoá, cách nhau bằng dấu phẩy hoặc xuống dòng; hết quota (429) thì xoay sang khoá kế tiếp. Khoá không bao giờ được trả về trình duyệt hoặc ghi vào log.
- Route yêu cầu đăng nhập, giới hạn 10 lần / phút / người dùng. Không trừ token: chỉ là bước viết prompt, ảnh vẫn tính phí như cũ.
- Đầu ra của Gemini phải qua kiểm tra: độ dài 30–520 ký tự, không có phủ định, không mô tả nền, cảnh hoặc biểu cảm, không có nội dung gợi dục, và giữ đa số từ khoá chi tiết của người dùng (với mô tả không dấu). Không đạt thì dùng mô tả gốc.
- Lỗi mạng, timeout (20 giây), không có khoá, hoặc đầu ra không đạt đều rơi về mô tả gốc. Ảnh vẫn được tạo; giao diện ghi rõ đã dùng Gemini hay prompt mẫu.
- Mô tả đã làm giàu được phép dài tới 520 ký tự (`buildEnrichedPrompt`). Mô tả người dùng vẫn giới hạn 400 ký tự. Prompt cuối luôn dưới 1800 ký tự.
- Nút **Tạo nhân vật** hiện trạng thái "Đang tối ưu prompt…". Khung **Xem prompt đã tối ưu** hiện prompt cuối và nguồn (Gemini hoặc prompt mẫu). Sửa mô tả hoặc đổi khung sẽ xoá kết quả cũ.
- Cần đặt `GEMINI_API_KEY` trên Netlify (và môi trường local `.env.local`).

### Kiểm thử
- `tests/character-enhance.test.ts`: kiểm tra đầu ra (phủ định, nền, biểu cảm, gợi dục, độ dài, giữ chi tiết), thiếu khoá không gọi mạng, gọi đúng `gemini-3.5-flash`, khoá không lộ ra kết quả, xoay khoá khi 429, lỗi khác dừng và dùng mô tả gốc, đầu ra không đạt dùng mô tả gốc, prompt cuối với mô tả dài nhất vẫn trong giới hạn.
- Các test dùng `fetch` giả. Chưa gọi được Gemini thật trong môi trường kiểm thử, cần kiểm tra một lần với khoá thật sau khi triển khai.
