# Dịch video LocalSub: Qwen3-ASR và Qwen3.5-Omni thay Whisper (v97)

- **Nhận dạng giọng nói:** Qwen3-ASR (Space `Qwen/Qwen3-ASR-Demo`, endpoint `/asr_inference`) thay cho Whisper trong trình duyệt. Âm thanh được cắt theo khoảng lặng thành đoạn không quá 15 giây. Mốc thời gian lấy từ ranh giới đoạn, vì Space không trả mốc theo câu. Đoạn im lặng bị bỏ qua.
- **Dịch:** bộ dịch mới `qwen-omni` (Space `Qwen/Qwen3.5-Omni-Offline-Demo`, endpoint `/chat_predict`), mặc định và được khuyến nghị. Dịch theo lô, đọc JSON theo id, thử lại lô khi JSON hỏng hoặc thiếu câu.
- **Thử lại:** lỗi tạm (Space khởi động, 502/503/504, mạng chập chờn) được thử lại tối đa 3 lần với backoff. Lỗi khác và hủy (AbortError) ném ngay.
- **Giao diện:** bỏ lựa chọn model Whisper (base, small, medium) và kiểm tra WebGPU, vì không còn tải model về máy. Các bộ dịch Opus-MT, NLLB, MyMemory vẫn còn trong danh sách.
- **Không đổi:** chi phí token (0,05 token/giây), quyết toán, và luồng lọc/dựng câu (`filterAndBuildCues`).
- **Kiểm thử:** `tests/localsub-qwen.test.ts` (đã đăng ký trong `scripts/run-tests.ts`).
- **Chưa kiểm chứng** với video thật trên Space: độ chính xác tiếng Trung và giới hạn tốc độ của Space công khai.

## Tạo job dịch phụ đề video trên VPS (v98)
- `POST /api/jobs` nhận `kind: "video_translate"` với `translate.inputKey` (đường dẫn tương đối trong thư mục video của VPS, ví dụ `admin/clip.mp4`). Chỉ tài khoản admin được tạo; người khác nhận 403.
- Giá tạm 1 token, nhãn `qwen3-asr+qwen3.5-omni`. Chưa có giao diện, chỉ dùng qua API.
- Làn `video_translate` (1 job cùng lúc) khớp với VPS.
- Chưa kiểm tra bằng test do môi trường thiếu `zod`. Các test mới nằm trong `tests/video-translate-job.test.ts`.

## Tiêu đề và tên file tự động (v100)
- Sau khi dịch xong, Qwen3.5-Omni tạo một tiêu đề tiếng Việt ngắn và tên file đã dịch từ nội dung phụ đề. Tên file này được dùng khi tải SRT. Tiêu đề hiện trong thông báo hoàn tất.
- Nếu model lỗi hoặc trả về sai định dạng sau 3 lần thử, dùng tên file gốc. Việc này không làm hỏng kết quả dịch.
- Trên VPS, `result_text` của job dịch có thêm `title` và `fileName`.
- Chưa đổi tên file mp4 khi render trong trình duyệt (render do bộ dựng FFmpeg có sẵn đặt tên).

## Migration 036: kind video_translate (v101)
- Sửa lỗi: `jobs_kind_check` và `debit_and_create_job` chưa nhận `video_translate`, nên job dịch video bị `INVALID_KIND` ngay khi tạo.
- `supabase/migrations/036_video_translate_kind.sql`: thêm kind vào ràng buộc và hàm, giữ nguyên thân hàm từ 035.
- `supabase/tests/036_video_translate_kind_test.sql`: tạo job, kind lạ bị từ chối, kind cũ vẫn chạy, CHECK chặn ghi trực tiếp.
- Đã kiểm chứng trên PostgreSQL 16 với database mới: áp dụng toàn bộ migration, rồi chạy các test 014, 015, 036 đều qua.
