# Sonnestra Web v35 - Phụ đề cá nhân hóa

## Thêm mới
- 5 chế độ phụ đề: chỉ bản dịch, chỉ bản gốc, song ngữ (dịch trên), song ngữ đảo (gốc trên), song ngữ với dòng gốc nhỏ hơn.
- Tùy chỉnh kiểu chữ: cỡ chữ, đậm, nghiêng, màu chữ, màu viền và độ dày viền, nền hộp với màu và độ đục, vị trí trên/giữa/dưới, lề dọc, cỡ dòng gốc.
- Tự co chữ cho dòng dài vừa khung (có chỉnh độ rộng tối đa).
- Tự kéo dài thời gian hiển thị cho câu quá ngắn để kịp đọc, không chồng lên câu kế tiếp.
- Hiệu ứng mờ dần khi hiện và ẩn phụ đề.
- Lưu cài đặt phụ đề trên trình duyệt, có nút khôi phục mặc định.
- Xem trước cập nhật theo cài đặt.

## Kỹ thuật
- Khi xuất video, phụ đề được đốt bằng file ASS (`lib/localsub/subtitle-style.ts`) thay cho SRT + force_style. ASS cho phép màu, viền, nền hộp và cỡ chữ riêng từng câu.
- Renderer ffmpeg (`lib/localsub/ffmpeg-renderer.ts`) nhận `assContent` thay cho `srtContent`, `fontSize`, `position`.
- Xuất SRT dùng chế độ và thời gian đã chỉnh.
- Chế độ mặc định vẫn là "chỉ bản dịch", giữ nguyên hành vi cũ.
- Test mới: `tests/subtitle-style.test.ts`, đã đăng ký trong `scripts/run-tests.ts`.

## Lưu ý
- Ước lượng độ rộng chữ để co dòng là gần đúng. Xem trước có thể khác chút với video xuất ra.
- Chỉ có font Noto Sans Regular được đóng gói, đậm và nghiêng do trình render tự tạo.

## Triển khai
- Không đổi biến môi trường, migration Supabase, API hay VPS.
