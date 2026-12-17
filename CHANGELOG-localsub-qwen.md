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

## Bảng sức khỏe cụm khóa GPU (v102)
- Trang admin, tab "Cụm Khóa Provider GPU": thêm thẻ tổng hợp theo nhà cung cấp. Mỗi thẻ có số khóa đang hết quota (còn nghỉ), số khóa sẵn sàng, đang chạy, nghỉ do lỗi, đã tắt, tổng lần hết quota và tổng lần thành công.
- Thêm bảng chi tiết từng khóa: khóa đã che, trạng thái, số lần thành công, số lần hết quota, đang chạy/tối đa, lần dùng cuối, thời điểm hết nghỉ, lý do và lỗi gần nhất.
- `lib/admin/key-health.ts` (module thuần): tính trạng thái và tổng hợp. Trạng thái `exhausted` chỉ áp dụng khi lý do nghỉ là `quota` và còn hiệu lực.
- `/api/admin/data` trả thêm `health` và các trường mới của từng khóa. Không trả `key_encrypted` hay khóa dạng rõ.
- `getProviderKeys()` đọc thêm `ok_count`, `quota_hits`, `last_used_at`, `cooldown_reason`.
- Kiểm thử: `tests/key-health.test.ts`, đăng ký trong `scripts/run-tests.ts`.
- Lưu ý: giá trị hiển thị được che từ `key_encrypted` (bản mã hóa), nên các ký tự hiện ra là bản mã, không phải 4 ký tự đầu/cuối của khóa gốc.
- VPS đi kèm (v77): `hf-pool.ts` ghi `quota_hits`, `cooldown_reason`, `last_error` khi khóa HF lỗi. Không đặt `cooldown_until` theo từng token.

## Dữ liệu có cấu trúc trang bảng giá (v103)
- Trang `/pricing`: mỗi gói trong `ItemList` đổi từ `Product` sang `Offer` (giữ tên, mô tả, giá VND, tình trạng còn hàng và URL). Lý do: Search Console báo thiếu `aggregateRating` và `review`, và hiện chưa có đánh giá thật để điền.
- Không thêm đánh giá giả. Nếu sau này có đánh giá thật, có thể thêm lại `Product` kèm `aggregateRating`.

## Chặn /admin cho người không phải admin (v104)
- Lỗi: trang /admin vẫn mở được với tài khoản không có quyền admin (chỉ API bị chặn).
- `app/admin/layout.tsx` (server component) kiểm tra quyền bằng `isPageAdmin()` trong `lib/supabase/server.ts`. Không phải admin, hoặc chưa đăng nhập, thì gọi `notFound()` và trả 404.
- Quyền đọc từ bảng `profiles` (hoặc email admin trong cấu hình), cùng nguồn với `requireServerAdmin`.

## Tab "Dịch & tự đăng" (web v105, VPS v78)
- Admin tải video gốc lên VPS qua vé mới `/admin/source/<uuid>.mp4` (thư mục `VIDEO_STORAGE_DIR/source`, không công khai), rồi tạo job `video_translate` với `translate.publish = true` và `originalName`.
- Hàng chờ hiển thị trạng thái job, tên file gốc, tiêu đề đã dịch, trạng thái đăng công khai và lỗi. Trang tự làm mới mỗi 15 giây khi đang mở tab.
- Khi job dịch xong, VPS tự sao chép mp4 sang thư mục công khai, ghi một dòng `public_videos` với tiêu đề (từ bản dịch, dự phòng là tên file gốc) và mô tả (câu mở đầu cố định cộng đoạn lời thoại đã dịch). Không cần nhập gì thêm.
- Lỗi đăng không làm hỏng bản dịch: `result_text` ghi `publishError` và job vẫn ở trạng thái `done`.
- Trên VPS: `ingest/server.ts` dùng chung một bộ xử lý upload theo khóa cho `/admin/public/` và `/admin/source/`. Vé có miền riêng nên vé của đường này không dùng được cho đường kia.
- Kiểm thử: VPS `tests/translate-publish.test.ts` (9 ca). Web `tests/translate-queue.test.ts` (đăng ký trong `scripts/run-tests.ts`).
- Lưu ý: job do admin tạo vẫn trừ 1 credit như thường. Cần đảm bảo tài khoản admin còn credit.
- Lưu ý: nginx phải cho phép body tới 2 GB cho `/ingest/admin/source/`, giống đường `/admin/public/`.

## Tối ưu nhận diện và dịch (v105)
- Cắt đoạn tối đa 10 giây (trước là 15), ưu tiên chỗ ngắt câu; bỏ im lặng ở hai đầu đoạn; không gửi đoạn im lặng.
- Nhận dạng 3 đoạn song song.
- Câu tiếng Trung/Nhật dài được tách thành nhiều phụ đề.
- Không còn cắt từ lặp giữa hai đoạn nối tiếp nhau.
- Dịch kèm 4 câu ngữ cảnh, lô hỏng được chia đôi, bản dịch còn sót chữ gốc được dịch lại.
- Chưa áp dụng cho mã trên VPS (engine/qwen-segments.ts, translate/batch.ts).
