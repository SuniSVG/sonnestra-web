# lib/gemini-watermark

Bản port có chọn lọc của engine xóa watermark Gemini từ repo
[GargantuaX/gemini-watermark-remover](https://github.com/GargantuaX/gemini-watermark-remover)
(phiên bản 1.0.48, giấy phép MIT, xem `LICENSE`).

- `core/`: engine xóa logo cho ảnh, và các hàm nền tảng dùng chung cho video. Không sửa logic.
- `video/`: pipeline video (`videoExport.js` là điểm vào). Dùng `mediabunny`. Chỉ dùng cấu hình khử nhiễu mặc định (`none`), không dùng ONNX.
- `browser.js` / `browser.d.ts`: wrapper ảnh, tương đương `src/sdk/browser.js`.
- `remove.ts`: API cho UI: `removeGeminiWatermarkFromFile` (ảnh) và `removeGeminiWatermarkFromVideo` (video).
- Không port: CLI, userscript, extension, pipeline ONNX allenk, công cụ đánh giá và benchmark.

Khi cập nhật: copy lại từ repo nguồn, rồi chạy lại kiểm thử đối chiếu với bản gốc (so sánh pixel ảnh và md5 frame video).
