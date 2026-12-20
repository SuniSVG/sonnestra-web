# Dịch video (LocalSub tích hợp vào Sonnestra) (v67)

## Giá
- 0.05 token mỗi giây video. Thời lượng làm tròn lên thành giây nguyên, rồi tính ceil(giây × 0.05), tối thiểu 1 token.
- Ví dụ: 20 giây = 1 token, 60 giây = 3 token, 10 phút = 30 token, 60 phút = 180 token (giới hạn tối đa).
- Hàm `translateTokenCost` trong `config/pricing.ts`.

## Cách hoạt động
- Trang `/translate` (cần đăng nhập, có trong menu "Dịch video").
- Người dùng chọn video hoặc âm thanh. Trình duyệt đọc thời lượng, hiển thị chi phí.
- Khi bấm dịch: server trừ token trước (tác vụ `running`), rồi trình duyệt tách âm thanh 16 kHz, nhận dạng bằng Whisper base (Transformers.js), dịch bằng Opus-MT (offline) hoặc MyMemory (online).
- Xong: người dùng sửa bản dịch từng câu, xuất `.srt`, hoặc render MP4 có phụ đề (FFmpeg.wasm).
- Video không được tải lên máy chủ. Server chỉ nhận thời lượng và mã ngôn ngữ.
- Hoàn token: khi lỗi, khi bấm "Dừng", hoặc khi tác vụ treo quá 3 giờ (tab bị đóng giữa chừng). Không có nhận dạng được lời nói thì cũng hoàn.
- Mỗi người chỉ có một tác vụ dịch đang chạy.

## Cơ sở dữ liệu
- `supabase/migrations/032_translation_jobs.sql`: bảng `translation_jobs` riêng (không dùng bảng `jobs`, để worker video không nhận nhầm). Hàm `debit_translation_job`, `settle_translation_job`, `finish_translation_job`, `expire_stale_translation_jobs`. Sổ cái ghi `translate_debit` và `translate_refund`.

## API
- `POST /api/translations`: body `{ durationSeconds, sourceLang, targetLang, fileName }`. Trả về `{ jobId, creditCost, newBalance }`. Lỗi: 402 thiếu token, 429 đang có tác vụ chạy, 400 đầu vào sai.
- `PATCH /api/translations/[id]`: body `{ status: 'done' | 'failed', error? }`. Chỉ chủ tác vụ đóng được.

## Mã nguồn đưa vào
- `lib/localsub/`: types, languages, subtitle-format, hallucination-filter, audio-extractor, ffmpeg-renderer, worker-client, translators/. Import đã đổi sang đường dẫn của Sonnestra.
- `workers/localsub/ai.worker.ts`: Whisper trong Web Worker.
- Không đưa vào: giao diện LocalSub gốc, WebLLM, VieNeu (lồng tiếng). Lồng tiếng là phần có thể thêm sau.

## Thay đổi khác
- `package.json`: thêm `@huggingface/transformers` ^4.3.2, `@ffmpeg/ffmpeg` ^0.12.15, `@ffmpeg/util` ^0.12.2. Transformers dùng onnxruntime-web bản dev lồng bên trong, không đụng bản 1.31.1 của VieNeu.
- `next.config.ts`: CSP thêm `blob:` cho script và `worker-src 'self' blob:`. CSP vẫn ở chế độ report-only.
- `middleware.ts`: `/translate` yêu cầu đăng nhập.
- Menu và i18n: mục "Dịch video".

## Kiểm thử
- Migration 001 → 032 chạy liên tiếp trên PostgreSQL 16 không lỗi.
- Kiểm thử hàm token trên schema thật: trừ, chặn chạy song song, hoàn khi lỗi, không hoàn hai lần, không hoàn khi thành công, tự hoàn job treo, chặn người khác đóng job, chi phí 0 bị từ chối. Sổ cái khớp số dư.
- `tests/translation-pricing.test.ts`: bảng giá và đầu vào API.
- Typecheck toàn dự án đạt. Bộ kiểm thử đầy đủ đạt.

## Hạn chế cần biết
- Thời lượng do trình duyệt đo và gửi lên. Người dùng có thể khai thấp để trả ít hơn. Vì xử lý chạy trên máy của họ nên đây là vấn đề doanh thu, không phải chi phí máy chủ. Muốn tính phí chặt chẽ cần xử lý trên máy chủ (worker VPS) để máy chủ tự đo thời lượng.
- Lần đầu dùng cần tải model: Whisper base (~75 MB), Opus-MT (theo cặp ngôn ngữ), FFmpeg core (~31 MB). Sau đó được lưu cache trình duyệt.
- Cần trình duyệt hỗ trợ Web Worker, WebAssembly. WebGPU giúp nhanh hơn nhưng không bắt buộc.
- Video dài trên máy yếu có thể rất chậm, đặc biệt khi render MP4.
- MyMemory là dịch vụ online có giới hạn lượt, không dùng cho video dài.
- Chưa chạy thử trên trình duyệt thật. `next build` không chạy được trong môi trường kiểm thử vì không tải được Google Fonts.
